const fs = require('fs');
const path = require('path');
const os = require('os');

let log = () => {};
function init(logger) { if (logger) log = logger; }

const EDEN_FORKS = ['eden', 'yuzu', 'citron', 'sudachi', 'suyu'], EDEN_RE = /eden|yuzu|sudachi|citron|suyu|eglantine/i;
function edenInis(exe) {
  const c = [path.join(path.dirname(exe || ''), 'user', 'config', 'qt-config.ini')], n0 = path.basename(exe || '').toLowerCase();
  const names = [...EDEN_FORKS.filter(n => n0.includes(n)), ...EDEN_FORKS.filter(n => !n0.includes(n))];
  if (process.env.APPDATA) for (const n of names) c.push(path.join(process.env.APPDATA, n, 'config', 'qt-config.ini'));
  return c;
}
function edenIni(exe) {
  return edenInis(exe).find(f => { try { return fs.statSync(f).isFile(); } catch { return false; } }) || null;
}

function readIni(f, label, readOnly) {
  let buf; try { buf = fs.readFileSync(f); } catch (e) { if (e.code === 'ENOENT') return { src: '', bom: '', isNew: true }; log(label || 'Config', 'could not read', f, '(' + (e.code || e.message) + '), left alone'); return null; }
  if (buf.length >= 2 && ((buf[0] === 0xFF && buf[1] === 0xFE) || (buf[0] === 0xFE && buf[1] === 0xFF))) { log(label || 'Config', f, 'is UTF-16, left alone'); return null; }
  if (buf.includes(0)) { log(label || 'Config', f, 'has NUL bytes (not a text ini), left alone'); return null; }
  let src = buf.toString('utf8'), bom = '';

  if (!readOnly && !Buffer.from(src, 'utf8').equals(buf)) { log(label || 'Config', f, 'is not UTF-8 text, left alone'); return null; }
  if (src.charCodeAt(0) === 0xFEFF) { bom = '\uFEFF'; src = src.slice(1); }
  return { src, bom, isNew: false };
}

function writeIni(f, text, ini) {
  if (!ini.isNew) { const bak = f + '.blackstone-bak'; if (!fs.existsSync(bak)) fs.copyFileSync(f, bak); }
  fs.mkdirSync(path.dirname(f), { recursive: true });
  const tmp = f + '.tmp'; try { fs.writeFileSync(tmp, ini.bom + text); fs.renameSync(tmp, f); } catch (e) { try { fs.unlinkSync(tmp); } catch {} throw e; }
}
function quietEden(exe) {
  const f = edenIni(exe); if (!f) return false;
  try {
    const ini = readIni(f, 'Eden:'); if (!ini || ini.isNew) return false; const src = ini.src;
    const want = { 'confirmClose': 'false', 'confirmClose\\default': 'false', 'confirmStop': '2', 'confirmStop\\default': 'false' };
    const lines = src.split(/\r?\n/); const nl = src.includes('\r\n') ? '\r\n' : '\n';
    let sec = '', uiAt = -1, changed = false; const seen = new Set();
    for (let i = 0; i < lines.length; i++) {
      const m = /^\[(.+)\]\s*$/.exec(lines[i]); if (m) { sec = m[1]; if (sec === 'UI') uiAt = i; continue; }
      if (sec !== 'UI') continue;
      const k = lines[i].split('=')[0].trim();
      if (want[k] !== undefined) { seen.add(k); const v = `${k}=${want[k]}`; if (lines[i] !== v) { lines[i] = v; changed = true; } }
    }
    const missing = Object.keys(want).filter(k => !seen.has(k)).map(k => `${k}=${want[k]}`);
    if (missing.length) { changed = true; if (uiAt < 0) lines.push('[UI]', ...missing); else lines.splice(uiAt + 1, 0, ...missing); }
    if (changed) { writeIni(f, lines.join(nl), ini); log('Eden: close confirmations turned off in', f); }
    return true;
  } catch (e) { log('Eden config tweak failed', e.message); return false; }
}

function findXenia(exe) {
  const roots = [path.dirname(exe), path.join(path.dirname(exe), 'Emulators')];
  const prefer = ['xenia_canary.exe', 'xenia.exe', 'xenia_canary_mousehook.exe', 'xenia_canary_netplay.exe'];
  const found = [];
  const walk = (d, depth) => { let ents; try { ents = fs.readdirSync(d, { withFileTypes: true }); } catch { return; }
    for (const e of ents) { const f = path.join(d, e.name); if (e.isDirectory()) { if (depth > 0 && !/^(cache|content|patches|config|logs?)/i.test(e.name)) walk(f, depth - 1); } else if (/^xenia.*\.exe$/i.test(e.name) && !/manager/i.test(e.name)) found.push(f); } };
  for (const r of roots) walk(r, 2);
  found.sort((a, b) => { const ia = prefer.indexOf(path.basename(a).toLowerCase()), ib = prefer.indexOf(path.basename(b).toLowerCase()); return (ia < 0 ? 9 : ia) - (ib < 0 ? 9 : ib); });
  return found[0] || null;
}

function resolveExe(systemId, exe) {
  try {
    if (systemId === 'x360' && exe && !/^xenia(_canary)?(_mousehook|_netplay)?\.exe$/i.test(path.basename(exe))) {
      const real = findXenia(exe); if (real) { log('Xenia: running', real, 'instead of', path.basename(exe)); return { exe: real, changed: true }; }
    }
  } catch {}
  return { exe, changed: false };
}

function setIni(f, section, want, label) {
  const ini = readIni(f, label); if (!ini) return false; const src = ini.src;
  const nl = src.includes('\r\n') ? '\r\n' : '\n', lines = src ? src.split(/\r?\n/) : [];
  let sec = '', at = -1, changed = false; const seen = new Set();
  for (let i = 0; i < lines.length; i++) {
    const m = /^\[(.+)\]\s*$/.exec(lines[i]); if (m) { sec = m[1]; if (sec === section) at = i; continue; }
    if (sec !== section) continue;
    const k = lines[i].split('=')[0].trim();

    if (want[k] !== undefined) { seen.add(k); if (want[k] === null) { lines.splice(i, 1); i--; changed = true; continue; } if (lines[i].split('=').slice(1).join('=').trim() !== want[k]) { lines[i] = `${k} = ${want[k]}`; changed = true; } }
  }
  const missing = Object.keys(want).filter(k => !seen.has(k) && want[k] !== null).map(k => `${k} = ${want[k]}`);
  if (missing.length) { changed = true; if (at < 0) { if (lines.length && lines[lines.length - 1] !== '') lines.push(''); lines.push(`[${section}]`, ...missing); } else lines.splice(at + 1, 0, ...missing); }
  if (!changed) return false;
  writeIni(f, lines.join(nl) + (lines[lines.length - 1] === '' ? '' : nl), ini);
  log(label || 'Config', 'updated', f, JSON.stringify(want)); return true;
}

const DOC_NAMES = ['Documents', 'Dokumente', 'Documentos', 'Documenti', 'Documenten', 'Dokumenty', 'Dokumenter', 'Dokument', 'Asiakirjat', 'Belgeler', 'Documenti personali'];
let realDocs;
function docsDirs(env = process.env) {
  const home = env.USERPROFILE || os.homedir(), out = [path.join(home, 'Documents')];
  if (env === process.env) { if (realDocs === undefined) { realDocs = null; try { realDocs = require('electron').app.getPath('documents') || null; } catch {} } if (realDocs) out.unshift(realDocs); }
  try { for (const e of fs.readdirSync(home, { withFileTypes: true })) if (e.isDirectory() && /^OneDrive( - .+)?$/i.test(e.name)) for (const n of DOC_NAMES) out.push(path.join(home, e.name, n)); } catch {}
  const seen = new Set();
  return out.filter(p => { const k = process.platform === 'win32' ? p.toLowerCase() : p; if (seen.has(k)) return false; seen.add(k); return true; });
}

function dolphinUserDirs(exe, env = process.env) {
  const dir = path.dirname(exe || '');
  if (exe && fs.existsSync(path.join(dir, 'portable.txt'))) return [path.join(dir, 'User')];
  const appdata = env.APPDATA || path.join(env.USERPROFILE || os.homedir(), 'AppData', 'Roaming');
  return [...docsDirs(env).map(d => path.join(d, 'Dolphin Emulator')), path.join(appdata, 'Dolphin Emulator')];
}

function pcsx2Inis(exe, env = process.env, every = false) {
  const dir = path.dirname(exe || ''), c = [];
  if (exe && ['portable.ini', 'portable.txt'].some(f => fs.existsSync(path.join(dir, f)))) { c.push(path.join(dir, 'inis', 'PCSX2.ini')); if (!every) return c; }
  for (const d of docsDirs(env)) c.push(path.join(d, 'PCSX2', 'inis', 'PCSX2.ini'));

  if (process.platform === 'linux') { const home = env.HOME || os.homedir(), xdg = env.XDG_CONFIG_HOME || path.join(home, '.config');
    c.push(path.join(xdg, 'PCSX2', 'inis', 'PCSX2.ini'), path.join(home, '.var', 'app', 'net.pcsx2.PCSX2', 'config', 'PCSX2', 'inis', 'PCSX2.ini')); }
  return c;
}
function pcsx2Ini(exe) {
  return pcsx2Inis(exe).find(f => { try { return fs.statSync(f).isFile(); } catch { return false; } }) || null;
}
function pcsx2NoConfirm(exe) {
  const f = pcsx2Ini(exe); if (!f) { log('PCSX2: settings file not found'); return false; }
  try { setIni(f, 'UI', { ConfirmShutdown: 'false' }, 'PCSX2: no "shut down?" question (so Quit closes it cleanly)'); return true; }
  catch (e) { log('PCSX2 config tweak failed', e.message); return false; }
}

const rpcs3Ini = exe => path.join(path.dirname(exe || ''), 'GuiConfigs', 'CurrentSettings.ini');
function rpcs3NoConfirm(exe) {
  const f = rpcs3Ini(exe); if (!fs.existsSync(f)) return false;
  try {
    const ini = readIni(f, 'RPCS3:'); if (!ini || ini.isNew) return false; const src = ini.src; let changed = false; const nl = src.includes('\r\n') ? '\r\n' : '\n';
    const lines = src.split(/\r?\n/); let sec = '', at = -1, seen = false;
    for (let i = 0; i < lines.length; i++) { const m = /^\[(.+)\]\s*$/.exec(lines[i]); if (m) { sec = m[1]; if (sec === 'Meta') at = i; continue; }
      if (sec === 'Meta' && /^confirmationBoxExitGame\s*=/.test(lines[i])) { seen = true; if (lines[i] !== 'confirmationBoxExitGame=false') { lines[i] = 'confirmationBoxExitGame=false'; changed = true; } } }
    if (!seen) { changed = true; if (at < 0) lines.push('[Meta]', 'confirmationBoxExitGame=false'); else lines.splice(at + 1, 0, 'confirmationBoxExitGame=false'); }
    if (!changed) return true;
    writeIni(f, lines.join(nl), ini); log('RPCS3: exit confirmation turned off in', f); return true;
  } catch (e) { log('RPCS3 config tweak failed', e.message); return false; }
}

const DOLPHIN_COMBO = { 'l3+r3': ['Thumb L', 'Thumb R'], 'start+back': ['Start', 'Back'], 'lb+rb+start': ['Shoulder L', 'Shoulder R', 'Start'], 'back+b': ['Back', 'Button E'] };
function dolphinQuitPads(exe, combo) {
  const inputs = DOLPHIN_COMBO[combo]; if (!inputs) return false;
  const dirs = dolphinUserDirs(exe).filter(d => fs.existsSync(path.join(d, 'Config')));
  const pick = dirs.find(d => fs.existsSync(path.join(d, 'Config', 'WiimoteNew.ini')) || fs.existsSync(path.join(d, 'Config', 'GCPadNew.ini'))); if (!pick) return false;

  const cfgDir = path.join(pick, 'Config'), hot = readIni(path.join(cfgDir, 'Hotkeys.ini'), 'Dolphin'); if (!hot || hot.isNew) return false;
  const hotDev = (/^\s*Device\s*=\s*(.+?)\s*$/m.exec(hot.src) || [])[1] || '';
  const stop = (/^\s*General\/Stop\s*=\s*(.*?)\s*$/m.exec(hot.src) || [])[1] || '';
  const devs = new Set();
  for (const n of ['WiimoteNew.ini', 'GCPadNew.ini']) { const ini = readIni(path.join(cfgDir, n), 'Dolphin', true); if (!ini) continue; for (const m of ini.src.matchAll(/^\s*Device\s*=\s*(.+?)\s*$/gm)) devs.add(m[1]); }
  const padOk = d => d && d !== hotDev && !/keyboard|mouse|^Android|^Bluetooth|^XInput2?\//i.test(d) && !d.includes('`');

  const name = (d, i) => i === 'Button E' && !/^SDL\//i.test(d) ? 'Button B' : i;

  const terms = s => { const out = []; let d = 0, q = false, cur = ''; for (const ch of s) { if (ch === '`') q = !q; else if (!q && ch === '(') d++; else if (!q && ch === ')') d--; if (!q && !d && ch === '|') { out.push(cur.trim()); cur = ''; } else cur += ch; } if (cur.trim()) out.push(cur.trim()); return out.filter(Boolean); };
  const isOwn = t => { const m = /^\(((?:`[^`]+`&)*`[^`]+`)\)$/.exec(t); if (!m) return false; const ins = m[1].split('&').map(x => x.slice(1, -1)), at = ins[0].lastIndexOf(':'), dev = at > 0 ? ins[0].slice(0, at) : '';
    if (!padOk(dev) || !ins.every(x => x.startsWith(dev + ':'))) return false; const got = ins.map(x => x.slice(dev.length + 1)).join('&');
    return Object.values(DOLPHIN_COMBO).some(l => l.map(i => name(dev, i)).join('&') === got); };
  const wrapped = b => { if (b[0] !== '(') return false; let d = 0, q = false; for (let i = 0; i < b.length; i++) { const c = b[i]; if (c === '`') q = !q; else if (!q && c === '(') d++; else if (!q && c === ')' && --d === 0) return i === b.length - 1; } return false; };

  const isBase = t => { const m = /^\(((?:`[^`]+`&)*`[^`]+`)\)$/.exec(t); if (!m) return false; const ins = m[1].split('&').map(x => x.slice(1, -1)); if (ins.some(x => x.includes(':'))) return false;
    return Object.values(DOLPHIN_COMBO).some(l => l.map(i => name(hotDev, i)).join('&') === ins.join('&')); };
  const all = terms(stop), mine = all.filter(isOwn), rest = all.filter(t => !isOwn(t)), user = mine.length && rest.length === 1 && isBase(rest[0]) ? [] : rest;
  const extra = [...devs].filter(padOk);
  if (!extra.length && !mine.length) return false;
  const parts = extra.map(d => inputs.map(i => '`' + d + ':' + name(d, i) + '`').join('&'));
  const base = user.length > 1 ? '(' + user.join(' | ') + ')' : user[0] || inputs.map(i => '`' + name(hotDev, i) + '`').join('&');
  const next = [(base.includes('|') || base.includes('&')) && !wrapped(base) ? '(' + base + ')' : base, ...parts.map(p => '(' + p + ')')].join(' | ');
  setIni(path.join(cfgDir, 'Hotkeys.ini'), 'Hotkeys', { 'General/Stop': next }, 'Dolphin: quit combo also stops the game from ' + extra.join(', '));
  return true;
}
function beforeLaunch(systemId, exe, opts = {}) {

  if (process.platform === 'linux') return;
  try { if ((systemId === 'gc' || systemId === 'wii') && /dolphin/i.test(path.basename(exe || '')) && opts.quitCombo) dolphinQuitPads(exe, opts.quitCombo); } catch (e) { log('Dolphin quit combo tweak failed', e.message); }

  try { if ((systemId === 'sw' && EDEN_RE.test(path.basename(exe || ''))) || systemId === 'sw2') quietEden(exe); } catch {}

  try { if (/pcsx2/i.test(path.basename(exe || ''))) pcsx2NoConfirm(exe); } catch {}
  try { if (/rpcs3/i.test(path.basename(exe || ''))) rpcs3NoConfirm(exe); } catch {}
}
const isDolphin = (systemId, exe) => (systemId === 'gc' || systemId === 'wii') && /dolphin/i.test(path.basename(exe || ''));

function launchArgs(systemId, exe) {
  return isDolphin(systemId, exe) ? ['-C', 'Dolphin.Interface.ConfirmStop=False', '-C', 'Graphics.Settings.BorderlessFullscreen=True'] : [];
}

function restoreBackups(exeBySystem) {
  const files = new Set();
  for (const [sys, v] of Object.entries(exeBySystem || {})) {
    const exe = typeof v === 'string' ? v : v && v.emulator; if (!exe) continue; const name = path.basename(exe);
    if (sys === 'gc' || sys === 'wii' || /dolphin/i.test(name)) for (const d of dolphinUserDirs(exe)) for (const n of ['GFX.ini', 'Dolphin.ini', 'Hotkeys.ini']) files.add(path.join(d, 'Config', n));
    if (sys === 'sw' || sys === 'sw2' || EDEN_RE.test(name)) edenInis(exe).forEach(f => files.add(f));
    if (/pcsx2/i.test(name)) pcsx2Inis(exe, process.env, true).forEach(f => files.add(f));
    if (/rpcs3/i.test(name)) files.add(rpcs3Ini(exe));
  }
  const done = [];
  for (const f of files) {
    const bak = f + '.blackstone-bak'; if (!fs.existsSync(bak)) continue;
    const tmp = f + '.tmp';
    try { fs.copyFileSync(bak, tmp); fs.renameSync(tmp, f); fs.unlinkSync(bak); done.push(f); log('Settings restored from', bak); }
    catch (e) { try { fs.unlinkSync(tmp); } catch {} log('Could not restore', f, e.message); }
  }
  return done;
}

module.exports = { init, beforeLaunch, dolphinQuitPads, launchArgs, restoreBackups, quietEden, resolveExe, findXenia, setIni, pcsx2NoConfirm, rpcs3NoConfirm, dolphinUserDirs, pcsx2Inis, docsDirs };
