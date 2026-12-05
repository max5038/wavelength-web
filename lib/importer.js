// Import playlists from Spotify or Apple Music (share link or exported file) or a plain text list, matching each song on YouTube Music.
// Exported for tests: fromAppleHtml lets the page parser be checked without network access.
import express from 'express';
import { yt, normItem } from './yt.js';

const UA = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36';

// ---------- Spotify share links (public playlists / albums) ----------
// The public embed player page carries the track list as JSON — no Spotify account or API key needed.
function spotifyTarget(url) {
  const m = /^https:\/\/open\.spotify\.com\/(?:intl-[a-z-]+\/)?(playlist|album)\/([A-Za-z0-9]{10,40})/.exec(String(url).trim());
  return m ? { kind: m[1], id: m[2] } : null;
}
function findTrackList(node, depth = 0) {
  if (!node || typeof node !== 'object' || depth > 12) return null;
  if (Array.isArray(node)) {
    if (node.length && node.every((x) => x && typeof x === 'object' && 'title' in x && ('subtitle' in x || 'artists' in x))) return node;
    for (const x of node) { const r = findTrackList(x, depth + 1); if (r) return r; }
    return null;
  }
  if (Array.isArray(node.trackList)) return node.trackList;
  for (const k of Object.keys(node)) { const r = findTrackList(node[k], depth + 1); if (r) return r; }
  return null;
}
async function fromSpotify(url) {
  const t = spotifyTarget(url);
  if (!t) throw Object.assign(new Error('That isn’t a Spotify playlist or album link'), { status: 400 });
  const r = await fetch(`https://open.spotify.com/embed/${t.kind}/${t.id}`, { headers: { 'User-Agent': UA, 'Accept-Language': 'en' }, signal: AbortSignal.timeout(15000) });
  if (!r.ok) throw Object.assign(new Error(`Spotify answered ${r.status}. Is the playlist public?`), { status: 502 });
  const html = await r.text();
  const m = /<script[^>]+id="__NEXT_DATA__"[^>]*>([\s\S]*?)<\/script>/.exec(html);
  if (!m) throw Object.assign(new Error('Couldn’t read the playlist from Spotify’s page. Try the CSV export instead.'), { status: 502 });
  const data = JSON.parse(m[1]);
  const entity = data?.props?.pageProps?.state?.data?.entity || {};
  const list = findTrackList(entity) || findTrackList(data) || [];
  const tracks = list.map((x) => ({
    title: x.title || x.name || '',
    artist: x.subtitle || (x.artists || []).map((a) => a.name).join(', '),
    duration: Math.round((x.duration || x.duration_ms || 0) / 1000),
  })).filter((x) => x.title);
  if (!tracks.length) throw Object.assign(new Error('No tracks found. Private playlists can’t be read from a link — use the CSV export.'), { status: 404 });
  const total = entity.trackCount || entity.totalTracks || null;
  return { name: entity.name || entity.title || 'Imported playlist', tracks, total, truncated: !!(total && total > tracks.length) };
}

// ---------- Apple Music share links (public playlists / albums) ----------
// The public web page embeds the track list as JSON (and as schema.org data) — no Apple account or developer key needed.
function appleTarget(url) {
  const m = /^https:\/\/(?:embed\.)?music\.apple\.com\/([a-z]{2})\/(playlist|album)\/(?:[^/?#]+\/)?(pl\.[\w-]+|\d+)/i.exec(String(url).trim());
  return m ? { cc: m[1].toLowerCase(), kind: m[2].toLowerCase(), id: m[3] } : null;
}
const isoDur = (s) => { const m = /P(?:\d+D)?T?(?:(\d+)H)?(?:(\d+)M)?(?:([\d.]+)S)?/.exec(String(s || '')); return m ? Math.round((+m[1] || 0) * 3600 + (+m[2] || 0) * 60 + (+m[3] || 0)) : 0; };
function findAppleItems(node, depth = 0) {
  if (!node || typeof node !== 'object' || depth > 14) return null;
  if (Array.isArray(node)) {
    if (node.length && node.every((x) => x && typeof x === 'object' && typeof x.title === 'string' && ('artistName' in x || 'subtitleLinks' in x))) return node;
    let best = null;
    for (const x of node) { const r = findAppleItems(x, depth + 1); if (r && (!best || r.length > best.length)) best = r; }
    return best;
  }
  let best = null;
  for (const k of Object.keys(node)) { const r = findAppleItems(node[k], depth + 1); if (r && (!best || r.length > best.length)) best = r; }
  return best;
}
export async function fromApple(url, { html: given } = {}) {
  const t = appleTarget(url);
  if (!t) throw Object.assign(new Error('That isn’t an Apple Music playlist or album link'), { status: 400 });
  let html = given;
  if (!html) {
    const r = await fetch(`https://music.apple.com/${t.cc}/${t.kind}/${t.id}`, { headers: { 'User-Agent': UA, 'Accept-Language': 'en' }, signal: AbortSignal.timeout(15000) });
    if (!r.ok) throw Object.assign(new Error(`Apple Music answered ${r.status}. Is the playlist shared publicly?`), { status: 502 });
    html = await r.text();
  }
  let name = '', tracks = [];
  // 1) the page's own data (has artist names and exact durations)
  const ssd = /<script[^>]+id="serialized-server-data"[^>]*>([\s\S]*?)<\/script>/.exec(html);
  if (ssd) {
    try {
      const items = findAppleItems(JSON.parse(ssd[1])) || [];
      tracks = items.map((x) => ({
        title: x.title,
        artist: x.artistName || (x.subtitleLinks || []).map((l) => l.title).join(', '),
        album: x.albumName || '',
        duration: Math.round((x.duration || 0) / 1000),
      })).filter((x) => x.title);
    } catch {}
  }
  // 2) schema.org data (always present for SEO)
  for (const m of html.matchAll(/<script[^>]+type="application\/ld\+json"[^>]*>([\s\S]*?)<\/script>/g)) {
    try {
      const j = JSON.parse(m[1]);
      for (const d of [].concat(j['@graph'] || j)) {
        if (!/MusicPlaylist|MusicAlbum/.test(d['@type'])) continue;
        name ||= d.name || '';
        const albumArtist = [].concat(d.byArtist || []).map((a) => a.name).filter(Boolean).join(', ');
        const list = [].concat(d.track || d.tracks || []).map((x) => x.item || x);
        if (!tracks.length) tracks = list.map((x) => ({ title: x.name, artist: [].concat(x.byArtist || []).map((a) => a.name).join(', ') || albumArtist, album: x.inAlbum?.name || (/Album/.test(d['@type']) ? d.name : ''), duration: isoDur(x.duration) })).filter((x) => x.title);
      }
    } catch {}
  }
  if (!name) name = (/<meta property="og:title" content="([^"]+)"/.exec(html)?.[1] || 'Apple Music playlist').replace(/&amp;/g, '&').replace(/&#39;/g, "'").replace(/ (on|by) Apple Music$/i, '');
  if (!tracks.length) throw Object.assign(new Error('Couldn’t read the songs from Apple Music’s page. Try exporting the playlist from the Music app instead.'), { status: 502 });
  const total = +(/"trackCount":\s*(\d+)/.exec(html)?.[1] || 0) || null;
  return { name, tracks, total, truncated: !!(total && total > tracks.length), source: 'Apple Music' };
}

// ---------- matching on YouTube Music ----------
const VARIANTS = ['live', 'remix', 'cover', 'karaoke', 'instrumental', 'acoustic', 'sped up', 'slowed', 'reverb', 'nightcore', '8d', 'demo', 'tribute', 'lofi', 'extended'];
const norm = (s) => String(s || '').toLowerCase().normalize('NFKD').replace(/[̀-ͯ]/g, '').replace(/&/g, ' and ').replace(/[^\p{L}\p{N}]+/gu, ' ').trim();
const core = (s) => norm(String(s || '')
  .replace(/\s*[([](official|lyric|audio|video|visuali[sz]er|hd|4k|explicit|clean)[^)\]]*[)\]]/gi, '')
  .replace(/\s*[([](feat|ft|with|prod)\.?[^)\]]*[)\]]/gi, '').replace(/\s+(feat|ft)\.?\s.*$/i, '')
  .replace(/\s+-\s+.*(remaster|version|edit|mono|stereo).*$/i, '').replace(/\s*[([][^)\]]*remaster[^)\]]*[)\]]/gi, ''));
const tokens = (s) => new Set(core(s).split(' ').filter(Boolean));
const jaccard = (a, b) => { if (!a.size || !b.size) return 0; let i = 0; for (const x of a) if (b.has(x)) i++; return i / (a.size + b.size - i); };
const variants = (s) => { const n = ` ${norm(s)} `; return VARIANTS.filter((v) => n.includes(` ${v} `)); };

function score(c, src) {
  const titleSim = Math.max(jaccard(tokens(src.title), tokens(c.title)), core(c.title) === core(src.title) ? 1 : 0);
  const sa = src.artists.map(norm).filter(Boolean), ca = (c.artists || []).map((a) => norm(a.name)).filter(Boolean);
  let artistSim = 0;
  for (const a of sa) for (const b of ca) artistSim = Math.max(artistSim, a === b ? 1 : a.includes(b) || b.includes(a) ? 0.8 : jaccard(new Set(a.split(' ')), new Set(b.split(' '))) * 0.7);
  let dPen = 8;
  if (c.duration && src.duration) { const d = Math.abs(c.duration - src.duration); dPen = d <= 3 ? 0 : d <= 8 ? 5 : d <= 20 ? 15 : d <= 45 ? 30 : 55; }
  const allowed = new Set(variants(`${src.title} ${src.album || ''}`));
  const extra = variants(c.title).filter((v) => !allowed.has(v)).length;
  return 55 * titleSim + 35 * artistSim - dPen - 30 * extra - (c.isVideo ? 6 : 0) + (c.isrcHit ? 20 : 0);
}
const flat = (r) => (r?.contents || []).flatMap((s) => s.contents || []).map(normItem).filter((x) => x && x.kind === 'song' && /^[\w-]{11}$/.test(x.id));
const splitArtists = (s) => String(s || '').split(/\s*(?:,|;|&| x | feat\.?| ft\.?)\s*/i).map((x) => x.trim()).filter(Boolean);

const matchCache = new Map();
export async function matchOne(t) {
  const src = { title: String(t.title || '').trim(), artists: splitArtists(t.artist), album: t.album || '', duration: +t.duration || 0 };
  if (!src.title) return null;
  const key = `${norm(src.title)}|${norm(src.artists[0])}|${src.duration}|${t.isrc || ''}`;
  if (matchCache.has(key)) return matchCache.get(key);
  const p = (async () => {
    const c = await yt();
    const q = `${src.artists[0] || ''} ${src.title}`.trim();
    const [byIsrc, bySong] = await Promise.all([
      t.isrc ? c.music.search(String(t.isrc), { type: 'song' }).then(flat).catch(() => []) : [],
      c.music.search(q, { type: 'song' }).then(flat).catch(() => []),
    ]);
    if (byIsrc[0] && (!src.duration || !byIsrc[0].duration || Math.abs(byIsrc[0].duration - src.duration) <= 3)) byIsrc[0].isrcHit = true;
    let best = null;
    const consider = (list) => { for (const x of list) { const s = score(x, src); if (!best || s > best.s) best = { t: x, s }; } };
    consider([...byIsrc.slice(0, 3), ...bySong.slice(0, 8)]);
    if (!best || best.s < 50) consider((await c.music.search(q, { type: 'video' }).then(flat).catch(() => [])).slice(0, 5).map((x) => ({ ...x, isVideo: true })));
    return best && best.s >= 42 ? { track: best.t, score: Math.round(best.s) } : null;
  })();
  matchCache.set(key, p);
  if (matchCache.size > 5000) matchCache.delete(matchCache.keys().next().value);
  p.catch(() => matchCache.delete(key));
  return p;
}

async function pool(items, n, fn) {
  const out = new Array(items.length); let i = 0;
  await Promise.all(Array.from({ length: Math.min(n, items.length) }, async () => { while (i < items.length) { const k = i++; out[k] = await fn(items[k]).catch(() => null); } }));
  return out;
}

export function importRouter() {
  const r = express.Router();
  // A Spotify or Apple Music share link → the playlist's name and songs
  r.post('/link', async (req, res) => {
    const url = String(req.body?.url || '').trim();
    try {
      if (spotifyTarget(url)) return res.json({ ...(await fromSpotify(url)), source: 'Spotify' });
      if (appleTarget(url)) return res.json(await fromApple(url));
      res.status(400).json({ error: 'Paste a link to a Spotify or Apple Music playlist or album.' });
    } catch (e) { console.error('[import link]', e.message); res.status(e.status || 502).json({ error: e.message }); }
  });
  r.post('/spotify', async (req, res) => {
    try { res.json(await fromSpotify(req.body?.url)); }
    catch (e) { console.error('[import spotify]', e.message); res.status(e.status || 502).json({ error: e.message }); }
  });
  // Match a batch (the client sends ~20 at a time so it can show progress)
  r.post('/match', async (req, res) => {
    const tracks = Array.isArray(req.body?.tracks) ? req.body.tracks.slice(0, 40) : [];
    try {
      const results = await pool(tracks, 4, matchOne);
      res.json({ results: results.map((m) => (m ? { track: m.track, score: m.score } : null)) });
    } catch (e) { res.status(502).json({ error: e.message }); }
  });
  return r;
}
