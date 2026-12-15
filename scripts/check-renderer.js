'use strict';
const fs = require('fs');
const path = require('path');
const vm = require('vm');

const root = path.resolve(__dirname, '..');
const ren = path.join(root, 'renderer');
const fails = [];
const warns = [];

function walk(dir, out = []) {
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, e.name);
    if (e.isDirectory()) walk(p, out);
    else out.push(p);
  }
  return out;
}

const files = walk(ren);
const rel = p => path.relative(root, p).split(path.sep).join('/');
const isVendor = p => /(^|[\\/])vendor[\\/]/.test(p);
const jsFiles = files.filter(p => p.endsWith('.js') && !isVendor(p));
const htmlFiles = files.filter(p => p.endsWith('.html'));

for (const f of jsFiles) {
  const src = fs.readFileSync(f, 'utf8');
  try {
    new vm.Script(src, { filename: rel(f) });
  } catch (e) {
    fails.push('syntax ' + rel(f) + ': ' + e.message);
  }
}

const idPool = new Set();
const addIds = text => {
  for (const m of text.matchAll(/\bid\s*=\s*["']([A-Za-z][\w-]*)["']/g)) idPool.add(m[1]);
  for (const m of text.matchAll(/\.id\s*=\s*["']([A-Za-z][\w-]*)["']/g)) idPool.add(m[1]);
  for (const m of text.matchAll(/\bid\s*:\s*["']([A-Za-z][\w-]*)["']/g)) idPool.add(m[1]);
};

for (const f of htmlFiles) {
  const src = fs.readFileSync(f, 'utf8');
  addIds(src);
}
for (const f of jsFiles) addIds(fs.readFileSync(f, 'utf8'));

for (const f of htmlFiles) {
  const src = fs.readFileSync(f, 'utf8');
  const dir = path.dirname(f);
  for (const m of src.matchAll(/\b(?:src|href)\s*=\s*["']([^"']+)["']/g)) {
    const u = m[1];
    if (/^(https?:|data:|blob:|bsfile:|chrome-extension:|about:|mailto:|#)/.test(u)) continue;
    const clean = u.split(/[?#]/)[0];
    if (!clean) continue;
    const target = path.resolve(dir, clean.replace(/^\/+/, ''));
    if (!fs.existsSync(target)) fails.push('missing file ' + rel(f) + ' -> ' + u);
  }
}

const idMiss = new Map();
for (const f of jsFiles) {
  const src = fs.readFileSync(f, 'utf8');
  const used = new Set();
  for (const m of src.matchAll(/\$\(\s*["']([A-Za-z][\w-]*)["']\s*\)/g)) used.add(m[1]);
  for (const m of src.matchAll(/getElementById\(\s*["']([A-Za-z][\w-]*)["']\s*\)/g)) used.add(m[1]);
  for (const m of src.matchAll(/querySelector(?:All)?\(\s*["']#([A-Za-z][\w-]*)["']\s*\)/g)) used.add(m[1]);
  for (const id of used) if (!idPool.has(id)) {
    if (!idMiss.has(id)) idMiss.set(id, []);
    idMiss.get(id).push(path.basename(f));
  }
}
for (const [id, where] of idMiss) warns.push('unknown element id #' + id + ' used in ' + [...new Set(where)].join(', '));

const globals = new Map();
for (const f of jsFiles) {
  const src = fs.readFileSync(f, 'utf8');
  for (const m of src.matchAll(/window\.([A-Za-z_$][\w$]*)\s*=/g)) {
    if (!globals.has(m[1])) globals.set(m[1], new Set());
    globals.get(m[1]).add(path.basename(f));
  }
}
for (const [name, where] of globals) if (where.size > 1) warns.push('window.' + name + ' set in more than one file: ' + [...where].join(', '));

const report = (list, tag) => { for (const l of list) console.log(tag + ' ' + l); };
console.log('check-renderer: ' + jsFiles.length + ' scripts, ' + htmlFiles.length + ' pages, ' + idPool.size + ' ids');
report(fails, 'FAIL');
report(warns, 'WARN');
if (fails.length) { console.log(fails.length + ' failure(s)'); process.exit(1); }
console.log('ok' + (warns.length ? ' (' + warns.length + ' warning(s))' : ''));
