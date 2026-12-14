

















(function () {
  const WIDE = { normal: 1440, large: 1280, larger: 1152, largest: 1024 };
  const NARROW = { auto: 1.15, normal: 1.3, large: 1.15, larger: 1.03, largest: .92 };
  let pref = 'auto', fs = 1;
  try { pref = localStorage.getItem('bs-textsize') || 'auto'; fs = Math.min(1.3, Math.max(1, +localStorage.getItem('bs-fontscale') || 1)); } catch {}
  if (!NARROW[pref]) pref = 'auto';


  function win() {
    const sw = screen.width || 0, sh = screen.height || 0, iw = innerWidth || 0, ih = innerHeight || 0;
    let w = sw, h = sh;
    if (sw && sh && iw && ih && sw > sh !== iw > ih) { w = sh; h = sw; }
    if (w && h && iw && ih && Math.abs((iw / ih) / (w / h) - 1) > .15) {
      const s = window.visualViewport && visualViewport.scale, e = s > 0 ? iw * s : 0;
      if (e >= 200 && e < w) { w = e; h = e * ih / iw; }
    }
    return { w, h };
  }
  function layoutW() {
    const d = win();
    if (!d.w || !d.h) return WIDE[pref] || 1280;
    if (d.w > d.h && d.w >= 600) {
      let w = WIDE[pref];
      if (!w) { const inches = Math.max(screen.width || 0, screen.height || 0) / 160;
        const base = inches >= 7 ? 1440 : 1280, k = Math.min(1.25, Math.max(1, inches > 2 ? 5.3 / inches : 1)) * fs;
        w = Math.max(1024, Math.min(1440, Math.round(base / k / 16) * 16)); }
      return w;
    }
    const k = NARROW[pref] / (pref === 'auto' ? fs : 1);
    return Math.max(360, Math.min(756, Math.round(d.w * k / 4) * 4));
  }
  function apply(w) {
    window.__bsLayoutW = w;
    const m = document.querySelector('meta[name="viewport"]');
    if (m && m.getAttribute('content') !== 'width=' + w + ',user-scalable=no') m.setAttribute('content', 'width=' + w + ',user-scalable=no');
    const r = document.documentElement;
    if (r) r.classList.toggle('bs-narrow', w <= 760);
  }
  try { apply(layoutW()); } catch (e) { window.__bsLayoutW = 1440; }
  let t = 0;
  const again = () => { clearTimeout(t); t = setTimeout(() => { try { const w = layoutW(); if (w !== window.__bsLayoutW) apply(w); } catch {} }, 180); };
  addEventListener('orientationchange', again);
  addEventListener('resize', again);
})();
(function () {
  if (window.__bsDprFixed) return; window.__bsDprFixed = true;
  const desc = Object.getOwnPropertyDescriptor(window, 'devicePixelRatio') || Object.getOwnPropertyDescriptor(Window.prototype, 'devicePixelRatio');
  const real = () => { try { return (desc && desc.get ? desc.get.call(window) : 0) || 1; } catch { return 1; } };
  window.__bsRealDpr = real;


  let kept = 0;
  function effective() {
    if (kept) return kept;
    const r = real(), sw = Math.max(screen.width || 0, screen.height || 0), iw = Math.max(innerWidth || 0, innerHeight || 0);
    if (!sw || !iw) return r;
    const e = r * sw / iw;
    return (kept = e > .5 && e < r ? Math.round(e * 1000) / 1000 : r);
  }
  const forget = () => { kept = 0; };
  addEventListener('resize', forget); addEventListener('orientationchange', forget); addEventListener('load', forget);
  try { Object.defineProperty(window, 'devicePixelRatio', { configurable: true, enumerable: true, get: effective, set() {} }); } catch {}
})();
