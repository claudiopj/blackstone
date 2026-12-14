const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const covers = require('./covers');
const pcgames = require('./pcgames');
const pccovers = require('./pccovers');
const paths = require('./paths');
const steamgrid = require('./steamgrid');
const screenscraper = require('./screenscraper');
const steamart = require('./steamart');
const { ART, defaultArtStyle, cleanArtStyle } = require('./config');

const { PARTS, LOOKS, PRESETS, REGIONS } = ART;
const SUFFIX = { front: '', back: '-back', spine: '-spine', disc: '-disc', logo: '-logo' };
const PC_PARTS = ['front', 'back', 'spine', 'disc', 'logo'];
const CACHE_CAP = 300 * 1024 * 1024;
const CACHE_DAYS = 45;
const LIST_MAX = 300;
const LIST_REUSE_MS = 5 * 60e3;
const sha = s => crypto.createHash('sha1').update(String(s)).digest('hex');
const yieldNow = () => new Promise(r => setImmediate(r));

function styleFor(cfg, sysId) { const base = defaultArtStyle(cfg && cfg.ui), s = cfg && cfg.art && cfg.art.styles && cfg.art.styles[sysId]; return s ? cleanArtStyle(s, base) : base; }
const normLook = (l, style) => l === 'region' ? 'region:' + style.region : LOOKS.includes(l) ? l : null;

function lookFor(style, part) {
  if (!style) return 'authentic';
  if (style.preset === 'mix') return normLook(style.parts && style.parts[part], style) || 'authentic';
  if (style.preset === 'sets') return style.setsHd ? 'hd' : 'region:' + (REGIONS.includes(style.region) ? style.region : 'usa');
  return style.preset === 'region' ? 'region:' + (REGIONS.includes(style.region) ? style.region : 'usa') : LOOKS.includes(style.preset) ? style.preset : 'authentic';
}

function gameRegion(game) {
  const r = String((game && game.region) || '');
  return /usa|canada|america/i.test(r) ? 'usa' : /japan/i.test(r) ? 'jpn' : /europe|uk|germany|france|spain|italy|australia|netherlands|sweden|scandinavia/i.test(r) ? 'eur' : '';
}

const prefRegion = (style, game) => (style.regionFirst ? '' : gameRegion(game)) || style.region || 'usa';
function regionForLook(style, look, game) { const m = /^region:(usa|eur|jpn)$/.exec(look || ''); return m ? m[1] : look === 'authentic' ? prefRegion(style, game) : (style.region || 'usa'); }

const lookSig = (style, part, game) => { const l = lookFor(style, part); return (style.preset === 'sets' ? 'set:' : '') + l + (l === 'authentic' ? '|' + prefRegion(style, game) + (style.sharper ? '+' : '') : l === 'special' || l === 'hd' ? '|' + prefRegion(style, game) : ''); };

function est(c) {
  if (c.w && c.h) return Math.max(c.w, c.h);
  if (c.kind === 'hd') return 1400;
  if (c.source === 'launchbox') return c.cut ? 1900 : c.kind === 'scan' ? 1200 : 1000;
  return c.source === 'libretro' ? 500 : c.source === 'gametdb' ? (c.cut ? 1000 : 500) : 600;
}
const regPts = (c, want, hit, miss) => c.region === want ? hit : c.region === 'world' || !c.region ? miss : 0;

const SG_OFF = 100;
const isSg = c => c.source === 'steamgriddb';
function authenticPts(c, pref, sharp) {
  if (isSg(c)) return -SG_OFF + (c.rank ? -Math.min(c.rank, 40) / 10 : 0);
  const ed = c.edition === 'original' ? 30 : c.edition === 'special' ? 12 : c.edition === 'reprint' ? 0 : 20;
  const kind = c.fan ? -15 : c.kind === 'clean' ? 4 : 8;

  return ed + regPts(c, pref, 20, 10) + kind + (c.exact ? 6 : 0) + (sharp ? Math.min(12, est(c) / 150) : c.source === 'libretro' ? 3 : 0) + (c.inUse ? 2 : 0);
}

const hdPts = (c, pref) => est(c) / 40 + regPts(c, pref, 3, 1) + (c.edition === 'original' ? 2 : 0) - (c.fan ? 5 : 0) + (c.inUse ? 1 : 0) + (isSg(c) ? Math.max(0, 2 - (c.rank || 0) * .2) : 0);
const regionPts = (c, R, sharp) => regPts(c, R, 40, 12) + authenticPts(c, R, sharp) / 4;
const specialPts = (c, pref, sharp) => (isSg(c) ? -SG_OFF : 0) + (c.edition === 'special' ? 50 : c.edition === 'original' ? 20 : 0) + regPts(c, pref, 10, 5) + (c.fan ? -15 : c.kind === 'clean' ? 4 : 8) + (sharp ? est(c) / 300 : 0) + (c.inUse ? 2 : 0);
const r1 = x => Math.round(x * 10) / 10;

function scores(c, ctx) {
  const st = ctx.style || defaultArtStyle({}), pref = prefRegion(st, ctx.game), sharp = ctx.sharp != null ? ctx.sharp : !!st.sharper;
  return { authentic: r1(authenticPts(c, pref, sharp)), hd: r1(hdPts(c, pref)), region: r1(regionPts(c, st.region || 'usa', sharp)), special: r1(specialPts(c, pref, sharp)) };
}
function rankScore(c, look, ctx) {
  if (c.source === 'made') return -1000;
  const st = ctx.style || defaultArtStyle({}), pref = prefRegion(st, ctx.game), sharp = ctx.sharp != null ? ctx.sharp : !!st.sharper, m = /^region:(usa|eur|jpn)$/.exec(look || '');
  return m ? regionPts(c, m[1], sharp) : look === 'hd' ? hdPts(c, pref) : look === 'special' ? specialPts(c, pref, sharp) : authenticPts(c, pref, sharp);
}

function rankList(list, look, ctx) { return list.map((c, i) => ({ c, i, s: rankScore(c, look, ctx) })).sort((a, b) => b.s - a.s || a.i - b.i).map(x => x.c); }

let env = null, candDir = null, log = () => {};
const lists = new Map();
const gamesMemo = new Map();
const jobs = new Map();
const gameChain = new Map();

const stale = new Map();
let REFRESH_MS = 10000;
let jobN = 0, addedBytes = 0, pruning = null, thumbGen = 0;

function init(e) {
  env = e; log = e.log || log; candDir = path.join(e.dataDir, 'art-cand'); provFile = path.join(e.dataDir, 'art-provenance.json'); prov = null;
  try { fs.mkdirSync(candDir, { recursive: true }); } catch {}
  covers.setOnPlaced(recordPlaced);
  const t = setTimeout(() => pruneCache().catch(() => {}), e.pruneDelay != null ? e.pruneDelay : 20000); if (t.unref) t.unref();

  const m = setTimeout(() => { if (!provGet().at) migrate().catch(x => log('Art provenance: first look failed', x.message)); }, e.migrateDelay != null ? e.migrateDelay : 15000); if (m.unref) m.unref();
}
const cacheDir = () => candDir;
const lockKey = (sysId, file) => sysId === 'pc' ? 'pc|' + String(file || '').toLowerCase() : sysId + '|' + path.resolve(String(file)).toLowerCase();
const cfg = () => env.getCfg();

function locksOf(sysId, file) { const a = cfg().art; return (a && a.locks && a.locks[lockKey(sysId, file)]) || {}; }
const FROZEN = { look: 'exact', key: 'frozen' };

function effLocks(e) { if (!e || !e.all) return e || {}; const o = {}; for (const p of PARTS) o[p] = e[p] || FROZEN; return o; }

const lockedFor = (sysId, file) => effLocks(locksOf(sysId, file));
function setLock(sysId, file, part, val) {
  const a = cfg().art || { styles: {}, locks: {} }, k = lockKey(sysId, file), locks = { ...(a.locks || {}) }, e = { ...(locks[k] || {}) };
  if (val) e[part] = { ...val, at: Date.now() }; else delete e[part];
  if (Object.keys(e).length) locks[k] = e; else delete locks[k];
  env.setArt({ ...a, locks });
}

function editLocks(fn) { const a = cfg().art || { styles: {}, locks: {} }, locks = { ...(a.locks || {}) }; const r = fn(locks); for (const k of Object.keys(locks)) if (!locks[k] || !Object.keys(locks[k]).length) delete locks[k]; env.setArt({ ...a, locks }); return r; }

const PROV_V = 1; let prov = null, provFile = null, provT = null, migrating = null, provPruned = 0;
const pk = f => path.resolve(String(f)).toLowerCase();
function provGet() {
  if (prov) return prov;
  try { const j = JSON.parse(fs.readFileSync(provFile, 'utf8')); if (j && j.v === PROV_V && j.files && typeof j.files === 'object' && j.base && typeof j.base === 'object') prov = { v: PROV_V, at: +j.at || 0, files: j.files, base: j.base }; } catch {}
  return prov || (prov = { v: PROV_V, at: 0, files: {}, base: {} });
}
function provSave(now) {
  clearTimeout(provT); const go = () => { provT = null; if (!prov || !provFile) return; const p = prov, n = Object.keys(p.files).length + Object.keys(p.base).length;
    if (n > 80000 && Date.now() - provPruned > 6 * 3600e3) { provPruned = Date.now(); for (const m of [p.files, p.base]) for (const k of Object.keys(m)) if (!paths.isFile(k)) delete m[k]; }
    const tmp = provFile + '.tmp'; fs.promises.writeFile(tmp, JSON.stringify(p)).then(() => fs.promises.rename(tmp, provFile)).catch(e => log('Art provenance: could not save', e.message)); };
  if (now) go(); else { provT = setTimeout(go, 1500); if (provT.unref) provT.unref(); }
}
const statOf = f => { try { const st = fs.statSync(f); return st.isFile() ? [st.size, Math.round(st.mtimeMs)] : null; } catch { return null; } };
const sameStat = (r, st) => !!r && !!st && r[0] === st[0] && Math.abs(r[1] - st[1]) <= 2000;
function record(file, origin) { const st = statOf(file); if (!st) return; const p = provGet(), k = pk(file); p.files[k] = [origin, st[0], st[1]]; delete p.base[k]; provSave(); }

let maker = {}; function setMaker(m) { maker = m || {}; }

function recordPlaced(dest, origin) { record(dest, ['auto', 'studio', 'own', 'restored', 'adopted', 'copied', 'poster'].includes(origin) ? origin : 'auto'); if (env && env.placed) { try { env.placed(dest); } catch {} } }

function isPoster(file) { const st = statOf(file); if (!st) return false; const r = provGet().files[pk(file)]; return !!r && r[0] === 'poster' && sameStat([r[1], r[2]], st); }

function originOf(file) {
  const st = statOf(file); if (!st) return null; const p = provGet(), k = pk(file), r = p.files[k];
  if (r && sameStat([r[1], r[2]], st)) return r[0] === 'own' ? 'own' : 'blackstone';
  return p.base[k] && sameStat(p.base[k], st) ? 'legacy' : 'hand';
}

const mayReplace = (file, explicit) => { const o = originOf(file); return o === 'blackstone' || (!!explicit && o === 'legacy'); };

function copied(src, dest) { const o = originOf(src); if (o === 'blackstone' || o === 'own') record(dest, o === 'own' ? 'own' : 'copied'); }

function adopt(files) { let n = 0; for (const f of files) { if (!f || !statOf(f)) continue; const o = originOf(f); if (o === 'blackstone') continue; record(f, o === 'own' ? 'own' : 'adopted'); n++; } return n; }

function migrate() {
  if (migrating) return migrating;
  migrating = (async () => {
    const p = provGet(); if (p.at) return p;
    const bySize = new Map(); let names = []; try { names = await fs.promises.readdir(candDir); } catch {}
    for (const n of names) { if (n.startsWith('.')) continue; const f = path.join(candDir, n), st = statOf(f); if (st) { if (!bySize.has(st[0])) bySize.set(st[0], []); bySize.get(st[0]).push(f); } }
    let legacy = 0, mine = 0;
    for (const { def } of env.consoles()) {
      let list = []; try { list = (await gamesFor(def.id, true)).list; } catch { continue; }
      for (let i = 0; i < list.length; i++) { if (i % 40 === 0) await yieldNow(); const g = list[i];
        for (const part of PARTS) { const f = g.art && g.art[part], k = f && pk(f); if (!f || p.files[k]) continue; const st = statOf(f); if (!st) continue;
          const twins = bySize.get(st[0]); let same = false;
          if (twins) { try { const b = await fs.promises.readFile(f); for (const t of twins) { try { if (b.equals(await fs.promises.readFile(t))) { same = true; break; } } catch {} } } catch {} }
          if (same) { p.files[k] = ['studio', st[0], st[1]]; mine++; } else { p.base[k] = st; legacy++; } } }
    }
    p.at = Date.now(); provSave(true); log('Art provenance: first look,', legacy, 'pictures from before (kept if a shelf style would replace them),', mine, 'from the 1.67 Art Studio');
    return p;
  })().finally(() => { migrating = null; });
  return migrating;
}

async function ready(ms = 20000) { if (provGet().at) return true; let t; const late = new Promise(r => { t = setTimeout(r, ms); }); await Promise.race([migrate().catch(() => {}), late]); clearTimeout(t); return !!provGet().at; }

function needObj(a) { if (!a || typeof a !== 'object' || Array.isArray(a)) throw new Error('Bad request.'); return a; }
function sysArg(a) {
  const id = String(needObj(a).systemId || ''), item = env.consoles().find(x => x.def.id === id);
  if (!item) throw new Error('Unknown system.'); return item;
}
function partArg(p) { if (PARTS.includes(p) || p === 'logo') return p; throw new Error('Unknown part.'); }

async function pcGameArg(pid) {
  const id = String(pid || '').slice(0, 2048); if (!id) throw new Error('Bad game.');
  let g = pcgames.byId(id);
  if (!g) { const m = /^steam-(\d{1,10})$/.exec(id); if (m) g = { id, appid: m[1], title: String((steamart.gameInfo(m[1]) || {}).name || '') }; }
  if (!g) throw new Error("That game isn't on this shelf.");
  const art = {};
  for (const p of PC_PARTS) { const f = pccovers.cover(id, p); if (f) art[p] = f; }
  return { sysId: 'pc', pcId: id, game: { ...g, file: id, art }, dir: null, base: '', key: 'pc|' + id.toLowerCase() };
}
async function gameArg(a) {
  if (a && ((typeof a.pcId === 'string' && a.pcId) || a.systemId === 'pc' || a.systemId === 'custom')) return pcGameArg(a.pcId || a.file);
  if (a && typeof a.file === 'string' && a.file) { const g = pcgames.byId(String(a.file)); if (g) return pcGameArg(a.file); }
  const { def, sc } = sysArg(a); if (typeof a.file !== 'string' || !a.file || a.file.length > 4096) throw new Error('Bad game.');
  const file = env.gameFile(def.id, a.file).file;
  const want = path.resolve(file).toLowerCase();
  let g = (await gamesFor(def.id)).byFile.get(want);
  if (!g) g = (await gamesFor(def.id, true)).byFile.get(want);
  if (!g) throw new Error('That game is not on this shelf.');
  return { sysId: def.id, def, sc, game: g, dir: paths.artDirFor(sc, g.file), base: paths.artBase(g.file), key: lockKey(def.id, g.file) };
}
async function gamesFor(sysId, fresh) {
  const m = gamesMemo.get(sysId); if (m && !fresh && Date.now() - m.at < 60000) return m;
  const item = env.consoles().find(x => x.def.id === sysId); if (!item) throw new Error('Unknown system.');
  await yieldNow(); const list = (await env.scan(item.def, item.sc, !!fresh)).filter(g => g.kind !== 'app');
  const byFile = new Map(list.map(g => [path.resolve(g.file).toLowerCase(), g]));
  const r = { at: Date.now(), list, byFile }; gamesMemo.set(sysId, r); return r;
}

function findPart(sc, game, part) {
  const names = [...new Set([paths.artBase(game.file), game.title])];
  for (const d of paths.artDirsFor(sc)) for (const n of names) for (const e of covers.ART_EXT) { const f = path.join(d, `${n}${SUFFIX[part]}.${e}`); if (paths.isFile(f)) return f; }
  return null;
}
const artView = game => Object.fromEntries(PC_PARTS.map(p => [p, game && game.art && game.art[p] ? env.fileUrl(game.art[p]) : null]));

const cachePath = c => path.join(candDir, sha(c.url + '|' + (c.cut || '')).slice(0, 24) + c.ext);
function fileInfo(f) { try { const st = fs.statSync(f); if (!st.isFile()) return null; const z = covers.sizeOf(f); return { bytes: st.size, w: z ? z[0] : null, h: z ? z[1] : null }; } catch { return null; } }
const touch = f => { const now = new Date(); fs.promises.utimes(f, now, now).catch(() => {}); };

const SLOTS = 3, SLOTS_MAX = 8; const slotQ = [], slotRun = new Set();
const cancelledErr = () => Object.assign(new Error('cancelled'), { cancelled: true });
const isStale = w => !!w && w.gen != null && w.gen !== thumbGen;
function wantOf(o) { return { pri: (o && o.pri) || 0, gen: o && o.gen != null ? o.gen : null, dead: false }; }

function joinWant(w, o) { w.pri = Math.max(w.pri, (o && o.pri) || 0); if (!o || o.gen == null) w.gen = null; else if (w.gen != null) w.gen = Math.max(w.gen, o.gen); }
function slotPump() {
  for (;;) {
    if (!slotQ.length || slotRun.size >= SLOTS_MAX) return;
    let k = 0; for (let i = 1; i < slotQ.length; i++) if (slotQ[i].w.pri > slotQ[k].w.pri) k = i;

    let live = 0; for (const w of slotRun) if (!isStale(w)) live++; if (live >= SLOTS && slotQ[k].w.pri < 2) return;
    const q = slotQ.splice(k, 1)[0]; slotRun.add(q.w); q.r();
  }
}
async function slot(fn, w = null) {
  w = w || wantOf(null);
  await new Promise(r => { slotQ.push({ r, w }); slotPump(); });
  try { if (isStale(w)) { w.dead = true; throw cancelledErr(); } return await fn(); }
  finally { slotRun.delete(w); slotPump(); }
}

const MISS_DAYS = 7; let miss = null, missT = null;
function missMap() { if (miss) return miss; miss = new Map(); try { const j = JSON.parse(fs.readFileSync(path.join(env.dataDir, 'art-missing.json'), 'utf8')); const old = Date.now() - MISS_DAYS * 864e5; for (const [u, t] of Object.entries(j || {})) if (+t > old) miss.set(u, +t); } catch {} return miss; }
const isMissing = url => { const t = missMap().get(url); return !!t && Date.now() - t < MISS_DAYS * 864e5; };
function markMissing(url) { const m = missMap(); m.set(url, Date.now()); while (m.size > 20000) m.delete(m.keys().next().value);
  clearTimeout(missT); missT = setTimeout(() => { const f = path.join(env.dataDir, 'art-missing.json'); fs.promises.writeFile(f + '.tmp', JSON.stringify(Object.fromEntries(m))).then(() => fs.promises.rename(f + '.tmp', f)).catch(() => {}); }, 2000); if (missT.unref) missT.unref(); }

async function dl(url, dest, w = null) {
  const r = screenscraper.isMedia(url) ? await screenscraper.download(url, dest, { stale: () => isStale(w) }) : await covers.downloadEx(url, dest);
  if (r === 'cancelled') { if (w) w.dead = true; throw cancelledErr(); }
  if (r === 'missing') markMissing(url); return r === 'ok';
}

function runDl(url, work, w) {
  if (!screenscraper.isMedia(url)) return slot(work, w);
  if (isStale(w)) { w.dead = true; return Promise.reject(cancelledErr()); }
  return work();
}

function track(key, run, w) { const e = { run, w }; inflight.set(key, e); run.finally(() => { if (inflight.get(key) === e) inflight.delete(key); }).catch(() => {}); return run; }
function joined(key, o) { const e = inflight.get(key); if (!e || e.w.dead) return null; joinWant(e.w, o); return e.run; }

async function fetchCand(c, sysId, keep = true, o = null) {
  if (c.file) return paths.isFile(c.file) ? c.file : null;
  const cached = cachePath(c); if (paths.isFile(cached)) { touch(cached); return cached; }
  const have = keep ? joined(cached, o) : null; if (have) return have;
  const dest = keep ? cached : path.join(candDir, `.tmp-${process.pid}-${crypto.randomUUID()}${c.ext}`), w = wantOf(o);
  const run = fetchCand0(c, sysId, keep, dest, w); if (!keep) return run;
  return track(cached, run, w);
}
const inflight = new Map();
function fetchCand0(c, sysId, keep, dest, w) {
  const work = async () => {
    if (c.made) { const buf = c.madeKind ? (maker[c.madeKind] ? await maker[c.madeKind](sysId, c.madeTitle, c.made) : null) : await covers.makeCart(c.made, sysId); if (!buf) return null; await fs.promises.writeFile(dest + '.part', buf); await fs.promises.rename(dest + '.part', dest); }
    else if (!c.cut) { if (!await dl(c.url, dest, w)) return null; }
    else {
      const raw = path.join(candDir, `.raw-${process.pid}-${crypto.randomUUID()}${c.src || '.jpg'}`);
      try { if (!await dl(c.url, raw, w)) return null; const buf = c.cut === 'back' ? await covers.cutBack(raw, sysId) : await covers.cutSpine(raw, sysId); if (!buf) return null;
        await fs.promises.writeFile(dest + '.part', buf); await fs.promises.rename(dest + '.part', dest); }
      finally { fs.promises.unlink(raw).catch(() => {}); fs.promises.unlink(dest + '.part').catch(() => {}); }
    }
    const inf = fileInfo(dest);
    if (!inf || (!inf.w && c.ext !== '.webp')) { fs.promises.unlink(dest).catch(() => {}); return null; }
    if (keep) { addedBytes += inf.bytes; if (addedBytes > 32 * 1024 * 1024) { addedBytes = 0; pruneCache().catch(() => {}); } }
    return dest;
  };
  return c.made ? slot(work, w) : runDl(c.url, work, w);
}

function pruneCache(cap = CACHE_CAP) {
  if (pruning) return pruning;
  pruning = (async () => {
    let names = []; try { names = await fs.promises.readdir(candDir); } catch { return 0; }
    const list = [], old = Date.now() - CACHE_DAYS * 864e5; let gone = 0;
    for (const n of names) { const f = path.join(candDir, n); let st; try { st = await fs.promises.stat(f); } catch { continue; } if (!st.isFile()) continue;
      if (/^\.(tmp|raw)-|\.part$/.test(n)) { if (Date.now() - st.mtimeMs > 3600e3) { await fs.promises.unlink(f).catch(() => {}); gone++; } continue; }
      list.push({ f, t: st.mtimeMs, s: st.size }); }
    list.sort((a, b) => b.t - a.t); let total = 0;
    for (const x of list) { total += x.s; if (x.t < old || total > cap) { try { await fs.promises.unlink(x.f); gone++; } catch {} } }
    if (gone) log('Art Studio: cleared', gone, 'cached pictures');
    return gone;
  })().finally(() => { pruning = null; });
  return pruning;
}

const sameImage = (a, b) => { const x = typeof a === 'string' ? fileInfo(a) : a, y = typeof b === 'string' ? fileInfo(b) : b; return !!x && !!y && x.bytes === y.bytes && x.w === y.w && x.h === y.h; };
const dateWord = st => { const m = /^(\d{4})-(\d\d)-(\d\d)/.exec(st); if (!m) return ''; return new Date(+m[1], +m[2] - 1, +m[3]).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' }); };
function localCand(file, source, extra) {
  if (source === 'inUse') { const c = localCand(file, 'current', extra); c.inUse = true; return c; }
  const inf = fileInfo(file) || {};
  return { key: (source === 'current' ? 'c' : 'e') + sha(path.resolve(file).toLowerCase()).slice(0, 15), source, file, ext: path.extname(file).toLowerCase(), region: '', edition: 'original', kind: 'scan', w: inf.w || null, h: inf.h || null, bytes: inf.bytes || 0, inUse: source === 'current', ...extra };
}

async function pcCands(g, part) {
  const out = [];
  let r = null;
  try { r = await pccovers.options({ id: g.pcId, title: g.game.title || '' }, part); } catch (e) { log('Art Studio: PC options', e.message); return out; }
  for (const x of (r && r.list) || []) {
    if (!x || !x.key || x.key === 'current' || !x.dl || (!x.dl.url && !x.dl.file)) continue;
    const isFile = !!x.dl.file;
    out.push({ key: 'p' + sha(g.pcId + '|' + part + '|' + x.key).slice(0, 15), url: x.dl.url || null, file: x.dl.file || null, ext: isFile ? (x.dl.file.match(/\.(png|jpe?g|webp)$/i) || ['.jpg'])[0].toLowerCase().replace('jpeg', 'jpg') : (/\.(png|webp)(?:$|\?)/i.test(x.dl.url || '') ? RegExp.$1.toLowerCase() : '.jpg'), source: x.source, type: part === 'logo' ? 'logo' : 'scan', region: x.sub && /^[A-Za-z ]{2,20}$/.test(x.sub) ? x.sub.toLowerCase() : '', edition: 'original', label: x.label || '', pcKey: x.key });
  }
  return out;
}
async function listFor(g, part, opts = {}) {
  const lk = g.key + '|' + part, have = lists.get(lk);
  if (have && !opts.fresh) { lists.delete(lk); lists.set(lk, have); return have; }
  const style = styleFor(cfg(), g.sysId);

  const t0 = Date.now(), ms = {}, NAMES = ['lists', 'steamgriddb', 'screenscraper'], got = [null, null, null], errs = [];
  const P = [covers.candidates(g.sysId, g.game, part, { region: style.region, lrWait: opts.lrWait }), sgCands(g, part, opts), g.pcId ? pcCands(g, part) : ssCands(g, part, opts)]
    .map((p, i) => Promise.resolve(p).then(v => { got[i] = v || []; ms[NAMES[i]] = Date.now() - t0; return v; }, e => { errs[i] = e; ms[NAMES[i]] = Date.now() - t0; throw e; }));
  P.forEach(p => p.catch(() => {}));
  if (opts.firstWait) { let t; await Promise.race([Promise.allSettled(P), new Promise(r => { t = setTimeout(r, opts.firstWait); })]); clearTimeout(t); }
  else await Promise.all(P);
  const err = errs.find(Boolean); if (err) throw err;
  const list = [];
  const cur = g.game.art && g.game.art[part];
  if (cur && paths.isFile(cur)) list.push(localCand(cur, g.pcId ? 'inUse' : 'current', { label: 'Current' }));
  for (const v of got) for (const c of v || []) { const x = remoteCand(c); if (x) list.push(x); }

  const front = g.game.art && g.game.art.front;
  if (part === 'disc' && covers.CART_SYS.has(g.sysId) && front && paths.isFile(front)) {
    let st = null; try { st = fs.statSync(front); } catch {}
    if (st) { const c = { url: 'made:cart:' + sha(path.resolve(front).toLowerCase() + '|' + st.size + '|' + Math.round(st.mtimeMs)).slice(0, 24), made: front, ext: '.png', source: 'made', type: 'cart', region: '', edition: 'original', kind: 'clean', label: 'Cartridge made from the cover' };
      const inf = fileInfo(cachePath(c)); list.push({ ...c, key: 'r' + sha(c.url).slice(0, 15), w: inf ? inf.w : null, h: inf ? inf.h : null, bytes: inf ? inf.bytes : 0, cached: !!inf, inUse: false }); }
  }

  if ((part === 'back' || part === 'spine') && maker[part] && front && paths.isFile(front)) {
    let st = null; try { st = fs.statSync(front); } catch {}
    if (st) { const title = String(g.game.title || ''), c = { url: `made:${part}:` + sha(path.resolve(front).toLowerCase() + '|' + st.size + '|' + Math.round(st.mtimeMs) + '|' + title).slice(0, 24), made: front, madeKind: part, madeTitle: title, ext: '.jpg', source: 'made', type: part, region: '', edition: 'original', kind: 'clean', label: part === 'back' ? 'Back made by Blackstone' : 'Spine made by Blackstone' };
      const inf = fileInfo(cachePath(c)); list.push({ ...c, key: 'r' + sha(c.url).slice(0, 15), w: inf ? inf.w : null, h: inf ? inf.h : null, bytes: inf ? inf.bytes : 0, cached: !!inf, inUse: false }); }
  }
  const dirs = [...new Set([g.dir, cur ? path.dirname(cur) : null].filter(Boolean))];
  for (const d of dirs) for (const r of covers.replacedFor(d, g.base, SUFFIX[part]).slice(0, 12)) list.push(localCand(r.file, 'earlier', { inUse: false, label: 'Earlier' + (dateWord(r.stamp) ? ' · ' + dateWord(r.stamp) : '') }));
  dedupe(list);
  const entry = { list, byKey: new Map(list.map(c => [c.key, c])), g, at: Date.now(), pending: 0, full: !!opts.firstWait };
  lists.set(lk, entry); while (lists.size > LIST_MAX) lists.delete(lists.keys().next().value);
  const timing = () => { if (opts.firstWait) log('Art Studio: sources for', part, Object.entries(ms).map(([k, v]) => k + ' ' + v + ' ms').join(', ')); };
  const late = P.filter((p, i) => got[i] === null && !errs[i]);
  if (!late.length) timing();
  else { entry.pending = late.length;
    for (const p of late) p.then(v => addLate(entry, part, v), e => log('Art Studio: a source failed', e && e.message)).finally(() => {
      if (--entry.pending) return; timing(); env.send('art:cand', { systemId: g.sysId, file: g.game.file, part, listDone: true }); }); }
  return entry;
}

function remoteCand(c) {
  if (isMissing(c.url)) return null;
  const k = 'r' + sha(c.url + '|' + (c.cut || '')).slice(0, 15), inf = fileInfo(cachePath(c)); if (inf) touch(cachePath(c));
  return { ...c, key: k, w: inf ? inf.w : c.w || null, h: inf ? inf.h : c.h || null, bytes: inf ? inf.bytes : 0, cached: !!inf, inUse: false };
}

function addLate(entry, part, items) {
  const g = entry.g, add = [];
  for (const c of items || []) { const x = remoteCand(c); if (!x || entry.byKey.has(x.key)) continue; entry.list.push(x); entry.byKey.set(x.key, x); add.push(x); }
  if (!add.length) return;
  dedupe(entry.list);
  for (const x of add) if (!x.dup && !(x.guess && !x.cached)) env.send('art:cand', { systemId: g.sysId, file: g.game.file, part, key: x.key, late: true, cand: pub(x, g) });
  if (entry.gen != null) warm(entry, part, add);
}

async function sgCands(g, part, opts) {
  if ((part !== 'front' && part !== 'logo') || opts.sgdb === false || !steamgrid.enabled()) return [];
  const match = (list, game, exact) => covers.matchTitle(list.map(x => ({ ...x, n: covers.norm(x.name) })), game.title, undefined, !!exact);
  let t; const late = new Promise(r => { t = setTimeout(() => r([]), opts.sgWait || 3500); });
  const game = { ...g.game, names: covers.lookupNames(g.game && g.game.title) };
  const got = await Promise.race([part === 'logo' ? steamgrid.logos(game, match) : steamgrid.posters(game, match), late]); clearTimeout(t);
  if (part === 'logo') return got.map(l => ({ url: l.url, thumbUrl: l.url, ext: l.ext || '.png', source: 'steamgriddb', type: 'logo', region: '', edition: 'original', kind: 'clean', w: l.w || null, h: l.h || null, label: 'SteamGridDB · Logo' }));
  return got.map(p => {
    const hd = Math.max(p.w, p.h) >= covers.HD_MIN.front;
    return { url: p.url, thumbUrl: p.thumbUrl, ext: p.ext, source: 'steamgriddb', type: 'grid', region: '', edition: 'original', kind: hd ? 'hd' : 'clean', w: p.w, h: p.h, rank: p.rank, apiSize: true,
      label: ['SteamGridDB', p.styleName, p.author ? 'by ' + p.author : ''].filter(Boolean).join(' · ') };
  });
}

async function ssCands(g, part, opts) {
  if (opts.ss === false || !screenscraper.configured()) return [];
  const match = (list, game) => covers.matchName(list.map(x => ({ ...x, n: covers.norm(x.name) })), game.title);
  let t; const late = new Promise(r => { t = setTimeout(() => r([]), opts.ssWait || 4000); });
  const got = await Promise.race([screenscraper.candidates(g.sysId, g.game, part, { cacheOnly: !!opts.ssCacheOnly, match, discId: covers.discId, canCut: covers.canCut ? covers.canCut() : true }), late]); clearTimeout(t);
  return got;
}

function dedupe(list) {
  const cur = list.find(c => c.source === 'current');
  for (let i = 0; i < list.length; i++) { const c = list[i]; if (c.dup || !c.bytes) continue;
    for (let j = i + 1; j < list.length; j++) { const d = list[j]; if (d.dup || !d.bytes || !sameImage(c, d)) continue;
      if (c === cur) { d.inUse = true; c.dup = d.key; break; } else d.dup = c.key; } }
  return list;
}

const thumbPath = c => c.thumbUrl ? cachePath({ url: c.thumbUrl, ext: /\.png(\?|$)/i.test(c.thumbUrl) ? '.png' : /\.webp(\?|$)/i.test(c.thumbUrl) ? '.webp' : '.jpg' }) : null;
function thumbOf(c) { let f = c.file || (c.cached || c.w || c.bytes ? cachePath(c) : null); if ((!f || !paths.isFile(f)) && c.thumbUrl) f = thumbPath(c); if (!f || !paths.isFile(f)) return null; const u = env.fileUrl(f); return u + (u.includes('?') ? '&' : '?') + 't=360'; }

async function fetchThumb(c, o = null) {
  const dest = thumbPath(c); if (paths.isFile(dest)) { touch(dest); return dest; }
  const have = joined(dest, o); if (have) return have;
  const w = wantOf(o);
  return track(dest, runDl(c.thumbUrl, async () => { if (!await dl(c.thumbUrl, dest, w)) return null; const inf = fileInfo(dest); if (!inf || (!inf.w && !dest.endsWith('.webp'))) { fs.promises.unlink(dest).catch(() => {}); return null; } if (inf) addedBytes += inf.bytes; return dest; }, w), w);
}
function pub(c, g) {
  const ctx = { style: styleFor(cfg(), g.sysId), game: g.game };
  return { key: c.key, source: c.source, region: c.region || '', edition: c.edition || 'original', kind: c.kind || 'scan', label: c.label || '', w: c.w || null, h: c.h || null, thumb: thumbOf(c), inUse: !!c.inUse, score: scores(c, ctx) };
}

const ssLane = c => screenscraper.isMedia(c.thumbUrl || c.url);

const logOnce = (what, e) => { if (!e || e.cancelled || e.logged) return; try { e.logged = true; } catch {} log(what, e.message); };
function warm(entry, part, only) {
  const gen = only ? entry.gen : (entry.gen = ++thumbGen), g = entry.g;
  if (!only) slotPump();
  for (const c of only || entry.list) if (c.cached && !c.file && !paths.isFile(cachePath(c)) && !(c.thumbUrl && paths.isFile(thumbPath(c)))) c.cached = false;
  const style = styleFor(cfg(), g.sysId), lk = locksOf(g.sysId, g.game.file)[part], look = lk && lk.look && lk.look !== 'exact' ? lk.look : lookFor(style, part);
  const todo = rankList((only || entry.list).filter(c => !c.file && !c.cached && !c.failed && !c.thumbFailed && !(c.thumbUrl && paths.isFile(thumbPath(c)))), look, { style, game: g.game });
  const send = (c, extra) => env.send('art:cand', { systemId: g.sysId, file: g.game.file, part, key: c.key, thumb: thumbOf(c), w: c.w || null, h: c.h || null, inUse: !!c.inUse, score: scores(c, { style: styleFor(cfg(), g.sysId), game: g.game }), ...extra });
  const want = { pri: 1, gen };
  const one = async c => {

    const stop = () => send(c, { failed: true, cancelled: true });
    if (gen !== thumbGen) { stop(); return; } let f = null;
    if (c.thumbUrl) {
      try { f = await fetchThumb(c, want); } catch (e) { if (e && e.cancelled) { stop(); return; } logOnce('Art Studio: candidate', e); }
      if (!f) { c.thumbFailed = true; send(c, { failed: true }); } else send(c, {}); return; }
    try { f = await fetchCand(c, g.sysId, true, want); } catch (e) { if (e && e.cancelled) { stop(); return; } logOnce('Art Studio: candidate', e); }
    if (!f) { c.failed = true; send(c, { failed: true }); return; }
    const inf = fileInfo(f) || {}; Object.assign(c, { w: inf.w || null, h: inf.h || null, bytes: inf.bytes || 0, cached: true });
    const before = entry.list.filter(x => x.dup).map(x => x.key); dedupe(entry.list);
    for (const x of entry.list) if (x !== c && x.dup && !before.includes(x.key)) send(x, { dup: x.dup });
    send(c, c.dup ? { dup: c.dup } : c.guess ? { cand: pub(c, g) } : {});
  };
  return Promise.all([covers.pool(todo.filter(c => !ssLane(c)), 3, one), covers.pool(todo.filter(ssLane), 2, one)]).catch(e => log('Art Studio: thumbnails', e.message));
}

function withGame(k, fn) { const prev = gameChain.get(k) || Promise.resolve(); const run = prev.catch(() => {}).then(fn); const tail = run.catch(() => {}); gameChain.set(k, tail); tail.then(() => { if (gameChain.get(k) === tail) gameChain.delete(k); }); return run; }
const incoming = (g, part, ext) => path.join(g.dir, `${g.base}${SUFFIX[part]}.incoming-${crypto.randomUUID().slice(0, 8)}${ext}`);

async function placed(g, part, dest) { env.placed(dest); g.game.art = { ...(g.game.art || {}), [part]: findPart(g.sc, g.game, part) || dest }; lists.delete(g.key + '|' + part); lastSet.delete(g.key); }

async function restore(g, part, file) {
  const ext = path.extname(file).toLowerCase(); await fs.promises.mkdir(g.dir, { recursive: true });
  const inc = incoming(g, part, ext);
  try { await fs.promises.rename(file, inc); } catch (e) { if (e.code === 'ENOENT') throw new Error('That earlier picture is no longer there.'); throw e; }
  let r; try { r = await covers.placeArt(g.dir, g.base, SUFFIX[part], inc, ext, 'restored'); } catch (e) { await fs.promises.rename(inc, file).catch(() => {}); throw e; }
  await placed(g, part, r.dest); return true;
}

async function apply(g, part, c, keep = true, src = null) {
  if (c.source === 'current') return false;
  if (g.pcId) {
    if (c.pcKey) {
      await pccovers.use(g.pcId, c.pcKey, part);
    } else {
      if (!src) src = await fetchCand(c, g.sysId, true, { pri: 2 });
      if (!src) throw new Error("That picture couldn't be downloaded.");
      const buf = await fs.promises.readFile(src);
      let ext = (path.extname(src) || '.jpg').toLowerCase().replace('jpeg', 'jpg');
      if (!['.jpg', '.png', '.webp'].includes(ext)) ext = '.jpg';
      await pccovers.save(g.pcId, buf, ext, part);
    }
    g.game.art = { ...(g.game.art || {}), [part]: pccovers.cover(g.pcId, part) };
    if (env.pcArt) env.pcArt(g.pcId, part); else if (env.placed && g.game.art[part]) env.placed(g.game.art[part]);
    lists.delete(g.key + '|' + part); lastSet.delete(g.key);
    return true;
  }
  if (c.source === 'earlier') return restore(g, part, c.file);
  if (!src) src = await fetchCand(c, g.sysId, keep, keep ? { pri: 2 } : null); if (!src) throw new Error("That picture couldn't be downloaded.");
  const temp = path.basename(src).startsWith('.tmp-');
  try {
    const cur = g.game.art && g.game.art[part];
    if (cur && paths.isFile(cur) && sameImage(cur, src)) return false;
    await fs.promises.mkdir(g.dir, { recursive: true });
    const inc = incoming(g, part, c.ext); await fs.promises.copyFile(src, inc);
    let r; try { r = await covers.placeArt(g.dir, g.base, SUFFIX[part], inc, c.ext, 'studio'); } catch (e) { await fs.promises.unlink(inc).catch(() => {}); throw e; }
    await placed(g, part, r.dest); log('Art Studio:', g.sysId, path.basename(g.game.file), part, '<-', c.source, c.label || ''); return true;
  } finally { if (temp) fs.promises.unlink(src).catch(() => {}); }
}

async function pickBest(g, part, look, opts = {}) {
  const entry = await listFor(g, part, { fresh: opts.fresh, lrWait: opts.lrWait, sgdb: look === 'hd', sgWait: opts.job ? 15000 : 6000, ssCacheOnly: !!opts.job, ssWait: opts.job ? 2000 : 6000 }), style = styleFor(cfg(), g.sysId);
  const ctx = { style, game: g.game, sharp: look === 'hd' || (!!style.sharper && look === 'authentic') };

  let order = rankList(entry.list.filter(c => c.source !== 'earlier' && !c.failed && !(c.dup && c.source === 'current') && (look === 'hd' || c.source !== 'steamgriddb')), look, ctx);
  const stop = () => !!(opts.job && opts.job.c), want = opts.job ? null : { pri: 2 };
  if (look === 'hd') {
    for (const c of order.filter(c => !c.file && !c.cached && !c.apiSize).slice(0, 4)) { if (stop()) return null; try { const f = await fetchCand(c, g.sysId, true, want); if (f) Object.assign(c, fileInfo(f) || {}, { cached: true }); else c.failed = true; } catch (e) { if (opts.onNetErr) opts.onNetErr(e); } }
    order = rankList(order.filter(c => !c.failed), look, ctx);
  }
  for (const c of order) {
    if (stop()) return null;
    if (c.source === 'current') return { c, src: c.file };
    try { const f = await fetchCand(c, g.sysId, opts.keep !== false, want); if (f) { if (!path.basename(f).startsWith('.tmp-')) c.cached = true; return { c, src: f }; } c.failed = true; }
    catch (e) { if (opts.onNetErr) opts.onNetErr(e); }
  }
  return null;
}

const SET_SOURCES = { launchbox: 'LaunchBox scans', gametdb: 'GameTDB', screenscraper: 'ScreenScraper scans' };
const REG_NAME = { usa: 'USA', eur: 'Europe', jpn: 'Japan' };
const setsMemo = new Map();
const lastSet = new Map();

const setUsable = c => !['current', 'earlier', 'steamgriddb'].includes(c.source) && !c.failed && !c.dup && !c.fan && !(c.guess && !c.cached);
const regOk = (c, R, strict) => c.region === R || (!strict && (!c.region || c.region === 'world'));
function buildSets(g, L) {
  const style = styleFor(cfg(), g.sysId), ctx = { style, game: g.game, sharp: true }, out = [], seen = new Set();
  const best = (p, look, pred, parts) => {
    let pool = L[p].filter(c => setUsable(c) && pred(c)); if (!pool.length) return null;

    if (p === 'spine' && parts.back && parts.back.cut) { const same = pool.filter(c => c.cut && c.url === parts.back.url); if (same.length) pool = same; }
    return rankList(pool, look, ctx)[0];
  };
  const add = (id, label, R, src, hd, look, pred) => {
    const parts = {}; for (const p of PARTS) { const c = best(p, look, x => pred(x, p), parts); if (!c) return; parts[p] = c; }
    const sig = PARTS.map(p => parts[p].key).join('|'); if (seen.has(sig) && !hd) return; seen.add(sig);
    out.push({ id, label: label + ' · complete', region: R || '', source: src, hd: !!hd, same: !!(parts.back.cut && parts.spine.cut && parts.back.url === parts.spine.url), parts });
  };
  const own = gameRegion(g.game), regs = ['usa', 'eur', 'jpn'].sort((a, b) => (b === own) - (a === own));
  for (const R of regs) {
    for (const src of Object.keys(SET_SOURCES)) add(`${R}-${src}`, `${REG_NAME[R]} · ${SET_SOURCES[src]}`, R, src, false, 'region:' + R, (c, p) => c.source === src && regOk(c, R, p !== 'disc'));
    add(`${R}-mixed`, `${REG_NAME[R]} · best of each source`, R, 'mixed', false, 'region:' + R, (c, p) => regOk(c, R, p !== 'disc'));
  }
  add('hd', 'HD', '', 'mixed', true, 'hd', () => true);
  return out.sort((a, b) => (b.source !== 'mixed') - (a.source !== 'mixed') || b.same - a.same);
}
const setView = (s, g) => ({ id: s.id, label: s.label, region: s.region, source: s.source, hd: s.hd, same: s.same, parts: Object.fromEntries(PARTS.map(p => [p, pub(s.parts[p], g)])) });
async function setsOf(g, opts = {}) {
  const ents = await Promise.all(PARTS.map(p => listFor(g, p, { fresh: !!opts.fresh, lrWait: opts.lrWait || 3000, sgdb: false, ssCacheOnly: !!opts.job, ssWait: opts.job ? 2000 : 4000 })));
  const sets = buildSets(g, Object.fromEntries(PARTS.map((p, i) => [p, ents[i].list]))); setsMemo.set(g.key, sets); while (setsMemo.size > 200) setsMemo.delete(setsMemo.keys().next().value);
  return sets;
}

async function sets(a) {
  const g = await gameArg(a), list = await setsOf(g, { fresh: true });
  const todo = [], seen = new Set(); for (const s of list) for (const p of PARTS) { const c = s.parts[p]; if (!c.cached && !c.file && !seen.has(c.key)) { seen.add(c.key); todo.push([p, c]); } }
  setImmediate(() => covers.pool(todo, 3, async ([p, c]) => { let f = null; try { f = await fetchCand(c, g.sysId, true, { pri: 1 }); } catch {} if (!f) { c.failed = true; env.send('art:cand', { systemId: g.sysId, file: g.game.file, part: p, key: c.key, failed: true, set: true }); return; }
    const inf = fileInfo(f) || {}; Object.assign(c, { w: inf.w || null, h: inf.h || null, bytes: inf.bytes || 0, cached: true }); env.send('art:cand', { systemId: g.sysId, file: g.game.file, part: p, key: c.key, thumb: thumbOf(c), w: c.w, h: c.h, set: true }); }).catch(() => {}));
  return { sets: list.map(s => setView(s, g)) };
}

async function revertParts(g, changed, had) {
  for (const p of changed) {
    const cur = g.game.art && g.game.art[p], dirs = [...new Set([g.dir, cur ? path.dirname(cur) : null].filter(Boolean))];
    const last = had[p] ? dirs.flatMap(d => covers.replacedFor(d, g.base, SUFFIX[p])).sort((x, y) => (y.stamp > x.stamp ? 1 : y.stamp < x.stamp ? -1 : 0))[0] : null;
    if (last) { await restore(g, p, last.file); continue; }
    if (!cur || !paths.isFile(cur)) continue;
    const rd = path.join(path.dirname(cur), covers.REPLACED), st = new Date().toISOString().slice(0, 23).replace(/[:T.]/g, '-'), ext = path.extname(cur);
    await fs.promises.mkdir(rd, { recursive: true });
    let to = path.join(rd, `${g.base}${SUFFIX[p]} (${st})${ext}`); for (let i = 2; fs.existsSync(to); i++) to = path.join(rd, `${g.base}${SUFFIX[p]} (${st}-${i})${ext}`);
    await fs.promises.rename(cur, to);
    env.placed(cur); g.game.art = { ...(g.game.art || {}), [p]: findPart(g.sc, g.game, p) }; lists.delete(g.key + '|' + p);
  }
}

async function applySet(g, set, lockIt) {
  const srcs = await Promise.all(PARTS.map(p => fetchCand(set.parts[p], g.sysId, true, lockIt ? { pri: 2 } : null).catch(() => null)));
  const miss = PARTS.filter((p, i) => !srcs[i]); if (miss.length) throw new Error(`The ${miss.join(' and ')} of that set couldn't be downloaded. Nothing was changed.`);
  const had = {}, changed = [], prev = { ...locksOf(g.sysId, g.game.file) };
  for (const p of PARTS) had[p] = !!(g.game.art && g.game.art[p] && paths.isFile(g.game.art[p]));

  try { for (let i = 0; i < PARTS.length; i++) { const p = PARTS[i]; if (await apply(g, p, set.parts[p], true, srcs[i])) changed.push(p); } }
  catch (e) { await revertParts(g, changed, had).catch(x => log('Art Studio sets: could not put back', x.message)); throw new Error(`That set couldn't be put in (${e.message}). Nothing was changed.`); }
  if (lockIt) editLocks(L => { const e = { ...(L[g.key] || {}) }; for (const p of PARTS) e[p] = { look: 'exact', key: set.parts[p].key, at: Date.now() }; L[g.key] = e; });
  return { changed, had, prev };
}
async function useSet(a) {
  const g = await gameArg(a), id = String(needObj(a).setId || ''); if (!/^[a-z0-9-]{1,40}$/.test(id)) throw new Error('Bad set.');
  let set = (setsMemo.get(g.key) || []).find(s => s.id === id); if (!set) set = (await setsOf(g)).find(s => s.id === id);
  if (!set) throw new Error('That set is no longer offered. Open the sets again.');
  const r = await withGame(g.key, () => applySet(g, set, true));
  lastSet.set(g.key, r); while (lastSet.size > 200) lastSet.delete(lastSet.keys().next().value);
  env.changed({ artStudio: r.changed.length || 1 }); return { art: artView(g.game), lock: lockView(locksOf(g.sysId, g.game.file)), changed: r.changed };
}

async function undoSet(a) {
  const g = await gameArg(a), m = lastSet.get(g.key); if (!m) throw new Error('Nothing to undo');
  await withGame(g.key, async () => {
    await revertParts(g, m.changed, m.had);

    editLocks(L => { const e = { ...(L[g.key] || {}) }; for (const p of PARTS) { if (m.prev[p]) e[p] = m.prev[p]; else delete e[p]; } L[g.key] = e; });
  });
  lastSet.delete(g.key); env.changed({ artStudio: 1 }); return { art: artView(g.game), lock: lockView(locksOf(g.sysId, g.game.file)) };
}

function jobView(j) { return { id: j.id, systemId: j.sysId, label: j.label, done: j.done, total: j.total, state: j.state, msg: j.msg || '', kept: j.kept || 0, ...(j.sets ? { sets: { ...j.sets } } : {}) }; }
function emitJob(j, force) { const now = Date.now(); if (!force && now - (j.sent || 0) < 250) return; j.sent = now; env.send('art:job', jobView(j)); }
function busy() { for (const j of jobs.values()) if (j.state === 'run') return true; return false; }
function cancelJob(id) { const j = jobs.get(String(id || '')); if (!j) return false; j.c = true; return true; }
const sigKey = s => JSON.stringify([s.preset, s.region, s.parts, !!s.sharper, !!s.regionFirst]);
const waitCovers = async j => { while (env.coversBusy && env.coversBusy() && !j.c) await new Promise(r => setTimeout(r, 1000)); };

function startRestyle(def, before, after, force) {

  const prev = [...jobs.values()].filter(x => x.sysId === def.id && x.state === 'run'); for (const x of prev) x.c = true;
  const bases = [...(stale.get(def.id) || []), before].filter((s, i, a) => a.findIndex(t => sigKey(t) === sigKey(s)) === i).slice(-6);
  stale.set(def.id, bases);
  const j = { id: 'art' + (++jobN), sysId: def.id, label: `Restyling ${def.name}`, done: 0, total: 0, state: 'run', msg: '', c: false };
  jobs.set(j.id, j); for (const [k, x] of jobs) if (x.state !== 'run' && jobs.size > 20) jobs.delete(k);
  const t0 = Date.now();
  const lockedNow = (file, part) => { const e = locksOf(def.id, file); return !!e.all || !!(e[part] && (e[part].at || 0) > t0); };
  const clearPicks = file => { const k = lockKey(def.id, file); editLocks(L => { const e = L[k]; if (!e || e.all) return; const x = { ...e }; for (const p of PARTS) if (x[p] && !((x[p].at || 0) > t0)) delete x[p]; L[k] = x; }); };
  j.promise = (async () => {
    let changed = 0, failed = 0, notFound = 0, netErr = 0, okNet = 0, pinged = 0, lastPing = Date.now(); j.kept = 0; j.locked = 0;

    const ping = () => { if (changed > pinged && Date.now() - lastPing >= REFRESH_MS) { env.changed({ artStudio: changed - pinged }); pinged = changed; lastPing = Date.now(); } };
    try {
      emitJob(j, true);
      await Promise.all(prev.map(x => x.promise && x.promise.catch(() => {})));
      await waitCovers(j);
      const { list } = await gamesFor(def.id, true);
      if (j.c) throw Object.assign(new Error('cancelled'), { quiet: true });
      j.locked = list.filter(game => locksOf(def.id, game.file).all).length;
      const work = [], setsMode = after.preset === 'sets'; j.sets = setsMode ? { full: 0, partial: 0, skipped: 0 } : null;

      if (setsMode) for (const game of list) { const e = locksOf(def.id, game.file); if (e.all) j.sets.skipped++; else work.push({ game, parts: PARTS.slice(), set: true }); }
      else for (const game of list) { const e = locksOf(def.id, game.file), lk = lockKey(def.id, game.file); if (e.all) continue; const parts = PARTS.filter(p => !!e[p] || ((force && force.has(lk + '|' + p)) || bases.some(b => lookSig(b, p, game) !== lookSig(after, p, game)) || !(game.art && game.art[p]))); if (parts.length) work.push({ game, parts }); }
      j.total = work.length; emitJob(j, true);
      await covers.pool(work, 2, async w => {
        if (j.c) return;
        if (env.idle) await env.idle(); await waitCovers(j); await yieldNow(); if (j.c) return;
        if (netErr >= 6 && !okNet) { j.c = true; j.offline = true; return; }
        const item = env.consoles().find(x => x.def.id === def.id); if (!item) { j.c = true; return; }
        const g = { sysId: def.id, def, sc: item.sc, game: w.game, dir: paths.artDirFor(item.sc, w.game.file), base: paths.artBase(w.game.file), key: lockKey(def.id, w.game.file) };
        if (!w.set) await withGame(g.key, async () => { if (!locksOf(def.id, w.game.file).all) clearPicks(w.game.file); });
        if (w.set) {
          let done = false;
          try { await withGame(g.key, async () => {
            const e = locksOf(def.id, w.game.file); if (j.c || e.all || PARTS.some(p => e[p] && (e[p].at || 0) > t0)) { done = 'skip'; return; }
            clearPicks(w.game.file);
            const all = await setsOf(g, { fresh: true, job: true, lrWait: 20000 }), set = all.find(x => after.setsHd ? x.hd : x.region === after.region && !x.hd);
            if (set) { try { const r = await applySet(g, set, false); changed += r.changed.length; okNet++; j.sets.full++; done = true; } catch (err) { log('Art Studio sets', path.basename(w.game.file), err.message); } }
          }); } catch (e) { log('Art Studio sets', e.message); }
          if (done === 'skip') { j.sets.skipped++; j.done++; emitJob(j); return; }
          if (done) { j.done++; emitJob(j); ping(); return; }
          w.partial = true;
        }
        for (const part of w.parts) {
          if (j.c) break; if (lockedNow(w.game.file, part)) continue;
          try {
            await withGame(g.key, async () => {
              if (j.c || lockedNow(w.game.file, part)) return;
              const b = await pickBest(g, part, lookFor(after, part), { keep: false, job: j, fresh: true, lrWait: 20000, onNetErr: () => { netErr++; } });
              if (!b) { notFound++; return; } okNet++;
              if (j.c || lockedNow(w.game.file, part)) { if (path.basename(b.src).startsWith('.tmp-')) fs.promises.unlink(b.src).catch(() => {}); return; }
              if (await apply(g, part, b.c, false, b.src)) changed++;
            });
          } catch (e) { failed++; log('Art Studio restyle', path.basename(w.game.file), part, e.message); }
        }
        if (w.partial) j.sets.partial++;
        j.done++; emitJob(j); ping();
      });
      j.state = j.offline ? 'error' : j.c ? 'cancelled' : 'done';

      const extra = [notFound ? `${notFound} not found` : '', failed ? `${failed} failed` : '', netErr ? `${netErr} connection error${netErr === 1 ? '' : 's'}` : ''].filter(Boolean).join(' · ');
      j.msg = j.offline ? "Couldn't reach the art sites. Check the internet connection and try again." : (changed ? `${changed} picture${changed === 1 ? '' : 's'} changed` : !j.total ? 'Nothing to change' : extra ? 'Nothing changed' : 'Nothing needed changing') + (extra && !j.offline ? ' · ' + extra : '');
      if (j.locked && !j.offline && !j.sets) j.msg += ` · ${j.locked} locked game${j.locked === 1 ? '' : 's'} skipped`;
      if (j.sets && !j.offline) j.msg = `${j.sets.full} full set${j.sets.full === 1 ? '' : 's'} · ${j.sets.partial} partly · ${j.sets.skipped} skipped (locked)`;
    } catch (e) { if (e.quiet) { j.state = 'cancelled'; j.msg = ''; } else { j.state = 'error'; j.msg = e.message; log('Art Studio restyle failed', e.message); } }

    if (j.state === 'done' && ![...jobs.values()].some(x => x.sysId === def.id && x !== j && x.state === 'run')) stale.delete(def.id);
    if (changed > pinged) env.changed({ artStudio: changed - pinged });
    emitJob(j, true);
  })();
  return j.id;
}

async function studio() {
  const c = cfg(), out = [];
  for (const { def } of env.consoles()) {
    let total = env.count ? env.count(def.id) : null; if (total == null) { try { total = (await gamesFor(def.id)).list.length; } catch { total = 0; } }
    const pre = def.id + '|'; let locked = 0, frozen = 0, kept = 0; for (const [k, e] of Object.entries((c.art && c.art.locks) || {})) if (k.startsWith(pre)) { locked++; if (e.all) frozen++; for (const p of PARTS) if (e[p] && e[p].key === 'kept') kept++; }

    const rj = [...jobs.values()].filter(j => j.sysId === def.id && j.state === 'run' && !j.c).pop();

    let noCover = null; try { const { list } = await gamesFor(def.id); noCover = list.filter(g => !(g.art && g.art.front)).length; if (total == null || !total) total = list.length; } catch {}
    out.push({ id: def.id, name: def.name, total, noCover, style: styleFor(c, def.id), locked, frozen, kept, job: rj ? { jobId: rj.id, label: rj.label, done: rj.done, total: rj.total } : null });
  }
  for (const [id, name] of [['pc', 'PC'], ['custom', 'PC PORTS & RECOMPS']]) {
    let total = 0, noCover = 0;
    try { const list = pcGamesFor(id) || []; total = list.length; noCover = list.filter(g => !(g.art && g.art.front)).length; } catch {}
    const pre = id + '|'; let locked = 0, frozen = 0, kept = 0; for (const [k, e] of Object.entries((c.art && c.art.locks) || {})) if (k.startsWith(pre)) { locked++; if (e.all) frozen++; for (const p of PARTS) if (e[p] && e[p].key === 'kept') kept++; }
    out.push({ id, name, total, noCover, style: styleFor(c, id), locked, frozen, kept, job: null });
  }
  return { consoles: out, looks: LOOKS.slice(), presets: PRESETS.slice(), index: covers.indexState() };
}
function pcGamesFor(kind) {
  const id = kind === 'custom' ? 'custom' : 'pc';
  return env.pcGames ? env.pcGames(id) : [];
}
async function games(a) {
  const { def } = sysArg(a), { list } = await gamesFor(def.id), out = [];
  for (let i = 0; i < list.length; i++) {
    if (i && i % 8 === 0) await yieldNow();
    const g = list[i], locks = locksOf(def.id, g.file), art = {}, low = {}, lock = {};
    for (const p of PC_PARTS) { const f = g.art && g.art[p]; art[p] = f ? env.fileUrl(f) : null; low[p] = !!f && covers.isLow(f, p); lock[p] = locks[p] ? { look: locks[p].look, ...(locks[p].key ? { key: locks[p].key } : {}) } : null; }
    out.push({ file: g.file, title: g.title, region: g.region || '', art, low, lock, frozen: !!locks.all });
  }
  return out;
}
function setStyle(a) {
  const { def } = sysArg(a); if (!a.style || typeof a.style !== 'object' || Array.isArray(a.style)) throw new Error('Bad style.');
  const c = cfg(), before = styleFor(c, def.id), next = cleanArtStyle(a.style, before);

  if (typeof a.style.sharper !== 'boolean' && typeof before.sharper === 'boolean') next.sharper = before.sharper;
  const art = c.art || { styles: {}, locks: {} }; env.setArt({ ...art, styles: { ...(art.styles || {}), [def.id]: next } });
  lists.clear();
  return { jobId: startRestyle(def, before, next), style: next };
}
async function cands(a) {

  const g = await gameArg(a), part = partArg(a.part, !!g.pcId), have = lists.get(g.key + '|' + part), reuse = !a.fresh && have && have.full && Date.now() - have.at < LIST_REUSE_MS;
  const entry = await listFor(g, part, { fresh: !reuse, lrWait: 3000, firstWait: 1200, sgWait: 15000, ssWait: 15000 });
  setImmediate(() => warm(entry, part));

  return { list: entry.list.filter(c => !c.dup && !(c.guess && !c.cached && !c.inUse)).map(c => pub(c, g)), index: covers.indexState(), pending: entry.pending > 0 };
}
async function keyed(g, part, key) {
  if (typeof key !== 'string' || !/^[a-z0-9]{4,64}$/.test(key)) throw new Error('Bad choice.');
  let e = lists.get(g.key + '|' + part); let c = e && e.byKey.get(key);
  if (!c) { e = await listFor(g, part, { fresh: true }); c = e.byKey.get(key); }
  if (!c) throw new Error('That picture is no longer offered. Open the list again.');
  return c;
}
async function use(a) {
  const g = await gameArg(a), part = partArg(a.part, !!g.pcId), c = await keyed(g, part, a.key);

  await withGame(g.key, async () => { await apply(g, part, c, true); setLock(g.sysId, g.game.file || g.pcId, part, { look: 'exact', key: c.key }); });
  env.changed({ artStudio: 1 }); return { art: artView(g.game) };
}
async function mix(a) {
  const g = await gameArg(a), part = partArg(a.part, g.sysId === 'pc'), look = a.look;
  if (look !== 'shelf' && !LOOKS.includes(look)) throw new Error('Unknown look.');
  if (look === 'shelf') {
    setLock(g.sysId, g.game.file, part, null);
    adopt([g.game.art && g.game.art[part]]);
    let c = null; try { c = await withGame(g.key, async () => { const b = await pickBest(g, part, lookFor(styleFor(cfg(), g.sysId), part), { fresh: true }); if (b) await apply(g, part, b.c, true, b.src); return b && b.c; }); } catch (e) { log('Art Studio: shelf pick', e.message); }
    env.changed({ artStudio: 1 }); return { art: artView(g.game), key: c ? c.key : null };
  }
  const c = await withGame(g.key, async () => {
    const b = await pickBest(g, part, look, { fresh: true }); if (!b) throw new Error("No picture for that look could be downloaded. Check the internet connection, or pick one yourself.");
    await apply(g, part, b.c, true, b.src);
    setLock(g.sysId, g.game.file, part, { look, key: b.c.key });
    return b.c;
  });
  env.changed({ artStudio: 1 }); return { art: artView(g.game), key: c.key };
}
async function undo(a) {
  const g = await gameArg(a), part = partArg(a.part, !!g.pcId);
  if (g.pcId) {
    const back = await withGame(g.key, async () => {
      const r = pccovers.undo(g.pcId, part);
      if (!r) throw new Error('Nothing to undo');
      g.game.art = { ...(g.game.art || {}), [part]: pccovers.cover(g.pcId, part) };
      if (env.pcArt) env.pcArt(g.pcId, part); else if (env.placed && g.game.art[part]) env.placed(g.game.art[part]);
      lists.delete(g.key + '|' + part);
      return r;
    });
    void back;
    env.changed({ artStudio: 1 }); return { art: artView(g.game) };
  }
  await withGame(g.key, async () => {
    const cur = g.game.art && g.game.art[part], dirs = [...new Set([g.dir, cur ? path.dirname(cur) : null].filter(Boolean))];
    const last = dirs.flatMap(d => covers.replacedFor(d, g.base, SUFFIX[part])).sort((x, y) => (y.stamp > x.stamp ? 1 : y.stamp < x.stamp ? -1 : 0))[0];
    if (!last) throw new Error('Nothing to undo');
    await restore(g, part, last.file);
    setLock(g.sysId, g.game.file, part, { look: 'exact' });
  });
  env.changed({ artStudio: 1 }); return { art: artView(g.game) };
}

const OWN_KEYS = new Set(['own', 'chosen']);
async function lockGame(a) {
  const g = await gameArg(a), want = !!needObj(a).lock, style = styleFor(cfg(), g.sysId);
  if (want) {
    await withGame(g.key, async () => { editLocks(L => { const e = { ...(L[g.key] || {}) }; if (e.all) return; const sig = {}; for (const p of PARTS) if (!e[p]) sig[p] = lookSig(style, p, g.game); e.all = { at: Date.now(), sig }; L[g.key] = e; }); });
    env.changed({ artStudio: 0 }); return { frozen: true, lock: lockView(locksOf(g.sysId, g.game.file)), art: artView(g.game), repick: 0 };
  }

  let todo = [], kept = [];
  await withGame(g.key, async () => {
    const e = locksOf(g.sysId, g.game.file), sig = (e.all && e.all.sig) || {};
    for (const p of PARTS) {
      if (e[p]) { kept.push(p); continue; }
      const have = g.game.art && g.game.art[p] && paths.isFile(g.game.art[p]);
      if (!have || (e.all && sig[p] && sig[p] !== lookSig(style, p, g.game))) todo.push(p);
    }
    editLocks(L => { const x = { ...(L[g.key] || {}) }; delete x.all; L[g.key] = x; });
  });
  const jobId = todo.length ? repickGame(g, todo) : null;
  env.changed({ artStudio: 0 }); return { frozen: false, lock: lockView(locksOf(g.sysId, g.game.file)), art: artView(g.game), repick: todo.length, jobId, ownKept: [] };
}
const lockView = e => Object.fromEntries(PARTS.map(p => [p, e[p] ? { look: e[p].look, ...(e[p].key ? { key: e[p].key } : {}) } : null]));

function repickGame(g, parts) {
  const j = { id: 'g' + (++jobN), kind: 'game', sysId: g.sysId, file: g.game.file, label: 'Back to the shelf style', done: 0, total: parts.length, state: 'run', msg: '', c: false };
  const send = () => env.send('art:job', { id: j.id, kind: 'game', systemId: j.sysId, file: j.file, parts, label: j.label, done: j.done, total: j.total, state: j.state, msg: j.msg });
  j.promise = (async () => {
    send(); let changed = 0, failed = 0;
    for (const part of parts) {
      if (env.idle) await env.idle(); await waitCovers(j);
      try {
        await withGame(g.key, async () => {
          if (effLocks(locksOf(g.sysId, g.game.file))[part]) return;
          const b = await pickBest(g, part, lookFor(styleFor(cfg(), g.sysId), part), { fresh: true, keep: false, lrWait: 20000 });
          if (!b) { failed++; return; }
          if (effLocks(locksOf(g.sysId, g.game.file))[part]) { if (path.basename(b.src).startsWith('.tmp-')) fs.promises.unlink(b.src).catch(() => {}); return; }
          if (await apply(g, part, b.c, false, b.src)) changed++;
        });
      } catch (e) { failed++; log('Art Studio: back to shelf', path.basename(g.game.file), part, e.message); }
      j.done++; send();
    }
    j.state = 'done'; j.msg = changed ? `${changed} part${changed === 1 ? '' : 's'} re-picked` : failed ? "Couldn't fetch new pictures: the ones there stay" : 'Nothing needed changing';
    if (changed) env.changed({ artStudio: changed }); send();
  })().catch(e => { j.state = 'error'; j.msg = e.message; send(); });
  return j.id;
}

const OWN_MAX = 40 * 1024 * 1024;
function imageInfo(buf) {
  if (buf.length >= 24 && buf[0] === 0x89 && buf.toString('latin1', 1, 4) === 'PNG') return { ext: '.png', w: buf.readUInt32BE(16), h: buf.readUInt32BE(20) };
  if (buf.length >= 4 && buf[0] === 0xFF && buf[1] === 0xD8 && buf[2] === 0xFF) return { ext: '.jpg', w: null, h: null };
  if (buf.length >= 30 && buf.toString('latin1', 0, 4) === 'RIFF' && buf.toString('latin1', 8, 12) === 'WEBP') {
    const k = buf.toString('latin1', 12, 16);
    if (k === 'VP8X') return { ext: '.webp', w: 1 + buf.readUIntLE(24, 3), h: 1 + buf.readUIntLE(27, 3) };
    if (k === 'VP8 ' && buf[23] === 0x9d && buf[24] === 0x01 && buf[25] === 0x2a) return { ext: '.webp', w: buf.readUInt16LE(26) & 0x3fff, h: buf.readUInt16LE(28) & 0x3fff };
    if (k === 'VP8L' && buf[20] === 0x2f) { const b = buf.readUInt32LE(21); return { ext: '.webp', w: 1 + (b & 0x3fff), h: 1 + ((b >> 14) & 0x3fff) }; }
    return null;
  }
  return null;
}

async function checkImage(file, part, cut) {
  let fd, head = Buffer.alloc(64), n = 0; try { fd = await fs.promises.open(file, 'r'); n = (await fd.read(head, 0, 64, 0)).bytesRead; } finally { if (fd) await fd.close().catch(() => {}); }
  const inf = imageInfo(head.subarray(0, n)); if (!inf) throw new Error('That file isn\'t a PNG, JPEG or WebP picture.');
  if (inf.ext === '.jpg') { const z = covers.sizeOf(file); if (!z) throw new Error('That JPEG picture couldn\'t be read.'); inf.w = z[0]; inf.h = z[1]; }
  const lo = Math.min(inf.w, inf.h), hi = Math.max(inf.w, inf.h);
  if (!(lo >= (part === 'spine' && !cut ? 12 : 64)) || !(hi >= 120)) throw new Error(`That picture is too small (${inf.w} × ${inf.h}).`);
  if (hi > 20000 || inf.w * inf.h > 200e6) throw new Error(`That picture is too big (${inf.w} × ${inf.h}).`);
  if (cut && inf.w < inf.h * 1.2) throw new Error('For a spine cut, pick a picture of the whole box opened flat: back, spine and front side by side.');
  return inf;
}
async function own(a) {
  const g = await gameArg(a), part = partArg(a.part, g.sysId === 'pc'), cut = !!a.cut && part === 'spine';
  if (!env.pickImage) throw new Error('Not available here.');
  const PL = { front: 'front cover', back: 'back cover', spine: 'spine', disc: 'disc', logo: 'logo' }[part];
  const src = await env.pickImage({ title: cut ? `A picture of the whole box to cut the spine from: ${g.game.title}` : `Your own ${PL} for ${g.game.title}` });
  if (!src) return { canceled: true };
  let st; try { st = await fs.promises.stat(src); } catch { throw new Error('That file can\'t be opened.'); }
  if (!st.isFile()) throw new Error('Pick a picture file.'); if (st.size > OWN_MAX) throw new Error('That picture is over 40 MB. Pick a smaller one.'); if (st.size < 200) throw new Error('That file is empty or damaged.');
  const cur = g.game.art && g.game.art[part];
  if (g.pcId) {
  await withGame(g.key, async () => {
    await pccovers.own(g.pcId, src, part);
    g.game.art = { ...(g.game.art || {}), [part]: pccovers.cover(g.pcId, part) };
    if (env.pcArt) env.pcArt(g.pcId, part); else if (env.placed && g.game.art[part]) env.placed(g.game.art[part]);
    lists.delete(g.key + '|' + part);
    setLock(g.sysId, g.pcId, part, { look: 'exact', key: 'own' });
  });
  env.changed({ artStudio: 1 }); return { art: artView(g.game) };
  }
  await withGame(g.key, async () => {
  await fs.promises.mkdir(g.dir, { recursive: true });

    if (!cut && cur && pk(cur) === pk(src)) { await checkImage(src, part, false); record(cur, 'own'); setLock(g.sysId, g.game.file, part, { look: 'exact', key: 'own' }); return; }
    const tmp = path.join(candDir, `.tmp-own-${process.pid}-${crypto.randomUUID()}${path.extname(src).slice(0, 6).toLowerCase() || '.img'}`);
    let inc = null;
    try {
      await fs.promises.copyFile(src, tmp);
      const inf = await checkImage(tmp, part, cut); let ext = inf.ext;
      inc = incoming(g, part, cut ? '.jpg' : ext);
      if (cut) { const buf = await covers.cutSpine(tmp, g.sysId); if (!buf) throw new Error('No spine could be cut from that picture. Pick a picture of the whole box opened flat (back, spine and front).'); await fs.promises.writeFile(inc, buf); ext = '.jpg'; }
      else await fs.promises.copyFile(tmp, inc);
      const r = await covers.placeArt(g.dir, g.base, SUFFIX[part], inc, ext, 'own'); inc = null; await placed(g, part, r.dest);
      setLock(g.sysId, g.game.file, part, { look: 'exact', key: 'own' });
      log('Art Studio:', g.sysId, path.basename(g.game.file), part, '<- your own picture', cut ? '(spine cut from a full box)' : '');
    } finally { await fs.promises.unlink(tmp).catch(() => {}); if (inc) await fs.promises.unlink(inc).catch(() => {}); }
  });
  env.changed({ artStudio: 1 }); return { art: artView(g.game), lock: { look: 'exact', key: 'own' } };
}

async function release(a) {
  const { def } = sysArg(a), pre = def.id + '|', force = new Set(), files = [];
  const c = cfg(), L = (c.art && c.art.locks) || {};
  for (const [k, e] of Object.entries(L)) { if (!k.startsWith(pre)) continue; for (const p of PARTS) if (e[p] && e[p].key === 'kept') force.add(k + '|' + p); }
  if (!force.size) return { released: 0, jobId: null };
  editLocks(M => { for (const kp of force) { const i = kp.lastIndexOf('|'), k = kp.slice(0, i), p = kp.slice(i + 1); if (M[k]) { const e = { ...M[k] }; delete e[p]; M[k] = e; } } });
  let list = []; try { list = (await gamesFor(def.id, true)).list; } catch {}
  for (const g of list) { const k = lockKey(def.id, g.file); for (const p of PARTS) if (force.has(k + '|' + p) && g.art && g.art[p]) files.push(g.art[p]); }
  adopt(files);
  const style = styleFor(cfg(), def.id); lists.clear();
  return { released: force.size, jobId: startRestyle(def, style, style, force) };
}

const serial = (sysId, file, fn) => withGame(lockKey(sysId, file), fn);
function cancel(a) { return { ok: cancelJob(needObj(a).jobId) }; }
function forget(sysId) { if (sysId) gamesMemo.delete(sysId); else gamesMemo.clear(); lists.clear(); }

module.exports = { init, studio, games, pcGamesFor, setStyle, cands, use, mix, undo, sets, useSet, undoSet, cancel, busy, forget, lockedFor, serial, lockGame, own, release, mayReplace, isPoster, setMaker, copied, ready, originOf, migrate, styleFor, lookFor, regionForLook, rankList, rankScore, scores, gameRegion, lockKey, pruneCache, cacheDir, PARTS, LOOKS,
  _t: { imageInfo, effLocks, provGet, lists, jobs, dedupe, fetchCand, pickBest, listFor, gamesMemo, stale, withGame, refreshEvery: ms => { REFRESH_MS = ms; } } };
