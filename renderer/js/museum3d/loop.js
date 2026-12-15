(function(){
"use strict";
const BSM=window.BSM,ST=BSM.S;
const {DEG,DEPTH,H,LAMP,T,snd,stepLight,sv}=BSM.core;
function frame(now) {
  if (!ST.active || !ST.renderer || ST.paused) { ST.lastT = 0; ST.raf = 0; return; }
  ST.raf = requestAnimationFrame(frame);
  if (ST.prep) {

    const waited = now - ST.prep.t0;
    if (waited < 640) { BSM.shelfart.doWork(8); return; }
    BSM.shelfart.doWork(10); BSM.room.uploadSome(10); if (ST.shadowRow !== ST.rowI) BSM.reader.setShadowRow();
    if (!ST.prep.drawn || BSM.room.upQ.length || !BSM.reader.prepReady()) { ST.renderer.shadowMap.needsUpdate = !ST.prep.drawn; try { ST.camera.position.set(ST.camP.x, ST.camP.y, ST.camP.z); ST.camera.lookAt(ST.camP.x, ST.camP.y - .05, 0); drawFrame(); ST.prep.drawn = true; } catch {} }
    if ((BSM.reader.prepReady() && ST.prep.drawn && waited > 700) || waited > 1900) { if (ST.hooks.log) ST.hooks.log(`museum: ready to show after ${Math.round(waited)} ms of preparation${waited > 1900 ? ' (timed out)' : ''}`); ST.prep = null; BSM.reader.unprime(); ST.canvas.classList.add('on'); ST.lastT = 0; ST.hooks.onShown && ST.hooks.onShown(); }
    return;
  }

  if (ST.lastT && now - ST.lastT > 50 && !ST.intro.on && !document.hidden && ST.hitchN < 40 && now - ST.hitchAt > 1000) { ST.hitchAt = now; ST.hitchN++; ST.hooks.log && ST.hooks.log(`museum hitch: ${Math.round(now - ST.lastT)} ms between frames (${Math.round(now - ST.rowNavAt) < 3000 ? 'shelf changed ' + Math.round(now - ST.rowNavAt) + ' ms before; ' : ''}frame before: ${BSM.room.fst.jsMs} ms of work, ${BSM.room.fst.up} uploads, ${BSM.room.fst.fr} covers, ${BSM.room.fst.sp} spines${BSM.room.fst.sh ? ', shadows redrawn' : ''}${BSM.room.fst.row ? ', shadow lamp moved' : ''}, ${ST.renderer.info.programs.length} shaders)`); }
  BSM.api.dynRes(now);
  const fT0 = performance.now(); BSM.room.fst.up = BSM.room.fst.fr = BSM.room.fst.sp = BSM.room.fst.sh = BSM.room.fst.row = 0;
  const settling = !ST.intro.on && now - ST.rowNavAt < 550;

  const glide = settling || (!ST.intro.on && now - ST.zoomAt < 900);

  if (ST.raceOk === null) ST.raceOk = !!(window.bsPlatform && window.bsPlatform.os === 'android');
  const racing = ST.raceOk && !ST.intro.on && ST.navRun >= 2 && now - ST.lastNav < 140;

  const vk = ST.rows[ST.rowI] ? BSM.reader.viewKey() : ST.twKey, vkCh = vk !== ST.twKey, twQuiet = (vkCh && ST.twKey !== null && ST.twKey >= -1 && vk >= -1) || (BSM.reader.tw.on && !vkCh && BSM.reader.tw.s < .9);
  BSM.room.uploadSome(ST.intro.on ? 3 : glide || racing ? 1.5 : 4, twQuiet ? 0 : glide ? (ST.shadowRow !== ST.rowI ? 0 : 1) : racing ? 1 : 99);
  const dt = Math.min(.05, ST.lastT ? (now - ST.lastT) / 1000 : .016); ST.lastT = now; stepLight(dt);
  const THREE = T(), r = ST.rows[ST.rowI]; if (!r) { drawFrame(); return; }
  if (!twQuiet) BSM.shelfart.doWork(ST.intro.on ? 3 : glide || racing ? 1.5 : 5); BSM.reader.preload(now);

  if (ST.shadowRow !== ST.rowI && !twQuiet) { BSM.reader.setShadowRow(); ST.shadowDirty = true; }

  let camTarget;
  if (ST.intro.on) {
    ST.intro.t += dt;
    ST.rows.forEach((rw, i) => { const at = .9 + i * .36, k = (ST.intro.t - at) / .7; if (k <= 0) return; if (rw.lampOn === 0) snd('lamp');
      const e = Math.min(1, k), strike = e < .18 ? e / .18 * .55 : e < .3 ? .55 - (e - .18) / .12 * .35 : .2 + (1 - Math.pow(1 - (e - .3) / .7, 3)) * .8;
      const over = e > .6 && e < 1 ? 1 + .12 * Math.sin((e - .6) / .4 * Math.PI) : 1;
      rw.lampOn = Math.max(rw.lampOn, Math.min(1, e)); rw.lamp.intensity = LAMP() * Math.max(0, strike) * over; });
    camTarget = BSM.shelfart.overview();
    if (ST.intro.t > ST.intro.len) BSM.shelfart.endIntro();
  } else camTarget = ST.tvView && ST.tv ? BSM.tv.tvView0() : ST.roomView ? (ST.tv && now - ST.tvPeekAt < (window.__musPeekMs || 2600) ? BSM.tv.tvPeekView() : BSM.shelfart.roomOverview()) : ST.wide ? BSM.shelfart.overview() : BSM.shelfart.rowView();

  if (!isFinite(camTarget.x + camTarget.y + camTarget.z)) camTarget = { x: ST.camP.x, y: ST.camP.y, z: ST.camP.z };
  ST.lastTg = camTarget;
  if (vkCh) { const pk = ST.twKey; ST.twKey = vk; if (pk !== null && pk >= -1 && vk >= -1) { BSM.reader.twStart(camTarget, pk === -1 ? 1 : vk === -1 ? -1 : 0); if (pk === -1) { snd('slide'); ST.twSndAt = now; } } else BSM.reader.tw.on = false; }
  else if (BSM.reader.tw.on && vk < -1) BSM.reader.tw.on = false;
  const twHold = BSM.reader.tw.on && BSM.reader.tw.s < .8;

  const lit = ST.rows.length ? ST.rows.reduce((a, rw) => a + rw.lampOn, 0) / ST.rows.length : 1;
  ST.dimK = BSM.reader.sm(ST.dimK, ST.heldCase || ST.libHeld || (ST.fan && !ST.fan.closing) ? 1 : 0, 1 - Math.exp(-dt * 3)); if (!ST.heldCase && !ST.libHeld) { ST.handZoomT = 1; BSM.reader.hPan.tx = BSM.reader.hPan.ty = 0; } ST.handZoom = BSM.reader.sm(ST.handZoom, ST.handZoomT, 1 - Math.exp(-dt * 6)); if (!ST.heldCase) BSM.reader.hPan.lx = BSM.reader.hPan.ly = 0; BSM.reader.hPan.x = BSM.reader.sm(BSM.reader.hPan.x, BSM.reader.hPan.tx + (BSM.reader.hPan.lx || 0), 1 - Math.exp(-dt * 5)); BSM.reader.hPan.y = BSM.reader.sm(BSM.reader.hPan.y, BSM.reader.hPan.ty + (BSM.reader.hPan.ly || 0), 1 - Math.exp(-dt * 5));
  ST.scene.environmentIntensity = (.04 + .18 * lit) * ST.light.env * ST.room.bright * (1 - .5 * ST.dimK);
  if (ST.rack && ST.rack.items.length && (ST.dimK > .001 || ST.rack.dimmed)) { ST.rack.dimmed = ST.dimK > .001; ST.rack.items.forEach(it => { it.front.emissiveIntensity = it === ST.libHeld ? .38 : .3 * (1 - .8 * ST.dimK); if (it.labelM) it.labelM.emissiveIntensity = .22 * (1 - .8 * ST.dimK); }); }
  if (ST.wideFrame || ST.wide) { const f = BSM.shelfart.wideFrameMesh(), on = ST.wide && !ST.intro.on && !ST.roomView && ST.wideSel < BSM.shelfart.wideCount(), zf = BSM.reader.tw.on && BSM.reader.tw.zoom && !ST.intro.on && !ST.roomView && ST.wideSel < BSM.shelfart.wideCount();

    if (zf) f.userData.k = BSM.reader.tw.zoom > 0 ? Math.min(f.userData.k, 1 - BSM.reader.ss(BSM.reader.tw.s / .4)) : Math.max(f.userData.k, BSM.reader.ss((BSM.reader.tw.s - .6) / .4)); else f.userData.k = BSM.reader.sm(f.userData.k, on ? 1 : 0, 1 - Math.exp(-dt * 8));
    f.userData.mat.opacity = f.userData.k * (.55 + .2 * Math.sin(now / 420)); f.visible = f.userData.k > .01;
    if (zf) { if (f.visible) { const b = BSM.shelfart.wideBox(ST.wideSel), g = (1 - f.userData.k) * .3; BSM.reader.fbx.x0 = b.x0 - g; BSM.reader.fbx.x1 = b.x1 + g; BSM.reader.fbx.y0 = b.y0 - g; BSM.reader.fbx.y1 = b.y1 + g; BSM.reader.fbx.z = b.z; BSM.shelfart.placeFrame(BSM.reader.fbx, null); } } else if (on) BSM.shelfart.placeFrame(BSM.shelfart.wideBox(ST.wideSel), f.userData.k < .05 ? null : 1 - Math.exp(-dt * 14)); }
  if (ST.rack && ST.rack.beams) ST.rack.beams.forEach(b => { b.material.opacity = (ST.light.beam || 0) * .7 * ST.room.bright * (1 - ST.dimK); });
  ST.rows.forEach((rw, i) => {

    const k0 = ST.intro.on ? (ST.intro.t - (.9 + i * .36)) / .7 : 9, draw = Math.max(0, Math.min(1, k0 / .8)), e = 1 - Math.pow(1 - draw, 3);
    const flick = ST.intro.on && draw > 0 && draw < 1 ? (Math.sin(ST.intro.t * 70 + i) > .6 ? .55 : 1) : 1;
    if (rw.strip) { rw.strip.scale.x = Math.max(.0001, rw.stripW * e); const so = Math.min(1, ST.light.strip) * (1 - ST.light.hue); rw.strip.material.opacity = so; rw.strip.visible = so > .01 && draw > 0; }
    if (rw.wash) rw.wash.material.opacity = .16 * ST.light.wash * (1 - ST.light.hue) * Math.max(0, Math.min(1, (k0 - .3) / .9)) * flick * ST.room.bright * (1 - .5 * ST.dimK);
    rw.fill = (ST.intro.on ? Math.max(0, Math.min(1, (k0 - .2) / 1)) : 1) * flick;
  });
  ST.rows.forEach(rw => { if (rw.bulb) rw.bulb.material.emissiveIntensity = LAMP() ? (rw.lamp.intensity / LAMP()) * 2.2 : 0; if (rw.beam) rw.beam.material.opacity = (ST.light.beam || 0) * rw.lampOn * ST.room.bright * (1 - ST.dimK) * 1; if (rw.plaque) rw.plaque.material.emissiveIntensity = .35 * rw.lampOn; });

  const dustOn = BSM.room.perf().dust, f60 = dt * 60; ST.dust.forEach(({ pts, seed, row }) => { pts.visible = dustOn; if (!dustOn) return; pts.material.opacity = .55 * row.lampOn * ST.room.dust; if (row.lampOn <= 0 || Math.abs(row.y - ST.camP.y) > 3.2) return; const a = pts.geometry.attributes.position; for (let i = 0; i < a.count; i++) { a.array[i * 3] += Math.sin(now / 1700 + seed[i]) * .0004 * f60; a.array[i * 3 + 1] += (Math.cos(now / 2300 + seed[i] * 1.3) * .0003 - .00006) * f60;  if (a.array[i * 3 + 1] < -H / 2) a.array[i * 3 + 1] = H * .7; } a.needsUpdate = true; });

  ST.rows.forEach(rw => rw.boxes.forEach(b => { if (b.userData.slide > 0 && (rw.lampOn >= 1 || !ST.intro.on)) b.userData.slide = Math.max(0, b.userData.slide - dt * .9); }));
  BSM.delivery.stepWrap(dt, now, r); BSM.delivery.evenFill();

  const sel = r.boxes[ST.colI] || null, rsel = sel ? null : BSM.shelfart.rackItem();

  ST.rows.forEach(rw => { const want = rw === r && !ST.wide ? (sel ? sel.userData.home.x : ST.colI >= rw.boxes.length && !rsel ? rw.consoleX + .4 : rw.lampX0) : rw.lampX0;
    const lx = rw.lamp.position.x; if (Math.abs(lx - want) > .002) { const nx = BSM.reader.sm(lx, want, 1 - Math.exp(-dt * 2.5)); rw.lamp.position.x = nx; rw.lamp.target.position.x = nx; ST.shadowDirty = true; } });

  if (ST.heldCase || ST.holding || ST.libHeld) { const kh = 1 - Math.exp(-dt * 6); ST.hold.rx = BSM.reader.sm(ST.hold.rx, ST.hold.trx, kh); ST.hold.ry = BSM.reader.sm(ST.hold.ry, ST.hold.try, kh); }
  if (ST.rack) for (let i = ST.rack.items.length - 1; i >= 0; i--) { const t = ST.rack.items[i]; if (t.temp && t !== ST.libHeld) BSM.tv.dropTemp(t); }
  if (ST.rack && ST.rack.items.length) { BSM.tv.rackCovers(); ST.rack.items.forEach(it => { const m = it.mesh, u = m.userData, on = it === rsel && !ST.intro.on && !ST.wide && !twHold, held = it === ST.libHeld;
    u.lift = BSM.reader.sm(u.lift || 0, held ? 1 : 0, 1 - Math.exp(-dt * 5)); if (Math.abs(u.lift - (held ? 1 : 0)) < 1e-3) u.lift = held ? 1 : 0;
    if (!held && u.hHeld && it.rig) { const rg = it.rig; rg.discT = 0; rg.openT = 0; BSM.reader.movieDiscHome(rg); }
    if (held || u.hHeld || u.hrx || u.hry) BSM.reader.ownTurn(u, held, dt);
    if (u.lift > 0) { const e = BSM.reader.ss(u.lift), eo = it.rig ? BSM.movies.stepMovieRig(it, dt) : 0, rx = u.hrx || 0, ry = u.hry || 0; m.position.set(u.home.x + BSM.movies.MOV_W * .5 * eo * e, u.home.y + .3 * e, u.home.z + (1.7 - .25 * eo) * e); m.rotation.set(-12 * DEG * (1 - e) + rx * DEG * e, ry * DEG * e, 0); u.p = held ? 1 : u.p; BSM.shelfart.moved(m); if (!held && it.rig && u.lift < .02 && !it.rig.openT) { it.rig.open = 0; BSM.movies.stepMovieRig(it, 0); } return; }
    if (!on && u.p === 0) return; u.p = BSM.reader.sm(u.p, on ? 1 : 0, 1 - Math.exp(-dt * 8)); if (Math.abs(u.p - (on ? 1 : 0)) < 1e-3) u.p = on ? 1 : 0; const e = BSM.reader.ss(u.p), pz = it.movie ? .14 : .32; m.position.set(u.home.x, u.home.y + (it.movie ? .025 : .05) * e, u.home.z + pz * e); m.rotation.x = -12 * DEG * (1 - e * (it.movie ? .6 : 1)); BSM.shelfart.moved(m); }); }
  BSM.tv.stepFan(dt);
  if (ST.libPending && !BSM.tv.libBusy()) BSM.tv.setLibrary(ST.libPending);

  if (ST.spot) {
    const want = ST.heldCase ? ST.heldCase : !ST.delivery && !ST.fan && !ST.intro.on && !ST.wide && !ST.holding && !twHold && (sel || rsel) ? (sel || rsel.mesh) : null;
    if (want !== ST.spotAt) { if (want && ST.spotAt) ST.spotK = Math.min(ST.spotK, .35); if (want && !ST.spotAt && ST.spotK < .05) ST.spot.target.position.set(want.position.x, r.y + want.position.y, want.position.z); ST.spotAt = want; }
    ST.spotK = BSM.reader.sm(ST.spotK, want ? 1 : 0, 1 - Math.exp(-dt * (want ? 3.2 : 6)));
    if (want) { const tx = want.position.x, ty = r.y + want.position.y, tz = want.position.z;
      const k = 1 - Math.exp(-dt * 9); ST.spot.target.position.x = BSM.reader.sm(ST.spot.target.position.x, tx, k); ST.spot.target.position.y = BSM.reader.sm(ST.spot.target.position.y, ty, k); ST.spot.target.position.z = BSM.reader.sm(ST.spot.target.position.z, tz, k);
      ST.spot.position.set(ST.spot.target.position.x + .1, ST.spot.target.position.y + .95, ST.spot.target.position.z + 2.1); }
    const strike = ST.spotK < 1 ? 1 + .25 * Math.sin(Math.PI * Math.min(1, ST.spotK)) : 1;
    ST.spot.intensity = ST.light.spotI * .6 * (ST.room ? ST.room.spot : 1) * ST.spotK * strike * r.lampOn;
    if (!ST.intro.on) ST.rows.forEach(rw => { if (rw.lampOn >= 1) rw.lamp.intensity = (rw === r ? LAMP() * (1 - .45 * ST.spotK) : LAMP()) * (1 - .55 * ST.dimK); });
  }
  const key = ST.rowI + ':' + ST.colI; if (key !== ST.selKey && !twQuiet && !racing) { ST.selKey = key; BSM.room.facc.trim++; BSM.shelfart.trimFronts(r); }
  const want = [];
  ST.rows.forEach((rw) => rw.boxes.forEach((b, i) => {
    const u = b.userData, on = rw === r && b === sel && !ST.holding && !ST.intro.on && !ST.wide;
    if (u.mail) return;
    if (!on && u.p === 0 && u.slide === 0 && !u.isNew && !(u.lift > .001) && (rw !== r || Math.abs(i - ST.colI) > 4 || u.frontLoaded)) return;

    const scrolling = now - ST.lastNav < 260, blocked = on && rw.boxes.some(o => o !== b && o.userData.p > .5);

    const rowSettling = now - ST.rowNavAt < 300;
    const goal = !on ? 0 : rowSettling || twHold ? 0 : (scrolling || blocked) ? .16 : 1;
    const was = u.p; u.p = BSM.reader.sm(u.p, goal, 1 - Math.exp(-dt * (goal > u.p ? (now - ST.rowNavAt < 1100 ? 6 : 7) : now - ST.rowNavAt < 800 ? 9 : 12))); if (u.p < .002 && !on) u.p = 0; if (Math.abs(u.p - goal) < 1e-3) u.p = goal;
    if (on && goal === 1 && was < .5 && u.p >= .5 && now - ST.twSndAt > 1500) snd('slide');
    if (!on && was >= .5 && u.p < .5) snd('slideBack');
    const slideZ = u.slide > 0 ? (1 - Math.pow(1 - u.slide, 2)) * 1.1 : 0;
    const out = BSM.reader.ss(Math.min(1, u.p / .62)), face = BSM.reader.ss((u.p - .55) / .45);
    const lift = b === ST.heldCase ? 1 : 0; u.lift = BSM.reader.sm(u.lift || 0, lift, 1 - Math.exp(-dt * 6)); if (Math.abs(u.lift - lift) < 1e-4) u.lift = lift;
    if (b === ST.heldCase || u.hHeld || u.hrx || u.hry) BSM.reader.ownTurn(u, b === ST.heldCase, dt);
    b.position.z = u.home.z + out * (rw.w * .62 + rw.d) + slideZ + u.lift * .9; b.position.y = u.home.y + out * .06 + u.lift * .16;
    b.rotation.set(u.lift * (u.hrx || 0) * DEG, -90 * DEG * face + u.lift * (u.hry || 0) * DEG, 0);

    if (b === ST.heldCase && u.sleeve && u.pull > 0) { const p = u.pull, t = now / 1000; b.rotation.z += Math.sin(t * 38) * .045 * p + Math.sin(t * 61) * .02 * p; b.rotation.x += Math.sin(t * 47 + 1) * .03 * p; b.rotation.y += Math.sin(t * 53) * .03 * p; b.position.y += Math.abs(Math.sin(t * 29)) * .012 * p; }
    const near = rw === r && Math.abs(i - ST.colI) <= 4;
    if ((on || near) && !u.frontLoaded) want.push(b);
    if (u.isNew) { const pulse = .5 + .5 * Math.sin(now / 320 + i); u.front.emissive = u.front.emissive || new THREE.Color(); u.front.emissive.setRGB(1 * pulse, .8 * pulse, .3 * pulse); u.front.emissiveIntensity = .22; }
  }));
  if (want.length && !twQuiet && !racing) want.sort((a, b) => Math.abs(a.userData.i - ST.colI) - Math.abs(b.userData.i - ST.colI)).slice(0, 2).forEach(BSM.shelfart.loadFront);

  if (ST.peek) {
    if (ST.peek.box !== ST.heldCase && (ST.peek.t = 0, ST.peek.discT = 0, true) && ST.peek.k === 0) BSM.reader.endPeek();
    else {
      if (ST.peek.box.material !== BSM.reader.HIDE) { ST.peek.box.userData.realMat = ST.peek.box.material; ST.peek.keep = ST.peek.box.material; ST.peek.box.material = BSM.reader.HIDE; }
      const want = ST.peek.box === ST.heldCase && BSM.reader.heldReady() ? ST.peek.t : 0; if (!want) ST.peek.discT = 0;  const tgt = want || ST.peek.disc > .02 ? 1 : 0; ST.peek.k = BSM.reader.sm(ST.peek.k, tgt, 1 - Math.exp(-dt * (tgt ? 4.2 : 6))); if (Math.abs(ST.peek.k - tgt) < 1e-3) ST.peek.k = tgt;
      const an = ST.peek.anim(BSM.reader.ss(ST.peek.k)); ST.peek.movers.forEach(BSM.shelfart.moved);
      const dT = ST.peek.discT && ST.peek.k > .95 ? 1 : 0; ST.peek.disc = BSM.reader.sm(ST.peek.disc, dT, 1 - Math.exp(-dt * (dT ? 3.6 : 9))); if (Math.abs(ST.peek.disc - dT) < 1e-3) ST.peek.disc = dT;
      const e = BSM.reader.ss(ST.peek.disc); ST.peek.media.position.set(ST.peek.faceX + e * .3, ((ST.peek.my || 0) + an.my + an.cy) * (1 - e), -((ST.peek.mx || 0) + an.mx + an.cx) * (1 - e)); ST.peek.media.scale.setScalar(1 + .55 * e);

      if (ST.peek.L) { ST.peek.L.position.set(-e * .5, -e * .25 + an.cy, -e * ST.peek.w * 2.4 - an.cx); ST.peek.L.visible = e < .985; BSM.shelfart.moved(ST.peek.L); }
      const idle = performance.now() - ST.lastInput > 1500; ST.peek.spinV = BSM.reader.sm(ST.peek.spinV || 0, ST.peek.disc > .95 && idle ? .35 : 0, 1 - Math.exp(-dt * 2));
      if (ST.peek.discT) ST.peek.spinner.rotation.x += dt * ST.peek.spinV; else { ST.peek.spinV = 0; ST.peek.spinner.rotation.x = Math.abs(ST.peek.spinner.rotation.x) < 1e-3 ? 0 : BSM.reader.sm(ST.peek.spinner.rotation.x, 0, 1 - Math.exp(-dt * 7)); }
      { const kd = 1 - Math.exp(-dt * (ST.peek.discT ? 7 : 14)), tY = ST.peek.discT ? ST.peek.dry || 0 : 0, tX = ST.peek.discT ? ST.peek.drx || 0 : 0; ST.peek.cry = BSM.reader.sm(ST.peek.cry || 0, tY, kd); ST.peek.crx = BSM.reader.sm(ST.peek.crx || 0, tX, kd); if (Math.abs(ST.peek.cry - tY) < .01) ST.peek.cry = tY; if (Math.abs(ST.peek.crx - tX) < .01) ST.peek.crx = tX; const f = ST.peek.discT ? 1 : e;  ST.peek.media.rotation.set(ST.peek.crx * f * DEG, ST.peek.cry * f * DEG, 0); }
      BSM.shelfart.moved(ST.peek.media); BSM.shelfart.moved(ST.peek.spinner);
      if (!ST.peek.t && ST.peek.k === 0 && ST.peek.box !== ST.heldCase) BSM.reader.endPeek();
    }
  }
  BSM.reader.frameReader(dt);

  if (ST.card) {
    if (sel && !ST.holding && !ST.heldCase && !ST.intro.on && !ST.wide) {

      const u = sel.userData, fm = ST.card.userData.face.material; if (ST.card.userData.for !== sel && u.p > .5 && !twQuiet) { ST.card.userData.for = sel; BSM.room.facc.card++; const nt = BSM.room.cardTex(u.g, r, fm.map); if (fm.map !== nt) { if (fm.map) fm.map.dispose(); fm.map = nt; fm.needsUpdate = true; } }
      const mine = ST.card.userData.for === sel; ST.card.userData.fade = BSM.reader.sm(ST.card.userData.fade, mine ? BSM.reader.ss((u.p - .7) / .3) : 0, 1 - Math.exp(-dt * (mine ? 10 : 25))); ST.card.visible = ST.card.userData.fade > .01; fm.opacity = ST.card.userData.board.material.opacity = ST.card.userData.fade; ST.card.scale.setScalar(BSM.room.CARD_S);

      const right = sel.position.x + r.w / 2 + .52 * BSM.room.CARD_S, left = sel.position.x - r.w / 2 - .52 * BSM.room.CARD_S;
      if (right + .47 * BSM.room.CARD_S < r.consoleX - r.consoleW / 2 - .2) { ST.card.position.set(right, r.y - H / 2 + .25 * BSM.room.CARD_S + .01, Math.max(sel.position.z, (DEPTH + .1) / 2 - .02)); ST.card.rotation.set(-4 * DEG, 0, 0); }
      else if (left - .47 * BSM.room.CARD_S > -.25) { ST.card.position.set(left, r.y - H / 2 + .25 * BSM.room.CARD_S + .01, Math.max(sel.position.z, (DEPTH + .1) / 2 - .02)); ST.card.rotation.set(-4 * DEG, 0, 0); }
      else { ST.card.position.set(right, r.y - H / 2 + .25 * BSM.room.CARD_S + .01, (DEPTH + .1) / 2 + .2); ST.card.rotation.set(-4 * DEG, 0, 0); }
    } else { ST.card.userData.fade = BSM.reader.sm(ST.card.userData.fade, 0, 1 - Math.exp(-dt * 10)); ST.card.userData.face.material.opacity = ST.card.userData.board.material.opacity = ST.card.userData.fade; if (ST.card.userData.fade < .02) ST.card.visible = false; }
  }

  ST.rows.forEach(rw => { const cg = rw.consoleG; if (!cg) return; const held = ST.holding === rw;
    const lift = held ? .45 : 0; cg.position.y = BSM.reader.sm(cg.position.y, -H / 2 + .001 + lift, 1 - Math.exp(-dt * 6)); cg.position.z = BSM.reader.sm(cg.position.z, held ? .9 : 0, 1 - Math.exp(-dt * 6));
    if (held) { cg.rotation.set(ST.hold.rx * DEG, ST.hold.ry * DEG, 0); cg.userData.hHeld = true; } else if (cg.userData.hHeld) { cg.userData.hHeld = false; cg.rotation.y = Math.atan2(Math.sin(cg.rotation.y), Math.cos(cg.rotation.y)); }
    if (!held && (cg.rotation.x || cg.rotation.y)) { cg.rotation.x = BSM.reader.sm(cg.rotation.x, 0, 1 - Math.exp(-dt * 6)); cg.rotation.y = BSM.reader.sm(cg.rotation.y, 0, 1 - Math.exp(-dt * 6)); if (Math.abs(cg.rotation.x) + Math.abs(cg.rotation.y) < .002) cg.rotation.set(0, 0, 0); } BSM.shelfart.moved(cg); });

  const idle = !ST.intro.on && now - ST.lastInput > 3000 && !BSM.reader.reducedMo(), drift = idle ? Math.min(1, (now - ST.lastInput - 3000) / 2500) : 0;

  const rowAge = (now - ST.rowNavAt) / 1000, rowEase = rowAge < .9 ? Math.min(1, .5 + rowAge / .22 * .5) * .86 : 1;
  const k = 1 - Math.exp(-dt * (ST.intro.on ? (ST.intro.t < ST.intro.len - 1.3 ? 1.1 : 3.2) : 3.2 * rowEase));
  const px = ST.camP.x, py = ST.camP.y, pz = ST.camP.z;
  if (ST.snapCam) { ST.snapCam = false; BSM.reader.tw.on = false; ST.camP.x = camTarget.x; ST.camP.y = camTarget.y; ST.camP.z = camTarget.z; }
  if (BSM.reader.tw.on) BSM.reader.twStep(dt, camTarget); else { ST.camP.x = BSM.reader.sm(ST.camP.x, camTarget.x, k); ST.camP.y = BSM.reader.sm(ST.camP.y, camTarget.y, k); ST.camP.z = BSM.reader.sm(ST.camP.z, camTarget.z, k); }
  BSM.reader.camV.x = (ST.camP.x - px) / dt; BSM.reader.camV.y = (ST.camP.y - py) / dt; BSM.reader.camV.z = (ST.camP.z - pz) / dt;

  ST.driftK = drift >= ST.driftK ? drift : BSM.reader.sm(ST.driftK, drift, 1 - Math.exp(-dt * 4));
  const dx = ST.driftK * Math.sin(now / 4200) * .18, dy = ST.driftK * Math.sin(now / 5600) * .06, dz = ST.driftK * Math.sin(now / 7000) * .25;

  ST.holdLook = BSM.reader.sm(ST.holdLook, ST.heldCase ? 1 : 0, 1 - Math.exp(-dt * 4));
  ST.camera.position.set(ST.camP.x + dx * (1 - ST.holdLook), ST.camP.y + .2 * (1 - ST.holdLook) + dy * (1 - ST.holdLook), ST.camP.z + dz * (1 - ST.holdLook));
  ST.camera.lookAt(ST.camP.x + dx * .4 * (1 - ST.holdLook), (ST.camP.y - .05) * (1 - ST.holdLook) + ST.camP.y * ST.holdLook, ST.holdLook > 0.001 ? ST.camP.z - 4 * ST.holdLook - (1 - ST.holdLook) * ST.camP.z : 0);
  if (ST.delivery) BSM.delivery.stepDelivery(dt, now);
  if (ST.tv) BSM.tv.stepTV(dt, now);

  if (r) for (const b of r.boxes) { const sk = b.position.x + b.position.y * 7 + b.position.z * 13 + b.rotation.x * 17 + b.rotation.y * 19 + b.rotation.z * 23; if (Math.abs(sk - (b.userData._sk || 0)) > 1e-4) { b.userData._sk = sk; ST.shadowDirty = true; } }

  if (ST.shadowDirty && (BSM.room.fst.row || (!twQuiet && (!(settling || racing) || ++ST.shadowSkip % 3 === 0)))) { ST.renderer.shadowMap.needsUpdate = true; ST.shadowDirty = false; BSM.room.fst.sh = 1; }

  if (ST.fillL) { ST.fillL.intensity = (ST.light.fill || .25) * (.7 + .3 * ST.room.bright); ST.fillL.position.copy(ST.camera.position); const f = sv('fillDir'); ST.camera.getWorldDirection(f); ST.fillL.target.position.copy(ST.camera.position).addScaledVector(f, 4); }
  drawFrame(); const fms = performance.now() - fT0; BSM.room.fst.jsMs = Math.round(fms); BSM.reader.maybeSleep(now);
  BSM.room.facc.n++; BSM.room.facc.js += fms; if (fms > BSM.room.facc.jsMax) { BSM.room.facc.jsMax = fms; BSM.room.facc.worst = Object.assign({ sinceStep: Math.round(now - ST.lastNav), racing, twQuiet }, BSM.room.fst); } BSM.room.facc.up += BSM.room.fst.up; BSM.room.facc.fr += BSM.room.fst.fr; if (racing) { BSM.room.facc.rn++; BSM.room.facc.rFr += BSM.room.fst.fr; if (BSM.room.fst.up > BSM.room.facc.rUpMax) BSM.room.facc.rUpMax = BSM.room.fst.up; } BSM.room.facc.sp += BSM.room.fst.sp; BSM.room.facc.sh += BSM.room.fst.sh; BSM.room.facc.row += BSM.room.fst.row;
}
ST.hitchAt=0;
ST.hitchN=0;
ST.shadowSkip=0;;
ST.navRun=0;;
ST.raceOk=null;;
ST.lampPool=null;
ST.poolOk=null;;
const POOL_LIFT = 1.15;
function lampPooled() { if (ST.poolOk === null) ST.poolOk = !!(window.bsPlatform && window.bsPlatform.os === 'android'); return ST.poolOk; }
function poolLamps() {
  if (!ST.lampPool || ST.lampPool[0].parent !== ST.wall) { const THREE = T(); ST.lampPool = [0, 1, 2].map(() => { const l = new THREE.SpotLight(0xffe0b0, 0, 7.5, 58 * DEG, .75, 1.1); l.castShadow = false; ST.wall.add(l, l.target); return l; }); }
  const mid = Math.max(1, Math.min(ST.rows.length - 2, ST.rowI));
  ST.lampPool.forEach((l, k) => { const rw = ST.rows[mid - 1 + k]; if (!rw || !rw.lamp || !rw.group) { l.intensity = 0; return; } const s = rw.lamp, y = rw.group.position.y;
    l.position.set(s.position.x, s.position.y + y, s.position.z); l.target.position.set(s.target.position.x, s.target.position.y + y, s.target.position.z);
    l.intensity = s.visible === false ? 0 : s.intensity * POOL_LIFT; l.color.copy(s.color); l.angle = s.angle; l.penumbra = s.penumbra; l.distance = s.distance; l.decay = s.decay; });
}
function drawFrame() { if (window.__musNoDraw) return; if (lampPooled() && ST.wall) poolLamps(); ST.renderer.render(ST.scene, ST.camera); }
const MOV_GROUPS = [[0, 1, 2, 3], [4], [5]], MOV_FRONT = 1;
BSM.loop={MOV_FRONT,MOV_GROUPS,POOL_LIFT,drawFrame,frame,lampPooled,poolLamps};
})();
