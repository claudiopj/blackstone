(function(){
"use strict";
const BS=window.BS,S=BS.S;
const {$,ANDROID,STYLE,api,app,cur,fmtDay,isGame,play_,reduced,stOf}=BS.core;
S.Shelf_setMusLight=null;;
function museumData(){
  return S.allShelves.filter(sh=>(sh.kind==="console"||sh.kind==="steam")&&BS.home.ownItems(sh).some(isGame)).map(sh=>({id:sh.id,name:sh.name,style:STYLE[sh.id]||STYLE.media,
    games:BS.home.ownItems(sh).filter(isGame).map(g=>{ const h=S.HIST[g.id],i=g.info||{};return {id:g.id,title:g.title,front:()=>{const u=g.art&&g.art.front;if(!u)return Covers.frontAsync(stOf(g),g);return /^bsfile:/.test(u)?u+(u.includes("?")?"&":"?")+"t=768":u} ,spine:g.art&&g.art.spine||null,year:BS.library.yearOf(g)||null,
      dev:i.dev||null,pub:i.pub||null,genre:BS.library.genreOf(g),rating:i.rating?+i.rating:null,metacritic:i.metacritic||null,group:BS.library.groupOf(g),
      hours:h&&h.count?BS.overlays.fmtPlay(h.ms)+" played":null,plays:h&&h.count||0,added:g.added||0,manual:!!(g.art&&g.art.manual&&g.art.manual.length),manualPage:g.art&&g.art.manual&&g.art.manual[0]||null,manualPages:g.art&&g.art.manual||[],back:g.art&&g.art.back?(/^bsfile:/.test(g.art.back)?g.art.back+(g.art.back.includes("?")?"&":"?")+"t=1024":g.art.back):null,disc:g.art&&g.art.disc||null,boxFull:!!(g.art&&g.art.front&&g.art.back&&g.art.spine),players:i.players||null,esrb:i.esrb||null,media:(BS.insert.MEDIA[sh.id]||{}).kind||"disc",mediaSize:(BS.insert.MEDIA[sh.id]||{}).size||0,last:h&&h.last?fmtDay(h.last/1000):null,fav:BS.library.isFav(g),_g:g,_sh:sh}}),
    console:{model:S.themes[sh.id]&&S.themes[sh.id].model||BS.customize.BUILTIN_MODEL[sh.id]||null,opts:BS.customize.modelOpts(sh.id),controller:S.themes[sh.id]&&S.themes[sh.id].controller||null}}));
}
function musArtOf(g){const a=g&&g.art||{};return {spine:a.spine||null,back:a.back?(/^bsfile:/.test(a.back)?a.back+(a.back.includes("?")?"&":"?")+"t=1024":a.back):null,disc:a.disc||null,boxFull:!!(a.front&&a.back&&a.spine)}}
S.musOpenTok=0;;
async function openMuseum(at){BS.pickers.uiCrumb("Museum");
  if(BS.nav.sysBusy()||(S.mode!=="browse"&&S.mode!=="details"))return;
  if(window.BS_LOAD){try{await window.BS_LOAD.threeD()}catch{}}
  if(!window.Museum||!Museum.available()){BS.overlays.toast("The museum needs WebGL, which isn't available here");return}
  if(!S.allShelves.some(sh=>(sh.kind==="console"||sh.kind==="steam")&&sh.items.some(isGame))){BS.overlays.toast("Nothing on the shelves yet");return}
  BS.notes.closeDetails(true);S.musLaunch=null;


  Museum.setShadows(true);Museum.setLighting(BS.museumRoom.musLightNow(BS.museumRoom.musStyle()));S.musRoom.open=false;
  const tOpen=performance.now();
  S.mode="museum";app.classList.add("museum-open");const el=$("museum");el.classList.add("on","filling");el.setAttribute("aria-hidden","false");



  const tok=++S.musOpenTok,want=at||(cur()&&cur().id);void el.offsetWidth;
  requestAnimationFrame(()=>requestAnimationFrame(()=>{
    if(tok!==S.musOpenTok||S.mode!=="museum")return;
    const data=museumData();
    const ri=Math.max(0,data.findIndex(r=>r.id===want));Museum.setRow(ri);museumSelect.first=true;
    Museum.setRoom(BS.museumRoom.musRoomKeys(BS.museumRoom.musStyle()));
    const ok=Museum.open(Object.assign(data,{mail:BS.museumRoom.musStyle().mail!==false,owner:BS.ach.RA.on&&BS.ach.RA.profile&&BS.ach.RA.profile.user||"",hist:S.HIST,favs:(S.cfgInfo&&S.cfgInfo.config.ui.favorites)||[],lib:BS.museumRoom.musLib(),tv:BS.museumRoom.musStyle().tv===true,walkIn:BS.museumRoom.musStyle().walkIn!==false&&!reduced()}),{onTvEnded:err=>err?BS.tv.tvFailed():BS.tv.tvNext(1),onTvChannel:d=>BS.tv.tvNext(d),onTvBand:d=>BS.tv.tvBand(d),booklet:mg=>BS.reader.makeBooklet(mg._g),libCover: BS.museumRoom.libCover,movieArt:d=>Promise.all([BS.reader.movieDisc(d).catch(()=>null),BS.reader.movieInsert(d).then(u=>u&&u[0]||null).catch(()=>null)]).then(([disc,inside])=>({disc,inside})),libBack:d=>d.kind==="movie"?BS.reader.movieBack(d).catch(()=>null):api.libraryCover(d.id,"back").catch(()=>null),onSelect:museumSelect,okWord:()=>BS.padui.okWord(),onSound:n=>play_(n),log:m=>api.log&&api.log(m),onShown:()=>{if(S.musBootSplash)S.musBootSplash();if(S.mode==="museum")play_("museum")},onReady:ms=>api.log&&api.log("museum open: build+shaders "+Math.round(performance.now()-tOpen)+" ms (shaders "+ms+" ms)")});
    if(!ok){el.classList.remove("on","filling");el.setAttribute("aria-hidden","true");museumTeardown();S.mode="browse";BS.audio.ambient(true);BS.overlays.toast("Couldn't start the museum (WebGL)");return}
    renderMusHints();BS.museumRoom.musApplyStyle(BS.museumRoom.musStyle());BS.museumRoom.libRefresh();if(api.onTvFound&&!BS.tv.tvS.hooked){BS.tv.tvS.hooked=true;api.onTvFound(()=>{if(S.mode==="museum"&&Museum.tvPowered()&&(BS.tv.tvCh()==="ads"||BS.tv.tvCh()==="mix")&&!BS.tv.tvS.list.length)BS.tv.tvStart()})}
    if(S.musGuideNext){S.musGuideNext=false;setTimeout(()=>{if(tok!==S.musOpenTok||S.mode!=="museum")return;if(Museum.isFilling())Museum.skipFill();BS.tv.tvGuideGo()},350)}
    clearInterval(S.musFillT);S.musFillT=setInterval(()=>{if(!Museum.isFilling()){el.classList.remove("filling");clearInterval(S.musFillT)}},200);
  }));
  BS.audio.ambient(false);

  if(window.Sound&&Sound.roomStart&&S.soundOn&&!(S.cfgInfo&&S.cfgInfo.config.ui.museumRoom===false))Sound.roomStart(1);
}
S.musFillT=0;
S.musGuideNext=false;;
function museumTeardown(){clearInterval(S.musFillT);if(BS.tv.tvS.guide)BS.tv.tvGuideClose(true);BS.tv.tvS.tok++;BS.tv.tvFlush();BS.tv.tvS.bad.clear();BS.tv.tvS.list=[];clearInterval(BS.tv.tvS.slideT);BS.tv.tvS.slideT=0;try{Museum.tvOff&&Museum.tvOff()}catch{}if(BS.museumRoom.rdr.open)BS.museumRoom.libClose();if(S.musFind.open)BS.museumRoom.musFindClose();if(S.musRoom.open)BS.museumRoom.musRoomClose();if(S.musFit.open)BS.museumRoom.musFitClose();if(window.Sound&&Sound.roomStop)Sound.roomStop();app.classList.remove("museum-open");const el=$("museum");el.classList.remove("on","filling");el.setAttribute("aria-hidden","true")}
function closeMuseum(){
  if(S.mode!=="museum")return;if(BS.museumRoom.musAdd.open)BS.museumRoom.musAddClose(true);museumTeardown();
  setTimeout(()=>{if(S.mode!=="museum")Museum.close()},650);S.mode="browse";BS.audio.ambient(true);BS.audio.sfx.back();BS.bridge.bsSelectSoon();
}
function musAcquired(id){try{const m=JSON.parse(localStorage.getItem("museum-acquired")||"{}");return m&&m[String(id)]||null}catch{return null}}
function museumSelect(c){
  if(!c)return;BS.bridge.bsSelectSoon(); const r=c.row;$("musRow").textContent=r.name;
  if(c.wide&&c.wide.tv){$("musRow").textContent="Room";$("musTitle").textContent="Retro TV";$("musMeta").textContent=`${c.wide.sub} · ${BS.padui.okWord()} to ${c.wide.on?"watch":"turn it on"}`;if(!museumSelect.first)play_("tick",{dir:1});museumSelect.first=false;renderMusHints();return}
  if(c.wide){$("musRow").textContent=c.wide.rack?"Reading corner":"Shelf";$("musTitle").textContent=c.wide.label;$("musMeta").textContent=c.wide.sub+` · ${BS.padui.okWord()} to zoom in`;if(!museumSelect.first)play_("tick",{dir:1});museumSelect.first=false;renderMusHints();return}
  if(c.stack){const k=c.stack;$("musRow").textContent=k.guide?"Guide box":"Magazine box";$("musTitle").textContent=k.series;$("musMeta").textContent=[`${k.n} ${k.guide?"guides":"issues"}`,k.years,`${BS.padui.okWord()} to flip through`].filter(Boolean).join(" · ");if(!museumSelect.first)play_("tick",{dir:1});museumSelect.first=false;renderMusHints();return}
  if(c.lib&&c.fan){const d=c.lib,f=c.fan;$("musRow").textContent=f.series;$("musTitle").textContent=d.title;$("musMeta").textContent=[`${f.i+1} of ${f.n}`,d.type==="pdf"?"PDF":d.pages?d.pages+" pages":""].filter(Boolean).join(" · ");renderMusHints();return}
  if(c.lib&&c.lib.kind==="movie"){const d=c.lib;$("musRow").textContent=d.type==="series"?"TV show":"Movie";$("musTitle").textContent=d.title;$("musMeta").textContent=`In your Stremio library · ${BS.padui.okWord()} to pick it up`}
  else if(c.lib){const d=c.lib;$("musRow").textContent=d.kind==="guide"?"Strategy guide":"Magazine";$("musTitle").textContent=d.title;$("musMeta").textContent=[d.series,d.type==="pdf"?"PDF":d.pages?d.pages+" pages":""].filter(Boolean).join(" · ")}
  else if(c.tv){const m=c.tv.meta,ch=BS.tv.TV_BANDS.includes(c.tv.ch)?c.tv.ch:"ads",card=m?!!(m.trailer||m.recent):(ch==="trailers"||ch==="recent");$("musRow").textContent="Retro TV · "+BS.tv.TV_NAMES[ch];
    if(card){const tr=m?!!m.trailer:ch==="trailers";$("musTitle").textContent=m?m.game:tr?"No trailers yet":"Nothing played yet";$("musMeta").textContent=m?[c.tv.card&&c.tv.card.sub,tr?`${BS.padui.okWord()} to watch the trailer`:`${BS.padui.okWord()} to play it`].filter(Boolean).join(" · "):tr?"Trailers come with your games' LaunchBox details":"The games you play turn up here"}
    else{const none=BS.tv.tvS.loaded&&!BS.tv.tvS.list.length,m=none?null:c.tv.meta; $("musTitle").textContent=m?(m.game||m.title):(none?"Nothing on yet":"Tuning in…");$("musMeta").textContent=m?[m.game&&m.title!==m.game?m.title:"",m.year,"from the Internet Archive"].filter(Boolean).join(" · "):(none?"No ads found yet: Blackstone is still looking in the background (the first time takes a while)":"")}
    museumSelect.first=false;renderMusHints();return}
  else if(c.delivery){if(S.musRoom.open)BS.museumRoom.musRoomClose();const v=c.delivery,many=v.n>1,where=/ shelves$/.test(v.shelf)?`across ${v.shelf}`:`for your ${v.shelf} shelf`;$("musRow").textContent=many?"New arrivals":"New arrival";
    if(v.waiting){$("musTitle").textContent="Mail call";$("musMeta").textContent="Something has arrived for the collection…"}
    else if(v.open){$("musTitle").textContent="Unpacking…";$("musMeta").textContent=`${many?v.n+" new games":"A new game"} ${where} · ${BS.padui.okWord()} to skip`}
    else{$("musTitle").textContent=v.crate?"A crate has arrived":"A package has arrived";$("musMeta").textContent=`${many?v.n+" new games ":"A new game "}${where} · hold ${BS.padui.okWord()} to open it`}
    museumSelect.first=false;renderMusHints();return}
  else if(c.console){$("musTitle").textContent=`${r.name} console`;$("musMeta").textContent=`${r.games.length} games on this shelf · ${r.stats.hours}${r.stats.top?" · most played: "+r.stats.top:""}`}
  else{const g=c.game._g;const h=S.HIST[g.id];const aq=musAcquired(c.game.id);if(aq&&Date.now()-aq.at<7*864e5)$("musRow").textContent="New acquisition";$("musTitle").textContent=g.title;$("musMeta").textContent=[aq?`${aq.no?"Item #"+aq.no+" · ":""}acquired ${new Date(aq.at).toLocaleDateString(undefined,{day:"numeric",month:"short",year:"numeric"})}`:"",c.sealed?"Still sealed":"",g.region,h&&h.count?"played "+fmtDay(h.last/1000):"not played yet",BS.library.isFav(g)?"♥ favorite":""].filter(Boolean).join(" · ")}


  const tNow=performance.now(),thin=ANDROID&&!c.console&&tNow-(museumSelect.tickAt||0)<85;
  if(!museumSelect.first&&!thin){play_(c.console?"pedestal":"tick",{dir:1});museumSelect.tickAt=tNow}museumSelect.first=false;renderMusHints();
}
function musHandHints(pad){const st=musHand();
  if(st.reading)return [[pad?["L"]:["←","→"],`${st.pageLabel} · ${st.pages} pages`],[pad?["L2","R2"]:["↑","↓"],"Zoom"],[pad?["R"]:["W","S"],"Move page"],[pad?["sq"]:["X"],"Put manual back"],[pad?["o"]:["Esc"],"Done reading"]];
  if(st.discOut)return [[pad?["x"]:["Enter"],"Hold to play"],[pad?["R"]:["←","→"],"Turn"],[pad?["L2","R2"]:["↑","↓"],"Zoom"],[pad?["o"]:["Esc"],`Put ${lcWord(heldWord(st.game))} back`]];
  if(st.open)return [[pad?["x"]:["Enter"],`Take ${lcWord(heldWord(st.game))} out`],...(st.hasManual?[[pad?["sq"]:["X"],"Read manual"]]:[]),[pad?["R"]:["←","→"],"Turn"],[pad?["L2","R2"]:["↑","↓"],"Zoom"],[pad?["L"]:["W","A","S","D"],"Move"],[pad?["o"]:["Esc"],"Close case"]];
  return [[pad?["R"]:["←","→"],"Turn"],[pad?["L2","R2"]:["↑","↓"],"Zoom"],[pad?["L"]:["W","A","S","D"],"Move"],[pad?["x"]:["Enter"],st.wrapped?"Hold to unwrap":"Open case"],...(BS.tv.tvS.heldAd?[[pad?["tri"]:["T"],"Watch TV ad"]]:[]),[pad?["o"]:["Esc"],"Put back"]];}
function renderMusHints(){
  const h=$("musHints");const pad=S.inputMode==="pad";const held=Museum.isHolding(),c=Museum.current();
  BS.tv.tvRefreshHeld();
  if(BS.tv.tvS.guide)BS.tv.tvGuideChrome();
  const items=BS.tv.tvS.guide?[]:musHand().tv?(()=>{const ch=BS.tv.tvCh(),m=Museum.tvMeta();return [[pad?["↔"]:["←","→"],ch==="ads"?"Next ad":"Next"],[pad?["↕"]:["↑","↓"],"Channel"],...(m&&m.trailer?[[pad?["x"]:["Enter"],"Watch trailer"]]:BS.tv.tvOwned(m)?[[pad?["x"]:["Enter"],"Play this game"]]:[]),[pad?["tri"]:["T"],"TV guide"],[pad?["sq"]:["X"],"Turn off"],[pad?["o"]:["Esc"],"Back"]]})():musHand().opening?[[pad?["x","o"]:["Enter","Esc"],"Skip"]]:c&&c.delivery?(c.delivery.waiting?[[pad?["x"]:["Enter"],"Skip"]]:[[pad?["L"]:["←","→","↑","↓"],"Turn"],[pad?["x"]:["Enter"],"Hold to open"],[pad?["o"]:["Esc"],"Skip"]]):S.musFind.open?[[pad?["L"]:["←","→","↑","↓"],"Move"],[pad?["R"]:["PgUp","PgDn"],"Scroll"],[pad?["L1","R1"]:["Tab"],"Section"],[pad?["x"]:["Enter"],"Select"],[pad?["o"]:["Esc"],window.BlackstoneIA&&BlackstoneIA.typing&&BlackstoneIA.typing()?"Hide keyboard":"Close"]]:Museum.isWide&&Museum.isWide()?[[pad?["L"]:["←","→","↑","↓"],"Choose a section"],[pad?["x"]:["Enter"],c&&c.wide&&c.wide.empty?"Find some":"Zoom in"],...(c&&c.wide&&c.wide.rack&&c.wide.kind!=="movie"?[[pad?["sq"]:["X"],c.wide.empty?"Find some":"Find more"]]:[]),...(c&&c.wide&&c.wide.tv?[[pad?["tri"]:["T"],"TV guide"]]:[[pad?["tri"]:["L"],pad?"Room":"Lighting"]]),[pad?["o"]:["Esc"],"Back to shelf"]]:musHand().fan?[[pad?["L"]:["←","→"],"Flip"],[pad?["L1","R1"]:["Q","E"],musHand().fanYears?"Year":"Skip 10"],[pad?["x"]:["Enter"],musHand().libWrapped?"Hold to unwrap":"Read"],[pad?["tri"]:["P"],"Pick up"],[pad?["o"]:["Esc"],"Put back"]]:musHand().libHeld?[[pad?["R"]:["←","→"],"Turn"],[pad?["L2","R2"]:["↑","↓"],"Zoom"],[pad?["x"]:["Enter"],musHand().libWrapped?"Hold to unwrap":musHand().libMovie?(musHand().movieDisc?"Watch in Stremio":musHand().movieOpen?"Take out the disc":"Open case"):"Read"],...(musHand().libMovie?[[pad?["sq"]:["X"],"Read insert"]]:[]),[pad?["o"]:["Esc"],musHand().movieDisc?"Put the disc back":musHand().movieOpen?"Close case":"Put back"]]:held&&Museum.isHoldingCase()?musHandHints(pad):held?[[pad?["R"]:["←","→"],"Turn"],[pad?["o"]:["Esc"],"Put down"]]:[[pad?["L"]:["←","→"],pad?"Move":"Case"],...(pad?[]:[[["↑","↓"],"Shelf"]]),[pad?["L1","R1"]:["Q","E"],"Skip 10"],...(pad?[]:[[["L"],"Lighting"]]),...(c&&c.lib&&c.lib.kind!=="movie"?[[pad?["sq"]:["X"],"Find more"]]:[]),[pad?["x"]:["Enter"],c&&c.stack?"Flip through":c&&c.parcel?"Hold to open":"Pick up"],...(c&&c.console&&Museum.consoleFit&&Museum.consoleFit()?[[pad?["sq"]:["X"],"Fit console"]]:[]),[pad?["tri"]:["Tab"],"Room"],[pad?["o"]:["Esc"],"Back to shelf"]];


  const sig=(pad?"p"+BS.padui.glyph("x"):"k")+JSON.stringify(items);if(sig===renderMusHints.sig&&h.childElementCount===items.length)return;renderMusHints.sig=sig;h.innerHTML="";
  items.forEach(([keys,label])=>{const b=document.createElement("button");b.type="button";b.className="hint";b.innerHTML=`<span class="keys">${(pad?keys.map(BS.padui.glyph):keys.map(k=>`<span class="g">${k}</span>`)).join("")}</span><span>${label}</span>`;if(label==="TV guide")b.addEventListener("click",()=>{BS.padui.setInput("pointer");BS.tv.museumY()}); h.appendChild(b)});
}
function museumActivate(){BS.bridge.bsSelectSoon();

  {const c0=Museum.current();if(c0&&c0.console&&c0.row&&c0.row.id&&!Museum.isHolding()&&!(Museum.consoleFit&&Museum.consoleFit())&&BS.museumRoom.musAddOpen(c0.row.id,c0.row.name))return}
  const r=Museum.activate();if(!r){museumSelect.first=true;museumSelect(Museum.current());return}
  if(r.held!=null){play_(r.held?"open":"back");BS.audio.rumble(.2,.4,100);renderMusHints();return}
  if(r.lifted){BS.audio.rumble(.1,.3,80);renderMusHints();setTimeout(renderMusHints,450);return}
  if(r.find){BS.museumRoom.museumFind(r.find);return}
  if(r.libLift){BS.audio.rumble(.1,.3,80);renderMusHints();return}
  if(r.fan){BS.audio.rumble(.1,.3,80);museumSelect(Museum.current());return}
  if(r.skipped){play_("tick",{dir:1});renderMusHints();return}
  if(r.parcelTap){BS.overlays.toast(`Hold ${BS.padui.okWord()} to open your package`);play_("tick",{dir:1});return}
  if(r.sealedLib){BS.overlays.toast(`Still in its bag: hold ${BS.padui.okWord()} to open it`);play_("tick",{dir:1});return}
  if(r.tv){if(r.playing&&Museum.tvMeta()){museumSelect(Museum.current());return}BS.tv.tvTune();return}
  if(r.tvPlay){const tm=Museum.tvMeta();if(tm&&tm.trailer){play_("open");api.openTrailer(tm.video).then(x=>{if(x&&x.external)BS.overlays.toast("Trailer opened in your browser")}).catch(()=>{});return}const o=BS.tv.tvOwned(tm);if(o){Museum.tvOff();BS.tv.museumPlay({_g:o.g,_sh:o.sh})}else{const m=Museum.tvMeta();BS.overlays.toast(m&&m.console?"That's a console ad: no game to start":"That game isn't on your shelves");play_("error")}return}
  if(r.movieOpen||r.movieDisc){BS.audio.rumble(.1,.3,80);renderMusHints();return}
  if(r.lib){BS.museumRoom.libOpen(r.lib);return}
  if(r.inHand){const s=musHand();if(s.reading||s.discOut)return;if(Museum.handX()){BS.audio.rumble(.08,.25,60);renderMusHints()}return}
}
const musHand=()=>window.Museum&&Museum.handState?Museum.handState():{};
const lcWord=w=>w==="UMD"?w:String(w).toLowerCase();
function heldWord(g){const id=g&&g._sh&&g._sh.id;return (id?BS.insert.mediaWord(id):g&&g.media==="cart"?"Cartridge":"Disc").replace(" disk","")}
const musReading=()=>!!musHand().reading;
function museumX(){const s=musHand();if(s.delivery)return;if(s.tv){BS.tv.tvS.tok++;clearInterval(BS.tv.tvS.slideT);BS.tv.tvS.slideT=0;if(BS.tv.tvS.guide)BS.tv.tvGuideClose();Museum.tvPower(false);Museum.back();play_("back");renderMusHints();return}
  if(s.libHeld&&s.libMovie){const c=Museum.current();if(c&&c.lib&&c.lib.kind==="movie"){play_("flip");BS.museumRoom.libOpen(c.lib,true)}return}
  if(!s.held&&!Museum.isHolding()){const c=Museum.current();if(c&&((c.lib&&c.lib.kind==="movie")||(c.wide&&c.wide.kind==="movie"))){BS.overlays.toast("Add movies and shows in Stremio: they turn up here");return}if(c&&(c.lib||(c.wide&&c.wide.rack))){BS.museumRoom.museumFind(c.lib?c.lib.kind:c.wide.kind);return}if(c&&c.console){if(!BS.museumRoom.musFitOpen()){BS.overlays.toast("Add a 3D model for this console in Settings → Customize");play_("error")}}return}if(!s.held||!Museum.handY)return;if(!s.reading&&(!s.open||s.discOut))return;const r=Museum.handY();if(!r){if(s.open&&!s.hasManual)BS.overlays.toast("No manual for this game yet");return}renderMusHints()}
BS.museumUi={closeMuseum,heldWord,lcWord,musAcquired,musArtOf,musHand,musHandHints,musReading,museumActivate,museumData,museumSelect,museumTeardown,museumX,openMuseum,renderMusHints};
})();
