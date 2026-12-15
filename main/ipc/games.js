'use strict';
module.exports = function (CTX) {
const {APPS,CONSOLES,GAME_THEME_EXTS,RA_CORE_NAME,STORE_NAME,addgames,alive,app,applyCfg,artBump,artOpts,artstudio,autoPause,busyCheck,closeGame,config,coverWhileStarting,covers,coversForGame,dialog,dolphin,emuMadeFor,emuPath,emucfg,emusetup,fileUrl,fs,gameEmuOverride,gameFile,gameThemeDir,gameThemeFile,gameThemeSafe,gamewatch,handle,historyTrack,homemenu,idList,launchGameNow,launchTrainerForId,launcher,linux,linuxpad,log,nx2,onExit,openDialog,path,paths,pcCoverBump,pcCoverChanged,pcGameOf,pcTitleOf,pccovers,pcgames,persistCfg,racores,refreshGameArt,rocket,rommFetch,rommOn,rpcs3Exe,rpcs3troph,scanOnce,seamless,shell,spawn,steamdeck,sw2Added,sw2BuildList,sw2Roots,sysList,taskbarHide,taskbarShow,titleIdOf,watchPad,wiimote,xeniaExe,xeniaach,yieldNow} = CTX;
handle('covers:pause', () => { CTX.coversGamePaused = false; return { ok: autoPause(true) }; });
handle('covers:resume', () => ({ ok: autoPause(false) }));
handle('games:scanFolder', ({ root }) => { const r = addgames.scanFolder(String(root || '')); return { ...r, games: r.games.map(g => ({ ...g, title: g.title })) }; });
handle('games:titleFor', ({ exes }) => (Array.isArray(exes) ? exes : []).slice(0, 500).map(e => ({ exe: String(e), title: addgames.titleFor(String(e)) })));
handle('playnite:find', ({ dir } = {}) => process.platform === 'win32' ? addgames.find(dir ? String(dir) : '') : null);
handle('playnite:plan', async ({ dir } = {}) => {
  const found = addgames.find(dir ? String(dir) : ''); if (!found) throw new Error('Playnite wasn\'t found. Choose its folder (the one with Playnite.DesktopApp.exe).');
  const p = addgames.plan(await addgames.read(found), found); CTX.pnPlan = p; return { ...p, app: found.app, portable: found.portable };
});
handle('games:emuIn', ({ dir, systemId }) => {
  const def = CONSOLES.find(c => c.id === systemId); if (!def || !dir) return null; const names = new Set((def.exeNames || []).map(n => n.toLowerCase())); let hit = null;
  const walk = (d, left) => { if (hit) return; let ents = []; try { ents = fs.readdirSync(d, { withFileTypes: true }); } catch { return; }
    for (const e of ents) { if (hit) return; const p = path.join(d, e.name); if (e.isFile() && names.has(e.name.toLowerCase())) hit = p; else if (e.isDirectory() && left > 0) walk(p, left - 1); } };
  walk(String(dir), 2); return hit;
});
handle('games:covers', async ({ items }) => {
  const ok = new Set(CTX.pnPlan ? CTX.pnPlan.pc.flatMap(g => [g.cover, g.bg]).filter(Boolean).map(f => path.resolve(f).toLowerCase()) : []); let n = 0;
  const slug = s => String(s || '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 60) || 'game';
  for (const it of (Array.isArray(items) ? items : []).slice(0, 2000)) { const f = it && String(it.file || ''); if (!f || !ok.has(path.resolve(f).toLowerCase())) continue;
    try { await pccovers.own('custom-' + slug(it.id), f); pcCoverBump('custom-' + slug(it.id)); n++; } catch (e) { log('Imported cover', e.message); } }
  if (n) { CTX.scanCfg = null; if (alive()) CTX.win.webContents.send('library:changed', { pcCover: 1 }); } return n;
});
handle('game:emulator', async ({ id }) => {
  const m = /^([a-z0-9]+):(.+)$/i.exec(String(id || '')), def = m && CONSOLES.find(c => c.id === m[1]);
  if (!def) throw new Error('Only console games can have their own emulator.');
  const { sc } = gameFile(def.id, m[2]), file = m[2], cur = gameEmuOverride(def.id, file), tid = titleIdOf(def.id, file);
  const shelfExe = paths.expand(sc.emulator || ''), name = p => path.basename(path.dirname(p)) || path.basename(p);
  const made = [...new Set([shelfExe, ...(CTX.cfg.emuSeen || []).map(paths.expand)])].filter(p => p && p !== cur && emuMadeFor(p, tid) && paths.isFile(p));
  const sugg = made.find(p => p !== shelfExe) || '';
  const buttons = ['Choose an emulator…'], acts = ['pick'];
  if (sugg) { buttons.push(`Use ${name(sugg)} (made for this game)`); acts.push('sugg'); }
  if (cur) { buttons.push(`Use the shelf's ${def.emulatorName}`); acts.push('default'); }
  buttons.push('Cancel'); acts.push('cancel');
  const detail = (cur ? `This game runs in:\n${cur}` : `This game runs in the shelf's ${def.emulatorName}:\n${shelfExe || '(not set up)'}`) + '\n\nPick a different build just for this game, e.g. a fork tuned for it.';
  const r = await dialog.showMessageBox(alive() ? CTX.win : undefined, { type: 'question', title: 'Emulator for this game', message: 'Which emulator should this game use?', detail, buttons, defaultId: 0, cancelId: buttons.length - 1, noLink: true });
  const act = acts[r.response] || 'cancel'; let exe = '';
  if (act === 'cancel') return { ok: false, canceled: true, games: CTX.cfg.games };
  if (act === 'pick') { const f = await openDialog(alive() ? CTX.win : undefined, { title: `Emulator for this game (${def.emulatorName} or a build of it)`, defaultPath: cur || shelfExe || undefined, properties: ['openFile'], filters: linux.isLinux ? undefined : [{ name: 'Programs', extensions: ['exe'] }, { name: 'All files', extensions: ['*'] }] }); if (f.canceled || !f.filePaths || !f.filePaths[0]) return { ok: false, canceled: true, games: CTX.cfg.games }; exe = f.filePaths[0]; }
  if (act === 'sugg') exe = sugg;
  const games = { ...(CTX.cfg.games || {}) };
  if (act === 'default' || (exe && path.resolve(exe).toLowerCase() === path.resolve(shelfExe || '.').toLowerCase())) { const o = { ...(games[id] || {}) }; delete o.emulator; if (Object.keys(o).length) games[id] = o; else delete games[id]; } else games[id] = { ...(games[id] || {}), emulator: exe };
  applyCfg({ ...CTX.cfg, games });
  log('Game emulator:', id, '→', games[id] ? games[id].emulator : 'shelf default');
  return { ok: true, games: CTX.cfg.games };
});
handle('sw2:addBuild', async ({ exe } = {}) => {
  if (typeof exe !== 'string' || !exe || exe.length > 1024 || !paths.isFile(exe)) throw new Error('That file was not found.');
  if (process.platform === 'win32' && !/\.exe$/i.test(exe)) throw new Error('Choose the emulator\'s program (.exe).');
  const low = p => path.resolve(p).toLowerCase(), s = { ...(CTX.cfg.systems.sw2 || {}) };
  s.buildHidden = sw2Added('buildHidden').filter(x => low(x) !== low(exe));
  const added = sw2Added('buildExes'); if (!added.some(x => low(x) === low(exe))) s.buildExes = [...added, exe].slice(0, 20);
  CTX.cfg = persistCfg(config.normalize({ ...CTX.cfg, systems: { ...CTX.cfg.systems, sw2: s } }));
  return { ok: true };
});
handle('sw2:builds', async ({ file }) => {
  const list = await sw2BuildList(file), id = 'sw2:' + file, low = p => path.resolve(p || '.').toLowerCase();
  const nup = /\.nup$/i.test(String(file || '')), ok = b => !nup || b.nup;
  const want = [((CTX.cfg.ui.sw2Last || {})[id]) || '', gameEmuOverride('sw2', file), emuPath((CTX.cfg.systems.sw2 || {}).emulator || '')].filter(Boolean).map(low);
  const first = want.map(w => list.find(b => low(b.exe) === w && ok(b))).find(Boolean) || list.filter(ok).sort((a, b) => b.date - a.date)[0];
  return { builds: list, nup, first: first ? first.exe : '' };
});
handle('launch:game', async ({ systemId, file, emulator }) => {
  let { sc } = gameFile(systemId, file);

  if (systemId === 'sw2' && emulator) {
    const b = (await sw2BuildList(file)).find(x => path.resolve(x.exe).toLowerCase() === path.resolve(emulator).toLowerCase());
    if (!b) throw new Error(`That Switch 2 build isn't in the emulator folders any more (${emulator}).`);
    if (/\.nup$/i.test(file) && !b.nup) throw new Error(`${b.label} can't open .nup games. Choose a newer build.`);
    const last = { ...(CTX.cfg.ui.sw2Last || {}), ['sw2:' + file]: b.exe }; try { applyCfg({ ...CTX.cfg, ui: { ...CTX.cfg.ui, sw2Last: last } }); } catch (e) { log('Switch 2: last build not remembered:', e.message); }
    log('Switch 2 build:', b.label); sc = { ...sc, emulator: b.exe };
  } else {

  const own = gameEmuOverride(systemId, file);
  if (own) { if (!paths.isFile(own)) throw new Error(`This game's own emulator isn't there any more (${own}). Choose another in its Details → Emulator, or go back to the shelf's.`); sc = { ...sc, emulator: own }; }
  else sc = { ...sc, emulator: emuPath(sc.emulator) };

  if (systemId === 'sw2' && !paths.isFile(sc.emulator)) { const b = (await nx2.builds(sw2Roots())).filter(x => !/\.nup$/i.test(file) || x.nup).sort((a, c) => c.date - a.date)[0]; if (b) sc = { ...sc, emulator: b.exe }; }
  }
  if (CTX.launching || launcher.isRunning()) throw new Error(launcher.busyMessage());
  CTX.launching = true; coversForGame();
  try {
    if (!paths.isFile(file) && !paths.isDir(file) && rommOn()) { const got = await rommFetch(systemId, file); if (got) { file = got; if (alive()) CTX.win.webContents.send('library:changed', { romm: 1 }); } }
    await launchTrainerForId(systemId + ':' + file);
    return await launchGameNow(systemId, file, sc);
  } finally { CTX.launching = false; }
});
handle('steam:exit', async () => { if (launcher.isRunning()) throw new Error('A game is still running.'); await shell.openExternal('steam://exit'); log('Steam: asked to close (it was holding the controller)'); return true; });
handle('rocket:find', async () => process.platform === 'win32' ? rocket.find() : '');
handle('rocket:systems', async ({ exe } = {}) => {
  const e = String(exe || (CTX.cfg.rocket && CTX.cfg.rocket.exe) || ''); if (process.platform !== 'win32' || !e || !paths.isFile(e)) return { list: [], names: {} };
  const list = await rocket.systems(e, true), names = {};
  for (const c of CONSOLES) { const n = rocket.nameFor(c.id, list); const s = list.find(x => x.name === n); names[c.id] = { name: n, known: !!s, ready: s ? s.ready : false, folders: s ? s.romPaths.length : 0,
    matches: !!(s && (((CTX.cfg.systems[c.id] || {}).romDirs) || []).some(d => s.romPaths.some(p => path.resolve(p).toLowerCase() === path.resolve(emuPath(d) || d).toLowerCase()))) }; }
  return { list: list.map(s => ({ name: s.name, ready: s.ready })), names };
});
handle('launch:emulator', async ({ systemId }) => { let sc = CTX.cfg.systems[systemId]; if (!sc) throw new Error('Unknown system.'); busyCheck(); coversForGame(); sc = { ...sc, emulator: emuPath(sc.emulator) }; const wii = systemId === 'gc' || systemId === 'wii' || /dolphin/i.test(path.basename(sc.emulator || '')); if (wii) { CTX.launching = true; try { await wiimote.pause(); } finally { CTX.launching = false; } }   if (systemId === 'ps5') { const ui = ['kyty_launcher.exe', 'launcher.exe'].map(n => path.join(path.dirname(sc.emulator || ''), n)).find(paths.isFile); if (ui) sc.emulator = ui; }  emucfg.beforeLaunch(systemId, sc.emulator, { quitCombo: CTX.cfg.ui.quitCombo === false ? null : (CTX.cfg.ui.quitComboKeys || 'l3+r3') }); taskbarShow('an emulator in its own window');  let r; try { r = launcher.launchEmulator(sc, onExit); } catch (e) { if (wii) wiimote.resume(); throw e; }  CTX.runKind = 'emulator'; CTX.pendingPower = null; { const def = CONSOLES.find(c => c.id === systemId); if (def && def.emulatorName) launcher.setRunningName(def.emulatorName); } watchPad(); return r; });
handle('launch:app', async ({ appId, link }) => { coversForGame();
  const a = CTX.cfg.apps[appId]; if (!a) throw new Error('Unknown app.'); busyCheck();
  const args = appId === 'stremio' && /^stremio:\/\/\/detail\/[^\s"]+$/.test(String(link || '')) ? [String(link)] : [];
  if (a.fullscreen !== false) { CTX.launching = true; try { await taskbarHide(); } finally { CTX.launching = false; } }
  else taskbarShow('an app in a window');
  let r; try { r = launcher.launchApp(a.path, onExit, args); } catch (e) { taskbarShow('the app did not start'); throw e; } CTX.runKind = 'app'; CTX.pendingPower = null;

  const meta = APPS.find(x => x.id === appId); if (meta && meta.name) launcher.setRunningName(meta.name);
  if (CTX.cfg.ui.homeMenu !== false) homemenu.begin({ systemId: 'media', exe: a.path, systemName: 'Media', title: meta ? meta.name : appId, hotkeys: {} });
  watchPad({ mouse: a.padMouse === true, appPid: r.pid, fullscreenKey: a.fullscreen === false ? null : (a.fullscreenKey || 'F11'), home: true });


  const cover = coverWhileStarting(a.fullscreen === false ? 4 : (+a.coverSeconds || 15));
  return { ...r, cover };
});
handle('launch:steam', async ({ appid }) => { coversForGame();


  if (linux.isLinux && /^\d{1,10}$/.test(String(appid))) { const r = seamless.launchWatched({ kind: 'steam', id: 'steam-' + appid, appid: String(appid), trainerId: 'steam-' + appid, dir: gamewatch.steamInstallDir([CTX.steamMain, CTX.cfg.steam.path], appid), title: pcTitleOf('steam-' + appid, 'Steam game'), systemName: 'Steam', start: () => launcher.launchSteam(appid) });
    return Promise.resolve(r).then(x => { if (launcher.isRunning()) linuxpad.begin(() => closeGame()); return x; }); }
  if (seamless.on() && /^\d{1,10}$/.test(String(appid))) return seamless.launchWatched({ kind: 'steam', id: 'steam-' + appid, appid: String(appid), trainerId: 'steam-' + appid, dir: gamewatch.steamInstallDir([CTX.steamMain, CTX.cfg.steam.path], appid), title: pcTitleOf('steam-' + appid, 'Steam game'), systemName: 'Steam', start: () => launcher.launchSteam(appid) });
  await launchTrainerForId('steam-' + String(appid || ''));
  return launcher.launchSteam(appid);
});
handle('launch:pc', async ({ id }) => { coversForGame();
  let g = pcgames.byId(id);
  if (!g && CTX.scanning) { try { await CTX.scanning; } catch {} g = pcgames.byId(id); }
  if (!g) { CTX.scanCfg = null; try { await scanOnce(); } catch {} g = pcgames.byId(id); }
  if (!g) throw new Error("That game isn't on the shelf any more. The shelf is refreshing; try again in a moment.");

  if (seamless.on() && ((g.uri && /^(com\.epicgames\.launcher|uplay|origin2):\/\//i.test(g.uri)) || (g.shellApp && /^[\w.-]+_[a-z0-9]+![\w.-]+$/i.test(g.shellApp))))
    return seamless.launchWatched({ kind: g.source, id: g.id, trainerId: id, dir: g.dir || '', exe: g.exe || '', title: g.title, systemName: STORE_NAME[g.source] || 'PC',
      start: () => { if (g.uri) return shell.openExternal(g.uri); const p = spawn('explorer.exe', ['shell:AppsFolder\\' + g.shellApp], { detached: true, stdio: 'ignore' }); p.on('error', e => log('Xbox launch', e.message)); p.unref(); } });

  if (g.uri && /^(com\.epicgames\.launcher|uplay|origin2):\/\//i.test(g.uri)) { busyCheck(); await launchTrainerForId(id); log('PC launch:', g.source, g.title); return shell.openExternal(g.uri).then(() => ({ external: true })); }

  if (g.shellApp) { if (!/^[\w.-]+_[a-z0-9]+![\w.-]+$/i.test(g.shellApp)) throw new Error("Couldn't start that Xbox game."); busyCheck(); await launchTrainerForId(id); log('PC launch: Xbox,', g.title);
    const p = spawn('explorer.exe', ['shell:AppsFolder\\' + g.shellApp], { detached: true, stdio: 'ignore' }); p.on('error', e => log('Xbox launch', e.message)); p.unref(); return { external: true }; }
  if (!paths.isFile(g.exe)) throw new Error(`${g.title} isn't at ${g.exe} any more. ${g.source === 'quiver' ? 'Check it in Quiver Launcher.' : g.source === 'gog' ? 'Check it in GOG Galaxy.' : 'Remove it in Settings → Custom games and add it again.'}`);
  busyCheck();
  await launchTrainerForId(id);
  CTX.launching = true; try { await taskbarHide(); } finally { CTX.launching = false; }
  let r; try { r = launcher.launchApp(g.exe, onExit, launcher.buildArgs(g.args || '', '')); } catch (e) { taskbarShow('the game did not start'); throw e; } CTX.runKind = 'app'; CTX.pendingPower = null; launcher.setRunningName(g.title); log('PC launch:', g.source, g.title);
  if (CTX.cfg.ui.homeMenu !== false) homemenu.begin({ systemId: 'pc', exe: g.exe, systemName: g.source === 'quiver' ? 'Quiver' : g.source === 'gog' ? 'GOG' : 'PC PORTS & RECOMPS', title: g.title, hotkeys: {} });
  if (seamless.on()) historyTrack(g.id);
  watchPad({ mouse: false, appPid: r.pid, fullscreenKey: null, home: true });
  return { ...r, cover: coverWhileStarting(10) };
});
handle('game:themeGet', ({ id }) => { const p = gameThemeFile(id); return p ? { ok: true, path: p, url: fileUrl(p) } : { ok: false }; });
handle('game:themePick', async ({ id }) => {
  id = String(id || '').slice(0, 1024); if (!id) throw new Error('No game.');
  const r = await openDialog(alive() ? CTX.win : undefined, { title: 'Choose a theme song', properties: ['openFile'], filters: [{ name: 'Audio', extensions: GAME_THEME_EXTS }] });
  if (r.canceled || !r.filePaths || !r.filePaths[0]) return { ok: false, canceled: true };
  const src = r.filePaths[0]; const st = fs.statSync(src); if (!st.isFile() || st.size > 80 * 1024 * 1024) throw new Error('That audio file is too big.');
  fs.mkdirSync(gameThemeDir(), { recursive: true });
  const ext = (path.extname(src).replace('.', '').toLowerCase() || 'mp3');
  const safeExt = GAME_THEME_EXTS.includes(ext) ? ext : 'mp3';
  const dest = path.join(gameThemeDir(), gameThemeSafe(id) + '.' + safeExt);
  const tmp = dest + '.tmp';
  fs.copyFileSync(src, tmp);
  for (const e of GAME_THEME_EXTS) { const p = path.join(gameThemeDir(), gameThemeSafe(id) + '.' + e); if (p !== dest) try { fs.unlinkSync(p); } catch {} }
  fs.renameSync(tmp, dest);
  artBump(dest);
  return { ok: true, path: dest, url: fileUrl(dest) };
});
handle('game:themeClear', ({ id }) => { const p = gameThemeFile(id); if (p) try { fs.unlinkSync(p); } catch {} return { ok: true }; });
handle('pccover:missing', () => pcgames.all().filter(g => (g.source === 'custom' || g.source === 'quiver') && !pccovers.cover(g.id, 'front')).map(g => ({ id: g.id, title: g.title, source: g.source })));
handle('pccover:options', ({ id, term, part }) => { const g = pcGameOf(id), t = String(term || '').replace(/\s+/g, ' ').trim().slice(0, 120);
  return pccovers.options(t ? { id: g.id, title: t, term: true } : g, part || 'front'); });
handle('pccover:use', async ({ id, key, part }) => { pcGameOf(id); await pccovers.use(id, key, part || 'front'); pcCoverChanged(id, part || 'front'); return { ok: true }; });
handle('pccover:own', async ({ id, part }) => {
  pcGameOf(id);
  const r = await openDialog(alive() ? CTX.win : undefined, { title: 'Choose a picture', properties: ['openFile'], filters: [{ name: 'Pictures', extensions: ['jpg', 'jpeg', 'png', 'webp'] }] });
  if (r.canceled || !r.filePaths || !r.filePaths[0]) return { ok: false, canceled: true };
  await pccovers.own(id, r.filePaths[0], part || 'front'); pcCoverChanged(id, part || 'front'); return { ok: true };
});
handle('pccover:reset', ({ id, part }) => { pcGameOf(id); pccovers.reset(id, part || undefined); pcCoverChanged(id, part || undefined); return { ok: true }; });
handle('game:rename', ({ systemId, file, id, title }) => {
  let key;
  if (systemId && file) { const def = CONSOLES.find(c => c.id === systemId); if (!def || !CTX.cfg.systems[def.id]) throw new Error('Unknown console.'); gameFile(def.id, file); key = def.id + ':' + file; }
  else { pcGameOf(id); key = String(id); }
  const t = String(title || '').replace(/\s+/g, ' ').trim().slice(0, 120);
  const games = { ...(CTX.cfg.games || {}) }, cur = { ...(games[key] || {}) };
  if (t) cur.title = t; else delete cur.title;
  if (Object.keys(cur).length) games[key] = cur; else delete games[key];
  applyCfg({ ...CTX.cfg, games }); log('Game renamed:', key.split(':')[0], t ? 'to a name of its own' : 'back to its file name');
  if (systemId) { try { artstudio.forget(systemId); } catch {} }
  refreshGameArt({ systemId, file, id }).catch(e => log('Refresh art after rename', e.message));
  return { ok: true, title: t };
});
handle('game:uninstall', async ({ systemId, file, id } = {}) => {
  if (systemId && file) {
    const def = CONSOLES.find(c => c.id === systemId);
    if (!def) throw new Error('Unknown console.');
    const p = gameFile(def.id, file);
    if (!p || !fs.existsSync(p)) throw new Error("That game's file isn't there any more.");
    if (!fs.statSync(p).isFile()) throw new Error("That game's file isn't a file.");
    await shell.trashItem(p);
    log('Game removed to the Recycle Bin:', def.id, file);
    CTX.scanCfg = null;
    setTimeout(() => { if (alive()) CTX.win.webContents.send('library:changed', { removed: 1 }); }, 300);
    return { ok: true, mode: 'trash', path: p };
  }
  id = String(id || '');
  const m = /^steam-(\d{1,10})$/.exec(id);
  if (m) {
    await shell.openExternal('steam://uninstall/' + m[1]);
    log('Steam uninstall asked:', id);
    return { ok: true, mode: 'steam' };
  }
  const g = pcgames.byId(id);
  if (!g) throw new Error("That game isn't on the shelf any more.");
  const dir = g.dir || (g.exe ? path.dirname(g.exe) : '');
  if (!dir || !fs.existsSync(dir)) throw new Error("Couldn't find this game's folder. Remove it in its store or launcher.");
  await shell.openPath(dir);
  log('Game folder opened for uninstalling:', g.title, dir);
  return { ok: true, mode: 'folder', path: dir };
});
handle('game:refreshArt', a => refreshGameArt(a));
handle('game:status', ({ id, status }) => {
  const key = String(id == null ? '' : id).slice(0, 2048); if (!key) throw new Error('No game.');
  const s = config.GAME_STATUS.includes(status) ? status : '';
  const games = { ...(CTX.cfg.games || {}) }, cur = { ...(games[key] || {}) };
  if (s) cur.status = s; else delete cur.status;
  if (Object.keys(cur).length) games[key] = cur; else delete games[key];
  applyCfg({ ...CTX.cfg, games }); return { ok: true, games: CTX.cfg.games };
});
handle('game:port', ({ id, port }) => {
  const key = String(id == null ? '' : id).slice(0, 2048); if (!key) throw new Error('No game.');
  const games = { ...(CTX.cfg.games || {}) }, cur = { ...(games[key] || {}) };
  if (port) cur.port = true; else delete cur.port;
  if (Object.keys(cur).length) games[key] = cur; else delete games[key];
  applyCfg({ ...CTX.cfg, games }); log('Game marked as port:', key, !!port); return { ok: true, games: CTX.cfg.games };
});
handle('game:trainerGet', ({ id }) => {
  const key = String(id || '').slice(0, 2048); if (!key) throw new Error('No game.');
  const v = CTX.cfg.games && CTX.cfg.games[key];
  return { trainer: v && v.trainer ? String(v.trainer) : '' };
});
handle('game:trainerPick', async ({ id }) => {
  const key = String(id || '').slice(0, 2048); if (!key) throw new Error('No game.');
  const cur = CTX.cfg.games && CTX.cfg.games[key] && CTX.cfg.games[key].trainer ? String(CTX.cfg.games[key].trainer) : '';
  const r = await openDialog(alive() ? CTX.win : undefined, { title: 'Escolha o Trainer (.exe)', defaultPath: cur || undefined, properties: ['openFile'], filters: [{ name: 'Trainer', extensions: ['exe'] }, { name: 'All files', extensions: ['*'] }] });
  if (r.canceled || !r.filePaths || !r.filePaths[0]) return { ok: false, canceled: true };
  const exe = String(r.filePaths[0]).slice(0, 1024);
  const games = { ...(CTX.cfg.games || {}) }, curObj = { ...(games[key] || {}) };
  curObj.trainer = exe;
  games[key] = curObj;
  applyCfg({ ...CTX.cfg, games });
  log('Trainer set', key, exe);
  return { ok: true, trainer: exe };
});
handle('game:trainerClear', ({ id }) => {
  const key = String(id || '').slice(0, 2048); if (!key) throw new Error('No game.');
  const games = { ...(CTX.cfg.games || {}) }, cur = { ...(games[key] || {}) };
  delete cur.trainer;
  if (Object.keys(cur).length) games[key] = cur; else delete games[key];
  applyCfg({ ...CTX.cfg, games });
  log('Trainer cleared', key);
  return { ok: true };
});
handle('pc:status', async () => { const pc = CTX.cfg.pc || {}; let epic = null; try { epic = pcgames.epicGames().length; } catch {}

  const n = async f => { try { return (await f()).length; } catch { return null; } };
  const [gog, ubisoft, ea, xbox] = await Promise.all([n(pcgames.gogGames), n(pcgames.ubisoftGames), n(pcgames.eaGames), n(pcgames.xboxGames)]);
  return { quiver: pcgames.quiverRoots(pc.quiverPath)[0] || '', epic, gog, ubisoft, ea, xbox }; });
handle('pc:findQuiver', () => { const t0 = Date.now(), d = pcgames.quiverFind(); log('Find Quiver:', d ? 'found' : 'not found', Date.now() - t0, 'ms'); return d || ''; });
handle('dolphin:ipl', ({ systemId }) => dolphin.findIpl(emuPath((CTX.cfg.systems[systemId || 'gc'] || {}).emulator)));
handle('dolphin:iplFolder', async ({ systemId, region }) => { if (linux.isLinux) throw new Error('Not available on Linux yet.'); const d = dolphin.ensureIplFolder(emuPath((CTX.cfg.systems[systemId || 'gc'] || {}).emulator), region); await shell.openPath(d); return d; });
handle('covers:download', async ({ systemIds, types, hd }) => {
  systemIds = idList(systemIds);

  CTX.coversUserCancel = false;
  if (CTX.autoRunning && CTX.autoJob) { if (alive()) CTX.win.webContents.send('covers:progress', { stage: 'Finishing the background cover download first…' }); autoPause(false);  await CTX.autoJob; }
  if (CTX.coversUserCancel) return { systems: [], hd: !!hd, cancelled: true };
  if (CTX.coversBusy) throw new Error('Covers are already downloading.');
  CTX.coversBusy = true;
  try {
    const list = CONSOLES.filter(d => systemIds.includes(d.id) && CTX.cfg.systems[d.id] && (CTX.cfg.systems[d.id].romDirs || []).length)
      .map(def => ({ def, cfg: CTX.cfg.systems[def.id] }));
    if (!list.length) throw new Error('Add a games folder first.');
    log('Download covers for', list.map(x => x.def.id).join(','));
    await artstudio.ready();
    const rep = await covers.downloadCovers(list, info => { if (alive()) CTX.win.webContents.send('covers:progress', info); }, types, { hd: !!hd, region: CTX.cfg.ui.artRegion, ...artOpts(true) });
    const got = (rep.systems || []).reduce((a, r) => a + r.front + r.back + r.spine + r.disc + (r.upgraded || 0), 0);
    if (got && alive()) CTX.win.webContents.send('library:changed', { covers: 0 });
    if (got) artstudio.forget();
    return rep;
  } finally { CTX.coversBusy = false; }
});
handle('covers:cancel', (a) => { if (a && a.auto) { const st = CTX.autoState; if (st) { st.stopped = true; st.paused = false; clearInterval(st.t); } covers.cancel('auto'); return true; }
  CTX.coversUserCancel = true; covers.cancel(); return true; });
handle('covers:coverage', async () => { const out = []; for (const s of sysList(CONSOLES.map(c => c.id))) { await yieldNow(); out.push(...(await covers.coverage([s]))); } return out; });
handle('emu:popups', async ({ kind, on }) => {
  if (kind === 'rpcs3') { const r = rpcs3Exe(); if (!r) throw new Error('Choose RPCS3 for PS3 first.'); return rpcs3troph.setPopups(r, on !== false); }
  const x = xeniaExe(); if (!x) throw new Error('Choose Xenia for Xbox 360 first.'); return xeniaach.setPopups(x, on !== false); });
handle('deck:info', () => ({ ...steamdeck.info(), inSteam: linux.isLinux && process.env.APPIMAGE ? steamdeck.inSteam(linux.stableAppImage() || process.env.APPIMAGE) : false }));
handle('deck:addToSteam', ({ closeSteam } = {}) => steamdeck.addToSteam({ exe: linux.stableAppImage() || process.env.APPIMAGE || '', iconSrc: path.join(__dirname, 'renderer', 'assets', 'app-icon.png'), dataDir: app.getPath('userData'), closeSteam: !!closeSteam }));
handle('racore:get', async ({ systemId }) => {
  const sc = CTX.cfg.systems[systemId], def = CONSOLES.find(c => c.id === systemId); if (!sc || !sc.emulator || !def || !def.raCore) throw new Error('This console doesn\'t use a RetroArch core.');
  const exe = emuPath(sc.emulator); if (!/^retroarch\.exe$/i.test(path.basename(exe))) throw new Error('This console doesn\'t run in RetroArch.');
  const f = await racores.get(exe, def.raCore, p => { if (alive()) CTX.win.webContents.send('racore:progress', { systemId, pct: p }); });
  return { ok: true, file: f, name: RA_CORE_NAME[def.raCore] || def.raCore };
});
handle('bios:open', async ({ systemId }) => {
  const sc = CTX.cfg.systems[systemId]; if (!sc || !sc.emulator) throw new Error('Choose this console\'s emulator first.');
  const exe = emuPath(sc.emulator), k = emusetup.kindOf(exe), d = (k && emusetup.biosDirOf(k, exe)) || emusetup.sharedBiosDir();
  try { fs.mkdirSync(d, { recursive: true }); } catch {}
  const e = await shell.openPath(d); if (e) throw new Error(e); return d;
});
handle('seamless:screenMode', ({ mode } = {}) => seamless.setScreenMode(alive() ? CTX.win : null, String(mode || ''), launcher.isRunning()));
handle('seamless:cancel', () => seamless.cancel(launcher));
};
