let ctx = null, cv = null, W = 0, H = 0, dpr = 1, img = null, L = null;
const ease = t => 1 - Math.pow(1 - Math.max(0, Math.min(1, t)), 3);
const inOut = t => { t = Math.max(0, Math.min(1, t)); return t * t * (3 - 2 * t); };
function layout() {
  const maxW = Math.min(W * 0.42, 520);
  const maxH = Math.min(H * 0.68, 340);
  const s = Math.min(maxW / img.width, maxH / img.height, 1);
  const iw = img.width * s, ih = img.height * s;
  return { iw, ih, x: (W - iw) / 2, y: (H - ih) / 2 - H * 0.02 };
}
function draw(p) {
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.clearRect(0, 0, W, H);
  if (!img || !L) return;
  ctx.globalAlpha = 0.96;
  ctx.drawImage(img, L.x, L.y, L.iw, L.ih);
  if (p > 0 && p < 1) {
    const g = inOut(p);
    const cx = L.x - L.iw * 0.3 + g * L.iw * 1.6;
    const band = L.iw * 0.16;
    const gr = ctx.createLinearGradient(cx - band, 0, cx + band, 0);
    gr.addColorStop(0, 'rgba(255,255,255,0)');
    gr.addColorStop(0.5, 'rgba(255,255,255,0.55)');
    gr.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.save();
    ctx.globalCompositeOperation = 'source-atop';
    ctx.fillStyle = gr;
    ctx.fillRect(L.x - 10, L.y - 10, L.iw + 20, L.ih + 20);
    ctx.restore();
  }
  const l = ease(p);
  const lw = Math.min(200, W * 0.18) * (0.25 + 0.75 * (p >= 1 ? 1 : l));
  const ly = L.y + L.ih + Math.max(18, H * 0.04);
  const lg = ctx.createLinearGradient(W / 2 - lw / 2, 0, W / 2 + lw / 2, 0);
  lg.addColorStop(0, 'rgba(170,186,255,0)');
  lg.addColorStop(0.5, 'rgba(170,186,255,0.75)');
  lg.addColorStop(1, 'rgba(170,186,255,0)');
  ctx.globalAlpha = 1;
  ctx.fillStyle = lg;
  ctx.fillRect(W / 2 - lw / 2, ly, lw, 2);
}
const DUR = 1000;
let t0 = 0, last = 0, gaps = [];
function frame(now) {
  if (!t0) { t0 = now; last = now; }
  gaps.push(now - last);
  last = now;
  const p = (now - t0) / DUR;
  draw(Math.min(1, p));
  if (p < 1) requestAnimationFrame(frame);
  else {
    gaps.shift();
    const s = gaps.slice().sort((a, b) => a - b);
    postMessage({ done: true, frames: gaps.length, avg: Math.round(gaps.reduce((a, b) => a + b, 0) / Math.max(1, gaps.length) * 10) / 10, max: Math.round(s[s.length - 1] || 0), slow: gaps.filter(g => g > 25).length });
  }
}
onmessage = async e => {
  const d = e.data;
  if (d.play) { if (L) requestAnimationFrame(frame); else postMessage({ done: true, frames: 0 }); return; }
  cv = d.canvas; ctx = cv.getContext('2d'); W = d.w; H = d.h; dpr = d.dpr;
  cv.width = Math.round(W * dpr);
  cv.height = Math.round(H * dpr);
  try {
    const res = await fetch('../../assets/brand-logo.png');
    const blob = await res.blob();
    img = await createImageBitmap(blob);
  } catch (x) { img = null; }
  L = img ? layout() : null;
  if (L) {
    draw(0);
    requestAnimationFrame(() => postMessage({ ready: true }));
  } else {
    requestAnimationFrame(() => postMessage({ ready: false }));
  }
};
