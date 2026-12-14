// Wavelength front end — vanilla JS, no build step.
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const fmt = (s) => { s = Math.max(0, Math.floor(s || 0)); const h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60), x = String(s % 60).padStart(2, '0'); return h ? `${h}:${String(m).padStart(2, '0')}:${x}` : `${m}:${x}`; };
const fmtLong = (s) => { const h = Math.floor(s / 3600), m = Math.round((s % 3600) / 60); return h ? `${h} hr ${m} min` : `${m} min`; };
const isMobile = () => matchMedia('(max-width: 760px)').matches;

// ---------- icons ----------
const I = {
  play: '<svg viewBox="0 0 24 24"><path d="M8 5v14l11-7z"/></svg>',
  pause: '<svg viewBox="0 0 24 24"><path d="M6 5h4v14H6zm8 0h4v14h-4z"/></svg>',
  heart: '<svg viewBox="0 0 24 24"><path d="M16.5 3c-1.74 0-3.41.81-4.5 2.09C10.91 3.81 9.24 3 7.5 3 4.42 3 2 5.42 2 8.5c0 3.78 3.4 6.86 8.55 11.54L12 21.35l1.45-1.32C18.6 15.36 22 12.28 22 8.5 22 5.42 19.58 3 16.5 3zm-4.4 15.55l-.1.1-.1-.1C7.14 14.24 4 11.39 4 8.5 4 6.5 5.5 5 7.5 5c1.54 0 3.04.99 3.57 2.36h1.87C13.46 5.99 14.96 5 16.5 5c2 0 3.5 1.5 3.5 3.5 0 2.89-3.14 5.74-7.9 10.05z"/></svg>',
  heartOn: '<svg viewBox="0 0 24 24"><path d="M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.54L12 21.35z"/></svg>',
  more: '<svg viewBox="0 0 24 24"><path d="M6 10c-1.1 0-2 .9-2 2s.9 2 2 2 2-.9 2-2-.9-2-2-2zm12 0c-1.1 0-2 .9-2 2s.9 2 2 2 2-.9 2-2-.9-2-2-2zm-6 0c-1.1 0-2 .9-2 2s.9 2 2 2 2-.9 2-2-.9-2-2-2z"/></svg>',
  note: '<svg viewBox="0 0 24 24"><path d="M12 3v10.55A4 4 0 1014 17V7h4V3h-6z"/></svg>',
  clock: '<svg viewBox="0 0 24 24"><path d="M11.99 2C6.47 2 2 6.48 2 12s4.47 10 9.99 10C17.52 22 22 17.52 22 12S17.52 2 11.99 2zM12 20c-4.42 0-8-3.58-8-8s3.58-8 8-8 8 3.58 8 8-3.58 8-8 8zm.5-13H11v6l5.25 3.15.75-1.23-4.5-2.67z"/></svg>',
  shuffle: '<svg viewBox="0 0 24 24"><path d="M10.59 9.17L5.41 4 4 5.41l5.17 5.17 1.42-1.41zM14.5 4l2.04 2.04L4 18.59 5.41 20 17.96 7.46 20 9.5V4h-5.5zm.33 9.41l-1.41 1.41 3.13 3.13L14.5 20H20v-5.5l-2.04 2.04-3.13-3.13z"/></svg>',
  queue: '<svg viewBox="0 0 24 24"><path d="M15 6H3v2h12V6zm0 4H3v2h12v-2zM3 16h8v-2H3v2zM17 6v8.18c-.31-.11-.65-.18-1-.18-1.66 0-3 1.34-3 3s1.34 3 3 3 3-1.34 3-3V8h3V6h-5z"/></svg>',
  next: '<svg viewBox="0 0 24 24"><path d="M6 18l8.5-6L6 6v12zM16 6v12h2V6h-2z"/></svg>',
  radio: '<svg viewBox="0 0 24 24"><path d="M3.24 6.15C2.51 6.43 2 7.17 2 8v12a2 2 0 002 2h16c1.11 0 2-.89 2-2V8c0-1.11-.89-2-2-2H8.3l8.26-3.34L15.88 1 3.24 6.15zM7 20c-1.66 0-3-1.34-3-3s1.34-3 3-3 3 1.34 3 3-1.34 3-3 3zm13-8h-2v-2h-2v2H4V8h16v4z"/></svg>',
  plus: '<svg viewBox="0 0 24 24"><path d="M19 13h-6v6h-2v-6H5v-2h6V5h2v6h6v2z"/></svg>',
  user: '<svg viewBox="0 0 24 24"><path d="M12 12c2.21 0 4-1.79 4-4s-1.79-4-4-4-4 1.79-4 4 1.79 4 4 4zm0 2c-2.67 0-8 1.34-8 4v2h16v-2c0-2.66-5.33-4-8-4z"/></svg>',
  disc: '<svg viewBox="0 0 24 24"><path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm0 14.5c-2.49 0-4.5-2.01-4.5-4.5S9.51 7.5 12 7.5s4.5 2.01 4.5 4.5-2.01 4.5-4.5 4.5zm0-5.5c-.55 0-1 .45-1 1s.45 1 1 1 1-.45 1-1-.45-1-1-1z"/></svg>',
  trash: '<svg viewBox="0 0 24 24"><path d="M6 19c0 1.1.9 2 2 2h8c1.1 0 2-.9 2-2V7H6v12zM19 4h-3.5l-1-1h-5l-1 1H5v2h14V4z"/></svg>',
  link: '<svg viewBox="0 0 24 24"><path d="M3.9 12c0-1.71 1.39-3.1 3.1-3.1h4V7H7c-2.76 0-5 2.24-5 5s2.24 5 5 5h4v-1.9H7c-1.71 0-3.1-1.39-3.1-3.1zM8 13h8v-2H8v2zm9-6h-4v1.9h4c1.71 0 3.1 1.39 3.1 3.1s-1.39 3.1-3.1 3.1h-4V17h4c2.76 0 5-2.24 5-5s-2.24-5-5-5z"/></svg>',
  edit: '<svg viewBox="0 0 24 24"><path d="M3 17.25V21h3.75L17.81 9.94l-3.75-3.75L3 17.25zM20.71 7.04a1 1 0 000-1.41l-2.34-2.34a1 1 0 00-1.41 0l-1.83 1.83 3.75 3.75 1.83-1.83z"/></svg>',
  search: '<svg viewBox="0 0 24 24"><path d="M15.5 14h-.79l-.28-.27A6.47 6.47 0 0016 9.5 6.5 6.5 0 109.5 16c1.61 0 3.09-.59 4.23-1.57l.27.28v.79l5 4.99L20.49 19l-4.99-5zm-6 0C7.01 14 5 11.99 5 9.5S7.01 5 9.5 5 14 7.01 14 9.5 11.99 14 9.5 14z"/></svg>',
  volume: 'M3 9v6h4l5 5V4L7 9H3zm13.5 3A4.5 4.5 0 0014 7.97v8.05c1.48-.73 2.5-2.25 2.5-4.02zM14 3.23v2.06c2.89.86 5 3.54 5 6.71s-2.11 5.85-5 6.71v2.06c4.01-.91 7-4.49 7-8.77s-2.99-7.86-7-8.77z',
  volumeLow: 'M18.5 12A4.5 4.5 0 0016 7.97v8.05c1.48-.73 2.5-2.25 2.5-4.02zM5 9v6h4l5 5V4L9 9H5z',
  mute: 'M16.5 12A4.5 4.5 0 0014 7.97v2.21l2.45 2.45c.03-.2.05-.41.05-.63zm2.5 0c0 .94-.2 1.82-.54 2.64l1.51 1.51A8.8 8.8 0 0021 12c0-4.28-2.99-7.86-7-8.77v2.06c2.89.86 5 3.54 5 6.71zM4.27 3L3 4.27 7.73 9H3v6h4l5 5v-6.73l4.25 4.25c-.67.52-1.42.93-2.25 1.18v2.06a8.99 8.99 0 003.69-1.81L19.73 21 21 19.73l-9-9L4.27 3zM12 4L9.91 6.09 12 8.18V4z',
};
const eqHtml = '<span class="eq"><i></i><i></i><i></i><i></i></span>';

// ---------- api ----------
const memo = new Map();
async function api(path, { fresh = false } = {}) {
  if (!fresh && memo.has(path)) return memo.get(path);
  const p = fetch('/api' + path).then(async (r) => {
    if (r.status === 401) { location.href = '/login'; throw new Error('Signed out'); }
    const j = await r.json().catch(() => ({}));
    if (!r.ok) throw new Error(j.detail || j.error || r.statusText);
    return j;
  });
  memo.set(path, p);
  p.catch(() => memo.delete(path));
  return p;
}

async function send(method, path, body, { keepalive = false } = {}) {
  const r = await fetch('/api' + path, {
    method, keepalive,
    headers: { 'Content-Type': 'application/json', 'X-Requested-With': 'wavelength' },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  if (r.status === 401 && !path.startsWith('/auth/')) { location.href = '/login'; throw new Error('Signed out'); }
  const j = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(j.error || r.statusText);
  return j;
}

// ---------- registry (objects referenced from DOM) ----------
const REG = new Map(); let regN = 0;
const reg = (o) => { const k = 'k' + (++regN).toString(36); REG.set(k, o); return k; };

// ---------- local library ----------
const store = {
  load(k, d) { try { return JSON.parse(localStorage.getItem('wl:' + k)) ?? d; } catch { return d; } },
  save(k, v) { try { localStorage.setItem('wl:' + k, JSON.stringify(v)); } catch {} },
};
// The library lives on the server, per account. Changes are saved with a short debounce.
const lib = { liked: [], playlists: [], saved: [], recent: [], session: null, settings: {} };
const pendingSaves = new Map();
function persist(k, delay = 400) {
  clearTimeout(pendingSaves.get(k));
  pendingSaves.set(k, setTimeout(() => {
    pendingSaves.delete(k);
    send('PUT', '/library/' + k, { value: lib[k] }).catch((e) => toast('Couldn’t save your changes: ' + e.message));
  }, delay));
}
function flushSaves() {
  for (const [k, t] of pendingSaves) { clearTimeout(t); send('PUT', '/library/' + k, { value: lib[k] }, { keepalive: true }).catch(() => {}); }
  pendingSaves.clear();
}
async function loadLibrary() {
  const d = await api('/library', { fresh: true });
  for (const k of Object.keys(lib)) lib[k] = d[k] ?? lib[k];
  // one-time import of a library saved in this browser by the older, account-less version
  let imported = 0;
  for (const k of ['liked', 'playlists', 'saved', 'recent']) {
    const old = store.load(k, null);
    if (!Array.isArray(old) || !old.length) continue;
    const have = new Set(lib[k].map((x) => x.id));
    const add = old.filter((x) => !have.has(x.id));
    if (add.length) { lib[k] = [...lib[k], ...add]; persist(k, 0); imported += add.length; }
    try { localStorage.removeItem('wl:' + k); } catch {}
  }
  if (imported) setTimeout(() => toast('Imported the library saved in this browser'), 800);
}
const slim = (t) => ({ id: t.id, title: t.title, artists: (t.artists || []).map((a) => ({ name: a.name, id: a.id })), album: t.album || null, duration: t.duration || 0, thumb: t.thumb || '', isVideo: !!t.isVideo });
const ctxOf = (o) => ({ kind: o.kind, id: o.id, title: o.title, thumb: o.thumb || '', subtitle: o.subtitle || o.owner || '' });

const isLiked = (id) => lib.liked.some((t) => t.id === id);
function toggleLike(t) {
  if (isLiked(t.id)) { lib.liked = lib.liked.filter((x) => x.id !== t.id); toast('Removed from Liked Songs'); }
  else { lib.liked.unshift({ ...slim(t), added: Date.now() }); toast('Added to Liked Songs'); }
  persist('liked'); refreshLikes(); renderLibrary();
  if (route().name === 'liked') render();
}
const isSaved = (id) => lib.saved.some((s) => s.id === id);
function toggleSave(o) {
  if (isSaved(o.id)) { lib.saved = lib.saved.filter((s) => s.id !== o.id); toast('Removed from Your Library'); }
  else { lib.saved.unshift({ ...ctxOf(o), added: Date.now() }); toast('Added to Your Library'); }
  persist('saved'); renderLibrary();
}
function addRecent(c) {
  if (!c || !c.id || c.kind === 'radio' || c.kind === 'queue') return;
  lib.recent = [ctxOf(c), ...lib.recent.filter((r) => r.id !== c.id)].slice(0, 16);
  persist('recent');
}
function newPlaylist(name, tracks = []) {
  const p = { id: 'lp' + Date.now().toString(36), name: name || `My Playlist #${lib.playlists.length + 1}`, tracks: tracks.map(slim), created: Date.now() };
  lib.playlists.unshift(p); persist('playlists'); renderLibrary();
  return p;
}
function addToPlaylist(pid, tracks) {
  const p = lib.playlists.find((x) => x.id === pid); if (!p) return;
  const fresh = tracks.filter((t) => !p.tracks.some((x) => x.id === t.id));
  p.tracks.push(...fresh.map(slim)); persist('playlists'); renderLibrary();
  toast(fresh.length ? `Added to ${p.name}` : `Already in ${p.name}`);
  if (route().name === 'local' && route().id === pid) render();
}

// ---------- UI helpers ----------
function toast(msg) {
  const t = $('#toast'); t.textContent = msg; t.classList.add('show');
  clearTimeout(toast.t); toast.t = setTimeout(() => t.classList.remove('show'), 2200);
}
const names = (arr) => (arr || []).map((a) => a.name).filter(Boolean).join(', ');
const artistLinks = (arr) => (arr || []).filter((a) => a.name).map((a) => (a.id ? `<a href="#/artist/${esc(a.id)}">${esc(a.name)}</a>` : esc(a.name))).join(', ');
const img = (src, cls = '', alt = '') => (src ? `<img class="${cls}" src="${esc(src)}" alt="${esc(alt)}" loading="lazy" referrerpolicy="no-referrer">` : `<div class="ph ${cls}">${I.note}</div>`);
const likeHtml = (id) => (isLiked(id) ? I.heartOn : I.heart);

function coverHtml(o, cls = '') {
  if (o.kind === 'liked') return `<div class="ph liked ${cls}">${I.heartOn}</div>`;
  if (o.kind === 'local') {
    const p = lib.playlists.find((x) => x.id === o.id);
    const thumbs = [...new Set((p?.tracks || []).map((t) => t.thumb).filter(Boolean))].slice(0, 4);
    if (thumbs.length >= 4) return `<div class="mosaic ${cls}">${thumbs.map((t) => `<img src="${esc(t)}" alt="" loading="lazy" referrerpolicy="no-referrer">`).join('')}</div>`;
    if (thumbs[0]) return img(thumbs[0], cls);
    return `<div class="ph ${cls}">${I.note}</div>`;
  }
  return img(o.thumb, cls, o.title);
}

// colour extraction for gradients
const tintCache = new Map();
function seedColor(s) { let h = 0; for (const c of String(s)) h = (h * 31 + c.charCodeAt(0)) >>> 0; return `hsl(${h % 360} 45% 32%)`; }
function tintFrom(url, seed) {
  if (!url) return Promise.resolve(seedColor(seed));
  if (tintCache.has(url)) return tintCache.get(url);
  const p = new Promise((res) => {
    const im = new Image(); im.crossOrigin = 'anonymous'; im.referrerPolicy = 'no-referrer';
    im.onload = () => {
      try {
        const c = document.createElement('canvas'); c.width = c.height = 24;
        const x = c.getContext('2d'); x.drawImage(im, 0, 0, 24, 24);
        const d = x.getImageData(0, 0, 24, 24).data;
        let r = 0, g = 0, b = 0, w = 0;
        for (let i = 0; i < d.length; i += 4) {
          const mx = Math.max(d[i], d[i + 1], d[i + 2]), mn = Math.min(d[i], d[i + 1], d[i + 2]);
          const wt = 1 + (mx - mn) / 32 + (mx > 30 && mx < 235 ? 1 : 0);
          r += d[i] * wt; g += d[i + 1] * wt; b += d[i + 2] * wt; w += wt;
        }
        r /= w; g /= w; b /= w;
        const k = Math.min(1, 150 / Math.max(r, g, b, 1));
        res(`rgb(${Math.round(r * k)} ${Math.round(g * k)} ${Math.round(b * k)})`);
      } catch { res(seedColor(seed || url)); }
    };
    im.onerror = () => res(seedColor(seed || url));
    im.src = url;
  });
  tintCache.set(url, p); return p;
}

// ---------- routing ----------
function route() {
  const h = location.hash.slice(1) || '/home';
  const [path, qs] = h.split('?');
  const parts = path.split('/').filter(Boolean);
  return { name: parts[0] || 'home', id: decodeURIComponent(parts[1] || ''), params: new URLSearchParams(qs || '') };
}
const go = (h) => { location.hash = h; };
let renderSeq = 0;
const view = $('#view');

async function render() {
  const seq = ++renderSeq;
  const r = route();
  closeCtx(); hideSuggest();
  $$('[data-route]').forEach((a) => a.classList.toggle('active', a.dataset.route === r.name));
  const tb = $('#topbar'); tb.classList.toggle('on-search', r.name === 'search'); tb.classList.remove('solid');
  $('#topbar-title').textContent = '';
  if (r.name === 'search') { const q = r.params.get('q') || ''; if ($('#search-input').value !== q && document.activeElement !== $('#search-input')) $('#search-input').value = q; }
  view.scrollTop = 0;
  const views = { home: vHome, search: vSearch, album: vCollection, playlist: vCollection, liked: vCollection, local: vCollection, artist: vArtist, library: vLibrary, queue: vQueue, lyrics: vLyrics };
  const fn = views[r.name] || vHome;
  try {
    await fn(r, () => seq === renderSeq);
  } catch (e) {
    if (seq !== renderSeq) return;
    console.error(e);
    view.innerHTML = `<div class="page"><div class="empty"><h2>Couldn't load this page</h2><p>${esc(e.message)}</p><button class="outline-btn" onclick="location.reload()">Try again</button></div></div>`;
  }
  renderLibrary(); markPlaying();
}
window.addEventListener('hashchange', render);
$('#back').onclick = () => history.back();
$('#fwd').onclick = () => history.forward();

view.addEventListener('scroll', () => {
  const tb = $('#topbar');
  const thresh = $('.hero', view) ? $('.hero', view).offsetHeight - 80 : 10;
  tb.classList.toggle('solid', view.scrollTop > thresh);
});
function setTopbar(title, tint) {
  $('#topbar-title').textContent = title || '';
  $('#topbar').style.setProperty('--topbar-bg', tint ? `color-mix(in srgb, ${tint} 60%, #121212)` : '#121212');
}
function fitHero() {
  const h = $('.hero h1', view); if (!h) return;
  h.style.display = 'block';
  let fs = parseFloat(getComputedStyle(h).fontSize);
  while ((h.scrollWidth > h.clientWidth + 1 || h.offsetHeight > fs * 3.2) && fs > 24) { fs -= 4; h.style.fontSize = fs + 'px'; }
  h.style.display = '';
}
window.addEventListener('resize', () => { const h = $('.hero h1', view); if (h) { h.style.fontSize = ''; fitHero(); } });
const loading = () => `<div class="page"><div class="skel" style="height:40px;width:280px;margin:8px 0 24px"></div><div class="grid">${'<div class="tile"><div class="skel" style="aspect-ratio:1"></div><div class="skel" style="height:14px;margin-top:10px;width:70%"></div></div>'.repeat(10)}</div></div>`;

// ---------- tiles & rows ----------
function tile(it) {
  const k = reg(it);
  const sub = it.kind === 'artist' ? 'Artist' : it.subtitle || names(it.artists);
  return `<div class="tile ${it.kind} ${it.isVideo ? 'video' : ''}" data-k="${k}" data-act="open" data-ctx="${esc(it.id)}">
    <div class="art">${coverHtml(it)}<button class="fab" data-act="play" data-k="${k}" title="Play">${I.play}</button></div>
    <div class="t" title="${esc(it.title)}">${esc(it.title)}</div><div class="s">${esc(sub)}</div></div>`;
}
const shelf = (title, items, more) => (items.length ? `<h2 class="sec"><span>${esc(title)}</span>${more ? `<a href="${more}">Show all</a>` : ''}</h2><div class="shelf">${items.map(tile).join('')}</div>` : '');

function trackRows(tracks, { ctx, showAlbum = true, showArt = true, localId = null, queueMode = false, offset = 0, head: withHead = true } = {}) {
  const lk = reg({ tracks, ctx });
  const head = `<div class="tr head ${showAlbum ? '' : 'no-album'}"><div class="n">#</div><div>Title</div>${showAlbum ? '<div>Album</div>' : ''}<div></div><div class="d">${I.clock}</div><div></div></div>`;
  const rows = tracks.map((t, i) => `<div class="tr ${showAlbum ? '' : 'no-album'}" data-list="${lk}" data-idx="${i}" data-id="${esc(t.id)}" ${localId ? `data-local="${localId}"` : ''} ${queueMode ? 'data-queue="1"' : ''}>
      <div class="n"><span class="num">${i + 1 + offset}</span><span class="eqw" hidden>${eqHtml}</span><button class="pi" data-act="rowplay">${I.play}</button></div>
      <div class="main">${showArt ? img(t.thumb) : ''}<div><div class="tt">${esc(t.title)}</div><div class="ar">${t.explicit ? '<span class="explicit" title="Explicit">E</span>' : ''}${t.isVideo ? '<span class="explicit" title="Music video">▶</span>' : ''}${artistLinks(t.artists)}</div></div></div>
      ${showAlbum ? `<div class="al">${t.album?.id ? `<a href="#/album/${esc(t.album.id)}">${esc(t.album.name)}</a>` : esc(t.album?.name || '')}</div>` : ''}
      <button class="icon-btn like-btn ${isLiked(t.id) ? 'on' : ''}" data-act="like" title="Save to Liked Songs">${likeHtml(t.id)}</button>
      <div class="d">${t.duration ? fmt(t.duration) : ''}</div>
      <button class="icon-btn more" data-act="more" title="More options">${I.more}</button></div>`).join('');
  return `<div class="tracks">${withHead ? head : ''}${rows}</div>`;
}

// ---------- views ----------
async function vHome(r, alive) {
  const h = new Date().getHours();
  const greet = h < 5 ? 'Good night' : h < 12 ? 'Good morning' : h < 18 ? 'Good afternoon' : 'Good evening';
  const quick = [{ kind: 'liked', id: 'liked', title: 'Liked Songs' }, ...lib.recent].slice(0, 8);
  const quickHtml = `<div class="quick">${quick.map((q) => { const k = reg(q); return `<div class="qtile" data-k="${k}" data-act="open" data-ctx="${esc(q.id)}">${coverHtml(q)}<span>${esc(q.title)}</span><button class="fab" data-act="play" data-k="${k}">${I.play}</button></div>`; }).join('')}</div>`;
  const mine = [...lib.playlists.map((p) => ({ kind: 'local', id: p.id, title: p.name, subtitle: `${p.tracks.length} songs` })), ...lib.saved].slice(0, 12);
  const top = `<h1 class="greet">${greet}</h1>${quickHtml}${mine.length ? shelf('Your library', mine, '#/library') : ''}`;
  view.innerHTML = `<div class="page grad" style="--tint:#2b2b45">${top}<div id="home-feed">${'<div class="skel" style="height:28px;width:240px;margin:32px 0 16px"></div><div class="shelf">' + '<div class="tile"><div class="skel" style="aspect-ratio:1"></div></div>'.repeat(6) + '</div>'}</div></div>`;
  setTopbar('Home');
  try {
    const d = await api('/home');
    if (!alive()) return;
    $('#home-feed').innerHTML = d.sections.map((s) => shelf(s.title, s.items)).join('') || '';
  } catch (e) {
    if (!alive()) return;
    $('#home-feed').innerHTML = `<div class="empty" style="padding:48px 0"><h2>Couldn't reach YouTube Music</h2><p>${esc(e.message)}</p></div>`;
  }
  markPlaying();
}

const GENRES = [['Pop', '#e13300'], ['Hip-Hop', '#ba5d07'], ['Rock', '#e91429'], ['R&B', '#dc148c'], ['Indie', '#608108'], ['Electronic', '#0d73ec'], ['Chill', '#477d95'], ['Jazz', '#8d67ab'], ['Workout', '#777777'], ['Focus', '#503750'], ['K-Pop', '#148a08'], ['Latin', '#e1118c'], ['Country', '#d84000'], ['Classical', '#7d4b32'], ['Metal', '#1e3264'], ['Lo-fi', '#27856a'], ['Party', '#af2896'], ['Sleep', '#1e3264']];
const FILTERS = [['all', 'All'], ['song', 'Songs'], ['album', 'Albums'], ['artist', 'Artists'], ['playlist', 'Playlists'], ['video', 'Videos']];

async function vSearch(r, alive) {
  const q = r.params.get('q') || '';
  const type = r.params.get('type') || 'all';
  setTopbar('Search');
  if (!q) {
    view.innerHTML = `<div class="page"><h2 class="sec">Browse all</h2><div class="browse">${GENRES.map(([g, c]) => `<a class="genre" style="background:${c}" href="#/search?q=${encodeURIComponent(g + ' music')}&type=playlist">${esc(g)}</a>`).join('')}</div></div>`;
    if (!isMobile()) $('#search-input').focus();
    return;
  }
  const chips = `<div class="filter-row">${FILTERS.map(([v, l]) => `<a class="chip ${v === type ? 'on' : ''}" href="#/search?q=${encodeURIComponent(q)}&type=${v}">${l}</a>`).join('')}</div>`;
  view.innerHTML = `<div class="page">${chips}${loading().replace('<div class="page">', '<div>')}</div>`;
  const d = await api(`/search?q=${encodeURIComponent(q)}&type=${type}`);
  if (!alive()) return;
  const secs = d.sections || [];
  let body = '';
  if (!secs.length) body = `<div class="empty"><h2>No results found for “${esc(q)}”</h2><p>Check the spelling, or try fewer or different keywords.</p></div>`;
  else if (type === 'all') {
    const topSec = secs.find((s) => s.title === 'Top result');
    const topItem = topSec?.items[0] || secs[0].items[0];
    const songs = (secs.find((s) => /^songs$/i.test(s.title))?.items || secs.flatMap((s) => s.items).filter((t) => t.kind === 'song')).slice(0, 4);
    const tk = reg(topItem);
    const kindLabel = { song: topItem.isVideo ? 'Video' : 'Song', album: 'Album', artist: 'Artist', playlist: 'Playlist' }[topItem.kind] || '';
    const topSub = topItem.kind === 'artist' ? '' : esc(topItem.subtitle || names(topItem.artists));
    body += `<div class="top-row"><div><h2 class="sec" style="margin-top:0">Top result</h2>
      <div class="top-card ${topItem.kind}" data-k="${tk}" data-act="open">${img(topItem.thumb)}<div class="t">${esc(topItem.title)}</div><div class="s">${topSub}<b>${kindLabel}</b></div><button class="fab" data-act="play" data-k="${tk}">${I.play}</button></div></div>
      <div><h2 class="sec" style="margin-top:0">Songs</h2>${trackRows(songs, { ctx: { kind: 'search', id: 'search:' + q, title: q }, showAlbum: false, head: false })}</div></div>`;
    for (const s of secs) {
      if (s === topSec || /^songs$/i.test(s.title)) continue;
      body += shelf(s.title, s.items, s.title && FILTERS.find(([, l]) => l.toLowerCase() === s.title.toLowerCase()) ? `#/search?q=${encodeURIComponent(q)}&type=${FILTERS.find(([, l]) => l.toLowerCase() === s.title.toLowerCase())[0]}` : null);
    }
  } else {
    const items = secs.flatMap((s) => s.items);
    if (type === 'song' || type === 'video') body = trackRows(items, { ctx: { kind: 'search', id: 'search:' + q + type, title: q } });
    else body = `<div class="grid">${items.map(tile).join('')}</div>`;
  }
  view.innerHTML = `<div class="page">${chips}${body}</div>`;
}

async function loadCollection(kind, id) {
  if (kind === 'liked') return { kind, id: 'liked', title: 'Liked Songs', owner: 'You', tracks: lib.liked, subtitle: '' };
  if (kind === 'local') {
    const p = lib.playlists.find((x) => x.id === id);
    if (!p) throw new Error('This playlist no longer exists.');
    return { kind, id, title: p.name, owner: 'You', tracks: p.tracks, subtitle: '' };
  }
  return api(`/${kind}/${encodeURIComponent(id)}`);
}

async function vCollection(r, alive) {
  const kind = r.name === 'liked' ? 'liked' : r.name;
  if (kind !== 'liked' && kind !== 'local') view.innerHTML = loading();
  const d = await loadCollection(kind, r.id);
  if (!alive()) return;
  const tracks = d.tracks || [];
  const total = tracks.reduce((a, t) => a + (t.duration || 0), 0);
  const tint = kind === 'liked' ? '#4f3aa8' : await tintFrom(kind === 'local' ? tracks[0]?.thumb : d.thumb, d.title);
  if (!alive()) return;
  const ctx = { kind, id: d.id || r.id, title: d.title, thumb: d.thumb || '', subtitle: d.owner || '' };
  const ck = reg({ ...ctx, tracks });
  const label = { album: (d.subtitle || '').split('•')[0].trim() || 'Album', playlist: 'Playlist', liked: 'Playlist', local: 'Playlist' }[kind];
  const metaBits = [
    d.owner ? (d.ownerId ? `<a href="#/artist/${esc(d.ownerId)}"><b>${esc(d.owner)}</b></a>` : `<b>${esc(d.owner)}</b>`) : '',
    kind === 'album' ? esc((d.subtitle || '').split('•').slice(1).join(' • ').trim()) : '',
    tracks.length ? `${tracks.length} song${tracks.length === 1 ? '' : 's'}${total ? `, ${fmtLong(total)}` : ''}` : '',
  ].filter(Boolean).join(' • ');
  const saveBtn = kind === 'album' || kind === 'playlist'
    ? `<button class="icon-btn like-btn ${isSaved(ctx.id) ? 'on' : ''}" data-act="save" data-k="${ck}" title="Save to Your Library">${isSaved(ctx.id) ? I.heartOn : I.heart}</button>` : '';
  view.innerHTML = `
    <div class="hero" style="--tint:${tint}">${coverHtml({ ...ctx, thumb: d.thumb }, 'cover')}
      <div><div class="kind">${esc(label)}</div><h1>${esc(d.title)}</h1>${d.description ? `<div class="desc">${esc(d.description)}</div>` : ''}<div class="meta">${metaBits}</div></div></div>
    <div class="grad" style="--tint:color-mix(in srgb, ${tint} 45%, #121212)">
      <div class="actions">
        ${tracks.length ? `<button class="fab" data-act="playctx" data-k="${ck}" data-ctx="${esc(ctx.id)}" title="Play">${I.play}</button><button class="icon-btn" data-act="shufflectx" data-k="${ck}" title="Shuffle play">${I.shuffle}</button>` : ''}
        ${saveBtn}
        <button class="icon-btn" data-act="ctxmore" data-k="${ck}" title="More options">${I.more}</button>
      </div>
      <div class="below">
        ${tracks.length ? trackRows(tracks, { ctx, showAlbum: kind !== 'album', showArt: kind !== 'album', localId: kind === 'local' ? r.id : null }) : `<div class="empty" style="padding:48px 0"><h2>${kind === 'liked' ? 'Songs you like will appear here' : 'Let’s find something for your playlist'}</h2><p>${kind === 'liked' ? 'Save songs by tapping the heart icon.' : 'Use the ••• menu on any song and choose “Add to playlist”.'}</p><a class="outline-btn" href="#/search">Find songs</a></div>`}
        ${(d.sections || []).map((s) => shelf(s.title, s.items)).join('')}
      </div>
    </div>`;
  setTopbar(d.title, tint); fitHero();
}

async function vArtist(r, alive) {
  view.innerHTML = loading();
  const d = await api(`/artist/${encodeURIComponent(r.id)}`);
  if (!alive()) return;
  const tint = await tintFrom(d.thumb, d.title);
  if (!alive()) return;
  const songSec = d.sections.find((s) => s.items.some((t) => t.kind === 'song') && s.items.every((t) => t.kind === 'song') && !/video/i.test(s.title));
  const songs = songSec?.items || [];
  const ctx = { kind: 'artist', id: r.id, title: d.title, thumb: d.thumb, subtitle: 'Artist' };
  const ck = reg({ ...ctx, tracks: songs });
  view.innerHTML = `
    <div class="hero artist" style="--tint:${tint};background-image:url('${esc(d.thumb)}')">
      <div><h1>${esc(d.title)}</h1><div class="meta">${esc(d.subtitle || '')}</div></div></div>
    <div class="grad" style="--tint:color-mix(in srgb, ${tint} 45%, #121212)">
      <div class="actions">
        ${songs.length ? `<button class="fab" data-act="playctx" data-k="${ck}" data-ctx="${esc(r.id)}" title="Play">${I.play}</button><button class="icon-btn" data-act="shufflectx" data-k="${ck}" title="Shuffle play">${I.shuffle}</button>` : ''}
        <button class="outline-btn" data-act="save" data-k="${ck}">${isSaved(r.id) ? 'Following' : 'Follow'}</button>
        ${songs[0] ? `<button class="icon-btn" data-act="radio" data-k="${reg(songs[0])}" title="Artist radio">${I.radio}</button>` : ''}
      </div>
      <div class="below">
        ${songs.length ? `<h2 class="sec" style="margin-top:0">Popular</h2><div id="popular">${trackRows(songs.slice(0, 5), { ctx, showAlbum: true })}</div>${songs.length > 5 ? '<button class="btn-ghost" id="see-more" style="padding:12px 16px">See more</button>' : ''}` : ''}
        ${d.sections.filter((s) => s !== songSec).map((s) => shelf(s.title, s.items)).join('')}
        ${d.description ? `<h2 class="sec">About</h2><p class="muted" style="max-width:720px;line-height:1.6">${esc(d.description)}</p>` : ''}
      </div></div>`;
  const sm = $('#see-more');
  if (sm) sm.onclick = () => { $('#popular').innerHTML = trackRows(songs, { ctx, showAlbum: true }); sm.remove(); markPlaying(); };
  setTopbar(d.title, tint); fitHero();
}

let libFilter = null;
function libItems() {
  const items = [
    { kind: 'liked', id: 'liked', title: 'Liked Songs', subtitle: `Playlist • ${lib.liked.length} song${lib.liked.length === 1 ? '' : 's'}`, group: 'playlist' },
    ...lib.playlists.map((p) => ({ kind: 'local', id: p.id, title: p.name, subtitle: `Playlist • You`, group: 'playlist' })),
    ...lib.saved.map((s) => ({ ...s, group: s.kind, subtitle: s.kind === 'artist' ? 'Artist' : `${s.kind[0].toUpperCase() + s.kind.slice(1)}${s.subtitle ? ' • ' + s.subtitle : ''}` })),
  ];
  return libFilter ? items.filter((i) => i.group === libFilter) : items;
}
const libHref = (i) => (i.kind === 'liked' ? '#/liked' : `#/${i.kind}/${encodeURIComponent(i.id)}`);
function libItemHtml(i) {
  const k = reg(i); const r = route();
  const active = (r.name === 'liked' && i.kind === 'liked') || r.id === i.id;
  return `<a class="lib-item ${i.kind} ${active ? 'active' : ''}" href="${libHref(i)}" data-k="${k}" data-libitem="1" title="${esc(i.title)}">${coverHtml(i)}<div><div class="t" data-ctxid="${esc(i.id)}">${esc(i.title)}</div><div class="s">${esc(i.subtitle)}</div></div></a>`;
}
function renderLibrary() {
  $('#lib-list').innerHTML = libItems().map(libItemHtml).join('');
  $$('#lib-filters .chip').forEach((c) => c.classList.toggle('on', c.dataset.f === libFilter));
  markPlaying();
}
$('#lib-filters').onclick = (e) => { const c = e.target.closest('.chip'); if (!c) return; libFilter = libFilter === c.dataset.f ? null : c.dataset.f; renderLibrary(); };
$('#new-playlist').onclick = () => promptName('Create playlist', '', (n) => { const p = newPlaylist(n); go(`#/local/${p.id}`); });

async function vLibrary() {
  setTopbar('Your Library');
  view.innerHTML = `<div class="page"><h1 class="greet" style="display:flex;justify-content:space-between;align-items:center">Your Library <button class="icon-btn" id="lib-new" title="Create playlist">${I.plus}</button></h1><div class="lib-list" style="padding:0">${libItems().map(libItemHtml).join('')}</div></div>`;
  $('#lib-new').onclick = () => $('#new-playlist').click();
}

async function vQueue() {
  setTopbar('Queue');
  const cur = P.queue[P.i];
  const upcoming = P.queue.slice(P.i + 1);
  view.innerHTML = `<div class="page"><h1 class="greet">Queue</h1>
    ${cur ? `<h2 class="sec" style="font-size:16px;color:var(--sub)">Now playing</h2>${trackRows([cur], { ctx: P.ctx, head: false })}` : '<div class="empty"><h2>Your queue is empty</h2><p>Play something to get started.</p></div>'}
    ${upcoming.length ? `<h2 class="sec" style="font-size:16px;color:var(--sub)">Next up${P.ctx?.title ? ` from: ${esc(P.ctx.title)}` : ''}</h2><div id="q-list">${trackRows(upcoming, { ctx: { kind: 'queue', id: 'queue' }, queueMode: true, offset: 1, head: false })}</div>` : ''}</div>`;
  markPlaying();
}

const lyricsCache = new Map();
function getLyrics(id) { if (!lyricsCache.has(id)) lyricsCache.set(id, api(`/lyrics/${id}`).catch(() => ({ text: '' }))); return lyricsCache.get(id); }
async function vLyrics(r, alive) {
  const t = P.queue[P.i];
  setTopbar('Lyrics');
  if (!t) { view.innerHTML = '<div class="page"><div class="empty"><h2>Nothing playing</h2></div></div>'; return; }
  const tint = await tintFrom(t.thumb, t.title);
  view.innerHTML = `<div class="lyrics-page" style="background:${tint}">Loading lyrics…</div>`;
  const l = await getLyrics(t.id);
  if (!alive()) return;
  view.innerHTML = `<div class="lyrics-page" style="background:${tint}">${l.text ? esc(l.text) : '<span style="opacity:.7">Lyrics aren’t available for this song.</span>'}${l.source ? `<small>${esc(l.source)}</small>` : ''}</div>`;
}

// ---------- event delegation ----------
document.addEventListener('click', async (e) => {
  const actEl = e.target.closest('[data-act]');
  const row = e.target.closest('.tr[data-list]');
  if (e.target.closest('a[href]') && !actEl?.matches('button')) return; // normal links
  if (!actEl && !row) return;
  const act = actEl?.dataset.act;
  const obj = actEl?.dataset.k ? REG.get(actEl.dataset.k) : null;

  if (row) {
    const { tracks, ctx } = REG.get(row.dataset.list);
    const idx = +row.dataset.idx; const t = tracks[idx];
    if (act === 'like') return toggleLike(t);
    if (act === 'more') return openTrackMenu(e, t, row);
    if (act === 'rowplay' || isMobile()) {
      if (P.queue[P.i]?.id === t.id && act === 'rowplay') return togglePlay();
      if (row.dataset.queue) return jumpTo(P.i + 1 + idx);
      return playList(tracks, idx, ctx);
    }
    $$('.tr.sel').forEach((x) => x.classList.remove('sel')); row.classList.add('sel');
    return;
  }
  e.preventDefault();
  if (act === 'open') return openItem(obj);
  if (act === 'play') { e.stopPropagation(); if (isCtxActive(obj.id)) return togglePlay(); return playItem(obj); }
  if (act === 'playctx') { if (isCtxActive(obj.id)) return togglePlay(); return playList(obj.tracks, 0, obj); }
  if (act === 'shufflectx') { setShuffle(true); return playList(obj.tracks, Math.floor(Math.random() * obj.tracks.length), obj); }
  if (act === 'save') { toggleSave(obj); return render(); }
  if (act === 'radio') return playRadio(obj);
  if (act === 'ctxmore') return openCtxMenu(e, obj);
});
document.addEventListener('dblclick', (e) => {
  const row = e.target.closest('.tr[data-list]'); if (!row || e.target.closest('button,a')) return;
  const { tracks, ctx } = REG.get(row.dataset.list); const idx = +row.dataset.idx;
  if (row.dataset.queue) return jumpTo(P.i + 1 + idx);
  playList(tracks, idx, ctx);
});
document.addEventListener('contextmenu', (e) => {
  const row = e.target.closest('.tr[data-list]');
  if (row) { e.preventDefault(); const { tracks } = REG.get(row.dataset.list); return openTrackMenu(e, tracks[+row.dataset.idx], row); }
  const li = e.target.closest('[data-libitem],.tile,.qtile');
  if (li) { const o = REG.get(li.dataset.k); if (o && o.kind !== 'song') { e.preventDefault(); openCtxMenu(e, o); } else if (o) { e.preventDefault(); openTrackMenu(e, o, null); } }
});

function openItem(o) {
  if (!o) return;
  if (o.kind === 'song') return playRadio(o);
  if (o.kind === 'liked') return go('#/liked');
  go(`#/${o.kind}/${encodeURIComponent(o.id)}`);
}
async function playItem(o) {
  if (o.kind === 'song') return playRadio(o);
  try {
    if (o.kind === 'artist') {
      const d = await api(`/artist/${encodeURIComponent(o.id)}`);
      const s = d.sections.find((x) => x.items.every((t) => t.kind === 'song'));
      if (!s) return toast('No songs found');
      return playList(s.items, 0, { kind: 'artist', id: o.id, title: d.title, thumb: d.thumb, subtitle: 'Artist' });
    }
    const d = await loadCollection(o.kind, o.id);
    if (!d.tracks?.length) return toast('Nothing to play here yet');
    playList(d.tracks, 0, { kind: o.kind, id: o.id, title: d.title, thumb: d.thumb || o.thumb, subtitle: d.owner });
  } catch (err) { toast('Couldn’t load: ' + err.message); }
}

// ---------- context menus ----------
const ctxEl = $('#ctx');
function closeCtx() { ctxEl.classList.add('hidden'); ctxEl.innerHTML = ''; }
function showMenu(e, items) {
  ctxEl.innerHTML = items.map((it) => {
    if (it === '-') return '<hr>';
    if (it.sub) return `<div class="sub-wrap"><button>${it.icon || ''}<span style="flex:1">${esc(it.label)}</span>›</button><div class="submenu">${it.sub.map((s, j) => `<button data-sub="${j}">${esc(s.label)}</button>`).join('')}</div></div>`;
    return `<button>${it.icon || ''}<span>${esc(it.label)}</span></button>`;
  }).join('');
  ctxEl.classList.remove('hidden');
  const btns = [...ctxEl.children];
  items.forEach((it, i) => {
    if (it === '-') return;
    const el = btns[i];
    if (it.sub) $$('[data-sub]', el).forEach((b) => (b.onclick = () => { closeCtx(); it.sub[+b.dataset.sub].fn(); }));
    else el.onclick = () => { closeCtx(); it.fn(); };
  });
  const r = ctxEl.getBoundingClientRect();
  let x = e.clientX, y = e.clientY;
  if (x + r.width > innerWidth - 8) x = innerWidth - r.width - 8;
  if (y + r.height > innerHeight - 8) y = Math.max(8, innerHeight - r.height - 8);
  ctxEl.style.left = x + 'px'; ctxEl.style.top = y + 'px';
  ctxEl.classList.toggle('flip', x + r.width + 210 > innerWidth);
}
document.addEventListener('pointerdown', (e) => { if (!ctxEl.contains(e.target)) closeCtx(); }, true);
window.addEventListener('blur', closeCtx);
view.addEventListener('scroll', closeCtx);

function playlistSub(getTracks) {
  return [{ label: '＋ New playlist', fn: () => promptName('Create playlist', '', (n) => newPlaylist(n, getTracks()) && toast(`Added to ${n || 'new playlist'}`)) },
    ...lib.playlists.map((p) => ({ label: p.name, fn: () => addToPlaylist(p.id, getTracks()) }))];
}
function openTrackMenu(e, t, row) {
  e.preventDefault?.(); e.stopPropagation?.();
  const items = [
    { label: 'Add to queue', icon: I.queue, fn: () => { P.queue.push(t); onQueueChange(); toast('Added to queue'); } },
    { label: 'Play next', icon: I.next, fn: () => { P.queue.splice(P.i + 1, 0, t); onQueueChange(); toast('Will play next'); } },
    { label: 'Go to song radio', icon: I.radio, fn: () => playRadio(t) },
    '-',
    { label: 'Add to playlist', icon: I.plus, sub: playlistSub(() => [t]) },
  ];
  if (row?.dataset.local) items.push({ label: 'Remove from this playlist', icon: I.trash, fn: () => { const p = lib.playlists.find((x) => x.id === row.dataset.local); p.tracks = p.tracks.filter((x) => x.id !== t.id); persist('playlists'); render(); } });
  if (row?.dataset.queue) items.push({ label: 'Remove from queue', icon: I.trash, fn: () => { P.queue.splice(P.i + 1 + +row.dataset.idx, 1); onQueueChange(); } });
  items.push({ label: isLiked(t.id) ? 'Remove from your Liked Songs' : 'Save to your Liked Songs', icon: isLiked(t.id) ? I.heartOn : I.heart, fn: () => toggleLike(t) });
  items.push('-');
  const ar = (t.artists || []).find((a) => a.id);
  if (ar) items.push({ label: 'Go to artist', icon: I.user, fn: () => go(`#/artist/${ar.id}`) });
  if (t.album?.id) items.push({ label: 'Go to album', icon: I.disc, fn: () => go(`#/album/${t.album.id}`) });
  if (t.id.startsWith('dz')) items.push({ label: 'Play a different version', icon: I.radio, fn: () => chooseVersion(t) });
  items.push({ label: 'Copy song link', icon: I.link, fn: () => copy(t.id.startsWith('dz') ? `https://www.deezer.com/track/${t.id.slice(2)}` : `https://music.youtube.com/watch?v=${t.id}`) });
  showMenu(e, items);
}
function openCtxMenu(e, o) {
  e.preventDefault?.(); e.stopPropagation?.();
  const getT = async () => (o.tracks?.length ? o.tracks : (await loadCollection(o.kind, o.id)).tracks || []);
  const items = [];
  if (o.kind !== 'artist') {
    items.push({ label: 'Add to queue', icon: I.queue, fn: async () => { P.queue.push(...(await getT())); onQueueChange(); toast('Added to queue'); } });
    items.push({ label: 'Add to playlist', icon: I.plus, sub: [{ label: '＋ New playlist', fn: async () => { const ts = await getT(); promptName('Create playlist', o.title, (n) => { newPlaylist(n, ts); toast('Playlist created'); }); } }, ...lib.playlists.filter((p) => p.id !== o.id).map((p) => ({ label: p.name, fn: async () => addToPlaylist(p.id, await getT()) }))] });
  }
  if (o.kind === 'local') {
    items.push('-', { label: 'Rename', icon: I.edit, fn: () => { const p = lib.playlists.find((x) => x.id === o.id); promptName('Rename playlist', p.name, (n) => { p.name = n || p.name; persist('playlists'); render(); }); } });
    items.push({ label: 'Delete', icon: I.trash, fn: () => { if (!confirm('Delete this playlist?')) return; lib.playlists = lib.playlists.filter((x) => x.id !== o.id); persist('playlists'); if (route().id === o.id) go('#/home'); else render(); } });
  } else if (o.kind !== 'liked') {
    items.push('-', { label: isSaved(o.id) ? 'Remove from Your Library' : (o.kind === 'artist' ? 'Follow' : 'Add to Your Library'), icon: isSaved(o.id) ? I.trash : I.plus, fn: () => { toggleSave(o); render(); } });
    const yt = o.kind === 'artist' ? `channel/${o.id}` : o.kind === 'album' ? `browse/${o.id}` : `playlist?list=${o.id.replace(/^VL/, '')}`;
    const link = /^\d+$/.test(o.id) ? `https://www.deezer.com/${o.kind}/${o.id}` : `https://music.youtube.com/${yt}`;
    items.push({ label: 'Copy link', icon: I.link, fn: () => copy(link) });
  }
  if (items.length) showMenu(e, items);
}
async function chooseVersion(t) {
  const m = infoModal('Choose a version', '<div id="cv-body" class="muted">Looking for versions on YouTube Music…</div>');
  try {
    const d = await api(`/match/${t.id}`, { fresh: true });
    $('#cv-body', m).outerHTML = `<p class="muted">Pick the recording that should play for “${esc(t.title)}” (${fmt(d.source.duration)}). This changes it for everyone on this server.</p>
      <div class="user-list">${d.candidates.map((c) => `<div class="user-row"><div style="min-width:0"><b>${esc(c.title)}</b><div class="muted" style="font-size:13px">${esc(c.artists)} · ${fmt(c.duration)}${c.video ? ' · video' : ''}${c.isrcHit ? ' · exact ID match' : ''}${d.chosen?.v === c.id ? ' <span class="badge">current</span>' : ''}</div></div><div class="user-actions"><button class="btn-ghost" data-use="${esc(c.id)}">Use this</button></div></div>`).join('') || '<p class="muted">No candidates found.</p>'}</div>`;
    $$('[data-use]', m).forEach((b) => (b.onclick = async () => {
      try {
        await send('POST', `/match/${t.id}`, { videoId: b.dataset.use });
        m.classList.add('hidden'); toast('Version updated');
        lyricsCache.delete(t.id);
        if (P.queue[P.i]?.id === t.id) playCurrent(true, 0);
      } catch (e) { toast(e.message); }
    }));
  } catch (e) { $('#cv-body', m) && ($('#cv-body', m).textContent = 'Couldn’t load versions: ' + e.message); }
}
async function copy(s) { try { await navigator.clipboard.writeText(s); toast('Link copied to clipboard'); } catch { prompt('Copy this link', s); } }

function promptName(title, initial, cb) {
  const m = $('#modal');
  m.innerHTML = `<form class="box"><h3>${esc(title)}</h3><input id="pn" maxlength="100" placeholder="Playlist name" value="${esc(initial)}"><div class="row"><button type="button" class="btn-ghost" id="pn-cancel">Cancel</button><button class="btn-white">Save</button></div></form>`;
  m.classList.remove('hidden');
  const inp = $('#pn'); inp.focus(); inp.select();
  const close = () => m.classList.add('hidden');
  $('#pn-cancel').onclick = close;
  m.onclick = (e) => { if (e.target === m) close(); };
  $('form', m).onsubmit = (e) => { e.preventDefault(); close(); cb(inp.value.trim()); };
}

// ---------- search box ----------
const sInput = $('#search-input'); const sBox = $('#suggest');
let sTimer, gTimer, sSel = -1;
function hideSuggest() { sBox.classList.add('hidden'); sSel = -1; }
sInput.addEventListener('input', () => {
  const q = sInput.value.trim();
  clearTimeout(sTimer); clearTimeout(gTimer);
  if (!q) { hideSuggest(); location.replace('#/search'); return; }
  sTimer = setTimeout(async () => {
    try {
      const { suggestions } = await api(`/suggest?q=${encodeURIComponent(q)}`);
      if (sInput.value.trim() !== q || !suggestions.length || document.activeElement !== sInput) return hideSuggest();
      sBox.innerHTML = suggestions.map((s) => `<button data-s="${esc(s)}">${I.search}<span>${esc(s)}</span></button>`).join('');
      sBox.classList.remove('hidden'); sSel = -1;
    } catch {}
  }, 180);
  gTimer = setTimeout(() => { const t = route().params.get('type') || 'all'; location.replace(`#/search?q=${encodeURIComponent(q)}&type=${t}`); }, 650);
});
sInput.addEventListener('keydown', (e) => {
  const opts = $$('button', sBox);
  if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
    if (sBox.classList.contains('hidden') || !opts.length) return;
    e.preventDefault(); sSel = (sSel + (e.key === 'ArrowDown' ? 1 : -1) + opts.length) % opts.length;
    opts.forEach((o, i) => o.classList.toggle('sel', i === sSel)); sInput.value = opts[sSel].dataset.s;
  } else if (e.key === 'Enter') {
    e.preventDefault(); clearTimeout(gTimer); clearTimeout(sTimer); hideSuggest();
    const q = sInput.value.trim(); if (q) go(`#/search?q=${encodeURIComponent(q)}&type=all`);
  } else if (e.key === 'Escape') hideSuggest();
});
sInput.addEventListener('blur', () => setTimeout(hideSuggest, 150));
sBox.addEventListener('mousedown', (e) => { const b = e.target.closest('button'); if (!b) return; e.preventDefault(); sInput.value = b.dataset.s; clearTimeout(gTimer); hideSuggest(); go(`#/search?q=${encodeURIComponent(b.dataset.s)}&type=all`); });

// =====================================================================
// PLAYER
// =====================================================================
const audio = $('#audio');
// Opus is smaller and sounds better at the same bitrate; fall back to AAC where it isn't supported (older Safari).
const CODEC = (() => { try { return audio.canPlayType('audio/webm; codecs="opus"') ? 'opus' : 'aac'; } catch { return 'aac'; } })();
const P = {
  queue: [], orig: null, i: -1, ctx: null, srcId: null, startAt: 0,
  playing: false, shuffle: false, repeat: 'off', vol: store.load('vol', 70),
  tried: new Set(), retries: 0, radioLoading: false, dragging: false,
};
const dur = () => (Number.isFinite(audio.duration) && audio.duration) || P.queue[P.i]?.duration || 0;

function setPlaying(v) {
  P.playing = v;
  $('#play-icon').setAttribute('d', v ? 'M6 5h4v14H6zm8 0h4v14h-4z' : 'M8 5v14l11-7z');
  $('#play').title = v ? 'Pause' : 'Play';
  document.body.classList.toggle('paused', !v);
  if (!v) document.body.classList.remove('buffering');
  if ('mediaSession' in navigator) navigator.mediaSession.playbackState = v ? 'playing' : 'paused';
  markPlaying();
}
function load(id, autoplay = true, start = 0) {
  P.srcId = id; P.startAt = start;
  audio.src = `/api/stream/${encodeURIComponent(id)}?codec=${CODEC}${P.retries ? '&fresh=1' : ''}`;
  if (autoplay) { document.body.classList.add('buffering'); audio.play().catch((e) => { if (e.name === 'NotAllowedError') setPlaying(false); }); }
  else audio.load();
}
audio.addEventListener('loadedmetadata', () => { if (P.startAt) { try { audio.currentTime = P.startAt; } catch {} P.startAt = 0; } tick(); });
audio.addEventListener('play', () => setPlaying(true));
audio.addEventListener('playing', () => { setPlaying(true); document.body.classList.remove('buffering'); P.retries = 0; P.failStreak = 0; });
audio.addEventListener('pause', () => setPlaying(false));
audio.addEventListener('waiting', () => document.body.classList.add('buffering'));
audio.addEventListener('canplay', () => document.body.classList.remove('buffering'));
audio.addEventListener('ended', () => next(true));
audio.addEventListener('error', onAudioError);
audio.addEventListener('timeupdate', () => tick());
audio.addEventListener('durationchange', () => tick());
function shuffled(a) { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }

function playList(tracks, idx = 0, ctx = null) {
  tracks = tracks.filter((t) => t && t.id);
  if (!tracks.length) return;
  idx = Math.max(0, Math.min(idx, tracks.length - 1));
  P.orig = tracks.slice();
  if (P.shuffle) { const first = tracks[idx]; P.queue = [first, ...shuffled(tracks.filter((_, j) => j !== idx))]; P.i = 0; }
  else { P.queue = tracks.slice(); P.i = idx; }
  P.ctx = ctx ? { ...ctxOf(ctx) } : null;
  addRecent(P.ctx);
  playCurrent();
}
async function playRadio(t) {
  playList([t], 0, { kind: 'radio', id: 'radio:' + t.id, title: `${t.title} Radio`, thumb: t.thumb });
  await extendWithRadio(t.id);
}
async function extendWithRadio(id) {
  if (P.radioLoading) return; P.radioLoading = true;
  try {
    const { tracks } = await api(`/upnext/${id}`);
    const have = new Set(P.queue.map((t) => t.id));
    const add = tracks.filter((t) => !have.has(t.id));
    P.queue.push(...add); if (P.orig) P.orig.push(...add);
    onQueueChange();
    return add.length;
  } catch { return 0; } finally { P.radioLoading = false; }
}
function jumpTo(i) { if (i < 0 || i >= P.queue.length) return; P.i = i; playCurrent(); }
function playCurrent(autoplay = true, start = 0) {
  const t = P.queue[P.i]; if (!t) return;
  P.tried = new Set([t.id]); P.retries = 0;
  load(t.id, autoplay, start);
  updateNowPlaying(); saveSession();
  const n = P.queue[P.i + 1]; // resolve the next track's stream ahead of time so it starts instantly
  if (n) fetch(`/api/prepare/${encodeURIComponent(n.id)}?codec=${CODEC}`).catch(() => {});
}
function togglePlay() {
  if (!P.queue[P.i]) return;
  if (!audio.src) return playCurrent();
  if (audio.paused) { if (audio.ended) audio.currentTime = 0; audio.play().catch(() => {}); }
  else audio.pause();
}
async function next(auto = false) {
  if (!P.queue.length) return;
  if (auto && P.repeat === 'one') { audio.currentTime = 0; audio.play().catch(() => {}); return; }
  if (P.i < P.queue.length - 1) { P.i++; return playCurrent(); }
  if (P.repeat === 'all') { P.i = 0; return playCurrent(); }
  // end of queue → keep the music going with radio
  const added = await extendWithRadio(P.queue[P.i].id);
  if (added) { P.i++; playCurrent(); } else if (!auto) toast('End of queue');
}
function prev() {
  if (!P.queue.length) return;
  if (audio.currentTime > 3 || P.i === 0) { audio.currentTime = 0; return; }
  P.i--; playCurrent();
}
function setShuffle(on) {
  P.shuffle = on; $('#shuffle').classList.toggle('on', on);
  const cur = P.queue[P.i]; if (!cur) return;
  if (on) { P.orig = P.queue.slice(); const rest = P.queue.filter((_, j) => j !== P.i); P.queue = [cur, ...shuffled(rest)]; P.i = 0; }
  else if (P.orig) { P.queue = P.orig.slice(); P.i = Math.max(0, P.queue.findIndex((t) => t.id === cur.id)); }
  onQueueChange();
}
function cycleRepeat() {
  P.repeat = { off: 'all', all: 'one', one: 'off' }[P.repeat];
  const b = $('#repeat'); b.classList.toggle('on', P.repeat !== 'off'); b.classList.toggle('one-mode', P.repeat === 'one');
  b.title = { off: 'Enable repeat', all: 'Enable repeat one', one: 'Disable repeat' }[P.repeat];
}
async function onAudioError() {
  const t = P.queue[P.i];
  if (!t || !audio.getAttribute('src')) return;
  // 1) stream URLs expire or get refused: retry once, asking the server to re-resolve
  if (P.retries < 1) { P.retries++; return load(P.srcId, true, audio.currentTime || 0); }
  // 2) try another upload of the same song (e.g. the official video instead of the topic track)
  try {
    const { ids } = await api(`/alternates?q=${encodeURIComponent(`${t.title} ${names(t.artists)}`)}`);
    const alt = ids.find((id) => !P.tried.has(id));
    if (alt && P.tried.size < 3) { P.tried.add(alt); P.retries = 0; return load(alt); }
  } catch {}
  // 3) give up on this one — and show why (the server explains in its JSON error)
  setPlaying(false);
  let why = '';
  try {
    const r = await fetch(`/api/stream/${encodeURIComponent(t.id)}?codec=${CODEC}`, { headers: { Range: 'bytes=0-1' } });
    if (!r.ok) { const e = await r.json().catch(() => ({})); why = e.detail || e.error || `HTTP ${r.status}`; }
    r.body?.cancel?.();
  } catch {}
  if (why) console.warn(`[wavelength] ${t.title}: ${why}`);
  toast(`“${t.title}” couldn’t be played${why ? ': ' + why.split(' | ')[0].slice(0, 90) : ''} — skipping`);
  P.failStreak = (P.failStreak || 0) + 1;
  if (P.failStreak >= 3) { P.failStreak = 0; toast('Several songs in a row failed. Run “npm run doctor” on the server to see why.'); return; }
  setTimeout(() => next(true), 700);
}
function onQueueChange() {
  renderNpNext(); saveSession();
  if (route().name === 'queue') vQueue();
}

// ---------- now playing UI ----------
let lastLyricsId = null;
function updateNowPlaying() {
  const t = P.queue[P.i]; if (!t) return;
  $('#pl-thumb').src = t.thumb || '';
  $('#np-art').src = t.thumb || '';
  $('#pl-title').innerHTML = t.album?.id ? `<a href="#/album/${esc(t.album.id)}">${esc(t.title)}</a>` : esc(t.title);
  $('#pl-artist').innerHTML = artistLinks(t.artists);
  $('#np-title').textContent = t.title;
  $('#np-artist').innerHTML = artistLinks(t.artists);
  $('#np-context').textContent = P.ctx?.title || 'Now playing';
  document.title = `${t.title} • ${names(t.artists)}`;
  refreshLikes(); renderNpNext(); markPlaying();
  if ('mediaSession' in navigator) {
    navigator.mediaSession.metadata = new MediaMetadata({ title: t.title, artist: names(t.artists), album: t.album?.name || '', artwork: t.thumb ? [{ src: t.thumb, sizes: '544x544', type: 'image/jpeg' }] : [] });
  }
  if (lastLyricsId !== t.id) {
    lastLyricsId = t.id; $('#np-lyrics').textContent = '…';
    getLyrics(t.id).then((l) => { if (P.queue[P.i]?.id === t.id) { $('#np-lyrics').textContent = l.text || 'No lyrics available.'; $('#np-lyrics-card').classList.toggle('hidden', false); } });
    if (route().name === 'lyrics') vLyrics(route(), () => true);
  }
  if (route().name === 'queue') vQueue();
}
function renderNpNext() {
  const up = P.queue.slice(P.i + 1, P.i + 4);
  $('#np-next').innerHTML = up.length ? up.map((t, j) => `<div class="mini" data-jump="${P.i + 1 + j}">${img(t.thumb)}<div><div class="t">${esc(t.title)}</div><div class="s">${esc(names(t.artists))}</div></div></div>`).join('') : '<div class="muted" style="font-size:14px">Radio will continue with similar songs.</div>';
}
$('#np-next').onclick = (e) => { const m = e.target.closest('[data-jump]'); if (m) jumpTo(+m.dataset.jump); };
function refreshLikes() {
  const t = P.queue[P.i];
  for (const b of [$('#pl-like'), $('#np-like')]) {
    b.classList.toggle('hidden', !t);
    if (!t) continue;
    const on = isLiked(t.id); b.innerHTML = on ? I.heartOn : I.heart; b.classList.toggle('on', on);
  }
  $$('.tr[data-id]').forEach((r) => { const b = $('.like-btn', r); const on = isLiked(r.dataset.id); b.classList.toggle('on', on); b.innerHTML = on ? I.heartOn : I.heart; });
}
$('#pl-like').onclick = $('#np-like').onclick = () => { const t = P.queue[P.i]; if (t) toggleLike(t); };

const isCtxActive = (id) => !!P.ctx && P.ctx.id === id && P.queue.length > 0;
function markPlaying() {
  const cur = P.queue[P.i]?.id;
  $$('.tr[data-id]').forEach((r) => {
    const on = r.dataset.id === cur && !r.dataset.queue;
    r.classList.toggle('playing', on);
    const eq = $('.eqw', r), num = $('.num', r), pi = $('.pi', r);
    if (eq) eq.hidden = !on; if (num) num.style.display = on ? 'none' : '';
    if (pi) pi.innerHTML = on && P.playing ? I.pause : I.play;
  });
  $$('[data-ctx]').forEach((el) => {
    const on = isCtxActive(el.dataset.ctx) && P.playing;
    const fab = el.matches('.fab') ? el : $('.fab', el);
    if (fab) fab.innerHTML = on ? I.pause : I.play;
    el.classList.toggle('playing', on);
  });
  $$('.lib-item .t').forEach((t) => t.classList.toggle('playing', isCtxActive(t.dataset.ctxid)));
}

// ---------- controls ----------
$('#play').onclick = togglePlay;
$('#next').onclick = () => next(false);
$('#prev').onclick = prev;
$('#shuffle').onclick = () => setShuffle(!P.shuffle);
$('#repeat').onclick = cycleRepeat;
$('#btn-np').onclick = () => toggleNp();
$('#np-close').onclick = () => toggleNp(false);
$('.pl-left').addEventListener('click', (e) => { if (isMobile() && !e.target.closest('a,button')) toggleNp(true); });
function toggleNp(force) {
  const off = force === undefined ? !document.body.classList.contains('np-off') : !force;
  document.body.classList.toggle('np-off', off);
  $('#btn-np').classList.toggle('on', !off);
  if (!isMobile()) store.save('npOff', off);
}
if (isMobile() || store.load('npOff', false)) toggleNp(false); else $('#btn-np').classList.add('on');

function bindBar(bar, fill, knob, { onMove, onEnd }) {
  const ratio = (e) => { const r = bar.getBoundingClientRect(); return Math.min(1, Math.max(0, (e.clientX - r.left) / r.width)); };
  const show = (x) => { fill.style.width = x * 100 + '%'; knob.style.left = x * 100 + '%'; };
  bar.addEventListener('pointerdown', (e) => {
    bar.setPointerCapture(e.pointerId); bar.classList.add('drag');
    const x = ratio(e); show(x); onMove?.(x);
    const mv = (ev) => { const y = ratio(ev); show(y); onMove?.(y); };
    const up = (ev) => { bar.classList.remove('drag'); bar.removeEventListener('pointermove', mv); bar.removeEventListener('pointerup', up); onEnd(ratio(ev)); };
    bar.addEventListener('pointermove', mv); bar.addEventListener('pointerup', up);
  });
  return show;
}
const showSeek = bindBar($('#seek'), $('#seek-fill'), $('#seek-knob'), {
  onMove: (x) => { P.dragging = true; $('#t-cur').textContent = fmt(x * dur()); },
  onEnd: (x) => { P.dragging = false; const d = dur(); if (d && audio.getAttribute('src')) { audio.currentTime = x * d; tick(); } },
});
const showVol = bindBar($('#vol'), $('#vol-fill'), $('#vol-knob'), { onMove: (x) => setVol(Math.round(x * 100)), onEnd: (x) => setVol(Math.round(x * 100)) });
function setVol(v) {
  P.vol = Math.max(0, Math.min(100, v));
  audio.volume = (P.vol / 100) ** 2; // perceptual curve
  showVol(P.vol / 100); store.save('vol', P.vol);
  $('#vol-icon').setAttribute('d', P.vol === 0 ? I.mute : P.vol < 50 ? I.volumeLow : I.volume);
}
let preMute = P.vol || 70;
$('#mute').onclick = () => { if (P.vol > 0) { preMute = P.vol; setVol(0); } else setVol(preMute || 70); };
setVol(P.vol);

function tick() {
  if (P.dragging || !P.queue[P.i]) return;
  const c = audio.currentTime || P.startAt || 0, d = dur();
  $('#t-cur').textContent = fmt(c); $('#t-dur').textContent = fmt(d);
  showSeek(d ? Math.min(1, c / d) : 0);
  if ('mediaSession' in navigator && d && P.playing) { try { navigator.mediaSession.setPositionState({ duration: d, position: Math.min(c, d), playbackRate: 1 }); } catch {} }
}
setInterval(() => { if (P.playing) saveSession(); }, 15000);

// keyboard
document.addEventListener('keydown', (e) => {
  if (e.target.matches('input, textarea')) return;
  const mod = e.metaKey || e.ctrlKey;
  if (e.code === 'Space') { e.preventDefault(); togglePlay(); }
  else if (mod && e.key === 'ArrowRight') { e.preventDefault(); next(false); }
  else if (mod && e.key === 'ArrowLeft') { e.preventDefault(); prev(); }
  else if (mod && e.key === 'ArrowUp') { e.preventDefault(); setVol(P.vol + 10); }
  else if (mod && e.key === 'ArrowDown') { e.preventDefault(); setVol(P.vol - 10); }
  else if (e.shiftKey && e.key === 'ArrowRight') audio.currentTime = Math.min(dur(), audio.currentTime + 10);
  else if (e.shiftKey && e.key === 'ArrowLeft') audio.currentTime = Math.max(0, audio.currentTime - 10);
  else if (e.key === '/' || (mod && e.key.toLowerCase() === 'k')) { e.preventDefault(); go('#/search'); setTimeout(() => sInput.focus(), 0); }
  else if (e.key.toLowerCase() === 'm' && !mod) $('#mute').click();
  else if (e.key.toLowerCase() === 's' && !mod) setShuffle(!P.shuffle);
  else if (e.key.toLowerCase() === 'r' && !mod) cycleRepeat();
});

if ('mediaSession' in navigator) {
  const ms = navigator.mediaSession;
  ms.setActionHandler('play', () => (audio.getAttribute('src') ? audio.play().catch(() => {}) : togglePlay()));
  ms.setActionHandler('pause', () => audio.pause());
  ms.setActionHandler('nexttrack', () => next(false));
  ms.setActionHandler('previoustrack', prev);
  try { ms.setActionHandler('seekto', (d) => { audio.currentTime = d.seekTime; }); } catch {}
  try { ms.setActionHandler('seekforward', (d) => { audio.currentTime = Math.min(dur(), audio.currentTime + (d.seekOffset || 10)); }); } catch {}
  try { ms.setActionHandler('seekbackward', (d) => { audio.currentTime = Math.max(0, audio.currentTime - (d.seekOffset || 10)); }); } catch {}
}

// ---------- session (synced to your account, so you can pick up on another device) ----------
function saveSession(now = false) {
  if (!P.queue.length) return;
  const start = Math.max(0, P.i - 50);
  lib.session = { queue: P.queue.slice(start, P.i + 200).map(slim), i: P.i - start, ctx: P.ctx, t: Math.floor(audio.currentTime || P.startAt || 0), shuffle: P.shuffle, repeat: P.repeat, at: Date.now() };
  if (now) { clearTimeout(pendingSaves.get('session')); pendingSaves.delete('session'); send('PUT', '/library/session', { value: lib.session }, { keepalive: true }).catch(() => {}); }
  else persist('session', 3000);
}
audio.addEventListener('pause', () => saveSession());
window.addEventListener('pagehide', () => { saveSession(true); flushSaves(); });
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden') { saveSession(true); flushSaves(); } });

function restore() {
  const s = lib.session;
  if (!s?.queue?.length) return;
  P.queue = s.queue; P.i = Math.max(0, Math.min(s.i, s.queue.length - 1)); P.ctx = s.ctx; P.orig = s.queue.slice();
  P.shuffle = !!s.shuffle; $('#shuffle').classList.toggle('on', P.shuffle);
  while (P.repeat !== (s.repeat || 'off')) cycleRepeat();
  playCurrent(false, s.t || 0);
  tick();
}

// ---------- account ----------
let ME = null;
function renderAccount() {
  const b = $('#account');
  b.textContent = (ME?.username || '?')[0].toUpperCase();
  b.title = ME ? ME.username : 'Account';
}
$('#account').onclick = (e) => {
  e.stopPropagation();
  const r = $('#account').getBoundingClientRect();
  const items = ME.local ? [] : [ // the PC app has no accounts
    { label: `Signed in as ${ME.username}`, icon: I.user, fn: () => {} },
    '-',
    { label: 'Change password', icon: I.edit, fn: changePassword },
  ];
  if (ME.admin && !ME.local) items.push({ label: 'Invite someone', icon: I.plus, fn: createInvite }, { label: 'Manage users', icon: I.user, fn: manageUsers });
  if (items.length) items.push('-');
  items.push({ label: 'Switch to Liquid Glass look', icon: I.disc, fn: () => switchUI('glass') });
  if (!ME.local) items.push('-', { label: 'Log out', icon: I.link, fn: logout });
  showMenu({ clientX: r.right - 230, clientY: r.bottom + 8 }, items);
};
async function logout() {
  saveSession(true); flushSaves(); audio.pause();
  try { await send('POST', '/auth/logout'); } catch {}
  location.href = '/login';
}
function formModal({ title, fields, submit = 'Save', onSubmit, body = '' }) {
  const m = $('#modal');
  m.innerHTML = `<form class="box"><h3>${esc(title)}</h3>${body}${fields.map((f) => `<label class="field"><span>${esc(f.label)}</span><input name="${f.name}" type="${f.type || 'text'}" autocomplete="${f.autocomplete || 'off'}" ${f.required === false ? '' : 'required'} ${f.minlength ? `minlength="${f.minlength}"` : ''}></label>`).join('')}<div class="form-err" hidden></div><div class="row"><button type="button" class="btn-ghost" data-close>Cancel</button><button class="btn-white">${esc(submit)}</button></div></form>`;
  m.classList.remove('hidden');
  const form = $('form', m), err = $('.form-err', m);
  const close = () => m.classList.add('hidden');
  $('[data-close]', m).onclick = close;
  m.onclick = (e) => { if (e.target === m) close(); };
  $('input', m)?.focus();
  form.onsubmit = async (e) => {
    e.preventDefault(); err.hidden = true;
    try { const msg = await onSubmit(Object.fromEntries(new FormData(form))); close(); if (msg) toast(msg); }
    catch (ex) { err.textContent = ex.message; err.hidden = false; }
  };
}
function changePassword() {
  formModal({
    title: 'Change password',
    fields: [{ name: 'current', label: 'Current password', type: 'password', autocomplete: 'current-password' }, { name: 'next', label: 'New password (8+ characters)', type: 'password', autocomplete: 'new-password', minlength: 8 }],
    onSubmit: async (v) => { await send('POST', '/auth/password', v); return 'Password changed. Other devices were signed out.'; },
  });
}
function infoModal(title, html) {
  const m = $('#modal');
  m.innerHTML = `<div class="box"><h3>${esc(title)}</h3>${html}<div class="row"><button class="btn-white" data-close>Done</button></div></div>`;
  m.classList.remove('hidden');
  $('[data-close]', m).onclick = () => m.classList.add('hidden');
  m.onclick = (e) => { if (e.target === m) m.classList.add('hidden'); };
  return m;
}
async function createInvite() {
  try {
    const { code } = await send('POST', '/admin/invites');
    const link = `${location.origin}/login?invite=${code}`;
    const m = infoModal('Invite link', `<p class="muted">Send this link to someone so they can create an account. It works once and expires in 7 days.</p><div class="copy-row"><input readonly value="${esc(link)}"><button class="outline-btn" data-copy>Copy</button></div>`);
    $('[data-copy]', m).onclick = () => copy(link);
  } catch (e) { toast(e.message); }
}
async function manageUsers() {
  const { users, signup } = await api('/admin/users', { fresh: true });
  const when = (t) => (t ? new Date(t).toLocaleDateString() : '—');
  const m = infoModal('Users', `<p class="muted">Sign-up mode: <b>${esc(signup)}</b> (set with <code>SIGNUP_MODE</code>)</p><div class="user-list">${users.map((u) => `<div class="user-row"><div><b>${esc(u.username)}</b>${u.admin ? ' <span class="badge">admin</span>' : ''}<div class="muted" style="font-size:13px">Joined ${when(u.created)} · Last login ${when(u.lastLogin)}</div></div>${u.id === ME.id ? '' : `<div class="user-actions"><button class="btn-ghost" data-reset="${u.id}">Reset password</button><button class="btn-ghost danger" data-del="${u.id}">Delete</button></div>`}</div>`).join('')}</div><button class="outline-btn" data-invite style="margin-top:16px">Create invite link</button>`);
  $('[data-invite]', m).onclick = createInvite;
  $$('[data-del]', m).forEach((b) => (b.onclick = async () => {
    const u = users.find((x) => x.id === b.dataset.del);
    if (!confirm(`Delete ${u.username} and their library? This can't be undone.`)) return;
    try { await send('DELETE', '/admin/users/' + u.id); toast('User deleted'); manageUsers(); } catch (e) { toast(e.message); }
  }));
  $$('[data-reset]', m).forEach((b) => (b.onclick = async () => {
    const u = users.find((x) => x.id === b.dataset.reset);
    if (!confirm(`Reset ${u.username}'s password? They'll be signed out everywhere.`)) return;
    try { const { password } = await send('POST', `/admin/users/${u.id}/password`); infoModal('Temporary password', `<p class="muted">Give this to ${esc(u.username)}. They can change it after signing in.</p><div class="copy-row"><input readonly value="${esc(password)}"></div>`); } catch (e) { toast(e.message); }
  }));
}

window.wavelength = { P, lib, audio }; // handy for debugging from the browser console


// Switch between the two looks. The choice is saved to your account, so every device follows it.
async function switchUI(ui) {
  try { await send('PUT', '/library/settings', { value: { ui } }); }
  catch (e) { return toast('Couldn’t switch: ' + e.message); }
  lib.settings = { ...(lib.settings || {}), ui };
  saveSession(true); flushSaves();
  location.replace('/' + location.hash);
}

// ---------- boot ----------
(async function boot() {
  try {
    const [status] = await Promise.all([api('/auth/status', { fresh: true }), loadLibrary()]);
    if (!status.user) { location.href = '/login'; return; }
    ME = status.user; renderAccount();
  } catch (e) {
    if (e.message === 'Signed out') return;
    toast('Couldn’t load your library: ' + e.message);
  }
  restore();
  refreshLikes();
  render();
})();
