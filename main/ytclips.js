const fs = require('fs');
const path = require('path');
const https = require('https');
const crypto = require('crypto');
const { execFile } = require('child_process');

let log = () => {}, dataDir = '';
function init(o) { log = o.log || log; dataDir = o.dataDir || ''; }
let force = false;

const WIN = process.platform === 'win32', LINUX = process.platform === 'linux' && (process.arch === 'x64' || process.arch === 'arm64');
const ASSET = WIN ? 'yt-dlp.exe' : process.arch === 'arm64' ? 'yt-dlp_linux_aarch64' : 'yt-dlp_linux';
const supported = () => force || WIN || LINUX;
const helperPath = () => path.join(dataDir, 'tools', WIN ? 'yt-dlp.exe' : 'yt-dlp');
const clipDir = () => path.join(dataDir, 'previews', 'youtube');
const isFile = f => { try { return fs.statSync(f).isFile(); } catch { return false; } };
const okId = id => /^[\w-]{6,20}$/.test(String(id || ''));
const SECONDS = 20, MAX_BYTES = 12 << 20;
const HELPER_URL = 'https://github.com/yt-dlp/yt-dlp/releases/latest/download/';

function fetch(url, o = {}, hops = 0) {
  return new Promise((resolve, reject) => {
    const u = new URL(url); if (u.protocol !== 'https:') return reject(new Error('not https'));
    const req = https.get(u, { headers: { 'User-Agent': 'Blackstone', ...(o.headers || {}) } }, res => {
      if ([301, 302, 303, 307, 308].includes(res.statusCode) && res.headers.location && hops < 6) { res.resume(); return resolve(fetch(new URL(res.headers.location, url).toString(), o, hops + 1)); }
      if (res.statusCode !== 200 && res.statusCode !== 206) { res.resume(); return reject(new Error('HTTP ' + res.statusCode)); }
      const total = +res.headers['content-length'] || 0; let got = 0, last = -1;
      if (o.dest) {
        res.on('data', c => { got += c.length; const p = total ? Math.floor(got / total * 100) : 0; if (o.onPct && p !== last) { last = p; o.onPct(p); } });
        require('stream').pipeline(res, fs.createWriteStream(o.dest), e => { if (e) { try { fs.unlinkSync(o.dest); } catch {} reject(e); } else resolve(got); }); return;
      }
      const parts = []; res.on('data', c => { got += c.length; if (got > (o.cap || MAX_BYTES)) { req.destroy(new Error('too big')); return; } parts.push(c); });
      res.on('end', () => resolve(Buffer.concat(parts))); res.on('error', reject);
    });
    req.on('error', reject); req.setTimeout(o.timeout || 30000, () => req.destroy(new Error('timed out')));
  });
}

let helperFlight = null;
function helperState() { const f = helperPath(); try { const s = fs.statSync(f); return { have: s.size > 1e6, at: s.mtimeMs }; } catch { return { have: false, at: 0 }; } }

function getHelper(onPct) {
  if (!supported()) return Promise.resolve(false);
  if (helperState().have) return Promise.resolve(true);
  if (helperFlight) return helperFlight;
  helperFlight = (async () => {
    const f = helperPath(), part = f + '.part'; fs.mkdirSync(path.dirname(f), { recursive: true });
    const sums = (await fetch(HELPER_URL + 'SHA2-256SUMS', { cap: 1 << 20 })).toString('utf8');
    const re = new RegExp('^([a-f0-9]{64})\\s+\\*?' + ASSET.replace(/[.]/g, '\\.') + '\\s*$', 'mi');
    const want = ((re.exec(sums) || [])[1] || '').toLowerCase(); if (!want) throw new Error('no checksum for ' + ASSET);
    await fetch(HELPER_URL + ASSET, { dest: part, onPct, timeout: 60000 });
    const got = await new Promise((res, rej) => { const h = crypto.createHash('sha256'); fs.createReadStream(part).on('data', c => h.update(c)).on('end', () => res(h.digest('hex'))).on('error', rej); });
    if (got !== want) { try { fs.unlinkSync(part); } catch {} throw new Error('checksum did not match'); }
    if (!WIN) fs.chmodSync(part, 0o755);
    fs.renameSync(part, f); log('Console trailers: helper ready', Math.round(fs.statSync(f).size / 1e6) + ' MB'); return true;
  })().catch(e => { log('Console trailers: helper download failed:', e.message); return false; }).finally(() => { helperFlight = null; });
  return helperFlight;
}

let run = (args, timeout) => new Promise((resolve, reject) => {
  const p = execFile(helperPath(), ['--ignore-config', ...args], { windowsHide: true, maxBuffer: 32 << 20, detached: !WIN }, (e, out, err) => { clearTimeout(t); e ? reject(new Error(timedOut ? 'timed out' : String(err || e.message).trim().split('\n').pop().slice(0, 200))) : resolve(String(out)); });
  let timedOut = false; const t = setTimeout(() => { timedOut = true;
    if (WIN) { try { execFile('taskkill', ['/T', '/F', '/PID', String(p.pid)], { windowsHide: true }, () => {}); } catch {} }
    else { try { process.kill(-p.pid, 'SIGKILL'); } catch {} }
    try { p.kill('SIGKILL'); } catch {} }, timeout);
});

const VIDEO_FMT = ['136', '135', '134', '133', 'bv*[ext=mp4][vcodec^=avc1][height<=720]'], AUDIO_FMT = ['140', '139', 'ba[ext=m4a][acodec^=mp4a]'];
async function streamOf(id, audio) {
  const fmt = (audio ? AUDIO_FMT : VIDEO_FMT).map(f => f + '[protocol=https]').join('/');
  const j = JSON.parse(await run(['--no-warnings', '--no-playlist', '--quiet', '-f', fmt, '-j', '--', 'https://www.youtube.com/watch?v=' + id], 45000));
  if (j && typeof j.title === 'string') titleSet(id, j.title);
  if (!j || !j.url || !/^https:\/\/[a-z0-9.-]+\.(googlevideo|youtube)\.com\//i.test(j.url)) throw new Error('no usable stream');
  const h = {}; for (const [k, v] of Object.entries(j.http_headers || {})) if (/^(user-agent|accept|accept-language|origin|referer)$/i.test(k)) h[k] = String(v);
  return { url: j.url, headers: h };
}

function boxes(buf) {
  const out = []; let at = 0;
  while (at + 8 <= buf.length) {
    let size = buf.readUInt32BE(at), head = 8; const type = buf.toString('latin1', at + 4, at + 8);
    if (size === 1) { if (at + 16 > buf.length) break; size = Number(buf.readBigUInt64BE(at + 8)); head = 16; }
    if (size < head) break; out.push({ type, start: at, size, head }); at += size;
  }
  return out;
}

function sidx(buf, box) {
  const h = box.head || 8, b = buf.subarray(box.start, box.start + box.size); if (b.length < h + 24) return null;
  const ver = b[h]; let p = h + 4; const timescale = b.readUInt32BE(p + 4); p += 8;
  let firstOffset; if (ver === 0) { firstOffset = b.readUInt32BE(p + 4); p += 8; } else { firstOffset = Number(b.readBigUInt64BE(p + 8)); p += 16; }
  p += 2; const n = b.readUInt16BE(p); p += 2; const refs = [];
  for (let i = 0; i < n && p + 12 <= b.length; i++, p += 12) { const r = b.readUInt32BE(p); if (r >>> 31) return null; refs.push({ size: r & 0x7fffffff, dur: b.readUInt32BE(p + 4) / (timescale || 1) }); }
  return { first: box.start + box.size + firstOffset, refs };
}

function plan(head, seconds = SECONDS) {
  const bs = boxes(head), ix = bs.find(b => b.type === 'sidx'), moov = bs.find(b => b.type === 'moov');
  if (!ix || !moov || moov.start > ix.start || ix.start + ix.size > head.length) return null;
  const s = sidx(head, ix); if (!s || !s.refs.length) return null;
  let end = s.first, t = 0; for (const r of s.refs) { if (t >= seconds || end - s.first + r.size > MAX_BYTES) break; end += r.size; t += r.dur; }
  if (end === s.first) return null;
  return { headEnd: ix.start, from: s.first, to: end, seconds: Math.round(t) };
}
const ranged = (url, a, b) => url + (url.includes('?') ? '&' : '?') + 'range=' + a + '-' + b;

const QMAX = 5, FRESH = 30e3, MAXRUN = 2;
const flights = new Map(), q = [], asked = new Map(), failAt = new Map();
let running = 0, fails = 0, updated = false, wantUpdate = false, pausedTill = 0;
const GONE = /video unavailable|this video is not available|private video|been removed|copyright|confirm your age|members[- ]only|no 480p stream|no usable stream|no fragment index/i;
const OFFLINE = /unable to download|getaddrinfo|ENOTFOUND|ENETUNREACH|ECONNRESET|ECONNREFUSED|EAI_AGAIN|timed out|socket hang up|HTTP 5\d\d/i;
function pump() {
  if (wantUpdate) { if (running) return; wantUpdate = false; running++; run(['-U'], 120000).then(() => log('Console trailers: helper updated')).catch(e => log('Console trailers: helper update failed:', e.message)).finally(() => { running--; pump(); }); return; }
  while (q.length && running < MAXRUN) {
    let i = -1; for (let k = q.length - 1; k >= 0; k--) if (!q[k].low) { i = k; break; }
    if (i < 0) { if (running) return; i = q.length - 1; }
    const job = q.splice(i, 1)[0]; running++; job.run().finally(() => { running--; pump(); });
  }
}

const hdOf = id => path.join(clipDir(), id + '.hd.mp4'), oldOf = id => path.join(clipDir(), id + '.mp4');

function clip(id, o = {}) {
  if (!supported() || !okId(id)) return Promise.resolve(null);
  const out = hdOf(id), none = path.join(clipDir(), id + '.none'), now = Date.now();
  if (isFile(out)) { try { const t = new Date(); fs.utimesSync(out, t, t); } catch {} return Promise.resolve(out); }
  if (isFile(none)) { try { if (now - fs.statSync(none).mtimeMs < 3 * 864e5) return Promise.resolve(null); } catch {} }
  if (!helperState().have || now < pausedTill || now - (failAt.get(id) || 0) < 10 * 60e3) return Promise.resolve(null);
  asked.set(id, now); if (asked.size > 200) asked.delete(asked.keys().next().value);
  if (flights.has(id)) { if (!o.low) { const j = q.find(x => x.id === id); if (j) j.low = false; } return flights.get(id); }
  const p = new Promise(resolve => {
    q.push({ id, low: !!o.low, run: () => (Date.now() - (asked.get(id) || 0) > FRESH ? Promise.resolve(null) : make(id, out, none)).then(resolve, () => resolve(null)), drop: () => resolve(null) });
    while (q.length > QMAX) { const k = q.findIndex(x => x.low), k2 = k >= 0 ? k : Math.max(0, q.findIndex(x => !x.sound)); q.splice(k2, 1)[0].drop(); }
  });
  flights.set(id, p); p.finally(() => flights.delete(id)); pump(); return p;
}
async function make(id, out, none) {
  try {
    fs.mkdirSync(clipDir(), { recursive: true });
    const st = await streamOf(id);
    let head = await fetch(ranged(st.url, 0, 65535), { headers: st.headers, cap: 1 << 20 }), pl = plan(head);
    if (!pl) { head = await fetch(ranged(st.url, 0, 524287), { headers: st.headers, cap: 2 << 20 }); pl = plan(head); }
    if (!pl) throw new Error('no fragment index (or a nested one) in the first 512 KB');
    const frags = await fetch(ranged(st.url, pl.from, pl.to - 1), { headers: st.headers, cap: MAX_BYTES + (1 << 20), timeout: 60000 });
    if (frags.length !== pl.to - pl.from) throw new Error('short read ' + frags.length + ' of ' + (pl.to - pl.from));
    const tmp = out + '.part'; fs.writeFileSync(tmp, Buffer.concat([head.subarray(0, pl.headEnd), frags])); fs.renameSync(tmp, out);
    fails = 0; failAt.delete(id); require('./previews').trim(); log('Console trailers: clip kept for', id, pl.seconds + ' s', Math.round(fs.statSync(out).size / 1024) + ' KB');
    return out;
  } catch (e) {
    const m = String(e && e.message || e); log('Console trailers:', id, 'failed:', m);
    if (GONE.test(m)) { try { fs.writeFileSync(none, m.slice(0, 200)); } catch {} return null; }
    if (OFFLINE.test(m)) { pausedTill = Date.now() + 2 * 60e3; return null; }
    failAt.set(id, Date.now()); fails++;
    if (fails >= 6) { pausedTill = Date.now() + 30 * 60e3; fails = 0; log('Console trailers: paused for 30 minutes after repeated failures'); }
    else if (fails >= 3 && !updated && Date.now() - helperState().at > 7 * 864e5) { updated = true; wantUpdate = true; }
    return null;
  }
}

const audioOf = id => path.join(clipDir(), id + '.m4a'), aFlights = new Map(), aFailAt = new Map();
function audio(id) {
  if (!supported() || !okId(id)) return Promise.resolve(null);
  const out = audioOf(id); if (isFile(out)) return Promise.resolve(out);
  const now = Date.now();
  if (!helperState().have || now < pausedTill || now - (aFailAt.get(id) || 0) < 10 * 60e3) return Promise.resolve(null);
  if (aFlights.has(id)) return aFlights.get(id);
  for (let k = q.length - 1; k >= 0; k--) if (q[k].sound) { const j = q.splice(k, 1)[0]; j.drop(); }
  const p = new Promise(resolve => { q.push({ id, sound: true, low: false, run: () => makeAudio(id, out).then(resolve, () => resolve(null)), drop: () => resolve(null) }); pump(); });
  aFlights.set(id, p); p.finally(() => aFlights.delete(id)); return p;
}
function makeAudio(id, out) {
  return (async () => {
    fs.mkdirSync(clipDir(), { recursive: true });
    const st = await streamOf(id, true);
    let head = await fetch(ranged(st.url, 0, 65535), { headers: st.headers, cap: 1 << 20 }), pl = plan(head, SECONDS + 5);
    if (!pl) { head = await fetch(ranged(st.url, 0, 524287), { headers: st.headers, cap: 2 << 20 }); pl = plan(head, SECONDS + 5); }
    if (!pl) throw new Error('no fragment index in the sound stream');
    const frags = await fetch(ranged(st.url, pl.from, pl.to - 1), { headers: st.headers, cap: MAX_BYTES + (1 << 20), timeout: 60000 });
    if (frags.length !== pl.to - pl.from) throw new Error('short read ' + frags.length + ' of ' + (pl.to - pl.from));
    const tmp = out + '.part'; fs.writeFileSync(tmp, Buffer.concat([head.subarray(0, pl.headEnd), frags])); fs.renameSync(tmp, out);
    aFailAt.delete(id); log('Console trailers: sound kept for', id, pl.seconds + ' s', Math.round(fs.statSync(out).size / 1024) + ' KB'); return out;
  })().catch(e => { const m = String(e && e.message || e); log('Console trailers: sound for', id, 'failed:', m);
    if (OFFLINE.test(m)) pausedTill = Date.now() + 2 * 60e3; else aFailAt.set(id, Date.now()); return null; });
}

function idOfClip(f) { try { if (path.resolve(path.dirname(String(f))).toLowerCase() !== path.resolve(clipDir()).toLowerCase()) return null; } catch { return null; }
  const m = /^([\w-]{6,20})(\.hd)?\.mp4$/.exec(path.basename(String(f))); return m ? m[1] : null; }

function cached(id) { if (!okId(id)) return null; let f = hdOf(id);
  if (isFile(f)) { const old = oldOf(id); if (isFile(old)) { try { fs.unlinkSync(old); } catch {} } }
  else { f = oldOf(id); if (!isFile(f)) return null; clip(id).catch(() => {}); }
  try { const t = new Date(); fs.utimesSync(f, t, t); } catch {} return f; }

function gone(id) { if (!okId(id)) return false; const none = path.join(clipDir(), id + '.none'); try { return Date.now() - fs.statSync(none).mtimeMs < 3 * 864e5; } catch { return false; } }

const STOP = /^(the|of|and|a|an|for|edition|usa|europe|japan|en|fr|de|es|it|rev|v\d.*|disc|\d)$/;
const twords = s => String(s || '').toLowerCase().replace(/\(.*?\)|\[.*?\]/g, ' ').replace(/[^a-z0-9]+/g, ' ').split(' ').filter(w => w.length > 1 && !STOP.test(w));
const NOT_TRAILER = /\b(review|gameplay|walkthrough|let'?s play|longplay|speedrun|reaction|unboxing|tier list|ranking|top \d+|comparison|vs\.?|mod|soundtrack|ost|music|full game|part \d+|episode)\b/i;
let sMemo = null, sChain = Promise.resolve(); const sFlights = new Map();
const sFile = () => path.join(clipDir(), 'search.json');
function sLoad() { if (sMemo) return sMemo; try { sMemo = JSON.parse(fs.readFileSync(sFile(), 'utf8')) || {}; } catch { sMemo = {}; } return sMemo; }
function sSave() { try { fs.mkdirSync(clipDir(), { recursive: true }); const t = sFile() + '.tmp'; fs.writeFileSync(t, JSON.stringify(sMemo)); fs.renameSync(t, sFile()); } catch {} }
const sKey = (title, sys) => (String(sys || '') + '|' + twords(title).join(' ')).slice(0, 200);

const memoIds = e => [e.id, ...(Array.isArray(e.alts) ? e.alts : [])].filter(x => x && okId(x) && !gone(x));

function searchKnown(title, sys) { const e = sLoad()[sKey(title, sys)]; if (!e) return undefined; const ids = memoIds(e); if (ids.length) return ids[0]; if (!e.id && Date.now() - (e.at || 0) < 7 * 864e5) return null; return undefined; }

function idsRaw(lines) {
  const out = [];
  for (const l of lines) { const [id] = l.split('\t'); if (!okId(id) || gone(id) || out.includes(id)) continue; out.push(id); }
  return out;
}
function rankResults(lines, title, limit = 5) {
  const want = twords(title); if (!want.length) return []; const got = [];
  for (const l of lines) { const [id, t = '', dur = ''] = l.split('\t'); if (!okId(id) || gone(id) || got.some(x => x.id === id)) continue; const d = +dur || 0;
    if (NOT_TRAILER.test(t) || (d && (d < 20 || d > 600))) continue;
    if (!looksRight(t, title)) continue;
    const tw = new Set(twords(t)), hit = want.filter(w => tw.has(w)).length / want.length;
    got.push({ id, s: hit + (/\btrailer\b/i.test(t) ? .5 : 0) + (/\b(official|launch|reveal|announce)/i.test(t) ? .2 : 0) }); }
  return got.sort((a, b) => b.s - a.s).slice(0, limit).map(x => x.id);
}
const pickResult = (lines, title) => rankResults(lines, title)[0] || null;

const COMPILATION = /\b(demo dis[ck]s?|all (the )?games|top \d+|every|compilation|multi-?game|\d+ games in \d+)\b/i;
const ROMAN = { ii: '2', iii: '3', iv: '4', v: '5', vi: '6', vii: '7', viii: '8', ix: '9', x: '10', xi: '11', xii: '12', xiii: '13', xiv: '14', xv: '15', xvi: '16', xvii: '17', xviii: '18', xix: '19', xx: '20' };
const GSTOP = /^(the|of|and|a|an|for|edition|usa|europe|japan|en|fr|de|es|it|rev|disc)$/;
const FRANCHISE = /^(tom clancy|sid meier|disney(?: pixar)?|marvel|lego|star wars|nickelodeon|dreamworks|pokemon|super mario|mario|kirby|yoshi|wario|donkey kong|sonic the hedgehog|final fantasy|dragon quest|kingdom hearts|metal gear(?: solid)?|resident evil|castlevania|mega ?man|the legend of zelda|zelda)(?:['’]s)?\b[\s:–—-]*/;
const plain = s => String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/\(.*?\)|\[.*?\]/g, ' ').replace(/\s+/g, ' ').trim();
const gwords = s => plain(s).replace(/['’]s\b/g, ' ').replace(/[^a-z0-9]+/g, ' ').split(' ').map(w => ROMAN[w] || w).filter(w => w && (w.length > 1 || /^\d$/.test(w)) && !GSTOP.test(w));
function looksRight(videoTitle, gameTitle) {
  const want = gwords(gameTitle); if (!want.length) return true;
  const vt = String(videoTitle || ''); if (COMPILATION.test(plain(vt)) && !COMPILATION.test(plain(gameTitle))) return false;
  const tw = new Set(gwords(vt)), has = L => L.length > 0 && L.every(w => tw.has(w)), nums = want.filter(w => /^\d+$/.test(w));
  const enough = L => L.length >= 2 || (L.length === 1 && /[a-z]/.test(L[0]) && L[0].length >= 5);
  if (has(want) || (want.filter(w => tw.has(w)).length / want.length >= .6 && nums.every(w => tw.has(w)))) return true;
  const g = plain(gameTitle);

  const pos = (/^[^:]+?['’]s\s+(.+)$/.exec(g) || [])[1], fr = FRANCHISE.test(g) ? g.replace(FRANCHISE, '') : '';
  if (pos) { const L = gwords(pos); if (L.length >= 2 && has(L)) return true; }
  if (fr) { const L = gwords(fr); if (enough(L) && has(L)) return true; }
  const parts = g.split(/\s*(?::|\s[-–—]\s|\band (?:the|his|her)\b)\s*/i).map(gwords).filter(L => L.length);
  if (parts.length < 2) return false;
  if (has(parts[0]) && enough(parts[0])) return true;
  return parts.slice(1).some(L => L.length >= 2 && has(L));
}

let tMemo = null, tSaveT = null; const tFlights = new Map();
const tFile = () => path.join(clipDir(), 'titles.json');
function tLoad() { if (tMemo) return tMemo; try { tMemo = JSON.parse(fs.readFileSync(tFile(), 'utf8')) || {}; } catch { tMemo = {}; } if (typeof tMemo !== 'object' || Array.isArray(tMemo)) tMemo = {}; return tMemo; }
function titleSet(id, t) {
  if (!okId(id) || typeof t !== 'string' || !t.trim()) return; const m = tLoad(), v = t.replace(/\s+/g, ' ').trim().slice(0, 200); if (m[id] === v) return;
  m[id] = v; const ks = Object.keys(m); if (ks.length > 3000) ks.slice(0, ks.length - 3000).forEach(k => delete m[k]);
  clearTimeout(tSaveT); tSaveT = setTimeout(() => { tSaveT = null; try { fs.mkdirSync(clipDir(), { recursive: true }); const tmp = tFile() + '.tmp'; fs.writeFileSync(tmp, JSON.stringify(tMemo)); fs.renameSync(tmp, tFile()); } catch {} }, 1000);
  if (tSaveT.unref) tSaveT.unref();
}
const titleKnown = id => (okId(id) && typeof tLoad()[id] === 'string' ? tLoad()[id] : undefined);

const tFailAt = new Map();
function titleOf(id) {
  if (!okId(id)) return Promise.resolve(null); const k = titleKnown(id); if (k !== undefined) return Promise.resolve(k);
  if (!supported() || !helperState().have || gone(id) || Date.now() < pausedTill || Date.now() - (tFailAt.get(id) || 0) < 10 * 60e3) return Promise.resolve(null);
  if (tFlights.has(id)) return tFlights.get(id);
  const p = sChain = sChain.then(async () => {
    try { const out = await run(['--no-warnings', '--no-playlist', '--quiet', '--skip-download', '--print', '%(title)s', '--', 'https://www.youtube.com/watch?v=' + id], 30000);
      const t = String(out || '').split(/\r?\n/).map(s => s.trim()).find(Boolean); if (!t) { tFailAt.set(id, Date.now()); return null; } titleSet(id, t); return tLoad()[id]; }
    catch (e) { const m = String(e && e.message || e); log('Console trailers: title of', id, 'failed:', m.slice(0, 160));
      if (GONE.test(m)) { try { fs.mkdirSync(clipDir(), { recursive: true }); fs.writeFileSync(path.join(clipDir(), id + '.none'), m.slice(0, 200)); } catch {} }
      else if (OFFLINE.test(m)) pausedTill = Date.now() + 2 * 60e3;
      else { tFailAt.set(id, Date.now()); if (tFailAt.size > 200) tFailAt.delete(tFailAt.keys().next().value); }
      return null; }
  });
  tFlights.set(id, p); p.finally(() => tFlights.delete(id)); return p;
}

function searchList(title, sys, sysName, n, force) {
  if (!supported() || !helperState().have || !twords(title).length) return Promise.resolve([]);
  const k = sKey(title, sys) + (force ? '|f' + (n || 20) : ''), known = force ? undefined : searchKnown(title, sys);
  if (known === null) return Promise.resolve([]); if (known !== undefined) return Promise.resolve(memoIds(sLoad()[k]));
  if (sFlights.has(k)) return sFlights.get(k);
  const p = sChain = sChain.then(async () => {
    try {
      const q = `${String(title).replace(/\(.*?\)|\[.*?\]/g, ' ').replace(/\s+/g, ' ').trim()} ${sysName || ''} trailer`.slice(0, 150);
      const want = Math.max(1, Math.min(30, +n || 6));
      const out = await run(['--no-warnings', '--flat-playlist', '--print', '%(id)s\t%(title)s\t%(duration)s', '--', 'ytsearch' + want + ':' + q], 45000);
      const lines = out.split(/\r?\n/).filter(Boolean), ids = force ? idsRaw(lines) : rankResults(lines, title);
      for (const l of lines) { const [id, t] = l.split('\t'); if (ids.includes(id)) titleSet(id, t); }
      sLoad()[k] = { id: ids[0] || null, alts: ids.slice(1), at: Date.now() }; sSave(); log('Console trailers: searched', JSON.stringify(q), '→', ids.join(', ') || 'nothing that fits'); return ids;
    } catch (e) { log('Console trailers: search failed:', String(e && e.message || e).slice(0, 160)); return []; }
  });
  sFlights.set(k, p); p.finally(() => sFlights.delete(k)); return p;
}
function search(title, sys, sysName) { return searchList(title, sys, sysName).then(l => l[0] || null); }

async function clipFromSearch(title, sys, sysName, o = {}) {
  const ids = await searchList(title, sys, sysName);
  for (const id of ids.slice(0, 3)) {
    const file = await clip(id, o);
    if (file) { const e = sLoad()[sKey(title, sys)]; if (e && e.id !== id) { e.alts = [e.id, ...(e.alts || [])].filter(x => x && x !== id); e.id = id; sSave(); } return { id, file }; }
    if (!gone(id)) return null;
    log('Console trailers:', id, 'cannot be clipped, trying the next result');
  }

  if (ids.length) { const e = sLoad()[sKey(title, sys)]; if (e && !memoIds(e).length) { sLoad()[sKey(title, sys)] = { id: null, alts: [], at: Date.now() }; sSave(); } }
  return null;
}
function size() { try { return fs.readdirSync(clipDir()).filter(n => /\.(mp4|m4a)$/i.test(n)).reduce((a, n) => { try { if (/\.mp4$/i.test(n)) a.n++; a.bytes += fs.statSync(path.join(clipDir(), n)).size; } catch {} return a; }, { n: 0, bytes: 0 }); } catch { return { n: 0, bytes: 0 }; } }
function clear() { try { fs.rmSync(clipDir(), { recursive: true, force: true }); } catch {} }
function status() { const h = helperState(); return { supported: supported(), helper: h.have, getting: !!helperFlight, ...size() }; }

module.exports = { init, supported, status, helperState, getHelper, clip, cached, audio, idOfClip, clear, size, plan, boxes, sidx, gone, search, searchList, clipFromSearch, searchKnown, pickResult, rankResults, looksRight, titleOf, titleKnown, _setRun: f => { run = f; }, _fetch: f => { fetch = f; }, _force: v => { force = !!v; }, _reset: () => { failAt.clear(); asked.clear(); fails = 0; pausedTill = 0; updated = false; wantUpdate = false; sMemo = null; tMemo = null; tFailAt.clear(); } };