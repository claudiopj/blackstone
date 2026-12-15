'use strict';
module.exports = function (CTX) {
const {CONSOLES,alive,applyCfg,commercials,crypto,fileUrl,gameFile,gameIdle,handle,log,openTrailer,path,previewOk,previewOpts,previewWarm,previews,scanSystemAsync,sysList,trailerChoice,trailerFind,trailerGame,trailersInit,uiQuiet,url,ytBounds,ytEnsure,ytLoad,ytStop,ytclips} = CTX;
handle('tv:scan', async () => { if (CTX.tvScanning) return false; CTX.tvScanning = true;
  try { const games = [];

    if (CTX.lastLib) { for (const s of CTX.lastLib) if (s && s.kind === 'console' && Array.isArray(s.games)) s.games.forEach(g => { if (g && g.kind !== 'steam') games.push({ sysId: s.id, file: g.file, title: g.title }); }); }
    else for (const { def, cfg: sc } of sysList(CONSOLES.map(c => c.id))) { let gs = []; try { gs = await scanSystemAsync(def, sc); } catch {} gs.forEach(g => games.push({ sysId: def.id, file: g.file, title: g.title })); }
    const n = await commercials.scan(games, { cancelled: () => !alive(), idle: async () => { await uiQuiet(); await gameIdle(); } }); if (n && alive()) CTX.win.webContents.send('tv:found', { n }); return true; }
  catch (e) { log('TV ads scan', e.message); return false; } finally { CTX.tvScanning = false; } });
handle('tv:list', () => commercials.list());
handle('tv:adFor', ({ systemId, file }) => commercials.adFor(String(systemId || ''), String(file || '')));
handle('tv:local', async ({ ad }) => { const k = ad && typeof ad.key === 'string' ? ad.key : ''; const real = k && commercials.list().find(a => a.key === k); const f = real ? await commercials.local(real) : null; return f ? fileUrl(f) : null; });
handle('trailer:open', ({ url, title }) => openTrailer(String(url || ''), String(title || '')));
handle('trailer:ytSearch', async ({ title, sysId, sysName, n, force } = {}) => {
  const t = String(title || '').replace(/\s+/g, ' ').trim().slice(0, 120);
  if (!t) return [];
  const ids = await ytclips.searchList(t, String(sysId || 'pc'), String(sysName || 'PC'), Math.max(1, Math.min(30, +n || 6)), !!force);
  return ids.slice(0, 30).map(id => ({ id, title: ytclips.titleKnown(id) || '', thumb: 'https://i.ytimg.com/vi/' + id + '/mqdefault.jpg' }));
});
handle('trailer:ytSet', ({ id, url } = {}) => {
  const key = String(id || '').slice(0, 2048); if (!key) throw new Error('No game.');
  const m = /(?:[?&]v=|youtu\.be\/|\/embed\/)([\w-]{6,20})/.exec(String(url || ''));
  if (!m) throw new Error('That is not a YouTube link.');
  const video = 'https://www.youtube.com/watch?v=' + m[1];
  const games = { ...(CTX.cfg.games || {}) }, cur = { ...(games[key] || {}) };
  delete cur.video; cur.trailer = 'yt:' + m[1]; games[key] = cur;
  applyCfg({ ...CTX.cfg, games });
  log('Trailer set from YouTube:', key, m[1]);
  return { ok: true, video };
});
handle('preview:find', async ({ systemId, file, title, id, youtube }) => {
  if ((CTX.cfg.ui.previews || 'off') === 'off') return null;
  let r = null;

  if (systemId && file && trailerChoice(systemId, file) && CONSOLES.some(c => c.id === systemId)) return trailerFind({ systemId, file, title, youtube });
  if (systemId && file) {
    const def = CONSOLES.find(c => c.id === systemId); const { sc } = gameFile(systemId, file);
    const f = def ? previews.findFile(def, sc, { file, title }, previewOpts(sc)) : null;
    if (f) { previewOk.add(path.resolve(f).toLowerCase()); return { type: 'file', url: fileUrl(f) }; }
  }
  const m = /^steam-(\d+)$/.exec(String(id || ''));
  if (m) { const f = await previews.steamClip(m[1]); if (f) return { type: 'file', url: fileUrl(f), steam: true }; }


  if (systemId && file && CONSOLES.some(c => c.id === systemId)) return trailerFind({ systemId, file, title, youtube });
  let yid = youtube ? previews.youtubeId(youtube) : null;



  const def0 = systemId ? CONSOLES.find(c => c.id === systemId) : null, sysName = def0 ? def0.name : '';
  const clipsOn = CTX.cfg.ui.previewClips !== false && ytclips.supported() && ytclips.helperState().have;
  const tell = (pid, c, dead) => { if (alive()) CTX.win.webContents.send('preview:clip', c ? { id: pid, url: fileUrl(c) } : { id: pid, none: true, gone: !!dead }); };
  if (clipsOn && def0 && title && (!yid || ytclips.gone(yid))) {
    const known = ytclips.searchKnown(title, systemId);
    if (known) yid = known;
    else if (known === null) return null;
    else { const pid = yid || 's' + crypto.createHash('sha1').update(systemId + '|' + title).digest('hex').slice(0, 11);
      ytclips.clipFromSearch(title, systemId, sysName).then(x => tell(pid, x && x.file), () => tell(pid, null)); return { type: 'pending', id: pid }; }
  }


  if (yid && CTX.cfg.ui.previewClips !== false && ytclips.supported()) {
    const f = ytclips.cached(yid); if (f) return { type: 'file', url: fileUrl(f), yt: yid };

    if (ytclips.helperState().have) { const vid = yid; ytclips.clip(vid).then(async c => { if (!c && ytclips.gone(vid) && def0 && title) { const x = await ytclips.clipFromSearch(title, systemId, sysName); c = x ? x.file : null; } tell(vid, c, !c && ytclips.gone(vid)); }).catch(() => tell(vid, null)); if (CTX.cfg.ui.previewYoutube !== false) r = { type: 'youtube', id: yid, pending: true }; else r = { type: 'pending', id: yid }; return r; }
  }
  if (CTX.cfg.ui.previewYoutube !== false && yid) r = { type: 'youtube', id: yid };
  return r;
});
handle('preview:warm', list => {
  if ((CTX.cfg.ui.previews || 'off') === 'off' || !Array.isArray(list)) return false;
  for (const o of list.slice(0, 3)) previewWarm(o || {}).catch(() => {});
  return true;
});
handle('trailer:choices', async ({ systemId, file, title, youtube } = {}) => {
  gameFile(systemId, file); if (!CONSOLES.some(c => c.id === systemId)) throw new Error('Unknown console.');
  return trailersInit().choices(trailerGame({ systemId, file, title, youtube }));
});
handle('trailer:set', ({ systemId, file, choice } = {}) => {
  gameFile(systemId, file); if (!CONSOLES.some(c => c.id === systemId)) throw new Error('Unknown console.');
  const v = trailersInit().parseChoice(choice, previews.youtubeId); if (v == null) throw new Error('That isn\'t a YouTube link.');
  const key = systemId + ':' + file, games = { ...(CTX.cfg.games || {}) }, cur = { ...(games[key] || {}) };
  if (v) cur.trailer = v; else delete cur.trailer;
  if (Object.keys(cur).length) games[key] = cur; else delete games[key];
  applyCfg({ ...CTX.cfg, games }); log('Trailer chosen:', systemId, v ? v.split(':')[0] : 'automatic');
  return { ok: true, choice: v };
});
handle('ytclip:status', () => ytclips.status());
handle('ytclip:helper', async () => { const ok = await ytclips.getHelper(p => { if (alive()) CTX.win.webContents.send('ytclip:progress', { pct: p }); }); if (alive()) CTX.win.webContents.send('ytclip:progress', { done: true, ok }); return ok; });
handle('ytclip:clear', () => { ytclips.clear(); return true; });
handle('preview:clipAudio', async ({ url } = {}) => {
  const u = String(url || ''); if (!u.startsWith('bsfile://local/')) return null;
  let f; try { f = decodeURIComponent(u.slice(15).split('?')[0]); } catch { return null; }
  const st = previews.steamIdOf(f); if (st) { const a = await previews.steamAudio(st); return { clip: true, url: a ? fileUrl(a) : null }; }
  const id = ytclips.idOfClip(f); if (!id) return { clip: false };
  const a = await ytclips.audio(id); return { clip: true, url: a ? fileUrl(a) : null };
});
handle('preview:yt', ({ id, rect, muted }) => {
  if (!alive() || !/^[\w-]{6,20}$/.test(String(id || '')) || !rect) return false;
  const v = ytEnsure(); CTX.ytWant = id; v.setBounds(ytBounds(rect)); v.setVisible(true);
  ytLoad(v.webContents, id, { preview: true, muted: muted !== false }).catch(() => {});
  return true;
});
handle('preview:ytMove', ({ rect, show }) => { if (!CTX.ytView || CTX.ytView.webContents.isDestroyed() || !CTX.ytWant) return; if (rect) CTX.ytView.setBounds(ytBounds(rect)); CTX.ytView.setVisible(show !== false); });
handle('preview:ytStop', () => ytStop());
handle('preview:count', async () => {
  previews.forget(); const out = []; let total = 0;
  for (const def of CONSOLES) { const sc = CTX.cfg.systems[def.id]; if (!sc || sc.enabled === false || !(sc.romDirs || []).length) continue;
    await new Promise(r => setImmediate(r)); let games = []; try { games = await scanSystemAsync(def, sc); } catch {}
    const n = previews.countFiles(def, sc, games, previewOpts(sc)); if (n) out.push({ id: def.id, name: def.name, n, of: games.length }); total += n; }
  return { total, systems: out, steamBytes: previews.steamSize(), clips: ytclips.status() };
});
handle('preview:clearSteam', () => { previews.clearSteam(); return true; });
};
