







const fs = require('fs');
const path = require('path');

const isFile = p => { try { return fs.statSync(p).isFile(); } catch { return false; } };
const dirs = d => { try { return fs.readdirSync(d, { withFileTypes: true }).filter(e => e.isDirectory()).map(e => e.name); } catch { return []; } };
const mainOf = d => { const f = path.join(d, 'exefs', 'main'); return isFile(f) && isFile(path.join(d, 'exefs', 'main.npdm')) ? f : null; };
const SKIP = /^(exefs|romfs|updates?|dlc|mods|patches|base)$/i;
const isVer = n => /^\d+$/.test(n);


function find(root, depth = 3, out = []) {
  for (const n of dirs(root)) {
    if (n.startsWith('.')) continue;
    const d = path.join(root, n), own = mainOf(d), base = mainOf(path.join(d, 'base'));

    const vers = own || base ? [] : dirs(d).filter(isVer).sort((a, b) => +a - +b).map(v => mainOf(path.join(d, v))).filter(Boolean);
    if (own) out.push(own); else if (base) out.push(base); else if (vers.length) out.push(vers[0]);
    else if (depth > 0 && !SKIP.test(n)) find(d, depth - 1, out);
  }
  return out;
}


function gameRoot(file) {
  let d = path.dirname(path.dirname(String(file || '')));
  if (/^base$/i.test(path.basename(d))) return path.dirname(d);
  if (isVer(path.basename(d))) { d = path.dirname(d); if (/^updates?$/i.test(path.basename(d))) d = path.dirname(d); }
  return d;
}

function bootFile(file) {
  if (!/(^|[\\/])exefs[\\/]main$/i.test(String(file || ''))) return file;
  const root = gameRoot(file), list = [];
  for (const d of [path.join(root, 'updates'), root]) for (const n of dirs(d)) if (isVer(n)) list.push([+n, path.join(d, n)]);
  const best = list.sort((a, b) => b[0] - a[0]).map(x => mainOf(x[1])).find(Boolean);
  return best || file;
}

function titleId(file) {
  try {
    const b = fs.readFileSync(path.join(path.dirname(String(file)), 'main.npdm'));
    if (b.toString('latin1', 0, 4) !== 'META') return '';
    const aci = b.readUInt32LE(0x70); if (b.toString('latin1', aci, aci + 4) !== 'ACI0') return '';
    return b.readBigUInt64LE(aci + 0x10).toString(16).toUpperCase().padStart(16, '0');
  } catch { return ''; }
}

const idInName = s => { const m = /\[((?:0100|0400)[0-9A-F]{12})\]/i.exec(String(s || '')); return m ? m[1].toUpperCase() : ''; };


const KNOWN = {
  '0400C3F00006E000': 'Mario Kart World', '0400380020056000': 'Splatoon Raiders', '040074A01BF12000': 'Donkey Kong Bananza',
  '04007EF01F8AE000': "Fire Emblem: Fortune's Weave", '0400D4201C6EA000': 'Mario Tennis Fever',
  '04008E001F098000': 'Nintendo Switch Sports Resort', '0400A3A01EE4C000': 'Pokémon Pokopia',
  '0100F43008C44000': 'Pokémon Legends: Z-A - Nintendo Switch 2 Edition',

  '010015100B514000': 'Super Mario Bros. Wonder – Nintendo Switch 2 Edition'
};

const KNOWN_NAMES = { 'hyrule warriors age of imprisonment': 'Hyrule Warriors: Age of Imprisonment' };


function tidy(n) {
  n = String(n || '').replace(/\[[^\]]*\]|\([^)]*\)/g, ' ').replace(/[_.]v?\d+(\.\d+)+\b/gi, ' ').replace(/[._]+/g, ' ')
    .replace(/([a-z])([A-Z])/g, '$1 $2').replace(/\bSwitch2\b/gi, 'Switch 2')
    .replace(/\b(base|rom|unpacked|extracted|exefs|romfs|nsw2?)\b/gi, ' ').replace(/\bv\d+(\.\d+)*\b/gi, ' ')
    .replace(/\s+/g, ' ').replace(/^[\s-]+|[\s-]+$/g, '').trim();
  return KNOWN_NAMES[n.toLowerCase()] || n;
}
function title(file) {
  const known = KNOWN[titleId(file)] || KNOWN[idInName(path.basename(gameRoot(file)))]; if (known) return known;
  return tidy(path.basename(gameRoot(file))) || path.basename(gameRoot(file));
}

function fileInfo(file) {
  const base = path.basename(String(file)).replace(/\.[^.]+$/, ''), id = idInName(base);
  return { title: KNOWN[id] || tidy(base) || base, titleId: id };
}
function info(file) { return { title: title(file), titleId: titleId(file), folder: gameRoot(file) }; }






const nupMemo = new Map(); let memoFile = '', memoLoaded = false;
function setMemoFile(f) { memoFile = f; }
function loadMemo() { if (memoLoaded) return; memoLoaded = true; try { const o = JSON.parse(fs.readFileSync(memoFile, 'utf8')); for (const [k, v] of Object.entries(o || {})) if (typeof v === 'boolean') nupMemo.set(k, v); } catch {} }
async function opensNup(exe, st) {
  loadMemo(); const key = exe.toLowerCase() + '|' + Math.round(st.mtimeMs) + '|' + st.size; if (nupMemo.has(key)) return nupMemo.get(key);
  let yes = false; try { const b = await fs.promises.readFile(exe); yes = b.includes('.nup', 0, 'latin1'); } catch {}
  nupMemo.set(key, yes);
  if (memoFile) { const o = {}; for (const [k, v] of [...nupMemo].slice(-200)) o[k] = v; fs.promises.writeFile(memoFile, JSON.stringify(o)).catch(() => {}); }
  return yes;
}


const HELPER_EXE = /^(eden-cli|vc_?redist.*|.*updater.*|.*update\.exe$|unins.*|uninstall.*|crashpad.*|qtwebengineprocess)(\.exe)?$/i;
function buildExe(dir, files) {
  const egl = files.find(e => /^eglantine\.exe$/i.test(e.name)); if (egl) return path.join(dir, egl.name);
  if (!files.some(e => /^eden-cli\.exe$/i.test(e.name))) return null;
  let best = null, size = -1;
  for (const e of files) { if (!/\.exe$/i.test(e.name) || HELPER_EXE.test(e.name)) continue; const p = path.join(dir, e.name); let s = 0; try { s = fs.statSync(p).size; } catch { continue; } if (s > size) { best = p; size = s; } }
  return best;
}
function exesUnder(dir, depth, out) {
  let ents = []; try { ents = fs.readdirSync(dir, { withFileTypes: true }); } catch { return out; }
  const exe = buildExe(dir, ents.filter(e => e.isFile())); if (exe) out.push(exe);
  for (const e of ents) {

    if (e.isDirectory() && depth > 0 && !/^(user|licenses?|plugins|platforms|styles|imageformats|cache|log|sdmc|nand|load|shader|generic|iconengines|networkinformation|tls|translations|romfs|exefs|base|updates?|dlc)$/i.test(e.name)) exesUnder(path.join(dir, e.name), depth - 1, out);
  }
  return out;
}


function buildName(folder) {
  let n = String(folder || '');
  const hash = /(?:^|[-_])([0-9a-f]{40})$/i.exec(n); if (hash) return hash[1].slice(0, 7);
  n = n.replace(/windows?|win64|x86_64|x64/gi, ' ').replace(/\b(selevet|eglantine)\b/gi, ' ').replace(/[-_]+/g, ' ').replace(/\s+/g, ' ').trim();
  return n ? (/^[a-z]{3,}\b/.test(n) ? n.charAt(0).toUpperCase() + n.slice(1) : n) : 'Eglantine';
}
const GROUP_WORDS = /\b(forks?|builds?)\b/gi;

async function buildOf(exe, hint) {
  let st; try { st = fs.statSync(exe); } catch { return null; }
  const name = buildName(path.basename(path.dirname(exe)));
  return { exe, group: '', name, label: hint ? `${hint} · ${name}` : name, date: Math.round(st.mtimeMs), nup: await opensNup(exe, st) };
}


const buildsCache = { key: '', at: 0, p: null };
async function builds(roots) {
  const key = (roots || []).map(r => String(r).toLowerCase()).join('|');
  if (!buildsCache.p || buildsCache.key !== key || Date.now() - buildsCache.at > 30000) {
    buildsCache.key = key; buildsCache.at = Date.now();
    buildsCache.p = buildsNow(roots || []).catch(e => { buildsCache.p = null; throw e; });
  }
  return (await buildsCache.p).slice();
}
async function buildsNow(roots) {
  const seen = new Set(), list = [];
  for (const r of roots) for (const exe of exesUnder(r, 4, [])) {
    const k = exe.toLowerCase(); if (seen.has(k)) continue; seen.add(k);
    let st; try { st = fs.statSync(exe); } catch { continue; }
    const rel = path.relative(r, path.dirname(exe)).split(path.sep).filter(Boolean);


    const group = rel.length > 1 ? rel[0].replace(GROUP_WORDS, '').replace(/\s+/g, ' ').trim() : '';
    let leaf = rel[rel.length - 1] || path.basename(path.dirname(exe));
    if (rel.length > 1 && rel[rel.length - 2].toLowerCase().startsWith(leaf.toLowerCase())) leaf = rel[rel.length - 2];
    const name = buildName(leaf);
    list.push({ exe, group, name, label: group && !name.toLowerCase().includes(group.toLowerCase()) ? `${group} · ${name}` : name, date: Math.round(st.mtimeMs), nup: await opensNup(exe, st) });
  }
  return list.sort((a, b) => a.label.localeCompare(b.label, undefined, { numeric: true }) || b.date - a.date);
}

module.exports = { find, bootFile, titleId, title, gameRoot, info, fileInfo, tidy, builds, buildOf, setMemoFile };
