(function(){
"use strict";
const BSM=window.BSM,ST=BSM.S;
const {DEG,DEPTH,H,T}=BSM.core;
const modelCache = new Map();
function getModel(url, hide) {
  const k = url + '|' + (hide === false ? '' : hide || '');
  if (!modelCache.has(k)) {

    const base = String(url).split('?')[0];
    for (const [k2, p2] of modelCache) if (k2 !== k && k2.split('|')[0] !== url && k2.split('|')[0].split('?')[0] === base) { modelCache.delete(k2); p2.then(m => { try { const sc = m && (m.scene || m); if (sc && sc.traverse) sc.traverse(n => { if (n.geometry) n.geometry.dispose(); (Array.isArray(n.material) ? n.material : n.material ? [n.material] : []).forEach(mt => { for (const v of Object.values(mt)) if (v && v.isTexture) v.dispose(); mt.dispose(); }); }); } catch {} }, () => {}); }
  }
  if (!modelCache.has(k)) modelCache.set(k, new window.BS3D.GLTFLoader().loadAsync(url).then(async gltf => { if (!ST.active) await BSM.shelfart.idleStep(); await ConsoleFit.fixMaterials(gltf); if (!ST.active) await BSM.shelfart.idleStep();  liftMaterials(gltf.scene); gltf.scene.traverse(n => { if (n.isMesh) n.castShadow = true; }); return { scene: gltf.scene, a: ConsoleFit.analyze(gltf.scene, hide) }; }).catch(e => { modelCache.delete(k); throw e; }));
  return modelCache.get(k);
}
function preloadModel(url, opts) { if (!url || !BSM.room.ensure()) return Promise.resolve(); const o = opts || {}; const t0 = performance.now(), had = modelCache.has(url + '|' + (o.hide === false ? '' : o.hide || ''));
  return getModel(url, o.hide).then(() => had ? 0 : Math.round(performance.now() - t0), () => null); }
function liftMaterials(root) { root.traverse(n => { if (!n.isMesh) return; (Array.isArray(n.material) ? n.material : [n.material]).forEach(m => {
  if (!m || m.userData.lifted || !m.isMeshStandardMaterial) return; m.userData.lifted = true;
  m.envMapIntensity = Math.max(m.envMapIntensity == null ? 1 : m.envMapIntensity, 1.6);
  if (m.emissive && m.emissive.getHex() === 0) { if (m.map) { m.emissiveMap = m.map; m.emissive.set(0xffffff); m.emissiveIntensity = .1; } else { m.emissive.copy(m.color).multiplyScalar(.1); m.emissiveIntensity = 1; } }
  m.needsUpdate = true; }); }); }
const yawOf = (o, a) => o.museumYaw != null && isFinite(+o.museumYaw) ? +o.museumYaw : a.yaw;
function loadModel(row) {
  const THREE = T(), c0 = row.console; if (!c0 || !c0.model) return; const url = c0.model, gen = row.fitGen = (row.fitGen || 0) + 1; const tL = performance.now(), warmHit = modelCache.has(url + '|' + (((c0.opts || {}).hide === false) ? '' : (c0.opts || {}).hide || ''));
  const o = Object.assign({ yaw: 0, pitch: 0, roll: 0, scale: 1 }, c0.opts || {});
  getModel(url, o.hide).then(({ scene, a }) => {
    if (!row.consoleG || !ST.rows.includes(row) || row.fitGen !== gen) return;
    row.fit = a;
    const m = scene.clone(true); m.traverse(n => { n.userData.shared = true; }); ConsoleFit.show(m, a, Object.assign({}, o, { controller: ctlChoice(row, o, a) }), 'console');
    const yaw = yawOf(o, a), inner = new THREE.Group(); inner.add(m);

    inner.rotation.set((o.pitch || 0) * DEG, a.yaw * DEG, (o.roll || 0) * DEG); inner.updateMatrixWorld(true);
    const size = ConsoleFit.visibleBox(inner).getSize(new THREE.Vector3());
    inner.rotation.set((o.pitch || 0) * DEG, yaw * DEG, (o.roll || 0) * DEG); inner.updateMatrixWorld(true);
    const box = ConsoleFit.visibleBox(inner), c = box.getCenter(new THREE.Vector3()), sizeNow = box.getSize(new THREE.Vector3());

    const sc = Math.max(.3, Math.min(2, +o.museumScale || 1));
    const s = Math.min((row.consoleW * .95) / Math.max(size.x, .001), (H * .92) / Math.max(size.y, .001), (DEPTH * .9) / Math.max(size.z, .001)) * sc;
    const holder = new THREE.Group(); holder.add(inner); holder.scale.setScalar(s);
    const zBack = -DEPTH / 2 + .04, z0 = sizeNow.z * s <= DEPTH * .95 ? -c.z * s : zBack - box.min.z * s;
    holder.position.set(-c.x * s, -box.min.y * s, z0);
    if (!row.consoleG.userData.model) row.consoleG.traverse(n => { if (n.geometry) n.geometry.dispose(); if (n.material) (Array.isArray(n.material) ? n.material : [n.material]).forEach(x => x.dispose()); });
    row.consoleG.clear(); row.consoleG.add(holder); row.consoleG.userData.model = true; row.consoleScale = s; ST.shadowDirty = true; if (ST.hooks.log) ST.hooks.log(`museum: ${row.id} console placed in ${Math.round(performance.now() - tL)} ms${warmHit ? ' (ready ahead of time)' : ' (read now)'}`);
    placeController(row, o, a, scene, yaw, s, gen);
  }).catch(() => { row.fitFailed = true; });
}
function ctlChoice(row, o, a) { if (o.controller) return o.controller; if (row.console && row.console.controller) return 'file'; return (a && a.controller) || 'none'; }
function clearController(row) { if (row.ctlG) { row.group.remove(row.ctlG); row.ctlG = null; ST.shadowDirty = true; } }
function placeController(row, o, a, scene, yaw, s, gen) {
  const THREE = T(), want = ctlChoice(row, o, a);
  const put = (obj, oyaw, scale) => {
    if (!ST.rows.includes(row) || row.fitGen !== gen) return; clearController(row);
    const inner = new THREE.Group(); inner.add(obj); inner.rotation.y = oyaw * DEG; inner.updateMatrixWorld(true);
    const box = ConsoleFit.visibleBox(inner); if (box.isEmpty()) return; const sz = box.getSize(new THREE.Vector3()), c = box.getCenter(new THREE.Vector3());
    let k = scale(sz); k = Math.min(k, .95 / Math.max(sz.x, .001), .5 / Math.max(sz.z, .001), H * .3 / Math.max(sz.y, .001));
    const holder = new THREE.Group(); holder.add(inner); holder.scale.setScalar(k);
    const g = new THREE.Group(); g.add(holder); holder.position.set(-c.x * k, -box.min.y * k, -c.z * k);
    g.position.set(row.consoleX + row.consoleW / 2 + .5, -H / 2 + .002, (DEPTH + .1) / 2 - sz.z * k / 2 - .04); g.rotation.y = -12 * DEG;
    row.group.add(g); row.ctlG = g; ST.shadowDirty = true;
  };
  const cy = o.controllerYaw != null && isFinite(+o.controllerYaw) ? +o.controllerYaw : null;
  if (want === 'file' && row.console.controller) {
    getModel(row.console.controller, false).then(({ scene: cs, a: ca }) => { const m = cs.clone(true); m.traverse(n => { n.userData.shared = true; }); ConsoleFit.show(m, ca, {}, 'console'); put(m, cy != null ? cy : ca.yaw, sz => H * .72 / Math.max(sz.x, sz.z, .001)); }).catch(() => clearController(row));
  } else if (want !== 'none' && a.parts.some(p => p.key === want && !p.main)) {
    const m = scene.clone(true); m.traverse(n => { n.userData.shared = true; }); ConsoleFit.show(m, a, Object.assign({}, o, { controller: want }), 'controller'); put(m, cy != null ? cy : yaw, () => s);
  } else clearController(row);
}
const mesh0z = w => -DEPTH / 2 + w / 2 + .02;
function disposeWall() {

  BSM.movies.disposeRack(); BSM.tv.closeFan(true); BSM.tv.disposeTV();
  const keep = new Set([...ST.tex.values(), ...ST.roomTex.values()]); ST.roomObj = null;
  ST.wall.traverse(o => { if (o.userData.shared) return;  if (o.geometry) o.geometry.dispose(); const ms = o.material ? (Array.isArray(o.material) ? o.material : [o.material]) : []; ms.forEach(m => { if (m.map && !keep.has(m.map)) m.map.dispose(); if (m.emissiveMap && m.emissiveMap !== m.map && !keep.has(m.emissiveMap)) m.emissiveMap.dispose(); m.dispose(); }); if (o.isLight && o.shadow && o.shadow.map) { o.shadow.map.dispose(); o.shadow.map = null; } });
  ST.wall.clear();
}
ST.mailSet=new Set();
ST.mailAt={};
ST.cardT=null;
ST.owner='';;
const CRATE_MIN = 5, DV_DIST = 2.05, DV_S = .4;
ST.delivery=null;
ST.dvAnchor=null;
ST.dvV=null;;
function boxTex() { if (ST.cardT && ST.cardT.image && ST.cardT.image.width) return ST.cardT; ST.cardT = BSM.room.canvasTex(256, 256, (x, w, h) => { x.fillStyle = '#b98b55'; x.fillRect(0, 0, w, h);
    for (let i = 0; i < 900; i++) { const v = Math.random(); x.fillStyle = v > .5 ? `rgba(255,230,190,${Math.random() * .08})` : `rgba(70,40,10,${Math.random() * .08})`; x.fillRect(Math.random() * w, Math.random() * h, 1 + Math.random() * 3, 1); }
    for (let y = 0; y < h; y += 7) { x.fillStyle = 'rgba(80,50,20,.05)'; x.fillRect(0, y, w, 2); } }); ST.cardT.userData.shared = true; return ST.cardT; }
BSM.models={CRATE_MIN,DV_DIST,DV_S,boxTex,clearController,ctlChoice,disposeWall,getModel,liftMaterials,loadModel,mesh0z,modelCache,placeController,preloadModel,yawOf};
})();
