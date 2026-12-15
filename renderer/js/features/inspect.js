(function(){
"use strict";
const BS=window.BS,S=BS.S;
const {$,ANDROID,STYLE,api,app,curGame,pickShelf}=BS.core;
const isp={state:0,rx:-8,ry:24,tx:-8,ty:24,fl:0,tf:0,sy0:0,last:0,raf:0,drag:null,zoom:1,tz:1,px:0,py:0,tpx:0,tpy:0,tok:0,held:null,wd:0};
function slotPose(s){if(!s||!s.el||!s.el.isConnected||!s.img)return null;const f=s.img.parentElement,r=f&&f.getBoundingClientRect();if(!r||r.width<10||r.height<10)return null;
  const ang=e=>{try{const t=getComputedStyle(e).transform;if(!t||t==="none")return 0;const m=new DOMMatrix(t);return Math.atan2(m.m31,m.m11)*180/Math.PI}catch{return 0}};
  return {x:r.left+r.width/2,y:r.top+r.height/2,h:r.height,ry:ang(s.el)+ang(s.box)}}
function relight(e){if(!e||!e.classList.contains("lift"))return;e.classList.add("glowfade");e.classList.remove("lift");clearTimeout(e._gl);e._gl=setTimeout(()=>e.classList.remove("glowfade"),450)}
function unhold(e,fade){if(!e)return;if(!e.classList.contains("held")){relight(e);return}if(fade){e.classList.add("unhold");clearTimeout(e._uh);e._uh=setTimeout(()=>e.classList.remove("unhold"),260)}e.classList.remove("held");relight(e)}
async function openInspect(){BS.pickers.uiCrumb("Inspect");
  const g=curGame(),s=pickShelf();if(!g||g.kind!=="rom"||BS.nav.sysBusy()||(S.mode!=="browse"&&S.mode!=="details"))return;
  if(window.BS_LOAD&&!(window.Inspect3D&&Inspect3D.available())){try{await window.BS_LOAD.threeD()}catch{}}
  S.detailsBack=S.mode==="details"?g:null;BS.notes.closeDetails(true);S.mode="inspect";clearTimeout(isp.wd);const tok=++isp.tok;
  const el=$("inspect"),style=STYLE[s.id]||STYLE.media,m=BS.insert.MEDIA[s.id]||BS.insert.MEDIA.wii;
  const ch=Math.min(innerHeight*.58,innerWidth*.34/style.ratio),cw=ch*style.ratio;
  el.style.setProperty("--ch",ch+"px");el.style.setProperty("--cw",cw+"px");el.style.setProperty("--t",(cw*Math.max(.06,style.depth*.7))+"px");el.style.setProperty("--disc",(cw*m.size)+"px");
  el.style.setProperty("--case",style.caseColor);el.style.setProperty("--case-in",style.caseSide);el.style.setProperty("--case-side",style.caseSide);el.style.setProperty("--accent",style.glow);
  el.classList.remove("open","out","cart","umd","floppy");if(m.kind!=="disc")el.classList.add(m.kind);if(m.form)el.classList.add(m.form);
  const front=BS.art.frontUrl(g);
  const sp=$("ispSpine");if(g.art&&g.art.spine){sp.hidden=false;sp.src=g.art.spine}else{sp.hidden=true;sp.removeAttribute("src")}
  $("ispSpineText").textContent=g.title;
  $("ispDiscTop").style.backgroundImage=`url("${(g.art&&g.art.disc)||front}")`;
  BS.artcache.tinyBlur((g.art&&(g.art.hero||g.art.front))||front,d=>{el.querySelector(".ins-bg img").src=d||""});
  $("ispTitle").textContent=g.title;
  isp.state=0;isp.fl=isp.tf=0;isp.rx=-8;isp.ry=-14;isp.tx=-6;isp.ty=16;isp.zoom=.88;isp.tz=.88;isp.px=isp.py=isp.tpx=isp.tpy=0;isp.last=performance.now();

  let gl=false;
  try{if(window.Inspect3D&&Inspect3D.available()){
    const th=S.themes[s.id]||{};
    const from=slotPose(S.slots[S.sel]),hs=S.slots[S.sel];if(from&&hs&&hs.el){clearTimeout(hs.el._gl);hs.el.classList.add("glowfade","lift")}

    const onStart=()=>{if(isp.tok!==tok||S.mode!=="inspect")return;if(hs&&hs.el){hs.el.classList.remove("unhold");hs.el.classList.add("held");isp.held=hs}app.classList.add("inspecting");el.classList.add("on")};
    el.classList.add("gl");gl=Inspect3D.open({from,where:from?()=>slotPose(hs):null,standIn:from&&hs.img,standInSpine:from&&hs.el&&hs.el.querySelector(".spine-img"),onStart, sys:s.id,pack:style.pack||null,rc:style.rc||.04,ratio:style.ratio,depth:style.depth,caseColor:style.caseColor,caseSide:style.caseSide,spineInk:style.spineInk,edge:style.edge||0,wrap:!!style.wrap,title:g.title,kind:m.kind,form:m.form||"",size:m.size,

      front:BS.art.thumb(front,1536),back:g.art&&g.art.back?BS.art.thumb(g.art.back,1536):null,spine:g.art&&g.art.spine?BS.art.thumb(g.art.spine,1536):null,disc:g.art&&g.art.disc?BS.art.thumb(g.art.disc,1024):null,manual:BS.reader.manualCover(g)?BS.art.thumb(BS.reader.manualCover(g),2048):null,modelUrl:th.media||null,modelOpts:th.mediaOpts||null});
  }}catch(err){gl=false;console.warn("3D inspect failed",err);api.log&&api.log("3D inspect failed: "+(err&&err.stack||err))}

  if(!gl){$("ispFront").src=front;$("ispManual").src=BS.reader.rdSrc(BS.reader.manualCover(g)||front);$("ispBack").src=BS.art.backUrl(g)}else["ispFront","ispManual","ispBack"].forEach(id=>$(id).removeAttribute("src"));
  if(gl&&!(g.art&&g.art.manual&&g.art.manual.length)&&g.kind==="rom"&&Inspect3D.setManual)BS.reader.makeBooklet(g).then(u=>{if(u&&u[0]&&curGame()===g&&isp.tok===tok&&S.mode==="inspect")Inspect3D.setManual(u[0])},()=>{});
  el.classList.toggle("gl",gl);

  BS.shelf.mounted().forEach(o=>{if(o!==S.slots[S.sel]||!gl)unhold(o.el,true)});
  if(!gl)el.classList.add("on");el.setAttribute("aria-hidden","false");BS.reader.renderIspHints();BS.audio.sfx.flip();
  cancelAnimationFrame(isp.raf);isp.lt=0;isp.raf=requestAnimationFrame(ispLoop);
}
S.detailsBack=null;;
function detailsReturn(){const g=S.detailsBack;S.detailsBack=null;if(g&&S.mode==="browse"&&!BS.qm.qm.open&&!BS.nav.sysBusy()&&curGame()===g)BS.details.openDetails()}
function closeInspect(){


  if(BS.reader.rd.open){BS.reader.rd.open=false;if(window.Inspect3D)Inspect3D.setPaused(false);$("inspect").classList.remove("reading");$("reader").classList.remove("on");$("reader").setAttribute("aria-hidden","true")}
  if(S.holdT){cancelAnimationFrame(S.holdT);S.holdT=null;$("ispHold").classList.remove("on");$("ispHoldBar").style.width="0%"}
  const el=$("inspect");el.classList.remove("on");el.setAttribute("aria-hidden","true");cancelAnimationFrame(isp.raf);app.classList.remove("inspecting");


  const hs=isp.held,sl=S.slots,at=S.sel;isp.held=null;
  const tgt=()=>S.slots===sl&&S.sel===at&&(S.mode==="browse"||S.mode==="details")&&!document.hidden?slotPose(hs):null;
  const done=fade=>{if(hs&&hs.el&&!(S.mode==="inspect"&&S.slots[S.sel]===hs))unhold(hs.el,fade)};
  if(S.mode==="inspect")S.mode="browse";
  if(window.Inspect3D&&Inspect3D.isActive())Inspect3D.leave(tgt,done);else done(true);

  clearTimeout(isp.wd);const wd=()=>{if(S.mode==="inspect")return;if(window.Inspect3D&&Inspect3D.busy&&Inspect3D.busy()){isp.wd=setTimeout(wd,400);return}BS.shelf.mounted().forEach(o=>unhold(o.el,true))};isp.wd=setTimeout(wd,1200);
  setTimeout(()=>{if(S.mode==="inspect")return;el.classList.remove("open","out")},320);
}
function ispLoop(t){
  const dt=t-(isp.lt||t-16.667);isp.lt=t;

  const idle=t-isp.last>2600,spin=ispSpins();

  const ty=idle&&!spin?isp.ty+Math.sin(t/1700)*9:isp.ty, tx=idle?isp.tx+Math.sin(t/2300)*3:isp.tx;

  const big=Math.abs(ty-isp.ry)>60;const k=BS.artcache.easeK(isp.stick&&ISP_STICK_EASE?ISP_STICK_EASE:big?ISP_EASE[0]:ISP_EASE[1],dt),k2=BS.artcache.easeK(.1,dt);
  isp.rx+=(tx-isp.rx)*k;isp.ry+=(ty-isp.ry)*k;
  isp.zoom+=(isp.tz-isp.zoom)*k2;isp.px+=(isp.tpx-isp.px)*k2;isp.py+=(isp.tpy-isp.py)*k2;isp.fl+=(isp.tf-isp.fl)*k;
  if(window.Inspect3D&&Inspect3D.isActive())Inspect3D.setPose(isp.rx,isp.ry,isp.zoom,isp.px,isp.py,t-isp.last<1200||!!isp.drag,isp.fl,isp.sy0);
  else if(spin){


    const z="calc(var(--cw)*.3)";
    $("ispRot").style.transform=`translate3d(${isp.px.toFixed(1)}px,${isp.py.toFixed(1)}px,0) scale(${isp.zoom.toFixed(3)}) translateZ(${z}) rotateX(${isp.rx.toFixed(2)}deg) rotateY(${(isp.fl+isp.ry-isp.sy0).toFixed(2)}deg) translateZ(calc(var(--cw)*-.3))`;
  }else $("ispRot").style.transform=`translate3d(${isp.px.toFixed(1)}px,${isp.py.toFixed(1)}px,0) scale(${isp.zoom.toFixed(3)}) rotateX(${isp.rx.toFixed(2)}deg) rotateY(${isp.ry.toFixed(2)}deg)`;
  isp.raf=requestAnimationFrame(ispLoop);
}
const ISP_PAD=ANDROID?2.3:4.8,ISP_EASE=[.09,.16],ISP_STICK_EASE=ANDROID?0:.4;
function ispSnap(){if(!ispSpins())isp.ty=Math.round(isp.ty/90)*90;if(Math.abs(isp.tx)<14)isp.tx=Math.sign(isp.tx)*6;isp.last=performance.now()}
function ispTurn(dx,dy,raw){const z=raw?1:Math.max(1,isp.tz),lim=ispSpins()?85:50;isp.ty+=dx/z;isp.tx=Math.max(-lim,Math.min(lim,isp.tx+dy/z));isp.last=performance.now()}
function ispZoom(d,analog){const f=analog?Math.pow(1+.022*Math.abs(d),typeof analog==="number"?analog:1):1.12; isp.tz=Math.max(.88,Math.min(2.6,d>0?isp.tz*f:isp.tz/f));if(d<0&&isp.tz<=.9){isp.tz=.88;isp.tpx=0;isp.tpy=0}isp.last=performance.now()}
function ispSpins(){return isp.state===2&&!$("inspect").classList.contains("cart")}
function ispFlip(){if(ispSpins()){isp.tf=isp.tf?0:180;isp.last=performance.now()}else ispTurn(180,0,true)}
function ispPan(dx,dy){if(isp.tz<=1)return;const lim=innerWidth*.35*(isp.tz-1);isp.tpx=Math.max(-lim,Math.min(lim,isp.tpx+dx));isp.tpy=Math.max(-lim,Math.min(lim,isp.tpy+dy));isp.last=performance.now()}
BS.inspect={ISP_EASE,ISP_PAD,ISP_STICK_EASE,closeInspect,detailsReturn,isp,ispFlip,ispLoop,ispPan,ispSnap,ispSpins,ispTurn,ispZoom,openInspect,relight,slotPose,unhold};
})();
