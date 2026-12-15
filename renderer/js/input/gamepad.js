(function(){
"use strict";
const BS=window.BS,S=BS.S;
const {$,ANDROID,PADMAP,api,cur,play_,safe}=BS.core;
const prevBtn={};
S.held={dir:0,t0:0,tl:0};
S.padSpinActive=false;
S.padName="";
S.quitHoldAt=0;
S.comboCool=0;
S.padPrime=0;;
const padsPrimed=new Set();
const COMBO_BTNS={"start+back":[8,9],"lb+rb+start":[4,5,9],"l3+r3":[10,11],"back+b":[8,1]};
const comboMemo={src:null,sw:null,out:null};
const tapAt={};
function tap(gp,i,t,fn){const p=!!(gp.buttons[i]&&gp.buttons[i].pressed);if(p&&!prevBtn[i])tapAt[i]=t;if(!p&&prevBtn[i]){if(tapAt[i]&&t-tapAt[i]<450&&!S.quitHoldAt&&t-S.comboCool>600){BS.padui.setInput("pad");fn()}tapAt[i]=0}prevBtn[i]=p}
const trigRest={};
function trig(gp){let lt=0,rt=0;const b6=gp.buttons[6],b7=gp.buttons[7];
  if(b6)lt=b6.value>0?b6.value:(b6.pressed?1:0);if(b7)rt=b7.value>0?b7.value:(b7.pressed?1:0);
  if(!lt&&!rt&&gp.mapping!=="standard"&&gp.axes.length>=6){const ax=gp.axes;for(let i=2;i<ax.length;i++){const k=gp.index+":"+i;if(trigRest[k]==null)trigRest[k]=ax[i];if(trigRest[k]<-.9){const v=(ax[i]+1)/2;if(v>.05){if(i%2===0&&!lt)lt=v;else if(!rt)rt=v}}}}
  return{lt,rt}}
function edge(gp,i,fn){const p=!!(gp.buttons[i]&&gp.buttons[i].pressed);if(p&&!prevBtn[i]){BS.padui.setInput("pad");fn()}prevBtn[i]=p}
S.bgPoll=0;
S.pollOff=false;;
function pollResume(){if(!S.pollOff)return;S.pollOff=false;setTimeout(()=>poll(performance.now()),0)}
addEventListener("focus",pollResume);
const fw={prev:0,hz:[],ref:0,moves:0,slow:0,worst:0,at:0};
function frameWatch(t){const gap=t-fw.prev;fw.prev=t;if(gap<=0||gap>250)return;
  if(fw.hz.length<120){fw.hz.push(gap);if(fw.hz.length===120){const a=fw.hz.slice().sort((x,y)=>x-y);fw.ref=a[60]}return}
  if(S.mode!=="browse"||!window.BS_BUSY())return;fw.moves++;if(gap>fw.ref*1.7){fw.slow++;fw.worst=Math.max(fw.worst,gap)}
  if(fw.slow&&t-fw.at>60000&&fw.moves>200){fw.at=t;const fx=window.ThemeFx&&ThemeFx._state();
    api.log&&api.log(`shelf smoothness: ${fw.slow} slow of ${fw.moves} frames while moving (worst ${Math.round(fw.worst)} ms, refresh ~${Math.round(1000/fw.ref)} Hz, ${innerWidth}x${innerHeight} @${devicePixelRatio}x, theme canvas ${fx?fx.W+"x"+fx.H:"-"}, ${document.body.classList.contains("fx")?"effects on":"effects off"})`);fw.slow=fw.moves=fw.worst=0}}
const SMOOTH_OFF={halo:".sel-halo{display:none!important}",haloBlur:".sel-halo{filter:none!important}",reflect:"*{-webkit-box-reflect:none!important}",selShadow:".slot.sel .f-front,.slot.sel .f-back{box-shadow:none!important}",glare:".glare,.f-front::after,.f-back::after{display:none!important}",dim:".dim{display:none!important}",bg:".bg-layer{display:none!important}",canvas:".theme-canvas{display:none!important}",vignette:".vignette{display:none!important}",blur:"*{backdrop-filter:none!important;-webkit-backdrop-filter:none!important}"};
function holdInput(){S.dimSwallowPad=true;S.keySwallow=true}
async function smoothTest(){
  api.log&&api.log(`smoothness test: asked (screen: ${S.mode}${smoothTest.on?", already running":""})`);
  if(smoothTest.on||S.mode!=="browse"||!cur())return false;smoothTest.on=true;



  const near=n=>()=>S.slots.forEach((x,k)=>{if(x&&x.el)x.el.style.visibility=Math.abs(k-S.sel)>n?"hidden":""}),unnear=()=>S.slots.forEach(x=>{if(x&&x.el)x.el.style.visibility=""});
  const wasFull=Math.abs(innerHeight-screen.height)<4&&Math.abs(innerWidth-screen.width)<4; if(api.winMode)await api.winMode("full").catch(()=>{});


  const still_=()=>document.body.classList.add("bs-still");
  const V=ANDROID?[["standing still","",null,null,true],["scrolling, a step at a time","",null,null],["scrolling fast, held","",null,null,false,true],
    ["fast, backdrop paused","",still_,null,false,true],["fast, 4 cases each side","",near(4),null,false,true],["fast, flat cases",".slot,.box{transform-style:flat!important}",null,null,false,true]]:
    [["full screen, standing still","",null,"full",true],["full screen, scrolling","",null,"full"],["full screen, flat cases",".slot,.box{transform-style:flat!important}",null,"full"],
    ["maximized window, standing still","",null,"max",true],["maximized window, scrolling","",null,"max"],["half-size window, standing still","",null,"half",true],["half-size window, scrolling","",null,"half"],
    ["full screen again, standing still","",null,"full",true],["full screen again, scrolling","",null,"full"]];
  const css=document.createElement("style");document.head.append(css);
  const ban=document.createElement("div");ban.style.cssText="position:fixed;left:50%;top:18px;transform:translateX(-50%);z-index:99;padding:6px 14px;border-radius:999px;background:rgba(0,0,0,.72);color:#fff;font:600 14px/1.3 'Mona Sans',system-ui,sans-serif;pointer-events:none";document.body.append(ban);
  smoothTest.stop=false;
  const wait=ms=>new Promise(r=>setTimeout(r,ms)),gaps=[];let sampling=false,prev=0;
  const loop=t=>{if(sampling&&prev)gaps.push(t-prev);prev=t;if(smoothTest.on)requestAnimationFrame(loop)};requestAnimationFrame(loop);
  const sample=async(ms,scroll,fast)=>{gaps.length=0;prev=0;sampling=true;const t0=performance.now();let dir=1,n=0;
    while(performance.now()-t0<ms&&!smoothTest.stop){if(scroll){BS.nav.move(dir);if(++n%(fast?24:8)===0)dir=-dir;if(sample.fn)sample.fn()}S.lastInputAt=performance.now();if(ANDROID&&window.BS_METER)BS_METER.input();await wait(fast?85:scroll?120:100)}
    sampling=false;return gaps.slice()};
  const stat=(g,ref)=>{const a=g.slice().sort((x,y)=>x-y),avg=a.reduce((x,y)=>x+y,0)/Math.max(1,a.length);return{fps:Math.round(1000/avg),slow:Math.round(100*a.filter(x=>x>ref*1.5).length/Math.max(1,a.length)),p95:+(a[Math.floor(a.length*.95)]||0).toFixed(1),worst:Math.round(a[a.length-1]||0)}};
  const res=[];
  try{
    ban.textContent="Smoothness test: measuring the screen… (any button stops it)";await wait(500);
    const idle=(await sample(1200,false)).sort((x,y)=>x-y),ref=idle[Math.floor(idle.length/2)]||16.7;
    const fx=window.ThemeFx&&ThemeFx._state(),pf=window.Perf?Perf.get():{},gpu=(window.Perf&&Perf.detect().gpu)||"";
    api.log&&api.log(`smoothness test: start · refresh ~${Math.round(1000/ref)} Hz · window ${innerWidth}x${innerHeight} @${devicePixelRatio}x (${Math.round(innerWidth*devicePixelRatio)}x${Math.round(innerHeight*devicePixelRatio)} px) · performance ${pf.level||"?"}${pf.auto?" (auto)":""} · effects ${document.body.classList.contains("fx")?"on":"off"} · theme ${(document.body.className.match(/theme-(\w+)/)||[])[1]||"?"} · background ${BS.theme.bgMode()} · theme canvas ${fx?fx.W+"x"+fx.H:"-"} · ${S.slots.length} cases · GPU ${gpu.slice(0,90)}`);
    let wm="full";for(let i=0;i<V.length&&!smoothTest.stop;i++){const [name,rule,fn,mode,still,fast]=V[i];css.textContent=rule;unnear();if(ANDROID)document.body.classList.remove("bs-still");sample.fn=fn||null;if(fn)fn();
      if(mode&&mode!==wm&&api.winMode){wm=mode;ban.textContent=`Smoothness test: switching to a ${mode==="full"?"full-screen":mode==="max"?"maximized":"half-size"} window…`;await api.winMode(mode).catch(()=>{});await wait(1800)}ban.textContent=`Smoothness test ${i+1} of ${V.length}: ${name} (any button stops it)`;await wait(500);if(smoothTest.stop)break;
      const r=stat(await sample(ANDROID?4000:3000,!still,fast),ref);res.push({name,...r});api.log&&api.log(`smoothness test: ${name.padEnd(34)} ${innerWidth*devicePixelRatio|0}x${innerHeight*devicePixelRatio|0} px · ${String(r.fps).padStart(3)} fps · ${String(r.slow).padStart(2)}% slow frames · 95% within ${r.p95} ms · worst ${r.worst} ms`)}
    if(smoothTest.stop)api.log&&api.log("smoothness test: stopped early");
  }finally{smoothTest.on=false;css.remove();ban.remove();unnear();if(ANDROID)document.body.classList.remove("bs-still");if(api.winMode)api.winMode(wasFull?"full":"max").catch(()=>{})}
  if(ANDROID&&res.length)smoothCard(res,smoothTest.stop);else BS.overlays.toast(smoothTest.stop?"Smoothness test stopped":"Smoothness test done: the results are in the log");return res}
function smoothCard(res,stopped){const el=document.createElement("div");el.id="smoothCard";const esc=BS.qm.qsEsc;
  const word=r=>r.slow<=3&&r.worst<60?["Smooth","ok"]:r.slow<=10?["A little uneven","meh"]:["Stutters","bad"];
  el.innerHTML=`<div class="sc-box"><b>Smoothness test${stopped?" (stopped early)":""}</b><small>${esc(String(Math.round(innerWidth*devicePixelRatio)))} × ${esc(String(Math.round(innerHeight*devicePixelRatio)))} · ${esc((window.Perf&&Perf.get().level)||"")}</small>
    ${res.map(r=>{const [w,c]=word(r);return `<div class="sc-row"><span>${esc(r.name)}</span><em class="${c}">${w}</em><i>${r.fps} fps · ${r.slow}% slow · worst ${r.worst} ms</i></div>`}).join("")}
    <small>Saved in the log too · press any button to close</small></div>`;
  document.body.appendChild(el);const t0=S.lastInputAt,shut=()=>{clearInterval(iv);el.remove()};
  const iv=setInterval(()=>{if(S.lastInputAt>t0+50||performance.now()-t0>60000)shut()},300);el.addEventListener("pointerdown",shut)}
S.pollLast=-1e9;
S.padF=1;;
S.slowPoll=false;;
function anyPad(){let L=null;try{L=navigator.getGamepads?navigator.getGamepads():null}catch{}if(!L)return false;for(let i=0;i<L.length;i++)if(L[i])return true;return false}
addEventListener("gamepadconnected",()=>{if(S.slowPoll){clearTimeout(S.bgPoll);S.slowPoll=false;requestAnimationFrame(poll)}});
function poll(t){
  if(S.mode==="launch"&&document.body.classList.contains("aside")){clearTimeout(S.bgPoll);S.pollOff=true;return}


  if(S.mode==="launch"||document.hidden||(ANDROID&&window.BS_METER&&BS_METER.idle()&&!window.BS_BUSY())){clearTimeout(S.bgPoll);S.bgPoll=setTimeout(()=>poll(performance.now()),33)}



  else if(ANDROID&&S.mode==="browse"&&!BS.qm.qm.open){clearTimeout(S.bgPoll);S.bgPoll=setTimeout(()=>poll(performance.now()),16)}



  else if(!ANDROID&&!anyPad()&&!(window.BS_BUSY&&BS_BUSY())){clearTimeout(S.bgPoll);S.slowPoll=true;S.bgPoll=setTimeout(()=>{S.slowPoll=false;poll(performance.now())},100)}


  else if(!ANDROID&&!(window.BS_BUSY&&BS_BUSY())&&performance.now()-Math.max(S.lastInputAt,S.padActAt)>3000){clearTimeout(S.bgPoll);S.bgPoll=setTimeout(()=>poll(performance.now()),33)}
  else{requestAnimationFrame(poll);frameWatch(t)}

  if(t-S.pollLast<6.5)return;S.padF=Math.min(3,Math.max(.25,(t-S.pollLast)/16.667));S.pollLast=t;
  try{pollBody(t)}catch(e){console.warn("input",e)}
}
const padUse=new Map();
S.padIdx=-1;
S.padActAt=-1e9;;
function activePad(){const L=safe(()=>navigator.getGamepads()),n=L?L.length:0,now=performance.now();let best=null,bt=-1,cur=null;
  for(let j=0;j<=n;j++){const p=j<n?L[j]:S.wmPad;if(!p||!p.connected||(p!==S.wmPad&&WM_RAW.test(p.id)))continue;
    let h=0;const b=p.buttons,ax=p.axes;for(let i=0;i<b.length;i++){const on=!!(b[i]&&b[i].pressed);if(on)S.padActAt=now;h=(Math.imul(h,31)+(on?1:2))|0}
    if(ax){const std=p.mapping==="standard";for(let i=0;i<ax.length;i++){const a=ax[i],q=Math.abs(a)<.3?0:Math.round(a*4);if(q&&std&&i<4)S.padActAt=now;h=(Math.imul(h,31)+q+9)|0}}
    let o=padUse.get(p.index);if(!o||o.id!==p.id){o={id:p.id,sig:h,at:0};padUse.set(p.index,o)}else if(o.sig!==h){o.sig=h;o.at=now;S.padActAt=now;if(window.BS_METER)BS_METER.input()}
    if(p.index===S.padIdx)cur=p;if(o.at>bt){bt=o.at;best=p}}
  if(cur&&best!==cur&&padUse.get(cur.index).at>=bt)best=cur;
  if(best)S.padIdx=best.index;if(padUse.size>16)padUse.clear();return best}
window.BS_activePad=activePad;
const WM_RAW=/057e\D{0,12}(0306|0330)/i, WM_CLICK='button,a,.slot,.tab,[role="button"],.qm-opt,.bp-row,.hint,.sp-opt,select,input';
S.wmPad=null;;
const wmHand={el:null,seenAt:0,over:null,rumbleAt:0};
function wmButtons(b,hold){const on=k=>!!(b&k),B=new Array(17).fill(false),up=on(0x800),dn=on(0x400),lf=on(0x100),rt=on(0x200);

  if(hold==="sideways"){B[14]=up;B[15]=dn;B[13]=lf;B[12]=rt;B[1]=on(0x1);B[0]=on(0x2);B[2]=on(0x8);B[3]=on(0x4)}
  else{B[12]=up;B[13]=dn;B[14]=lf;B[15]=rt;B[1]=on(0x8);B[0]=on(0x4);B[2]=on(0x2);B[3]=on(0x1)}
  B[4]=on(0x10);B[5]=on(0x1000);B[16]=on(0x80);return B.map(p=>({pressed:p,touched:p,value:p?1:0}))}
function wmHandEl(){if(wmHand.el)return wmHand.el;const el=document.createElement("div");el.id="wmHand";el.setAttribute("aria-hidden","true");
  el.innerHTML='<svg viewBox="0 0 64 64"><path d="M22 6c3.3 0 6 2.7 6 6v17.5l2-.4V24c0-3 2.4-5.3 5.3-5.3S40.6 21 40.6 24v5.6l1.6-.2v-1.6c0-2.9 2.4-5.2 5.3-5.2s5.2 2.3 5.2 5.2v3.6l.8-.1c2.9-.4 5.5 1.9 5.5 4.8V44c0 8.8-7.2 16-16 16H34c-5.5 0-10.6-2.7-13.6-7.3L9.6 36.4c-1.6-2.4-1-5.6 1.4-7.2 2.2-1.5 5.1-1.1 6.8.9L16 30V12c0-3.3 2.7-6 6-6z"/></svg>';
  document.body.appendChild(el);wmHand.el=el;return el}
api.onWiimote&&api.onWiimote(d=>{
  if(!d||d.b==null){if(d&&d.on===false){S.wmPad=null;if(wmHand.el)wmHand.el.classList.remove("on")}return}
  S.wmPad={id:"Nintendo Wii Remote (Vendor: 057e Product: 0306)",index:90,connected:true,mapping:"standard",axes:[0,0,0,0],buttons:wmButtons(d.b,d.hold),timestamp:performance.now()};
  const el=wmHandEl();
  if(d.seen&&d.x>=0){wmHand.seenAt=performance.now();el.style.transform=`translate3d(${Math.round(d.x*innerWidth)}px,${Math.round(d.y*innerHeight)}px,0)`;el.classList.add("on")}
  else el.classList.remove("on");
});
addEventListener("pointerover",e=>{if(!wmHand.el||!wmHand.el.classList.contains("on")||performance.now()-wmHand.seenAt>200)return;const c=e.target&&e.target.closest?e.target.closest(WM_CLICK):null;if(c===wmHand.over)return;wmHand.over=c;
  if(c&&!c.disabled&&performance.now()-wmHand.rumbleAt>90){wmHand.rumbleAt=performance.now();api.wmRumble&&api.wmRumble(22)}},true);
addEventListener("pointerdown",()=>{if(wmHand.el&&wmHand.el.classList.contains("on"))wmHand.el.classList.add("press")},true);
addEventListener("pointerup",()=>{if(wmHand.el)wmHand.el.classList.remove("press")},true);
function pollBody(t){
  let gp=activePad();
  BS.padui.padStatus(gp);if(S.mode==="homemenu")return;
  if((window.BS_PICK&&BS_PICK.isOpen())||(window.BS_THEMES&&BS_THEMES.isOpen())){if(gp)for(let i=0;i<gp.buttons.length;i++)prevBtn[i]=!!(gp.buttons[i]&&gp.buttons[i].pressed);return}

  if(gp&&document.hasFocus()&&BS.applyUi.dimPad(BS.applyUi.viewOf(gp),t))return;


  if(gp&&window.BS_MODAL){const vg=BS.applyUi.viewOf(gp);if(BS_MODAL(vg,t)){for(let i=0;i<vg.buttons.length;i++)prevBtn[i]=!!(vg.buttons[i]&&vg.buttons[i].pressed);prevBtn.v=prevBtn.h=true;S.held.dir=0;return}}

  if(gp&&window.BS_TOUR&&BS_TOUR.on()){const vg=BS.applyUi.viewOf(gp);if(document.hasFocus()){if(vg.buttons.some(b=>b&&b.pressed))BS.padui.setInput("pad");BS_TOUR.pad(vg,t)}for(let i=0;i<vg.buttons.length;i++)prevBtn[i]=!!(vg.buttons[i]&&vg.buttons[i].pressed);prevBtn.v=prevBtn.h=true;S.held.dir=0;return}

  if(gp&&window.BS_FIND&&BS_FIND.isOpen()){const vg=BS.applyUi.viewOf(gp);if(document.hasFocus()){if(vg.buttons.some(b=>b&&b.pressed))BS.padui.setInput("pad");BS_FIND.pad(vg,t)}for(let i=0;i<vg.buttons.length;i++)prevBtn[i]=!!(vg.buttons[i]&&vg.buttons[i].pressed);prevBtn.v=prevBtn.h=true;prevBtn.b8At=prevBtn.b9At=prevBtn.b10At=Infinity;S.held.dir=0;return}
  gp=BS.applyUi.viewOf(gp);
  if(smoothTest.on){if(gp&&gp.buttons.some(b=>b&&b.pressed)){smoothTest.stop=true;S.dimSwallowPad=true}return}
  if(gp&&(document.hasFocus()||S.mode==="launch")){
    const padSwitch=gp.id!==S.padName;if(gp.id!==S.padName||BS.padui.padSee.ver!==S.padSeeVer){if(!ANDROID&&!padsPrimed.has(gp.id)){padsPrimed.add(gp.id);S.padPrime=t+1500}S.padName=gp.id;S.padSeeVer=BS.padui.padSee.ver;const st=BS.padui.padStyleOf(gp.id);if(st!==S.padStyle){S.padStyle=st;BS.padui.padStyleChanged()}else BS.padui.sendShelfInfo()}
    const B=i=>!!(gp.buttons[i]&&gp.buttons[i].pressed),ax=gp.axes||[];



    if(t<S.padPrime){for(const i of [8,9,16]){prevBtn[i]=B(i);tapAt[i]=0}prevBtn.b8At=B(8)?Infinity:0;prevBtn.b9At=B(9)?Infinity:0}

    if(padSwitch){for(let i=0;i<gp.buttons.length;i++)prevBtn[i]=B(i);for(const k in tapAt)tapAt[k]=0;prevBtn.v=prevBtn.h=true;prevBtn.b8At=B(8)?Infinity:0;prevBtn.b9At=B(9)?Infinity:0;S.held.dir=0}
    const h=(B(15)||ax[0]>.55)?1:(B(14)||ax[0]<-.55)?-1:0;
    const v=(B(13)||ax[1]>.7)?1:(B(12)||ax[1]<-.7)?-1:0;

    const combo0=COMBO_BTNS[(S.cfgInfo&&S.cfgInfo.config.ui.quitComboKeys)||"l3+r3"]||COMBO_BTNS["l3+r3"];

    if(comboMemo.src!==combo0||comboMemo.sw!==PADMAP.swap){comboMemo.src=combo0;comboMemo.sw=PADMAP.swap;comboMemo.out=PADMAP.swap?combo0.map(i=>i===0?1:i===1?0:i):combo0}
    const combo=comboMemo.out;
    if(S.cfgInfo&&S.cfgInfo.config.ui.quitCombo!==false&&combo.every(B)&&(S.mode==="browse"||S.mode==="details"||S.mode==="inspect")){
      if(!S.quitHoldAt)S.quitHoldAt=t;const p=Math.min(1,(t-S.quitHoldAt)/1400);$("quitHold").classList.add("on");$("quitBar").style.width=(p*100)+"%";
      if(p>=1){S.quitHoldAt=0;$("quitHold").classList.remove("on");BS.audio.sfx.back();api.quit("quit combo held on the shelf: "+((S.cfgInfo&&S.cfgInfo.config.ui.quitComboKeys)||"l3+r3"));return}
      combo.forEach(i=>prevBtn[i]=true);return;
    }else if(S.quitHoldAt){S.quitHoldAt=0;S.comboCool=t;$("quitHold").classList.remove("on");$("quitBar").style.width="0%"}


    if(!ANDROID)edge(gp,16,()=>{if((S.mode==="browse"||S.mode==="details")&&api.openShelfMenu&&S.cfgInfo&&S.cfgInfo.config.ui.homeMenu!==false){BS.qm.qmClose(true);api.openShelfMenu()}});
    if(S.mode==="cover"){
      if(h&&!prevBtn.h){BS.padui.setInput("pad");BS.pickers.cpMove(h,0)}if(v&&!prevBtn.v){BS.padui.setInput("pad");BS.pickers.cpMove(0,v)}prevBtn.v=!!v;prevBtn.h=!!h;
      edge(gp,0,()=>BS.pickers.cpChoose());edge(gp,1,()=>{BS.pickers.cpDone();BS.audio.sfx.back()});return;
    }
    if(S.mode==="build"){
      if(v&&!prevBtn.v){BS.padui.setInput("pad");BS.pickers.bpMove(v)}prevBtn.v=!!v;prevBtn.h=!!h;
      edge(gp,0,()=>BS.pickers.bpChoose());edge(gp,1,()=>BS.pickers.bpDone(""));return;
    }
    if(S.mode==="shot"){if(h&&!prevBtn.h){BS.padui.setInput("pad");BS.overlays.svStep(h)}prevBtn.h=!!h;prevBtn.v=!!v;edge(gp,4,()=>{BS.padui.setInput("pad");BS.overlays.svStep(-1)});edge(gp,5,()=>{BS.padui.setInput("pad");BS.overlays.svStep(1)});edge(gp,1,()=>{BS.padui.setInput("pad");BS.overlays.svClose()});edge(gp,0,()=>{BS.padui.setInput("pad");BS.overlays.svClose()});return}
    if(S.mode==="note"){if(BS.notes.NOTE.body){const ry=Math.abs(ax[3]||0)>.25?ax[3]:0,sy=v+ry*1.4;if(sy){BS.padui.setInput("pad");BS.notes.noteScroll(sy*16)}}
      if(h&&!prevBtn.h){BS.padui.setInput("pad");BS.notes.noteMove(h)}prevBtn.h=!!h;prevBtn.v=!!v;edge(gp,0,()=>BS.notes.notePick());edge(gp,1,()=>BS.notes.noteClose());return}
    if(S.mode==="sort"){
      if(h&&!prevBtn.h){BS.padui.setInput("pad");BS.home.sortStep(h)}if(v&&!prevBtn.v){BS.padui.setInput("pad");S.spRow=1-S.spRow;play_("tick",{dir:v});BS.home.renderSort()}prevBtn.v=!!v;prevBtn.h=!!h;
      edge(gp,0,()=>BS.home.closeSort());edge(gp,1,()=>BS.home.closeSort());edge(gp,9,()=>BS.home.closeSort());edge(gp,4,()=>{BS.home.closeSort();BS.nav.letter(-1)});edge(gp,5,()=>{BS.home.closeSort();BS.nav.letter(1)});return;
    }
    if(S.mode==="launch"){if(h&&!prevBtn.h){BS.padui.setInput("pad");BS.launch.launchFactStep(h>0?1:-1)}prevBtn.h=!!h;prevBtn.v=!!v;edge(gp,1,()=>BS.launch.back());return}
    if(S.mode==="achv"){
      if(v&&!prevBtn.v){BS.padui.setInput("pad");BS.ach.achMove(v)}if(h&&!prevBtn.h){BS.padui.setInput("pad");BS.ach.achSide(h)}prevBtn.v=!!v;prevBtn.h=!!h;
      const ry2=ax[3]||0;if(Math.abs(ry2)>.5&&t-(prevBtn.achT||0)>140){prevBtn.achT=t;BS.ach.achMove(ry2>0?1:-1)}
      edge(gp,4,()=>BS.ach.achTab(-1));edge(gp,5,()=>BS.ach.achTab(1));edge(gp,3,()=>{BS.padui.setInput("pad");BS.ach.achSortStep()});edge(gp,1,()=>BS.ach.closeAchievements());edge(gp,0,()=>BS.ach.closeAchievements());return;
    }
    const padActive=gp.buttons.some(b=>b&&b.pressed)||ax.some(a=>Math.abs(a)>.2);
    if(S.gameConfirm||S.uninstallCard){if(padActive)BS.padui.setInput("pad");const C=S.gameConfirm||S.uninstallCard,els=[...C.el.querySelectorAll("button")].filter(b=>!b.disabled),hd=h||v,a=document.activeElement,cf=a&&C.el.contains(a)?a:C.el.querySelector(".pad-focus");if(hd&&!prevBtn.hd&&els.length){const i=els.indexOf(cf),j=i<0?0:(i+hd+els.length)%els.length;els.forEach(b=>b.classList.remove("pad-focus"));els[j].classList.add("pad-focus");try{els[j].focus({preventScroll:true})}catch{}play_("tick",{dir:hd})}prevBtn.hd=!!hd;prevBtn.h=!!h;prevBtn.v=!!v;if(performance.now()>=C.at){edge(gp,0,()=>{const f=C.el.querySelector(".pad-focus");if(f)f.click();else C.ok()});edge(gp,1,()=>C.no())}else{prevBtn[0]=B(0);prevBtn[1]=B(1)}return}
    if(S.mode==="museum"){if(padActive)BS.padui.setInput("pad");BS.attract.museumPad(gp,t,B,ax);return}
    if(BS.qm.qm.open&&(S.mode==="browse"||S.mode==="details")){if(padActive)BS.padui.setInput("pad");const v=(B(13)||ax[1]>.6)?1:(B(12)||ax[1]<-.6)?-1:0,h=(B(15)||ax[0]>.6)?1:(B(14)||ax[0]<-.6)?-1:0;if(v){if(!prevBtn.qv){BS.qm.qmMove(v);prevBtn.qvT=t+380}else if(t>prevBtn.qvT){BS.qm.qmMove(v);prevBtn.qvT=t+120}}prevBtn.qv=!!v;if(h){if(!prevBtn.qh){BS.qm.qmSide(h);prevBtn.qhT=t+380}else if(t>prevBtn.qhT){BS.qm.qmSide(h);prevBtn.qhT=t+110}}prevBtn.qh=!!h;if(prevBtn[0]&&!B(0))BS.qm.qsHoldStop(); edge(gp,0,()=>BS.qm.qmPick());edge(gp,1,()=>BS.qm.qmBack());edge(gp,9,()=>BS.qm.qmClose());edge(gp,8,()=>BS.qm.qmClose());edge(gp,4,()=>BS.qm.qsThemeStep(-1));edge(gp,5,()=>BS.qm.qsThemeStep(1)); return}
    if(S.mode==="inspect"){
      if(padActive)BS.padui.setInput("pad");
      const lx=ax[0]||0,ly=ax[1]||0,rx2=ax[2]||0,ry2=ax[3]||0;
      const sx=Math.abs(rx2)>.15?rx2:Math.abs(lx)>.15?lx:0, sy=Math.abs(ry2)>.15?ry2:Math.abs(ly)>.15?ly:0;
      if(BS.reader.rd.open){edge(gp,3,()=>BS.reader.wrongManual());edge(gp,4,()=>BS.reader.rdTurn(-1));edge(gp,5,()=>BS.reader.rdTurn(1));edge(gp,14,()=>BS.reader.rdTurn(-1));edge(gp,15,()=>BS.reader.rdTurn(1));const hs=ax[0]>.55?1:ax[0]<-.55?-1:0;if(hs&&!prevBtn.hs)BS.reader.rdTurn(hs);prevBtn.hs=!!hs;edge(gp,0,()=>BS.reader.rdTurn(1));edge(gp,1,()=>BS.reader.fixOn()?BS.reader.fixCancel():BS.reader.closeReader());edge(gp,2,()=>BS.reader.fixOn()?BS.reader.repairManual():BS.reader.rdPages(!BS.reader.rd.one));

        {const {lt,rt}=trig(gp),zi=rt>.5,zo=lt>.5;if(zi&&!prevBtn.rdZi)BS.reader.rdStep(1);if(zo&&!prevBtn.rdZo)BS.reader.rdStep(-1);prevBtn.rdZi=zi;prevBtn.rdZo=zo;
          if(BS.reader.rd.z>1){const mx=Math.abs(rx2)>.15?rx2:0,my=Math.abs(ry2)>.15?ry2:Math.abs(ly)>.3?ly:0,dp=(B(12)?-1:0)+(B(13)?1:0),k=18*S.padF;
            if(mx||my||dp)BS.reader.rdPan(-mx*Math.abs(mx)*k*1.4,-(my*Math.abs(my)+dp*.6)*k*1.4)}}
        prevBtn.v=!!v;prevBtn.h=!!h;return}
      const {lt,rt}=trig(gp);if(rt>.08)BS.inspect.ispZoom(rt,S.padF);if(lt>.08)BS.inspect.ispZoom(-lt,S.padF);

      if(BS.inspect.isp.tz>1){
        if(Math.abs(lx)>.15||Math.abs(ly)>.15)BS.inspect.ispPan(lx*Math.abs(lx)*3.2*BS.inspect.isp.tz*S.padF,ly*Math.abs(ly)*3.2*BS.inspect.isp.tz*S.padF);
        if(Math.abs(rx2)>.15||Math.abs(ry2)>.15)BS.inspect.ispTurn(rx2*Math.abs(rx2)*1.15*BS.inspect.ISP_PAD*S.padF,-ry2*Math.abs(ry2)*.9*BS.inspect.ISP_PAD*S.padF,ANDROID);
      }else if(sx||sy)BS.inspect.ispTurn(sx*Math.abs(sx)*1.15*BS.inspect.ISP_PAD*S.padF,-sy*Math.abs(sy)*.9*BS.inspect.ISP_PAD*S.padF,ANDROID);
      if((sx||sy)&&BS.inspect.isp.tz<=1)BS.inspect.isp.stick=true;else if(BS.inspect.isp.stick){BS.inspect.isp.stick=false;BS.inspect.ispSnap()}

      edge(gp,14,()=>{BS.inspect.ispTurn(-90,0,true);BS.inspect.ispSnap()});edge(gp,15,()=>{BS.inspect.ispTurn(90,0,true);BS.inspect.ispSnap()});if(B(12))BS.inspect.ispTurn(0,1.1*BS.inspect.ISP_PAD*S.padF,ANDROID);if(B(13))BS.inspect.ispTurn(0,-1.1*BS.inspect.ISP_PAD*S.padF,ANDROID);
      if(BS.inspect.isp.state===2){if(B(0)&&!S.holdT&&!prevBtn[0])BS.reader.holdBegin();else if(!B(0)&&prevBtn[0]&&S.holdT)BS.reader.holdEnd(false);prevBtn[0]=B(0)} else edge(gp,0,()=>BS.reader.ispAdvance());edge(gp,1,()=>BS.reader.ispBack());edge(gp,2,()=>{if(BS.inspect.isp.state>=1)BS.reader.openReader()});edge(gp,3,()=>BS.inspect.ispFlip());tap(gp,11,t,()=>{BS.inspect.closeInspect();BS.inspect.detailsReturn()});tap(gp,10,t,()=>{BS.inspect.closeInspect();BS.inspect.detailsReturn()});
      prevBtn.v=!!v;prevBtn.h=!!h;
    }else if(S.mode==="setup"){
      if(v&&!prevBtn.v)Setup.pad(v>0?"down":"up");if(h&&!prevBtn.h)Setup.pad(h>0?"right":"left");prevBtn.v=!!v;prevBtn.h=!!h;
      edge(gp,0,()=>Setup.pad(PADMAP.swap?"back":"ok"));edge(gp,1,()=>Setup.pad(PADMAP.swap?"ok":"back")); edge(gp,9,()=>Setup.pad("back"));

      if(B(9))prevBtn.b9At=Infinity;if(B(8))prevBtn.b8At=Infinity;
      {const ry=ax[3]||0;if(Math.abs(ry)>.2&&Setup.scroll)Setup.scroll(ry*Math.abs(ry)*28*S.padF)}
    }else{

      const panel=S.mode==="details"?($("dMenu").hidden?$("details"):$("dMenu")):S.mode==="customize"?$("customize"):null;
      if(panel){S.held.dir=0;


        let hh=h,vv=v;if(hh&&vv){if(Math.abs(ax[0]||0)>=Math.abs(ax[1]||0))vv=0;else hh=0}
        const pd=hh?(hh>0?"right":"left"):vv?(vv>0?"down":"up"):null;


        const step=d=>{if(S.mode==="details"&&panel.id==="details"&&(d==="left"||d==="right")&&document.activeElement===$("dTrailer")&&$("dTrailer").classList.contains("pad-focus")){BS.preview.boxVolStep(d==="right"?1:-1);return}
          if(!BS.overlays.padNav(panel,d)&&(d==="up"||d==="down"))BS.overlays.panelScroll(panel,d==="down"?1:-1)};
        if(pd){BS.padui.setInput("pad");if(pd!==prevBtn.pd){prevBtn.pd=pd;prevBtn.pdT=t+380;step(pd)}else if(t>prevBtn.pdT){prevBtn.pdT=t+130;step(pd)}}else prevBtn.pd=null;

        {const ry=Math.abs(ax[3]||0)>.22?(ax[3]||0):Math.abs(ax[5]||0)>.22?(ax[5]||0):(ax[1]||0);if(Math.abs(ry)>.22){BS.padui.setInput("pad");panel.scrollTop+=ry*Math.abs(ry)*26*S.padF}}if(S.mode==="customize"){edge(gp,4,()=>BS.qm.custStep(-1));edge(gp,5,()=>BS.qm.custStep(1))}}
      else{
      if(h){BS.padui.setInput("pad");if(h!==S.held.dir){S.held={dir:h,t0:t,tl:t};BS.nav.move(h)}else{const f=S.scrollCfg.f,since=t-S.held.t0,gap=(since>1400*f?45:since>700*f?75:110)*f;if(since>320*f&&t-S.held.tl>gap){S.held.tl=t;BS.nav.move(h)}}}else S.held.dir=0;
      if(v&&!prevBtn.v){BS.padui.setInput("pad");BS.nav.sysStep(v)}
      }
      prevBtn.v=!!v;prevBtn.h=!!h;
      edge(gp,0,()=>{if(!(panel&&BS.overlays.padActivate(panel)))BS.launch.primary()});edge(gp,1,()=>BS.launch.back());edge(gp,2,()=>{if(S.undoHide&&(S.mode==="browse"||S.mode==="details")){S.undoHide();return}S.mode==="details"?BS.notes.closeDetails():BS.details.openDetails()});
      if(S.mode==="details"){

        const hasTr=!$("dTrailer").hidden,hasAch=BS.ach.achReady();
        if(B(3)&&!prevBtn[3])S.yAt=t;
        if(B(3)&&S.yAt&&hasTr&&hasAch&&t-S.yAt>520){S.yAt=0;BS.padui.setInput("pad");BS.padui.detailsY(true)}
        if(!B(3)&&prevBtn[3]&&S.yAt){S.yAt=0;BS.padui.setInput("pad");BS.padui.detailsY()}
        prevBtn[3]=B(3);
        edge(gp,4,()=>{BS.padui.setInput("pad");BS.preview.dMenuClose(true);BS.preview.dTab(-1)});edge(gp,5,()=>{BS.padui.setInput("pad");BS.preview.dMenuClose(true);BS.preview.dTab(1)});

        if(document.activeElement===$("dTrailer")){edge(gp,6,()=>{BS.padui.setInput("pad");BS.preview.boxVolStep(-1)});edge(gp,7,()=>{BS.padui.setInput("pad");BS.preview.boxVolStep(1)})}else{prevBtn[6]=B(6);prevBtn[7]=B(7)}
      }else{

        if(B(3)&&!prevBtn[3])S.yAt=t;
        if(B(3)&&S.yAt&&t-S.yAt>520){S.yAt=0;BS.padui.setInput("pad");BS.home.toggleFav()}
        if(!B(3)&&prevBtn[3]&&S.yAt){S.yAt=0;BS.padui.setInput("pad");BS.nav.flip()}
        prevBtn[3]=B(3);
      }
      tap(gp,9,t,()=>{if(S.mode==="browse"||S.mode==="details")BS.qm.qmOpen()});if(B(9)&&!prevBtn.b9At)prevBtn.b9At=t;if(B(9)&&prevBtn.b9At&&t-prevBtn.b9At>650){prevBtn.b9At=0;tapAt[9]=0;BS.padui.setInput("pad");BS.home.openSort()}if(!B(9))prevBtn.b9At=0;tap(gp,11,t,()=>BS.inspect.openInspect());

      if(B(10)&&B(11))prevBtn.b10At=Infinity;else if(B(10)&&!prevBtn.b10At)prevBtn.b10At=t;if(B(10)&&prevBtn.b10At&&t-prevBtn.b10At>600&&S.mode==="browse"&&window.BS_FIND){prevBtn.b10At=Infinity;tapAt[10]=0;BS.padui.setInput("pad");BS_FIND.open("pad")}if(!B(10))prevBtn.b10At=0;
      tap(gp,10,t,()=>BS.shuffle.shuffle());tap(gp,8,t,()=>{if(S.mode==="customize")BS.qm.closeCustomize();else if(!ANDROID&&S.mode==="browse")BS.details.openDetails();else if(!ANDROID&&S.mode==="details")BS.notes.closeDetails();else if(S.mode==="browse"||S.mode==="details")Setup.open()}); if(B(8)&&!prevBtn.b8At)prevBtn.b8At=t;if(B(8)&&prevBtn.b8At&&t-prevBtn.b8At>650){prevBtn.b8At=0;tapAt[8]=0;BS.padui.setInput("pad");BS.museumUi.openMuseum()}if(!B(8))prevBtn.b8At=0;
      edge(gp,4,()=>BS.nav.letter(-1));edge(gp,5,()=>BS.nav.letter(1));edge(gp,6,()=>BS.nav.sysStep(-1));edge(gp,7,()=>BS.nav.sysStep(1));
      const rx=ax[2]||0;

      if(Math.abs(rx)>.2&&S.mode==="browse"&&S.slots[S.sel]){S.padSpinActive=true;S.spinT+=rx*Math.abs(rx)*2.4*S.padF;BS.artcache.spinEase()}
      else if(S.padSpinActive){S.padSpinActive=false;BS.artcache.spinSettle()}
    }
  }
}
function padItems(root){return [...root.querySelectorAll("button,input[type=checkbox],select,a[href],summary")].filter(e=>!e.disabled&&!e.hidden&&e.offsetParent&&e.getClientRects().length&&!e.closest(".dv-snd"))}
[document.documentElement,document.body,document.getElementById("app")].forEach(n=>n&&n.addEventListener("scroll",()=>{if(n.scrollLeft||n.scrollTop){n.scrollLeft=0;n.scrollTop=0}},{passive:true}));
function shotCentre(el){const s=el.parentElement;if(!s)return;const to=Math.max(0,Math.min(s.scrollWidth-s.clientWidth,el.offsetLeft-(s.clientWidth-el.offsetWidth)/2));
  if(Math.abs(to-s.scrollLeft)>1)s.scrollTo({left:to,behavior:document.body.classList.contains("reduce-motion")?"auto":"smooth"})}
function revealIn(el,skip){const shot=!ANDROID&&el.classList&&el.classList.contains("d-shot")&&el.closest(".details.d-one");if(shot)shotCentre(el);
  for(let p=el.parentElement;p&&p!==document.body;p=p.parentElement){if(p===skip)continue;const cs=getComputedStyle(p),sy=/(auto|scroll)/.test(cs.overflowY)&&p.scrollHeight>p.clientHeight,sx=!(shot&&p===el.parentElement)&&/(auto|scroll)/.test(cs.overflowX)&&p.scrollWidth>p.clientWidth;if(!sy&&!sx)continue;
  const r=el.getBoundingClientRect(),q=p.getBoundingClientRect();if(sy){if(r.top<q.top+8)p.scrollTop-=q.top+8-r.top;else if(r.bottom>q.bottom-8)p.scrollTop+=r.bottom-q.bottom+8}if(sx){if(r.left<q.left+8)p.scrollLeft-=q.left+8-r.left;else if(r.right>q.right-8)p.scrollLeft+=r.right-q.right+8}}}
function dGlide(el){if(ANDROID)return;const bar=$("details").querySelector(".d-actions");if(!bar)return;let hl=bar.querySelector(":scope>.d-hl");
  if(!el||el.id==="dPlay"||el.parentNode!==bar||innerWidth<761){ if(hl)hl.classList.remove("on");return}
  if(!hl){hl=document.createElement("i");hl.className="d-hl";hl.setAttribute("aria-hidden","true");bar.prepend(hl)}
  const first=!hl.classList.contains("on");if(first)hl.style.transition="opacity .16s";
  hl.style.width=el.offsetWidth+"px";hl.style.height=el.offsetHeight+"px";hl.style.transform=`translate(${el.offsetLeft}px,${el.offsetTop}px)`;hl.classList.add("on");
  if(first)requestAnimationFrame(()=>{hl.style.transition=""})}
BS.gamepad={COMBO_BTNS,SMOOTH_OFF,WM_CLICK,WM_RAW,activePad,anyPad,comboMemo,dGlide,edge,frameWatch,fw,holdInput,padItems,padUse,padsPrimed,poll,pollBody,pollResume,prevBtn,revealIn,shotCentre,smoothCard,smoothTest,tap,tapAt,trig,trigRest,wmButtons,wmHand,wmHandEl};
})();
