const fs = require('fs');
const path = require('path');
const https = require('https');

const CONSOLE_ID = { megadrive: 1, n64: 2, snes: 3, gb: 4, gba: 5, gbc: 6, nes: 7, pcengine: 8, mastersystem: 11, psx: 12, gamegear: 15, gc: 16, nds: 18,
  wii: 19, ps2: 21, arcade: 27, neogeo: 27, saturn: 39, dreamcast: 40, psp: 41, segacd: 9, sega32x: 10, atari2600: 25, atarilynx: 13, wonderswan: 53 };
const API = 'https://retroachievements.org/API/';
const MEDIA = 'https://media.retroachievements.org';
let dir = null, log = () => {}, creds = { user: '', key: '' };
const mem = new Map();
const UA = `Blackstone/${(() => { try { return require('../package.json').version; } catch { return '0'; } })()}`;

function init(dataDir, logger) { dir = path.join(dataDir, 'ra'); fs.mkdirSync(dir, { recursive: true }); if (logger) log = logger; }
function setCredentials(user, key) { const next = { user: String(user || '').trim(), key: String(key || '').trim() }; if (next.user !== creds.user || next.key !== creds.key) failed.clear();  creds = next; }

const userKey = () => /^[A-Za-z0-9_-]{1,64}$/.test(creds.user) ? creds.user : 'u' + require('crypto').createHash('sha1').update(creds.user).digest('hex').slice(0, 16);
function enabled() { return !!(creds.user && creds.key); }

function getJson(u) {
  return new Promise((resolve, reject) => {
    const req = https.get(u, { headers: { 'User-Agent': UA } }, res => {
      if (res.statusCode === 429) { res.resume(); return reject(new Error('RetroAchievements is busy (too many requests). Try again in a minute.')); }
      if (res.statusCode !== 200) { res.resume(); return reject(new Error(res.statusCode === 401 || res.statusCode === 403 ? 'RetroAchievements didn\'t accept your web API key. Check it in Settings → Accounts.' : `RetroAchievements didn't answer (HTTP ${res.statusCode}). Try again in a moment.`)); }
      let b = ''; res.setEncoding('utf8'); res.on('data', c => b += c); res.on('end', () => { try { resolve(JSON.parse(b)); } catch { reject(new Error('RetroAchievements sent an answer Blackstone couldn\'t read. Try again in a moment.')); } });  res.on('error', reject);
    });
    req.on('error', reject); req.setTimeout(20000, () => req.destroy(new Error('timed out')));
  });
}
function call(endpoint, params, who = creds) {
  const q = new URLSearchParams({ z: who.user, y: who.key, ...params });
  return getJson(`${API}${endpoint}.php?${q}`);
}

function cached(name, maxAgeMs, fetch) {
  name = String(name).replace(/[^A-Za-z0-9_-]/g, '_');
  const f = path.join(dir, name + '.json');
  if (mem.has(name) && Date.now() - mem.get(name).at < maxAgeMs) return Promise.resolve(mem.get(name).data);
  try { const j = JSON.parse(fs.readFileSync(f, 'utf8')); if (Date.now() - j.at < maxAgeMs) { mem.set(name, j); return Promise.resolve(j.data); } } catch {}
  if (inflight.has(name)) return inflight.get(name);

  const nope = failed.get(name); if (maxAgeMs > 0 && nope && Date.now() - nope.at < RETRY_MS) return nope.data !== undefined ? Promise.resolve(nope.data) : Promise.reject(nope.err);
  const p = fetch().then(data => { const j = { at: Date.now(), data }; mem.set(name, j); failed.delete(name); try { fs.writeFileSync(f, JSON.stringify(j)); } catch {} return data; })
    .catch(e => { let old; try { const j = JSON.parse(fs.readFileSync(f, 'utf8')); if (j && j.data !== undefined) old = j.data; } catch {}
      failed.set(name, { at: Date.now(), err: e, data: old }); if (failed.size > 200) failed.delete(failed.keys().next().value);
      if (old !== undefined) { log('RA: using the saved copy of', ((/^(game-\d+|profile|completed)/.exec(String(name)) || ['a list'])[0]), '(' + e.message + ')');  return old; } throw e; })
    .finally(() => inflight.delete(name));
  inflight.set(name, p); return p;
}
const inflight = new Map(), failed = new Map(), RETRY_MS = 60e3;

const need = v => { if (Array.isArray(v)) return v; throw new Error(v && typeof v === 'object' && typeof v.message === 'string' && v.message ? 'RetroAchievements: ' + v.message.slice(0, 200) : 'RetroAchievements sent an unexpected answer. Try again in a moment.'); };
const norm = s => String(s || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/&/g, ' and ').replace(/['’]/g, '').replace(/\s*\|.*$/, '').replace(/\s*~.*?~\s*/g, ' ').replace(/[^a-z0-9]+/g, ' ').replace(/\b(the|a|an)\b/g, ' ').replace(/\s+/g, ' ').trim();

function gameList(sysId) {
  const cid = CONSOLE_ID[sysId]; if (!cid || !enabled()) return Promise.resolve([]);
  return cached(`list-${cid}`, 864e5, () => call('API_GetGameList', { i: cid, f: 1, h: 0 }).then(list => need(list).map(g => ({ id: g.ID, title: g.Title, n: norm(g.Title), count: g.NumAchievements, points: g.Points, icon: g.ImageIcon }))));
}
function matchGame(list, title) {
  const want = norm(title); if (!want) return null;
  let g = list.find(x => x.n === want); if (g) return g;

  const W = new Set(want.split(' ')); let best = null, bs = 0;
  for (const x of list) {
    let s = 0;
    if (x.n.startsWith(want + ' ') || want.startsWith(x.n + ' ')) { const extra = x.n.length > want.length ? x.n.slice(want.length) : want.slice(x.n.length); if (!/\b(\d+|[ivx]+)\b/.test(extra)) s = .9 - Math.abs(x.n.length - want.length) / 200; }
    else { const G = x.n.split(' '); let hit = 0; for (const w of G) if (W.has(w)) hit++; const j = hit / new Set([...W, ...G]).size; if (j >= .75) s = j; }
    if (s > bs) { bs = s; best = x; }
  }
  return best;
}

async function progress(sysId, title, force, maxAge) {
  const list = await gameList(sysId);
  const g = matchGame(list, title); if (!g) return null;
  const data = await cached(`game-${g.id}-${userKey()}`, force ? 0 : maxAge > 0 ? Math.min(maxAge, 10 * 60e3) : 10 * 60e3, () => call('API_GetGameInfoAndUserProgress', { g: g.id, u: creds.user, a: 1 }) )
    .catch(e => { log('RA: achievements for', title, '(game ' + g.id + ') failed:', e.message); throw e; });
  if (!data || typeof data !== 'object' || !data.Achievements) { log('RA: achievements for', title, 'came back without a list', JSON.stringify(data).slice(0, 200)); throw new Error('RetroAchievements sent no achievement list for this game. Try again in a moment.'); }
  const ach = Object.values(data.Achievements || {}).sort((a, b) => (a.DisplayOrder || 0) - (b.DisplayOrder || 0)).map(a => ({
    id: a.ID, title: a.Title, desc: a.Description, points: +a.Points || 0, type: a.Type || a.type || '', badge: `${MEDIA}/Badge/${a.BadgeName}${a.DateEarnedHardcore || a.DateEarned ? '' : '_lock'}.png`,
    earned: !!(a.DateEarned || a.DateEarnedHardcore), hardcore: !!a.DateEarnedHardcore, date: a.DateEarnedHardcore || a.DateEarned || null,
    rarity: a.NumAwarded && data.NumDistinctPlayers ? Math.round(100 * a.NumAwarded / data.NumDistinctPlayers) : null
  }));
  return { id: g.id, title: data.Title || g.title, console: data.ConsoleName, icon: data.ImageIcon ? MEDIA + data.ImageIcon : null, box: data.ImageBoxArt ? MEDIA + data.ImageBoxArt : null,
    total: ach.length, earned: ach.filter(a => a.earned).length, points: ach.reduce((s, a) => s + a.points, 0), pointsEarned: ach.filter(a => a.earned).reduce((s, a) => s + a.points, 0),
    completion: data.UserCompletion || null, completionHardcore: data.UserCompletionHardcore || null, mastered: data.HighestAwardKind || null, achievements: ach, url: `https://retroachievements.org/game/${g.id}` };
}

async function hasSet(sysId, title) {
  const cid = CONSOLE_ID[sysId]; if (!cid || !enabled()) return null;
  let list = null; const m = mem.get(`list-${cid}`);
  if (m && Array.isArray(m.data)) list = m.data;
  else { try { const j = JSON.parse(await fs.promises.readFile(path.join(dir, `list-${cid}.json`), 'utf8')); if (j && Array.isArray(j.data)) list = j.data; } catch {} }
  if (!list) list = await gameList(sysId);
  const g = matchGame(list || [], title); return g && +g.count > 0 ? { id: g.id, count: +g.count } : null;
}

async function shelfProgress(sysId, titles) {
  if (!CONSOLE_ID[sysId] || !enabled()) return {};
  const list = await gameList(sysId);
  const done = await cached(`completed-${userKey()}`, 10 * 60e3, () => call('API_GetUserCompletionProgress', { u: creds.user, c: 500 }).then(r => need(r && r.Results)));
  const byId = new Map(done.map(r => [r.GameID, r]));
  const out = {};
  for (const t of titles) { const g = matchGame(list, t); if (!g) continue; const r = byId.get(g.id); out[t] = { id: g.id, total: g.count, earned: r ? Math.max(+r.NumAwarded || 0, +r.NumAwardedHardcore || 0) : 0, mastered: r ? (r.HighestAwardKind || null) : null }; }
  return out;
}

async function profile() {
  if (!enabled()) return null;
  return cached(`profile-${userKey()}`, 5 * 60e3, () => call('API_GetUserProfile', { u: creds.user }).then(p => { if (!p || !p.User) throw new Error('No profile came back. Check the username and web API key.'); return p; }).then(p => ({ user: p.User, points: p.TotalPoints, softcore: p.TotalSoftcorePoints, pic: p.UserPic ? MEDIA + p.UserPic : null, rich: p.RichPresenceMsg || '' })));
}

async function recent(minutes) {
  if (!enabled()) return [];
  const r = await call('API_GetUserRecentAchievements', { u: creds.user, m: Math.max(1, Math.ceil(minutes)) });
  return (Array.isArray(r) ? r : []).map(a => ({ id: a.AchievementID, title: a.Title, desc: a.Description, points: a.Points, badge: `${MEDIA}/Badge/${a.BadgeName}.png`, game: a.GameTitle, gameId: a.GameID, hardcore: a.HardcoreMode === 1 || a.HardcoreMode === '1', date: a.Date }));
}
async function test(user, key) { const who = user !== undefined ? { user: String(user || '').trim(), key: String(key || '').trim() } : creds; if (!who.user || !who.key) throw new Error('Fill in the username and web API key first.');
  const p = await call('API_GetUserProfile', { u: who.user }, who); if (!p || !p.User) throw new Error('No profile came back. Check the username and web API key.'); return { user: p.User, points: p.TotalPoints }; }

module.exports = { init, setCredentials, enabled, progress, hasSet, shelfProgress, profile, recent, test, CONSOLE_ID, matchGame, norm };
