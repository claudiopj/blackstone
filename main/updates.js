



const https = require('https');

const REPO = 'claudiopj/blackstone';
const REPOS = [REPO];
const PAGE = `https://github.com/${REPO}`;
const LINKS = { page: PAGE, releases: `${PAGE}/releases`, issues: `${PAGE}/issues/new/choose` };

let log = () => {}, last = null, inflight = null, rels = [];
function init(logger) { if (logger) log = logger; }


function parse(v) {
  const m = /^v?(\d+)(?:\.(\d+))?(?:\.(\d+))?(?:\.(\d+))?(?:-([0-9A-Za-z.-]+))?/.exec(String(v || '').trim());
  if (!m) return null;
  return { nums: [+m[1], +(m[2] || 0), +(m[3] || 0), +(m[4] || 0)], pre: m[5] ? m[5].split('.').map(x => (/^\d+$/.test(x) ? +x : x)) : [] };
}

function compare(a, b) {
  const x = parse(a), y = parse(b);
  if (!x || !y) return 0;
  for (let i = 0; i < 4; i++) if (x.nums[i] !== y.nums[i]) return x.nums[i] - y.nums[i];
  if (!x.pre.length || !y.pre.length) return (x.pre.length ? -1 : 0) + (y.pre.length ? 1 : 0);
  for (let i = 0; i < Math.max(x.pre.length, y.pre.length); i++) {
    const p = x.pre[i], q = y.pre[i];
    if (p === undefined) return -1;
    if (q === undefined) return 1;
    if (p === q) continue;
    if (typeof p === 'number' && typeof q === 'number') return p - q;
    if (typeof p === 'number') return -1;
    if (typeof q === 'number') return 1;
    return p < q ? -1 : 1;
  }
  return 0;
}

function getJson(url, version) {
  return new Promise((resolve, reject) => {
    const req = https.get(url, { headers: { 'User-Agent': `Blackstone/${version}`, Accept: 'application/vnd.github+json' } }, res => {
      if (res.statusCode !== 200) { res.resume(); return reject(new Error(`GitHub answered ${res.statusCode}`)); }
      let b = ''; res.setEncoding('utf8');
      res.on('data', c => { b += c; if (b.length > 2e6) req.destroy(new Error('answer too big')); });
      res.on('end', () => { try { resolve(JSON.parse(b)); } catch { reject(new Error('unreadable answer')); } });
      res.on('error', reject);
    });
    req.on('error', reject); req.setTimeout(15000, () => req.destroy(new Error('timed out')));
  });
}


async function check(current, force = false) {
  if (!force && last && Date.now() - last.checkedAt < 6 * 3600e3) return last;
  if (inflight) return inflight;
  inflight = (async () => {
    try {

      const got = await Promise.allSettled(REPOS.map(r => getJson(`https://api.github.com/repos/${r}/releases?per_page=10`, current)));
      if (!got.some(g => g.status === 'fulfilled')) throw got[0].reason;

      const list = got.flatMap(g => g.status === 'fulfilled' && Array.isArray(g.value) ? g.value : []);
      const best = list.filter(r => r && !r.draft && parse(r.tag_name)).sort((p, q) => compare(q.tag_name, p.tag_name))[0];
      const latest = best ? String(best.tag_name).replace(/^v/, '') : null;

      rels = latest ? list.filter(r => r && !r.draft && parse(r.tag_name) && compare(r.tag_name, latest) === 0) : [];
      last = { current, latest, newer: !!latest && compare(latest, current) > 0, url: best ? best.html_url : LINKS.releases,
        notes: best && typeof best.body === 'string' ? best.body.slice(0, 2000) : '', checkedAt: Date.now() };
      log('Update check:', latest ? `newest ${latest}${last.newer ? ' (newer)' : ''}` : 'no releases yet');
      return last;
    } catch (e) {
      log('Update check failed:', e.message);
      return { current, error: e.message, checkedAt: Date.now() };
    } finally { inflight = null; }
  })();
  return inflight;
}


const releases = v => (v ? rels.filter(r => compare(r.tag_name, v) === 0) : []);
module.exports = { init, check, compare, releases, LINKS, REPOS };
