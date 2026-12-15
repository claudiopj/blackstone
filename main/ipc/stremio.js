'use strict';
module.exports = function (CTX) {
const {fileUrl,fs,handle,log,stremio,url} = CTX;
handle('stremio:library', async () => { const a = CTX.cfg.apps && CTX.cfg.apps.stremio; if (!a || a.enabled === false) return []; try { return await stremio.library(a.path); } catch (e) { log('Stremio library', e.message); return []; } });
handle('stremio:poster', async ({ id, url }) => { const f = await stremio.poster(String(id || ''), String(url || '')); if (!f) return null; try { return fileUrl(f) + '?v=' + Math.floor(fs.statSync(f).mtimeMs); } catch { return null; } });
handle('stremio:details', async ({ type, id }) => { const d = await stremio.details(String(type || 'movie'), String(id || '')).catch(e => { log('stremio details', e.message); return null; }); if (!d) return null; const u = f => { if (!f) return null; try { return fileUrl(f) + '?v=' + Math.floor(fs.statSync(f).mtimeMs); } catch { return null; } }; return Object.assign({}, d, { files: { background: u(d.files.background), logo: u(d.files.logo), disc: u(d.files.disc) } }); });
};
