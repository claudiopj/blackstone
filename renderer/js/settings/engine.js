(function(){
"use strict";
const BSS=window.BSS,ST=BSS.S;
const {A,C,M,SVC_N,T,X,api,applyUi,build,clone,consoleList,eq,errMsg,esc,folderName,gp,idxOf,openLink,optsOf,padStyle,progName,rmOn,shelf,shown,sp,svcState,swapAB,sysCfg,tileList,twice}=BSS.core;
ST.secMemo=null;;
const secDrop=()=>{ST.secMemo=null};
function sec(){if(ST.secMemo)return ST.secMemo;ST.secMemo=secBuild();Promise.resolve().then(secDrop);return ST.secMemo}
function secBuild(){
if(ST.results)return {g:"Search",id:"search",name:ST.query?`Results for “${ST.query}”`:"Search",lead:ST.query?`${ST.resultTotal>ST.results.length?`Showing ${ST.results.length} of ${ST.resultTotal}`:`${ST.results.length} setting${ST.results.length===1?"":"s"} found`}. ${word("A","Enter","Click")} opens one on its own page.`:"Type a word, like “shadows”, “volume” or “overscan”.",rows:ST.results};
if(ST.sub)return subPage(ST.sub);
return expand(ST.SECTIONS[ST.secI])}
function subPage(s){if(s.kind==="cpage"){const P=cpOf(s.id),o=ST.SECTIONS[ST.secI]||{};return {g:o.g,id:o.id,ic:o.ic,name:P?P.title:"",lead:P&&P.lead||"",rows:[]}}if(s.kind==="console")return BSS.consoles.consolePage(s.id);if(s.kind==="conadv")return BSS.consoles.conAdvPage(s.id);if(s.kind==="svc")return BSS.devices.svcPage(s.id);
if(s.kind==="more"){const m=ST.MORE[s.id],o=ST.SECTIONS[ST.secI]||{};return expand({g:o.g,id:o.id,ic:o.ic,name:m?m.name:"",lead:m?m.lead:"",rows:m?m.rows:[],extra:m&&m.extra})}return BSS.consoles.orderPage()}
function subName(s){const c=()=>(consoleList().find(x=>x.id===s.id)||{name:s.id}).name;if(s.kind==="cpage")return (cpOf(s.id)||{}).title||"";return s.kind==="console"?c():s.kind==="conadv"?"Emulator & advanced":s.kind==="svc"?SVC_N[s.id]||s.id:s.kind==="more"?(ST.MORE[s.id]||{}).name||"":"Console order"}
function subUpName(s){if(!s)return "";if(ST.artAcct&&s===ST.artAcct.page)return "Art Studio";if(s.up)return subName(s.up);if(s.kind==="console"||s.kind==="conadv")return ST.RG_SUB?"Library":"Consoles"; if(s.kind==="svc")return "Accounts";if(s.kind==="order")return "Shelf";return (ST.SECTIONS[ST.secI]||{}).name||""}
function crumbOf(s){const L=[];let x=s;for(;x.up;x=x.up)L.unshift(subName(x.up));L.unshift(x.kind==="svc"?"Accounts & services":subUpName(x));L.push(subName(s));return L.join("  ›  ")}
function expand(s){const rows=[];s.rows.forEach(r=>{if(r.t==="dyn")rows.push(...r.fn());else rows.push(r)});if(s.extra)rows.push(...s.extra());return {...s,rows}}
const rowsOf=s=>s.rows.filter(r=>r.t!=="head"&&shown(r));
const curRow=()=>ST.focus==="page"||ST.focus==="edit"||(ST.focus==="osk"&&ST.edit)?rowsOf(sec())[ST.rowI]:null;
const word=(pad,key,mouse)=>ST.device==="pad"?pad:ST.device==="mouse"?mouse:key;
function goSec(i){secDrop();ST.secI=(i+ST.SECTIONS.length)%ST.SECTIONS.length;ST.sub=null;ST.rowI=0;ST.grab=null;BSS.art.studioClear()}
function goSecId(id){let i=ST.SECTIONS.findIndex(s=>s.id===id);if(i<0)i=ST.SECTIONS.findIndex(s=>s.alias&&s.alias.includes(id));if(i>=0)goSec(i)}
function openSub(s){secDrop();s.up=ST.sub;s.upRet=ST.subRet;ST.subRet=ST.rowI;ST.sub=s;ST.rowI=0;ST.focus="page";ST.grab=null;play("open");BSS.ui.render()}
const cpOf=id=>{const P=window.BS_SETPAGES;return P&&P[id]&&typeof P[id].render==="function"?P[id]:null};
function cpNow(){if(ST.results||ST.studio)return null;if(ST.sub)return ST.sub.kind==="cpage"?cpOf(ST.sub.id):null;const s=ST.SECTIONS[ST.secI];return s&&s.cpage?cpOf(s.cpage):null}
const CP_CTX={gp,api,shelf,toast:m=>BSS.ui.toast(m),play:(k,d)=>play(k,d),bump:()=>bump(),esc,btnName:a=>BSS.ui.btnName(a),device:()=>ST.device,
set:(path,v)=>{sp(path,v);scheduleSave();bump()},save:()=>{scheduleSave();bump()},
focusPage:()=>{if(ST.edit)commitEdit();if(ST.results){ST.results=null;ST.query="";closeOsk();ST.preSearch=null}if(ST.focus!=="page"){ST.focus="page";BSS.ui.render()}},
openMore:id=>{if(ST.MORE[id])openSub({kind:"more",id})},openPage:id=>{if(cpOf(id))openSub({kind:"cpage",id})},
leave:()=>{if(ST.sub){leaveSub();play("back");BSS.ui.render()}},
shelves:()=>tileList().filter(c=>sysCfg(c.id).enabled!==false).map(c=>({id:c.id,name:c.name})),
twice:(key,run,msg)=>twice(key,run,msg),android:()=>!!(window.bsPlatform&&bsPlatform.os==="android")};
function leaveSub(){if(ST.artAcct&&ST.sub&&ST.sub===ST.artAcct.page){BSS.art.artBackTo();return}secDrop();const was=ST.sub;ST.sub=was&&was.up||null;ST.grab=null;ST.rowI=ST.subRet||0;ST.subRet=was&&was.upRet||0;if(was&&was.kind==="console"){const k=tileList().findIndex(c=>c.id===was.id);if(k>=0)ST.ci=k}}
function openConsole(id){if(ST.sub){openSub({kind:"console",id})}else{ST.subRet=ST.rowI;ST.sub={kind:"console",id};ST.rowI=0;ST.focus="page";play("open");BSS.ui.render()} if(id==="gc"&&!ST.ipl&&api.findIpl&&iplCap())Promise.resolve(save()).then(()=>api.findIpl("gc")).then(r=>{ST.ipl=r;bump()}).catch(()=>{});if(id==="sw2"&&sw2Row())Promise.resolve(save()).then(()=>api.sw2Builds("")).then(r=>{ST.sw2b=r&&r.builds||[];bump()}).catch(()=>{ST.sw2b=[];bump()})}
const sw2Row=()=>!!api.sw2Builds&&!(window.bsPlatform&&bsPlatform.os==="android");
ST.pcSt=null;
ST.pcAsking=false;;
const customNameRows=new WeakMap();
function pcCount(k){if(!ST.pcSt)setTimeout(pcStatus,0);return ST.pcSt&&ST.pcSt[k]!=null?{text:ST.pcSt[k]?`${ST.pcSt[k]} installed`:"None installed"}:null}
function pcStatus(){if(ST.pcAsking||!api.pcStatus)return;ST.pcAsking=true;Promise.resolve(api.pcStatus()).then(r=>{ST.pcSt=r||{};ST.pcAsking=false;bump()}).catch(()=>{ST.pcSt={};ST.pcAsking=false;bump()})}
const COV={n:null,loading:false,busy:false};
function covLoad(force){if(!api.pcCoverMissing||COV.loading||(COV.n!=null&&!force))return;COV.loading=true;
Promise.resolve(api.pcCoverMissing()).then(L=>{COV.n=Array.isArray(L)?L.length:0}).catch(()=>{COV.n=0}).finally(()=>{COV.loading=false;bump()})}
function customShelfOpts(){const L=consoleList().filter(c=>c&&c.id),has=c=>{const s=(ST.cfg.systems||{})[c.id];return !!(s&&s.enabled&&(s.romDirs||[]).length)};
return [["custom","PC PORTS & RECOMPS"],["pc","PC"],...L.filter(has).map(c=>[c.id,c.name||c.id]),...L.filter(c=>!has(c)).map(c=>[c.id,c.name||c.id])]}
function customRows(){if(!ST.pcSt)setTimeout(pcStatus,0);ST.cfg.pc=ST.cfg.pc||{epic:true,quiver:true,quiverPath:"",custom:[]};const pc=ST.cfg.pc;if(!Array.isArray(pc.custom))pc.custom=[];const rows=[];
const again=()=>{ST.pcSt=null;changed({rescan:true})};

rows.push({t:"head",text:"Bring games in"});
if(api.playnitePlan&&BSS.updates.addWin()){BSS.updates.pnLook();rows.push(A("Import from Playnite (experimental)",BSS.updates.pnBtn,BSS.updates.PN_INFO,BSS.updates.viaAdd(BSS.updates.pnRun),{ns:true,keys:"playnite import library launcher experimental",sub:BSS.updates.pnSub}))}
rows.push(A("Add programs","Choose…","Decomps and recomps (Ship of Harkinian, 2 Ship 2 Harkinian, Zelda 64 Recompiled, a Mario 64 PC port…), PC ports, a game from another launcher: pick its program, or several at once (hold Ctrl or Shift). You check their names before they're added.",
  BSS.updates.viaAdd(BSS.updates.addSeveral),{ns:true,keys:"add program programs exe decomp decomps recomp recomps port ports harkinian 2ship sm64 zelda64 one several many bulk multiple game",sub:()=>({text:"Decomps, recomps, ports, any program"})}));
rows.push(A("Scan a folder of games","Choose folder…","Point at the folder your PC games, decomps or ports are in (like D:\\Games). Each game folder in it becomes one game, its main program picked for you; you tick which ones to add.",
  BSS.updates.viaAdd(BSS.updates.addScan),{ns:true,keys:"scan folder games bulk find decomp recomp port"}));
rows.push(T("Show Quiver Launcher's games","pc.quiver",true,"Every app Quiver Launcher has installed (recomps, PC ports) gets a case on the Custom shelf. Blackstone starts them from their own folders; updates stay in Quiver.",{rescan:true,keys:"quiver recomp recomps ports launcher"}));
rows.push(A("Quiver Launcher",()=>ST.pcSt&&ST.pcSt.quiver?"Found":"Find","Blackstone looks where Quiver usually keeps its library. A portable copy (unzipped anywhere) is found with Find, or choose its folder.",async()=>{
  BSS.ui.toast("Looking for Quiver Launcher…");const my=ST.openId,d=await Promise.resolve(api.findQuiver&&api.findQuiver()).catch(()=>"");
  if(!ST.isOpen||ST.openId!==my)return;
  if(d){pc.quiverPath=d;again();BSS.ui.toast("Found Quiver Launcher in "+folderName(d))}
  else{const p=await pick({kind:"folder",title:"Choose Quiver Launcher's folder (the one with QuiverLauncher.exe)"}),f=typeof p==="string"?p:p&&p.path;if(f){pc.quiverPath=f;again();BSS.ui.toast("Quiver Launcher's folder set")}}},
  {when:()=>pc.quiver!==false,ns:true,keys:"quiver folder find",sub:()=>ST.pcSt==null?{text:"Looking…"}:ST.pcSt.quiver?{text:folderName(ST.pcSt.quiver)}:{text:"Not found yet · press to find it",cls:"warn"}}));
rows.push({t:"head",text:pc.custom.length?`Your games (${pc.custom.length})`:"Your games"});

rows.push(M("Add games","addgames","Every way in on one page, with what was found to tick, and one program added straight away.","Every way to put games on the Custom shelf. You see what was found before anything is added.",[{t:"dyn",fn:BSS.updates.addRows}],
  {keys:"add game games custom several many folder scan playnite import program exe recomp port",sub:()=>({text:BSS.updates.ADD.list&&BSS.updates.ADD.list.length?`${BSS.updates.ADD.list.length} found to tick`:"Found games to tick, or one program"})}));

if(api.pcCoverMissing&&window.Shelf&&Shelf.pcCoverBatch){covLoad();const n=COV.n,S=window.Shelf;
  rows.push({t:"head",text:"Covers"});
  rows.push(A("Choose covers one by one","Start","Goes through every custom game without a cover of its own: SteamGridDB's covers for each (with a free SteamGridDB key, Settings → Accounts & services) or a picture of yours. A uses one, Skip moves on, B stops.",
    ()=>{if(!n){BSS.ui.toast("Every custom game has a cover already");return}BSS.shelf.close();S.pcCoverBatch()},{ns:true,keys:"covers cover art all custom games batch steamgriddb recomp port decomp",sub:()=>({text:n==null?"Looking…":n?`${n} game${n===1?"":"s"} without a cover`:"Every game has one"})}));
  rows.push(A("Use the best cover for each","Find","Picks SteamGridDB's top cover for every custom game without one, in one go. A recomp can share its name with another game: look them over, and Undo puts them all back.",
    async()=>{if(!n){BSS.ui.toast("Every custom game has a cover already");return}if(COV.busy)return;COV.busy=true;bump();try{await S.pcCoverAuto()}finally{COV.busy=false;covLoad(true)}},{ns:true,keys:"covers best match all automatic steamgriddb",sub:()=>({text:COV.busy?"Finding covers…":"Needs a SteamGridDB key"})}));
  if(S.coverUndoCount&&S.coverUndoCount())rows.push(A(`Undo the ${S.coverUndoCount()} covers just found`,"Undo","Puts back the made-up cases those games had before.",async()=>{await S.pcCoverUndo();covLoad(true)},{ns:true,keys:"undo covers"}));}
pc.custom.forEach((c,i)=>{

  let nr=customNameRows.get(c);if(!nr){nr=X(c.title||"Game","",`Its name on the shelf. Program: ${c.exe}`,{get:()=>c.title||"",set:v=>{c.title=String(v||"").slice(0,120);nr.label=c.title||"Game"},rescan:true,ns:true,keys:"rename custom game",sub:()=>({text:folderName(c.exe)})});customNameRows.set(c,nr)}
  rows.push(nr);

  rows.push(C("Shelf","",customShelfOpts,"custom","Which shelf this game is on: Custom (games you added), PC (with your Steam and store games) or a console's, where it gets that console's case. ◀ ▶ moves it.",
    {get:()=>c.shelf||"custom",set:v=>{if(!v||v==="custom")delete c.shelf;else c.shelf=v;BSS.ui.toast(`${c.title||"The game"} is on the ${(customShelfOpts().find(o=>o[0]===(c.shelf||"custom"))||[0,"PC PORTS & RECOMPS"])[1]} shelf now`)},rescan:true,ns:true,keys:"shelf move pc custom console shelf"}));
  rows.push(A("Remove "+(c.title||"this game"),"Remove","Takes it off its shelf. Nothing is deleted.",()=>twice("pcx:"+c.exe+"|"+(c.title||""),()=>{const k=pc.custom.indexOf(c);if(k>=0)pc.custom.splice(k,1);changed({rescan:true});BSS.ui.toast("Removed from the Custom shelf (nothing was deleted)")},"Press again to remove it"),{ns:true,ask:"pcx:"+c.exe+"|"+(c.title||"")}))});
return rows}
const sw2Low=x=>String(x||"").toLowerCase();
function sw2Fixed(){const c=sysCfg("sw2");if(c.askBuild!==false||!c.emulator)return null;return (ST.sw2b||[]).find(b=>sw2Low(b.exe)===sw2Low(c.emulator))||{exe:c.emulator,label:progName(c.emulator)}}
ST.sw2Asking=0;
ST.sw2In=false;
ST.sw2Rm=false;;
function sw2Reload(){ST.sw2b=null;ST.sw2In=true;bump();const me=++ST.sw2Asking;Promise.resolve(save()).then(()=>api.sw2Builds("")).then(r=>{if(me===ST.sw2Asking){ST.sw2b=r&&r.builds||[];ST.sw2In=false;bump()}}).catch(()=>{if(me===ST.sw2Asking){ST.sw2b=[];ST.sw2In=false;bump()}})}
function sw2Want(){if(ST.sw2b==null&&!ST.sw2In)setTimeout(()=>{if(ST.sw2b==null&&!ST.sw2In)sw2Reload()},0)}
function sw2BuildRows(){sw2Want();const c=sysCfg("sw2"),fx=sw2Fixed(),L=ST.sw2b||[],day=t=>new Date(t).toLocaleDateString(undefined,{month:"short",day:"numeric",year:"numeric"}),rows=[];
const choose=exe=>{if(exe){c.askBuild=false;c.emulator=exe}else c.askBuild=true;play("tick",1);changed(null)};
rows.push(A("Ask each time",()=>sw2Fixed()?"Choose":"✓ Chosen","Play shows the list of builds, starting on the one you last used for that game.",()=>choose(null),{sub:()=>({text:"Play shows the list"})}));

const arr=k=>Array.isArray(c[k])?c[k]:[],has=(a,x)=>a.some(y=>sw2Low(y)===sw2Low(x));
rows.push({t:"head",text:ST.sw2b==null?"Looking for your emulators…":L.length?`Your Switch 2 emulators (${L.length})`:"No Switch 2 emulators yet: add one below"});
rows.push(A("+ Add an emulator","Browse…","Choose one emulator's program (eglantine.exe, lichii.exe, orchid.exe…), wherever it is. It joins this list and the one Play shows.",async()=>{const f=await pick({kind:"file",title:"Choose a Switch 2 emulator (eglantine.exe, lichii.exe, orchid.exe…)",filters:/Win/.test(navigator.platform)?[{name:"Programs",extensions:["exe"]}]:undefined}),x=typeof f==="string"?f:f&&f.path;if(!x)return;
  const wasHidden=has(arr("buildHidden"),x);c.buildHidden=arr("buildHidden").filter(y=>sw2Low(y)!==sw2Low(x));
  if(!wasHidden&&(has(arr("buildExes"),x)||L.some(b=>sw2Low(b.exe)===sw2Low(x))))return BSS.ui.toast("That emulator is already in the list");
  if(!has(arr("buildExes"),x)&&!L.some(b=>sw2Low(b.exe)===sw2Low(x)))c.buildExes=[...arr("buildExes"),x].slice(0,20);changed(null);sw2Reload();BSS.ui.toast("Emulator added")},{keys:"add emulator fork build branch eglantine lichii orchid"}));
const removeOne=b=>{const x=b.exe;if(has(arr("buildExes"),x))c.buildExes=arr("buildExes").filter(y=>sw2Low(y)!==sw2Low(x));else if(!has(arr("buildHidden"),x))c.buildHidden=[...arr("buildHidden"),x].slice(-50);
  if(c.askBuild===false&&sw2Low(c.emulator)===sw2Low(x))c.askBuild=true;
  changed(null);sw2Reload();BSS.ui.toast(`${b.label} removed from the list (nothing was deleted)`)};

L.forEach(b=>{const on=()=>{const f=sw2Fixed();return !!f&&sw2Low(f.exe)===sw2Low(b.exe)},first=()=>!sw2Fixed()&&sw2Low(sysCfg("sw2").emulator)===sw2Low(b.exe);
  rows.push(A(b.label,()=>ST.sw2Rm?"Remove":on()?"✓ Always":"Always use",`Always start Switch 2 games in this emulator (with Remove an emulator on: take it off the list).\n${b.exe}`,()=>ST.sw2Rm?twice("sw2r:"+b.exe,()=>removeOne(b),"Press again to remove it"):choose(b.exe),
    {ns:true,ask:"sw2r:"+b.exe,keys:"build fork emulator "+b.label,sub:()=>({text:`${day(b.date)}${b.nup?" · opens .nup":""}${first()?" · Play offers it first":""}`})}))});
if(L.length)rows.push(A("Remove an emulator",()=>ST.sw2Rm?"Done":"Choose…","Switches the list above to Remove: press an emulator twice to take it off the list. Nothing is deleted.",()=>{ST.sw2Rm=!ST.sw2Rm;play("tick",1);bump()},{ns:true,keys:"remove delete hide emulator fork"}));
if(arr("buildHidden").length)rows.push(A(`Show removed emulators (${arr("buildHidden").length})`,"Show","Puts every emulator you removed back on the list.",()=>{c.buildHidden=[];changed(null);sw2Reload();BSS.ui.toast("Removed emulators are back on the list")},{ns:true}));
rows.push({t:"head",text:"Folders of emulators"});
rows.push(A("Add a folder of emulators","Browse…","A folder holding several emulators (your forks): every one inside it is listed. Blackstone looks four folders deep.",async()=>{const f=await pick({kind:"folder",title:"Choose a folder of Switch 2 emulators"}),d=typeof f==="string"?f:f&&f.path;if(!d)return;
  if(has(arr("buildDirs"),d))return BSS.ui.toast("That folder is already in the list");c.buildDirs=[...arr("buildDirs"),d].slice(0,20);changed(null);sw2Reload();BSS.ui.toast("Looking for emulators in "+folderName(d))}));
arr("buildDirs").forEach(d=>rows.push(A("Folder · "+folderName(d),"Remove",`Emulators in this folder are listed. Remove takes the folder off the list; nothing is deleted.\n${d}`,()=>twice("sw2d:"+d,()=>{c.buildDirs=arr("buildDirs").filter(y=>y!==d);changed(null);sw2Reload();BSS.ui.toast("Folder removed from the list (nothing was deleted)")},"Press again to remove this folder"),{ns:true,ask:"sw2d:"+d})));
return rows}
function allSettings(){const out=[];
ST.SECTIONS.forEach((s,si)=>{let k=0,grp="";const rs=expand(s).rows;rs.forEach(r=>{if(r.t==="head"){grp=r.text;return}if(!shown(r))return;const i=k++;
  if(r.t==="consoles"){consoleList().forEach(c=>out.push({sec:si,console:c.id,label:c.name,where:"Games › Consoles",text:`${c.name} ${c.emulatorName||""} emulator console`}));return}
  if(r.ns&&!r.keys)return;out.push({sec:si,i,row:r,label:r.label,where:`${s.g?s.g+" › ":""}${s.name}${grp?" › "+grp:""}`,text:[r.label,r.info,r.keys,s.name,grp,r.opts&&typeof r.opts!=="function"?r.opts.map(o=>o[1]).join(" "):""].join(" ")})})});

ST.SECTIONS.forEach((s,si)=>{const top=rowsOf(expand(s));top.forEach((m,at)=>{const pg=m.pg&&ST.MORE[m.pg];if(!pg)return;let k=0,grp="";expand(pg).rows.forEach(r=>{if(r.t==="head"){grp=r.text;return}if(!shown(r))return;const i=k++;if(r.ns&&!r.keys)return;
  out.push({sec:si,more:pg.id,at,i,row:r,label:r.label,where:`${s.name} › ${pg.name}${grp?" › "+grp:""}`,text:[r.label,r.info,r.keys,s.name,pg.name,grp,r.opts&&typeof r.opts!=="function"?r.opts.map(o=>o[1]).join(" "):""].join(" ")})})})});
const ai0=ST.SECTIONS.findIndex(s=>s.id==="acct");if(ai0>=0)Object.keys(SVC_N).forEach(id=>{const p=BSS.devices.svcPage(id);let k=0,grp="";p.rows.forEach(r=>{if(r.t==="head"){grp=r.text;return}if(r.t==="dyn"||!shown(r))return;const i=k++;if(r.ns&&!r.keys)return;
  out.push({sec:ai0,svc:id,i,row:r,label:r.label,where:`Accounts & services › ${p.name}${grp?" › "+grp:""}`,text:[r.label,r.info,r.keys,p.name,grp].join(" ")})})});
const ci0=ST.SECTIONS.findIndex(s=>s.id==="consoles");
consoleList().forEach(c=>{const P=BSS.accounts.conPages(c.id);[P.main,P.adv].forEach(p=>{const adv=p===P.adv;let k=0,grp="";p.rows.forEach(r=>{if(r.t==="head"){grp=r.text;return}if(!shown(r))return;const i=k++;if(r.ns)return;
  out.push({sec:ci0,console:c.id,adv,i,row:r,label:r.label,where:`Consoles › ${c.name}${adv?" › "+p.name:""}${grp&&grp!==c.emulatorName?" › "+grp:""}`,text:[r.label,r.info,r.keys,c.name,c.emulatorName,adv?"advanced":""].join(" ")})})})});
return out}
ST.searchIdx=null;;
function runSearch(){secDrop();const q=ST.query.trim().toLowerCase();if(!q){ST.results=[];ST.resultTotal=0;ST.rowI=0;return}
const words=q.split(/\s+/);
const scored=(ST.searchIdx||(ST.searchIdx=allSettings())).map(e=>{const t=e.text.toLowerCase(),l=e.label.toLowerCase();if(!words.every(w=>t.includes(w)))return null;
  return {...e,score:(l.startsWith(q)?3:0)+(l.includes(q)?2:0)+(words.every(w=>l.includes(w))?1:0)}}).filter(Boolean).sort((a,b)=>b.score-a.score);
ST.resultTotal=scored.length;ST.results=scored.slice(0,40).map(e=>({t:"result",label:e.label,where:e.where,go:e,info:e.row?e.row.info:"Opens this console's page.",row:e.row}));ST.rowI=0}
function hi(label){const ws=ST.query.trim().split(/\s+/).filter(Boolean).map(w=>w.replace(/[.*+?^${}()|[\]\\]/g,"\\$&"));if(!ws.length)return esc(label);
const re=new RegExp("("+ws.sort((a,b)=>b.length-a.length).join("|")+")","ig");return String(label).split(re).map((p,j)=>j%2?`<mark>${esc(p)}</mark>`:esc(p)).join("")}
function iplCap(){return !window.bsPlatform||bsPlatform.has("dolphinIpl")}
function rdGone(){return rdGone.s||(rdGone.s=new Set())}
function openSearch(viaPad){ST.searchIdx=null;if(ST.edit)cancelEdit();ST.grab=null;if(!ST.results)ST.preSearch={secI: ST.secI,rowI: ST.rowI,sub: ST.sub,subRet: ST.subRet,focus: ST.focus,studio: ST.studio,stack: ST.stack,sRet: ST.sRet};ST.studio=null;ST.stack=[];ST.sSig="";runSearch();ST.focus="search";if(viaPad)openOsk("search");BSS.ui.render()}
function closeSearch(){ST.searchIdx=null;secDrop();ST.results=null;ST.query="";closeOsk();if(ST.preSearch){({secI: ST.secI,rowI: ST.rowI,sub: ST.sub,subRet: ST.subRet}=ST.preSearch);if(ST.preSearch.studio){ST.studio=ST.preSearch.studio;ST.stack=ST.preSearch.stack||[];ST.sRet=ST.preSearch.sRet||0;ST.sSig=""}ST.focus=ST.preSearch.focus==="search"||ST.preSearch.focus==="osk"?"side":ST.preSearch.focus}else ST.focus="side";ST.preSearch=null;BSS.ui.render()}
function typeChar(c){if(ST.edit){ST.edit.value+=c;paintEdit();return}ST.query+=c;runSearch();if(ST.focus!=="osk")ST.focus="search";BSS.ui.render()}
function backspace(){if(ST.edit){ST.edit.value=ST.edit.value.slice(0,-1);paintEdit();return}ST.query=ST.query.slice(0,-1);runSearch();BSS.ui.render()}
function goResult(r){const e=r.go;ST.results=null;closeOsk();ST.preSearch=null;ST.query="";ST.focus="page";
ST.secI=e.sec;ST.sub=null;
if(e.console){const k=tileList().findIndex(c=>c.id===e.console);if(k>=0)ST.ci=k;ST.subRet=0;
  if(e.i===undefined){ST.rowI=0;openConsole(e.console);return}
  ST.sub={kind:"console",id:e.console};if(e.adv){ST.subRet=Math.max(0,rowsOf(BSS.consoles.consolePage(e.console)).findIndex(r=>r.label==="Emulator & advanced"));ST.sub={kind:"conadv",id:e.console,up:ST.sub,upRet:0}}if(e.console==="gc"&&!ST.ipl&&api.findIpl&&iplCap())Promise.resolve(save()).then(()=>api.findIpl("gc")).then(r=>{ST.ipl=r;bump()}).catch(()=>{})}
if(e.svc){ST.subRet=Math.max(0,rowsOf(expand(ST.SECTIONS[e.sec])).findIndex(r=>r.status===e.svc));ST.sub={kind:"svc",id:e.svc}}
if(e.more){ST.subRet=e.at||0;ST.sub={kind:"more",id:e.more}}
ST.rowI=e.i||0;BSS.ui.render();flashCur()}
function flashCur(){const el=ST.E.list.querySelector(".bss-row.cur");if(el){el.classList.remove("flash");void el.offsetWidth;el.classList.add("flash")}}
const L0=[["1","2","3","4","5","6","7","8","9","0"],["q","w","e","r","t","y","u","i","o","p"],["a","s","d","f","g","h","j","k","l","'"],["z","x","c","v","b","n","m","-",".","⌫"]];
const L1=[["1","2","3","4","5","6","7","8","9","0"],["Q","W","E","R","T","Y","U","I","O","P"],["A","S","D","F","G","H","J","K","L","\""],["Z","X","C","V","B","N","M","_",":","⌫"]];
const L2=[["!","@","#","$","%","^","&","*","(",")"],["\\","/",":",";","_","=","+","{","}","~"],["[","]","<",">","|","?",",","`","'","\""],["€","£","¥","§","°","·","…","-",".","⌫"]];
ST.oskMode="search";
ST.oskSig="";;
const canPaste=()=>!!(api&&typeof api.clipRead==="function");
function keysNow(){const P=canPaste()?["Paste"]:[];if(ST.oskMode==="search")return [...L0,["Space",...P,"Clear","Done"]];return [...[L0,L1,L2][ST.oskLayer],["Shift","#+=","Space",...P,"Clear","Cancel","Done"]]}
async function pasteClip(){let t="";try{t=String(await api.clipRead()||"")}catch{}t=t.replace(/[\r\n\t]+/g," ").trim();if(!t){BSS.ui.toast("Nothing to paste: copy the text first");return}
if(ST.edit){ST.edit.value+=t;paintEdit()}else{ST.query+=t;runSearch()}play("tick",1);BSS.ui.toast("Pasted");BSS.ui.render()}
function openOsk(mode){ST.oskMode=mode||"search";ST.oskLayer=0;ST.E.osk.classList.add("on");ST.focus="osk";const n=keysNow().flat().length;if(ST.oskI>=n)ST.oskI=0;ST.oskSig=""}
function closeOsk(){ST.E.osk.classList.remove("on");if(ST.focus==="osk")ST.focus=ST.edit?"page":"search"}
function renderOsk(){if(!ST.E.osk.classList.contains("on"))return;const K=keysNow(),sig=ST.oskMode+ST.oskLayer+(ST.device==="pad")+swapAB()+padStyle();
if(sig!==ST.oskSig){ST.oskSig=sig;let i=0;
  ST.E.osk.innerHTML=K.map(row=>`<div class="bss-krow">${row.map(k=>{const j=i++,cls=k==="Space"?"wide":k.length>1&&k!=="⌫"?"mid":"";return `<div class="bss-key ${cls} ${k==="Done"?"go":""} ${(k==="Shift"&&ST.oskLayer===1)||(k==="#+="&&ST.oskLayer===2)?"lit":""}" data-j="${j}">${esc(k)}</div>`}).join("")}</div>`).join("");
  ST.E.osk.querySelectorAll(".bss-key").forEach(k=>k.onclick=e=>{e.stopPropagation();ST.oskI=+k.dataset.j;ST.focus="osk";pressKey(keysNow().flat()[ST.oskI]);BSS.ui.render()})}
ST.E.osk.querySelectorAll(".bss-key").forEach(k=>k.classList.toggle("cur",ST.focus==="osk"&&+k.dataset.j===ST.oskI))}
function pressKey(k){if(k==="⌫")backspace();else if(k==="Space")typeChar(" ");else if(k==="Clear"){if(ST.edit){ST.edit.value="";paintEdit()}else{ST.query="";runSearch()}}
else if(k==="Paste")pasteClip();else if(k==="Done")oskDone();else if(k==="Cancel")cancelEdit();else if(k==="Shift"){ST.oskLayer=ST.oskLayer===1?0:1}else if(k==="#+="){ST.oskLayer=ST.oskLayer===2?0:2}
else{typeChar(k);if(ST.oskLayer===1)ST.oskLayer=0}}
function oskDone(){if(ST.edit){commitEdit();return}closeOsk();ST.focus=ST.results&&ST.results.length?"page":"search";ST.rowI=0}
function oskMove(a){const K=keysNow(),pos=[];K.forEach((row,ri)=>row.forEach((k,c)=>pos.push([ri,c])));if(!pos[ST.oskI])ST.oskI=0;const [ri,c]=pos[ST.oskI];
if(a==="left"||a==="right"){const n=K[ri].length,nc=(c+(a==="right"?1:-1)+n)%n;ST.oskI=pos.findIndex(p=>p[0]===ri&&p[1]===nc)}
else{const nr=ri+(a==="down"?1:-1);if(nr<0){if(!ST.edit){closeOsk()}return}if(nr>=K.length)return;
  const frac=(c+.5)/K[ri].length,nc=Math.min(K[nr].length-1,Math.floor(frac*K[nr].length));ST.oskI=pos.findIndex(p=>p[0]===nr&&p[1]===nc)}}
const oskTouch=()=>!!(window.bsPlatform&&bsPlatform.os==="android");
function startEdit(r,first,val){ST.edit={row:r,value:(val!=null?String(val):first!=null?String(r.get()||"")+first:String(r.get()||"")),idx:ST.rowI};
if(ST.device==="pad"||oskTouch()){openOsk("edit");BSS.ui.render()}else{ST.focus="edit";BSS.ui.render();const inp=ST.E.list.querySelector(".bss-edit");if(inp){inp.focus();try{inp.setSelectionRange(inp.value.length,inp.value.length)}catch{}}}}
function paintEdit(){const el=ST.E.list.querySelector(".bss-editv");if(el){el.firstChild.textContent=ST.edit.row.secret?"•".repeat(ST.edit.value.length):ST.edit.value}}
function commitEdit(){if(!ST.edit)return;const r=ST.edit.row,v=ST.edit.value.trim().replace(/^"(.*)"$/,"$1");ST.edit=null;closeOsk();ST.focus="page";
if(!eq(v,r.get()||"")){r.set(v);changed(r);if(r.ra||r.fan)setTimeout(loadStatus,2500)}else{BSS.ui.render()}}
function cancelEdit(){if(!ST.edit)return;ST.edit=null;closeOsk();ST.focus="page";BSS.ui.render()}
ST.tgrid=false;;
ST.bumpT=0;
ST.bumpT2=0;;
function bump(){if(ST.bumpT||!ST.isOpen)return;const go=()=>{if(!ST.bumpT)return;cancelAnimationFrame(ST.bumpT);clearTimeout(ST.bumpT2);ST.bumpT=0;ST.bumpT2=0;BSS.ui.render()};ST.bumpT=requestAnimationFrame(go);ST.bumpT2=setTimeout(go,50)}
function changed(r){secDrop();
if(r&&r.rescan)ST.needRescan=true;if(r&&r.ra)ST.raChanged=true;
if(!(r&&r.nosave))scheduleSave();
if(r&&r.live)try{r.live(r.get())}catch(e){console.warn("settings live",e)}
if(r&&r.preview)BSS.ui.peek(r.preview);
BSS.ui.render();
}
function scheduleSave(){ST.pending=true;clearTimeout(ST.saveT);ST.saveT=setTimeout(()=>{save()},400)}
async function save(){clearTimeout(ST.saveT);ST.saveT=0;if(!ST.pending||!ST.cfg)return;ST.pending=false;
try{const r=await api.saveConfig(ST.cfg);if(ST.info)ST.info.config=r||ST.cfg;const ci2=shelf("config");if(ci2&&typeof ci2==="object")ci2.config=clone(r||ST.cfg)}catch(e){ST.pending=true;BSS.ui.toast(errMsg(e))}}
function change(d){const r=curRow();if(!r)return;let n;
if(r.t==="choice"||r.t==="theme"){const o=optsOf(r),i=idxOf(r,o),j=Math.max(0,Math.min(o.length-1,i+d));if(j===i&&eq(o[i][0],r.get()))return;n=o[j][0]}
else if(r.t==="slider"){const v=+r.get();n=Math.round(Math.max(r.min,Math.min(r.max,v+d*r.step))/r.step)*r.step;n=+n.toFixed(4);if(eq(n,v))return}
else if(r.t==="toggle"){n=d>0;if(n===!!r.get())return}
else return;
ST.lastChange={r,d};r.set(n);play(r.t==="toggle"?"flip":"tick",d);changed(r)}
async function act(){const r=curRow();if(!r)return;
const el=ST.rowEls[ST.rowI];if(el&&el!==ST.gridEl){el.classList.remove("press");void el.offsetWidth;el.classList.add("press")}
if(r.t==="toggle"){ST.lastChange={r,d:1};r.set(!r.get());play("flip",1);changed(r)}

else if(r.t==="theme"){const o=optsOf(r),i=idxOf(r,o);if(!o.length)return;clearTimeout(ST.themeT);shelf("setTheme",o[i][0]);play("open",1);BSS.ui.toast("Theme: "+o[i][1])}
else if(r.t==="choice"){const o=optsOf(r);if(!o.length)return;ST.lastChange={r,d:1};r.set(o[(idxOf(r,o)+1)%o.length][0]);play("tick",1);changed(r)}
else if(r.t==="slider")BSS.ui.toast(ST.device==="pad"?"Use ◀ ▶ to adjust":"Use ← → to adjust");
else if(r.t==="consoles"){const c=tileList()[ST.ci];if(c)openConsole(c.id)}
else if(r.t==="result")goResult(r);
else if(r.t==="text")startEdit(r);
else if(r.t==="path"){const p=await pick({kind:r.kind==="file"?"file":"folder",title:r.pickTitle||r.label,filters:r.filters,defaultPath:r.get()||undefined});if(p){r.set(p);changed(r)}}
else if(r.t==="order"){ST.grab=ST.grab?null:r.id;play("tick",1);BSS.ui.render()}
else if(r.t==="action"||r.t==="folder"){if(r.dim)return;try{const p=r.run&&r.run();if(p&&p.then)await p}catch(e){BSS.ui.toast(errMsg(e))}if(!r.keepInfo)BSS.ui.render()}}
function reset(){const c=curRow(),r=c&&(c.t==="result"?c.row:c);if(!r||r.d===undefined||!r.get||eq(r.get(),r.d))return;r.set(r.d);BSS.ui.toast(`${r.label} back to default`);changed(r)}
async function pick(o){if(!api.pick){BSS.ui.toast("Not available here");return null}try{return await api.pick(o)}catch(e){BSS.ui.toast(errMsg(e));return null}}
function play(k,d){if(window.Sound&&Sound.play&&gp("ui.sound")!==false)try{Sound.play(k,{dir:d||1})}catch{}}
ST.sndT=0;;
function soundSoon(k){clearTimeout(ST.sndT);ST.sndT=setTimeout(()=>shelf("sound",{preview:k}),260)}
async function runDetect(){if(ST.detecting||!api.detect)return;ST.detecting=true;bump();const my=ST.openId;
try{const d0=await api.detect();

  if(my!==ST.openId||!ST.isOpen){ST.detecting=false;return}
  ST.det=d0;let n=0;
  for(const[id,d]of Object.entries(ST.det.systems||{})){const c=ST.cfg.systems&&ST.cfg.systems[id];if(!c)continue;if(!c.emulator&&d.emulator){c.emulator=d.emulator;n++}if(!(c.romDirs||[]).length&&(d.romDirs||[]).length){c.romDirs=[...d.romDirs];n++}}
  if(ST.cfg.steam&&!ST.cfg.steam.path&&ST.det.steam&&ST.det.steam.path){ST.cfg.steam.path=ST.det.steam.path;n++}
  for(const[id,a]of Object.entries(ST.det.apps||{}))if(ST.cfg.apps&&ST.cfg.apps[id]&&!ST.cfg.apps[id].path&&a.path){ST.cfg.apps[id].path=a.path;n++}
  BSS.ui.toast(n?`Found ${n} new thing${n===1?"":"s"} and filled them in`:"Nothing new found");if(n)changed({rescan:true})}
catch(e){BSS.ui.toast(errMsg(e))}ST.detecting=false;bump()}
async function loadStatus(){if(!api.apiStatus)return;try{const s=await api.apiStatus();if(s&&typeof s==="object")ST.status=s}catch{}if(ST.isOpen)bump()}
async function testSvc(s){await save();ST.svcBusy[s]=true;bump();
try{if(api.testApi)ST.status[s]=await api.testApi(s);
  else ST.status[s]={state:"fail",msg:"Testing isn't available here",at:Date.now()}}
catch(e){ST.status[s]={state:"fail",msg:errMsg(e),at:Date.now()}}
ST.svcBusy[s]=false;const st=svcState(s);BSS.ui.toast(st.state==="ok"?(s==="ra"?"RetroAchievements connected":s==="igdb"?"IGDB connected":`${SVC_N[s]||s} works`+(st.left!=null?` · ${st.left} lookups left today`:"")):st.state==="none"?"Fill in the account first":"That didn't work: "+(st.msg||""));if(s==="ra")ST.raChanged=true;bump()}
async function setAutostart(v){try{const r=await api.setAutostart(v);ST.autostart={enabled:!!(r&&r.enabled!==undefined?r.enabled:v),how:r&&r.how};BSS.ui.toast(v?"Blackstone starts with Windows":"Removed from startup")}catch(e){BSS.ui.toast(errMsg(e))}bump()}
ST.upd=null;
ST.updAsked=false;;
ST.updSt=null;
ST.updHooked=false;
ST.keepSt=null;
ST.keepAsked=false;
ST.bkKeys=false;;
function updHook(){if(ST.updHooked||!api.updateInfo)return;ST.updHooked=true;Promise.resolve(api.updateInfo()).then(s=>{ST.updSt=s;if(ST.isOpen)bump()}).catch(()=>{});
if(api.onUpdateState)api.onUpdateState(s=>{ST.updSt=s;if(ST.isOpen){if(s&&s.state==="error"&&s.error)BSS.ui.toast(s.error);bump()}})}
const updCan=()=>!!(ST.updSt&&ST.updSt.support&&api.updateStart);
function updBtn(){updHook();if(!ST.upd&&!ST.updAsked&&gp("ui.updateCheck")!==false&&api.updateCheck){ST.updAsked=true;Promise.resolve(api.updateCheck(false)).then(r=>{ST.upd=r;if(ST.isOpen)BSS.render.renderPage()}).catch(()=>{})}
const s=ST.updSt&&ST.updSt.state;if(s==="downloading")return `Downloading ${ST.updSt.pct||0}% · cancel`;if(s==="unpacking")return "Getting it ready…";if(s==="ready")return ST.updSt.selfRestart===false?"Close to update":"Restart to update";if(s==="installing")return "Restarting…";
return ST.upd&&ST.upd.newer?(updCan()?"Update now":"Get "+ST.upd.latest):ST.upd&&!ST.upd.error&&ST.upd.latest?"Up to date":"Check now"}
function keepCan(){if(!ST.keepAsked&&api.keepInfo){ST.keepAsked=true;Promise.resolve(api.keepInfo()).then(k=>{ST.keepSt=k;if(ST.isOpen)bump()}).catch(()=>{})}return !!(ST.keepSt&&ST.keepSt.safety&&ST.keepSt.safety.version&&ST.keepSt.safety.version!==(ST.info&&ST.info.version))}
async function keepUndo(){try{BSS.ui.toast("Restarting with your settings from before the update…");await api.keepUndo()}catch(e){BSS.ui.toast(errMsg(e))}}
async function checkUpdates(){const s=ST.updSt&&ST.updSt.state;
if(s==="downloading"){try{await api.updateCancel()}catch{}BSS.ui.toast("Download canceled");return}
if(s==="ready"){try{await api.updateInstall()}catch(e){BSS.ui.toast(errMsg(e))}return}
if(s==="unpacking"||s==="installing")return;
if(ST.upd&&ST.upd.newer){if(updCan()){try{const r=await api.updateStart();if(r){ST.updSt=r;if(r.state==="error")BSS.ui.toast(r.error||"Couldn't start the update")}}catch(e){BSS.ui.toast(errMsg(e))}bump();return}openLink(ST.upd.url);return}BSS.ui.toast("Checking for a newer beta…");
try{ST.upd=await api.updateCheck(true);BSS.ui.toast(ST.upd.error?"Couldn't reach the beta page. Try again later":ST.upd.newer?`Blackstone ${ST.upd.latest} is out: press again to get it`:ST.upd.latest?"You have the newest beta":"No betas published yet");if(ST.isOpen)BSS.render.renderPage()}catch(e){BSS.ui.toast(errMsg(e))}}
async function reportOnline(){try{const r=await api.updateCheck(false);openLink(r&&r.links&&r.links.issues)}catch(e){BSS.ui.toast(errMsg(e))}}
async function backup(){await save();try{const r=await api.backupSettings({keys:ST.bkKeys});if(r&&r.ok)BSS.ui.toast((ST.bkKeys?"Saved with your keys (keep it private): ":"Saved: ")+String(r.file||"").split(/[\\/]/).pop());else if(r&&r.error)BSS.ui.toast(r.error)}catch(e){BSS.ui.toast(errMsg(e))}}
async function restoreBackup(){await save();try{const r=await api.restoreSettings();if(r&&r.ok){const fresh=await api.getConfig();ST.info=fresh;ST.cfg=clone(fresh.config);ST.pending=false;BSS.shelf.colRowsBy.clear();BSS.updates.ADD.rows=null;clearTimeout(ST.saveT);{const ci2=shelf("config");if(ci2&&typeof ci2==="object")ci2.config=clone(fresh.config)}ST.listSig="";BSS.updates.ensureCfg();build();ST.needRescan=true;ST.raChanged=true;BSS.render.applyTint();BSS.render.fit();document.body.classList.toggle("bss-reduce",rmOn());{const u=ST.cfg.ui;applyUi({safeArea:u.safeArea,clock:u.clock,clock24:u.clock24,reduceMotion:u.reduceMotion,confirmButton:u.confirmButton,scrollSpeed:u.scrollSpeed,audioOut:u.audioOut,dimMinutes:u.dimMinutes,attractMinutes:u.attractMinutes});

    shelf("setTheme",u.theme||"spectrum");shelf("setBackground",u.background||"blur");shelf("setButtons",u.buttons||"auto");shelf("setPerformance",u.performance||"auto")}BSS.ui.toast(r.later?"Settings restored. Art Studio and manual picks come back the next time Blackstone starts":"Settings restored");bump()}else if(r&&r.error)BSS.ui.toast(r.error)}catch(e){BSS.ui.toast(errMsg(e))}}
BSS.engine={COV,CP_CTX,L0,L1,L2,act,allSettings,backspace,backup,bump,canPaste,cancelEdit,change,changed,checkUpdates,closeOsk,closeSearch,commitEdit,covLoad,cpNow,cpOf,crumbOf,curRow,customNameRows,customRows,customShelfOpts,expand,flashCur,goResult,goSec,goSecId,hi,iplCap,keepCan,keepUndo,keysNow,leaveSub,loadStatus,openConsole,openOsk,openSearch,openSub,oskDone,oskMove,oskTouch,paintEdit,pasteClip,pcCount,pcStatus,pick,play,pressKey,rdGone,renderOsk,reportOnline,reset,restoreBackup,rowsOf,runDetect,runSearch,save,scheduleSave,sec,secBuild,secDrop,setAutostart,soundSoon,startEdit,subName,subPage,subUpName,sw2BuildRows,sw2Fixed,sw2Low,sw2Reload,sw2Row,sw2Want,testSvc,typeChar,updBtn,updCan,updHook,word};
})();
