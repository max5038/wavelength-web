# Wavelength

A self-hosted music streaming server with an iPhone-music-app-style interface (iOS 26 "Liquid Glass"), built on YouTube Music, with one result per song.

- **One result per song**: duplicates, music videos, covers, karaoke and sped-up uploads are filtered out of results.
- **Audio-only streaming**: no video player. The server fetches the audio and streams it to your browser, so playback keeps going in the background and on a locked phone.
- **Accounts with sign-in**: everyone gets their own Liked Songs, playlists, saved albums and artists, and history. Your queue and position are saved too, so you can pick up on another device.
- **Invite-only by default**: the first account is the admin, and the admin creates invite links for everyone else.
- Search with live suggestions and filters, a home feed, album, playlist and artist pages, and lyrics
- A queue with shuffle, repeat, "play next" and "add to queue", and radio that keeps playing similar songs when the queue runs out
- Media keys and lock-screen controls, keyboard shortcuts and a mobile layout


## Deploy on Proxmox at your own domain (one command)
On your Proxmox host (web UI → your node → **>_ Shell**), with your domain's DNS on Cloudflare:
```bash
export WL_DOMAIN=music.example.com WL_ADMIN=yourname WL_DEFAULTS=1; bash -c "$(curl -fsSL https://raw.githubusercontent.com/max5038/wavelength-web/main/deploy/proxmox-install.sh)"
```
It creates a Debian container, installs Wavelength as a service, creates your admin account and connects a
Cloudflare Tunnel (HTTPS, no port forwarding). Details: [deploy/README.md](deploy/README.md).

## Quick start

Requires Node 20 or newer.

```bash
npm install
npm start          # http://localhost:3000
```

Open it in a browser. The first screen asks you to **create the admin account**.

### Windows (quick test)

Unzip the folder (right-click → **Extract All**), open it, and double-click **`start-windows.bat`**.
It installs Node.js if needed (via winget), installs dependencies on the first run, starts the server and opens your browser.
Keep the window open while you listen. If Windows Firewall asks about Node.js, allow **Private networks** if you want
to use it from your phone on the same Wi-Fi (`http://<your-PC's-IP>:3000`).

### Docker

```bash
docker compose up -d --build
```

Accounts and libraries are saved in `./data`, so back that folder up.

## Inviting people

Click your avatar (top right), choose **Invite someone**, and send them the link. Each link works once and expires
after 7 days. **Manage users** lets you reset passwords or delete accounts.

To change how sign-up works, set `SIGNUP_MODE`:

| Value | Who can create an account |
|---|---|
| `invite` (default) | Only people with an invite link |
| `open` | Anyone who can reach the site |
| `closed` | Nobody (except the very first admin) |

**If you're locked out**, stop the server and run:

```bash
npm run reset-password -- <username> [new-password]
# Docker: docker compose run --rm wavelength node scripts/reset-password.js <username>
```

## Configuration

| Variable | Default | Purpose |
|---|---|---|
| `PORT` | `3000` | HTTP port |
| `IPV6_FIRST` | – | `1` keeps the system's IPv6-first lookups (by default the server prefers IPv4, which avoids stalls on patchy IPv6) |
| `DATA_DIR` | `./data` | Where the account and library database (`db.json`) is stored |
| `SIGNUP_MODE` | `invite` | `open`, `invite` or `closed` (see above) |
| `TRUST_PROXY` | loopback only | Set to `1` behind a reverse proxy, so secure cookies and login rate limits see real client IPs |
| `COOKIE_SECURE` | – | Set to `1` to force `Secure` cookies (on by default when the proxy reports HTTPS) |
| `YT_REGION` / `YT_LANG` | `US` / `en` | Region and language for the home feed and metadata |
| `STREAM_BACKEND` | `auto` | `auto` (youtubei.js first, then yt-dlp), `youtubei` or `ytdlp` |
| `STREAM_CLIENTS` | `ANDROID_VR,TV,TV_SIMPLY,VISIONOS,IOS,YTMUSIC,WEB_EMBEDDED,MWEB` | YouTube clients to try for audio, in order |
| `YTDLP_PATH` | `yt-dlp` | Path to the yt-dlp binary used as a fallback |
| `PODCAST_ALLOW_PRIVATE` | – | `1` lets podcast feeds and episodes come from private or LAN addresses |
| `MOCK` | – | `1` serves fake data and test tones, for UI work without internet |

## Interface

- **iPhone layout**: a floating glass tab bar (Home · Favorites · Library) with a separate search button, and a glass mini player above it.
  Large page titles collapse into a frosted top bar as you scroll.
- **Now Playing**: a full-screen player over a moving, blurred version of the artwork. The artwork shrinks when paused.
  The scrubber and volume sliders grow when you grab them. Swipe down to close. **Lyrics** and **Playing Next** (with shuffle,
  repeat and autoplay toggles) take the artwork's place.
- **Synced lyrics**: the current line lights up and fills in as it's sung. Nearby lines are dimmed and blurred.
  The view scrolls with the song, and three dots pulse through instrumental breaks. Tap a line to jump there, or scroll
  yourself and auto-follow pauses for a few seconds. Time-synced lyrics come from [LRCLIB](https://lrclib.net), a free
  and open lyrics database. When a song isn't there, YouTube Music's plain lyrics are shown instead. Your server sends
  LRCLIB the song title, artist and length to find a match.
- **Album pages** have centred artwork, the artist in red, and Play and Shuffle buttons. **Artist pages** have a full-bleed photo.
- **Favorites** use a star. **Long-press** (or right-click) any song, album or playlist for its menu. On a phone this opens as a bottom sheet.
- **iPad and desktop**: a glass sidebar with your library and playlists, a floating player pill, and a side-by-side lyrics view.
- **Colour themes**: **Miku Teal** is the default. Avatar menu → **Color** cycles through Miku Teal, Red (the original
  Apple Music red), Purple and Blue. Miku Teal uses
  teal `#39C5BB` with pink `#E12885` highlights. The pink shows up on favourite stars, progress bars, the playing-now
  bars and the background glow. Your choice is saved to your account, so it follows you to every device.
- **Light and dark mode** follow your device. You can override this in the avatar menu (**Appearance**).
- **Prefer the Spotify-style layout?** Avatar menu → **Switch to Classic look** (and back again with **Switch to Liquid Glass look**). The choice is saved to your account and applies on every device. Your library, queue and favourites are shared between the two looks.
- Add it to your iPhone home screen (Share → Add to Home Screen) for a full-screen, app-like experience.

## Importing playlists from Spotify and Apple Music

**Library → ⬇ (Import)**, or **Import Playlist** on the Playlists page:

- **Paste a Spotify or Apple Music link** to a public playlist or album. The server reads it from the service's public web page, so you don't need an account or API key.
  Spotify may only share the first part of very long playlists this way. If it does, the app tells you.
- **Upload a CSV**: export any playlist, including private ones and your Liked Songs, with [exportify.app](https://exportify.app).
  Its exports include each song's ISRC (the industry-standard recording ID), which gives the most accurate matches.
  For Apple Music, use the Music app (Mac) or iTunes (Windows): select the playlist, then **File → Library → Export Playlist…**. The text and XML formats both work.
  CSV exports from other tools work too, as long as there's a title column.
- **Paste a list** of songs, one per line, as `Artist - Title`.

Each song is matched on YouTube Music by its ISRC where available, then by title, artist and length. Live versions, covers,
karaoke and sped-up edits are avoided unless the original title asks for them. You'll see progress as it goes, and at the end
a list of any songs that couldn't be found. The result is a normal playlist in your library.

## Podcasts

The **Podcasts** tab works like AntennaPod. You subscribe to podcasts by their RSS feeds, and **your server does all the fetching**:
feeds, cover art and episode audio are all relayed through it, so your devices never contact podcast hosts or trackers directly.

- **Find shows**: search Apple's public podcast directory, browse **Top Shows**, or paste any RSS feed URL (including private ones).
- **Follow** shows. **New Episodes** collects the latest unplayed episodes from everything you follow.
- **Resume where you left off**: progress is saved every 10 seconds and on pause, and synced to your account across devices.
  Episodes are marked played when you finish them. You can also mark them played or unplayed from the ••• menu.
- **Podcast controls** replace next and previous with **skip back 15 s and forward 30 s**. There's a **playback speed**
  button (0.75× to 2×), and **show notes** appear where lyrics would be.
- **Safety**: because feed URLs come from users, the server refuses to fetch private or local network addresses
  (localhost, 10.x, 192.168.x, cloud metadata endpoints and so on). If you host your own feeds on your LAN, set `PODCAST_ALLOW_PRIVATE=1`.
- Podcasts are available in the Liquid Glass look.

## One result per song

YouTube Music returns the same song many times: album track, single, remaster, music video, lyric video, karaoke and
cover uploads, sped-up edits. Wavelength collapses that:

- In **All** search results, the Videos, Episodes, Podcasts and Profiles sections are hidden. Use the **Videos** tab if you want music videos.
- Songs with the same title and main artist (ignoring "Remastered", "Official Audio", "feat." and similar tags) show once.
  The proper audio track is kept over the music video.
- Karaoke, covers, tribute, instrumental, nightcore, sped-up and slowed uploads are hidden, unless your search asks for them
  (e.g. "get lucky acoustic cover").
- The same clean-up applies to the home feed, artist pages and radio.

## How playback works

```
browser ── /api/stream/<id> ──▶ Wavelength server ──▶ googlevideo.com (YouTube's audio servers)
```

1. The server asks YouTube for the track's audio formats. It tries several YouTube app clients
   (`STREAM_CLIENTS`) until one returns a URL that works, and remembers which client succeeded.
2. It picks an audio-only stream: **Opus** where your browser supports it, otherwise **AAC**. The original-language track is preferred.
3. It streams the bytes to your browser and supports seeking. Stream URLs are tied to the server's IP address, which is
   why the server streams the audio rather than handing the URL to your browser.
4. If youtubei.js fails, which happens when YouTube changes its player, the server falls back to **yt-dlp** if it's
   installed. The Docker image includes it. For a bare-metal install, install yt-dlp from its GitHub releases and keep it updated.

The next track in the queue is resolved in advance, so it starts instantly.

**Bandwidth:** every listener's audio passes through your server, at roughly 1 MB per minute per listener.

## Hosting tips

- Put it behind HTTPS (Caddy is the easiest option), then set `TRUST_PROXY=1`. Lock-screen controls and copying links need HTTPS.
- Example `Caddyfile`:
  ```
  music.example.com {
    reverse_proxy localhost:3000
  }
  ```
- Run it on a home server, a Raspberry Pi or a VPS. Some VPS and cloud IP ranges get blocked or challenged by YouTube more
  often than home connections. If streams fail on a VPS but work at home, that's usually why.

## When things break

**First, run the diagnostic:** `npm run doctor`. It tests each step (YouTube search, the
every YouTube client, yt-dlp) and tells you what works from your machine.

YouTube changes its internals regularly. Here's what to do:

1. `npm update youtubei.js`, then restart. This fixes most problems.
2. Update yt-dlp (`yt-dlp -U`, or rebuild the Docker image).
3. Check the server log. Each failed stream lists which client failed and why, for example `TV: upstream 403 | IOS: LOGIN_REQUIRED`.
   You can reorder or trim `STREAM_CLIENTS` to match what works on your network.

## Security notes

- Passwords are hashed with scrypt. Sessions use HttpOnly, SameSite cookies stored as hashes on the server.
- All API calls except sign-in require a session. Requests that change data also require a custom header, as CSRF protection.
- Logins are rate-limited per IP and username.
- The player-script evaluator runs YouTube's own JavaScript in a separate Node `vm` context with a timeout.

## Limitations

- This uses YouTube's internal API and downloads audio, which goes against YouTube's terms of service. Use it for personal use with
  friends and family, not as a public service.
- Some tracks are region-locked, age-restricted or removed. The player tries an alternate upload, then skips the track.
- iOS controls volume with the hardware buttons only, so the in-app volume slider does nothing there.

## Project layout

```
server.js               wires everything together
lib/yt.js               YouTube Music metadata, normalizers and de-duplication
lib/importer.js         playlist import (Spotify link / CSV / text) and matching
lib/podcasts.js         podcast feeds, directory search, charts, audio and artwork relay
lib/lyrics.js           time-synced lyrics (LRCLIB)
lib/stream.js           audio stream resolver and proxy
lib/auth.js             accounts, sessions, invites, admin, library API
lib/db.js               JSON-file storage
scripts/reset-password.js
mock.js                 fake data + test tones (MOCK=1)
public/index.html       app shell (Liquid Glass look)     public/login.html   sign-in page
public/spotify/         the Classic (Spotify-style) look: index.html, style.css, app.js
public/app.js           UI, player, queue, library sync
public/style.css        styles
```

## PC app (Windows and Linux, no server)

`desktop/` packages Wavelength as a Windows and Linux app (installer + portable exe; Arch pacman package + AppImage): the whole server runs inside the app in local mode (`WL_LOCAL=1`: one user, no sign-in, only reachable from that PC) and shows the UI in its own window. Your library is kept in `%APPDATA%\Wavelength\data` (Windows) or `~/.config/Wavelength/data` (Linux). GitHub Actions builds all of them on every change and publishes them under **Releases** (`pc-v…`).
