const fs = require('fs');
const path = require('path');
const { CONSOLES, APPS } = require('./systems');

let FILE = null, log = () => {};
function init(userDataDir, logger) { FILE = path.join(userDataDir, 'config.json'); if (logger) log = logger; }

function defaults() {
  const systems = {};
  for (const s of CONSOLES) {
    systems[s.id] = {
      enabled: true,
      emulator: '',
      gameArgs: s.gameArgs,
      emulatorArgs: s.emulatorArgs,
      coverSeconds: s.coverSeconds,
      romDirs: [],
      artDir: '',
      bootOnLaunch: true,
      useIpl: false,
      iplCoverSeconds: 2.5,
      hideDolphinWarnings: false,
      insertAnim: true
    };
  }
  const apps = {};
  for (const a of APPS) apps[a.id] = { enabled: true, path: '' };
  return {
    setupDone: false,
    systems,
    steam: { enabled: true, path: '', hideTools: true },

    pc: { epic: true, quiver: true, quiverPath: '', custom: [], gog: true, ubisoft: true, ea: true, xbox: true },
    games: {},
    emuSeen: [],

    emuSetup: { auto: true, graphics: 'auto', resume: false, shape: 'auto', sharp: false, crt: false, pending: [] },
    apps,
    ra: { user: '', key: '', enabled: true },

    rocket: { exe: '', mode: 'off', frontend: '' },

    romm: { server: '', skipTls: false, cloud: true },
    keys: { fanart: '', steamgriddb: '', ssUser: '', ssPass: '', ssDevId: '', ssDevPass: '', rommToken: '', rommTokenServer: '', igdbId: '', igdbSecret: '' },

    art: { styles: {}, locks: {} },
    ui: { sound: true, startFullscreen: true, buttons: 'auto', performance: 'auto', quitCombo: true, quitComboKeys: 'l3+r3', soundTheme: 'aero', volume: .7, ambient: false, ambientLevel: .02, music: 'off', musicLevel: .4, rumble: true, soundRev: 4, autoCovers: false, autoManuals: false, artLibrary: '', attract: true, attractMinutes: 3, attractPace: 'normal', attractWander: true,shuffleAll: true, favorites: [], collections: [], background: 'blur', theme: 'spectrum', sort: 'az', filter: 'all', museumLight: 'gallery', homeMenu: true, homeLayout: 'side', hideTaskbar: true, seamless: true, screenMode: '', windowBounds: null, uiScale: 1, previews: 'off', previewSound: false, previewYoutube: true, previewClips: true, previewDirs: [], previewDelay: 5, previewDelay5: false, previewHint: false, clipHint: false, deckHint: false, leaveHint: false, lastSeenVersion: '',

      updateCheck: true,
      openInto: 'last', display: '', safeArea: 100, clock: 'full', clock24: false, reduceMotion: false, dimMinutes: 0, confirmButton: 'auto', scrollSpeed: 'normal', artRegion: 'auto', audioOut: '', hidden: [], museumStyle: { walkIn: true } }
  };
}

const isObj = v => !!v && typeof v === 'object' && !Array.isArray(v);

const GAME_STATUS = ['playing', 'finished', 'notstarted', 'abandoned'];
function merge(base, saved) {
  if (!isObj(saved)) return saved === undefined ? base : saved;
  const out = Array.isArray(base) ? [] : { ...base };
  for (const k of Object.keys(saved)) {
    const b = base ? base[k] : undefined;
    out[k] = isObj(b) ? (isObj(saved[k]) ? merge(b, saved[k]) : b) : Array.isArray(b) && !Array.isArray(saved[k]) ? b : saved[k];
  }
  return out;
}

const OLD_DEFAULTS = { gc: ['-b -e "{rom}"'], wii: ['-b -e "{rom}"'] };

function upgrade(cfg) {
  if (cfg.ui && cfg.ui.quitComboKeys === 'start+back' && !cfg.ui.quitComboChosen) cfg.ui.quitComboKeys = 'l3+r3';

  if (cfg.ui && (cfg.ui.soundRev || 1) < 2) { if (cfg.ui.ambientLevel == null || cfg.ui.ambientLevel >= .05) cfg.ui.ambientLevel = .02; cfg.ui.soundRev = 2; }

  if (cfg.ui && cfg.ui.soundRev < 3) { cfg.ui.ambient = false; cfg.ui.soundRev = 3; }

  if (cfg.ui && cfg.ui.soundRev < 4) { const on = cfg.ui.ambient === true, lv = +cfg.ui.ambientLevel; cfg.ui.music = on ? 'calm' : 'off'; cfg.ui.musicLevel = on && Number.isFinite(lv) && lv > 0 ? Math.min(1, Math.round(lv / .02 * .4 * 20) / 20) : .4; cfg.ui.soundRev = 4; }

  if (cfg.ui) {
    const TH = { sunset: 'spectrum', gallery: 'midnight', synthwave: 'arcade' }, SN = { glass: 'aero', wood: 'aero', pulse: 'musicbox', arcade: 'musicbox', xylo: 'melody', jazz: 'melody' };
    if (TH[cfg.ui.theme]) cfg.ui.theme = TH[cfg.ui.theme];
    if (SN[cfg.ui.soundTheme]) cfg.ui.soundTheme = SN[cfg.ui.soundTheme];

    if (cfg.ui.background === 'art') { cfg.ui.theme = 'artwork'; cfg.ui.background = 'blur'; }

    const okId = v => typeof v === 'string' && /^[a-z0-9][a-z0-9:_-]{0,63}$/i.test(v);
    if (!okId(cfg.ui.theme || 'spectrum')) cfg.ui.theme = 'spectrum';
    if (!okId(cfg.ui.soundTheme || 'aero')) cfg.ui.soundTheme = 'aero';

    const MU = { calm: 'drift', lounge: 'night', chime: 'glow' }; if (MU[cfg.ui.music]) cfg.ui.music = MU[cfg.ui.music];
    if (!okId(cfg.ui.music || 'drift')) cfg.ui.music = 'drift';
    if (!['chime', 'crystal', 'pulse', 'horizon', 'keys'].includes(cfg.ui.bootSound || 'chime')) cfg.ui.bootSound = 'chime';
  }
  for (const s of CONSOLES) {
    const c = cfg.systems[s.id];
    if (c && (OLD_DEFAULTS[s.id] || []).includes(c.gameArgs)) c.gameArgs = s.gameArgs;
  }
  return cfg;
}

function existingUser(cfg, saved) {
  const ui = saved && isObj(saved.ui) ? saved.ui : {};
  for (const k of ['autoCovers', 'autoManuals']) if (ui[k] === undefined) cfg.ui[k] = true;
  return cfg;
}

const sleepSync = ms => { try { Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, ms); } catch {} };
let readBlocked = false;
function load() {
  let text = null;
  for (let i = 0; ; i++) {
    try { text = fs.readFileSync(FILE, 'utf8'); readBlocked = false; break; } catch (e) {
      if (e.code === 'ENOENT') { readBlocked = false; return defaults(); }
      if (i < 5 && e.code !== 'EISDIR') { sleepSync(50); continue; }
      if (e.code !== 'EISDIR') { readBlocked = true; log('Settings file could not be read (' + (e.code || e.message) + '): running on defaults, and not saving over it');

        const c = existingUser(defaults(), null); c.setupDone = true; return c; }
      log('Settings file could not be read:', e.message); break;
    }
  }
  try {
    if (text == null) throw new Error('unreadable');
    const saved = JSON.parse(text); if (!isObj(saved)) throw new Error('not a settings object');
    const cfg = existingUser(merge(defaults(), saved), saved);

    if (!isObj(saved.ui) || saved.ui.soundRev == null) cfg.ui.soundRev = 1;
    return sanitize(upgrade(cfg));
  } catch (e) {

    const keep = `${FILE}.corrupt-${new Date().toISOString().replace(/[:.]/g, '-')}`;
    try { fs.copyFileSync(FILE, keep); log('Settings file is damaged (' + e.message + '), copied to', keep, '- starting from defaults'); } catch (e2) { log('Settings file is damaged and could not be copied aside:', e2.message); }
    return existingUser(defaults(), null);
  }
}

function writeNow(json, tmpName) {
  fs.mkdirSync(path.dirname(FILE), { recursive: true });
  const tmp = FILE + (tmpName || '.tmp'); let fd = null;
  try {
    fd = fs.openSync(tmp, 'w', 0o600); fs.writeSync(fd, json); fs.fsyncSync(fd); fs.closeSync(fd); fd = null;

    for (let i = 0; ; i++) { try { fs.renameSync(tmp, FILE); break; } catch (e) { if (i >= 20 || !['EPERM', 'EACCES', 'EBUSY'].includes(e.code)) throw e; sleepSync(50); } }
  } catch (e) { if (fd != null) { try { fs.closeSync(fd); } catch {} } try { fs.unlinkSync(tmp); } catch {} throw e; }
}

let flushGen = 0;
async function writeLater(json) {
  const g = flushGen;
  await fs.promises.mkdir(path.dirname(FILE), { recursive: true });
  const tmp = FILE + '.tmp'; let fh = null;
  try {
    fh = await fs.promises.open(tmp, 'w', 0o600); await fh.writeFile(json); await fh.sync(); await fh.close(); fh = null;
    if (g !== flushGen) { await fs.promises.unlink(tmp).catch(() => {}); return; }
    for (let i = 0; ; i++) { if (g !== flushGen) { await fs.promises.unlink(tmp).catch(() => {}); return; } try { await fs.promises.rename(tmp, FILE); break; } catch (e) { if (i >= 20 || !['EPERM', 'EACCES', 'EBUSY'].includes(e.code)) throw e; await new Promise(r => setTimeout(r, 50)); } }
  } catch (e) { if (fh) { try { await fh.close(); } catch {} } try { await fs.promises.unlink(tmp); } catch {} throw e; }
}

let waiting = null, writing = false, lastJson = null;
async function pump() {
  if (writing) return; writing = true;
  try { while (waiting != null) { const json = waiting; waiting = null; try { await writeLater(json); } catch (e) { log('Settings: saving failed (' + (e.code || e.message) + '), trying again with the next change'); if (waiting == null) waiting = json; break; } } }
  finally { writing = false; }
}
function save(cfg) {
  if (!isObj(cfg)) throw new Error('Not a settings object.');
  if (readBlocked) throw new Error('Your settings file couldn\'t be read when Blackstone started (another program had it locked), so it won\'t be overwritten. Restart Blackstone to load it.');
  lastJson = waiting = JSON.stringify(cfg, null, 2);
  pump();
  return cfg;
}
function flush() {
  if (waiting == null && !writing) return;
  const json = lastJson; waiting = null; flushGen++;
  try { writeNow(json, '.tmp-quit'); } catch (e) { log('Settings: last save at quit failed:', e.message); }
}

const ONE_OF = { openInto: ['last', 'home', 'museum'], clock: ['full', 'time', 'off'], confirmButton: ['auto', 'a', 'b'], scrollSpeed: ['relaxed', 'normal', 'fast'], artRegion: ['auto', 'usa', 'eur', 'jpn'],

  buttons: ['auto', 'xbox', 'ps', 'nintendo'], quitComboKeys: ['l3+r3', 'lb+rb+start', 'back+b', 'start+back'], performance: ['auto', 'high', 'balanced', 'low'], background: ['blur', 'art'], homeLayout: ['side', 'center'] };
function sanitize(cfg) {
  if (!isObj(cfg) || !isObj(cfg.ui)) return cfg;
  const ui = cfg.ui, d = defaults().ui;

  const games = {}; if (isObj(cfg.games)) for (const [id, v] of Object.entries(cfg.games).slice(0, 5000)) { if (typeof id !== 'string' || id.length > 2048 || !isObj(v)) continue; const e = typeof v.emulator === 'string' ? v.emulator.trim().slice(0, 1024) : '', t = typeof v.title === 'string' ? v.title.replace(/\s+/g, ' ').trim().slice(0, 120) : '', st = GAME_STATUS.includes(v.status) ? v.status : '', tr = typeof v.trailer === 'string' && /^(ss|none|yt:[\w-]{6,20})$/.test(v.trailer) ? v.trailer : '', po = v.port === true, trn = typeof v.trainer === 'string' ? v.trainer.trim().slice(0, 1024) : ''; if (e || t || st || tr || po || trn) games[id] = { ...(e ? { emulator: e } : {}), ...(t ? { title: t } : {}), ...(st ? { status: st } : {}), ...(tr ? { trailer: tr } : {}), ...(po ? { port: true } : {}), ...(trn ? { trainer: trn } : {}) }; }
  cfg.games = games;

  ui.lastSeenVersion = typeof ui.lastSeenVersion === 'string' ? ui.lastSeenVersion.slice(0, 40) : '';
  if (!['off', 'details', 'shelf'].includes(ui.previews)) ui.previews = 'off'; for (const k of ['previewSound', 'previewYoutube', 'previewClips']) if (typeof ui[k] !== 'boolean') ui[k] = d[k];
  { const n = +ui.previewDelay; ui.previewDelay = [0.5, 1, 1.5, 2, 3, 5, 8, 10, 15].includes(n) ? n : 5; }

  if (ui.previewDelay5 !== true) { if (ui.previewDelay === 1.5) ui.previewDelay = 5; ui.previewDelay5 = true; }
  { if (typeof ui.clipHint !== 'boolean') ui.clipHint = false; if (typeof ui.deckHint !== 'boolean') ui.deckHint = false; if (typeof ui.leaveHint !== 'boolean') ui.leaveHint = false; if (typeof ui.deckScaled !== 'boolean') ui.deckScaled = false; }
  ui.previewDirs = [...new Set((Array.isArray(ui.previewDirs) ? ui.previewDirs : []).filter(x => typeof x === 'string' && x && x.length <= 1024))].slice(0, 20);
  ui.collections = (Array.isArray(ui.collections) ? ui.collections : []).filter(c => isObj(c) && typeof c.id === 'string' && c.id && typeof c.name === 'string').slice(0, 50)
    .map(c => ({ id: c.id.slice(0, 40), name: c.name.replace(/\s+/g, ' ').trim().slice(0, 40) || 'Collection', ids: [...new Set((Array.isArray(c.ids) ? c.ids : []).filter(x => typeof x === 'string' && x && x.length <= 1024))].slice(0, 5000),

      ...(isObj(c.rule) && ['genre', 'status', 'never', 'console'].includes(c.rule.kind) ? { rule: { kind: c.rule.kind, value: c.rule.kind === 'never' ? '' : String(typeof c.rule.value === 'string' || typeof c.rule.value === 'number' ? c.rule.value : '').slice(0, 80) } } : {}) }));

  { const a = isObj(ui.shelfAdds) ? ui.shelfAdds : {}, out = {};
    for (const [k, v] of Object.entries(a).slice(0, 100)) { if (!/^[a-z0-9_-]{1,24}$/.test(k) || !Array.isArray(v)) continue; const ids = [...new Set(v.filter(x => typeof x === 'string' && x && x.length <= 1024))].slice(0, 2000); if (ids.length) out[k] = ids; }
    ui.shelfAdds = out; }

  if (isObj(cfg.pc)) { const s = (v, n) => typeof v === 'string' ? v.trim().slice(0, n) : '';
    cfg.pc.custom = (Array.isArray(cfg.pc.custom) ? cfg.pc.custom : []).filter(c => isObj(c) && s(c.exe, 1024)).slice(0, 2000).map(c => ({ id: s(c.id, 80) || s(c.title, 80) || s(c.exe, 80), title: s(c.title, 120), exe: s(c.exe, 1024), args: s(c.args, 1000), ...(s(c.src, 20) ? { src: s(c.src, 20) } : {}), ...(typeof c.shelf === 'string' && /^[a-z0-9_-]{1,24}$/.test(c.shelf) && c.shelf !== 'custom' ? { shelf: c.shelf } : {}) }));
    cfg.pc.pnDirs = isObj(cfg.pc.pnDirs) ? Object.fromEntries(Object.entries(cfg.pc.pnDirs).slice(0, 60).map(([k, v]) => [String(k).slice(0, 20), (Array.isArray(v) ? v : []).filter(x => typeof x === 'string' && x.length <= 1024).slice(0, 50)])) : {};
    cfg.pc.quiverPath = s(cfg.pc.quiverPath, 1024); for (const k of ['epic', 'quiver', 'gog', 'ubisoft', 'ea', 'xbox']) if (typeof cfg.pc[k] !== 'boolean') cfg.pc[k] = true; }
  { const e = isObj(cfg.emuSetup) ? cfg.emuSetup : {}; cfg.emuSetup = { auto: e.auto !== false, graphics: ['auto', 'fast', 'balanced', 'pretty'].includes(e.graphics) ? e.graphics : 'auto', resume: e.resume === true,
    shape: ['auto', 'original', 'wide'].includes(e.shape) ? e.shape : 'auto', sharp: e.sharp === true, crt: e.crt === true,
    pending: [...new Set((Array.isArray(e.pending) ? e.pending : []).filter(x => typeof x === 'string' && x && x.length <= 1024))].slice(0, 40) }; }
  cfg.emuSeen = Array.isArray(cfg.emuSeen) ? [...new Set(cfg.emuSeen.filter(x => typeof x === 'string' && x && x.length <= 1024))].slice(0, 20) : [];
  for (const [k, list] of Object.entries(ONE_OF)) if (!list.includes(ui[k])) ui[k] = d[k];
  if (typeof ui.clock24 !== 'boolean') ui.clock24 = d.clock24;

  if (typeof ui.reduceMotion !== 'boolean' && ui.reduceMotion !== 'system') ui.reduceMotion = d.reduceMotion;

  if (typeof ui.seamless !== 'boolean') ui.seamless = true;
  if (!['', 'full', 'window'].includes(ui.screenMode)) ui.screenMode = '';
  { const b = ui.windowBounds; ui.windowBounds = isObj(b) && ['x', 'y', 'width', 'height'].every(k => Number.isFinite(b[k]) && Math.abs(b[k]) < 100000) && b.width >= 200 && b.height >= 150 ? { x: Math.round(b.x), y: Math.round(b.y), width: Math.round(b.width), height: Math.round(b.height) } : null; }
  ui.display =typeof ui.display === 'string' || typeof ui.display === 'number' ? String(ui.display).slice(0, 64) : '';
  ui.audioOut = typeof ui.audioOut === 'string' ? ui.audioOut.slice(0, 512) : '';
  { const n = +ui.safeArea; ui.safeArea = Number.isFinite(n) && ui.safeArea !== null && ui.safeArea !== '' ? Math.min(100, Math.max(90, Math.round(n))) : 100; }
  { const n = +ui.attractMinutes; ui.attractMinutes = Number.isFinite(n) && n >= 1 && n <= 60 ? n : d.attractMinutes; }

  if (!['slow', 'normal', 'fast'].includes(ui.attractPace)) ui.attractPace = 'normal';

  { const n = +ui.trailerVol; ui.trailerVol = Number.isFinite(n) && n >= 0 && n <= 1 && ui.trailerVol !== null && ui.trailerVol !== '' ? n : .7; }
  if (typeof ui.attractWander !== 'boolean') ui.attractWander = true;
  { const n = +ui.dimMinutes; ui.dimMinutes = [0, 10, 20, 30].includes(n) && ui.dimMinutes !== null && ui.dimMinutes !== '' ? n : 0; }

  { const n = +ui.uiScale; ui.uiScale = [1, 1.15, 1.3].includes(n) ? n : 1; }

  if ('wiimote' in ui && typeof ui.wiimote !== 'boolean') delete ui.wiimote;
  if ('makeBacks' in ui && typeof ui.makeBacks !== 'boolean') delete ui.makeBacks;
  if ('wmHold' in ui && !['upright', 'sideways'].includes(ui.wmHold)) delete ui.wmHold;
  if ('wmSpeed' in ui) { const n = +ui.wmSpeed; if (Number.isFinite(n) && n >= .8 && n <= 3) ui.wmSpeed = Math.round(n * 10) / 10; else delete ui.wmSpeed; }
  if ('sw2Last' in ui) { const o = {}; if (isObj(ui.sw2Last)) for (const [k, v] of Object.entries(ui.sw2Last).slice(-300)) if (typeof v === 'string' && v.length <= 600 && k.length <= 900) o[k] = v; ui.sw2Last = o; }
  for (const [k, lo, hi] of [['volume', 0, 1], ['ambientLevel', 0, .06], ['musicLevel', 0, 1]]) { const n = +ui[k]; ui[k] = typeof ui[k] === 'number' || (typeof ui[k] === 'string' && ui[k].trim() !== '') ? (Number.isFinite(n) ? Math.min(hi, Math.max(lo, n)) : d[k]) : d[k]; }
  ui.museumStyle = isObj(ui.museumStyle) ? ui.museumStyle : {};
  if (typeof ui.museumStyle.walkIn !== 'boolean') ui.museumStyle.walkIn = true;

  if (ui.museumLight !== undefined && !['gallery', 'daylight', 'night', 'neon', 'spotlit', 'lightsout'].includes(ui.museumLight)) ui.museumLight = 'gallery';
  { const ms = ui.museumStyle, one = { tvStand: ['cart', 'cabinet', 'floor', 'wall'], tvSize: ['s', 'm', 'l'], tvPos: ['left', 'centre', 'right'], tvCh: ['ads', 'trailers', 'recent', 'mix'] };
    for (const [k, list] of Object.entries(one)) if (k in ms && !list.includes(ms[k])) delete ms[k];
    for (const k of ['tv', 'tvMute', 'tvNear', 'tvAnim']) if (k in ms && typeof ms[k] !== 'boolean') delete ms[k];
    for (const k of ['tvVol', 'tvCrt']) if (k in ms) { const n = +ms[k]; if (typeof ms[k] !== 'number' || !Number.isFinite(n)) delete ms[k]; else ms[k] = Math.min(1, Math.max(0, n)); } }

  if ('tvFavs' in ui) { const seen = new Set(); ui.tvFavs = (Array.isArray(ui.tvFavs) ? ui.tvFavs : []).filter(v => typeof v === 'string' && v && v.length <= 600 && !seen.has(v) && seen.add(v)).slice(0, 500); }
  if ('tvLast' in ui) { const t = isObj(ui.tvLast) ? ui.tvLast : {}, o = {}; for (const k of ['ads', 'trailers', 'recent', 'mix']) if (typeof t[k] === 'string' && t[k] && t[k].length <= 600) o[k] = t[k]; ui.tvLast = o; }
  { const seen = new Set(), out = []; for (const v of Array.isArray(ui.hidden) ? ui.hidden : []) { if (typeof v !== 'string' && typeof v !== 'number') continue; const s = String(v).slice(0, 2048); if (!s || seen.has(s)) continue; seen.add(s); out.push(s); if (out.length >= 5000) break; } ui.hidden = out; }
  if (isObj(cfg.steam) && typeof cfg.steam.hideTools !== 'boolean') cfg.steam.hideTools = true;
  cfg.art = sanitizeArt(cfg.art, ui);
  return cfg;
}

const ART = { PARTS: ['front', 'back', 'spine', 'disc'], LOOKS: ['authentic', 'hd', 'region:usa', 'region:eur', 'region:jpn', 'special'], PRESETS: ['authentic', 'hd', 'region', 'special', 'sets', 'mix'], REGIONS: ['usa', 'eur', 'jpn'] };

function defaultArtStyle(ui) {
  ui = isObj(ui) ? ui : {}; const r = ART.REGIONS.includes(ui.artRegion) ? ui.artRegion : '';
  const s = { preset: 'authentic', region: r || 'usa', parts: {}, sharper: ui.artHD !== false }; if (r) s.regionFirst = true; return s;
}

const partLook = v => ART.LOOKS.includes(v) || v === 'region' ? v : null;
function cleanArtStyle(s, base) {
  base = base || defaultArtStyle({}); if (!isObj(s)) return { ...base, parts: { ...base.parts } };
  const out = { preset: ART.PRESETS.includes(s.preset) ? s.preset : base.preset, region: ART.REGIONS.includes(s.region) ? s.region : base.region, parts: {} };
  if (isObj(s.parts)) for (const p of ART.PARTS) { const l = partLook(s.parts[p]); if (l) out.parts[p] = l; }
  const sh = typeof s.sharper === 'boolean' ? s.sharper : base.sharper; if (typeof sh === 'boolean') out.sharper = sh;
  if (typeof s.regionFirst === 'boolean' ? s.regionFirst : (base.regionFirst && out.region === base.region)) out.regionFirst = true;
  if (out.preset === 'sets' && s.setsHd === true) out.setsHd = true;
  return out;
}
const LOCK_LOOKS = new Set([...ART.LOOKS, 'exact']);
function sanitizeArt(a, ui) {
  a = isObj(a) ? a : {}; const styles = {}, locks = {}, ids = new Set(CONSOLES.map(c => c.id));
  if (isObj(a.styles)) for (const [id, s] of Object.entries(a.styles)) if (ids.has(id) && isObj(s)) styles[id] = cleanArtStyle(s, defaultArtStyle(ui));
  let n = 0;
  if (isObj(a.locks)) for (const [k, v] of Object.entries(a.locks)) {
    if (n >= 20000) break; if (typeof k !== 'string' || k.length > 4200 || !/^[a-z0-9]+\|./.test(k) || !isObj(v)) continue;
    const e = {}; for (const p of ART.PARTS) { const l = v[p]; if (!isObj(l) || !LOCK_LOOKS.has(l.look)) continue; e[p] = { look: l.look }; if (typeof l.key === 'string' && l.key && l.key.length <= 64) e[p].key = l.key; if (Number.isFinite(+l.at) && +l.at > 0) e[p].at = +l.at; }

    if (isObj(v.all)) { const sig = {}; if (isObj(v.all.sig)) for (const p of ART.PARTS) if (typeof v.all.sig[p] === 'string' && v.all.sig[p].length <= 120) sig[p] = v.all.sig[p]; e.all = { at: Number.isFinite(+v.all.at) ? +v.all.at : 0, sig }; }
    if (Object.keys(e).length) { locks[k] = e; n++; }
  }
  return { styles, locks };
}

function normalize(c) { if (!isObj(c)) throw new Error('Not a settings object.'); return sanitize(merge(defaults(), c)); }

module.exports = { init, load, save, flush, defaults, normalize, sanitize, GAME_STATUS, file: () => FILE, blocked: () => readBlocked, ART, defaultArtStyle, cleanArtStyle, sanitizeArt };
