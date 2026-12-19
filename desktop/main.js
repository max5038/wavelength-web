// Wavelength for Windows and Linux: runs the Wavelength server inside the app (local mode: no sign-in, only reachable
// from this computer) and shows it in its own window. Your library is kept in %APPDATA%\Wavelength\data on
// Windows and ~/.config/Wavelength/data on Linux.
import { app, BrowserWindow, shell } from 'electron';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));

if (!app.requestSingleInstanceLock()) {
  app.quit(); // already open: the running copy comes to the front (second-instance below)
} else {
  app.setAppUserModelId('com.wavelength.desktop');
  if (process.platform === 'linux') app.setName('Wavelength'); // window class / MPRIS name
  const ytdlp = path.join(process.resourcesPath || '', process.platform === 'win32' ? 'yt-dlp.exe' : 'yt-dlp');
  Object.assign(process.env, {
    WL_LOCAL: '1',
    PORT: '0', // any free port
    DATA_DIR: path.join(app.getPath('userData'), 'data'),
    ...(fs.existsSync(ytdlp) ? { YTDLP_PATH: ytdlp } : {}), // backup audio extractor
  });

  // Start the server straight away, but don't wait for it here: Electron only finishes starting up once this
  // file has loaded, so a top-level await on anything Electron-related would wait forever.
  const listening = new Promise((resolve) => process.once('wavelength:listening', resolve));
  const server = import(pathToFileURL(path.join(here, 'server.js')).href);
  const db = import(pathToFileURL(path.join(here, 'lib', 'db.js')).href);
  let base = '';
  let win = null;
  const createWindow = () => {
    win = new BrowserWindow({
      width: 1280, height: 820, minWidth: 380, minHeight: 560,
      title: 'Wavelength', backgroundColor: '#101418', autoHideMenuBar: true, show: false,
      icon: path.join(here, 'icon.png'),
      webPreferences: { contextIsolation: true, sandbox: true, backgroundThrottling: false },
    });
    win.removeMenu();
    win.once('ready-to-show', () => win.show());
    // links to other sites open in the normal browser
    win.webContents.setWindowOpenHandler(({ url }) => { if (!url.startsWith(base)) shell.openExternal(url); return { action: 'deny' }; });
    win.webContents.on('will-navigate', (e, url) => { if (!url.startsWith(base)) { e.preventDefault(); shell.openExternal(url); } });
    // F11 full screen, Ctrl+R reload
    win.webContents.on('before-input-event', (e, i) => {
      if (i.type !== 'keyDown') return;
      if (i.key === 'F11') { win.setFullScreen(!win.isFullScreen()); e.preventDefault(); }
      else if (i.control && i.key.toLowerCase() === 'r') { win.webContents.reload(); e.preventDefault(); }
    });
    win.on('closed', () => { win = null; });
    win.loadURL(`${base}/`);

    if (process.env.WL_SMOKE) { // build check: page loads and the in-app server answers
      win.webContents.once('did-finish-load', async () => {
        const r = await win.webContents.executeJavaScript(`fetch('/api/auth/status').then((r) => r.json()).then((j) => JSON.stringify({ title: document.title, user: j.user }))`).catch((e) => 'ERR ' + e.message);
        fs.writeFileSync(process.env.WL_SMOKE, String(r));
        app.quit();
      });
    }
  };

  app.on('second-instance', () => { if (win) { if (win.isMinimized()) win.restore(); win.focus(); } });
  app.on('window-all-closed', () => app.quit());
  let flush = () => {};
  app.on('before-quit', () => { try { flush(); } catch {} }); // write the library to disk before closing

  Promise.all([app.whenReady(), server, db, listening]).then(([, , dbm, port]) => {
    flush = dbm.flush;
    base = `http://127.0.0.1:${port}`;
    createWindow();
  }).catch((e) => {
    console.error(e);
    import('electron').then(({ dialog }) => { dialog.showErrorBox('Wavelength could not start', String(e?.stack || e)); app.quit(); });
  });
}
