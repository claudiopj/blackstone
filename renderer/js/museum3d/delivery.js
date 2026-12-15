(function(){
"use strict";
const BSM=window.BSM,ST=BSM.S;
const {DEG,DEPTH,H,ROW,T,applyLight,snd}=BSM.core;
const dvShelf = list => { const names = [...new Set(list.map(b => (ST.rows[b.userData.ri] || {}).name || ''))]; return names.length === 1 ? names[0] : `${names.length} shelves`; };
function buildDelivery(list) {
  const THREE = T(), n = list.length, crate = n >= BSM.models.CRATE_MIN, shelf = String(dvShelf(list)).toUpperCase();
  const caseW = Math.max(...list.map(b => (ST.rows[b.userData.ri] || {}).w || H * .7)), ph = H * (crate ? 1.04 : 1.06), pw = crate ? Math.max(H * 1.75, caseW * 2.2) : Math.max(caseW * 1.14, H * Math.min(1.3, .7 + .14 * (n - 1))), pd = crate ? H * .85 : H * .7, t = crate ? .02 : .012;
  const g = new THREE.Group(), mats = [], add = (geo, mat, x, y, z, par) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); (par || g).add(m); return m; };
  const rec = n === 1 ? (ST.mailAt[String(list[0].userData.g.id)] || { at: Date.now(), no: 0 }) : { at: Date.now(), no: 0 };
  const date = new Date(rec.at).toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: 'numeric' });
  const lines = (x, W, k, v, y, small) => { x.font = '600 12px Lexend, sans-serif'; x.fillStyle = '#6b5a44'; x.fillText(k, 26, y); x.font = `700 ${small ? 18 : 19}px Lexend, sans-serif`; x.fillStyle = '#2a2018'; let s = String(v); while (x.measureText(s).width > W - 52 && s.length > 3) s = s.slice(0, -1); x.fillText(s, 26, y + 21); };
  let lid = null, flaps = null, tapeF = null;
  if (crate) {
    const slat = BSM.room.canvasTex(256, 256, (x, W, Hh) => { x.fillStyle = '#c99b62'; x.fillRect(0, 0, W, Hh); for (let i = 0; i < 4; i++) { const y = i * Hh / 4; x.fillStyle = `rgb(${190 + (i * 13) % 20},${142 + (i * 7) % 14},${88 + (i * 5) % 12})`; x.fillRect(0, y + 3, W, Hh / 4 - 6); x.fillStyle = 'rgba(60,35,10,.55)'; x.fillRect(0, y, W, 3);
        for (let k = 0; k < 40; k++) { x.fillStyle = `rgba(90,55,20,${Math.random() * .12})`; x.fillRect(Math.random() * W, y + 4 + Math.random() * (Hh / 4 - 10), 20 + Math.random() * 60, 1); } x.fillStyle = 'rgba(40,30,20,.7)'; x.fillRect(10, y + Hh / 8, 4, 4); x.fillRect(W - 14, y + Hh / 8, 4, 4); } });
    slat.wrapS = slat.wrapT = THREE.RepeatWrapping; slat.repeat.set(Math.max(1, pw / .55), 1);
    const wood = new THREE.MeshStandardMaterial({ map: slat, roughness: .85, transparent: true }), dark = new THREE.MeshStandardMaterial({ color: 0x3a2814, roughness: 1, transparent: true });
    add(new THREE.BoxGeometry(pw, t, pd), wood, 0, -ph / 2 + t / 2, 0); add(new THREE.BoxGeometry(pw, ph, t), dark, 0, 0, -pd / 2 + t / 2);
    [-1, 1].forEach(sx => add(new THREE.BoxGeometry(t, ph, pd), wood, sx * (pw / 2 - t / 2), 0, 0)); add(new THREE.BoxGeometry(pw, ph, t), wood, 0, 0, pd / 2 - t / 2);
    lid = new THREE.Group(); lid.position.set(0, ph / 2, 0); g.add(lid); add(new THREE.BoxGeometry(pw + .02, t * 1.4, pd + .02), wood, 0, t * .7, 0, lid);
    const sh = ph * .26, sten = BSM.room.canvasTex(512, 200, (x, W, Hh) => { x.clearRect(0, 0, W, Hh); x.fillStyle = 'rgba(30,20,10,.82)'; x.textAlign = 'center'; x.font = '900 86px Lexend, sans-serif'; x.fillText('BLACKSTONE', W / 2, 96); x.font = '800 30px Lexend, sans-serif'; x.fillText("COLLECTOR'S CRATE", W / 2, 150); x.font = '700 22px Lexend, sans-serif'; x.fillText('↑  THIS SIDE UP  ↑', W / 2, 186); });
    const stenM = new THREE.MeshStandardMaterial({ map: sten, transparent: true, roughness: .9 }); add(new THREE.PlaneGeometry(sh * 512 / 200, sh), stenM, -pw * .17, ph * .14, pd / 2 + .003);
    const lw = H * .36, listT = BSM.room.canvasTex(300, 360, (x, W, Hh) => { x.fillStyle = '#f4efe4'; x.fillRect(0, 0, W, Hh); x.strokeStyle = '#2a2018'; x.lineWidth = 3; x.strokeRect(6, 6, W - 12, Hh - 12); x.fillStyle = '#2a2018'; x.textAlign = 'center'; x.font = '800 24px Lexend, sans-serif'; x.fillText('PACKING LIST', W / 2, 44); x.fillRect(22, 58, W - 44, 2); x.textAlign = 'left';
        lines(x, W, 'CONTENTS', `${n} games`, 90); lines(x, W, 'SHELF', shelf, 140); lines(x, W, 'DELIVERED TO', ST.owner || 'The Collection', 190); lines(x, W, 'CONDITION', 'Factory sealed', 240);
        x.font = '500 12px Lexend, sans-serif'; x.fillStyle = '#6b5a44'; x.fillText('Arrived ' + date, 26, 300); x.fillStyle = '#2a2018'; for (let i = 0; i < 40; i++) x.fillRect(26 + i * 6.2, 312, 1 + (i * 7 % 3), 30); });
    const listM = new THREE.MeshStandardMaterial({ map: listT, transparent: true, roughness: .7 }); add(new THREE.PlaneGeometry(lw, lw * 360 / 300), listM, pw / 2 - lw * .72, -ph * .1, pd / 2 + .004);
    mats.push(wood, dark, stenM, listM);
  } else {
    const card = new THREE.MeshStandardMaterial({ map: BSM.models.boxTex(), roughness: .9, metalness: 0, transparent: true }), inner = new THREE.MeshStandardMaterial({ color: 0x5a3c1c, roughness: 1, transparent: true });
    const tapeM = new THREE.MeshStandardMaterial({ color: 0xd9b27a, roughness: .35, metalness: 0, transparent: true, opacity: .92 });
    add(new THREE.BoxGeometry(pw, t, pd), card, 0, -ph / 2 + t / 2, 0); [-1, 1].forEach(sx => add(new THREE.BoxGeometry(t, ph, pd), card, sx * (pw / 2 - t / 2), 0, 0));
    add(new THREE.BoxGeometry(pw, ph, t), inner, 0, 0, -pd / 2 + t / 2); add(new THREE.BoxGeometry(pw, ph, t), card, 0, 0, pd / 2 - t / 2);
    const label = BSM.room.canvasTex(320, 420, (x, W, Hh) => { x.fillStyle = '#f4efe4'; x.fillRect(0, 0, W, Hh); x.strokeStyle = '#2a2018'; x.lineWidth = 4; x.strokeRect(8, 8, W - 16, Hh - 16);
        x.fillStyle = '#2a2018'; x.textAlign = 'center'; x.font = '800 28px Lexend, sans-serif'; x.fillText('BLACKSTONE', W / 2, 50); x.font = '700 13px Lexend, sans-serif'; x.fillText("COLLECTOR'S DELIVERY", W / 2, 70); x.fillRect(24, 84, W - 48, 3); x.textAlign = 'left';
        lines(x, W, 'DELIVERED TO', ST.owner || 'The Collection', 108, 1); lines(x, W, 'SHELF', shelf, 152, 1);
        lines(x, W, n === 1 ? 'ITEM' : 'CONTENTS', n === 1 ? (rec.no ? 'No. ' + String(rec.no).padStart(4, '0') : 'New arrival') : `${n} games`, 196, 1); lines(x, W, 'CONDITION', 'Factory sealed', 240, 1);
        x.font = '500 12px Lexend, sans-serif'; x.fillStyle = '#6b5a44'; x.fillText('Arrived ' + date, 26, 290); x.fillStyle = '#2a2018'; for (let i = 0; i < 46; i++) x.fillRect(26 + i * 5.6, 300, 1 + (i * 7 % 3), 46);
        x.save(); x.translate(W / 2 + 34, 384); x.rotate(-.1); x.strokeStyle = '#b3261e'; x.fillStyle = '#b3261e'; x.lineWidth = 4; x.strokeRect(-104, -22, 208, 42); x.font = '800 19px Lexend, sans-serif'; x.textAlign = 'center'; x.fillText('HANDLE WITH CARE', 0, 7); x.restore(); });
    const labM = new THREE.MeshStandardMaterial({ map: label, roughness: .7, transparent: true }), lh = Math.min(ph * .8, pw * .78 * 420 / 320); add(new THREE.PlaneGeometry(lh * 320 / 420, lh), labM, n === 1 ? 0 : -pw * .18, -ph * .06, pd / 2 + .002);
    flaps = [-1, 1].map(sx => { const hinge = new THREE.Group(); hinge.position.set(sx * pw / 2, ph / 2, 0); g.add(hinge); add(new THREE.BoxGeometry(pw / 2, t, pd), card, -sx * pw / 4, t / 2, 0, hinge); add(new THREE.BoxGeometry(pw * .09, t * .5, pd * 1.02), tapeM, -sx * (pw / 2 - pw * .045), t + .002, 0, hinge); return hinge; });
    tapeF = add(new THREE.BoxGeometry(pw * .18, ph * .22, t * .5), tapeM, 0, ph / 2 - ph * .11, pd / 2 + .004);
    mats.push(card, inner, tapeM, labM);
  }

  g.position.set(0, -50, 0); g.scale.setScalar(BSM.models.DV_S); ST.scene.add(g);
  if (!ST.dvAnchor) { ST.dvAnchor = new THREE.Object3D(); } ST.scene.add(ST.dvAnchor); if (!ST.dvV) ST.dvV = { a: new THREE.Vector3(), b: new THREE.Vector3(), f: new THREE.Vector3(), qs: new THREE.Quaternion(), qe: new THREE.Quaternion(), qy: new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), -Math.PI / 2) };
  ST.delivery = { g, crate, list, mats, ph, pw, lid, flaps, tapeF, userData: { pull: 0 }, t: 0, shown: false, open: null, n, rot: { x: 0, y: 0, tx: 0, ty: 0 } };
  const mrows = new Set(list.map(b => b.userData.ri)); ST.delivery.rows = [...mrows].map(i => ST.rows[i]);
}
const dvStag = n => Math.min(.34, 3.4 / n), dvS0 = (k, n) => .7 + k * dvStag(n), dvEnd = n => dvS0(n - 1, n) + 1.35;
ST.opening=null;
ST.dvFrom=null;;
function placeDelivery(lift) { const d = ST.delivery, v = ST.dvV; ST.camera.getWorldDirection(v.f); d.g.position.copy(ST.camera.position).addScaledVector(v.f, BSM.models.DV_DIST); d.g.quaternion.copy(ST.camera.quaternion); d.g.translateY(-.24 + lift); }
function stepDelivery(dt, now) {
  const d = ST.delivery; if (!d) return; const sm2 = (a, b0, x) => BSM.reader.ss(Math.max(0, Math.min(1, (x - a) / (b0 - a))));
  if (!d.shown) { if (ST.intro.on || ST.prep) return; d.shown = true; d.t = 0; snd('slide'); setTimeout(() => snd('caseOpen'), 260); ST.hooks.onSelect && ST.hooks.onSelect(BSM.tv.current()); }
  d.t += dt; const pop = Math.min(1, d.t / .6), back = pop < 1 ? 1 + 2.2 * Math.pow(pop - 1, 3) + 1.2 * Math.pow(pop - 1, 2) : 1;
  const drop = (1 - BSM.reader.ss(Math.min(1, d.t / .45))) * .55, bump = d.t > .45 && d.t < .8 ? Math.sin((d.t - .45) / .35 * Math.PI) * .025 : 0;
  placeDelivery(drop + bump); d.g.scale.setScalar(BSM.models.DV_S * Math.max(.01, back));
  const ro = d.rot, kr = 1 - Math.exp(-dt * (d.open ? 9 : 7)); ro.y = BSM.reader.sm(ro.y, ro.ty, kr); ro.x = BSM.reader.sm(ro.x, ro.tx, kr); d.g.rotateX(ro.x); d.g.rotateY(ro.y); d.g.updateMatrixWorld();
  if (!d.open) { const pull = d.userData.pull || 0, wob = Math.max(0, Math.sin(now / 900)) ** 12 * .04; d.g.rotateZ((Math.random() - .5) * .03 * pull + Math.sin(now / 70) * wob); d.g.rotateY(Math.sin(now / 1400) * .05); d.g.updateMatrixWorld(); return; }
  const o = d.open, n = d.n, end = dvEnd(n); o.t = Math.min(end, o.t + dt); const t = o.t, ph = d.ph, v = ST.dvV;
  if (o.t < .55 && (Math.abs(d.rot.y) > .02 || Math.abs(d.rot.x) > .02)) o.t = Math.min(o.t, .02);

  if (d.crate) { const l = sm2(0, .5, t); d.lid.position.y = ph / 2 + l * .45; d.lid.rotation.x = -l * .6; d.lid.position.z = -l * .35; d.lid.visible = t < 1.1; }
  else { d.tapeF.scale.y = 1 - sm2(0, .3, t); d.tapeF.visible = d.tapeF.scale.y > .02; const fl = sm2(.15, .7, t) * 2.1; d.flaps[0].rotation.z = fl; d.flaps[1].rotation.z = -fl; }
  if (t > .35 && !o.burst) { o.burst = true; ST.dvAnchor.position.copy(d.g.position); ST.dvAnchor.translateY(0); burst(ST.dvAnchor); snd('caseOpen'); }

  const op = k => sm2(dvS0(k, n) + .5, dvS0(k, n) + 1.15, t);
  d.rows.forEach(r => { let shift = 0; r.boxes.forEach(bx => { const u = bx.userData; if (u.finalX == null) return; const x = u.finalX - shift * r.pitch; if (u.mail) { u.flyX = x; shift += 1 - op(u.mk); } else if (Math.abs(u.home.x - x) > 1e-5) { u.home.x = x; bx.position.x = x; } }); });
  ST.shadowDirty = true;

  d.list.forEach((bx, k) => { const u = bx.userData, s0 = dvS0(k, n), up = sm2(s0, s0 + .5, t), go = sm2(s0 + .5, s0 + 1.25, t); if (up <= 0) return;
    if (!d.skipping && !u.frontLoaded && !u.frontQ) { u.frontQ = true; BSM.shelfart.loadFront(bx); }
    if (!bx.visible) { bx.visible = true; if (!d.skipping && (k < 10 || k % 5 === 0)) snd('slide'); }
    const cols = Math.min(n, 5), xk = n === 1 ? 0 : ((k % cols) / Math.max(1, cols - 1) - .5) * d.pw * .55;
    const bh = (ST.rows[u.ri] && ST.rows[u.ri].ch) || H; v.a.set(xk, -ph / 2 + bh / 2 + .015 + up * (bh + .1), 0); d.g.localToWorld(v.a);
    const r = ST.rows[u.ri]; v.b.set(u.flyX != null ? u.flyX : u.finalX, u.home.y, u.home.z); r.group.localToWorld(v.b);
    v.a.lerp(v.b, go); v.a.y += Math.sin(Math.PI * go) * .3; r.group.worldToLocal(v.a); bx.position.copy(v.a);
    v.qs.copy(d.g.quaternion).multiply(v.qy); v.qe.identity(); bx.quaternion.copy(v.qs).slerp(v.qe, BSM.reader.ss(go)); bx.scale.setScalar(BSM.models.DV_S + (1 - BSM.models.DV_S) * go);
    if (go >= 1 && !u.landed) { u.landed = true; if (!d.skipping && (k < 10 || k % 5 === 0)) snd('slideBack'); } });

  const gone = sm2(dvS0(n - 1, n) + .45, dvS0(n - 1, n) + 1, t); if (gone > 0) { d.mats.forEach((m, i) => { m.opacity = (!d.crate && i === 2 ? .92 : 1) * (1 - gone); m.depthWrite = gone < .5; }); d.g.translateY(-gone * .5); }
  if (t >= end) finishDelivery();
}
function finishDelivery() { const d = ST.delivery; if (!d) return;
  let acq = {}; try { acq = JSON.parse(localStorage.getItem('museum-acquired') || '{}') || {}; } catch {}
  d.rows.forEach(r => r.boxes.forEach(bx => { const u = bx.userData; if (u.finalX == null) return; u.home.x = u.finalX; bx.position.copy(u.home); bx.rotation.set(0, 0, 0); bx.scale.setScalar(1); bx.visible = true; delete u.finalX; delete u.flyX; }));
  d.list.forEach(bx => { const u = bx.userData, id = String(u.g.id); u.mail = false; delete u.mk; delete u.landed; delete u.frontQ; u.isNew = true; ST.mailSet.delete(id); acq[id] = { at: Date.now(), no: (ST.mailAt[id] && ST.mailAt[id].no) || 0 }; delete ST.mailAt[id]; });
  try { localStorage.setItem('museum-acquired', JSON.stringify(acq)); localStorage.setItem('museum-mail', JSON.stringify([...ST.mailSet])); localStorage.setItem('museum-mail-at', JSON.stringify(ST.mailAt)); } catch {}
  dropDelivery(); ST.opening = null; ST.shadowDirty = true; ST.selKey = ''; snd('slideBack'); ST.hooks.onSelect && ST.hooks.onSelect(BSM.tv.current()); }
function dropDelivery() { const d = ST.delivery; if (!d) return; ST.delivery = null; if (ST.pullCase === d) ST.pullCase = null; if (d.g.parent) d.g.parent.remove(d.g);
  d.g.traverse(o => { if (o.geometry) o.geometry.dispose(); }); d.mats.forEach(m => { if (m.map && m.map !== ST.cardT) m.map.dispose(); m.dispose(); }); }
function openDelivery() { const d = ST.delivery; if (!d || d.open || !d.shown) return false; d.open = { t: 0, burst: false }; d.rot.y = Math.atan2(Math.sin(d.rot.y), Math.cos(d.rot.y)); d.rot.ty = 0; d.rot.tx = 0;  d.userData.pull = 0; ST.opening = d; snd('unlock'); setTimeout(() => snd('caseOpen'), 180); ST.hooks.onSelect && ST.hooks.onSelect(BSM.tv.current()); return true; }
function skipOpening() { const d = ST.delivery; if (!d) { ST.opening = null; return false; } if (!d.shown) { d.shown = true; } if (!d.open) d.open = { t: 0, burst: true }; d.skipping = true; d.open.t = 1e9; stepDelivery(0, performance.now()); return true; }
function skipDelivery(back) { if (!ST.delivery) return false; skipOpening(); if (back && ST.dvFrom && ST.rows[ST.dvFrom.rowI]) { ST.rowI = ST.dvFrom.rowI; ST.colI = Math.min(ST.dvFrom.colI, ST.rows[ST.rowI].boxes.length); ST.selKey = ''; ST.hooks.onSelect && ST.hooks.onSelect(BSM.tv.current()); } return true; }
const selParcel = () => ST.delivery && ST.delivery.shown && !ST.delivery.open && !ST.heldCase ? ST.delivery : null;
ST.unwrapped=new Set();
ST.sleeveM=null;
ST.shimTex=null;
ST.shimM=null;
ST.shim=null;
ST.shimNext=0;
ST.unwraps=[];;
const libKey = d => 'lib:' + d.id, libSealed = d => !!d && !ST.unwrapped.has(libKey(d));
function libInHand() {
  if (ST.libHeld && ST.libHeld.temp) return { d: ST.libHeld.d, mesh: ST.libHeld.mesh, bag: ST.libHeld.bag, z: (ST.libHeld.d.kind === 'guide' ? .035 : .012) / 2 + .012, it: ST.libHeld };
  if (ST.fan && !ST.fan.closing) { const sl = ST.fan.slots.get(ST.fan.i); return sl ? { d: sl.d, mesh: sl.mesh, bag: sl.bag, z: .012, sl } : { d: ST.fan.it.box.issues[ST.fan.i], mesh: null, bag: null, pending: true }; }
  if (ST.libHeld) return { d: ST.libHeld.d, mesh: ST.libHeld.mesh, bag: ST.libHeld.bag, z: (ST.libHeld.d.kind === 'guide' ? .035 : .012) / 2 + .012, it: ST.libHeld };
  return null; }
function libWrappedNow() { const h = !ST.heldCase && libInHand(); return !!(h && (h.bag || h.pending) && libSealed(h.d)); }
function loadUnwrapped() { try { ST.unwrapped = new Set(JSON.parse(localStorage.getItem('museum-unwrapped') || '[]').map(String)); } catch { ST.unwrapped = new Set(); } }
ST.bagM0=null;;
function bagMat() { const s0 = sleeveMat(); if (!ST.bagM0 || ST.bagM0.userData.from !== s0) { if (ST.bagM0) { try { ST.bagM0.dispose(); } catch {} } ST.bagM0 = s0.clone(); ST.bagM0.opacity = .5; ST.bagM0.userData.from = s0; } return ST.bagM0; }
function sleeveMat() {
  if (ST.sleeveM) return ST.sleeveM; const THREE = T();

  const film = BSM.room.canvasTex(256, 256, (x, w, h) => {
    x.fillStyle = 'rgba(235,242,255,.32)'; x.fillRect(0, 0, w, h);
    for (let i = 0; i < 9; i++) { const y0 = Math.random() * h * 1.4 - h * .2, a = .18 + Math.random() * .32, wd = 3 + Math.random() * 16; const g = x.createLinearGradient(0, y0, w, y0 - w * .55); g.addColorStop(0, 'rgba(255,255,255,0)'); g.addColorStop(.5, `rgba(255,255,255,${a})`); g.addColorStop(1, 'rgba(255,255,255,0)'); x.strokeStyle = g; x.lineWidth = wd; x.beginPath(); x.moveTo(0, y0); x.lineTo(w, y0 - w * .55); x.stroke(); }
    for (let i = 0; i < 5; i++) { x.strokeStyle = `rgba(255,255,255,${.25 + Math.random() * .2})`; x.lineWidth = 1; x.beginPath(); const sx = Math.random() * w, sy = Math.random() * h; x.moveTo(sx, sy); x.lineTo(sx + (Math.random() - .5) * 60, sy + 20 + Math.random() * 60); x.stroke(); }
    const r = x.createLinearGradient(0, 0, w, 0); r.addColorStop(0, 'rgba(255,255,255,.95)'); r.addColorStop(.06, 'rgba(255,255,255,0)'); r.addColorStop(.94, 'rgba(255,255,255,0)'); r.addColorStop(1, 'rgba(255,255,255,.95)'); x.fillStyle = r; x.fillRect(0, 0, w, h);
    const r2 = x.createLinearGradient(0, 0, 0, h); r2.addColorStop(0, 'rgba(255,255,255,.95)'); r2.addColorStop(.05, 'rgba(255,255,255,0)'); r2.addColorStop(.95, 'rgba(255,255,255,0)'); r2.addColorStop(1, 'rgba(255,255,255,.95)'); x.fillStyle = r2; x.fillRect(0, 0, w, h);
  });
  ST.sleeveM = new THREE.MeshPhysicalMaterial({ color: 0xffffff, map: film, transparent: true, opacity: .78, roughness: .04, metalness: 0, clearcoat: 1, clearcoatRoughness: .03, depthWrite: false, side: THREE.FrontSide });
  return ST.sleeveM;
}
function shimMat() {
  const THREE = T();
  if (!ST.shimTex) {
    const c = document.createElement('canvas'); c.width = c.height = 256; const x = c.getContext('2d');
    const gr = x.createLinearGradient(0, 0, 256, 256);
    [[0, 'rgba(0,0,0,0)'], [.38, 'rgba(255,70,160,0)'], [.42, 'rgba(255,70,160,.85)'], [.46, 'rgba(255,220,80,.85)'], [.5, 'rgba(90,255,200,.85)'], [.54, 'rgba(90,140,255,.85)'], [.58, 'rgba(230,90,255,.8)'], [.62, 'rgba(0,0,0,0)'], [1, 'rgba(0,0,0,0)']].forEach(([o, col]) => gr.addColorStop(o, col));
    x.fillStyle = gr; x.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 70; i++) { const px = 8 + Math.random() * 240, py = 8 + Math.random() * 240; x.fillStyle = `rgba(255,255,255,${.4 + Math.random() * .6})`; x.fillRect(px, py, 1.5, 1.5); }

    ST.shimTex = new THREE.CanvasTexture(c); ST.shimTex.repeat.set(.5, .5); if (THREE.SRGBColorSpace) ST.shimTex.colorSpace = THREE.SRGBColorSpace;
  }

  if (!ST.shimM) ST.shimM = new THREE.MeshBasicMaterial({ map: ST.shimTex, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false });
  return ST.shimM;
}
function startUnwrap(b) {
  const u = b.userData, sl = u.sleeve; if (!sl) return false;
  u.sleeve = null; ST.unwrapped.add(String(u.g.id)); try { localStorage.setItem('museum-unwrapped', JSON.stringify([...ST.unwrapped])); } catch {}
  if (ST.shim && ST.shim.box === b) endShim();
  sl.material = sl.material.clone(); ST.unwraps.push({ sl, b, t: 0, p0: sl.position.clone() }); snd('page'); setTimeout(() => snd('flip'), 260);
  return true;
}
function unwrapLib(h) {
  const d = h.d; if (!libSealed(d) || !h.bag || !h.mesh) return false;
  ST.unwrapped.add(libKey(d)); try { localStorage.setItem('museum-unwrapped', JSON.stringify([...ST.unwrapped])); } catch {}
  if (ST.shim) endShim();
  const bag = h.bag; if (bag.material === ST.bagM0) bag.material = ST.bagM0.clone(); ST.unwraps.push({ sl: bag, b: h.mesh, t: 0, p0: bag.position.clone(), lib: true });
  if (h.it) h.it.bag = null; if (h.sl) h.sl.bag = null;
  if (ST.rack) ST.rack.items.forEach(it => { if (it.d.id === d.id && it.bag && it.bag !== bag) { it.mesh.remove(it.bag); it.bag = null; } });
  snd('page'); setTimeout(() => snd('flip'), 260); snd('unlock');
  const m = libShimMesh(h); h.mesh.add(m); ST.shim = { box: h.mesh, mesh: m, t: 0, fast: true }; burst(h.mesh);
  ST.hooks.onSelect && ST.hooks.onSelect(BSM.tv.current()); return true;
}
function resealAll() {
  const n = ST.unwrapped.size; if (!n) return 0; const THREE = T();
  BSM.tv.closeFan(true); ST.libHeld = null; endShim(); ST.unwraps.forEach(w => { try { w.b.remove(w.sl); w.sl.material.dispose(); } catch {} }); ST.unwraps = []; ST.libPullBag = null; ST.libPull = 0;
  ST.unwrapped = new Set(); try { localStorage.setItem('museum-unwrapped', '[]'); } catch {}
  ST.rows.forEach(rw => rw.boxes.forEach(b => { const u = b.userData; if (u.sleeve || !rw.sleeveGeo || b === ST.heldCase) return; const sl = new THREE.Mesh(rw.sleeveGeo, sleeveMat()); sl.renderOrder = 3; sl.userData.sleeveGeo = rw.sleeveGeo; b.add(sl); u.sleeve = sl; }));
  if (ST.rack) ST.rack.items.forEach(it => { if (it.bag) return; const bag = new THREE.Mesh(it.d.kind === 'guide' ? ST.rack.bagG : ST.rack.bagM, bagMat()); bag.position.y = BSM.shelfart.RACK_H * .025; bag.renderOrder = 3; bag.userData.keepMat = true; it.mesh.add(bag); it.bag = bag; });
  ST.shadowDirty = true; ST.hooks.onSelect && ST.hooks.onSelect(BSM.tv.current()); return n;
}
function libShimMesh(h) { const THREE = T(), m = new THREE.Mesh(new THREE.PlaneGeometry(BSM.shelfart.RACK_W, BSM.shelfart.RACK_H), shimMat()); m.position.z = h.z; m.renderOrder = 4; m.userData.ownGeo = true; return m; }
ST.pullCase=null;;
function wrapPull(p) { p = Math.max(0, Math.min(1, p || 0)); if (p > 0) BSM.reader.nudge();
  if (p <= 0) { ST.libPull = 0; if (ST.pullCase) { ST.pullCase.userData.pull = 0; ST.pullCase = null; } return; }
  const pb = !ST.heldCase && selParcel(); if (pb) { if (ST.pullCase && ST.pullCase !== pb) ST.pullCase.userData.pull = 0; pb.userData.pull = p; ST.pullCase = pb; return; }
  const h = !ST.heldCase && libInHand();
  if (h) { if (h.bag && libSealed(h.d)) { if (ST.libPullBag && ST.libPullBag !== h.bag) relaxBag(ST.libPullBag); if (h.bag.material === ST.bagM0) h.bag.material = ST.bagM0.clone(); ST.libPull = p; ST.libPullBag = h.bag; } return; }
  const b = ST.heldCase, u = b && b.userData, sl = u && u.sleeve; if (!sl) return; if (ST.pullCase && ST.pullCase !== b) ST.pullCase.userData.pull = 0; if (sl.material === ST.sleeveM) sl.material = ST.sleeveM.clone(); u.pull = p; ST.pullCase = b; }
function relaxBag(bg) { if (!bg) return; const p0 = bg.userData.p0; bg.scale.setScalar(1); if (ST.unwraps.some(w => w.sl === bg)) return; if (p0) bg.position.copy(p0); if (bg.material !== ST.bagM0 && ST.bagM0) { try { bg.material.dispose(); } catch {} bg.material = ST.bagM0; } if (ST.libPullBag === bg) ST.libPullBag = null; }
function unwrapHeld() {
  if (!ST.heldCase) { const pb = selParcel(); if (pb) { pb.userData.pull = 0; ST.pullCase = null; return openDelivery(); } const h = libInHand(); ST.libPull = 0; return h ? unwrapLib(h) : false; }
  const b = ST.heldCase; if (!b || !b.userData.sleeve) return false; const geo = b.userData.sleeve.userData.sleeveGeo;
  startUnwrap(b); snd('unlock');

  endShim(); const m = shimMesh(b); b.add(m); ST.shim = { box: b, mesh: m, t: 0, fast: true };
  burst(b); return true;
}
ST.sparks=null;
ST.sparkM=null;
ST.libPull=0;
ST.libPullBag=null;;
function burst(b) {
  const THREE = T(); if (ST.sparks) { try { ST.sparks.parent.remove(ST.sparks); ST.sparks.geometry.dispose();  } catch {} ST.sparks = null; }
  const n = 90, pos = new Float32Array(n * 3), vel = []; for (let i = 0; i < n; i++) { pos.set([0, 0, 0], i * 3); const a = Math.random() * Math.PI * 2, e = Math.random() * .9 - .2; vel.push([Math.cos(a) * .5, .35 + e * .6, Math.sin(a) * .5]); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  const cols = new Float32Array(n * 3); for (let i = 0; i < n; i++) { const c = new THREE.Color().setHSL(Math.random(), .9, .7); cols.set([c.r, c.g, c.b], i * 3); } g.setAttribute('color', new THREE.BufferAttribute(cols, 3));
  if (!ST.sparkM) ST.sparkM = new THREE.PointsMaterial({ size: .03, vertexColors: true, transparent: true, opacity: 1, blending: THREE.AdditiveBlending, depthWrite: false });
  ST.sparkM.opacity = 1; ST.sparks = new THREE.Points(g, ST.sparkM);
  ST.sparks.userData = { vel, t: 0 }; b.add(ST.sparks);
}
function stepSparks(dt) { if (!ST.sparks) return; const u = ST.sparks.userData; u.t += dt; const a = ST.sparks.geometry.attributes.position; for (let i = 0; i < u.vel.length; i++) { const v = u.vel[i]; v[1] -= dt * .9; a.array[i * 3] += v[0] * dt; a.array[i * 3 + 1] += v[1] * dt; a.array[i * 3 + 2] += v[2] * dt; } a.needsUpdate = true; ST.sparks.material.opacity = Math.max(0, 1 - u.t / 1.4); if (u.t > 1.4) { try { ST.sparks.parent.remove(ST.sparks); ST.sparks.geometry.dispose();  } catch {} ST.sparks = null; } }
function shimMesh(b) { const THREE = T(), g0 = b.geometry; if (!g0.boundingBox) g0.computeBoundingBox(); const sz = g0.boundingBox.getSize(new THREE.Vector3()), d = sz.x, h = sz.y, w = sz.z;
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), shimMat()); m.rotation.y = Math.PI / 2; m.position.x = d / 2 + .003; m.renderOrder = 4; m.userData.ownGeo = true; return m; }
function endShim() { if (!ST.shim) return; try { ST.shim.box.remove(ST.shim.mesh); if (ST.shim.mesh.material !== ST.shimM) ST.shim.mesh.material.dispose(); if (ST.shim.mesh.userData.ownGeo) ST.shim.mesh.geometry.dispose(); } catch {} ST.shim = null; }
function fillify(m, u) { m.userData.fill = u; m.customProgramCacheKey = () => 'bs-fill';
  m.onBeforeCompile = sh => { sh.uniforms.uFill = m.userData.fill; sh.fragmentShader = 'uniform float uFill;\n' + sh.fragmentShader.replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n\ttotalEmissiveRadiance += diffuseColor.rgb * uFill;'); }; return m; }
function evenFill() {
  const k0 = .22 * (ST.room ? ST.room.bright : 1) * (1 - .5 * ST.light.hue) * ST.light.caseGlow * (1 - .6 * ST.dimK);
  ST.rows.forEach(rw => { if (rw.fillU) rw.fillU.value = k0 * (rw.fill == null ? 1 : rw.fill); });
}
function stepWrap(dt, now, r) {
  stepSparks(dt);

  if (ST.heldCase && ST.heldCase.userData.sleeve) { const u = ST.heldCase.userData, sl = u.sleeve, p = u.pull || 0; sl.scale.setScalar(1 + .025 * p); sl.position.set((Math.random() - .5) * .004 * p, (Math.random() - .5) * .004 * p, 0); if (sl.material !== ST.sleeveM) sl.material.opacity = .78 + .2 * p; }

  if (ST.libPullBag) { const bg = ST.libPullBag, p = ST.libPull; if (!bg.userData.p0) bg.userData.p0 = bg.position.clone(); const p0 = bg.userData.p0;
    if (p > 0 && bg.parent) { bg.scale.setScalar(1 + .03 * p); bg.position.set(p0.x + (Math.random() - .5) * .004 * p, p0.y + (Math.random() - .5) * .004 * p, p0.z); if (bg.material !== ST.bagM0) bg.material.opacity = .5 + .3 * p; }
    else relaxBag(bg); }

  for (let i = ST.unwraps.length - 1; i >= 0; i--) { const w = ST.unwraps[i]; w.t = Math.min(1, w.t + dt / 1.1); const e = w.t * w.t * (3 - 2 * w.t);
    w.sl.position.set((w.p0 ? w.p0.x : 0) + .04 * e, (w.p0 ? w.p0.y : 0) + .22 * e, (w.p0 ? w.p0.z : 0) + .12 * e); w.sl.rotation.set(-.35 * e, .25 * e, .18 * e); w.sl.scale.set(1 + .06 * e, 1 + .12 * e, 1 + .06 * e); w.sl.material.opacity = (w.lib ? .5 : .78) * (1 - e) + .2 * Math.sin(Math.PI * Math.min(1, w.t * 1.6)) * (1 - e);
    if (w.t >= 1) { try { w.b.remove(w.sl); w.sl.material.dispose(); } catch {} ST.unwraps.splice(i, 1); } }

  if (ST.shim) { ST.shim.t += dt / (ST.shim.fast ? .9 : 1.8); const k = Math.min(1, ST.shim.t); ST.shim.mesh.material.opacity = Math.sin(Math.PI * k) * (ST.shim.fast ? .9 : .85); ST.shimTex.offset.set(.5 - .5 * k, .5 - .5 * k); if (k >= 1) { endShim(); ST.shimNext = now + 3000; } return; }
  if (!r || ST.intro.on || ST.reader || ST.peek) return;
  if (ST.wide || ST.roomView || ST.holding || ST.delivery || ST.paused) return;
  if (now - Math.max(ST.lastNav, ST.lastInput, ST.shimNext) < 5000) return;

  const lh = !ST.heldCase && (libInHand() || (() => { const it = !ST.wide && BSM.shelfart.rackItem(); return it && it.bag ? { d: it.d, mesh: it.mesh, bag: it.bag, z: (it.d.kind === 'guide' ? .035 : .012) / 2 + .012 } : null; })());
  if (lh) { if (!lh.bag) return; const m = libShimMesh(lh); lh.mesh.add(m); ST.shim = { box: lh.mesh, mesh: m, t: 0 }; snd('toast'); return; }
  const sel = ST.heldCase || (!ST.fan && r.boxes[ST.colI]), b = sel && sel.userData.sleeve && !sel.userData.mail && (sel === ST.heldCase || sel.userData.p > .9) ? sel : null;
  if (!b) return;
  const m = shimMesh(b); b.add(m); ST.shim = { box: b, mesh: m, t: 0 }; snd('toast');
}
function build(data) {
  const THREE = T(), RB = window.BS3D.RoundedBoxGeometry;
  ST.libPending = null; BSM.reader.endPeek(); BSM.tv.closeFan(true); ST.libHeld = null; if (ST.delivery) dropDelivery(); BSM.models.disposeWall(); ST.opening = null; ST.sleeveM = null; if (ST.shimTex) { try { ST.shimTex.dispose(); } catch {} } if (ST.shimM) { try { ST.shimM.dispose(); } catch {} } ST.shimTex = null; ST.shimM = null; ST.shim = null; ST.unwraps = []; loadUnwrapped(); ST.rack = null; ST.wideFrame = null; ST.rows = []; ST.work = []; ST.dust = []; ST.card = null; ST.wallGen++; ST.spineRow = -1; ST.selKey = '';
  ST.tex.forEach(t => { t.userData.refs = 0; });
  const gap = .012, plankT = .055;
  const PLQ = 1.75;

  const dims = r => { const st = r.style, w = H * (st.h || 1) * st.ratio, d = Math.max(.045, w * st.depth), consoleW = Math.max(1.3, w * 1.7); return { w, d, consoleW, totalW: r.games.length * (d + gap) + (r.games.length >= 3 ? .16 : 0) + consoleW + .5 + PLQ }; };
  let maxW = Math.max(4, ...data.map(r => dims(r).totalW)); const fullW = maxW;
  const woodMat = new THREE.MeshStandardMaterial({ map: BSM.room.wood(), roughness: .55 });
  data.forEach((r, ri) => {
    const st = r.style, ch = H * (st.h || 1), w = ch * st.ratio, d = Math.max(.045, w * st.depth), cy = -(H - ch) / 2;
    const y = -ri * ROW;
    const row = { ...r, y, boxes: [], w, d, ch };
    const { consoleW, totalW } = dims(r); row.consoleW = consoleW;
    const group = new THREE.Group(); group.position.y = y; ST.wall.add(group); row.group = group;
    const span = Math.max(totalW, 4), lx = totalW / 2;

    const ly = ROW - H / 2 - plankT - .07, lz = -DEPTH / 2 + .3;

    const lamp = new THREE.SpotLight(0xffe0b0, 0, 7.5, 58 * DEG, .75, 1.1); lamp.position.set(lx, ly - .02, lz + .55); lamp.target.position.set(lx, -H / 2, 0);
    lamp.castShadow = false; lamp.shadow.mapSize.set(BSM.room.perf().shadowSize, BSM.room.perf().shadowSize); lamp.shadow.bias = -.0015; lamp.shadow.normalBias = .02; lamp.shadow.camera.near = .25; lamp.shadow.camera.far = 6; if (!BSM.loop.lampPooled()) group.add(lamp, lamp.target); row.lamp = lamp;  row.lampOn = 0; row.lampX0 = lx;
    const brass = new THREE.MeshStandardMaterial({ color: 0x8a6a34, metalness: .85, roughness: .3 });
    const fix = new THREE.Group(); group.add(fix); row.fixture = fix;
    const tube = new THREE.Mesh(new THREE.CylinderGeometry(.03, .03, .62, 16, 1, false, 0, Math.PI), brass); tube.rotation.set(0, 0, Math.PI / 2); tube.rotation.x = -Math.PI / 2 * .35; tube.position.set(lx, ly, lz); fix.add(tube);
    [-.22, .22].forEach(ax => { const arm = new THREE.Mesh(new THREE.BoxGeometry(.02, .02, .3), brass); arm.position.set(lx + ax, ly + .01, lz - .15); fix.add(arm); const cap = new THREE.Mesh(new THREE.CylinderGeometry(.032, .032, .012, 16), brass); cap.rotation.z = Math.PI / 2; cap.position.set(lx + ax * 1.45, ly, lz); fix.add(cap); });
    const bulb = new THREE.Mesh(new THREE.CylinderGeometry(.014, .014, .5, 10), new THREE.MeshStandardMaterial({ color: 0x332a1a, emissive: 0xffd9a0, emissiveIntensity: 0 })); bulb.rotation.z = Math.PI / 2; bulb.position.set(lx, ly - .012, lz + .012); fix.add(bulb); row.bulb = bulb;

    { const stripG = new THREE.BoxGeometry(1, .008, .02); stripG.translate(.5, 0, 0);
      const stripM = new THREE.MeshBasicMaterial({ color: 0xffe2b8, toneMapped: false, transparent: true });
      const strip = new THREE.Mesh(stripG, stripM); strip.position.set(-.3, ROW - H / 2 - plankT - .006, (DEPTH + .1) / 2 - .05); strip.scale.x = .0001; group.add(strip); row.strip = strip; row.stripW = fullW + .6;
      const washM = new THREE.MeshBasicMaterial({ map: BSM.room.washTex(), transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false, color: 0xffd9a8 });
      const wash = new THREE.Mesh(new THREE.PlaneGeometry(fullW + .5, ROW - plankT), washM); wash.position.set(fullW / 2, ROW / 2 - H / 2 - plankT / 2 - .01, -DEPTH / 2 + .03); group.add(wash); row.wash = wash; }

    const beam = new THREE.Mesh(new THREE.PlaneGeometry(Math.min(span, 5.2), ROW * .92), new THREE.MeshBasicMaterial({ map: BSM.room.beamTex(), transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false, color: 0xffe2b8 })); beam.position.set(lx, ly - ROW * .46, lz + .42); beam.rotation.x = -.12; group.add(beam); row.beam = beam;

    const n = 70, pos = new Float32Array(n * 3), seed = new Float32Array(n);
    for (let i = 0; i < n; i++) { pos[i * 3] = lx + (Math.random() - .5) * Math.min(span, 5); pos[i * 3 + 1] = -H / 2 + Math.random() * H * 1.2; pos[i * 3 + 2] = -.2 + Math.random() * 1.4; seed[i] = Math.random() * 100; }
    const dg = new THREE.BufferGeometry(); dg.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    const dp = new THREE.Points(dg, new THREE.PointsMaterial({ color: 0xffe6c0, size: .012, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending })); group.add(dp); ST.dust.push({ pts: dp, seed, row });

    const plank = new THREE.Mesh(new THREE.BoxGeometry(fullW + .66, plankT, DEPTH + .1), woodMat); plank.receiveShadow = true; plank.castShadow = true;
    plank.position.set(fullW / 2, -H / 2 - plankT / 2, 0); group.add(plank);

    const ledM = new THREE.MeshBasicMaterial({ color: new THREE.Color(st.glow || '#9d8cff'), transparent: true, opacity: 0 });
    const led = new THREE.Group(); group.add(led); row.led = led; led.visible = ST.light.hue > .01;
    const ledB = new THREE.Mesh(new THREE.BoxGeometry(fullW + .6, plankT * .3, .012), ledM); ledB.position.set(fullW / 2, -H / 2 - plankT / 2, (DEPTH + .1) / 2 + .004); led.add(ledB);
    const ledT = new THREE.Mesh(new THREE.BoxGeometry(fullW + .6, .014, .014), ledM); ledT.position.set(fullW / 2, ROW - H / 2 - plankT - .012, (DEPTH + .1) / 2 - .02); led.add(ledT);

    let x = d / 2; const tabs = []; row.pitch = d + gap; let before = 0;

    const mailRow = r.games.some(g => ST.mailSet.has(String(g.id)));
    row.fillU = { value: 0 }; const plain = fillify(new THREE.MeshStandardMaterial({ color: st.caseColor, roughness: .42 }), row.fillU);

    const cr = Math.min(w * (st.rc || .04), d * .42), geo = BSM.api.caseGroups(new RB(d, ch, w, 4, cr));

    const sleeveGeo = new RB(d + .006, ch + .006, w + .006, 4, cr + .003); row.sleeveGeo = sleeveGeo;
    r.games.forEach((g, i) => {
      const front = fillify(new THREE.MeshStandardMaterial({ color: st.caseColor, roughness: .42, metalness: 0 }), row.fillU);
      const spine = fillify(new THREE.MeshStandardMaterial({ color: st.caseColor, roughness: .36, metalness: .05 }), row.fillU);
      const mesh = new THREE.Mesh(geo, [front, plain, plain, spine]);  mesh.castShadow = true; mesh.receiveShadow = true;
      const mailed = ST.mailSet.has(String(g.id));
      mesh.position.set(x - before * (d + gap), cy, BSM.models.mesh0z(w)); mesh.userData = { g, i, ri, st, home: mesh.position.clone(), front, spine, frontLoaded: false, spineOn: false, isNew: false, slide: 0, p: 0 };
      if (!ST.unwrapped.has(String(g.id))) { const sl = new THREE.Mesh(sleeveGeo, sleeveMat()); sl.renderOrder = 3; sl.userData.sleeveGeo = sleeveGeo; mesh.add(sl); mesh.userData.sleeve = sl; }
      if (mailRow) mesh.userData.finalX = x; if (mailed) { mesh.userData.mail = true; mesh.visible = false; before++; }
      group.add(mesh); row.boxes.push(mesh);
      const tx = x;
      if (g.group && r.games.length >= 6) { if (i === 0 || r.games[i - 1].group !== g.group) tabs.push({ x0: tx - d / 2, x1: tx + d / 2, label: g.group }); else tabs[tabs.length - 1].x1 = tx + d / 2; }
      x += d + gap;
    });

    if (tabs.length) {
      const LH = .036, z = (DEPTH + .1) / 2 + .002, top = -H / 2, PXH = 80, PXU = PXH / LH; let lastEnd = -1;
      const shown = tabs.filter(t => { const w = Math.max(.07, Math.min(.26, .03 + t.label.length * .019)); t.w = Math.min(w, Math.max(.07, t.x1 - t.x0)); if (t.x0 < lastEnd + .006) return false; lastEnd = t.x0 + t.w; return true; });
      const cellW = shown.map(t => Math.round(t.w * PXU)), AW = Math.max(...cellW, 32);
      const atlas = BSM.room.canvasTex(AW, PXH * shown.length, cx => shown.forEach((t, k) => { cx.save(); cx.translate(0, k * PXH); BSM.room.drawTab(cx, t.label, cellW[k], PXH); cx.restore(); }));
      const pos = [], uv = [], idx = [], quad = (x0, x1, y0, y1, u1, v0, v1) => { const o = pos.length / 3; pos.push(x0, y0, z, x1, y0, z, x1, y1, z, x0, y1, z); uv.push(0, v0, u1, v0, u1, v1, 0, v1); idx.push(o, o + 1, o + 2, o, o + 2, o + 3); };
      shown.forEach((t, k) => quad(t.x0, t.x0 + t.w, top - .011 - LH, top - .011, cellW[k] / AW, 1 - (k + 1) / shown.length, 1 - k / shown.length));
      const tg = new THREE.BufferGeometry(); tg.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); tg.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); tg.setIndex(idx); tg.computeVertexNormals();
      group.add(new THREE.Mesh(tg, new THREE.MeshStandardMaterial({ map: atlas, metalness: .6, roughness: .35, emissive: 0xffffff, emissiveMap: atlas, emissiveIntensity: .12 })));

      const rp = [], ri = [];
      tabs.forEach(t => { const o = rp.length / 3, x0 = t.x0 + .003, x1 = t.x1 - .003, y0 = top - .008, y1 = top - .003; rp.push(x0, y0, z, x1, y0, z, x1, y1, z, x0, y1, z); ri.push(o, o + 1, o + 2, o, o + 2, o + 3); });
      const rg = new THREE.BufferGeometry(); rg.setAttribute('position', new THREE.Float32BufferAttribute(rp, 3)); rg.setIndex(ri); rg.computeVertexNormals();
      group.add(new THREE.Mesh(rg, new THREE.MeshStandardMaterial({ color: 0xc9a86a, metalness: .8, roughness: .3, emissive: 0x3a2a10 })));
    }

    if (r.games.length >= 3) { const base = new THREE.Mesh(new THREE.BoxGeometry(.12, .02, w * .9), woodMat); base.position.set(x + .05, -H / 2 + .01, BSM.models.mesh0z(w)); const up = new THREE.Mesh(new THREE.BoxGeometry(.02, ch * .62, w * .9), woodMat); up.position.set(x + .005, -H / 2 + ch * .31, BSM.models.mesh0z(w)); up.castShadow = true; group.add(base, up); x += .16; }

    const cg = new THREE.Group(); cg.position.set(x + .3 + consoleW / 2, -H / 2 + .001, 0); group.add(cg); row.consoleG = cg; row.consoleX = cg.position.x;
    const si = BSM.room.standIn(st, consoleW, H * .34, DEPTH * .7); si.position.y = H * .17; cg.add(si);
    if (r.console && r.console.model) BSM.models.loadModel(row);
    const ptex = BSM.room.plaqueTex(row); const pl = new THREE.Mesh(new THREE.PlaneGeometry(1.5, .56), new THREE.MeshStandardMaterial({ map: ptex, roughness: .6, metalness: .1, emissive: 0xffffff, emissiveMap: ptex, emissiveIntensity: 0 })); row.plaque = pl; pl.position.set(x + .3 + consoleW + .12 + .75, -H / 2 + .3, -DEPTH / 2 + .06); group.add(pl);
    ST.rows.push(row);
  });

  ST.spot = new THREE.SpotLight(ST.light.spot, 0, 5, 17 * DEG, .45, 1.2); ST.spot.castShadow = false; ST.wall.add(ST.spot, ST.spot.target); ST.spotAt = null; ST.spotK = 0;
  applyLight();
  ST.wallW = maxW; ST.wallH = ST.rows.length * ROW;
  const bottom = -(ST.rows.length - 1) * ROW - H / 2 - plankT;

  const bw = new THREE.Mesh(new THREE.PlaneGeometry(maxW + 60, ST.wallH + 8), new THREE.MeshStandardMaterial({ color: 0x171a24, roughness: .95 })); bw.receiveShadow = true; { const t0 = bw.geometry.attributes.uv; for (let i = 0; i < t0.count; i++) t0.setXY(i, t0.getX(i) * (maxW + 60) / 4, t0.getY(i) * (ST.wallH + 8) / 4); }
  bw.position.set(maxW / 2, -(ST.rows.length - 1) * ROW / 2, -DEPTH / 2 - .01); ST.wall.add(bw);
  const topBoard = new THREE.Mesh(new THREE.BoxGeometry(maxW + .8 + .14, plankT, DEPTH + .1), woodMat); topBoard.position.set(maxW / 2, ROW - H / 2 + plankT / 2 - .001, 0); topBoard.castShadow = true; ST.wall.add(topBoard);
  [-.4, maxW + .4].forEach(ux => { const up = new THREE.Mesh(new THREE.BoxGeometry(.14, ST.wallH + .4, DEPTH + .1), woodMat); up.castShadow = true; up.position.set(ux, -(ST.rows.length - 1) * ROW / 2 - .1, 0); ST.wall.add(up); });
  const base = new THREE.Mesh(new THREE.BoxGeometry(maxW + 60, .16, .06), woodMat); base.position.set(maxW / 2, bottom - .32, -DEPTH / 2 + .03); ST.wall.add(base);
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(maxW + 60, 40), new THREE.MeshStandardMaterial({ map: BSM.room.floorTex(), roughness: .32, metalness: .25, envMapIntensity: .8 })); floor.rotation.x = -Math.PI / 2; floor.position.set(maxW / 2, bottom - .4, 19.6 - DEPTH / 2); floor.receiveShadow = true; ST.wall.add(floor);

  const artOf = g => typeof g.front === 'string' ? g.front : (g._g && g._g.art && g._g.art.front && typeof g.front === 'function' ? g.front() : null);
  const pool = ST.rows.flatMap(rw => rw.games).filter(g => typeof artOf(g) === 'string').sort((a, b) => (b.fav ? 1 : 0) - (a.fav ? 1 : 0) || (b.plays || 0) - (a.plays || 0));
  ST.roomObj = { bw, floor, woodMat, bottom, maxW, midY: -(ST.rows.length - 1) * ROW / 2, posterUrls: pool.slice(0, 4).map(artOf), extras: null }; BSM.room.applyRoomSurfaces();

  ST.card = new THREE.Group(); ST.card.visible = false; ST.card.userData.fade = 0; ST.wall.add(ST.card);
  const face = new THREE.Mesh(new THREE.PlaneGeometry(.9, .44), new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, toneMapped: false })); face.position.z = .0125; face.renderOrder = 5; ST.card.add(face); ST.card.userData.face = face;
  const board = new THREE.Mesh(new RB(.94, .48, .024, 2, .006), new THREE.MeshStandardMaterial({ color: 0x8a6a34, metalness: .7, roughness: .35, transparent: true, opacity: 0 })); board.castShadow = false; board.renderOrder = 4; ST.card.add(board);  ST.card.userData.board = board;
}
const SPINES = 96;
ST.spineRow=-1;
ST.spineKeep=new Set();
ST.wallGen=0;;
BSM.delivery={SPINES,bagMat,build,buildDelivery,burst,dropDelivery,dvEnd,dvS0,dvShelf,dvStag,endShim,evenFill,fillify,finishDelivery,libInHand,libKey,libSealed,libShimMesh,libWrappedNow,loadUnwrapped,openDelivery,placeDelivery,relaxBag,resealAll,selParcel,shimMat,shimMesh,skipDelivery,skipOpening,sleeveMat,startUnwrap,stepDelivery,stepSparks,stepWrap,unwrapHeld,unwrapLib,wrapPull};
})();
