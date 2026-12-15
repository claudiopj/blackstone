(function(){
"use strict";
const BS=window.BS,S=BS.S;
const {$,ANDROID,STYLE,api,cur,curGame,fmtDate,fmtSize,isGame,play_,save,shelfFor,stOf}=BS.core;
window.Shelf.bottomInfo=async g0=>{const g=g0||curGame();if(!g)return null;
  const sh=shelfFor(g)||{},st=stOf(g),i=g.info||{},h=BS.library.histOf(g),a=g.art||{},game=isGame(g),r=game?BS.ach.raFor(g):null,md=BS.insert.MEDIA[sh.id]||{};
  let front=a.front||a.icon||null;if(!front){try{front=await Covers.frontAsync(st,g)}catch{front=null}}
  return {id:String(g.id!=null?g.id:g.title),kind:g.kind,title:g.title||"",system:{id:sh.id||"",name:sh.name||""},hue:g.hue!=null?g.hue:st.hue,
    style:{ratio:st.ratio,depth:st.depth,rc:st.rc,re:st.re,edge:st.edge,pack:st.pack||(st.rc<=.012?(st.depth<.1?"jewel":"box"):"keep") ,caseColor:st.caseColor,caseSide:st.caseSide,spineInk:st.spineInk,band:st.band||null,spineBand:st.spineBand||null,glow:st.glow,tint:st.tint||null},
    media:{kind:md.kind||"disc",size:md.size||.62,word:BS.insert.mediaWord(sh.id||"")},
    art:{front:front?BS.art.thumb(front,1024):null,back:a.back?BS.art.thumb(a.back,1024):null,spine:a.spine?BS.art.thumb(a.spine,1024):null,disc:a.disc?BS.art.thumb(a.disc,768):null,full:a.full?BS.art.thumb(a.full,1024):null},
    year:game?BS.library.yearOf(g):null,genre:game?BS.library.genreOf(g):null,dev:i.dev||null,pub:i.pub||null,players:i.players||null,rating:i.rating?+i.rating:null,
    region:g.region||null,size:fmtSize(g.sizeBytes)||null,discs:g.discs&&g.discs.length>1?g.discs.length:0,desc:String(BS.nav.descFor(g)||"").slice(0,1600),
    played:h&&h.count?BS.overlays.fmtPlay(h.ms):null,plays:h&&h.count||0,last:h&&h.last?fmtDate(h.last/1000):null,fav:game?BS.library.isFav(g):false,manual:game&&g.kind==="rom"?BS.reader.hasManual(g):false,
    ach:r?{earned:r.earned||0,total:r.total||0,mastered:r.mastered==="mastered"}:null,achOn:!!BS.ach.RA.on,
    theme:(()=>{try{return {id:BS.theme.themeId(),bg:BS.theme.themeOf().tint(BS.shelfinfo.shelfHue(g),g,BS.shelfinfo.shelfPos())}}catch{return null}})()}};
window.Shelf.bottomMuseum=async()=>{if(S.mode!=="museum"||!window.Museum||!Museum.bottomRow)return null;const r=Museum.bottomRow();if(!r)return null;
  const N=r.boxes.length,at=r.sel>=0?r.sel:0,from=Math.max(0,Math.min(N-41,at-20)),st=STYLE[r.id]||STYLE.media,c=Museum.current&&Museum.current();
  const games=r.boxes.slice(from,from+41).map((b,k)=>{const g=b.g._g||{},f=g.art&&g.art.front;return {i:from+k,id:String(b.g.id),title:b.g.title||g.title||"",cover:f?BS.art.thumb(f,256):null,sealed:b.sealed}});
  const s=r.sel>=0?r.boxes[r.sel]:null,game=s&&s.g._g?await window.Shelf.bottomInfo(s.g._g):null;if(game){game.sealed=s.sealed;game.artOk=!!(s.g._g.kind==="rom"&&s.g._g.file&&api.artStudio&&window.BS_STUDIO)}
  const h=BS.museumUi.musHand();
  return {row:{id:r.id,name:r.name,i:r.row,n:r.rows,count:N,from,sel:r.sel,held:r.held,wide:!!r.wide,style:{glow:st.glow,tint:st.tint||null,ratio:st.ratio}},games,game,
    hand:{held:!!h.held,open:!!h.open,discOut:!!h.discOut,reading:!!h.reading,word:h.held?BS.museumUi.heldWord(h.game):""},room:bsRoom(),
    hud:{row:$("musRow").textContent,title:$("musTitle").textContent,meta:$("musMeta").textContent,sealed:!!(c&&c.sealed)}}};
const BS_ROOM_KEYS=["wall","floor","shelf","plinths","ropes","bench","posters"];
function bsRoom(){const st=BS.museumRoom.musStyle(),v={light:BS.museumRoom.musLightNow(st),timeOfDay:!!st.timeOfDay};BS_ROOM_KEYS.forEach(k=>{v[k]=st[k]});
  return {v,opts:[{key:"light",label:"Lighting",type:"choice",opts:BS.museumRoom.MUS_SCENES}].concat(BS.museumRoom.MUS_ROOM.filter(o=>BS_ROOM_KEYS.includes(o.key)).map(o=>({key:o.key,label:o.label,type:o.type,opts:o.opts||null})))}}
function bsRoomSet(a){if(!a||typeof a!=="object")return false;const k=String(a.key||""),val=a.val;
  if(k==="light"){if(!BS.museumRoom.MUS_SCENES.some(x=>x[0]===val))return false}
  else{const o=BS.museumRoom.MUS_ROOM.find(x=>x.key===k);if(!o||!BS_ROOM_KEYS.includes(k))return false;if(o.type==="bool"?typeof val!=="boolean":!o.opts.some(x=>x[0]===val))return false}
  BS.museumRoom.musSetOpt(k,val);play_(k==="light"?"lamp":"tick",{dir:1});if(S.musRoom.open)BS.museumRoom.musRoomRender();return true}
window.Shelf.shortcutOptions=async kind=>{if(!ANDROID)return [];
  if(kind==="app"){const L=api.androidApps?await api.androidApps():[];return L.map(a=>({key:"app:"+a.pkg,label:a.label,sub:"App"}))}
  if(kind==="shelf")return S.shelves.filter(s=>s.kind==="console"&&s.items.some(isGame)).map(s=>({key:"shelf:"+s.id,label:s.name,sub:s.items.filter(isGame).length+" games"}));
  if(kind==="game"){const out=[];for(const s of S.shelves){if(s.kind!=="console")continue;for(const g of s.items)if(isGame(g)&&g.kind==="rom")out.push({g,s,f:BS.library.isFav(g)?1:0,p:(S.HIST[g.id]&&S.HIST[g.id].count)||0})}
    out.sort((a,b)=>b.f-a.f||b.p-a.p||String(a.g.title).localeCompare(String(b.g.title)));return out.slice(0,80).map(x=>({key:"game:"+x.g.id,label:x.g.title,sub:(x.f?"♥ ":"")+x.s.name}))}
  return []};
window.Shelf.bottomShortcut=key=>{if(!ANDROID)return false;const k=String(key||""),at=k.indexOf(":"),kind=k.slice(0,at),v=k.slice(at+1);if(at<0||!v)return false;
  if(S.mode==="setup"||S.mode==="museum"||S.mode==="launch"||S.mode==="boot"||(window.BS_STUDIO&&BS_STUDIO.isOpen()))return false;if(BS.qm.qm.open)BS.qm.qmClose(true);
  if(kind==="app"){if(!api.launchApp)return false;play_("open");BS.overlays.toast("Opening the app…");api.launchApp(v).catch(e=>{BS.overlays.toast(e&&e.message||"Couldn't open that app");play_("error")});return true}
  if(BS.nav.sysBusy()||!/^(browse|details|inspect)$/.test(S.mode))return false;
  if(S.mode==="inspect")BS.inspect.closeInspect();
  if(kind==="shelf"){const si=S.shelves.findIndex(s=>s.id===v);if(si<0)return false;if(si!==S.sysIdx)BS.nav.setSystem(si);return true}
  if(kind==="game"){let si=-1,gi=-1;S.shelves.forEach((s,n)=>{if(si>=0||s.kind!=="console")return;const j=s.items.findIndex(g=>g&&String(g.id)===v);if(j>=0){si=n;gi=j}});if(si<0)return false;
    if(si===S.sysIdx)BS.nav.go(gi);else{BS.notes.closeDetails(true);S.sysIdx=si;S.sel=gi;S.flipped=false;S.spin=0;S.spinT=0;BS.shelf.build();BS.audio.tuneTo(cur());BS.ach.raShelfLoad();BS.customize.preloadModel();save()}
    BS.bridge.bsSelectSoon();return true}
  return false};
window.Shelf.bottomCmd=(c,arg)=>{if(c==="rd"||c==="find"||c==="det")return BS.bridge.bsCtxCmd(c,arg);
  if(BS.qm.qm.open&&c!=="menu")BS.qm.qmClose(true);
  if(S.mode==="museum"){if(Museum.wake)Museum.wake();
    if(c==="mpick")return Museum.pickCol&&Museum.pickCol(+arg);
    if(c==="unwrap"){const ok=Museum.unwrapCol&&Museum.unwrapCol(+arg);if(ok){BS.audio.rumble(.6,.8,260);BS.museumUi.renderMusHints()}return ok}
    if(c==="play"){const k=Museum.current();if(k&&k.game&&!k.sealed&&(!Museum.isHolding()||Museum.isHoldingCase()))BS.tv.museumPlay(k.game);return}
    if(c==="prev"||c==="next"){if(!Museum.isHolding())Museum.move(c==="next"?1:-1,0);return}


    if(c==="mrow"){if(!Museum.isHolding())Museum.move(0,+arg<0?-1:1);return}
    if(c==="mact"){const r=Museum.bottomRow&&Museum.bottomRow();if(Museum.isHoldingCase()||(r&&r.sel>=0&&!Museum.isHolding()))BS.museumUi.museumActivate();BS.bridge.bsSelectSoon();return}
    if(c==="mback"){if(Museum.isHolding())BS.attract.museumBack();BS.bridge.bsSelectSoon();return}
    if(c==="mturn"){if(Museum.isHolding()&&arg&&typeof arg==="object"){const n=v=>Math.max(-120,Math.min(120,+v||0));Museum.turn(n(arg.dx),n(arg.dy))}return}
    if(c==="mzoom"){if(Museum.isHolding()&&Museum.zoomHand)Museum.zoomHand(+arg<0?-1:1);return}
    if(c==="room"){const ok=bsRoomSet(arg);BS.bridge.bsSelectSoon();return ok}


    if(c==="art"){const k=Museum.current(),mg=k&&k.game,g=mg&&mg._g;if(!g||g.kind!=="rom"||!g.file||!api.artStudio||!window.BS_STUDIO||BS_STUDIO.isOpen()||Museum.isHolding())return false;
      play_("panel");if(Museum.setPaused)Museum.setPaused(true,"studio");
      const ok=BS_STUDIO.open({systemId:mg._sh.id,file:g.file,title:g.title,id:g.id,game:g,onClose:()=>{if(Museum.setPaused)Museum.setPaused(false,"studio");if(S.mode==="museum"&&Museum.refreshArt)Museum.refreshArt([g.id],x=>BS.museumUi.musArtOf(x._g));BS.bridge.bsSelectSoon()}});
      if(!ok&&Museum.setPaused)Museum.setPaused(false,"studio");return ok}
    if(c!=="menu")return}
  const browsing=S.mode==="browse"||S.mode==="details";
  if(c==="sys"){const id=arg&&typeof arg==="object"?String(arg.key||""):"";return !!id&&window.Shelf.bottomShortcut("shelf:"+id)}
  if(c==="play"){if(browsing)BS.play.play();return}
  if(c==="fav")return BS.home.toggleFav();
  if(c==="details"){if(S.mode==="details")BS.notes.closeDetails();else BS.details.openDetails();return}
  if(c==="inspect"){if(S.mode==="inspect"){BS.inspect.closeInspect();BS.inspect.detailsReturn()}else BS.inspect.openInspect();return}
  if(c==="manual"){if(S.mode!=="inspect")BS.inspect.openInspect();const t0=performance.now();(function wait(){if(S.mode!=="inspect")return;if(performance.now()-t0>650){BS.reader.openReader();return}setTimeout(wait,80)})();return}
  if(c==="shuffle"){BS.shuffle.shuffle();return}
  if(c==="prev"||c==="next"){BS.nav.move(c==="next"?1:-1);return}
  if(c==="ach"){if(browsing)BS.ach.openAchievements();return}


  if(c==="art"){const g=curGame();if(!g||g.kind!=="rom"||S.mode==="setup")return;if(S.mode==="inspect")BS.inspect.closeInspect();else if(S.mode==="details")BS.notes.closeDetails();
    if(window.BS_STUDIO&&BS_STUDIO.isOpen())return;if(api.artStudio&&g.file)BS.qm.artStudioFor(g);else BS.qm.qsChooseArt(g);return}
  if(c==="bsettings"){if(S.mode==="setup")return;if(S.mode==="inspect")BS.inspect.closeInspect();play_("panel");Setup.open({page:"bottom"});return}


  if((c==="museum"||c==="settings")&&((window.BS_STUDIO&&BS_STUDIO.isOpen())||(window.BS_READING&&BS_READING.isOpen())))return;
  if(c==="museum"){if(S.mode==="setup")return;if(S.mode==="inspect")BS.inspect.closeInspect();else if(S.mode==="details")BS.notes.closeDetails();BS.museumUi.openMuseum();return}
  if(c==="settings"){if(S.mode==="setup")return;if(S.mode==="inspect")BS.inspect.closeInspect();play_("panel");Setup.open({});return}
  if(c==="menu"){window.Shelf.homeButton();return}};
window.Shelf._musPlay=()=>{const c=window.Museum&&Museum.current();if(S.mode==="museum"&&c&&c.game)BS.tv.museumPlay(c.game)};
window.Shelf.quickMenu=()=>BS.qm.qmOpen();
window.Shelf._qs=()=>({g:(curGame()||{}).title,open:BS.qm.qm.open,r:BS.qm.qm.r,id:BS.qm.qm.rows[BS.qm.qm.r]&&BS.qm.qm.rows[BS.qm.qm.r].r.id,sub:BS.qm.qm.sub,sr:BS.qm.qm.sr,sc:BS.qm.qm.sc,ac:BS.qm.qm.ac,f:(()=>{const f=BS.qm.qsFocusEl();return f&&(f.dataset.v||f.dataset.k||f.className)})(),theme:BS.theme.themeId(),ov:S.themeOverride,bg:BS.theme.bgMode(),bgo:S.bgOverride,vol:BS.home.curVol(),sort:S.sortBy,mode: S.mode});
window.Shelf._artOf=()=>{const g=curGame();return g?{file:g.file,art:Object.assign({},g.art||{})}:null};
window.Shelf._isp=()=>({rx:BS.inspect.isp.rx,ry:BS.inspect.isp.ry,tx:BS.inspect.isp.tx,ty:BS.inspect.isp.ty,tz:BS.inspect.isp.tz,state:BS.inspect.isp.state});
window.Shelf._pickBuild=BS.pickers.pickBuild;
window.Shelf._themes={
  list:()=>Object.keys(BS.theme.THEMES).map(id=>({id,name:BS.theme.THEMES[id].name,custom:BS.theme.THEMES[id].custom?{...BS.theme.THEMES[id].custom,_im:undefined}:null})),
  tint:id=>{const g=curGame()||{hue:220},t=BS.theme.THEMES[id];if(!t)return "";try{return t.tint(BS.shelfinfo.shelfHue(g),g,BS.shelfinfo.shelfPos())}catch{return ""}},
  hue:()=>{const g=curGame();return g?Math.round(BS.shelfinfo.shelfHue(g)):220},
  current:()=>{const t=S.cfgInfo&&S.cfgInfo.config.ui.theme;return BS.theme.THEMES[t]?t:BS.theme.themeId()},
  shelf:()=>{const s=cur();return s?{id:s.id,name:s.name}:null},
  art:()=>{const g=curGame();if(!g||!isGame(g))return null;let front="";try{front=BS.art.thumb(BS.art.frontUrl(g),420)}catch{}return {title:g.title,front,wide:(g.info&&g.info.bg)||(g.art&&g.art.hero)||""}},
  covers:n=>{const s=cur(),L=(s&&s.items||[]).filter(isGame),g=curGame(),i=Math.max(0,L.indexOf(g)),k=n||3,out=[];
    for(let j=i-k;j<=i+k;j++){const x=L[j];let u="";if(x)try{u=BS.art.thumb(BS.art.frontUrl(x),300)}catch{}out.push(u)}return out},
  use:id=>{if(!BS.theme.THEMES[id])return false;if(window.Settings&&Settings.isOpen&&Settings.isOpen()&&Settings.setTheme){Settings.setTheme(id);return true}
    if(!S.cfgInfo)return false;S.cfgInfo.config.ui.theme=id;S.themeOverride=null;BS.theme.applyTheme();BS.theme.updateBg();BS.qm.qmSave();if(BS.qm.qm.open)BS.qm.qsSoft();return true},
  reload:()=>BS.theme.loadCustomThemes(),


  sounds:()=>({sounds:BS.qm.QM_SOUNDS.slice(),music:BS.qm.QM_MUSIC.slice(),sound:BS.qm.qsSndNow(BS.qm.qsUi()),musicNow:BS.audio.mmPick()}),
  ui:(k,v)=>{if(!S.cfgInfo)return;S.cfgInfo.config.ui[k]=v;if(window.Settings&&Settings.isOpen&&Settings.isOpen()&&Settings.setUi)Settings.setUi(k,v);else BS.qm.qmSave()},
  pack:o=>{if(!S.cfgInfo||!o)return;const ui=S.cfgInfo.config.ui,SETUI=!!(window.Settings&&Settings.isOpen&&Settings.isOpen()&&Settings.setUi);
    if(o.sound){if(o.sound==="off"){ui.sound=false;S.soundOn=false;if(window.Sound)Sound.set({enabled:false});if(SETUI)Settings.setUi("sound",false)}
      else if(BS.qm.QM_SOUNDS.some(x=>x[0]===o.sound)){ui.sound=true;S.soundOn=true;ui.soundTheme=o.sound;if(window.Sound)Sound.set({enabled:true,theme:o.sound});if(SETUI){Settings.setUi("sound",true);Settings.setUi("soundTheme",o.sound)}}BS.home.musTvVol()}
    if(o.music&&BS.qm.QM_MUSIC.some(x=>x[0]===o.music)){ui.music=o.music;S.mmTrack=null;BS.audio.ambient(S.mmWant);if(SETUI)Settings.setUi("music",o.music)}
    if(!SETUI)BS.qm.qmSave()}};
window.Shelf._booklet=()=>BS.reader.makeBooklet(curGame());
window.Shelf._rd=()=>({open:BS.reader.rd.open,making:BS.reader.rd.making,for:BS.reader.rd.bookletFor,state:BS.inspect.isp.state,g:curGame()&&curGame().id});
window.Shelf.customizeStep=d=>BS.qm.custStep(d);
addEventListener("blur",()=>document.body.classList.add("idle-bg"));
addEventListener("focus",()=>document.body.classList.remove("idle-bg"));
BS.bridgeBottom={BS_ROOM_KEYS,bsRoom,bsRoomSet};
})();
