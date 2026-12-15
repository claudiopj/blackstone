(function(){
"use strict";
const BSS=window.BSS,ST=BSS.S;
const {A,H,T,api,consoleList,errMsg,gp}=BSS.core;
function dlShown(id){return ST.isOpen&&!!ST.sub&&ST.sub.id===id&&ST.focus==="page"&&!ST.edit&&!ST.results}
async function agStart(){
if(BSS.consoles.AG.busy||BSS.consoles.MG.busy||BSS.consoles.MC.busy){BSS.ui.toast("A download is already running");return}
const pl=BSS.consoles.agPlan(),ids=(BSS.consoles.AG.cov||[]).filter(c=>c.total&&(pl[c.id]||[]).length).map(c=>c.id);if(!ids.length)return;

Object.assign(BSS.consoles.AG,{busy:true,prog:{},stage:"Starting…",rep:null,err:null,started:Date.now(),ids});ST.rowI=0;BSS.engine.play("open");BSS.engine.bump();BSS.consoles.dlClock();
try{await BSS.engine.save()}catch(e){BSS.consoles.AG.busy=false;BSS.ui.toast("Box art: "+errMsg(e));if(ST.isOpen)BSS.engine.bump();return}
try{const p={};ids.forEach(id=>{p[id]=pl[id]});BSS.consoles.AG.rep=await api.downloadCovers(ids,p,gp("ui.artHD")!==false)}catch(e){BSS.consoles.AG.err=errMsg(e)}
BSS.consoles.AG.busy=false;BSS.consoles.AG.cov=null;ST.needRescan=true;if(dlShown("art-get"))ST.rowI=0;BSS.ui.toast(BSS.consoles.AG.err?"Box art: "+BSS.consoles.AG.err:BSS.consoles.AG.rep&&BSS.consoles.AG.rep.cancelled?"Box art download cancelled":"Box art download finished");if(ST.isOpen)BSS.engine.bump()}
function mgLoad(){if(BSS.consoles.MG.loading||!api.manualCoverage)return;BSS.consoles.MG.loading=true;api.manualCoverage().then(c=>{BSS.consoles.MG.cov=Array.isArray(c)?c:[]}).catch(()=>{BSS.consoles.MG.cov=[]}).finally(()=>{BSS.consoles.MG.loading=false;if(ST.isOpen)BSS.engine.bump()})}
function manGetRows(){BSS.consoles.dlHook();
if(BSS.consoles.MC.busy)return [H("Checking your manuals",{em:()=>BSS.consoles.took(BSS.consoles.MC.started)}),BSS.consoles.infoRow(BSS.consoles.MC.stage||"Starting…",BSS.consoles.MC.total?`${BSS.consoles.MC.done} of ${BSS.consoles.MC.total} consoles`:""),
  BSS.consoles.infoRow("So far","",{text:`${BSS.consoles.MC.checked} looked at · ${BSS.consoles.MC.moved} set aside`,cls:BSS.consoles.MC.moved?"warn":""}),
  A("Cancel",()=>BSS.consoles.MC.stopping?"Stopping…":"Cancel","Stops at the next step. What's been set aside so far is looked up the next time the background pass runs.",()=>{if(BSS.consoles.MC.stopping)return;BSS.consoles.MC.stopping=true;if(api.cancelCheckManuals)api.cancelCheckManuals();BSS.ui.toast("Stopping")},{ns:true})];
if(BSS.consoles.MC.rep||BSS.consoles.MC.err){const r=BSS.consoles.MC.rep||{},L=[];
  if(BSS.consoles.MC.err)L.push(H("The check didn't finish"),BSS.consoles.infoRow(BSS.consoles.MC.err,""));
  else{const bits=[`${r.checked||0} looked at`];if(r.moved)bits.push(`${r.got||0} replaced`);if(r.moved&&r.moved>(r.got||0))bits.push(`${r.moved-(r.got||0)} set aside without a match yet`);if(r.shrunk)bits.push(`${r.shrunk} made smaller`);
    L.push(H(r.cancelled?"Check stopped":"Manuals checked",{em:()=>"took "+BSS.consoles.took(BSS.consoles.MC.started)}),
      BSS.consoles.infoRow(r.cancelled?"Stopped · "+bits.join(" · "):r.moved||r.shrunk?"✓ "+bits.join(" · "):`✓ All ${r.checked||0} manuals look right`,"",{text:r.cancelled?"Stopped part way":r.moved||r.shrunk?"Changes show when you close Settings":"Nothing needed fixing",cls:r.cancelled?"warn":"ok"},
        {info:"Manuals set aside are kept in the game's .manual-originals folder, never deleted."}))}
  L.push(H(""),A("Back to the list","Back","Your consoles and what they still need.",()=>{BSS.consoles.MC.rep=null;BSS.consoles.MC.err=null;BSS.consoles.MG.cov=null;mgLoad()},{ns:true}));return L}
if(BSS.consoles.MG.busy){const L=[H(BSS.consoles.MG.phase==="download"?"Downloading manuals":"Looking for manuals",{em:()=>BSS.consoles.took(BSS.consoles.MG.started)})];
  if(BSS.consoles.MG.phase==="download")L.push(BSS.consoles.infoRow(BSS.consoles.MG.stage||"",""));
  else BSS.consoles.MG.ids.forEach(id=>{const c=consoleList().find(x=>x.id===id)||{name:id},p=BSS.consoles.MG.prog[id],tot=p&&p.sysTotal||0,dn=p&&p.sysDone||0,fin=!!tot&&dn>=tot;
    L.push(BSS.consoles.infoRow(c.name,p&&tot?`${dn} of ${tot}`:"",{text:p?(fin?"Searched":p.game?"Now: "+p.game:""):"Waiting",cls:fin?"ok":""}))});
  if(BSS.consoles.MG.phase!=="download")L.push(A("Cancel","Cancel","Stops looking. Nothing is downloaded.",()=>{if(api.cancelManuals)api.cancelManuals();BSS.ui.toast("Stopping")},{ns:true}));return L}
if(BSS.consoles.MG.rep||BSS.consoles.MG.err){const L=[];
  if(BSS.consoles.MG.err)L.push(H("Manuals didn't finish"),BSS.consoles.infoRow(BSS.consoles.MG.err,""));
  else{const added=BSS.consoles.MG.rep.systems.reduce((a,x)=>a+x.added.length,0),miss=BSS.consoles.MG.rep.systems.reduce((a,x)=>a+x.none.length+x.unsure.length+x.failed.length,0);
    L.push(H("All done",{em:()=>"took "+BSS.consoles.took(BSS.consoles.MG.started)}),BSS.consoles.infoRow(`${added} manual${added===1?"":"s"} added`,"",{text:miss?`${miss} game${miss===1?"":"s"} still without one`:"Every game you picked has one",cls:miss?"warn":"ok"},{info:"They show up when you close Settings."}));
    BSS.consoles.MG.rep.systems.forEach(x=>{const noPrint=["sw","sw2","ps4","ps5"].includes(x.id);L.push(BSS.consoles.infoRow(x.name,x.added.length?`${x.added.length} added`:"Nothing new",
      {text:[x.had?`${x.had} already had one`:"",x.unsure.length?`${x.unsure.length} unsure skipped`:"",x.none.length?`${x.none.length} ${noPrint?"with no printed manual":"not found"}`:"",x.failed.length?`${x.failed.length} failed`:""].filter(Boolean).join(" · ")||"Complete",cls:x.none.length||x.unsure.length||x.failed.length?"warn":"ok"},
      {info:noPrint&&x.none.length?"These games keep their guide inside the game; Blackstone makes a booklet instead.":""}))})}
  L.push(H(""),A("Back to the list","Back","Your consoles and what they still need.",()=>{BSS.consoles.MG.rep=null;BSS.consoles.MG.err=null;BSS.consoles.MG.cov=null;mgLoad()},{ns:true}));return L}
if(!BSS.consoles.MG.cov){mgLoad();return [BSS.consoles.infoRow("Checking what you have…","")]}
const sys=BSS.consoles.MG.cov.filter(c=>c.total>0);if(!sys.length)return [BSS.consoles.infoRow("No games yet","",{text:"Add a games folder for a console first (Consoles)"})];
if(!BSS.consoles.MG.pick)BSS.consoles.MG.pick=new Set(sys.map(c=>c.id));
const L=[H("Consoles",{em:()=>`${sys.filter(c=>BSS.consoles.MG.pick.has(c.id)).length} of ${sys.length} picked`})];
sys.forEach(c=>{const miss=c.total-c.have;L.push({t:"toggle",label:c.name,ns:true,nosave:true,info:"On: look for this console's manuals.",get:()=>BSS.consoles.MG.pick.has(c.id),set:v=>{v?BSS.consoles.MG.pick.add(c.id):BSS.consoles.MG.pick.delete(c.id)},
  sub:()=>({text:(miss?`${c.have} of ${c.total} manuals · ${miss} missing`:`All ${c.total} manuals`)+(c.low?` · ${c.low} small scan${c.low===1?"":"s"}`:""),cls:miss?"":"ok"})})});
const sum=()=>{const on=sys.filter(c=>BSS.consoles.MG.pick.has(c.id));return {n:on.length,missing:on.reduce((a,c)=>a+c.total-c.have,0)}};
const startRow=A("Start download",()=>BSS.consoles.MG.busy?"Running…":"Start","Manuals you already have are kept. Searching sends your game titles to the Internet Archive and GamesDatabase.org.",mgStart,
  {ns:true,sub:()=>{const s=sum();return {text:!s.n?"Switch on at least one console":s.missing?`${s.n} console${s.n>1?"s":""} · up to ${s.missing} missing manual${s.missing===1?"":"s"}`:"Every game you picked already has one",cls:s.n&&s.missing?"":"warn"}}});
Object.defineProperty(startRow,"dim",{get:()=>{const s=sum();return !s.n||!s.missing},enumerable:true});
L.push(A("Select all","All","Every console.",()=>{BSS.consoles.MG.pick=new Set(sys.map(c=>c.id))},{ns:true}),A("Select none","None","No console.",()=>{BSS.consoles.MG.pick=new Set()},{ns:true}),
  H("Options"),T("Only sure English manuals","ui.manualSure",true,"Off takes the best match for every game, even unsure ones.",{keys:"language unsure"}),
  H(""),startRow);
if(api.checkManuals)L.push(H("Your manuals"),A("Check my manuals",()=>BSS.consoles.MC.busy?"Running…":"Check","Looks again at every manual you have: another game's, or one with thumbnail pages, is set aside (kept in .manual-originals) and looked up again; huge pages are made smaller. Manuals you picked yourself are left alone.",mcStart,
  {ns:true,keys:"check recheck wrong manuals fix",when:()=>!!api.checkManuals,sub:()=>({text:"Every console · the manuals already on your shelves",cls:""})}));
return L}
function mcClock(){clearTimeout(ST.mcTick);if(!BSS.consoles.MC.busy)return;ST.mcTick=setTimeout(()=>{if(ST.isOpen)BSS.engine.bump();mcClock()},1000)}
async function mcStart(){
if(BSS.consoles.AG.busy||BSS.consoles.MG.busy||BSS.consoles.MC.busy){BSS.ui.toast("A download is already running");return}if(!api.checkManuals)return;

Object.assign(BSS.consoles.MC,{busy:true,stage:"Starting…",done:0,total:0,checked:0,moved:0,rep:null,err:null,stopping:false,started:Date.now()});
if(!ST.mcHooked&&api.onManualCheck){ST.mcHooked=true;api.onManualCheck(d=>{if(!BSS.consoles.MC.busy||!d)return;if(d.stage)BSS.consoles.MC.stage=d.stage;if(d.total)BSS.consoles.MC.total=d.total;if(d.done!=null)BSS.consoles.MC.done=d.done;if(d.checked!=null)BSS.consoles.MC.checked=d.checked;if(d.moved!=null)BSS.consoles.MC.moved=d.moved;if(ST.isOpen)BSS.engine.bump()});

  if(api.onManualTurn)api.onManualTurn(d=>{if(BSS.consoles.MC.busy&&d&&d.wait&&BSS.consoles.MC.stage==="Starting…"){BSS.consoles.MC.stage="Waiting for the background manual download to pause…";if(ST.isOpen)BSS.engine.bump()}})}
ST.rowI=0;BSS.engine.play("open");BSS.engine.bump();mcClock();try{await BSS.engine.save()}catch{}
if(BSS.consoles.MC.stopping)BSS.consoles.MC.rep={checked:0,moved:0,shrunk:0,got:0,cancelled:true};
else{try{BSS.consoles.MC.rep=await api.checkManuals()||{}}catch(e){BSS.consoles.MC.err=errMsg(e)}}
BSS.consoles.MC.busy=false;BSS.consoles.MC.stopping=false;clearTimeout(ST.mcTick);if(dlShown("man-get"))ST.rowI=0;BSS.consoles.MG.cov=null;const r=BSS.consoles.MC.rep||{};if(r.moved||r.shrunk)ST.needRescan=true;
BSS.ui.toast(BSS.consoles.MC.err?"Manuals: "+BSS.consoles.MC.err:r.cancelled?"Manual check stopped":"Manual check finished");if(ST.isOpen)BSS.engine.bump()}
async function mgStart(){
if(BSS.consoles.AG.busy||BSS.consoles.MG.busy||BSS.consoles.MC.busy){BSS.ui.toast("A download is already running");return}const ids=[...(BSS.consoles.MG.pick||[])];if(!ids.length||!api.findManuals)return;
Object.assign(BSS.consoles.MG,{busy:true,prog:{},stage:"Starting…",phase:"search",rep:null,err:null,started:Date.now(),ids});ST.rowI=0;BSS.engine.play("open");BSS.engine.bump();BSS.consoles.dlClock();
try{await BSS.engine.save()}catch(e){BSS.consoles.MG.busy=false;BSS.ui.toast("Manuals: "+errMsg(e));if(ST.isOpen)BSS.engine.bump();return}
try{const found=await api.findManuals(ids)||[];
  const min=window.BlackstoneManMin||7,pick=[],unsure=[],none=[];
  found.forEach(r=>{if(r.have)return;const c=(r.candidates||[])[0];if(!c){none.push(r);return}if(gp("ui.manualSure")!==false&&!(c.score>=min&&/^(eng|en|english|)$/i.test(c.language||""))){unsure.push(r);return}pick.push({r,c})});
  BSS.consoles.MG.phase="download";BSS.consoles.MG.stage=pick.length?`Downloading ${pick.length} manual${pick.length===1?"":"s"}…`:"Nothing to download";BSS.engine.bump();
  const rep=pick.length?await api.downloadManuals(pick.map(({r,c})=>({systemId:r.systemId,file:r.file,id:c.id}))):[];
  const byFile=new Map((rep||[]).map(x=>[x.file,x]));
  BSS.consoles.MG.rep={systems:ids.map(id=>{const cc=(BSS.consoles.MG.cov||[]).find(c=>c.id===id),mine=found.filter(r=>r.systemId===id),ok=p=>p.r.systemId===id&&(byFile.get(p.r.file)||{}).pages;
    return {id,name:cc?cc.name:id,had:mine.filter(r=>r.have).length,added:pick.filter(ok).map(p=>p.r.title),failed:pick.filter(p=>p.r.systemId===id&&!ok(p)).map(p=>p.r.title),unsure:unsure.filter(r=>r.systemId===id).map(r=>r.title),none:none.filter(r=>r.systemId===id).map(r=>r.title)}})};
}catch(e){BSS.consoles.MG.err=errMsg(e)}
BSS.consoles.MG.busy=false;BSS.consoles.MG.cov=null;ST.needRescan=true;if(dlShown("man-get"))ST.rowI=0;BSS.ui.toast(BSS.consoles.MG.err?"Manuals: "+BSS.consoles.MG.err:"Manual download finished");if(ST.isOpen)BSS.engine.bump()}
BSS.pages={agStart,dlShown,manGetRows,mcClock,mcStart,mgLoad,mgStart};
})();
