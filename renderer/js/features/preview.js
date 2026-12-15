(function(){
"use strict";
const BS=window.BS,S=BS.S;
const {$,ANDROID,api,app,cur,curGame,play_,shelfFor}=BS.core;
S.PV={t:0,key:"",yt:"",st:0,bt:0,bkey:""};;
const pvUi=k=>S.cfgInfo&&S.cfgInfo.config&&S.cfgInfo.config.ui?S.cfgInfo.config.ui[k]:undefined;
const pvMode=()=>pvUi("previews")||"off";
const pvDelay=()=>Math.max(.5,+pvUi("previewDelay")||5)*1000;
const pvCan=g=>!!(g&&api.previewFind&&(g.kind==="rom"||g.kind==="steam"));
const pvReq=g=>({systemId:g.kind==="rom"?(shelfFor(g)||{}).id:null,file:g.kind==="rom"?g.file:null,title:g.fileTitle||g.title,id:g.id,youtube:g.info&&g.info.video||null});
function pvAsk(g){pvNear(g);return api.previewFind(pvReq(g)).catch(()=>null)}
function pvNear(g){clearTimeout(S.PV.nt);if(ANDROID||!api.previewWarm||pvMode()==="off")return;
  S.PV.nt=setTimeout(()=>{if(curGame()!==g)return;if(window.BS_BUSY&&BS_BUSY()){pvNear(g);return}const s=cur(),L=(s&&s.items)||[],out=[];
    for(const d of [1,-1,2]){const x=L[S.sel+d];if(x!==g&&pvCan(x))out.push(pvReq(x))}if(out.length)api.previewWarm(out).catch(()=>{})},1500)}
function pvRect(){const b=$("dMediaIn"),d=$("details");if(!b||!d)return null;const r=b.getBoundingClientRect(),p=d.getBoundingClientRect();
  if(r.width<20||r.height<20||r.top<p.top-1||r.bottom>p.bottom+1)return null;return {x:r.left,y:r.top,w:r.width,h:r.height}}
function pvVid(v,url,k,onPlay){BS.pickers.uiCrumb("Video: "+String(url).split(/[\\/]/).pop().slice(0,60));v.muted=!(ANDROID&&v.id==="dVideo"?aSndOn():pvUi("previewSound"));if(v.id==="dVideo"&&BOX.on)v.muted=true; v.volume=v.muted?0:Math.min(1,+(pvUi("volume")??.7));v.onplaying=()=>{if(S.PV.key===k)onPlay()};v.onerror=()=>{if(S.PV.key===k){v.onerror=null;pvBoxStop();pvBgStop()}};v.src=url;v.play().catch(()=>{})}
function pvBgStop(){app.classList.remove("pv-det");const v=$("pvBack");if(v&&v.getAttribute("src")&&!S.PV.bkey){v.onplaying=v.onerror=null;v.pause();v.removeAttribute("src");try{v.load()}catch{}}}
function pvBoxStop(){clearTimeout(S.PV.lt);const box=$("dMedia"),v=$("dVideo");if(box)box.classList.remove("on","yt","ready");if(S.PV.yt){S.PV.yt="";if(api.previewYtStop)api.previewYtStop()}
  if(v&&v.getAttribute("src")){v.onplaying=v.onerror=null;v.pause();v.removeAttribute("src");try{v.load()}catch{}}
  if(ANDROID){const b=$("dSound");if(b)b.hidden=true}}
function pvStop(){clearTimeout(S.PV.t);clearTimeout(S.PV.st);S.PV.key="";S.PV.r=null;S.PV.held=null;pvBoxStop();pvBgStop()}
function pvHold(){const L=[$("dVideo"),$("pvBack")].filter(v=>v&&v.getAttribute("src")&&!v.paused);if(!L.length)return;S.PV.held={k:S.PV.key,bk:S.PV.bkey,L};L.forEach(v=>{try{v.pause()}catch{}})}
function pvResume(){const h=S.PV.held;S.PV.held=null;if(!h)return;const ok=S.mode==="details"?h.k===S.PV.key:S.mode==="browse"&&!!h.bk&&h.bk===S.PV.bkey;if(!ok)return;h.L.forEach(v=>{if(v.getAttribute("src"))v.play().catch(()=>{})})}
function pvSchedule(){const g=curGame(),k=g?String(g.id!=null?g.id:g.title):"";if(k&&k===S.PV.key)return;pvStop();
  if(S.mode!=="details"||!g)return;if(pvMode()==="off"||!pvCan(g))return;S.PV.key=k;S.PV.t=setTimeout(()=>pvStart(g,k),!ANDROID&&performance.now()-(S.PV.openAt||0)<900?300:pvDelay())}
const pvDet=()=>S.mode==="details"||S.mode==="shot";
async function pvStart(g,k){
  if(S.PV.key!==k||!pvDet())return;
  if(window.BS_BUSY&&BS_BUSY()){S.PV.t=setTimeout(()=>pvStart(g,k),300);return}
  const r=await pvAsk(g);if(S.PV.key!==k||!pvDet()||!r)return;S.PV.r=r;
  if(r.type==="pending"){pvBoxWait(k);return}
  if(r.type==="youtube"&&!api.previewYt)return;
  $("dTabMedia").classList.add("has");$("dNoMedia").hidden=true;
  if(dTabNow()===MEDIA_TAB)pvBoxStart(k);else if(r.type==="file")pvVid($("pvBack"),r.url,k,()=>app.classList.add("pv-det"))}
function pvBoxWait(k){clearTimeout(S.PV.lt);if(ANDROID||S.PV.key!==k||dTabNow()!==MEDIA_TAB)return;$("dMedia").classList.add("on");
  S.PV.lt=setTimeout(()=>{if(S.PV.key===k&&!$("dMedia").classList.contains("ready"))pvBoxStop()},45000)}
const BOX={on:false,busy:false,gen:0,a:null,own:false,saveT:0,user:null};
const boxVol=()=>{const v=+(S.cfgInfo&&S.cfgInfo.config.ui.trailerVol);return Number.isFinite(v)&&v>=0&&v<=1?v:.7};
function boxAudio(){if(!BOX.a){const a=document.createElement("audio");a.id="dAudio";a.preload="auto";a.loop=true;BOX.a=a;($("dvVid")||document.body).append(a);try{BS.applyUi.applySinkTo(a);BS.applyUi.applySinkTo($("dVideo"))}catch{}}return BOX.a}
function boxApplyVol(){const v=$("dVideo"),vol=boxVol();if(BOX.a)BOX.a.volume=vol;if(BOX.own&&v)v.volume=vol}
S.ytPick=null;
S.ytPickClosedAt=0;;
async function ytPickOpen(g){
  if(!api.trailerYtSearch||S.ytPick||!g)return;
  const s=g._sh||shelfFor(g)||{};
  const el=document.createElement("div");el.className="buildpick ytpick";
  const card=document.createElement("div");card.className="bp-card";card.setAttribute("role","dialog");card.setAttribute("aria-label","Choose a trailer");
  const t=document.createElement("div");t.className="bp-title";t.textContent="Choose a trailer";
  const sub=document.createElement("div");sub.className="bp-game";sub.textContent=g.title;
  const note=document.createElement("div");note.className="cp-note";note.textContent="Looking for trailer videos…";
  const list=document.createElement("div");list.className="yt-list";
  const foot=document.createElement("div");foot.className="bp-foot";foot.textContent=`${BS.padui.btnWord("a")} watch · X set · ${BS.padui.btnWord("back")} back`;
  card.append(t,sub,note,list,foot);el.append(card);document.body.append(el);requestAnimationFrame(()=>el.classList.add("on"));
  S.ytPick={el,list,note,g,i:0,rows:[],items:[],busy:false};
  el.addEventListener("click",e=>{if(e.target===el)ytPickClose()});
  el.addEventListener("wheel",e=>{if(list)list.scrollTop+=e.deltaY;e.preventDefault()},{passive:false});
  const pick=y=>{const r=S.ytPick;if(!r)return;r.i=Math.max(0,Math.min(r.rows.length-1,y));r.rows.forEach((row,j)=>row.classList.toggle("on",j===r.i));if(r.rows[r.i])r.rows[r.i].scrollIntoView({block:"nearest"})};
  const act=k=>{const r=S.ytPick;if(!r||!r.rows[r.i])return;const it=r.items[r.i];if(!it)return;if(k==="watch")api.openTrailer("https://www.youtube.com/watch?v="+it.id,r.g.title);else if(k==="set")ytPickSet(it)};
  S.ytPick.pick=pick;S.ytPick.act=act;
  const qrow=document.createElement("div");qrow.className="yt-qrow";
  const qin=document.createElement("input");qin.type="text";qin.className="yt-q";qin.placeholder="Type the game's name to search";
  qin.value=(g.title||"").replace(/\s*[\(\[].*?[\)\]]\s*/g," ").replace(/\s+/g," ").trim();
  const qb=document.createElement("button");qb.type="button";qb.className="btn primary small";qb.textContent="Search";
  qrow.append(qin,qb);card.insertBefore(qrow,list);
  const onKey=e=>{if(e.target===qin)return;const k=e.key;if(k==="Escape"||k==="Backspace"){e.preventDefault();e.stopImmediatePropagation();ytPickClose()}else if(k==="ArrowDown"){e.preventDefault();e.stopImmediatePropagation();pick(S.ytPick?S.ytPick.i+1:0)}else if(k==="ArrowUp"){e.preventDefault();e.stopImmediatePropagation();pick(S.ytPick?S.ytPick.i-1:0)}else if(k==="Enter"||k===" "){e.preventDefault();e.stopImmediatePropagation();act("watch")}else if(k==="u"||k==="U"||k==="x"||k==="X"){e.preventDefault();e.stopImmediatePropagation();act("set")}};
  addEventListener("keydown",onKey,true);S.ytPick.onKey=onKey;
  const render=items=>{
    if(!S.ytPick)return;
    list.innerHTML="";S.ytPick.rows=[];S.ytPick.items=items||[];
    if(!items||!items.length){note.textContent="No videos found. Try another name.";return}
    note.textContent=`${items.length} videos found. Click one to watch, then “Set as trailer”.`;
    items.forEach((it,idx)=>{const row=document.createElement("div");row.className="yt-row";row.tabIndex=0;
      const im=document.createElement("img");im.src=it.thumb;im.alt="";im.loading="lazy";im.decoding="async";
      const tx=document.createElement("div");tx.className="yt-tx";const b=document.createElement("b");b.textContent=it.title||it.id;tx.append(b);
      const watch=document.createElement("button");watch.type="button";watch.className="btn small";watch.textContent="Watch";watch.addEventListener("click",e=>{e.stopPropagation();api.openTrailer("https://www.youtube.com/watch?v="+it.id,g.title)});
      const use=document.createElement("button");use.type="button";use.className="btn primary small";use.textContent="Set as trailer";use.addEventListener("click",async e=>{e.stopPropagation();ytPickSet(it)});
      row.append(im,tx,watch,use);row.addEventListener("click",()=>api.openTrailer("https://www.youtube.com/watch?v="+it.id,g.title));
      row.addEventListener("pointerenter",()=>{if(S.ytPick&&S.inputMode==="pointer")pick(idx)});
      list.append(row);S.ytPick.rows.push(row)});
    pick(0);
  };
  const search=async()=>{
    const q=qin.value.replace(/\s+/g," ").trim();if(!q||!S.ytPick)return;
    note.textContent="Searching…";list.innerHTML="";S.ytPick.rows=[];
    try{const r=await api.trailerYtSearch({title:q,sysId:s.id||"pc",sysName:s.name||"PC",n:20,force:true});render(r)}catch(e){if(S.ytPick)note.textContent=String(e&&e.message||e)}
  };
  qb.addEventListener("click",e=>{e.stopPropagation();search()});
  qin.addEventListener("keydown",e=>{e.stopPropagation();if(e.key==="Enter"){e.preventDefault();search()}});
  qin.addEventListener("click",e=>e.stopPropagation());
  let items=[];
  try{items=await api.trailerYtSearch({title:qin.value,sysId:s.id||"pc",sysName:s.name||"PC",n:20,force:true})}catch(e){if(S.ytPick)note.textContent=String(e&&e.message||e)}
  if(!S.ytPick)return;
  render(items);
}
async function ytPickSet(it){if(!S.ytPick||S.ytPick.busy)return;const g=S.ytPick.g;S.ytPick.busy=true;
  try{const r=await api.trailerYtSet({id:g.id,url:"https://www.youtube.com/watch?v="+it.id});if(g.info)g.info.video=r.video;else g.info={video:r.video};ytPickClose();BS.overlays.toast("Trailer set");try{S.PV.key="";S.PV.r=null;pvSchedule()}catch{};if(S.mode==="details")setTimeout(()=>{try{BS.details.fillDetails()}catch{}},150);try{await BS.reveal.refresh(true)}catch{}}
  catch(e){BS.overlays.toast(String(e&&e.message||e));S.ytPick.busy=false}
}
function ytPickClose(){if(!S.ytPick)return;const c=S.ytPick;S.ytPick=null;S.ytPickClosedAt=performance.now();if(c.onKey)removeEventListener("keydown",c.onKey,true);c.el.classList.remove("on");setTimeout(()=>c.el.remove(),260)}
function dvSndPaint(){const d=$("details"),s=d&&d.querySelector(".dv-snd");if(!s)return;const on=BOX.on&&!BOX.busy,vol=boxVol();
  s.classList.toggle("on",on);s.classList.toggle("busy",BOX.busy);const b=s.querySelector(".dv-vbar i");if(b)b.style.transform=`scaleX(${on?vol:0})`;
  const kn=s.querySelector(".dv-vbar b");if(kn)kn.style.left=`${(on?vol:0)*100}%`;
  const bar=s.querySelector(".dv-vbar");if(bar)bar.setAttribute("aria-valuenow",String(Math.round((on?vol:0)*100)));
  const k=s.querySelector(".dv-vk"),kt=Math.round((on?vol:0)*100)+"%";if(k&&k.textContent!==kt)k.textContent=kt;
  const l=document.getElementById("dvTrL");if(l)l.textContent=BOX.busy?"Getting the sound…":BOX.on?"Mute":"Turn sound on";
  const tr=$("dTrailer");if(tr){tr.setAttribute("aria-label",BOX.on?"Mute the trailer":"Turn the trailer's sound on");tr.title=(BOX.on?"Mute":"Sound on")+" (LT / RT: volume · Y: full screen)"}}
function boxSoundOff(){BOX.on=false;BOX.busy=false;BOX.gen++;const v=$("dVideo");if(v)v.muted=true;if(BOX.a)BOX.a.pause();BOX.own=false;dvSndPaint()}
async function boxSoundOn(){const v=$("dVideo"),src=v&&v.getAttribute("src");if(!src){BOX.on=true;BOX.busy=false;dvSndPaint();return}
  const my=++BOX.gen,ready=BOX.pre&&BOX.pre.src===src&&BOX.pre.r;BOX.on=true;BOX.busy=!ready;dvSndPaint();
  let r=null;try{r=api.previewClipAudio?await api.previewClipAudio(src):{clip:false}}catch{r=ready||{clip:true,url:null}}
  if(my!==BOX.gen)return;
  if(v.getAttribute("src")!==src){BOX.busy=false;dvSndPaint();return}
  BOX.busy=false;
  if(r&&r.clip&&r.url){const a=boxAudio();if(a.getAttribute("src")!==r.url)a.src=r.url;BOX.own=false;v.muted=true;boxApplyVol();try{a.currentTime=v.currentTime||0}catch{}if(!v.paused)a.play().catch(()=>{})}
  else if(r&&r.clip){BOX.on=false;BS.overlays.toast("Couldn't get this trailer's sound. Check the connection and try again.")}
  else{BOX.own=true;BS.applyUi.applySinkTo(v);v.muted=false;boxApplyVol()}
  dvSndPaint()}
function boxSync(){const v=$("dVideo");if(!v||v._boxSync)return;v._boxSync=true;
  const a=()=>BOX.on&&!BOX.own&&BOX.a&&BOX.a.getAttribute("src")?BOX.a:null;
  v.addEventListener("play",()=>{if(S.mode==="shot"){v.pause();S.PV.held={k:S.PV.key,bk:S.PV.bkey,L:[v]};return}
    const x=a();if(x){try{x.currentTime=v.currentTime}catch{}x.play().catch(()=>{})}else if(!BOX.on)boxSoundAhead()});
  v.addEventListener("pause",()=>{const x=a();if(x)x.pause()});
  v.addEventListener("timeupdate",()=>{const x=a();if(x&&x.readyState>=2&&Math.abs(x.currentTime-v.currentTime)>.3){try{x.currentTime=v.currentTime}catch{}}});
  v.addEventListener("emptied",()=>{if(BOX.a)BOX.a.pause()});
  v.addEventListener("loadeddata",()=>{if(BOX.on||(BOX.user==null&&pvUi("previewSound")))boxSoundOn();else boxSoundAhead()})}
function boxSoundAhead(){const v=$("dVideo"),src=v&&v.getAttribute("src");if(!src||!api.previewClipAudio||(BOX.pre&&BOX.pre.src===src))return;
  if(S.PV.r&&S.PV.r.steam)return; const pre=BOX.pre={src,r:null};
  Promise.resolve(api.previewClipAudio(src)).then(r=>{if(BOX.pre!==pre)return;pre.r=r||{clip:false};if(r&&r.clip&&r.url&&!BOX.on){const a=boxAudio();if(a.getAttribute("src")!==r.url){a.src=r.url;try{a.load()}catch{}}}}).catch(()=>{if(BOX.pre===pre)BOX.pre=null})}
function boxVolSet(x,save){x=Math.max(0,Math.min(1,Math.round(x*20)/20));if(S.cfgInfo)S.cfgInfo.config.ui.trailerVol=x;boxApplyVol();dvSndPaint();
  clearTimeout(BOX.saveT);BOX.saveT=setTimeout(()=>uiSet("trailerVol",x),save?0:500)}
function dvSndBuild(){const s=document.createElement("div");s.className="dv-snd";
  s.innerHTML='<button type="button" class="dv-spk" tabindex="-1" aria-label="Sound on or off"><svg viewBox="0 0 24 24"><path class="b" d="M4 9.5v5h3.5L12 18.5v-13L7.5 9.5z"/><path class="w" d="M15.5 9a4 4 0 0 1 0 6M18 6.5a7.5 7.5 0 0 1 0 11"/><path class="x" d="M16 9.5l5 5M21 9.5l-5 5"/></svg></button><span class="dv-vbar" role="slider" aria-label="Trailer volume" aria-valuemin="0" aria-valuemax="100"><i></i><b></b></span><span class="dv-vk"></span>';
  s.querySelector(".dv-spk").addEventListener("click",e=>{e.stopPropagation();BS.padui.setInput("pointer");if(BOX.on){BOX.user=false;boxSoundOff()}else{BOX.user=true;boxSoundOn()}});
  const bar=s.querySelector(".dv-vbar");let drag=false;const at=e=>{const r=bar.getBoundingClientRect();return (e.clientX-r.left)/Math.max(1,r.width)};
  bar.addEventListener("pointerdown",e=>{e.stopPropagation();e.preventDefault();BS.padui.setInput("pointer");drag=true;try{bar.setPointerCapture(e.pointerId)}catch{}boxVolSet(at(e));if(!BOX.on){BOX.user=true;boxSoundOn()}});
  bar.addEventListener("pointermove",e=>{if(drag)boxVolSet(at(e))});
  const up=e=>{if(!drag)return;drag=false;boxVolSet(at(e),true)};bar.addEventListener("pointerup",up);bar.addEventListener("pointercancel",()=>{drag=false});
  s.addEventListener("click",e=>e.stopPropagation());

  s.addEventListener("wheel",e=>{e.preventDefault();e.stopPropagation();if(!e.deltaY||performance.now()-(s._wt||0)<90)return;s._wt=performance.now();BS.padui.setInput("pointer");boxVolStep(e.deltaY<0?1:-1)},{passive:false});
  return s}
function boxVolStep(d){if(!BOX.on){BOX.user=true;boxSoundOn();return}boxVolSet(boxVol()+d*.1);play_("tick",{dir:d})}
function trailerA(){const v=$("dVideo"),playing=S.PV&&S.PV.key&&v&&v.getAttribute("src");if(!playing){BS.overlays.openTrailer();return}
  play_("tick");if(BOX.on){BOX.user=false;boxSoundOff()}else{BOX.user=true;boxSoundOn()}}
addEventListener("keydown",e=>{if(S.mode!=="details"||document.activeElement!==$("dTrailer"))return;const k=e.key;
  if(k==="ArrowLeft"||k==="ArrowRight"){e.preventDefault();e.stopImmediatePropagation();BS.padui.setInput("kbd");boxVolStep(k==="ArrowRight"?1:-1);return}
  if(k==="-"||k==="_"){e.preventDefault();e.stopImmediatePropagation();BS.padui.setInput("kbd");boxVolStep(-1)}else if(k==="="||k==="+"){e.preventDefault();e.stopImmediatePropagation();BS.padui.setInput("kbd");boxVolStep(1)}});
function pvBoxStart(k){const r=S.PV.r;if(!r||S.PV.key!==k)return;const box=$("dMedia"),tag=$("dMediaTag");
  if(r.type==="file"){pvBgStop();pvBoxWait(k);tag.textContent=r.steam?"Steam trailer":r.yt?"Trailer":"Preview";pvVid($("dVideo"),r.url,k,()=>{box.classList.add("on","ready");aSndPaint();if($("dTrailer").hidden){$("dTrailer").hidden=false;dvSndPaint()}if(!BOX.on)boxSoundAhead()})}



  else if(r.type==="youtube"&&!ANDROID){if(r.pending)pvBoxWait(k)}
  else if(r.type==="pending")pvBoxWait(k);
  else if(r.type==="youtube"){S.PV.yt=r.id;tag.textContent="Trailer";box.classList.add("on","yt");aSndPaint();

    S.PV.st=setTimeout(()=>{if(S.PV.key!==k||S.PV.yt!==r.id)return;const rc=pvRect();if(rc)api.previewYt(r.id,rc,!(ANDROID?aSndOn():pvUi("previewSound")));aSndPaint()},380)}}
const ASND={on:null};
const aSndOn=()=>ASND.on==null?!!pvUi("previewSound"):ASND.on;
function aSndPaint(){BS.bridge.bsCtxSoon();const b=$("dSound");if(!b)return;const v=$("dVideo"),has=ANDROID&&!!S.PV&&!!S.PV.key&&(!!(v&&v.getAttribute("src"))||!!S.PV.yt);b.hidden=!has;if(!has)return;
  const on=aSndOn(),t=on?"Trailer sound: on":"Trailer sound: off";if(b.textContent!==t)b.textContent=t;b.setAttribute("aria-pressed",String(on))}
function aSndToggle(){if(!ANDROID||!S.PV||!S.PV.key)return;ASND.on=!aSndOn();const v=$("dVideo");
  if(v&&v.getAttribute("src")){v.muted=!ASND.on;v.volume=ASND.on?Math.min(1,+(pvUi("volume")??.7)):0}
  else if(S.PV.yt&&api.previewYt){const rc=pvRect();if(rc)api.previewYt(S.PV.yt,rc,!ASND.on)}
  play_("tick");aSndPaint()}
function pvTab(from,to){if(!S.PV.key||!S.PV.r)return;if(to===MEDIA_TAB)pvBoxStart(S.PV.key);else if(from===MEDIA_TAB){pvBoxStop();if(S.PV.r.type==="file"){const k=S.PV.key;pvVid($("pvBack"),S.PV.r.url,k,()=>app.classList.add("pv-det"))}}}
const dTabNow=()=>{const b=document.querySelector("#details .d-body");return b?b.dataset.show:"overview"};
const MEDIA_TAB="overview";
{const ov=document.querySelector('#details .d-pane[data-pane="overview"]');if(ov){ov.prepend($("dMedia"),$("dTrailer"),$("dShots"))}$("dTabMedia").hidden=true;$("details").classList.add("d-one")}
function dTab(t,quiet){const body=document.querySelector("#details .d-body");if(!body)return;
  if(typeof t==="number"){BS.details2.dvJump(t);return}
  const was=body.dataset.show;if(was===t&&!quiet)return;body.dataset.show=t;
  $("dTabs").querySelectorAll("button").forEach(b=>{const on=b.dataset.tab===t;b.classList.toggle("on",on);b.setAttribute("aria-selected",String(on))});
  if(quiet)return;const d=$("details"),tb=$("dTabs");if(d.scrollTop>tb.offsetTop)d.scrollTop=Math.max(0,tb.offsetTop-8);
  play_("tick",{dir:1});pvTab(was,t);if(S.PV.yt&&api.previewYtMove){const rc=pvRect();api.previewYtMove(rc,!!rc)}}
$("dTabs").addEventListener("click",e=>{const b=e.target.closest("button[data-tab]");if(b)dTab(b.dataset.tab)});
function dMenuOpen(){const m=$("dMenu");if(!m.hidden)return;m.hidden=false;$("dMoreBtn").setAttribute("aria-expanded","true");play_("open");const first=[...m.querySelectorAll("button")].find(b=>!b.hidden);if(first)BS.overlays.padSet($("details"),first)}
function dMenuClose(quiet){const m=$("dMenu");if(!m||m.hidden)return;m.hidden=true;$("dMoreBtn").setAttribute("aria-expanded","false");if(!quiet){play_("back");if(S.mode==="details")BS.overlays.padSet($("details"),$("dMoreBtn"))}}
$("dMoreBtn").addEventListener("click",()=>$("dMenu").hidden?dMenuOpen():dMenuClose());
$("dMenu").addEventListener("click",e=>{if(e.target.closest("button"))setTimeout(()=>dMenuClose(true),0)});
document.addEventListener("pointerdown",e=>{const m=$("dMenu");if(m&&!m.hidden&&!m.contains(e.target)&&!$("dMoreBtn").contains(e.target))dMenuClose(true)},true);
if(api.onPreviewYt)api.onPreviewYt(d=>{if(!d||d.id!==S.PV.yt)return;if(d.state==="playing")$("dMedia").classList.add("ready");else if(d.state==="error"){const k=S.PV.key;pvStop();S.PV.key=k}});
if(api.onNotice)api.onNotice(t=>{if(t)BS.overlays.toast(t)});
if(api.onPreviewClip)api.onPreviewClip(d=>{if(!d||!d.id)return;

  if(d.none){if(S.mode==="details"&&S.PV.key&&S.PV.r&&S.PV.r.id===d.id&&(S.PV.r.type==="pending"||d.gone&&S.PV.r.type==="youtube")){pvBoxStop();if(d.gone){S.PV.r=null;$("dTabMedia").classList.remove("has")}} if(S.PV.bwait&&S.PV.bwait.id===d.id)S.PV.bwait=null;return}
  if(!d.url)return;
  if(pvDet()&&S.PV.key&&S.PV.r&&S.PV.r.id===d.id&&(S.PV.r.type==="youtube"||S.PV.r.type==="pending")){const k=S.PV.key,ytOn=!!S.PV.yt;S.PV.r={type:"file",url:d.url,yt:d.id};
    $("dTabMedia").classList.add("has");$("dNoMedia").hidden=true;
    if(dTabNow()===MEDIA_TAB){if(!ytOn)pvBoxStart(k)}else pvVid($("pvBack"),d.url,k,()=>app.classList.add("pv-det"))}
  if(S.PV.bwait&&S.PV.bwait.id===d.id&&S.PV.bkey===S.PV.bwait.k&&S.mode==="browse"){const k=S.PV.bkey;S.PV.bwait=null;pvBackPlay(k,d.url)}});
$("details").addEventListener("scroll",()=>{if(!S.PV.yt||!api.previewYtMove)return;api.previewYtMove(null,false);clearTimeout(S.PV.st);S.PV.st=setTimeout(()=>{if(!S.PV.yt)return;const rc=pvRect();api.previewYtMove(rc,!!rc)},180)},{passive:true});
addEventListener("resize",()=>{if(S.PV.yt&&api.previewYtMove&&S.mode!=="shot"){const rc=pvRect();api.previewYtMove(rc,!!rc)}});
function pvBackStop(){clearTimeout(S.PV.bt);S.PV.bkey="";S.PV.bwait=null;app.classList.remove("pv-on");const v=$("pvBack");if(v&&v.getAttribute("src")){const was=v.src;setTimeout(()=>{if(v.src===was&&!S.PV.bkey){v.pause();v.removeAttribute("src");try{v.load()}catch{}}},650)}}
function pvWarm(){clearTimeout(S.PV.wt);if(ANDROID||pvMode()!=="details"||S.mode!=="browse")return;const g=curGame();if(!pvCan(g)||!(g.kind==="steam"||(g.info&&g.info.video)))return;
  S.PV.wt=setTimeout(()=>{if(S.mode!=="browse"||curGame()!==g)return;if(window.BS_BUSY&&BS_BUSY()){pvWarm();return}pvAsk(g)},2000)}
function pvBackSchedule(){if(!S.PV)return;if(pvMode()!=="shelf"||ANDROID){if(S.PV.bkey)pvBackStop();pvWarm();return}
  const g=curGame(),k=g?String(g.id!=null?g.id:g.title):"";if(k&&k===S.PV.bkey&&S.mode==="browse")return;pvBackStop();
  if(S.mode!=="browse"||!pvCan(g))return;S.PV.bkey=k;S.PV.bt=setTimeout(()=>pvBackStart(g,k),pvDelay()+500)}
async function pvBackStart(g,k){
  if(S.PV.bkey!==k||S.mode!=="browse")return;if(window.BS_BUSY&&BS_BUSY()){S.PV.bt=setTimeout(()=>pvBackStart(g,k),300);return}
  const r=await pvAsk(g);if(S.PV.bkey!==k||S.mode!=="browse"||!r)return;
  if(r.type!=="file"){if(r.pending||r.type==="pending")S.PV.bwait={k,id:r.id};return}
  pvBackPlay(k,r.url)}
function pvBackPlay(k,url){if(S.PV.bkey!==k||S.mode!=="browse")return;if(window.BS_BUSY&&BS_BUSY()){S.PV.bt=setTimeout(()=>pvBackPlay(k,url),300);return}
  BS.pickers.uiCrumb("Shelf video: "+String(url).split(/[\\/]/).pop().slice(0,60));const v=$("pvBack");v.muted=true;v.onplaying=()=>{if(S.PV.bkey===k)app.classList.add("pv-on")};v.src=url;v.play().catch(()=>{})}
async function uiSet(k,v){if(S.cfgInfo&&S.cfgInfo.config)S.cfgInfo.config.ui[k]=v;try{const c=(await api.getConfig()).config;c.ui[k]=v;await api.saveConfig(c)}catch{}}
function pvHint(n=0){const ui=S.cfgInfo&&S.cfgInfo.config&&S.cfgInfo.config.ui;if(!ui||!api.previewFind||ANDROID)return;if(!S.cfgInfo.config.setupDone||ui.previewHint||(ui.previews||"off")!=="off")return;
  if(S.mode!=="browse"||BS.nav.sysBusy()||(window.BS_TOUR&&BS_TOUR.on())){if(n<20)setTimeout(()=>pvHint(n+1),15000);return}
  uiSet("previewHint",true);BS.overlays.toast("New: video previews. Turn them on in Settings → Video previews.")}
setTimeout(()=>pvHint(),9000);
async function clipHint(){const ui=S.cfgInfo&&S.cfgInfo.config&&S.cfgInfo.config.ui;if(!ui||ANDROID||!api.clipStatus||!api.clipHelper||!S.cfgInfo.config.setupDone)return;
  if(ui.clipHint||(ui.previews||"off")==="off"||ui.previewClips===false)return;
  let s=null;try{s=await api.clipStatus()}catch{}if(!s||!s.supported||s.helper||s.getting)return;
  BS.notes.noteShow({seen:()=>uiSet("clipHint",true),kick:"Video previews",title:"Console games can play their trailers too",
    sub:"Blackstone needs a free helper (yt-dlp, about 25 MB) to save a short clip of each console game's trailer, so it plays on the shelf and in Details like Steam games do. It's fetched once.",
    primary:["Get the helper",()=>{BS.overlays.toast("Getting the trailer helper…");api.clipHelper().then(ok=>BS.overlays.toast(ok?"Console trailers are ready: rest on a console game to see its trailer":"Couldn't get the trailer helper. Try again in Settings → Video previews.")).catch(()=>{})}],
    secondary:["Not now",()=>BS.overlays.toast("You can get it any time in Settings → Video previews.")]})}
setTimeout(()=>clipHint(),14000);
async function deckAdd(){BS.overlays.toast("Adding Blackstone to Steam (Steam closes and opens again)…");let r=null;try{r=await api.addToSteam(true)}catch{}
  const why={"no-steam":"Steam hasn't been set up on this Deck yet","not-appimage":"Blackstone isn't running from its AppImage","steam-would-not-close":"Steam didn't close: close it and try again in Settings → System","game-mode":"it's already in Steam"};
  BS.overlays.toast(r&&r.ok?(r.updated?"Blackstone's Steam entry is up to date. Start it from Steam (Game Mode)":"Blackstone is in Steam now: start it from your Library in Game Mode (Non-Steam)"):"Couldn't add Blackstone to Steam"+(r&&why[r.why]?": "+why[r.why]:"")+".");return r}
async function deckHint(){const ui=S.cfgInfo&&S.cfgInfo.config&&S.cfgInfo.config.ui;if(!ui||ANDROID||!api.deckInfo||!S.cfgInfo.config.setupDone||ui.deckHint)return;
  let d=null;try{d=await api.deckInfo()}catch{}if(!d||!d.deck||d.steam||d.gameMode)return;
  const leave=`To leave a game, hold ${BS.padui.padWord("view")} + ${BS.padui.padWord("menu")} for a moment`;
  const steps=d.inSteam?["Switch to Game Mode and start Blackstone from your Library (Non-Steam)",leave]
    :["Add Blackstone to Steam (the button below does it for you)","Switch to Game Mode and start it from your Library (Non-Steam)",leave];
  BS.notes.noteShow({seen:()=>{uiSet("deckHint",true);uiSet("leaveHint",true)},wide:true,kick:"Steam Deck",title:"Start Blackstone from Steam for your games' controls",
    sub:"Started outside Steam, the Deck's controller works as a keyboard and mouse here, so B is the Esc key and most emulators quit their game on it. Started from Steam, B is just B.",items:steps,
    primary:d.inSteam||!d.canAdd?["Got it",null]:["Add Blackstone to Steam",()=>deckAdd()],secondary:d.inSteam||!d.canAdd?null:["Not now",()=>BS.overlays.toast("You can add it any time in Settings → System.")]})}
setTimeout(()=>deckHint(),11000);
async function leaveHint(){const ui=S.cfgInfo&&S.cfgInfo.config&&S.cfgInfo.config.ui;if(!ui||ANDROID||!(window.bsPlatform&&bsPlatform.os==="linux")||!S.cfgInfo.config.setupDone||ui.leaveHint)return;
  let d=null;try{d=api.deckInfo?await api.deckInfo():null}catch{}if(d&&d.deck&&!d.steam&&!d.gameMode)return;
  BS.notes.noteShow({seen:()=>uiSet("leaveHint",true),kick:d&&d.deck?"Steam Deck":"Linux",title:"Leaving a game",
    sub:`To come back to the shelf, hold ${BS.padui.padWord("view")} + ${BS.padui.padWord("menu")} for a moment during any game. Quitting from the emulator's own menu works too.`,primary:["Got it",null]})}
setTimeout(()=>leaveHint(),13000);
BS.preview={ASND,BOX,MEDIA_TAB,aSndOn,aSndPaint,aSndToggle,boxApplyVol,boxAudio,boxSoundAhead,boxSoundOff,boxSoundOn,boxSync,boxVol,boxVolSet,boxVolStep,clipHint,dMenuClose,dMenuOpen,dTab,dTabNow,deckAdd,deckHint,dvSndBuild,dvSndPaint,leaveHint,pvAsk,pvBackPlay,pvBackSchedule,pvBackStart,pvBackStop,pvBgStop,pvBoxStart,pvBoxStop,pvBoxWait,pvCan,pvDelay,pvDet,pvHint,pvHold,pvMode,pvNear,pvRect,pvReq,pvResume,pvSchedule,pvStart,pvStop,pvTab,pvUi,pvVid,pvWarm,trailerA,uiSet,ytPickClose,ytPickOpen,ytPickSet};
})();
