
window.ConsoleModel = (() => {
  const T = () => window.BS3D && window.BS3D.THREE;
  let renderer, scene, camera, canvas, root, lidPivot, disc, discMat, lidAngle = -70, discR = .25, topY = .5, discX = 0, discZ = 0;
  let slot = 'top', slotY = 0, slotZ0 = 0, slotZ1 = 0;
  let loaded = null, loadedUrl = null, loading = null, raf = 0, startAt = 0, lastAt = 0, playTok = 0, mode = null, lastError = null, exposure = 1;


  const KEEP = 3, cache = new Map();
  const SIZE = () => Math.round(Math.min(innerHeight * .62, innerWidth * .6));

  function ensure() {
    if (renderer) return true;
    const THREE = T(); if (!THREE) return false;
    canvas = document.createElement('canvas'); canvas.className = 'ins-model';
    try { renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true, powerPreference: 'high-performance' }); }
    catch (e) { lastError = 'WebGL is not available'; return false; }
    renderer.outputColorSpace = THREE.SRGBColorSpace; renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1;
    scene = new THREE.Scene();
    const pm = new THREE.PMREMGenerator(renderer); scene.environment = pm.fromScene(new window.BS3D.RoomEnvironment(), .04).texture; pm.dispose();
    camera = new THREE.PerspectiveCamera(28, 1, .05, 50); camera.position.set(0, 1.15, 3.5); camera.lookAt(0, .18, 0);
    scene.environmentIntensity = .55;
    const key = new THREE.DirectionalLight(0xffffff, 1.3); key.position.set(2.5, 4, 3); scene.add(key);
    const fill = new THREE.DirectionalLight(0x9fb4ff, .35); fill.position.set(-3, 1.5, 1); scene.add(fill);
    root = new THREE.Group(); scene.add(root);
    const stage = document.querySelector('#insert .ins-stage'); if (stage) stage.appendChild(canvas);
    canvas.addEventListener('webglcontextlost', e => { e.preventDefault(); lost = true; });
    return true;
  }
  let lost = false;
  function teardown() {


    try { cache.forEach(e => { kill(e.holder); kill(e.lidPivot); kill(e.disc); }); } catch {}
    try { if (scene && scene.environment) scene.environment.dispose(); } catch {}
    try { cancelAnimationFrame(raf); raf = 0; if (renderer) { const ctxLost = lost || renderer.getContext().isContextLost(); renderer.dispose(); if (!ctxLost && renderer.forceContextLoss) renderer.forceContextLoss(); } } catch {}
    try { canvas && canvas.remove(); } catch {}
    renderer = scene = camera = canvas = root = lidPivot = disc = discMat = null; loaded = null; loadedUrl = null; loading = null; lost = false; cache.clear(); ++loadSeq; mode = null;
  }
  function gone() { return lost || (renderer && renderer.getContext().isContextLost()); }


  function resize() { const s = SIZE(); renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 1.5 * (window.BS_AUTOZOOM || 1))); renderer.setSize(s, s, false); canvas.style.width = canvas.style.height = s + 'px'; camera.aspect = 1; camera.updateProjectionMatrix(); }



  let loadSeq = 0;
  function load(url, opts) {
    if (!url) { ++loadSeq; loading = null; detach(); return Promise.resolve(false); }
    if (gone()) teardown();
    const key = JSON.stringify(opts || {});

    if (url === loadedUrl && loaded && cache.has(url) && cache.get(url).key === key) { if (loading) { ++loadSeq; loading = null; } return Promise.resolve(true); }
    if (cache.has(url) && cache.get(url).key === key && renderer) { ++loadSeq; loading = null; detach(); attach(url); return Promise.resolve(true); }
    if (loading && loading.url === url) return loading.p;
    const ticket = ++loadSeq;
    const p = (async () => {
      if (!ensure()) return false;
      const THREE = T();
      try {
        const gltf = await new window.BS3D.GLTFLoader().loadAsync(url);

        if (ticket !== loadSeq) { kill(gltf.scene); return null; }
        const o = Object.assign({ yaw: 0, pitch: 0, roll: 0, scale: 1, lift: 0, lid: '', lidHinge: 'back', lidAxis: 'x', lidAngle: -70, discX: 0, discZ: 0, discHeight: 0, discScale: 1, exposure: 1, slot: 'top', hide: 'controller|gamepad|joystick|cable|memory.?card|wire' }, opts || {});
        if (o.error) { detach(); drop(url); kill(gltf.scene); throw new Error(o.error); }
        const m = gltf.scene;


        await ConsoleFit.fixMaterials(gltf);

        if (ticket !== loadSeq || !renderer || !root) { kill(m); return null; }
        detach(); drop(url);
        { const fa = ConsoleFit.analyze(m, o.hide); ConsoleFit.show(m, fa, o, 'console'); }
        m.traverse(n => { if (n.isMesh) { n.frustumCulled = false; } });
        m.rotation.set(THREE.MathUtils.degToRad(o.pitch), THREE.MathUtils.degToRad(o.yaw), THREE.MathUtils.degToRad(o.roll));
        m.updateMatrixWorld(true);

        const bboxOf = obj => { const b = new THREE.Box3(); obj.updateMatrixWorld(true); obj.traverse(n => { if (n.isMesh && n.visible && visibleUp(n)) { if (!n.geometry.boundingBox) n.geometry.computeBoundingBox(); const bb = n.geometry.boundingBox.clone().applyMatrix4(n.matrixWorld); b.union(bb); } }); return b; };
        const visibleUp = n => { for (let q = n; q; q = q.parent) if (q.visible === false) return false; return true; };
        let box = bboxOf(m); let size = box.getSize(new THREE.Vector3()); const k = (1 / Math.max(size.x, size.y, size.z)) * o.scale;
        const holder = new THREE.Group(); holder.add(m); m.scale.setScalar(k); m.updateMatrixWorld(true);
        box = bboxOf(m); size = box.getSize(new THREE.Vector3()); const c = box.getCenter(new THREE.Vector3());
        m.position.set(-c.x, -box.min.y + o.lift, -c.z); m.updateMatrixWorld(true);
        box = bboxOf(m); topY = box.max.y;
        root.add(holder); loaded = holder; loadedUrl = url;
        exposure = o.exposure; renderer.toneMappingExposure = exposure;

        lidPivot = null; lidAngle = o.lidAngle;
        const re = o.lid ? new RegExp(o.lid.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i') : /\b(lid|cover|door|hatch|flap)\b|_lid|lid_|disc.?cover|top.?cover/i;
        slot = o.slot === 'front' ? 'front' : 'top';
        let lid = null; if (slot === 'top') m.traverse(n => { if (!lid && n !== m && n.name && re.test(n.name) && (n.isMesh || n.children.length) && visibleUp(n)) lid = n; });
        if (!lid && o.lid !== false && slot === 'top') {

          let bestA = 0;
          m.traverse(n => { if (n.isMesh && visibleUp(n)) { const b = bboxOf(n), s = b.getSize(new THREE.Vector3()); if (s.y < size.y * .04 && b.max.y > box.max.y - size.y * .03 && s.x > size.x * .22 && s.x < size.x * .75 && s.z > size.z * .22 && Math.abs(s.x - s.z) < Math.max(s.x, s.z) * .35 && s.x * s.z > bestA) { bestA = s.x * s.z; lid = n; } } });
        }
        if (lid) {
          const lb = bboxOf(lid), lc = lb.getCenter(new THREE.Vector3());
          const pivot = new THREE.Group();
          const hinge = { back: [lc.x, lb.min.y, lb.min.z], front: [lc.x, lb.min.y, lb.max.z], left: [lb.min.x, lb.min.y, lc.z], right: [lb.max.x, lb.min.y, lc.z] }[o.lidHinge] || [lc.x, lb.min.y, lb.min.z];
          pivot.position.set(...hinge); root.add(pivot); pivot.attach(lid); pivot.userData.axis = o.lidAxis; lidPivot = pivot;
        }

        discR = Math.max(size.x, size.z) * .26 * o.discScale; discX = o.discX; discZ = o.discZ;
        if (lidPivot) { const lb = bboxOf(lidPivot), lc = lb.getCenter(new THREE.Vector3()), ls = lb.getSize(new THREE.Vector3()); discR = Math.min(ls.x, ls.z) * .46 * o.discScale; discX += lc.x; discZ += lc.z; topY = lb.min.y; }
        discMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: .35, metalness: .15, side: THREE.DoubleSide });
        if (slot === 'front') discR = Math.max(size.x, size.y) * .38 * o.discScale;
        disc = new THREE.Mesh(new THREE.RingGeometry(discR * .14, discR, 72), discMat); disc.visible = false;
        if (slot === 'front') {

          slotY = o.lift + size.y / 2 + o.discHeight; slotZ0 = size.z / 2 + discR * 1.05 + o.discZ; slotZ1 = size.z / 2 - discR * .9 + o.discZ;
          disc.rotation.set(0, 0, 0); disc.position.set(discX, slotY, slotZ0);
        } else { disc.rotation.x = -Math.PI / 2; disc.position.set(discX, topY + .004 + o.discHeight, discZ); }
        root.add(disc);
        cache.set(url, { key, holder, lidPivot, disc, discMat, state: snap() }); trim();
        resize(); renderer.render(scene, camera);
        lastError = null; return true;
      } catch (e) { if (ticket !== loadSeq) return null; lastError = e && e.message || String(e); console.warn('console model', e); return false; }
    })();
    loading = { url, p }; p.finally(() => { if (loading && loading.p === p) loading = null; });
    return p;
  }


  const kill = o => o && o.traverse(n => { if (n.geometry) n.geometry.dispose(); if (n.material) (Array.isArray(n.material) ? n.material : [n.material]).forEach(m => { if (!m) return; for (const k in m) { const v = m[k]; if (v && v.isTexture) v.dispose(); } m.dispose(); }); });
  const snap = () => ({ lidAngle, discR, topY, discX, discZ, slot, slotY, slotZ0, slotZ1, exposure });

  function detach() { if (root) { if (loaded) root.remove(loaded); if (lidPivot) root.remove(lidPivot); if (disc) root.remove(disc); } loaded = null; loadedUrl = null; lidPivot = null; disc = null; discMat = null; }
  function attach(url) {
    const e = cache.get(url); cache.delete(url); cache.set(url, e);
    ({ lidAngle, discR, topY, discX, discZ, slot, slotY, slotZ0, slotZ1, exposure } = e.state);
    loaded = e.holder; lidPivot = e.lidPivot; disc = e.disc; discMat = e.discMat; loadedUrl = url;
    root.add(loaded); if (lidPivot) { lidPivot.rotation.set(0, 0, 0); root.add(lidPivot); } if (disc) root.add(disc);
    renderer.toneMappingExposure = exposure; lastError = null;
  }
  function drop(url) { const e = cache.get(url); if (!e) return; cache.delete(url); if (e.holder === loaded) detach(); kill(e.holder); kill(e.lidPivot); kill(e.disc); }
  function trim() { for (const u of [...cache.keys()]) { if (cache.size <= KEEP) break; if (u !== loadedUrl) drop(u); } }
  function error() { return lastError; }
  function ready(url) { if (gone()) teardown(); return !!loaded && (!url || url === loadedUrl); }


  function target() {
    if (!loaded) return null;
    const THREE = T(); canvas.classList.add('on'); resize();
    const r = canvas.getBoundingClientRect();
    const proj = (x, y, z) => { const v = new THREE.Vector3(x, y, z).project(camera); return [r.left + (v.x + 1) / 2 * r.width, r.top + (1 - v.y) / 2 * r.height]; };
    if (slot === 'front') { const c = proj(discX, slotY, slotZ0), a = proj(discX - discR, slotY, slotZ0), b = proj(discX + discR, slotY, slotZ0), f = proj(discX, slotY + discR, slotZ0), k = proj(discX, slotY - discR, slotZ0); return { x: c[0], y: c[1], w: Math.hypot(b[0] - a[0], b[1] - a[1]), h: Math.hypot(f[0] - k[0], f[1] - k[1]) }; }
    const y = topY + .004, c = proj(discX, y, discZ), a = proj(discX - discR, y, discZ), b = proj(discX + discR, y, discZ), f = proj(discX, y, discZ + discR), k = proj(discX, y, discZ - discR);
    return { x: c[0], y: c[1], w: Math.hypot(b[0] - a[0], b[1] - a[1]), h: Math.hypot(f[0] - k[0], f[1] - k[1]) };
  }


  const ease = t => t < 0 ? 0 : t > 1 ? 1 : 1 - Math.pow(1 - t, 3);
  const easeIO = t => t < 0 ? 0 : t > 1 ? 1 : (t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
  function frame(now) {
    raf = requestAnimationFrame(frame);
    const t = (now - startAt) / 1000, dt = Math.min(.1, Math.max(0, (now - (lastAt || now)) / 1000)); lastAt = now;
    const rise = mode === 'test' ? 1 : ease((t - .9) / .7);
    root.position.y = -1.6 * (1 - rise);
    if (lidPivot) {
      const open = ease((t - 1.35) / .6), close = easeIO((t - 2.6) / .5);
      const a = (window.BS3D.THREE.MathUtils.degToRad(lidAngle)) * (open - close);
      lidPivot.rotation.set(0, 0, 0); lidPivot.rotation[lidPivot.userData.axis === 'z' ? 'z' : 'x'] = a;
    }
    if (disc && slot === 'front') {

      disc.visible = t >= 2.33; const p = ease((t - 2.33) / .7); disc.position.z = slotZ0 + (slotZ1 - slotZ0) * (p < .3 ? p * .5 : .15 + (p - .3) / .7 * .85);
    } else if (disc) {
      disc.visible = t >= 2.33;
      const drop = 1 - ease((t - 2.33) / .18); disc.position.y = topY + .004 + drop * .06;
      if (t >= 3.05) disc.rotation.z -= 15 * dt;
    }
    renderer.render(scene, camera);
    if (t > 6) stop();
  }
  function play(frontUrl) {
    if (!loaded) return false;
    const THREE = T();


    const tok = ++playTok;
    if (frontUrl) { const dm = discMat; new THREE.TextureLoader().load(frontUrl, tx => { if (!dm || dm !== discMat || tok !== playTok) { tx.dispose(); return; } tx.colorSpace = THREE.SRGBColorSpace; tx.center.set(.5, .5); tx.repeat.set(1, 1); if (dm.map) dm.map.dispose(); dm.map = tx; dm.needsUpdate = true; }); }
    if (disc) { disc.visible = false; disc.rotation.z = 0; }
    if (lidPivot) lidPivot.rotation.set(0, 0, 0);
    resize(); canvas.classList.add('on'); mode = 'play'; startAt = performance.now(); lastAt = 0; cancelAnimationFrame(raf); raf = requestAnimationFrame(frame);
    return true;
  }
  function stop() { cancelAnimationFrame(raf); raf = 0; mode = null; if (canvas) canvas.classList.remove('on'); }

  function parts() { if (!loaded) return []; const THREE = T(), out = []; loaded.traverse(n => { if (n.name && n !== loaded) { const b = new THREE.Box3().setFromObject(n); if (!b.isEmpty()) { const s = b.getSize(new THREE.Vector3()), c = b.getCenter(new THREE.Vector3()); out.push({ name: n.name, mesh: !!n.isMesh, visible: n.visible, size: [s.x, s.y, s.z].map(v => +v.toFixed(3)), center: [c.x, c.y, c.z].map(v => +v.toFixed(3)) }); } } }); return out; }
  return { load, play, stop, target, ready, error, parts };
})();
