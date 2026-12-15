(function(){
"use strict";
const BS=window.BS,S=BS.S;
const {$,ANDROID,api,app,cur,curGame,hsl,st,stOf}=BS.core;
const THEMES={
  spectrum:{name:"Spectrum",halo:sh=>sh,
    tint:(sh,g)=>`radial-gradient(ellipse 75% 65% at 28% 22%,${hsl(sh,72,46,.62)},transparent 70%),radial-gradient(ellipse 60% 60% at 82% 72%,${hsl(sh+10,70,34,.5)},transparent 70%),radial-gradient(ellipse 40% 40% at 55% 55%,${hsl(g.hue,60,42,.14)},transparent 70%),linear-gradient(160deg,${hsl(sh,55,22)},${hsl(sh+4,50,7)})`},

  classic:{name:"Spectrum Classic",halo:sh=>sh,tint:(sh,g)=>THEMES.spectrum.tint(sh,g)},
  midnight:{name:"Midnight",halo:sh=>sh,
    tint:sh=>`radial-gradient(ellipse 55% 34% at 50% 74%,${hsl(sh,80,42,.28)},transparent 72%),radial-gradient(ellipse 90% 40% at 50% 0%,${hsl(sh,40,30,.12)},transparent 70%),#000`},
  aurora:{name:"Aurora",halo:sh=>sh,
    tint:(sh,g,p)=>{const h=sh;return `radial-gradient(ellipse 70% 45% at 25% 18%,${hsl(h,80,45,.45)},transparent 70%),radial-gradient(ellipse 60% 40% at 78% 26%,${hsl(h+70,75,48,.38)},transparent 70%),radial-gradient(ellipse 80% 50% at 50% 100%,${hsl(h+20,70,25,.35)},transparent 70%),linear-gradient(180deg,#04101c,#020610 70%,#01030a)`}},

  keys:{name:"Keys",halo:sh=>songHue(sh),
    tint:sh=>`radial-gradient(ellipse 70% 40% at 50% 62%,${hsl(songHue(sh),70,30,.28)},transparent 72%),radial-gradient(ellipse 80% 50% at 50% 0%,${hsl(songHue(sh)+40,50,18,.35)},transparent 70%),linear-gradient(180deg,#05040f,#0a0a22 55%,#030309)`},

  arcade:{name:"Arcade",halo:sh=>sh+300,
    tint:sh=>`radial-gradient(ellipse 80% 30% at 50% 60%,${hsl(sh+300,90,45,.32)},transparent 70%),linear-gradient(180deg,#04020c 0%,#0d0524 45%,#1c0838 58%,#07021a 62%,#030108 100%)`},



  artwork:{name:"Artwork",halo:sh=>sh,tint:(sh,g,p)=>THEMES.spectrum.tint(sh,g,p)},
  blur:{name:"Blur",halo:sh=>sh,
    tint:sh=>`radial-gradient(ellipse 55% 30% at 50% 60%,${hsl(sh,60,50,.16)},transparent 72%),linear-gradient(180deg,rgba(0,0,0,.42),rgba(0,0,0,.12) 34%,rgba(0,0,0,.18) 58%,rgba(0,0,0,.62))`}
};
const THEME_ALIAS={sunset:"spectrum",gallery:"midnight",synthwave:"arcade"};
Object.assign(THEME_ALIAS,window.BS_THEME_RETIRED||{});
const XTHEMES=Array.isArray(window.BS_EXTRA_THEMES)?BS_EXTRA_THEMES.filter(t=>t&&t.id&&!THEMES[t.id]&&typeof t.tint==="function"):[];
for(const t of XTHEMES)THEMES[t.id]={name:t.name,halo:typeof t.halo==="function"?t.halo:sh=>sh,tint:t.tint,cssFx:!!t.css};
const fxKeepDef=()=>!ANDROID&&!!(window.bsPlatform&&bsPlatform.os==="windows");
const fxKeepOn=()=>{const v=S.cfgInfo&&S.cfgInfo.config.ui.themeKeepMoving;return typeof v==="boolean"?v:fxKeepDef()};
const fxKeep=()=>!!S.cfgInfo&&fxKeepOn()&&!document.body.classList.contains("reduce-motion");
window.BS_FX_KEEP=fxKeep;
function fxHold(){if(!S.fxOn&&!fxHold.on)return; if(fxKeep()&&!fxHold.on)return;const t=THEMES[themeId()];if(!t||!t.cssFx)return;const f=document.getElementById("themeFx");if(!f)return;
  if(!fxHold.on){fxHold.on=true;f.classList.add("hold");if(t.custom){$("bgA").classList.add("hold");$("bgB").classList.add("hold");customVideoRun()}}
  clearTimeout(fxHold.t);fxHold.t=setTimeout(()=>{fxHold.on=false;f.classList.remove("hold");$("bgA").classList.remove("hold");$("bgB").classList.remove("hold");customVideoRun()},1500)}
const songHue=sh=>{try{const s=window.Sound&&Sound.theme==="melody"&&Sound.song();return s?s.hue:sh}catch{return sh}};
const themeOf=()=>THEMES[themeId()]||THEMES.spectrum;
S.themeOverride=null;;
const themeId=()=>{const t=S.themeOverride||(S.cfgInfo&&S.cfgInfo.config.ui.theme)||"spectrum";if(!THEMES[t])return THEME_ALIAS[t]||"spectrum";
  const c=!S.themeOverride&&THEMES[t].custom;if(c&&c.when==="evening"&&!eveningNow()){const d=S.cfgInfo&&S.cfgInfo.config.ui.themeDay;return d&&THEMES[d]&&!(THEMES[d].custom&&THEMES[d].custom.when==="evening")?d:"spectrum"}return t};
function eveningNow(){const n=performance.now();if(!(n-(eveningNow.at||0)<60e3)||eveningNow.v==null){eveningNow.at=n;const h=new Date().getHours();eveningNow.v=h>=19||h<6}return eveningNow.v}
function themeCls(){const id=themeId(),c=(THEMES[id]||{}).custom||null;Object.keys(THEMES).forEach(k=>document.body.classList.toggle("theme-"+k,k===id));
  document.body.classList.toggle("theme-custom",!!c);document.body.classList.toggle("custom-blur",!!(c&&(c.soften>0||c.blur)));if(c)document.body.style.setProperty("--custom-glow",String(c.glow!=null?c.glow:.35));else document.body.style.removeProperty("--custom-glow");
  customCls(c)}
function customCls(c){const B=document.body.classList,o=c||{};
  if(c&&o.soften>0)document.body.style.setProperty("--custom-soften",o.soften+"px");else document.body.style.removeProperty("--custom-soften");
  B.toggle("custom-motion-drift",o.motion==="drift");B.toggle("custom-motion-zoom",o.motion==="zoom");
  ["dust","stars","snow","sparks"].forEach(k=>B.toggle("custom-px-"+k,o.particles===k));B.toggle("custom-scan",!!o.scanlines);B.toggle("custom-fx",!!(c&&((o.particles&&o.particles!=="none")||o.scanlines)));
  B.toggle("custom-floor-mirror",o.floor==="mirror");B.toggle("custom-floor-none",o.floor==="none");customVideo(c)}
function customShade(t){const sh=Math.max(0,Math.min(.9,+t.shade||0)),vg=+t.vignette>0?`radial-gradient(ellipse at 50% 50%,transparent ${Math.round(70-t.vignette*40)}%,rgba(0,0,0,${(t.vignette*.85).toFixed(2)})),`:"";
  return `${vg}linear-gradient(180deg,rgba(0,0,0,${Math.min(.95,sh+.15).toFixed(2)}),rgba(0,0,0,${(sh*.5).toFixed(2)}) 35%,rgba(0,0,0,${(sh*.6).toFixed(2)}) 60%,rgba(0,0,0,${Math.min(.95,sh+.3).toFixed(2)}))`}
function customVideo(c){let v=$("bgVideo");
  if(!c||!c.video){if(v){const vd=v.querySelector("video");try{vd.pause();vd.removeAttribute("src");vd.load()}catch{}v.remove()}return}
  if(!v){v=document.createElement("div");v.id="bgVideo";v.className="bg-video";v.setAttribute("aria-hidden","true");v.innerHTML='<video muted loop playsinline preload="auto"></video><b></b>';$("bgB").after(v)}
  const vd=v.querySelector("video");vd.muted=true;if(vd.dataset.src!==c.video){vd.dataset.src=c.video;vd.src=c.video}
  vd.style.objectPosition=c.focus==="top"?"50% 0":c.focus==="bottom"?"50% 100%":"50% 50%";v.querySelector("b").style.background=customShade(c);customVideoRun()}
function customVideoRun(){const v=$("bgVideo"),vd=v&&v.querySelector("video");if(!vd)return;const B=document.body.classList;
  if(B.contains("fx")&&!B.contains("reduce-motion")&&!document.hidden&&!B.contains("idle-bg")&&!fxHold.on){const p=vd.play();if(p&&p.catch)p.catch(()=>{})}else vd.pause()}
addEventListener("focus",()=>setTimeout(customVideoRun,0));
addEventListener("blur",()=>setTimeout(customVideoRun,0));
document.addEventListener("visibilitychange",customVideoRun);
function applyTheme(){themeCls();fxTheme();updateBg();BS.artcache.landSel()}
S.CUSTOM=[];;
const hexHue=h=>{const m=/^#?([0-9a-f]{2})([0-9a-f]{2})([0-9a-f]{2})$/i.exec(String(h||""));if(!m)return 225;const [r,g,b]=[1,2,3].map(i=>parseInt(m[i],16)/255),mx=Math.max(r,g,b),mn=Math.min(r,g,b),d=mx-mn;if(!d)return 225;
  const hh=mx===r?((g-b)/d)%6:mx===g?(b-r)/d+2:(r-g)/d+4;return Math.round((hh*60+360)%360)};
const cssUrl=u=>`url("${String(u).replace(/["\\\n\r]/g,"")}")`;
function setCustomThemes(list){
  for(const t of S.CUSTOM){document.body.classList.remove("theme-"+t.id);delete THEMES[t.id]}
  if(typeof BS.qm.QM_THEMES!=="undefined")for(let i=BS.qm.QM_THEMES.length-1;i>=0;i--)if(/^custom-/.test(BS.qm.QM_THEMES[i][0]))BS.qm.QM_THEMES.splice(i,1);
  S.CUSTOM=(Array.isArray(list)?list:[]).filter(t=>t&&/^custom-[a-z0-9-]{1,48}$/.test(t.id)&&typeof t.bg==="string"&&!THEMES[t.id]).slice(0,60);
  for(const t of S.CUSTOM){const hue=hexHue(t.accent);

    THEMES[t.id]={name:String(t.name||"Custom").slice(0,40),custom:t,halo:()=>hue,cssFx:(t.motion&&t.motion!=="none")||(t.particles&&t.particles!=="none")||!!t.video,
      tint:()=>{const s=cur();if(Array.isArray(t.shelves)&&t.shelves.length&&!(s&&t.shelves.includes(s.id))){const g=curGame()||{hue:220};return THEMES.spectrum.tint(BS.shelfinfo.shelfHue(g),g)}
        const u=(s&&t.sys&&t.sys[s.id])||(t.night&&eveningNow()?t.night:t.bg),pos=t.focus==="top"?"center top":t.focus==="bottom"?"center bottom":"center";return `${customShade(t)},${cssUrl(u)} ${pos}/cover no-repeat,#0b0c14`}};
    if(typeof BS.qm.QM_THEMES!=="undefined")BS.qm.QM_THEMES.push([t.id,THEMES[t.id].name]);
    t._im=[t.bg,...(t.night?[t.night]:[]),...Object.values(t.sys||{})].map(u=>{const im=new Image();im.decoding="async";im.src=u;if(im.decode)im.decode().catch(()=>{});return im})}
  window.BS_CUSTOM_THEMES=S.CUSTOM.map(t=>({id:t.id,name:THEMES[t.id].name,bg:t.bg,accent:t.accent}));
  try{window.dispatchEvent(new CustomEvent("bs-custom-themes"))}catch{}
  fxTheme.t=null;applyTheme()}
async function loadCustomThemes(){if(!api.customThemes)return;try{setCustomThemes(await api.customThemes())}catch(e){console.warn("custom themes",e)}}
function fxTheme(){if(!window.ThemeFx)return;const g=curGame(),t=themeId(),h=g?Math.round(BS.shelfinfo.shelfHue(g)):220;if(t===fxTheme.t&&h===fxTheme.h)return;if(fxTheme.t&&t!==fxTheme.t&&!document.body.classList.contains("theme-"+t))themeCls(); fxTheme.t=t;fxTheme.h=h;ThemeFx.set(t,{hue:h})}
const bgMode=()=>themeId()==="artwork"?"art":"blur";
S.bgOverride=null;;
function bgOff(b){const was=b.classList.contains("on");b.classList.remove("on");if(!ANDROID||!was)return; b.classList.add("bg-out");clearTimeout(b.outT);
  const hide=()=>{if(b.classList.contains("on"))b.classList.remove("bg-out");else if(window.BS_BUSY&&BS_BUSY())b.outT=setTimeout(hide,300);else b.classList.remove("bg-out")};b.outT=setTimeout(hide,850)}
function updateBg(){
  clearTimeout(S.bgTimer);
  S.bgTimer=setTimeout(()=>{
    if(!cur())return;
    const s=st(),g=curGame();if(!g)return;const a=$(S.bgFlip?"bgA":"bgB"),b=$(S.bgFlip?"bgB":"bgA");S.bgFlip=!S.bgFlip;
    a.querySelector(".tint").style.background=themeOf().tint(BS.shelfinfo.shelfHue(g),g,BS.shelfinfo.shelfPos());fxTheme();



    const wide=bgMode()==="art"&&((g.info&&g.info.bg)||(g.art&&g.art.hero))||null;
    const poster=!wide&&bgMode()==="art"&&BS.art.frontUrl(g)||null;const artBg=wide||poster;
    app.classList.toggle("bg-art",!!artBg);a.classList.toggle("poster",!!poster);
    if(artBg){const im=a.querySelector("img");im.onerror=()=>{im.onerror=null;a.classList.remove("poster");BS.artcache.tinyBlur(artBg,d=>{im.src=d||""})};im.src=BS.art.thumb(artBg,innerHeight);

      const show=()=>{if(curGame()===g){a.classList.add("on");bgOff(b)}};(im.decode?im.decode():Promise.resolve()).then(show,show);return}
    a.classList.remove("poster");

    const src=(g.art&&g.art.hero)||(ANDROID&&!(g.art&&g.art.front)?Covers.frontAsync(stOf(g),g):BS.art.frontUrl(g));
    const blur=u=>BS.artcache.tinyBlur(u,d=>{if(curGame()!==g)return;const im=a.querySelector("img");im.src=d||"";a.classList.add("on");bgOff(b)});
    if(src&&src.then)src.then(blur,()=>blur(BS.art.frontUrl(g)));else blur(src);
  },ANDROID?620:120);
}
BS.theme={THEMES,THEME_ALIAS,XTHEMES,applyTheme,bgMode,bgOff,cssUrl,customCls,customShade,customVideo,customVideoRun,eveningNow,fxHold,fxKeep,fxKeepDef,fxKeepOn,fxTheme,hexHue,loadCustomThemes,setCustomThemes,songHue,themeCls,themeId,themeOf,updateBg};
})();
