(function(){
"use strict";
const BS=window.BS,S=BS.S;
const {$,ANDROID,api,app,curGame,fmtDate,fmtSize,isGame,play_,shelfFor,stOf}=BS.core;
const DV_SECS=[["overview","Overview"],["ach","Achievements"],["media","Media"],["copy","Your copy"]];
const DV_STATUS=[["notstarted","Not started"],["playing","Playing"],["finished","Finished"],["abandoned","Abandoned"]];
const DV_ICO={heart:'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.6-7 10-7 10z"/></svg>',
  trophy:'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 4h8v5a4 4 0 0 1-8 0zM8 6H5a3 3 0 0 0 3 4M16 6h3a3 3 0 0 1-3 4M10.5 14h3v3h-3zM8.5 20h7"/></svg>'};
const dv={secs:{},nav:null,cur:"overview",back:null,poster:null,obj:{},crow:{},gid:"",fg:"",achF:"all",es:new Map(),st:null,achChip:null};
const dvMk=(tag,cls,html)=>{const e=document.createElement(tag);if(cls)e.className=cls;if(html!=null)e.innerHTML=html;return e};
const statusOf=g=>{const o=g&&S.cfgInfo&&S.cfgInfo.config.games&&S.cfgInfo.config.games[g.id];return o&&o.status||""};
const dvUrl=u=>`url("${String(u).replace(/"/g,"%22")}")`;
function dvPic(u,put){if(!u){put("");return}const im=new Image();im.decoding="async";im.src=u;(im.decode?im.decode():Promise.resolve()).then(()=>put(u),()=>{})}
S.dvFullBg={t:0,key:"",list:[],i:0};;
function dvFullStop(){clearInterval(S.dvFullBg.t);S.dvFullBg={t:0,key:"",list:[],i:0};const f=$("dvFull");if(f){f.classList.remove("on");f.querySelectorAll("img").forEach(x=>x.classList.remove("on"))}}
function dvFullRun(key,list){const f=$("dvFull");if(!f)return;const imgs=f.querySelectorAll("img");clearInterval(S.dvFullBg.t);if(!list||!list.length||S.mode!=="details"){S.dvFullBg={t:0,key:"",list:[],i:0};f.classList.remove("on");imgs.forEach(x=>x.classList.remove("on"));return}if(S.dvFullBg.key===key&&S.dvFullBg.list.length===list.length&&S.dvFullBg.list.every((u,k)=>u===list[k])){f.classList.add("on");return}S.dvFullBg={t:1,key,list:list.slice(),i:0};f.classList.add("on");let n=0;const show=()=>{if(!S.dvFullBg.t||S.dvFullBg.key!==key)return;const u=list[n%list.length];n++;S.dvFullBg.i=n;const el=imgs[n%2];const im=new Image();im.decoding="async";im.src=u;(im.decode?im.decode():Promise.resolve()).then(()=>{if(!S.dvFullBg.t||!S.dvFullBg.key||S.dvFullBg.key!==key)return;if(el.getAttribute("src")!==u)el.src=u;el.classList.add("on");imgs.forEach(x=>{if(x!==el)x.classList.remove("on")})},()=>{})};show();if(list.length>1)S.dvFullBg.t=setInterval(show,8000)}
function dvBuild(){
  const d=$("details");if(!d||d.classList.contains("dv2"))return;
  d.classList.add("dv2");app.classList.add("dv2");

  {const fl=dvMk("div","",'<img alt="" decoding="async"><img alt="" decoding="async"><i></i>');fl.id="dvFull";fl.setAttribute("aria-hidden","true");const tf=document.getElementById("themeFx");if(tf)tf.after(fl)}
  const cap=dvMk("button","dv-cap",'<span class="dv-capg" id="dvCapG"></span><span>Inspect the case</span>');cap.type="button";cap.id="dvCap";cap.addEventListener("click",()=>{if(S.mode==="details")BS.inspect.openInspect()});$("scene").after(cap);
  const hero=d.querySelector(".d-hero"),acts=d.querySelector(".d-actions"),menu=$("dMenu");hero.classList.add("dv-head");

  const facts=dvMk("div","dv-facts");facts.id="dvFacts";$("dChips").before(facts);
  const hm=dvMk("div","dv-head-main");{const dh=d.querySelector(".d-head"),wrap=dh.querySelector(".d-logo-wrap");dh.insertBefore(hm,facts);if(wrap)hm.append(wrap);const dw=dvMk("div","dv-descwrap");dw.id="dvDescWrap";dw.append($("dDesc"),$("dMore"));hm.append(dw)}
  const st=dvMk("button","chipx dv-stat","<span></span>");st.type="button";st.id="dvStatus";st.addEventListener("click",()=>dvCycleStatus(curGame()));dv.st=st;
  const ac=dvMk("span","chipx dv-achc",DV_ICO.trophy+"<span></span>");ac.hidden=true;dv.achChip=ac;


  const artB=dvMk("button","btn d-ico dv-round dv-art",'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 21c3.2.6 5.4-1.3 5.4-3.4 0-1.2-1-2.2-2.2-2.2S5 16.4 5 17.6c0 1.2-1 2.4-1 3.4z"/><path d="M14.5 13.5 21 7a2.4 2.4 0 0 0-3.4-3.4l-6.5 6.5"/></svg>');artB.type="button";artB.id="dBoxArtQuick";artB.title="Box art";artB.setAttribute("aria-label","Box art");
  artB.addEventListener("click",()=>{const g=curGame();if(!g)return;if(g.kind==="steam"&&api.pcCoverOptions)dvPress("dBoxArtPc");else if(g.kind==="rom"&&api.artStudio)dvPress("dBoxArt")});
  const renB=dvMk("button","btn d-ico dv-round dv-ren",'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 20h4l11-11-4-4L4 16z"/><path d="M14.5 4.5l4 4"/></svg>');renB.type="button";renB.id="dRenameQuick";renB.title="Edit title";renB.setAttribute("aria-label","Edit title");
  renB.addEventListener("click",()=>dvPress("dRename"));
  const fav=dvMk("button","btn d-ico dv-round dv-fav",DV_ICO.heart);fav.type="button";fav.id="dFav";fav.setAttribute("aria-pressed","false");
  fav.addEventListener("click",()=>{Promise.resolve(BS.home.toggleFav()).then(dvFavPaint,dvFavPaint)});
  const trB=dvMk("button","btn d-ico dv-round dv-trainer",'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M13 2L3 14h7l-1 8 10-12h-7z" fill="currentColor"/></svg>');trB.type="button";trB.id="dTrainerQuick";trB.title="Trainer";trB.setAttribute("aria-label","Trainer");
  trB.addEventListener("click",async()=>{
    const g=curGame();if(!g||!isGame(g))return;
    try{
      const r=await api.gameTrainerPick(g.id);
      if(r&&r.trainer){
        if(S.cfgInfo){S.cfgInfo.config.games=Object.assign({},S.cfgInfo.config.games);const o=Object.assign({},S.cfgInfo.config.games[g.id]||{});o.trainer=r.trainer;S.cfgInfo.config.games[g.id]=o}
        dvTrainerPaint();BS.overlays.toast("Trainer linked");
      }
    }catch(e){BS.overlays.toast(String(e&&e.message||e))}
  });
  trB.addEventListener("contextmenu",async e=>{
    e.preventDefault();const g=curGame();if(!g||!isGame(g))return;
    const t=S.cfgInfo&&S.cfgInfo.config.games&&S.cfgInfo.config.games[g.id]&&S.cfgInfo.config.games[g.id].trainer;
    if(!t)return;if(!confirm(`Remove trainer?\n${t}`))return;
    try{await api.gameTrainerClear(g.id);if(S.cfgInfo&&S.cfgInfo.config.games[g.id]){const o=Object.assign({},S.cfgInfo.config.games[g.id]);delete o.trainer;if(Object.keys(o).length)S.cfgInfo.config.games[g.id]=o;else delete S.cfgInfo.config.games[g.id]}dvTrainerPaint();BS.overlays.toast("Trainer removed")}catch(ex){BS.overlays.toast(String(ex&&ex.message||ex))}
  });
  const mb=$("dMoreBtn");mb.classList.add("dv-round");mb.setAttribute("aria-label","More");mb.title="More: the manual, the case, the emulator, box art, rename, My shelves, hide";mb.before(artB);mb.before(renB);mb.before(fav);mb.before(trB);
  {const ae=$("dActEnd");if(ae)["dManual","dInspect","dGameEmu","dBoxArt","dBoxArtPc","dRename","dAddTo","dCols","dHide","dChooseManual","dEmu","dTrailerPick"].forEach(id=>{const b=$(id);if(b)ae.before(b)})}
  hero.append(acts,menu);
  const tr=$("dTrailer");tr.innerHTML='<span class="dv-vfull"><span class="dv-trg" id="dvTrG"></span><span id="dvTrL">Pause</span><span class="dv-tr2" id="dvTr2"></span></span>'; tr.setAttribute("aria-label","Pause the trailer");tr.title="Pause (Y: full screen)";
  const vid=dvMk("div","dv-vid");vid.id="dvVid";const none=dvMk("span","dv-none");none.id="dvNone";vid.append($("dMedia"),none,tr,BS.preview.dvSndBuild());const ytB=dvMk("button","dv-ytpick","Choose trailer");ytB.type="button";ytB.id="dvYtPick";ytB.title="Search YouTube for this game's trailer";ytB.addEventListener("click",e=>{e.preventDefault();e.stopPropagation();const g=curGame();if(g)BS.preview.ytPickOpen(g)});vid.append(ytB);BS.preview.boxSync();

  const nav=dvMk("div","dv-nav");nav.id="dvNav";const navT=dvMk("div","dv-navt");navT.setAttribute("role","tablist");navT.setAttribute("aria-label","Details sections");nav.append(navT);dv.nav=nav;
  const bump=(cls,dir)=>{const b=dvMk("span","dv-bump "+cls);b.setAttribute("aria-hidden","true");b.addEventListener("click",()=>{BS.padui.setInput("pointer");dvJump(dir)});return b};
  navT.append(bump("dv-lb",-1));
  const sec=k=>{const s=dvMk("section","dv-sec");s.dataset.s=k;s.setAttribute("role","tabpanel");dv.secs[k]=s;
    const t=dvMk("div","dv-t");t.setAttribute("role","tab");t.dataset.s=k;t.textContent=DV_SECS.find(x=>x[0]===k)[1];t.addEventListener("click",()=>{BS.padui.setInput("pointer");if(dv.cur!==k)play_("tick",{dir:1});dvGo(k)});navT.append(t);return s};
  const col=()=>dvMk("div","dv-col");

  const ov=sec("overview"),oL=col(),oR=col();
  const am=dvMk("button","dv-achsum",'<span class="dv-ash"><b>Achievements</b><span></span></span><span class="dv-bar"><i></i></span><small></small>');am.type="button";am.id="dvAchSum";am.hidden=true;
  am.addEventListener("click",()=>{if(S.mode!=="details")return;play_("tick",{dir:1});dvGo("ach")});
  oL.append(vid,am);oR.append($("dGrid"));ov.append(oL,oR);

  const ach=sec("ach"),aL=col(),aR=col();aL.id="dvAchL";
  const flt=dvMk("div","dv-pills");flt.id="dvAchF";
  [["all","All"],["got","Unlocked"],["locked","Locked"]].forEach(([k,l])=>{const b=dvMk("button","dv-pill");b.type="button";b.dataset.f=k;b.textContent=l;b.addEventListener("click",()=>{if(dv.achF===k)return;dv.achF=k;play_("tick",{dir:1});dvAchList(curGame())});flt.append(b)});
  const list=dvMk("div","dv-alist");list.id="dvAchList";aL.append(flt,list);
  const kv=dvMk("div","dv-kvs");kv.id="dvAchKv";
  const off=dvMk("p","dv-how");off.id="dvAchOff";off.textContent="Not connected. Sign in to RetroAchievements in Settings · Accounts & services, and this game's achievements show here.";
  aR.append($("dAch"),kv,off);ach.append(aL,aR);

  const media=sec("media"),sh=dvMk("div","dv-sh");sh.id="dvShotsH";sh.textContent="Screenshots";
  const tray=dvMk("div","dv-tray");tray.id="dvTray";
  [["front","Front"],["back","Back"],["spine","Spine"],["disc","Disc"],["manual","Manual"]].forEach(([k,l])=>{const o=dvMk("div","dv-obj",`<div class="dv-art"><i class="dv-${k}"></i></div><b></b><small></small>`);o.dataset.o=k;o.querySelector("b").textContent=l;tray.append(o);dv.obj[k]=o});
  const chg=dvMk("button","dv-btn");chg.type="button";chg.id="dvArtBtn";chg.textContent="Change in Art Studio";chg.addEventListener("click",()=>dvPress("dBoxArt"));tray.append(chg);
  const artH=dvMk("div","dv-sh");artH.textContent="Box art";const artBox=dvMk("div","dv-artbox");artBox.id="dvArtBox";artBox.append(artH,tray);

  const igq=dvMk("button","dv-quiet");igq.type="button";igq.id="dvIgdb";igq.hidden=true;igq.textContent="More screenshots: connect IGDB (free)";
  igq.addEventListener("click",()=>{if(S.mode!=="details"||!window.Setup)return;BS.notes.closeDetails(true);play_("panel");Setup.open({page:"igdb"})});
  media.append(sh,$("dShots"),igq,artBox);

  const copy=sec("copy"),cL=col(),cR=col(),rows=dvMk("div","dv-kvs");rows.id="dvCopyRows";
  const row=(k,label,btn,act)=>{const r=dvMk("div","dv-kv",'<span class="k"></span><span class="v"><span class="t"></span></span>');r.dataset.k=k;r.querySelector(".k").textContent=label;
    if(btn){const b=dvMk("button","dv-mini");b.type="button";b.id="dvC-"+k;b.textContent=btn;b.addEventListener("click",act);r.lastChild.append(b)}rows.append(r);dv.crow[k]=r};
  row("file","File");row("size","Size");row("ver","Version");
  row("emu","Emulator","Change",()=>dvPress("dGameEmu"));
  row("setup","Set up for me","Set up",()=>{const g=curGame(),s=g&&shelfFor(g);if(!s||!window.Setup||S.mode!=="details")return;BS.notes.closeDetails(true);play_("panel");Setup.open({page:s.id})});
  row("man","Manual","Open",()=>dvPress(BS.reader.hasManual(curGame())?"dManual":"dChooseManual"));
  row("art","Box art","Change",()=>dvPress("dBoxArt"));
  dv.crow.setup.hidden=true;cL.append(rows,$("dHow"));
  [["dvRen","Rename on the shelf","dRename"],["dvAdd","Add to another shelf…","dAddTo"],["dvCol","Add to one of My shelves","dCols"],["dvHide","Hide from the shelf","dHide"]].forEach(([id,l,t])=>{const b=dvMk("button","dv-act");b.type="button";b.id=id;b.textContent=l;b.dataset.for=t;b.addEventListener("click",()=>dvPress(t));cR.append(b)});
  cR.append(d.querySelector(".d-adv"));copy.append(cL,cR);
  navT.append(bump("dv-rb",1));
  const foot=dvMk("div","dv-foot");foot.setAttribute("aria-hidden","true");
  hero.after(nav);nav.after(ov,ach,media,copy);d.after(foot);dvShow("overview");

  if(window.IntersectionObserver)new IntersectionObserver(es=>{const v=$("dVideo");if(!v.getAttribute("src")||S.mode!=="details"||S.PV.held)return;for(const e of es){if(e.isIntersecting){if(v.paused)v.play().catch(()=>{})}else if(!v.paused)v.pause()}},{root:d,threshold:.2}).observe($("dMedia"));

  $("dVideo").addEventListener("play",()=>{if(S.mode==="details"&&dv.cur!=="overview")$("dVideo").pause()});
}
function dvShot(u){const pu=u?BS.art.thumb(u,512):"";if(!pu||dv.poster===pu)return;dv.poster=pu;$("dvVid").classList.remove("dv-empty");dvPic(pu,x=>{if(dv.poster===x)$("dMediaIn").style.backgroundImage=dvUrl(x)})}
function dvList(){return DV_SECS.map(x=>dv.secs[x[0]]).filter(s=>s&&!s.hidden)}
function dvNavH(){return dv.nav?dv.nav.offsetHeight:0}
function dvClearBottom(pr){const h=$("hints");if(!h||h.hidden)return pr.bottom;const r=h.getBoundingClientRect();return r.height&&r.top<pr.bottom&&r.right>pr.left?Math.min(pr.bottom,r.top-10):pr.bottom}
function dvPress(id){const b=$(id);if(b&&!b.hidden&&S.mode==="details")b.click()}
function dvShow(k){if(!dv.secs[k]||!dv.nav)return;dv.cur=k;
  for(const [x] of DV_SECS){const p=dv.secs[x];if(p)p.classList.toggle("on",x===k)}
  dv.nav.querySelectorAll(".dv-t").forEach(t=>{const on=t.dataset.s===k;t.classList.toggle("cur",on);t.setAttribute("aria-selected",String(on))});
  const g=curGame();if(!g||S.mode!=="details")return;
  {const n=dv.nav.firstChild,t=n.querySelector(".dv-t.cur");if(t&&n.scrollWidth>n.clientWidth+1){const a=n.getBoundingClientRect(),b=t.getBoundingClientRect();n.scrollLeft+=b.left-a.left-(a.width-b.width)/2}}
  if(k==="overview"){const dd=$("dDesc"),m=$("dMore");if(dd.classList.contains("clamp"))requestAnimationFrame(()=>{if(dv.cur==="overview")m.hidden=!dd.textContent||dd.scrollHeight<=dd.clientHeight+4})}
  else if(k==="ach")dvAchList(g);else if(k==="media")dvArt(g);else if(k==="copy")dvSetup(g)}
function dvGo(k){const d=$("details"),s=dv.secs[k];if(!s||s.hidden||S.mode!=="details")return;BS.preview.dMenuClose(true);dvShow(k);
  const T=Math.max(0,s.offsetTop-dvNavH()-8);if(d.scrollTop>T){d._gT=null;d.scrollTo({top:T,behavior:"auto"})}
  const f=d.querySelector(".pad-focus");if(!f||!BS.gamepad.padItems(d).includes(f))BS.overlays.padSet(d,BS.gamepad.padItems(s)[0]||$("dPlay"))}
function dvJump(dir){if(S.mode!=="details")return;const L=dvList();if(!L.length)return;let i=L.findIndex(s=>s.dataset.s===dv.cur);if(i<0)i=0;
  const j=i+(dir>0?1:-1);if(j<0||j>=L.length)return;dvGo(L[j].dataset.s);play_("tick",{dir:dir>0?1:-1})}
function dvCapGlyph(pad){const c=$("dvCapG"),t=$("dvTrG"),k=pad?"p":"k";if(dv.glyphs===k+BS.padui.glyphStyle())return;dv.glyphs=k+BS.padui.glyphStyle();
  if(c)c.innerHTML=pad?BS.padui.glyph("R3"):'<span class="g">V</span>';if(t)t.innerHTML=pad?BS.padui.glyph("x"):'<span class="g">Enter</span>';
  const t2=$("dvTr2");if(t2)t2.innerHTML=pad?`<i></i>${BS.padui.glyph("↔")}<span>Volume</span><i></i>${BS.padui.glyph("tri")}<span>Full screen</span>`:'<i></i><span class="g">← →</span><span>Volume</span>';
  if(dv.nav){const b=dv.nav.querySelectorAll(".dv-bump");b[0].innerHTML=pad?BS.padui.glyph("L1"):'<span class="g">Q</span>';b[1].innerHTML=pad?BS.padui.glyph("R1"):'<span class="g">E</span>'}}
function dvFavPaint(){const b=$("dFav"),g=curGame();if(!b)return;const ok=!!g&&isGame(g),on=ok&&BS.library.isFav(g);b.hidden=!ok;b.classList.toggle("set",on);b.setAttribute("aria-pressed",String(on));
  const q=$("dBoxArtQuick");if(q)q.hidden=!(g&&((g.kind==="rom"&&api.artStudio)||(g.kind==="steam"&&api.pcCoverOptions)));
  const rq=$("dRenameQuick");if(rq)rq.hidden=!(g&&api.renameGame&&((g.kind==="rom"&&g.file)||g.kind==="steam"));
  b.setAttribute("aria-label",on?"Remove from favorites":"Add to favorites");b.title=on?"In your favorites (H takes it out)":"Add to your favorites (H)"}
function dvTrainerPaint(){const b=$("dTrainerQuick"),g=curGame();if(!b)return;const ok=!!g&&isGame(g);if(!ok){b.hidden=true;return}b.hidden=false;const has=S.cfgInfo&&S.cfgInfo.config.games&&S.cfgInfo.config.games[g.id]&&S.cfgInfo.config.games[g.id].trainer;b.classList.toggle("set",!!has);b.title=has?`Trainer: ${has} (click to change, right-click to remove)`:"Link Trainer (.exe)";b.setAttribute("aria-label",has?"Trainer linked":"Link Trainer")}
function dvStatusPaint(g){const b=$("dvStatus");if(!b)return;const e=DV_STATUS.find(x=>x[0]===statusOf(g))||DV_STATUS[0];b.dataset.v=e[0];b.firstChild.textContent=e[1];
  b.setAttribute("aria-label",`Status: ${e[1]}. Press for the next one`);b.title=`Status: ${e[1]} (press for the next one)`}
function dvCycleStatus(g){if(!g||!isGame(g)||S.mode!=="details")return;const i=Math.max(0,DV_STATUS.findIndex(x=>x[0]===(statusOf(g)||"notstarted"))),nx=DV_STATUS[(i+1)%DV_STATUS.length][0];dvSetStatus(g,nx==="notstarted"?"":nx)}
async function dvSetStatus(g,v){if(!g||!isGame(g)||!api.gameStatus)return;v=v||"";const c=S.cfgInfo&&S.cfgInfo.config;
  if(c){c.games=Object.assign({},c.games);const o=Object.assign({},c.games[g.id]);if(v)o.status=v;else delete o.status;if(Object.keys(o).length)c.games[g.id]=o;else delete c.games[g.id]}
  dvStatusPaint(g);play_("tick",{dir:1});
  try{const r=await api.gameStatus(g.id,v);if(r&&r.games&&S.cfgInfo)S.cfgInfo.config.games=r.games}catch(e){BS.overlays.toast(String(e&&e.message||e))}
  if(S.mode==="details"&&curGame()===g)dvStatusPaint(g);
  BS.home.autoStatusChanged()}
const dvAgo=t=>{const d=Math.floor((Date.now()-t)/864e5);return d<1?"today":d<2?"yesterday":d<14?d+" days ago":d<61?Math.round(d/7)+" weeks ago":d<730?Math.round(d/30.4)+" months ago":Math.round(d/365)+" years ago"};
function dvArt(g){if(!g||g.kind!=="rom")return;const a=g.art||{},s=shelfFor(g),st=stOf(g),man=Array.isArray(a.manual)?a.manual:[],same=dv.gid===String(g.id);dv.gid=String(g.id);
  const no="No scan yet",O={front:[!!a.front,a.front?"On file":no,BS.art.frontUrl(g)],back:[!!a.back,a.back?"On file":no,a.back],spine:[!!a.spine,a.spine?"On file":no,a.spine],
    disc:[!!a.disc,a.disc?"On file":no,a.disc],manual:[man.length>0,man.length?`${man.length} pages`:g.manualMiss?"None found online":"Not yet",man[0]]};
  for(const k of Object.keys(O)){const [ok,txt,u]=O[k],o=dv.obj[k],pic=o.querySelector(".dv-art i"),sm=o.querySelector("small");
    o.classList.toggle("miss",!ok);sm.textContent=txt;sm.classList.toggle("ok",ok);if(k==="disc")o.querySelector("b").textContent=s?BS.insert.mediaWord(s.id):"Disc";
    if(k==="spine"){const sb=st.spineBand||{};pic.style.setProperty("--sb",sb.bg||"#2c2c35");pic.style.setProperty("--sf",sb.fg||"#c3c3cf");pic.textContent=a.spine?"":g.title}
    const want=typeof u==="string"&&u?BS.art.thumb(u,k==="spine"||k==="disc"?160:220):"";if(!same)pic.style.backgroundImage="";pic.dataset.want=want;
    dvPic(want,x=>{if(pic.dataset.want===x)pic.style.backgroundImage=x?dvUrl(x):""})}
  const ba=$("dBoxArt");$("dvArtBtn").hidden=!ba||ba.hidden}
function dvCopy(g){const R=dv.crow,a=g.art||{},s=shelfFor(g)||{},man=Array.isArray(a.manual)?a.manual:[];
  const set=(k,v,ok)=>{const r=R[k];r.hidden=!v;const t=r.querySelector(".t");t.textContent=v||"";t.classList.toggle("ok",!!ok)};
  const btn=(k,show,label)=>{const b=$("dvC-"+k);if(!b)return;b.hidden=!show;if(label)b.textContent=label};
  const fn=String(g.file||"").split(/[\\/]/).pop();set("file",fn);
  set("size",[fmtSize(g.sizeBytes),g.discs&&g.discs.length>1?g.discs.length+" discs":""].filter(Boolean).join(" · "));
  const rev=(fn.match(/\((Rev[ ._-]?[\w.]+|v\d[\w.]*)\)/i)||[])[1]||"";set("ver",[g.region,rev.replace(/^rev[ ._-]?/i,"Rev ")].filter(Boolean).join(" · "));
  const own=BS.applyUi.gameEmu(g),ge=$("dGameEmu");set("emu",own?BS.applyUi.emuLabel(own):`${s.emulatorName||"Emulator"}, the shelf's`);btn("emu",!!ge&&!ge.hidden);
  const cm=$("dChooseManual");set("man",man.length?`${man.length} pages`:g.manualMiss?"None found online":"Not found yet",man.length>0);btn("man",man.length>0||(!!cm&&!cm.hidden),man.length?"Open":"Find");
  const parts=[a.front&&"front",a.back&&"back",a.spine&&"spine",a.disc&&BS.museumUi.lcWord(s.id?BS.insert.mediaWord(s.id):"Disc")].filter(Boolean),w=parts.length>1?parts.slice(0,-1).join(", ")+" and "+parts[parts.length-1]:parts[0]||"";
  set("art",w?w[0].toUpperCase()+w.slice(1):"No scan yet",parts.length===4);const ba=$("dBoxArt");btn("art",!!ba&&!ba.hidden);
  ["dvRen","dvAdd","dvCol","dvHide"].forEach(id=>{const b=$(id),t=b&&$(b.dataset.for);if(b)b.hidden=!t||t.hidden})}
function dvSetup(g){const r=dv.crow.setup;if(!r)return;const s=g&&g.kind==="rom"?shelfFor(g):null;if(!s||!s.emulator||!api.emuSetupStatus){r.hidden=true;return}
  const put=st=>{if(curGame()!==g||S.mode!=="details")return;const ok=!!(st&&st.supported);r.hidden=!ok;if(!ok)return;const done=!!st.done,t=r.querySelector(".t");
    t.textContent=done?"✓ Done":"Not yet";t.classList.toggle("ok",done);$("dvC-setup").textContent=done?"Change":"Set up"};
  if(dv.es.has(s.id)){put(dv.es.get(s.id));return}r.hidden=true;dv.es.set(s.id,null);
  Promise.resolve(api.emuSetupStatus(s.id)).then(st=>{dv.es.set(s.id,st||{});put(st)}).catch(()=>dv.es.delete(s.id))}
function dvAchP(g){const s=g&&shelfFor(g);if(!g||g.kind!=="rom"||!BS.ach.raHas(s))return null;const p=BS.ach.RA.game.get(s.id+"|"+g.title);return p&&p.total?p:null}
const dvWhen=d=>{const t=new Date(String(d).replace(" ","T")).getTime();return isNaN(t)?BS.ach.achDate(d):dvAgo(t)};
function dvAchPaint(g){if(!dv.nav||!g||curGame()!==g)return;const s=shelfFor(g),p=dvAchP(g),L=p&&Array.isArray(p.achievements)?p.achievements:[];
  dv.achChip.hidden=!p;if(p)dv.achChip.lastChild.textContent=`${p.earned} of ${p.total}`;
  const am=$("dvAchSum");am.hidden=!p;
  if(p){am.querySelector(".dv-ash span").textContent=`${p.earned} of ${p.total} · ${BS.ach.achPts(p)}`;am.querySelector(".dv-bar i").style.transform=`scaleX(${Math.min(1,p.earned/p.total)})`;
    const last=L.filter(a=>a.earned&&a.date).sort((a,b)=>String(b.date).localeCompare(String(a.date)))[0];
    am.querySelector("small").textContent=[last?`Last: ${last.title}, ${dvWhen(last.date)}`:"None unlocked yet",`Unlocks in ${BS.ach.achSrc(s)}`].join(" · ")}
  const kv=$("dvAchKv");kv.textContent="";
  const add=(k,v,ok)=>{const r=dvMk("div","dv-kv",'<span class="k"></span><span class="v"><span class="t"></span></span>');r.querySelector(".k").textContent=k;const t=r.querySelector(".t");t.textContent=v;t.classList.toggle("ok",!!ok);kv.append(r)};
  if(BS.ach.raHas(s)){add("Unlocks in",BS.ach.achSrc(s)+(!BS.ach.achLocal(s)&&BS.ach.RA.profile?", signed in":""),!BS.ach.achLocal(s)&&!!BS.ach.RA.profile);
    const rare=L.filter(a=>a.earned&&a.rarity!=null).sort((a,b)=>a.rarity-b.rarity)[0];if(rare)add("Rarest you have",`${rare.title} · ${rare.rarity}%`);
    if(p&&p.mastered)add("Set",String(p.mastered)[0].toUpperCase()+String(p.mastered).slice(1),true)}
  kv.hidden=!kv.childElementCount;if(dv.cur==="ach")dvAchList(g)}
function dvAchList(g){const L=$("dvAchList"),F=$("dvAchF"),box=$("dvAchL");if(!L||!g)return;const p=dvAchP(g),all=p&&Array.isArray(p.achievements)?p.achievements:[];
  box.hidden=!all.length;if(!all.length){L.textContent="";L.dataset.k="";return}
  F.querySelectorAll(".dv-pill").forEach(b=>{const on=b.dataset.f===dv.achF;b.classList.toggle("on",on);b.setAttribute("aria-pressed",String(on))});
  const key=[g.id,dv.achF,p.earned,all.length].join("|");if(L.dataset.k===key)return;L.dataset.k=key;L.textContent="";
  const shown=all.filter(a=>dv.achF==="all"||(dv.achF==="got"?a.earned:!a.earned)),MAX=60;
  const pts=a=>{if(p.unit==="G")return `${a.points} G`;if(p.unit==="trophy"){const t=BS.ach.achType(a.type);return t?t[1]:"Trophy"}return a.points===1?"1 pt":`${a.points} pts`};
  for(const a of shown.slice(0,MAX)){const b=dvMk("button","dv-arow"+(a.earned?" got":""));b.type="button";const im=dvMk("img");im.alt="";im.loading="lazy";im.decoding="async";im.src=BS.ach.achImg(a);
    const tx=dvMk("span","dv-atx"),t=dvMk("b"),ds=dvMk("small"),r=dvMk("span","dv-ar");t.textContent=a.title;ds.textContent=a.desc||"";
    r.textContent=`${pts(a)} · ${a.earned?(a.date?dvWhen(a.date):"unlocked"):"locked"}`;tx.append(t,ds);b.append(im,tx,r);b.title=a.desc||a.title;b.addEventListener("click",()=>BS.ach.openAchievements());L.append(b)}
  if(shown.length>MAX){const m=dvMk("button","dv-btn");m.type="button";m.textContent=`See all ${shown.length}`;m.addEventListener("click",()=>BS.ach.openAchievements());L.append(m)}
  if(!shown.length){const e=dvMk("p","dv-how");e.textContent=dv.achF==="got"?"None unlocked yet.":"Every one is unlocked.";L.append(e)}}
function dvFill(g){const d=$("details");if(!d.classList.contains("dv2")||!g)return;const s=shelfFor(g)||{},i=g.info||{},rom=g.kind==="rom",game=rom||g.kind==="steam",gid=String(g.id!=null?g.id:g.title);
  app.style.setProperty("--dv-tint",stOf(g).glow||"#9d8cff");
  {const imgs=[i.bg||null,...(i.shots||[]),(g.art&&g.art.hero)||null,BS.art.frontUrl(g)||null].filter(Boolean).filter((v,k,a)=>a.indexOf(v)===k);dvFullRun(gid,imgs)}

  const shots=rom&&i.shots||[],art=(rom&&i.bg)||(g.art&&g.art.hero)||shots[0]||BS.art.frontUrl(g)||"",post=(rom&&i.bg)||shots[0]||(g.art&&g.art.hero)||"";

  const pu=post?BS.art.thumb(post,512):"";if(dv.poster!==pu){dv.poster=pu;$("dMediaIn").style.backgroundImage="";dvPic(pu,u=>{if(dv.poster===u)$("dMediaIn").style.backgroundImage=u?dvUrl(u):""})}
  $("dvVid").classList.toggle("dv-empty",!pu);$("dvNone").textContent=$("dTrailer").hidden?"No trailer or screenshots yet":"Trailer";$("dvVid").hidden=!game;

  $("dKicker").textContent=`${s.name||"Blackstone"}  ›  Details`;
  const h=S.HIST[g.id]||{},ms=h.ms||(g.kind==="steam"&&g.minutes?g.minutes*60000:0),np=+i.players,pl=i.players?(np>1?`1–${np} players`:np===1?"1 player":`${i.players} players`):"";
  {const F=game?[BS.library.yearOf(g),i.dev,BS.library.genreOf(g),rom?pl:"",ms?BS.overlays.fmtPlay(ms)+" played":""].filter(Boolean):[],fe=$("dvFacts");fe.textContent="";
    F.forEach((t,k)=>{if(k){const x=dvMk("i");x.textContent="·";x.setAttribute("aria-hidden","true");fe.append(x)}const e=dvMk("span");e.textContent=String(t);fe.append(e)});fe.hidden=!F.length}
  if(game){const ch=$("dChips");ch.textContent="";const chip=(t,cls)=>{if(!t)return;const c=dvMk("span","chipx"+(cls?" "+cls:""));c.textContent=t;ch.append(c)};
    if(g.kind==="steam"){chip(BS.shuffle.PC_SRC[g.source]||"Steam");if(g.port)chip("Port")}
    chip([rom&&i.rating?`★ ${(+i.rating).toFixed(1)}`:"",i.metacritic?`Critics ${i.metacritic}`:""].filter(Boolean).join(" · "),"score");
    if(rom)ch.append(dv.achChip);
    const age=rom&&i.esrb?String(i.esrb).replace(/ - .*$/,"").trim():"";chip(age?(age.length<=4?"Rated "+age:age):"","esrb");
    if(rom&&g.compat)chip(`Xenia: ${g.compat}`,/playable|gameplay/i.test(g.compat)?"score":"")}

  if(rom){const grid=$("dGrid");grid.textContent="";
    [["Developer",i.dev],["Publisher",i.pub&&i.pub!==i.dev?i.pub:""],["Released",i.release||i.year?BS.nav.fmtRelease(i.release,i.year):""],["Genre",i.genres?String(i.genres).replace(/;/g,", "):""],["Series",i.series],
      ["Players",pl?pl+(i.coop==="true"?", co-op":""):""],["Region",g.region],["Last played",h.last?fmtDate(h.last/1000):""],["Time played",ms?BS.overlays.fmtPlay(ms):""],["Launches",h.count?String(h.count):""],["How long to beat",i.hltb]]
      .forEach(([k,v])=>{if(v==null||String(v).trim()==="")return;const r=dvMk("div"),dt=dvMk("dt"),dd=dvMk("dd");dt.textContent=k;dd.textContent=String(v);dd.title=String(v);r.append(dt,dd);grid.append(r)});
    const si=$("dSecInfo");if(si)si.hidden=!grid.childElementCount}

  {const lab=(id,t)=>{const b=$(id);if(!b)return;const sp=b.querySelector("span");if(sp)sp.textContent=t;else b.textContent=t};
    lab("dManual",BS.reader.hasManual(g)?"Read the manual":"Read the booklet");lab("dInspect","Inspect the case");lab("dGameEmu","Choose emulator");lab("dBoxArt","Box art");lab("dBoxArtPc","Box art");lab("dCols","Add to My shelves");lab("dHide","Hide");
    {const b=$("dTrailerPick");if(b)b.hidden=!(rom&&g.file&&api.trailerChoices&&BS.preview.pvMode()!=="off")}
    $("dMoreBtn").hidden=![...$("dMenu").querySelectorAll("button")].some(b=>!b.hidden)}
  {const dd=$("dDesc");$("dMore").textContent=dd.classList.contains("clamp")?"More":"Less"}

  const show={overview:true,ach:rom&&(!BS.ach.RA.on||BS.ach.raHas(s)),media:rom||!$("dShots").hidden,copy:rom};
  for(const [k] of DV_SECS){const sc=dv.secs[k];if(sc)sc.hidden=!show[k];const t=dv.nav.querySelector(`.dv-t[data-s="${k}"]`);if(t)t.hidden=!show[k]}
  dv.nav.hidden=Object.values(show).filter(Boolean).length<2;
  $("dvAchOff").hidden=!(rom&&!BS.ach.RA.on&&!BS.ach.achLocal(s));
  $("dvShotsH").hidden=$("dShots").hidden;$("dvArtBox").hidden=!rom;
  $("dvIgdb").hidden=!(rom&&!ANDROID&&((i.shots||[]).length<6)&&!BS.details.igdbOn()&&!(S.cfgInfo&&S.cfgInfo.config&&S.cfgInfo.config.ui&&S.cfgInfo.config.ui.moreShots===false));
  BS.preview.dvSndPaint();dvFavPaint();dvTrainerPaint();dvStatusPaint(g);dvAchPaint(g);if(rom)dvCopy(g);
  if(dv.fg!==gid){dv.fg=gid;dv.achF="all";dv.es.clear();dvShow("overview")}else dvShow(show[dv.cur]?dv.cur:"overview");
  $("dvCap").hidden=!rom;dvCapGlyph(BS.padui.showPad())}
dvBuild();
BS.details2={DV_ICO,DV_SECS,DV_STATUS,dv,dvAchList,dvAchP,dvAchPaint,dvAgo,dvArt,dvBuild,dvCapGlyph,dvClearBottom,dvCopy,dvCycleStatus,dvFavPaint,dvFill,dvFullRun,dvFullStop,dvGo,dvJump,dvList,dvMk,dvNavH,dvPic,dvPress,dvSetStatus,dvSetup,dvShot,dvShow,dvStatusPaint,dvTrainerPaint,dvUrl,dvWhen,statusOf};
})();
