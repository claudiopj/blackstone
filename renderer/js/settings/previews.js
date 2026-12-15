(function(){
"use strict";
const BSS=window.BSS,ST=BSS.S;
const {A,C,H,M,T,api,errMsg,folderName,gp,pathSub,sp,sysCfg,twice}=BSS.core;
const wnList=()=>Array.isArray(window.BS_WHATSNEW)?window.BS_WHATSNEW:[];
const wnFor=v=>{v=String(v||"").replace(/[-.]test\.?\d+$/i,"");return wnList().find(e=>window.bsPlatform&&bsPlatform.os==="android"?e.android===v:e.version===v)||null};
function wnPlain(md){return String(md||"").split(/\r?\n/).map(l=>/^\s*[-*•]\s+(.+)$/.exec(l)).filter(Boolean).map(m=>m[1].replace(/\[([^\]]+)\]\([^)]*\)/g,"$1").replace(/\*\*|__|`/g,"").replace(/<[^>]*>/g,"").trim()).filter(Boolean)}
ST.wnRowsKept=null;
ST.wnSig="";;
function wnRows(){BSS.engine.updBtn();const sig=(ST.upd&&ST.upd.latest||"")+"|"+(ST.info.version||"");if(ST.wnRowsKept&&ST.wnSig===sig)return ST.wnRowsKept;ST.wnSig=sig;const R=[],android=window.bsPlatform&&bsPlatform.os==="android";
if(ST.upd&&ST.upd.newer&&ST.upd.latest){R.push(H(`New: Blackstone ${ST.upd.latest}`,{em:()=>"not installed yet"}));
  const items=wnPlain(ST.upd.notes);items.slice(0,12).forEach(s=>R.push(BSS.consoles.infoRow(s.length>70?s.slice(0,67)+"…":s,"",{text:""},{info:s})));
  R.push(A("Get Blackstone "+ST.upd.latest,()=>BSS.engine.updCan()||(ST.updSt&&ST.updSt.state&&ST.updSt.state!=="idle"&&ST.updSt.state!=="error")?BSS.engine.updBtn():"Download",BSS.engine.updCan()?"Update now downloads it and restarts into it. Your settings, games and data folder stay as they are.":"Opens its download page. Unzip it over this folder: your settings are kept.",BSS.engine.checkUpdates,{ns:true}))}

const cur=ST.info.version||"",curBase=cur.replace(/[-.]test\.?\d+$/i,""),os=window.bsPlatform&&bsPlatform.os||"windows",mine=android?/^android|\bandroid\b/i:os==="linux"?/^linux|\blinux\b/i:/^windows/i;
const vers=wnList().filter(e=>android?e.android:e.version);if(vers.length)R.push(H(ST.upd&&ST.upd.newer?"Your versions":"Versions"));
for(const e of vers){const v=android?e.android:e.version,me=v===curBase||v===cur,secs=(e.sections||[]).filter(s=>(s.items||[]).length);
  const plat=s=>/^(windows|android|linux)/i.test(s.h),forMe=s=>!plat(s)||mine.test(s.h);
  const order=[...secs.filter(s=>!plat(s)),...secs.filter(s=>plat(s)&&mine.test(s.h)),...secs.filter(s=>!forMe(s))],rows=[];
  for(const s of order){rows.push(H(forMe(s)?s.h:s.h+" (not this device)"));for(const [h,more] of s.items)rows.push(BSS.consoles.infoRow(h,"",{text:""},{info:more||h}))}
  const n=secs.filter(forMe).reduce((a,s)=>a+s.items.length,0);
  R.push(M(`Blackstone ${v}`,"wn-"+v.replace(/[^\w]+/g,"-"),e.title,`${e.title}${e.date?" · "+e.date:""}. Select a change to read more about it.`,rows,
    {keys:"version "+v,sub:()=>({text:[me?"This version":"",e.date||"",n?`${n} changes`:""].filter(Boolean).join(" · "),cls:me?"ok":""})}))}
if(!R.length)R.push(BSS.consoles.infoRow("No notes yet","",{text:""}));
return ST.wnRowsKept=R}
const CLIP={s:null,loading:false,pct:null,err:false,hooked:false};
function clipLoad(force){if(!api.clipStatus||(CLIP.loading&&!force))return;if(CLIP.s&&!force)return;CLIP.loading=true;
if(!CLIP.hooked&&api.onClipProgress){CLIP.hooked=true;api.onClipProgress(d=>{if(!d)return;if(d.done){CLIP.pct=null;CLIP.err=!d.ok;clipLoad(true)}else CLIP.pct=d.pct|0;BSS.engine.bump()})}
Promise.resolve(api.clipStatus()).then(s=>{CLIP.s=s||{supported:false}}).catch(()=>{CLIP.s={supported:false}}) .finally(()=>{CLIP.loading=false;BSS.engine.bump()})}
const clipOk=()=>{clipLoad();return !!(CLIP.s&&CLIP.s.supported)};
const clipNeed=()=>gp("ui.previews")!=="off"&&gp("ui.previewClips")!==false&&clipOk()&&!CLIP.s.helper;
async function clipGet(){if(CLIP.pct!=null)return;CLIP.pct=0;CLIP.err=false;BSS.engine.bump();const ok=await api.clipHelper().catch(()=>false);CLIP.pct=null;CLIP.err=!ok;clipLoad(true);
BSS.ui.toast(ok?"Console trailers are ready: rest on a console game to see its trailer":"Couldn't get the trailer helper. Check the internet connection and try again.")}
function clipRows(){if(gp("ui.previews")==="off"||gp("ui.previewClips")===false||!clipOk())return [];const s=CLIP.s;
if(!s.helper)return [A(CLIP.pct!=null?`Getting the trailer helper… ${CLIP.pct}%`:"Get the trailer helper (needed)",CLIP.pct!=null?"":"Get",
  "Console trailers don't play until you get this. It's a free helper, yt-dlp (about 25 MB), that finds each trailer's video. It's fetched once from yt-dlp's own GitHub page, checked, and kept in Blackstone's data folder; it updates itself when YouTube changes.",
  ()=>clipGet(),{ns:true,keys:"yt-dlp helper console trailers download",sub:()=>CLIP.err?{text:"Couldn't get it last time: try again",warn:true}:{text:"Not installed yet: console trailers are waiting for it",warn:true}})];
return [A("Console trailer clips","Clear",`The trailer helper is ready. ${s.n?`${s.n} clip${s.n===1?"":"s"} kept (${BSS.art.mb(s.bytes||0)} MB).`:"No clips kept yet: rest on a console game."} Cleared clips are made again when you next rest on a game.`,
  async()=>{await api.clipClear();clipLoad(true);BSS.ui.toast("Console trailer clips cleared")},{ns:true,keys:"console trailers clips clear",sub:()=>({text:s.n?`${s.n} clip${s.n===1?"":"s"} · ${BSS.art.mb(s.bytes||0)} MB`:"Ready"})})]}
const DECK={d:null,loading:false,busy:false};
function deckLoad(force){if(!api.deckInfo||DECK.loading||(DECK.d&&!force))return;DECK.loading=true;
Promise.resolve(api.deckInfo()).then(d=>{DECK.d=d||{}}).catch(()=>{DECK.d={}}).finally(()=>{DECK.loading=false;BSS.engine.bump()})}
const deckPadTip=()=>BSS.consoles.infoRow("Steam's controller layout for Blackstone","",{text:"Gamepad with mouse trackpad"},{info:"In Steam, Blackstone's controller layout (the controller icon on its page, or the Steam button → Controller settings) should be \"Gamepad with mouse trackpad\": Blackstone then sees a normal gamepad. Layouts that send keyboard keys or the mouse instead make the controller act oddly in the shelf and in your games.",keys:"steam input controller layout gamepad trackpad deck"});
function deckRows(){deckLoad();const d=DECK.d;if(!d)return [];if(d.gameMode||d.steam)return window.bsPlatform&&bsPlatform.os==="linux"?[deckPadTip()]:[];if(!d.canAdd)return [];
return [A(DECK.busy?"Adding Blackstone to Steam…":"Add Blackstone to Steam",DECK.busy?"":d.inSteam?"Update":"Add",
  "Adds Blackstone to Steam's Library as a non-Steam game, so you can start it from Steam and Game Mode. Started from Steam, the controller works as a gamepad in your games (outside Steam on a Steam Deck, B is the Esc key, and most emulators quit their game on it). Steam closes and opens again while it's added; its old list is backed up first.",
  async()=>{if(DECK.busy)return;DECK.busy=true;BSS.engine.bump();let r=null;try{r=await api.addToSteam(true)}catch{}DECK.busy=false;deckLoad(true);
    const why={"no-steam":"Steam hasn't been set up here yet","not-appimage":"Blackstone isn't running from its AppImage","steam-would-not-close":"Steam didn't close: close it yourself and try again","write-failed":"Steam's list couldn't be written"};
    BSS.ui.toast(r&&r.ok?"Blackstone is in Steam: start it from your Library (Non-Steam), in Game Mode on a Steam Deck":"Couldn't add Blackstone to Steam"+(r&&why[r.why]?": "+why[r.why]:""))},
  {ns:true,keys:"steam deck game mode non-steam shortcut add to steam library controller",sub:()=>({text:d.inSteam?"In Steam already":d.deck?"Recommended on a Steam Deck":"Not in Steam yet"})})]}
const PVS={c:null,loading:false,rows:null};
function pvLoad(force){if(force){PVS.c=null;PVS.rows=null}if(PVS.c||PVS.loading||!api.previewCount)return;PVS.loading=true;
Promise.resolve(api.previewCount()).then(c=>{PVS.c=c||{total:0,systems:[]}}).catch(()=>{PVS.c={total:0,systems:[]}}).finally(()=>{PVS.loading=false;PVS.rows=null;BSS.engine.bump()})}
function pvRows(){pvLoad();if(PVS.rows)return PVS.rows;const c=PVS.c,R=[];if(!c)return [BSS.consoles.infoRow("Looking for videos…","")];
R.push(H("Found",{em:()=>c.total?`${c.total} game${c.total===1?"":"s"}`:""}));
if(!c.systems.length)R.push(BSS.consoles.infoRow("No video files yet","",{text:"Steam games still get their trailers, and YouTube's if it's on."}));
c.systems.forEach(s=>R.push(BSS.consoles.infoRow(s.name,`${s.n} of ${s.of}`,{text:"games with a video"})));
if(!(window.bsPlatform&&bsPlatform.os==="android")){
R.push(H("Your videos folders"));
(gp("ui.previewDirs")||[]).forEach((d,i)=>R.push({t:"folder",label:"Videos folder",info:"Videos in here (or in a subfolder named after the console) are matched to your games. Select it twice to stop using it (nothing is deleted).",more:d,short:folderName,get:()=>d,ns:true,
  run:()=>twice("pvd:"+d,()=>{const L=(gp("ui.previewDirs")||[]).slice(),k=L.indexOf(d);if(k>=0)L.splice(k,1);sp("ui.previewDirs",L);BSS.engine.changed(null);pvLoad(true);BSS.engine.bump()},"Press again to stop using this folder"),ask:"pvd:"+d,sub:()=>pathSub(d,"dir")}));
R.push(A("Add a videos folder","Add","A folder with game videos (named like the games, e.g. Super Mario 64 (USA).mp4), or with a folder per console.",async()=>{const p=await BSS.engine.pick({kind:"folder",title:"Choose a folder with game videos"});
    if(p){const L=(gp("ui.previewDirs")||[]).slice();if(!L.includes(p))L.push(p);sp("ui.previewDirs",L);BSS.engine.changed(null);await BSS.engine.save();pvLoad(true);BSS.engine.bump()}},{ns:true}),
  A("Find videos again","Find","Looks through every videos folder again (after you've added videos).",async()=>{await BSS.engine.save();pvLoad(true);BSS.engine.bump()},{ns:true}));
}
if(api.previewClearSteam)R.push(H("Steam trailers"),A("Clear Steam trailer clips","Clear",`The short clips kept from Steam's trailers (${BSS.art.mb(c.steamBytes||0)} MB). They're fetched again the next time you rest on a game.`,async()=>{await api.previewClearSteam();pvLoad(true);BSS.ui.toast("Steam trailer clips cleared");BSS.engine.bump()},{ns:true,when:()=>(c.steamBytes||0)>0}));
return PVS.rows=R}
const ES_NAME={controller:"Controller",hotkeys:"Home menu hotkeys",bios:"BIOS folder",graphics:"Graphics",quit:"No quit questions",resume:"Resume where you left off",picture:"Picture"};
const ES_INFO={controller:"Maps your controller as player 1, when the emulator is still on keyboard-only controls. A mapping you made yourself is kept.",
hotkeys:"Puts save, load, pause and screenshot on the keys the Home menu presses, so its Save and Load work in your games.",
bios:"Points the emulator at one shared BIOS folder (Blackstone\\BIOS), only when its own BIOS folder is empty.",
graphics:"Sets the resolution to the Graphics preset below.",quit:"No \"are you sure?\" question when a game is closed.",
resume:"RetroArch saves when you quit a game and carries on from there next time.",
picture:"Changes how your games look, with the choices below. Off unless you switch it on."};
const ES_DEF={controller:true,hotkeys:true,bios:true,graphics:true,quit:true,resume:false,picture:false};
const ES_KINDS=/retroarch|dolphin|duckstation|pcsx2|ppsspp/i;
const esCan=c=>!!(c&&c.emulator&&api.emuSetupStatus&&ES_KINDS.test(String(c.emulator).split(/[\\/]/).pop())&&(!window.bsPlatform||!bsPlatform.has||bsPlatform.has("emuSettings")));
const esS={};
function esGet(id){const s=esS[id]||(esS[id]={st:null,on:{...ES_DEF},plan:null,rows:null,busy:false,loading:false});const exe=(sysCfg(id)||{}).emulator||"";if(s.exe!==exe){s.exe=exe;s.st=null;s.plan=null;s.rows=null}
if(s.st==null&&!s.loading){s.loading=true;Promise.resolve(api.emuSetupStatus(id)).then(st=>{s.st=st||{supported:false}}).catch(()=>{s.st={supported:false}}).finally(()=>{s.loading=false;s.rows=null;BSS.engine.bump()})}
return s}
function esReset(id){const s=esS[id];if(s){s.st=null;s.plan=null;s.rows=null}}
if(api.onCoreProgress)api.onCoreProgress(d=>{const s=d&&esS[d.systemId];if(s&&s.corePct!=null){s.corePct=d.pct|0;BSS.engine.bump()}});
function esSub(id){const s=esS[id],st=s&&s.st;if(!st)return {text:"Checking…"};if(!st.supported)return {text:st.why||"Not for this emulator yet"};
return st.done?{text:"✓ Set up"}:!st.ready?{text:st.pending?"Sets up after you play once":`Open ${st.name} once first`,cls:"warn"}:{text:"Not set up yet"}}
function emuSetupRows(id){const s=esGet(id);if(s.rows)return s.rows;const st=s.st,R=[];
if(!st)return [BSS.consoles.infoRow("Checking the emulator…","")];
if(!st.supported){R.push(BSS.consoles.infoRow(st.none?"Choose this console's emulator first":"Blackstone can't set this emulator up yet","",{text:st.why||"RetroArch, Dolphin, DuckStation, PCSX2 and PPSSPP for now."}));return s.rows=R}
R.push(BSS.consoles.infoRow(!st.ready?`Open ${st.name} once first`:st.done?`${st.name} is set up`:st.used?`You've set ${st.name} up yourself`:`${st.name} isn't set up yet`,"",
  {text:!st.ready?(st.pending?"It's set up the next time you play.":`${st.name} makes its settings file the first time it runs; set it up after that.`)
    :st.done?`Since ${new Date(st.done.at).toLocaleDateString()}: ${st.done.groups.map(g=>ES_NAME[g]||g).join(", ")}.`
    :st.used?"Your settings stay as they are unless you set it up here. Everything it changes is backed up first.":"Everything it changes is backed up first, and Undo puts it back."}));
const esTog=g=>({t:"toggle",label:ES_NAME[g]||g,info:ES_INFO[g]||"",ns:true,nosave:true,get:()=>!!s.on[g],set:v=>{s.on[g]=!!v;if(s.plan){s.plan=null;s.rows=null}}});
for(const g of st.groups||[])if(g!=="picture")R.push(esTog(g));
if((st.groups||[]).includes("graphics"))R.push(C("Graphics preset","emuSetup.graphics",[["auto","For this PC"],["fast","Fast"],["balanced","Balanced"],["pretty","Pretty"]],"auto",
  `Fast: the console's own resolution. Balanced: about twice that. Pretty: three to four times, for a strong graphics card. For this PC picks one from your graphics card${st.preset?` (${st.preset[0].toUpperCase()+st.preset.slice(1)} here)`:""}.`,{ns:true}));

const pic=st.picture||{},picOn=()=>!!s.on.picture,picLive=()=>{if(s.plan){s.plan=null;s.rows=null}};
if((st.groups||[]).includes("picture")){R.push(esTog("picture"));
  if(pic.shape)R.push(C("Screen shape","emuSetup.shape",[["auto","Leave as it is"],["original",st.kind==="duckstation"||st.kind==="pcsx2"?"Original (4:3)":"Original"],...(pic.wide?[["wide","Widescreen"]]:[])],"auto",
    pic.wide?"Original: the console's own shape. Widescreen: 16:9, drawn wide where the game allows it.":"Original: the console's own shape.",{ns:true,when:picOn,live:picLive}));
  if(pic.sharp)R.push(T("Sharp pixels","emuSetup.sharp",false,"Grows the picture in whole steps only, so every pixel is crisp and the same size. It may leave a border around it.",{ns:true,when:picOn,live:picLive}));
  if(pic.crt)R.push(T("Retro TV look","emuSetup.crt",false,"Scanlines and a soft glow, like an old TV. Undo takes it off again.",{ns:true,when:picOn,live:picLive}))}
for(const k of st.skipped||[])R.push(BSS.consoles.infoRow(`${k.what||ES_NAME[k.group]||k.group}: left as it is`,"",{text:k.why},k.group==="picture"?{when:picOn}:{}));
R.push(H(""),
  A(st.done?"Set up again":`Set up ${st.name}`,st.done?"Again":"Set up",`Applies the switches above to ${st.name}. Your files are backed up first.`,async()=>{
    if(s.busy)return;s.busy=true;try{await BSS.engine.save();const r=await api.emuSetupApply(id,s.on);
      BSS.ui.toast(r&&r.ok?((r.applied||[]).length?`${st.name} set up: ${r.applied.map(g=>ES_NAME[g]||g).join(", ")}`:`${st.name} already matches`):`Couldn't set up ${st.name}: ${(r&&r.why)||"unknown problem"}`)}
    catch(e){BSS.ui.toast(errMsg(e))}finally{s.busy=false;esReset(id);BSS.engine.bump()}},{when:()=>!!st.ready,ns:true}),
  A("Show what will change","Show","Lists every setting it would write, file by file, before you set anything up.",async()=>{try{s.plan=await api.emuSetupPlan(id)}catch(e){BSS.ui.toast(errMsg(e));return}s.rows=null;BSS.engine.bump()},{when:()=>!!st.ready&&!s.plan,ns:true}),
  A("Undo","Undo",`Puts ${st.name}'s settings back exactly as they were before Blackstone set it up.`,()=>twice("esundo:"+id,async()=>{try{const r=await api.emuSetupUndo(id);BSS.ui.toast(r&&r.restored&&r.restored.length?`${st.name}'s settings are back as they were`:"Nothing to undo")}catch(e){BSS.ui.toast(errMsg(e))}esReset(id);BSS.engine.bump()},"Press again to undo"),{when:()=>!!st.done,ns:true,ask:"esundo:"+id}));

if(st.core)R.push(H("RetroArch core"),A(`${st.core.name} core`,st.core.installed?"":"Get it",
  st.core.installed?`RetroArch has the ${st.core.name} core it uses for this console.`:`Downloads the ${st.core.name} core from libretro, the same place RetroArch's Online Updater uses. It's also fetched by itself the first time you play.`,
  async()=>{if(st.core.installed||s.corePct!=null||!api.getCore)return;s.corePct=0;BSS.engine.bump();
    try{const r=await api.getCore(id);BSS.ui.toast(`${r&&r.name||st.core.name} core is ready`)}catch(e){BSS.ui.toast(errMsg(e))}finally{s.corePct=null;esReset(id);BSS.engine.bump()}},
  {ns:true,sub:()=>s.corePct!=null?{text:`Downloading… ${s.corePct}%`}:st.core.installed?{text:"✓ Ready"}:{text:"Not downloaded yet",cls:"warn"}}));

if(st.bios){R.push(H("BIOS files"));
  const miss=f=>st.bios.need==="one"?"Missing (one of these is enough)":st.bios.need==="opt"?`Missing, optional: ${st.bios.note}`:`Missing${st.bios.note?` (${st.bios.note})`:""}`;
  if(st.bios.files.length)st.bios.files.forEach(f=>R.push(BSS.consoles.infoRow(f.name+(f.region?` · ${f.region}`:""),"",{text:f.state==="ok"?"✓ Good":f.state==="wrong"?"Wrong version: not the known good copy":miss(f),cls:f.state==="ok"||(f.state==="missing"&&(st.bios.need==="opt"||(st.bios.need==="one"&&st.bios.ok)))?"":"warn"})));
  else R.push(BSS.consoles.infoRow(st.bios.ok?"BIOS files found":"No BIOS files yet","",{text:st.bios.ok?"✓ Good":`${st.name} needs a BIOS dumped from your own console.`,cls:st.bios.ok?"":"warn"}));
  R.push(A("Open the BIOS folder","Open",`Opens the folder ${st.name} reads BIOS files from${st.bios.dir?`: ${st.bios.dir}`:""}. Copy the files from your own console there, then Check again.`,async()=>{try{await api.openBiosFolder(id)}catch(e){BSS.ui.toast(errMsg(e))}},{ns:true,when:()=>!!api.openBiosFolder}),
    A("Check again","Check","Looks in the BIOS folder again.",()=>{esReset(id);BSS.engine.bump()},{ns:true}))}
if(s.plan&&s.plan.changes){const ch=s.plan.changes.filter(c=>s.on[c.group]);R.push(H("What will change"));
  if(!ch.length)R.push(BSS.consoles.infoRow("Nothing, with these switches","",{text:""}));
  ch.slice(0,60).forEach(c=>R.push(BSS.consoles.infoRow(`${c.key} = ${c.value}`,"",{text:`${ES_NAME[c.group]||c.group} · ${String(c.file).split(/[\\/]/).pop()}`})));
  if(ch.length>60)R.push(BSS.consoles.infoRow(`…and ${ch.length-60} more`,""))}
return s.rows=R}
BSS.previews={CLIP,DECK,ES_DEF,ES_INFO,ES_KINDS,ES_NAME,PVS,clipGet,clipLoad,clipNeed,clipOk,clipRows,deckLoad,deckPadTip,deckRows,emuSetupRows,esCan,esGet,esReset,esS,esSub,pvLoad,pvRows,wnFor,wnList,wnPlain,wnRows};
})();
