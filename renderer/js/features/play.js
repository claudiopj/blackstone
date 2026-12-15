(function(){
"use strict";
const BS=window.BS,S=BS.S;
const {cur,curGame,emptyShelf,play_,rawItem,shelfFor}=BS.core;
function play(){
  {const g=curGame();BS.pickers.uiCrumb("Play: "+(g?g.title:"?"))}
  const es=!rawItem()&&(S.mode==="browse"||S.mode==="details")&&!BS.nav.sysBusy()?emptyShelf():null;if(es){play_("panel");Setup.open({page:es.kind==="steam"?"steam":es.id});return}
  const raw=rawItem();if(!raw||BS.nav.sysBusy()||(S.mode!=="browse"&&S.mode!=="details"))return;
  if(S.mode==="details"&&!S.playSkipConfirm&&(raw.kind==="rom"||raw.kind==="steam")){BS.pickers.confirmLaunch(raw,()=>{S.playSkipConfirm=true;try{play()}finally{S.playSkipConfirm=false}});return}
  BS.notes.closeDetails(true);
  if(raw.kind==="setup"){const s=shelfFor(raw)||cur();play_("panel");Setup.open({page:raw.addGames?"addgames":s?s.id:"consoles"});return}
  if(raw.kind==="random"){if(raw.pick)BS.shuffle.playPick(raw);else BS.shuffle.shuffle();return}
  if(cur()===BS.library.HOME){BS.shuffle.playPick({pick:{shelf:S.shelves.indexOf(shelfFor(raw)),game:raw}});return}
  const g=raw;
  const s=cur().col||shelfFor(g)!==cur()?(g._sh||shelfFor(g)):cur();

  if(BS.pickers.needsBuild(g,s)){BS.pickers.pickBuild(g).then(exe=>{if(exe==null)return;S.nextBuild={id:g.id,exe};play()});return}
  if(g.kind==="rom"&&BS.pickers.biosWarn(s))return;
  const boot=g.kind==="rom"&&s.bootOnLaunch&&!s.useIpl,vid=boot&&!!(S.themes[s.id]||{}).boot;



  if(vid){BS.launch.runBoot(s,()=>BS.launch.launchNow(g));return}
  if(g.kind==="rom"&&s.insertAnim!==false){BS.insert.runInsert(s,g,null,false);BS.launch.launchNow(g,true);return}
  if(boot){BS.launch.runBoot(s,()=>BS.launch.launchNow(g));return}
  BS.launch.launchNow(g);
}
BS.play={play};
})();
