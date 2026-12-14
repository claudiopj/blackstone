
const path = require('path');
const { execFile } = require('child_process');
const { CONSOLES, APPS, SEARCH_ROOTS, ROM_ROOT_NAMES } = require('./systems');
const { expand, isFile, isDir, readDir, findFile, appRoot } = require('./paths');







const LINKS = process.platform !== 'win32';
function kind(full, ent) {
  if (ent.isFile()) return 'file'; if (ent.isDirectory()) return 'dir';
  if (LINKS && ent.isSymbolicLink()) { try { const s = require('fs').statSync(full); return s.isFile() ? 'file' : s.isDirectory() ? 'dir' : ''; } catch { return ''; } }
  return '';
}
function makeIndex() {
  const cache = new Map();
  return dir => {
    const key = dir.toLowerCase(); let m = cache.get(key); if (m) return m;
    m = new Map(); let seq = 0; const queue = [[dir, 0]];
    while (queue.length) {
      const [d, depth] = queue.shift();
      for (const ent of readDir(d)) {
        const full = path.join(d, ent.name), k0 = kind(full, ent);
        if (k0 === 'file') { const k = ent.name.toLowerCase(); if (!m.has(k)) m.set(k, { full, seq: seq++ }); }
        else if (k0 === 'dir' && depth < 2 && !ent.name.startsWith('.')) queue.push([full, depth + 1]);
      }
    }
    cache.set(key, m); return m;
  };
}
function findIn(index, dir, exeNames) {
  const m = index(dir); let best = null;
  for (const n of exeNames) {
    if (n.startsWith('re:')) {
      const re = new RegExp(n.slice(3), 'i');
      for (const [k, h] of m) if (re.test(k) && (!best || h.seq < best.seq)) best = h;
      continue; }
    const h = m.get(n.toLowerCase()); if (h && (!best || h.seq < best.seq)) best = h; }
  return best ? best.full : null;
}


function mediaRoots() {
  if (process.platform !== 'linux') return [];
  const out = [], user = require('os').userInfo().username;
  for (const base of ['/run/media/' + user, '/run/media', '/media/' + user]) {
    for (const ent of readDir(base)) { if (!ent.isDirectory() || ent.name === user) continue; const d = path.join(base, ent.name); out.push(d, path.join(d, 'Emulation'), path.join(d, 'retrodeck')); }
  }
  return [...new Set(out)];
}
const searchRoots = () => [...SEARCH_ROOTS.map(expand), ...mediaRoots()];

function findExe(folders, exeNames, index = makeIndex()) {
  for (const f of folders) {
    const dir = expand(f);
    if (!isDir(dir)) continue;
    const hit = findIn(index, dir, exeNames);
    if (hit) return hit;
  }

  for (const root of searchRoots()) {
    if (!isDir(root)) continue;
    const hit = findIn(index, root, exeNames);
    if (hit) return hit;
  }
  return null;
}


function findRomDirs(sys) {
  const found = new Set();
  const roots = [appRoot(), ...searchRoots()];
  for (const root of roots) {
    if (!isDir(root)) continue;
    const candidates = [root];
    for (const ent of readDir(root)) {
      if (kind(path.join(root, ent.name), ent) === 'dir' && ROM_ROOT_NAMES.includes(ent.name.toLowerCase())) candidates.push(path.join(root, ent.name));
    }
    for (const c of candidates) {
      for (const ent of readDir(c)) {
        if (kind(path.join(c, ent.name), ent) === 'dir' && sys.romFolderNames.includes(ent.name.toLowerCase())) found.add(path.join(c, ent.name));
      }
    }
  }
  return [...found];
}

function regQuery(key, value) {
  return new Promise(resolve => {
    if (process.platform !== 'win32') return resolve(null);
    execFile('reg', ['query', key, '/v', value], { windowsHide: true }, (err, out) => {
      if (err) return resolve(null);
      const m = String(out).match(new RegExp(value + '\\s+REG_\\w+\\s+(.+)', 'i'));
      resolve(m ? m[1].trim() : null);
    });
  });
}

async function findSteam() {

  if (process.platform === 'linux') {
    for (const p of ['%HOME%/.steam/steam', '%HOME%/.local/share/Steam', '%HOME%/.var/app/com.valvesoftware.Steam/.local/share/Steam'].map(expand))
      if (isDir(path.join(p, 'steamapps'))) { try { return require('fs').realpathSync(p); } catch { return p; } }
    return null;
  }
  const reg = await regQuery('HKCU\\Software\\Valve\\Steam', 'SteamPath');
  const options = [reg && reg.replace(/\//g, '\\'), expand('%ProgramFiles(x86)%\\Steam'), expand('%ProgramFiles%\\Steam'), 'C:\\Steam', 'D:\\Steam'];
  for (const p of options) if (p && isFile(path.join(p, 'steam.exe'))) return p;
  return null;
}

async function detectAll() {
  const systems = {}, index = makeIndex();
  for (const s of CONSOLES) {
    systems[s.id] = { emulator: findExe(s.emulatorFolders, s.exeNames, index), romDirs: findRomDirs(s) };
  }
  const apps = {};
  for (const a of APPS) apps[a.id] = { path: findExe(a.folders, a.exeNames, index) };
  return { systems, apps, steam: { path: await findSteam() }, appRoot: appRoot() };
}


function detectSystem(id) { const s = CONSOLES.find(c => c.id === id); return s ? { emulator: findExe(s.emulatorFolders, s.exeNames), romDirs: findRomDirs(s) } : null; }

module.exports = { detectAll, detectSystem, findSteam };
