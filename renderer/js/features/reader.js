(function(){
"use strict";
const BS=window.BS,S=BS.S;
const {$,ANDROID,STYLE,api,cur,curGame,play_,shelfFor,stOf}=BS.core;
const rd={pages:[],i:0,open:false};
function hasManual(g){return !!(g&&g.art&&g.art.manual&&g.art.manual.length)}
function manualCover(g){const m=g&&g.art&&g.art.manual;if(!m||!m.length)return null;return /^wiiu:/.test(String(g.id||""))&&g.art.front?g.art.front:m[0]}
const NO_PRINTED=new Set(["sw","sw2","ps4","ps5"]);
const bookletCache=new Map();
const PAGES_KEEP=24;
S.pagesDrop=[];;
function pagesTouch(cache,id){const p=cache.get(id);if(p){cache.delete(id);cache.set(id,p)}return p}
function pagesTrim(cache){while(cache.size>PAGES_KEEP){const [id,p]=cache.entries().next().value;cache.delete(id);S.pagesDrop.push(p)}}
function pagesFree(){if(!S.pagesDrop.length||S.mode!=="browse")return;const L=S.pagesDrop;S.pagesDrop=[];L.forEach(p=>Promise.resolve(p).then(u=>(Array.isArray(u)?u:[u]).forEach(x=>{try{if(typeof x==="string"&&x.startsWith("blob:"))URL.revokeObjectURL(x)}catch{}}),()=>{}))}
setInterval(pagesFree,15000);
S.bookW=null;
S.bookId=0;;
const bookCb=new Map();
function bookletJpeg(c){
  const viaBlob=()=>new Promise(r=>c.toBlob(r,"image/jpeg",.88));
  if(S.bookW===null){try{if(typeof OffscreenCanvas==="undefined")throw 0;S.bookW=new Worker(URL.createObjectURL(new Blob(['onmessage=async e=>{let blob=null;try{const b=e.data.bm,o=new OffscreenCanvas(b.width,b.height);o.getContext("2d").drawImage(b,0,0);b.close();blob=await o.convertToBlob({type:"image/jpeg",quality:.88})}catch(x){}postMessage({id:e.data.id,blob})}'],{type:"text/javascript"})));S.bookW.onmessage=e=>{const f=bookCb.get(e.data.id);bookCb.delete(e.data.id);if(f)f(e.data.blob)};S.bookW.onerror=()=>{S.bookW=false;bookCb.forEach(f=>f(null));bookCb.clear()}}catch{S.bookW=false}}
  if(!S.bookW)return viaBlob();
  return createImageBitmap(c).then(bm=>new Promise(res=>{const id=++S.bookId;bookCb.set(id,res);S.bookW.postMessage({id,bm},[bm])})).catch(()=>null).then(b=>b||viaBlob());
}
function makeBooklet(g){
  if(bookletCache.has(g.id))return pagesTouch(bookletCache,g.id);
  const p=(async()=>{
    const sh=shelfFor(g)||cur(),st=STYLE[sh&&sh.id]||STYLE.media,i=g.info||{},W=900,H=1200,urls=[];
    const load=u=>new Promise(r=>{if(!u||typeof u!=="string")return r(null);const im=new Image();im.crossOrigin="anonymous";const t=setTimeout(()=>r(null),4000);im.onload=()=>{clearTimeout(t);r(im)};im.onerror=()=>{clearTimeout(t);r(null)};im.src=u});
    const page=async(draw,cover)=>{const c=document.createElement("canvas");c.width=W;c.height=H;const x=c.getContext("2d");x.fillStyle="#f4efe4";x.fillRect(0,0,W,H);await draw(x);
      if(!cover){x.fillStyle="rgba(60,50,30,.55)";x.font="500 20px Lexend, sans-serif";x.textAlign="center";x.fillText("Booklet made by Blackstone · not an original manual",W/2,H-34);x.textAlign="left"}
      const b=await bookletJpeg(c);c.width=c.height=0;urls.push(URL.createObjectURL(b))};
    const wrap=(x,text,X,Y,maxW,lh,maxLines)=>{const words=String(text||"").split(/\s+/);let line="",y=Y,n=0;for(const w of words){const t=line?line+" "+w:w;if(x.measureText(t).width>maxW&&line){x.fillText(line,X,y);y+=lh;line=w;if(++n>=maxLines-1)break}else line=t}if(line&&n<maxLines){x.fillText(n>=maxLines-1&&words.length>0?line+"…":line,X,y);y+=lh}return y};
    const band=x=>{x.fillStyle=st.caseColor||"#222";x.fillRect(0,0,W,90);x.fillStyle=(st.band&&st.band.fg)||"#fff";x.font="700 34px Lexend, sans-serif";x.fillText((sh&&sh.name||"").toUpperCase(),48,58)};
    const front=await load((g.art&&g.art.front)||await Covers.frontAsync(stOf(g),g)),back=await load(g.art&&g.art.back);



    await page(async x=>{const bg=st.caseColor||"#222",fg=(st.band&&st.band.fg)||"#fff",bb=(st.band&&st.band.bg)||bg,lab=(st.band&&st.band.label)||(sh&&sh.name||"").toUpperCase();
      x.fillStyle=bg;x.fillRect(0,0,W,H);
      const top=70,bot=H-120;
      if(front){const k=Math.max(W/front.width,(bot-top)/front.height),w=front.width*k,h=front.height*k;x.save();x.beginPath();x.rect(0,top,W,bot-top);x.clip();x.drawImage(front,(W-w)/2,top+(bot-top-h)/2,w,h);x.restore()}
      else{const g2=x.createLinearGradient(0,top,0,bot);g2.addColorStop(0,bb);g2.addColorStop(1,bg);x.fillStyle=g2;x.fillRect(0,top,W,bot-top);x.fillStyle=fg;x.font="800 72px Lexend, sans-serif";x.textAlign="center";wrap(x,g.title,W/2,top+(bot-top)/2-40,W-140,84,3);x.textAlign="left"}
      x.fillStyle=bb;x.fillRect(0,0,W,top);x.fillStyle=fg;x.font="700 30px Lexend, sans-serif";x.textAlign="left";x.fillText(lab,40,top/2+11);
      x.font="500 18px Lexend, sans-serif";x.textAlign="right";x.globalAlpha=.75;x.fillText((g.region||"").toUpperCase(),W-40,top/2+7);x.globalAlpha=1;
      x.fillStyle=bb;x.fillRect(0,bot,W,H-bot);x.fillStyle="rgba(255,255,255,.12)";x.fillRect(0,bot,W,2);
      x.fillStyle=fg;x.textAlign="left";x.font="700 26px Lexend, sans-serif";x.fillText("INSTRUCTION BOOKLET",40,bot+50);
      x.font="500 18px Lexend, sans-serif";x.globalAlpha=.7;x.fillText("Blackstone edition · not an original manual",40,bot+82);x.globalAlpha=1;

      {const bx=W-40-64,by=bot+22;x.strokeStyle=fg;x.lineWidth=3;x.beginPath();x.roundRect(bx,by,64,64,12);x.stroke();x.fillStyle=fg;[0,1,2].forEach(k=>{x.fillRect(bx+14+k*13,by+16,9,32)});x.fillRect(bx+12,by+50,40,3);
        x.font="600 14px Lexend, sans-serif";x.textAlign="right";x.fillText("BLACKSTONE",bx-12,by+38)}
      x.textAlign="left"},true);
    await page(async x=>{band(x);x.fillStyle="#1d1810";x.font="700 40px Lexend, sans-serif";x.fillText("About this game",60,170);x.font="400 27px Lexend, sans-serif";x.fillStyle="#2b2418";
      wrap(x,i.overview||"No description yet. Download box art and info in Settings to fill this page.",60,230,W-120,40,22)});
    await page(async x=>{band(x);x.fillStyle="#1d1810";x.font="700 40px Lexend, sans-serif";x.fillText("Details",60,170);let y=240;
      const rows=[["Developer",i.dev],["Publisher",i.pub],["Released",i.release],["Genre",i.genres&&String(i.genres).replace(/;/g,", ")],["Players",i.players],["Rating",i.esrb],["Community score",i.rating?(+i.rating).toFixed(1)+" / 5":""],["Region",g.region],["System",sh&&sh.name]].filter(r=>r[1]);
      rows.forEach(([k,v])=>{x.font="600 22px Lexend, sans-serif";x.fillStyle="#8a7650";x.fillText(k.toUpperCase(),60,y);x.font="500 30px Lexend, sans-serif";x.fillStyle="#1d1810";y=wrap(x,v,60,y+40,W-120,38,2)+22});
      if(NO_PRINTED.has(sh&&sh.id)){x.font="italic 400 24px Lexend, sans-serif";x.fillStyle="#6a5a3a";wrap(x,"This game shipped without a printed manual; its controls and guide are inside the game.",60,Math.max(y+20,H-240),W-120,34,3)}});
    if(back)await page(async x=>{const k=Math.min((W-80)/back.width,(H-160)/back.height),w=back.width*k,h=back.height*k;x.drawImage(back,(W-w)/2,(H-60-h)/2,w,h)});
    return urls})();
  bookletCache.set(g.id,p);p.catch(()=>{if(bookletCache.get(g.id)===p)bookletCache.delete(g.id)});pagesTrim(bookletCache);return p}
const movieDet=new Map();
function movieDetails(d){if(!movieDet.has(d.id))movieDet.set(d.id,(api.stremioDetails?api.stremioDetails(d.type,d.sid):Promise.resolve(null)).then(x=>x||null,()=>{movieDet.delete(d.id);return null}));return movieDet.get(d.id)}
const imgLoad=u=>new Promise(r=>{if(!u)return r(null);const im=new Image();im.crossOrigin="anonymous";const t=setTimeout(()=>r(null),6000);im.onload=()=>{clearTimeout(t);r(im)};im.onerror=()=>{clearTimeout(t);r(null)};im.src=u});
function wrapLines(x,text,X,Y,maxW,lh,maxLines){const words=String(text||"").split(/\s+/).filter(Boolean);let line="",y=Y,n=0;for(let i=0;i<words.length;i++){const t=line?line+" "+words[i]:words[i];if(x.measureText(t).width>maxW&&line){if(n>=maxLines-1){let l=line;while(x.measureText(l+"…").width>maxW&&l.length>1)l=l.slice(0,-1);x.fillText(l+"…",X,y);return y+lh}x.fillText(line,X,y);y+=lh;n++;line=words[i]}else line=t}if(line){x.fillText(line,X,y);y+=lh}return y}
const fitImg=(x,im,X,Y,W,H,cover)=>{const k=cover?Math.max(W/im.width,H/im.height):Math.min(W/im.width,H/im.height),w=im.width*k,h=im.height*k;x.save();x.beginPath();x.rect(X,Y,W,H);x.clip();x.drawImage(im,X+(W-w)/2,Y+(H-h)/2,w,h);x.restore();return [w,h]};
const movieLine=m=>[m.year,m.runtime,(m.genres||[]).slice(0,3).join(" · ")].filter(Boolean).join("   ·   ");
const seasonsOf=m=>Object.keys((m&&m.seasons)||{}).map(Number).filter(n=>n>0).sort((a,b)=>a-b);
const movieBackCache=new Map();
const capMovie=m=>{while(m.size>60)m.delete(m.keys().next().value)};
function movieBack(d){if(movieBackCache.has(d.id))return movieBackCache.get(d.id);const p=(async()=>{
  const m=await movieDetails(d)||{},W=788,H=1000,c=document.createElement("canvas");c.width=W;c.height=H;const x=c.getContext("2d");
  const g0=x.createLinearGradient(0,0,0,H);g0.addColorStop(0,"#0d1b36");g0.addColorStop(1,"#050913");x.fillStyle=g0;x.fillRect(0,0,W,H);
  const bg=await imgLoad(m.files&&m.files.background),logo=await imgLoad(m.files&&m.files.logo);
  if(bg){fitImg(x,bg,0,0,W,430,true);const f=x.createLinearGradient(0,250,0,430);f.addColorStop(0,"rgba(13,27,54,0)");f.addColorStop(1,"rgba(13,27,54,1)");x.fillStyle=f;x.fillRect(0,250,W,180)}
  if(logo){x.save();x.shadowColor="rgba(0,0,0,.6)";x.shadowBlur=18;fitImg(x,logo,40,300,520,120,false);x.restore()}else{x.fillStyle="#fff";x.font="800 46px Lexend, sans-serif";wrapLines(x,m.name||d.title,40,380,W-80,52,2)}
  let y=470;x.fillStyle="rgba(255,255,255,.75)";x.font="600 21px Lexend, sans-serif";x.fillText(movieLine(m)||(d.type==="series"?"TV series":"Feature film"),40,y);
  if(m.rating){x.fillStyle="#f5c518";x.beginPath();x.roundRect(W-150,y-26,110,36,6);x.fill();x.fillStyle="#111";x.font="800 20px Lexend, sans-serif";x.textAlign="center";x.fillText("IMDb "+m.rating,W-95,y-2);x.textAlign="left"}
  y+=46;x.fillStyle="rgba(255,255,255,.92)";x.font="400 22px Lexend, sans-serif";y=wrapLines(x,m.description||"Details for this title aren't available yet.",40,y,W-80,31,9);
  y+=14;x.font="600 18px Lexend, sans-serif";x.fillStyle="#7fb2ff";
  if(m.cast&&m.cast.length){x.fillText("STARRING",40,y);x.fillStyle="#fff";x.font="500 20px Lexend, sans-serif";y=wrapLines(x,m.cast.slice(0,5).join(", "),40,y+28,W-80,28,2)+8}
  if(m.director&&m.director.length){x.font="600 18px Lexend, sans-serif";x.fillStyle="#7fb2ff";x.fillText("DIRECTED BY",40,y);x.fillStyle="#fff";x.font="500 20px Lexend, sans-serif";y=wrapLines(x,m.director.join(", "),40,y+28,W-80,28,1)+8}
  const ss=seasonsOf(m);if(ss.length){x.font="600 18px Lexend, sans-serif";x.fillStyle="#7fb2ff";x.fillText(`${ss.length} SEASON${ss.length===1?"":"S"} · ${ss.reduce((a,n)=>a+m.seasons[n].length,0)} EPISODES`,40,y)}
  const bandG=x.createLinearGradient(0,H-74,0,H);bandG.addColorStop(0,"#2f7fe0");bandG.addColorStop(1,"#1a4fa8");x.fillStyle=bandG;x.fillRect(0,H-74,W,74);
  x.fillStyle="#fff";x.font="800 34px Lexend, sans-serif";x.fillText("BLU-RAY",40,H-26);x.font="600 17px Lexend, sans-serif";x.textAlign="right";x.globalAlpha=.85;x.fillText("FROM YOUR STREMIO LIBRARY",W-40,H-30);x.globalAlpha=1;x.textAlign="left";
  const u=c.toDataURL("image/jpeg",.88);c.width=c.height=0;return u})();movieBackCache.set(d.id,p);capMovie(movieBackCache);p.catch(()=>movieBackCache.delete(d.id));return p}
const movieDiscCache=new Map();
function movieDisc(d){if(movieDiscCache.has(d.id))return movieDiscCache.get(d.id);const p=(async()=>{
  const m=await movieDetails(d)||{};if(m.files&&m.files.disc)return m.files.disc;
  const SZ=1024,c=document.createElement("canvas");c.width=c.height=SZ;const x=c.getContext("2d"),r=SZ/2;
  x.save();x.beginPath();x.arc(r,r,r-2,0,Math.PI*2);x.clip();
  const bg=await imgLoad(m.files&&m.files.background)||await imgLoad(await BS.museumRoom.libCover(d));
  x.fillStyle="#0d1b36";x.fillRect(0,0,SZ,SZ);if(bg)fitImg(x,bg,0,0,SZ,SZ,true);
  const v=x.createRadialGradient(r,r,r*.2,r,r,r);v.addColorStop(0,"rgba(5,10,20,.15)");v.addColorStop(1,"rgba(5,10,20,.6)");x.fillStyle=v;x.fillRect(0,0,SZ,SZ);
  const logo=await imgLoad(m.files&&m.files.logo);
  if(logo){x.save();x.shadowColor="rgba(0,0,0,.7)";x.shadowBlur=20;fitImg(x,logo,r-300,r-330,600,190,false);x.restore()}else{x.fillStyle="#fff";x.font="800 64px Lexend, sans-serif";x.textAlign="center";wrapLines(x,m.name||d.title,r,r-250,620,70,2);x.textAlign="left"}

  x.lineWidth=26;x.strokeStyle="rgba(210,220,235,.85)";x.beginPath();x.arc(r,r,r-14,0,Math.PI*2);x.stroke();
  x.fillStyle="rgba(255,255,255,.9)";x.font="800 40px Lexend, sans-serif";x.textAlign="center";x.fillText("BLU-RAY DISC",r,r+300);x.font="600 22px Lexend, sans-serif";x.globalAlpha=.8;x.fillText((m.year?m.year+" · ":"")+(d.type==="series"?"SERIES":"FEATURE"),r,r+340);x.globalAlpha=1;x.textAlign="left";
  x.restore();x.globalCompositeOperation="destination-out";x.beginPath();x.arc(r,r,r*.11,0,Math.PI*2);x.fill();x.globalCompositeOperation="source-over";
  x.strokeStyle="rgba(200,210,225,.9)";x.lineWidth=18;x.beginPath();x.arc(r,r,r*.2,0,Math.PI*2);x.stroke();
  const u=c.toDataURL("image/png");c.width=c.height=0;return u})();movieDiscCache.set(d.id,p);capMovie(movieDiscCache);p.catch(()=>movieDiscCache.delete(d.id));return p}
const insertCache=new Map();
function movieInsert(d){if(insertCache.has(d.id))return pagesTouch(insertCache,d.id);const p=(async()=>{
  const m=await movieDetails(d)||{},W=900,H=1200,urls=[],bg=await imgLoad(m.files&&m.files.background),logo=await imgLoad(m.files&&m.files.logo),post=await BS.museumRoom.libCover(d).then(imgLoad);
  const page=async draw=>{const c=document.createElement("canvas");c.width=W;c.height=H;const x=c.getContext("2d");x.fillStyle="#f4f1ea";x.fillRect(0,0,W,H);await draw(x);
    x.fillStyle="rgba(40,50,70,.5)";x.font="500 18px Lexend, sans-serif";x.textAlign="center";x.fillText("Insert made by Blackstone from the title's catalogue details",W/2,H-30);x.textAlign="left";
    const b=await bookletJpeg(c);c.width=c.height=0;urls.push(URL.createObjectURL(b))};
  const head=(x,t)=>{const g=x.createLinearGradient(0,0,0,110);g.addColorStop(0,"#2f7fe0");g.addColorStop(1,"#1a4fa8");x.fillStyle=g;x.fillRect(0,0,W,110);x.fillStyle="#fff";x.font="800 40px Lexend, sans-serif";x.fillText(t,56,70);x.font="600 18px Lexend, sans-serif";x.textAlign="right";x.globalAlpha=.8;let n=(m.name||d.title).toUpperCase();while(x.measureText(n).width>W*.42&&n.length>3)n=n.slice(0,-2);x.fillText(n,W-56,68);x.globalAlpha=1;x.textAlign="left"};
  const label=(x,k,y)=>{x.font="700 20px Lexend, sans-serif";x.fillStyle="#2a62c0";x.fillText(k.toUpperCase(),56,y)};

  await page(async x=>{x.fillStyle="#08101f";x.fillRect(0,0,W,H);const art=bg||post;if(art)fitImg(x,art,0,0,W,H,true);const f=x.createLinearGradient(0,H*.45,0,H);f.addColorStop(0,"rgba(8,16,31,0)");f.addColorStop(1,"rgba(8,16,31,.95)");x.fillStyle=f;x.fillRect(0,0,W,H);
    if(logo){x.save();x.shadowColor="rgba(0,0,0,.7)";x.shadowBlur=24;fitImg(x,logo,70,H-420,W-140,200,false);x.restore()}else{x.fillStyle="#fff";x.font="800 70px Lexend, sans-serif";wrapLines(x,m.name||d.title,70,H-300,W-140,78,3)}
    x.fillStyle="rgba(255,255,255,.85)";x.font="600 24px Lexend, sans-serif";x.fillText(movieLine(m),70,H-170);x.fillStyle="#7fb2ff";x.font="800 22px Lexend, sans-serif";x.fillText(d.type==="series"?"COLLECTOR'S INSERT · SERIES":"COLLECTOR'S INSERT",70,H-120)});

  await page(async x=>{head(x,"The story");let y=190;x.fillStyle="#1b2233";x.font="400 30px Lexend, sans-serif";y=wrapLines(x,m.description||"No description is available for this title yet.",56,y,W-112,44,16)+20;
    const rows=[["Released",m.year],["Runtime",m.runtime],["Genre",(m.genres||[]).join(", ")],["IMDb rating",m.rating?m.rating+" / 10":""],["Country",m.country],["Awards",m.awards]].filter(r=>r[1]);
    rows.forEach(([k,v])=>{if(y>H-140)return;label(x,k,y);x.font="500 26px Lexend, sans-serif";x.fillStyle="#1b2233";y=wrapLines(x,v,56,y+36,W-112,34,2)+18})});

  if((m.cast&&m.cast.length)||(m.director&&m.director.length)||(m.writer&&m.writer.length))await page(async x=>{head(x,"Cast & crew");let y=190;
    if(m.director&&m.director.length){label(x,"Directed by",y);x.font="600 30px Lexend, sans-serif";x.fillStyle="#1b2233";y=wrapLines(x,m.director.join(", "),56,y+40,W-112,38,2)+26}
    if(m.writer&&m.writer.length){label(x,"Written by",y);x.font="600 30px Lexend, sans-serif";x.fillStyle="#1b2233";y=wrapLines(x,m.writer.join(", "),56,y+40,W-112,38,2)+26}
    if(m.cast&&m.cast.length){label(x,"Starring",y);y+=50;x.font="500 32px Lexend, sans-serif";x.fillStyle="#1b2233";m.cast.slice(0,8).forEach(n=>{if(y<H-120){x.fillText(n,56,y);y+=48}})}});

  const ss=seasonsOf(m);let pg=null,y=0;
  for(const sn of ss.slice(0,12)){const eps=m.seasons[sn];const need=60+Math.min(eps.length,24)*34;
    if(!pg||y+need>H-90){if(pg)await page(pg.draw);pg={list:[]};y=190}
    pg.list.push([sn,eps]);y+=need+20;
    const L=pg.list;pg.draw=async x=>{head(x,"Episode guide");let yy=190;L.forEach(([n,e])=>{label(x,"Season "+n+" · "+e.length+" episodes",yy);yy+=44;x.font="500 24px Lexend, sans-serif";x.fillStyle="#1b2233";e.slice(0,24).forEach(ep=>{let t=(ep.n?ep.n+". ":"")+(ep.title||"Episode "+ep.n);while(x.measureText(t).width>W-112&&t.length>4)t=t.slice(0,-2);x.fillText(t,56,yy);yy+=34});if(e.length>24){x.fillStyle="#6a7590";x.fillText("…and "+(e.length-24)+" more",56,yy);yy+=34}yy+=20})}}
  if(pg)await page(pg.draw);
  return urls})();insertCache.set(d.id,p);p.catch(()=>{if(insertCache.get(d.id)===p)insertCache.delete(d.id)});pagesTrim(insertCache);return p}
function openReader(){
  const g=curGame();if(S.mode!=="inspect"||!g||g.kind!=="rom"||rd.open)return;


  if(!hasManual(g)&&(rd.bookletFor!==g.id||rd.bookletP!==bookletCache.get(g.id))){if(rd.making)return;rd.making=true;BS.overlays.toast("Making a booklet for this game…");const bp=makeBooklet(g);bp.then(u=>{rd.making=false;rd.booklet=u;rd.bookletFor=g.id;rd.bookletP=bp;if(S.mode==="inspect"&&curGame()===g&&!rd.open)openReader()},e=>{rd.making=false;console.warn("booklet",e);BS.overlays.toast("Couldn't make a booklet for this game")});return}
  rd.pages=hasManual(g)?g.art.manual:rd.booklet;rd.one=rdSmall();{const was=rd.pos.get(g.id);rd.i=was>0&&was<rd.pages.length?(rd.one||was%2===1?was:was-1):0}rd.open=true;rd.z=1;rd.px=rd.py=0;rdApply();

  if(hasManual(g)&&window.Inspect3D&&Inspect3D.kit&&Inspect3D.kit.coverCrop){const pg=rd.pages;Inspect3D.kit.coverCrop(pg[0]).then(u=>{if(u&&rd.open&&rd.pages===pg){rd.pages=[u].concat(pg.slice(1));showSpread(false)}},()=>{})}
  $("inspect").classList.add("reading");$("reader").classList.add("on");$("reader").setAttribute("aria-hidden","false");
  if(window.Inspect3D)Inspect3D.setPaused(true);
  showSpread(false);renderIspHints();play_("open");
  if(ANDROID&&rd.one&&rdView()!=="page")rdAutoFit();
}
const rdView=()=>{try{return localStorage.getItem("bs:rdView")||"width"}catch{return "width"}};
function rdAutoFit(){const R=$("rdRight"),i0=rd.i,go=()=>{if(!rd.open||rd.i!==i0||rd.z!==1)return;const b=rdBase();if(!b.w)return;const f=(innerWidth*.96)/b.w;if(f<1.25)return;
    rdZoomTo(Math.min(f,3));rdTop();rdApply();BS.bridge.bsCtxSoon()};
  if(R.complete&&R.naturalWidth)requestAnimationFrame(go);else R.addEventListener("load",()=>requestAnimationFrame(go),{once:true})}
S.wrongAsk=0;
S.wrongAskId=null;
S.wrongBusy=false;;
const fixOn=()=>!!(S.wrongAsk&&Date.now()-S.wrongAsk<8000&&curGame()&&S.wrongAskId===curGame().id);
function fixCancel(){S.wrongAsk=0;S.wrongAskId=null;renderIspHints()}
S.fixRun=null;;
const fixSay=t=>{if(S.fixRun)BS.overlays.toastWork(t)};
if(api.onManualTurn)api.onManualTurn(d=>{if(!S.fixRun||!d)return;if(d.wait)fixSay("Waiting for the background manual download to pause…");else if(d.go)fixSay(S.fixRun.kind==="repair"?"Repairing the manual…":`Looking for the right manual for ${S.fixRun.g.title}…`)});
if(api.onCoversProgress)api.onCoversProgress(i=>{if(!S.fixRun||S.fixRun.kind!=="wrong"||!i)return;const m=/page (\d+) of (\d+)/.exec(String(i.stage||""));if(m)fixSay(`Downloading the new manual · page ${m[1]} of ${m[2]}`)});
async function fixPages(g,r){const v="v="+Date.now().toString(36),put=L=>{g.art=g.art||{};g.art.manual=(L||[]).map(u=>typeof u==="string"&&/^bsfile:/.test(u)?u+(u.includes("?")?"&":"?")+v:u)};
  if(r&&Array.isArray(r.pages)){put(r.pages);S.pendingRefresh=true;return}
  try{const lib=await api.scan();if(!Array.isArray(lib))return;S.pendingLib=lib;for(const s of lib)for(const x of s.games||[])if(x.id===g.id){put(x.art&&x.art.manual);return}}catch{}}
function fixReopen(g){if(S.mode==="inspect"&&curGame()===g&&!rd.open&&hasManual(g)){rdCache.clear();openReader();return true}return false}
async function repairManual(){const g=curGame();if(!g||!hasManual(g)||S.wrongBusy||!api.repairManual)return;
  S.wrongAsk=0;S.wrongAskId=null;S.wrongBusy=true;S.fixRun={g,kind:"repair"};closeReader();BS.overlays.toastWork("Repairing the manual…");
  try{const r=await api.repairManual(shelfFor(g).id,g.file);S.fixRun=null;
    if(r&&r.changed){BS.overlays.toastWork("Repaired. Getting the pages…");await fixPages(g,r);const m=`✓ Manual repaired: ${r.what}`;BS.overlays.toastDone(fixReopen(g)?m:m+". Open its case to read it")}
    else BS.overlays.toastDone("Nothing to repair in this manual. If it's another game's, use Wrong game")}
  catch(e){S.fixRun=null;BS.overlays.toast("Couldn't repair the manual: "+((e&&e.message)||e))}finally{S.fixRun=null;S.wrongBusy=false}}
async function wrongManual(){const g=curGame();if(!g||!hasManual(g)||S.wrongBusy)return;
  if(!fixOn()){S.wrongAsk=Date.now();S.wrongAskId=g.id;play_("tick",{dir:1});renderIspHints();setTimeout(()=>{if(S.wrongAsk&&Date.now()-S.wrongAsk>=8000){S.wrongAsk=0;if(rd.open)renderIspHints()}},8100);return}
  S.wrongAsk=0;S.wrongAskId=null;S.wrongBusy=true;S.fixRun={g,kind:"wrong"};closeReader();BS.overlays.toastWork("Setting that manual aside…");
  try{const r=await api.rejectManual(shelfFor(g).id,g.file);S.fixRun=null;if(g.art)g.art.manual=[];
    if(r.got){BS.overlays.toastWork("Found it. Getting the pages…");await fixPages(g,r);const m=`✓ New manual for ${g.title}`;BS.overlays.toastDone(fixReopen(g)?m:m+". Open its case to read it")}
    else BS.overlays.toastDone(r.offline?`Set aside. Couldn't search right now (offline?); Settings → Manuals can search later`:`Set aside. No other match for ${g.title} yet; Settings → Manuals can search by hand`)}
  catch(e){S.fixRun=null;BS.overlays.toast("Couldn't replace the manual: "+((e&&e.message)||e))}finally{S.fixRun=null;S.wrongBusy=false}}
function closeReader(){if(!rd.open)return;rdKeep();if(ANDROID&&rd.one){try{localStorage.setItem("bs:rdView",rd.z>1.05?"width":"page")}catch{}} rdReset();rd.open=false;if(window.Inspect3D)Inspect3D.setPaused(false);$("inspect").classList.remove("reading");$("reader").classList.remove("on");$("reader").setAttribute("aria-hidden","true");renderIspHints();BS.audio.sfx.back()}
const rdCache=new Map();
function rdSrc(u,z){return BS.art.thumb(u,Math.min(Math.round((innerHeight||1080)*Math.max(1,z||1)*(z>1?Math.min(2,devicePixelRatio||1):1)),z>1?3600:2048))}
function rdImage(src,z){if(!src)return Promise.resolve(null);src=rdSrc(src,z);let p=rdCache.get(src);if(!p){const im=new Image();im.decoding="async";im.src=src;p=im.decode().then(()=>im,()=>im);rdCache.set(src,p);if(rdCache.size>24){const k=rdCache.keys().next().value;rdCache.delete(k)}}return p}
function showSpread(anim){
  const L=$("rdLeft"),R=$("rdRight"),n=rd.pages.length;
  const left=rd.one||rd.i===0?null:rd.pages[rd.i],right=rd.one?rd.pages[rd.i]:rd.i===0?rd.pages[0]:rd.pages[rd.i+1];
  $("rdCount").textContent=rd.i===0?`Cover · ${n} pages`:rd.one?`Page ${rd.i+1} of ${n}`:`Pages ${rd.i+1}${right?"–"+(rd.i+2):""} of ${n}`;$("ispStep").textContent=$("rdCount").textContent;
  $("rdBook").classList.toggle("one",!!rd.one);


  L.hidden=!left;const lu=rdSrc(left),ru=rdSrc(right);if(left&&L.src!==lu&&!(rd.z>1&&L.dataset.for===left))L.src=lu;R.hidden=!right;if(right&&R.src!==ru&&!(rd.z>1&&R.dataset.for===right))R.src=ru;L.dataset.for=left||"";R.dataset.for=right||"";
  if(rd.z>1){const z=rd.z,i0=rd.i;[[L,left],[R,right]].forEach(([el,u])=>{if(!u)return;const big=rdSrc(u,z);if(el.src===big)return;rdImage(u,z).then(()=>{if(rd.open&&rd.i===i0&&rd.z>1&&el.dataset.for===u)el.src=big})})}
  [L,R].forEach(x=>{x.classList.remove("flip-in");if(anim){void x.offsetWidth;x.classList.add("flip-in")}});
  for(let k=rd.i+2;k<Math.min(n,rd.i+5);k++)rdImage(rd.pages[k]);
  if(rd.i>=2)rdImage(rd.pages[rd.i-2]);
  BS.bridge.bsCtxSoon();
}
function rdTurn(d){const n=rd.pages.length;let i=rd.one?rd.i+d:rd.i===0?(d>0?1:0):rd.i+d*2;if(i<1)i=0;if(i>=n)return void play_("error");rd.i=i;rdKeep();if(rd.z>1)rdTop();showSpread(true);play_("page")}
rd.z=1;
rd.px=0;
rd.py=0;
rd.pos=new Map();
const rdSmall=()=>ANDROID?!(screen.width>=1100&&innerWidth>innerHeight):innerHeight<=820||innerWidth<1000;
function rdKeep(){const g=curGame();if(g)rd.pos.set(g.id,rd.i)}
function rdBase(){const L=$("rdLeft"),R=$("rdRight"),vis=[L,R].filter(x=>!x.hidden&&x.offsetWidth>0);return {w:vis.reduce((a,x)=>a+x.offsetWidth,0)+(vis.length>1?2:0),h:vis.length?Math.max(...vis.map(x=>x.offsetHeight)):0}}
function rdFitW(){const b=rdBase();if(!b.w)return 1.6;const f=(innerWidth*.96)/b.w;return f<1.25?1.6:Math.min(4,f)}
const RD_EDGE=24,RD_FOOT=110;
function rdCentre(){const bk=$("rdBook");return {cx:bk.offsetLeft+bk.offsetWidth/2,cy:bk.offsetTop+bk.offsetHeight/2}}
function rdClamp(){const b=rdBase(),c=rdCentre(),w=b.w*rd.z,h=b.h*rd.z;
  if(w<=innerWidth-2*RD_EDGE)rd.px=innerWidth/2-c.cx;else{const lo=innerWidth-RD_EDGE-(c.cx+w/2),hi=RD_EDGE-(c.cx-w/2);rd.px=Math.max(lo,Math.min(hi,rd.px))}
  if(h<=innerHeight-RD_EDGE-RD_FOOT){if(rd.z>1)rd.py=(innerHeight-RD_FOOT+RD_EDGE)/2-c.cy}else{const lo=innerHeight-RD_FOOT-(c.cy+h/2),hi=RD_EDGE-(c.cy-h/2);rd.py=Math.max(lo,Math.min(hi,rd.py))}
  if(rd.z<=1)rd.px=rd.py=0}
function rdApply(){const bk=$("rdBook");bk.style.transform=rd.z>1||rd.px||rd.py?`translate(${Math.round(rd.px)}px,${Math.round(rd.py)}px) scale(${rd.z})`:"";bk.classList.toggle("zoomed",rd.z>1);$("reader").classList.toggle("zoomed",rd.z>1)}
function rdTop(){const b=rdBase(),c=rdCentre();rd.py=RD_EDGE-(c.cy-b.h*rd.z/2);rd.px=0;rdClamp()}
S.rdSharpT=0;;
function rdZoomTo(z,cx,cy){const old=rd.z;z=Math.max(1,Math.min(4,z));if(z<1.03)z=1;if(Math.abs(z-old)<.005)return;
  if(cx!=null){const c=rdCentre(),ox=cx-c.cx,oy=cy-c.cy;rd.px=ox-(ox-rd.px)*z/old;rd.py=oy-(oy-rd.py)*z/old}
  rd.z=z;if(z===1)rd.px=rd.py=0;rdClamp();rdApply();clearTimeout(S.rdSharpT);S.rdSharpT=setTimeout(()=>{if(rd.open)showSpread(false)},220);if((old>1)!==(z>1))renderIspHints()}
function rdFollow(){const b=$("rdBook");b.classList.add("panning");clearTimeout(rdFollow.t);rdFollow.t=setTimeout(()=>b.classList.remove("panning"),160)}
function rdStep(d){const steps=[1,rdFitW(),Math.min(4,rdFitW()*1.6)];let k=steps.findIndex(s=>s>rd.z+.02);if(d<0){k=-1;for(let j=steps.length-1;j>=0;j--)if(steps[j]<rd.z-.02){k=j;break}}
  if(k<0)return void play_("error");const was=rd.z;rdZoomTo(steps[k]);if(was===1&&rd.z>1)rdTop(),rdApply();play_("tick")}
function rdPan(dx,dy){if(rd.z<=1)return;rd.px+=dx;rd.py+=dy;rdClamp();rdApply()}
function rdPages(one){if(one===rd.one)return;rd.one=one;
  if(!one){rd.oneI=rd.i;if(rd.i>0&&rd.i%2===0)rd.i--}else if(rd.oneI!=null&&(rd.oneI===rd.i||rd.oneI===rd.i+1))rd.i=rd.oneI; rd.z=1;rd.px=rd.py=0;rdApply();showSpread(true);renderIspHints();play_("tick")}
function rdReset(){rd.z=1;rd.px=rd.py=0;rdApply()}
function ispAdvance(){
  if(rd.open){closeReader();return}
  BS.inspect.isp.tz=1;BS.inspect.isp.tpx=BS.inspect.isp.tpy=0;
  const el=$("inspect");BS.inspect.isp.last=performance.now();
  if(BS.inspect.isp.state===0){BS.inspect.isp.state=1;el.classList.add("open");BS.inspect.isp.ty=Math.round(BS.inspect.isp.ty/360)*360+18;BS.inspect.isp.tx=-6;play_("caseOpen")}
  else if(BS.inspect.isp.state===1){BS.inspect.isp.state=2;el.classList.add("out");if(BS.inspect.ispSpins()){BS.inspect.isp.ty=BS.inspect.isp.sy0=BS.inspect.isp.ry;BS.inspect.isp.tf=0}else BS.inspect.isp.ty=Math.round(BS.inspect.isp.ty/360)*360;BS.inspect.isp.tx=-4;play_("discOut")}
  else{bumpDisc();return}
  if(window.Inspect3D)Inspect3D.setState(BS.inspect.isp.state);
  renderIspHints();
}
S.holdT=null;
S.holdStart=0;;
function bumpDisc(){if(window.Inspect3D&&Inspect3D.isActive()){Inspect3D.bump();return}const d=$("inspect").querySelector(".isp-disc");d.style.transition="transform .25s";d.style.transform+=" translateZ(20px)";setTimeout(()=>{d.style.transform=d.style.transform.replace(" translateZ(20px)","");setTimeout(()=>{d.style.transition=""},300)},120)}
function holdBegin(){if(S.mode!=="inspect"||BS.inspect.isp.state!==2||rd.open||S.holdT)return;S.holdStart=performance.now();play_("hold");$("ispHold").classList.add("on");S.holdT=requestAnimationFrame(holdTick)}
function holdTick(){if(!S.holdT)return;if(S.mode!=="inspect"||BS.inspect.isp.state!==2||rd.open){holdEnd(false);return}const p=Math.min(1,(performance.now()-S.holdStart)/800);$("ispHoldBar").style.width=(p*100)+"%";if(p>=1){holdEnd(true);BS.inspect.closeInspect();setTimeout(BS.play.play,120);return}S.holdT=requestAnimationFrame(holdTick)}
function holdEnd(fire){if(!S.holdT)return;cancelAnimationFrame(S.holdT);S.holdT=null;$("ispHold").classList.remove("on");$("ispHoldBar").style.width="0%";if(!fire&&BS.inspect.isp.state===2)bumpDisc()}
function ispBack(){
  const el=$("inspect");BS.inspect.isp.last=performance.now();
  if(rd.open){closeReader();return}
  if(BS.inspect.isp.state===2){if(BS.inspect.ispSpins()){BS.inspect.isp.ty=BS.inspect.isp.sy0+Math.round((BS.inspect.isp.ty-BS.inspect.isp.sy0)/360)*360;if(!(window.Inspect3D&&Inspect3D.isActive()))BS.inspect.isp.ry=BS.inspect.isp.ty} BS.inspect.isp.tf=0;BS.inspect.isp.tx=Math.max(-50,Math.min(50,BS.inspect.isp.tx));BS.inspect.isp.state=1;el.classList.remove("out")}
  else if(BS.inspect.isp.state===1){BS.inspect.isp.state=0;el.classList.remove("open")}
  else{BS.inspect.closeInspect();BS.audio.sfx.back();BS.inspect.detailsReturn();return}
  if(window.Inspect3D)Inspect3D.setState(BS.inspect.isp.state);
  BS.audio.sfx.back();renderIspHints();
}
function renderIspHints(){BS.bridge.bsCtxSoon();
  const pad=S.inputMode==="pad",cart=$("inspect").classList.contains("cart"),flop=$("inspect").classList.contains("floppy");
  const steps=["Closed","Open",flop?"Floppy out":cart?"Cartridge out":"Disc out"];
  $("ispStep").textContent=steps[BS.inspect.isp.state];
  const next=BS.inspect.isp.state===0?"Open case":BS.inspect.isp.state===1?(flop?"Take out floppy disk":cart?"Take out cartridge":"Take out disc"):"Hold to play";
  let items,acts;
  if(rd.open){$("ispStep").textContent=$("rdCount").textContent||"Manual";

    const tch=ANDROID&&!pad;items=[[pad?["L","R"]:["←","→"],"Turn page"],[pad?["L2","R2"]:tch?[]:["+","−"],tch?"Pinch or double tap to zoom":rd.z>1?"Zoom · move with "+(pad?"R":"↑ ↓"):"Zoom"],[pad?["sq"]:tch?[]:["P"],rd.one?"Two pages":"One page"],[pad?["o"]:["Esc"],"Put manual back"]];acts=[()=>rdTurn(1),()=>rdStep(1),()=>rdPages(!rd.one),closeReader];
    if(hasManual(curGame())){if(fixOn()){items=[[pad?["tri"]:["W"],"Wrong game: find the right one"],[pad?["sq"]:["R"],"Repair it (cover, pages)"],[pad?["o"]:["Esc"],"Cancel"]];acts=[wrongManual,repairManual,fixCancel]}
      else{items.push([pad?["tri"]:["W"],"Fix manual…"]);acts.push(wrongManual)}}}
  else{items=[[pad?["L","R"]:["←","→"],BS.inspect.ispSpins()?"Spin":"Next side"],[pad?["L2","R2"]:["+","−"],"Zoom"],[pad?["tri"]:["F"],"Turn over"],[pad?["x"]:["Enter"],next],[pad?["o"]:["Esc"],BS.inspect.isp.state?"Put back":"Close"]];acts=[()=>{BS.inspect.ispTurn(90,0,true);BS.inspect.ispSnap()},()=>BS.inspect.ispZoom(1),()=>BS.inspect.ispFlip(),ispAdvance,ispBack];
    if(BS.inspect.isp.state>=1&&curGame()&&curGame().kind==="rom"){items.splice(4,0,[pad?["sq"]:["M"],hasManual(curGame())?"Read manual":"Read booklet"]);acts.splice(4,0,openReader)}}
  const h=$("ispHints");h.innerHTML="";
  items.forEach(([keys,label],i)=>{const b=document.createElement("button");b.type="button";b.className="hint";
    b.innerHTML=`<span class="keys">${keys.map(k=>pad?BS.padui.glyph(k):`<span class="g">${k}</span>`).join("")}</span><span></span>`;b.lastChild.textContent=label;
    if(!rd.open&&BS.inspect.isp.state===2&&label==="Hold to play"){b.addEventListener("pointerdown",e=>{e.stopPropagation();holdBegin()});b.addEventListener("pointerup",e=>{e.stopPropagation();holdEnd(false)});b.addEventListener("pointerleave",()=>holdEnd(false))}
    else b.addEventListener("click",e=>{e.stopPropagation();acts[i]()});h.appendChild(b)});
}
addEventListener("keyup",e=>{if(e.key==="Enter"){holdEnd(false);BS.tv.musHoldEnd(false)}});
function inspectKey(e){
  const k=e.key;BS.padui.setInput("kbd");let handled=true;
  if(rd.open){
    if(e.shiftKey&&rd.z>1&&(k==="ArrowRight"||k==="ArrowLeft"))rdPan(k==="ArrowRight"?-innerWidth*.18:innerWidth*.18,0);
    else if(k==="ArrowRight"||k==="PageDown"||k===" ")rdTurn(1);else if(k==="ArrowLeft"||k==="PageUp")rdTurn(-1);
    else if((k==="Escape"||k==="Backspace")&&fixOn()){if(!e.repeat)fixCancel()}
    else if((k==="r"||k==="R")&&fixOn()){if(!e.repeat)repairManual()}
    else if(k==="Escape"||k==="Backspace"||k==="Enter"||k==="m"||k==="M"){if(!e.repeat)closeReader()}
    else if(k==="Home"){rd.i=0;showSpread(true)}else if(k==="w"||k==="W"){if(!e.repeat)wrongManual()}
    else if(k==="+"||k==="="){rdStep(1)}else if(k==="-"||k==="_"){rdStep(-1)}else if(k==="0"){rdReset();showSpread(false);renderIspHints()}
    else if(k==="ArrowUp"&&rd.z>1)rdPan(0,innerHeight*.18);else if(k==="ArrowDown"&&rd.z>1)rdPan(0,-innerHeight*.18);
    else if(k==="p"||k==="P"){if(!e.repeat)rdPages(!rd.one)}else handled=false;
    if(handled)e.preventDefault();return;
  }
  if(k==="+"||k==="="||k==="PageUp")BS.inspect.ispZoom(1);else if(k==="-"||k==="_"||k==="PageDown")BS.inspect.ispZoom(-1);
  else if(e.shiftKey&&k.startsWith("Arrow")){BS.inspect.ispPan(k==="ArrowLeft"?30:k==="ArrowRight"?-30:0,k==="ArrowUp"?30:k==="ArrowDown"?-30:0)}
  else if(k==="m"||k==="M"){if(!e.repeat&&BS.inspect.isp.state>=1)openReader()}
  else if(k==="ArrowLeft"){if(!e.repeat){BS.inspect.ispTurn(-90,0,true);BS.inspect.ispSnap()}}else if(k==="ArrowRight"){if(!e.repeat){BS.inspect.ispTurn(90,0,true);BS.inspect.ispSnap()}}else if(k==="ArrowUp")BS.inspect.ispTurn(0,7,ANDROID);else if(k==="ArrowDown")BS.inspect.ispTurn(0,-7,ANDROID);
  else if(k==="f"||k==="F"){if(!e.repeat)BS.inspect.ispFlip()}
  else if(k==="Enter"){if(e.repeat)return;if(BS.inspect.isp.state===2)holdBegin();else ispAdvance()}
  else if(k==="Escape"||k==="Backspace"){if(!e.repeat)ispBack()}
  else if(k==="v"||k==="V"){if(!e.repeat){BS.inspect.closeInspect();BS.inspect.detailsReturn()}}
  else handled=false;
  if(handled)e.preventDefault();
}
(function(){
  const el=$("inspect");
  el.addEventListener("pointerdown",e=>{if(S.mode!=="inspect"||e.target.closest(".isp-hints"))return;if(window.BS_PINCH&&BS_PINCH.active())return; if(rd.open){BS.inspect.isp.drag={x:e.clientX,y:e.clientY,moved:false};return}if(BS.inspect.isp.state===2)holdBegin();BS.inspect.isp.drag={x:e.clientX,y:e.clientY,moved:false};el.classList.add("dragging")});
  addEventListener("pointermove",e=>{if(!BS.inspect.isp.drag||(window.BS_PINCH&&BS_PINCH.active()))return;const dx=e.clientX-BS.inspect.isp.drag.x,dy=e.clientY-BS.inspect.isp.drag.y;if(Math.abs(dx)+Math.abs(dy)>4){BS.inspect.isp.drag.moved=true;holdEnd(true)}if(rd.open){if(rd.z>1){$("rdBook").classList.add("panning");rdPan(dx,dy)}BS.inspect.isp.drag.x=e.clientX;BS.inspect.isp.drag.y=e.clientY;return} if(BS.inspect.isp.tz>1&&e.shiftKey)BS.inspect.ispPan(dx,dy);else BS.inspect.ispTurn(dx*.22,-dy*.16);BS.inspect.isp.drag.x=e.clientX;BS.inspect.isp.drag.y=e.clientY});
  addEventListener("pointerup",e=>{if(!BS.inspect.isp.drag)return;const click=!BS.inspect.isp.drag.moved;BS.inspect.isp.drag=null;el.classList.remove("dragging");$("rdBook").classList.remove("panning");if(!click&&!rd.open&&BS.inspect.isp.tz<=1)BS.inspect.ispSnap();const wasHolding=!!S.holdT;holdEnd(false);if(click&&S.mode==="inspect"&&!wasHolding){if(rd.open)rdTap(e);else if(ispTapsManual(e))openReader();else ispAdvance()}});

  function ispTapsManual(e){const g=curGame();if(BS.inspect.isp.state<1||!g||g.kind!=="rom")return false;
    const lin=!!((window.bsPlatform&&bsPlatform.os==="linux")||(api.platform&&api.platform.os==="linux"));if(e.pointerType!=="touch"&&!(lin&&e.pointerType==="mouse"))return false;
    if(window.Inspect3D&&Inspect3D.isActive()&&Inspect3D.hitAt)return Inspect3D.hitAt(e.clientX,e.clientY)==="manual";
    const el=document.elementFromPoint(e.clientX,e.clientY);return !!(el&&el.closest(".isp-manual")&&!el.closest(".isp-disc"))}

  let tapT=0,tapAt=0,tapX=0,tapY=0;
  function rdTap(e){const t=performance.now(),x=e.clientX,y=e.clientY;
    if(e.pointerType==="mouse"){if(rd.z<=1)rdTurn(x<innerWidth/2?-1:1);return}
    if(t-tapAt<300&&Math.abs(x-tapX)<40&&Math.abs(y-tapY)<40){clearTimeout(tapT);tapAt=0;if(rd.z>1){rdReset();showSpread(false);renderIspHints()}else{const was=rd.z;rdZoomTo(rdFitW(),x,y);if(was===1&&rd.z>1)rdApply()}play_("tick");return}
    tapAt=t;tapX=x;tapY=y;clearTimeout(tapT);tapT=setTimeout(()=>{if(rd.open&&rd.z<=1)rdTurn(x<innerWidth/2?-1:1)},260)}
  el.addEventListener("wheel",e=>{if(S.mode!=="inspect"||!rd.open)return;e.preventDefault();e.stopPropagation(); if(e.ctrlKey){rdZoomTo(rd.z*(e.deltaY<0?1.15:1/1.15),e.clientX,e.clientY);return}if(rd.z>1)rdPan(-e.deltaX,-e.deltaY);else{const t=performance.now();
      if(t-(rd.wAt||0)>400||Math.sign(e.deltaY)!==Math.sign(rd.wAcc||0))rd.wAcc=0;rd.wAt=t;rd.wAcc=(rd.wAcc||0)+e.deltaY;
      if(Math.abs(rd.wAcc)>=40&&t-(rd.wheelAt||0)>350){rd.wheelAt=t;rdTurn(rd.wAcc>0?1:-1);rd.wAcc=0}}},{passive:false});
})();
try{let lastLong=0;new PerformanceObserver(l=>{for(const e of l.getEntries()){if(e.duration<250||performance.now()-lastLong<1000)continue;lastLong=performance.now();api.log&&api.log(`freeze watch: shelf blocked ${Math.round(e.duration)} ms (mode ${S.mode}${document.hidden?", hidden":""})`)}}).observe({type:"longtask",buffered:false})}catch{}
addEventListener("error",e=>{try{api.log&&api.log(`error: ${e.message} @${(e.filename||"").split("/").pop()}:${e.lineno}`)}catch{}});
addEventListener("unhandledrejection",e=>{try{api.log&&api.log(`rejection: ${e.reason&&(e.reason.stack||e.reason.message)||e.reason}`)}catch{}});
BS.reader={NO_PRINTED,PAGES_KEEP,RD_EDGE,RD_FOOT,bookCb,bookletCache,bookletJpeg,bumpDisc,capMovie,closeReader,fitImg,fixCancel,fixOn,fixPages,fixReopen,fixSay,hasManual,holdBegin,holdEnd,holdTick,imgLoad,insertCache,inspectKey,ispAdvance,ispBack,makeBooklet,manualCover,movieBack,movieBackCache,movieDet,movieDetails,movieDisc,movieDiscCache,movieInsert,movieLine,openReader,pagesFree,pagesTouch,pagesTrim,rd,rdApply,rdAutoFit,rdBase,rdCache,rdCentre,rdClamp,rdFitW,rdFollow,rdImage,rdKeep,rdPages,rdPan,rdReset,rdSmall,rdSrc,rdStep,rdTop,rdTurn,rdView,rdZoomTo,renderIspHints,repairManual,seasonsOf,showSpread,wrapLines,wrongManual};
})();
