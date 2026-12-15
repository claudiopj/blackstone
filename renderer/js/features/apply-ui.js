(function(){
"use strict";
const BS=window.BS,S=BS.S;
const {$,PADMAP,SCROLL,api,cur,curGame,isGame,play_,rawItem,reducedMQ}=BS.core;
function applyEffects(){



  const lvl=window.Perf?Perf.get().level:"high";
  S.fxOn=lvl==="high"||lvl==="balanced";
  document.body.classList.toggle("fx",S.fxOn);
  if(cur()){BS.shelf.measure();BS.shelf.layout(true)}
}
const uiNow=()=>(S.cfgInfo&&S.cfgInfo.config.ui)||{};
S.safeScale=1;;
function applySafeArea(p){p=+p;if(!(p>=90&&p<=100))p=100;const s=Math.round(p)/100;if(s===S.safeScale)return;S.safeScale=s;
  const r=document.documentElement.style;r.setProperty("--safe",String(s));r.setProperty("--safe-inv",(1/s).toFixed(5));document.body.classList.toggle("safe-area",s<1)}
function applyReduceMotion(v){S.rmPref=v===true?true:v==="system"?"system":false;const on=S.rmPref===true||(S.rmPref==="system"&&reducedMQ.matches);
  if(on===S.reduceMotion&&document.body.classList.contains("reduce-motion")===on)return;S.reduceMotion=on;document.body.classList.toggle("reduce-motion",on);document.body.classList.toggle("bss-reduce",on);if(window.ThemeFx&&ThemeFx.refresh)ThemeFx.refresh()}
reducedMQ.addEventListener("change",()=>{if(S.rmPref==="system")applyReduceMotion("system")});
setTimeout(()=>{try{api.log&&api.log(`motion: the system's animation effects ${reducedMQ.matches?"off (reduce)":"on"} · Reduce motion ${S.rmPref==="system"?"Follow the system":S.rmPref?"On":"Off"} · ${S.reduceMotion?"toned down":"full effects"}`)}catch{}},4000);
S.confirmPref="auto";;
function applyConfirm(v){S.confirmPref=v||"auto";const sw=S.confirmPref==="b"||(S.confirmPref==="auto"&&S.padStyle==="nintendo");if(sw===PADMAP.swap)return;PADMAP.swap=sw;window.BS_PAD={confirm:sw?1:0,back:sw?0:1};
  {const a=BS.gamepad.prevBtn[0];BS.gamepad.prevBtn[0]=BS.gamepad.prevBtn[1];BS.gamepad.prevBtn[1]=a}
  BS.padui.renderHints.sig="";BS.padui.renderHints();if(S.mode==="inspect")BS.reader.renderIspHints();if(S.mode==="museum")BS.museumUi.renderMusHints();BS.padui.updateSkipText();BS.padui.sendShelfInfo()}
const padView={buttons:[],axes:[],id:"",index:0,mapping:"",connected:true,vibrationActuator:null};
function viewOf(gp){if(!PADMAP.swap||!gp)return gp;const b=padView.buttons,src=gp.buttons,n=src.length;b.length=n;for(let i=0;i<n;i++)b[i]=src[i];if(n>1){b[0]=src[1];b[1]=src[0]}
  padView.axes=gp.axes;padView.id=gp.id;padView.index=gp.index;padView.mapping=gp.mapping;padView.connected=gp.connected;padView.vibrationActuator=gp.vibrationActuator;return padView}
S.sinkId="";;
function sinkFor(){return S.sinkId==="default"?"":S.sinkId}
function applySinkTo(el){try{if(!el||typeof el.setSinkId!=="function")return;const want=sinkFor();if((el.sinkId||"")===want)return;el.setSinkId(want).catch(()=>{if(want)el.setSinkId("").catch(()=>{})})}catch{}}
function applyAudioOut(id){id=typeof id==="string"?id:"";if(id===S.sinkId)return;S.sinkId=id;window.BS_SINK=sinkFor();if(window.Sound&&Sound.setSink)Sound.setSink(sinkFor());applySinkTo($("bootVideo"));applySinkTo($("dVideo"));if(BS.preview.BOX.a)applySinkTo(BS.preview.BOX.a)}
async function audioOutputs(){let list=[];try{list=(await navigator.mediaDevices.enumerateDevices()).filter(d=>d.kind==="audiooutput"&&d.deviceId&&d.deviceId!=="communications")}catch{}
  let n=0;const out=[{id:"default",label:"Default"}];list.forEach(d=>{if(d.deviceId==="default"||out.some(o=>o.id===d.deviceId))return;out.push({id:d.deviceId,label:d.label||("Audio output "+(++n))})});return out}
S.keySwallow=false;
S.dimOn=false;
S.dimAt=performance.now();
S.dimEl=null;
S.dimSwallowPad=false;
S.dimClickUntil=0;
S.dimPausedMuseum=false;;
function dimTouch(){S.dimAt=performance.now()}
function dimAllowed(){if(S.mode==="launch"||S.mode==="boot"||document.hidden||!document.hasFocus())return false;if(S.mode==="museum"){try{if(Museum.tvPowered&&Museum.tvPowered()&&Museum.tvMeta())return false}catch{}}return true}
function dimCheck(){const mins=+uiNow().dimMinutes||0;if(S.dimOn)return;if(!mins||!dimAllowed()){S.dimAt=performance.now();return}if(performance.now()-Math.max(S.dimAt,S.lastInputAt)>mins*60000)dimStart()}
function dimStart(){if(S.dimOn)return;if(BS.qm.qm.open)BS.qm.qmClose(true);if(!S.dimEl){S.dimEl=document.createElement("div");S.dimEl.id="bsDim";S.dimEl.setAttribute("aria-hidden","true");document.body.appendChild(S.dimEl);void S.dimEl.offsetWidth}
  S.dimOn=true;clearTimeout(S.attractT); document.body.classList.add("dimmed");S.dimEl.classList.add("on");
  if(S.mode==="museum"&&window.Museum&&Museum.setPaused){Museum.setPaused(true,"dim");S.dimPausedMuseum=true}}
function dimWake(){if(!S.dimOn)return false;S.dimOn=false;S.dimAt=performance.now();document.body.classList.remove("dimmed");if(S.dimEl)S.dimEl.classList.remove("on");
  if(S.dimPausedMuseum){S.dimPausedMuseum=false;if(S.mode==="museum"&&window.Museum)Museum.setPaused(false,"dim")}BS.attract.wake();return true}
setInterval(dimCheck,5000);
addEventListener("focus",dimTouch);
document.addEventListener("visibilitychange",dimTouch);
window.BS_INPUT_GATE=e=>{const t=e.type;
  if(BS.gamepad.smoothTest.on){if(t==='keydown'||t==='pointerdown')BS.gamepad.smoothTest.stop=true;return true}
  if(S.keySwallow){if(t==='keyup'||t==='keydown'&&!e.repeat)S.keySwallow=false;else if(t==='keydown')return true}
  if(t==="click"){if(performance.now()<S.dimClickUntil){S.dimClickUntil=0;return true}return false}
  if(t==="keyup")return S.dimOn;
  if(S.dimOn){if(t==="pointerdown")S.dimClickUntil=performance.now()+900;dimWake();return true}
  dimTouch();
  if(t==="keydown"&&S.undoHide&&(S.mode==="browse"||S.mode==="details")&&!e.repeat&&(e.key==="u"||e.key==="U"||((e.ctrlKey||e.metaKey)&&(e.key==="z"||e.key==="Z")))){S.undoHide();return true}
  return false};
addEventListener("mousemove",e=>{if((Math.abs(e.movementX)+Math.abs(e.movementY))>2){if(S.dimOn)dimWake();else dimTouch()}},{passive:true});
function dimPad(gp,t){let act=false;const bs=gp.buttons;for(let i=0;i<bs.length;i++)if(bs[i]&&bs[i].pressed){act=true;break}
  if(!act&&gp.mapping==="standard"){const a=gp.axes||[];for(let i=0,n=Math.min(4,a.length);i<n;i++)if(Math.abs(a[i])>.5){act=true;break}}
  if(act)S.dimAt=t;
  if(S.dimOn&&act){dimWake();S.dimSwallowPad=true}
  if(!S.dimSwallowPad)return false;
  if(act){for(let i=0;i<bs.length;i++)BS.gamepad.prevBtn[i]=!!(bs[i]&&bs[i].pressed)||!!BS.gamepad.prevBtn[i];BS.gamepad.prevBtn.h=BS.gamepad.prevBtn.v=true;S.held.dir=0;S.quitHoldAt=0;return true}
  S.dimSwallowPad=false;for(let i=0;i<bs.length;i++)BS.gamepad.tapAt[i]=0;return false}
function applyUi_(u){
  if("safeArea" in u)applySafeArea(u.safeArea);
  if("reduceMotion" in u)applyReduceMotion(u.reduceMotion);

  if("boxShine" in u){const v=u.boxShine==="off"||u.boxShine==="less"?u.boxShine:"on";document.body.classList.toggle("shine-off",v==="off");document.body.classList.toggle("shine-less",v==="less")}
  if("clock" in u||"clock24" in u)BS.audio.clock();
  if("confirmButton" in u)applyConfirm(u.confirmButton);
  if("scrollSpeed" in u)S.scrollCfg=SCROLL[u.scrollSpeed]||SCROLL.normal;
  if("audioOut" in u)applyAudioOut(u.audioOut);
  if("dimMinutes" in u){if(!(+u.dimMinutes>0))dimWake();S.dimAt=performance.now()}
  if("attractMinutes" in u||"attract" in u){S.lastInputAt=performance.now();if(S.attract)BS.attract.wake()}
  if("effects" in u||"performance" in u){if("performance" in u&&window.Perf)Perf.set(u.performance||"auto");applyEffects();if(window.ThemeFx&&ThemeFx.refresh)ThemeFx.refresh()}
}
function applyUiAll(){const u=uiNow();applyUi_({safeArea:u.safeArea,reduceMotion:u.reduceMotion,clock:u.clock,clock24:u.clock24,confirmButton:u.confirmButton,scrollSpeed:u.scrollSpeed,audioOut:u.audioOut,dimMinutes:u.dimMinutes})}
function applyUi(partial){if(!partial||typeof partial!=="object")return;try{if(S.cfgInfo){const ui=S.cfgInfo.config.ui;for(const k of Object.keys(partial))ui[k]=partial[k]}applyUi_(partial)}catch(e){console.warn("applyUi",e)}}
function hiddenList(){const hid=BS.library.hiddenSet();if(!hid.size||!S.lastLib)return [];const out=[];S.lastLib.forEach(s=>(s.games||[]).forEach(g=>{if(hid.has(String(g.id)))out.push({id:String(g.id),title:g.title,system:s.name})}));return out.sort((a,b)=>a.system.localeCompare(b.system)||a.title.localeCompare(b.title))}
async function setHidden(id,on){if(!S.cfgInfo||id==null)return false;id=String(id);on=!!on;const ui=S.cfgInfo.config.ui,list=new Set((Array.isArray(ui.hidden)?ui.hidden:[]).map(String));if(on===list.has(id))return true;
  if(on)list.add(id);else list.delete(id);ui.hidden=[...list];

  const g=curGame();if(on&&g&&String(g.id)===id&&cur()&&(S.mode==="browse"||S.mode==="details")){const it=cur().items,k=it.indexOf(rawItem());const nb=it[k+1]||it[k-1];if(nb)S.sel=it.indexOf(nb)}
  try{await api.saveConfig(S.cfgInfo.config)}catch{}


  if(S.lastLib){if(S.mode==="browse"||S.mode==="details")await BS.reveal.refresh(true,S.lastLib);else S.pendingLib=S.lastLib}
  return true}
const kidOn=()=>{const k=S.cfgInfo&&S.cfgInfo.config&&S.cfgInfo.config.ui&&S.cfgInfo.config.ui.kid;return !!(k&&k.on&&k.pin)};
function kidBlock(){if(!kidOn())return false;play_("error");BS.overlays.toast("Kid mode is on: a grown-up can change this in Settings");return true}
function kidShelves(list){const on=kidOn();document.body.classList.toggle("kid-on",on);if(!on)return list;
  const hid=new Set(((S.cfgInfo.config.ui.kid.hidden)||[]).map(String));if(!hid.size)return list;
  const okG=g=>{const s=S.allShelves[g._shelf];return !s||!hid.has(String(s.id))};
  return list.filter(s=>{if(!s||hid.has(String(s.id)))return false;if(s.kind!=="home")return true;const its=(s.items||[]).filter(okG);s.items=its;s.games=its;return its.length>0})}
function hideGame(g){if(!g||!isGame(g)||kidBlock())return;const id=String(g.id),title=g.title;BS.notes.closeDetails(true);play_("back");BS.audio.rumble(0,.25,60);
  setHidden(id,true).then(()=>{const fn=()=>{if(S.undoHide!==fn)return;BS.overlays.toastEnd();setHidden(id,false).then(()=>{BS.overlays.toast(`${title} is back on the shelf`);play_("toast")})};

    const pad=BS.padui.showPad(),el=$("toast");BS.overlays.toastShow({msg:`Hidden: ${title}  `,kind:"undo"});S.undoHide=fn;const b=document.createElement("button");b.type="button";b.className="t-undo";b.innerHTML=pad?`${BS.padui.glyph("sq")}<span>Undo</span>`:`<span class="g">U</span><span>Undo</span>`;b.addEventListener("click",e=>{e.stopPropagation();fn()});el.append(b);
    clearTimeout(S.toastT);S.toastT=setTimeout(()=>{if(S.undoHide===fn)BS.overlays.toastEnd()},6000)})}
const gameEmu=g=>{const o=g&&S.cfgInfo&&S.cfgInfo.config.games&&S.cfgInfo.config.games[g.id];return o&&o.emulator||""};
const emuLabel=p=>{const parts=String(p).split(/[\\/]/).filter(Boolean);return parts.length>1?parts[parts.length-2]:String(parts[0]||p).replace(/\s*\([A-Za-z0-9_]+(\.[A-Za-z0-9_]+)+\)\s*$/,"")||p};
BS.applyUi={applyAudioOut,applyConfirm,applyEffects,applyReduceMotion,applySafeArea,applySinkTo,applyUi,applyUiAll,applyUi_,audioOutputs,dimAllowed,dimCheck,dimPad,dimStart,dimTouch,dimWake,emuLabel,gameEmu,hiddenList,hideGame,kidBlock,kidOn,kidShelves,padView,setHidden,sinkFor,uiNow,viewOf};
})();
