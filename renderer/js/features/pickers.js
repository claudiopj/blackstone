(function(){
"use strict";
const BS=window.BS,S=BS.S;
const {ANDROID,api,hasGames,play_}=BS.core;
S.bp=null;
S.nextBuild=null;;
const needsBuild=(g,s)=>!!(g&&s&&g.kind==="rom"&&s.id==="sw2"&&api.sw2Builds&&!(S.nextBuild&&S.nextBuild.id===g.id)&&!(S.cfgInfo&&((S.cfgInfo.config.systems||{}).sw2||{}).askBuild===false));
async function pickBuild(g){
  let r=null;try{r=await api.sw2Builds(g.file)}catch{}
  if(!r||!r.builds||!r.builds.length)return "";
  if(S.bp||(S.mode!=="browse"&&S.mode!=="details"))return null;

  if(r.nup&&!r.builds.some(b=>b.nup)){play_("error");BS.overlays.toast("None of your Switch 2 builds can open .nup games. Add a newer Eglantine build.");return null}
  return new Promise(res=>{
    const el=document.createElement("div");el.className="buildpick";
    const card=document.createElement("div");card.className="bp-card";card.setAttribute("role","dialog");card.setAttribute("aria-label","Choose a build");
    const t=document.createElement("div");t.className="bp-title";t.textContent="Start in which build?";
    const sub=document.createElement("div");sub.className="bp-game";sub.textContent=g.title;card.append(t,sub);
    const rows=r.builds.map((b,j)=>{const row=document.createElement("button");row.type="button";row.className="bp-row";const off=r.nup&&!b.nup;row.disabled=off;
      const n=document.createElement("b");n.textContent=b.label;const d=document.createElement("span");d.textContent=off?"can't open .nup games":new Date(b.date).toLocaleDateString(undefined,{month:"short",day:"numeric"});row.append(n,d);
      row.addEventListener("click",()=>{if(!off&&S.bp){S.bp.i=j;bpChoose()}});row.addEventListener("pointerenter",()=>{if(!off&&S.bp&&S.inputMode==="pointer"){S.bp.i=j;bpRender()}});card.append(row);return row});

    const builds=r.builds.slice();
    if(api.sw2AddBuild&&api.pick){const row=document.createElement("button");row.type="button";row.className="bp-row bp-add";const n=document.createElement("b");n.textContent="+ Add another emulator…";const d=document.createElement("span");d.textContent="eglantine.exe, lichii.exe…";row.append(n,d);
      const j=rows.length;row.addEventListener("click",()=>{if(S.bp){S.bp.i=j;bpChoose()}});row.addEventListener("pointerenter",()=>{if(S.bp&&S.inputMode==="pointer"){S.bp.i=j;bpRender()}});card.append(row);rows.push(row);builds.push({add:true})}
    const f=document.createElement("div");f.className="bp-foot";f.textContent=`${BS.padui.btnWord("a")} start · ${BS.padui.btnWord("back")} back`;card.append(f);
    el.append(card);el.addEventListener("click",e=>{if(e.target===el)bpDone(null)});document.body.append(el);

    let i0=r.builds.findIndex(b=>b.exe===r.first);if(i0<0||rows[i0].disabled)i0=Math.max(0,rows.findIndex(x=>!x.disabled));
    const done=v=>{if(v!==BP_ADD)return res(v);bpAdd().then(()=>pickBuild(g)).then(res,()=>res(null))};
    S.bp={el,rows,builds,i:i0,res:done,prev:S.mode};S.mode="build";bpRender();
    requestAnimationFrame(()=>el.classList.add("on"));BS.audio.sfx.flip();
  });
}
function bpRender(){if(S.bp)S.bp.rows.forEach((r,j)=>r.classList.toggle("on",j===S.bp.i))}
function bpMove(d){if(!S.bp)return;const n=S.bp.rows.length;let j=S.bp.i;for(let k=0;k<n;k++){j=(j+d+n)%n;if(!S.bp.rows[j].disabled)break}if(j!==S.bp.i){S.bp.i=j;play_("tick",{dir:d});bpRender()}}
function bpChoose(){if(S.bp&&!S.bp.rows[S.bp.i].disabled)bpDone(S.bp.builds[S.bp.i].add?BP_ADD:S.bp.builds[S.bp.i].exe)}
const BP_ADD="\u0000add";
async function bpAdd(){const f=await api.pick({kind:"file",title:"Choose a Switch 2 emulator (eglantine.exe, lichii.exe, orchid.exe…)",filters:/Win/.test(navigator.platform)?[{name:"Programs",extensions:["exe"]}]:undefined}).catch(()=>null),x=typeof f==="string"?f:f&&f.path;
  if(!x)return;try{await api.sw2AddBuild(x);BS.overlays.toast("Emulator added");

    try{const c=(await api.getConfig()).config;if(S.cfgInfo&&S.cfgInfo.config&&c&&c.systems)S.cfgInfo.config.systems.sw2=c.systems.sw2}catch{}}catch(e){BS.overlays.toast(String(e&&e.message||e).replace(/^Error invoking remote method '[^']+': (Error: )?/,""))}}
function bpDone(exe){if(!S.bp)return;const b=S.bp;S.bp=null;S.mode=b.prev;b.el.classList.remove("on");setTimeout(()=>b.el.remove(),260);if(exe==null||exe==="")BS.audio.sfx.back();b.res(exe||null)}
S.cp=null;
S.cpReturn=null;;
async function pcCoverOpen(g,term,batch,part){if(BS.applyUi.kidBlock())return;
  if(!api.pcCoverOptions||S.cp||S.bp||(S.mode!=="browse"&&S.mode!=="details"))return;
  part=part||"front";
  const partLabel={front:"cover",back:"back cover",spine:"spine",disc:"disc",logo:"logo"}[part]||part;
  const el=document.createElement("div");el.className="buildpick coverpick";
  const card=document.createElement("div");card.className="bp-card";card.setAttribute("role","dialog");card.setAttribute("aria-label","Choose a cover");
  const t=document.createElement("div");t.className="bp-title";t.textContent=batch?`Choose a cover · ${batch.i+1} of ${batch.list.length}`:`Choose a ${partLabel}`;
  const sub=document.createElement("div");sub.className="bp-game";sub.textContent=g.title;
  const note=document.createElement("div");note.className="cp-note";note.textContent="Looking for options…";
  const partsRow=document.createElement("div");partsRow.className="cp-parts";partsRow.style.display="flex";partsRow.style.gap="8px";partsRow.style.flexWrap="wrap";partsRow.style.margin="6px 0 2px 0";
  [["front","Front"],["back","Back"],["spine","Spine"],["disc","Disc"],["logo","Logo"]].forEach(([k,label])=>{const b=document.createElement("button");b.type="button";b.className="bp-row";b.style.padding="6px 10px";b.style.minWidth="0";b.style.flex="0 0 auto";b.textContent=label;b.classList.toggle("on",k===part);b.addEventListener("click",()=>{if(!S.cp||S.cp.busy||S.cp.part===k)return;cpDone();pcCoverOpen(g,term,batch,k)});partsRow.append(b)});
  const grid=document.createElement("div");grid.className="cp-grid"+(part==="logo"?" logos":"");
  const f=document.createElement("div");f.className="bp-foot";f.textContent=`${BS.padui.btnWord("a")} use · LB/RB part · ${BS.padui.btnWord("back")} back`;
  card.append(t,sub,partsRow,note,grid,f);el.append(card);el.addEventListener("click",e=>{if(e.target===el){cpDone();BS.audio.sfx.back()}});document.body.append(el);
  if(batch)f.textContent=`${BS.padui.btnWord("a")} use · ${BS.padui.btnWord("back")} stop`;
  S.cp={el,grid,note,g,term:term||"",part,items:[],tiles:[],i:0,prev:S.mode==="details"?"browse":S.mode,busy:false,batch:batch||null,advance:false};if(S.mode==="details")BS.notes.closeDetails(true);S.mode="cover";
  requestAnimationFrame(()=>el.classList.add("on"));BS.audio.sfx.flip();
  let r=null;try{r=await api.pcCoverOptions(g.id,term||"",part)}catch(e){if(S.cp&&S.cp.g===g)S.cp.note.textContent=String(e&&e.message||e);r={list:[],sgdb:true,current:false}}
  if(!S.cp||S.cp.g!==g)return;


  const items=[...(batch?[{act:"skip",icon:"→",label:"Skip this game",sub:batch.i+1<batch.list.length?"On to the next":"The last one"}]:[]),...(!batch?[{act:"search",icon:"⌕",label:"Search by name…",sub:term?`Now: ${term}`:"Another name to look up"}]:[]),{act:"own",icon:"+",label:"A picture of yours",sub:"JPG, PNG or WebP"},...(r.current?[{act:"reset",icon:"↺",label:`Automatic ${partLabel}`,sub:"Go back to it"}]:[]),
    ...(r.list||[]).map(x=>({key:x.key,thumb:x.thumb,label:x.label,sub:x.sub||""})),
    ...(!r.sgdb&&!batch&&window.Setup&&Setup.open?[{act:"sgdb",icon:"",acct:true,label:"Add SteamGridDB",sub:"Dozens more covers · free key"}]:[])];
  const L=r.list||[],n=L.filter(x=>x.source==="steamgriddb").length,ns=L.filter(x=>x.source==="steamstore"||x.source==="steam").length;
  S.cp.note.textContent=n?`${n} cover${n===1?"":"s"} from SteamGridDB${term?` for "${term}"`:""}${ns?", and Steam's own":""}.`
    :term?(ns?`Steam's cover${ns===1?"":"s"} for "${term}".${r.sgdb?" SteamGridDB has none.":""}`:`Nothing found for "${term}". Try another name.`)
    :r.sgdb?(ns?"Steam's own cover. SteamGridDB has none for this game.":"SteamGridDB has no covers for this game. Search by name, or use a picture of yours.")
    :ns?"Steam's own cover. For dozens more, add a free SteamGridDB key.":"No cover under this name on Steam. Search by name, use a picture of yours, or add a free SteamGridDB key for dozens more.";
  const cpFitLogo=(img,ar)=>{try{const d=img.parentElement;if(!d)return;const w=d.clientWidth||240,h=d.clientHeight||135;const r=ar||(img.naturalWidth&&img.naturalHeight?img.naturalWidth/img.naturalHeight:3);if(r>=3){img.style.width="96%";img.style.height="auto"}else if(r>=1.7){img.style.width="88%";img.style.height="auto"}else{img.style.width="auto";img.style.height="90%"}}catch{}};
  cpFitLogo.g=cpFitLogo;
  S.cp.items=items;S.cp.tiles=items.map((it,j)=>{const b=document.createElement("button");b.type="button";b.className="cp-tile";
    if(it.acct)b.classList.add("acct");
    const im=document.createElement("div");im.className="im";
    if(it.thumb&&S.cp&&S.cp.part==="logo"){const lg=document.createElement("img");lg.className="cp-logo";lg.alt="";lg.decoding="async";lg.loading="lazy";lg.onload=()=>cpFitLogo(lg);
      if(typeof BS.tabs.cleanLogo==="function")BS.tabs.cleanLogo(it.thumb).then(x=>{if(x&&x.url){lg.onload=()=>cpFitLogo(lg,x.ar);lg.src=x.url}else lg.src=it.thumb}).catch(()=>{lg.src=it.thumb});else lg.src=it.thumb;
      im.append(lg)}
    else if(it.thumb)im.style.backgroundImage=`url("${String(it.thumb).replace(/"/g,"%22")}")`;else if(it.acct)im.innerHTML='<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="8" cy="15" r="4"/><path d="M11 12l9-9M17 6l3 3M15 8l2 2"/></svg>';else im.textContent=it.icon||"";
    const l=document.createElement("b");l.textContent=it.label;const s=document.createElement("span");s.textContent=it.sub;b.append(im,l,s);
    b.addEventListener("click",()=>{if(S.cp){S.cp.i=j;cpRender();cpChoose()}});b.addEventListener("pointerenter",()=>{if(S.cp&&S.inputMode==="pointer"){S.cp.i=j;cpRender()}});grid.append(b);return b});
  const first=items.findIndex(x=>x.key&&x.key!=="current");S.cp.i=first>=0?first:0;cpRender();
}
function cpRender(){if(!S.cp)return;S.cp.tiles.forEach((b,j)=>b.classList.toggle("on",j===S.cp.i));const b=S.cp.tiles[S.cp.i];if(b)b.scrollIntoView({block:"nearest"})}
function cpCols(){const T=S.cp.tiles;if(T.length<2)return 1;const y=T[0].offsetTop;let n=1;while(n<T.length&&T[n].offsetTop===y)n++;return n}
function cpMove(dx,dy){if(!S.cp||!S.cp.tiles.length)return;const n=S.cp.tiles.length,j=Math.max(0,Math.min(n-1,S.cp.i+dx+dy*cpCols()));if(j!==S.cp.i){S.cp.i=j;play_("tick",{dir:dx||dy});cpRender()}}
async function cpChoose(){if(!S.cp||S.cp.busy)return;const it=S.cp.items[S.cp.i],g=S.cp.g,term=S.cp.term,B=S.cp.batch;if(!it)return;S.cp.busy=true;
  const next=()=>{if(S.cp)S.cp.advance=true};
  try{
    if(it.act==="skip"){next();cpDone();play_("tick",{dir:1});return}
    if(it.act==="own"){const r=await api.pcCoverOwn(g.id,S.cp.part);if(r&&r.ok){if(B)B.done++;next();cpDone();play_("toast");if(!B)BS.overlays.toast(`New cover for ${g.title}`)}else if(S.cp)S.cp.busy=false;return}
    if(it.act==="search"){cpDone();play_("panel");Setup.open({page:"coversearch",id:g.id,title:g.title,term:term||""});return}
    if(it.act==="sgdb"){cpDone();play_("panel");S.cpReturn={id:g.id,term:term||""};Setup.open({page:"steamgriddb"});return}
    if(it.act==="reset"){await api.pcCoverReset(g.id,S.cp.part);next();cpDone();play_("toast");if(!B)BS.overlays.toast(`${g.title} is back on its automatic cover`);return}
    if(it.key==="current"){next();cpDone();return}
    S.cp.note.textContent="Downloading…";await api.pcCoverUse(g.id,it.key,S.cp.part);if(B)B.done++;next();cpDone();play_("toast");if(!B)BS.overlays.toast(`New cover for ${g.title}`);
  }catch(e){if(S.cp){S.cp.busy=false;S.cp.note.textContent=String(e&&e.message||e)}play_("error")}
}
S.coverUndo=[];;
async function pcCoverMissing(){let L=[];try{L=await api.pcCoverMissing()}catch{}return Array.isArray(L)?L:[]}
async function pcCoverBatch(){if(!api.pcCoverMissing||S.cp||S.bp)return;const L=await pcCoverMissing();
  if(!L.length){BS.overlays.toast("Every custom game has a cover already");return}
  const b={list:L,i:0,done:0};cpBatchOpen(b)}
function cpBatchOpen(b){const x=b.list[b.i];if(!x){BS.overlays.toast(b.done?`New covers for ${b.done} game${b.done===1?"":"s"}`:"No covers changed");return}
  const g=S.allShelves.flatMap(s=>s.items||[]).find(y=>y&&y.id===x.id)||{id:x.id,title:x.title,kind:"steam"};pcCoverOpen(g,"",b)}
async function pcCoverAuto(){if(!api.pcCoverMissing||S.cp||S.bp)return {n:0};const L=await pcCoverMissing();
  if(!L.length){BS.overlays.toast("Every custom game has a cover already");return {n:0}}
  BS.overlays.toast(`Finding covers for ${L.length} game${L.length===1?"":"s"}…`);const done=[];
  for(const x of L){let r=null;try{r=await api.pcCoverOptions(x.id,"")}catch{continue}
    if(r&&r.sgdb===false){BS.overlays.toast("Add a free SteamGridDB key first: Settings → Accounts & services");return {n:0,nokey:true}}
    const best=((r&&r.list)||[]).find(o=>o.source==="steamgriddb");if(!best)continue;
    try{await api.pcCoverUse(x.id,best.key);done.push(x.id)}catch{}}
  S.coverUndo=done;play_("toast");BS.overlays.toast(done.length?`New covers for ${done.length} of ${L.length} game${L.length===1?"":"s"}. Don't like them? Settings → Custom games → Undo`:"SteamGridDB had no covers for these games");return {n:done.length,of:L.length}}
async function pcCoverUndo(){const L=S.coverUndo;S.coverUndo=[];for(const id of L){try{await api.pcCoverReset(id)}catch{}}if(L.length){play_("toast");BS.overlays.toast(`${L.length} cover${L.length===1?"":"s"} put back`)}return L.length}
function cpDone(){if(!S.cp)return;const c=S.cp;S.cp=null;S.mode=c.prev;c.el.classList.remove("on");setTimeout(()=>c.el.remove(),260)
  if(c.batch){const b=c.batch;if(c.advance){b.i++;setTimeout(()=>cpBatchOpen(b),320)}else if(b.done)BS.overlays.toast(`New covers for ${b.done} game${b.done===1?"":"s"}`)}}
function cpPart(d){if(!S.cp||S.cp.busy||S.cp.batch)return;const order=["front","back","spine","disc","logo"],cur=order.indexOf(S.cp.part||"front");const p=order[(cur+d+order.length)%order.length];const g=S.cp.g,term=S.cp.term;cpDone();pcCoverOpen(g,term,null,p)}
function cpKey(k){if(k==="ArrowLeft")cpMove(-1,0);else if(k==="ArrowRight")cpMove(1,0);else if(k==="ArrowUp")cpMove(0,-1);else if(k==="ArrowDown")cpMove(0,1);
  else if(/^[1-5]$/.test(k)){const order=["front","back","spine","disc","logo"],p=order[+k-1];if(S.cp&&!S.cp.busy&&!S.cp.batch&&p!==S.cp.part){const g=S.cp.g,term=S.cp.term;cpDone();pcCoverOpen(g,term,null,p)}}
  else if(k==="Enter"||k===" ")cpChoose();else if(k==="Escape"||k==="Backspace"){cpDone();BS.audio.sfx.back()}else return false;return true}
function bpKey(k){if(k==="ArrowUp")bpMove(-1);else if(k==="ArrowDown")bpMove(1);else if(k==="Enter"||k===" ")bpChoose();else if(k==="Escape"||k==="Backspace")bpDone(null);else return false;return true}
S.launchTimer=undefined;
S.runningKind=null;;
const wait=ms=>new Promise(r=>setTimeout(r,ms));
function uiCrumb(t){try{if(!api.crumb)return;const m=performance.memory;api.crumb(String(t).slice(0,120)+(m?` · js ${Math.round(m.usedJSHeapSize/1048576)}/${Math.round(m.jsHeapSizeLimit/1048576)} MB`:"")+` · ${document.querySelectorAll("img").length} img`)}catch{}}
const BIOS_ST=new Map(),BIOS_OK=new Set();
function biosPeek(id){if(ANDROID||!id||!api.emuSetupStatus||BIOS_ST.has(id))return;BIOS_ST.set(id,null);
  Promise.resolve(api.emuSetupStatus(id)).then(st=>{const b=st&&st.supported&&st.bios;BIOS_ST.set(id,b?{ok:!!b.ok,need:b.need,emu:st.name||""}:{ok:true})}).catch(()=>BIOS_ST.set(id,{ok:true}))}
function biosWarn(s){if(!s||!s.id)return false;biosPeek(s.id);const b=BIOS_ST.get(s.id);if(!b||b.ok||b.need==="opt"||BIOS_OK.has(s.id))return false;
  BS.notes.noteShow({kick:"Before you play",title:`${b.emu||"The emulator"} needs a BIOS`,sub:`${s.name||"These"} games won't start without one. It comes from your own console: Show me how says where it goes.`,
    primary:["Show me how",()=>{if(window.Setup)Setup.open({page:s.id})}],secondary:["Play anyway",()=>{BIOS_OK.add(s.id);BS.play.play()}]});return true}
setTimeout(()=>{if(ANDROID)return;let k=0;for(const sh of S.allShelves){if(!sh||sh.kind!=="console"||!hasGames(sh))continue;const id=sh.id;setTimeout(()=>biosPeek(id),(k++)*500)}},20000);
S.gameConfirm=null;
S.confirmClosedAt=0;
S.playSkipConfirm=false;;
function confirmLaunch(g,run){
  if(S.gameConfirm)return;
  const el=document.createElement("div");el.className="buildpick confirm-launch";
  const card=document.createElement("div");card.className="bp-card";card.setAttribute("role","dialog");card.setAttribute("aria-label","Open game");
  const kick=document.createElement("div");kick.className="bp-title";kick.textContent=`Open ${g.title}?`;
  const sub=document.createElement("div");sub.className="bp-game";sub.textContent="The game will start now. If you pressed it by mistake, choose Cancel.";
  const row=document.createElement("div");row.className="nc-btns";row.style.display="flex";row.style.gap="10px";row.style.margin="16px 0 4px";
  const okB=document.createElement("button");okB.type="button";okB.className="btn primary";okB.textContent="Open";
  const noB=document.createElement("button");noB.type="button";noB.className="btn";noB.textContent="Cancel";
  row.append(okB,noB);
  const foot=document.createElement("div");foot.className="bp-foot";foot.textContent=`${BS.padui.btnWord("a")} open · ${BS.padui.btnWord("back")} cancel`;
  card.append(kick,sub,row,foot);el.append(card);document.body.append(el);
  okB.classList.add("pad-focus");try{okB.focus({preventScroll:true})}catch{}
  requestAnimationFrame(()=>el.classList.add("on"));
  const close=()=>{S.gameConfirm=null;S.confirmClosedAt=performance.now();removeEventListener("keydown",onKey,true);el.classList.remove("on");setTimeout(()=>el.remove(),260)};
  const ok=()=>{close();try{run()}catch{}};
  const no=()=>{close();try{BS.audio.sfx.back()}catch{}};
  const onKey=e=>{if(e.repeat)return;const k=e.key;if(k==="Enter"||k===" "){e.preventDefault();e.stopImmediatePropagation();const f=document.activeElement;if(f&&el.contains(f))f.click();else ok()}else if(k==="Escape"||k==="Backspace"){e.preventDefault();e.stopImmediatePropagation();no()}};
  addEventListener("keydown",onKey,true);
  okB.addEventListener("click",ok);noB.addEventListener("click",no);el.addEventListener("click",e=>{if(e.target===el)no()});
  S.gameConfirm={el,ok,no,at:performance.now()+260};
  try{BS.audio.sfx.panel()}catch{}
}
BS.pickers={BIOS_OK,BIOS_ST,BP_ADD,biosPeek,biosWarn,bpAdd,bpChoose,bpDone,bpKey,bpMove,bpRender,confirmLaunch,cpBatchOpen,cpChoose,cpCols,cpDone,cpKey,cpMove,cpPart,cpRender,needsBuild,pcCoverAuto,pcCoverBatch,pcCoverMissing,pcCoverOpen,pcCoverUndo,pickBuild,uiCrumb,wait};
})();
