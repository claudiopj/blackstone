(function(){
"use strict";
const BS=window.BS,S=BS.S;
const {$,cur,curGame,emptyShelf,fmtSize,rawItem,reduced,shelfFor,st}=BS.core;
function metaFor(g){
  const s=shelfFor(g);
  if(cur()===BS.library.HOME)return BS.home.homeLine(g);
  if(g.kind==="emulator")return ["Emulator","Open settings"];
  if(g.kind==="setup"&&g.addGames)return ["Add games",`${BS.padui.okWord()} adds several at once, a whole folder, or your Playnite library`];
  if(g.kind==="setup")return [`No ${s?s.name+" ":""}games yet`,`${BS.padui.okWord()} opens ${s?s.name:"its"} settings to add a games folder`];
  if(g.kind==="random")return g.pick?["Surprise pick",(g.pick.sh||S.shelves[g.pick.shelf]).name,BS.padui.rerollWord()]:["Shuffle","Lands on a random game"];
  if(g.kind==="app")return ["Streaming app"];
  if(g.kind==="steam")return [BS.shuffle.PC_SRC[g.source]||"Steam",g.minutes?`${(g.minutes/60).toFixed(1)} h played`:"Not played yet"];
  const r=BS.ach.raFor(g);
  return [g.region,g.ext&&g.ext.toUpperCase(),fmtSize(g.sizeBytes),g.discs&&g.discs.length>1?`${g.discs.length} discs`:"",BS.reader.hasManual(g)?"Manual":"",r?(r.mastered==="mastered"?"★ Mastered":`★ ${r.earned}/${r.total}`):""].filter(Boolean);
}
function updateInfo(){BS.preview.pvBackSchedule();
  BS.bridge.bsSelectSoon();
  const g=curGame(),info=$("info");
  if(!g){const es=emptyShelf();$("gTitle").textContent=S.filterBy&&S.filterBy!=="all"?"No games match this filter":"No games here yet";$("gMeta").innerHTML=S.filterBy&&S.filterBy!=="all"?`<span>${BS.padui.showPad()?"Hold "+BS.padui.padWord("menu"):"Press G"} to change the filter</span>`:"";
    if(es&&!(S.filterBy&&S.filterBy!=="all")){const b=document.createElement("button");b.type="button";b.className="empty-set";b.textContent=es.kind==="steam"?`Press ${BS.padui.okWord()} to open Steam settings`:`Press ${BS.padui.okWord()} to open ${es.name} settings and add a games folder`;b.addEventListener("click",()=>BS.play.play());$("gMeta").appendChild(b)}
    BS.padui.renderHints();return}
  {const tEl=$("gTitle"),logoU=(g.art&&g.art.logo)||(g.info&&g.info.logo)||"";
    if(logoU){let wrap=tEl.querySelector(".gl-wrap"),im=wrap&&wrap.querySelector("img.gl-title");
      if(!wrap){tEl.textContent="";wrap=document.createElement("span");wrap.className="gl-wrap";tEl.append(wrap)}
      if(!im){im=document.createElement("img");im.className="gl-title";im.alt=g.title;im.decoding="async";wrap.append(im)}
      im.dataset.for=logoU;im.onload=()=>BS.nav.logoGlow(im,wrap);
      const fallback=()=>{if(im.dataset.for!==logoU)return;if(wrap)wrap.remove();tEl.textContent=g.title};
      im.onerror=fallback;
      if(typeof BS.tabs.cleanLogo==="function")BS.tabs.cleanLogo(logoU).then(r=>{if(im.dataset.for!==logoU)return;if(r&&r.url){im.src=r.url;im.classList.toggle("dark-logo",!!r.dark);im.hidden=false}else fallback()}).catch(fallback);
      else im.src=logoU;
    }else{const w=tEl.querySelector(".gl-wrap");if(w)w.remove();tEl.textContent=g.title}}
  const raw=rawItem(),meta=raw&&raw!==g?["Surprise pick · "+(raw.pick.sh||S.shelves[raw.pick.shelf]).name,...metaFor(g).slice(0,2),BS.padui.rerollWord()]:metaFor(g);
  const m=$("gMeta");m.innerHTML="";meta.forEach(t=>{const sp=document.createElement("span");sp.textContent=t;m.appendChild(sp)});m.hidden=true;
  const rise=[{opacity:0,transform:"translateY(8px)"},{opacity:1,transform:"none"}],ro={duration:450,easing:"cubic-bezier(.22,.9,.25,1)"};


  if(updateInfo.rise)updateInfo.rise.forEach(a=>a.cancel());updateInfo.rise=reduced()?null:[$("gTitle").animate(rise,ro),m.animate(rise,ro)];
  BS.padui.renderHints();


  if(S.mode==="details"){if(window.bsPlatform&&bsPlatform.os==="android"){$("dTitle").textContent=g.title;clearTimeout(updateInfo.fd);updateInfo.fd=setTimeout(()=>{if(S.mode==="details")BS.details.fillDetails()},160)}else BS.details.fillDetails()}
}
S.bgFlip=false;
S.bgTimer=undefined;
S.songsLoaded=false;;
function shelfHue(g){const s=st();return (s.hue!=null?s.hue:(g?g.hue:0))+(shelfPos()*2-1)*16}
const shelfPos=()=>S.sel/Math.max(1,S.slots.length-1);
BS.shelfinfo={metaFor,shelfHue,shelfPos,updateInfo};
})();
