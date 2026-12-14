const { spawn } = require('child_process');
const EventEmitter = require('events');
const path = require('path');
const { shell } = require('electron');
const { isFile, expand } = require('./paths');

let running = null;

function buildArgs(template, rom) {
  const out = [];
  const re = /"([^"]*)"|(\S+)/g;
  let m;

  const rn = rom ? path.basename(rom, path.extname(rom)) : '', rd = rom ? path.dirname(rom) : '';
  while ((m = re.exec(template || ''))) out.push((m[1] !== undefined ? m[1] : m[2]).replace(/\{rom\}/g, () => rom || '').replace(/\{romname\}/g, () => rn).replace(/\{romdir\}/g, () => rd));
  return out.filter(a => a !== '');
}

function cleanEnv(src) {
  const e = { ...src }, dir = e.APPDIR || '';
  if (e.ORIGINAL_XDG_CURRENT_DESKTOP) e.XDG_CURRENT_DESKTOP = e.ORIGINAL_XDG_CURRENT_DESKTOP;
  for (const k of ['APPDIR', 'APPIMAGE', 'ARGV0', 'OWD', 'CHROME_DESKTOP', 'ELECTRON_RUN_AS_NODE', 'ORIGINAL_XDG_CURRENT_DESKTOP']) delete e[k];
  if (dir) for (const k of ['PATH', 'LD_LIBRARY_PATH', 'XDG_DATA_DIRS', 'GSETTINGS_SCHEMA_DIR', 'PYTHONPATH', 'PERLLIB', 'QT_PLUGIN_PATH']) {
    if (!e[k]) continue; const v = e[k].split(':').filter(p => p && !p.startsWith(dir)).join(':'); if (v) e[k] = v; else delete e[k]; }
  return e;
}
function start(exe, args, onExit, env) {
  exe = exe && expand(String(exe).trim().replace(/^"(.*)"$/, '$1'));
  if (!exe || !isFile(exe)) throw new Error(`Can't find ${exe || 'the program'}. Check its path in Settings.`);
  if (running) throw new Error(busyMessage());

  const opts = Object.assign({ cwd: path.dirname(exe), windowsHide: false, stdio: 'ignore', detached: true }, env ? { env } : process.platform === 'linux' ? { env: cleanEnv(process.env) } : {});

  let child;
  if (process.platform === 'win32' && /\.(bat|cmd)$/i.test(exe)) {
    const q = s => '"' + String(s).replace(/"/g, '') + '"';
    child = spawn(process.env.ComSpec || 'cmd.exe', ['/d', '/s', '/c', '"' + [exe, ...args].map(q).join(' ') + '"'], Object.assign(opts, { windowsVerbatimArguments: true }));
  } else child = spawn(exe, args, opts);
  running = child; child.bsName = path.basename(exe, path.extname(exe));

  if (process.platform === 'win32' && /\.(bat|cmd)$/i.test(exe)) child.closeKids = true;
  try { onEvent('process started', child.pid); } catch {}
  const started = Date.now(); let done = false, spawned = false;
  const finish = info => { if (done) return; done = true; running = null; onExit({ ...info, ms: Date.now() - started }); };
  child.on('spawn', () => { spawned = true; });

  child.on('error', err => { if (!spawned) finish({ code: -1, error: err.message, failedToStart: true }); });
  child.on('exit', code => finish({ code }));
  return { pid: child.pid, args };
}

function launchGame(sysCfg, rom, onExit, extraArgs = [], env = null) {
  return start(sysCfg.emulator, [...extraArgs, ...buildArgs(sysCfg.gameArgs, rom)], onExit, env);
}

function launchEmulator(sysCfg, onExit) {
  return start(sysCfg.emulator, buildArgs(sysCfg.emulatorArgs, ''), onExit);
}

function launchApp(exe, onExit, args) { return start(exe, Array.isArray(args) ? args : [], onExit); }

function launchRocket(exe, args, onExit) { const r = start(exe, args, onExit); if (running) running.closeKids = true; return r; }

function launchSteam(appid) {
  if (!/^\d+$/.test(String(appid))) throw new Error('Unknown Steam game.');
  return shell.openExternal(`steam://rungameid/${appid}`);
}

function isRunning() { return !!running; }

function runningName() { return running ? String(running.bsName || '').trim().slice(0, 120) : ''; }
function setRunningName(n) { if (running && n) running.bsName = String(n); }
function busyMessage() { const n = runningName(); return n ? `${n} is already running. Close it first.` : 'Something is already running. Close it first.'; }
function stopRunning() { if (running) { try { running.kill(); } catch {} } }

function quiet(cmd, args) { try { const c = spawn(cmd, args, { windowsHide: true, stdio: 'ignore' }); c.on('error', () => {}); return c; } catch { return null; } }

function linuxTree(root, procDir = '/proc') {
  const fs = require('fs'), kids = new Map();
  let names = []; try { names = fs.readdirSync(procDir).filter(n => /^\d+$/.test(n)); } catch { return []; }
  for (const n of names) { try { const st = fs.readFileSync(path.join(procDir, n, 'stat'), 'utf8'), m = /\)\s+\S+\s+(\d+)/.exec(st.slice(st.lastIndexOf(')')));  if (m) { const pp = +m[1]; if (!kids.has(pp)) kids.set(pp, []); kids.get(pp).push(+n); } } catch {} }
  const out = [], seen = new Set(), q = [+root];
  while (q.length) { const p = q.shift(); if (seen.has(p)) continue; seen.add(p); out.push(p); for (const k of kids.get(p) || []) q.push(k); }
  return out;
}

const HELPERS = /^(bwrap|flatpak|flatpak-spawn|xdg-dbus-proxy|squashfuse\w*|fusermount3?|appimagelauncher\w*)$/;
function linuxTargets(root, procDir = '/proc') {
  const fs = require('fs');
  return linuxTree(root, procDir).filter(p => {
    let comm = '', exe = ''; try { comm = fs.readFileSync(path.join(procDir, String(p), 'comm'), 'utf8').trim(); } catch {} try { exe = fs.readlinkSync(path.join(procDir, String(p), 'exe')); } catch {}
    if (HELPERS.test(comm)) return false;
    if (/\.appimage$/i.test(exe) || /\.appimage(\s|$)/i.test(comm)) return false;
    return true;
  });
}
let forceTimer = null;

function closeRunning(forceAfterMs = 8000, onForce) {
  if (!running) return false;

  if (running.bsWatch) { try { Promise.resolve(running.bsWatch.close(forceAfterMs, onForce)).catch(() => {}); } catch {} return true; }
  const pid = running.pid, child = running;

  if (process.platform === 'win32' && child.closeKids) quiet('powershell.exe', ['-NoProfile', '-NonInteractive', '-Command', `Get-CimInstance Win32_Process -Filter 'ParentProcessId=${Number(pid)}' | ForEach-Object { taskkill /PID $_.ProcessId | Out-Null }`]);
  else if (process.platform === 'win32') quiet('taskkill', ['/PID', String(pid)]);

  else { const t = linuxTargets(pid); if (t.length) t.forEach(p => { try { process.kill(p, 'SIGTERM'); } catch {} }); else { try { process.kill(-pid, 'SIGTERM'); } catch { try { child.kill('SIGTERM'); } catch {} } } }
  if (!forceTimer) {
    const ms = Number.isFinite(+forceAfterMs) && +forceAfterMs >= 0 ? +forceAfterMs : 8000;
    forceTimer = setTimeout(() => {
      forceTimer = null;
      if (running !== child || child.exitCode !== null || child.signalCode !== null) return;

      if (process.platform === 'win32') quiet('taskkill', ['/PID', String(pid), '/T', '/F']); else { linuxTree(pid).forEach(p => { try { process.kill(p, 'SIGKILL'); } catch {} }); try { process.kill(-pid, 'SIGKILL'); } catch { try { child.kill('SIGKILL'); } catch {} } }
      if (typeof onForce === 'function') { try { onForce(pid); } catch {} }
    }, ms);
    child.once('exit', () => { clearTimeout(forceTimer); forceTimer = null; });
  }
  return true;
}

function adopt(name, watcher, onExit) {
  if (running) throw new Error(busyMessage());
  const me = new EventEmitter();
  Object.assign(me, { pid: 0, exitCode: null, signalCode: null, bsName: String(name || '').slice(0, 120), bsWatch: watcher, kill: () => { try { Promise.resolve(watcher.close(0)).catch(() => {}); } catch {} } });
  running = me; const started = Date.now(); let done = false;
  const end = () => { if (done) return false; done = true; if (running === me) running = null; return true; };
  return {
    setPid: pid => { me.pid = +pid || 0; try { onEvent('process started', me.pid); } catch {} },
    finish: info => { if (!end()) return; me.exitCode = 0; me.emit('exit', 0); onExit({ code: 0, ...(info || {}), ms: Date.now() - started }); },
    release: () => { end(); },
    isCurrent: () => running === me
  };
}

let onEvent = () => {};
function setEventHook(fn) { onEvent = typeof fn === 'function' ? fn : () => {}; }

module.exports = { cleanEnv, linuxTree, linuxTargets, buildArgs, launchGame, launchEmulator, launchApp, launchRocket, launchSteam, isRunning, runningName, setRunningName, busyMessage, stopRunning, closeRunning, adopt, setEventHook };
