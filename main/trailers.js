













const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

const NONE_TTL = 30 * 864e5, FAIL_WAIT = 10 * 60e3, IG_RETRY = 30 * 864e5;
const NEED = Object.freeze({ need: true });
let dataDir = '', log = () => {}, ss = null, yt = null, igdb = null, igMatch = null, plat = {}, match = null, discId = null, trim = () => {};
let memo = null, saveT = null; const ssFlights = new Map(), ssFailAt = new Map(), igFlights = new Map(), igFailAt = new Map(), runs = new Map();
function init(o = {}) {
  dataDir = o.dataDir || ''; log = o.log || log; ss = o.ss || null; yt = o.yt || null; igdb = o.igdb || null; igMatch = o.igMatch || null; plat = o.plat || {};
  match = o.match || null; discId = o.discId || null; trim = o.trim || (() => {}); memo = null; clearTimeout(saveT); saveT = null;
  ssFlights.clear(); ssFailAt.clear(); igFlights.clear(); igFailAt.clear(); runs.clear(); igBadAt = 0;
}
const isFile = f => { try { return fs.statSync(f).isFile(); } catch { return false; } };
const keyOf = g => require('./gamekey').gameKey(String(g.sysId), g);
const hashOf = g => crypto.createHash('sha1').update(keyOf(g)).digest('hex').slice(0, 16);
const okId = id => /^[\w-]{6,20}$/.test(String(id || ''));


const memoFile = () => path.join(dataDir, 'previews', 'trailers.json');
function load() {
  if (memo) return memo;
  try { const j = JSON.parse(fs.readFileSync(memoFile(), 'utf8')); if (j && j.v === 1 && j.games && typeof j.games === 'object') memo = j; } catch {}
  return memo || (memo = { v: 1, games: {} });
}
function save() {
  if (!dataDir) return; clearTimeout(saveT);
  saveT = setTimeout(() => { saveT = null; const m = load(), ks = Object.keys(m.games); if (ks.length > 5000) ks.slice(0, ks.length - 5000).forEach(k => delete m.games[k]);
    try { fs.mkdirSync(path.dirname(memoFile()), { recursive: true }); const t = memoFile() + '.tmp'; fs.writeFileSync(t, JSON.stringify(m)); fs.renameSync(t, memoFile()); } catch (e) { log('Trailers: list not saved', e.code || ''); } }, 1000);
  if (saveT.unref) saveT.unref();
}
const entry = g => { const G = load().games, k = keyOf(g); return G[k] || (G[k] = {}); };
const peek = g => load().games[keyOf(g)] || {};


const ssDir = g => path.join(dataDir, 'previews', 'ss', String(g.sysId).replace(/[^a-z0-9_-]/gi, '_'));
const ssOut = g => path.join(ssDir(g), hashOf(g) + '.mp4');
const ssNoneFile = g => path.join(ssDir(g), hashOf(g) + '.none');
const ssOn = () => { try { return !!(ss && ss.enabled()); } catch { return false; } };
function ssCached(g) { const f = ssOut(g); if (!isFile(f)) return null; try { const t = new Date(); fs.utimesSync(f, t, t); } catch {} return f; }
function ssNone(g) { try { return Date.now() - fs.statSync(ssNoneFile(g)).mtimeMs < NONE_TTL; } catch { return false; } }

const ssCan = g => g.ssClips !== false && ssOn() && !ssNone(g) && Date.now() - (ssFailAt.get(keyOf(g)) || 0) >= FAIL_WAIT;
const gameArg = g => ({ file: g.file, title: g.title });

function ssMarkNone(g) { if (!ssOn()) return; try { fs.mkdirSync(ssDir(g), { recursive: true }); fs.writeFileSync(ssNoneFile(g), ''); } catch {} }

async function ssLook(g) {
  let v; try { v = await ss.video(g.sysId, gameArg(g), { match, discId }); } catch (e) { ssFailAt.set(keyOf(g), Date.now()); return 'busy'; }
  if (!v) { ssMarkNone(g); return 'none'; }
  return 'has';
}
function ssClip(g) {
  const f = ssCached(g); if (f) return Promise.resolve(f);
  if (!ssCan(g)) return Promise.resolve(null);
  const k = keyOf(g); if (ssFlights.has(k)) return ssFlights.get(k);
  const p = (async () => {
    let v; try { v = await ss.video(g.sysId, gameArg(g), { match, discId }); } catch (e) { ssFailAt.set(k, Date.now()); log('Trailers: ScreenScraper busy:', (e && e.message) || ''); return null; }
    if (!v) { ssMarkNone(g); return null; }
    const out = ssOut(g); let r;
    try { fs.mkdirSync(ssDir(g), { recursive: true }); r = await ss.downloadVideo(v.url, out); } catch (e) { r = 'busy'; log('Trailers: ScreenScraper clip failed:', (e && e.message) || ''); }
    if (r === 'ok' && isFile(out)) { trim(); log('Trailers: ScreenScraper gameplay clip kept for', g.sysId, Math.round(fs.statSync(out).size / 1024) + ' KB'); return out; }
    try { fs.unlinkSync(out + '.part'); } catch {}
    if (r === 'missing') ssMarkNone(g); else ssFailAt.set(k, Date.now());
    return null;
  })().finally(() => ssFlights.delete(k));
  ssFlights.set(k, p); return p;
}


const igOn = () => { try { return !!(igdb && igdb.ready()); } catch { return false; } };

function igKnown(g) { const e = peek(g); if (!Array.isArray(e.ig)) return undefined; if (!e.ig.length && Date.now() - (e.igAt || 0) >= IG_RETRY) return undefined; return e.ig.map(([id, name]) => ({ id, name })); }
let igBadAt = 0;
const igCan = g => igOn() && Date.now() - igBadAt >= FAIL_WAIT && Date.now() - (igFailAt.get(keyOf(g)) || 0) >= FAIL_WAIT;

function rankVideos(list) {
  const L = (Array.isArray(list) ? list : []).filter(v => v && okId(v.video_id)).map(v => ({ id: String(v.video_id), name: String(v.name || '').replace(/\s+/g, ' ').trim().slice(0, 80) }));
  const score = v => /\b(trailer|gameplay)\b/i.test(v.name) && !/\b(teaser|interview|review|commercial|diary)\b/i.test(v.name) ? 0 : /\b(teaser|trailer|gameplay)\b/i.test(v.name) ? 1 : 2;
  const seen = new Set(); return L.map((v, i) => ({ v, i })).sort((a, b) => score(a.v) - score(b.v) || a.i - b.i).map(x => x.v).filter(v => !seen.has(v.id) && seen.add(v.id)).slice(0, 8);
}
function igList(g) {
  const known = igKnown(g); if (known) return Promise.resolve(known);
  if (!igCan(g)) return Promise.resolve([]);
  const k = keyOf(g); if (igFlights.has(k)) return igFlights.get(k);
  const p = (async () => {
    const t = String(g.title || '').replace(/\s*[([].*?[)\]]/g, '').replace(/["\\]/g, '').trim(), pl = plat[g.sysId]; if (!t) return [];
    let L; try { L = await igdb.query('games', `search "${t}"; fields name,videos.video_id,videos.name; where videos != null${pl ? ` & platforms = (${pl})` : ''}; limit 10;`); }
    catch (e) { igFailAt.set(k, Date.now()); log('Trailers: IGDB busy:', (e && e.message) || ''); return []; }
    if (!Array.isArray(L)) { igBadAt = Date.now(); return []; }
    let hit = null; try { hit = igMatch ? igMatch(L.filter(x => x && typeof x.name === 'string' && x.name && Array.isArray(x.videos)), gameArg(g)) : null; } catch {}
    const vids = rankVideos(hit && hit.videos), e = entry(g); e.ig = vids.map(v => [v.id, v.name]); e.igAt = Date.now(); save();
    if (vids.length) log('Trailers: IGDB has', vids.length, 'videos for', g.sysId);
    return vids;
  })().finally(() => igFlights.delete(k));
  igFlights.set(k, p); return p;
}




const BAD_TTL = 30 * 864e5;
function verdictKnown(g, id) {
  const e = peek(g); if ((e.ok || []).includes(id)) return true;
  if ((e.bad || []).some(x => Array.isArray(x) && x[0] === id && Date.now() - (+x[1] || 0) < BAD_TTL)) return false;
  const t = yt && yt.titleKnown ? yt.titleKnown(id) : undefined; if (t === undefined) return undefined;
  return remember(g, id, yt.looksRight(t, g.title), t);
}
function remember(g, id, ok, t) {
  const e = entry(g); e.ok = (e.ok || []).filter(x => x !== id); e.bad = (e.bad || []).filter(x => Array.isArray(x) && x[0] !== id);
  if (ok) e.ok = [id, ...e.ok].slice(0, 10); else e.bad = [[id, Date.now()], ...e.bad].slice(0, 10);
  save();
  if (!ok) log('Trailers: skipped a video that looks like another one:', JSON.stringify(String(t || '').slice(0, 80)));
  return ok;
}

async function verdict(g, id) {
  const k = verdictKnown(g, id); if (k !== undefined) return k;
  const t = await yt.titleOf(id); if (t == null) return null;
  return remember(g, id, yt.looksRight(t, g.title), t);
}









const fileOf = (f, src, id) => ({ file: f, src, ...(id ? { id } : {}) });
async function ytStep(id, g, o, src) {
  if (!okId(id)) return null;
  if (!g.clips) return { yt: id, src };
  const f = yt.cached(id); if (f) return fileOf(f, src, id);
  if (yt.gone(id)) return null;
  if (o.quick) return { make: id, src };
  o.ytWait = id; const c = await yt.clip(id, { low: !!o.low }); o.ytWait = null; return c ? fileOf(c, src, id) : null;
}

async function ssStep(g, o) {
  if (o.low) { const s = await ssLook(g); if (o.low) return s === 'none' ? null : STOP; if (s !== 'has') return null; }
  const c = await ssClip(g); return c ? fileOf(c, 'ss') : null;
}
const STOP = Object.freeze({ stop: true });
async function find(g, o = {}) {
  const q = !!o.quick, ch = String(g.choice || '');

  if (ch === 'none') return { none: true };
  if (ch === 'ss') { const f = ssCached(g); if (f) return fileOf(f, 'ss'); if (!ssCan(g)) return null; if (q) return NEED; const r = await ssStep(g, o); return r === STOP ? null : r; }
  if (ch.startsWith('yt:')) return ytStep(ch.slice(3), g, o, 'yours');

  { const f = ssCached(g); if (f) return fileOf(f, 'ss'); }
  if (ssCan(g)) { if (q) return NEED; const r = await ssStep(g, o); if (r === STOP) return null; if (r) return r; }

  let L = igKnown(g); if (L === undefined && igCan(g)) { if (q) return NEED; L = await igList(g); }
  for (const v of (L || []).slice(0, 2)) { if (g.clips && yt.gone(v.id)) continue; const r = await ytStep(v.id, g, o, 'igdb'); if (r) return r; }

  if (g.lb && okId(g.lb)) {
    if (!g.clips) { if (verdictKnown(g, g.lb) !== false) return { yt: g.lb, src: 'lb' }; }
    else if (!yt.gone(g.lb)) {
      const ok = verdictKnown(g, g.lb);
      if (ok === true) { const r = await ytStep(g.lb, g, o, 'lb'); if (r) return r; }
      else if (ok === undefined) {


        const f = yt.cached(g.lb); if (f) { verdict(g, g.lb).catch(() => {}); return fileOf(f, 'lb', g.lb); }
        if (q) return NEED;
        const r = await ytStep(g.lb, g, o, 'lb'); let v = verdictKnown(g, g.lb); if (r && v === undefined) v = await verdict(g, g.lb);
        if (r && v !== false) return r;
      }
    }
  }

  if (g.clips && g.title) {
    const known = yt.searchKnown(g.title, g.sysId); if (known === null) return null;
    if (known) { const f = yt.cached(known); if (f) return fileOf(f, 'search', known); if (q && !yt.gone(known)) return { make: known, src: 'search' }; }
    if (q) return NEED;
    const x = await yt.clipFromSearch(g.title, g.sysId, g.sysName, { low: !!o.low }); return x ? fileOf(x.file, 'search', x.id) : null;
  }
  return null;
}



function run(g, o = {}) {
  const k = keyOf(g) + '|' + (g.choice || ''), cur = runs.get(k);
  if (cur) {
    if (o.low || (!cur.o.low && !cur.joined)) return cur.p;
    if (!cur.joined) { cur.o.low = false; if (cur.o.ytWait && g.clips) yt.clip(cur.o.ytWait).catch(() => {}); cur.joined = cur.p.then(r => (r && (r.file || r.none || r.yt) ? r : run(g, {}))); }
    return cur.joined;
  }
  const ro = { low: !!o.low }, p = find(g, ro).catch(e => { log('Trailers:', (e && e.message) || e); return null; }).finally(() => runs.delete(k));
  runs.set(k, { p, o: ro }); return p;
}



async function choices(g) {
  const out = [], add = c => { if (!out.some(x => x.key === c.key)) out.push(c); };
  if (ss && ssOn()) { let has = !!ssCached(g);
    if (!has && !ssNone(g)) { try { const v = await ss.video(g.sysId, gameArg(g), { match, discId }); has = !!v; if (!v) ssMarkNone(g); } catch (e) { log('Trailers: ScreenScraper busy:', (e && e.message) || ''); } }
    if (has) add({ key: 'ss', label: 'Gameplay clip', from: 'ScreenScraper' }); }
  if (igOn() || igKnown(g)) { for (const v of (await igList(g)).slice(0, 4)) add({ key: 'yt:' + v.id, label: v.name || 'Trailer', from: 'IGDB' }); }
  if (g.lb && okId(g.lb)) { let t = yt.titleKnown(g.lb); if (t === undefined && g.clips) t = await yt.titleOf(g.lb);
    const bad = typeof t === 'string' && !yt.looksRight(t, g.title);
    add({ key: 'yt:' + g.lb, label: t || 'Trailer link', from: 'LaunchBox', note: yt.gone(g.lb) ? 'No longer on YouTube' : bad ? 'Looks like another video' : '' }); }
  if (g.clips && g.title) { try { const ids = await yt.searchList(g.title, g.sysId, g.sysName); if (ids[0]) add({ key: 'yt:' + ids[0], label: yt.titleKnown(ids[0]) || 'Trailer', from: 'YouTube search' }); } catch {} }
  return { cur: String(g.choice || ''), list: out };
}

function parseChoice(v, youtubeId) {
  const s = String(v == null ? '' : v).trim(); if (s === '' || s === 'ss' || s === 'none') return s;
  if (/^yt:[\w-]{6,20}$/.test(s)) return s;
  const id = youtubeId ? youtubeId(s) : null; if (id) return 'yt:' + id;
  return /^[\w-]{11}$/.test(s) ? 'yt:' + s : null;
}

module.exports = { init, find, run, choices, parseChoice, ssClip, igList, verdict, rankVideos, NEED, _t: { keyOf, hashOf, ssOut, load: () => load(), reset: () => { memo = null; igBadAt = 0; ssFlights.clear(); ssFailAt.clear(); igFlights.clear(); igFailAt.clear(); runs.clear(); } } };
