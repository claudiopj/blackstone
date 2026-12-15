(function(){
"use strict";
const BS=window.BS,S=BS.S;
const {$,ANDROID,api,app,argsPreview,cur,curGame,emptyShelf,fmtDay,isGame,play_,quote,rawItem,shelfFor}=BS.core;
function fillDetails(){
  const g=curGame(),s=shelfFor(g);if(!g)return;
  {const d=$("details"),k=String(g.id!=null?g.id:g.title);if(d.dataset.gid!==k){d.dataset.gid=k;d.scrollTop=0;BS.preview.dMenuClose(true);BS.preview.dTab("overview",true)}}
  {const gs=cur().items.filter(isGame),gi=gs.indexOf(rawItem());$("dKicker").textContent=`${s.name}${cur()!==s?" · via "+cur().name:""}${gi>=0?` · ${gi+1} of ${gs.length}`:""}`} $("dTitle").textContent=g.title;


  {const lg=$("dLogo"),head=lg.closest(".d-head"),u=!ANDROID&&((g.art&&g.art.logo)||(g.info&&g.info.logo))||"";head.classList.remove("has-logo");lg.hidden=true;lg.onload=lg.onerror=null;
    if(u){lg.alt=g.title;
      lg.onload=()=>{if(curGame()===g&&lg.naturalWidth>8){lg.hidden=false;head.classList.add("has-logo");BS.nav.logoGlow(lg,head);BS.overlays.dvDescFit()}};
      lg.onerror=()=>{lg.hidden=true};
      const put=x=>{if(lg.getAttribute("src")!==x)lg.src=x;else if(lg.complete&&lg.naturalWidth)lg.onload()};
      if(typeof BS.tabs.cleanLogo==="function")BS.tabs.cleanLogo(u).then(r=>{if(curGame()!==g)return;if(r&&r.url){lg.classList.toggle("dark-logo",!!r.dark);put(r.url)}else put(u)}).catch(()=>put(u));
      else put(u)
    }else{lg.removeAttribute("src");head.classList.remove("has-logo");lg.hidden=true}}
  const desc=BS.nav.descFor(g)||"";const dd0=$("dDesc");dd0.textContent=desc;dd0.hidden=!desc;dd0.classList.add("clamp");dd0.style.maxHeight="";{const sa=$("dSecAbout");if(sa)sa.hidden=!desc||g.kind!=="rom"&&g.kind!=="steam"}
  const more=$("dMore");more.hidden=true;more.textContent="More";requestAnimationFrame(()=>BS.overlays.dvDescFit());

  const front=BS.art.frontUrl(g);$("dCover").src=BS.art.thumb(front,420);{const hb=$("dHeroBg"),hsrc=(g.art&&(g.art.hero||g.art.front))||front;hb.style.backgroundImage=`url("${BS.art.thumb(hsrc,g.art&&g.art.hero?768:256)}")`;if(window.bsPlatform&&bsPlatform.os==="android"&&hsrc)BS.artcache.tinyBlur(hsrc,d=>{if(d&&curGame()===g&&!hb.closest(".shot"))hb.style.backgroundImage=`url("${d}")`})}
  const i=g.info||{},chips=$("dChips");chips.innerHTML="";
  const chip=(t,cls)=>{if(!t)return;const c=document.createElement("span");c.className="chipx"+(cls?" "+cls:"");c.textContent=t;chips.append(c)};
  if(g.kind==="rom"){chip(i.release?String(i.release).slice(0,4):i.year);chip(i.genres&&i.genres.split(";")[0].trim());chip(i.players?(i.players==="1"?"1 player":`${i.players} players`):null);chip(i.esrb?i.esrb.replace(/ - .*$/,""):null,"esrb");chip(i.rating?`★ ${(+i.rating).toFixed(1)}`:null,"score");chip(i.metacritic?`Metacritic ${i.metacritic}`:null,"score");if(g.compat)chip(`Xenia: ${g.compat}`,/playable|gameplay/i.test(g.compat)?"score":"esrb")}
  else if(g.kind==="steam"){chip(BS.shuffle.PC_SRC[g.source]||"Steam");if(g.port)chip("Port");chip(BS.library.yearOf(g));chip(BS.library.genreOf(g));chip(i.metacritic?`Metacritic ${i.metacritic}`:null,"score");chip(g.minutes?`${(g.minutes/60).toFixed(1)} h played`:"Not played yet")}
  else if(g.kind==="app")chip("Streaming app");else if(g.kind==="emulator")chip("Emulator");else if(g.kind==="random")chip("Shuffle");


  {const hs=S.HIST[g.id],st=$("dStats");st.innerHTML="";const show=g.kind==="rom"||g.kind==="steam";st.hidden=!show;
    if(show){const mins=g.kind==="steam"&&g.minutes?g.minutes:0;const tiles=[["Played",hs&&hs.ms?BS.overlays.fmtPlay(hs.ms):mins?`${(mins/60).toFixed(1)} h`:"Not yet"],["Last played",hs&&hs.last?fmtDay(hs.last/1000):"Never"],["Launches",String(hs&&hs.count||0)]];
      tiles.forEach(([k,v])=>{const d=document.createElement("div");d.className="d-stat";const a=document.createElement("span");a.textContent=k;const b=document.createElement("b");b.textContent=v;d.append(a,b);st.append(d)})}}

  const shots=(g.kind==="rom"&&i.shots)||[];S.shotSel=0;const ds=$("dShots");ds.innerHTML="";ds.hidden=!shots.length;$("dCover").closest(".d-hero").classList.toggle("shot",!!shots.length);
  shots.forEach((u,k)=>{const d=document.createElement("button");d.type="button";d.className="d-shot"+(k===0?" on":""); const im=document.createElement("img");im.loading="lazy";im.decoding="async";im.alt="";im.src=u;d.append(im);d.addEventListener("click",()=>{if(S.mode==="details")BS.overlays.openShotView(k);else BS.overlays.showShot(k)}) ;ds.append(d)});
  if(shots.length)BS.artcache.heroBgSoon(shots[0],g);
  $("dTrailer").hidden=!(g.kind==="rom"&&i.video);

  {const has=!!shots.length||!$("dTrailer").hidden;$("dNoMedia").hidden=has;$("dTabMedia").classList.toggle("has",has)}
  dShotsMore(g,s,shots);
  dInfoMore(g,s);
  const grid=$("dGrid");grid.innerHTML="";

  const skip=new Set(g.kind==="rom"?["File"]:[]);
  ((g.kind==="rom"||g.kind==="steam")&&s?[["Platform",g.kind==="steam"?(BS.shuffle.PC_SRC[g.source]||"PC"):s.name],...BS.nav.infoRows(g)]:BS.nav.infoRows(g)).filter(([k,v])=>!skip.has(k)&&v!=null&&String(v).trim()!=="").forEach(([k,v])=>{ const box=document.createElement("div");if(/program|file/i.test(k))box.className="wide";const dt=document.createElement("dt"),dd=document.createElement("dd");dt.textContent=k;dd.textContent=v;box.append(dt,dd);grid.append(box)});

  {const box=$("dArt"),row=$("dArtRow");row.innerHTML="";const a=g.art||{},show=g.kind==="rom";box.hidden=!show;$("dTabCopy").hidden=!show;
    if(show){const media=s?BS.insert.mediaWord(s.id):"Disc",man=Array.isArray(a.manual)?a.manual.length:0;
      const items=[["Front cover",!!a.front],["Back cover",!!a.back],["Spine",!!a.spine],[media+" art",!!a.disc],["Manual",man>0,man?`${man} pages`:g.manualMiss?"none found online":""]];
      const full=a.front&&a.back&&a.spine;
      items.forEach(([l,ok,extra])=>{const c=document.createElement("span");c.className="d-art-chip"+(ok?" ok":"");c.textContent=(ok?"✓ ":"")+l+(extra?` · ${extra}`:"");row.appendChild(c)});
      const sum=document.createElement("div");sum.className="d-art-sum";sum.textContent=full&&a.disc&&man?`Complete: full box, ${BS.museumUi.lcWord(media)} and manual`:full?"Full box art"+(a.disc?"":` · no ${BS.museumUi.lcWord(media)} art`)+(man?"":g.manualMiss?" · no manual found online":" · no manual"):"Missing pictures can be fetched in Settings → Box art & manuals → Download missing art now";row.appendChild(sum)}}
  {const si=$("dSecInfo");if(si)si.hidden=!grid.childElementCount}
  let cmd="";
  if(g.kind==="rom")cmd=`${quote(BS.applyUi.gameEmu(g)||s.emulator||s.emulatorName)} ${argsPreview(s.gameArgs,g.file)}`;
  else if(g.kind==="emulator")cmd=quote(s.emulator||"");
  else if(g.kind==="steam")cmd=g.source&&g.source!=="steam"?(BS.shuffle.PC_EXT[g.source]||g.title):`steam://rungameid/${g.appid}`;
  else if(g.kind==="app")cmd=quote(g.path);
  $("dCmd").textContent=cmd;$("dCmd").hidden=!cmd;
  const how=$("dHow");if(how){how.textContent=g.kind==="rom"?`Plays in ${s.emulatorName}${s.bootOnLaunch&&!s.useIpl&&((S.themes[s.id]||{}).boot||s.insertAnim===false)?" after the boot "+((S.themes[s.id]||{}).boot?"video":"intro"):""}. Close the emulator to come back here.`:"";how.hidden=g.kind!=="rom"}
  BS.ach.raDetails(g);
  $("dPlay").textContent=g.kind==="rom"||g.kind==="steam"?"Play":"Open";
  $("dInspect").hidden=g.kind!=="rom";$("dManual").hidden=g.kind!=="rom";$("dManual").querySelector("span").textContent=BS.reader.hasManual(g)?"Read manual":"Read booklet";
  $("dEmu").hidden=!(g.kind==="rom"&&s.hasEmulator);$("dEmu").textContent=`Open ${s.emulatorName||"emulator"}`;
  {const pc=g.kind==="steam"&&!!api.pcCoverOptions,b=$("dBoxArt"),p=$("dBoxArtPc");if(b)b.hidden=!(g.kind==="rom"&&api.artStudio&&g.file);if(p)p.hidden=!pc;} {const b=$("dRename");if(b)b.hidden=!(api.renameGame&&((g.kind==="rom"&&g.file)||g.kind==="steam"));}
  {const b=$("dCols");if(b)b.hidden=!isGame(g)||g.kind==="app";}
  {const b=$("dUninstall");if(b)b.hidden=!(g.kind==="rom"&&g.file)&&!(g.kind==="steam"&&g.id);}
  {const b=$("dPort");if(b){b.hidden=!(g.kind==="steam"&&g.id);b.textContent=g.port?"Port ✓":"This is a port"}}
  {const b=$("dAddTo");if(b)b.hidden=!BS.qm.addCan(g);if(b&&!b.hidden){const c=$("dCols");if(c)c.hidden=true}}
  {const b=$("dChooseManual");if(b){b.hidden=!(g.kind==="rom"&&api.manualStudio&&g.file);b.textContent=BS.reader.hasManual(g)?"Choose manual…":"Find a manual…";b.title=!BS.reader.hasManual(g)&&g.manualMiss?`Blackstone looked online on ${new Date(g.manualMiss).toLocaleDateString()} and found no manual for this game. Search or add one here.`:""}}
  {const b=$("dGameEmu");if(b){const own=g.kind==="rom"?BS.applyUi.gameEmu(g):"";b.hidden=!(g.kind==="rom"&&api.gameEmulator);b.textContent=own?(BS.applyUi.emuLabel(own).length>16?BS.applyUi.emuLabel(own).slice(0,15)+"…":BS.applyUi.emuLabel(own)):"Emulator";b.title=own?`Runs in ${own} (just this game). Press to change.`:`Runs in the shelf's ${s.emulatorName||"emulator"}. Press to pick a different build for just this game.`;b.classList.toggle("own",!!own)}}
  BS.details2.dvFill(g);
  BS.padui.renderHints();
  BS.preview.pvSchedule();
}
S.SHOTS_ASKED=new Set();;
function dShotsMore(g,s,shots){if(!S.SHOTS_ASKED||ANDROID||!g||g.kind!=="rom"||!api.moreShots||!s||!g.file||shots.length>=6)return;const k=s.id+"|"+g.file;if(S.SHOTS_ASKED.has(k))return;S.SHOTS_ASKED.add(k);
  api.moreShots({systemId:s.id,file:g.file,title:g.title,shots}).then(r=>{const list=Array.isArray(r)?r.filter(u=>typeof u==="string"&&u):[];const now=(g.info&&g.info.shots)||[];if(list.length<=now.length)return;
    if(g.info)g.info.shots=list;else g.info={shots:list};const land=()=>{if(window.BS_BUSY&&BS_BUSY())return void setTimeout(land,300);if((S.mode==="details"||S.mode==="shot")&&curGame()===g)dShotsAdd(g)};land()}).catch(()=>{S.SHOTS_ASKED.delete(k)})}
function igdbOn(){const k=S.cfgInfo&&S.cfgInfo.config&&S.cfgInfo.config.keys;return !!(k&&String(k.igdbId||"").trim()&&String(k.igdbSecret||"").trim())}
S.INFO_ASKED=new Set();;
function dInfoMore(g,s){if(!S.INFO_ASKED||ANDROID||!g||g.kind!=="rom"||!api.moreInfo||!s||!g.file||!igdbOn())return;const i0=g.info||{},no=v=>v==null||v==="";
  if(!no(i0.overview)&&!no(i0.genres)&&!no(i0.dev)&&!(no(i0.release)&&no(i0.year)))return;const k=s.id+"|"+g.file;if(S.INFO_ASKED.has(k))return;S.INFO_ASKED.add(k);
  api.moreInfo({systemId:s.id,file:g.file,title:g.title}).then(x=>{if(!x||typeof x!=="object")return;const i=g.info||{},add={};
    for(const f of ["overview","genres","dev","pub","rating","series"])if(!no(x[f])&&no(i[f]))add[f]=x[f];
    if(x.release&&no(i.release)&&(no(i.year)||String(i.year).slice(0,4)===String(x.year)))add.release=x.release;if(x.year&&no(i.year)&&no(i.release))add.year=x.year;
    if(!Object.keys(add).length)return;g.info=Object.assign({},i,add);
    const land=()=>{if(window.BS_BUSY&&BS_BUSY())return void setTimeout(land,300);if(S.mode==="details"&&curGame()===g)fillDetails()};land()}).catch(()=>{S.INFO_ASKED.delete(k)})}
function dShotsAdd(g){const sh=(g.info&&g.info.shots)||[],ds=$("dShots"),n0=ds.children.length;if(sh.length<=n0)return;
  for(let k=n0;k<sh.length;k++){const d=document.createElement("button");d.type="button";d.className="d-shot"+(k===0?" on":"");const im=document.createElement("img");im.loading="lazy";im.decoding="async";im.alt="";im.src=sh[k];d.append(im);d.addEventListener("click",()=>{if(S.mode==="details")BS.overlays.openShotView(k);else BS.overlays.showShot(k)});ds.append(d)}
  ds.hidden=false;$("dCover").closest(".d-hero").classList.add("shot");if(!n0)BS.artcache.heroBgSoon(sh[0],g);$("dNoMedia").hidden=true;$("dTabMedia").classList.add("has");{const h=$("dvShotsH");if(h)h.hidden=false}{const q=$("dvIgdb");if(q&&sh.length>=6)q.hidden=true}}
function openDetails(){if(S.mode!=="browse"||!curGame()||emptyShelf())return;BS.pickers.uiCrumb("Details: "+curGame().title);

  {const g=curGame(),k=String(g.id!=null?g.id:g.title);if(S.PV&&S.PV.bkey===k&&app.classList.contains("pv-on")){const v=$("pvBack");clearTimeout(S.PV.bt);S.PV.bkey="";S.PV.key=k;S.PV.r={type:"file",url:v.currentSrc||v.src};app.classList.add("pv-det")}}
  S.PV.openAt=performance.now();
  S.mode="details";fillDetails();BS.artcache.dvPose();BS.artcache.applyRotation()

  if(!ANDROID&&S.PV.key&&S.PV.r&&BS.preview.dTabNow()===BS.preview.MEDIA_TAB){const t0=$("pvBack").currentTime||0,dv=$("dVideo"),k0=S.PV.key;BS.preview.pvBoxStart(k0);const u0=dv.getAttribute("src");
    if(t0>0&&u0)dv.addEventListener("loadedmetadata",()=>{try{if(S.PV.key===k0&&dv.getAttribute("src")===u0&&t0<dv.duration-.5)dv.currentTime=t0}catch{}},{once:true})} $("details").scrollTop=0;app.classList.add("details-open");$("details").setAttribute("aria-hidden","false");play_("panel");BS.overlays.padSet($("details"),$("dPlay"));BS.padui.renderHints()}
BS.details={dInfoMore,dShotsAdd,dShotsMore,fillDetails,igdbOn,openDetails};
})();
