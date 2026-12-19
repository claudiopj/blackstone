(function(){
"use strict";
const BSS=window.BSS,ST=BSS.S;
const {A,C,H,T,X,api,build,clone,consoleList,gp,rmOn,shelf,tileList,sp}=BSS.core;
ST.colState=null;;
const colRowsBy=new Map();
const colList=()=>{ST.cfg.ui=ST.cfg.ui||{};if(!Array.isArray(ST.cfg.ui.collections))ST.cfg.ui.collections=[];return ST.cfg.ui.collections};
const colChanged=()=>{shelf("setCollections",colList().map(c=>Object.assign({id:c.id,name:c.name,ids:[...c.ids]},c.rule&&c.rule.kind?{rule:{kind:c.rule.kind,value:String(c.rule.value||"")}}:{})))};
function colRows(){const s=ST.colState;if(!s)return [];const out=[];
for(const c of colList()){let r=colRowsBy.get("in|"+c.id+"|"+s.gid);
  if(!r){r=T(c.name,"",false,`On: ${s.title} is on this shelf.`,{get:()=>c.ids.includes(s.gid),set:v=>{const i=c.ids.indexOf(s.gid);if(v&&i<0)c.ids.push(s.gid);if(!v&&i>=0)c.ids.splice(i,1);colChanged()},keys:"collection shelf list"});colRowsBy.set("in|"+c.id+"|"+s.gid,r)}
  r.label=c.name;out.push(r)}
if(!s.newRow)s.newRow=X("New shelf","","A name for a new shelf of your own. Enter makes it, with this game on it.",{get:()=>s.newName,set:v=>{s.newName=String(v||"")},nosave:true,live:v=>colNew(v),ns:true,ph:"Couch co-op, Racing, Finished…",keys:"collection new create shelf"});
out.push(s.newRow);return out}
function colNew(v){const s=ST.colState;v=String(v||"").replace(/\s+/g," ").trim().slice(0,40);if(!s||!v)return;const L=colList();if(L.length>=50){BSS.ui.toast("That's the most shelves there can be (50).");return}
const ex=L.find(c=>c.name.toLowerCase()===v.toLowerCase());if(ex){if(!ex.ids.includes(s.gid))ex.ids.push(s.gid)}else L.push({id:"c"+Date.now().toString(36),name:v,ids:[s.gid]});
s.newName="";BSS.engine.scheduleSave();colChanged();BSS.engine.play("tick",1);BSS.ui.toast(`${s.title} is on ${v}`);BSS.engine.bump()}
ST.myShelf=null;;
const allGamesList=()=>{try{return window.Shelf&&Shelf._find&&Shelf._find.games?Shelf._find.games():[]}catch{return []}};
function openMyShelf(c){ST.myShelf={id:c.id,q:""};ST.MORE.myshelf={id:"myshelf",name:c.name,lead:"Search your games and switch them on to put them on this shelf. It shows beside Home once it has a game on it.",rows:[{t:"dyn",fn:myShelfRows}]};BSS.engine.openSub({kind:"more",id:"myshelf"})}
function myShelfNew(v){v=String(v||"").replace(/\s+/g," ").trim().slice(0,40);if(!v)return;const L=colList();if(L.length>=50){BSS.ui.toast("That's the most shelves there can be (50).");return}
let c=L.find(x=>x.name.toLowerCase()===v.toLowerCase());if(!c){c={id:"c"+Date.now().toString(36),name:v,ids:[]};L.push(c);BSS.engine.scheduleSave();colChanged()}
colRowsBy.delete("newshelf");BSS.engine.play("tick",1);openMyShelf(c)}
function myShelfRows(){const s=ST.myShelf,c=s&&colList().find(x=>x.id===s.id);if(!c)return [BSS.consoles.infoRow("This shelf was deleted","")];const out=[];
const key=k=>k+"|"+c.id;

if(!colRowsBy.has(key("rule")))colRowsBy.set(key("rule"),C("Fill it automatically","",[],"off","Off: the games you pick. Or the shelf fills itself, with every game of a Status, genre or console, or the ones you never played.",{opts:()=>myShelfRuleOpts(c),get:()=>myShelfRuleVal(c),set:v=>{v=String(v||"off");if(v==="off")delete c.rule;else if(v==="never")c.rule={kind:"never",value:""};else{const i=v.indexOf(":");c.rule={kind:v.slice(0,i),value:v.slice(i+1)}}},live:()=>{colChanged();BSS.engine.bump()},ns:true,keys:"automatic rule fill genre console status finished playing never played shelf"}));
out.push(colRowsBy.get(key("rule")));
if(c.rule&&c.rule.kind){out.push(BSS.consoles.infoRow(`Fills itself: ${myShelfRuleName(myShelfRuleVal(c))}`,"",{text:"Games join and leave by themselves. Off brings back the ones you picked."}));
  if(!colRowsBy.has(key("name")))colRowsBy.set(key("name"),myShelfRename(c));if(!colRowsBy.has(key("del")))colRowsBy.set(key("del"),myShelfDel(c));
  out.push(H(""),colRowsBy.get(key("name")),colRowsBy.get(key("del")));return out}
if(!colRowsBy.has(key("q")))colRowsBy.set(key("q"),X("Search games","","Type part of a game's name, then Enter: the games that match show below, each with a switch to put it on this shelf.",{get:()=>s.q,set:v=>{s.q=String(v||"")},nosave:true,live:()=>BSS.engine.bump(),ns:true,ph:"Zelda, Mario Kart, Crash…",keys:"search find add games shelf"}));
out.push(colRowsBy.get(key("q")));
const games=allGamesList(),q=s.q.trim().toLowerCase(),tog=g=>{let r=colRowsBy.get("in|"+c.id+"|"+g.id);
  if(!r){r=T(g.title,"",false,`On: ${g.title} is on ${c.name}.`,{get:()=>c.ids.includes(g.id),set:v=>{const i=c.ids.indexOf(g.id);if(v&&i<0)c.ids.push(g.id);if(!v&&i>=0)c.ids.splice(i,1);BSS.engine.scheduleSave();colChanged()},ns:true,sub:()=>({text:g.sys}),keys:"shelf game"});colRowsBy.set("in|"+c.id+"|"+g.id,r)}
  return r};
if(q){const hit=games.filter(g=>g.title.toLowerCase().includes(q)).sort((a,b)=>a.title.toLowerCase().indexOf(q)-b.title.toLowerCase().indexOf(q)||a.title.localeCompare(b.title));
  out.push(H(hit.length?`Games matching “${s.q.trim()}”`:`No game matches “${s.q.trim()}”`,{em:()=>hit.length>40?`first 40 of ${hit.length}`:""}),...hit.slice(0,40).map(tog))}
const on=games.filter(g=>c.ids.includes(g.id));
out.push(H("On this shelf",{em:()=>`${on.length} game${on.length===1?"":"s"}`}));
if(on.length)out.push(...on.map(tog));else out.push(BSS.consoles.infoRow("No games yet","",{text:"Search above and switch a game on to add it"}));
if(!colRowsBy.has(key("name")))colRowsBy.set(key("name"),myShelfRename(c));
if(!colRowsBy.has(key("del")))colRowsBy.set(key("del"),myShelfDel(c));
out.push(H(""),colRowsBy.get(key("name")),colRowsBy.get(key("del")));
return out}
function myShelfRename(c){return X("Rename","","The shelf's name, as it shows beside Home. Enter renames it.",{get:()=>c.name,set:v=>{const t=String(v||"").replace(/\s+/g," ").trim().slice(0,40);if(t){c.name=t;if(ST.MORE.myshelf)ST.MORE.myshelf.name=t}},live:()=>{BSS.engine.scheduleSave();colChanged()},ns:true,keys:"shelf rename"})}
function myShelfDel(c){const d=A("Delete this shelf","Delete","Removes the shelf (its games stay everywhere else). Press twice.",()=>{if(d.armed){const L=colList(),i=L.findIndex(x=>x.id===c.id);if(i>=0)L.splice(i,1);BSS.engine.scheduleSave();colChanged();BSS.engine.play("back");BSS.ui.toast(`${c.name} deleted`);BSS.engine.leaveSub();BSS.ui.render()}else{d.armed=true;d.btn="Press again";setTimeout(()=>{d.armed=false;d.btn="Delete";BSS.engine.bump()},4000)}BSS.engine.bump()},{ns:true,keys:"shelf delete remove"});return d}
const MS_STATUS={playing:"Playing",finished:"Finished",notstarted:"Not started",abandoned:"Abandoned"};
const myShelfRuleVal=c=>!c||!c.rule||!c.rule.kind?"off":c.rule.kind==="never"?"never":`${c.rule.kind}:${c.rule.value||""}`;
function myShelfRuleName(v){if(v==="off")return "Off";if(v==="never")return "Never played";const i=v.indexOf(":"),k=v.slice(0,i),x=v.slice(i+1);
if(k==="status")return `Status: ${MS_STATUS[x]||x}`;if(k==="genre")return `Genre: ${x}`;
if(k==="console"){const ch=shelf("autoChoices"),f=ch&&(ch.consoles||[]).find(e=>e[0]===x);return `Console: ${f?f[1]:x}`}return x}
function myShelfRuleOpts(c){const ch=shelf("autoChoices")||{},o=[["off","Off (you pick)"],["status:playing","Status: Playing"],["status:finished","Status: Finished"],["status:notstarted","Status: Not started"],["status:abandoned","Status: Abandoned"],["never","Never played"]];
for(const [id,n] of ch.consoles||[])o.push(["console:"+id,`Console: ${n}`]);
for(const [g] of ch.genres||[])o.push(["genre:"+g,`Genre: ${g}`]);
const v=myShelfRuleVal(c);if(!o.some(x=>x[0]===v))o.push([v,myShelfRuleName(v)]);return o}
function surpriseRows(){
  const list=shelf("surpriseShelves")||[];
  if(!list.length)return [BSS.consoles.infoRow("No shelves to pick yet","",{text:"Shelves with more than one game show up here once Blackstone has found their games."})];
  return list.map(s=>T(s.name,"",true,`Off: ${s.name} never comes up among the Home screen's random games or in Surprise me, and its shelf loses the Surprise me case.`,{
    get:()=>!((gp("ui.surpriseSkip")||[]).includes(s.id)),
    set:v=>{const L=new Set(gp("ui.surpriseSkip")||[]);if(v)L.delete(s.id);else L.add(s.id);sp("ui.surpriseSkip",[...L])},
    live:()=>shelf("reshelf"),
    sub:()=>({text:`${s.n} game${s.n===1?"":"s"}`}),
    keys:"random surprise shuffle pick exclude "+String(s.name).toLowerCase()
  }))
}
function colManageRows(){const L=colList(),out=[];

if(!colRowsBy.has("auto|recent")){const live=()=>shelf("setAutoShelves",Object.assign({},gp("ui.autoShelves")||{}));
  [["recent","Recently played","The games you played last, newest first.","Up to 30"],["most","Most played","The games you played longest, most first.","Up to 30"],
   ["playing","Playing","Every game whose Status is Playing.","From each game's Details"],["finished","Finished","Every game whose Status is Finished.","From each game's Details"],
   ["never","Never played","Games you haven't started yet, A to Z.","Up to 60"],["genre","By genre","A shelf for each genre with 4 games or more.","The 8 biggest"]]
    .forEach(([k,l,i,sub])=>colRowsBy.set("auto|"+k,T(l,"ui.autoShelves."+k,false,i+" It shows after Home.",{live,ns:true,sub:()=>({text:sub}),keys:"automatic shelf auto "+l.toLowerCase()})))}
out.push(H("Automatic shelves"),...["recent","most","playing","finished","never","genre"].map(k=>colRowsBy.get("auto|"+k)),H("Shelves you make"));
if(!colRowsBy.has("newshelf")){let nm="";colRowsBy.set("newshelf",X("Make a new shelf","","Give it a name and press Enter; then search your games and switch them on.",{get:()=>nm,set:v=>{nm=String(v||"")},nosave:true,live:v=>{const t=nm||v;nm="";myShelfNew(t)},ns:true,ph:"Couch co-op, Racing, Finished…",keys:"new shelf make create my shelves collection"}))}
out.push(colRowsBy.get("newshelf"));
if(!L.length){out.push(BSS.consoles.infoRow("No shelves of your own yet","",{text:"Make one above, or press My shelves in any game's Details"}));return out}
out.push(H("Your shelves"));
for(const c of L){let r=colRowsBy.get("open|"+c.id);if(!r){r=A(c.name,"",`Open ${c.name}: search for games to add, take games off, rename or delete it.`,()=>openMyShelf(c),{ns:true,open:true,keys:"my shelf collection"});colRowsBy.set("open|"+c.id,r)}
  r.label=c.name;r.btn=c.rule&&c.rule.kind?"Automatic":`${c.ids.length} game${c.ids.length===1?"":"s"}`;out.push(r)}
return out}
function route(page,o){if(!page)return;o=o||{};if(ST.RG_SUB&&ST.RG_SUB[page]&&ST.MORE[ST.RG_SUB[page]])page=ST.RG_SUB[page];
if(page==="addgames"){ST.MORE.addgames=ST.MORE.addgames||{id:"addgames",name:"Add games",lead:"Every way to put games on the Custom shelf. You see what was found before anything is added.",rows:[{t:"dyn",fn:BSS.updates.addRows}]};BSS.engine.goSecId("custom");ST.focus="page";ST.rowI=0;BSS.engine.openSub({kind:"more",id:"addgames"});return}
if(page==="whatsnew"){BSS.engine.goSecId("sys");ST.focus="page";ST.rowI=0;BSS.engine.openSub({kind:"more",id:"whatsnew"});return}
if(page==="collections"&&o.id!=null){ST.colState={gid:String(o.id),title:String(o.title||"This game"),newName:""};
  ST.MORE.collections={id:"collections",name:`My shelves: ${ST.colState.title}`.slice(0,60),lead:"Put this game on shelves of your own. Each one is a shelf beside Home.",rows:[{t:"dyn",fn:colRows}]};
  BSS.engine.goSecId(ST.RG_SUB?"consoles":"shelf");ST.focus="page";ST.rowI=0;BSS.engine.openSub({kind:"more",id:"collections"});

  if(o.newShelf)setTimeout(()=>{if(!ST.isOpen||ST.edit||!ST.sub||ST.sub.id!=="collections"||!ST.colState)return;const R=BSS.engine.rowsOf(BSS.engine.sec()),i=R.indexOf(ST.colState.newRow);if(i>=0){ST.rowI=i;BSS.engine.startEdit(R[i])}},80);return}
if(page==="coversearch"&&o.id){ST.coverSearch={id:String(o.id),title:String(o.title||""),term:String(o.term||o.title||"")};
  ST.MORE.coversearch={id:"coversearch",name:"Search for a cover",lead:`Covers for ${ST.coverSearch.title} under another name.`,rows:[{t:"dyn",fn:BSS.updates.coverSearchRows}]};
  BSS.engine.goSecId(/^(steam|epic)-/.test(ST.coverSearch.id)?"pc":"custom");ST.focus="page";ST.rowI=0;BSS.engine.openSub({kind:"more",id:"coversearch"});return}

if(ST.MORE[page]&&!BSS.updates.PAGE_MAP[page]){const s=ST.SECTIONS.find(x=>x&&Array.isArray(x.rows)&&x.rows.some(r=>r&&r.pg===page));if(s){BSS.engine.goSecId(s.id);ST.focus="page";ST.rowI=0;BSS.engine.openSub({kind:"more",id:page});return}}
if(page==="rename"&&o.ref){const file=String(o.fileTitle||o.title||""),cur=String(o.title||"");ST.renameState={ref:o.ref,name:cur,saved:cur,file,renamed:!!o.fileTitle&&o.fileTitle!==cur};
  ST.MORE.rename={id:"rename",name:`Rename ${cur}`.slice(0,60),lead:o.fileTitle&&o.fileTitle!==cur?`Its file's name: ${o.fileTitle}`:"Give this game the name you want on your shelf.",rows:[{t:"dyn",fn:BSS.updates.renameRows}]};
  BSS.engine.goSecId(o.ref.systemId?"consoles":(/^(steam|epic)-/.test(String(o.ref.id||""))?"pc":"custom"));ST.focus="page";ST.rowI=0;BSS.engine.openSub({kind:"more",id:"rename"});return}
if(page==="trailer"&&o.systemId&&o.file){const nm=String(o.name||o.title||"This game");ST.trailerState={ref:{systemId:String(o.systemId),file:String(o.file),title:String(o.title||nm),youtube:o.youtube||null},list:[],cur:"",busy:true,link:"",rows:new Map()};
  ST.MORE.trailer={id:"trailer",name:`Trailer: ${nm}`.slice(0,60),lead:"Where this game's trailer in Details (and behind the shelf) comes from.",rows:[{t:"dyn",fn:BSS.updates.trailerRows}]};
  BSS.engine.goSecId("consoles");ST.focus="page";ST.rowI=0;BSS.engine.openSub({kind:"more",id:"trailer"});BSS.updates.trailerLoad();return}

if(page==="manualgame"||page==="manualstudio"){BSS.engine.goSecId("art");ST.focus="page";ST.rowI=0;if(!api.manualStudio||!o.systemId)return;inMore("art-manuals");ST.sRet=-1;ST.stack=[];
  if(page==="manualgame"&&o.file){ST.stack=[{v:"mgames",sys:o.systemId,i:0,y:0,zone:"grid"}];ST.studio={v:"mpick",sys:o.systemId,file:o.file,title:o.title||"",i:0,y:0};ST.sDirect=ST.studio}else ST.studio={v:"mgames",sys:o.systemId,i:0,y:0};ST.sSig="";return}
if(page==="artgame"||page==="artstudio"){BSS.engine.goSecId("art");ST.focus="page";ST.rowI=0;if(!api.artStudio||!o.systemId)return;inMore("art-studio");ST.sRet=-1;ST.stack=[];
  if(page==="artgame"&&(o.file||o.pcId)){const pc=!!o.pcId||o.systemId==="pc"||o.systemId==="custom",sys=pc?"pc":o.systemId,id=pc?(o.pcId||o.file):o.file;
    if(pc)ST.sGames["pc"]={list:[{file:id,title:o.title||"",art:o.art||{},lock:{}}],_seed:true,stale:true};
    ST.stack=pc?[]:[{v:"games",sys:o.systemId,i:0,y:0,zone:"grid"}];ST.studio={v:"pick",sys,file:id,title:o.title||"",part:"front",i:-1,y:0,pcId:pc?id:null};ST.sDirect=ST.studio}
  else ST.studio={v:"games",sys:o.systemId,i:0,y:0};ST.sSig="";return}
if(consoleList().some(c=>c.id===page)){BSS.engine.goSecId("consoles");ST.ci=tileList().findIndex(c=>c.id===page);ST.subRet=0;ST.sub={kind:"console",id:page};ST.rowI=0;ST.focus="page";if(page==="gc"&&api.findIpl&&BSS.engine.iplCap())api.findIpl("gc").then(r=>{ST.ipl=r;BSS.engine.bump()}).catch(()=>{});return}
const m=BSS.updates.PAGE_MAP[page];if(!m)return;if(m.svc){BSS.engine.goSecId("acct");ST.focus="page";ST.rowI=0;ST.subRet=Math.max(0,BSS.engine.rowsOf(BSS.engine.sec()).findIndex(r=>r.status===m.svc));ST.sub={kind:"svc",id:m.svc};return}const [id,label]=Array.isArray(m)?m:[m];BSS.engine.goSecId(id);ST.focus="page";ST.rowI=0;if(label){const is=r=>r.label===label||r.was===label; let k=BSS.engine.rowsOf(BSS.engine.sec()).findIndex(is);
  if(k<0){const pg=BSS.engine.rowsOf(BSS.engine.sec()).map(r=>r.pg).filter(Boolean).find(g=>BSS.engine.rowsOf(BSS.engine.expand(ST.MORE[g])).some(is));if(pg){inMore(pg);k=BSS.engine.rowsOf(BSS.engine.sec()).findIndex(is)}}
  if(k<0){const j=ST.SECTIONS.findIndex(s=>BSS.engine.rowsOf(BSS.engine.expand(s)).some(is));if(j>=0){BSS.engine.goSec(j);ST.focus="page";k=BSS.engine.rowsOf(BSS.engine.sec()).findIndex(is)}}
  if(k>=0)ST.rowI=k}}
function inMore(id){const at=BSS.engine.rowsOf(BSS.engine.sec()).findIndex(r=>r.pg===id);if(at<0)return;ST.subRet=at;ST.sub={kind:"more",id};ST.rowI=0}
function prep(inf,opts){opts=opts||{};BSS.render.ensureDom();ST.openId++;ST.info=inf;ST.cfg=clone(inf.config);BSS.updates.ensureCfg();colRowsBy.clear();BSS.updates.ADD.rows=null;BSS.engine.COV.n=null;ST.sw2Rm=false;ST.sDirect=0;
if(BSS.accounts.RM.pair&&BSS.accounts.RM.pair.on){BSS.accounts.RM.pair=null;try{api.rommPairCancel().catch(()=>{})}catch{}}
BSS.art.studioClear();ST.sRet=0;ST.sInfo=null;ST.sInfoBusy=false;ST.sGames={};ST.sCands={};ST.sSets={};ST.sBusy={};ST.needRescan=false;ST.raChanged=false;ST.pending=false;ST.raEmu=null;ST.emuAsk=null;ST.listSig="";ST.edit=null;ST.grab=null;ST.results=null;ST.query="";ST.preSearch=null;ST.sub=null;ST.secI=0;ST.rowI=0;ST.ci=0;ST.focus="side";ST.infoOpen=false;ST.det=null;ST.ipl=null;ST.pathOk={};ST.status={};ST.askT={};ST.displays=null;ST.outputs=null;ST.hidden=null;ST.readWhere=null;ST.readOld=null;ST.mInfo=null;ST.mInfoBusy=false;ST.mGames={};ST.mCands={};ST.mBusy={};ST.mMsg={};
ST.device=document.body.classList.contains("pad-input")?"pad":"key";
try{const g=window.BS_activePad?window.BS_activePad():[...(navigator.getGamepads?navigator.getGamepads():[])].find(x=>x&&x.connected);if(g)ST.padId=g.id}catch{}
document.body.classList.toggle("bss-reduce",rmOn());
BSS.render.applyTint();build();ST.kidOpen=false;ST.kidOpts=opts;if(BSS.devices.kidLocked()){ST.SECTIONS=[BSS.devices.kidLockSection()];ST.sideSig="";ST.focus="page";ST.rowI=0;return} route(opts.page,opts)}
function show(inf,opts){if(window.Shelf&&Shelf.previewStop)Shelf.previewStop(); prep(inf,opts);ST.E.osk.classList.remove("on");ST.root.classList.add("on");ST.root.setAttribute("aria-hidden","false");ST.isOpen=true;ST.active=true;BSS.ui.cover(true);BSS.render.fit();BSS.ui.render();BSS.ui.startPoll();BSS.updates.loadAsync();
}
function libTotal(){const m=shelf("gameCounts");if(!m||typeof m!=="object")return null;let n=0;for(const k in m)if(typeof m[k]==="number")n+=m[k];return n}
async function close(){if(ST.closing||!ST.isOpen)return;ST.closing=true;let id=-1,rescan=false,ra=false;
{const P=window.BS_SETPAGES;if(P)for(const k in P)try{P[k].hide&&P[k].hide()}catch{}if(ST.E.cp){ST.E.cp._on=false;ST.E.cp.innerHTML="";ST.E.cp._h=""}}
try{if(ST.edit)BSS.engine.cancelEdit();ST.active=false;BSS.ui.stopPoll();BSS.ui.cover(false);

  if(window.Setup&&Setup.legacyOpen&&Setup.legacyOpen()){if(legacyKey()!==ST.legacySnap||(Setup.downloads?Setup.downloads():0)!==ST.legacyDl)ST.needRescan=true;if(Setup.dismiss)Setup.dismiss();ST.pending=true}
  await BSS.engine.save();ST.isOpen=false;ST.root.classList.remove("on");ST.root.setAttribute("aria-hidden","true");ST.E.mus.classList.remove("on");
  shelf("holdInput");shelf("setMode","browse");BSS.engine.play("back");
  id=ST.openId;rescan=ST.needRescan;ST.needRescan=false;ra=ST.raChanged}
finally{ST.closing=false}
if(id<0)return;

{const needRescan=rescan;

  if(needRescan){const n0=libTotal();shelf("toast","Looking for games…");try{await shelf("refresh",true);const n1=libTotal();shelf("toast",n0==null||n1==null?"Library updated":n1>n0?`Found ${n1-n0} new game${n1-n0===1?"":"s"}`:"No new games found")}catch(e){console.warn("settings: refresh",e)}}
  if(ST.openId===id&&!ST.isOpen)shelf("settingsClosed");
  if(ra&&window.Shelf&&Shelf.raReload)shelf("raReload")}}
async function legacy(page,o){o=o||{};if(!(window.Setup&&Setup.openLegacy)){BSS.ui.toast("Not available");return}
if(ST.edit)BSS.engine.cancelEdit();await BSS.engine.save();ST.active=false;BSS.ui.stopPoll();BSS.ui.cover(false);ST.root.classList.remove("on");ST.E.mus.classList.remove("on");
if(o.wizard){ST.isOpen=false;ST.root.setAttribute("aria-hidden","true")}

ST.legacySnap=legacyKey();ST.legacyDl=Setup.downloads?Setup.downloads():0;
Setup.openLegacy(page,{info: ST.info,cfg: ST.cfg,wizard:!!o.wizard,back:o.wizard?null:resume})}
ST.legacySnap="";
ST.legacyDl=0;;
const legacyKey=()=>JSON.stringify([ST.cfg.systems,ST.cfg.steam,ST.cfg.apps,ST.cfg.ui.artLibrary,ST.cfg.ui.shelfOrder]);
function resume(){if(!ST.isOpen)return;if(legacyKey()!==ST.legacySnap||(Setup.downloads?Setup.downloads():0)!==ST.legacyDl)ST.needRescan=true;

BSS.updates.ensureCfg();ST.listSig="";build();ST.root.classList.add("on");ST.active=true;BSS.ui.cover(true);ST.hidden=null;const h=shelf("hiddenList");Promise.resolve(h).then(l=>{ST.hidden=Array.isArray(l)?l:[];BSS.engine.bump()}).catch(()=>{});
const n=BSS.engine.rowsOf(BSS.engine.sec()).length;ST.rowI=Math.min(ST.rowI,Math.max(0,n-1));BSS.render.fit();BSS.ui.render();BSS.ui.startPoll()}
const sysMedia=id=>((window.BS_SYSTEMS_EXTRA&&BS_SYSTEMS_EXTRA.media)||{})[id]||{},isFloppySys=id=>sysMedia(id).form==="floppy";
BSS.shelf={MS_STATUS,allGamesList,close,colChanged,colList,colManageRows,colNew,colRows,colRowsBy,inMore,isFloppySys,legacy,legacyKey,libTotal,myShelfDel,myShelfNew,myShelfRename,myShelfRows,myShelfRuleName,myShelfRuleOpts,myShelfRuleVal,openMyShelf,prep,resume,route,show,surpriseRows,sysMedia};
})();
