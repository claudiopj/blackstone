// (beta.5) Choosing a PC game's cover: Steam, Epic, Quiver and games added by hand (console games have the Art Studio).
// The options: SteamGridDB's posters (with the player's own SteamGridDB key, Settings → Accounts & services), Steam's own
// cover for a Steam game, and a picture of your own. The chosen one is kept as data\pc-covers\<game id>.<ext> and wins over
// every automatic cover (cover(id)); Reset goes back to the automatic one.
// The page may only show local files, so the posters' thumbnails are fetched here into data\pc-cover-cache (by address,
// a few at a time) and handed back as bsfile: addresses. The page only ever names a game id and an option's key: the
// addresses stay here (last options per game).
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const { nativeImage } = require('electron');

let o = { dataDir: '', log: () => {} };
const EXTS = ['jpg', 'png', 'webp'];
const PARTS = new Set(['front', 'back', 'spine', 'disc', 'logo']);
const safeId = id => String(id || '').toLowerCase().replace(/[^a-z0-9._-]+/g, '-').slice(0, 120);
const partOf = p => PARTS.has(String(p || 'front')) ? String(p || 'front') : 'front';
const suf = part => { part = partOf(part); return part === 'front' ? '' : '-' + part; };
const dir = () => path.join(o.dataDir, 'pc-covers'), cacheDir = () => path.join(o.dataDir, 'pc-cover-cache'), backupDir = () => path.join(o.dataDir, 'pc-cover-backup');
const isFile = p => { try { return fs.statSync(p).isFile(); } catch { return false; } };
const sha = s => crypto.createHash('sha1').update(String(s)).digest('hex').slice(0, 24);
const steamArt = (appid, name) => [`https://shared.cloudflare.steamstatic.com/store_item_assets/steam/apps/${appid}/${name}`, `https://cdn.cloudflare.steamstatic.com/steam/apps/${appid}/${name}`]; // (Steam's public store CDN, as steamart.js)
const { isImageBuf: isImg } = require('./imgcheck'); // (beta.10: PNG / JPEG / WebP / GIF / BMP / AVIF by its first bytes)
const extOf = (u, buf) => { if (buf && buf[0] === 0x89 && buf[1] === 0x50) return 'png'; if (buf && buf.slice(8, 12).toString() === 'WEBP') return 'webp'; const m = /\.(png|webp|jpe?g)(?:$|\?)/i.exec(String(u || '')); return m ? m[1].toLowerCase().replace('jpeg', 'jpg') : 'jpg'; };

function init(opts) { o = Object.assign(o, opts || {}); }

// the chosen cover of a game, or null
function cover(id, part = 'front') { const b = path.join(dir(), safeId(id) + suf(part)); for (const e of EXTS) if (isFile(b + '.' + e)) return b + '.' + e; return null; }
function clear(id, part) {
  const parts = part ? [partOf(part)] : ['front', 'back', 'spine', 'disc', 'logo'];
  for (const p of parts) { const b = path.join(dir(), safeId(id) + suf(p)); for (const e of EXTS) { try { fs.unlinkSync(b + '.' + e); } catch {} } }
}
async function save(id, buf, ext, part = 'front') {
  fs.mkdirSync(dir(), { recursive: true }); part = partOf(part); ext = String(ext || '').toLowerCase().replace(/^\./, '').replace('jpeg', 'jpg'); if (!EXTS.includes(ext)) ext = 'jpg';
  const cur = cover(id, part);
  if (cur) { try { fs.mkdirSync(backupDir(), { recursive: true }); await fs.promises.copyFile(cur, path.join(backupDir(), safeId(id) + suf(part) + path.extname(cur).toLowerCase() || '.bak')); } catch {} }
  const dest = path.join(dir(), safeId(id) + suf(part) + '.' + ext), tmp = dest + '.tmp';
  await fs.promises.writeFile(tmp, buf); clear(id, part); await fs.promises.rename(tmp, dest); return dest;
}
function undo(id, part = 'front') {
  part = partOf(part);
  let bak = null;
  try { for (const e of EXTS) { const p = path.join(backupDir(), safeId(id) + suf(part) + '.' + e); if (isFile(p)) { bak = p; break; } } } catch {}
  if (!bak) return null;
  const dest = path.join(dir(), safeId(id) + suf(part) + path.extname(bak).toLowerCase());
  fs.copyFileSync(bak, dest);
  for (const e of EXTS) { const p = path.join(dir(), safeId(id) + suf(part) + '.' + e); if (p !== dest) try { fs.unlinkSync(p); } catch {} }
  try { fs.unlinkSync(bak); } catch {}
  return dest;
}

// a thumbnail, fetched once into the cache (three at a time); null when it couldn't be fetched
let slots = 3; const waiting = [];
async function slot(fn) { if (slots > 0) slots--; else await new Promise(r => waiting.push(r)); try { return await fn(); } finally { const n = waiting.shift(); if (n) n(); else slots++; } }
async function thumb(url, logo) {
  if (!url) return null;
  const f = path.join(cacheDir(), sha(url + '|v2|' + (logo ? 'logo' : 'cover')));
  for (const e of EXTS) if (isFile(f + '.' + e)) return f + '.' + e;
  // (beta.10) only a picture is kept, and through a temp name: a cached thumbnail is trusted whenever it's there
  return slot(async () => { let b = await o.fetchImage(url); if (!b || !isImg(b)) return null;
    try { let im = nativeImage.createFromBuffer(b); const sz = im && !im.isEmpty() ? im.getSize() : null;
      if (sz && (sz.width > 600 || sz.height > 600)) { im = im.resize(sz.width >= sz.height ? { width: 600, quality: 'good' } : { height: 600, quality: 'good' }); b = logo ? im.toPNG() : im.toJPEG(88); } } catch {}
    fs.mkdirSync(cacheDir(), { recursive: true }); const p = f + '.' + (logo ? 'png' : extOf(url, b)), tmp = p + '.tmp';
    try { await fs.promises.writeFile(tmp, b); await fs.promises.rename(tmp, p); } catch (e) { await fs.promises.unlink(tmp).catch(() => {}); o.log('PC cover: thumbnail not saved', e.message); return null; } return p; });
}

// the options for one game: { list: [{ key, thumb, source, label, sub }], sgdb: has a SteamGridDB key, current: chosen? }
const last = new Map(); // "id|part" -> { key -> full address }
const optCache = new Map();
const coversMod = () => { try { return require('./covers'); } catch { return null; } };
let lbPlat = null, lbPlatAt = 0;
function lbPlatform() {
  const cov = coversMod(); if (!cov || !cov.readyIndex) return null;
  const idx = cov.readyIndex(); if (!idx) return null;
  if (!lbPlat || Date.now() - lbPlatAt > 600000) { const m = new Map(); for (const g of (idx.games['Windows'] || [])) m.set(g.n, g); lbPlat = { idx, m }; lbPlatAt = Date.now(); }
  return lbPlat;
}
function anyIndex() {
  const cov = coversMod(); if (!cov || !cov.readyIndex || !cov.LAUNCHBOX) return null;
  const idx = cov.readyIndex(); if (!idx) return null;
  return { idx, cov };
}
async function options(game, part = 'front') {
  part = partOf(part);
  const id = String(game.id), keys = {}, list = [], lk = id + '|' + part;
  const ck = lk + '|' + (game.title || '') + '|' + (game.term ? 1 : 0);
  const hit = optCache.get(ck); if (hit && Date.now() - hit.at < 600000) { last.set(lk, hit.keys); return { ...hit.res, list: hit.res.list.slice() }; }
  const mine = cover(id, part); if (mine) list.push({ key: 'current', thumb: o.fileUrl(mine), source: 'yours', label: 'Your choice now', sub: 'Chosen before' });
  if (part === 'front') {
    if (game.appid) { const s = o.steamCover(game.appid); if (s) { keys.steam = { file: s }; list.push({ key: 'steam', thumb: o.fileUrl(s), source: 'steam', label: "Steam's cover", sub: 'From your Steam library', dl: { file: s } }); } }
    // (beta.9) with no key at all: Steam's official cover from its public store (no account): a Steam game's own when Steam
    // hasn't kept it on this PC, and for any other game the Steam games of that name (the player picks: a name can be shared)
    try {
      const apps = game.appid ? (keys.steam ? [] : [{ id: String(game.appid), name: '' }]) : (o.steamSearch ? await o.steamSearch(game.title, !game.term) : []);
      const got = await Promise.all(apps.map(async (a, i) => ({ a, i, t: await thumb(steamArt(a.id, 'library_600x900.jpg')[0]) || await thumb(steamArt(a.id, 'library_600x900.jpg')[1]) })));
      for (const { a, i, t } of got) { if (!t) continue; const k = 'st' + i; keys[k] = { urls: [...steamArt(a.id, 'library_600x900_2x.jpg'), ...steamArt(a.id, 'library_600x900.jpg')] };
        list.push({ key: k, thumb: o.fileUrl(t), source: 'steamstore', label: "Steam's cover", sub: a.name ? `${a.name} on Steam` : "From Steam's store", dl: { url: steamArt(a.id, 'library_600x900_2x.jpg')[0] } }); }
    } catch (e) { o.log('PC cover: Steam store', e.message); }
  }
  const sgdb = !!(o.steamgrid && o.steamgrid.enabled && o.steamgrid.enabled());
  if (sgdb) {
    if (part === 'logo') {
      let logos = [];
      try { logos = await o.steamgrid.logos(game.appid ? { appid: game.appid, title: game.title } : { title: game.title, names: [game.title] }, o.match); } catch (e) { o.log('PC cover: SteamGridDB logos', e.message); }
      const got = await Promise.all(logos.slice(0, 24).map(async (p, i) => ({ p, i, t: await thumb(p.thumb || p.url, true) })));
      for (const { p, i, t } of got) { if (!t) continue; const k = 'sg' + i; keys[k] = { url: p.url }; list.push({ key: k, thumb: o.fileUrl(t), source: 'steamgriddb', label: 'SteamGridDB · Logo', sub: p.author ? 'by ' + p.author : '', dl: { url: p.url } }); }
    } else if (part === 'front') {
      let posters = [];
      try { posters = await o.steamgrid.posters(game.appid ? { appid: game.appid, title: game.title } : { title: game.title, names: [game.title] }, o.match); } catch (e) { o.log('PC cover: SteamGridDB', e.message); }
      const got = await Promise.all(posters.slice(0, 24).map(async (p, i) => ({ p, i, t: await thumb(p.thumbUrl || p.url) })));
      for (const { p, i, t } of got) { if (!t) continue; const k = 'sg' + i; keys[k] = { url: p.url }; list.push({ key: k, thumb: o.fileUrl(t), source: 'steamgriddb', label: p.styleName ? `SteamGridDB · ${p.styleName}` : 'SteamGridDB', sub: p.author ? 'by ' + p.author : '', dl: { url: p.url } }); }
    }
  }
  if (part !== 'front' || !game.term) {
    try {
      const cov = coversMod();
      if (cov && cov.LAUNCHBOX && cov.LAUNCHBOX.pc) {
        const name = game.title || '';
        const typeMap = { front: ['Box - Front', 'Box - Front - Reconstructed', 'Fanart - Box - Front'], back: ['Box - Back', 'Box - Back - Reconstructed', 'Fanart - Box - Back'], spine: ['Box - Spine', 'Box - Full'], disc: ['Disc', 'Cart - Front', 'Fanart - Disc', 'Fanart - Cart - Front'], logo: ['Clear Logo'] };
        const types = typeMap[part] || [];
        const seen = new Set();
        let n = 0;
        const collect = async (imgs, platLabel) => {
          for (const t of types) for (const im of imgs) {
            if (im.type !== t || !im.file) continue;
            const url = 'https://images.launchbox-app.com/' + im.file.split('/').map(encodeURIComponent).join('/');
            if (seen.has(url)) continue; seen.add(url);
            const k = 'lb' + (n++);
            keys[k] = { url, cut: t === 'Box - Full' ? part : null };
            const base = t === 'Box - Full' ? `LaunchBox · ${part} (from full box)` : `LaunchBox · ${t.replace('Box - ', '').replace('Fanart - ', 'Fan art ')}`;
            list.push({ key: k, thumb: o.fileUrl(await thumb(url, part === 'logo')) || o.fileUrl(mine || ''), source: 'launchbox', label: platLabel ? `${base} · ${platLabel}` : base, sub: im.region || '', dl: { url } });
            if (n >= 18) break;
          }
        };
        const plat = lbPlatform(); let g0 = null; let imgs = [];
        if (plat) { g0 = plat.m.get(cov.norm ? cov.norm(name) : String(name).toLowerCase()); if (!g0) { try { g0 = cov.launchboxMatch(plat.idx, 'pc', { title: name }); } catch {} } imgs = g0 ? (plat.idx.images[g0.id] || []) : []; }
        await collect(imgs, '');
        if (!n) {
          const any = anyIndex();
          if (any) {
            const key = cov.norm ? cov.norm(name) : String(name).toLowerCase();
            for (const platName of new Set(Object.values(any.cov.LAUNCHBOX))) {
              const list = any.idx.games[platName] || [];
              for (const g of list) {
                const k2 = any.cov.norm ? any.cov.norm(g.n) : String(g.n || '').toLowerCase();
                if (k2 === key) await collect(any.idx.images[g.id] || [], platName);
              }
              if (n >= 18) break;
            }
          }
        }
      }
    } catch (e) { o.log('PC cover: LaunchBox', e.message); }
  }
  last.set(lk, keys);
  const res = { list, sgdb, current: !!mine, part };
  optCache.set(ck, { at: Date.now(), keys, res });
  if (optCache.size > 40) { let oldest = null; for (const [k, v] of optCache) if (!oldest || v.at < oldest.v.at) oldest = { k, v }; if (oldest) optCache.delete(oldest.k); }
  return res;
}
// use one of the last options (by key) as the game's cover
async function use(id, key, part = 'front') {
  part = partOf(part);
  id = String(id); const lk = id + '|' + part; const k = (last.get(lk) || {})[String(key || '')]; if (!k) throw new Error('That cover isn\'t in the list any more. Open the picker again.');
  let buf = null, ext = 'jpg';
  if (k.file) { buf = await fs.promises.readFile(k.file); ext = extOf(k.file, buf); }
  else if (k.url || k.urls) { const us = k.urls || [k.url]; let u = null; for (const x of us) { buf = await o.fetchImage(x); if (buf && isImg(buf)) { u = x; break; } buf = null; } // (the sharpest first: Steam's 2x cover, then its 1x; beta.10: an error page is never the cover)
    if (!buf) throw new Error("Couldn't download that cover. Check the connection and try again."); ext = extOf(u, buf); }
  if (k.cut) {
    try {
      const cov = coversMod();
      const tmp = path.join(dir(), `.pc-${process.pid}-${Date.now()}.${ext}`);
      await fs.promises.mkdir(dir(), { recursive: true }); await fs.promises.writeFile(tmp, buf);
      const cutBuf = k.cut === 'back' ? (cov && cov.cutBack ? await cov.cutBack(tmp, 'pc') : null) : (cov && cov.cutSpine ? await cov.cutSpine(tmp, 'pc') : null);
      await fs.promises.unlink(tmp).catch(() => {});
      if (cutBuf && cutBuf.length > 1500) { buf = cutBuf; ext = 'jpg'; }
    } catch (e) { o.log('PC cover: cut failed', e.message); }
  }
  const dest = await save(id, buf, ext, part); o.log('PC cover chosen:', id, part, key.startsWith('sg') ? 'SteamGridDB' : key.startsWith('st') ? "Steam's store" : key.startsWith('lb') ? 'LaunchBox' : 'file'); return dest;
}
// a picture of your own (a file the player picked in the dialog)
async function own(id, file, part = 'front') {
  part = partOf(part);
  const ext = String(path.extname(file)).slice(1).toLowerCase().replace('jpeg', 'jpg'); if (!EXTS.includes(ext)) throw new Error('Pick a JPG, PNG or WebP picture.');
  const st = await fs.promises.stat(file); if (st.size > 25e6) throw new Error('That picture is too big (over 25 MB).');
  return save(String(id), await fs.promises.readFile(file), ext, part);
}

module.exports = { init, cover, options, use, own, undo, save, reset: (id, part) => clear(String(id), part) };
