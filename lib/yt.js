// YouTube Music metadata: client setup, response normalizers and the /api music routes.
import express from 'express';
import vm from 'node:vm';
import { findLyrics } from './lyrics.js';

const instances = new Map();
let shimmed = false;
// Two sessions: metadata calls don't need YouTube's player script, so a failure to fetch/parse it
// (which happens whenever YouTube ships a new player) can never take search and browsing down with it.
async function session(withPlayer) {
  if (!instances.has(withPlayer)) {
    const { Innertube, UniversalCache, Platform, Parser } = await import('youtubei.js');
    if (!shimmed) {
      shimmed = true;
      // YouTube adds new UI element types all the time. youtubei.js copes with unknown ones automatically,
      // but prints a huge "this is a bug" warning for each. Log one short line per type instead (or set YT_DEBUG=1).
      if (process.env.YT_DEBUG !== '1') {
        const seen = new Set();
        Parser.setParserErrorHandler(({ classname, error_type, error }) => {
          const key = `${error_type}:${classname}`;
          if (seen.has(key)) return;
          seen.add(key);
          console.warn(`[youtubei] ${error_type} ${classname}${error?.message ? ': ' + error.message : ''} (harmless; npm update youtubei.js to clear)`);
        });
      }
      // youtubei.js needs a JS evaluator to run YouTube's signature / "n" transforms from the player script.
      // It's YouTube's own code; run it in a separate VM context with a timeout rather than in our global scope.
      Platform.shim.eval = (data) => {
        // data.output is a function body ending in `return process(...)`, so run it inside a function.
        const code = `(function () {\n${data.output}\n})()`;
        return vm.runInNewContext(code, { URL, URLSearchParams, TextEncoder, TextDecoder }, { timeout: 5000 });
      };
    }
    const p = Innertube.create({
      cache: new UniversalCache(false),
      lang: process.env.YT_LANG || 'en',
      location: process.env.YT_REGION || 'US',
      retrieve_player: withPlayer,
    }).catch((e) => { instances.delete(withPlayer); throw e; });
    instances.set(withPlayer, p);
  }
  return instances.get(withPlayer);
}
export const yt = () => session(false);
export const ytPlayer = () => session(true);
export function resetPlayerSession() { instances.delete(true); }

// ---------- tiny TTL cache ----------
const cache = new Map();
const TTL = 1000 * 60 * 20;
export async function cached(key, fn) {
  const hit = cache.get(key);
  if (hit && Date.now() - hit.t < TTL) return hit.v;
  const v = await fn();
  cache.set(key, { v, t: Date.now() });
  if (cache.size > 500) cache.delete(cache.keys().next().value);
  return v;
}

// ---------- normalizers ----------
const T = (x) => (x == null ? '' : typeof x === 'string' ? x : (x.text ?? x.toString?.() ?? '')).trim();

function thumb(x, size = 544) {
  let arr = x;
  if (arr && !Array.isArray(arr)) arr = arr.contents ?? arr.thumbnails ?? arr.thumbnail;
  if (arr && !Array.isArray(arr)) arr = arr.contents ?? arr.thumbnails;
  if (!Array.isArray(arr) || !arr.length) return '';
  const best = [...arr].sort((a, b) => (b.width || 0) - (a.width || 0))[0];
  let u = best?.url || '';
  if (u.startsWith('//')) u = 'https:' + u;
  return u.replace(/=w\d+-h\d+[^/]*$/, `=w${size}-h${size}-l90-rj`);
}

const people = (list) => (list || []).filter(Boolean).map((a) => ({ name: a.name, id: a.channel_id || a.endpoint?.payload?.browseId }));

function kindFromBrowseId(id = '') {
  if (id.startsWith('MPRE')) return 'album';
  if (id.startsWith('UC')) return 'artist';
  if (/^(VL|PL|RD|OLAK|MPSP)/.test(id)) return 'playlist';
  return null;
}

export function normItem(it) {
  if (!it) return null;
  if (it.type === 'PlaylistPanelVideo') {
    const artists = people(it.artists);
    return {
      kind: 'song', id: it.video_id, title: T(it.title),
      artists: artists.length ? artists : [{ name: it.author }],
      album: it.album ? { name: it.album.name, id: it.album.id } : null,
      duration: it.duration?.seconds || 0, thumb: thumb(it.thumbnail),
    };
  }
  if (it.type === 'PlaylistPanelVideoWrapper') return normItem(it.primary);
  if (!['MusicResponsiveListItem', 'MusicTwoRowItem', 'MusicMultiRowListItem'].includes(it.type)) return null;

  const p = it.endpoint?.payload || {};
  const overlayVid = it.overlay?.content?.endpoint?.payload?.videoId || it.thumbnail_overlay?.content?.endpoint?.payload?.videoId;
  let kind = it.item_type;
  if (kind === 'non_music_track') kind = 'song';
  if (kind === 'library_artist') kind = 'artist';
  if (!['song', 'video', 'album', 'playlist', 'artist'].includes(kind)) {
    kind = kindFromBrowseId(p.browseId) || (p.videoId || overlayVid ? 'song' : null);
  }
  if (!kind) return null;

  let id;
  if (kind === 'song' || kind === 'video') id = it.id || p.videoId || overlayVid;
  else id = p.browseId || (p.playlistId ? 'VL' + p.playlistId : it.id);
  if (!id) return null;
  if (kind === 'playlist' && !id.startsWith('VL') && !id.startsWith('MPSP')) id = 'VL' + id;

  const title = T(it.title) || T(it.name);
  const artists = people(it.artists?.length ? it.artists : it.authors?.length ? it.authors : it.author ? [it.author] : []);
  return {
    kind: kind === 'video' ? 'song' : kind,
    isVideo: kind === 'video',
    id, title,
    subtitle: T(it.subtitle) || [artists.map((a) => a.name).join(', '), it.album?.name].filter(Boolean).join(' • '),
    artists,
    album: it.album ? { name: it.album.name, id: it.album.id || it.album.endpoint?.payload?.browseId } : null,
    duration: it.duration?.seconds || 0,
    thumb: thumb(it.thumbnails ?? it.thumbnail),
    year: it.year,
  };
}

function normSection(s) {
  if (!s) return null;
  if (s.type === 'MusicCardShelf') {
    const p = s.on_tap?.payload || s.title?.endpoint?.payload || {};
    const top = [];
    const bid = p.browseId;
    const kind = kindFromBrowseId(bid) || (p.videoId ? 'song' : null);
    if (kind) {
      top.push({
        kind, id: kind === 'song' ? p.videoId : bid, title: T(s.title), subtitle: T(s.subtitle),
        artists: [], thumb: thumb(s.thumbnail), duration: 0, top: true,
      });
    }
    const rest = (s.contents || []).map(normItem).filter(Boolean);
    return top.length || rest.length ? { title: 'Top result', items: [...top, ...rest] } : null;
  }
  const title = T(s.header?.title ?? s.title);
  const items = (s.contents || []).map(normItem).filter(Boolean);
  return items.length ? { title, items } : null;
}

function header(h) {
  if (!h) return {};
  const strap = h.strapline_text_one;
  const artistId = strap?.endpoint?.payload?.browseId || strap?.runs?.find?.((r) => r.endpoint)?.endpoint?.payload?.browseId;
  return {
    title: T(h.title),
    subtitle: [T(h.subtitle), T(h.second_subtitle)].filter(Boolean).join(' • '),
    owner: T(strap) || T(h.author?.name),
    ownerId: artistId,
    description: T(h.description?.description ?? h.description),
    thumb: thumb(h.thumbnail ?? h.foreground_thumbnail),
  };
}

// ---------- one entry per song ----------
// YouTube Music returns the same song many times: the album track, the single, a remaster, the music video,
// lyric videos, karaoke and cover uploads, sped-up edits… These helpers collapse that down Spotify-style.
const normText = (s) => String(s || '').toLowerCase().normalize('NFKD').replace(/[̀-ͯ]/g, '').replace(/&/g, ' and ');
const JUNK = ['karaoke', 'tribute', 'cover', 'instrumental', 'nightcore', 'sped up', 'speed up', 'slowed', 'reverb', '8d audio', 'in the style of', 'made famous', 'originally performed', 'lullaby', 'backing track', 'bass boosted', '1 hour', 'loop'];
const isJunk = (t, q) => {
  const text = ` ${normText(`${t.title} ${(t.artists || []).map((a) => a.name).join(' ')}`).replace(/[^\p{L}\p{N}]+/gu, ' ')} `;
  const query = ` ${normText(q).replace(/[^\p{L}\p{N}]+/gu, ' ')} `;
  return JUNK.some((w) => text.includes(` ${w} `) && !query.includes(` ${w} `));
};
export function songKey(t) {
  const title = normText(t.title)
    .replace(/\s*[([][^)\]]*(official|lyric|audio|video|visuali[sz]er|remaster|deluxe|explicit|clean|mono|stereo|album version|single version|radio edit|anniversary|hd|4k)[^)\]]*[)\]]/g, '')
    .replace(/\s*[([](feat|ft|with)\.?[^)\]]*[)\]]/g, '')
    .replace(/\s+(feat|ft)\.?\s.*$/, '')
    .replace(/\s+-\s+.*(remaster|version|edit).*$/, '')
    .replace(/[^\p{L}\p{N}]+/gu, ' ').trim();
  const artist = normText(t.artists?.[0]?.name || '').replace(/\s*-\s*topic$/, '').replace(/vevo$/, '').replace(/[^\p{L}\p{N}]+/gu, '');
  return `${title}|${artist}`;
}
// Keep the first of each song, preferring the audio track over the music video when both appear.
export function dedupeSongs(items, q = '') {
  const out = [], index = new Map();
  for (const t of items) {
    if (!t) continue;
    if (t.kind !== 'song') { out.push(t); continue; }
    if (q !== null && isJunk(t, q)) continue;
    const k = songKey(t);
    if (index.has(k)) {
      const i = index.get(k);
      if (out[i].isVideo && !t.isVideo) out[i] = t; // swap the video for the proper song
      continue;
    }
    index.set(k, out.length); out.push(t);
  }
  // Same song title by other artists (soundalike covers) — drop them when the search names the real artist.
  if (q) {
    const qn = ` ${normText(q).replace(/[^\p{L}\p{N}]+/gu, ' ')} `;
    const named = (t) => (t.artists || []).some((a) => { const n = normText(a.name).replace(/[^\p{L}\p{N}]+/gu, ' ').trim(); return n && qn.includes(` ${n} `); });
    const titleOf = (t) => songKey(t).split('|')[0];
    const real = new Set(out.filter((t) => t.kind === 'song' && named(t)).map(titleOf));
    return out.filter((t) => t.kind !== 'song' || named(t) || !real.has(titleOf(t)));
  }
  return out;
}
const DROP = /^(videos|episodes|podcasts|profiles|podcast episodes|community playlists)$/i;

const wrap = (fn) => async (req, res) => {
  try { res.json(await fn(req)); }
  catch (e) {
    console.error(`[${req.path}]`, e?.message || e);
    res.status(502).json({ error: 'Upstream request to YouTube Music failed', detail: String(e?.message || e) });
  }
};

export function musicRouter() {
  const api = express.Router();
  api.get('/home', wrap(() => cached('home', async () => {
    const c = await yt();
    let feed = await c.music.getHomeFeed();
    const sections = [...(feed.sections || [])];
    for (let i = 0; i < 2 && feed.has_continuation; i++) {
      try { feed = await feed.getContinuation(); sections.push(...(feed.sections || [])); } catch { break; }
    }
    return { sections: sections.map(normSection).filter(Boolean).map((s) => ({ ...s, items: dedupeSongs(s.items, null) })) };
  })));

  api.get('/search', wrap(async (req) => {
    const q = String(req.query.q || '').slice(0, 200);
    const type = ['all', 'song', 'video', 'album', 'playlist', 'artist'].includes(req.query.type) ? req.query.type : 'all';
    if (!q) return { sections: [] };
    return cached(`s:${type}:${q}`, async () => {
      const c = await yt();
      const r = await c.music.search(q, { type });
      let sections = (r.contents || []).map(normSection).filter(Boolean);
      if (type === 'video') return { sections };
      if (type === 'all') {
        sections = sections.filter((s) => !DROP.test(s.title));
        const top = sections.find((s) => s.title === 'Top result');
        const songs = sections.find((s) => /^songs$/i.test(s.title));
        if (top && songs) {
          // if the top result is a music video, show the matching song instead
          const t = top.items[0];
          if (t?.isVideo) { const alt = songs.items.find((x) => songKey(x) === songKey(t)); if (alt) top.items[0] = alt; }
          top.items = top.items.slice(0, 1);
          const topKey = top.items[0]?.kind === 'song' ? songKey(top.items[0]) : null;
          songs.items = dedupeSongs(songs.items, q).filter((x) => songKey(x) !== topKey);
        }
        for (const s of sections) {
          if (s !== top && s !== songs) s.items = dedupeSongs(s.items.filter((x) => !x.isVideo), q);
          if (/playlists$/i.test(s.title)) s.title = 'Playlists';
        }
      } else {
        sections = sections.map((s) => ({ ...s, items: dedupeSongs(s.items, q) }));
      }
      return { sections: sections.filter((s) => s.items.length) };
    });
  }));

  api.get('/suggest', wrap(async (req) => {
    const q = String(req.query.q || '').slice(0, 100);
    if (!q) return { suggestions: [] };
    return cached(`sg:${q}`, async () => {
      const c = await yt();
      const secs = await c.music.getSearchSuggestions(q);
      const out = [];
      for (const s of secs || []) for (const x of s.contents || []) {
        if (x.type === 'SearchSuggestion') out.push(T(x.suggestion));
      }
      return { suggestions: out.slice(0, 8) };
    });
  }));

  api.get('/album/:id', wrap((req) => cached(`al:${req.params.id}`, async () => {
    const c = await yt();
    const a = await c.music.getAlbum(req.params.id);
    const h = header(a.header);
    const tracks = (a.contents || []).map(normItem).filter((t) => t && t.kind === 'song');
    for (const t of tracks) {
      t.thumb ||= h.thumb;
      t.album ||= { name: h.title, id: req.params.id };
      if (!t.artists?.length && h.owner) t.artists = [{ name: h.owner, id: h.ownerId }];
    }
    return { kind: 'album', id: req.params.id, ...h, tracks, sections: (a.sections || []).map(normSection).filter(Boolean) };
  })));

  api.get('/playlist/:id', wrap((req) => cached(`pl:${req.params.id}`, async () => {
    const c = await yt();
    let p = await c.music.getPlaylist(req.params.id);
    const h = header(p.header);
    const raw = [...(p.items || [])];
    for (let i = 0; i < 6 && p.has_continuation; i++) {
      try { p = await p.getContinuation(); raw.push(...(p.items || [])); } catch { break; }
    }
    const tracks = raw.map(normItem).filter((t) => t && t.kind === 'song');
    return { kind: 'playlist', id: req.params.id, ...h, tracks };
  })));

  api.get('/artist/:id', wrap((req) => cached(`ar:${req.params.id}`, async () => {
    const c = await yt();
    const a = await c.music.getArtist(req.params.id);
    const h = header(a.header);
    const sections = (a.sections || []).map(normSection).filter(Boolean).map((s) => ({ ...s, items: /video/i.test(s.title) ? s.items : dedupeSongs(s.items, '') }));
    for (const s of sections) for (const t of s.items) {
      if (t.kind === 'song' && !t.artists?.length) t.artists = [{ name: h.title, id: req.params.id }];
    }
    return { kind: 'artist', id: req.params.id, ...h, sections };
  })));

  // "Radio" / autoplay queue for a track
  api.get('/upnext/:videoId', wrap((req) => cached(`up:${req.params.videoId}`, async () => {
    const c = await yt();
    const panel = await c.music.getUpNext(req.params.videoId, true);
    return { tracks: dedupeSongs((panel.contents || []).map(normItem).filter((t) => t && t.id), '') };
  })));

  // Lyrics: time-synced from LRCLIB when the client tells us what the song is, else YouTube Music's plain text.
  api.get('/lyrics/:videoId', wrap(async (req) => {
    const meta = { title: req.query.title, artist: req.query.artist, album: req.query.album, duration: req.query.duration };
    const timed = meta.title ? await findLyrics(meta).catch(() => null) : null;
    if (timed?.synced?.length) return timed;
    if (timed?.instrumental) return { text: '', instrumental: true, source: '' };
    const yt_ = await cached(`ly:${req.params.videoId}`, async () => {
      const c = await yt();
      try { const l = await c.music.getLyrics(req.params.videoId); return { text: T(l?.description), source: T(l?.footer) }; }
      catch { return { text: '', source: '' }; }
    });
    return yt_.text ? yt_ : timed?.text ? timed : yt_;
  }));

  // Fallback ids for tracks whose owner disabled embedding
  api.get('/alternates', wrap(async (req) => {
    const q = String(req.query.q || '').slice(0, 200);
    if (!q) return { ids: [] };
    return cached(`alt:${q}`, async () => {
      const c = await yt();
      const r = await c.music.search(q, { type: 'video' });
      const ids = (r.contents || []).flatMap((s) => (s.contents || []).map(normItem)).filter(Boolean).map((t) => t.id);
      return { ids: ids.slice(0, 4) };
    });
  }));
  return api;
}
