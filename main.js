const { app, BrowserWindow, ipcMain, dialog, protocol, shell, net, nativeImage, session, safeStorage, screen } = require('electron');
const crypto = require('crypto');
const { spawn } = require('child_process');
const url = require('url');
const fs = require('fs');
const path = require('path');
const paths = require('./main/paths');
const stremio = require('./main/stremio');
const commercials = require('./main/commercials');
const linux = require('./main/linux');
const steamdeck = require('./main/steamdeck');
const linuxpad = require('./main/linuxpad');
paths.setAppRoot(linux.isLinux ? linux.appRoot(app.isPackaged, __dirname) : app.isPackaged ? (process.env.PORTABLE_EXECUTABLE_DIR || path.dirname(process.execPath)) : __dirname);
const config = require('./main/config');
const { CONSOLES, APPS } = require('./main/systems');
const { detectAll, detectSystem, findSteam } = require('./main/detect');
const { scanSystem: scanFolders, scanSystemAsync: scanFoldersAsync, forget: scanForget, setLog: scanSetLog } = require('./main/scanner');
const arcadenames = require('./main/arcadenames');
function scanSystem(def, sc, fresh) { return ownNames(def, scanFolders(def, sc, fresh)); }
async function scanSystemAsync(def, sc, fresh) { return ownNames(def, await scanFoldersAsync(def, sc, fresh)); }
function ownNames(def, gs) { const G = cfg && cfg.games; if (!G) return gs;
  return gs.map(g => { const o = G[def.id + ':' + g.file]; return o && o.title && o.title !== g.title ? { ...g, fileTitle: g.title, title: o.title } : g; });
}
const ownTitle = id => { const o = cfg && cfg.games && cfg.games[String(id)]; return o && o.title ? o.title : ''; };
const { scanSteamSafe, steamRoot, isMainSteam, steamAnswers } = require('./main/steam');
const steamart = require('./main/steamart');
const pcgames = require('./main/pcgames');
const pccovers = require('./main/pccovers');
const wiiumanual = require('./main/wiiumanual');
const manualcoll = require('./main/manualcoll');
const manualstudio = require('./main/manualstudio');
const launcher = require('./main/launcher');
const rocket = require('./main/rocket');
const romm = require('./main/romm');
const gamewatch = require('./main/gamewatch');
const seamless = require('./main/seamless');
const themes = require('./main/themes');
const customThemes = require('./main/customthemes');
const library = require('./main/library');
const archive = require('./main/archive');
const padwatch = require('./main/padwatch');
const homemenu = require('./main/homemenu');
const emucfg = require('./main/emucfg');
const emusetup = require('./main/emusetup');
const racores = require('./main/racores');
const previews = require('./main/previews');
const ytclips = require('./main/ytclips');
const addgames = require('./main/addgames');
const x360 = require('./main/x360');
const n3ds = require('./main/n3ds');
const kyty = require('./main/kyty');
const nx2 = require('./main/nx2');
const wiimote = require('./main/wiimote');
const padsense = require('./main/padsense');
const modelfind = require('./main/modelfind');
const icons = require('./main/icons');
const dolphin = require('./main/dolphin');
const covers = require('./main/covers');
const artstudio = require('./main/artstudio');
const manuals = require('./main/manuals');
const ra = require('./main/ra');
const companion = require('./main/companion');
const updates = require('./main/updates');
const updateflow = require('./main/updateflow');
const WINDOWED = process.argv.includes('--windowed');
let win = null;
let history = null, histFile = null, histOpen = null;
function loadHistory() {
  if (history) return history; histFile = path.join(app.getPath('userData'), 'history.json'); history = Object.create(null);
  let raw = null; try { raw = fs.readFileSync(histFile, 'utf8'); } catch {}
  if (raw != null) { try { const o = JSON.parse(raw); if (o && typeof o === 'object') for (const [k, v] of Object.entries(o)) if (v && typeof v === 'object') history[k] = histEntry(v); }
    catch (e) { try { fs.copyFileSync(histFile, histFile + '.corrupt-' + Date.now()); } catch {} log('history unreadable, kept a copy', e.message); } }
  return history;
}
function saveHistory() { try { fs.writeFileSync(histFile + '.tmp', JSON.stringify(history)); fs.renameSync(histFile + '.tmp', histFile); } catch (e) { log('history save', e.message); } }
const HIST_SESSIONS = 120;
function histEntry(v) {
  const e = { count: +v.count || 0, ms: +v.ms || 0, last: +v.last || 0 };
  if (+v.first > 0) e.first = +v.first; if (+v.long > 0) e.long = +v.long;
  if (Array.isArray(v.s)) { const s = v.s.filter(x => Array.isArray(x) && x[0] > 0 && x[1] >= 0).slice(-HIST_SESSIONS).map(x => [Math.round(+x[0]), Math.round(+x[1])]); if (s.length) e.s = s; }
  return e;
}
function historyStart(id) { id = String(id).slice(0, 1024); const h = loadHistory(); const e = h[id] = h[id] || { count: 0, ms: 0, last: 0 }; const prev = { count: e.count, last: e.last, first: e.first }; e.count++; e.last = Date.now(); if (!e.first) e.first = e.last; histOpen = { id, at: Date.now(), prev }; saveHistory(); }
function historyUndo() { if (!histOpen) return; const { id, prev } = histOpen, h = loadHistory(), e = h[id]; histOpen = null; if (!e || !prev) return; if (!prev.count && !e.ms) delete h[id]; else { e.count = prev.count; e.last = prev.last; if (prev.first) e.first = prev.first; else delete e.first; } saveHistory(); }
function historyEnd() { if (!histOpen) return; const h = loadHistory(), e = h[histOpen.id]; if (e) { const len = Math.max(0, Date.now() - histOpen.at); e.ms += len; if (len > (e.long || 0)) e.long = len;
  const s = Array.isArray(e.s) ? e.s : (e.s = []); s.push([Math.round(histOpen.at / 1000), Math.round(len / 1000)]); if (s.length > HIST_SESSIONS) s.splice(0, s.length - HIST_SESSIONS); saveHistory(); } histOpen = null; }
let trailerWin = null, coverWindowed = false;
function openTrailer(url, title) {
  if (!/^https?:\/\//i.test(url)) return { external: true };
  let id = null; try { const u = new URL(url); id = u.hostname.includes('youtu.be') ? u.pathname.slice(1) : u.searchParams.get('v'); } catch {}
  const direct = !id && /\.(mp4|webm|m4v|ogv|ogg)(\?|#|$)/i.test(url);
  if ((!id || !/^[\w-]{6,20}$/.test(id)) && !direct) { shell.openExternal(url).catch(e => log('trailer open', e.message)); return { external: true }; }
  if (trailerWin) { try { trailerWin.close(); } catch {} }
  const b = win ? win.getBounds() : { x: 0, y: 0, width: 1280, height: 720 };
  trailerWin = new BrowserWindow({ parent: win || undefined, modal: false, fullscreen: !!(win && win.isFullScreen()), x: b.x, y: b.y, width: b.width, height: b.height, backgroundColor: '#000000', autoHideMenuBar: true, title: 'Trailer', webPreferences: { contextIsolation: true, nodeIntegration: false, sandbox: true, partition: 'trailer' } });
  trailerWin.setMenuBarVisibility(false);
  if (id) ytLoad(trailerWin.webContents, id, { muted: false }).catch(e => log('trailer load', e.message));
  else trailerWin.loadURL('data:text/html;charset=utf-8,' + encodeURIComponent(videoPage(url))).catch(e => log('trailer video', e.message));
  { const seen = new Set([id]); let left = 2; const q = String(title || '').trim(); let busy = false;
    trailerWin.webContents.on('page-title-updated', async (e, t) => {
      if (t !== 'yt-error' || busy || !trailerWin || trailerWin.isDestroyed()) return;
      busy = true; log('Trailer failed to play:', id, q || '(no title)');
      let ids = []; try { if (q) ids = await ytclips.searchList(q, 'pc', 'PC'); } catch {}
      const next = ids.find(x => !seen.has(x));
      if (next && left-- > 0 && trailerWin && !trailerWin.isDestroyed()) { seen.add(next); busy = false; ytLoad(trailerWin.webContents, next, { muted: false }).catch(() => {}); return; }
      try { if (trailerWin && !trailerWin.isDestroyed()) trailerWin.loadURL('data:text/html;charset=utf-8,' + encodeURIComponent(errPage())); } catch {}
    }); }
  trailerWin.webContents.on('before-input-event', (e, input) => { if (input.type === 'keyDown' && (input.key === 'Escape' || input.key === 'Backspace')) { e.preventDefault(); try { trailerWin.close(); } catch {} } });
  trailerWin.webContents.setWindowOpenHandler(() => ({ action: 'deny' }));
  trailerWin.webContents.on('will-navigate', e => e.preventDefault());
  const tw = trailerWin; tw.on('closed', () => { if (trailerWin === tw) trailerWin = null;
    try { if (alive()) win.webContents.send('trailer:closed'); } catch {}
    setTimeout(() => { if (alive() && trailerWin === null && !launcher.isRunning()) win.focus(); }, 700);
    if (trailerWin === null && !launcher.isRunning()) { if (cfg && cfg.ui.homeMenu !== false && alive()) { watchShelf(); if (!shelfPadFallback) setTimeout(() => { try { padwatch.setShelfPad(false); } catch {} }, 1500); } else padwatch.stop(); } });
  try { padwatch.stop(); } catch {}
  padwatch.start('none', 900, () => {}, { home: true, backHome: false, cmdFile: path.join(app.getPath('temp'), `blackstone-pad-${process.pid}.txt`),
    onHome: () => closeTrailer(), onButton: (n, d) => { if (!d) return;
      if (n === 'a') { try { if (trailerWin && !trailerWin.isDestroyed()) trailerWin.webContents.executeJavaScript('window.__ytToggle&&window.__ytToggle()'); } catch {} return; }
      if (n === 'y') { try { if (trailerWin && !trailerWin.isDestroyed()) trailerWin.setFullScreen(!trailerWin.isFullScreen()); } catch {} return; }
      if (n === 'b' || n === 'back' || n === 'start' || n === 'home') closeTrailer(); } });
  { let n = 0; const send = () => { let ok = false; try { ok = padwatch.setShelfPad(true); } catch {} if (!ok && ++n < 15) setTimeout(send, 300); }; setTimeout(send, 200); }
  return { external: false };
}
function videoPage(url) {
  return `<!doctype html><meta charset="utf-8"><title>vid-playing</title><style>html,body{margin:0;height:100%;background:#000;overflow:hidden}video{width:100%;height:100%;object-fit:contain;background:#000}</style>
<video src="${String(url).replace(/"/g,'%22')}" autoplay controls playsinline></video>
<script>window.__vid=document.querySelector('video');window.__ytToggle=function(){try{var v=window.__vid;if(!v)return;if(v.paused)v.play();else v.pause()}catch(e){}};</script>`;
}
function errPage() {
  return `<!doctype html><meta charset="utf-8"><title>trailer-error</title><style>html,body{margin:0;height:100%;background:#05060a;color:#e8ebf4;font:600 16px/1.5 'Segoe UI',system-ui;display:grid;place-items:center;text-align:center}div{max-width:70%}small{display:block;margin-top:10px;color:#8d95a8;font-weight:400}</style>
<div><div>This trailer can&rsquo;t be played in Blackstone.</div><small>Press B on the controller (or Esc) to go back.</small></div>`;
}
function ytPage(id, o = {}) {
  const pv = { autoplay: 1, mute: o.muted === false ? 0 : 1, controls: o.preview ? 0 : 1, rel: 0, playsinline: 1, modestbranding: 1, iv_load_policy: 3, disablekb: o.preview ? 1 : 0, fs: o.preview ? 0 : 1, ...(o.preview ? { loop: 1, playlist: id } : {}) };
  const crop = o.preview ? 'top:-60px;height:calc(100% + 120px)' : 'top:0;height:100%';
  return `<!doctype html><meta charset="utf-8"><title>yt</title><style>html,body{margin:0;height:100%;overflow:hidden;background:transparent}#p{position:absolute;left:0;width:100%;${crop};border:0;opacity:0;transition:opacity .45s ease}#p.on{opacity:1}</style>
<div id="p"></div><script src="https://www.youtube.com/iframe_api"></script><script>
function onYouTubeIframeAPIReady(){window.__yt=new YT.Player('p',{videoId:${JSON.stringify(id)},host:'https://www.youtube-nocookie.com',playerVars:${JSON.stringify(pv)},
events:{onStateChange:function(e){if(e.data===1){document.getElementById('p').className='on';document.title='yt-playing';window.__ytPaused=false}else if(e.data===2)window.__ytPaused=true;else if(e.data===0)window.__ytPaused=false},onError:function(){document.title='yt-error'}}})}
window.__ytPaused=false;
window.__ytToggle=function(){try{var p=window.__yt;if(!p)return;var s=p.getPlayerState();
if(s===1){p.pauseVideo();window.__ytPaused=true}
else if(s===2){p.playVideo();window.__ytPaused=false}
else if(s===3){if(window.__ytPaused){p.playVideo();window.__ytPaused=false}else{p.pauseVideo();window.__ytPaused=true}}}catch(e){}};
setTimeout(function(){if(document.title==='yt')document.title='yt-error'},15000);</script>`;
}
const ytLoad = (wc, id, o) => wc.loadURL('data:text/html;charset=utf-8,' + encodeURIComponent(ytPage(id, o)), { baseURLForDataURL: 'https://player.blackstone.localhost/' });
let ytView = null, ytWant = null;
function ytEnsure() {
  if (ytView && !ytView.webContents.isDestroyed()) return ytView;
  const { WebContentsView } = require('electron');
  ytView = new WebContentsView({ webPreferences: { partition: 'trailer', sandbox: true, contextIsolation: true, nodeIntegration: false } });
  try { ytView.setBackgroundColor('#00000000'); } catch {}
  const wc = ytView.webContents;
  wc.setWindowOpenHandler(() => ({ action: 'deny' }));
  wc.on('will-navigate', e => e.preventDefault());
  wc.on('focus', () => { if (alive()) win.webContents.focus(); });
  wc.on('page-title-updated', (e, t) => { if (alive() && (t === 'yt-playing' || t === 'yt-error')) win.webContents.send('preview:yt', { id: ytWant, state: t.slice(3) }); });
  ytView.setVisible(false);
  win.contentView.addChildView(ytView);
  return ytView;
}
function ytBounds(r) { const z = alive() ? win.webContents.getZoomFactor() || 1 : 1; return { x: Math.round(r.x * z), y: Math.round(r.y * z), width: Math.max(1, Math.round(r.w * z)), height: Math.max(1, Math.round(r.h * z)) }; }
function ytStop() { ytWant = null; if (ytView && !ytView.webContents.isDestroyed()) { ytView.setVisible(false); ytView.webContents.loadURL('about:blank').catch(() => {}); } }
function closeTrailer() { if (!trailerWin || trailerWin.isDestroyed()) return false; try { trailerWin.close(); } catch {} return true; }
let cfg = null;
app.setPath('userData', path.join(paths.appRoot(), 'data'));
try { app.setPath('crashDumps', path.join(paths.appRoot(), 'data', 'Crashpad')); require('electron').crashReporter.start({ uploadToServer: false, compress: true }); } catch {}
const LOG = path.join(paths.appRoot(), 'data', 'blackstone.log');
const HOME_RE = (() => { const h = require('os').homedir(); return h ? new RegExp(h.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'gi') : null; })();
const privacyScrub = (() => {
  const os = require('os'), SEP = '(?:\\\\\\\\|\\\\|/|%5[cC]|%2[fF])+', esc = s => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&').replace(/ /g, '(?: |%20)');
  let user = ''; try { user = os.userInfo().username || ''; } catch {}
  const home = os.homedir() || '', rules = [];

  const alt = s => { const v = new Set([s]); for (const f of [encodeURIComponent, encodeURI]) { try { v.add(f(s)); } catch {} } return v.size > 1 ? '(?:' + [...v].map(esc).join('|') + ')' : esc(s); };
  const parts = home.split(/[\\/]+/).filter(Boolean);
  if (parts.length) rules.push([new RegExp((home.startsWith('/') ? SEP : '') + parts.map(alt).join(SEP), 'gi'), '~']);
  const seg = n => new RegExp(`(?<=${SEP})${n}(?=${SEP}|["'\\s,;)]|$)`, 'gi');
  if (user.length >= 2) rules.push([seg(alt(user)), '<user>']);
  const short = user.replace(/[^A-Za-z0-9]/g, '').slice(0, 6); if (short.length >= 2 && (user.length > 8 || /\s/.test(user))) rules.push([seg(esc(short) + '~\\d'), '<user>']);
  rules.push([new RegExp(`(userdata${SEP})\\d{3,}`, 'gi'), '$1<id>']);
  rules.push([/\b(?:10\.\d{1,3}\.\d{1,3}\.\d{1,3}|192\.168\.\d{1,3}\.\d{1,3}|172\.(?:1[6-9]|2\d|3[01])\.\d{1,3}\.\d{1,3})\b/g, '<lan ip>']);
  rules.push([/(Phone companion:) paired .*$/gm, '$1 a phone paired'], [/(Phone companion:) (?!a phone )(.{1,80}?) (asked to quit|quit|started) /g, '$1 a phone $3 ']);
  return t => { t = String(t); for (const [re, to] of rules) t = t.replace(re, to); return t; };
})();
let logChecked = false, logWrites = 0;
function log(...a) {
  try {
    if (++logWrites % 500 === 0) logChecked = false;
    if (!logChecked) { logChecked = true; fs.mkdirSync(path.dirname(LOG), { recursive: true }); try { if (fs.statSync(LOG).size > 2 * 1024 * 1024) fs.renameSync(LOG, LOG + '.old'); } catch {} }
    let line = privacyScrub(a.join(' '));
    fs.appendFileSync(LOG, `[${new Date().toISOString()}] ${line}\n`);
  } catch {}
}
process.on('uncaughtException', e => log('ERROR', e && e.stack || e));
process.on('unhandledRejection', e => log('ERROR', e && e.stack || e));
let __bootT0 = Date.now(), __bootMarks = [];
let bootWin = null, bootPct = 0;
function bootSend(p) {
  if (!bootWin || bootWin.isDestroyed()) return;
  bootPct = Math.max(bootPct, Math.min(100, p));
  try { bootWin.webContents.executeJavaScript('window.__bootSet&&window.__bootSet(' + bootPct + ')').catch(() => {}); } catch {}
}
function dropSplash(wc) {
  try { wc.executeJavaScript('window.__splashDone=true;try{var l=document.getElementById("splash");if(l)l.remove()}catch{};try{if(window.__splash&&window.__splash.worker)window.__splash.worker.terminate()}catch{}').catch(() => {}); } catch {}
}
function swapToMain() {
  if (!bootWin || bootWin.isDestroyed()) return;
  const bw = bootWin; bootWin = null;
  if (win && !win.isDestroyed()) { try { win.show(); } catch {}; try { win.webContents.setBackgroundThrottling(true); } catch {} }
  try { bw.close(); } catch {}
  setTimeout(() => { if (!bw.isDestroyed()) { try { bw.close(); } catch {} } }, 3000);
}
const bootMark = n => { __bootMarks.push(n + '@' + (Date.now() - __bootT0) + 'ms'); if (n === 'ready') bootSend(15); else if (n === 'cfg') bootSend(40); else if (n === 'subs') bootSend(55); else if (n === 'window') bootSend(92); else if (n === 'loaded') bootSend(95); };
const bootLog = () => { try { log('startup:', __bootMarks.join(' ')); } catch {} __bootMarks = []; };
log('Starting Blackstone', app.getVersion());
if (linux.isLinux) { steamdeck.init({ log }); linuxpad.init({ log }); const d = steamdeck.info(); log('Linux start:', d.deck ? 'Steam Deck' : 'PC', '| started by Steam:', d.steam, '| Game Mode:', d.gameMode, '| options:', d.flags.join(' ') || 'none'); }
const firstInstance = app.requestSingleInstanceLock();
if (!firstInstance) { log('Already running, focusing the open window'); app.quit(); }
const crumbs = [];
app.on('render-process-gone', (e, wc, d) => {
  let what = ''; try { what = alive() && wc === win.webContents ? 'the shelf' : (path.basename(String(wc.getURL() || '').split(/[?#]/)[0]) || wc.getTitle() || 'a helper page'); } catch {}
  log('Screen process stopped:', d.reason, d.exitCode, '(' + (what || 'unknown page') + ')');
  if (d.reason === 'clean-exit') return;
  if (crumbs.length) log("Shelf's last steps:", crumbs.join(' | '));
  try { const m = process.getSystemMemoryInfo(); log('Memory then: free', Math.round(m.free / 1024), 'MB of', Math.round(m.total / 1024), 'MB'); } catch {}
});
setTimeout(() => { try { const root = app.getPath('crashDumps'), all = []; const walk = d => { for (const n of fs.readdirSync(d, { withFileTypes: true })) { const f = path.join(d, n.name); if (n.isDirectory()) walk(f); else if (/\.dmp$/i.test(n.name)) all.push({ f, t: fs.statSync(f).mtimeMs }); } };
  walk(root); all.sort((a, b) => b.t - a.t).slice(10).forEach(x => { try { fs.unlinkSync(x.f); } catch {} }); } catch {} }, 60000).unref();
app.on('child-process-gone', (e, d) => log('Helper process stopped:', d.type, d.reason, d.exitCode));
process.on('exit', code => log('Exiting with code', code));
app.on('second-instance', () => { if (alive() && launcher.isRunning()) { padwatch.front(runKind === 'app'); return; }   if (alive()) { if (win.isMinimized()) win.restore(); stepIn(); try { win.setOpacity(1); } catch {} win.show(); win.focus(); } });
app.commandLine.appendSwitch('disk-cache-size', String(64 * 1024 * 1024));
app.commandLine.appendSwitch('ignore-gpu-blocklist');
app.commandLine.appendSwitch('enable-gpu-rasterization');
if (process.platform === 'win32') app.commandLine.appendSwitch('force_high_performance_gpu');
if (process.platform === 'win32') app.commandLine.appendSwitch('disable-features', 'CalculateNativeWinOcclusion');
if (process.platform === 'win32') app.commandLine.appendSwitch('disable-direct-composition-video-overlays');
protocol.registerSchemesAsPrivileged([{ scheme: 'bsfile', privileges: { standard: true, secure: true, supportFetchAPI: true, corsEnabled: true, stream: true, bypassCSP: false } }]);
let rootsCache = null, rootsCfg = null;
function allowedRoots() {
  if (rootsCache && rootsCfg === cfg) return rootsCache;
  rootsCfg = cfg; return (rootsCache = computeRoots());
}
function computeRoots() {
  if (!library._cacheSet) { library.setCacheRoot(path.join(app.getPath('userData'), 'library')); library._cacheSet = true; }
  const roots = [path.join(paths.appRoot(), 'themes'), path.join(paths.appRoot(), 'Custom themes'), path.join(app.getPath('userData'), 'custom-theme-cache'), icons.folder(), ...library.roots()].filter(Boolean);
  for (const s of Object.values(cfg.systems)) { roots.push(...(s.romDirs || [])); if (s.artDir) roots.push(paths.expand(s.artDir)); }
  roots.push(path.join(app.getPath('userData'), 'stremio-art'), path.join(app.getPath('userData'), 'commercials'));
  if (paths.artLibrary()) roots.push(paths.artLibrary());

  try { const p3 = cfg.systems.ps3 && cfg.systems.ps3.emulator; if (p3) roots.push(path.join(path.dirname(emuPath(p3)), 'dev_hdd0', 'home')); } catch {}
  roots.push(path.join(app.getPath('userData'), 'trophy-packs'));
  roots.push(path.join(app.getPath('userData'), 'more-shots'));
  if (artstudio.cacheDir()) roots.push(artstudio.cacheDir());
  if (manualstudio.cacheDir()) roots.push(manualstudio.cacheDir());
  if (cfg.steam.path) roots.push(path.join(steamMain || steamRoot(cfg.steam.path) || cfg.steam.path, 'appcache', 'librarycache'), path.join(app.getPath('userData'), 'steam-art'));
  roots.push(path.join(app.getPath('userData'), 'steam-art'), path.join(app.getPath('userData'), 'pc-covers'), path.join(app.getPath('userData'), 'pc-cover-cache'));
  return roots.filter(Boolean).map(r => { r = path.resolve(r).toLowerCase(); return r.endsWith(path.sep) ? r : r + path.sep; });
}
const MIME = { pdf: 'application/pdf', png: 'image/png', jpg: 'image/jpeg', jpeg: 'image/jpeg', webp: 'image/webp', svg: 'image/svg+xml', gif: 'image/gif', mp4: 'video/mp4', m4v: 'video/mp4', m4a: 'audio/mp4', webm: 'video/webm', mov: 'video/quicktime', glb: 'model/gltf-binary', gltf: 'model/gltf+json', bin: 'application/octet-stream', json: 'application/json' };
const THUMB_EXT = /\.(jpe?g|png)$/i;
let thumbQ = Promise.resolve();
const thumbTurn = () => { const p = thumbQ.then(() => new Promise(r => setTimeout(r, 4))); thumbQ = p; return p; };
let thumbTmpN = 0, thumbHelperFails = 0;
const thumbOriginal = new Set(), thumbBusy = new Map();
function thumbFor(file, stat, h) {
  const key = file + '|' + Math.floor(stat.mtimeMs) + '|' + stat.size + '|' + h;
  if (thumbOriginal.has(key)) return Promise.resolve(null);
  if (thumbBusy.has(key)) return thumbBusy.get(key);
  const p = (async () => {
    const dir = path.join(app.getPath('userData'), 'thumbs');
    const out = path.join(dir, crypto.createHash('sha1').update(file + '|' + Math.floor(stat.mtimeMs) + '|' + h).digest('hex').slice(0, 24) + '.jpg');
    try { return await fs.promises.readFile(out); } catch {}

    const sz = await spreads.sizeOfAsync(file);  if (sz && sz[1] <= h * 1.2) { if (thumbOriginal.size > 5000) thumbOriginal.clear(); thumbOriginal.add(key); return null; }
    let img = null;
    if (process.platform === 'win32' && sz) { try { img = await nativeImage.createThumbnailFromPath(file, { width: Math.max(1, Math.round(sz[0] * h / sz[1])), height: h }); if (img && img.getSize().height < h * .9) img = null;  } catch { img = null; } }


    let buf = null;
    if (process.platform !== 'win32' && sz && sz[1] > 0 && thumbHelperFails < 3) { const r = await helperJob('img-tools.html', async () => { const b = await fs.promises.readFile(file); return { data: new Uint8Array(b.buffer, b.byteOffset, b.length), mode: 'shrink', w: Math.max(1, Math.round(sz[0] * h / sz[1])) }; }, 15000, false, 'thumbs');
      const m = !r.err && /^data:image\/jpeg;base64,(.+)$/.exec(String((r.pages || [])[0] || '')); if (m) buf = Buffer.from(m[1], 'base64'); else if (r.err && /timed out|gone|did not load/.test(r.err) && ++thumbHelperFails >= 3) log('thumbnails: the image window keeps failing (' + r.err + '), scaling them here from now on'); }
    if (!buf) {
    if (!img || img.isEmpty()) await thumbTurn();
    if (!img || img.isEmpty()) { img = nativeImage.createFromPath(file); const s2 = img.isEmpty() ? null : img.getSize(); if (!s2 || s2.height <= h * 1.2) { if (thumbOriginal.size > 5000) thumbOriginal.clear(); thumbOriginal.add(key); return null; }  img = img.resize({ height: h, quality: 'best' }); }
    buf = img.toJPEG(90); }
    const tmp = out + '.' + process.pid + '-' + (++thumbTmpN) + '.tmp';
    fs.promises.mkdir(dir, { recursive: true }).then(() => fs.promises.writeFile(tmp, buf)).then(() => fs.promises.rename(tmp, out)).catch(() => { fs.promises.unlink(tmp).catch(() => {}); });
    return buf;
  })().finally(() => thumbBusy.delete(key));
  thumbBusy.set(key, p); return p;
}
async function serveFile(request) {
  try {
    const u = new URL(request.url);
    const file = path.resolve(decodeURIComponent(u.pathname.replace(/^\//, '')));
    const lower = file.toLowerCase();
    if (!allowedRoots().some(r => lower.startsWith(r)) && !previewOk.has(lower) && !lower.startsWith(path.join(app.getPath('userData'), 'previews').toLowerCase() + path.sep)) return new Response('Not allowed', { status: 403 });
    const stat = await fs.promises.stat(file);
    const type = MIME[path.extname(file).slice(1).toLowerCase()] || 'application/octet-stream';
    const cors = { 'Access-Control-Allow-Origin': '*', 'Content-Type': type, 'Accept-Ranges': 'bytes', 'Cache-Control': 'max-age=3600' };
    const th = +u.searchParams.get('t');
    if (th >= 64 && th <= 4096 && THUMB_EXT.test(file)) { const b = await thumbFor(file, stat, Math.round(th)).catch(() => null); if (b) return new Response(b, { headers: { ...cors, 'Content-Type': 'image/jpeg', 'Content-Length': String(b.length) } }); }


    if (stat.size <= 24 * 1024 * 1024 && !request.headers.get('range')) {
      return new Response(await fs.promises.readFile(file), { headers: { ...cors, 'Content-Length': String(stat.size) } });
    }
    const headers = {}; const range = request.headers.get('range'); if (range) headers.Range = range;
    const r = await net.fetch(url.pathToFileURL(file).toString(), { headers, bypassCustomProtocolHandlers: true });
    const h = {}; r.headers.forEach((v, k) => { h[k] = v; }); Object.assign(h, { 'Access-Control-Allow-Origin': '*', 'Content-Type': type, 'Accept-Ranges': 'bytes' });
    return new Response(r.body, { status: r.status, headers: h });
  } catch (e) {
    log('bsfile', e && e.message);
    return new Response('Not found', { status: 404 });
  }
}
const artVer = new Map();
let libGen = 0;
function artBump(p) { const k = path.resolve(p).toLowerCase(); artVer.set(k, Math.max(Date.now(), (artVer.get(k) || 0) + 1)); libGen++; }
function fileUrl(p) { if (!p) return null; const v = artVer.get(path.resolve(p).toLowerCase()); return 'bsfile://local/' + encodeURIComponent(p) + (v ? '?v=' + v : ''); }
function gameFile(systemId, file) {
  const sc = cfg.systems[systemId]; if (!sc) throw new Error('Unknown system.');
  const f = path.resolve(String(file || '')).toLowerCase();
  if (!(sc.romDirs || []).some(d => paths.inDir(f, d)) && !paths.inDir(f, rommDir(systemId))) throw new Error('That game is not in a games folder.');
  return { sc, file: String(file) };
}
function createWindow() {
  win = new BrowserWindow({
    width: 1600, height: 900, ...(seamless.savedBounds() || startBounds()),
    fullscreen: !WINDOWED && seamless.startFullscreen(cfg.ui.startFullscreen),
    backgroundColor: '#07070c',
    show: false,
    autoHideMenuBar: true,
    title: 'Blackstone',
    webPreferences: { preload: path.join(__dirname, 'preload.js'), contextIsolation: true, nodeIntegration: false, sandbox: true }
  });
  win.once('ready-to-show', () => { bootMark('window'); bootLog(); if (alive() && !win.isVisible() && !(bootWin && !bootWin.isDestroyed())) win.show(); });
  if (bootWin && !bootWin.isDestroyed()) { try { win.webContents.setBackgroundThrottling(false); } catch {} }
  setTimeout(() => { if (alive() && !win.isVisible() && !(bootWin && !bootWin.isDestroyed())) win.show(); }, 4000);
  win.loadFile(path.join(__dirname, 'renderer', 'index.html'), bootWin && !bootWin.isDestroyed() ? { query: { boot: '1' } } : {});
  win.webContents.once('did-finish-load', () => { bootMark('loaded'); bootLog(); if (bootWin && !bootWin.isDestroyed()) dropSplash(win.webContents); });
  win.webContents.setWindowOpenHandler(() => ({ action: 'deny' }));

  try { let hungAt = 0; win.on('unresponsive', () => { hungAt = Date.now(); log('The screen stopped answering (last:', lastWhat() + ')'); }); win.on('responsive', () => { if (hungAt) log('The screen answers again after', Date.now() - hungAt, 'ms'); hungAt = 0; }); } catch {}
  win.webContents.on('did-finish-load', () => { scaleSent = ''; applyScale(); });


  win.webContents.on('context-menu', (e, p) => { if (!p || !p.isEditable) return;
    try { const { Menu } = require('electron'), f = p.editFlags || {};
      Menu.buildFromTemplate([{ role: 'cut', enabled: !!f.canCut }, { role: 'copy', enabled: !!f.canCopy }, { role: 'paste', enabled: !!f.canPaste }, { type: 'separator' }, { role: 'selectAll', enabled: !!f.canSelectAll }]).popup({ window: win }); } catch {} });
  try { win.on('resize', applyScaleSoon); win.on('moved', applyScaleSoon); } catch {}
  try { screen.on('display-metrics-changed', applyScaleSoon); } catch {}
  win.webContents.on('will-navigate', e => e.preventDefault());



  const crashes = []; win.webContents.on('render-process-gone', (e, d) => {
    if (!d || d.reason === 'clean-exit') return; log('Screen process gone:', d.reason, 'code', d.exitCode);  const now = Date.now(); while (crashes.length && now - crashes[0] > 120000) crashes.shift(); crashes.push(now);
    if (crashes.length > 3) { log('Screen crashed again: not reloading'); return; }
    const w0 = win, again = () => { if (win !== w0 || !alive()) return; if (launcher.isRunning()) { setTimeout(again, 2000); return; } log('Reloading the screen after a crash'); win.reload(); };
    setTimeout(again, 600);
  });
  win.on('closed', () => { log('Quit: the Blackstone window was closed'); win = null; app.quit(); });


  for (const ev of ['blur', 'leave-full-screen', 'minimize', 'hide']) win.on(ev, () => taskbarLeave(ev));
  win.on('blur', () => { try { if (coverTimer || quitCover) coverFullSize(); } catch {} });
  seamless.trackWindow(win);
}
function taskbarLeave(ev) {
  if (!tbHidden || launcher.isRunning() || launching) return;
  if (ev !== 'blur') { taskbarShow('left the shelf: ' + ev); return; }
  setTimeout(() => {
    if (!tbHidden || launcher.isRunning() || launching) return;
    const f = BrowserWindow.getFocusedWindow();
    if (f && !f.isDestroyed()) { if (f !== win && !f.bsTbWatch) { f.bsTbWatch = true; f.on('blur', () => taskbarLeave('blur')); } return; }
    taskbarShow('left the shelf: blur');
  }, 60);
}
const alive = () => win && !win.isDestroyed();
function coverForQuit() {
  markEvent('coverForQuit'); quitAt = Date.now(); quitSeq++; seamless.mark('quit: cover up');
  if (!alive()) return;
  taskbarHide();

  if (coverTimer) { clearInterval(coverTimer.keep); clearTimeout(coverTimer); coverTimer = null; }
  try { win.webContents.send('run:quitting'); } catch {}
  try {
    if (win.isMinimized()) win.restore();


    try { win.setOpacity(1); } catch {}
    win.setAlwaysOnTop(true, 'screen-saver'); if (!win.isVisible()) win.showInactive(); win.moveTop();
    padwatch.cover(true);


    clearQuitCover();
    const started = Date.now();
    quitCover = setInterval(() => {
      try {


        if (!alive() || !launcher.isRunning()) { clearQuitCover(); if (alive() && !launcher.isRunning()) { try { win.setAlwaysOnTop(false); } catch {} } return; }
        if (Date.now() - started > 11000) {
          clearQuitCover(); log('Quit: the game is still running, returning to it'); pendingPower = null; quitAt = 0;
          if (tbHidden) { tbHidden = false; try { fs.unlinkSync(tbMark()); } catch {} padwatch.taskbar(true); }
          win.setAlwaysOnTop(false); padwatch.cover(false); stepAside(); if (!padwatch.isRunning() && lastPadOpts) watchPad(lastPadOpts); padwatch.front(); setTimeout(() => { if (launcher.isRunning()) padwatch.front(); }, 1500); return;
        }
        win.setAlwaysOnTop(true, 'screen-saver'); win.moveTop(); coverFullSize();
      } catch {}
    }, 100);
  } catch {}
}
let quitCover = null, quitAt = 0, quitSeq = 0;
function coverFullSize() {
  try { if (!alive() || !win.isFullScreen()) return; const b = win.getBounds(), d = screen.getDisplayMatching(b).bounds;
    const over = 16;
    const want = { x: d.x - over, y: d.y - over, width: d.width + over * 2, height: d.height + over * 2 };
    if (b.x !== want.x || b.y !== want.y || b.width !== want.width || b.height !== want.height) win.setBounds(want); } catch {}
}
function clearQuitCover() { if (quitCover) { clearInterval(quitCover); quitCover = null; } goneCover = false; }
let tbHidden = false;
const tbMark = () => path.join(app.getPath('userData'), 'taskbar-hidden');
const tbWanted = () => process.platform === 'win32' && cfg.ui.hideTaskbar !== false && !seamless.windowMode();
async function taskbarHide() {
  if (!tbWanted()) return;

  if (tbHidden) { try { if (!fs.existsSync(tbMark())) { fs.writeFileSync(tbMark(), String(Date.now())); padwatch.taskbarGuard(process.pid, tbMark()); } } catch {} return; }
  tbHidden = true; try { fs.writeFileSync(tbMark(), String(Date.now())); padwatch.taskbarGuard(process.pid, tbMark()); } catch {}
  const t0 = Date.now(); const ok = await padwatch.taskbar(false); log('Taskbar hidden for the game', ok ? `(${Date.now() - t0} ms)` : '(no answer)');
}
function taskbarBack(focused) {
  if (!tbHidden || launcher.isRunning() || launching) return;
  if (focused && alive() && win.isFullScreen() && win.isVisible() && !win.isMinimized()) { log('Taskbar stays hidden while the fullscreen shelf is in front'); return; }
  taskbarShow('back on the shelf');
}
function taskbarShow(why) {
  if (!tbHidden) return; tbHidden = false; try { fs.unlinkSync(tbMark()); } catch {}
  padwatch.taskbar(true).then(() => log('Taskbar back' + (why ? ' (' + why + ')' : '')));

  setTimeout(() => { if (!tbHidden) padwatch.taskbar(true); }, 400);
}
let goneCover = false;
function onGameWindow(back) {
  if (!back) {
    if (!launcher.isRunning() || quitCover || coverTimer || homemenu.isOpen()) return;
    log('Game window closed, the emulator still running: covering the screen until it exits'); coverForQuit(); goneCover = true; seamless.windowGone(); return;
  }
  if (!goneCover || !quitCover || !launcher.isRunning()) return;
  log('Game window back: stepping aside again'); clearQuitCover(); quitAt = 0;
  try { win.setAlwaysOnTop(false); } catch {} padwatch.cover(false); stepAside(); padwatch.front();
}
function stepAside() {

  if (linux.isLinux) { try { win.webContents.send('run:aside', true); } catch {} try { win.hide(); } catch {} return; }
  try { win.setOpacity(0); } catch {}
  try { win.setIgnoreMouseEvents(true); } catch {}
  try { win.setFocusable(false); } catch {}
  try { win.webContents.send('run:aside', true); } catch {}
}
function stepIn() {
  try { win.setFocusable(true); } catch {}
  try { win.setIgnoreMouseEvents(false); } catch {}
  try { win.webContents.send('run:aside', false); } catch {}
}
function liftCover() {
  const t = coverTimer; if (!t || !t.lift) return;
  seamless.mark('window up');
  const wait = Math.max(350, (t.minMs || 800) - (Date.now() - t.at));
  setTimeout(() => { if (coverTimer === t) { log('game window ready: lifting the loading screen'); t.lift(); } }, wait);
}
let backKeep = null;
function bringBack() {
  markEvent('bringBack'); backAt = Date.now();
  if (!alive()) return;
  if (win.isMinimized()) win.restore();
  stepIn();
  if (!win.isVisible()) win.show();
  try { win.setOpacity(1); } catch {}
  win.setAlwaysOnTop(true);
  win.focus();

  try { const b = win.getNativeWindowHandle(); padwatch.focusWindow(b.length >= 8 ? b.readBigUInt64LE(0).toString() : String(b.readUInt32LE(0))); } catch (e) { log('focus handoff', e.message); }



  clearInterval(backKeep); const t0 = Date.now();
  backKeep = setInterval(() => {
    if (!alive() || launcher.isRunning()) { clearInterval(backKeep); backKeep = null; return; }
    const el = Date.now() - t0, focused = win.isFocused();
    if ((focused && el > 400) || el > 5000) {
      clearInterval(backKeep); backKeep = null; seamless.mark('shelf back'); try { win.setAlwaysOnTop(false); win.moveTop(); } catch {}
      if (!focused) log('Back on the shelf without the focus (Windows refused it)');
      taskbarBack(focused);
      return; }
    try { if (!win.isAlwaysOnTop()) win.setAlwaysOnTop(true); win.moveTop(); } catch {}
  }, 100);

  const paint = () => { try { if (alive() && !launcher.isRunning()) win.webContents.invalidate(); } catch {} };
  paint(); setTimeout(paint, 300); setTimeout(paint, 1200);
}
let coverTimer = null;
function coverWhileStarting(seconds) {
  if (coverTimer && coverTimer.keep) clearInterval(coverTimer.keep);
  clearTimeout(coverTimer);
  if (!win || !(seconds > 0)) return 0;
  seamless.mark('cover up');

  const wasWindowed = !win.isFullScreen();
  if (wasWindowed) { try { win.setFullScreen(true); } catch {} }
  coverWindowed = wasWindowed;
  win.setAlwaysOnTop(true, 'screen-saver');
  padwatch.cover(true);

  const t0 = Date.now(); let lastTop = 0;
  const keep = setInterval(() => { try { if (!alive() || !coverTimer) return; coverFullSize(); const now = Date.now(); if (now - t0 > 2500 && now - lastTop < 1000) return; lastTop = now; if (!win.isAlwaysOnTop()) win.setAlwaysOnTop(true, 'screen-saver'); win.moveTop(); homemenu.raise(); } catch {} }, 100);
  const lift = () => {
    if (!coverTimer) return; clearTimeout(coverTimer);
    coverTimer = null; clearInterval(keep);
    if (!alive()) return;


    if (!launcher.isRunning()) { if (wasWindowed) { try { win.setFullScreen(false); } catch {} coverWindowed = false; } return; }
    win.webContents.send('run:ready');


    if (tbHidden) { try { fs.unlinkSync(tbMark()); } catch {} }
    const qs = quitSeq;
    setTimeout(() => {
    if (!alive() || !launcher.isRunning() || qs !== quitSeq) return;


    if (tbHidden && quitSeq === qs) { tbHidden = false; try { fs.unlinkSync(tbMark()); } catch {} padwatch.taskbar(true).then(() => log('Taskbar back for the game (Windows keeps it behind a fullscreen game)')); }
    padwatch.cover(false);
    win.setAlwaysOnTop(false);




    padwatch.front();

    stepAside(); seamless.mark('cover down');
    homemenu.ready(); setTimeout(() => { if (launcher.isRunning()) { padwatch.front(); homemenu.raise(); } }, 1500);
    }, 300);
  };

  coverTimer = setTimeout(lift, seconds * 1000);
  coverTimer.keep = keep; coverTimer.lift = lift; coverTimer.at = Date.now();
  return seconds;
}
function watchPad(opts) {
  opts = opts || {}; lastPadOpts = opts;

  try { if (alive()) { const b = win.getNativeWindowHandle(); padwatch.setSelf(b.length >= 8 ? b.readBigUInt64LE(0).toString() : String(b.readUInt32LE(0))); } } catch {}
  const home = cfg.ui.homeMenu !== false && !!opts.home;
  if (cfg.ui.quitCombo === false && !(opts.mouse || opts.fullscreenKey || home)) return;

  const combo = cfg.ui.quitCombo === false ? null : (cfg.ui.quitComboKeys || 'l3+r3');
  padwatch.start(combo || 'none', 900, () => { log('Quit combo: closing', launcher.isRunning() ? 'emulator' : 'nothing'); if (launcher.isRunning()) coverForQuit(); closeGame(); },
    { ...opts, home, nin: true, taskbarHidden: tbHidden, onWindow: opts.appPid ? onGameWindow : undefined, cmdFile: path.join(app.getPath('temp'), `blackstone-pad-${process.pid}.txt`), onHome: kind => { homemenu.setMeta({ glyphs: kind || shelfGlyphs });  Promise.resolve(homemenu.open()).catch(e => log('home menu', e && e.message)); }, onButton: (b, d) => homemenu.button(b, d), isMenuOpen: () => homemenu.isOpen(), onFullscreen: opts.appPid ? liftCover : undefined,
      keepUp: () => launcher.isRunning() && !quitCover });
}
function flatpakFix(l) {
  if (!linux.isLinux || !l || !l.exe || !l.rom) return '';
  const m = /\/flatpak\/exports\/bin\/([\w.-]+)$/.exec(l.exe); if (!m) return '';
  const home = require('os').homedir(); let rom = path.resolve(l.rom); try { rom = fs.realpathSync(rom); } catch {}
  if (rom.startsWith(home + '/')) return '';
  const top = (/^(\/run\/media\/[^/]+\/[^/]+|\/run\/media\/[^/]+|\/media\/[^/]+\/[^/]+|\/mnt\/[^/]+)/.exec(rom) || [])[1] || path.dirname(rom);
  return `flatpak override --user --filesystem='${top.replace(/'/g, "'\\''")}' ${m[1]}`;
}
function onExit(info) {
  linuxpad.end();
  markEvent('game exited'); seamless.mark('game ended'); clearQuitCover(); wiimote.resume();
  taskbarHide();


  const quick = !!(info && !info.failedToStart && info.code !== -1 && !quitAt && runKind === 'game' && lastLaunch && info.ms < 5000);
  if (quick) { const def = CONSOLES.find(c => c.id === lastLaunch.systemId); info = { ...info, quick: true, emulatorName: (def && def.emulatorName) || 'The emulator', flatpakFix: flatpakFix(lastLaunch) }; log('Emulator closed right away:', info.emulatorName, 'code', info.code, info.ms + ' ms'); }
  if (quitAt) { log('game closed', Date.now() - quitAt, 'ms after Quit' + (Date.now() - quitAt > 2400 ? ' (had to be forced)' : '')); quitAt = 0; }
  padwatch.stop(); homemenu.end(); if (info && (info.failedToStart || info.quick)) historyUndo(); else historyEnd();
  if (coverTimer && coverTimer.keep) clearInterval(coverTimer.keep);

  if (coverWindowed && alive()) { try { win.setFullScreen(false); } catch {} coverWindowed = false; }

  if (lastLaunch && ra.enabled() && ra.CONSOLE_ID[lastLaunch.systemId]) {
    const since = (Date.now() - lastLaunch.at) / 60000 + 2;
    setTimeout(() => ra.recent(since).then(list => { if (list.length && alive()) win.webContents.send('ra:unlocks', list); }).catch(e => log('RA recent', e.message)), 4000);
  }
  lastLaunch = null;
  clearTimeout(coverTimer); coverTimer = null;
  bringBack(); if (cfg.ui.homeMenu === false) focusOnlyHelper();

  if (alive()) win.webContents.send('run:exited', info);
  if (pendingPower) { const p = pendingPower; pendingPower = null; if (Date.now() - p.at < 20000) { setTimeout(() => powerAction(p.kind), 800); setTimeout(() => { if (alive() && !launcher.isRunning()) watchShelf(); }, 15000); return; }  log('Power: dropped a stale', p.kind); }
  setTimeout(watchShelf, 1500);
}
function coverDeadline(seconds) {
  const t = coverTimer; if (!t || !t.lift || !(seconds > 0)) return;
  clearTimeout(t); const n = setTimeout(t.lift, seconds * 1000);
  Object.assign(n, { keep: t.keep, lift: t.lift, at: t.at, minMs: t.minMs }); coverTimer = n;
}
function coverWaitOnly() {
  const t = coverTimer; if (!t || !t.lift) return;
  clearTimeout(t); const n = setTimeout(() => {}, 2147483647);
  Object.assign(n, { keep: t.keep, lift: t.lift, at: t.at, minMs: t.minMs }); coverTimer = n;
}
function coverHold(seconds) {
  const t = coverTimer; if (!t || !t.lift || !(seconds > 0)) return;
  clearTimeout(t); const n = setTimeout(t.lift, seconds * 1000);
  Object.assign(n, { keep: t.keep, lift: t.lift, at: Date.now(), minMs: t.minMs }); coverTimer = n;
}
function historyTrack(id) { histOpen = { id: String(id).slice(0, 1024), at: Date.now(), prev: null }; }
function watchGaveUp() {
  clearQuitCover(); padwatch.stop(); homemenu.end(); linuxpad.end();
  if (coverTimer) { clearInterval(coverTimer.keep); clearTimeout(coverTimer); coverTimer = null; }
  if (coverWindowed && alive()) { try { win.setFullScreen(false); } catch {} coverWindowed = false; }
  padwatch.cover(false); bringBack();
  if (alive()) win.webContents.send('run:watchGaveUp');
  setTimeout(() => { if (!launcher.isRunning()) watchShelf(); }, 1500);
}
let lagAt = Date.now(), lastEvent = 'start', lastAt = 0, lastCall = '', callAt = 0;
const hms = t => new Date(t).toISOString().slice(11, 19);
const markEvent = e => { lastEvent = e; lastAt = Date.now(); };
const markCall = n => { lastCall = n; callAt = Date.now(); };
const lastWhat = () => (lastAt ? lastEvent + ' @' + hms(lastAt) : lastEvent) + (lastCall ? ', last call: ' + lastCall + ' @' + hms(callAt) : '');
setInterval(() => { const now = Date.now(), lag = now - lagAt - 100; lagAt = now; if (lag > 250) log('freeze watch: main process blocked', lag, 'ms (last:', lastWhat() + ')'); }, 100).unref();
app.on('child-process-gone', (e, d) => { if (!d || d.reason === 'clean-exit') return; log('Helper process gone:', d.type, d.reason, 'code', d.exitCode, d.serviceName || d.name || '');


  if (d.type === 'GPU') for (const ms of [1500, 4000]) setTimeout(() => { try { if (alive() && !launcher.isRunning()) { win.webContents.invalidate(); win.webContents.send('gpu:back'); } } catch {} }, ms); });
setInterval(() => { try { let all = 0, gpu = 0, screen = 0; for (const p of app.getAppMetrics()) { const k = ((p.memory && p.memory.workingSetSize) || 0) / 1024; all += k; if (p.type === 'GPU') gpu += k; else if (p.type === 'Tab') screen += k; }
  log('Memory:', Math.round(all), 'MB in all (screens', Math.round(screen), 'MB, graphics', Math.round(gpu), 'MB, main', Math.round(process.memoryUsage().rss / 1048576), 'MB)'); } catch {} }, 15 * 60e3).unref();
let iconLateT = null;
function iconQuick(exe) {
  const p = icons.iconFor(emuPath(exe)); let late = false, t;
  return Promise.race([p.then(v => { clearTimeout(t); return v; }), new Promise(r => { t = setTimeout(() => { late = true; r(null); }, 2500); })])
    .finally(() => { if (late) p.then(v => { if (v && !iconLateT) iconLateT = setTimeout(() => { iconLateT = null; if (alive()) win.webContents.send('library:changed', { icons: 1 }); }, 1000); }).catch(() => {}); });
}
const STORE_SRC = new Set(['epic', 'gog', 'ubisoft', 'ea', 'xbox']);
async function buildLibrary() {
  const shelves = [];

  if (rommOn() && !rommLib) await rommLoad();
  if (rommOn() && !rommSyncedOnce) { rommSyncedOnce = true; rommSync(20000); }
  for (const def of CONSOLES) {
    const sc = cfg.systems[def.id];
    if (!sc || !sc.enabled) continue;
    await new Promise(r => setImmediate(r));
    if (!sc.emulator && !(sc.romDirs || []).length) continue;
    markEvent('scan ' + def.id);
    if (def.id === 'x360') { let t; try { await Promise.race([x360.ensureDb(), new Promise(r => { t = setTimeout(r, 15000); })]); } catch {} finally { clearTimeout(t); } }


    const games = []; let t0 = Date.now();
    for (const g of await scanSystemAsync(def, sc)) { if (Date.now() - t0 > 25) { await new Promise(r => setImmediate(r)); t0 = Date.now(); }
      games.push({ ...g, info: moreShotsInfo(def.id, g, covers.gameInfo(def.id, g.title)), manualMiss: manualMiss(def.id, g), art: { front: fileUrl(g.art.front), hero: fileUrl(g.art.hero), back: fileUrl(g.art.back), madeBack: g.art.madeBack || undefined, spine: fileUrl(g.art.spine), madeSpine: g.art.madeSpine || undefined, disc: fileUrl(g.art.disc), logo: fileUrl(g.art.logo), manual: def.id === 'wiiu' ? await withCoverAsync(def.id, g, (g.art.manual || []).map(fileUrl))  : (g.art.manual || []).map(fileUrl), manualPdf: fileUrl(g.art.manualPdf) } }); }

    for (const g of rommGames(def.id, games)) games.push(g);
    if (games.length && arcadenames.SYSTEMS.has(def.id) && !arcadenames.ready()) arcadenames.fetchNames().then(ok => { if (ok && alive()) win.webContents.send('library:changed', { arcade: 1 }); });
    shelves.push({ id: def.id, kind: 'console', name: def.name, emulatorName: def.emulatorName, hasEmulator: !!sc.emulator && paths.isFile(emuPath(sc.emulator)) , emulator: sc.emulator, emulatorIcon: fileUrl(await iconQuick(sc.emulator)), gameArgs: sc.gameArgs, bootOnLaunch: sc.bootOnLaunch !== false, useIpl: def.id === 'gc' && !!sc.useIpl, insertAnim: sc.insertAnim !== false, games });
  }
  let pcShelf = [];



  const steamUp = !cfg.steam.enabled || !cfg.steam.path || await steamAnswers(cfg.steam.path, log);
  if (steamUp && cfg.steam.enabled && !steamRoot(cfg.steam.path) && !steamLooked) { steamLooked = true;
    try { const p = await findSteam(); if (p && steamRoot(p)) { steamAuto = p; cfg = persistCfg(config.normalize({ ...cfg, steam: { ...cfg.steam, path: p } })); log('Steam: found it, set as the Steam folder'); } else log('Steam: not found (not in the registry or the usual folders); choose its folder in Settings → PC games'); } catch (e) { log('Steam: looking for it failed', e.message); } }


  const steamGiven = steamUp && cfg.steam.enabled && steamRoot(cfg.steam.path);
  if (steamGiven && !isMainSteam(steamGiven) && steamMain === undefined) { steamMain = null; try { const p = await findSteam(); if (p && steamRoot(p) && isMainSteam(steamRoot(p))) { steamMain = p; log('Steam: the folder set is a library; using Steam\'s own folder for the list of libraries'); } } catch {} }
  if (steamUp && cfg.steam.enabled && cfg.steam.path) {

    pcShelf = (await scanSteamSafe(cfg.steam.path, { hideTools: cfg.steam.hideTools !== false, log, mainPath: steamMain || '' })).map(g => { const l = steamart.local(g.appid); const sinfo = steamart.gameInfo(g.appid) || {}, lb = covers.gameInfoAny(g.title) || {}; return { ...g, port: !!(cfg.games && cfg.games[g.id] && cfg.games[g.id].port), ...(ownTitle(g.id) ? { title: ownTitle(g.id), fileTitle: g.title } : {}), info: { ...sinfo, ...lb, logo: lb.logo || sinfo.logo || undefined, video: (() => { const ct = pcCfgTrailer(g.id); return ct !== undefined ? (ct || undefined) : (lb.video || sinfo.video || undefined); })() }, art: { front: fileUrl(pccovers.cover(g.id, 'front') || g.art.front || l.front), back: fileUrl(pccovers.cover(g.id, 'back')), spine: fileUrl(pccovers.cover(g.id, 'spine')), disc: fileUrl(pccovers.cover(g.id, 'disc')), logo: fileUrl(pccovers.cover(g.id, 'logo')), hero: fileUrl(g.art.hero || l.hero) } }; });
  }



  const pc = cfg.pc || {}, epic = [], mine = [];
  if (pc.epic !== false) try { epic.push(...pcgames.epicGames()); } catch (e) { log('Epic library', e.message); }

  try { epic.push(...await pcgames.storeGames(pc)); } catch (e) { log('PC stores', e.message); }
  if (pc.quiver !== false) try { mine.push(...pcgames.quiverGames(pc.quiverPath)); } catch (e) { log('Quiver library', e.message); }
  try { mine.push(...pcgames.customGames(pc.custom)); } catch (e) { log('Custom games', e.message); }
  for (const g of [...epic, ...mine]) { const t = ownTitle(g.id); if (t) { g.fileTitle = g.title; g.title = t; } }
  pcgames.remember([...epic, ...mine]);


  const pcGame = g => { const sid = STORE_SRC.has(g.source) ? pcgames.steamIdOf(g.title) : null, l = sid ? steamart.local(sid) : {}; const sinfo = sid ? steamart.gameInfo(sid) : null; const lb = covers.gameInfoAny(g.title);
    return { kind: 'steam', source: g.source, id: g.id, title: g.title, port: !!(cfg.games && cfg.games[g.id] && cfg.games[g.id].port), ...((sinfo || lb || (cfg.games && cfg.games[g.id] && (cfg.games[g.id].video || cfg.games[g.id].trailer))) ? { info: { ...(sinfo || {}), ...(lb || {}), logo: (sinfo && sinfo.logo) || (lb && lb.logo) || undefined, video: (() => { const ct = pcCfgTrailer(g.id); return ct !== undefined ? (ct || undefined) : ((lb && lb.video) || (sinfo && sinfo.video) || undefined); })() } } : {}), art: { front: fileUrl(pccovers.cover(g.id, 'front') || l.front), back: fileUrl(pccovers.cover(g.id, 'back')), spine: fileUrl(pccovers.cover(g.id, 'spine')), disc: fileUrl(pccovers.cover(g.id, 'disc')), hero: fileUrl(l.hero), icon: g.icon || undefined, logo: fileUrl(pccovers.cover(g.id, 'logo')) } }; };


  const { toPc, onCustom } = pcgames.placeCustom(shelves, mine, CONSOLES, pcGame);
  if (epic.length || toPc.length) pcShelf = pcShelf.concat([...epic, ...toPc].map(pcGame)).sort((a, b) => String(a.title).localeCompare(String(b.title), undefined, { sensitivity: 'base' }));
  if (pcShelf.length) shelves.push({ id: 'pc', kind: 'steam', name: 'PC', games: pcShelf });
  if (onCustom.length) shelves.push({ id: 'custom', kind: 'steam', name: 'PC PORTS & RECOMPS', games: onCustom.map(pcGame).sort((a, b) => String(a.title).localeCompare(String(b.title), undefined, { sensitivity: 'base' })) });
  const apps = [];
  for (const a of APPS) { const c = cfg.apps[a.id]; if (!c || !c.enabled || !c.path) continue; apps.push({ kind: 'app', id: 'app-' + a.id, appId: a.id, title: a.name, path: c.path, art: { icon: fileUrl(await iconQuick(c.path)) } }); }
  if (apps.length) shelves.push({ id: 'media', kind: 'apps', name: 'Media', games: apps });
  covers.flushInfoCache();
  return shelves;
}
padwatch.init(log, app.getPath('userData'));
try { if (fs.existsSync(tbMark())) { fs.unlinkSync(tbMark()); padwatch.taskbar(true).then(() => log('Taskbar back (left hidden by the last session)')); } } catch {}
customThemes.init({ root: path.join(paths.appRoot(), 'Custom themes'), cache: path.join(app.getPath('userData'), 'custom-theme-cache'), nativeImage, systems: CONSOLES.map(c => c.id).concat('home', 'media'), log });
homemenu.init({ padwatch, log, getWin: () => (alive() ? win : null), getUi: () => cfg.ui, getSound: () => ({ enabled: cfg.ui.sound !== false, theme: cfg.ui.soundTheme || 'aero', volume: cfg.ui.volume == null ? .7 : cfg.ui.volume, boot: cfg.ui.bootSound || 'chime' }),

  onQuit: then => { log('Home menu: quit'); pendingPower = then ? { kind: then, at: Date.now() } : null; coverForQuit(); closeGame(); },
  onPower: kind => powerAction(kind),
  onShelf: action => {

    if (['sleep', 'restart', 'shutdown'].includes(action)) { if (alive()) win.webContents.send('shelf:menu', { open: false, action: 'resume' }); return powerAction(action); }
    if (action === 'quitapp') { log('Quit: Exit Blackstone chosen in the Home menu'); return app.quit(); }

    if (action === 'desktop') { if (alive()) win.webContents.send('shelf:menu', { open: false, action }); if (!(alive() && seamless.goToDesktop(win))) bringBack(); return; }
    if (alive()) { win.webContents.send('shelf:menu', { open: false, action }); bringBack(); }
  } });
seamless.init({ cfg: () => cfg, log, platform: process.platform, runningName: () => launcher.runningName(),
  saveUi: patch => { cfg = persistCfg(config.normalize({ ...cfg, ui: { ...cfg.ui, ...patch } })); },
  busyCheck: () => busyCheck(), setLaunching: v => { launching = !!v; }, taskbarHide: () => taskbarHide(), taskbarShow: why => taskbarShow(why),
  beginRun: () => { runKind = 'watch'; pendingPower = null; }, onExit: info => onExit(info), launcher,
  homeBegin: meta => { if (cfg.ui.homeMenu !== false) homemenu.begin(meta); }, homeMeta: m => homemenu.setMeta(m),
  watchPad: o => watchPad(o), coverAgain: () => { if (coverTimer || quitCover) padwatch.cover(true); }, coverWhileStarting: s => coverWhileStarting(s), coverDeadline: s => coverDeadline(s), coverHold: s => coverHold(s), coverWaitOnly: () => coverWaitOnly(),
  launchTrainer: id => launchTrainerForId(id), trainerExeFor: id => trainerExeForId(id),
  logApps: apps => { try { for (const a of apps || []) log('Launch app detected:', a.pid, a.name || a.exe, a.why || ''); } catch {} },
  progress: (phase, title) => { try { if (alive()) win.webContents.send('run:progress', { phase: String(phase || ''), title: String(title || '') }); } catch {} },
  historyTrack: id => historyTrack(id), gaveUp: () => watchGaveUp() });
launcher.setEventHook(what => seamless.mark(what));
try { gamewatch.init && gamewatch.init({ log }); } catch {}
let pendingPower = null, lastPadOpts = null, runKind = null;
function closeGame() { return launcher.closeRunning(runKind === 'app' ? 2500 : 8000, pid => log('Quit: had to force-close', pid)); }
let scaleSent = '';
function applyScale() {
  if (!alive()) return;
  const user = [1, 1.15, 1.3].includes(+cfg.ui.uiScale) ? +cfg.ui.uiScale : 1;
  let auto = 1; try { const [, h] = win.getContentSize(); if (h > 0) auto = Math.max(1, Math.min(2, Math.round(h / 1080 * 100) / 100)); } catch {}
  const z = Math.round(user * auto * 1000) / 1000;
  try { if (Math.abs(win.webContents.getZoomFactor() - z) > .001) win.webContents.setZoomFactor(z); } catch {}
  const sig = auto + '|' + z; if (sig !== scaleSent) { scaleSent = sig; try { win.webContents.send('ui:scale', { auto, zoom: z }); } catch {} }
}
let scaleT = null;
const applyScaleSoon = () => { clearTimeout(scaleT); scaleT = setTimeout(applyScale, 150); };
function powerAction(kind) {
  log('Power:', kind);

  if (process.platform === 'linux') {
    const cmd = kind === 'sleep' ? 'suspend' : kind === 'restart' ? 'reboot' : kind === 'shutdown' ? 'poweroff' : '';

    const said = { sleep: 'Sleep', restart: 'Restart', shutdown: 'Shut down' }[kind];
    const fail = m => { log('Power failed', m); try { if (alive()) win.webContents.send('app:notice', `${said} didn't work: this PC didn't allow it. Use your desktop's own power menu.`); } catch {} };
    if (cmd) try { require('child_process').execFile('systemctl', [cmd], { timeout: 20000 }, (e, _o, se) => { if (e && !/Connection reset|disconnected/i.test(String(se || ''))) fail(String(se || e.message).trim().split('\n')[0]); }); } catch (e) { fail(e.message); }
    return;
  }
  if (process.platform !== 'win32') return;
  try {
    if (kind === 'sleep') spawn('powershell.exe', ['-NoProfile', '-NonInteractive', '-WindowStyle', 'Hidden', '-Command', "Add-Type -AssemblyName System.Windows.Forms; [void][System.Windows.Forms.Application]::SetSuspendState('Suspend', $false, $false)"], { windowsHide: true, stdio: 'ignore', detached: true }).on('error', e => log('Power failed', e.message)).unref();
    else if (kind === 'restart' || kind === 'shutdown') spawn('shutdown.exe', [kind === 'restart' ? '/r' : '/s', '/t', '0'], { windowsHide: true, stdio: 'ignore', detached: true }).on('error', e => log('Power failed', e.message)).unref();
  } catch (e) { log('Power failed', e.message); }
}
let shelfPadFallback = false;
const fallbackButton = (b, d) => { if (shelfPadFallback && b !== 'home' && alive() && win.isFocused()) win.webContents.send('pads:fallbackButton', { b, d }); };
const fallbackOpts = () => ({ home: false, shelf: true, cmdFile: path.join(app.getPath('temp'), `blackstone-pad-${process.pid}.txt`), onButton: fallbackButton });
function ensureFallbackHelper() {
  if (!shelfPadFallback || process.platform !== 'win32' || launcher.isRunning()) return;
  if (cfg.ui.homeMenu === false && !padwatch.isRunning()) padwatch.start('none', 900, () => {}, fallbackOpts());
  padwatch.setShelfPad(true);
}
function watchShelf() {
  if (launcher.isRunning()) return;
  if (cfg.ui.homeMenu === false) { ensureFallbackHelper(); return; }


  const t0 = Date.now();
  padwatch.start('none', 900, () => {}, { home: true, backHome: false, shelf: true, taskbarHidden: tbHidden , cmdFile: path.join(app.getPath('temp'), `blackstone-pad-${process.pid}.txt`),
    onHome: () => { if (Date.now() - t0 < 1500) { log('Guide: ignored just after the controller helper started'); return; } if (!closeTrailer()) openShelfMenu(); },
    onButton: (b, d) => { if (d && (b === 'b' || b === 'back') && !homemenu.isOpen() && closeTrailer()) return;
      if (shelfPadFallback && !homemenu.isOpen()) { fallbackButton(b, d); return; }
      homemenu.button(b, d); }, isMenuOpen: () => homemenu.isOpen() });
  if (shelfPadFallback) padwatch.setShelfPad(true);
}
let focusOnlyT = null;
function focusOnlyHelper() {
  if (launcher.isRunning()) return;
  if (!padwatch.focusPending()) { ensureFallbackHelper(); return; }

  padwatch.start('none', 900, () => {}, shelfPadFallback ? fallbackOpts() : { cmdFile: path.join(app.getPath('temp'), `blackstone-pad-${process.pid}.txt`) });
  if (shelfPadFallback) padwatch.setShelfPad(true);
  clearTimeout(focusOnlyT); focusOnlyT = setTimeout(() => { if (!launcher.isRunning() && cfg.ui.homeMenu === false && !shelfPadFallback) padwatch.stop(); }, 10000);
}
function openShelfMenu(fromKey) {
  if (alive() && !launcher.isRunning() && seamless.backFromDesktop(win)) { log('Guide: back from the desktop'); bringBack(); return; }
  if (!alive() || homemenu.isOpen() || launcher.isRunning() || (!fromKey && (!win.isFocused() || cfg.ui.homeMenu === false))) return;

  if (!fromKey) { win.webContents.send('shelf:menuRequest'); return; }
  if (!padwatch.isRunning()) watchShelf();
  if (homemenu.openShelf({ ...(seamless.on() ? { actions: seamless.shelfActions() } : {}), title: 'Home', system: 'Blackstone', subtitle: shelfSummary, accent: '#9d8cff', glyphs: shelfGlyphs, layout: cfg.ui.homeLayout === 'center' ? 'center' : 'side', confirmButton: shelfSwap ? 'b' : 'a', audioOut: typeof cfg.ui.audioOut === 'string' ? cfg.ui.audioOut : '' }))
    win.webContents.send('shelf:menu', { open: true });
}
const wm = { b: 0, aMouse: false, sx: -1, sy: -1, seen: false, seenAt: 0, px: -1, py: -1, sentAt: 0, on: false };
let wmReady = false;
function wmGain() { const n = +cfg.ui.wmSpeed; return Number.isFinite(n) && n >= .8 && n <= 3 ? n : 1.5; }
function wmState(s) {
  if (!alive()) return;
  const B = wiimote.BTN, prevB = wm.b, now = Date.now(); wm.b = s.buttons;
  const press = k => (s.buttons & k) && !(prevB & k), lift = k => !(s.buttons & k) && (prevB & k);


  if (launcher.isRunning() || launching) { wm.aMouse = false; if (homemenu.isOpen()) wmMenu(press, lift); else if (press(B.home) && !launching) Promise.resolve((homemenu.setMeta({ glyphs: 'nintendo' }), homemenu.open())).catch(e => log('home menu', e && e.message)); return; }

  if (s.seen) {
    const g = wmGain(), cl = v => Math.max(0, Math.min(1, v)), tx = cl((s.x - .5) * g + .5), ty = cl((s.y - .5) * g + .5);
    if (wm.sx < 0 || !wm.seen) { wm.sx = tx; wm.sy = ty; } else { const d = Math.hypot(tx - wm.sx, ty - wm.sy), a = d > .03 ? .6 : d > .006 ? .35 : .12; wm.sx += (tx - wm.sx) * a; wm.sy += (ty - wm.sy) * a; }
    wm.seen = true; wm.seenAt = now;
  } else if (now - wm.seenAt > 250) wm.seen = false;
  const menu = homemenu.isOpen(), focused = win.isFocused();
  if (menu) {
    wmMenu(press, lift);
    if (wm.aMouse) { wm.aMouse = false; try { win.webContents.sendInputEvent({ type: 'mouseUp', x: wm.px, y: wm.py, button: 'left', clickCount: 1 }); } catch {} }
  } else if (focused) {
    const [w, h] = win.getContentSize(), px = Math.round(wm.sx * w), py = Math.round(wm.sy * h);
    if (wm.seen && (px !== wm.px || py !== wm.py)) { wm.px = px; wm.py = py; try { win.webContents.sendInputEvent({ type: 'mouseMove', x: px, y: py, modifiers: wm.aMouse ? ['leftButtonDown'] : [] }); } catch {} }

    if (press(B.a) && wm.seen) { wm.aMouse = true; try { win.webContents.sendInputEvent({ type: 'mouseDown', x: wm.px, y: wm.py, button: 'left', clickCount: 1 }); } catch {} }
    if (lift(B.a) && wm.aMouse) { wm.aMouse = false; try { win.webContents.sendInputEvent({ type: 'mouseUp', x: wm.px, y: wm.py, button: 'left', clickCount: 1 }); } catch {} }
  }

  if (now - wm.sentAt >= 12 || s.buttons !== prevB) { wm.sentAt = now; win.webContents.send('wiimote', { x: wm.sx, y: wm.sy, seen: wm.seen && !menu, b: menu ? 0 : s.buttons & ~(wm.aMouse ? B.a : 0), hold: cfg.ui.wmHold === 'sideways' ? 'sideways' : 'upright' }); }
}
function wmMenu(press, lift) {
  const B = wiimote.BTN, side = cfg.ui.wmHold === 'sideways', dir = side ? { up: 'left', down: 'right', left: 'down', right: 'up' } : { up: 'up', down: 'down', left: 'left', right: 'right' };
  for (const [k, name] of [['up', dir.up], ['down', dir.down], ['left', dir.left], ['right', dir.right], ['a', 'a'], ['two', 'a'], ['b', 'b'], ['one', 'b'], ['home', 'home'], ['plus', 'start']]) {
    if (press(B[k])) homemenu.button(name, true); else if (lift(B[k])) homemenu.button(name, false);
  }
}
const wmW = { b: 0, homeAt: 0, fired: false };
function wmWatch(buttons) {
  const B = wiimote.BTN, prev = wmW.b; wmW.b = buttons;
  const press = k => (buttons & k) && !(prev & k), lift = k => !(buttons & k) && (prev & k);
  if (!launcher.isRunning()) return;
  if (homemenu.isOpen()) { wmMenu(press, lift); wmW.homeAt = 0; return; }
  if (press(B.home)) { wmW.homeAt = Date.now(); wmW.fired = false; const at = wmW.homeAt; setTimeout(() => { if (wmW.homeAt === at && (wmW.b & B.home) && !wmW.fired && launcher.isRunning() && !homemenu.isOpen()) { wmW.fired = true; log('Wii remote: Home held, Home menu'); homemenu.setMeta({ glyphs: 'nintendo' }); Promise.resolve(homemenu.open()).catch(e => log('home menu', e && e.message)); } }, 900); }
  if (lift(B.home)) wmW.homeAt = 0;
}
function wmStart() {
  if (process.platform !== 'win32' || cfg.ui.wiimote === false || wiimote.isRunning()) return;
  wiimote.start({ cacheDir: path.join(app.getPath('userData'), 'wiimote-cache'), log, onState: wmState, onWatch: wmWatch,
    onConnect: on => { wm.on = on; if (!on) { wm.seen = false; wm.b = 0; if (wm.aMouse && alive()) { wm.aMouse = false; try { win.webContents.sendInputEvent({ type: 'mouseUp', x: wm.px, y: wm.py, button: 'left', clickCount: 1 }); } catch {} } } if (alive()) win.webContents.send('wiimote', { on, seen: false, b: 0 }); } });
}
let shelfSummary = '', shelfGlyphs = 'xbox', shelfSwap = false;
const glyphsOf = g => g === 'ps' || g === 'nintendo' ? g : 'xbox';
const HOME_ACTIONS = ['resume', 'save', 'load', 'shot', 'quit', 'sleep', 'restart', 'shutdown', 'quitapp', 'shelfhome', 'museum', 'settings', 'desktop'];
emucfg.init(log);
modelfind.init(log);
app.on('will-quit', () => { try { config.flush(); } catch {} });
app.on('before-quit', () => { if (tbHidden) { tbHidden = false; padwatch.stop(); padwatch.taskbarSync(true); try { fs.unlinkSync(tbMark()); } catch {} log('Taskbar back (Blackstone quitting)'); }  clearTimeout(scaleT); historyEnd(); companion.stop().catch(() => {});  padwatch.stop(); wiimote.stop(); homemenu.end(); modelfind.stop(); clearQuitCover(); clearTimeout(focusOnlyT); if (coverTimer) { clearInterval(coverTimer.keep); clearTimeout(coverTimer); coverTimer = null; }
  romWatchers.forEach(w => { try { w.close(); } catch {} }); romWatchers = []; clearTimeout(romWatchT); clearTimeout(iconLateT); Object.values(retestT).forEach(clearTimeout); if (moving) clearTimeout(moving.t); });
function handle(name, fn) {
  ipcMain.handle(name, async (e, ...args) => {
    markCall(name);
    try { return { ok: true, data: await fn(...args) }; }
    catch (err) { if ((/^(archive|library|reading):/.test(name) || name === 'art:games') && !err.cancelled) log('IPC', name, 'failed:', err.message || String(err)); return { ok: false, error: err.message || String(err) }; }
  });
}
updateflow.init({ app, handle, log, updates, version: app.getVersion(), appRoot: () => paths.appRoot(), getCfg: () => cfg, isGameRunning: () => launcher.isRunning(), flushConfig: () => config.flush(), send: (ch, x) => { if (alive()) win.webContents.send(ch, x); },
  pickFolder: async title => { const r = await openDialog(alive() ? win : undefined, { title, properties: ['openDirectory'] }); return r && !r.canceled && r.filePaths[0] ? String(r.filePaths[0]) : ''; } });
let steamAuto = '';
function applyCfg(next) { const prev = cfg, hadMenu = cfg.ui.homeMenu !== false; next = rememberEmus(prev, next); const x = o => o && o.systems && o.systems.x360 && o.systems.x360.emulator; if (x(next) !== x(prev)) next = fixXenia(next);  cfg = persistCfg(config.normalize(next)); applyArtLibrary(); applyScale(); setTimeout(watchRoms, 0); if (cfg.ui.wiimote === false) wiimote.stop(); else if (wmReady) wmStart();

  if (!launcher.isRunning() && hadMenu !== (cfg.ui.homeMenu !== false)) { if (cfg.ui.homeMenu === false) padwatch.stop(); else watchShelf(); }
  ra.setCredentials(cfg.ra && cfg.ra.enabled !== false ? cfg.ra.user : '', cfg.ra && cfg.ra.key);
  try { cfgChanged(prev, cfg); } catch (e) { log('settings change', e.message); }
  try { seamless.applied(prev.ui, cfg.ui, alive() && !launcher.isRunning() ? win : null); } catch {}
  return cfg; }
function manualMiss(sysId, g) {
  if ((g.art && ((g.art.manual || []).length || g.art.manualPdf)) || sysId === 'wiiu') return undefined;
  try { const key = sysId + '|' + String(g.file).toLowerCase(), a = manuals.autoInfo(key), c = manualcoll.info(key);
    if (!a || !a.none || (c && c.src)) return undefined; return a.at || undefined; } catch { return undefined; }
}
function withCover(sysId, g, pages) { return sysId === 'wiiu' && pages.length && g.art.front && (wiiumanual.generated(g.title) || emanualPages(g)) && !manualstudio.chosen(sysId, g.file)  ? [fileUrl(g.art.front), ...pages] : pages; }
function emanualPages(g) { try { const f = (g.art.manual || [])[0]; if (!f) return false; const z = require('./main/spreads').sizeOf(f); return !!z && z[0] % 688 === 0 && z[0] <= 2064 && z[1] > z[0] * 1.2; } catch { return false; } }
const emanualSeen = new Map();
async function emanualPagesAsync(g) { try { const f = (g.art.manual || [])[0]; if (!f) return false; const st = await fs.promises.stat(f), k = Math.floor(st.mtimeMs) + '|' + st.size, c = emanualSeen.get(f); if (c && c.k === k) return c.v;
  const z = await spreads.sizeOfAsync(f), v = !!z && z[0] % 688 === 0 && z[0] <= 2064 && z[1] > z[0] * 1.2; if (emanualSeen.size > 5000) emanualSeen.clear(); emanualSeen.set(f, { k, v }); return v; } catch { return false; } }
async function withCoverAsync(sysId, g, pages) { return sysId === 'wiiu' && pages.length && g.art.front && (wiiumanual.generated(g.title) || await emanualPagesAsync(g)) && !manualstudio.chosen(sysId, g.file) ? [fileUrl(g.art.front), ...pages] : pages; }
const libCacheFile = () => path.join(app.getPath('userData'), 'library-cache.json');
let atomicN = 0;
async function writeAtomic(file, data) { const tmp = `${file}.${process.pid}-${++atomicN}.tmp`; try { await fs.promises.writeFile(tmp, data); await fs.promises.rename(tmp, file); } catch (e) { fs.promises.unlink(tmp).catch(() => {}); throw e; } }
let scanning = null, scanCfg = null, scanGen = -1, scanWaits = false, lastLib = null;
const scanSig = () => { try { return JSON.stringify([cfg.systems, cfg.steam, cfg.apps, cfg.ui && cfg.ui.artLibrary, cfg.pc ]); } catch { return String(Math.random()); } };
const scanOnce = () => {
  if (scanning && scanCfg === scanSig() && (scanWaits || scanGen === libGen)) return scanning;
  const prev = scanning || Promise.resolve();
  const run = prev.catch(() => {}).then(() => { if (scanning === mine) scanWaits = false; scanCfg = scanSig(); scanGen = libGen; return buildLibrary(); });
  scanning = run.finally(() => { if (scanning === mine) scanning = null; }); const mine = scanning; scanCfg = scanSig(); scanWaits = true;
  return scanning;
};
let wiiuBusy = false;
async function wiiuManuals(lib) {
  const wu = lib.find(s => s.id === 'wiiu'), sc = cfg.systems.wiiu; if (!wu || !sc || wiiuBusy) return;
  wiiuBusy = true; let made = 0;
  const artDirFor = g => paths.manualDirFor(sc, g.file);
  try { await wiiumanual.collect(wu.games.filter(g => g && g.kind !== 'steam' ), { artDirFor, baseFor: g => paths.artBase(g.file), render: renderWiiuManual, renderEpub: renderEpubManual, onDone: () => made++ }); }
  catch (e) { log('wiiu manuals', e.message); }
  finally { wiiuBusy = false; }
  if (made && alive()) win.webContents.send('library:changed', { manuals: made });
}
async function renderWiiuManual(model) {
  const r = await helperJob('wiiu-manual.html', async () => model, 180000, true);
  if (r.err) log('wiiu manual render', r.err); if (r.err && !r.pages.length && /timed out|gone|did not load/.test(r.err)) return null;
  return r.pages.map(d => { const m = /^data:image\/jpeg;base64,(.+)$/.exec(String(d)); return m ? Buffer.from(m[1], 'base64') : null; }).filter(Boolean);
}
let uiBusyAt = 0;
async function uiQuiet() { const t0 = Date.now(); while (alive() && Date.now() - uiBusyAt < 1500 && Date.now() - t0 < 20000) await new Promise(r => setTimeout(r, 300)); }
const helpers = {};
function helperJob(page, makeMsg, ms, bg, key) {
  const H = helpers[key || page] || (helpers[key || page] = { q: Promise.resolve(), w: null, ready: null, idleT: 0, cur: null });
  const run = () => new Promise(async resolve => {
    let msg; try { msg = await makeMsg(); } catch (e) { return resolve({ err: e.message, pages: [] }); }
    if (bg) await uiQuiet();
    clearTimeout(H.idleT);
    if (!H.w || H.w.isDestroyed()) {
      const w = H.w = new BrowserWindow({ show: false, width: 400, height: 300, webPreferences: { preload: path.join(__dirname, 'preload-wum.js'), contextIsolation: true, nodeIntegration: false, sandbox: true, backgroundThrottling: false } });
      w.webContents.on('render-process-gone', () => { if (H.w === w) H.w = null; if (H.cur) H.cur({ err: 'helper window gone', pages: [] }); setImmediate(() => { if (!w.isDestroyed()) w.destroy(); }); });
      H.ready = new Promise(r => { w.webContents.once('did-finish-load', () => r(true)); setTimeout(() => r(false), 30000); });
      w.loadFile(path.join(__dirname, 'renderer', 'pages', page)).catch(() => {});
    }
    const w = H.w; let finished = false;
    const finish = r => { if (finished) return; finished = true; H.cur = null; clearTimeout(t); ipcMain.removeListener('wum:done', onDone);
      H.idleT = setTimeout(() => { if (H.w && !H.w.isDestroyed()) H.w.destroy(); H.w = null; }, 30000); resolve(r); };
    const onDone = (e, err, pages) => { if (e.sender !== w.webContents) return; finish({ err, pages: Array.isArray(pages) ? pages : [] }); };
    const t = setTimeout(() => { if (H.w === w) { H.w = null; if (!w.isDestroyed()) w.destroy(); } finish({ err: 'timed out', pages: [] }); }, ms);
    H.cur = finish; ipcMain.on('wum:done', onDone);
    if (!(await H.ready) || w.isDestroyed()) { if (H.w === w) H.w = null; if (!w.isDestroyed()) w.destroy(); return finish({ err: 'helper window did not load', pages: [] }); }
    w.webContents.send('wum:model', msg);
  });
  const p = H.q.then(run, run); H.q = p.then(() => {}, () => {}); return p;
}
const jpegs = pages => pages.filter(d => /^data:image\/jpeg;base64,/.test(String(d)));
async function renderPdfPages(pdf, size, max, last, bg) {
  const r = await helperJob('pdf-pages.html', async () => { const data = await fs.promises.readFile(pdf); return { data: new Uint8Array(data.buffer, data.byteOffset, data.length), max: max || 80, size: size || 1600, last: !!last }; }, 300000, bg);
  if (r.err) log('manual pdf', path.basename(pdf), r.err); return jpegs(r.pages);
}
async function renderPdfCover(pdf, last) {
  const r = await helperJob('pdf-pages.html', async () => ({ url: fileUrl(pdf), max: 1, size: 900, last: !!last }), 60000, false, 'pdf-cover');
  if (!r.err) return jpegs(r.pages);
  log('library cover', path.basename(pdf), r.err);

  let size = 0; try { size = fs.statSync(pdf).size; } catch {} if (!size || size > 64 * 1048576) return [];
  const r2 = await helperJob('pdf-pages.html', async () => { const d = await fs.promises.readFile(pdf); return { data: new Uint8Array(d.buffer, d.byteOffset, d.length), max: 1, size: 900, last: !!last }; }, 60000, false, 'pdf-cover');
  if (r2.err) log('library cover (whole file)', path.basename(pdf), r2.err); return jpegs(r2.pages);
}
const spreads = require('./main/spreads');
async function shrinkPage(file, w) {
  const r = await helperJob('img-tools.html', async () => { const b = await fs.promises.readFile(file); return { data: new Uint8Array(b.buffer, b.byteOffset, b.length), mode: 'shrink', w }; }, 60000, true);
  if (r.err) { log('shrink page', path.basename(file), r.err); return null; }
  const m = /^data:image\/jpeg;base64,(.+)$/.exec(String((r.pages || [])[0] || ''));
  return m ? Buffer.from(m[1], 'base64') : null;
}
async function cropBoth(file) {
  const r = await helperJob('img-tools.html', async () => { const b = await fs.promises.readFile(file); return { data: new Uint8Array(b.buffer, b.byteOffset, b.length) }; }, 60000, true);
  if (r.err) log('crop', path.basename(file), r.err);
  const b = r.pages.map(d => { const m = /^data:image\/jpeg;base64,(.+)$/.exec(String(d)); return m ? Buffer.from(m[1], 'base64') : null; });
  return b[0] && b[1] ? { left: b[0], right: b[1] } : null;
}
const CASE = { gc: [.711, .074], wii: [.711, .074], ps2: [.711, .074], x360: [.711, .074], xbox: [.711, .074], wiiu: [.711, .058], ps3: [.789, .07], ps4: [.789, .07], ps5: [.789, .07], sw: [.618, .059], sw2: [.618, .059], psp: [.578, .078], n3ds: [1.127, .112] };
async function spineCut(file, sysId, part) {
  const [front, spine] = CASE[sysId] || CASE.gc;
  const r = await helperJob('img-tools.html', async () => { const b = await fs.promises.readFile(file); return { data: new Uint8Array(b.buffer, b.byteOffset, b.length), mode: 'spine', front, spine, part: part === 'back' ? 'back' : 'spine' }; }, 30000, true);
  if (r.err) log(part === 'back' ? 'back cut' : 'spine', path.basename(file), r.err);
  const m = /^data:image\/jpeg;base64,(.+)$/.exec(String(r.pages[0] || '')); return m ? Buffer.from(m[1], 'base64') : null;
}
covers.setSpineCutter(spineCut);
async function cartMake(front, sysId) {
  const r = await helperJob('img-tools.html', async () => { const b = await fs.promises.readFile(front); return { data: new Uint8Array(b.buffer, b.byteOffset, b.length), mode: 'cart', sys: sysId }; }, 30000, true);
  if (r.err) log('cartridge from cover', path.basename(front), r.err);
  const m = /^data:image\/png;base64,(.+)$/.exec(String(r.pages[0] || '')); return m ? Buffer.from(m[1], 'base64') : null;
}
covers.setCartMaker(cartMake);
function makeCropper() { const cache = new Map(); return async (file, side) => { if (!cache.has(file)) cache.set(file, cropBoth(file)); const p = cache.get(file), r = await p; if (side === 'right' && cache.get(file) === p) cache.delete(file); return r ? r[side] : null; }; }
let backAt = 0;
async function gameIdle() { while (alive() && (launcher.isRunning() || Date.now() - backAt < 5000)) await new Promise(r => setTimeout(r, 1000)); }
const yieldNow = () => new Promise(r => setImmediate(r));
async function fixSpreads() {
  markEvent('fixSpreads');
  let n = 0; const ls = require('./main/dircache').lister();
  for (const { def, cfg: sc } of sysList(CONSOLES.map(c => c.id))) {
    if (def.id === 'wiiu') continue;
    await yieldNow(); await uiQuiet();
    let games = []; try { games = await scanSystemAsync(def, sc); } catch { continue; }
    for (const g of games) {
      if (!(g.art && (g.art.manual || []).length)) continue;
      if (manualUser) return n;
      await yieldNow(); await gameIdle();
      try { await ls.prime(paths.manualDirFor(sc, g.file)); const k = await spreads.splitManual(paths.manualDirFor(sc, g.file), paths.artBase(g.file), makeCropper(), { ls }); if (k) { n++; log('Manual spreads split', path.basename(g.file), '->', k, 'pages'); } }
      catch (e) { log('Manual spreads', path.basename(g.file), e.message); }
    }
  }
  return n;
}
async function convertPdfManuals(done) {
  markEvent('convertPdfManuals');
  let n = 0;
  for (const { def, cfg: sc } of sysList(CONSOLES.map(c => c.id))) {
    await yieldNow(); await uiQuiet();
    let games = []; try { games = await scanSystemAsync(def, sc); } catch { continue; }
    for (const g of games) {
      if (!g.art || !g.art.manualPdf || (g.art.manual || []).length || !alive()) continue;
      if (manualUser) return n;
      await gameIdle();
      const t0 = Date.now(), pages = await renderPdfPages(g.art.manualPdf, undefined, undefined, undefined, true);
      const saved = pages.length ? await manuals.savePages(sc, g.file, pages, true, pages.length < 80) : 0;
      log('Manual pages from PDF', path.basename(g.file), saved, 'pages in', Date.now() - t0, 'ms');
      if (saved) n++; if (done) done.set(g.file, saved);
    }
  }
  return n;
}
const EPUB_W = 854, EPUB_MIN_H = 480, EPUB_MAX_H = 12000;
const EPUB_MEASURE = `(() => { const H = Math.max(document.documentElement.scrollHeight, document.body ? document.body.scrollHeight : 0), keep = [];
  for (const el of document.querySelectorAll('img,svg,video,canvas,p,li,h1,h2,h3,h4,h5,h6,tr,figure,dt,dd,table,span,a')) {
    const r = el.getBoundingClientRect(); if (r.height < 2 || r.width < 2) continue; const y = r.top + scrollY; keep.push([Math.round(y), Math.round(y + r.height)]); }
  return { H, keep }; })()`;
function renderEpubManual(root, pages) {
  return new Promise(resolve => {
    const ses = session.fromPartition('blackstone-emanual');
    ses.webRequest.onBeforeRequest(null);
    const allowed = path.resolve(root).toLowerCase();
    ses.webRequest.onBeforeRequest((d, cb) => {
      let ok = false;
      try { if (d.url.startsWith('data:')) ok = true; else if (d.url.startsWith('file:')) ok = path.resolve(url.fileURLToPath(d.url)).toLowerCase().startsWith(allowed + path.sep); } catch {}
      cb({ cancel: !ok });
    });
    const w = new BrowserWindow({ show: false, width: EPUB_W, height: EPUB_MIN_H, useContentSize: true, webPreferences: { offscreen: true, session: ses, contextIsolation: true, nodeIntegration: false, sandbox: true, backgroundThrottling: false, spellcheck: false } });
    w.webContents.setWindowOpenHandler(() => ({ action: 'deny' }));
    w.webContents.on('will-navigate', e => e.preventDefault());
    w.webContents.setAudioMuted(true);
    let done = false; const out = [];
    const finish = r => { if (done) return; done = true; clearTimeout(t); if (!w.isDestroyed()) w.destroy(); resolve(r); };
    const t = setTimeout(() => { log('wiiu e-book render timed out after', out.length, 'pages'); finish(out.length ? out : null); }, 60000 + pages.length * 20000);
    w.webContents.on('render-process-gone', (e, d) => { log('wiiu e-book renderer gone', d && d.reason); finish(null); });
    const wait = ms => new Promise(r => setTimeout(r, ms));
    (async () => {
      for (const file of pages) {
        if (done) return;
        try {
          w.setContentSize(EPUB_W, EPUB_MIN_H);
          await w.loadFile(file).catch(() => {});
          await w.webContents.insertCSS('*,*::before,*::after{animation-duration:0s!important;animation-delay:0s!important;transition:none!important;scroll-behavior:auto!important}');
          await wait(350);
          let m = await w.webContents.executeJavaScript(EPUB_MEASURE);
          if (m.H > EPUB_MIN_H) { w.setContentSize(EPUB_W, Math.min(m.H, EPUB_MAX_H)); await wait(300); m = await w.webContents.executeJavaScript(EPUB_MEASURE); }
          const H = Math.max(EPUB_MIN_H, Math.min(m.H, EPUB_MAX_H));
          if (H > EPUB_MIN_H) { w.setContentSize(EPUB_W, H); await wait(150); }
          const parts = H <= EPUB_MIN_H ? [[0, H]] : wiiumanual.splitPage(H, m.keep || []);
          const tall = w.getContentSize()[1] >= H - 2;
          if (!tall) { w.setContentSize(EPUB_W, Math.max(...parts.map(([a, b]) => b - a))); await wait(150); }
          for (const [a, b] of parts) {
            let y = a;
            if (!tall) { await w.webContents.executeJavaScript(`window.scrollTo(0, ${a}); window.scrollY`).then(sy => { y = a - sy; }); await wait(120); }
            const img = await w.webContents.capturePage({ x: 0, y, width: EPUB_W, height: Math.max(1, b - a) });
            if (!img.isEmpty()) out.push(img.toJPEG(88));
          }
        } catch (e) { log('wiiu e-book page', path.basename(file), e.message); }
      }
      finish(out);
    })();
  });
}
let steamFilling = false;
async function steamFill(lib) {
  if (steamFilling || cfg.ui.autoCovers === false) return; const pcs = lib.filter(s => s.kind === 'steam'); if (!pcs.length) return;
  steamFilling = true;
  try {
    const all = pcs.flatMap(s => s.games); let games = all.filter(g => !g.source || g.source === 'steam'), matched = 0;


    const others = all.filter(g => STORE_SRC.has(g.source));
    if (others.length && cfg.ui.autoCovers === true) {
      matched = await pcgames.matchSteam(others.map(g => g.title));
      games = games.concat(others.map(g => { const id = pcgames.steamIdOf(g.title); return id ? { appid: String(id), title: g.title, art: { front: g.art.front, hero: g.art.hero } } : null; }).filter(Boolean));
    }
    const r = await steamart.fill(games); if ((r.covers || r.other || matched) && alive()) win.webContents.send('library:changed', { covers: r.covers });
  }  catch (e) { log('steam art failed', e.message); } finally { steamFilling = false; }
}
let autoManualsDone = false, autoManualJob = null, manualSeen = null, manualAgain = false;
const libGameIds = lib => { const ids = new Set(); (lib || []).forEach(s => (s.games || []).forEach(g => { if (g && (g.kind === 'rom' || !g.kind)) ids.add(s.id + '|' + (g.file || g.id)); })); return ids; };
let artLibSet = null, artCopy = null;
function applyArtLibrary() { paths.setReadingLibrary(cfg && cfg.ui && typeof cfg.ui.readingLibrary === 'string' ? cfg.ui.readingLibrary : ''); rootsCache = null;  const want = (cfg && cfg.ui && cfg.ui.artLibrary) || '', roots = Object.values((cfg && cfg.systems) || {}).filter(sc => sc && !sc.artDir).flatMap(sc => sc.romDirs || []), sig = want + '\n' + roots.join('\n');
  if (sig === artLibSet) return; artLibSet = sig; paths.setArtLibrary(want, roots); if (want) {  const p = copyArtToLibrary().catch(e => { log('Art library copy failed', e.message); return 0; }); artCopy = p; p.finally(() => { if (artCopy === p) artCopy = null; }); } }
async function copyArtToLibrary() {
  const lib = paths.artLibrary(); if (!lib) return 0; let n = 0, k = 0; const t0 = Date.now(); log('Art library:', lib, '(copying the art from beside the games)');
  for (const id of CONSOLES.map(c => c.id)) { const sc = cfg.systems[id]; if (!sc || sc.artDir) continue;
    for (const root of sc.romDirs || []) { const lf = paths.libFolder(root);
      for (const src of [path.join(root, 'covers'), path.join(root, 'media', 'covers'), path.join(root, 'boxart')]) {
        let ents; try { ents = await fs.promises.readdir(src, { withFileTypes: true }); } catch { continue; }
        for (const d of ents) { if (!d.isFile() || !/\.(jpe?g|png|webp|pdf)$/i.test(d.name)) continue;
          const dest = path.join(lf, /-manual(-\d+)?\.[a-z0-9]+$/i.test(d.name) ? 'manuals' : 'covers', d.name);
          try { await fs.promises.access(dest); continue; } catch {}
          try { await fs.promises.mkdir(path.dirname(dest), { recursive: true }); await fs.promises.copyFile(path.join(src, d.name), dest, fs.constants.COPYFILE_EXCL); artstudio.copied(path.join(src, d.name), dest); n++; } catch (e) { if (e.code !== 'EEXIST') log('Art library copy', d.name, e.message); }
          if (++k % 25 === 0) { await uiQuiet(); await gameIdle(); } await new Promise(r => setImmediate(r)); } } } }
  log('Art library: copied', n, 'files in', Math.round((Date.now() - t0) / 1000), 's');
  if (n && alive()) win.webContents.send('library:changed', { artCopied: n }); return n;
}
async function autoManuals(lib) {
  markEvent('autoManuals'); if (artCopy) { try { await artCopy; } catch {} }
  const ids = lib ? libGameIds(lib) : null;
  const fresh = ids && manualSeen ? [...ids].some(id => !manualSeen.has(id)) : false;
  if (manualsBusy) { if (fresh) manualAgain = true; return; }
  if (autoManualsDone && !fresh) return;
  while (autoJob && !covers.isPaused('auto')) { try { await Promise.race([autoJob, new Promise(r => setTimeout(r, 1000))]); } catch { break; } }
  if (manualsBusy) { if (fresh) manualAgain = true; return; }
  if (ids) manualSeen = manualSeen ? new Set([...manualSeen, ...ids]) : ids;
  if (autoManualsDone) log('Auto manuals: new games since the last look, searching again');
  autoManualsDone = true; manualsBusy = true; let fin; autoManualJob = new Promise(r => { fin = r; });
  try {


    let coll = 0; const changed = [];


    let rechecked = null;
    if (cfg.ui.autoManuals !== false) { try { rechecked = await manuals.recheck(sysList(CONSOLES.map(c => c.id)), { cancelled: bgStop, idle: gameIdle, collInfo: key => manualcoll.info(key), locked: (id, f) => manualstudio.isLocked(id, f) || manualstudio.picked(id, f) }); } catch (e) { log('Manual re-check failed', e.message); } }
    markEvent('autoManuals collections');
    if (cfg.ui.autoManuals !== false) { try { coll =await manualcoll.run(sysList(CONSOLES.map(c => c.id)), { renderPdf: (p, size) => renderPdfPages(p, size || 1600, undefined, undefined, true), crop: makeCropper(), cancelled: bgStop, idle: gameIdle, report: changed, skipSystem: d => manualstudio.prefFor(d.id) !== 'best', locked: (id, f) => manualstudio.isLocked(id, f) || manualstudio.picked(id, f)  }); } catch (e) { log('Manual collections failed', e.message); } }
    markEvent('autoManuals search');
    const r = cfg.ui.autoManuals === false ? { got: 0 } : await manuals.autoFetch(sysList(CONSOLES.map(c => c.id)), { skip: d => d.id === 'wiiu', cancelled: bgStop, idle: gameIdle, prefFor: id => manualstudio.prefFor(id), locked: (id, f) => manualstudio.isLocked(id, f) || manualstudio.picked(id, f)  });
    const conv = await convertPdfManuals(), split = await fixSpreads();
    const rk = rechecked && rechecked.moved && !rechecked.cancelled && !bgStop() ? { checked: rechecked.checked, moved: rechecked.moved } : undefined;
    if ((coll || r.got || conv || split || rk) && alive()) win.webContents.send('library:changed', { onlineManuals: Math.max(r.got, conv), manualUpdates: changed, rechecked: rk });
  } catch (e) { log('Auto manuals failed', e.message); }
  finally { manualsBusy = false; autoManualJob = null; if (manualUser) { autoManualsDone = false; manualResume = true; }  fin(); if (manualAgain && alive()) { manualAgain = false; setTimeout(() => scanOnce().then(l => autoManuals(l)).catch(() => {}), 4000); } }
}
let manualUser = 0, manualResume = false;
const bgStop = () => !alive() || manualUser > 0;
async function manualTurn(run) {
  manualUser++;

  const tell = d => { try { if (alive()) win.webContents.send('manuals:turn', d); } catch {} };
  try { if (autoManualJob) { tell({ wait: true }); try { await autoManualJob; } catch {} } if (manualsBusy) throw new Error('Already downloading manuals.'); manualsBusy = true; tell({ go: true }); try { return await run(); } finally { manualsBusy = false; } }
  finally { manualUser--; manualResumeSoon(); }
}
function manualResumeSoon() { if (!manualUser && manualResume && alive()) { manualResume = false; setTimeout(() => scanOnce().then(l => autoManuals(l)).catch(() => {}), 4000); } }
async function manualBgWait(tell) { if (!autoManualJob) return; if (tell) tell(); manualUser++; try { await autoManualJob; } catch {} finally { manualUser--; } }
async function pdfToPages(sc, g) {
  const pdf = path.join(paths.manualDirFor(sc, g.file), paths.artBase(g.file) + '-manual.pdf'); if (!paths.isFile(pdf)) return 0;
  const pages = await renderPdfPages(pdf, undefined, undefined, undefined, true);
  return pages.length ? manuals.savePages(sc, g.file, pages, true, pages.length < 80) : 0;
}
const autoTried = new Set();
let autoRunning = false;
let backMemo = null;
const backFile = () => path.join(app.getPath('userData'), 'cover-checks.json');
function backDue(id) {
  if (!backMemo) { try { backMemo = JSON.parse(fs.readFileSync(backFile(), 'utf8')); } catch { backMemo = {}; } }
  if (backMemo[id] && Date.now() - backMemo[id] < 7 * 864e5) return false;
  backMemo[id] = Date.now(); return true; }
function saveBackMemo() { if (backMemo) writeAtomic(backFile(), JSON.stringify(backMemo)).catch(() => {});
}
let coversGamePaused = false, coversGameT = 0;
function coversForGame() {
  const st = autoState; if (!st || st.paused || coversGamePaused) return;
  if (!autoPause(true)) return; coversGamePaused = true; log('Auto covers: paused while the game runs'); const at = Date.now();

  clearInterval(coversGameT); coversGameT = setInterval(() => { if (launching || launcher.isRunning() || Date.now() - at < 15000) return; clearInterval(coversGameT); coversGameT = 0;
    if (coversGamePaused) { coversGamePaused = false; if (autoState && autoState.paused) autoPause(false); } }, 3000);
}
async function autoCovers(lib) {
  markEvent('autoCovers'); if (artCopy) { try { await artCopy; } catch {} }
  if (cfg.ui.autoCovers === false || coversBusy || autoRunning || artstudio.busy()) return;
  const ids = [], only = new Set();
  for (const sh of lib) {
    if (sh.kind !== 'console') continue;


    const missing = sh.games.filter(g => g.kind === 'rom' && !autoTried.has(g.id) && (!g.art.front || !g.art.back || g.art.madeBack || !g.art.spine || g.art.madeSpine) && backDue(g.id));
    if (!missing.length) continue;
    missing.forEach(g => { autoTried.add(g.id); only.add(g.id); }); ids.push(sh.id);
  }
  if (!ids.length) return;
  const list = CONSOLES.filter(d => ids.includes(d.id) && cfg.systems[d.id] && (cfg.systems[d.id].romDirs || []).length).map(def => ({ def, cfg: cfg.systems[def.id] }));
  if (!list.length) return;
  await gameIdle();


  if (coversBusy || autoRunning || artstudio.busy()) { for (const id of only) { autoTried.delete(id); if (backMemo) delete backMemo[id]; } return; }
  autoRunning = true; coversBusy = true; let done, cut = false; autoJob = new Promise(r => { done = r; });
  try {
    log('Auto covers for', ids.join(','));


    let sentAt = 0; const doneBy = {}, st = autoState = { paused: false, last: null, t: 0 };
    st.send = () => { try { if (alive()) win.webContents.send('covers:auto', { ...st.last, allDone: Object.values(doneBy).reduce((a, b) => a + b, 0), allTotal: only.size, paused: st.paused }); } catch {} };


    let pingGen = libGen, pingAt = Date.now();
    const tell = info => { if (info && info.systemId && info.total) doneBy[info.systemId] = +info.done || 0; st.last = { stage: String(info && info.stage || ''), done: +(info && info.done) || 0, total: +(info && info.total) || 0, system: String(info && info.system || '') };
      const now = Date.now(); if (libGen !== pingGen && now - pingAt >= 20000 && alive() && !launcher.isRunning()) {  pingGen = libGen; pingAt = now; artstudio.forget(); win.webContents.send('library:changed', { coversSoFar: 1 }); }
      if (now - sentAt < 300 || !alive()) return; sentAt = now; st.send(); };
    const rep = await covers.downloadCovers(list, tell, ['front', 'back', 'spine', 'disc'], { only, region: cfg.ui.artRegion, hd: cfg.ui.artHD !== false, ...artOpts(false), tag: 'auto' });
    cut = !!rep.cancelled;
    try { if (alive()) win.webContents.send('covers:auto', { end: true, got: (rep.systems || []).reduce((a, r) => a + (r.front || 0), 0) }); } catch {}
    artstudio.forget();
    const n = (rep.systems || []).reduce((a, r) => a + (r.front || 0) + (r.back || 0) + (r.spine || 0) + (r.disc || 0) + (r.upgraded || 0), 0);

    if (n && alive()) win.webContents.send('library:changed', { covers: (rep.systems || []).reduce((a, r) => a + (r.front || 0), 0) });
  } catch (e) { log('Auto covers failed', e.message); try { if (alive()) win.webContents.send('covers:auto', { end: true, got: 0, failed: true }); } catch {} }
  finally { const st = autoState; autoState = null; if (st) clearInterval(st.t); coversBusy = false; autoRunning = false; autoJob = null;
    if (cut || (st && st.stopped)) for (const id of only) if (backMemo) delete backMemo[id];
    saveBackMemo(); done(); if (!(st && st.stopped)) setTimeout(() => makeBacks(ids).then(() => makeSpines(ids)), 3000); }
}
let autoState = null;
function autoPause(on) { const st = autoState; if (!st || st.stopped) return false; if (st.paused === !!on) return true; if (!covers.pause('auto', on)) return false; st.paused = !!on; clearInterval(st.t); st.t = on ? setInterval(() => { if (!launcher.isRunning()) st.send(); }, 5000) : 0; st.send();  log('Auto covers', on ? 'paused' : 'resumed'); return true; }
const BACK_BAND = { sw2: ['#e60012', '#fff', 'Nintendo Switch 2'], sw: ['#e60012', '#fff', 'Nintendo Switch'], ps5: ['#f2f4f8', '#111318', 'PS5'], ps4: ['#1d4ed8', '#fff', 'PS4'], ps3: ['#141414', '#fff', 'PS3'], ps2: ['#1d3fb8', '#fff', 'PlayStation 2'], psp: ['#141414', '#fff', 'PSP'], wii: ['#f2f2f2', '#222', 'Wii'], wiiu: ['#1fa3d9', '#fff', 'Wii U'], gc: ['#3b2a7a', '#fff', 'GameCube'], n3ds: ['#cf0a2c', '#fff', 'Nintendo 3DS'], x360: ['#57b52d', '#fff', 'Xbox 360'], xbox: ['#2f8f1f', '#fff', 'Xbox'] };
let backsBusy = false;
async function fetchImage(u) {
  const ac = new AbortController(), t = setTimeout(() => ac.abort(), 10000);
  try { const r = await net.fetch(u, { signal: ac.signal }); if (!r.ok) return null; const b = Buffer.from(await r.arrayBuffer()); return b.length > 1000 && b.length < 15e6 ? b : null; } catch { return null; } finally { clearTimeout(t); }
}
async function makeBacks(ids) {
  if (backsBusy || cfg.ui.makeBacks === false || !Array.isArray(ids) || !ids.length) return;
  backsBusy = true; let made = 0;
  try {
    for (const id of ids) {
      const def = CONSOLES.find(c => c.id === id), sc = cfg.systems[id]; if (!def || !sc || !(sc.romDirs || []).length) continue;
      await yieldNow(); await uiQuiet();
      let games = []; try { games = await scanSystemAsync(def, sc); } catch { continue; }
      for (const g of games) {
        if (!g.art || !g.art.front || (g.art.back && !g.art.madeBack) || g.art.madeBack) continue;
        if (launcher.isRunning() || launching) return;
        const buf = await renderBack(id, g.title, g.art.front); if (!buf) continue;
        const dir = paths.artDirFor(sc, g.file); try { fs.mkdirSync(dir, { recursive: true }); await fs.promises.writeFile(path.join(dir, paths.artBase(g.file) + '-backmade.jpg'), buf); made++; } catch (e) { log('made back', g.title, e.message); }
      }
    }
  } finally { backsBusy = false; if (made) { log('Made backs:', made); if (alive()) win.webContents.send('library:changed', {}); } }
}
let spinesBusy = false;
async function makeSpines(ids) {
  if (spinesBusy || cfg.ui.makeBacks === false || !Array.isArray(ids) || !ids.length) return;
  spinesBusy = true; let made = 0;
  try {
    for (const id of ids) {
      const def = CONSOLES.find(c => c.id === id), sc = cfg.systems[id]; if (!def || !sc || !(sc.romDirs || []).length || !CASE[id]) continue;
      await yieldNow(); await uiQuiet();
      let games = []; try { games = await scanSystemAsync(def, sc); } catch { continue; }
      for (const g of games) {
        if (!g.art || !g.art.front || g.art.spine) continue;
        if (launcher.isRunning() || launching) return;
        const buf = await renderSpine(id, g.title, g.art.front); if (!buf) continue;
        const dir = paths.artDirFor(sc, g.file); try { fs.mkdirSync(dir, { recursive: true }); await fs.promises.writeFile(path.join(dir, paths.artBase(g.file) + '-spinemade.jpg'), buf); made++; } catch (e) { log('made spine', g.title, e.message); }
      }
    }
  } finally { spinesBusy = false; if (made) { log('Made spines:', made); if (alive()) win.webContents.send('library:changed', {}); } }
}
async function renderBack(id, title, front) {
  if (!front || !paths.isFile(front)) return null;
  const def = CONSOLES.find(c => c.id === id), info = covers.gameInfo(id, title) || {}, band = BACK_BAND[id] || ['#16161b', '#fff', def ? def.name : ''];
  const shots = []; for (const u of (info.shots || []).slice(0, 3)) { const b = await fetchImage(u); if (b) shots.push(b); }
  const bg = info.bg ? await fetchImage(Array.isArray(info.bg) ? info.bg[0] : info.bg) : null;
  const r = await helperJob('img-tools.html', async () => { const b = await fs.promises.readFile(front); return { mode: 'back', data: new Uint8Array(b.buffer, b.byteOffset, b.length), shots: shots.map(x => new Uint8Array(x.buffer, x.byteOffset, x.length)), bg: bg ? new Uint8Array(bg.buffer, bg.byteOffset, bg.length) : null,
    title, overview: info.overview || '', esrb: info.esrb || '', players: info.players || '', pub: info.pub || '', year: info.year || (info.release ? String(info.release).slice(0, 4) : ''), band: { bg: band[0], fg: band[1], label: band[2] } }; }, 30000, true);
  const m = /^data:image\/jpeg;base64,(.+)$/.exec(String((r.pages || [])[0] || ''));
  if (!m) { log('made back', title, r.err || 'nothing made'); return null; }
  return Buffer.from(m[1], 'base64');
}
async function renderSpine(id, title, front) {
  if (!front || !paths.isFile(front) || !CASE[id]) return null;
  const def = CONSOLES.find(c => c.id === id), info = covers.gameInfo(id, title) || {}, band = BACK_BAND[id] || ['#16161b', '#fff', def ? def.name : ''];
  let logo = null;
  try { const ls = await require('./main/steamgrid').logos({ title, names: covers.lookupNames(title) }, covers.sgMatch); for (const l of ls.slice(0, 2)) { logo = await fetchImage(l.url); if (logo) break; } } catch {}
  if (!logo && info.logo) logo = await fetchImage(info.logo);
  const r = await helperJob('img-tools.html', async () => { const b = await fs.promises.readFile(front); return { mode: 'madespine', data: new Uint8Array(b.buffer, b.byteOffset, b.length), logo: logo ? new Uint8Array(logo.buffer, logo.byteOffset, logo.length) : null,
    title, pub: info.pub || '', ratio: CASE[id][1], lightBody: !['ps2', 'ps3', 'ps4', 'psp', 'gc'].includes(id), band: { bg: band[0], fg: band[1], label: band[2] } }; }, 30000, true);
  const m = /^data:image\/jpeg;base64,(.+)$/.exec(String((r.pages || [])[0] || ''));
  if (!m) { log('made spine', title, r.err || 'nothing made'); return null; }
  return Buffer.from(m[1], 'base64');
}
artstudio.setMaker({ back: renderBack, spine: renderSpine });
const pickWaits = new Map();
let pickSeq = 0;
const pickDrop = () => { for (const f of pickWaits.values()) { try { f({}); } catch {} } pickWaits.clear(); };
let pickHooked = null;
function pickHook() { if (!alive() || pickHooked === win) return; pickHooked = win; try { win.webContents.on('did-start-navigation', (e, url, inPlace, main) => { if (main !== false && !inPlace) pickDrop(); }); win.webContents.on('render-process-gone', pickDrop); win.on('closed', pickDrop); } catch {} }
async function openDialog(parent, o) {
  if (!(linux.isLinux && steamdeck.gameMode() && alive())) return dialog.showOpenDialog(parent, o);
  pickHook();
  const props = o.properties || [], id = ++pickSeq, exts = [...new Set((o.filters || []).flatMap(f => (f && f.extensions) || []).map(x => String(x).toLowerCase()))].filter(x => x !== '*');
  const res = await new Promise(resolve => { pickWaits.set(id, resolve); try { win.webContents.send('pick:open', { id, folder: props.includes('openDirectory'), title: String(o.title || ''), start: String(o.defaultPath || ''), exts }); } catch { pickWaits.delete(id); resolve({}); } });
  return res && res.path ? { canceled: false, filePaths: [String(res.path)] } : { canceled: true, filePaths: [] };
}
const fsCollator = new Intl.Collator(undefined, { numeric: true, sensitivity: 'base' });
const pickedFiles = new Set();
let pnPlan = null;
function fixXenia(c) {
  const sc = c && c.systems && c.systems.x360; if (!sc || !sc.emulator) return c;
  const r = emucfg.resolveExe('x360', emuPath(sc.emulator)); return r.changed ? { ...c, systems: { ...c.systems, x360: { ...sc, emulator: r.exe } } } : c;
}
let launching = false;
function rememberEmus(prev, next) {
  try { if (!prev || !next || !next.systems) return next; const seen = Array.isArray(next.emuSeen) ? next.emuSeen.slice() : (prev.emuSeen || []).slice();
    for (const [id, sc] of Object.entries(prev.systems || {})) { const was = sc && sc.emulator, now = next.systems[id] && next.systems[id].emulator; if (was && was !== now) seen.unshift(was); }
    for (const g of Object.values(next.games || {})) if (g && g.emulator) seen.unshift(g.emulator);
    return { ...next, emuSeen: [...new Set(seen)].slice(0, 20) }; } catch { return next; }
}
const emuPath = p => p ? paths.expand(String(p).trim().replace(/^"(.*)"$/, '$1')) : p;
function gameEmuOverride(systemId, file) { const o = cfg.games && cfg.games[systemId + ':' + file]; return o && o.emulator ? paths.expand(o.emulator) : ''; }
function emuMadeFor(exe, titleId) {
  if (!exe || !titleId) return false; const d = path.dirname(exe);
  return ['custom_configs', path.join('user-files', 'custom_configs'), path.join('user', 'custom_configs')].some(k => paths.isFile(path.join(d, k, titleId + '.json')));
}
function titleIdOf(systemId, file) { try { if (systemId === 'ps5') { const id = kyty.titleId(file); if (id) return id; } if (systemId === 'sw2') return nx2.titleId(file);  const m = /\b([A-Z]{4}\d{5})\b/.exec(file); if (m) return m[1]; if (systemId === 'ps4') { const sfo = path.join(path.dirname(file), 'sce_sys', 'param.sfo'); const b = fs.readFileSync(sfo); const t = /([A-Z]{4}\d{5})/.exec(b.toString('latin1')); if (t) return t[1]; } } catch {} return ''; }
const sw2Added = k => { const v = (cfg.systems.sw2 || {})[k]; return Array.isArray(v) ? [...new Set(v.filter(x => typeof x === 'string' && x && x.length <= 1024))].slice(0, 20) : []; };
function sw2Roots() {
  const r = [path.join(paths.appRoot(), 'Switch 2 emu'), ...sw2Added('buildDirs')], e = emuPath((cfg.systems.sw2 || {}).emulator || '');



  if (e) { let d = path.dirname(e), top = null; for (let i = 0; i < 6 && path.dirname(d) !== d; i++) { if (/switch ?2|eglantine|forks?/i.test(path.basename(d))) top = d; d = path.dirname(d); } if (top) r.push(top); }
  const u = [...new Set(r.map(p => path.resolve(p).toLowerCase()))].map(k => r.find(p => path.resolve(p).toLowerCase() === k));
  return u.sort((a, b) => a.length - b.length);
}
async function sw2BuildList(file) {
  const low = p => path.resolve(p || '.').toLowerCase(), hidden = new Set(sw2Added('buildHidden').map(low));
  const list = (await nx2.builds(sw2Roots())).filter(b => !hidden.has(low(b.exe)));
  for (const [exe, hint] of [[file ? gameEmuOverride('sw2', file) : '', "This game's"], [emuPath((cfg.systems.sw2 || {}).emulator || ''), 'Shelf'], ...sw2Added('buildExes').map(x => [x, 'Added'])]) {
    if (!exe || hidden.has(low(exe)) || list.some(b => low(b.exe) === low(exe)) || !paths.isFile(exe)) continue;
    const b = await nx2.buildOf(exe, hint); if (b) list.push(b);
  }
  return list;
}
const ALT_ARGS = [[/desmume/i, '"{rom}"'], [/visualboyadvance|vbam/i, '"{rom}"'], [/mgba/i, '-f "{rom}"'], [/melonds/i, '-f "{rom}"'], [/duckstation/i, '-fullscreen -batch -nogui -- "{rom}"']];
const RA_CORE_NAME = { swanstation: 'SwanStation', mesen: 'Mesen', snes9x: 'Snes9x', mupen64plus_next: 'Mupen64Plus-Next', gambatte: 'Gambatte', mgba: 'mGBA', melondsds: 'melonDS DS', genesis_plus_gx: 'Genesis Plus GX', flycast: 'Flycast',
  mednafen_saturn: 'Beetle Saturn', mednafen_pce_fast: 'Beetle PCE Fast', fbneo: 'FinalBurn Neo', picodrive: 'PicoDrive', stella: 'Stella', handy: 'Handy', mednafen_wswan: 'Beetle Cygne', dosbox_pure: 'DOSBox Pure' };
function retroCore(exe, core) {
  const dir = path.dirname(exe), dirs = [path.join(dir, 'cores')];
  for (const cfgFile of [path.join(dir, 'retroarch.cfg'), path.join(process.env.APPDATA || '', 'RetroArch', 'retroarch.cfg')]) {
    let t = ''; try { t = fs.readFileSync(cfgFile, 'utf8'); } catch { continue; }
    const m = /^\s*libretro_directory\s*=\s*"([^"]*)"/m.exec(t); if (m && m[1] && m[1] !== 'default') dirs.unshift(m[1].replace(/^:[\\/]?/, dir + path.sep));
    break;
  }
  for (const d of dirs) { const f = path.join(d, core + '_libretro.dll'); if (paths.isFile(f)) return f; }
  return null;
}
async function launchGameNow(systemId, file, sc) {
  if (systemId === 'ps4' && /\.pkg$/i.test(file)) throw new Error('This PS4 game is still a .pkg package, which shadPS4 can\'t run. Extract it to a folder first (current shadPS4 builds no longer install packages themselves) with a PKG extractor such as PKG Editor or the ShadPS4Plus pkg_extractor, into a folder inside your PS4 games folder. Once that folder has an eboot.bin in it, the game shows up here as installed.');


  if (rocket.useFor(systemId, cfg)) { const via = await launchViaRocket(systemId, file, sc); if (via) return via; }
  if (systemId === 'x360') sc.emulator = emucfg.resolveExe('x360', sc.emulator).exe;


  { const def = CONSOLES.find(c => c.id === systemId), con = def ? def.name : systemId, emu = (def && def.emulatorName) || 'its emulator';
    if (!sc.emulator) throw new Error(`No emulator is set up for ${con} yet. Choose ${emu} in Settings → ${con} → Emulator.`);
    if (!paths.isFile(sc.emulator)) throw new Error(`${emu} isn't at ${sc.emulator} any more. Choose it again in Settings → ${con} → Emulator.`); }


  const ipl = systemId === 'gc' && sc.useIpl;
  const extra = ipl ? ['-C', 'Dolphin.Core.SkipIPL=False'] : [];

  if (ipl && sc.hideDolphinWarnings) extra.push('-C', 'Dolphin.Interface.UsePanicHandlers=False');
  await setupPending(sc.emulator);
  emucfg.beforeLaunch(systemId, sc.emulator, { quitCombo: cfg.ui.quitCombo === false ? null : (cfg.ui.quitComboKeys || 'l3+r3') }); extra.push(...emucfg.launchArgs(systemId, sc.emulator));

  let rom = systemId === 'n3ds' ? await n3ds.bootFile(file, sc.emulator, t => { if (alive()) win.webContents.send('launch:status', String(t)); }) : file;
  if (systemId === 'sw2') { rom = nx2.bootFile(file); log('Switch 2 launch:', path.basename(nx2.gameRoot(file)), rom !== file ? '(newest update)' : ''); }

  let env = null;

  if (systemId === 'ps5' && /^(kyty_)?launcher\.exe$/i.test(path.basename(sc.emulator || ''))) { const emu = path.join(path.dirname(sc.emulator), 'kyty_emulator.exe'); if (paths.isFile(emu)) sc.emulator = emu; else sc.viaLauncher = true; }

  if (systemId === 'ps5' && sc.viaLauncher) { const ui = ['kyty_launcher.exe', 'launcher.exe'].map(n => path.join(path.dirname(sc.emulator || ''), n)).find(paths.isFile); if (!ui) throw new Error("Kyty's launcher (kyty_launcher.exe) isn't next to kyty_emulator.exe. Turn off \"Start games through Kyty's launcher\" in Settings → PS5, or check the emulator path."); log('PS5 launch: through the launcher'); sc.emulator = ui; sc.gameArgs = ''; sc.coverSeconds = 1; extra.length = 0; }
  else if (systemId === 'ps5') { const k = await kyty.spec(sc.emulator, file);  extra.push(...k.args); env = k.env; rom = k.dir; log('PS5 launch:', path.basename(rom), k.args.filter(x => /^--/.test(x)).join(' '), env ? '(preset)' : ''); }


  if (systemId === 'sw' && /ryujinx|ryubing/i.test(path.basename(sc.emulator || '')) && /^\s*-f\s+-g\s+"\{rom\}"\s*$/.test(sc.gameArgs || '')) { sc = { ...sc, gameArgs: '--fullscreen "{rom}"' }; log('Switch launch: Ryujinx options'); }



  { const def0 = CONSOLES.find(c => c.id === systemId), b = path.basename(sc.emulator || '');
    if (def0 && def0.retro && !/retroarch/i.test(b) && (!sc.gameArgs || sc.gameArgs === def0.gameArgs)) { const alt = ALT_ARGS.find(([re]) => re.test(b));
      if (alt && alt[1] !== sc.gameArgs) { sc = { ...sc, gameArgs: alt[1] }; log('Launch options for', b); } } }


  { const def = CONSOLES.find(c => c.id === systemId);
    if (def && def.raCore && (linux.isLinux ? linux.isRetroArch(sc.emulator) : /^retroarch\.exe$/i.test(path.basename(sc.emulator || '')))) {
      let core = linux.isLinux ? linux.retroCore(sc.emulator, def.raCore) : retroCore(sc.emulator, def.raCore); const nm = RA_CORE_NAME[def.raCore] || def.raCore;

      if (!core && process.platform === 'win32') { const say = t => { if (alive()) win.webContents.send('launch:status', t); }; say(`Getting RetroArch's ${nm} core…`);
        try { core = await racores.get(sc.emulator, def.raCore, p => say(`Getting RetroArch's ${nm} core… ${p}%`)); } catch (e) { log('Core download failed:', def.raCore, e.message); throw new Error(`RetroArch doesn't have the ${nm} core for ${def.name} yet, and it couldn't be downloaded (${e.message}). In RetroArch: Main Menu → Online Updater → Core Downloader → ${nm}, then press Play again.`); } }
      if (!core) throw new Error(`RetroArch doesn't have the ${nm} core for ${def.name} yet. In RetroArch: Main Menu → Online Updater → Core Downloader → ${nm}, then press Play again.`);
      sc.gameArgs = `-f -L "${core}" "{rom}"`; log('RetroArch launch:', def.id, path.basename(core)); } }

  if (systemId === 'gc' || systemId === 'wii' || /dolphin/i.test(path.basename(sc.emulator || ''))) await wiimote.pause();
  await taskbarHide();
  let r; try { r = launcher.launchGame(sc, rom, onExit, extra, env); } catch (e) { wiimote.resume(); taskbarShow('the game did not start'); throw e; } runKind = 'game'; pendingPower = null; launcher.setRunningName(gameTitleOf(systemId, file)); if (linux.isLinux) linuxpad.begin(() => closeGame());

  if (systemId === 'gc' || systemId === 'wii' || /dolphin/i.test(path.basename(sc.emulator || ''))) setTimeout(() => { if (launcher.isRunning()) wiimote.watch(); }, 4000);
  lastLaunch = { systemId, at: Date.now(), rom: String(rom || ''), exe: String(sc.emulator || '') }; historyStart(systemId + ':' + file);
  const def = CONSOLES.find(c => c.id === systemId);
  if (cfg.ui.homeMenu !== false) homemenu.begin({ systemId, exe: sc.emulator, systemName: def ? def.name : systemId, hotkeys: sc.hotkeys, file });
  const base = ipl ? (sc.iplCoverSeconds ?? 2.5) : (+sc.coverSeconds || 0);


  watchPad({ appPid: r.pid, home: true });




  const vid = sc.bootOnLaunch !== false && !ipl && !!(themes.list([systemId])[systemId] || {}).boot;
  const slide = sc.insertAnim !== false && !vid && !ipl, minMs = slide ? 3500 : 800;
  const want = base > 0 ? base + (padwatch.isRunning() ? 3 : 0) : 0;
  const cover = coverWhileStarting(slide ? Math.max(want, minMs / 1000 + .5) : want);
  if (coverTimer) coverTimer.minMs = minMs;

  const seq = ++noCoverSeq;
  const qs = quitSeq;
  if (!(cover > 0)) for (const ms of [2500, 4500]) setTimeout(() => { if (seq === noCoverSeq && qs === quitSeq && launcher.isRunning()) { padwatch.front(); homemenu.ready(); homemenu.raise(); } }, ms);
  return { ...r, cover };
}
async function launchViaRocket(systemId, file, sc) {
  const exe = cfg.rocket && cfg.rocket.exe;
  if (!exe || !paths.isFile(exe)) throw new Error("RocketLauncher isn't where Settings → Consoles says. Find it again there, or start this console with its emulator.");
  const list = await rocket.systems(exe), system = String(sc.rocketSystem || '').trim() || rocket.nameFor(systemId, list);
  const a = rocket.argsFor({ system, file, list, plugin: cfg.rocket.frontend || '' });
  if (!a.known && cfg.rocket.mode === 'all' && sc.viaRocket !== true) return null;
  if (a.known && a.ready === false) throw new Error(`RocketLauncher has no emulator set for ${system} yet. Set one in RocketLauncherUI, or start this console with its emulator (Settings → Consoles).`);
  await taskbarHide();
  const t0 = Date.now();
  const done = info => { rocket.lastError(exe, t0).then(err => { if (err && info && !info.error && info.code !== -1) log('RocketLauncher said:', err); onExit(err && info && !info.error ? { ...info, error: 'RocketLauncher: ' + err } : info); }, () => onExit(info)); };
  let r; try { r = launcher.launchRocket(exe, a.args, done); } catch (e) { taskbarShow('the game did not start'); throw e; }
  runKind = 'game'; pendingPower = null; launcher.setRunningName(gameTitleOf(systemId, file));
  log('RocketLauncher launch:', systemId, '-s', system, a.inRoms ? '(by name)' : '(by path)');
  lastLaunch = { systemId, at: Date.now() }; historyStart(systemId + ':' + file);
  const def = CONSOLES.find(c => c.id === systemId);
  if (cfg.ui.homeMenu !== false) homemenu.begin({ systemId, exe, systemName: def ? def.name : systemId, hotkeys: {}, file });
  watchPad({ appPid: r.pid, home: true });
  return { ...r, cover: coverWhileStarting(1) };
}
let rommLib = null, rommSyncing = null, rommDl = null, rommLocal = null, rommSyncedOnce = false;
function rommApply() { const r = cfg.romm || {}, k = cfg.keys || {}; try { romm.setServer(r.server || '', { skipTlsVerify: !!r.skipTls }); const o = romm.originOf(r.server); let t = k.rommToken || '';
  if (t && !k.rommTokenServer && o) cfg.keys = { ...k, rommTokenServer: o }; else if (t && k.rommTokenServer !== o) t = '';
  romm.setToken(t); } catch (e) { log('RomM', e.message); } }
function rommKeysFor(next) { const k = cfg.keys || {}, o = romm.originOf(next && next.romm && next.romm.server), bound = k.rommTokenServer || romm.originOf(cfg.romm && cfg.romm.server);
  const keep = !!k.rommToken && !!o && o === bound; if (k.rommToken && !keep) log('RomM: the server address changed, so the old sign-in was dropped (it belongs to the other server)');
  return { rommToken: keep ? k.rommToken : '', rommTokenServer: keep ? bound : '' }; }
const rommOn = () => !!(cfg.romm && cfg.romm.server && (cfg.keys || {}).rommToken);
const rommDir = sysId => { const d = ((cfg.systems[sysId] || {}).romDirs || [])[0]; return d ? (emuPath(d) || d) : path.join(app.getPath('userData'), 'RomM games', sysId); };
const rommSafe = n => String(n || 'game').replace(/[<>:"/\\|?*\u0000-\u001f]/g, '_').replace(/[. ]+$/, '').slice(0, 180) || 'game';
const rommLocalFile = () => path.join(app.getPath('userData'), 'romm-local.json');
function rommLocalGet() { if (!rommLocal) { try { rommLocal = JSON.parse(fs.readFileSync(rommLocalFile(), 'utf8')) || {}; } catch { rommLocal = {}; } } return rommLocal; }
function rommLocalSet(id, file) { const m = rommLocalGet(); m[id] = file; try { fs.writeFileSync(rommLocalFile(), JSON.stringify(m)); } catch {} }
async function rommLoad() { if (!rommOn()) { rommLib = null; return null; } try { rommLib = await romm.cached(); } catch { rommLib = null; } return rommLib; }
function rommGames(sysId, local) {
  const L = (rommOn() && cfg.romm.cloud !== false && rommLib && rommLib.consoles && rommLib.consoles[sysId]) || []; if (!L.length) return [];
  const dir = rommDir(sysId), have = new Set(local.map(g => String(g.file || '').toLowerCase())), titles = new Set(local.map(g => String(g.title || '').toLowerCase())), done = rommLocalGet(), out = [];
  for (const r of L) {
    const file = path.join(dir, rommSafe(r.file || r.title)), got = done[r.rommId];
    if (have.has(file.toLowerCase()) || (got && have.has(String(got).toLowerCase())) || titles.has(String(r.title || '').toLowerCase())) continue;


    const here = got && paths.isFile(got) ? got : null, f = here || file;
    out.push({ kind: 'rom', id: sysId + ':' + f, title: r.title, file: f, ext: path.extname(f).slice(1).toLowerCase(), sizeBytes: r.size || null, added: Date.parse(r.updatedAt || '') || 0,
      info: covers.gameInfo(sysId, r.title) || { summary: r.summary || undefined, released: r.released || undefined, genres: r.genres || undefined },
      art: { front: r.cover ? fileUrl(r.cover) : null }, romm: { id: r.rommId, size: r.size || null, multi: !!r.multi, cloud: !here } });
  }
  return out;
}
function rommSync(delayMs = 0) {
  if (rommSyncing || !rommOn()) return rommSyncing;
  rommSyncing = new Promise(r => setTimeout(r, delayMs)).then(async () => {
    const before = rommLib ? rommLib.count : -1, lib = await romm.library({}); if (!lib || !lib.consoles) return lib; rommLib = lib;
    const cv = await romm.covers(Object.values(lib.consoles).flat(), { max: 500 }).catch(() => null); if (cv && cv.downloaded) rommLib = await romm.cached().catch(() => rommLib);
    if (alive() && (lib.fetched || lib.removed || (cv && cv.downloaded) || before !== lib.count)) win.webContents.send('library:changed', { romm: 1 });
    log('RomM sync:', lib.count, 'games', lib.offline ? '(offline: the saved copy)' : '', lib.skipped && lib.skipped.platforms ? `(${lib.skipped.platforms} platforms Blackstone has no shelf for)` : ''); return lib;
  }).catch(e => { log('RomM sync', e.message); return null; }).finally(() => { rommSyncing = null; });
  return rommSyncing;
}
async function rommFetch(sysId, file) {
  const lo = String(file).toLowerCase(), L = (rommLib && rommLib.consoles && rommLib.consoles[sysId]) || [], dir = rommDir(sysId);
  const r = L.find(x => path.join(dir, rommSafe(x.file || x.title)).toLowerCase() === lo); if (!r) return null;
  const got = rommLocalGet()[r.rommId]; if (got && paths.isFile(got)) return got;
  const say = t => { if (alive()) win.webContents.send('launch:status', t); };
  const mb = n => n >= 1e9 ? (n / 1e9).toFixed(1) + ' GB' : Math.max(1, Math.round(n / 1e6)) + ' MB';
  say('Getting it from RomM…'); const ctl = new AbortController(); rommDl = ctl;
  try {
    await fs.promises.mkdir(dir, { recursive: true });
    const res = await romm.download(r, dir, { signal: ctl.signal, onProgress: p => { if (p && p.phase === 'download' && p.total) say(`Getting it from RomM… ${Math.floor(100 * p.received / p.total)}% of ${mb(p.total)}`); else if (p && p.phase === 'extract') say('Unpacking it…'); } });
    const f = res && (res.file || res.zip); if (!f || !paths.isFile(f)) throw new Error("RomM's download didn't give a game file.");
    if (res.zip && res.extracted === false) throw new Error(`${r.title} came as a zip Blackstone couldn't unpack. It's in ${dir}.`);
    rommLocalSet(r.rommId, f); log('RomM download:', r.title, res.resumed ? '(resumed)' : '', res.verified ? '(checked)' : ''); return f;
  } catch (e) {
    const why = { aborted: 'Download stopped. Press Play again to carry on from where it was.', 'hash-mismatch': "The download didn't match RomM's copy (checked and removed). Press Play to try again.", auth: 'RomM turned Blackstone away: pair it again in Settings → Accounts & services → RomM.', 'not-found': "RomM doesn't have that game any more.", 'no-space': 'Not enough free space for it on this drive.', offline: "RomM can't be reached right now." }[e && e.code];
    throw new Error(why || ('RomM: ' + (e && e.message || e)));
  } finally { if (rommDl === ctl) rommDl = null; }
}
const rommSaveToken = t => { cfg = persistCfg(config.normalize({ ...cfg, keys: { ...cfg.keys, rommToken: String(t || ''), rommTokenServer: t ? romm.originOf(cfg.romm && cfg.romm.server) : '' } })); rommApply(); };
const busyCheck = () => { if (launching || launcher.isRunning()) throw new Error(launcher.busyMessage()); };
function gameTitleOf(systemId, file) { try { const s = (lastLib || []).find(x => x.id === systemId), lo = String(file).toLowerCase(), g = s && (s.games || []).find(x => String(x.file || '').toLowerCase() === lo); if (g && g.title) return String(g.title); } catch {}
  const f = String(file || ''), b = path.basename(f); return /^(main|.+\.rpx)$/i.test(b) ? path.basename(path.dirname(path.dirname(f))) : /^(eboot\.bin|default\.xex)$/i.test(b) ? path.basename(path.dirname(f)) : path.basename(b, path.extname(b)); }
function pcTitleOf(id, def) { try { for (const s of lastLib || []) { const g = (s.games || []).find(x => x.id === id); if (g && g.title) return String(g.title).slice(0, 120); } } catch {} return def; }
function pcCfgTrailer(id) { const t = cfg && cfg.games && cfg.games[id] && cfg.games[id].trailer; if (typeof t !== 'string') return undefined; const m = /^yt:([\w-]{6,20})$/.exec(t); if (m) return 'https://www.youtube.com/watch?v=' + m[1]; if (t === 'none') return null; return undefined; }
const STORE_NAME = { epic: 'Epic Games', ubisoft: 'Ubisoft', ea: 'EA', xbox: 'Xbox', gog: 'GOG' };
const pcLookup = id => { id = String(id || ''); const m = /^steam-(\d{1,10})$/.exec(id); if (m) { const info = steamart.gameInfo(m[1]) || {}; return { id, appid: m[1], title: pcTitleOf(id, '') || String(info.name || '') }; } const g = pcgames.byId(id); return g ? { id, title: g.title } : null; };
const pcGameOf = id => { const g = pcLookup(id); if (!g) throw new Error("That game isn't on the shelf any more."); return g; };
let pcCoverT = 0;
const pcCoverBump = (id, part) => { const parts = part ? [part] : ['front', 'back', 'spine', 'disc', 'logo']; for (const p of parts) { const f = id && pccovers.cover(id, p); if (f) artBump(f); } };
const pcCoverChanged = (id, part) => { pcCoverBump(id, part); scanCfg = null; clearTimeout(pcCoverT); pcCoverT = setTimeout(() => { if (alive()) win.webContents.send('library:changed', { pcCover: 1 }); }, 700); };
const gameThemeDir = () => path.join(app.getPath('userData'), 'game-themes');
const gameThemeSafe = id => String(id || '').toLowerCase().replace(/[^a-z0-9._-]+/g, '-').slice(0, 160) || 'game';
const GAME_THEME_EXTS = ['mp3', 'ogg', 'flac', 'wav', 'm4a'];
function gameThemeFile(id) {
  const b = path.join(gameThemeDir(), gameThemeSafe(id));
  for (const e of GAME_THEME_EXTS) { const p = b + '.' + e; try { if (fs.statSync(p).isFile()) return p; } catch {} }
  return null;
}
async function refreshGameArt(a) {
  a = a || {};
  if (a.systemId && a.file) {
    const def = CONSOLES.find(c => c.id === a.systemId), sc = def && cfg.systems[def.id];
    if (!def || !sc) return { ok: false };
    try {
      const games = await scanSystemAsync(def, sc), g = games.find(x => x.file === a.file);
      if (g) await covers.downloadCovers([{ def, cfg: sc }], () => {}, { [def.id]: ['redo-front', 'redo-back', 'redo-spine', 'redo-disc'] }, { only: new Set([g.id]), region: cfg.ui.artRegion, hd: cfg.ui.artHD !== false });
      log('Art looked up again for', def.name, a.file);
    } catch (e) { log('Refresh console art', e.message); }
    try { manuals.autoFetch([{ def, cfg: sc }], {}).catch(() => {}); } catch {}
    if (alive()) win.webContents.send('library:changed', { covers: 1 });
    return { ok: true };
  }
  const pid = String(a.id || ''), g = pcLookup(pid);
  if (!g) return { ok: false };
  const title = (cfg.games && cfg.games[pid] && cfg.games[pid].title) || g.title || '';
  for (const part of ['front', 'back', 'spine', 'disc', 'logo']) {
    try {
      const r = await pccovers.options({ id: pid, title, appid: g.appid }, part), list = r.list || [];
      const pick = list.find(x => x.source === 'launchbox') || list.find(x => x.source === 'steamgriddb') || list.find(x => x.source === 'steamstore') || list.find(x => x.source === 'steam');
      if (pick && pick.key !== 'current') await pccovers.use(pid, pick.key, part);
    } catch (e) { log('Refresh PC art', part, e.message); }
  }
  pcCoverChanged();
  log('PC art looked up again for', title || pid);
  return { ok: true };
}
function trainerExeForId(id) {
  const key = String(id || '').slice(0, 2048), v = cfg.games && cfg.games[key], exe = v && v.trainer ? String(v.trainer).trim() : '';
  if (!exe) return '';
  try { const f = paths.expand(exe.replace(/^"(.*)"$/, '$1')); return paths.isFile(f) ? f : ''; } catch { return ''; }
}
async function launchTrainerForId(id) {
  const key = String(id || '').slice(0, 2048);
  const v = cfg.games && cfg.games[key];
  const exe = v && v.trainer ? String(v.trainer).trim() : '';
  if (!exe) return;
  const file = paths.expand(exe.replace(/^"(.*)"$/, '$1'));
  if (!paths.isFile(file)) {
    log('Trainer not found', key, file);
    if (alive()) win.webContents.send('app:notice', `Trainer not found: ${file}`);
    return;
  }
  try {
    const cmd = `Start-Process -FilePath '${file.replace(/'/g, "''")}'; Start-Sleep -Milliseconds 300; Get-CimInstance Win32_Process | Where-Object { $_.ExecutablePath -eq '${file.replace(/'/g, "''")}' } | Select-Object -First 1 -ExpandProperty ProcessId`;
    const pid = await new Promise(res => { try { const p = spawn('powershell.exe', ['-NoProfile', '-NonInteractive', '-ExecutionPolicy', 'Bypass', '-WindowStyle', 'Hidden', '-Command', cmd], { windowsHide: true }); let out = ''; p.stdout && p.stdout.on('data', d => out += d); p.on('error', () => res(0)); p.on('close', () => res(parseInt(String(out).trim().split(/\s+/).pop(), 10) || 0)); } catch { res(0); } });
    if (pid && gamewatch.active()) { try { gamewatch.active().launchPids.set(pid, { pid, name: path.basename(file), exe: file, ppid: 0, why: 'trainer' }); log('Trainer launched', key, file, '(pid ' + pid + ')'); } catch { log('Trainer launched', key, file); } }
    else { const err = await shell.openPath(file); if (err) throw new Error(err); log('Trainer launched', key, file); }
  } catch (e) {
    const msg = String(e.message || e);
    if (/elevation/i.test(msg)) {
      try {
        const esc = file.replace(/'/g, "''");
        const p = spawn('powershell.exe', ['-NoProfile', '-NonInteractive', '-WindowStyle', 'Hidden', '-Command', `Start-Process -FilePath '${esc}' -Verb RunAs`], { windowsHide: true, stdio: 'ignore', detached: true });
        p.on('error', () => {});
        p.unref();
        log('Trainer elevated', key, file);
        return;
      } catch {}
    }
    log('Trainer failed', key, msg);
    if (alive()) win.webContents.send('app:notice', `Trainer falhou: ${msg}`);
  }
}
async function fanartTest(key) {
  try { const r = await net.fetch(`https://webservice.fanart.tv/v3/movies/tt0111161?api_key=${encodeURIComponent(String(key))}`); if (r.status === 401 || r.status === 403) return { ok: false, error: 'not accepted' }; const j = await r.json(); return j && j.name ? { ok: true } : { ok: false, error: j && j['error message'] || 'unexpected answer' }; } catch (e) { return { ok: false, error: e.message }; } }
let tvScanning = false;
const oldReading = () => paths.findOldReading({ current: paths.readingRoot(), logFile: LOG, known: (cfg.ui.installs || []).filter(x => typeof x === 'string'), home: require('os').homedir() });
let readingCopy = null;
const MODEL_HEAVY = 8 * 1048576;
let noCoverSeq = 0;
function dropOptimized(systemId, kind) { try { const t = themes.list([systemId])[systemId], p = t && t[kind]; if (!p || !/\.(glb|gltf)$/i.test(p)) return; const dir = path.join(path.dirname(p), '.optimized'), base = path.basename(p, path.extname(p)).toLowerCase() + '-';
  for (const f of fs.readdirSync(dir)) if (f.toLowerCase().startsWith(base)) fs.unlinkSync(path.join(dir, f)); } catch {} }
function optimizedPath(p, st) { st = st || fs.statSync(p); return path.join(path.dirname(p), '.optimized', `${path.basename(p, path.extname(p))}-${st.size}-${Math.floor(st.mtimeMs)}.glb`); }
const logoDir = () => path.join(app.getPath('userData'), 'logo-find');
let logofindReady = false;
const logofind = () => { const L = require('./main/logofind'); if (!logofindReady) { logofindReady = true; L.init({ log }); } return L; };
const logoSys = id => { if (typeof id !== 'string' || !CONSOLES.some(c => c.id === id)) throw new Error('Unknown system.'); return id; };
let coversBusy = false, autoJob = null;
const idList = v => (Array.isArray(v) ? v : []).filter(x => typeof x === 'string');
let coversUserCancel = false;
let romWatchers = [], romWatchT = 0, romWatchKey = null, romMissing = new Set(), romRetryT = 0;
function watchRoms() {
  const dirs = new Set(); Object.values(cfg.systems || {}).forEach(s => { if (s && s.enabled !== false) (s.romDirs || []).forEach(d => dirs.add(d)); });

  const key = [...dirs].sort().join('\n'); if (key === romWatchKey) return; romWatchKey = key;
  romWatchers.forEach(w => { try { w.close(); } catch {} }); romWatchers = [];
  for (const d of dirs) romWatchDir(d);


  for (const d of [...romMissing]) if (!dirs.has(d)) romMissing.delete(d);
  romRetrySoon();
}
function romPoke() { scanForget();  clearTimeout(romWatchT); romWatchT = setTimeout(function fire() { if (launcher.isRunning()) { romWatchT = setTimeout(fire, 15000); return; } if (alive()) win.webContents.send('library:changed', { watch: 1 }); }, 8000); }
const romWatchEv = (ev, name) => { if (name && /(^|[\\/])(covers|\.optimized|\.manual-originals)([\\/]|$)|-manual-|\.(png|jpe?g|json|txt|ini|tmp|part|srm|sav|sra|state(\d+|\.auto)?|st\d|ss\d|mcd|mcr|ps2|dsv|eep|fla|flash|mpk|bkr|brm|rtc|bak|log|cfg|lock|db|sqlite|db-journal|crdownload)$/i.test(name)) return; romPoke(); };
async function romWatchSubs(d, top) {
  let ents = []; try { ents = await fs.promises.readdir(d, { withFileTypes: true }); } catch { return; }
  let k = 0;
  for (const e of ents) {
    if (!e.isDirectory() || e.name.startsWith('.') || /^(covers|manuals)$/i.test(e.name)) continue;
    if (!romWatchers.includes(top) || ++k > 2000) return;
    if (k % 8 === 0) { await new Promise(r => setImmediate(r)); if (!romWatchers.includes(top)) return; }
    try { const s = fs.watch(path.join(d, e.name), romWatchEv); s.bsSubOf = d; s.on('error', () => { try { s.close(); } catch {} romWatchers = romWatchers.filter(x => x !== s); }); romWatchers.push(s); } catch {}
  }
}
function romWatchDir(d) {
  try { const w = fs.watch(d, { recursive: !linux.isLinux }, romWatchEv);
    w.bsDir = d; if (linux.isLinux) setImmediate(() => romWatchSubs(d, w).catch(() => {}));


    w.on('error', e => { if (!romWatchers.includes(w)) return; try { w.close(); } catch {} romWatchers = romWatchers.filter(x => x !== w); romMissing.add(d); romWatchKey = null; log('Games folder watch stopped (' + ((e && e.code) || 'error') + '), trying it again every minute:', d); romRetrySoon(); });
    romWatchers.push(w); if (romMissing.has(d)) { romMissing.delete(d); log('Games folder is back, watching it:', d); romPoke(); } } catch { romMissing.add(d); }
}
let romRetrying = false;
function romRetrySoon() { clearTimeout(romRetryT); romRetryT = 0; if (romMissing.size) romRetryT = setTimeout(romRetry, 60000); }
async function romRetry() {
  romRetryT = 0; if (romRetrying) return; if (launcher.isRunning() || launching) return romRetrySoon();
  romRetrying = true;
  try { for (const d of [...romMissing]) { let ok = false; try { ok = (await fs.promises.stat(d)).isDirectory(); } catch {}
    if (ok && romMissing.has(d) && !launcher.isRunning() && !romWatchers.some(w => w.bsDir === d)) romWatchDir(d); } }
  finally { romRetrying = false; }
  if (!romRetryT) romRetrySoon();
}
const sysList = ids => CONSOLES.filter(d => ids.includes(d.id) && cfg.systems[d.id] && (cfg.systems[d.id].romDirs || []).length).map(def => ({ def, cfg: cfg.systems[def.id] }));
let manualsBusy = false, findToken = null;
let lastLaunch = null;
const xeniaach = require('./main/xeniaach');
const xeniaExe = () => { const sc = cfg.systems && cfg.systems.x360; if (!sc || !sc.emulator) return null; try { return emucfg.resolveExe('x360', emuPath(sc.emulator)).exe; } catch { return null; } };
const rpcs3troph = require('./main/rpcs3troph');
const rpcs3Exe = () => { const sc = cfg.systems && cfg.systems.ps3; return sc && sc.emulator ? emuPath(sc.emulator) : null; };
require('./main/homeach').init({ ra, xeniaach, rpcs3troph, xeniaExe, rpcs3Exe, fileUrl, trophyCache: path.join(app.getPath('userData'), 'trophy-packs'),
  game: (systemId, file) => { const s = (lastLib || []).find(x => x.id === systemId), lo = String(file || '').toLowerCase(); return (s && (s.games || []).find(x => String(x.file || '').toLowerCase() === lo)) || null; } });
const STARTUP_LNK = () => path.join(process.env.APPDATA || '', 'Microsoft', 'Windows', 'Start Menu', 'Programs', 'Startup', 'Blackstone.lnk');
function psRun(script) {
  return new Promise((resolve, reject) => {
    const enc = Buffer.from("$ProgressPreference = 'SilentlyContinue'\n" + script, 'utf16le').toString('base64');
    require('child_process').execFile('powershell.exe', ['-NoProfile', '-NonInteractive', '-ExecutionPolicy', 'Bypass', '-EncodedCommand', enc], { windowsHide: true, timeout: 20000 }, (err, out, errOut) => err ? reject(new Error((paths.psError(errOut) || err.message).slice(0, 300))) : resolve(String(out)));
  });
}
const loginItem = () => ({ path: process.env.PORTABLE_EXECUTABLE_FILE || process.execPath, args: WINDOWED ? ['--windowed'] : [] });
const LINUX_AUTOSTART = () => path.join(process.env.XDG_CONFIG_HOME || path.join(require('os').homedir(), '.config'), 'autostart', 'blackstone.desktop');
const desktopQuote = s => '"' + String(s).replace(/(["`$\\])/g, '\\$1').replace(/\\/g, '\\\\').replace(/%/g, '%%') + '"';
const linuxAutostartText = exe => ['[Desktop Entry]', 'Type=Application', 'Name=Blackstone', 'Comment=Your games on a shelf', 'Exec=' + desktopQuote(exe), 'Terminal=false', 'X-GNOME-Autostart-enabled=true', ''].join('\n');
if (process.platform === 'linux') app.whenReady().then(() => { try { const exe = linux.stableAppImage(); const f = LINUX_AUTOSTART(); if (exe && fs.existsSync(f)) { const want = linuxAutostartText(exe); if (fs.readFileSync(f, 'utf8') !== want) { fs.writeFileSync(f + '.tmp', want); fs.renameSync(f + '.tmp', f); log('Start at login: pointed at', exe === process.env.APPIMAGE ? 'this AppImage' : 'Blackstone.AppImage'); } } } catch (e) { log('Start at login: not refreshed:', e.message); } });
const songs = require('./main/songs');
const soundpacks = require('./main/soundpacks');
soundpacks.init(log);
const sndSend = (ch, d) => { if (alive()) try { win.webContents.send(ch, d); } catch {} };
var moreShotsMod = null;
function moreShotsInit() {
  if (moreShotsMod) return moreShotsMod; const M = require('./main/moreshots'), ss = require('./main/screenscraper'), dl = (u, dest) => covers.downloadEx(u, dest);
  const match = (list, game) => covers.matchName(list.map(x => ({ ...x, n: covers.norm(x.name) })), game.title);
  M.init({ dataDir: app.getPath('userData'), log, fileUrl,
    sources: [M.ssSource(ss, { match, discId: covers.discId }),
      M.lrSource({ systems: covers.LIBRETRO || {}, index: id => covers.libretroIndex(id), match: (names, g, region) => covers.libretroMatch(names, g, region), region: () => cfg.ui.artRegion, download: dl }),
      M.igdbSource({ client: igdbInit().client, onFound: (s, g, r) => igdbInit().put(s, g, r.hit), download: dl })],

    decode: async buf => { const im = nativeImage.createFromBuffer(buf); return im.isEmpty() ? null : im.resize({ width: 9, height: 8, quality: 'good' }).toBitmap(); },
    fetchBuf: u => /^https:\/\/images\.launchbox-app\.com\//.test(String(u)) ? fetchImage(u) : null });
  return (moreShotsMod = M);
}
function moreShotsInfo(sysId, g, info) { try { info = igdbInit().merge(sysId, g, info); } catch {} try { return moreShotsInit().merge(sysId, g, info); } catch { return info; } }
function moreShotsBg(lib) {
  const auto = cfg.ui.autoCovers !== false, shotsOn = cfg.ui.moreShots !== false; let ig = false; try { ig = igdbInit().client.ready(); } catch {}
  if (!(auto && shotsOn) && !ig) return; const M = moreShotsInit(), items = [];
  for (const sh of lib || []) if (sh && sh.kind === 'console') for (const g of sh.games || []) if (g && g.kind === 'rom' && g.file) items.push({ sysId: sh.id, game: g, base: (g.info && g.info.shots) || [] });
  if (!items.length) return;
  const wait = async () => { await gameIdle(); for (let i = 0; i < 120 && alive() && (coversBusy || artstudio.busy()); i++) await new Promise(r => setTimeout(r, 5000)); await uiQuiet(); await gameIdle(); };
  const shots = shotsOn ? M.background(items, { stop: () => !alive(), wait, ...(auto ? {} : { only: ['igdb'] }) }) : Promise.resolve();
  shots.then(() => { if (ig) return igdbInfoBg(lib, wait); }).catch(e => log('IGDB info:', e && e.message));
}
var igdbMod = null;
function igdbInit() {
  if (igdbMod) return igdbMod; const I = require('./main/igdb');
  I.init({ dataDir: app.getPath('userData'), log });
  const client = I.client({ keys: () => { const k = (cfg && cfg.keys) || {}; return { id: k.igdbId, secret: k.igdbSecret }; }, fetch: (u, o) => net.fetch(u, o), match: (list, g) => covers.sgMatch(list, g) });
  return (igdbMod = Object.assign({}, I, { client }));
}
let igdbBgRun = null, igdbBgNext = null;
function igdbInfoBg(lib, wait) {
  igdbBgNext = lib; if (igdbBgRun) return igdbBgRun;
  return (igdbBgRun = (async () => {
    try {
      while (igdbBgNext) { const L = igdbBgNext; igdbBgNext = null; const I = igdbInit(); if (!I.client.ready()) continue; let n = 0;
        for (const sh of L || []) { if (igdbBgNext || !alive()) break; if (!sh || sh.kind !== 'console') continue;
          for (const g of sh.games || []) {
            if (igdbBgNext || !alive() || !I.client.ready() || I.client.refused()) break;
            if (!g || g.kind !== 'rom' || !g.file || !I.gaps(g.info) || !I.due(sh.id, g)) continue;
            if (wait) await wait(); if (igdbBgNext || !alive()) break;
            await I.lookupInfo(I.client, sh.id, g); n++;
            await new Promise(r => setTimeout(r, 1500));
          }
        }
        if (n) log('IGDB info: looked for', n, 'games');
      }
    } finally { igdbBgRun = null; }
  })());
}
const previewOk = new Set();
const previewOpts = sc => ({ dirs: (cfg.ui.previewDirs || []).map(d => paths.expand(d)), artDirs: paths.artDirsFor ? paths.artDirsFor(sc) : [], launchbox: covers.LAUNCHBOX });
async function previewWarm({ systemId, file, title, id, youtube }) {
  if (systemId && file) { const def = CONSOLES.find(c => c.id === systemId), { sc } = gameFile(systemId, file);
    if (!def || (!trailerChoice(systemId, file) && previews.findFile(def, sc, { file, title }, previewOpts(sc)))) return; }
  const m = /^steam-(\d+)$/.exec(String(id || '')); if (m) { await previews.steamClip(m[1]); return; }
  const def0 = systemId ? CONSOLES.find(c => c.id === systemId) : null;

  if (def0 && file) { if (cfg.ui.previewClips !== false) await trailersInit().run(trailerGame({ systemId, file, title, youtube }), { low: true }); return; }
  if (!def0 || cfg.ui.previewClips === false || !ytclips.supported() || !ytclips.helperState().have) return;
  let yid = youtube ? previews.youtubeId(youtube) : null;
  if (yid && !ytclips.gone(yid)) { if (ytclips.cached(yid)) return; if (await ytclips.clip(yid, { low: true }) || !ytclips.gone(yid)) return; }
  if (title) await ytclips.clipFromSearch(title, systemId, def0.name, { low: true });
}
var trailersMod = null;
function trailersInit() {
  if (trailersMod) return trailersMod; const T = require('./main/trailers'), I = require('./main/igdb');
  const igMatch = (list, g) => covers.sgMatch(list, g);
  T.init({ dataDir: app.getPath('userData'), log, ss: require('./main/screenscraper'), yt: ytclips, trim: () => previews.trim(), plat: I.PLAT || {}, igMatch,
    igdb: I.client({ keys: () => { const k = (cfg && cfg.keys) || {}; return { id: k.igdbId, secret: k.igdbSecret }; }, fetch: (u, o) => net.fetch(u, o), match: igMatch }),
    match: (list, game) => covers.matchName(list.map(x => ({ ...x, n: covers.norm(x.name) })), game.title), discId: covers.discId });
  return (trailersMod = T);
}
function trailerChoice(systemId, file) { const e = (cfg.games || {})[systemId + ':' + file]; return e && typeof e.trailer === 'string' ? e.trailer : ''; }
function trailerGame({ systemId, file, title, youtube }) {
  const def = CONSOLES.find(c => c.id === systemId);
  return { sysId: systemId, file: String(file), title: String(title || ''), sysName: def ? def.name : '', lb: youtube ? previews.youtubeId(youtube) : null,
    clips: cfg.ui.previewClips !== false && ytclips.supported() && ytclips.helperState().have, ssClips: cfg.ui.previewClips !== false, choice: trailerChoice(systemId, file) };
}
async function trailerFind(o) {
  gameFile(o.systemId, o.file); const T = trailersInit(), g = trailerGame(o);
  const tell = (pid, c, dead) => { if (alive()) win.webContents.send('preview:clip', c ? { id: pid, url: fileUrl(c) } : { id: pid, none: true, gone: !!dead }); };
  const r = await T.find(g, { quick: true });
  if (r && r.file) return { type: 'file', url: fileUrl(r.file), src: r.src, ...(r.id ? { yt: r.id } : {}) };
  if (!r || r.none) return null;
  if (r.yt) return cfg.ui.previewYoutube !== false ? { type: 'youtube', id: r.yt } : null;

  const pid = r.make || 's' + crypto.createHash('sha1').update(g.sysId + '|' + g.file).digest('hex').slice(0, 11);
  if (r.make) ytclips.clip(r.make).catch(() => {});
  T.run(g).then(x => tell(pid, x && x.file, !(x && x.file) && !!r.make && ytclips.gone(r.make)), () => tell(pid, null));
  return r.make && cfg.ui.previewYoutube !== false ? { type: 'youtube', id: r.make, pending: true } : { type: 'pending', id: pid };
}
let gpuPreset = null;
async function setupOpts() {
  const e = cfg.emuSetup || {}, g = e.graphics;
  const pic = { shape: e.shape || 'auto', sharp: !!e.sharp, crt: !!e.crt };
  if (g && g !== 'auto') return { graphics: g, ...pic };
  if (!gpuPreset) { let info = null; try { info = await app.getGPUInfo('basic'); } catch {} gpuPreset = emusetup.presetFor(info); }
  return { graphics: gpuPreset, ...pic };
}
const setupOn = () => process.platform === 'win32';
function setupExe(systemId) { const sc = cfg.systems[systemId]; if (!sc || !sc.emulator) throw new Error('Choose this console\'s emulator first.'); return emuPath(sc.emulator); }
const samePath = (a, b) => path.resolve(String(a)).toLowerCase() === path.resolve(String(b)).toLowerCase();
async function setupPending(exe) {
  const P = cfg.emuSetup && cfg.emuSetup.pending; if (!setupOn() || !P || !P.some(p => samePath(emuPath(p), exe))) return;
  const st = emusetup.status(exe); if (!st.supported || !st.ready) return;
  try { const r = emusetup.apply(exe, { resume: cfg.emuSetup.resume }, await setupOpts()); log('Set up at launch:', st.name, r.ok ? (r.applied || []).join(', ') : r.why); } catch (e) { log('Set up at launch failed', e.message); }
  cfg.emuSetup.pending = P.filter(p => !samePath(emuPath(p), exe)); try { persistCfg(cfg); } catch {}
}
const collOpts = () => ({ renderPdf: (p, size) => renderPdfPages(p, size || 1600, undefined, undefined, true), crop: makeCropper() });
async function oneGame(systemId, file) { const s = sysList([systemId])[0]; if (!s) throw new Error('Unknown system.'); const g = (await scanSystemAsync(s.def, s.cfg)).find(x => x.file.toLowerCase() === String(file).toLowerCase()); if (!g) throw new Error('Game not found.'); return { def: s.def, sc: s.cfg, g }; }
async function manualPagesOf(systemId, file) { try { const { def, g } = await oneGame(systemId, file); return await withCoverAsync(def.id, g, ((g.art && g.art.manual) || []).map(fileUrl)); } catch { return null; } }
let checkStop = false;
function setArtLock(sysId, file, part, val) { const a = cfg.art || { styles: {}, locks: {} }, k = artstudio.lockKey(sysId, file), locks = { ...(a.locks || {}) }, e = { ...(locks[k] || {}) }; if (val) e[part] = val; else delete e[part]; if (Object.keys(e).length) locks[k] = e; else delete locks[k]; saveArt({ ...a, locks }); }
function saveArt(art) { cfg = persistCfg(config.normalize({ ...cfg, art })); }
const artOpts = explicit => ({ styleFor: id => (cfg.art && cfg.art.styles && cfg.art.styles[id] ? artstudio.styleFor(cfg, id) : null), lockedFor: (id, file) => artstudio.lockedFor(id, file), serial: (id, file, fn) => artstudio.serial(id, file, fn), mayReplace: f => artstudio.mayReplace(f, !!explicit), isPoster: f => artstudio.isPoster(f) });
let artChangedT = null;
function initArtStudio() {
  artstudio.init({ dataDir: app.getPath('userData'), log, getCfg: () => cfg, setArt: saveArt, consoles: () => sysList(CONSOLES.map(c => c.id)).map(x => ({ def: x.def, sc: x.cfg })), scan: (def, sc, fresh) => scanSystemAsync(def, sc, fresh),
    count: id => { const sh = lastLib && lastLib.find(x => x.id === id && x.kind === 'console'); return sh ? sh.games.length : null; },
    pcGames: id => { const sh = lastLib && lastLib.find(x => x.id === id); return sh ? (sh.games || []) : []; },
    gameFile, fileUrl, send: (ch, d) => { if (alive()) win.webContents.send(ch, d); },
    placed: dest => { artBump(dest); },
    pcArt: (id, part) => pcCoverChanged(id, part),

    changed: info => { clearTimeout(artChangedT); artChangedT = setTimeout(() => { if (alive()) win.webContents.send('library:changed', { artStudio: 1, ...info }); }, 300); },
    idle: gameIdle, coversBusy: () => { if (coversBusy && autoState && autoState.paused) autoPause(false); return coversBusy; },

    pickImage: async ({ title }) => { const r = await openDialog(alive() ? win : undefined, { title, properties: ['openFile'], filters: [{ name: 'Pictures', extensions: ['png', 'jpg', 'jpeg', 'webp'] }] }); return r.canceled || !r.filePaths || !r.filePaths[0] ? null : r.filePaths[0]; } });
}
let artIndexing = null, artRefreshing = null;
function initManualStudio() {
  manualstudio.init({ dataDir: app.getPath('userData'), log, consoles: () => sysList(CONSOLES.map(c => c.id)).map(x => ({ def: x.def, sc: x.cfg })), scan: (def, sc, fresh) => scanSystemAsync(def, sc, fresh), gameFile, fileUrl,
    send: (ch, d) => { if (alive()) win.webContents.send(ch, d); }, idle: gameIdle,
    changed: info => { if (alive()) win.webContents.send('library:changed', info); },
    renderPdf: p => renderPdfPages(p, 1600), renderFirst: async p => { const d = (await renderPdfCover(p))[0]; const m = /^data:image\/jpeg;base64,(.+)$/.exec(String(d || '')); return m ? Buffer.from(m[1], 'base64') : null; },
    crop: makeCropper(),

    pickPdf: async ({ title }) => { const r = await openDialog(alive() ? win : undefined, { title, properties: ['openFile'], filters: [{ name: 'PDF manuals', extensions: ['pdf'] }] }); return r.canceled || !r.filePaths || !r.filePaths[0] ? null : r.filePaths[0]; } });
}
let sealWarned = false;
function sealKeys(c) { if (!c || !c.keys || !Object.values(c.keys).some(Boolean)) return c; try { if (!safeStorage.isEncryptionAvailable()) { if (!sealWarned) { sealWarned = true; log('API keys: no system keyring, so they are kept unencrypted in the settings file (readable by this user only)'); } return c; } const enc = {}; for (const [k, v] of Object.entries(c.keys)) enc[k] = v ? safeStorage.encryptString(String(v)).toString('base64') : ''; return { ...c, keys: Object.fromEntries(Object.keys(c.keys).map(k => [k, ''])), keysEnc: enc }; } catch (e) { log('API keys: encryption failed, kept as before', e.message); return c; } }
const keptSealed = { keys: {}, ra: '' };
function unsealKeys(c) { if (c && c.keysEnc) { c.keys = c.keys || {}; for (const [k, v] of Object.entries(c.keysEnc)) { if (v && !c.keys[k]) { try { c.keys[k] = safeStorage.decryptString(Buffer.from(v, 'base64')); delete keptSealed.keys[k]; } catch { keptSealed.keys[k] = v; log('API key', k, 'could not be unlocked here (moved to another PC?): kept as it was; enter it again to use it here'); } } } delete c.keysEnc; } return c; }
function keepSealed(c) {
  if (!c) return c; const extra = {};
  for (const [k, v] of Object.entries(keptSealed.keys)) { if (c.keys && c.keys[k]) delete keptSealed.keys[k]; else extra[k] = v; }
  if (Object.keys(extra).length) c = { ...c, keysEnc: { ...(c.keysEnc || {}), ...extra } };
  if (keptSealed.ra) { if (c.ra && c.ra.key) keptSealed.ra = ''; else if (c.ra) c = { ...c, ra: { ...c.ra, keyEnc: keptSealed.ra } }; }
  return c;
}
function sealed(c) {
  c = keepSealed(sealKeys(c));
  if (!c || !c.ra || !c.ra.key) return c;
  try { if (!safeStorage.isEncryptionAvailable()) return c; } catch { return c; }
  try { return { ...c, ra: { ...c.ra, key: '', keyEnc: safeStorage.encryptString(String(c.ra.key)).toString('base64') } }; } catch (e) { log('RetroAchievements key: encryption failed, kept as before', e.message); return c; }
}
function unsealed(c) {
  unsealKeys(c);
  if (c && c.ra && c.ra.keyEnc && !c.ra.key) { try { c.ra.key = safeStorage.decryptString(Buffer.from(c.ra.keyEnc, 'base64')); keptSealed.ra = ''; } catch (e) { keptSealed.ra = c.ra.keyEnc; log('RetroAchievements key could not be unlocked here (moved to another PC?): kept as it was; enter it again to use it here'); } }
  if (c && c.ra) delete c.ra.keyEnc; return c;
}
let steamLooked = false, steamMain;
function persistCfg(next) { config.save(sealed(next)); return next; }
function cfgChanged(prev, next) {
  if (!prev || !next) return;

  if (JSON.stringify(prev.romm || {}) !== JSON.stringify(next.romm || {})) { rommApply(); rommLib = null; rommSyncedOnce = false; }
  const pu = prev.ui || {}, nu = next.ui || {};
  if (nu.display && nu.display !== pu.display) setTimeout(() => { try { moveToDisplay(nu.display); } catch (e) { log('display move', e.message); } }, 0);
  if ((prev.steam && prev.steam.hideTools !== false) !== (next.steam && next.steam.hideTools !== false) && alive()) win.webContents.send('library:changed', { steam: 1 });
  const ra0 = prev.ra || {}, ra1 = next.ra || {};
  if (String(ra0.user || '') !== String(ra1.user || '') || String(ra0.key || '') !== String(ra1.key || '')) retestSoon('ra');
  if (String((prev.keys || {}).fanart || '') !== String((next.keys || {}).fanart || '')) retestSoon('fanart');
  if (String((prev.keys || {}).steamgriddb || '') !== String((next.keys || {}).steamgriddb || '')) { retestSoon('steamgriddb'); artstudio.forget(); }
  if (['igdbId', 'igdbSecret'].some(k => String((prev.keys || {})[k] || '') !== String((next.keys || {})[k] || ''))) retestSoon('igdb');
  if (['ssUser', 'ssPass', 'ssDevId', 'ssDevPass'].some(k => String((prev.keys || {})[k] || '') !== String((next.keys || {})[k] || ''))) { require('./main/screenscraper').credsChanged(); retestSoon('screenscraper'); artstudio.forget(); }
}
const scr = () => { try { return screen && typeof screen.getAllDisplays === 'function' ? screen : null; } catch { return null; } };
function displaysList() {
  const S = scr(); if (!S) return [];
  const all = S.getAllDisplays(), prim = S.getPrimaryDisplay();
  let cur = null; try { if (alive()) cur = S.getDisplayMatching(win.getBounds()); } catch {}
  return all.map((d, i) => { const sf = d.scaleFactor || 1, w = Math.round(d.size.width * sf), h = Math.round(d.size.height * sf), primary = !!prim && d.id === prim.id;
    return { id: String(d.id), label: `Display ${i + 1} — ${w}×${h}` + (primary ? ' (main)' : ''), primary, current: cur ? d.id === cur.id : primary, width: w, height: h }; });
}
function displayById(id) { const S = scr(); if (!S || id == null || id === '') return null; return S.getAllDisplays().find(d => String(d.id) === String(id)) || null; }
function startBounds() {
  try { const d = displayById(cfg && cfg.ui && cfg.ui.display); if (!d) return {}; const wa = d.workArea, w = Math.min(1600, wa.width), h = Math.min(900, wa.height);
    return { x: wa.x + Math.round((wa.width - w) / 2), y: wa.y + Math.round((wa.height - h) / 2), width: w, height: h }; } catch { return {}; }
}
let moving = null;
function moveToDisplay(id) {
  if (!alive()) return false; const d = displayById(id); if (!d) return false;

  if (moving && moving.id === String(d.id)) return true;
  const S = scr(); if (!moving) { try { const cur = S.getDisplayMatching(win.getBounds()); if (cur && cur.id === d.id) return true; } catch {} }

  const wasFull = moving ? moving.wasFull : win.isFullScreen(), wa = d.workArea;
  if (moving) { clearTimeout(moving.t); moving = null; }
  const place = () => { if (!alive()) return; const b = win.getBounds(), w = Math.min(b.width, wa.width), h = Math.min(b.height, wa.height);
    win.setBounds({ x: wa.x + Math.round((wa.width - w) / 2), y: wa.y + Math.round((wa.height - h) / 2), width: w, height: h });
    if (wasFull) win.setFullScreen(true); log('Moved to display', String(d.id)); };
  if (!wasFull) { place(); return true; }
  const m = moving = { t: null, id: String(d.id), wasFull: true }; let done = false;
  const go = () => { if (done || moving !== m) return; done = true; moving = null; clearTimeout(m.t); place(); };
  win.once('leave-full-screen', () => setTimeout(go, 50)); m.t = setTimeout(go, 800);
  if (win.isFullScreen()) win.setFullScreen(false);
  return true;
}
const SECRET_NAME = /(key|token|password|passwd|secret)(enc)?$/i, NOT_SECRET = new Set(['fullscreenKey']);
function stripSecrets(v, depth = 0) {
  if (depth > 20) return undefined;
  if (Array.isArray(v)) return v.map(x => stripSecrets(x, depth + 1));
  if (!v || typeof v !== 'object') return v;
  const out = {};
  for (const [k, x] of Object.entries(v)) { if (depth === 0 && (k === 'keys' || k === 'keysEnc')) continue; if (SECRET_NAME.test(k) && !NOT_SECRET.has(k)) continue; out[k] = stripSecrets(x, depth + 1); }
  return out;
}
function secretValues() { const out = []; const add = x => { if (typeof x === 'string' && x.length >= 6) out.push(x); };
  try { add(cfg.ra && cfg.ra.key); for (const x of Object.values(cfg.keys || {})) add(x); } catch {} return out; }
function scrubText(t) { for (const x of secretValues()) t = t.split(x).join('[removed]');

  try { const u = cfg && cfg.ra && String(cfg.ra.user || '').trim(); if (u && u.length >= 3) t = t.replace(new RegExp('(?<![A-Za-z0-9])' + u.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '(?![A-Za-z0-9])', 'gi'), '[ra user]'); } catch {}
  return privacyScrub(t); }
const isPlain = v => !!v && typeof v === 'object' && !Array.isArray(v);
function deepMerge(base, over) { if (!isPlain(base) || !isPlain(over)) return over === undefined ? base : over; const out = { ...base }; for (const [k, v] of Object.entries(over)) out[k] = isPlain(v) && isPlain(base[k]) ? deepMerge(base[k], v) : v; return out; }
const stamp = () => { const d = new Date(), p = n => String(n).padStart(2, '0'); return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`; };
function freeName(dir, name, ext) { for (let i = 1; i < 100; i++) { const f = path.join(dir, name + (i > 1 ? ` (${i})` : '') + ext); if (!fs.existsSync(f)) return f; } return path.join(dir, `${name} ${Date.now()}${ext}`); }
const BACKUP_V = 1;
function badBackup(b) {
  if (!isPlain(b) || b.app !== 'Blackstone') return 'That isn\'t a Blackstone settings backup.';
  if (typeof b.version !== 'string' || !/^\d+(\.\d+)*/.test(b.version)) return 'That backup has no Blackstone version.';
  if (!isPlain(b.config) || !isPlain(b.config.ui) || !isPlain(b.config.systems)) return 'That backup has no settings in it.';
  if (b.history != null && !isPlain(b.history)) return 'The play history in that backup is damaged.';
  return '';
}
function restoredConfig(cur, b) {
  const next = deepMerge(cur, stripSecrets(b.config)); delete next.keysEnc;
  next.keys = { ...(cur.keys || {}) };
  next.ra = { ...(next.ra || {}), key: (cur.ra && cur.ra.key) || '' }; delete next.ra.keyEnc;
  if (cur.ra && cur.ra.key && cur.ra.user) next.ra.user = cur.ra.user;
  return next;
}
function mergeHistory(h, add) {
  let n = 0; for (const [k0, v] of Object.entries(add || {})) { if (!isPlain(v) || k0 === '__proto__' || k0 === 'constructor' || k0 === 'prototype') continue; const k = String(k0).slice(0, 1024), e = (Object.prototype.hasOwnProperty.call(h, k) && h[k]) || { count: 0, ms: 0, last: 0 };
    h[k] = { ...e, count: Math.max(e.count, Math.max(0, +v.count || 0)), ms: Math.max(e.ms, Math.max(0, +v.ms || 0)), last: Math.max(e.last, Math.max(0, +v.last || 0)) };
    if (+v.first > 0 && (!e.first || +v.first < e.first)) h[k].first = +v.first; if (+v.long > (e.long || 0)) h[k].long = +v.long; n++; }
  return n;
}
function zipFolder(src, dest) {
  return new Promise(resolve => {
    if (process.platform === 'win32') {

      execFileQ('powershell', ['-NoProfile', '-NonInteractive', '-Command', 'Compress-Archive -LiteralPath (Get-ChildItem -LiteralPath $env:BS_SRC).FullName -DestinationPath $env:BS_ZIP -Force'], { env: { ...process.env, BS_SRC: src, BS_ZIP: dest } }, ok => resolve(ok && fs.existsSync(dest)));
    } else execFileQ('zip', ['-j', '-q', dest, ...fs.readdirSync(src).map(n => path.join(src, n))], {}, ok => resolve(ok && fs.existsSync(dest)));
  });
}
function execFileQ(cmd, args, opts, cb) { try { require('child_process').execFile(cmd, args, { windowsHide: true, timeout: 60000, ...opts }, err => cb(!err)); } catch { cb(false); } }
async function reportInfo() {
  const os = require('os'), L = [];
  L.push(`Blackstone ${app.getVersion()}`, `Electron ${process.versions.electron}  Chrome ${process.versions.chrome}  Node ${process.versions.node}`);
  L.push(`OS: ${os.type()} ${os.release()} ${os.arch()}${typeof os.version === 'function' ? ' (' + os.version() + ')' : ''}`, `CPU: ${(os.cpus()[0] || {}).model || '?'} × ${os.cpus().length}`, `Memory: ${Math.round(os.totalmem() / 1073741824)} GB (${Math.round(os.freemem() / 1073741824)} GB free)`);
  L.push(`Packaged: ${app.isPackaged ? 'yes' : 'no'}  Windowed: ${WINDOWED ? 'yes' : 'no'}  Fullscreen now: ${alive() && win.isFullScreen() ? 'yes' : 'no'}`);


  L.push('', 'Blackstone memory (working set):');
  try { let total = 0; for (const m of app.getAppMetrics()) { const mb = Math.round(((m.memory && m.memory.workingSetSize) || 0) / 1024); total += mb; L.push(`  ${m.type}${m.serviceName ? ' ' + m.serviceName : ''}: ${mb} MB`); }
    L.push(`  total: ${total} MB${launcher.isRunning() ? ' (a game is running)' : ''}`); } catch (e) { L.push('  ' + e.message); }
  L.push('', 'Displays:'); try { for (const d of displaysList()) L.push(`  ${d.label}${d.current ? ' ← Blackstone' : ''}`); } catch {}
  L.push('', 'Graphics:');
  try { let t; const gpu = await Promise.race([app.getGPUInfo('basic'), new Promise(r => { t = setTimeout(() => r(null), 5000); })]); clearTimeout(t);
    if (gpu) { for (const g of (gpu.gpuDevice || [])) L.push(`  ${g.active ? '* ' : '  '}vendor ${g.vendorId} device ${g.deviceId}${g.driverVersion ? ' driver ' + g.driverVersion : ''}${g.description ? ' ' + g.description : ''}`); if (gpu.auxAttributes) L.push('  ' + JSON.stringify(gpu.auxAttributes).slice(0, 2000)); } else L.push('  (no answer)'); } catch (e) { L.push('  ' + e.message); }
  try { L.push('  features: ' + JSON.stringify(app.getGPUFeatureStatus())); } catch {}
  return L.join('\r\n') + '\r\n';
}
let reporting = null;
async function makeReport() {
  let desk; try { desk = app.getPath('desktop'); } catch {} if (!desk || !fs.existsSync(desk)) desk = require('os').homedir();
  const name = `Blackstone problem report ${stamp()}`, tmp = await fs.promises.mkdtemp(path.join(require('os').tmpdir(), 'blackstone-report-'));
  try {
    for (const [f, n] of [[LOG, 'blackstone.log'], [LOG + '.old', 'blackstone.log.old']]) { try { await fs.promises.writeFile(path.join(tmp, n), scrubText(await fs.promises.readFile(f, 'utf8'))); } catch {} }
    const c = stripSecrets(cfg); if (c.ra) delete c.ra.user;
    await fs.promises.writeFile(path.join(tmp, 'config.json'), scrubText(JSON.stringify(c, null, 2)));
    await fs.promises.writeFile(path.join(tmp, 'info.txt'), scrubText(await reportInfo()));
    const zip = freeName(desk, name, '.zip');
    if (await zipFolder(tmp, zip)) { log('Problem report written'); return { ok: true, file: zip }; }
    try { await fs.promises.unlink(zip); } catch {}
    const dir = freeName(desk, name, ''); await fs.promises.mkdir(dir, { recursive: true });
    for (const n of await fs.promises.readdir(tmp)) await fs.promises.copyFile(path.join(tmp, n), path.join(dir, n));
    log('Problem report written (folder)'); return { ok: true, file: dir, folder: true };
  } catch (e) { log('problem report failed', e.message); return { ok: false, error: e.message }; }
  finally { fs.promises.rm(tmp, { recursive: true, force: true }).catch(() => {}); }
}
const API_SERVICES = ['ra', 'fanart', 'steamgriddb', 'screenscraper', 'igdb'];
async function igdbTest() { const k = cfg.keys || {};
  try { const body = new URLSearchParams({ client_id: String(k.igdbId || '').trim(), client_secret: String(k.igdbSecret || '').trim(), grant_type: 'client_credentials' }).toString();
    const r = await net.fetch('https://id.twitch.tv/oauth2/token', { method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded' }, body, signal: AbortSignal.timeout(15000) });
    if (r.ok) { const j = await r.json().catch(() => null); return j && j.access_token ? { ok: true } : { ok: false, error: 'Twitch gave no token' }; }
    return { ok: false, error: r.status === 400 || r.status === 403 ? 'Twitch didn\'t accept this Client ID and Secret' : 'Twitch answered ' + r.status };
  } catch (e) { return { ok: false, error: 'Couldn\'t reach Twitch: ' + (e && e.message || e) }; } }
let apiStat = null;
const apiStatFile = () => path.join(app.getPath('userData'), 'api-status.json');
function apiStatusLoad() { if (apiStat) return apiStat; apiStat = {}; try { const j = JSON.parse(fs.readFileSync(apiStatFile(), 'utf8')); if (isPlain(j)) for (const s of API_SERVICES) if (isPlain(j[s])) apiStat[s] = j[s]; } catch {} return apiStat; }
function apiConfigured(s) { return s === 'ra' ? !!(cfg.ra && cfg.ra.user && cfg.ra.key) : s === 'fanart' || s === 'steamgriddb' ? !!(cfg.keys && cfg.keys[s]) : s === 'screenscraper' ? require('./main/screenscraper').configured() : s === 'igdb' ? !!(cfg.keys && cfg.keys.igdbId && cfg.keys.igdbSecret) : false; }
function apiStatusView() { const st = apiStatusLoad(), out = {}; for (const s of API_SERVICES) out[s] = apiConfigured(s) ? (st[s] || { state: 'none', at: 0, msg: 'Not checked yet' }) : { state: 'none', at: 0, msg: 'Not set up' }; return out; }
function apiStatusSave() { writeAtomic(apiStatFile(), JSON.stringify(apiStat)).catch(e => log('api status save', e.message)); }
const apiRuns = {};
function testApi(s) {
  if (!API_SERVICES.includes(s)) throw new Error('Unknown service.');
  if (apiRuns[s]) return apiRuns[s];
  return apiRuns[s] = (async () => {
    let res;
    if (!apiConfigured(s)) res = { state: 'none', at: Date.now(), msg: 'Not set up' };
    else if (s === 'ra') {
      const user = cfg.ra.user, key = cfg.ra.key;
      try { const p = await ra.test(user, key); res = { state: 'ok', at: Date.now(), msg: 'Connected', user: String(p.user || user), points: +p.points || 0 }; }
      catch (e) { res = { state: 'fail', at: Date.now(), msg: scrubText(String(e && e.message || e)).slice(0, 300), user: String(user) }; }
    } else if (s === 'screenscraper') {
      const r = await require('./main/screenscraper').test();
      res = r.ok ? { state: 'ok', at: Date.now(), msg: 'Working', ...(r.left != null ? { left: r.left } : {}) } : { state: 'fail', at: Date.now(), msg: scrubText(String(r.error || 'not accepted')).slice(0, 300) };
    } else {
      const r = s === 'steamgriddb' ? await require('./main/steamgrid').test(cfg.keys.steamgriddb) : s === 'igdb' ? await igdbTest() : await fanartTest(cfg.keys.fanart);
      res = r.ok ? { state: 'ok', at: Date.now(), msg: 'Key works' } : { state: 'fail', at: Date.now(), msg: scrubText(String(r.error || 'not accepted')).slice(0, 300) };
    }
    apiStatusLoad()[s] = res; apiStatusSave();
    if (s === 'igdb' && res.state === 'ok' && lastLib) setTimeout(() => { if (alive()) moreShotsBg(lastLib); }, 5000);
    return res;
  })().finally(() => { apiRuns[s] = null; });
}
const retestT = {};
function retestSoon(s) {
  clearTimeout(retestT[s]);
  retestT[s] = setTimeout(async () => { retestT[s] = null;
    try { if (apiRuns[s]) await apiRuns[s].catch(() => {}); await testApi(s); } catch (e) { log('API check', s, e.message); }
    if (alive()) win.webContents.send('api:status', apiStatusView()); }, 1500);
}
function sweepTemp() {
  const tmp = require('os').tmpdir(), old = Date.now() - 864e5;
  fs.promises.readdir(tmp).then(names => { for (const n of names) if (/^blackstone-(manual|emanual)/i.test(n)) { const f = path.join(tmp, n); fs.promises.stat(f).then(st => { if (st.mtimeMs < old) return fs.promises.rm(f, { recursive: true, force: true }); }).catch(() => {}); } }).catch(() => {});
}
async function pruneThumbs() {
  const dir = path.join(app.getPath('userData'), 'thumbs'); let names = []; try { names = await fs.promises.readdir(dir); } catch { return; }
  const list = []; for (const n of names) { try { const st = await fs.promises.stat(path.join(dir, n)); list.push({ f: path.join(dir, n), t: Math.max(st.atimeMs, st.mtimeMs), s: st.size }); } catch {} }
  list.sort((a, b) => b.t - a.t); let total = 0, gone = 0; const old = Date.now() - 60 * 864e5;
  for (const x of list) { total += x.s; if (x.t < old || total > 300 * 1024 * 1024) { try { await fs.promises.unlink(x.f); gone++; } catch {} } }
  if (gone) log('Thumbnails: cleared', gone, 'old ones');
}
function companionInput(m) {
  if (!m || typeof m !== 'object') return;
  if (m.text != null || m.key) { if (alive() && !homemenu.isOpen() && !launcher.isRunning()) win.webContents.send('companion:input', m); return; }
  const b = String(m.b || ''), down = !!m.d;
  if (homemenu.isOpen()) { if (['up', 'down', 'left', 'right', 'a', 'b', 'start', 'home'].includes(b)) homemenu.button(b, down); return; }
  if (b === 'home') { if (!down || cfg.ui.homeMenu === false) return; if (launcher.isRunning()) Promise.resolve(homemenu.open()).catch(e => log('home menu', e && e.message)); else if (alive()) win.webContents.send('shelf:menuRequest'); return; }
  if (launcher.isRunning() || !alive()) return;
  win.webContents.send('companion:input', { b, d: down });
}
function initCompanion() {
  companion.init({ log, dataDir: app.getPath('userData'), webDir: path.join(__dirname, 'renderer', 'companion'), fontDir: path.join(__dirname, 'renderer', 'fonts'), version: app.getVersion(),
    library: () => { if (lastLib) return lastLib; try { return lastLib = JSON.parse(fs.readFileSync(libCacheFile(), 'utf8')); } catch { return []; } },
    hidden: () => (Array.isArray(cfg.ui.hidden) ? cfg.ui.hidden : []), glyphs: () => ({ style: shelfGlyphs, swap: shelfSwap }), homeMenu: () => cfg.ui.homeMenu,
    running: () => (launching || launcher.isRunning() ? { id: histOpen && histOpen.id, kind: runKind } : null),

    play: p => { if (!alive()) return false; win.webContents.send('companion:input', { play: p }); return true; },
    quit: async () => { if (!launcher.isRunning()) return; log('Phone companion: quit'); pendingPower = null; coverForQuit(); closeGame(); },
    input: companionInput, thumb: (f, st, h) => thumbFor(f, st, h),
    raFor: sys => ra.enabled() && !!ra.CONSOLE_ID[sys], achievements: (sys, title) => (ra.enabled() && ra.CONSOLE_ID[sys] ? ra.progress(sys, title, false) : null),
    changed: st => { if (alive()) win.webContents.send('companion:state', st); } });
}
function denyPermissions(ses) { try { ses.setPermissionRequestHandler((wc, perm, cb) => cb(perm === 'fullscreen')); ses.setPermissionCheckHandler((wc, perm) => perm === 'fullscreen'); } catch {} }
app.on('session-created', denyPermissions);
if (firstInstance) app.whenReady().then(() => { bootMark('ready'); try { startUp(); } catch (e) {

  log('ERROR starting', e && e.stack || e);
  try { dialog.showErrorBox('Blackstone could not start', `${e && e.message || e}\n\nDetails are in data\\blackstone.log. Blackstone needs to be able to write to its own folder.`); } catch {}
  try { app.exit(1); } catch { process.exit(1); }
} });
function startUp() {
  if (session && session.defaultSession) denyPermissions(session.defaultSession);
  config.init(app.getPath('userData'), log);
  try { updateflow.early(); } catch (e) { log('Keep setup at start:', e.message); }
  arcadenames.init(app.getPath('userData'), log);
  emusetup.init({ log, dataDir: app.getPath('userData'), appRoot: paths.appRoot() }); racores.init({ log }); previews.init({ log, dataDir: app.getPath('userData'), appRoot: paths.appRoot() }); ytclips.init({ log, dataDir: app.getPath('userData') }); addgames.init({ log });
  cfg = unsealed(config.load()); { const fx = fixXenia(cfg); if (fx !== cfg) { cfg = fx; try { persistCfg(cfg); } catch {} } } applyArtLibrary();
  protocol.handle('bsfile', serveFile);
  bootMark('cfg');
  bootWin = new BrowserWindow({
    width: 1600, height: 900, ...(seamless.savedBounds() || startBounds()),
    fullscreen: !WINDOWED && seamless.startFullscreen(cfg.ui.startFullscreen),
    backgroundColor: '#07070c',
    autoHideMenuBar: true,
    title: 'Blackstone',
    webPreferences: { contextIsolation: true, nodeIntegration: false, sandbox: true }
  });
  bootWin.loadFile(path.join(__dirname, 'renderer', 'pages', 'boot.html'));
  bootWin.once('ready-to-show', () => bootSend(Math.max(20, bootPct)));
  bootWin.on('closed', () => { bootWin = null; if (win && !win.isDestroyed() && !win.isVisible()) { try { win.show(); } catch {}; try { win.webContents.setBackgroundThrottling(true); } catch {} } });
  createWindow();


  if (linux.isLinux && steamdeck.info().deck && !cfg.ui.deckScaled) { cfg = { ...cfg, ui: { ...cfg.ui, uiScale: Math.max(1.15, +cfg.ui.uiScale || 1), deckScaled: true } }; try { persistCfg(cfg); log('Steam Deck: Interface size starts at', cfg.ui.uiScale); } catch {} }
  romm.init({ dataDir: app.getPath('userData'), log: (...a) => log(...a) }); rommApply();
  { const here = paths.appRoot(), L = Array.isArray(cfg.ui.installs) ? cfg.ui.installs.filter(x => typeof x === 'string') : []; if (!L.some(x => x.toLowerCase() === here.toLowerCase())) { cfg.ui.installs = [here, ...L].slice(0, 6); try { persistCfg(cfg); } catch {} } }

  { const known = Array.isArray(cfg.ui.knownSystems) ? cfg.ui.knownSystems : [], add = ['ps5', 'sw2'].filter(id => !known.includes(id) && cfg.systems[id]);
    if (add.length) { for (const id of add) { const c = cfg.systems[id]; if (cfg.setupDone && !c.emulator && !(c.romDirs || []).length) { const d = detectSystem(id); if (d) { if (d.emulator) c.emulator = d.emulator; if (d.romDirs.length) c.romDirs = d.romDirs; log('New console', id, d.emulator ? 'emulator found' : 'no emulator', d.romDirs.length + ' games folder(s)'); } } }
      cfg.ui.knownSystems = [...known, ...add]; try { persistCfg(cfg); } catch {} } }

  { const e = cfg.systems.sw2 && cfg.systems.sw2.emulator; if (e && !paths.isFile(emuPath(e))) nx2.builds(sw2Roots()).then(l => { const b = l.sort((a, c) => c.date - a.date)[0]; if (b && cfg.systems.sw2 && !paths.isFile(emuPath(cfg.systems.sw2.emulator))) { log('Switch 2: shelf build gone, now', b.label); applyCfg({ ...cfg, systems: { ...cfg.systems, sw2: { ...cfg.systems.sw2, emulator: b.exe } } }); } }).catch(() => {}); }
  if (cfg.ra && cfg.ra.key) { try { const raw = JSON.parse(fs.readFileSync(config.file(), 'utf8')); if (raw && raw.ra && raw.ra.key) persistCfg(cfg); } catch {} }
  covers.init(app.getPath('userData'), log); require('./main/steamgrid').init({ dataDir: app.getPath('userData'), log, key: () => (cfg && cfg.keys && cfg.keys.steamgriddb) || '' }); require('./main/screenscraper').init({ dataDir: app.getPath('userData'), log, creds: () => { const k = (cfg && cfg.keys) || {}; return { user: k.ssUser || '', pass: k.ssPass || '', devId: k.ssDevId || '', devPass: k.ssDevPass || '' }; } }); initArtStudio(); initManualStudio();
  commercials.init({ log, dir: path.join(app.getPath('userData'), 'commercials'), memoFile: path.join(app.getPath('userData'), 'commercials.json'), fetchBuf: async url => { const r = await net.fetch(url, { signal: AbortSignal.timeout(30000) });  if (r.status === 404) return null; if (!r.ok) throw new Error('archive.org answered ' + r.status); return Buffer.from(await r.arrayBuffer()); },



    fetchFile: async (url, dest, max) => { const ac = new AbortController(); let idle = setTimeout(() => ac.abort(), 60000); const all = setTimeout(() => ac.abort(), 15 * 60000);
      try { const r = await net.fetch(url, { signal: ac.signal }); if (!r.ok || !r.body) { try { if (r.body) await r.body.cancel(); } catch {} return 0; } let n = 0;
        const { Readable, Transform } = require('stream');
        await require('stream/promises').pipeline(Readable.fromWeb(r.body), new Transform({ transform(c, e, cb) { clearTimeout(idle); idle = setTimeout(() => ac.abort(), 60000); n += c.length; cb(n > max ? new Error('too big') : null, c); } }), fs.createWriteStream(dest));
        return n; } finally { clearTimeout(idle); clearTimeout(all); } } });
  stremio.init({ log, fanartKey: () => (cfg && cfg.keys && cfg.keys.fanart) || '', artDir: path.join(app.getPath('userData'), 'stremio-art'), fetchBuf: async url => { const r = await net.fetch(url, { signal: AbortSignal.timeout(30000) });  if (r.status === 404) return null; if (!r.ok) throw new Error('HTTP ' + r.status); return Buffer.from(await r.arrayBuffer()); } });
  icons.init(app.getPath('userData'), log);
  x360.init(app.getPath('userData'), log); scanSetLog(log);
  steamart.init(app.getPath('userData'), log); pcgames.init(app.getPath('userData'), log); pccovers.init({ dataDir: app.getPath('userData'), log, fileUrl, fetchImage, steamgrid: require('./main/steamgrid'), steamCover: id => steamart.local(id).front, match: covers.sgMatch, steamSearch: (t, exact) => pcgames.steamSearch(t, exact) });
  wiiumanual.init(app.getPath('userData'), log);
  ra.init(app.getPath('userData'), log); ra.setCredentials(cfg.ra && cfg.ra.enabled !== false ? cfg.ra.user : '', cfg.ra && cfg.ra.key);
  manuals.init(log); archive.init(log); manuals.setStore(path.join(app.getPath('userData'), 'manual-auto.json')); manuals.setRejectStore(path.join(app.getPath('userData'), 'manual-rejects.json'));
  manuals.setShrink(shrinkPage);
  manualcoll.init({ cacheDir: path.join(app.getPath('userData'), 'boxart-cache'), memoFile: path.join(app.getPath('userData'), 'manual-collections.json'), log });
  bootMark('subs'); bootLog();
  initCompanion();
  setTimeout(watchShelf, 1500);
  setTimeout(() => { wmReady = true; wmStart(); }, 500);
  nx2.setMemoFile(path.join(app.getPath('userData'), 'sw2-builds.json'));
  setTimeout(() => makeBacks(CONSOLES.map(c => c.id)).then(() => makeSpines(CONSOLES.map(c => c.id))), 90000);

  setTimeout(() => { if ((cfg.systems.sw2 || {}).emulator || (cfg.systems.sw2 || {}).romDirs) nx2.builds(sw2Roots()).catch(() => {}); }, 20000);
  setTimeout(watchRoms, 6000);

  updates.init(log);
  setTimeout(() => { if (cfg.ui.updateCheck === false) return;
    updates.check(app.getVersion()).then(r => { if (r && r.newer && alive()) win.webContents.send('app:update', r); }).catch(() => {}); }, 25000);
  setTimeout(sweepTemp, 20000);

  setTimeout(() => { try { const mark = path.join(app.getPath('userData'), '.cache-trimmed'); if (fs.existsSync(mark)) return; session.defaultSession.clearCache().then(() => { fs.writeFileSync(mark, ''); log('Web cache emptied'); }).catch(() => {}); } catch {} }, 25000);
  setTimeout(pruneThumbs, 30000);
}
app.on('window-all-closed', () => app.quit());

const CTX = {};
CTX.ALT_ARGS = ALT_ARGS;
CTX.API_SERVICES = API_SERVICES;
CTX.APPS = APPS;
CTX.BACKUP_V = BACKUP_V;
CTX.BACK_BAND = BACK_BAND;
CTX.BrowserWindow = BrowserWindow;
CTX.CASE = CASE;
CTX.CONSOLES = CONSOLES;
CTX.EPUB_MAX_H = EPUB_MAX_H;
CTX.EPUB_MEASURE = EPUB_MEASURE;
CTX.EPUB_MIN_H = EPUB_MIN_H;
CTX.EPUB_W = EPUB_W;
CTX.GAME_THEME_EXTS = GAME_THEME_EXTS;
CTX.HIST_SESSIONS = HIST_SESSIONS;
CTX.HOME_ACTIONS = HOME_ACTIONS;
CTX.HOME_RE = HOME_RE;
CTX.LINUX_AUTOSTART = LINUX_AUTOSTART;
CTX.LOG = LOG;
CTX.MIME = MIME;
CTX.MODEL_HEAVY = MODEL_HEAVY;
CTX.NOT_SECRET = NOT_SECRET;
CTX.RA_CORE_NAME = RA_CORE_NAME;
CTX.SECRET_NAME = SECRET_NAME;
CTX.STARTUP_LNK = STARTUP_LNK;
CTX.STORE_NAME = STORE_NAME;
CTX.STORE_SRC = STORE_SRC;
CTX.THUMB_EXT = THUMB_EXT;
CTX.WINDOWED = WINDOWED;
CTX.addgames = addgames;
CTX.alive = alive;
CTX.allowedRoots = allowedRoots;
CTX.apiConfigured = apiConfigured;
CTX.apiRuns = apiRuns;
CTX.apiStatFile = apiStatFile;
CTX.apiStatusLoad = apiStatusLoad;
CTX.apiStatusSave = apiStatusSave;
CTX.apiStatusView = apiStatusView;
CTX.app = app;
CTX.applyArtLibrary = applyArtLibrary;
CTX.applyCfg = applyCfg;
CTX.applyScale = applyScale;
CTX.applyScaleSoon = applyScaleSoon;
CTX.arcadenames = arcadenames;
CTX.archive = archive;
CTX.artBump = artBump;
CTX.artOpts = artOpts;
CTX.artVer = artVer;
CTX.artstudio = artstudio;
CTX.autoCovers = autoCovers;
CTX.autoManuals = autoManuals;
CTX.autoPause = autoPause;
CTX.autoTried = autoTried;
CTX.backDue = backDue;
CTX.backFile = backFile;
CTX.badBackup = badBackup;
CTX.bgStop = bgStop;
CTX.bootLog = bootLog;
CTX.bootMark = bootMark;
CTX.bootSend = bootSend;
CTX.bringBack = bringBack;
CTX.buildLibrary = buildLibrary;
CTX.busyCheck = busyCheck;
CTX.cartMake = cartMake;
CTX.cfgChanged = cfgChanged;
CTX.clearQuitCover = clearQuitCover;
CTX.closeGame = closeGame;
CTX.closeTrailer = closeTrailer;
CTX.collOpts = collOpts;
CTX.commercials = commercials;
CTX.companion = companion;
CTX.companionInput = companionInput;
CTX.computeRoots = computeRoots;
CTX.config = config;
CTX.convertPdfManuals = convertPdfManuals;
CTX.copyArtToLibrary = copyArtToLibrary;
CTX.coverDeadline = coverDeadline;
CTX.coverForQuit = coverForQuit;
CTX.coverFullSize = coverFullSize;
CTX.coverHold = coverHold;
CTX.coverWaitOnly = coverWaitOnly;
CTX.coverWhileStarting = coverWhileStarting;
CTX.covers = covers;
CTX.coversForGame = coversForGame;
CTX.createWindow = createWindow;
CTX.cropBoth = cropBoth;
CTX.crumbs = crumbs;
CTX.crypto = crypto;
CTX.customThemes = customThemes;
CTX.deepMerge = deepMerge;
CTX.denyPermissions = denyPermissions;
CTX.desktopQuote = desktopQuote;
CTX.detectAll = detectAll;
CTX.detectSystem = detectSystem;
CTX.dialog = dialog;
CTX.displayById = displayById;
CTX.displaysList = displaysList;
CTX.dolphin = dolphin;
CTX.dropOptimized = dropOptimized;
CTX.dropSplash = dropSplash;
CTX.emanualPages = emanualPages;
CTX.emanualPagesAsync = emanualPagesAsync;
CTX.emanualSeen = emanualSeen;
CTX.emuMadeFor = emuMadeFor;
CTX.emuPath = emuPath;
CTX.emucfg = emucfg;
CTX.emusetup = emusetup;
CTX.ensureFallbackHelper = ensureFallbackHelper;
CTX.errPage = errPage;
CTX.execFileQ = execFileQ;
CTX.fallbackButton = fallbackButton;
CTX.fallbackOpts = fallbackOpts;
CTX.fanartTest = fanartTest;
CTX.fetchImage = fetchImage;
CTX.fileUrl = fileUrl;
CTX.findSteam = findSteam;
CTX.firstInstance = firstInstance;
CTX.fixSpreads = fixSpreads;
CTX.fixXenia = fixXenia;
CTX.flatpakFix = flatpakFix;
CTX.focusOnlyHelper = focusOnlyHelper;
CTX.freeName = freeName;
CTX.fs = fs;
CTX.fsCollator = fsCollator;
CTX.gameEmuOverride = gameEmuOverride;
CTX.gameFile = gameFile;
CTX.gameIdle = gameIdle;
CTX.gameThemeDir = gameThemeDir;
CTX.gameThemeFile = gameThemeFile;
CTX.gameThemeSafe = gameThemeSafe;
CTX.gameTitleOf = gameTitleOf;
CTX.gamewatch = gamewatch;
CTX.glyphsOf = glyphsOf;
CTX.handle = handle;
CTX.helperJob = helperJob;
CTX.helpers = helpers;
CTX.histEntry = histEntry;
CTX.historyEnd = historyEnd;
CTX.historyStart = historyStart;
CTX.historyTrack = historyTrack;
CTX.historyUndo = historyUndo;
CTX.hms = hms;
CTX.homemenu = homemenu;
CTX.iconQuick = iconQuick;
CTX.icons = icons;
CTX.idList = idList;
CTX.igdbInfoBg = igdbInfoBg;
CTX.igdbInit = igdbInit;
CTX.igdbTest = igdbTest;
CTX.initArtStudio = initArtStudio;
CTX.initCompanion = initCompanion;
CTX.initManualStudio = initManualStudio;
CTX.ipcMain = ipcMain;
CTX.isMainSteam = isMainSteam;
CTX.isPlain = isPlain;
CTX.jpegs = jpegs;
CTX.keepSealed = keepSealed;
CTX.keptSealed = keptSealed;
CTX.kyty = kyty;
CTX.lastWhat = lastWhat;
CTX.launchGameNow = launchGameNow;
CTX.launchTrainerForId = launchTrainerForId;
CTX.launchViaRocket = launchViaRocket;
CTX.launcher = launcher;
CTX.libCacheFile = libCacheFile;
CTX.libGameIds = libGameIds;
CTX.library = library;
CTX.liftCover = liftCover;
CTX.linux = linux;
CTX.linuxAutostartText = linuxAutostartText;
CTX.linuxpad = linuxpad;
CTX.loadHistory = loadHistory;
CTX.log = log;
CTX.loginItem = loginItem;
CTX.logoDir = logoDir;
CTX.logoSys = logoSys;
CTX.logofind = logofind;
CTX.makeBacks = makeBacks;
CTX.makeCropper = makeCropper;
CTX.makeReport = makeReport;
CTX.makeSpines = makeSpines;
CTX.manualBgWait = manualBgWait;
CTX.manualMiss = manualMiss;
CTX.manualPagesOf = manualPagesOf;
CTX.manualResumeSoon = manualResumeSoon;
CTX.manualTurn = manualTurn;
CTX.manualcoll = manualcoll;
CTX.manuals = manuals;
CTX.manualstudio = manualstudio;
CTX.markCall = markCall;
CTX.markEvent = markEvent;
CTX.mergeHistory = mergeHistory;
CTX.modelfind = modelfind;
CTX.moreShotsBg = moreShotsBg;
CTX.moreShotsInfo = moreShotsInfo;
CTX.moreShotsInit = moreShotsInit;
CTX.moveToDisplay = moveToDisplay;
CTX.n3ds = n3ds;
CTX.nativeImage = nativeImage;
CTX.net = net;
CTX.nx2 = nx2;
CTX.oldReading = oldReading;
CTX.onExit = onExit;
CTX.onGameWindow = onGameWindow;
CTX.oneGame = oneGame;
CTX.openDialog = openDialog;
CTX.openShelfMenu = openShelfMenu;
CTX.openTrailer = openTrailer;
CTX.optimizedPath = optimizedPath;
CTX.ownNames = ownNames;
CTX.ownTitle = ownTitle;
CTX.padsense = padsense;
CTX.padwatch = padwatch;
CTX.path = path;
CTX.paths = paths;
CTX.pcCfgTrailer = pcCfgTrailer;
CTX.pcCoverBump = pcCoverBump;
CTX.pcCoverChanged = pcCoverChanged;
CTX.pcGameOf = pcGameOf;
CTX.pcLookup = pcLookup;
CTX.pcTitleOf = pcTitleOf;
CTX.pccovers = pccovers;
CTX.pcgames = pcgames;
CTX.pdfToPages = pdfToPages;
CTX.persistCfg = persistCfg;
CTX.pickDrop = pickDrop;
CTX.pickHook = pickHook;
CTX.pickWaits = pickWaits;
CTX.pickedFiles = pickedFiles;
CTX.powerAction = powerAction;
CTX.previewOk = previewOk;
CTX.previewOpts = previewOpts;
CTX.previewWarm = previewWarm;
CTX.previews = previews;
CTX.privacyScrub = privacyScrub;
CTX.protocol = protocol;
CTX.pruneThumbs = pruneThumbs;
CTX.psRun = psRun;
CTX.ra = ra;
CTX.racores = racores;
CTX.refreshGameArt = refreshGameArt;
CTX.rememberEmus = rememberEmus;
CTX.renderBack = renderBack;
CTX.renderEpubManual = renderEpubManual;
CTX.renderPdfCover = renderPdfCover;
CTX.renderPdfPages = renderPdfPages;
CTX.renderSpine = renderSpine;
CTX.renderWiiuManual = renderWiiuManual;
CTX.reportInfo = reportInfo;
CTX.restoredConfig = restoredConfig;
CTX.retestSoon = retestSoon;
CTX.retestT = retestT;
CTX.retroCore = retroCore;
CTX.rocket = rocket;
CTX.romPoke = romPoke;
CTX.romRetry = romRetry;
CTX.romRetrySoon = romRetrySoon;
CTX.romWatchDir = romWatchDir;
CTX.romWatchEv = romWatchEv;
CTX.romWatchSubs = romWatchSubs;
CTX.romm = romm;
CTX.rommApply = rommApply;
CTX.rommDir = rommDir;
CTX.rommFetch = rommFetch;
CTX.rommGames = rommGames;
CTX.rommKeysFor = rommKeysFor;
CTX.rommLoad = rommLoad;
CTX.rommLocalFile = rommLocalFile;
CTX.rommLocalGet = rommLocalGet;
CTX.rommLocalSet = rommLocalSet;
CTX.rommOn = rommOn;
CTX.rommSafe = rommSafe;
CTX.rommSaveToken = rommSaveToken;
CTX.rommSync = rommSync;
CTX.rpcs3Exe = rpcs3Exe;
CTX.rpcs3troph = rpcs3troph;
CTX.safeStorage = safeStorage;
CTX.samePath = samePath;
CTX.saveArt = saveArt;
CTX.saveBackMemo = saveBackMemo;
CTX.saveHistory = saveHistory;
CTX.scanFolders = scanFolders;
CTX.scanFoldersAsync = scanFoldersAsync;
CTX.scanForget = scanForget;
CTX.scanOnce = scanOnce;
CTX.scanSetLog = scanSetLog;
CTX.scanSig = scanSig;
CTX.scanSteamSafe = scanSteamSafe;
CTX.scanSystem = scanSystem;
CTX.scanSystemAsync = scanSystemAsync;
CTX.scr = scr;
CTX.screen = screen;
CTX.scrubText = scrubText;
CTX.sealKeys = sealKeys;
CTX.sealed = sealed;
CTX.seamless = seamless;
CTX.secretValues = secretValues;
CTX.serveFile = serveFile;
CTX.session = session;
CTX.setArtLock = setArtLock;
CTX.setupExe = setupExe;
CTX.setupOn = setupOn;
CTX.setupOpts = setupOpts;
CTX.setupPending = setupPending;
CTX.shell = shell;
CTX.shrinkPage = shrinkPage;
CTX.sndSend = sndSend;
CTX.songs = songs;
CTX.soundpacks = soundpacks;
CTX.spawn = spawn;
CTX.spineCut = spineCut;
CTX.spreads = spreads;
CTX.stamp = stamp;
CTX.startBounds = startBounds;
CTX.startUp = startUp;
CTX.steamAnswers = steamAnswers;
CTX.steamFill = steamFill;
CTX.steamRoot = steamRoot;
CTX.steamart = steamart;
CTX.steamdeck = steamdeck;
CTX.stepAside = stepAside;
CTX.stepIn = stepIn;
CTX.stremio = stremio;
CTX.stripSecrets = stripSecrets;
CTX.sw2Added = sw2Added;
CTX.sw2BuildList = sw2BuildList;
CTX.sw2Roots = sw2Roots;
CTX.swapToMain = swapToMain;
CTX.sweepTemp = sweepTemp;
CTX.sysList = sysList;
CTX.taskbarBack = taskbarBack;
CTX.taskbarHide = taskbarHide;
CTX.taskbarLeave = taskbarLeave;
CTX.taskbarShow = taskbarShow;
CTX.tbMark = tbMark;
CTX.tbWanted = tbWanted;
CTX.testApi = testApi;
CTX.themes = themes;
CTX.thumbBusy = thumbBusy;
CTX.thumbFor = thumbFor;
CTX.thumbOriginal = thumbOriginal;
CTX.thumbTurn = thumbTurn;
CTX.titleIdOf = titleIdOf;
CTX.trailerChoice = trailerChoice;
CTX.trailerFind = trailerFind;
CTX.trailerGame = trailerGame;
CTX.trailersInit = trailersInit;
CTX.trainerExeForId = trainerExeForId;
CTX.uiQuiet = uiQuiet;
CTX.unsealKeys = unsealKeys;
CTX.unsealed = unsealed;
CTX.updateflow = updateflow;
CTX.updates = updates;
CTX.url = url;
CTX.videoPage = videoPage;
CTX.watchGaveUp = watchGaveUp;
CTX.watchPad = watchPad;
CTX.watchRoms = watchRoms;
CTX.watchShelf = watchShelf;
CTX.wiimote = wiimote;
CTX.wiiuManuals = wiiuManuals;
CTX.wiiumanual = wiiumanual;
CTX.withCover = withCover;
CTX.withCoverAsync = withCoverAsync;
CTX.wm = wm;
CTX.wmGain = wmGain;
CTX.wmMenu = wmMenu;
CTX.wmStart = wmStart;
CTX.wmState = wmState;
CTX.wmW = wmW;
CTX.wmWatch = wmWatch;
CTX.writeAtomic = writeAtomic;
CTX.x360 = x360;
CTX.xeniaExe = xeniaExe;
CTX.xeniaach = xeniaach;
CTX.yieldNow = yieldNow;
CTX.ytBounds = ytBounds;
CTX.ytEnsure = ytEnsure;
CTX.ytLoad = ytLoad;
CTX.ytPage = ytPage;
CTX.ytStop = ytStop;
CTX.ytclips = ytclips;
CTX.zipFolder = zipFolder;
Object.defineProperty(CTX, 'win', { get: () => win, set: v => { win = v; }, enumerable: true });
Object.defineProperty(CTX, 'history', { get: () => history, set: v => { history = v; }, enumerable: true });
Object.defineProperty(CTX, 'histFile', { get: () => histFile, set: v => { histFile = v; }, enumerable: true });
Object.defineProperty(CTX, 'histOpen', { get: () => histOpen, set: v => { histOpen = v; }, enumerable: true });
Object.defineProperty(CTX, 'trailerWin', { get: () => trailerWin, set: v => { trailerWin = v; }, enumerable: true });
Object.defineProperty(CTX, 'coverWindowed', { get: () => coverWindowed, set: v => { coverWindowed = v; }, enumerable: true });
Object.defineProperty(CTX, 'ytView', { get: () => ytView, set: v => { ytView = v; }, enumerable: true });
Object.defineProperty(CTX, 'ytWant', { get: () => ytWant, set: v => { ytWant = v; }, enumerable: true });
Object.defineProperty(CTX, 'cfg', { get: () => cfg, set: v => { cfg = v; }, enumerable: true });
Object.defineProperty(CTX, 'logChecked', { get: () => logChecked, set: v => { logChecked = v; }, enumerable: true });
Object.defineProperty(CTX, 'logWrites', { get: () => logWrites, set: v => { logWrites = v; }, enumerable: true });
Object.defineProperty(CTX, '__bootT0', { get: () => __bootT0, set: v => { __bootT0 = v; }, enumerable: true });
Object.defineProperty(CTX, '__bootMarks', { get: () => __bootMarks, set: v => { __bootMarks = v; }, enumerable: true });
Object.defineProperty(CTX, 'bootWin', { get: () => bootWin, set: v => { bootWin = v; }, enumerable: true });
Object.defineProperty(CTX, 'bootPct', { get: () => bootPct, set: v => { bootPct = v; }, enumerable: true });
Object.defineProperty(CTX, 'rootsCache', { get: () => rootsCache, set: v => { rootsCache = v; }, enumerable: true });
Object.defineProperty(CTX, 'rootsCfg', { get: () => rootsCfg, set: v => { rootsCfg = v; }, enumerable: true });
Object.defineProperty(CTX, 'thumbQ', { get: () => thumbQ, set: v => { thumbQ = v; }, enumerable: true });
Object.defineProperty(CTX, 'thumbTmpN', { get: () => thumbTmpN, set: v => { thumbTmpN = v; }, enumerable: true });
Object.defineProperty(CTX, 'thumbHelperFails', { get: () => thumbHelperFails, set: v => { thumbHelperFails = v; }, enumerable: true });
Object.defineProperty(CTX, 'libGen', { get: () => libGen, set: v => { libGen = v; }, enumerable: true });
Object.defineProperty(CTX, 'quitCover', { get: () => quitCover, set: v => { quitCover = v; }, enumerable: true });
Object.defineProperty(CTX, 'quitAt', { get: () => quitAt, set: v => { quitAt = v; }, enumerable: true });
Object.defineProperty(CTX, 'quitSeq', { get: () => quitSeq, set: v => { quitSeq = v; }, enumerable: true });
Object.defineProperty(CTX, 'tbHidden', { get: () => tbHidden, set: v => { tbHidden = v; }, enumerable: true });
Object.defineProperty(CTX, 'goneCover', { get: () => goneCover, set: v => { goneCover = v; }, enumerable: true });
Object.defineProperty(CTX, 'backKeep', { get: () => backKeep, set: v => { backKeep = v; }, enumerable: true });
Object.defineProperty(CTX, 'coverTimer', { get: () => coverTimer, set: v => { coverTimer = v; }, enumerable: true });
Object.defineProperty(CTX, 'lagAt', { get: () => lagAt, set: v => { lagAt = v; }, enumerable: true });
Object.defineProperty(CTX, 'lastEvent', { get: () => lastEvent, set: v => { lastEvent = v; }, enumerable: true });
Object.defineProperty(CTX, 'lastAt', { get: () => lastAt, set: v => { lastAt = v; }, enumerable: true });
Object.defineProperty(CTX, 'lastCall', { get: () => lastCall, set: v => { lastCall = v; }, enumerable: true });
Object.defineProperty(CTX, 'callAt', { get: () => callAt, set: v => { callAt = v; }, enumerable: true });
Object.defineProperty(CTX, 'iconLateT', { get: () => iconLateT, set: v => { iconLateT = v; }, enumerable: true });
Object.defineProperty(CTX, 'pendingPower', { get: () => pendingPower, set: v => { pendingPower = v; }, enumerable: true });
Object.defineProperty(CTX, 'lastPadOpts', { get: () => lastPadOpts, set: v => { lastPadOpts = v; }, enumerable: true });
Object.defineProperty(CTX, 'runKind', { get: () => runKind, set: v => { runKind = v; }, enumerable: true });
Object.defineProperty(CTX, 'scaleSent', { get: () => scaleSent, set: v => { scaleSent = v; }, enumerable: true });
Object.defineProperty(CTX, 'scaleT', { get: () => scaleT, set: v => { scaleT = v; }, enumerable: true });
Object.defineProperty(CTX, 'shelfPadFallback', { get: () => shelfPadFallback, set: v => { shelfPadFallback = v; }, enumerable: true });
Object.defineProperty(CTX, 'focusOnlyT', { get: () => focusOnlyT, set: v => { focusOnlyT = v; }, enumerable: true });
Object.defineProperty(CTX, 'wmReady', { get: () => wmReady, set: v => { wmReady = v; }, enumerable: true });
Object.defineProperty(CTX, 'shelfSummary', { get: () => shelfSummary, set: v => { shelfSummary = v; }, enumerable: true });
Object.defineProperty(CTX, 'shelfGlyphs', { get: () => shelfGlyphs, set: v => { shelfGlyphs = v; }, enumerable: true });
Object.defineProperty(CTX, 'shelfSwap', { get: () => shelfSwap, set: v => { shelfSwap = v; }, enumerable: true });
Object.defineProperty(CTX, 'steamAuto', { get: () => steamAuto, set: v => { steamAuto = v; }, enumerable: true });
Object.defineProperty(CTX, 'atomicN', { get: () => atomicN, set: v => { atomicN = v; }, enumerable: true });
Object.defineProperty(CTX, 'scanning', { get: () => scanning, set: v => { scanning = v; }, enumerable: true });
Object.defineProperty(CTX, 'scanCfg', { get: () => scanCfg, set: v => { scanCfg = v; }, enumerable: true });
Object.defineProperty(CTX, 'scanGen', { get: () => scanGen, set: v => { scanGen = v; }, enumerable: true });
Object.defineProperty(CTX, 'scanWaits', { get: () => scanWaits, set: v => { scanWaits = v; }, enumerable: true });
Object.defineProperty(CTX, 'lastLib', { get: () => lastLib, set: v => { lastLib = v; }, enumerable: true });
Object.defineProperty(CTX, 'wiiuBusy', { get: () => wiiuBusy, set: v => { wiiuBusy = v; }, enumerable: true });
Object.defineProperty(CTX, 'uiBusyAt', { get: () => uiBusyAt, set: v => { uiBusyAt = v; }, enumerable: true });
Object.defineProperty(CTX, 'backAt', { get: () => backAt, set: v => { backAt = v; }, enumerable: true });
Object.defineProperty(CTX, 'steamFilling', { get: () => steamFilling, set: v => { steamFilling = v; }, enumerable: true });
Object.defineProperty(CTX, 'autoManualsDone', { get: () => autoManualsDone, set: v => { autoManualsDone = v; }, enumerable: true });
Object.defineProperty(CTX, 'autoManualJob', { get: () => autoManualJob, set: v => { autoManualJob = v; }, enumerable: true });
Object.defineProperty(CTX, 'manualSeen', { get: () => manualSeen, set: v => { manualSeen = v; }, enumerable: true });
Object.defineProperty(CTX, 'manualAgain', { get: () => manualAgain, set: v => { manualAgain = v; }, enumerable: true });
Object.defineProperty(CTX, 'artLibSet', { get: () => artLibSet, set: v => { artLibSet = v; }, enumerable: true });
Object.defineProperty(CTX, 'artCopy', { get: () => artCopy, set: v => { artCopy = v; }, enumerable: true });
Object.defineProperty(CTX, 'manualUser', { get: () => manualUser, set: v => { manualUser = v; }, enumerable: true });
Object.defineProperty(CTX, 'manualResume', { get: () => manualResume, set: v => { manualResume = v; }, enumerable: true });
Object.defineProperty(CTX, 'autoRunning', { get: () => autoRunning, set: v => { autoRunning = v; }, enumerable: true });
Object.defineProperty(CTX, 'backMemo', { get: () => backMemo, set: v => { backMemo = v; }, enumerable: true });
Object.defineProperty(CTX, 'coversGamePaused', { get: () => coversGamePaused, set: v => { coversGamePaused = v; }, enumerable: true });
Object.defineProperty(CTX, 'coversGameT', { get: () => coversGameT, set: v => { coversGameT = v; }, enumerable: true });
Object.defineProperty(CTX, 'autoState', { get: () => autoState, set: v => { autoState = v; }, enumerable: true });
Object.defineProperty(CTX, 'backsBusy', { get: () => backsBusy, set: v => { backsBusy = v; }, enumerable: true });
Object.defineProperty(CTX, 'spinesBusy', { get: () => spinesBusy, set: v => { spinesBusy = v; }, enumerable: true });
Object.defineProperty(CTX, 'pickSeq', { get: () => pickSeq, set: v => { pickSeq = v; }, enumerable: true });
Object.defineProperty(CTX, 'pickHooked', { get: () => pickHooked, set: v => { pickHooked = v; }, enumerable: true });
Object.defineProperty(CTX, 'pnPlan', { get: () => pnPlan, set: v => { pnPlan = v; }, enumerable: true });
Object.defineProperty(CTX, 'launching', { get: () => launching, set: v => { launching = v; }, enumerable: true });
Object.defineProperty(CTX, 'rommLib', { get: () => rommLib, set: v => { rommLib = v; }, enumerable: true });
Object.defineProperty(CTX, 'rommSyncing', { get: () => rommSyncing, set: v => { rommSyncing = v; }, enumerable: true });
Object.defineProperty(CTX, 'rommDl', { get: () => rommDl, set: v => { rommDl = v; }, enumerable: true });
Object.defineProperty(CTX, 'rommLocal', { get: () => rommLocal, set: v => { rommLocal = v; }, enumerable: true });
Object.defineProperty(CTX, 'rommSyncedOnce', { get: () => rommSyncedOnce, set: v => { rommSyncedOnce = v; }, enumerable: true });
Object.defineProperty(CTX, 'pcCoverT', { get: () => pcCoverT, set: v => { pcCoverT = v; }, enumerable: true });
Object.defineProperty(CTX, 'tvScanning', { get: () => tvScanning, set: v => { tvScanning = v; }, enumerable: true });
Object.defineProperty(CTX, 'readingCopy', { get: () => readingCopy, set: v => { readingCopy = v; }, enumerable: true });
Object.defineProperty(CTX, 'noCoverSeq', { get: () => noCoverSeq, set: v => { noCoverSeq = v; }, enumerable: true });
Object.defineProperty(CTX, 'logofindReady', { get: () => logofindReady, set: v => { logofindReady = v; }, enumerable: true });
Object.defineProperty(CTX, 'coversBusy', { get: () => coversBusy, set: v => { coversBusy = v; }, enumerable: true });
Object.defineProperty(CTX, 'autoJob', { get: () => autoJob, set: v => { autoJob = v; }, enumerable: true });
Object.defineProperty(CTX, 'coversUserCancel', { get: () => coversUserCancel, set: v => { coversUserCancel = v; }, enumerable: true });
Object.defineProperty(CTX, 'romWatchers', { get: () => romWatchers, set: v => { romWatchers = v; }, enumerable: true });
Object.defineProperty(CTX, 'romWatchT', { get: () => romWatchT, set: v => { romWatchT = v; }, enumerable: true });
Object.defineProperty(CTX, 'romWatchKey', { get: () => romWatchKey, set: v => { romWatchKey = v; }, enumerable: true });
Object.defineProperty(CTX, 'romMissing', { get: () => romMissing, set: v => { romMissing = v; }, enumerable: true });
Object.defineProperty(CTX, 'romRetryT', { get: () => romRetryT, set: v => { romRetryT = v; }, enumerable: true });
Object.defineProperty(CTX, 'romRetrying', { get: () => romRetrying, set: v => { romRetrying = v; }, enumerable: true });
Object.defineProperty(CTX, 'manualsBusy', { get: () => manualsBusy, set: v => { manualsBusy = v; }, enumerable: true });
Object.defineProperty(CTX, 'findToken', { get: () => findToken, set: v => { findToken = v; }, enumerable: true });
Object.defineProperty(CTX, 'lastLaunch', { get: () => lastLaunch, set: v => { lastLaunch = v; }, enumerable: true });
Object.defineProperty(CTX, 'moreShotsMod', { get: () => moreShotsMod, set: v => { moreShotsMod = v; }, enumerable: true });
Object.defineProperty(CTX, 'igdbMod', { get: () => igdbMod, set: v => { igdbMod = v; }, enumerable: true });
Object.defineProperty(CTX, 'igdbBgRun', { get: () => igdbBgRun, set: v => { igdbBgRun = v; }, enumerable: true });
Object.defineProperty(CTX, 'igdbBgNext', { get: () => igdbBgNext, set: v => { igdbBgNext = v; }, enumerable: true });
Object.defineProperty(CTX, 'trailersMod', { get: () => trailersMod, set: v => { trailersMod = v; }, enumerable: true });
Object.defineProperty(CTX, 'gpuPreset', { get: () => gpuPreset, set: v => { gpuPreset = v; }, enumerable: true });
Object.defineProperty(CTX, 'checkStop', { get: () => checkStop, set: v => { checkStop = v; }, enumerable: true });
Object.defineProperty(CTX, 'artChangedT', { get: () => artChangedT, set: v => { artChangedT = v; }, enumerable: true });
Object.defineProperty(CTX, 'artIndexing', { get: () => artIndexing, set: v => { artIndexing = v; }, enumerable: true });
Object.defineProperty(CTX, 'artRefreshing', { get: () => artRefreshing, set: v => { artRefreshing = v; }, enumerable: true });
Object.defineProperty(CTX, 'sealWarned', { get: () => sealWarned, set: v => { sealWarned = v; }, enumerable: true });
Object.defineProperty(CTX, 'steamLooked', { get: () => steamLooked, set: v => { steamLooked = v; }, enumerable: true });
Object.defineProperty(CTX, 'steamMain', { get: () => steamMain, set: v => { steamMain = v; }, enumerable: true });
Object.defineProperty(CTX, 'moving', { get: () => moving, set: v => { moving = v; }, enumerable: true });
Object.defineProperty(CTX, 'reporting', { get: () => reporting, set: v => { reporting = v; }, enumerable: true });
Object.defineProperty(CTX, 'apiStat', { get: () => apiStat, set: v => { apiStat = v; }, enumerable: true });
require('./main/ipc/app.js')(CTX);
require('./main/ipc/art.js')(CTX);
require('./main/ipc/audio.js')(CTX);
require('./main/ipc/companion.js')(CTX);
require('./main/ipc/games.js')(CTX);
require('./main/ipc/library.js')(CTX);
require('./main/ipc/preview.js')(CTX);
require('./main/ipc/ra.js')(CTX);
require('./main/ipc/romm.js')(CTX);
require('./main/ipc/shelf.js')(CTX);
require('./main/ipc/stremio.js')(CTX);
require('./main/ipc/themes.js')(CTX);
