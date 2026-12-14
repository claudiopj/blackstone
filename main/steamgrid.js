const fs = require('fs');
const path = require('path');
const { net } = require('electron');

const BASE = 'https://www.steamgriddb.com/api/v2';
const UA = `Blackstone/${(() => { try { return require('../package.json').version; } catch { return '0'; } })()}`;
const ID_TTL = 7 * 864e5, MISS_TTL = 864e5, LIST_TTL = 864e5;
const TIMEOUT = 8000, MAX_LISTS = 4000, MAX_IDS = 20000;

const DIMS = ['600x900', '342x482', '660x930'];
const STYLES = ['alternate', 'white_logo', 'no_logo', 'material', 'blurred'];
const STYLE_N = { alternate: 'Alternate', white_logo: 'White logo', no_logo: 'No logo', material: 'Material', blurred: 'Blurred' };

let getKey = () => '', log = () => {}, cacheFile = null, cache = null, saveT = null, fetchFn = null;
let pausedUntil = 0, badKey = '', active = 0; const queue = [];
function init(o = {}) { getKey = o.key || getKey; log = o.log || log; cacheFile = o.dataDir ? path.join(o.dataDir, 'sgdb-cache.json') : null; cache = null; fetchFn = o.fetch || null; pausedUntil = 0; badKey = ''; }
const key = () => String((getKey && getKey()) || '').trim();
const enabled = () => !!key() && key() !== badKey;

function cacheGet() {
  if (cache) return cache;
  try { const j = JSON.parse(fs.readFileSync(cacheFile, 'utf8')); if (j && j.ids && j.lists && typeof j.ids === 'object' && typeof j.lists === 'object') cache = { ids: j.ids, lists: j.lists }; } catch {}
  return cache || (cache = { ids: {}, lists: {} });
}
function cacheSave() {
  if (!cacheFile) return; clearTimeout(saveT);
  saveT = setTimeout(() => { saveT = null; const c = cacheGet(), now = Date.now();
    for (const [k, v] of Object.entries(c.ids)) if (now - v[1] > ID_TTL) delete c.ids[k];
    for (const [k, v] of Object.entries(c.lists)) if (now - v[0] > LIST_TTL) delete c.lists[k];
    const trim = (m, n, at) => { const ks = Object.keys(m); if (ks.length > n) ks.sort((a, b) => at(m[a]) - at(m[b])).slice(0, ks.length - n).forEach(k => delete m[k]); };
    trim(c.ids, MAX_IDS, v => v[1]); trim(c.lists, MAX_LISTS, v => v[0]);
    const tmp = cacheFile + '.tmp'; fs.promises.writeFile(tmp, JSON.stringify(c)).then(() => fs.promises.rename(tmp, cacheFile)).catch(e => log('SteamGridDB: cache not saved', e.message)); }, 2000);
  if (saveT.unref) saveT.unref();
}

class SgError extends Error { constructor(code, msg) { super(msg); this.code = code; } }
async function limited(fn) {
  while (active >= 2) await new Promise(r => queue.push(r)); active++;
  try { return await fn(); } finally { active--; const n = queue.shift(); if (n) n(); }
}

async function api(p, k = key()) {
  if (!k) throw new SgError('nokey', 'No SteamGridDB key');
  if (Date.now() < pausedUntil) throw new SgError('rate', 'SteamGridDB asked us to slow down');
  return limited(async () => {
    let r; try { r = await (fetchFn || net.fetch)(BASE + p, { headers: { Authorization: 'Bearer ' + k, 'User-Agent': UA, Accept: 'application/json' }, signal: AbortSignal.timeout(TIMEOUT), cache: 'no-store' }); }
    catch (e) { throw new SgError('net', /abort|timeout/i.test(e && e.name + ' ' + e.message) ? 'SteamGridDB took too long to answer' : "Couldn't reach SteamGridDB"); }
    if (r.status === 401 || r.status === 403) { if (k === key()) badKey = k; throw new SgError('auth', 'The SteamGridDB key was not accepted'); }
    if (r.status === 429) { const s = Math.min(600, Math.max(30, +(r.headers && r.headers.get && r.headers.get('retry-after')) || 60)); pausedUntil = Date.now() + s * 1000; log('SteamGridDB: rate limited, pausing', s, 's'); throw new SgError('rate', 'SteamGridDB asked us to slow down'); }
    if (r.status === 404) return null;
    if (!r.ok) throw new SgError('net', 'SteamGridDB answered ' + r.status);
    let j; try { j = await r.json(); } catch { throw new SgError('net', 'SteamGridDB sent something unexpected'); }
    if (!j || j.success === false) return null;
    return j.data == null ? null : j.data;
  });
}

async function gameId(game, match) {
  const c = cacheGet(), appid = game && /^\d{1,10}$/.test(String(game.appid || '')) ? String(game.appid) : '';
  const title = String((game && game.title) || '').trim(); if (!appid && !title) return 0;
  const ck = appid ? 'steam:' + appid : 'title:' + title.toLowerCase(), hit = c.ids[ck];
  if (hit && Date.now() - hit[1] < (hit[0] ? ID_TTL : MISS_TTL)) return hit[0];
  let id = 0;
  if (appid) { const d = await api('/games/steam/' + appid); id = d && +d.id || 0; }
  else {

    const names = Array.isArray(game.names) && game.names.length ? game.names.slice(0, 3) : [title];
    for (let i = 0; i < names.length && !id; i++) {
      const d = await api('/search/autocomplete/' + encodeURIComponent(String(names[i]).slice(0, 120)));
      const list = Array.isArray(d) ? d.filter(x => x && x.id && x.name) : [];
      const m = list.length && match ? match(list.map(x => ({ id: x.id, name: String(x.name), year: x.release_date ? new Date(x.release_date * 1000).getUTCFullYear() : 0 })), { ...game, title: String(names[i]) }, i > 0) : null;
      id = m ? +m.id || 0 : 0;
    }
  }
  c.ids[ck] = [id, Date.now()]; cacheSave(); return id;
}

async function grids(id, appid) {
  const c = cacheGet(), ck = (appid ? 'steam:' + appid : id) + '|' + DIMS.join(','), hit = c.lists[ck];
  if (hit && Date.now() - hit[0] < LIST_TTL) return hit[1];
  const q = `?dimensions=${DIMS.join(',')}&styles=${STYLES.join(',')}&nsfw=false&humor=false&epilepsy=false`;
  const d = await api((appid ? '/grids/steam/' + appid : '/grids/game/' + id) + q);

  const okUrl = u => typeof u === 'string' && /^https:\/\/([a-z0-9-]+\.)*steamgriddb\.com\/[^\s"<>]+$/i.test(u) && u.length < 600;
  const list = (Array.isArray(d) ? d : []).filter(g => g && g.id && okUrl(g.url) && !g.nsfw && !g.humor && +g.width > 0 && +g.height > 0 && +g.height >= +g.width)
    .slice(0, 40).map(g => ({ id: +g.id, url: g.url, thumb: okUrl(g.thumb) ? g.thumb : null, w: +g.width, h: +g.height, style: String(g.style || ''), author: String((g.author && g.author.name) || '').slice(0, 40), score: +g.score || 0, mime: String(g.mime || '') }));
  c.lists[ck] = [Date.now(), list]; cacheSave(); return list;
}
const extOf = (u, mime) => { const m = /\.(png|jpe?g|webp)(?:$|\?)/i.exec(u); return m ? '.' + m[1].toLowerCase().replace('jpeg', 'jpg') : /png/.test(mime) ? '.png' : /webp/.test(mime) ? '.webp' : '.jpg'; };

async function posters(game, match) {
  if (!enabled()) return [];
  try {
    const appid = game && /^\d{1,10}$/.test(String(game.appid || '')) ? String(game.appid) : '';
    let list;
    if (appid) list = await grids(0, appid);
    else { const id = await gameId(game, match); if (!id) return []; list = await grids(id); }
    return list.map((g, i) => ({ url: g.url, thumbUrl: g.thumb, ext: extOf(g.url, g.mime), source: 'steamgriddb', type: 'grid', sgId: g.id, w: g.w, h: g.h, style: g.style, styleName: STYLE_N[g.style] || '', author: g.author, rank: i }));
  } catch (e) { if (e.code !== 'nokey') log('SteamGridDB:', e.message); return []; }
}

async function logos(game, match) {
  if (!enabled()) return [];
  try {
    const id = await gameId(game, match); if (!id) return [];
    const c = cacheGet(), ck = id + '|logos', hit = c.lists[ck];
    if (hit && Date.now() - hit[0] < LIST_TTL) return hit[1];
    const d = await api('/logos/game/' + id + '?types=static&nsfw=false&humor=false&epilepsy=false');
    const okUrl = u => typeof u === 'string' && /^https:\/\/([a-z0-9-]+\.)*steamgriddb\.com\/[^\s"<>]+\.png$/i.test(u) && u.length < 600;
    const list = (Array.isArray(d) ? d : []).filter(g => g && okUrl(g.url) && !g.nsfw && !g.humor && +g.width > 0 && +g.height > 0)
      .slice(0, 12).map(g => ({ url: g.url, ext: '.png', w: +g.width, h: +g.height }));
    c.lists[ck] = [Date.now(), list]; cacheSave(); return list;
  } catch (e) { if (e.code !== 'nokey') log('SteamGridDB:', e.message); return []; }
}

async function test(k) {
  k = String(k || '').trim(); if (!k) return { ok: false, error: 'no key' };
  try { await api('/search/autocomplete/' + encodeURIComponent('zelda'), k); if (k === badKey) badKey = ''; return { ok: true }; }
  catch (e) { return { ok: false, error: e.code === 'auth' ? 'not accepted' : e.message }; }
}
module.exports = { init, posters, logos, test, enabled, gameId, grids, DIMS, _t: { cacheGet, reset: () => { cache = null; pausedUntil = 0; badKey = ''; }, paused: () => pausedUntil } };
