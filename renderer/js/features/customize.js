(function(){
"use strict";
const BS=window.BS,S=BS.S;
const {$,ANDROID,api,cur,play_}=BS.core;
S.pendingNote="";;
function manualNote(list){if(!list||!list.length)return"";const up=list.filter(x=>x.upgraded).length,names=list.slice(0,2).map(x=>x.title).join(", ")+(list.length>2?` and ${list.length-2} more`:"");
  return up===list.length?`Swapped in sharper or English manuals for ${list.length} game${list.length===1?"":"s"}: ${names}`:up?`New and improved manuals for ${list.length} games: ${names}`:`Added manuals for ${list.length} game${list.length===1?"":"s"}: ${names}`}
setInterval(()=>{if(S.pendingNote&&S.mode==="browse"&&!BS.nav.sysBusy()){BS.overlays.toast(S.pendingNote);S.pendingNote=""}},1500);
api.onUpdate&&api.onUpdate(r=>BS.notes.noteUpdate(r));
api.onLibraryChanged&&api.onLibraryChanged(info=>{const note=info&&manualNote(info.manualUpdates);

  const rk=info&&info.rechecked&&info.rechecked.moved?`✓ Manuals checked: ${info.rechecked.moved} set aside and looked up again`:"";
  if((S.mode!=="browse"&&S.mode!=="details")||BS.nav.sysBusy()){S.pendingRefresh=true;if(rk||note)S.pendingNote=rk||note;return}
  const artSaid=info&&info.covers&&BS.qm.ARTC.said===info.covers&&performance.now()-(BS.qm.ARTC.saidAt||0)<20000;if(artSaid)BS.qm.ARTC.said=0;
  const msgs=[note,info&&info.covers&&!artSaid?`Added covers for ${info.covers} new game${info.covers===1?"":"s"}`:"",info&&info.manuals?`Added the built-in manual for ${info.manuals} Wii U game${info.manuals===1?"":"s"}`:"",info&&info.onlineManuals?`Added manuals for ${info.onlineManuals} game${info.onlineManuals===1?"":"s"}`:""].filter(Boolean);

  if((window.BS_BUSY&&BS_BUSY())||performance.now()-S.lastInputAt<800){S.pendingRefresh=true;const L=S.libLater||(S.libLater={msgs:[],rk:"",n0:libGames(),watch:false});L.msgs.push(...msgs);if(rk)L.rk=rk;if(info&&info.watch)L.watch=true;return}
  msgs.forEach(m=>BS.overlays.toast(m));if(rk)BS.overlays.toastDone(rk);
  const n0=libGames();Promise.resolve(BS.reveal.refresh(true)).then(()=>libAfter(n0,info&&info.watch))});
function libGames(){return S.allShelves.reduce((a,sh)=>a+((sh.games||[]).filter(g=>g.kind==="rom").length),0)}
function libAfter(n0,watch){if(BS.qm.qm.open)BS.qm.qsSoft();const n=libGames()-n0;if(watch&&n>0)BS.overlays.toast(`${n} new game${n===1?"":"s"} found`+(BS.museumRoom.musStyle().mail!==false?(n===1?" · it's":" · they're")+" waiting for you in the museum mail":""))}
const FRONT_SLOT=new Set(["wii","wiiu","ps2","ps3","ps4","ps5","x360"]);
const BUILTIN_MODEL={pc:"models/pc.glb"},BUILTIN_OPTS={pc:{museumYaw:30}};
function modelOpts(id){const t=S.themes[id]||{};return Object.assign({slot:FRONT_SLOT.has(id)?"front":"top"},!t.model&&BUILTIN_OPTS[id]||{},t.modelOpts||{})}
S.pmT=0;;
function preloadModel(){if(!BS.insert.INSERT_3D)return;clearTimeout(S.pmT);S.pmT=setTimeout(function tryPM(){
  const s=cur(),t=s&&S.themes[s.id];if(!(t&&t.model&&window.ConsoleModel)||ConsoleModel.ready(t.model))return;
  if(!S.revealedAt||performance.now()-S.revealedAt<2500||performance.now()-S.lastInputAt<1200||(S.mode!=="browse"&&S.mode!=="details")||document.hidden){S.pmT=setTimeout(tryPM,700);return}
  const go=()=>{if(cur()!==s){preloadModel();return}BS.boot.bootMark("model");ConsoleModel.load(t.model,modelOpts(s.id)).then(ok=>{BS.boot.bootMark("model-done");if(ok===false)BS.overlays.toast(`Couldn't use your 3D console: ${ConsoleModel.error()||"unknown error"}`)})};
  window.requestIdleCallback?requestIdleCallback(go,{timeout:2000}):go()},400)}
S.custSel=null;
S.czPick=null;;
const CZ_SRC={commons:"Commons"};
function czPickHtml(name){const p=S.czPick,B=(a,l,pr)=>`<button class="chip${pr?" primary":""}" type="button" data-a="${a}">${l}</button>`,web=typeof api.findLogoWeb==="function"?B("weblogo","Search the web"):"";
  if(p.state==="load"||(!p.list.length&&p.more==="load"))return `<div class="cz-pick"><div class="cz-pnote">Looking for ${BS.qm.qsEsc(name)} logos…</div></div>`;
  if(!p.list.length)return `<div class="cz-pick"><div class="cz-pnote">${BS.qm.qsEsc(p.state==="err"?p.msg:(p.offline||p.moreOffline)?"Couldn't reach Wikimedia Commons. Check the internet connection and try again.":`No free ${name} logos on Wikimedia Commons.${web?" Search the web finds more.":""}`)}</div><div class="cz-btns">${B("findlogo","Try again",!web)}${web?B("weblogo","Search the web",1):""}${B("closepick","Close")}</div></div>`;
  const note=p.more==="load"?"Searching Wikimedia Commons for more…":p.more==="err"?"Couldn't search Wikimedia Commons for more right now.":`Free logos from Wikimedia Commons, each with its licence.${web?" Not the one? Search the web.":""}`;
  return `<div class="cz-pick"><div class="cz-pcards">${p.list.map(c=>`<button class="cz-lcard" type="button" data-a="uselogo" data-k="${BS.qm.qsEsc(c.key)}"${p.busy?" disabled":""}><span class="cz-lim${c.dark?" dark":""}"><img alt="" src="${BS.qm.qsEsc(c.preview)}"></span><span class="cz-lname">${BS.qm.qsEsc(p.busy===c.key?"Saving…":c.label)}</span><span class="cz-lsrc">${BS.qm.qsEsc([CZ_SRC[c.source]||c.source,c.licence,c.by&&c.by!==c.source?"by "+c.by:""].filter(Boolean).join(" · "))}</span></button>`).join("")}</div><div class="cz-pnote">${BS.qm.qsEsc(note)}</div><div class="cz-btns">${web}${B("closepick","Close")}</div></div>`}
document.addEventListener("error",e=>{const t=e.target;if(t&&t.matches&&t.matches(".cz-lim img")){const c=t.closest(".cz-lcard");if(c)c.hidden=true}},true);
function czDark(src){return new Promise(ok=>{const im=new Image();im.onload=()=>{try{const W=48,H=Math.max(1,Math.round(48*im.naturalHeight/Math.max(1,im.naturalWidth))),c=document.createElement("canvas");c.width=W;c.height=H;const x=c.getContext("2d",{willReadFrequently:true});x.drawImage(im,0,0,W,H);const d=x.getImageData(0,0,W,H).data;let n=0,l=0;for(let i=0;i<d.length;i+=4){if(d[i+3]<128)continue;n++;l+=.2126*d[i]+.7152*d[i+1]+.0722*d[i+2]}ok(n>0&&l/n<70)}catch{ok(false)}};im.onerror=()=>ok(null);im.src=src})}
function czPickFocus(sel){if(S.mode!=="customize")return;const f=$("setRows").querySelector(sel||".cz-lcard:not([disabled]):not([hidden]),.cz-pick .chip")||$("setRows").querySelector('[data-a="findlogo"]');if(f){BS.overlays.padSet($("customize"),f);BS.gamepad.revealIn(f)}}
async function czFindLogo(id,name){if(!api.findLogos)return;const p=S.czPick={id,state:"load",list:[]};renderCustomize();czPickFocus('[data-a="findlogo"]');
  let r;try{r=await api.findLogos(id)}catch(e){r={ok:false,error:e.message}}
  if(S.czPick!==p||S.mode!=="customize"||S.custSel!==id)return;
  if(r&&r.ok){let L=r.list||[];await Promise.all(L.map(async c=>{c.dark=await czDark(c.preview)}));L=L.filter(c=>c.dark!==null);if(S.czPick!==p||S.mode!=="customize"||S.custSel!==id)return;p.state="ok";p.list=L;p.offline=!!r.offline}else{p.state="err";p.msg=(r&&r.error)||"Couldn't look for logos"}

  if(p.state==="ok")p.more="load";
  if(p.list.length||p.state!=="ok"){play_(p.list.length?"open":"error");renderCustomize();czPickFocus()}else{renderCustomize();czPickFocus('[data-a="findlogo"]')}
  if(p.state!=="ok")return;
  let m;try{m=await api.findLogos(id,true)}catch(e){m={ok:false,error:e.message}}
  if(S.czPick!==p||S.mode!=="customize"||S.custSel!==id)return;
  let M=[];if(m&&m.ok){M=m.list||[];await Promise.all(M.map(async c=>{c.dark=await czDark(c.preview)}));M=M.filter(c=>c.dark!==null);if(S.czPick!==p||S.mode!=="customize"||S.custSel!==id)return}
  const was=$("setRows").querySelector(".cz-pick .pad-focus"),wk=was&&was.dataset.k,wa=was&&was.dataset.a,first=!p.list.length;
  p.list=p.list.concat(M);p.more=m&&m.ok?"done":"err";p.moreOffline=!!(m&&m.offline);
  renderCustomize();
  if(first){play_(p.list.length?"open":"error");czPickFocus()}else czPickFocus(wk?`.cz-lcard[data-k="${CSS.escape(wk)}"]`:wa?`.cz-pick [data-a="${CSS.escape(wa)}"]`:undefined)}
async function czUseLogo(id,name,key){const p=S.czPick;if(!p||p.busy||p.id!==id)return;p.busy=key;renderCustomize();czPickFocus(`.cz-lcard[data-k="${CSS.escape(key)}"]`);
  let r;try{r=await api.useLogo(id,key)}catch(e){r={ok:false,error:e.message}}
  if(S.czPick!==p)return;p.busy=null;
  if(r&&r.ok){S.czPick=null;play_("open");BS.overlays.toast(`New logo for ${name}. Restore previous brings the old one back`);await BS.ach.reloadThemes();czPickFocus('[data-a="restorelogo"]')}
  else{play_("error");BS.overlays.toast((r&&r.error)||"Couldn't use that logo");renderCustomize();czPickFocus(`.cz-lcard[data-k="${CSS.escape(key)}"]`)}}
function czClosePick(){if(!S.czPick)return false;S.czPick=null;play_("tick",{dir:-1});renderCustomize();czPickFocus('[data-a="findlogo"]');return true}
function renderCustomize(){

  if(!ANDROID)for(const s of S.shelves)if(s&&s.kind==="console"&&!BS.ach.THEME_IDS.some(x=>x[0]===s.id))BS.ach.THEME_IDS.splice(BS.ach.THEME_IDS.findIndex(x=>x[0]==="pc"),0,[s.id,s.name,true]);
  const box=$("setRows");box.innerHTML="";
  if(!S.custSel||!BS.ach.THEME_IDS.some(x=>x[0]===S.custSel))S.custSel=(cur()&&BS.ach.THEME_IDS.some(x=>x[0]===cur().id))?cur().id:BS.ach.THEME_IDS[0][0];
  const tabs=document.createElement("div");tabs.className="cz-tabs";
  BS.ach.THEME_IDS.forEach(([tid,tname])=>{const b=document.createElement("button");b.type="button";b.className="cz-tab"+(tid===S.custSel?" on":"");b.textContent=tname;b.onclick=()=>{if(S.custSel===tid)return;S.custSel=tid;S.czPick=null;play_("tick",{dir:1});renderCustomize();const f=$("setRows").querySelector(".cz-tab.on");if(f)BS.overlays.padSet($("customize"),f)};tabs.appendChild(b)});
  box.appendChild(tabs);
  BS.ach.THEME_IDS.filter(x=>x[0]===S.custSel).forEach(([id,name,isConsole])=>{
    const t=S.themes[id]||{};const sc=S.cfgInfo&&S.cfgInfo.config.systems[id];
    const row=document.createElement("div");row.className="set-row cz";


    const can=k=>typeof api[k]==="function",FILE=!ANDROID&&can("setTheme")&&can("pick"),
      CAN={logo:FILE,boot:FILE,console:FILE,model:FILE,ctl:FILE,media:FILE,findmodel:can("findModel"),restorelogo:can("restoreLogo"),folder:can("openThemeFolder"),rmlogo:can("removeTheme")};
    const B=(a,label,primary)=>(CAN[/^rm/.test(a)?"rmlogo":a]===false)?"":`<button class="chip${primary?" primary":""}" type="button" data-a="${a}">${label}</button>`;
    const R=(title,state,btns,note)=>!btns?"":`<div class="cz-row"><div class="cz-l"><b>${title}</b><span>${state}</span>${note?`<small>${note}</small>`:""}</div><div class="cz-btns">${btns}</div></div>`;
    const media=BS.insert.mediaWord(id),autoBoot=!sc||sc.bootOnLaunch!==false;
    row.innerHTML=`<div class="set-head"><div class="set-thumb"></div><div class="set-name"></div></div>`+
      R("Logo",t.logo?"Your image":"Built-in wordmark",B("logo",t.logo?"Replace":"Add image",!t.logo)+(isConsole&&api.findLogos?B("findlogo","Find a logo"):"")+(t.logoPrev?B("restorelogo","Restore previous"):"")+(t.logo?B("rmlogo","Remove"):""),isConsole&&api.findLogos&&!(S.czPick&&S.czPick.id===id)?(api.findLogoWeb?"Find a logo: free logos from Wikimedia Commons, or search the web":"Find a logo: free logos from Wikimedia Commons"):"")+
      (S.czPick&&S.czPick.id===id?czPickHtml(name):"")+
      (isConsole?R("3D console",t.model?"Your 3D model":"Built-in",B("model",t.model?"Replace":"Add model",!t.model)+B("findmodel","Find a model")+(t.model?B("fit","Fit on shelf")+(BS.insert.INSERT_3D?B("testmodel","Test"):"")+B("rmmodel","Remove"):""),BS.insert.INSERT_3D?"Shown in the start-up animation and on its museum shelf":"Stands on its museum shelf (Fit on shelf takes you there)")+

        (BS.insert.INSERT_3D||t.console?R("Console picture",t.console?"Your image":"None",(BS.insert.INSERT_3D?B("console",t.console?"Replace":"Add image"):"")+(t.console?B("rmconsole","Remove"):""),BS.insert.INSERT_3D?"A flat picture, used when there's no 3D model":"Not shown anywhere at the moment (it was for the old start-up animation)"):"")+
        R("Controller",t.controller?"Your 3D model":"None added",B("ctl",t.controller?"Replace":"Add model")+(t.controller?B("rmcontroller","Remove"):""),"Lies on the museum shelf; Fit on shelf can also use one from the console model")+
        R(media,t.media?"Your 3D model":"Built-in",B("media",t.media?"Replace":"Add model")+(t.media?B("rmmedia","Remove"):""))+
        R("Boot video",t.boot?"Your video":"Built-in intro",B("boot",t.boot?"Replace":"Add video")+B("preview","Preview")+(t.boot?B("rmboot","Remove"):"")+`<button class="chip cz-toggle${autoBoot?" on":""}" type="button" data-a="bootauto" aria-pressed="${autoBoot}">${autoBoot?"Plays on launch":"Off on launch"}</button>`,sc&&sc.insertAnim!==false&&!t.boot?"No video added: with the boot screen on (Settings → this console) games start on that instead of the built-in intro":""):"")+

      (id==="pc"?R("3D PC",t.model?"Your 3D model":"Built-in gaming PC",B("model",t.model?"Replace":"Add model",!t.model)+B("findmodel","Find a model")+B("fit","Fit on shelf")+(t.model?B("rmmodel","Remove"):""),"Stands on the PC shelf in the museum. Your own .glb replaces the built-in one; Remove brings it back"):"")+
      R("Files","themes\\"+id,B("folder","Open folder"));
    row.querySelector(".set-name").textContent=name;
    const th=row.querySelector(".set-thumb");if(t.logo){const im=new Image();im.src=t.logo;im.alt="";th.appendChild(im)}else{const sp=document.createElement("span");sp.textContent=name;th.appendChild(sp)}
    row.addEventListener("click",async ev=>{const a=ev.target.closest("[data-a]");if(!a)return;const act=a.dataset.a;
      try{
        if(act==="logo"||act==="boot"||act==="console"){const img=act!=="boot";const f=await api.pick({kind:"file",title:act==="logo"?`Choose a ${name} logo`:act==="console"?`Choose a ${name} console image (transparent PNG works best)`:`Choose a ${name} boot video`,filters:img?[{name:"Images",extensions:["png","svg","webp","jpg"]}]:[{name:"Videos",extensions:["mp4","webm","mov"]}]});if(f){await api.setTheme(id,act,f);BS.overlays.toast(act==="logo"?`Logo set for ${name}`:act==="console"?`Console image set for ${name}`:`Boot video set for ${name}`);BS.ach.reloadThemes()}}
        else if(act==="model"){const f=await api.pick({kind:"file",title:`Choose a ${name} 3D model (.glb)`,filters:[{name:"3D models",extensions:["glb","gltf"]}]});if(f){await api.setTheme(id,"model",f);BS.overlays.toast(`3D model set for ${name}. Use Fit on shelf to check which way it faces`);await BS.ach.reloadThemes();if(BS.insert.INSERT_3D)BS.insert.testModel(id)}}
        else if(act==="fit"){BS.museumRoom.musFitAt(id)}
        else if(act==="findlogo"){czFindLogo(id,name)}
        else if(act==="uselogo"){czUseLogo(id,name,a.dataset.k)}
        else if(act==="closepick"){czClosePick()}
        else if(act==="weblogo"){const r=await api.findLogoWeb(id);BS.overlays.toast(r&&r.ok?`Save a ${name} logo to Downloads (a PNG with a see-through background looks best). Blackstone uses the first picture that lands there in the next 15 minutes.`:(r&&r.error)||"Couldn't start")}
        else if(act==="restorelogo"){await api.restoreLogo(id);play_("open");BS.overlays.toast(`Earlier logo back for ${name}`);await BS.ach.reloadThemes();czPickFocus('[data-a="restorelogo"],[data-a="logo"]')}
        else if(act==="ctl"){const f=await api.pick({kind:"file",title:`Choose a ${name} controller model (.glb)`,filters:[{name:"3D models",extensions:["glb","gltf"]}]});if(f){await api.setTheme(id,"controller",f);await api.saveConsoleFit(id,{controller:"file"}).catch(()=>{});BS.overlays.toast(`Controller set for ${name}. It lies on the museum shelf in front of the name plate`);BS.ach.reloadThemes()}}
        else if(act==="testmodel"){BS.insert.testModel(id)}
        else if(act==="findmodel"){const r=await api.findModel(id,name,"sketchfab");BS.overlays.toast(r&&r.ok?`Pick a free, downloadable ${name} model in your browser — check its licence — and save the .glb (or .zip) to Downloads. Blackstone installs it as soon as it lands.`:(r&&r.error)||"Couldn't start")}
        else if(act==="media"){const f=await api.pick({kind:"file",title:`Choose a ${name} ${id==="sw"||id==="sw2"?"cartridge":"disc"} model (.glb)`,filters:[{name:"3D models",extensions:["glb","gltf"]}]});if(f){await api.setTheme(id,"media",f);BS.overlays.toast(`Model set for ${name}. Inspect a game to see it.`);BS.ach.reloadThemes()}}
        else if(act==="rmlogo"||act==="rmboot"||act==="rmconsole"||act==="rmmodel"||act==="rmmedia"||act==="rmcontroller"){await api.removeTheme(id,act.slice(2));if(act==="rmcontroller"&&S.themes[id]&&S.themes[id].modelOpts&&S.themes[id].modelOpts.controller==="file")await api.saveConsoleFit(id,{controller:null}).catch(()=>{});BS.ach.reloadThemes()}
        else if(act==="preview"){BS.qm.closeCustomize();BS.launch.runBoot({id,name},null)}
        else if(act==="folder")api.openThemeFolder(id);
        else if(act==="bootauto"){const c=S.cfgInfo&&S.cfgInfo.config;if(!c||!c.systems||!c.systems[id]){play_("error");BS.overlays.toast(`Set up ${name} in Settings first`);return} c.systems[id].bootOnLaunch=!(c.systems[id].bootOnLaunch!==false);await api.saveConfig(c);const sh=S.shelves.find(x=>x.id===id);if(sh)sh.bootOnLaunch=c.systems[id].bootOnLaunch;play_("tick",{dir:1});renderCustomize();const f=$("setRows").querySelector('[data-a="bootauto"]');if(f)BS.overlays.padSet($("customize"),f)}
      }catch(err){BS.overlays.toast(err.message)}});
    box.appendChild(row);
  });
  BS.qm.custSwitchText();
  $("themePathNote").textContent=`Files are saved in ${S.cfgInfo?S.cfgInfo.appRoot:"Blackstone"}\\themes\\<system>\\ as logo.png, boot.mp4, console.png, console.glb or controller.glb (console.json keeps how the console sits on the museum shelf and its lid)`;
}
BS.customize={BUILTIN_MODEL,BUILTIN_OPTS,CZ_SRC,FRONT_SLOT,czClosePick,czDark,czFindLogo,czPickFocus,czPickHtml,czUseLogo,libAfter,libGames,manualNote,modelOpts,preloadModel,renderCustomize};
})();
