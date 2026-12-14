(function () {
  'use strict';
  const C = window.BS_ANDROID_CTX, api = window.blackstone;
  if (!C || !api || !C.N) return;
  const { N, st, ready, load, store, log, isNative } = C;
  const API = 'https://retroachievements.org/API/', MEDIA = 'https://media.retroachievements.org', SITE = 'https://retroachievements.org';

  const CONSOLE_ID = { megadrive: 1, n64: 2, snes: 3, gb: 4, gba: 5, gbc: 6, nes: 7, pcengine: 8, mastersystem: 11, psx: 12, gamegear: 15, gc: 16, nds: 18,
    wii: 19, ps2: 21, arcade: 27, neogeo: 27, saturn: 39, dreamcast: 40, psp: 41, segacd: 9, sega32x: 10, atari2600: 25, atarilynx: 13, wonderswan: 53 };

  const HASH = { nes: 'nes', snes: 'snes', pcengine: 'pce', n64: 'n64', nds: 'nds', gb: 'plain', gbc: 'plain', gba: 'plain', mastersystem: 'plain', gamegear: 'plain',
    megadrive: 'plain', arcade: 'name', neogeo: 'name', sega32x: 'plain', atari2600: 'plain', wonderswan: 'plain' };
  const MIN = 60e3, HOUR = 60 * MIN, DAY = 24 * HOUR;
  const LIST_MS = 7 * DAY, DONE_MS = 6 * HOUR, PROFILE_MS = 30 * MIN, GAME_MS = DAY, FORCE_MS = 2 * MIN, RETRY_MS = MIN;
  const sleep = ms => new Promise(r => setTimeout(r, ms));
  const sysExts = Object.fromEntries(((window.BS_ANDROID && BS_ANDROID.SYSTEMS) || []).map(s => [s.id, (s.extensions || []).filter(e => e !== 'zip' && e !== '7z')]));

  const acc = () => (st.config && st.config.ra) || {};
  const user = () => String(acc().user || '').trim();
  const hasKey = () => !!String(acc().key || '').trim();
  const enabled = () => !!(user() && hasKey() && acc().enabled !== false);

  async function calm(bg) { while ((window.BS_BUSY && window.BS_BUSY()) || (bg && document.hidden)) await sleep(150); }
  let lastYield = 0;
  async function tick() { const t = performance.now(); if (t - lastYield > 8) { await sleep(0); await calm(); lastYield = performance.now(); } }

  const err = (msg, code) => Object.assign(new Error(msg), { code });
  let chain = Promise.resolve();
  function raGet(endpoint, params) {
    const run = async () => {
      const q = new URLSearchParams(params || {}).toString();
      let r;
      try { r = await N.httpText({ url: `${API}${endpoint}.php${q ? '?' + q : ''}`, ra: true, headers: { Accept: 'application/json' } }); }
      catch { throw err("Couldn't reach RetroAchievements. Check the connection and try again.", 'net'); }
      const s = r && r.status;
      if (s === 429) throw err('RetroAchievements is busy (too many requests). Try again in a minute.', 'busy');
      if (s === 401 || s === 403) throw err("RetroAchievements didn't accept your username or web API key. Check them in Settings → Accounts.", 'auth');
      if (s !== 200) throw err(`RetroAchievements didn't answer (HTTP ${s}). Try again in a moment.`, 'http');
      await calm();
      try { return JSON.parse(r.text); } catch { throw err("RetroAchievements sent an answer Blackstone couldn't read. Try again in a moment.", 'bad'); }
    };
    const p = chain.then(run, run); chain = p.catch(() => {}); return p;
  }

  const need = v => { if (Array.isArray(v)) return v; throw err(v && typeof v === 'object' && typeof v.message === 'string' && v.message ? 'RetroAchievements: ' + v.message.slice(0, 200) : 'RetroAchievements sent an unexpected answer. Try again in a moment.', 'bad'); };

  const mem = new Map(), inflight = new Map(), failed = new Map(), expired = new Set();
  function keep(name, j) { mem.set(name, j); if (mem.size > 90) for (const k of mem.keys()) if (/^ra-game-/.test(k) && k !== name) { mem.delete(k); break; } }
  function saveSoon(name, j) { calm().then(() => store(name, j)); }
  async function cached(name, maxAge, fetch, o) {
    o = o || {};
    let j = mem.get(name);
    if (j === undefined) { await calm(); j = mem.get(name);
      if (j === undefined) { j = await load(name, null); if (!j || typeof j !== 'object' || !('data' in j)) j = null; if (!mem.has(name)) keep(name, j); else j = mem.get(name); } }
    if (j && expired.has(name)) { j.at = 0; } expired.delete(name);
    if (j && o.perUser && j.u !== user()) j = null;
    if (j && o.valid && !o.valid(j.data)) j = null;
    if (j && Date.now() - j.at < maxAge) return j.data;
    if (inflight.has(name)) return inflight.get(name);
    const nope = failed.get(name);
    if (!o.force && nope && Date.now() - nope.at < RETRY_MS) { if (j) return j.data; throw nope.err; }
    const old = j, p = (async () => {
      try { const data = await fetch(); const k = { v: 1, u: user(), at: Date.now(), data }; keep(name, k); failed.delete(name); saveSoon(name, k); return data; }
      catch (e) { failed.set(name, { at: Date.now(), err: e }); if (failed.size > 200) failed.delete(failed.keys().next().value);
        if (old) { log('RetroAchievements: using the saved copy of', name, '(' + e.message + ')'); return old.data; } throw e; }
      finally { inflight.delete(name); }
    })();
    inflight.set(name, p); return p;
  }
  function expire(name) { const j = mem.get(name); if (j) j.at = 0; else expired.add(name); failed.delete(name); }

  const norm = s => String(s || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/&/g, ' and ').replace(/['\u2019]/g, '')
    .replace(/\s*\|.*$/, '').replace(/\s*~.*?~\s*/g, ' ').replace(/[^a-z0-9]+/g, ' ').replace(/\b(the|a|an)\b/g, ' ').replace(/\s+/g, ' ').trim();
  const prepped = new WeakMap();

  function prep(data) {
    let L = prepped.get(data); if (L) return L;
    const games = (data.games || []).map(x => ({ id: x[0], title: String(x[1] || ''), count: +x[2] || 0, points: +x[3] || 0, icon: x[4] || '', n: norm(x[1]), w: null,
      hack: /~\s*hack\s*~|\[subset/i.test(String(x[1] || '')), odd: /~/.test(String(x[1] || '')) }));
    const byN = new Map(), byHash = new Map();
    games.forEach((g, i) => { const o = byN.get(g.n); if (g.n && (!o || (o.odd && !g.odd))) byN.set(g.n, g); for (const h of (data.games[i][5] || [])) byHash.set(String(h).toLowerCase(), g); });
    L = { games, byN, byHash, fz: new Map() }; prepped.set(data, L); return L;
  }

  function byTitle(L, title) {
    const want = norm(title); if (!want) return null;
    const hit = L.byN.get(want); if (hit) return hit;
    if (L.fz.has(want)) return L.fz.get(want);
    const W = new Set(want.split(' ')); let best = null, bs = 0;
    for (const x of L.games) {
      if (x.hack || !x.n) continue;
      let s = 0;
      if (x.n.startsWith(want + ' ') || want.startsWith(x.n + ' ')) { const extra = x.n.length > want.length ? x.n.slice(want.length) : want.slice(x.n.length); if (!/\b(\d+|[ivx]+)\b/.test(extra)) s = .9 - Math.abs(x.n.length - want.length) / 200; }
      else { const G = x.w || (x.w = [...new Set(x.n.split(' '))]); let n = 0; for (const w of G) if (W.has(w)) n++; const j = n / (W.size + G.length - n); if (j >= .75) s = j; }
      if (x.odd) s -= .05;
      if (s > bs) { bs = s; best = x; }
    }
    L.fz.set(want, best); return best;
  }

  async function gameList(sys) {
    const cid = CONSOLE_ID[sys], h = HASH[sys] ? 1 : 0;
    const data = await cached(`ra-list-${cid}.json`, LIST_MS, async () => {
      const list = need(await raGet('API_GetGameList', { i: cid, f: 1, h }));
      return { h, games: list.map(g => [g.ID, g.Title, g.NumAchievements, g.Points, g.ImageIcon || '', h && Array.isArray(g.Hashes) ? g.Hashes.map(x => String(x).toLowerCase()) : []]) };
    }, { valid: d => d && Array.isArray(d.games) && (d.h || 0) >= h });
    if (!prepped.has(data)) await calm();
    return prep(data);
  }

  const shelfGames = sys => { const sh = (st.library || []).find(s => s && s.id === sys); return sh ? (sh.games || []).filter(g => g && g.kind === 'rom') : []; };
  const gameByTitle = (sys, title) => shelfGames(sys).find(g => g.title === title) || null;
  const baseName = f => String(f || '').split('/').pop();
  const hkey = g => `${g.id}|${g.sizeBytes || 0}|${g.added || 0}`;
  function kindFor(sys, g) {
    const k = HASH[sys], e = String(g.ext || '').toLowerCase(); if (!k) return '';
    if (k === 'name') return 'name';
    if (!g.uri || e === '7z') return '';
    if (sys === 'pcengine' && !/^(pce|sgx|zip)$/.test(e)) return '';
    if (sys === 'megadrive' && e === '32x') return '';
    return k;
  }

  const hz = { db: null, q: [], queued: new Set(), running: false, off: false, found: false, miss: new Set() };
  async function hashDb() { if (!hz.db) { const d = await load('ra-hash.json', null); hz.db = d && typeof d === 'object' && d.v === 1 && d.h ? d.h : {};
    for (const k of Object.keys(hz.db)) if (!hz.db[k]) delete hz.db[k]; } return hz.db; }
  const hashKnown = g => { const k = hkey(g); return (k in hz.db) || hz.miss.has(k); };

  function matchGame(sys, L, g, title) {
    if (g && hz.db) { const h = hz.db[hkey(g)]; if (h && L.byHash.has(h)) return L.byHash.get(h); }
    return byTitle(L, g ? g.title : title);
  }

  const wantsHash = (sys, L, g) => { const k = kindFor(sys, g); return !!k && !hz.off && !hashKnown(g) && (k === 'name' || !L.byN.has(norm(g.title))); };
  async function hashNow(sys, games) {
    if (hz.off || !games.length || typeof N.raHash !== 'function') return 0;
    let r; try { r = await N.raHash({ items: games.map(g => ({ uri: g.uri || '', kind: kindFor(sys, g), name: baseName(g.file), exts: sysExts[sys] || [] })) }); }
    catch (e) { hz.off = true; log('RetroAchievements: hashing not available here', e && e.message); return 0; }
    const list = (r && Array.isArray(r.hashes)) ? r.hashes : [];
    games.forEach((g, i) => { const h = String(list[i] || '').toLowerCase(); if (h) hz.db[hkey(g)] = h; else hz.miss.add(hkey(g)); });
    await calm(); store('ra-hash.json', { v: 1, h: hz.db });
    let L = null; try { L = await gameList(sys); } catch { return 0; }
    return games.filter((g, i) => list[i] && L.byHash.has(String(list[i]).toLowerCase())).length;
  }

  function hashShelf(sys, L) {
    for (const g of shelfGames(sys)) if (!hz.queued.has(g.id) && wantsHash(sys, L, g)) { hz.queued.add(g.id); hz.q.push({ sys, g }); }
    if (!hz.running && hz.q.length) runHashes();
  }
  async function runHashes() {
    hz.running = true;
    try {
      while (hz.q.length && !hz.off) {
        await calm(true);
        const sys = hz.q[0].sys, batch = [];
        while (batch.length < 6 && hz.q.length && hz.q[0].sys === sys) batch.push(hz.q.shift());
        const games = batch.map(x => x.g).filter(g => !hashKnown(g));
        if (await hashNow(sys, games)) hz.found = true;
        batch.forEach(x => hz.queued.delete(x.g.id));
      }
    } catch (e) { log('RetroAchievements: hashing stopped', e && e.message); }
    finally { hz.running = false; }
    if (hz.found) { hz.found = false; reloadShelf(); }
  }

  async function reloadShelf() { await calm(); try { if (window.Shelf && Shelf.raReload) Shelf.raReload(); } catch (e) { log('RetroAchievements: reload', e && e.message); } }

  async function completion() {
    const rows = await cached('ra-done.json', DONE_MS, async () => {
      const out = []; let total = Infinity;
      for (let o = 0; o < total && o < 2000; o += 500) {
        const r = await raGet('API_GetUserCompletionProgress', { u: user(), c: 500, o });
        const res = need(r && r.Results); total = +(r && r.Total) || 0;
        for (const x of res) out.push([x.GameID, Math.max(+x.NumAwarded || 0, +x.NumAwardedHardcore || 0), x.HighestAwardKind || null]);
        if (res.length < 500) break;
      }
      return out;
    }, { perUser: true });
    return new Map(rows.map(x => [x[0], { earned: x[1], mastered: x[2] }]));
  }
  const shapeProfile = p => ({ user: p.User, points: +p.TotalPoints || 0, softcore: +p.TotalSoftcorePoints || 0, pic: p.UserPic ? MEDIA + p.UserPic : null, rich: p.RichPresenceMsg || '' });
  let raSt = null;
  const okSt = p => (raSt = { state: 'ok', at: Date.now(), msg: 'Connected', user: String(p.user || user()), points: +p.points || 0 });
  const failSt = e => (raSt = { state: 'fail', at: Date.now(), msg: e && e.code === 'auth' ? 'Username or key not accepted' : String((e && e.message) || "Didn't work").slice(0, 80) });
  async function profile() {
    try { const p = await cached('ra-profile.json', PROFILE_MS, async () => { const p = await raGet('API_GetUserProfile', { u: user() }); if (!p || !p.User) throw err('No profile came back. Check the username and web API key.', 'auth'); return shapeProfile(p); }, { perUser: true });
      if (!raSt || raSt.state !== 'ok') okSt(p); return p; }
    catch (e) { if (e.code === 'auth') failSt(e); throw e; }
  }

  function gameProgress(id, force) {
    return cached(`ra-game-${id}.json`, force ? FORCE_MS : GAME_MS, async () => {
      const d = await raGet('API_GetGameInfoAndUserProgress', { g: id, u: user(), a: 1 });
      if (!d || typeof d !== 'object' || !d.Achievements) throw err('RetroAchievements sent no achievement list for this game. Try again in a moment.', 'bad');
      const ach = Object.values(d.Achievements || {}).sort((a, b) => (a.DisplayOrder || 0) - (b.DisplayOrder || 0)).map(a => ({
        id: a.ID, title: a.Title, desc: a.Description, points: +a.Points || 0, type: a.Type || a.type || '', badge: `${MEDIA}/Badge/${a.BadgeName}${a.DateEarnedHardcore || a.DateEarned ? '' : '_lock'}.png`,
        earned: !!(a.DateEarned || a.DateEarnedHardcore), hardcore: !!a.DateEarnedHardcore, date: a.DateEarnedHardcore || a.DateEarned || null,
        rarity: a.NumAwarded && d.NumDistinctPlayers ? Math.round(100 * a.NumAwarded / d.NumDistinctPlayers) : null }));
      return { id, title: d.Title || '', console: d.ConsoleName, icon: d.ImageIcon ? MEDIA + d.ImageIcon : null, box: d.ImageBoxArt ? MEDIA + d.ImageBoxArt : null,
        total: ach.length, earned: ach.filter(a => a.earned).length, points: ach.reduce((s, a) => s + a.points, 0), pointsEarned: ach.filter(a => a.earned).reduce((s, a) => s + a.points, 0),
        completion: d.UserCompletion || null, completionHardcore: d.UserCompletionHardcore || null, mastered: d.HighestAwardKind || null, achievements: ach, url: `${SITE}/game/${id}` };
    }, { perUser: true, force: !!force });
  }

  const unlockFns = [];
  const ra = {
    raEnabled: async () => { await ready; return { enabled: enabled(), systems: Object.keys(CONSOLE_ID) }; },
    raProfile: async () => { await ready; if (!enabled()) return null; return profile(); },

    raShelf: async (sys, titles) => {
      await ready; if (!enabled() || !CONSOLE_ID[sys]) return {};
      const L = await gameList(sys); await hashDb();
      const done = await completion();
      const byT = new Map(); for (const g of shelfGames(sys)) if (!byT.has(g.title)) byT.set(g.title, g);
      const out = {};
      for (const t of titles || []) {
        await tick();
        const m = matchGame(sys, L, byT.get(t) || null, t); if (!m) continue;
        const r = done.get(m.id);
        out[t] = { id: m.id, total: m.count, earned: r ? r.earned : 0, mastered: r ? r.mastered : null };
      }
      hashShelf(sys, L);
      return out;
    },

    raProgress: async (sys, title, force) => {
      await ready; if (!enabled() || !CONSOLE_ID[sys]) return null;
      const L = await gameList(sys); await hashDb();
      const g = gameByTitle(sys, title);
      if (g && wantsHash(sys, L, g)) { await calm(); await hashNow(sys, [g]); }
      const m = matchGame(sys, L, g, title); if (!m) return null;
      const p = await gameProgress(m.id, force);
      return Object.assign({}, p, { title: p.title || m.title });
    },
    onRaUnlocks: fn => { if (typeof fn === 'function') unlockFns.push(fn); }
  };
  Object.assign(api, ra);

  const test0 = api.testApi, status0 = api.apiStatus;
  api.testApi = s => String(s || '') === 'ra' ? test() : (test0 ? test0(s) : Promise.resolve({ state: 'fail', msg: 'Not here' }));
  api.apiStatus = async () => { const s = Object.assign({}, status0 ? await status0() : {}); if (raSt) s.ra = Object.assign({}, raSt); return s; };
  async function test() {
    await ready;
    if (!user() || !hasKey()) return (raSt = { state: 'none', at: 0, msg: 'Not set up' });
    for (const k of [...failed.keys()]) failed.delete(k);
    try {
      const p = await raGet('API_GetUserProfile', { u: user() });
      if (!p || !p.User) throw err('No profile came back. Check the username and web API key.', 'auth');
      const prof = shapeProfile(p), j = { v: 1, u: user(), at: Date.now(), data: prof }; keep('ra-profile.json', j); saveSoon('ra-profile.json', j);
      return okSt(prof);
    } catch (e) { return failSt(e); }
  }

  let played = null;
  const launch0 = api.launchGame;
  if (typeof launch0 === 'function') api.launchGame = async (sys, file) => {
    const r = await launch0(sys, file);
    if (enabled() && CONSOLE_ID[sys]) played = { sys, file, at: Date.now() };
    return r;
  };
  if (N.addListener) Promise.resolve().then(() => N.addListener('resume', () => {
    const p = played; if (!p) return; played = null;
    const mins = (Date.now() - p.at) / MIN;
    setTimeout(() => afterPlay(p, mins).catch(e => log('RetroAchievements after a game:', e && e.message)), 4000);
  })).catch(e => log('RetroAchievements: resume listener', e && e.message));
  async function afterPlay(p, mins) {
    await ready; if (!enabled()) return;
    await calm();
    expire('ra-done.json'); expire('ra-profile.json');
    try { const L = await gameList(p.sys); await hashDb(); const g = shelfGames(p.sys).find(x => x.file === p.file || (x.discs || []).includes(p.file)); const m = g && matchGame(p.sys, L, g); if (m) expire(`ra-game-${m.id}.json`); } catch {}
    let list = [];
    try {
      const r = await raGet('API_GetUserRecentAchievements', { u: user(), m: Math.max(1, Math.ceil(mins) + 1) });
      list = (Array.isArray(r) ? r : []).map(a => ({ id: a.AchievementID, title: a.Title, desc: a.Description, points: +a.Points || 0, badge: `${MEDIA}/Badge/${a.BadgeName}.png`, game: a.GameTitle, hardcore: +a.HardcoreMode === 1, date: a.Date }));
    } catch (e) { log('RetroAchievements: recent unlocks', e && e.message); }
    await calm();
    if (list.length && unlockFns.length) { unlockFns.forEach(f => { try { f(list); } catch (e) { log('RetroAchievements: unlocks', e && e.message); } });
      setTimeout(reloadShelf, 1500); }
    else reloadShelf();
  }

  const prevPatch = window.BS_SETTINGS_PATCH;
  window.BS_SETTINGS_PATCH = (sections, h) => {
    let s = sections; if (typeof prevPatch === 'function') { try { s = prevPatch(sections, h) || sections; } catch (e) { console.error('settings patch', e); } }
    try { const acct = (s || []).find(x => x && x.id === 'acct'), row = acct && (acct.rows || []).find(r => r && r.status === 'ra');
      if (row) row.info = 'Achievements for your games: progress on the shelf, in Details, the quick menu and the bottom screen, and what you unlocked when you come back from a game. Needs your username and web API key. Achievements only unlock where the emulator is signed in too: sign in inside each one (RetroArch: Settings → Achievements; Dolphin, PPSSPP, DuckStation, NetherSX2: their Achievements settings). Android doesn\'t let Blackstone do that for them.';
    } catch (e) { console.error('settings patch (RetroAchievements)', e); }
    return s;
  };

  if (!isNative) installFake();

  function installFake() {
    const F = window.__fakeRa = { calls: [], hash: [], unlocks: [], recent: 0 };
    const H = s => String(s).padStart(32, '0');
    const LISTS = {
      16: [[1601, 'Pikmin', 30, 400], [1602, 'Legend of Zelda, The: The Wind Waker', 40, 500], [1603, 'Metroid Prime', 50, 600], [1604, 'Pikmin 2', 45, 450]],
      12: [[1201, 'Crash Bandicoot', 20, 300], [1202, 'Final Fantasy VII', 60, 800]],
      3: [[301, 'Zebes Mission', 64, 700, [H('f00d301')]], [302, 'Chrono Trigger', 77, 900, [H('302')]], [303, '~Hack~ Super Metroid Redesign', 10, 100, [H('303')]]]
    };
    const earned = () => ({ 1601: [30, 'mastered'], 1602: [F.recent ? 6 : 5, null], 301: [10, null] });
    const ok = o => ({ status: 200, text: JSON.stringify(o) });
    const http0 = N.httpText;
    N.httpText = async o => {
      const url = String((o && o.url) || '');
      if (!/^https:\/\/retroachievements\.org\/API\//.test(url)) return http0(o);
      F.calls.push({ url, ra: !!(o && o.ra) }); await sleep(20);
      const a = acc(); if (!o.ra || !user() || !hasKey() || String(a.key).trim() === 'wrong') return { status: 401, text: '' };
      const u = new URL(url), ep = (u.pathname.match(/\/(API_\w+)\.php$/) || [])[1], q = k => u.searchParams.get(k);
      if (ep === 'API_GetUserProfile') return ok({ User: user(), TotalPoints: 4321, TotalSoftcorePoints: 12, UserPic: '', RichPresenceMsg: '' });
      if (ep === 'API_GetGameList') return ok((LISTS[q('i')] || []).map(([ID, Title, NumAchievements, Points, Hashes]) => Object.assign({ ID, Title, NumAchievements, Points, ImageIcon: '' }, q('h') === '1' ? { Hashes: Hashes || [] } : {})));
      if (ep === 'API_GetUserCompletionProgress') { const E = earned(), R = Object.entries(E).map(([id, [n, kind]]) => ({ GameID: +id, NumAwarded: n, NumAwardedHardcore: 0, HighestAwardKind: kind }));
        return ok({ Count: R.length, Total: R.length, Results: R }); }
      if (ep === 'API_GetGameInfoAndUserProgress') { const id = +q('g'), g = Object.values(LISTS).flat().find(x => x[0] === id); if (!g) return ok({});
        const n = (earned()[id] || [0])[0], A = {};
        for (let i = 1; i <= g[2]; i++) A[id * 100 + i] = { ID: id * 100 + i, Title: `${g[1]} #${i}`, Description: 'A pretend achievement', Points: 5, BadgeName: '0000' + i, DisplayOrder: i, Type: '',
          DateEarned: i <= n ? '2026-01-02 10:00:00' : null, DateEarnedHardcore: null, NumAwarded: 10, };
        return ok({ ID: id, Title: g[1], ConsoleName: 'Pretend', ImageIcon: '', NumDistinctPlayers: 40, Achievements: A, UserCompletion: '', HighestAwardKind: (earned()[id] || [])[1] || null }); }
      if (ep === 'API_GetUserRecentAchievements') { F.recent++; const L = F.unlocks.splice(0); return ok(L); }
      return { status: 404, text: '' };
    };
    N.raHash = async ({ items }) => { F.hash.push(...(items || []).map(i => ({ name: i.name, kind: i.kind }))); await sleep(30);
      return { hashes: (items || []).map(i => /^Super Metroid/.test(i.name) ? H('f00d301') : '') }; };
  }
})();
