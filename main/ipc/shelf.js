'use strict';
module.exports = function (CTX) {
const {alive,bootLog,bootMark,bootSend,crumbs,dropSplash,glyphsOf,homemenu,ipcMain,launcher,log,openShelfMenu,pickWaits,swapToMain,wiimote,wm} = CTX;
ipcMain.on('boot:progress', (e, p) => {
  const n = Math.round(Number(p) || 0);
  if (n >= 100) { bootMark('shown'); bootLog(); bootSend(100); if (CTX.win && !CTX.win.isDestroyed()) dropSplash(CTX.win.webContents); setTimeout(swapToMain, 150); return; }
  bootSend(n);
});
ipcMain.on('ui:crumb', (e, t) => { crumbs.push(new Date().toISOString().slice(11, 19) + ' ' + String(t).slice(0, 160)); if (crumbs.length > 10) crumbs.shift(); });
ipcMain.on('renderer:log', (e, msg) => log('[ui]', msg));
ipcMain.on('wm:rumble', (e, ms) => { if (wm.on && !launcher.isRunning()) wiimote.rumble(Math.max(10, Math.min(80, +ms || 25))); });
ipcMain.on('shelf:info', (e, i) => { if (i && typeof i === 'object') { CTX.shelfSummary = String(i.summary || '').slice(0, 120); CTX.shelfGlyphs = glyphsOf(i.glyphs); CTX.shelfSwap = !!i.swap; } });
ipcMain.on('shelf:openMenu', () => openShelfMenu(true));
ipcMain.on('shelf:menuKey', (e, k) => { const map = { ArrowUp: 'up', ArrowDown: 'down', ArrowLeft: 'left', ArrowRight: 'right', Enter: 'ok', Escape: 'cancel', Backspace: 'cancel', Home: 'home' } ; const b = map[k && k.key]; if (b) homemenu.button(b, !!k.down); });
ipcMain.on('ui:busy', () => { CTX.uiBusyAt = Date.now(); });
ipcMain.on('pick:done', (e, d) => { if (!alive() || e.sender !== CTX.win.webContents) return; const id = d && d.id, f = pickWaits.get(id); if (!f) return; pickWaits.delete(id); f(d || {}); });
};
