









'use strict';
const gamewatch = require('./gamewatch');

let ctx = { cfg: () => ({ ui: {} }), log: () => {}, saveUi: () => {}, platform: process.platform };
function init(c) { Object.assign(ctx, c || {}); }
const ui = () => { try { return ((ctx.cfg && ctx.cfg()) || {}).ui || {}; } catch { return {}; } };

const onFor = (u, platform) => platform === 'win32' && !!u && u.seamless !== false;
const on = () => onFor(ui(), ctx.platform || process.platform);



const screenModeOf = u => (u && (u.screenMode === 'window' || u.screenMode === 'full')) ? u.screenMode : (u && u.startFullscreen === false ? 'window' : 'full');
const screenMode = () => screenModeOf(ui());
const windowMode = () => on() && screenMode() === 'window';

function startFullscreen(def) { return on() ? screenMode() !== 'window' : def; }

function savedBounds() {
  if (!windowMode()) return null;
  const b = ui().windowBounds; if (!b || ![b.x, b.y, b.width, b.height].every(Number.isFinite)) return null;
  try { const { screen } = require('electron'); const ok = screen.getAllDisplays().some(d => { const a = d.workArea; return b.x + 80 > a.x && b.y + 40 > a.y && b.x + 80 < a.x + a.width && b.y + 40 < a.y + a.height; }); if (!ok) return null; } catch { return null; }
  return { x: Math.round(b.x), y: Math.round(b.y), width: Math.max(640, Math.round(b.width)), height: Math.max(400, Math.round(b.height)) };
}
let boundsT = null, fromDesktop = false;
function trackWindow(win) {
  const keep = () => { clearTimeout(boundsT); boundsT = setTimeout(() => {
    try { if (!windowMode() || !win || win.isDestroyed() || win.isFullScreen() || win.isMaximized() || win.isMinimized() || !win.isVisible()) return;
      const b = win.getBounds(), o = ui().windowBounds || {}; if (b.x === o.x && b.y === o.y && b.width === o.width && b.height === o.height) return;
      ctx.saveUi({ windowBounds: { x: b.x, y: b.y, width: b.width, height: b.height } }); } catch {} }, 900); };
  try { win.on('resize', keep); win.on('moved', keep); win.on('restore', () => { fromDesktop = false; }); } catch {}
}

function fullscreenToggled(isFull) { if (!on()) return; const m = isFull ? 'full' : 'window'; if (ui().screenMode !== m) { ctx.saveUi({ screenMode: m }); ctx.log('Screen mode:', m === 'full' ? 'full screen' : 'window', '(F11)'); } }

function setScreenMode(win, mode, busy) {
  if (mode !== 'full' && mode !== 'window') throw new Error('Unknown screen mode.');
  if (process.platform !== 'win32') return screenMode();
  ctx.saveUi({ screenMode: mode }); ctx.log('Screen mode:', mode === 'full' ? 'full screen' : 'window');
  if (!on() || busy || !win || win.isDestroyed()) return mode;
  try {
    if (mode === 'full') { if (!win.isFullScreen()) win.setFullScreen(true); }
    else if (win.isFullScreen()) { const b = savedBounds(); if (b) win.once('leave-full-screen', () => setTimeout(() => { try { if (!win.isDestroyed() && !win.isFullScreen()) win.setBounds(b); } catch {} }, 60)); win.setFullScreen(false); }
  } catch (e) { ctx.log('Screen mode switch failed:', e.message); }
  return mode;
}

function applied(prevUi, nextUi, win) {
  if (process.platform !== 'win32' || !prevUi || !nextUi || prevUi.seamless === nextUi.seamless) return;
  if (nextUi.seamless === false && nextUi.startFullscreen !== false && win && !win.isDestroyed() && !win.isFullScreen()) { try { win.setFullScreen(true); } catch {} }
}



function shelfActionsFor(u, platform, base) { const b = (base || ['shelfhome', 'museum', 'settings', 'power']).slice(); if (!onFor(u, platform) || b.includes('desktop')) return b; const i = b.indexOf('power'); b.splice(i < 0 ? b.length : i, 0, 'desktop'); return b; }
const shelfActions = base => shelfActionsFor(ui(), ctx.platform || process.platform, base);
function goToDesktop(win) {
  if (!on() || !win || win.isDestroyed()) return false;
  fromDesktop = true; ctx.log('Home menu: Go to desktop (Blackstone minimised, the taskbar back)');
  try { win.minimize(); } catch {}
  return true;
}

function backFromDesktop(win) { if (!fromDesktop) return false; fromDesktop = false; try { return !!win && !win.isDestroyed() && win.isMinimized(); } catch { return false; } }


let tl = null;
function tlEnd(why) {
  const t = tl; tl = null; if (!t || !t.marks.length) return;
  let title = t.title; if (!title) { try { title = ctx.runningName ? ctx.runningName() : ''; } catch {} }
  ctx.log('Launch timeline' + (title || t.name ? ' (' + (title || t.name) + ')' : '') + ': ' + t.marks.map(([w, ms]) => w + ' +' + ms + ' ms').join(' · ') + (why ? ' (' + why + ')' : ''));
}
function tlBegin(title) { if (!on()) { tl = null; return; } if (tl) tlEnd('a new launch began'); tl = { title: String(title || '').slice(0, 120), t0: Date.now(), marks: [] }; }

function mark(what) {
  if (!on()) { tl = null; return; }
  if (!tl) { if (what !== 'process started' && what !== 'cover up') return; tlBegin(''); }
  if (!tl.name) { try { tl.name = ctx.runningName ? ctx.runningName() : ''; } catch {} }
  tl.marks.push([what, Date.now() - tl.t0]);
  try { if (ctx.progress) ctx.progress(what, tl.name || tl.title || ''); } catch {}
  if (what === 'shelf back' || what === 'gave up') tlEnd();
}






const COVER_MAX = 90;
async function launchWatched(g) {
  const c = ctx, lnx = (c.platform || process.platform) === 'linux';
  c.busyCheck();
  c.setLaunching(true); try { await c.taskbarHide(); } finally { c.setLaunching(false); }
  tlBegin(g.title);
  const w = gamewatch.watch({ kind: g.kind, appid: g.appid, dir: g.dir, exe: g.exe, title: g.title, trainerExe: (c.trainerExeFor && g.trainerId ? c.trainerExeFor(g.trainerId) : '') || '' });
  let run;
  try { run = c.launcher.adopt(g.title, gamewatch, c.onExit); } catch (e) { gamewatch.stop(); throw e; }
  c.beginRun();
  try { await g.start(); } catch (e) { gamewatch.stop(); run.release(); c.taskbarShow('the game did not start'); tl = null; throw e; }
  c.log('PC launch (watched):', g.kind, g.title, g.dir ? '' : '(its install folder is unknown: Steam\'s word only)');
  c.homeBegin({ systemId: 'pc', exe: g.exe || '', systemName: g.systemName || 'PC', title: g.title, hotkeys: {} });
  c.watchPad({ home: true });
  w.on('waiting', () => { if (!run.isCurrent()) return; try { if (c.progress) c.progress('waiting', g.title || ''); } catch {} if (!lnx) c.coverWaitOnly(); });
  w.on('started', (pid, info) => {
    if (!run.isCurrent()) return;
    run.setPid(pid); mark('process started');
    if (info && info.exe) c.homeMeta({ exe: info.exe });
    if (pid) { c.watchPad({ appPid: pid, home: true }); c.coverAgain(); }
    c.historyTrack(g.id);
    if (!lnx) c.coverWaitOnly();
    if (g.trainerId) Promise.resolve(c.launchTrainer(g.trainerId)).catch(() => {});
  });
  w.on('handover', pid => { if (run.isCurrent() && pid) { run.setPid(pid); c.watchPad({ appPid: pid, home: true }); c.coverAgain(); } });
  w.on('ended', info => { if (run.isCurrent()) run.finish({ watched: true, cancelled: !!(info && info.cancelled) }); });
  w.on('launch-apps', apps => { try { if (c.logApps && apps && apps.length) c.logApps(apps); } catch {} });
  w.on('timeout', () => { if (!run.isCurrent()) return; run.release(); mark('gave up'); c.gaveUp(g); });
  const cover = lnx ? c.coverWhileStarting(8) : (() => { const v = c.coverWhileStarting(1); c.coverWaitOnly(); return v; })();
  return { watching: true, cover };
}

function windowGone() { if (on()) gamewatch.poke(); }

function cancel(launcher) {
  const w = gamewatch.active(); if (!w || w.state !== 'waiting') return { cancelled: false };
  launcher.closeRunning(8000); return { cancelled: true };
}

module.exports = { init, on, onFor, screenMode, screenModeOf, windowMode, startFullscreen, savedBounds, trackWindow, fullscreenToggled, setScreenMode, applied,
  shelfActions, shelfActionsFor, goToDesktop, backFromDesktop, tlBegin, mark, launchWatched, windowGone, cancel, COVER_MAX };
