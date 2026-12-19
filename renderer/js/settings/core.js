(function(){
"use strict";
const BSS=window.BSS=window.BSS||{};
const ST=BSS.S={};
const api=window.blackstone||{};
const esc=s=>String(s==null?"":s).replace(/[&<>"]/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]));
const clone=o=>JSON.parse(JSON.stringify(o));
const eq=(a,b)=>a===b||(a!=null&&b!=null&&String(a)===String(b))||(typeof a==="number"&&typeof b==="number"&&Math.abs(a-b)<1e-6);
const shelf=(name,...a)=>{const S=window.Shelf;if(!S||typeof S[name]!=="function")return undefined;try{return S[name](...a)}catch(e){console.warn("settings: Shelf."+name,e)}};
const applyUi=o=>shelf("applyUi",o);
const errMsg=e=>String(e&&e.message||e||"").replace(/^Error invoking remote method '[^']+': (Error: )?/,"");
const IC={
games:'<rect x="3" y="7" width="18" height="11" rx="4"/><path d="M8 11v3M6.5 12.5h3"/><circle cx="16" cy="12" r=".6"/><circle cx="18" cy="14" r=".6"/>',
pc:'<rect x="3" y="4" width="18" height="12" rx="2"/><path d="M8 20h8M12 16v4"/>',
apps:'<rect x="4" y="5" width="16" height="12" rx="2"/><path d="M10 9l4 2-4 2z"/>',
display:'<rect x="3" y="4" width="18" height="12" rx="2"/><path d="M7 20h10"/>',
perf:'<path d="M4 15a8 8 0 1 1 16 0"/><path d="M12 15l4-5"/>',
sound:'<path d="M5 9v6h4l5 4V5L9 9z"/><path d="M17 9a4 4 0 0 1 0 6"/>',
shelf:'<rect x="3" y="5" width="4" height="14" rx="1"/><rect x="9" y="5" width="4" height="14" rx="1"/><path d="M15 6l4 1-3 12-4-1z"/>',
museum:'<path d="M3 9l9-5 9 5M5 10v8M9 10v8M15 10v8M19 10v8M3 20h18"/>',
pad:'<path d="M7 8h10a4 4 0 0 1 4 4v1a3 3 0 0 1-5 2l-1-1H9l-1 1a3 3 0 0 1-5-2v-1a4 4 0 0 1 4-4z"/>',
art:'<rect x="4" y="4" width="16" height="16" rx="2"/><circle cx="9" cy="9" r="2"/><path d="M20 15l-5-5-9 10"/>',
pv:'<rect x="3" y="5" width="18" height="14" rx="3"/><path d="M10 9.5v5l4.5-2.5z"/>',
reading:'<path d="M12 6c-2-1.5-5-2-8-1.5V19c3-.5 6 0 8 1.5 2-1.5 5-2 8-1.5V4.5C17 4 14 4.5 12 6z"/><path d="M12 6v14.5"/>',
acct:'<circle cx="12" cy="9" r="4"/><path d="M4 20a8 8 0 0 1 16 0"/>',
sys:'<circle cx="12" cy="12" r="3"/><path d="M12 2v3M12 19v3M2 12h3M19 12h3M5 5l2 2M17 17l2 2M5 19l2-2M17 7l2-2"/>',
search:'<circle cx="11" cy="11" r="7"/><path d="M20 20l-4-4"/>',
phone:'<rect x="7" y="2.5" width="10" height="19" rx="2.2"/><path d="M11 18.5h2"/>'
};
const svg=k=>`<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">${IC[k]||""}</svg>`;
const THEMES=[["spectrum","Spectrum","linear-gradient(120deg,#3b2fb8,#1f7ad6 30%,#d8202f 55%,#1a8f2a 80%,#5a2bd0)"],
["classic","Spectrum Classic","linear-gradient(160deg,#3b2fb8,#5a2bd0 40%,#1b1450)"],
["keys","Keys","radial-gradient(circle,rgba(140,190,255,.95) 0 1.3px,transparent 1.8px) 0 55%/9px 7px,radial-gradient(ellipse 80% 40% at 50% 60%,rgba(80,120,255,.45),transparent 70%),linear-gradient(180deg,#05040f,#0a0a22 55%,#030309)"],
["arcade","Arcade","repeating-linear-gradient(0deg,rgba(0,0,0,.25) 0 1px,transparent 1px 3px),linear-gradient(180deg,transparent 62%,#ff3fc8 62.5%,rgba(255,63,200,.25) 66%,transparent 80%),radial-gradient(circle,#fff 0 1px,transparent 1.5px) 0 0/23px 17px,linear-gradient(180deg,#04020c,#1c0838 60%,#07021a)"],
["aurora","Aurora","radial-gradient(ellipse 80% 50% at 30% 20%,#25d6a0,transparent 70%),radial-gradient(ellipse 70% 50% at 75% 30%,#7a4cff,transparent 70%),#04101c"],
["midnight","Midnight","linear-gradient(90deg,transparent 10%,rgba(150,170,255,.9) 50%,transparent 90%) 0 70%/100% 2px no-repeat,radial-gradient(ellipse 60% 12% at 50% 70%,rgba(90,120,255,.45),transparent 72%),#000"],
["artwork","Artwork","linear-gradient(180deg,rgba(0,0,0,.1),rgba(0,0,0,.5)),radial-gradient(circle at 72% 30%,#ffe7a8 0 9%,transparent 10%),linear-gradient(172deg,#7fb6e8 0 46%,#4e8f4a 46.5% 64%,#2f5e30 64.5%)"],
["blur","Blur","radial-gradient(circle at 28% 34%,#ff9a5a,transparent 52%),radial-gradient(circle at 74% 58%,#5a7cff,transparent 54%),radial-gradient(circle at 42% 84%,#3ad0a0,transparent 50%),#2a2440"]];
const XTHEMES=Array.isArray(window.BS_EXTRA_THEMES);
if(XTHEMES)for(const t of window.BS_EXTRA_THEMES)if(t&&t.id&&!THEMES.some(x=>x[0]===t.id))THEMES.push([t.id,t.name,t.swatch||"#111"]);
const syncCustomThemes=()=>{for(let i=THEMES.length-1;i>=0;i--)if(/^custom-/.test(THEMES[i][0]))THEMES.splice(i,1);
for(const t of (window.BS_CUSTOM_THEMES||[]))if(t&&/^custom-[a-z0-9-]{1,48}$/.test(t.id))THEMES.push([t.id,String(t.name||"Custom"),`linear-gradient(rgba(0,0,0,.12),rgba(0,0,0,.12)),url("${String(t.bg||"").replace(/["\\\n\r]/g,"")}") center/cover no-repeat,#0b0c14`])};
syncCustomThemes();
const OFFICIAL={gc:"https://dolphin-emu.org/download/",wii:"https://dolphin-emu.org/download/",wiiu:"https://cemu.info/",sw:"https://eden-emu.dev/downloads",sw2:"https://github.com/Djihads80/Eglantine/releases",psp:"https://www.ppsspp.org/download/",ps2:"https://pcsx2.net/downloads/",ps3:"https://rpcs3.net/download",ps4:"https://shadps4.net/downloads",ps5:"https://github.com/Jetsku/KytyPS5/releases",n3ds:"https://azahar-emu.org/pages/download/",x360:"https://xenia.jp/download/",xbox:"https://xemu.app/",psx:"https://github.com/stenzek/duckstation/releases",nds:"https://melonds.kuribo64.net/downloads.php",nes:"https://www.retroarch.com/?page=platforms",snes:"https://www.retroarch.com/?page=platforms",n64:"https://www.retroarch.com/?page=platforms",gb:"https://www.retroarch.com/?page=platforms",gbc:"https://www.retroarch.com/?page=platforms",gba:"https://www.retroarch.com/?page=platforms",megadrive:"https://www.retroarch.com/?page=platforms",mastersystem:"https://www.retroarch.com/?page=platforms",gamegear:"https://www.retroarch.com/?page=platforms",dreamcast:"https://www.retroarch.com/?page=platforms",retroarch:"https://www.retroarch.com/?page=platforms",steam:"https://store.steampowered.com/about/",stremio:"https://www.stremio.com/downloads",nuvio:"https://github.com/NuvioMedia/NuvioDesktop"};
const HELP={gc:"Dolphin runs GameCube games. Point to Dolphin.exe.",wii:"Dolphin also runs Wii games. It can be the same Dolphin.exe as GameCube.",
wiiu:"Cemu runs Wii U games: .wua, .wud / .wux or extracted game folders. Disc images need your keys.txt set up in Cemu.",sw:"Eden runs Switch games. Point to eden.exe.",sw2:"Eglantine (an Eden fork) runs Switch 2 games. Point to eglantine.exe (forks like Orchid or Lichii are found too; Build picks which one plays). Unpacked game folders work (exefs + romfs, or base + updates: the newest update is started), and .nsp / .xci.",
psp:"PPSSPP runs PSP games. Point to PPSSPPWindows64.exe.",ps2:"PCSX2 runs PS2 games (.iso, .chd, .cso, .zso). It needs a PS2 BIOS of its own.",
ps3:"RPCS3 runs PS3 games. Install the PS3 system software in RPCS3 first.",ps4:"shadPS4 runs PS4 games: folders with an eboot.bin inside.",ps5:"Kyty (KytyJets) runs PS5 games: folders with an eboot.bin inside. Blackstone starts them with your Kyty launcher's settings (resolution, controller, add-ons folder) and the build's own preset.",
x360:"Xenia runs Xbox 360 games: .iso discs, extracted folders, XBLA .xex files or .zar archives.",xbox:"xemu runs original Xbox games: .iso discs in XISO format. Set its BIOS, boot ROM and hard disk image in xemu once.",n3ds:"Azahar runs 3DS games: decrypted .3ds / .cci / .cxi, or decrypted .cia files (installed into Azahar the first time you play)."};
const MUS_DEF={tv:false,mail:true,bright:1,warmth:0,spot:1,wall:"plaster",floor:"stone",shelf:"walnut",bench:false,plinths:false,ropes:false,posters:false,dust:1,timeOfDay:false,walkIn:true,tvStand:"cart",tvSize:"m",tvPos:"right",tvCh:"ads",tvVol:1,tvMute:false,tvNear:false,tvCrt:.6,tvAnim:true};
const MUS_OPTS={light:[["gallery","Classic"],["daylight","Daylight"],["night","Evening"],["neon","Neon night"],["spotlit","Spotlit gallery"],["lightsout","Lights out"]],
tvStand:[["cart","Wooden TV cart"],["cabinet","Low cabinet"],["floor","Floor-standing set"],["wall","Wall mount"]],tvSize:[["s","Small"],["m","Medium"],["l","Large"]],tvPos:[["left","Left"],["centre","Centre"],["right","Right"]],tvCh:[["ads","Vintage commercials"],["trailers","Game trailers"],["recent","Recently played"],["mix","Shuffle all"]],
wall:[["plaster","Dark plaster"],["wood","Wood panels"],["brick","Brick"],["wallpaper","Wallpaper"],["green","Green"],["burgundy","Burgundy"],["navy","Navy"]],
floor:[["stone","Stone"],["wood","Wood boards"],["carpet","Carpet"],["checker","Checkerboard"]],shelf:[["walnut","Walnut"],["oak","Oak"],["black","Black"],["white","White"]]};
function musOpts(key){const R=window.BlackstoneMuseumRoom,o=R&&R.opts&&R.opts.find(x=>x.key===key);return o&&o.opts?o.opts:MUS_OPTS[key]}
const musDef=k=>{const R=window.BlackstoneMuseumRoom;return R&&R.defaults&&R.defaults[k]!==undefined?R.defaults[k]:MUS_DEF[k]};
ST.root=null;
ST.stage=null;
ST.E={};;
ST.isOpen=false;
ST.active=false;
ST.closing=false;
ST.info=null;
ST.cfg=null;
ST.SECTIONS=[];;
ST.saveT=0;
ST.pending=false;
ST.needRescan=false;
ST.raChanged=false;;
ST.secI=0;
ST.rowI=0;
ST.focus="side";
ST.sub=null;
ST.subRet=0;
ST.query="";
ST.results=null;
ST.resultTotal=0;
ST.preSearch=null;;
ST.oskI=0;
ST.oskLayer=0;
ST.edit=null;
ST.grab=null;
ST.infoOpen=false;
ST.device="key";
ST.padId="";
ST.ci=0;;
ST.det=null;
ST.detecting=false;
ST.status={};
ST.svcBusy={};
ST.displays=null;
ST.outputs=null;
ST.autostart=null;
ST.homeApp=null;
ST.hidden=null;
ST.ipl=null;
ST.sw2b=null;
ST.pathOk={};
ST.pathAsk=new Set();;
ST.askT={};
ST.toastT=0;
ST.peekT=0;
ST.themeT=0;
ST.rafId=0;
ST.primed=false;
ST.openId=0;;
const held={};
function gp(path){let o=ST.cfg;for(const k of path.split(".")){if(o==null||typeof o!=="object")return undefined;o=o[k]}return o}
function sp(path,v){BSS.engine.secDrop();const ks=path.split(".");let o=ST.cfg;for(let i=0;i<ks.length-1;i++){if(o[ks[i]]==null||typeof o[ks[i]]!=="object")o[ks[i]]={};o=o[ks[i]]}o[ks[ks.length-1]]=v}
const bindv=(path,def)=>({path,d:def,get:()=>{const v=gp(path);return v===undefined||v===null?def:v},set:v=>sp(path,v)});
const bindb=(path,def)=>({path,d:def,get:()=>{const v=gp(path);return v===undefined||v===null?def:!!v},set:v=>sp(path,!!v)});
const C=(label,path,opts,def,info,x={})=>({t:"choice",label,opts,info,...bindv(path,def),...x});
const T=(label,path,def,info,x={})=>({t:"toggle",label,info,...bindb(path,def),...x});
const S=(label,path,def,min,max,step,fmt,info,x={})=>({t:"slider",label,min,max,step,fmt,info,...bindv(path,def),...x});
const A=(label,btn,info,run,x={})=>({t:"action",label,btn,info,run,...x});
const smOn=()=>!!(window.bsPlatform&&bsPlatform.has("winMode"))&&gp("ui.seamless")!==false;
const rmSys=()=>{const o=window.bsPlatform&&bsPlatform.os;return o==="android"?"Android":o==="linux"?"the system":"Windows"};
const rmSysOff=()=>{try{return matchMedia("(prefers-reduced-motion: reduce)").matches}catch{return false}};
const rmOn=()=>{const v=gp("ui.reduceMotion");return v===true||(v==="system"&&rmSysOff())};
const smMode=()=>{const m=gp("ui.screenMode");return m==="window"||m==="full"?m:gp("ui.startFullscreen")===false?"window":"full"};
const F=(label,path,kind,info,x={})=>({t:"path",label,kind,info,...bindv(path,""),d:undefined,...x});
const X=(label,path,info,x={})=>({t:"text",label,info,...bindv(path,""),d:undefined,...x});
const H=(text,x={})=>({t:"head",text,...x});
ST.MORE={};;
const M=(label,id,info,lead,rows,x={})=>{ST.MORE[id]={id,name:label,lead,rows,extra:x.extra};return {t:"action",label,btn:"",open:true,pg:id,info,ns:true,run:()=>BSS.engine.openSub({kind:"more",id}),...x}};
const optsOf=r=>typeof r.opts==="function"?r.opts()||[]:r.opts;
function idxOf(r,o){const v=r.get();let i=o.findIndex(x=>eq(x[0],v));if(i<0)i=o.findIndex(x=>eq(x[0],r.d));return Math.max(0,i)}
const isChanged=r=>r.d!==undefined&&r.get&&!eq(r.get(),r.d);
const shown=r=>!r.when||r.when();
function consoleList(){return ST.info&&ST.info.consoles||[]}
function tileList(){const L=consoleList();return [...L.filter(c=>sysCfg(c.id).enabled!==false),...L.filter(c=>sysCfg(c.id).enabled===false)]}
function sysCfg(id){ST.cfg.systems=ST.cfg.systems||{};const c=ST.cfg.systems[id]||(ST.cfg.systems[id]={enabled:true,emulator:"",gameArgs:"",emulatorArgs:"",romDirs:[],artDir:"",bootOnLaunch:true});if(!Array.isArray(c.romDirs))c.romDirs=[];return c}
function conState(c){const s=sysCfg(c.id);if(s.enabled===false)return "off";return s.emulator&&s.romDirs.length?"ok":s.emulator||s.romDirs.length?"warn":""}
const gameCount=id=>{const m=shelf("gameCounts");return m&&typeof m[id]==="number"?m[id]:null};
function conStatus(c){const s=sysCfg(c.id),d=conState(c),n=s.romDirs.length,g=gameCount(c.id);
return d==="off"?"Shelf hidden":d==="ok"?(g!=null?`Ready · ${g} game${g===1?"":"s"}`:`Ready · ${n} folder${n===1?"":"s"}`):d==="warn"?(s.emulator?"Add a games folder":`Needs ${c.emulatorName||"its emulator"}`):"Not set up"}
const progName=p=>String(p||"").split(/[\\/]/).pop().replace(/\.exe$/i,"");
const emuShownName=c=>{const n=progName(((ST.cfg&&ST.cfg.systems&&ST.cfg.systems[c.id])||{}).emulator).toLowerCase();return ({citron:"Citron",ryujinx:"Ryujinx"})[n]||c.emulatorName||""};
const folderName=p=>{const L=String(p||"").split(/[\\/]/).filter(Boolean);return L.slice(-2).join(" › ")||String(p||"")};
function consolesReady(){const on=consoleList().filter(c=>sysCfg(c.id).enabled!==false);return `${on.filter(c=>conState(c)==="ok").length}/${on.length}`}
const melody=()=>{const v=voiceOf(gp("ui.soundTheme"));return v==="melody"||(v==="instrument"&&(gp("ui.instrument.mode")==="song"))};
const voiceOf=v=>({arcade:"musicbox",pulse:"musicbox",glass:"aero",wood:"aero",xylo:"melody",jazz:"melody"})[v]||v||"aero";
const VOICE_OPTS=[["aero","Aero"],["melody","Melody"],["musicbox","Music box"],["disc","Disc-era"],["handheld","Handheld"],["living","Living room"]];
const SND={packs:[],loaded:false,busy:false};
function sndLoad(force){if(!api.soundPacks||(SND.loaded&&!force))return;SND.loaded=true;Promise.resolve(api.soundPacks()).then(p=>{SND.packs=(p||[]).filter(x=>x&&x.id);BSS.engine.bump()}).catch(()=>{})}
const sndIdOf=p=>p.kenney?p.id:"pack:"+p.id;
function sndOpts(){sndLoad();return [...VOICE_OPTS,...SND.packs.map(p=>[sndIdOf(p),p.name||p.id])]}
function sndCur(v){v=voiceOf(v);if(v==="instrument"||/^instrument:/.test(v))return "melody";return sndOpts().some(o=>o[0]===v)?v:"aero"}
function sndConsoleRows(){const m=gp("ui.soundByShelf")||{};return consoleList().filter(c=>c&&c.id&&(m[c.id]||gameCount(c.id)==null||gameCount(c.id)>0)).map( c=>({t:"choice",label:c.name||c.id,opts:()=>[["","Same as everywhere"],...sndOpts()],ns:true,keys:"sound "+(c.name||c.id),
get:()=>{const v=(gp("ui.soundByShelf")||{})[c.id]||"";return v?sndCur(v):""},set:v=>{const n=Object.assign({},gp("ui.soundByShelf")||{});if(v)n[c.id]=v;else delete n[c.id];sp("ui.soundByShelf",n)},
live:()=>shelf("sound",{byShelf:gp("ui.soundByShelf")||{},preview:"open"})}))}
async function sndAdd(kind){if(SND.busy||!api.soundPackPick)return;SND.busy=true;try{const p=await api.soundPackPick(kind);if(p&&p.id){SND.loaded=false;sndLoad(true);BSS.ui.toast(`Added "${p.name||p.id}" to the sound list`+(p.unsupported&&p.unsupported.length?` · ${p.unsupported.length} file${p.unsupported.length===1?"":"s"} couldn't be used`:""))}}catch(e){BSS.ui.toast(errMsg(e))}finally{SND.busy=false}}
function sndCustomRows(){sndLoad();const R=[A("Add from a folder","Choose","A folder of sound files.",()=>sndAdd("folder"),{ns:true}),A("Add from files","Choose","One or more sound files.",()=>sndAdd("files"),{ns:true}),A("Add from a ZIP","Choose","A ZIP of sound files.",()=>sndAdd("zip"),{ns:true})];
if(SND.packs.length){R.push(H("Your custom sounds"));SND.packs.forEach(p=>R.push(A(p.name||p.id,"Remove",`${(p.files||[]).length} file${(p.files||[]).length===1?"":"s"}. Removing it puts anything that used it back to Aero.`,()=>twice("sndrm-"+p.id,async()=>{try{await api.soundPackRemove(p.id);const id=sndIdOf(p);if(gp("ui.soundTheme")===id)sp("ui.soundTheme","aero");const m=Object.assign({},gp("ui.soundByShelf")||{});for(const k in m)if(m[k]===id)delete m[k];sp("ui.soundByShelf",m);shelf("sound",{theme:gp("ui.soundTheme")||"aero",byShelf:m});SND.loaded=false;sndLoad(true)}catch(e){BSS.ui.toast(errMsg(e))}},"Press again to remove it"),{ns:true,ask:"sndrm-"+p.id})))}
return R}
const swapAB=()=>{const v=gp("ui.confirmButton")||"auto";return v==="b"||(v==="auto"&&padKind()==="nintendo")};
function padKind(){if(window.BS_padStyleOf)return BS_padStyleOf(ST.padId);return /054c|dualsense|dualshock|playstation|^wireless controller/i.test(ST.padId)?"ps":/057e|nintendo|pro controller|joy-con/i.test(ST.padId)?"nintendo":"xbox"}
function padStyle(){const p=gp("ui.buttons")||"auto";if(p==="xbox"||p==="ps"||p==="nintendo")return p;if(window.BS_padStyleOf)return BS_padStyleOf(ST.padId); return /054c|dualsense|dualshock|playstation|^wireless controller/i.test(ST.padId)?"ps":/057e|nintendo|pro controller|joy-con/i.test(ST.padId)?"nintendo":"xbox"}
addEventListener("bs-custom-themes",()=>{try{syncCustomThemes();if(typeof BSS.ui.render==="function"&&window.Settings&&Settings.isOpen&&Settings.isOpen())BSS.ui.render()}catch{}});
addEventListener("bs-padstyle",()=>{try{ST.oskSig="";if(ST.device==="pad"&&typeof BSS.ui.render==="function")BSS.ui.render()}catch{}});
function comboOpts(){const st=padStyle(),N=st==="ps"?{lb:"L1",rb:"R1",start:"Options",back:"Share",b:"Circle"}:st==="nintendo"?{lb:"L",rb:"R",start:"Plus",back:"Minus",b:"A"}:{lb:"LB",rb:"RB",start:"Start",back:"Back",b:"B"};
return [["l3+r3","L3 + R3"],["lb+rb+start",`${N.lb} + ${N.rb} + ${N.start}`],["back+b",`${N.back} + ${N.b}`],["start+back",`${N.start} + ${N.back}`]]}
const SVC_N={ra:"RetroAchievements",fanart:"fanart.tv",steamgriddb:"SteamGridDB",screenscraper:"ScreenScraper",igdb:"IGDB",romm:"RomM"},ART_SVC=["fanart","steamgriddb","screenscraper"];
const svcSet=s=>s==="ra"?!!(gp("ra.user")&&gp("ra.key")):s==="screenscraper"?!!(gp("keys.ssUser")&&gp("keys.ssPass")):s==="igdb"?!!(String(gp("keys.igdbId")||"").trim()&&String(gp("keys.igdbSecret")||"").trim()):!!gp("keys."+s);
function svcState(s){const st=ST.status[s]||{};if(!svcSet(s))return {state:"none"};return st.state&&st.state!=="none"?st:{state:"unknown"}}
function acctDot(){const L=["ra",...ART_SVC].map(svcState).filter(x=>x.state!=="none"&&x.state!=="unknown");if(!L.length)return null;return L.some(x=>x.state==="fail")?"warn":"ok"}
function pathSub(p,want){if(!p)return null;const ok=ST.pathOk[p];if(ok==null){if(ok===undefined)ST.pathAsk.add(p);return null}const good=want==="file"?ok.file:ok.dir;return good?{text:want==="file"?"Found":"Folder found",cls:"ok"}:{text:"Can't find it",cls:"bad"}}
function openLink(url){if(api.openExternal)Promise.resolve(api.openExternal(url)).then(()=>BSS.ui.toast("Opened in your browser")).catch(e=>BSS.ui.toast(errMsg(e)));else BSS.ui.toast("Opening links needs a newer Blackstone")}
function twice(key,run,msg){const t=Date.now();if(ST.askT[key]&&t-ST.askT[key]<4000){ST.askT[key]=0;run()}else{ST.askT[key]=t;BSS.ui.toast(msg||"Press again to confirm");setTimeout(()=>{if(ST.askT[key]===t){ST.askT[key]=0;BSS.engine.bump()}},4100)}BSS.engine.bump()}
const asking=key=>ST.askT[key]&&Date.now()-ST.askT[key]<4000;
function build(){
const perfWhy=window.Perf&&Perf.detect?(()=>{try{const d=Perf.detect();return `Automatic picks ${({high:"High",balanced:"Balanced",low:"Low",handheld:"Handheld"})[d.tier]||d.tier} for this PC${d.why?" ("+d.why+")":""}`}catch{return "Automatic picks for this PC"}})():"Automatic picks for this PC";

ST.MORE={};const appRows=[];(ST.info.apps||[]).forEach(a=>{const p=`apps.${a.id}.`;appRows.push(M(a.name,"app-"+a.id,`${a.name}'s settings: whether it shows on the Media shelf, how it starts, and where it's installed.`,`Launched from the Media shelf.`,[
  T(`Show ${a.name}`,p+"enabled",true,a.id==="stremio"?"Puts Stremio on the Media shelf, and your Stremio library on the museum's movie shelves.":`Puts ${a.name} on the Media shelf.`,{rescan:true}),
  T("Go fullscreen after start",p+"fullscreen",true,"Presses the app's fullscreen key once its window is up."),
  T("Controller as mouse",p+"padMouse",false,"The left stick moves a pointer and A clicks, for apps with no controller support. Leave it off when the app has its own (Stremio: Settings → Enable gamepad support)."),
  F("Program",p+"path","file",`Found automatically. Point to ${(a.exeNames||[a.name+".exe"])[0]} if it's installed somewhere unusual.`,{rescan:true,ph:"Not found",filters:[{name:a.name,extensions:["exe"]}],want:"file",keys:a.name+" exe"}),
  A(`Get ${a.name}`,"Open site",`Opens ${a.name}'s download page in your browser.`,()=>openLink(OFFICIAL[a.id]||""),{when:()=>!!OFFICIAL[a.id]&&!gp(p+"path"),ns:true})],
  {btn:()=>!gp(p+"path")?"Not installed":gp(p+"enabled")===false?"Hidden":"On",keys:a.name+" app media"}))});
const musS=(label,key,min,max,step,fmt,info,x={})=>S(label,"ui.museumStyle."+key,musDef(key),min,max,step,fmt,info,{preview:"mus",...x});
const musC=(label,key,info,x={})=>C(label,"ui.museumStyle."+key,()=>musOpts(key),musDef(key),info,{preview:"mus",...x});
const musT=(label,key,info,x={})=>T(label,"ui.museumStyle."+key,musDef(key)!==undefined?!!musDef(key):true,info,{...x});
ST.SECTIONS=[
{g:"Games",id:"consoles",name:"Consoles",ic:"games",badge:consolesReady,lead:"Every console Blackstone can run. Pick one to set its emulator, games folders and how it starts.",rows:[
  {t:"consoles",label:"Consoles",info:""},
  H("For every console"),
  A("Find emulators again",()=>ST.detecting?"Searching…":"Search","Looks in the usual install places and your Blackstone folder for emulators and games folders you haven't set up yet, and fills in any console that has nothing set.",BSS.engine.runDetect,{keys:"detect scan auto find"}),

  A("RocketLauncher",()=>BSS.accounts.RL.busy?"…":ST.cfg.rocket&&ST.cfg.rocket.exe?"Found":"Find","Starts your games through RocketLauncher, the launcher HyperSpin uses: its fade screens, bezels, pause menu and the emulator you picked in RocketLauncherUI. Blackstone waits while you play, counts the time and comes back when RocketLauncher closes. Off unless you turn it on below; your emulators stay set up.",BSS.accounts.rlFind,
    {when:BSS.accounts.rlCan,ns:true,keys:"rocketlauncher rocket launcher hyperspin fade bezel pause",sub:BSS.accounts.rlSub}),
  C("Start games through RocketLauncher","rocket.mode",[["off","Off"],["all","Every console"],["some","Only the consoles I choose"]],"off","Every console: each console RocketLauncher has a system for starts through it, the rest keep their emulator. Only the consoles I choose: pick on each console's page. Off: Blackstone starts your emulators itself.",{when:()=>BSS.accounts.rlCan()&&BSS.accounts.rlHave(),keys:"rocketlauncher hyperspin start games"}),
  C("Front end RocketLauncher is told","rocket.frontend",[["","Its default"],["HyperSpin","HyperSpin"],["LaunchBox","LaunchBox"],["Playnite","Playnite"],["RocketLauncherUI","RocketLauncherUI"]],"","Whose settings and media RocketLauncher uses for its fade and pause screens. Its default: the front end set in RocketLauncherUI.",{when:BSS.accounts.rlOn,keys:"rocketlauncher plugin frontend hyperspin launchbox"}),
]},
{g:"Games",id:"pc",name:"PC games",ic:"pc",lead:"The games your stores have installed (Steam, Epic, GOG and more), on a shelf of their own. Playnite, decomps and ports: Custom games.",rows:[
  T("Show installed Steam games","steam.enabled",true,"Adds a PC shelf with every game Steam has installed. Uninstalled games are left out.",{rescan:true,keys:"steam"}),
  T("Hide Steam tools","steam.hideTools",true,"Leaves Proton, Steamworks Common Redistributables and other tools off the shelf.",{rescan:true,keys:"redistributables proton steam"}),
  F("Steam folder","steam.path","folder","The folder that contains steam.exe. Found automatically; change it only if Steam lives somewhere unusual.",{ph:"C:\\Program Files (x86)\\Steam",rescan:true,want:"dir",pickTitle:"Choose your Steam folder"}),
  A("Get Steam","Open site","Opens Steam's download page in your browser.",()=>openLink(OFFICIAL.steam)),

  T("Show installed Epic Games","pc.epic",true,"Adds the games the Epic Games Launcher has installed to the PC shelf. They start through the Epic launcher, so its sign-in and cloud saves work as usual.",{rescan:true,keys:"epic games store fortnite launcher",sub:()=>BSS.engine.pcCount("epic")}),

  T("Show installed GOG games","pc.gog",true,"Adds the games GOG Galaxy has installed to the PC shelf. GOG games have no copy protection, so Blackstone starts them itself, with the Home menu and quit combo like any game.",{rescan:true,keys:"gog galaxy store",sub:()=>BSS.engine.pcCount("gog")}),
  T("Show installed Ubisoft games","pc.ubisoft",true,"Adds the games Ubisoft Connect has installed to the PC shelf. They start through Ubisoft Connect, so its sign-in and cloud saves work as usual.",{rescan:true,keys:"ubisoft connect uplay store",sub:()=>BSS.engine.pcCount("ubisoft")}),
  T("Show installed EA games","pc.ea",true,"Adds the games the EA app has installed to the PC shelf. They start through the EA app, so its sign-in and cloud saves work as usual.",{rescan:true,keys:"ea app origin electronic arts store",sub:()=>BSS.engine.pcCount("ea")}),
  T("Show installed Xbox games","pc.xbox",true,"Adds the games the Xbox app has installed (Game Pass included) to the PC shelf. They start like any Xbox app game, signed in with your Microsoft account.",{rescan:true,keys:"xbox game pass microsoft store",sub:()=>BSS.engine.pcCount("xbox")}),

  A("Other PC games","Open","Games from Playnite or Quiver Launcher, decomps and recomps (Ship of Harkinian, Zelda 64 Recompiled…), PC ports and any other program go on the Custom shelf. This opens Custom games, where every way to bring them in is.",
    ()=>{if(typeof ST.MORE!=="undefined"&&ST.MORE&&ST.MORE["lib-custom"]){BSS.shelf.route("custom");return}BSS.engine.goSecId("custom");ST.focus="page";ST.rowI=0;BSS.engine.play("open");BSS.ui.render()},{ns:true,when:()=>ST.SECTIONS.some(s=>s.id==="custom")||(typeof ST.MORE!=="undefined"&&!!ST.MORE&&!!ST.MORE["lib-custom"]), keys:"playnite decomp decomps recomp recomps port ports other launcher custom quiver",sub:()=>({text:"Playnite, decomps, ports → Custom games"})}),
]},

{g:"Games",id:"custom",name:"Custom games",ic:"pc",lead:"Everything that isn't a console or store game: decomps and recomps, PC ports, games from Playnite or Quiver Launcher, and any other program. Each gets a case on the Custom shelf.",rows:[{t:"dyn",fn:BSS.engine.customRows}]},
{g:"Games",id:"apps",name:"Apps",ic:"apps",dot:()=>Object.values(ST.cfg.apps||{}).some(a=>a&&a.enabled!==false&&a.path)?"ok":null,lead:"Stremio and Nuvio, launched from the Media shelf.",rows:appRows},
{g:"Look & sound",id:"display",name:"Display",ic:"display",lead:"How the shelf looks from the couch.",rows:[
  C("Interface size","ui.uiScale",[[1,"Standard"],[1.15,"Large"],[1.3,"Extra large"]],1,"Bigger text and buttons for a TV across the room.",{more:"Large suits most 55\" and bigger TVs at 2–3 m. Extra large for very far seating.",live:()=>BSS.render.fit(),keys:"zoom text big small scale"}),

  {t:"theme",label:"Theme",info:"The colour and mood behind your shelves. This page takes on each theme's colour as you move through them; close Settings to see it on your shelf.",opts:()=>THEMES.map(t=>[t[0],t[1]]),...bindv("ui.theme","spectrum"),live:v=>{BSS.render.applyTint();clearTimeout(ST.themeT);ST.themeT=setTimeout(()=>shelf("setTheme",v),150)},keys:"spectrum classic keys arcade aurora midnight artwork blur picture wallpaper game art cube blue shift swirl oled forest crt vhs synthwave nebula abyss ember dusk prism hologram starfield stars rain rainy night cherry blossom sakura snow snowfall event horizon black hole glass lake northern lights neon city skyline cyberpunk deep sea ocean underwater jellyfish thunderstorm storm lightning clouds fireflies meadow desert dunes shooting star background colour color"},

  T("Keep themes moving while you scroll","ui.themeKeepMoving",!!(window.bsPlatform&&bsPlatform.os==="windows"),"On: a moving theme (Nebula, Rainy Night, Event Horizon and the rest) keeps going while the shelf slides. Off: it pauses until you stop, which keeps scrolling smoothest on a slower PC. At the Handheld or Low performance level, or with Reduce motion, themes stay still anyway.",
    {keys:"theme animation moving motion pause scroll scrolling keep animated",live:v=>applyUi({themeKeepMoving:v})}),

  M("Custom themes","custom-themes","Make a theme from any picture, or open the folder your themes live in.","A picture becomes a theme behind your shelves.",[
  A("Make a theme from a picture","Choose","Pick any picture (JPG, PNG, WebP or SVG). Blackstone makes a theme from it and shows it behind your shelves. Change its name, shade or glow later in its theme.json.",async()=>{
    const f=await BSS.engine.pick({kind:"file",title:"Choose a picture for your theme",filters:[{name:"Pictures",extensions:["jpg","jpeg","png","webp","svg"]}]}),file=typeof f==="string"?f:f&&f.path;if(!file)return;
    try{const id=await api.customThemeCreate(file);await shelf("reloadCustomThemes");if(id&&(window.BS_CUSTOM_THEMES||[]).some(t=>t.id===id)){sp("ui.theme",id);shelf("setTheme",id);BSS.render.applyTint();BSS.engine.changed(null);const t=window.BS_CUSTOM_THEMES.find(x=>x.id===id);BSS.ui.toast(`New theme: ${t?t.name:"your picture"}`)}else BSS.ui.toast("Theme made. Find themes again to see it")}catch(e){BSS.ui.toast(errMsg(e))}},
    {when:()=>!!api.customThemeCreate,keys:"custom own theme picture wallpaper photo image background make create",ns:true}),
  A("Open custom themes folder","Open","Each folder in it is a theme: a picture named background, an optional picture per console (gc.jpg, ps2.png…) and theme.json for its name, shade, blur and glow. A text file there explains it.",async()=>{try{await api.customThemesOpen()}catch(e){BSS.ui.toast(errMsg(e))}},
    {when:()=>!!api.customThemesOpen,keys:"custom themes folder",ns:true}),
  A("Find themes again","Find","Looks in the custom themes folder again after you add, change or remove a theme.",async()=>{await shelf("reloadCustomThemes");const n=(window.BS_CUSTOM_THEMES||[]).length;BSS.ui.toast(n?`${n} custom theme${n===1?"":"s"}`:"No custom themes yet")},
    {when:()=>!!api.customThemes,keys:"custom themes reload refresh",ns:true})],
    {when:()=>!!api.customThemeCreate,keys:"custom own themes picture wallpaper photo image background make create folder"}),
  C("Clock","ui.clock",[["full","Day, date and time"],["time","Time only"],["off","Hidden"]],"full","What shows in the top corner of the shelf.",{keys:"time date",live:v=>applyUi({clock:v})}),
  T("24-hour clock","ui.clock24",false,"Shows 18:30 instead of 6:30 PM.",{keys:"time 24 hour",live:v=>applyUi({clock24:v})}),

  C("Bottom screen","ui.bottomScreen",[["on","On"],["off","Off"]],"on","The small screen under the shelf shows the game you're on: its case to turn and open with a finger, its details, trophies and big touch buttons. While a game is playing the bottom screen is always handed to the game, so DS and 3DS emulators and bottom-screen mods get all of it.",{when:()=>!!(api.bottomScreen&&api.bottomScreen.available()),keys:"bottom screen second display dual thor touch ds 3ds",live:v=>api.bottomScreen.set(v!=="off"),

    get:()=>{const s=api.bottomScreen&&api.bottomScreen.status();return s&&typeof s.enabled==="boolean"?(s.enabled?"on":"off"):(gp("ui.bottomScreen")||"on")},
    sub:()=>{const s=api.bottomScreen&&api.bottomScreen.status();return s&&s.builtIn===false?{text:`A second display was found${s.name?` (${s.name})`:""}. On this device (${s.device||"not a Thor"}) it stays off unless you turn it on.`}:null}}),
  H("Starting up"),
  C("Startup animation","ui.bootIntro",[["ripple","Logo + ripple"],["fade","Logo + fade"],["off","Off"]],"ripple","The Blackstone logo shows while your shelf loads, then the games come in: the one you were on first, rippling out to each side, or the whole shelf fading up together. Off starts straight on the shelf.",{keys:"boot intro",live:v=>{try{localStorage.setItem("bootIntro",v)}catch{}}}),
  C("Open into","ui.openInto",[["last","Last shelf"],["home","Home shelf"],["museum","Museum"]],"last","Where Blackstone goes when it starts: the console shelf you were on last time, Home (continue playing and favourites), or straight into the museum.",{more:"Museum: after the Blackstone logo the lights come up in the museum overview (a little slower to start than the shelf). B still takes you to the shelf any time.",keys:"start startup boot launch open first home museum shelf",live:v=>applyUi({openInto:v})}),

  ...(window.bsPlatform&&bsPlatform.os==="android"?[C("Text size","ui.textSize",[["auto","Automatic"],["normal","Normal"],["large","Large"],["larger","Larger"],["largest","Largest"]],"auto","How big the text and everything else is. Automatic goes by your screen's size and Android's font size.",{keys:"text size font bigger larger small read zoom scale accessibility",live:v=>{try{localStorage.setItem("bs-textsize",v)}catch{}const cur=window.__bsLayoutW||1440;BSS.ui.toast("Resizing…");Promise.resolve(BSS.engine.save()).catch(()=>{}).then(()=>setTimeout(()=>{if(({normal:1440,large:1280,larger:1152,largest:1024})[v]!==cur||v==="auto")location.reload()},350))}})]:[]),

  H("Games",{when:()=>!!(window.bsPlatform&&bsPlatform.has("winMode"))}),
  T("Seamless play","ui.seamless",true,"Starting and closing any game feels like a console. Steam, Epic, Ubisoft, EA and Xbox games get the loading screen until their window shows, the Home menu, playtime and the way back to the shelf too. The Home menu gets Go to desktop, and Screen & TV gets a window mode. Off: games start and close as they did before.",{keys:"seamless console steam epic ubisoft ea xbox store launcher home menu desktop playtime flicker flash window screen mode"}),
  H("More"),
  M("Screen & TV","display-more","Which screen, fullscreen and fitting the picture to your TV.","Set these once for your TV.",[
    {t:"choice",label:"Screen mode",opts:[["full","Full screen"],["window","Window"]],path:"ui.screenMode",d:"full",get:()=>smMode(),set:v=>sp("ui.screenMode",v),
      info:"Full screen: like a console; a fullscreen game keeps the taskbar out of sight, and the Windows key or alt-tab bring it up. Window: Blackstone in a window you can move and size (it opens where you left it) and the taskbar always there, so you can click away any time. F11, or the quick menu, switches too.",
      keys:"screen mode full screen fullscreen window windowed taskbar f11 desktop",when:smOn,live:v=>{if(api.setScreenMode)Promise.resolve(api.setScreenMode(v)).catch(e=>BSS.ui.toast(errMsg(e)))}},
    T("Start in fullscreen","ui.startFullscreen",true,"Opens Blackstone fullscreen. Press F11 any time to switch.",{keys:"full screen window",when:()=>!smOn()}),
    T("Hide the taskbar while games start and close","ui.hideTaskbar",true,"No taskbar flashing over the loading screen: it's hidden while a game starts and closes. While you play, a fullscreen game keeps it out of sight, and the Windows key or alt-tab bring it up.",{was:"Hide the taskbar during games",keys:"taskbar windows bar immersion flash desktop start menu alt tab",when:()=>!(smOn()&&smMode()==="window")}),
    C("Screen","ui.display",()=>ST.displays,"","Which screen Blackstone opens on, for a PC with both a monitor and a TV. Games open on the same screen.",{when:()=>!!(ST.displays&&ST.displays.length),keys:"monitor tv hdmi output display second",live:v=>{if(api.moveToDisplay){const d=(ST.displays||[]).find(x=>x[0]===v);Promise.resolve(api.moveToDisplay(v||(d&&d[2])||"")).catch(e=>BSS.ui.toast(errMsg(e)))}}}),
    S("Fit to TV","ui.safeArea",100,90,100,1,v=>v+"%","Shrinks everything slightly if your TV cuts off the edges of the picture (overscan). Watch the corners of the screen while you change it.",{keys:"overscan safe area edges cut off zoom",live:v=>{applyUi({safeArea:v});BSS.render.fit()}}),
  ]),
]},
{g:"Look & sound",id:"perf",name:"Performance",ic:"perf",lead:"How much Blackstone asks of your graphics card, and how much moves.",rows:[
  C("Performance","ui.performance",[["auto","Automatic"],["high","High"],["balanced","Balanced"],...(window.bsPlatform&&bsPlatform.os==="android"?[["handheld","Handheld"]]:[]),["low","Low"]],"auto",perfWhy+", and lets the museum render a touch softer whenever frames run slow.",{more:"High: everything on (reflections, glow, shadows, full resolution).\nBalanced: lighter shadows, background at 30 fps.\nLow: still background, no blur or shadows, museum at 0.8×.\nHandheld (Android): no reflections or glow pulse, no museum shadows, background at 30 fps.\nVisual effects and museum shadows follow this level.",keys:"fps lag slow graphics smooth effects reflections glow shadows",live:v=>shelf("setPerformance",v)}),

  C("Reduce motion","ui.reduceMotion",[[false,"Off"],["system","Follow "+rmSys()],[true,"On"]],false,"On tones down the startup ripple, the museum walk-in and the moving theme backgrounds (the shelf still slides)."+(rmSysOff()?` ${rmSys().replace(/^t/,"T")}'s animation effects are off: Follow ${rmSys()} would tone Blackstone down too.`:""),{keys:"animation accessibility motion sickness effects windows",live:v=>{applyUi({reduceMotion:v});document.body.classList.toggle("bss-reduce",rmOn())}}),
  C("Box shine","ui.boxShine",[["on","On"],["less","Less often"],["off","Off"]],"on","The light that sweeps across a box when you stop on it. Less often: only once you stay on a box for a moment.",{keys:"shine glance gleam sheen sweep light shimmer animation box",live:v=>applyUi({boxShine:v})}),
]},
{g:"Look & sound",id:"sound",name:"Sound",ic:"sound",lead:"Interface sounds, menu music, songs and the museum's room tone.",rows:[
  T("Interface sounds","ui.sound",true,"Ticks, whooshes and chimes as you move around.",{live:v=>shelf("sound",{enabled:v,preview:v?"open":null})}),
  S("Volume","ui.volume",.7,0,1,.05,v=>Math.round(v*100)+"%","How loud Blackstone's own sounds are. Games and apps aren't affected.",{keys:"loud quiet",live:v=>{shelf("sound",{volume:v});BSS.engine.soundSoon("open")}}),

  {t:"choice",label:"Sound",was:"Voice",opts:()=>sndOpts(),path:"ui.soundTheme",d:"aero",get:()=>sndCur(gp("ui.soundTheme")),set:v=>sp("ui.soundTheme",v),info:"Aero: soft, pure and airy; each console's shelf plays in its own key.\nMelody: a soft piano; moving along the shelf plays the next note of a song.\nMusic box: small steel tines.\nDisc-era: glassy, late-90s. Handheld: small and chirpy. Living room: warm and round.\nYour custom sounds are at the end of the list.",keys:"sound theme voice piano melody music box disc handheld living custom",live:v=>shelf("sound",{theme:v,preview:"open"})},
  M("Sound per console","sound-consoles","Give a console its own sound.","Each console can play its own sound; the rest use the one above.",[{t:"dyn",fn:sndConsoleRows}],{keys:"sound per console shelf own different",sub:()=>{const m=gp("ui.soundByShelf")||{},n=Object.keys(m).filter(k=>m[k]).length;return {text:n?`${n} console${n===1?"":"s"} with their own`:"All the same"}}}),
  M("Custom sounds","sound-custom","Add sounds from a game's files to the list.","Sound files you've taken from a game (WAV, OGG, MP3 or FLAC). Name them for what they do (move or cursor, select or open, back or cancel, error) and Blackstone plays each at its moment; anything missing plays Aero's.",[{t:"dyn",fn:sndCustomRows}],{when:()=>!!api.soundPackPick,keys:"custom sound add own game files wav ogg mp3 import",sub:()=>({text:SND.packs.length?`${SND.packs.length} added`:"None yet"})}),
  C("Menu music","ui.music",()=>[["drift","Drift"],["night","Night"],["glow","Glow"],...(api.musicList?[["mine","Your music"]]:[]),["off","Off"]],"off","Quiet ambient music under the shelf, like a console's home screen. Drift: airy and warm. Night: darker and slower. Glow: a slow music-box lullaby. It fades out when a game starts.",{get:()=>{const v=gp("ui.music");return ({calm:"drift",lounge:"night",chime:"glow"})[v]||v||"drift"} ,keys:"ambient background music bgm soundtrack",live:v=>shelf("sound",{music:v})}),
  S("Music volume","ui.musicLevel",.4,0,1,.05,v=>Math.round(v*100)+"%","How loud the menu music plays, under Blackstone's other sounds.",{keys:"ambient background music bgm quiet loud",when:()=>gp("ui.music")!=="off",live:v=>shelf("sound",{musicLevel:v})}),
  C("Boot sound","ui.bootSound",[["chime","Chime"],["crystal","Crystal"],["pulse","Pulse"],["horizon","Horizon"],["keys","Keys"]],"chime","The sting that plays with a console's boot animation.",{live:v=>{shelf("sound",{boot:v});BSS.engine.soundSoon("boot")}}),
  C("Boot screen length","ui.bootLen",[["short","Short"],["normal","Normal"],["long","Long"]],"normal","How long a console's boot screen stays up before the game starts (the built-in one; a console's own boot video plays to its end).",{keys:"boot animation intro launch time longer",when:()=>!!(window.bsPlatform&&bsPlatform.os==="android")}),
  C("Output device","ui.audioOut",()=>ST.outputs,"","Where Blackstone's sounds play. Games use their own emulator's audio setting.",{when:()=>!!(ST.outputs&&ST.outputs.length),keys:"audio hdmi speakers headphones",live:v=>applyUi({audioOut:v})}),
  A("Next song","Skip","Moves on to the next song.",()=>{if(window.Sound&&Sound.nextSong){Sound.nextSong("pick");if(Sound.play)Sound.play("shelf");const s=Sound.song&&Sound.song();if(s)BSS.ui.toast("Now playing: "+s.name)}},{when:melody,sub:()=>{const s=window.Sound&&Sound.song&&Sound.song();return s?{text:"Now playing: "+s.name}:null}}),
  H("More"),
  M("Room tone & songs","sound-more","The museum's room tone, and (with Melody) your own songs.","The quiet room sound in the museum, and the songs Melody plays.",[
    H("Museum"),
    T("Room tone in the museum","ui.museumRoom",true,"A quiet room sound while you walk the museum."),
    H("Songs",{when:melody}),
    T("Include the built-in songs","ui.builtInSongs",true,"With Melody, Blackstone's own songs play along with any MIDI files in your Songs folder.",{when:melody,live:v=>{if(window.Sound&&Sound.set)Sound.set({builtInSongs:v})}}),
    A("Songs folder","Open","Drop .mid files here (piano versions of game themes work great), then press Reload.",()=>api.openSongsFolder&&api.openSongsFolder(),{when:melody,keys:"midi"}),
    A("Reload songs","Reload","Reads your Songs folder again.",async()=>{const r=await shelf("reloadSongs");if(r)BSS.ui.toast(`${r.songs} song${r.songs===1?"":"s"} loaded`+(r.skipped&&r.skipped.length?` · ${r.skipped.length} couldn't be read`:""))},{when:melody}),
  ]),
]},
{g:"Blackstone",id:"shelf",name:"Shelf",ic:"shelf",lead:"How the shelf behaves: console order, shuffle and the idle show.",rows:[
  A("Console order","Reorder","The order of the consoles along the top. Home always comes first.",()=>BSS.engine.openSub({kind:"order"}),{keys:"shelf order arrange tabs move"}),

  ...(window.bsPlatform&&bsPlatform.os==="android"?[]:[A("Show the tour","Start","A one-minute look at the basics: consoles, Details, Inspect, the quick menu, the Art Studio and where to add games.",()=>{Promise.resolve(BSS.shelf.close()).then(()=>setTimeout(()=>{if(window.BS_TOUR)BS_TOUR.start()},450))},{keys:"tour tutorial intro help guide basics how learn"})]),

  M("My shelves","shelf-cols","Shelves you make yourself, mixing games from any console: make one, name it, search for games to put on it.","Each one is a shelf beside Home. Make one here (a name, then search your games), or press My shelves in any game's Details.",[{t:"dyn",fn:BSS.shelf.colManageRows}],{keys:"my shelves collections lists playlists own custom shelf make new",was:"Collections",btn:()=>{const n=BSS.shelf.colList().length;return n?`${n}`:"Make one"}}),

  C("Surprise me","ui.surpriseMe",[["all","From every shelf"],["shelf","From this shelf"],["off","Off"]],"all","The Surprise me case at the front of each shelf picks a random game: from all your consoles, or only the shelf you're on. Off takes the case away.",
    {keys:"random surprise shuffle hide remove case tile",get:()=>gp("ui.surpriseMe")==="off"?"off":gp("ui.shuffleAll")===false?"shelf":"all",set:v=>{if(v==="off")sp("ui.surpriseMe","off");else{sp("ui.surpriseMe","on");sp("ui.shuffleAll",v==="all")}},live:()=>shelf("reshelf")}),

  M("Which shelves randomize","surprise-picks","Pick the shelves whose games can come up: the Home screen's random games, the Surprise me shuffle, and the Surprise me case on each shelf. Switch off any console you don't want mixed in, like SNES.","Only the shelves switched on here take part in the Home random games and in a shuffle; only they get the Surprise me case.",[{t:"dyn",fn:BSS.shelf.surpriseRows}],
    {keys:"random surprise shuffle pick which shelves choose exclude include home snes",sub:()=>{const n=(gp("ui.surpriseSkip")||[]).length;return {text:n?`${n} left out`:"Every shelf"}}}),

  T("Emulator case","ui.emuCase",true,"The Open Dolphin (or other emulator) case at the front of each console's shelf, which starts the emulator on its own. Off takes it away.",{keys:"emulator case tile open dolphin hide remove shelf",live:()=>shelf("reshelf")}),
  T("Attract mode","ui.attract",true,"After a few idle minutes the shelf drifts through your boxes on its own, with the HUD faded, like a store display.",{keys:"idle screensaver demo"}),
  C("Attract mode starts after","ui.attractMinutes",[[1,"1 min"],[2,"2 min"],[3,"3 min"],[5,"5 min"],[10,"10 min"],[20,"20 min"],[30,"30 min"],[60,"60 min"]],3,"How long without input before the tour begins.",{keys:"idle",live:v=>applyUi({attractMinutes:v})}),

  ...(window.bsPlatform&&bsPlatform.os==="android"?[]:[
  C("Attract mode pace","ui.attractPace",[["slow","Slow"],["normal","Normal"],["fast","Fast"]],"normal","How long each box stays before the shelf moves on: about 7 seconds, 4 seconds or 2½ seconds.",{keys:"attract idle speed pace slow fast demo",when:()=>gp("ui.attract")!==false,live:v=>applyUi({attractPace:v})}),
  T("Attract mode visits other consoles","ui.attractWander",true,"At the end of a shelf it wanders on to the next console. Off: it stays on the shelf it started on.",{keys:"attract idle wander shelf consoles demo stay",when:()=>gp("ui.attract")!==false,live:v=>applyUi({attractWander:v})}),
  A("Try attract mode","Start","Settings closes and attract mode starts at once; any button, key or mouse movement stops it.",()=>{Promise.resolve(BSS.shelf.close()).then(()=>setTimeout(()=>shelf("attractNow"),600))},{keys:"attract idle demo start now try preview screensaver",when:()=>gp("ui.attract")!==false})]),
  C("Dim the screen after","ui.dimMinutes",[[0,"Never"],[10,"10 min"],[20,"20 min"],[30,"30 min"]],0,"Fades the screen to black after a long idle spell, to protect OLED TVs. Any button wakes it.",{keys:"oled burn in screensaver blank sleep",live:v=>applyUi({dimMinutes:v})}),
]},
{g:"Blackstone",id:"museum",name:"Museum",ic:"museum",lead:"Your collection's room. Changes preview live behind this page; all of them can also be changed inside the museum (Y).",rows:[
  H("Lighting"),
  {t:"choice",label:"Scene",opts:()=>musOpts("light"),...bindv("ui.museumLight","gallery"),set:v=>{sp("ui.museumLight",v);if(ST.cfg.ui.museumStyle)ST.cfg.ui.museumStyle.timeOfDay=false},info:"The whole room's light at once, cross-faded as you change it. Classic is the original look; Neon night lights each shelf in its console's colour; Lights out leaves only the TV and the shelves' own glow.",keys:"lighting mood daylight evening neon spotlit gallery dark",preview:"mus",live:v=>shelf("setMuseumLight",v)},
  musT("Follow the time of day","timeOfDay","Daylight in the morning, Classic in the afternoon, Evening at night."),
  M("Fine-tune the light","mus-light","Brightness, warmth, the spotlight on the case and the dust in the light.","On top of the scene you picked.",[
    musS("Brightness","bright",.4,1.6,.1,v=>Math.round(v*100)+"%","Overall brightness of the room, on top of the scene."),
    musS("Warmth","warmth",-1,1,.1,v=>v>.05?`Warm ${Math.round(v*100)}%`:v<-.05?`Cool ${Math.round(-v*100)}%`:"Neutral","Cooler or warmer light."),
    musS("Spotlight on the case","spot",0,2,.1,v=>Math.round(v*100)+"%","How strongly the selected case is lit.",{preview:null}),
    musS("Dust in the light","dust",0,2,.25,v=>v===0?"Off":Math.round(v*100)+"%","Specks drifting in the lamp light. (The Low performance level turns them off.)",{preview:null}),
  ]),
  H("Retro TV"),
  musT("Retro TV","tv","A CRT in the room that plays vintage commercials for your games, their trailers, or what you played lately.",{keys:"commercials ads crt television trailers",preview:"mus"}),

  A("Choose what's on","Open guide","Opens the museum at the TV with its guide: commercials, trailers, recently played, or all three shuffled. Switches the TV on if it's off.",async()=>{await BSS.shelf.close();if(shelf("openTvGuide")===false)shelf("toast","The museum opens from the shelf");},{keys:"tv guide channel whats on commercials trailers shuffle favourites"}),
  M("TV set & sound","mus-tv","The TV's stand, size, place in the room, channel, sound and CRT look.","How the retro TV looks and sounds.",[
    ...(()=>{const on=()=>!!gp("ui.museumStyle.tv"),pct=v=>v<=0?"Off":Math.round(v*100)+"%";return [
      musC("Stand","tvStand","A wooden cart with a VCR, a low cabinet with a couple of consoles inside, a floor-standing tube set, or a bracket on the wall.",{when:on,keys:"cart cabinet wall mount floor"}),
      musC("Size","tvSize","Small, medium or large.",{when:on}),
      musC("Position","tvPos","Left or right of the room, or in the middle between the shelves and the reading corner (which moves along to make room).",{when:on,keys:"left right centre center"}),
      musC("Channel","tvCh","What's on when you switch it on. At the TV, up and down change the channel too; Shuffle all mixes the other three.",{when:on,keys:"commercials trailers recently played",preview:null}),
      musS("TV volume","tvVol",0,1,.1,pct,"On top of Blackstone's own volume.",{when:on,preview:null,keys:"sound loud"}),
      musT("Mute the TV","tvMute","Pictures only.",{when:on,keys:"sound silent"}),
      musT("Sound only when I'm looking at it","tvNear","The sound fades in as you face the TV or walk up to it, and away as you leave.",{when:on,keys:"sound fade near"}),
      musS("CRT effect","tvCrt",0,1,.1,pct,"Scanlines, curved glass and glow on the TV's picture.",{when:on,keys:"scanlines curvature glow"}),
      musT("Power on and off animation","tvAnim","The picture opens out of a bright line when it switches on, and folds back to a dot when it goes off.",{when:on})]})(),
  ],{when:()=>!!gp("ui.museumStyle.tv")}),
  H("Room"),
  M("Walls, gallery & visits","mus-room","Walls, floor and shelves, the gallery pieces, how a visit starts, and resetting the room.","The room itself, the pieces in it and how a visit starts.",[
    H("Room"),
    musC("Walls","wall","The walls of the room."),musC("Floor","floor","What the floor is made of."),musC("Shelves","shelf","The wood (or paint) of the shelves."),
    H("Gallery pieces"),
    musT("Display plinths","plinths","Your favourite (or most played) games on lit plinths."),musT("Velvet ropes","ropes","Brass posts and a velvet rope."),musT("Museum bench","bench","A bench in front of the shelves."),musT("Posters of your favourites","posters","Framed box-art posters on the walls."),
    H("Visits"),
    musT("Deliveries for new games","mail","New games arrive in a parcel you unpack, instead of already being on the shelf. From your next visit.",{keys:"mail parcel crate package"}),
    musT("Walk-in when you enter","walkIn","The lights come on shelf by shelf. Off goes straight to the overview.",{keys:"intro lights skip"}),
    A("Reset the room",()=>asking("musreset")?"Press again":"Reset","Puts every museum setting back to how it started.",()=>twice("musreset",()=>{delete ST.cfg.ui.museumStyle;ST.cfg.ui.museumLight="gallery";shelf("setMuseumLight","gallery");BSS.engine.changed(null);BSS.ui.toast("The room is back to how it started")},"Press again to reset the room"),{warnBtn:()=>asking("musreset")}),
  ]),
]},
{g:"Blackstone",id:"pad",name:"Controller",ic:"pad",lead:"Pads, button prompts and the in-game Home menu.",rows:[
  {t:"dyn",fn:()=>{const n=window.BS_padName?BS_padName():"";return [A(n?`In use: ${n}`:"No controller in use yet","Refresh",n?"The controller Blackstone last saw you press, and the buttons it shows for it. Press a button on another one to switch.":"Press a button on a controller and Blackstone shows what it is here.",()=>{try{ST.listSig="";BSS.ui.render()}catch{}},{keys:"detected controller which pad model dualsense xbox switch",ns:true})]}},
  C("Button prompts","ui.buttons",[["auto","Match my controller"],["xbox","Xbox (A B X Y)"],["ps","PlayStation (shapes)"],["nintendo","Nintendo (B A Y X)"]],"auto","Changes the button pictures on screen.",{keys:"glyphs icons playstation xbox",live:v=>shelf("setButtons",v)}),
  C("Confirm button","ui.confirmButton",()=>{const st=padStyle(),L=st==="ps"?["Cross","Circle"]:st==="nintendo"?["B","A"]:["A","B"];return [["auto","Match my controller"],["a",`${L[0]} (bottom)`],["b",`${L[1]} (right)`]]},"auto","Which button selects. Match my controller: A on the right with a Switch pad, as on a Switch; the bottom button with Xbox and PlayStation pads.",{keys:"swap a b nintendo",live:v=>applyUi({confirmButton:v})}),
  C("Scroll speed","ui.scrollSpeed",[["relaxed","Relaxed"],["normal","Normal"],["fast","Fast"]],"normal","How quickly the shelf moves when you hold the stick or d-pad.",{keys:"repeat hold speed",live:v=>applyUi({scrollSpeed:v})}),
  T("Controller rumble","ui.rumble",true,"Short pulses as you play: launching a game, the shuffle landing, favouriting or hiding a game, changing shelf, and picking things up in the museum.",{keys:"vibration"}),
  ...(window.bsPlatform&&bsPlatform.os==="android"?[]:[

    M("Wii remote","pad-wiimote","A Wii remote on a Mayflash DolphinBar: point to move the hand, A to click. Turn it on or off, and how you hold it.","A Wii remote on a Mayflash DolphinBar, as a pointer and a controller.",[
    T("Wii remote","ui.wiimote",true,"A Wii remote on a Mayflash DolphinBar, left in its Dolphin mode (4): point at the screen to move the hand, press A to click, hold A and move to drag the shelf. The D-pad and buttons work like a controller, and Home opens the Home menu. Dolphin gets the remote for its games.",{keys:"wiimote wii remote dolphinbar mayflash pointer ir motion"}),
    C("Hold the remote","ui.wmHold",[["upright","Upright (pointing)"],["sideways","Sideways"]],"upright","Upright: A selects, B goes back. Sideways, like a classic pad: the D-pad turned, 2 selects, 1 goes back.",{keys:"wiimote sideways horizontal",when:()=>gp("ui.wiimote")!==false}),
    S("Pointer speed","ui.wmSpeed",1.5,.8,3,.1,v=>(+v).toFixed(1)+"×","How far the hand moves for a turn of the remote: higher covers the screen with a smaller turn.",{keys:"wiimote sensitivity pointer",when:()=>gp("ui.wiimote")!==false})],
    {btn:()=>gp("ui.wiimote")===false?"Off":"On",keys:"wiimote wii remote dolphinbar mayflash pointer"})]),

  H("Home menu"),
  T("Home menu","ui.homeMenu",true,"In a game: press Guide (or hold View / Back for a second) to pause, save, load, take a screenshot or quit. On the shelf: the same button opens Home shelf, Museum, Settings and Power. Keyboard: Home or P.",{more:"If Guide opens the Xbox Game Bar instead, turn off 'Open Game Bar using this button on a controller' in Windows Settings → Gaming."}),
  C("Home menu layout","ui.homeLayout",[["side","Side guide"],["center","Centred card"]],"side","Where the Home menu appears.",{when:()=>gp("ui.homeMenu")!==false}),
  H("Quit combo"),
  T("Quit combo","ui.quitCombo",true,"Hold these buttons about a second while a game runs to close the emulator and come back; hold them on the shelf to quit Blackstone."),
  {t:"choice",label:"Buttons to hold",when:()=>gp("ui.quitCombo")!==false,opts:comboOpts,...bindv("ui.quitComboKeys","l3+r3"),set:v=>{sp("ui.quitComboKeys",v);sp("ui.quitComboChosen",true)},info:"The buttons for the quit combo. They're the same buttons by position on every pad.",keys:"quit combo exit close game hold l3 r3 lb rb start back select plus minus options share"},
]},

{g:"Library",id:"art",name:"Box art & manuals",ic:"art",lead:"How your box art looks, what's still missing, and your manuals.",dot:()=>BSS.art.artNoCover()>0?"warn":null,rows:[
  H("Box art",{em:BSS.art.artSummary}),
  M("Art Studio","art-studio","Each console's shelf style (authentic scans, sharpest HD, one region or special editions), then any game's own mix.","Pick a console to choose how its box art looks, then fine-tune any game.",[
    H("Consoles",{em:()=>{const L=Object.values(ST.sJobs).filter(j=>j.state==="run");return L.length?`${L.length} re-fetch${L.length===1?"":"es"} running`:"Box art per console and per game"}}),
    {t:"dyn",fn:BSS.art.studioRows},
    H(""),
    A("Refresh art database",()=>ST.lbRef?"Cancel":"Refresh","Downloads the LaunchBox game database again (about 110 MB) and rebuilds Blackstone's index of it, so newer picture types (reconstructed fronts and backs, new scans) show up in Art Studio. Your box art isn't touched; the old index keeps working until the new one is ready.",BSS.art.refreshIndex,{when:()=>!!api.artRefreshIndex,warnBtn:()=>!!ST.lbRef,keys:"launchbox index database rebuild update metadata refresh reconstructed",sub:()=>({text:BSS.art.refText(),cls:ST.lbRef?"warn":""})}),
  ],{when:()=>!!api.artStudio,keys:"art studio box art covers style look region hd special edition missing no cover",btn:()=>{const n=BSS.art.artNoCover();return n?`${n} without a cover`:""},warnBtn:()=>BSS.art.artNoCover()>0,
    sub:()=>{const L=Object.values(ST.sJobs).filter(j=>j.state==="run"&&!j.man);return L.length?{text:`${L.length} re-fetch${L.length===1?"":"es"} running`,cls:"warn"}:{text:"Choose how each console's box art looks, and fix any game"}}}),
  T("Fetch box art for new games","ui.autoCovers",false,api.artStudio?"Covers, backs, spines and discs for new games, in the background, the way each console's shelf style asks. Searching sends game titles to LaunchBox, libretro, GameTDB and GamesDatabase.org; no accounts needed.":"Covers, backs, spines and discs for new games, in the background. Searching sends game titles to LaunchBox, libretro, GameTDB and GamesDatabase.org; no accounts needed.",{keys:"covers scrape download"}),
  ...(window.bsPlatform&&bsPlatform.os==="android"?[]:[T("Make missing backs and spines","ui.makeBacks",true,"A game with a cover but no scanned back or spine anywhere (most Switch 2 games, for now) gets them made: the back from its artwork, screenshots, description and rating, the spine in its console's style with the game's logo. A real scan replaces either as soon as one is found.",{keys:"back spine cover generate make missing switch 2"})]),

  M(window.bsPlatform&&bsPlatform.os==="android"?"Download box art now":"Download missing art now","art-get","Pick the consoles and what to get (covers, backs, spines, discs), then download with progress and Cancel.","Pick the consoles and what to get. Pictures you already have are kept, and each console follows its Art Studio style.",[{t:"dyn",fn:BSS.consoles.artGetRows}],{when:()=>!!api.artCoverage&&!!api.downloadCovers,keys:"download box art now covers scrape",sub:()=>BSS.consoles.AG.busy?{text:"Downloading…",cls:"warn"}:null}),
  H("Manuals"),
  T("Fetch manuals for new games","ui.autoManuals",false,"Finds the game's manual (archive.org and GamesDatabase.org) and turns it into pages you can read in Inspect.",{keys:"booklet"}),
  T("Only sure English manuals","ui.manualSure",true,"Skips manuals Blackstone isn't sure about when you download them below. Off takes the best match for every game.",{keys:"language unsure"}),
  M(window.bsPlatform&&bsPlatform.os==="android"?"Download manuals now":"Get manuals","man-get","Pick the consoles, then download their manuals with progress and Cancel.","Pick the consoles to look for manuals on. Manuals you already have are kept.",[{t:"dyn",fn:BSS.pages.manGetRows}],{when:()=>!!api.manualCoverage&&!!api.findManuals,keys:"download manuals now booklet",sub:()=>BSS.consoles.MG.busy?{text:"Downloading…",cls:"warn"}:null}),
  M("Manuals by console","art-manuals","Every manual found for each game, per console: another language, region or sharper scan, or a PDF of your own.","Pick a console, then any game to see every manual found for it.",[
    {t:"dyn",fn:BSS.manual.manualRows},
  ],{when:()=>!!api.manualStudio,keys:"manual studio manuals booklet choose language region"}),
  H("Library"),
  F("Art library folder","ui.artLibrary","folder","One folder for all box art and manuals, so a fresh setup finds them instead of downloading again. Art already beside your games is copied there in the background (nothing is moved or deleted).",{ph:"Beside each console's games (a covers folder)",d:"",rescan:true,want:"dir",pickTitle:"Choose a folder for your box art and manuals",keys:"covers folder path"}),
  M("Hidden games","art-hidden","Games you hid from their Details panel. Bring any of them back here.","Hidden from every shelf, the museum, shuffle and the idle show.",[],{when:()=>!!(window.Shelf&&Shelf.hiddenList),extra:BSS.accounts.hiddenRows,sub:()=>ST.hidden&&ST.hidden.length?{text:`${ST.hidden.length} hidden`}:null}),
]},

{g:"Library",id:"previews",name:"Video previews",ic:"pv",dot:()=>BSS.previews.clipNeed()?"warn":null,lead:"Rest on a game and its preview plays. Videos you already have come first, then Steam's trailers for Steam games, then console trailers from YouTube.",rows:[
  C("Play previews","ui.previews",()=>window.bsPlatform&&bsPlatform.os==="android"?[["off","Off"],["details","In Details"]]:[["off","Off"],["details","In Details"],["shelf","Details and shelf"]],"off",
    "In Details: under the game's art, or in its Media tab. Details and shelf: softly behind the cases too while you rest on a game.",{keys:"video preview trailer snap movie playnite"}),

  T("Console trailers","ui.previewClips",true,"Saves the first 20 seconds of a console game's YouTube trailer as a small clip, so it plays behind the shelf and in Details just like a Steam trailer. Made the first time you rest on a game, never in bulk, and kept in Blackstone's data folder (the Steam and console clips share 400 MB; the oldest go first). With a ScreenScraper account, a real gameplay clip comes first; with an IGDB key, the game's official trailer next. Videos that look like another game's (a demo disc, a top 10) are skipped, and Change trailer in a game's Details picks one yourself.",{when:()=>gp("ui.previews")!=="off"&&BSS.previews.clipOk(),keys:"console trailers youtube clips download playnite video preview shelf"}),
  {t:"dyn",fn:BSS.previews.clipRows},
  T("Play previews with sound","ui.previewSound",false,"Off: previews play silently (Steam's trailer clips are always silent).",{when:()=>gp("ui.previews")!=="off",keys:"video preview sound audio mute"}),
  C("Start a preview after","ui.previewDelay",[[0.5,"Half a second"],[1,"1 second"],[1.5,"1.5 seconds"],[2,"2 seconds"],[3,"3 seconds"],[5,"5 seconds"],[8,"8 seconds"],[10,"10 seconds"],[15,"15 seconds"]],5,"How long you rest on a game before its preview starts (on the shelf, half a second more, so browsing quickly stays calm).",{when:()=>gp("ui.previews")!=="off",keys:"video preview delay wait"}),

  T("YouTube's player in Details","ui.previewYoutube",true,"A game's YouTube trailer plays in YouTube's own player in Details → Media (streamed: it needs the internet, and YouTube can now and then show an ad). Also covers the wait while a console trailer clip is made.",{when:()=>!!api.previewYt&&gp("ui.previews")!=="off"&&!!(window.bsPlatform&&bsPlatform.os==="android"),keys:"video preview youtube trailer online"}),
  {t:"dyn",fn:()=>gp("ui.previews")!=="off"&&api.previewCount?BSS.previews.pvRows():[]}
]},

{g:"Library",id:"reading",name:"Magazines & guides",ic:"reading",lead:"The museum's reading corner: where your magazines and strategy guides live, and finding more on the Internet Archive.",rows:[
  H("Find more"),
  A("Find on the Internet Archive","Browse","Search and download classic magazines and strategy guides. Only scans anyone may download are shown.",()=>BSS.shelf.legacy("reading"),{keys:"nintendo power game informer magazines guides archive.org download"}),
  H("Folders"),
  F("Magazines & guides folder","ui.readingLibrary","folder","Magazines\\ and Guides\\ are kept in this folder. Changing it doesn't move anything already downloaded: copy the two folders across yourself.",{ph:"Beside Blackstone",d:"",want:"dir",pickTitle:"Choose a folder for your magazines and guides",keys:"reading corner folder path location",sub:()=>({text:BSS.updates.readFolder("Magazines").replace(/[\\/]Magazines$/,"")})}),
  A("Magazines folder","Open","PDF, CBZ / CBR, or a folder of page images per issue. Sub-folders become series (Magazines\\Nintendo Power\\Issue 12.pdf).",()=>api.openLibraryFolder&&api.openLibraryFolder("magazine"),{keys:"reading corner",sub:()=>({text:BSS.updates.readFolder("Magazines")})}),
  A("Guides folder","Open","Strategy guides for the reading corner, in the same formats.",()=>api.openLibraryFolder&&api.openLibraryFolder("guide"),{keys:"reading corner strategy",sub:()=>({text:BSS.updates.readFolder("Guides")})}),
  {t:"dyn",fn:BSS.updates.readingOldRows},
]},
{g:"Library",id:"acct",name:"Accounts & services",ic:"acct",dot:acctDot,lead:"Sign-ins and keys that add extra art and features. Keys are stored encrypted on this PC.",rows:[
  H("RetroAchievements"),
  BSS.devices.svcRow("ra","Achievements on each game's details, and a summary after you play. Opens your account, its key, and the sign-in inside each emulator.","retroachievements achievements trophies account"),
  H("Art sources"),
  BSS.devices.svcRow("fanart","Official disc art and logos for the museum's movie shelves.","api key movies fanart"),
  BSS.devices.svcRow("steamgriddb","Community-made posters, offered in Art Studio next to the real box scans.","api key steamgriddb steam grid posters art studio"),
  BSS.devices.svcRow("screenscraper","Box fronts, backs, full wraps (for spines) and disc / cartridge art by region, offered in Art Studio.","screenscraper screen scraper account art studio box back spine disc"),
  {...BSS.devices.svcRow("igdb","More screenshots, missing game info and official trailers in each game's Details. Free with a Twitch developer account: the page walks you through it.","igdb twitch screenshots game info description genres developer trailers api key client id secret"),when:()=>!(window.bsPlatform&&bsPlatform.os==="android")},
  {...BSS.devices.svcRow("romm","Your RomM server's games on your shelves: Blackstone's full box art and manuals for them, and a game not on this device yet is downloaded when you press Play.","romm rom manager server self hosted library download nas"),when:()=>!!api.rommStatus,sub:BSS.accounts.rommSub},
]},
{g:"System",id:"phone",name:"Phone companion",ic:"phone",dot:()=>ST.phone&&ST.phone.on?"ok":ST.phone&&ST.phone.enabled&&ST.phone.error?"warn":null,lead:"Browse your games on your phone, start one on the TV, read its manual, and use the phone as a remote and keyboard. The phone has to be on the same Wi-Fi as this PC.",rows:[
  {t:"toggle",label:"Phone companion",info:"Runs a small web page on your home network for paired phones. Only phones that scanned the code (or typed the PIN) can use it; nothing is reachable from the internet. Windows may ask the first time whether to allow Blackstone on your network: choose Private networks.",get:()=>!!(ST.phone&&ST.phone.enabled),set:BSS.accounts.setPhone,nosave:true,keys:"phone mobile remote companion qr pair wifi app",when:()=>!!api.companionSet},
  H("",{pair:true,when:()=>!!(ST.phone&&ST.phone.enabled)}),
  A("New PIN","New PIN","Makes a new PIN and code. Phones already paired stay paired.",BSS.accounts.newPhonePin,{when:()=>!!(ST.phone&&ST.phone.on),keys:"phone pin code"}),
  {t:"choice",label:"Port",opts:[8730,8731,8732,8733,8734,8080,8888,9000,9730].map(p=>[p,String(p)]),d:8730,get:()=>ST.phone&&ST.phone.wantPort||8730,set:BSS.accounts.setPhonePort,nosave:true,info:"The network port the phone page uses. Change it only if another program already uses this one (Blackstone moves to the next free one by itself and says so above).",when:()=>!!(api.companionSet&&ST.phone&&ST.phone.enabled),keys:"phone port network"},
  H("Paired phones",{em:()=>{const n=ST.phone&&ST.phone.phones?ST.phone.phones.length:0;return n?`${n} phone${n===1?"":"s"}`:""},when:()=>!!api.companionSet}),
  {t:"dyn",fn:BSS.accounts.phoneRows},
  A("Forget all phones",()=>asking("phones")?"Press again":"Forget all","Unpairs every phone. Each one has to scan the code again to use Blackstone.",()=>twice("phones",()=>BSS.accounts.forgetPhone("all"),"Press again to forget every paired phone"),{when:()=>!!(ST.phone&&ST.phone.phones&&ST.phone.phones.length),warnBtn:()=>asking("phones"),keys:"phone unpair forget"}),
]},
{g:"System",id:"sys",name:"System",ic:"sys",lead:"Startup, folders and housekeeping.",rows:[
  {t:"dyn",fn:BSS.previews.deckRows},

  {t:"toggle",label:window.bsPlatform&&bsPlatform.os==="linux"?"Start Blackstone at login":"Start Blackstone with Windows",info:window.bsPlatform&&bsPlatform.os==="linux"?"Opens the shelf when you sign in to your desktop (on a Steam Deck: Desktop Mode; in Game Mode start it from your Library).":"Boots straight into the shelf when you sign in. Pair it with Start in fullscreen for a console-style setup.",get:()=>!!(ST.autostart&&ST.autostart.enabled),set:BSS.engine.setAutostart,nosave:true,keys:"autostart boot login startup",when:()=>!!api.setAutostart},
  A("Use Blackstone as the Home screen",()=>ST.homeApp&&ST.homeApp.isDefault?"On · change":"Off · set up","Makes the Home button open Blackstone, like a console. Android asks you to pick the Home app on its own screen; pick Blackstone there (or your old launcher to undo it).",async()=>{try{await api.openHomeSettings()}catch(e){BSS.ui.toast(errMsg(e))}},{when:()=>!!api.openHomeSettings,keys:"home launcher default cocoon"}),
  A("Exit to the device's home screen",()=>ST.homeApp&&ST.homeApp.previousLabel?"Open "+ST.homeApp.previousLabel:"Exit","Opens the launcher you used before Blackstone. Blackstone stays ready in the background.",async()=>{try{await api.power("exitHome")}catch(e){BSS.ui.toast(errMsg(e))}},{when:()=>!!api.openHomeSettings,keys:"exit launcher home cocoon stock"}),
  A("Rescan games","Rescan","Looks for new games in every folder now.",async()=>{await BSS.engine.save();ST.needRescan=false;BSS.ui.toast("Rescanning…");try{await shelf("refresh",true);BSS.ui.toast("Library rescanned")}catch(e){BSS.ui.toast(errMsg(e))}},{keys:"refresh library scan"}),
  H("Backup & help"),
  A("Back up settings","Save",window.bsPlatform&&bsPlatform.os==="android"?"Saves your settings, favourites and play history to a file you can restore later or on a new device. Keys and passwords aren't included.":"Saves your settings, favourites, play history, Art Studio and manual picks, and your sound and theme choices to a file you can restore later or on a new PC.",BSS.engine.backup,{when:()=>!!api.backupSettings,keys:"backup export"}),

  {t:"toggle",label:"Include keys and passwords",info:"Puts your API keys and passwords in the next backup as plain text, so they work on another PC too. Anyone with that file can use them: keep it private. Off, they stay locked to your account on this PC and have to be entered again elsewhere.",get:()=>ST.bkKeys,set:v=>{ST.bkKeys=!!v;if(ST.bkKeys)BSS.ui.toast("Your next backup includes your keys and passwords as plain text. Keep that file private.")},nosave:true,keys:"backup keys passwords include export secret",when:()=>!!(api.backupSettings&&api.updateInfo)},
  A("Restore settings","Open","Loads a backup file. Keys and passwords in it are used; otherwise your current ones stay. Picks come back the next time Blackstone starts.",BSS.engine.restoreBackup,{when:()=>!!api.restoreSettings,keys:"backup import restore"}),
  A("Smoothness test","Run","Scrolls the shelf by itself for about 45 seconds, switching effects off one at a time, and writes how smooth each was to the log. Leave the controller alone while it runs; Esc stops it.",async()=>{await BSS.shelf.close();setTimeout(()=>{if(window.Shelf&&Shelf.smoothTest)Shelf.smoothTest()},900)},{when:()=>!!(window.Shelf&&Shelf.smoothTest),keys:"performance fps frame rate lag stutter smooth benchmark"}),
  A("Report a problem","Create","Bundles the log and settings (keys removed) into one file on your Desktop, ready to send.",BSS.updates.report,{when:()=>!!api.reportProblem,keys:"bug log help support"}),
  A("Report a bug online","Open","Opens the beta's bug form on GitHub in your browser. Attach the file Report a problem makes, and say what you were doing.",BSS.engine.reportOnline,{when:()=>!!api.updateCheck,keys:"bug issue github feedback beta tester"}),
  A("About",()=>"Blackstone "+(ST.info.version||""),"Blackstone "+(ST.info.version||"")+". A console-style front end for your emulators, Steam and media apps.",()=>{ST.infoOpen=!ST.infoOpen;BSS.ui.renderInfo()},{keys:"version",keepInfo:true,more:"Box art: LaunchBox Games Database, libretro thumbnails, GameTDB, GamesDatabase.org. Manuals, magazines and commercials: the Internet Archive. Achievements: RetroAchievements."}),
  M("What's new","whatsnew","Each version's changes: the newest one out, and the one you have.","What changed in each version of Blackstone. Choose a version to see its changes.",[{t:"dyn",fn:BSS.previews.wnRows}],{keys:"what's new whats new release notes patch notes changelog changes version update",sub:()=>{const e=BSS.previews.wnFor(ST.info.version);return {text:ST.upd&&ST.upd.newer?`${ST.upd.latest} is out`:e?e.title:"Release notes"}}}),
  A("Beta updates",BSS.engine.updBtn,api.updateStart?"Looks on the beta page for a newer Blackstone. Update now downloads it, keeps a safety copy of your settings and restarts into it; your settings, games and data folder stay as they are. Press again while it downloads to cancel.":"Looks on the beta page for a newer Blackstone. When there is one, this opens its download page: unzip it over this folder and your settings are kept.",BSS.engine.checkUpdates,{when:()=>!!api.updateCheck,keys:"update new version beta download upgrade install restart"}),
  T("Check for new betas","ui.updateCheck",true,"Once each time Blackstone starts, it asks the beta page on GitHub whether a newer beta is out, and says so on the shelf. Nothing downloads by itself.",{when:()=>!!api.updateCheck,keys:"update check online automatic"}),

  A("Undo the update's settings changes",()=>asking("keepundo")?"Press again":"Restore","Puts back your settings, favourites, play history and picks from the safety copy made just before Blackstone updated to this version. Blackstone restarts to do it.",()=>twice("keepundo",BSS.engine.keepUndo,"Press again: Blackstone restarts with your settings from before the update"),{when:()=>BSS.engine.keepCan(),warnBtn:()=>asking("keepundo"),keys:"undo update restore safety copy settings rollback before"}),
  H("More"),
  M("Advanced","sys-more","Run setup again, the app folder, clearing the play history and restoring emulator settings.","Setup, folders and resets you rarely need.",[
    A("Run setup again","Start","Walks through the first-time setup.",()=>BSS.shelf.legacy("welcome",{wizard:true}),{keys:"wizard first"}),
    A("App folder","Open","Settings, covers and the log that records launches, downloads and errors.",()=>api.openAppFolder&&api.openAppFolder(),{keys:"logs data"}),
    A("Clear play history",()=>asking("hist")?"Press again":"Clear","Forgets last played and play time for every game (Recently played and Most played start over).",()=>twice("hist",BSS.updates.clearHistory,"Press again to clear the play history"),{when:()=>!!api.clearHistory,warnBtn:()=>asking("hist"),keys:"privacy history reset recently played"}),
    A("Restore emulator settings","Restore","Puts back Eden's, PCSX2's and RPCS3's own settings from before Blackstone first changed them.",async()=>{try{const r=await api.restoreEmuSettings();BSS.ui.toast(r&&r.length?`Restored ${r.length} emulator settings file${r.length>1?"s":""}`:"Nothing to restore")}catch(e){BSS.ui.toast(errMsg(e))}},{when:()=>!!api.restoreEmuSettings,keys:"backup eden pcsx2 rpcs3"}),
  ]),
  A("Quit Blackstone","Quit","Closes Blackstone completely. Sleep, Restart and Shut down are in the Home menu.",async()=>{await BSS.engine.save();api.quit&&api.quit()},{keys:"exit close"}),
]},
];
if(!api.previewFind)ST.SECTIONS=ST.SECTIONS.filter(s=>s.id!=="previews");
if(window.bsPlatform&&bsPlatform.filterSections)ST.SECTIONS=bsPlatform.filterSections(ST.SECTIONS,{bind:bindb,M,H,T,A});
if(!(window.bsPlatform&&bsPlatform.os==="android"))ST.SECTIONS=BSS.devices.regroup(ST.SECTIONS);
}
BSS.core={A,ART_SVC,C,F,H,HELP,IC,M,MUS_DEF,MUS_OPTS,OFFICIAL,S,SND,SVC_N,T,THEMES,VOICE_OPTS,X,XTHEMES,acctDot,api,applyUi,asking,bindb,bindv,build,clone,comboOpts,conState,conStatus,consoleList,consolesReady,emuShownName,eq,errMsg,esc,folderName,gameCount,gp,held,idxOf,isChanged,melody,musDef,musOpts,openLink,optsOf,padKind,padStyle,pathSub,progName,rmOn,rmSys,rmSysOff,shelf,shown,smMode,smOn,sndAdd,sndConsoleRows,sndCur,sndCustomRows,sndIdOf,sndLoad,sndOpts,sp,svcSet,svcState,svg,swapAB,syncCustomThemes,sysCfg,tileList,twice,voiceOf};
})();
