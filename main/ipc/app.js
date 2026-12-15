'use strict';
module.exports = function (CTX) {
const {APPS,BACKUP_V,CONSOLES,HOME_ACTIONS,LINUX_AUTOSTART,RA_CORE_NAME,STARTUP_LNK,alive,apiStatusView,app,applyCfg,badBackup,busyCheck,companion,config,covers,detectAll,dialog,displaysList,emuPath,emucfg,emusetup,ensureFallbackHelper,freeName,fs,fsCollator,gameFile,glyphsOf,handle,historyStart,homemenu,igdbInit,ipcMain,launcher,linux,linuxAutostartText,loadHistory,log,loginItem,makeReport,manualstudio,mergeHistory,moreShotsInit,moveToDisplay,openDialog,padsense,padwatch,path,paths,persistCfg,pickedFiles,powerAction,psRun,racores,restoredConfig,retestT,retroCore,rommKeysFor,samePath,saveHistory,scanForget,screen,seamless,setupExe,setupOn,setupOpts,shell,stamp,stripSecrets,testApi,updateflow,updates} = CTX;
handle('pads:fallback', ({ on }) => {
  on = !!on && process.platform === 'win32'; if (on === CTX.shelfPadFallback) return { ok: true, on };
  CTX.shelfPadFallback = on; log(on ? 'Controller: listening for a PlayStation pad the shelf gets nothing from' : 'Controller: the shelf sees a controller itself; direct reading off');
  if (launcher.isRunning()) return { ok: true, on };
  if (on) ensureFallbackHelper();
  else { padwatch.setShelfPad(false); if (CTX.cfg.ui.homeMenu === false && process.platform === 'win32' && !padwatch.focusPending()) padwatch.stop(); }
  return { ok: true, on };
});
handle('pads:present', () => padsense.list());
ipcMain.on('home:act', (e, a) => homemenu.act(HOME_ACTIONS.includes(a) ? a : 'resume'));
ipcMain.on('home:meta', (e, m) => { if (!m || typeof m !== 'object') return; const str = v => typeof v === 'string' ? v.slice(0, 4000000) : undefined;
  homemenu.setMeta({ title: str(m.title), cover: str(m.cover), accent: /^#[0-9a-f]{3,8}$/i.test(m.accent || '') ? m.accent : undefined, glyphs: glyphsOf(m.glyphs), layout: CTX.cfg.ui.homeLayout === 'center' ? 'center' : 'side' }); });
handle('clipboard:text', () => { const { clipboard } = require('electron'); return String(clipboard.readText() || '').split(/\r?\n/)[0].trim().slice(0, 512); });
handle('config:get', () => ({ config: CTX.cfg, consoles: CONSOLES, apps: APPS, appRoot: paths.appRoot(), version: app.getVersion(), hasInfo: covers.hasInfo(), settingsBlocked: config.blocked() }));
handle('app:updateCheck', ({ force } = {}) => updates.check(app.getVersion(), !!force).then(r => ({ ...r, links: updates.LINKS })));
handle('config:save', next => { if (!next || typeof next !== 'object' || !next.systems || !next.ui) throw new Error('Bad settings.'); scanForget(); return applyCfg({ ...next, art: CTX.cfg.art, games: CTX.cfg.games, emuSetup: { ...(next.emuSetup || {}), pending: (CTX.cfg.emuSetup || {}).pending || [] }, ui: { ...next.ui, sw2Last: CTX.cfg.ui.sw2Last, screenMode: CTX.cfg.ui.screenMode, windowBounds: CTX.cfg.ui.windowBounds }, ...(next.steam && !next.steam.path && CTX.steamAuto && CTX.cfg.steam && CTX.cfg.steam.path === CTX.steamAuto ? { steam: { ...next.steam, path: CTX.steamAuto } } : {}),
  keys: { ...(next.keys || {}), ...rommKeysFor(next) } }); });
handle('detect', () => detectAll());
handle('fs:list', async ({ dir, folder, exts } = {}) => {
  if (!linux.isLinux) throw new Error('Only on Linux.');
  const d = path.resolve(String(dir || require('os').homedir())), parent = path.dirname(d) !== d ? path.dirname(d) : '';
  let ents; try { ents = await fs.promises.readdir(d, { withFileTypes: true }); } catch (e) { return { dir: d, parent, entries: [], error: e.code === 'EACCES' ? "Blackstone isn't allowed to look in this folder." : "Couldn't open this folder." }; }
  const want = Array.isArray(exts) ? exts.map(x => String(x).toLowerCase()).filter(x => x && x !== 'exe') : [], keep = n => { if (folder) return false; if (!want.length) return true; const m = /\.([^.]+)$/.exec(n); return !!m && want.includes(m[1].toLowerCase()); };
  const out = [];
  for (const en of ents) { if (en.name.startsWith('.')) continue; let isDir = en.isDirectory(); if (en.isSymbolicLink()) { try { isDir = (await fs.promises.stat(path.join(d, en.name))).isDirectory(); } catch { continue; } } if (isDir || keep(en.name)) out.push({ n: en.name, d: isDir }); }
  out.sort((a, b) => (b.d - a.d) || fsCollator.compare(a.n, b.n));
  return { dir: d, parent, entries: out.slice(0, 5000), more: Math.max(0, out.length - 5000) };
});
handle('fs:places', () => {
  if (!linux.isLinux) return [];
  const os = require('os'), h = os.homedir(), user = os.userInfo().username, out = [], add = (label, p) => { try { if (fs.statSync(p).isDirectory() && !out.some(x => x.path === p)) out.push({ label, path: p }); } catch {} };
  add('Home', h);
  for (const base of ['/run/media/' + user, '/run/media', '/media/' + user]) { let L = []; try { L = fs.readdirSync(base, { withFileTypes: true }); } catch {} for (const e of L) if (e.isDirectory() && e.name !== user) add(/^mmcblk/.test(e.name) ? 'SD card' : e.name, path.join(base, e.name)); }
  add('Emulation (EmuDeck)', path.join(h, 'Emulation')); add('RetroDECK', path.join(h, 'retrodeck')); add('Applications', path.join(h, 'Applications'));
  add('Downloads', path.join(h, 'Downloads')); add('Desktop', path.join(h, 'Desktop'));

  add('Flatpak apps', path.join(h, '.local/share/flatpak/exports/bin')); add('Flatpak apps (system)', '/var/lib/flatpak/exports/bin'); add('Whole drive', '/');
  return out;
});
handle('dialog:pick', async ({ kind, title, defaultPath, filters, multi }) => {
  const r = await openDialog(CTX.win, {
    title, defaultPath,
    properties: kind === 'folder' ? ['openDirectory'] : multi ? ['openFile', 'multiSelections'] : ['openFile'],

    filters: kind === 'folder' ? undefined : linux.isLinux && (!filters || filters.some(f => f && Array.isArray(f.extensions) && f.extensions.includes('exe'))) ? undefined : (filters || [{ name: 'Programs', extensions: ['exe'] }])
  });
  if (!r.canceled) for (const f of r.filePaths || []) { pickedFiles.add(path.resolve(f).toLowerCase()); if (pickedFiles.size > 200) pickedFiles.delete(pickedFiles.values().next().value); }
  return r.canceled ? null : multi ? r.filePaths : r.filePaths[0];
});
handle('home:achList', force => homemenu.achList(!!force));
handle('history:get', () => loadHistory());
handle('history:touch', ({ id }) => { const open = CTX.histOpen; historyStart(String(id)); CTX.histOpen = open; return true; });
handle('autostart:get', () => {
  if (process.platform === 'linux') return { enabled: fs.existsSync(LINUX_AUTOSTART()), how: 'desktop' };
  if (process.platform !== 'win32') return { enabled: false, how: 'unsupported' };
  if (app.isPackaged) return { enabled: !!app.getLoginItemSettings(loginItem()).openAtLogin, how: 'exe' };
  return { enabled: fs.existsSync(STARTUP_LNK()), how: 'shortcut' };
});
handle('autostart:set', async ({ enabled }) => {
  if (process.platform === 'linux') {
    const f = LINUX_AUTOSTART();
    if (!enabled) { try { fs.unlinkSync(f); } catch {} return { enabled: false, how: 'desktop' }; }
    const exe = linux.stableAppImage() || process.env.APPIMAGE; if (!exe) throw new Error('Start at login needs the AppImage version of Blackstone.');
    fs.mkdirSync(path.dirname(f), { recursive: true });
    const text = linuxAutostartText(exe);
    fs.writeFileSync(f + '.tmp', text); fs.renameSync(f + '.tmp', f);
    return { enabled: true, how: 'desktop' };
  }
  if (process.platform !== 'win32') throw new Error('Only on Windows.');

  if (app.isPackaged) { try { fs.unlinkSync(STARTUP_LNK()); } catch {} app.setLoginItemSettings({ openAtLogin: !!enabled, ...loginItem() }); return { enabled: !!enabled, how: 'exe' }; }
  const lnk = STARTUP_LNK();
  if (!enabled) { try { fs.unlinkSync(lnk); } catch {} return { enabled: false, how: 'shortcut' }; }
  const bat = path.join(paths.appRoot(), 'Start Blackstone.bat');
  if (!fs.existsSync(bat)) throw new Error('Start Blackstone.bat was not found next to the app.');
  const q = v => `'${String(v).replace(/['‘’‚‛]/g, m => m + m)}'`;
  await psRun(`$s = (New-Object -ComObject WScript.Shell).CreateShortcut(${q(lnk)}); $s.TargetPath = ${q(bat)}; $s.WorkingDirectory = ${q(paths.appRoot())}; $s.WindowStyle = 7; $s.Description = 'Blackstone'; $s.Save()`);
  log('Autostart shortcut created', lnk);
  return { enabled: true, how: 'shortcut' };
});
handle('app:openFolder', () => shell.openPath(paths.appRoot()));
handle('app:qr', ({ text } = {}) => { let x; try { x = new URL(String(text || '')); } catch { throw new Error('Bad link.'); } if (x.protocol !== 'https:' || x.toString().length > 200) throw new Error('Only short https links.'); return companion.qrSvg(x.toString()); });
handle('app:openExternal', ({ url: u }) => { let x; try { x = new URL(String(u)); } catch { throw new Error('Bad link.'); } if (x.protocol !== 'https:') throw new Error('Only https links open.'); return shell.openExternal(x.toString()); });
handle('info:more', async ({ systemId, file, title } = {}) => {
  const I = igdbInit(); if (!I.client.ready()) return null;
  const f = gameFile(systemId, file).file, lf = f.toLowerCase();
  const sh = (CTX.lastLib || []).find(s => s && s.id === systemId), g = (sh && (sh.games || []).find(x => x && typeof x.file === 'string' && x.file.toLowerCase() === lf)) || { file: f, title: String(title || '') };
  return I.lookupInfo(I.client, systemId, g);
});
handle('shots:more', async ({ systemId, file, title, shots } = {}) => {
  const f = gameFile(systemId, file).file, lf = f.toLowerCase(); const M = moreShotsInit();
  const sh = (CTX.lastLib || []).find(s => s && s.id === systemId), g = (sh && (sh.games || []).find(x => x && typeof x.file === 'string' && x.file.toLowerCase() === lf)) || { file: f, title: String(title || '') };
  return M.topUp(systemId, g, (Array.isArray(shots) ? shots : []).filter(u => typeof u === 'string' && /^(https|bsfile):/.test(u)).slice(0, 8));
});
handle('emusetup:status', async ({ systemId }) => {
  const sc = CTX.cfg.systems[systemId]; if (!sc || !sc.emulator) return { supported: false, none: true };
  if (!setupOn()) return { supported: false, why: 'Windows only for now' };
  const exe = emuPath(sc.emulator), s = emusetup.status(exe), def = CONSOLES.find(c => c.id === systemId);


  let core = null, bios = null;
  if (s.kind === 'retroarch' && def && def.raCore) {
    core = { id: def.raCore, name: RA_CORE_NAME[def.raCore] || def.raCore, installed: !!retroCore(exe, def.raCore) };
    try { bios = await racores.bios(systemId, [emusetup.biosDirOf('retroarch', exe), emusetup.sharedBiosDir(), ...(systemId === 'neogeo' ? sc.romDirs || [] : [])]); } catch {}
  } else if (s.kind === 'duckstation' || s.kind === 'pcsx2') {
    const dirs = [emusetup.biosDirOf(s.kind, exe)].filter(Boolean), re = s.kind === 'pcsx2' ? /^(scph|ps2|bios).*\.bin$/i : /\.bin$/i;
    let any = false; for (const d of dirs) { try { if (fs.readdirSync(d).some(n => re.test(n))) any = true; } catch {} }
    bios = { need: 'any', ok: any, files: [], dir: dirs[0] || '' };
  }
  if (bios) bios.dir = bios.dir || emusetup.biosDirOf(s.kind, exe) || emusetup.sharedBiosDir();
  return { ...s, preset: (await setupOpts()).graphics, pending: (CTX.cfg.emuSetup.pending || []).some(p => samePath(emuPath(p), exe)), sharedBios: emusetup.sharedBiosDir(), core, bios };
});
handle('emusetup:plan', async ({ systemId }) => {
  if (!setupOn()) return { ok: false, why: 'Windows only for now', changes: [] };
  const exe = setupExe(systemId), k = emusetup.kindOf(exe); if (!k) return { ok: false, why: 'not one Blackstone can set up yet', changes: [] };
  const p = emusetup.plan(k, exe, await setupOpts());
  return { ...p, changes: (p.changes || []).map(c => ({ group: c.group, file: c.file, key: (c.section ? `[${c.section}] ` : '') + c.key, value: c.value })) };
});
handle('emusetup:apply', async ({ systemId, on }) => {
  if (!setupOn()) return { ok: false, why: 'Windows only for now' }; busyCheck();
  const o = on && typeof on === 'object' ? Object.fromEntries(emusetup.GROUPS.filter(g => on[g] != null).map(g => [g, !!on[g]])) : {};
  if (o.resume == null) o.resume = CTX.cfg.emuSetup.resume;
  return emusetup.apply(setupExe(systemId), o, await setupOpts());
});
handle('emusetup:undo', ({ systemId }) => { if (!setupOn()) return { ok: false }; busyCheck(); return emusetup.undo(setupExe(systemId)); });
handle('emusetup:auto', async () => {
  const out = { done: [], later: [], left: [] }; if (!setupOn()) return out;
  const seen = new Set(), opts = await setupOpts();
  for (const [id, sc] of Object.entries(CTX.cfg.systems)) {
    if (!sc || sc.enabled === false || !sc.emulator) continue; const exe = emuPath(sc.emulator), key = path.resolve(exe).toLowerCase(); if (seen.has(key)) continue; seen.add(key);
    const st = emusetup.status(exe); if (!st.supported || st.done) continue;
    if (st.used) { out.left.push(st.name); continue; }
    if (!st.ready) { if (!CTX.cfg.emuSetup.pending.some(p => samePath(emuPath(p), exe))) CTX.cfg.emuSetup.pending.push(sc.emulator); out.later.push(st.name); continue; }
    try { const r = emusetup.apply(exe, { resume: CTX.cfg.emuSetup.resume }, opts); if (r.ok) out.done.push(st.name); else log('Set up for me:', st.name, r.why); } catch (e) { log('Set up for me failed', st.name, e.message); }
  }
  try { persistCfg(CTX.cfg); } catch {}
  out.emuSetup = CTX.cfg.emuSetup;
  return out;
});
handle('emucfg:restore', () => emucfg.restoreBackups(Object.fromEntries(Object.entries(CTX.cfg.systems).map(([k, v]) => [k, v && emuPath(v.emulator)]))));
handle('fs:check', async list => {
  const ps = Array.isArray(list) ? list : [], out = new Array(ps.length); let i = 0;
  const one = p => new Promise(res => { const t = setTimeout(() => res({ path: p, file: false, dir: false, offline: true }), 2500);
    let q; try { q = fs.promises.stat(paths.expand(p)); } catch (e) { q = Promise.reject(e); }
    q.then(s => ({ path: p, file: s.isFile(), dir: s.isDirectory() }), () => ({ path: p, file: false, dir: false })).then(r => { clearTimeout(t); res(r); }); });
  await Promise.all([0, 1].map(async () => { while (i < ps.length) { const k = i++; out[k] = await one(ps[k]); } }));
  return out;
});
handle('app:quit', o => { log('Quit: asked by the shelf (' + String((o && o.why) || 'no reason given').slice(0, 60) + ')'); app.quit(); });
handle('app:power', kind => { if (['sleep', 'restart', 'shutdown'].includes(kind)) powerAction(kind); return true; });
handle('manual:studio', () => manualstudio.studio());
handle('manual:games', a => manualstudio.games(a));
handle('manual:cands', a => manualstudio.cands(a));
handle('manual:use', a => manualstudio.use(a));
handle('manual:undo', a => manualstudio.undo(a));
handle('manual:lock', a => manualstudio.lock(a));
handle('manual:own', a => manualstudio.own(a));
handle('manual:pref', a => manualstudio.setPref(a));
handle('manual:cancel', a => manualstudio.cancel(a));
handle('app:winMode', async ({ mode } = {}) => {
  if (!alive()) return false;
  if (mode === 'full') { if (CTX.win.isMaximized()) CTX.win.unmaximize(); if (!CTX.win.isFullScreen()) CTX.win.setFullScreen(true); }
  else if (mode === 'max' || mode === 'half') { if (CTX.win.isFullScreen()) { CTX.win.setFullScreen(false); await new Promise(r => setTimeout(r, 600)); }
    if (mode === 'max') CTX.win.maximize(); else { if (CTX.win.isMaximized()) CTX.win.unmaximize(); const a = screen.getDisplayMatching(CTX.win.getBounds()).workArea; CTX.win.setBounds({ x: a.x + Math.round(a.width / 4), y: a.y + Math.round(a.height / 4), width: Math.round(a.width / 2), height: Math.round(a.height / 2) }); } }
  return CTX.win.isFullScreen();
});
handle('app:fullscreen', () => { if (alive()) { const to = !CTX.win.isFullScreen(); CTX.win.setFullScreen(to); seamless.fullscreenToggled(to);  } return alive() && CTX.win.isFullScreen(); });
handle('display:list', () => displaysList());
handle('display:move', ({ id } = {}) => moveToDisplay(String(id == null ? '' : id)));
handle('settings:backup', async ({ keys } = {}) => {
  let dir; try { dir = app.getPath('documents'); } catch { dir = require('os').homedir(); }
  const r = await dialog.showSaveDialog(alive() ? CTX.win : undefined, { title: 'Back up Blackstone settings', defaultPath: freeName(dir, `Blackstone settings ${keys ? 'with keys ' : ''}${stamp()}`, '.json'), filters: [{ name: 'Blackstone settings', extensions: ['json'] }] });
  if (!r || r.canceled || !r.filePath) return { ok: false, canceled: true };
  const h = loadHistory(), hist = {}; for (const [k, v] of Object.entries(h)) hist[k] = { count: v.count, ms: v.ms, last: v.last, ...(v.first ? { first: v.first } : {}), ...(v.long ? { long: v.long } : {}) };
  const data = { app: 'Blackstone', version: app.getVersion(), backup: BACKUP_V, at: new Date().toISOString(), config: stripSecrets(CTX.cfg), history: hist, ...updateflow.backupExtra(CTX.cfg, !!keys) };
  try { await fs.promises.writeFile(r.filePath + '.tmp', JSON.stringify(data, null, 1), keys ? { mode: 0o600 } : undefined); await fs.promises.rename(r.filePath + '.tmp', r.filePath); }
  catch (e) { try { await fs.promises.unlink(r.filePath + '.tmp'); } catch {} log('settings backup failed', e.message); return { ok: false, error: e.message }; }
  log('Settings backed up'); return { ok: true, file: r.filePath };
});
handle('settings:restore', async () => {
  const r = await openDialog(alive() ? CTX.win : undefined, { title: 'Restore Blackstone settings', properties: ['openFile'], filters: [{ name: 'Blackstone settings', extensions: ['json'] }] });
  if (!r || r.canceled || !r.filePaths || !r.filePaths[0]) return { ok: false, canceled: true };
  let b; try { const st = await fs.promises.stat(r.filePaths[0]); if (st.size > 32 * 1024 * 1024) return { ok: false, error: 'That file is too big to be a settings backup.' }; b = JSON.parse(await fs.promises.readFile(r.filePaths[0], 'utf8')); }
  catch (e) { return { ok: false, error: 'That file couldn\'t be read as a settings backup.' }; }
  const why = badBackup(b); if (why) return { ok: false, error: why };
  applyCfg(updateflow.withKeys(restoredConfig(CTX.cfg, b), b));
  if (b.history) { const n = mergeHistory(loadHistory(), b.history); if (n) saveHistory(); }
  const later = updateflow.restoreExtra(b);
  log('Settings restored from a backup made with', String(b.version).slice(0, 20), b.secrets ? '(with keys)' : '', later ? `(${later} more file(s) at the next start)` : '');
  if (alive()) { CTX.win.webContents.send('library:changed', { restored: 1 }); CTX.win.webContents.send('history:changed', { restored: 1 }); }
  return { ok: true, later, keys: !!b.secrets };
});
handle('history:clear', () => { const h = loadHistory(); for (const k of Object.keys(h)) delete h[k]; saveHistory(); log('Play history cleared');
  if (alive()) { CTX.win.webContents.send('history:changed', { cleared: 1 }); CTX.win.webContents.send('library:changed', { history: 1 }); } return { ok: true }; });
handle('app:reportProblem', () => CTX.reporting || (CTX.reporting = makeReport().finally(() => { CTX.reporting = null; })));
handle('api:status', () => apiStatusView());
handle('api:test', async ({ service } = {}) => { const s = String(service || ''); if (retestT[s]) { clearTimeout(retestT[s]); retestT[s] = null; }  await testApi(s); const v = apiStatusView()[s]; if (alive()) CTX.win.webContents.send('api:status', apiStatusView()); return v; });
};
