'use strict';
module.exports = function (CTX) {
const {alive,companion,handle,romm,rommApply,rommLoad,rommOn,rommSaveToken,rommSync} = CTX;
handle('romm:cancel', () => { if (CTX.rommDl) { CTX.rommDl.abort(); return true; } return false; });
handle('romm:status', async () => ({ ...romm.status(), server: (CTX.cfg.romm || {}).server || '', paired: rommOn(), count: CTX.rommLib ? CTX.rommLib.count : null, at: CTX.rommLib ? CTX.rommLib.at : null, offline: !!(CTX.rommLib && CTX.rommLib.offline), skipped: CTX.rommLib ? CTX.rommLib.skipped : null }));
handle('romm:pairStart', async () => { rommApply(); const r = await romm.pairStart(); if (r && r.qrUrl) { try { r.qr = companion.qrSvg(r.qrUrl); } catch {} } return r; });
handle('romm:pairPoll', async () => { const r = await romm.pairPoll(); if (r && r.state === 'ok' && r.token) { rommSaveToken(r.token); rommLoad().then(() => rommSync(0)); delete r.token; } return r; });
handle('romm:pairCancel', () => { romm.pairCancel(); return true; });
handle('romm:pairCode', async ({ code } = {}) => { rommApply(); const r = await romm.pairWithCode(String(code || '').replace(/\D/g, '').slice(0, 12)); if (r && r.token) { rommSaveToken(r.token); rommLoad().then(() => rommSync(0)); return { ok: true }; } return { ok: false, error: (r && r.error) || 'not accepted' }; });
handle('romm:test', async () => { rommApply(); return romm.test(); });
handle('romm:sync', async () => { const r = await rommSync(0); return r ? { ok: !r.error, count: r.count, offline: !!r.offline, error: r.error || null } : { ok: false, error: rommOn() ? 'busy' : 'not paired' }; });
handle('romm:forget', async () => { await romm.forget().catch(() => {}); CTX.rommLib = null; rommSaveToken(''); if (alive()) CTX.win.webContents.send('library:changed', { romm: 1 }); return true; });
};
