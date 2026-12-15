(function(){
"use strict";
const BS=window.BS,S=BS.S;
const {$,ANDROID,api,app,cur,curGame,fmtDay,isGame,play_,rawItem,reduced,shelfFor}=BS.core;
const qm={open:false,r:1,sub:null,sr:0,sc:0,ac:0,rows:[],pv:null,outs:null};
const ARTC={el:null,on:false,paused:false,stopping:false,done:0,total:0,t:0};
const QM_THEMES=[["spectrum","Spectrum"],["classic","Classic"],["keys","Keys"],["arcade","Arcade"],["aurora","Aurora"],["midnight","Midnight"],["artwork","Artwork"],["blur","Blur"]];
QM_THEMES.push(...BS.theme.XTHEMES.map(t=>[t.id,t.name]));
const QM_SOUNDS=[["aero","Aero"],["melody","Melody"],["musicbox","Music box"],["disc","Disc-era"],["handheld","Handheld"],["living","Living room"],["off","Off"]];
function qsSoundsSync(packs){for(let i=QM_SOUNDS.length-1;i>=0;i--)if(/^(pack:|kenney-)/.test(QM_SOUNDS[i][0]))QM_SOUNDS.splice(i,1);
  const add=(packs||[]).filter(p=>p&&p.id).map(p=>[p.kenney?p.id:"pack:"+p.id,String(p.name||p.id)]);QM_SOUNDS.splice(QM_SOUNDS.length-1,0,...add)}
const qsSndNow=ui=>ui.sound===false?"off":ui.soundTheme||"aero";
const QM_MUSIC=[["drift","Drift"],["night","Night"],["glow","Glow"],["off","Off"]];
const QM_MVOL=[["0.2","Quiet"],["0.4","Soft"],["0.7","Full"]];
const qsMvolNow=()=>{const v=BS.audio.mmVol();return QM_MVOL.reduce((a,b)=>Math.abs(+b[0]-v)<Math.abs(+a[0]-v)?b:a)[0]};
const QM_BGS=[["blur","Soft blur"],["art","Game artwork"]];
const QM_BOOTS=[["chime","Chime"],["crystal","Crystal"],["pulse","Pulse"],["horizon","Horizon"],["keys","Keys"]];
const QM_INTROS=[["ripple","Ripple"],["fade","Fade"],["off","Off"]];
const QS_I={
  heart:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.6-7 10-7 10z"/></svg>',
  info:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><circle cx="12" cy="12" r="9"/><path d="M12 11v6M12 7.5h.01"/></svg>',
  image:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><rect x="3" y="4" width="18" height="16" rx="2"/><circle cx="9" cy="10" r="2"/><path d="M21 16l-5-5-9 9"/></svg>',
  hide:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M3 3l18 18M10.6 6.1A9.7 9.7 0 0 1 12 6c5 0 9 6 9 6a15 15 0 0 1-2.6 3.2M6.6 7.6C4.3 9.2 3 12 3 12s4 6 9 6a8.6 8.6 0 0 0 4.4-1.2"/></svg>',
  vol:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M4 9.5h3.5L12 5v14l-4.5-4.5H4z"/><path d="M15.5 9a4 4 0 0 1 0 6M18 6.5a7.5 7.5 0 0 1 0 11"/></svg>',
  mute:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M4 9.5h3.5L12 5v14l-4.5-4.5H4zM16 9.5l5 5M21 9.5l-5 5"/></svg>',
  brush:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M12 3a9 9 0 1 0 0 18c1.2 0 1.8-.9 1.4-2-.5-1.3.3-2.5 1.7-2.5H18a3 3 0 0 0 3-3C21 7 17 3 12 3z"/><circle cx="7.5" cy="11" r="1.2"/><circle cx="10" cy="7" r="1.2"/><circle cx="15" cy="7.5" r="1.2"/></svg>',
  sort:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M4 6h16M7 12h10M10 18h4"/></svg>',
  trophy:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M8 4h8v5a4 4 0 0 1-8 0zM8 6H4.5a3 3 0 0 0 3.5 4M16 6h3.5a3 3 0 0 1-3.5 4M12 13v4M8.5 20h7"/></svg>',
  museum:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M3 9l9-5 9 5M5 10v8M9.5 10v8M14.5 10v8M19 10v8M3 20h18"/></svg>',
  gear:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><circle cx="12" cy="12" r="3"/><path d="M12 2.5v3M12 18.5v3M2.5 12h3M18.5 12h3M5.3 5.3l2.1 2.1M16.6 16.6l2.1 2.1M5.3 18.7l2.1-2.1M16.6 7.4l2.1-2.1"/></svg>',
  power:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M12 3v8M6.3 6.3a8 8 0 1 0 11.4 0"/></svg>',
  cube:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"><path d="M12 3l8 4.5v9L12 21l-8-4.5v-9z"/><path d="M4 7.5l8 4.5 8-4.5M12 12v9"/></svg>'
};
function qsCzShelf(){const s=cur();return s&&BS.ach.THEME_IDS.find(x=>x[0]===s.id)||null}
function qsCzVal(){const e=qsCzShelf();if(!e)return "Logos, 3D consoles & boot videos";const t=S.themes[e[0]]||{};
  return `${e[1]} · ${t.model?"Own 3D":e[2]||e[0]==="pc"?"Built-in 3D":"No 3D"} · ${t.logo?"Own logo":"Wordmark"}`}
const qsEsc=s=>String(s==null?"":s).replace(/[&<>"]/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"})[c]);
const qsName=(L,v)=>(L.find(x=>x[0]===v)||L[0])[1];
S.qsEl=null;
S.qmSaveT=0;;
function qmSave(){clearTimeout(S.qmSaveT);S.qmSaveT=setTimeout(()=>{S.qmSaveT=0;if(S.cfgInfo)api.saveConfig(S.cfgInfo.config).catch(()=>{})},500)}
function qsUi(){return S.cfgInfo?S.cfgInfo.config.ui:{}}
function qsBuild(){if(S.qsEl)return S.qsEl;S.qsEl=document.createElement("aside");S.qsEl.id="quickMenu";S.qsEl.className="qm";S.qsEl.setAttribute("aria-hidden","true");S.qsEl.setAttribute("aria-label","Quick menu");
  S.qsEl.innerHTML='<div class="qm-game"></div><div class="qm-scroll"><div class="qm-list" role="menu"><div class="qm-hl"></div></div></div><div class="qm-hints"></div>';
  $("app").appendChild(S.qsEl);return S.qsEl}
function qsGame(){const g=curGame();return g&&isGame(g)&&g.kind!=="random"?g:null}
function qsAch(){const g=qsGame();if(!BS.ach.RA.on||!g)return null;try{return BS.ach.raHas(shelfFor(g))?BS.ach.raFor(g):null}catch{return null}}
function qsAchNone(g){let s=null;try{s=shelfFor(g)}catch{}if(!s||g.kind!=="rom"||!BS.ach.raHas(s))return `RetroAchievements doesn't cover ${s&&s.name?s.name+" games":"this game"}`;
  return BS.ach.RA.game.get(s.id+"|"+g.title)===false?`RetroAchievements has no set for ${g.title} yet`:"None unlocked yet · A opens the set"}
function raPrefetch(g){if(!g||g.kind!=="rom")return;let s=null;try{s=shelfFor(g)}catch{}if(!BS.ach.raHas(s))return;const k=s.id+"|"+g.title;if(BS.ach.RA.game.has(k))return;
  Promise.resolve(api.raProgress(s.id,g.title,false,g.titleId,g.file)).then(p=>{if(!BS.ach.RA.game.has(k))BS.ach.RA.game.set(k,p||false)}).catch(()=>{})}
function qsThemeNow(){const t=qsUi().theme;return BS.theme.THEMES[t]?t:BS.theme.themeId()}
function qsScrOn(){return !ANDROID&&!!(window.bsPlatform&&bsPlatform.has&&bsPlatform.has("winMode"))&&qsUi().seamless!==false&&!!api.setScreenMode}
function qsScr(){const u=qsUi(),m=u.screenMode;return m==="window"||m==="full"?m:u.startFullscreen===false?"window":"full"}
function bsF11(){Promise.resolve(api.toggleFullscreen()).then(f=>{if(qsScrOn()&&typeof f==="boolean")qsUi().screenMode=f?"full":"window";if(qm.open)qsSoft()}).catch(()=>{})}
function qsThemeTiles(){return QM_THEMES.filter(t=>BS.theme.THEMES[t[0]]).map(t=>[t[0],BS.theme.THEMES[t[0]].name])}
function qsThemeKeep(v){const ui=qsUi(),prev=qsThemeNow(),c=BS.theme.THEMES[v]&&BS.theme.THEMES[v].custom,pc=BS.theme.THEMES[prev]&&BS.theme.THEMES[prev].custom;
  if(c&&c.when==="evening"&&prev!==v&&!(pc&&pc.when==="evening"))ui.themeDay=prev;ui.theme=v;if(c&&(c.sound||c.music))window.Shelf._themes.pack({sound:c.sound,music:c.music})}
function qsThemeStep(d){if(!qm.open||BS.applyUi.kidOn())return;const L=qsThemeTiles();if(!L.length)return;let i=L.findIndex(x=>x[0]===qsThemeNow());i=((i<0?0:i+d)%L.length+L.length)%L.length;const v=L[i][0];
  clearTimeout(S.qsThemeT);qsThemeKeep(v);S.themeOverride=null;qm.pv=null;qsTintNow(v);S.qsThemeT=setTimeout(()=>{S.qsThemeT=0;BS.theme.applyTheme();BS.theme.updateBg()},150);qmSave();play_("tick",{dir:d});BS.overlays.toast(`Theme: ${BS.theme.THEMES[v].name}`);qsSoft();
  const x=qm.sub!=null&&qm.rows[qm.sub];if(x&&x.r.id==="cust"&&qm.sr===0&&x.lines&&x.lines[0]){const c=x.lines[0].findIndex(b=>b.dataset.v===v);if(c>=0){qm.sc=c;qsPaint()}}}
const QS_SW=new Map(BS.theme.XTHEMES.filter(t=>typeof t.swatch==="string"&&t.swatch).map(t=>[t.id,t.swatch]));
function qsSwatch(id){if(QS_SW.has(id))return QS_SW.get(id);try{const g=curGame()||{hue:220};return BS.theme.THEMES[id].tint(BS.shelfinfo.shelfHue(g),g,BS.shelfinfo.shelfPos())}catch{return "linear-gradient(135deg,#222,#555)"}}
function qsRows(){const ui=qsUi(),r=qsAch(),g=qsGame(),out=[];
  {const seen=new Set();const emus=S.allShelves.filter(sh=>{if(!sh||sh.kind!=="console"||!sh.hasEmulator||!sh.emulator)return false;const k=String(sh.emulator).toLowerCase();if(seen.has(k))return false;seen.add(k);return true});
   const opts=emus.map(sh=>[sh.id,sh.emulatorName||sh.name]);
   out.push({id:"emus",icon:QS_I.cube,lbl:"Emulators",val:()=>String(emus.length),lines:()=>[opts.length?{k:"emu",l:"Emulators found",opts}:{k:"note",note:"No emulator found."}]});}

  if(g)out.push(addCan(g)?{id:"acts",lines:()=>{const x=qsGame();return x?addLines(x):[]}}:{id:"acts"});

  if(window.BS_FIND)out.push({id:"find",icon:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><circle cx="11" cy="11" r="6.5"/><path d="M16 16l4.5 4.5"/></svg>',lbl:"Find a game",val:()=>"Search every shelf",go:1});

  if(ANDROID&&g&&g.kind==="rom"&&g.file&&api.artStudio)out.push({id:"studio",icon:QS_I.image,lbl:"Art Studio",val:()=>(shelfFor(g).name||"This console")+" · every game",go:1});
  out.push({id:"vol",icon:QS_I.vol,lbl:"Volume"});

  out.push({id:"cust",icon:QS_I.brush,lbl:"Look & sound",val:()=>`${qsName(QM_THEMES,qsThemeNow())} · ${qsSndNow(ui)==="off"?"Sounds off":qsName(QM_SOUNDS,qsSndNow(ui))}`,lines:()=>[
    {k:"theme",l:"Theme · "+(BS.padui.showPad()?`${BS.padui.padWord("L1")} / ${BS.padui.padWord("R1")}`:"PgUp / PgDn")+" to change",sw:1,cls:"g4",opts:qsThemeTiles(),cur:qsThemeNow()},
    {k:"fxkeep",l:"Moving themes while you scroll",opts:[["on","Keep moving"],["off","Pause"]],cur:BS.theme.fxKeepOn()?"on":"off"},
    {k:"snd",l:"Sound",opts:QM_SOUNDS,cur:qsSndNow(ui)},
    ...(qsSndNow(ui)==="melody"&&window.Sound&&Sound.song?[{k:"song",l:"Song",opts:[["next",`${(Sound.song()||{}).name||"This song"} · Next ›`]]}]:[]),
    {k:"music",l:"Music",opts:QM_MUSIC,cur:BS.audio.mmPick()},...(BS.audio.mmPick()!=="off"?[{k:"mvol",l:"Music volume",opts:QM_MVOL,cur:qsMvolNow()}]:[]),
    {k:"boot",l:"Boot sound",opts:QM_BOOTS,cur:ui.bootSound||"chime"},{k:"intro",l:"Startup",opts:QM_INTROS,cur:BS.reveal.introStyle()}]});

  out.push({id:"cz3d",icon:QS_I.cube,lbl:"3D & logos",val:qsCzVal,go:1});
  out.push({id:"sort",icon:QS_I.sort,lbl:"Sort & filter",val:()=>qsName(BS.library.SORTS,S.sortBy)+(S.filterBy!=="all"?" · "+BS.library.filterName(S.filterBy):""),lines:()=>[{k:"sort",l:"Sort by",opts:BS.library.SORTS,cur:S.sortBy},{k:"filter",l:"Show",opts:BS.library.filterList(),cur:S.filterBy}]});
  out.push({id:"ach",icon:QS_I.trophy,lbl:"Trophies",val:()=>!BS.ach.RA.on?"Not connected":r&&r.total?`${r.earned} / ${r.total}`+(BS.ach.RA.profile?` · ${BS.ach.RA.profile.points.toLocaleString()} pts`:""):BS.ach.RA.profile?`${BS.ach.RA.profile.points.toLocaleString()} points`:"",
    lines:()=>!BS.ach.RA.on?[{k:"note",note:"Sign in once and Blackstone tracks every unlock."},{k:"go",opts:[["rasetup","Connect RetroAchievements ›"]],big:1}]:[{k:"achinfo",info:1},...(r&&r.total?[{k:"go",opts:[["achg","See this game's achievements ›"]],big:1}]:[])]});
  out.push({id:"mus",icon:QS_I.museum,lbl:"Museum",val:()=>"Walk your collection",go:1});
  if(ANDROID)qsAndroidOrder(out,ui);


  if(ARTC.on&&!ARTC.stopping)out.push({id:"artrun",icon:QS_I.image,lbl:"Box art download",val:BS.overlays.artCardText,lines:()=>[{k:"artrun",opts:[...(api.pauseCovers?[ARTC.paused?["resume","Resume"]:["pause","Pause"]]:[]),...(api.cancelCovers?[["cancel","Cancel"]]:[])],big:1}]});
  out.push({sep:1});
  if(api.updateCheck&&!ANDROID)out.push({id:"upd",icon:QS_I.info,lbl:"Updates",val:qsUpdVal});

  if(qsScrOn())out.push({id:"scr",icon:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="4.5" width="18" height="12" rx="1.8"/><path d="M9 20h6M12 16.5V20"/></svg>',lbl:"Screen",val:()=>qsScr()==="window"?"Window":"Full screen",
    lines:()=>[{k:"scr",l:"Screen mode · F11 switches too",opts:[["full","Full screen"],["window","Window"]],cur:qsScr()}]});
  out.push({id:"set",icon:QS_I.gear,lbl:"Settings",val:()=>"",go:1});
  out.push({id:"pow",icon:QS_I.power,lbl:"Power",val:()=>"",lines:()=>[{k:"pow",opts:(api.powerOptions&&api.powerOptions())||[["quit","Exit Blackstone"],["sleep","Sleep"],["restart","Restart PC",1],["shutdown","Shut down",1]],big:1}]});

  if(BS.applyUi.kidOn())return out.filter(x=>!x.id||!/^(studio|cust|cz3d|upd|scr)$/.test(x.id)).map(x=>x.id==="pow"?{...x,lines:()=>[{k:"pow",opts:[["sleep","Sleep"]],big:1}]}:x);
  return out}
function qsAndroidOrder(out,ui){const by=id=>out.find(x=>x.id===id),cust=by("cust"),cz=by("cz3d"),acts=out.filter(x=>x.id==="acts");
  if(cust){const all=cust.lines;cust.lines=()=>all().filter(l=>!/^(snd|song|music|mvol|boot)$/.test(l.k));cust.val=()=>qsName(QM_THEMES,qsThemeNow());
    out.push({id:"snds",icon:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M9 17.5V6l10-2v11.5"/><circle cx="6.5" cy="17.5" r="2.5"/><circle cx="16.5" cy="15.5" r="2.5"/></svg>',lbl:"Sounds",val:()=>qsName(QM_SOUNDS,ui.soundTheme||"aero")+" · Music: "+qsName(QM_MUSIC,BS.audio.mmPick()),lines:()=>all().filter(l=>/^(snd|song|music|mvol|boot)$/.test(l.k))})}
  if(cz)cz.lbl="Assets";if(cust)cust.lbl="Customize";
  const order=["find","emus","mus","studio","ach",null,"cust","cz3d","snds","vol","sort"],rows=[...acts];
  for(const id of order){if(id===null){rows.push({sep:1});continue}const x=by(id);if(x)rows.push(x)}
  out.length=0;out.push(...rows)}
function qsRenderGame(){const box=S.qsEl.querySelector(".qm-game"),g=qsGame();box.hidden=!g;if(!g){box.innerHTML="";return}
  const h=S.HIST[g.id],sh=shelfFor(g)||{},cov=BS.art.frontUrl(g),fav=BS.library.isFav(g);
  const meta=[h&&h.ms?BS.overlays.fmtPlay(h.ms)+" played":"",h&&h.last?"last played "+fmtDay(h.last/1000):"Not played yet"].filter(Boolean).join(" · ");
  box.innerHTML=`<div class="qm-gtop">${cov?`<img class="qm-cov" alt="" src="${qsEsc(BS.art.thumb(cov,256))}">`:'<div class="qm-cov"></div>'}<div class="qm-gtx"><div class="qm-kick">${qsEsc(sh.name||"")}</div><div class="qm-gt">${qsEsc(g.title)}</div><div class="qm-gm">${qsEsc(meta)}</div></div></div>`}
function qsRender(){const L=S.qsEl.querySelector(".qm-list");[...L.children].forEach(e=>{if(!e.classList.contains("qm-hl"))e.remove()});qm.rows=[];qsRenderGame();const g=qsGame();
  qsRows().forEach(r=>{
    if(r.sep){L.appendChild(Object.assign(document.createElement("div"),{className:"qm-sep"}));return}
    if(r.id==="acts"){const a=document.createElement("div");a.className="qm-acts";const fav=BS.library.isFav(g),canArt=(g.kind==="rom"&&!!(api.artStudio||api.chooseArt))||(g.kind==="steam"&&!!api.pcCoverOptions);
      [r.lines?["add","Add to…",QS_PLUS]:["fav",fav?"Favorited":"Favorite",QS_I.heart],["det","Details",QS_I.info],...(canArt&&!BS.applyUi.kidOn()?[["art","Box art",QS_I.image]]:[]),...(BS.applyUi.kidOn()?[]:[["hide","Hide",QS_I.hide]])].forEach( ([k,l,ic],i)=>{
        const b=document.createElement("button");b.type="button";b.className="qm-act"+(k==="fav"&&fav?" faved":"");b.dataset.k=k;b.innerHTML=ic+`<span>${qsEsc(l)}</span>`;
        b.addEventListener("pointerenter",()=>{if(qm.sub!=null)return;qm.r=0;qm.ac=i;qsPaint()});b.addEventListener("click",()=>{BS.padui.setInput("pointer");const was=qm.sub;if(qm.sub!=null)qsCollapse(true);qm.r=0;qm.ac=i;qsPaint();if(k==="add"&&was===0)return; qsAct(k)});a.appendChild(b)});
      L.appendChild(a);let sub=null;if(r.lines){sub=document.createElement("div");sub.className="qm-sub";L.appendChild(sub)}
      qm.rows.push({r,el:a,sub});return}
    const e=document.createElement("div");e.className="qm-row";e.setAttribute("role","menuitem");
    if(r.id==="vol"){const v=Math.round(BS.home.curVol()*100);e.innerHTML=`${v?QS_I.vol:QS_I.mute}<span class="qm-lbl">${r.lbl}</span><span class="qm-vbar"><i style="width:${v}%"></i><b style="left:${v}%"></b></span><span class="qm-num">${v?v+"%":"Muted"}</span>`;
      e.querySelector(".qm-vbar").addEventListener("pointerdown",ev=>{const rc=ev.currentTarget.getBoundingClientRect();BS.home.setVol((ev.clientX-rc.left)/rc.width);qsSoft()})}
    else e.innerHTML=`${r.icon}<span class="qm-lbl">${r.lbl}</span><span class="qm-val">${qsEsc(r.val())}</span>${r.lines||r.go?'<span class="qm-chev">›</span>':""}`;
    const k=qm.rows.length;e.addEventListener("pointerenter",()=>{if(qm.sub!=null)return;qm.r=k;qsPaint()});e.addEventListener("click",ev=>{if(ev.target.closest(".qm-vbar"))return;BS.padui.setInput("pointer");if(qm.sub!=null&&qm.sub!==k)qsCollapse(true);qm.r=k;qsPick()});
    L.appendChild(e);let sub=null;if(r.lines){sub=document.createElement("div");sub.className="qm-sub";L.appendChild(sub)}
    qm.rows.push({r,el:e,sub})});
  if(qm.r>=qm.rows.length)qm.r=qm.rows.length-1;if(qm.r<0)qm.r=0;
  if(qm.sub!=null){if(qm.rows[qm.sub]&&qm.rows[qm.sub].sub)qsFill(qm.rows[qm.sub],true);else qm.sub=null}
  if(ANDROID)qm.sig=qsSig();qsPaint()}
function qsSig(){const g=qsGame(),h=g&&S.HIST[g.id];return [g?g.id:"",g&&g.art&&g.art.front||"",g&&BS.library.isFav(g)?1:0,h?h.ms+"/"+h.last:"",Math.round(BS.home.curVol()*100),BS.ach.RA.on?1:0,...qsRows().map(r=>r.sep?"-":r.id+":"+(r.val?r.val():""))].join("\u0001")}
function qsFreshSoon(){if(!ANDROID||qsFreshSoon.on||!window.requestIdleCallback)return;qsFreshSoon.on=true;
  requestIdleCallback(()=>{qsFreshSoon.on=false;try{if(S.qsEl&&!qm.open&&(S.mode==="browse"||S.mode==="details")&&qm.sig!==qsSig())qsRender()}catch{}},{timeout:3000})}
function qsFill(x,instant){const inn=document.createElement("div");inn.className="qm-subin";x.lines=[];
  x.r.lines().forEach(ln=>{const d=document.createElement("div");d.className="qm-line";
    if(ln.note){d.innerHTML=`<div class="qm-note">${qsEsc(ln.note)}</div>`;inn.appendChild(d);return}
    if(ln.info){const r=qsAch(),g=qsGame(),p=r&&r.total?Math.round(r.earned/r.total*100):0,pr=BS.ach.RA.profile;
      d.innerHTML=`<div class="qm-trow"><div class="qm-ring" style="--p:${p}"><b>${pr&&pr.pic?`<img alt="" src="${qsEsc(pr.pic)}">`:"🏆"}</b></div><div style="min-width:0"><div class="qm-tt">${r&&r.total?(r.mastered==="mastered"?"★ Mastered · ":"")+`${r.earned} of ${r.total} unlocked`:g?qsAchNone(g):"Your trophies"}</div><div class="qm-ts">${qsEsc(pr?`${pr.user} · ${pr.points.toLocaleString()} points`:"Signed in")}</div></div></div>`;inn.appendChild(d);return}
    if(ln.l)d.innerHTML=`<div class="qm-ll">${qsEsc(ln.l)}</div>`;const o=document.createElement("div");o.className="qm-opts"+(ln.cls?" "+ln.cls:"");const arr=[];
    ln.opts.forEach(([v,l,hold])=>{const b=document.createElement("button");b.type="button";b.className="qm-opt"+(ln.sw?" sw":"")+(ln.big?" big":"")+(hold?" danger":"")+((Array.isArray(ln.cur)?ln.cur.includes(v):ln.cur===v)?" cur":""); b.dataset.k=ln.k;b.dataset.v=v;b.title=l;if(hold)b.dataset.hold="1";
      b.innerHTML=ln.sw?`<i style="background:${qsEsc(qsSwatch(v))}"></i><span class="qm-swl">${qsEsc(l)}</span>`:(hold?'<i class="qm-hb"></i>':"")+`<span>${qsEsc(l)}</span>`;
      b.addEventListener("pointerenter",()=>{const p=qsPos(b);if(p){qm.sr=p[0];qm.sc=p[1];qsPaint();qsPreview()}});
      b.addEventListener("click",()=>{BS.padui.setInput("pointer");const p=qsPos(b);if(p&&!b.dataset.hold){qm.sr=p[0];qm.sc=p[1];qsChoose()}});
      b.addEventListener("pointerdown",ev=>{if(!b.dataset.hold)return;ev.preventDefault();const p=qsPos(b);if(p){qm.sr=p[0];qm.sc=p[1];qsPaint();qsHoldStart(b)}});
      o.appendChild(b);arr.push(b)});
    d.appendChild(o);if(ln.sw){const n=document.createElement("div");n.className="qm-swname";d.appendChild(n)}inn.appendChild(d);if(arr.length)x.lines.push(arr)});
  x.sub.innerHTML="";x.sub.appendChild(inn);const h=inn.offsetHeight;

  x.sub.style.height=h+"px";if(instant||reduced()||document.body.classList.contains("perf-handheld"))inn.classList.add("now");inn.classList.add("in")}
function qsPos(b){const x=qm.rows[qm.sub];if(!x||!x.lines)return null;for(let r=0;r<x.lines.length;r++){const c=x.lines[r].indexOf(b);if(c>=0)return [r,c]}return null}
function qsFocusEl(){if(qm.sub!=null){const x=qm.rows[qm.sub];return x&&x.lines&&x.lines[qm.sr]&&x.lines[qm.sr][qm.sc]}const x=qm.rows[qm.r];if(!x)return null;return x.r.id==="acts"?x.el.children[qm.ac]:x.el}
function qsPaint(){if(!S.qsEl)return;const hl=S.qsEl.querySelector(".qm-hl");
  qm.rows.forEach((x,i)=>{if(x.r.id==="acts")return;x.el.classList.toggle("on",qm.open&&qm.sub==null&&i===qm.r);x.el.classList.toggle("open",qm.sub===i)});
  const acts=qm.rows[0]&&qm.rows[0].r.id==="acts"?qm.rows[0].el:null;if(acts)[...acts.children].forEach((b,i)=>b.classList.toggle("on",qm.open&&qm.sub==null&&qm.r===0&&i===qm.ac));
  S.qsEl.querySelectorAll(".qm-opt.on").forEach(b=>b.classList.remove("on"));S.qsEl.querySelectorAll(".qm-swname").forEach(n=>n.textContent="");
  const f=qsFocusEl();
  if(ANDROID&&!qm.open)return;
  if(qm.sub!=null){if(f){f.classList.add("on");const sw=f.classList.contains("sw")&&f.closest(".qm-line").querySelector(".qm-swname");if(sw)sw.textContent=f.title+(f.classList.contains("cur")?" · current":"")}
    hl.classList.add("soft");hl.style.opacity=qm.rows[qm.sub].r.id==="acts"?"0":"1";hl.style.transform=`translateY(${qm.rows[qm.sub].el.offsetTop}px)`}
  else{const x=qm.rows[qm.r];if(x&&x.r.id!=="acts"){hl.classList.remove("soft");hl.style.opacity="1";hl.style.transform=`translateY(${x.el.offsetTop}px)`}else hl.style.opacity="0"}
  if(f)qsKeepInView(f);qsHints()}
function qsKeepInView(el){const sc=S.qsEl.querySelector(".qm-scroll");if(!sc.contains(el))return;const r=el.getBoundingClientRect(),b=sc.getBoundingClientRect(),m=36;
  if(r.top<b.top+m)sc.scrollBy({top:r.top-b.top-m,behavior:reduced()?"auto":"smooth"});else if(r.bottom>b.bottom-m)sc.scrollBy({top:r.bottom-b.bottom+m,behavior:reduced()?"auto":"smooth"})}
function qsHints(){if(!S.qsEl)return;const pad=BS.padui.showPad(),G=(p,k)=>pad?BS.padui.glyph(p):`<span class="g">${k}</span>`,out=[];
  if(qm.sub!=null){const f=qsFocusEl(),k=f&&f.dataset.k;out.push([G("x","Enter"),f&&f.dataset.hold?"Hold":k==="theme"||k==="bg"?"Keep":"Select"],[G("o","Esc"),"Back"])}
  else{const x=qm.rows[qm.r],id=x&&x.r.id;out.push([pad?BS.padui.glyph("↕"):`<span class="g">↑↓</span>`,"Move"]);if(id==="vol")out.push([pad?BS.padui.glyph("↔"):`<span class="g">←→</span>`,"Volume"]);
    out.push([G("x","Enter"),x&&x.r.lines&&x.r.id!=="acts"?"Open":"Select"],[G("o","Esc"),"Close"])}
  {const cu=qm.sub!=null?qm.rows[qm.sub]:qm.rows[qm.r];if(cu&&cu.r.id==="cust"&&!BS.applyUi.kidOn())out.splice(out.length-1,0,[pad?BS.padui.glyph("L1")+BS.padui.glyph("R1"):'<span class="g">PgUp</span><span class="g">PgDn</span>',"Theme"])}
  S.qsEl.querySelector(".qm-hints").innerHTML=out.map(([k,l])=>`<span class="hint">${k}<span>${qsEsc(l)}</span></span>`).join("")}
function qmPrewarm(n=0){if(qmPrewarm.done||/[?&]noqmwarm\b/.test(location.search)||window.__bisectNoQmWarm)return;const busy=qm.open||S.mode!=="browse"||BS.nav.sysBusy()||(window.BS_BUSY&&BS_BUSY())||document.hidden;
  if(busy){if(n<6)setTimeout(()=>qmPrewarm(n+1),2000);return}qmPrewarm.done=true;
  try{qsBuild();qm.sub=null;qm.pv=null;qsRender()}catch(e){return}app.classList.add("qm-warm");

  requestAnimationFrame(()=>requestAnimationFrame(()=>requestAnimationFrame(()=>{app.classList.add("qm-cool");app.classList.remove("qm-warm");requestAnimationFrame(()=>requestAnimationFrame(()=>app.classList.remove("qm-cool")))})))}
function qmOpen(){if(qm.open||(S.mode!=="browse"&&S.mode!=="details")||BS.nav.sysBusy())return;BS.pickers.uiCrumb("Quick menu");try{qm.openedAt=performance.now();if(api.log)api.log(`quick menu: opened ${Math.round(performance.now()/1000)} s after start (${qmHow()})`)}catch{} qsBuild();raPrefetch(curGame());S.detailsBack=S.mode==="details"?curGame():null;if(S.mode==="details")BS.notes.closeDetails(true);
  qm.open=true;qm.sub=null;qm.pv=null;qm.ac=0;S.qsEl.querySelector(".qm-scroll").scrollTop=0;if(!ANDROID||qm.sig!==qsSig())qsRender(); qm.r=qm.rows.findIndex(x=>x.r.id===(ANDROID?"mus":"vol"));if(qm.r<0)qm.r=0;



  S.qsEl.setAttribute("aria-hidden","false");qsPaint();app.classList.add("qm-open");play_("panel");
  if(BS.ach.RA.on)BS.ach.raShelfLoad().then(()=>{if(qm.open&&qm.sub==null)qsSoft()}).catch(()=>{})}
function qmHow(){let held="";try{held=Object.keys(BS.gamepad.prevBtn).filter(k=>/^\d+$/.test(k)&&BS.gamepad.prevBtn[k]).join(",")}catch{}
  const mb=$("menuBtn"),ptr=BS.gamepad.wmHand&&BS.gamepad.wmHand.el&&BS.gamepad.wmHand.el.classList.contains("on");
  return `${S.inputMode}${S.inputMode==="pad"?", pad "+String(S.padName||"?").slice(0,48)+(held?", buttons down "+held:""):""}${mb&&mb.matches(":hover")?", mouse on Menu":""}${ptr?", Wii pointer on screen":""}`}
function qmClose(quiet){qsHoldStop();if(!qm.open)return;try{const ms=performance.now()-(qm.openedAt||0);if(ms<1500&&api.log)api.log(`quick menu: closed again after ${Math.round(ms)} ms (${qmHow()})`)}catch{}qsUnpreview();if(qm.sub!=null){const x=qm.rows[qm.sub];if(x&&x.sub)x.sub.style.height="0px";qm.sub=null}
  qm.open=false;if(ANDROID){if(S.qsEl)S.qsEl.setAttribute("aria-hidden","true");qsPaint();app.classList.remove("qm-open")}else{app.classList.remove("qm-open");if(S.qsEl)S.qsEl.setAttribute("aria-hidden","true");qsPaint()}if(!quiet)play_("back");BS.padui.renderHints();
  if(quiet)S.detailsBack=null;else setTimeout(BS.inspect.detailsReturn,0)}
function qsSoft(){if(!qm.open)return;const s=[qm.r,qm.sub,qm.sr,qm.sc,qm.ac],sc=S.qsEl.querySelector(".qm-scroll").scrollTop,rid=qm.rows[qm.r]&&qm.rows[qm.r].r.id,sid=qm.sub!=null&&qm.rows[qm.sub]?qm.rows[qm.sub].r.id:null;
  if(sid){const k=qsRows().filter(r=>!r.sep).findIndex(r=>r.id===sid);qm.sub=k>=0?k:null}
  qsRender();[qm.r,,qm.sr,qm.sc,qm.ac]=s;{const k=qm.rows.findIndex(x=>x.r.id===rid);if(k>=0)qm.r=k}if(sid){const k=qm.rows.findIndex(x=>x.r.id===sid);qm.sub=k>=0?k:null}
  if(qm.sub!=null){const x=qm.rows[qm.sub];if(x&&x.lines&&x.lines.length){qm.sr=Math.min(qm.sr,x.lines.length-1);qm.sc=Math.min(qm.sc,x.lines[qm.sr].length-1)}}S.qsEl.querySelector(".qm-scroll").scrollTop=sc;qsPaint();if(qm.pv)qsPreview()}
function qsBump(e){if(e&&e.animate&&!reduced())e.animate([{translate:"0 0"},{translate:"4px 0"},{translate:"-3px 0"},{translate:"0 0"}],{duration:170})}
function qsMoveV(d){qsHoldStop();
  if(qm.sub!=null){const x=qm.rows[qm.sub],cur=qsFocusEl(),line=x.lines[qm.sr];
    const cx=c=>c.offsetLeft+c.offsetWidth/2,from=cur?cx(cur):0;

    const near=(L,top)=>{let best=-1,bd=1e9;L.forEach((b,i)=>{if(b.offsetTop!==top)return;const dd=Math.abs(cx(b)-from);if(dd<bd){bd=dd;best=i}});return best};


    if(cur&&line&&line.length>1){const tops=[...new Set(line.map(b=>b.offsetTop))].sort((p,q)=>p-q),to=tops[tops.indexOf(cur.offsetTop)+d];
      if(to!==undefined){const i=near(line,to);if(i>=0){qm.sc=i;play_("tick",{dir:d});qsPaint();qsPreview();return}}}
    const nr=qm.sr+d;if(nr<0){qsCollapse();return}if(nr>=x.lines.length){qsBump(cur);return}

    const nl=x.lines[nr],nt=nl.map(b=>b.offsetTop),edge=d>0?Math.min(...nt):Math.max(...nt),i=near(nl,edge);
    qm.sr=nr;qm.sc=i>=0?i:0;play_("tick",{dir:d});qsPaint();qsPreview();return}
  const n=qm.r+d;if(n<0||n>=qm.rows.length){qsBump(qsFocusEl());return}qm.r=n;play_("tick",{dir:d});qsPaint()}
function qsMoveH(d){qsHoldStop();
  if(qm.sub!=null){const line=qm.rows[qm.sub].lines[qm.sr];if(!line){if(d<0)qsCollapse();return} const nc=qm.sc+d;if(nc<0){qsCollapse();return}if(nc>=line.length){qsBump(line[qm.sc]);return}qm.sc=nc;play_("tick",{dir:d});qsPaint();qsPreview();return}
  const x=qm.rows[qm.r];if(!x)return;
  if(x.r.id==="acts"){const n=x.el.children.length,nc=qm.ac+d;if(nc<0||nc>=n){qsBump(x.el.children[qm.ac]);return}qm.ac=nc;play_("tick",{dir:d});qsPaint();return}
  if(x.r.id==="vol"){BS.home.setVol(BS.home.curVol()+d*.05);play_("tick",{dir:d});qsSoft();return}

  if(d>0&&x.r.lines&&!qsLeaves(x.r))qsPick();else qsBump(x.el)}
function qsLeaves(r){if(/^(upd|set|mus|find|studio|cz3d)$/.test(r.id))return true;
  if(r.id==="ach"&&BS.ach.RA.on){const g=qsGame(),s=g&&shelfFor(g);return !!(g&&g.kind==="rom"&&BS.ach.raHas(s)&&BS.ach.RA.game.get(s.id+"|"+g.title)!==false)}return false}
S.qsUpd={state:"",latest:"",cur:"",url:""};;
function qsUpdVal(){return S.qsUpd.state==="busy"?"Checking…":S.qsUpd.state==="new"?`${S.qsUpd.latest} is out · open its page`:S.qsUpd.state==="ok"?`Up to date · ${S.qsUpd.cur}`:S.qsUpd.state==="err"?"Couldn't check · try again":"Check for a newer beta"}
async function qsUpdCheck(){if(S.qsUpd.state==="busy")return;
  if(S.qsUpd.state==="new"&&S.qsUpd.url){qmClose(true);play_("open");if(api.openExternal)Promise.resolve(api.openExternal(S.qsUpd.url)).catch(()=>{});BS.overlays.toast(`Opening ${S.qsUpd.latest}'s download page in your browser`);return}
  S.qsUpd.state="busy";qsSoft();play_("tick",{dir:1});
  try{const r=await api.updateCheck(true);S.qsUpd={state:r&&r.newer?"new":"ok",latest:(r&&r.latest)||"",cur:(r&&r.current)||"",url:(r&&r.url)||""};if(r&&r.newer)play_("open")}
  catch(e){S.qsUpd.state="err";play_("error")}
  qsSoft()}
function qsPick(){const x=qm.rows[qm.r];if(!x)return;const r=x.r;
  if(r.id==="upd"){qsUpdCheck();return}
  if(r.id==="acts"){const b=x.el.children[qm.ac];if(b)qsAct(b.dataset.k);return}
  if(r.id==="vol"){const v=BS.home.curVol();BS.home.setVol(v>0?0:(S.volPrev||.7));if(BS.home.curVol()>0)play_("tick",{dir:1});qsSoft();return}
  if(r.id==="set"){qmClose(true);play_("open");Setup.open();return}
  if(r.id==="mus"){qmClose(true);BS.museumUi.openMuseum();return}
  if(r.id==="find"){qmClose(true);if(window.BS_FIND)BS_FIND.open();return}
  if(r.id==="ach"&&BS.ach.RA.on){const g=qsGame(),s=g&&shelfFor(g);if(g&&g.kind==="rom"&&BS.ach.raHas(s)&&BS.ach.RA.game.get(s.id+"|"+g.title)!==false){qmClose(true);play_("open");BS.ach.openAchievements();return}}
  if(r.id==="studio"){const g=qsGame();qmClose(true);if(g&&ANDROID){play_("panel");Setup.open({page:"artstudio",systemId:shelfFor(g).id});return} if(g)artStudioFor(g);return}
  if(r.id==="cz3d"){const e=qsCzShelf();qmClose(true);play_("open");if(e)S.custSel=e[0];S.czPick=null;openCustomize();return}
  if(!r.lines)return;if(qm.sub===qm.r){qsCollapse();return}
  qm.sub=qm.r;qm.sr=0;qm.sc=0;qsFill(x,false);

  for(let i=0;i<x.lines.length;i++){const c=x.lines[i].findIndex(b=>b.classList.contains("cur"));if(c>=0){qm.sr=i;qm.sc=c;break}}
  if(r.id==="ach"||r.id==="pow"){qm.sr=0;qm.sc=0}
  play_("tick",{dir:1});qsPaint();qsPreview()}
function qsCollapse(quiet){if(qm.sub==null)return;qsHoldStop();qsUnpreview();const x=qm.rows[qm.sub];if(x&&x.sub)x.sub.style.height="0px";qm.r=qm.sub;qm.sub=null;if(!quiet)play_("tick",{dir:-1});qsPaint()}
S.qsThemeT=0;;
function qsTintNow(v){const g=curGame(),t=BS.theme.THEMES[v],L=document.querySelector("#bgA.on .tint,#bgB.on .tint");if(!g||!t||!L)return;try{L.style.background=t.tint(BS.shelfinfo.shelfHue(g),g,BS.shelfinfo.shelfPos())}catch{}}
function qsPreview(){const f=qm.sub!=null&&qsFocusEl(),k=f&&f.dataset.k;
  if(k==="theme"){if(qm.pv&&qm.pv.k==="bg"){S.bgOverride=null}const v=f.dataset.v;
    if(S.themeOverride==null&&v===qsThemeNow()){qm.pv=null;return}
    qm.pv={k};if(S.themeOverride!==v){S.themeOverride=v;qsTintNow(v);clearTimeout(S.qsThemeT);
      S.qsThemeT=setTimeout(()=>{S.qsThemeT=0;if(qm.pv&&qm.pv.k==="theme"&&S.themeOverride===v){BS.theme.applyTheme();BS.theme.updateBg()}},150)}}
  else if(k==="bg"){if(qm.pv&&qm.pv.k==="theme"){clearTimeout(S.qsThemeT);S.qsThemeT=0;S.themeOverride=null;BS.theme.applyTheme()}qm.pv={k};if(S.bgOverride!==f.dataset.v){S.bgOverride=f.dataset.v;BS.theme.updateBg()}}
  else qsUnpreview()}
function qsUnpreview(){clearTimeout(S.qsThemeT);S.qsThemeT=0;if(!qm.pv)return;const k=qm.pv.k;qm.pv=null;if(k==="theme"){S.themeOverride=null;BS.theme.applyTheme()}else S.bgOverride=null;BS.theme.updateBg()}
function qsChoose(){const f=qsFocusEl();if(!f)return;const k=f.dataset.k,v=f.dataset.v,ui=qsUi();
  if(f.dataset.hold){qsHoldStart(f);return}
  if(k==="artrun"){BS.overlays.artCmd(v);return}
  if(k==="addto"){addPick(qsGame(),v);return}
  if(k==="go"){qmClose(true);play_("open");if(v==="achg")BS.ach.openAchievements();else if(v==="rasetup")Setup.open({page:"ra"});return}
  if(k==="pow"){qmClose(true);if(v==="quit")api.quit("quick menu: Power → Exit");else if(api.power)api.power(v);return}
  if(k==="emu"){qmClose(true);play_("open");Promise.resolve(api.launchEmulator(v)).catch(e=>BS.overlays.toast((e&&e.message)||"Couldn't open the emulator"));return}
  if(k==="song"){if(window.Sound&&Sound.nextSong){Sound.nextSong("shelf");play_("tick",{dir:1})}qsSoft();return}
  if(k==="themes"){qmClose(true);if(window.BS_THEMES)BS_THEMES.open({from:"qm"});return}
  if(k==="scr"){if(v!==qsScr()){ui.screenMode=v;play_("open");Promise.resolve(api.setScreenMode(v)).catch(e=>BS.overlays.toast((e&&e.message)||"Couldn't switch the screen mode"))}qsSoft();return}
  if(k==="theme"){clearTimeout(S.qsThemeT);S.qsThemeT=0;qsThemeKeep(v);S.themeOverride=null;qm.pv=null;BS.theme.applyTheme();BS.theme.updateBg();play_("open")}
  else if(k==="bg"){ui.background=v;S.bgOverride=null;qm.pv=null;BS.theme.updateBg();play_("open")}
  else if(k==="snd"){if(v==="off"){ui.sound=false;S.soundOn=false;if(window.Sound)Sound.set({enabled:false})}else{ui.sound=true;S.soundOn=true;ui.soundTheme=v;if(window.Sound){Sound.set({enabled:true,theme:v});Sound.play("open")}}BS.home.musTvVol()}
  else if(k==="music"){ui.music=v;S.mmTrack=null;BS.audio.ambient(S.mmWant);play_(v==="off"?"back":"open")}
  else if(k==="mvol"){ui.musicLevel=+v;S.mmLevel=null;BS.audio.ambient(S.mmWant);play_("tick",{dir:1})}
  else if(k==="boot"){ui.bootSound=v;if(window.Sound){Sound.set({boot:v});Sound.play("boot")}}
  else if(k==="fxkeep"){ui.themeKeepMoving=v==="on";play_("tick",{dir:1})}
  else if(k==="intro"){ui.bootIntro=v;try{localStorage.setItem("bootIntro",v)}catch{}play_("tick",{dir:1});BS.overlays.toast(v==="off"?"Blackstone will start without the logo":"Shows the next time Blackstone starts")}
  else if(k==="sort"||k==="filter"){BS.home.pickSort(k==="sort"?0:1,v);qsSoft();return}
  if(k!=="sort"&&k!=="filter")qmSave();qsSoft()}
function qsAct(k){const g=qsGame();if(!g)return;
  if(k==="fav"){BS.home.toggleFav().then(()=>qsSoft());return}
  if(k==="add"){const x=qm.rows[0];if(!x||x.r.id!=="acts"||!x.sub)return;if(qm.sub===0){qsCollapse();return}if(qm.sub!=null)qsCollapse(true);
    qm.r=0;qm.sub=0;qm.sr=0;qm.sc=0;qsFill(x,false);play_("tick",{dir:1});qsPaint();return}
  if(k==="det"){qmClose(true);BS.details.openDetails();return}
  if(k==="hide"){qmClose(true);BS.applyUi.hideGame(g);return}
  if(k==="art"){qmClose(true);if(g&&g.kind==="steam"&&api.artStudio)artStudioFor(g);else if(api.artStudio&&g.kind==="rom"&&g.file)artStudioFor(g);else qsChooseArt(g)}}
function artStudioFor(g){if(BS.applyUi.kidBlock()||!g)return;if(g.kind==="steam"){play_("panel");Setup.open({page:"artgame",systemId:"pc",file:g.id,pcId:g.id,title:g.title,art:g.art||{}});return}const sh=shelfFor(g);play_("panel");if(window.BS_STUDIO&&BS_STUDIO.open({systemId:sh.id,file:g.file,title:g.title,id:g.id,game:g}))return;Setup.open({page:"artgame",systemId:sh.id,file:g.file,title:g.title})}
const QS_PLUS='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><path d="M12 5v14M5 12h14"/></svg>';
function addCan(g){return !ANDROID&&!BS.applyUi.kidOn()&&!!g&&isGame(g)&&!!S.cfgInfo&&!!api.saveConfig}
function addOwn(g){const s=shelfFor(g);return s&&s.kind!=="home"?s:null}
function addTargets(){const out=[],seen=new Set();for(const s of S.allShelves){if(!s||s.kind!=="console"||seen.has(s.id))continue;seen.add(s.id);out.push([s.id,String(s.name||s.id)])}
  return [...out,["pc","PC"],["custom","PC PORTS & RECOMPS"]]}
function addLines(g){const ui=S.cfgInfo.config.ui,gid=String(g.id),fav=BS.library.isFav(g),own=addOwn(g),M=BS.home.addsMap()||{},tk=(on,l)=>(on?"✓ ":"")+l;
  const cols=(Array.isArray(ui.collections)?ui.collections:[]).filter(c=>c&&c.id&&Array.isArray(c.ids)&&!(c.rule&&c.rule.kind));
  const colOn=cols.filter(c=>c.ids.map(String).includes(gid)).map(c=>"col:"+c.id),T=addTargets();
  const shOn=T.filter(([id])=>(own&&own.id===id)||(Array.isArray(M[id])&&M[id].map(String).includes(gid))).map(([id])=>"sh:"+id);
  return [{k:"addto",l:"Favourites",opts:[["fav",fav?"✓ Favourites":"♡ Favourites"]],cur:fav?["fav"]:[]},
    {k:"addto",l:"My shelves",opts:[...cols.map(c=>["col:"+c.id,tk(colOn.includes("col:"+c.id),String(c.name||"Shelf"))]),["colnew","+ New shelf…"]],cur:colOn},
    {k:"addto",l:"Console shelves · it stays on its own too",opts:T.map(([id,n])=>["sh:"+id,tk(shOn.includes("sh:"+id),own&&own.id===id?n+" · its own":n)]),cur:shOn}]}
S.addBusy=false;;
async function addPick(g,v){if(!addCan(g)||S.addBusy||!v)return;const ui=S.cfgInfo.config.ui,gid=String(g.id);
  if(v==="fav"){await BS.home.toggleFav();qsSoft();return}
  if(v==="colnew"){if(!window.Setup)return;qmClose(true);play_("panel");Setup.open({page:"collections",id:g.id,title:g.title,newShelf:true});return}
  if(v.startsWith("col:")){const c=(Array.isArray(ui.collections)?ui.collections:[]).find(x=>x&&"col:"+x.id===v);if(!c||!Array.isArray(c.ids))return;
    const i=c.ids.map(String).indexOf(gid),on=i<0;if(on)c.ids.push(gid);else c.ids.splice(i,1);
    play_(on?"toast":"back");BS.overlays.toast(on?`Added to ${c.name}`:`Removed from ${c.name}`);try{await api.saveConfig(S.cfgInfo.config)}catch{}BS.home.reHome();qsSoft();return}
  if(!v.startsWith("sh:"))return;const id=v.slice(3),own=addOwn(g),name=(addTargets().find(x=>x[0]===id)||[id,id])[1];
  if(own&&own.id===id){play_("error");BS.overlays.toast(`${name} is its own shelf: it always shows there`);return}
  if(!/^[a-z0-9_-]{1,24}$/.test(id))return;
  const M=BS.home.addsMap()||(ui.shelfAdds={}),L=Array.isArray(M[id])?M[id]:(M[id]=[]),i=L.map(String).indexOf(gid),on=i<0;
  if(on){if(L.length>=2000){BS.overlays.toast(`${name} can't take more games`);return}L.push(gid)}else{L.splice(i,1);if(!L.length)delete M[id]}
  play_(on?"toast":"back");BS.overlays.toast(on?`Added to ${name}`:`Removed from ${name}`);

  const s=cur(),here=!on&&s&&s.id===id&&s._adds&&s._adds.has(rawItem());if(here){const it=s.items,k=it.indexOf(rawItem()),nb=it[k+1]||it[k-1];if(nb)S.sel=it.indexOf(nb);qmClose(true)}
  S.addBusy=true;try{await api.saveConfig(S.cfgInfo.config)}catch{}
  try{if(S.lastLib){if(S.mode==="browse"||S.mode==="details")await BS.reveal.refresh(true,S.lastLib);else S.pendingLib=S.lastLib}}finally{S.addBusy=false}
  if(qm.open)qsSoft()}
function addFromDetails(){const g=curGame();if(!addCan(g)||S.mode!=="details")return;qmOpen();if(!qm.open)return;const x=qm.rows[0];if(!x||x.r.id!=="acts"||!x.sub)return;
  const i=[...x.el.children].findIndex(b=>b.dataset.k==="add");if(i<0)return;qm.r=0;qm.ac=i;qsAct("add")}
async function qsChooseArt(g){if(BS.applyUi.kidBlock())return;if(g&&g.kind==="steam"&&api.artStudio){artStudioFor(g);return}if(!api.chooseArt)return;try{const r=await api.chooseArt(g.id);if(r&&r.ok){play_("toast");BS.overlays.toast(`New box art for ${g.title}`)}}catch(e){BS.overlays.toast(String(e&&e.message||e))}}
S.qsHr=0;;
function qsHoldStart(b){if(S.qsHr)return;const t0=performance.now(),bar=b.querySelector(".qm-hb");
  const step=t=>{const k=Math.min(1,Math.max(0,(t-t0)/1000));if(bar)bar.style.width=k*100+"%";if(k>=1){S.qsHr=0;const kind=b.dataset.v;qmClose(true);BS.overlays.toast(kind==="shutdown"?"Shutting down…":"Restarting…");if(api.power)api.power(kind);return}S.qsHr=requestAnimationFrame(step)};S.qsHr=requestAnimationFrame(step)}
function qsHoldStop(){if(S.qsHr){cancelAnimationFrame(S.qsHr);S.qsHr=0}if(S.qsEl)S.qsEl.querySelectorAll(".qm-hb").forEach(b=>b.style.width="0%")}
function holdsCancel(){try{BS.reader.holdEnd(false)}catch{}try{if(S.qsHr)qsHoldStop()}catch{}try{if(S.musHoldT)BS.tv.musHoldEnd()}catch{}}
addEventListener("pointercancel",holdsCancel,true);
addEventListener("blur",holdsCancel);
document.addEventListener("visibilitychange",()=>{if(document.hidden)holdsCancel()});
function qmMove(v){if(qm.open)qsMoveV(v)}
function qmSide(h){if(qm.open)qsMoveH(h)}
function qmPick(){if(!qm.open)return;if(qm.sub!=null)qsChoose();else qsPick()}
function qmBack(){if(!qm.open)return;if(qm.sub!=null)qsCollapse();else qmClose()}
function paintMenuGlyph(){const g=$("menuGlyph");if(!g)return;const h=BS.padui.showPad()?BS.padui.glyph("☰"):'<svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M4 7h16M4 12h16M4 17h16"/></svg>';if(g.dataset.h!==h){g.dataset.h=h;g.innerHTML=h}}
$("menuBtn").addEventListener("click",e=>{e.stopPropagation();BS.padui.setInput("pointer");qm.open?qmClose():qmOpen()});
addEventListener("keydown",e=>{if(!qm.open||(window.BS_TOUR&&BS_TOUR.on()))return;if(S.mode!=="browse"&&S.mode!=="details"){qmClose(true);return} const k=e.key;const eat=()=>{e.preventDefault();e.stopImmediatePropagation()};BS.padui.setInput("kbd");
  if(k==="ArrowLeft"||k==="ArrowRight"){eat();qmSide(k==="ArrowRight"?1:-1)}else if(k==="ArrowDown"||k==="ArrowUp"){eat();qmMove(k==="ArrowDown"?1:-1)}
  else if(k==="Enter"||k===" "){eat();if(!e.repeat)qmPick()}else if(k==="Escape"||k==="Backspace"){eat();qmBack()}else if(k==="Tab"){eat();qmClose()}else if(k==="PageUp"||k==="PageDown"){eat();qsThemeStep(k==="PageDown"?1:-1)} else if(k.length===1||/^F\d/.test(k)||/^(PageUp|PageDown|Home|End)$/.test(k))qmClose()},true);
addEventListener("keyup",e=>{if(e.key==="Enter"||e.key===" ")qsHoldStop()},true);
addEventListener("pointerup",()=>{if(S.qsHr)qsHoldStop()},true);
addEventListener("pointercancel",()=>{if(S.qsHr)qsHoldStop()},true);
S.qmEatClick=0;;
addEventListener("pointerdown",e=>{if(qm.open&&!e.target.closest("#quickMenu,#menuBtn,#toast,#bsTour")){S.qmEatClick=performance.now();qmClose()}},true);
addEventListener("click",e=>{if(S.qmEatClick&&performance.now()-S.qmEatClick<600){S.qmEatClick=0;e.stopImmediatePropagation();e.preventDefault()}},true);
function custSwitchText(){const el=$("czSwitch");if(el)el.textContent=(BS.padui.showPad()?`${BS.padui.padWord("L1")} / ${BS.padui.padWord("R1")}`:"Q / E")+" switch system."}
function custStep(d){S.czPick=null;const i=BS.ach.THEME_IDS.findIndex(x=>x[0]===S.custSel),n=BS.ach.THEME_IDS.length;S.custSel=BS.ach.THEME_IDS[((i<0?0:i)+d+n)%n][0];play_("tick",{dir:d});BS.customize.renderCustomize();const f=$("setRows").querySelector(".cz-tab.on");if(f){BS.overlays.padSet($("customize"),f);BS.gamepad.revealIn(f)}}
function openCustomize(){if(S.mode!=="browse"&&S.mode!=="details")return;BS.notes.closeDetails(true);S.mode="customize";BS.customize.renderCustomize();app.classList.add("settings-open");$("customize").setAttribute("aria-hidden","false");BS.audio.sfx.flip();const c=$("setRows").querySelector(".cz-tab.on")||$("setClose");setTimeout(()=>BS.overlays.padSet($("customize"),c),60)}
function closeCustomize(){if(S.mode!=="customize")return;S.czPick=null;BS.overlays.padSet($("customize"),null);S.mode="browse";app.classList.remove("settings-open");$("customize").setAttribute("aria-hidden","true")}
const toggleCustomize=()=>S.mode==="customize"?closeCustomize():openCustomize();
BS.qm={ARTC,QM_BGS,QM_BOOTS,QM_INTROS,QM_MUSIC,QM_MVOL,QM_SOUNDS,QM_THEMES,QS_I,QS_PLUS,QS_SW,addCan,addFromDetails,addLines,addOwn,addPick,addTargets,artStudioFor,bsF11,closeCustomize,custStep,custSwitchText,holdsCancel,openCustomize,paintMenuGlyph,qm,qmBack,qmClose,qmHow,qmMove,qmOpen,qmPick,qmPrewarm,qmSave,qmSide,qsAch,qsAchNone,qsAct,qsAndroidOrder,qsBuild,qsBump,qsChoose,qsChooseArt,qsCollapse,qsCzShelf,qsCzVal,qsEsc,qsFill,qsFocusEl,qsFreshSoon,qsGame,qsHints,qsHoldStart,qsHoldStop,qsKeepInView,qsLeaves,qsMoveH,qsMoveV,qsMvolNow,qsName,qsPaint,qsPick,qsPos,qsPreview,qsRender,qsRenderGame,qsRows,qsScr,qsScrOn,qsSig,qsSndNow,qsSoft,qsSoundsSync,qsSwatch,qsThemeKeep,qsThemeNow,qsThemeStep,qsThemeTiles,qsTintNow,qsUi,qsUnpreview,qsUpdCheck,qsUpdVal,raPrefetch,toggleCustomize};
})();
