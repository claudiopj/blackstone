(function(){
"use strict";
const BS=window.BS,S=BS.S;
const {$,ANDROID,curGame,hsl,stOf}=BS.core;
S.coverQ=[];
S.coverQRunning=false;;
function setFront(s,g,url,made){if(url&&url.then){const img=s.img;s.coverP=url;url.then(u=>{if(s.img===img&&s.coverP===url&&u)setFront(s,g,u,made)});return}s.coverP=null;url=made?url:BS.art.thumb(url,S.bh*S.OS);s.img.decoding="async";s.img.onerror=made?null:()=>{s.img.onerror=null;setFront(s,g,ANDROID&&Covers.frontAsync?Covers.frontAsync(stOf(g),g):Covers.front(stOf(g),g),true)};s.img.src=url;s.img.classList.remove("art-in");void s.img.offsetWidth;s.img.classList.add("art-in")}
function queueCover(s,g,dist){
  if(g.art&&g.art.front){setFront(s,g,g.art.front);return}
  if(dist===0){setFront(s,g,Covers.frontAsync(stOf(g),g));return}
  S.coverQ.push({s,g,dist});S.coverQ.sort((a,b)=>a.dist-b.dist);
  if(!S.coverQRunning){S.coverQRunning=true;requestAnimationFrame(drainCovers)}
}
function drainCovers(){
  const t0=performance.now();

  while(S.coverQ.length&&performance.now()-t0<4){const {s,g}=S.coverQ.shift();if(s.el&&s.el.isConnected){setFront(s,g,Covers.frontAsync(stOf(g),g));break}}
  if(S.coverQ.length)requestAnimationFrame(drainCovers);else S.coverQRunning=false;
}
S.launchCloud=false;;
const artQ=[];
S.artBusy=false;;
function spineOn(s,su){if(!s.el)return;const have=s.el.querySelectorAll(".spine-img");if(have.length)have.forEach(sp=>{if(sp.getAttribute("src")!==su){sp.src=su;sp.classList.remove("art-in");void sp.offsetWidth;sp.classList.add("art-in")}});
  else s.el.querySelectorAll(".f-left,.f-right").forEach(face=>{const sp=new Image();sp.className="spine-img art-in";sp.alt="";sp.draggable=false;sp.decoding="async";sp.src=su;sp.onerror=()=>sp.remove();face.appendChild(sp)})}
function spineSwap(s,su){const pre=new Image();pre.decoding="async";pre.src=su;
  const put=()=>{if(window.BS_BUSY&&BS_BUSY()){setTimeout(put,300);return}requestAnimationFrame(()=>{if(s.el&&s.el.isConnected&&s.g&&s.g.art&&s.g.art.spine)spineOn(s,su)})};
  pre.decode().catch(()=>{}).then(put)}
function artSwapQueue(s){if(!artQ.includes(s))artQ.push(s);artSwapNext()}
function artSwapNext(){
  if(S.artBusy||!artQ.length)return;
  if(window.BS_BUSY&&BS_BUSY()){S.artBusy=true;setTimeout(()=>{S.artBusy=false;artSwapNext()},300);return}
  artQ.sort((a,b)=>Math.abs(a.i-S.sel)-Math.abs(b.i-S.sel));const s=artQ.shift(),g=s.g,img=s.img;
  if(!s.el||!img||!g||!g.art||!g.art.front){artSwapNext();return}
  S.artBusy=true;const pre=new Image();pre.decoding="async";pre.src=BS.art.thumb(g.art.front,S.bh*S.OS);
  const attach=()=>{if(window.BS_BUSY&&BS_BUSY()){setTimeout(attach,300);return}
    requestAnimationFrame(()=>{if(s.img===img&&s.g===g&&s.el)setFront(s,g,g.art.front);S.artBusy=false;artSwapNext()})};



  requestAnimationFrame(()=>{});
  Promise.race([pre.decode?pre.decode():Promise.resolve(),new Promise(r=>setTimeout(r,1500))]).then(attach,attach);
}
function ensureBack(onlyReal){
  const s=S.slots[S.sel];if(!s||s.backDrawn)return;

  if(onlyReal){const g0=curGame();if(!g0||!(g0.art&&g0.art.back))return}
  s.backDrawn=true;
  const g=curGame(),img=new Image();img.alt="";img.draggable=false;img.decoding="async";img.onerror=()=>{img.onerror=null;img.src=Covers.back(stOf(g),g,BS.nav.infoRows(g).slice(0,5),g.info&&g.info.overview)};img.onload=()=>{img.classList.remove("art-in");void img.offsetWidth;img.classList.add("art-in")};


  if((g.art&&g.art.back)||!Covers.backAsync||Covers.hasBack(stOf(g),g))img.src=BS.art.backUrl(g);
  else Covers.backAsync(stOf(g),g,BS.nav.infoRows(g).slice(0,5),g.info&&g.info.overview).then(u=>{if(u&&!img.src)img.src=u}).catch(()=>{img.src=BS.art.backUrl(g)});
  s.back.appendChild(img);
}
S.heroBgWant="";;
function heroBgSoon(u,g){S.heroBgWant=u;const im=new Image();im.decoding="async";im.src=u;
  const put=()=>{if(S.heroBgWant===u&&S.mode==="details"&&curGame()===g)$("dHeroBg").style.backgroundImage=`url("${String(u).replace(/"/g,"%22")}")`};
  (im.decode?im.decode():Promise.resolve()).then(put,put)}
function prepBack(s,g){if(!g||(g.art&&g.art.back)||!Covers.backAsync||Covers.hasBack(stOf(g),g))return;
  const run=()=>{if(S.slots[S.sel]!==s||curGame()!==g||s.backDrawn)return;Covers.backAsync(stOf(g),g,BS.nav.infoRows(g).slice(0,5),g.info&&g.info.overview).catch(()=>{})};
  if(window.requestIdleCallback)requestIdleCallback(run,{timeout:3000});else setTimeout(run,250)}
const tinyCache=new Map();
function tinyBlur(url,cb){
  if(!url)return cb(null);url=BS.art.thumb(url,128);if(tinyCache.has(url))return cb(tinyCache.get(url));
  if(tinyOk(url))return tinyBits(url,18,24).then(bm=>{const c=document.createElement("canvas");c.width=18;c.height=24;const x=c.getContext("2d",{willReadFrequently:true});try{x.filter="saturate(1.3) brightness(.95)"}catch(e){}x.drawImage(bm,0,0,18,24);bm.close&&bm.close();const d=c.toDataURL("image/png");BS.art.capSet(tinyCache,url,d,400);return d}).then(cb,()=>tinyBlurHere(url,cb));
  tinyBlurHere(url,cb);
}
function tinyOk(url){if(!ANDROID||!window.createImageBitmap||!window.fetch)return false;try{const u=new URL(url,location.href);return u.protocol==="blob:"||(/^https?:$/.test(u.protocol)&&u.origin===location.origin)}catch{return false}}
function tinyBits(url,w,h){return fetch(url).then(r=>{if(!r.ok)throw new Error(r.status);return r.blob()}).then(b=>createImageBitmap(b,{resizeWidth:w,resizeHeight:h,resizeQuality:"medium"}))}
function tinyBlurHere(url,cb){
  const img=new Image();img.crossOrigin="anonymous";img.decoding="async";
  img.onload=()=>{const go=()=>{try{const c=document.createElement("canvas");c.width=18;c.height=24;const x=c.getContext("2d",{willReadFrequently:true});try{x.filter="saturate(1.3) brightness(.95)"}catch(e){}x.drawImage(img,0,0,18,24);const d=c.toDataURL("image/png");BS.art.capSet(tinyCache,url,d,400);cb(d)}catch(e){cb(url)}};img.decode?img.decode().then(go,go):go()};
  img.onerror=()=>cb(null);img.src=url;
}
S.spinT=0;
S.spinRaf=0;;
const easeK=(k,dt)=>1-Math.pow(1-k,Math.min(4,Math.max(.1,dt/16.667)));
S.spinLt=0;;
function spinEase(){if(S.spinRaf)return;ensureBack(); const s=S.slots[S.sel];if(s)s.box.classList.add("free");const step=t=>{S.spinRaf=0;const d=S.spinT-S.spin;if(Math.abs(d)<.05){S.spin=S.spinT;applyRotation();if(!S.padSpinActive&&!(S.drag&&S.drag.onSel)){const b=S.slots[S.sel];if(b)b.box.classList.remove("free")}return}S.spin+=d*easeK(Math.abs(d)>60?.085:.16,t-(S.spinLt||t-16.667));S.spinLt=t;applyRotation();S.spinRaf=requestAnimationFrame(step)};S.spinLt=0;S.spinRaf=requestAnimationFrame(step)}
function spinSettle(){

  const total=(S.flipped?180:0)+S.spinT,snapped=Math.round(total/90)*90,norm=((snapped%360)+360)%360;
  const curAngle=(S.flipped?180:0)+S.spin;
  S.flipped=norm===180;S.spinT=snapped-(S.flipped?180:0);S.spin=curAngle-(S.flipped?180:0);
  const k=Math.round(S.spinT/360)*360;S.spin-=k;S.spinT-=k;
  const side=norm===90||norm===270;spinEase();if(side)BS.audio.sfx.flip();return side;
}
function applyRotation(){const s=S.slots[S.sel];if(s){const a=(S.flipped?180:0)+S.spin;s.box.style.transform=`rotateY(${a+(!ANDROID&&S.mode==="details"?18:0)}deg)`; s.el.classList.toggle("flipped",S.flipped);if(!ANDROID)showBack(s.el,a!==0)}}
function dvPose(){const a=((((S.flipped?180:0)+S.spin)%360)+360)%360;S.flipped=a>90&&a<270;if(S.flipped)ensureBack();S.spin=0;S.spinT=0;cancelAnimationFrame(S.spinRaf);S.spinRaf=0;const b=S.slots[S.sel];if(b)b.box.classList.remove("free")}
function showBack(el,on){clearTimeout(el._sbT);if(on){el.classList.add("showback");return}if(el.classList.contains("showback"))el._sbT=setTimeout(()=>el.classList.remove("showback"),800)}
S.landT=undefined;
function landSel(){
  clearTimeout(S.landT);if(landSel.prev&&landSel.prev.el)landSel.prev.el.classList.remove("landed");landSel.prev=S.slots[S.sel];const s=S.slots[S.sel];if(!s)return;
  S.landT=setTimeout(()=>{if(s.el){s.el.classList.add("landed");ensureBack(true);if(!ANDROID)prepBack(s,curGame())}},380);BS.qm.qsFreshSoon();
  const g=curGame(),gh0=BS.theme.themeOf().halo(BS.shelfinfo.shelfHue(g),BS.shelfinfo.shelfPos()),gh=window.bsPlatform&&bsPlatform.os==="android"?Math.round(gh0/3)*3:gh0,glow=hsl(gh,95,62,.62); S.glowEls=S.glowEls||[...document.querySelectorAll(".floor,.sel-halo,#tabs")];if(glow!==S.lastGlow){S.lastGlow=glow;



    const tb=$("tabs"),now=performance.now(),snap=tb&&Math.abs(((gh-landSel.gh)%360+540)%360-180)<6&&!(now-landSel.fadeAt<650);landSel.gh=gh;if(!snap)landSel.fadeAt=now;if(snap){tb.classList.add("glow-snap");requestAnimationFrame(()=>requestAnimationFrame(()=>tb.classList.remove("glow-snap")))}
    S.glowEls.forEach(e=>e.style.setProperty("--sel-glow",glow))} const setGlow=h=>s.el.style.setProperty("--glow",hsl(h,90,62));
  setGlow(g.hue);clearTimeout(landSel.hueT);const sample=()=>BS.art.sampleHue(g,h=>{if(curGame()===g){g.hue=h;setGlow(h)}});

  if(BS.art.hueCache.has(BS.art.thumb(g.art&&g.art.front,128)))sample();else landSel.hueT=setTimeout(sample,ANDROID?620:140);
}
BS.artcache={applyRotation,artQ,artSwapNext,artSwapQueue,drainCovers,dvPose,easeK,ensureBack,heroBgSoon,landSel,prepBack,queueCover,setFront,showBack,spinEase,spinSettle,spineOn,spineSwap,tinyBits,tinyBlur,tinyBlurHere,tinyCache,tinyOk};
})();
