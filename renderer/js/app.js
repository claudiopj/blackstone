(function(){
"use strict";
const BS=window.BS,S=BS.S;
const {api}=BS.core;
const BOOT={t0:performance.now(),marks:[],gaps:[],last:"start"};
function bootMark(n){if(!BOOT.done){const t=Math.round(performance.now()-BOOT.t0);BOOT.marks.push(n+"@"+t);BOOT.last=n;const P={fonts:62,cache:68,built:76,hist:80,themes:88,shown:100,"shown-timeout":100};if(api.bootProgress&&P[n]!=null)api.bootProgress(P[n])}}
(function bootWatch(){let prev=performance.now();const f=now=>{const gap=now-prev;prev=now;if(gap>40&&!document.hidden)BOOT.gaps.push(Math.round(now-BOOT.t0)+":"+Math.round(gap)+"("+BOOT.last+")");if(now-BOOT.t0<20000)requestAnimationFrame(f);else{BOOT.done=true;api.log&&api.log(`startup: ${BOOT.marks.join(" ")} | late frames (at:ms(after)): ${BOOT.gaps.slice(0,40).join(" ")||"none"}`)}};requestAnimationFrame(f)})();
async function start(){bootMark("fonts");

  const cached=api.cachedLibrary?await api.cachedLibrary().catch(()=>null):null;
  if(cached&&cached.length){bootMark("cache");await BS.reveal.refresh(false,cached);bootMark("built");const afterReveal=()=>new Promise(r=>{const w=()=>S.revealedAt&&performance.now()-S.revealedAt>1200?r():setTimeout(w,200);w()});
    afterReveal().then(()=>api.scanIfChanged?api.scanIfChanged():api.scan()).then(fresh=>{const same=!!(fresh&&fresh.unchanged)||JSON.stringify(fresh)===JSON.stringify(cached);bootMark(same?"scan-same":"scan-changed");if(!same){if((S.mode==="browse"||S.mode==="details")&&!BS.nav.sysBusy())BS.reveal.refresh(true,fresh);else S.pendingLib=fresh}}).catch(()=>{})}
  else await BS.reveal.refresh(false);
  requestAnimationFrame(BS.gamepad.poll);
  await BS.ach.reloadThemes();bootMark("themes");BS.padui.renderHints();BS.ach.raInit();
  if(!S.cfgInfo||!S.cfgInfo.config.setupDone)Setup.open({wizard:true});
}
const ready=document.fonts&&document.fonts.load?Promise.all(["Lilita One","Bungee","Audiowide"].map(f=>document.fonts.load(`40px "${f}"`))):Promise.resolve();
Promise.race([ready,new Promise(r=>setTimeout(r,2500))]).then(start,start);
BS.boot={BOOT,bootMark,ready,start};
})();
