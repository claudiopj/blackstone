(function(){
"use strict";
const BS=window.BS,S=BS.S;
const {$,ANDROID,api,curGame,isGame,play_,shelfFor}=BS.core;
async function chooseGameEmu(g){if(!g||g.kind!=="rom"||!api.gameEmulator)return;try{const r=await api.gameEmulator(g.id);if(r&&r.games&&S.cfgInfo)S.cfgInfo.config.games=r.games;if(r&&r.ok){play_("toast");const own=BS.applyUi.gameEmu(g);BS.overlays.toast(own?`${g.title} now runs in ${BS.applyUi.emuLabel(own)}`:`${g.title} runs in the shelf's emulator again`)}if(S.mode==="details"&&curGame()===g)BS.details.fillDetails()}catch(e){BS.overlays.toast(String(e&&e.message||e))}}
(function(){const c=$("dActEnd");if(!c||$("dGameEmu"))return;const b=document.createElement("button");b.className="btn";b.type="button";b.id="dGameEmu";b.textContent="Emulator";b.title="Run this game in a different emulator build than the rest of its shelf";b.addEventListener("click",()=>chooseGameEmu(curGame()));c.before(b)})();
(function(){const c=$("dActEnd");if(!c||$("dBoxArt"))return;const b=document.createElement("button");b.className="btn";b.type="button";b.id="dBoxArt";b.textContent="Box art";b.title="Choose this game's box art: front, back, spine and disc";
  b.addEventListener("click",()=>{const g=curGame();if(g&&g.kind==="steam"&&api.artStudio){BS.qm.artStudioFor(g);return}if(!g||g.kind!=="rom"||!api.artStudio)return;if(!ANDROID)BS.notes.closeDetails(true);BS.qm.artStudioFor(g)});c.before(b);

  const m=$("dMoreBtn");if(m&&!$("dBoxArtPc")){const p=document.createElement("button");p.className="btn d-ico";p.type="button";p.id="dBoxArtPc";p.hidden=true;p.title="Choose this game's cover";
    p.innerHTML='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 4h16v16H4zM4 16l5-5 4 4 3-3 4 4"/><path d="M14.5 8.5h.01"/></svg><span>Box art</span>';
    p.addEventListener("click",()=>{const g=curGame();if(g&&g.kind==="steam"&&api.artStudio)BS.qm.artStudioFor(g)});m.before(p)}})();
(function(){const c=$("dActEnd");if(!c||$("dRename"))return;const b=document.createElement("button");b.className="btn";b.type="button";b.id="dRename";b.textContent="Rename";b.title="Give this game the name you want on your shelf";
  b.addEventListener("click",()=>{const g=curGame();if(!g||!api.renameGame||!(g.kind==="rom"||g.kind==="steam"))return;const s=g._sh||shelfFor(g);const ref=g.kind==="rom"?{systemId:s.id,file:g.file}:{id:g.id};
    BS.notes.closeDetails(true);play_("panel");Setup.open({page:"rename",ref,title:g.title,fileTitle:g.fileTitle||""})});c.before(b)})();
(function(){const m=$("dManual");if(!m||$("dChooseManual"))return;const b=document.createElement("button");b.className="btn";b.type="button";b.id="dChooseManual";b.textContent="Choose manual…";b.title="Every manual found for this game, side by side: pick another language, region or scan, or add your own PDF";
  b.addEventListener("click",()=>{const g=curGame();if(!g||g.kind!=="rom"||!g.file||!api.manualStudio)return;const s=shelfFor(g);play_("panel");Setup.open({page:"manualgame",systemId:s.id,file:g.file,title:g.title})});$("dActEnd").before(b)})();
(function(){const c=$("dActEnd");if(!c||$("dHide"))return;const b=document.createElement("button");b.className="btn";b.type="button";b.id="dHide";b.textContent="Hide from shelf";b.title="Hide this game from every shelf (undo it in Settings → Hidden games)";b.addEventListener("click",()=>BS.applyUi.hideGame(curGame()));c.before(b)})();
(function(){const c=$("dActEnd");if(!c||$("dCols"))return;const b=document.createElement("button");b.className="btn";b.type="button";b.id="dCols";b.textContent="My shelves";b.title="Put this game on shelves of your own (Settings → Library → My shelves makes and names them)";b.addEventListener("click",()=>{const g=curGame();if(!g||!isGame(g)||!window.Setup)return;BS.notes.closeDetails(true);Setup.open({page:"collections",id:g.id,title:g.title})});c.before(b)})();
(function(){const c=$("dActEnd");if(!c||$("dAddTo")||ANDROID)return;const b=document.createElement("button");b.className="btn";b.type="button";b.id="dAddTo";b.hidden=true;b.textContent="Add to…";b.title="Put this game on another shelf too (it stays on its own), on one of My shelves or in Favourites";b.addEventListener("click",()=>BS.qm.addFromDetails());c.before(b)})();
(function(){const c=$("dActEnd");if(!c||$("dPort"))return;const b=document.createElement("button");b.className="btn";b.type="button";b.id="dPort";b.textContent="This is a port";b.title="Mark this PC game as a port";b.addEventListener("click",()=>togglePort(curGame()));c.before(b)})();
(function(){const c=$("dActEnd");if(!c||$("dUninstall"))return;const b=document.createElement("button");b.className="btn";b.type="button";b.id="dUninstall";b.textContent="Uninstall";b.title="Remove this game (the file goes to the Recycle Bin) or open its folder";b.addEventListener("click",()=>uninstallGame(curGame()));$("dMenu").append(b)})();
(function(){const c=$("dActEnd");if(ANDROID||!c||$("dTrailerPick"))return;const b=document.createElement("button");b.className="btn";b.type="button";b.id="dTrailerPick";b.textContent="Change trailer";b.hidden=true;b.title="Pick this game's trailer: a gameplay clip, an official trailer, a YouTube link of your own, or none";
  b.addEventListener("click",()=>{const g=curGame(),s=g&&shelfFor(g);if(!g||g.kind!=="rom"||!g.file||!s||!window.Setup||!api.trailerChoices)return;BS.notes.closeDetails(true);play_("panel");Setup.open({page:"trailer",systemId:s.id,file:g.file,title:g.fileTitle||g.title,name:g.title,youtube:(g.info&&g.info.video)||null})});c.before(b)})();
S.uninstallCard=null;;
function uninstallKind(g){
  if(!g||!isGame(g))return "";
  if(g.kind==="rom"&&g.file)return "trash";
  if(g.kind==="steam"&&/^steam-\d+$/.test(String(g.id||"")))return "steam";
  if(g.kind==="steam"||g.kind==="app")return "folder";
  return "";
}
function uninstallGame(g){
  if(!g||!api.uninstallGame||S.uninstallCard)return;
  const k=uninstallKind(g);if(!k)return;
  const el=document.createElement("div");el.className="buildpick confirm-launch";
  const card=document.createElement("div");card.className="bp-card";card.setAttribute("role","dialog");card.setAttribute("aria-label","Uninstall game");
  const kick=document.createElement("div");kick.className="bp-title";kick.textContent=k==="trash"?"Remove to the Recycle Bin?":k==="steam"?"Uninstall in Steam?":"Open the game's folder?";
  const sub=document.createElement("div");sub.className="bp-game";
  sub.textContent=k==="trash"?`${g.title} — the game's file goes to the Recycle Bin and you can restore it from there.`
    :k==="steam"?`${g.title} — Steam asks you to confirm before it removes the game.`
    :`${g.title} — its store or launcher manages it. Blackstone opens the folder so you can remove it there.`;
  const row=document.createElement("div");row.className="nc-btns";row.style.display="flex";row.style.gap="10px";row.style.margin="16px 0 4px";
  const okB=document.createElement("button");okB.type="button";okB.className="btn primary";okB.textContent=k==="trash"?"Remove":"Continue";
  const noB=document.createElement("button");noB.type="button";noB.className="btn";noB.textContent="Cancel";
  row.append(okB,noB);
  const foot=document.createElement("div");foot.className="bp-foot";foot.textContent=`${BS.padui.btnWord("a")} ${k==="trash"?"remove":"continue"} · ${BS.padui.btnWord("back")} cancel`;
  card.append(kick,sub,row,foot);el.append(card);document.body.append(el);
  okB.classList.add("pad-focus");try{okB.focus({preventScroll:true})}catch{}
  requestAnimationFrame(()=>el.classList.add("on"));
  const close=()=>{S.uninstallCard=null;removeEventListener("keydown",onKey,true);el.classList.remove("on");setTimeout(()=>el.remove(),260)};
  const ok=async()=>{close();try{
    const o=k==="trash"?{systemId:(g._sh||shelfFor(g)||{}).id,file:g.file}:{id:String(g.id||"")};
    await api.uninstallGame(o);
    if(k==="trash"){BS.overlays.toast(`${g.title} went to the Recycle Bin`);BS.notes.closeDetails(true);await BS.reveal.refresh(true)}
    else if(k==="steam")BS.overlays.toast("Steam will ask you to confirm");
    else BS.overlays.toast(`${g.title}'s folder opened`);
  }catch(e){BS.overlays.toast(String(e&&e.message||e))}};
  const no=()=>{close();try{BS.audio.sfx.back()}catch{}};
  const onKey=e=>{if(e.repeat)return;const key=e.key;if(key==="Enter"||key===" "){e.preventDefault();e.stopImmediatePropagation();const f=document.activeElement;if(f&&el.contains(f))f.click();else ok()}else if(key==="Escape"||key==="Backspace"){e.preventDefault();e.stopImmediatePropagation();no()}};
  addEventListener("keydown",onKey,true);
  okB.addEventListener("click",ok);noB.addEventListener("click",no);el.addEventListener("click",e=>{if(e.target===el)no()});
  S.uninstallCard={el,ok,no,at:performance.now()+260};
  try{BS.audio.sfx.panel()}catch{}
}
async function togglePort(g){
  if(!g||g.kind!=="steam"||!g.id||!api.gamePort)return;
  const on=!g.port;
  try{const r=await api.gamePort(String(g.id),on);g.port=on;if(r&&r.games&&S.cfgInfo)S.cfgInfo.config.games=r.games;play_("tick",{dir:1});
    BS.overlays.toast(on?`${g.title} marked as a port`:`${g.title} is not a port`);if(S.mode==="details")BS.details.fillDetails();
  }catch(e){BS.overlays.toast(String(e&&e.message||e))}
}
BS.manage={chooseGameEmu,togglePort,uninstallGame,uninstallKind};
})();
