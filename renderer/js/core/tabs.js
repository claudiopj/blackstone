(function(){
"use strict";
const BS=window.BS,S=BS.S;
const {$,ON_ANDROID,TAB_SHORT,WORDMARKS,cur,isGame}=BS.core;
function renderWordmark(el,id,name,base){const w=WORDMARKS[id]||[name,""];el.className=base+"wm wm-"+id;el.innerHTML="";const m=document.createElement("span");m.className="wm-main";m.textContent=w[0];const t=document.createElement("span");t.className="wm-tag";t.textContent=w[1];el.append(m,t)}
const logoCache=new Map();
function cleanLogoHere(url){
  const p=new Promise(resolve=>{const im=new Image();im.crossOrigin="anonymous";im.onload=()=>{try{

    const sc=Math.min(1,1024/Math.max(1,im.naturalWidth)),W=Math.max(1,Math.round(im.naturalWidth*sc)),Hh=Math.max(1,Math.round(im.naturalHeight*sc));if(!im.naturalWidth||!im.naturalHeight)return resolve({url,dark:false});
    const c=document.createElement("canvas");c.width=W;c.height=Hh;const x=c.getContext("2d",{willReadFrequently:true});x.drawImage(im,0,0,W,Hh);const d=x.getImageData(0,0,W,Hh),px=d.data;

    let edgeAlpha=0;const corners=[[0,0],[W-1,0],[0,Hh-1],[W-1,Hh-1]];for(const [cx,cy] of corners)edgeAlpha+=px[(cy*W+cx)*4+3];if(edgeAlpha<4*250)return resolve(finish(c,px,W,Hh));

    let r=0,g=0,b=0;for(const [cx,cy] of corners){const i=(cy*W+cx)*4;r+=px[i];g+=px[i+1];b+=px[i+2]}r/=4;g/=4;b/=4;
    const near=i=>Math.abs(px[i]-r)+Math.abs(px[i+1]-g)+Math.abs(px[i+2]-b)<72;
    const seen=new Uint8Array(W*Hh),stack=[];const push=k=>{if(!seen[k]){seen[k]=1;stack.push(k)}};for(let i=0;i<W;i++){push(i);push((Hh-1)*W+i)}for(let j=0;j<Hh;j++){push(j*W);push(j*W+W-1)}
    let cleared=0;while(stack.length){const k=stack.pop();if(!near(k*4))continue;px[k*4+3]=0;cleared++;const cx=k%W,cy=(k-cx)/W;if(cx>0)push(k-1);if(cx<W-1)push(k+1);if(cy>0)push(k-W);if(cy<Hh-1)push(k+W)}
    if(cleared<W*Hh*.02)return resolve({url,dark:false,ar:W/Hh});

    let INK=null;{const bucket=new Map();let best=null,bestN=0;
      for(let k=0;k<W*Hh;k+=2){const i=k*4;if(px[i+3]===0)continue;const dd=Math.abs(px[i]-r)+Math.abs(px[i+1]-g)+Math.abs(px[i+2]-b);if(dd<150)continue;const key=(px[i]>>4)<<8|(px[i+1]>>4)<<4|(px[i+2]>>4),v=(bucket.get(key)||0)+1;bucket.set(key,v);if(v>bestN){bestN=v;best=key}}
      if(best!=null){let sr=0,sg=0,sb=0,sn=0;for(let k=0;k<W*Hh;k+=2){const i=k*4;if(px[i+3]===0)continue;if(((px[i]>>4)<<8|(px[i+1]>>4)<<4|(px[i+2]>>4))!==best)continue;sr+=px[i];sg+=px[i+1];sb+=px[i+2];sn++}
        const ink=[sr/sn,sg/sn,sb/sn],v=[ink[0]-r,ink[1]-g,ink[2]-b];INK={ink,v,vv:v[0]*v[0]+v[1]*v[1]+v[2]*v[2]||1}}}

    const offLine=i=>{if(!INK)return 999;const {v,vv}=INK,c0=px[i]-r,c1=px[i+1]-g,c2=px[i+2]-b,t=(c0*v[0]+c1*v[1]+c2*v[2])/vv,e0=c0-t*v[0],e1=c1-t*v[1],e2=c2-t*v[2];return Math.sqrt(e0*e0+e1*e1+e2*e2)};



    {const q=[];const lim=W*Hh*.15;const hole=[];
      for(let k0=0;k0<W*Hh;k0++){if(seen[k0]||px[k0*4+3]===0||!near(k0*4))continue;
        const pts=[];q.length=0;q.push(k0);seen[k0]=1;let satSum=0,satN=0;
        while(q.length){const k=q.pop();pts.push(k);const cx=k%W,cy=(k-cx)/W;
          for(const [n,dx,dy] of [[cx>0?k-1:-1,-1,0],[cx<W-1?k+1:-1,1,0],[cy>0?k-W:-1,0,-1],[cy<Hh-1?k+W:-1,0,1]]){if(n<0)continue;
            if(near(n*4)&&px[n*4+3]!==0){if(!seen[n]){seen[n]=1;q.push(n)}}
            else if(px[n*4+3]!==0){const fx=cx+dx*4,fy=cy+dy*4;const f=fx>=0&&fy>=0&&fx<W&&fy<Hh?fy*W+fx:n;if(px[f*4+3]!==0){satSum+=offLine(f*4);satN++}}}}
        if(pts.length<lim&&satN&&satSum/satN<30)for(const k of pts){px[k*4+3]=0;hole.push(k)}}
    }




    if(INK){const {ink,v,vv}=INK;{
        const A=new Uint8Array(W*Hh);for(let k=0;k<W*Hh;k++)A[k]=px[k*4+3]===0?1:0;
        const band=new Uint8Array(W*Hh);for(let k=0;k<W*Hh;k++){if(!A[k])continue;const cx=k%W,cy=(k-cx)/W;for(let dy=-2;dy<=2;dy++)for(let dx=-2;dx<=2;dx++){const xx=cx+dx,yy=cy+dy;if(xx>=0&&yy>=0&&xx<W&&yy<Hh)band[yy*W+xx]=1}}
        for(let k=0;k<W*Hh;k++){if(!band[k])continue;const i=k*4,c=[px[i]-r,px[i+1]-g,px[i+2]-b],t=(c[0]*v[0]+c[1]*v[1]+c[2]*v[2])/vv;
          const e0=c[0]-t*v[0],e1=c[1]-t*v[1],e2=c[2]-t*v[2];if(e0*e0+e1*e1+e2*e2>40*40)continue;
          const al=Math.max(0,Math.min(1,t));px[i]=ink[0];px[i+1]=ink[1];px[i+2]=ink[2];px[i+3]=Math.round((A[k]?255:px[i+3])*al)}}}



    if(INK){const [ir,ig,ib]=INK.ink,lum=ir*.3+ig*.59+ib*.11,sat=Math.max(ir,ig,ib)-Math.min(ir,ig,ib);
      if(lum<90&&sat<30)for(let k=0;k<W*Hh;k++){const i=k*4;if(px[i+3]===0)continue;if(Math.abs(px[i]-ir)+Math.abs(px[i+1]-ig)+Math.abs(px[i+2]-ib)<70){px[i]=242;px[i+1]=242;px[i+2]=246}}}
    x.putImageData(d,0,0);resolve(finish(c,px,W,Hh));
  }catch{resolve({url,dark:false,ar:im.naturalWidth&&im.naturalHeight?im.naturalWidth/im.naturalHeight:2.2})}};im.onerror=()=>resolve({url,dark:false});im.src=url});


  function finish(c,px,W,Hh){
    let x0=W,y0=Hh,x1=0,y1=0;for(let k=0;k<W*Hh;k++){if(px[k*4+3]<20)continue;const cx=k%W,cy=(k-cx)/W;if(cx<x0)x0=cx;if(cx>x1)x1=cx;if(cy<y0)y0=cy;if(cy>y1)y1=cy}
    let lum=0,ln=0;for(let k=0;k<W*Hh;k+=3){if(px[k*4+3]<200)continue;lum+=(px[k*4]*.3+px[k*4+1]*.59+px[k*4+2]*.11);ln++}const dark=ln>0&&lum/ln<110;
    if(x1>x0&&y1>y0){const t=document.createElement("canvas");t.width=x1-x0+1;t.height=y1-y0+1;t.getContext("2d").drawImage(c,x0,y0,t.width,t.height,0,0,t.width,t.height);return {url:t.toDataURL("image/png"),dark,ar:t.width/t.height}}
    return {url:c.toDataURL("image/png"),dark,ar:W/Hh};
  }
  return p;
}
const LOGO_V=3;
S.logoW=null;
S.logoSeq=0;;
const logoWait=new Map();
function logoWorker(){if(S.logoW!==null)return S.logoW;try{S.logoW=new Worker("js/workers/logo-worker.js");S.logoW.onmessage=e=>{const f=logoWait.get(e.data.id);if(f){logoWait.delete(e.data.id);f(e.data.res)}};S.logoW.onerror=()=>{S.logoW=false;logoWait.forEach(f=>f(null));logoWait.clear()}}catch{S.logoW=false}return S.logoW}
function logoKeep(url,key,res){try{
  const base=url.split("?")[0];
  for(let i=localStorage.length-1;i>=0;i--){const k=localStorage.key(i);if(!k||!k.startsWith("logo:")||k===key)continue;
    if(!k.startsWith("logo:"+LOGO_V+":")||k.slice(("logo:"+LOGO_V+":").length).split("?")[0]===base)localStorage.removeItem(k)}
  const v=res.url===url?{same:1,dark:!!res.dark,ar:res.ar}:res;const j=JSON.stringify(v);if(j.length<2e6)localStorage.setItem(key,j)}catch{}}
function cleanLogo(url){
  if(logoCache.has(url))return logoCache.get(url);
  const key="logo:"+LOGO_V+":"+url;let kept=null;try{kept=JSON.parse(localStorage.getItem(key)||"null")}catch{}
  if(kept&&(kept.url||kept.same)){const p=Promise.resolve(kept.same?{url,dark:!!kept.dark,ar:kept.ar}:kept);logoCache.set(url,p);return p}
  const p=(async()=>{
    const w=typeof OffscreenCanvas!=="undefined"&&typeof createImageBitmap!=="undefined"&&logoWorker();
    if(w){try{const bmp=await createImageBitmap(await(await fetch(url)).blob());const res=await new Promise(ok=>{const id=++S.logoSeq;logoWait.set(id,ok);w.postMessage({id,url,bmp},[bmp])});
      if(res&&res.url){logoKeep(url,key,res);return res}}catch{}}
    return cleanLogoHere(url)})();
  logoCache.set(url,p);return p}
function applyLogo(){
  const s=cur();const url=s&&S.themes[s.id]&&S.themes[s.id].logo,img=$("sysLogo");
  img.hidden=!url;$("sysWord").hidden=!!url||!s;
  if(url){img.dataset.for=url;cleanLogo(url).then(r=>{if(img.dataset.for===url){BS.boot.bootMark("logo");img.src=r.url;img.classList.toggle("dark-logo",!!r.dark);img.style.setProperty("--ar",String(r.ar||2.2));img.dataset.ready=url}})}
}
function renderTabs(){
  const t=$("tabs");const names=S.shelves.map(s=>s.name).join("\u0001");
  if(t.dataset.names!==names){t.innerHTML="";t.dataset.names=names;const pill=document.createElement("span");pill.className="tab-pill";pill.innerHTML='<i class="c"></i><i class="m"></i><i class="c"></i>';

    const box=ON_ANDROID?document.createElement("div"):t;if(ON_ANDROID){box.className="tab-strip";t.classList.add("tabs-x");t.appendChild(box);S.tabGeo=null}box.appendChild(pill);
    S.shelves.forEach((s,i)=>{const b=document.createElement("button");b.type="button";b.className="tab";const short=ON_ANDROID&&TAB_SHORT[s.id];b.textContent=short||s.name;if(short){b.title=s.name;b.setAttribute("aria-label",s.name)}b.addEventListener("click",()=>{if(S.tabDragged)return;BS.padui.setInput("pointer");BS.nav.setSystem(i)});box.appendChild(b)})}
  t.querySelectorAll(".tab").forEach((b,i)=>b.classList.toggle("on",i===S.sysIdx));BS.nav.placePill();
  const s=cur();
  if(s){renderWordmark($("sysWord"),s.id,s.name,"sys-word ");const n=s.games.length,shown=s.kind==="home"?n:s.items.filter(isGame).length;const what=s.kind==="apps"?(n===1?"app":"apps"):s.kind==="steam"?"installed":(n===1?"game":"games");
    const extra=s.kind==="home"||s.kind==="apps"?"":[S.filterBy!=="all"?`${BS.library.filterName(S.filterBy).toLowerCase()}`:"",BS.library.SORT_WORD[S.sortBy]].filter(Boolean).join(" · ");
    $("sysCount").textContent=(S.filterBy!=="all"&&s.kind!=="home"&&s.kind!=="apps"?`${shown} of ${n} ${what}`:`${n} ${what}`)+(extra?" · "+extra:"")}
  else{$("sysCount").textContent="";$("counter").textContent=""}
  applyLogo();BS.padui.renderHints();
}
BS.tabs={LOGO_V,applyLogo,cleanLogo,cleanLogoHere,logoCache,logoKeep,logoWait,logoWorker,renderTabs,renderWordmark};
})();
