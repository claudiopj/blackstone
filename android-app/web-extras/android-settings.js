(function () {
  'use strict';
  const prev = window.BS_SETTINGS_PATCH;
  const head = text => ({ t: 'head', text });
  window.BS_SETTINGS_PATCH = (sections, h) => {
    let S = sections;
    try { if (typeof prev === 'function') S = prev(sections, h) || sections; } catch (e) { console.error('settings patch', e); }
    try { return regroup(S, h || {}); } catch (e) { console.error('settings regroup', e); return S; }
  };

  function regroup(S, h) {
    const by = id => S.find(s => s && s.id === id), used = new Set();
    const take = id => { const s = by(id); if (s) used.add(s); return s; };
    const rowsOf = s => (s && Array.isArray(s.rows) ? s.rows : []);
    const out = [];
    const sec = (base, o) => { const s = Object.assign(base || {}, o, { g: '' }); out.push(s); return s; };

    const con = take('consoles'), apps = take('apps'), pc = take('pc'), reading = take('reading');

    for (const r of rowsOf(reading)) if (r && r.t !== 'head' && /store/i.test(String(r.label || ''))) { r.was = 'Find on the Internet Archive'; break; }

    const isPorts = r => r && (r.pg === 'android-ports' || (r.t === 'head' && r.text === 'Ports & custom APKs'));
    const ports = rowsOf(con).filter(isPorts);
    if (con) sec(con, { name: 'Games', ic: 'games', lead: 'Your consoles, their emulators and games folders, and the reading corner.',
      alias: ['consoles', 'apps', 'pc', 'reading', 'magazines', 'guides'],
      rows: [...rowsOf(con).filter(r => !isPorts(r)), ...(pc ? [head(pc.name), ...rowsOf(pc)] : []), ...(apps ? [head(apps.name), ...rowsOf(apps)] : []), ...(reading ? [head('Magazines & guides'), ...rowsOf(reading).filter((r, i) => !(r && r.t === 'head' && i === 0))] : []), ...ports] });

    const art = take('art');
    if (art) {
      const R = rowsOf(art), pick = test => R.filter(r => r && r.t !== 'head' && test(r)), lbl = r => String(r.label || '');
      const studio = pick(r => r.pg === 'art-studio');
      const manuals = pick(r => /manual|Confident English/i.test(lbl(r)) && !/^Manuals: /.test(lbl(r)));
      const perCon = pick(r => /^Manuals: /.test(lbl(r)));
      const sources = pick(r => /LaunchBox/.test(lbl(r)));
      const hidden = pick(r => r.pg === 'art-hidden');
      const taken = new Set([...studio, ...manuals, ...perCon, ...sources, ...hidden]);
      const boxart = pick(r => !taken.has(r));

      const conPage = perCon.length && h.M ? [h.M('Consoles for manuals', 'art-man-cons', 'Which consoles get their manuals fetched.', 'Each console\'s manuals come down in the background, while the shelf is quiet.', perCon,
        { keys: 'manual booklet console per console', sub: () => { const on = perCon.filter(r => r.get && r.get()).length; return { text: `${on} of ${perCon.length} console${perCon.length === 1 ? '' : 's'} on` }; } })] : perCon;
      sec(art, { name: 'Art Studio', ic: 'art', lead: 'How your box art and manuals look, and where they come from.', alias: ['art', 'manuals', 'library'],
        rows: [...studio, head('For every console'), ...boxart, ...(sources.length ? [head('Sources'), ...sources] : []), ...(manuals.length || conPage.length ? [head('Manuals'), ...manuals, ...conPage] : []), ...(hidden.length ? [head('More'), ...hidden] : [])] });
    }

    const shelf = take('shelf'), museum = take('museum'), pv = take('previews');

    const pvRow = pv && h.M ? [head('Video previews'), h.M('Video previews', 'pv-android', 'Previews in Details: videos beside your games, or YouTube trailers in the Media tab.', pv.lead || '', rowsOf(pv),
      { keys: 'video preview previews trailer youtube videos' })] : [];
    if (shelf || museum) {
      const mus = rowsOf(museum).map(r => { if (r && typeof r === 'object') r._mus = true; return r; });
      sec(shelf || museum, { id: shelf ? 'shelf' : 'museum', name: 'Shelf & museum', ic: shelf ? shelf.ic : 'museum', lead: 'How the shelf behaves, and your collection\'s room.', alias: ['shelf', 'museum', 'previews', 'videos', 'trailers'],
        rows: [...rowsOf(shelf), ...pvRow, ...(museum ? [Object.assign(head('Museum'), { _mus: true }), ...mus] : [])] });
    }

    const disp = take('display'), perf = take('perf'), sound = take('sound');
    const isBottom = r => r && r.label === 'Bottom screen';
    const bottomRows = rowsOf(disp).filter(isBottom);
    if (disp || perf || sound) sec(disp || perf || sound, { id: disp ? 'display' : perf ? 'perf' : 'sound', name: 'Display & sound', ic: 'display', lead: 'How everything looks and sounds, and how hard the graphics work.',
      alias: ['display', 'perf', 'performance', 'sound'],
      rows: [...rowsOf(disp).filter(r => !isBottom(r)), ...(perf ? [head('Performance'), ...rowsOf(perf)] : []), ...(sound ? [head('Sound'), ...rowsOf(sound)] : [])] });

    const pad = take('pad'), phone = take('phone');
    if (pad || bottomRows.length || phone) sec(pad || {}, { id: 'pad', name: 'Controls & screens', ic: 'pad', lead: 'Your controller, the bottom screen' + (phone ? ' and the phone companion.' : '.'), alias: ['pad', 'controller', 'bottom', 'phone'],
      rows: [...rowsOf(pad), ...(bottomRows.length ? [head('Bottom screen'), ...bottomRows] : []), ...(phone ? [head(phone.name), ...rowsOf(phone)] : [])] });

    const acct = take('acct'); if (acct) sec(acct, { name: 'Accounts', alias: ['acct', 'accounts'] });
    const sys = take('sys'); if (sys) sec(sys, { alias: ['sys', 'system', 'startup'] });

    for (const s of S) if (s && !used.has(s)) out.push(Object.assign(s, { g: '' }));
    return out;
  }
})();
