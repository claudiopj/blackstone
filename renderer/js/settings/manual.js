(function(){
"use strict";
const BSS=window.BSS,ST=BSS.S;
const {api,errMsg,esc,svg}=BSS.core;
const MV={mgames:1,mpick:1,mpref:1};
ST.mInfo=null;
ST.mInfoBusy=false;
ST.mGames={};
ST.mCands={};
ST.mBusy={};
ST.mMsg={};;
const mk=(sys,file)=>sys+"|"+String(file||"").toLowerCase();
const M_FILTERS=[["all","All"],["missing","Missing"],["incomplete","Incomplete"],["locked","Locked"]];
const M_ST={have:["","Have"],missing:["miss","Missing"],incomplete:["lo","Incomplete"]};
const M_SRC={current:"In use now",earlier:"Earlier",archive:"Internet Archive",gamesdatabase:"GamesDatabase",collection:"Manual collection",own:"Your PDF"};
const M_ACT_L={own:"My PDF…",undo:"Undo",retry:"Try again"},M_ACT_S={own:"A PDF of your own · copied, never moved",undo:"The manual before this one",retry:"Look for manuals again"};
const M_FLAG={best:"EN","region:eur":"EN · PAL","region:jpn":"日本語","lang:fr":"FR","lang:de":"DE","lang:es":"ES","lang:it":"IT"};
const mCon=sys=>ST.mInfo&&ST.mInfo.consoles.find(c=>c.id===sys)||null;
const mName=sys=>(mCon(sys)||{}).name||BSS.art.conName2(sys);
const prefName=id=>{const p=ST.mInfo&&(ST.mInfo.prefs||[]).find(x=>x.id===(id||"best"));return p?p.label:"Best English manual"};
const mShort=x=>String(x.label||"Manual").replace(/^(Internet Archive|GamesDatabase|Collection scan|Official digital manual) · /,"").replace(/ · Earlier.*$/,"");
const mgGame=(sys,file)=>{const e=ST.mGames[sys],f=String(file||"").toLowerCase();return e&&e.list&&e.list.find(g=>String(g.file).toLowerCase()===f)||null};
function msLoadInfo(){if(!api.manualStudio||ST.mInfoBusy)return;ST.mInfoBusy=true;
Promise.resolve(api.manualStudio()).then(r=>{ST.mInfo={consoles:Array.isArray(r&&r.consoles)?r.consoles:[],prefs:(r&&r.prefs)||[]};
  ST.mInfo.consoles.forEach(c=>{const j=c.job;if(j&&j.jobId&&!ST.sJobs[j.jobId]){ST.jobSys[j.jobId]=c.id;ST.sJobs[j.jobId]={id:j.jobId,label:j.label,done:j.done||0,total:j.total||0,state:"run",man:1}}});BSS.art.paintJob()})
  .catch(e=>{ST.mInfo=ST.mInfo||{consoles:[],prefs:[],err:errMsg(e)}}).finally(()=>{ST.mInfoBusy=false;if(ST.isOpen)BSS.engine.bump()})}
function msLoadGames(sys){let e=ST.mGames[sys];if(e&&e.busy)return;if(!e)e=ST.mGames[sys]={list:null};
e.busy=Promise.resolve(api.manualGames({systemId:sys})).then(l=>{e.list=Array.isArray(l)?l:[];e.err=null;e.stale=false;e.ver=(e.ver||0)+1}).catch(x=>{e.err=errMsg(x);e.list=e.list||[]})
  .finally(()=>{e.busy=null;if(ST.isOpen&&ST.studio&&ST.studio.sys===sys&&MV[ST.studio.v])BSS.engine.bump()})}
function msLoadCands(sys,file,force){const k=mk(sys,file);let c=ST.mCands[k];if(c&&(c.busy||(!force&&c.list&&!c.dirty)))return;if(!c)c=ST.mCands[k]={list:null};c.dirty=false;c.early=[];
c.busy=Promise.resolve(api.manualCands({systemId:sys,file})).then(r=>{c.list=Array.isArray(r&&r.list)?r.list:[];c.searching=!!(r&&r.searching);c.expect=r&&r.expect||{};c.locked=!!(r&&r.locked);c.canUndo=!!(r&&r.canUndo);c.pref=r&&r.pref||"best";c.err=null;c.offline=false;c.sorted=false;c.gen=(c.gen||0)+1})
  .catch(x=>{c.err=errMsg(x);c.list=c.list||[];c.searching=false})
  .finally(()=>{c.busy=null;const early=c.early;c.early=null;(early||[]).forEach(onManCand);if(ST.isOpen&&ST.studio&&ST.studio.v==="mpick")BSS.engine.bump()})}
function msLoad(st){if(!ST.mInfo)msLoadInfo();const e=ST.mGames[st.sys];if(!e||(!e.list&&!e.busy)||e.stale)msLoadGames(st.sys);if(st.v==="mpick")msLoadCands(st.sys,st.file)}
function onManCand(e){if(!e)return;const c=ST.mCands[mk(e.systemId,e.file)];if(!c)return;if(c.busy&&c.early){c.early.push(e);return}if(!c.list)return;
const here=ST.isOpen&&ST.studio&&ST.studio.v==="mpick"&&mk(ST.studio.sys,ST.studio.file)===mk(e.systemId,e.file);
if(e.done){const keep=here&&ST.studio.zone!=="parts"?msList(c)[ST.studio.i]:null;if(Array.isArray(e.list)){c.list=e.list;c.sorted=true}c.searching=false;c.offline=!!e.offline;c.expect=e.expect||c.expect;c.gen=(c.gen||0)+1;
  if(keep){const j=msList(c).findIndex(x=>x.key===keep.key);if(j>=0)ST.studio.i=j}}
else if(e.cand&&!c.list.some(x=>x.key===e.cand.key)){c.list.push(e.cand);c.gen=(c.gen||0)+1}else return;
if(here)BSS.engine.bump()}
function onManJob(e){if(!e||!e.id)return;
if(e.kind==="use"){const k=mk(e.systemId,e.file);if(ST.mBusy[k]&&e.state==="run"){ST.mMsg[k]=e.msg||"";if(ST.isOpen&&ST.studio&&ST.studio.v==="mpick")BSS.engine.bump()}return}
ST.jobSys[e.id]=e.systemId;ST.sJobs[e.id]=Object.assign({man:1},e);
if(e.state!=="run"){const me=ST.sJobs[e.id];setTimeout(()=>{if(ST.sJobs[me.id]===me){delete ST.sJobs[me.id];BSS.art.paintJob()}},3500);
  if(ST.isOpen){BSS.ui.toast(`${e.label||"Manuals"}: ${e.state==="done"?"done":"stopped"}${e.msg?" · "+e.msg:""}`);if(ST.mGames[e.systemId])ST.mGames[e.systemId].stale=true;msLoadInfo();if(ST.studio&&ST.studio.sys===e.systemId&&MV[ST.studio.v])msLoad(ST.studio)}}
BSS.art.paintJob();if(ST.isOpen&&(ST.studio||BSS.art.onArt()))BSS.engine.bump()}
function msList(c){if(!c||!c.list)return [];const ak=(c.gen||0)+"|"+c.canUndo+"|"+(c.searching?1:0)+"|"+(c.offline?1:0);if(c._ak===ak)return c._all;
let L=c.list;if(c.sorted)L=L.slice().sort((a,b)=>(b.inUse?1:0)-(a.inUse?1:0)||(b.score||0)-(a.score||0));
const A=[];if(!c.searching&&(!c.list.length||c.offline))A.push({act:"retry",key:"act-retry"});if(api.manualOwn)A.push({act:"own",key:"act-own"});if(c.canUndo)A.push({act:"undo",key:"act-undo"});
c._ak=ak;c._all=L.concat(A);return c._all}
function msAfter(sys){if(ST.mGames[sys])ST.mGames[sys].stale=true;msLoadGames(sys);msLoadInfo()}
function manualRows(){if(!api.manualStudio)return [];
if(!ST.mInfo){msLoadInfo();return [{t:"action",label:"Loading manuals by console…",btn:"",info:"Every manual found for each game, per console.",run:()=>{},ns:true,dim:true}]}
return (ST.mInfo.consoles||[]).map(c=>({t:"action",sys:c.id,label:`${c.name} manuals`,btn:`${c.have} of ${c.total}`,ns:true,keys:"manual studio manuals booklet choose language region french german japanese spanish italian pal own pdf "+c.name,
  info:`Every manual found for each ${c.name} game, side by side: another language, region or sharper scan, or a PDF of your own. Automatic downloads follow ${c.name}'s choice (now: ${prefName(c.pref)}) and never replace a manual you picked.`,
  sub:()=>{const j=Object.values(ST.sJobs).find(x=>x.man&&x.state==="run"&&ST.jobSys[x.id]===c.id);return {text:j?`Following the new choice · ${j.done||0} of ${j.total||"…"}`:prefName(c.pref)+(c.locked?` · ${c.locked} locked`:""),cls:j?"warn":""}},run:()=>BSS.art.studioOpen({v:"mgames",sys:c.id})}))}
function mgList(st){const e=ST.mGames[st.sys],L=e&&e.list||[],f=st.filter||"all";return f==="all"?L:L.filter(g=>f==="locked"?g.locked:g.status===f)}
const mgCount=(st,f)=>mgList({sys:st.sys,filter:f}).length;
function mgBuild(st){const e=ST.mGames[st.sys];
ST.E.bsa.innerHTML=`<div class="bsa-top"><div class="bsa-pills">${M_FILTERS.map(([k,l],j)=>`<div class="bsa-pill" data-t="${j}">${esc(l)} <span class="c">${mgCount(st,k)}</span></div>`).join("")}<span class="bsa-sp"></span>
  <div class="bsa-pill sty" data-t="4">${svg("art")}<span>Manuals · <b>${esc(prefName((mCon(st.sys)||{}).pref))}</b></span></div></div>
  <div class="bsa-legend"><span><i class="ok"></i>Have it</span><span><i class="lo"></i>Incomplete</span><span><i class="miss"></i>Missing</span><span><b class="lki">${BSS.art.LOCK_SVG}</b>Locked</span></div></div>
  <div class="bsa-vp"><div class="bsa-grid"></div></div>`;
ST.sEls={top:[...ST.E.bsa.querySelectorAll(".bsa-pill")],vp:ST.E.bsa.querySelector(".bsa-vp"),grid:ST.E.bsa.querySelector(".bsa-grid"),tiles:new Map(),selI:-1,y:-1,tilesVer:e&&e.ver,cntVer:e&&e.ver,hl:null};
ST.sEls.top.forEach(p=>{const j=+p.dataset.t;p.onmouseenter=()=>{if(ST.device==="mouse"&&!(ST.studio.zone==="top"&&ST.studio.ti===j)){ST.studio.zone="top";ST.studio.ti=j;BSS.ui.render()}};p.onclick=()=>{ST.studio.zone="top";ST.studio.ti=j;mgInput("a")}});
BSS.art.fadeFix(ST.sEls.vp);const L=mgList(st);
if(!e||!e.list){ST.sEls.grid.innerHTML=`<div class="bsa-empty">${e&&e.err?esc("Couldn't load the games: "+e.err):`Loading ${esc(mName(st.sys))}'s games…`}</div>`;return}
if(!L.length){ST.sEls.grid.innerHTML=`<div class="bsa-empty">${st.filter==="missing"?"Every game has a manual.":st.filter==="incomplete"?"No incomplete manuals on this shelf.":st.filter==="locked"?`No manual is locked yet. ${BSS.ui.btnLabel("y")} on a game locks the one it has.`:"No games on this shelf yet."}</div>`;if(st.zone!=="top"){st.zone="top";st.ti=st.ti||0}return}
const gg=BSS.art.gGeo();ST.sEls.grid.style.height=Math.ceil(L.length/gg.cols)*gg.rowH+"px";if(st.i>=L.length)st.i=L.length-1;if(!st.zone)st.zone="grid";
ST.sEls.hl=document.createElement("div");ST.sEls.hl.className="bsa-thl";ST.sEls.hl.style.cssText=`width:${gg.tw}px;height:${gg.th}px`;ST.sEls.grid.prepend(ST.sEls.hl)}
function mgTileHtml(g,gg){const s=M_ST[g.status]||M_ST.have;
return `<div class="in${g.locked?" fz":""}"><div class="cv" style="height:${gg.cvH}px"></div>${g.locked?`<div class="lock" title="Locked">${BSS.art.LOCK_SVG}</div>`:""}<div class="t">${esc(g.title)}</div><div class="slots"><span class="sl ${s[0]}">${s[1]}${g.pages&&g.status!=="missing"?` · ${g.pages} p`:""}</span>${g.locked?'<span class="sl lk">Locked</span>':""}</div></div>`}
function mgTileFill(d,g,gg){const h=mgTileHtml(g,gg),u=g.page||g.cover;if(d._h===h&&d._u===u)return;if(d._h!==h){d._h=h;d.innerHTML=h}d._u=u;BSS.art.slot(d.querySelector(".cv"),u,BSS.art.phTitle(g.title))}
function mgRow(st,L,gg,r){for(let i=r*gg.cols;i<Math.min(L.length,(r+1)*gg.cols);i++){if(ST.sEls.tiles.has(i))continue;const g=L[i],d=document.createElement("div");d.className="bsa-tile"+(i===ST.sEls.selI?" sel":"");d.style.width=gg.tw+"px";d.style.transform=`translate(${(i%gg.cols)*(gg.tw+gg.gap)}px,${r*gg.rowH}px)`;
  mgTileFill(d,g,gg);d.onmouseenter=()=>{if(ST.device==="mouse"&&!(ST.studio.zone==="grid"&&ST.studio.i===i)){ST.studio.zone="grid";ST.studio.i=i;BSS.ui.render()}};d.onclick=()=>{ST.studio.zone="grid";ST.studio.i=i;mgInput("a")};
  ST.sEls.grid.append(d);ST.sEls.tiles.set(i,d)}}
function mgUpdate(st){const L=mgList(st),onTop=st.zone==="top",e=ST.mGames[st.sys];ST.sEls.top.forEach(p=>{const j=+p.dataset.t;p.classList.toggle("cur",onTop&&st.ti===j);p.classList.toggle("on",j<4&&M_FILTERS[j][0]===(st.filter||"all"))});
if(e&&ST.sEls.cntVer!==e.ver){ST.sEls.cntVer=e.ver;ST.sEls.top.forEach(p=>{const j=+p.dataset.t,c=j<4&&p.querySelector(".c");if(c)c.textContent=mgCount(st,M_FILTERS[j][0])})}
const pb=ST.sEls.top[4]&&ST.sEls.top[4].querySelector("b"),pn=prefName((mCon(st.sys)||{}).pref);if(pb&&pb.textContent!==pn)pb.textContent=pn;
if(!L.length||!ST.sEls.grid.style.height)return;const gg=BSS.art.gGeo(),r=Math.floor(st.i/gg.cols),top=r*gg.rowH,maxY=Math.max(0,Math.ceil(L.length/gg.cols)*gg.rowH-gg.vpH+16);
if(!onTop||st.reveal){if(top<st.y+6)st.y=Math.max(0,top-10);else if(top+gg.th>st.y+gg.vpH-14)st.y=top+gg.th-gg.vpH+24;st.reveal=false}else st.y=Math.min(st.y,0);st.y=Math.max(0,Math.min(st.y,maxY));

if(ST.sEls.tilesVer!==(e&&e.ver)){ST.sEls.tilesVer=e&&e.ver;ST.sEls.tiles.forEach((t,i)=>{const g=L[i];if(!g){t.remove();ST.sEls.tiles.delete(i);return}mgTileFill(t,g,gg)})}
const last=Math.ceil(L.length/gg.cols)-1,r0=Math.max(0,Math.floor(st.y/gg.rowH)-2),r1=Math.min(last,Math.ceil((st.y+gg.vpH)/gg.rowH)+2);
ST.sEls.tiles.forEach((t,i)=>{const rr=Math.floor(i/gg.cols);if(rr<r0||rr>r1){t.remove();ST.sEls.tiles.delete(i)}});for(let rr=r0;rr<=r1;rr++)mgRow(st,L,gg,rr);
if(ST.sEls.y!==st.y){ST.sEls.grid.style.transform=`translateY(${-st.y}px)`;ST.sEls.y=st.y}
const want=onTop?-1:st.i;if(ST.sEls.selI!==want){const a=ST.sEls.tiles.get(ST.sEls.selI);if(a)a.classList.remove("sel");ST.sEls.selI=want}const b=ST.sEls.tiles.get(want);if(b&&!b.classList.contains("sel"))b.classList.add("sel");
if(ST.sEls.hl){ST.sEls.hl.classList.toggle("on",want>=0);if(want>=0){const t=`translate(${(want%gg.cols)*(gg.tw+gg.gap)}px,${Math.floor(want/gg.cols)*gg.rowH}px)`;if(ST.sEls.hl._t!==t){ST.sEls.hl._t=t;ST.sEls.hl.style.transform=t}}}}
async function mgLock(sys,file,locked){const k=mk(sys,file);if(ST.mBusy[k])return;ST.mBusy[k]="lock";
try{const r=await api.manualLock({systemId:sys,file,locked});const g=mgGame(sys,file),c=ST.mCands[k],on=!!(r&&r.locked);if(g){g.locked=on;const e=ST.mGames[sys];if(e)e.ver=(e.ver||0)+1}if(c)c.locked=on;BSS.engine.play("toast");
  BSS.ui.toast(on?"Manual locked · automatic downloads leave it as it is":"Manual unlocked · it follows the console's choice again")}catch(e){BSS.ui.toast(errMsg(e));BSS.engine.play("error")}delete ST.mBusy[k];msLoadInfo();BSS.engine.bump()}
function mgInput(a,rep){const st=ST.studio,L=mgList(st),gg=L.length?BSS.art.gGeo():null;
if(a==="lb"||a==="rb"){const j=M_FILTERS.findIndex(f=>f[0]===(st.filter||"all")),n=(j+(a==="rb"?1:-1)+M_FILTERS.length)%M_FILTERS.length;st.filter=M_FILTERS[n][0];st.i=0;st.y=0;st.zone=mgList(st).length?"grid":"top";st.ti=n;ST.sSig="";BSS.engine.play("tick",a==="rb"?1:-1);BSS.ui.render();return}
if(a==="x"){BSS.art.studioOpen({v:"mpref",sys:st.sys});return}
if(st.zone==="top"){
  if(a==="left"){if(st.ti>0){st.ti--;BSS.engine.play("tick",-1)}else if(!rep)BSS.engine.play("error")}else if(a==="right"){if(st.ti<4){st.ti++;BSS.engine.play("tick",1)}else if(!rep)BSS.engine.play("error")}
  else if(a==="down"){if(L.length){st.zone="grid";BSS.engine.play("tick",1)}else if(!rep)BSS.engine.play("error")}else if(a==="up"){if(!rep)BSS.engine.play("error")}
  else if(a==="a"){if(st.ti===4){BSS.art.studioOpen({v:"mpref",sys:st.sys});return}const f=M_FILTERS[st.ti][0];if(f!==(st.filter||"all")){st.filter=f;st.i=0;st.y=0;ST.sSig="";BSS.engine.play("tick",1)}}
  BSS.ui.render();return}
if(!L.length){if(a==="up"||a==="down"||a==="left"||a==="right"){st.zone="top";st.ti=Math.max(0,M_FILTERS.findIndex(f=>f[0]===(st.filter||"all")));if(!rep)BSS.engine.play("error")}BSS.ui.render();return}
const g=L[st.i];
if(a==="left"){if(st.i%gg.cols>0){st.i--;BSS.engine.play("tick",-1)}else if(!rep){ST.focus="side";BSS.engine.play("tick",-1)}}
else if(a==="right"){if(st.i<L.length-1&&st.i%gg.cols<gg.cols-1){st.i++;BSS.engine.play("tick",1)}else if(!rep)BSS.engine.play("error")}
else if(a==="up"){if(st.i>=gg.cols){st.i-=gg.cols;BSS.engine.play("tick",-1)}else if(!rep){st.zone="top";st.ti=M_FILTERS.findIndex(f=>f[0]===(st.filter||"all"));BSS.engine.play("tick",-1)}}
else if(a==="down"){if(st.i+gg.cols<L.length){st.i+=gg.cols;BSS.engine.play("tick",1)}else if(Math.floor(st.i/gg.cols)<Math.floor((L.length-1)/gg.cols)){st.i=L.length-1;BSS.engine.play("tick",1)}else if(!rep)BSS.engine.play("error")}
else if(a==="lt"||a==="rt"){st.i=Math.max(0,Math.min(L.length-1,st.i+(a==="rt"?1:-1)*gg.cols*2))}
else if(a==="home")st.i=0;else if(a==="end")st.i=L.length-1;
else if(a==="a"){if(g){BSS.art.studioOpen({v:"mpick",sys:st.sys,file:g.file,title:g.title});return}}
else if(a==="y"){if(g){mgLock(st.sys,g.file,!g.locked);return}}
BSS.ui.render()}
function mprefBuild(st){const P=(ST.mInfo&&ST.mInfo.prefs)||[];if(st.i==null||st.zone==null){st.zone="pre";st.i=Math.max(0,P.findIndex(p=>p.id===((mCon(st.sys)||{}).pref||"best")))}
ST.E.bsa.innerHTML=`<div class="bsa-presets bsm-prefs">${P.map((p,j)=>`<div class="bsa-pre" data-j="${j}"><div class="use">IN USE</div><div class="im"><div class="bsm-flag">${esc(M_FLAG[p.id]||p.id)}</div></div><b>${esc(p.label)}</b><span>${esc(p.sub||"")}</span></div>`).join("")}</div>
  <p class="bsm-note">Automatic downloads follow this for every ${esc(mName(st.sys))} game that isn't locked. Changing it swaps the manual of every unlocked game for one that fits, your picks and PDFs of your own too (the old one is kept, and Undo or Earlier brings it back); locked games and built-in manuals stay as they are. No copy that fits: the best English one.</p>`;
ST.sEls={pre:[...ST.E.bsa.querySelectorAll(".bsa-pre")]};
ST.sEls.pre.forEach((d,j)=>{d.onmouseenter=()=>{if(ST.device==="mouse"&&ST.studio.i!==j){ST.studio.i=j;BSS.ui.render()}};d.onclick=()=>{ST.studio.i=j;mprefInput("a")}})}
function mprefUpdate(st){const P=(ST.mInfo&&ST.mInfo.prefs)||[],cur=(mCon(st.sys)||{}).pref||"best";ST.sEls.pre.forEach((el,j)=>{el.classList.toggle("sel",st.i===j);el.classList.toggle("inuse",P[j]&&P[j].id===cur)})}
async function mprefSave(sys,id){const bk="pref|"+sys;if(ST.mBusy[bk]||!api.manualPref)return;ST.mBusy[bk]=1;
try{const r=await api.manualPref({systemId:sys,pref:id});const c=mCon(sys);if(c)c.pref=(r&&r.pref)||id;
  if(r&&r.jobId){ST.jobSys[r.jobId]=sys;ST.sJobs[r.jobId]={id:r.jobId,label:`${mName(sys)} manuals`,done:0,total:0,state:"run",man:1};BSS.art.paintJob()}
  Object.keys(ST.mCands).forEach(k=>{if(k.startsWith(sys+"|"))ST.mCands[k].dirty=true});BSS.engine.play("toast");BSS.ui.toast(`${mName(sys)}: ${prefName(id)} · automatic downloads follow it`)}
catch(e){BSS.ui.toast(errMsg(e));BSS.engine.play("error")}delete ST.mBusy[bk];BSS.engine.bump()}
function mprefInput(a,rep){const st=ST.studio,P=(ST.mInfo&&ST.mInfo.prefs)||[],cols=4;if(!P.length){BSS.ui.render();return}
if(a==="left"||a==="right"){const n=st.i+(a==="right"?1:-1);if(n>=0&&n<P.length&&Math.floor(n/cols)===Math.floor(st.i/cols)){st.i=n;BSS.engine.play("tick",a==="right"?1:-1)}else if(a==="left"&&st.i%cols===0&&!rep){ST.focus="side";BSS.engine.play("tick",-1)}else if(!rep)BSS.engine.play("error")}
else if(a==="up"||a==="down"){const n=st.i+(a==="down"?cols:-cols);if(n>=0&&n<P.length){st.i=n;BSS.engine.play("tick",a==="down"?1:-1)}else if(a==="down"&&Math.floor(st.i/cols)<Math.floor((P.length-1)/cols)){st.i=P.length-1;BSS.engine.play("tick",1)}else if(!rep)BSS.engine.play("error")}
else if(a==="a"){const p=P[st.i];if(p){if(p.id===((mCon(st.sys)||{}).pref||"best")){BSS.ui.toast("Already in use");return}mprefSave(st.sys,p.id)}return}
BSS.ui.render()}
function mpBuild(st){if(st.zone===undefined){st.zone="parts";st.pr=0}
ST.E.bsa.innerHTML=`<div class="bsa-pk bsm-pk"><div class="bsa-parts"><div class="bsa-ghl"></div><div class="bsa-part on" data-r="0"><div class="th"></div><div class="tx"><div class="nm">Manual</div><div class="st"></div></div><span class="badge"></span></div>
  <div class="bsa-glock mini" role="switch"><span class="ic">${BSS.art.LOCK_SVG}</span><div class="tx"><b>Lock this manual</b><span></span></div><div class="sw"><i></i></div><span class="v"></span></div><div class="bsm-pref"></div></div>
  <div class="bsa-cw"><div class="bsa-ch"><h3>Manuals</h3><span></span></div><div class="bsa-cvp"><div class="bsa-cgrid"></div></div></div>
  <div class="bsa-pv bsm-pv"><div class="k">First page</div><div class="bsm-page"></div><div class="what"></div><div class="why"></div></div></div>`;
const q=s=>ST.E.bsa.querySelector(s);
ST.sEls={pk:q(".bsa-pk"),part:q(".bsa-part"),hl:q(".bsa-ghl"),lock:q(".bsa-glock"),pref:q(".bsm-pref"),ch:q(".bsa-ch span"),grid:q(".bsa-cgrid"),cards:new Map(),selI:-1,y:-1,cardsK:null,chl:null,page:q(".bsm-page"),what:q(".bsm-pv .what"),why:q(".bsm-pv .why")};
ST.sEls.part.onclick=()=>{ST.studio.zone="parts";ST.studio.pr=0;mpInput("a")};ST.sEls.lock.onclick=()=>{mpLockToggle(ST.studio)};ST.sEls.pref.onclick=()=>BSS.art.studioOpen({v:"mpref",sys:ST.studio.sys});
BSS.art.fadeFix(q(".bsa-cvp"))}
function mpCardHtml(x,pg){if(x.act)return `<div class="in act"><div class="im" style="height:${pg.imH}px"><span>${x.act==="undo"?"↶":x.act==="retry"?"↻":"+"}</span></div><div class="ed">${esc(M_ACT_L[x.act])}</div><div class="src">${esc(M_ACT_S[x.act])}</div></div><div class="use"></div>`;
const lr=[x.langName,x.regionName].filter(Boolean).join(" · ");
return `<div class="in"><div class="im" style="height:${pg.imH}px"></div><div class="ed" title="${esc(x.label||"")}">${esc(mShort(x))}</div><div class="src">${esc((M_SRC[x.source]||x.source||"")+(lr?" · "+lr:""))}</div>
  <div class="meta"><span class="chip${x.pages?"":" wait"}">${x.pages?x.pages+" pages":"Pages ?"}</span>${x.completeText?`<span class="chip ${x.complete?"hd":"warn"}">${esc(x.completeText)}</span>`:""}${x.qualityText?`<span class="chip${x.quality==="low"?" warn":""}">${esc(x.qualityText)}</span>`:""}</div></div><div class="use"></div>`}
function mpCards(st){const c=ST.mCands[mk(st.sys,st.file)],pg=BSS.artpick.pkGeo(),gr=ST.sEls.grid;ST.sEls.pk.classList.remove("spmode");ST.sEls.pk.style.gridTemplateColumns=`${pg.partsW}px ${pg.colW}px ${pg.pvW}px`;ST.sEls.pk.style.gap=pg.gap+"px";
ST.sEls.cards.forEach(d=>d.remove());ST.sEls.cards.clear();ST.sEls.selI=-1;ST.sEls.y=-1;ST.sEls.chl=null;gr.innerHTML="";gr.style.height="";
if(!c||c.list===null){gr.style.transform="";st.y=0;gr.innerHTML='<div class="bsa-empty">Looking for every manual of this game…</div>';return}
const L=msList(c);if(st.i>=L.length)st.i=L.length-1;if(st.i<0)st.i=0;
gr.style.height=Math.ceil(L.length/pg.cols)*pg.rowH+"px";ST.sEls.chl=document.createElement("div");ST.sEls.chl.className="bsa-chl";ST.sEls.chl.style.cssText=`width:${pg.cw}px;height:${pg.ch}px`;gr.prepend(ST.sEls.chl)}
function mpFill(st){const c=ST.mCands[mk(st.sys,st.file)],L=msList(c),pg=BSS.artpick.pkGeo(),r0=Math.max(0,Math.floor(st.y/pg.rowH)-1),r1=Math.ceil((st.y+pg.vpH)/pg.rowH)+1,i0=r0*pg.cols,i1=Math.min(L.length,(r1+1)*pg.cols);
ST.sEls.cards.forEach((d,i)=>{if(i<i0||i>=i1){d.remove();ST.sEls.cards.delete(i)}});
for(let i=i0;i<i1;i++){if(ST.sEls.cards.has(i))continue;const x=L[i],d=document.createElement("div");d.className="bsa-card";d._x=x;d.style.cssText=`width:${pg.cw}px;height:${pg.ch}px;transform:translate(${(i%pg.cols)*(pg.cw+pg.cg)}px,${Math.floor(i/pg.cols)*pg.rowH}px)`;
  d.innerHTML=mpCardHtml(x,pg);if(!x.act)BSS.art.slot(d.querySelector(".im"),x.thumb,x.thumb?'<div class="bsa-ph wait"></div>':BSS.art.phTitle(x.pdfOnly?"PDF · not turned into pages yet":mShort(x)));
  d.onmouseenter=()=>{if(ST.device==="mouse"&&(ST.studio.i!==i||ST.studio.zone)){ST.studio.i=i;ST.studio.zone=null;BSS.ui.render()}};d.onclick=()=>{ST.studio.i=i;ST.studio.zone=null;mpInput("a")};
  ST.sEls.grid.append(d);ST.sEls.cards.set(i,d)}}
const bigThumb=u=>u?String(u).replace(/([?&])t=360\b/,"$1t=900"):u;
function mpUpdate(st){const k=mk(st.sys,st.file),c=ST.mCands[k],L=msList(c),inParts=st.zone==="parts",cur=c&&c.list&&c.list.find(x=>x.inUse),busy=ST.mBusy[k];
ST.sEls.pk.classList.toggle("inparts",inParts);ST.sEls.hl.classList.toggle("focus",inParts&&st.pr===0);ST.sEls.lock.classList.toggle("cur",inParts&&st.pr===1);

const locked=!!(c&&c.locked),s=busy?(busy==="lock"?"One moment…":ST.mMsg[k]||"Working…"):!c||!c.list?"Looking…":!cur?"Missing · "+prefName(c.pref):(locked?"Locked":cur.origin==="studio"||cur.origin==="own"?"Your pick":"Follows "+prefName(c.pref))+(cur.completeText&&cur.complete===false?" · "+cur.completeText.toLowerCase():"");
const pick=!!(cur&&(cur.origin==="studio"||cur.origin==="own")),se=ST.sEls.part.querySelector(".st"),be=ST.sEls.part.querySelector(".badge"),bt=pick?"Your pick":locked?"Locked":"Console";if(se.textContent!==s)se.textContent=s;if(be.textContent!==bt){be.textContent=bt;be.className="badge "+(pick||locked?"b-lock":cur?"b-ok":"b-miss")}
BSS.art.slot(ST.sEls.part.querySelector(".th"),cur&&cur.thumb,'<div class="bsa-ph mini"></div>');
ST.sEls.lock.classList.toggle("on",locked);ST.sEls.lock.classList.toggle("busy",busy==="lock");const lt=busy==="lock"?"One moment…":locked?"Automatic downloads and a new console choice leave it as it is.":pick?"Off: a new console choice replaces picks too.":"Off: automatic downloads may swap it for a better match.",ls=ST.sEls.lock.querySelector(".tx span"),lv=ST.sEls.lock.querySelector(".v");if(ls.textContent!==lt)ls.textContent=lt;if(lv.textContent!==(locked?"On":"Off"))lv.textContent=locked?"On":"Off";
const pt=`${mName(st.sys)}: ${prefName((mCon(st.sys)||{}).pref||(c&&c.pref))} · change`;if(ST.sEls.pref.textContent!==pt)ST.sEls.pref.textContent=pt;
const sig=[!c||c.list===null?"w":L.length,c&&c.gen||0].join("|");if(ST.sEls.cardsK!==sig){ST.sEls.cardsK=sig;mpCards(st)}
const n=c&&c.list?c.list.length:0,t=!c||!c.list?"":c.err?c.err:c.searching?`${n} so far · still looking…`:!n?(c.offline?"couldn't reach the manual sites · check the connection, then Try again":"no manual found online · add a PDF of your own"):`${n} manual${n===1?"":"s"} · best match for ${prefName(c.pref)} first`;if(ST.sEls.ch.textContent!==t)ST.sEls.ch.textContent=t;
if(L.length){const pg=BSS.artpick.pkGeo(),r=Math.floor(st.i/pg.cols),top=r*pg.rowH,maxY=Math.max(0,Math.ceil(L.length/pg.cols)*pg.rowH-pg.vpH+20);
  if(top<st.y+6)st.y=Math.max(0,top-12);else if(top+pg.ch>st.y+pg.vpH-10)st.y=top+pg.ch-pg.vpH+26;st.y=Math.max(0,Math.min(st.y,maxY));
  mpFill(st);if(ST.sEls.y!==st.y){ST.sEls.grid.style.transform=st.y?`translateY(${-st.y}px)`:"";ST.sEls.y=st.y}
  const want=inParts?-1:st.i;if(ST.sEls.selI!==want){const a=ST.sEls.cards.get(ST.sEls.selI);if(a)a.classList.remove("sel");ST.sEls.selI=want}const b=ST.sEls.cards.get(want);if(b&&!b.classList.contains("sel"))b.classList.add("sel");
  if(ST.sEls.chl){ST.sEls.chl.style.opacity=inParts?"0":"";const tt=`translate(${(st.i%pg.cols)*(pg.cw+pg.cg)}px,${r*pg.rowH}px)`;if(ST.sEls.chl._t!==tt){ST.sEls.chl._t=tt;ST.sEls.chl.style.transform=tt}}
  ST.sEls.cards.forEach(d=>{const x=d._x,u=d.querySelector(".use"),tx=busy===x.key?(ST.mMsg[k]||"Downloading…"):x.inUse?(locked?"In use · locked":"In use"):""; if(u.textContent!==tx){u.textContent=tx;u.classList.toggle("on",!!tx)}})}

const x0=inParts?cur:L[st.i],x=x0&&!x0.act?x0:null;BSS.art.slot(ST.sEls.page,x&&bigThumb(x.thumb),x?BSS.art.phTitle(mShort(x)):x0&&x0.act?`<div class="bsa-ph"><span>${esc(M_ACT_L[x0.act])}</span></div>`:'<div class="bsa-ph"><span>No manual yet</span></div>');
const what=x?mShort(x):x0&&x0.act?M_ACT_L[x0.act]:"",why=x?[(M_SRC[x.source]||x.source)+([x.langName,x.regionName].filter(Boolean).length?" · "+[x.langName,x.regionName].filter(Boolean).join(" · "):""),(x.pages?x.pages+" pages":"")+(x.completeText?" · "+x.completeText:""),x.qualityText,x.inUse?(locked?"In use and locked: nothing automatic replaces it.":"In use now."):"A uses it (your pick: a new console choice replaces it unless the manual is locked); the manual it replaces is kept."].filter(Boolean).join(". "):x0&&x0.act?M_ACT_S[x0.act]+".":"";
if(ST.sEls.what.textContent!==what)ST.sEls.what.textContent=what;if(ST.sEls.why.textContent!==why)ST.sEls.why.textContent=why}
async function mpLockToggle(st){const c=ST.mCands[mk(st.sys,st.file)];await mgLock(st.sys,st.file,!(c&&c.locked))}
async function mpUse(st,x){const k=mk(st.sys,st.file),c=ST.mCands[k];if(ST.mBusy[k])return;if(x.inUse){BSS.ui.toast("Already in use");return}
ST.mBusy[k]=x.key;ST.mMsg[k]="Downloading…";BSS.engine.play("tick",1);BSS.engine.bump();
try{const r=await api.manualUse({systemId:st.sys,file:st.file,key:x.key});if(c){c.locked=!!(r&&r.locked);c.canUndo=!!(r&&r.canUndo)}BSS.engine.play("toast");BSS.ui.toast(`Manual: ${mShort(x)} · your pick`);if(!x.inUse){st.i=0;msLoadCands(st.sys,st.file,true)}}
catch(e){BSS.ui.toast(errMsg(e));BSS.engine.play("error")}delete ST.mBusy[k];delete ST.mMsg[k];msAfter(st.sys);BSS.engine.bump()}
async function mpUndo(st){const k=mk(st.sys,st.file);if(ST.mBusy[k])return;ST.mBusy[k]="undo";ST.mMsg[k]="Undoing…";BSS.engine.bump();
try{await api.manualUndo({systemId:st.sys,file:st.file});BSS.engine.play("toast");BSS.ui.toast("The previous manual is back");st.i=0;msLoadCands(st.sys,st.file,true)}catch(e){BSS.ui.toast(errMsg(e));BSS.engine.play("error")}delete ST.mBusy[k];delete ST.mMsg[k];msAfter(st.sys);BSS.engine.bump()}
async function mpOwn(st){const k=mk(st.sys,st.file);if(ST.mBusy[k]||!api.manualOwn)return;ST.mBusy[k]="own";ST.mMsg[k]="Choose a PDF…";BSS.engine.play("open");BSS.engine.bump();
try{const r=await api.manualOwn({systemId:st.sys,file:st.file});if(!(r&&r.canceled)){BSS.engine.play("toast");BSS.ui.toast("Your PDF is this game's manual now · your pick");st.i=0;msLoadCands(st.sys,st.file,true)}}catch(e){BSS.ui.toast(errMsg(e));BSS.engine.play("error")}delete ST.mBusy[k];delete ST.mMsg[k];msAfter(st.sys);BSS.engine.bump()}
function mpInput(a,rep){const st=ST.studio,c=ST.mCands[mk(st.sys,st.file)],L=msList(c),pg=BSS.artpick.pkGeo();
if(a==="y"){mpLockToggle(st);return}
if(a==="x"){BSS.art.studioOpen({v:"mpref",sys:st.sys});return}

if(st.zone==="parts"){
  if(a==="up"||a==="down"){const n=(st.pr||0)+(a==="down"?1:-1);if(n<0||n>1){if(!rep)BSS.engine.play("error")}else{st.pr=n;BSS.engine.play("tick",a==="down"?1:-1)}}
  else if(a==="a"){if(st.pr===1){mpLockToggle(st);return}if(!L.length){BSS.engine.play("error");return}const u=L.findIndex(x=>x.inUse);st.i=Math.max(0,u);st.zone=null;BSS.engine.play("open")}
  else if(a==="right"){if(!rep)BSS.engine.play("error")}else if(a==="left"){if(!rep){ST.focus="side";BSS.engine.play("tick",-1)}}
  BSS.ui.render();return}
if(!L.length){if(a==="left"&&!rep){st.zone="parts";st.pr=0;BSS.engine.play("tick",-1);BSS.ui.render()}return}
if(a==="left"){if(st.i%pg.cols>0){st.i--;BSS.engine.play("tick",-1)}else if(!rep){st.zone="parts";st.pr=0;BSS.engine.play("tick",-1)}}
else if(a==="right"){if(st.i<L.length-1&&st.i%pg.cols<pg.cols-1){st.i++;BSS.engine.play("tick",1)}else if(!rep)BSS.engine.play("error")}
else if(a==="up"){if(st.i>=pg.cols){st.i-=pg.cols;BSS.engine.play("tick",-1)}else if(!rep)BSS.engine.play("error")}
else if(a==="down"){if(st.i+pg.cols<L.length){st.i+=pg.cols;BSS.engine.play("tick",1)}else if(Math.floor(st.i/pg.cols)<Math.floor((L.length-1)/pg.cols)){st.i=L.length-1;BSS.engine.play("tick",1)}else if(!rep)BSS.engine.play("error")}
else if(a==="lt"||a==="rt"){st.i=Math.max(0,Math.min(L.length-1,st.i+(a==="rt"?2:-2)*pg.cols))}
else if(a==="home"||a==="end")st.i=a==="home"?0:L.length-1;
else if(a==="a"){const x=L[st.i];if(!x)return;if(x.act==="own")mpOwn(st);else if(x.act==="undo")mpUndo(st);else if(x.act==="retry"){c.list=null;ST.sSig="";msLoadCands(st.sys,st.file,true);BSS.ui.render()}else mpUse(st,x);return}
BSS.ui.render()}
function msRender(st){const nm=mName(st.sys),c=mCon(st.sys),g=st.file?mgGame(st.sys,st.file):null,full=g?g.title:st.title||"",e=ST.mGames[st.sys];
const H0={mgames:[`Box art & manuals  ›  ${nm} manuals`,`${nm} manuals`,()=>{const L=e&&e.list||[],n=L.length||(c?c.total:0),have=e&&e.list?L.filter(x=>x.status!=="missing").length:c?c.have:0,lk=e&&e.list?L.filter(x=>x.locked).length:c?c.locked:0;return `${have} of ${n} game${n===1?"":"s"} have a manual · ${prefName(c&&c.pref)}${lk?` · ${lk} locked`:""}`}],
  mpref:[`Box art & manuals  ›  ${nm} manuals  ›  Choice`,`Which manuals for ${nm}?`,()=>"One tap. Blackstone's automatic downloads follow it, now and for new games."],
  mpick:[`Box art & manuals  ›  ${nm}  ›  ${BSS.render.truncEnd(full,40)}  ›  Manual`,full,()=>{const cc=ST.mCands[mk(st.sys,st.file)];return !cc||!cc.list?"Looking for every manual of this game…":cc.searching?"Every manual found for this game, side by side. Still looking online…":"A uses one as your pick and sets the old one aside (Undo brings it back)."}]}[st.v];
if(ST.E.crumb.textContent!==H0[0])ST.E.crumb.textContent=H0[0];if(ST.E.title.textContent!==H0[1])ST.E.title.textContent=H0[1];const ld=H0[2]();if(ST.E.lead.textContent!==ld)ST.E.lead.textContent=ld;
const sig=[st.v,st.sys,st.file||"",st.filter||"",e&&e.list?"L":"-",st.v==="mpref"&&ST.mInfo?"P":"-"].join("|");
if(sig!==ST.sSig){ST.sSig=sig;ST.sGeo=null;BSS.art.geo();({mgames:mgBuild,mpref:mprefBuild,mpick:mpBuild})[st.v](st);
  const vk=st.v+"|"+st.sys+"|"+(st.file||"");if(vk!==ST.sViewK){ST.sViewK=vk;if(ST.E.bsa.animate&&!document.body.classList.contains("bss-reduce"))ST.E.bsa.animate([{opacity:.35,transform:"translateY(10px)"},{opacity:1,transform:"none"}],{duration:160,easing:"cubic-bezier(.2,.8,.2,1)"})}}
({mgames:mgUpdate,mpref:mprefUpdate,mpick:mpUpdate})[st.v](st);BSS.art.paintJob()}
function msHints(st){const L=[],H=(ks,label,a)=>`<div class="h"${a?` data-a="${a}"`:""}><span class="ks">${ks}</span>${esc(label)}</div>`,pad=ST.device==="pad";
const dirs=(v,h)=>pad?(v?BSS.ui.G("ud"):"")+(h?BSS.ui.G("lr"):""):BSS.ui.kc(v&&h?"↑↓←→":v?"↑ ↓":"← →"),lbrb=pad?BSS.ui.G("lb")+BSS.ui.G("rb"):BSS.ui.kc("Tab");
if(st.v==="mgames"){const g=mgList(st)[st.i];if(st.zone==="top")L.push(H(dirs(0,1),"Move"),H(BSS.ui.G("a","Enter"),st.ti===4?"Console choice":"Show","a"));else{L.push(H(dirs(1,1),"Browse"),H(BSS.ui.G("a","Enter"),"Choose manual","a"));if(g)L.push(H(BSS.ui.G("y","Del"),g.locked?"Unlock":"Lock","y"))}
  L.push(H(BSS.ui.G("x","F1"),"Console choice","x"),H(lbrb,"Filter","rb"))}
else if(st.v==="mpref")L.push(H(dirs(1,1),"Move"),H(BSS.ui.G("a","Enter"),`Use for ${mName(st.sys)}`,"a"));
else{const c=ST.mCands[mk(st.sys,st.file)],locked=!!(c&&c.locked);
  if(st.zone==="parts")L.push(H(dirs(1,0),"Move"),H(BSS.ui.G("a","Enter"),st.pr===1?(locked?"Unlock":"Lock"):"Choose a manual","a"));
  else{const x=msList(c)[st.i];L.push(H(dirs(1,1),"Manuals"));if(x)L.push(H(BSS.ui.G("a","Enter"),x.act?M_ACT_L[x.act]:x.inUse?"In use":"Use this","a"));L.push(H(BSS.ui.G("y","Del"),locked?"Unlock":"Lock","y"))}
  L.push(H(BSS.ui.G("x","F1"),"Console choice","x"))}
L.push(H(BSS.ui.G("b","Esc"),"Back","b"));return L.join("")}
function msInput(a,rep){const st=ST.studio;

if(a==="b"){BSS.art.studioBack();return}if(a==="start"){BSS.shelf.close();return}
({mgames:mgInput,mpref:mprefInput,mpick:mpInput})[st.v](a,rep)}
function openManualFromArt(){const st=ST.studio;if(!st||!api.manualStudio)return;BSS.art.studioOpen({v:"mpick",sys:st.sys,file:st.file,title:st.title})}
function renderStudio(){if(MV[ST.studio.v]){msRender(ST.studio);return}const st=ST.studio,nm=BSS.art.conName2(st.sys),g=st.file?BSS.art.gameOf(st.sys,st.file):null,full=g?g.title:st.title||"",title=BSS.render.truncEnd(full,40);
const H0={games:[`Box art & manuals  ›  ${nm}`,`${nm} art`,()=>{const e=ST.sGames[st.sys],c=BSS.art.conOf(st.sys),n=e&&e.list?e.list.length:c?c.total:0,lk=e&&e.list?e.list.filter(BSS.art.isLocked).length:c?c.locked:0;const jt=BSS.art.conJobText(st.sys);const nc=e&&e.list?e.list.filter(x=>!(x.art&&x.art.front)).length:0;return `${n} game${n===1?"":"s"}${nc?` · ${nc} without a cover`:""}${lk?` · ${lk} with picks or locked`:""}${jt?" · "+jt:""}`}],
  style:[`Box art & manuals  ›  ${nm}  ›  Shelf style`,`How should ${nm} look?`,()=>"Pick one. It changes every game except locked ones, your picks too (Lock this game keeps a game as it is). Replaced pictures go to the replaced folder; Undo brings them back."],

  pick:[`Box art & manuals  ›  ${nm}  ›  ${title}`,full,()=>BSS.art.isFrozen(g)?"This game is locked as it is: nothing automatic changes it. Your own changes here still work.":""]}[st.v];
if(ST.E.crumb.textContent!==H0[0])ST.E.crumb.textContent=H0[0];if(ST.E.title.textContent!==H0[1])ST.E.title.textContent=H0[1];const ld=H0[2]();if(ST.E.lead.textContent!==ld)ST.E.lead.textContent=ld;
if(ST.E.renameBtn){const canRename=st.v==="pick"&&!!st.file&&!!api.renameGame;ST.E.renameBtn.classList.toggle("on",canRename);if(!canRename&&ST.E.titleedit&&ST.E.titleedit.classList.contains("on")){ST.E.titleedit.classList.remove("on");ST.E.titleedit.value=""}}

const e=ST.sGames[st.sys],sig=[st.v,st.sys,st.file||"",st.v==="pick"?"":st.part||"",st.filter||"",e&&e.list?"L":"-"].join("|");
if(sig!==ST.sSig){ST.sSig=sig;ST.sGeo=null;BSS.art.geo();({games:BSS.art.gamesBuild,style:BSS.art.styleBuild,pick:BSS.artpick.pickBuild})[st.v](st);
  const vk=st.v+"|"+st.sys+"|"+(st.file||"");if(vk!==ST.sViewK){ST.sViewK=vk;if(ST.E.bsa.animate&&!document.body.classList.contains("bss-reduce"))ST.E.bsa.animate([{opacity:.35,transform:"translateY(10px)"},{opacity:1,transform:"none"}],{duration:160,easing:"cubic-bezier(.2,.8,.2,1)"})}}
({games:BSS.art.gamesUpdate,style:BSS.art.styleUpdate,pick:BSS.artpick.pickUpdate})[st.v](st);BSS.art.paintJob()}
function studioHints(){if(MV[ST.studio.v])return msHints(ST.studio);const st=ST.studio,L=[],H=(ks,label,a)=>`<div class="h"${a?` data-a="${a}"`:""}><span class="ks">${ks}</span>${esc(label)}</div>`,pad=ST.device==="pad";
const dirs=(v,h)=>pad?(v?BSS.ui.G("ud"):"")+(h?BSS.ui.G("lr"):""):BSS.ui.kc(v&&h?"↑↓←→":v?"↑ ↓":"← →"),lbrb=pad?BSS.ui.G("lb")+BSS.ui.G("rb"):BSS.ui.kc("Tab");
if(st.v==="games"){const g=BSS.art.gamesList(st)[st.i];
  if(st.zone==="top"){const x=(ST.sEls.items||[])[st.ti]||{};L.push(H(dirs(0,1),"Move"),H(BSS.ui.G("a","Enter"),x.k==="style"?"Shelf style":x.k==="fix"?"Download":"Show","a"))}else{L.push(H(dirs(1,1),"Browse"),H(BSS.ui.G("a","Enter"),"Choose art","a"));if(g)L.push(H(BSS.ui.G("y","Del"),BSS.art.isFrozen(g)?"Unlock game":"Lock game","y"))}
  L.push(H(BSS.ui.G("x","F1"),"Shelf style","x"),H(lbrb,"Filter","rb"))}
else if(st.v==="style"&&st.zone==="sreg"){L.push(H(dirs(0,1),"Region or HD"),H(BSS.ui.G("a","Enter"),`Complete sets for ${BSS.art.conName2(st.sys)}`,"a"),H(dirs(1,0),"Move"))}
else if(st.v==="style"){L.push(H(dirs(0,1),st.zone==="reg"?"Region":st.zone==="pp"?"Part":"Style"),H(BSS.ui.G("a","Enter"),st.zone==="pp"?"Change look":`Use for ${BSS.art.conName2(st.sys)}`,"a"),H(dirs(1,0),st.zone==="pre"?(st.i===2?"Region":"Per part"):"Move"));if(BSS.art.conJob(st.sys))L.push(H(BSS.ui.G("y","Del"),"Stop re-fetch","y"))}
else if(st.v==="pick"&&st.zone==="flt"){L.push(H(dirs(0,1),"Filter"),H(BSS.ui.G("a","Enter"),"Change","a"),H(BSS.ui.G("view","F"),"Done","flt"))}
else if(st.v==="pick"&&st.view==="sets"&&st.zone!=="parts"){const x=BSS.artpick.pkList(st,null)[st.i];L.push(H(dirs(1,1),"Sets"));if(x)L.push(H(BSS.ui.G("a","Enter"),x.act?BSS.artpick.ACT_L[x.act]:"Use this set","a"));L.push(H(BSS.ui.G("y","Del"),BSS.art.isFrozen(BSS.art.gameOf(st.sys,st.file))?"Unlock game":"Lock game","y"))}
else if(st.v==="pick"&&st.zone==="parts"&&st.pr===-1){L.push(H(dirs(0,1),"Part"),H(BSS.ui.G("a","Enter"),"Choose a set","a"))}
else if(st.zone==="parts"){const g=BSS.art.gameOf(st.sys,st.file),sw=st.pr===BSS.artpick.PK_LOCK(st),man=st.pr===BSS.artpick.PK_MAN(st)&&!sw;L.push(H(dirs(0,1),"Part"),H(BSS.ui.G("a","Enter"),sw?(BSS.art.isFrozen(g)?"Unlock game":"Lock game"):man?"Choose manual":"Choose versions","a"));if(!sw&&!man&&st.fItems&&st.fItems.length)L.push(H(BSS.ui.G("view","F"),"Filters","flt"));if(BSS.art.lockOf(g,st.part)&&!sw&&!man)L.push(H(BSS.ui.G("x","F1"),"Back to shelf style","x"))}
else{const c=ST.sCands[BSS.art.ckP(st)],g=BSS.art.gameOf(st.sys,st.file),x=BSS.artpick.pkList(st,c)[st.i];L.push(H(lbrb,"Part","rb"),H(dirs(1,1),"Versions"));if(st.fItems&&st.fItems.length)L.push(H(BSS.ui.G("view","F"),BSS.art.fltOn()?"Filters ·  on":"Filters","flt"));
  if(x)L.push(H(BSS.ui.G("a","Enter"),x.act?BSS.artpick.ACT_L[x.act]:x.inUse&&BSS.art.lockOf(g,st.part)?"In use":"Use this","a"));
  if(BSS.art.lockOf(g,st.part))L.push(H(BSS.ui.G("x","F1"),"Back to shelf style","x"));if(g)L.push(H(BSS.ui.G("y","Del"),BSS.art.isFrozen(g)?"Unlock game":"Lock game","y"))}
L.push(H(BSS.ui.G("b","Esc"),st.v==="pick"&&st.zone!=="parts"?"Parts":"Back","b"));return L.join("")}
function studioInput(a,rep){const st=ST.studio;if(MV[st.v]){msInput(a,rep);return}
if(a==="b"&&st.v==="pick"&&st.zone==="flt"){st.zone=st.fPrev===undefined?"parts":st.fPrev;if(st.zone==="parts")st.pr=BSS.artpick.prOf(st);BSS.engine.play("back");BSS.ui.render();return}
if(a==="b"&&st.v==="pick"&&st.zone!=="parts"){st.zone="parts";st.pr=BSS.artpick.prOf(st);BSS.engine.play("back");BSS.ui.render();return}
if(a==="b"){BSS.art.studioBack();return}if(a==="start"){BSS.shelf.close();return}
if(a==="home"||a==="end"){if(st.v==="games"||st.v==="pick"){(st.v==="games"?BSS.art.gamesInput:BSS.artpick.pickInput)(a,rep);return}return}
({games:BSS.art.gamesInput,style:BSS.art.styleInput,pick:BSS.artpick.pickInput})[st.v](a,rep)}
ST.subSig="";;
function renderSubnav(){const artI=ST.SECTIONS.findIndex(s=>s.id==="art"),nav=ST.sideNavs[artI];if(!nav)return;let el=ST.E.side.querySelector(".bss-subnav");
const show=!!(ST.studio&&ST.sInfo&&ST.sInfo.consoles.length&&!ST.results);if(!show){if(el&&el.classList.contains("on"))el.classList.remove("on");return}
if(!el){el=document.createElement("div");el.className="bss-subnav";nav.after(el)}
const sig=ST.sInfo.consoles.map(c=>c.id+c.total).join();if(sig!==ST.subSig||!el.children.length){ST.subSig=sig;el.innerHTML=ST.sInfo.consoles.map(c=>`<div class="bss-snav" data-id="${esc(c.id)}"><span class="dot"></span><span>${esc(c.name)}</span><span class="n">${c.total}</span></div>`).join("");
  el.querySelectorAll(".bss-snav").forEach(d=>d.onclick=()=>{if(ST.studio&&ST.studio.sys===d.dataset.id&&ST.studio.v==="games"&&!ST.stack.length)return;

    let moved=false;if(ST.sub&&ST.sub.id!=="art-studio"){const at=BSS.engine.rowsOf(BSS.engine.expand(ST.SECTIONS[artI])).findIndex(r=>r.pg==="art-studio");if(at>=0){ST.sub={kind:"more",id:"art-studio"};ST.subRet=at;moved=true}}
    BSS.art.studioOpen({v:"games",sys:d.dataset.id},true);if(moved)ST.sRet=-1})}

el.classList.add("on");el.querySelectorAll(".bss-snav").forEach(d=>{const id=d.dataset.id,j=BSS.art.conJob(id),c=BSS.art.conOf(id),t=j?`${j.done||0}/${j.total||"…"}`:String(c?c.total:"");d.classList.toggle("cur",id===ST.studio.sys);d.classList.toggle("job",!!j);const n=d.lastChild;if(n.textContent!==t)n.textContent=t})}
BSS.manual={MV,M_ACT_L,M_ACT_S,M_FILTERS,M_FLAG,M_SRC,M_ST,bigThumb,mCon,mName,mShort,manualRows,mgBuild,mgCount,mgGame,mgInput,mgList,mgLock,mgRow,mgTileFill,mgTileHtml,mgUpdate,mk,mpBuild,mpCardHtml,mpCards,mpFill,mpInput,mpLockToggle,mpOwn,mpUndo,mpUpdate,mpUse,mprefBuild,mprefInput,mprefSave,mprefUpdate,msAfter,msHints,msInput,msList,msLoad,msLoadCands,msLoadGames,msLoadInfo,msRender,onManCand,onManJob,openManualFromArt,prefName,renderStudio,renderSubnav,studioHints,studioInput};
})();
