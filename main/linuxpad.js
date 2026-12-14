'use strict';
const fs = require('fs');
const path = require('path');

const HOLD_MS = 1500;
let log = () => {}, dir = '/dev/input', sysDir = '/sys/class/input', force = false;
function init(o) { log = o.log || log; if (o.dir) dir = o.dir; if (o.sysDir) sysDir = o.sysDir; force = !!o.force; }

let on = null;
function layout(name) {
  let n = ''; try { n = fs.readFileSync(path.join(sysDir, name, 'device', 'name'), 'utf8'); } catch {}
  return /sony|playstation|dualsense|dualshock|wireless controller/i.test(n) ? { sel: 8, start: 9, label: n.trim() } : { sel: 6, start: 7, label: n.trim() || 'gamepad' };
}
function check() {
  if (!on || on.fired) return;
  const held = [...on.devs.values()].some(d => d.down.has(d.sel) && d.down.has(d.start));
  if (held && !on.timer) on.timer = setTimeout(() => { if (!on) return; on.timer = null; if ([...on.devs.values()].some(d => d.down.has(d.sel) && d.down.has(d.start))) { on.fired = true; log('Linux pad: Select + Start held, closing the game'); try { on.onQuit(); } catch (e) { log('Linux pad: quit failed', e.message); } } }, HOLD_MS);
  if (!held && on.timer) { clearTimeout(on.timer); on.timer = null; }
}

const POLL_MS = 40;
function open(name) {
  if (!on || on.devs.has(name)) return;
  const L = layout(name), d = { ...L, down: new Set(), fd: -1, t: null, reading: false, gone: false, rest: Buffer.alloc(0) };
  try { d.fd = fs.openSync(path.join(dir, name), fs.constants.O_RDONLY | fs.constants.O_NONBLOCK); } catch { return; }
  on.devs.set(name, d); const buf = Buffer.alloc(512);
  const pump = () => { d.t = null; if (d.gone) return shut(d); d.reading = true;
    fs.read(d.fd, buf, 0, buf.length, null, (err, n) => { d.reading = false;
      if (d.gone) return shut(d);
      if (err && err.code !== 'EAGAIN' && err.code !== 'EWOULDBLOCK' && err.code !== 'EINTR') { shut(d); if (on && on.devs.get(name) === d) on.devs.delete(name); return; }
      if (!err && n > 0) { feed(d, Buffer.from(buf.subarray(0, n))); d.t = setTimeout(pump, 0); return; }
      if (!err && n === 0) { shut(d); if (on && on.devs.get(name) === d) on.devs.delete(name); return; }
      d.t = setTimeout(pump, POLL_MS); });
  };
  pump();
}

function stopDev(d) { d.gone = true; clearTimeout(d.t); d.t = null; if (!d.reading) shut(d); }
function shut(d) { d.gone = true; if (d.fd >= 0) { const fd = d.fd; d.fd = -1; fs.close(fd, () => {}); } }
function feed(d, chunk) { const b = d.rest.length ? Buffer.concat([d.rest, chunk]) : chunk; let i = 0;
  for (; i + 8 <= b.length; i += 8) { const value = b.readInt16LE(i + 4), type = b[i + 6], num = b[i + 7];
    if ((type & 0x7f) !== 1) continue;
    if (value) d.down.add(num); else d.down.delete(num);
    if (!(type & 0x80)) check(); }
  d.rest = b.subarray(i); }

function _feed(name, buf, sysName) { if (!on) return; let d = on.devs.get(name); if (!d) { d = { ...layout(sysName || name), down: new Set(), fd: -1, rest: Buffer.alloc(0) }; on.devs.set(name, d); } feed(d, buf); }
function scan() { if (!on) return; let names = []; try { names = fs.readdirSync(dir).filter(n => /^js\d+$/.test(n)); } catch {} for (const n of names) open(n); }

function begin(onQuit) {
  if (process.platform !== 'linux' && !force) return false;
  end(); on = { onQuit, devs: new Map(), timer: null, fired: false, scan: null };
  scan(); on.scan = setInterval(scan, 3000);
  return true;
}
function end() { if (!on) return; const o = on; on = null; clearTimeout(o.timer); clearInterval(o.scan); for (const d of o.devs.values()) { try { stopDev(d); } catch {} } }
const watching = () => !!on;

module.exports = { init, begin, end, watching, HOLD_MS, _feed };
