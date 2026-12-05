// Podcasts, AntennaPod-style: subscribe to RSS feeds; the server fetches feeds, artwork and episode audio,
// so listeners' devices only ever talk to this server.
import crypto from 'node:crypto';
import dns from 'node:dns/promises';
import net from 'node:net';
import express from 'express';
import { XMLParser } from 'fast-xml-parser';
import { db } from './db.js';

const UA = 'Wavelength/3.3 (self-hosted podcast client)';
const ALLOW_PRIVATE = process.env.PODCAST_ALLOW_PRIVATE === '1'; // allow feeds on your own LAN
const COUNTRY = (process.env.YT_REGION || 'US').toLowerCase();
const FEED_TTL = 30 * 60e3;
const MAX_FEED_BYTES = 20 * 1024 * 1024;

// ---------- ids ----------
const b64 = (s) => Buffer.from(s).toString('base64url');
const unb64 = (s) => { try { return Buffer.from(String(s), 'base64url').toString(); } catch { return ''; } };
const epId = (feedUrl, guid) => 'ep' + crypto.createHash('sha1').update(`${feedUrl}|${guid}`).digest('hex').slice(0, 16);
export const imgUrl = (u) => (u && /^https?:\/\//i.test(u) ? `/api/pod/img?u=${b64(u)}` : '');

// ---------- safe fetching (users supply feed URLs, so never let them point the server at private networks) ----------
function isPrivateIp(ip) {
  if (net.isIPv4(ip)) {
    const [a, b] = ip.split('.').map(Number);
    return a === 10 || a === 127 || a === 0 || (a === 169 && b === 254) || (a === 172 && b >= 16 && b <= 31) || (a === 192 && b === 168) || (a === 100 && b >= 64 && b <= 127) || a >= 224;
  }
  const v = ip.toLowerCase();
  if (v.startsWith('::ffff:')) return isPrivateIp(v.slice(7));
  return v === '::1' || v === '::' || v.startsWith('fc') || v.startsWith('fd') || v.startsWith('fe80');
}
async function assertPublic(url) {
  const u = new URL(url);
  if (!/^https?:$/.test(u.protocol)) throw Object.assign(new Error('Only http(s) URLs are allowed'), { status: 400 });
  if (ALLOW_PRIVATE) return;
  const host = u.hostname.replace(/^\[|\]$/g, '');
  const addrs = net.isIP(host) ? [{ address: host }] : await dns.lookup(host, { all: true });
  if (!addrs.length || addrs.some((a) => isPrivateIp(a.address))) throw Object.assign(new Error('That address points to a private network'), { status: 400 });
}
export async function safeFetch(url, opts = {}, hops = 0) {
  await assertPublic(url);
  const r = await fetch(url, { ...opts, redirect: 'manual', headers: { 'User-Agent': UA, ...(opts.headers || {}) }, signal: opts.signal || AbortSignal.timeout(opts.timeout || 15000) });
  if ([301, 302, 303, 307, 308].includes(r.status)) {
    r.body?.cancel().catch(() => {});
    if (hops >= 8) throw new Error('Too many redirects');
    const loc = r.headers.get('location');
    if (!loc) throw new Error('Redirect without location');
    return safeFetch(new URL(loc, url).href, opts, hops + 1);
  }
  return r;
}
async function readCapped(res, max) {
  const chunks = []; let n = 0;
  for await (const c of res.body) { n += c.length; if (n > max) throw new Error('Feed is too large'); chunks.push(c); }
  return Buffer.concat(chunks).toString('utf8');
}

// ---------- feed parsing ----------
const parser = new XMLParser({ ignoreAttributes: false, attributeNamePrefix: '', parseTagValue: false, parseAttributeValue: false, trimValues: true, isArray: (n) => ['item', 'entry', 'enclosure', 'link'].includes(n) });
const txt = (v) => (v == null ? '' : typeof v === 'object' ? (Array.isArray(v) ? txt(v[0]) : String(v['#text'] ?? '')) : String(v)).trim();
const stripHtml = (s) => String(s || '')
  .replace(/<\s*(br|\/p|\/div|\/li|\/h\d)\s*\/?>/gi, '\n').replace(/<li[^>]*>/gi, '• ').replace(/<[^>]+>/g, '')
  .replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#39;|&apos;/g, "'").replace(/&#(\d+);/g, (_, d) => String.fromCodePoint(+d))
  .replace(/[ \t]+\n/g, '\n').replace(/\n{3,}/g, '\n\n').trim();
function parseDuration(s) {
  s = String(s || '').trim(); if (!s) return 0;
  if (/^\d+$/.test(s)) return +s;
  return s.split(':').map(Number).reduce((a, x) => a * 60 + (x || 0), 0);
}

function parseFeed(xml, feedUrl) {
  const doc = parser.parse(xml);
  const ch = doc.rss?.channel || doc['rdf:RDF']?.channel;
  if (!ch) throw Object.assign(new Error('That URL isn’t a podcast RSS feed'), { status: 400 });
  const showImage = ch['itunes:image']?.href || txt(ch.image?.url) || '';
  const show = {
    id: b64(feedUrl), feedUrl,
    title: txt(ch.title) || 'Untitled podcast',
    author: txt(ch['itunes:author']) || txt(ch['itunes:owner']?.['itunes:name']) || '',
    image: imgUrl(showImage),
    description: stripHtml(txt(ch['itunes:summary']) || txt(ch.description)),
    link: txt(ch.link),
  };
  const raw = doc.rss?.channel?.item || doc['rdf:RDF']?.item || [];
  const episodes = [];
  for (const it of raw) {
    const enc = (it.enclosure || []).find((e) => e.url && (!e.type || /audio|video|mpeg|mp4|m4a|ogg|opus|aac/i.test(e.type))) || (it.enclosure || [])[0];
    if (!enc?.url) continue;
    const guid = txt(it.guid) || enc.url;
    const notes = txt(it['content:encoded']) || txt(it.description) || txt(it['itunes:summary']);
    const plain = stripHtml(notes);
    episodes.push({
      kind: 'episode', id: epId(feedUrl, guid), feed: show.id,
      title: txt(it.title) || 'Untitled episode',
      show: show.title,
      artists: [{ name: show.title }], album: { name: show.title },
      pub: Date.parse(txt(it.pubDate)) || 0,
      duration: parseDuration(txt(it['itunes:duration'])),
      thumb: imgUrl(it['itunes:image']?.href) || show.image,
      summary: plain.replace(/\s+/g, ' ').slice(0, 240),
      season: +txt(it['itunes:season']) || undefined, number: +txt(it['itunes:episode']) || undefined,
      _url: enc.url, _type: enc.type || '', _notes: plain, _link: txt(it.link),
    });
  }
  episodes.sort((a, b) => b.pub - a.pub);
  return { show, episodes };
}

const feeds = new Map(); // feedUrl -> { at, data | promise }
export async function getFeed(feedUrl, { fresh = false } = {}) {
  const hit = feeds.get(feedUrl);
  if (!fresh && hit && Date.now() - hit.at < FEED_TTL) return hit.p;
  const p = (async () => {
    const r = await safeFetch(feedUrl, { headers: { Accept: 'application/rss+xml, application/xml, text/xml, */*' }, timeout: 20000 });
    if (!r.ok) throw Object.assign(new Error(`Feed answered ${r.status}`), { status: 502 });
    return parseFeed(await readCapped(r, MAX_FEED_BYTES), feedUrl);
  })();
  feeds.set(feedUrl, { at: Date.now(), p });
  p.catch(() => feeds.delete(feedUrl));
  if (feeds.size > 500) feeds.delete(feeds.keys().next().value);
  return p;
}
const publicEp = ({ _url, _type, _notes, _link, ...e }) => e;

// ---------- directory (Apple's public podcast directory: no key, used only for search and charts) ----------
const dirCache = new Map();
async function dir(url, ttl) {
  const hit = dirCache.get(url);
  if (hit && Date.now() - hit.at < ttl) return hit.v;
  const r = await safeFetch(url, { headers: { Accept: 'application/json' } });
  if (!r.ok) throw new Error(`Podcast directory answered ${r.status}`);
  const v = await r.json();
  dirCache.set(url, { at: Date.now(), v });
  return v;
}
const showFromItunes = (x) => x.feedUrl && { kind: 'podshow', id: b64(x.feedUrl), title: x.collectionName || x.trackName, subtitle: x.artistName || '', thumb: imgUrl(x.artworkUrl600 || x.artworkUrl100) };

// ---------- routes ----------
const wrap = (fn) => async (req, res) => {
  try { res.json(await fn(req)); }
  catch (e) { console.error(`[podcasts ${req.path}]`, e.message); res.status(e.status || 502).json({ error: e.message }); }
};
const feedOf = (req) => {
  const u = unb64(req.query.f);
  if (!/^https?:\/\//i.test(u)) throw Object.assign(new Error('Bad feed'), { status: 400 });
  return u;
};

export function podcastRouter() {
  const r = express.Router();

  r.get('/search', wrap(async (req) => {
    const q = String(req.query.q || '').trim().slice(0, 200);
    if (!q) return { shows: [] };
    if (/^https?:\/\//i.test(q)) { const { show } = await getFeed(q); return { shows: [{ kind: 'podshow', id: show.id, title: show.title, subtitle: show.author, thumb: show.image }] }; }
    const j = await dir(`https://itunes.apple.com/search?media=podcast&entity=podcast&limit=40&country=${COUNTRY}&term=${encodeURIComponent(q)}`, 3600e3);
    return { shows: (j.results || []).map(showFromItunes).filter(Boolean) };
  }));

  r.get('/top', wrap(async () => {
    const top = await dir(`https://rss.applemarketingtools.com/api/v2/${COUNTRY}/podcasts/top/50/podcasts.json`, 6 * 3600e3);
    const ids = (top.feed?.results || []).map((x) => x.id).filter(Boolean).slice(0, 50);
    if (!ids.length) return { shows: [] };
    const j = await dir(`https://itunes.apple.com/lookup?id=${ids.join(',')}&entity=podcast`, 6 * 3600e3);
    const byId = new Map((j.results || []).map((x) => [String(x.collectionId), x]));
    return { shows: ids.map((id) => byId.get(String(id))).map((x) => x && showFromItunes(x)).filter(Boolean) };
  }));

  r.get('/show', wrap(async (req) => {
    const { show, episodes } = await getFeed(feedOf(req), { fresh: req.query.fresh === '1' });
    return { show, episodes: episodes.slice(0, 500).map(publicEp) };
  }));

  r.get('/episode', wrap(async (req) => {
    const { episodes } = await getFeed(feedOf(req));
    const e = episodes.find((x) => x.id === req.query.e);
    if (!e) throw Object.assign(new Error('Episode not found'), { status: 404 });
    return { ...publicEp(e), notes: e._notes, link: e._link };
  }));

  // New episodes across this user's subscriptions
  r.get('/inbox', wrap(async (req) => {
    const subs = db().libraries[req.user.id]?.podcasts || [];
    const results = await Promise.allSettled(subs.slice(0, 200).map((s) => getFeed(unb64(s.id))));
    const eps = results.flatMap((x) => (x.status === 'fulfilled' ? x.value.episodes.slice(0, 15) : []));
    eps.sort((a, b) => b.pub - a.pub);
    return { episodes: eps.slice(0, 80).map(publicEp), failed: results.filter((x) => x.status === 'rejected').length };
  }));

  // Episode audio, relayed with Range support (seeking works; the device never contacts the host)
  r.get('/stream', async (req, res) => {
    try {
      const { episodes } = await getFeed(feedOf(req));
      const e = episodes.find((x) => x.id === req.query.e);
      if (!e) return res.status(404).json({ error: 'Episode not found' });
      const ac = new AbortController(); res.on('close', () => ac.abort());
      const headers = {}; if (/^bytes=\d*-\d*$/.test(req.headers.range || '')) headers.Range = req.headers.range;
      const up = await safeFetch(e._url, { headers, signal: ac.signal });
      if (!up.ok && up.status !== 206) { up.body?.cancel().catch(() => {}); return res.status(502).json({ error: `Episode host answered ${up.status}` }); }
      res.status(up.status === 206 ? 206 : 200);
      res.setHeader('Content-Type', up.headers.get('content-type')?.startsWith('audio') || up.headers.get('content-type')?.startsWith('video') ? up.headers.get('content-type') : (e._type || 'audio/mpeg'));
      res.setHeader('Accept-Ranges', 'bytes');
      res.setHeader('Cache-Control', 'private, max-age=3600');
      for (const h of ['content-length', 'content-range']) { const v = up.headers.get(h); if (v) res.setHeader(h, v); }
      for await (const chunk of up.body) { if (!res.write(chunk)) await new Promise((ok) => res.once('drain', ok)); }
      res.end();
    } catch (e) {
      if (!res.headersSent) res.status(e.status || 502).json({ error: e.message });
      else res.destroy();
    }
  });

  // Artwork relay
  // Artwork, relayed. Many hosts (S3 and friends) label images as octet-stream, so check the bytes too.
  const imgFailures = new Set();
  const sniff = (b) =>
    b[0] === 0xff && b[1] === 0xd8 ? 'image/jpeg'
    : b[0] === 0x89 && b[1] === 0x50 ? 'image/png'
    : b[0] === 0x47 && b[1] === 0x49 ? 'image/gif'
    : b[0] === 0x52 && b[1] === 0x49 && b[8] === 0x57 && b[9] === 0x45 ? 'image/webp'
    : null;
  r.get('/img', async (req, res) => {
    const u = unb64(req.query.u);
    const fail = (why) => {
      const host = (() => { try { return new URL(u).host; } catch { return '?'; } })();
      if (!imgFailures.has(host + why)) { imgFailures.add(host + why); console.warn(`[podcasts /img] ${host}: ${why}`); }
      if (!res.headersSent) res.status(404).end(); else res.destroy();
    };
    try {
      const up = await safeFetch(u, { headers: { Accept: 'image/avif,image/webp,image/*,*/*;q=0.8' } });
      if (!up.ok) { up.body?.cancel().catch(() => {}); return fail(`HTTP ${up.status}`); }
      const len = +up.headers.get('content-length') || 0;
      if (len > 15 * 1024 * 1024) { up.body?.cancel().catch(() => {}); return fail('image over 15 MB'); }
      let type = (up.headers.get('content-type') || '').split(';')[0].trim();
      const it = up.body[Symbol.asyncIterator]();
      let first = await it.next();
      if (!type.startsWith('image/')) {
        type = first.done ? null : sniff(first.value);
        if (!type) { it.return?.(); return fail(`not an image (${up.headers.get('content-type') || 'no type'})`); }
      }
      res.setHeader('Content-Type', type);
      res.setHeader('Cache-Control', 'private, max-age=604800');
      if (len) res.setHeader('Content-Length', len);
      while (!first.done) { res.write(first.value); first = await it.next(); }
      res.end();
    } catch (e) { fail(e.message); }
  });

  return r;
}
