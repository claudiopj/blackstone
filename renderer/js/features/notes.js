(function(){
"use strict";
const BS=window.BS,S=BS.S;
const {$,ANDROID,api,app,play_}=BS.core;
const WN=()=>Array.isArray(window.BS_WHATSNEW)?window.BS_WHATSNEW:[];
const appVer=()=>S.cfgInfo&&S.cfgInfo.version||"";
const wnBase=v=>String(v||"").trim().replace(/^v/,"").replace(/[-.]test\.?\d+$/i,"");
function wnCmp(a,b){const P=v=>{const m=/^(\d+)(?:\.(\d+))?(?:\.(\d+))?(?:-([0-9A-Za-z.-]+))?/.exec(wnBase(v));return m?{n:[+m[1],+(m[2]||0),+(m[3]||0)],p:m[4]?m[4].split(".").map(x=>/^\d+$/.test(x)?+x:x):[]}:null};
  const x=P(a),y=P(b);if(!x||!y)return 0;for(let i=0;i<3;i++)if(x.n[i]!==y.n[i])return x.n[i]-y.n[i];
  if(!x.p.length||!y.p.length)return (x.p.length?-1:0)+(y.p.length?1:0);
  for(let i=0;i<Math.max(x.p.length,y.p.length);i++){const p=x.p[i],q=y.p[i];if(p===undefined)return -1;if(q===undefined)return 1;if(p===q)continue;
    if(typeof p==="number"&&typeof q==="number")return p-q;if(typeof p==="number")return -1;if(typeof q==="number")return 1;return p<q?-1:1}return 0}
const wnVer=e=>ANDROID?e.android:e.version;
const wnEntry=v=>WN().find(e=>wnVer(e)&&wnBase(wnVer(e))===wnBase(v))||null;
const wnSince=(from,to)=>WN().filter(e=>{const x=wnVer(e);return x&&wnCmp(x,to)<=0&&wnCmp(x,from)>0});
function mdBullets(md){return String(md||"").split(/\r?\n/).map(l=>/^\s*[-*•]\s+(.+)$/.exec(l)).filter(Boolean).map(m=>m[1].replace(/\[([^\]]+)\]\([^)]*\)/g,"$1").replace(/\*\*|__|`/g,"").replace(/<[^>]*>/g,"").trim()).filter(Boolean).map(s=>s.length>140?s.slice(0,137)+"…":s)}
const NOTE={el:null,btns:[],i:0,queue:[],t:0};
function noteShow(o){
  if(!o.tries&&(NOTE.title===o.title&&NOTE.el||NOTE.queue.some(q=>q.title===o.title)))return;
  if(NOTE.el||S.mode!=="browse"||(typeof BS.qm.qm!=="undefined"&&BS.qm.qm.open)||(window.BS_TOUR&&BS_TOUR.on())||BS.nav.sysBusy()||(window.BS_BUSY&&BS_BUSY())||document.querySelector("#setup.on, #settings.on")){o.tries=(o.tries||0)+1;if(o.tries<40){NOTE.queue.push(o);clearTimeout(NOTE.t);NOTE.t=setTimeout(noteNext,6000)}return}
  const el=document.createElement("div");el.className="note-card"+(o.wide?" wide":"")+(o.cls?" "+o.cls:"");el.setAttribute("role","dialog");el.setAttribute("aria-label",o.title);
  const add=(tag,cls,text)=>{const e=document.createElement(tag);e.className=cls;e.textContent=text;el.append(e);return e};
  add("div","nc-kick",o.kick);add("div","nc-title",o.title);if(o.sub)add("div","nc-sub",o.sub);
  if(o.items&&o.items.length){const ul=document.createElement("ul");ul.className="nc-list";o.items.forEach(t=>{const li=document.createElement("li");li.textContent=t;ul.append(li)});el.append(ul)}

  NOTE.body=null;if(typeof o.body==="function"){const bd=document.createElement("div");bd.className="nc-body";o.body(bd);el.append(bd);NOTE.body=bd}
  const row=document.createElement("div");row.className="nc-btns";el.append(row);

  if(o.scrollHint){const hn=document.createElement("div");hn.className="nc-hint";hn.innerHTML='<span class="nc-k" data-key="scroll"></span><span class="nc-hl"></span>';row.append(hn)}
  NOTE.btns=[o.primary,o.secondary].filter(Boolean).map(([label,run,key],i)=>{const b=document.createElement("button");b.type="button";b.className="btn"+(i===0?" primary":"")+(key==="back"?" nc-close":"");
    if(key){b.innerHTML=`<span class="nc-k" data-key="${key}"></span><span class="nc-bl"></span>`;b.querySelector(".nc-bl").textContent=label}else b.textContent=label;b.addEventListener("click",()=>noteClose(run));row.append(b);return b});

  if(typeof o.seen==="function")try{o.seen()}catch{}
  NOTE.el=el;NOTE.title=o.title;NOTE.i=0;S.mode="note";app.classList.add("note-open");app.append(el);noteKeys();noteLight();play_("panel");BS.padui.renderHints();requestAnimationFrame(()=>el.classList.add("on"))}
function noteKeys(){const el=NOTE.el;if(!el)return;const pad=BS.padui.showPad(),kb=!pad&&S.inputMode==="kbd"&&S.kbdEver;
  el.querySelectorAll(".nc-k[data-key]").forEach(s=>{const k=s.dataset.key;s.innerHTML=pad?(k==="scroll"?'<span class="g">↑↓</span>':BS.padui.glyph(k==="ok"?"x":"o")):kb?`<span class="g">${k==="ok"?"Enter":k==="back"?"Esc":"↑ ↓"}</span>`:""});
  const hl=el.querySelector(".nc-hl");if(hl)hl.textContent=pad||kb?"Scroll":"Scroll or swipe for more"}
function noteNext(){if(NOTE.el)return;const o=NOTE.queue.shift();if(o)noteShow(o)}
function noteLight(){NOTE.btns.forEach((b,i)=>b.classList.toggle("pad-focus",i===NOTE.i));const b=NOTE.btns[NOTE.i];if(b)try{b.focus({preventScroll:true})}catch{}}
function noteMove(d){if(NOTE.btns.length<2)return;NOTE.i=(NOTE.i+d+NOTE.btns.length)%NOTE.btns.length;noteLight();play_("tick",{dir:d})}
function notePick(){const b=NOTE.btns[NOTE.i];if(b)b.click()}
function noteScroll(dy,smooth){const b=NOTE.body;if(!b)return;try{b.scrollBy({top:dy,behavior:smooth&&!document.documentElement.classList.contains("reduce-motion")?"smooth":"auto"})}catch{b.scrollTop+=dy}}
function noteClose(run){const el=NOTE.el;if(!el)return;NOTE.el=null;NOTE.btns=[];NOTE.body=null;el.classList.remove("on");setTimeout(()=>el.remove(),260);S.mode="browse";app.classList.remove("note-open");BS.padui.renderHints();if(typeof run==="function")setTimeout(run,60);else BS.audio.sfx.back();
  if(NOTE.queue.length){clearTimeout(NOTE.t);NOTE.t=setTimeout(noteNext,900)}}
async function noteUpdate(r){if(!r||!r.newer||!r.latest)return;let seen="";try{seen=localStorage.getItem("updateSeen")||""}catch{}if(seen===r.latest)return;
  const hl=mdBullets(r.notes).slice(0,3),notes=()=>{if(window.Setup)Setup.open({page:"whatsnew"})};let can=false;try{const i=api.updateInfo&&!ANDROID?await api.updateInfo():null;can=!!(i&&i.support)}catch{}
  noteShow({seen:()=>{try{localStorage.setItem("updateSeen",r.latest)}catch{}},kick:"Update available",title:`Blackstone ${r.latest} is out`,sub:hl.length?"":can?"Update now downloads it and restarts into it. Your setup stays as it is.":"A new version is ready to download.",items:hl,
    primary:can?["Update now",()=>updNow()]:["See what's new",notes],secondary:can?["What's new",notes]:["Later",null]})}
function updNow(){Promise.resolve(api.updateStart()).then(s=>{if(s&&s.state==="error")BS.overlays.toast(s.error||"Couldn't start the update");else if(s&&s.state==="downloading")BS.overlays.toast(`Downloading Blackstone ${s.version}… Settings → System shows how far it is.`)}).catch(e=>BS.overlays.toast(e.message||String(e)))}
if(api&&api.onUpdateState&&!ANDROID)api.onUpdateState(s=>{if(!s)return;
  if(s.state==="ready")noteShow({kick:"Update ready",title:`Blackstone ${s.version} is ready`,sub:s.selfRestart===false?"Blackstone closes and updates itself. Start it again from Steam afterwards. Your settings and games stay as they are.":"Blackstone closes, updates itself and opens again. Your settings and games stay as they are.",
    primary:[s.selfRestart===false?"Close to update":"Restart to update",()=>Promise.resolve(api.updateInstall()).catch(e=>BS.overlays.toast(e.message||String(e)))],secondary:["Later",null]});
  else if(s.state==="error"&&s.error&&!(window.Settings&&Settings.isOpen&&Settings.isOpen()))BS.overlays.toast(s.error)});
function wnCheck(n=0){if(!S.cfgInfo||!S.cfgInfo.config){if(n<20)setTimeout(()=>wnCheck(n+1),1500);return}const v=appVer(),ui=S.cfgInfo.config.ui;if(!v||ui.lastSeenVersion===v)return;
  if(!/\d/.test(v))return; const first=!S.cfgInfo.config.setupDone;if(first){BS.preview.uiSet("lastSeenVersion",v);return}

  const prev=ui.lastSeenVersion||"";let L=prev&&wnBase(prev)!==wnBase(v)?wnSince(prev,v):[];if(!L.length){const e=wnEntry(v);if(e)L=[e]}
  if(!L.length){BS.preview.uiSet("lastSeenVersion",v);return}

  noteShow({seen:()=>BS.preview.uiSet("lastSeenVersion",v),wide:true,kick:"Updated",title:`Blackstone ${wnBase(v)}`,primary:["Read the patch notes",()=>wnRead(L),"ok"],secondary:["Close",null,"back"]})}
function wnRead(L){if(!L||!L.length)return;const os=window.bsPlatform&&bsPlatform.os||"windows",mine=os==="android"?/^android|\bandroid\b/i:os==="linux"?/^linux|\blinux\b/i:/^windows/i;
  noteShow({wide:true,cls:"pnotes",kick:"Patch notes",title:`Blackstone ${wnVer(L[0])}`+(L.length>1?` and ${L.length-1} earlier`:""),primary:["Close",null,"back"],scrollHint:true,body:bd=>{let h="";
    for(const e of L){if(L.length>1)h+=`<div class="pn-ver">Blackstone ${BS.qm.qsEsc(wnVer(e))}${e.date?" · "+BS.qm.qsEsc(e.date):""}</div>`;h+=`<div class="pn-lead">${BS.qm.qsEsc(e.title||"")}</div>`;
      for(const s of e.sections||[]){const all=!/^(windows|android|linux)/i.test(s.h); if(!(all||mine.test(s.h))||!(s.items||[]).length)continue;
        if(!/^everywhere/i.test(s.h))h+=`<div class="pn-h">${BS.qm.qsEsc(s.h)}</div>`;h+=`<ul class="pn-list">${s.items.map(([t,m])=>`<li><b>${BS.qm.qsEsc(t)}</b>${m?`<span>${BS.qm.qsEsc(m)}</span>`:""}</li>`).join("")}</ul>`}}
    bd.innerHTML=h}})}
setTimeout(()=>wnCheck(),5000);
function pvGuard(){if(!S.PV)return;const held=(!!S.PV.held&&S.mode==="achv")||S.mode==="shot";  if(S.PV.key&&!held&&(S.mode!=="details"||document.querySelector("#setup.on, #settings.on")))BS.preview.pvStop();if(S.PV.bkey&&!held&&S.mode!=="browse")BS.preview.pvBackStop()}
addEventListener("blur",()=>{if(S.PV.yt&&api.previewYtMove)api.previewYtMove(null,false)});
addEventListener("focus",()=>{if(S.PV.yt&&api.previewYtMove&&S.mode!=="shot"){const rc=BS.preview.pvRect();api.previewYtMove(rc,!!rc)}});
function closeDetails(silent){if(S.mode!=="details")return;BS.details2.dvFullStop();BS.preview.dMenuClose(true);BS.preview.ASND.on=null;BS.preview.BOX.user=null;BS.details2.dv.fg="";if(BS.preview.BOX.on||BS.preview.BOX.a){BS.preview.boxSoundOff();if(BS.preview.BOX.a){BS.preview.BOX.a.removeAttribute("src");try{BS.preview.BOX.a.load()}catch{}}} BS.preview.pvStop();app.classList.remove("pv-on");BS.overlays.padSet($("details"),null);S.mode="browse";BS.artcache.applyRotation();app.classList.remove("details-open");$("details").setAttribute("aria-hidden","true");BS.padui.renderHints();if(!silent)BS.audio.sfx.back()}
BS.notes={NOTE,WN,appVer,closeDetails,mdBullets,noteClose,noteKeys,noteLight,noteMove,noteNext,notePick,noteScroll,noteShow,noteUpdate,pvGuard,updNow,wnBase,wnCheck,wnCmp,wnEntry,wnRead,wnSince,wnVer};
})();
