'use strict';
module.exports = function (CTX) {
const {app,emuPath,fileUrl,handle,path,ra,rpcs3Exe,rpcs3troph,x360,xeniaExe,xeniaach} = CTX;
handle('ra:progress', ({ systemId, title, force, titleId, file }) => systemId === 'x360' ? (xeniaExe() ? xeniaach.progress(xeniaExe(), titleId) : null)
  : systemId === 'ps3' ? (rpcs3Exe() ? rpcs3troph.progress(rpcs3Exe(), { title: String(title || ''), file: typeof file === 'string' ? file : '' }, fileUrl, path.join(app.getPath('userData'), 'trophy-packs')) : null)
  : ra.progress(systemId, title, !!force));
handle('ra:shelf', ({ systemId, titles }) => ra.shelfProgress(systemId, titles || []));
handle('ra:profile', () => ra.profile());
handle('ra:enabled', async () => { const x = xeniaExe(); let x360 = false; if (x && process.platform === 'win32') try { x360 = (await xeniaach.status(x)).state === 'ok'; } catch {}
  return { enabled: ra.enabled(), systems: Object.keys(ra.CONSOLE_ID), x360, ps3: !!rpcs3Exe() }; });
handle('ra:emulators', async () => { const L = await require('./main/raemu').check({ ...CTX.cfg, systems: Object.fromEntries(Object.entries(CTX.cfg.systems).map(([k, v]) => [k, v ? { ...v, emulator: emuPath(v.emulator) } : v])) }, ra.CONSOLE_ID);
  const x = xeniaExe(); if (x && process.platform === 'win32') { let s; try { s = await xeniaach.status(x); } catch { s = { state: 'unknown', user: '', detail: 'Could not read Xenia settings' }; } L.push({ system: 'x360', emulator: 'Xenia', exeKey: path.resolve(x).toLowerCase(), xbox: true, ...s }); }
  const r = rpcs3Exe(); if (r) { let s; try { s = await rpcs3troph.status(r); } catch { s = { state: 'unknown', user: '', detail: 'Could not read RPCS3 settings' }; } L.push({ system: 'ps3', emulator: 'RPCS3', exeKey: path.resolve(r).toLowerCase(), ...s }); }
  return L; });
};
