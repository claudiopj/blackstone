(function(){
"use strict";
const BSS=window.BSS,ST=BSS.S;
const {api,errMsg,esc,svcSet,svcState}=BSS.core;
const fltReal=x=>x.source!=="current"&&x.source!=="earlier";
function fltVals(list,d,names){const have=new Set(list.filter(fltReal).map(x=>x[d]||""));return Object.keys(names).filter(v=>have.has(v))}
function fltChips(list){const out=[];for(const [d,lab,names] of BSS.art.FLT_DIMS){const vals=fltVals(list,d,names),n=new Set(list.filter(fltReal).map(x=>x[d]||"")).size;if(ST.pkF[d]!=="all"||(vals.length&&n>=2))out.push({d,lab,names,vals})}return out}
const fltPass=x=>!fltReal(x)||BSS.art.FLT_DIMS.every(([d])=>ST.pkF[d]==="all"||(x[d]||"")===ST.pkF[d]);
ST.sSets={};;
const SETS_ON=()=>!!api.artSets;
function loadSets(sys,file,force){const k=BSS.art.ck(sys,file,"sets");let e=ST.sSets[k];if(e&&(e.busy||(e.list&&!force)))return;if(!e)e=ST.sSets[k]={list:null};
e.busy=Promise.resolve(api.artSets({systemId:sys,file})).then(r=>{e.list=(r&&r.sets||[]).map(x=>({...x,set:true,key:"set-"+x.id}));e.err=null;e.gen=(e.gen||0)+1}).catch(x=>{e.err=errMsg(x);e.list=e.list||[]}).finally(()=>{e.busy=null;if(ST.isOpen&&ST.studio&&ST.studio.v==="pick")BSS.engine.bump()})}
function onSetCand(e){const S=ST.sSets[BSS.art.ck(e.systemId,e.file,"sets")];if(!S||!S.list)return;let hit=false;
for(const x of S.list)for(const p of BSS.art.PARTS){const c=x.parts&&x.parts[p];if(c&&c.key===e.key){if(e.thumb)c.thumb=e.thumb;if(e.failed)c.failed=true;hit=true}}
if(hit&&ST.isOpen&&ST.studio&&ST.studio.v==="pick"&&ST.studio.view==="sets"){clearTimeout(onSetCand.t);onSetCand.t=setTimeout(()=>{if(!ST.sEls.cards)return;ST.sEls.cards.forEach(d=>{if(d._x&&d._x.set)setFill(d,d._x)});pickPreview()},60)}}
function setFill(d,x){const m=d.querySelector(".sx");if(!m)return;for(const p of BSS.art.PARTS){const el=m.querySelector("."+p[0]);const c=x.parts[p];BSS.art.slot(el,c&&c.thumb,`<div class="bsa-ph ${p==="disc"?"disc":p==="spine"?"spine":""}"></div>`)}}
const TAB_H=68,TAB_GAP=18,UP_LBL=104;
function pkGeo(){const G0=BSS.art.geo(),disc=!!(ST.studio&&ST.studio.part==="disc"&&ST.studio.view!=="sets"),narrow=G0.w<1250,sp=!!(ST.studio&&ST.studio.part==="spine"&&ST.studio.view!=="sets"&&ST.studio.v!=="mpick"),logo=!!(ST.studio&&ST.studio.part==="logo"&&ST.studio.view!=="sets");

const man=!!(ST.studio&&ST.studio.v==="mpick"),partsW=man?(narrow?260:300):0,pvW=narrow?340:400,gap=narrow?24:30,colW=G0.w-pvW-gap-(man?partsW+gap:0),cg=16,minW=disc?220:sp?440:logo?200:186,cols=Math.max(2,Math.min(6,Math.floor((colW+cg)/(minW+cg)))),cw=(colW-cg*(cols-1))/cols;

const sets=!!(ST.studio&&ST.studio.view==="sets");

const imW=cw-20,imH=Math.round(sets?imW*.78:disc?imW:sp?Math.max(40,Math.min(72,imW/11+14)):logo?Math.round(imW*.55):ST.studio&&ST.studio.part==="spine"?imW*1.25:imW*10/7),ch=imH+(sets?150:84);
const upL=sp?Math.max(200,G0.w-36-UP_LBL):0,upT=sp?Math.round(Math.max(44,Math.min(110,upL/12))):0,upH=sp?upT+24:0;
return {disc,sets,sp,upL,upT,upH,partsW,pvW,gap,colW,cols,cg,cw,imW,imH,ch,rowH:ch+cg,vpH:G0.h-96-(man?0:TAB_H+TAB_GAP)-(sp?upH+gap:0)}}
function partState(st,g,p){const l=BSS.art.lockOf(g,p),b=ST.sBusy[BSS.art.ck(st.sys,st.file,p)],have=g&&g.art&&g.art[p],fz=BSS.art.isFrozen(g),low=have&&g.low&&g.low[p];
if(b)return [b==="undo"?"Undoing…":b==="own"?"Choose a picture…":"Fetching…",l?"b-lock":"b-ok",l?"Your pick":"Shelf style"];
if(l)return [(l.look==="exact"?(l.key==="own"||l.key==="chosen"?"Your own picture":l.key==="kept"?"Kept from before":"Picked by you"):`${BSS.art.lookName(l.look)} look`)+(fz?" · game locked":"")+(have?"":" · missing"),"b-lock","Your pick"];
if(!have)return [fz?"Missing · game locked":"Missing · follows the shelf","b-miss","Shelf style"];
return [(fz?"Game locked":"Follows the shelf")+(low?" · low-res":""),fz?"b-lock":low?"b-lo":"b-ok","Shelf style"]}
const PK_MAN=st=>BSS.art.partsOf(st).length,PK_LOCK=st=>BSS.art.partsOf(st).length+(api.manualStudio?1:0);
const ACT_L={own:"My picture…",cut:"Cut from a full box…",undo:"Undo",retry:"Try again",index:"Get LaunchBox art",clearf:"Clear filters",undoset:"Undo set",sgdb:"Add SteamGridDB",sgdbfix:"Fix your SteamGridDB key",ss:"Connect ScreenScraper"};
const ACT_S={own:"A picture of your own · copied, never moved",cut:"The box opened flat: back, spine and front",undo:"The picture before this one",retry:"Look for versions again",index:"Fronts, backs, full boxes, discs · one-time download, about 110 MB",clearf:"Show every version again",undoset:"All four parts as they were before the set",sgdb:"More front posters, many in HD · free key",sgdbfix:"The key wasn't accepted · no posters until it's fixed",ss:"Every part for most consoles · free account"};
const ACCT_KEY_SVG='<svg viewBox="0 0 24 24" width="46" height="46" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><circle cx="8" cy="15" r="4"/><path d="M11 12l9-9M17 6l3 3M14 9l2 2"/></svg>';
const sgAsk=()=>window.bsPlatform&&bsPlatform.os==="android"?"":!svcSet("steamgriddb")?"sgdb":svcState("steamgriddb").state==="fail"?"sgdbfix":"";
const ssAsk=()=>window.bsPlatform&&bsPlatform.os==="android"?"":!svcSet("screenscraper")?"ss":"";
function pkList(st,c){
if(st.view==="sets"){const S=ST.sSets[BSS.art.ck(st.sys,st.file,"sets")];if(!S||!S.list)return [];const k=(S.gen||0)+"|"+!!S.undo;if(S._k!==k){S._k=k;S._all=S.list.concat(S.undo?[{act:"undoset",key:"act-undoset"}]:[])}return S._all}
const L0=c&&c.list?(c.sorted||c.list):[];if(!c||!c.list)return L0;const fk=JSON.stringify(ST.pkF);if(c._fk!==fk||c._fsrc!==L0){c._fk=fk;c._fsrc=L0;c._fl=BSS.art.fltOn()?L0.filter(fltPass):L0}const L=c._fl,A=[];

const lbIdx=c.note==="noindex"&&!!api.artBuildIndex;if(lbIdx)A.push({act:"index",key:"act-index"});if(!L.length&&!c.pending&&!lbIdx)A.push({act:"retry",key:"act-x"});
const sg=st.part==="front"?sgAsk():"";if(sg)A.push({act:sg,key:"act-sgdb",acct:"steamgriddb"});
const ss=ssAsk();if(ss)A.push({act:ss,key:"act-ss",acct:"screenscraper"});
if(api.artOwn){A.push({act:"own",key:"act-own"});if(st.part==="spine")A.push({act:"cut",key:"act-cut"})}
if(api.artUndo)A.push({act:"undo",key:"act-undo"});
if(!L.length&&L0.length)A.length=0,A.push({act:"clearf",key:"act-clearf"}),api.artOwn&&A.push({act:"own",key:"act-own"});
const ak=st.part+"|"+L.length+"|"+(c.note||"")+"|"+(c.gen||0)+"|"+sg+"|"+ss+"|"+!!c.pending;if(c._actK!==ak||c._src!==L){c._actK=ak;c._src=L;c._all=L.concat(A)}return c._all}
function pickBuild(st){const g=BSS.art.gameOf(st.sys,st.file);if(st.zone===undefined){st.zone="parts";st.pr=prOf(st)}
ST.E.bsa.innerHTML=`<div class="bsa-pk"><div class="bsa-parts"><div class="bsa-ghl"></div>${SETS_ON()?`<div class="bsa-part sets" data-r="-1"><div class="th bsa-sx4"><i></i><i></i><i></i><i></i></div><div class="tx"><div class="nm">Sets</div><div class="st">Front, back, spine and disc that belong together</div></div><span class="badge b-alt">Sets</span></div>`:""}${BSS.art.partsOf(st).map((p,r)=>`<div class="bsa-part" data-r="${r}"><div class="th ${p==="spine"?"tall":p==="disc"?"round":""}"></div><div class="tx"><div class="nm">${BSS.art.PART_N[p]}</div><div class="st"></div></div><span class="badge"></span></div>`).join("")}${api.manualStudio?`<div class="bsa-part man" data-r="${PK_MAN(st)}"><div class="th bsm-th"><div class="bsa-ph mini"><span>📖</span></div></div><div class="tx"><div class="nm">Manual</div><div class="st">Every manual found for this game</div></div><span class="badge b-ok">Manuals</span></div>`:""}<div class="bsa-glock mini" role="switch"><span class="ic">${BSS.art.LOCK_SVG}</span><div class="tx"><b>Lock this game</b><span></span></div><div class="sw"><i></i></div><span class="v"></span></div></div>
  <div class="bsa-cw"><div class="bsa-ch"><h3></h3><span></span></div><div class="bsa-flt"></div><div class="bsa-cvp"><div class="bsa-cgrid"></div></div></div><div class="bsa-pv"></div></div>`;
ST.sEls={pk:ST.E.bsa.querySelector(".bsa-pk"),flt:ST.E.bsa.querySelector(".bsa-flt"),setsRow:ST.E.bsa.querySelector(".bsa-part.sets"),parts:[...ST.E.bsa.querySelectorAll(".bsa-part:not(.man):not(.sets)")],man:ST.E.bsa.querySelector(".bsa-part.man"),hl:ST.E.bsa.querySelector(".bsa-ghl"),h3:ST.E.bsa.querySelector(".bsa-ch h3"),ch:ST.E.bsa.querySelector(".bsa-ch span"),grid:ST.E.bsa.querySelector(".bsa-cgrid"),cards:new Map(),selI:-1,y:-1,cardsK:null,chl:null,P:BSS.art.caseBuild(ST.E.bsa.querySelector(".bsa-pv"),g?g.title:st.title)};

ST.sEls.pk.classList.add("ptabs");ST.E.bsa.querySelector(".bsa-pv").insertAdjacentHTML("afterbegin",'<div class="bsa-now"><span>Now</span><div class="im"></div></div>');ST.sEls.now=ST.E.bsa.querySelector(".bsa-now");ST.sEls.tabX=null;
ST.sEls.lock=ST.E.bsa.querySelector(".bsa-glock");ST.sEls.lock.onclick=()=>pickInput("y");if(ST.sEls.man)ST.sEls.man.onclick=()=>BSS.manual.openManualFromArt();
if(ST.sEls.setsRow)ST.sEls.setsRow.onclick=()=>{const s2=ST.studio;s2.view="sets";s2.zone=null;s2.pr=null;s2.i=0;s2.y=0;loadSets(s2.sys,s2.file);BSS.ui.render()};
ST.sEls.parts.forEach((d,r)=>{d.onclick=()=>{ST.studio.zone=null;ST.studio.pr=null;if(ST.studio.view==="sets"){ST.studio.view=null;ST.studio.part=BSS.art.partsOf(ST.studio)[r];ST.studio.i=-1;ST.studio.y=0;BSS.art.loadCands(ST.studio.sys,ST.studio.file,ST.studio.part);BSS.ui.render();return}pickPart(r-BSS.art.partsOf(ST.studio).indexOf(ST.studio.part))}});
ST.sEls.P.turn.onclick=()=>{ST.studio.turned=!ST.studio.turned;BSS.ui.render()};ST.sEls.P.disc.onclick=()=>{ST.studio.still=!ST.studio.still;BSS.ui.render()};

const pv=ST.E.bsa.querySelector(".bsa-pv");if(BSS.art.geo().h>=720){pv.classList.add("nb");pv.insertAdjacentHTML("beforeend",'<div class="bsa-nb"><div class="row"></div><div class="cap">Next to its neighbours</div></div>');ST.sEls.P.nb=pv.querySelector(".bsa-nb");ST.sEls.P.nbRow=ST.sEls.P.nb.firstChild}

ST.sEls.pk.insertAdjacentHTML("beforeend",'<div class="bsa-up"><span class="k">Up close</span><div class="sl"><div class="rot"></div></div></div>');ST.sEls.up=ST.sEls.pk.querySelector(".bsa-up");ST.sEls.upRot=ST.sEls.up.querySelector(".rot")}
function pickSig(st){const c=ST.sCands[BSS.art.ckP(st)];if(st.view==="sets"){const S=ST.sSets[BSS.art.ck(st.sys,st.file,"sets")];return ["sets",!S||!S.list?"w":S.list.length,S&&S.gen||0,S&&S.undo?1:0,S&&S.err?"e":""].join("|")}
return [st.part,JSON.stringify(ST.pkF),!c||c.list===null?"w":c.list.length,c&&c.gen||0,c&&c.note||"",c&&c.err?"e":"",ST.sIndexBusy?1:0].join("|")}
function pickCards(st){const c=ST.sCands[BSS.art.ckP(st)],pg=pkGeo(),gr=ST.sEls.grid,newPart=ST.sEls.cardsPart!==st.part;ST.sEls.cardsPart=st.part;
if(c&&c.dirty&&!c.busy){c.dirty=false;BSS.art.loadCands(st.sys,st.file,st.part,true)}
const dm=ST.sEls.pk.classList.contains("disc")!==pg.disc;ST.sEls.pk.classList.toggle("disc",pg.disc);ST.sEls.pk.classList.toggle("cart",BSS.art.isCartSys(st.sys));ST.sEls.pk.style.gridTemplateColumns=`${pg.pvW}px ${pg.colW}px`;ST.sEls.pk.style.gap=pg.gap+"px";
ST.sEls.pk.classList.toggle("spmode",pg.sp);if(pg.sp&&ST.sEls.up){ST.sEls.pk.style.setProperty("--upH",pg.upH+"px");ST.sEls.up.style.setProperty("--L",pg.upL+"px");ST.sEls.up.style.setProperty("--T",pg.upT+"px");gr.style.setProperty("--spH",pg.imH+"px")}ST.sEls.h3.textContent=st.view==="sets"?"Matching sets":BSS.art.PART_L[st.part];if(dm)BSS.art.fadeFix(ST.E.bsa.querySelector(".bsa-cvp"));
ST.sEls.cards.forEach(d=>d.remove());ST.sEls.cards.clear();ST.sEls.selI=-1;ST.sEls.y=-1;ST.sEls.chl=null;gr.innerHTML="";gr.style.height="";gr.classList.toggle("still",!!st.still);

if(newPart){gr.style.transition="none";gr.style.transform="";requestAnimationFrame(()=>requestAnimationFrame(()=>{gr.style.transition=""}))}
const empty=h=>{gr.style.transform="";st.y=0;gr.innerHTML=h};
if(st.view==="sets"){const S=ST.sSets[BSS.art.ck(st.sys,st.file,"sets")];if(!S||!S.list){empty(`<div class="bsa-empty">Looking for front, back, spine and disc that belong together…</div>`);return}
  if(!S.list.length&&!S.undo){empty(`<div class="bsa-empty card"><b>No complete set for this game yet</b><p>${esc(S.err||"No source has a front, back, spine and disc from one release. Pick each part on its own.")}</p></div>`);return}}
else if(!c||c.list===null){empty(`<div class="bsa-empty">Looking for every version of the ${esc(BSS.art.PART_L[st.part].toLowerCase())}…</div>`);return}
const L=pkList(st,c);
if(st.i>=L.length)st.i=L.length-1;if(st.i<0){const u=L.findIndex(x=>x.inUse);st.i=Math.max(0,u);st.y=0}
gr.style.height=Math.ceil(L.length/pg.cols)*pg.rowH+"px";
ST.sEls.chl=document.createElement("div");ST.sEls.chl.className="bsa-chl"+(pg.disc?" dk":"");ST.sEls.chl.style.cssText=`width:${pg.cw}px;height:${pg.ch}px`;gr.prepend(ST.sEls.chl)}
function cardHtml(x,pg,part,c){
if(x.set){const SN=({launchbox:"LaunchBox",gametdb:"GameTDB",screenscraper:"ScreenScraper",mixed:"Mixed sources"})[x.source]||x.source;
  return `<div class="in set"><div class="im sx" style="height:${pg.imH}px"><i class="f"></i><i class="s"></i><i class="b"></i><i class="d"></i></div><div class="ed" title="${esc(x.label)}">${esc(x.label.replace(/ · complete$/,""))}</div><div class="src">${esc(SN)} · complete</div>
  <div class="meta">${x.region?`<span class="chip reg">${esc(BSS.art.REG_S[x.region]||x.region.toUpperCase())}</span>`:""}${x.hd?'<span class="chip sz hd">HD</span>':""}${x.same?'<span class="chip">One full scan</span>':""}</div></div><div class="use"></div>`}
if(x.act)return `<div class="in act${x.acct?" acct":""}"><div class="im${part==="disc"?" disc":""}" style="height:${pg.imH}px${part==="disc"?`;width:${pg.imH}px`:""}"><span>${x.acct?ACCT_KEY_SVG:x.act==="undo"?"↶":x.act==="retry"||x.act==="index"?"↻":"+"}</span></div><div class="ed">${esc(x.act==="index"&&ST.sIndexBusy?"Building…":ACT_L[x.act])}</div><div class="src">${esc(ACT_S[x.act])}</div></div><div class="use"></div>`;
let disc=part==="disc",sz=x.w&&x.h?`${x.w} × ${x.h}`:"",short=Math.min(x.w||1e9,x.h||1e9),lim=part==="spine"?100:part==="disc"?500:700,low=x.w&&x.h&&short<lim,hd=x.kind==="hd"||(x.w&&x.h&&short>=(part==="spine"?160:1500));if(hd)low=false;

const RG={usa:"USA",eur:"Europe",jpn:"Japan",world:"World"},where=x.source==="current"?"Your current file":x.source==="earlier"?"An earlier pick":[RG[x.region]||(x.region?x.region.toUpperCase():""),BSS.art.KIND_N[x.kind]||x.kind||""].filter(Boolean).join(" · ")||String(x.label||"Version");
return `<div class="in"><div class="im${disc?" disc":part==="spine"?" sp":""}" style="height:${pg.imH}px${disc?`;width:${pg.imH}px`:part==="spine"?`;--L:${Math.round(pg.imW-12)}px;--T:${Math.round(pg.imH-8)}px`:""}"></div><div class="ed" title="${esc(x.label||"")}">${esc(where)}</div>
  <div class="meta"><span class="src">${esc(x.source==="current"||x.source==="earlier"?"":BSS.art.SRC_N[x.source]||x.source||"")}</span><span class="chip sz${hd?" hd":""}${sz?"":" wait"}">${sz?(hd?"HD":low?"Low-res":"Sharp"):"Size …"}</span>${x.failed?'<span class="chip warn">Couldn\'t download</span>':""}${x.edition==="reprint"?'<span class="chip warn">Reprint</span>':x.edition==="special"?'<span class="chip sp">Special</span>':""}</div></div><div class="use"></div>`}
const cardPh=(part,x)=>`<div class="bsa-ph ${part==="disc"?"disc":x&&x.stopped?"":"wait"}"></div>`;
function pickFill(st){const c=ST.sCands[BSS.art.ckP(st)],L=pkList(st,c),pg=pkGeo(),y0=Math.min(ST.sEls.y<0?st.y:ST.sEls.y,st.y),y1=Math.max(ST.sEls.y<0?st.y:ST.sEls.y,st.y);
const r0=Math.max(0,Math.floor(y0/pg.rowH)-1),r1=Math.ceil((y1+pg.vpH)/pg.rowH)+1,i0=r0*pg.cols,i1=Math.min(L.length,(r1+1)*pg.cols);
ST.sEls.cards.forEach((d,i)=>{if(i<i0||i>=i1){d.remove();ST.sEls.cards.delete(i)}});
for(let i=i0;i<i1;i++){if(ST.sEls.cards.has(i))continue;const x=L[i],d=document.createElement("div");d.className="bsa-card"+(pg.disc?" dk":"")+(x.failed?" failed":"");d._x=x;d.style.cssText=`width:${pg.cw}px;height:${pg.ch}px;transform:translate(${(i%pg.cols)*(pg.cw+pg.cg)}px,${Math.floor(i/pg.cols)*pg.rowH}px)`;
  d.innerHTML=cardHtml(x,pg,st.part,c);if(x.set)setFill(d,x);else if(!x.act)BSS.art.slot(d.querySelector(".im"),x.thumb,cardPh(st.part,x));
  d.onmouseenter=()=>{if(ST.device==="mouse"&&(ST.studio.i!==i||ST.studio.zone)){ST.studio.i=i;ST.studio.zone=null;BSS.ui.render()}};d.onclick=()=>{ST.studio.i=i;ST.studio.zone=null;pickInput("a")};
  ST.sEls.grid.append(d);ST.sEls.cards.set(i,d)}}
function patchCard(x){if(!ST.sEls.cards||!ST.studio||ST.studio.v!=="pick"||ST.studio.view==="sets")return;const st=ST.studio,c=ST.sCands[BSS.art.ckP(st)];if(!c)return;ST.sEls.cards.forEach(d=>{if(d._x!==x)return;
BSS.art.slot(d.querySelector(".im"),x.thumb,cardPh(st.part,x));const tmp=document.createElement("div");tmp.innerHTML=cardHtml(x,pkGeo(),st.part,c);
const m=d.querySelector(".meta"),m2=tmp.querySelector(".meta");if(m&&m2&&m.innerHTML!==m2.innerHTML)m.innerHTML=m2.innerHTML;d.classList.toggle("failed",!!x.failed)})}
function fltPaint(st,c){const el=ST.sEls.flt;if(!el)return;const sets=st.view==="sets",ch=sets||!c||!c.list?[]:fltChips(c.list),fz=st.zone==="flt";
const items=ch.map(x=>({k:x.d,t:`${x.lab}: ${ST.pkF[x.d]==="all"?"All":x.names[ST.pkF[x.d]]||ST.pkF[x.d]}`,on:ST.pkF[x.d]!=="all"})).concat(BSS.art.fltOn()&&!sets?[{k:"clear",t:"Clear filters",on:false}]:[]);
st.fItems=items.map(x=>x.k);if(st.fi>=items.length)st.fi=Math.max(0,items.length-1);
const sig=items.map(x=>x.k+x.t+x.on).join()+"|"+(fz?st.fi:-1)+"|"+ST.device;if(el._s===sig)return;el._s=sig;
el.classList.toggle("cur",fz);
el.innerHTML=items.length?items.map((x,j)=>`<i class="${x.on?"on ":""}${x.k==="clear"?"clr ":""}${fz&&st.fi===j?"cur":""}" data-k="${x.k}">${esc(x.t)}</i>`).join("")+`<span class="k">${sets?"":BSS.ui.G("view","F")} Filters</span>`:sets?"":`<span class="k none">One kind of version here · nothing to filter</span>`;
el.querySelectorAll("i").forEach((it,j)=>it.onclick=e=>{e.stopPropagation();ST.studio.fi=j;fltStep(ST.studio,it.dataset.k)})}
function fltStep(st,k){const c=ST.sCands[BSS.art.ckP(st)],cur=pkList(st,c)[st.i];
if(k==="clear")ST.pkF={region:"all",source:"all",kind:"all",edition:"all"};
else{const D=BSS.art.FLT_DIMS.find(x=>x[0]===k);if(!D||!c||!c.list)return;const vals=["all",...fltVals(c.list,k,D[2])],i=vals.indexOf(ST.pkF[k]);ST.pkF={...ST.pkF,[k]:vals[(i+1)%vals.length]}}
BSS.engine.play("tick",1);const L=pkList(st,c),j=cur?L.indexOf(cur):-1;st.i=j>=0?j:0;st.y=0;sSig2();BSS.ui.render()}
const prOf=st=>st.view==="sets"?-1:BSS.art.partsOf(st).indexOf(st.part);
const sSig2=()=>{if(ST.sEls)ST.sEls.cardsK=null};
function pickUpdate(st){const g=BSS.art.gameOf(st.sys,st.file),c=ST.sCands[BSS.art.ckP(st)],L=pkList(st,c);BSS.art.lockBarPaint(st,g);fltPaint(st,c);
const inParts=st.zone==="parts",onMan=inParts&&st.pr===PK_MAN(st)&&!!ST.sEls.man;ST.sEls.pk.classList.toggle("inparts",inParts);ST.sEls.pk.classList.toggle("onman",onMan);if(ST.sEls.lock)ST.sEls.lock.classList.toggle("cur",inParts&&st.pr===PK_LOCK(st));ST.sEls.hl.classList.toggle("focus",inParts&&st.pr!==PK_LOCK(st));if(ST.sEls.man)ST.sEls.man.classList.toggle("on",onMan);
const sig=pickSig(st);if(ST.sEls.cardsK!==sig){ST.sEls.cardsK=sig;pickCards(st)}
const onSets=st.view==="sets"&&!onMan;if(ST.sEls.setsRow){ST.sEls.setsRow.classList.toggle("on",onSets);const S=ST.sSets[BSS.art.ck(st.sys,st.file,"sets")],t=S&&S.list?(S.list.length?`${S.list.length} complete set${S.list.length===1?"":"s"} found`:"No complete set yet"):"Front, back, spine and disc that belong together",se=ST.sEls.setsRow.querySelector(".st");if(se.textContent!==t)se.textContent=t}
ST.sEls.parts.forEach((d,r)=>{const p=BSS.art.partsOf(st)[r],[s,b,bt]=g?partState(st,g,p):["","",""];d.classList.toggle("on",p===st.part&&!onMan&&!onSets);const se=d.querySelector(".st"),be=d.querySelector(".badge");if(se.textContent!==s)se.textContent=s;if(be.textContent!==bt){be.textContent=bt;be.className="badge "+b}
  BSS.art.slot(d.querySelector(".th"),g&&g.art&&g.art[p],'<div class="bsa-ph mini"></div>')});

{const ti=(onSets?-1:onMan?PK_MAN(st):BSS.art.partsOf(st).indexOf(st.part))+(ST.sEls.setsRow?1:0);if(!ST.sEls.tabX)ST.sEls.tabX=[...ST.sEls.pk.querySelectorAll(".bsa-parts > .bsa-part")].map(e=>[e.offsetLeft,e.offsetWidth]);const p=ST.sEls.tabX[ti]||[0,0],ht=`translateX(${p[0]}px)`;
  if(ST.sEls.hl._t!==ht){ST.sEls.hl._t=ht;ST.sEls.hl.style.transform=ht;ST.sEls.hl.style.width=p[1]+"px"}}
const n=L.length,nc=c&&c.list?c.list.length:0;if(ST.sEls.ch){const off=c&&c.note==="offline",idx=c&&c.note==="noindex",prep=c&&c.note==="preparing";const t=c&&c.list?(!nc?(off||c.lost?"couldn't download any of them · check the connection, then Try again":idx?"the LaunchBox index isn't built yet":prep?"getting the LaunchBox index ready…":c.err?c.err:"nothing found for this part yet · use a picture of your own"):n?(c.list.every(x=>x.failed)?"couldn't download any of them · check the connection":c.list.length===1&&c.list[0].source==="current"?"only one source for this game":`${nc} version${nc===1?"":"s"} · best match for the shelf style first${c.note==="noindex"?" · LaunchBox index not built yet":""}`):""):"";

  const t2=c&&c.list&&c.pending&&!c.err?(nc?`${nc} version${nc===1?"":"s"} so far · still looking…`:"still looking…"):t;if(ST.sEls.ch.textContent!==t2)ST.sEls.ch.textContent=t2}
if(onSets&&ST.sEls.ch){const S=ST.sSets[BSS.art.ck(st.sys,st.file,"sets")],n2=S&&S.list?S.list.length:null,t=n2==null?"looking…":n2?`${n2} complete set${n2===1?"":"s"} · A puts all four parts in at once`:"no complete set: pick each part on its own";if(ST.sEls.ch.textContent!==t)ST.sEls.ch.textContent=t}
else if(BSS.art.fltOn()&&ST.sEls.ch&&c&&c.list&&c.list.length){const nf=c._fl?c._fl.length:0,t=`${nf} of ${c.list.length} versions · filtered`;if(ST.sEls.ch.textContent!==t)ST.sEls.ch.textContent=t}
if(onMan){const t="Every manual for this game · A opens them";if(ST.sEls.ch.textContent!==t)ST.sEls.ch.textContent=t;if(ST.sEls.h3.textContent!=="Manual")ST.sEls.h3.textContent="Manual"}else{const h=onSets?"Matching sets":BSS.art.PART_L[st.part];if(ST.sEls.h3.textContent!==h)ST.sEls.h3.textContent=h}
if(n){const pg=pkGeo(),r=Math.floor(st.i/pg.cols),top=r*pg.rowH,maxY=Math.max(0,Math.ceil(n/pg.cols)*pg.rowH-pg.vpH+20);
  if(top<st.y+6)st.y=Math.max(0,top-12);else if(top+pg.ch>st.y+pg.vpH-10)st.y=top+pg.ch-pg.vpH+26;st.y=Math.max(0,Math.min(st.y,maxY));
  pickFill(st);if(ST.sEls.y!==st.y){ST.sEls.grid.style.transform=st.y?`translateY(${-st.y}px)`:"";ST.sEls.y=st.y}
  const want=inParts?-1:st.i;if(ST.sEls.selI!==want){const a=ST.sEls.cards.get(ST.sEls.selI);if(a)a.classList.remove("sel");ST.sEls.selI=want}const b=ST.sEls.cards.get(want);if(b&&!b.classList.contains("sel"))b.classList.add("sel");if(ST.sEls.chl)ST.sEls.chl.style.opacity=inParts?"0":"";
  if(ST.sEls.chl){const t=`translate(${(st.i%pg.cols)*(pg.cw+pg.cg)}px,${r*pg.rowH}px)`;if(ST.sEls.chl._t!==t){ST.sEls.chl._t=t;ST.sEls.chl.style.transform=t}}
  ST.sEls.grid.classList.toggle("still",!!st.still);

  const lk=BSS.art.lockOf(g,st.part),best=!BSS.art.fltOn()&&st.view!=="sets"&&L.length>1&&L[0]&&!L[0].act&&!L[0].inUse?L[0]:null;ST.sEls.cards.forEach(d=>{const x=d._x,u=d.querySelector(".use"),t=x.inUse?(lk&&lk.look==="exact"&&lk.key===x.key?"In use · your pick":"In use"):x===best?"Best match":"";if(u.textContent!==t){u.textContent=t;u.classList.toggle("on",!!t);u.classList.toggle("best",x===best&&!x.inUse)}})}
pickPreview()}
const hue=s=>[...String(s||"")].reduce((a,c)=>a+c.charCodeAt(0)*7,0)%360;
const spinePh=g=>`<div class="bsa-ph spine" style="background:hsl(${hue(g.title)},38%,22%)"><span>${esc(g.title)}</span></div>`;
function nbPaint(st,x){const P=ST.sEls.P;if(!P||!P.nb)return;const e=ST.sGames[st.sys],L=e&&e.list||[],f=String(st.file).toLowerCase(),k=L.findIndex(g=>String(g.file).toLowerCase()===f);
if(k<0){P.nb.classList.remove("on");return}
const a=Math.max(0,Math.min(k-3,L.length-6)),S=L.slice(a,a+6),sig=a+"|"+S.length+"|"+(e.ver||0);
if(P.nb._s!==sig){P.nb._s=sig;P.nbRow.innerHTML=S.map((g,j)=>`<div class="sp${a+j===k?" me":""}"></div>`).join("");P.nbEls=[...P.nbRow.children];S.forEach((g,j)=>{if(a+j!==k)BSS.art.slot(P.nbEls[j],g.art&&g.art.spine,spinePh(g))})}
const g=L[k],u=st.part==="spine"&&x&&x.thumb?x.thumb:g.art&&g.art.spine;BSS.art.slot(P.nbEls[k-a],u,spinePh(g));P.nb.classList.add("on")}
function pickPreview(){const st=ST.studio;if(!st||st.v!=="pick"||!ST.sEls.P)return;
if(st.view==="sets"){const g=BSS.art.gameOf(st.sys,st.file),S=ST.sSets[BSS.art.ck(st.sys,st.file,"sets")],x=S&&S.list?pkList(st,null)[st.i]:null,art=Object.assign({},g&&g.art||{});
  if(x&&x.set)for(const p of BSS.art.PARTS){const c=x.parts[p];if(c&&c.thumb)art[p]=c.thumb}
  BSS.art.casePaint(ST.sEls.P,art,{turned:st.turned,k:"On your shelf",what:x?(x.act?ACT_L[x.act]:x.label.replace(/ · complete$/,"")):"",why:x&&x.set?`Front, back, spine and disc together${x.same?", back and spine from one full scan":""}. A puts all four in as your picks.`:x&&x.act?ACT_S[x.act]+".":""});nbPaint(st,null);spPaint(st,art);return}const g=BSS.art.gameOf(st.sys,st.file),c=ST.sCands[BSS.art.ckP(st)],L=pkList(st,c),x0=L[st.i],x=x0&&!x0.act?x0:null;
const art=Object.assign({},g&&g.art||{});if(art[st.part])art[st.part]=BSS.art.t360(art[st.part]);if(x&&x.thumb&&!x.inUse)art[st.part]=x.thumb;const lk=BSS.art.lockOf(g,st.part);
if(st.part!=="disc")delete art.disc;
let why="";if(x){const sz=x.w&&x.h?`${x.w} × ${x.h} `:"",kind=x.kind==="hd"?"HQ picture":x.kind==="clean"?"clean picture":"scan";why=`${sz}${kind} from ${BSS.art.SRC_N[x.source]||x.source}.`;
  why+=x.inUse?(lk&&lk.look==="exact"&&lk.key===x.key?" In use · your pick: auto-fetch leaves it, a shelf style change replaces it unless the game is locked.":" In use now.") :st.i===0&&L.length>1?` Best match for ${BSS.art.lookName(c.look)}.`:"";if(x.edition==="reprint")why+=" Has a reprint banner.";}
if(x0&&x0.act){why=ACT_S[x0.act]+".";}

const trying=!!(x&&x.thumb&&!x.inUse&&st.zone!=="parts"),cur=g&&g.art&&g.art[st.part];
if(ST.sEls.now){ST.sEls.now.classList.toggle("on",trying&&!!cur);if(trying&&cur)BSS.art.slot(ST.sEls.now.querySelector(".im"),BSS.art.t360(cur),"")}
BSS.art.casePaint(ST.sEls.P,art,{discBig:st.part==="disc",still:!!st.still,spineBig:st.part==="spine"&&!st.turned,turned:st.part==="back"?!st.turned:st.turned,k:trying?`Trying · ${BSS.ui.btnLabel("a")} uses it`:"On your shelf",what:x?x.label||"":x0&&x0.act?ACT_L[x0.act]:"",why});nbPaint(st,x);spPaint(st,art)}
function spPaint(st,art){const P=ST.sEls.P,pv=P&&P.turn.parentNode.parentNode,on=st.view!=="sets"&&st.part==="spine";
if(pv)pv.classList.toggle("sbig",on&&!st.turned&&!!(P.nb&&P.nb.classList.contains("on")));
if(on&&ST.sEls.upRot){BSS.art.slot(ST.sEls.upRot,art.spine,`<div class="bsa-ph spine"><span>${esc(P.title||"")}</span></div>`);BSS.art.caseSharp(ST.sEls.upRot)}}
function setDirty(st){const pre=st.sys+"|"+String(st.file).toLowerCase()+"|";Object.keys(ST.sCands).forEach(kk=>{if(kk.startsWith(pre))ST.sCands[kk].dirty=true})}
async function useSetUI(st,x){const k=BSS.art.ck(st.sys,st.file,"*");if(ST.sBusy[k])return;const g=BSS.art.gameOf(st.sys,st.file);ST.sBusy[k]="set";BSS.art.PARTS.forEach(p=>ST.sBusy[BSS.art.ck(st.sys,st.file,p)]="set");BSS.engine.play("tick",1);BSS.ui.toast(`Putting in ${x.label.replace(/ · complete$/,"")}…`);BSS.engine.bump();
try{const r=await api.artUseSet({systemId:st.sys,file:st.file,setId:x.id});if(g){BSS.art.artPatch(g,"front",r&&r.art);if(r&&r.lock)g.lock=r.lock}const S=ST.sSets[BSS.art.ck(st.sys,st.file,"sets")];if(S)S.undo=true;BSS.engine.play("toast");BSS.ui.toast(`${x.label.replace(/ · complete$/,"")}: all four parts in · your pick`)}
catch(e){BSS.ui.toast(errMsg(e));BSS.engine.play("error")}delete ST.sBusy[k];BSS.art.PARTS.forEach(p=>delete ST.sBusy[BSS.art.ck(st.sys,st.file,p)]);setDirty(st);BSS.art.afterChange(st.sys,st.file,"*");BSS.engine.bump()}
async function undoSetUI(st){const k=BSS.art.ck(st.sys,st.file,"*");if(ST.sBusy[k]||!api.artUndoSet)return;const g=BSS.art.gameOf(st.sys,st.file);ST.sBusy[k]="undo";BSS.engine.bump();
try{const r=await api.artUndoSet({systemId:st.sys,file:st.file});if(g){BSS.art.artPatch(g,"front",r&&r.art);if(r&&r.lock)g.lock=r.lock}const S=ST.sSets[BSS.art.ck(st.sys,st.file,"sets")];if(S)S.undo=false;BSS.engine.play("back");BSS.ui.toast("The four parts are back as they were")}
catch(e){BSS.ui.toast(errMsg(e));BSS.engine.play("error")}delete ST.sBusy[k];setDirty(st);BSS.art.afterChange(st.sys,st.file,"*");if(st.i>=pkList(st,null).length)st.i=0;BSS.engine.bump()}
function pickPart(d){const st=ST.studio,pp=BSS.art.partsOf(st),n=pp.indexOf(st.part)+d;if(n<0||n>=pp.length){BSS.engine.play("error");return}st.part=pp[n];if(st.zone==="parts")st.pr=n;st.i=-1;st.y=0;BSS.engine.play("tick",d);BSS.art.loadCands(st.sys,st.file,st.part);BSS.ui.render()}
async function pickUse(st,x){const k=BSS.art.ckP(st);if(ST.sBusy[k])return;if(x.inUse){const lk=BSS.art.lockOf(BSS.art.gameOf(st.sys,st.file),st.part);if(lk&&lk.look==="exact"&&lk.key===x.key){BSS.ui.toast("Already in use");return}}
const g=BSS.art.gameOfP(st),c=ST.sCands[k];ST.sBusy[k]="use";BSS.engine.play("tick",1);BSS.engine.bump();
try{const r=await api.artUse({...BSS.art.pcApiOf(st),part:st.part,key:x.key});BSS.art.artPatch(g,st.part,r&&r.art);if(g){g.lock=g.lock||{};g.lock[st.part]={look:"exact",key:x.key}}if(c)c.list.forEach(z=>z.inUse=z.key===x.key);BSS.engine.play("toast");BSS.ui.toast(`${BSS.art.PART_L[st.part]}: ${x.label||"this version"} · your pick`)}
catch(e){BSS.ui.toast(errMsg(e));BSS.engine.play("error")}delete ST.sBusy[k];BSS.art.loadGames(st.sys,true);BSS.engine.bump()}
function pickInput(a,rep){const st=ST.studio,c=ST.sCands[BSS.art.ckP(st)],L=pkList(st,c),pg=pkGeo(),g=BSS.art.gameOf(st.sys,st.file);

if(a==="flt"){if(rep)return;if(st.zone==="flt"){st.zone=st.fPrev===undefined?"parts":st.fPrev;if(st.zone==="parts")st.pr=prOf(st);BSS.engine.play("back");BSS.ui.render();return}
  if(st.view==="sets"||!(st.fItems&&st.fItems.length)){BSS.ui.toast(st.view==="sets"?"Sets aren't filtered":"Nothing to filter for this part");BSS.engine.play("error");return}
  st.fPrev=st.zone;st.zone="flt";st.fi=0;BSS.engine.play("open");BSS.ui.render();return}
if(st.zone==="flt"){const n=(st.fItems||[]).length;
  if(a==="left"||a==="right"){const k=st.fi+(a==="right"?1:-1);if(k>=0&&k<n){st.fi=k;BSS.engine.play("tick",a==="right"?1:-1)}else if(!rep)BSS.engine.play("error")}
  else if(a==="a"&&n){fltStep(st,st.fItems[st.fi]);return}
  else if(a==="down"){st.zone=st.fPrev===undefined?"parts":st.fPrev;if(st.zone==="parts")st.pr=prOf(st);BSS.engine.play("tick",1)}
  else if(!rep&&a!=="up")BSS.engine.play("error");
  BSS.ui.render();return}
if(a==="lb"||a==="rb"){if(st.view==="sets"){st.view=null;st.i=-1;st.y=0;st.part=BSS.art.partsOf(st)[0];if(st.zone==="parts")st.pr=0;BSS.art.loadCands(st.sys,st.file,st.part);BSS.engine.play("tick",1);BSS.ui.render();return}pickPart(a==="rb"?1:-1);return}

if(a==="x"&&st.view==="sets"){BSS.ui.toast("Choose a part to put it back on the shelf style");return}
if(a==="x"){if(BSS.art.lockOf(g,st.part)){const p=st.part;BSS.art.mixApply(st.sys,st.file,p,"shelf")}else BSS.ui.toast(`${BSS.art.PART_L[st.part]} already follows the shelf style`);return}
if(a==="y"){if(g)BSS.art.toggleLock(st.sys,st.file);return}

if(st.zone==="parts"){const pp=BSS.art.partsOf(st),r=st.pr!=null?st.pr:pp.indexOf(st.part);
  if(a==="left"||a==="right"){const n=r+(a==="right"?1:-1),lo=SETS_ON()?-1:0;if(n<lo){if(!rep){ST.focus="side";BSS.engine.play("tick",-1)}}else if(n>PK_LOCK(st)){if(!rep)BSS.engine.play("error")}else{st.pr=n;
    if(n===-1){st.view="sets";st.i=0;st.y=0;loadSets(st.sys,st.file)}
    else if(n<pp.length&&(pp[n]!==st.part||st.view==="sets")){st.view=null;st.part=pp[n];st.i=-1;st.y=0;BSS.art.loadCands(st.sys,st.file,st.part)}BSS.engine.play("tick",a==="right"?1:-1)}}
  else if((a==="a"||a==="down")&&r===-1){st.zone=null;st.pr=null;st.i=0;BSS.engine.play("open")}
  else if(a==="a"&&r===PK_MAN(st)&&PK_LOCK(st)>PK_MAN(st)){BSS.manual.openManualFromArt();return}
  else if((a==="a"||a==="down")&&r<pp.length){if(!L.length){if(!rep)BSS.engine.play("error")}else{const u=L.findIndex(x=>x.inUse);st.i=Math.max(0,u);st.zone=null;st.pr=null;BSS.engine.play("open")}}
  else if(a==="a"&&r===PK_LOCK(st)){if(g)BSS.art.toggleLock(st.sys,st.file);return}
  else if(a==="up"||a==="down"){if(!rep)BSS.engine.play("error")}
  BSS.ui.render();return}
if(!L.length){if(a==="up"&&!rep){st.zone="parts";st.pr=prOf(st);BSS.engine.play("tick",-1);BSS.ui.render()}return}
if(a==="left"){if(st.i%pg.cols>0){st.i--;BSS.engine.play("tick",-1)}else if(!rep)BSS.engine.play("error")}
else if(a==="right"){if(st.i<L.length-1&&st.i%pg.cols<pg.cols-1){st.i++;BSS.engine.play("tick",1)}else if(!rep)BSS.engine.play("error")}
else if(a==="up"){if(st.i>=pg.cols){st.i-=pg.cols;BSS.engine.play("tick",-1)}else if(!rep){st.zone="parts";st.pr=prOf(st);BSS.engine.play("tick",-1)}}
else if(a==="down"){if(st.i+pg.cols<L.length){st.i+=pg.cols;BSS.engine.play("tick",1)}else if(Math.floor(st.i/pg.cols)<Math.floor((L.length-1)/pg.cols)){st.i=L.length-1;BSS.engine.play("tick",1)}else if(!rep)BSS.engine.play("error")}
else if(a==="lt"||a==="rt"){st.i=Math.max(0,Math.min(L.length-1,st.i+(a==="rt"?2:-2)*pg.cols))}
else if(a==="home"||a==="end")st.i=a==="home"?0:L.length-1;
else if(a==="a"&&st.view==="sets"){const x=L[st.i];if(!x)return;if(x.act==="undoset")undoSetUI(st);else if(x.set)useSetUI(st,x);return}
else if(a==="a"){const x=L[st.i];if(x&&x.act==="clearf"){fltStep(st,"clear");return}if(x&&x.acct){BSS.art.acctFromArt(st,x.acct);return}if(x&&x.act){const p=st.part;if(x.act==="own"||x.act==="cut")BSS.art.ownPicture(st.sys,st.file,p,x.act==="cut");else if(x.act==="undo")BSS.art.undoPart(st.sys,st.file,p);else if(x.act==="index"){if(!ST.sIndexBusy)BSS.art.buildIndex(st)}else{c.list=null;ST.sSig="";BSS.art.loadCands(st.sys,st.file,p,true);BSS.ui.render()}return}
  if(x&&x.failed){if(c.list.every(z=>z.failed)){c.list=null;ST.sSig="";BSS.art.loadCands(st.sys,st.file,st.part,true);BSS.ui.toast("Trying again…");BSS.ui.render();return}BSS.ui.toast("That one couldn't be downloaded");BSS.engine.play("error");return}if(x)pickUse(st,x);return}
BSS.ui.render()}
BSS.artpick={ACCT_KEY_SVG,ACT_L,ACT_S,PK_LOCK,PK_MAN,SETS_ON,TAB_GAP,TAB_H,UP_LBL,cardHtml,cardPh,fltChips,fltPaint,fltPass,fltReal,fltStep,fltVals,hue,loadSets,nbPaint,onSetCand,partState,patchCard,pickBuild,pickCards,pickFill,pickInput,pickPart,pickPreview,pickSig,pickUpdate,pickUse,pkGeo,pkList,prOf,sSig2,setDirty,setFill,sgAsk,spPaint,spinePh,ssAsk,undoSetUI,useSetUI};
})();
