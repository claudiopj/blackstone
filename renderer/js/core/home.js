(function(){
"use strict";
const BS=window.BS,S=BS.S;
const {$,ANDROID,ON_ANDROID,STYLE,WORDMARKS,api,cur,curGame,fmtDay,hasGames,isGame,play_,save,shelfFor}=BS.core;
function addsMap(){const m=!ANDROID&&S.cfgInfo&&S.cfgInfo.config&&S.cfgInfo.config.ui&&S.cfgInfo.config.ui.shelfAdds;return m&&typeof m==="object"&&!Array.isArray(m)?m:null}
function addsIndex(){const M=addsMap();if(!M||!Object.keys(M).length)return null;const own=new Map();
  for(const sh of S.allShelves){if(!sh||sh.kind==="home")continue;for(const g of (sh._base||sh.items||[]))if(g&&isGame(g)&&!own.has(String(g.id)))own.set(String(g.id),{g,sh})}
  return own}
function addsInto(sh,own){sh._adds=null;const B=sh._base,L=own&&addsMap()[sh.id];if(!Array.isArray(L)||!L.length)return B;
  const k=BS.applyUi.kidOn()&&S.cfgInfo.config.ui.kid,hid=new Set(((k&&k.hidden)||[]).map(String)),mine=new Set(B.filter(isGame).map(g=>String(g.id))),add=[];
  for(const id of L){const e=own.get(String(id));if(!e||e.sh===sh||mine.has(String(id))||hid.has(String(e.sh.id))||add.includes(e.g))continue;add.push(e.g)}
  if(!add.length)return B;sh._adds=new Set(add);const out=B.slice();
  for(const g of add.sort(autoCmp)){let i=out.findIndex(x=>isGame(x)&&!sh._adds.has(x)&&autoCmp(x,g)>0);if(i<0){i=out.length;while(i>0&&out[i-1].tail)i--}out.splice(i,0,g)}
  return out}
const ownItems=sh=>sh._adds?(sh.items||[]).filter(g=>!sh._adds.has(g)):(sh.items||[]);
function addsShelves(list){const M=addsMap();if(!M)return list;let out=list;
  for(const [id,name] of [["pc","PC"],["custom","PC PORTS & RECOMPS"]]){const L=M[id];if(!Array.isArray(L)||!L.length||out.some(s=>s&&s.id===id))continue;const want=new Set(L.map(String));
    if(!out.some(s=>s&&s.id!==id&&(s.games||[]).some(g=>g&&want.has(String(g.id)))))continue;
    const sh={id,kind:"steam",name,games:[]},at=out.findIndex(s=>s&&s.id==="media");out=out.slice();if(at<0)out.push(sh);else out.splice(at,0,sh)}
  return out}
function applyArrange(){
  const keepG=curGame();BS.library.arrange();buildHome();if(!cur())return;
  const i=keepG?cur().items.indexOf(keepG):-1;S.sel=i>=0?i:Math.max(0,cur().items.findIndex(isGame));if(S.sel<0)S.sel=0;S.flipped=false;S.spin=0;S.spinT=0;BS.shelf.build();
}
S.spRow=0;
S.spSaveT=0;;
function renderSort(){
  const mk=(host,list,cur,row)=>{const h=$(host);h.innerHTML="";list.forEach(([v,l])=>{const b=document.createElement("button");b.type="button";b.className="sp-opt"+(v===cur?" on":"");b.textContent=l;b.addEventListener("click",()=>{S.spRow=row;pickSort(row,v)});h.append(b)})};
  mk("spSort",BS.library.SORTS,S.sortBy,0);mk("spFilter",BS.library.filterList(),S.filterBy,1);
  document.querySelectorAll("#sortPanel .sp-row").forEach(r=>r.classList.toggle("active",+r.dataset.row===S.spRow));
  const s=cur(),n=s&&s.kind!=="home"?s.items.filter(isGame).length:null;
  $("spFoot").textContent=(s&&s.kind==="home"?"Home keeps its own order. ":n!=null?`${n} game${n===1?"":"s"} on ${s.name} · `:"")+(BS.padui.showPad()?`${BS.padui.padWord("L1")} / ${BS.padui.padWord("R1")} jump between sections`:"Z / C jump between sections")+" · applies to every shelf and the museum";
}
function pickSort(row,v){
  if(row===0){if(S.sortBy===v)return;S.sortBy=v}else{if(S.filterBy===v)return;S.filterBy=v}
  play_("tick",{dir:1});applyArrange();renderSort();
  clearTimeout(S.spSaveT);S.spSaveT=setTimeout(()=>{S.spSaveT=0;if(!S.cfgInfo)return;S.cfgInfo.config.ui.sort=S.sortBy;S.cfgInfo.config.ui.filter=S.filterBy;api.saveConfig(S.cfgInfo.config).catch(()=>{})},500);
}
function sortStep(d){const list=S.spRow===0?BS.library.SORTS:BS.library.filterList(),curV=S.spRow===0?S.sortBy:S.filterBy;const i=list.findIndex(x=>x[0]===curV);pickSort(S.spRow,list[(i+d+list.length)%list.length][0])}
function openSort(){if(BS.nav.sysBusy()||(S.mode!=="browse"&&S.mode!=="details"))return;BS.notes.closeDetails(true);S.mode="sort";S.spRow=0;renderSort();$("sortPanel").classList.add("on");$("sortPanel").setAttribute("aria-hidden","false");BS.audio.sfx.flip()}
function closeSort(){if(S.mode!=="sort")return;S.mode="browse";$("sortPanel").classList.remove("on");$("sortPanel").setAttribute("aria-hidden","true");BS.audio.sfx.back()}
function sortKey(k){if(k==="ArrowLeft")sortStep(-1);else if(k==="ArrowRight")sortStep(1);else if(k==="ArrowUp"||k==="ArrowDown"){S.spRow=1-S.spRow;play_("tick",{dir:k==="ArrowDown"?1:-1});renderSort()}else if(k==="Escape"||k==="Enter"||k==="Backspace"||k==="g"||k==="G")closeSort();else if(k==="z"||k==="Z"||k==="c"||k==="C"){closeSort();BS.nav.letter(k.toLowerCase()==="c"?1:-1)}else return false;return true}
$("sortBtn").addEventListener("click",()=>S.mode==="sort"?closeSort():(BS.padui.setInput("pointer"),openSort()));
$("sortPanel").addEventListener("click",e=>{if(e.target===$("sortPanel"))closeSort()});
S.volSaveT=0;
S.volPrev=.7;
S.volShowT=0;;
function musTvVol(){try{if(window.Museum&&Museum.tvVolume)Museum.tvVolume(BS.tv.tvVol())}catch{}}
function curVol(){return S.cfgInfo&&S.cfgInfo.config.ui.volume!=null?+S.cfgInfo.config.ui.volume:.7}
function setVol(v,announce){v=Math.max(0,Math.min(1,Math.round(v*20)/20));if(!S.cfgInfo)return;S.cfgInfo.config.ui.volume=v;if(v>0)S.volPrev=v;
  if(window.Sound)Sound.set({volume:v,enabled:S.soundOn});paintVol();if(announce){const el=$("vol");el.classList.add("show");clearTimeout(S.volShowT);S.volShowT=setTimeout(()=>el.classList.remove("show"),1400)}
  clearTimeout(S.volSaveT);S.volSaveT=setTimeout(()=>{S.volSaveT=0;api.saveConfig(S.cfgInfo.config).catch(()=>{})},500)}
function paintVol(){musTvVol();const v=curVol(),r=$("volRange");r.value=String(v);r.style.setProperty("--p",(v*100)+"%");const el=$("vol");el.classList.toggle("muted",v===0);el.classList.toggle("low",v>0&&v<.45);el.title=`Volume ${Math.round(v*100)}%`}
$("volRange").addEventListener("input",e=>setVol(+e.target.value));
$("volRange").addEventListener("change",()=>play_("tick",{dir:1}));
$("volBtn").addEventListener("click",()=>{const v=curVol();setVol(v>0?0:(S.volPrev||.7));if(curVol()>0)play_("tick",{dir:1})});
function homeItems(force){
  const favs=BS.library.favSet(),seen=new Set(),items=[];
  const all=[],pool=[],inPool=new Set(),skip=BS.library.surpriseSkip();
  S.allShelves.forEach((sh,i)=>{if(sh.kind==="home")return;const on=(sh.kind==="console"||sh.kind==="steam")&&!skip.has(sh.id);(sh._base||sh.items).forEach(g=>{if(!isGame(g))return;g._shelf=i;all.push(g);if(on&&!inPool.has(g.id)){inPool.add(g.id);pool.push(g)}})});

  const hv=g=>S.HIST[g.id]||{},rank=ON_ANDROID?(a,b)=>(hv(b).ms||0)-(hv(a).ms||0)||(hv(b).count||0)-(hv(a).count||0)||(hv(b).last||0)-(hv(a).last||0):(a,b)=>S.HIST[b.id].last-S.HIST[a.id].last;
  const prev=!force&&cur()===BS.library.HOME&&BS.library.HOME.items.length?BS.library.HOME.items.filter(isGame).map(g=>g.id):null;
  let block=[];
  if(pool.length){
    const byId=new Map(pool.map(g=>[g.id,g]));
    const keepPrev=(prev||[]).map(id=>byId.get(id)).filter(Boolean);
    const rest=pool.filter(g=>!keepPrev.includes(g));
    for(let i=rest.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));const x=rest[i];rest[i]=rest[j];rest[j]=x}
    block=keepPrev.concat(rest).slice(0,12);
  }else block=all.filter(g=>S.HIST[g.id]&&S.HIST[g.id].count).sort(rank).slice(0,12);
  block.forEach(g=>{seen.add(g.id);items.push(g)});
  all.filter(g=>favs.has(g.id)&&!seen.has(g.id)).sort((a,b)=>a.title.localeCompare(b.title)).forEach(g=>items.push(g));
  if(cur()===BS.library.HOME)S.sel=Math.max(0,Math.min(S.sel,Math.max(0,items.length-1)));
  BS.library.HOME.items=items;BS.library.HOME.games=items;
  return {items,all};
}
function reRandomHome(){homeItems(true)}
function buildHome(){
  const {items,all}=homeItems();
  const cols=[],byId=new Map(all.map(g=>[String(g.id),g])),keep=cur(),U=autoNeeded()?[...new Set(byId.values())]:null,ctx={keep,byId};

  const autos=U?autoBuilt(U,ctx):[];
  for(const c of ((S.cfgInfo&&S.cfgInfo.config&&S.cfgInfo.config.ui&&S.cfgInfo.config.ui.collections)||[])){
    if(!c||!c.id||!Array.isArray(c.ids))continue;const id="col-"+c.id;

    if(c.rule&&c.rule.kind&&U){const sh=autoShelf(id,String(c.name||"Collection"),"Your collection",autoRuleGames(c.rule,U),ctx);if(sh)cols.push(sh);continue}
    const its=c.ids.map(id=>byId.get(String(id))).filter(Boolean);if(!its.length)continue;
    STYLE[id]=STYLE[id]||STYLE.home||STYLE.media;WORDMARKS[id]=[String(c.name||"Collection"),"Your collection"];
    let sh=BS.library.COLS.get(id);if(!sh){sh={id,kind:"home",col:true,name:"",games:[],items:[],hasEmulator:false};BS.library.COLS.set(id,sh)}
    sh.auto=false;sh.name=String(c.name||"Collection");sh.items=its;sh.games=its;cols.push(sh)}
  let list=S.allShelves.filter(s=>s!==BS.library.HOME);


  if(ON_ANDROID){const full=list.filter(hasGames);if(full.length)list=full}
  S.shelves=items.length?[BS.library.HOME,...autos,...cols,...list]:[...autos,...cols,...list];
  if(typeof BS.applyUi.kidShelves==="function")S.shelves=BS.applyUi.kidShelves(S.shelves);
  const i=S.shelves.indexOf(keep);S.sysIdx=i>=0?i:Math.min(S.sysIdx,Math.max(0,S.shelves.length-1));
}
const AUTO_SHELVES=[["recent","Recently played","Your last games"],["most","Most played","By play time"],["playing","Playing","Your status"],["finished","Finished","Your status"],["never","Never played","Not started yet"]];
const autoCmp=(()=>{try{const c=new Intl.Collator(undefined,{sensitivity:"base",numeric:true});return (a,b)=>c.compare(String(a.title||""),String(b.title||""))}catch{return (a,b)=>String(a.title||"").localeCompare(String(b.title||""))}})();
S.homeThaw=false;
S.autoChoiceCache=null;;
function autoOpts(){return (S.cfgInfo&&S.cfgInfo.config&&S.cfgInfo.config.ui&&S.cfgInfo.config.ui.autoShelves)||{}}
function autoNeeded(){const a=autoOpts();if(AUTO_SHELVES.some(x=>a[x[0]]===true)||a.genre===true)return true;
  return ((S.cfgInfo&&S.cfgInfo.config&&S.cfgInfo.config.ui&&S.cfgInfo.config.ui.collections)||[]).some(c=>c&&c.rule&&c.rule.kind)}
function autoStatus(){const gs=(S.cfgInfo&&S.cfgInfo.config&&S.cfgInfo.config.games)||{};return g=>{const o=gs[g.id];return (o&&o.status)||""}}
function autoShelf(id,name,sub,its,ctx){STYLE[id]=STYLE[id]||STYLE.home||STYLE.media;WORDMARKS[id]=[name,sub];
  let sh=BS.library.COLS.get(id);if(!sh){sh={id,kind:"home",col:true,name:"",games:[],items:[],hasEmulator:false};BS.library.COLS.set(id,sh)}
  sh.auto=true;sh.name=name;
  if(sh===ctx.keep&&!S.homeThaw&&sh.items.length&&sh.items.every(g=>ctx.byId.get(String(g.id))===g))return sh;
  if(!its.length)return null;sh.items=its;sh.games=its;return sh}
function autoRuleGames(r,U){const v=String(r.value||"");
  if(r.kind==="status"){const st=autoStatus();return U.filter(g=>st(g)===v).sort(autoCmp).slice(0,300)}
  if(r.kind==="never")return U.filter(g=>{const h=BS.library.histOf(g);return !(h&&h.count)}).sort(autoCmp).slice(0,300);
  if(r.kind==="genre")return U.filter(g=>BS.library.genresOf(g).includes(v)).sort(autoCmp).slice(0,300);
  if(r.kind==="console")return U.filter(g=>{const s=S.allShelves[g._shelf];return !!s&&s.id===v}).sort(autoCmp).slice(0,300);
  return []}
function autoBuilt(U,ctx){const a=autoOpts(),out=[],st=autoStatus(),add=sh=>{if(sh)out.push(sh)},H=new Map();
  for(const g of U){const h=BS.library.histOf(g);if(h)H.set(g,h)}
  const last=g=>(H.get(g)||{}).last||0,ms=g=>(H.get(g)||{}).ms||0,cnt=g=>(H.get(g)||{}).count||0;
  for(const [k,name,sub] of AUTO_SHELVES){if(a[k]!==true)continue;let its=[];
    if(k==="recent")its=U.filter(g=>cnt(g)&&last(g)).sort((x,y)=>last(y)-last(x)).slice(0,30);
    else if(k==="most")its=U.filter(g=>ms(g)>0).sort((x,y)=>ms(y)-ms(x)||cnt(y)-cnt(x)).slice(0,30);
    else if(k==="playing")its=U.filter(g=>st(g)==="playing").sort((x,y)=>last(y)-last(x)||autoCmp(x,y));
    else if(k==="finished")its=U.filter(g=>st(g)==="finished").sort(autoCmp);
    else if(k==="never")its=U.filter(g=>!cnt(g)).sort(autoCmp).slice(0,60);
    add(autoShelf("auto-"+k,name,sub,its,ctx))}

  if(a.genre===true){const G=new Map();for(const g of U)for(const x of BS.library.genresOf(g)){let l=G.get(x);if(!l)G.set(x,l=[]);l.push(g)}
    const used=new Set();[...G].filter(e=>e[1].length>=4).sort((x,y)=>y[1].length-x[1].length||x[0].localeCompare(y[0])).slice(0,8).forEach(([n,l])=>{
      let id="auto-genre-"+(n.toLowerCase().replace(/[^a-z0-9]+/g,"-").replace(/^-|-$/g,"")||"x");while(used.has(id))id+="-";used.add(id);
      add(autoShelf(id,n,"Genre",l.sort(autoCmp).slice(0,100),ctx))})}
  return out}
function autoChoices(){let n=0;for(const s of S.allShelves)n+=((s&&(s._base||s.items))||[]).length;
  if(S.autoChoiceCache&&S.autoChoiceCache.a===S.allShelves&&S.autoChoiceCache.n===n)return S.autoChoiceCache.v;
  const gen=new Map(),cons=[],seen=new Set();
  for(const sh of S.allShelves){if(!sh||sh.kind==="home")continue;let k=0;
    for(const g of (sh._base||sh.items||[])){if(!isGame(g))continue;k++;if(seen.has(g.id))continue;seen.add(g.id);for(const x of BS.library.genresOf(g))gen.set(x,(gen.get(x)||0)+1)}
    if(k)cons.push([sh.id,String(sh.name||sh.id),k])}
  const v={genres:[...gen].sort((a,b)=>b[1]-a[1]||a[0].localeCompare(b[0])),consoles:cons};S.autoChoiceCache={a:S.allShelves,n,v};return v}
function reHome(){if(!S.cfgInfo)return;const was=cur();S.homeThaw=true;try{buildHome()}finally{S.homeThaw=false}

  if(cur()!==was){BS.notes.closeDetails(true);S.sel=cur()?Math.max(0,cur().items.findIndex(isGame)):0;S.flipped=false;S.spin=0;S.spinT=0;cancelAnimationFrame(S.spinRaf);S.spinRaf=0;BS.shelf.build();if(cur()){BS.shelfinfo.updateInfo();BS.ach.raShelfLoad();BS.customize.preloadModel()}BS.audio.tuneTo(cur());save();return}
  BS.tabs.renderTabs();if(cur()&&(cur().col||cur()===BS.library.HOME))BS.shelf.build()}
function autoStatusChanged(){if(!S.cfgInfo||BS.nav.sysBusy())return;const a=autoOpts();
  if(!(a.playing===true||a.finished===true||((S.cfgInfo.config.ui.collections||[]).some(c=>c&&c.rule&&c.rule.kind==="status"))))return;
  buildHome();BS.tabs.renderTabs()}
function homeLine(g){const h=S.HIST[g.id];const parts=[shelfFor(g).name];if(h&&h.count)parts.push("played "+fmtDay(h.last/1000));if(BS.library.isFav(g))parts.push("♥ Favorite");return parts}
async function toggleFav(){
  if((S.mode!=="browse"&&S.mode!=="details")||BS.nav.sysBusy())return;
  const g=curGame();if(!g||!isGame(g)||!S.cfgInfo)return;
  const list=new Set(S.cfgInfo.config.ui.favorites||[]);const on=!list.has(g.id);if(on)list.add(g.id);else list.delete(g.id);
  S.cfgInfo.config.ui.favorites=[...list];try{await api.saveConfig(S.cfgInfo.config)}catch{}
  play_(on?"toast":"back");BS.audio.rumble(0,.3,70);BS.overlays.toast(on?`♥ ${g.title} added to favorites`:`Removed ${g.title} from favorites`);
  const s=S.slots.find(x=>x.g===g);if(s&&s.el)s.el.classList.toggle("fav",on);if(S.mode==="details")BS.details2.dvFavPaint();
  const wasHome=cur()===BS.library.HOME,keepG=g;buildHome();if(wasHome){if(!S.shelves.includes(BS.library.HOME)){S.sysIdx=0;S.sel=0;BS.shelf.build();BS.tabs.renderTabs()}else{const ki=keepG?BS.library.HOME.items.indexOf(keepG):-1;S.sel=ki>=0?ki:Math.max(0,Math.min(S.sel,BS.library.HOME.items.length-1));BS.shelf.build()}}else BS.tabs.renderTabs();
  BS.shelfinfo.updateInfo();
}
BS.home={AUTO_SHELVES,addsIndex,addsInto,addsMap,addsShelves,applyArrange,autoBuilt,autoChoices,autoCmp,autoNeeded,autoOpts,autoRuleGames,autoShelf,autoStatus,autoStatusChanged,buildHome,closeSort,curVol,homeItems,homeLine,musTvVol,openSort,ownItems,paintVol,pickSort,reHome,reRandomHome,renderSort,setVol,sortKey,sortStep,toggleFav};
})();
