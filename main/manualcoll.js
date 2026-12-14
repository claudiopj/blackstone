const fs = require('fs');
const path = require('path');
const { scanSystemAsync } = require('./scanner');
const { artBase, manualDirFor: artDirFor } = require('./paths');
const M = require('./manuals');
const spreads = require('./spreads');

const HIRES = 'Nintendo-Hi-Res-Manuals-2026';
const COLLECTIONS = {
  gc: [{ id: 'NintendoGameCubeManuals' }, { id: 'GCN-GBA-manuals', folder: 'Gamecube/Game Manuals/' }, { id: HIRES, folder: 'Gamecube Games/', names: 'loose' }],
  wii: [{ id: 'wii-manuals_202508' }, { id: HIRES, folder: 'Wii Games/', names: 'loose' }],
  ps2: [{ id: 'SonyPlaystation2Manuals_201812' }, { id: 'Ps2-game-manual' }],
  psp: [{ id: 'SonyPSPManuals' }],
  x360: [{ id: 'xbox-360-marketplace-game-manuals', digital: true }, { id: 'xbox-360-manuals' }],
  psx: [{ id: 'SonyPlaystationManuals' }],
  nes: [{ id: 'NESManuals' }],
  snes: [{ id: 'SNESManuals' }],
  n64: [{ id: 'Nintendo64Manuals_201812' }, { id: HIRES, folder: 'Nintendo 64 Games/', names: 'loose' }],
  gb: [{ id: 'NintendoGameBoyManuals' }],
  gbc: [{ id: 'NintendoGameBoyColorManuals' }],
  gba: [{ id: 'NintendoGameBoyAdvanceManuals' }, { id: HIRES, folder: 'GBA Games/', names: 'loose' }],
  nds: [{ id: 'NintendoDSManuals', names: 'squash' }, { id: HIRES, folder: 'DS Games/', names: 'loose' }],
  n3ds: [{ id: 'Nintendo3DSManuals' }, { id: HIRES, folder: '3DS Games/', names: 'loose' }],
  megadrive: [{ id: 'SEGAGenesisMegaDriveManuals' }],
  mastersystem: [{ id: 'SEGAMasterSystemManuals' }],
  gamegear: [{ id: 'SEGAGameGearManuals' }],
  dreamcast: [{ id: 'SEGADreamcastManuals_201812' }],
  saturn: [{ id: 'SEGASaturnManuals_201812' }],
  segacd: [{ id: 'SEGACDManuals' }],
  sega32x: [{ id: 'SEGA32XManuals_201812' }],
  pcengine: [{ id: 'NECTurboGrafx-16Manuals' }],
  atari2600: [{ id: 'Atari2600Manuals_201812' }],
  atarilynx: [{ id: 'AtariLynxManuals_201812' }],
  neogeo: [{ id: 'SNKNeoGeoMVSManuals', names: 'set' }],
  arcade: [{ id: 'SNKNeoGeoMVSManuals', names: 'set' }]
};
const ERR_V = 1;
const INDEX_V = 3,  VERSION = 3, INDEX_DAYS = 30, MAX_GAMES = 80, PARALLEL_GAMES = 2, GAME_DEADLINE = 420000, PDF_DEADLINE = 660000,  MIN_READABLE = 560, MUCH_SHARPER = 2, LOW_RES = 700, PDF_DETAIL = 150000, GDB_RENDER = 2600, GDB_GAIN = 3;
let cacheDir = null, memoFile = null, memo = null, log = () => {};
function init(opts) { cacheDir = opts.cacheDir; memoFile = opts.memoFile; if (opts.log) log = opts.log; }
function loadMemo() { if (memo) return memo; try { memo = JSON.parse(fs.readFileSync(memoFile, 'utf8')); } catch { memo = {}; } return memo; }
function saveMemo() { if (!memoFile || !memo) return; try { fs.writeFileSync(memoFile + '.tmp', JSON.stringify(memo)); fs.renameSync(memoFile + '.tmp', memoFile); } catch {} }

function clean(stem) {
  let t = stem.replace(/_/g, ' ');
  const tags = [...t.matchAll(/\(([^)]*)\)/g)].map(m => m[1]);
  t = t.replace(/\s*[([][^)\]]*[)\]]/g, '').trim();
  t = t.replace(/^(.*?), (The|A|An)(\s+-\s+.*)?$/i, (m, a, b, c) => `${b} ${a}${c || ''}`);
  const id = tags.find(x => /^[0-9A-F]{8}$/i.test(x));
  return { title: t, tags, titleId: id ? id.toUpperCase() : null, disc: +((tags.find(x => /^disc \d/i.test(x)) || '').replace(/\D/g, '')) || 0 };
}

const CODES = ['usa', 'eur', 'europe', 'jpn', 'japan', 'aus', 'kor', 'uk', 'en', 'eng', 'fr', 'de', 'es', 'it', 'ja', 'nl', 'sv', 'da', 'no', 'fi', 'pt', 'ko', 'zh', 'ru', 'pl'];
const camel = s => String(s).replace(/([a-z])([A-Z])/g, '$1 $2').replace(/([A-Za-z])(\d)/g, '$1 $2').replace(/(\d)([A-Za-z])/g, '$1 $2');
const squash = s => M.norm(s).replace(/\s+/g, '');

function squashVariants(stem) {
  let s = squash(camel(stem)); const out = [s];
  for (let i = 0; i < 6; i++) { const c = CODES.find(k => s.length > k.length + 4 && s.endsWith(k)); if (!c) break; s = s.slice(0, -c.length); out.push(s); }
  return out;
}

const LOOSE_PRE = /^(manual[-_ ]+)?((nintendo[-_ ]?)?(wii[-_ ]?u|wii|3ds|ds|64|gamecube|gcn|gc)|nintendo[-_ ]?64|n64|agb|gba|ntr|ctr|rvl)[-_ ]+/i;
const LOOSE_POST = /[-_ ]+(en|eng|english|single[-_ ]sheet|e[-_ ]?manual|manual|digital|trilingual|3ds|ds|wii|wiiu|n64)$/i;
const ABBR = { dkc: 'donkey kong country', dk: 'donkey kong', nsmbw: 'new super mario bros wii', nsmb: 'new super mario bros', smb: 'super mario bros', loz: 'legend of zelda' };
function looseName(stem) {
  let s = path.basename(stem); for (let i = 0; i < 3; i++) s = s.replace(LOOSE_PRE, ''); for (let i = 0; i < 4; i++) s = s.replace(LOOSE_POST, '');
  return camel(s).replace(/[-_]+/g, ' ').split(/\s+/).map(w => ABBR[w.toLowerCase()] || w).join(' ');
}

const IGNORE = /^(wii|ds|nds|3ds|gba|agb|n64|nintendo|gamecube|manual|edition|special|collectors|collection|version|eng|en|control|new)$/;
const sig = s => { const out = new Set(); for (const w of M.words(s)) for (const x of (ABBR[w] || w).split(' ')) if (x && !IGNORE.test(x)) out.add(x); return out; };

function looseMatch(E, G) {
  if (!E.size || !G.size) return false;
  for (const w of E) if (!G.has(w) && !G.has(w + 's') && !(w.endsWith('s') && G.has(w.slice(0, -1)))) return false;
  const nums = S => [...S].filter(w => /^\d+$/.test(w)).sort().join(','); if (nums(E) !== nums(G)) return false;
  return (E.size >= 2 || E.size === G.size) && E.size / G.size >= .75;
}

const HARDWARE = /operations? manual|health and safety|precautions|wi-?fi|circle pad|usb connector|ar booklet|browser|agbvideo|hardware/i;

function entryKeys(stem, mode) {
  if (mode === 'squash') return { sq: squashVariants(path.basename(stem)) };
  if (mode === 'loose') { const title = looseName(stem); return { title, sq: [squash(title), squash(path.basename(stem).replace(LOOSE_PRE, '').replace(LOOSE_POST, ''))] }; }
  if (mode === 'set') return { set: path.basename(stem).toLowerCase() };
  return {};
}
async function index(col) {
  const f = path.join(cacheDir, `ia-${col.id}${col.folder ? '-' + col.folder.replace(/[^a-z0-9]+/gi, '_') : ''}.json`);
  try { const c = JSON.parse(fs.readFileSync(f, 'utf8')); if (c.v === INDEX_V && Date.now() - c.at < INDEX_DAYS * 864e5) return c; } catch {}
  const m = await M.getJson(`https://archive.org/metadata/${encodeURIComponent(col.id)}`);
  const files = m.files || [], names = new Set(files.map(x => x.name));
  const mode = col.names || '';
  const entries = files.filter(x => /\.pdf$/i.test(x.name) && !/_text\.pdf$/i.test(x.name) && (!col.folder || x.name.startsWith(col.folder)) && !(mode && HARDWARE.test(x.name))).map(x => {
    const stem = x.name.replace(/\.pdf$/i, ''), c = clean(path.basename(stem).replace(/^(GCN|AGB)_/, ''));
    return Object.assign({ name: x.name, stem, title: c.title, titleId: c.titleId, tags: c.tags, disc: c.disc, jp2: names.has(stem + '_jp2.zip'), size: +x.size || 0, mode,
      digital: /digital|e-?manual/i.test(x.name) }, entryKeys(stem, mode));
  });
  const out = { v: INDEX_V, at: Date.now(), id: col.id, server: m.server || m.d1 || '', alt: m.d2 || '', dir: m.dir || '', entries };
  try { fs.mkdirSync(cacheDir, { recursive: true }); fs.writeFileSync(f, JSON.stringify(out)); } catch {}
  return out;
}

const BRAND = /^(disney s|disneys|disney pixar|disney|pixar|nickelodeon|nick|mtv|cartoon network|dreamworks|marvel|lego)\s+/;
const unbrand = x => { let y = x; for (let i = 0; i < 2; i++) y = y.replace(BRAND, ''); return y.replace(/\band\b/g, ' ').replace(/\s+/g, ' ').trim(); };
function pick(entries, g) { const h = matches(entries, g); return h.length ? h[0] : null; }

const EN_TAG = /^(USA|Europe|World|Australia|Canada|UK|U|E)\b|USA|Europe|\bEn\b/i, OTHER_TAG = /Japan|France|Germany|Spain|Italy|Korea|China|Brazil|Netherlands|Sweden|Asia|Taiwan/i;
function regionOk(e, g) {
  const tags = e.tags || []; if (!tags.some(t => OTHER_TAG.test(t)) || tags.some(t => EN_TAG.test(t))) return true;
  const r = String(g.region || '').toLowerCase().split(/[ ,]+/).filter(Boolean); return r.some(x => tags.some(t => t.toLowerCase().includes(x)));
}
function matches(entries, g) {
  const want = unbrand(M.norm(clean(g.title).title)), tid = g.titleId ? String(g.titleId).toUpperCase() : null;
  const rank = e => (e.tags.some(t => /^USA\b|^U$|EN-US|^World/i.test(t)) ? 2 : e.tags.some(t => /Europe|^E$/i.test(t)) ? 1 : 0) - (e.tags.some(t => /^v\d/i.test(t)) ? .1 : 0) - (e.disc > 1 ? .5 : 0)
    + (e.digital ? .3 : 0) - (/single sheet/i.test(e.name) ? .3 : 0);

  if (entries.length && entries[0].mode === 'set') { const set = path.basename(String(g.file || ''), path.extname(String(g.file || ''))).toLowerCase(); return set ? entries.filter(e => e.set === set) : []; }
  let hits = tid ? entries.filter(e => e.titleId === tid) : [];

  if (!hits.length) hits = entries.filter(e => (e._u == null ? (e._u = unbrand(M.norm(e.title))) : e._u) === want);

  if (!hits.length) { const q = squash(clean(g.title).title), qu = want.replace(/\s+/g, '');
    hits = entries.filter(e => (e.sq || e._sq || (e._sq = [squash(e.title)])).some(v => v.length >= 5 && (v === q || v === qu))); }

  if (!hits.length && entries.some(e => e.mode === 'loose')) { const G = sig(g.title); hits = entries.filter(e => e.mode === 'loose' && looseMatch(e._lw || (e._lw = sig(e.title)), G)); }
  if (hits.length) return hits.filter(e => regionOk(e, g)).sort((a, b) => rank(b) - rank(a));
  if (want.length > 3) {
    const A = M.words(g.title);
    hits = entries.filter(e => {
      const B = e._w || (e._w = M.words(e.title)); if (!A.size || !B.size) return false;
      let hit = 0; for (const w of A) if (B.has(w)) hit++;
      if (hit / A.size < .95 || hit / B.size < .95) return false;
      return M.similarity(g.title, e.title) >= .95 && M.similarity(e.title, g.title) >= .95;
    });
  }
  return hits.filter(e => regionOk(e, g)).sort((a, b) => rank(b) - rank(a));
}

const MAX_SCANS = 240;

const encPath = p => String(p).split('/').map(encodeURIComponent).join('/');
async function jp2Pages(col, ix, e) {
  const inZip = path.posix.basename(e.stem);
  const zip = `https://archive.org/download/${encodeURIComponent(col.id)}/${encPath(e.stem + '_jp2.zip')}/`;
  const html = await M.getText(zip);
  const inner = [...new Set([...html.matchAll(/_jp2(?:%2F|\/)([^"&]+?_(\d{4})\.jp2)/g)].map(m => decodeURIComponent(m[1])))]
    .sort((a, b) => +(/_(\d{4})\.jp2$/.exec(a) || [0, 0])[1] - +(/_(\d{4})\.jp2$/.exec(b) || [0, 0])[1]);

  if (inner.length > MAX_SCANS) throw new Error(`${inner.length} page scans: more than a manual has`);
  return inner.map(f => {
    const path_ = `${inZip}_jp2/${f}`;
    const full = ix.server && ix.dir ? `https://${ix.server}/BookReader/BookReaderImages.php?zip=${encodeURIComponent(ix.dir + '/' + e.stem + '_jp2.zip')}&file=${encodeURIComponent(path_)}&id=${encodeURIComponent(col.id)}&scale=1&rotate=0` : null;
    const half = `https://archive.org/download/${encodeURIComponent(col.id)}/${encPath(e.stem + '_jp2.zip')}/${encodeURIComponent(path_)}&ext=jpg`;
    return { full, half };
  });
}

async function fetchTo(col, ix, e, stage, base, opts) {
  if (!col.digital && e.jp2) {
    const urls = await jp2Pages(col, ix, e); if (!urls.length) throw new Error('no page images listed');
    let ok = 0;
    await M.pool(urls.map((u, i) => ({ u, i })), 4, async ({ u, i }) => {
      if (opts.cancelled && opts.cancelled()) return;
      const dest = path.join(stage, `${base}-manual-${String(i + 1).padStart(2, '0')}.jpg`);
      let got = false;
      if (u.full) { try { got = await M.getFile(u.full, dest, 0, { stall: 20000, deadline: 60000 }); } catch {} }
      if (!got) { try { got = await M.getFile(u.half, dest, 0, { stall: 20000, deadline: 60000 }); } catch {} }
      if (got) ok++;
    });
    if (ok !== urls.length) throw new Error(`only ${ok} of ${urls.length} pages came down`);
    return ok;
  }

  if (!opts.renderPdf) throw new Error('no PDF renderer');
  const pdf = path.join(stage, `${base}.pdf`);
  if (!await M.getFile(`https://archive.org/download/${encodeURIComponent(col.id)}/${e.name.split('/').map(encodeURIComponent).join('/')}`, pdf, 0, { stall: 30000, deadline: 300000 })) throw new Error('PDF download failed');
  if (opts.cancelled && opts.cancelled()) throw new Error('stopped');
  const pages = await opts.renderPdf(pdf); try { fs.unlinkSync(pdf); } catch {}
  const n = await M.writePages(stage, base, pages);
  if (!n) throw new Error('the PDF could not be turned into pages');
  return n;
}

const manualFiles = (dir, base, ls) => { const pre = (base + '-manual').toLowerCase(); return (ls || require('./dircache').fresh).names(dir).filter(f => M.isManualFile(f, pre)); };
function moveFile(a, b) { try { fs.renameSync(a, b); } catch { fs.copyFileSync(a, b); fs.unlinkSync(a); } }

function inspect(dir, base) {
  const files = manualFiles(dir, base).filter(f => !/\.pdf$/i.test(f));
  const w = files.map(f => (spreads.sizeOf(path.join(dir, f)) || [0])[0]);
  const real = w.filter(x => x >= 300).sort((a, b) => a - b);
  return { files, count: real.length, junk: w.length - real.length, width: real.length ? real[real.length >> 1] : 0 };
}

const withDeadline = (p, ms, what, tok) => { let t; return Promise.race([p, new Promise((_, rej) => { t = setTimeout(() => { if (tok) tok.dead = true; rej(new Error(what + ' took too long')); }, ms); })]).finally(() => clearTimeout(t)); };

const stripBrand = t => { let y = t; for (let i = 0; i < 2; i++) y = y.replace(/^(disney'?s?|disney[- ]pixar|pixar|nickelodeon|nick|mtv|cartoon network|dreamworks|marvel)\s+/i, ''); return y; };
async function sharperPdf(def, g, base, collCount, opts, collBytesPerScan) {
  if (!opts.renderPdf || !M.searchGamesDatabase) return null;
  const t = clean(g.title).title, tries = [...new Set([t, stripBrand(t)])];
  let hit = null; for (const x of tries) { try { hit = await M.searchGamesDatabase(def.id, x); } catch {} if (hit) break; }
  if (!hit) return null;
  const stage = fs.mkdtempSync(path.join(require('os').tmpdir(), 'blackstone-manual-gdb-')), pdf = path.join(stage, base + '.pdf');
  let keep = false;
  try {
    if (!await M.getFile(hit.id.slice(4), pdf, 0, { stall: 30000, deadline: 150000 })) return null;
    const bytes = fs.statSync(pdf).size;
    if (opts.cancelled && opts.cancelled()) return null;
    const pages = await opts.renderPdf(pdf, GDB_RENDER); try { fs.unlinkSync(pdf); } catch {}
    const n = await M.writePages(stage, base, pages);

    const per = bytes / Math.max(n, 1), why = !n ? 'no pages' : per < PDF_DETAIL ? 'little detail' : collBytesPerScan && per < collBytesPerScan * GDB_GAIN ? 'not much sharper' : '';
    if (!why && opts.crop) await spreads.splitManual(stage, base, opts.crop, { scan: true, discard: true });
    const cnt = why ? 0 : inspect(stage, base).count;
    if (why || cnt < Math.max(2, collCount * .6)) { log('Manual collections:', path.basename(g.file), 'GamesDatabase copy not better (', why || `${cnt} of ${collCount} pages`, ',', Math.round(per / 1024), 'KB a page)'); return null; }
    keep = true; return { stage, src: hit.id.slice(4), n, bytes };
  } catch (e) { log('Manual collections:', path.basename(g.file), 'GamesDatabase copy failed:', e.message); return null; }
  finally { if (!keep) { try { fs.rmSync(stage, { recursive: true, force: true }); } catch {} } }
}

async function one(def, cfg, g, hit, m, key, opts, changes) {
  const dir = artDirFor(cfg, g.file), base = artBase(g.file), old = inspect(dir, base), seen = m[key] || {};
  const ours = !!(seen.src && old.files.length);
  let stage = fs.mkdtempSync(path.join(require('os').tmpdir(), 'blackstone-manual-'));
  try {
    let n = await fetchTo(hit.col, hit.ix, hit.e, stage, base, opts);
    if (opts.crop && !hit.e.digital) await spreads.splitManual(stage, base, opts.crop, { scan: !hit.col.digital, discard: true });
    if (M.shrinkPages) await M.shrinkPages(stage, base);
    if (opts.cancelled && opts.cancelled()) throw new Error('stopped');
    let altTried = false, neu = inspect(stage, base), src = hit.col.id + '/' + hit.e.name, from = hit.col.id + ' ' + hit.e.name;

    if (!hit.col.digital && neu.width < LOW_RES) {
      const alt = await sharperPdf(def, g, base, neu.count, opts, hit.e.size && n ? hit.e.size / n : 0);
      altTried = true;
      if (opts.cancelled && opts.cancelled()) throw new Error('stopped');
      if (!alt && ours && seen.w >= neu.width) { m[key] = Object.assign({}, seen, { altTried: true, at: Date.now() }); log('Manual collections:', path.basename(g.file), 'no sharper copy than the collection scan (', neu.width, 'px)'); return false; }
      if (alt) {
        try { fs.rmSync(stage, { recursive: true, force: true }); } catch {}
        stage = alt.stage; n = alt.n; neu = inspect(stage, base); src = 'gdb/' + alt.src; from = 'GamesDatabase ' + decodeURIComponent(path.basename(alt.src));
      }
    }
    if (neu.width < MIN_READABLE && !ours && old.count) throw new Error(`the collection copy is too blurry to read (${neu.width}px)`);

    const incomplete = old.junk > 0 || old.count < Math.max(2, neu.count * .6);
    if (old.count && !ours && !incomplete && old.width > neu.width * MUCH_SHARPER && !opts.force) {
      if (opts.cancelled && opts.cancelled()) throw new Error('stopped');
      m[key] = { v: VERSION, at: Date.now(), kept: old.width, offered: neu.width };
      log('Manual collections:', path.basename(g.file), 'kept the current manual (', old.width, 'px,', old.count, 'pages) over', hit.e.name, '(', neu.width, 'px,', neu.count, 'pages)');
      return false;
    }
    const pages = fs.readdirSync(stage).filter(f => /-manual-\d+\.(jpe?g|png)$/i.test(f)).sort((a, b) => a.localeCompare(b, undefined, { numeric: true }));

    if (opts.cancelled && opts.cancelled()) throw new Error('stopped');
    fs.mkdirSync(dir, { recursive: true });

    const olds = manualFiles(dir, base), keep = olds.length ? spreads.backupDir(dir, base) : null, moved = [], placed = [];
    try {
      for (const f of olds) { moveFile(path.join(dir, f), path.join(keep, f)); moved.push(f); }
      pages.forEach((f, i) => { const d = path.join(dir, `${base}-manual-${String(i + 1).padStart(2, '0')}${path.extname(f).toLowerCase()}`); moveFile(path.join(stage, f), d); placed.push(d); });
    } catch (e) {
      for (const d of placed) { try { fs.unlinkSync(d); } catch {} }
      for (const f of moved) { try { moveFile(path.join(keep, f), path.join(dir, f)); } catch {} }
      if (keep) { try { fs.rmdirSync(keep); } catch {} }
      throw new Error('could not put the new manual in place (' + e.message + '), the old one was kept');
    }
    const prevW = ours ? (seen.oldW || 0) : old.width;
    m[key] = { v: VERSION, at: Date.now(), src, altTried, render: src.startsWith('gdb/') ? GDB_RENDER : undefined, w: neu.width, oldW: (ours ? seen.oldW : old.count) ? prevW : 0, pages: pages.length, title: g.title, system: def.name };
    if (!ours || src.startsWith('gdb/')) changes.push({ title: g.title, upgraded: !!old.count });
    log('Manual collections:', path.basename(g.file), src.startsWith('gdb/') ? `swapped a small scan for a sharper one (${old.width}px -> ${neu.width}px)` : ours ? `re-downloaded at full resolution (${old.width}px -> ${neu.width}px)` : !old.count ? 'added' : incomplete ? `replaced an incomplete manual (${old.count} pages${old.junk ? ', ' + old.junk + ' blank' : ''})` : neu.width >= old.width ? `upgraded (${old.width}px -> ${neu.width}px)` : `swapped for the English edition (${old.width}px -> ${neu.width}px)`,
      'from', from, '-', pages.length, 'pages', n !== pages.length ? `(${n} scans, spreads split)` : '');
    return true;
  } finally { try { fs.rmSync(stage, { recursive: true, force: true }); } catch {} }
}

async function run(systems, opts = {}) {
  const m = loadMemo(), t0 = Date.now(); let done = 0; const changes = [], jobs = [], ls = require('./dircache').lister();
  for (const { def, cfg } of systems) {
    const cols = COLLECTIONS[def.id]; if (!cols) continue;
    if (opts.skipSystem && opts.skipSystem(def)) continue;
    await new Promise(r => setImmediate(r));
    let games = []; try { games = (await scanSystemAsync(def, cfg)).filter(g => !g.extra); } catch { continue; }
    const idx = [];
    for (const col of cols) { try { idx.push({ col, ix: await index(col) }); } catch (e) { log('Manual collections:', col.id, 'unavailable', e.message); } }
    if (!idx.length) continue;
    let nG = 0;
    for (const g of games) {
      if (++nG % 8 === 0) await new Promise(r => setImmediate(r));
      const key = def.id + '|' + g.file.toLowerCase(), seen = m[key];
      if (opts.locked && opts.locked(def.id, g.file)) continue;
      if (seen && seen.err && seen.ev === ERR_V && Date.now() - seen.at < 864e5) continue;
      if (seen && seen.err && seen.ev === ERR_V && seen.failV === VERSION && (seen.fails || 0) >= 3) continue;
      if (seen && seen.src && seen.v >= VERSION && !(seen.w && seen.w < LOW_RES && !seen.altTried) && !(seen.src.startsWith('gdb/') && (seen.render || 0) < GDB_RENDER)) continue;
      if (seen && !seen.src && seen.v === VERSION && (seen.err || seen.ix === INDEX_V) && Date.now() - seen.at < (seen.err ? 864e5 : INDEX_DAYS * 864e5)) continue;
      let hit = null; for (const { col, ix } of idx) { const e = pick(ix.entries, g); if (e && !M.isRejected(key, 'coll:' + col.id + '/' + e.name)) { hit = { col, ix, e }; break; } }
      if (!hit) { m[key] = { v: VERSION, at: Date.now(), none: true, ix: INDEX_V }; continue; }
      await ls.prime(artDirFor(cfg, g.file)); const has = manualFiles(artDirFor(cfg, g.file), artBase(g.file), ls).length > 0;
      jobs.push({ def, cfg, g, hit, key, prio: !has ? 0 : seen && seen.src ? 2 : 1 });
    }
  }
  jobs.sort((a, b) => a.prio - b.prio);
  const batch = jobs.slice(0, MAX_GAMES);
  if (batch.length) log('Manual collections:', batch.length, 'to do', jobs.length > batch.length ? `(${jobs.length - batch.length} more next time)` : '');
  await M.pool(batch, PARALLEL_GAMES, async j => {
    if (opts.idle) await opts.idle();
    if (opts.cancelled && opts.cancelled()) return;
    const tok = { dead: false }, o2 = Object.assign({}, opts, { cancelled: () => tok.dead || !!(opts.cancelled && opts.cancelled()) });
    try { if (await withDeadline(one(j.def, j.cfg, j.g, j.hit, m, j.key, o2, changes), j.hit.col.digital ? PDF_DEADLINE : GAME_DEADLINE, 'downloading', tok)) done++; }
    catch (e) { const seen = m[j.key] || {}; m[j.key] = Object.assign({}, seen.src ? seen : {}, { v: seen.src ? seen.v : VERSION, at: Date.now(), err: e.message, ev: ERR_V, fails: (seen.err && seen.failV === VERSION && seen.ev === ERR_V ? seen.fails || 1 : 0) + (e.message === 'stopped' ? 0 : 1), failV: VERSION }); log('Manual collections:', path.basename(j.g.file), j.hit.e.name, 'failed:', e.message); }
    saveMemo();
  });
  saveMemo();
  if (batch.length) log('Manual collections: finished', done, 'of', batch.length, 'in', Math.round((Date.now() - t0) / 1000), 's');
  if (opts.report) opts.report.push(...changes);
  return done;
}

async function fetchFor(def, cfg, g, opts = {}) {
  const cols = COLLECTIONS[def.id]; if (!cols) return null;
  const m = loadMemo(), key = def.id + '|' + g.file.toLowerCase();
  for (const col of cols) {
    let ix; try { ix = await index(col); } catch (e) { log('Manual collections:', col.id, 'unavailable', e.message); continue; }
    const e = matches(ix.entries, g).find(x => { const id = col.id + '/' + x.name; return id !== opts.skipSrc && !M.isRejected(key, 'coll:' + id); });
    if (!e) continue;
    const tok = { dead: false }, o2 = Object.assign({}, opts, { cancelled: () => tok.dead }), changes = [];
    try {
      const ok = await withDeadline(one(def, cfg, g, { col, ix, e }, m, key, o2, changes), col.digital ? PDF_DEADLINE : GAME_DEADLINE, 'downloading', tok);
      saveMemo(); if (ok) return { got: inspect(artDirFor(cfg, g.file), artBase(g.file)).count || 1, from: col.id + ' · ' + path.posix.basename(e.name) };
    } catch (err) { saveMemo(); log('Manual collections:', path.basename(g.file), e.name, 'failed:', err.message); }
  }
  return null;
}

const info = key => loadMemo()[key] || null;
function forget(key) { const m = loadMemo(), seen = m[key]; const src = seen && seen.src || null; if (src) m[key] = { v: VERSION, at: Date.now(), none: true, rejected: true }; else delete m[key]; saveMemo(); return src; }

function recent(limit = 30) {
  const m = loadMemo();
  return Object.values(m).filter(x => x && x.src && x.title).sort((a, b) => b.at - a.at).slice(0, limit)
    .map(x => ({ title: x.title, system: x.system || '', at: x.at, upgraded: !!x.oldW, oldW: x.oldW || 0, w: x.w || 0, pages: x.pages || 0, source: x.src.startsWith('gdb/') ? 'GamesDatabase' : x.src.split('/')[0] }));
}

module.exports = { fetchFor, init, run, recent, forget, pick, matches, info, inspect, manualFiles, moveFile, fetchTo, jp2Pages, clean, index, COLLECTIONS, _entryKeys: entryKeys };
