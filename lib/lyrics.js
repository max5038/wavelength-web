// Time-synced lyrics from LRCLIB (https://lrclib.net), a free, open lyrics database. No key needed.
// YouTube Music's own lyrics are plain text, so this is what makes the "follow along" view possible.
const API = 'https://lrclib.net';
const UA = 'Wavelength/3.2 (self-hosted music player)';
const cache = new Map();

const clean = (s) => String(s || '')
  .replace(/\s*[([](official|lyric|audio|video|visuali[sz]er|remaster|hd|4k|explicit|clean|mv|m\/v)[^)\]]*[)\]]/gi, '')
  .replace(/\s*[([](feat|ft|with)\.?[^)\]]*[)\]]/gi, '')
  .replace(/\s+(feat|ft)\.?\s.*$/i, '')
  .replace(/\s+-\s+.*(remaster|version|edit).*$/i, '')
  .trim();
const mainArtist = (a) => String(a || '').split(/\s*(?:,|&| x | feat\.?| ft\.?| and )\s*/i)[0].trim();

async function get(path) {
  try {
    const r = await fetch(API + path, { headers: { 'User-Agent': UA, Accept: 'application/json' }, signal: AbortSignal.timeout(7000) });
    if (r.status === 404) return null;
    if (!r.ok) throw new Error(`LRCLIB ${r.status}`);
    return await r.json();
  } catch (e) { console.warn('[lyrics]', e.message); return null; }
}

// "[01:23.45]text" → [{ t: 83.45, text }]. Handles several timestamps per line and the [offset:] tag.
export function parseLrc(lrc) {
  if (!lrc) return null;
  let offset = 0; const out = [];
  for (const raw of String(lrc).split(/\r?\n/)) {
    const off = /^\[offset:\s*([+-]?\d+)\]/i.exec(raw); if (off) { offset = +off[1] / 1000; continue; }
    const stamps = [...raw.matchAll(/\[(\d{1,3}):(\d{1,2}(?:[.:]\d{1,3})?)\]/g)];
    if (!stamps.length) continue;
    const text = raw.replace(/\[[^\]]*\]/g, '').replace(/<\d{1,3}:\d{1,2}(?:[.:]\d{1,3})?>/g, '').trim();
    for (const m of stamps) out.push({ t: Math.max(0, +m[1] * 60 + parseFloat(m[2].replace(':', '.')) - offset), text });
  }
  out.sort((a, b) => a.t - b.t);
  return out.length ? out : null;
}

export async function findLyrics({ title, artist, album, duration }) {
  const t = clean(title), a = mainArtist(artist), d = Math.round(+duration || 0);
  if (!t || !a) return null;
  const key = `${t}|${a}|${d}`.toLowerCase();
  if (cache.has(key)) return cache.get(key);
  const p = (async () => {
    const base = { track_name: t, artist_name: a };
    // 1) exact lookup (LRCLIB matches duration within ±2 s), with and without the album name
    let hit = null;
    if (d) {
      if (album) hit = await get('/api/get?' + new URLSearchParams({ ...base, album_name: clean(album), duration: d }));
      if (!hit?.syncedLyrics) hit = (await get('/api/get?' + new URLSearchParams({ ...base, duration: d }))) || hit;
    }
    // 2) search, preferring synced lyrics whose length matches the song
    if (!hit?.syncedLyrics) {
      const list = (await get('/api/search?' + new URLSearchParams(base))) || [];
      const ok = (x) => !d || !x.duration || Math.abs(x.duration - d) <= 4;
      hit = list.find((x) => x.syncedLyrics && ok(x)) || (hit?.plainLyrics ? hit : null) || list.find((x) => x.plainLyrics && ok(x)) || hit;
    }
    if (!hit || hit.instrumental) return hit?.instrumental ? { instrumental: true } : null;
    return { synced: parseLrc(hit.syncedLyrics), text: hit.plainLyrics || '', source: 'Lyrics from LRCLIB' };
  })();
  cache.set(key, p);
  if (cache.size > 2000) cache.delete(cache.keys().next().value);
  p.catch(() => cache.delete(key));
  return p;
}
