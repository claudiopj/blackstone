(function(){
"use strict";
const BS=window.BS,S=BS.S;
const {$,PADMAP,api,cur,fmtDay,isGame,play_,save,shelfFor}=BS.core;
const tvS={list:[],i:0,tok:0,ch:"ads",heldAd:null,heldFor:null,guide:null,gi:0,loaded:false,ads:[],bad:new Set(),want:null,dirty:false,saveT:0};
const tvVol=()=>{const st=BS.museumRoom.musStyle();return S.soundOn&&!st.tvMute?Math.max(0,Math.min(1,((S.cfgInfo&&S.cfgInfo.config.ui.volume)!=null?S.cfgInfo.config.ui.volume:.7)*.9*Math.max(0,Math.min(1,st.tvVol==null?1:+st.tvVol)))):0};
const tvOwned=a=>{if(!a||a.console||!a.rom)return null;const sh=S.allShelves.find(x=>x.id===a.sysId);const g=sh&&(sh.items||[]).find(x=>x.kind==="rom"&&String(x.file||"").toLowerCase()===a.rom);return g?{sh,g}:null};
async function tvLoad(){let l=[];try{l=await api.tvList()||[]}catch{}tvS.loaded=true;tvS.ads=Array.isArray(l)?l:[];return tvS.ads}
const tvMix=a=>a.map(x=>[Math.random(),x]).sort((p,q)=>p[0]-q[0]).map(x=>x[1]);
function tvAdList(l){const sys=((Museum.current()||{}).row||{}).id;l=l.filter(a=>a&&a.key&&!tvS.bad.has(a.key));return [].concat(...[l.filter(a=>!a.console&&a.sysId===sys),l.filter(a=>!a.console&&a.sysId!==sys),l.filter(a=>a.console&&a.sysId===sys),l.filter(a=>a.console&&a.sysId!==sys)].map(tvMix))}
async function tvProgram(ch){if(ch==="trailers")return tvTrailerCards();if(ch==="recent")return tvRecentCards();
  const ads=tvAdList(await tvLoad());if(ch==="ads")return ads;

  const src=[ads,tvTrailerCards(),tvRecentCards()].filter(x=>x.length),out=[];for(let k=0;out.length<150&&src.some(x=>k<x.length);k++)tvMix(src.filter(x=>k<x.length)).forEach(x=>out.push(x[k]));return out}
function tvStart(first){tvTune(first)}
async function tvTune(first){clearInterval(tvS.slideT);tvS.slideT=0;const tok=++tvS.tok;if(!Museum.tvPowered())return;const ch=tvCh();
  if(first==null&&tvS.want)first=tvS.want.key;tvS.want=null;if(first==null)first=tvLastKey(ch);if(tvS.guide)tvGuideClose(true);
  if(ch==="ads"||ch==="mix"){Museum.tvStatic();BS.museumUi.museumSelect(Museum.current())}
  const L=await tvProgram(ch);if(tok!==tvS.tok||!Museum.tvPowered()||tvCh()!==ch)return;
  let i=0;if(first!=null){const fk=typeof first==="object"?first.key:first;i=L.findIndex(e=>e.key===fk);if(i<0){const e=typeof first==="object"?first:tvEntry(fk);if(e&&!tvS.bad.has(fk))L.unshift(e);i=0}}
  tvS.list=L;tvS.i=i;tvS.ch=ch;tvPlayCur();

  tvS.slideT=setInterval(()=>{if(S.mode!=="museum"||!Museum.tvPowered()){clearInterval(tvS.slideT);tvS.slideT=0;return}const e=tvS.list[tvS.i];if(e&&e.card&&!tvS.guide&&performance.now()-tvS.slideAt>=(e.meta.trailer?9000:6000))tvNext(1,true)},1000)}
async function tvPlayCur(){const tok=++tvS.tok;if(!Museum.tvPowered())return;const L=tvS.list;if(!L.length){Museum.tvStatic();BS.museumUi.museumSelect(Museum.current());BS.museumUi.renderMusHints();tvGuideMarks();return}
  if(!(tvS.i>=0&&tvS.i<L.length))tvS.i=0;const e=L[tvS.i];tvRemember(e.key);
  if(e.card){tvS.slideAt=performance.now();Museum.tvCard(Object.assign({},e.card,{n:`${tvS.i+1} / ${L.length}`}),e.meta);BS.museumUi.renderMusHints();tvGuideMarks();return}
  const ad=e;Museum.tvStatic();BS.museumUi.museumSelect(Museum.current());let url=null;try{url=await api.tvLocal(ad)}catch{}
  if(tok!==tvS.tok||!Museum.tvPowered())return;
  if(!url){api.log&&api.log("TV: couldn't fetch "+ad.title);tvDrop(ad);return tvPlayCur()}
  Museum.tvShow(url,{title:ad.title,year:ad.year,game:ad.game||"",sysId:ad.sysId,rom:ad.rom,console:!!ad.console,key:ad.key},tvVol());BS.museumUi.renderMusHints();tvGuideMarks()}
function tvEntry(key){if(!key)return null;return tvS.ads.find(a=>a&&a.key===key)||(/^tr:/.test(key)?tvTrailerAll():/^rp:/.test(key)?tvRecentCards(60):[]).find(e=>e.key===key)||null}
function tvDrop(e){tvS.bad.add(e.key);const k=tvS.list.indexOf(e);if(k>=0){tvS.list.splice(k,1);if(k<tvS.i)tvS.i--}if(tvS.i>=tvS.list.length)tvS.i=0}
function tvFailed(){const e=tvS.list[tvS.i],m=Museum.tvMeta();if(!e||e.card||(m&&m.key&&m.key!==e.key))return;api.log&&api.log("TV: couldn't play "+e.title);tvDrop(e);tvPlayCur()}
function tvNext(d,auto){if(!Museum.tvPowered()||!tvS.list.length)return;tvS.i=(tvS.i+d+tvS.list.length)%tvS.list.length;if(!auto){play_("tick",{dir:d});tvSaveSoon()}tvPlayCur()}
function tvLastKey(ch){const t=S.cfgInfo&&S.cfgInfo.config.ui.tvLast;return t&&typeof t[ch]==="string"?t[ch]:null}
function tvRemember(key){if(!S.cfgInfo||!key)return;const ui=S.cfgInfo.config.ui;if(ui.tvLast&&ui.tvLast[tvS.ch]===key)return;ui.tvLast=Object.assign({},ui.tvLast,{[tvS.ch]:key});tvS.dirty=true}
function tvSaveSoon(){clearTimeout(tvS.saveT);tvS.saveT=setTimeout(tvFlush,1500)}
function tvFlush(){clearTimeout(tvS.saveT);tvS.saveT=0;if(!tvS.dirty||!S.cfgInfo)return;tvS.dirty=false;api.saveConfig(S.cfgInfo.config).catch(()=>{})}
const TV_BANDS=["ads","trailers","recent","mix"],TV_NAMES={ads:"Vintage commercials",trailers:"Game trailers",recent:"Recently played",mix:"Shuffle all"};
function tvCh(){const c=BS.museumRoom.musStyle().tvCh;return TV_BANDS.includes(c)?c:"ads"}
function tvBand(d){const i=TV_BANDS.indexOf(tvCh());BS.museumRoom.musSetOpt("tvCh",TV_BANDS[(i+d+TV_BANDS.length)%TV_BANDS.length]);play_("tick",{dir:d})}
const tvCover=g=>{const u=g.art&&g.art.front;return typeof u==="string"&&u?(/^bsfile:/.test(u)?u+(u.includes("?")?"&":"?")+"t=512":u):null};
function tvTrailerAll(){const L=[];S.allShelves.forEach(sh=>{if(sh.kind!=="console")return;BS.home.ownItems(sh).forEach(g=>{if(isGame(g)&&g.info&&g.info.video){const key="tr:"+sh.id+"|"+String(g.file||g.id||"").toLowerCase(),y=BS.library.yearOf(g);
  L.push({key,sh,g,card:{kind:"trailer",title:g.title,sub:[sh.name,y].filter(Boolean).join(" · "),line:"Trailer · "+BS.padui.okWord()+" to watch",img:tvCover(g)},meta:{key,game:g.title,title:g.title+" trailer",sysId:sh.id,rom:String(g.file||"").toLowerCase(),video:g.info.video,trailer:true,year:y}})}})});return L}
function tvTrailerCards(){const sys=((Museum.current()||{}).row||{}).id,L=tvTrailerAll();return [...tvMix(L.filter(x=>x.sh.id===sys)),...tvMix(L.filter(x=>x.sh.id!==sys))].slice(0,60)}
function tvRecentCards(n){const L=[],seen=new Set();S.allShelves.forEach(sh=>{if(sh.kind!=="console"&&sh.kind!=="steam")return;BS.home.ownItems(sh).forEach(g=>{const h=isGame(g)&&S.HIST[g.id];if(h&&h.count&&h.last&&!seen.has(g.id)){seen.add(g.id);L.push({sh,g,h})}})});
  L.sort((a,b)=>b.h.last-a.h.last);return L.slice(0,n||20).map(({sh,g,h})=>{const key="rp:"+g.id,line=["Played "+fmtDay(h.last/1000),h.ms?BS.overlays.fmtPlay(h.ms):"",h.count>1?h.count+" sessions":""].filter(Boolean).join(" · ");return {key,sh,g,card:{kind:"recent",title:g.title,sub:sh.name,line,img:tvCover(g)},meta:{key,game:g.title,title:g.title,sysId:sh.id,rom:String(g.file||"").toLowerCase(),recent:true,line}}})}
function tvRefreshHeld(){const g=BS.museumUi.musHand().game,key=g&&g._g&&g._sh?g._sh.id+"|"+g._g.file:null;if(key===tvS.heldFor)return;tvS.heldFor=key;tvS.heldAd=null;if(!key||!BS.museumRoom.musStyle().tv||!api.tvAdFor)return;api.tvAdFor(g._sh.id,g._g.file).then(a=>{if(tvS.heldFor===key){tvS.heldAd=a||null;BS.museumUi.renderMusHints()}}).catch(()=>{})}
const TV_TABS=[["ads","Commercials"],["trailers","Trailers"],["recent","Recently played"],["mix","Shuffle all"]];
const tvFavs=()=>{const f=S.cfgInfo&&S.cfgInfo.config.ui.tvFavs;return Array.isArray(f)?f:[]};
const tvSelWide=()=>{const c=window.Museum&&Museum.current&&Museum.current();return !!(c&&c.wide&&c.wide.tv)};
function tvGuideData(tab){const order=id=>{const k=S.allShelves.findIndex(x=>x.id===id);return k<0?999:k},nameOf=id=>{const sh=S.allShelves.find(x=>x.id===id);return (sh&&sh.name)||String(id||"").toUpperCase()};
  const ad=a=>{const o=tvOwned(a);return {key:a.key,ch:"ads",sys:a.sysId,title:a.console?a.title:(a.game||a.title),sub:[a.console?"Console ad":"Commercial",a.year].filter(Boolean).join(" · "),img:o?tvCover(o.g):null,ph:a.console?"AD":"",ad:a}};
  const card=e=>({key:e.key,ch:e.meta.trailer?"trailers":"recent",sys:e.sh.id,title:e.g.title,sub:e.meta.trailer?["Trailer",e.meta.year].filter(Boolean).join(" · "):e.meta.line,img:e.card.img,meta:e.meta});
  const ads=()=>tvS.ads.filter(a=>a&&a.key&&!tvS.bad.has(a.key)).map(ad).sort((p,q)=>(p.ad.console?1:0)-(q.ad.console?1:0)||String(p.title).localeCompare(String(q.title)));
  const trs=()=>tvTrailerAll().map(card).sort((p,q)=>String(p.title).localeCompare(String(q.title))),rec=()=>tvRecentCards(60).map(card);
  const all=tab==="ads"?ads():tab==="trailers"?trs():tab==="recent"?rec():[...ads(),...trs(),...rec()];

  const by=new Map();all.forEach(it=>{if(!by.has(it.sys))by.set(it.sys,[]);by.get(it.sys).push(it)});let ids=[...by.keys()];if(tab!=="recent")ids.sort((a,b)=>order(a)-order(b));
  const out=[];if(tab==="mix")out.push({name:"",items:[{key:"__mix",ch:"mix",title:"Shuffle everything",sub:"Commercials, trailers and what you played lately, mixed",ph:"⤨"}]});
  const fv=new Set(tvFavs()),favs=all.filter(it=>fv.has(it.key));if(favs.length)out.push({name:"★ Favourites",items:favs});
  ids.forEach(id=>out.push({name:nameOf(id),items:by.get(id)}));return out}
function tvGuideOpen(tab){if(tvS.guide){tvGuideClose();return}if(S.mode!=="museum")return;if(S.musRoom.open)BS.museumRoom.musRoomClose();
  const el=document.createElement("div");el.className="tv-guide";el.setAttribute("role","dialog");el.setAttribute("aria-label","TV guide");
  el.innerHTML='<div class="tg-head"><div class="tg-title"><b>TV Guide</b><span class="tg-nowline"></span></div><button type="button" class="tg-x" aria-label="Close the guide">✕</button></div><div class="tg-tabs" role="tablist"></div><div class="tg-list"></div><div class="tg-dock"></div>';
  el.querySelector(".tg-x").addEventListener("click",()=>{BS.padui.setInput("pointer");tvGuideClose()});
  $("museum").appendChild(el);tvS.guide={el,items:[],tab:TV_BANDS.includes(tab)?tab:tvCh(),sig:""};Museum.setGuideView&&Museum.setGuideView(true);
  tvGuideRender(true);requestAnimationFrame(()=>{if(tvS.guide&&tvS.guide.el===el)el.classList.add("on")});play_("panel");BS.museumUi.renderMusHints();

  tvLoad().then(()=>{const G=tvS.guide;if(G&&G.el===el&&(G.tab==="ads"||G.tab==="mix"))tvGuideRender(false)})}
function tvGuideRender(toNow){const G=tvS.guide;if(!G)return;const el=G.el,keep=!toNow&&G.items[tvS.gi]?G.items[tvS.gi].key:null,L=el.querySelector(".tg-list"),fv=new Set(tvFavs());
  L.innerHTML="";G.items=[];G.sig="";
  tvGuideData(G.tab).forEach(gr=>{if(gr.name){const h=document.createElement("div");h.className="tg-sys";h.textContent=gr.name;L.appendChild(h)}
    gr.items.forEach(it=>{const k=G.items.length,r=document.createElement("div");r.className="tg-row"+(fv.has(it.key)?" fav":"");r.dataset.i=k;r.setAttribute("role","option");
      r.innerHTML='<span class="tg-art"></span><span class="tg-txt"><b></b><i></i></span><span class="tg-now">On now</span><button type="button" class="tg-star" aria-label="Favourite">★</button>';
      const art=r.firstChild;if(it.img){const im=document.createElement("img");im.loading="lazy";im.decoding="async";im.alt="";im.src=BS.art.thumb(it.img,64);im.onerror=()=>{im.remove();art.textContent=(it.title||"?").slice(0,1)};art.appendChild(im)}else{art.textContent=it.ph||(it.title||"?").slice(0,1);art.classList.add("ph")}
      r.querySelector("b").textContent=it.title||"";r.querySelector("i").textContent=it.sub||"";if(it.key==="__mix")r.querySelector(".tg-star").remove();
      r.addEventListener("click",ev=>{BS.padui.setInput("pointer");tvS.gi=k;G.moved=true;if(ev.target.closest(".tg-star")){tvGuidePaint();tvGuideFav();return}tvGuidePick()});
      L.appendChild(r);G.items.push(it)})});
  if(!G.items.length){const e=document.createElement("div");e.className="tg-empty";e.textContent=G.tab==="ads"?(tvS.loaded?"No commercials found yet. Blackstone is still looking for them in the background (the first time takes a while).":"Looking for commercials…"):G.tab==="trailers"?"No trailers yet. They come with your games' LaunchBox details.":"Nothing played yet. The games you play turn up here.";L.appendChild(e)}

  const now=(Museum.tvMeta()||{}).key;let i=keep?G.items.findIndex(x=>x.key===keep):-1;if(i<0&&now)i=G.items.findIndex(x=>x.key===now);tvS.gi=Math.max(0,i);
  if(toNow)L.scrollTop=0;tvGuideMarks();tvGuidePaint()}
function tvGuideChrome(){const G=tvS.guide;if(!G)return;const pad=S.inputMode==="pad",it=G.items[tvS.gi],what=!it?"":it.key==="__mix"?"Shuffle":it.ch==="trailers"?"Watch trailer":it.ch==="recent"?"Put it on":"Watch",sig=[pad,BS.padui.glyphStyle(),PADMAP.swap,G.tab,what].join("|");if(sig===G.sig)return;G.sig=sig;
  const K=k=>`<span class="g">${k}</span>`,tabs=G.el.querySelector(".tg-tabs");
  tabs.innerHTML=`<span class="tg-sh">${pad?BS.padui.glyph("L1"):K("Q")}</span>`+TV_TABS.map(([id,n])=>`<button type="button" role="tab" class="tg-tab${id===G.tab?" on":""}" data-t="${id}" aria-selected="${id===G.tab}">${n}</button>`).join("")+`<span class="tg-sh">${pad?BS.padui.glyph("R1"):K("E")}</span>`;
  tabs.querySelectorAll(".tg-tab").forEach(b=>b.addEventListener("click",()=>{BS.padui.setInput("pointer");tvGuideTab(b.dataset.t)}));
  const P=pad?[[BS.padui.glyph("↕"),"Choose"],[BS.padui.glyph("x"),what],[BS.padui.glyph("sq"),"Favourite"],[BS.padui.glyph("L1")+BS.padui.glyph("R1"),"Channel"],[BS.padui.glyph("o")+BS.padui.glyph("tri"),"Close"]]:[[K("↑")+K("↓"),"Choose"],[K("Enter"),what],[K("F"),"Favourite"],[K("Q")+K("E"),"Channel"],[K("Esc"),"Close"]];
  G.el.querySelector(".tg-dock").innerHTML=P.filter(p=>p[1]).map(([k,t])=>`<span class="mr-k">${k}<em>${t}</em></span>`).join("")}
function tvGuidePaint(){const G=tvS.guide;if(!G)return;const rows=G.el.querySelectorAll(".tg-row");rows.forEach((r,k)=>r.classList.toggle("on",k===tvS.gi));const on=rows[tvS.gi];
  if(on){const h=on.previousElementSibling;if(h&&h.classList.contains("tg-sys"))h.scrollIntoView({block:"nearest"});on.scrollIntoView({block:"nearest"})}tvGuideChrome()}
function tvGuideMarks(){const G=tvS.guide;if(!G)return;const m=tvS.list.length?Museum.tvMeta():null,now=m&&m.key;G.el.querySelectorAll(".tg-row").forEach((r,k)=>{const it=G.items[k];r.classList.toggle("now",!!(now&&it&&it.key===now))});
  if(now&&!G.moved){const i=G.items.findIndex(x=>x.key===now);if(i>=0&&i!==tvS.gi){tvS.gi=i;tvGuidePaint()}}
  G.el.querySelector(".tg-nowline").textContent=m?`On now: ${m.game||m.title} · ${TV_NAMES[tvS.ch]||""}`:Museum.tvPowered()?"Tuning in…":""}
function tvGuideMove(d){const G=tvS.guide;if(!G||!G.items.length)return;const n=Math.max(0,Math.min(G.items.length-1,tvS.gi+d));if(n===tvS.gi)return;tvS.gi=n;G.moved=true;tvGuidePaint();play_("tick",{dir:d})}
function tvGuideTab(t){const G=tvS.guide;if(!G)return;const i=TV_BANDS.indexOf(G.tab),n=typeof t==="number"?TV_BANDS[(i+t+TV_BANDS.length)%TV_BANDS.length]:t;if(!TV_BANDS.includes(n)||n===G.tab)return;G.tab=n;G.moved=false;tvGuideRender(true);play_("tick",{dir:typeof t==="number"?t:1})}
function tvGuideFav(){const G=tvS.guide;if(!G||!S.cfgInfo)return;const it=G.items[tvS.gi];if(!it||it.key==="__mix")return;const ui=S.cfgInfo.config.ui,f=tvFavs().filter(k=>k!==it.key),on=f.length===tvFavs().length;
  if(on)f.unshift(it.key);ui.tvFavs=f.slice(0,500);tvS.dirty=true;tvSaveSoon();play_(on?"open":"tick",{dir:1});

  G.el.querySelectorAll(".tg-row").forEach((r,k)=>{if(G.items[k]&&G.items[k].key===it.key)r.classList.toggle("fav",on)})}
function tvGuidePick(){const G=tvS.guide;if(!G)return;const it=G.items[tvS.gi];if(!it){play_("error");return}
  const ch=G.tab==="mix"||it.key==="__mix"?"mix":it.ch;tvGuideClose(true);play_("open");if(!BS.museumUi.musHand().tv&&!Museum.watchTv(true))return;
  tvS.want={key:it.key==="__mix"?null:it.key};if(tvCh()!==ch)BS.museumRoom.musSetOpt("tvCh",ch);if(tvS.want)tvTune();tvS.dirty=true;tvSaveSoon();
  if(it.ch==="trailers"&&it.meta&&it.meta.video)api.openTrailer(it.meta.video).then(x=>{if(x&&x.external)BS.overlays.toast("Trailer opened in your browser")}).catch(()=>{})}
function tvGuideClose(quiet){const G=tvS.guide;if(!G)return;tvS.guide=null;tvS.slideAt=performance.now();Museum.setGuideView&&Museum.setGuideView(false);G.el.classList.remove("on");G.el.style.pointerEvents="none";setTimeout(()=>G.el.remove(),220);if(!quiet)play_("back");BS.museumUi.renderMusHints()}
function tvGuideGo(tab){if(S.mode!=="museum"||BS.museumUi.musHand().delivery||BS.museumRoom.rdr.open||S.musFind.open||S.musFit.open)return false;if(S.musRoom.open)BS.museumRoom.musRoomClose();
  if(!BS.museumRoom.musStyle().tv)BS.museumRoom.musSetOpt("tv",true);if(!Museum.tvAvail()){BS.overlays.toast("Turn the Retro TV on in the Room menu first");play_("error");return false}
  if(!BS.museumUi.musHand().tv){if(tvSelWide())BS.museumUi.museumActivate();else{if(!Museum.watchTv(true))return false;if(!Museum.tvMeta())tvTune()}}
  tvGuideOpen(tab);return true}
function museumY(){
  if(tvS.guide){tvGuideClose();return}
  if(BS.museumUi.musHand().fan&&Museum.fanLift){if(Museum.fanLift())BS.museumUi.renderMusHints();else play_("error");return}

  if(BS.museumUi.musHand().tv||tvSelWide()&&!BS.museumUi.musHand().held&&!Museum.isHolding()){tvGuideGo();return}
  if(BS.museumUi.musHand().held&&tvS.heldAd){const a=tvS.heldAd;if(tvCh()!=="ads")BS.museumRoom.musSetOpt("tvCh","ads"); if(Museum.watchTv()){musHoldEnd&&musHoldEnd();tvStart(a)}return}
  if(BS.museumUi.musHand().delivery||BS.museumUi.musHand().held||Museum.isHolding())return;S.musRoom.open?BS.museumRoom.musRoomClose():BS.museumRoom.musRoomOpen()}
S.musHintT=0;;
function renderMusHintsSoon(){if(S.musHintT)return;S.musHintT=setTimeout(()=>{S.musHintT=0;BS.museumUi.renderMusHints()},120)}
S.musHoldT=null;
S.musHoldStart=0;;
function musHoldBar(){let el=document.getElementById("musHold");if(!el){el=document.createElement("div");el.id="musHold";el.className="isp-hold mus-hold";el.innerHTML='<div class="isp-hold-bar" id="musHoldBar"></div><span>Starting…</span>';$("museum").appendChild(el)}return el}
const musHoldable=()=>{const h=BS.museumUi.musHand();return h.disc||h.wrapped};
S.musHoldWrap=false;;
function musHoldBegin(){if(S.mode!=="museum"||S.musHoldT||!musHoldable())return;Museum.setHoldA&&Museum.setHoldA(true);S.musHoldWrap=!BS.museumUi.musHand().disc;S.musHoldStart=performance.now();play_("hold");const bar=musHoldBar();bar.querySelector("span").textContent=S.musHoldWrap?(BS.museumUi.musHand().parcel?"Opening…":"Unwrapping…"):"Starting…";bar.classList.toggle("wrap",S.musHoldWrap);bar.classList.add("on");S.musHoldT=requestAnimationFrame(musHoldTick)}
function musHoldTick(){if(!S.musHoldT)return;if(S.mode!=="museum"||!musHoldable()){musHoldEnd(false);return}const p=Math.min(1,(performance.now()-S.musHoldStart)/(S.musHoldWrap?1300:800));$("musHoldBar").style.width=(p*100)+"%";
  if(S.musHoldWrap){Museum.wrapPull&&Museum.wrapPull(p);if(p>.25)BS.audio.rumble(.05+p*.15,.1+p*.3,40)}
  if(p>=1){const w=S.musHoldWrap;musHoldEnd(true);if(w){if(Museum.unwrapHeld&&Museum.unwrapHeld()){BS.audio.rumble(.6,.8,260);BS.museumUi.renderMusHints()}}else museumPlay(BS.museumUi.musHand().game);return}S.musHoldT=requestAnimationFrame(musHoldTick)}
function musHoldEnd(){Museum.setHoldA&&Museum.setHoldA(false);if(!S.musHoldT)return;cancelAnimationFrame(S.musHoldT);S.musHoldT=null;if(S.musHoldWrap&&Museum.wrapPull)Museum.wrapPull(0);const el=document.getElementById("musHold");if(el){el.classList.remove("on");$("musHoldBar").style.width="0%"}}
function museumWatch(d){const g=S.allShelves.flatMap(sh=>sh.items||[]).find(x=>x.kind==="app"&&x.appId==="stremio");
  if(!g){BS.overlays.toast("Turn on Stremio under Settings → Stremio & Nuvio to watch from here");play_("error");return}
  const link=`stremio:///detail/${encodeURIComponent(d.type||"movie")}/${encodeURIComponent(d.sid)}`,gg=Object.assign({},g,{title:d.title,link,_sh:g._sh||shelfFor(g)});
  BS.launch.musLaunchFrom();BS.museumUi.museumTeardown();Museum.close();S.mode="browse";BS.audio.ambient(false);setTimeout(()=>BS.launch.launchNow(gg),120)}
function museumPlay(mg){if(!mg)return;const sh=mg._sh,si=S.shelves.indexOf(sh);if(si<0)return;if(mg._g.kind!=="rom"){BS.overlays.toast(`Steam games open on the shelf: press ${BS.padui.btnWord("back")}, then Play`);play_("error");return}
  S.sysIdx=si;S.sel=Math.max(0,sh.items.indexOf(mg._g));S.flipped=false;S.spin=0;S.spinT=0;BS.shelf.build();BS.audio.tuneTo(cur());BS.ach.raShelfLoad();BS.customize.preloadModel();save();
  BS.launch.musLaunchFrom();BS.museumUi.museumTeardown();Museum.close();S.mode="browse";BS.audio.ambient(false);setTimeout(BS.play.play,120)}
S.musLightT=0;;
function museumLight(){if(!S.cfgInfo||BS.museumUi.musHand().delivery)return;const ids=Museum.lights().map(l=>l[0]);const cur0=BS.museumRoom.musLightNow(BS.museumRoom.musStyle()); const next=ids[(ids.indexOf(cur0)+1)%ids.length];
  S.cfgInfo.config.ui.museumLight=next;if(S.cfgInfo.config.ui.museumStyle)S.cfgInfo.config.ui.museumStyle.timeOfDay=false;const name=Museum.setLighting(next);play_("lamp");BS.overlays.toast(`Lighting: ${name}`);clearTimeout(S.musLightT);S.musLightT=setTimeout(()=>api.saveConfig(S.cfgInfo.config).catch(()=>{}),600)}
S.Shelf_setMusLight=v=>{if(S.cfgInfo)S.cfgInfo.config.ui.museumLight=v;if(window.Museum&&Museum.setLighting)Museum.setLighting(v)};
BS.tv={TV_BANDS,TV_NAMES,TV_TABS,musHoldBar,musHoldBegin,musHoldEnd,musHoldTick,musHoldable,museumLight,museumPlay,museumWatch,museumY,renderMusHintsSoon,tvAdList,tvBand,tvCh,tvCover,tvDrop,tvEntry,tvFailed,tvFavs,tvFlush,tvGuideChrome,tvGuideClose,tvGuideData,tvGuideFav,tvGuideGo,tvGuideMarks,tvGuideMove,tvGuideOpen,tvGuidePaint,tvGuidePick,tvGuideRender,tvGuideTab,tvLastKey,tvLoad,tvMix,tvNext,tvOwned,tvPlayCur,tvProgram,tvRecentCards,tvRefreshHeld,tvRemember,tvS,tvSaveSoon,tvSelWide,tvStart,tvTrailerAll,tvTrailerCards,tvTune,tvVol};
})();
