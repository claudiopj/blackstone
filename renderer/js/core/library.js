(function(){
"use strict";
const BS=window.BS,S=BS.S;
const {ANDROID,APP_HUE,STYLE,hash,isGame}=BS.core;
S.lastLib=null;;
function hiddenSet(){const h=S.cfgInfo&&S.cfgInfo.config.ui.hidden;return new Set(Array.isArray(h)?h.map(String):[])}
const surpriseSkip=()=>new Set((S.cfgInfo&&S.cfgInfo.config.ui.surpriseSkip)||[]);
function surpriseShelves(){
  return (S.allShelves||[]).filter(s=>s&&s.kind!=="home"&&!s.col&&(s.kind==="console"||s.kind==="steam")&&(s.games||[]).length>1).map(s=>({id:s.id,name:String(s.name||s.id),n:(s.games||[]).length}));
}
function prepare(list){
  const hid=hiddenSet(),skip=surpriseSkip();
  const out=BS.home.addsShelves(list).map(s0=>{
    const all=s0.games||[],games=hid.size?all.filter(g=>!hid.has(String(g.id))):all,s={...s0,games,_hiddenN:all.length-games.length};
    const items=games.map(g=>{const seed=hash(g.title);return {...g,seed,hue:g.kind==="app"?(APP_HUE[g.appId]||seed%360):seed%360,scene:g.kind==="app"?"media":undefined}});


    if(s.kind==="console"&&!all.length){const seed=hash("setup"+s.id);items.unshift({kind:"setup",id:"setup-"+s.id,title:"Add games",seed,hue:210,scene:"media",art:{front:Covers.setupFront(STYLE[s.id]||STYLE.media)}})}

    if(s.id==="custom"&&!ANDROID){const seed=hash("setup-custom");items.push({kind:"setup",addGames:true,tail:true,id:"setup-custom",title:"Add games",seed,hue:210,scene:"media",art:{front:Covers.setupFront(STYLE.custom||STYLE.media)}})}

    if((s.kind==="console"||s.kind==="steam")&&s.games.length>1&&!skip.has(s.id)&&!(S.cfgInfo&&S.cfgInfo.config.ui.surpriseMe==="off")){
      const seed=hash("random"+s.id),style=STYLE[s.id]||STYLE.media;
      items.unshift({kind:"random",id:"rnd-"+s.id,title:"Surprise me",seed,hue:300,scene:"media",art:{front:Covers.randomFront(style)}});
    }
    return {...s,items};
  });
  return orderShelves(out);
}
function orderShelves(list){
  const ord=(S.cfgInfo&&S.cfgInfo.config.ui.shelfOrder)||[];if(!ord.length)return list;
  const pos=s=>{const i=ord.indexOf(s.id);return i<0?1000+list.indexOf(s):i};
  return list.slice().sort((a,b)=>pos(a)-pos(b));
}
const HOME={id:"home",kind:"home",name:"Home",games:[],items:[],hasEmulator:false};
const COLS=new Map();
function favSet(){return new Set((S.cfgInfo&&S.cfgInfo.config.ui.favorites)||[])}
S.favCache=null;
S.favCacheSrc=null;;
function isFav(g){if(!g)return false;const src=S.cfgInfo&&S.cfgInfo.config.ui.favorites;if(src!==S.favCacheSrc||!S.favCache){S.favCacheSrc=src;S.favCache=new Set(src||[])}return S.favCache.has(g.id)}
const SORTS=[["az","A–Z"],["year","Release year"],["recent","Last played"],["most","Most played"],["rating","Rating"],["genre","Genre"]];
const FILTERS=[["all","All games"],["fav","Favorites"],["played","Played"],["unplayed","Not played yet"]];
const SORT_WORD={az:"",year:"by year",recent:"by last played",most:"by play time",rating:"by rating",genre:"by genre"};
S.sortBy="az";
S.filterBy="all";;
const yearOf=g=>{const i=g.info||{};const y=String(i.release||i.year||"").slice(0,4);return /^\d{4}$/.test(y)?+y:null};
const genreOf=g=>((g.info&&g.info.genres)||"").split(";")[0].trim()||null;
const ratingOf=g=>{const i=g.info||{};return i.rating?+i.rating:i.metacritic?i.metacritic/20:null};
const histOf=g=>S.HIST[g.id]||(g.kind==="steam"&&(g.minutes||g.lastPlayed)?{count:g.minutes?1:0,ms:(g.minutes||0)*6e4,last:(g.lastPlayed||0)*1000}:null);
function groupOf(g){
  const h=histOf(g),days=h&&h.last?(Date.now()-h.last)/864e5:null,hrs=h&&h.ms?h.ms/36e5:0,r=ratingOf(g);
  switch(S.sortBy){
    case"az":{const c=(g.title[0]||"#").toUpperCase();return /[A-Z]/.test(c)?c:"#"}
    case"year":return yearOf(g)?String(yearOf(g)):"Undated";
    case"genre":return genreOf(g)||"Other";
    case"recent":return days==null?"Never":days<7?"This week":days<31?"This month":days<365?"This year":"Earlier";
    case"most":return !hrs?"Never":hrs>=20?"20 h +":hrs>=5?"5–20 h":hrs>=1?"1–5 h":"Under 1 h";
    case"rating":return r==null?"Unrated":r>=4.5?"★ 4.5+":r>=4?"★ 4+":r>=3?"★ 3+":"★ < 3";
  }return null;
}
const playersOf=g=>{const m=String((g.info&&g.info.players)||"").match(/\d+/g);return m?Math.max(...m.map(Number)):null};
const coopOf=g=>{const c=g.info&&g.info.coop;return !!c&&!/^(no|false|0)$/i.test(String(c).trim())};
const genresOf=g=>((g.info&&g.info.genres)||"").split(";").map(s=>s.trim()).filter(Boolean);
S.flCache=null;;
function filterList(){
  const games=S.allShelves.flatMap(s=>s.kind==="home"?[]:(s._base||s.items||[]).filter(isGame));
  if(S.flCache&&S.flCache.n===games.length&&S.flCache.a===S.allShelves)return S.flCache.list;
  const dec=new Set(),gen=new Map();let multi=false,coop=false;
  for(const g of games){const y=yearOf(g);if(y)dec.add(Math.floor(y/10)*10);for(const x of genresOf(g))gen.set(x,(gen.get(x)||0)+1);if((playersOf(g)||0)>=2)multi=true;if(coopOf(g))coop=true}
  const list=[...FILTERS];if(multi)list.push(["multi","2+ players"]);if(coop)list.push(["coop","Co-op"]);
  [...dec].sort((a,b)=>a-b).forEach(d=>list.push(["dec:"+d,d+"s"]));
  [...gen].sort((a,b)=>b[1]-a[1]).slice(0,12).map(x=>x[0]).sort((a,b)=>a.localeCompare(b)).forEach(n=>list.push(["genre:"+n,n]));
  S.flCache={n:games.length,a:S.allShelves,list};return list;
}
const filterName=v=>(filterList().find(f=>f[0]===v)||FILTERS[0])[1];
function filterFn(v){
  const base={fav:g=>isFav(g),played:g=>!!(histOf(g)&&histOf(g).count),unplayed:g=>!(histOf(g)&&histOf(g).count),multi:g=>(playersOf(g)||0)>=2,coop:coopOf}[v];if(base)return base;
  let m=/^dec:(\d{4})$/.exec(v||"");if(m){const d=+m[1];return g=>{const y=yearOf(g);return !!y&&y>=d&&y<d+10}}
  m=/^genre:(.+)$/.exec(v||"");if(m){const n=m[1];return g=>genresOf(g).includes(n)}
  return ()=>true;
}
function arrange(){
  const keep=filterFn(S.filterBy),own=BS.home.addsIndex();
  S.allShelves.forEach(sh=>{if(sh.kind==="home"||!sh.items)return;if(!sh._base)sh._base=sh.items.slice();
    const B=BS.home.addsInto(sh,own);
    const idx=new Map(B.map((g,i)=>[g,i])),base=(a,b)=>idx.get(a)-idx.get(b);
    const by=(f,desc)=>(a,b)=>{const x=f(a),y=f(b);if(x==null&&y==null)return base(a,b);if(x==null)return 1;if(y==null)return -1;return (desc?y-x:x-y)||base(a,b)};
    const cmp={year:by(yearOf),recent:by(g=>histOf(g)&&histOf(g).last||null,true),most:by(g=>histOf(g)&&histOf(g).ms||null,true),rating:by(ratingOf,true),
      genre:(a,b)=>{const x=genreOf(a),y=genreOf(b);if(x===y)return base(a,b);if(!x)return 1;if(!y)return -1;return x.localeCompare(y)}}[S.sortBy]||base;
    sh.items=[...B.filter(g=>!isGame(g)&&!g.tail),...B.filter(isGame).filter(keep).sort(cmp),...B.filter(g=>g.tail)];
  });
}
BS.library={COLS,FILTERS,HOME,SORTS,SORT_WORD,arrange,coopOf,favSet,filterFn,filterList,filterName,genreOf,genresOf,groupOf,hiddenSet,histOf,isFav,orderShelves,playersOf,prepare,ratingOf,surpriseShelves,surpriseSkip,yearOf};
})();
