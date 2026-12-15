(function(){
"use strict";
const BSS=window.BSS,ST=BSS.S;
const {MUS_DEF,api,bindb,bindv,conState,conStatus,consoleList,eq,esc,gp,held,idxOf,optsOf,padStyle,shelf,sp,svcState,swapAB,tileList}=BSS.core;
function defLabel(R){if(R.t==="toggle")return R.d?"On":"Off";if(R.t==="slider")return R.fmt?R.fmt(+R.d):String(R.d);const o=R.opts?optsOf(R):[];const x=o.find(z=>eq(z[0],R.d));return x?x[1]:String(R.d||"empty")}
function renderInfo(){const r=BSS.engine.curRow(),s=BSS.engine.sec();ST.E.info.classList.toggle("open",ST.infoOpen&&!!r);let st="",meta=[];
if((ST.focus==="search"||ST.focus==="osk")&&!ST.edit){ST.E.ih.textContent="Search";ST.E.ip.textContent=ST.device==="pad"?"Use the keyboard below. Results update as you type; press "+startWord()+" (or Done) to go to them.":"Just type — results update as you go. Down or Enter moves into the results, Esc clears.";ST.E.im.textContent="";ST.E.is.innerHTML="";ST.E.it.innerHTML="";return}
if(!r){ST.E.ih.textContent=s.name;ST.E.ip.textContent=s.lead||"";ST.E.im.textContent="";ST.E.is.innerHTML="";ST.E.it.innerHTML=`<div class="pv">${ST.device==="pad"?"Right or "+btnName("a"):"→ or Enter"} opens this page</div>`;return}
const R=r.t==="result"?r.row:r,c=r.t==="consoles"?tileList()[ST.ci]:null;
ST.E.ih.textContent=c?c.name:r.label;
ST.E.ip.textContent=c?`Uses ${c.emulatorName||"its emulator"}. ${conStatus(c)}.`:(r.info||"");
if(c)st=BSS.render.stHtml(conState(c)==="ok"?"ok":conState(c)==="warn"?"warn":"none",conStatus(c));
ST.E.im.textContent=R&&(typeof R.more==="function"?R.more():R.more)||"";
if(R&&R.status){const x=svcState(R.status);st=BSS.render.svcChip(R.status);if(x.at&&(x.state==="ok"||x.state==="fail"))meta.push(["",`Checked ${when(x.at)}`])}
if(R&&R.emu){st=BSS.accounts.emuChip(R.emu);const e=BSS.accounts.emuOf(R.emu);if(e&&e.state!=="unsupported"&&e.state!=="no-emulator")meta.push(["pv",ST.emuAsk===R.emu?`${btnLabel("a")} again opens ${e.emulator||"the emulator"}`:`${btnLabel("a")} shows how · then opens ${e.emulator||"the emulator"}`])}
if(R&&R.preview)meta.push(["pv","Previews live behind this page"]);
if(r.t==="result")meta.push(["",r.where]);
if(R&&R.rescan)meta.push(["","Shelves update when you close Settings"]);
if(R&&R.d!==undefined&&R.get&&!eq(R.get(),R.d))meta.push(["chg",`Changed · ${btnLabel("y")} resets to ${defLabel(R)}`]);
ST.E.is.innerHTML=st;ST.E.it.innerHTML=meta.map(([c2,t])=>`<div class="${c2}">${esc(t)}</div>`).join("")}
function when(at){const d=new Date(at);if(isNaN(d))return "";const same=new Date().toDateString()===d.toDateString();return same?d.toLocaleTimeString([],{hour:"numeric",minute:"2-digit"}):d.toLocaleDateString([],{month:"short",day:"numeric"})}
const XB_L=["A","B","X","Y"],XB_COL=["#5fbf4a","#e5484d","#3b82f6","#e8b81a"];
const xbFace=i=>`<svg viewBox="0 0 16 16"><circle cx="8" cy="8" r="7.4" fill="${XB_COL[i]}"/><text x="8" y="11.5" text-anchor="middle" font-size="9.5" font-weight="700" font-family="Mona Sans,Segoe UI,sans-serif" fill="#0b0b0f">${XB_L[i]}</text></svg>`;
const PS_IN=['<path d="M5.3 5.3l5.4 5.4M10.7 5.3l-5.4 5.4" stroke="var(--cross,#86a8ff)" stroke-width="1.6" stroke-linecap="round"/>','<circle cx="8" cy="8" r="3.3" fill="none" stroke="var(--circ,#ff7a7a)" stroke-width="1.5"/>','<rect x="5" y="5" width="6" height="6" rx=".7" fill="none" stroke="var(--sq,#ee8fd6)" stroke-width="1.5"/>','<path d="M8 4.6 11.4 10.6H4.6z" fill="none" stroke="var(--tri,#3fd0b6)" stroke-width="1.5" stroke-linejoin="round"/>'];
const psFace=i=>`<svg viewBox="0 0 16 16"><circle cx="8" cy="8" r="7.4" fill="#1d2130" stroke="rgba(255,255,255,.28)" stroke-width=".6"/>${PS_IN[i]}</svg>`;
const ICO="rgba(255,255,255,.95)",ICD="rgba(255,255,255,.38)";
const icoDpad=lit=>{const arm=(d,x,y,w,h)=>`<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="1.3" fill="${lit.includes(d)?ICO:ICD}"/>`;return `<svg viewBox="0 0 18 18">${arm("u",6.3,.6,5.4,6.4)}${arm("d",6.3,11,5.4,6.4)}${arm("l",.6,6.3,6.4,5.4)}${arm("r",11,6.3,6.4,5.4)}<rect x="6.3" y="6.3" width="5.4" height="5.4" fill="${ICD}"/></svg>`};
const icoBumper=t=>`<svg viewBox="0 0 28 16" style="width:44px;height:26px"><path d="M3 13.5 L3 7 Q3 3 8 2.6 L20 2.6 Q25 3 25 7 L25 13.5 Z" fill="none" stroke="${ICO}" stroke-width="1.3" stroke-linejoin="round"/><text x="14" y="11.4" text-anchor="middle" font-size="7.2" font-weight="700" font-family="Mona Sans,Segoe UI,sans-serif" fill="${ICO}">${t}</text></svg>`;
const icoTrigger=t=>`<svg viewBox="0 0 22 18" style="width:34px;height:28px"><path d="M3.5 16.5 L3.5 6 Q3.5 1.4 11 1.4 Q18.5 1.4 18.5 6 L18.5 16.5 Z" fill="none" stroke="${ICO}" stroke-width="1.3" stroke-linejoin="round"/><text x="11" y="12.4" text-anchor="middle" font-size="6.8" font-weight="700" font-family="Mona Sans,Segoe UI,sans-serif" fill="${ICO}">${t}</text></svg>`;
const icoMenu=`<svg viewBox="0 0 18 18"><circle cx="9" cy="9" r="8" fill="#2a2e3a" stroke="${ICD}" stroke-width=".8"/><path d="M5.4 6.4h7.2M5.4 9h7.2M5.4 11.6h7.2" stroke="${ICO}" stroke-width="1.3" stroke-linecap="round"/></svg>`;
const icoView=`<svg viewBox="0 0 18 18"><circle cx="9" cy="9" r="8" fill="#2a2e3a" stroke="${ICD}" stroke-width=".8"/><rect x="5" y="5.4" width="5.6" height="4.6" rx=".8" fill="none" stroke="${ICO}" stroke-width="1.1"/><rect x="7.4" y="7.8" width="5.6" height="4.6" rx=".8" fill="#2a2e3a" stroke="${ICO}" stroke-width="1.1"/></svg>`;
function physIdx(a){let i={a:0,b:1,x:2,y:3}[a];if(swapAB()&&i<2)i=1-i;return i}
function btnName(a){const i=physIdx(a),st=padStyle();return st==="ps"?["Cross","Circle","Square","Triangle"][i]:st==="nintendo"?["B","A","Y","X"][i]:XB_L[i]}
const ntFace=i=>`<svg viewBox="0 0 16 16"><circle cx="8" cy="8" r="7" fill="#e9ebf1"/><text x="8" y="11.6" text-anchor="middle" font-size="9.5" font-weight="700" font-family="Mona Sans,Segoe UI,sans-serif" fill="#15161c">${["B","A","Y","X"][i]}</text></svg>`;
const KEYN={a:"Enter",b:"Esc",x:"F1",y:"Del"};
const btnLabel=a=>ST.device==="pad"?btnName(a):KEYN[a];
const kc=t=>`<span class="bss-kc">${esc(t)}</span>`;
function G(a,key){if(ST.device!=="pad")return kc(key||KEYN[a]||a);const ps=padStyle()==="ps";
const nt=padStyle()==="nintendo";
if(a in KEYN){const i=physIdx(a);return `<span class="bss-g">${ps?psFace(i):nt?ntFace(i):xbFace(i)}</span>`}
if(a==="lb"||a==="rb")return `<span class="bss-g wide">${icoBumper(ps?(a==="lb"?"L1":"R1"):nt?(a==="lb"?"L":"R"):a.toUpperCase())}</span>`;
if(a==="lt"||a==="rt")return `<span class="bss-g wide">${icoTrigger(ps?(a==="lt"?"L2":"R2"):nt?(a==="lt"?"ZL":"ZR"):a.toUpperCase())}</span>`;
if(a==="lr"||a==="ud")return `<span class="bss-g">${icoDpad(a==="lr"?"lr":"ud")}</span>`;
if(a==="view")return ps?kc("Create"):nt?kc("−"):`<span class="bss-g">${icoView}</span>`;
if(a==="start")return ps?kc("Options"):nt?kc("+"):`<span class="bss-g">${icoMenu}</span>`;
return kc(a)}
const startWord=()=>({ps:"Options",nintendo:"+"})[padStyle()]||"Menu",viewWord=()=>({ps:"CREATE",nintendo:"−"})[padStyle()]||"VIEW";
function renderHints(){const r=BSS.engine.curRow(),L=[],R2=[];const H=(ks,label,a,cls)=>`<div class="h${cls?" "+cls:""}"${a?` data-a="${a}"`:""}><span class="ks">${ks}</span>${esc(label)}</div>`;
const cpH=ST.focus==="page"&&BSS.engine.cpNow();
if(ST.studio&&ST.focus==="page")L.push(BSS.manual.studioHints());
else if(cpH){let hs=[];try{hs=cpH.hints?cpH.hints(BSS.engine.CP_CTX)||[]:[]}catch{}hs.forEach(([b,key,label,a])=>L.push(H(b==="lr"||b==="ud"?(ST.device==="pad"?G(b):kc(key)):G(b,key),label,a)));L.push(H(G("b","Esc"),ST.sub?BSS.engine.subUpName(ST.sub):"Back","b"));R2.push(H(ST.device==="pad"?G("view"):kc("Type"),"Search","search"),H(ST.device==="pad"?G("lb")+G("rb"):kc("Tab"),"Section",null,"wide-only"))}
else if(ST.focus==="edit"){L.push(H(kc("Enter"),"Save"),H(kc("Esc"),"Cancel"))}
else if(ST.focus==="osk"){L.push(H(G("a","Enter"),"Type","a"),H(G("x","Backspace"),"Delete","x"),H(G("y","Space"),"Space","y"),H(ST.device==="pad"?G("start"):kc("Tab"),ST.edit?"Save":"Done","start"),H(G("b","Esc"),ST.edit?"Cancel":"Close keyboard","b"))}
else if(ST.focus==="search"){if(ST.device==="pad"){L.push(H(G("a"),"Keyboard","a"),H(G("b"),ST.results?"Clear search":"Back","b"));if(ST.results&&ST.results.length)L.push(H(G("ud"),"Results"))}
  else{L.push(window.bsPlatform&&bsPlatform.os==="android"?H(kc("A–Z"),"Keyboard","a"):H(kc("A–Z"),"Type"));if(ST.results&&ST.results.length)L.push(H(kc("↓"),"Results"));L.push(H(kc("Esc"),ST.query?"Clear":"Back","b"))}}
else{let a="Open";if(r){a=r.t==="toggle"?(r.get()?"Turn off":"Turn on"):r.t==="action"?(r.emu?(ST.emuAsk===r.emu?"Open emulator":"How to fix"):r.open?"Open":r.status?"Test":(typeof r.btn==="function"?r.btn():r.btn)):r.t==="folder"?"Remove":({choice:"Next",slider:"Adjust",path:"Change",text:"Edit",theme:"Choose",consoles:"Open",result:"Go to setting",order:ST.grab?"Put down":"Pick up"})[r.t]||"Select"}
  if(r&&!ST.grab&&["choice","slider","theme","consoles"].includes(r.t))L.push(H(ST.device==="pad"?G("lr"):kc("← →"),r.t==="consoles"?"Move":"Change"));
  if(ST.grab)L.push(H(ST.device==="pad"?G("ud"):kc("↑ ↓"),"Move"));
  if(!(r&&r.dim))L.push(H(G("a","Enter"),a,"a"));
  L.push(H(G("b","Esc"),ST.grab?"Put down":ST.sub?BSS.engine.subUpName(ST.sub):ST.results?"Search box":ST.focus==="page"?"Back":"Close","b"));
  const RD=r&&(r.t==="result"?r.row:r);if(RD&&RD.d!==undefined&&RD.get&&!eq(RD.get(),RD.d))L.push(H(G("y","Del"),"Reset","y"));
  if(RD&&RD.more)L.push(H(G("x","F1"),ST.infoOpen?"Less":"Learn more","x"));
  R2.push(H(ST.device==="pad"?G("view"):kc("Type"),"Search","search"),H(ST.device==="pad"?G("lb")+G("rb"):kc("Tab"),"Section",null,"wide-only"))}
const html=L.join("")+(R2.length?'<span class="sep"></span>'+R2.join(""):"");
if(ST.E.hints._h!==html){ST.E.hints._h=html;ST.E.hints.innerHTML=html;ST.E.hints.querySelectorAll(".h[data-a]").forEach(e=>e.onclick=ev=>{ev.stopPropagation();ST.device="mouse";input(e.dataset.a)})}}
function render(){BSS.engine.secDrop();if(!ST.root||!ST.isOpen)return;ST.E.root.classList.toggle("studio",!!ST.studio);
ST.E.root.classList.toggle("tgrid",ST.tgrid);
{const cp=BSS.engine.cpNow();ST.E.root.classList.toggle("cpage",!!cp);if(cp){BSS.render.renderSide();const s=BSS.engine.sec();ST.E.crumb.textContent=ST.sub?BSS.engine.crumbOf(ST.sub):s.g||"Settings";if(ST.E.title.textContent!==s.name)ST.E.title.textContent=s.name;ST.E.lead.textContent="";
  try{cp.render(ST.E.cp,BSS.engine.CP_CTX,ST.focus==="page")}catch(e){console.warn("settings page",e)}BSS.engine.renderOsk();renderHints();ST.E.mus.classList.remove("on");return}else if(ST.E.cp&&ST.E.cp._on){ST.E.cp._on=false;ST.E.cp.innerHTML="";ST.E.cp._h="";const P=window.BS_SETPAGES;if(P)for(const k in P)try{P[k].hide&&P[k].hide()}catch{}}}
if(ST.focus==="page"&&!ST.studio){const n=BSS.engine.rowsOf(BSS.engine.sec()).length;if(ST.rowI>n-1)ST.rowI=Math.max(0,n-1)}
if(ST.studio){BSS.render.renderSide();BSS.manual.renderStudio();BSS.engine.renderOsk();renderHints();ST.E.mus.classList.remove("on");return}
BSS.render.renderSide();BSS.render.renderPage();BSS.engine.renderOsk();renderInfo();renderHints();BSS.art.paintJob();
ST.E.mus.classList.toggle("on",!ST.results&&(!ST.sub||ST.sub.kind==="more")&&ST.SECTIONS[ST.secI]&&(ST.SECTIONS[ST.secI].id==="museum"||(ST.SECTIONS[ST.secI].alias&&ST.SECTIONS[ST.secI].alias.includes("museum")&&ST.focus==="page"&&!!(BSS.engine.curRow()||{})._mus))&&ST.focus!=="search"); if(ST.E.mus.classList.contains("on"))musLook()}
function toast(m){if(!ST.E.toast)return;ST.E.toast.textContent=m;ST.E.toast.classList.add("on");clearTimeout(ST.toastT);ST.toastT=setTimeout(()=>ST.E.toast.classList.remove("on"),2200)}
ST.coverT=0;;
const cover=on=>{clearTimeout(ST.coverT);if(!on){document.body.classList.remove("bss-cover");return}if(document.body.classList.contains("bss-cover"))return;ST.coverT=setTimeout(()=>{if(ST.isOpen&&ST.active)document.body.classList.add("bss-cover")},300)};
function peek(kind){if(kind==="mus")musLook();if(kind!=="shelf"&&kind!=="mus")return;document.body.classList.add("bss-peek");ST.E.stage.classList.add("peek");clearTimeout(ST.peekT);
ST.peekT=setTimeout(()=>{ST.E.stage.classList.remove("peek");document.body.classList.remove("bss-peek")},900)}
const MOOD={gallery:"#6a4a2c",daylight:"#9a9c94",night:"#5a2e3e",neon:"#6a1f70",spotlit:"#3e2c18",lightsout:"#0c0c12"},WALL={plaster:"#2c2723",wood:"#4a2f1c",brick:"#5a2a20",wallpaper:"#3c3446",green:"#1f3a2c",burgundy:"#4a1622",navy:"#18233f"},FLOOR={stone:"#5a5650",wood:"#6a4426",carpet:"#5a1f26",checker:"#cfcfcf"};
function musStyleNow(){return Object.assign({},MUS_DEF,(window.BlackstoneMuseumRoom||{}).defaults||{},ST.cfg.ui.museumStyle||{},{light:ST.cfg.ui.museumLight||"gallery"})}
function musLook(){const st=musStyleNow(),el=ST.E.mus;el.style.setProperty("--mus0",`color-mix(in srgb,${MOOD[st.light]||MOOD.gallery} 60%,${WALL[st.wall]||WALL.plaster})`);el.style.setProperty("--musFloor",FLOOR[st.floor]||FLOOR.stone);
const b=+st.bright||1,w=+st.warmth||0;el.style.filter=`brightness(${b}) sepia(${Math.max(0,w)*.4}) hue-rotate(${w<0?w*20:0}deg)`;

el.classList.toggle("tv",!!st.tv);el.dataset.scene=st.light||"gallery";const tv=el.querySelector(".bss-mtv");if(tv){tv.dataset.stand=st.tvStand||"cart";tv.style.setProperty("--x",st.tvPos==="left"?"34%":st.tvPos==="centre"?"52%":"70%") ;tv.style.setProperty("--s",({s:.8,m:1,l:1.3})[st.tvSize]||1);tv.style.setProperty("--k",Math.max(0,Math.min(1,st.tvCrt==null?.6:+st.tvCrt)))}}
function input(a,rep){
if(!ST.active)return;
if(a!=="a")ST.emuAsk=null;
if(ST.studio&&ST.focus==="page"&&a==="search"&&ST.studio.v==="pick"){BSS.manual.studioInput("flt",rep);return}
if(ST.studio&&ST.focus==="page"&&a!=="search"){BSS.manual.studioInput(a,rep);return}
{const cp=ST.focus==="page"&&BSS.engine.cpNow();if(cp&&!["search","start","lb","rb"].includes(a)){ST.infoOpen=false;let r;try{r=cp.input(a,rep,BSS.engine.CP_CTX)}catch(e){console.warn("settings page",e)}
  if(r==="out"){if(ST.sub)BSS.engine.leaveSub();else ST.focus="side";BSS.engine.play("back")}render();return}}

if(a==="b"&&ST.infoOpen&&ST.focus!=="osk"){ST.infoOpen=false;BSS.engine.play("back");render();return}
if(a!=="x"||ST.focus==="osk"){const r0=BSS.engine.curRow();if(!(r0&&r0.keepInfo&&a==="a"))ST.infoOpen=false}else{const r0=BSS.engine.curRow(),R0=r0&&(r0.t==="result"?r0.row:r0);if(R0&&R0.more)ST.infoOpen=!ST.infoOpen;render();return}
if(ST.focus==="edit")return;
if(a==="search"){if(ST.focus!=="osk")BSS.engine.openSearch(ST.device==="pad"||!!(window.bsPlatform&&bsPlatform.os==="android"));return}
if((a==="lb"||a==="rb")&&ST.focus!=="osk"){ST.grab=null;if(ST.results){ST.results=null;ST.query="";BSS.engine.closeOsk();ST.preSearch=null}BSS.engine.goSec(ST.secI+(a==="rb"?1:-1));ST.focus=ST.focus==="side"||ST.focus==="search"?"side":"page";BSS.engine.play("tick",a==="rb"?1:-1);render();return}
if(ST.focus==="osk"){
  if(["up","down","left","right"].includes(a))BSS.engine.oskMove(a);
  else if(a==="a"){BSS.engine.pressKey(BSS.engine.keysNow().flat()[ST.oskI])}
  else if(a==="x")BSS.engine.backspace();else if(a==="y")BSS.engine.typeChar(" ");else if(a==="start"||a==="rt")BSS.engine.oskDone();
  else if(a==="b"){if(ST.edit)BSS.engine.cancelEdit();else BSS.engine.closeOsk()}
  render();return}
if(ST.focus==="search"){
  if(a==="a")BSS.engine.openOsk("search");
  else if(a==="down"){if(ST.results&&ST.results.length){ST.focus="page";ST.rowI=0}else if(!ST.results)ST.focus="side"}
  else if(a==="b"){if(ST.results)BSS.engine.closeSearch();else ST.focus="side"}
  else if(a==="right"&&ST.results&&ST.results.length){ST.focus="page";ST.rowI=0}
  else if(a==="start"){BSS.shelf.close();return}
  render();return}
const n=BSS.engine.rowsOf(BSS.engine.sec()).length,r=BSS.engine.curRow();
if(a==="start"){BSS.shelf.close();return}
if(ST.focus==="side"){
  if(a==="up"){if(ST.secI===0){if(!rep)ST.focus="search"}else{ST.secI--;BSS.engine.play("tick",-1)}ST.sub=null;ST.rowI=0;BSS.art.studioClear()}
  else if(a==="down"){if(ST.secI<ST.SECTIONS.length-1){ST.secI++;BSS.engine.play("tick",1)}ST.sub=null;ST.rowI=0;BSS.art.studioClear()}
  else if(a==="right"||a==="a"){ST.focus="page";ST.rowI=0;BSS.engine.play("open")}
  else if(a==="b"){BSS.shelf.close();return}
}else{
  if(ST.grab){if(a==="up")BSS.consoles.moveOrder(-1);else if(a==="down")BSS.consoles.moveOrder(1);else if(a==="a"||a==="b"){ST.grab=null;BSS.engine.play("tick",1)}else if(a==="lt"||a==="rt"){}render();return}
  if(r&&r.t==="consoles"&&(a==="up"||a==="down"||a==="left"||a==="right")){const L=consoleList().length,G=ST.E.root.classList.contains("narrow")?3:4;
    if(a==="right"){if(ST.ci<L-1){ST.ci++;BSS.engine.play("tick",1)}render();return}
    if(a==="left"){if(ST.ci%G>0){ST.ci--;BSS.engine.play("tick",-1);render();return}if(rep){return}ST.focus="side";render();return}
    if(a==="down"&&ST.ci+G<L){ST.ci+=G;BSS.engine.play("tick",1);render();return}
    if(a==="down"&&Math.floor(ST.ci/G)<Math.floor((L-1)/G)){ST.ci=L-1;render();return}
    if(a==="up"&&ST.ci>=G){ST.ci-=G;BSS.engine.play("tick",-1);render();return}}

  if(r&&r.t==="theme"&&!ST.results){
    if(ST.tgrid&&(a==="a"||a==="b")){ST.tgrid=false;if(a==="a"){const o=optsOf(r),i=idxOf(r,o);clearTimeout(ST.themeT);shelf("setTheme",o[i][0]);toast("Theme: "+o[i][1])}BSS.engine.play(a==="a"?"open":"back");render();return}
    if(!ST.tgrid&&a==="a"){ST.tgrid=true;BSS.engine.play("open");render();return}}
  else ST.tgrid=false;

  if(r&&r.t==="theme"&&!ST.results&&ST.tgrid&&(a==="up"||a==="down")){const v=ST.rowEls[ST.rowI]&&ST.rowEls[ST.rowI]._val,tiles=v?[...v.querySelectorAll(".bss-tile")]:[],o=optsOf(r),i=idxOf(r,o);
    if(tiles.length>1&&tiles[i]){const xs=tiles.map(t=>t.offsetLeft),ys=tiles.map(t=>t.offsetTop),line=[...new Set(ys)].sort((p,q)=>p-q),li=line.indexOf(ys[i]),to=line[li+(a==="down"?1:-1)];
      if(to!=null){let j=-1,best=1e9;tiles.forEach((t,k)=>{if(ys[k]===to){const dx=Math.abs(xs[k]-xs[i]);if(dx<best){best=dx;j=k}}});
        if(j>=0){ST.lastChange={r,d:a==="down"?1:-1};r.set(o[j][0]);BSS.engine.play("tick",a==="down"?1:-1);BSS.engine.changed(r);return}}}
    ST.tgrid=false}
  if(a==="up"){if(ST.rowI>0){ST.rowI--;BSS.engine.play("tick",-1)}else if(ST.results&&!rep)ST.focus="search";else if(!rep)BSS.engine.play("error")}
  else if(a==="down"){if(ST.rowI<n-1){ST.rowI++;BSS.engine.play("tick",1)}else if(!rep)BSS.engine.play("error")}
  else if(a==="left"){const adj=r&&["choice","theme","slider","toggle"].includes(r.t);
    let can=false;if(r&&(r.t==="choice"||r.t==="theme")){can=idxOf(r,optsOf(r))>0}else if(r&&r.t==="slider")can=+r.get()>r.min+1e-9;else if(r&&r.t==="toggle")can=!!r.get();

    if(can){BSS.engine.change(-1);return}if(adj||rep){}else if(ST.sub){BSS.engine.leaveSub()}else if(ST.results)ST.focus="search";else ST.focus="side"}
  else if(a==="right"){if(r){BSS.engine.change(1);return}}
  else if(a==="home"){ST.rowI=0}else if(a==="end"){ST.rowI=Math.max(0,n-1)}
  else if(a==="a"){BSS.engine.act();return}
  else if(a==="b"){if(ST.sub)BSS.engine.leaveSub();else if(ST.results)ST.focus="search";else ST.focus="side";BSS.engine.play("back")}
  else if(a==="y"){BSS.engine.reset();return}
  else if(a==="lt"||a==="rt"){ST.rowI=Math.max(0,Math.min(n-1,ST.rowI+(a==="rt"?5:-5)))}
}
render();
}
function key(e){if(!ST.active){return}
{const ae=document.activeElement;if(ae&&/^(INPUT|TEXTAREA)$/.test(ae.tagName)&&ae.closest&&ae.closest(".bsx")){if(e.key==="Enter"||e.key==="Escape"){e.preventDefault();ST.device="key";input(e.key==="Enter"?"a":"b")}return}}
if(ST.focus==="edit"){ST.device="key";if(e.key==="Enter"||e.key==="Tab"){e.preventDefault();const inp=ST.E.list.querySelector(".bss-edit");if(inp&&ST.edit)ST.edit.value=inp.value;BSS.engine.commitEdit()}else if(e.key==="Escape"){e.preventDefault();BSS.engine.cancelEdit()}return}
if(ST.studio&&ST.studio.v==="pick"&&ST.E.titleedit&&ST.E.titleedit.classList.contains("on")&&document.activeElement===ST.E.titleedit){ST.device="key";if(e.key==="Enter"){e.preventDefault();BSS.render.commitStudioRename()}else if(e.key==="Escape"){e.preventDefault();BSS.render.cancelStudioRename()}return}
if(ST.device!=="key"){ST.device="key";ST.oskSig=""}
const typingKey=e.key.length===1&&!e.ctrlKey&&!e.altKey&&!e.metaKey&&/[\w '.\-]/.test(e.key);

if(ST.focus==="osk"&&ST.edit){if(typingKey||e.key==="Backspace"){e.preventDefault();const r=ST.edit.row,v=ST.edit.value;ST.edit=null;BSS.engine.closeOsk();ST.focus="page";BSS.engine.startEdit(r,null,e.key==="Backspace"?v.slice(0,-1):v+e.key);return}}
else if(ST.studio&&ST.studio.v==="pick"&&ST.focus==="page"&&(e.key==="f"||e.key==="F")&&!e.ctrlKey&&!e.altKey&&!e.metaKey){e.preventDefault();input("flt");return}
else if(typingKey&&!(e.key===" "&&ST.focus!=="search"&&ST.focus!=="osk")&&!ST.grab){e.preventDefault();if(!ST.results)BSS.engine.openSearch(false);if(ST.focus==="osk")BSS.engine.closeOsk();ST.focus="search";BSS.engine.typeChar(e.key);return}
if((ST.focus==="search"||ST.focus==="osk")&&!ST.edit&&e.key==="Backspace"){e.preventDefault();if(ST.query)BSS.engine.backspace();else BSS.engine.closeSearch();return}
if((ST.focus==="search"||ST.focus==="osk")&&!ST.edit&&e.key==="Escape"){e.preventDefault();if(ST.query){ST.query="";BSS.engine.runSearch();BSS.engine.closeOsk();ST.focus="search";render()}else BSS.engine.closeSearch();return}
if(ST.focus==="search"&&e.key==="Enter"){e.preventDefault();if(ST.results&&ST.results.length)BSS.engine.goResult(ST.results[0]);return}
if((e.key==="f"&&e.ctrlKey)||e.key==="/"){e.preventDefault();BSS.engine.openSearch(false);return}
if(ST.focus==="osk"){const o={ArrowUp:"up",ArrowDown:"down",ArrowLeft:"left",ArrowRight:"right",Enter:"a",Tab:"start",Escape:"b"}[e.key];if(o){e.preventDefault();input(o,e.repeat)}return}
const m={ArrowUp:"up",ArrowDown:"down",ArrowLeft:"left",ArrowRight:"right",Enter:"a"," ":"a",Escape:"b",Backspace:"b",Delete:"y",F1:"x",PageUp:"lt",PageDown:"rt",Home:"home",End:"end"}[e.key];
if(e.key==="Tab"){e.preventDefault();input(e.shiftKey?"lb":"rb");return}
if(e.key==="F11"){if(api.toggleFullscreen)api.toggleFullscreen();e.preventDefault();return}
if(m){e.preventDefault();if(e.repeat&&(m==="a"||m==="b"||m==="y"||m==="x"))return;input(m,e.repeat)}
}
const BTN={2:"x",3:"y",4:"lb",5:"rb",8:"search",9:"start",12:"up",13:"down",14:"left",15:"right"},REP=new Set(["up","down","left","right","lt","rt"]);
const ACTS=["p0","p1","x","y","lb","rb","lt","rt","search","start","up","down","left","right"];
function repMs(){return ({relaxed:140,fast:60})[gp("ui.scrollSpeed")]||90}
ST.pollT=0;;
function startPoll(){ST.primed=false;clearTimeout(ST.pollT);ST.pollT=0;if(!ST.rafId)ST.rafId=requestAnimationFrame(poll)}
function stopPoll(){if(ST.rafId)cancelAnimationFrame(ST.rafId);ST.rafId=0;clearTimeout(ST.pollT);ST.pollT=0;for(const k in held)delete held[k]}
function slowPoll(){if(ST.rafId)cancelAnimationFrame(ST.rafId);ST.rafId=0;clearTimeout(ST.pollT);ST.pollT=setTimeout(()=>{ST.pollT=0;if(ST.active&&!ST.rafId)ST.rafId=requestAnimationFrame(poll)},100)}
addEventListener("gamepadconnected",()=>{if(!ST.pollT)return;clearTimeout(ST.pollT);ST.pollT=0;if(ST.active&&!ST.rafId)ST.rafId=requestAnimationFrame(poll)});
function poll(t){ST.rafId=0;if(!ST.active)return;ST.rafId=requestAnimationFrame(poll);

if(!document.hasFocus()){ST.primed=false;return}
if(window.BS_TOUR&&BS_TOUR.on()){ST.primed=false;return}
if(window.BS_PICK&&BS_PICK.isOpen()){ST.primed=false;return}
if(window.BS_THEMES&&BS_THEMES.isOpen()){ST.primed=false;return}
let gpd=null;try{if(window.BS_activePad)gpd=window.BS_activePad();else for(const g of navigator.getGamepads?navigator.getGamepads():[])if(g&&g.connected){gpd=g;break}}catch{}
if(!gpd){ST.primed=true;if(!(window.bsPlatform&&bsPlatform.os==="android"))slowPoll();return}
if(window.Shelf&&Shelf.padBlocked&&Shelf.padBlocked()){for(const k in held)held[k]=Infinity;for(const b of [0,1,2,3,4,5,6,7,8,9,12,13,14,15])if(gpd.buttons[b]&&gpd.buttons[b].pressed)held[b===0?"p0":b===1?"p1":b===6?"lt":b===7?"rt":BTN[b]]=Infinity;held.up=held.down=held.left=held.right=Infinity;return}
if(gpd.id!==ST.padId){ST.padId=gpd.id;ST.oskSig="";if(ST.device==="pad")render()}
const B=i=>!!(gpd.buttons[i]&&(gpd.buttons[i].pressed||gpd.buttons[i].value>.5)),ax=gpd.axes||[],st={};
st.p0=B(0);st.p1=B(1);for(const[i,a]of Object.entries(BTN))if(B(+i))st[a]=true;if(B(6))st.lt=true;if(B(7))st.rt=true;

{const x=ax[0]||0,y=ax[1]||0,v=Math.abs(y)>=Math.abs(x);if(v&&y<-.55||(ax[3]||0)<-.6)st.up=true;if(v&&y>.55||(ax[3]||0)>.6)st.down=true;if(!v&&x<-.55)st.left=true;if(!v&&x>.55)st.right=true}
if(!ST.primed){ST.primed=true;for(const a of ACTS)if(st[a])held[a]=Infinity;return}
for(const a of ACTS){if(st[a]){if(held[a]===undefined){held[a]=t+380;padInput(a,false)}else if(REP.has(a)&&t>held[a]){held[a]=t+repMs();padInput(a,true)}}else delete held[a]}}
function padInput(a,rep){if(a==="p0")a=swapAB()?"b":"a";else if(a==="p1")a=swapAB()?"a":"b";
if(ST.device!=="pad"){ST.device="pad";ST.oskSig="";if(ST.focus==="edit"&&ST.edit){const r=ST.edit.row,v=(ST.E.list.querySelector(".bss-edit")||{}).value;ST.edit.value=v!=null?v:ST.edit.value;ST.focus="page";BSS.engine.openOsk("edit")}}
try{if(window.Shelf&&Shelf._wake)Shelf._wake()}catch{}input(a,rep)}
ST.warmed=false;;
function prewarm(inf){if(ST.warmed||ST.isOpen||!inf||!inf.config)return;ST.warmed=true;
try{BSS.shelf.prep(inf,{});BSS.render.fit();ST.isOpen=true;try{render()}finally{ST.isOpen=false;ST.active=false}ST.root.classList.add("warm");void ST.root.offsetWidth;
  requestAnimationFrame(()=>requestAnimationFrame(()=>requestAnimationFrame(()=>{if(ST.root)ST.root.classList.remove("warm")})))}catch(e){if(ST.root)ST.root.classList.remove("warm")}}
window.Settings={show: BSS.shelf.show,close: BSS.shelf.close,key,input,prewarm,bindv,bindb,active:()=>ST.active,isOpen:()=>ST.isOpen,repaint:()=>{if(ST.isOpen)BSS.engine.bump()},

setTheme:id=>{if(!ST.cfg)return;sp("ui.theme",id);BSS.render.applyTint();clearTimeout(ST.themeT);shelf("setTheme",id);BSS.engine.changed(null)},
setUi:(k,v)=>{if(!ST.cfg||!/^[A-Za-z]\w{0,40}$/.test(String(k)))return;sp("ui."+k,v);BSS.engine.changed(null)},

_state:()=>({secI: ST.secI,sec:ST.SECTIONS[ST.secI]&&ST.SECTIONS[ST.secI].id,rowI: ST.rowI,focus: ST.focus,sub:ST.sub&&(ST.sub.id||ST.sub.kind),query: ST.query,results:ST.results&&ST.results.length,device: ST.device,osk:!!(ST.E.osk&&ST.E.osk.classList.contains("on")),edit:ST.edit&&ST.edit.value,row:BSS.engine.curRow()&&BSS.engine.curRow().label,needRescan: ST.needRescan,pending: ST.pending,studio:ST.studio&&{v:ST.studio.v,sys:ST.studio.sys}})};
BSS.ui={ACTS,BTN,FLOOR,G,ICD,ICO,KEYN,MOOD,PS_IN,REP,WALL,XB_COL,XB_L,btnLabel,btnName,cover,defLabel,icoBumper,icoDpad,icoMenu,icoTrigger,icoView,input,kc,key,musLook,musStyleNow,ntFace,padInput,peek,physIdx,poll,prewarm,psFace,render,renderHints,renderInfo,repMs,slowPoll,startPoll,startWord,stopPoll,toast,viewWord,when,xbFace};
})();
