// Diagnose playback problems step by step:   npm run doctor   (or: node scripts/doctor.js "artist song")
// Tests: YouTube Music search → player script → every YouTube client → yt-dlp.
import { spawnSync } from 'node:child_process';
import { load } from '../lib/db.js';
import { yt, ytPlayer, normItem, dedupeSongs } from '../lib/yt.js';
import { pickFormat, probe, viaYtdlp, DEFAULT_UA } from '../lib/stream.js';

load();
const query = process.argv[2] || 'daft punk get lucky';
const CLIENTS = ['ANDROID_VR', 'TV', 'TV_SIMPLY', 'VISIONOS', 'IOS', 'YTMUSIC', 'WEB_EMBEDDED', 'MWEB', 'WEB', 'ANDROID'];
const ok = (m) => console.log(`  \x1b[32m✔\x1b[0m ${m}`);
const bad = (m) => console.log(`  \x1b[31m✘\x1b[0m ${m}`);
const step = (m) => console.log(`\n\x1b[1m${m}\x1b[0m`);
const t0 = () => { const s = Date.now(); return () => `${Date.now() - s} ms`; };

console.log(`Wavelength doctor — Node ${process.version} on ${process.platform} — test song: "${query}"`);
let videoId = null;

step('1. YouTube Music search');
try {
  const el = t0();
  const c = await yt();
  const r = await c.music.search(query, { type: 'song' });
  const items = (r.contents || []).flatMap((s) => s.contents || []).map(normItem).filter((x) => x?.kind === 'song');
  if (!items.length) throw new Error('search returned nothing');
  const unique = dedupeSongs(items, query);
  for (const t of unique.slice(0, 3)) console.log(`     ${t.id}  ${t.title} — ${t.artists.map((a) => a.name).join(', ')} (${t.duration}s)`);
  videoId = unique[0].id;
  ok(`${items.length} results, ${unique.length} after removing duplicates (${el()})`);
} catch (e) { bad(`YouTube Music search failed: ${e.message}`); }
if (!videoId) { videoId = 'dQw4w9WgXcQ'; console.log(`  (using a fallback test video ${videoId})`); }

step('2. YouTube player script (needed to unlock some audio URLs)');
let c;
try {
  const el = t0();
  c = await ytPlayer();
  ok(`player ${c.session.player?.player_id || '(id unknown)'} loaded (${el()})`);
} catch (e) { bad(`could not load the player script: ${e.message}`); }

step(`3. Audio from each YouTube client for ${videoId}`);
const working = [];
if (c) {
  const { Constants } = await import('youtubei.js');
  for (const client of CLIENTS) {
    const el = t0();
    try {
      const info = await c.getBasicInfo(videoId, { client });
      const ps = info.playability_status;
      if (ps?.status && ps.status !== 'OK') { bad(`${client.padEnd(13)} ${ps.status}${ps.reason ? ' – ' + ps.reason : ''}`); continue; }
      const fmt = pickFormat(info, 'opus') || pickFormat(info, 'aac');
      if (!fmt) { bad(`${client.padEnd(13)} no audio formats returned`); continue; }
      const url = await fmt.decipher(c.session.player);
      const res = await probe(url, Constants?.CLIENTS?.[client]?.USER_AGENT || DEFAULT_UA, +fmt.content_length || 0);
      if (res === true) {
        // make sure the bytes really are audio, from the start AND from the middle of the file
        const ua = Constants?.CLIENTS?.[client]?.USER_AGENT || DEFAULT_UA;
        const head = Buffer.from(await (await fetch(url, { headers: { Range: 'bytes=0-15', 'User-Agent': ua } })).arrayBuffer());
        const isWebm = head.subarray(0, 4).toString('hex') === '1a45dfa3', isMp4 = head.subarray(4, 8).toString() === 'ftyp';
        const len = +fmt.content_length || 0;
        const mid = len ? (await fetch(url, { headers: { Range: `bytes=${Math.floor(len * 0.6)}-${Math.floor(len * 0.6) + 65535}`, 'User-Agent': ua } })) : null;
        const midOk = !mid || mid.status === 206 || mid.status === 200; mid?.body?.cancel().catch(() => {});
        if (!isWebm && !isMp4) bad(`${client.padEnd(13)} returned data that isn't audio (starts with ${head.subarray(0, 8).toString('hex')})`);
        else if (!midOk) bad(`${client.padEnd(13)} start works but the middle of the file is refused (${mid.status}) — songs would cut out`);
        else { ok(`${client.padEnd(13)} works — ${fmt.mime_type?.split(';')[0]} ${Math.round((fmt.bitrate || 0) / 1000)} kbps, valid ${isWebm ? 'WebM' : 'MP4'} audio (${el()})`); working.push(client); }
      }
      else bad(`${client.padEnd(13)} got a URL but googlevideo answered ${res}`);
    } catch (e) { bad(`${client.padEnd(13)} ${e.message.split('\n')[0].slice(0, 160)}`); }
  }
}

step('4. yt-dlp fallback');
const ver = spawnSync(process.env.YTDLP_PATH || 'yt-dlp', ['--version'], { encoding: 'utf8', timeout: 15000 });
if (ver.status !== 0) bad('yt-dlp is not installed (optional, but a good backup)');
else {
  ok(`yt-dlp ${ver.stdout.trim()} found`);
  try {
    const el = t0();
    const s = await viaYtdlp(videoId, 'opus');
    const res = await probe(s.url, s.ua, s.length || 0);
    res === true ? ok(`yt-dlp audio works (${el()})`) : bad(`yt-dlp URL refused: ${res}`);
    if (res === true) working.push('yt-dlp');
  } catch (e) { bad(`yt-dlp failed: ${e.message.slice(0, 300)}`); }
}

step('Summary');
if (working.length) {
  ok(`audio works via: ${working.join(', ')}`);
  const clients = working.filter((w) => w !== 'yt-dlp');
  if (clients.length) console.log(`\n  To try only what works here, start the server with:\n    Linux/Mac:           STREAM_CLIENTS=${clients.join(',')} npm start\n    Windows PowerShell:  $env:STREAM_CLIENTS='${clients.join(',')}'; npm start`);
} else {
  bad('no way to get audio worked from this machine.');
  console.log(`  Common causes:
   • "Sign in to confirm you're not a bot" / LOGIN_REQUIRED on every client → YouTube is blocking this IP
     (common on VPS / cloud servers; try from a home connection).
   • googlevideo answered 403 everywhere → clients now need a PO token; update:  npm update youtubei.js
   • install yt-dlp as a backup:  Windows: winget install yt-dlp.yt-dlp   ·   Linux/Mac: see github.com/yt-dlp/yt-dlp`);
}
process.exit(0);
