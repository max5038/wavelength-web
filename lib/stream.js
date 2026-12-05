// Audio-only playback: resolve a YouTube audio stream URL on the server and proxy the bytes to the browser.
// (googlevideo URLs are bound to the IP that requested them, so the browser can't fetch them directly.)
//
// Resolution order:
//   1. youtubei.js, trying several InnerTube clients until one returns a playable audio URL
//   2. yt-dlp, if it's installed (STREAM_BACKEND=auto), as a fallback when YouTube breaks youtubei.js
import { spawn, spawnSync } from 'node:child_process';
import { once } from 'node:events';
import { ytPlayer, resetPlayerSession } from './yt.js';

const ID_RE = /^[\w-]{11}$/;
const BACKEND = (process.env.STREAM_BACKEND || 'auto').toLowerCase(); // auto | youtubei | ytdlp
const CLIENTS = (process.env.STREAM_CLIENTS || 'VISIONOS,ANDROID_VR,IOS,TV_SIMPLY,YTMUSIC,TV,WEB_EMBEDDED').split(',').map((s) => s.trim()).filter(Boolean);
const YTDLP = process.env.YTDLP_PATH || 'yt-dlp';
const CHUNK = +process.env.STREAM_CHUNK_BYTES || 1024 * 1024; // fetch upstream in 1 MB ranges: YouTube refuses large ranges from clients without a PO token
export const DEFAULT_UA = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36';

let preferredClient = null;
const resolved = new Map(); // `${id}:${codec}` -> { url, mime, length, ua, expires, via }
const inflight = new Map();

let ytdlpAvailable = null;
function hasYtdlp() {
  if (ytdlpAvailable === null) {
    try { ytdlpAvailable = spawnSync(YTDLP, ['--version'], { timeout: 10000 }).status === 0; } catch { ytdlpAvailable = false; }
    if (ytdlpAvailable) console.log('[stream] yt-dlp found, will be used as a fallback');
  }
  return ytdlpAvailable;
}

function expiryOf(url) {
  try { const e = +new URL(url).searchParams.get('expire'); if (e) return e * 1000 - 10 * 60 * 1000; } catch {}
  return Date.now() + 4 * 3600 * 1000;
}

export function pickFormat(info, codec) {
  const all = [...(info.streaming_data?.adaptive_formats || []), ...(info.streaming_data?.formats || [])];
  let audio = all.filter((f) => f.has_audio && !f.has_video && (f.url || f.signature_cipher || f.cipher));
  // prefer the original-language, non-DRC (dynamic range compressed) track
  const orig = audio.filter((f) => !f.is_drc && (f.audio_track ? f.audio_track.audio_is_default : true));
  if (orig.length) audio = orig;
  const want = codec === 'opus' ? 'opus' : 'mp4a';
  const pool = audio.filter((f) => f.mime_type?.includes(want));
  const list = (pool.length ? pool : audio).sort((a, b) => (b.bitrate || 0) - (a.bitrate || 0));
  return list[0] || null;
}

// Check the URL really serves the whole file. YouTube often lets clients without a "PO token" fetch only the first
// part of a stream and answers 403 after that, so test a range from the middle as well as the start.
export async function probe(url, ua, length = 0) {
  // test exactly what the relay will ask for: a full first chunk, plus a chunk-sized range from the middle
  const span = Math.min(CHUNK, length || CHUNK) - 1;
  const ranges = [`0-${span}`];
  if (length > CHUNK * 2) { const m = Math.floor(length * 0.6); ranges.push(`${m}-${Math.min(length - 1, m + span)}`); }
  try {
    // both ranges at once (one round trip instead of two); only the response headers are waited for
    const statuses = await Promise.all(ranges.map(async (r) => {
      const res = await fetch(url, { headers: { Range: `bytes=${r}`, 'User-Agent': ua }, signal: AbortSignal.timeout(8000) });
      res.body?.cancel().catch(() => {});
      return res.status;
    }));
    for (const [i, st] of statuses.entries()) {
      if (st !== 206 && st !== 200) return i === 0 ? st : `${st} partway through the file`;
    }
    return true;
  } catch (e) { return e.message; }
}

// A client whose stream URLs just passed the range check is trusted for a while, so the next songs start
// without it (the relay still recovers by itself if a stream fails partway).
const PROBE_TRUST_MS = 10 * 60e3;
const probedOk = new Map(); // client -> trusted until
export function distrustClient(via) { if (via?.startsWith('youtubei:')) probedOk.delete(via.slice(9)); }

async function viaYoutubei(id, codec, avoid = new Set()) {
  const c = await ytPlayer();
  const { Constants } = await import('youtubei.js');
  const order = (preferredClient ? [preferredClient, ...CLIENTS.filter((x) => x !== preferredClient)] : CLIENTS).filter((x) => !avoid.has(`youtubei:${x}`));
  const errors = [];
  for (const client of order) {
    try {
      const info = await c.getBasicInfo(id, { client });
      const ps = info.playability_status;
      if (ps?.status && ps.status !== 'OK') {
        errors.push(`${client}: ${ps.status}${ps.reason ? ' – ' + ps.reason : ''}`);
        if (ps.status === 'ERROR') break; // removed / private — no client will help
        continue;
      }
      const fmt = pickFormat(info, codec);
      if (!fmt) { errors.push(`${client}: no audio formats`); continue; }
      const url = await fmt.decipher(c.session.player);
      if (!url) { errors.push(`${client}: could not decipher URL`); continue; }
      const ua = Constants?.CLIENTS?.[client]?.USER_AGENT || DEFAULT_UA;
      const ok = (probedOk.get(client) || 0) > Date.now() ? true : await probe(url, ua, +fmt.content_length || 0);
      if (ok !== true) { probedOk.delete(client); errors.push(`${client}: upstream ${ok}`); continue; }
      probedOk.set(client, Date.now() + PROBE_TRUST_MS);
      preferredClient = client;
      return { url, ua, mime: (fmt.mime_type || 'audio/mp4').split(';')[0], length: +fmt.content_length || 0, expires: expiryOf(url), via: `youtubei:${client}` };
    } catch (e) {
      errors.push(`${client}: ${e.message}`);
      if (/player|decipher|evaluat/i.test(e.message)) resetPlayerSession(); // new player script shipped; refetch next time
    }
  }
  throw new Error(errors.join(' | ') || 'no clients configured');
}

export function viaYtdlp(id, codec) {
  return new Promise((resolve, reject) => {
    const fmt = codec === 'opus' ? 'bestaudio[acodec=opus]/bestaudio' : 'bestaudio[ext=m4a]/bestaudio[acodec^=mp4a]/bestaudio';
    const p = spawn(YTDLP, ['-f', fmt, '-j', '--no-playlist', '--no-warnings', `https://music.youtube.com/watch?v=${id}`], { timeout: 45000 });
    let out = '', err = '';
    p.stdout.on('data', (d) => (out += d));
    p.stderr.on('data', (d) => (err += d));
    p.on('error', reject);
    p.on('close', (code) => {
      if (code !== 0) return reject(new Error(`yt-dlp: ${err.trim().split('\n').pop() || 'exit ' + code}`));
      try {
        const j = JSON.parse(out);
        const ext = j.ext || j.audio_ext;
        resolve({
          url: j.url, ua: j.http_headers?.['User-Agent'] || DEFAULT_UA,
          mime: ext === 'webm' ? 'audio/webm' : ext === 'm4a' || ext === 'mp4' ? 'audio/mp4' : 'audio/' + ext,
          length: +j.filesize || 0, expires: expiryOf(j.url), via: 'yt-dlp',
        });
      } catch (e) { reject(e); }
    });
  });
}

export async function resolveStream(id, codec = 'aac', { fresh = false, avoid = null } = {}) {
  if (!ID_RE.test(id)) throw new Error('bad id');
  const key = `${id}:${codec}`;
  const hit = resolved.get(key);
  if (!fresh && hit && hit.expires > Date.now()) return hit;
  // a method that just failed for this song is skipped on the retry (and stops being the preferred client)
  const skip = new Set(avoid ? [avoid] : []);
  if (avoid) distrustClient(avoid);
  if (avoid && preferredClient && avoid === `youtubei:${preferredClient}`) preferredClient = null;
  if (inflight.has(key)) return inflight.get(key);
  const p = (async () => {
    let src, err;
    if (BACKEND !== 'ytdlp') { try { src = await viaYoutubei(id, codec, skip); } catch (e) { err = e; } }
    if (!src && BACKEND !== 'youtubei' && hasYtdlp() && !skip.has('yt-dlp')) { try { src = await viaYtdlp(id, codec); } catch (e) { err = new Error(`${err?.message || ''} | ${e.message}`); } }
    if (!src) { console.error(`[stream ${id}] FAILED: ${err?.message || 'no stream backend available'}`); throw err || new Error('no stream backend available'); }
    if (!src.length) {
      try { // learn the size so we can serve proper ranges
        const r = await fetch(src.url, { headers: { Range: 'bytes=0-0', 'User-Agent': src.ua } });
        r.body?.cancel().catch(() => {});
        const m = /\/(\d+)$/.exec(r.headers.get('content-range') || ''); if (m) src.length = +m[1];
      } catch {}
    }
    if (src.via === 'yt-dlp' && src.length) {
      const ok = await probe(src.url, src.ua, src.length);
      if (ok !== true) { console.error(`[stream ${id}] FAILED: yt-dlp URL refused (${ok})`); throw new Error(`yt-dlp URL refused (${ok})`); }
    }
    console.log(`[stream ${id}] ok via ${src.via} · ${src.mime} · ${src.length ? (src.length / 1e6).toFixed(1) + ' MB' : 'size unknown'}`);
    resolved.set(key, src);
    if (resolved.size > 2000) resolved.delete(resolved.keys().next().value);
    return src;
  })().finally(() => inflight.delete(key));
  inflight.set(key, p);
  return p;
}

function parseRange(h, total) {
  const m = /^bytes=(\d*)-(\d*)$/.exec(h || '');
  if (!m || (!m[1] && !m[2])) return null;
  let start, end;
  if (!m[1]) { start = Math.max(0, total - +m[2]); end = total - 1; }
  else { start = +m[1]; end = m[2] ? Math.min(+m[2], total - 1) : total - 1; }
  return start <= end && start < total ? { start, end } : 'invalid';
}

async function fetchRange(src, start, end, signal) {
  return fetch(src.url, { headers: { Range: `bytes=${start}-${end}`, 'User-Agent': src.ua }, signal });
}

export async function streamHandler(req, res) {
  const id = req.videoId || req.params.id;
  if (!ID_RE.test(id)) return res.status(400).json({ error: 'bad id' });
  const codec = req.query.codec === 'opus' ? 'opus' : 'aac';
  const ac = new AbortController();
  res.on('close', () => ac.abort());

  let src, first, range;
  for (let attempt = 0; attempt < 3; attempt++) {
    try { src = await resolveStream(id, codec, { fresh: attempt > 0 || req.query.fresh === '1', avoid: attempt > 0 ? src?.via : null }); }
    catch (e) {
      console.error(`[stream ${id}]`, e.message);
      return res.status(502).json({ error: 'Could not get audio for this track', detail: e.message });
    }
    const total = src.length;
    range = total ? parseRange(req.headers.range, total) : null;
    if (range === 'invalid') return res.status(416).set('Content-Range', `bytes */${total}`).end();
    const start = range ? range.start : 0;
    const end = total ? Math.min((range ? range.end : total - 1), start + CHUNK - 1) : '';
    try { first = await fetchRange(src, start, end, ac.signal); } catch (e) { if (ac.signal.aborted) return; first = null; }
    if (first && (first.status === 206 || first.status === 200)) break;
    console.warn(`[stream ${id}] upstream answered ${first ? first.status : 'nothing'} (attempt ${attempt + 1}), re-resolving`);
    first?.body?.cancel().catch(() => {});
    first = null; // URL expired or got rejected → re-resolve once
  }
  if (!first) { console.error(`[stream ${id}] FAILED: googlevideo refused the stream from every method tried`); return res.status(502).json({ error: 'Upstream refused the audio stream' }); }

  const total = src.length;
  res.setHeader('Content-Type', src.mime);
  res.setHeader('Accept-Ranges', 'bytes');
  res.setHeader('Cache-Control', 'private, max-age=3600');
  let start = 0, end;
  if (total) {
    start = range ? range.start : 0;
    end = range ? range.end : total - 1;
    res.status(range ? 206 : 200);
    res.setHeader('Content-Length', end - start + 1);
    if (range) res.setHeader('Content-Range', `bytes ${start}-${end}/${total}`);
  } else {
    // size unknown: just relay what upstream gave us
    res.status(first.status === 206 && req.headers.range ? 206 : 200);
    for (const h of ['content-length', 'content-range']) { const v = first.headers.get(h); if (v && (h !== 'content-range' || req.headers.range)) res.setHeader(h, v); }
  }

  try {
    let upstream = first, pos = start;
    for (;;) {
      for await (const chunk of upstream.body) {
        pos += chunk.length;
        if (!res.write(chunk)) await once(res, 'drain');
      }
      if (!total || pos > end) break;
      upstream = await fetchRange(src, pos, Math.min(end, pos + CHUNK - 1), ac.signal);
      if (upstream.status !== 206 && upstream.status !== 200) {
        // URL went bad mid-song: get a fresh one; if it's the same file (same size), carry on from this byte
        upstream.body?.cancel().catch(() => {});
        const fresh = await resolveStream(id, codec, { fresh: true, avoid: src.via });
        if (fresh.length !== total) throw new Error(`upstream ${upstream.status} mid-stream`);
        src = fresh;
        upstream = await fetchRange(src, pos, Math.min(end, pos + CHUNK - 1), ac.signal);
        if (upstream.status !== 206 && upstream.status !== 200) throw new Error('upstream ' + upstream.status);
        console.warn(`[stream ${id}] recovered mid-stream at byte ${pos}`);
      }
      if (+upstream.headers.get('content-length') === 0) throw new Error('upstream sent no data');
    }
    res.end();
  } catch (e) {
    if (!ac.signal.aborted) console.error(`[stream ${id}] relay failed:`, e.message);
    res.destroy();
  }
}
