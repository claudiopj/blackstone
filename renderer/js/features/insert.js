(function(){
"use strict";
const BS=window.BS,S=BS.S;
const {$,ANDROID,STYLE,WORDMARKS,play_,reduced}=BS.core;
const MEDIA={gc:{kind:"disc",size:.593,drive:"top"},wii:{kind:"disc",size:.889,drive:"front"},wiiu:{kind:"disc",size:.889,drive:"front"},psp:{kind:"umd",size:.606,drive:"hatch"},sw:{kind:"cart",size:.5,drive:"slot"},sw2:{kind:"cart",size:.5,drive:"slot"},n3ds:{kind:"cart",size:.5,drive:"slot"},ps3:{kind:"disc",size:.889,drive:"front"},ps4:{kind:"disc",size:.889,drive:"front"},ps5:{kind:"disc",size:.889,drive:"front"},x360:{kind:"disc",size:.889,drive:"tray"},ps2:{kind:"disc",size:.889,drive:"tray"}};
if(window.BS_SYSTEMS_EXTRA)Object.assign(MEDIA,BS_SYSTEMS_EXTRA.media||{});
function mediaWord(id){const m=MEDIA[id]||{};return m.form==="floppy"?"Floppy disk":m.kind==="cart"?"Cartridge":id==="psp"?"UMD":"Disc"}
const DECK={front:"frontslot",tray:"trayload",hatch:"hatchload"};
S.insertT=null;
S.insertSeatAt=0;
S.slideEndAt=0;;
const INSERT_3D=false;
const SLIDE_LOOKS=new Set(["gc","wii","wiiu","sw","psp","ps3","ps2","ps4","ps5","x360","n3ds"]);
const WAVE=(amp,len,ph)=>{let d=`M0 ${50+amp*Math.sin(ph)}`;for(let x=10;x<=2000;x+=10)d+=` L${x} ${(50+amp*Math.sin(x/len*Math.PI*2+ph)+amp*.35*Math.sin(x/len*Math.PI*5.3+ph*2)).toFixed(1)}`;return d};
function runSlide(s,g,done,hideAfter){
  const el=$("insert"),sl=$("bslide"),style=STYLE[s.id]||STYLE.media,front=BS.art.frontUrl(g),look=SLIDE_LOOKS.has(s.id)?s.id:s.id==="sw2"?"sw":"other";
  el.classList.remove("go","out","cart","umd","topload","slotload","has-model","has-console");Object.values(DECK).forEach(c=>el.classList.remove(c));
  el.classList.add("slide");sl.className="ins-slide bs-"+look;sl.classList.toggle("no-cover",!front);
  const [t0,t1]=style.tint||["#2a2f6e","#0b0d1f"];sl.style.setProperty("--bs-t0",t0);sl.style.setProperty("--bs-t1",t1);if(look==="other")sl.style.setProperty("--bs-acc",style.glow||"#9d8cff");else sl.style.removeProperty("--bs-acc");
  sl.style.setProperty("--bs-ratio",style.ratio||.71);
  const fx=$("bsFx");fx.innerHTML="";
  if(look==="psp"||look==="ps3")[[18,700,0],[26,950,1.7],[12,560,3.1]].forEach(([a,l,p])=>{const sv=document.createElementNS("http://www.w3.org/2000/svg","svg");sv.setAttribute("viewBox","0 0 2000 100");sv.setAttribute("preserveAspectRatio","none");const pa=document.createElementNS("http://www.w3.org/2000/svg","path");pa.setAttribute("d",WAVE(a,l,p));sv.append(pa);fx.append(sv)});
  else{const n=look==="ps2"||look==="ps4"||look==="ps5"?16:4;for(let i=0;i<n;i++){const it=document.createElement("i");if(n>4){it.style.left=(4+((i*37)%92))+"%";it.style.animationDelay=(-(i*0.83)%7)+"s";it.style.transform=`scale(${.5+((i*13)%10)/10})`}fx.append(it)}}
  $("bsCover").src=front?BS.art.thumb(front,900):"";
  $("bsBoot").textContent=`Booting ${(WORDMARKS[s.id]||[s.name])[0]}`;
  const t=S.themes[s.id]||{};BS.tabs.renderWordmark($("bsWord"),s.id,s.name,"bs-word ");$("bsWord").hidden=!!t.logo;$("bsLogo").hidden=!t.logo;if(t.logo)BS.tabs.cleanLogo(t.logo).then(r=>{$("bsLogo").src=r.url});
  $("bsTitle").textContent=g.title;{const w=$("bsGlogoWrap"),im=$("bsGlogo"),tg=$("bsTitle"),u=!ANDROID&&((g.art&&g.art.logo)||(g.info&&g.info.logo))||"";w.hidden=true;im.onerror=null;im.onload=null;im.removeAttribute("src");tg.hidden=!u;if(u){const t0=w;const done=show=>{if(show){w.hidden=false;tg.hidden=true}else{w.hidden=true;im.removeAttribute("src");tg.hidden=false}};const put=x=>{if(im.getAttribute("src")!==x)im.src=x;else if(im.complete&&im.naturalWidth>8){w.hidden=false;tg.hidden=true;BS.nav.logoGlow(im,t0)}};im.alt=g.title;im.onload=()=>{if(im.naturalWidth>8){w.hidden=false;tg.hidden=true;BS.nav.logoGlow(im,t0)}else done(false)};im.onerror=()=>done(false);if(typeof BS.tabs.cleanLogo==="function")BS.tabs.cleanLogo(u).then(r=>{if(r&&r.url){im.classList.toggle("dark-logo",!!r.dark);put(r.url)}else put(u)}).catch(()=>put(u));else put(u)}}$("bsEmu").textContent=s.emulatorName?`Starting in ${s.emulatorName}`:"";
  const bar=$("bsBar").querySelector("i");bar.style.animation="none";void bar.offsetWidth;bar.style.animation="";
  el.classList.add("on");el.setAttribute("aria-hidden","false");void el.offsetWidth;el.classList.add("go");
  S.lastGoAt=performance.now();play_("go");setTimeout(()=>play_("boot"),700);BS.audio.rumble(.4,.25,90);
  S.slideEndAt=performance.now()+(reduced()?600:4000);
  clearTimeout(S.insertT);S.insertT=setTimeout(()=>{if(hideAfter)hideInsert();if(done)done()},reduced()?300:2200);
  S.insertSeatAt=performance.now()+(reduced()||ANDROID?250:500);
}
function runInsert(s,g,done,hideAfter){
  if(!INSERT_3D){runSlide(s,g,done,hideAfter);return}
  $("insert").classList.remove("slide");
  const el=$("insert"),style=STYLE[s.id]||STYLE.media,m=MEDIA[s.id]||MEDIA.wii;
  const front=BS.art.frontUrl(g);
  const ch=Math.min(innerHeight*.46,innerWidth*.3/style.ratio),cw=ch*style.ratio;
  el.style.setProperty("--ch",ch+"px");el.style.setProperty("--cw",cw+"px");el.style.setProperty("--disc",(cw*m.size)+"px");
  el.style.setProperty("--case",style.caseColor);el.style.setProperty("--case-in",style.caseSide);el.style.setProperty("--accent",style.glow);
  el.classList.remove("go","out","cart","umd","floppy");if(m.kind!=="disc")el.classList.add(m.kind);if(m.form)el.classList.add(m.form);
  BS.artcache.tinyBlur((g.art&&(g.art.hero||g.art.front))||front,d=>{el.querySelector(".ins-bg img").src=d||""});
  el.querySelector(".ins-lid-front img").src=front;
  const man=el.querySelector(".ins-manual");if(man){man.style.backgroundImage=BS.reader.manualCover(g)?`url("${BS.reader.manualCover(g)}")`:"";man.style.backgroundSize="cover";man.style.backgroundPosition="center";man.classList.toggle("real",!!(g.art&&g.art.manual&&g.art.manual.length))}
  el.querySelector(".ins-label").style.backgroundImage=`url("${front}")`;
  const drive=S.themes[s.id]&&S.themes[s.id].console;el.classList.toggle("has-console",!!drive);if(drive)el.querySelector(".ins-console-img").src=drive;
  const mdl=S.themes[s.id]&&S.themes[s.id].model;
  const useModel=!!mdl&&!drive&&window.ConsoleModel&&ConsoleModel.ready(mdl);
  if(mdl&&!useModel&&!drive&&window.ConsoleModel)ConsoleModel.load(mdl,BS.customize.modelOpts(s.id)).then(ok=>{if(ok===false)BS.overlays.toast(`Couldn't use your 3D console: ${ConsoleModel.error()||"unknown error"}`)});
  el.classList.toggle("has-model",useModel);
  const top=(m.drive==="top"||useModel)&&!drive;el.classList.toggle("topload",top);
  const slot=m.drive==="slot"&&!drive&&!useModel;el.classList.toggle("slotload",slot);

  const deck=!drive&&!useModel?DECK[m.drive]||null:null;Object.values(DECK).forEach(c=>el.classList.toggle(c,c===deck));
  $("insEmu").textContent=`Starting ${s.emulatorName}`;$("insTitle").textContent=g.title;
  el.classList.add("on");el.setAttribute("aria-hidden","false");
  if(top){

    const [t0,t1]=style.tint||["#3a2a86","#120d2c"];
    el.style.setProperty("--cube",mix(t0,t1,.35));el.style.setProperty("--cube-dark",mix(t0,"#000",.55));el.style.setProperty("--cube-light",mix(t0,"#fff",.18));
    const cd=$("cubeDisc");cd.style.backgroundImage=`url("${front}")`;
    const mr=el.querySelector(".ins-media").getBoundingClientRect();
    let tgt=null;
    if(useModel){const t=ConsoleModel.target();if(t)tgt={cx:t.x,cy:t.y,w:t.w,h:t.h}}
    else{const r=cd.getBoundingClientRect();if(r.width>0)tgt={cx:r.left+r.width/2,cy:r.top+r.height/2,w:r.width,h:r.height}}
    if(tgt&&mr.width>0){
      el.style.setProperty("--dx",(tgt.cx-(mr.left+mr.width/2))+"px");
      el.style.setProperty("--dy",(tgt.cy-(mr.top+mr.height/2))+"px");
      el.style.setProperty("--ds",(tgt.w/mr.width).toFixed(3));
      el.style.setProperty("--da",(Math.acos(Math.max(0,Math.min(1,tgt.h/tgt.w)))*180/Math.PI).toFixed(1)+"deg");
    }
  }
  if(deck){
    const [t0,t1]=style.tint||["#3a2a86","#120d2c"];
    el.style.setProperty("--deck",mix(t0,t1,.25));el.style.setProperty("--deck-dark",mix(t0,"#000",.45));el.style.setProperty("--deck-light",mix(t0,"#fff",.28));
    $("deckDisc").style.backgroundImage=$("trayDisc").style.backgroundImage=`url("${front}")`;
    const mr=el.querySelector(".ins-media").getBoundingClientRect();
    if(deck==="trayload")el.classList.add("deck-measure");
    const t=(deck==="frontslot"?$("deckSlot"):deck==="trayload"?$("trayDisc"):$("deckDisc")).getBoundingClientRect();
    el.classList.remove("deck-measure");
    if(t.width>0&&mr.width>0){
      el.style.setProperty("--dx",(t.left+t.width/2-(mr.left+mr.width/2))+"px");
      el.style.setProperty("--dy",(t.top+t.height/2-(mr.top+mr.height/2))+"px");
      el.style.setProperty("--ds",((deck==="frontslot"?t.width*.9:t.width)/mr.width).toFixed(3));
      if(deck!=="frontslot")el.style.setProperty("--da",(Math.acos(Math.max(0,Math.min(1,t.height/t.width)))*180/Math.PI).toFixed(1)+"deg");
    }
  }
  if(slot){
    const sr=$("dockSlot").getBoundingClientRect(),mr=el.querySelector(".ins-media").getBoundingClientRect();
    if(sr.width>0&&mr.width>0){
      const ds=(sr.width*.92)/mr.width;
      el.style.setProperty("--dx",(sr.left+sr.width/2-(mr.left+mr.width/2))+"px");
      el.style.setProperty("--dy",(sr.top+sr.height/2-(mr.top+mr.height/2))+"px");
      el.style.setProperty("--ds",ds.toFixed(3));
      el.style.setProperty("--sink",(mr.height*ds).toFixed(1)+"px");
    }
  }
  void el.offsetWidth;el.classList.add("go");
  if(useModel)ConsoleModel.play(front);


  S.lastGoAt=performance.now();play_("go");setTimeout(()=>play_("discOut"),640);
  if(deck==="frontslot"){setTimeout(()=>play_("seat"),2700);setTimeout(()=>{play_("open");BS.audio.rumble(.35,.25,70)},3020);setTimeout(()=>play_("whir"),3150)}
  else if(deck){setTimeout(()=>{play_("seat");BS.audio.rumble(.5,.35,90)},2580);setTimeout(()=>play_("open"),deck==="trayload"?3250:3180);setTimeout(()=>play_("whir"),3300)}
  else if(slot){setTimeout(()=>play_("seat"),2450);setTimeout(()=>play_("open"),3050)}
  else if(top){setTimeout(()=>{play_("seat");BS.audio.rumble(.55,.4,90)},2580);setTimeout(()=>BS.audio.rumble(.25,.2,50),3180);setTimeout(()=>play_("whir"),3240)}
  else{setTimeout(()=>play_("seat"),1900);setTimeout(()=>{play_("open");play_("whir")},2200)}
  clearTimeout(S.insertT);
  S.insertT=setTimeout(()=>{if(hideAfter)hideInsert();if(done)done()},reduced()?300:top||slot||deck?3700:2900);

  S.insertSeatAt=performance.now()+(reduced()?250:top||deck?3650:slot?3600:2850);
}
function mix(a,b,t){const h=x=>{x=x.replace("#","");if(x.length===3)x=x.split("").map(c=>c+c).join("");return [0,2,4].map(i=>parseInt(x.slice(i,i+2),16))};
  const A=h(a),B=h(b);return "#"+A.map((v,i)=>Math.round(v+(B[i]-v)*t).toString(16).padStart(2,"0")).join("")}
function hideInsert(){const el=$("insert");setTimeout(()=>{const i=$("bsBar")&&$("bsBar").querySelector("i");if(i&&!el.classList.contains("on")){i.style.transition="";i.style.width=""}},700);const ib=el.querySelector(".ins-bar");if(ib)ib.classList.remove("on");if(!el.classList.contains("on"))return;el.classList.add("out");setTimeout(()=>{if(el.classList.contains("go")&&!el.classList.contains("out"))return; el.classList.remove("on","go","out","slide");const fx=$("bsFx");if(fx)fx.innerHTML=""; el.setAttribute("aria-hidden","true");if(window.ConsoleModel)ConsoleModel.stop()},460)}
function testModel(id){
  const sh=S.shelves.find(x=>x.id===id);const g=sh&&sh.games&&sh.games.find(x=>x.kind==="rom");
  if(!sh||!g){BS.overlays.toast("Add a game to this shelf first, then test");return}
  const t=S.themes[id]||{};
  const go=()=>{BS.qm.closeCustomize();S.mode="launch";runInsert(sh,g,()=>{S.mode="browse"},true)};
  if(t.model&&window.ConsoleModel&&!ConsoleModel.ready(t.model)){BS.overlays.toast("Loading your 3D model…");ConsoleModel.load(t.model,BS.customize.modelOpts(id)).then(ok=>{if(ok)go();else if(ok===false)BS.overlays.toast(`Couldn't use your 3D console: ${ConsoleModel.error()||"unknown error"}`)})}
  else go();
}
BS.insert={DECK,INSERT_3D,MEDIA,SLIDE_LOOKS,WAVE,hideInsert,mediaWord,mix,runInsert,runSlide,testModel};
})();
