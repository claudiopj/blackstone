(function(){
"use strict";
const BSS=window.BSS,ST=BSS.S;
const {THEMES,XTHEMES,api,asking,conState,conStatus,emuShownName,eq,errMsg,esc,gp,idxOf,isChanged,optsOf,pathSub,shelf,shown,svcState,svg,tileList}=BSS.core;
function ensureDom(){if(ST.root)return;
ST.root=document.createElement("div");ST.root.id="bss";ST.root.setAttribute("aria-hidden","true");ST.root.setAttribute("role","dialog");ST.root.setAttribute("aria-label","Settings");
ST.root.innerHTML=`<div class="bss-stage"><div class="bss-mus"><i></i><b class="bss-mtv"><s></s><u></u></b></div><div class="bss-bg"></div><div class="bss-root"><aside class="bss-side"></aside>
  <main class="bss-page"><div class="bss-crumb"></div><div class="bss-titlewrap"><h1 class="bss-title"></h1><button class="bss-rename" type="button" title="Rename game" aria-label="Rename game">✎</button><input class="bss-titleedit" type="text" /></div><p class="bss-lead"></p><div class="bss-scroll"><div class="bss-list"></div></div><div class="bsa"></div><div class="bsx" data-scroll="1"></div><div class="bsa-job"><i class="sp"></i><span class="t"></span><span class="x">Stop</span><b class="bar"><i></i></b></div></main>
  <aside class="bss-info"><div class="bss-card"><h3></h3><p></p><div class="bss-istat"></div><div class="bss-more"></div><div class="bss-meta"></div></div></aside>
  <div class="bss-osk"></div><div class="bss-hints"><nav class="bss-pill"></nav></div></div><div class="bss-toast"></div></div>`;
(document.getElementById("app")||document.body).appendChild(ST.root);
const q=s=>ST.root.querySelector(s);
ST.E={stage:q(".bss-stage"),mus:q(".bss-mus"),root:q(".bss-root"),side:q(".bss-side"),crumb:q(".bss-crumb"),title:q(".bss-title"),titlewrap:q(".bss-titlewrap"),renameBtn:q(".bss-rename"),titleedit:q(".bss-titleedit"),lead:q(".bss-lead"),scroll:q(".bss-scroll"),list:q(".bss-list"),info:q(".bss-info"),ih:q(".bss-card h3"),ip:q(".bss-card p"),is:q(".bss-istat"),im:q(".bss-more"),it:q(".bss-meta"),osk:q(".bss-osk"),hints:q(".bss-pill"),toast:q(".bss-toast"),hl:null,bsa:q(".bsa"),job:q(".bsa-job"),cp:q(".bsx")};
ST.E.job.onclick=()=>BSS.art.cancelJob(ST.E.job._id);
if(ST.E.renameBtn)ST.E.renameBtn.onclick=()=>startStudioRename();
if(ST.E.titleedit){ST.E.titleedit.onkeydown=e=>{if(e.key==="Enter"){e.preventDefault();commitStudioRename()}else if(e.key==="Escape"){e.preventDefault();cancelStudioRename()}};ST.E.titleedit.onblur=()=>{if(ST.E.titleedit.classList.contains("on"))commitStudioRename()}}
if(api.onArtCand)try{api.onArtCand(BSS.art.onCand)}catch{}
if(api.onArtJob)try{api.onArtJob(BSS.art.onJob)}catch{}
if(api.onManualCand)try{api.onManualCand(BSS.manual.onManCand)}catch{}if(api.onManualJob)try{api.onManualJob(BSS.manual.onManJob)}catch{}
ST.stage=ST.E.stage;
addEventListener("resize",()=>{if(ST.isOpen)fit()});

addEventListener("focus",()=>{if(ST.isOpen&&ST.active)BSS.accounts.loadRaEmu()});
if(api.onApiStatus)try{api.onApiStatus(st=>{if(st&&typeof st==="object"){ST.status=Object.assign({},ST.status,st);if(ST.isOpen)BSS.engine.bump()}})}catch{}
ST.root.addEventListener("mousemove",e=>{if(Math.abs(e.movementX)+Math.abs(e.movementY)>2&&ST.device!=="mouse"){ST.device="mouse";BSS.ui.renderHints();BSS.ui.renderInfo();renderSearchBox()}},{passive:true});
ST.root.addEventListener("wheel",e=>{if(!ST.active)return;if(ST.studio&&ST.focus==="page"){if(ST.studio.v==="games"||ST.studio.v==="pick"||ST.studio.v==="mgames"||ST.studio.v==="mpick"){const t=e.target.closest&&e.target.closest(".bsa-vp,.bsa-cvp");if(t)BSS.manual.studioInput(e.deltaY>0?"down":"up")}return}if(ST.focus==="page"&&!ST.grab){const n=BSS.engine.rowsOf(BSS.engine.sec()).length;const r=Math.max(0,Math.min(n-1,ST.rowI+(e.deltaY>0?1:-1)));if(r!==ST.rowI){ST.rowI=r;BSS.ui.render()}}},{passive:true});
ST.root.addEventListener("contextmenu",e=>{e.preventDefault();if(ST.active&&ST.studio&&ST.focus==="page"){ST.device="mouse";BSS.ui.input("b")}});

{let dg=null,eatClick=0;
  ST.E.scroll.addEventListener("pointerdown",e=>{dg=null;eatClick=0;if(!ST.active||e.pointerType==="mouse"||!e.isPrimary||ST.studio||ST.grab||ST.edit||ST.focus==="osk"||ST.focus==="edit")return;
    const c=ST.rowEls[ST.rowI],h=c&&c.isConnected?c.getBoundingClientRect().height:0;
    dg={id:e.pointerId,x:e.clientX,y0:e.clientY,on:false,step:Math.max(28,Math.min(90,h||48))}},{passive:true});
  ST.E.scroll.addEventListener("pointermove",e=>{const g=dg;if(!g||e.pointerId!==g.id||!ST.active)return;
    if(!g.on){const dy=e.clientY-g.y0,dx=e.clientX-g.x;if(Math.abs(dx)>16&&Math.abs(dx)>Math.abs(dy)){dg=null;return} if(Math.abs(dy)<12||Math.abs(dy)<Math.abs(dx))return;
      g.on=true;g.y0=e.clientY;try{ST.E.scroll.setPointerCapture(e.pointerId)}catch{}if(ST.focus!=="page"&&!ST.results){ST.focus="page"}return}
    const k=Math.trunc((g.y0-e.clientY)/g.step);if(!k)return;g.y0-=k*g.step;
    const n=BSS.engine.rowsOf(BSS.engine.sec()).length,r=Math.max(0,Math.min(n-1,ST.rowI+k));if(r!==ST.rowI){ST.rowI=r;ST.focus="page";BSS.engine.play("tick",k>0?1:-1);BSS.ui.render()}},{passive:true});
  const end=e=>{const g=dg;if(!g||e.pointerId!==g.id)return;if(g.on)eatClick=performance.now();dg=null};
  ST.E.scroll.addEventListener("pointerup",end,{passive:true});ST.E.scroll.addEventListener("pointercancel",end,{passive:true});
  ST.E.scroll.addEventListener("click",e=>{if(eatClick&&performance.now()-eatClick<600){eatClick=0;e.stopPropagation();e.preventDefault()}},true)}
}
const TINT={spectrum:"#6a5cff",classic:"#7b4dff",keys:"#4f7dff",arcade:"#e04fd0",aurora:"#22c49a",midnight:"#4c5a8c",
artwork:"#6a5cff",blur:"#7b6cff",cube:"#5a4fd0",blueshift:"#2f6bff",swirl:"#e8662a",oled:"#4c5a8c",forest:"#2f9a62",crt:"#3d8fd6",vhs:"#c23d8a",synth:"#ff4fa8",
starfield:"#6f8cff",rain:"#5f9cff",sakura:"#ff8fb1",snow:"#8fb8ff",eventhorizon:"#ff9a4a",glasslake:"#3fe0b0",
neoncity:"#ff4fc3",deepsea:"#5fdcff",storm:"#8fa6d8",fireflies:"#d8f060",desertnight:"#f0c27a"};
function applyTint(){if(!ST.root)return;const id=gp("ui.theme")||"spectrum",c=(window.BS_CUSTOM_THEMES||[]).find(x=>x.id===id);ST.root.style.setProperty("--tint",TINT[id]||(c&&/^#[0-9a-f]{6}$/i.test(c.accent||"")?c.accent:"")||TINT.spectrum)}
function fit(){if(!ST.stage)return;const u=[1,1.15,1.3].includes(+gp("ui.uiScale"))?+gp("ui.uiScale"):1,safe=Math.max(.9,Math.min(1,(+gp("ui.safeArea")||100)/100));

const hh=!!(window.bsPlatform&&bsPlatform.os==="android"),s=Math.min(Math.min(innerWidth/1920,innerHeight/1080)*u*(hh?1.45:1),hh?innerWidth/1100:Infinity),W=innerWidth/s,Hh=innerHeight/s;
ST.stage.style.width=W+"px";ST.stage.style.height=Hh+"px";ST.stage.style.transform=`scale(${s})`;
ST.E.root.classList.toggle("narrow",W<1760);ST.E.root.style.transform=safe<1?`scale(${safe})`:"";ST.E.root.style.transformOrigin="50% 50%";ST.listSig="";ST.sGeo=null;ST.sSig="";ST.E.side._sk=""}
ST.sideNavs=[];
ST.sideSig="";;
function renderSearchBox(){const sb=ST.E.side.querySelector(".bss-search");if(!sb)return;const cn="bss-search"+(ST.focus==="search"?" cur":"")+(ST.results&&ST.focus!=="side"?" typing":"");if(sb.className!==cn)sb.className=cn;
const h=(ST.query?`<span class="q">${esc(ST.query)}</span>`:`<span class="ph">Search settings</span>`)+'<span class="caret"></span>'+(ST.device==="pad"?`<span class="kb">${BSS.ui.viewWord()}</span>`:'<span class="kb">type</span>');if(sb._h!==h){sb._h=h;sb.innerHTML=svg("search")+h}}
function renderSide(){
if(ST.sideSig!==ST.SECTIONS.map(s=>s.id).join()){ST.sideSig=ST.SECTIONS.map(s=>s.id).join();ST.E.side.innerHTML='<div class="bss-brand">SETTINGS</div>';
  const sb=document.createElement("div");sb.className="bss-search";sb.onclick=()=>{if(ST.edit)BSS.engine.commitEdit();BSS.engine.openSearch(ST.device==="pad"||!!(window.bsPlatform&&bsPlatform.os==="android"))};ST.E.side.append(sb);
  let g="";ST.sideNavs=ST.SECTIONS.map((s,i)=>{if(s.g!==g){g=s.g;ST.E.side.insertAdjacentHTML("beforeend",`<div class="bss-grp">${esc(g)}</div>`)}
    const n=document.createElement("div");n.className="bss-nav";n.innerHTML=svg(s.ic)+`<span>${esc(s.name)}</span><span class="badge"></span>`;
    n.onclick=()=>{if(ST.edit)BSS.engine.commitEdit();if(ST.results){ST.results=null;ST.query="";BSS.engine.closeOsk();ST.preSearch=null}BSS.engine.goSec(i);ST.focus="page";ST.rowI=0;
      if(ST.SECTIONS[i]&&ST.SECTIONS[i].id==="art"&&api.artStudio)BSS.engine.openSub({kind:"more",id:"art-studio"});
      BSS.ui.render()};ST.E.side.append(n);return n});
  ST.E.side.insertAdjacentHTML("beforeend",`<div class="bss-ver">Blackstone ${esc(ST.info.version||"")}</div>`)}
renderSearchBox();BSS.manual.renderSubnav();
ST.SECTIONS.forEach((s,i)=>{const n=ST.sideNavs[i];if(!n)return;n.classList.toggle("on",!ST.results&&i===ST.secI);n.classList.toggle("cur",ST.focus==="side"&&!ST.results&&i===ST.secI);
  const b=n.lastChild,badge=s.badge?s.badge():"",dot=s.dot?s.dot():null;
  if(badge){b.className="badge";b.textContent=badge}else if(dot){b.className="dot"+(dot==="warn"?" warn":"");b.textContent=""}else{b.className="badge";b.textContent=""}})

const sk=ST.secI+"|"+!!ST.studio+"|"+(ST.results?1:0);if(ST.E.side._sk===sk)return;ST.E.side._sk=sk;
const on=ST.sideNavs[ST.secI];if(on&&ST.E.side.scrollHeight>ST.E.side.clientHeight+2){const t=on.offsetTop,h=on.offsetHeight,st=ST.E.side.scrollTop,H=ST.E.side.clientHeight;if(t-60<st)ST.E.side.scrollTop=t-60<(ST.sideNavs[0]?ST.sideNavs[0].offsetTop:0)+10?0:t-60; else if(t+h+60>st+H)ST.E.side.scrollTop=t+h+60-H}}
const truncMid=(s,n)=>{s=String(s||"");if(s.length<=n)return s;const k=Math.ceil((n-1)*.42);return s.slice(0,k)+"…"+s.slice(s.length-(n-1-k))};
const truncEnd=(s,n)=>{s=String(s||"");return s.length<=n?s:s.slice(0,n-1)+"…"};
function startStudioRename(){const st=ST.studio;if(!st||st.v!=="pick"||!st.file||!ST.E.titleedit)return;const g=st.file?BSS.art.gameOf(st.sys,st.file):null;ST.E.titleedit.value=g?g.title:st.title||"";ST.E.titleedit.classList.add("on");if(ST.E.title)ST.E.title.style.display="none";ST.E.titleedit.focus();try{ST.E.titleedit.setSelectionRange(ST.E.titleedit.value.length,ST.E.titleedit.value.length)}catch{}}
function cancelStudioRename(){if(!ST.E.titleedit)return;ST.E.titleedit.classList.remove("on");ST.E.titleedit.value="";if(ST.E.title)ST.E.title.style.display="";if(ST.E.renameBtn)ST.E.renameBtn.focus()}
async function commitStudioRename(){const st=ST.studio;if(!st||!ST.E.titleedit||!ST.E.titleedit.classList.contains("on"))return;const v=String(ST.E.titleedit.value||"").replace(/\s+/g," ").trim();ST.E.titleedit.classList.remove("on");if(ST.E.title)ST.E.title.style.display="";if(!v)return;const g=st.file?BSS.art.gameOf(st.sys,st.file):null;const cur=g?g.title:st.title||"";if(v===cur)return;let ref;if(BSS.art.isPcOpen(st))ref={id:st.pcId||st.file};else ref={systemId:st.sys,file:st.file};try{const r=await api.renameGame({...ref,title:v});const nt=(r&&r.title)||v;st.title=nt;if(g)g.title=nt;else if(ST.sGames[st.sys]&&ST.sGames[st.sys].list){const gg=BSS.art.gameOf(st.sys,st.file);if(gg)gg.title=nt}if(api.refreshGameArt)api.refreshGameArt(ref).catch(()=>{});if(typeof shelf==="function")shelf("refresh",true);BSS.engine.play("toast");BSS.ui.toast(`Renamed to ${nt}`);ST.sSig="";BSS.manual.renderStudio()}catch(e){BSS.ui.toast(errMsg(e));BSS.engine.play("error");BSS.manual.renderStudio()}}
const CHEV='<span class="chev">›</span>';
const stHtml=(cls,text)=>`<span class="bss-st ${cls}"><i></i>${esc(text)}</span>`;
function svcChip(s){const st=svcState(s);if(ST.svcBusy[s])return stHtml("busy","Checking…");if(st.state==="none")return stHtml("none",s==="ra"?"Not set up":"Not set");if(st.state==="unknown")return stHtml("none","Not checked yet");
if(st.state==="ok")return stHtml("ok",s==="ra"?`Connected · ${st.user||gp("ra.user")}${st.points!=null?` · ${st.points} pts`:""}`:"Working");

if(s==="screenscraper"&&/no developer login/i.test(st.msg||""))return stHtml("bad","Not available yet");
if(s!=="ra"&&/not accepted|refused|login/i.test(st.msg||""))return stHtml("bad",s==="screenscraper"?(/developer/i.test(st.msg)?"Developer login needed":"Login not accepted"):"Key not accepted");return stHtml("bad",truncEnd(st.msg||"Didn't work",40))}
function tilesHtml(i){return THEMES.map(([id,nm,sw],j)=>`<div class="bss-tile ${j===i?"on":""}" data-j="${j}"><div class="sw2" style="background:${esc(sw)}"></div><span>${esc(nm)}</span></div>`).join("")}
function valHtml(R,compact){const v=R.get?R.get():undefined;
switch(R.t){
  case "choice":case "theme":{const o=optsOf(R);if(!o.length)return "";const i=idxOf(R,o);
    if(R.t==="theme"&&!compact)return `<div class="bss-tiles">${tilesHtml(i)}</div>`;
    if(compact)return `<span class="vt">${esc(o[i][1])}</span>${CHEV}`;
    return `<span class="arr l ${i<=0?"off":""}">‹</span><span class="txt"><b>${esc(o[i][1])}</b></span><span class="arr r ${i>=o.length-1?"off":""}">›</span>`}
  case "toggle":return `<span class="tv">${v?"On":"Off"}</span><span class="bss-sw ${v?"on":""}"><i></i></span>`;
  case "slider":{const p=Math.max(0,Math.min(1,(v-R.min)/(R.max-R.min)));return `<span class="bss-bar"><i style="transform:scaleX(${p})"></i><b style="left:${p*100}%"></b></span><span class="num">${esc(R.fmt?R.fmt(+v):v)}</span>`}
  case "action":{if(R.status)return svcChip(R.status)+CHEV;if(R.emu)return BSS.accounts.emuChip(R.emu)+CHEV;if(R.dim)return "";const b=typeof R.btn==="function"?R.btn():R.btn;return `<span class="vt${R.warnBtn&&R.warnBtn()?" warn":""}">${esc(b)}</span>${CHEV}`}
  case "path":return (v?`<span class="vt path">${esc(R.short?R.short(v):truncMid(v,44))}</span>`:`<span class="vt ph">${esc(R.ph||"Not set")}</span>`)+CHEV;
  case "folder":return `<span class="vt path">${esc(R.short?R.short(v):truncMid(v,40))}</span><span class="vt${asking(R.ask)?" warn":""}">${asking(R.ask)?"Press again to remove":""}</span>${CHEV}`;
  case "text":{const t=v?(R.secret?"•".repeat(Math.min(14,String(v).length)):truncMid(v,40)):"";return (t?`<span class="vt path">${esc(t)}</span>`:`<span class="vt ph">${esc(R.ph||"Not set")}</span>`)+CHEV}
  case "order":return `<span class="num">${R.n}</span><span class="vt${ST.grab===R.id?" warn":""}">${ST.grab===R.id?"Moving · ▲▼":""}</span>${CHEV}`;
}return ""}
function subOf(r,R){if(r.t==="result")return null;if(R&&R.sub)return R.sub();if(R&&R.t==="path"&&R.want)return pathSub(R.get(),R.want);if(r.t==="theme"){const o=optsOf(r),nm=o[idxOf(r,o)][1],here=ST.focus==="page"&&BSS.engine.curRow()===R&&ST.device!=="mouse";return {text:here?(ST.tgrid?`${nm} · ${ST.device==="pad"?"A or B":"Enter or Esc"} when you're done`:`${nm} · ${ST.device==="pad"?"A":"Enter"} to choose a theme`):nm}}return null}
function updateRow(el,r){const R=r.t==="result"?r.row:r;if(!R&&r.t!=="result")return;
el.classList.toggle("changed",!!(R&&isChanged(R)));el.classList.toggle("dis",!!(r.dim||(R&&R.dim)));
if(r.t!=="result"){const sb=subOf(r,R),sh=sb&&sb.text?esc(sb.text):"",sc="sub"+(sb&&sb.cls?" "+sb.cls:"");const se=el._sub;if(se._h!==sh||se.className!==sc){se._h=sh;se.className=sc;se.innerHTML=sh}}
if(el.classList.contains("editing"))return;
const ve=el._val;if(!R){if(!ve._h){ve._h=1;ve.innerHTML=`<span class="vt">Open</span>${CHEV}`}return}
const compact=r.t==="result",v=R.get?R.get():undefined;
if(!compact&&R.t==="toggle"&&ve._t==="toggle"){ve.querySelector(".bss-sw").classList.toggle("on",!!v);ve.querySelector(".tv").textContent=v?"On":"Off";return}
if(!compact&&R.t==="slider"&&ve._t==="slider"){const p=Math.max(0,Math.min(1,(v-R.min)/(R.max-R.min)));ve.querySelector(".bss-bar i").style.transform=`scaleX(${p})`;ve.querySelector(".bss-bar b").style.left=p*100+"%";ve.querySelector(".num").textContent=R.fmt?R.fmt(+v):v;return}
if(!compact&&R.t==="choice"&&ve._t==="choice"){const o=optsOf(R),i=idxOf(R,o),lab=o[i]?o[i][1]:"",b=ve.querySelector(".txt b");if(b&&b.textContent!==lab){const nb=document.createElement("b");nb.textContent=lab;if(ST.lastChange&&ST.lastChange.r===R)nb.className=ST.lastChange.d<0?"sl":"sr";b.replaceWith(nb)}
  ve.querySelector(".arr.l").classList.toggle("off",i<=0);ve.querySelector(".arr.r").classList.toggle("off",i>=o.length-1);return}

if(!compact&&R.t==="theme"&&ve._t==="theme"){const i=idxOf(R,optsOf(R));if(ve._n!==THEMES.length){ve._n=THEMES.length;ve.innerHTML=tilesHtml(i);return}
  [...ve.querySelectorAll(".bss-tile")].forEach((t,j)=>t.classList.toggle("on",j===i));return}
const h=valHtml(R,compact);if(ve._h!==h){ve._h=h;ve.innerHTML=h;ve._t=compact?"":R.t}}
ST.listSig="";
ST.listPage="";
ST.rowEls=[];
ST.gridEl=null;
ST.lastChange=null;;
const sameRow=(a,b)=>a===b||!!(a&&b&&a.path&&a.t===b.t&&a.path===b.path);
function renderPage(){
const s=BSS.engine.sec(),pageKey=(ST.results?"r":ST.secI)+"|"+(ST.sub?ST.sub.kind+(ST.sub.id||""):""),shownRows=s.rows.filter(shown);
const sig=pageKey+"|"+(ST.results?ST.query:"")+"|"+shownRows.map(r=>r.t+":"+(r.label||(typeof r.text==="string"?r.text:"")||"")).join("\u0001")+"|"+(ST.edit?ST.focus+":"+ST.edit.row.label:"");
ST.E.crumb.textContent=ST.results?"Search":ST.sub?BSS.engine.crumbOf(ST.sub):s.g;if(ST.E.title.textContent!==s.name)ST.E.title.textContent=s.name;ST.E.lead.textContent=s.lead||"";
let jump=false;
if(sig!==ST.listSig){const newPage=pageKey!==ST.listPage;ST.listSig=sig;ST.listPage=pageKey;ST.rowEls=[];ST.gridEl=null;jump=newPage;const list=ST.E.list;list.innerHTML="";
  ST.E.hl=document.createElement("div");ST.E.hl.className="bss-hl jump";list.append(ST.E.hl);let k=0;
  if(ST.results&&!ST.results.length&&ST.query)list.insertAdjacentHTML("beforeend",'<div class="bss-empty">Nothing matches that. Try another word.</div>');
  shownRows.forEach(r=>{
    if(r.t==="head"&&r.pair){const d=document.createElement("div");d.className="bss-pairbox";d._pair=1;d._fn=typeof r.pair==="function"?r.pair:null;list.append(d);return}
    if(r.t==="head"){if(r.text){const d=document.createElement("div");d.className="bss-head";d.innerHTML=`<span>${esc(r.text)}</span>${r.em?`<em>${esc(r.em()||"")}</em>`:""}`;d._r=r;list.append(d)}return}
    const idx=k++;
    if(r.t==="consoles"){const wrap=document.createElement("div");wrap.className="bss-consoles";
      tileList().forEach((c,j)=>{const d=document.createElement("div");d.className="bss-ctile "+(conState(c)||"none");d.innerHTML=`<b>${esc(c.name)}</b><span>${esc(emuShownName(c))}</span><em>${esc(conStatus(c))}</em>`;
        d.onmouseenter=()=>{if(ST.device==="mouse"&&ST.focus!=="osk"&&!ST.edit&&!(ST.focus==="page"&&ST.rowI===idx&&ST.ci===j)){ST.focus="page";ST.rowI=idx;ST.ci=j;BSS.ui.render()}};
        d.onclick=()=>{if(ST.edit)BSS.engine.commitEdit();ST.ci=j;ST.rowI=idx;ST.focus="page";BSS.engine.openConsole(c.id)};wrap.append(d)});
      list.append(wrap);ST.rowEls[idx]=wrap;ST.gridEl=wrap;return}
    const R=r.t==="result"?r.row:r,d=document.createElement("div"),editing=ST.edit&&sameRow(ST.edit.row,r)&&idx===ST.rowI;
    d.className="bss-row"+(r.t==="theme"?" theme":"")+(editing?" editing":"")+(r.dim?" dis":"");
    d.innerHTML=`<div class="lbl"><span class="nm">${r.t==="result"?BSS.engine.hi(r.label):esc(r.label)}</span>${r.t==="result"?`<span class="where">${esc(r.where)}</span>`:'<span class="sub"></span>'}</div><span class="chg"></span><div class="bss-val"></div>`;
    d._r=r;d._sub=d.querySelector(".sub")||{className:"",_h:""};d._val=d.querySelector(".bss-val");

    if(document.documentElement.classList.contains("platform-android")&&R&&typeof R.info==="string"&&R.info){const ds=document.createElement("div");ds.className="desc";ds.textContent=R.info;d.querySelector(".lbl").appendChild(ds)}
    if(r.t==="theme")d._val.outerHTML=valHtml(r,false),d._val=d.querySelector(".bss-tiles"),d._val._t="theme",d._val._n=THEMES.length;
    if(editing){const shownV=r.secret?"•".repeat(ST.edit.value.length):ST.edit.value;
      d._val.innerHTML=ST.focus==="edit"?`<input class="bss-edit" type="${r.secret?"password":"text"}" spellcheck="false" value="${esc(ST.edit.value)}">`:`<div class="bss-editv"><span>${esc(shownV)}</span><i class="c"></i></div>`}
    d.onmouseenter=()=>{if(ST.device==="mouse"&&ST.focus!=="osk"&&!ST.edit&&!ST.grab&&!(ST.focus==="page"&&ST.rowI===idx)){ST.focus="page";ST.rowI=idx;BSS.ui.render()}};
    d.onclick=e=>{if(ST.edit){if(sameRow(ST.edit.row,r))return;BSS.engine.commitEdit()}ST.focus="page";if(ST.grab&&ST.rowI!==idx)ST.grab=null;ST.rowI=idx;
      if(r.t==="result"){BSS.engine.goResult(r);return}
      if(r.t==="choice"||r.t==="slider"||r.t==="theme"){const v=d._val;if(v){const rc=v.getBoundingClientRect();if(r.t==="theme"){const tiles=[...v.children],j=tiles.findIndex(t=>{const q=t.getBoundingClientRect();return e.clientX>=q.left&&e.clientX<=q.right&&(!XTHEMES||e.clientY>=q.top-6&&e.clientY<=q.bottom+6)}); if(j>=0){if(!eq(r.get(),THEMES[j][0])){ST.lastChange={r,d:1};r.set(THEMES[j][0]);BSS.engine.play("tick",1);BSS.engine.changed(r)}else BSS.ui.render();return}}
        else{BSS.engine.change(e.clientX<rc.left+rc.width/2?-1:1);BSS.ui.render();return}}}
      BSS.engine.act()};
    list.append(d);ST.rowEls[idx]=d});
  BSS.updates.checkPathsSoon();
  if(newPage){ST.E.scroll.classList.remove("enter");void ST.E.scroll.offsetWidth;ST.E.scroll.classList.add("enter")}
  if(ST.edit&&ST.focus==="edit"){const inp=list.querySelector(".bss-edit");if(inp){inp.oninput=()=>{if(ST.edit)ST.edit.value=inp.value};setTimeout(()=>{if(document.activeElement!==inp){inp.focus();try{inp.setSelectionRange(inp.value.length,inp.value.length)}catch{}}},0)}}}

ST.rowEls.forEach(el=>{if(el&&el!==ST.gridEl&&el._r)updateRow(el,el._r)});
ST.E.list.querySelectorAll(".bss-pairbox").forEach(el=>{const h=el._fn?el._fn():BSS.accounts.pairHtml();if(el._h!==h){el._h=h;el.innerHTML=h}});
ST.E.list.querySelectorAll(".bss-head").forEach(h=>{const r=h._r;if(r&&r.em){const em=h.querySelector("em"),t=r.em()||"";if(em&&em.textContent!==t)em.textContent=t}});
if(ST.gridEl)tileList().forEach((c,j)=>{const t=ST.gridEl.children[j];if(!t)return;const cls="bss-ctile "+(conState(c)||"none"),st=conStatus(c);if(!t.classList.contains("cur")&&t.className!==cls)t.className=cls;const em=t.querySelector("em");if(em.textContent!==st)em.textContent=st});

const on=ST.focus==="page"||ST.focus==="edit"||(ST.focus==="osk"&&!!ST.edit);
ST.rowEls.forEach((el,i)=>{if(!el||el===ST.gridEl)return;el.classList.toggle("cur",on&&i===ST.rowI);el.classList.toggle("pre",on&&i===ST.rowI-1)});
if(ST.gridEl){const gi=ST.rowEls.indexOf(ST.gridEl);[...ST.gridEl.children].forEach((t,j)=>t.classList.toggle("cur",on&&gi===ST.rowI&&j===ST.ci))}
const cur=ST.rowEls[ST.rowI],box=ST.E.scroll;let y=+(ST.E.list.dataset.y||0);
let target=cur;if(cur&&cur===ST.gridEl)target=ST.gridEl.children[ST.ci]||cur;
if(cur&&on){const top=target===cur?cur.offsetTop:cur.offsetTop+target.offsetTop,h=target.offsetHeight,Hh=box.clientHeight;if(top<y+20)y=Math.max(0,top-80);else if(top+h>y+Hh-20)y=top+h-Hh+80;y=Math.max(0,Math.min(y,ST.E.list.scrollHeight-Hh))}
else if(!on)y=Math.min(y,Math.max(0,ST.E.list.scrollHeight-box.clientHeight));
if(ST.focus==="side"||ST.focus==="search")y=0;
if(+(ST.E.list.dataset.y||0)!==y){ST.E.list.dataset.y=y;ST.E.list.style.transform=`translateY(${-y}px)`}
const hl=ST.E.hl;if(hl){if(cur&&on){const x=target===cur?cur.offsetLeft:target.offsetLeft,t=target===cur?cur.offsetTop:cur.offsetTop+target.offsetTop;
    hl.style.transform=`translate(${x}px,${t}px)`;hl.style.width=target.offsetWidth+"px";hl.style.height=target.offsetHeight+"px";hl.classList.add("on");hl.classList.toggle("grab",!!ST.grab)}
  else hl.classList.remove("on");
  if(jump||hl.classList.contains("jump")){requestAnimationFrame(()=>requestAnimationFrame(()=>hl.classList.remove("jump")))}}
}
BSS.render={CHEV,TINT,applyTint,cancelStudioRename,commitStudioRename,ensureDom,fit,renderPage,renderSearchBox,renderSide,sameRow,stHtml,startStudioRename,subOf,svcChip,tilesHtml,truncEnd,truncMid,updateRow,valHtml};
})();
