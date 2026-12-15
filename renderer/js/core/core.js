(function(){
"use strict";
const BS=window.BS=window.BS||{};
const S=BS.S={};
const api=window.blackstone;
const {hash,hsl}=window.Covers;
const $=id=>document.getElementById(id);
const safe=fn=>{try{return fn()}catch(e){return null}};
const app=$("app"),track=$("track");
const STYLE={
  gc:{id:"gc",rc:0.03,re:0.2,hue:258,ratio:.712,depth:.105,edge:.022,caseColor:"#16161b",caseSide:"#0b0b0e",spineInk:"#e8e8f0",band:{bg:"#26262e",fg:"#c3c3cf",label:"GAMECUBE"},spineBand:{bg:"#2c2c35",fg:"#c3c3cf",label:"GCN"},tint:["#3a2a86","#120d2c"],glow:"#9d8cff"},
  wii:{id:"wii",rc:0.04,re:0.22,hue:205,ratio:0.711,depth:0.104,edge:.03,caseColor:"#f2f3f5",caseSide:"#d9dbe0",spineInk:"#4a4f58",band:{bg:"#ffffff",fg:"#8e949e",label:"Wii"},spineBand:{bg:"#ffffff",fg:"#8e949e",label:"Wii"},tint:["#2f7bff","#0b2a7a"],glow:"#9fd0ff"},
  wiiu:{id:"wiiu",rc:0.04,re:0.22,hue:194,ratio:0.711,depth:0.104,edge:.03,caseColor:"#1d8fd1",caseSide:"#146ea6",spineInk:"#ffffff",band:{bg:"#1d8fd1",fg:"#ffffff",label:"Wii U"},spineBand:{bg:"#ffffff",fg:"#1d8fd1",label:"Wii U"},tint:["#0f6fb0","#04203a"],glow:"#6fd0ff"},
  sw:{id:"sw",rc:0.06,re:0.28,hue:355,ratio:0.612,depth:0.096,edge:.035,caseColor:"#d8101f",caseSide:"#a30a16",spineInk:"#ffffff",band:{bg:"#d8101f",fg:"#ffffff",label:"SWITCH"},spineBand:{bg:"#d8101f",fg:"#ffffff",label:"SW"},tint:["#7a2bd6","#2a0b4e"],glow:"#ff6470"},
  sw2:{id:"sw2",rc:0.06,re:0.28,hue:352,ratio:0.612,depth:0.096,edge:.035,caseColor:"#e60012",caseSide:"#ad000d",spineInk:"#ffffff",band:{bg:"#e60012",fg:"#ffffff",label:"SWITCH 2"},spineBand:{bg:"#e60012",fg:"#ffffff",label:"SW2"},tint:["#16608f","#071a2e"],glow:"#ff5a66"},
  ps4:{id:"ps4",rc:0.065,re:0.26,hue:216,ratio:0.787,depth:0.089,edge:.03,caseColor:"#1d4ed8",caseSide:"#153a9e",spineInk:"#ffffff",band:{bg:"#1d4ed8",fg:"#ffffff",label:"PS4"},spineBand:{bg:"#1d4ed8",fg:"#ffffff",label:"PS4"},tint:["#1e3a8a","#0b1533"],glow:"#6aa6ff"},
  ps5:{id:"ps5",rc:0.065,re:0.26,hue:220,ratio:0.787,depth:0.089,edge:.03,caseColor:"#2b62d9",caseSide:"#1f4cb3",spineInk:"#111318",band:{bg:"#ffffff",fg:"#111318",label:"PS5"},spineBand:{bg:"#ffffff",fg:"#111318",label:"PS5"},tint:["#24345e","#0a0f1f"],glow:"#9ec2ff"},
  ps3:{id:"ps3",rc:0.065,re:0.26,hue:221,ratio:0.787,depth:0.1,edge:.03,caseColor:"#203553",caseSide:"#16263f",spineInk:"#ffffff",band:{bg:"#0c0d10",fg:"#ffffff",label:"PS3"},spineBand:{bg:"#0c0d10",fg:"#ffffff",label:"PS3"},tint:["#24406e","#090f1e"],glow:"#7ab4ff"},
  ps2:{id:"ps2",rc:0.035,re:0.2,hue:226,ratio:0.711,depth:0.104,edge:.03,caseColor:"#0f1d55",caseSide:"#0a1440",spineInk:"#ffffff",band:{bg:"#0f1d55",fg:"#dfe6ff",label:"PS2"},spineBand:{bg:"#0f1d55",fg:"#dfe6ff",label:"PS2"},tint:["#1b2a7a","#070b24"],glow:"#8fa6ff"},
  x360:{id:"x360",rc:0.04,re:0.22,hue:115,ratio:0.711,depth:0.104,edge:.018,wrap:1 ,caseColor:"#1a7f1a",caseSide:"#0f5a12",spineInk:"#ffffff",band:{bg:"#107c10",fg:"#ffffff",label:"XBOX 360"},spineBand:{bg:"#107c10",fg:"#ffffff",label:"X360"},tint:["#145a16","#061a07"],glow:"#7ee87e"},
  psp:{id:"psp",rc:0.055,re:0.24,hue:235,ratio:0.589,depth:0.14,edge:.03,caseColor:"#101014",caseSide:"#07070a",spineInk:"#e8e8f0",band:{bg:"#0a0a0d",fg:"#ffffff",label:"PSP"},spineBand:{bg:"#0a0a0d",fg:"#ffffff",label:"PSP"},tint:["#4a4f63","#0b0c12"],glow:"#cfd6ff"},
  n3ds:{id:"n3ds",rc:0.05,re:0.24,hue:352,ratio:1.107,depth:0.089,h:.64,edge:.03,caseColor:"#f4f4f6",caseSide:"#dcdde2",spineInk:"#3a3d45",band:{bg:"#ffffff",fg:"#d40f2a",label:"NINTENDO 3DS"},spineBand:{bg:"#ffffff",fg:"#d40f2a",label:"3DS"},tint:["#c0182e","#3a0710"],glow:"#ff7a8a"},
  pc:{id:"pc",rc:0.02,re:0.16,hue:207,ratio:.667,depth:.07,edge:.015,caseColor:"#1b1f27",caseSide:"#11141a",spineInk:"#dfe8f3",band:null,spineBand:{bg:"#11141a",fg:"#8fb4d9",label:"PC"},tint:["#1d4a6e","#0a121c"],glow:"#8fc3ff"},

  custom:{id:"custom",rc:0.02,re:0.16,hue:28,ratio:.667,depth:.07,edge:.015,caseColor:"#211b17",caseSide:"#15110e",spineInk:"#f3e6da",band:null,spineBand:{bg:"#15110e",fg:"#e0a878",label:"PC"},tint:["#6e3f1d","#1c120a"],glow:"#ffbf8a"},
  home:{id:"home",rc:0.04,re:0.22,hue:268,ratio:.71,depth:.09,edge:.025,caseColor:"#1b1d27",caseSide:"#101218",spineInk:"#e8e8f0",band:{bg:"#1b1d27",fg:"#c9cfe0",label:"HOME"},spineBand:{bg:"#2a2d3a",fg:"#c9cfe0",label:"HOME"},tint:["#3b2f6e","#0a0b16"],glow:"#c9b8ff"},
  media:{id:"media",rc:0.03,re:0.18,hue:285,ratio:.71,depth:.06,edge:.02,caseColor:"#1a1c24",caseSide:"#0e0f14",spineInk:"#e8e8f0",band:{bg:"#1a1c24",fg:"#9aa3b8",label:"APP"},spineBand:{bg:"#2a2d38",fg:"#c8cede",label:"APP"},tint:["#2a3550","#0a0d16"],glow:"#b9a6ff"}
};
const WORDMARKS={home:["Home","Continue & favorites"],gc:["GameCube","Home console"],wii:["Wii","Motion console"],wiiu:["Wii U","Home console"],sw:["Switch","Hybrid console"],sw2:["Switch 2","Hybrid console"],psp:["PSP","Handheld"],ps3:["PS3","Home console"],ps4:["PS4","Home console"],ps5:["PS5","Home console"],x360:["Xbox 360","Home console"],n3ds:["3DS","Handheld"],ps2:["PS2","Home console"],pc:["PC","Steam, Epic & more"],custom:["PC PORTS & RECOMPS","Ports, recomps & your own games"],media:["Media","Streaming"]};
if(window.BS_SYSTEMS_EXTRA){Object.assign(STYLE,BS_SYSTEMS_EXTRA.style||{});Object.assign(WORDMARKS,BS_SYSTEMS_EXTRA.wordmarks||{})}
const packOf=s=>s.pack||(s.rc<=.012?(s.depth<.1?"jewel":"box"):"keep");
const APP_HUE={stremio:265,nuvio:200};
const ANDROID=!!(window.bsPlatform&&bsPlatform.os==="android");
S.fxOn=true;;
S.glowEls=null;
S.lastGlow="";
S.letterAnim=null;;
S.reduceMotion=false;
S.rmPref=false;;
const PADMAP={swap:false};
window.BS_PAD={confirm:0,back:1};
const SCROLL={relaxed:{f:1.4,kbd:95},normal:{f:1,kbd:0},fast:{f:.7,kbd:0}};
S.scrollCfg=SCROLL.normal;
S.kbdMoveAt=0;;
const reducedMQ=matchMedia("(prefers-reduced-motion: reduce)"),reduced=()=>S.reduceMotion;
S.shelves=[];
S.sysIdx=0;
S.sel=0;
S.flipped=false;
S.spin=0;
S.mode="browse";
S.inputMode="kbd";
S.soundOn=true;
S.touchBack=false;;
S.slots=[];
S.bw=240;
S.bh=340;
S.bd=24;
S.OS=1;
S.themes={};
S.cfgInfo=null;;
const cur=()=>S.shelves[S.sysIdx];
const st=()=>STYLE[(cur()||{}).id]||STYLE.media;
const shelfFor=g=>(g&&g._shelf!=null&&S.allShelves[g._shelf])||cur();
const stOf=g=>STYLE[shelfFor(g).id]||STYLE.media;
S.allShelves=[];;
const ON_ANDROID=!!(window.bsPlatform&&bsPlatform.os==="android");
const TAB_SHORT={psx:"PS1",gba:"GBA",gbc:"GBC",gb:"GB",mastersystem:"SMS",gamegear:"Game Gear",pcengine:"TG-16",megadrive:"Genesis",neogeo:"Neo Geo"};
S.tabGeo=null;
S.tabOff=0;
S.tabDragged=false;;
const hasGames=sh=>sh.kind!=="console"||(sh.games||sh.items||[]).length>0;
const rawItem=()=>cur()&&cur().items[S.sel];
const emptyShelf=()=>{const s=cur();return s&&(s.kind==="console"||s.kind==="steam")&&!(s.games||[]).length&&!s._hiddenN?s:null};
const curGame=()=>{const g=rawItem();return g&&g.kind==="random"&&g.pick&&g.revealed?g.pick.game:g};
const pickShelf=()=>{const g=rawItem();return g&&g.kind==="random"&&g.pick&&g.revealed?(g.pick.sh||S.shelves[g.pick.shelf]):shelfFor(g)};
const saved=safe(()=>JSON.parse(localStorage.getItem("blackstone-ui")||"{}"))||{};
const save=()=>safe(()=>localStorage.setItem("blackstone-ui",JSON.stringify({sys:cur()&&cur().id,sel: S.sel})));
function fmtSize(b){if(!b)return"";const u=["B","KB","MB","GB","TB"];let i=0;while(b>=1024&&i<4){b/=1024;i++}return (i>=3?b.toFixed(1):Math.round(b))+" "+u[i]}
function fmtDate(sec){if(!sec)return"Never";const d=new Date(sec*1000),days=Math.floor((Date.now()-d)/864e5);if(days<1)return"Today";if(days<2)return"Yesterday";if(days<7)return days+" days ago";return d.toLocaleDateString(undefined,{year:"numeric",month:"short",day:"numeric"})}
const fmtDay=sec=>fmtDate(sec).replace(/^(Today|Yesterday|Never)$/,w=>w.toLowerCase());
function quote(p){return /\s/.test(p)?`"${p}"`:p}
function argsPreview(tpl,rom){return (tpl||"").replace(/\{rom\}/g,rom||"")}
const play_=(n,...a)=>{if(S.soundOn&&!S.attract&&window.Sound)Sound.play(n,...a)};
const isGame=g=>g.kind==="rom"||g.kind==="steam";
BS.core={$,ANDROID,APP_HUE,ON_ANDROID,PADMAP,SCROLL,STYLE,TAB_SHORT,WORDMARKS,api,app,argsPreview,cur,curGame,emptyShelf,fmtDate,fmtDay,fmtSize,hasGames,hash,hsl,isGame,packOf,pickShelf,play_,quote,rawItem,reduced,reducedMQ,safe,save,saved,shelfFor,st,stOf,track};
})();
