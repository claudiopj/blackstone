(function(){
"use strict";
const BS=window.BS,S=BS.S;
const {STYLE,api,app,cur,curGame,isGame,play_,rawItem}=BS.core;
S.dragDepth=0;;
addEventListener("dragenter",e=>{if(!e.dataTransfer||![...e.dataTransfer.types].includes("Files")||!cur())return;S.dragDepth++;app.classList.add("dragging")});
addEventListener("dragleave",()=>{S.dragDepth=Math.max(0,S.dragDepth-1);if(!S.dragDepth)app.classList.remove("dragging")});
addEventListener("dragover",e=>e.preventDefault());
addEventListener("drop",async e=>{e.preventDefault();S.dragDepth=0;app.classList.remove("dragging");const f=e.dataTransfer&&e.dataTransfer.files[0];const s=cur();if(!f||!s)return;
  const p=api.pathForFile(f);if(!p){BS.overlays.toast("Couldn't read that file");return}
  const kind=f.type.startsWith("image/")?"logo":f.type.startsWith("video/")?"boot":null;
  if(!kind){BS.overlays.toast("Use an image (PNG, SVG, WebP) or a video (MP4, WebM)");return}
  if(kind==="boot"&&s.kind!=="console"){BS.overlays.toast("Boot animations are for console shelves");return}
  try{await api.setTheme(s.id,kind,p);BS.overlays.toast(kind==="logo"?`Logo set for ${s.name}`:`Boot video set for ${s.name}`);BS.ach.reloadThemes()}catch(err){BS.overlays.toast(err.message)}});
const SHAPES={
  tri:`<svg viewBox="0 0 16 16"><path d="M8 2.5 14 13H2z" fill="none" stroke="var(--tri)" stroke-width="2" stroke-linejoin="round"/></svg>`,
  sq:`<svg viewBox="0 0 16 16"><rect x="3" y="3" width="10" height="10" fill="none" stroke="var(--sq)" stroke-width="2" rx="1"/></svg>`,
  x:`<svg viewBox="0 0 16 16"><path d="M3.5 3.5l9 9M12.5 3.5l-9 9" stroke="var(--cross)" stroke-width="2.2" stroke-linecap="round"/></svg>`,
  o:`<svg viewBox="0 0 16 16"><circle cx="8" cy="8" r="5" fill="none" stroke="var(--circ)" stroke-width="2"/></svg>`
};
S.shuffling=false;;
const shuffleAll=()=>!(S.cfgInfo&&S.cfgInfo.config.ui.shuffleAll===false);
const PC_SRC={epic:"Epic Games",quiver:"Quiver",custom:"PC PORTS & RECOMPS",gog:"GOG",ubisoft:"Ubisoft",ea:"EA",xbox:"Xbox"},PC_HOW={epic:"Starts through the Epic Games Launcher, so its sign-in, cloud saves and overlay work as usual.",quiver:"Installed with Quiver Launcher. Blackstone starts it from its own folder; updates stay in Quiver.",custom:"Added by you in Settings → Custom games. Blackstone starts it from its own folder.",
  gog:"Installed with GOG Galaxy. GOG games have no copy protection: Blackstone starts it itself; updates stay in GOG Galaxy.",ubisoft:"Starts through Ubisoft Connect, so its sign-in and cloud saves work as usual.",ea:"Starts through the EA app, so its sign-in and cloud saves work as usual.",xbox:"An Xbox app game (Game Pass included). It starts like any Xbox app game, signed in with your Microsoft account."};
const PC_EXT={epic:"Epic Games Launcher",ubisoft:"Ubisoft Connect",ea:"EA app",xbox:"Xbox app"};
function flick(el){if(!el)return;el.classList.remove("flick");void el.offsetWidth;el.classList.add("flick");setTimeout(()=>el.classList.remove("flick"),520)}
const coverOf=(sh,g)=>(g.art&&g.art.front)||Covers.front(STYLE[sh.id]||STYLE.media,g);
const preload=url=>new Promise(r=>{const im=new Image();im.onload=()=>{if(im.decode)im.decode().then(r,r);else r()};im.onerror=()=>r();im.src=url;setTimeout(r,900)});
const coverAsync=(sh,g)=>(g.art&&g.art.front)?Promise.resolve(g.art.front):Covers.frontAsync(STYLE[sh.id]||STYLE.media,g).catch(()=>coverOf(sh,g));
async function shuffle(){
  if(S.mode!=="browse"||S.shuffling||BS.nav.sysBusy()||!S.shelves.length)return;
  const sh=cur(),ri=sh.items.findIndex(g=>g.kind==="random");if(ri<0){BS.overlays.toast("Nothing to shuffle on this shelf");return}
  if(S.sel!==ri)BS.nav.go(ri);
  const tileG=sh.items[ri];
  const pool=[];const skip=BS.library.surpriseSkip();const srcs=shuffleAll()?S.shelves.map((x,i)=>i).filter(i=>S.shelves[i]!==BS.library.HOME&&!S.shelves[i].col&&!skip.has(S.shelves[i].id)):[S.sysIdx];
  srcs.forEach(i=>S.shelves[i].items.forEach((g,j)=>{if(isGame(g))pool.push({shelf:i,sh:S.shelves[i],index:j,game:g})}));
  if(!pool.length)return;
  const rnd=n=>Math.floor(Math.random()*n);
  const target=pool[rnd(pool.length)];


  const realArt=pool.filter(e=>e.game.art&&e.game.art.front),fill=realArt.length>=3?realArt:pool;
  const K=Math.min(24,Math.max(10,fill.length+6));const reel=[];let last=null;
  for(let i=0;i<K-1;i++){let e=fill[rnd(fill.length)];if(fill.length>1&&e===last)e=fill[(fill.indexOf(e)+1)%fill.length];reel.push(e);last=e}
  reel.push(target);
  const U=[],face=i=>U[i]||(U[i]=coverAsync(reel[i].sh,reel[i].game).then(u=>preload(u).then(()=>u)));
  S.shuffling=true;app.classList.add("shuffling");BS.notes.closeDetails(true);BS.audio.rumble(.15,.35,120);
  clearTimeout(tileG.revealT);if(tileG.revealed&&S.slots[ri]&&S.slots[ri].el)reveal(S.slots[ri],tileG,tileG.pick,false);
  const alive=()=>S.mode==="browse"&&S.shuffling&&S.slots[ri]&&S.slots[ri].el&&cur()===sh;
  let rolled=null,landed=false;
  try{
    if(fill!==realArt)while(performance.now()-S.shelfMovedAt<600&&alive())await BS.pickers.wait(60);
    await Promise.all(reel.slice(0,8).map((e,i)=>face(i)));
    const tile=S.slots[ri];if(!alive())return;
    tile.el.classList.add("rolling");rolled=tile;
    for(let i=0;i<reel.length&&alive();i++){
      const t=i/(reel.length-1),u=await face(i);if(!alive())break;
      tile.img.src=u;flick(tile.el);play_("tick",{dir:1});
      if(i+6<reel.length)face(i+6);
      await BS.pickers.wait(90+Math.pow(t,2.6)*620);
    }
    if(!alive())return;
    tile.el.classList.remove("rolling");

    landed=true;tileG.pick=target;reveal(tile,tileG,target,true);
    clearTimeout(tileG.revealT);tileG.revealT=setTimeout(()=>{if(tileG.pick===target&&S.slots[ri]===tile&&tile.el){tile.el.classList.add("unreveal");setTimeout(()=>{if(tile.el){reveal(tile,tileG,target,false);tile.el.classList.remove("unreveal")}else tileG.revealed=false; tileG.pick=null;BS.shelfinfo.updateInfo()},380)}},14000);
    tile.el.classList.remove("holo");void tile.el.offsetWidth;tile.el.classList.add("holo");setTimeout(()=>tile.el.classList.remove("holo"),3200);
    play_("unlock");BS.audio.rumble(.9,.6,320);setTimeout(()=>BS.audio.rumble(.3,.6,180),380);
    BS.shelfinfo.updateInfo();
  }finally{S.shuffling=false;app.classList.remove("shuffling");const tile=S.slots[ri];if(tile&&tile.el&&cur()===sh)tile.el.classList.remove("rolling");
    if(rolled&&!landed){if(rolled.el)rolled.el.classList.remove("rolling");if(rolled.img&&!tileG.revealed)rolled.img.src=tileG.art.front}}
}
function reveal(tile,tileG,pk,on){
  const g=on?pk.game:tileG,sh=on?(pk.sh||S.shelves[pk.shelf]):cur(),style=STYLE[sh.id]||STYLE.media;
  tileG.revealed=on;
  tile.img.src=on?coverOf(sh,g):tileG.art.front;
  tile.el.querySelectorAll(".spine-title").forEach(t=>t.textContent=g.title);
  tile.el.querySelectorAll(".spine-band").forEach(b=>{b.style.background=style.spineBand.bg;b.style.color=style.spineBand.fg;b.textContent=style.spineBand.label});
  tile.el.querySelectorAll(".spine-img").forEach(x=>x.remove());
  if(on&&g.art&&g.art.spine)tile.el.querySelectorAll(".f-left,.f-right").forEach(face=>{const sp=new Image();sp.className="spine-img";sp.alt="";sp.draggable=false;sp.src=g.art.spine;sp.onerror=()=>sp.remove();face.appendChild(sp)});
  tile.back.innerHTML="";tile.backDrawn=false;if(rawItem()===tileG)BS.artcache.ensureBack();
  BS.shelfinfo.updateInfo();
}
async function playPick(tileG){
  const pk=tileG.pick;if(!pk)return;
  const si=pk.sh?S.shelves.indexOf(pk.sh):pk.shelf;if(si<0)return;
  if(si!==S.sysIdx){BS.nav.setSystem(si);await BS.pickers.wait(360)}
  if(S.mode!=="browse")return;
  const j=cur().items.indexOf(pk.game);
  if(j<0){BS.launch.launchNow(pk.game);return}
  BS.nav.go(j);await BS.pickers.wait(600);if(S.mode==="browse"&&curGame()===pk.game)BS.play.play();
}
S.compPlay=null;;
function companionPlay(p){if(!p||typeof p!=="object")return;S.compPlay={p,until:performance.now()+20000};companionStep()}
function companionStep(){const c=S.compPlay;if(!c)return;if(performance.now()>c.until){S.compPlay=null;BS.overlays.toast("Couldn't start the game from the phone: Blackstone was busy");return}
  const again=ms=>setTimeout(()=>{if(S.compPlay===c)companionStep()},ms);
  if(S.mode==="launch"&&(S.runningKind==="steam"||S.runningKind==="error")&&!S.returnPrep){BS.launch.endLaunch();return again(300)}
  if(S.mode==="launch"||S.mode==="boot"||S.mode==="homemenu"||BS.nav.sysBusy()||S.returnPrep||app.classList.contains("returning"))return again(300);
  if(S.mode==="setup"){if(window.Settings&&Settings.isOpen&&Settings.isOpen())Settings.close();else if(window.Setup)Setup.close();return again(450)}
  if(S.mode==="museum"){BS.museumUi.closeMuseum();return again(500)}if(S.mode==="inspect"){BS.inspect.closeInspect();return again(400)}
  if(S.mode==="sort"){BS.home.closeSort();return again(200)}if(S.mode==="achv"){BS.ach.closeAchievements();return again(200)}if(S.mode==="customize"){BS.qm.closeCustomize();return again(300)}
  if(S.mode==="note"){BS.notes.noteClose();return again(300)}
  if(window.BS_TOUR&&BS_TOUR.on()){BS_TOUR.end();return again(400)}
  if(window.BS_FIND&&BS_FIND.isOpen()){BS_FIND.close();return again(200)}
  if(S.mode==="build"){BS.pickers.bpDone(null);return again(300)}if(S.mode==="cover"){BS.pickers.cpDone();return again(300)}
  if(BS.qm.qm.open)BS.qm.qmClose(true);
  const si=S.shelves.findIndex(s=>s.id===c.p.shelf),sh=S.shelves[si],has=L=>(L||[]).find(x=>x&&x.id===c.p.id),g=sh&&(has(sh.items)||has(sh.games));S.compPlay=null;
  if(!g){BS.overlays.toast(`${c.p.title||"That game"} isn't on the shelf right now`);return}
  if(S.mode==="details")BS.notes.closeDetails(true);
  BS.padui.setInput("pad");playPick({pick:{shelf:si,game:g}})}
BS.shuffle={PC_EXT,PC_HOW,PC_SRC,SHAPES,companionPlay,companionStep,coverAsync,coverOf,flick,playPick,preload,reveal,shuffle,shuffleAll};
})();
