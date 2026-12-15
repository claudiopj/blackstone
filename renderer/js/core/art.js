(function(){
"use strict";
const BS=window.BS,S=BS.S;
const {ANDROID,PADMAP,api,stOf}=BS.core;
function frontUrl(g){return (g.art&&g.art.front)||Covers.front(stOf(g),g)}
function backUrl(g){
  if(g.art&&g.art.back)return g.art.back;
  return Covers.back(stOf(g),g,BS.nav.infoRows(g).slice(0,5),g.info&&g.info.overview);
}
const hueCache=new Map();
function thumb(url,h){if(ANDROID&&url&&api&&api.thumbFor){try{const t=api.thumbFor(url,h*(devicePixelRatio||1));if(t)return t}catch{}}if(!url||!/^bsfile:/.test(url))return url;const px=h*(devicePixelRatio||1),b=[256,512,768,1024,1536,2048].find(v=>v>=px)||2048;return url+(url.includes("?")?"&":"?")+"t="+b}
S.pdfJsP=null;;
function loadPdfJs(){if(window.pdfjsLib)return Promise.resolve();return S.pdfJsP||(S.pdfJsP=new Promise(res=>{const sc=document.createElement("script");sc.src="vendor/pdf.min.js";sc.onload=sc.onerror=()=>res();document.head.append(sc)}))}
function sendHomeMeta(g){try{if(!api.homeMeta)return;const u0=frontUrl(g);if(/^blob:/.test(u0)){fetch(u0).then(r=>r.blob()).then(b=>new Promise(res=>{const fr=new FileReader();fr.onload=()=>res(fr.result);fr.onerror=()=>res(null);fr.readAsDataURL(b)})).then(d=>{if(d)sendHomeMeta_(g,d)},()=>{});return}sendHomeMeta_(g,u0)}catch(e){}}
function sendHomeMeta_(g,u){try{const sh=stOf(g);api.homeMeta({title:g.title,cover:/^bsfile:/.test(u)?thumb(u,240):u,accent:sh&&sh.glow,glyphs:BS.padui.glyphStyle(),swap:PADMAP.swap})}catch(e){}}
function capSet(m,k,v,max){m.set(k,v);if(m.size>max)m.delete(m.keys().next().value)}
function sampleHue(g,cb){
  const url=thumb(g.art&&g.art.front,128);if(!url)return;
  if(hueCache.has(url))return cb(hueCache.get(url));
  if(BS.artcache.tinyOk(url)){BS.artcache.tinyBits(url,12,12).then(bm=>{const c=document.createElement("canvas");c.width=c.height=12;const x=c.getContext("2d",{willReadFrequently:true});x.drawImage(bm,0,0);bm.close&&bm.close();return hueOf(x.getImageData(0,0,12,12).data)}).then(h=>{if(h!=null){capSet(hueCache,url,h,400);cb(h)}},()=>sampleHueHere(url,cb));return}
  sampleHueHere(url,cb);
}
function hueOf(d){let best=null,bestS=-1;for(let i=0;i<d.length;i+=4){const r=d[i]/255,gg=d[i+1]/255,b=d[i+2]/255,mx=Math.max(r,gg,b),mn=Math.min(r,gg,b),s=mx-mn;if(s>bestS&&mx>.25){bestS=s;let h=0;if(s){if(mx===r)h=((gg-b)/s)%6;else if(mx===gg)h=(b-r)/s+2;else h=(r-gg)/s+4}best=Math.round(h*60+360)%360}}return best}
function sampleHueHere(url,cb){
  const img=new Image();img.crossOrigin="anonymous";
  img.onload=()=>{const go=()=>{try{const c=document.createElement("canvas");c.width=c.height=12;const x=c.getContext("2d",{willReadFrequently:true});x.drawImage(img,0,0,12,12);const best=hueOf(x.getImageData(0,0,12,12).data);
    if(best!=null){capSet(hueCache,url,best,400);cb(best)}}catch(e){}};img.decode?img.decode().then(go,go):go()};
  img.src=url;
}
BS.art={backUrl,capSet,frontUrl,hueCache,hueOf,loadPdfJs,sampleHue,sampleHueHere,sendHomeMeta,sendHomeMeta_,thumb};
})();
