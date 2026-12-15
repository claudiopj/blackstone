(function(){
"use strict";
const BS=window.BS,S=BS.S;
const {$,api,play_}=BS.core;
function rumble(strong,weak,ms){try{if(S.attract||(S.cfgInfo&&S.cfgInfo.config.ui.rumble===false))return;for(const gp of navigator.getGamepads()||[]){if(gp&&gp.connected&&gp.vibrationActuator&&gp.vibrationActuator.playEffect){gp.vibrationActuator.playEffect("dual-rumble",{duration:ms,strongMagnitude:strong,weakMagnitude:weak});break}}}catch{}}
S.mmTrack=null;
S.mmLevel=null;
S.mmWant=false;;
const MM_TRACKS=["drift","night","glow"],MM_OLD={calm:"drift",lounge:"night",chime:"glow"};
function mmPick(){const u=(S.cfgInfo&&S.cfgInfo.config.ui)||{},v0=S.mmTrack!=null?S.mmTrack:u.music,v=MM_OLD[v0]||v0;return v==="off"||MM_TRACKS.includes(v)||(v==="mine"&&!!api.musicList)?v:"drift"}
function mmVol(){const u=(S.cfgInfo&&S.cfgInfo.config.ui)||{},v=S.mmLevel!=null?S.mmLevel:u.musicLevel;return typeof v==="number"&&isFinite(v)?Math.max(0,Math.min(1,v)):.4}
document.addEventListener("visibilitychange",()=>ambient(S.mmWant));
S.clockT=0;;
function clock(){clearTimeout(S.clockT);S.clockT=0;const el=$("clock");if(!el)return;const u=(S.cfgInfo&&S.cfgInfo.config.ui)||{},m=u.clock==="time"||u.clock==="off"?u.clock:"full";
  el.style.display=m==="off"?"none":"";if(m==="off")return;
  const d=new Date();const time=d.toLocaleTimeString(undefined,u.clock24===true?{hour:"2-digit",minute:"2-digit",hourCycle:"h23"}:{hour:"numeric",minute:"2-digit",hour12:true});el.innerHTML="";
  if(m==="full")el.append(d.toLocaleDateString(undefined,{weekday:"short",day:"numeric",month:"short"}));const b=document.createElement("b");b.textContent=time;el.append(b);el.classList.toggle("time-only",m==="time");
  S.clockT=setTimeout(clock,60500-(d.getSeconds()*1000+d.getMilliseconds())%60000)}
clock();
const KEYS={home:{key:0},gc:{key:0},wii:{key:2},wiiu:{key:4,scale:[0,2,4,7,9]},sw:{key:-3,scale:[0,2,5,7,9]},sw2:{key:-1,scale:[0,2,5,7,9]},psp:{key:-5},ps3:{key:-6,scale:[0,2,4,7,9]},ps4:{key:-7,scale:[0,3,5,7,10]},ps5:{key:-8,scale:[0,2,4,7,9]},x360:{key:-2,scale:[0,3,5,7,10]},n3ds:{key:1,scale:[0,2,4,7,9]},ps2:{key:-9},pc:{key:-4},media:{key:3,scale:[0,2,5,7,9]}};
function tuneTo(s){if(window.Sound)Sound.set(Object.assign({shelf:s&&s.id||""},s&&KEYS[s.id]?KEYS[s.id]:{key:0}))}
S.sndPacksOn=false;;
function sndPacksInit(){if(S.sndPacksOn||!window.Sound||!api.soundPacks)return;S.sndPacksOn=true;
  Sound.set({loaders:{packRead:(id,f)=>api.soundPackRead(id,f),instRead:api.instRead?(k,m)=>api.instRead(k,m):null,musicList:api.musicList?()=>api.musicList():null,musicRead:api.musicRead?f=>api.musicRead(f):null}});
  const load=()=>Promise.all([api.soundPacks().catch(()=>[]),api.instStatus?api.instStatus().catch(()=>null):null]).then(([p,st])=>{BS.qm.qsSoundsSync(p);Sound.set({packs:p||[],realInsts:st&&st.got?st.insts:{}});ambient(S.mmWant)});
  setTimeout(load,1500);if(api.onSoundPacks)api.onSoundPacks(()=>load())}
function ambient(on){S.mmWant=!!on;if(!window.Sound)return;const m=mmPick(),lv=mmVol();if(!on||!S.soundOn||m==="off"||lv<=0||document.hidden){Sound.ambientStop();return}Sound.ambientStart({track:m,level:lv})}
const sfx={tick:(dir)=>play_("tick",{dir}),flip:()=>play_("flip"),sys:(dir)=>play_("shelf",{dir}),go:()=>play_("go"),back:()=>play_("back")};
BS.audio={KEYS,MM_OLD,MM_TRACKS,ambient,clock,mmPick,mmVol,rumble,sfx,sndPacksInit,tuneTo};
})();
