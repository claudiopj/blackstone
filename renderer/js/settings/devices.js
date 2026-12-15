(function(){
"use strict";
const BSS=window.BSS,ST=BSS.S;
const {A,H,M,SVC_N,T,X,acctDot,api,build,conState,consoleList,gameCount,gp,openLink,shelf,shown,svcSet,svcState,sysCfg,twice}=BSS.core;
ST.RG_SUB=null;;
function regroup(S){
const used=new Set(),secOf=id=>S.find(s=>s&&s.id===id),is=(r,l)=>typeof l==="function"?l(r):r.label===l;
const take=(id,l)=>{const s=secOf(id);if(!s)return null;const r=s.rows.find(x=>x&&!used.has(x)&&is(x,l));if(r)used.add(r);return r||null};
const all=(id,...L)=>L.map(l=>take(id,l)).filter(Boolean);
const rest=id=>{const s=secOf(id);if(!s)return [];const R=s.rows.filter(r=>r&&!used.has(r)&&r.t!=="head");R.forEach(r=>used.add(r));return R};
const whole=id=>{const s=secOf(id);if(!s)return [];const R=s.rows.filter(r=>r&&!used.has(r));R.forEach(r=>used.add(r));return R};
const more=(id,rows,lead)=>{rows=rows.filter(Boolean);if(!rows.length)return null;
  return M("More options","more-"+id,"Everything else on this tab: settings you set once, or rarely need.",lead||"Settings you set once, or rarely need.",rows,{ns:true,keys:"more options advanced other",sub:()=>({text:rows.filter(shown).map(r=>r.label||"").filter(Boolean).slice(0,4).join(" · ")})})};
const mus=r=>{if(r)r._mus=true;return r};
const dynOf=(id,k)=>{const s=secOf(id);const L=s?s.rows.filter(r=>r&&r.t==="dyn"&&!used.has(r)):[];const r=L[k||0];if(r)used.add(r);return r||null};
const out=[];
const openInto=take("display","Open into");

{const pc=secOf("pc"),cu=secOf("custom"),ap=secOf("apps");
  const rows=[{t:"dyn",fn:attnRows},take("consoles",r=>r.t==="consoles"),H("Your games"),take("sys","Rescan games"),
    pc?M("PC games","lib-pc","Steam, Epic, GOG, Ubisoft, EA and Xbox: which stores' games go on the PC shelf.",pc.lead,whole("pc"),{keys:"steam epic gog ubisoft ea xbox game pass store pc",ns:true}):null,
    cu?M("Custom games","lib-custom","Decomps and recomps, PC ports, Playnite and Quiver Launcher games, any program: the Custom shelf.",cu.lead,whole("custom"),{keys:"custom decomp recomp port playnite quiver program exe add games",ns:true}):null,
    ap&&ap.rows.length?M("Media apps","lib-apps","Stremio and Nuvio on the Media shelf.",ap.lead,whole("apps"),{keys:"stremio nuvio media apps",ns:true}):null,
    take("shelf","My shelves"),take("shelf","Console order"),take("art","Hidden games")];
  const mo=more("consoles",[take("consoles","Find emulators again"),take("consoles","RocketLauncher"),take("consoles","Start games through RocketLauncher"),take("consoles","Front end RocketLauncher is told"),take("display","Seamless play"),...rest("consoles")]);
  out.push({g:"",id:"consoles",name:"Library",ic:"games",alias:["pc","custom","apps","library"],badge:(secOf("consoles")||{}).badge,dot:()=>attnList().some(x=>!x.tip)?"warn":null,
    lead:"Your consoles, their emulators and your games: where Blackstone finds them and what goes on the shelves.",rows:[...rows,mo].filter(Boolean)})}

{const rows=[...all("display","Theme","Keep themes moving while you scroll","Custom themes","Interface size","Clock","Startup animation","Bottom screen","Text size"),
    H("Motion & effects"),...all("perf","Performance","Reduce motion","Box shine")];

  const pv=secOf("previews");
  if(pv){const pvMore=[take("previews","Console trailers"),dynOf("previews",0),take("previews","YouTube's player in Details"),dynOf("previews",0)].filter(Boolean);
    rows.push(H("Video previews"),...all("previews","Play previews","Start a preview after","Play previews with sound"),
      M("Previews by console","pv-cons","Which games have a video, console trailer clips, and folders of your own videos.",pv.lead,pvMore,{keys:"video preview trailer clips console folder steam",ns:true,when:()=>gp("ui.previews")!=="off"}));
    rest("previews").forEach(r=>ST.MORE["pv-cons"].rows.push(r))}
  const mo=more("display",[take("display","24-hour clock"),take("display","Screen & TV"),...rest("display"),...rest("perf")]);
  out.push({g:"",id:"display",name:"Look",ic:"display",alias:["perf","performance","previews","videos","trailers"],lead:"How Blackstone looks and moves: theme, size, clock, effects and video previews.",rows:[...rows,mo].filter(Boolean)})}

{const rows=all("sound","Interface sounds","Volume","Sound","Sound per console","Custom sounds","Menu music","Music volume","Next song");
  const mo=more("sound",[...all("sound","Boot sound","Boot screen length","Output device","Room tone & songs"),...rest("sound")]);
  out.push({g:"",id:"sound",name:"Sound",ic:"sound",lead:"Interface sounds, menu music and songs.",rows:[...rows,mo].filter(Boolean)})}

{const art=secOf("art"),rd=secOf("reading");
  const rows=[take("art",r=>r.t==="head"&&r.text==="Box art")||H("Box art"),...all("art","Art Studio","Fetch box art for new games","Download missing art now","Download box art now"),
    H("Manuals"),...all("art","Fetch manuals for new games","Get manuals","Download manuals now")];
  if(rd)rows.push(H("Reading"),M("Magazines & guides","media-reading","The museum's reading corner: your magazines and strategy guides, and finding more on the Internet Archive.",rd.lead,whole("reading"),{keys:"magazines guides reading corner archive",ns:true}));
  const mo=more("art",[...all("art","Make missing backs and spines","Only sure English manuals","Manuals by console","Art library folder"),...rest("art")]);
  out.push({g:"",id:"art",name:"Box art & media",ic:"art",alias:["reading","magazines","guides","manuals"],dot:art&&art.dot,
    lead:"Covers, manuals and magazines: where they come from and when they download.",rows:[...rows,mo].filter(Boolean)})}

{const ph=secOf("phone");
  const rows=[dynOf("pad",0),...all("pad","Button prompts","Confirm button"),
    M("Emulator setup","pad-emusetup","Your controller, the Home menu's hotkeys and a BIOS folder set up in each emulator, all at once.","Blackstone sets each emulator up the way the shelf works best: your controller as player 1, the Home menu's hotkeys, one BIOS folder. Everything is backed up first; each console's own page has Undo.",[{t:"dyn",fn:emuAllRows}],
      {keys:"emulator setup set up configure controller pad mapping hotkeys bios automatic easy",ns:true,when:()=>!!api.emuSetupStatus,sub:()=>emuAllSub()}),
    H("Leaving a game"),...all("pad","Quit combo","Buttons to hold","Home menu")];
  const mo=more("pad",[...all("pad","Scroll speed","Controller rumble","Wii remote","Home menu layout"),...rest("pad")]);
  if(ph)rows.push(H(""),M("Phone companion","pad-phone","Your phone as a remote and keyboard: browse, start a game, read its manual.",ph.lead,whole("phone"),{ns:true,keys:"phone mobile remote companion qr pair wifi app",dot:ph.dot}));
  out.push({g:"",id:"pad",name:"Controls",ic:"pad",alias:["controller","phone"],lead:"Your controller, setting up emulators, and how to leave a game.",rows:[...rows,mo].filter(Boolean)})}

{const att=all("shelf","Attract mode","Attract mode starts after","Attract mode pace","Attract mode visits other consoles","Try attract mode");
  const rows=[H("Shelf"),openInto,...all("shelf","Surprise me","Emulator case"),
    att.length?M("Attract mode","shelf-attract","After a few idle minutes the shelf browses by itself, like a store display.","When nobody has touched anything for a while, the shelf drifts through your games on its own. Any button stops it.",att,
      {keys:"attract idle screensaver demo",ns:true,btn:()=>gp("ui.attract")===false?"Off":`After ${gp("ui.attractMinutes")||3} min`}):null,
    take("shelf","Dim the screen after"),
    H("Museum"),...all("museum","Scene","Follow the time of day","Retro TV","Choose what's on","Walls, gallery & visits").map(mus)];
  const mo=more("shelf",[...all("museum","Fine-tune the light","TV set & sound").map(mus),take("shelf","Show the tour"),...rest("shelf"),...rest("museum").map(mus)]);
  out.push({g:"",id:"shelf",name:"Shelf & museum",ic:"shelf",alias:["museum"],lead:"What the shelf does by itself, and the museum room.",rows:[...rows,mo].filter(Boolean)})}

{const a=secOf("acct");if(a)out.push({...a,g:"",name:"Accounts"});if(a)a.rows.forEach(r=>used.add(r))}

{const rows=[dynOf("sys",0),...all("sys",r=>r.t==="toggle"&&/^Start Blackstone/.test(r.label||""),"Use Blackstone as the Home screen","Exit to the device's home screen"),
    M("Kid mode","sys-kid","A PIN for Settings, and only the shelves you choose.","Kid mode keeps Settings, hiding, renaming, box art and Exit behind a PIN, and shows only the shelves you tick. Playing, Details, manuals and the museum work as usual.",[{t:"dyn",fn:kidRows}],
      {ns:true,keys:"kid mode child children parental lock pin guest family",btn:()=>{const k=ST.cfg.ui&&ST.cfg.ui.kid;return k&&k.on?"On":"Off"}}),
    H("Updates"),...all("sys","Beta updates","Check for new betas","What's new","Undo the update's settings changes"),
    H("Help"),...all("sys","Report a problem","Report a bug online","Smoothness test"),
    H("Your settings"),...all("sys","Back up settings","Include keys and passwords","Restore settings")];
  const quit=take("sys","Quit Blackstone");
  const mo=more("sys",[...all("sys","Advanced","About"),...rest("sys")]);
  out.push({g:"",id:"sys",name:"System",ic:"sys",alias:["system","startup"],lead:"Updates, help, and your settings themselves.",rows:[...rows,mo,quit?H(""):null,quit].filter(Boolean)})}

for(const s of S)if(s&&!["consoles","pc","custom","apps","display","perf","sound","art","previews","reading","pad","phone","shelf","museum","acct","sys"].includes(s.id))out.push({...s,g:""});

ST.RG_SUB={pc:"lib-pc",steam:"lib-pc",epic:"lib-pc",custom:"lib-custom",quiver:"lib-custom",apps:"lib-apps",media:"lib-apps",phone:"pad-phone",reading:"media-reading",magazines:"media-reading",guides:"media-reading"};
return out}
function attnList(){const L=[];
for(const c of consoleList()){const s=sysCfg(c.id);if(s.enabled===false||conState(c)!=="warn")continue;
  L.push({label:s.emulator?`${c.name} has no games folder`:`${c.name} has no emulator`,sub:s.emulator?"Add the folder its games are in":"Choose the emulator that plays it",btn:"Fix",run:()=>BSS.engine.openConsole(c.id)})}
for(const c of emuAllList()){const st=BSS.previews.esGet(c.id).st,b=st&&st.bios;if(!b||b.ok||b.need==="opt")continue;
  L.push({label:`${c.name}: ${st.name||"its emulator"} needs a BIOS`,sub:"Copied from your own console into its BIOS folder",btn:"Show me",run:()=>BSS.engine.openConsole(c.id)})}
const nc=BSS.art.artNoCover();if(nc>0)L.push({label:`${nc} game${nc===1?" has":"s have"} no cover`,sub:"Find covers in Art Studio, console by console",btn:"Open",run:()=>{BSS.engine.goSecId("art");ST.focus="page";ST.rowI=0;BSS.engine.openSub({kind:"more",id:"art-studio"})}});
const es=emuAllState();if(es.todo>0)L.push({label:`${es.todo} emulator${es.todo===1?" isn't":"s aren't"} set up for your controller`,sub:"Controller, Home menu hotkeys and a BIOS folder in one go",btn:"Set up",run:()=>{BSS.engine.goSecId("pad");ST.focus="page";ST.rowI=0;BSS.engine.openSub({kind:"more",id:"pad-emusetup"})}});

{ const G=ST.raEmu?BSS.accounts.raGroups().filter(g=>g.e.exeKey&&!["unsupported","no-emulator","no-ra"].includes(g.e.state)):[],used=G.some(g=>g.e.state==="ok"&&g.e.emulator!=="RPCS3"&&g.e.emulator!=="Xenia")||!!gp("ra.user"),bad=used?G.filter(g=>g.e.state!=="ok"||g.e.popups===false):[];
  if(bad.length)L.push({label:bad.length===1?`${bad[0].e.emulator}: achievements ${bad[0].e.state==="ok"?"pop-ups are off":"won't unlock"}`:`${bad.length} emulators aren't ready for achievements`,sub:`Sign in once per emulator: ${bad.map(g=>g.e.emulator).join(", ")}`,btn:"Fix",run:()=>{BSS.engine.goSecId("acct");ST.focus="page";ST.rowI=0;BSS.engine.openSub({kind:"svc",id:"ra"})}}) }
if(acctDot()==="warn")L.push({label:"An account stopped working",sub:"Its sign-in or key needs another look",btn:"Open",run:()=>{BSS.engine.goSecId("acct");ST.focus="page";ST.rowI=0;BSS.ui.render()}});

if(!(window.bsPlatform&&bsPlatform.os==="android")&&!svcSet("igdb")&&gp("ui.moreShots")!==false&&consoleList().some(c=>sysCfg(c.id).enabled!==false&&(gameCount(c.id)||0)>0))
  L.push({label:"Connect IGDB for more screenshots and game info",sub:"Free with a Twitch developer account, about 5 minutes",btn:"Set up",tip:true,run:()=>{BSS.engine.goSecId("acct");ST.focus="page";ST.rowI=0;BSS.engine.openSub({kind:"svc",id:"igdb"})}});
return L}
function attnRows(){const L=attnList();if(!L.length)return [];
return [H("Needs attention",{em:()=>String(attnList().length)}),...L.map(x=>A(x.label,x.btn,x.sub+".",x.run,{ns:true,sub:()=>({text:x.sub,cls:x.tip?"":"warn"}),keys:"needs attention problem fix"}))]}
function emuAllList(){return consoleList().filter(c=>{const s=sysCfg(c.id);return s.enabled!==false&&BSS.previews.esCan(s)})}
function emuAllState(){let todo=0,done=0,wait=0;for(const c of emuAllList()){const st=BSS.previews.esGet(c.id).st;if(!st||!st.supported)continue;if(st.done)done++;else if(!st.ready)wait++;else if(!st.used)todo++}return {todo,done,wait}}
function emuAllSub(){const L=emuAllList();if(!L.length)return {text:"RetroArch, Dolphin, DuckStation, PCSX2 and PPSSPP"};const s=emuAllState();
return s.todo?{text:`${s.todo} not set up yet`,cls:"warn"}:{text:`${s.done} of ${L.length} set up`}}
ST.emuAllBusy=false;;
function emuAllRows(){const L=emuAllList(),R=[];
if(!L.length)return [BSS.consoles.infoRow("No emulator here can be set up yet","",{text:"Blackstone sets up RetroArch, Dolphin, DuckStation, PCSX2 and PPSSPP. Choose one for a console in Library first."})];
const s=emuAllState();
R.push(A("Set up all",ST.emuAllBusy?"Setting up…":s.todo?`Set up ${s.todo}`:"All set","Sets up every emulator below that isn't set up yet, with each console's usual switches. Your files are backed up first; each console's own page has Undo.",async()=>{
  if(ST.emuAllBusy)return;ST.emuAllBusy=true;BSS.engine.bump();let n=0,bad=0;try{await BSS.engine.save();for(const c of emuAllList()){const st=BSS.previews.esGet(c.id).st;if(!st||!st.supported||st.done||!st.ready||st.used)continue;
    try{const r=await api.emuSetupApply(c.id,{...BSS.previews.ES_DEF});if(r&&r.ok)n++;else bad++}catch{bad++}BSS.previews.esReset(c.id)}}
  finally{ST.emuAllBusy=false;BSS.ui.toast(n?`${n} emulator${n===1?"":"s"} set up`+(bad?` · ${bad} couldn't be`:""):bad?"Couldn't set them up":"Nothing left to set up");BSS.engine.bump()}},{ns:true,keys:"set up all emulators"}));
R.push(H("Consoles"));
for(const c of L)R.push(A(c.name,"Open",`${c.name}'s emulator and its Set up for me page, with every switch and Undo.`,()=>BSS.engine.openConsole(c.id),{ns:true,sub:()=>(BSS.previews.esGet(c.id),BSS.previews.esSub(c.id))}));
R.push(H(""),BSS.consoles.infoRow("Other emulators","",{text:"Eden, Cemu, Azahar, RPCS3, Xenia and the rest keep the controls you set in them."}));
return R}
ST.kidOpen=false;
ST.kidOpts=null;
ST.kidLockRow=null;;
const kidCfg=()=>{ST.cfg.ui=ST.cfg.ui||{};let k=ST.cfg.ui.kid;if(!k||typeof k!=="object")k=ST.cfg.ui.kid={on:false,pin:"",hidden:[]};if(!Array.isArray(k.hidden))k.hidden=[];return k};
const kidHash=p=>{let h=2166136261;for(const c of "bs-kid|"+String(p)){h^=c.charCodeAt(0);h=Math.imul(h,16777619)}return (h>>>0).toString(16).padStart(8,"0")};
const kidLocked=()=>{const k=ST.cfg&&ST.cfg.ui&&ST.cfg.ui.kid;return !!(k&&k.on&&k.pin)&&!ST.kidOpen};
function kidLockSection(){return {g:"",id:"kidlock",name:"Kid mode",ic:"sys",lead:"Kid mode is on. Enter the PIN to change settings.",rows:[
ST.kidLockRow||(ST.kidLockRow=X("PIN","","The PIN chosen when Kid mode was turned on.",{secret:true,get:()=>"",set:v=>kidTry(v),nosave:true,ns:true,ph:"Enter the PIN",keys:"kid mode pin unlock"})),
BSS.consoles.infoRow("Forgot the PIN?","",{text:"Close Blackstone, open config.json in its data folder and delete the \"kid\" part; Kid mode is off when it starts again"})]}}
function kidTry(v){const k=ST.cfg.ui&&ST.cfg.ui.kid;if(!k||!k.pin)return;
if(kidHash(String(v||"").trim())!==k.pin){BSS.engine.play("error");BSS.ui.toast("That's not the PIN");return}
ST.kidOpen=true;BSS.engine.play("open",1);BSS.ui.toast("Unlocked until Settings closes");
setTimeout(()=>{BSS.engine.secDrop();build();ST.sub=null;ST.secI=0;ST.rowI=0;ST.focus="side";if(ST.kidOpts)BSS.shelf.route(ST.kidOpts.page,ST.kidOpts);ST.sideSig="";BSS.ui.render()},0)}
ST.kidMemo={sig:null,rows:null,k:null};;
function kidRows(){const k=kidCfg(),sig=kidShelfList().map(s=>s.id).join();if(ST.kidMemo.sig===sig&&ST.kidMemo.k===k&&ST.kidMemo.rows)return ST.kidMemo.rows;ST.kidMemo={sig,k,rows:kidRows0(k)};return ST.kidMemo.rows}
function kidRows0(k){const R=[];
R.push({t:"toggle",label:"Kid mode",info:"Only the shelves ticked below show, and Settings, hiding, renaming, box art and Exit need the PIN. Playing, Details, manuals and the museum work as usual.",
  get:()=>!!k.on,set:v=>{if(v&&!k.pin){BSS.ui.toast("Choose a PIN first, just below");return}k.on=!!v;if(!v)ST.kidOpen=false},live:()=>shelf("reshelf"),keys:"kid mode child children parental lock pin guest family"});
R.push(X("PIN","","4 to 8 digits. Blackstone keeps only a scrambled copy, never the PIN itself.",{secret:true,get:()=>"",nosave:true,ns:true,ph:"Type it",sub:()=>({text:k.pin?"Set · press to change it":"Choose one before turning Kid mode on"}),
  set:v=>{const t=String(v||"").trim();if(!/^\d{4,8}$/.test(t)){BSS.ui.toast("A PIN is 4 to 8 digits");return}k.pin=kidHash(t);ST.kidOpen=true;BSS.engine.scheduleSave();BSS.ui.toast(k.on?"PIN changed":"PIN set: now turn Kid mode on");BSS.engine.bump()},keys:"kid pin password code"}));
R.push(H("Shelves kids can see",{em:()=>{const n=kidShelfList().filter(s=>!k.hidden.includes(s.id)).length;return `${n} of ${kidShelfList().length}`}}));
for(const s of kidShelfList())R.push({t:"toggle",label:s.name,info:`On: the ${s.name} shelf shows while Kid mode is on.`,ns:true,get:()=>!k.hidden.includes(s.id),
  set:v=>{const i=k.hidden.indexOf(s.id);if(v&&i>=0)k.hidden.splice(i,1);if(!v&&i<0)k.hidden.push(s.id)},live:()=>shelf("reshelf"),keys:"kid shelf console show hide"});
R.push(H(""),BSS.consoles.infoRow("Forgot the PIN?","",{text:"Close Blackstone, open config.json in its data folder and delete the \"kid\" part"}));
return R}
function kidShelfList(){const L=consoleList().filter(c=>sysCfg(c.id).enabled!==false).map(c=>({id:c.id,name:c.name}));
if(ST.cfg.steam&&ST.cfg.steam.enabled!==false)L.push({id:"pc",name:"PC"});L.push({id:"custom",name:"PC PORTS & RECOMPS"});
if(Object.values(ST.cfg.apps||{}).some(a=>a&&a.enabled!==false&&a.path))L.push({id:"media",name:"Media"});return L}
function svcRow(id,info,keys){return {t:"action",label:SVC_N[id],status:id,open:true,info,keys,run:()=>BSS.engine.openSub({kind:"svc",id}),...(id==="ra"?{sub:()=>{const t=BSS.accounts.raSummary();return t?{text:"Emulators: "+t}:null}}:{})}}
const svcMemo={};
function svcPage(id){return BSS.engine.expand(svcMemo[id]||(svcMemo[id]=svcPage0(id)))}
function svcPage0(id){const n=SVC_N[id]||id,P=(lead,rows)=>({g:"Library",id:"acct",name:n,lead,rows});
const test=(label,info)=>A(label,()=>ST.svcBusy[id]?"Checking…":"Test",info,()=>BSS.engine.testSvc(id),{status:id,keys:id});
if(id==="ra")return P("Achievements unlock inside each emulator, with its own pop-up as you play. Sign in once per emulator (not per console): RetroArch covers every console you play in it, Dolphin covers GameCube and Wii.",[

  H("Your emulators",{em:BSS.accounts.raSummary,when:()=>!!api.raEmulators}),
  {t:"dyn",fn:BSS.accounts.emuRows},
  A("Check again",()=>ST.raEmuBusy?"Checking…":"Check","Looks at each emulator's achievements sign-in again.",()=>BSS.accounts.loadRaEmu(true),{when:()=>!!api.raEmulators,keys:"retroachievements emulator sign in"}),
  H("Your progress in Blackstone (optional)"),
  T("Show achievements","ra.enabled",true,"Progress on each game's details, and a summary after you play. Needs your username and web API key below; the pop-ups in your games don't.",{keys:"retroachievements trophies",ra:true}),
  X("Username","ra.user","Your RetroAchievements username.",{ph:"Not set",ra:true,keys:"retroachievements account"}),
  X("Web API key","ra.key","On retroachievements.org → Settings → Keys. It only reads your public profile and progress. Stored encrypted.",{secret:true,ph:"Not set",ra:true,keys:"retroachievements"}),
  test("Test connection","Checks the account and shows your points."),
  A("Get your key","Open site","Opens your RetroAchievements settings page in the browser (Keys → Web API Key).",()=>openLink("https://retroachievements.org/settings"),{keys:"retroachievements api key"}),
]);

if(id==="romm")return P("Your own RomM server's games join your shelves, with Blackstone's full box art, manuals and achievements. A game that isn't on this device yet has a cloud on its case and is downloaded into its console's games folder when you press Play.",[
  X("Server address","romm.server","Your RomM server's address as you open it in a browser, like http://192.168.1.20:8080.",{ph:"Not set",keys:"romm server address url"}),
  A("Pair Blackstone with RomM",()=>BSS.accounts.RM.pair&&BSS.accounts.RM.pair.on?"Cancel":BSS.accounts.rommPaired()?"Pair again":"Pair","Shows a QR code: scan it with your phone, sign in to RomM there and approve Blackstone. No password is typed here, and RomM keeps Blackstone signed in. Needs RomM 5.0 or newer (older: Pair with a code, below).",BSS.accounts.rommPairToggle,{when:()=>!!gp("romm.server"),keys:"romm pair qr sign in login"}),
  H("",{pair:BSS.accounts.rommPairHtml,when:()=>!!(BSS.accounts.RM.pair&&(BSS.accounts.RM.pair.on||BSS.accounts.RM.pair.msg))}),
  {t:"text",label:"Pair with a code",info:"In RomM: your profile → Client API tokens → Pair, then type the 8-digit code here (RomM 4.8 and newer).",get:()=>BSS.accounts.RM.code||"",set:v=>{BSS.accounts.RM.code=String(v||"").replace(/\D/g,"").slice(0,12);BSS.accounts.rommPairCodeTry()},ph:"8-digit code",nosave:true,ns:true,when:()=>!!gp("romm.server"),keys:"romm pair code token"},
  A("Test the connection",()=>BSS.accounts.RM.busy?"Checking…":"Test","Checks the address and the pairing.",BSS.accounts.rommTestNow,{when:()=>!!gp("romm.server"),keys:"romm test",sub:()=>BSS.accounts.RM.test}),
  A("Look for new games now",()=>BSS.accounts.RM.syncing?"Looking…":"Sync","Blackstone checks RomM for new and changed games by itself a little after it starts; this does it now.",BSS.accounts.rommSyncNow,{when:BSS.accounts.rommPaired,keys:"romm sync refresh update"}),
  T("Show games that aren't on this device","romm.cloud",true,"Off: only RomM games you've already downloaded show on the shelves.",{rescan:true,when:BSS.accounts.rommPaired,keys:"romm cloud download show"}),
  T("Skip the HTTPS certificate check","romm.skipTls",false,"Only for a home server with its own (self-signed) certificate. Leave off otherwise.",{when:()=>/^https:/i.test(gp("romm.server")||""),keys:"romm https certificate self signed"}),
  A("Sign out of RomM","Sign out","Forgets the pairing and RomM's list of games on this device. Games you downloaded stay where they are.",()=>twice("romm-out",async()=>{await api.rommForget().catch(()=>{});BSS.accounts.RM.st=null;BSS.ui.toast("Signed out of RomM");BSS.accounts.rommStatusLoad(true)}),{when:BSS.accounts.rommPaired,keys:"romm sign out forget"})]);
if(id==="fanart")return P("Official disc art and logos for the movies on the museum's movie shelves. Without a key, discs are printed from each title's own logo and art.",[
  X("Key","keys.fanart","Your personal fanart.tv API key. Stored encrypted.",{secret:true,ph:"Not set",fan:true,keys:"api key movies fanart"}),
  test("Test the key","Checks the key."),
  A("Get a key","Open site","Opens fanart.tv's page for a free personal key.",()=>openLink("https://fanart.tv/get-an-api-key/"),{keys:"fanart"})]);

if(id==="igdb"){const on=()=>svcState("igdb").state==="ok";
  return P("The big game database behind many launchers makes each game's Details fuller. Optional and free: everything works without it.",[
  BSS.consoles.infoRow("Connected","",{text:"Looking for screenshots and game info for your games",cls:"ok"},{when:on,info:"Blackstone now looks your console games up on IGDB in the background, one at a time and never while you play: a game with fewer than 10 screenshots is topped up, and a missing description, genres, developer or release date is filled in (what LaunchBox already has stays). Opening a game's Details looks it up straight away. Each game is looked up once and kept.",keys:"igdb connected"}),
  H("What you get",{em:()=>on()?"Connected":"Free"}),
  BSS.consoles.infoRow("More screenshots","",{text:"Up to 10 a game"},{info:"A game with only a few screenshots in Details' Media gets more from IGDB, downloaded once and kept.",keys:"igdb screenshots"}),
  BSS.consoles.infoRow("Game info filled in where it's missing","",{text:"Description, genres, developer, release date"},{info:"Only what LaunchBox's database doesn't have for a game: nothing it has is replaced.",keys:"igdb game info description genres developer publisher release"}),
  BSS.consoles.infoRow("Official trailers","",{text:"The game's own trailer in Details"},{info:"IGDB lists the official trailers for many games.",keys:"igdb trailers video"}),
  BSS.consoles.infoRow("Free","",{text:"With a Twitch developer account"},{info:"IGDB is run by Twitch. Its key is free: you register a small \"application\" on Twitch's developer site and copy two codes from it.",keys:"igdb free twitch"}),
  H("Get your free key",{em:()=>"About 5 minutes"}),
  A("1. Open Twitch's developer console","Open site","Opens dev.twitch.tv/console in your browser. Sign in with your Twitch account, or make a free one. Twitch asks you to turn on two-step sign-in (Two-Factor Authentication) the first time.",()=>openLink("https://dev.twitch.tv/console"),{sub:()=>({text:"dev.twitch.tv/console"}),keys:"igdb twitch developer console"}),
  H("",{pair:BSS.accounts.igdbQrHtml,when:()=>!on()&&BSS.accounts.igdbQr()}),
  BSS.consoles.infoRow("2. Register your application","",{text:"Applications → Register Your Application"},{info:"In the console, open Applications and press Register Your Application, then fill it in as below and press Create.",keys:"igdb twitch register application"}),
  BSS.consoles.infoRow("Name","Anything, like Blackstone",null,{info:"Any name Twitch accepts. Only you see it."}),
  BSS.consoles.infoRow("OAuth Redirect URL","http://localhost",null,{info:"Type http://localhost and press Add. Blackstone never uses it, but Twitch needs one.",keys:"igdb oauth redirect url localhost"}),
  BSS.consoles.infoRow("Category","Application Integration",null,{info:"Pick Application Integration from the list."}),
  BSS.consoles.infoRow("Client type","Confidential",null,{info:"Choose Confidential."}),
  BSS.consoles.infoRow("3. Copy the Client ID and a New Secret","",{text:"Manage your application"},{info:"Back in Applications, press Manage beside it. Copy the Client ID, then press New Secret and copy the secret too (Twitch shows it only once).",keys:"igdb twitch client id new secret"}),
  H("4. Paste both here"),
  X("Client ID","keys.igdbId","Your Twitch app's Client ID. Stored encrypted.",{ph:"Not set",fan:true,keys:"igdb twitch client id"}),
  X("Client Secret","keys.igdbSecret","Your Twitch app's Client Secret. Stored encrypted, sent only to Twitch.",{secret:true,ph:"Not set",fan:true,keys:"igdb twitch client secret"}),
  H("5. Test"),
  test("Test the key","Asks Twitch for an IGDB token with these. Once it works, Blackstone starts looking for screenshots and game info for your games.")])}
if(id==="steamgriddb")return P("Community-made posters for your games, offered in Art Studio next to the real box scans (Pick exact on the Front; the HD shelf style may use them). Optional.",[
  X("Key","keys.steamgriddb","Your SteamGridDB API key. Stored encrypted.",{secret:true,ph:"Not set",fan:true,keys:"api key steamgriddb steam grid posters"}),
  test("Test the key","Checks the key."),
  A("Get a free key","Open site","Sign in at steamgriddb.com (a free Steam sign-in), then Preferences → API → copy the key and paste it above.",()=>openLink("https://www.steamgriddb.com/profile/preferences/api"),{keys:"steamgriddb"})]);
return P("Box fronts, backs, full wraps (Blackstone cuts the spine from them) and disc or cartridge art, by region, in Art Studio. Optional, and needs a free ScreenScraper account. ScreenScraper only answers apps registered with it: until Blackstone's registration is done, the test says \"Not available yet\" and no account can sign in (unless you have your own developer login, below). Box art still comes from libretro, LaunchBox and SteamGridDB meanwhile.",[
  X("Username","keys.ssUser","Your screenscraper.fr username. Stored encrypted.",{ph:"Not set",fan:true,keys:"screenscraper account user login"}),
  X("Password","keys.ssPass","Your screenscraper.fr password. Stored encrypted, sent only to ScreenScraper.",{secret:true,ph:"Not set",fan:true,keys:"screenscraper password"}),
  X("Developer ID","keys.ssDevId","Only if ScreenScraper gave you a developer login of your own (devid). Blackstone uses its own registration otherwise, once it has one.",{ph:"Only if you have one",fan:true,keys:"screenscraper devid developer"}),
  X("Developer password","keys.ssDevPass","The developer password (devpassword) that goes with your developer ID. Stored encrypted.",{secret:true,ph:"Only if you have one",fan:true,keys:"screenscraper devpassword developer"}),
  test("Test the account","Signs in and shows how many lookups the account has left today."),
  A("Get a free account","Open site","Opens ScreenScraper's sign-up page. A free account allows a set number of lookups a day; a donation raises it.",()=>openLink("https://www.screenscraper.fr/membreinscription.php"),{keys:"screenscraper sign up register"}),
  A("Ask for developer access","Open site","Opens ScreenScraper's forum, where developers ask for a developer ID and password. Only for using a developer login of your own.",()=>openLink("https://www.screenscraper.fr/forumsujets.php?frub=12&numpage=0"),{keys:"screenscraper devid developer"})])}
BSS.devices={attnList,attnRows,emuAllList,emuAllRows,emuAllState,emuAllSub,kidCfg,kidHash,kidLockSection,kidLocked,kidRows,kidRows0,kidShelfList,kidTry,regroup,svcMemo,svcPage,svcPage0,svcRow};
})();
