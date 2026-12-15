(function(){
"use strict";
const BS=window.BS,S=BS.S;
const {$,ANDROID,STYLE,api,cur,curGame,play_,shelfFor}=BS.core;
const THEME_IDS=[["gc","GameCube",true],["wii","Wii",true],["wiiu","Wii U",true],["sw","Switch",true],...(ANDROID?[]:[["sw2","Switch 2",true]]),["psp","PSP",true],["ps2","PS2",true],["ps3","PS3",true],["ps4","PS4",true],["ps5","PS5",true],["x360","Xbox 360",true],["n3ds","3DS",true],["pc","PC",false],["media","Media",false]];
async function reloadThemes(){S.themes=await api.themes().catch(()=>({}))||{};BS.tabs.applyLogo();BS.customize.preloadModel();if(S.mode==="customize")BS.customize.renderCustomize();if(Object.values(S.themes).some(t=>t&&t.heavy&&t.heavy.length))BS.attract.optimizeModels()}
S.iconQ=[];
S.iconRun=false;;
function iconCovers(){
  const seen=new Set(S.iconQ.map(x=>x.g));const order=[cur(),...S.shelves.filter(s=>s!==cur())].filter(Boolean);
  order.forEach(sh=>sh.items.forEach(g=>{if(!g.art||!g.art.icon||g.art.front||seen.has(g))return;seen.add(g);S.iconQ.push({g,style:STYLE[sh.id]||STYLE.media})}));
  if(!S.iconRun&&S.iconQ.length){S.iconRun=true;iconNext()}
}
function iconNext(){
  const go=()=>{if(!S.revealedAt||performance.now()-S.revealedAt<2000||S.mode==="launch"){setTimeout(iconNext,500);return}
    const j=S.iconQ.shift();if(!j){S.iconRun=false;return}
    if(j.g.art.front){iconNext();return}
    Covers.iconFront(j.style,j.g,j.g.art.icon).then(url=>{if(url){j.g.art.front=url;j.g.art.madeFromIcon=true;const i=cur()&&cur().items.indexOf(j.g);if(i>=0&&S.slots[i]&&S.slots[i].img){S.slots[i].img.src=url;S.slots[i].img.classList.remove("art-in");void S.slots[i].img.offsetWidth;S.slots[i].img.classList.add("art-in")}}}).finally(()=>setTimeout(iconNext,60))};
  window.requestIdleCallback?requestIdleCallback(go,{timeout:1500}):setTimeout(go,50)}
const RA={on:false,systems:[],shelf:{},game:new Map(),profile:null,x360:false,ps3:false};
const achLocal=s=>!!s&&((s.id==="x360"&&RA.x360)||(s.id==="ps3"&&RA.ps3));
const achSrc=s=>s&&s.id==="x360"?"Xenia":s&&s.id==="ps3"?"RPCS3":"RetroAchievements";
const achNone=s=>s&&(s.id==="x360"||s.id==="ps3")?`${achSrc(s)} has none for this game yet: they show once you've played it in ${achSrc(s)}.`:"RetroAchievements has no set for this game (or its name didn't match one).";
const achPts=p=>p&&p.unit==="G"?`${p.pointsEarned} / ${p.points} G`:p&&p.unit==="trophy"?p.grades:`${p.pointsEarned} / ${p.points} points`;
async function raInit(){
  try{const e=await api.raEnabled();RA.on=!!(e&&e.enabled);RA.systems=e&&e.systems||[];RA.x360=!!(e&&e.x360);RA.ps3=!!(e&&e.ps3)}catch{RA.on=false}
  const pts=$("raPts");if(!RA.on){pts.hidden=true;return}
  try{RA.profile=await api.raProfile();if(RA.profile){pts.innerHTML="";if(RA.profile.pic){const im=new Image();im.src=RA.profile.pic;im.alt="";pts.append(im)}const b=document.createElement("b");b.textContent=RA.profile.points.toLocaleString()+" pts";pts.append(b,document.createTextNode(" · "+RA.profile.user));pts.hidden=false}}catch{}
  raShelfLoad();
}
function raHas(s){return !!s&&((RA.on&&RA.systems.includes(s.id))||achLocal(s))}
async function raShelfLoad(){
  const busy=raShelfLoad.busy||(raShelfLoad.busy=new Set()),s=cur();if(!raHas(s)||RA.shelf[s.id]||busy.has(s.id))return;
  busy.add(s.id);try{RA.shelf[s.id]=await api.raShelf(s.id,s.games.filter(g=>g.kind==="rom").map(g=>g.title))||{};if(cur()===s)BS.shelfinfo.updateInfo()}catch(e){console.warn("RA shelf",e)}finally{busy.delete(s.id)}
}
function raFor(g){const s=shelfFor(g);if(!raHas(s)||!g||g.kind!=="rom")return null;const m=RA.shelf[s.id];return m?m[g.title]||null:null}
function raRow(state,title,sub,btn){const box=$("dAch");box.hidden=false;box.dataset.state=state;$("dAchTitle").textContent=title;$("dAchSub").textContent=sub;
  const b=$("dAchBtn");b.hidden=!btn;if(btn)b.textContent=btn;if(state!=="ok"){$("dRing").style.setProperty("--p",0);$("dRingTxt").textContent=state==="load"?"…":state==="err"?"!":"–"}if(S.mode==="details"){BS.padui.renderHints();BS.details2.dvAchPaint(curGame())}}
async function raDetails(g,force){
  const box=$("dAch");box.hidden=true;const s=shelfFor(g);if(!raHas(s)||!g||g.kind!=="rom")return;
  const key=s.id+"|"+g.title;let p=force?undefined:RA.game.get(key);
  if(p===undefined){raRow("load","Achievements",`Loading from ${achSrc(s)}…`);
    try{p=await api.raProgress(s.id,g.title,!!force,g.titleId,g.file);RA.game.set(key,p||false)}catch(e){console.warn("RA",e);if(curGame()===g)raRow("err","Achievements didn't load",e&&e.message||`${achSrc(s)} didn't answer.`,"Try again");return}}
  if(curGame()!==g)return;
  if(!p){raRow("none",s.id==="ps3"?"Trophies":"Achievements",achNone(s));return}
  box.dataset.state="ok";$("dAchBtn").hidden=false;$("dAchBtn").textContent="See all";
  const pct=p.total?Math.round(100*p.earned/p.total):0;
  $("dRing").style.setProperty("--p",pct);$("dRingTxt").textContent=pct+"%";
  $("dAchTitle").textContent=p.mastered==="mastered"?"Mastered":p.mastered==="platinum"?"Platinum":p.mastered==="completed"?"Completed":p.unit==="trophy"?"Trophies":"Achievements";
  $("dAchSub").textContent=`${p.earned} of ${p.total} unlocked · ${achPts(p)}`;
  box.hidden=false;if(S.mode==="details"){BS.padui.renderHints();BS.details2.dvAchPaint(g)}
}
const achReady=()=>!$("dAch").hidden&&/^(ok|err)$/.test($("dAch").dataset.state||"");
function achAct(){if(!achReady())return false;if($("dAch").dataset.state==="err"){const g=curGame();if(g)raDetails(g,true)}else openAchievements();return true}
const ach={open:false,items:[],all:[],sel:0,filter:"all",p:null,sort:"order"};
const ACH_TABS=[["all","All"],["got","Unlocked"],["locked","Locked"]];
const ACH_SORTS=[["order","Order"],["rarity","Rarity"],["points","Points"]];
const achTier=r=>AchGroup.tier(r);
const achType=t=>AchGroup.type(t);
const achDate=s=>AchGroup.date(s);
const achSorted=list=>AchGroup.sorted(list,ach.sort);
function achSortStep(){const i=ACH_SORTS.findIndex(s=>s[0]===ach.sort);ach.sort=ACH_SORTS[(i+1)%ACH_SORTS.length][0];const keep=ach.items[ach.sel];achList();
  const j=keep?ach.items.indexOf(keep):-1;ach.sel=j<0?0:j;achSelect();achHints();play_("tick")}
function achCard(){const c=$("achCard"),a=ach.items[ach.sel];if(!c)return;if(!a){c.hidden=true;return}c.hidden=false;
  if(c._a===a)return;c._a=a;const tier=achTier(a.rarity),type=achType(a.type);c.dataset.tier=tier?tier[0]:"";c.classList.toggle("locked",!a.earned);
  c.querySelector(".ach-big").src=achImg(a);c.querySelector(".ach-card-t").textContent=a.title;c.querySelector(".ach-card-d").textContent=a.desc||"";
  c.querySelector(".ach-tier").textContent=tier?tier[1]:"";
  const f=c.querySelector(".ach-facts");f.innerHTML="";[["Points",String(a.points)],["Players",a.rarity!=null?a.rarity+"%":"—"],["Status",a.earned?"Unlocked"+(a.hardcore?" · hardcore":""):"Locked"]].forEach(([k,v])=>{const d=document.createElement("div");const s=document.createElement("small");s.textContent=k;const b=document.createElement("b");b.textContent=v;d.append(s,b);f.append(d)});
  c.querySelector(".ach-when").textContent=a.earned&&a.date?"Unlocked "+achDate(a.date):"";
  c.querySelector(".ach-rare i").style.transform=`scaleX(${a.rarity!=null?Math.max(.02,Math.min(1,a.rarity/100)):0})`;
  const tg=c.querySelector(".ach-tags");tg.innerHTML="";if(type){const s=document.createElement("span");s.className="ach-tag "+type[0];s.textContent=type[1];tg.append(s)}}
async function openAchievements(){
  const g=curGame(),s=shelfFor(g);if(!raHas(s)||!g||g.kind!=="rom"||ach.open||ach.busy)return;
  let p=RA.game.get(s.id+"|"+g.title);if(p===undefined){BS.overlays.toast("Loading achievements…");ach.busy=true;try{p=await api.raProgress(s.id,g.title,true,g.titleId,g.file);RA.game.set(s.id+"|"+g.title,p||false)}catch(e){BS.overlays.toast(e&&e.message||`${achSrc(s)} didn't answer`);if(S.mode==="details"&&curGame()===g)raRow("err","Achievements didn't load",e&&e.message||`${achSrc(s)} didn't answer.`,"Try again");return}finally{ach.busy=false}
    if(S.mode==="details"&&curGame()===g)raDetails(g)}
  if(!p){BS.overlays.toast(s.id==="x360"||s.id==="ps3"?`${achSrc(s)} has nothing for ${g.title} yet`:`RetroAchievements has no set for ${g.title} yet`);return}
  if(curGame()!==g||(S.mode!=="browse"&&S.mode!=="details")||BS.qm.qm.open||BS.nav.sysBusy())return;
  ach.open=true;BS.preview.pvHold();ach.p=p;ach.all=p.achievements;ach.filter="all";
  const ic=$("achIcon");if(p.icon){ic.src=p.icon;ic.hidden=false}else ic.hidden=true;
  $("achTitle").textContent=p.title;$("achBar").style.width=(p.total?100*p.earned/p.total:0)+"%";
  $("achSub").textContent=`${p.earned} of ${p.total} unlocked · ${p.total-p.earned} still locked · ${achPts(p)}${p.mastered?" · "+p.mastered:""}`;
  achList(true);
  const el=$("achv");el.classList.add("on");el.setAttribute("aria-hidden","false");S.mode="achv";achHints();BS.audio.sfx.flip();achSelect();
}
function achHints(){const pad=BS.padui.showPad(),h=$("achHints");h.innerHTML="";
  [[pad?["L1","R1"]:["Q","E"],"All · Unlocked · Locked",()=>achTab(ach.filter==="locked"?-2:1)],[pad?["tri"]:["S"],"Sort: "+(ACH_SORTS.find(s=>s[0]===ach.sort)||ACH_SORTS[0])[1],()=>achSortStep()],[pad?["dpad"]:["←","→"],"Browse",null],[pad?["o"]:["Esc"],"Close",()=>closeAchievements()]].forEach(([keys,label,act])=>{const b=document.createElement("button");b.type="button";b.className="hint";b.innerHTML=keys.map(k=>pad?BS.padui.glyph(k):`<span class="g">${k}</span>`).join("");b.append(document.createTextNode(label));if(act)b.addEventListener("click",act);else b.tabIndex=-1;h.append(b)})}
const ACH_TROPHY=on=>AchGroup.TROPHY(on);
const achImg=a=>AchGroup.img(a);
const achSections=list=>AchGroup.sections(list,ach.filter,ach.sort);
function achTile(a,i){const t=document.createElement("div"),tier=achTier(a.rarity),type=achType(a.type);t.className="ach"+(a.earned?"":" locked")+(type&&type[0]==="miss"?" miss":"");t.dataset.i=i;if(tier)t.dataset.tier=tier[0];
  t.title=a.title;t.setAttribute("role","button");t.setAttribute("aria-label",`${a.title}, ${a.points} points, ${a.earned?"unlocked":"locked"}${tier?", "+tier[1].toLowerCase():""}`);
  const im=new Image();im.src=achImg(a);im.alt="";im.loading="lazy";im.decoding="async";t.append(im);
  t.addEventListener("click",()=>{if(ach.sel===i)return;ach.sel=i;achSelect();play_("tick")});return t}
function achList(first){
  const all=ach.all,f=ach.filter,secs=achSections(f==="got"?all.filter(a=>a.earned):f==="locked"?all.filter(a=>!a.earned):all.slice());ach.items=secs.flatMap(s=>s.items);
  ach.sel=first?Math.max(0,ach.items.findIndex(a=>!a.earned)):0;if(ach.sel<0)ach.sel=0;ach.shown=-1;ach.tiles=[];
  const tabs=$("achTabs");tabs.innerHTML="";ACH_TABS.forEach(([id,label])=>{const n=id==="got"?all.filter(a=>a.earned).length:id==="locked"?all.filter(a=>!a.earned).length:all.length;
    const b=document.createElement("button");b.type="button";b.className="ach-tab"+(id===f?" on":"");b.innerHTML=`<span></span> <em>${n}</em>`;b.firstChild.textContent=label;b.addEventListener("click",()=>{if(ach.filter!==id){ach.filter=id;achList();achSelect();play_("tick")}});tabs.append(b)});
  const list=$("achList");list.innerHTML="";list.scrollTop=0;const c=$("achCard");if(c)c._a=null;
  const fr=document.createDocumentFragment();let i=0;
  secs.forEach(s=>{const h=document.createElement("div");h.className="ach-sec"+(s.shelf?" top":"");h.innerHTML="<span></span><em></em>";h.firstChild.textContent=s.label;h.lastChild.textContent=String(s.items.length);fr.append(h);
    if(s.shelf){const sh=document.createElement("div");sh.className="ach-shelf";const row=document.createElement("div");row.className="ach-shelf-row";
      if(!s.items.length){const e=document.createElement("div");e.className="ach-shelf-empty";e.innerHTML="<i></i><span>Your first unlock goes here</span>";row.append(e)}
      s.items.forEach(a=>{const t=achTile(a,i++);ach.tiles.push(t);row.append(t)});sh.append(row);fr.append(sh);return}
    s.items.forEach(a=>{const t=achTile(a,i++);ach.tiles.push(t);fr.append(t)})});
  if(!ach.items.length||(f==="all"&&!all.some(a=>!a.earned))){const e=document.createElement("div");e.className="ach-empty";e.textContent=f==="got"?"Nothing unlocked yet. Every achievement is under Locked.":"All unlocked. Nothing left to earn here.";fr.append(e)}
  list.append(fr);if(!ach.items.length&&c)c.hidden=true;
}
function achTab(d){const i=ACH_TABS.findIndex(t=>t[0]===ach.filter);const n=Math.max(0,Math.min(ACH_TABS.length-1,i+d));if(n===i)return;ach.filter=ACH_TABS[n][0];achList();achSelect();play_("tick")}
function achSelect(){const T=ach.tiles||[];if(ach.shown>=0&&T[ach.shown])T[ach.shown].classList.remove("sel");
  const t=T[ach.sel];if(t){t.classList.add("sel");t.scrollIntoView({block:"nearest",inline:"nearest"})}ach.shown=ach.sel;achCard()}
function achMove(d){const T=ach.tiles||[],c=T[ach.sel];if(!c)return;const r=c.getBoundingClientRect(),cx=r.left+r.width/2,cy=r.top+r.height/2,hh=r.height/2;let best=-1,bd=Infinity,bx=Infinity;

  T.forEach((t,i)=>{if(i===ach.sel)return;const q=t.getBoundingClientRect(),dy=d>0?q.top+q.height/2-cy:cy-q.top-q.height/2;if(dy<hh)return;const dx=Math.abs(q.left+q.width/2-cx);if(dy<bd-hh||(Math.abs(dy-bd)<=hh&&dx<bx)){bd=dy;bx=dx;best=i}});
  if(best<0)return;ach.sel=best;achSelect();play_("tick")}
function achSide(d){if(!ach.items.length)return;ach.sel=Math.max(0,Math.min(ach.items.length-1,ach.sel+d));achSelect();play_("tick")}
function closeAchievements(){if(!ach.open)return;ach.open=false;const el=$("achv");el.classList.remove("on");el.setAttribute("aria-hidden","true");S.mode=$("details").getAttribute("aria-hidden")==="false"?"details":"browse";BS.preview.pvResume();BS.padui.renderHints();BS.audio.sfx.back()}
function showUnlocks(list){
  if(ANDROID&&api.bottomScreen&&api.bottomScreen.unlocks)try{api.bottomScreen.unlocks(list)}catch{}
  const box=$("unlocks");list.slice(0,6).forEach((a,i)=>{setTimeout(()=>{const u=document.createElement("div");u.className="unlock";const im=new Image();im.src=a.badge;im.alt="";const m=document.createElement("div");
    const k=document.createElement("div");k.className="k";k.textContent="Achievement unlocked · "+a.points+" pts";const b=document.createElement("b");b.textContent=a.title;const sp=document.createElement("span");sp.textContent=a.desc;m.append(k,b,sp);u.append(im,m);box.append(u);play_("unlock");BS.audio.rumble(.4,.6,220);setTimeout(()=>u.remove(),6800)},i*900)});

  RA.game.clear();RA.shelf={};raShelfLoad();
}
api.onRaUnlocks&&api.onRaUnlocks(showUnlocks);
api.onLogoInstalled&&api.onLogoInstalled(async r=>{if(!r)return;BS.overlays.toast(`New logo for ${r.name} from ${r.file}. Restore previous brings the old one back`);if(S.czPick&&S.czPick.id===r.sysId)S.czPick=null;await reloadThemes()});
api.onModelInstalled&&api.onModelInstalled(async r=>{BS.overlays.toast(`Installed ${r.file} as the ${r.name} console model`);await reloadThemes();if(S.mode==="browse"&&BS.insert.INSERT_3D)BS.insert.testModel(r.sysId);
  if(BS.museumRoom.musAdd.wait&&BS.museumRoom.musAdd.wait===r.sysId){BS.museumRoom.musAdd.wait="";BS.museumRoom.musAfterModel(r.sysId)}});
BS.ach={ACH_SORTS,ACH_TABS,ACH_TROPHY,RA,THEME_IDS,ach,achAct,achCard,achDate,achHints,achImg,achList,achLocal,achMove,achNone,achPts,achReady,achSections,achSelect,achSide,achSortStep,achSorted,achSrc,achTab,achTier,achTile,achType,closeAchievements,iconCovers,iconNext,openAchievements,raDetails,raFor,raHas,raInit,raRow,raShelfLoad,reloadThemes,showUnlocks};
})();
