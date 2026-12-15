['keydown', 'keyup', 'pointerdown', 'click', 'wheel'].forEach(t => addEventListener(t, e => {
  const g = window.BS_INPUT_GATE; if (!g) return;
  let used = false; try { used = g(e); } catch {}
  if (used) { e.stopImmediatePropagation(); if (e.cancelable) e.preventDefault(); }
}, { capture: true, passive: false }));

(() => {
  const ric = window.requestIdleCallback; if (!ric) return;
  const busy = () => { try { return !!(window.BS_BUSY && window.BS_BUSY()); } catch { return false; } };
  const wrap = (cb, o, t0) => dl => { if (busy() && performance.now() - t0 < 15000) { setTimeout(() => ric.call(window, wrap(cb, o, t0), o), 250); return; } cb(dl); };
  window.requestIdleCallback = (cb, o) => ric.call(window, wrap(cb, o, performance.now()), o);
})();

window.Perf = (() => {
  const LEVELS = {

    high:     { pr: 1.25, aa: true,  shadows: true,  shadowSize: 1024, aniso: 8, dust: true,  themeFps: 60, blur: true,  halo: true,  inspectPr: 2 },
    balanced: { pr: 1,    aa: true,  shadows: true,  shadowSize: 1024,  aniso: 8, dust: true,  themeFps: 30, blur: true,  halo: true,  inspectPr: 1.5 },

    handheld: { pr: 1,    aa: true,  shadows: false, shadowSize: 512,  aniso: 8, dust: false, themeFps: 30, blur: false, halo: false, inspectPr: 1.34, glass: false },
    low:      { pr: .8,   aa: false, shadows: false, shadowSize: 512,  aniso: 8, dust: false, themeFps: 0,  blur: false, halo: false, inspectPr: 1 }
  };
  let pref = 'auto', gpu = '', guess = null;

  function detect() {

    if (guess && (!guess.noGl || performance.now() - guess.at < 60e3)) return guess;

    const os = (window.bsPlatform && window.bsPlatform.os) || (window.blackstone && window.blackstone.platform && window.blackstone.platform.os) || '';
    let tier = 'high', why = [];
    try {
      const c = document.createElement('canvas'), gl = c.getContext('webgl', { powerPreference: 'high-performance' }) || c.getContext('experimental-webgl');
      if (gl) { const ext = gl.getExtension('WEBGL_debug_renderer_info'); gpu = String(ext ? gl.getParameter(ext.UNMASKED_RENDERER_WEBGL) : gl.getParameter(gl.RENDERER) || ''); const lose = gl.getExtension('WEBGL_lose_context'); if (lose) lose.loseContext(); }
      else { tier = 'low'; why.push('no WebGL'); }
    } catch { tier = 'low'; why.push('no WebGL'); }
    const g = gpu.toLowerCase();
    if (/swiftshader|llvmpipe|softpipe|basic render|microsoft basic|software/.test(g)) { tier = 'low'; why.push('software rendering'); }
    else if (os === 'android' && tier !== 'low') { guess = { tier: 'handheld', why: 'Android handheld', gpu }; return guess; }
    else if (/vangogh|custom gpu 0(405|932)/.test(g)) { tier = 'balanced'; why.push('Steam Deck graphics'); }

    else if (/intel/.test(g) && !/iris|arc|\bxe\b/.test(g) && (/\bhd graphics\b/.test(g) || /uhd graphics 6(00|05|10)\b/.test(g))) { tier = 'low'; why.push('older Intel graphics'); }
    else if (/intel/.test(g) && !/iris|arc|\bxe\b/.test(g)) { tier = 'balanced'; why.push('Intel graphics'); }
    else if (/iris|radeon\(tm\) graphics|radeon graphics|vega \d+ graphics|radeon r[2-7]\b|geforce mx|mx\s?\d{3}|adreno|mali|apple m1(?! (pro|max|ultra))\b|\bxe\b/.test(g)) { tier = 'balanced'; why.push('integrated graphics'); }
    const cores = navigator.hardwareConcurrency || 4, mem = navigator.deviceMemory || 8, strong = tier === 'high' && !!gpu;
    const cap = t => { if (tier === 'high' || (tier === 'balanced' && t === 'low')) tier = t; };

    if (cores <= 2) { cap('low'); why.push(cores + ' cores'); } else if (cores <= 4 && !strong) { cap('balanced'); why.push(cores + ' cores'); }
    if (mem <= 2) { cap('low'); why.push(mem + ' GB memory'); } else if (mem <= 4 && !strong) { cap('balanced'); why.push(mem + ' GB memory'); }
    guess = { tier, why: why.join(', ') || 'dedicated graphics', gpu, noGl: why.includes('no WebGL'), at: performance.now() };
    return guess;
  }
  const level = () => pref === 'auto' ? detect().tier : (LEVELS[pref] ? pref : 'high');
  const get = () => ({ ...LEVELS[level()], level: level(), auto: pref === 'auto' });
  let applied = null;
  function apply() {
    const L = level(), b = document.body; if (!b) return; if (applied === pref + '|' + L) return; applied = pref + '|' + L;
    Object.keys(LEVELS).forEach(k => b.classList.toggle('perf-' + k, k === L));
    window.dispatchEvent(new CustomEvent('bs-perf', { detail: get() }));
  }
  function set(p) { pref = LEVELS[p] || p === 'auto' ? p : 'auto'; apply(); }
  return { set, get, detect, pref: () => pref, levels: Object.keys(LEVELS) };
})();
