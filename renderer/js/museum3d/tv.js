(function(){
"use strict";
const BSM=window.BSM,ST=BSM.S;
const {DEG,DEPTH,H,ROW,T,snd,sv}=BSM.core;
ST.tv=null;
ST.tvView=false;
ST.tvReturn=null;
ST.tvOn=false;
ST.tvM=null;
ST.tvPeekAt=-1e9;;
const TV_SZ = { s: .8, m: 1, l: 1.3 }, TV_CH = { ads: 'Vintage commercials', trailers: 'Game trailers', recent: 'Recently played', mix: 'Shuffle all' };
function tvDims() { const S = TV_SZ[ST.room.tvSize] || 1, st = ['cart', 'cabinet', 'floor', 'wall'].includes(ST.room.tvStand) ? ST.room.tvStand : 'cart', TW = 1.25 * S, TH = .98 * S, TD = .78 * S;
  return { S, st, TW, TH, TD, W: st === 'cart' ? TW + .22 : st === 'cabinet' ? Math.max(TW + .55, 1.8) : st === 'floor' ? TW * 1.4 : TW }; }
const tvSide = () => !ST.tvOn ? null : ST.room.tvPos === 'left' || ST.room.tvPos === 'centre' ? ST.room.tvPos : 'right';
const tvGap = () => tvSide() === 'centre' ? tvDims().W + 1.1 : 0;
const CRT_FRAG = `#ifdef USE_MAP
	vec2 cc = vMapUv * 2.0 - 1.0; cc *= 1.0 + uCrt * 0.11 * dot( cc.yx, cc.yx ); vec2 cuv = cc * 0.5 + 0.5;
	float inside = step( 0.0, cuv.x ) * step( cuv.x, 1.0 ) * step( 0.0, cuv.y ) * step( cuv.y, 1.0 );
	vec4 sampledDiffuseColor = texture2D( map, clamp( cuv, 0.0, 1.0 ) );
	#ifdef DECODE_VIDEO_TEXTURE
		sampledDiffuseColor = sRGBTransferEOTF( sampledDiffuseColor );
	#endif
	vec3 pic = sampledDiffuseColor.rgb;
	float nz = fract( sin( dot( floor( vMapUv * vec2( 200.0, 150.0 ) ) + floor( uTime * 24.0 ) * vec2( 7.13, 3.71 ), vec2( 12.9898, 78.233 ) ) ) * 43758.5453 );
	pic = mix( pic, vec3( nz * nz * 0.9 ), uNoise );
	pic *= 1.0 - uCrt * 0.4 * ( 0.5 - 0.5 * sin( cuv.y * 1005.3 ) );
	pic *= 1.0 + uCrt * 0.3; pic += uCrt * 0.18 * pic * pic;
	pic *= mix( 1.0, smoothstep( 1.3, 0.5, length( cc ) ), 0.15 + uCrt * 0.75 );
	float on = step( 0.001, uPow ), sy = max( smoothstep( 0.3, 0.8, uPow ), 0.008 ), sx = smoothstep( 0.0, 0.3, uPow );
	pic = mix( pic, vec3( 1.4 ), ( 1.0 - smoothstep( 0.25, 0.7, uPow ) ) * on ) * ( 1.0 - smoothstep( sy, sy + 0.03, abs( cc.y ) ) ) * ( 1.0 - smoothstep( sx, sx + 0.03, abs( cc.x ) ) ) * inside * on;
	vec3 glass = mix( vec3( 0.085, 0.095, 0.11 ), vec3( 0.012, 0.014, 0.017 ), clamp( length( vMapUv - vec2( 0.32, 0.72 ) ) * 1.5, 0.0, 1.0 ) );
	diffuseColor.rgb = glass + pic + vec3( exp( -dot( cc, cc ) * 70.0 ) * ( 1.0 - sx ) * on * 1.5 );
#endif`;
function tvMats() {
  if (ST.tvM) return ST.tvM; const THREE = T(), M = o => new THREE.MeshStandardMaterial(o), U = { uCrt: { value: .6 }, uPow: { value: 0 }, uNoise: { value: 0 }, uTime: { value: 0 } };
  const crt = m => { m.customProgramCacheKey = () => 'bs-crt'; m.onBeforeCompile = sh => { Object.assign(sh.uniforms, U); sh.fragmentShader = 'uniform float uCrt, uPow, uNoise, uTime;\n' + sh.fragmentShader.replace('#include <map_fragment>', CRT_FRAG); }; return m; };
  const black = new THREE.DataTexture(new Uint8Array([0, 0, 0, 255]), 1, 1); black.colorSpace = THREE.SRGBColorSpace; black.needsUpdate = true;
  const vdummy = new THREE.VideoTexture(document.createElement('video')); vdummy.colorSpace = THREE.SRGBColorSpace;
  const radial = BSM.room.canvasTex(64, 64, (x, w, h) => { const g = x.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, w / 2); g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(.45, 'rgba(255,255,255,.5)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0, 0, w, h); });
  const cardC = document.createElement('canvas'); cardC.width = 512; cardC.height = 384; const cardT = new THREE.CanvasTexture(cardC); cardT.colorSpace = THREE.SRGBColorSpace;
  const clockT = BSM.room.canvasTex(256, 64, (c, w, h) => { c.fillStyle = '#05140a'; c.fillRect(0, 0, w, h); c.fillStyle = '#39ff7a'; c.shadowColor = '#39ff7a'; c.shadowBlur = 12; c.font = '700 44px monospace'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('12:00', w / 2, h / 2 + 2); });
  ST.tvM = { U, black, vdummy, radial, cardT, clockT, imgs: new Map(),
    plastic: M({ color: 0x2a2b2f, roughness: .55 }), dark: M({ color: 0x111215, roughness: .5 }), metal: M({ color: 0x8a8f99, metalness: .6, roughness: .35 }), pale: M({ color: 0xd9dade, roughness: .45 }),
    led: new THREE.MeshBasicMaterial({ vertexColors: true, toneMapped: false }), clock: new THREE.MeshBasicMaterial({ map: clockT, toneMapped: false, transparent: true }),
    screen: crt(new THREE.MeshBasicMaterial({ map: black, toneMapped: false })), screenV: crt(new THREE.MeshBasicMaterial({ map: vdummy, toneMapped: false })),
    shade: new THREE.MeshBasicMaterial({ color: 0x000000, map: radial, transparent: true, opacity: .6, depthWrite: false }),
    glow: new THREE.MeshBasicMaterial({ color: 0x9fb8ff, map: radial, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false }) };
  return ST.tvM;
}
function disposeTvMats() { if (!ST.tvM) return; const m = ST.tvM; ST.tvM = null; ['plastic', 'dark', 'metal', 'pale', 'led', 'clock', 'screen', 'screenV', 'shade', 'glow'].forEach(k => { try { m[k].dispose(); } catch {} }); ['black', 'vdummy', 'radial', 'cardT', 'clockT'].forEach(k => { try { m[k].dispose(); } catch {} }); try { m.cardT.image.width = m.cardT.image.height = 0; } catch {} m.imgs.clear(); }
function mergeParts(list, withColor) {
  const THREE = T(); let nv = 0, ni = 0; list.forEach(p => { const n = p.g.attributes.position.count; nv += n; ni += p.g.index ? p.g.index.count : n; });
  const pos = new Float32Array(nv * 3), nor = new Float32Array(nv * 3), uv = new Float32Array(nv * 2), col = withColor ? new Float32Array(nv * 3) : null, idx = new (nv > 65535 ? Uint32Array : Uint16Array)(ni), ranges = [];
  let v = 0, i = 0; list.forEach(p => { const g = p.g; g.applyMatrix4(p.m); const P = g.attributes.position, n = P.count; pos.set(P.array, v * 3); nor.set(g.attributes.normal.array, v * 3); if (g.attributes.uv) uv.set(g.attributes.uv.array, v * 2);
    if (col) { const c = p.c || { r: 1, g: 1, b: 1 }; for (let k = 0; k < n; k++) col.set([c.r, c.g, c.b], (v + k) * 3); }
    if (g.index) { const a = g.index.array; for (let k = 0; k < a.length; k++) idx[i++] = a[k] + v; } else for (let k = 0; k < n; k++) idx[i++] = v + k;
    ranges.push([v, n]); v += n; g.dispose(); });
  const out = new THREE.BufferGeometry(); out.setAttribute('position', new THREE.BufferAttribute(pos, 3)); out.setAttribute('normal', new THREE.BufferAttribute(nor, 3)); out.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); if (col) out.setAttribute('color', new THREE.BufferAttribute(col, 3));
  out.setIndex(new THREE.BufferAttribute(idx, 1)); out.computeBoundingSphere(); out.userData.ranges = ranges; return out;
}
function buildTV() {

  const keep = ST.tv ? { mode: ST.tv.mode, video: ST.tv.video, vtex: ST.tv.vtex, meta: ST.tv.meta, power: ST.tv.power, pow: ST.tv.pow, gain: ST.tv.gain, gT: ST.tv.gT, base: ST.tv.base, card: ST.tv.card } : null; if (ST.tv) ST.tv.video = ST.tv.vtex = null;
  disposeTV(true); if (!ST.tvOn || !ST.roomObj || !ST.wall) { if (keep) { ST.tv = keep; tvStopVideo(); ST.tv = null; } return; }
  const THREE = T(), M = tvMats(), d = tvDims(), { S, st, TW, TH, TD } = d, parts = {}, PI = Math.PI;
  const q = new THREE.Quaternion(), eu = new THREE.Euler(), v3 = new THREE.Vector3(), one = new THREE.Vector3(1, 1, 1);
  const add = (k, geo, x, y, z, rx = 0, ry = 0, rz = 0, c = null) => { (parts[k] = parts[k] || []).push({ g: geo, m: new THREE.Matrix4().compose(v3.set(x, y, z), q.setFromEuler(eu.set(rx, ry, rz)), one), c }); return parts[k].length - 1; };
  const box = (k, w, h, dd, x, y, z, rx, ry, rz) => add(k, new THREE.BoxGeometry(w, h, dd), x, y, z, rx, ry, rz);
  const cyl = (k, r1, r2, h, n, x, y, z, rx, ry, rz) => add(k, new THREE.CylinderGeometry(r1, r2, h, n), x, y, z, rx, ry, rz);
  const lit = (hex, w, h, x, y, z) => add('led', w ? new THREE.PlaneGeometry(w, h) : new THREE.CircleGeometry(h, 12), x, y, z, 0, 0, 0, new THREE.Color(hex));

  let y0 = 0, wallZ = 0, clockAt = null;
  if (st === 'cart') {
    const CW = d.W, CD = TD + .06; y0 = .68; box('wood', CW, .045, CD, 0, y0 - .0225, 0); box('wood', CW - .06, .035, CD - .06, 0, .2, 0);
    [-1, 1].forEach(a => [-1, 1].forEach(b => { const x = a * (CW / 2 - .045), z = b * (CD / 2 - .045), h = y0 - .045 - .055; box('metal', .032, h, .032, x, .055 + h / 2, z); cyl('dark', .03, .03, .028, 12, x, .03, z, 0, 0, PI / 2); }));
    box('dark', TW * .72, .1, TD * .62, 0, .2175 + .05, .03); box('metal', TW * .28, .012, .004, -TW * .13, .275, .03 + TD * .31 + .002); clockAt = [TW * .2, .262, .03 + TD * .31 + .003];
  } else if (st === 'cabinet') {
    const CW = d.W, CD = TD * 1.12, CH = .52; y0 = CH;
    box('wood', CW, .04, CD, 0, CH - .02, 0); box('wood', CW, .04, CD, 0, .08, 0); [-1, 1].forEach(a => box('wood', .04, CH - .14, CD, a * (CW / 2 - .02), .1 + (CH - .14) / 2, 0));
    box('wood', CW - .08, CH - .14, .02, 0, .1 + (CH - .14) / 2, -CD / 2 + .01); box('wood', .03, CH - .14, CD - .04, 0, .1 + (CH - .14) / 2, 0);
    [-1, 1].forEach(a => [-1, 1].forEach(b => cyl('dark', .028, .022, .06, 10, a * (CW / 2 - .08), .03, b * (CD / 2 - .08))));
    const lx = -CW / 4, fz = CD / 2 - .06; box('dark', CW * .32, .09, CD * .62, lx, .1 + .045, 0); lit(0x7a5cff, CW * .16, .007, lx, .12, CD * .31 + .001); lit(0x39ff7a, 0, .008, lx + CW * .12, .12, CD * .31 + .001);
    box('pale', CW * .2, .075, CD * .5, lx - CW * .02, .19 + .0375, -.02); lit(0x4aa8ff, 0, .007, lx + CW * .05, .23, CD * .23 + .001);
    const rx = CW / 4; for (let i = 0; i < 4; i++) box(i % 2 ? 'dark' : 'plastic', .022, .19, .135, rx - .16 + i * .026, .1 + .095, fz - .2);
    box('pale', .07, .27, CD * .55, rx + .1, .1 + .135, -.02); lit(0x4aa8ff, .004, .1, rx + .1, .25, CD * .255 + .001);
  } else if (st === 'floor') y0 = .14;
  else { wallZ = -(TD / 2 + .17); y0 = 1.2; }

  let sx, sy, sw, sh, fz = TD / 2, kx, powIdx;
  if (st === 'floor') {
    const FW = d.W, FH = TH * 1.62, FD = TD * 1.05; fz = FD / 2; box('wood', FW, FH, FD, 0, y0 + FH / 2, 0); box('dark', FW * .7, FH * .62, FD * .4, 0, y0 + FH * .6, -FD * .62);
    sw = TW * .8; sh = TH * .74; sx = -FW * .1; sy = y0 + FH - .09 * S - sh / 2; kx = FW * .37;
    const gy = y0 + FH * .21, gh = FH * .27, gw = FW * .78; box('dark', gw, gh, .02, 0, gy, fz + .004); for (let i = 0; i < 11; i++) box('wood', .022, gh, .026, -gw / 2 + .04 + i * (gw - .08) / 10, gy, fz + .013);
    [-1, 1].forEach(a => [-1, 1].forEach(b => cyl('wood', .035, .02, y0, 10, a * (FW / 2 - .1), y0 / 2, b * (FD / 2 - .1))));
    [.12, -.06].forEach((dy, k) => cyl('metal', k ? .04 * S : .06 * S, k ? .04 * S : .06 * S, .04, 20, kx, sy + dy * S, fz + .02, PI / 2)); powIdx = lit(0x331010, 0, .016, kx, sy - .2 * S, fz + .001);
  } else {
    const cy = y0 + TH / 2; box('plastic', TW, TH, TD * .52, 0, cy, TD * .24); box('plastic', TW * .76, TH * .8, TD * .5, 0, cy - TH * .04, -TD * .25);
    sw = TW * .74; sh = TH * .72; sx = -TW * .07; sy = cy + .02 * S; kx = TW * .38;
    [.18, -.02, -.2].forEach((dy, k) => cyl('metal', k ? .035 * S : .055 * S, k ? .035 * S : .055 * S, .04, 20, kx, cy + dy * S, fz + .02, PI / 2));
    for (let i = 0; i < 4; i++) box('dark', TW * .13, .008 * S, .006, kx, cy - TH * .3 + i * .024 * S, fz + .003); powIdx = lit(0x331010, 0, .014 * S, kx, cy - TH * .4, fz + .001);
    if (st === 'wall') { box('metal', .42 * S, .34 * S, .02, 0, cy, wallZ + .01); [-1, 1].forEach(a => box('metal', .04, .04, .18, a * .15 * S, cy, wallZ + .1)); }
  }
  box('dark', sw + .08 * S, sh + .08 * S, .03, sx, sy, fz - .008);
  const g = new THREE.Group(), body = new THREE.Group(), own = []; g.add(body); let ledG = null;
  Object.keys(parts).forEach(k => { const geo = mergeParts(parts[k], k === 'led'); own.push(geo); const m = new THREE.Mesh(geo, k === 'wood' ? ST.roomObj.woodMat : M[k]); m.receiveShadow = k === 'wood'; body.add(m); if (k === 'led') ledG = geo; });
  const scrG = new THREE.PlaneGeometry(sw, sh, 18, 14), pos = scrG.attributes.position; for (let i = 0; i < pos.count; i++) { const x = pos.getX(i) / (sw / 2), y = pos.getY(i) / (sh / 2); pos.setZ(i, .035 * S * (1 - x * x) * (1 - y * y)); } scrG.computeVertexNormals(); own.push(scrG);
  const screen = new THREE.Mesh(scrG, M.screen); screen.position.set(sx, sy, fz + .004); body.add(screen);
  if (clockAt) { const cg = new THREE.PlaneGeometry(.2, .05); own.push(cg); const ck = new THREE.Mesh(cg, M.clock); ck.position.set(...clockAt); body.add(ck); }

  const decal = (w, h, m, x, y, z, rx) => { const pg = new THREE.PlaneGeometry(w, h); own.push(pg); const p = new THREE.Mesh(pg, m); p.position.set(x, y, z); p.rotation.x = rx; p.renderOrder = 1; g.add(p); return p; };
  if (st === 'wall') decal(TW + .55, TH + .5, M.shade, 0, y0 + TH / 2, wallZ + .004, 0); else decal(d.W + .5, (st === 'cabinet' ? TD * 1.12 : TD) + .45, M.shade, 0, .003, 0, -PI / 2);
  const glow = decal(TW * 2.4, 1.9, M.glow, sx, .005, fz + .95, -PI / 2); glow.visible = false;

  const side = tvSide(), fy = ST.roomObj.bottom - .4; let x, ry;
  if (side === 'left') { x = -.47 - .8 - d.W / 2; ry = st === 'wall' ? .06 : .2; }
  else if (side === 'centre' && ST.rack) { x = (ST.roomObj.maxW + .47 + ST.rack.x0 - .3) / 2; ry = 0; }
  else { x = (ST.roomObj.rackEnd || ST.roomObj.maxW + .47) + .75 + d.W / 2; ry = st === 'wall' ? -.06 : -.2; }
  g.position.set(x, fy, st === 'wall' ? -DEPTH / 2 - .01 - wallZ : .62); g.rotation.y = ry; ST.wall.add(g); g.updateMatrixWorld(true);
  const box3 = new THREE.Box3().setFromObject(body), focus = screen.getWorldPosition(new THREE.Vector3());
  ST.tv = { g, body, screen, glow, own, ledG, ledR: ledG && powIdx != null ? ledG.userData.ranges[powIdx] : null, box: box3, focus, sh, ry, mode: 'off', video: null, vtex: null, meta: null, card: null, power: false, pow: 0, blip: 0, gain: ST.room.tvNear ? 0 : 1, base: .7 };
  if (keep) { Object.assign(ST.tv, keep); tvSet(ST.tv.mode === 'video' && !ST.tv.vtex ? 'static' : ST.tv.mode); if (ST.tv.card && ST.tv.mode === 'card') tvDrawCard(); } else tvLed();
  ST.shadowDirty = true;
}
function disposeTV(geomOnly) { if (!ST.tv) { if (!geomOnly) disposeTvMats(); return; } if (!geomOnly) tvStopVideo(); try { if (ST.tv.g.parent) ST.tv.g.parent.remove(ST.tv.g); } catch {} ST.tv.own.forEach(g => g.dispose()); ST.tv = null; if (!geomOnly) { ST.tvView = false; ST.tvReturn = null; disposeTvMats(); } }
function tvLed() { if (!ST.tv || !ST.tv.ledR) return; const a = ST.tv.ledG.attributes.color, [v0, n] = ST.tv.ledR, on = ST.tv.power; for (let k = 0; k < n; k++) a.setXYZ(v0 + k, on ? 1 : .2, on ? .19 : .06, on ? .19 : .06); a.needsUpdate = true; }
function tvBox() { if (!ST.tv) return null; const b = ST.tv.box; return { x0: b.min.x - .12, x1: b.max.x + .12, y0: ST.roomObj.bottom - .45, y1: b.max.y + .1, z: b.max.z + .18, label: 'Retro TV', sub: TV_CH[ST.room.tvCh] || TV_CH.ads, tv: true }; }
ST.guideView=false;;
const tvView0 = () => { const f = ST.tv.focus; let d = Math.max(1.5, ST.tv.sh * 3.3); if (!ST.guideView) return { x: f.x, y: f.y - .08, z: f.z + d }; d *= 1.18; const side = Math.min(.46, (Math.min(500, innerWidth * .42) + 56) / innerWidth), visW = 2 * d * Math.tan(ST.camera.fov * DEG / 2) * (innerWidth / innerHeight); return { x: f.x + visW * side / 2, y: f.y - .08, z: f.z + d }; };
function tvPeekView() {
  const b = ST.tv.box, fov = ST.camera.fov * DEG, asp = innerWidth / innerHeight, side = Math.min(.45, (Math.min(420, innerWidth * .4) + 56) / innerWidth);
  const kz = 1.3 / tvDims().S, w = (b.max.x - b.min.x) * kz + 1.2, h = (b.max.y - (ST.roomObj.bottom - .4)) * kz + .8, dist =  Math.max(h / 2 / Math.tan(fov / 2), w / 2 / Math.tan(fov / 2) / (asp * (1 - side)));
  const visW = 2 * dist * Math.tan(fov / 2) * asp; return { x: (b.min.x + b.max.x) / 2 + visW * side / 2, y: (b.max.y + ST.roomObj.bottom - .4) / 2 - .1, z: b.max.z + dist };
}
function tvStopVideo() { if (!ST.tv) return; const v = ST.tv.video; if (v) { try { v.pause(); v.removeAttribute('src'); v.load(); } catch {} } if (ST.tv.vtex) { ST.tv.vtex.dispose(); ST.tv.vtex = null; } if (ST.tvM) ST.tvM.screenV.map = ST.tvM.vdummy; ST.tv.video = null; }
function tvSet(mode) {
  if (!ST.tv) return; const M = tvMats(); ST.tv.mode = mode;
  if (mode === 'video' && ST.tv.vtex) { M.screenV.map = ST.tv.vtex; ST.tv.screen.material = M.screenV; } else { ST.tv.screen.material = M.screen; M.screen.map = mode === 'card' ? M.cardT : M.black; }
  tvLed();
}
function tvPower(on) { if (!ST.tv) return; if (on) { if (!ST.tv.power) { ST.tv.power = true; snd('lidClick'); } if (ST.tv.mode === 'off') tvSet('static'); } else if (ST.tv.power) { ST.tv.power = false; ST.tv.meta = null; ST.tv.card = null; snd('seat'); } tvLed(); }
function tvOff() { if (!ST.tv) return; tvStopVideo(); ST.tv.power = false; ST.tv.pow = 0; ST.tv.meta = null; ST.tv.card = null; tvSet('off'); }
function tvStatic() { if (!ST.tv) return; tvStopVideo(); tvSet('static'); snd('tick'); }
function tvShow(url, meta, vol) {
  if (!ST.tv || !ST.tv.power) return false; tvStopVideo(); tvSet('static'); ST.tv.meta = meta || null; ST.tv.card = null; if (vol != null) ST.tv.base = Math.max(0, Math.min(1, vol)); const THREE = T(), v = document.createElement('video'); ST.tv.video = v;
  v.src = url; v.playsInline = true; v.preload = 'auto'; v.crossOrigin = 'anonymous'; if (window.BS_SINK && typeof v.setSinkId === 'function') v.setSinkId(window.BS_SINK).catch(() => {});  v.volume = ST.tv.base * ST.tv.gain; v.muted = !(ST.tv.base > 0);
  v.addEventListener('canplay', () => { if (ST.tv && ST.tv.video === v && ST.tv.power) { if (!ST.tv.vtex) { ST.tv.vtex = new THREE.VideoTexture(v); ST.tv.vtex.colorSpace = THREE.SRGBColorSpace; } tvSet('video'); v.play().catch(() => {}); } }, { once: true });
  v.addEventListener('ended', () => { if (ST.tv && ST.tv.video === v) ST.hooks.onTvEnded && ST.hooks.onTvEnded(); });
  v.addEventListener('error', () => { if (ST.tv && ST.tv.video === v) ST.hooks.onTvEnded && ST.hooks.onTvEnded(true); });
  ST.hooks.onSelect && ST.tvView && ST.hooks.onSelect(current()); return true;
}
function tvCard(card, meta) { if (!ST.tv || !ST.tv.power) return false; tvStopVideo(); ST.tv.card = card || null; ST.tv.meta = meta || null; ST.tv.blip = .28; tvDrawCard(); tvSet('card'); ST.hooks.onSelect && ST.tvView && ST.hooks.onSelect(current()); return true; }
function tvDrawCard() {
  const M = tvMats(), c = ST.tv && ST.tv.card; if (!c) return; const cv = M.cardT.image, x = cv.getContext('2d'), W = cv.width, H0 = cv.height, trailer = c.kind === 'trailer';
  let img = null; if (c.img) { const e = M.imgs.get(c.img); if (e) img = e.ok ? e.img : null; else { if (M.imgs.size >= 40) { const k0 = M.imgs.keys().next().value, e0 = M.imgs.get(k0); M.imgs.delete(k0); try { e0.img.onload = e0.img.onerror = null; e0.img.src = ''; } catch {} }  const im = new Image(), ent = { img: im, ok: false }; M.imgs.set(c.img, ent); im.decoding = 'async'; im.onload = () => { ent.ok = true; if (ST.tv && ST.tv.card && ST.tv.card.img === c.img) { tvDrawCard(); } }; im.onerror = () => {}; im.src = c.img; } }
  const bg = x.createLinearGradient(0, 0, 0, H0); bg.addColorStop(0, trailer ? '#3a0d12' : '#0d1f3a'); bg.addColorStop(1, '#050507'); x.fillStyle = bg; x.fillRect(0, 0, W, H0);
  x.fillStyle = trailer ? '#ffcf4a' : '#7fd1ff'; x.font = '700 22px Lexend, sans-serif'; x.textBaseline = 'middle'; x.textAlign = 'left'; x.fillText(trailer ? 'NOW SHOWING' : 'RECENTLY PLAYED', 30, 36);
  if (c.n) { x.textAlign = 'right'; x.fillStyle = 'rgba(255,255,255,.55)'; x.font = '600 18px Lexend, sans-serif'; x.fillText(c.n, W - 30, 36); x.textAlign = 'left'; }
  const bx = 30, by = 66, bw = 186, bh = 262; x.fillStyle = 'rgba(255,255,255,.06)'; x.fillRect(bx, by, bw, bh);
  if (img && img.naturalWidth) { const k = Math.min(bw / img.naturalWidth, bh / img.naturalHeight), iw = img.naturalWidth * k, ih = img.naturalHeight * k; try { x.drawImage(img, bx + (bw - iw) / 2, by + (bh - ih) / 2, iw, ih); } catch {} }
  else { x.fillStyle = 'rgba(255,255,255,.35)'; x.font = '600 18px Lexend, sans-serif'; x.textAlign = 'center'; x.fillText(trailer ? '▶' : '★', bx + bw / 2, by + bh / 2); x.textAlign = 'left'; }
  const tx = 240, tw = W - tx - 26, fit = (t, f) => { x.font = f; if (x.measureText(t).width <= tw) return t; while (t.length > 3 && x.measureText(t + '…').width > tw) t = t.slice(0, -1); return t + '…'; };

  x.fillStyle = '#fff'; const words = String(c.title || '').split(/\s+/); let line = '', ly = 98; const lines = []; x.font = '700 34px Lexend, sans-serif';
  words.forEach(wd => { const t = line ? line + ' ' + wd : wd; if (x.measureText(t).width > tw && line) { lines.push(line); line = wd; } else line = t; }); if (line) lines.push(line);
  lines.slice(0, 3).forEach((l, i) => { x.fillText(fit(i === 2 && lines.length > 3 ? l + '…' : l, '700 34px Lexend, sans-serif'), tx, ly); ly += 40; });
  x.fillStyle = 'rgba(255,255,255,.75)'; x.fillText(fit(c.sub || '', '500 22px Lexend, sans-serif'), tx, ly + 10); x.fillStyle = trailer ? '#ffcf4a' : '#9fe0ff'; x.fillText(fit(c.line || '', '600 20px Lexend, sans-serif'), tx, ly + 46);
  M.cardT.needsUpdate = true;
}
function tvVolume(vol) { if (!ST.tv) return; ST.tv.base = Math.max(0, Math.min(1, +vol || 0)); if (ST.tv.video) { ST.tv.video.volume = ST.tv.base * ST.tv.gain; ST.tv.video.muted = !(ST.tv.base > 0); } }
function watchTv(keep) { if (!ST.tv) return false; const was = ST.tvView; if (!was) ST.tvReturn = { rowI: ST.rowI, colI: ST.colI }; BSM.reader.endPeek(); ST.heldCase = null; ST.libHeld = null; ST.wide = false; ST.tvView = true; const on = ST.tv.power && ST.tv.meta; tvPower(true); if (!keep || !on) tvSet('static');  ST.lastInput = ST.lastNav = BSM.reader.woke(); snd('lift'); return true; }
function stepTV(dt, now) {
  if (!ST.tv) return; const M = ST.tvM, U = M.U, want = ST.tv.power ? 1 : 0;
  if (ST.tv.pow !== want) { ST.tv.pow = ST.room.tvAnim === false ? want : Math.max(0, Math.min(1, ST.tv.pow + (want ? dt / .55 : -dt / .4))); if (!ST.tv.pow && !ST.tv.power) { tvStopVideo(); tvSet('off'); } }
  U.uPow.value = ST.tv.pow < 1 && want ? BSM.reader.ss(ST.tv.pow) : ST.tv.pow; if (!ST.tv.pow) { ST.tv.glow.material.opacity = 0; ST.tv.glow.visible = false; return; }
  ST.tv.blip = Math.max(0, ST.tv.blip - dt); U.uNoise.value = ST.tv.mode === 'static' ? 1 : Math.min(1, ST.tv.blip / .12); U.uTime.value = now / 1000; U.uCrt.value = Math.max(0, Math.min(1, ST.room.tvCrt == null ? .6 : +ST.room.tvCrt));

  let g = 1; if (ST.room.tvNear && !ST.tvView) { const to = sv('tvTo').copy(ST.tv.focus).sub(ST.camera.position), dist = to.length(), dir = ST.camera.getWorldDirection(sv('tvDir')), face = to.dot(dir) / Math.max(dist, .001); g = BSM.reader.ss((9.5 - dist) / 5) * BSM.reader.ss((face - .6) / .32); }
  ST.tv.gT = g; ST.tv.gain = BSM.reader.sm(ST.tv.gain, g, 1 - Math.exp(-dt * 2.5)); if (Math.abs(ST.tv.gain - g) < .002) ST.tv.gain = g; if (ST.tv.video) { const vv = Math.max(0, Math.min(1, ST.tv.base * ST.tv.gain)); if (Math.abs(ST.tv.video.volume - vv) > .003) ST.tv.video.volume = vv; }

  const fl = ST.tv.mode === 'video' ? .82 + .18 * Math.sin(now / 90) * Math.sin(now / 37) : ST.tv.mode === 'static' ? .7 + .3 * Math.random() : 1;
  ST.tv.glow.material.opacity = Math.min(1, .3 * ST.tv.pow * fl * ST.light.tvGlow); ST.tv.glow.visible = ST.tv.glow.material.opacity > .003; ST.tv.glow.material.color.setHex(ST.tv.mode === 'card' ? (ST.tv.card && ST.tv.card.kind === 'trailer' ? 0xffb080 : 0x90c8ff) : 0x9fb8ff);
}
function buildRack(list) {
  const THREE = T(); BSM.movies.disposeRack(); if (!ST.wall || !ST.rows.length || !ST.roomObj) return;
  const all0 = list || [], items = all0.filter(d => d.kind !== 'movie').slice(0, 600), mags = items.filter(d => d.kind !== 'guide'), guides = items.filter(d => d.kind === 'guide'), movies = all0.filter(d => d.kind === 'movie');
  const printRows = movies.length ? Math.max(1, Math.ceil(ST.rows.length / 2)) : ST.rows.length;
  const g = new THREE.Group(); ST.wall.add(g);
  const x0 = ST.roomObj.maxW + .4 + .07 + .35 + .07 + tvGap();

  const nat = (a, b) => String(a).localeCompare(String(b), undefined, { numeric: true, sensitivity: 'base' });
  const sortS = l => l.map(d => [d, BSM.movies.groupOf(d), BSM.movies.yearOf(d)]).sort((a, b) => nat(a[1] || '￿', b[1] || '￿') || (a[2] || 0) - (b[2] || 0) || nat(a[0].title, b[0].title)).map(x => x[0]);
  const woodMat = ST.roomObj.woodMat, plankT = .055, lipM = new THREE.MeshStandardMaterial({ color: 0xc9a86a, metalness: .75, roughness: .32 });
  const byRow = ST.rows.map(() => []), all = [], rack_beams = [], units = []; let x = x0, lastX1 = x0;
  const bagM = new THREE.BoxGeometry(BSM.shelfart.RACK_W * 1.035, BSM.shelfart.RACK_H * 1.05, .012 + .008), bagG = new THREE.BoxGeometry(BSM.shelfart.RACK_W * 1.035, BSM.shelfart.RACK_H * 1.05, .035 + .008);

  const slotsOf = l => { const out = []; for (let i = 0; i < l.length;) { const d = l[i], g = BSM.movies.groupOf(d); let j = i + 1; if (g) while (j < l.length && BSM.movies.groupOf(l[j]) === g) j++;
    if (j - i >= 2) { const issues = l.slice(i, j); out.push({ d: issues[issues.length - 1], box: { series: g, issues, years: issues.map(BSM.movies.yearOf) } }); } else out.push({ d }); i = j; } return out; };
  [['MAGAZINES', slotsOf(sortS(mags)), false], ['STRATEGY GUIDES', slotsOf(sortS(guides)), true]].forEach(([label, list, guide]) => {
    let per = 3; while (Math.ceil(list.length / per) > printRows && per < 300) per++;
    if (Math.ceil(list.length / per) > printRows) list = list.slice(0, per * printRows);
    const empty = !list.length;
    const used = Math.ceil(list.length / per), width = per * (BSM.shelfart.RACK_W + BSM.shelfart.RACK_GAP) + BSM.shelfart.RACK_GAP, rx0 = x, rx1 = x + width, cx = (rx0 + rx1) / 2;

    const midY = -(ST.rows.length - 1) * ROW / 2, upH = ST.wallH + .4, RD = DEPTH * .62, rz = -DEPTH / 2 + RD / 2;
    [rx0 - .07, rx1 + .07].forEach(px => { const p = new THREE.Mesh(new THREE.BoxGeometry(.14, upH, RD + .04), woodMat); p.position.set(px, midY - .1, rz); p.castShadow = true; p.receiveShadow = true; g.add(p); });
    const topY = ROW - H / 2 + plankT / 2 - .001;
    const top = new THREE.Mesh(new THREE.BoxGeometry(width + .28 + .06, plankT * 1.6, RD + .1), woodMat); top.position.set(cx, topY + .02, rz + .03); top.castShadow = true; g.add(top);
    const crown = new THREE.Mesh(new THREE.BoxGeometry(width + .28, .16, .05), woodMat); crown.position.set(cx, topY - .1, rz + RD / 2 + .03); g.add(crown);
    const backM = new THREE.MeshStandardMaterial({ color: 0x4a3626, roughness: .8 });
    const back = new THREE.Mesh(new THREE.PlaneGeometry(width, upH - .1), backM); back.position.set(cx, midY - .1, -DEPTH / 2 + .008); back.receiveShadow = true; g.add(back);

    const plW = Math.min(width * .7, 1.7), plH = plW / 6.5;
    const plT = BSM.room.canvasTex(1040, 160, (c, w, h) => { const gr = c.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#e2c486'); gr.addColorStop(.5, '#b8924f'); gr.addColorStop(1, '#8a6a34'); c.fillStyle = gr; c.fillRect(0, 0, w, h); c.strokeStyle = 'rgba(60,40,10,.6)'; c.lineWidth = 6; c.strokeRect(10, 10, w - 20, h - 20); c.fillStyle = '#2a1c08'; c.font = '700 78px Lexend, sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(label, w / 2, h / 2 + 4); });
    const plate = new THREE.Mesh(new THREE.PlaneGeometry(plW, plH), new THREE.MeshStandardMaterial({ map: plT, metalness: .6, roughness: .32, emissive: 0xffffff, emissiveMap: plT, emissiveIntensity: .18 })); plate.position.set(cx, topY - .1, rz + RD / 2 + .057); g.add(plate);

    const brass = new THREE.MeshStandardMaterial({ color: 0x8a6a34, metalness: .85, roughness: .3 });
    const bar = new THREE.Mesh(new THREE.CylinderGeometry(.028, .028, Math.min(width * .8, 2.4), 14), brass); bar.rotation.z = Math.PI / 2; bar.position.set(cx, topY + .1, rz + RD / 2 + .2); g.add(bar);
    [-1, 1].forEach(sgn => { const arm = new THREE.Mesh(new THREE.BoxGeometry(.02, .02, .22), brass); arm.position.set(cx + sgn * Math.min(width * .3, .9), topY + .1, rz + RD / 2 + .09); g.add(arm); });
    const bulb = new THREE.Mesh(new THREE.CylinderGeometry(.012, .012, Math.min(width * .75, 2.2), 10), new THREE.MeshBasicMaterial({ color: 0xffe6b8 })); bulb.rotation.z = Math.PI / 2; bulb.position.set(cx, topY + .08, rz + RD / 2 + .21); g.add(bulb);
    const beam = new THREE.Mesh(new THREE.PlaneGeometry(width * .95, Math.min(upH * .55, 3.2)), new THREE.MeshBasicMaterial({ map: BSM.room.beamTex(), transparent: true, opacity: .16, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false, color: 0xffe2b8 })); beam.position.set(cx, topY - Math.min(upH * .55, 3.2) / 2, rz + RD / 2 + .12); g.add(beam); rack_beams.push(beam);
    if (empty) {
      const ct = BSM.room.canvasTex(640, 820, (c, w, h) => { c.fillStyle = '#efe6d2'; c.fillRect(0, 0, w, h); c.strokeStyle = '#b8924f'; c.lineWidth = 10; c.strokeRect(18, 18, w - 36, h - 36); c.fillStyle = '#2a1c08'; c.textAlign = 'center';
        c.font = '700 54px Lexend, sans-serif'; c.fillText(guide ? 'No guides' : 'No magazines', w / 2, 200); c.fillText('yet', w / 2, 266);
        c.font = '500 38px Lexend, sans-serif'; c.fillStyle = '#4a3a20'; ['Select this rack to', 'find some on the', 'Internet Archive'] .forEach((t, q) => c.fillText(t, w / 2, 420 + q * 58)); });
      const card = new THREE.Mesh(new THREE.PlaneGeometry(BSM.shelfart.RACK_W, BSM.shelfart.RACK_W * 820 / 640), new THREE.MeshStandardMaterial({ map: ct, roughness: .8, emissive: 0xffffff, emissiveMap: ct, emissiveIntensity: .25 }));
      card.position.set(cx, ST.rows[0].y - H / 2 + BSM.shelfart.RACK_W * 820 / 640 / 2 + .02, -DEPTH / 2 + .16); card.rotation.x = -12 * DEG; g.add(card);
    }
    for (let ri = used; ri < ST.rows.length; ri++) {
      const row = ST.rows[ri]; const ledge = new THREE.Mesh(new THREE.BoxGeometry(width, plankT, .34), woodMat); ledge.position.set(cx, row.y - H / 2 - plankT / 2, -DEPTH / 2 + .17); ledge.receiveShadow = true; g.add(ledge);
      const lip = new THREE.Mesh(new THREE.BoxGeometry(width, .03, .015), lipM); lip.position.set(cx, row.y - H / 2 + .015, -DEPTH / 2 + .33); g.add(lip); }
    for (let ri = 0; ri < used; ri++) {
      const row = ST.rows[ri], chunk = list.slice(ri * per, ri * per + per);
      const ledge = new THREE.Mesh(new THREE.BoxGeometry(width, plankT, .34), woodMat); ledge.position.set((rx0 + rx1) / 2, row.y - H / 2 - plankT / 2, -DEPTH / 2 + .17); ledge.receiveShadow = ledge.castShadow = true; g.add(ledge);
      const lip = new THREE.Mesh(new THREE.BoxGeometry(width, .03, .015), lipM); lip.position.set((rx0 + rx1) / 2, row.y - H / 2 + .015, -DEPTH / 2 + .33); g.add(lip);
      chunk.forEach((slot, c) => {
        const d = slot.d, th = guide ? .035 : .012, ph = BSM.movies.placeholderTex(d);
        const edge = new THREE.MeshStandardMaterial({ color: 0xece6d8, roughness: .9 }), backM = new THREE.MeshStandardMaterial({ color: 0xd9d2c4, roughness: .7 });
        const front = new THREE.MeshStandardMaterial({ map: ph, roughness: .45, emissive: 0xffffff, emissiveMap: ph, emissiveIntensity: .3 });
        const m = new THREE.Mesh(new THREE.BoxGeometry(BSM.shelfart.RACK_W, BSM.shelfart.RACK_H, th), [edge, edge, edge, edge, front, backM]); m.castShadow = true;
        const ix = rx0 + BSM.shelfart.RACK_GAP + BSM.shelfart.RACK_W / 2 + c * (BSM.shelfart.RACK_W + BSM.shelfart.RACK_GAP);
        m.position.set(ix, -H / 2 + BSM.shelfart.RACK_H / 2 + .01, -DEPTH / 2 + .2); m.rotation.x = -12 * DEG;
        m.userData = { lib: true, home: m.position.clone(), p: 0, lift: 0 };

        let bag = null; if (BSM.delivery.libSealed(d)) { bag = new THREE.Mesh(guide ? bagG : bagM, BSM.delivery.bagMat()); bag.position.y = BSM.shelfart.RACK_H * .025; bag.renderOrder = 3; bag.userData.keepMat = true; m.add(bag); }
        row.group.add(m); const it = { d, mesh: m, ri, k: byRow[ri].length, front, backM, ph, coverOn: false, box: slot.box || null, bag }; all.push(it); byRow[ri].push(it);
        if (slot.box) { BSM.movies.buildBox(it, th, guide); return; }

        const prev = list[ri * per + c - 1] && list[ri * per + c - 1].d, grp = BSM.movies.groupOf(d);
        if (grp && (!prev || BSM.movies.groupOf(prev) !== grp)) {
          const tt = BSM.room.canvasTex(256, 48, (q, w, h) => { q.fillStyle = '#c9a86a'; q.fillRect(0, 0, w, h); q.fillStyle = '#2a1d0c'; q.font = '700 26px Lexend, sans-serif'; q.textBaseline = 'middle'; let t = grp; while (q.measureText(t).width > w - 16 && t.length > 3) t = t.slice(0, -2); q.fillText(t === grp ? t : t + '…', 8, h / 2 + 1); });
          const tab = new THREE.Mesh(new THREE.PlaneGeometry(BSM.shelfart.RACK_W * .9, BSM.shelfart.RACK_W * .9 * 48 / 256), new THREE.MeshStandardMaterial({ map: tt, metalness: .5, roughness: .35, emissive: 0xffffff, emissiveMap: tt, emissiveIntensity: .15 }));
          tab.position.set(ix - BSM.shelfart.RACK_W * .05, row.y - H / 2 - .055 - BSM.shelfart.RACK_W * .9 * 48 / 256 / 2 + .012, -DEPTH / 2 + .345); g.add(tab);
        }
      });
    }
    units.push({ label: guide ? 'Strategy guides' : 'Magazines', guide, x0: rx0, x1: rx1, n: list.length, width, cx, rz, RD });
    lastX1 = rx1; x = rx1 + .14 + .35;
  });
  if (movies.length && ST.rows.length > printRows) { try { BSM.movies.buildMovies(movies, g, units, byRow, all, printRows, plankT, lipM); } catch (e) { console.warn('movies', e); } }
  ST.rack = { group: g, items: all, byRow, x0, x1: lastX1, beams: rack_beams, units, bagM, bagG }; ST.roomObj.rackEnd = lastX1 + .1; ST.wallW = Math.max(ST.roomObj.maxW, lastX1); BSM.room.buildExtras(); ST.shadowDirty = true;
}
function rackCovers() {
  if (!ST.rack || !ST.rack.items.length || ST.rack.coverRow === ST.rowI) return; ST.rack.coverRow = ST.rowI; const gen = ST.wallGen;
  const all = ST.rack.items.length <= 150;
  ST.rack.items.slice().sort((a, b) => Math.abs(a.ri - ST.rowI) - Math.abs(b.ri - ST.rowI)).forEach(it => {
    const near = all || Math.abs(it.ri - ST.rowI) <= 1;
    if (near && !it.coverOn) { it.coverOn = true; const p = ST.hooks.libCover ? ST.hooks.libCover(it.d) : null;
      Promise.resolve(p).then(url => { if (!url || gen !== ST.wallGen || !ST.rack || !ST.rack.items.includes(it) || !it.coverOn || it.tex) return; const t = BSM.room.loadTex(url, 'front'); it.tex = t;
        BSM.room.whenLoaded(t, () => { if (it.tex !== t || !it.coverOn) return; it.front.map = it.front.emissiveMap = t; it.front.needsUpdate = true; }, () => {}); }, () => {}); }
    else if (!all && !near && Math.abs(it.ri - ST.rowI) > 2 && it.coverOn) { it.coverOn = false; if (it.tex) { if (it.front.map === it.tex) { it.front.map = it.front.emissiveMap = it.ph; it.front.needsUpdate = true; } BSM.room.freeMap(it.tex); it.tex = null; } }
  });
}
function liftLib() {
  const it = BSM.shelfart.rackItem(); if (!it || ST.intro.on || ST.wide || ST.holding || ST.heldCase) return false;
  ST.libHeld = it; { const u = it.mesh.userData, ry = u.hry || 0; ST.hold = { rx: u.hrx || 0, ry, trx: -4, try: Math.round(ry / 360) * 360 }; } ST.handZoomT = 1; snd('lift');
  if (!it.backTex && ST.hooks.libBack) { const gen = ST.wallGen; Promise.resolve(ST.hooks.libBack(it.d)).then(url => { if (!url || gen !== ST.wallGen || ST.libHeld !== it || it.backTex) return; const t = BSM.room.loadTex(url, 'back'); it.backTex = t; BSM.room.whenLoaded(t, () => { if (it.backTex !== t) return; it.backM.map = t; it.backM.color.set(0xffffff); it.backM.needsUpdate = true; }, () => {}); }, () => {}); }
  return true;
}
function fanLift() {
  if (!ST.fan || ST.fan.closing || ST.libPull > 0 || ST.holdA || ST.libHeld || !ST.rack) return false;
  const d = ST.fan.it.box.issues[ST.fan.i], sl = ST.fan.slots.get(ST.fan.i); if (!d) return false;

  const THREE = T(), guide = d.kind === 'guide', th = guide ? .035 : .012, st = sl && sl.tex ? sl.tex : null, ready = !!(st && st.userData.state === 'ok'), ph = ready ? st : BSM.movies.placeholderTex(d);
  if (st && st.userData.url) st.userData.refs = (st.userData.refs || 0) + 1;
  const edge = new THREE.MeshStandardMaterial({ color: 0xece6d8, roughness: .9 }), backM = new THREE.MeshStandardMaterial({ color: 0xd9d2c4, roughness: .7 });
  const front = new THREE.MeshStandardMaterial({ map: ph, roughness: .45, emissive: 0xffffff, emissiveMap: ph, emissiveIntensity: .38 });
  const m = new THREE.Mesh(new THREE.BoxGeometry(BSM.shelfart.RACK_W, BSM.shelfart.RACK_H, th), [edge, edge, edge, edge, front, backM]); m.castShadow = true;
  const h0 = ST.fan.it.mesh.userData.home; m.position.set(h0.x, h0.y, h0.z); m.userData = { home: { x: h0.x, y: h0.y, z: h0.z }, lift: 0, p: 0 };
  ST.rows[ST.fan.it.ri].group.add(m);

  let bag = null; if (BSM.delivery.libSealed(d)) { bag = new THREE.Mesh(guide ? ST.rack.bagG : ST.rack.bagM, BSM.delivery.bagMat()); bag.position.y = BSM.shelfart.RACK_H * .025; bag.renderOrder = 3; bag.userData.keepMat = true; m.add(bag); }
  const it = { d, mesh: m, ri: ST.fan.it.ri, k: -1, front, backM, ph, tex: st && !ready && st.userData.url ? st : null, coverOn: true, temp: true, ownTex: !ready, bag, fanI: ST.fan.i };
  if (it.tex) { const t = it.tex; BSM.room.whenLoaded(t, () => { if (it.tex !== t || !ST.rack || !ST.rack.items.includes(it)) return; front.map = front.emissiveMap = t; front.needsUpdate = true; }, () => {}); }
  ST.rack.items.push(it); ST.fan.group.visible = false;
  ST.libHeld = it; ST.hold = { rx: 0, ry: 0, trx: -4, try: 0 }; ST.handZoomT = 1; snd('lift');
  if (!sl || !sl.tex) { if (ST.hooks.libCover) { const f = ST.fan; Promise.resolve(ST.hooks.libCover(d)).then(url => { if (!url || ST.libHeld !== it || ST.fan !== f) return; const t = BSM.room.loadTex(url, 'front'); it.tex = t; BSM.room.whenLoaded(t, () => { if (it.tex !== t) return; front.map = front.emissiveMap = t; front.needsUpdate = true; }, () => {}); }, () => {}); } }
  if (ST.hooks.libBack) { const gen = ST.wallGen; Promise.resolve(ST.hooks.libBack(d)).then(url => { if (!url || gen !== ST.wallGen || ST.libHeld !== it || it.backTex) return; const t = BSM.room.loadTex(url, 'back'); it.backTex = t; BSM.room.whenLoaded(t, () => { if (it.backTex !== t) return; backM.map = t; backM.color.set(0xffffff); backM.needsUpdate = true; }, () => {}); }, () => {}); }
  ST.hooks.onSelect && ST.hooks.onSelect(current());
  return true;
}
function dropTemp(it) {
  if (it.bag) { if (ST.libPullBag === it.bag) { ST.libPullBag = null; ST.libPull = 0; } if (it.bag.material !== ST.bagM0) { try { it.bag.material.dispose(); } catch {} } }

  if (ST.fan && !BSM.delivery.libSealed(it.d)) { const sl = ST.fan.slots.get(it.fanI); if (sl && sl.bag) { if (ST.libPullBag === sl.bag) { ST.libPullBag = null; ST.libPull = 0; } sl.mesh.remove(sl.bag); sl.bag = null; } }
  for (let i = ST.unwraps.length - 1; i >= 0; i--) if (ST.unwraps[i].b === it.mesh) { try { ST.unwraps[i].sl.material.dispose(); } catch {} ST.unwraps.splice(i, 1); }
  if (ST.shim && ST.shim.box === it.mesh) BSM.delivery.endShim(); if (ST.sparks && ST.sparks.parent === it.mesh) { try { it.mesh.remove(ST.sparks); ST.sparks.geometry.dispose(); } catch {} ST.sparks = null; }
  try { if (it.mesh.parent) it.mesh.parent.remove(it.mesh); it.mesh.geometry.dispose(); [it.front, it.backM].forEach(mt => { try { mt.dispose(); } catch {} }); it.mesh.material[0].dispose(); } catch {}
  if (it.tex) BSM.room.freeMap(it.tex); if (it.backTex) BSM.room.freeMap(it.backTex); if (it.ownTex && it.ph) { try { it.ph.dispose(); } catch {} } else if (it.ph && it.ph.userData.url) BSM.room.freeMap(it.ph);
  if (ST.rack) { const k = ST.rack.items.indexOf(it); if (k >= 0) ST.rack.items.splice(k, 1); }
  if (ST.fan) ST.fan.group.visible = true;
}
ST.fan=null;;
function openFan(it) {
  const THREE = T(), n = it.box.issues.length;
  ST.fan = { it, n, i: n - 1, cur: n - 1, k: 0, closing: false, slots: new Map(), geo: new THREE.PlaneGeometry(BSM.shelfart.RACK_W, BSM.shelfart.RACK_H), bagGeo: new THREE.PlaneGeometry(BSM.shelfart.RACK_W * 1.035, BSM.shelfart.RACK_H * 1.05), gen: ST.wallGen, group: new THREE.Group() };
  ST.rows[it.ri].group.add(ST.fan.group); snd('lift'); ST.handZoomT = 1; ST.libHeld = null;
}
function fanSlot(idx) {
  let sl = ST.fan.slots.get(idx); if (sl) return sl;
  const THREE = T(), d = ST.fan.it.box.issues[idx], ph = BSM.movies.placeholderTex(d);
  const mat = new THREE.MeshStandardMaterial({ map: ph, roughness: .45, emissive: 0xffffff, emissiveMap: ph, emissiveIntensity: .34 });
  const mesh = new THREE.Mesh(ST.fan.geo, mat); mesh.castShadow = false; ST.fan.group.add(mesh);
  let bag = null; if (BSM.delivery.libSealed(d)) { bag = new THREE.Mesh(ST.fan.bagGeo, BSM.delivery.bagMat()); bag.position.set(0, BSM.shelfart.RACK_H * .025, .004); bag.renderOrder = 3; mesh.add(bag); }
  sl = { mesh, mat, ph, tex: null, bag, d }; ST.fan.slots.set(idx, sl);
  if (ST.hooks.libCover) { const f = ST.fan; Promise.resolve(ST.hooks.libCover(d)).then(url => { if (!url || ST.fan !== f || f.slots.get(idx) !== sl || sl.tex) return; const t = BSM.room.loadTex(url, 'front'); sl.tex = t;
    BSM.room.whenLoaded(t, () => { if (sl.tex !== t || ST.fan !== f) return; mat.map = mat.emissiveMap = t; mat.needsUpdate = true; }, () => {}); }, () => {}); }
  return sl;
}
function dropFanSlot(idx) { const sl = ST.fan.slots.get(idx); if (!sl) return; if (sl.bag && ST.libPullBag === sl.bag) { ST.libPullBag = null; ST.libPull = 0; } for (let i = ST.unwraps.length - 1; i >= 0; i--) if (ST.unwraps[i].b === sl.mesh) { try { ST.unwraps[i].sl.material.dispose(); } catch {} ST.unwraps.splice(i, 1); } if (ST.shim && ST.shim.box === sl.mesh) BSM.delivery.endShim(); if (ST.sparks && ST.sparks.parent === sl.mesh) { try { sl.mesh.remove(ST.sparks); ST.sparks.geometry.dispose(); } catch {} ST.sparks = null; } ST.fan.group.remove(sl.mesh); sl.mat.dispose(); BSM.room.freeMap(sl.ph); if (sl.tex) BSM.room.freeMap(sl.tex); ST.fan.slots.delete(idx); }
function closeFan(now) { if (!ST.fan) return; if (!now) { ST.fan.closing = true; snd('slideBack'); return; } try { [...ST.fan.slots.keys()].forEach(dropFanSlot); if (ST.fan.group.parent) ST.fan.group.parent.remove(ST.fan.group); ST.fan.geo.dispose(); ST.fan.bagGeo.dispose(); } catch {} ST.fan = null; }
ST.holdA=false;;
function fanStep(d) { if (!ST.fan || ST.fan.closing || ST.libPull > 0 || ST.holdA || (ST.libHeld && ST.libHeld.temp)) return;  const ni = Math.max(0, Math.min(ST.fan.n - 1, ST.fan.i + d)); if (ni === ST.fan.i) { snd('toast'); return; } ST.fan.i = ni; snd('page'); ST.hooks.onSelect && ST.hooks.onSelect(current()); }
function fanJump(dir) { if (!ST.fan || ST.fan.closing || ST.libPull > 0 || ST.holdA || (ST.libHeld && ST.libHeld.temp)) return; const ys = ST.fan.it.box.years, y0 = ys[ST.fan.i]; let ni = ST.fan.i;
  if (y0 && ys.some(Boolean)) { if (dir > 0) { while (ni < ST.fan.n - 1 && ys[ni] <= y0) ni++; } else if (ni > 0 && ys[ni - 1] === y0) { while (ni > 0 && ys[ni - 1] === y0) ni--; } else { while (ni > 0 && (ys[ni] >= y0 || !ys[ni])) ni--; const y1 = ys[ni]; while (ni > 0 && ys[ni - 1] === y1) ni--; } }
  else ni = Math.max(0, Math.min(ST.fan.n - 1, ni + dir * 10));
  if (ni === ST.fan.i) { snd('toast'); return; } ST.fan.i = ni; snd('flip'); ST.hooks.onSelect && ST.hooks.onSelect(current()); }
function stepFan(dt) {
  if (!ST.fan) return; const f = ST.fan, home = f.it.mesh.userData.home;
  f.k = BSM.reader.sm(f.k, f.closing ? 0 : 1, 1 - Math.exp(-dt * (f.closing ? 7 : 4.5))); if (f.closing && f.k < .02) { closeFan(true); ST.hooks.onSelect && ST.hooks.onSelect(current()); return; }
  f.cur = BSM.reader.sm(f.cur, f.i, 1 - Math.exp(-dt * 11)); if (Math.abs(f.cur - f.i) < 1e-3) f.cur = f.i;
  const c = Math.round(f.cur), lo = Math.max(0, c - 5), hi = Math.min(f.n - 1, c + 5);
  [...f.slots.keys()].forEach(idx => { if (idx < lo - 1 || idx > hi + 1) dropFanSlot(idx); });
  const cx = home.x, cy = home.y + .3, cz = home.z + 1.55, bx = home.x, by = home.y + BSM.shelfart.RACK_H * .1, bz = home.z - .05;
  for (let idx = lo; idx <= hi; idx++) {
    const sl = fanSlot(idx), o = idx - f.cur, a = Math.max(-1, Math.min(1, o)), far = o - a;
    const ke = BSM.reader.ss(Math.max(0, Math.min(1, f.k * 1.5 - Math.abs(o) * .09)));
    const x = cx + a * BSM.shelfart.RACK_W * .66 + far * BSM.shelfart.RACK_W * .24, y = cy - Math.abs(a) * .02, z = cz - Math.abs(a) * .42 - Math.abs(far) * .05;
    sl.mesh.position.set(BSM.reader.sm(bx, x, ke), BSM.reader.sm(by, y, ke), BSM.reader.sm(bz, z, ke));
    sl.mesh.rotation.set(-12 * DEG * (1 - ke), -a * 60 * DEG * ke, 0);
    const sc = (1 + .06 * (1 - Math.abs(a))) * (.85 + .15 * ke); sl.mesh.scale.set(sc, sc, 1);
    sl.mesh.renderOrder = 10 - Math.abs(Math.round(o)); sl.mesh.visible = ke > .01;
  }
}
ST.libPending=null;;
const libBusy = () => !!(ST.libHeld || ST.fan || ST.reader || (ST.rack && ST.rack.items.some(it => (it.mesh.userData.lift || 0) > 0)));
function setLibrary(list) { if (!ST.active || !ST.rows.length) return; if (libBusy()) { ST.libPending = list || []; return; } ST.libPending = null; ST.lastLib = list || []; const was = BSM.shelfart.rackItem(), wasTv = ST.wide && BSM.shelfart.isTvSel(ST.wideSel); buildRack(list); buildTV(); let r = ST.rows[ST.rowI]; if (r && ST.colI > r.boxes.length) ST.colI = Math.min(ST.colI, r.boxes.length + BSM.shelfart.rackLen(ST.rowI));
  if (was && was.d && was.d.id != null && ST.rack) { const id = was.d.id; for (let ri = 0; ri < ST.rows.length; ri++) { const k = (ST.rack.byRow[ri] || []).findIndex(it => it.d && it.d.id === id); if (k >= 0) { if (ri !== ST.rowI && !ST.wide) { ST.rowI = ri; r = ST.rows[ri]; } if (ri === ST.rowI) ST.colI = r.boxes.length + 1 + k; break; } } }
  if (was && !BSM.shelfart.rackItem()) ST.colI = r.boxes.length; if (ST.wide) ST.wideSel = wasTv ? BSM.shelfart.wideCount() - 1 : Math.max(0, Math.min(ST.wideSel, BSM.shelfart.wideCount() - 1)); ST.hooks.onSelect && ST.hooks.onSelect(current()); }
function current() { const r = ST.rows[ST.rowI]; if (!r) return null; if (ST.tvView && ST.tv) return { tv: { meta: ST.tv.meta, mode: ST.tv.mode, card: ST.tv.card, ch: ST.room.tvCh || 'ads' }, row: r }; if (ST.wide && ST.tv && BSM.shelfart.isTvSel(ST.wideSel) && !ST.delivery) return { wide: { label: 'Retro TV', sub: TV_CH[ST.room.tvCh] || TV_CH.ads, tv: true, on: !!ST.tv.power }, row: r }; if (ST.delivery) return { delivery: { n: ST.delivery.n, crate: ST.delivery.crate, shelf: BSM.delivery.dvShelf(ST.delivery.list), open: !!ST.delivery.open, waiting: !ST.delivery.shown }, parcel: ST.delivery.shown && !ST.delivery.open, crate: ST.delivery.crate && !ST.delivery.open ? ST.delivery.n : 0, row: r }; if (ST.wide && ST.wideSel < BSM.shelfart.wideCount()) { const b = BSM.shelfart.wideBox(ST.wideSel); return { wide: { label: b.label, sub: b.sub, rack: ST.wideSel >= ST.rows.length, kind: ST.wideSel >= ST.rows.length ? (ST.rack.units[ST.wideSel - ST.rows.length].movie ? 'movie' : ST.rack.units[ST.wideSel - ST.rows.length].guide ? 'guide' : 'magazine') : null, empty: ST.wideSel >= ST.rows.length && !ST.rack.units[ST.wideSel - ST.rows.length].n }, row: r }; } if (ST.libHeld && ST.libHeld.temp) return { lib: ST.libHeld.d, row: ST.rows[ST.libHeld.ri] || r }; if (ST.fan && !ST.fan.closing) return { lib: ST.fan.it.box.issues[ST.fan.i], fan: { i: ST.fan.i, n: ST.fan.n, series: ST.fan.it.box.series, year: ST.fan.it.box.years[ST.fan.i] || 0 }, row: ST.rows[ST.fan.it.ri] || r }; if (ST.colI > r.boxes.length) { const it = BSM.shelfart.rackItem(); if (it) return it.box ? { lib: it.d, stack: { series: it.box.series, n: it.box.issues.length, years: BSM.movies.yearSpan(it.box.years), guide: it.d.kind === 'guide' }, row: r } : { lib: it.d, row: r }; } if (ST.colI >= r.boxes.length) return { console: true, row: r }; const bx = r.boxes[ST.colI]; return { game: bx.userData.g, sealed: !!bx.userData.sleeve, row: r }; }
BSM.tv={CRT_FRAG,TV_CH,TV_SZ,buildRack,buildTV,closeFan,current,disposeTV,disposeTvMats,dropFanSlot,dropTemp,fanJump,fanLift,fanSlot,fanStep,libBusy,liftLib,mergeParts,openFan,rackCovers,setLibrary,stepFan,stepTV,tvBox,tvCard,tvDims,tvDrawCard,tvGap,tvLed,tvMats,tvOff,tvPeekView,tvPower,tvSet,tvShow,tvSide,tvStatic,tvStopVideo,tvView0,tvVolume,watchTv};
})();
