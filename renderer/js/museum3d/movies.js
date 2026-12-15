(function(){
"use strict";
const BSM=window.BSM,ST=BSM.S;
const {DEG,DEPTH,H,T}=BSM.core;
function placeholderTex(d) {
  const guide = d.kind === 'guide', movie = d.kind === 'movie';
  return BSM.room.canvasTex(384, 512, (x, w, h) => {
    const g = x.createLinearGradient(0, 0, 0, h); g.addColorStop(0, movie ? '#16233c' : guide ? '#1d3354' : '#5a1620'); g.addColorStop(1, movie ? '#070b14' : guide ? '#0c1626' : '#22080c'); x.fillStyle = g; x.fillRect(0, 0, w, h);
    x.fillStyle = 'rgba(255,255,255,.12)'; x.fillRect(0, 0, w, 64); x.fillStyle = '#fff'; x.font = '700 26px Lexend, sans-serif'; x.textBaseline = 'middle'; x.fillText(movie ? (d.type === 'series' ? 'TV SHOW' : 'MOVIE') : guide ? 'GUIDE' : 'MAGAZINE', 22, movie ? 100 : 33);
    if (movie) x.translate(0, 70);
    x.font = '700 34px Lexend, sans-serif'; const words = d.title.split(' '); let line = '', y = 130; const lines = [];
    words.forEach(wd => { const t = line ? line + ' ' + wd : wd; if (x.measureText(t).width > w - 44 && line) { lines.push(line); line = wd; } else line = t; }); if (line) lines.push(line);
    lines.slice(0, 7).forEach(l => { x.fillText(l, 22, y); y += 46; });
    if (d.series) { x.font = '500 22px Lexend, sans-serif'; x.fillStyle = 'rgba(255,255,255,.7)'; x.fillText(d.series.slice(0, 30), 22, h - 40); }
  });
}
function disposeRack() {
  ST.libHeld = null; if (!ST.rack) return; ST.rack.items.forEach(it => { if (it.rig) disposeRig(it); });
  BSM.tv.closeFan(true); if (ST.shim && ST.rack.items.some(it => it.mesh === ST.shim.box)) BSM.delivery.endShim(); if (ST.sparks && ST.rack.items.some(it => it.mesh === ST.sparks.parent)) { try { ST.sparks.parent.remove(ST.sparks); ST.sparks.geometry.dispose(); } catch {} ST.sparks = null; }
  ST.rack.items.forEach(it => { const m = it.mesh; if (m.parent) m.parent.remove(m); m.geometry.dispose();
    [...m.children].forEach(ch => ch.traverse(n => { if (n.geometry) n.geometry.dispose(); if (n.material && !n.userData.keepMat) [].concat(n.material).forEach(mt => { if (mt.map) mt.map.dispose(); mt.dispose(); }); })); [].concat(m.material).forEach((mt, i) => { if (i === 4) { BSM.room.freeMap(mt.map); if (it.ph && it.ph !== mt.map) BSM.room.freeMap(it.ph); } if (i === 5 && it.backTex) { BSM.room.freeMap(it.backTex); it.backTex = null; } mt.dispose(); }); });
  const shared = new Set([ST.roomObj && ST.roomObj.woodMat && ST.roomObj.woodMat.map, BSM.room.beamTex(), ...ST.roomTex.values()]);
  ST.rack.group.traverse(n => { if (n.geometry) n.geometry.dispose(); if (n.material) [].concat(n.material).forEach(mt => { if (mt !== (ST.roomObj && ST.roomObj.woodMat)) { if (mt.map && !mt.map.userData.url && !shared.has(mt.map)) mt.map.dispose(); mt.dispose(); } }); });
  if (ST.rack.group.parent) ST.rack.group.parent.remove(ST.rack.group);
  ST.rack = null; if (ST.roomObj) ST.roomObj.rackEnd = 0;
}
const MAG_BRANDS = [
  [/nintendo power/i, 'Nintendo Power'], [/game ?informer/i, 'Game Informer'], [/electronic gaming monthly|\begm\b/i, 'EGM'], [/\bgame ?pro\b/i, 'GamePro'], [/\bgame ?fan\b/i, 'GameFan'],
  [/pc gamer/i, 'PC Gamer'], [/computer gaming world|\bcgw\b/i, 'Computer Gaming World'], [/next generation/i, 'Next Generation'], [/retro ?gamer/i, 'Retro Gamer'], [/\bign\b/i, 'IGN'],
  [/\bxbox\b/i, 'Xbox'], [/playstation|\bps[1-5]\b|\bopm\b/i, 'PlayStation'], [/\bnintendo\b|\bn64\b|gamecube|\bngc\b|\bwii\b|\bswitch\b/i, 'Nintendo'], [/\bsega\b|dreamcast|\bsaturn\b|mega ?drive|genesis/i, 'Sega']];
const GUIDE_BRANDS = [[/nintendo power/i, 'Nintendo Power'], [/\bprima\b/i, 'Prima'], [/\bbrady/i, 'BradyGames'], [/piggyback/i, 'Piggyback'], [/versus books/i, 'Versus Books'], [/future ?press/i, 'Future Press'], [/doublejump/i, 'DoubleJump']];
const groupOf = d => { const t = (d.series || '') + ' ' + (d.title || ''); for (const [re, name] of d.kind === 'guide' ? GUIDE_BRANDS : MAG_BRANDS) if (re.test(t)) return name; return d.series || ''; };
const yearOf = d => { const m = /\b(19[5-9]\d|20[0-4]\d)\b/.exec(d.title || ''); return m ? +m[1] : 0; };
const yearSpan = ys => { const v = ys.filter(Boolean); if (!v.length) return ''; const a = Math.min(...v), b = Math.max(...v); return a === b ? String(a) : a + '–' + b; };
function buildBox(it, th, guide) {
  const THREE = T(), m = it.mesh, n = it.box.issues.length, D = Math.min(.3, .03 + n * (guide ? .016 : .006));
  let hsh = 0; for (const ch of it.box.series) hsh = (hsh * 31 + ch.charCodeAt(0)) >>> 0;
  const col = new THREE.Color().setHSL(guide ? .6 : (hsh % 360) / 360, guide ? .45 : .42, guide ? .2 : .24);
  const boxM = new THREE.MeshStandardMaterial({ color: col, roughness: .62, metalness: .05 });
  const paper = new THREE.Mesh(new THREE.BoxGeometry(BSM.shelfart.RACK_W * .97, BSM.shelfart.RACK_H * .97, D), new THREE.MeshStandardMaterial({ color: 0xe9e2d2, roughness: .95 }));
  paper.position.set(0, -BSM.shelfart.RACK_H * .015, -th / 2 - D / 2 - .002); m.add(paper);
  const W = BSM.shelfart.RACK_W * 1.07, d0 = th + D + .02, zc = th / 2 - d0 / 2 + .006, hB = BSM.shelfart.RACK_H * .9, hF = BSM.shelfart.RACK_H * .4, bot = -BSM.shelfart.RACK_H / 2 - .008, t = .014;
  const add = (w, h, dd, x, y, z, mat) => { const p = new THREE.Mesh(new THREE.BoxGeometry(w, h, dd), mat || boxM); p.position.set(x, y, z); p.castShadow = true; m.add(p); return p; };
  add(W, t, d0, 0, bot - t / 2, zc);
  add(W, hB, t, 0, bot + hB / 2, zc - d0 / 2 - t / 2);
  [-1, 1].forEach(sg => { const side = add(t, hB, d0, sg * (W / 2 - t / 2), bot + hB / 2, zc);
    const pos = side.geometry.attributes.position; for (let i = 0; i < pos.count; i++) if (pos.getY(i) > 0 && pos.getZ(i) > 0) pos.setY(i, -hB / 2 + hF); pos.needsUpdate = true; side.geometry.computeVertexNormals(); });

  const years = yearSpan(it.box.years);
  const lt = BSM.room.canvasTex(512, Math.round(512 * hF / W), (c, w, h) => { const g = c.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#' + col.clone().multiplyScalar(1.35).getHexString()); g.addColorStop(1, '#' + col.getHexString()); c.fillStyle = g; c.fillRect(0, 0, w, h);
    c.fillStyle = '#efe6d2'; c.fillRect(26, h * .2, w - 52, h * .58); c.strokeStyle = '#b8924f'; c.lineWidth = 4; c.strokeRect(26, h * .2, w - 52, h * .58);
    c.fillStyle = '#2a1c08'; c.textAlign = 'center'; c.textBaseline = 'middle'; let fs = 52; c.font = `700 ${fs}px Lexend, sans-serif`; while (c.measureText(it.box.series).width > w - 80 && fs > 22) { fs -= 2; c.font = `700 ${fs}px Lexend, sans-serif`; }
    c.fillText(it.box.series, w / 2, h * .4); c.font = '500 30px Lexend, sans-serif'; c.fillStyle = '#5a4526'; c.fillText(`${n} ${guide ? 'guides' : 'issues'}${years ? ' · ' + years : ''}`, w / 2, h * .62); });
  const fm = new THREE.MeshStandardMaterial({ map: lt, roughness: .5, emissive: 0xffffff, emissiveMap: lt, emissiveIntensity: .22 });
  add(W, hF, t, 0, bot + hF / 2, zc + d0 / 2 + t / 2, [boxM, boxM, boxM, boxM, fm, boxM]);
  it.labelM = fm;
}
const MOV_H = BSM.shelfart.RACK_H * .98, MOV_W = MOV_H * .789, MOV_GAP = .07;
ST.bdBandT=null;;
function bdBand() { if (ST.bdBandT && ST.bdBandT.image && ST.bdBandT.image.width) return ST.bdBandT; ST.bdBandT = BSM.room.canvasTex(512, 64, (c, w, h) => { const gr = c.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#2f7fe0'); gr.addColorStop(1, '#1a4fa8'); c.fillStyle = gr; c.fillRect(0, 0, w, h); c.fillStyle = '#fff'; c.font = '800 40px Lexend, sans-serif'; c.textBaseline = 'middle'; c.fillText('BLU-RAY', 18, h / 2 + 2); c.font = '600 18px Lexend, sans-serif'; c.textAlign = 'right'; c.globalAlpha = .8; c.fillText('STREMIO', w - 16, h / 2 + 2); }); return ST.bdBandT; }
function buildMovies(movies, g, units, byRow, all, top, plankT, lipM) {
  const printUnits = units.slice(); units.forEach(u => { u.band = 0; u.top = top; });
  const THREE = T(), typeOf = d => d.type === 'series' ? 1 : 0, nat = (a, b) => String(a).localeCompare(String(b), undefined, { numeric: true, sensitivity: 'base' });

  const cols = printUnits.slice(0, 2).map((u, c) => { const per = Math.max(1, Math.floor((u.width - MOV_GAP) / (MOV_W + MOV_GAP))), cap = per * (ST.rows.length - top);
    return { u, per, label: c ? 'TV SHOWS' : 'MOVIES', list: movies.filter(d => typeOf(d) === c).slice(0, cap).sort((x, y) => nat(x.title, y.title)) }; });
  const edgeM = new THREE.MeshStandardMaterial({ color: 0x1f5fc4, roughness: .32, metalness: .05 }), backM0 = new THREE.MeshStandardMaterial({ color: 0x14306a, roughness: .5 });
  const geo = BSM.api.caseGroups(new THREE.BoxGeometry(MOV_W, MOV_H, .032), BSM.loop.MOV_GROUPS), bandG = new THREE.PlaneGeometry(MOV_W, MOV_W * 64 / 512 * 1.15), bandM = new THREE.MeshStandardMaterial({ map: bdBand(), roughness: .35, emissive: 0xffffff, emissiveMap: bdBand(), emissiveIntensity: .22, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
  const r0 = ST.rows[top];
  cols.forEach(({ u, label, list }, c) => {

    const plT = BSM.room.canvasTex(1040, 160, (q, w, h) => { const gr = q.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#e2c486'); gr.addColorStop(.5, '#b8924f'); gr.addColorStop(1, '#8a6a34'); q.fillStyle = gr; q.fillRect(0, 0, w, h); q.strokeStyle = 'rgba(60,40,10,.6)'; q.lineWidth = 6; q.strokeRect(10, 10, w - 20, h - 20); q.fillStyle = '#2a1c08'; q.font = '800 84px Lexend, sans-serif'; q.textAlign = 'center'; q.textBaseline = 'middle'; q.fillText(label, w / 2, h / 2 + 4); });
    const plW = Math.min(u.width * .6, 1.5), plate = new THREE.Mesh(new THREE.PlaneGeometry(plW, plW / 6.5), new THREE.MeshStandardMaterial({ map: plT, metalness: .6, roughness: .32, emissive: 0xffffff, emissiveMap: plT, emissiveIntensity: .18 })); plate.position.set(u.cx, r0.y - H / 2 + MOV_H + .2, -DEPTH / 2 + .03); g.add(plate);
    units.push({ label: c ? 'TV shows' : 'Movies', movie: true, band: 1, top, x0: u.x0, x1: u.x1, n: list.length, shows: c ? list.length : 0 });
    let n = 0;
    for (let ri = top; ri < ST.rows.length && n < list.length; ri++) {
      const row = ST.rows[ri];
      for (let k = 0; k < cols[c].per && n < list.length; k++, n++) {
        const d = list[n], ph = placeholderTex(d), ix = u.x0 + MOV_GAP + MOV_W / 2 + k * (MOV_W + MOV_GAP);
        const front = new THREE.MeshStandardMaterial({ map: ph, roughness: .38, emissive: 0xffffff, emissiveMap: ph, emissiveIntensity: .3 }), backM = backM0.clone();
        const m = new THREE.Mesh(geo, [edgeM, front, backM]); m.castShadow = true;
        m.position.set(ix, -H / 2 + MOV_H / 2 + .01, -DEPTH / 2 + .2); m.rotation.x = -12 * DEG; m.userData = { lib: true, home: m.position.clone(), p: 0, lift: 0 };
        const band = new THREE.Mesh(bandG, bandM); band.position.set(0, MOV_H / 2 - MOV_W * 64 / 512 * 1.15 / 2, .0185); m.add(band);
        row.group.add(m); const it = { d, mesh: m, ri, k: byRow[ri].length, front, backM, ph, coverOn: false, box: null, bag: null, movie: true }; all.push(it); byRow[ri].push(it);
      }
    }
  });
  ST.rows.forEach((r, ri) => byRow[ri].sort((x, y) => x.mesh.position.x - y.mesh.position.x).forEach((it, k) => { it.k = k; }));
}
ST.trayT=null;;
function trayTex() { if (ST.trayT && ST.trayT.image && ST.trayT.image.width) return ST.trayT; ST.trayT = BSM.room.canvasTex(400, 512, (c, w, h) => { const g0 = c.createLinearGradient(0, 0, w, h); g0.addColorStop(0, '#2a6fd0'); g0.addColorStop(1, '#174a96'); c.fillStyle = g0; c.fillRect(0, 0, w, h);
    c.fillStyle = 'rgba(255,255,255,.08)'; for (let y = 0; y < h; y += 6) c.fillRect(0, y, w, 1);
    const cx = w / 2, cy = h * .5, R = w * .43; c.fillStyle = 'rgba(0,0,0,.18)'; c.beginPath(); c.arc(cx, cy, R * 1.02, 0, Math.PI * 2); c.fill();
    c.strokeStyle = 'rgba(255,255,255,.25)'; c.lineWidth = 3; c.beginPath(); c.arc(cx, cy, R * 1.02, 0, Math.PI * 2); c.stroke();
    c.fillStyle = 'rgba(255,255,255,.35)'; c.font = '800 22px Lexend, sans-serif'; c.textAlign = 'center'; c.fillText('BLU-RAY DISC', cx, h - 28); }); ST.trayT.userData.shared = true; return ST.trayT; }
ST.discBackT=null;;
function discBackTex() { if (ST.discBackT && ST.discBackT.image && ST.discBackT.image.width) return ST.discBackT; ST.discBackT = BSM.room.canvasTex(512, 512, (c, w, h) => { const r = w / 2; c.clearRect(0, 0, w, h);
    const sv = c.createRadialGradient(r, r, r * .2, r, r, r); sv.addColorStop(0, '#c9d0dc'); sv.addColorStop(.5, '#e9edf3'); sv.addColorStop(1, '#aeb6c4'); c.fillStyle = sv; c.beginPath(); c.arc(r, r, r, 0, Math.PI * 2); c.fill();
    const rb = c.createConicGradient(0, r, r); ['rgba(255,80,160,.35)', 'rgba(255,220,80,.3)', 'rgba(80,255,200,.3)', 'rgba(80,140,255,.35)', 'rgba(220,90,255,.3)', 'rgba(255,80,160,.35)'].forEach((col, i, a) => rb.addColorStop(i / (a.length - 1), col));
    c.fillStyle = rb; c.beginPath(); c.arc(r, r, r * .97, 0, Math.PI * 2); c.arc(r, r, r * .36, 0, Math.PI * 2, true); c.fill();
    c.strokeStyle = 'rgba(120,130,150,.5)'; c.lineWidth = 4; c.beginPath(); c.arc(r, r, r * .36, 0, Math.PI * 2); c.stroke();
    c.fillStyle = 'rgba(210,216,226,1)'; c.beginPath(); c.arc(r, r, r * .3, 0, Math.PI * 2); c.fill();
    c.globalCompositeOperation = 'destination-out'; c.beginPath(); c.arc(r, r, r * .11, 0, Math.PI * 2); c.fill(); c.globalCompositeOperation = 'source-over'; }); ST.discBackT.userData.shared = true; return ST.discBackT; }
function movieRig(it) {
  if (it.rig) return it.rig; const THREE = T(), m = it.mesh, W = MOV_W, Hh = MOV_H, D = .032, R = W * .43, own = [];
  const mk = (geo, mat) => { const x = new THREE.Mesh(geo, mat); own.push(geo); return x; };
  const edgeM = [].concat(m.material)[0], insideM = new THREE.MeshStandardMaterial({ color: 0x1d4f9e, roughness: .5 }), trayM = new THREE.MeshStandardMaterial({ map: trayTex(), roughness: .45, color: 0xffffff });
  const hinge = new THREE.Group(); hinge.position.set(-W / 2, 0, D / 2); m.add(hinge);
  const cover = mk(new THREE.BoxGeometry(W, Hh, .003), [edgeM, edgeM, edgeM, edgeM, it.front, insideM]); cover.position.set(W / 2, 0, .0015); cover.userData.keepMat = true; hinge.add(cover);
  const band = m.children.find(ch => ch.geometry && ch.geometry.type === 'PlaneGeometry'); let band2 = null; if (band) { band2 = new THREE.Mesh(band.geometry, band.material); band2.userData.keepMat = true; band2.position.set(0, band.position.y, .0035); cover.add(band2); }
  const discG = new THREE.Group(); discG.position.set(0, 0, D / 2 + .0015); m.add(discG);
  const discBody = mk(new THREE.CylinderGeometry(R, R, .0012, 64), new THREE.MeshStandardMaterial({ color: 0xd8dde6, metalness: .35, roughness: .3 })); discBody.rotation.x = Math.PI / 2; discBody.userData.keepMat = true; discG.add(discBody);
  const printM = new THREE.MeshStandardMaterial({ color: 0x2a5fb8, roughness: .45, transparent: true, alphaTest: .4 }), print = mk(new THREE.CircleGeometry(R * .995, 64), printM); print.position.z = .0007; print.userData.keepMat = true; discG.add(print);
  const dataM = new THREE.MeshStandardMaterial({ map: discBackTex(), roughness: .12, metalness: .55, transparent: true, alphaTest: .4, emissive: 0xffffff, emissiveMap: discBackTex(), emissiveIntensity: .12 }), dataSide = mk(new THREE.CircleGeometry(R * .995, 64), dataM); dataSide.rotation.y = Math.PI; dataSide.position.z = -.0007; dataSide.userData.keepMat = true; discG.add(dataSide);
  const hub = mk(new THREE.CylinderGeometry(R * .14, R * .16, .006, 32), new THREE.MeshStandardMaterial({ color: 0x163f80, roughness: .5 })); hub.rotation.x = Math.PI / 2; hub.position.set(0, 0, D / 2 + .002); hub.userData.keepMat = true; m.add(hub);
  hinge.visible = discG.visible = hub.visible = false;
  it.rig = { hinge, cover, band, band2, discG, hub, insideM, trayM, printM, dataM, discBody, own, open: 0, openT: 0, disc: 0, discT: 0, art: false };
  return it.rig;
}
function movieArt(it) { const rg = it.rig; if (!rg || rg.art || !ST.hooks.movieArt) return; rg.art = true; const gen = ST.wallGen;
  Promise.resolve(ST.hooks.movieArt(it.d)).then(a => { if (!a || gen !== ST.wallGen || it.rig !== rg) return;
    if (a.disc) { const t = BSM.room.loadTex(a.disc, 'disc'); rg.discTex = t; BSM.room.whenLoaded(t, () => { if (it.rig !== rg) return; rg.printM.map = t; rg.printM.color.set(0xffffff); rg.printM.needsUpdate = true; }, () => {}); }
    if (a.inside) { const t = BSM.room.loadTex(a.inside, 'inside'); rg.insideTex = t; BSM.room.whenLoaded(t, () => { if (it.rig !== rg) return; rg.insideM.map = t; rg.insideM.color.set(0xffffff); rg.insideM.needsUpdate = true; }, () => {}); } }, () => {}); }
function stepMovieRig(it, dt) {
  const rg = it.rig; if (!rg) return 0; const m = it.mesh, k = 1 - Math.exp(-dt * 6);
  rg.open = BSM.reader.sm(rg.open, rg.openT, k); if (Math.abs(rg.open - rg.openT) < 1e-3) rg.open = rg.openT; rg.disc = BSM.reader.sm(rg.disc, rg.discT, 1 - Math.exp(-dt * 5)); if (Math.abs(rg.disc - rg.discT) < 1e-3) rg.disc = rg.discT;
  const shown = rg.open > .001, mats = m.material; rg.hinge.visible = rg.discG.visible = rg.hub.visible = shown; if (rg.band) rg.band.visible = !shown;
  if (mats[BSM.loop.MOV_FRONT] !== (shown ? rg.trayM : it.front)) { mats[BSM.loop.MOV_FRONT] = shown ? rg.trayM : it.front; }
  const eo = BSM.reader.ss(rg.open), ed = BSM.reader.ss(rg.disc); rg.hinge.rotation.y = -eo * Math.PI * .94;
  rg.discG.position.set(0, ed * .04, .016 + .0015 + ed * .26); rg.discG.scale.setScalar(1 + ed * .12);

  { const kd = 1 - Math.exp(-dt * (rg.discT ? 7 : 14)), tY = rg.discT ? rg.dry || 0 : 0, tX = rg.discT ? rg.drx || 0 : 0; rg.cry = BSM.reader.sm(rg.cry || 0, tY, kd); rg.crx = BSM.reader.sm(rg.crx || 0, tX, kd); if (Math.abs(rg.cry - tY) < .01) rg.cry = tY; if (Math.abs(rg.crx - tX) < .01) rg.crx = tX; }
  if (rg.disc > .001) { const f = rg.discT ? 1 : ed;  rg.discG.rotation.set(rg.crx * f * DEG, rg.cry * f * DEG, 0); } else rg.discG.rotation.set(0, 0, 0);
  BSM.shelfart.moved(rg.hinge); BSM.shelfart.moved(rg.discG);
  return eo;
}
function disposeRig(it) { const rg = it.rig; if (!rg) return; it.rig = null; const m = it.mesh; try { m.material[BSM.loop.MOV_FRONT] = it.front; [rg.hinge, rg.discG, rg.hub].forEach(n => m.remove(n)); } catch {}
  rg.own.forEach(g => g.dispose()); [rg.insideM, rg.trayM, rg.printM, rg.dataM, rg.discBody.material, rg.hub.material].forEach(mt => { if (mt.map && mt.map !== ST.trayT && mt.map !== ST.discBackT && mt.map !== rg.discTex && mt.map !== rg.insideTex) mt.map.dispose(); mt.dispose(); }); if (rg.discTex) BSM.room.freeMap(rg.discTex); if (rg.insideTex) BSM.room.freeMap(rg.insideTex); }
BSM.movies={GUIDE_BRANDS,MAG_BRANDS,MOV_GAP,MOV_H,MOV_W,bdBand,buildBox,buildMovies,discBackTex,disposeRack,disposeRig,groupOf,movieArt,movieRig,placeholderTex,stepMovieRig,trayTex,yearOf,yearSpan};
})();
