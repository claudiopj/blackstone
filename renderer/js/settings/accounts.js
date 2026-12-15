(function(){
"use strict";
const BSS=window.BSS,ST=BSS.S;
const {A,C,F,H,HELP,M,OFFICIAL,S,T,X,api,asking,conState,conStatus,consoleList,errMsg,esc,folderName,gp,openLink,pathSub,progName,shelf,sysCfg,twice}=BSS.core;
ST.phone=null;
ST.phonePortT=0;;
if(api.onCompanionState)api.onCompanionState(s=>{if(s&&typeof s==="object"){ST.phone=s;if(ST.isOpen)BSS.engine.bump()}});
async function setPhone(v){if(!api.companionSet)return;ST.phone=Object.assign({},ST.phone||{},{enabled:!!v,starting:!!v,error:""});BSS.engine.bump();
try{ST.phone=(await api.companionSet({enabled:!!v}))||ST.phone;BSS.ui.toast(!v?"Phone companion is off":ST.phone.on?"Phone companion is on: scan the code with your phone":ST.phone.error||"Couldn't start the phone companion")}

catch(e){BSS.ui.toast(errMsg(e));ST.phone=Object.assign({},ST.phone,{starting:false,error:errMsg(e)});if(api.companionState)try{const s=await api.companionState();if(s&&typeof s==="object")ST.phone=s}catch{}}BSS.engine.bump()}
function setPhonePort(v){ST.phone=Object.assign({},ST.phone||{},{wantPort:+v});clearTimeout(ST.phonePortT);ST.phonePortT=setTimeout(async()=>{try{ST.phone=await api.companionSet({port:+v});if(ST.phone.on)BSS.ui.toast(`Phone page now at ${ST.phone.url}`);else if(ST.phone.error)BSS.ui.toast(ST.phone.error)}catch(e){BSS.ui.toast(errMsg(e))}BSS.engine.bump()},900)}
async function newPhonePin(){try{ST.phone=await api.companionPin();BSS.ui.toast("New PIN made")}catch(e){BSS.ui.toast(errMsg(e))}BSS.engine.bump()}
async function forgetPhone(id){try{ST.phone=await api.companionForget(id);BSS.ui.toast(id==="all"?"Every phone forgotten":"Phone forgotten")}catch(e){BSS.ui.toast(errMsg(e))}BSS.engine.bump()}
function phoneRows(){if(!api.companionSet)return [];const L=ST.phone&&ST.phone.phones||[];
if(!L.length)return [{t:"action",label:"No phones paired yet",btn:"—",info:"Switch the phone companion on and scan the code with your phone's camera.",run:()=>{},ns:true,dim:true}];
return L.map(p=>({t:"action",label:p.name||"Phone",btn:()=>asking("ph"+p.id)?"Press again":"Forget",warnBtn:()=>asking("ph"+p.id),ns:true,keys:"phone paired",
  info:"Forget unpairs this phone: it has to scan the code again to use Blackstone.",sub:()=>({text:`Paired ${BSS.ui.when(p.added)}${p.seen?` · last used ${BSS.ui.when(p.seen)}`:""}`}),
  run:()=>twice("ph"+p.id,()=>forgetPhone(p.id),`Press again to forget ${p.name||"this phone"}`)}))}
function pairHtml(){const p=ST.phone;
if(!p||(!p.on&&!p.error))return `<div class="bss-pairmsg">Starting…</div>`;
if(!p.on)return `<div class="bss-pairmsg bad">${esc(p.error)}</div>`;
return `<div class="bss-pair"><div class="qr">${p.qr||""}</div><div class="pt"><div class="lbl">Scan with your phone's camera, or open</div><div class="url">${esc(p.url)}</div><div class="lbl">and enter the PIN</div><div class="pin">${esc(String(p.pin).slice(0,3))} ${esc(String(p.pin).slice(3))}</div>`+
  (p.locked?`<div class="warn">Pairing is locked for ${p.locked} min after 5 wrong PINs</div>`:"")+(p.note?`<div class="note">${esc(p.note)}</div>`:"")+
  `<div class="note">The first time, Windows may ask whether to allow Blackstone on your network: choose Private networks, then Allow.</div></div></div>`}
ST.raEmu=null;
ST.raEmuBusy=false;
ST.emuAsk=null;;
const RA_SYS={gc:"GameCube",wii:"Wii",psp:"PSP",ps2:"PS2"};
const RA_STEPS={Dolphin:"1. Open Dolphin.\n2. Config → Achievements.\n3. Log in with your RetroAchievements username and password, then tick Enable.\n4. Close Dolphin. Blackstone checks again when you come back.",
PPSSPP:"1. Open PPSSPP.\n2. Settings → Tools → RetroAchievements.\n3. Log in with your RetroAchievements account.\n4. Close PPSSPP. Blackstone checks again when you come back.",
PCSX2:"1. Open PCSX2.\n2. Settings → Achievements.\n3. Tick Enable Achievements, then press Login.\n4. Close PCSX2. Blackstone checks again when you come back.",
DuckStation:"1. Open DuckStation.\n2. Settings → Achievements.\n3. Tick Enable Achievements, then press Login.\n4. Close DuckStation. Blackstone checks again when you come back.",
RetroArch:"1. Open RetroArch.\n2. Settings → Achievements: turn Achievements on.\n3. Enter your RetroAchievements username and password there.\n4. Close RetroArch. Blackstone checks again when you come back.\n\nOne sign-in covers every console you play in RetroArch.",
RPCS3:"PS3 trophies are the games' own, saved by RPCS3 on this PC: there's nothing to sign in to. They show on a game's details once you've played it in RPCS3.",
Xenia:"Xbox 360 achievements are the games' own, saved by Xenia for its profile (no RetroAchievements account).\n\n1. Open Xenia.\n2. Profiles: create a profile (it stays on this PC) and sign in with it.\n3. Close Xenia. Blackstone checks again when you come back."};
function loadRaEmu(manual){if(!api.raEmulators||ST.raEmuBusy)return;ST.raEmuBusy=true;if(ST.isOpen)BSS.engine.bump();
Promise.resolve(api.raEmulators()).then(l=>{ST.raEmu=Array.isArray(l)?l:[];if(manual)BSS.ui.toast(raSummary()||"Checked")}).catch(e=>{ST.raEmu=ST.raEmu||[];if(manual)BSS.ui.toast(errMsg(e))}).finally(()=>{ST.raEmuBusy=false;if(ST.isOpen)BSS.engine.bump()})}
const emuOf=sys=>(ST.raEmu||[]).find(x=>x.system===sys);
const RA_NAMES={x360:"Xbox 360",ps3:"PS3",psx:"PlayStation",nes:"NES",snes:"SNES",n64:"Nintendo 64",gb:"Game Boy",gbc:"Game Boy Color",gba:"Game Boy Advance",nds:"DS",megadrive:"Genesis",mastersystem:"Master System",gamegear:"Game Gear",dreamcast:"Dreamcast",saturn:"Saturn",pcengine:"TurboGrafx-16",neogeo:"Neo Geo",arcade:"Arcade",segacd:"Sega CD",sega32x:"32X",atari2600:"Atari 2600",atarilynx:"Lynx",wonderswan:"WonderSwan"};
const conName=sys=>(consoleList().find(c=>c.id===sys)||{}).name||RA_SYS[sys]||RA_NAMES[sys]||sys;
const RA_POPS={Xenia:"Press it again and Blackstone switches Xenia's pop-ups on for you (close Xenia first).",RPCS3:"Press it again and Blackstone switches RPCS3's trophy pop-ups on for you (close RPCS3 first).",RetroArch:"In RetroArch: Settings → Achievements → Visibility → turn Unlock Notifications on.",PCSX2:"In PCSX2: Settings → Achievements → tick Show Notifications.",DuckStation:"In DuckStation: Settings → Achievements → tick Show Notifications."};
function emuText(e){const em=e.emulator||"the emulator";switch(e.state){case "ok":return e.popups===false?["warn","Signed in · pop-ups off"]:["ok",em==="Xenia"?"Profile signed in":em==="RPCS3"?"Ready · no sign-in needed":`Signed in as ${e.user||gp("ra.user")||"you"}`];case "other-user":return ["warn","Signed in as someone else"];
case "off":return ["warn",`Turned off in ${em}`];case "signed-out":return ["warn","Not signed in yet"];case "no-emulator":return ["none","No emulator set"];case "unsupported":return ["none","No achievement sets yet"];case "no-ra":return ["none","No achievements in this emulator"];default:return ["none","Open the emulator once first"]}}
function emuChip(sys){const e=emuOf(sys);if(!e)return BSS.render.stHtml(ST.raEmuBusy?"busy":"none",ST.raEmuBusy?"Checking…":"Not checked yet");const [c,t]=emuText(e);return BSS.render.stHtml(c,t)}
function raSummary(){const G=raGroups().filter(g=>g.e.state!=="unsupported"&&g.e.state!=="no-emulator"&&g.e.state!=="no-ra");if(!G.length)return ST.raEmuBusy&&!ST.raEmu?"Checking…":"";return `${G.filter(g=>g.e.state==="ok"&&g.e.popups!==false).length} of ${G.length} emulators ready`}
function raGroups(){const L=ST.raEmu&&ST.raEmu.length?ST.raEmu:Object.keys(RA_SYS).map(system=>({system})),G=[],by=new Map();
for(const e of L){const k=e.exeKey&&!["unsupported","no-emulator","no-ra"].includes(e.state)?e.emulator+"|"+e.exeKey:"sys|"+e.system;let g=by.get(k);if(!g){g={k,e,systems:[]};by.set(k,g);G.push(g)}g.systems.push(e.system)}
return G}
function emuSteps(sys){const e=emuOf(sys)||{},em=e.emulator||"the emulator",me=gp("ra.user");
if(e.state==="unsupported")return `There are no RetroAchievements sets for ${conName(sys)} yet.`;
if(e.state==="no-emulator")return `Set ${conName(sys)}'s emulator first: Consoles → ${conName(sys)} → Emulator.`;
if(e.state==="no-ra")return `${em} doesn't support RetroAchievements. To earn them for ${conName(sys)}, choose RetroArch as its emulator (Consoles → ${conName(sys)} → Emulator) and sign in there once.`;
if(e.state==="ok"&&e.popups===false)return `${em} is signed in, so achievements unlock, but its pop-ups are switched off: you won't see them as you play.\n\n${RA_POPS[em]||`Turn its achievement notifications on in ${em}'s settings.`}`;
if(e.state==="ok")return `All set: ${em} is signed in, so achievements unlock as you play and its pop-up shows each one.`;
const pre=e.state==="other-user"?`${em} is signed in as ${e.user||"another account"}${me?`, but Blackstone uses ${me}. Log out there first, then log in as ${me}.`:"."}\n\n`:e.state==="unknown"||!e.state?`${em} hasn't saved its settings yet: open it once, then come back.\n\n`:"";
return pre+(RA_STEPS[e.emulator]||`Sign in to RetroAchievements in ${em}'s settings.`)+(e.detail?`\n\n${e.detail}`:"")}
const emuRowMemo=new Map();
function emuRows(){if(!api.raEmulators)return [];
return raGroups().map(g=>{const sys=g.systems[0],e=g.e,emu=e.emulator||(consoleList().find(c=>c.id===sys)||{}).emulatorName||"",cons=g.systems.map(conName).join(", ");
  const grouped=e.exeKey&&!["unsupported","no-emulator","no-ra"].includes(e.state),label=e.state==="no-emulator"||!emu?conName(sys):`${emu} · ${cons}`,mk=g.k+"|"+label;
  if(emuRowMemo.has(mk))return emuRowMemo.get(mk);
  const r={t:"action",label,emu:sys,ns:true,keepInfo:true,keys:"retroachievements achievements emulator sign in "+cons.toLowerCase(),
    get info(){const x=emuOf(sys);return !x?"Checking this emulator's achievements sign-in.":x.state==="ok"&&x.popups===false?`Achievements unlock in ${emu}, but its pop-ups are off. Press to see how to turn them on.`:x.state==="ok"&&emu==="Xenia"?"Xbox 360 games' own achievements unlock in Xenia, with its pop-up, and show on each game's details.":x.state==="ok"&&emu==="RPCS3"?"PS3 games' own trophies unlock in RPCS3, with its pop-up, and show on each game's details.":x.state==="ok"?`Achievements unlock in ${emu} for ${cons}, with a pop-up as you get each one.`:x.state==="unsupported"?"This console has no achievement sets yet.":x.state==="no-ra"?`${emu} can't earn RetroAchievements. Play ${conName(sys)} in RetroArch to earn them.`:`Achievements won't unlock in ${emu} until it's signed in.`},
    more:()=>emuSteps(sys),run:()=>emuAct(sys)};
  emuRowMemo.set(mk,r);return r})}
async function emuAct(sys){const e=emuOf(sys);if(!e||e.state==="unsupported"||e.state==="no-ra"){ST.infoOpen=true;BSS.ui.renderInfo();return}

if((e.emulator==="Xenia"||e.emulator==="RPCS3")&&e.state==="ok"&&e.popups===false&&api.emuPopups){if(ST.emuAsk!==sys){ST.emuAsk=sys;ST.infoOpen=true;BSS.engine.play("open");BSS.ui.render();return}
  ST.emuAsk=null;try{await api.emuPopups(e.emulator==="RPCS3"?"rpcs3":"xenia",true);BSS.ui.toast(`${e.emulator}'s ${e.emulator==="RPCS3"?"trophy":"achievement"} pop-ups are on`);BSS.engine.play("open")}catch(err){BSS.ui.toast(errMsg(err))}loadRaEmu();return}
if(e.emulator==="RPCS3"&&e.state==="ok"){ST.infoOpen=true;BSS.ui.renderInfo();return}
if(e.state==="no-emulator"){BSS.engine.openConsole(sys);return}
if(ST.emuAsk===sys&&api.launchEmulator){ST.emuAsk=null;await BSS.engine.save();BSS.ui.toast(`Opening ${e.emulator||"the emulator"}…`);try{await api.launchEmulator(sys)}catch(err){BSS.ui.toast(errMsg(err))}BSS.ui.render();return}
ST.emuAsk=sys;ST.infoOpen=true;BSS.engine.play("open");BSS.ui.render()}
function hiddenRows(){if(!(window.Shelf&&Shelf.hiddenList))return [];const L=ST.hidden||[];
if(!L.length)return [{t:"action",label:"No hidden games",btn:"—",info:"Hide a game from its Details panel (Hide). It shows up here so you can bring it back.",run:()=>{},ns:true,dim:true}];
const names=Object.fromEntries(consoleList().map(c=>[c.id,c.name]));
return L.map(g=>({t:"action",label:g.title||g.id,btn:"Unhide",info:"Hidden from every shelf, the museum, shuffle and the idle show. Unhide puts it back.",sub:()=>({text:names[g.system]||g.system||""}),ns:true,keys:"hidden hide",
  run:async()=>{await BSS.engine.save();shelf("setHidden",g.id,false);if(Array.isArray(ST.cfg.ui.hidden))ST.cfg.ui.hidden=ST.cfg.ui.hidden.filter(x=>x!==g.id);ST.hidden=(ST.hidden||[]).filter(x=>x.id!==g.id);BSS.ui.toast(`${g.title||"Game"} is back on its shelf`);BSS.engine.bump()}}))}
const RM={st:null,busy:false,syncing:false,pair:null,code:"",test:null,loading:false};
function rommPaired(){return !!(RM.st&&RM.st.paired)}
function rommStatusLoad(force){if(!api.rommStatus||RM.loading||(RM.st&&!force))return;RM.loading=true;api.rommStatus().then(s=>{RM.st=s}).catch(()=>{}).finally(()=>{RM.loading=false;if(ST.isOpen)BSS.engine.bump()})}
function rommSub(){rommStatusLoad();const s=RM.st;if(!gp("romm.server"))return {text:"Not set up"};if(!s)return {text:"…"};if(!s.paired)return {text:"Not paired yet",cls:"warn"};
return {text:(s.count!=null?`${s.count} game${s.count===1?"":"s"}`:"Paired")+(s.offline?" · server not reachable, the saved list shows":""),cls:s.offline?"warn":"ok"}}
const IGQR={svg:"",asked:false};
function igdbQr(){if(!IGQR.asked&&api.qrCode){IGQR.asked=true;Promise.resolve(api.qrCode("https://dev.twitch.tv/console")).then(s=>{if(typeof s==="string"&&/^<svg[\s>]/.test(s)){IGQR.svg=s;BSS.engine.bump()}}).catch(()=>{})}return !!IGQR.svg}
function igdbQrHtml(){return IGQR.svg?`<div class="bss-pair"><div class="qr">${IGQR.svg}</div><div class="pt"><div class="lbl">Easier on your phone or another computer? Scan, or open</div><div class="url">dev.twitch.tv/console</div><div class="note">Then type the Client ID and Secret into step 4 below.</div></div></div>`:""}
function rommPairHtml(){const p=RM.pair;if(!p)return "";if(p.msg&&!p.on)return `<div class="bss-pairmsg ${p.bad?"bad":""}">${esc(p.msg)}</div>`;
if(!p.code)return `<div class="bss-pairmsg">Asking RomM for a code…</div>`;
return `<div class="bss-pair"><div class="qr">${p.qr||""}</div><div class="pt"><div class="lbl">Scan with your phone's camera, or open</div><div class="url">${esc(p.url||"")}</div><div class="lbl">and enter</div><div class="pin">${esc(String(p.code))}</div><div class="note">Sign in to RomM there and approve Blackstone.</div></div></div>`}
async function rommPairToggle(){if(RM.pair&&RM.pair.on){RM.pair={msg:"Pairing stopped"};api.rommPairCancel().catch(()=>{});BSS.engine.bump();return}
await BSS.engine.save();const my=ST.openId;RM.pair={on:true};BSS.engine.bump();let r=null;try{r=await api.rommPairStart()}catch(e){r={error:errMsg(e)}}
if(!ST.isOpen||ST.openId!==my||!RM.pair||!RM.pair.on)return;
if(!r||!r.ok){RM.pair={msg:r&&r.useCode?"This RomM is older than 5.0: pair with a code instead (below).":"RomM didn't answer: "+((r&&r.error)||"check the address"),bad:true};BSS.engine.bump();return}
RM.pair={on:true,code:r.userCode,qr:r.qr,url:r.qrUrl};BSS.engine.bump();
while(ST.isOpen&&ST.openId===my&&RM.pair&&RM.pair.on){let q=null;try{q=await api.rommPairPoll()}catch(e){q={state:"error",error:errMsg(e)}}
  if(!RM.pair||!RM.pair.on||ST.openId!==my)return;
  if(q&&q.state==="ok"){RM.pair={msg:"Paired. Your RomM games are on their way to the shelves."};BSS.ui.toast("Paired with RomM");rommStatusLoad(true);ST.needRescan=true;BSS.engine.bump();return}
  if(q&&(q.state==="denied"||q.state==="expired"||q.state==="error")){RM.pair={msg:q.state==="denied"?"Pairing was turned down in RomM.":q.state==="expired"?"The code ran out: press Pair for a new one.":"Pairing stopped: "+(q.error||"no answer"),bad:true};BSS.engine.bump();return}
  await new Promise(res=>setTimeout(res,Math.max(1000,(q&&q.wait)||5000)))}}
async function rommPairCodeTry(){const c=RM.code;if(!c||c.length<6)return;await BSS.engine.save();let r=null;try{r=await api.rommPairCode(c)}catch(e){r={ok:false,error:errMsg(e)}}
RM.code="";if(r&&r.ok){BSS.ui.toast("Paired with RomM");rommStatusLoad(true);ST.needRescan=true}else BSS.ui.toast("RomM didn't accept that code"+(r&&r.error&&r.error!=="not accepted"?": "+r.error:""));BSS.engine.bump()}
async function rommTestNow(){if(RM.busy)return;await BSS.engine.save();RM.busy=true;BSS.engine.bump();let r=null;try{r=await api.rommTest()}catch(e){r={ok:false,error:errMsg(e)}}RM.busy=false;
RM.test=r&&r.ok?{text:"Connected"+(r.version?" · RomM "+r.version:"")+(r.platforms!=null?` · ${r.platforms} platforms`:""),cls:"ok"}:{text:/auth|401|403/i.test(String(r&&r.error))?"Not paired, or the pairing was removed":"Not reachable: "+BSS.render.truncEnd(String((r&&r.error)||"no answer"),40),cls:"warn"};rommStatusLoad(true);BSS.engine.bump()}
async function rommSyncNow(){if(RM.syncing)return;RM.syncing=true;BSS.engine.bump();let r=null;try{r=await api.rommSync()}catch(e){r={ok:false,error:errMsg(e)}}RM.syncing=false;
BSS.ui.toast(r&&r.ok?`RomM: ${r.count} game${r.count===1?"":"s"}`+(r.offline?" (the saved list: the server isn't reachable)":""):"RomM: "+((r&&r.error)||"no answer"));rommStatusLoad(true);ST.needRescan=true;BSS.engine.bump()}
const RL={looked:false,sys:null,busy:false};
function rlCan(){return !!(api.rocketFind&&api.rocketSystems)&&BSS.updates.addWin()&&!(window.bsPlatform&&bsPlatform.os==="web")}
function rlHave(){return !!(ST.cfg.rocket&&ST.cfg.rocket.exe)}
function rlOn(){return rlCan()&&rlHave()&&(ST.cfg.rocket.mode||"off")!=="off"}
function rlUse(id){const v=sysCfg(id).viaRocket;return rlOn()&&(v===true||(ST.cfg.rocket.mode==="all"&&v!==false))}
function rlName(id){const n=RL.sys&&RL.sys.names&&RL.sys.names[id];return n?n.name:""}
function rlLoad(){if(!rlCan()||RL.busy||(RL.looked&&(RL.sys||!rlHave())))return;RL.busy=true;ST.cfg.rocket=ST.cfg.rocket||{exe:"",mode:"off",frontend:""};const r=ST.cfg.rocket,my=ST.openId;
Promise.resolve(r.exe||api.rocketFind()).then(async exe=>{if(!ST.isOpen||ST.openId!==my)return;RL.looked=true;if(exe&&exe!==r.exe){r.exe=exe;BSS.engine.changed(null)}RL.sys=exe?await api.rocketSystems(exe):null})
  .catch(()=>{RL.looked=true;RL.sys={list:[],names:{}}}).finally(()=>{RL.busy=false;if(ST.isOpen)BSS.engine.bump()})}
function rlSub(){rlLoad();const r=ST.cfg.rocket||{};if(r.exe){const n=RL.sys?RL.sys.list.filter(s=>s.ready).length:null;return {text:folderName(String(r.exe).replace(/[\\/][^\\/]*$/,""))+(n!=null?` · ${n} system${n===1?"":"s"} set up there`:"")}}
return RL.looked?{text:"Not found · press to find it or choose it",cls:"warn"}:{text:"Looking…"}}
function rlFolder(id){const n=RL.sys&&RL.sys.names&&RL.sys.names[id];if(!n)return {text:"Looking…"};if(!n.known)return {text:"RocketLauncher has no system by this name",cls:"warn"};
if(!n.ready)return {text:"No emulator set for it in RocketLauncherUI",cls:"warn"};return n.matches?{text:"Matches",cls:"ok"}:{text:"Not one RocketLauncher uses · it's sent the full path",cls:"warn"}}
async function rlFind(){const my=ST.openId;RL.busy=true;BSS.engine.bump();let exe="";try{exe=await api.rocketFind()}catch{}RL.busy=false;if(!ST.isOpen||ST.openId!==my)return;
if(!exe){const p=await BSS.engine.pick({kind:"file",title:"Choose RocketLauncher.exe",filters:[{name:"RocketLauncher",extensions:["exe"]}]}),f=typeof p==="string"?p:p&&p.path;if(!ST.isOpen||ST.openId!==my)return;if(f&&/rocketlauncher\.exe$/i.test(f))exe=f;else if(f){BSS.ui.toast("That isn't RocketLauncher.exe (not RocketLauncherUI.exe)");return}}
if(!exe){BSS.ui.toast("RocketLauncher wasn't found");BSS.engine.bump();return}
ST.cfg.rocket=ST.cfg.rocket||{exe:"",mode:"off",frontend:""};ST.cfg.rocket.exe=exe;RL.looked=true;RL.sys=null;BSS.engine.changed(null);BSS.ui.toast("RocketLauncher found in "+folderName(exe));
try{RL.sys=await api.rocketSystems(exe)}catch{}if(ST.isOpen)BSS.engine.bump()}
function conPages(id){
const def=consoleList().find(c=>c.id===id)||{id,name:id,emulatorName:"Emulator",exeNames:["emulator.exe"]},c=sysCfg(id),p=`systems.${id}.`,emu=def.emulatorName||"Emulator",exe=(def.exeNames||["emulator.exe"])[0];

const rows=[T("Show this shelf",p+"enabled",true,"Turn a console off without losing its settings.",{rescan:true,keys:"hide shelf console off",sub:()=>{const st=conState(def);return {text:conStatus(def),cls:st==="ok"?"ok":st==="warn"?"warn":""}}}),
  F("Emulator",p+"emulator","file",id==="sw"?"The Switch emulator this shelf uses: Eden, Citron or Ryujinx. One game can use a different one: Details → Emulator.":`The ${emu} program this shelf uses.`,{rescan:true,want:"file",short:v=>{const b=progName(v).toLowerCase();return ({citron:"Citron",ryujinx:"Ryujinx"})[b]||((def.exeNames||[]).some(x=>progName(x).toLowerCase()===b)?emu:progName(v))} ,filters:[{name:emu,extensions:["exe"]}],pickTitle:`Find ${exe}`,ph:`Point to ${exe}`,more:()=>c.emulator?c.emulator:"Found automatically when it's in your Blackstone folder or a usual install place. Find emulators again (Consoles) looks once more."})];

if(id==="sw2"&&BSS.engine.sw2Row())rows.splice(2,0,M("Emulators (forks)","sw2-builds","Your Switch 2 emulators (Eglantine and its forks): add one, remove one, or choose which one Play starts. The same list Play shows.",
  "The same list Play shows. Ask each time shows it at Play; choose one to always start in it. A game's own choice (Details → Emulator) still comes first.",[{t:"dyn",fn:BSS.engine.sw2BuildRows}],
  {keys:"build builds fork forks eglantine lichii orchid selevet version branch which emulator choose",btn:()=>{const b=BSS.engine.sw2Fixed();return b?b.label||progName(b.exe):"Ask each time"},
   sub:()=>(BSS.engine.sw2Want(),{text:ST.sw2b==null?"Looking for emulators…":ST.sw2b.length?`${ST.sw2b.length} emulator${ST.sw2b.length===1?"":"s"} · add or remove here`:"None yet · add one here",cls:ST.sw2b&&!ST.sw2b.length?"warn":""})}));

if(rlOn())rows.splice(1,0,
  C("Start games with",p+"viaRocket",[[false,"Emulator"],[true,"RocketLauncher"]],gp("rocket.mode")==="all","RocketLauncher: Play hands the game to RocketLauncher, which brings its fade screen, bezel and pause menu and starts the emulator set up for this system in RocketLauncherUI. Emulator: Blackstone starts "+emu+" itself, as before.",{keys:"rocketlauncher hyperspin launcher start with"}),
  X("RocketLauncher system name",p+"rocketSystem","The system's name in RocketLauncher, read from its own settings. Change it if yours is named differently.",{ph:rlName(id)||"Looking…",when:()=>rlUse(id),keys:"rocketlauncher system name hyperspin"}),
  BSS.consoles.infoRow("Games folder for RocketLauncher","",null,{sub:()=>rlFolder(id),when:()=>rlUse(id),info:"RocketLauncher finds a game in its own ROM folders for this system. When this console's games folder is one of them, the game goes by its name (its 7z and multi-disc handling work); otherwise it's sent the game's full path."}));
const d=ST.det&&ST.det.systems&&ST.det.systems[id];
if(d&&d.emulator&&d.emulator!==c.emulator)rows.push(A("Use the emulator found","Use","Blackstone found this copy. Use it for this shelf.",()=>{c.emulator=d.emulator;BSS.engine.changed({rescan:true})},{sub:()=>({text:d.emulator}),ns:true}));
const twin=id==="wii"?"gc":id==="gc"?"wii":null;
if(twin&&!c.emulator&&sysCfg(twin).emulator)rows.push(A(`Use ${twin==="gc"?"GameCube":"Wii"}'s Dolphin`,"Use","The same Dolphin.exe runs both.",()=>{c.emulator=sysCfg(twin).emulator;BSS.engine.changed({rescan:true})},{ns:true}));
c.romDirs.forEach((dir,i)=>rows.push({t:"folder",label:c.romDirs.length>1?`Games folder ${i+1}`:"Games folder",info:"Where this console's games are. Subfolders are searched too. Select it twice to remove it from this shelf (nothing is deleted).",more:dir,short:folderName,get:()=>dir,ns:true,

  run:()=>twice("rd:"+id+":"+dir,()=>{const k=c.romDirs.indexOf(dir);if(k>=0)c.romDirs.splice(k,1);if(window.bsPlatform&&bsPlatform.os==="android")BSS.engine.rdGone().add(dir);BSS.engine.changed({rescan:true});BSS.ui.toast("Folder removed from this shelf (nothing was deleted)")},"Press again to remove this folder"),ask:"rd:"+id+":"+dir,sub:()=>pathSub(dir,"dir")}));
(d&&d.romDirs||[]).filter(x=>!c.romDirs.includes(x)&&!BSS.engine.rdGone().has(x)).forEach(x=>rows.push(A("Add the folder found","Add","Blackstone found games for this console here.",()=>{if(!c.romDirs.includes(x))c.romDirs.push(x);BSS.engine.changed({rescan:true})},{sub:()=>({text:x}),ns:true})));

if(BSS.previews.esCan(c))rows.push(M(`Set up ${emu} for me`,"emusetup-"+id,`Controller, the Home menu's hotkeys, one BIOS folder and a graphics preset for ${emu}: backed up first, and Undo puts it back.`,`Blackstone sets ${emu} up the way the shelf works best. Each switch is one kind of change; your files are backed up first, and Undo puts them back.`,[{t:"dyn",fn:()=>BSS.previews.emuSetupRows(id)}],{keys:"setup set up configure configuration automatic easy controller pad hotkeys bios graphics resolution preset",sub:()=>(BSS.previews.esGet(id),BSS.previews.esSub(id)),ns:true}));
rows.push(A(c.romDirs.length?"Add another games folder":"Add a games folder","Add",`Another folder to look in for this console's games${def.hint?` (${def.hint})`:def.extensions?` (${def.extensions.slice(0,4).map(e=>"."+e).join(", ")}…)`:""}.` ,async()=>{const r=await BSS.engine.pick({kind:"folder",title:`Choose a ${def.name} games folder`});if(r)BSS.engine.rdGone().delete(r);if(r&&!c.romDirs.includes(r)){c.romDirs.push(r);BSS.engine.changed({rescan:true})}},{keys:"roms games folder"}),
  H("When you press Play"),

  T("Boot screen with the game's cover",p+"insertAnim",true,"The console's start-up look with the game's cover and a progress line while the emulator opens.",{keys:"insert animation disc cartridge launch"}),
  T("Your boot video before games",p+"bootOnLaunch",true,"Plays the boot video you added for this console (Customize) before the game, instead of the boot screen. Without a video, the built-in intro plays only when the boot screen is off.",{keys:"boot animation intro launch"}));

const adv=[H(emu),
  A("Open the emulator on its own","Open","Starts the emulator without a game so you can change its graphics or controls.",async()=>{await BSS.engine.save();try{await api.launchEmulator(id)}catch(e){BSS.ui.toast(errMsg(e))}},{when:()=>!!c.emulator&&!!api.launchEmulator,ns:true}),
  A("Get "+emu,"Open site",`Opens ${emu}'s official download page.`,()=>openLink(OFFICIAL[id]),{when:()=>!!OFFICIAL[id],ns:true}),
  X("Emulator options",p+"emulatorArgs","What Blackstone passes when it opens the emulator on its own.",{ph:"(none)",d:def.emulatorArgs||"",mono:true})];

const iplOk=()=>!!(ST.ipl&&ST.ipl.found&&ST.ipl.found.length);
if(id==="gc"&&BSS.engine.iplCap())adv.push(H("GameCube startup"),
  T("Play the real GameCube startup",p+"useIpl",false,"Boots through the console's own startup animation. Needs your GameCube's system file (IPL.bin) in Dolphin's GC\\USA folder (EUR or JAP for those regions). When it's on, your boot video is skipped.",{keys:"ipl bios",sub:()=>ST.ipl?iplOk()?{text:"✓ Your IPL.bin is there ("+ST.ipl.found.map(x=>x.region).join(", ")+")",cls:"ok"}:{text:"Needs your IPL.bin",cls:"warn"}:null}),
  A("Add your IPL.bin","Open folder","Opens Dolphin's GC\\USA folder: put the IPL.bin dumped from your GameCube there (EUR or JAP folders for those regions).",async()=>{await BSS.engine.save();try{await api.openIplFolder("gc","USA")}catch(e){BSS.ui.toast(errMsg(e))}},{when:()=>!!api.openIplFolder&&!iplOk(),ns:true}),
  T("Skip Dolphin's warning pop-ups",p+"hideDolphinWarnings",false,"Hides Dolphin's warnings (like an unrecognised IPL.bin) that would stop the game from starting.",{when:()=>!!c.useIpl}),
  S("Startup animation time",p+"iplCoverSeconds",2.5,0,15,.5,v=>v===0?"Off":v+" s","How long the loading screen stays over the real GameCube startup. Lower shows more of it but may flash Dolphin.",{when:()=>!!c.useIpl}));
if(id==="ps5")adv.push(H("Kyty"),
  T("Start games through Kyty's launcher",p+"viaLauncher",false,"Off: Play starts the game straight away, with the settings you chose in Kyty's launcher (and the KytyJets preset). On: Play opens Kyty's launcher and you start the game there (it can't be told which game to open)."));
adv.push(H("Launching"),
  S("Longest loading screen",p+"coverSeconds",def.coverSeconds!=null?def.coverSeconds:4,0,30,.5,v=>v===0?"Off":v+" s","The black loading screen hides the emulator's windows while it starts. It lifts as soon as the game is fullscreen; this is only the longest it waits. 0 turns it off."),
  X("Game launch options",p+"gameArgs","What Blackstone passes to the emulator when you play. {rom} is the game file.",{d:def.gameArgs,mono:true,more:"Default: "+(def.gameArgs||"(none)")}),
  A("Restore default launch options","Restore","Puts the launch options back to Blackstone's defaults.",()=>{c.gameArgs=def.gameArgs||"";c.emulatorArgs=def.emulatorArgs||"";BSS.engine.changed(null);BSS.ui.toast("Launch options back to the defaults")},{ns:true}),
  H("More"),
  F("Own art folder",p+"artDir","folder","A folder with this console's covers, if you keep them separately. Name images after the game file, like Pikmin (USA).png; add -back for the back cover.",{ph:"(uses the art library)",d:"",want:"dir",short:folderName,rescan:true,pickTitle:"Choose a cover art folder",when:()=>!(window.bsPlatform&&bsPlatform.os==="android")}));
rows.push(H("More"),
  A("Box art (Art Studio)","Open",`Jumps to ${def.name}'s games in the Art Studio: its shelf style, and every version of any game's art (manuals are a row away).`,()=>{BSS.shelf.route("artstudio",{systemId:id});BSS.ui.render()},{ns:true}),
  A("Customize (3D, logo, boot video)","Open","Its logo, 3D console, controller and disc models and boot video (the Customize screen).",()=>BSS.updates.customize(id),{ns:true}),
  {t:"action",label:"Emulator & advanced",btn:"",open:true,ns:true,info:`Open ${emu} on its own, launch options, the longest loading screen${id==="gc"&&BSS.engine.iplCap()?" and the real GameCube startup":""}.`,run:()=>BSS.engine.openSub({kind:"conadv",id})});
return {main:{g:"Games",id:"console",sys:id,name:def.name,ic:"games",lead:HELP[id]||`${emu} runs ${def.name} games.`,rows},
  adv:{g:"Games",id:"console",sys:id,name:"Emulator & advanced",lead:`${emu}'s own tools, how Blackstone starts it, and the rarely-needed settings for ${def.name}.`,rows:adv}};
}
BSS.accounts={IGQR,RA_NAMES,RA_POPS,RA_STEPS,RA_SYS,RL,RM,conName,conPages,emuAct,emuChip,emuOf,emuRowMemo,emuRows,emuSteps,emuText,forgetPhone,hiddenRows,igdbQr,igdbQrHtml,loadRaEmu,newPhonePin,pairHtml,phoneRows,raGroups,raSummary,rlCan,rlFind,rlFolder,rlHave,rlLoad,rlName,rlOn,rlSub,rlUse,rommPairCodeTry,rommPairHtml,rommPairToggle,rommPaired,rommStatusLoad,rommSub,rommSyncNow,rommTestNow,setPhone,setPhonePort};
})();
