'use strict';
module.exports = function (CTX) {
const {CONSOLES,MODEL_HEAVY,alive,app,customThemes,dropOptimized,fileUrl,fs,handle,log,logoDir,logoSys,logofind,modelfind,optimizedPath,path,pickedFiles,previewOk,shell,themes} = CTX;
handle('themes:list', () => {
  const ids = [...CONSOLES.map(c => c.id), 'pc', 'media'];
  const raw = themes.list(ids);
  const out = {};

  const vurl = p => { const u = fileUrl(p); if (!u) return null; try { return u + '?v=' + Math.floor(fs.statSync(p).mtimeMs); } catch { return u; } };
  for (const [id, t] of Object.entries(raw)) {
    out[id] = { logoPrev: !!themes.prevLogo(id), logo: vurl(t.logo), boot: vurl(t.boot), console: vurl(t.console), model: vurl(t.model), modelOpts: t.modelOpts || null, controller: vurl(t.controller), media: vurl(t.media), mediaOpts: t.mediaOpts || null };


    for (const k of ['model', 'controller', 'media']) { const p = t[k]; if (!p || !/\.glb$/i.test(p)) continue; let st; try { st = fs.statSync(p); } catch { continue; } if (st.size < MODEL_HEAVY) continue;
      const op = optimizedPath(p, st); if (fs.existsSync(op)) out[id][k] = vurl(op); else (out[id].heavy = out[id].heavy || []).push(k); }
  }
  return out;
});
handle('themes:set', ({ systemId, kind, file }) => { if (['model', 'controller', 'media'].includes(kind)) dropOptimized(systemId, kind); themes.set(systemId, kind, file); return true; });
handle('themes:fit', ({ systemId, patch }) => themes.saveFit(systemId, patch));
handle('themes:remove', ({ systemId, kind }) => { if (['model', 'controller', 'media'].includes(kind)) dropOptimized(systemId, kind); themes.remove(systemId, kind); return true; });
handle('themes:findLogos', async ({ systemId, more }) => {
  const id = logoSys(systemId), L = logofind();
  if (!L.ids().includes(id) && !L.searchable(id)) return { ok: true, list: [], offline: false };
  let r; if (more) { try { r = await L.search(id); } catch (e) { return { ok: false, error: String((e && e.message) || "Couldn't search Wikimedia Commons").slice(0, 200), offline: e && e.code === 'offline' }; } } else r = await L.list(id);

  const mime = { '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.svg': 'image/svg+xml' };
  const out = await Promise.all(r.list.map(async c => { try { const f = await L.file(id, c.key, logoDir()); return { ...c, preview: `data:${mime[f.ext] || 'image/png'};base64,` + (await fs.promises.readFile(f.file)).toString('base64') }; } catch { return null; } }));
  const got = out.filter(Boolean); return { ok: true, list: got, offline: !got.length && r.list.length > 0 };
});
handle('themes:useLogo', async ({ systemId, key }) => {
  const id = logoSys(systemId); if (typeof key !== 'string' || !/^c[ms]-[a-z0-9-]{1,64}$/i.test(key)) throw new Error('Unknown logo.');
  let f; try { f = await logofind().file(id, key, logoDir()); } catch (e) { return { ok: false, error: String((e && e.message) || "Couldn't get that logo").slice(0, 200) }; }
  themes.setLogoKeepingOld(id, f.file); log('Logo set for', id, 'from', f.source); return { ok: true };
});
handle('themes:restoreLogo', ({ systemId }) => { themes.restoreLogo(logoSys(systemId)); return true; });
handle('themes:findLogoWeb', ({ systemId }) => {
  const def = CONSOLES.find(c => c.id === systemId); if (!def) throw new Error('Unknown system.');
  return modelfind.startLogo(def.id, def.name, r => { if (alive()) CTX.win.webContents.send('logos:installed', r); });
});
handle('customThemes:list', () => customThemes.list().map(t => ({ ...t, bg: fileUrl(t.bg), sys: Object.fromEntries(Object.entries(t.sys).map(([k, v]) => [k, fileUrl(v)])), night: t.night ? fileUrl(t.night) : null, video: t.video ? fileUrl(t.video) : null })));
handle('customThemes:create', ({ file, name }) => customThemes.create(file, name));
handle('customThemes:save', o => customThemes.save(o));
handle('customThemes:remove', ({ id }) => customThemes.remove(id, f => shell.trashItem(f)));
handle('customThemes:export', ({ id }) => { let desk; try { desk = app.getPath('desktop'); } catch {} if (!desk || !fs.existsSync(desk)) desk = require('os').homedir();
  const file = customThemes.exportZip(id, desk); try { shell.showItemInFolder(file); } catch {} return file; });
handle('customThemes:import', ({ file }) => customThemes.importZip(file));
handle('customThemes:previewUrl', ({ file }) => { const k = path.resolve(String(file || '')).toLowerCase(); if (!/\.(jpe?g|png|webp|svg|mp4|webm)$/i.test(k) || !pickedFiles.has(k) || !fs.existsSync(file)) return null; previewOk.add(k); return fileUrl(file); });
handle('customThemes:open', () => { customThemes.ensureExamples(); fs.mkdirSync(customThemes.root(), { recursive: true }); return shell.openPath(customThemes.root()); });
handle('themes:open', ({ systemId }) => { fs.mkdirSync(themes.dir(systemId), { recursive: true }); return shell.openPath(themes.dir(systemId)); });
};
