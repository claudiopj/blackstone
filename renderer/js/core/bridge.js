(function(){
"use strict";
const BS=window.BS,S=BS.S;
const {$,ANDROID,STYLE,WORDMARKS,api,app,cur,curGame,hash,isGame,packOf,play_,save,shelfFor}=BS.core;
window.Shelf={
  reloadCustomThemes:()=>BS.theme.loadCustomThemes(),

  _tour:{cfg:()=>S.cfgInfo&&S.cfgInfo.config,mode:()=>S.mode,game:()=>curGame(),busy:()=>BS.nav.sysBusy()||!!(window.BS_BUSY&&BS_BUSY()),
    openDetails:()=>{if(S.mode==="browse"&&curGame())BS.details.openDetails()},closeDetails:()=>BS.notes.closeDetails(true),openInspect:()=>{if(S.mode==="browse"&&curGame())BS.inspect.openInspect()},closeInspect:()=>{if(S.mode==="inspect")BS.inspect.closeInspect()},inspectTurn:()=>{if(S.mode==="inspect"){BS.inspect.ispTurn(90,0,true);BS.inspect.ispSnap()}},
    qmOpen:()=>{if(S.mode==="browse"&&!BS.qm.qm.open)BS.qm.qmOpen()},qmClose:()=>{if(BS.qm.qm.open)BS.qm.qmClose(true)},qmOn:()=>!!BS.qm.qm.open,artStudio:()=>{const g=curGame();if(g&&g.kind==="rom"&&g.file&&api.artStudio)BS.qm.artStudioFor(g)},
    glyph:k=>BS.padui.glyph(k),pad:()=>BS.padui.showPad(),uiSet:(k,v)=>BS.preview.uiSet(k,v),poke:()=>{S.lastInputAt=performance.now()}},
  companionPlay: BS.shuffle.companionPlay,smoothTest: BS.gamepad.smoothTest,holdInput: BS.gamepad.holdInput,
  _pickBuild:g=>BS.pickers.pickBuild(g),
  reshelf:()=>{S.reshelfWanted=true},

  pcCoverSearch:(id,term)=>{const g=S.allShelves.flatMap(s=>s.items||[]).find(x=>x&&x.id===id);if(g)setTimeout(()=>BS.pickers.pcCoverOpen(g,term),350)},

  pcCoverBatch:()=>setTimeout(()=>BS.pickers.pcCoverBatch(),350),pcCoverAuto:()=>BS.pickers.pcCoverAuto(),pcCoverUndo:()=>BS.pickers.pcCoverUndo(),coverUndoCount:()=>S.coverUndo.length,

  _lib:{filters:()=>BS.library.filterList(),filter:v=>BS.home.pickSort(1,v),cur:()=>{const g=curGame();return g?{id:g.id,title:g.title,kind:g.kind}:null},
    games:()=>(cur()?cur().items.filter(isGame):[]).map(g=>({id:g.id,year:BS.library.yearOf(g),genres:BS.library.genresOf(g)})),shelves:()=>S.shelves.map(s=>({id:s.id,name:s.name,col:!!s.col,ids:(s.items||[]).filter(isGame).map(g=>g.id),last:((s.items||[])[(s.items||[]).length-1]||{}).id||null,random:(s.items||[]).some(i=>i&&i.kind==="random")}))},

  previewStop:()=>{if(S.PV){BS.preview.pvStop();BS.preview.pvBackStop()}},setCollections:list=>{if(!S.cfgInfo||!Array.isArray(list))return;S.cfgInfo.config.ui.collections=list;BS.home.reHome()},

  setAutoShelves:o=>{if(!S.cfgInfo||!o||typeof o!=="object")return;S.cfgInfo.config.ui.autoShelves=Object.assign({},o);BS.home.reHome()},autoChoices:()=>BS.home.autoChoices(),
  homeButton:()=>{if(BS.qm.qm.open){BS.qm.qmClose();return "closed"}BS.qm.qmOpen();return BS.qm.qm.open?"opened":"busy"},quickMenuOpen:()=>!!BS.qm.qm.open,
  _mus:{set:(k,v)=>BS.museumRoom.musSetOpt(k,v),style:()=>BS.museumRoom.musStyle(),hist:h=>{S.HIST=Object.assign({},S.HIST,h||{})},tv:()=>({ch:BS.tv.tvS.ch,n:BS.tv.tvS.list.length,list:BS.tv.tvS.list.slice(0,4).map(e=>String(e.key).slice(0,12)),i:BS.tv.tvS.i,ads:BS.tv.tvS.ads.length,bad:[...BS.tv.tvS.bad],guide:!!BS.tv.tvS.guide}),games:()=>S.allShelves.filter(sh=>sh.kind==="console").flatMap(sh=>BS.home.ownItems(sh).filter(isGame).map(g=>({id:g.id,title:g.title,sys:sh.id})))},
  refresh: BS.reveal.refresh,flushSaves: BS.reveal.flushSaves,toast: BS.overlays.toast,shuffle: BS.shuffle.shuffle,cleanLogo: BS.tabs.cleanLogo,attractNow:()=>{S.lastInputAt=-1e9;BS.attract.attractCheck()},sound:(o)=>{if(o&&o.enabled!=null){S.soundOn=!!o.enabled;BS.home.musTvVol()}if(o&&o.volume!=null&&S.cfgInfo){S.cfgInfo.config.ui.volume=+o.volume;BS.home.paintVol()}if(window.Sound){Sound.set(o);if(o.preview)Sound.play(o.preview);if(o.music!=null||o.musicLevel!=null){if(o.music!=null)S.mmTrack=String(o.music);if(o.musicLevel!=null)S.mmLevel=+o.musicLevel;BS.audio.ambient(S.mmWant)}else if(o.enabled===true)BS.audio.ambient(S.mmWant)}},raReload:()=>{BS.ach.RA.shelf={};BS.ach.RA.game.clear();BS.ach.raInit()},

  settingsClosed:()=>{if(S.cpReturn){const x=S.cpReturn;S.cpReturn=null;const g=S.allShelves.flatMap(s=>s.items||[]).find(y=>y&&y.id===x.id);if(g)setTimeout(()=>BS.pickers.pcCoverOpen(g,x.term),350)}
    if(!S.cfgInfo)return;const u=S.cfgInfo.config.ui;S.soundOn=u.sound!==false;BS.home.paintVol();S.buttonsPref=u.buttons||"auto";BS.applyUi.applyUiAll();BS.padui.renderHints.sig="";BS.padui.renderHints();BS.padui.updateSkipText();S.lastInputAt=performance.now();
    BS.pickers.BIOS_ST.clear();
    if(S.reshelfWanted&&S.lastLib){S.reshelfWanted=false;S.pendingLib=null;BS.reveal.refresh(true,S.lastLib)}},


  _wake:()=>{S.lastInputAt=S.dimAt=performance.now()},padBlocked:()=>S.dimOn||S.dimSwallowPad,
  setMode:m=>{if(m!=="browse"&&m!=="details")BS.qm.qmClose(true);S.mode=m},closePanels:()=>{BS.notes.closeDetails(true);BS.qm.closeCustomize()},
  setButtons: BS.padui.setButtons,
  reloadSongs:()=>window.Sound&&Sound.loadSongs?Sound.loadSongs(api,S.cfgInfo&&S.cfgInfo.config.ui.builtInSongs):Promise.resolve(null),
  _slide:(id,title)=>{const sh=S.shelves.find(x=>x.id===id)||{id,name:(WORDMARKS[id]||[id])[0],emulatorName:"Emulator"};const g=(sh.items||sh.games||[]).find(x=>x.kind==="rom"&&x.hue!=null)||{kind:"rom",id:"t_"+id,title:title||"Test Game",hue:200,art:{}};S.mode="launch";BS.insert.runSlide(sh,g,()=>{},false)},
  _slideHide:()=>{BS.insert.hideInsert();S.mode="browse"},

  setPerformance:v=>{if(window.Perf)Perf.set(v||"auto");BS.applyUi.applyEffects();if(window.ThemeFx&&ThemeFx.refresh)ThemeFx.refresh();
    setTimeout(()=>{if(S.mode==='browse'&&window.Museum&&Museum.warm)try{Museum.warm()}catch{}},4000)},
  setBackground:()=>BS.theme.updateBg(),setTheme:v=>{S.themeOverride=v;BS.theme.applyTheme()},setMuseumLight:v=>S.Shelf_setMusLight&&S.Shelf_setMusLight(v),


  applyUi: BS.applyUi.applyUi,hiddenList: BS.applyUi.hiddenList,setHidden: BS.applyUi.setHidden,audioOutputs: BS.applyUi.audioOutputs,
  gameCounts:()=>{const o={};(S.lastLib||[]).forEach(s=>{if(s&&s.id)o[s.id]=(s.games||[]).length});return o},
  surpriseShelves:()=>BS.library.surpriseShelves(),
  caseRatio:id=>{const s=STYLE[id];return s&&s.ratio>0?s.ratio:null},
  caseShape:id=>{const s=STYLE[id];return s?{ratio:s.ratio,depth:s.depth,pack:packOf(s)}:null},

  artPlaced:o=>{if(!o||!o.file||!o.art||typeof o.art!=="object")return 0;const f=String(o.file).toLowerCase(),P=["front","back","spine","disc","logo"];let n=0;
    const same=g=>!!(g&&g.file&&String(g.file).toLowerCase()===f),take=g=>{g.art=Object.assign({},g.art||{});P.forEach(p=>{if(o.art[p])g.art[p]=o.art[p]});if(g.art.madeBack&&o.art.back)g.art.madeBack=false;if(g.art.madeSpine&&o.art.spine)g.art.madeSpine=false};
    for(const sh of S.allShelves)for(const g of (sh.games||[]))if(same(g)){take(g);n++}
    for(const sh of S.shelves)for(const g of (sh.items||[]))if(same(g)&&!(sh.games||[]).includes(g))take(g);
    for(const s of S.slots){if(!s.el||!same(s.g))continue;const g=s.g;take(g);
      if(o.art.spine){const su=ANDROID?BS.art.thumb(g.art.spine,S.bh*S.OS):g.art.spine;if(ANDROID)BS.artcache.spineSwap(s,su);else BS.artcache.spineOn(s,su)}
      if(o.art.back&&s.back){s.back.innerHTML="";s.backDrawn=false;if(s===S.slots[S.sel])BS.artcache.ensureBack(true)}
      if(o.art.front&&s.img){if(ANDROID)BS.artcache.artSwapQueue(s);else BS.artcache.setFront(s,g,g.art.front)}}
    return n},
  getMode:()=>S.mode,


  artFocus:full=>{const s=cur();if(!s)return null;const o={sys:s.id,sel: S.sel,mode: S.mode};if(full)o.ids=(s.items||[]).map(g=>g&&g.id);return o},
  idleMs:()=>performance.now()-S.lastInputAt,


  artUpdated:ids=>{const want=new Set((ids||[]).map(String));let n=0;for(const s of S.slots){if(!s.el||!s.g||!want.has(String(s.g.id)))continue;const g=s.g;

    if(g.art&&g.art.spine){const su=ANDROID?BS.art.thumb(g.art.spine,S.bh*S.OS):g.art.spine;if(ANDROID)BS.artcache.spineSwap(s,su);else BS.artcache.spineOn(s,su)}
    if(!s.img||!(g.art&&g.art.front))continue;if(ANDROID)BS.artcache.artSwapQueue(s);else BS.artcache.setFront(s,g,g.art.front);n++}

    if(S.coverQ.length)S.coverQ=S.coverQ.filter(q=>!(q.g&&want.has(String(q.g.id))&&q.g.art&&q.g.art.front));
    if(ANDROID&&S.mode==="museum"&&window.Museum&&Museum.refreshArt)Museum.refreshArt([...want],x=>BS.museumUi.musArtOf(x._g)); return n},

  openTvGuide:()=>{if(S.mode!=="browse"&&S.mode!=="details")return false;if(!BS.museumRoom.musStyle().tv&&S.cfgInfo){const ui=S.cfgInfo.config.ui;ui.museumStyle=Object.assign({},ui.museumStyle||{},{tv:true});api.saveConfig(S.cfgInfo.config).catch(()=>{})}S.musGuideNext=true;BS.museumUi.openMuseum();if(S.mode!=="museum"){S.musGuideNext=false;return false}return true},
  config:()=>S.cfgInfo
};
window.Shelf._find={
  pad:()=>BS.padui.showPad(),glyph:k=>BS.padui.glyph(k),can:()=>S.mode==="browse"&&!BS.nav.sysBusy()&&!BS.gamepad.smoothTest.on&&!app.classList.contains("launching")&&!app.classList.contains("returning")&&!document.querySelector("#insert.on,#launch.on"),
  thumb:u=>BS.art.thumb(u,64),snd:(n,o)=>play_(n,o),
  games:()=>{const out=[],seen=new Set();S.allShelves.forEach(sh=>{if(!sh||sh.kind==="home")return;(sh._base||sh.items||[]).forEach(g=>{if(!g||!isGame(g)||seen.has(g.id))return;seen.add(g.id);const h=BS.library.histOf(g);
    out.push({id:g.id,title:String(g.title||""),sys:sh.name||"",art:(g.art&&g.art.front)||"",hue:g.hue,last:(h&&h.count&&h.last)||0})})});

    const hid=BS.library.hiddenSet();if(hid.size&&S.lastLib&&!BS.applyUi.kidOn())S.lastLib.forEach(s=>(s.games||[]).forEach(g=>{if(!g||!hid.has(String(g.id))||seen.has(g.id))return;seen.add(g.id);out.push({id:g.id,title:String(g.title||""),sys:s.name||"",art:(g.art&&g.art.front)||"",hue:hash(String(g.title||""))%360,last:0,hidden:true})}));
    return out},
  unhide:async id=>{if(BS.applyUi.kidOn())return false;await BS.applyUi.setHidden(id,false);return window.Shelf._find.go(id)},
  go:id=>{if(S.mode!=="browse"||BS.nav.sysBusy())return false;let sh=null,g=null;
    for(const s of S.allShelves){if(!s||s.kind==="home")continue;const x=(s._base||s.items||[]).find(y=>y&&isGame(y)&&String(y.id)===String(id));if(x){sh=s;g=x;break}}
    if(!g)return false;if(sh.items.indexOf(g)<0&&S.filterBy!=="all"){BS.home.pickSort(1,"all");BS.overlays.toast("Showing all games again")}
    const si=S.shelves.indexOf(sh),j=sh.items.indexOf(g);if(si<0||j<0)return false;
    if(si===S.sysIdx)BS.nav.go(j);else{S.sysIdx=si;S.sel=j;S.flipped=false;S.spin=0;S.spinT=0;cancelAnimationFrame(S.spinRaf);S.spinRaf=0;BS.shelf.build();BS.audio.tuneTo(cur());BS.ach.raShelfLoad();BS.customize.preloadModel();save()}
    S.lastInputAt=performance.now();return true}};
window.Shelf._adds={ids:sid=>{const s=S.allShelves.find(x=>x&&x.id===sid);return s?{own:BS.home.ownItems(s).filter(isGame).map(g=>g.id),all:(s.items||[]).filter(isGame).map(g=>g.id),added:s._adds?[...s._adds].map(g=>g.id):[]}:null},
  go:(sid,gid)=>{if(S.mode!=="browse"||BS.nav.sysBusy())return false;const si=S.shelves.findIndex(s=>s&&s.id===sid);if(si<0)return false;const j=S.shelves[si].items.findIndex(g=>g&&String(g.id)===String(gid));if(j<0)return false;
    if(si===S.sysIdx)BS.nav.go(j);else{S.sysIdx=si;S.sel=j;S.flipped=false;S.spin=0;S.spinT=0;cancelAnimationFrame(S.spinRaf);S.spinRaf=0;BS.shelf.build();BS.audio.tuneTo(cur());BS.ach.raShelfLoad();BS.customize.preloadModel();save()}S.lastInputAt=performance.now();return true},
  on:()=>{const s=cur(),g=curGame();return {shelf:s&&s.id,game:g&&g.id,own:g?(shelfFor(g)||{}).id:null}}};
window.Shelf.openCustomize=systemId=>{if(S.mode!=="browse"&&S.mode!=="details")return false;const i=S.shelves.findIndex(s=>s.id===systemId);if(i<0)return false;
  const target=S.shelves[i];if(i===S.sysIdx&&S.pendingSys<0){BS.qm.openCustomize();return S.mode==="customize"}
  BS.nav.setSystem(i);const t0=performance.now();
  (function wait(){if(S.mode!=="browse"&&S.mode!=="details")return;if(S.pendingSys<0&&cur()===target){BS.qm.openCustomize();return}if(performance.now()-t0<3000)setTimeout(wait,60)})();
  return true};
window.Shelf._dim=()=>BS.applyUi.dimStart();
function bsCtxSoon(){if(!ANDROID)return;clearTimeout(bsCtxSoon.t);bsCtxSoon.t=setTimeout(()=>dispatchEvent(new Event("bs-ctx")),90)}
window.Shelf._ctxSoon=bsCtxSoon;
window.Shelf.bottomCtx=()=>{
  if(window.BS_STUDIO&&BS_STUDIO.isOpen())return null;
  if(BS.reader.rd.open){const g=curGame();return {kind:"reader",src:"manual",title:g?String(g.title||""):"",label:$("rdCount").textContent,page:BS.reader.rd.i+1,pages:BS.reader.rd.pages.length,one:!!BS.reader.rd.one,zoom:BS.reader.rd.z>1}}
  if(BS.museumRoom.rdr.open&&BS.museumRoom.rdr.item)return {kind:"reader",src:"guide",title:String(BS.museumRoom.rdr.item.title||""),label:BS.museumRoom.rdr.n?BS.museumRoom.rdrLabel():"Opening…",page:BS.museumRoom.rdr.n?Math.max(0,BS.museumRoom.rdrSpread(BS.museumRoom.rdr.s)[0])+1:0,pages:BS.museumRoom.rdr.n,one:!BS.museumRoom.rdr.dual,zoom:BS.museumRoom.rdr.zoom>1};
  if(S.mode==="find"&&window.BS_FIND&&BS_FIND.isOpen()){const s=BS_FIND._st();return {kind:"find",q:s.q,total:s.total,loaded:s.loaded,sel:s.sel,res:BS_FIND.top?BS_FIND.top(4):[]}}
  if(S.mode==="details"||S.mode==="shot"){const g=curGame();if(!g)return null;const v=$("dVideo"),snd=!!S.PV&&!!S.PV.key&&(!!(v&&v.getAttribute("src"))||!!S.PV.yt);
    return {kind:"details",id:String(g.id!=null?g.id:g.title),title:String(g.title||""),shots:BS.overlays.svShots().slice(0,12).map(u=>BS.art.thumb(u,360)),shot:S.mode==="shot"?BS.overlays.SV.k:-1,sound:snd?(BS.preview.aSndOn()?"on":"off"):"",inspect:g.kind==="rom",fav:isGame(g)?BS.library.isFav(g):null}}
  return null};
window.Shelf.bottomShelves=()=>{const out=[];S.shelves.forEach((s,i)=>{if(!s||s.kind==="home")return;const L=s.items||[],n=s.kind==="console"?L.filter(isGame).length:L.length;if(!n)return;
  out.push({id:String(s.id),name:String(s.name||""),n,kind:s.kind||"",glow:(STYLE[s.id]||{}).glow||null,cur:i===S.sysIdx})});return out.slice(0,60)};
function bsCtxCmd(c,a){a=a&&typeof a==="object"?a:{};const k=String(a.key||""),v=a.val;
  if(c==="rd"){
    if(BS.reader.rd.open){const n=BS.reader.rd.pages.length;
      if(k==="prev"||k==="next")BS.reader.rdTurn(k==="next"?1:-1);else if(k==="zin")BS.reader.rdStep(1);else if(k==="zout")BS.reader.rdStep(-1);else if(k==="fit")BS.reader.rdZoomTo(1);
      else if(k==="one"||k==="two")BS.reader.rdPages(k==="one");else if(k==="close")BS.reader.closeReader();
      else if(k==="goto"){let i=Math.max(0,Math.min(n-1,(+v|0)-1));if(!BS.reader.rd.one&&i>0&&i%2===0)i--;if(i===BS.reader.rd.i)return true;BS.reader.rd.i=i;BS.reader.rdKeep();BS.reader.rdReset();BS.reader.showSpread(true);play_("page")}
      else return false;bsCtxSoon();return true}
    if(BS.museumRoom.rdr.open){
      if(k==="prev"||k==="next")BS.museumRoom.rdrTurn(k==="next"?1:-1);else if(k==="zin"||k==="zout")BS.museumRoom.rdrZoom(k==="zin"?1:-1);
      else if(k==="fit"){if(BS.museumRoom.rdr.zoom===1)return true;BS.museumRoom.rdr.zoom=1;BS.museumRoom.rdr.px=BS.museumRoom.rdr.py=0;BS.museumRoom.rdrApply();BS.museumRoom.rdrShow()}else if(k==="close")BS.museumRoom.libClose();
      else if(k==="goto"&&BS.museumRoom.rdr.n&&!BS.museumRoom.rdr.turning){const p=Math.max(0,Math.min(BS.museumRoom.rdr.n-1,(+v|0)-1)),s=!BS.museumRoom.rdr.dual?p:Math.ceil(p/2);if(s===BS.museumRoom.rdr.s)return true;BS.museumRoom.rdr.s=s;BS.museumRoom.rdr.px=BS.museumRoom.rdr.py=0;BS.museumRoom.rdrApply();BS.museumRoom.rdrShow();play_("flip")}
      else return false;bsCtxSoon();return true}
    return false}
  if(c==="find")return !!(window.BS_FIND&&BS_FIND.remote&&BS_FIND.remote(k,v));
  if(c==="det"){
    if(k==="shot"){const sh=BS.overlays.svShots();if(!sh.length)return false;const n=((+v|0)%sh.length+sh.length)%sh.length;if(S.mode==="details")BS.overlays.openShotView(n);else if(S.mode==="shot"&&n!==BS.overlays.SV.k){BS.overlays.SV.k=n;BS.overlays.showShot(n);BS.overlays.svPaint()}return true}
    if(k==="shotClose"){BS.overlays.svClose();return true}
    if(k==="sound"){BS.preview.aSndToggle();bsCtxSoon();return true}
    if(k==="close"){if(S.mode==="shot")BS.overlays.svClose();else if(S.mode==="details")BS.notes.closeDetails();return true}
    return false}
  return false}
function bsSelectSoon(){if(!window.bsPlatform||bsPlatform.os!=="android")return; clearTimeout(bsSelectSoon.t);
  const now=performance.now(),L=bsSelectSoon.at=(bsSelectSoon.at||[]).filter(t=>now-t<1500);L.push(now);
  bsSelectSoon.t=setTimeout(()=>{const g=curGame();dispatchEvent(new CustomEvent("bs-select",{detail:{id:g?String(g.id!=null?g.id:g.title):""}}))},L.length>=3?900:380)}
BS.bridge={bsCtxCmd,bsCtxSoon,bsSelectSoon};
})();
