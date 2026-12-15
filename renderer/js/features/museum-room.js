(function(){
"use strict";
const BS=window.BS,S=BS.S;
const {$,api,play_}=BS.core;
const MUS_SCENES=[["gallery","Classic"],["daylight","Daylight"],["night","Evening"],["neon","Neon night"],["spotlit","Spotlit gallery"],["lightsout","Lights out"]];
const MUS_ROOM=[
  {group:"Lighting",key:"light",label:"Scene",type:"choice",opts:MUS_SCENES,note:"Classic is the original look. Lights out leaves only the TV and the shelves' own glow."},
  {key:"timeOfDay",label:"Follow the time of day",type:"bool",note:"Daylight in the morning, Classic in the afternoon, Evening at night"},
  {key:"walkIn",label:"Lights come on as you walk in",type:"bool",note:"Off: the room opens with the lamps already on"},
  {key:"fine",label:"Fine-tune",type:"fold",note:"Brightness, warmth, the spotlight and the dust, on top of the scene"},
  {key:"bright",label:"Brightness",type:"range",min:.4,max:1.6,step:.1,fmt:v=>Math.round(v*100)+"%",fine:true},
  {key:"warmth",label:"Warmth",type:"range",min:-1,max:1,step:.1,fmt:v=>v>.05?`Warm ${Math.round(v*100)}%`:v<-.05?`Cool ${Math.round(-v*100)}%`:"Neutral",fine:true},
  {key:"spot",label:"Spotlight on the case",type:"range",min:0,max:2,step:.1,fmt:v=>Math.round(v*100)+"%",fine:true},
  {key:"dust",label:"Dust in the light",type:"range",min:0,max:2,step:.25,fmt:v=>v===0?"Off":Math.round(v*100)+"%",fine:true},
  {group:"Retro TV",key:"tv",label:"Retro TV",type:"bool",note:"A CRT that plays vintage commercials, your games' trailers or what you played lately"},
  {key:"tvguide",label:"What's on TV…",type:"tvguide",room:true,note:"Walks you over to the TV and opens its guide (switching it on if it's off)"},
  {key:"tvStand",label:"Stand",type:"choice",opts:[["cart","Wooden TV cart"],["cabinet","Low cabinet"],["floor","Floor-standing set"],["wall","Wall mount"]],tv:true,note:"The low cabinet has a couple of consoles inside"},
  {key:"tvSize",label:"Size",type:"choice",opts:[["s","Small"],["m","Medium"],["l","Large"]],tv:true},
  {key:"tvPos",label:"Position",type:"choice",opts:[["left","Left"],["centre","Centre"],["right","Right"]],tv:true,note:"Centre: between the shelves and the reading corner, which moves along to make room"},
  {key:"tvCh",label:"Channel",type:"choice",opts:[["ads","Vintage commercials"],["trailers","Game trailers"],["recent","Recently played"],["mix","Shuffle all"]],tv:true,note:"At the TV, up and down change the channel too. Shuffle all mixes the other three"},
  {key:"tvVol",label:"Volume",type:"range",min:0,max:1,step:.1,fmt:v=>v<=0?"Off":Math.round(v*100)+"%",tv:true,note:"On top of Blackstone's own volume"},
  {key:"tvMute",label:"Mute",type:"bool",tv:true},
  {key:"tvNear",label:"Sound only when I'm looking at it",type:"bool",tv:true,note:"Fades in as you face the TV or walk up to it, and away as you leave"},
  {key:"tvCrt",label:"CRT effect",type:"range",min:0,max:1,step:.1,fmt:v=>v<=0?"Off":Math.round(v*100)+"%",tv:true,note:"Scanlines, curved glass and glow"},
  {key:"tvAnim",label:"Power on and off animation",type:"bool",tv:true},
  {group:"Room",key:"wall",label:"Walls",type:"choice",opts:[["plaster","Dark plaster"],["wood","Wood panels"],["brick","Brick"],["wallpaper","Wallpaper"],["green","Green"],["burgundy","Burgundy"],["navy","Navy"]]},
  {key:"floor",label:"Floor",type:"choice",opts:[["stone","Stone"],["wood","Wood boards"],["carpet","Carpet"],["checker","Checkerboard"]]},
  {key:"shelf",label:"Shelves",type:"choice",opts:[["walnut","Walnut"],["oak","Oak"],["black","Black"],["white","White"]]},
  {group:"Gallery pieces",key:"plinths",label:"Display plinths",type:"bool"},{key:"ropes",label:"Velvet ropes",type:"bool"},{key:"bench",label:"Museum bench",type:"bool"},{key:"posters",label:"Posters of your favourites",type:"bool"},{key:"mail",label:"New games arrive by mail",type:"bool",note:"From your next visit"},
  {group:"On the shelves",key:"fit",label:"Fit this shelf's console…",type:"fit",room:true},
  {key:"find",label:"Find magazines & guides…",type:"find",room:true},
  {key:"reseal",label:"Reseal everything you've opened",type:"reseal",room:true}];
const MUS_ROOM_DEF={walkIn:true,tv:false,mail:true,bright:1,warmth:0,spot:1,wall:"plaster",floor:"stone",shelf:"walnut",bench:false,plinths:false,ropes:false,posters:false,dust:1,timeOfDay:false,tvStand:"cart",tvSize:"m",tvPos:"right",tvCh:"ads",tvVol:1,tvMute:false,tvNear:false,tvCrt:.6,tvAnim:true};
function musStyle(){const ui=S.cfgInfo&&S.cfgInfo.config.ui||{};return Object.assign({},MUS_ROOM_DEF,ui.museumStyle||{},{light:MUS_SCENES.some(x=>x[0]===ui.museumLight)?ui.museumLight:"gallery"})}
function musLightNow(st){if(!st.timeOfDay)return st.light;const h=new Date().getHours();return h>=6&&h<11?"daylight":h>=11&&h<19?"gallery":"night"}
function musRoomKeys(st){const r={};Object.keys(MUS_ROOM_DEF).forEach(k=>{if(k!=="timeOfDay"&&k!=="walkIn"&&k!=="tvVol"&&k!=="tvMute")r[k]=st[k]});return r}
function musApplyStyle(st){if(!window.Museum||!Museum.setRoom)return;if(Museum.wake)Museum.wake(); if(st.tv===true&&S.mode==="museum"&&api.tvScan)api.tvScan().catch(()=>{}); Museum.setLighting(musLightNow(st));Museum.setRoom(musRoomKeys(st));BS.home.musTvVol()}
S.musStyleSaveT=0;;
function musSetOpt(key,val){if(!S.cfgInfo)return;const ui=S.cfgInfo.config.ui,was=musStyle();if(key==="light"){ui.museumLight=val;if(ui.museumStyle)ui.museumStyle.timeOfDay=false}else ui.museumStyle=Object.assign({},ui.museumStyle||{},{[key]:val});musApplyStyle(musStyle());


  if(key==="tvCh"&&val!==was.tvCh&&S.mode==="museum"&&Museum.tvPowered&&Museum.tvPowered())BS.tv.tvTune();
  if(S.mode==="museum"&&Museum.showTv&&/^tv(Crt|Anim|Vol|Mute|Near|Ch)$/.test(key))Museum.showTv();
  clearTimeout(S.musStyleSaveT);S.musStyleSaveT=setTimeout(()=>{S.musStyleSaveT=0;api.saveConfig(S.cfgInfo.config).catch(()=>{})},700)}
window.BlackstoneMuseumRoom={opts:MUS_ROOM,defaults:MUS_ROOM_DEF};
S.musRoom={open:false,i:0,fine:false};
S.musResealAsk=0;;
function musRoomEl(){let el=document.getElementById("musRoom");if(!el){el=document.createElement("aside");el.id="musRoom";el.className="mus-room";el.setAttribute("aria-label","Room");$("museum").appendChild(el)}return el}
function musRoomRows(st){return MUS_ROOM.filter(o=>(!o.fine||S.musRoom.fine)&&(!o.tv||st.tv))}
function musRoomRender(){const el=musRoomEl(),st=musStyle(),L=musRoomRows(st);S.musRoom.i=Math.max(0,Math.min(S.musRoom.i,L.length-1));el.innerHTML="";const h=document.createElement("div");h.className="mr-head";h.textContent="Room";el.appendChild(h);
  L.forEach((o,i)=>{if(o.group){const gh=document.createElement("div");gh.className="mr-group";gh.textContent=o.group;el.appendChild(gh)}const row=document.createElement("div");row.className="mr-row"+(i===S.musRoom.i?" on":"")+(o.type==="bool"?" bool":"")+(o.fine?" fine":"");const l=document.createElement("span");l.className="mr-lbl";l.textContent=o.label;const v=document.createElement("span");v.className="mr-val";

    row.addEventListener("click",ev=>{BS.padui.setInput("pointer");S.musRoom.i=i;const a=ev.target.closest&&ev.target.closest("i");musRoomKey(a?(a.dataset.d==="-1"?"left":"right"):(o.type==="choice"||o.type==="range"?"right":"ok"))});
    if(o.type==="fold"){v.textContent=S.musRoom.fine?"Hide ‹":"Open ›";row.classList.add("fold");row.append(l,v);el.appendChild(row);return}
    if(o.type==="find"||o.type==="tvguide"){v.textContent="Open ›";row.append(l,v);el.appendChild(row);return}
    if(o.type==="reseal"){const n=window.Museum&&Museum.opened?Museum.opened():0;v.textContent=!n?"Nothing opened":S.musResealAsk&&Date.now()-S.musResealAsk<4000?"Press again to reseal":`${n} opened ›`;if(!n)row.classList.add("off");row.append(l,v);el.appendChild(row);return}
    if(o.type==="fit"){const f=window.Museum&&Museum.consoleFit&&Museum.consoleFit();v.textContent=f?"Open ›":"No 3D model here";if(!f)row.classList.add("off");row.append(l,v);el.appendChild(row);return}
    const val=st[o.key];v.textContent=o.type==="bool"?"":o.type==="range"?o.fmt(+val):((o.opts.find(x=>x[0]===val)||o.opts[0])[1]);
    if(o.type==="bool"){v.className="mr-val mr-sw"+(val?" on":"");v.setAttribute("aria-label",val?"On":"Off")}
    if(o.type==="range"){const bar=document.createElement("b");bar.className="mr-bar";bar.style.setProperty("--p",Math.round((+val-o.min)/(o.max-o.min)*100)+"%");v.prepend(bar)}
    if(o.type!=="bool"){const a=document.createElement("i");a.textContent="‹";a.dataset.d="-1";const b=document.createElement("i");b.textContent="›";b.dataset.d="1";v.prepend(a);v.append(b)}row.append(l,v);el.appendChild(row)});
  const dock=document.createElement("div");dock.className="mr-dock";const cur=L[S.musRoom.i];if(cur&&cur.note){const n=document.createElement("div");n.className="mr-note";n.textContent=cur.note;dock.appendChild(n)}

  const f=document.createElement("div");f.className="mr-foot";const pad=S.inputMode==="pad",K=k=>`<span class="g">${k}</span>`;
  f.innerHTML=(pad?[[BS.padui.glyph("↕"),"Choose"],[BS.padui.glyph("↔"),"Change"],[BS.padui.glyph("x"),"Switch"],[BS.padui.glyph("o")+BS.padui.glyph("tri"),"Done"]]:[[K("↑")+K("↓"),"Choose"],[K("←")+K("→"),"Change"],[K("Enter"),"Switch"],[K("Esc")+K("Tab"),"Done"]]).map(([k,t])=>`<span class="mr-k">${k}<em>${t}</em></span>`).join("");dock.appendChild(f);el.appendChild(dock);

  el.style.scrollPaddingBottom=(dock.offsetHeight+10)+"px";el.style.scrollPaddingTop="10px";
  const on=el.querySelector(".mr-row.on");if(on)on.scrollIntoView({block:"nearest"})}
function musRoomOpen(){if(S.mode!=="museum"||musAdd.open||BS.museumUi.musHand().tv||BS.tv.tvS.guide||BS.museumUi.musHand().delivery||BS.museumUi.musHand().held||Museum.isHolding())return;S.musRoom.open=true;Museum.setRoomView&&Museum.setRoomView(true);musRoomEl().classList.add("on");musRoomRender();play_("panel")}
function musRoomClose(){S.musRoom.open=false;Museum.setRoomView&&Museum.setRoomView(false);const el=document.getElementById("musRoom");if(el)el.classList.remove("on");play_("back")}
function musRoomKey(k){const st=musStyle(),L=musRoomRows(st),o=L[Math.max(0,Math.min(S.musRoom.i,L.length-1))];if(!o)return;
  if(k==="up"){S.musRoom.i=(S.musRoom.i+L.length-1)%L.length;play_("tick",{dir:-1})}else if(k==="down"){S.musRoom.i=(S.musRoom.i+1)%L.length;play_("tick",{dir:1})}
  else if(k==="left"||k==="right"||k==="ok"){const d=k==="left"?-1:1;
    if(o.type==="fold"){const open=k==="left"?false:k==="right"?true:!S.musRoom.fine;if(open!==S.musRoom.fine){S.musRoom.fine=open;play_(open?"open":"back")}musRoomRender();return}
    if(o.type==="find"){if(k==="ok"||k==="right"){musRoomClose();museumFind("magazine")}return}
    if(o.type==="tvguide"){if(k==="ok"||k==="right")BS.tv.tvGuideGo();return}
    if(o.type==="reseal"){if(k!=="ok"&&k!=="right")return;const n=Museum.opened?Museum.opened():0;if(!n){play_("error");return}

      if(!S.musResealAsk||Date.now()-S.musResealAsk>4000){S.musResealAsk=Date.now();play_("tick",{dir:1});musRoomRender();setTimeout(()=>{if(S.musRoom.open)musRoomRender()},4100);return}
      S.musResealAsk=0;const done=Museum.resealAll();play_("open");BS.audio.rumble(.3,.5,160);BS.overlays.toast(`Resealed ${done} item${done===1?"":"s"}: everything is back in its wrap`);musRoomRender();return}
    if(o.type==="fit"){if(k==="ok"||k==="right"){if(Museum.consoleFit&&Museum.consoleFit()){musRoomClose();Museum.toConsole();musFitOpen()}else{BS.overlays.toast("Add a 3D model for this console in Settings → Customize");play_("error")}}return}
    else if(o.type==="bool")musSetOpt(o.key,!st[o.key]);
    else if(o.type==="range"){if(k==="ok")return;const v=Math.round(Math.max(o.min,Math.min(o.max,(+st[o.key])+d*o.step))*100)/100;if(v===+st[o.key])return;musSetOpt(o.key,v)}
    else{const ix=o.opts.findIndex(x=>x[0]===st[o.key]);musSetOpt(o.key,o.opts[(Math.max(0,ix)+d+o.opts.length)%o.opts.length][0])}play_(o.key==="light"?"lamp":"tick",{dir:d})}
  else if(k==="back")return musRoomClose();
  musRoomRender()}
S.musFit={open:false,i:0};
S.musFitPend={};
S.musFitSaveT=0;;
function musFitEl(){let el=document.getElementById("musFit");if(!el){el=document.createElement("aside");el.id="musFit";el.className="mus-room mus-fit";el.setAttribute("aria-label","Fit console");$("museum").appendChild(el)}return el}
function musFitLines(f){if(!f)return [];if(!f.ready)return [{k:"wait",label:"Loading the model…",val:""}];
  const L=[{k:"yaw",label:"Facing",val:`${f.yaw}°${f.yawSaved?"":" · automatic"}`,arrows:true},{k:"scale",label:"Size",val:Math.round(f.scale*100)+"%",arrows:true}];
  const opts=musFitCtlOpts(f),cur=opts.find(x=>x[0]===f.controller)||opts[0];L.push({k:"ctl",label:"Controller",val:cur[1],arrows:opts.length>1});
  if(f.controller!=="none")L.push({k:"ctlYaw",label:"Controller angle",val:f.controllerYaw==null?"automatic":f.controllerYaw+"°",arrows:true});
  f.parts.filter(p=>!p.main&&p.key!==f.controller).forEach(p=>L.push({k:"part:"+p.key,label:p.label,val:f.shown[p.key]==="show"?"Shown":"Hidden",bool:true}));
  L.push({k:"reset",label:"Back to automatic",val:""},{k:"done",label:"Done",val:""});return L}
function musFitCtlOpts(f){const o=[["none","None"]];f.parts.filter(p=>!p.main&&!/^(Disc|Cable|Stand|Memory card)/.test(p.label)).forEach(p=>o.push([p.key,p.label+(p.key===f.controllerGuess?" (from the model)":"")]));if(f.hasFile)o.push(["file","Your controller.glb"]);return o}
function musFitRender(){const el=musFitEl(),f=Museum.consoleFit&&Museum.consoleFit();el.innerHTML="";if(!f){musFitClose();return}
  const h=document.createElement("div");h.className="mr-head";h.textContent=`Fit: ${f.name} console`;el.appendChild(h);
  const L=musFitLines(f);S.musFit.i=Math.max(0,Math.min(S.musFit.i,L.length-1));
  L.forEach((o,i)=>{const row=document.createElement("div");row.className="mr-row"+(i===S.musFit.i?" on":"");const l=document.createElement("span");l.className="mr-lbl";l.textContent=o.label;const v=document.createElement("span");v.className="mr-val";v.textContent=o.val;
    if(o.arrows){const a=document.createElement("i");a.textContent="‹";const b=document.createElement("i");b.textContent="›";v.prepend(a);v.append(b)}row.append(l,v);el.appendChild(row)});
  const ft=document.createElement("div");ft.className="mr-foot";ft.textContent=(S.inputMode==="pad"?`D-pad: choose · left/right: change · ${BS.padui.btnWord("back")}: done`:"↑↓ choose · ←→ change · Esc: done")+` · saved in themes\\${f.id}\\console.json`;el.appendChild(ft);
  const on=el.querySelector(".mr-row.on");if(on)on.scrollIntoView({block:"nearest"})}
function musFitOpen(){if(S.mode!=="museum"||!Museum.consoleFit||!Museum.consoleFit())return false;if(S.musRoom.open)musRoomClose();S.musFit.open=true;S.musFit.i=0;musFitEl().classList.add("on");musFitRender();play_("panel");
  clearInterval(S.musFit.w);let n=0;S.musFit.w=setInterval(()=>{let f=null;try{f=S.musFit.open&&Museum.consoleFit()}catch{}if(!f||f.ready||++n>40){clearInterval(S.musFit.w);S.musFit.w=0;if(f)musFitRender()}},250);return true}
function musFitClose(){clearInterval(S.musFit.w);S.musFit.w=0;if(!S.musFit.open)return;S.musFit.open=false;const el=document.getElementById("musFit");if(el)el.classList.remove("on");play_("back");BS.museumUi.renderMusHints()}
function musFitSet(patch){const f=Museum.setConsoleFit(patch);if(!f)return;const t=S.themes[f.id]||(S.themes[f.id]={});const mo=Object.assign({},t.modelOpts||{});Object.entries(patch).forEach(([k,v])=>{if(v==null)delete mo[k];else mo[k]=v});t.modelOpts=mo;
  Object.assign(S.musFitPend,patch);clearTimeout(S.musFitSaveT);const id=f.id;S.musFitSaveT=setTimeout(()=>{const p=S.musFitPend;S.musFitPend={};api.saveConsoleFit&&api.saveConsoleFit(id,p).catch(e=>BS.overlays.toast("Couldn't save: "+e.message))},500);musFitRender()}
function musFitKey(k){const f=Museum.consoleFit&&Museum.consoleFit();if(!f){musFitClose();return}const L=musFitLines(f),o=L[S.musFit.i];
  if(k==="up"){S.musFit.i=(S.musFit.i+L.length-1)%L.length;play_("tick",{dir:-1});musFitRender();return}
  if(k==="down"){S.musFit.i=(S.musFit.i+1)%L.length;play_("tick",{dir:1});musFitRender();return}
  if(k==="back")return musFitClose();if(!o||o.k==="wait")return;
  const d=k==="left"?-1:1;
  if(o.k==="yaw")musFitSet({museumYaw:(((Math.round(f.yaw/15)*15+d*15)%360)+360)%360});
  else if(o.k==="scale"){if(k==="ok")return;musFitSet({museumScale:Math.round(Math.max(.5,Math.min(1.5,f.scale+d*.1))*100)/100})}
  else if(o.k==="ctl"){const op=musFitCtlOpts(f),ix=Math.max(0,op.findIndex(x=>x[0]===f.controller));musFitSet({controller:op[(ix+d+op.length)%op.length][0],controllerYaw:null})}
  else if(o.k==="ctlYaw"){const base=f.controllerYaw==null?0:f.controllerYaw;musFitSet({controllerYaw:(((base+d*45)%360)+360)%360})}
  else if(o.k.startsWith("part:")){const key=o.k.slice(5),parts=Object.assign({},f.shown);if(parts[key]==="show")delete parts[key];else parts[key]="show";musFitSet({parts})}
  else if(o.k==="reset"){if(k!=="ok")return;musFitSet({museumYaw:null,museumScale:null,controller:null,controllerYaw:null,parts:null});BS.overlays.toast("Back to the automatic fit")}
  else if(o.k==="done"){if(k==="ok")musFitClose();return}
  play_("tick",{dir:d})}
function musFitAt(id){if(S.mode==="customize")BS.qm.closeCustomize();BS.museumUi.openMuseum(id);if(S.mode!=="museum")return;setTimeout(()=>{if(S.mode!=="museum")return;if(Museum.skipFill)Museum.skipFill();if(Museum.skipDelivery)Museum.skipDelivery(true);Museum.toConsole();if(!musFitOpen())BS.overlays.toast("No 3D model on that shelf yet")},700)}
const musAdd={open:false,i:0,id:"",name:"",wait:""};
const MUS_ADD=[{k:"file",label:"Choose a model file on this PC…",note:"A .glb or .gltf file you have"},{k:"sketchfab",label:"Find one on Sketchfab",note:"Free downloadable models. Check each one's licence; save it to Downloads and Blackstone puts it in"},{k:"polypizza",label:"Find one on Poly Pizza",note:"Free low-poly models. Save it to Downloads and Blackstone puts it in"},{k:"close",label:"Not now",note:""}];
function musAddEl(){let el=document.getElementById("musAdd");if(!el){el=document.createElement("aside");el.id="musAdd";el.className="mus-room";el.setAttribute("aria-label","Add a 3D model");$("museum").appendChild(el)}return el}
function musAddRender(){const el=musAddEl();el.innerHTML="";const h=document.createElement("div");h.className="mr-head";h.textContent="Add a 3D model";el.appendChild(h);
  const g=document.createElement("div");g.className="mr-group";g.textContent=musAdd.name;el.appendChild(g);
  MUS_ADD.forEach((o,i)=>{const row=document.createElement("div");row.className="mr-row"+(i===musAdd.i?" on":"");const l=document.createElement("span");l.className="mr-lbl";l.textContent=o.label;const v=document.createElement("span");v.className="mr-val";v.textContent=o.k==="close"?"":"›";row.append(l,v);
    row.addEventListener("click",()=>{BS.padui.setInput("pointer");musAdd.i=i;musAddKey("ok")});el.appendChild(row)});
  const dock=document.createElement("div");dock.className="mr-dock";const n=document.createElement("div");n.className="mr-note";n.textContent=MUS_ADD[musAdd.i].note||"Then Fit on shelf sets it in place";dock.appendChild(n);
  const f=document.createElement("div");f.className="mr-foot";const pad=S.inputMode==="pad",K=k=>`<span class="g">${k}</span>`;
  f.innerHTML=(pad?[[BS.padui.glyph("↕"),"Choose"],[BS.padui.glyph("x"),"Select"],[BS.padui.glyph("o"),"Back"]]:[[K("↑")+K("↓"),"Choose"],[K("Enter"),"Select"],[K("Esc"),"Back"]]).map(([k,t])=>`<span class="mr-k">${k}<em>${t}</em></span>`).join("");dock.appendChild(f);el.appendChild(dock);
  el.style.scrollPaddingBottom=(dock.offsetHeight+10)+"px";const on=el.querySelector(".mr-row.on");if(on)on.scrollIntoView({block:"nearest"})}
function musAddOpen(id,name){if(S.mode!=="museum"||musAdd.open||!api.setTheme)return false;if(S.musRoom.open)musRoomClose();musAdd.open=true;musAdd.i=0;musAdd.id=id;musAdd.name=name||id;musAddEl().classList.add("on");musAddRender();play_("panel");return true}
function musAddClose(quiet){if(!musAdd.open)return;musAdd.open=false;const el=document.getElementById("musAdd");if(el)el.classList.remove("on");if(!quiet)play_("back");BS.museumUi.renderMusHints()}
function musAfterModel(id){if(S.mode==="museum"){BS.museumUi.closeMuseum();setTimeout(()=>{if(S.mode==="browse")musFitAt(id)},900)}}
async function musAddKey(k){if(!musAdd.open)return;const L=MUS_ADD;
  if(k==="up"||k==="down"){musAdd.i=(musAdd.i+(k==="up"?L.length-1:1))%L.length;play_("tick",{dir:k==="up"?-1:1});musAddRender();return}
  if(k==="back"){musAddClose();return}
  if(k!=="ok"&&k!=="right")return;const o=L[musAdd.i],id=musAdd.id,name=musAdd.name;
  if(o.k==="close"){musAddClose();return}
  if(o.k==="file"){const f=await api.pick({kind:"file",title:`Choose a ${name} 3D model (.glb)`,filters:[{name:"3D models",extensions:["glb","gltf"]}]}).catch(()=>null);if(!f)return;
    try{await api.setTheme(id,"model",f)}catch(e){BS.overlays.toast(String(e&&e.message||e));play_("error");return}
    musAddClose(true);play_("open");BS.overlays.toast(`3D model set for ${name}. Now fit it on the shelf`);await BS.ach.reloadThemes();musAfterModel(id);return}
  if(api.findModel){const r=await api.findModel(id,name,o.k).catch(e=>({error:String(e&&e.message||e)}));
    if(r&&r.ok){musAdd.wait=id;musAddClose(true);BS.overlays.toast(`Pick a free, downloadable ${name} model in your browser (check its licence) and save the .glb or .zip to Downloads. Blackstone puts it in as soon as it lands.`)}
    else{BS.overlays.toast((r&&r.error)||"Couldn't open the site");play_("error")}}}
S.libItems=[];
S.libSig="";
S.libCovers=new Map();;
S.movieItems=[];
S.movieSig="";;
const musLib=()=>S.libItems.concat(S.movieItems);
function movieRefresh(){if(!api.stremioLibrary)return Promise.resolve(S.movieItems);return api.stremioLibrary().then(l=>{const items=(Array.isArray(l)?l:[]).map(m=>({id:"stremio:"+m.id,sid:m.id,kind:"movie",type:m.type==="series"?"series":"movie",title:m.name,poster:m.poster||""})),sig=items.map(i=>i.id).join(",");if(sig!==S.movieSig){S.movieSig=sig;S.movieItems=items;if(S.mode==="museum"&&Museum.setLibrary)Museum.setLibrary(musLib())}return S.movieItems}).catch(()=>S.movieItems)}
function libRefresh(){movieRefresh();if(!api.library)return Promise.resolve(S.libItems);return api.library().then(l=>{const items=Array.isArray(l)?l:[],sig=items.map(i=>i.id).join(",");if(sig!==S.libSig){S.libSig=sig;S.libItems=items;S.libCovers.clear();if(S.mode==="museum"&&Museum.setLibrary)Museum.setLibrary(musLib())}return S.libItems}).catch(()=>S.libItems)}
function libCover(d){if(!S.libCovers.has(d.id))S.libCovers.set(d.id,(d.kind==="movie"?(api.stremioPoster?api.stremioPoster(d.sid,d.poster):Promise.resolve(null)):api.libraryCover(d.id)).then(u=>u||null,()=>{S.libCovers.delete(d.id);return null}));return S.libCovers.get(d.id)}
const rdr={open:false,item:null,src:null,doc:null,n:0,s:0,zoom:1,px:0,py:0,cache:new Map(),gen:0,dual:true};
function rdrEl(){let el=document.getElementById("libReader");if(!el){el=document.createElement("div");el.id="libReader";el.className="lib-reader";el.setAttribute("aria-hidden","true");
  el.innerHTML='<div class="lr-top"><div class="lr-title"></div><div class="lr-page"></div></div><div class="lr-stage"><div class="lr-pages"></div><div class="lr-wait">Loading…</div></div><nav class="hints lr-hints"></nav>';

  {const stg=el.querySelector(".lr-stage");let dr=null,tapT=0,tapAt=0,tx=0,ty=0;

    stg.addEventListener("pointerdown",e=>{if(e.button>0||e.target.closest(".lr-hints")||(window.BS_PINCH&&BS_PINCH.active()))return;if(dr&&dr.id!==e.pointerId){dr=null;return}dr={id:e.pointerId,t0:performance.now(),x:e.clientX,y:e.clientY,moved:false}});
    addEventListener("pointermove",e=>{if(!dr||!rdr.open||(window.BS_PINCH&&BS_PINCH.active()))return;const dx=e.clientX-dr.x,dy=e.clientY-dr.y;if(Math.abs(dx)+Math.abs(dy)>6)dr.moved=true;if(dr.moved&&rdr.zoom>1){rdrPan(-dx,-dy);dr.x=e.clientX;dr.y=e.clientY}});
    addEventListener("pointerup",e=>{const d=dr;if(d&&e.pointerId!==d.id)return;dr=null;if(!d||d.moved||!rdr.open||e.target.closest(".lr-hints")||(rdr.zAt||0)>d.t0)return;const t=performance.now(),x=e.clientX,y=e.clientY;
      if(e.pointerType==="mouse"){if(rdr.zoom<=1)rdrTurn(x<innerWidth/2?-1:1);return}
      if(t-tapAt<300&&Math.abs(x-tx)<40&&Math.abs(y-ty)<40){clearTimeout(tapT);tapAt=0;const z=BS_TOUCH.zoom&&BS_TOUCH.zoom();if(z&&z.set){z.set(rdr.zoom>1?1:2);play_("tick")}return}
      tapAt=t;tx=x;ty=y;clearTimeout(tapT);tapT=setTimeout(()=>{if(rdr.open&&rdr.zoom<=1)rdrTurn(x<innerWidth/2?-1:1)},260)})}
  el.addEventListener("wheel",e=>{e.preventDefault();rdrZoom(e.deltaY<0?1:-1)},{passive:false});
  document.body.appendChild(el)}return el}
const rdrSpread=s=>!rdr.dual?[s,-1]:s===0?[-1,0]:[2*s-1,2*s<rdr.n?2*s:-1];
const rdrCount=()=>!rdr.dual?rdr.n:1+Math.ceil(Math.max(0,rdr.n-1)/2);
function rdrLabel(){const [L,R]=rdrSpread(rdr.s);if(!rdr.dual)return `Page ${rdr.s+1} of ${rdr.n}`;return L<0?`Cover · ${rdr.n} pages`:R<0?`Page ${L+1} of ${rdr.n}`:`Pages ${L+1}–${R+1} of ${rdr.n}`}
async function libOpen(d,insert){
  if(d&&d.kind==="movie"&&!insert){BS.tv.museumWatch(d);return}
  if(rdr.open)return;const el=rdrEl();rdr.open=true;rdr.item=d;rdr.s=0;rdr.zoom=1;rdr.px=rdr.py=0;rdr.n=0;rdr.cache.clear();const gen=++rdr.gen;
  el.querySelector(".lr-title").textContent=d.title+(d.kind==="movie"?" · Insert":d.series?` · ${d.series}`:"");el.querySelector(".lr-page").textContent="";el.querySelector(".lr-pages").innerHTML="";el.querySelector(".lr-wait").textContent="Opening…";el.classList.add("on","waiting");el.setAttribute("aria-hidden","false");
  rdrHints();play_("flip");Museum.setPaused&&Museum.setPaused(true,"reader");el.classList.remove("has-ph");BS.bridge.bsCtxSoon();


  if(d.kind!=="movie")libCover(d).then(u=>{if(!u||gen!==rdr.gen||rdr.failed===gen||!el.classList.contains("waiting")||rdr.s>0)return;const box=el.querySelector(".lr-pages");if(box.querySelector(".lr-book"))return;
    const im=new Image();im.className="lr-ph";im.alt="";im.decoding="async";im.src=u;im.decode().then(()=>{if(gen!==rdr.gen||rdr.failed===gen||!el.classList.contains("waiting")||box.querySelector(".lr-book"))return;box.textContent="";box.appendChild(im);el.classList.add("has-ph")}).catch(()=>{})});
  try{const src=d.kind==="movie"?{type:"images",urls:await BS.reader.movieInsert(d)}:await api.libraryPages(d.id);if(gen!==rdr.gen)return;rdr.src=src;


    if(src.type==="pdf"){await BS.art.loadPdfJs();if(!window.pdfjsLib)throw new Error("PDF support didn't load");pdfjsLib.GlobalWorkerOptions.workerSrc="vendor/pdf.worker.min.js";const ranged=/^bsfile:/i.test(String(src.url||""));const doc=await pdfjsLib.getDocument(ranged?{url:src.url,isEvalSupported:false,disableAutoFetch:true,disableStream:true,rangeChunkSize:262144}:{url:src.url,isEvalSupported:false}).promise;if(gen!==rdr.gen){doc.destroy();return}rdr.doc=doc;rdr.n=doc.numPages}
    else{rdr.n=(src.urls||[]).length}
    if(!rdr.n)throw new Error("No pages found");
    rdrLayout();rdrShow()}
  catch(e){if(gen!==rdr.gen)return;rdr.failed=gen;el.classList.remove("has-ph");{const bx=el.querySelector(".lr-pages");if(bx&&!bx.querySelector(".lr-book"))bx.textContent=""} el.querySelector(".lr-wait").textContent="Couldn't open this one: "+(e&&e.message||e);api.log&&api.log("reader: "+(e&&e.message))}}
function libClose(){if(!rdr.open)return;rdr.open=false;rdr.gen++;clearTimeout(S.rdrZoomT);if(rdr.anim)rdr.anim.forEach(x=>{try{x.finish()}catch{}});rdr.turning=false;rdr.queued=null;const el=rdrEl();el.classList.remove("on","waiting","has-ph");el.setAttribute("aria-hidden","true");el.querySelector(".lr-pages").innerHTML="";rdr.cache.forEach(c=>{c.width=c.height=0});rdr.cache.clear();if(rdr.doc){try{rdr.doc.destroy()}catch{}rdr.doc=null}rdr.src=null;Museum.setPaused&&Museum.setPaused(false,"reader");play_("back");BS.museumUi.renderMusHints();BS.bridge.bsCtxSoon()}
function rdrLayout(){const was=rdrSpread(rdr.s)[0];rdr.dual=innerWidth/innerHeight>1.15;if(rdr.dual){rdr.s=was<=0?0:Math.ceil(was/2)}else rdr.s=Math.max(0,was)}
const rdrLoading=new Map();
function rdrPage(i,h){const key=i+"@"+h,gen=rdr.gen;if(rdr.cache.has(key)){const c=rdr.cache.get(key);rdr.cache.delete(key);rdr.cache.set(key,c);return Promise.resolve(c)}
  const lk=gen+":"+key;if(rdrLoading.has(lk))return rdrLoading.get(lk);
  const p=rdrPage0(i,h,key,gen).finally(()=>rdrLoading.delete(lk));rdrLoading.set(lk,p);return p}
async function rdrPage0(i,h,key,gen){
  const c=document.createElement("canvas"),x=c.getContext("2d");
  if(rdr.src.type==="pdf"){const pg=await rdr.doc.getPage(i+1),v0=pg.getViewport({scale:1}),v=pg.getViewport({scale:h/v0.height});c.width=Math.round(v.width);c.height=Math.round(v.height);x.fillStyle="#fff";x.fillRect(0,0,c.width,c.height);await pg.render({canvasContext:x,viewport:v}).promise;pg.cleanup()}
  else{const im=new Image();im.decoding="async";{const u0=rdr.src.urls[i];im.src=/^(blob|data):/.test(u0)?u0:u0+(u0.includes("?")?"&":"?")+"t="+Math.min(4096,Math.max(64,Math.round(h/64)*64))} await im.decode();const k=h/im.naturalHeight;c.width=Math.round(im.naturalWidth*k);c.height=h;x.drawImage(im,0,0,c.width,c.height)}
  if(gen!==rdr.gen){c.width=c.height=0;throw new Error("closed")}
  rdr.cache.set(key,c);for(const [k0,c0] of [...rdr.cache]){if(rdr.cache.size<=12)break;if(c0.isConnected||k0===key||rdr.turning&&rdr.keepNow&&rdr.keepNow.has(c0))continue;rdr.cache.delete(k0);c0.width=c0.height=0}return c}
function rdrBook(){const box=rdrEl().querySelector(".lr-pages");let b=box.querySelector(".lr-book");if(!b){box.innerHTML='<div class="lr-book"><div class="lr-slot l"></div><div class="lr-slot r"></div><div class="lr-spine"></div></div>';b=box.firstChild}return b}
function rdrPut(slot,c){slot.textContent="";if(c){c.className="lr-canvas";slot.appendChild(c)}slot.classList.toggle("lr-empty",!c)}
function rdrShift(L,R){return !rdr.dual?"0%":L<0?"-25%":R<0?"25%":"0%"}
function rdrPx(){const st=rdrEl().querySelector(".lr-stage").getBoundingClientRect();return Math.min(3600,Math.round(st.height*rdr.zoom*Math.min(2,devicePixelRatio||1)))}
async function rdrShow(){
  const el=rdrEl(),gen=rdr.gen,s=rdr.s,[L,R]=rdrSpread(s),h=rdrPx();
  el.querySelector(".lr-page").textContent=rdrLabel();BS.bridge.bsCtxSoon();
  try{const [cl,cr]=await Promise.all([L,R].map(i=>i>=0&&i<rdr.n?rdrPage(i,h).catch(()=>null):null));if(gen!==rdr.gen||s!==rdr.s||rdr.turning)return;if(!cl&&!cr)throw new Error("no page");
    const b=rdrBook(),c0=cr||cl;b.classList.toggle("lr-one",!rdr.dual);if(c0)b.style.aspectRatio=String((rdr.dual?2:1)*c0.width/c0.height);
    if(rdr.dual){rdrPut(b.querySelector(".lr-slot.l"),cl);rdrPut(b.querySelector(".lr-slot.r"),cr)}else{rdrPut(b.querySelector(".lr-slot.l"),cl);rdrPut(b.querySelector(".lr-slot.r"),null)}
    b.style.transform=`translateX(${rdrShift(L,R)})`;b.classList.toggle("lr-solo",!rdr.dual||L<0||R<0);el.classList.remove("waiting","has-ph");rdrApply();rdrAhead(s,h)}
  catch(e){if(gen===rdr.gen){el.classList.remove("has-ph");el.querySelector(".lr-wait").textContent="This page didn't load";el.classList.add("waiting")}}}
function rdrAhead(s,h){[s+1,s-1,s+2].forEach(k=>{if(k<0||k>=rdrCount())return;rdrSpread(k).filter(i=>i>=0&&i<rdr.n&&!rdr.cache.has(i+"@"+h)).forEach(i=>rdrPage(i,h).catch(()=>{}))})}
function rdrApply(){const box=rdrEl().querySelector(".lr-pages");box.style.transform=`translate(${rdr.px}px,${rdr.py}px)`;box.style.height=(rdr.zoom*100)+"%"}
function rdrClampPan(){const st=rdrEl().querySelector(".lr-stage").getBoundingClientRect(),box=rdrEl().querySelector(".lr-pages").getBoundingClientRect(),mx=Math.max(0,(box.width-st.width)/2+40),my=Math.max(0,(st.height*rdr.zoom-st.height)/2+40);rdr.px=Math.max(-mx,Math.min(mx,rdr.px));rdr.py=Math.max(-my,Math.min(my,rdr.py))}
function rdrTurn(d,fast){if(!rdr.n)return;if(rdr.turning){rdr.queued=d;if(rdr.anim)rdr.anim.forEach(a=>{try{a.playbackRate=4}catch{}});return}
  const ns=Math.max(0,Math.min(rdrCount()-1,rdr.s+d));if(ns===rdr.s){play_("error");return}
  rdr.px=rdr.py=0;rdrApply();
  const el=rdrEl(),b=el.querySelector(".lr-book");if(!b||!b.querySelector("canvas")){rdr.s=ns;rdrShow();play_("flip");return}
  rdrFlip(d,ns,fast).catch(()=>{rdr.turning=false;rdr.anim=null;rdr.keepNow=null;rdr.queued=null;if(rdr.open){rdr.s=ns;rdrShow()}})}
async function rdrFlip(d,ns,fast){
  rdr.turning=true;const gen=rdr.gen,h=rdrPx(),dual0=rdr.dual,el=rdrEl(),b=rdrBook(),[L0,R0]=rdrSpread(rdr.s),[L1,R1]=rdrSpread(ns);
  const pg=i=>i>=0&&i<rdr.n?rdrPage(i,h):Promise.resolve(null);

  const [front,back,under,keep]=await Promise.all(rdr.dual?(d>0?[pg(R0),pg(L1),pg(R1),pg(L0)]:[pg(L0),pg(R1),pg(L1),pg(R0)]):(d>0?[pg(L0),null,pg(L1),null]:[pg(L1),null,pg(L0),null]).map(p=>p||Promise.resolve(null)));
  if(gen!==rdr.gen){rdr.turning=false;return}
  if(rdr.dual!==dual0){rdr.turning=false;rdr.queued=null;rdrShow();return}
  rdr.keepNow=new Set([front,back,under,keep].filter(Boolean));
  rdr.s=ns;el.querySelector(".lr-page").textContent=rdrLabel();play_("flip");
  const dur=fast||rdr.queued!=null?240:620,ease="cubic-bezier(.36,.06,.24,1)";
  const sl=b.querySelector(".lr-slot.l"),sr=b.querySelector(".lr-slot.r");

  if(rdr.dual){if(d>0){rdrPut(sr,under);rdrPut(sl,keep)}else{rdrPut(sl,under);rdrPut(sr,keep)}}else rdrPut(sl,under);
  const sheet=document.createElement("div");sheet.className="lr-turn "+(rdr.dual?(d>0?"r":"l"):"one");
  sheet.innerHTML='<div class="lr-face f"><i class="lr-shade"></i></div><div class="lr-face b"><i class="lr-shade"></i></div>';
  const ff=sheet.querySelector(".f"),fb=sheet.querySelector(".b");if(front){front.className="lr-canvas";ff.prepend(front)}else ff.classList.add("blank");if(back){back.className="lr-canvas";fb.prepend(back)}else fb.classList.add("blank");
  const cast=document.createElement("i");cast.className="lr-cast "+(rdr.dual?(d>0?"r":"l"):"one");b.append(sheet,cast);

  const from=rdr.dual?0:(d>0?0:-180),to=rdr.dual?(d>0?-180:180):(d>0?-180:0);
  const rot=[{transform:`rotateY(${from}deg)`},{transform:`rotateY(${(from+to)/2}deg) translateZ(14px)`,offset:.5},{transform:`rotateY(${to}deg)`}];
  const anims=[sheet.animate(rot,{duration:dur,easing:ease,fill:"forwards"}),
    ff.querySelector(".lr-shade").animate([{opacity:0},{opacity:.55,offset:.48},{opacity:.55}],{duration:dur,easing:ease,fill:"forwards"}),
    fb.querySelector(".lr-shade").animate([{opacity:.6},{opacity:.6,offset:.52},{opacity:0}],{duration:dur,easing:ease,fill:"forwards"}),
    cast.animate([{opacity:0},{opacity:.85,offset:.45},{opacity:0}],{duration:dur,easing:ease,fill:"forwards"}),
    b.animate([{transform:getComputedStyle(b).transform==="none"?"translateX(0%)":b.style.transform||"translateX(0%)"},{transform:`translateX(${rdrShift(L1,R1)})`}],{duration:dur,easing:ease,fill:"forwards"})];
  rdr.anim=anims;
  await anims[0].finished.catch(()=>{});
  anims.forEach(a=>{try{a.cancel()}catch{}});sheet.remove();cast.remove();rdr.anim=null;rdr.turning=false;rdr.keepNow=null;
  if(gen!==rdr.gen)return;
  if(rdr.dual!==dual0||rdrPx()!==h){rdrShow();if(rdr.queued!=null){const q=rdr.queued;rdr.queued=null;rdrTurn(q,true)}return}

  const [cl,cr]=rdr.dual?(d>0?[back,under]:[under,back]):[under,null];b.style.transform=`translateX(${rdrShift(L1,R1)})`;b.classList.toggle("lr-solo",!rdr.dual||L1<0||R1<0);
  if(rdr.dual){rdrPut(sl,cl);rdrPut(sr,cr)}else rdrPut(sl,cl);
  rdrAhead(ns,h);
  if(rdr.queued!=null){const q=rdr.queued;rdr.queued=null;rdrTurn(q,true)}}
S.rdrZoomT=0;;
function rdrZoom(d){const z=Math.max(1,Math.min(3,d>0?rdr.zoom*1.25:rdr.zoom/1.25));rdr.zAt=performance.now();if(Math.abs(z-rdr.zoom)<.01)return;rdr.zoom=z<1.05?1:z;if(rdr.zoom===1)rdr.px=rdr.py=0;rdrClampPan();rdrApply();clearTimeout(S.rdrZoomT);S.rdrZoomT=setTimeout(rdrShow,180)}
function rdrPan(dx,dy){if(rdr.zoom<=1&&!dx)return;rdr.px-=dx;rdr.py-=dy;rdrClampPan();rdrApply()}
function rdrHints(){const h=rdrEl().querySelector(".lr-hints"),pad=S.inputMode==="pad";h.innerHTML="";[[pad?["L"]:["←","→"],"Turn page"],[pad?["L2","R2"]:["+","−"],"Zoom"],[pad?["R"]:["W","A","S","D"],"Move"],[pad?["o"]:["Esc"],"Close"]].forEach(([keys,label])=>{const b=document.createElement("button");b.type="button";b.className="hint";b.innerHTML=`<span class="keys">${(pad?keys.map(BS.padui.glyph):keys.map(k=>`<span class="g">${k}</span>`)).join("")}</span><span>${label}</span>`;h.appendChild(b)})}
function rdrKey(e){const k=e.key;if(k==="ArrowLeft"||k==="PageUp")rdrTurn(-1);else if(k==="ArrowRight"||k==="PageDown"||k===" ")rdrTurn(1);else if(k==="+"||k==="="||k==="ArrowUp")rdrZoom(1);else if(k==="-"||k==="_"||k==="ArrowDown")rdrZoom(-1);else if(/^[wasdWASD]$/.test(k)){const q=k.toLowerCase();rdrPan(q==="a"?-80:q==="d"?80:0,q==="w"?-80:q==="s"?80:0)}else if(k==="Escape"||k==="Backspace"||k==="Enter")libClose();else return false;return true}
function rdrPad(gp,t,B,ax){const tv=b=>{const x=gp.buttons[b];return x?Math.max(x.value||0,x.pressed?1:0):0},tz=(tv(7)>.45?1:0)-(tv(6)>.45?1:0);if(tz&&(tz!==S.musHeld.lz||t-(S.musHeld.lzT||0)>200)){S.musHeld.lzT=t;rdrZoom(tz)}S.musHeld.lz=tz;
  const h=(B(15)||ax[0]>.6)?1:(B(14)||ax[0]<-.6)?-1:0;if(h&&h!==S.musHeld.lh){rdrTurn(h);S.musHeld.lhT=t}else if(h&&t-(S.musHeld.lhT||t)>420&&!rdr.turning){S.musHeld.lhT=t-180;rdrTurn(h,true)}S.musHeld.lh=h;
  const [sx,sy]=BS.attract.stickDZ(ax[2]||0,ax[3]||0,.2);if(sx||sy)rdrPan(sx*22*S.padF,sy*22*S.padF);BS.gamepad.edge(gp,1,()=>libClose());BS.gamepad.edge(gp,0,()=>rdrTurn(1))}
addEventListener("resize",()=>{if(rdr.open&&rdr.n){rdrLayout();rdrShow()}});
setTimeout(()=>{libRefresh()},2500);
S.musFind={open:false,el:null};;
addEventListener("bs-library-changed",()=>{if(S.mode==="museum")libRefresh()});
function museumFind(kind){if(S.mode!=="museum"||!window.BlackstoneIA)return;if(S.musRoom.open)musRoomClose();
  let el=document.getElementById("musFind");if(!el){el=document.createElement("aside");el.id="musFind";el.className="mus-find";el.innerHTML='<div class="mf-head"><div class="mf-title">Find magazines &amp; guides</div><button type="button" class="btn small mf-close">Close</button></div><div class="mf-body"></div>';el.querySelector(".mf-close").onclick=()=>musFindClose();$("museum").appendChild(el)}
  S.musFind.open=true;S.musFind.el=el;el.classList.add("on");BlackstoneIA.mount(el.querySelector(".mf-body"),kind);play_("panel");
  setTimeout(()=>{const f=el.querySelector(".ia-chips .chip")||el.querySelector("button");if(f)f.focus()},60);BS.museumUi.renderMusHints()}
function musFindClose(){if(!S.musFind.open)return;S.musFind.open=false;const el=S.musFind.el;if(el){el.classList.remove("on");BlackstoneIA.unmount(el.querySelector(".mf-body"))}play_("back");
  {const n=window.BlackstoneIA&&BlackstoneIA.running?BlackstoneIA.running():0;if(n)BS.overlays.toast(`${n} download${n>1?"s":""} carry on: ${n>1?"they turn":"it turns"} up on the rack when done`)}libRefresh();BS.museumUi.renderMusHints()}
function musFindFocusables(){const el=S.musFind.el;return el?[...el.querySelectorAll("button:not([disabled]),input")].filter(x=>x.offsetParent&&!x.closest(".mf-head")):[]}
function musFindSections(){const b=S.musFind.el&&S.musFind.el.querySelector(".mf-body");if(!b)return[];return [...b.children].map(c=>[...c.querySelectorAll("button:not([disabled]),input")].concat(c.matches("button:not([disabled]),input")?[c]:[]).filter(x=>x.offsetParent)).filter(l=>l.length)}
function spatialNext(list,cur,dir){const r=cur.getBoundingClientRect(),cx=r.left+r.width/2,cy=r.top+r.height/2;let best=null,bs=1e9;
  for(const x of list){if(x===cur)continue;const c=x.getBoundingClientRect();if(!c.width&&!c.height)continue;let main,side;
    if(dir==="down"||dir==="up"){main=dir==="down"?c.top-r.bottom:r.top-c.bottom;if(main<-r.height/2)continue;main=Math.max(0,main);side=Math.max(0,c.left-r.right,r.left-c.right);if(!side)side=Math.abs((c.left+c.width/2)-cx)*.05}
    else{main=dir==="right"?c.left-r.right:r.left-c.right;if(main<-r.width/2)continue;main=Math.max(0,main);if(c.bottom<=r.top+2||c.top>=r.bottom-2)continue;side=Math.abs((c.top+c.height/2)-cy)*.05}
    const sc=main+side*2.5;if(sc<bs){bs=sc;best=x}}
  return best}
function musFindFocus(x,d){x.focus({preventScroll:true});BS.gamepad.revealIn(x);play_("tick",{dir:d})}
function musFindStep(dir){const f=musFindFocusables();if(!f.length)return;let a=document.activeElement;
  const box=S.musFind.el.querySelector(".mf-body").getBoundingClientRect();

  if(!f.includes(a)||(()=>{const r=a.getBoundingClientRect();return r.bottom<box.top||r.top>box.bottom})()){const mid=(box.top+box.bottom)/2;let b=f[0],bd=1e9;for(const x of f){const r=x.getBoundingClientRect(),dd=Math.abs((r.top+r.bottom)/2-mid);if(r.bottom>=box.top&&r.top<=box.bottom&&dd<bd){bd=dd;b=x}}musFindFocus(b,1);return}
  const n=spatialNext(f,a,dir);if(n)musFindFocus(n,dir==="left"||dir==="up"?-1:1);else play_("error")}
function musFindSection(d){const secs=musFindSections();if(!secs.length)return;const a=document.activeElement;let i=secs.findIndex(l=>l.includes(a));
  const j=i<0?0:Math.max(0,Math.min(secs.length-1,i+d));if(j===i){play_("error");return}musFindFocus(secs[j][0],d)}
function musFindScroll(dy){const b=S.musFind.el&&S.musFind.el.querySelector(".mf-body");if(b)b.scrollTop+=dy}
function musFindKey(k){const IA=window.BlackstoneIA;if(k==="back"){if(IA&&IA.back&&IA.back()){play_("back");BS.museumUi.renderMusHints();return}return musFindClose()}
  if(k==="ok"){const a=document.activeElement;if(a&&S.musFind.el.contains(a)){if(a.tagName==="INPUT"){if(S.inputMode==="pad"&&IA&&IA.osk){IA.osk();play_("panel");BS.museumUi.renderMusHints();return}a.blur();return}a.click();if(IA&&IA.typing)setTimeout(BS.museumUi.renderMusHints,0)}return}musFindStep(k)}
BS.museumRoom={MUS_ADD,MUS_ROOM,MUS_ROOM_DEF,MUS_SCENES,libClose,libCover,libOpen,libRefresh,movieRefresh,musAdd,musAddClose,musAddEl,musAddKey,musAddOpen,musAddRender,musAfterModel,musApplyStyle,musFindClose,musFindFocus,musFindFocusables,musFindKey,musFindScroll,musFindSection,musFindSections,musFindStep,musFitAt,musFitClose,musFitCtlOpts,musFitEl,musFitKey,musFitLines,musFitOpen,musFitRender,musFitSet,musLib,musLightNow,musRoomClose,musRoomEl,musRoomKey,musRoomKeys,musRoomOpen,musRoomRender,musRoomRows,musSetOpt,musStyle,museumFind,rdr,rdrAhead,rdrApply,rdrBook,rdrClampPan,rdrCount,rdrEl,rdrFlip,rdrHints,rdrKey,rdrLabel,rdrLayout,rdrLoading,rdrPad,rdrPage,rdrPage0,rdrPan,rdrPut,rdrPx,rdrShift,rdrShow,rdrSpread,rdrTurn,rdrZoom,spatialNext};
})();
