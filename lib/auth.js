// Accounts, sessions, invites and the per-user library API.
import crypto from 'node:crypto';
import { promisify } from 'node:util';
import express from 'express';
import { db, save } from './db.js';

const scrypt = promisify(crypto.scrypt);
const COOKIE = 'wl_session';
const SESSION_DAYS = 30;
// open: anyone can register · invite: needs an invite link from an admin · closed: no new accounts
const SIGNUP = ['open', 'invite', 'closed'].includes(process.env.SIGNUP_MODE) ? process.env.SIGNUP_MODE : 'invite';
const LIB_KEYS = { liked: 'array', playlists: 'array', saved: 'array', recent: 'array', session: 'object', settings: 'object', podcasts: 'array', epstate: 'object' };

const sha = (s) => crypto.createHash('sha256').update(s).digest('hex');
const rid = (n = 16) => crypto.randomBytes(n).toString('base64url');
const userCount = () => Object.keys(db().users).length;
const findUser = (name) => Object.values(db().users).find((u) => u.username.toLowerCase() === String(name).toLowerCase());

export async function hashPassword(pw, salt = rid(16)) {
  const key = await scrypt(pw, salt, 64, { N: 16384, r: 8, p: 1, maxmem: 64 * 1024 * 1024 });
  return { salt, hash: key.toString('base64') };
}
async function verify(pw, user) {
  const { hash } = await hashPassword(pw, user.salt);
  const a = Buffer.from(hash), b = Buffer.from(user.hash);
  return a.length === b.length && crypto.timingSafeEqual(a, b);
}
function validUsername(u) { return typeof u === 'string' && /^[a-zA-Z0-9_.-]{3,32}$/.test(u); }
function validPassword(p) { return typeof p === 'string' && p.length >= 8 && p.length <= 200; }

function parseCookies(h = '') {
  const out = {};
  for (const part of h.split(';')) { const i = part.indexOf('='); if (i > 0) out[part.slice(0, i).trim()] = decodeURIComponent(part.slice(i + 1).trim()); }
  return out;
}
function setSessionCookie(req, res, token, maxAgeSec) {
  const secure = req.secure || process.env.COOKIE_SECURE === '1';
  res.setHeader('Set-Cookie', `${COOKIE}=${token}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${maxAgeSec}${secure ? '; Secure' : ''}`);
}
function startSession(req, res, user) {
  const token = rid(32);
  db().sessions[sha(token)] = { userId: user.id, created: Date.now(), expires: Date.now() + SESSION_DAYS * 864e5, ua: String(req.headers['user-agent'] || '').slice(0, 200) };
  save();
  setSessionCookie(req, res, token, SESSION_DAYS * 86400);
}

// PC app (WL_LOCAL=1): one person on their own computer, no accounts or sign-in. The server only listens on
// 127.0.0.1 in this mode (server.js), so nothing else can reach it.
export const LOCAL = process.env.WL_LOCAL === '1';
function localUser() {
  const users = db().users;
  if (!users.local) { users.local = { id: 'local', username: 'You', admin: false, local: true, created: Date.now(), salt: '', hash: '' }; save(); }
  return users.local;
}

// Attach req.user if the session cookie is valid. Sessions slide: used sessions are extended.
export function sessionMiddleware(req, _res, next) {
  if (LOCAL) { req.user = localUser(); return next(); }
  const token = parseCookies(req.headers.cookie)[COOKIE];
  if (token) {
    const key = sha(token);
    const s = db().sessions[key];
    const user = s && db().users[s.userId];
    if (s && user && s.expires > Date.now()) {
      req.user = user; req.sessionKey = key;
      if (s.expires - Date.now() < (SESSION_DAYS - 1) * 864e5) { s.expires = Date.now() + SESSION_DAYS * 864e5; save(); }
    } else if (s) { delete db().sessions[key]; save(); }
  }
  next();
}
export function requireUser(req, res, next) {
  if (!req.user) return res.status(401).json({ error: 'Not signed in' });
  next();
}
// Simple CSRF defence: state-changing API calls must carry a custom header, which a cross-site form can't set.
export function csrf(req, res, next) {
  if (['GET', 'HEAD', 'OPTIONS'].includes(req.method)) return next();
  if (req.get('x-requested-with') !== 'wavelength') return res.status(403).json({ error: 'Missing request header' });
  next();
}

// crude brute-force protection
const attempts = new Map();
function limited(key) {
  const now = Date.now(), a = (attempts.get(key) || []).filter((t) => now - t < 15 * 60e3);
  attempts.set(key, a);
  return a.length >= 10;
}
const fail = (key) => attempts.get(key)?.push(Date.now()) ?? attempts.set(key, [Date.now()]);

const publicUser = (u) => ({ id: u.id, username: u.username, admin: !!u.admin, created: u.created, ...(u.local ? { local: true } : {}) });
const libraryOf = (id) => (db().libraries[id] ||= { liked: [], playlists: [], saved: [], recent: [], session: null, settings: {}, podcasts: [], epstate: {} });

export function authRouter() {
  const r = express.Router();

  r.get('/status', (req, res) => res.json({
    user: req.user ? publicUser(req.user) : null,
    needsSetup: userCount() === 0,
    signup: SIGNUP,
  }));

  r.post('/register', async (req, res) => {
    const { username, password, invite } = req.body || {};
    const first = userCount() === 0;
    let inv = null;
    if (!first) {
      if (SIGNUP === 'closed') return res.status(403).json({ error: 'Sign-ups are closed on this server.' });
      if (SIGNUP === 'invite') {
        inv = invite && db().invites[invite];
        if (!inv || inv.usedBy || inv.expires < Date.now()) return res.status(403).json({ error: 'You need a valid invite link to create an account.' });
      }
    }
    if (!validUsername(username)) return res.status(400).json({ error: 'Username must be 3–32 characters: letters, numbers, . _ -' });
    if (!validPassword(password)) return res.status(400).json({ error: 'Password must be at least 8 characters.' });
    if (findUser(username)) return res.status(409).json({ error: 'That username is taken.' });
    const { salt, hash } = await hashPassword(password);
    const user = { id: rid(9), username, salt, hash, admin: first, created: Date.now() };
    db().users[user.id] = user;
    if (inv) inv.usedBy = user.id;
    libraryOf(user.id);
    save();
    startSession(req, res, user);
    res.json({ user: publicUser(user) });
  });

  r.post('/login', async (req, res) => {
    const { username, password } = req.body || {};
    const key = `${req.ip}|${String(username).toLowerCase()}`;
    if (limited(key)) return res.status(429).json({ error: 'Too many attempts. Try again in 15 minutes.' });
    const user = typeof username === 'string' && findUser(username);
    // always spend the hashing time so response timing doesn't reveal which usernames exist
    const ok = user ? await verify(String(password || ''), user) : (await hashPassword('x'), false);
    if (!ok) { fail(key); return res.status(401).json({ error: 'Incorrect username or password.' }); }
    attempts.delete(key);
    startSession(req, res, user);
    res.json({ user: publicUser(user) });
  });

  r.post('/logout', (req, res) => {
    if (req.sessionKey) { delete db().sessions[req.sessionKey]; save(); }
    setSessionCookie(req, res, '', 0);
    res.json({ ok: true });
  });

  r.post('/password', requireUser, async (req, res) => {
    const { current, next } = req.body || {};
    if (!(await verify(String(current || ''), req.user))) return res.status(401).json({ error: 'Current password is incorrect.' });
    if (!validPassword(next)) return res.status(400).json({ error: 'New password must be at least 8 characters.' });
    Object.assign(req.user, await hashPassword(next));
    // sign out everywhere else
    for (const [k, s] of Object.entries(db().sessions)) if (s.userId === req.user.id && k !== req.sessionKey) delete db().sessions[k];
    save();
    res.json({ ok: true });
  });

  return r;
}

export function libraryRouter() {
  const r = express.Router();
  r.get('/', (req, res) => res.json(libraryOf(req.user.id)));
  r.put('/:key', (req, res) => {
    const kind = LIB_KEYS[req.params.key];
    if (!kind) return res.status(404).json({ error: 'Unknown library key' });
    const v = req.body?.value;
    const ok = kind === 'array' ? Array.isArray(v) : v === null || (typeof v === 'object' && !Array.isArray(v));
    if (!ok) return res.status(400).json({ error: `Expected ${kind}` });
    const L = libraryOf(req.user.id);
    // settings merge key by key, so one device changing its colour can't undo another device's choice of look
    L[req.params.key] = req.params.key === 'settings' && v ? { ...(L.settings || {}), ...v } : v;
    save();
    res.json({ ok: true });
  });
  return r;
}

export function adminRouter() {
  const r = express.Router();
  r.use((req, res, next) => (req.user?.admin ? next() : res.status(403).json({ error: 'Admins only' })));
  r.get('/users', (_req, res) => {
    const last = {};
    for (const s of Object.values(db().sessions)) last[s.userId] = Math.max(last[s.userId] || 0, s.created);
    res.json({ users: Object.values(db().users).map((u) => ({ ...publicUser(u), lastLogin: last[u.id] || null })), signup: SIGNUP });
  });
  r.post('/invites', (req, res) => {
    const code = rid(12);
    db().invites[code] = { created: Date.now(), by: req.user.id, expires: Date.now() + 7 * 864e5, usedBy: null };
    save();
    res.json({ code, expires: db().invites[code].expires });
  });
  r.delete('/users/:id', (req, res) => {
    const u = db().users[req.params.id];
    if (!u) return res.status(404).json({ error: 'No such user' });
    if (u.id === req.user.id) return res.status(400).json({ error: "You can't delete your own account here." });
    delete db().users[u.id]; delete db().libraries[u.id];
    for (const [k, s] of Object.entries(db().sessions)) if (s.userId === u.id) delete db().sessions[k];
    save();
    res.json({ ok: true });
  });
  r.post('/users/:id/password', async (req, res) => {
    const u = db().users[req.params.id];
    if (!u) return res.status(404).json({ error: 'No such user' });
    const pw = rid(9);
    Object.assign(u, await hashPassword(pw));
    for (const [k, s] of Object.entries(db().sessions)) if (s.userId === u.id) delete db().sessions[k];
    save();
    res.json({ password: pw });
  });
  return r;
}

// housekeeping: drop expired sessions and invites once an hour
setInterval(() => {
  const now = Date.now(); let dirty = false;
  for (const [k, s] of Object.entries(db().sessions)) if (s.expires < now) { delete db().sessions[k]; dirty = true; }
  for (const [k, i] of Object.entries(db().invites)) if (i.expires < now && !i.usedBy) { delete db().invites[k]; dirty = true; }
  if (dirty) save();
}, 3600e3).unref();
