(function(){
"use strict";
const BSM=window.BSM,ST=BSM.S;
const {DEG,T,pauseWhy,snd,sv}=BSM.core;
ST.peek=null;
ST.reader=null;
ST.dimK=0;
ST.lastNav=0;
ST.holdLook=0;
ST.driftK=0;
ST.handZoom=1;
ST.handZoomT=1;;
const hPan = { x: 0, y: 0, tx: 0, ty: 0 };
const HIDE = [];
const heldReady = () => ST.heldCase && (ST.heldCase.userData.lift || 0) > .9;
function buildPeek(b) {
  const THREE = T(), u = b.userData, g = u.g; b.geometry.computeBoundingBox(); const sz = b.geometry.boundingBox.getSize(new THREE.Vector3());
  const d = sz.x, h = sz.y, w = sz.z, sys = (ST.rows[u.ri] && ST.rows[u.ri].id) || '';
  const kind = g.media === 'cart' ? 'cart' : g.media === 'umd' ? 'umd' : 'disc', kit = window.Inspect3D && Inspect3D.kit;
  const col = new THREE.Color(u.st.caseColor), inner = col.clone().lerp(new THREE.Color(0xffffff), .12);
  const caseM = new THREE.MeshStandardMaterial({ color: col, roughness: .42 }), innerM = new THREE.MeshStandardMaterial({ color: inner, roughness: .55 });
  const frontM = new THREE.MeshStandardMaterial({ color: u.front.map ? 0xffffff : col, map: u.front.map || null, roughness: .3, metalness: .05 });
  const rig = new THREE.Group(), mats = [caseM, innerM, frontM], geos = [], texs = [], own = [];

  const lidT = u.front.map || u.frontTex || null; if (lidT && lidT.userData.url) { lidT.userData.refs = (lidT.userData.refs || 0) + 1; texs.push(lidT); }

  if (!u.front.map && lidT) { if (lidT.userData.state === 'ok') { frontM.map = lidT; frontM.color.set(0xffffff); } else BSM.room.whenLoaded(lidT, () => { if (!ST.peek || ST.peek.box !== b || frontM.map) return; frontM.map = lidT; frontM.color.set(0xffffff); frontM.needsUpdate = true; }, () => {}); }
  const mesh = (geo, m) => { geos.push(geo); return new THREE.Mesh(geo, m); };

  const L = new THREE.Group(); L.rotation.y = Math.PI / 2; rig.add(L);
  const sp = kit.caseSpec(sys, u.st), man = kit.manualDims(sp, w, h), md = kit.mediaDims(sp, { kind, size: g.mediaSize || (kind === 'umd' ? .6 : .8) }, w, h);
  const boxy = sp.pack === 'box', lt = boxy ? 0 : Math.max(.012, d * .2), tray = d - lt, tb = boxy ? 0 : Math.min(.008, tray * .3);

  if (md.kind === 'cart') md.ct = Math.max(.004, Math.min(md.ct, boxy ? (d - .006 - (man ? man[2] : 0) - .014) / .6 : tray - tb - .006 - (man ? man[2] + .004 : 0)));
  const std = p => { const q = Object.assign({}, p); delete q.clearcoat; delete q.clearcoatRoughness; const m = new THREE.MeshStandardMaterial(q); return m; };
  const manU = g.manualPage || (g.booklet && g.manualPages && g.manualPages[0]) || null, manT = manU && man ? BSM.room.loadTex(manU, 'front') : null; if (manT) texs.push(manT);
  const B = kit.buildCase(THREE, { w, h, D: tray, lt, tb, z0: -d / 2, s: sp, md, man, lite: true, mat: std, front: frontM, back: u.backM || null, spine: u.spine, manualMap: manT,
    caseColor: u.st.caseColor, caseSide: u.st.caseColor, edge: 0, wrap: false, rc: Math.max(.01, Math.min(w * .45, w * (u.st.rc || .04))), open: 168, shadow: true,
    tex: (key, make) => { const t = new THREE.CanvasTexture(make()); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; texs.push(t); own.push(t); return t; } });
  L.add(B.g); B.geos.forEach(x => geos.push(x)); B.mats.forEach(x => mats.push(x));
  const pivot = B.pivot, manG = B.manG, manM = B.manMat;
  if (manT && B.manPage) BSM.room.whenLoaded(manT, () => { const p = B.manPage.geometry.parameters; kit.fitPage(B.manPage, kit.coverRect(manT.image, typeof ImageBitmap !== 'undefined' && manT.image instanceof ImageBitmap), p.width, p.height, B.pageRange[0], B.pageRange[1]); }, () => { manM.map = null; manM.color.set(0xece5d6); manM.needsUpdate = true; });
  const R = md.R || .1, my = B.y0, mx = B.x0, Dw = tray - tb;

  const faceX = B.seat, artT = g.disc ? BSM.room.loadTex(g.disc, 'front') : null; if (artT) texs.push(artT);
  const media = new THREE.Group(); media.position.set(faceX, my, -mx); rig.add(media); const spinner = new THREE.Group(); media.add(spinner);
  const M = new THREE.Group(); M.rotation.y = Math.PI / 2; spinner.add(M);
  if (kind === 'cart') {
    const cm = new THREE.MeshStandardMaterial({ color: artT ? 0xffffff : 0x26272d, map: artT, roughness: .5 }), shell = new THREE.MeshStandardMaterial({ color: 0x24252b, roughness: .55 }); mats.push(cm, shell);
    const cw = md.cw, ch = md.ch, ct = md.ct;
    const c = mesh(new window.BS3D.RoundedBoxGeometry(cw, ch, ct, 2, Math.min(.006, ct * .45, cw * .08)), [shell, shell, shell, shell, cm, shell]); c.position.set(0, 0, ct / 2); M.add(c);
    const pins = mesh(new THREE.BoxGeometry(cw * .7, ch * .1, .001), new THREE.MeshStandardMaterial({ color: 0xc9a24a, metalness: .8, roughness: .35 })); mats.push(pins.material); pins.position.set(0, -ch / 2 + ch * .07, -.0005); M.add(pins);
  } else {
    const TH = .0035, lab = new THREE.MeshStandardMaterial({ color: artT ? 0xffffff : 0xd9dde6, map: artT, metalness: artT ? .1 : .85, roughness: artT ? .35 : .18 }); mats.push(lab);
    const planar = (rg, Rr) => { const pa = rg.attributes.position, uv = rg.attributes.uv; for (let i = 0; i < pa.count; i++) uv.setXY(i, .5 + pa.getX(i) / (2 * Rr), .5 + pa.getY(i) / (2 * Rr)); return rg; };
    const top = mesh(planar(new THREE.RingGeometry(R * .22, R, 96), R), lab); top.position.z = TH / 2; M.add(top);
    const clear = new THREE.MeshStandardMaterial({ color: 0xe8eef8, transparent: true, opacity: .35, roughness: .05, metalness: .1, side: THREE.DoubleSide }); mats.push(clear);
    const fmt = sp.disc || (sys === 'ps3' || sys === 'ps4' || sys === 'ps5' || sys === 'wiiu' ? 'bd' : sys === 'gc' ? 'gc' : 'dvd');
    let hc = 0; for (const ch of (g.title || 'disc')) hc = (hc * 31 + ch.charCodeAt(0)) >>> 0;
    const code = `${(sys || 'DSC').toUpperCase()}-${hc % 9000 + 1000}-${String.fromCharCode(65 + hc % 26)}${String.fromCharCode(65 + (hc >> 5) % 26)}  ${(hc >> 9) % 90 + 10}`;
    const dt = kit ? kit.discBackTexture(fmt, code) : null; if (dt) { texs.push(dt); own.push(dt); }
    const data = new THREE.MeshPhysicalMaterial({ color: 0xffffff, map: dt, metalness: .92, roughness: .1, iridescence: 1, iridescenceIOR: fmt === 'bd' ? 1.8 : 1.6, iridescenceThicknessRange: fmt === 'bd' ? [200, 560] : [120, 480] }); mats.push(data);
    const bot = mesh(planar(new THREE.RingGeometry(R * .2, R * .985, 96), R), data); bot.rotation.y = Math.PI; bot.position.z = -TH / 2; M.add(bot);
    const rim = mesh(new THREE.RingGeometry(R * .985, R, 96), clear); rim.rotation.y = Math.PI; rim.position.z = -TH / 2; M.add(rim);
    const hubT = mesh(new THREE.RingGeometry(R * .14, R * .22, 48), clear); hubT.position.z = TH / 2; M.add(hubT);
    const edge = mesh(new THREE.CylinderGeometry(R, R, TH, 96, 1, true), clear); edge.rotation.x = Math.PI / 2; M.add(edge);
    if (kind === 'umd') { const sm2 = new THREE.MeshStandardMaterial({ color: 0xdfe6ff, transparent: true, opacity: .22, roughness: .1 }); mats.push(sm2); const sh = mesh(new window.BS3D.RoundedBoxGeometry(md.sw, md.sh, Math.max(.006, Math.min(.03, md.st, Dw * .8)), 2, Math.min(.012, md.st * .45)), sm2); sh.position.set(0, -R * .1, 0); M.add(sh); }
  }
  b.add(rig);
  if (!HIDE.length) for (let i = 0; i < 6; i++) HIDE.push(new THREE.MeshBasicMaterial({ visible: false }));
  if (b.material !== HIDE) u.realMat = b.material; const keep = u.realMat || b.material; b.material = HIDE;
  return { box: b, rig, L, pivot, man: manG, manM, media, spinner, faceX, my, mx, w, anim: B.anim, movers: B.movers, pack: sp.pack, info: B.info, discW: md.kind !== 'cart' ? 2 * R / w : null, k: 0, t: 1, disc: 0, discT: 0, keep, mats, geos, texs, own };
}
function endPeek() {
  closeReader(true);
  if (!ST.peek) return; const p = ST.peek; ST.peek = null;
  try { p.box.material = p.keep; p.box.remove(p.rig); p.mats.forEach(m => m.dispose()); p.geos.forEach(g => g.dispose()); p.texs.forEach(t => p.own && p.own.includes(t) ? t.dispose() : BSM.room.unref(t)); } catch {}
  ST.shadowDirty = true;
}
const pageUrl = u => /^bsfile:/.test(u) && !/[?&]t=/.test(u) ? u + (u.includes('?') ? '&' : '?') + 't=1600' : u;
const spreadOf = (s, n) => s === 0 ? [-1, 0] : [2 * s - 1, 2 * s < n ? 2 * s : -1];
const spreadCount = n => n <= 1 ? 1 : 1 + Math.ceil((n - 1) / 2);
function openReader() {
  const THREE = T(), g = ST.heldCase && ST.heldCase.userData.g, pages = (g && g.manualPages) || []; if (!pages.length) return false;
  const grp = new THREE.Group(), geos = [], mats = [], pgGeo = new THREE.PlaneGeometry(1, 1); geos.push(pgGeo);
  const pageMesh = () => { const m = new THREE.MeshBasicMaterial({ color: 0xf2ece0, toneMapped: false, transparent: true, opacity: 0, side: THREE.FrontSide }); mats.push(m); return new THREE.Mesh(pgGeo, m); };
  const left = pageMesh(), right = pageMesh(); grp.add(left, right);

  const leafPivot = new THREE.Group(), leafF = pageMesh(), leafB = pageMesh(); leafB.rotation.y = Math.PI; leafPivot.add(leafF, leafB); leafPivot.visible = false; leafPivot.position.z = .003; grp.add(leafPivot);

  const shM = new THREE.MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: 0, toneMapped: false, depthWrite: false }); mats.push(shM); const sh = new THREE.Mesh(pgGeo, shM); sh.position.z = .001; grp.add(sh);
  ST.scene.add(grp);
  ST.reader = { grp, left, right, leafPivot, leafF, leafB, sh, geos, mats, pages, s: 0, n: spreadCount(pages.length), texs: new Map(), fade: 0, out: false, flip: null, zoom: 1, zoomT: 1, pan: 0, panT: 0, aspect: .7 };

  const kit = window.Inspect3D && Inspect3D.kit, r0 = ST.reader; if (kit && kit.coverCrop && !g.booklet) kit.coverCrop(pageUrl(pages[0])).then(u => { if (!u || ST.reader !== r0) return; r0.pages = [u].concat(pages.slice(1)); const old = r0.texs.get(0); if (old) { BSM.room.unref(old); r0.texs.delete(0); } showSpread(r0.s); }, () => {});
  showSpread(0); if (ST.peek && ST.peek.man) ST.peek.man.visible = false; snd('flip'); return true;
}
function pageTex(i) { const r = ST.reader; if (!r || i < 0 || i >= r.pages.length) return null; if (!r.texs.has(i)) { const t = BSM.room.loadTex(pageUrl(r.pages[i]), 'page'); r.texs.set(i, t); BSM.room.whenLoaded(t, () => { const im = t.image; if (ST.reader === r && im && im.width && im.height && i === 0) r.aspect = im.width / im.height; paintAll(); }, () => {}); } return r.texs.get(i); }
function paint(mesh, i) { const m = mesh.material; mesh.visible = i >= 0; if (i < 0) return; const t = pageTex(i), ok = t && t.userData.state === 'ok'; if (m.map !== (ok ? t : null)) { m.map = ok ? t : null; m.color.set(ok ? 0xffffff : 0xf2ece0); m.needsUpdate = true; } }
function paintAll() { const r = ST.reader; if (!r) return; const [L, R] = spreadOf(r.s, r.pages.length); if (!r.flip) { paint(r.left, L); paint(r.right, R); } else { paint(r.left, r.flip.under[0]); paint(r.right, r.flip.under[1]); paint(r.leafF, r.flip.leaf[0]); paint(r.leafB, r.flip.leaf[1]); } }
function showSpread(s) {
  const r = ST.reader; r.s = s; const n = r.pages.length, keep = new Set();
  for (let q = s - 1; q <= s + 2; q++) if (q >= 0 && q < r.n) spreadOf(q, n).forEach(i => i >= 0 && keep.add(i));
  keep.forEach(i => pageTex(i)); r.texs.forEach((t, i) => { if (!keep.has(i)) { BSM.room.unref(t); r.texs.delete(i); } });
  paintAll();
}
function turnPage(dir) {
  const r = ST.reader; if (!r || r.out) return false; const to = r.s + dir; if (to < 0 || to >= r.n) return false;
  if (r.flip) { r.flip = null; r.leafPivot.visible = false; }
  const n = r.pages.length, [L0, R0] = spreadOf(r.s, n), [L1, R1] = spreadOf(to, n);

  r.flip = dir > 0 ? { k: 0, dir, under: [L0, R1], leaf: [R0, L1] } : { k: 0, dir, under: [L1, R0], leaf: [L0, R1] };
  r.leafPivot.visible = true; showSpread(to); snd('page'); nudge(); return true;
}
function closeReader(now) {
  const r = ST.reader; if (!r) return; if (!now) { r.out = true; return; }
  ST.reader = null; try { ST.scene.remove(r.grp); r.geos.forEach(g => g.dispose()); r.mats.forEach(m => m.dispose()); r.texs.forEach(t => BSM.room.unref(t)); } catch {}
  if (ST.peek && ST.peek.man) ST.peek.man.visible = true;
}
function frameReader(dt) {
  const r = ST.reader; if (!r) return;
  r.fade = sm(r.fade, r.out ? 0 : 1, 1 - Math.exp(-dt * (r.out ? 9 : 5))); if (r.out && r.fade < .02) { closeReader(true); return; }
  r.zoom = sm(r.zoom, r.zoomT, 1 - Math.exp(-dt * 7)); r.pan = sm(r.pan, r.panT, 1 - Math.exp(-dt * 7));

  const fwd = sv('readFwd'); ST.camera.getWorldDirection(fwd);
  const e = ss(r.fade), hgt = .42 * r.zoom, wid = hgt * r.aspect;

  const single = r.s === 0 && !r.flip, shift = single ? -wid / 2 : 0;
  r.grp.position.copy(ST.camera.position).addScaledVector(fwd, 1.02 + (1 - e) * .5); r.grp.quaternion.copy(ST.camera.quaternion);
  r.shiftV = sm(r.shiftV == null ? shift : r.shiftV, shift, 1 - Math.exp(-dt * 6)); r.grp.translateY(.03 - (1 - e) * .25 - r.pan * hgt * .5); r.grp.translateX(r.shiftV);
  r.left.scale.set(wid, hgt, 1); r.left.position.x = -wid / 2; r.right.scale.set(wid, hgt, 1); r.right.position.x = wid / 2;
  r.sh.scale.set(wid * .06, hgt, 1); r.sh.material.opacity = .18 * e * (r.left.visible && r.right.visible ? 1 : 0);
  [r.left, r.right, r.leafF, r.leafB].forEach(m => { m.material.opacity = e; });
  if (r.flip) {
    r.flip.k = Math.min(1, r.flip.k + dt * 2.4); const f = ss(r.flip.k), dir = r.flip.dir;
    r.leafF.scale.set(wid, hgt, 1); r.leafB.scale.set(wid, hgt, 1);

    r.leafF.position.x = r.leafB.position.x = dir > 0 ? wid / 2 : -wid / 2;
    r.leafPivot.rotation.y = (dir > 0 ? -1 : 1) * Math.PI * f;
    paint(r.leafF, r.flip.leaf[0]); paint(r.leafB, r.flip.leaf[1]); paint(r.left, r.flip.under[0]); paint(r.right, r.flip.under[1]);
    if (r.flip.k >= 1) { r.flip = null; r.leafPivot.visible = false; paintAll(); }
  }
}
function pickUp() { const r = ST.rows[ST.rowI], b = r && r.boxes[ST.colI]; if (!b || ST.intro.on || ST.wide || ST.holding) return false; ST.heldCase = b; { const u = b.userData, ry = u.hry || 0; ST.hold = { rx: u.hrx || 0, ry, trx: -6, try: Math.round(ry / 360) * 360 }; }  snd('lift'); backArt(b); const g = b.userData.g; if (!(g.manualPages && g.manualPages.length) && ST.hooks.booklet && g._g && g._g.kind === 'rom') ST.hooks.booklet(g).then(u => { if (u && u.length && !(g.manualPages && g.manualPages.length)) { g.manualPages = u; g.booklet = true; if (ST.peek && ST.peek.box === b && ST.peek.manM && !ST.peek.manM.map) { const t = BSM.room.loadTex(u[0], 'front'); ST.peek.texs.push(t); BSM.room.whenLoaded(t, () => { if (!ST.peek || ST.peek.box !== b) return; ST.peek.manM.map = t; ST.peek.manM.color.set(0xffffff); ST.peek.manM.needsUpdate = true; }, () => {}); } } }, () => {}); return true; }
function backArt(b) {
  const u = b.userData; if (u.backM || !u.g.back) return; const THREE = T();
  u.backM = new THREE.MeshStandardMaterial({ color: u.st.caseColor, roughness: .3, metalness: .05 }); const base = b.material === HIDE ? (u.realMat || b.material) : b.material, m = base.slice(); m[1] = u.backM; if (b.material === HIDE) { u.realMat = m; if (ST.peek && ST.peek.box === b) ST.peek.keep = m; } else b.material = m;
  const t = u.backTex = BSM.room.loadTex(u.g.back, 'back'); BSM.room.whenLoaded(t, () => { if (u.backTex !== t || !u.backM) return; u.backM.map = t; u.backM.color.set(0xffffff); u.backM.needsUpdate = true; }, () => {});
}
function dropBack(u, b) { if (!u.backM) return; if (b && Array.isArray(b.material) && b.material !== HIDE) { const m = b.material.slice(); m[1] = m[2]; b.material = m; } try { u.backM.dispose(); } catch {} u.backM = null; if (u.backTex) { BSM.room.unref(u.backTex); u.backTex = null; } }
function handX() {
  ST.lastInput = woke();
  if (!ST.heldCase) { if (!pickUp()) return null; if (ST.heldCase.userData.sleeve) return { lifted: true, wrapped: true }; if (ST.peek && ST.peek.box === ST.heldCase) { ST.peek.t = 1; snd('caseOpen'); return { open: true }; } endPeek(); ST.peek = buildPeek(ST.heldCase); ST.hold.trx = -4; snd('caseOpen'); return { open: true }; }
  if (ST.reader && !ST.reader.out) return null; if (ST.reader) closeReader(true);
  if (ST.peek && ST.peek.box !== ST.heldCase) endPeek();
  if (!ST.peek && ST.heldCase.userData.sleeve) { snd('hold'); return null; }
  if (!ST.peek) { ST.peek = buildPeek(ST.heldCase); ST.hold.try = Math.round(ST.hold.try / 360) * 360; snd('caseOpen'); return { open: true }; }
  if (!ST.peek.t) { ST.peek.t = 1; snd('caseOpen'); return { open: true }; }
  ST.peek.discT = ST.peek.discT ? 0 : 1; if (ST.peek.discT) { ST.peek.base = { trx: ST.hold.trx, try: ST.hold.try }; ST.hold.trx = 0; ST.hold.try = Math.round(ST.hold.try / 360) * 360; ST.peek.drx = ST.peek.dry = 0; } else discHome();
  snd(ST.peek.discT ? 'discOut' : 'discIn'); return { disc: !!ST.peek.discT };
}
const wrap180 = a => ((a % 360) + 540) % 360 - 180;
function movieDiscHome(rg) { rg.cry = wrap180(rg.cry || 0); rg.dry = rg.drx = 0; }
function ownTurn(u, mine, dt) { if (mine) { u.hrx = ST.hold.rx; u.hry = ST.hold.ry; u.hHeld = true; return; } if (u.hHeld) { u.hHeld = false; u.hry = wrap180(u.hry || 0); } if (u.hrx || u.hry) { const kh = 1 - Math.exp(-dt * 6); u.hrx = sm(u.hrx || 0, 0, kh); u.hry = sm(u.hry || 0, 0, kh); if (Math.abs(u.hrx) + Math.abs(u.hry) < .01) u.hrx = u.hry = 0; } }
function discHome() { if (!ST.peek) return; if (ST.peek.base) { ST.hold.trx = ST.peek.base.trx; ST.hold.try = ST.peek.base.try; ST.peek.base = null; } ST.peek.cry = wrap180(ST.peek.cry || 0); ST.peek.dry = ST.peek.drx = 0;
  if (ST.peek.spinner) { const x = ST.peek.spinner.rotation.x % (2 * Math.PI); ST.peek.spinner.rotation.x = x > Math.PI ? x - 2 * Math.PI : x < -Math.PI ? x + 2 * Math.PI : x; } }
function handY() { ST.lastInput = woke(); if (!ST.peek || !ST.peek.t || ST.peek.discT) return null; if (ST.reader && ST.reader.out) closeReader(true); if (ST.reader) { if (!ST.reader.out) { ST.reader.out = true; snd('flip'); } return { reading: false }; } return openReader() ? { reading: true } : null; }
function readerZoom(dz) { if (!ST.reader) return; nudge(); ST.reader.zoomT = Math.max(1, Math.min(2.4, dz > 0 ? ST.reader.zoomT * 1.3 : ST.reader.zoomT / 1.3)); if (ST.reader.zoomT < 1.05) { ST.reader.zoomT = 1; ST.reader.panT = 0; } }
function readerPan(dy) { if (!ST.reader || ST.reader.zoomT <= 1) return; nudge(); const lim = 1 - 1 / ST.reader.zoomT; ST.reader.panT = Math.max(-lim, Math.min(lim, ST.reader.panT + dy)); }
function zoomHand(dz) { if ((!ST.heldCase && !ST.libHeld) || ST.reader) return; nudge(); ST.handZoomT = Math.max(1, Math.min(3, dz > 0 ? ST.handZoomT * 1.15 : ST.handZoomT / 1.15)); if (ST.handZoomT < 1.04) ST.handZoomT = 1; clampPan(); }
function clampPan() { const open = ST.peek && ST.peek.box === ST.heldCase && ST.peek.t ? 1 : 0, lx = .25 + .35 * open + .3 * (ST.handZoomT - 1), ly = .2 + .3 * (ST.handZoomT - 1); hPan.tx = Math.max(-lx, Math.min(lx, hPan.tx)); hPan.ty = Math.max(-ly, Math.min(ly, hPan.ty)); }
function panHand(dx, dy) { if (!ST.heldCase || ST.reader) return; nudge(); hPan.tx += dx; hPan.ty += dy; clampPan(); }
function leanHand(sx, sy) { if (!ST.heldCase || ST.reader) { hPan.lx = hPan.ly = 0; return; } const open = ST.peek && ST.peek.box === ST.heldCase && ST.peek.t ? 1 : 0, lx = sx * (.22 + .3 * open + .3 * (ST.handZoomT - 1)), ly = sy * (.18 + .28 * (ST.handZoomT - 1)); if (lx !== (hPan.lx || 0) || ly !== (hPan.ly || 0)) nudge(); hPan.lx = lx; hPan.ly = ly; }
function handState() { return { fan: !!(ST.fan && !ST.fan.closing && !(ST.libHeld && ST.libHeld.temp)) , fanYears: !!(ST.fan && ST.fan.it.box.years.some(Boolean)), wrapped: !!(ST.heldCase && ST.heldCase.userData.sleeve) || BSM.delivery.libWrappedNow() || !!BSM.delivery.selParcel(), parcel: !!BSM.delivery.selParcel(), opening: !!ST.opening, crate: !!(ST.delivery && ST.delivery.crate), delivery: !!ST.delivery, dvShown: !!(ST.delivery && ST.delivery.shown), libWrapped: BSM.delivery.libWrappedNow(), libHeld: !!ST.libHeld, tv: ST.tvView, tvAvail: !!ST.tv, movieOpen: !!(ST.libHeld && ST.libHeld.rig && ST.libHeld.rig.openT), movieDisc: !!(ST.libHeld && ST.libHeld.rig && ST.libHeld.rig.discT), libMovie: !!(ST.libHeld && ST.libHeld.movie) || !!(!ST.heldCase && !ST.libHeld && !ST.wide && BSM.shelfart.rackItem() && BSM.shelfart.rackItem().movie), held: !!ST.heldCase, ready: !!heldReady(), open: !!(ST.peek && ST.peek.t), disc: !!(ST.peek && ST.peek.discT && ST.peek.disc > .9), discOut: !!(ST.peek && ST.peek.discT), reading: !!(ST.reader && !ST.reader.out), page: ST.reader ? ST.reader.s : 0, pageLabel: ST.reader ? (() => { const [L, R] = spreadOf(ST.reader.s, ST.reader.pages.length); return L < 0 ? 'Cover' : R < 0 ? `Page ${L + 1}` : `Pages ${L + 1}–${R + 1}`; })() : '', pages: ST.reader ? ST.reader.pages.length : 0, hasManual: !!(ST.heldCase && ST.heldCase.userData.g.manualPages && ST.heldCase.userData.g.manualPages.length), game: ST.heldCase ? ST.heldCase.userData.g : null }; }
ST.zoomAt=-1e9;;
ST.rowNavAt=-1e9;;
const tw = { on: false, t: 0, d: 1, s: 1, zoom: 0, x0: 0, y0: 0, z0: 0, x1: 0, y1: 0, z1: 0, vx: 0, vy: 0, vz: 0, ay: 0, az: 0 }, camV = { x: 0, y: 0, z: 0 }, fbx = { x0: 0, x1: 0, y0: 0, y1: 0, z: null };
ST.twKey=null;
ST.twSndAt=-1e9;
ST.rmMQ=null;
ST.preRow=-1;
ST.preAt=0;
ST.preOn=false;
ST.lastTg=null;;
const viewKey = () => ST.intro.on || ST.tvView || ST.roomView ? -2 : ST.heldCase || ST.libHeld || ST.fan || ST.holding ? -3 : ST.wide ? -1 : ST.rowI;
const reducedMo = () => document.body.classList.contains('reduce-motion');
function twStart(tg, zoom, dur) {
  const dx = tg.x - ST.camP.x, dy = tg.y - ST.camP.y, dz = tg.z - ST.camP.z, dist = Math.sqrt(dx * dx + dy * dy + dz * dz), rm = reducedMo();
  tw.on = true; tw.t = 0; tw.s = 0; tw.zoom = zoom; tw.x0 = ST.camP.x; tw.y0 = ST.camP.y; tw.z0 = ST.camP.z; tw.x1 = tg.x; tw.y1 = tg.y; tw.z1 = tg.z; tw.vx = camV.x; tw.vy = camV.y; tw.vz = camV.z;
  tw.d = dur || (rm ? .3 : zoom ? Math.max(.55, Math.min(.9, .45 + dist * .045)) : .5);
  const a = rm || !zoom || dur ? 0 : Math.min(1, dist / 6); tw.ay = .07 * a; tw.az = .2 * a;
}
function twStep(dt, tg) {
  if (Math.abs(tg.x - tw.x1) + Math.abs(tg.y - tw.y1) + Math.abs(tg.z - tw.z1) > .01) twStart(tg, tw.zoom, Math.max(.3, tw.d - tw.t));
  tw.t += dt; const s = tw.s = Math.min(1, tw.t / tw.d);
  if (s >= 1) { ST.camP.x = tw.x1; ST.camP.y = tw.y1; ST.camP.z = tw.z1; tw.on = false; return; }
  const e = s < .5 ? 4 * s * s * s : 1 - (2 - 2 * s) * (2 - 2 * s) * (2 - 2 * s) / 2, h = s * (1 - s) * (1 - s) * tw.d, b = Math.sin(Math.PI * s), bb = b * b;
  ST.camP.x = tw.x0 + (tw.x1 - tw.x0) * e + tw.vx * h; ST.camP.y = tw.y0 + (tw.y1 - tw.y0) * e + tw.vy * h + tw.ay * bb; ST.camP.z = tw.z0 + (tw.z1 - tw.z0) * e + tw.vz * h + tw.az * bb;
}
function preload(now) {
  const i = ST.wide && !ST.intro.on && !tw.on && ST.wideSel < ST.rows.length ? ST.wideSel : -1; if (i !== ST.preRow) { ST.preRow = i; ST.preAt = now; ST.preOn = false; } if (i < 0 || now - ST.preAt < 250) return; ST.preOn = true;
  if (BSM.room.upQ.length > 1 || BSM.room.loadQ.length > 2) return; const r = ST.rows[i], n = r.boxes.length, c = Math.min(i === ST.rowI ? (ST.colI > n ? 0 : ST.colI) : Math.min(ST.colI, n), n - 1);
  for (let d = 0; d <= 4; d++) for (let sg = -1; sg <= 1; sg += 2) { const b = r.boxes[c + d * sg]; if (b && !b.userData.frontLoaded && !b.userData.mail) { BSM.shelfart.loadFront(b); return; } if (!d) break; }
}
function move(dx, dy) {
  if (ST.tvView) { ST.lastInput = woke(); if (dx) ST.hooks.onTvChannel && ST.hooks.onTvChannel(dx); else if (dy) ST.hooks.onTvBand && ST.hooks.onTvBand(dy); return; }
  if (ST.delivery) { if (ST.delivery.shown && !ST.delivery.open) { const ro = ST.delivery.rot; ro.ty += dx * 45 * DEG; ro.tx = Math.max(-55 * DEG, Math.min(55 * DEG, ro.tx + dy * 30 * DEG)); ST.lastInput = woke(); } return; }
  if (!ST.rows[ST.rowI]) return;
  { const t = performance.now(); ST.navRun = t - ST.lastNav < 200 ? ST.navRun + 1 : 0; ST.lastInput = ST.lastNav = t; unsleep(); } if (ST.intro.on) BSM.shelfart.skipFill();
  if (ST.fan) { if (dx) BSM.tv.fanStep(dx); return; }
  if (ST.holding || ST.heldCase || ST.libHeld) return;
  if (ST.wide) { BSM.shelfart.wideMove(dx, dy); return; }
  if (dy && ST.rack) { const r0 = ST.rows[ST.rowI], k = ST.colI - r0.boxes.length - 1, cur = k >= 0 && ST.rack.byRow[ST.rowI] && ST.rack.byRow[ST.rowI][k];
    if (cur) {
      let ri = ST.rowI + dy; while (ri >= 0 && ri < ST.rows.length && !BSM.shelfart.rackLen(ri)) ri += dy;
      if (ri >= 0 && ri < ST.rows.length) { const x = cur.mesh.position.x; let best = 0, bd = 1e9; ST.rack.byRow[ri].forEach((it, i) => { const dd = Math.abs(it.mesh.position.x - x); if (dd < bd) { bd = dd; best = i; } }); ST.rowI = ri; ST.rowNavAt = performance.now(); ST.colI = ST.rows[ri].boxes.length + 1 + best; }
      ST.hooks.onSelect && ST.hooks.onSelect(BSM.tv.current()); return; } }
  if (dy) { const r0 = ST.rows[ST.rowI], k = ST.colI - r0.boxes.length - 1, ri0 = ST.rowI; ST.rowI = Math.max(0, Math.min(ST.rows.length - 1, ST.rowI + dy)); if (ST.rowI === ri0) { ST.hooks.onSelect && ST.hooks.onSelect(BSM.tv.current()); return; } ST.rowNavAt = performance.now(); const r = ST.rows[ST.rowI]; ST.colI = k >= 0 && BSM.shelfart.rackLen(ST.rowI) ? r.boxes.length + 1 + Math.min(k, BSM.shelfart.rackLen(ST.rowI) - 1) : Math.min(ST.colI, r.boxes.length); }
  if (dx) { const r = ST.rows[ST.rowI]; ST.colI = Math.max(0, Math.min(r.boxes.length + BSM.shelfart.rackLen(ST.rowI), ST.colI + dx)); }
  ST.hooks.onSelect && ST.hooks.onSelect(BSM.tv.current());
}
function jump(n) { if (ST.delivery || ST.tvView) return; ST.lastInput = ST.lastNav = woke(); if (ST.fan) { BSM.tv.fanJump(Math.sign(n)); return; } const r = ST.rows[ST.rowI]; if (!r || ST.holding || ST.heldCase || ST.libHeld) return; ST.colI = Math.max(0, Math.min(r.boxes.length + BSM.shelfart.rackLen(ST.rowI), ST.colI + n)); ST.hooks.onSelect && ST.hooks.onSelect(BSM.tv.current()); }
function activate() {
  ST.lastInput = woke(); if (ST.intro.on) { BSM.shelfart.skipFill(); return null; }
  if (ST.tvView) return { tvPlay: true };
  if (ST.delivery) { if (ST.delivery.open) { BSM.delivery.skipOpening(); return { skipped: true }; } return ST.delivery.shown ? { parcelTap: true } : null; }
  if (ST.fan && !(ST.libHeld && ST.libHeld.temp)) { if (ST.fan.closing) return null; const d = ST.fan.it.box.issues[ST.fan.i]; if (BSM.delivery.libSealed(d)) return { sealedLib: true }; return { lib: d }; }
  if (ST.wide) return BSM.shelfart.wideEnter();
  if (ST.libHeld && ST.libHeld.movie) { const rg = BSM.movies.movieRig(ST.libHeld);
    if (!rg.openT) { rg.openT = 1; ST.hold.try = Math.round(ST.hold.try / 360) * 360; ST.hold.trx = 0; BSM.movies.movieArt(ST.libHeld); snd('caseOpen'); return { movieOpen: true }; }
    if (!rg.discT) { if (rg.open < .85) return null; rg.drx = rg.dry = 0; rg.discT = 1; snd('slide'); return { movieDisc: true }; }
    return { lib: ST.libHeld.d }; }
  if (ST.libHeld) return ST.libHeld.bag ? { sealedLib: true } : { lib: ST.libHeld.d };
  if (ST.heldCase) return { inHand: true };
  const c = BSM.tv.current(); if (!c) return null;
  if (BSM.delivery.selParcel()) return { parcelTap: true };
  if (c.stack) { const it = BSM.shelfart.rackItem(); if (!it || !it.box || ST.holding || ST.heldCase) return null; BSM.tv.openFan(it); return { fan: true }; }
  if (c.lib) return BSM.tv.liftLib() ? { libLift: true } : null;
  if (c.console) { ST.holding = ST.holding ? null : c.row; const cg = c.row && c.row.consoleG, ry = cg ? cg.rotation.y / DEG : 0; ST.hold = { rx: cg ? cg.rotation.x / DEG : 0, ry, trx: -10, try: 25 + Math.round((ry - 25) / 360) * 360 }; return { held: !!ST.holding }; }
  if (pickUp()) return { lifted: true };
  return null;
}
function back() {
  ST.lastInput = woke(); if (ST.intro.on) { BSM.shelfart.skipFill(); return true; }
  if (ST.delivery) { if (ST.delivery.shown) BSM.delivery.skipOpening(); return true; }
  if (ST.tvView) { ST.tvView = false; if (ST.tvReturn && ST.rows[ST.tvReturn.rowI]) { ST.rowI = ST.tvReturn.rowI; ST.colI = ST.tvReturn.colI; ST.wide = false; } else { ST.wide = true; ST.wideSel = BSM.shelfart.wideCount() - 1; } ST.tvReturn = null; ST.hooks.onSelect && ST.hooks.onSelect(BSM.tv.current()); return true; }
  if (ST.reader && !ST.reader.out) { ST.reader.out = true; snd('flip'); return true; }
  if (ST.peek && ST.peek.discT) { ST.peek.discT = 0; discHome(); snd('discIn'); return true; }
  if (ST.peek && ST.peek.t) { ST.peek.t = 0; clampPan(); snd('caseClose'); return true; }
  if (ST.heldCase) { ST.heldCase = null; if (ST.peek) ST.peek.t = 0; snd('slideBack'); return true; }
  if (ST.libHeld && ST.libHeld.rig && ST.libHeld.rig.discT) { ST.libHeld.rig.discT = 0; movieDiscHome(ST.libHeld.rig); snd('discIn'); return true; }
  if (ST.libHeld && ST.libHeld.rig && ST.libHeld.rig.openT) { ST.libHeld.rig.openT = 0; snd('caseClose'); return true; }

  if (ST.libHeld) { const h = ST.libHeld; ST.libHeld = null; if (h.temp && ST.rack && ST.rack.items.includes(h)) BSM.tv.dropTemp(h); snd('slideBack'); return true; }
  if (ST.fan) { if (!ST.fan.closing) BSM.tv.closeFan(false); return true; }
  if (ST.holding) { ST.holding = null; return true; }
  if (!ST.wide) { ST.wide = true; ST.wideSel = BSM.shelfart.wideFromHere(); ST.hooks.onSelect && ST.hooks.onSelect(BSM.tv.current()); return true; } return false;
}
function turn(dx, dy) { ST.lastInput = woke(); if (!ST.holding && !ST.heldCase && !ST.libHeld) return; if (ST.reader) return;
  if (ST.peek && ST.peek.discT && ST.peek.box === ST.heldCase) { ST.peek.dry = (ST.peek.dry || 0) + dx; ST.peek.drx = Math.max(-75, Math.min(75, (ST.peek.drx || 0) + dy)); return; }
  if (ST.libHeld && ST.libHeld.rig && ST.libHeld.rig.discT) { const rg = ST.libHeld.rig; rg.dry = (rg.dry || 0) + dx; rg.drx = Math.max(-75, Math.min(75, (rg.drx || 0) + dy)); return; }
  ST.hold.try += dx; ST.hold.trx = Math.max(-60, Math.min(60, ST.hold.trx + dy)); }
function release() { if (!ST.holding && !ST.heldCase && !ST.libHeld) return; nudge(); ST.hold.try = Math.round(ST.hold.try / 90) * 90; }
const sm = (a, b, k) => a + (b - a) * k, ss = t => t <= 0 ? 0 : t >= 1 ? 1 : t * t * (3 - 2 * t);
ST.prep=null;
ST.dummyTex=null;
ST.primeKeep=[];;
function unprime() { if (ST.card && !ST.card.userData.fade) ST.card.visible = false; ST.primeKeep.forEach(o => { if (o === ST.wideFrame) { o.visible = o.userData.k > .01; return; } if (o.parent) o.parent.remove(o); try { o.geometry.dispose(); } catch {} }); ST.primeKeep = []; }
function setShadowRow() { const on = ST.renderer.shadowMap.enabled; let spare = null; BSM.room.fst.row = 1;
  ST.rows.forEach((rw, i) => { if (!(on && i === ST.rowI) && rw.lamp.shadow.map) { if (!spare) spare = rw.lamp.shadow.map; else { try { rw.lamp.shadow.map.dispose(); } catch {} } rw.lamp.shadow.map = null; } });
  ST.rows.forEach((rw, i) => { const want = on && i === ST.rowI; if (want && !rw.lamp.shadow.map && spare && spare.width === rw.lamp.shadow.mapSize.x) { rw.lamp.shadow.map = spare; spare = null; } rw.lamp.castShadow = want; });
  if (spare) { try { spare.dispose(); } catch {} } ST.shadowRow = ST.rowI; }
function prepReady() {
  if (ST.work.length || BSM.room.upQ.length || BSM.room.loadQ.length || ST.loading) return false;
  if (ST.rows.some(rw => rw.console && rw.console.model && rw.consoleG && !rw.consoleG.userData.model && !rw.fitFailed)) return false;
  const rr = ST.rows[ST.rowI]; if (rr && rr.boxes.some((b, i) => { const u = b.userData; return Math.abs(i - ST.colI) <= 5 && !u.mail && (u.frontReq || (u.frontTex && !u.frontTex.userData.state)); })) return false;
  return true;
}
const SLEEP_MS = 8000;
ST.sleepOk=null;;
function unsleep() { if (pauseWhy.delete('idle')) { ST.paused = pauseWhy.size > 0; if (!ST.paused && ST.active && !ST.raf) { ST.lastT = 0; ST.raf = requestAnimationFrame(BSM.loop.frame); } } }
function woke() { unsleep(); return performance.now(); }
function nudge() { if (ST.sleepOk) ST.lastInput = woke(); }
function handStill() {
  if (ST.holdA || ST.libPull > 0 || (ST.pullCase && ST.pullCase.userData.pull > 0) || ST.unwraps.length || ST.sparks) return false;
  if ((ST.heldCase || ST.holding || ST.libHeld) && (Math.abs(ST.hold.rx - ST.hold.trx) > .01 || Math.abs(ST.hold.ry - ST.hold.try) > .01)) return false;
  if (Math.abs(ST.handZoom - ST.handZoomT) > 1e-4) return false;
  if (Math.abs(hPan.x - hPan.tx - (hPan.lx || 0)) > 1e-4 || Math.abs(hPan.y - hPan.ty - (hPan.ly || 0)) > 1e-4) return false;
  if (ST.heldCase && ST.heldCase.userData.lift !== 1) return false;
  if (ST.libHeld) { const u = ST.libHeld.mesh.userData, rg = ST.libHeld.rig; if (u.lift !== 1 || (rg && (rg.open !== rg.openT || rg.disc !== rg.discT))) return false; }
  if (ST.fan && (ST.fan.closing || ST.fan.cur !== ST.fan.i || Math.abs(ST.fan.k - 1) > 1e-3)) return false;
  if (ST.peek && ((ST.peek.k !== 0 && ST.peek.k !== 1) || (ST.peek.disc !== 0 && ST.peek.disc !== 1))) return false;
  if (ST.reader && (ST.reader.out || ST.reader.flip || Math.abs(ST.reader.fade - 1) > 1e-3 || Math.abs(ST.reader.zoom - ST.reader.zoomT) > 1e-4 || Math.abs(ST.reader.pan - ST.reader.panT) > 1e-4)) return false;
  return true;
}
function maybeSleep(now) {
  if (ST.sleepOk === null) ST.sleepOk = !!(window.bsPlatform && window.bsPlatform.os === 'android');
  if (!ST.sleepOk || now - ST.lastInput < SLEEP_MS || ST.intro.on || tw.on || ST.prep || ST.delivery || ST.shim || ST.shadowDirty) return;
  if ((ST.heldCase || ST.holding || ST.libHeld || ST.peek || ST.fan || ST.reader) && !handStill()) return;
  if (ST.work.length || BSM.room.upQ.length || BSM.room.loadQ.length || ST.loading || (ST.tv && (ST.tv.power || ST.tv.pow > 0))) return;
  pauseWhy.add('idle'); ST.paused = true;
  if (ST.raf) { cancelAnimationFrame(ST.raf); ST.raf = 0; } ST.lastT = 0;
}
BSM.reader={HIDE,SLEEP_MS,activate,back,backArt,buildPeek,camV,clampPan,closeReader,discHome,dropBack,endPeek,fbx,frameReader,hPan,handState,handStill,handX,handY,heldReady,jump,leanHand,maybeSleep,move,movieDiscHome,nudge,openReader,ownTurn,pageTex,pageUrl,paint,paintAll,panHand,pickUp,preload,prepReady,readerPan,readerZoom,reducedMo,release,setShadowRow,showSpread,sm,spreadCount,spreadOf,ss,turn,turnPage,tw,twStart,twStep,unprime,unsleep,viewKey,woke,wrap180,zoomHand};
})();
