(function(){
"use strict";
const BS=window.BS,S=BS.S;
const {$,ANDROID,api,app,cur,rawItem,reduced,saved}=BS.core;
S.coversShownOnce=false;;
const SPLASH_T0=performance.now();
S.revealedAt=0;;
S.shelfShown=false;
S.revealDone=false;;
setTimeout(()=>{if(!S.revealDone){S.revealDone=true;S.shelfShown=true;S.revealedAt=S.revealedAt||performance.now();BS.boot.bootMark("shown");app.classList.remove("covers-wait");document.documentElement.classList.remove("boot-wait");afterReveal()}const sp=document.getElementById("splash");if(sp&&!sp.classList.contains("out")){app.classList.remove("covers-wait");sp.classList.add("out");setTimeout(()=>{sp.remove();try{window.__splash&&window.__splash.worker.terminate()}catch{}},900)}},5000);
function introStyle(){const v=S.cfgInfo&&S.cfgInfo.config.ui.bootIntro||(document.documentElement.dataset.intro)||"ripple";const s=["ripple","fade","off"].includes(v)?v:"ripple";return s==="ripple"&&reduced()?"fade":s}
S.openInto=null;
S.musBootSplash=null;;
function startIntoMuseum(){return S.openInto==="museum"&&!!(S.cfgInfo&&S.cfgInfo.config.setupDone)&&!!(window.Museum&&Museum.available())}
function prewarmSettings(){setTimeout(()=>{const go=()=>{if((S.mode==="browse")&&S.cfgInfo&&S.cfgInfo.config.setupDone&&window.Settings&&Settings.prewarm&&!document.hidden){Settings.prewarm(S.cfgInfo);setTimeout(()=>window.requestIdleCallback?requestIdleCallback(()=>BS.qm.qmPrewarm(),{timeout:4000}):BS.qm.qmPrewarm(),1200) ;if(window.Sound&&Sound.warm)setTimeout(()=>window.requestIdleCallback?requestIdleCallback(()=>Sound.warm(),{timeout:5000}):Sound.warm(),400) }else if(!prewarmSettings.n||prewarmSettings.n<5){prewarmSettings.n=(prewarmSettings.n||0)+1;prewarmSettings()}};
  if(window.requestIdleCallback)requestIdleCallback(go,{timeout:3000});else go()},2500)}
function afterReveal(){prewarmSettings();if(!startIntoMuseum())return;S.openInto="done";if(S.mode==="browse"&&!BS.nav.sysBusy())BS.museumUi.openMuseum()}
function revealShelf(){
  const st=introStyle(),sp=document.getElementById("splash"),SPL=window.__splash;
  try{localStorage.setItem("bootIntro",st)}catch{}
  const reveal=()=>{if(S.revealDone)return;S.revealDone=true;
    const rT=performance.now();
    if(st==="ripple"){BS.shelf.mounted().forEach(s=>{const d=Math.abs(S.slots.indexOf(s)-S.sel);s.el.style.setProperty("--rd",Math.min(9,d)*70+"ms")})}
    if(st!=="off"&&!startIntoMuseum())app.classList.add("intro-"+st);
    app.classList.remove("covers-wait");
    document.documentElement.classList.remove("boot-wait");
    const splashOut=()=>{if(sp&&!sp.classList.contains("out")){sp.classList.add("out");setTimeout(()=>{sp.remove();try{SPL&&SPL.worker.terminate()}catch{}},900)}};
    S.revealedAt=performance.now();BS.boot.bootMark("reveal("+Math.round(S.revealedAt-rT)+"ms)");
    setTimeout(()=>{app.classList.remove("intro-ripple","intro-fade");BS.shelf.mounted().forEach(s=>s.el.style.removeProperty("--rd"))},1700);


    if(sp&&startIntoMuseum()&&S.mode==="browse"&&!BS.nav.sysBusy()){S.openInto="done";const m=$("museum");m.classList.add("instant");S.musBootSplash=()=>{S.musBootSplash=null;m.classList.remove("instant");splashOut()};BS.museumUi.openMuseum();
      if(S.mode!=="museum"){m.classList.remove("instant");S.musBootSplash=null;splashOut()}else setTimeout(()=>{if(S.musBootSplash)S.musBootSplash()},4500);prewarmSettings();return}
    splashOut();afterReveal()};
  const SPLASH_TERM=()=>{try{if(SPL&&SPL.worker)SPL.worker.terminate()}catch{};try{const l=document.getElementById('splash');if(l)l.remove()}catch{}};
  if(st==="off"||!sp){reveal();return}
  if(window.__splashDone){reveal();return}


  let fired=false;const fire=d=>{if(fired)return;fired=true;if(d&&d.frames)BS.boot.bootMark(`logo ${d.frames}f avg${d.avg}ms max${d.max}ms slow${d.slow}`);reveal()};
  setTimeout(()=>{
    if(SPL&&SPL.ready){SPL.onDone=fire;SPL.worker.postMessage({play:true});setTimeout(()=>fire(null),2200)}
    else fire(null)},Math.max(150,600-(performance.now()-SPLASH_T0)))}
function holdForCovers(){
  S.coversShownOnce=true;app.classList.add("covers-wait");const t0=performance.now();
  const show=()=>{if(S.shelfShown)return;S.shelfShown=true;BS.boot.bootMark(performance.now()-t0>900?"shown-timeout":"shown");if(window.__splashDone){try{if(window.__splash&&window.__splash.worker)window.__splash.worker.terminate()}catch{};try{const l=document.getElementById('splash');if(l)l.remove()}catch{}}revealShelf()};
  const check=()=>{
    if(performance.now()-t0>900)return show();
    const near=BS.shelf.mounted().filter(s=>Math.abs(S.slots.indexOf(s)-S.sel)<=4);
    const ok=near.length&&near.every(s=>s.img&&!s.coverP&&(!s.img.getAttribute("src")?false:s.img.complete));
    if(ok)return (near[0].img.decode?Promise.all(near.map(s=>s.img.decode().catch(()=>{}))):Promise.resolve()).then(show);
    requestAnimationFrame(check)};
  requestAnimationFrame(check);
}
async function flushSaves(){
  if(S.musLightT){clearTimeout(S.musLightT);S.musLightT=0;if(S.cfgInfo)try{await api.saveConfig(S.cfgInfo.config)}catch{}}
  if(!(S.spSaveT||S.volSaveT||S.qmSaveT||S.musStyleSaveT))return;
  if(S.spSaveT&&S.cfgInfo){S.cfgInfo.config.ui.sort=S.sortBy;S.cfgInfo.config.ui.filter=S.filterBy}
  [S.spSaveT,S.volSaveT,S.qmSaveT,S.musStyleSaveT].forEach(clearTimeout);S.spSaveT=S.volSaveT=S.qmSaveT=S.musStyleSaveT=0;
  if(S.cfgInfo)try{await api.saveConfig(S.cfgInfo.config)}catch{}
}
async function refresh(keepPlace,lib){
  let fresh=null;
  try{await flushSaves();const was=S.cfgInfo;S.cfgInfo=await api.getConfig();if(was&&was.config&&S.cfgInfo&&S.cfgInfo.config&&(S.spSaveT||S.volSaveT||S.qmSaveT||S.musStyleSaveT))S.cfgInfo.config.ui=Object.assign({},S.cfgInfo.config.ui,was.config.ui);

  if(S.cfgInfo&&S.cfgInfo.settingsBlocked&&!refresh.blockedSaid){refresh.blockedSaid=1;S.pendingNote="Blackstone couldn't read your settings (another program had the file open). Restart Blackstone to load them; changes made now aren't saved."}

  if(S.cfgInfo&&S.cfgInfo.config&&S.cfgInfo.config.ui&&S.cfgInfo.config.ui.background==="art"){S.cfgInfo.config.ui.theme="artwork";S.cfgInfo.config.ui.background="blur";api.saveConfig(S.cfgInfo.config).catch(()=>{})} S.soundOn=S.cfgInfo.config.ui.sound!==false;if(window.Sound)Sound.set({enabled:S.soundOn,boot:S.cfgInfo.config.ui.bootSound||"chime",theme:S.cfgInfo.config.ui.soundTheme||"aero",volume:S.cfgInfo.config.ui.volume==null?.7:S.cfgInfo.config.ui.volume,byShelf:S.cfgInfo.config.ui.soundByShelf||{},...(S.cfgInfo.config.ui.instrument&&typeof S.cfgInfo.config.ui.instrument==="object"?{instrument:S.cfgInfo.config.ui.instrument}:{})});BS.audio.sndPacksInit();if(window.Sound&&Sound.loadSongs&&!S.songsLoaded){S.songsLoaded=true;Sound.loadSongs(api,S.cfgInfo.config.ui.builtInSongs)}(window.Perf&&Perf.set(S.cfgInfo.config.ui.performance||"auto"),BS.applyUi.applyEffects());BS.home.paintVol();S.themeOverride=null;BS.theme.themeCls();if(api.customThemes&&!BS.theme.loadCustomThemes.done){BS.theme.loadCustomThemes.done=1;BS.theme.loadCustomThemes()}S.buttonsPref=S.cfgInfo.config.ui.buttons||"auto";BS.applyUi.applyUiAll();BS.padui.updateSkipText();fresh=lib||await api.scan()}catch(err){BS.overlays.toast(err.message);fresh=[]}
  if(Array.isArray(fresh))S.lastLib=fresh;

  if(keepPlace&&((S.mode!=="browse"&&S.mode!=="details")||BS.nav.sysBusy()||(window.BS_BUSY&&BS_BUSY()))){S.pendingLib=fresh;return}
  S.pendingLib=null;S.pendingRefresh=false;
  const prevId=cur()&&cur().id,prevItem=rawItem()&&rawItem().id;
  try{S.shelves=BS.library.prepare(fresh)}catch(err){BS.overlays.toast(err.message);S.shelves=[]}
  S.allShelves=S.shelves;setTimeout(BS.padui.sendShelfInfo,0);S.sortBy=(S.cfgInfo&&S.cfgInfo.config.ui.sort)||"az";S.filterBy=(S.cfgInfo&&S.cfgInfo.config.ui.filter)||"all";BS.library.arrange();BS.home.buildHome();
  if(!keepPlace&&S.openInto===null){const o=S.cfgInfo&&S.cfgInfo.config.ui.openInto;S.openInto=o==="home"||o==="museum"?o:"last"}
  const homeStart=!keepPlace&&S.openInto==="home";
  const want=keepPlace?prevId:homeStart?"home":saved.sys;
  S.sysIdx=Math.max(0,S.shelves.findIndex(s=>s.id===want));
  S.sel=0;const items=cur()?cur().items:[];
  const wantItem=keepPlace?prevItem:null;if(wantItem){const i=items.findIndex(g=>g.id===wantItem);if(i>=0)S.sel=i}else if(!keepPlace&&saved.sel!=null&&saved.sel<items.length&&(cur()&&cur().id)===saved.sys)S.sel=saved.sel;
  if(homeStart)S.openInto="home-wait";
  if(!keepPlace&&!S.coversShownOnce)holdForCovers();



  const slotSig=l=>l.map(g=>g.id+"|"+g.title+"|"+(g.art&&((g.art.icon?"i:"+g.art.icon+"|":"")+(g.art.madeFromIcon?"":g.art.front||""))||"")+"|"+(g.art&&g.art.spine||"")+"|"+(g.art&&g.art.back||"")+"|"+(BS.library.isFav(g)?1:0)).join("\n");

  const artOf=g=>{const a=(g&&g.art)||{};return [a.madeFromIcon?"":a.front||"",a.spine||"",a.back||""]},baseSig=l=>l.map(g=>g.id+"|"+g.title+"|"+g.kind+"|"+(g.art&&g.art.icon||"")+"|"+(BS.library.isFav(g)?1:0)+"|"+!!(g.romm&&g.romm.cloud)).join("\n");
  const artSwap=keepPlace&&S.slots.length&&cur()&&cur().items.length===S.slots.length&&S.sel===S.slots.findIndex(x=>x.g.id===prevItem)&&baseSig(cur().items)===baseSig(S.slots.map(x=>x.g))&&cur().items.every((g,i)=>{const a=artOf(g),b=artOf(S.slots[i].g);return a.every((u,k)=>u===b[k]||!!u)});
  if(keepPlace&&S.slots.length&&cur()&&cur().items.length===S.slots.length&&slotSig(cur().items)===slotSig(S.slots.map(x=>x.g))&&S.sel===S.slots.findIndex(x=>x.g.id===prevItem)){cur().items.forEach((g,i)=>{const o=S.slots[i].g;if(o.kind==="random"&&g.kind==="random"){cur().items[i]=o;return} if(o.art&&o.art.madeFromIcon&&o.art.front&&g.art&&!g.art.front){g.art.front=o.art.front;g.art.madeFromIcon=true}S.slots[i].g=g});BS.tabs.renderTabs();BS.shelfinfo.updateInfo();BS.boot.bootMark("kept-shelf")}
  else if(artSwap){let selNew=false;cur().items.forEach((g,i)=>{const s=S.slots[i],o=s.g;if(o.kind==="random"&&g.kind==="random"){cur().items[i]=o;return}const a=artOf(g),b=artOf(o);if(o.art&&o.art.madeFromIcon&&o.art.front&&g.art&&!g.art.front){g.art.front=o.art.front;g.art.madeFromIcon=true}s.g=g;if(!s.el)return;
      if(a[1]!==b[1])(ANDROID?BS.artcache.spineSwap:BS.artcache.spineOn)(s,ANDROID?BS.art.thumb(g.art.spine,S.bh*S.OS):g.art.spine);
      if(a[2]!==b[2]&&s.back){s.back.innerHTML="";s.backDrawn=false;if(i===S.sel)BS.artcache.ensureBack(true)}
      if(a[0]!==b[0]){S.coverQ=S.coverQ.filter(q=>q.s!==s);if(ANDROID)BS.artcache.artSwapQueue(s);else BS.artcache.setFront(s,g,g.art.front);if(i===S.sel)selNew=true}});
    BS.tabs.renderTabs();BS.shelfinfo.updateInfo();if(selNew){BS.theme.updateBg();BS.artcache.landSel()}BS.boot.bootMark("art-swapped")}
  else{S.flipped=false;S.spin=0;S.spinT=0;cancelAnimationFrame(S.spinRaf);S.spinRaf=0;BS.shelf.build()}BS.customize.preloadModel();BS.ach.iconCovers();BS.ach.raShelfLoad();BS.audio.tuneTo(cur());BS.audio.ambient(true);BS.overlays.loadHistory();
  if(BS.qm.qm.open)BS.qm.qsSoft();
}
BS.reveal={SPLASH_T0,afterReveal,flushSaves,holdForCovers,introStyle,prewarmSettings,refresh,revealShelf,startIntoMuseum};
})();
