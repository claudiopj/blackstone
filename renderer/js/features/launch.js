(function(){
"use strict";
const BS=window.BS,S=BS.S;
const {$,ANDROID,STYLE,api,app,argsPreview,cur,curGame,play_,quote,safe,shelfFor}=BS.core;
function openEmulator(){const s=shelfFor(curGame());if(!s||s.kind!=="console"||!s.hasEmulator)return;BS.notes.closeDetails(true);launchNow({kind:"emulator",title:`${s.emulatorName} settings`,_sh:s})}
S.launchCtx=null;;
S.launchFact={t:0,d:0,list:[],i:0,shown:false};;
function launchFactStop(){clearInterval(S.launchFact.t);clearTimeout(S.launchFact.d);S.launchFact={t:0,d:0,list:[],i:0,shown:false};const f=$("lNote");if(f){f.textContent="";f.classList.remove("on");f.classList.remove("l-fact")}}
function launchFactArrows(el){
  const n=S.launchFact.list.length;
  if(!el||n<2)return;
  const cur=((S.launchFact.i-1)%n+n)%n;
  const bL=document.createElement("button");bL.type="button";bL.className="lf-nav";bL.textContent="‹";bL.setAttribute("aria-label","Previous fact");
  const bR=document.createElement("button");bR.type="button";bR.className="lf-nav";bR.textContent="›";bR.setAttribute("aria-label","Next fact");
  bL.addEventListener("click",e=>{e.stopPropagation();launchFactStep(-1)});
  bR.addEventListener("click",e=>{e.stopPropagation();launchFactStep(1)});
  el.prepend(bL);el.append(document.createTextNode(" "),bR);
  const cnt=document.createElement("span");cnt.className="lf-count";cnt.textContent=` ${(cur+1)}/${n} `;bR.before(cnt);
}
function launchFactsOf(g,s){
  if(!g||(g.kind!=="rom"&&g.kind!=="steam"))return[];
  const i=g.info||{},out=[],seen=new Set(),add=(k,t)=>{t=String(t||"").replace(/\s+/g," ").trim();if(!t||t.length<8||seen.has(k+"|"+t))return;seen.add(k+"|"+t);out.push([k,t])},ov=String(i.overview||"").replace(/<[^>]+>/g,"").replace(/&amp;/g,"&").replace(/&quot;/g,'"').replace(/&#39;/g,"'").trim();
  const rel=i.release?BS.nav.fmtRelease(i.release,i.year):(i.year?String(i.year):"");
  if(i.dev&&i.pub&&String(i.dev)!==String(i.pub))add("Publisher",`${i.pub} · developed by ${i.dev}`);
  else if(i.dev)add("Developer",`Developed by ${i.dev}`);
  else if(i.pub)add("Publisher",`Published by ${i.pub}`);
  if(rel){const yy=(String(rel).match(/\d{4}/)||[rel])[0];add("Released",`Released in ${yy}`)}
  if(i.series)add("Series",`Part of the ${i.series} series`);
  const gs=String(i.genres||"").split(/[;,]/).map(x=>x.trim()).filter(Boolean)[0];if(gs)add("Genre",`${gs} — ${g.title}`);
  if(i.esrb)add("Rating",`Rated ${String(i.esrb).replace(/ - .*$/,"")}`);
  if(i.players)add("Players",`${i.players} player${String(i.players).match(/2|\+|-/)||String(i.coop)==="true"?"s — co-op available":""}`);
  if(i.metacritic)add("Metacritic",`Metacritic ${i.metacritic} / 100`);
  if(ov){const ss=ov.match(/[^.!?]+[.!?]+/g)||[ov];for(const x of ss){const t=x.trim();if(t.length>=30&&t.length<=220)add("About",t);if(out.length>=8)break}}
  if(out.length<2&&ov&&!out.some(x=>x[0]==="About"))add("About",ov.length>220?ov.slice(0,217).replace(/\s+\S*$/,"")+"…":ov);
  return out.slice(0,8);
}
function launchFactRun(g,s){
  launchFactStop();
  const list=launchFactsOf(g,s);if(!list.length||S.mode!=="launch")return;
  const el=$("lNote");if(!el)return;
  S.launchFact.list=list;
  launchFactTouch();
}
function launchFactShow(step){
  if(S.mode!=="launch"||!S.launchFact.list.length)return;
  const el=$("lNote");if(!el)return;
  const n=S.launchFact.list.length;
  S.launchFact.i=((S.launchFact.i+(step||0))%n+n)%n;
  const cur=S.launchFact.list[S.launchFact.i%n];S.launchFact.i++;
  el.textContent="";const k=document.createElement("span");k.className="lf-k";k.textContent=cur[0]+" · ";el.append(k,document.createTextNode(cur[1]));el.classList.add("on");el.classList.add("l-fact");S.launchFact.shown=true;launchFactArrows(el);
  clearInterval(S.launchFact.t);S.launchFact.t=setInterval(()=>launchFactShow(1),5000);
}
function launchFactStep(d){
  if(S.mode!=="launch"||!S.launchFact.list.length)return false;
  clearTimeout(S.launchFact.d);
  if(S.launchFact.shown)launchFactShow(d);
  else{S.launchFact.i=-1;launchFactShow(d)}
  return true;
}
function launchFactTouch(){
  if(S.mode!=="launch"||!S.launchFact.list.length)return;
  clearTimeout(S.launchFact.d);clearInterval(S.launchFact.t);S.launchFact.t=0;
  if(S.launchFact.shown){const f=$("lNote");if(f){f.classList.remove("on");f.classList.remove("l-fact")}}
  S.launchFact.d=setTimeout(()=>{if(S.mode==="launch"&&S.launchFact.list.length)launchFactShow(S.launchFact.shown?0:1)},4000);
}
S.launchBg={t:0,key:"",list:[],i:0};;
function launchBgStop(){clearInterval(S.launchBg.t);S.launchBg={t:0,key:"",list:[],i:0};const a=$("lBg"),b=$("lBg2");if(a){a.classList.remove("lbg-on");a.removeAttribute("src")}if(b){b.classList.remove("lbg-on");b.hidden=true;b.removeAttribute("src")}}
function launchBgRun(key,list){
  const a=$("lBg"),b=$("lBg2");if(!a||!b)return;
  clearInterval(S.launchBg.t);
  if(!list||!list.length||S.mode!=="launch"){launchBgStop();return}
  if(S.launchBg.key===key&&S.launchBg.list.length===list.length&&S.launchBg.list.every((u,k)=>u===list[k]))return;
  S.launchBg={t:1,key,list:list.slice(),i:0};
  const imgs=[a,b];let n=0;
  const show=()=>{
    if(!S.launchBg.t||S.launchBg.key!==key||S.mode!=="launch")return;
    const u=list[n%list.length];n++;S.launchBg.i=n;
    const el=imgs[n%2],old=imgs[(n+1)%2];
    el.hidden=false;
    if(el.getAttribute("src")!==u)el.src=u;
    el.classList.add("lbg-on");old.classList.remove("lbg-on");
    if(old===a&&list.length>1){old.hidden=true;old.removeAttribute("src")}
  };
  show();if(list.length>1)S.launchBg.t=setInterval(show,7000);
}
function showLaunch(label,title,cmd){
  const el0=$("launch"),ctx0=S.launchCtx||{},g0=ctx0.g;
  $("lTitle").textContent=title;$("lCmd").textContent=cmd||"";
  {const w=$("lGlogoWrap"),im=$("lGlogo"),tg=$("lTitle"),u=!ANDROID&&g0&&((g0.art&&g0.art.logo)||(g0.info&&g0.info.logo))||"";w.hidden=true;im.onerror=null;im.onload=null;im.removeAttribute("src");tg.hidden=!u;if(u){const done=show=>{if(show){w.hidden=false;tg.hidden=true}else{w.hidden=true;im.removeAttribute("src");tg.hidden=false}};const put=x=>{if(im.getAttribute("src")!==x)im.src=x;else if(im.complete&&im.naturalWidth>8){w.hidden=false;tg.hidden=true;BS.nav.logoGlow(im,w)}};im.alt=title;im.onload=()=>{if(im.naturalWidth>8){w.hidden=false;tg.hidden=true;BS.nav.logoGlow(im,w)}else done(false)};im.onerror=()=>done(false);if(typeof BS.tabs.cleanLogo==="function")BS.tabs.cleanLogo(u).then(r=>{if(r&&r.url){im.classList.toggle("dark-logo",!!r.dark);put(r.url)}else put(u)}).catch(()=>put(u));else put(u)}}
  const el=$("launch"),ctx=S.launchCtx||{},g=ctx.g,s=ctx.s,st=(s&&STYLE[s.id])||STYLE.media,[t0,t1]=st.tint||["#2a2f6e","#0b0d1f"];
  el.classList.remove("ready","err","no-card");el.style.setProperty("--l-t0",t0);el.style.setProperty("--l-t1",t1);el.style.setProperty("--l-glow",st.glow||"#9d8cff");el.style.setProperty("--l-case",st.caseColor||"#16161b");
  const front=g?(g.kind==="rom"||g.kind==="steam"?BS.art.frontUrl(g):(g.art&&(g.art.front||g.art.icon))):null;
  el.classList.toggle("no-card",!front);$("lCover").src=front?BS.art.thumb(front,1024):"";
  launchBgStop();
  {const seen=new Set(),list=[];
   const add=u=>{const x=u?BS.art.thumb(u,1280):"";if(x&&!seen.has(x)){seen.add(x);list.push(x)}};
   add(g&&g.info&&g.info.bg);
   if(g&&g.info&&g.info.shots)for(const u of g.info.shots)add(u);
   add(g&&g.art&&g.art.hero);
   add(front);
   if(list.length)launchBgRun(String(g.id||g.title||"launch"),list);
   else BS.artcache.tinyBlur(g&&((g.art&&(g.art.hero||g.art.front))||front),d=>{if(d&&S.mode==="launch")$("lBg").src=d});
  }
  const typeEl=$("lType");if(typeEl){const parts=[];if(g&&g.kind==="steam"){parts.push(BS.shuffle.PC_SRC[g.source]||"Steam");if(g.port)parts.push("Port")}else if(g&&g.kind==="rom"&&s)parts.push(s.name);else if(s)parts.push(s.name||"");const y=g&&BS.library.yearOf(g);if(y)parts.push(String(y));typeEl.textContent=parts.filter(Boolean).join(" · ");typeEl.hidden=!parts.length}
  const bar=el.querySelector(".l-bar i");bar.style.animation="none";void bar.offsetWidth;bar.style.animation="";
  el.style.background="";app.classList.remove("returning");S.returnPrep=false;
  S.launchStatusSeen="";
  const n=$("lNote");n.textContent="";n.classList.remove("on");const lh=$("lHint");if(lh){lh.textContent="";lh.classList.remove("on")}launchFactStop();app.classList.add("launching");if(performance.now()-S.lastGoAt>6000){S.lastGoAt=performance.now();BS.audio.sfx.go()}
  launchFactRun(g,s);
  launchStatus(label||"");
}
S.lastGoAt=-1e9;
S.soundOffT=0;;
function soundOff(){clearTimeout(S.soundOffT);if(S.mode!=="launch"||!window.Sound)return;if(Sound.fadeOut)Sound.fadeOut(900);else if(Sound.suspend)Sound.suspend()}
function note(parts,err){const n=$("lNote");n.textContent="";(Array.isArray(parts)?parts:[parts]).forEach(p=>{if(p&&p.b!=null){const b=document.createElement("b");b.textContent=p.b;n.append(b)}else if(p&&p.br)n.append(document.createElement("br"));else n.append(String(p))});n.classList.toggle("l-err",!!err);n.classList.add("on");if(err)$("launch").classList.add("err");if(S.mode==="launch"&&!err)launchFactTouch()}
api.onRunReady&&api.onRunReady(()=>{if(S.mode==="launch"){$("launch").classList.add("ready");launchBgStop();launchFactStop();BS.insert.hideInsert()}});
function insProgress(sec){const el0=$("insert");if(el0.classList.contains("slide")||!el0.classList.contains("on"))return; const el=$("insert");let b=el.querySelector(".ins-bar");if(!b){b=document.createElement("div");b.className="l-bar ins-bar";b.innerHTML="<i></i>";el.querySelector(".ins-text").appendChild(b)}const i=b.querySelector("i");i.style.animation="none";void i.offsetWidth;i.style.animation=`load ${Math.max(2,+sec||6)}s cubic-bezier(.3,0,.2,1) forwards`;b.classList.add("on")}
async function launchNow(g,underInsert){S.padAtSteam=false; if(S.PV){BS.preview.pvStop();BS.preview.pvBackStop()} try{api.log&&api.log(`launch: ${g&&g.title} (last input: ${typeof S.inputMode!=="undefined"?S.inputMode:"?"}, screen: ${S.mode}${BS.gamepad.smoothTest.on?", during the smoothness test":""})`)}catch{}
  if(BS.gamepad.smoothTest.on)return;

  if(BS.pickers.needsBuild(g,g._sh||shelfFor(g))&&!underInsert){const exe=await BS.pickers.pickBuild(g);if(exe==null)return;S.nextBuild={id:g.id,exe}}
  const emu=S.nextBuild&&S.nextBuild.id===g.id?S.nextBuild.exe:"";S.nextBuild=null;
  const s=g._sh||shelfFor(g);S.launchCtx={g,s};S.mode="launch";S.runningKind=g.kind;BS.audio.ambient(false);BS.audio.rumble(.6,.3,140);clearTimeout(S.soundOffT);S.soundOffT=setTimeout(soundOff,underInsert?Math.max(2500,S.slideEndAt-performance.now()):2500);
  try{



    if(g.kind==="steam"&&BS.shuffle.PC_EXT[g.source]){const L=BS.shuffle.PC_EXT[g.source];showLaunch("Starting through "+L,g.title,L);await BS.pickers.wait(650);if(S.mode!=="launch"||!S.launchCtx||S.launchCtx.g!==g)return;const r=await api.launchPc(g.id);if(api.historyTouch)api.historyTouch(g.id).catch(()=>{});if(r&&r.watching){watchStarted(g,r,"the "+L);return}
      clearTimeout(S.launchTimer);S.launchTimer=setTimeout(()=>note(["Running through the "+L+". Press ",{b:BS.padui.btnWord("back")}," or ",{b:"Esc"}," to return to the shelf."]),1800);return}
    if(g.kind==="steam"&&g.source&&g.source!=="steam"){S.runningKind="app";showLaunch(g.source==="quiver"?"Starting from Quiver":g.source==="gog"?"Starting from GOG":"Starting",g.title,g.title);await BS.pickers.wait(650);if(S.mode!=="launch"||!S.launchCtx||S.launchCtx.g!==g)return;const r=await api.launchPc(g.id);BS.art.sendHomeMeta(g);if(api.historyTouch)api.historyTouch(g.id).catch(()=>{});
      if(r&&r.cover){const bar=$("launch").querySelector(".l-bar i");bar.style.animation="none";void bar.offsetWidth;bar.style.animation=`load ${Math.min(r.cover,8)}s cubic-bezier(.5,0,.2,1) forwards`}}
    else if(g.kind==="steam"){showLaunch("Starting through Steam",g.title,`steam://rungameid/${g.appid}`);await BS.pickers.wait(650);if(S.mode!=="launch"||!S.launchCtx||S.launchCtx.g!==g)return; S.padAtSteam=S.inputMode==="pad"||!!window.__padAtSteamTest;const r=await api.launchSteam(g.appid);if(api.historyTouch)api.historyTouch(g.id).catch(()=>{});if(r&&r.watching){watchStarted(g,r,"Steam");return}
      clearTimeout(S.launchTimer);S.launchTimer=setTimeout(()=>note(["Running through Steam. Press ",{b:BS.padui.btnWord("back")}," or ",{b:"Esc"}," to return to the shelf."]),1800);return}
    else if(g.kind==="app"){showLaunch("Opening app",g.title,quote(g.path));await BS.pickers.wait(650);const r=await api.launchApp(g.appId,g.link);BS.art.sendHomeMeta(g);if(r&&r.cover){const bar=$("launch").querySelector(".l-bar i");bar.style.animation="none";void bar.offsetWidth;bar.style.animation=`load ${Math.min(r.cover,8)}s cubic-bezier(.5,0,.2,1) forwards`}}
    else if(g.kind==="emulator"){showLaunch(`Opening ${s.emulatorName}`,"Emulator settings",quote(s.emulator));await BS.pickers.wait(650);await api.launchEmulator(s.id)}
    else{showLaunch(`Starting ${s.emulatorName}`,g.title,`${quote(emu||s.emulator)} ${argsPreview(s.gameArgs,g.file)}`);await BS.pickers.wait(ANDROID?(underInsert?Math.max(260,S.insertSeatAt-performance.now()):260):underInsert?Math.max(650,S.insertSeatAt-performance.now()):650); S.launchCloud=!!(g.romm&&g.romm.cloud);let r;try{r=await (emu?api.launchGame(s.id,g.file,emu):api.launchGame(s.id,g.file))}finally{S.launchCloud=false}BS.art.sendHomeMeta(g); if(underInsert){clearTimeout(S.insertT);insProgress(r&&r.cover)} if(r&&r.cover){const bar=$("launch").querySelector(".l-bar i");bar.style.animation="none";void bar.offsetWidth;bar.style.animation=`load ${r.cover}s linear forwards`}}
    if(S.runningKind==="error")return;

    clearTimeout(S.launchTimer);S.launchTimer=setTimeout(()=>note(window.bsPlatform&&bsPlatform.os==="linux"?`Playing · to come back here, hold ${BS.padui.padWord("view")} + ${BS.padui.padWord("menu")} for a moment`:S.cfgInfo&&S.cfgInfo.config.ui.homeMenu===false?"Playing · close the game to come back here":`Playing · press ${BS.padui.padWord("guide")} for the Home menu`),1800);
  }catch(err){clearTimeout(S.insertT);clearTimeout(S.launchTimer);BS.insert.hideInsert();note([String(err&&err.message||err)," ",{br:1},"Press ",{b:BS.padui.btnWord("back")}," or ",{b:"Esc"}," to go back."],true);S.runningKind="error"}
}
S.watchVia="";;
function watchStarted(g,r,via){S.runningKind="watch";S.watchVia=via;BS.art.sendHomeMeta(g);
  launchStatus("waiting");
  if(r.cover){const bar=$("launch").querySelector(".l-bar i");bar.style.animation="none";void bar.offsetWidth;bar.style.animation=`load ${Math.min(r.cover,8)}s cubic-bezier(.5,0,.2,1) forwards`}
  clearTimeout(S.launchTimer);S.launchTimer=setTimeout(()=>{if(S.mode==="launch"&&S.runningKind==="watch")note(["Starting through "+via+". Press ",{b:BS.padui.btnWord("back")}," or ",{b:"Esc"}," to go back to the shelf."])},4000)}
S.watchAskAt=0;;
function watchBack(){const t=performance.now();if(t-S.watchAskAt>4000){S.watchAskAt=t;BS.overlays.toast("Still starting. Press again to stop waiting for it");return}S.watchAskAt=0;
  if(!api.watchCancel){endLaunch();BS.audio.sfx.back();return}
  Promise.resolve(api.watchCancel()).then(r=>{if(r&&r.cancelled)BS.audio.sfx.back();else BS.overlays.toast("Close the game or app to come back")}).catch(()=>{})}
api.onWatchGaveUp&&api.onWatchGaveUp(()=>{if(S.mode!=="launch"||S.runningKind!=="watch")return;S.runningKind="steam";clearTimeout(S.launchTimer);document.body.classList.remove("aside");$("launch").classList.remove("ready");
  note(["Running through "+S.watchVia+". Press ",{b:BS.padui.btnWord("back")}," or ",{b:"Esc"}," to return to the shelf."])});
if(api.onLaunchStatus)api.onLaunchStatus(t=>{if(S.mode!=="launch")return;const b=$("bsEmu");if(b)b.textContent=t;launchStatus(t)});
if(api.onRunProgress)api.onRunProgress(p=>{if(S.mode!=="launch"||!p)return;const k=p.phase||p.kind||p.text||"";launchStatus(k)});
function launchStatusKey(t){const s=String(t||"").toLowerCase();if(/window|fullscreen|ready|cover down/.test(s))return "window";if(/process|started|running|handover/.test(s))return "process";if(/waiting|prepar|starting|opening|launch/.test(s))return "waiting";return ""}
S.launchStatusSeen="";;
function launchStatus(t){
  const k=launchStatusKey(t);if(!k)return;
  const hint=S.watchVia?`Press ${BS.padui.btnWord("back")} or Esc to stop waiting`:`Press ${BS.padui.btnWord("back")} or Esc to go back to the shelf`;
  if(k==="waiting"){if(S.launchStatusSeen==="waiting")return;S.launchStatusSeen="waiting";note(S.watchVia?`Starting through ${S.watchVia}…`:(t||"Starting…"));setHint(hint)}
  else if(k==="process"){if(S.launchStatusSeen==="process"||S.launchStatusSeen==="window")return;S.launchStatusSeen="process";note("Game process started — waiting for its window…");setHint(hint)}
  else if(k==="window"){if(S.launchStatusSeen==="window")return;S.launchStatusSeen="window";note("Game window is up…");setHint("")}
}
function setHint(t){const h=$("lHint");if(!h)return;h.textContent=t||"";h.classList.toggle("on",!!t)}
function endLaunch(){BS.gamepad.pollResume();clearTimeout(S.launchTimer);clearTimeout(S.insertT);BS.insert.hideInsert();launchBgStop();launchFactStop();app.classList.remove("launching");S.mode="browse";S.runningKind=null;S.launchStatusSeen="";BS.audio.ambient(true);BS.overlays.loadHistory();musLaunchBack()}
S.musLaunch=null;;
function musLaunchFrom(){const c=window.Museum&&Museum.current&&Museum.current();S.musLaunch={row:c&&c.row&&c.row.id||(cur()&&cur().id)||null,at:performance.now()}}
function musLaunchBack(){const m=S.musLaunch;S.musLaunch=null;if(!m||S.mode!=="browse")return;setTimeout(()=>{if(S.mode==="browse"&&!BS.nav.sysBusy())BS.museumUi.openMuseum(m.row||undefined)},0)}
S.pendingLib=null;
S.pendingRefresh=false;
S.libLater=null;
S.reshelfWanted=false;;
setInterval(()=>{if((S.pendingRefresh||S.pendingLib||S.libLater)&&S.mode==="browse"&&performance.now()-S.returnAt>2500&&!BS.nav.sysBusy()&&!(window.BS_BUSY&&BS_BUSY())&&performance.now()-S.lastInputAt>800){const lib=S.pendingLib,L=S.libLater,again=S.pendingRefresh,need=again||!!lib;S.pendingLib=null;S.pendingRefresh=false;S.libLater=null;const r=need?BS.reveal.refresh(true,again?undefined:lib||undefined):null; if(L){L.msgs.forEach(m=>BS.overlays.toast(m));if(L.rk)BS.overlays.toastDone(L.rk);Promise.resolve(r).then(()=>BS.customize.libAfter(L.n0,L.watch))}}},700);
S.returnPrep=false;
S.returnAt=-1e9;
S.returnUndo=0;;
function prepReturn(){
  if(S.mode!=="launch"||S.runningKind==="error"||S.returnPrep)return;
  S.returnPrep=true;const el=$("launch");el.style.background="#000";el.classList.add("ready");
  app.classList.add("returning");app.classList.remove("launching");clearTimeout(S.insertT);BS.insert.hideInsert();
  clearTimeout(S.returnUndo);S.returnUndo=setTimeout(()=>{if(S.mode==="launch"&&S.returnPrep){S.returnPrep=false;app.classList.add("launching");app.classList.remove("returning")}},13000);
}
function shelfImagesReady(ms){
  const vw=innerWidth,vh=innerHeight,imgs=[...document.querySelectorAll("#scene img")].filter(i=>{if(!i.src)return false;const r=i.getBoundingClientRect();return r.width>0&&r.right>-vw*.25&&r.left<vw*1.25&&r.bottom>0&&r.top<vh}).slice(0,40);
  return Promise.race([Promise.all(imgs.map(i=>i.decode().catch(()=>{}))),BS.pickers.wait(ms)]);
}
const frames=n=>new Promise(r=>{const f=()=>--n<=0?r():requestAnimationFrame(f);requestAnimationFrame(f)});
api.onRunQuitting&&api.onRunQuitting(()=>{document.body.classList.remove("aside");BS.gamepad.pollResume();prepReturn()});
api.onRunAside&&api.onRunAside(on=>{document.body.classList.toggle("aside",on);if(!on)BS.gamepad.pollResume()});
S.returnWatch=0;;
function clearReturnCover(why){const was=["launching","returning"].filter(c=>app.classList.contains(c));document.body.classList.remove("aside");app.classList.remove("returning","launching");S.returnPrep=false;$("launch").style.background="";if(was.length&&api.log)api.log(`return: cleared the black cover (${why}; was ${was.join("+")}, mode ${S.mode}, page ${document.visibilityState})`)}
S.padAtSteam=false;;
function steamPadCheck(){if(ANDROID||!S.padAtSteam)return;S.padAtSteam=false;setTimeout(()=>{const L=safe(()=>navigator.getGamepads())||[];if([...L].some(p=>p&&p.connected))return;
  BS.notes.noteShow({kick:"Controller",title:"Steam is still holding your controller",sub:"Steam took over your controller for its game and keeps it while Steam is open, so Blackstone can't read it. Closing Steam gives it back. For good: in Steam, Settings → Controller, turn off Steam Input for Switch and PlayStation controllers.",
    primary:["Close Steam",()=>{if(api.steamExit)api.steamExit().then(()=>BS.overlays.toast("Closing Steam: your controller comes back in a moment")).catch(()=>BS.overlays.toast("Couldn't close Steam: close it from the taskbar"))}],secondary:["Not now",null]})},6000)}
api.onExited(async info=>{BS.pickers.uiCrumb("Back from the game");if(info&&info.watched)steamPadCheck();if(window.Sound&&Sound.nextSong)Sound.nextSong("game");
  clearTimeout(S.returnWatch);S.returnWatch=setTimeout(()=>{if(S.mode!=="launch"&&(app.classList.contains("returning")||app.classList.contains("launching")||document.body.classList.contains("aside")))clearReturnCover("watchdog, 3 s after the game ended")},3000);
  if(S.mode!=="launch"){if(!(info&&info.code===-1))clearReturnCover("game ended outside launch mode");return}
  if(info&&info.code===-1){clearTimeout(S.insertT);clearTimeout(S.launchTimer);BS.insert.hideInsert();note([`Couldn't start: ${info.error||"unknown error"}. `,{br:1},"Press ",{b:BS.padui.btnWord("back")}," or ",{b:"Esc"}," to go back."],true);S.runningKind="error";return}

  if(info&&info.quick){const e=info.emulatorName||"The emulator";clearTimeout(S.insertT);clearTimeout(S.launchTimer);BS.insert.hideInsert();

    if(info.flatpakFix){note([`${e} closed right away${info.code?` (code ${info.code})`:""}. `,{br:1},`${e} is a Flatpak, and Flatpak apps can't open games on an SD card or USB drive until they're allowed. In a terminal (Desktop Mode), run once: `,{br:1},{b:info.flatpakFix},{br:1},"Press ",{b:BS.padui.btnWord("back")}," or ",{b:"Esc"}," to go back."],true);S.runningKind="error";return}
    note([`${e} closed right away${info.code?` (code ${info.code})`:""}. `,{br:1},`Open ${e} on its own to check its setup: a missing BIOS, keys or firmware is the usual cause. `,{br:1},"Press ",{b:BS.padui.btnWord("back")}," or ",{b:"Esc"}," to go back."],true);S.runningKind="error";return}
  document.body.classList.remove("aside");clearTimeout(S.returnUndo);prepReturn();endLaunch();S.returnAt=performance.now();

  await shelfImagesReady(700);await Promise.race([frames(3),BS.pickers.wait(300)]);await BS.pickers.wait(120);
  if(S.mode==="launch"){S.returnPrep=false;return}
  app.classList.remove("returning");S.returnPrep=false;BS.audio.sfx.back();
  setTimeout(()=>{if(!app.classList.contains("launching"))$("launch").style.background=""},700);
});
function back(){
  if(S.gameConfirm){S.gameConfirm.no();return}
  if(S.uninstallCard){S.uninstallCard.no();return}
  if(performance.now()<(S.confirmClosedAt||0)+500)return;
  if(S.mode==="sort"){BS.home.closeSort();return}
  if(S.mode==="build"){BS.pickers.bpDone("");return}
  if(S.mode==="cover"){BS.pickers.cpDone();BS.audio.sfx.back();return}
  if(S.mode==="achv"){BS.ach.closeAchievements();return}
  if(S.mode==="boot"){endBoot(true);return}
  if(S.mode==="customize"){if(!BS.customize.czClosePick())BS.qm.closeCustomize();return}
  if(S.mode==="launch"&&S.runningKind==="watch"){watchBack();return}
  if(S.mode==="launch"){if(S.launchCloud&&api.rommCancel){api.rommCancel().catch(()=>{});BS.overlays.toast("Stopping the download…");return}
    if(S.runningKind==="steam"||S.runningKind==="error"){endLaunch();BS.audio.sfx.back()}else BS.overlays.toast("Close the game or app to come back");return}
  if(S.mode==="details"){if(!$("dMenu").hidden){BS.preview.dMenuClose();return}BS.notes.closeDetails();return}
  if(S.flipped)BS.nav.flip();else if((S.mode==="browse"||S.mode==="details")&&(Math.abs(S.spin)>1||Math.abs(S.spinT)>1)){S.spinT=0;BS.artcache.spinEase();BS.audio.sfx.flip()}
}
function primary(){if(S.mode==="boot"){endBoot();return}
  if(S.mode==="browse"){BS.details.openDetails();return}
  if(S.mode==="details"){const p=$("dPlay");if(p&&document.activeElement!==p)p.focus()}}
S.bootDone=null;
S.bootT=undefined;
S.bootRun=0;;
function chime(){play_("boot")}
function bootHold(){if(!ANDROID)return 0;const v=S.cfgInfo&&S.cfgInfo.config&&S.cfgInfo.config.ui&&S.cfgInfo.config.ui.bootLen;return v==="short"?0:v==="long"?2900:1500}
function runBoot(s,done){
  S.mode="boot";S.bootDone=done;clearTimeout(S.bootT);BS.gamepad.pollResume();const run=++S.bootRun,live=()=>run===S.bootRun&&S.mode==="boot";const b=$("boot"),v=$("bootVideo"),t=S.themes[s.id]||{},style=STYLE[s.id]||STYLE.media;
  b.style.setProperty("--boot-a",style.tint[0]);b.style.setProperty("--boot-c",style.glow);
  BS.tabs.renderWordmark($("bootWord"),s.id,s.name,"");$("bootWord").hidden=!!t.logo;$("bootLogo").hidden=!t.logo;if(t.logo)BS.tabs.cleanLogo(t.logo).then(r=>{$("bootLogo").src=r.url;$("bootLogo").classList.toggle("dark-logo",!!r.dark)});
  b.classList.remove("intro");b.classList.add("on");b.setAttribute("aria-hidden","false");
  const intro=()=>{if(!live())return;v.hidden=true;$("bootIntro").hidden=false;void b.offsetWidth;b.classList.add("intro");chime();clearTimeout(S.bootT);S.bootT=setTimeout(()=>endBoot(),3100+bootHold())};
  if(t.boot){$("bootIntro").hidden=true;v.hidden=false;v.src=t.boot;v.muted=!S.soundOn;BS.applyUi.applySinkTo(v);v.onended=()=>{if(live())endBoot()};v.onerror=intro;
    const stale=()=>{if(!live())try{v.pause()}catch(e){}};
    const p=v.play();if(p&&p.then)p.then(stale,()=>{if(!live())return;v.muted=true;const q=v.play();if(q&&q.then)q.then(stale,intro)})}
  else intro();
}
function endBoot(cancel){if(S.mode!=="boot")return;S.bootRun++;clearTimeout(S.bootT);const b=$("boot"),v=$("bootVideo");b.classList.remove("on","intro");b.setAttribute("aria-hidden","true");v.onended=v.onerror=null;try{v.pause();v.removeAttribute("src");v.load()}catch(e){} const d=S.bootDone;S.bootDone=null;S.mode=(!cancel&&d)?"launch":"browse";if(cancel)S.musLaunch=null;if(!cancel&&d)setTimeout(d,200)}
BS.launch={back,bootHold,chime,clearReturnCover,endBoot,endLaunch,frames,insProgress,launchBgRun,launchBgStop,launchFactArrows,launchFactRun,launchFactShow,launchFactStep,launchFactStop,launchFactTouch,launchFactsOf,launchNow,launchStatus,launchStatusKey,musLaunchBack,musLaunchFrom,note,openEmulator,prepReturn,primary,runBoot,setHint,shelfImagesReady,showLaunch,soundOff,steamPadCheck,watchBack,watchStarted};
})();
