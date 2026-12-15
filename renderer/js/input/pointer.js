(function(){
"use strict";
const BS=window.BS,S=BS.S;
const {$,ANDROID,curGame}=BS.core;
S.wheelAcc=0;
S.wheelT=0;;
addEventListener("wheel",e=>{if(S.mode==="inspect"){e.preventDefault();if(BS.reader.rd.open)BS.reader.rdTurn(e.deltaY>0?1:-1);else BS.inspect.ispZoom(e.deltaY<0?1:-1);return}
  if(S.mode!=="browse"&&S.mode!=="details")return;if(BS.qm.qm.open)return; if(e.target.closest&&e.target.closest(".details,.settings,.setup"))return;e.preventDefault();S.wheelAcc+=Math.abs(e.deltaX)>Math.abs(e.deltaY)?e.deltaX:e.deltaY;const now=performance.now();
  if(Math.abs(S.wheelAcc)>40&&now-S.wheelT>70){BS.nav.move(Math.sign(S.wheelAcc));S.wheelAcc=0;S.wheelT=now}},{passive:false});
S.drag=null;
S.dragMoved=false;;
const slotTap={at:0,i:-1,t:0};
$("scene").addEventListener("pointerdown",e=>{if(S.mode!=="browse")return;const sl=e.target.closest(".slot");S.drag={x:e.clientX,onSel:!!(sl&&S.slots[S.sel]&&sl===S.slots[S.sel].el),last:e.clientX,acc:0,spin0:S.spin} ;S.dragMoved=false});
addEventListener("pointermove",e=>{if(!S.drag)return;const dx=e.clientX-S.drag.x;if(Math.abs(dx)>8)S.dragMoved=true;if(!S.dragMoved)return;
  if(S.drag.onSel){S.spin=S.drag.spin0+dx*.6;S.spinT=S.spin;S.slots[S.sel].box.classList.add("free");BS.artcache.applyRotation()}
  else{S.drag.acc+=e.clientX-S.drag.last;S.drag.last=e.clientX;const step=S.bw*.3;while(Math.abs(S.drag.acc)>step){BS.nav.move(S.drag.acc>0?-1:1);S.drag.acc-=Math.sign(S.drag.acc)*step}}});
addEventListener("pointerup",()=>{if(!S.drag)return;if(S.drag.onSel&&S.dragMoved){S.spinT=S.spin;const wasFlipped=S.flipped;if(!BS.artcache.spinSettle()&&S.flipped!==wasFlipped)BS.audio.sfx.flip()} S.drag=null;setTimeout(()=>S.dragMoved=false,0)});
window.BS_TOUCH=(()=>{let mk=null;
  const settingsOpen=()=>!!(window.Settings&&Settings.isOpen&&Settings.isOpen());
  const screen=()=>window.BS_STUDIO&&BS_STUDIO.isOpen()?"studio":S.mode==="browse"&&!BS.qm.qm.open&&!settingsOpen()?"shelf":S.mode;
  const hswipe=()=>screen()==="shelf"||S.mode==="inspect"||BS.museumRoom.rdr.open||S.mode==="museum"&&!(S.musFind.open||BS.tv.tvS.guide||S.musRoom.open||S.musFit.open);
  function mark(){mk=S.mode==="inspect"?{tx:BS.inspect.isp.tx,ty:BS.inspect.isp.ty}:null}
  function cancel(restore){
    if(BS.inspect.isp.drag){BS.inspect.isp.drag=null;$("inspect").classList.remove("dragging");BS.reader.holdEnd(true);if(restore&&mk&&S.mode==="inspect"){BS.inspect.isp.tx=mk.tx;BS.inspect.isp.ty=mk.ty;BS.inspect.isp.last=performance.now()}}
    if(S.drag){if(S.drag.onSel&&S.dragMoved){S.spinT=S.drag.spin0;BS.artcache.spinSettle()}S.drag=null;S.dragMoved=false}mk=null}


  function zoom(){
    if(S.mode==="inspect"&&!BS.reader.rd.open)return{min:.88,max:2.6,get:()=>BS.inspect.isp.tz,set(z){BS.inspect.isp.tz=Math.max(.88,Math.min(2.6,z));if(BS.inspect.isp.tz<=.9)BS.inspect.isp.tz=.88;BS.inspect.isp.last=performance.now()},
      pan:()=>[BS.inspect.isp.tpx,BS.inspect.isp.tpy],setPan(x,y){const lim=Math.max(0,innerWidth*.35*(BS.inspect.isp.tz-1));BS.inspect.isp.tpx=Math.max(-lim,Math.min(lim,x));BS.inspect.isp.tpy=Math.max(-lim,Math.min(lim,y));BS.inspect.isp.last=performance.now()}};

    if(S.mode==="inspect"&&BS.reader.rd.open)return{min:1,max:4,get:()=>BS.reader.rd.z,set(z){BS.reader.rdFollow();BS.reader.rdZoomTo(z)},
      pan(){const c=BS.reader.rdCentre();return [BS.reader.rd.px+c.cx-innerWidth/2,BS.reader.rd.py+c.cy-innerHeight/2]},
      setPan(x,y){BS.reader.rdFollow();const c=BS.reader.rdCentre();BS.reader.rd.px=x-(c.cx-innerWidth/2);BS.reader.rd.py=y-(c.cy-innerHeight/2);BS.reader.rdClamp();BS.reader.rdApply()}};
    if(BS.museumRoom.rdr.open)return{min:1,max:3,get:()=>BS.museumRoom.rdr.zoom,set(z){z=Math.max(1,Math.min(3,z));BS.museumRoom.rdr.zAt=performance.now();if(Math.abs(z-BS.museumRoom.rdr.zoom)<.005)return;BS.museumRoom.rdr.zoom=z<1.03?1:z;if(BS.museumRoom.rdr.zoom===1)BS.museumRoom.rdr.px=BS.museumRoom.rdr.py=0;BS.museumRoom.rdrClampPan();BS.museumRoom.rdrApply();clearTimeout(S.rdrZoomT);S.rdrZoomT=setTimeout(BS.museumRoom.rdrShow,180)},
      panBy(dx,dy){BS.museumRoom.rdrPan(-dx,-dy)}};
    if(S.mode==="museum"&&window.Museum&&!S.musFind.open&&!BS.tv.tvS.guide&&!S.musRoom.open&&!S.musFit.open){const h=BS.museumUi.musHand();
      if(h.reading)return{ratio:1.3,step(d){Museum.readerZoom(d);BS.museumUi.renderMusHints()},panBy(dx,dy){Museum.readerPan(-dy/innerHeight*1.6)}};
      if(h.held||h.libHeld)return{ratio:1.15,step(d){Museum.zoomHand(d)},panBy(dx,dy){Museum.panHand(-dx/innerWidth*.9,dy/innerHeight*.9)}}}
    return null}


  function back(){const t=document.activeElement||document.body,o={key:"Escape",code:"Escape",keyCode:27,which:27,bubbles:true,cancelable:true};
    S.touchBack=true;try{t.dispatchEvent(new KeyboardEvent("keydown",o));t.dispatchEvent(new KeyboardEvent("keyup",o))}finally{S.touchBack=false}}

  function details(open){if(open){if(S.mode==="browse"&&!BS.qm.qm.open&&curGame()){S.touchBack=true;try{BS.details.openDetails()}finally{S.touchBack=false}return true}return false}
    if(S.mode==="details"&&!settingsOpen()&&$("dMenu").hidden){if([$("details"),document.querySelector("#details .d-body"),document.querySelector("#details .d-pane.on")].some(x=>x&&x.scrollTop>4))return false;BS.launch.back();return true}return false}




  function museum(){if(S.mode!=="museum"||!window.Museum||S.musFind.open||BS.tv.tvS.guide||S.musRoom.open||S.musFit.open)return null;
    return{held:()=>Museum.isHolding(),
      step(h,v){if(Museum.isHolding())return false;Museum.move(h,v);return true},
      turn(dx,dy){if(Museum.isHolding())Museum.turn(dx,dy)},release(){if(Museum.isHolding())Museum.release()},


      tap(x,y){const p=Museum.pickAt&&Museum.pickAt(x,y);
        if(Museum.isHolding()){if(p&&p.held){if(Museum.isHoldingCase()&&!BS.tv.musHoldable())BS.museumUi.museumActivate()}else BS.attract.museumBack();BS.bridge.bsSelectSoon();return}
        if(!p)return;const r=Museum.bottomRow&&Museum.bottomRow();if(!r)return;
        if(p.row!==r.row){Museum.move(0,p.row>r.row?1:-1);return}
        if(p.sel)BS.museumUi.museumActivate();else if(Museum.pickCol(p.col))BS.bridge.bsSelectSoon()}}}
  return{screen,hswipe,mark,cancel,zoom,back: BS.launch.back,museum,details}})();
if(!ANDROID)(()=>{const pts=new Map();let pz=null,raf=0;
  const two=()=>{const v=[...pts.values()];return v.length===2?v:null},dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y),mid=(a,b)=>[(a.x+b.x)/2,(a.y+b.y)/2];
  function apply(){raf=0;const p=pz,v=two();if(!p||!v)return;const d=dist(v[0],v[1]),[mx,my]=mid(v[0],v[1]),tz=p.tz,dmx=mx-p.m[0],dmy=my-p.m[1];
    if(tz.get){const z0=tz.get();tz.set(p.z0*d/p.d0);const r=tz.get()/z0;
      if(tz.pan){const [px,py]=tz.pan(),cx=innerWidth/2,cy=innerHeight/2;tz.setPan(mx-cx-(p.m[0]-cx-px)*r,my-cy-(p.m[1]-cy-py)*r)}else if(tz.panBy&&(dmx||dmy))tz.panBy(dmx,dmy)}
    else{while(d/p.ref>=tz.ratio){tz.step(1);p.ref*=tz.ratio}while(d/p.ref<=1/tz.ratio){tz.step(-1);p.ref/=tz.ratio}if(tz.panBy&&(dmx||dmy))tz.panBy(dmx,dmy)}
    p.m=[mx,my]}
  addEventListener("pointerdown",e=>{if(e.pointerType!=="touch")return;pts.set(e.pointerId,{x:e.clientX,y:e.clientY});const v=two();if(!v||pz)return;
    const tz=BS_TOUCH.zoom&&BS_TOUCH.zoom();if(!tz)return;try{BS_TOUCH.cancel(true)}catch{}
    pz={tz,d0:Math.max(1,dist(v[0],v[1])),ref:Math.max(1,dist(v[0],v[1])),m:mid(v[0],v[1]),z0:tz.get?tz.get():1}},{capture:true,passive:true});
  addEventListener("pointermove",e=>{const q=pts.get(e.pointerId);if(!q)return;q.x=e.clientX;q.y=e.clientY;if(pz&&!raf)raf=requestAnimationFrame(apply)},{capture:true,passive:true});
  const up=e=>{if(!pts.delete(e.pointerId))return;if(pz&&pts.size<2){pz=null;if(raf){cancelAnimationFrame(raf);raf=0}if(BS.reader.rd.open)setTimeout(()=>{if(BS.reader.rd.open)BS.reader.showSpread(false)},200)}};
  addEventListener("pointerup",up,{capture:true,passive:true});addEventListener("pointercancel",up,{capture:true,passive:true});

  const forget=()=>{pts.clear();pz=null};addEventListener("blur",forget);document.addEventListener("visibilitychange",()=>{if(document.hidden)forget()});
  window.BS_PINCH={active:()=>!!pz}})();
BS.pointer={slotTap};
})();
