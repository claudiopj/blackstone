(function(){
"use strict";
const BS=window.BS,S=BS.S;
const {$,ANDROID,api,app,cur,curGame,isGame,play_,save}=BS.core;
function padSet(root,el){root.querySelectorAll(".pad-focus").forEach(e=>e.classList.remove("pad-focus"));if(!el){if(root.id==="details")BS.gamepad.dGlide(null);return}el.classList.add("pad-focus");try{el.focus({preventScroll:true})}catch{}if(root.id==="details")BS.gamepad.dGlide(el);

  if(el.closest(".d-actions")&&root.id!=="details")return;


  const sc=el.closest(".settings,.details,.d-scroll")||root;



  const barTop=(bar,pr)=>{if(!bar)return pr.bottom;const b=bar.getBoundingClientRect();return b.bottom>=pr.bottom-2?Math.min(pr.bottom,b.top):pr.bottom};
  if(!ANDROID&&(root.id==="details"||root.id==="dMenu")&&sc.classList.contains("details")){BS.gamepad.revealIn(el,sc);const pr=sc.getBoundingClientRect(),er=el.getBoundingClientRect(),bot=BS.details2.dvClearBottom(pr);

    const pt=BS.details2.dvNavH(),cur=sc.scrollTop,T0=sc._gT!=null&&performance.now()-(sc._gAt||0)<700?sc._gT:cur,top=er.top-pr.top+cur,btm=er.bottom-pr.top+cur,vis=bot-pr.top;let T=T0;
    if(root.id==="details"&&el.closest(".d-actions"))T=0;else if(btm>T+vis-12)T=btm-vis+24;else if(top<T+pt+12)T=top-pt-24;T=Math.max(0,Math.min(sc.scrollHeight-sc.clientHeight,T));
    if(Math.abs(T-T0)>.5||Math.abs(T-cur)>.5){sc._gT=T;sc._gAt=performance.now();sc.scrollTo({top:T,behavior:document.body.classList.contains("reduce-motion")?"auto":"smooth"})}return}
  BS.gamepad.revealIn(el);const pr=sc.getBoundingClientRect(),er=el.getBoundingClientRect(),bot=barTop(sc.querySelector(":scope>.d-actions"),pr);
  if(er.bottom>bot-12)sc.scrollTop+=er.bottom-bot+24;else if(er.top<pr.top+12)sc.scrollTop-=pr.top-er.top+24}
function padNav(root,dir){
  const L=BS.gamepad.padItems(root);if(!L.length)return;const cur=root.querySelector(".pad-focus");
  if(!cur||!L.includes(cur)){padSet(root,L[0]);play_("tick",{dir:1});return true}
  const r=cur.getBoundingClientRect(),cx=r.left+r.width/2,cy=r.top+r.height/2;let best=null,bs=Infinity;
  for(const e of L){if(e===cur)continue;const q=e.getBoundingClientRect(),x=q.left+q.width/2,y=q.top+q.height/2,dx=x-cx,dy=y-cy;
    const ok=dir==="left"?dx<-4&&Math.abs(dy)<r.height:dir==="right"?dx>4&&Math.abs(dy)<r.height:dir==="up"?dy<-4:dy>4;if(!ok)continue;

    const gx=Math.max(0,q.left-r.right,r.left-q.right);const sc=dir==="left"||dir==="right"?Math.abs(dx)+Math.abs(dy)*3:Math.abs(dy)+gx*.6;if(sc<bs){bs=sc;best=e}}
  if(!best&&(dir==="left"||dir==="right")){const i=L.indexOf(cur)+(dir==="right"?1:-1);best=L[i]||null}

  if(root.id==="details"&&(dir==="up"||dir==="down")){const pr=root.getBoundingClientRect(),top=pr.top+BS.details2.dvNavH(),bot=BS.details2.dvClearBottom(pr),h=bot-top;
    if(r.bottom<=top||r.top>=bot){const vis=L.filter(e=>{const q=e.getBoundingClientRect();return q.height&&q.top>=top-2&&q.bottom<=bot+2});best=(dir==="down"?vis[0]:vis[vis.length-1])||null;if(!best)return false}
    else if(best){const q=best.getBoundingClientRect();if(dir==="down"?q.bottom>bot+h*.5:q.top<top-h*.5)return false}}
  if(best){padSet(root,best);play_("tick",{dir:dir==="left"||dir==="up"?-1:1});return true}
  return false
}
function panelScroll(el,d){const max=el.scrollHeight-el.clientHeight;if(max<=0)return;const to=Math.max(0,Math.min(max,el.scrollTop+d*el.clientHeight*.45));if(to===el.scrollTop)return;el.scrollTo({top:to,behavior:document.body.classList.contains("reduce-motion")?"auto":"smooth"});play_("tick",{dir:d})}
function padActivate(root){const e=root.querySelector(".pad-focus");if(!e||!BS.gamepad.padItems(root).includes(e))return false;e.click();return true}
S.toastT=undefined;
S.undoHide=null;
S.toastCur=null;;
const toastQ=[];
const toastMs=m=>Math.max(2600,Math.min(8000,String(m).length*60)),toastMine=()=>performance.now()-S.lastInputAt<400;
function toastShow(x){const el=$("toast");clearTimeout(S.toastT);S.toastT=0;S.undoHide=null;S.toastCur=x;
  if(el.textContent!==x.msg||el.firstElementChild)el.textContent=x.msg;el.classList.remove("work","done");el.classList.add("on");if(x.kind==="work"||x.kind==="done")el.classList.add(x.kind);
  if(x.kind!=="work")S.toastT=setTimeout(toastEnd,x.kind==="done"?Math.max(6000,toastMs(x.msg)):toastMs(x.msg))}
function toastEnd(){clearTimeout(S.toastT);S.toastT=0;S.toastCur=null;S.undoHide=null;if(toastQ.length){toastShow(toastQ.shift());return}$("toast").classList.remove("on","done")}
function toastAdd(x){if(!x.msg)return;const c=S.toastCur,overUndo=!!S.undoHide&&!toastMine();
  if(c&&c.msg===x.msg&&c.kind===x.kind&&!S.undoHide){if(x.kind!=="work")toastShow(x);return}
  if(toastQ.some(q=>q.msg===x.msg&&q.kind===x.kind))return;
  if(!c||(!overUndo&&(x.kind!=="plain"||c.kind==="work"||toastMine()))){toastShow(x);return}
  if(x.kind==="work"){const i=toastQ.findIndex(q=>q.kind==="work");if(i>=0){toastQ[i]=x;return}}
  toastQ.push(x);if(toastQ.length>8)toastQ.shift()}
function toast(msg){toastAdd({msg:String(msg==null?"":msg),kind:"plain"})}
function toastWork(msg){msg=String(msg);const c=S.toastCur;if(c&&c.kind==="work"&&!S.undoHide){c.msg=msg;const el=$("toast");if(el.textContent!==msg)el.textContent=msg;return}toastAdd({msg,kind:"work"})}
function toastDone(msg){toastAdd({msg:String(msg),kind:"done"})}
function artCardText(){const n=x=>Number(x||0).toLocaleString();return BS.qm.ARTC.stopping?"Stopping…":BS.qm.ARTC.total?`${n(Math.min(BS.qm.ARTC.done,BS.qm.ARTC.total))} of ${n(BS.qm.ARTC.total)}${BS.qm.ARTC.paused?" · paused":""}`:"Getting ready…"}
function artCardEl(){if(BS.qm.ARTC.el)return BS.qm.ARTC.el;const el=document.createElement("div");el.className="art-card";el.setAttribute("role","status");
  el.innerHTML='<div class="ac-top"><span class="ac-t">Box art</span><span class="ac-n"></span></div><div class="ac-bar"><i></i></div><div class="ac-btns"><button type="button" class="ac-b" data-k="pause" tabindex="-1"></button><button type="button" class="ac-b" data-k="cancel" tabindex="-1">Cancel</button></div><div class="ac-hint"></div>';
  el.addEventListener("click",e=>{const b=e.target.closest(".ac-b");if(!b)return;e.stopPropagation();b.blur();BS.padui.setInput("pointer");artCmd(b.dataset.k)});app.append(el);BS.qm.ARTC.el=el;return el}
function artCardPaint(){clearTimeout(BS.qm.ARTC.t);BS.qm.ARTC.t=0;if(!BS.qm.ARTC.on)return;if(window.BS_BUSY&&BS_BUSY()){BS.qm.ARTC.t=setTimeout(artCardPaint,500);return}
  const el=artCardEl(),p=el.querySelector('[data-k="pause"]');el.querySelector(".ac-n").textContent=artCardText();el.querySelector(".ac-bar i").style.transform=`scaleX(${BS.qm.ARTC.total?Math.min(1,BS.qm.ARTC.done/BS.qm.ARTC.total).toFixed(3):0})`;
  p.hidden=!api.pauseCovers||BS.qm.ARTC.stopping;p.textContent=BS.qm.ARTC.paused?"Resume":"Pause";el.querySelector('[data-k="cancel"]').hidden=!api.cancelCovers||BS.qm.ARTC.stopping;
  el.querySelector(".ac-hint").innerHTML=BS.padui.showPad()&&!BS.qm.ARTC.stopping?`${BS.padui.glyph("☰")}<span>Menu: pause or cancel</span>`:"";el.classList.toggle("paused",BS.qm.ARTC.paused);
  if(!el.classList.contains("on"))requestAnimationFrame(()=>{if(BS.qm.ARTC.on&&BS.qm.ARTC.el)BS.qm.ARTC.el.classList.add("on")});
  if(BS.qm.qm.open&&BS.qm.qm.sub==null){const x=BS.qm.qm.rows.find(x=>x.r.id==="artrun"),v=x&&x.el.querySelector(".qm-val");if(v)v.textContent=artCardText()}}
function artCardOn(i){i=i||{};if(!api.pauseCovers&&!api.cancelCovers)return;const was=BS.qm.ARTC.on,wasP=BS.qm.ARTC.paused;
  if(i.end){const cut=BS.qm.ARTC.stopping;BS.qm.ARTC.on=false;BS.qm.ARTC.paused=false;BS.qm.ARTC.stopping=false;clearTimeout(BS.qm.ARTC.t);BS.qm.ARTC.t=0;if(BS.qm.ARTC.el)BS.qm.ARTC.el.classList.remove("on");if(was&&BS.qm.qm.open)BS.qm.qsSoft();


    const got=Math.max(0,+i.got||0);BS.qm.ARTC.said=0;
    if(was&&i.failed)toast("Couldn't reach the art sites. Try again from Settings → Box art");
    else if(was&&typeof i.got==="number"&&(got||!cut)){if(got){BS.qm.ARTC.said=got;BS.qm.ARTC.saidAt=performance.now()}toast(got?`Box art: ${got.toLocaleString()} added`:"No new box art found")}
    return}
  BS.qm.ARTC.on=true;if(i.allTotal!=null){BS.qm.ARTC.done=+i.allDone||0;BS.qm.ARTC.total=+i.allTotal||0}if(typeof i.paused==="boolean"&&!BS.qm.ARTC.stopping)BS.qm.ARTC.paused=i.paused;
  artCardPaint();if(BS.qm.qm.open&&(!was||wasP!==BS.qm.ARTC.paused))BS.qm.qsSoft()}
async function artCmd(k){if(!BS.qm.ARTC.on||BS.qm.ARTC.stopping)return;
  if(k==="pause"||k==="resume"){const fn=k==="pause"?api.pauseCovers:api.resumeCovers;if(!fn)return;let r=null;try{r=await fn()}catch{}if(!BS.qm.ARTC.on)return;
    if(!r||!r.ok){artCardOn({end:true});return}BS.qm.ARTC.paused=k==="pause";play_("tick",{dir:k==="pause"?-1:1})}
  else if(k==="cancel"){if(!api.cancelCovers)return;BS.qm.ARTC.stopping=true;BS.qm.ARTC.paused=false;play_("back");try{await api.cancelCovers({auto:true})}catch{}if(!BS.qm.ARTC.on)return}
  else return;
  artCardPaint();if(BS.qm.qm.open)BS.qm.qsSoft()}
if(api&&api.onCoversAuto&&(api.pauseCovers||api.cancelCovers))api.onCoversAuto(artCardOn);
window.BS_artCard=artCardOn;
S.gpuT=0;
S.gpuTries=0;;
function gpuBack(){clearTimeout(S.gpuT);S.gpuT=0;if(S.mode!=="browse"||(window.BS_BUSY&&BS_BUSY())||BS.nav.sysBusy()){if(++S.gpuTries<90)S.gpuT=setTimeout(gpuBack,2000);return}S.gpuTries=0;
  try{S.flipped=false;S.spin=0;S.spinT=0;cancelAnimationFrame(S.spinRaf);S.spinRaf=0;BS.shelf.build();BS.theme.updateBg()}catch(e){try{api.log("gpu back: "+(e&&e.message||e))}catch{}}}
if(api&&api.onGpuBack)api.onGpuBack(()=>{S.gpuTries=0;clearTimeout(S.gpuT);S.gpuT=setTimeout(gpuBack,300)});
$("dAchBtn").addEventListener("click",()=>BS.ach.achAct());
S.HIST={};
S.shotSel=0;;
function fmtPlay(ms){const m=Math.round((ms||0)/60000);if(m<1)return "under a minute";if(m<60)return m+" min";const h=Math.floor(m/60);return h+" h"+(m%60?" "+(m%60)+" min":"")}
if(api&&api.onHistoryChanged)api.onHistoryChanged(()=>loadHistory());
window.BS_AUTOZOOM=1;
if(api&&api.onUiScale)api.onUiScale(d=>{const a=Math.max(1,Math.min(2.6,+(d&&d.zoom)||+(d&&d.auto)||1));if(a===window.BS_AUTOZOOM)return;window.BS_AUTOZOOM=a;try{window.dispatchEvent(new Event("resize"))}catch{}});
function loadHistory(){if(api.history)api.history().then(h=>{S.HIST=h||{};BS.boot.bootMark("hist");if((/recent|most/.test(S.sortBy)||/played/.test(S.filterBy))&&cur()&&cur().kind!=="home"&&(S.mode==="browse"||S.mode==="details")){BS.home.applyArrange();return}if(/recent|most/.test(S.sortBy)||/played/.test(S.filterBy))BS.library.arrange();const onHome=cur()===BS.library.HOME,had=S.shelves.includes(BS.library.HOME),keep=curGame();BS.home.buildHome();if(onHome||had!==S.shelves.includes(BS.library.HOME)){if(onHome&&S.shelves.includes(BS.library.HOME)){const i=BS.library.HOME.items.indexOf(keep);S.sel=i>=0?i:Math.max(0,Math.min(S.sel,BS.library.HOME.items.length-1));BS.shelf.build()}else if(onHome&&S.shelves.length){S.sysIdx=0;S.sel=Math.max(0,cur().items.findIndex(isGame));S.flipped=false;BS.notes.closeDetails(true);BS.shelf.build();BS.nav.brandIn(1);BS.audio.tuneTo(cur());save()}else BS.tabs.renderTabs()}if(S.mode==="details")BS.details.fillDetails()}).then(homeStartCheck).catch(()=>{})}
function homeStartCheck(){if(S.openInto!=="home-wait")return;S.openInto="done";const i=S.shelves.indexOf(BS.library.HOME);if(i<0||i===S.sysIdx||S.mode!=="browse"||BS.nav.sysBusy()||S.lastInputAt>0)return;
  if(!S.revealedAt){S.sysIdx=i;S.sel=0;S.flipped=false;S.spin=0;S.spinT=0;BS.shelf.build();BS.audio.tuneTo(cur())}else BS.nav.setSystem(i)}
function showShot(k){const g=curGame(),shots=(g&&g.info&&g.info.shots)||[];if(!shots.length)return;S.shotSel=((k%shots.length)+shots.length)%shots.length;BS.artcache.heroBgSoon(shots[S.shotSel],g);BS.details2.dvShot(shots[S.shotSel]); [...$("dShots").children].forEach((d,j)=>d.classList.toggle("on",j===S.shotSel));const el=$("dShots").children[S.shotSel];if(el)el.scrollIntoView({inline:"center",block:"nearest",behavior:"smooth"});play_("tick",{dir:1})}
const SV={el:null,k:0,prev:"details"};
function svEl(){if(SV.el)return SV.el;const el=document.createElement("div");el.id="shotView";el.setAttribute("role","dialog");el.setAttribute("aria-label","Screenshot");
  el.innerHTML='<div class="sv-stage"><img class="sv-img" alt="" decoding="async"></div><button type="button" class="sv-nav sv-prev" aria-label="Previous screenshot">‹</button><button type="button" class="sv-nav sv-next" aria-label="Next screenshot">›</button><div class="sv-bar"><span class="sv-n"></span><span class="sv-keys"></span></div><button type="button" class="sv-x" aria-label="Close">✕</button>';
  el.addEventListener("click",e=>{if(performance.now()-(SV.swipeAt||0)<350)return; if(e.target.closest(".sv-x")){svClose();return}if(e.target.closest(".sv-prev")){svStep(-1);return}if(e.target.closest(".sv-next")){svStep(1);return}if(!e.target.closest(".sv-img"))svClose()});

  {let sx=0,sy=0,sid=-1;el.addEventListener("pointerdown",e=>{if(e.pointerType==="mouse")return;sx=e.clientX;sy=e.clientY;sid=e.pointerId},{passive:true});
    el.addEventListener("pointerup",e=>{if(e.pointerId!==sid)return;sid=-1;const dx=e.clientX-sx,dy=e.clientY-sy,ax=Math.abs(dx),ay=Math.abs(dy);
      if(ax>48&&ax>ay*1.4){SV.swipeAt=performance.now();svStep(dx<0?1:-1)}else if(dy>90&&ay>ax*1.4){SV.swipeAt=performance.now();svClose()}},{passive:true});
    el.addEventListener("pointercancel",()=>{sid=-1},{passive:true})}
  el.addEventListener("animationend",e=>{if(e.target===el&&el.classList.contains("out"))el.classList.remove("out")});
  el.addEventListener("wheel",e=>{e.preventDefault();if(Math.abs(e.deltaY)+Math.abs(e.deltaX)<8)return;const t=performance.now();if(t-(SV.wt||0)<220)return;SV.wt=t;svStep((e.deltaY||e.deltaX)>0?1:-1)},{passive:false});
  document.body.appendChild(el);SV.el=el;return el}
const svShots=()=>{const g=curGame();return (g&&g.info&&g.info.shots)||[]};
function svOrigin(){const t=$("dShots").children[SV.k],el=svEl();if(!t)return;const r=t.getBoundingClientRect();el.style.setProperty("--ox",Math.round(r.left+r.width/2)+"px");el.style.setProperty("--oy",Math.round(r.top+r.height/2)+"px")}
function svPaint(){const sh=svShots(),el=svEl();if(!sh.length)return;const img=el.querySelector(".sv-img"),u=sh[SV.k];
  if(img.getAttribute("src")!==u&&SV.want!==u){SV.want=u;const tok=SV.tok=(SV.tok||0)+1,pre=new Image();pre.decoding="async";pre.src=u;
    Promise.resolve(pre.decode?pre.decode():null).catch(()=>{}).then(()=>{if(tok!==SV.tok)return;SV.want=null;if(svShots()[SV.k]===u)img.src=u})}
  BS.bridge.bsCtxSoon();el.querySelector(".sv-n").textContent=`${SV.k+1} / ${sh.length}`;el.classList.toggle("one",sh.length<2);
  el.querySelector(".sv-keys").textContent=S.inputMode==="pad"?`${BS.padui.padWord("L1")} ${BS.padui.padWord("R1")} or ◀ ▶  Flip · ${BS.padui.btnWord("back")}  Back`:ANDROID?(sh.length>1?"Swipe to flip · ":"")+"Swipe down or ✕ to close":"← →  Flip · Esc  Back"}
function openShotView(k){const sh=svShots();if(!sh.length||S.mode!=="details")return;SV.k=((k%sh.length)+sh.length)%sh.length;SV.prev=S.mode;showShot(SV.k);
  BS.preview.pvHold();if(S.PV.yt&&api.previewYtMove)api.previewYtMove(null,false); S.mode="shot";const el=svEl();{const im=el.querySelector(".sv-img");if(im.getAttribute("src")!==sh[SV.k]){im.removeAttribute("src");SV.want=null}} svOrigin();svPaint();el.classList.remove("out");void el.offsetWidth;el.classList.add("on");play_("open");BS.padui.renderHints()}
function svStep(d){const sh=svShots();if(S.mode!=="shot"||sh.length<2)return;SV.k=(SV.k+d+sh.length)%sh.length;showShot(SV.k);svPaint()}
function svClose(){if(S.mode!=="shot")return;const el=svEl();svOrigin();el.classList.remove("on");el.classList.add("out");S.mode=SV.prev==="details"?"details":"browse";BS.preview.pvResume();if(S.PV.yt&&api.previewYtMove&&S.mode==="details")setTimeout(()=>{if(S.PV.yt&&S.mode==="details"){const rc=BS.preview.pvRect();api.previewYtMove(rc,!!rc)}},260); BS.audio.sfx.back();BS.padui.renderHints();
  const t=$("dShots").children[SV.k];if(t){try{t.focus({preventScroll:true})}catch{}if(typeof padSet==="function")padSet($("details"),t)}}
document.addEventListener("click",e=>{if(S.mode!=="details")return;const g=curGame();if(!g)return;const pb=e.target&&e.target.closest&&e.target.closest("#dvYtPick");if(pb){e.preventDefault();e.stopPropagation();BS.preview.ytPickOpen(g);return}if(g.kind!=="steam")return;if(g.info&&g.info.video&&!e.altKey)return;const b=e.target&&e.target.closest&&e.target.closest("#dvVid,#dMedia");if(!b)return;e.preventDefault();e.stopPropagation();BS.preview.ytPickOpen(g)},true);
addEventListener("keydown",e=>{if(S.mode!=="shot")return;const k=e.key;e.preventDefault();e.stopImmediatePropagation();if(e.repeat&&!/Arrow/.test(k))return;BS.padui.setInput("kbd");
  if(k==="ArrowRight"||k==="ArrowDown"||k==="]")svStep(1);else if(k==="ArrowLeft"||k==="ArrowUp"||k==="[")svStep(-1);else if(k==="Escape"||k==="Backspace"||k==="Enter"||k===" ")svClose()},true);
function openTrailer(){const g=curGame();if(!g||!g.info||!g.info.video)return;play_("open");
  BS.preview.pvHold();addEventListener("focus",()=>setTimeout(BS.preview.pvResume,300),{once:true}); api.openTrailer(g.info.video).then(r=>{if(r&&r.external)toast("Trailer opened in your browser")}).catch(e=>{toast(e.message);BS.preview.pvResume()})}
$("dTrailer").addEventListener("click",()=>BS.preview.trailerA());
{const b=$("dSound");if(b)b.addEventListener("click",()=>BS.preview.aSndToggle())}
function dvDescH(){const box=document.querySelector(".slot.sel .box");if(box){const r=box.getBoundingClientRect();if(r.height>80)return Math.round(r.height)}const img=$("dLogo");if(img&&!img.hidden&&img.naturalWidth>8)return Math.round(img.getBoundingClientRect().height);try{return Math.round((parseFloat(getComputedStyle($("dDesc")).lineHeight)||24)*5)}catch{return 120}}
function dvDescFit(){if(S.mode!=="details")return;const dd=$("dDesc"),m=$("dMore");if(!dd||dd.hidden)return;if(!dd.classList.contains("clamp")){dd.style.maxHeight="";if(m){m.hidden=false;m.textContent="Less"}return}dd.style.maxHeight=dvDescH()+"px";requestAnimationFrame(()=>{if(S.mode!=="details"||!dd.classList.contains("clamp"))return;if(m){m.hidden=!dd.textContent||dd.scrollHeight<=dd.clientHeight+4;m.textContent="More"}});clearTimeout(dvDescFit.t);dvDescFit.t=setTimeout(()=>{if(S.mode==="details"&&dd.classList.contains("clamp"))dd.style.maxHeight=dvDescH()+"px"},950)}
function dvDescToggle(){if(S.mode!=="details")return;try{if(String(window.getSelection&&window.getSelection()).trim())return}catch{}const d=$("dDesc"),m=$("dMore");if(!d.textContent||d.hidden)return;const c=d.classList.toggle("clamp");if(m)m.textContent=c?"More":"Less";if(!c)d.style.maxHeight="";else dvDescFit();play_("tick",{dir:1})}
$("dMore").addEventListener("click",dvDescToggle);
$("dDesc").addEventListener("click",dvDescToggle);
$("dPlay").addEventListener("click",BS.play.play);
$("dInspect").addEventListener("click",BS.inspect.openInspect);
$("dManual").addEventListener("click",()=>{BS.inspect.openInspect();setTimeout(()=>{if(S.mode==="inspect"){BS.reader.ispAdvance();setTimeout(BS.reader.openReader,700)}},150)});
$("dEmu").addEventListener("click",BS.launch.openEmulator);
$("dClose").addEventListener("click",()=>BS.notes.closeDetails());
$("launch").addEventListener("click",()=>{if($("lNote").classList.contains("on"))BS.launch.back()});
$("themeBtn").addEventListener("click",BS.qm.toggleCustomize);
$("setClose").addEventListener("click",BS.qm.closeCustomize);
$("settingsBtn").addEventListener("click",()=>Setup.open());
$("museumBtn").addEventListener("click",()=>BS.museumUi.openMuseum());
$("emptySetup").addEventListener("click",()=>Setup.open({wizard:true}));
S.rz=undefined;
addEventListener("resize",()=>{clearTimeout(S.rz);S.rz=setTimeout(()=>{if(!cur())return;BS.shelf.measure();BS.shelf.layout(true)},80)});
BS.overlays={SV,artCardEl,artCardOn,artCardPaint,artCardText,artCmd,dvDescFit,dvDescH,dvDescToggle,fmtPlay,gpuBack,homeStartCheck,loadHistory,openShotView,openTrailer,padActivate,padNav,padSet,panelScroll,showShot,svClose,svEl,svOrigin,svPaint,svShots,svStep,toast,toastAdd,toastDone,toastEnd,toastMine,toastMs,toastQ,toastShow,toastWork};
})();
