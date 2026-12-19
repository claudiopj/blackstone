(function(){
"use strict";
const BS=window.BS,S=BS.S;
const {$,ANDROID,ON_ANDROID,cur,fmtDate,fmtSize,isGame,reduced,save,shelfFor,stOf,track}=BS.core;
S.shelfMovedAt=-1e9;;
window.BS_BUSY=()=>performance.now()-S.shelfMovedAt<1500;
window.BS_SLIDING=()=>performance.now()-S.shelfMovedAt<650;
function go(i){const n=S.slots.length;i=Math.max(0,Math.min(n-1,i));if(i===S.sel)return false;S.shelfMovedAt=performance.now();BS.theme.fxHold();const dir=i>S.sel?1:-1;const prev=S.slots[S.sel];if(prev)prev.box.classList.remove("free");S.sel=i;S.flipped=false;S.spin=0;S.spinT=0;cancelAnimationFrame(S.spinRaf);S.spinRaf=0;BS.shelf.layout();BS.audio.sfx.tick(dir);if(ANDROID){clearTimeout(go.saveT);go.saveT=setTimeout(save,700)}else save();return true}
if(ANDROID)addEventListener("visibilitychange",()=>{if(document.hidden&&go.saveT){clearTimeout(go.saveT);go.saveT=0;save()}});
const move=d=>{if(S.mode!=="browse"&&S.mode!=="details")return;if(!go(S.sel+d)&&d)bump(d)};
function bump(d){const s=S.slots[S.sel];if(!s)return;s.box.style.transform=`translateX(${d*10}px) rotateY(${(S.flipped?180:0)+S.spin}deg)`;setTimeout(BS.artcache.applyRotation,120)}
const skip=d=>{if(S.mode==="browse")go(S.sel+d*5)};
function letter(dir){
  if(S.mode!=="browse"||!cur()||!cur().items.length)return;const gs=cur().items;

  const L=g=>!isGame(g)?"•":cur().kind==="home"?(/[A-Z]/i.test(g.title[0]||"")?g.title[0].toUpperCase():"#"):BS.library.groupOf(g)||"#";
  const starts=[];gs.forEach((g,i)=>{if(i===0||L(g)!==L(gs[i-1]))starts.push(i)});if(starts.length<2)return;
  let k=0;starts.forEach((st,j)=>{if(st<=S.sel)k=j});
  let target;if(dir>0)target=starts[(k+1)%starts.length];else target=starts[S.sel>starts[k]?k:(k-1+starts.length)%starts.length];
  go(target);const f=$("letterFlash"),lab=L(gs[S.sel]);f.textContent=lab;f.classList.toggle("long",lab.length>2);
  if(S.letterAnim)S.letterAnim.cancel();if(!reduced())S.letterAnim=f.animate([{opacity:0,transform:"translate(-50%,-50%) scale(.8)"},{opacity:.95,transform:"translate(-50%,-50%) scale(1)",offset:.15},{opacity:0,transform:"translate(-50%,-50%) scale(1.08)"}],{duration:900,easing:"ease-out"});
}
function flip(){if(S.mode!=="browse"&&S.mode!=="details")return;BS.artcache.ensureBack();S.flipped=!S.flipped;S.spin=0;S.spinT=0;cancelAnimationFrame(S.spinRaf);S.spinRaf=0;const b=S.slots[S.sel];if(b)b.box.classList.remove("free");BS.artcache.applyRotation();BS.audio.sfx.flip();const s=S.slots[S.sel];if(s){s.el.classList.remove("landed");clearTimeout(S.landT);S.landT=setTimeout(()=>s.el.classList.add("landed"),420)}}
function placePill(remeasure){const t=$("tabs"),pill=t.querySelector(".tab-pill"),on=t.querySelector(".tab.on");if(remeasure)S.tabGeo=null;if(!pill||!on){if(pill)pill.style.opacity="0";return}
  if(ON_ANDROID&&t.classList.contains("tabs-x"))return placeStrip(t,pill,on);
  const x=on.offsetLeft,w=on.offsetWidth,h=on.offsetHeight,[l,m,r]=pill.children;
  pill.style.opacity="";pill.style.height=h+"px";pill.style.top=on.offsetTop+"px";pill.style.setProperty("--ph",h+"px");
  l.style.transform=`translateX(${x}px)`;r.style.transform=`translateX(${x+w-h}px)`;m.style.transform=`translateX(${x+h/2}px) scaleX(${Math.max(0,(w-h)/100)})`


  if(t.scrollWidth>t.clientWidth+1){const prev=on.previousElementSibling,next=on.nextElementSibling,lo=prev&&prev.classList.contains("tab")?prev.offsetLeft:0,hi=next&&next.classList.contains("tab")?next.offsetLeft+next.offsetWidth:t.scrollWidth,cw=t.clientWidth,sl=t.scrollLeft;
    let to=sl;if(lo<sl)to=lo;else if(hi>sl+cw)to=hi-cw;if(w>=cw||x<to||x+w>to+cw)to=x+w/2-cw/2;
    to=Math.max(0,Math.min(t.scrollWidth-cw,to));if(Math.abs(to-sl)>1)t.scrollTo({left:to,behavior:t.classList.contains("still")||reduced()?"auto":"smooth"})}
  tabEdges()}
function measureTabs(t){const strip=t.querySelector(".tab-strip"),bs=[...strip.querySelectorAll(".tab")],cs=getComputedStyle(t);
  const cw=t.clientWidth-parseFloat(cs.paddingLeft)-parseFloat(cs.paddingRight);
  S.tabGeo={cw,sw:strip.scrollWidth,tabs:bs.map(b=>({x:b.offsetLeft,w:b.offsetWidth,h:b.offsetHeight,y:b.offsetTop}))};return S.tabGeo}
function stripTo(t,off,still){const G=S.tabGeo;if(!G)return;S.tabOff=Math.max(0,Math.min(Math.max(0,G.sw-G.cw),off));const s=t.querySelector(".tab-strip");
  if(s){s.classList.toggle("still",!!still);s.style.transform=`translate3d(${-S.tabOff}px,0,0)`}
  const over=G.sw>G.cw+1;t.classList.toggle("more-l",over&&S.tabOff>2);t.classList.toggle("more-r",over&&S.tabOff<G.sw-G.cw-2)}
function placeStrip(t,pill,on){const G=S.tabGeo||measureTabs(t),i=[...t.querySelectorAll(".tab")].indexOf(on),g=G.tabs[i];if(!g)return;
  const{x,w,h}=g,[l,m,r]=pill.children;
  pill.style.opacity="";pill.style.height=h+"px";pill.style.top=g.y+"px";pill.style.setProperty("--ph",h+"px");
  l.style.transform=`translateX(${x}px)`;r.style.transform=`translateX(${x+w-h}px)`;m.style.transform=`translateX(${x+h/2}px) scaleX(${Math.max(0,(w-h)/100)})`;
  stripTo(t,x+w/2-G.cw/2,t.classList.contains("still")||reduced())}
if(ON_ANDROID){const t=$("tabs");t.setAttribute("data-hswipe","");let x0=0,o0=0,id=-1,moved=false;
  t.addEventListener("pointerdown",e=>{if(!t.classList.contains("tabs-x"))return;id=e.pointerId;x0=e.clientX;o0=S.tabOff;moved=false;S.tabDragged=false});
  t.addEventListener("pointermove",e=>{if(e.pointerId!==id)return;const dx=e.clientX-x0;if(!moved&&Math.abs(dx)<10)return;
    if(!moved){moved=true;S.tabDragged=true;try{t.setPointerCapture(id)}catch{}}if(!S.tabGeo)measureTabs(t);stripTo(t,o0-dx,true)});
  const end=e=>{if(e.pointerId!==id)return;id=-1;if(moved)setTimeout(()=>{S.tabDragged=false},0)};
  t.addEventListener("pointerup",end);t.addEventListener("pointercancel",end)}
function tabEdges(){if(ON_ANDROID&&$("tabs").classList.contains("tabs-x"))return;const t=$("tabs"),over=t.scrollWidth>t.clientWidth+1;t.classList.toggle("more-l",over&&t.scrollLeft>2);t.classList.toggle("more-r",over&&t.scrollLeft<t.scrollWidth-t.clientWidth-2)}
$("tabs").addEventListener("scroll",tabEdges,{passive:true});
if(window.ResizeObserver){let rw=0;new ResizeObserver(e=>{const w=Math.round(e[0].contentRect.width);if(w!==rw){rw=w;placePill(true)}}).observe($("tabs"))}
addEventListener("resize",()=>{const t=$("tabs");t.classList.add("still");placePill(true);requestAnimationFrame(()=>t.classList.remove("still"))});
if(document.fonts&&document.fonts.ready)document.fonts.ready.then(()=>{const t=$("tabs");t.classList.add("still");placePill(true);requestAnimationFrame(()=>t.classList.remove("still"))});
S.brandT=0;;
function brandOut(dir){const b=$("brand");if(!b)return;clearTimeout(S.brandT);b.classList.remove("in-l","in-r");b.classList.add(dir>0?"out-l":"out-r")}
function brandIn(dir){const b=$("brand");if(!b)return;const img=$("sysLogo");const go=()=>{b.classList.remove("out-l","out-r");b.classList.add(dir>0?"in-r":"in-l");void b.offsetWidth;b.classList.remove("in-r","in-l")};
  clearTimeout(S.brandT);if(img.hidden||!img.dataset.for){go();return}const t0=performance.now();const wait=()=>{if(img.dataset.ready===img.dataset.for||performance.now()-t0>600)go();else S.brandT=setTimeout(wait,30)};wait()}
S.pendingSys=-1;
S.sysT=0;;
const sysBusy=()=>S.pendingSys>=0;
const sysStep=d=>setSystem((S.pendingSys>=0?S.pendingSys:S.sysIdx)+d);
function setSystem(i){
  if(!S.shelves.length)return;const from=S.pendingSys>=0?S.pendingSys:S.sysIdx;i=(i+S.shelves.length)%S.shelves.length;if(i===from||(S.mode!=="browse"&&S.mode!=="details"))return;
  const dir=((i-from+S.shelves.length)%S.shelves.length)<=S.shelves.length/2?1:-1;S.pendingSys=i;const target=S.shelves[i];
  BS.notes.closeDetails(true);BS.audio.tuneTo(S.shelves[i]);if(window.Sound&&Sound.theme==="melody")Sound.nextSong("shelf");BS.audio.sfx.sys(dir);track.classList.add("swap");brandOut(dir);$("tabs").querySelectorAll(".tab").forEach((b,k)=>b.classList.toggle("on",k===i));placePill();
  prefetchShelf(S.shelves[i]);const gen=++S.swapGen;


  clearTimeout(S.sysT);S.sysT=setTimeout(async()=>{

    const t=S.pendingSys>=0&&S.shelves[S.pendingSys]===target?S.pendingSys:S.shelves.indexOf(target);S.pendingSys=-1;
    try{
      if(t<0||(S.mode!=="browse"&&S.mode!=="details")){BS.tabs.renderTabs();brandIn(dir);return}
      S.sysIdx=t;S.shelfMovedAt=performance.now();BS.theme.fxHold();if(S.shelves[t]===BS.library.HOME)BS.home.reRandomHome();S.sel=Math.max(0,S.shelves[t].items.findIndex(isGame));S.flipped=false;S.spin=0;S.spinT=0;cancelAnimationFrame(S.spinRaf);S.spinRaf=0;BS.shelf.build();brandIn(dir);save();BS.customize.preloadModel();BS.ach.raShelfLoad();BS.audio.tuneTo(cur());BS.audio.ambient(true);BS.audio.rumble(0,.25,60);
      await coversReady(260);
    }catch(e){console.warn("shelf switch",e)}
    finally{if(gen===S.swapGen&&S.pendingSys<0)requestAnimationFrame(()=>track.classList.remove("swap"))}
  },310);
}
S.swapGen=0;
S.prefetched=[];;
function prefetchShelf(sh){
  try{const start=Math.max(0,sh.items.findIndex(isGame)),h=S.bh*S.OS;S.prefetched=[];
    for(let k=Math.max(0,start-5);k<Math.min(sh.items.length,start+6);k++){const g=sh.items[k];const u=g&&g.art&&g.art.front;if(!u)continue;const im=new Image();im.decoding="async";im.src=BS.art.thumb(u,h);im.decode().catch(()=>{});S.prefetched.push(im)}
  }catch(e){}
}
function coversReady(ms){
  const near=S.slots.filter(s=>s.el&&Math.abs(s.i-S.sel)<=4);
  for(let k=S.coverQ.length-1;k>=0;k--){const q=S.coverQ[k];if(Math.abs(q.s.i-S.sel)<=4){S.coverQ.splice(k,1);if(q.s.el)BS.artcache.setFront(q.s,q.g,Covers.frontAsync(stOf(q.g),q.g))}}
  const decoded=()=>Promise.all(near.map(s=>s.img).filter(im=>im&&im.getAttribute("src")).map(im=>im.decode().catch(()=>{})));
  return Promise.race([Promise.all(near.map(s=>s.coverP)).then(decoded),BS.pickers.wait(ms)]);
}
function infoRows(g){
  const s=shelfFor(g);
  if(g.kind==="emulator")return [["Emulator",s.emulatorName],["Program",s.emulator||"Not set"]];
  if(g.kind==="setup")return [["Games found","None yet"],["Fix it in","Settings → "+s.name]];
  if(g.kind==="random")return [...(g.pick?[["Picked",g.pick.game.title],["Shelf",(g.pick.sh||S.shelves[g.pick.shelf]).name]]:[]),["Picks from",BS.shuffle.shuffleAll()?"Every shelf":"This shelf"],["Change or turn off","Settings → Shelf → Surprise me"]];
  if(g.kind==="app")return [["Type","Streaming app"],["Program",g.path],["Returns","When you close the app"]];
  if(g.kind==="steam"){const si=g.info||{};return [...(si.release||si.year?[["Released",fmtRelease(si.release,si.year)]]:[]),...(si.dev?[["Developer",si.dev]]:[]),...(si.pub&&si.pub!==si.dev?[["Publisher",si.pub]]:[]),...(si.genres?[["Genre",si.genres.replace(/;/g,", ")]]:[]),...(si.metacritic?[["Metacritic",si.metacritic+" / 100"]]:[]),["Playtime",g.minutes?`${(g.minutes/60).toFixed(1)} hours`:"Not played yet"],["Last played",fmtDate(g.lastPlayed)],["Install size",fmtSize(g.sizeBytes)],["Steam ID",g.appid]];}
  const i=g.info||{};const rows=[];
  if(i.release||i.year)rows.push(["Released",fmtRelease(i.release,i.year)]);
  if(i.dev)rows.push(["Developer",i.dev]);if(i.pub&&i.pub!==i.dev)rows.push(["Publisher",i.pub]);
  if(i.genres)rows.push(["Genre",i.genres.replace(/;/g,", ")]);
  if(i.players)rows.push(["Players",i.players+(i.coop==="true"?" (co-op)":"")]);
  if(i.esrb)rows.push(["Rating",i.esrb.replace(/ - .*$/,"")]);
  if(i.rating)rows.push(["Community score",i.rating+" / 5"]);
  rows.push(["Region",g.region||"Unknown"],["File",(g.ext||"").toUpperCase()+" · "+fmtSize(g.sizeBytes)+(g.discs&&g.discs.length>1?" · "+g.discs.length+" discs":"")],["Emulator",s.emulatorName]);
  return rows;
}
function fmtRelease(r,y){if(r){const d=new Date(r);if(!isNaN(d))return d.toLocaleDateString(undefined,{year:"numeric",month:"long",day:"numeric"})}return y||""}
function descFor(g){
  const s=cur();
  if((g.kind==="rom"||g.kind==="steam")&&g.info&&g.info.overview)return g.info.overview;
  if(g.kind==="random")return `Spins through your games and lands on one at random. ${BS.padui.showPad()?BS.padui.padWord("L3")+" (press the left stick)":"R"} does the same from anywhere.`;
  if(g.kind==="setup"&&g.addGames)return "Puts more games on the Custom shelf: several programs at once, a whole folder of games, or your Playnite library.";
  if(g.kind==="setup")return `No games found for ${s.name} yet. Opens its page in Settings, where you can pick the folder your games are in.`;
  if(g.kind==="emulator")return `Opens ${s.emulatorName} on its own so you can change controllers, graphics and other settings. Close it to come back here.`;
  if(g.kind==="app")return `Opens ${g.title}. Close it to come back to the shelf.`;
  if(g.kind==="steam")return BS.shuffle.PC_HOW[g.source]||"Starts through Steam, so updates, cloud saves and the Steam overlay work as usual.";
  return g.kind==="rom"?"":`Opens ${g.title}.`;
}
function logoGlow(im,wrap){try{
  if(!im||!wrap||!im.naturalWidth)return;
  const c=document.createElement("canvas");c.width=24;c.height=24;
  const x=c.getContext("2d",{willReadFrequently:true});x.drawImage(im,0,0,24,24);
  const d=x.getImageData(0,0,24,24).data;let r=0,g=0,b=0,n=0;
  for(let i=0;i<d.length;i+=4){if(d[i+3]<64)continue;r+=d[i];g+=d[i+1];b+=d[i+2];n++}
  if(!n)return;r/=n;g/=n;b/=n;
  const lum=(r*.3+g*.59+b*.11)/255,k=lum<.45?1.9:1.25;
  const R=Math.min(255,Math.round(r*k)),G=Math.min(255,Math.round(g*k)),B=Math.min(255,Math.round(b*k));
  wrap.style.setProperty("--glow",`rgba(${R},${G},${B},.85)`);
  wrap.style.setProperty("--glow-soft",`rgba(${R},${G},${B},.55)`);
  wrap.style.setProperty("--glow-faint",`rgba(${R},${G},${B},.22)`);
}catch{}}
BS.nav={brandIn,brandOut,bump,coversReady,descFor,flip,fmtRelease,go,infoRows,letter,logoGlow,measureTabs,move,placePill,placeStrip,prefetchShelf,setSystem,skip,stripTo,sysBusy,sysStep,tabEdges};
})();
