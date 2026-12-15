(function(){
"use strict";
const BSM=window.BSM,ST=BSM.S;
const {DEPTH,T,applyAtmos,applyLight,cardKeys,lightCopy}=BSM.core;
const perf = () => (window.Perf ? Perf.get() : { pr: 1.25, aa: true, shadows: true, shadowSize: 1024, aniso: 8, dust: true });
ST.glGen=0;
ST.dynScale=1;
ST.dynSlow=0;
ST.dynFast=0;
ST.dynWant=0;
ST.dynHold=null;
ST.frameEma=0;
ST.dynCeil=1;
ST.dynCeilAt=0;
ST.dynLogN=0;
ST.rendererAA=null;
ST.rebuildGL=false;;
const wantShadows = () => !window.__musNoShadows && perf().shadows;
function ensure() {
  if (ST.renderer) return true; const THREE = T(); if (!THREE) return false;
  try { ST.canvas = document.createElement('canvas'); ST.canvas.className = 'mus-gl'; ST.rendererAA = perf().aa; ST.renderer = new THREE.WebGLRenderer({ canvas: ST.canvas, antialias: ST.rendererAA, powerPreference: 'high-performance' }); ST.renderer.debug.checkShaderErrors = false; }
  catch { ST.failed = true; setTimeout(() => { ST.failed = false; }, 30000); return false; }
  ST.renderer.outputColorSpace = THREE.SRGBColorSpace; ST.renderer.toneMapping = THREE.ACESFilmicToneMapping; ST.renderer.toneMappingExposure = .95;

  ST.renderer.shadowMap.enabled = wantShadows(); ST.renderer.shadowMap.type = THREE.PCFShadowMap; ST.renderer.shadowMap.autoUpdate = false;
  ST.scene = new THREE.Scene(); ST.scene.background = new THREE.Color(0x05060a); ST.scene.fog = new THREE.Fog(0x05060a, 16, 46);
  ST.scene.environmentIntensity = .22;
  ST.camera = new THREE.PerspectiveCamera(36, 1, .05, 90);
  ST.ambL = new THREE.AmbientLight(0xaab0c8, .12); ST.scene.add(ST.ambL);
  ST.moonL = new THREE.DirectionalLight(0x9fb0ff, .25); ST.moonL.position.set(-6, 6, 8); ST.scene.add(ST.moonL);

  ST.rimLs = [[-7, 5, 4], [9, 5, 4]].map(p => { const rim = new THREE.DirectionalLight(0xbfd2ff, .22); rim.position.set(...p); ST.scene.add(rim); return rim; });
  ST.fillL = new THREE.DirectionalLight(0xfff4e6, 0); ST.scene.add(ST.fillL, ST.fillL.target);
  ST.light = lightCopy(ST.lightId); applyAtmos();

  ST.wall = new THREE.Group(); ST.scene.add(ST.wall);
  document.getElementById('museum').prepend(ST.canvas);
  ST.canvas.addEventListener('webglcontextlost', e => { e.preventDefault(); if (e.target === ST.canvas) lost(); });
  return true;
}
function makeEnv() { if (ST.env || !ST.renderer) return; const THREE = T(); const pm = new THREE.PMREMGenerator(ST.renderer); ST.env = pm.fromScene(new window.BS3D.RoomEnvironment(), .04).texture; pm.dispose(); ST.scene.environment = ST.env; }
function dropQueued() { loadQ.forEach(q => { q.t.userData.dead = true; if (ST.tex.get(q.t.userData.url) === q.t) ST.tex.delete(q.t.userData.url); }); loadQ.length = 0; upQ.forEach(upDone); upQ.length = 0; }
function teardown() { ST.glGen++; try { BSM.tv.disposeTV(); } catch {} dropQueued(); ST.tex.forEach(t => { t.userData.dead = true; }); ST.roomTex.forEach(t => { try { t.dispose(); } catch {} }); ST.roomTex = new Map(); ST.roomObj = null; try { cancelAnimationFrame(ST.raf); if (ST.renderer) { ST.renderer.dispose(); if (!ST.renderer.getContext().isContextLost()) ST.renderer.forceContextLoss(); }  } catch {} try { ST.canvas && ST.canvas.remove(); } catch {} ST.tex.forEach(t => { try { t.dispose(); } catch {} }); ST.tex = new Map(); ST.woodT = ST.floorT = null; ST.renderer = ST.scene = ST.camera = ST.canvas = ST.wall = ST.env = null; ST.fillL = ST.ambL = ST.moonL = null; ST.rimLs = []; ST.active = false; ST.warmed = false; ST.warming = null; }
ST.lastOpen=null;
ST.lostN=0;
ST.lostAt=0;;
function lost() {
  const re = ST.active && ST.lastOpen; teardown(); ST.rows = []; ST.prep = null; ST.primeKeep = []; ST.spotAt = null; if (ST.hooks.log) ST.hooks.log('museum: graphics context lost' + (re ? ', rebuilding' : ''));
  if (!re) return; const now = performance.now(); if (now - ST.lostAt > 60000) ST.lostN = 0; ST.lostAt = now; if (++ST.lostN > 2) return;
  setTimeout(() => { if (ST.active || ST.lastOpen !== re || ST.failed) return; try { BSM.shelfart.open(Object.assign(re.data, { walkIn: false }), Object.assign({}, re.h, { onShown: null })); } catch (e) { console.warn('museum rebuild', e); } }, 500);
}
function resize() { const w = Math.max(1, innerWidth), h = Math.max(1, innerHeight);  ST.renderer.setPixelRatio(Math.max(.5, Math.min(devicePixelRatio || 1, perf().pr * (window.BS_AUTOZOOM || 1)) * ST.dynScale)); ST.renderer.setSize(w, h, false); ST.camera.aspect = w / h; ST.camera.updateProjectionMatrix(); }
const loadQ = [];
ST.loading=0;;
const upQ = [];
const fst = { up: 0, fr: 0, sp: 0, sh: 0, row: 0 };
const facc = { n: 0, js: 0, jsMax: 0, up: 0, fr: 0, sp: 0, sh: 0, row: 0, card: 0, trim: 0, rn: 0, rUpMax: 0, rFr: 0 };
function uploadSome(ms, max = 99) { const t0 = performance.now(); let n = 0; while (upQ.length && n < max && performance.now() - t0 < ms) { const t = upQ.shift(); if (t && t.image && !t.userData.dead) { try { ST.renderer.initTexture(t); n++; fst.up++; } catch {} } upDone(t); } }
function upDone(t) { const f = t && t.userData.onUp; if (f) { t.userData.onUp = null; f(); } }
const ANDROID_512 = () => !!(window.bsPlatform && bsPlatform.os === 'android');
function pump() {
  const THREE = T();
  while (ST.loading < (ST.intro.on ? 2 : 3) && loadQ.length) {
    const { url, t, kind } = loadQ.shift(); ST.loading++;
    const done = () => { ST.loading--; pump(); };

    const settle = ok => { const w = t.userData.waiters || []; t.userData.waiters = null; t.userData.state = ok ? 'ok' : 'bad'; if (!t.userData.dead) w.forEach(f => f[ok ? 0 : 1]()); };
    const fail = () => { settle(false); done(); };
    const put = img => { if (t.userData.dead) { try { img && img.close && img.close(); } catch {} } else if (img) { t.image = img; t.needsUpdate = true; t.userData.onUp = () => settle(true); upQ.push(t); BSM.reader.unsleep(); } else settle(false); done(); };
    if (/^data:/.test(url)) { new THREE.TextureLoader().load(url, tx => put(tx.image), undefined, fail); continue; }
    try {
      const opts = { imageOrientation: 'flipY', premultiplyAlpha: 'none', resizeQuality: 'high' }; if (kind === 'spine') opts.resizeHeight = 512; else if (kind === 'front') { if (ANDROID_512() && /_capacitor_file_|Blackstone(%20| )Art/i.test(url)) opts.resizeHeight = 512; else opts.resizeWidth = 512; }
      new THREE.ImageBitmapLoader().setOptions(opts).load(url, put, undefined,
        () => { new THREE.TextureLoader().load(url, tx => put(tx.image), undefined, fail); });
    } catch { fail(); }
  }
}
function trimTex(keep) { const drop = ST.tex.size - keep; if (drop <= 0) return; let i = 0; for (const [k, t] of ST.tex) { if (i++ >= drop) break; t.userData.dead = true; try { if (t.image && t.image.close) t.image.close(); t.dispose(); } catch {} ST.tex.delete(k); } }
const small = (url, kind) => /^bsfile:/.test(url) && !/[?&]t=/.test(url) && (kind === 'spine' || kind === 'front' || kind === 'back') ? url + (url.includes('?') ? '&' : '?') + 't=' + (kind === 'spine' ? 512 : kind === 'back' ? 1600 : 768) : url;
function loadTex(url, kind) {
  if (!url) return null; url = small(url, kind); if (ST.tex.has(url)) { const t = ST.tex.get(url); t.userData.refs = (t.userData.refs || 0) + 1; return t; } const THREE = T();
  const t = new THREE.Texture(); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = Math.min(perf().aniso, ST.renderer.capabilities.getMaxAnisotropy()); t.userData.url = url; t.userData.refs = 1; ST.tex.set(url, t);
  loadQ.push({ url, t, kind }); pump(); return t;
}
function whenLoaded(t, ok, bad) { const st = t.userData.state; if (st === 'ok') ok(); else if (st === 'bad') bad(); else (t.userData.waiters = t.userData.waiters || []).push([ok, bad]); }
function unref(t) {
  if (!t || --t.userData.refs > 0) return;
  t.userData.dead = true; if (ST.tex.get(t.userData.url) === t) ST.tex.delete(t.userData.url);
  const q = loadQ.findIndex(x => x.t === t); if (q >= 0) loadQ.splice(q, 1);
  try { if (t.image && t.image.close) t.image.close(); t.dispose(); } catch {} t.image = null;
}
function freeMap(m) { if (!m) return; if (m.userData.url) { unref(m); return; } try { m.dispose(); if (m.image && m.image.getContext) m.image.width = m.image.height = 0; } catch {} }
function canvasTex(w, h, draw, repeat) { const THREE = T(); const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; if (repeat) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(repeat[0], repeat[1]); } return t; }
const ROOM_DEF = { bright: 1, warmth: 0, spot: 1, wall: 'plaster', floor: 'stone', shelf: 'walnut', bench: false, plinths: false, ropes: false, posters: false, dust: 1, tvStand: 'cart', tvSize: 'm', tvPos: 'right', tvCh: 'ads', tvCrt: .6, tvNear: false, tvAnim: true };
ST.room=Object.assign({}, ROOM_DEF);
ST.roomTex=new Map();
ST.roomObj=null;
ST.woodT=null;
ST.floorT=null;;
const rnd = (a, b) => a + Math.random() * (b - a);
const SHELF = { walnut: ['#3b2719', '20,10,5', '110,75,45'], oak: ['#86603c', '70,45,20', '200,160,110'], black: ['#141417', '0,0,0', '80,80,90'], white: ['#d6d0c4', '150,140,125', '255,252,246'] };
const washTex = () => cachedTex('wash', () => canvasTex(256, 128, (x, w, h) => { const g = x.createLinearGradient(0, 0, 0, h); g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(.25, 'rgba(255,255,255,.55)'); g.addColorStop(.7, 'rgba(255,255,255,.18)'); g.addColorStop(1, 'rgba(255,255,255,.08)'); x.fillStyle = g; x.fillRect(0, 0, w, h);
  x.globalCompositeOperation = 'destination-in'; const e = x.createLinearGradient(0, 0, w, 0); e.addColorStop(0, 'rgba(0,0,0,0)'); e.addColorStop(.06, 'rgba(0,0,0,1)'); e.addColorStop(.94, 'rgba(0,0,0,1)'); e.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = e; x.fillRect(0, 0, w, h); }));
const beamTex = () => cachedTex('beam', () => canvasTex(64, 256, (x, w, h) => { const g = x.createLinearGradient(0, 0, 0, h); g.addColorStop(0, 'rgba(255,255,255,.9)'); g.addColorStop(.6, 'rgba(255,255,255,.25)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0, 0, w, h); const sg = x.createLinearGradient(0, 0, w, 0); sg.addColorStop(0, 'rgba(0,0,0,1)'); sg.addColorStop(.2, 'rgba(0,0,0,0)'); sg.addColorStop(.8, 'rgba(0,0,0,0)'); sg.addColorStop(1, 'rgba(0,0,0,1)'); x.globalCompositeOperation = 'destination-out'; x.fillStyle = sg; x.fillRect(0, 0, w, h); }));
function cachedTex(key, make) { if (!ST.roomTex.has(key)) ST.roomTex.set(key, make()); return ST.roomTex.get(key); }
function woodOf(fin) {
  const [base, dark, light2] = SHELF[fin] || SHELF.walnut;
  return cachedTex('wood:' + fin, () => canvasTex(1024, 256, (x, w, h) => {
    x.fillStyle = base; x.fillRect(0, 0, w, h);
    for (let i = 0; i < 260; i++) { const y = Math.random() * h, a = .05 + Math.random() * .12; x.strokeStyle = `rgba(${Math.random() < .5 ? dark : light2},${a})`; x.lineWidth = .6 + Math.random() * 2.2; x.beginPath(); x.moveTo(0, y); for (let px = 0; px <= w; px += 64) x.lineTo(px, y + Math.sin(px / 90 + i) * 2.5); x.stroke(); }
    for (let i = 0; i < 5; i++) { const cx = Math.random() * w, cy = Math.random() * h; const g = x.createRadialGradient(cx, cy, 2, cx, cy, 26); g.addColorStop(0, `rgba(${dark},.35)`); g.addColorStop(1, `rgba(${dark},0)`); x.fillStyle = g; x.fillRect(cx - 30, cy - 30, 60, 60); }
  }, [2, 1]));
}
function wood() { ST.woodT = woodOf(ST.room.shelf); return ST.woodT; }
function floorOf(kind) {
  return cachedTex('floor:' + kind, () => {
    if (kind === 'wood') return canvasTex(512, 512, (x, w, h) => { for (let r = 0; r < 8; r++) { const y = r * 64, off = (r % 2) * 180; x.fillStyle = ['#3a2616', '#33210f', '#402a18'][r % 3]; x.fillRect(0, y, w, 64); for (let i = 0; i < 40; i++) { x.strokeStyle = `rgba(${Math.random() < .5 ? '15,8,3' : '120,85,50'},${rnd(.05, .14)})`; x.lineWidth = rnd(.5, 1.6); const yy = y + rnd(4, 60); x.beginPath(); x.moveTo(0, yy); x.lineTo(w, yy + rnd(-2, 2)); x.stroke(); } x.fillStyle = 'rgba(0,0,0,.55)'; x.fillRect(0, y, w, 2); for (let c = off; c < w + 200; c += 360) x.fillRect(c % w, y, 2, 64); } }, [6, 6]);
    if (kind === 'carpet') return canvasTex(256, 256, (x, w, h) => { x.fillStyle = '#2a1416'; x.fillRect(0, 0, w, h); for (let i = 0; i < 9000; i++) { x.fillStyle = `rgba(${Math.random() < .5 ? '80,30,34' : '10,4,6'},${rnd(.15, .45)})`; x.fillRect(Math.random() * w, Math.random() * h, 1.4, 1.4); } }, [16, 16]);
    if (kind === 'checker') return canvasTex(256, 256, (x, w, h) => { for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) { x.fillStyle = (i + j) % 2 ? '#d8d4cc' : '#16171b'; x.fillRect(i * 64, j * 64, 64, 64); } x.fillStyle = 'rgba(0,0,0,.35)'; for (let i = 0; i <= 4; i++) { x.fillRect(i * 64 - 1, 0, 2, h); x.fillRect(0, i * 64 - 1, w, 2); } }, [10, 10]);
    return canvasTex(512, 512, (x, w, h) => { x.fillStyle = '#121419'; x.fillRect(0, 0, w, h);
      for (let i = 0; i < 2; i++) for (let j = 0; j < 2; j++) { const g = x.createLinearGradient(i * 256, j * 256, i * 256 + 256, j * 256 + 256); g.addColorStop(0, '#171a21'); g.addColorStop(1, '#101217'); x.fillStyle = g; x.fillRect(i * 256 + 3, j * 256 + 3, 250, 250); }
      for (let i = 0; i < 1800; i++) { x.fillStyle = `rgba(255,255,255,${Math.random() * .035})`; x.fillRect(Math.random() * w, Math.random() * h, 1.5, 1.5); } }, [8, 8]);
  });
}
function floorTex() { ST.floorT = floorOf(ST.room.floor); return ST.floorT; }
const FLOOR_LOOK = { stone: { roughness: .32, metalness: .25 }, wood: { roughness: .45, metalness: .05 }, carpet: { roughness: .95, metalness: 0 }, checker: { roughness: .28, metalness: .1 } };
const WALL_COL = { plaster: 0x171a24, green: 0x14241b, burgundy: 0x2a1219, navy: 0x101a2e };
function wallTex(kind) {
  if (kind === 'wood') return cachedTex('wall:wood', () => canvasTex(512, 512, (x, w, h) => { for (let c = 0; c < 8; c++) { x.fillStyle = ['#2b1c12', '#251810', '#2f1f14'][c % 3]; x.fillRect(c * 64, 0, 64, h); for (let i = 0; i < 30; i++) { x.strokeStyle = `rgba(${Math.random() < .5 ? '10,5,2' : '90,62,38'},${rnd(.05, .12)})`; x.lineWidth = rnd(.5, 1.5); const xx = c * 64 + rnd(3, 61); x.beginPath(); x.moveTo(xx, 0); x.lineTo(xx + rnd(-2, 2), h); x.stroke(); } x.fillStyle = 'rgba(0,0,0,.6)'; x.fillRect(c * 64, 0, 2, h); } }, [12, 3]));
  if (kind === 'brick') return cachedTex('wall:brick', () => canvasTex(512, 512, (x, w, h) => { x.fillStyle = '#1a1210'; x.fillRect(0, 0, w, h); for (let r = 0; r < 16; r++) for (let c = -1; c < 5; c++) { const bx = c * 128 + (r % 2) * 64 + 3, by = r * 32 + 3; const v = rnd(.75, 1.05); x.fillStyle = `rgb(${Math.round(92 * v)},${Math.round(40 * v)},${Math.round(32 * v)})`; x.fillRect(bx, by, 122, 26); for (let i = 0; i < 30; i++) { x.fillStyle = `rgba(0,0,0,${rnd(.05, .2)})`; x.fillRect(bx + rnd(0, 120), by + rnd(0, 24), 2, 2); } } }, [10, 4]));
  if (kind === 'wallpaper') return cachedTex('wall:paper', () => canvasTex(256, 256, (x, w, h) => { x.fillStyle = '#0f1c1d'; x.fillRect(0, 0, w, h); x.strokeStyle = 'rgba(200,170,100,.22)'; x.lineWidth = 2; for (const [cx, cy] of [[64, 64], [192, 192], [192, 64], [64, 192]]) { x.beginPath(); x.moveTo(cx, cy - 40); x.quadraticCurveTo(cx + 34, cy, cx, cy + 40); x.quadraticCurveTo(cx - 34, cy, cx, cy - 40); x.stroke(); x.beginPath(); x.arc(cx, cy, 6, 0, Math.PI * 2); x.stroke(); } x.fillStyle = 'rgba(200,170,100,.08)'; for (let i = 0; i < w; i += 32) x.fillRect(i, 0, 1, h); }, [24, 8]));
  return null;
}
function applyRoomSurfaces(noExtras) {
  if (!ST.roomObj) return; const THREE = T(), o = ST.roomObj;
  o.woodMat.map = wood(); o.woodMat.needsUpdate = true;
  const wt = wallTex(ST.room.wall); o.bw.material.map = wt; o.bw.material.color.set(wt ? 0xffffff : (WALL_COL[ST.room.wall] || WALL_COL.plaster)); o.bw.material.roughness = ST.room.wall === 'wallpaper' ? .7 : .95; o.bw.material.needsUpdate = true;
  o.floor.material.map = floorTex(); Object.assign(o.floor.material, FLOOR_LOOK[ST.room.floor] || FLOOR_LOOK.stone); o.floor.material.needsUpdate = true;
  if (!noExtras) buildExtras(); ST.shadowDirty = true;
}
function buildExtras() {
  if (!ST.roomObj) return; const THREE = T(), o = ST.roomObj;

  const old = o.extras, g = new THREE.Group(); o.extras = g; ST.wall.add(g); const fy = o.bottom - .4;

  if (!o.plinthL) o.plinthL = [0, 1].map(() => { const pt = new THREE.PointLight(0xfff0dc, 0, 1.6, 2); ST.wall.add(pt); return pt; }); o.plinthL.forEach(pt => { pt.intensity = 0; });

  const metal = new THREE.MeshStandardMaterial({ color: 0x2a2c31, metalness: .85, roughness: .3 }), brassM = new THREE.MeshStandardMaterial({ color: 0xb08a48, metalness: .9, roughness: .25 });
  const favs = (o.posterUrls || []).length ? o.posterUrls : [];
  const tvW = ST.tvOn ? BSM.tv.tvDims().W + 1.05 : 0, tvS0 = BSM.tv.tvSide(), sides = [-2.05 - (tvS0 === 'left' ? tvW : 0), (o.rackEnd || o.maxW) + 2.05 + (tvS0 === 'right' ? tvW : 0)];
  if (ST.room.plinths) sides.forEach((px, k) => {

    const pl = new THREE.Mesh(new THREE.BoxGeometry(.72, 1.02, .72), new THREE.MeshStandardMaterial({ color: 0xe9e6df, roughness: .85 })); pl.position.set(px, fy + .51, .75); pl.castShadow = pl.receiveShadow = true; g.add(pl);
    const glass = new THREE.Mesh(new THREE.BoxGeometry(.6, .7, .6), new THREE.MeshStandardMaterial({ color: 0xddeeff, roughness: .02, metalness: .1, transparent: true, opacity: .12, depthWrite: false })); glass.position.set(px, fy + 1.02 + .35, .75); g.add(glass);
    const edgeM = new THREE.LineBasicMaterial({ color: 0xffffff, transparent: true, opacity: .35 }); const ed = new THREE.LineSegments(new THREE.EdgesGeometry(glass.geometry), edgeM); ed.position.copy(glass.position); g.add(ed);
    const url = favs[(k + 2) % Math.max(1, favs.length)] || favs[k];
    const caseM = new THREE.MeshStandardMaterial({ color: 0x1a1b20, roughness: .35 }); const cs = new THREE.Mesh(new THREE.BoxGeometry(.04, .55, .39), [caseM, caseM, caseM, caseM, caseM, caseM]); cs.position.set(px, fy + 1.02 + .3, .75); cs.rotation.y = -Math.PI / 2 + (k ? -.35 : .35); cs.castShadow = true; g.add(cs);
    if (url) { const t = loadTex(url, 'front'); g.userData.texs = (g.userData.texs || []).concat(t); const fm = new THREE.MeshStandardMaterial({ color: 0x222222, roughness: .35 }); cs.material = [fm, caseM, caseM, caseM, caseM, caseM]; whenLoaded(t, () => { if (o.extras !== g) return; fm.map = t; fm.color.set(0xffffff); fm.needsUpdate = true; }, () => {}); }
    const pt = o.plinthL[k]; pt.intensity = 1.4; pt.position.set(px, fy + 1.02 + .66, .78);
  });
  if (ST.room.ropes) sides.forEach(px => {

    const posts = [px - .62, px + .62].map(x => { const p = new THREE.Mesh(new THREE.CylinderGeometry(.03, .03, .95, 16), brassM); p.position.set(x, fy + .475, 1.55); p.castShadow = true; g.add(p); const top = new THREE.Mesh(new THREE.SphereGeometry(.05, 16, 12), brassM); top.position.set(x, fy + .97, 1.55); g.add(top); const base = new THREE.Mesh(new THREE.CylinderGeometry(.16, .18, .04, 24), brassM); base.position.set(x, fy + .02, 1.55); g.add(base); return x; });
    const curve = new THREE.CatmullRomCurve3([new THREE.Vector3(posts[0], fy + .9, 1.55), new THREE.Vector3(px, fy + .68, 1.55), new THREE.Vector3(posts[1], fy + .9, 1.55)]);
    const rope = new THREE.Mesh(new THREE.TubeGeometry(curve, 24, .022, 10, false), new THREE.MeshStandardMaterial({ color: 0x7a0e18, roughness: .85 })); rope.castShadow = true; g.add(rope);
  });
  if (ST.room.bench) {

    const bz = 4.4, bx = o.maxW / 2, seat = new THREE.Mesh(new THREE.BoxGeometry(1.9, .1, .5), new THREE.MeshStandardMaterial({ color: 0x23201d, roughness: .55 })); seat.position.set(bx, fy + .46, bz); seat.castShadow = seat.receiveShadow = true; g.add(seat);
    const cush = new THREE.Mesh(new THREE.BoxGeometry(1.84, .05, .46), new THREE.MeshStandardMaterial({ color: 0x3a1f1c, roughness: .9 })); cush.position.set(bx, fy + .535, bz); g.add(cush);
    [[-.85, -.2], [-.85, .2], [.85, -.2], [.85, .2]].forEach(([dx, dz]) => { const leg = new THREE.Mesh(new THREE.BoxGeometry(.04, .41, .04), metal); leg.position.set(bx + dx, fy + .205, bz + dz); g.add(leg); });
  }
  if (ST.room.posters) {
    const picks = (o.posterUrls || []).slice(0, 2);
    picks.forEach((url, k) => {
      const px = k ? (o.rackEnd || o.maxW) + 1.75 + (tvS0 === 'right' && ST.room.tvStand === 'wall' ? tvW : 0) : -1.75 - (tvS0 === 'left' && ST.room.tvStand === 'wall' ? tvW : 0), py = o.midY + .35, fw = .95, fh = 1.3;
      const frame = new THREE.Mesh(new THREE.BoxGeometry(fw + .1, fh + .1, .05), new THREE.MeshStandardMaterial({ color: 0x1c140c, roughness: .4, metalness: .2 })); frame.position.set(px, py, -DEPTH / 2 + .03); frame.castShadow = true; g.add(frame);
      const mat = new THREE.Mesh(new THREE.PlaneGeometry(fw, fh), new THREE.MeshStandardMaterial({ color: 0xeee8dc, roughness: .9 })); mat.position.set(px, py, -DEPTH / 2 + .056); g.add(mat);
      const t = loadTex(url, 'front'); const pm = new THREE.MeshStandardMaterial({ color: 0x222222, roughness: .5 }); const pic = new THREE.Mesh(new THREE.PlaneGeometry(fw * .8, fh * .8), pm); pic.position.set(px, py, -DEPTH / 2 + .058); g.add(pic);
      whenLoaded(t, () => { if (o.extras !== g) return; pm.map = t; pm.color.set(0xffffff); pm.needsUpdate = true; }, () => {});
      g.userData.texs = (g.userData.texs || []).concat(t);
    });
  }
  if (old) { old.traverse(n => { if (n.geometry) n.geometry.dispose(); if (n.material) { [].concat(n.material).forEach(m => { const mm = m.map; if (mm && !(mm.userData && mm.userData.url)) mm.dispose(); m.dispose(); }); } }); (old.userData.texs || []).forEach(unref); ST.wall.remove(old); }
}
function setRoom(o) { const prev = Object.assign({}, ST.room), ch = ks => ks.some(k => ST.room[k] !== prev[k]); Object.assign(ST.room, o || {}); applyLight(); if (ch(['wall', 'floor', 'shelf'])) applyRoomSurfaces(true); if (ch(['bench', 'plinths', 'ropes', 'posters'])) { buildExtras(); ST.shadowDirty = true; }  if (!ST.roomObj) return;

  const tvNow = !!(o && 'tv' in o ? o.tv : ST.tvOn), lay = tvNow !== ST.tvOn || (tvNow && ch(['tvStand', 'tvSize', 'tvPos'])), rackMoves = (tvNow && ST.room.tvPos === 'centre') !== (ST.tvOn && prev.tvPos === 'centre') || (tvNow && ST.room.tvPos === 'centre' && ch(['tvStand', 'tvSize']));
  if (lay) { const wasSel = ST.wide && BSM.shelfart.isTvSel(ST.wideSel); ST.tvOn = tvNow; if (!ST.tvOn && ST.tvView) { ST.tvView = false; ST.wide = true; ST.wideSel = 0; } if (rackMoves && ST.rack) BSM.tv.setLibrary(ST.lastLib); else { BSM.tv.buildTV(); buildExtras(); } if (!ST.tvOn) ST.tvPeekAt = -1e9; else if (ST.roomView) showTv(); if (ST.wide) ST.wideSel = wasSel && ST.tv ? BSM.shelfart.wideCount() - 1 : Math.min(ST.wideSel, BSM.shelfart.wideCount() - 1); ST.hooks.onSelect && ST.hooks.onSelect(BSM.tv.current()); }
}
function showTv() { if (ST.tv) { ST.tvPeekAt = performance.now(); ST.lastInput = BSM.reader.woke(); } }
const spineTexLite = (title, style) => canvasTex(48, 384, (x, w, h) => {
  x.fillStyle = style.caseColor; x.fillRect(0, 0, w, h);
  x.fillStyle = style.spineBand.bg; x.fillRect(0, 0, w, 45); x.fillStyle = style.spineBand.fg; x.font = '700 11px Lexend, sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(style.spineBand.label, w / 2, 23);
  x.save(); x.translate(w / 2, 45 + (h - 45) / 2); x.rotate(-Math.PI / 2); x.fillStyle = style.spineInk; x.font = '600 20px Lexend, sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle';
  let s = title; while (x.measureText(s).width > h - 75 && s.length > 4) s = s.slice(0, -2); if (s !== title) s += '…'; x.fillText(s, 0, 0); x.restore();
});
const spineTex = (title, style) => canvasTex(96, 768, (x, w, h) => {
  x.fillStyle = style.caseColor; x.fillRect(0, 0, w, h);
  x.fillStyle = style.spineBand.bg; x.fillRect(0, 0, w, 90); x.fillStyle = style.spineBand.fg; x.font = '700 22px Lexend, sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(style.spineBand.label, w / 2, 45);
  x.save(); x.translate(w / 2, 90 + (h - 90) / 2); x.rotate(-Math.PI / 2); x.fillStyle = style.spineInk; x.font = '600 40px Lexend, sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle';
  let s = title; while (x.measureText(s).width > h - 150 && s.length > 4) s = s.slice(0, -2); if (s !== title) s += '…'; x.fillText(s, 0, 0); x.restore();
});
const plaqueTex = (row) => canvasTex(1024, 384, (x, w, h) => {
  const g0 = x.createLinearGradient(0, 0, w, h); g0.addColorStop(0, '#5a4524'); g0.addColorStop(.5, '#8a6a34'); g0.addColorStop(1, '#4e3a1e'); x.fillStyle = g0; x.fillRect(0, 0, w, h);
  x.fillStyle = '#1c150c'; x.fillRect(16, 16, w - 32, h - 32);
  x.strokeStyle = 'rgba(255,220,160,.55)'; x.lineWidth = 4; x.strokeRect(30, 30, w - 60, h - 60);
  x.fillStyle = '#f3e7c9'; x.textAlign = 'left'; x.font = '700 74px Lexend, sans-serif'; x.fillText(row.name, 64, 124);
  x.font = '400 34px Lexend, sans-serif'; x.fillStyle = 'rgba(243,231,201,.85)';
  const n = row.games.length, lines = [row.stats.played ? `${n} ${n === 1 ? 'game' : 'games'} · ${row.stats.played} played · ${row.stats.hours}` : `${n} ${n === 1 ? 'game' : 'games'} · nothing played yet`];
  if (row.stats.top) lines.push(`Most played: ${row.stats.top}`); if (row.stats.fav) lines.push(`${row.stats.fav} favorite${row.stats.fav === 1 ? '' : 's'}`);
  if (!(row.console && row.console.model)) lines.push(`${ST.hooks.okWord ? ST.hooks.okWord() : 'A'}: add a 3D model of your console`);
  lines.forEach((l, i) => x.fillText(l, 64, 204 + i * 52));
});
const CARD_S = 1.16;
const cardTex = (g, row, t0) => { const K = window.Perf && Perf.get().level === 'handheld' ? 1 : 2;  const draw = (x, W, Hh) => {
  x.scale(K, K); const w = 900, h = 440;

  const pg = x.createLinearGradient(0, 0, 0, h); pg.addColorStop(0, '#f6f1e6'); pg.addColorStop(1, '#e2d9c6'); x.fillStyle = pg; x.fillRect(0, 0, w, h);
  x.strokeStyle = 'rgba(120,100,70,.35)'; x.lineWidth = 2; x.strokeRect(14, 14, w - 28, h - 28); x.strokeStyle = 'rgba(255,255,255,.7)'; x.lineWidth = 1; x.strokeRect(16, 16, w - 32, h - 32);
  const fit = (t, max) => { if (x.measureText(t).width <= max) return t; while (t.length > 4 && x.measureText(t + '…').width > max) t = t.slice(0, -1); return t + '…'; };
  const badge = g.metacritic ? 92 : 0; x.textAlign = 'left'; x.fillStyle = '#100d0b'; x.font = '700 50px Lexend, sans-serif'; x.fillText(fit(g.title, w - 80 - badge), 40, 74);
  x.font = 'italic 500 30px Lexend, Georgia, serif'; x.fillStyle = '#2e2822';
  const l1 = [g.dev, g.year].filter(Boolean).join(', ') || row.name; x.fillText(fit(l1, w - 80 - badge), 40, 118);
  x.font = '500 26px Lexend, sans-serif'; x.fillStyle = '#463e35';
  const l2 = [g.pub && g.pub !== g.dev ? g.pub : null, g.genre, row.name].filter(Boolean).join('  ·  '); x.fillText(fit(l2, w - 80), 40, 158);
  x.fillStyle = 'rgba(20,17,16,.22)'; x.fillRect(40, 178, w - 80, 2);

  let y = 228;
  if (g.rating) { const r = Math.max(0, Math.min(5, +g.rating)); x.font = '400 32px Lexend, sans-serif'; for (let i = 0; i < 5; i++) { const f = Math.max(0, Math.min(1, r - i)); x.fillStyle = '#cdbf9f'; x.fillText('★', 40 + i * 34, y); if (f > 0) { x.save(); x.beginPath(); x.rect(40 + i * 34, y - 32, 30 * f, 40); x.clip(); x.fillStyle = '#b8862b'; x.fillText('★', 40 + i * 34, y); x.restore(); } }
    x.font = '600 24px Lexend, sans-serif'; x.fillStyle = '#2e2822'; x.fillText(r.toFixed(1) + ' community', 40 + 5 * 34 + 12, y - 6); }
  if (g.metacritic) { const c = g.metacritic >= 75 ? '#2f7a22' : g.metacritic >= 50 ? '#b0860f' : '#a3301f', bx = w - 40 - 78; x.fillStyle = c; x.fillRect(bx, 32, 78, 58); x.fillStyle = '#fff'; x.font = '700 36px Lexend, sans-serif'; x.textAlign = 'center'; x.fillText(String(g.metacritic), bx + 39, 74); x.font = '600 12px Lexend, sans-serif'; x.fillStyle = '#5a5146'; x.fillText('METASCORE', bx + 39, 106); x.textAlign = 'left'; }
  if (g.rating) y += 46; else y -= 10;

  x.font = '600 28px Lexend, sans-serif'; x.fillStyle = '#16120f';
  const plays = g.plays ? `${g.plays} ${g.plays === 1 ? 'session' : 'sessions'}` : '';
  x.fillText(fit(g.hours ? [g.hours, plays, g.last ? 'last played ' + g.last : ''].filter(Boolean).join('  ·  ') : 'Not played yet', w - 80), 40, y);
  if (g.added) { y += 38; x.font = 'italic 500 25px Lexend, Georgia, serif'; x.fillStyle = '#3f372f'; let d = ''; try { d = new Date(g.added).toLocaleDateString(undefined, { month: 'long', year: 'numeric' }); } catch {} if (d) x.fillText('In your collection since ' + d, 40, y); }

  y += 24; let cx = 40;
  const chip = (label, on) => { x.font = '600 22px Lexend, sans-serif'; const tw = x.measureText(label).width + 32; if (cx + tw > w - 40) return; const r = 18, ch = 36;
    x.beginPath(); x.moveTo(cx + r, y); x.arcTo(cx + tw, y, cx + tw, y + ch, r); x.arcTo(cx + tw, y + ch, cx, y + ch, r); x.arcTo(cx, y + ch, cx, y, r); x.arcTo(cx, y, cx + tw, y, r); x.closePath();
    if (on) { x.fillStyle = '#2c241b'; x.fill(); x.fillStyle = '#f6eedc'; } else { x.fillStyle = 'rgba(60,50,40,.08)'; x.fill(); x.strokeStyle = 'rgba(60,50,40,.55)'; x.lineWidth = 2; x.stroke(); x.fillStyle = 'rgba(45,38,30,.78)'; }
    x.fillText(label, cx + 16, y + 25); cx += tw + 10; };
  chip(g.manual ? '✓ Manual' : 'No manual', g.manual); chip(g.boxFull ? '✓ Full box art' : 'Box art incomplete', g.boxFull); if (g.media !== 'cart') { const mw = g.media === 'umd' ? 'UMD' : 'Disc'; chip(g.disc ? `✓ ${mw} art` : `No ${mw} art`, !!g.disc); }
  if (g.players) chip(+g.players > 1 ? `1–${g.players} players` : '1 player', true); if (g.esrb) chip(String(g.esrb).replace(/\s*\(.*\)$/, '').replace(/^Everyone 10\+$/i, 'E10+').replace(/^Everyone$/i, 'E').replace(/^Teen$/i, 'T').replace(/^Mature$/i, 'M'), true);
  x.font = '600 23px Lexend, sans-serif'; x.fillStyle = '#4f463b'; x.fillText((g.fav ? '♥ favorite    ' : '') + cardKeys(), 40, h - 28);
}; if (t0 && t0.image && t0.image.getContext && t0.image.width === 900 * K) { const x = t0.image.getContext('2d'); if (x.reset) x.reset(); else { x.setTransform(1, 0, 0, 1, 0, 0); x.clearRect(0, 0, 900 * K, 440 * K); } draw(x, 900 * K, 440 * K); t0.needsUpdate = true; return t0; } const t = canvasTex(900 * K, 440 * K, draw); t.anisotropy = 8; return t; };
function drawTab(x, label, w, h) {
  const g0 = x.createLinearGradient(0, 0, 0, h); g0.addColorStop(0, '#d2b273'); g0.addColorStop(.5, '#8a6a34'); g0.addColorStop(1, '#5e4520'); x.fillStyle = g0; x.fillRect(0, 0, w, h);
  x.fillStyle = 'rgba(255,235,190,.75)'; x.fillRect(0, 0, 6, h);
  x.fillStyle = '#1c150c'; x.textAlign = 'left'; x.textBaseline = 'middle'; let fs = 50; x.font = `700 ${fs}px Lexend, sans-serif`;
  while (x.measureText(label).width > w - 22 && fs > 16) { fs -= 2; x.font = `700 ${fs}px Lexend, sans-serif`; } x.fillText(label, 14, h / 2 + 2);
}
function standIn(style, w, h, d) {
  const THREE = T(), RB = window.BS3D.RoundedBoxGeometry, g = new THREE.Group();
  const body = new THREE.Mesh(new RB(w, h, d, 4, Math.min(.06, h * .35)), new THREE.MeshPhysicalMaterial({ color: style.caseSide, roughness: .45, metalness: .1, clearcoat: .5 })); body.castShadow = true; g.add(body);
  const strip = new THREE.Mesh(new THREE.BoxGeometry(w * .5, h * .12, .01), new THREE.MeshBasicMaterial({ color: style.glow })); strip.position.set(0, -h * .2, d / 2 + .005); g.add(strip);
  const top = new THREE.Mesh(new RB(w * .9, .01, d * .9, 2, .005), new THREE.MeshPhysicalMaterial({ color: style.caseColor, roughness: .3, clearcoat: .7 })); top.position.y = h / 2; g.add(top);
  const pad = new THREE.Mesh(new RB(w * .32, h * .35, d * .5, 3, .05), new THREE.MeshPhysicalMaterial({ color: style.caseColor, roughness: .6 })); pad.position.set(w * .1, -h / 2 + h * .18, d / 2 + d * .4); pad.castShadow = true; g.add(pad);
  return g;
}
BSM.room={ANDROID_512,CARD_S,FLOOR_LOOK,ROOM_DEF,SHELF,WALL_COL,applyRoomSurfaces,beamTex,buildExtras,cachedTex,canvasTex,cardTex,drawTab,dropQueued,ensure,facc,floorOf,floorTex,freeMap,fst,loadQ,loadTex,lost,makeEnv,perf,plaqueTex,pump,resize,rnd,setRoom,showTv,small,spineTex,spineTexLite,standIn,teardown,trimTex,unref,upDone,upQ,uploadSome,wallTex,wantShadows,washTex,whenLoaded,wood,woodOf};
})();
