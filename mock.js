// Offline fixture data for UI development: MOCK=1 npm start
import express from 'express';
import { parseLrc } from './lib/lyrics.js';
const colors = ['#e13300', '#1e3264', '#8d67ab', '#27856a', '#ba5d07', '#dc148c', '#477d95', '#608108'];
const art = (i, label = '') => 'data:image/svg+xml,' + encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><defs><linearGradient id="g" x2="1" y2="1"><stop offset="0" stop-color="${colors[i % 8]}"/><stop offset="1" stop-color="${colors[(i + 3) % 8]}"/></linearGradient></defs><rect width="100" height="100" fill="url(#g)"/><circle cx="${30 + (i * 17) % 40}" cy="${30 + (i * 11) % 40}" r="18" fill="rgba(255,255,255,.25)"/><text x="8" y="92" font-family="sans-serif" font-size="11" font-weight="700" fill="#fff">${label}</text></svg>`);
const A = ['Nova Lane', 'The Paper Kites', 'Sol Rivera', 'Midnight Atlas', 'June Harbor', 'Kairo'];
const artist = (i) => ({ name: A[i % A.length], id: 'UCmock' + (i % A.length) });
const song = (i) => ({ kind: 'song', id: 'vid' + String(i).padStart(8, '0'), title: ['Golden Hour', 'Neon Rain', 'Slow Motion', 'Paper Planes', 'Afterglow', 'Northern Lights', 'Static', 'Velvet Sky', 'Undertow', 'Satellite'][i % 10] + (i > 9 ? ` (${['Live', 'Remix', 'Acoustic'][i % 3]})` : ''), artists: [artist(i)], album: { name: 'Album ' + (i % 5 + 1), id: 'MPREmock' + (i % 5) }, duration: 150 + (i * 37) % 120, thumb: art(i), subtitle: A[i % A.length] });
const album = (i) => ({ kind: 'album', id: 'MPREmock' + i, title: ['Blue Hours', 'Weightless', 'Coastline', 'Echoes', 'Daydreamer', 'Low Tide'][i % 6], subtitle: `Album • ${A[i % 6]}`, thumb: art(i + 2, 'ALBUM'), artists: [artist(i)] });
const pl = (i) => ({ kind: 'playlist', id: 'VLmock' + i, title: ['Chill Vibes', 'Late Night Drive', 'Focus Flow', 'Indie Mix', 'Morning Coffee', 'Workout Hits'][i % 6], subtitle: 'Playlist • YouTube Music', thumb: art(i + 5, 'MIX') });
const ar = (i) => ({ kind: 'artist', id: 'UCmock' + i, title: A[i % 6], subtitle: '1.2M subscribers', thumb: art(i + 1) });
const range = (n, f, o = 0) => Array.from({ length: n }, (_, i) => f(i + o));
export function mockRouter() {
  const r = express.Router();
  r.get('/home', (_q, s) => s.json({ sections: [{ title: 'Quick picks', items: range(8, song) }, { title: 'Mixed for you', items: range(6, pl) }, { title: 'New releases', items: range(6, album) }, { title: 'Recommended artists', items: range(6, ar) }] }));
  r.get('/search', (q, s) => s.json({ sections: q.query.type === 'song' ? [{ title: 'Songs', items: range(20, song) }] : [{ title: 'Top result', items: [ar(0)] }, { title: 'Songs', items: range(4, song) }, { title: 'Albums', items: range(6, album) }, { title: 'Artists', items: range(6, ar) }, { title: 'Community playlists', items: range(6, pl) }] }));
  r.get('/suggest', (q, s) => s.json({ suggestions: range(5, (i) => `${q.query.q} ${['remix', 'live', 'lyrics', 'acoustic', 'slowed'][i]}`) }));
  r.get('/album/:id', (q, s) => { const i = +q.params.id.slice(-1) || 0; const a = album(i); s.json({ kind: 'album', id: a.id, title: a.title, subtitle: 'Album • 2024', owner: A[i % 6], ownerId: 'UCmock' + (i % 6), thumb: a.thumb, tracks: range(11, (j) => ({ ...song(j), thumb: a.thumb, album: { name: a.title, id: a.id } })), sections: [{ title: 'More by ' + A[i % 6], items: range(5, album, 1) }] }); });
  r.get('/playlist/:id', (q, s) => { const p = pl(+q.params.id.slice(-1) || 0); s.json({ kind: 'playlist', id: p.id, title: p.title, owner: 'YouTube Music', subtitle: '', description: 'The perfect soundtrack for slowing down.', thumb: p.thumb, tracks: range(24, song) }); });
  r.get('/artist/:id', (q, s) => { const i = +q.params.id.slice(-1) || 0; s.json({ kind: 'artist', id: q.params.id, title: A[i], subtitle: '1.2M subscribers', description: 'Mock artist bio.', thumb: art(i + 1), sections: [{ title: 'Songs', items: range(10, song) }, { title: 'Albums', items: range(6, album) }, { title: 'Fans might also like', items: range(6, ar, 1) }] }); });
  r.get('/upnext/:id', (_q, s) => s.json({ tracks: range(15, song, 3) }));
  r.get('/lyrics/:id', (q, s) => {
    const words = ['Turn the lights down low', 'Hear the city breathing slow', '', 'Every word you never said', 'Echoes softly in my head', 'Hold on, hold on', 'We were golden for a while', 'Hiding sorrow in a smile', '', 'Turn the lights down low', 'Let the night just let us go'];
    const lrc = words.map((w, i) => `[00:${(2 + i * 2.6).toFixed(2).padStart(5, '0')}]${w}`).join('\n');
    s.json(q.query.title ? { synced: parseLrc(lrc), text: words.join('\n'), source: 'Lyrics from Mock' } : { text: words.join('\n'), source: 'Source: Mock' });
  });
  r.get('/alternates', (_q, s) => s.json({ ids: [] }));
  r.post('/import/link', (q, s) => s.json({ name: /apple/.test(q.body.url) ? 'Apple Favourites' : 'Road Trip Mix', tracks: range(23, (i) => ({ title: song(i).title, artist: A[i % 6], duration: song(i).duration })), total: 23, truncated: false, source: /apple/.test(q.body.url) ? 'Apple Music' : 'Spotify' }));
  r.post('/import/spotify', (q, s) => s.json({ name: 'Road Trip Mix', tracks: range(23, (i) => ({ title: song(i).title, artist: A[i % 6], duration: song(i).duration })), total: 23, truncated: false }));
  r.post('/import/match', (q, s) => setTimeout(() => s.json({ results: (q.body.tracks || []).map((t, i) => (/zzz/i.test(t.title) ? null : { track: { ...song(i + t.title.length), title: t.title }, score: 90 })) }), 250));
  // a short sine tone per track, so playback, seeking and auto-advance can be tested offline
  r.get('/prepare/:id', (_q, s) => s.status(204).end());
  r.get('/stream/:id', (q, s) => {
    const n = parseInt(q.params.id.replace(/\D/g, '').slice(-3) || '0', 10);
    const wav = tone(220 + (n % 12) * 40, +(process.env.MOCK_SECONDS || 6));
    const m = /^bytes=(\d*)-(\d*)$/.exec(q.headers.range || '');
    s.set({ 'Content-Type': 'audio/wav', 'Accept-Ranges': 'bytes' });
    if (!m) return s.set('Content-Length', wav.length).end(wav);
    const start = m[1] ? +m[1] : wav.length - +m[2], end = m[1] && m[2] ? Math.min(+m[2], wav.length - 1) : wav.length - 1;
    s.status(206).set({ 'Content-Range': `bytes ${start}-${end}/${wav.length}`, 'Content-Length': end - start + 1 }).end(wav.subarray(start, end + 1));
  });
  return r;
}

function tone(freq, secs, rate = 22050) {
  const n = Math.floor(secs * rate), b = Buffer.alloc(44 + n * 2);
  b.write('RIFF', 0); b.writeUInt32LE(36 + n * 2, 4); b.write('WAVE', 8); b.write('fmt ', 12);
  b.writeUInt32LE(16, 16); b.writeUInt16LE(1, 20); b.writeUInt16LE(1, 22); b.writeUInt32LE(rate, 24);
  b.writeUInt32LE(rate * 2, 28); b.writeUInt16LE(2, 32); b.writeUInt16LE(16, 34); b.write('data', 36); b.writeUInt32LE(n * 2, 40);
  for (let i = 0; i < n; i++) b.writeInt16LE(Math.round(Math.sin((2 * Math.PI * freq * i) / rate) * 6000 * Math.min(1, i / 2000, (n - i) / 2000)), 44 + i * 2);
  return b;
}
