(function(){
"use strict";
const BSS=window.BSS,ST=BSS.S;
const {api,clone,errMsg,esc,gp,shelf,svg}=BSS.core;
const MEDIA_WORD=id=>BSS.shelf.isFloppySys(id)?"Floppy disk":isCartSys(id)?"Cartridge":id==="psp"?"UMD":"Disc",isCartSys=id=>id==="sw"||id==="sw2"||id==="n3ds"||BSS.shelf.sysMedia(id).kind==="cart";
const partWord=(base)=>new Proxy(base,{get:(t,k)=>k==="disc"?MEDIA_WORD(ST.studio&&ST.studio.sys):t[k]});
const PARTS=["front","back","spine","disc"],PARTS_PC=["front","back","spine","disc","logo"],PART_N=partWord({front:"Front",back:"Back",spine:"Spine",disc:"Disc",logo:"Logo"}),PART_L=partWord({front:"Front cover",back:"Back cover",spine:"Spine",disc:"Disc",logo:"Logo"});
const REGS=[["usa","USA"],["eur","Europe"],["jpn","Japan"]],REG_S={usa:"USA",eur:"EUR",jpn:"JPN",world:"World"};
const PRESETS=[["authentic","Authentic","Real scans of the original box and disc for every game"],["hd","Sharpest HD","The highest-resolution art for every game, clean and crisp"],["region","Region","Every game in one region's version"],["special","Special editions","Collector's and limited cases where a game had one, else authentic"],["sets","Complete sets","Front, back, spine and disc from one release, where a game has them"],["mix","Your mix","Choose a look per part below, or per game"]];
const SREGS=[["usa","USA"],["eur","Europe"],["jpn","Japan"],["hd","HD"]],SET_I=()=>PRESETS.findIndex(p=>p[0]==="sets");
const PP_LOOKS=["authentic","hd","region:usa","region:eur","region:jpn","special"];
const SRC_N={made:"Blackstone, from the cover",launchbox:"LaunchBox",libretro:"libretro",gametdb:"GameTDB",steam:"Steam",steamgriddb:"SteamGridDB",screenscraper:"ScreenScraper",current:"your current file",earlier:"an earlier pick"},KIND_N={scan:"scan",clean:"clean",hd:"HQ"};
const FILTERS=[["all","All"],["nocover","No cover"],["missing","Missing a part"],["low","Low-res"],["locked","Your picks"]];
const PICON={front:'<rect x="3.5" y="1.5" width="9" height="13" rx="1.3"/>',back:'<rect x="3.5" y="1.5" width="9" height="13" rx="1.3"/><path d="M5.6 5h4.8M5.6 8h4.8M5.6 11h3"/>',spine:'<rect x="6" y="1.5" width="4" height="13" rx="1"/>',disc:'<circle cx="8" cy="8" r="6.4"/><circle cx="8" cy="8" r="1.5"/>',logo:'<path d="M2.2 5.2h11.6M4.2 8h7.6M6 10.8h4"/><path d="M2.2 12.8h11.6"/>',cart:'<rect x="2.5" y="3" width="11" height="10" rx="1.2"/><path d="M5 6h6v3.5H5z"/>',floppy:'<path d="M2.5 2.5h9.5l1.5 1.5v9.5h-11z"/><path d="M5 2.5v3.5h5V2.5M4.5 13.5V9h7v4.5"/>'};
const partIcon=(p,sys)=>`<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round">${PICON[p==="disc"&&BSS.shelf.isFloppySys(sys)?"floppy":p==="disc"&&isCartSys(sys)?"cart":p]}</svg>`;
const SL_MARK={"":"✓",lo:"!",miss:"×",lk:"•","miss lk":"×"},SL_WORD={"":"have it",lo:"low-res",miss:"missing",lk:"your pick","miss lk":"missing"};
const LOCK_SVG='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"><rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/></svg>';
function lookName(l,short){if(!l||l==="shelf")return "Shelf style";if(l==="authentic")return "Authentic";if(l==="hd")return short?"HD":"HD";if(l==="special")return short?"Special":"Special ed.";if(l==="exact")return short?"picked":"Exact pick";
if(String(l).startsWith("region:")){const r=REG_S[l.slice(7)]||l.slice(7).toUpperCase();return short?r:"Region: "+r}return String(l)}
function styleLook(st,part){st=st||{};if(st.preset==="sets")return st.setsHd?"hd":"region:"+(st.region||"usa");if(st.preset==="mix")return (st.parts&&st.parts[part])||"authentic";if(st.preset==="region")return "region:"+(st.region||"usa");return st.preset||"authentic"}
function styleName(st){st=st||{};if(st.preset==="sets")return "Complete sets · "+(st.setsHd?"HD":REG_S[st.region||"usa"]||"USA");if(st.preset==="region")return "Region · "+(REG_S[st.region||"usa"]||"USA");if(st.preset==="mix")return "Your mix";return (PRESETS.find(p=>p[0]===st.preset)||PRESETS[0])[1]}
const scoreKey=l=>l==="hd"?"hd":String(l||"").startsWith("region")?"region":l==="special"?"special":"authentic";
const ck=(sys,file,part)=>sys+"|"+String(file||"").toLowerCase()+"|"+part;
const isPcSys=sys=>sys==="pc"||sys==="custom";
const ckP=st=>st&&st.pcId?("pc|"+st.pcId+"|"+st.part).toLowerCase():ck(st.sys,st.file,st.part);
const partsOf=st=>PARTS_PC;
ST.sDirect=0;
ST.sViewK="";
ST.studio=null;
ST.stack=[];
ST.sRet=0;
ST.sInfo=null;
ST.sInfoBusy=false;
ST.sGames={};
ST.sCands={};
ST.sJobs={};
ST.jobSys={};
ST.sBusy={};
ST.sEls={};
ST.sGeo=null;
ST.sSig="";
ST.styleT=0;;
const conOf=sys=>ST.sInfo&&ST.sInfo.consoles.find(c=>c.id===sys)||null;
const conName2=sys=>(conOf(sys)||{}).name||BSS.accounts.conName(sys);
const gameOf=(sys,file)=>{const e=ST.sGames[sys];if(!e||!e.list)return null;const f=String(file||"").toLowerCase();return e.list.find(g=>String(g.file).toLowerCase()===f)||null};
const kindOfSys=sys=>sys==="custom"?"custom":"pc";
const gameOfP=st=>st&&st.pcId?{file:st.pcId,title:st.title||"",art:st.art||{},lock:{}}:gameOf(st.sys,st.file);
const isPcOpen=st=>!!(st&&(st.pcId||isPcSys(st.sys)));
const pcApiOf=st=>{const o={};const sys=st&&(st.pcId||isPcSys(st.sys)?"pc":st.sys);if(sys==="pc")o.systemId="pc";else o.systemId=sys;const id=st.pcId||st.file;if(st.pcId)o.pcId=st.pcId;else if(isPcSys(st.sys))o.pcId=id;o.file=id;return o};
const lockOf=(g,p)=>g&&g.lock&&g.lock[p]||null;
const isFrozen=g=>!!(g&&g.frozen);
const isLocked=g=>!!(g&&(g.frozen||g.lock&&PARTS.some(p=>g.lock[p])));
const seen=new Set();
function imgEl(src){const im=new Image();im.decoding="async";im.alt="";im.draggable=false;
if(seen.has(src)){im.src=src;im.className="on now";return im}
im.src=src;const ok=()=>{if(seen.size>3000)seen.clear();seen.add(src);im.classList.add("on");stopWait(im.parentNode)};
if(im.decode)im.decode().then(ok,()=>im.classList.add("bad"));else im.onload=ok;return im}
function slot(el,src,ph){if(el._u===src&&el._p===ph)return;el._u=src;el._p=ph;el.innerHTML=ph||"";if(src){const im=imgEl(src);el.append(im);if(im.classList.contains("on"))stopWait(el)}}
function stopWait(el){const w=el&&el.querySelector(".bsa-ph.wait");if(w)w.classList.remove("wait")}
const phTitle=(t,cls)=>`<div class="bsa-ph${cls?" "+cls:""}"><span>${esc(t||"")}</span></div>`;
function loadStudio(){if(!api.artStudio||ST.sInfoBusy)return;ST.sInfoBusy=true;
Promise.resolve(api.artStudio()).then(r=>{ST.sInfo={consoles:Array.isArray(r&&r.consoles)?r.consoles:[],looks:(r&&r.looks)||[]};

  ST.sInfo.consoles.forEach(c=>{const j=c.job;if(!j||!j.jobId)return;ST.jobSys[j.jobId]=c.id;ST.latestJob[c.id]=j.jobId;const have=ST.sJobs[j.jobId];if(!have||(have.state==="run"&&(have.done||0)<=(j.done||0)))ST.sJobs[j.jobId]={id:j.jobId,label:j.label,done:j.done||0,total:j.total||0,state:"run"}});paintJob()}).catch(e=>{ST.sInfo=ST.sInfo||{consoles:[],looks:[],err:errMsg(e)}}).finally(()=>{ST.sInfoBusy=false;if(ST.isOpen)BSS.engine.bump()})}
function loadGames(sys,quiet){let e=ST.sGames[sys];if(e&&e.busy)return e.busy;if(!e)e=ST.sGames[sys]={list:null};const first=!e.list;if(first)quiet=false;
if(sys==="pc"||sys==="custom"){const k=kindOfSys(sys);
  if(e._seed){e.list=null;delete e._seed}
  const late=new Promise((_,no)=>setTimeout(()=>no(new Error("Blackstone took too long to list them")),20000));
  e.busy=Promise.race([Promise.resolve(api.artGames({kind:k})),late]).then(l=>{e.list=Array.isArray(l)?l:[];e.err=null;e.errAt=0;e.stale=false;delete e._seed;e.ver=(e.ver||0)+1}).catch(x=>{e.err=errMsg(x);e.errAt=Date.now();if(!first)e.list=e.list||[];else ST.sGames[sys]={list:null,err:null,errAt:0,stale:false,ver:0}}).finally(()=>{e.busy=null;if(ST.isOpen&&ST.studio&&ST.studio.sys===sys){if(ST.studio.v==="games"&&!quiet)ST.sSig="";BSS.engine.bump()}});return e.busy}
const late=new Promise((_,no)=>setTimeout(()=>no(new Error("Blackstone took too long to list them")),20000));
e.busy=Promise.race([Promise.resolve(api.artGames({systemId:sys})),late]).then(l=>{e.list=Array.isArray(l)?l:[];e.err=null;e.errAt=0;e.stale=false;e.ver=(e.ver||0)+1}).catch(x=>{e.err=errMsg(x);e.errAt=Date.now();if(!first)e.list=e.list||[];else setTimeout(()=>{if(ST.isOpen&&ST.studio&&ST.studio.sys===sys&&ST.sGames[sys]===e&&!e.list)loadGames(sys)},5000)})

  .finally(()=>{e.busy=null;if(ST.isOpen&&ST.studio&&ST.studio.sys===sys){if(ST.studio.v==="games"&&!quiet)ST.sSig="";BSS.engine.bump()}});return e.busy}
ST.candAsk="";;
function loadCands(sys,file,part,force){const k=ckP({sys,file,part,pcId:isPcSys(sys)?file:null});let c=ST.sCands[k];if(c&&(c.busy||(c.list&&!force&&(!c.list.some(x=>!x.thumb&&!x.failed)||(k===ST.candAsk&&!c.list.some(x=>x.stopped&&!x.thumb))))))return;if(!c)c=ST.sCands[k]={list:null};
ST.candAsk=k;
c.busy=Promise.resolve(api.artCandidates({systemId:isPcSys(sys)?"pc":sys,file,part,pcId:isPcSys(sys)?file:undefined,fresh:!!force})).then(r=>{c.list=Array.isArray(r&&r.list)?r.list:[];c.pending=!!(r&&r.pending);c.gen=(c.gen||0)+1;c.note=r&&r.index==="missing"?"noindex":r&&r.index==="preparing"?"preparing":(r&&r.note)||"";c.err=null;sortCands(c,sys,file,part)}).catch(x=>{if(ST.candAsk===k)ST.candAsk="";c.err=errMsg(x);c.list=c.list||[];c.sorted=c.sorted||[]})

  .finally(()=>{c.busy=null;const early=c.early;c.early=null;if(early)early.forEach(onCand);if(ST.isOpen&&ST.studio&&ST.studio.v==="pick")BSS.engine.bump()})}
function partLook(sys,g,part){const l=lockOf(g,part);if(l&&l.look&&l.look!=="exact")return l.look;return styleLook((conOf(sys)||{}).style,part)}
function sortCands(c,sys,file,part){const g=gameOf(sys,file),k=scoreKey(partLook(sys,g,part));c.look=partLook(sys,g,part);
c.sorted=c.list.map((x,i)=>[x,i]).sort((a,b)=>((b[0].score&&b[0].score[k])||0)-((a[0].score&&a[0].score[k])||0)||a[1]-b[1]).map(z=>z[0]);
c.max=Math.max(1,...c.list.map(x=>(x.score&&x.score[k])||0))}
function studioLoad(){const st=ST.studio;if(!st)return;if(BSS.manual.MV[st.v]){BSS.manual.msLoad(st);return}if(!ST.sInfo)loadStudio();
const e=ST.sGames[st.sys];if(!e||(!e.list&&!e.busy&&!(e.err&&Date.now()-e.errAt<5000))||e.stale)loadGames(st.sys,!!(e&&e.list));
if(st.v==="pick")loadCands(st.sys,st.file,st.part)}
ST.candQ=new Map();
ST.candRaf=0;;
function onCand(e){if(!e||!e.part)return;if(e.set){BSS.artpick.onSetCand(e);return}const c=ST.sCands[ck(e.systemId,e.file,e.part)];if(!c)return;if(!c.list){if(c.busy)(c.early=c.early||[]).push(e);return}
const here0=ST.isOpen&&ST.studio&&ST.studio.v==="pick"&&ck(ST.studio.sys,ST.studio.file,ST.studio.part)===ck(e.systemId,e.file,e.part);

if(e.listDone){c.pending=false;if(here0)BSS.engine.bump();return}
let x=c.list.find(z=>z.key===e.key);

if(!x&&e.cand&&!e.failed&&!e.dup){x=e.cand;const curX=here0&&ST.studio.view!=="sets"&&ST.studio.i>=0?BSS.artpick.pkList(ST.studio,c)[ST.studio.i]:null;c.list.push(x);
  if(c.sorted){let j=c.sorted.length;if(e.late){const k=scoreKey(c.look),s=(x.score&&x.score[k])||0,q=c.sorted.findIndex(z=>((z.score&&z.score[k])||0)<s);if(q>=0)j=q;c.max=Math.max(c.max||1,s)}c.sorted.splice(j,0,x)}
  c._fsrc=null;
  if(curX){const n=BSS.artpick.pkList(ST.studio,c).indexOf(curX);if(n>=0)ST.studio.i=n}
  if(here0)BSS.engine.bump();return}
if(!x)return;
const here=ST.isOpen&&ST.studio&&ST.studio.v==="pick"&&ck(ST.studio.sys,ST.studio.file,ST.studio.part)===ck(e.systemId,e.file,e.part);

if(e.dup){c.list.splice(c.list.indexOf(x),1);const j=c.sorted?c.sorted.indexOf(x):-1;if(j>=0){c.sorted.splice(j,1);if(here&&ST.studio.i>j)ST.studio.i--}if(x.inUse){const t=c.list.find(z=>z.key===e.dup);if(t)t.inUse=true}if(here)BSS.engine.bump();return}

if(e.cancelled)x.stopped=true;

else if(e.failed){const k=c.list.indexOf(x);c.list.splice(k,1);c.lost=(c.lost||0)+1;const j=c.sorted?c.sorted.indexOf(x):-1;if(j>=0){c.sorted.splice(j,1);if(here&&ST.studio.i>j)ST.studio.i--}if(here)BSS.engine.bump();return}if("inUse" in e)x.inUse=!!e.inUse;if(e.score)x.score=e.score;
if(e.thumb)x.thumb=e.thumb;if(e.w)x.w=e.w;if(e.h)x.h=e.h;
if(here){ST.candQ.set(x.key,x);if(!ST.candRaf)ST.candRaf=requestAnimationFrame(()=>{ST.candRaf=0;const L=[...ST.candQ.values()];ST.candQ.clear();if(!ST.studio||ST.studio.v!=="pick")return;L.forEach(BSS.artpick.patchCard);BSS.ui.render()})}}
ST.jobBumpT=0;;
const jobOwner=e=>e.systemId?(ST.jobSys[e.id]=e.systemId):ST.jobSys[e.id]||null;
ST.latestJob={};;
const userStop=new Set();
function onJob(e){if(!e||!e.id)return;if(e.kind==="game"){onGameJob(e);return}const sys=jobOwner(e);

if(e.state==="cancelled"&&!userStop.has(e.id)&&sys&&(ST.latestJob[sys]&&ST.latestJob[sys]!==e.id||ST.styleBusy[sys]||Object.values(ST.sJobs).some(j=>j.id!==e.id&&ST.jobSys[j.id]===sys&&j.state==="run"))){
  delete ST.sJobs[e.id];paintJob();return}
if(e.state==="run"&&sys&&!ST.latestJob[sys])ST.latestJob[sys]=e.id;
ST.sJobs[e.id]=e;
if(e.state!=="run"){userStop.delete(e.id);if(sys&&ST.latestJob[sys]===e.id)delete ST.latestJob[sys];if(sys&&ST.sGames[sys])ST.sGames[sys].stale=true;const me=e;setTimeout(()=>{if(ST.sJobs[me.id]===me){delete ST.sJobs[me.id];paintJob()}},me.state==="done"?3500:2000);
  if(ST.isOpen){BSS.ui.toast(e.state==="done"?`${e.label||"Re-fetch"}: done${e.msg?" · "+e.msg:""}`:e.state==="cancelled"?`${e.label||"Re-fetch"}: stopped`:`${e.label||"Re-fetch"} stopped: ${e.msg||"something went wrong"}`);
    if(sys&&ST.studio&&ST.studio.sys===sys)loadGames(sys,true);ST.sInfoBusy=false;loadStudio()}}

paintJob();if(ST.isOpen&&(ST.studio||onArt())&&!ST.jobBumpT)ST.jobBumpT=setTimeout(()=>{ST.jobBumpT=0;if(ST.isOpen&&(ST.studio||onArt()))BSS.engine.bump()},300)}
const onArt=()=>!ST.results&&!!ST.SECTIONS[ST.secI]&&ST.SECTIONS[ST.secI].id==="art";
const conJob=sys=>{const j=ST.latestJob[sys]&&ST.sJobs[ST.latestJob[sys]];return j&&j.state==="run"?j:null};
function jobNow(){const L=Object.values(ST.sJobs).filter(j=>{const o=ST.jobSys[j.id];return !o||!ST.latestJob[o]||ST.latestJob[o]===j.id||j.state!=="run"});if(!L.length)return null;
const mine=ST.studio&&L.filter(j=>ST.jobSys[j.id]===ST.studio.sys);return (mine&&mine.find(j=>j.state==="run"))||L.find(j=>j.state==="run")||(mine&&mine[0])||L[0]}
function conJobText(sys){const j=conJob(sys);return j?`Re-fetching · ${j.done||0} of ${j.total||"…"}`:""}
function paintJob(){const el=ST.E.job;if(!el)return;const j=ST.isOpen&&(ST.studio||onArt())?jobNow():null;el.classList.toggle("on",!!j);if(!j)return;
const t=`${j.label||"Re-fetching"} · ${j.state==="run"?`${j.done||0} of ${j.total||"…"}`:j.state==="done"?"done":j.state==="cancelled"?"stopped":"failed"}`;
if(el._t!==t){el._t=t;el.querySelector(".t").textContent=t}el.classList.toggle("end",j.state!=="run");
el.querySelector(".bar i").style.transform=`scaleX(${j.total?Math.min(1,(j.done||0)/j.total):0})`;el._id=j.id}
ST.lbRef=null;
ST.lbRefInfo=null;
ST.lbRefAsked=false;;
if(api.onArtIndex)api.onArtIndex(p=>{if(!p||typeof p!=="object")return;if(ST.lbRef)ST.lbRef=p;if(ST.isOpen&&onArt())BSS.engine.bump()});
const mb=b=>b>0?(b/1048576).toFixed(b<10485760?1:0):"0";
function refText(){if(ST.lbRef){const p=ST.lbRef;return p.phase==="download"?(p.total?`Downloading… ${mb(p.got)} of ${mb(p.total)} MB · ${p.pct||0}%`:`Downloading… ${mb(p.got)} MB`):p.phase==="unpack"?"Unpacking the database…":p.phase==="read"?`Reading the database… ${p.pct||0}%`:p.phase==="split"?"Finishing…":"Starting…"}
if(!ST.lbRefAsked&&api.artIndexInfo){ST.lbRefAsked=true;Promise.resolve(api.artIndexInfo()).then(r=>{ST.lbRefInfo=r||{};if(ST.isOpen)BSS.engine.bump()}).catch(()=>{ST.lbRefInfo={}})}
const i=ST.lbRefInfo;return !i?"":i.at?`Last built ${BSS.ui.when(i.at)}${i.bytes?` · index ${mb(i.bytes)} MB`:""}`:"Not built yet"}
async function refreshIndex(){if(!api.artRefreshIndex)return;if(ST.lbRef){try{await api.artRefreshCancel()}catch(e){BSS.ui.toast(errMsg(e))}return}
ST.lbRef={phase:"start"};BSS.ui.toast("Refreshing the art database (about 110 MB)…");BSS.engine.bump();
try{ST.lbRefInfo=await api.artRefreshIndex()||ST.lbRefInfo;BSS.ui.toast("Art database refreshed");Object.values(ST.sCands).forEach(c=>c.dirty=true)}
catch(e){const m=errMsg(e);BSS.ui.toast(/cancel|stopped/i.test(m)?"Refresh stopped · the old database is still in use":m);if(!/cancel|stopped/i.test(m))BSS.engine.play("error")}
ST.lbRef=null;BSS.engine.bump()}
ST.sIndexBusy=false;;
async function buildIndex(st){if(ST.sIndexBusy||!api.artBuildIndex)return;ST.sIndexBusy=true;ST.sSig="";BSS.ui.toast("Building the LaunchBox index (one time, about 110 MB)…");BSS.engine.bump();
try{await api.artBuildIndex();BSS.ui.toast("LaunchBox index ready");Object.values(ST.sCands).forEach(c=>c.dirty=true);if(ST.studio&&ST.studio.v==="pick")loadCands(ST.studio.sys,ST.studio.file,ST.studio.part,true)}catch(e){BSS.ui.toast(errMsg(e));BSS.engine.play("error")}
ST.sIndexBusy=false;ST.sSig="";BSS.engine.bump()}
async function cancelJob(id){if(id&&ST.sJobs[id]&&ST.sJobs[id].man){try{await api.manualCancel({jobId:id})}catch(e){BSS.ui.toast(errMsg(e))}return}
if(!id||!api.artCancel)return;userStop.add(id);try{await api.artCancel({jobId:id})}catch(e){BSS.ui.toast(errMsg(e))}}
function artNoCover(){if(!ST.sInfo){if(api.artStudio&&ST.isOpen)loadStudio();return 0}return ST.sInfo.consoles.reduce((a,c)=>a+(c.noCover||0),0)}
function artSummary(){if(!api.artStudio)return "";if(!ST.sInfo){loadStudio();return ""}const C=ST.sInfo.consoles,t=C.reduce((a,c)=>a+(c.total||0),0),n=artNoCover();
return !t?"":n?`${t-n} of ${t} games have a cover · ${n} without`:`All ${t} games have a cover`}
function studioRows(){if(!api.artStudio)return [];
if(!ST.sInfo)return [{t:"action",label:"Loading your consoles…",btn:"",info:"Art Studio: how each console's box art looks.",run:()=>{},ns:true,dim:true}];
if(ST.sInfo.err&&!ST.sInfo.consoles.length)return [{t:"action",label:"Couldn't load the Art Studio",btn:"Try again",info:ST.sInfo.err,run:()=>{ST.sInfo=null;loadStudio()},ns:true}];
if(!ST.sInfo.consoles.length)return [{t:"action",label:"No games on any shelf yet",btn:"",info:"Add a games folder for a console (Consoles) and it shows up here.",run:()=>{},ns:true,dim:true}];
return ST.sInfo.consoles.map(c=>({t:"action",label:c.name,btn:c.noCover?`${c.noCover} without a cover`:`${c.total} game${c.total===1?"":"s"}`,warnBtn:()=>c.noCover>0,ns:true,keys:"art studio box art covers style look region hd special edition disc spine "+c.name,
  info:`Pick how ${c.name}'s box art looks (authentic scans, sharpest HD, one region or special editions), then fine-tune any game.`+(c.locked?` ${c.locked} game${c.locked===1?" has":"s have"} a mix of ${c.locked===1?"its":"their"} own.`:""),
  sys:c.id,sub:()=>({text:conJobText(c.id)||(styleName(c.style)+(c.locked?` · ${c.locked} with picks or locked`:"")),cls:conJob(c.id)?"warn":""}),run:()=>studioOpen({v:"games",sys:c.id})}))}
function studioOpen(v,reset){if((v.sys==="pc"||v.sys==="custom")&&v.file&&!v.pcId)v.pcId=v.file;if(ST.edit)BSS.engine.cancelEdit();ST.grab=null;ST.artAcct=null;if(!ST.studio||reset){if(!ST.studio)ST.sRet=ST.rowI;ST.stack=[]}else ST.stack.push(ST.studio);
ST.studio=Object.assign({i:0,y:0},v);ST.focus="page";ST.infoOpen=false;ST.sSig="";BSS.engine.play("open");studioLoad();BSS.ui.render()}
function studioBack(){if(ST.sDirect&&ST.studio===ST.sDirect){ST.sDirect=0;BSS.shelf.close();return}BSS.engine.play("back");const was=ST.studio;if(ST.stack.length){ST.studio=ST.stack.pop();
  if(ST.studio.v==="mgames"&&was.file){const k=BSS.manual.mgList(ST.studio).findIndex(g=>String(g.file).toLowerCase()===String(was.file).toLowerCase());if(k>=0){ST.studio.i=k;ST.studio.zone="grid";ST.studio.reveal=true}}
  if(ST.studio.v==="games"&&was.file){const L=gamesList(ST.studio),k=L.findIndex(g=>String(g.file).toLowerCase()===String(was.file).toLowerCase());if(k>=0){ST.studio.i=k;ST.studio.zone="grid";ST.studio.reveal=true}}
  ST.sSig="";studioLoad();BSS.ui.render();return}
ST.studio=null;ST.sSig="";ST.rowI=ST.sRet;if(ST.sRet<0){ST.rowI=Math.max(0,BSS.engine.rowsOf(BSS.engine.sec()).findIndex(r=>r.sys===was.sys))}BSS.ui.render()}
function studioClear(){ST.studio=null;ST.stack=[];ST.sSig="";ST.sViewK=""}
ST.artAcct=null;;
function acctFromArt(st,svc){const keep={studio:st,stack:ST.stack.slice(),sRet: ST.sRet,secI: ST.secI,rowI: ST.rowI,sub: ST.sub,subRet: ST.subRet,sg:BSS.artpick.sgAsk(),key:gp("keys.steamgriddb"),ss:BSS.artpick.ssAsk(),ssUser:gp("keys.ssUser")};BSS.shelf.route(svc);
if(!ST.sub||ST.sub.kind!=="svc"){({secI: ST.secI,rowI: ST.rowI,sub: ST.sub,subRet: ST.subRet}=keep);ST.studio=keep.studio;ST.stack=keep.stack;ST.sRet=keep.sRet;ST.sSig="";return}
ST.artAcct=Object.assign(keep,{page:ST.sub});BSS.engine.play("open");BSS.ui.render()}
function artBackTo(){const a=ST.artAcct;ST.artAcct=null;BSS.engine.secDrop();({secI: ST.secI,rowI: ST.rowI,sub: ST.sub,subRet: ST.subRet}=a);ST.grab=null;ST.focus="page";
ST.studio=a.studio;ST.stack=a.stack;ST.sRet=a.sRet;ST.sSig="";ST.sViewK="";const st=ST.studio;

const ssNew=a.ss!==BSS.artpick.ssAsk()||a.ssUser!==gp("keys.ssUser"),c=ST.sCands[ck(st.sys,st.file,ssNew?st.part:"front")];
if(!c||(!ssNew&&(st.part!=="front"||(a.sg===BSS.artpick.sgAsk()&&a.key===gp("keys.steamgriddb")))))return;
if(c.busy){c.dirty=true;return}
c.list=null;Promise.resolve(BSS.engine.save()).catch(()=>{}).then(()=>{loadCands(st.sys,st.file,ssNew?st.part:"front",true);if(ST.isOpen)BSS.engine.bump()})}
function fadeFix(el){if(!el||!ST.E.stage)return;const r=el.getBoundingClientRect(),s=ST.E.stage.getBoundingClientRect(),k=el.offsetWidth?r.width/el.offsetWidth:1,sc=s.width/(parseFloat(ST.E.stage.style.width)||s.width);if(!k||!sc)return;
const f=v=>(v/k).toFixed(1),st=el.style;st.setProperty("--fx",f(r.left-s.left));st.setProperty("--fy0",f(r.top-s.top));st.setProperty("--fy1",f(r.bottom-s.top-34*k));st.setProperty("--fw",f(s.width));st.setProperty("--fh",f(s.height))}
function geo(){if(!ST.sGeo){ST.sGeo={w:ST.E.bsa.clientWidth,h:ST.E.bsa.clientHeight}}return ST.sGeo}
function gamesList(st){const e=ST.sGames[st.sys],L=e&&e.list||[],f=st.filter||"all";if(f==="all")return L;
return L.filter(g=>f==="nocover"?!(g.art&&g.art.front):f==="missing"?PARTS.some(p=>!(g.art&&g.art[p])):f==="low"?PARTS.some(p=>g.art&&g.art[p]&&g.low&&g.low[p]):f==="locked"?isLocked(g):true)}
const fCount=(st,f)=>gamesList({sys:st.sys,filter:f}).length;
const GI_H=54;
function gGeo(){const G0=geo(),gap=18,top=104,cols=Math.max(3,Math.floor((G0.w+gap)/(176+gap))),tw=(G0.w-gap*(cols-1))/cols,cvH=Math.round((tw-20)*10/7),th=cvH+106;return {cols,tw,gap,cvH,th,rowH:th+20,top,vpH:G0.h-top-GI_H}}
function gTop(st){const f=st.filter||"all",fix=(f==="nocover"||f==="missing")&&!!api.downloadCovers&&fCount(st,f)>0;return FILTERS.map(([k,l])=>({k:"f",f:k,l})).concat(fix?[{k:"fix"}]:[],[{k:"style"}])}
function gFix(){studioClear();ST.sub=null;ST.focus="page";BSS.shelf.inMore("art-get");BSS.engine.play("open");BSS.ui.render()}
function gamesBuild(st){const c=conOf(st.sys),e=ST.sGames[st.sys],T=gTop(st),mw=MEDIA_WORD(st.sys);
ST.E.bsa.innerHTML=`<div class="bsa-top"><div class="bsa-pills">${T.map((x,j)=>x.k==="f"?`<div class="bsa-pill" data-t="${j}">${esc(x.l)} <span class="c">${fCount(st,x.f)}</span></div>`:x.k==="fix"?`<span class="bsa-sp"></span><div class="bsa-pill fix" data-t="${j}">${svg("art")}<span>Download missing art</span></div>`:`${T.some(y=>y.k==="fix")?"":'<span class="bsa-sp"></span>'}<div class="bsa-pill sty" data-t="${j}">${svg("art")}<span>Shelf style · <b>${esc(styleName(c&&c.style))}</b></span></div>`).join("")}</div>
  <div class="bsa-legend"><span class="pk">${PARTS.map(p=>`<em>${partIcon(p,st.sys)}${esc(p==="disc"?mw:PART_N[p])}</em>`).join("")}</span><span class="st"><b>✓</b>have it</span><span class="st lo"><b>!</b>low-res</span><span class="st miss"><b>×</b>missing</span><span class="st lk"><b>•</b>your pick</span><span><b class="lki">${LOCK_SVG}</b>locked game</span></div></div>
  <div class="bsa-vp"><div class="bsa-grid"></div></div><div class="bsa-gi"></div>`;
ST.sEls={top:[...ST.E.bsa.querySelectorAll(".bsa-pill")],items:T,vp:ST.E.bsa.querySelector(".bsa-vp"),grid:ST.E.bsa.querySelector(".bsa-grid"),gi:ST.E.bsa.querySelector(".bsa-gi"),tiles:new Map(),selI:-1,y:-1,tilesVer:e&&e.ver,cntVer:e&&e.ver,hl:null};
ST.sEls.vp.style.bottom=GI_H+"px";
ST.sEls.top.forEach(p=>{const j=+p.dataset.t;p.onmouseenter=()=>{if(ST.device==="mouse"&&!(ST.studio.zone==="top"&&ST.studio.ti===j)){ST.studio.zone="top";ST.studio.ti=j;BSS.ui.render()}};p.onclick=()=>{ST.studio.zone="top";ST.studio.ti=j;gamesInput("a")}});
fadeFix(ST.sEls.vp);const L=gamesList(st);
if(!e||!e.list){ST.sEls.grid.innerHTML=`<div class="bsa-empty">${e&&e.err?esc("Couldn't load the games: "+e.err):`Loading ${esc(conName2(st.sys))}'s games…`}</div>`;return}
if(!L.length){ST.sEls.grid.innerHTML=`<div class="bsa-empty">${st.filter==="nocover"?"Every game here has a front cover.":st.filter==="missing"?"Nothing missing: every game has a front, back, spine and "+mw.toLowerCase()+".":st.filter==="low"?"No low-res pictures on this shelf.":st.filter==="locked"?`No game has a pick of yours or is locked yet. Using a version in a game makes it your pick; ${BSS.ui.btnLabel("y")} on a game locks it as it is.`:"No games on this shelf yet."}</div>`;if(st.zone!=="top"){st.zone="top";st.ti=st.ti||0}return}
const gg=gGeo();ST.sEls.grid.style.height=Math.ceil(L.length/gg.cols)*gg.rowH+"px";if(st.i>=L.length)st.i=L.length-1;if(!st.zone)st.zone="grid";

ST.sEls.hl=document.createElement("div");ST.sEls.hl.className="bsa-thl";ST.sEls.hl.style.cssText=`width:${gg.tw}px;height:${gg.th}px`;ST.sEls.grid.prepend(ST.sEls.hl)}
function tileHtml(g,gg){const fz=isFrozen(g);

return `<div class="in${fz?" fz":""}"><div class="cv" style="height:${gg.cvH}px"></div>${fz?`<div class="lock" title="Locked">${LOCK_SVG}</div>`:""}<div class="t">${esc(g.title)}</div><div class="slots">${PARTS.map(p=>{const cls=slCls(g,p);return `<span class="sl ${cls}">${partIcon(p,ST.studio&&ST.studio.sys)}<b>${SL_MARK[cls]||"✓"}</b></span>`}).join("")}</div></div>`}
function slCls(g,p){const have=g.art&&g.art[p],fz=isFrozen(g);return !have?(fz?"miss lk":"miss"):fz||lockOf(g,p)?"lk":g.low&&g.low[p]?"lo":""}
function giPaint(st,g){const el=ST.sEls.gi;if(!el)return;const mw=MEDIA_WORD(st.sys);
const h=g?`<b>${esc(g.title)}</b><span>${PARTS.map(p=>`${esc(p==="disc"?mw:PART_N[p])} ${SL_WORD[slCls(g,p)]||"have it"}`).join(" · ")}${isFrozen(g)?" · locked as it is":""}</span>`:"";if(el._h!==h){el._h=h;el.innerHTML=h}}
function gamesFill(st){const L=gamesList(st),gg=gGeo(),y0=Math.min(ST.sEls.y<0?st.y:ST.sEls.y,st.y),y1=Math.max(ST.sEls.y<0?st.y:ST.sEls.y,st.y),last=Math.ceil(L.length/gg.cols)-1;

const r0=Math.max(0,Math.floor(y0/gg.rowH)-1),r1=Math.min(last,Math.ceil((y1+gg.vpH)/gg.rowH)+1),k0=Math.max(0,r0-2),k1=Math.min(last,r1+2);

if(ST.sEls.tilesVer!==((ST.sGames[st.sys]||{}).ver)){ST.sEls.tilesVer=(ST.sGames[st.sys]||{}).ver;ST.sEls.tiles.forEach((t,i)=>{const g=L[i];if(!g){t.remove();ST.sEls.tiles.delete(i);return}tileFill(t,g,gg)})}
ST.sEls.tiles.forEach((t,i)=>{const r=Math.floor(i/gg.cols);if(r<k0||r>k1){t.remove();ST.sEls.tiles.delete(i)}});
for(let r=r0;r<=r1;r++)tileRow(st,L,gg,r);
const q=[];for(let r=r1+1;r<=k1;r++)q.push(r);for(let r=r0-1;r>=k0;r--)q.push(r);ST.sEls.ahead=q;
if(q.length&&!ST.sEls.aheadRaf){const my=ST.sEls;const step=()=>{my.aheadRaf=0;if(ST.sEls!==my||!ST.studio||ST.studio.v!=="games")return;const r=my.ahead.shift();if(r==null)return;tileRow(ST.studio,gamesList(ST.studio),gGeo(),r);if(my.ahead.length)my.aheadRaf=requestAnimationFrame(step)};my.aheadRaf=requestAnimationFrame(step)}}
function tileFill(d,g,gg){const h=tileHtml(g,gg),u=g.art&&g.art.front;if(d._h===h&&d._u===u)return;if(d._h!==h){d._h=h;d.innerHTML=h}d._u=u;slot(d.querySelector(".cv"),u,phTitle(g.title))}
function tileRow(st,L,gg,r){for(let i=r*gg.cols;i<Math.min(L.length,(r+1)*gg.cols);i++){if(ST.sEls.tiles.has(i))continue;const g=L[i],d=document.createElement("div");d.className="bsa-tile"+(i===ST.sEls.selI?" sel":"");d.style.width=gg.tw+"px";d.style.transform=`translate(${(i%gg.cols)*(gg.tw+gg.gap)}px,${r*gg.rowH}px)`;
  tileFill(d,g,gg);
  d.onmouseenter=()=>{if(ST.device==="mouse"&&!(ST.studio.zone==="grid"&&ST.studio.i===i)){ST.studio.zone="grid";ST.studio.i=i;BSS.ui.render()}};d.onclick=()=>{ST.studio.zone="grid";ST.studio.i=i;gamesInput("a")};
  ST.sEls.grid.append(d);ST.sEls.tiles.set(i,d)}}
function gamesUpdate(st){const L=gamesList(st),onTop=st.zone==="top",e=ST.sGames[st.sys],T=ST.sEls.items||[];ST.sEls.top.forEach(p=>{const j=+p.dataset.t,x=T[j]||{};p.classList.toggle("cur",onTop&&st.ti===j);p.classList.toggle("on",x.k==="f"&&x.f===(st.filter||"all"))});

if(e&&ST.sEls.cntVer!==e.ver||!ST.sEls.cntDone){ST.sEls.cntVer=e&&e.ver;ST.sEls.cntDone=!!(e&&e.list);ST.sEls.top.forEach(p=>{const x=T[+p.dataset.t]||{},c=x.k==="f"&&p.querySelector(".c");if(c){const n=fCount(st,x.f);c.textContent=n;p.classList.toggle("zero",!n&&x.f!=="all")}})}
giPaint(st,onTop?null:L[st.i]);
if(!L.length||!ST.sEls.grid.style.height)return;const gg=gGeo(),r=Math.floor(st.i/gg.cols),top=r*gg.rowH,maxY=Math.max(0,Math.ceil(L.length/gg.cols)*gg.rowH-gg.vpH+16);
if(!onTop||st.reveal){if(top<st.y+6)st.y=Math.max(0,top-10);else if(top+gg.th>st.y+gg.vpH-14)st.y=top+gg.th-gg.vpH+24;st.reveal=false}else st.y=Math.min(st.y,0);st.y=Math.max(0,Math.min(st.y,maxY));
gamesFill(st);if(ST.sEls.y!==st.y){ST.sEls.grid.style.transform=`translateY(${-st.y}px)`;ST.sEls.y=st.y}
const want=onTop?-1:st.i;if(ST.sEls.selI!==want){const a=ST.sEls.tiles.get(ST.sEls.selI);if(a)a.classList.remove("sel");ST.sEls.selI=want}const b=ST.sEls.tiles.get(want);if(b&&!b.classList.contains("sel"))b.classList.add("sel");
if(ST.sEls.hl){ST.sEls.hl.classList.toggle("on",want>=0);if(want>=0){const t=`translate(${(want%gg.cols)*(gg.tw+gg.gap)}px,${Math.floor(want/gg.cols)*gg.rowH}px)`;if(ST.sEls.hl._t!==t){ST.sEls.hl._t=t;ST.sEls.hl.style.transform=t}}}}
function gamesInput(a,rep){const st=ST.studio,L=gamesList(st),gg=L.length?gGeo():null;
if(a==="lb"||a==="rb"){const j=FILTERS.findIndex(f=>f[0]===(st.filter||"all")),n=(j+(a==="rb"?1:-1)+FILTERS.length)%FILTERS.length;st.filter=FILTERS[n][0];st.i=0;st.y=0;st.zone=gamesList(st).length?"grid":"top";st.ti=n;ST.sSig="";BSS.engine.play("tick",a==="rb"?1:-1);BSS.ui.render();return}
if(a==="x"){studioOpen({v:"style",sys:st.sys});return}
if(st.zone==="top"){const T=ST.sEls.items||gTop(st),n=T.length;if(st.ti>=n)st.ti=n-1;
  if(a==="left"){if(st.ti>0){st.ti--;BSS.engine.play("tick",-1)}else if(!rep)BSS.engine.play("error")}
  else if(a==="right"){if(st.ti<n-1){st.ti++;BSS.engine.play("tick",1)}else if(!rep)BSS.engine.play("error")}
  else if(a==="down"){if(L.length){st.zone="grid";BSS.engine.play("tick",1)}else if(!rep)BSS.engine.play("error")}
  else if(a==="up"){if(!rep)BSS.engine.play("error")}
  else if(a==="a"){const x=T[st.ti]||{};if(x.k==="style"){studioOpen({v:"style",sys:st.sys});return}if(x.k==="fix"){gFix();return}
    if(x.k==="f"&&x.f!==(st.filter||"all")){st.filter=x.f;st.i=0;st.y=0;ST.sSig="";BSS.engine.play("tick",1)}}
  BSS.ui.render();return}

if(!L.length){if(a==="up"||a==="down"||a==="left"||a==="right"){st.zone="top";st.ti=Math.max(0,FILTERS.findIndex(f=>f[0]===(st.filter||"all")));if(!rep)BSS.engine.play("error")}BSS.ui.render();return}
const g=L[st.i];
if(a==="left"){if(st.i%gg.cols>0){st.i--;BSS.engine.play("tick",-1)}else if(!rep){ST.focus="side";BSS.engine.play("tick",-1)}}
else if(a==="right"){if(st.i<L.length-1&&st.i%gg.cols<gg.cols-1){st.i++;BSS.engine.play("tick",1)}else if(!rep)BSS.engine.play("error")}
else if(a==="up"){if(st.i>=gg.cols){st.i-=gg.cols;BSS.engine.play("tick",-1)}else if(!rep){st.zone="top";st.ti=FILTERS.findIndex(f=>f[0]===(st.filter||"all"));BSS.engine.play("tick",-1)}}
else if(a==="down"){if(st.i+gg.cols<L.length){st.i+=gg.cols;BSS.engine.play("tick",1)}else if(Math.floor(st.i/gg.cols)<Math.floor((L.length-1)/gg.cols)){st.i=L.length-1;BSS.engine.play("tick",1)}else if(!rep)BSS.engine.play("error")}
else if(a==="lt"||a==="rt"){st.i=Math.max(0,Math.min(L.length-1,st.i+(a==="rt"?1:-1)*gg.cols*2))}
else if(a==="home")st.i=0;else if(a==="end")st.i=L.length-1;
else if(a==="a"){if(g){studioOpen({v:"pick",sys:st.sys,file:g.file,title:g.title,part:"front",i:-1,pcId:isPcSys(st.sys)?g.file:null});return}}
else if(a==="y"){if(g){toggleLock(st.sys,g.file);return}}
BSS.ui.render()}
function fakeCover(title,i,o){o=o||{};const h=(String(title).split("").reduce((a,c)=>a+c.charCodeAt(0),0)*37+i*61)%360;
return `<div class="bsa-fc${o.scan?" scan":""}${o.jp?" jp":""}" style="--h:${h}">${o.ban?`<div class="ban" style="background:${o.ban[0]};color:${o.ban[1]}">${esc(o.ban[2])}</div>`:""}<div class="tag">${esc(o.tag||"")}</div><b>${esc(o.label||title)}</b></div>`}
function styleCovers(st,k){const e=ST.sGames[st.sys],T=(e&&e.list||[]).slice(0,3).map(g=>g.title.split(/[:\-–]/)[0].trim().split(" ")[0]);while(T.length<3)T.push(["Prime","Pikmin","Zelda"][T.length]);
const tag=(conName2(st.sys)||"").toUpperCase(),reg=st.draft.region||"usa";
const O=k==="authentic"?[{scan:1},{scan:1},{scan:1}]:k==="hd"?[{},{},{}]:k==="region"?[0,1,2].map(()=>reg==="jpn"?{jp:1}:reg==="eur"?{tag:"PAL · "+tag,ban:["#e5e5e5","#222","PEGI 12"]}:{}):k==="special"?[0,1,2].map(()=>({ban:["#c9a227","#111","COLLECTOR'S EDITION"]})):k==="sets"?[{scan:1,tag:"FRONT"},{scan:1,tag:"BACK"},{scan:1,tag:"DISC"}]:[{},{scan:1},{ban:["#c9a227","#111","COLLECTOR'S"]}];
return O.map((o,j)=>`<div class="c">${fakeCover(T[j],j+(k==="mix"?j*2:0),{tag:o.tag||tag,...o})}</div>`).join("")}
function styleBuild(st){const c=conOf(st.sys);if(!st.draft)st.draft=clone((c&&c.style)||{preset:"authentic",region:"usa",parts:{}});st.draft.parts=st.draft.parts||{};
if(st.zone==null){st.zone="pre";st.i=Math.max(0,PRESETS.findIndex(p=>p[0]===st.draft.preset));st.ri=Math.max(0,REGS.findIndex(r=>r[0]===(st.draft.region||"usa")));st.pi=0}
ST.E.bsa.innerHTML=`<div class="bsa-presets">${PRESETS.map(([k,b,s],j)=>`<div class="bsa-pre" data-j="${j}"><div class="use">IN USE</div><div class="im">${styleCovers(st,k)}</div><b>${esc(b)}</b><span>${esc(s)}</span>${k==="region"?`<div class="opt">${REGS.map(([r,l],q)=>`<i data-q="${q}">${esc(l)}</i>`).join("")}</div>`:k==="sets"?`<div class="opt so">${SREGS.map(([r,l],q)=>`<i data-q="${q}">${esc(l)}</i>`).join("")}</div>`:""}</div>`).join("")}</div>
  <div class="bsa-perpart"><h3>Per part, for the whole shelf <small>· optional</small></h3><p>Each part follows the style above unless you change it here, e.g. HD fronts with authentic spines and backs. Changing one switches the shelf to Your mix.</p>
  <div class="bsa-pp">${PARTS.map((p,j)=>`<div class="bsa-ppi" data-j="${j}"><div class="k">${PART_N[p]}</div><div class="v"><span></span><small></small></div></div>`).join("")}</div></div>`;
if(st.si==null)st.si=Math.max(0,st.draft.setsHd?3:SREGS.findIndex(r=>r[0]===(st.draft.region||"usa")));
ST.sEls={pre:[...ST.E.bsa.querySelectorAll(".bsa-pre")],reg:[...ST.E.bsa.querySelectorAll(".bsa-pre .opt:not(.so) i")],sreg:[...ST.E.bsa.querySelectorAll(".bsa-pre .opt.so i")],pp:[...ST.E.bsa.querySelectorAll(".bsa-ppi")],regV:st.draft.region||"usa"};

const hov=(z,k,j)=>{if(ST.device==="mouse"&&!(ST.studio.zone===z&&ST.studio[k]===j)){ST.studio.zone=z;ST.studio[k]=j;BSS.ui.render()}};
ST.sEls.pre.forEach((d,j)=>{d.onmouseenter=()=>hov("pre","i",j);d.onclick=()=>{ST.studio.zone="pre";ST.studio.i=j;styleInput("a")}});
ST.sEls.reg.forEach((d,q)=>{d.onmouseenter=e=>{e.stopPropagation();hov("reg","ri",q)};d.onclick=e=>{e.stopPropagation();ST.studio.zone="reg";ST.studio.i=2;ST.studio.ri=q;styleInput("a")}});
ST.sEls.sreg.forEach((d,q)=>{d.onmouseenter=e=>{e.stopPropagation();hov("sreg","si",q)};d.onclick=e=>{e.stopPropagation();ST.studio.zone="sreg";ST.studio.i=SET_I();ST.studio.si=q;styleInput("a")}});
ST.sEls.pp.forEach((d,j)=>{d.onmouseenter=()=>hov("pp","pi",j);d.onclick=()=>{ST.studio.zone="pp";ST.studio.pi=j;styleInput("a")}})}
function styleUpdate(st){const c=conOf(st.sys),saved=(c&&c.style)||{},d=st.draft;

if(ST.sEls.regV!==(d.region||"usa")){ST.sEls.regV=d.region||"usa";const im=ST.sEls.pre[2]&&ST.sEls.pre[2].querySelector(".im");if(im)im.innerHTML=styleCovers(st,"region")}
ST.sEls.sreg.forEach((el,q)=>{const sv=d.preset==="sets"||saved.preset==="sets"?(d.setsHd?"hd":d.region||"usa"):null;el.classList.toggle("on",SREGS[q][0]===sv);el.classList.toggle("cur",st.zone==="sreg"&&st.si===q)});
ST.sEls.pre.forEach((el,j)=>{el.classList.toggle("sel",(st.zone==="pre"&&st.i===j)||(st.zone==="reg"&&j===2)||(st.zone==="sreg"&&j===SET_I()));el.classList.toggle("inuse",PRESETS[j][0]===(saved.preset||"authentic"))});
ST.sEls.reg.forEach((el,q)=>{el.classList.toggle("on",REGS[q][0]===(d.region||"usa"));el.classList.toggle("cur",st.zone==="reg"&&st.ri===q)});
ST.sEls.pp.forEach((el,j)=>{const p=PARTS[j],l=styleLook(d,p),own=d.preset==="mix";el.classList.toggle("cur",st.zone==="pp"&&st.pi===j);el.classList.toggle("follow",!own);
  const v=el.querySelector(".v span"),sm=el.querySelector(".v small"),t=lookName(l),s2=st.zone==="pp"&&st.pi===j?"‹ ›":own?"":"follows style";if(v.textContent!==t)v.textContent=t;if(sm.textContent!==s2)sm.textContent=s2})}
function styleInput(a,rep){const st=ST.studio,d=st.draft,c=conOf(st.sys);
if(a==="y"){const j=conJob(st.sys);if(j){cancelJob(j.id);return}return}
if(st.zone==="pre"){
  if(a==="left"||a==="right"){const n=st.i+(a==="right"?1:-1);if(n>=0&&n<PRESETS.length){st.i=n;BSS.engine.play("tick",a==="right"?1:-1)}else if(!rep)BSS.engine.play("error")}
  else if(a==="down"){st.zone=st.i===2?"reg":st.i===SET_I()?"sreg":"pp";if(st.zone==="pp")st.pi=Math.min(PARTS.length-1,Math.round(st.i*(PARTS.length-1)/(PRESETS.length-1)));BSS.engine.play("tick",1)}
  else if(a==="up"){if(!rep)BSS.engine.play("error")}
  else if(a==="a"){const k=PRESETS[st.i][0];if(k==="sets"){st.zone="sreg";BSS.engine.play("tick",1);BSS.ui.render();return}
    d.preset=k;if(k==="mix"){const prev=(c&&c.style)||{};PARTS.forEach(p=>{if(!d.parts[p])d.parts[p]=styleLook(prev.preset==="mix"?{preset:"authentic"}:prev,p)})}saveStyle(st.sys,d);return}}
else if(st.zone==="reg"){
  if(a==="left"||a==="right"){const n=st.ri+(a==="right"?1:-1);if(n>=0&&n<REGS.length){st.ri=n;d.region=REGS[n][0];BSS.engine.play("tick",a==="right"?1:-1)}else if(!rep)BSS.engine.play("error")}
  else if(a==="up"){st.zone="pre";st.i=2;BSS.engine.play("tick",-1)}else if(a==="down"){st.zone="pp";st.pi=2;BSS.engine.play("tick",1)}
  else if(a==="a"){d.region=REGS[st.ri][0];d.preset="region";saveStyle(st.sys,d);return}}
else if(st.zone==="sreg"){
  if(a==="left"||a==="right"){const n=st.si+(a==="right"?1:-1);if(n>=0&&n<SREGS.length){st.si=n;BSS.engine.play("tick",a==="right"?1:-1)}else if(!rep)BSS.engine.play("error")}
  else if(a==="up"){st.zone="pre";st.i=SET_I();BSS.engine.play("tick",-1)}else if(a==="down"){st.zone="pp";st.pi=3;BSS.engine.play("tick",1)}
  else if(a==="a"){const v=SREGS[st.si][0];d.preset="sets";if(v==="hd")d.setsHd=true;else{d.setsHd=false;d.region=v}saveStyle(st.sys,d);return}}
else{
  if(a==="left"||a==="right"){const n=st.pi+(a==="right"?1:-1);if(n>=0&&n<PARTS.length){st.pi=n;BSS.engine.play("tick",a==="right"?1:-1)}else if(!rep)BSS.engine.play("error")}
  else if(a==="up"){st.zone="pre";st.i=Math.round(st.pi*(PRESETS.length-1)/(PARTS.length-1));BSS.engine.play("tick",-1)}
  else if(a==="down"){if(!rep)BSS.engine.play("error")}
  else if(a==="a"){const p=PARTS[st.pi];if(d.preset!=="mix"){const base=clone(d);PARTS.forEach(q=>d.parts[q]=styleLook(base,q));d.preset="mix"}
    const cur=d.parts[p]||"authentic",j=PP_LOOKS.indexOf(cur);d.parts[p]=PP_LOOKS[(j+1)%PP_LOOKS.length];BSS.engine.play("tick",1);

    clearTimeout(ST.styleT);const sys=st.sys,snap=clone(d);ST.styleT=setTimeout(()=>saveStyle(sys,snap,true),900)}}
BSS.ui.render()}
ST.styleBusy={};;
async function saveStyle(sys,style,quiet){clearTimeout(ST.styleT);ST.styleT=0;if(ST.styleBusy[sys]){if(quiet)ST.styleT=setTimeout(()=>saveStyle(sys,style,true),400);return}const c=conOf(sys);style=clone(style);if(style.preset!=="mix")style.parts={};if(style.preset!=="sets")delete style.setsHd;ST.styleBusy[sys]=true;
try{const r=await api.artStyle({systemId:sys,style});if(c)c.style=clone(r&&r.style||style);if(ST.sGames[sys])ST.sGames[sys].stale=true;
  if(r&&r.jobId){ST.jobSys[r.jobId]=sys;const old=ST.latestJob[sys];ST.latestJob[sys]=r.jobId;if(old&&old!==r.jobId&&ST.sJobs[old]&&ST.sJobs[old].state==="run")delete ST.sJobs[old];if(!ST.sJobs[r.jobId])ST.sJobs[r.jobId]={id:r.jobId,label:`Re-fetching ${conName2(sys)}`,done:0,total:0,state:"run"};paintJob()}
  BSS.engine.play("toast");BSS.ui.toast(`${conName2(sys)}: ${styleName(style)} · ${r&&r.note||"fetching in the background"}`)}
catch(e){BSS.ui.toast(errMsg(e));BSS.engine.play("error")}ST.styleBusy[sys]=false;

if(ST.studio&&ST.studio.v==="style"&&ST.studio.sys===sys&&!ST.styleT)ST.studio.draft=null,ST.sSig="";BSS.engine.bump()}
function caseBuild(el,title){el.innerHTML=`<div class="k"></div><div class="bsa-scene"><div class="bsa-turn"><div class="bsa-case"><div class="f"></div><div class="s"></div><div class="bk"></div></div></div><div class="bsa-disc"></div><div class="bsa-spinebig"></div></div><div class="bsa-shadow"></div><div class="what"></div><div class="why"></div>`;
return {k:el.querySelector(".k"),turn:el.querySelector(".bsa-turn"),f:el.querySelector(".f"),s:el.querySelector(".s"),bk:el.querySelector(".bk"),disc:el.querySelector(".bsa-disc"),sb:el.querySelector(".bsa-spinebig"),what:el.querySelector(".what"),why:el.querySelector(".why"),title}}
const CASE_AR={sw:.618,sw2:.618,psp:.578,n3ds:1.107,ps3:.789,ps4:.789,ps5:.789};
function caseShape(P,sys){const c=P.f&&P.f.parentNode;if(!c)return;const im=P.f.querySelector("img");
const set=ar=>{ar=Math.max(.45,Math.min(1.6,ar||.714));const v=ar.toFixed(3);if(c.style.getPropertyValue("--ar")!==v)c.style.setProperty("--ar",v)};
const own=sys&&(shelf("caseRatio",sys)||CASE_AR[sys]);if(own){set(own);return}
if(!im){set(CASE_AR[sys]||.714);return}
const fit=()=>{if(im.naturalWidth&&im.naturalHeight)set(im.naturalWidth/im.naturalHeight)};
if(im.complete&&im.naturalWidth)fit();else if(!im._shape){im._shape=1;set(CASE_AR[sys]||.714);im.addEventListener("load",fit,{once:true})}}
const CASE_T=Math.max(900,Math.min(1600,Math.round((window.devicePixelRatio||1)*640/100)*100));
const t360=u=>u&&/^bsfile:/.test(u)&&!/[?&]t=\d/.test(u)?u+(u.includes("?")?"&":"?")+"t=360":u;
function caseSharp(el){if(!el||(window.bsPlatform&&bsPlatform.os==="android"))return;const im=el.querySelector(":scope > img"),u=el._u;
if(!im||im._sh||!u||!/[?&]t=360\b/.test(u))return;im._sh=1;const big=String(u).replace(/([?&])t=360\b/,"$1t="+CASE_T),pre=new Image();pre.decoding="async";pre.src=big;

const swap=()=>{if(el._u===u&&im.isConnected)im.src=big};
pre.decode().then(()=>im.classList.contains("on")?swap():(im.decode?im.decode().then(swap,()=>{}):swap())).catch(()=>{})}
function casePaint(P,art,o){o=o||{};art=art||{};const t=P.title||"";
slot(P.f,art.front,phTitle(t,"front"));caseShape(P,ST.studio&&ST.studio.sys);slot(P.s,art.spine,`<div class="bsa-ph spine"><span>${esc(t)}</span></div>`);slot(P.bk,art.back,phTitle("","back"));caseSharp(P.f);caseSharp(P.s);caseSharp(P.bk);
slot(P.disc,art.disc,'<div class="bsa-ph disc"></div>');P.disc.classList.toggle("none",!art.disc&&!o.discBig);P.disc.classList.toggle("big",!!o.discBig);P.disc.classList.toggle("cart",isCartSys(ST.studio&&ST.studio.sys));P.turn.parentNode.classList.toggle("discmode",!!o.discBig);
P.turn.classList.toggle("turned",!!o.turned);

if(P.sb){P.turn.parentNode.classList.toggle("spinemode",!!o.spineBig);if(o.spineBig){slot(P.sb,art.spine,`<div class="bsa-ph spine"><span>${esc(t)}</span></div>`);caseSharp(P.sb)}}caseSharp(P.disc);P.disc.classList.toggle("still",!!o.still);
if(o.k!=null&&P.k.textContent!==o.k)P.k.textContent=o.k;if(o.what!=null&&P.what.textContent!==o.what)P.what.textContent=o.what;if(o.why!=null&&P.why.textContent!==o.why)P.why.textContent=o.why}
function lockBarPaint(st,g){const el=ST.sEls.lock;if(!el)return;const fz=isFrozen(g),busy=!!ST.sBusy[ck(st.sys,st.file,"*")];
el.classList.toggle("on",fz);el.classList.toggle("busy",busy);
const t=!g?"":busy?"One moment…":fz?"Every part stays as it is. Shelf styles and auto-fetch skip it.":"Off: a style change replaces picks too.";
const s2=fz?"On":"Off",tx=el.querySelector(".tx span"),sw=el.querySelector(".v");if(tx.textContent!==t)tx.textContent=t;if(sw.textContent!==s2)sw.textContent=s2}
function artPatch(g,part,art){if(!g)return;g.art=g.art||{};if(typeof art==="string")g.art[part]=art;else if(art&&typeof art==="object")PARTS_PC.forEach(p=>{if(p in art)g.art[p]=art[p]});if(g.low)g.low[part]=false;

if(g.file)shelf("artPlaced",{sys:ST.studio&&ST.studio.sys,file:g.file,art:Object.assign({},g.art)})}
function afterChange(sys,file,part){Object.keys(ST.sCands).forEach(k=>{if(k===ck(sys,file,part))ST.sCands[k].dirty=true});if(sys==="pc"){if(ST.isOpen)BSS.engine.bump();return}loadGames(sys,true);ST.sInfoBusy=false;loadStudio()}
async function mixApply(sys,file,part,look){const k=ck(sys,file,part);if(ST.sBusy[k])return;const g=gameOf(sys,file);ST.sBusy[k]=look;BSS.engine.play("tick",1);BSS.engine.bump();
try{const r=await api.artMix({...pcApiOf(ST.studio&&{sys,file,pcId:isPcSys(sys)?file:null}),systemId:isPcSys(sys)?"pc":sys,file,part,look,pcId:isPcSys(sys)?file:undefined});artPatch(g,part,r&&r.art);if(g){g.lock=g.lock||{};g.lock[part]=look==="shelf"?null:{look,key:r&&r.key}}BSS.engine.play("toast");
  BSS.ui.toast(look==="shelf"?`${PART_L[part]} follows the shelf style again`:`${PART_L[part]}: ${lookName(look)} · your pick`)}
catch(e){BSS.ui.toast(errMsg(e));BSS.engine.play("error")}delete ST.sBusy[k];afterChange(sys,file,part);BSS.engine.bump()}
async function undoPart(sys,file,part){const k=ck(sys,file,part);if(ST.sBusy[k]||!api.artUndo)return;const g=gameOf(sys,file);ST.sBusy[k]="undo";BSS.engine.bump();
try{const r=await api.artUndo({systemId:isPcSys(sys)?"pc":sys,file,part,pcId:isPcSys(sys)?file:undefined});artPatch(g,part,r&&r.art);if(g){g.lock=g.lock||{};g.lock[part]=r&&"lock" in r?r.lock:{look:"exact"}}BSS.engine.play("back");BSS.ui.toast(`${PART_L[part]}: the previous picture is back`)}
catch(e){BSS.ui.toast(errMsg(e));BSS.engine.play("error")}delete ST.sBusy[k];afterChange(sys,file,part);BSS.engine.bump()}
async function toggleLock(sys,file){const g=gameOf(sys,file),k=ck(sys,file,"*");if(!g||ST.sBusy[k]||!api.artLock)return;const want=!isFrozen(g);ST.sBusy[k]="lock";BSS.engine.bump();
try{const r=await api.artLock({systemId:isPcSys(sys)?"pc":sys,file,lock:want,pcId:isPcSys(sys)?file:undefined});g.frozen=!!(r&&r.frozen);if(r&&r.lock)g.lock=r.lock;BSS.engine.play(want?"toast":"back");
  if(want)BSS.ui.toast(`${BSS.render.truncEnd(g.title,40)}: locked as it is`);
  else{const pk=PARTS.filter(p=>g.lock&&g.lock[p]).length,own=pk?" · your picks stay until the shelf style changes":"";BSS.ui.toast(r&&r.repick?`Unlocked · re-picking ${r.repick} part${r.repick===1?"":"s"} for the shelf style${own}`:pk?`Unlocked${own}`:"Unlocked · already matches the shelf style");
    }}
catch(e){BSS.ui.toast(errMsg(e));BSS.engine.play("error")}delete ST.sBusy[k];afterChange(sys,file,"*");BSS.engine.bump()}
function onGameJob(e){const sys=e.systemId,file=e.file;if(!sys||!file)return;const parts=Array.isArray(e.parts)?e.parts.filter(p=>PARTS.includes(p)):[];
if(e.state==="run"){parts.forEach((p,i)=>{const k=ck(sys,file,p);if(i>=(e.done||0)){if(!ST.sBusy[k])ST.sBusy[k]="shelf"}else if(ST.sBusy[k]==="shelf")delete ST.sBusy[k]})}
else{parts.forEach(p=>{const k=ck(sys,file,p);if(ST.sBusy[k]==="shelf")delete ST.sBusy[k]});if(ST.isOpen&&e.msg&&e.msg!=="Nothing needed changing"){const g=gameOf(sys,file);BSS.ui.toast(`${g?BSS.render.truncEnd(g.title,30)+": ":""}${e.msg}`)}
  if(ST.sGames[sys])ST.sGames[sys].stale=true;if(ST.isOpen&&ST.studio&&ST.studio.sys===sys)loadGames(sys,true)}
if(ST.isOpen&&ST.studio&&ST.studio.sys===sys)BSS.engine.bump()}
async function ownPicture(sys,file,part,cut){const k=ck(sys,file,part);if(ST.sBusy[k]||!api.artOwn)return;const g=gameOf(sys,file);ST.sBusy[k]="own";BSS.engine.play("open");BSS.engine.bump();
try{const r=await api.artOwn({systemId:sys,file,part,cut:!!cut});if(r&&r.canceled){delete ST.sBusy[k];BSS.engine.bump();return}
  artPatch(g,part,r&&r.art);if(g){g.lock=g.lock||{};g.lock[part]=(r&&r.lock)||{look:"exact",key:"own"}}BSS.engine.play("toast");BSS.ui.toast(`${PART_L[part]}: your own picture · your pick`)}
catch(e){BSS.ui.toast(errMsg(e));BSS.engine.play("error")}delete ST.sBusy[k];afterChange(sys,file,part);BSS.engine.bump()}
const FLT_DIMS=[["region","Region",{usa:"USA",eur:"Europe",jpn:"Japan"}],["source","Source",{launchbox:"LaunchBox",gametdb:"GameTDB",screenscraper:"ScreenScraper",steamgriddb:"SteamGridDB",libretro:"libretro"}],["kind","Type",{scan:"Scans",clean:"Clean",hd:"HD"}],["edition","Edition",{original:"Original",reprint:"Reprint",special:"Special"}]];
ST.pkF={region:"all",source:"all",kind:"all",edition:"all"};;
const fltOn=()=>FLT_DIMS.some(([d])=>ST.pkF[d]!=="all");
BSS.art={CASE_AR,CASE_T,FILTERS,FLT_DIMS,GI_H,KIND_N,LOCK_SVG,MEDIA_WORD,PARTS,PARTS_PC,PART_L,PART_N,PICON,PP_LOOKS,PRESETS,REGS,REG_S,SET_I,SL_MARK,SL_WORD,SRC_N,SREGS,acctFromArt,afterChange,artBackTo,artNoCover,artPatch,artSummary,buildIndex,cancelJob,caseBuild,casePaint,caseShape,caseSharp,ck,ckP,conJob,conJobText,conName2,conOf,fCount,fadeFix,fakeCover,fltOn,gFix,gGeo,gTop,gameOf,gameOfP,gamesBuild,gamesFill,gamesInput,gamesList,gamesUpdate,geo,giPaint,imgEl,isCartSys,isFrozen,isLocked,isPcOpen,isPcSys,jobNow,jobOwner,kindOfSys,loadCands,loadGames,loadStudio,lockBarPaint,lockOf,lookName,mb,mixApply,onArt,onCand,onGameJob,onJob,ownPicture,paintJob,partIcon,partLook,partWord,partsOf,pcApiOf,phTitle,refText,refreshIndex,saveStyle,scoreKey,seen,slCls,slot,sortCands,stopWait,studioBack,studioClear,studioLoad,studioOpen,studioRows,styleBuild,styleCovers,styleInput,styleLook,styleName,styleUpdate,t360,tileFill,tileHtml,tileRow,toggleLock,undoPart,userStop};
})();
