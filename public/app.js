// Wavelength front end — vanilla JS, no build step.
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const fmt = (s) => { s = Math.max(0, Math.floor(s || 0)); const h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60), x = String(s % 60).padStart(2, '0'); return h ? `${h}:${String(m).padStart(2, '0')}:${x}` : `${m}:${x}`; };
const fmtLong = (s) => { const h = Math.floor(s / 3600), m = Math.round((s % 3600) / 60); return h ? `${h} hr ${m} min` : `${m} min`; };
const isMobile = () => matchMedia('(max-width: 899px)').matches;

// ---------- icons (SF Symbols-style) ----------
const F = (d) => `<svg viewBox="0 0 24 24" fill="currentColor">${d}</svg>`;
const O = (d, w = 2) => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round">${d}</svg>`;
const STAR = 'M12 2.8l2.8 5.8 6.3.8-4.6 4.4 1.2 6.3L12 17l-5.7 3.1 1.2-6.3-4.6-4.4 6.3-.8z';
const I = {
  play: F('<path d="M7.5 4.6v14.8c0 .9 1 1.4 1.7.9l11.4-7.4c.7-.4.7-1.4 0-1.8L9.2 3.7c-.7-.5-1.7 0-1.7.9z"/>'),
  pause: F('<rect x="5.5" y="4" width="4.6" height="16" rx="1.3"/><rect x="13.9" y="4" width="4.6" height="16" rx="1.3"/>'),
  forward: F('<path d="M2 6.3v11.4c0 .8.9 1.3 1.6.8L12 13v4.7c0 .8.9 1.3 1.6.8l8.6-5.7c.6-.4.6-1.2 0-1.6l-8.6-5.7c-.7-.5-1.6 0-1.6.8V11L3.6 5.5C2.9 5 2 5.5 2 6.3z"/>'),
  backward: F('<path d="M22 6.3v11.4c0 .8-.9 1.3-1.6.8L12 13v4.7c0 .8-.9 1.3-1.6.8l-8.6-5.7c-.6-.4-.6-1.2 0-1.6l8.6-5.7c.7-.5 1.6 0 1.6.8V11l8.4-5.5c.7-.5 1.6 0 1.6.8z"/>'),
  star: O(`<path d="${STAR}"/>`, 1.8),
  starOn: F(`<path d="${STAR}"/>`),
  heart: O(`<path d="${STAR}"/>`, 1.8),
  heartOn: F(`<path d="${STAR}"/>`),
  more: F('<circle cx="5.5" cy="12" r="1.9"/><circle cx="12" cy="12" r="1.9"/><circle cx="18.5" cy="12" r="1.9"/>'),
  note: F('<path d="M19 3.6v11.6a3 3 0 1 1-1.8-2.8V7.6l-8 2v7.6a3 3 0 1 1-1.8-2.8V6.3c0-.5.3-.9.8-1l9.7-2.4c.6-.1 1.1.3 1.1.7z"/>'),
  shuffle: O('<path d="M3 7h3.2c2.1 0 3.4 1 4.6 2.9l2.4 4.2c1.2 1.9 2.5 2.9 4.6 2.9H21M3 17h3.2c1.4 0 2.5-.5 3.4-1.4M14.4 8.4c.9-.9 2-1.4 3.4-1.4H21M18.5 4.5 21 7l-2.5 2.5M18.5 14.5 21 17l-2.5 2.5"/>', 2),
  repeat: O('<path d="M4 11.5V10a3 3 0 0 1 3-3h13M17 4l3 3-3 3M20 12.5V14a3 3 0 0 1-3 3H4M7 20l-3-3 3-3"/>', 2),
  infinity: O('<path d="M12 12c-1.9-2.6-3.5-4-5.5-4a4 4 0 0 0 0 8c2 0 3.6-1.4 5.5-4zm0 0c1.9 2.6 3.5 4 5.5 4a4 4 0 0 0 0-8c-2 0-3.6 1.4-5.5 4z"/>', 2),
  lyrics: O('<path d="M5 4.5h14a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2h-8l-4.5 3.5v-3.5H5a2 2 0 0 1-2-2v-9a2 2 0 0 1 2-2z"/><path d="M8.6 9.2h2v1.7c0 1-.5 1.8-1.5 2.2M13.4 9.2h2v1.7c0 1-.5 1.8-1.5 2.2" stroke-width="1.6"/>', 1.8),
  list: O('<path d="M9 6h11M9 12h11M9 18h11"/><circle cx="4.5" cy="6" r="1" fill="currentColor"/><circle cx="4.5" cy="12" r="1" fill="currentColor"/><circle cx="4.5" cy="18" r="1" fill="currentColor"/>', 2),
  queue: O('<path d="M4 6h12M4 11h12M4 16h7"/><path d="M17 13v7M13.5 16.5h7"/>', 2),
  next: O('<path d="M4 6h12M4 11h12M4 16h7"/><path d="m15 14 5 3-5 3z" fill="currentColor"/>', 2),
  radio: O('<circle cx="12" cy="12" r="2.2"/><path d="M7.8 7.8a6 6 0 0 0 0 8.4M16.2 7.8a6 6 0 0 1 0 8.4M4.9 4.9a10 10 0 0 0 0 14.2M19.1 4.9a10 10 0 0 1 0 14.2"/>', 1.8),
  plus: O('<path d="M12 5v14M5 12h14"/>', 2.2),
  check: O('<path d="m5 12.5 4.5 4.5L19 7.5"/>', 2.4),
  user: O('<circle cx="12" cy="8" r="3.6"/><path d="M4.8 20a7.2 7.2 0 0 1 14.4 0"/>', 1.9),
  mic: F('<path d="M12 13.5a3.2 3.2 0 0 0 3.2-3.2V5.2a3.2 3.2 0 0 0-6.4 0v5.1a3.2 3.2 0 0 0 3.2 3.2z"/><path d="M6.5 10.5a5.5 5.5 0 0 0 11 0M12 16v4M9 20.5h6" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>'),
  album: F('<path fill-rule="evenodd" d="M6 3h12a3 3 0 0 1 3 3v12a3 3 0 0 1-3 3H6a3 3 0 0 1-3-3V6a3 3 0 0 1 3-3zm6 5a4 4 0 1 0 0 8 4 4 0 0 0 0-8zm0 3a1 1 0 1 1 0 2 1 1 0 0 1 0-2z"/>'),
  disc: F('<path fill-rule="evenodd" d="M6 3h12a3 3 0 0 1 3 3v12a3 3 0 0 1-3 3H6a3 3 0 0 1-3-3V6a3 3 0 0 1 3-3zm6 5a4 4 0 1 0 0 8 4 4 0 0 0 0-8zm0 3a1 1 0 1 1 0 2 1 1 0 0 1 0-2z"/>'),
  playlists: O('<path d="M4 6h11M4 11h11M4 16h6"/><path d="M19 5v10.5"/><circle cx="16.5" cy="16.5" r="2.5" fill="currentColor" stroke="none"/>', 2),
  trash: O('<path d="M4.5 6.5h15M9.5 6.5V4.8c0-.7.6-1.3 1.3-1.3h2.4c.7 0 1.3.6 1.3 1.3v1.7M6.5 6.5l.8 12.3c.1 1 .9 1.7 1.9 1.7h5.6c1 0 1.8-.7 1.9-1.7l.8-12.3"/>', 1.8),
  link: O('<path d="M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1"/><path d="M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1"/>', 1.9),
  edit: O('<path d="M4 20h4L19 9a2.8 2.8 0 0 0-4-4L4 16z"/><path d="m13.5 6.5 4 4"/>', 1.8),
  search: O('<circle cx="10.5" cy="10.5" r="6.5"/><path d="M15.5 15.5 21 21"/>', 2.2),
  chevLeft: O('<path d="M15 5l-7 7 7 7"/>', 2.6),
  chevRight: O('<path d="M9 5l7 7-7 7"/>', 2.6),
  warn: O('<path d="M12 4 2.8 19.5h18.4z"/><path d="M12 10v4.5M12 17.2v.1"/>', 1.8),
  logout: O('<path d="M14 4h4a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2h-4M10 16l-4-4 4-4M6 12h10"/>', 1.9),
  layout: O('<rect x="3" y="4" width="18" height="16" rx="3"/><path d="M9 4v16"/>', 1.8),
  podcast: O('<circle cx="12" cy="10.5" r="2.4"/><path d="M12 13.5V21"/><path d="M7.8 15a5.8 5.8 0 1 1 8.4 0M5.2 17.6a9.4 9.4 0 1 1 13.6 0"/>', 2),
  refresh: O('<path d="M20 11.5A8 8 0 1 0 17.7 17"/><path d="M20 5v6.5h-6.5"/>', 2.2),
  back15: O('<path d="M4.6 12.5A7.5 7.5 0 1 0 7 6.6"/><path d="M7.3 2.8 7 6.6l3.8.6"/><text x="12" y="15.8" font-size="7.6" font-weight="800" text-anchor="middle" fill="currentColor" stroke="none" font-family="system-ui,sans-serif">15</text>', 1.9),
  fwd30: O('<path d="M19.4 12.5A7.5 7.5 0 1 1 17 6.6"/><path d="M16.7 2.8 17 6.6l-3.8.6"/><text x="12" y="15.8" font-size="7.6" font-weight="800" text-anchor="middle" fill="currentColor" stroke="none" font-family="system-ui,sans-serif">30</text>', 1.9),
  download: O('<path d="M12 4v11M7.5 10.5 12 15l4.5-4.5"/><path d="M5 19.5h14"/>', 2.2),
  palette: O('<path d="M12 3a9 9 0 1 0 0 18c1.2 0 1.8-.9 1.4-2-.5-1.2.3-2.5 1.6-2.5H17a4 4 0 0 0 4-4C21 7 17 3 12 3z"/><circle cx="7.5" cy="11.5" r="1.2" fill="currentColor"/><circle cx="10.5" cy="7.5" r="1.2" fill="currentColor"/><circle cx="15" cy="7.5" r="1.2" fill="currentColor"/>', 1.8),
  moon: O('<path d="M20 14.5A8 8 0 1 1 9.5 4a6.5 6.5 0 0 0 10.5 10.5z"/>', 1.8),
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
const lib = { liked: [], playlists: [], saved: [], recent: [], session: null, settings: {}, podcasts: [], epstate: {} };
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
const slim = (t) => ({ id: t.id, title: t.title, artists: (t.artists || []).map((a) => ({ name: a.name, id: a.id })), album: t.album || null, duration: t.duration || 0, thumb: t.thumb || '', isVideo: !!t.isVideo, ...(t.kind === 'episode' ? { kind: 'episode', feed: t.feed, show: t.show, pub: t.pub } : {}) });
const ctxOf = (o) => ({ kind: o.kind, id: o.id, title: o.title, thumb: o.thumb || '', subtitle: o.subtitle || o.owner || '' });

const isLiked = (id) => lib.liked.some((t) => t.id === id);
function toggleLike(t) {
  if (isLiked(t.id)) { lib.liked = lib.liked.filter((x) => x.id !== t.id); toast('Removed from Favorites'); }
  else { lib.liked.unshift({ ...slim(t), added: Date.now() }); toast('Added to Favorites'); }
  persist('liked'); refreshLikes(); renderLibrary();
  if (route().name === 'liked') render();
}
const isSaved = (id) => lib.saved.some((s) => s.id === id);
function toggleSave(o) {
  if (isSaved(o.id)) { lib.saved = lib.saved.filter((s) => s.id !== o.id); toast('Removed from Library'); }
  else { lib.saved.unshift({ ...ctxOf(o), added: Date.now() }); toast('Added to Library'); }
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
  if (o.kind === 'liked') return `<div class="ph liked ${cls}">${I.starOn}</div>`;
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
let renderSeq = 0, lastHash = null, currentTab = 'home';
const view = $('#view');

async function render() {
  const r = route();
  // #/queue and #/lyrics open the Now Playing sheet instead of a page
  if (r.name === 'queue' || r.name === 'lyrics') {
    openNp(r.name);
    history.replaceState(null, '', lastHash || '#/home');
    if (lastHash) return;
  }
  lastHash = location.hash || '#/home';
  const seq = ++renderSeq;
  closeCtx(); hideSuggest();
  updateNavActive(route());
  if (!(r.name === 'search' && $('#search-field', view))) view.scrollTop = 0;
  const views = { podcasts: vPodcasts, podshow: vPodShow, home: vHome, search: vSearch, album: vCollection, playlist: vCollection, liked: vCollection, local: vCollection, artist: vArtist, library: vLibrary };
  try {
    await (views[route().name] || vHome)(route(), () => seq === renderSeq);
  } catch (e) {
    if (seq !== renderSeq) return;
    console.error(e);
    view.innerHTML = `<div class="page">${navbar({ back: true })}<div class="empty">${I.warn}<h2>Couldn’t load this page</h2><p>${esc(e.message)}</p><button class="pill-btn" onclick="location.reload()">Try Again</button></div></div>`;
  }
  if (seq === renderSeq) { renderLibrary(); markPlaying(); onScroll(); }
}
window.addEventListener('hashchange', render);

function updateNavActive(r) {
  const tab = ['podcasts', 'podshow'].includes(r.name) ? 'podcasts' : r.name === 'home' ? 'home' : r.name === 'search' ? 'search' : r.name === 'liked' ? 'favorites' : ['library', 'local'].includes(r.name) ? 'library' : currentTab;
  currentTab = tab;
  $$('#tabs a').forEach((a) => a.classList.toggle('active', a.dataset.tab === tab));
  $('#tab-search').classList.toggle('active', tab === 'search');
  moveBlob();
  const key = r.name === 'library' && r.id ? `library/${r.id}` : r.name === 'podshow' ? 'podcasts' : r.name;
  $$('#sidebar [data-route]').forEach((a) => a.classList.toggle('active', a.dataset.route === key));
}
function moveBlob() {
  const a = $('#tabs a.active'), blob = $('.tab-blob');
  if (!a) { blob.style.opacity = 0; return; }
  blob.style.opacity = 1; blob.style.width = a.offsetWidth + 'px'; blob.style.transform = `translateX(${a.offsetLeft - 5}px)`;
}
window.addEventListener('resize', moveBlob);

// large title collapses into the glass nav bar as you scroll
function onScroll() {
  const nb = $('.navbar', view); if (!nb) return;
  const anchor = $('.coll-title, .artist-hero h1, .large-title h1', view);
  const th = anchor ? Math.max(20, anchor.getBoundingClientRect().bottom + view.scrollTop - nb.offsetHeight - 8) : 30;
  nb.classList.toggle('scrolled', view.scrollTop > th);
  nb.classList.toggle('edge', view.scrollTop > 4);
}
view.addEventListener('scroll', onScroll, { passive: true });

// ---------- building blocks ----------
const navbar = ({ title = '', back = false, right = '' } = {}) =>
  `<div class="navbar"><div class="nav-left">${back ? `<button class="nav-btn glass" data-act="back" aria-label="Back">${I.chevLeft}</button>` : ''}</div><div class="nav-title">${esc(title)}</div><div class="nav-right">${right}</div></div>`;
const avatarBtn = () => `<button class="avatar" data-act="account" title="Account">${esc((ME?.username || '?')[0].toUpperCase())}</button>`;
const largeTitle = (t, extra = '') => `<header class="large-title"><h1>${esc(t)}</h1><div class="lt-actions">${extra}${avatarBtn()}</div></header>`;
const skelShelf = () => `<section class="sec"><div class="skel" style="height:24px;width:200px;margin-bottom:12px"></div><div class="shelf">${'<div class="card"><div class="skel" style="aspect-ratio:1"></div><div class="skel" style="height:12px;margin-top:8px;width:70%"></div></div>'.repeat(6)}</div></section>`;
const skelRows = (n = 6) => `<div class="rows">${'<div class="row"><div class="skel" style="width:48px;height:48px;border-radius:6px"></div><div style="flex:1"><div class="skel" style="height:13px;width:55%"></div><div class="skel" style="height:11px;width:35%;margin-top:7px"></div></div></div>'.repeat(n)}</div>`;

function card(it, big = false) {
  const k = reg(it);
  const sub = it.kind === 'artist' ? '' : it.subtitle || names(it.artists);
  if (big) {
    return `<div class="card big ${it.kind}" data-k="${k}" data-act="open" data-ctx="${esc(it.id)}"><div class="card-art">${coverHtml(it)}<button class="card-play glass" data-act="play" data-k="${k}" aria-label="Play">${I.play}</button><div class="card-cap"><b>${esc(it.title)}</b>${sub ? `<span>${esc(sub)}</span>` : ''}</div></div></div>`;
  }
  return `<div class="card ${it.kind}${it.isVideo ? ' video' : ''}" data-k="${k}" data-act="open" data-ctx="${esc(it.id)}">
    <div class="card-art">${coverHtml(it)}<button class="card-play glass" data-act="play" data-k="${k}" aria-label="Play">${I.play}</button></div>
    <div class="card-t">${esc(it.title)}</div>${sub ? `<div class="card-s">${esc(sub)}</div>` : ''}</div>`;
}
const shelf = (title, items, more = null, big = false) => (items.length
  ? `<section class="sec"><h2 class="sec-title">${more ? `<a href="${more}">${esc(title)}${I.chevRight}</a>` : esc(title)}</h2><div class="shelf${big ? ' big' : ''}">${items.map((i) => card(i, big)).join('')}</div></section>` : '');
const grid = (items, first = '') => `<div class="grid">${first}${items.map((i) => card(i)).join('')}</div>`;

function rows(tracks, { ctx, numbered = false, localId = null, queueMode = false, offset = 0, owner = null, typeLabel = false } = {}) {
  const lk = reg({ tracks, ctx });
  return `<div class="rows${numbered ? ' numbered' : ''}">${tracks.map((t, i) => {
    const who = names(t.artists);
    const sub = [typeLabel ? (t.isVideo ? 'Video' : 'Song') : '', owner && who === owner ? '' : who].filter(Boolean).join(' · ');
    return `<div class="row" data-list="${lk}" data-idx="${i}" data-id="${esc(t.id)}"${localId ? ` data-local="${esc(localId)}"` : ''}${queueMode ? ' data-queue="1"' : ''}>
      ${numbered ? `<div class="row-num"><span class="num">${i + 1 + offset}</span>${eqHtml}</div>` : `<div class="row-art">${img(t.thumb)}${eqHtml}</div>`}
      <div class="row-main"><div class="row-t"><span>${esc(t.title)}</span>${t.explicit ? '<span class="explicit" title="Explicit">E</span>' : ''}</div>${sub ? `<div class="row-s">${esc(sub)}</div>` : ''}</div>
      <span class="row-fav">${isLiked(t.id) ? I.starOn : ''}</span>
      <span class="row-d">${t.duration ? fmt(t.duration) : ''}</span>
      <button class="row-more" data-act="more" aria-label="More">${I.more}</button></div>`;
  }).join('')}</div>`;
}
function resultRow(it, label) {
  const k = reg(it);
  return `<div class="result ${it.kind}" data-k="${k}" data-act="open" data-ctx="${esc(it.id)}"><div class="result-art">${coverHtml(it)}</div><div class="row-main"><div class="row-t"><span>${esc(it.title)}</span></div><div class="row-s">${esc(label)}</div></div>${I.chevRight}</div>`;
}
const kindLabel = (it) => ({ album: `Album${it.subtitle ? ' · ' + it.subtitle.replace(/^Album\s*•\s*/, '') : ''}`, artist: 'Artist', playlist: `Playlist${it.subtitle ? ' · ' + it.subtitle.replace(/^Playlist\s*•\s*/, '') : ''}`, local: 'Playlist', liked: 'Playlist' }[it.kind] || '');

// ---------- Home ----------
async function vHome(r, alive) {
  const recent = [{ kind: 'liked', id: 'liked', title: 'Favorite Songs', subtitle: 'Playlist' }, ...lib.recent].slice(0, 14);
  view.innerHTML = `<div class="page">${navbar({ title: 'Home' })}${largeTitle('Home')}
    <div id="home-feed">${skelShelf()}${skelShelf()}</div>
    ${shelf('Recently Played', recent)}</div>`;
  try {
    const d = await api('/home');
    if (!alive()) return;
    $('#home-feed').innerHTML = d.sections.map((s, i) => (i === 0 ? shelf(s.title || 'Top Picks for You', s.items, null, true) : shelf(s.title, s.items))).join('');
  } catch (e) {
    if (!alive()) return;
    $('#home-feed').innerHTML = `<div class="empty">${I.warn}<h2>Couldn’t reach YouTube Music</h2><p>${esc(e.message)}</p></div>`;
  }
  markPlaying();
}

// ---------- Search ----------
const CATS = [['Pop', '#ff2d55', '#ff7a59'], ['Hip-Hop', '#5e5ce6', '#bf5af2'], ['Rock', '#ff453a', '#8e1b1b'], ['R&B', '#bf5af2', '#ff375f'], ['Indie', '#30d158', '#0a84ff'], ['Electronic', '#0a84ff', '#5ac8fa'], ['Chill', '#64d2ff', '#5e5ce6'], ['Jazz', '#ff9f0a', '#a2845e'], ['Workout', '#ff375f', '#ff9f0a'], ['Focus', '#5856d6', '#32ade6'], ['K-Pop', '#ff6482', '#ffd60a'], ['Latin', '#ff9500', '#ff2d55'], ['Country', '#ac8e68', '#ff9f0a'], ['Classical', '#8e8e93', '#48484a'], ['Metal', '#3a3a3c', '#ff453a'], ['Lo-fi', '#34c759', '#64d2ff'], ['Party', '#ff2d55', '#bf5af2'], ['Sleep', '#1c1c6b', '#5e5ce6']];
const FILTERS = [['all', 'Top Results'], ['song', 'Songs'], ['album', 'Albums'], ['artist', 'Artists'], ['playlist', 'Playlists'], ['video', 'Videos']];

async function vSearch(r, alive) {
  const q = r.params.get('q') || '';
  const type = r.params.get('type') || 'all';
  if (!$('#search-field', view)) {
    view.innerHTML = `<div class="page">${navbar({ title: 'Search' })}${largeTitle('Search')}
      <div class="search-sticky"><label class="search-field glass${q ? ' has-text' : ''}">${I.search}<input id="search-field" type="search" enterkeyhint="search" placeholder="Artists, Songs, Albums and More" autocomplete="off" autocapitalize="off" spellcheck="false" value="${esc(q)}"><button type="button" class="clear" data-act="clearsearch" aria-label="Clear">✕</button></label>
      <div id="suggest" class="suggest glass hidden"></div><div id="seg" class="segmented"></div></div>
      <div id="search-body"></div></div>`;
    bindSearchField();
  } else if (document.activeElement !== $('#search-field') && $('#search-field').value !== q) $('#search-field').value = q;
  $('#seg').innerHTML = q ? FILTERS.map(([v, l]) => `<a class="seg${v === type ? ' on' : ''}" href="#/search?q=${encodeURIComponent(q)}&type=${v}">${l}</a>`).join('') : '';
  const body = $('#search-body');
  if (!q) {
    body.innerHTML = `<h2 class="sec-title" style="margin-top:14px">Browse Categories</h2><div class="cats">${CATS.map(([g, a, b]) => `<a class="cat" style="background:linear-gradient(140deg,${a},${b})" href="#/search?q=${encodeURIComponent(g + ' music')}&type=playlist">${esc(g)}</a>`).join('')}</div>`;
    if (!matchMedia('(hover: none)').matches) $('#search-field').focus();
    return;
  }
  body.innerHTML = skelRows(7);
  const d = await api(`/search?q=${encodeURIComponent(q)}&type=${type}`);
  if (!alive()) return;
  const secs = d.sections || [];
  const ctx = { kind: 'search', id: `search:${type}:${q}`, title: q };
  if (!secs.length) { body.innerHTML = `<div class="empty">${I.search}<h2>No Results</h2><p>Try a new search.</p></div>`; return; }
  if (type === 'all') {
    const topSec = secs.find((s) => s.title === 'Top result');
    const songsSec = secs.find((s) => /^songs$/i.test(s.title));
    const top = topSec?.items[0];
    let html = '<section class="sec" style="margin-top:6px">';
    if (top && top.kind !== 'song') html += `<div class="rows">${resultRow(top, kindLabel(top))}</div>`;
    const songs = [...(top?.kind === 'song' ? [top] : []), ...(songsSec?.items || [])].slice(0, 6);
    if (songs.length) html += rows(songs, { ctx, typeLabel: true });
    html += '</section>';
    for (const s of secs) {
      if (s === topSec || s === songsSec) continue;
      const f = FILTERS.find(([, l]) => l.toLowerCase() === String(s.title).toLowerCase());
      html += shelf(s.title, s.items, f ? `#/search?q=${encodeURIComponent(q)}&type=${f[0]}` : null);
    }
    body.innerHTML = html;
  } else {
    const items = secs.flatMap((s) => s.items);
    body.innerHTML = type === 'song' || type === 'video' ? rows(items, { ctx }) : type === 'artist' ? `<div class="rows">${items.map((i) => resultRow(i, 'Artist')).join('')}</div>` : grid(items);
  }
  markPlaying();
}

// ---------- Album / Playlist / Favorites ----------
async function loadCollection(kind, id) {
  if (kind === 'liked') return { kind, id: 'liked', title: 'Favorite Songs', owner: ME?.username || 'You', tracks: lib.liked, subtitle: '' };
  if (kind === 'local') {
    const p = lib.playlists.find((x) => x.id === id);
    if (!p) throw new Error('This playlist no longer exists.');
    return { kind, id, title: p.name, owner: ME?.username || 'You', tracks: p.tracks, subtitle: '' };
  }
  return api(`/${kind}/${encodeURIComponent(id)}`);
}

async function vCollection(r, alive) {
  const kind = r.name;
  if (kind !== 'liked' && kind !== 'local') view.innerHTML = `<div class="page">${navbar({ back: true })}<div class="coll-head"><div class="coll-art skel"></div></div>${skelRows(8)}</div>`;
  const d = await loadCollection(kind, r.id);
  if (!alive()) return;
  const tracks = d.tracks || [];
  const total = tracks.reduce((a, t) => a + (t.duration || 0), 0);
  const tint = kind === 'liked' ? '#fa2d48' : await tintFrom(kind === 'local' ? tracks[0]?.thumb : d.thumb, d.title);
  if (!alive()) return;
  const ctx = { kind, id: d.id || r.id, title: d.title, thumb: d.thumb || '', subtitle: d.owner || '' };
  const ck = reg({ ...ctx, tracks });
  const isAlbum = kind === 'album';
  const year = (d.subtitle || '').match(/\b(19|20)\d{2}\b/)?.[0];
  const label = isAlbum ? ((d.subtitle || '').split('•')[0].trim() || 'Album') : 'Playlist';
  const meta = [label, year].filter(Boolean).join(' · ');
  const owner = d.owner ? (d.ownerId ? `<a class="coll-owner" href="#/artist/${esc(d.ownerId)}">${esc(d.owner)}</a>` : `<div class="coll-owner">${esc(d.owner)}</div>`) : '';
  const saved = isSaved(ctx.id);
  const right = `${kind === 'album' || kind === 'playlist' ? `<button class="nav-btn glass${saved ? ' on' : ''}" data-act="save" data-k="${ck}" title="${saved ? 'In your library' : 'Add to library'}">${saved ? I.check : I.plus}</button>` : ''}<button class="nav-btn glass" data-act="ctxmore" data-k="${ck}" aria-label="More">${I.more}</button>`;
  const empty = kind === 'liked'
    ? `<div class="empty">${I.star}<h2>No Favorite Songs</h2><p>Tap the star on any song to add it here.</p><a class="pill-btn" href="#/search">Find Music</a></div>`
    : `<div class="empty">${I.note}<h2>This playlist is empty</h2><p>Use the ••• menu on any song and choose “Add to Playlist”.</p><a class="pill-btn" href="#/search">Find Music</a></div>`;
  view.innerHTML = `<div class="page detail" style="--tint:${tint}">${navbar({ title: d.title, back: true, right })}
    <div class="coll-head">
      <div class="coll-art">${coverHtml({ ...ctx, thumb: d.thumb })}</div>
      <div class="coll-info">
        <h1 class="coll-title">${esc(d.title)}</h1>${owner}${meta ? `<div class="coll-meta">${esc(meta)}</div>` : ''}
        ${tracks.length ? `<div class="coll-actions"><button class="pill-btn" data-act="playctx" data-k="${ck}" data-ctx="${esc(ctx.id)}">${I.play}<span>Play</span></button><button class="pill-btn" data-act="shufflectx" data-k="${ck}">${I.shuffle}<span>Shuffle</span></button></div>` : ''}
        ${d.description ? `<p class="coll-desc">${esc(d.description)}</p>` : ''}
      </div>
    </div>
    ${tracks.length ? rows(tracks, { ctx, numbered: isAlbum, localId: kind === 'local' ? r.id : null, owner: isAlbum ? d.owner : null }) : empty}
    ${tracks.length ? `<div class="coll-foot">${tracks.length} song${tracks.length === 1 ? '' : 's'}${total ? `, ${fmtLong(total)}` : ''}</div>` : ''}
    ${(d.sections || []).map((s) => shelf(s.title, s.items)).join('')}
  </div>`;
}

// ---------- Artist ----------
async function vArtist(r, alive) {
  view.innerHTML = `<div class="page artist-page">${navbar({ back: true })}<div class="artist-hero skel"></div>${skelRows(5)}</div>`;
  const d = await api(`/artist/${encodeURIComponent(r.id)}`);
  if (!alive()) return;
  const songSec = d.sections.find((s) => s.items.some((t) => t.kind === 'song') && s.items.every((t) => t.kind === 'song') && !/video/i.test(s.title));
  const songs = songSec?.items || [];
  const ctx = { kind: 'artist', id: r.id, title: d.title, thumb: d.thumb, subtitle: 'Artist' };
  const ck = reg({ ...ctx, tracks: songs });
  const saved = isSaved(r.id);
  const right = `<button class="nav-btn glass${saved ? ' on' : ''}" data-act="save" data-k="${ck}" title="${saved ? 'Following' : 'Follow'}">${saved ? I.starOn : I.star}</button><button class="nav-btn glass" data-act="ctxmore" data-k="${ck}" aria-label="More">${I.more}</button>`;
  view.innerHTML = `<div class="page artist-page">${navbar({ title: d.title, back: true, right })}
    <div class="artist-hero" style="background-image:url('${esc(d.thumb)}')"><h1>${esc(d.title)}</h1>${songs.length ? `<button class="hero-play" data-act="playctx" data-k="${ck}" data-ctx="${esc(r.id)}" aria-label="Play">${I.play}</button>` : ''}</div>
    ${d.subtitle ? `<p class="artist-sub">${esc(d.subtitle)}</p>` : ''}
    ${songs.length ? `<section class="sec top-songs"><h2 class="sec-title">Top Songs</h2>${rows(songs.slice(0, 10), { ctx })}</section>` : ''}
    ${d.sections.filter((s) => s !== songSec).map((s) => shelf(s.title, s.items)).join('')}
    ${d.description ? `<section class="sec"><h2 class="sec-title">About ${esc(d.title)}</h2><p class="about">${esc(d.description)}</p></section>` : ''}
  </div>`;
}

// ---------- Library ----------
const libDate = (x) => x.added || x.created || 0;
async function vLibrary(r) {
  const sub = r.id;
  const plus = `<button class="nav-btn" data-act="import" title="Import a Playlist">${I.download}</button><button class="nav-btn" data-act="newplaylist" title="New Playlist">${I.plus}</button>`;
  if (!sub) {
    const recent = [...lib.playlists.map((p) => ({ kind: 'local', id: p.id, title: p.name, subtitle: 'Playlist', created: p.created })), ...lib.saved].sort((a, b) => libDate(b) - libDate(a)).slice(0, 24);
    const cat = (href, icon, label) => `<a class="lib-cat" href="${href}">${icon}<span>${label}</span>${I.chevRight}</a>`;
    view.innerHTML = `<div class="page">${navbar({ title: 'Library' })}${largeTitle('Library', plus)}
      <nav class="lib-cats">${cat('#/library/playlists', I.playlists, 'Playlists')}${cat('#/library/artists', I.mic, 'Artists')}${cat('#/library/albums', I.album, 'Albums')}${cat('#/liked', I.starOn, 'Favorite Songs')}${cat('#/podcasts', I.podcast, 'Podcasts')}</nav>
      ${recent.length ? `<section class="sec"><h2 class="sec-title">Recently Added</h2>${grid(recent)}</section>` : `<div class="empty">${I.note}<h2>Add Music to Your Library</h2><p>Save albums and playlists with the ＋ button, and follow artists with the star.</p></div>`}</div>`;
    return;
  }
  const title = { playlists: 'Playlists', artists: 'Artists', albums: 'Albums' }[sub] || 'Library';
  let body = '';
  if (sub === 'playlists') {
    const items = [{ kind: 'liked', id: 'liked', title: 'Favorite Songs', subtitle: `${lib.liked.length} songs` }, ...lib.playlists.map((p) => ({ kind: 'local', id: p.id, title: p.name, subtitle: `${p.tracks.length} songs` })), ...lib.saved.filter((s) => s.kind === 'playlist')];
    body = grid(items, `<div class="card new-pl" data-act="newplaylist"><div class="card-art">${I.plus}</div><div class="card-t" style="color:var(--accent)">New Playlist</div></div><div class="card new-pl" data-act="import"><div class="card-art">${I.download}</div><div class="card-t" style="color:var(--accent)">Import Playlist</div><div class="card-s">From Spotify, Apple Music or a list</div></div>`);
  } else if (sub === 'artists') {
    const items = lib.saved.filter((s) => s.kind === 'artist');
    body = items.length ? `<div class="rows">${items.map((i) => resultRow(i, 'Artist')).join('')}</div>` : `<div class="empty">${I.mic}<h2>No Artists</h2><p>Tap the star on an artist’s page to follow them.</p></div>`;
  } else if (sub === 'albums') {
    const items = lib.saved.filter((s) => s.kind === 'album');
    body = items.length ? grid(items) : `<div class="empty">${I.album}<h2>No Albums</h2><p>Tap ＋ on an album to add it to your library.</p></div>`;
  }
  view.innerHTML = `<div class="page">${navbar({ title, back: true, right: sub === 'playlists' ? `<button class="nav-btn glass" data-act="newplaylist" title="New Playlist">${I.plus}</button>` : '' })}<header class="large-title"><h1>${esc(title)}</h1></header>${body}</div>`;
}

// sidebar playlists (iPad / desktop)
function renderLibrary() {
  const items = [{ kind: 'liked', id: 'liked', title: 'Favorite Songs' }, ...lib.playlists.map((p) => ({ kind: 'local', id: p.id, title: p.name })), ...lib.saved.filter((s) => s.kind === 'playlist')];
  $('#sb-playlists').innerHTML = items.map((i) => {
    const k = reg(i);
    const href = i.kind === 'liked' ? '#/liked' : `#/${i.kind}/${encodeURIComponent(i.id)}`;
    return `<a class="sb-item${location.hash === href ? ' active' : ''}" href="${href}" data-k="${k}" data-ctxid="${esc(i.id)}">${coverHtml(i, 'sb-art')}<span>${esc(i.title)}</span></a>`;
  }).join('');
  markPlaying();
}
function newPlaylistPrompt() { promptName('New Playlist', '', (n) => { const p = newPlaylist(n); go(`#/local/${p.id}`); }); }

// lyrics
const lyricsCache = new Map();
function getLyrics(t) {
  if (!lyricsCache.has(t.id)) {
    const q = new URLSearchParams({ title: t.title || '', artist: names(t.artists), album: t.album?.name || '', duration: Math.round(t.duration || dur() || 0) });
    lyricsCache.set(t.id, api(`/lyrics/${encodeURIComponent(t.id)}?${q}`).catch(() => ({ text: '' })));
  }
  return lyricsCache.get(t.id);
}

// ---------- Podcasts ----------
const isSubscribed = (id) => (lib.podcasts || []).some((p) => p.id === id);
function toggleSubscribe(show) {
  lib.podcasts = lib.podcasts || [];
  if (isSubscribed(show.id)) { lib.podcasts = lib.podcasts.filter((p) => p.id !== show.id); toast(`Unfollowed ${show.title}`); }
  else { lib.podcasts.unshift({ kind: 'podshow', id: show.id, title: show.title, subtitle: show.author || '', thumb: show.image || '', added: Date.now() }); toast(`Following ${show.title}`); }
  persist('podcasts', 0);
}
const epDate = (ms) => {
  if (!ms) return '';
  const d = new Date(ms), now = new Date(), days = (now - d) / 864e5;
  if (days < 1 && d.getDate() === now.getDate()) return 'Today';
  if (days < 2 && new Date(now - 864e5).getDate() === d.getDate()) return 'Yesterday';
  if (days < 7) return d.toLocaleDateString(undefined, { weekday: 'long' });
  return d.toLocaleDateString(undefined, { day: 'numeric', month: 'short', ...(d.getFullYear() !== now.getFullYear() ? { year: 'numeric' } : {}) });
};
const fmtLeft = (s) => { s = Math.max(0, Math.round(s)); const h = Math.floor(s / 3600), m = Math.round((s % 3600) / 60); return h ? `${h} hr ${m} min` : m ? `${m} min` : `${s} sec`; };
function epFoot(t) {
  const s = lib.epstate?.[t.id]; const d = t.duration || s?.d || 0;
  if (s?.done) return `<span class="ep-played">${I.check}Played</span>`;
  if (s?.p > 5 && d) return `<span class="ep-play">${I.play}${fmtLeft(d - s.p)} left</span><span class="ep-bar"><i style="width:${Math.min(100, (s.p / d) * 100).toFixed(1)}%"></i></span>`;
  return `<span class="ep-play">${I.play}${d ? fmtLeft(d) : 'Play'}</span>`;
}
function epRows(eps, { ctx, art = false } = {}) {
  const lk = reg({ tracks: eps, ctx });
  return `<div class="rows eps">${eps.map((t, i) => `<div class="row ep${lib.epstate?.[t.id]?.done ? ' done' : ''}" data-list="${lk}" data-idx="${i}" data-id="${esc(t.id)}">
    ${art ? `<div class="row-art ep-art">${img(t.thumb)}${eqHtml}</div>` : ''}
    <div class="ep-main"><div class="ep-date">${esc([epDate(t.pub), art ? t.show : [t.season ? `S${t.season}` : '', t.number ? `EP ${t.number}` : ''].filter(Boolean).join(' ')].filter(Boolean).join(' · '))}</div>
      <div class="ep-title">${esc(t.title)}</div>${t.summary ? `<div class="ep-sum">${esc(t.summary)}</div>` : ''}
      <div class="ep-foot">${epFoot(t)}</div></div>
    <button class="row-more" data-act="more" aria-label="More">${I.more}</button></div>`).join('')}</div>`;
}
function refreshEpRows() {
  $$('.row.ep[data-list]').forEach((r) => {
    const t = REG.get(r.dataset.list)?.tracks[+r.dataset.idx]; if (!t) return;
    const f = $('.ep-foot', r); const html = epFoot(t); if (f.innerHTML !== html) f.innerHTML = html;
    r.classList.toggle('done', !!lib.epstate?.[t.id]?.done);
  });
}

async function vPodcasts(r, alive) {
  const q = (r.params.get('q') || '').trim();
  view.innerHTML = `<div class="page">${navbar({ title: 'Podcasts' })}${largeTitle('Podcasts')}
    <form class="search-sticky" id="pod-form"><label class="search-field glass${q ? ' has-text' : ''}">${I.search}<input id="pod-search" type="search" enterkeyhint="search" placeholder="Search podcasts or paste an RSS feed" value="${esc(q)}" autocomplete="off" autocapitalize="off" spellcheck="false"><button type="button" class="clear" data-act="clearpod" aria-label="Clear">✕</button></label></form>
    <div id="pod-body">${q ? skelRows(6) : ''}</div></div>`;
  const inp = $('#pod-search');
  inp.addEventListener('input', () => inp.closest('.search-field').classList.toggle('has-text', !!inp.value));
  $('#pod-form').onsubmit = (e) => { e.preventDefault(); inp.blur(); const v = inp.value.trim(); go(v ? `#/podcasts?q=${encodeURIComponent(v)}` : '#/podcasts'); };
  const body = $('#pod-body');
  if (q) {
    try {
      const { shows } = await api(`/pod/search?q=${encodeURIComponent(q)}`);
      if (!alive()) return;
      if (/^https?:\/\//i.test(q) && shows[0]) return location.replace(`#/podshow/${shows[0].id}`);
      body.innerHTML = shows.length ? `<section class="sec"><h2 class="sec-title">Shows</h2>${grid(shows)}</section>` : `<div class="empty">${I.podcast}<h2>No Shows Found</h2><p>Try different words, or paste the show’s RSS feed URL.</p></div>`;
    } catch (e) { if (alive()) body.innerHTML = `<div class="empty">${I.warn}<h2>Couldn’t search</h2><p>${esc(e.message)}</p></div>`; }
    return;
  }
  const subs = lib.podcasts || [];
  body.innerHTML = `${subs.length
    ? `<section class="sec"><h2 class="sec-title">New Episodes</h2><div id="pod-inbox">${skelRows(4)}</div></section><section class="sec"><h2 class="sec-title">Your Shows</h2>${grid(subs)}</section>`
    : `<div class="empty">${I.podcast}<h2>Follow Your Favorite Shows</h2><p>Search above, paste a show’s RSS feed URL, or pick from the top charts.</p></div>`}
    <div id="pod-top">${skelShelf()}</div>`;
  if (subs.length) {
    api('/pod/inbox', { fresh: true }).then(({ episodes }) => {
      if (!alive()) return;
      const fresh = episodes.filter((e) => !lib.epstate?.[e.id]?.done).slice(0, 15);
      $('#pod-inbox').innerHTML = fresh.length ? epRows(fresh, { ctx: { kind: 'podinbox', id: 'podinbox', title: 'New Episodes' }, art: true }) : '<p class="muted">You’re all caught up.</p>';
      markPlaying();
    }).catch((e) => { if (alive()) $('#pod-inbox').innerHTML = `<p class="muted">${esc(e.message)}</p>`; });
  }
  api('/pod/top').then(({ shows }) => { if (alive()) $('#pod-top').innerHTML = shelf('Top Shows', shows); }).catch(() => { if (alive()) $('#pod-top').innerHTML = ''; });
}

async function vPodShow(r, alive) {
  view.innerHTML = `<div class="page">${navbar({ back: true })}<div class="coll-head"><div class="coll-art skel"></div></div>${skelRows(6)}</div>`;
  const { show, episodes } = await api(`/pod/show?f=${encodeURIComponent(r.id)}${r.params.get('fresh') ? '&fresh=1' : ''}`, { fresh: true });
  if (!alive()) return;
  const tint = await tintFrom(show.image, show.title);
  if (!alive()) return;
  const filter = r.params.get('filter') || 'all';
  const list = filter === 'unplayed' ? episodes.filter((e) => !lib.epstate?.[e.id]?.done) : episodes;
  const ctx = { kind: 'podshow', id: show.id, title: show.title, thumb: show.image };
  const inProg = episodes.find((e) => { const s = lib.epstate?.[e.id]; return s && !s.done && s.p > 5; });
  const target = inProg || episodes.find((e) => !lib.epstate?.[e.id]?.done) || episodes[0];
  const sub = isSubscribed(show.id);
  const pk = reg({ ...ctx, ep: target, show });
  view.innerHTML = `<div class="page detail" style="--tint:${tint}">${navbar({ title: show.title, back: true, right: `<button class="nav-btn glass" data-act="podrefresh" data-k="${pk}" title="Check for new episodes">${I.refresh}</button>` })}
    <div class="coll-head">
      <div class="coll-art">${img(show.image)}</div>
      <div class="coll-info">
        <h1 class="coll-title">${esc(show.title)}</h1>${show.author ? `<div class="coll-owner">${esc(show.author)}</div>` : ''}
        <div class="coll-meta">${episodes.length} episode${episodes.length === 1 ? '' : 's'}${episodes[0]?.pub ? ` · Updated ${epDate(episodes[0].pub)}` : ''}</div>
        <div class="coll-actions">
          <button class="pill-btn${sub ? ' on' : ''}" data-act="podsub" data-k="${pk}">${sub ? I.check : I.plus}<span>${sub ? 'Following' : 'Follow'}</span></button>
          ${target ? `<button class="pill-btn" data-act="podplay" data-k="${pk}">${I.play}<span>${inProg ? 'Resume' : 'Latest Episode'}</span></button>` : ''}
        </div>
        ${show.description ? `<p class="coll-desc">${esc(show.description)}</p>` : ''}
      </div>
    </div>
    <div class="segmented ep-filter"><a class="seg${filter === 'all' ? ' on' : ''}" href="#/podshow/${encodeURIComponent(r.id)}">All Episodes</a><a class="seg${filter === 'unplayed' ? ' on' : ''}" href="#/podshow/${encodeURIComponent(r.id)}?filter=unplayed">Unplayed</a></div>
    ${list.length ? epRows(list, { ctx }) : `<div class="empty"><h2>All Caught Up</h2><p>You’ve played every episode.</p></div>`}
  </div>`;
}

// played / progress state, synced to the account
function resumeAt(t) { const s = lib.epstate?.[t.id]; return s && !s.done && s.p > 5 && (!s.d || s.p < s.d - 15) ? s.p : 0; }
function saveEpProgress(done = false) {
  const t = P.epNow; if (!t) return;
  const d = Number.isFinite(audio.duration) && audio.duration ? audio.duration : t.duration || 0;
  const p = audio.currentTime || 0;
  if (!done && p < 3 && !lib.epstate?.[t.id]) return;
  const fin = done || (d > 0 && d - p < 25 && p / d > 0.9);
  lib.epstate = lib.epstate || {};
  lib.epstate[t.id] = { p: fin ? 0 : Math.floor(p), d: Math.round(d), done: fin, at: Date.now() };
  const keys = Object.keys(lib.epstate);
  if (keys.length > 4000) keys.sort((a, b) => lib.epstate[a].at - lib.epstate[b].at).slice(0, keys.length - 4000).forEach((k) => delete lib.epstate[k]);
  persist('epstate', 2500);
  refreshEpRows();
}
function markPlayed(t, done) {
  lib.epstate = lib.epstate || {};
  lib.epstate[t.id] = { p: 0, d: Math.round(t.duration || 0), done, at: Date.now() };
  persist('epstate', 0); refreshEpRows();
  toast(done ? 'Marked as played' : 'Marked as unplayed');
}

function openEpisodeMenu(e, t) {
  e.preventDefault?.(); e.stopPropagation?.();
  const done = !!lib.epstate?.[t.id]?.done;
  showMenu(e, [
    { label: 'Play Next', icon: I.next, fn: () => { P.queue.splice(P.i + 1, 0, t); onQueueChange(); toast('Will play next'); } },
    { label: 'Play Last', icon: I.queue, fn: () => { P.queue.push(t); onQueueChange(); toast('Added to queue'); } },
    '-',
    { label: done ? 'Mark as Unplayed' : 'Mark as Played', icon: I.check, fn: () => markPlayed(t, !done) },
    { label: 'Episode Notes', icon: I.lyrics, fn: () => showNotes(t) },
    { label: 'Go to Show', icon: I.podcast, fn: () => { closeNp(); go(`#/podshow/${t.feed}`); } },
  ]);
}
const notesCache = new Map();
function getNotes(t) {
  if (!notesCache.has(t.id)) notesCache.set(t.id, api(`/pod/episode?f=${encodeURIComponent(t.feed)}&e=${encodeURIComponent(t.id)}`).catch(() => ({ notes: '' })));
  return notesCache.get(t.id);
}
async function showNotes(t) {
  const m = infoModal(t.title, '<div class="ep-notes muted">Loading…</div>');
  const n = await getNotes(t);
  const box = $('.ep-notes', m); if (box) { box.classList.remove('muted'); box.textContent = n.notes || 'No notes for this episode.'; }
}
async function renderNotes(t, box) {
  box.innerHTML = '<span class="ly-none">Loading episode notes…</span>';
  const n = await getNotes(t);
  if (P.queue[P.i]?.id !== t.id) return;
  box.innerHTML = `<div class="ep-notes-np"><div class="ep-date">${esc([epDate(n.pub), n.show].filter(Boolean).join(' · '))}</div><h3>${esc(t.title)}</h3><div class="ep-notes-text"></div></div>`;
  $('.ep-notes-text', box).textContent = n.notes || 'No notes for this episode.';
}

// ---------- import playlists (Spotify link, CSV export, or a pasted list) ----------
function parseCsv(text) {
  const rows = []; let row = [], field = '', q = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (q) { if (c === '"') { if (text[i + 1] === '"') { field += '"'; i++; } else q = false; } else field += c; }
    else if (c === '"') q = true;
    else if (c === ',') { row.push(field); field = ''; }
    else if (c === '\n' || c === '\r') { if (c === '\r' && text[i + 1] === '\n') i++; row.push(field); rows.push(row); row = []; field = ''; }
    else field += c;
  }
  if (field || row.length) { row.push(field); rows.push(row); }
  return rows.filter((r) => r.some((x) => x.trim()));
}
function tracksFromCsv(text) { return tracksFromRows(parseCsv(text.replace(/^\uFEFF/, ''))); }
function tracksFromTsv(text) { return tracksFromRows(text.replace(/^\uFEFF/, '').split(/\r\n|\n|\r/).filter((l) => l.trim()).map((l) => l.split('\t'))); }
function tracksFromRows(rows) {
  if (rows.length < 2) throw new Error('That file has no songs in it.');
  const h = rows[0].map((x) => x.toLowerCase().trim());
  // exact header names win over partial matches (Apple's export has both "Name" and "Track Number")
  const col = (names, skip = /uri|\bids?\b|url|number|count/) => { for (const n of names) { const i = h.indexOf(n); if (i >= 0) return i; } for (const n of names) { const i = h.findIndex((x) => x.includes(n) && !skip.test(x)); if (i >= 0) return i; } return -1; };
  const ti = col(['track name', 'song name', 'title', 'track', 'song', 'name']), ai = col(['artist name', 'artist']), al = col(['album name', 'album']), di = col(['duration', 'total time', 'time']), ii = col(['isrc'], /^$/);
  if (ti < 0) throw new Error('Couldn’t find a song title column in that file.');
  return rows.slice(1).map((r) => {
    const d = di >= 0 ? +r[di] || 0 : 0;
    return { title: (r[ti] || '').trim(), artist: ai >= 0 ? r[ai] || '' : '', album: al >= 0 ? r[al] || '' : '', duration: h[di]?.includes('ms') || d > 5000 ? Math.round(d / 1000) : d, isrc: ii >= 0 ? (r[ii] || '').trim() : '' };
  }).filter((t) => t.title);
}
// Apple Music / iTunes "Export Playlist… → XML" (a property list)
function tracksFromAppleXml(text) {
  const doc = new DOMParser().parseFromString(text, 'application/xml');
  const top = doc.querySelector('plist > dict');
  if (!top) throw new Error('That XML file isn’t an Apple Music playlist export.');
  const obj = (d) => { const o = {}; const k = [...(d?.children || [])]; for (let i = 0; i < k.length - 1; i++) if (k[i].tagName === 'key') o[k[i].textContent] = k[i + 1]; return o; };
  const val = (el) => (el ? el.textContent : '');
  const root = obj(top), byId = {};
  for (const [id, d] of Object.entries(obj(root.Tracks))) { const t = obj(d); byId[id] = { title: val(t.Name), artist: val(t.Artist), album: val(t.Album), duration: Math.round((+val(t['Total Time']) || 0) / 1000) }; }
  const pls = root.Playlists ? [...root.Playlists.children].map(obj) : [];
  const pl = pls.find((p) => !p.Master && !p['Distinguished Kind']) || pls[0];
  const ids = pl?.['Playlist Items'] ? [...pl['Playlist Items'].children].map((d) => val(obj(d)['Track ID'])) : Object.keys(byId);
  return { name: pl ? val(pl.Name) : '', tracks: ids.map((id) => byId[id]).filter((t) => t?.title) };
}
// Apple Music's text export is UTF-16; most other exports are UTF-8
async function readTextFile(file) {
  const b = new Uint8Array(await file.arrayBuffer());
  if (b[0] === 0xff && b[1] === 0xfe) return new TextDecoder('utf-16le').decode(b);
  if (b[0] === 0xfe && b[1] === 0xff) return new TextDecoder('utf-16be').decode(b);
  if (b.length > 3 && b[1] === 0 && b[3] === 0) return new TextDecoder('utf-16le').decode(b);
  return new TextDecoder('utf-8').decode(b);
}
function tracksFromText(text) {
  return text.split(/\r?\n/).map((l) => l.trim()).filter(Boolean).map((l) => {
    const m = /^(.+?)\s+[-–—]\s+(.+)$/.exec(l.replace(/^\d+[.)]\s*/, ''));
    return m ? { artist: m[1], title: m[2] } : { artist: '', title: l };
  });
}
function openImport() {
  const m = $('#modal');
  m.innerHTML = `<form class="box import-box"><h3>Import a Playlist</h3>
    <label class="field"><span>Spotify or Apple Music link (public playlists and albums)</span><input name="url" type="url" inputmode="url" placeholder="Paste a playlist or album link" autocomplete="off"></label>
    <div class="or"><span>or</span></div>
    <label class="file-pick">${I.album}<span id="imp-file-name">Choose an exported playlist file…</span><input type="file" name="file" accept=".csv,.txt,.xml,.tsv,text/csv,text/plain,text/xml,application/xml" hidden></label>
    <p class="hint"><b>Spotify:</b> export a CSV with <a href="https://exportify.app" target="_blank" rel="noopener noreferrer">exportify.app</a>. <b>Apple Music:</b> in the Music app (Mac) or iTunes (Windows), select the playlist, then File → Library → Export Playlist… Both work for private and very long playlists.</p>
    <div class="or"><span>or</span></div>
    <label class="field"><span>Paste songs, one per line</span><textarea name="list" rows="4" placeholder="Daft Punk - Get Lucky&#10;Phoenix - 1901"></textarea></label>
    <label class="field"><span>Playlist name</span><input name="name" placeholder="Imported Playlist" maxlength="100"></label>
    <div class="form-err" hidden></div>
    <div class="row"><button type="button" class="btn-ghost" data-close>Cancel</button><button class="btn-white">Import</button></div></form>`;
  m.classList.remove('hidden');
  const form = $('form', m), err = $('.form-err', m);
  $('[data-close]', m).onclick = () => m.classList.add('hidden');
  form.file.onchange = () => { $('#imp-file-name').textContent = form.file.files[0]?.name || 'Choose an exported playlist file…'; if ((!form.name.value || form.name.value === form.dataset.auto) && form.file.files[0]) form.name.value = form.dataset.auto = form.file.files[0].name.replace(/\.(csv|txt|tsv|xml)$/i, '').replace(/[_-]+/g, ' '); };
  form.onsubmit = async (e) => {
    e.preventDefault(); err.hidden = true;
    const btn = $('.btn-white', form); btn.disabled = true; btn.textContent = 'Reading…';
    try {
      let name = form.name.value.trim(), tracks = [], note = '';
      if (form.url.value.trim()) {
        const d = await send('POST', '/import/link', { url: form.url.value.trim() });
        tracks = d.tracks; name ||= d.name;
        if (d.truncated) note = `${d.source || 'The service'} only shared the first ${d.tracks.length} of ${d.total} songs from the link. Export the playlist to a file to get them all.`;
      } else if (form.file.files[0]) {
        const text = await readTextFile(form.file.files[0]);
        const first = text.replace(/^\uFEFF/, '').split(/\r\n|\n|\r/)[0] || '';
        if (/<plist|<!DOCTYPE plist/i.test(text.slice(0, 400))) { const x = tracksFromAppleXml(text); tracks = x.tracks; if (x.name && (!form.name.value.trim() || form.name.value === form.dataset.auto)) name = x.name; }
        else if (first.includes('\t')) tracks = tracksFromTsv(text);
        else if (first.includes(',')) tracks = tracksFromCsv(text);
        else tracks = tracksFromText(text);
      } else if (form.list.value.trim()) tracks = tracksFromText(form.list.value);
      else throw new Error('Paste a Spotify link, choose a CSV file, or paste a list of songs.');
      if (!tracks.length) throw new Error('No songs found.');
      runImport(name || 'Imported Playlist', tracks.slice(0, 5000), note);
    } catch (ex) { err.textContent = ex.message; err.hidden = false; btn.disabled = false; btn.textContent = 'Import'; }
  };
}
async function runImport(name, tracks, note = '') {
  const m = $('#modal'); let cancelled = false;
  m.innerHTML = `<div class="box import-box"><h3>Importing “${esc(name)}”</h3>
    <p class="muted" id="imp-status">Finding songs on YouTube Music… 0 of ${tracks.length}</p>
    <div class="imp-bar"><i id="imp-fill"></i></div><p class="hint" id="imp-now"></p>
    <div class="row"><button class="btn-ghost" id="imp-cancel">Stop</button></div></div>`;
  m.classList.remove('hidden'); m.onclick = null;
  $('#imp-cancel').onclick = () => { cancelled = true; $('#imp-cancel').textContent = 'Stopping…'; };
  const found = [], missing = [], seen = new Set(); let dupes = 0;
  for (let i = 0; i < tracks.length && !cancelled; i += 20) {
    const batch = tracks.slice(i, i + 20);
    $('#imp-now').textContent = `${batch[0].artist ? batch[0].artist + ' – ' : ''}${batch[0].title}`;
    let results = [];
    try { ({ results } = await send('POST', '/import/match', { tracks: batch })); } catch { results = []; }
    batch.forEach((t, j) => { const r = results[j]; if (r?.track && !seen.has(r.track.id)) { seen.add(r.track.id); found.push(slim(r.track)); } else if (r?.track) dupes++; else missing.push(t); });
    const done = Math.min(tracks.length, i + batch.length);
    $('#imp-status').textContent = `Finding songs on YouTube Music… ${done} of ${tracks.length}`;
    $('#imp-fill').style.width = `${(done / tracks.length) * 100}%`;
  }
  if (!found.length) { infoModal('Nothing imported', `<p class="muted">None of the songs could be found on YouTube Music.</p>`); return; }
  const p = newPlaylist(name, found);
  const box = infoModal('Import complete', `<p>Added <b>${found.length}</b> of ${tracks.length} songs to “${esc(name)}”.${dupes ? ` ${dupes} duplicate${dupes === 1 ? ' was' : 's were'} skipped.` : ''}${cancelled ? ' (Stopped early.)' : ''}</p>
    ${note ? `<p class="muted">${esc(note)}</p>` : ''}
    ${missing.length ? `<details class="imp-missing"><summary>${missing.length} song${missing.length === 1 ? '' : 's'} not found</summary><ul>${missing.slice(0, 300).map((t) => `<li>${esc(t.artist ? `${t.artist} – ${t.title}` : t.title)}</li>`).join('')}</ul></details>` : ''}
    <button class="pill-btn" id="imp-open" style="margin-top:12px">${I.play}<span>Open Playlist</span></button>`);
  $('#imp-open', box).onclick = () => { box.classList.add('hidden'); go(`#/local/${p.id}`); };
}

// ---------- event delegation ----------
let suppressClick = false;
document.addEventListener('click', (e) => {
  if (suppressClick) { suppressClick = false; e.preventDefault(); e.stopPropagation(); return; }
  const actEl = e.target.closest('[data-act]');
  const row = e.target.closest('.row[data-list]');
  if (e.target.closest('a[href]') && !actEl) { if (e.target.closest('#np')) closeNp(); return; }
  if (!actEl && !row) return;
  const act = actEl?.dataset.act;
  const obj = actEl?.dataset.k ? REG.get(actEl.dataset.k) : null;
  if (row && (!act || act === 'more')) {
    const { tracks, ctx } = REG.get(row.dataset.list);
    const idx = +row.dataset.idx; const t = tracks[idx];
    if (act === 'more') return openTrackMenu(e, t, row);
    if (row.dataset.queue) return jumpTo(P.i + 1 + idx);
    if (P.queue[P.i]?.id === t.id) return togglePlay();
    if (t.kind === 'episode') return playList([t], 0, ctx);
    return playList(tracks, idx, ctx);
  }
  e.preventDefault();
  if (act === 'open') return openItem(obj);
  if (act === 'play') { e.stopPropagation(); return isCtxActive(obj.id) ? togglePlay() : playItem(obj); }
  if (act === 'playctx') return isCtxActive(obj.id) ? togglePlay() : playList(obj.tracks, 0, obj);
  if (act === 'shufflectx') { setShuffle(true); return playList(obj.tracks, Math.floor(Math.random() * obj.tracks.length), obj); }
  if (act === 'save') { toggleSave(obj); return render(); }
  if (act === 'radio') return playRadio(obj);
  if (act === 'ctxmore') return openCtxMenu(e, obj);
  if (act === 'back') return history.length > 1 ? history.back() : go('#/home');
  if (act === 'account') return openAccountMenu(e);
  if (act === 'newplaylist') return newPlaylistPrompt();
  if (act === 'import') return openImport();
  if (act === 'podsub') { toggleSubscribe(obj.show); return render(); }
  if (act === 'podplay') return obj.ep && playList([obj.ep], 0, obj);
  if (act === 'podrefresh') return location.replace(`#/podshow/${encodeURIComponent(obj.id)}?fresh=${Date.now()}`);
  if (act === 'clearpod') { const f = $('#pod-search'); f.value = ''; f.closest('.search-field').classList.remove('has-text'); return go('#/podcasts'); }
  if (act === 'clearsearch') { const f = $('#search-field'); f.value = ''; f.dispatchEvent(new Event('input')); f.focus(); }
});

// long-press (touch) and right-click open the context menu
let lpTimer = null, lpStart = null;
const menuTarget = (t) => t.closest('.row[data-list], .card[data-k], .result[data-k], .sb-item[data-k]');
function openMenuFor(el, e) {
  if (el.matches('.row')) { const { tracks } = REG.get(el.dataset.list); return openTrackMenu(e, tracks[+el.dataset.idx], el); }
  const o = REG.get(el.dataset.k); if (!o) return;
  return o.kind === 'song' ? openTrackMenu(e, o, null) : openCtxMenu(e, o);
}
document.addEventListener('pointerdown', (e) => {
  if (e.pointerType === 'mouse') return;
  const el = menuTarget(e.target); if (!el) return;
  lpStart = { x: e.clientX, y: e.clientY };
  clearTimeout(lpTimer);
  lpTimer = setTimeout(() => {
    suppressClick = true; setTimeout(() => (suppressClick = false), 700);
    navigator.vibrate?.(8);
    openMenuFor(el, { clientX: lpStart.x, clientY: lpStart.y, preventDefault() {}, stopPropagation() {} });
  }, 480);
}, { passive: true });
document.addEventListener('pointermove', (e) => { if (lpStart && Math.hypot(e.clientX - lpStart.x, e.clientY - lpStart.y) > 10) clearTimeout(lpTimer); }, { passive: true });
for (const ev of ['pointerup', 'pointercancel', 'scroll']) document.addEventListener(ev, () => clearTimeout(lpTimer), { passive: true, capture: true });
document.addEventListener('contextmenu', (e) => { const el = menuTarget(e.target); if (el) { e.preventDefault(); openMenuFor(el, e); } });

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
    if (it.sub) return `<div class="sub-wrap"><button type="button">${it.icon || ''}<span>${esc(it.label)}</span></button><div class="submenu">${it.sub.map((s, j) => `<button data-sub="${j}">${esc(s.label)}</button>`).join('')}</div></div>`;
    return `<button>${it.icon || ''}<span>${esc(it.label)}</span></button>`;
  }).join('');
  ctxEl.classList.remove('hidden');
  const btns = [...ctxEl.children];
  items.forEach((it, i) => {
    if (it === '-') return;
    const el = btns[i];
    if (it.sub) { el.firstElementChild.onclick = () => el.classList.toggle('open'); $$('[data-sub]', el).forEach((b) => (b.onclick = () => { closeCtx(); it.sub[+b.dataset.sub].fn(); })); }
    else el.onclick = () => { closeCtx(); it.fn(); };
  });
  const r = { width: ctxEl.offsetWidth, height: ctxEl.offsetHeight }; // offset size ignores the pop-in animation's scale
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
  return [{ label: 'New Playlist…', fn: () => promptName('Create playlist', '', (n) => newPlaylist(n, getTracks()) && toast(`Added to ${n || 'new playlist'}`)) },
    ...lib.playlists.map((p) => ({ label: p.name, fn: () => addToPlaylist(p.id, getTracks()) }))];
}
function openTrackMenu(e, t, row) {
  if (t.kind === 'episode') return openEpisodeMenu(e, t, row);
  e.preventDefault?.(); e.stopPropagation?.();
  const items = [
    { label: 'Play Last', icon: I.queue, fn: () => { P.queue.push(t); onQueueChange(); toast('Added to queue'); } },
    { label: 'Play Next', icon: I.next, fn: () => { P.queue.splice(P.i + 1, 0, t); onQueueChange(); toast('Will play next'); } },
    { label: 'Create Station', icon: I.radio, fn: () => playRadio(t) },
    '-',
    { label: 'Add to a Playlist…', icon: I.playlists, sub: playlistSub(() => [t]) },
  ];
  if (row?.dataset.local) items.push({ label: 'Remove from this playlist', icon: I.trash, fn: () => { const p = lib.playlists.find((x) => x.id === row.dataset.local); p.tracks = p.tracks.filter((x) => x.id !== t.id); persist('playlists'); render(); } });
  if (row?.dataset.queue) items.push({ label: 'Remove from Queue', icon: I.trash, fn: () => { P.queue.splice(P.i + 1 + +row.dataset.idx, 1); onQueueChange(); } });
  items.push({ label: isLiked(t.id) ? 'Remove from Favorites' : 'Favorite', icon: isLiked(t.id) ? I.starOn : I.star, fn: () => toggleLike(t) });
  items.push('-');
  const ar = (t.artists || []).find((a) => a.id);
  if (ar) items.push({ label: 'Go to Artist', icon: I.user, fn: () => go(`#/artist/${ar.id}`) });
  if (t.album?.id) items.push({ label: 'Go to Album', icon: I.disc, fn: () => go(`#/album/${t.album.id}`) });
  items.push({ label: 'Copy Link', icon: I.link, fn: () => copy(`https://music.youtube.com/watch?v=${t.id}`) });
  showMenu(e, items);
}
function openCtxMenu(e, o) {
  e.preventDefault?.(); e.stopPropagation?.();
  const getT = async () => (o.tracks?.length ? o.tracks : (await loadCollection(o.kind, o.id)).tracks || []);
  const items = [];
  if (o.kind !== 'artist') {
    items.push({ label: 'Add to queue', icon: I.queue, fn: async () => { P.queue.push(...(await getT())); onQueueChange(); toast('Added to queue'); } });
    items.push({ label: 'Add to playlist', icon: I.plus, sub: [{ label: 'New Playlist…', fn: async () => { const ts = await getT(); promptName('Create playlist', o.title, (n) => { newPlaylist(n, ts); toast('Playlist created'); }); } }, ...lib.playlists.filter((p) => p.id !== o.id).map((p) => ({ label: p.name, fn: async () => addToPlaylist(p.id, await getT()) }))] });
  }
  if (o.kind === 'local') {
    items.push('-', { label: 'Rename', icon: I.edit, fn: () => { const p = lib.playlists.find((x) => x.id === o.id); promptName('Rename playlist', p.name, (n) => { p.name = n || p.name; persist('playlists'); render(); }); } });
    items.push({ label: 'Delete', icon: I.trash, fn: () => { if (!confirm('Delete this playlist?')) return; lib.playlists = lib.playlists.filter((x) => x.id !== o.id); persist('playlists'); if (route().id === o.id) go('#/home'); else render(); } });
  } else if (o.kind !== 'liked') {
    items.push('-', { label: isSaved(o.id) ? 'Remove from Your Library' : (o.kind === 'artist' ? 'Follow' : 'Add to Your Library'), icon: isSaved(o.id) ? I.trash : I.plus, fn: () => { toggleSave(o); render(); } });
    const yt = o.kind === 'artist' ? `channel/${o.id}` : o.kind === 'album' ? `browse/${o.id}` : `playlist?list=${o.id.replace(/^VL/, '')}`;
    const link = `https://music.youtube.com/${yt}`;
    items.push({ label: 'Copy link', icon: I.link, fn: () => copy(link) });
  }
  if (items.length) showMenu(e, items);
}
async function copy(s) { try { await navigator.clipboard.writeText(s); toast('Link copied to clipboard'); } catch { prompt('Copy this link', s); } }

function promptName(title, initial, cb) {
  const m = $('#modal');
  m.innerHTML = `<form class="box"><h3>${esc(title)}</h3><input id="pn" maxlength="100" placeholder="Playlist Name" value="${esc(initial)}"><div class="row"><button type="button" class="btn-ghost" id="pn-cancel">Cancel</button><button class="btn-white">Done</button></div></form>`;
  m.classList.remove('hidden');
  const inp = $('#pn'); inp.focus(); inp.select();
  const close = () => m.classList.add('hidden');
  $('#pn-cancel').onclick = close;
  m.onclick = (e) => { if (e.target === m) close(); };
  $('form', m).onsubmit = (e) => { e.preventDefault(); close(); cb(inp.value.trim()); };
}

// ---------- search field ----------
let sTimer, gTimer, sSel = -1;
function hideSuggest() { const b = $('#suggest'); if (b) b.classList.add('hidden'); sSel = -1; }
function bindSearchField() {
  const inp = $('#search-field'), box = $('#suggest'), wrap = inp.closest('.search-field');
  inp.addEventListener('input', () => {
    const q = inp.value.trim();
    wrap.classList.toggle('has-text', !!inp.value);
    clearTimeout(sTimer); clearTimeout(gTimer);
    if (!q) { hideSuggest(); location.replace('#/search'); return; }
    sTimer = setTimeout(async () => {
      try {
        const { suggestions } = await api(`/suggest?q=${encodeURIComponent(q)}`);
        if (inp.value.trim() !== q || !suggestions.length || document.activeElement !== inp) return hideSuggest();
        box.innerHTML = suggestions.map((s) => `<button data-s="${esc(s)}">${I.search}<span>${esc(s)}</span></button>`).join('');
        box.classList.remove('hidden'); sSel = -1;
      } catch {}
    }, 160);
    gTimer = setTimeout(() => { const t = route().params.get('type') || 'all'; location.replace(`#/search?q=${encodeURIComponent(q)}&type=${t}`); }, 600);
  });
  inp.addEventListener('keydown', (e) => {
    const opts = $$('button', box);
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      if (box.classList.contains('hidden') || !opts.length) return;
      e.preventDefault(); sSel = (sSel + (e.key === 'ArrowDown' ? 1 : -1) + opts.length) % opts.length;
      opts.forEach((o, i) => o.classList.toggle('sel', i === sSel)); inp.value = opts[sSel].dataset.s;
    } else if (e.key === 'Enter') {
      e.preventDefault(); clearTimeout(gTimer); clearTimeout(sTimer); hideSuggest(); inp.blur();
      const q = inp.value.trim(); if (q) go(`#/search?q=${encodeURIComponent(q)}&type=all`);
    } else if (e.key === 'Escape') hideSuggest();
  });
  inp.addEventListener('blur', () => setTimeout(hideSuggest, 150));
  box.addEventListener('mousedown', (e) => { const b = e.target.closest('button'); if (!b) return; e.preventDefault(); inp.value = b.dataset.s; clearTimeout(gTimer); hideSuggest(); inp.blur(); go(`#/search?q=${encodeURIComponent(b.dataset.s)}&type=all`); });
}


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
  $$('[data-ctl=play]').forEach((b) => { b.innerHTML = v ? I.pause : I.play; b.title = v ? 'Pause' : 'Play'; });
  document.body.classList.toggle('paused', !v);
  if (!v) document.body.classList.remove('buffering');
  if ('mediaSession' in navigator) navigator.mediaSession.playbackState = v ? 'playing' : 'paused';
  markPlaying();
}
function load(id, autoplay = true, start = 0) {
  P.srcId = id; P.startAt = start;
  const cur = P.queue[P.i];
  const isEp = cur?.kind === 'episode' && cur.id === id;
  P.epNow = isEp ? cur : null;
  audio.src = isEp ? `/api/pod/stream?f=${encodeURIComponent(cur.feed)}&e=${encodeURIComponent(cur.id)}` : `/api/stream/${encodeURIComponent(id)}?codec=${CODEC}${P.retries ? '&fresh=1' : ''}`;
  audio.defaultPlaybackRate = audio.playbackRate = isEp ? P.speed : 1;
  if (autoplay) { document.body.classList.add('buffering'); audio.play().catch((e) => { if (e.name === 'NotAllowedError') setPlaying(false); }); }
  else audio.load();
}
audio.addEventListener('loadedmetadata', () => { if (P.startAt) { try { audio.currentTime = P.startAt; } catch {} P.startAt = 0; } tick(); });
audio.addEventListener('play', () => setPlaying(true));
audio.addEventListener('playing', () => { setPlaying(true); document.body.classList.remove('buffering'); P.retries = 0; P.failStreak = 0; });
audio.addEventListener('pause', () => setPlaying(false));
audio.addEventListener('waiting', () => document.body.classList.add('buffering'));
audio.addEventListener('canplay', () => document.body.classList.remove('buffering'));
audio.addEventListener('ended', () => { if (P.epNow) saveEpProgress(true); next(true); });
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
  if (P.epNow && P.epNow.id !== t.id) saveEpProgress();
  if (t.kind === 'episode' && !start) start = resumeAt(t);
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
  // end of queue → keep the music going with similar songs (Autoplay)
  if (P.autoplay === false) { if (!auto) toast('End of queue'); setPlaying(false); return; }
  if (P.queue[P.i]?.kind === 'episode') { setPlaying(false); return; }
  const added = await extendWithRadio(P.queue[P.i].id);
  if (added) { P.i++; playCurrent(); } else if (!auto) toast('End of queue');
}
function prev() {
  if (!P.queue.length) return;
  if (audio.currentTime > 3 || P.i === 0) { audio.currentTime = 0; return; }
  P.i--; playCurrent();
}
function setShuffle(on) {
  P.shuffle = on; updateModes();
  const cur = P.queue[P.i]; if (!cur) return;
  if (on) { P.orig = P.queue.slice(); const rest = P.queue.filter((_, j) => j !== P.i); P.queue = [cur, ...shuffled(rest)]; P.i = 0; }
  else if (P.orig) { P.queue = P.orig.slice(); P.i = Math.max(0, P.queue.findIndex((t) => t.id === cur.id)); }
  onQueueChange();
}
function cycleRepeat() {
  P.repeat = { off: 'all', all: 'one', one: 'off' }[P.repeat];
  updateModes();
}
async function onAudioError() {
  const t = P.queue[P.i];
  if (!t || !audio.getAttribute('src')) return;
  // 1) stream URLs expire or get refused: retry once, asking the server to re-resolve
  if (P.retries < 1) { P.retries++; return load(P.srcId, true, audio.currentTime || 0); }
  // 2) try another upload of the same song (e.g. the official video instead of the topic track)
  try {
    if (t.kind === 'episode') throw new Error('no alternates for episodes');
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
  saveSession();
  if (npMode === 'queue') renderQueue();
}

// ---------- Now Playing (mini player + full-screen sheet) ----------
const np = $('#np');
let npMode = 'art';
function openNp(mode = 'art') {
  if (!P.queue[P.i]) { toast('Nothing is playing'); return; }
  setNpMode(mode);
  np.classList.add('open'); np.setAttribute('aria-hidden', 'false'); document.body.classList.add('np-open');
  closeCtx();
}
function closeNp() {
  np.classList.remove('open'); np.setAttribute('aria-hidden', 'true'); document.body.classList.remove('np-open');
  np.style.transform = '';
}
function setNpMode(m) {
  npMode = m; np.dataset.mode = m;
  $$('[data-npmode]').forEach((b) => b.classList.toggle('on', b.dataset.npmode === m));
  if (m === 'lyrics') renderLyrics();
  if (m === 'queue') renderQueue();
  startLyrics();
}
$$('[data-npmode]').forEach((b) => (b.onclick = () => setNpMode(npMode === b.dataset.npmode ? 'art' : b.dataset.npmode)));
$('#np-close').onclick = closeNp;
$('#np-close').innerHTML = O('<path d="M6 9l6 6 6-6"/>', 2.6);
$('#mini').addEventListener('click', (e) => { if (!e.target.closest('button')) openNp(); });
document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && np.classList.contains('open')) closeNp(); });

// swipe down to dismiss
(() => {
  let y0 = null, dy = 0;
  np.addEventListener('pointerdown', (e) => {
    if (!e.target.closest('.np-drag') || e.target.closest('button')) return;
    y0 = e.clientY; dy = 0; np.classList.add('dragging'); np.setPointerCapture(e.pointerId);
  });
  np.addEventListener('pointermove', (e) => { if (y0 === null) return; dy = Math.max(0, e.clientY - y0); np.style.transform = `translateY(${dy}px)`; });
  const end = () => {
    if (y0 === null) return;
    np.classList.remove('dragging'); y0 = null;
    if (dy > 120) closeNp(); else np.style.transform = '';
  };
  np.addEventListener('pointerup', end); np.addEventListener('pointercancel', end);
})();

function updateNowPlaying() {
  const t = P.queue[P.i];
  document.body.classList.toggle('no-track', !t);
  if (!t) return;
  const ep = t.kind === 'episode';
  document.body.classList.toggle('episode', ep);
  $$('[data-ctl=prev]').forEach((b) => { b.innerHTML = ep ? I.back15 : I.backward; b.title = ep ? 'Back 15 seconds' : 'Previous'; });
  $$('[data-ctl=next]').forEach((b) => { b.innerHTML = ep ? I.fwd30 : I.forward; b.title = ep ? 'Forward 30 seconds' : 'Next'; });
  $$('[data-ctl=speed]').forEach((b) => (b.textContent = `${P.speed}×`));
  $$('[data-npmode=lyrics], [data-ctl=lyrics]').forEach((b) => (b.title = ep ? 'Episode Notes' : 'Lyrics'));
  const who = names(t.artists);
  $('#mini-art').src = t.thumb || ''; $('#mini-title').textContent = t.title; $('#mini-artist').textContent = who;
  $('#np-art').src = t.thumb || ''; $('#np-thumb').src = t.thumb || '';
  const bg = t.thumb ? `url("${t.thumb.replace(/"/g, '%22')}")` : 'none';
  $('#np-bg').style.backgroundImage = bg; $('#np-bg2').style.backgroundImage = bg;
  $('#np-title').textContent = t.title; $('#np-ctitle').textContent = t.title;
  $('#np-artist').innerHTML = artistLinks(t.artists); $('#np-cartist').textContent = who;
  document.title = `${t.title} · ${who}`;
  tintFrom(t.thumb, t.title).then((c) => document.documentElement.style.setProperty('--ambient', c));
  refreshLikes(); markPlaying();
  if ('mediaSession' in navigator) {
    navigator.mediaSession.metadata = new MediaMetadata({ title: t.title, artist: who, album: t.album?.name || '', artwork: t.thumb ? [{ src: t.thumb, sizes: '544x544', type: 'image/jpeg' }] : [] });
  }
  if (npMode === 'lyrics') renderLyrics();
  if (npMode === 'queue') renderQueue();
}

// ---------- lyrics: Apple-style follow-along when time-synced lyrics exist ----------
const LY = { id: null, lines: null, els: [], idx: -2, userUntil: 0, loop: false };
async function renderLyrics() {
  const t = P.queue[P.i]; const box = $('#np-lyrics');
  if (!t || box.dataset.id === t.id) { startLyrics(); return; }
  box.dataset.id = t.id; LY.id = t.id; LY.lines = null; LY.els = []; LY.idx = -2;
  box.classList.remove('synced'); box.innerHTML = '<span class="ly-none">Loading lyrics…</span>'; box.scrollTop = 0;
  if (t.kind === 'episode') return renderNotes(t, box);
  const l = await getLyrics(t);
  if (P.queue[P.i]?.id !== t.id) return;
  const src = l.source ? `<small class="ly-src">${esc(l.source)}</small>` : '';
  if (l.synced?.length) {
    // instrumental breaks become "•••": empty LRC lines, a long intro, or long gaps between lines
    const lines = [];
    if (l.synced[0].t > 6) lines.push({ t: 0.5, gap: true });
    l.synced.forEach((ln, i) => {
      const nextT = l.synced[i + 1]?.t ?? Infinity;
      if (!ln.text) { if (nextT - ln.t > 4) lines.push({ t: ln.t, gap: true }); return; }
      lines.push({ t: ln.t, text: ln.text });
      const est = ln.t + Math.min(8, 1.2 + ln.text.split(/\s+/).length * 0.45); // rough time the line takes to sing
      if (nextT !== Infinity && nextT - est > 9) lines.push({ t: est, gap: true });
    });
    LY.lines = lines;
    box.classList.add('synced');
    box.innerHTML = `<div class="ly-pad"></div>${lines.map((ln, i) => ln.gap
      ? `<div class="ly-l ly-dots" data-i="${i}"><i></i><i></i><i></i></div>`
      : `<div class="ly-l" data-i="${i}"><span>${esc(ln.text)}</span></div>`).join('')}${src}<div class="ly-pad end"></div>`;
    LY.els = $$('.ly-l', box);
    startLyrics();
  } else if (l.instrumental) {
    box.innerHTML = '<span class="ly-none">This song is instrumental.</span>';
  } else {
    box.innerHTML = l.text
      ? l.text.split('\n').map((line) => (line.trim() ? `<span class="ly-line">${esc(line)}</span>` : '<span class="ly-gap"></span>')).join('') + src
      : '<span class="ly-none">Lyrics aren’t available for this song.</span>';
  }
}
function lyricsActive() { return np.classList.contains('open') && npMode === 'lyrics' && LY.lines && LY.id === P.queue[P.i]?.id; }
function startLyrics() { if (!LY.loop && lyricsActive()) { LY.loop = true; LY.idx = -2; requestAnimationFrame(lyricsFrame); } }
function lyricsFrame() {
  if (!lyricsActive()) { LY.loop = false; return; }
  const box = $('#np-lyrics'), lines = LY.lines;
  const now = (audio.currentTime || 0) + 0.12; // tiny lead, like Apple, so lines light up as they start
  let i = -1, lo = 0, hi = lines.length - 1;
  while (lo <= hi) { const m = (lo + hi) >> 1; if (lines[m].t <= now) { i = m; lo = m + 1; } else hi = m - 1; }
  // a gap marker only shows while the gap lasts
  const nextT = lines[i + 1]?.t ?? (dur() || now + 5);
  if (i !== LY.idx) {
    LY.idx = i;
    LY.els.forEach((el, j) => {
      el.classList.toggle('on', j === i); el.classList.toggle('past', j < i);
      el.style.setProperty('--d', Math.min(Math.abs(j - Math.max(i, 0)), 6));
    });
    if (Date.now() > LY.userUntil) {
      const el = LY.els[Math.max(i, 0)];
      if (el) box.scrollTo({ top: el.offsetTop - box.clientHeight * 0.32, behavior: i < 0 ? 'auto' : 'smooth' });
    }
  }
  if (i >= 0) {
    const t0 = lines[i].t, span = Math.max(0.6, Math.min(nextT - t0, lines[i].gap ? 60 : 12));
    LY.els[i].style.setProperty('--p', Math.min(1, Math.max(0, (now - t0) / span)).toFixed(3));
  }
  requestAnimationFrame(lyricsFrame);
}
// tap a line to jump there; scrolling by hand pauses auto-follow for a moment and un-blurs everything
$('#np-lyrics').addEventListener('click', (e) => {
  const el = e.target.closest('.ly-l'); if (!el || !LY.lines) return;
  audio.currentTime = Math.max(0, LY.lines[+el.dataset.i].t - 0.05);
  LY.userUntil = 0; LY.idx = -2;
  if (audio.paused) audio.play().catch(() => {});
});
for (const ev of ['wheel', 'touchmove', 'keydown']) $('#np-lyrics').addEventListener(ev, () => {
  LY.userUntil = Date.now() + 3500; const b = $('#np-lyrics'); b.classList.add('browsing');
  clearTimeout(LY.bt); LY.bt = setTimeout(() => { b.classList.remove('browsing'); LY.idx = -2; }, 3500);
}, { passive: true });
audio.addEventListener('play', () => startLyrics());
audio.addEventListener('seeked', () => { LY.idx = -2; LY.userUntil = 0; startLyrics(); });

function renderQueue() {
  const up = P.queue.slice(P.i + 1);
  $('#np-queue').innerHTML = `<div class="q-head"><div><div class="q-title">Playing Next</div>${P.ctx?.title ? `<div class="q-sub">From ${esc(P.ctx.title)}</div>` : ''}</div>
    <div class="q-modes"><button class="q-mode" data-ctl="shuffle" title="Shuffle">${I.shuffle}</button><button class="q-mode" data-ctl="repeat" title="Repeat">${I.repeat}<span class="one"></span></button><button class="q-mode" data-ctl="autoplay" title="Autoplay">${I.infinity}</button></div></div>
    ${up.length ? rows(up.slice(0, 200), { ctx: { kind: 'queue', id: 'queue' }, queueMode: true, offset: 1 }) : `<div class="q-empty">${P.autoplay !== false ? 'Autoplay will keep the music going with similar songs.' : 'Nothing else is queued.'}</div>`}`;
  updateModes(); markPlaying();
}

function updateModes() {
  $$('[data-ctl=shuffle]').forEach((b) => b.classList.toggle('on', P.shuffle));
  $$('[data-ctl=repeat]').forEach((b) => {
    b.classList.toggle('on', P.repeat !== 'off');
    const one = $('.one', b); if (one) one.textContent = P.repeat === 'one' ? '1' : '';
    b.title = { off: 'Repeat', all: 'Repeat One', one: 'Repeat Off' }[P.repeat];
  });
  $$('[data-ctl=autoplay]').forEach((b) => b.classList.toggle('on', P.autoplay !== false));
}

function refreshLikes() {
  const t = P.queue[P.i];
  $$('[data-ctl=like]').forEach((b) => { const on = !!t && isLiked(t.id); b.innerHTML = on ? I.starOn : I.star; b.classList.toggle('on', on); b.title = on ? 'Remove from Favorites' : 'Favorite'; });
  $$('.row[data-id]').forEach((r) => { const f = $('.row-fav', r); if (f) f.innerHTML = isLiked(r.dataset.id) ? I.starOn : ''; });
}

const isCtxActive = (id) => !!P.ctx && P.ctx.id === id && P.queue.length > 0;
function markPlaying() {
  const cur = P.queue[P.i]?.id;
  $$('.row[data-id]').forEach((r) => r.classList.toggle('playing', r.dataset.id === cur && !r.dataset.queue));
  $$('[data-ctx]').forEach((el) => {
    const on = isCtxActive(el.dataset.ctx) && P.playing;
    el.classList.toggle('playing', on);
    const btn = el.matches('[data-act=play],[data-act=playctx]') ? el : $('[data-act=play]', el);
    const svg = btn?.querySelector('svg');
    if (svg && svg.dataset.on !== String(on)) svg.outerHTML = (on ? I.pause : I.play).replace('<svg', `<svg data-on="${on}"`);
  });
  $$('.sb-item').forEach((a) => a.classList.toggle('now', isCtxActive(a.dataset.ctxid)));
}

// ---------- transport controls (any element with data-ctl) ----------
document.addEventListener('click', (e) => {
  const b = e.target.closest('[data-ctl]'); if (!b) return;
  e.stopPropagation(); e.preventDefault();
  const t = P.queue[P.i];
  switch (b.dataset.ctl) {
    case 'play': return togglePlay();
    case 'next': if (P.epNow) { audio.currentTime = Math.min(dur(), audio.currentTime + 30); return; } return next(false);
    case 'prev': if (P.epNow) { audio.currentTime = Math.max(0, audio.currentTime - 15); return; } return prev();
    case 'speed': { const sp = [1, 1.25, 1.5, 1.75, 2, 0.75]; P.speed = sp[(sp.indexOf(P.speed) + 1) % sp.length]; store.save('speed', P.speed); if (P.epNow) audio.playbackRate = P.speed; $$('[data-ctl=speed]').forEach((x) => (x.textContent = `${P.speed}×`)); return; }
    case 'shuffle': return setShuffle(!P.shuffle);
    case 'repeat': return cycleRepeat();
    case 'autoplay': P.autoplay = P.autoplay === false; store.save('autoplay', P.autoplay); updateModes(); if (npMode === 'queue') renderQueue(); return toast(P.autoplay ? 'Autoplay is on' : 'Autoplay is off');
    case 'like': return t && toggleLike(t);
    case 'more': return t && openTrackMenu(e, t, null);
    case 'lyrics': return openNp('lyrics');
    case 'queue': return openNp('queue');
  }
}, true);
P.autoplay = store.load('autoplay', true);
P.speed = store.load('speed', 1);
for (const [sel, icon] of [['[data-ctl=prev]', I.backward], ['[data-ctl=next]', I.forward], ['[data-ctl=play]', I.play], ['[data-ctl=lyrics]', I.lyrics], ['[data-ctl=queue]', I.list], ['[data-ctl=more]', I.more], ['[data-npmode=lyrics]', I.lyrics], ['[data-npmode=queue]', I.list]]) $$(sel).forEach((b) => (b.innerHTML = icon));

// sliders (seek + volume)
function bindSlider(bar, fill, { onMove, onEnd }) {
  const ratio = (e) => { const r = bar.getBoundingClientRect(); return Math.min(1, Math.max(0, (e.clientX - r.left) / r.width)); };
  const show = (x) => { fill.style.width = x * 100 + '%'; };
  bar.addEventListener('pointerdown', (e) => {
    e.stopPropagation();
    bar.setPointerCapture(e.pointerId); bar.classList.add('drag');
    const x = ratio(e); show(x); onMove?.(x);
    const mv = (ev) => { const y = ratio(ev); show(y); onMove?.(y); };
    const up = (ev) => { bar.classList.remove('drag'); bar.removeEventListener('pointermove', mv); bar.removeEventListener('pointerup', up); bar.removeEventListener('pointercancel', up); onEnd(ratio(ev)); };
    bar.addEventListener('pointermove', mv); bar.addEventListener('pointerup', up); bar.addEventListener('pointercancel', up);
  });
  return show;
}
const showSeek = bindSlider($('#seek'), $('#seek-fill'), {
  onMove: (x) => { P.dragging = true; const d = dur(); $('#t-cur').textContent = fmt(x * d); $('#t-left').textContent = '-' + fmt(d - x * d); },
  onEnd: (x) => { P.dragging = false; const d = dur(); if (d && audio.getAttribute('src')) { audio.currentTime = x * d; tick(); } },
});
const showVol = bindSlider($('#vol'), $('#vol-fill'), { onMove: (x) => setVol(Math.round(x * 100)), onEnd: (x) => setVol(Math.round(x * 100)) });
function setVol(v) {
  P.vol = Math.max(0, Math.min(100, v));
  audio.volume = (P.vol / 100) ** 2; // perceptual curve
  showVol(P.vol / 100); store.save('vol', P.vol);
}
let preMute = P.vol || 70;
function toggleMute() { if (P.vol > 0) { preMute = P.vol; setVol(0); } else setVol(preMute || 70); }
setVol(P.vol);

function tick() {
  if (P.dragging || !P.queue[P.i]) return;
  const c = audio.currentTime || P.startAt || 0, d = dur();
  $('#t-cur').textContent = fmt(c); $('#t-left').textContent = '-' + fmt(Math.max(0, d - c));
  const x = d ? Math.min(1, c / d) : 0;
  showSeek(x); $('#mini-fill').style.width = x * 100 + '%';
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
  else if (e.key === '/' || (mod && e.key.toLowerCase() === 'k')) { e.preventDefault(); closeNp(); go('#/search'); setTimeout(() => $('#search-field')?.focus(), 50); }
  else if (e.key.toLowerCase() === 'm' && !mod) toggleMute();
  else if (e.key.toLowerCase() === 's' && !mod) setShuffle(!P.shuffle);
  else if (e.key.toLowerCase() === 'r' && !mod) cycleRepeat();
  else if (e.key.toLowerCase() === 'l' && !mod) np.classList.contains('open') && npMode === 'lyrics' ? closeNp() : openNp('lyrics');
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

// podcast progress: saved every 10 s while playing and whenever playback pauses
setInterval(() => { if (P.playing && P.epNow) saveEpProgress(); }, 10000);
audio.addEventListener('pause', () => { if (P.epNow) saveEpProgress(); });


// colour themes (accent colour), synced to the account
const ACCENTS = { miku: 'Miku Teal', red: 'Red', purple: 'Purple', blue: 'Blue' };
const DEFAULT_ACCENT = 'miku';
function applyAccent(a) {
  if (!ACCENTS[a]) a = DEFAULT_ACCENT;
  if (a === 'red') delete document.documentElement.dataset.accent; else document.documentElement.dataset.accent = a;
  store.save('accent', a);
}
function cycleAccent() {
  const keys = Object.keys(ACCENTS), cur = lib.settings?.accent || DEFAULT_ACCENT;
  const nxt = keys[(keys.indexOf(cur) + 1) % keys.length];
  lib.settings = { ...(lib.settings || {}), accent: nxt };
  send('PUT', '/library/settings', { value: { accent: nxt } }).catch((e) => toast('Couldn’t save your changes: ' + e.message));
  applyAccent(nxt); toast(`Color: ${ACCENTS[nxt]}`);
}

// appearance (follows the system by default)
function cycleTheme() {
  const cur = store.load('theme', 'auto');
  const nxt = { auto: 'light', light: 'dark', dark: 'auto' }[cur] || 'auto';
  store.save('theme', nxt);
  if (nxt === 'auto') delete document.documentElement.dataset.theme; else document.documentElement.dataset.theme = nxt;
  toast(`Appearance: ${{ auto: 'Automatic', light: 'Light', dark: 'Dark' }[nxt]}`);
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
  P.shuffle = !!s.shuffle; updateModes();
  while (P.repeat !== (s.repeat || 'off')) cycleRepeat();
  playCurrent(false, s.t || 0);
  tick();
}

// ---------- account ----------
let ME = null;
function renderAccount() {
  $$('.avatar').forEach((b) => { b.textContent = (ME?.username || '?')[0].toUpperCase(); });
  $('#sb-account-name').textContent = ME?.username || '';
}
function openAccountMenu(e) {
  if (!ME) return;
  const r = (e.target.closest?.('[data-act=account]') || document.body).getBoundingClientRect();
  const items = ME.local ? [] : [ // the PC app has no accounts
    { label: `Signed in as ${ME.username}`, icon: I.user, fn: () => {} },
    '-',
    { label: 'Change Password', icon: I.edit, fn: changePassword },
  ];
  if (ME.admin && !ME.local) items.push({ label: 'Invite Someone', icon: I.plus, fn: createInvite }, { label: 'Manage Users', icon: I.user, fn: manageUsers });
  items.push({ label: `Color: ${ACCENTS[lib.settings?.accent || DEFAULT_ACCENT]}`, icon: I.palette, fn: cycleAccent });
  items.push({ label: `Appearance: ${{ auto: 'Automatic', light: 'Light', dark: 'Dark' }[store.load('theme', 'auto')]}`, icon: I.moon, fn: cycleTheme });
  items.push({ label: 'Switch to Classic look', icon: I.layout, fn: () => switchUI('classic') });
  if (!ME.local) items.push('-', { label: 'Sign Out', icon: I.logout, fn: logout });
  showMenu({ clientX: Math.max(8, r.right - 260), clientY: r.bottom + 8 > innerHeight - 100 ? r.top - 8 - 320 : r.bottom + 8 }, items);
}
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
    ME = status.user; renderAccount(); applyAccent(lib.settings?.accent || DEFAULT_ACCENT);
  } catch (e) {
    if (e.message === 'Signed out') return;
    toast('Couldn’t load your library: ' + e.message);
  }
  restore();
  updateNowPlaying(); updateModes(); refreshLikes();
  render();
})();
