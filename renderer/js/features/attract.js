(function(){
"use strict";
const BS=window.BS,S=BS.S;
const {api,app,play_}=BS.core;
function museumBack(){if(Museum.back()){play_("back");BS.museumUi.renderMusHints();BS.bridge.bsSelectSoon();return}BS.museumUi.closeMuseum()}
S.musHeld={dir:0,t0:0,tl:0};;
function stickDZ(x,y,dz=.28){const m=Math.hypot(x,y);if(m<dz)return [0,0];const k=Math.min(1,(m-dz)/(1-dz)),e=k*k;return [x/m*e,y/m*e]}
function museumPad(gp,t,B,ax){
  if(BS.museumRoom.rdr.open){BS.museumRoom.rdrPad(gp,t,B,ax);return}
  if(BS.tv.tvS.guide){const v=(B(13)||ax[1]>.55)?1:(B(12)||ax[1]<-.55)?-1:0,h=(B(15)||ax[0]>.7)?1:(B(14)||ax[0]<-.7)?-1:0;if(v){if(v!==S.musHeld.tg){S.musHeld.tg=v;S.musHeld.tgt=t;BS.tv.tvGuideMove(v)}else if(t-S.musHeld.tgt>(t-S.musHeld.tg0>900?70:140)){S.musHeld.tgt=t;BS.tv.tvGuideMove(v)}}else{S.musHeld.tg=0;S.musHeld.tg0=t}
    if(h&&h!==S.musHeld.tgh)BS.tv.tvGuideTab(h);S.musHeld.tgh=h; BS.gamepad.edge(gp,4,()=>BS.tv.tvGuideTab(-1));BS.gamepad.edge(gp,5,()=>BS.tv.tvGuideTab(1));BS.gamepad.edge(gp,0,()=>BS.tv.tvGuidePick());BS.gamepad.edge(gp,2,()=>BS.tv.tvGuideFav());BS.gamepad.edge(gp,1,()=>BS.tv.tvGuideClose());BS.gamepad.edge(gp,3,()=>BS.tv.tvGuideClose());return}
  if(S.musFind.open){const h=(B(15)||ax[0]>.55)?1:(B(14)||ax[0]<-.55)?-1:0,v=(B(13)||ax[1]>.55)?1:(B(12)||ax[1]<-.55)?-1:0,k=Math.abs(ax[1])>Math.abs(ax[0])&&v||!h?(v?(v>0?"down":"up"):null):(h>0?"right":"left");

    if(k){if(k!==S.musHeld.mk){S.musHeld.mk=k;S.musHeld.mt0=t;S.musHeld.mtl=t;BS.museumRoom.musFindKey(k)}else{const since=t-S.musHeld.mt0,gap=since>1200?70:110;if(since>340&&t-S.musHeld.mtl>gap){S.musHeld.mtl=t;BS.museumRoom.musFindKey(k)}}}else S.musHeld.mk=null;
    const ry=gp.axes[3]||0;if(Math.abs(ry)>.18){const dt=Math.min(50,t-(S.musHeld.st||t));BS.museumRoom.musFindScroll(Math.sign(ry)*Math.pow((Math.abs(ry)-.18)/.82,1.6)*1.6*dt)}S.musHeld.st=t;
    BS.gamepad.edge(gp,4,()=>BS.museumRoom.musFindSection(-1));BS.gamepad.edge(gp,5,()=>BS.museumRoom.musFindSection(1));
    BS.gamepad.edge(gp,0,()=>BS.museumRoom.musFindKey("ok"));BS.gamepad.edge(gp,1,()=>BS.museumRoom.musFindKey("back"));BS.gamepad.edge(gp,2,()=>BS.museumRoom.musFindKey("back"));return}

  if(BS.museumRoom.musAdd.open){const v=(B(13)||ax[1]>.6)?1:(B(12)||ax[1]<-.6)?-1:0,k=v?(v>0?"down":"up"):null;if(k&&k!==S.musHeld.ak)BS.museumRoom.musAddKey(k);S.musHeld.ak=k;BS.gamepad.edge(gp,0,()=>BS.museumRoom.musAddKey("ok"));BS.gamepad.edge(gp,1,()=>BS.museumRoom.musAddKey("back"));return}

  if(S.musRoom.open){const h=(B(15)||ax[0]>.55)?1:(B(14)||ax[0]<-.55)?-1:0,v=(B(13)||ax[1]>.6)?1:(B(12)||ax[1]<-.6)?-1:0,k=h?(h>0?"right":"left"):v?(v>0?"down":"up"):null;
    if(k&&k!==S.musHeld.rk)BS.museumRoom.musRoomKey(k);S.musHeld.rk=k;BS.gamepad.edge(gp,0,()=>BS.museumRoom.musRoomKey("ok"));BS.gamepad.edge(gp,1,()=>BS.museumRoom.musRoomKey("back"));BS.gamepad.edge(gp,9,()=>BS.museumRoom.musRoomClose());BS.gamepad.edge(gp,3,()=>BS.museumRoom.musRoomClose());return}
  if(S.musFit.open){const h=(B(15)||ax[0]>.55)?1:(B(14)||ax[0]<-.55)?-1:0,v=(B(13)||ax[1]>.6)?1:(B(12)||ax[1]<-.6)?-1:0,k=h?(h>0?"right":"left"):v?(v>0?"down":"up"):null;
    if(k&&k!==S.musHeld.fk)BS.museumRoom.musFitKey(k);S.musHeld.fk=k;BS.gamepad.edge(gp,0,()=>BS.museumRoom.musFitKey("ok"));BS.gamepad.edge(gp,1,()=>BS.museumRoom.musFitKey("back"));BS.gamepad.edge(gp,2,()=>BS.museumRoom.musFitClose());BS.gamepad.edge(gp,9,()=>BS.museumRoom.musFitClose());return}
  BS.gamepad.edge(gp,9,()=>BS.museumRoom.musRoomOpen());
  const h=(B(15)||ax[0]>.55)?1:(B(14)||ax[0]<-.55)?-1:0,v=(B(13)||ax[1]>.6)?1:(B(12)||ax[1]<-.6)?-1:0;
  const tv=b=>{const x=gp.buttons[b];return x?Math.max(x.value||0,x.pressed?1:0):0},tz=(tv(7)>.45?1:0)-(tv(6)>.45?1:0);
  if(tz&&(BS.museumUi.musReading()||Museum.isHolding())){if(tz!==S.musHeld.tz||t-(S.musHeld.tzT||0)>170){S.musHeld.tzT=t;BS.museumUi.musReading()?Museum.readerZoom(tz):Museum.zoomHand(tz)}}
  S.musHeld.tz=tz;
  if(BS.museumUi.musReading()){if(h&&h!==S.musHeld.rh)Museum.turnPage(h);S.musHeld.rh=h;if(v&&v!==S.musHeld.rv)Museum.readerZoom(-v);S.musHeld.rv=v;const ry=ax[3]||0;if(Math.abs(ry)>.2)Museum.readerPan(ry*.03*S.padF);BS.tv.renderMusHintsSoon()}
  else if(Museum.isHolding()){const rx=ax[2]||0,ry=ax[3]||0;if(Math.abs(rx)>.15||Math.abs(ry)>.15){Museum.turn(rx*Math.abs(rx)*2.4*S.padF,-ry*Math.abs(ry)*1.4*S.padF);S.musHeld.turning=true}else if(S.musHeld.turning){S.musHeld.turning=false;Museum.release()}
    const dh=B(15)?1:B(14)?-1:0,dv=B(13)?1:B(12)?-1:0;if(dh&&!S.musHeld.h)Museum.turn(dh*90,0);S.musHeld.h=dh;if(dv&&dv!==S.musHeld.zv)Museum.zoomHand(-dv);S.musHeld.zv=dv;
    if(Museum.isHoldingCase()){const [sx,sy]=stickDZ(ax[0]||0,ax[1]||0);Museum.leanHand(sx,-sy)}}
  else{
    const d=h||v*4;if(d){if(d!==S.musHeld.dir){Object.assign(S.musHeld,{dir:d,t0:t,tl:t});Museum.move(h,v)}else{const f=S.scrollCfg.f,since=t-S.musHeld.t0,gap=(since>1400*f?60:since>700*f?90:130)*f;if(since>320*f&&t-S.musHeld.tl>gap&&h){S.musHeld.tl=t;Museum.move(h,0)}}}else S.musHeld.dir=0;
  }
  BS.gamepad.edge(gp,4,()=>Museum.jump(-10));BS.gamepad.edge(gp,5,()=>Museum.jump(10));BS.gamepad.edge(gp,3,()=>BS.tv.museumY());BS.gamepad.edge(gp,2,()=>BS.museumUi.museumX());if(B(0)&&BS.tv.musHoldable()){if(!S.musHoldT&&!S.musHeld.a)BS.tv.musHoldBegin()}else if(S.musHoldT&&S.musHeld.a&&!B(0))BS.tv.musHoldEnd(false);BS.gamepad.edge(gp,0,()=>{if(!BS.tv.musHoldable())BS.museumUi.museumActivate()});S.musHeld.a=B(0);BS.gamepad.edge(gp,1,()=>museumBack());
}
S.attract=false;
S.attractT=0;
S.attractDir=1;;
function attractOn(){return !(S.cfgInfo&&S.cfgInfo.config.ui.attract===false)}
S.attractHeld=null;;
function attractCheck(){
  if(S.attract||!attractOn())return;
  const mins=(S.cfgInfo&&+S.cfgInfo.config.ui.attractMinutes)||3;if(performance.now()-S.lastInputAt<=mins*60000)return;

  const why=S.dimOn?"the screen is dimmed":BS.qm.qm.open?"the quick menu is open":S.mode!=="browse"?"not on the shelf ("+S.mode+")":S.slots.length<2?"fewer than two boxes":document.hidden?"the window is hidden":window.BS_TOUR&&BS_TOUR.on()?"the tour is on":"";
  if(why){if(S.attractHeld!==S.lastInputAt){S.attractHeld=S.lastInputAt;try{api.log&&api.log(`attract mode: waiting, ${why}`)}catch{}}return}
  {S.attract=true;app.classList.add("attract");S.attractT=setTimeout(attractStep,2200);try{api.log&&api.log(`attract mode: started after ${mins} min idle (pace ${attractPace()}, ${attractWander()?"wanders":"stays on this shelf"}${document.hasFocus()?"":", window not focused"})`)}catch{}}
}
const ATTRACT_MS={slow:7000,normal:4200,fast:2500};
function attractPace(){const p=S.cfgInfo&&S.cfgInfo.config.ui.attractPace;return ATTRACT_MS[p]?p:"normal"}
function attractWander(){return !(S.cfgInfo&&S.cfgInfo.config.ui.attractWander===false)}
function attractStep(){
  if(!S.attract||S.dimOn)return;


  if(S.mode!=="browse"||document.hidden){S.attractT=setTimeout(attractStep,4000);return}
  const n=S.slots.length,ms=ATTRACT_MS[attractPace()];
  if(S.sel+S.attractDir>=n||S.sel+S.attractDir<0){
    S.attractDir=-S.attractDir;

    if(attractWander()&&S.shelves.length>1&&Math.random()<.6){S.attractDir=1;BS.nav.sysStep(1); S.attractT=setTimeout(attractStep,ms+1000);return}
  }
  BS.nav.go(S.sel+S.attractDir);S.attractT=setTimeout(attractStep,ms);
}
function wake(){S.lastInputAt=performance.now();if(!S.attract)return;S.attract=false;clearTimeout(S.attractT);app.classList.remove("attract")}
setInterval(attractCheck,5000);
const warmStart=performance.now();
(function warmLater(){setTimeout(()=>{const go0=()=>{if(S.mode!=="browse")return warmLater();if(app.classList.contains("covers-wait")||performance.now()-warmStart<6000)return warmLater(); if(performance.now()-S.lastInputAt<2500&&performance.now()-warmStart<30000)return warmLater(); const go=()=>{if(S.mode!=="browse")return warmLater();BS.boot.bootMark("warm");let w=null;try{w=Museum.warm()}catch{}Promise.resolve(w).catch(()=>{}).then(()=>{BS.boot.bootMark("warm-done");return preloadModels()})};window.requestIdleCallback?requestIdleCallback(go,{timeout:3000}):go()};if(window.BS_LOAD&&!(window.Museum&&Museum.available()))window.BS_LOAD.threeD().then(go0).catch(go0);else go0()},2500)})();
const idleNow=()=>S.mode==="browse"&&performance.now()-S.lastInputAt>1200&&!document.hidden;
const notInGame=()=>S.mode!=="launch"&&S.mode!=="boot"&&!document.hidden;
S.modelOptBusy=false;;
const modelOptTried=new Set();
async function optimizeModels(){
  if(S.modelOptBusy||!api.saveOptimizedModel)return;const todo=[];for(const [id,t] of Object.entries(S.themes||{}))(t.heavy||[]).forEach(k=>t[k]&&!modelOptTried.has(t[k])&&todo.push([id,k,t[k]]));if(!todo.length)return;
  S.modelOptBusy=true;let done=0;
  try{for(const [id,k,url] of todo){modelOptTried.add(url);
    let fails={};try{fails=JSON.parse(localStorage.getItem("model-opt-fail")||"{}")}catch{}if(fails[url]&&Date.now()-fails[url]<864e5)continue;
    while(!notInGame())await BS.pickers.wait(2000);api.log&&api.log(`3D model: making a light copy of ${id} ${k} in the background`);
    try{const buf=await(await fetch(url)).arrayBuffer();const w=new Worker("vendor/modelopt.worker.js");
      const r=await new Promise(ok=>{const to=setTimeout(()=>ok({ok:false,error:"took too long"}),180000);w.onmessage=e=>{clearTimeout(to);ok(e.data)};w.onerror=e=>{clearTimeout(to);ok({ok:false,error:e.message||"worker error"})};w.postMessage({id:1,buf},[buf])});w.terminate();
      if(!r.ok)throw new Error(r.error);await api.saveOptimizedModel(id,k,new Uint8Array(r.glb));done++;
      api.log&&api.log(`3D model optimized in the background: ${id} ${k} ${r.stats.trisBefore}→${r.stats.trisAfter} triangles, ${Math.round(r.stats.bytesIn/1048576)}→${Math.round(r.stats.bytesOut/1048576)} MB, ${r.stats.ms} ms`)}
    catch(e){fails[url]=Date.now();for(const u in fails)if(Date.now()-fails[u]>864e5)delete fails[u];try{localStorage.setItem("model-opt-fail",JSON.stringify(fails))}catch{}api.log&&api.log(`3D model optimize failed (${id} ${k}): ${e.message||e}; the original is used`)}}}
  finally{S.modelOptBusy=false}
  if(done)await BS.ach.reloadThemes();
}
async function preloadModels(){
  await optimizeModels();
  if(!(window.Museum&&Museum.preloadModel))return;
  for(const sh of S.allShelves.filter(x=>x.kind==="console"||x.kind==="steam")){const t=S.themes[sh.id]||{},url=t.model||BS.customize.BUILTIN_MODEL[sh.id];if(!url)continue;while(!idleNow())await BS.pickers.wait(1500);try{const ms=await Museum.preloadModel(url,BS.customize.modelOpts(sh.id));if(ms)api.log&&api.log(`museum: ${sh.id} console model ready ahead of time (${ms} ms)`)}catch{}await BS.pickers.wait(400)}
}
addEventListener("pointermove",()=>{if(S.attract)wake()},{capture:true,passive:true});
BS.attract={ATTRACT_MS,attractCheck,attractOn,attractPace,attractStep,attractWander,idleNow,modelOptTried,museumBack,museumPad,notInGame,optimizeModels,preloadModels,stickDZ,wake,warmStart};
})();
