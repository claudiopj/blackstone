(function(){
"use strict";
const BSM=window.BSM,ST=BSM.S;
const {LIGHTS,T,available,pauseWhy,setLighting,snd}=BSM.core;
function caseGroups(geo, order = [[0], [1], [2, 3, 5], [4]]) {
  const gs = geo.groups; if (gs.length !== 6) return geo;
  const n = geo.index ? geo.index.count : geo.attributes.position.count, src = geo.index ? geo.index.array : null;
  const out = new (n > 65535 ? Uint32Array : Uint16Array)(n); let o = 0;
  const put = g => { for (let k = g.start; k < g.start + g.count; k++) out[o++] = src ? src[k] : k; };
  const ranges = order.map(list => { const a = o; list.forEach(i => put(gs[i])); return [a, o - a]; });
  if (o !== n) return geo;
  geo.setIndex(new (T().BufferAttribute)(out, 1)); geo.clearGroups(); ranges.forEach(([a, c], mi) => geo.addGroup(a, c, mi)); return geo;
}
function dynRes(now) {
  if (!ST.lastT || ST.intro.on || document.hidden) return; const dt = now - ST.lastT; if (dt > 1500) return; ST.frameEma = ST.frameEma ? ST.frameEma * .9 + dt * .1 : dt;
  if (!BSM.room.perf().auto) { if (ST.dynScale !== 1) { ST.dynScale = 1; ST.dynCeil = 1; BSM.room.resize(); } return; }

  if (ST.dynCeil < 1 && now - ST.dynCeilAt > 30000) ST.dynCeil = Math.min(1, +(ST.dynCeil + .1).toFixed(2));
  if (ST.frameEma > 22) { ST.dynFast = 0; if ((ST.dynSlow += dt) > 1000 && ST.dynScale > .6) { ST.dynWant = -1; ST.dynSlow = 0; } }
  else if (ST.frameEma < 17.5) { ST.dynSlow = 0; if ((ST.dynFast += dt) > 3000 && ST.dynScale + .1 < ST.dynCeil + 1e-6) { ST.dynWant = 1; ST.dynFast = 0; } }
  else { ST.dynSlow = Math.max(0, ST.dynSlow - dt); ST.dynFast = 0; }

  if (ST.dynHold === null) ST.dynHold = !!(window.bsPlatform && window.bsPlatform.os === 'android');
  if (!ST.dynWant || (ST.dynHold && (now - ST.lastNav < 600 || BSM.reader.tw.on || Math.abs(BSM.reader.camV.x) + Math.abs(BSM.reader.camV.y) + Math.abs(BSM.reader.camV.z) > .05))) return;
  if (ST.dynWant < 0) { ST.dynCeil = ST.dynScale; ST.dynCeilAt = now; ST.dynScale = Math.max(.6, +(ST.dynScale - .1).toFixed(2)); if (ST.dynLogN++ < 8) ST.hooks.log && ST.hooks.log('museum: render scale ' + ST.dynScale + ' (frames ' + Math.round(ST.frameEma) + ' ms)'); }
  else ST.dynScale = Math.min(1, +(ST.dynScale + .1).toFixed(2));
  ST.dynWant = 0; BSM.room.resize();
}
addEventListener('bs-perf', () => { if (!ST.renderer) return; ST.dynScale = 1; ST.dynCeil = 1; ST.dynWant = 0;

  if (ST.rendererAA !== BSM.room.perf().aa) { if (!ST.active) { BSM.room.teardown(); return; } ST.rebuildGL = true; }
  if (ST.active) BSM.room.resize();  const on = BSM.room.wantShadows(); if (ST.renderer.shadowMap.enabled !== on) { ST.renderer.shadowMap.enabled = on; ST.renderer.shadowMap.needsUpdate = true; ST.rows.forEach(r => { r.lamp.castShadow = false; }); ST.shadowRow = -1; }

  const sz = BSM.room.perf().shadowSize || 1024; ST.rows.forEach(r => { const sh = r.lamp.shadow; if (sh.mapSize.x === sz) return; sh.mapSize.set(sz, sz); if (sh.map) { sh.map.dispose(); sh.map = null; } ST.shadowRow = -1; ST.shadowDirty = true; }); });
addEventListener('resize', () => { if (ST.renderer && ST.active) BSM.room.resize(); });
document.addEventListener('visibilitychange', () => { ST.lastT = 0; });
const touchFree = () => ST.active && !!ST.rows[ST.rowI] && !ST.wide && !ST.fan && !ST.tvView && !ST.delivery && !ST.holding && !ST.heldCase && !ST.libHeld;
const wideRow = () => ST.wide && !ST.fan && !ST.tvView && !ST.delivery && ST.wideSel < ST.rows.length ? ST.wideSel : -1;
function bottomRow() { const wr = wideRow(), ri = wr >= 0 ? wr : ST.rowI, r = ST.rows[ri]; if (!ST.active || !r) return null;
  return { row: ri, rows: ST.rows.length, id: r.id, name: r.name, sel: (touchFree() || (ST.heldCase && wr < 0 && r.boxes[ST.colI] === ST.heldCase)) && ST.colI < r.boxes.length ? ST.colI : -1, held: !!ST.heldCase,  wide: wr >= 0,
    boxes: r.boxes.map(b => ({ g: b.userData.g, sealed: !!b.userData.sleeve })) }; }
function pickCol(i) {
  if (ST.intro.on) BSM.shelfart.skipFill();
  const wr = wideRow();
  if (wr >= 0 && !ST.holding && !ST.heldCase && !ST.libHeld) { ST.wide = false; ST.zoomAt = performance.now(); ST.rowI = wr; }
  else if (!touchFree()) return false;
  const r = ST.rows[ST.rowI]; if (!r || !r.boxes.length) return false; i = Math.max(0, Math.min(r.boxes.length - 1, i | 0));
  ST.lastInput = ST.lastNav = BSM.reader.woke(); ST.colI = i; ST.hooks.onSelect && ST.hooks.onSelect(BSM.tv.current()); return true; }
ST.ray=null;;
function pickAt(x, y) {
  if (!ST.active || !ST.camera || !ST.canvas || !ST.scene) return null; const THREE = T(), rc = ST.canvas.getBoundingClientRect(); if (!rc.width || !rc.height) return null;
  ST.ray = ST.ray || new THREE.Raycaster(); ST.scene.updateMatrixWorld(); ST.camera.updateMatrixWorld();
  const list = [], at = new Map(); ST.rows.forEach((r, ri) => r.boxes.forEach((b, ci) => { if (b.visible) { list.push(b); at.set(b, [ri, ci]); } }));
  if (ST.heldCase && !at.has(ST.heldCase)) { list.push(ST.heldCase); at.set(ST.heldCase, [ST.rowI, ST.colI]); }

  const lh = ST.libHeld && ST.libHeld.mesh; if (lh && lh.parent && !at.has(lh)) { list.push(lh); at.set(lh, [ST.rowI, ST.colI]); }
  let hit = null;
  for (const [ox, oy] of [[0, 0], [-14, 0], [14, 0], [0, -14], [0, 14]]) {
    ST.ray.setFromCamera(new THREE.Vector2((x + ox - rc.left) / rc.width * 2 - 1, -((y + oy - rc.top) / rc.height) * 2 + 1), ST.camera);
    if ((hit = ST.ray.intersectObjects(list, true)[0])) break; }
  if (!hit) return null;
  let o = hit.object; while (o && !at.has(o)) o = o.parent; if (!o) return null; const [row, col] = at.get(o), wr = wideRow();
  return { row, col, sel: wr < 0 && row === ST.rowI && col === ST.colI, held: o === ST.heldCase || !!(lh && o === lh) }; }
function unwrapCol(i) { const r = ST.rows[ST.rowI]; if (!ST.active || !r) return false;
  if (ST.heldCase) { if (r.boxes[i] !== ST.heldCase) return false; const ok = BSM.delivery.unwrapHeld(); if (ok) ST.hooks.onSelect && ST.hooks.onSelect(BSM.tv.current()); return ok; }
  if (!touchFree() || i !== ST.colI) return false; const b = r.boxes[i]; if (!b || !b.userData.sleeve) return false;
  ST.lastInput = BSM.reader.woke(); BSM.delivery.startUnwrap(b); snd('unlock'); BSM.delivery.endShim(); const m = BSM.delivery.shimMesh(b); b.add(m); ST.shim = { box: b, mesh: m, t: 0, fast: true }; BSM.delivery.burst(b);
  ST.hooks.onSelect && ST.hooks.onSelect(BSM.tv.current()); return true; }
function glStats() { if (!ST.renderer) return null; const i = ST.renderer.info; let lights = 0, shadowL = 0; ST.scene && ST.scene.traverse(o => { if (o.isLight && o.visible && o.intensity > 0) { lights++; if (o.castShadow) shadowL++; } }); return { calls: i.render.calls, tris: i.render.triangles, geos: i.memory.geometries, texs: i.memory.textures, progs: (i.programs || []).length, progNames: (i.programs || []).map(p => p.name + '#' + p.id), lights, shadowL, pr: ST.renderer.getPixelRatio(), aa: !!(ST.renderer.getContext().getContextAttributes() || {}).antialias, shadows: ST.renderer.shadowMap.enabled }; }
window.Museum={ _peek: () => ST.peek ? { pack: ST.peek.pack, info: ST.peek.info, discW: ST.peek.discW, k: ST.peek.k } : null , _perf: reset => { const o = Object.assign({}, BSM.room.facc), r = ST.rows[ST.rowI]; o.pending = r ? r.boxes.filter((b, i) => Math.abs(i - ST.colI) <= 4 && !b.userData.mail && !b.userData.frontLoaded).length : -1; if (reset) Object.keys(BSM.room.facc).forEach(k => BSM.room.facc[k] = 0); return o; }, stats: glStats, tvShow: BSM.tv.tvShow, tvCard: BSM.tv.tvCard, tvStatic: BSM.tv.tvStatic, tvOff: BSM.tv.tvOff, tvVolume: BSM.tv.tvVolume, watchTv: BSM.tv.watchTv, tvMeta: () => ST.tv && ST.tv.power ? ST.tv.meta : null, tvPower: on => { BSM.tv.tvPower(!!on); ST.hooks.onSelect && ST.hooks.onSelect(BSM.tv.current()); }, tvPowered: () => !!(ST.tv && ST.tv.power), tvAvail: () => !!ST.tv, showTv: BSM.room.showTv, _tv: () => ST.tv && { mode: ST.tv.mode, power: ST.tv.power, pow: ST.tv.pow, gain: ST.tv.gain, gt: ST.tv.gT, base: ST.tv.base, vol: ST.tv.video ? ST.tv.video.volume : null, box: [ST.tv.box.min.x, ST.tv.box.max.x, ST.tv.box.min.y, ST.tv.box.max.y], card: ST.tv.card && ST.tv.card.title, crt: ST.tvM && ST.tvM.U.uCrt.value, prog: ST.tv.screen.material === (ST.tvM && ST.tvM.screenV) ? 'video' : 'still' }, lightFade: () => ST.lightK, _dv: () => ST.delivery && { rot: ST.delivery.rot, shown: ST.delivery.shown, ot: ST.delivery.open && ST.delivery.open.t }, skipDelivery: BSM.delivery.skipDelivery, setHoldA: v => { ST.holdA = !!v; if (ST.holdA) BSM.reader.nudge(); }, resealAll: BSM.delivery.resealAll, opened: () => ST.unwrapped.size, preloadModel: BSM.models.preloadModel, _snapCam: () => { ST.snapCam = true; }, _cam: () => ({ x: ST.camP.x, y: ST.camP.y, z: ST.camP.z, tx: ST.lastTg ? ST.lastTg.x : 0, ty: ST.lastTg ? ST.lastTg.y : 0, tz: ST.lastTg ? ST.lastTg.z : 0, on: BSM.reader.tw.on, s: BSM.reader.tw.s, t: BSM.reader.tw.t, d: BSM.reader.tw.d, zoom: BSM.reader.tw.zoom, key: ST.twKey, pre: ST.preOn ? ST.preRow : -1, fk: ST.wideFrame ? ST.wideFrame.userData.k : 0, up: BSM.room.fst.up, fr: BSM.room.fst.fr, sp: BSM.room.fst.sp, sh: BSM.room.fst.sh, row: BSM.room.fst.row, js: BSM.room.fst.jsMs, upQ: BSM.room.upQ.length }), setRoomView: on => { ST.roomView = !!on; ST.lastInput = BSM.reader.woke(); }, setGuideView: on => { ST.guideView = !!on; ST.lastInput = BSM.reader.woke(); }, setLibrary: BSM.tv.setLibrary, consoleFit: BSM.shelfart.consoleFit, setConsoleFit: BSM.shelfart.setConsoleFit, toConsole: BSM.shelfart.toConsole, setRoom: BSM.room.setRoom, room: () => Object.assign({}, ST.room), handX: BSM.reader.handX, handY: BSM.reader.handY, handState: BSM.reader.handState, wrapPull: BSM.delivery.wrapPull, unwrapHeld: BSM.delivery.unwrapHeld, zoomHand: BSM.reader.zoomHand, panHand: BSM.reader.panHand, leanHand: BSM.reader.leanHand, turnPage: BSM.reader.turnPage, readerZoom: BSM.reader.readerZoom, readerPan: BSM.reader.readerPan, lights: () => Object.entries(LIGHTS).map(([id, l]) => [id, l.name]), setLighting, lighting: () => ST.lightId, _rows: () => ST.rows, _rack: () => ST.rack && ST.rack.items, available, open: BSM.shelfart.open, close: BSM.shelfart.close, warm: BSM.shelfart.warm, _lights: () => { let n = 0, spots = 0; if (ST.scene) ST.scene.traverseVisible(o => { if (o.isLight) { n++; if (o.isSpotLight) spots++; } }); return { n, spots }; }, setPaused: (p, why = 'x') => { if (p) pauseWhy.add(why); else pauseWhy.delete(why); ST.paused = pauseWhy.size > 0; if (!ST.paused && ST.active && !ST.raf) { ST.lastT = 0; ST.raf = requestAnimationFrame(BSM.loop.frame); } }, wake: () => { if (window.bsPlatform && window.bsPlatform.os === 'android') ST.lastInput = BSM.reader.woke(); } , sleeping: () => pauseWhy.has('idle') , setShadows: on => { window.__musNoShadows = !on; if (ST.renderer) { ST.renderer.shadowMap.enabled = BSM.room.wantShadows(); ST.renderer.shadowMap.needsUpdate = true; ST.rows.forEach(r => { r.lamp.castShadow = false; }); ST.shadowRow = -1; } }, move: BSM.reader.move, jump: BSM.reader.jump, activate: BSM.reader.activate, back: BSM.reader.back, bottomRow, pickCol, pickAt, unwrapCol, refreshArt: BSM.shelfart.refreshArt, turn: BSM.reader.turn, release: BSM.reader.release, skipFill: BSM.shelfart.skipFill, current: BSM.tv.current, fanLift: BSM.tv.fanLift , isActive: () => ST.active, isHolding: () => !!ST.holding || !!ST.heldCase || !!ST.libHeld, isHoldingCase: () => !!ST.heldCase, isFilling: () => ST.intro.on, isWide: () => ST.wide, setRow: i => { ST.rowI = Math.max(0, i | 0); ST.colI = 0; } };
BSM.api={bottomRow,caseGroups,dynRes,glStats,pickAt,pickCol,touchFree,unwrapCol,wideRow};
})();
