(function(){
"use strict";
const BS=window.BS,S=BS.S;
const {$,ANDROID,app,cur,curGame,hsl,packOf,st,stOf,track}=BS.core;
function measure(){
  const s=st(),vw=innerWidth,vh=innerHeight;
  S.bh=vw<760?(ANDROID&&vh>vw*1.4?Math.min(vh*.36,vw*.5/s.ratio):Math.min(vh*.32,vw*.42/s.ratio)):Math.min(vh*.4,vw*.22/s.ratio,S.fxOn?620:520);
  S.bw=S.bh*s.ratio;S.bd=S.bw*s.depth;
  const a=app.style;a.setProperty("--bw",S.bw+"px");a.setProperty("--bh",S.bh+"px");a.setProperty("--bd",S.bd+"px");a.setProperty("--edge",(S.bw*s.edge)+"px");



  S.OS=S.fxOn?1.4:1.15;a.setProperty("--cw",(S.bw*S.OS)+"px");a.setProperty("--ch",(S.bh*S.OS)+"px");a.setProperty("--cd",(S.bd*S.OS)+"px");a.setProperty("--ce",(S.bw*s.edge*S.OS)+"px");a.setProperty("--cei",(s.wrap?0:S.bw*s.edge*S.OS)+"px") ;a.setProperty("--crc",(S.bw*(s.rc||.03)*S.OS)+"px");a.setProperty("--cre",(S.bd*(s.re||.3)*S.OS)+"px");a.setProperty("--os",String(S.OS));
}
function applyCase(){const s=st(),a=app.style;a.setProperty("--case",s.caseColor);a.setProperty("--case-side",s.caseSide);a.setProperty("--spine-ink",s.spineInk)}
const WIN=()=>(S.fxOn?13:9)+2;
function build(){
  track.innerHTML="";S.slots=[];S.coverQ=[];
  S.shelves.forEach(sh=>sh.items.forEach(g=>{if(g.kind==="random"&&(g.revealed||g.pick)){g.revealed=false;g.pick=null;clearTimeout(g.revealT)}}));
  const has=S.shelves.length>0;$("empty").hidden=has;$("info").hidden=!has;$("hints").hidden=!has;
  if(!has){BS.tabs.renderTabs();return}
  applyCase();measure();
  S.slots=cur().items.map((g,i)=>({i,g,el:null,box:null,img:null,glare:null,back:null,drawn:false,backDrawn:false}));
  if(S.sel>=S.slots.length)S.sel=0;

  track.classList.add("fresh");BS.tabs.renderTabs();layout(true);requestAnimationFrame(()=>requestAnimationFrame(()=>track.classList.remove("fresh")));
  qsPrebuild();
}
function qsPrebuild(){if(qsPrebuild.done||!window.requestIdleCallback)return;qsPrebuild.done=true;
  requestIdleCallback(()=>{try{if(S.qsEl||BS.qm.qm.open)return;BS.qm.qsBuild();if(S.cfgInfo)BS.qm.qsRender();S.qsEl.getBoundingClientRect()}catch{}},{timeout:4000})}
function mount(s){
  const g=s.g,i=s.i,sh=st();const slot=document.createElement("div");slot.className="slot";
  slot.innerHTML=`<div class="box"><div class="face f-front"><div class="rim"></div><img alt="" draggable="false" decoding="async"><div class="dim"></div><div class="glare"></div><div class="sheen"></div></div><div class="face f-back"></div>
      <div class="face f-left"><div class="spine-band"></div><div class="spine-title"></div></div><div class="face f-right spine2"><div class="spine-band"></div><div class="spine-title"></div></div><div class="face bev bev-fl"></div><div class="face bev bev-fr"></div><div class="face bev bev-bl"></div><div class="face bev bev-br"></div></div>`;
  const os=cur()===BS.library.HOME?stOf(g):sh;if(os!==sh){slot.style.setProperty("--bw",`calc(var(--ch) * ${os.ratio})`);slot.style.setProperty("--bd",`calc(var(--ch) * ${os.ratio*os.depth})`);slot.style.setProperty("--edge",`calc(var(--ch) * ${os.ratio*os.edge})`);slot.style.setProperty("--edge-in",`calc(var(--ch) * ${os.wrap?0:os.ratio*os.edge})`);slot.style.setProperty("--rc",`calc(var(--ch) * ${os.ratio*(os.rc||.03)})`);slot.style.setProperty("--re",`calc(var(--ch) * ${os.ratio*os.depth*(os.re||.3)})`);slot.style.setProperty("--case",os.caseColor);slot.style.setProperty("--case-side",os.caseSide);slot.style.setProperty("--spine-ink",os.spineInk)}
  slot.classList.add("pk-"+packOf(os));
  if(BS.library.isFav(g))slot.classList.add("fav");
  if(g.romm&&g.romm.cloud)slot.classList.add("cloud");
  slot.querySelectorAll(".spine-band").forEach(band=>{band.style.background=os.spineBand.bg;band.style.color=os.spineBand.fg;band.textContent=g.kind==="emulator"?"EMU":g.kind==="setup"?"ADD":os.spineBand.label});
  slot.querySelectorAll(".spine-title").forEach(t=>t.textContent=g.title);

  if(g.art&&g.art.spine){const su=ANDROID?BS.art.thumb(g.art.spine,S.bh*S.OS):g.art.spine;slot.querySelectorAll(".f-left,.f-right").forEach(face=>{const sp=new Image();sp.className="spine-img art-in";sp.alt="";sp.draggable=false;sp.decoding="async";sp.src=su;sp.onerror=()=>sp.remove();face.appendChild(sp)})}
  slot.style.setProperty("--glow",hsl(g.hue,90,62));
  slot.addEventListener("click",()=>{if(S.dragMoved||(S.mode!=="browse"&&S.mode!=="details"))return;

    if(ANDROID&&i===S.sel&&S.mode==="browse"){const t=performance.now();if(t-(BS.pointer.slotTap.at||0)<320&&BS.pointer.slotTap.i===i){clearTimeout(BS.pointer.slotTap.t);BS.pointer.slotTap.at=0;const g=curGame();if(g&&g.kind==="rom")BS.inspect.openInspect();else BS.nav.flip();return}BS.pointer.slotTap.at=t;BS.pointer.slotTap.i=i;clearTimeout(BS.pointer.slotTap.t);BS.pointer.slotTap.t=setTimeout(()=>{if(S.mode==="browse"&&S.sel===i)BS.nav.flip()},240);return}
    if(i===S.sel){BS.nav.flip()}else{BS.padui.setInput("pointer");BS.nav.go(i)}});

  const next=S.slots.slice(i+1).find(o=>o.el);track.insertBefore(slot,next?next.el:null);
  Object.assign(s,{glareFar:false,glareSide:0,el:slot,box:slot.firstElementChild,img:slot.querySelector(".f-front img"),glare:slot.querySelector(".glare"),back:slot.querySelector(".f-back"),drawn:false,backDrawn:false,fresh:true});
  slot.style.transition="none";
  requestAnimationFrame(()=>requestAnimationFrame(()=>{if(s.el===slot)slot.style.transition=""}));
}
function unmount(s){if(!s.el)return;s.img.removeAttribute("src");s.el.remove();Object.assign(s,{el:null,box:null,img:null,glare:null,back:null,drawn:false,backDrawn:false,coverP:null})}
const mounted=()=>S.slots.filter(s=>s.el);
function layout(instant){
  const fresh=track.classList.contains("fresh"),win=WIN(),inv=(1/S.OS).toFixed(4);let reflow=false,later=false;



  const defer=ANDROID&&!instant&&!fresh;
  S.slots.forEach((s,i)=>{
    const ad=Math.abs(i-S.sel);
    if(ad>win+4){if(s.el){if(defer)later=true;else unmount(s)}return}
    if(ad>win&&!s.el)return;
    if(!s.el){if(defer&&ad>win-2){later=true;return}mount(s)}
    if(instant&&!fresh){s.el.style.transition="none";reflow=true}
    place(s,i,win,inv);
  });
  if(later)shelfTidySoon();
  if(reflow){void track.offsetWidth;mounted().forEach(s=>s.el.style.transition="")}
  BS.artcache.applyRotation();BS.shelfinfo.updateInfo();BS.theme.updateBg();BS.artcache.landSel();
  $("counter").innerHTML=S.slots.length?`<b>${S.sel+1}</b> / ${S.slots.length}`:"";
}
function place(s,i,win,inv){
  const d=i-S.sel,ad=Math.abs(d),sg=Math.sign(d);


  let x=0,z=S.bw*1.05,ry=22;
  if(d!==0){x=sg*(S.bw*1.22+(ad-1)*(S.bw*.22+S.bd*.9));z=-S.bw*.7-ad*6;ry=-sg*60}



  if(ANDROID){const far=ad>win-2,was=s.el.classList.contains("far"),now=performance.now();if(far&&!was)s.farAt=s.fresh?0:now+450;s.fresh=false;s.el.classList.toggle("gone",far&&was&&now>=(s.farAt||0))}
  s.el.classList.toggle("far",ad>win-2);s.el.classList.toggle("sel",d===0);s.el.classList.toggle("rside",d>0);if(ANDROID)s.el.classList.toggle("near",ad<=1);
  s.el.style.transform=`translate3d(${x}px,0,${z}px) rotateY(${ry}deg) scale(${inv})`;

  if(ANDROID)glareAndroid(s,ad,sg,x,ry);
  else if(ad<=3||!s.glareFar){s.glareFar=ad>3;s.glare.style.transform=`translateX(${((-ry/110-x/(S.bw*7))*83.25).toFixed(1)}%)`}
  if(!s.drawn){s.drawn=true;BS.artcache.queueCover(s,s.g,ad)}
  if(d!==0){s.box.style.transform="";if(!ANDROID&&s.el.classList.contains("showback")){clearTimeout(s.el._sbT);s.el.classList.remove("showback")}}
}
function shelfTidySoon(){if(shelfTidy.t)return;shelfTidy.t=requestAnimationFrame(()=>{shelfTidy.t=setTimeout(shelfTidy,0)})}
function shelfTidy(){
  shelfTidy.t=0;const win=WIN();let best=null,bestD=1e9;
  for(const s of S.slots){const ad=Math.abs(s.i-S.sel);if(ad>win+4&&s.el){unmount(s);shelfTidySoon();return}if(ad<=win&&!s.el&&ad<bestD){best=s;bestD=ad}}
  if(best){mount(best);place(best,best.i,win,(1/S.OS).toFixed(4));shelfTidySoon()}
}
function glareAndroid(s,ad,sg,x,ry){
  if(ad<=1){s.glareSide=0;s.glare.style.transform=`translateX(${((-ry/110-x/(S.bw*7))*83.25).toFixed(1)}%)`;return}
  if(s.glareSide===sg)return;s.glareSide=sg;const x2=sg*(S.bw*1.22+S.bw*.22+S.bd*.9);s.glare.style.transform=`translateX(${((sg*60/110-x2/(S.bw*7))*83.25).toFixed(1)}%)`;
}
BS.shelf={WIN,applyCase,build,glareAndroid,layout,measure,mount,mounted,place,qsPrebuild,shelfTidy,shelfTidySoon,unmount};
})();
