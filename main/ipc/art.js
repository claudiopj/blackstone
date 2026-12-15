'use strict';
module.exports = function (CTX) {
const {CONSOLES,alive,artBump,artstudio,covers,fileUrl,fs,gameFile,handle,log,openDialog,path,paths,pccovers,setArtLock} = CTX;
handle('art:choose', async ({ id }) => {
  const m = /^([a-z0-9]+):(.+)$/i.exec(String(id || '')), def = m && CONSOLES.find(c => c.id === m[1]), sc = def && CTX.cfg.systems[def.id];
  if (!def || !sc) throw new Error('Box art can only be changed for console games.');
  const file = gameFile(def.id, m[2]).file;
  const r = await openDialog(alive() ? CTX.win : undefined, { title: 'Choose box art', properties: ['openFile'], filters: [{ name: 'Images', extensions: ['jpg', 'jpeg', 'png', 'webp'] }] });
  if (r.canceled || !r.filePaths || !r.filePaths[0]) return { ok: false, canceled: true };
  const src = r.filePaths[0], ext = path.extname(src).slice(1).toLowerCase();
  if (!['jpg', 'jpeg', 'png', 'webp'].includes(ext)) throw new Error('Pick a JPG, PNG or WebP image.');
  const dir = paths.artDirFor(sc, file), base = paths.artBase(file);
  await fs.promises.mkdir(dir, { recursive: true });
  const dest = path.join(dir, `${base}.${ext}`), same = path.resolve(dest).toLowerCase() === path.resolve(src).toLowerCase();



  await artstudio.serial(def.id, file, async () => {
    const tmp = path.join(dir, `${base}.incoming-pick.${ext}`); if (same) { await covers.placeArt(dir, base, '', dest, '.' + ext, 'own');  } else {
      try { await fs.promises.copyFile(src, tmp); } catch (e) { await fs.promises.unlink(tmp).catch(() => {}); throw e; }
      try { await covers.placeArt(dir, base, '', tmp, '.' + ext, 'own'); } catch (e) { await fs.promises.unlink(tmp).catch(() => {}); throw e; } }
    artBump(dest);
    setArtLock(def.id, file, 'front', { look: 'exact', key: 'chosen', at: Date.now() });
  });
  artstudio.forget(def.id);
  log('Box art: set', dest);
  if (alive()) CTX.win.webContents.send('library:changed', { artChosen: 1 });
  return { ok: true };
});
handle('art:studio', () => artstudio.studio());
handle('art:games', async a => {
  if (a && (a.kind === 'pc' || a.kind === 'custom')) {
    const list = artstudio.pcGamesFor(a.kind) || [];
    return list.map(g => {
      const id = String(g.id || '');
      const art = {};
      for (const p of ['front', 'back', 'spine', 'disc', 'logo']) { const f = pccovers.cover(id, p); if (f) art[p] = fileUrl(f); }
      return { file: id, title: g.title || '', art, lock: {} };
    });
  }
  const t0 = Date.now(), r = await artstudio.games(a), ms = Date.now() - t0; if (ms > 3000) log('Art games list slow:', a && a.systemId, ms, 'ms'); return r;
});
handle('art:style', a => artstudio.setStyle(a));
handle('art:cands', a => artstudio.cands(a));
handle('art:use', a => artstudio.use(a));
handle('art:mix', a => artstudio.mix(a));
handle('art:undo', a => artstudio.undo(a));
handle('art:sets', a => artstudio.sets(a));
handle('art:useSet', a => artstudio.useSet(a));
handle('art:undoSet', a => artstudio.undoSet(a));
handle('art:cancel', a => artstudio.cancel(a));
handle('art:lock', a => artstudio.lockGame(a));
handle('art:own', a => artstudio.own(a));
handle('art:release', a => artstudio.release(a));
handle('art:refreshIndex', () => { if (!CTX.artRefreshing && CTX.coversBusy && !covers.isPaused('auto')) throw new Error('Box art is downloading right now. Try again when it finishes.'); if (!CTX.artRefreshing) CTX.artRefreshing = covers.refreshIndex(p => { if (alive()) CTX.win.webContents.send('art:indexProgress', p); }).then(() => { artstudio.forget(); return covers.indexInfo(); }).finally(() => { CTX.artRefreshing = null; }); return CTX.artRefreshing; });
handle('art:refreshCancel', () => ({ cancelled: covers.cancelRefresh() }));
handle('art:indexInfo', () => covers.indexInfo());
handle('art:index', () => { if (!CTX.artIndexing && CTX.coversBusy && !covers.isPaused('auto')) throw new Error('Box art is downloading right now: it builds the index too. Try again when it finishes.'); if (!CTX.artIndexing) CTX.artIndexing = covers.buildIndex(info => { if (alive()) CTX.win.webContents.send('covers:progress', info); }).then(() => { artstudio.forget(); return { index: covers.indexState() }; }).finally(() => { CTX.artIndexing = null; }); return CTX.artIndexing; });
};
