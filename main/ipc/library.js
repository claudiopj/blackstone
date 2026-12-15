'use strict';
module.exports = function (CTX) {
const {CONSOLES,alive,app,archive,artstudio,autoCovers,autoManuals,collOpts,convertPdfManuals,fileUrl,fixSpreads,fs,gameFile,gameIdle,handle,idList,libCacheFile,library,log,makeCropper,manualBgWait,manualPagesOf,manualResumeSoon,manualTurn,manualcoll,manuals,manualstudio,modelfind,moreShotsBg,oldReading,oneGame,optimizedPath,path,paths,pdfToPages,renderPdfCover,renderPdfPages,scanOnce,scanSystemAsync,shell,spreads,steamFill,sysList,themes,wiiuManuals,writeAtomic,yieldNow} = CTX;
handle('library:cached', async () => { try { return JSON.parse(await fs.promises.readFile(libCacheFile(), 'utf8')); } catch { return null; } });
handle('library:scan', async (arg) => { const lib = await scanOnce(), json = JSON.stringify(lib); CTX.lastLib = lib; artstudio.forget();


  let same = false; if (arg && arg.ifChanged) { try { same = (await fs.promises.readFile(libCacheFile(), 'utf8')) === json; } catch {} }
  if (!same) writeAtomic(libCacheFile(), json).catch(() => {}); setTimeout(() => autoCovers(lib), 1500); setTimeout(() => steamFill(lib), 2500); setTimeout(() => wiiuManuals(lib), 3500); setTimeout(() => autoManuals(lib), 6000); setTimeout(() => moreShotsBg(lib), 12000); return same ? { unchanged: true } : lib; });
handle('library:list', () => { try { library.setCacheRoot(path.join(app.getPath('userData'), 'library')); return library.list().map(i => ({ id: i.id, kind: i.kind, type: i.type, title: i.title, series: i.series || '', pages: i.pages || 0 })); } catch (e) { log('library', e.message); return []; } });
handle('library:cover', async ({ id, side }) => { const f = await library.cover(id, async (pdf, last) => { const p = await renderPdfCover(pdf, last); return p && p[0] ? Buffer.from(p[0].split(',')[1], 'base64') : null; }, side === 'back' ? 'back' : 'front').catch(e => { log('library cover', e.message); return null; }); if (!f) return null; try { return fileUrl(f) + '?v=' + Math.floor(fs.statSync(f).mtimeMs); } catch { return fileUrl(f); } });
handle('library:pages', async ({ id }) => { const p = await library.pages(id); return p.type === 'pdf' ? { type: 'pdf', url: fileUrl(p.file) } : { type: 'images', urls: p.files.map(fileUrl) }; });
handle('archive:search', ({ text, kind, page, plain }) => archive.search(text, kind === 'guide' ? 'guide' : 'magazine', page, !!plain));
handle('archive:check', ({ ids }) => archive.check(ids));
handle('archive:download', async ({ id, kind, title, series }) => {
  const k = kind === 'guide' ? 'guide' : 'magazine';

  let at = 0, tail = null; const send = (n, t, unit) => { if (alive()) CTX.win.webContents.send('archive:progress', { id, bytes: n, total: t, unit: unit || 'bytes' }); };
  const r = await archive.download(id, k, { title: typeof title === 'string' ? title : '', series: typeof series === 'string' ? series : '' }, (n, t, unit) => { const now = Date.now(); clearTimeout(tail); if (now - at >= 200 || (t && n >= t)) { at = now; send(n, t, unit); } else tail = setTimeout(() => { at = Date.now(); send(n, t, unit); }, 200); }).finally(() => clearTimeout(tail));
  return { existed: r.existed, name: path.basename(r.file), count: r.count || 0 };
});
handle('archive:cancel', ({ id }) => archive.cancel(String(id || '')));
handle('reading:where', () => ({ root: paths.readingRoot(), custom: !!CTX.cfg.ui.readingLibrary, magazines: library.folder('magazine'), guides: library.folder('guide') }));
handle('reading:old', () => oldReading());
handle('reading:import', async ({ root }) => {
  const offer = oldReading().find(o => o.root.toLowerCase() === String(root || '').toLowerCase());
  if (!offer) throw new Error('That folder has no magazines or guides to bring over.');
  if (CTX.readingCopy) throw new Error('Already copying.');
  CTX.readingCopy = { stop: false }; log('Reading: copying', offer.files, 'files from', offer.root, 'to', paths.readingRoot());
  try {
    const r = await paths.copyReading(offer.root, paths.readingRoot(), p => { if (alive()) CTX.win.webContents.send('reading:import', p); }, () => CTX.readingCopy.stop);
    log('Reading: copied', r.copied, 'skipped', r.skipped, 'failed', r.failed, r.lastError || '', r.cancelled ? '(stopped)' : '');
    if (r.copied && alive()) CTX.win.webContents.send('library:changed', { reading: r.copied });
    return r;
  } finally { CTX.readingCopy = null; }
});
handle('reading:importStop', () => { if (CTX.readingCopy) CTX.readingCopy.stop = true; return true; });
handle('library:open', ({ kind }) => { const d = library.folder(kind); fs.mkdirSync(d, { recursive: true }); return shell.openPath(d); });
handle('models:saveOptimized', ({ systemId, kind, bytes }) => {
  if (!['model', 'controller', 'media'].includes(kind)) throw new Error('Unknown model.');
  const t = themes.list([systemId])[systemId], p = t && t[kind]; if (!p) throw new Error('No model.');
  const b = Buffer.from(bytes && bytes.buffer ? new Uint8Array(bytes.buffer, bytes.byteOffset || 0, bytes.byteLength) : bytes || []);
  const st = fs.statSync(p);
  if (b.length < 1024 || b.toString('latin1', 0, 4) !== 'glTF' || b.length >= st.size) throw new Error('Not a usable model.');
  const op = optimizedPath(p, st), dir = path.dirname(op), base = path.basename(p, path.extname(p)).toLowerCase() + '-';
  fs.mkdirSync(dir, { recursive: true });
  try { for (const f of fs.readdirSync(dir)) if (f.toLowerCase().startsWith(base) && path.join(dir, f) !== op) fs.unlinkSync(path.join(dir, f)); } catch {}
  fs.writeFileSync(op + '.tmp', b); fs.renameSync(op + '.tmp', op);
  log('3D model optimized:', systemId, kind, Math.round(st.size / 1048576) + ' MB ->', Math.round(b.length / 1048576) + ' MB');
  return true;
});
handle('manuals:recent', () => manualcoll.recent(30));
handle('manuals:coverage', async () => { const out = []; for (const s of sysList(CONSOLES.map(c => c.id))) { await yieldNow(); out.push(...(await manuals.coverage([s]))); } return out; });
handle('manuals:find', async ({ systemIds }) => {
  systemIds = idList(systemIds);


  if (CTX.findToken) throw new Error('Already searching for manuals.');


  const token = CTX.findToken = { cancelled: false };
  try {
    await manualBgWait(() => { if (alive()) CTX.win.webContents.send('covers:progress', { stage: 'Finishing the background manual download first…' }); });
    if (token.cancelled) return [];
    if (CTX.manualsBusy) throw new Error('Already searching for manuals.');
    CTX.manualsBusy = true;
    try { const list = sysList(systemIds); if (!list.length) throw new Error('Add a games folder first.'); log('Manual search for', systemIds.join(',')); return await manuals.findAll(list, info => { if (alive()) CTX.win.webContents.send('covers:progress', info); }, token); }
    finally { CTX.manualsBusy = false; }
  } finally { if (CTX.findToken === token) CTX.findToken = null; manualResumeSoon(); }
});
handle('models:find', ({ systemId, name, site }) => modelfind.start(systemId, name, site, r => { if (alive()) CTX.win.webContents.send('models:installed', r); }));
handle('manuals:cancel', () => { if (CTX.findToken) CTX.findToken.cancelled = true; return true; });
handle('manuals:download', async ({ choices }) => {

  choices = (Array.isArray(choices) ? choices : []).filter(c => { try { return c && typeof c.id === 'string' && !!gameFile(c.systemId, c.file); } catch { return false; } });
  if (CTX.findToken) throw new Error('Already downloading manuals.');
  const token = CTX.findToken = { cancelled: false };
  try {
  await manualBgWait();
  if (token.cancelled) return [];
  if (CTX.manualsBusy) throw new Error('Already downloading manuals.');
  CTX.manualsBusy = true;
  try {
    const rep = await manuals.downloadChosen(sysList(CONSOLES.map(c => c.id)), choices, info => { if (alive()) CTX.win.webContents.send('covers:progress', info); });
    if (rep.some(x => x.pages === -1)) { if (alive()) CTX.win.webContents.send('covers:progress', { stage: 'Turning PDF manuals into pages…' }); const made = new Map(); await convertPdfManuals(made); rep.forEach(x => { if (x.pages === -1) { x.pages = made.get(x.file) || 0; if (!x.pages) x.error = 'the PDF could not be turned into pages'; } }); }
    try { manuals.noteChosen(choices, rep); } catch {}
    await fixSpreads();
    return rep;
  }
  finally { CTX.manualsBusy = false; }
  } finally { if (CTX.findToken === token) CTX.findToken = null; manualResumeSoon(); }
});
handle('manuals:reject', async ({ systemId, file }) => {
  const gf = gameFile(systemId, file);
  return manualTurn(async () => {
    const key = systemId + '|' + gf.file.toLowerCase(), collSrc = manualcoll.forget(key);

    const r = await manuals.rejectManual(sysList(CONSOLES.map(c => c.id)), systemId, gf.file, { collSrc, tryFirst: (def, sc, g) => manualcoll.fetchFor(def, sc, g, collOpts()),
      progress: info => { if (alive()) CTX.win.webContents.send('covers:progress', info); } });
    const { sc, g } = await oneGame(systemId, gf.file);
    if (r.pdf) r.got = await pdfToPages(sc, g);
    if (r.got && !r.from) { try { await spreads.splitManual(paths.manualDirFor(sc, g.file), paths.artBase(g.file), makeCropper()); } catch (e) { log('Manual spreads', path.basename(g.file), e.message); } }
    if (alive()) CTX.win.webContents.send('library:changed', { manuals: 1 });
    r.pages = await manualPagesOf(systemId, gf.file);
    return r;
  });
});
handle('manuals:repair', async ({ systemId, file }) => {
  const gf = gameFile(systemId, file);
  return manualTurn(async () => {
    const { def, sc, g } = await oneGame(systemId, gf.file), key = systemId + '|' + g.file.toLowerCase();
    if (manualstudio.isLocked(systemId, g.file)) throw new Error('This manual was chosen in Manual Studio: change it there.');
    const had = manualcoll.info(key), c = await manualcoll.fetchFor(def, sc, g, Object.assign(collOpts(), { force: true, skipSrc: had && had.src }));
    let r = c && c.got ? { changed: true, what: 'swapped for the clean scan from ' + c.from } : null;
    if (!r) { const fresh = (await oneGame(systemId, gf.file)).g; r = await manuals.repairInPlace(sc, fresh, { crop: makeCropper(), front: fresh.art && fresh.art.front, sysId: systemId }); }
    if (r.changed && alive()) CTX.win.webContents.send('library:changed', { manuals: 1 });
    if (r.changed) r.pages = await manualPagesOf(systemId, gf.file);
    return r;
  });
});
handle('manuals:check', async () => { CTX.checkStop = false; return manualTurn(async () => {
  const say = d => { try { if (alive()) CTX.win.webContents.send('manuals:check', d); } catch {} }, stop = () => !alive() || CTX.checkStop;
  if (stop()) return { checked: 0, moved: 0, shrunk: 0, got: 0, cancelled: true };
  const locked = (id, f) => manualstudio.isLocked(id, f) || manualstudio.picked(id, f);
  const rc = await manuals.recheck(sysList(CONSOLES.map(c => c.id)), { force: true, cancelled: stop, idle: gameIdle, collInfo: key => manualcoll.info(key), locked,
    progress: p => say({ stage: 'Checking manuals · ' + p.system, done: p.sysDone, total: p.sysTotal, checked: p.checked, moved: p.moved }) });
  let got = 0, coll = 0; const changed = [];
  if (rc.moved && !stop()) {
    say({ stage: 'Looking up the set-aside games…', checked: rc.checked, moved: rc.moved });
    try { coll = await manualcoll.run(sysList(CONSOLES.map(c => c.id)), { renderPdf: (p, size) => renderPdfPages(p, size || 1600, undefined, undefined, true), crop: makeCropper(), cancelled: stop, idle: gameIdle, report: changed, skipSystem: d => manualstudio.prefFor(d.id) !== 'best', locked }); } catch (e) { log('Manual collections failed', e.message); }
    if (!stop()) { try { got = (await manuals.autoFetch(sysList(CONSOLES.map(c => c.id)), { skip: d => d.id === 'wiiu', cancelled: stop, idle: gameIdle, prefFor: id => manualstudio.prefFor(id), locked })).got || 0; } catch (e) { log('Manual search failed', e.message); } }
    if (!stop()) { try { await convertPdfManuals(); await fixSpreads(); } catch (e) { log('Manual pages failed', e.message); } }
  }

  let replaced = 0; const bySys = new Map(); for (const x of rc.list || []) { if (!bySys.has(x.sysId)) bySys.set(x.sysId, new Set()); bySys.get(x.sysId).add(String(x.file).toLowerCase()); }
  for (const [sysId, files] of bySys) { await yieldNow(); const s = sysList([sysId])[0]; if (!s) continue;
    try { for (const g of await scanSystemAsync(s.def, s.cfg)) if (files.has(g.file.toLowerCase()) && g.art && g.art.manual && g.art.manual.length) replaced++; } catch {} }
  if ((rc.moved || rc.shrunk || coll || got) && alive()) CTX.win.webContents.send('library:changed', { onlineManuals: got, manualUpdates: changed });
  log('Check my manuals:', rc.checked, 'looked at,', rc.moved, 'set aside,', replaced, 'replaced,', rc.shrunk || 0, 'made smaller,', got + coll, 'found in all', stop() ? '(cancelled)' : '');
  return { checked: rc.checked, moved: rc.moved, shrunk: rc.shrunk || 0, got: replaced, found: got + coll, cancelled: !!(rc.cancelled || CTX.checkStop) };
}); });
handle('manuals:checkCancel', () => { CTX.checkStop = true; return true; });
};
