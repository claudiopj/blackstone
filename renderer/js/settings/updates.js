(function(){
"use strict";
const BSS=window.BSS,ST=BSS.S;
const {A,H,X,api,consoleList,errMsg,folderName,gp,shelf,sysCfg,twice}=BSS.core;
async function report(){await BSS.engine.save();BSS.ui.toast("Bundling the log…");try{const r=await api.reportProblem();BSS.ui.toast(r&&r.ok?"Saved to your Desktop: "+String(r.file||"").split(/[\\/]/).pop():"Couldn't create it"+(r&&r.error?": "+r.error:""))}catch(e){BSS.ui.toast(errMsg(e))}}
async function clearHistory(){try{const r=await api.clearHistory();BSS.ui.toast(r&&r.ok===false?"Couldn't clear it":"Play history cleared");ST.needRescan=true}catch(e){BSS.ui.toast(errMsg(e))}}
async function customize(id){await BSS.shelf.close();const S=window.Shelf;
if(S&&S.openCustomize){let ok=false;try{ok=S.openCustomize(id)}catch{}if(ok===false&&S.toast)S.toast("Customize opens from that console's shelf");return}
try{dispatchEvent(new KeyboardEvent("keydown",{key:"t",bubbles:true}))}catch{}}
ST.readWhere=null;
ST.readOld=null;
ST.readCopy=null;;
function readFolder(k){const v=gp("ui.readingLibrary");if(v)return String(v).replace(/[\\/]+$/,"")+"\\"+k;if(ST.readWhere)return k==="Magazines"?ST.readWhere.magazines:ST.readWhere.guides;return ST.info&&ST.info.appRoot?ST.info.appRoot+"\\"+k:k}
function readingOldRows(){if(!ST.readOld||!ST.readOld.length)return [];return [H("From an earlier Blackstone folder"),...ST.readOld.slice(0,3).map(o=>A(`Bring them over from ${o.root}`,ST.readCopy&&ST.readCopy.root===o.root?(ST.readCopy.total?`${ST.readCopy.done} / ${ST.readCopy.total} · Stop`:"Copying… · Stop"):"Copy",`${o.magazines.files} magazine file${o.magazines.files===1?"":"s"} and ${o.guides.files} guide file${o.guides.files===1?"":"s"} (${Math.round(o.bytes/1048576)} MB) are in that folder. They're copied into your current Magazines and Guides folders; the old ones stay where they are, and nothing you already have is overwritten.`,()=>readingImport(o),{keys:"old install move migrate copy previous bring over"}))]}
async function readingImport(o){if(ST.readCopy){if(ST.readCopy.root===o.root&&api.readingImportStop&&!ST.readCopy.stop){ST.readCopy.stop=true;BSS.ui.toast("Stopping the copy…");try{await api.readingImportStop()}catch{}}return}if(!api.readingImport)return;ST.readCopy={root:o.root,done:0,total:0};BSS.engine.bump();
try{const r=await api.readingImport(o.root)||{};BSS.ui.toast(`${r.cancelled?"Stopped · c":"C"}opied ${r.copied||0} file${r.copied===1?"":"s"}${r.skipped?`, ${r.skipped} already there`:""}${r.failed?`, ${r.failed} couldn't be copied`:""}`);try{ST.readOld=await api.readingOld()}catch{}}
catch(e){BSS.ui.toast(errMsg(e))}finally{ST.readCopy=null;BSS.engine.bump()}}
if(api.onReadingImport)api.onReadingImport(p=>{if(ST.readCopy&&p){ST.readCopy.done=p.done;ST.readCopy.total=p.total;if(ST.isOpen)BSS.engine.bump()}});
function loadAsync(){
if(api.readingWhere)Promise.resolve(api.readingWhere()).then(w=>{ST.readWhere=w;BSS.engine.bump()}).catch(()=>{});
if(api.readingOld)Promise.resolve(api.readingOld()).then(l=>{ST.readOld=Array.isArray(l)?l:[];BSS.engine.bump()}).catch(()=>{});
BSS.engine.loadStatus();BSS.accounts.loadRaEmu();if(api.artStudio){BSS.art.loadStudio();if(ST.studio)BSS.art.studioLoad()}if(api.manualStudio){BSS.manual.msLoadInfo();if(ST.studio&&BSS.manual.MV[ST.studio.v])BSS.art.studioLoad()}
if(api.listDisplays)Promise.resolve(api.listDisplays()).then(l=>{if(!Array.isArray(l)||!l.length)return;const cur=l.find(d=>d.current)||l.find(d=>d.primary)||l[0];
  const prim=l.find(d=>d.primary)||l[0];ST.displays=[["",`Automatic (${prim.label||"main display"})`,String(prim.id)],...l.map((d,i)=>[String(d.id),d.label||`Display ${i+1}${d.primary?" (main)":""}${d.width?` · ${d.width}×${d.height}`:""}`,String(d.id)])];BSS.engine.bump()}).catch(()=>{});
const ao=shelf("audioOutputs");if(ao&&ao.then)ao.then(l=>{ST.outputs=[["","Windows default"],...(l||[]).filter(o=>o&&o.id&&o.id!=="default").map(o=>[o.id,o.label||"Output device"])];BSS.engine.bump()}).catch(()=>{});
if(api.getAutostart)Promise.resolve(api.getAutostart()).then(r=>{ST.autostart=r||{enabled:false};BSS.engine.bump()}).catch(()=>{});
if(api.homeStatus)Promise.resolve(api.homeStatus()).then(r=>{ST.homeApp=r||null;BSS.engine.bump()}).catch(()=>{});
if(api.companionState)Promise.resolve(api.companionState()).then(s=>{ST.phone=s;BSS.engine.bump()}).catch(()=>{});
const h=shelf("hiddenList");Promise.resolve(h).then(l=>{ST.hidden=Array.isArray(l)?l:[];BSS.engine.bump()}).catch(()=>{});
}
function checkPathsSoon(){if(!ST.pathAsk.size||!api.checkPaths)return;const L=[...ST.pathAsk];ST.pathAsk.clear();L.forEach(p=>ST.pathOk[p]=ST.pathOk[p]||null);
api.checkPaths(L).then(res=>{(res||[]).forEach((x,i)=>{ST.pathOk[L[i]]=x||{}});BSS.engine.bump()}).catch(()=>{})}
function ensureCfg(){ST.cfg.ui=ST.cfg.ui||{};ST.cfg.steam=ST.cfg.steam||{enabled:true,path:""};ST.cfg.apps=ST.cfg.apps||{};ST.cfg.ra=ST.cfg.ra||{user:"",key:"",enabled:true};ST.cfg.keys=ST.cfg.keys||{};ST.cfg.systems=ST.cfg.systems||{};(ST.info.apps||[]).forEach(a=>{ST.cfg.apps[a.id]=ST.cfg.apps[a.id]||{enabled:true,path:""}})}
const PAGE_MAP={bottom:["display","Bottom screen"],phone:"phone",consoles:"consoles",steam:"pc",pc:"pc",epic:"pc",custom:"custom",quiver:"custom",media:"apps",apps:"apps",ra:{svc:"ra"},connections:["acct","fanart.tv"],screenscraper:{svc:"screenscraper"},steamgriddb:{svc:"steamgriddb"},igdb:{svc:"igdb"},acct:"acct",accounts:"acct",display:"display",perf:"perf",performance:"perf",sound:"sound",controller:"pad",pad:"pad",museum:"museum",shelf:"shelf",library:["art","Fetch manuals for new games"],art:"art",previews:"previews",videos:"previews",trailers:"previews",reading:["reading","Find on the Internet Archive"],magazines:"reading",guides:"reading",manuals:"art",startup:"sys",system:"sys",sys:"sys"};
ST.renameState=null;;
function renameRows(){const s=ST.renameState;if(!s)return [];
if(!s.nameRow)s.nameRow=X("Name","","The game's name on the shelf, its case and in searches. Box art and manuals are looked up by it too. The file itself isn't touched. Enter saves it.",{get:()=>s.name,set:v=>{s.name=String(v||"")},nosave:true,live:v=>renameSave(v),ns:true,keys:"rename name title"});
if(!s.resetRow)s.resetRow=A("Use the file's name","Reset",`Back to "${s.file}".`,()=>renameSave(""),{ns:true,sub:()=>({text:s.file})});
return s.renamed?[s.nameRow,s.resetRow]:[s.nameRow]}
async function renameSave(v){const s=ST.renameState;if(!s||!api.renameGame)return;v=String(v||"").replace(/\s+/g," ").trim();const back=!v||v===s.file;
try{await api.renameGame({...s.ref,title:back?"":v});s.renamed=!back;s.name=back?s.file:v;s.saved=s.name;BSS.engine.play("tick",1);
  if(api.refreshGameArt)api.refreshGameArt(s.ref).catch(()=>{});
  BSS.ui.toast(back?"Back to its file name":`Renamed to ${v} — looking up art and manuals…`);shelf("refresh",true)} catch(e){if(s.saved!=null)s.name=s.saved;BSS.ui.toast(errMsg(e));BSS.engine.play("error")}BSS.engine.bump()}
ST.coverSearch=null;;
function coverSearchRows(){const s=ST.coverSearch;if(!s)return [];
if(!s.row)s.row=X("Search for","",`A name to look up on SteamGridDB instead of "${s.title}". Enter searches. The game's own name stays as it is (Rename changes that).`,{get:()=>s.term,set:v=>{s.term=String(v||"")},nosave:true,live:v=>coverSearchGo(v),ns:true,keys:"search cover name steamgriddb"});
return [s.row]}
async function coverSearchGo(v){const s=ST.coverSearch;v=String(v||"").replace(/\s+/g," ").trim();if(!s||!v)return;BSS.engine.play("open");await BSS.shelf.close();shelf("pcCoverSearch",s.id,v)}
ST.trailerState=null;;
const TR_FROM={ss:"ScreenScraper"};
function trailerRows(){const s=ST.trailerState;if(!s)return [];const use=k=>s.cur===k?"In use":"Use",row=(k,mk)=>{let r=s.rows.get(k);if(!r){r=mk();s.rows.set(k,r)}return r};
const auto=row("auto",()=>A("Automatic","","The best one there is: a gameplay clip from ScreenScraper (with your account), then IGDB's trailers (with your IGDB key), then LaunchBox's link and a YouTube search. Videos that look like another game's are skipped.",()=>trailerSave(""),{ns:true,keys:"automatic trailer"}));
auto.btn=use("");const out=[auto,H("Found for this game")];
if(s.busy)out.push(row("busy",()=>BSS.consoles.infoRow("Looking for trailers…","",{text:"ScreenScraper, IGDB, LaunchBox and YouTube"})));
else if(!s.list.length)out.push(row("empty",()=>BSS.consoles.infoRow("Nothing found","",{text:"Paste a YouTube link below"})));
else for(const c of s.list){const sub=[c.from||TR_FROM[c.key]||"",c.note||""].filter(Boolean).join(" · ");
  const r=row("c|"+c.key,()=>A(String(c.label||"Trailer").slice(0,80),"",`${sub}. Plays as this game's trailer from now on.`,()=>trailerSave(c.key),{ns:true,sub:()=>({text:sub})}));r.btn=use(c.key);out.push(r)}
if(/^yt:/.test(s.cur)&&!s.list.some(c=>c.key===s.cur)){const r=row("own|"+s.cur,()=>BSS.consoles.infoRow("Your YouTube link","In use",{text:"youtu.be/"+s.cur.slice(3)}));out.push(r)}
out.push(H("Your own"));
out.push(row("link",()=>X("Paste a YouTube link","","A YouTube link (or a video's id) to play as this game's trailer. Enter saves it.",{get:()=>s.link,set:v=>{s.link=String(v||"")},nosave:true,live:v=>trailerSave(String(v||"").trim(),true),ns:true,ph:"https://www.youtube.com/watch?v=…",keys:"youtube link paste trailer"})));
const none=row("none",()=>A("No trailer","","No video for this game: its screenshots instead.",()=>trailerSave("none"),{ns:true,keys:"no trailer off"}));none.btn=use("none");out.push(none);
return out}
async function trailerLoad(){const s=ST.trailerState;if(!s||!api.trailerChoices)return;
try{const r=await api.trailerChoices(s.ref);if(ST.trailerState!==s)return;s.list=Array.isArray(r&&r.list)?r.list.filter(c=>c&&typeof c.key==="string"):[];s.cur=String((r&&r.cur)||"")}catch(e){if(ST.trailerState!==s)return;s.list=[]}
s.busy=false;BSS.engine.bump()}
async function trailerSave(v,typed){const s=ST.trailerState;if(!s||!api.trailerSet||(typed&&!v))return;
try{const r=await api.trailerSet({systemId:s.ref.systemId,file:s.ref.file,choice:v});if(ST.trailerState!==s)return;s.cur=String((r&&r.choice)||"");if(typed)s.link="";BSS.engine.play("tick",1);
  BSS.ui.toast(s.cur===""?"Trailer: automatic":s.cur==="none"?"No trailer for this game":"Trailer chosen")}catch(e){BSS.ui.toast(errMsg(e));BSS.engine.play("error")}BSS.engine.bump()}
const pcCfg=()=>{ST.cfg.pc=ST.cfg.pc||{};if(!Array.isArray(ST.cfg.pc.custom))ST.cfg.pc.custom=[];return ST.cfg.pc};
const ADD={list:null,pn:null,pnOn:{pc:true},pnPick:new Set(),busy:false,rows:null,pnFound:undefined};
const addSlug=s=>String(s||"").toLowerCase().replace(/[^a-z0-9]+/g,"-").replace(/^-|-$/g,"").slice(0,60)||"game";
function addReset(){ADD.rows=null;BSS.engine.bump()}
function addFound(items){const have=new Set(pcCfg().custom.map(c=>String(c.exe).toLowerCase()));ADD.pn=null;
ADD.list=items.map(x=>{const h=have.has(String(x.exe).toLowerCase());return {title:String(x.title||"Game").slice(0,120),exe:String(x.exe),on:!h,have:h}});
if(!ADD.list.length)BSS.ui.toast("No games found there");addReset()}
function addCommit(){const pc=pcCfg();let n=0;for(const x of (ADD.list||[]).filter(x=>x.on&&!x.have)){if(pc.custom.some(c=>String(c.exe).toLowerCase()===x.exe.toLowerCase()))continue;pc.custom.push({id:Date.now().toString(36)+"-"+n,title:x.title,exe:x.exe,args:""});n++}
ADD.list=null;BSS.engine.changed({rescan:true});BSS.engine.play("open");BSS.ui.toast(n?`Added ${n} game${n===1?"":"s"} to the Custom shelf`:"Nothing new to add");addReset()}
async function addSeveral(){const p=await BSS.engine.pick({kind:"file",multi:true,title:"Choose the games' programs (hold Ctrl to pick several)",filters:[{name:"Programs",extensions:["exe"]}]});const L=(Array.isArray(p)?p:p?[p]:[]).map(x=>typeof x==="string"?x:x&&x.path).filter(Boolean);if(!L.length)return;
const named=await Promise.resolve(api.gameTitles?api.gameTitles(L):L.map(e=>({exe:e,title:e.split(/[\\/]/).pop().replace(/\.exe$/i,"")}))).catch(()=>L.map(e=>({exe:e,title:e.split(/[\\/]/).pop().replace(/\.exe$/i,"")})));addFound(named)}
async function addScan(){const p=await BSS.engine.pick({kind:"folder",title:"Choose the folder your games are in (like D:\\Games)"}),root=typeof p==="string"?p:p&&p.path;if(!root||!api.scanGameFolder)return;
ADD.busy=true;ADD.list=null;addReset();try{const r=await api.scanGameFolder(root);if(r&&r.error)BSS.ui.toast(r.error);addFound((r&&r.games)||[])}catch(e){BSS.ui.toast(errMsg(e))}finally{ADD.busy=false;addReset()}}
async function addOne(){const p=await BSS.engine.pick({kind:"file",title:"Choose the game's program",filters:[{name:"Programs",extensions:["exe"]}]}),exe=typeof p==="string"?p:p&&p.path;if(!exe)return;const pc=pcCfg();
if(pc.custom.some(c=>String(c.exe).toLowerCase()===String(exe).toLowerCase()))return BSS.ui.toast("That game is already on the Custom shelf");
const title=String(exe).split(/[\\/]/).pop().replace(/\.[^.]+$/,"").replace(/[_\-.]+/g," ").replace(/\s+/g," ").trim()||"Game";
pc.custom.push({id:Date.now().toString(36),title,exe,args:""});BSS.engine.changed({rescan:true});BSS.ui.toast(`Added ${title}. Rename it in Custom games if you like.`)}
async function addPlaynite(dir){ADD.busy=true;ADD.list=null;ADD.pn=null;addReset();
try{const P=await api.playnitePlan(dir);ADD.pn=P;ADD.pnOn={pc:true};Object.keys(P.consoles||{}).forEach(k=>{ADD.pnOn[k]=true});ADD.pnPick=new Set(P.pc.filter(g=>g.there!==false).map(g=>g.key))}
catch(e){BSS.ui.toast(errMsg(e))}finally{ADD.busy=false;addReset()}}
async function pnImport(){const P=ADD.pn;if(!P||ADD.busy)return;ADD.busy=true;const pc=pcCfg(),have=new Set(pc.custom.map(c=>String(c.exe).toLowerCase())),covers=[];let n=0,dirs=0;
try{
  if(ADD.pnOn.pc)for(const g of P.pc){if(!ADD.pnPick.has(g.key)||have.has(String(g.exe).toLowerCase()))continue;const id="pn-"+addSlug(g.key).slice(0,40);
    pc.custom.push({id,title:g.title,exe:g.exe,args:g.args||"",src:"playnite"});have.add(String(g.exe).toLowerCase());n++;if(g.cover)covers.push({id,file:g.cover});
    if(g.favorite){const fav=ST.cfg.ui.favorites=Array.isArray(ST.cfg.ui.favorites)?ST.cfg.ui.favorites:[];const fid="custom-"+addSlug(id);if(!fav.includes(fid))fav.push(fid)}}
  pc.pnDirs=pc.pnDirs||{};
  for(const [sys,c] of Object.entries(P.consoles||{})){if(!ADD.pnOn[sys]||!ST.cfg.systems[sys])continue;const sc=sysCfg(sys);
    for(const d of c.dirs||[])if(!sc.romDirs.some(x=>x.toLowerCase()===d.toLowerCase())){sc.romDirs.push(d);(pc.pnDirs[sys]=pc.pnDirs[sys]||[]).push(d);dirs++}
    sc.enabled=true;if(!sc.emulator&&c.emulatorDir&&api.emulatorIn){const e=await Promise.resolve(api.emulatorIn(c.emulatorDir,sys)).catch(()=>null);if(e)sc.emulator=e}}
  BSS.engine.changed({rescan:true});await BSS.engine.save();if(covers.length&&api.gameCovers)api.gameCovers(covers).catch(()=>{});
  BSS.engine.play("open");BSS.ui.toast(`From Playnite: ${n} game${n===1?"":"s"} on the Custom shelf${dirs?`, ${dirs} games folder${dirs===1?"":"s"} for your consoles`:""}`);ADD.pn=null}
finally{ADD.busy=false;addReset()}}
function pnUndo(){const pc=pcCfg(),n=pc.custom.filter(c=>c.src==="playnite").length;pc.custom.splice(0,pc.custom.length,...pc.custom.filter(c=>c.src!=="playnite"));let d=0;
for(const [sys,L] of Object.entries(pc.pnDirs||{})){if(!ST.cfg.systems[sys])continue;const sc=sysCfg(sys),rm=new Set(L.map(x=>x.toLowerCase())),b=sc.romDirs.length;sc.romDirs=sc.romDirs.filter(x=>!rm.has(x.toLowerCase()));d+=b-sc.romDirs.length}
pc.pnDirs={};BSS.engine.changed({rescan:true});BSS.ui.toast(`Removed ${n} imported game${n===1?"":"s"}${d?` and ${d} games folder${d===1?"":"s"}`:""}`);addReset()}
const addWin=()=>!window.bsPlatform||!bsPlatform.os||bsPlatform.os==="windows"||bsPlatform.os==="web";
function pnLook(){if(ADD.pnFound===undefined&&api.playniteFind&&addWin()){ADD.pnFound=null;Promise.resolve(api.playniteFind()).then(f=>{ADD.pnFound=f||false;addReset()}).catch(()=>{ADD.pnFound=false;addReset()})}}
const pnBtn=()=>ADD.pnFound?"Import…":ADD.pnFound===false?"Find…":"…";
const pnSub=()=>ADD.pnFound?{text:"Found in "+folderName(ADD.pnFound.app)}:ADD.pnFound===false?{text:"Not found · choose its folder"}:{text:"Looking for Playnite…"};
const PN_INFO="Brings your Playnite library over in one go: games you added there by hand, with their covers, onto the Custom shelf, and your emulated games' folders onto their console's shelf. Steam, Epic, GOG Galaxy and other store games are left out: Blackstone reads those stores itself. Experimental: it couldn't be tried with every Playnite version, so tell us if something's missing.";
async function pnRun(){if(ADD.pnFound)return addPlaynite();const p=await BSS.engine.pick({kind:"folder",title:"Choose Playnite's folder (the one with Playnite.DesktopApp.exe)"}),d=typeof p==="string"?p:p&&p.path;if(d)return addPlaynite(d)}
function viaAdd(fn){return async()=>{const my=ST.openId,l0=ADD.list,p0=ADD.pn,at=ST.secI+"|"+(ST.sub?ST.sub.kind+":"+ST.sub.id:"");
const go=()=>{if(!ST.isOpen||ST.openId!==my||(ST.sub&&ST.sub.kind==="more"&&ST.sub.id==="addgames")||at!==ST.secI+"|"+(ST.sub?ST.sub.kind+":"+ST.sub.id:""))return;if(ADD.busy||(ADD.list&&ADD.list!==l0&&ADD.list.length)||(ADD.pn&&ADD.pn!==p0))BSS.engine.openSub({kind:"more",id:"addgames"})};
const t=setInterval(go,150);try{await fn()}finally{clearInterval(t);go()}}}
function addRows(){if(ADD.rows)return ADD.rows;const R=[],win=addWin();pnLook();
R.push(A("Add several programs","Choose…","Pick many games' programs at once (hold Ctrl or Shift in the file window). You check their names before they're added.",addSeveral,{ns:true}),
  A("Scan a folder","Choose folder…","Point at the folder your games are in (like D:\\Games). Each game folder in it becomes one game, its main program picked for you; you tick which ones to add.",addScan,{ns:true}));

if(api.playnitePlan&&win)R.push(A("Import from Playnite (experimental)",pnBtn,PN_INFO,pnRun,{ns:true,sub:pnSub}));
R.push(A("Add one program","Browse…","Any program: a recomp, a PC port, a game from another launcher. It gets a case on the Custom shelf and starts from its own folder.",addOne,{ns:true,keys:"add custom game recomp port program exe one"}));
if(ADD.busy)R.push(BSS.consoles.infoRow("Looking…","",{text:""}));
if(ADD.list&&ADD.list.length){const L=ADD.list;R.push(H(`Found ${L.length} game${L.length===1?"":"s"}`,{em:()=>`${L.filter(x=>x.on&&!x.have).length} ticked`}));
  L.forEach(x=>R.push({t:"toggle",label:x.title,info:x.exe,ns:true,nosave:true,get:()=>x.on&&!x.have,set:v=>{if(!x.have)x.on=!!v},sub:()=>({text:x.have?"Already on the Custom shelf":x.exe.split(/[\\/]/).pop()})}));
  R.push(A("Add the ticked games",()=>{const n=L.filter(x=>x.on&&!x.have).length;return n?`Add ${n}`:"Add"},"Puts the ticked games on the Custom shelf. Covers are found for them like for any PC game, and each can be renamed or given another cover from its Details.",addCommit,{ns:true}),
    A("Clear this list","Clear","Forgets this list without adding anything.",()=>{ADD.list=null;addReset()},{ns:true}))}
if(ADD.pn){const P=ADD.pn,name=id=>((consoleList().find(c=>c.id===id)||{}).name||id);R.push(H("From Playnite",{em:()=>`${P.total} games in Playnite`}));
  R.push({t:"toggle",label:"PC games",info:"Games you added to Playnite by hand: each gets a case on the Custom shelf with its program, launch options and cover.",ns:true,nosave:true,get:()=>!!ADD.pnOn.pc,set:v=>{ADD.pnOn.pc=!!v;addReset()},sub:()=>({text:`${P.pc.length} game${P.pc.length===1?"":"s"}`})});
  for(const [sys,c] of Object.entries(P.consoles||{}))R.push({t:"toggle",label:`${name(sys)} games`,info:`Adds ${c.dirs.join(", ")} as ${name(sys)} games folders${c.emulatorDir?`, and Playnite's emulator if ${name(sys)} has none yet`:""}.`,ns:true,nosave:true,get:()=>!!ADD.pnOn[sys],set:v=>{ADD.pnOn[sys]=!!v},sub:()=>({text:`${c.count} game${c.count===1?"":"s"} · ${c.dirs.length} folder${c.dirs.length===1?"":"s"}`})});
  const s=P.skipped||{},left=[s.store?`${s.store} store game${s.store===1?"":"s"} (Blackstone reads those stores itself)`:"",s.hidden?`${s.hidden} hidden`:"",s.link?`${s.link} started by a link`:"",s.nothing?`${s.nothing} with nothing to start`:""].filter(Boolean);
  if(left.length)R.push(BSS.consoles.infoRow("Left out","",{text:left.join(" · ")}));
  R.push(A("Import",()=>`Import`,"Adds what's ticked above. Remove what was imported (below) takes it all away again.",pnImport,{ns:true}));
  if(ADD.pnOn.pc&&P.pc.length){R.push(H("Its PC games"));P.pc.forEach(g=>R.push({t:"toggle",label:g.title,info:g.exe,ns:true,nosave:true,get:()=>ADD.pnPick.has(g.key),set:v=>{v?ADD.pnPick.add(g.key):ADD.pnPick.delete(g.key)},sub:()=>({text:g.there===false?"Its program isn't on this PC":g.exe.split(/[\\/]/).pop(),cls:g.there===false?"warn":""})}))}}
if(pcCfg().custom.some(c=>c.src==="playnite"))R.push(H(""),A("Remove what was imported from Playnite","Remove","Takes the games and games folders the Playnite import added off your shelves again (nothing is deleted from your PC).",()=>twice("pnundo",pnUndo,"Press again to remove them"),{ns:true,ask:"pnundo"}));
return ADD.rows=R}
BSS.updates={ADD,PAGE_MAP,PN_INFO,TR_FROM,addCommit,addFound,addOne,addPlaynite,addReset,addRows,addScan,addSeveral,addSlug,addWin,checkPathsSoon,clearHistory,coverSearchGo,coverSearchRows,customize,ensureCfg,loadAsync,pcCfg,pnBtn,pnImport,pnLook,pnRun,pnSub,pnUndo,readFolder,readingImport,readingOldRows,renameRows,renameSave,report,trailerLoad,trailerRows,trailerSave,viaAdd};
})();
