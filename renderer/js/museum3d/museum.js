(function(){
"use strict";
const BSM=window.BSM=window.BSM||{};
const ST=BSM.S={};
const T = () => window.BS3D && window.BS3D.THREE;
const DEG = Math.PI / 180;
ST.renderer=undefined;
ST.scene=undefined;
ST.camera=undefined;
ST.canvas=undefined;
ST.env=undefined;
ST.wall=undefined;
ST.raf=0;
ST.active=false;
ST.failed=false;
ST.paused=false;
ST.fillL=null;;
const pauseWhy = new Set();
ST.rows=[];
ST.rowI=0;
ST.colI=0;
ST.hooks={};
ST.tex=new Map();
ST.camP={ x: 0, y: 0, z: 8 };
ST.lastT=0;
ST.seen=new Set();;
ST.spot=null;
ST.spotAt=null;
ST.spotK=0;
ST.wide=false;;
const LIGHTS = {
  gallery: { name: 'Classic', lamp: 0xffe0b0, lampI: 16, env: 1, spot: 0xfff1dc, spotI: 5, hue: 0, fill: .28, beam: .07, amb: .12, ambC: 0xaab0c8, moon: .25, rimL: 0xbfd2ff, rimR: 0xbfd2ff, rim: .22, bg: 0x05060a, exp: .95, wash: 1, strip: 1, caseGlow: 1, tvGlow: 1 },
  daylight: { name: 'Daylight', lamp: 0xf4f7ff, lampI: 13, env: 2.6, spot: 0xffffff, spotI: 3, hue: 0, fill: .3, beam: .03, amb: .55, ambC: 0xe4ecff, moon: 1.1, rimL: 0xf2f6ff, rimR: 0xfff4e0, rim: .45, bg: 0x2a3140, exp: 1.08, wash: .5, strip: .6, caseGlow: 1.1, tvGlow: .45 },
  night: { name: 'Evening', lamp: 0xffa860, lampI: 11, env: .4, spot: 0xffd6a0, spotI: 7, hue: 0, fill: .36, beam: .13, amb: .05, ambC: 0x6a5a8a, moon: .2, rimL: 0x5a6cff, rimR: 0xff8a40, rim: .5, bg: 0x0b0612, exp: .95, wash: 1.3, strip: 1, caseGlow: .9, tvGlow: 1.4 },
  neon: { name: 'Neon night', lamp: 0xffffff, lampI: 10, env: .3, spot: 0xffffff, spotI: 4, hue: 1, fill: .3, beam: 0, amb: .04, ambC: 0x7a50ff, moon: .08, rimL: 0xff2fb4, rimR: 0x22d8ff, rim: 1.6, bg: 0x0a0320, exp: 1, wash: 0, strip: 0, caseGlow: 1, tvGlow: 1.6 },
  spotlit: { name: 'Spotlit gallery', lamp: 0xfff0d6, lampI: 26, env: .3, spot: 0xffffff, spotI: 10, hue: 0, fill: .14, beam: .22, amb: .03, ambC: 0xaab0c8, moon: .05, rimL: 0xbfd2ff, rimR: 0xbfd2ff, rim: .06, bg: 0x020203, exp: 1, wash: .3, strip: .4, caseGlow: .5, tvGlow: 1 },
  lightsout: { name: 'Lights out', lamp: 0xffd0a0, lampI: 0, env: .05, spot: 0xffe8cc, spotI: 1.4, hue: 0, fill: .1, beam: 0, amb: .012, ambC: 0x6070a0, moon: .02, rimL: 0x4050a0, rimR: 0x4050a0, rim: .04, bg: 0x010102, exp: 1, wash: 1.7, strip: 1.5, caseGlow: 1.9, tvGlow: 2.4 }
};
const LCOL = ['lamp', 'spot', 'ambC', 'rimL', 'rimR', 'bg'], LNUM = Object.keys(LIGHTS.gallery).filter(k => k !== 'name' && !LCOL.includes(k));
ST.light=null;
ST.lightId='gallery';
ST.lightFrom=null;
ST.lightK=1;
ST.ambL=null;
ST.moonL=null;
ST.rimLs=[];;
const sceneCols = new Map();
function sceneAt(id) { const THREE = T(), s = LIGHTS[id] || LIGHTS.gallery; if (!sceneCols.has(id)) { const c = {}; LCOL.forEach(k => { c[k] = new THREE.Color(s[k]); }); sceneCols.set(id, c); } return sceneCols.get(id); }
function lightCopy(id) { const s = LIGHTS[id] || LIGHTS.gallery, o = { name: s.name }; LNUM.forEach(k => { o[k] = s[k]; }); const c = sceneAt(id); LCOL.forEach(k => { o[k] = c[k].clone(); }); return o; }
function setLighting(id) {
  const was = ST.lightId; ST.lightId = LIGHTS[id] ? id : 'gallery'; const name = LIGHTS[ST.lightId].name; if (!T()) return name; if (ST.light && was === ST.lightId) return name;

  if (!ST.light || !ST.active || !ST.rows.length) { ST.light = lightCopy(ST.lightId); ST.lightFrom = null; ST.lightK = 1; applyLight(); applyAtmos(); return name; }
  const f = { name: ST.light.name }; LNUM.forEach(k => { f[k] = ST.light[k]; }); LCOL.forEach(k => { f[k] = ST.light[k].clone(); }); ST.lightFrom = f; ST.lightK = 0; ST.light.name = name; return name;
}
function stepLight(dt) {
  if (!ST.lightFrom) return; ST.lightK = Math.min(1, ST.lightK + dt / (BSM.reader.reducedMo() ? .35 : 1.4)); const e = BSM.reader.ss(ST.lightK), to = LIGHTS[ST.lightId], tc = sceneAt(ST.lightId);
  LNUM.forEach(k => { ST.light[k] = ST.lightFrom[k] + (to[k] - ST.lightFrom[k]) * e; }); LCOL.forEach(k => { ST.light[k].copy(ST.lightFrom[k]).lerp(tc[k], e); });
  applyLight(); applyAtmos(); if (ST.lightK >= 1) ST.lightFrom = null;
}
const AMB_LIFT = () => (window.bsPlatform && window.bsPlatform.os === 'android' ? 1.45 : 1);
function applyAtmos() { if (!ST.light || !ST.scene) return; if (ST.ambL) { ST.ambL.color.copy(ST.light.ambC); ST.ambL.intensity = ST.light.amb * AMB_LIFT(); } if (ST.moonL) ST.moonL.intensity = ST.light.moon; ST.rimLs.forEach((r, i) => { r.color.copy(i ? ST.light.rimR : ST.light.rimL); r.intensity = ST.light.rim; });
  if (ST.scene.background && ST.scene.background.isColor) ST.scene.background.copy(ST.light.bg); if (ST.scene.fog) ST.scene.fog.color.copy(ST.light.bg); if (ST.renderer) ST.renderer.toneMappingExposure = ST.light.exp; }
const LAMP = () => ST.light.lampI * (ST.room ? ST.room.bright : 1);
const WARM = [0xffa45c, 0xc8dcff].map(h => ({ h, c: null }));
function warmTint(c) { const THREE = T(), w = ST.room ? ST.room.warmth : 0; WARM.forEach(x => { if (!x.c) x.c = new THREE.Color(x.h); }); if (w > 0) c.lerp(WARM[0].c, w * .45); else if (w < 0) c.lerp(WARM[1].c, -w * .55); return c; }
function applyLight() {
  const THREE = T(); if (!THREE || !ST.light) return;

  ST.rows.forEach(rw => { const lc = rw.lc || (rw.lc = new THREE.Color()); lc.copy(ST.light.lamp); if (ST.light.hue > 0 && rw.style && rw.style.glow) { const gc = rw.gc || (rw.gc = new THREE.Color(rw.style.glow).lerp(new THREE.Color(0xffffff), .06)); lc.lerp(gc, ST.light.hue); } warmTint(lc);
    rw.lamp.color.copy(lc); if (rw.strip) rw.strip.material.color.copy(lc).multiplyScalar(1.2 * Math.max(1, ST.light.strip)); if (rw.wash) rw.wash.material.color.copy(lc); if (rw.bulb) rw.bulb.material.emissive.copy(lc); if (rw.bulbs) rw.bulbs.forEach(b => b.mesh.material.emissive.copy(lc)); if (!ST.intro.on && rw.lampOn >= 1) rw.lamp.intensity = LAMP();
    if (rw.led) { rw.led.visible = ST.light.hue > .01; rw.led.children.forEach(m => { m.material.opacity = Math.min(1, ST.light.hue); }); } if (rw.fixture) rw.fixture.visible = false; });
  if (ST.spot) ST.spot.color.copy(warmTint(sceneTmp(ST.light.spot)));
}
const sceneTmp = col => { const THREE = T(); return (sceneTmp.c || (sceneTmp.c = new THREE.Color())).copy(col); };
ST.wallW=6;
ST.wallH=4;
ST.holding=null;
ST.heldCase=null;
ST.hold={ rx: 0, ry: 0, trx: 0, try: 0 };
ST.lastInput=0;
ST.shadowRow=-1;;
ST.intro={ on: false, t: 0, len: 0 };
ST.work=[];
ST.card=null;
ST.dust=[];;
const H = 1, ROW = 1.34, DEPTH = .8;
const snd = n => { try { ST.hooks.onSound && ST.hooks.onSound(n); } catch {} };
const cardKeys = () => { let w = ''; try { w = ST.hooks.okWord ? String(ST.hooks.okWord() || '') : ''; } catch {} return w ? `${w}  pick up · again to open` : 'pick it up to open it'; };
const SV = {}, sv = k => SV[k] || (SV[k] = new (T().Vector3)());
function available() { return !ST.failed && !!T(); }
BSM.core={AMB_LIFT,DEG,DEPTH,H,LAMP,LCOL,LIGHTS,LNUM,ROW,SV,T,WARM,applyAtmos,applyLight,available,cardKeys,lightCopy,pauseWhy,sceneAt,sceneCols,sceneTmp,setLighting,snd,stepLight,sv,warmTint};
})();
