const { app, BrowserWindow, Menu, desktopCapturer, ipcMain, screen, session, utilityProcess } = require('electron');
const fs = require('node:fs');
const path = require('node:path');

const DEMO = process.argv.includes('--demo');
const SIZES = { Small: 220, Medium: 320, Large: 440 };
const DEFAULTS = { size: 'Medium', mode: 'colors', sensitivity: 1, onTop: true, x: null, y: null };

let win, media, dragTimer, saveTimer;
let settings = { ...DEFAULTS };
const settingsFile = () => path.join(app.getPath('userData'), 'settings.json');

function loadSettings() {
  try { settings = { ...DEFAULTS, ...JSON.parse(fs.readFileSync(settingsFile(), 'utf8')) }; } catch {}
  if (!SIZES[settings.size]) settings.size = DEFAULTS.size;
}
function saveSettings() {
  clearTimeout(saveTimer);
  saveTimer = setTimeout(() => {
    try { fs.writeFileSync(settingsFile(), JSON.stringify(settings, null, 2)); } catch (e) { console.error(e); }
  }, 300);
}
function change(patch) {
  settings = { ...settings, ...patch };
  saveSettings();
  win.webContents.send('settings', settings);
}

// The saved spot can be on a monitor that is no longer plugged in.
function startPosition(size) {
  const { x, y } = settings;
  if (Number.isFinite(x) && Number.isFinite(y)) {
    const cx = x + size / 2, cy = y + size / 2;
    const visible = screen.getAllDisplays().some(({ workArea: a }) =>
      cx > a.x && cx < a.x + a.width && cy > a.y && cy < a.y + a.height);
    if (visible) return { x, y };
  }
  const a = screen.getPrimaryDisplay().workArea;
  return { x: a.x + a.width - size - 24, y: a.y + a.height - size - 24 };
}

function createWindow() {
  const size = SIZES[settings.size];
  win = new BrowserWindow({
    ...startPosition(size), width: size, height: size,
    title: 'Music Blob', frame: false, transparent: true, hasShadow: false,
    resizable: false, maximizable: false, fullscreenable: false, alwaysOnTop: settings.onTop,
    webPreferences: { preload: path.join(__dirname, 'preload.js'), backgroundThrottling: false },
  });
  win.loadFile(path.join(__dirname, 'index.html'), { query: DEMO ? { demo: '1' } : {} });
  win.webContents.on('did-finish-load', () => {
    win.webContents.send('settings', settings);
    startAudio();
    startMedia();
  });
  win.on('closed', () => { clearInterval(dragTimer); app.quit(); });
}

// Capturing sound needs a "user gesture", which the second argument supplies.
function startAudio() {
  win.webContents.executeJavaScript('window.startAudio()', true).catch(console.error);
}

// Media info runs in its own process, so a problem there can't freeze the blob.
function startMedia() {
  if (DEMO || media || process.platform !== 'win32') return;
  media = utilityProcess.fork(path.join(__dirname, 'media.js'));
  media.on('message', (m) => { if (!win.isDestroyed()) win.webContents.send('media', m); });
  media.on('exit', () => { media = null; });
}

function showMenu() {
  const radio = (label, key, value) => ({
    label, type: 'radio', checked: settings[key] === value, click: () => change({ [key]: value }),
  });
  Menu.buildFromTemplate([
    radio('Colors only', 'mode', 'colors'),
    radio('Cover inside', 'mode', 'cover'),
    { type: 'separator' },
    { label: 'Size', submenu: Object.keys(SIZES).map((name) => ({
      label: name, type: 'radio', checked: settings.size === name, click: () => resize(name),
    })) },
    { label: 'Sensitivity', submenu: [
      radio('Calm', 'sensitivity', 0.6), radio('Normal', 'sensitivity', 1), radio('Wild', 'sensitivity', 1.6),
    ] },
    { label: 'Always on top', type: 'checkbox', checked: settings.onTop, click: () => {
      change({ onTop: !settings.onTop });
      win.setAlwaysOnTop(settings.onTop);
    } },
    { label: 'Restart listening', click: startAudio },
    { type: 'separator' },
    { label: 'Quit', click: () => app.quit() },
  ]).popup({ window: win });
}

function resize(name) {
  const old = win.getBounds(), size = SIZES[name];
  const x = Math.round(old.x + (old.width - size) / 2), y = Math.round(old.y + (old.height - size) / 2);
  win.setBounds({ x, y, width: size, height: size });
  change({ size: name, x, y });
}

function stopDrag() {
  if (!dragTimer) return;
  clearInterval(dragTimer);
  dragTimer = null;
  const { x, y } = win.getBounds();
  change({ x, y });
}

ipcMain.on('menu', showMenu);
ipcMain.on('click-through', (_e, on) => win.setIgnoreMouseEvents(on, { forward: true }));
ipcMain.on('drag-end', stopDrag);
ipcMain.on('drag-start', () => {
  clearInterval(dragTimer);
  const from = screen.getCursorScreenPoint(), b = win.getBounds(), size = SIZES[settings.size];
  dragTimer = setInterval(() => {
    const p = screen.getCursorScreenPoint();
    // Set the size each time too: moving alone makes windows grow on scaled displays.
    win.setBounds({ x: b.x + p.x - from.x, y: b.y + p.y - from.y, width: size, height: size });
  }, 8);
});

if (!app.requestSingleInstanceLock()) app.quit();
else {
  app.on('second-instance', () => { if (win) { win.show(); win.focus(); } });
  app.whenReady().then(() => {
    loadSettings();
    // Hands the page the computer's own sound output. The page drops the video track.
    session.defaultSession.setDisplayMediaRequestHandler(async (_request, callback) => {
      try {
        const [source] = await desktopCapturer.getSources({ types: ['screen'], thumbnailSize: { width: 0, height: 0 } });
        callback({ video: source, audio: 'loopback' });
      } catch (e) { console.error(e); callback({}); }
    });
    createWindow();
  });
  app.on('window-all-closed', () => app.quit());
  app.on('quit', () => media?.kill());
}
