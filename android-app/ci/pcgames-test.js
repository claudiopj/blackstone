'use strict';
const path = require('path'), fs = require('fs'), os = require('os');

module.exports = async function pcGamesPass({ browser, base, check, newPage }) {
  const root = path.resolve(__dirname, '..', '..');

  try {
    const pcc = require(path.join(root, 'main', 'pccovers.js')), d = fs.mkdtempSync(path.join(os.tmpdir(), 'bs-pcc-')), asked = [], got = [];
    const img = Buffer.alloc(3000, 7); img[0] = 0xff; img[1] = 0xd8;
    pcc.init({ dataDir: d, log: () => {}, fileUrl: f => 'bsfile:///' + f, steamCover: () => null, steamgrid: { enabled: () => false },
      fetchImage: async u => { got.push(u); return /_2x/.test(u) ? null : img; }, steamSearch: async (t, exact) => { asked.push([t, exact]); return /hollow/i.test(t) ? [{ id: '367520', name: 'Hollow Knight' }] : []; } });
    const st = await pcc.options({ id: 'steam-1145360', appid: '1145360', title: '' });
    const cu = await pcc.options({ id: 'custom-hollow', title: 'Hollow Knight' }), none = await pcc.options({ id: 'custom-x', title: 'Zzq' }), typed = await pcc.options({ id: 'custom-x', title: 'hollow', term: true });
    got.length = 0; const used = await pcc.use('custom-hollow', 'st0');
    check('PC covers (node): with no SteamGridDB key a Steam game gets Steam\'s store cover, a custom game the Steam game of its name (asked exactly, a typed name loosely), none when Steam has none; Use takes the sharpest that downloads',
      !st.sgdb && st.list.length === 1 && st.list[0].source === 'steamstore' && cu.list.length === 1 && /Hollow Knight on Steam/.test(cu.list[0].sub) && none.list.length === 0
        && typed.list.length === 1 && asked.some(a => a[0] === 'Hollow Knight' && a[1] === true) && asked.some(a => a[0] === 'hollow' && a[1] === false)
        && /367520\/library_600x900_2x/.test(got[0]) && fs.existsSync(used) && pcc.cover('custom-hollow') === used, JSON.stringify({ st: st.list, cu: cu.list.map(x => x.sub), none: none.list.length, typed: typed.list.length, asked, got }).slice(0, 600));
    fs.rmSync(d, { recursive: true, force: true });
  } catch (e) { check('PC covers (node) ran to the end', false, e && e.stack ? e.stack.split('\n').slice(0, 2).join(' ') : e); }
  try {
    const pcg = require(path.join(root, 'main', 'pcgames.js'));
    const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'bs-pc-'));
    const mk = (p, body) => { fs.mkdirSync(path.dirname(p), { recursive: true }); fs.writeFileSync(p, body); };

    const man = path.join(tmp, 'Manifests'), inst = path.join(tmp, 'Epic Games');
    mk(path.join(inst, 'Ember', 'Ember.exe'), 'MZ'); mk(path.join(inst, 'UE', 'x'), ''); mk(path.join(inst, 'Half', 'x'), '');
    const item = (f, o) => mk(path.join(man, f + '.item'), JSON.stringify(o));
    item('a', { DisplayName: 'Ember Trail', AppName: 'Ember', CatalogNamespace: 'ns1', CatalogItemId: 'it1', InstallLocation: path.join(inst, 'Ember'), LaunchExecutable: 'Ember.exe', AppCategories: ['public', 'games', 'applications'] });
    item('b', { DisplayName: 'Unreal Engine', AppName: 'UE_5.4', InstallLocation: path.join(inst, 'UE'), AppCategories: ['engines'] });
    item('c', { DisplayName: 'A Plugin', AppName: 'plug', InstallLocation: path.join(inst, 'UE'), AppCategories: ['plugins'] });
    item('d', { DisplayName: 'Half Done', AppName: 'Half', InstallLocation: path.join(inst, 'Half'), bIsIncompleteInstall: true, AppCategories: ['games'] });
    item('e', { DisplayName: 'Gone', AppName: 'Gone', InstallLocation: path.join(inst, 'Gone'), AppCategories: ['games'] });
    const epic = pcg.epicGames(man);
    check('PC games: Epic lists installed games only, started through the Epic launcher\'s link',
      epic.length === 1 && epic[0].title === 'Ember Trail' && epic[0].uri === 'com.epicgames.launcher://apps/ns1%3Ait1%3AEmber?action=launch&silent=true', JSON.stringify(epic));

    const q3 = path.join(tmp, 'QuiverLauncher-win-Portable');
    mk(path.join(q3, 'QuiverLauncher.exe'), 'MZ');
    mk(path.join(q3, 'apps.json'), JSON.stringify({ apps: [{ name: 'Quarantine', folderName: 'Quarantine-Recomp', installPath: null, appIconUrl: 'https://cdn.example/icon.png', repository: 'acr/quarantine', tags: ['recomp'] }, { name: 'Not Installed', folderName: 'Nope', repository: 'x/nope' }] }));
    mk(path.join(q3, 'settings.json'), JSON.stringify({ AppsPath: '', UserAppDisplayNames: {} }));
    mk(path.join(q3, 'Apps', 'Quarantine-Recomp', 'Quarantine.exe'), 'MZ' + 'x'.repeat(5000)); mk(path.join(q3, 'Apps', 'Quarantine-Recomp', 'unins000.exe'), 'MZ' + 'x'.repeat(9000));
    const g3 = pcg.quiverGames(q3);
    check('PC games: Quiver 3 gives each installed app its program and name (not the uninstaller, not apps that aren\'t installed)',
      g3.length === 1 && g3[0].title === 'Quarantine' && /Quarantine\.exe$/.test(g3[0].exe) && g3[0].source === 'quiver', JSON.stringify(g3.map(g => ({ t: g.title, e: path.basename(g.exe) }))));

    const q4 = path.join(tmp, 'q4');
    mk(path.join(q4, 'installs.json'), JSON.stringify({ 'github:a/ship': { version: '1', folder: 'Ship', executables: ['soh.exe'] } }));
    mk(path.join(q4, 'library.json'), JSON.stringify([{ id: 'github:a/ship', slug: 'ship', overrides: { name: 'Ship of Harkinian' } }]));
    mk(path.join(q4, 'apps', 'Ship', 'soh.exe'), 'MZ');
    const g4 = pcg.quiverGames(q4);
    check('PC games: Quiver 4 gives each install its program and the name the player chose',
      g4.length === 1 && g4[0].title === 'Ship of Harkinian' && /soh\.exe$/.test(g4[0].exe), JSON.stringify(g4.map(g => ({ t: g.title, e: path.basename(g.exe) }))));

    const c = pcg.customGames([{ id: 'a', title: 'Mine', exe: path.join(q3, 'QuiverLauncher.exe') }, { id: 'b', title: 'Gone', exe: path.join(tmp, 'gone.exe') }]);
    const config = require(path.join(root, 'main', 'config.js'));
    const clean = config.normalize({ pc: { custom: [{ title: 'Ok', exe: 'C:\\x.exe' }, { title: 'No exe' }, 'junk'], epic: 'yes' } }).pc;
    fs.rmSync(tmp, { recursive: true, force: true });
    check('PC games: a hand-added game whose program is gone is left out; a saved config keeps clean entries only',
      c.length === 1 && c[0].title === 'Mine' && clean.custom.length === 1 && clean.custom[0].exe === 'C:\\x.exe' && clean.epic === true, JSON.stringify({ c, clean }));

    const reg = pcg.parseReg('\r\nHKEY_LOCAL_MACHINE\\SOFTWARE\\WOW6432Node\\GOG.com\\Games\\1207658924\r\n    gameName    REG_SZ    Lantern Keep\r\n    path    REG_SZ    C:\\GOG Games\\Lantern Keep\r\n    dependsOn    REG_SZ    \r\n\r\nHKEY_LOCAL_MACHINE\\SOFTWARE\\WOW6432Node\\Ubisoft\\Launcher\\Installs\\4740\r\n    InstallDir    REG_SZ    C:/Ubisoft/Harbor Run/\r\n');
    const g1 = reg.get('HKEY_LOCAL_MACHINE\\SOFTWARE\\WOW6432Node\\GOG.com\\Games\\1207658924') || {}, u1 = reg.get('HKEY_LOCAL_MACHINE\\SOFTWARE\\WOW6432Node\\Ubisoft\\Launcher\\Installs\\4740') || {};
    const tmp2 = fs.mkdtempSync(path.join(os.tmpdir(), 'bxstores-'));
    const ea = path.join(tmp2, 'EA Games', 'Dust Rally'); fs.mkdirSync(path.join(ea, '__Installer'), { recursive: true }); fs.writeFileSync(path.join(ea, 'DustRally.exe'), 'x'.repeat(5000));
    fs.writeFileSync(path.join(ea, '__Installer', 'installerdata.xml'), '<DiPManifest><contentIDs><contentID>Origin.OFR.50.0001234</contentID><contentID>1234567</contentID></contentIDs><gameTitles><gameTitle locale="de_DE">Staub</gameTitle><gameTitle locale="en_US">Dust Rally &amp; Friends</gameTitle></gameTitles></DiPManifest>');
    const xb = path.join(tmp2, 'XboxGames'); fs.mkdirSync(path.join(xb, 'Lumen Garden', 'Content'), { recursive: true }); fs.mkdirSync(path.join(xb, 'GameSave', 'Content'), { recursive: true });
    fs.writeFileSync(path.join(xb, 'Lumen Garden', 'Content', 'MicrosoftGame.config'), '<Game><Identity Name="Studio.LumenGarden" Publisher="CN=Studio" Version="1.0.0.0"/><ExecutableList><Executable Name="Lumen.exe" Id="Game"/></ExecutableList><ShellVisuals DefaultDisplayName="Lumen Garden"/></Game>');
    const eaL = pcg.eaFromDirs([ea]), xbL = pcg.xboxScan([xb]);
    fs.rmSync(tmp2, { recursive: true, force: true });
    check('PC stores: GOG and Ubisoft registry entries read; an EA game\'s title and EA app link; an Xbox game\'s package and title (GameSave skipped)',
      g1.gamename === 'Lantern Keep' && g1.dependson === '' && u1.installdir === 'C:/Ubisoft/Harbor Run/' &&
      eaL.length === 1 && eaL[0].title === 'Dust Rally & Friends' && eaL[0].uri === 'origin2://game/launch?offerIds=Origin.OFR.50.0001234%2C1234567&autoDownload=1' &&
      xbL.length === 1 && xbL[0].name === 'Studio.LumenGarden' && xbL[0].appId === 'Game' && xbL[0].title === 'Lumen Garden', JSON.stringify({ g1, u1, eaL, xbL }));
    const cl2 = config.normalize({ pc: {} }).pc;
    check('PC stores: the four store switches default to on', ['gog', 'ubisoft', 'ea', 'xbox'].every(k => cl2[k] === true), JSON.stringify(cl2));
  } catch (e) { check('PC games: module checks ran', false, e && e.stack ? e.stack.split('\n').slice(0, 2).join(' ') : e); }

  const { ctx, page, errors } = await newPage(browser, null);
  try {
    await page.goto(base + '?platform=windows&shelf=1&pcx=1');
    await page.waitForFunction(() => window.Shelf && Shelf._qs && Shelf._qs().g && window.Setup, null, { timeout: 90000, polling: 250 });
    await page.waitForTimeout(1500);
    const sh = await page.evaluate(() => ({ counts: Shelf.gameCounts(), tabs: [...document.querySelectorAll('#tabs > *')].map(e => e.textContent.trim()) }));
    check('PC games (Windows): a Custom shelf (its own tab) holds the Quiver recomp; the PC shelf has one more game (Epic\'s)',
      sh.tabs.includes('Custom') && sh.counts.custom === 1 && sh.counts.pc >= 1, JSON.stringify(sh));

    const play = await page.evaluate(async () => { const w = ms => new Promise(r => setTimeout(r, ms));
      const key = k => document.dispatchEvent(new KeyboardEvent('keydown', { key: k, bubbles: true }));
      const word = () => (document.getElementById('sysWord') || {}).textContent || '';
      for (let i = 0; i < 20 && !/Custom/i.test(word()); i++) { key('ArrowDown'); await w(500); }
      const out = { shelf: word(), game: Shelf._qs().g };
      key('i'); await w(900); out.how = ((document.getElementById('dDesc') || {}).textContent || '') + ' ' + ((document.getElementById('dHow') || {}).textContent || ''); out.chips = ((document.getElementById('dChips') || {}).textContent || ''); key('i'); await w(700);
      key('Enter'); await w(1500); out.mode = Shelf.getMode(); out.launched = (window.__pcLaunched || []).slice();
      for (let i = 0; i < 40 && Shelf.getMode() !== 'browse'; i++) await w(250); out.back = Shelf.getMode();

      for (let i = 0; i < 20 && !word().trim().startsWith('PC'); i++) { key('ArrowUp'); await w(500); }
      for (let i = 0; i < 10 && Shelf._qs().g !== 'Ember Trail'; i++) { key('ArrowRight'); await w(350); }
      out.epic = { shelf: word(), game: Shelf._qs().g };
      if (out.epic.game !== 'Ember Trail') return out;
      key('i'); await w(900); out.epic.how = ((document.getElementById('dDesc') || {}).textContent || '') + ' ' + ((document.getElementById('dHow') || {}).textContent || ''); out.epic.chips = ((document.getElementById('dChips') || {}).textContent || ''); key('i'); await w(700);
      key('Enter'); await w(1600); out.epic.launched = (window.__pcLaunched || []).includes('epic-ember-trail'); out.epic.mode = Shelf.getMode();
      key('Escape'); for (let i = 0; i < 20 && Shelf.getMode() !== 'browse'; i++) await w(250); out.epic.back = Shelf.getMode(); return out; });
    check('PC games (Windows): the Epic game on the PC shelf says it starts through Epic, Play hands it over by id, Back returns',
      play.epic.game === 'Ember Trail' && /Epic/.test(play.epic.how) && /Epic Games/.test(play.epic.chips) && play.epic.launched && play.epic.back === 'browse', JSON.stringify(play.epic));

    const st7 = await page.evaluate(async () => { const w = ms => new Promise(r => setTimeout(r, ms)), out = {};
      const key = k => document.dispatchEvent(new KeyboardEvent('keydown', { key: k, bubbles: true }));
      const go = async t => { for (let i = 0; i < 12 && Shelf._qs().g !== t; i++) { key('ArrowRight'); await w(350); } if (Shelf._qs().g !== t) for (let i = 0; i < 12 && Shelf._qs().g !== t; i++) { key('ArrowLeft'); await w(350); } return Shelf._qs().g === t; };
      out.chips = {};
      for (const [t, src] of [['Lantern Keep', 'GOG'], ['Harbor Run', 'Ubisoft'], ['Dust Rally', 'EA'], ['Lumen Garden', 'Xbox']]) {
        if (!(await go(t))) { out.chips[t] = 'not found'; continue; }
        key('i'); await w(800); out.chips[t] = ((document.getElementById('dChips') || {}).textContent || '') + ' | ' + ((document.getElementById('dHow') || {}).textContent || ''); key('i'); await w(600); }
      if (await go('Harbor Run')) { key('Enter'); await w(1600); out.ubi = { launched: (window.__pcLaunched || []).includes('ubisoft-4740'), mode: Shelf.getMode(), note: (document.getElementById('launch') || {}).textContent || '' };
        key('Escape'); for (let i = 0; i < 20 && Shelf.getMode() !== 'browse'; i++) await w(250); out.ubi.back = Shelf.getMode(); }
      if (await go('Lantern Keep')) { key('Enter'); await w(1500); out.gog = { launched: (window.__pcLaunched || []).includes('gog-1207658924'), mode: Shelf.getMode() };
        for (let i = 0; i < 40 && Shelf.getMode() !== 'browse'; i++) await w(250); out.gog.back = Shelf.getMode(); }
      return out; });
    check('PC stores (Windows): GOG, Ubisoft, EA and Xbox games are on the PC shelf, each naming its store in Details',
      ['GOG', 'Ubisoft', 'EA', 'Xbox'].every((s, i) => new RegExp(s).test(st7.chips[['Lantern Keep', 'Harbor Run', 'Dust Rally', 'Lumen Garden'][i]] || '')), JSON.stringify(st7.chips));
    check('PC stores (Windows): a Ubisoft game is handed to Ubisoft Connect (Back returns); a GOG game is started by Blackstone and the shelf comes back',
      !!st7.ubi && st7.ubi.launched && /Ubisoft Connect/.test(st7.ubi.note) && st7.ubi.back === 'browse' && !!st7.gog && st7.gog.launched && st7.gog.mode === 'launch' && st7.gog.back === 'browse', JSON.stringify({ ubi: st7.ubi, gog: st7.gog }));
    check('PC games (Windows): Play on a Custom shelf game starts it by id (launch:pc) and the shelf comes back when it closes',
      /Custom/i.test(play.shelf) && play.game === 'Quarantine' && play.launched.includes('quiver-quarantine') && play.mode === 'launch' && play.back === 'browse', JSON.stringify(play));
    check('PC games (Windows): a Quiver game says where it came from (no Steam wording)', /Quiver/.test(play.how + play.chips) && !/Steam/.test(play.how), JSON.stringify({ how: play.how, chips: play.chips }));

    const st = await page.evaluate(async () => { const w = ms => new Promise(r => setTimeout(r, ms)), out = {};
      const names = () => [...document.querySelectorAll('#bss .bss-row .nm')].map(e => e.textContent);
      const row = n => [...document.querySelectorAll('#bss .bss-row')].find(r => ((r.querySelector('.nm') || {}).textContent || '') === n);
      const cfg = async () => (await window.blackstone.getConfig()).config.pc || {};
      for (let i = 0; i < 40 && Shelf.getMode() !== 'browse'; i++) await w(250);
      Setup.open({ page: 'pc' }); for (let i = 0; i < 40 && !document.querySelector('#bss.on .bss-row'); i++) await w(150); await w(600);
      out.pcPage = names();

      if (row('Other PC games')) { row('Other PC games').click(); await w(700); out.otherTo = (document.querySelector('#bss .bss-title') || {}).textContent || ''; }

      const typed = async q => { for (const ch of q) { document.dispatchEvent(new KeyboardEvent('keydown', { key: ch, bubbles: true })); await w(30); } await w(400); const r = names().slice(0, 12);
        document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true })); await w(200); document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true })); await w(300); return r; };
      out.findPn = await typed('playnite'); out.findDecomp = await typed('decomp');
      out.hasPn = !!(window.blackstone && window.blackstone.playnitePlan);
      if (window.Settings && Settings.isOpen && Settings.isOpen()) { await Settings.close(); await w(800); }
      Setup.open({ page: 'custom' }); for (let i = 0; i < 40 && !row('Add games'); i++) await w(150); await w(800);
      out.page = names(); out.quiverRow = (row('Quiver Launcher') || {}).textContent || '';
      row('Add games').click(); for (let i = 0; i < 40 && !row('Add one program'); i++) await w(150); await w(400); row('Add one program').click(); await w(1200); out.added = (await cfg()).custom;
      if (window.Settings && Settings.isOpen && Settings.isOpen()) { await Settings.close(); await w(800); }
      Setup.open({ page: 'custom' }); for (let i = 0; i < 40 && !row('Add games'); i++) await w(150); await w(800); out.after = names();
      const rm = names().find(n => /^Remove /.test(n)); if (rm) { row(rm).click(); await w(300); row(rm).click(); await w(1200); }
      out.removed = (await cfg()).custom;
      if (window.Settings && Settings.isOpen && Settings.isOpen()) { await Settings.close(); await w(800); } return out; });
    check('PC games (Windows): Settings → PC games has the Epic switch; Custom games has Quiver and Add games',
      st.pcPage.includes('Show installed Epic Games') && st.page.includes("Show Quiver Launcher's games") && st.page.includes('Add games') && /Found/.test(st.quiverRow), JSON.stringify({ pc: st.pcPage, page: st.page, q: st.quiverRow }).slice(0, 500));
    check('Custom games (beta.12): every way in is on the page itself (Playnite, programs for decomps and ports, a folder, Quiver); PC games points there; search finds Playnite and decomps',
      st.page.includes('Add programs') && st.page.includes('Scan a folder of games') && (!st.hasPn || st.page.includes('Import from Playnite (experimental)')) &&
      st.pcPage.includes('Other PC games') && /Custom games/.test(st.otherTo || '') &&
      (!st.hasPn || st.findPn.includes('Import from Playnite (experimental)')) && st.findDecomp.includes('Add programs'),
      JSON.stringify({ pcOtherRow: st.pcPage.includes('Other PC games'), other: st.otherTo, page: st.page.slice(0, 8), pn: st.findPn, decomp: st.findDecomp, hasPn: st.hasPn }).slice(0, 600));
    check('PC games (Windows): Add games → Add one program puts it on the Custom shelf named from its file; Remove (pressed twice) takes it off',
      (st.added || []).length === 1 && st.added[0].title === 'program' && /program\.exe$/.test(st.added[0].exe) && st.after.includes('program') && (st.removed || []).length === 0, JSON.stringify({ added: st.added, removed: st.removed }).slice(0, 400));

    const cv = await page.evaluate(async () => { const w = ms => new Promise(r => setTimeout(r, ms));
      const key = k => document.dispatchEvent(new KeyboardEvent('keydown', { key: k, bubbles: true }));
      for (let i = 0; i < 40 && Shelf.getMode() !== 'browse'; i++) await w(250);
      const word = () => (document.getElementById('sysWord') || {}).textContent || '';
      for (let i = 0; i < 20 && !/^Custom/.test(word().trim()); i++) { key('ArrowDown'); await w(500); }
      const out = { game: Shelf._qs().g };

      key('i'); await w(900); const btn = document.getElementById('dBoxArtPc'), inMore = document.getElementById('dBoxArt');
      { const mb = document.getElementById('dMoreBtn'); if (btn && btn.closest('#dMenu') && mb) { mb.click(); await w(500); } }
      out.button = !!btn && !btn.hidden && btn.getBoundingClientRect().width > 0 && !!inMore && inMore.hidden; if (btn) btn.click(); await w(900);
      const tiles = () => [...document.querySelectorAll('.coverpick .cp-tile')].map(t => t.textContent.trim());
      out.mode = Shelf.getMode(); out.tiles = tiles(); out.note = ((document.querySelector('.coverpick .cp-note') || {}).textContent || '');
      out.at = ((document.querySelector('.coverpick .cp-tile.on') || {}).textContent || '').trim();
      key('ArrowRight'); await w(200); out.moved = ((document.querySelector('.coverpick .cp-tile.on') || {}).textContent || '').trim();
      key('Enter'); await w(900); out.used = Object.assign({}, window.__pcCovers || {}); out.after = Shelf.getMode(); out.toast = ((document.getElementById('toast') || {}).textContent || '');
      key('i'); await w(900); const b2 = document.getElementById('dBoxArtPc'); if (b2) b2.click(); await w(900); out.again = tiles();
      key('Escape'); await w(500); out.closed = Shelf.getMode();

      key('i'); await w(900); const b3 = document.getElementById('dBoxArtPc'); if (b3) b3.click(); await w(900);
      const first = document.querySelector('.coverpick .cp-tile'); out.searchTile = first ? first.textContent.trim() : ''; if (first) first.click();
      for (let i = 0; i < 40 && !document.querySelector('#bss.on .bss-row'); i++) await w(150); await w(600);
      out.searchPage = (document.querySelector('#bss .bss-title') || {}).textContent || '';
      out.searchRows = [...document.querySelectorAll('#bss .bss-row .nm')].map(e => e.textContent).slice(0, 6);
      key('Enter'); await w(400); const inp = document.querySelector('#bss .bss-edit'); if (inp) { inp.value = 'Quarantine 1994'; inp.dispatchEvent(new Event('input', { bubbles: true })); } key('Enter');
      for (let i = 0; i < 30 && Shelf.getMode() !== 'cover'; i++) await w(200); await w(600);
      out.searchMode = Shelf.getMode(); out.term = window.__pcCoverTerm; out.searchNote = ((document.querySelector('.coverpick .cp-note') || {}).textContent || '');
      key('Escape'); await w(500); return out; });
    check('PC games (Windows): Box art on a PC game opens the cover picker (SteamGridDB covers, a picture of yours); A uses one and the picker closes; Automatic cover is offered after',
      cv.button && cv.mode === 'cover' && cv.tiles.length >= 4 && cv.tiles.some(t => /A picture of yours/.test(t)) && /SteamGridDB/.test(cv.at) && cv.moved !== cv.at && /3 covers from SteamGridDB/.test(cv.note)
        && cv.used['quiver-quarantine'] === 'sg1' && cv.after === 'browse' && /New cover for Quarantine/.test(cv.toast) && cv.again.some(t => /Automatic cover/.test(t)) && cv.closed === 'browse', JSON.stringify(cv).slice(0, 600));
    check('PC games (Windows): the cover picker\'s Search by name opens a Search for page; Enter brings the picker back with covers for the typed name',
      /Search by name/.test(cv.searchTile) && /Search for a cover/.test(cv.searchPage) && cv.searchMode === 'cover' && cv.term === 'Quarantine 1994' && /for "Quarantine 1994"/.test(cv.searchNote), JSON.stringify({ t: cv.searchTile, p: cv.searchPage, rows: cv.searchRows, m: cv.searchMode, term: cv.term, n: cv.searchNote }));

    const nk = await page.evaluate(async () => { const w = ms => new Promise(r => setTimeout(r, ms)), out = {};
      const key = k => document.dispatchEvent(new KeyboardEvent('keydown', { key: k, bubbles: true }));
      for (let i = 0; i < 40 && Shelf.getMode() !== 'browse'; i++) await w(250);
      window.__noSgdb = true; out.game = Shelf._qs().g;
      key('i'); await w(900); const b = document.getElementById('dBoxArtPc'); if (b) b.click(); for (let i = 0; i < 20 && !document.querySelector('.coverpick .cp-tile'); i++) await w(150); await w(300);
      const tiles = [...document.querySelectorAll('.coverpick .cp-tile')]; out.tiles = tiles.map(t => t.textContent.trim());
      out.note = ((document.querySelector('.coverpick .cp-note') || {}).textContent || ''); const last = tiles[tiles.length - 1];
      out.slotLast = !!last && last.classList.contains('acct') && /Add SteamGridDB/.test(last.textContent);
      out.at = ((document.querySelector('.coverpick .cp-tile.on') || {}).textContent || '').trim();
      if (last) last.click(); for (let i = 0; i < 30 && !(window.Settings && Settings.isOpen && Settings.isOpen()); i++) await w(150); await w(900);
      out.settings = !!(window.Settings && Settings.isOpen && Settings.isOpen()); out.page = ((document.getElementById('bss') || {}).textContent || '').includes('SteamGridDB');
      if (out.settings) { await Settings.close(); } for (let i = 0; i < 30 && Shelf.getMode() !== 'cover'; i++) await w(150); await w(400);
      out.back = Shelf.getMode(); out.backGame = ((document.querySelector('.coverpick .bp-game') || {}).textContent || '');
      key('Escape'); await w(500); out.closed = Shelf.getMode(); window.__noSgdb = false; return out; });
    check('PC games (Windows): with no SteamGridDB key the cover picker offers Steam\'s cover and Search by name, and a lit Add SteamGridDB slot that opens its page; closing Settings brings the picker back',
      nk.tiles.some(t => /Steam's cover/.test(t)) && nk.tiles.some(t => /Search by name/.test(t)) && /Steam's cover/.test(nk.at) && nk.slotLast && /free SteamGridDB key/.test(nk.note)
        && nk.settings && nk.page && nk.back === 'cover' && nk.backGame === nk.game && nk.closed === 'browse', JSON.stringify(nk).slice(0, 700));

    const rn = await page.evaluate(async () => { const w = ms => new Promise(r => setTimeout(r, ms)), out = {};
      const key = k => document.dispatchEvent(new KeyboardEvent('keydown', { key: k, bubbles: true }));
      for (let i = 0; i < 40 && Shelf.getMode() !== 'browse'; i++) await w(250);
      out.before = Shelf._qs().g;
      key('i'); await w(900); const b = document.getElementById('dRename'); out.button = !!b && !b.hidden; if (b) b.click();
      for (let i = 0; i < 40 && !document.querySelector('#bss.on .bss-row'); i++) await w(150); await w(700);
      out.page = (document.querySelector('#bss .bss-title') || {}).textContent || '';
      out.rows = [...document.querySelectorAll('#bss .bss-row')].map(r => r.textContent.replace(/\s+/g, ' ').trim().slice(0, 40)); out.cur = ((document.querySelector('#bss .bss-row.cur') || {}).textContent || '').slice(0, 40);

      key('Enter'); await w(400);
      const inp = document.querySelector('#bss .bss-edit'); out.editing = !!inp; if (inp) { inp.value = 'Quarantine DOS'; inp.dispatchEvent(new Event('input', { bubbles: true })); }
      key('Enter'); await w(1200);
      out.saved = ((await window.blackstone.getConfig()).config.games || {})['quiver-quarantine'];
      out.resetRow = [...document.querySelectorAll('#bss .bss-row .nm')].some(e => e.textContent === "Use the file's name");
      if (window.Settings && Settings.isOpen && Settings.isOpen()) { await Settings.close(); await w(1500); }
      for (let i = 0; i < 20 && Shelf._qs().g !== 'Quarantine DOS'; i++) await w(250); out.after = Shelf._qs().g;

      key('i'); await w(900); const b2 = document.getElementById('dRename'); if (b2) b2.click(); for (let i = 0; i < 40 && !document.querySelector('#bss.on .bss-row'); i++) await w(150); await w(700);
      const rr = [...document.querySelectorAll('#bss .bss-row')].find(r => ((r.querySelector('.nm') || {}).textContent || '') === "Use the file's name"); if (rr) rr.click(); await w(1200);
      if (window.Settings && Settings.isOpen && Settings.isOpen()) { await Settings.close(); await w(1500); }
      for (let i = 0; i < 20 && Shelf._qs().g !== 'Quarantine'; i++) await w(250); out.back = Shelf._qs().g; return out; });
    check('PC games (Windows): Details → Rename saves a game\'s own name (the shelf shows it), and Use the file\'s name puts it back',
      rn.button && /Rename/.test(rn.page) && rn.saved && rn.saved.title === 'Quarantine DOS' && rn.resetRow && rn.after === 'Quarantine DOS' && rn.back === 'Quarantine', JSON.stringify(rn).slice(0, 500));

    const bt = await page.evaluate(async () => { const w = ms => new Promise(r => setTimeout(r, ms)), out = {};
      const key = k => document.dispatchEvent(new KeyboardEvent('keydown', { key: k, bubbles: true }));
      for (let i = 0; i < 40 && Shelf.getMode() !== 'browse'; i++) await w(250);
      window.__pcCovers = {}; const missing = await window.blackstone.pcCoverMissing(); out.n = missing.length; out.titles = [];
      Shelf.pcCoverBatch();

      const last = sel => { const a = document.querySelectorAll(sel); return a[a.length - 1] || null; };
      for (let k = 0; k < out.n; k++) { let t = ''; for (let i = 0; i < 80; i++) { await w(250); const pk = last('.coverpick'), el = pk && pk.querySelector('.bp-title'); if (el && /of \d/.test(el.textContent) && !out.titles.includes(el.textContent) && pk.querySelector('.cp-tile.on')) { t = el.textContent; break; } }
        if (!t) out.seen = { mode: Shelf.getMode(), pickers: [...document.querySelectorAll('.coverpick')].map(p => p.className + ' · ' + ((p.querySelector('.bp-title') || {}).textContent || '') + ' · tiles ' + p.querySelectorAll('.cp-tile').length + ' · on ' + p.querySelectorAll('.cp-tile.on').length), note: ((last('.coverpick .cp-note') || {}).textContent || '').slice(0, 80) };
        out.titles.push(t); key('Enter'); await w(700); }
      for (let i = 0; i < 20 && Shelf.getMode() !== 'browse'; i++) await w(200);
      out.chosen = Object.keys(window.__pcCovers || {}).length; out.modeAfter = Shelf.getMode();
      window.__pcCovers = {}; const a = await Shelf.pcCoverAuto(); out.auto = a && a.n; out.undoN = Shelf.coverUndoCount(); out.afterAuto = Object.keys(window.__pcCovers).length;
      out.undone = await Shelf.pcCoverUndo(); out.afterUndo = Object.keys(window.__pcCovers).length; return out; });
    check('PC games (Windows): covers for every custom game: one by one ("1 of N", A uses the best match), or the best for each at once, with Undo',
      bt.n >= 1 && bt.titles.length === bt.n && /1 of \d/.test(bt.titles[0]) && bt.chosen === bt.n && bt.modeAfter === 'browse' && bt.auto === bt.n && bt.undoN === bt.n && bt.afterAuto === bt.n && bt.undone === bt.n && bt.afterUndo === 0, JSON.stringify(bt));

    const mv = await page.evaluate(async () => { const w = ms => new Promise(r => setTimeout(r, ms)), out = {};
      const key = k => document.dispatchEvent(new KeyboardEvent('keydown', { key: k, bubbles: true }));
      const cfg = async () => (await window.blackstone.getConfig()).config;
      const shelfOf = async () => (((await cfg()).pc.custom || []).find(c => c.id === 'mv1') || {}).shelf || '';
      for (let i = 0; i < 40 && Shelf.getMode() !== 'browse'; i++) await w(250);

      const n3 = JSON.stringify((await cfg()).systems.n3ds || null);
      { const c = await cfg(); c.pc.custom = (c.pc.custom || []).concat([{ id: 'mv1', title: 'Moon Kart', exe: 'C:\\Games\\Moon Kart\\kart.exe', args: '' }]); if (c.systems.n3ds) Object.assign(c.systems.n3ds, { romDirs: [], emulator: '' }); await window.blackstone.saveConfig(c); await Shelf.refresh(true); await w(800); }

      Setup.open({ page: 'custom' }); const row = n => [...document.querySelectorAll('#bss .bss-row')].find(r => ((r.querySelector('.nm') || {}).textContent || '') === n);
      for (let i = 0; i < 40 && !row('Shelf'); i++) await w(150); await w(500);
      const val = () => ((row('Shelf') || {}).textContent || '').replace(/\s+/g, ' ');
      out.row = !!row('Shelf'); out.v0 = val(); if (row('Shelf')) row('Shelf').click(); await w(300);
      key('ArrowRight'); await w(700); out.v1 = val(); out.s1 = await shelfOf();
      key('ArrowRight'); await w(700); out.v2 = val(); out.s2 = await shelfOf(); out.toast = ((document.getElementById('bssToast') || document.querySelector('#bss .bss-toast') || {}).textContent || '');
      key('ArrowLeft'); await w(300); key('ArrowLeft'); await w(700); out.s0 = await shelfOf();
      if (window.Settings && Settings.isOpen && Settings.isOpen()) { await Settings.close(); await w(1500); }
      for (let i = 0; i < 40 && Shelf.getMode() !== 'browse'; i++) await w(250);

      Shelf._find.go('custom-mv1'); await w(900); Shelf._tour.qmOpen(); await w(700);
      out.moveRow = [...document.querySelectorAll('.qm-row')].some(e => /Move to shelf/.test(e.textContent)); out.addBtn = !!document.querySelector('.qm-act[data-k="add"]'); Shelf._tour.qmClose(); await w(400);
      { const c = await cfg(); c.pc.custom = (c.pc.custom || []).filter(x => x.id !== 'mv1'); if (n3 !== 'null') c.systems.n3ds = JSON.parse(n3); await window.blackstone.saveConfig(c); await Shelf.refresh(true); await w(600); }
      return out; });
    check('Custom games (beta.14): Settings → the game → Shelf steps Custom → PC → a console, saved each time, and back to Custom',
      mv.row && /Custom/.test(mv.v0) && /PC/.test(mv.v1) && mv.s1 === 'pc' && !!mv.s2 && mv.s2 !== 'pc' && mv.s2 !== 'custom' && mv.s0 === '', JSON.stringify(mv).slice(0, 600));
    check('Custom games (beta.14): the quick menu has + Add to… for the game instead of the old Move to shelf… row',
      mv.moveRow === false && mv.addBtn === true, JSON.stringify({ moveRow: mv.moveRow, addBtn: mv.addBtn }));
    check('PC games pass (Windows page): no script errors', !errors.length, errors.slice(0, 3).join(' | '));
  } catch (e) { check('PC games pass (Windows page) ran to the end', false, e && e.stack ? e.stack.split('\n').slice(0, 2).join(' ') : e); }
  await ctx.close();

  const big = await newPage(browser, null);
  try {
    await big.page.goto(base + '?platform=windows&shelf=1&big=3000');
    await big.page.waitForFunction(() => window.Shelf && Shelf._qs && Shelf._qs().g && Shelf.getMode() === 'browse', null, { timeout: 120000, polling: 250 });
    const b = await big.page.evaluate(async () => { const w = ms => new Promise(r => setTimeout(r, ms));
      const key = k => document.dispatchEvent(new KeyboardEvent('keydown', { key: k, bubbles: true }));
      const total = Object.values(Shelf.gameCounts()).reduce((a, x) => a + x, 0); let most = 0;
      for (let i = 0; i < 40; i++) { key('ArrowRight'); await w(90); most = Math.max(most, document.querySelectorAll('#track > *').length); }
      for (let i = 0; i < 15; i++) { key('e'); await w(160); most = Math.max(most, document.querySelectorAll('#track > *').length); }
      key('ArrowDown'); await w(900); most = Math.max(most, document.querySelectorAll('#track > *').length);
      return { total, most, nodes: document.getElementsByTagName('*').length, game: Shelf._qs().g }; });
    check('Big library (21,000 games): the shelf keeps only the cases near the one in view (the page stays small while scrolling)',
      b.total >= 20000 && b.most > 0 && b.most <= 60 && b.nodes < 4000 && !!b.game, JSON.stringify(b));
    check('Big library pass: no script errors', !big.errors.length, big.errors.slice(0, 3).join(' | '));
  } catch (e) { check('Big library pass ran to the end', false, e && e.stack ? e.stack.split('\n').slice(0, 2).join(' ') : e); }
  await big.ctx.close();

  const cs = await newPage(browser);
  try {
    await cs.page.addInitScript(() => {
      const svg = (c, t) => 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="200" height="300"><rect width="200" height="300" fill="${c}"/><text x="10" y="150">${t}</text></svg>`);
      window.__libFns = []; let real;
      Object.defineProperty(window, 'blackstone', { configurable: true, get() { return real; }, set(v) { real = v;
        const scan = v.scan; v.scan = async (...a) => { const out = await scan(...a); const cu = out.find(s => s.id === 'custom');
          if (cu) { if (!cu.games.some(g => g.id === 'custom-moon')) cu.games.push({ kind: 'steam', source: 'custom', id: 'custom-moon', title: 'Moon Forge', art: {} });
            for (const g of cu.games) { if (g.id === 'quiver-quarantine') g.art.icon = svg('#808', 'ICON'); const k = (window.__pcCovers || {})[g.id]; if (k) g.art.front = svg('#0a0', 'CHOSEN-' + k); } }
          return out; };
        v.scanIfChanged = () => v.scan();
        const on = v.onLibraryChanged; v.onLibraryChanged = fn => { window.__libFns.push(fn); on && on(fn); };
        const use = v.pcCoverUse; v.pcCoverUse = async (id, key) => { const r = await use(id, key); setTimeout(() => window.__libFns.forEach(f => f({ pcCover: 1 })), 700); return r; };
      } });
    });
    await cs.page.goto(base + '?platform=windows&shelf=1&pcx=1');
    await cs.page.waitForFunction(() => window.Shelf && Shelf._qs && Shelf._qs().g, null, { timeout: 90000, polling: 250 });
    const st = await cs.page.evaluate(async () => {
      const w = ms => new Promise(r => setTimeout(r, ms)), key = k => document.dispatchEvent(new KeyboardEvent('keydown', { key: k, bubbles: true }));
      for (let i = 0; i < 40 && Shelf.getMode() !== 'browse'; i++) await w(250);
      const word = () => ((document.getElementById('sysWord') || {}).textContent || '').trim();
      for (let i = 0; i < 20 && !/^Custom/.test(word()); i++) { key('ArrowDown'); await w(500); } await w(1500);
      const shown = n => { const el = [...document.querySelectorAll('.slot')].find(s => ((s.querySelector('.spine-title') || {}).textContent || '') === n), im = el && el.querySelector('.f-front img');
        const m = im && /CHOSEN-\w+/.exec(decodeURIComponent(im.getAttribute('src') || '')); return m ? m[0] : 'other'; };
      const pick = async n => { key('i'); await w(900); const b = document.getElementById('dBoxArtPc'); if (b) b.click(); await w(900);
        for (let i = 0; i < n; i++) { key('ArrowRight'); await w(150); } key('Enter'); await w(4000); };
      const o = { shelf: word() };
      const go = async t => { for (let i = 0; i < 6 && Shelf._qs().g !== t; i++) { key(Shelf._qs().g === 'Quarantine' ? 'ArrowRight' : 'ArrowLeft'); await w(900); } };
      await go('Quarantine'); await pick(0); o.q1 = shown('Quarantine');
      await go('Moon Forge'); await pick(0); o.m1 = shown('Moon Forge');
      await pick(1); o.m2 = shown('Moon Forge');
      await go('Quarantine'); await pick(1); o.q2 = shown('Quarantine');
      return o; });
    check('Custom games (beta.12): a chosen cover shows on the case at once and again when another is chosen, for a Quiver game (with an icon) and one added by hand',
      st.q1 === 'CHOSEN-sg0' && st.m1 === 'CHOSEN-sg0' && st.m2 === 'CHOSEN-sg1' && st.q2 === 'CHOSEN-sg1', JSON.stringify(st));
    check('Custom cover pass: no script errors', !cs.errors.length, cs.errors.slice(0, 3).join(' | '));
  } catch (e) { check('Custom cover pass ran to the end', false, e && e.stack ? e.stack.split('\n').slice(0, 2).join(' ') : e); }
  await cs.ctx.close();
};
