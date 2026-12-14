(function () {
  const src = (window.blackstone && window.blackstone.platform) || { os: 'web', caps: {} };
  const os = String(src.os || 'web');
  const caps = Object.freeze(Object.assign({}, src.caps));

  const PAGE_NEEDS = { pc: 'steam', apps: 'steam', custom: 'steam', phone: 'companionServer' } ;
  const ROW_NEEDS = { 'Start Blackstone with Windows': 'autostart', 'Start Blackstone at login': 'autostart', 'App folder': 'folders', 'Restore emulator settings': 'emuSettings', 'Home menu': 'homeMenu', 'Home menu layout': 'homeMenu', 'Hide the taskbar during games': 'winMode' , 'Hide the taskbar while games start and close': 'winMode' ,'Seamless play': 'winMode', 'Screen mode': 'winMode'  };
  const okRow = r => !(r && typeof r === 'object' && ROW_NEEDS[r.label] && !caps[ROW_NEEDS[r.label]]);
  const pruneRows = rows => Array.isArray(rows) ? rows.filter(okRow).map(r => {
    if (r && typeof r === 'object') for (const k of Object.keys(r)) if (Array.isArray(r[k]) && r[k].some(x => x && typeof x === 'object' && 'label' in x)) r[k] = pruneRows(r[k]);
    return r; }) : rows;
  const filterSections0 = list => (list || []).filter(s => !(s && PAGE_NEEDS[s.id] && !caps[PAGE_NEEDS[s.id]])).map(s => (s && Array.isArray(s.rows) ? Object.assign(s, { rows: pruneRows(s.rows) }) : s));

  const filterSections = (list, helpers) => { const out = filterSections0(list);

    if (typeof window.BS_SETTINGS_PATCH !== 'function' || os !== 'android') return out;
    try { return window.BS_SETTINGS_PATCH(out, helpers || {}) || out; } catch (e) { console.error('settings patch', e); return out; } };
  window.bsPlatform = Object.freeze({ os, caps, has: k => !!caps[k], filterSections });
  const root = document.documentElement, missing = Object.keys(caps).filter(k => !caps[k]);
  root.classList.add('platform-' + os);
  for (const k of missing) root.classList.add('no-' + k);
  if (missing.length) {
    const st = document.createElement('style');
    st.textContent = missing.map(k => `[data-needs~="${k}"]`).join(',') + '{display:none!important}';
    document.head.appendChild(st);
  }
})();
