const { spawn } = require('child_process');
const fs = require('fs');
const path = require('path');

let proc = null, log = () => {}, handlers = {}, cacheDir = '', wantPaused = false, pausedNow = false, pauseWaiters = [], restarts = 0, stopping = false, restartT = null;
const SRC = path.join(__dirname, 'wiimote.cs');
const psq = s => "'" + String(s).replace(/'/g, "''") + "'";

function source() { try { return fs.readFileSync(SRC, 'utf8'); } catch { return ''; } }
function dllPath(src) { return path.join(cacheDir, `wm-${require('crypto').createHash('sha1').update(src).digest('hex').slice(0, 12)}.dll`); }

function start(opts = {}) {
  if (process.platform !== 'win32' || proc) return false;
  log = opts.log || log; handlers = opts; cacheDir = opts.cacheDir || cacheDir; stopping = false;
  const src = source(); if (!src || !cacheDir) return false;
  try { fs.mkdirSync(cacheDir, { recursive: true }); } catch {}
  const dll = dllPath(src), cs = path.join(require('os').tmpdir(), `blackstone-wm-${process.pid}.cs`);

  try { for (const f of fs.readdirSync(cacheDir)) if (f !== path.basename(dll)) { try { fs.unlinkSync(path.join(cacheDir, f)); } catch {} } } catch {}
  try { if (!fs.existsSync(dll)) fs.writeFileSync(cs, src, 'utf8'); } catch (e) { log('wiimote source', e.message); return false; }

  const script = `$ErrorActionPreference = 'Stop'
$dll = ${psq(dll)}
if (-not (Test-Path -LiteralPath $dll)) { Add-Type -Path ${psq(cs)} -OutputAssembly $dll -OutputType Library; Remove-Item -LiteralPath ${psq(cs)} -ErrorAction SilentlyContinue }
Add-Type -Path $dll
[WMH]::Run()`;
  try {
    proc = spawn('powershell.exe', ['-NoProfile', '-NonInteractive', '-ExecutionPolicy', 'Bypass', '-WindowStyle', 'Hidden', '-Command', script], { windowsHide: true, stdio: ['pipe', 'pipe', 'pipe'] });
  } catch (e) { log('wiimote spawn failed', e.message); proc = null; return false; }
  const me = proc; let buf = '', err = '';
  me.stdout.setEncoding('utf8');
  me.stdout.on('data', d => { buf += d; let i; while ((i = buf.indexOf('\n')) >= 0) { const line = buf.slice(0, i).trim(); buf = buf.slice(i + 1); if (line) onLine(line); } });
  me.stderr.on('data', d => { if (err.length < 2000) err += d; });
  me.on('error', e => log('wiimote helper', e.message));
  me.on('exit', code => {
    if (proc === me) proc = null;
    pausedNow = false; const w = pauseWaiters.splice(0); w.forEach(f => f());
    if (handlers.onConnect) try { handlers.onConnect(false); } catch {}
    if (stopping) return;
    log('wiimote helper ended', code, err.trim().split(/\r?\n/).slice(0, 3).join(' | '));

    if (restarts < 4) { const ms = 2000 * Math.pow(2, restarts++); restartT = setTimeout(() => { restartT = null; if (!proc && !stopping) start(handlers); }, ms); }
  });
  if (wantPaused) command('PAUSE');
  return true;
}
function onLine(line) {
  if (line === 'READY') { restarts = 0; log('wiimote: reader running'); return; }
  if (line === 'P 1') { pausedNow = true; const w = pauseWaiters.splice(0); w.forEach(f => f()); return; }
  if (line === 'P 0') { pausedNow = false; return; }
  if (line === 'C 1' || line === 'C 0') { const on = line === 'C 1'; if (on) log('wiimote: remote connected'); if (handlers.onConnect) try { handlers.onConnect(on); } catch {} return; }
  const h = /^H (\d+)$/.exec(line); if (h) { if (handlers.onWatch) try { handlers.onWatch(+h[1]); } catch {} return; }
  const m = /^S (\d+) (-?[\d.]+) (-?[\d.]+) ([01])$/.exec(line);
  if (m && handlers.onState) try { handlers.onState({ buttons: +m[1], x: +m[2], y: +m[3], seen: m[4] === '1' }); } catch {}
}
function command(c) { try { if (proc && proc.stdin.writable) proc.stdin.write(c + '\n'); } catch {} }

function pause() {
  wantPaused = true; if (!proc) return Promise.resolve();
  if (pausedNow) return Promise.resolve();
  command('PAUSE');
  return new Promise(res => { let done = false; const fin = () => { if (!done) { done = true; res(); } }; pauseWaiters.push(fin); setTimeout(fin, 1000); });
}
function resume() { wantPaused = false; command('RESUME'); if (!proc && handlers.onState && !stopping && !restartT) start(handlers); }

function watch() { if (wantPaused) command('WATCH'); }
function rumble(ms) { command('RUMBLE ' + Math.round(ms || 30)); }
function stop() { stopping = true; clearTimeout(restartT); restartT = null; if (proc) { command('QUIT'); const p = proc; setTimeout(() => { try { p.kill(); } catch {} }, 800); proc = null; } }
const isRunning = () => !!proc;

const BTN = { left: 0x0100, right: 0x0200, down: 0x0400, up: 0x0800, plus: 0x1000, two: 0x0001, one: 0x0002, b: 0x0004, a: 0x0008, minus: 0x0010, home: 0x0080 };

module.exports = { start, stop, pause, resume, watch, rumble, isRunning, BTN };
