(function(){
"use strict";
const BSM=window.BSM,ST=BSM.S;
const {DEG,DEPTH,H,LAMP,ROW,T,pauseWhy,sv}=BSM.core;
function syncSpines(c0) {
  const c = Math.max(0, Math.min(c0, ST.rows.length - 1)); ST.spineRow = c0;
  const order = ST.rows.map((r, i) => i).sort((a, b) => Math.abs(a - c) - Math.abs(b - c)); let n = 0; ST.spineKeep = new Set();
  order.forEach(i => { const k = ST.rows[i].boxes.length; if (Math.abs(i - c) <= 1 || n + k <= BSM.delivery.SPINES) { ST.spineKeep.add(i); n += k; } });
  ST.rows.forEach((r, i) => { if (!ST.spineKeep.has(i)) r.boxes.forEach(b => { if (b.userData.spineOn && !b.userData.g.spine) dropSpine(b.userData); }); });
  ST.work = []; order.forEach(i => { if (ST.spineKeep.has(i)) ST.rows[i].boxes.forEach(b => { if (!b.userData.spineOn) ST.work.push(b); }); });

  order.forEach(i => { if (!ST.spineKeep.has(i)) ST.rows[i].boxes.forEach(b => { if (!b.userData.liteOn && !b.userData.spineOn) ST.work.push(b); }); });
}
function dropSpine(u) { u.spineGen = (u.spineGen || 0) + 1; const m = u.spine.map; u.spine.map = null; u.spine.color.set(u.st.caseColor); u.spine.needsUpdate = true; u.spineOn = false; u.liteOn = false; BSM.room.freeMap(m); }
ST.shadowDirty=true;;
function moved(o) { if (!o) return; const p = o.position, q = o.rotation, u = o.userData, sk = p.x + p.y * 7 + p.z * 13 + q.x * 17 + q.y * 19 + q.z * 23 + o.scale.x * 29; if (u._mk === undefined || Math.abs(sk - u._mk) > 1e-4) { u._mk = sk; ST.shadowDirty = true; } }
function doWork(ms) {
  const sc = ST.wide && !ST.intro.on && ST.spineRow >= 0 ? (ST.preOn && ST.preRow >= 0 ? ST.preRow : ST.spineRow) : ST.rowI; if (ST.spineRow !== sc) syncSpines(sc);
  const t0 = performance.now();
  while (ST.work.length && performance.now() - t0 < ms) {
    const mesh = ST.work.shift(), u = mesh.userData; if (u.spineOn) continue; BSM.room.fst.sp++;
    if (!ST.spineKeep.has(u.ri) && !u.g.spine) { if (u.liteOn) continue; u.liteOn = true; const old = u.spine.map; u.spine.map = BSM.room.spineTexLite(u.g.title, u.st); u.spine.color.set(0xffffff); u.spine.needsUpdate = true; if (old) BSM.room.freeMap(old); continue; }
    u.spineOn = true; if (u.liteOn) { u.liteOn = false; const old = u.spine.map; u.spine.map = null; if (old) BSM.room.freeMap(old); }
    if (!u.g.spine) { u.spine.map = BSM.room.spineTex(u.g.title, u.st); u.spine.color.set(0xffffff); u.spine.needsUpdate = true; continue; }
    const t = BSM.room.loadTex(u.g.spine, 'spine'), mat = u.spine;
    mat.map = BSM.room.spineTex(u.g.title, u.st); mat.color.set(0xffffff); mat.needsUpdate = true;
    const gen = u.spineGen = (u.spineGen || 0) + 1;
    BSM.room.whenLoaded(t, () => { if (!u.spineOn || u.spineGen !== gen) { BSM.room.unref(t); return; } const old = mat.map; mat.map = t; mat.needsUpdate = true; if (old && old !== t) BSM.room.freeMap(old); }, () => BSM.room.unref(t));
  }
}
const COVERS = 15;
ST.selKey='';;
function loadFront(b) {
  const u = b.userData; u.frontLoaded = true; const gen = ST.wallGen; BSM.room.fst.fr++;
  const url = typeof u.g.front === 'function' ? u.g.front() : u.g.front;
  if (url && url.then) { const req = u.frontReq = url; url.then(v => { if (u.frontReq !== req || !u.frontLoaded || gen !== ST.wallGen || !ST.active) return; u.frontReq = null; setFront(u, v); }, () => {}); }
  else setFront(u, url);
}
function setFront(u, url) { if (!url) return; const t = BSM.room.loadTex(url, 'front'); u.front.map = null; u.front.color.set(u.st.caseColor); u.front.needsUpdate = true; u.frontTex = t;
  BSM.room.whenLoaded(t, () => { if (u.frontTex !== t || !u.frontLoaded) return; u.front.map = t; u.front.color.set(0xffffff); u.front.needsUpdate = true; }, () => {}); }
function dropFront(u) { u.frontLoaded = false; u.frontReq = null; const m = u.front.map, t = u.frontTex; u.frontTex = null; if (t && t !== m) BSM.room.freeMap(t); if (!m) return;  u.front.map = null; u.front.color.set(u.st.caseColor); u.front.needsUpdate = true; BSM.room.freeMap(m); }
function refreshArt(ids, fresh) {
  if (!ST.active || !ST.rows.length) return 0; const want = new Set((ids || []).map(String)); let n = 0;
  ST.rows.forEach(rw => rw.boxes.forEach(b => { const u = b.userData; if (!u || u.mail || !u.g || !want.has(String(u.g.id))) return;
    const g = u.g, a = typeof fresh === 'function' ? fresh(g) : null; n++;
    if (a) { if ((a.spine || null) !== (g.spine || null)) { g.spine = a.spine || null; if (u.spineOn || u.liteOn) { dropSpine(u); ST.work.push(b); } }
      if ((a.back || null) !== (g.back || null)) { g.back = a.back || null; if (u.backM && b !== ST.heldCase) BSM.reader.dropBack(u, b); }
      g.disc = a.disc || null; g.boxFull = !!a.boxFull; }
    if (!u.frontLoaded) return;
    const url = typeof g.front === 'function' ? g.front() : g.front;
    if (!url || url.then) { dropFront(u); loadFront(b); return; }
    const t = BSM.room.loadTex(url, 'front'); if (!t) return; if (t === u.frontTex || t === u.front.map) { BSM.room.unref(t); return; }
    if (u.frontTex && u.frontTex !== u.front.map) BSM.room.freeMap(u.frontTex);
    u.frontTex = t;
    BSM.room.whenLoaded(t, () => { if (u.frontTex !== t || !u.frontLoaded) return; const was = u.front.map; u.front.map = t; u.front.color.set(0xffffff); u.front.needsUpdate = true; if (was && was !== t) BSM.room.freeMap(was); }, () => {});
  }));
  return n;
}
function ensureEnds() { ST.rows.forEach(rw => { const b = rw.boxes[rw.boxes.length - 1]; if (b && !b.userData.frontLoaded) loadFront(b); }); }
function trimFronts(r) { ensureEnds(); const ri0 = ST.rows.indexOf(r); ST.rows.forEach((rw, ri) => rw.boxes.forEach((b, i) => { const u = b.userData; if (u.mail) return; const end = i === rw.boxes.length - 1; const far = Math.abs(ri - ri0) > 1 || (rw === r && Math.abs(i - ST.colI) > COVERS);  if (end && u.frontLoaded) { if (u.backM && far && b !== ST.heldCase && !(ST.peek && ST.peek.box === b)) BSM.reader.dropBack(u, b); return; } if (u.frontLoaded && far) dropFront(u); if (u.backM && far && b !== ST.heldCase && !(ST.peek && ST.peek.box === b)) BSM.reader.dropBack(u, b); })); }
function stats(r, hist, favs) {
  let played = 0, ms = 0, top = null, topMs = -1, fav = 0;
  r.games.forEach(g => { const h = hist[g.id]; if (h && h.count) { played++; ms += h.ms || 0; if ((h.ms || 0) > topMs) { topMs = h.ms || 0; top = g.title; } } if (favs.has(g.id)) fav++; });
  const hrs = ms / 36e5; return { played, hours: hrs >= 1 ? `${hrs.toFixed(1)} h played` : ms ? `${Math.round(ms / 6e4)} min played` : 'not played yet', top: topMs > 0 ? top : null, fav };
}
const fitZ = (w, h) => { const fov = ST.camera.fov * DEG, asp = innerWidth / innerHeight; return Math.max((h / 2) / Math.tan(fov / 2), (w / 2) / Math.tan(fov / 2) / asp); };
const rowView = () => { const r = ST.rows[ST.rowI], sel = r.boxes[ST.colI] || null, ri = sel ? null : rackItem(); const cx = sel ? sel.userData.home.x : ri ? ri.mesh.userData.home.x + .2 : r.consoleX; if (ST.fan && ST.fan.it.ri === ST.rowI && !(ST.libHeld && ST.libHeld.temp)) { const h0 = ST.fan.it.mesh.userData.home; return { x: h0.x, y: r.y + .2, z: h0.z + 1.55 + 2.85 }; } if (ST.libHeld && ST.libHeld.ri === ST.rowI) { const h0 = ST.libHeld.mesh.userData.home; return { x: h0.x + BSM.reader.hPan.x, y: r.y + .22 + BSM.reader.hPan.y, z: h0.z + 1.7 + 2.05 / ST.handZoom }; } if (ST.heldCase) { const k = ST.peek && ST.peek.box === ST.heldCase ? BSM.reader.ss(ST.peek.k) : 0, wp = ST.heldCase.getWorldPosition(sv('rowWp')); return { x: wp.x - r.w * .5 * k / ST.handZoom + BSM.reader.hPan.x, y: wp.y + BSM.reader.hPan.y, z: wp.z + (2.35 + .3 * k) / ST.handZoom }; }   return ST.holding ? { x: cx, y: r.y + .42, z: 3.0 } : { x: cx - .2, y: r.y + .02, z: 3.7 }; };
const wallL = () => -.55 - (BSM.tv.tvSide() === 'left' ? BSM.tv.tvDims().W + .95 : 0), wallR = () => Math.max(ST.wallW, ST.roomObj && ST.roomObj.rackEnd || 0) + (BSM.tv.tvSide() === 'right' ? BSM.tv.tvDims().W + .95 : .55);
const overview = () => { const l = wallL(), r = wallR(), lo = ST.tvOn && ST.room.tvStand !== 'wall' ? .55 : 0; return { x: (l + r) / 2, y: -(ST.rows.length - 1) * ROW / 2 + .15 - lo, z: fitZ(r - l + .6, ST.wallH + 1.1 + lo * 2) + .25 }; };
ST.roomView=false;
ST.snapCam=false;;
ST.wideSel=0;
ST.wideFrame=null;;
const wideCount = () => ST.rows.length + (ST.rack && ST.rack.units ? ST.rack.units.length : 0) + (ST.tv ? 1 : 0);
const isTvSel = i => !!ST.tv && i === wideCount() - 1;
function wideBox(i) {
  const plankT = .055; if (isTvSel(i)) return BSM.tv.tvBox();
  if (i < ST.rows.length) { const r = ST.rows[i]; return { x0: -.47, x1: (ST.roomObj ? ST.roomObj.maxW : ST.wallW) + .47, y0: r.y - H / 2 - plankT - .03, y1: r.y + ROW - H / 2 - plankT + .02, label: r.name, sub: `${r.games.length} game${r.games.length === 1 ? '' : 's'}` }; }
  const u = ST.rack && ST.rack.units[i - ST.rows.length]; if (!u) { const r = ST.rows[Math.max(0, Math.min(ST.rows.length - 1, ST.rowI))] || { y: 0 }; return { x0: -.47, x1: (ST.roomObj ? ST.roomObj.maxW : ST.wallW) + .47, y0: r.y - H / 2 - plankT - .03, y1: r.y + ROW - H / 2 - plankT + .02, label: r.name || '', sub: '' }; }
  const plankT2 = .055; let top = ROW - H / 2 + .1, bot = ST.rows[ST.rows.length - 1].y - H / 2 - .1;
  if (u.top != null && ST.rows[u.top]) { const split = ST.rows[u.top].y + ROW - H / 2 - plankT2 - .03; if (u.band) top = split - .02; else bot = split + .02; }
  if (u.movie) { const mv = u.n - u.shows; return { x0: u.x0 - .16, x1: u.x1 + .16, y0: bot, y1: top, label: u.label, sub: [mv ? `${mv} movie${mv === 1 ? '' : 's'}` : '', u.shows ? `${u.shows} show${u.shows === 1 ? '' : 's'}` : ''].filter(Boolean).join(' · ') || 'Nothing yet' }; }
  return { x0: u.x0 - .16, x1: u.x1 + .16, y0: bot, y1: top, label: u.label, sub: `${u.n} ${u.guide ? 'guide' : 'issue'}${u.n === 1 ? '' : 's'}` };
}
function wideFrameMesh() {
  if (ST.wideFrame) return ST.wideFrame; const THREE = T(), g = new THREE.Group(), m = new THREE.MeshBasicMaterial({ color: 0xffd98a, transparent: true, opacity: 0, depthWrite: false, toneMapped: false });
  for (let i = 0; i < 4; i++) g.add(new THREE.Mesh(new THREE.BoxGeometry(1, 1, .01), m));
  g.userData.mat = m; g.userData.k = 0; ST.wall.add(g); ST.wideFrame = g; return g;
}
function placeFrame(b, t) {
  const f = wideFrameMesh(), w = b.x1 - b.x0, h = b.y1 - b.y0, th = .035, z = b.z != null ? b.z : DEPTH / 2 + .12, cx = (b.x0 + b.x1) / 2, cy = (b.y0 + b.y1) / 2;
  const at = (m, x, y, sx, sy) => { const k = t == null ? 1 : t; m.position.set(BSM.reader.sm(m.position.x, x, k), BSM.reader.sm(m.position.y, y, k), z); m.scale.set(BSM.reader.sm(m.scale.x, sx, k), BSM.reader.sm(m.scale.y, sy, k), 1); };
  const [a, b2, c, d] = f.children; at(a, cx, b.y1, w + th, th); at(b2, cx, b.y0, w + th, th); at(c, b.x0, cy, th, h); at(d, b.x1, cy, th, h);
}
function wideFromHere() { const r = ST.rows[ST.rowI]; if (r && ST.colI > r.boxes.length && ST.rack && ST.rack.units && ST.rack.units.length) { const it = rackItem(); const u = it ? ST.rack.units.findIndex(u => !!u.movie === !!it.movie && it.mesh.userData.home.x >= u.x0 && it.mesh.userData.home.x <= u.x1) : 0; return ST.rows.length + Math.max(0, u); } return ST.rowI; }
function wideMove(dx, dy) {
  const n = wideCount(); if (!n) return; let i = ST.wideSel;
  if (isTvSel(i)) { if (dx < 0) { const U = (ST.rack && ST.rack.units) || [], pr = U.map((x, j) => j).filter(j => !U[j].movie && !U[j].band).sort((p, q) => U[q].x0 - U[p].x0); i = pr.length ? ST.rows.length + pr[0] : Math.min(ST.rows.length - 1, Math.max(0, ST.rowI)); ST.wideSel = i; ST.hooks.onSelect && ST.hooks.onSelect(BSM.tv.current()); } return; }
  if (i < ST.rows.length) { if (dy) i = Math.max(0, Math.min(ST.rows.length - 1, i + dy)); else if (dx > 0 && n > ST.rows.length) i = ST.rows.length; }
  else if (!ST.rack || !ST.rack.units) i = Math.min(ST.rows.length - 1, Math.max(0, ST.rowI));
  else { const U = ST.rack.units, u = U[i - ST.rows.length], idx = j => ST.rows.length + j;
    if (dy && u && u.band != null) { const want = u.band + dy, mid = (u.x0 + u.x1) / 2, j = U.findIndex(x => x.band === want && mid >= x.x0 - .01 && mid <= x.x1 + .01); if (want >= 0 && want <= 1 && j >= 0) i = idx(j); }
    else if (dx) { const same = U.map((x, j) => j).filter(j => (U[j].band || 0) === ((u && u.band) || 0)).sort((p, q) => U[p].x0 - U[q].x0), at = same.indexOf(i - ST.rows.length), t = at + dx;
      i = t < 0 ? Math.min(ST.rows.length - 1, Math.max(0, ST.rowI)) : t < same.length ? idx(same[t]) : ST.tv ? n - 1 : i; }
    if (i >= ST.rows.length && ST.rack.units[i - ST.rows.length] && !ST.rack.units[i - ST.rows.length].movie) ST.rack.lastPrint = i - ST.rows.length; }
  if (i !== ST.wideSel) { ST.wideSel = i; ST.hooks.onSelect && ST.hooks.onSelect(BSM.tv.current()); }
}
function wideEnter() {
  const i = ST.wideSel;
  if (isTvSel(i)) { ST.wide = false; ST.tvView = true; ST.tvReturn = null; const was = ST.tv.power && ST.tv.pow > 0; BSM.tv.tvPower(true); ST.lastInput = ST.lastNav = BSM.reader.woke(); return { tv: true, playing: was }; }
  if (i >= ST.rows.length && !(ST.rack && ST.rack.units && ST.rack.units[i - ST.rows.length])) { ST.wideSel = Math.max(0, Math.min(ST.wideSel, wideCount() - 1)); ST.hooks.onSelect && ST.hooks.onSelect(BSM.tv.current()); return null; }
  if (i >= ST.rows.length && ST.rack && ST.rack.units[i - ST.rows.length] && !ST.rack.units[i - ST.rows.length].n) return ST.rack.units[i - ST.rows.length].movie ? null : { find: ST.rack.units[i - ST.rows.length].guide ? 'guide' : 'magazine' };
  ST.wide = false; ST.zoomAt = performance.now();
  if (i < ST.rows.length) { if (ST.rowI !== i) { ST.rowI = i; ST.colI = Math.min(ST.colI, ST.rows[i].boxes.length); } if (ST.colI > ST.rows[i].boxes.length) ST.colI = 0; }
  else { const u = ST.rack && ST.rack.units[i - ST.rows.length]; if (!u) return null; let done = false;
    for (let ri = 0; ri < ST.rows.length && !done; ri++) { const list = ST.rack.byRow[ri] || []; const k = list.findIndex(it => !!it.movie === !!u.movie && it.mesh.userData.home.x >= u.x0 && it.mesh.userData.home.x <= u.x1); if (k >= 0) { ST.rowI = ri; ST.colI = ST.rows[ri].boxes.length + 1 + k; done = true; } } }
  ST.hooks.onSelect && ST.hooks.onSelect(BSM.tv.current());
}
function roomOverview() {
  const l = wallL(), r = wallR(), w = r - l, fov = ST.camera.fov * DEG, asp = innerWidth / innerHeight, side = Math.min(.45, (Math.min(420, innerWidth * .4) + 56) / innerWidth);
  const z = Math.max((ST.wallH + 1.5) / 2 / Math.tan(fov / 2), (w + .8) / 2 / Math.tan(fov / 2) / (asp * (1 - side))) + .35;
  const visW = 2 * z * Math.tan(fov / 2) * asp; return { x: (l + r) / 2 + visW * side / 2, y: -(ST.rows.length - 1) * ROW / 2 + .15, z };
}
ST.warmed=false;;
ST.warming=null;;
const idleStep = () => new Promise(r => window.requestIdleCallback ? requestIdleCallback(() => r(), { timeout: 1200 }) : setTimeout(r, 30));
function warm() {
  if (ST.warmed || ST.warming) return ST.warming;
  const gen = ST.glGen;
  ST.warming = (async () => {
    try {
      await idleStep(); if (gen !== ST.glGen || !BSM.room.ensure()) return;
      await idleStep(); if (gen !== ST.glGen) return; if (ST.active) { ST.warmed = true; return; } BSM.room.makeEnv();
      await idleStep(); if (gen !== ST.glGen) return; if (ST.active) { ST.warmed = true; return; }
      const THREE = T(), style = { ratio: .71, depth: .1, caseColor: '#222222', caseSide: '#111111', spineInk: '#ffffff', spineBand: { bg: '#333333', fg: '#ffffff', label: 'X' }, glow: '#888888' };
      BSM.delivery.build([{ id: 'warm', name: 'Warm-up', style, games: [{ id: 'w1', title: 'Warm-up', front: null, spine: null }], console: {}, stats: { played: 0, hours: '', top: null, fav: 0 } }]);
      ST.rows[0].lamp.castShadow = true; ST.rows[0].lamp.intensity = 10; doWork(50); ST.shadowRow = 0;
      if (!ST.dummyTex) { ST.dummyTex = new THREE.DataTexture(new Uint8Array([255, 255, 255, 255]), 1, 1); ST.dummyTex.needsUpdate = true; }
      const u0 = ST.rows[0].boxes[0] && ST.rows[0].boxes[0].userData; if (u0) { u0.front.map = ST.dummyTex; u0.front.needsUpdate = true; }
      ST.primeKeep = []; primeTv(ST.rows[0]);
      ST.renderer.setSize(8, 8, false); ST.camera.aspect = 1; ST.camera.updateProjectionMatrix(); ST.camera.position.set(1, 0, 3); ST.camera.lookAt(1, 0, 0);

      { const THREE2 = T(), seen = new Set(), items = []; ST.scene.traverse(o => { if (!o.isMesh && !o.isPoints && !o.isLine) return; (Array.isArray(o.material) ? o.material : [o.material]).forEach(m => { if (m && !seen.has(m)) { seen.add(m); items.push([o, m]); } }); });
        for (const [o, m] of items) { if (ST.active) break; const tmp = new THREE2.Scene(), copy = new o.constructor(o.geometry, m); copy.castShadow = o.castShadow; copy.receiveShadow = o.receiveShadow; tmp.add(copy); try { ST.renderer.compile(tmp, ST.camera, ST.scene); } catch {} await idleStep(); if (gen !== ST.glGen) return; }

        for (let tries = 0; tries < 40 && !ST.active; tries++) { let pending = false; for (const [, m] of items) { const pr = ST.renderer.properties.get(m).currentProgram; if (pr && pr.isReady && !pr.isReady()) { pending = true; break; } } if (!pending) break; await new Promise(r => setTimeout(r, 25)); if (gen !== ST.glGen) return; } }
      if (ST.active) { ST.warmed = true; return; }
      await idleStep(); if (gen !== ST.glGen) return; if (ST.active) { ST.warmed = true; return; }
      if (u0) u0.front.map = null;

      BSM.reader.unprime(); BSM.tv.closeFan(true); BSM.models.disposeWall(); if (ST.shimM) { try { ST.shimM.dispose(); } catch {} ST.shimM = null; } ST.rack = null; ST.wideFrame = null; ST.rows = []; ST.work = []; ST.dust = []; ST.card = null; ST.shadowRow = -1;
      ST.warmed = true;
    } catch (e) { if (gen !== ST.glGen) return; console.warn('museum warm-up', e); ST.warmed = true; }
  })();
  return ST.warming;
}
function primeTv(r0) { const THREE = T(), M = BSM.tv.tvMats(); ['plastic', 'dark', 'metal', 'pale', 'led', 'clock', 'screen', 'screenV', 'shade', 'glow'].forEach(k => {
  const g = new THREE.PlaneGeometry(.004, .004); if (k === 'led') g.setAttribute('color', new THREE.Float32BufferAttribute(new Float32Array(12).fill(1), 3)); const m = new THREE.Mesh(g, M[k]); m.position.set(ST.wallW / 2, r0 ? r0.y : 0, DEPTH / 2 + .3); m.renderOrder = 4; ST.scene.add(m); ST.primeKeep.push(m); }); }
function open(data, h) {
  if (!BSM.room.ensure()) return false; BSM.room.makeEnv(); const THREE = T(); ST.lastOpen = { data, h };
  ST.hooks = h || {}; ST.active = true; ST.paused = false; pauseWhy.clear(); BSM.room.resize();
  try { ST.seen = new Set(JSON.parse(localStorage.getItem('museum-seen') || '[]')); } catch { ST.seen = new Set(); }

  { let pend = []; try { pend = JSON.parse(localStorage.getItem('museum-mail') || '[]').map(String); } catch {}
    const ids = new Set(); data.forEach(r => (r.games || []).forEach(g => ids.add(String(g.id))));
    const fresh = ST.seen.size ? [...ids].filter(id => !ST.seen.has(id) && !ST.seen.has(+id)) : [];
    ST.owner = String(data.owner || '').slice(0, 24); ST.mailSet = data.mail === false ? new Set() : new Set([...pend, ...fresh].filter(id => ids.has(id)));
    try { ST.mailAt = JSON.parse(localStorage.getItem('museum-mail-at') || '{}') || {}; } catch { ST.mailAt = {}; }
    let no = ids.size - ST.mailSet.size; for (const id of ST.mailSet) if (!ST.mailAt[id]) ST.mailAt[id] = { at: Date.now(), no: ++no };
    for (const id of Object.keys(ST.mailAt)) if (!ST.mailSet.has(id)) delete ST.mailAt[id];
    try { localStorage.setItem('museum-mail', JSON.stringify([...ST.mailSet])); localStorage.setItem('museum-mail-at', JSON.stringify(ST.mailAt)); } catch {} }
  ST.rowI = Math.max(0, ST.rowI | 0);
  BSM.delivery.build(data.map(r => ({ ...r, stats: stats(r, data.hist || {}, new Set(data.favs || [])) })));
  ST.tvOn = data.tv === true;
  ST.lastLib = data.lib || []; try { BSM.tv.buildRack(ST.lastLib); } catch (e) { console.warn('rack', e); }
  try { BSM.tv.buildTV(); } catch (e) { console.warn('tv', e); }
  const all = []; ST.rows.forEach(r => r.boxes.forEach(b => { all.push(b.userData.g.id); b.userData.isNew = ST.seen.size > 0 && !ST.seen.has(b.userData.g.id) && !b.userData.mail; if (b.userData.isNew) { b.userData.slide = 1; b.position.z = b.userData.home.z + 1.1; } }));
  try { localStorage.setItem('museum-seen', JSON.stringify(all)); } catch {}
  ST.rowI = Math.min(ST.rowI, ST.rows.length - 1); ST.colI = 0; ST.wide = false; ST.holding = null; ST.heldCase = null; ST.shadowRow = -1; ST.lastInput = BSM.reader.woke();

  ST.dimK = 0; ST.holdLook = 0; ST.driftK = 0; ST.handZoom = ST.handZoomT = 1; BSM.reader.hPan.x = BSM.reader.hPan.y = BSM.reader.hPan.tx = BSM.reader.hPan.ty = 0; BSM.reader.hPan.lx = BSM.reader.hPan.ly = 0; ST.hold = { rx: 0, ry: 0, trx: 0, try: 0 }; ST.roomView = false; ST.preRow = -1; ST.preOn = false;

  { const list = []; ST.rows.forEach(r => r.boxes.forEach(b => { if (b.userData.mail) { b.userData.mk = list.length; list.push(b); } }));
    ST.dvFrom = { rowI: ST.rowI, colI: ST.colI };
    if (list.length) { try { BSM.delivery.buildDelivery(list); const u0 = list[0].userData; ST.rowI = u0.ri; ST.colI = ST.rows[u0.ri].boxes.indexOf(list[0]); }
      catch (e) { console.warn('mail', e); if (ST.delivery) BSM.delivery.dropDelivery(); ST.delivery = null; ST.rows.forEach(r => r.boxes.forEach(b => { const u = b.userData; if (u.finalX != null) { u.home.x = u.finalX; b.position.x = u.finalX; delete u.finalX; } if (u.mail) { u.mail = false; b.visible = true; delete u.mk; } })); } } }
  const ov = overview(); ST.camP = { x: ov.x, y: ov.y - .3, z: ov.z + 1.6 }; BSM.reader.tw.on = false; ST.twKey = null; BSM.reader.camV.x = BSM.reader.camV.y = BSM.reader.camV.z = 0;
  ST.intro = { on: true, t: 0, len: .9 + ST.rows.length * .36 + .8 };

  if (data.walkIn === false) { ST.camP = { x: ov.x, y: ov.y, z: ov.z }; endIntro(); }

  const t0 = performance.now();
  BSM.reader.setShadowRow();

  BSM.reader.unprime();
  if (ST.card) { try { const fm = ST.card.userData.face.material, r0 = ST.rows[ST.rowI], g0 = r0 && r0.boxes[0] && r0.boxes[0].userData.g; if (g0 && !fm.map) { fm.map = BSM.room.cardTex(g0, r0, null); fm.needsUpdate = true; } ST.card.userData.for = null; ST.card.userData.fade = 0; fm.opacity = ST.card.userData.board.material.opacity = 0; if (r0) ST.card.position.set(ST.wallW / 2, r0.y - H / 2 + .25 * BSM.room.CARD_S, (DEPTH + .1) / 2); ST.card.scale.setScalar(BSM.room.CARD_S); ST.card.visible = true; } catch {} }
  try { if (!ST.dummyTex) { ST.dummyTex = new THREE.DataTexture(new Uint8Array([255, 255, 255, 255]), 1, 1); ST.dummyTex.needsUpdate = true; }
    const dm = BSM.delivery.fillify(new THREE.MeshStandardMaterial({ map: ST.dummyTex, roughness: .42 }), { value: 0 }), dmesh = new THREE.Mesh(new THREE.BoxGeometry(.01, .01, .01), [dm, dm, dm, dm, dm, dm]); dmesh.castShadow = true; dmesh.position.y = -50; ST.scene.add(dmesh);
    const smesh = new THREE.Mesh(new THREE.PlaneGeometry(.01, .01), BSM.delivery.shimMat()), r0 = ST.rows[ST.rowI]; smesh.renderOrder = 4; smesh.position.set(ST.wallW / 2, r0 ? r0.y : 0, DEPTH / 2 + .3); ST.scene.add(smesh); ST.primeKeep = [smesh];
    let pm = null; if (ST.mailSet && ST.mailSet.size) { if (!ST.sparkM) ST.sparkM = new THREE.PointsMaterial({ size: .03, vertexColors: true, transparent: true, opacity: 1, blending: THREE.AdditiveBlending, depthWrite: false }); const pg = new THREE.BufferGeometry(); pg.setAttribute('position', new THREE.Float32BufferAttribute([0, 0, 0], 3)); pg.setAttribute('color', new THREE.Float32BufferAttribute([1, 1, 1], 3)); pm = new THREE.Points(pg, ST.sparkM); pm.position.y = -50; ST.scene.add(pm); }
    if (ST.rows.length) { const f = wideFrameMesh(); f.visible = true; ST.primeKeep.push(f); } primeTv(r0); ST.renderer.compile(ST.scene, ST.camera); ST.scene.remove(dmesh); if (pm) { ST.scene.remove(pm); pm.geometry.dispose(); } dmesh.geometry.dispose(); dm.dispose(); } catch {}

  ST.prep = { t0: performance.now() };
  const rr = ST.rows[ST.rowI]; if (rr) rr.boxes.forEach((b, i) => { if (Math.abs(i - ST.colI) <= 5 && !b.userData.mail && !b.userData.frontLoaded) loadFront(b); }); ensureEnds();
  cancelAnimationFrame(ST.raf); ST.lastT = 0; ST.raf = requestAnimationFrame(BSM.loop.frame);
  ST.hooks.onSelect && ST.hooks.onSelect(BSM.tv.current());
  ST.hooks.onReady && ST.hooks.onReady(Math.round(performance.now() - t0));
  return true;
}
function close() { ST.lastOpen = null; BSM.reader.endPeek(); if (ST.tv) BSM.tv.tvOff(); ST.tvView = false; if (ST.delivery) BSM.delivery.dropDelivery(); ST.opening = null; ST.active = false; if (ST.sparks) { try { ST.sparks.parent.remove(ST.sparks); ST.sparks.geometry.dispose(); } catch {} ST.sparks = null; }  cancelAnimationFrame(ST.raf); ST.raf = 0; if (ST.canvas) ST.canvas.classList.remove('on'); setTimeout(() => { if (!ST.active && ST.wall) { BSM.models.disposeWall(); ST.rows = []; ST.work = []; ST.dust = []; ST.card = null; BSM.room.dropQueued(); ST.tex.forEach(t => { try { t.dispose(); } catch {} }); BSM.room.trimTex(24); if (ST.renderer) ST.renderer.setSize(8, 8, false);  if (ST.rebuildGL) { ST.rebuildGL = false; BSM.room.teardown(); } } }, 700); }
function endIntro() { ST.intro.on = false; ST.rows.forEach(r => { r.lampOn = 1; r.lamp.intensity = LAMP(); }); if (!ST.wide && ST.rows.length) { ST.wide = true; ST.wideSel = Math.max(0, Math.min(ST.rows.length - 1, ST.rowI)); ST.hooks.onSelect && ST.hooks.onSelect(BSM.tv.current()); } }
function skipFill() { if (!ST.intro.on) return false; endIntro(); return true; }
function consoleFit() {
  const r = ST.rows[ST.rowI]; if (!r || !r.console || !r.console.model) return null; const o = r.console.opts || {}, a = r.fit;
  return { id: r.id, name: r.name, ready: !!a, parts: a ? a.parts.map(p => ({ key: p.key, label: p.label, main: !!p.main })) : [], guessYaw: a ? a.yaw : 0, controllerGuess: a ? a.controller : null,
    yaw: a ? ((BSM.models.yawOf(o, a) % 360) + 360) % 360 : 0, yawSaved: o.museumYaw != null, scale: +o.museumScale || 1, controller: BSM.models.ctlChoice(r, o, a), controllerYaw: o.controllerYaw != null ? +o.controllerYaw : null, hasFile: !!r.console.controller, shown: Object.assign({}, o.parts || {}) };
}
function setConsoleFit(patch) {
  const r = ST.rows[ST.rowI]; if (!r || !r.console || !r.console.model) return null; const o = r.console.opts = Object.assign({}, r.console.opts || {});
  Object.entries(patch || {}).forEach(([k, v]) => { if (v === null || v === undefined) delete o[k]; else o[k] = v; });
  BSM.models.loadModel(r); return consoleFit();
}
function toConsole() { const r = ST.rows[ST.rowI]; if (!r) return; ST.wide = false; ST.colI = r.boxes.length; ST.lastInput = ST.lastNav = BSM.reader.woke(); ST.hooks.onSelect && ST.hooks.onSelect(BSM.tv.current()); }
ST.rack=null;
ST.libHeld=null;
ST.lastLib=[];;
const rackLen = ri => ST.rack && ST.rack.byRow[ri] ? ST.rack.byRow[ri].length : 0;
const rackItem = () => { const r = ST.rows[ST.rowI]; if (!r || !ST.rack) return null; const k = ST.colI - r.boxes.length - 1; return k >= 0 && ST.rack.byRow[ST.rowI] ? ST.rack.byRow[ST.rowI][k] || null : null; };
const RACK_H = H * .9, RACK_W = RACK_H * .76, RACK_GAP = .1;
BSM.shelfart={COVERS,RACK_GAP,RACK_H,RACK_W,close,consoleFit,doWork,dropFront,dropSpine,endIntro,ensureEnds,fitZ,idleStep,isTvSel,loadFront,moved,open,overview,placeFrame,primeTv,rackItem,rackLen,refreshArt,roomOverview,rowView,setConsoleFit,setFront,skipFill,stats,syncSpines,toConsole,trimFronts,wallL,wallR,warm,wideBox,wideCount,wideEnter,wideFrameMesh,wideFromHere,wideMove};
})();
