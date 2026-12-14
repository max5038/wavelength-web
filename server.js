import fs from 'node:fs';
import dns from 'node:dns';
// Prefer IPv4: on home connections with patchy IPv6 (some sites stall or fail over IPv6), podcast feeds,
// artwork and YouTube were slow or failed. It also keeps YouTube's IP-bound stream URLs on one address.
// Set IPV6_FIRST=1 to keep the system default.
if (process.env.IPV6_FIRST !== '1') dns.setDefaultResultOrder('ipv4first');
// Wavelength — a self-hosted music player.
//  · Metadata (search, albums, artists, playlists, radio, lyrics) comes from YouTube Music via youtubei.js,
//    de-duplicated so each song appears once (lib/yt.js → dedupeSongs).
//  · Audio is resolved on the server and streamed to the browser as audio only (lib/stream.js).
//  · Accounts, sessions and each user's library live in a JSON file under DATA_DIR (lib/auth.js, lib/db.js).
import express from 'express';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { load, db } from './lib/db.js';
import { sessionMiddleware, requireUser, csrf, authRouter, libraryRouter, adminRouter, LOCAL } from './lib/auth.js';
import { musicRouter } from './lib/yt.js';
import { streamHandler, resolveStream } from './lib/stream.js';
import { podcastRouter } from './lib/podcasts.js';
import { importRouter } from './lib/importer.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PORT = process.env.PORT || 3000;
const MOCK = process.env.MOCK === '1';
const PUB = path.join(__dirname, 'public');

load();
const app = express();
app.disable('x-powered-by');
// Behind a reverse proxy (Caddy/nginx/Cloudflare) set TRUST_PROXY=1 so secure cookies and rate limits see the real client.
app.set('trust proxy', process.env.TRUST_PROXY ? (/^\d+$/.test(process.env.TRUST_PROXY) ? +process.env.TRUST_PROXY : process.env.TRUST_PROXY) : 'loopback');
app.use((_req, res, next) => {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Referrer-Policy', 'no-referrer');
  res.setHeader('X-Frame-Options', 'DENY');
  next();
});
app.use(sessionMiddleware);
app.use('/api', express.json({ limit: '8mb' }), csrf);

app.use('/api/auth', authRouter());
app.use('/api', requireUser); // everything below needs a signed-in user
app.use('/api/library', libraryRouter());
app.use('/api/admin', adminRouter());

app.use('/api/pod', podcastRouter()); // podcasts work in mock mode too

if (MOCK) {
  const { mockRouter } = await import('./mock.js');
  app.use('/api', mockRouter());
} else {
  app.get('/api/stream/:id', streamHandler);
  // Warm the cache for the next track in the queue so it starts instantly
  app.get('/api/prepare/:id', (req, res) => {
    if (/^[\w-]{11}$/.test(req.params.id)) resolveStream(req.params.id, req.query.codec === 'opus' ? 'opus' : 'aac').catch(() => {});
    res.status(204).end();
  });
  app.use('/api/import', importRouter());
  app.use('/api', musicRouter());
}
app.use('/api', (_req, res) => res.status(404).json({ error: 'Not found' }));

// pages
app.get('/login', (req, res) => (req.user ? res.redirect('/') : res.sendFile(path.join(PUB, 'login.html'))));
app.use(express.static(PUB, { index: false, maxAge: 0 })); // always revalidate, so updates show up without a hard refresh
// Two looks: "glass" (iPhone-style, default) and "classic" (Spotify-style), chosen per account in the avatar menu.
const pageFor = (req) => (db().libraries[req.user.id]?.settings?.ui === 'classic' ? path.join(PUB, 'spotify', 'index.html') : path.join(PUB, 'index.html'));
// Both looks are served from the same address, so the page must never be cached or revalidated by date/ETag:
// otherwise a browser (or a tunnel/proxy in between) can be told "not modified" and keep showing the old look.
app.get(/^\/(?!api\/).*/, (req, res) => {
  if (!req.user) return res.redirect('/login');
  res.set({ 'Cache-Control': 'no-store, max-age=0', Vary: 'Cookie' });
  // sent as a plain body (no ETag / Last-Modified), so there is nothing to answer "304 Not Modified" with
  fs.readFile(pageFor(req), (err, html) => (err ? res.status(500).end() : res.type('html').end(html)));
});

// The PC app (no sign-in) must only ever be reachable from this computer.
const HOST = LOCAL ? '127.0.0.1' : process.env.HOST || undefined;
const server = app.listen(PORT, HOST, () => {
  console.log(`Wavelength running on http://localhost:${server.address().port} ${MOCK ? '(mock data)' : ''}`);
  process.emit('wavelength:listening', server.address().port);
});
