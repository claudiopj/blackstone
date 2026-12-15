(function(){
"use strict";
const BS=window.BS,S=BS.S;
const {$,ANDROID,PADMAP,api,curGame,emptyShelf,play_,rawItem}=BS.core;
const notDet=()=>S.mode!=="details",inDet=()=>S.mode==="details";
const HINTS=[
  {act:()=>BS.nav.letter(1),pad:["L1","R1"],kbd:["Z","C"],label:"Letter",when:notDet},
  {act:()=>BS.nav.sysStep(1),pad:["L2","R2"],kbd:["↑","↓"],label:"System",when:notDet},
  {act:()=>BS.nav.flip(),pad:["tri"],kbd:["F"],label:"Flip",when:notDet},
  {act:()=>BS.home.toggleFav(),pad:["tri"],kbd:["H"],label:"♥ hold",when:notDet},
  {act:()=>S.mode==="details"?BS.notes.closeDetails():BS.details.openDetails(),pad:["sq"],kbd:["I"],label:"Details",when:notDet},
  {act:()=>BS.play.play(),pad:["x"],kbd:["Enter"],label:"Play"},
  {act:()=>BS.inspect.openInspect(),pad:["R3"],kbd:["V"],label:"Inspect"},
  {act:()=>BS.shuffle.shuffle(),pad:["L3"],kbd:["R"],label:"Shuffle",when:notDet},
  {act:()=>window.BS_FIND&&BS_FIND.open(),pad:["L3"],kbd:["/"],label:"Find",lo:ANDROID,when:notDet},
  {act:()=>BS.museumUi.openMuseum(),pad:["⧉"],kbd:["M"],label:"Museum hold",when:notDet},
  {act:()=>BS.home.openSort(),pad:["☰"],kbd:["G"],label:"Sort hold",when:notDet},
  {act:()=>Setup.open(),pad:["☰"],kbd:["S"],label:"Settings",when:notDet},
  {act:()=>BS.preview.dTab(1),pad:["L1","R1"],kbd:["Q","E"],label:"Sections",when:inDet},
  {act:()=>BS.notes.closeDetails(),pad:["o"],kbd:["Esc"],label:"Back",when:inDet}
];
const PAD_HINTS=[
  {act:()=>BS.nav.sysStep(1),pad:["L2","R2"],label:"System"},
  {act:()=>BS.nav.flip(),pad:["tri"],label:"Flip",hold:"♥",when:()=>S.mode!=="details"},

  {act:()=>detailsY(),pad:["tri"],label:"Flip",dy:1,when:()=>S.mode==="details"},
  {act:()=>S.mode==="details"?BS.notes.closeDetails():BS.details.openDetails(),pad:["sq"],label:"Details",when:()=>ANDROID&&notDet()},
  {act:()=>BS.play.play(),pad:["x"],label:"Play"},
  {act:()=>BS.inspect.openInspect(),pad:["R3"],label:"Inspect"},
  {act:()=>BS.shuffle.shuffle(),pad:["L3"],label:"Shuffle",when:notDet},
  {act:()=>window.BS_FIND&&BS_FIND.open(),pad:["L3"],label:"",hold:"Find",lo:ANDROID,when:notDet},
  {act:()=>Setup.open(),pad:["⧉"],label:"Settings",when:()=>ANDROID&&notDet()},
{act:()=>BS.details.openDetails(),pad:["⧉"],label:"Details",when:()=>!ANDROID&&notDet()},
  {act:()=>BS.museumUi.openMuseum(),pad:["⧉"],label:"",hold:"Museum",when:notDet},
  {act:()=>BS.qm.qmOpen(),pad:["☰"],label:"Menu",when:notDet},
  {act:()=>BS.overlays.panelScroll($("details"),1),pad:["R"],label:"Scroll",when:()=>S.mode==="details"},
  {act:()=>BS.home.openSort(),pad:["☰"],label:"",hold:"Sort",when:notDet},
  {act:()=>BS.preview.dTab(1),pad:["L1","R1"],label:"Sections",when:inDet},
  {act:()=>BS.notes.closeDetails(),pad:["o"],label:"Back",when:inDet}
];
[HINTS,PAD_HINTS].forEach(L=>L.forEach(hn=>{if(!/Letter|Flip|♥|Details|Inspect|Shuffle|Sort/.test((hn.label||"")+(hn.hold||"")))return;const w=hn.when;hn.when=g=>!emptyShelf()&&(!w||w(g))}));
S.buttonsPref="auto";
S.padStyle="xbox";;
const XB_COL={A:"#5fbf4a",B:"#e5484d",X:"#3b82f6",Y:"#e8b81a"};
const xbFace=l=>`<svg viewBox="0 0 16 16"><circle cx="8" cy="8" r="7" fill="${XB_COL[l]}"/><text x="8" y="11.6" text-anchor="middle" font-size="10" font-weight="700" font-family="Mona Sans,Segoe UI,sans-serif" fill="#0b0b0f">${l}</text></svg>`;
const XB_MAP={x:"A",o:"B",sq:"X",tri:"Y",L1:"LB",R1:"RB",L2:"LT",R2:"RT",R3:"RS",L3:"LS","☰":"Menu","⧉":"View",L:"LS",R:"RS"};
const PS_WORD={"☰":"Options","⧉":"Share"};
const NT_MAP={x:"B",o:"A",sq:"Y",tri:"X",L1:"L",R1:"R",L2:"ZL",R2:"ZR",R3:"RS",L3:"LS","☰":"+","⧉":"−",L:"LS",R:"RS"};
const ntFace=l=>`<svg viewBox="0 0 16 16"><circle cx="8" cy="8" r="7" fill="#e9ebf1"/><text x="8" y="11.6" text-anchor="middle" font-size="9.5" font-weight="700" font-family="Mona Sans,Segoe UI,sans-serif" fill="#15161c">${l}</text></svg>`;
function detailsYLab(){const tr=!$("dTrailer").hidden,a=BS.ach.achReady();return [tr?"Trailer":a?"Achievements":"Flip",tr&&a?"Achievements":""]}
function detailsY(hold){const tr=!$("dTrailer").hidden;if(hold){BS.ach.achAct();return}if(tr)BS.overlays.openTrailer();else if(!BS.ach.achAct())BS.nav.flip()}
function glyphStyle(){return S.buttonsPref==="auto"?S.padStyle:S.buttonsPref}
const ICO_INK="rgba(255,255,255,.95)",ICO_DIM="rgba(255,255,255,.38)";
function icoDpad(lit){
  const arm=(d,x,y,w,h)=>`<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="1.3" fill="${lit.includes(d)?ICO_INK:ICO_DIM}"/>`;
  const tri=(d,pts)=>lit.includes(d)?`<polygon points="${pts}" fill="#0b0d14"/>`:"";
  return `<svg viewBox="0 0 18 18" width="18" height="18">${arm("u",6.3,.6,5.4,6.4)}${arm("d",6.3,11,5.4,6.4)}${arm("l",.6,6.3,6.4,5.4)}${arm("r",11,6.3,6.4,5.4)}<rect x="6.3" y="6.3" width="5.4" height="5.4" fill="${ICO_DIM}"/>${tri("u","9,2.2 7.4,4.8 10.6,4.8")}${tri("d","9,15.8 7.4,13.2 10.6,13.2")}${tri("l","2.2,9 4.8,7.4 4.8,10.6")}${tri("r","15.8,9 13.2,7.4 13.2,10.6")}</svg>`}
const icoBumper=t=>`<svg viewBox="0 0 28 16" width="28" height="16"><path d="M3 13.5 L3 7 Q3 3 8 2.6 L20 2.6 Q25 3 25 7 L25 13.5 Z" fill="none" stroke="${ICO_INK}" stroke-width="1.4" stroke-linejoin="round"/><text x="14" y="11.6" text-anchor="middle" font-size="7.4" font-weight="700" font-family="Mona Sans,Segoe UI,sans-serif" fill="${ICO_INK}">${t}</text></svg>`;
const icoTrigger=t=>`<svg viewBox="0 0 22 18" width="22" height="18"><path d="M3.5 16.5 L3.5 6 Q3.5 1.4 11 1.4 Q18.5 1.4 18.5 6 L18.5 16.5 Z" fill="none" stroke="${ICO_INK}" stroke-width="1.4" stroke-linejoin="round"/><text x="11" y="12.6" text-anchor="middle" font-size="7" font-weight="700" font-family="Mona Sans,Segoe UI,sans-serif" fill="${ICO_INK}">${t}</text></svg>`;
const icoStick=t=>`<svg viewBox="0 0 18 18" width="18" height="18"><circle cx="9" cy="9" r="7.6" fill="none" stroke="${ICO_INK}" stroke-width="1.3"/><circle cx="9" cy="9" r="4.9" fill="${ICO_DIM}"/><text x="9" y="11.7" text-anchor="middle" font-size="7.2" font-weight="700" font-family="Mona Sans,Segoe UI,sans-serif" fill="${ICO_INK}">${t}</text></svg>`;
const icoMenu=`<svg viewBox="0 0 18 18" width="18" height="18"><circle cx="9" cy="9" r="8" fill="#2a2e3a" stroke="${ICO_DIM}" stroke-width=".8"/><path d="M5.4 6.4h7.2M5.4 9h7.2M5.4 11.6h7.2" stroke="${ICO_INK}" stroke-width="1.3" stroke-linecap="round"/></svg>`;
const icoView=`<svg viewBox="0 0 18 18" width="18" height="18"><circle cx="9" cy="9" r="8" fill="#2a2e3a" stroke="${ICO_DIM}" stroke-width=".8"/><rect x="5" y="5.4" width="5.6" height="4.6" rx=".8" fill="none" stroke="${ICO_INK}" stroke-width="1.1"/><rect x="7.4" y="7.8" width="5.6" height="4.6" rx=".8" fill="#2a2e3a" stroke="${ICO_INK}" stroke-width="1.1"/></svg>`;
const DPAD_KEYS={"↕":"ud","↔":"lr","↑":"u","↓":"d","←":"l","→":"r","dpad":"udlr"};
function icon(k){
  const st=glyphStyle(),xb=st==="xbox",nt=st==="nintendo",ic=h=>`<span class="g ico">${h}</span>`;
  if(DPAD_KEYS[k])return ic(icoDpad(DPAD_KEYS[k]));
  if(k==="L1"||k==="R1")return ic(icoBumper(xb?(k==="L1"?"LB":"RB"):nt?(k==="L1"?"L":"R"):k));
  if(k==="L2"||k==="R2")return ic(icoTrigger(xb?(k==="L2"?"LT":"RT"):nt?(k==="L2"?"ZL":"ZR"):k));
  if(k==="L3"||k==="R3"||k==="L"||k==="R")return ic(icoStick(k[0]));
  if(k==="☰")return xb?ic(icoMenu):null;
  if(k==="⧉")return xb?ic(icoView):null;
  return null;
}
function glyph(k){
  if(PADMAP.swap)k=k==="x"?"o":k==="o"?"x":k;
  const i=icon(k);if(i)return i;
  if(glyphStyle()==="xbox"){const m=XB_MAP[k];if(m&&XB_COL[m])return `<span class="g shape">${xbFace(m)}</span>`;return `<span class="g">${m||k}</span>`}
  if(glyphStyle()==="nintendo"){const m=NT_MAP[k];if(m&&/^[ABXY]$/.test(m))return `<span class="g shape">${ntFace(m)}</span>`;return `<span class="g">${m||k}</span>`}
  return BS.shuffle.SHAPES[k]?`<span class="g shape">${BS.shuffle.SHAPES[k]}</span>`:`<span class="g">${PS_WORD[k]||k}</span>`;
}
const okWord=()=>showPad()?btnWord("ok"):"Enter";
function btnWord(which){const st=glyphStyle(),right=(which==="back")!==PADMAP.swap; return st==="nintendo"?(right?"A":"B"):st==="ps"?(right?"Circle":"Cross"):(right?"B":"A")}
function padWord(k){const st=glyphStyle(),xb=st==="xbox",nt=st==="nintendo";return ({L1:xb?"LB":nt?"L":"L1",R1:xb?"RB":nt?"R":"R1",L3:xb||nt?"LS":"L3",menu:xb?"Menu":nt?"+":"Options",view:xb?"View":nt?"−":"Create",guide:xb?"the Xbox button":nt?"Home":"the PS button"})[k]||k}
const rerollWord=()=>(showPad()?padWord("L3"):"R")+" rolls again";
function setButtons(pref){S.buttonsPref=pref||"auto";BS.applyUi.applyConfirm(S.confirmPref);renderHints();if(S.mode==="inspect")BS.reader.renderIspHints();updateSkipText()}
function updateSkipText(){const el=document.querySelector(".b-skip");if(el)el.textContent=`Press Enter, Esc, ${okWord()} or ${btnWord("back")} to skip`}
S.kbdEver=false;;
const showPad=()=>S.inputMode==="pad"||(!!S.padSeen&&(S.inputMode!=="kbd"||!S.kbdEver));
function renderHints(){BS.notes.pvGuard();BS.bridge.bsCtxSoon();
  try{BS.qm.paintMenuGlyph();if(BS.notes.NOTE.el)BS.notes.noteKeys();if(BS.qm.qm.open)BS.qm.qsHints();if(S.mode==="achv")BS.ach.achHints();if(S.mode==="customize")BS.qm.custSwitchText();if(S.mode==="shot")BS.overlays.svPaint()}catch{}
  const usePad=showPad();const g=curGame();if(S.mode==="details")BS.details2.dvCapGlyph(usePad);
  const es=!g&&!!emptyShelf();const sig=usePad+"|"+glyphStyle()+"|"+(g&&g.kind)+"|"+!!(g&&g.pick)+"|"+es+"|"+(S.mode==="details")+"|"+(S.mode==="details"?detailsYLab().join():"");if(sig===renderHints.sig&&$("hints").childElementCount)return;renderHints.sig=sig;
  const h=$("hints");h.innerHTML="";
  (usePad?PAD_HINTS:HINTS).forEach(hn=>{if(hn.when&&!hn.when(rawItem()))return;const b=document.createElement("button");b.type="button";b.className="hint"+(/Letter|Shuffle/.test(hn.label)||hn.lo?" hint-lo":"");
    const keys=(usePad?hn.pad.map(glyph):hn.kbd.map(k=>`<span class="g">${k}</span>`)).join("");
    const label=hn.label==="Play"&&(es||(g&&g.kind==="setup"))?"Set up":hn.label==="Play"&&g&&(g.kind==="app"||g.kind==="emulator")?"Open":hn.label==="Play"&&g&&g.kind==="random"?(g.pick?"Play":"Pick a game"):hn.label;
    const dy=hn.dy?detailsYLab():null,hold=dy?dy[1]:hn.hold,lab=dy?dy[0]:usePad?label:label==="♥ hold"?"♥ Favorite":label.replace(/ hold$/,"");
    b.innerHTML=`<span class="keys">${keys}</span>`+(lab?`<span class="lab"></span>`:"")+(usePad&&hold?`<span class="hold"><i>hold</i> </span>`:"");
    if(lab)b.querySelector(".lab").textContent=lab;if(usePad&&hold)b.querySelector(".hold").append(hold);
    b.addEventListener("click",hn.act);h.appendChild(b)});
}
S.lastInputAt=0;
S.yAt=0;;
addEventListener("pointerdown",()=>{BS.attract.wake()},true);
addEventListener("wheel",()=>{S.lastInputAt=performance.now()},{capture:true,passive:true});
S.uiBusySent=0;;
function setInput(m){if(m==="kbd"&&S.touchBack)m=S.inputMode; const was=showPad();{const t=performance.now();if(t-S.uiBusySent>500&&api.uiBusy){S.uiBusySent=t;try{api.uiBusy()}catch{}}}
  if(m==="kbd")S.kbdEver=true;if(S.attract)BS.attract.wake();S.lastInputAt=performance.now();if(m!==S.inputMode){S.inputMode=m;renderHints();document.body.classList.toggle("pad-input",m==="pad");if(m==="pad"&&S.mode==="details")BS.gamepad.dGlide($("details").querySelector(".pad-focus"))}else if(showPad()!==was)renderHints()
  if(showPad()!==was&&(S.mode==="browse"||S.mode==="details")){const g=rawItem();if(!g||g.kind==="random")BS.shelfinfo.updateInfo()}}
addEventListener("mousemove",e=>{if((Math.abs(e.movementX)+Math.abs(e.movementY))>2&&S.inputMode==="pad")setInput("pointer")},{passive:true});
S.padSeen=null;;
const PAD_MODELS={"054c":{"05c4":"DualShock 4","09cc":"DualShock 4","0ba0":"DualShock 4 (wireless adapter)","0ce6":"DualSense","0df2":"DualSense Edge","0e5f":"Access controller","*":"PlayStation controller"},
  "057e":{"2009":"Switch Pro Controller","2069":"Switch 2 Pro Controller","2006":"Joy-Con (L)","2007":"Joy-Con (R)","200e":"Joy-Con pair","2066":"Joy-Con 2 (R)","2067":"Joy-Con 2 (L)","2017":"SNES controller","2073":"GameCube controller","0337":"GameCube adapter","0306":"Wii remote","0330":"Wii remote","*":"Nintendo controller"},
  "045e":{"*":"Xbox controller"},"28de":{"1102":"Steam Controller","1142":"Steam Controller","1205":"Steam Deck","*":"Steam controller"},"2dc8":{"*":"8BitDo controller"}};
const PAD_STYLE={"054c":"ps","057e":"nintendo","045e":"xbox","28de":"xbox"};
function padInfo(id){id=String(id||"");const m=/vendor:?\s*([0-9a-f]{4})[^0-9a-f]+product:?\s*([0-9a-f]{4})/i.exec(id),v=m&&m[1].toLowerCase(),p=m&&m[2].toLowerCase();

  const style=/switch|nintendo|joy-?con|pro controller|pokken/i.test(id)?"nintendo":/dualsense|dualshock|playstation|ps[345]\b|^wireless controller/i.test(id)?"ps":"xbox";
  if(v&&PAD_MODELS[v])return {style:PAD_STYLE[v]||style,name:PAD_MODELS[v][p]||PAD_MODELS[v]["*"],vendor:v,product:p,virtual:false};
  const virtual=/xinput/i.test(id)&&!v;
  return {style,name:virtual?"Xbox-style controller (XInput)":style==="ps"?"PlayStation controller":style==="nintendo"?"Nintendo controller":/xbox/i.test(id)?"Xbox controller":"Controller",vendor:v||"",product:p||"",virtual}}
window.BS_padInfo=padInfo;
const padSee={list:[],ver:0};
S.padSeeVer=-1;
S.padSeeT=0;;
function padSeeAsk(){if(!api.padsPresent)return;clearTimeout(S.padSeeT);S.padSeeT=setTimeout(()=>api.padsPresent().then(l=>{l=Array.isArray(l)?l:[];if(JSON.stringify(l)!==JSON.stringify(padSee.list)){padSee.list=l;padSee.ver++}}).catch(()=>{}),1200)}
addEventListener("gamepadconnected",padSeeAsk);
addEventListener("gamepaddisconnected",padSeeAsk);
if(!ANDROID)padSeeAsk();
const psFb={on:false,pad:null,rel:{},at:0,q:[],wait:0};
if(!ANDROID&&api.padFallback&&navigator.getGamepads){
  const gpReal=navigator.getGamepads.bind(navigator),realPads=()=>{let L=[];try{L=[...(gpReal()||[])]}catch{}return L.filter(p=>p&&p.connected)};
  try{Object.defineProperty(navigator,"getGamepads",{configurable:true,value:()=>{let L=[];try{L=[...(gpReal()||[])]}catch{}if(psFb.pad){if(L[psFb.pad.index]&&L[psFb.pad.index]!==psFb.pad)psFb.pad.index=Math.max(L.length,psFb.pad.index+1);L[psFb.pad.index]=psFb.pad}return L}})}catch{}
  const fbOff=()=>{const p=psFb.pad;psFb.on=false;psFb.pad=null;clearTimeout(psFb.wait);psFb.wait=0;psFb.q=[];api.padFallback(false).catch(()=>{});if(p)dispatchEvent(Object.assign(new Event("gamepaddisconnected"),{gamepad:p}))};
  const fbOn=()=>{psFb.on=true;api.padFallback(true).catch(()=>{})};
  const fbPad=()=>{let L=[];try{L=[...(gpReal()||[])]}catch{}let i=L.findIndex(p=>!p);if(i<0)i=L.length;
    psFb.pad={id:"PlayStation controller, read directly (Vendor: 054c Product: 0ce6)",index:i,connected:true,mapping:"standard",timestamp:performance.now(),axes:[0,0,0,0],buttons:Array.from({length:17},()=>({pressed:false,touched:false,value:0})),bsDirect:true};
    dispatchEvent(Object.assign(new Event("gamepadconnected"),{gamepad:psFb.pad}))};
  const fbCheck=()=>{if(window.BS_BUSY&&BS_BUSY()){setTimeout(fbCheck,800);return}if(realPads().length){if(psFb.on)fbOff();return}const ps=padSee.list.some(p=>p&&p.style==="ps");if(ps&&!psFb.on)fbOn();else if(!ps&&psFb.on)fbOff()};
  const fbSoon=ms=>{clearTimeout(psFb.t);psFb.t=setTimeout(fbCheck,ms)};
  setTimeout(()=>{padSeeAsk();fbSoon(2500)},6000);
  addEventListener("gamepadconnected",e=>{if(!(e.gamepad&&e.gamepad.bsDirect))fbSoon(600)});addEventListener("gamepaddisconnected",e=>{if(!(e.gamepad&&e.gamepad.bsDirect))fbSoon(2600)});
  addEventListener("focus",()=>{if(realPads().length||Date.now()-psFb.at<30000)return;psFb.at=Date.now();padSeeAsk();fbSoon(2600)});
  const BI={a:0,b:1,start:9,up:12,down:13,left:14,right:15};
  const fbApply=r=>{const p=psFb.pad,i=r&&BI[r.b];if(!p||i==null)return;const set=d=>{p.buttons[i]={pressed:d,touched:d,value:d?1:0};p.timestamp=performance.now()};
    set(!!r.d);clearTimeout(psFb.rel[i]);if(r.d&&i>=12)psFb.rel[i]=setTimeout(()=>set(false),260);
    if(r.d&&S.slowPoll){clearTimeout(S.bgPoll);S.slowPoll=false;requestAnimationFrame(BS.gamepad.poll)}};
  api.onPadFallbackButton&&api.onPadFallbackButton(r=>{if(!psFb.on||!r||BI[r.b]==null)return;if(psFb.pad){fbApply(r);return}

    psFb.q.push(r);if(psFb.q.length>12)psFb.q.shift();if(psFb.wait)return;
    psFb.wait=setTimeout(()=>{psFb.wait=0;const q=psFb.q;psFb.q=[];if(!psFb.on)return;if(realPads().length){fbOff();return}
      fbPad();q.forEach((x,k)=>setTimeout(()=>fbApply(x),40+k*60))},250)});
}
function padSeeReal(){const L=padSee.list;if(!L.length||L.some(x=>x.style==="xbox"))return null;const kinds=[...new Set(L.map(x=>x.style))];return kinds.length===1?L.find(x=>x.style===kinds[0]):null}
function padStyleOf(id){const i=padInfo(id);if(!i.virtual)return i.style;const r=padSeeReal();return r?r.style:"xbox"}
function padSeeName(id){if(!padInfo(id).virtual)return "";const r=padSeeReal();if(!r)return "";const n=(PAD_MODELS[r.vendor]||{})[r.product]||(PAD_MODELS[r.vendor]||{})["*"]||"Controller";return n+" (through Steam / DS4Windows)"}
function padStyleChanged(){BS.applyUi.applyConfirm(S.confirmPref);renderHints();updateSkipText();sendShelfInfo();try{if(S.mode==="inspect")BS.reader.renderIspHints()}catch{}try{dispatchEvent(new Event("bs-padstyle"))}catch{}}
function padName_(id){return padSeeName(id)||padInfo(id).name}
window.BS_padName=()=>S.padName?padName_(S.padName):"";
window.BS_padStyleOf=padStyleOf;
function padStatus(gp){if(!document.hasFocus())return;
  const id=gp?gp.id:"";if(id===S.padSeen)return;const was=S.padSeen;S.padSeen=id;renderHints.sig="";renderHints();const el=$("padStat");if(el){el.classList.toggle("on",!!gp);el.title=gp?padName_(id):"No controller"}
  if(was===null)return;
  if(gp){if(!ANDROID)S.padPrime=performance.now()+1500; BS.overlays.toast(`${padName_(id)} connected`);BS.audio.rumble(.4,.4,120);try{api.log&&api.log(`controller: ${id} (${gp.mapping||"no mapping"}, ${gp.buttons.length} buttons) → ${padName_(id)}, ${padStyleOf(id)} prompts`)}catch{}}else{BS.overlays.toast("Controller disconnected");if(S.inputMode==="pad"){setInput("kbd");renderHints.sig="";renderHints()}}}
function sendShelfInfo(){try{if(!api.shelfInfo)return;const n=S.allShelves.filter(s=>s.kind!=="home").reduce((a,s)=>a+(s.games?s.games.length:0),0);api.shelfInfo({summary:`${n} games · ${S.allShelves.filter(s=>s.kind!=="home").length} shelves`,glyphs:glyphStyle(),swap:PADMAP.swap})}catch(e){}}
S.preMenuMode="browse";;
api.onShelfMenuRequest&&api.onShelfMenuRequest(()=>{if(S.mode==="browse"||S.mode==="details"){BS.qm.qmClose(true);api.openShelfMenu()}});
api.onShelfMenu&&api.onShelfMenu(d=>{
  if(d&&d.open){if(S.mode==="homemenu")return;BS.pickers.uiCrumb("Home menu opened (from "+S.mode+")");BS.qm.qmClose(true);BS.notes.closeDetails(true);S.preMenuMode=S.mode;S.mode="homemenu";play_("open");return}
  if(S.mode==="homemenu")S.mode=S.preMenuMode==="details"?"browse":S.preMenuMode;
  const a=d&&d.action;
  if(a==="shelfhome"){const i=S.shelves.indexOf(BS.library.HOME);if(i>=0&&i!==S.sysIdx)BS.nav.setSystem(i);else if(i<0)BS.overlays.toast("Play something or ♥ a game to fill your Home shelf")}
  if(a==="museum"||a==="settings")BS.qm.qmClose(true);
  if(a==="museum")BS.museumUi.openMuseum();else if(a==="settings")Setup.open();else play_("back");
});
addEventListener("keyup",e=>{if(S.mode==="homemenu"&&api.shelfMenuKey)api.shelfMenuKey(e.key,false)});
addEventListener("keydown",e=>{
  if(S.mode==="homemenu"){if(!e.repeat||/Arrow/.test(e.key))api.shelfMenuKey(e.key,true);e.preventDefault();return}
  if(S.mode==="setup"){Setup.key(e);return}
  if(S.mode==="launch"&&(e.key==="ArrowLeft"||e.key==="ArrowRight")){setInput("kbd");if(!e.repeat&&BS.launch.launchFactStep(e.key==="ArrowRight"?1:-1)){e.preventDefault();e.stopImmediatePropagation()}return}
  if(S.mode==="sort"){setInput("kbd");if(BS.home.sortKey(e.key))e.preventDefault();return}
  if(S.mode==="build"){setInput("kbd");if(BS.pickers.bpKey(e.key))e.preventDefault();return}
  if(S.mode==="cover"){setInput("kbd");if(BS.pickers.cpKey(e.key))e.preventDefault();return}
  if((e.key==="-"||e.key==="_"||e.key==="="||e.key==="+")&&S.mode!=="inspect"&&S.mode!=="museum"){BS.home.setVol(BS.home.curVol()+(e.key==="-"||e.key==="_"?-.05:.05),true);play_("tick",{dir:1});e.preventDefault();return}
  if(S.mode==="inspect"){BS.reader.inspectKey(e);return}
  if(S.mode==="museum"&&S.musFind.open){const a=document.activeElement,typing=a&&a.tagName==="INPUT"&&S.musFind.el.contains(a);if(e.key==="Escape"){e.preventDefault();if(typing)a.blur();else if(!(window.BlackstoneIA&&BlackstoneIA.back&&BlackstoneIA.back()))BS.museumRoom.musFindClose();return}if(typing)return;if(e.key==="PageDown"||e.key==="PageUp"){e.preventDefault();BS.museumRoom.musFindScroll((e.key==="PageDown"?1:-1)*innerHeight*.5);return}if(e.key==="Tab"){e.preventDefault();BS.museumRoom.musFindSection(e.shiftKey?-1:1);return}const m={ArrowUp:"up",ArrowDown:"down",ArrowLeft:"left",ArrowRight:"right",Backspace:"back"}[e.key];if(m){e.preventDefault();BS.museumRoom.musFindKey(m)}return}
  if(S.mode==="museum"&&BS.museumRoom.rdr.open){setInput("kbd");if(BS.museumRoom.rdrKey(e))e.preventDefault();return}
  if(S.mode==="museum"&&S.musFit.open){e.preventDefault();setInput("kbd");const m={ArrowUp:"up",ArrowDown:"down",ArrowLeft:"left",ArrowRight:"right",Enter:"ok"," ":"ok",Escape:"back",Backspace:"back",Tab:"back",x:"back",X:"back",f:"back",F:"back"}[e.key];if(m&&!e.repeat||m&&/Arrow/.test(e.key))BS.museumRoom.musFitKey(m);return}

  if(S.mode==="museum"&&BS.tv.tvS.guide){e.preventDefault();setInput("kbd");const k=e.key;if(k==="ArrowDown")BS.tv.tvGuideMove(1);else if(k==="ArrowUp")BS.tv.tvGuideMove(-1);else if(k==="PageDown")BS.tv.tvGuideMove(8);else if(k==="PageUp")BS.tv.tvGuideMove(-8);
    else if(e.repeat)return;else if(k==="ArrowRight"||k==="e"||k==="E"||(k==="Tab"&&!e.shiftKey))BS.tv.tvGuideTab(1);else if(k==="ArrowLeft"||k==="q"||k==="Q"||k==="Tab")BS.tv.tvGuideTab(-1);else if(k==="Enter"||k===" ")BS.tv.tvGuidePick();else if(k==="f"||k==="F"||k==="x"||k==="X")BS.tv.tvGuideFav();else if(k==="Escape"||k==="Backspace"||k==="t"||k==="T")BS.tv.tvGuideClose();return}
  if(S.mode==="museum"&&(e.key==="t"||e.key==="T")&&!e.repeat&&(BS.museumUi.musHand().tv||BS.museumUi.musHand().held||BS.tv.tvSelWide()&&!S.musRoom.open)){e.preventDefault();setInput("kbd");BS.tv.museumY();return}
  if(S.mode==="museum"&&(e.key==="p"||e.key==="P")&&!e.repeat&&BS.museumUi.musHand().fan&&!S.musRoom.open){e.preventDefault();setInput("kbd");BS.tv.museumY();return}
  if(S.mode==="museum"&&BS.museumRoom.musAdd.open){e.preventDefault();setInput("kbd");const m={ArrowUp:"up",ArrowDown:"down",ArrowRight:"ok",Enter:"ok"," ":"ok",Escape:"back",Backspace:"back"}[e.key];if(m&&!e.repeat)BS.museumRoom.musAddKey(m);return}
  if(S.mode==="museum"&&(e.key==="Tab"||S.musRoom.open)){e.preventDefault();setInput("kbd");if(e.key==="Tab"){S.musRoom.open?BS.museumRoom.musRoomClose():BS.museumRoom.musRoomOpen();return}const m={ArrowUp:"up",ArrowDown:"down",ArrowLeft:"left",ArrowRight:"right",Enter:"ok"," ":"ok",Escape:"back",Backspace:"back"}[e.key];if(m)BS.museumRoom.musRoomKey(m);return}
  if(S.mode==="museum"&&BS.museumUi.musReading()&&/^Arrow/.test(e.key)){setInput("kbd");const k=e.key;if(k==="ArrowLeft")Museum.turnPage(-1);else if(k==="ArrowRight")Museum.turnPage(1);else if(k==="ArrowUp")Museum.readerZoom(1);else Museum.readerZoom(-1);BS.museumUi.renderMusHints();e.preventDefault();return}
  if(S.mode==="museum"){const k=e.key;setInput("kbd");if(k==="ArrowLeft")Museum.isHolding()?Museum.turn(-90,0):Museum.move(-1,0);else if(k==="ArrowRight")Museum.isHolding()?Museum.turn(90,0):Museum.move(1,0);else if(k==="ArrowUp"){if(BS.museumUi.musHand().held||BS.museumUi.musHand().libHeld)Museum.zoomHand(1); else if(!e.repeat)Museum.move(0,-1)}else if(k==="ArrowDown"){if(BS.museumUi.musHand().held||BS.museumUi.musHand().libHeld)Museum.zoomHand(-1);else if(!e.repeat)Museum.move(0,1)}else if(k==="q"||k==="Q"||k==="PageUp")Museum.jump(-10);else if(k==="e"||k==="E"||k==="PageDown")Museum.jump(10);else if(k==="l"||k==="L"){if(!e.repeat)BS.tv.museumLight()}else if(k==="p"||k==="P"||k===" "||k==="x"||k==="X"){if(!e.repeat)BS.museumUi.museumX()}else if(k==="r"||k==="R"){if(!e.repeat)BS.museumUi.museumX()}else if((k==="w"||k==="W")&&BS.museumUi.musReading()){Museum.readerPan(-.25)}else if((k==="s"||k==="S")&&BS.museumUi.musReading()){Museum.readerPan(.25)}else if(/^[wasdWASD]$/.test(k)&&BS.museumUi.musHand().held){const q=k.toLowerCase();Museum.panHand(q==="a"?-.08:q==="d"?.08:0,q==="w"?.08:q==="s"?-.08:0)}else if(k==="Enter"){if(!e.repeat){if(BS.tv.musHoldable())BS.tv.musHoldBegin();else BS.museumUi.museumActivate()}}else if(k==="Escape"||k==="Backspace"||k==="m"||k==="M"){if(!e.repeat)BS.attract.museumBack()}else return;e.preventDefault();return}

  if(S.mode==="customize"){const k=e.key,pn=$("customize"),dir={ArrowUp:"up",ArrowDown:"down",ArrowLeft:"left",ArrowRight:"right"}[k];setInput("kbd");
    if(dir){if(!BS.overlays.padNav(pn,dir)&&(k==="ArrowUp"||k==="ArrowDown"))BS.overlays.panelScroll(pn,k==="ArrowDown"?1:-1)}
    else if(k==="q"||k==="Q"||k==="PageUp"){if(!e.repeat)BS.qm.custStep(-1)}else if(k==="e"||k==="E"||k==="PageDown"){if(!e.repeat)BS.qm.custStep(1)}
    else if(k==="Enter"||k===" "){if(!e.repeat&&!BS.overlays.padActivate(pn)&&document.activeElement&&pn.contains(document.activeElement))document.activeElement.click()}
    else if(k==="Escape"||k==="Backspace"||k==="t"||k==="T"){if(!e.repeat&&!((k==="Escape"||k==="Backspace")&&BS.customize.czClosePick()))BS.qm.closeCustomize()}else if(k==="F11")BS.qm.bsF11();else return;e.preventDefault();return}
  if(S.mode==="note"){e.preventDefault();setInput("kbd");BS.notes.noteKeys();const k=e.key;
    if(BS.notes.NOTE.body&&/^(ArrowUp|ArrowDown|PageUp|PageDown|Home|End)$/.test(k)){const pg=BS.notes.NOTE.body.clientHeight*.85;BS.notes.noteScroll(k==="ArrowUp"?-80:k==="ArrowDown"?80:k==="PageUp"?-pg:k==="PageDown"?pg:k==="Home"?-1e6:1e6,/^Page/.test(k));return}
    if(e.repeat)return;if(k==="ArrowLeft"||k==="ArrowUp"||(k==="Tab"&&e.shiftKey))BS.notes.noteMove(-1);else if(k==="ArrowRight"||k==="ArrowDown"||k==="Tab")BS.notes.noteMove(1);else if(k==="Enter"||k===" ")BS.notes.notePick();else if(k==="Escape"||k==="Backspace")BS.notes.noteClose();return}
  if(S.mode==="achv"){const k=e.key;setInput("kbd");if(k==="q"||k==="Q"||(k==="Tab"&&e.shiftKey)){e.preventDefault();BS.ach.achTab(-1)}else if(k==="e"||k==="E"||k==="Tab"){e.preventDefault();BS.ach.achTab(1)}else if(k==="s"||k==="S"){if(!e.repeat)BS.ach.achSortStep()}else if(k==="ArrowDown")BS.ach.achMove(1);else if(k==="ArrowUp")BS.ach.achMove(-1);else if(k==="ArrowRight")BS.ach.achSide(1);else if(k==="ArrowLeft")BS.ach.achSide(-1);else if(k==="Escape"||k==="Backspace"||k==="Enter"){if(!e.repeat)BS.ach.closeAchievements()}else return;e.preventDefault();return}

  if(S.mode==="details"&&!$("dMenu").hidden){const dir={ArrowUp:"up",ArrowDown:"down",ArrowLeft:"left",ArrowRight:"right"}[e.key]; if(dir){e.preventDefault();setInput("kbd");BS.overlays.padNav($("dMenu"),dir);return}if(e.key==="Enter"||e.key===" "){e.preventDefault();if(!e.repeat&&!BS.overlays.padActivate($("dMenu"))&&document.activeElement&&$("dMenu").contains(document.activeElement))document.activeElement.click();return}}
  const k=e.key;let handled=true;setInput("kbd");

  if((k==="ArrowRight"||k==="ArrowLeft")&&e.repeat&&S.scrollCfg.kbd){const now=performance.now();if(now-S.kbdMoveAt<S.scrollCfg.kbd){e.preventDefault();return}S.kbdMoveAt=now}
  if(k==="ArrowRight")BS.nav.move(1);else if(k==="ArrowLeft")BS.nav.move(-1);
  else if(k==="ArrowUp"){if(!e.repeat)BS.nav.sysStep(-1)}else if(k==="ArrowDown"){if(!e.repeat)BS.nav.sysStep(1)}
  else if(S.mode==="details"&&(k==="q"||k==="Q"||k==="e"||k==="E")){if(!e.repeat){BS.preview.dMenuClose(true);BS.preview.dTab(k==="q"||k==="Q"?-1:1)}}
  else if(k==="q"||k==="Q"||k==="PageUp")BS.nav.skip(-1);else if(k==="e"||k==="E"||k==="PageDown")BS.nav.skip(1);
  else if(k==="z"||k==="Z")BS.nav.letter(-1);else if(k==="c"||k==="C")BS.nav.letter(1);
  else if(k==="f"||k==="F"){if(!e.repeat)BS.nav.flip()}
  else if(k==="i"||k==="I"){if(!e.repeat)(S.mode==="details"?BS.notes.closeDetails():BS.details.openDetails())}
  else if((k==="t"||k==="T")&&S.mode==="details"){if(!e.repeat)BS.overlays.openTrailer()}
  else if((k==="["||k==="]")&&S.mode==="details"&&!$("dShots").hidden)BS.overlays.showShot(S.shotSel+(k==="]"?1:-1));
  else if(k==="v"||k==="V"){if(!e.repeat)BS.inspect.openInspect()}
  else if(k==="r"||k==="R"){if(!e.repeat)BS.shuffle.shuffle()}
  else if(k==="h"||k==="H"){if(!e.repeat&&(S.mode==="browse"||S.mode==="details"))BS.home.toggleFav()}
  else if(k==="m"||k==="M"){if(!e.repeat)BS.museumUi.openMuseum()}
  else if(k==="o"||k==="O"){if(!e.repeat&&(S.mode==="browse"||S.mode==="details"))BS.launch.openEmulator()}
  else if(k==="g"||k==="G"){if(!e.repeat)BS.home.openSort()}
  else if(k==="Home"||k==="p"||k==="P"){if(e.repeat){}else if((S.mode==="browse"||S.mode==="details")&&api.openShelfMenu&&S.cfgInfo&&S.cfgInfo.config.ui.homeMenu!==false)api.openShelfMenu();else if(k==="Home"&&(S.mode==="browse"||S.mode==="details"))BS.nav.go(0)}
  else if(k==="s"||k==="S"){if(!e.repeat&&(S.mode==="browse"||S.mode==="details"))Setup.open()}
  else if(k==="t"||k==="T"){if(!e.repeat)BS.qm.toggleCustomize()}
  else if(k==="F11"){BS.qm.bsF11()}
  else if(k==="Enter"){
    if(!e.repeat&&S.gameConfirm){const f=document.activeElement;if(f&&S.gameConfirm.el.contains(f))f.click();else S.gameConfirm.ok();return}
    if(!e.repeat&&S.uninstallCard){const f=document.activeElement;if(f&&S.uninstallCard.el.contains(f))f.click();else S.uninstallCard.ok();return}
    if(S.mode==="details"&&!e.repeat){const a=document.activeElement;if(a&&a.tagName==="BUTTON"&&a.closest&&a.closest("#details")){e.preventDefault();a.click();return}e.preventDefault();const p=$("dPlay");if(p)p.click();return}
    const inPanel=e.target&&e.target.closest&&e.target.closest(".details button,.settings button,.settings input");
    if(e.repeat){}else if(inPanel&&S.mode!=="browse")handled=false;else{if(document.activeElement&&document.activeElement.blur)document.activeElement.blur();BS.launch.primary()}
  }
  else if(k==="Escape"||k==="Backspace")BS.launch.back();
  else if(k==="End"){if(S.mode==="browse"||S.mode==="details")BS.nav.go(S.slots.length-1)}
  else handled=false;
  if(handled)e.preventDefault();
});
BS.padui={DPAD_KEYS,HINTS,ICO_DIM,ICO_INK,NT_MAP,PAD_HINTS,PAD_MODELS,PAD_STYLE,PS_WORD,XB_COL,XB_MAP,btnWord,detailsY,detailsYLab,glyph,glyphStyle,icoBumper,icoDpad,icoMenu,icoStick,icoTrigger,icoView,icon,inDet,notDet,ntFace,okWord,padInfo,padName_,padSee,padSeeAsk,padSeeName,padSeeReal,padStatus,padStyleChanged,padStyleOf,padWord,psFb,renderHints,rerollWord,sendShelfInfo,setButtons,setInput,showPad,updateSkipText,xbFace};
})();
