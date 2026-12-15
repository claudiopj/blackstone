(function(){
"use strict";
const BSS=window.BSS,ST=BSS.S;
const {A,H,T,api,asking,consoleList,gp,sysCfg,twice}=BSS.core;
const consolePage=id=>BSS.accounts.conPages(id).main,conAdvPage=id=>BSS.accounts.conPages(id).adv;
function orderList(){const known=[...consoleList().filter(c=>sysCfg(c.id).enabled!==false).map(c=>[c.id,c.name]),...(ST.cfg.steam&&ST.cfg.steam.enabled!==false?[["pc","PC"]]:[]),["media","Media"]];
const saved=(ST.cfg.ui.shelfOrder||[]).filter(id=>known.some(k=>k[0]===id));return {known,order:[...saved,...known.map(k=>k[0]).filter(id=>!saved.includes(id))]}}
function orderPage(){const {known,order}=orderList(),nm=id=>(known.find(k=>k[0]===id)||[id,id])[1];
return {g:"Blackstone",id:"order",name:"Console order",ic:"shelf",lead:"The order of the shelves along the top. Home always comes first. Pick one up, move it, put it down.",
  rows:[...order.map((id,i)=>({t:"order",label:nm(id),id,n:i+1,info:"Pick it up, then move it up or down the list.",ns:true})),H(""),A("Reset to default order",()=>asking("ordreset")?"Press again":"Reset","Puts the shelves back in Blackstone's own order.",()=>twice("ordreset",()=>{delete ST.cfg.ui.shelfOrder;BSS.engine.changed({rescan:true});BSS.ui.toast("Default order")},"Press again to reset the shelf order"),{ns:true,warnBtn:()=>asking("ordreset"),ask:"ordreset"})]}}
function moveOrder(d){const {order}=orderList(),i=ST.rowI,j=i+d;if(!ST.grab||j<0||j>=order.length)return;[order[i],order[j]]=[order[j],order[i]];ST.cfg.ui.shelfOrder=order.slice();ST.rowI=j;BSS.engine.changed({rescan:true})}
const AG={cov:null,loading:false,busy:false,prog:{},stage:"",rep:null,err:null,started:0,ids:[],parts:null};
const MG={cov:null,loading:false,busy:false,prog:{},stage:"",phase:"",rep:null,err:null,started:0,ids:[],pick:null};
const MC={busy:false,stage:"",done:0,total:0,checked:0,moved:0,started:0,rep:null,err:null,stopping:false};
ST.mcTick=0;
ST.mcHooked=false;;
const PARTS4=[["front","Covers"],["back","Backs"],["spine","Spines"],["disc","Discs & carts"]];
const took=t=>{const s=Math.max(0,Math.round((Date.now()-t)/1000));return s<60?s+"s":Math.floor(s/60)+"m "+String(s%60).padStart(2,"0")+"s"};
const infoRow=(label,btn,sub,x={})=>({t:"action",label,btn:btn||"",ns:true,keepInfo:true,run:()=>{},sub:()=>sub,...x});
ST.dlHooked=false;
ST.dlTick=0;;
function dlHook(){if(ST.dlHooked||!api.onCoversProgress)return;ST.dlHooked=true;
api.onCoversProgress(p=>{p=p||{};const S=AG.busy?AG:MG.busy?MG:null;if(!S)return;if(p.systemId)S.prog[p.systemId]=p;if(p.stage)S.stage=p.stage;if(ST.isOpen)BSS.engine.bump()})}
function dlClock(){clearTimeout(ST.dlTick);if(!(AG.busy||MG.busy))return;ST.dlTick=setTimeout(()=>{if(ST.isOpen)BSS.engine.bump();dlClock()},1000)}
function agPlan(){const pl=gp("ui.artPlan");if(pl&&typeof pl==="object")return {...pl};const o={};consoleList().forEach(c=>{o[c.id]=PARTS4.map(x=>x[0])});return o}
function agParts(sys,pl){const on=sys.filter(c=>(pl[c.id]||[]).length);if(!on.length)return AG.parts?[...AG.parts]:PARTS4.map(x=>x[0]);return PARTS4.map(x=>x[0]).filter(k=>on.every(c=>(pl[c.id]||[]).includes(k)))}
function agLoad(){if(AG.loading||!api.artCoverage)return;AG.loading=true;api.artCoverage().then(c=>{AG.cov=Array.isArray(c)?c:[]}).catch(()=>{AG.cov=[]}).finally(()=>{AG.loading=false;if(ST.isOpen)BSS.engine.bump()})}
function artGetRows(){dlHook();
if(AG.busy){const L=[H("Getting box art",{em:()=>took(AG.started)})];
  if(!Object.keys(AG.prog).length)L.push(infoRow(AG.stage||"Starting…",""));
  AG.ids.forEach(id=>{const c=consoleList().find(x=>x.id===id)||{name:id},p=AG.prog[id],tot=p&&p.total||0,dn=p&&p.done||0,fin=!!tot&&dn>=tot;
    L.push(infoRow(c.name,p&&tot?`${dn} of ${tot}`:"",{text:p?(fin?"Finished":p.game?"Now: "+p.game:p.stage||""):"Waiting",cls:fin?"ok":""}))});
  L.push(A("Cancel","Cancel","Stops after the games in progress. Pictures already downloaded are kept.",()=>{if(api.cancelCovers)api.cancelCovers();AG.stage="Stopping after the games in progress…";BSS.ui.toast("Stopping after the games in progress")},{ns:true}));return L}
if(AG.rep||AG.err){const L=[];
  if(AG.err)L.push(H("Box art didn't finish"),infoRow(AG.err,""));
  else{const r=AG.rep,t=r.systems.reduce((a,x)=>({got:a.got+(x.front||0)+(x.back||0)+(x.spine||0)+(x.disc||0),up:a.up+(x.upgraded||0),miss:a.miss+(x.missed||[]).length}),{got:0,up:0,miss:0});
    L.push(H(r.cancelled?"Download cancelled":"All done",{em:()=>"took "+took(AG.started)}),
      infoRow(`${t.got} new picture${t.got===1?"":"s"}`+(t.up?`, ${t.up} sharper`:""),"",{text:t.miss?`${t.miss} game${t.miss===1?"":"s"} still missing something`:"Everything you picked was found",cls:t.miss?"warn":"ok"},{info:"New art shows on the shelf when you close Settings."}));
    r.systems.forEach(x=>{const parts=[["front","covers"],["back","backs"],["spine","spines"],["disc","discs"]].filter(([k])=>x[k]).map(([k,l])=>`${x[k]} ${l}`),miss=(x.missed||[]).length,kinds=Object.entries(x.missedKinds||{}).map(([k,n])=>`${n} ${k}${n>1?"s":""}`).join(", ");

      const fix=miss&&api.artStudio?{run:()=>{AG.rep=null;BSS.shelf.route("artstudio",{systemId:x.id});if(ST.studio){ST.studio.filter="missing";ST.studio.zone="grid"}BSS.engine.play("open");BSS.ui.render()},btn:(parts.length?parts.join(", ")+" · ":"")+"Fix in Art Studio"}:{};
      L.push(infoRow(x.name||x.id,parts.length?parts.join(", "):"Nothing new",miss?{text:`${miss} not found${kinds?` (${kinds})`:""}`,cls:"warn"}:{text:x.upgraded?`${x.upgraded} made sharper`:"Complete",cls:"ok"},{info:miss?"Not found anywhere: "+(x.missed||[]).slice(0,12).join(", ")+(miss>12?"…":"")+(fix.btn?". Open them in Art Studio to choose another version or use a picture of your own.":""):"",...fix}))});
    if(r.launchboxError)L.push(infoRow("LaunchBox couldn't be reached","",{text:"Only libretro covers were tried this time",cls:"warn"}));}
  L.push(H(""),A("Back to the list","Back","Your consoles and what they still need.",()=>{AG.rep=null;AG.err=null;AG.cov=null;agLoad()},{ns:true}));return L}
if(!AG.cov){agLoad();return [infoRow("Checking what you have…","")]}
const sys=AG.cov.filter(c=>c.total>0);
if(!sys.length)return [infoRow("No games yet","",{text:"Add a games folder for a console first (Consoles)"})];
const hd=gp("ui.artHD")!==false,pl=agPlan(),parts=agParts(sys,pl),chosen=sys.filter(c=>(pl[c.id]||[]).length);
const L=[H("Consoles",{em:()=>{const p=agPlan();return `${sys.filter(c=>(p[c.id]||[]).length).length} of ${sys.length} picked`}})];
sys.forEach(c=>{const miss=c.total-c.front,lack=PARTS4.slice(1).some(([k])=>c[k]<c.total),low=hd?PARTS4.reduce((a,[k])=>a+(c[k+"Low"]||0),0):0;
  const st=(miss?`${c.front} of ${c.total} covers · ${miss} missing`:lack?`All ${c.total} covers · some backs, spines or discs missing`:`Complete · ${c.total} games`)+(low?` · ${low} low-res`:"");
  L.push({t:"toggle",label:c.name,ns:true,info:"On: this console is in the download. It gets the parts switched on below.",get:()=>(agPlan()[c.id]||[]).length>0,
    set:v=>{const p=agPlan();p[c.id]=v?agParts(sys,p):[];if(v&&!p[c.id].length)p[c.id]=PARTS4.map(x=>x[0]);ST.cfg.ui.artPlan=p},sub:()=>({text:st,cls:!miss&&!lack?"ok":""})})});
L.push(A("Select all","All","Every console in this download.",()=>{const p=agPlan(),use=agParts(sys,p);sys.forEach(c=>{p[c.id]=use.length?[...use]:PARTS4.map(x=>x[0])});ST.cfg.ui.artPlan=p;BSS.engine.scheduleSave()},{ns:true}),
  A("Select none","None","No console in this download.",()=>{const p=agPlan();sys.forEach(c=>{p[c.id]=[]});ST.cfg.ui.artPlan=p;BSS.engine.scheduleSave()},{ns:true}),
  H("What to get"));
PARTS4.forEach(([k,l])=>L.push({t:"toggle",label:l,ns:true,info:k==="disc"?"Disc art, or the cartridge, UMD or floppy disk for consoles whose games come on one.":`The ${l.toLowerCase()} of each case.`,get:()=>agParts(sys,agPlan()).includes(k),
  set:v=>{const p=agPlan(),cur=agParts(sys,p),next=PARTS4.map(x=>x[0]).filter(x=>x===k?v:cur.includes(x));AG.parts=next;sys.filter(c=>(p[c.id]||[]).length).forEach(c=>{const s=(p[c.id]||[]).filter(x=>x!==k);if(v)s.push(k);p[c.id]=s});ST.cfg.ui.artPlan=p}}));

const sum=()=>{const p=agPlan(),on=sys.filter(c=>(p[c.id]||[]).length),hd2=gp("ui.artHD")!==false;let missing=0,lowN=0;on.forEach(c=>(p[c.id]||[]).forEach(k=>{missing+=c.total-c[k];if(hd2)lowN+=c[k+"Low"]||0}));return {n:on.length,missing,lowN}};
const startRow=A("Start download",()=>{if(AG.busy)return "Running…";const s=sum();return s.missing+s.lowN===0&&s.n?"Check again":"Start"},`Pictures you already have are kept. Searching sends your game titles to LaunchBox, libretro and GameTDB. The first time also fetches the LaunchBox database (about 110 MB, once).`,BSS.pages.agStart,
  {ns:true,sub:()=>{const s=sum();return {text:!s.n?"Switch on at least one console":`${s.n} console${s.n>1?"s":""} · up to ${s.missing} missing picture${s.missing===1?"":"s"}`+(s.lowN?` and ${s.lowN} low-res`:""),cls:s.n?"":"warn"}}});
Object.defineProperty(startRow,"dim",{get:()=>sum().n===0,enumerable:true});
L.push(H("Options"),
  T("Sharpest scans first","ui.artHD",true,"Takes the sharpest version there is and swaps out low-res pictures you already have. A game with only small scans keeps the best one found, and gets upgraded when a sharper one turns up.",{keys:"hd sharp"}),
  H(""),startRow);
return L}
BSS.consoles={AG,MC,MG,PARTS4,agLoad,agParts,agPlan,artGetRows,conAdvPage,consolePage,dlClock,dlHook,infoRow,moveOrder,orderList,orderPage,took};
})();
