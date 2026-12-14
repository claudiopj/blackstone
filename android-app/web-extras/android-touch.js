
(() => {
  if (!window.bsPlatform || bsPlatform.os !== 'android') return;


  const EDGE = 40;
  const RECOGNISE = 16;
  const COMMIT = 90;
  const FLING_V = 0.6;
  const T = () => window.BS_TOUCH;

  let sw = null;
  let pz = null;
  let eat = false;
  let eatClickUntil = 0;
  let sw0 = 0;
  const down = new Set();


  let arrow = null, arrowHideT = 0;
  function arrowEl() {
    if (arrow) return arrow;
    arrow = document.createElement('div');
    arrow.id = 'bsBackSwipe';
    arrow.setAttribute('aria-hidden', 'true');
    arrow.innerHTML = '<i class="bbs-ready"></i><svg viewBox="0 0 24 24" width="26" height="26"><path d="M15 5l-7 7 7 7" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/></svg>';
    document.body.appendChild(arrow);
    return arrow;
  }
  const SIZE = 56;

  function arrowAt(side, p, y) {
    const a = arrowEl(), q = Math.min(1, p), over = Math.max(0, Math.min(.4, p - 1)) * 30;
    const inX = q * (SIZE + 22) + over, x = side === 'L' ? -SIZE + inX : innerWidth - inX;
    const yy = Math.max(8, Math.min(innerHeight - SIZE - 8, y - SIZE / 2));
    clearTimeout(arrowHideT);
    a.classList.remove('bbs-anim'); a.classList.add('live');
    a.classList.toggle('on', p >= 1);
    a.style.opacity = Math.min(1, p * 1.6).toFixed(3);
    a.style.transform = `translate3d(${x.toFixed(1)}px,${yy.toFixed(1)}px,0) scale(${(.55 + .45 * q).toFixed(3)})`;
    a.dataset.side = side;
  }
  function arrowRelease(side, y, committed) {
    if (!arrow) return;
    const a = arrow, yy = Math.max(8, Math.min(innerHeight - SIZE - 8, y - SIZE / 2));
    const x = committed ? (side === 'L' ? 70 : innerWidth - SIZE - 70) : (side === 'L' ? -SIZE : innerWidth);
    a.classList.add('bbs-anim');
    a.style.opacity = '0';
    a.style.transform = `translate3d(${x}px,${yy.toFixed(1)}px,0) scale(${committed ? 1.05 : .55})`;
    clearTimeout(arrowHideT);
    arrowHideT = setTimeout(() => { a.classList.remove('bbs-anim', 'on', 'live'); }, 260);
  }


  function sendBack() {
    if (T().back) return T().back();
    const t = document.activeElement || document.body, o = { key: 'Escape', code: 'Escape', keyCode: 27, which: 27, bubbles: true, cancelable: true };
    t.dispatchEvent(new KeyboardEvent('keydown', o));
    t.dispatchEvent(new KeyboardEvent('keyup', o));
  }


  function dragsSideways(el) {
    for (let n = el; n && n.nodeType === 1 && n !== document.body; n = n.parentElement) {
      if (n.matches('input,textarea,select,[contenteditable=""],[contenteditable="true"],.qm-vbar,[data-hswipe],[data-hold]')) return true;
      if (n.scrollWidth > n.clientWidth + 2) { const ox = getComputedStyle(n).overflowX; if (ox === 'auto' || ox === 'scroll') return true; }
    }
    return false;
  }


  const dist = (a, b) => Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY) || 1;
  const mid = (a, b) => [(a.clientX + b.clientX) / 2, (a.clientY + b.clientY) / 2];
  const pair = (list, ids) => { const out = []; for (const t of list) if (ids.includes(t.identifier)) out.push(t); return out.length === 2 ? out : null; };
  function pinchStart(e) {
    const tz = T() && T().zoom(); if (!tz) return false;
    const a = e.touches[0], b = e.touches[1];
    pz = { tz, ids: [a.identifier, b.identifier], d0: dist(a, b), m: mid(a, b), z0: tz.get ? tz.get() : 1, ref: dist(a, b), raf: 0, cur: null };
    return true;
  }
  function pinchApply() {
    const p = pz; if (!p) return; p.raf = 0; const c = p.cur; if (!c) return; p.cur = null;
    const tz = p.tz, [mx, my] = c.m, dmx = mx - p.m[0], dmy = my - p.m[1];
    if (tz.get) {
      const zOld = tz.get(); tz.set(p.z0 * c.d / p.d0); const r = tz.get() / zOld;
      if (tz.pan) {
        const [px, py] = tz.pan(), cx = innerWidth / 2, cy = innerHeight / 2;
        tz.setPan(mx - cx - (p.m[0] - cx - px) * r, my - cy - (p.m[1] - cy - py) * r);
      } else if (tz.panBy && (dmx || dmy)) tz.panBy(dmx, dmy);
    } else {
      while (c.d / p.ref >= tz.ratio) { tz.step(1); p.ref *= tz.ratio; }
      while (c.d / p.ref <= 1 / tz.ratio) { tz.step(-1); p.ref /= tz.ratio; }
      if (tz.panBy && (dmx || dmy)) tz.panBy(dmx, dmy);
    }
    p.m = c.m;
  }




  const TAP = 12, TAP_MS = 400, ROW_PX = 40;
  const stepPx = () => Math.max(40, innerWidth * .055);
  const FLICK = { min: .4, boost: 1.2, tau: 300 };
  const TURN = () => 270 / innerWidth;
  let mg = null, coast = null;
  function coastStop() { if (coast) { cancelAnimationFrame(coast.raf); coast = null; } }
  function mgApply() {
    const g = mg; if (!g) return; g.raf = 0;
    if (g.state === 'h') {
      const want = Math.trunc((g.x0 - g.x) / stepPx());
      for (let n = 0; g.done !== want && n < 3; n++) { const d = want > g.done ? 1 : -1; if (!g.m.step(d, 0)) break; g.done += d; }
      if (g.done !== want && !g.raf) g.raf = requestAnimationFrame(mgApply);
    } else if (g.state === 'turn' && (g.tx || g.ty)) { g.m.turn(g.tx * TURN(), -g.ty * TURN()); g.tx = g.ty = 0; }
  }

  function coastGo(m, v, rest) {
    coastStop();
    const c = coast = { v, acc: rest, t: performance.now(), raf: 0 };
    const tick = now => {
      if (coast !== c) return;

      m = T() && T().museum ? T().museum() : null; if (!m) { coast = null; return; }
      const dt = Math.min(50, now - c.t); c.t = now;
      c.acc += c.v * dt; c.v *= Math.exp(-dt / FLICK.tau);
      const sp = stepPx();
      while (Math.abs(c.acc) >= sp) { const d = c.acc > 0 ? 1 : -1; c.acc -= d * sp; if (!m.step(d, 0)) { coast = null; return; } }
      if (Math.abs(c.v) < .12) { coast = null; return; }
      c.raf = requestAnimationFrame(tick);
    };
    c.raf = requestAnimationFrame(tick);
  }
  function mgMove(f, ts) {
    const g = mg, x = f.clientX, y = f.clientY, dx = x - g.x0, dy = y - g.y0, dt = ts - g.lt;
    if (dt > 0) g.v = .6 * g.v + .4 * ((g.lx - x) / dt);
    if (g.state === 'turn') { g.tx += x - g.lx; g.ty += y - g.ly; }
    g.lx = x; g.ly = y; g.lt = ts; g.x = x; g.y = y;
    if (g.state === 'maybe') {
      if (Math.hypot(dx, dy) < TAP) return;
      if (g.held) { g.state = 'turn'; g.tx = dx; g.ty = dy; }
      else if (Math.abs(dx) > Math.abs(dy)) g.state = 'h';
      else g.state = 'v';
      eatClickUntil = performance.now() + 350;
    }
    if (g.state === 'v') {
      if (!g.rowDone && Math.abs(dy) >= ROW_PX && Math.abs(dy) > Math.abs(dx)) { g.rowDone = true; g.m.step(0, dy < 0 ? 1 : -1); }
      return;
    }
    if (!g.raf) g.raf = requestAnimationFrame(mgApply);
  }
  function mgEnd(f, ts, cancelled) {
    const g = mg; mg = null; if (g.raf) cancelAnimationFrame(g.raf);
    if (cancelled) { if (g.state === 'turn') g.m.release(); return; }
    if (g.state === 'maybe') { if (ts - g.t0 < TAP_MS) g.m.tap(f.clientX, f.clientY); return; }
    g.x = f.clientX; mgApply();
    if (g.state === 'turn') { g.m.release(); return; }
    if (g.state === 'h' && Math.abs(g.v) > FLICK.min && ts - g.lt < 80) coastGo(g.m, g.v * FLICK.boost, (g.x0 - g.x) - g.done * stepPx());
  }



  addEventListener('pointerdown', e => {
    if (e.pointerType !== 'touch') return;
    down.add(e.pointerId);

    if (eat || (down.size > 1 && T() && T().zoom())) e.stopImmediatePropagation();
  }, true);
  addEventListener('pointermove', e => { if (eat && e.pointerType === 'touch') e.stopImmediatePropagation(); }, true);
  const lift = e => { if (e.pointerType === 'touch') down.delete(e.pointerId); };
  addEventListener('pointerup', lift, true);
  addEventListener('pointercancel', lift, true);
  addEventListener('click', e => { if (performance.now() < eatClickUntil) { e.stopImmediatePropagation(); e.preventDefault(); } }, true);

  addEventListener('touchstart', e => {
    const n = e.touches.length, t = T();
    if (!t) return;
    if (n >= 2) {
      if (pz) return;
      if (mg) { if (mg.raf) cancelAnimationFrame(mg.raf); if (mg.state === 'turn') mg.m.release(); mg = null; }
      const wasBack = sw && sw.state === 'track';
      if (sw) { if (wasBack) arrowRelease(sw.side, sw.y, false); sw = null; }

      if (pinchStart(e)) { t.cancel(e.timeStamp - sw0 < 250); eat = true; }
      return;
    }
    if (n !== 1) return;
    eat = false; pz = null; mg = null; sw0 = e.timeStamp; coastStop();


    t.mark();


    if (!down.size) { sw = null; return; }
    const f = e.touches[0], x = f.clientX, scr = t.screen();
    if (scr === 'shelf') { sw = null; return; }
    const side = x <= EDGE ? 'L' : x >= innerWidth - EDGE ? 'R' : null;

    if (scr === 'museum' && !side && t.museum && !e.target.closest('button,a,input,select,textarea,[role=button],[data-hswipe]')) {
      const m = t.museum();
      if (m) { mg = { m, id: f.identifier, x0: x, y0: f.clientY, x, y: f.clientY, lx: x, ly: f.clientY, t0: e.timeStamp, lt: e.timeStamp, v: 0, state: 'maybe', held: m.held(), done: 0, tx: 0, ty: 0, raf: 0, rowDone: false }; sw = null; return; }
    }
    const plain = !side && !t.hswipe() && !dragsSideways(e.target);
    if (!side && !plain) { sw = null; return; }
    sw = { id: f.identifier, x0: x, y0: f.clientY, y: f.clientY, edge: side, side: side || 'R', state: 'maybe', lx: x, lt: e.timeStamp, v: 0 };
  }, { capture: true, passive: true });

  addEventListener('touchmove', e => {
    if (pz) {
      const two = pair(e.touches, pz.ids); if (!two) return;
      pz.cur = { d: dist(two[0], two[1]), m: mid(two[0], two[1]) };
      if (!pz.raf) pz.raf = requestAnimationFrame(pinchApply);
      return;
    }
    if (mg) { if (e.touches.length === 1 && e.touches[0].identifier === mg.id) mgMove(e.touches[0], e.timeStamp); return; }
    if (!sw || sw.state === 'no' || e.touches.length !== 1) return;
    const f = e.touches[0]; if (f.identifier !== sw.id) return;
    const dx = f.clientX - sw.x0, dy = f.clientY - sw.y0, inward = sw.edge === 'L' ? dx : -dx;
    const dt = e.timeStamp - sw.lt; if (dt > 0) sw.v = .6 * sw.v + .4 * ((sw.edge === 'L' ? 1 : -1) * (f.clientX - sw.lx) / dt);
    sw.lx = f.clientX; sw.lt = e.timeStamp; sw.y = f.clientY;
    if (sw.state === 'maybe') {
      if (Math.abs(dy) > 14 && Math.abs(dy) > Math.abs(dx)) { sw.state = 'no'; return; }
      if (inward < -10) { sw.state = 'no'; return; }
      const need = sw.edge ? RECOGNISE : RECOGNISE * 1.5, ratio = sw.edge ? 1.2 : 1.6;
      if (inward > need && inward > ratio * Math.abs(dy)) {

        if (T().screen() === 'shelf') { sw.state = 'no'; return; }
        sw.state = 'track'; eat = true; T().cancel(true);
      } else return;
    }
    arrowAt(sw.side, Math.max(0, inward - RECOGNISE * .5) / (COMMIT - RECOGNISE * .5), f.clientY);
  }, { capture: true, passive: true });

  function end(e, cancelled) {
    if (pz) {
      if (e.touches.length < 2) { if (pz.raf) cancelAnimationFrame(pz.raf); pinchApply(); pz = null; eatClickUntil = performance.now() + 350; }
      if (!e.touches.length) eat = false;
      return;
    }
    if (mg) { for (const c of e.changedTouches) if (c.identifier === mg.id) { mgEnd(c, e.timeStamp, cancelled); break; } if (!e.touches.length) eat = false; return; }
    if (!sw) { if (!e.touches.length) eat = false; return; }
    let f = null; for (const c of e.changedTouches) if (c.identifier === sw.id) f = c;
    if (!f) return;
    if (sw.state === 'track') {
      const inward = sw.edge === 'L' ? f.clientX - sw.x0 : sw.x0 - f.clientX;
      const go = !cancelled && (inward >= COMMIT || (inward >= COMMIT / 2 && sw.v >= FLING_V));
      arrowRelease(sw.side, sw.y, go);
      eatClickUntil = performance.now() + 350;
      if (go && T().screen() !== 'shelf') sendBack();
    }
    sw = null;
    if (!e.touches.length) eat = false;
  }


  addEventListener('touchend', e => { end(e, false); if (!e.touches.length) down.clear(); }, { capture: true, passive: true });





  let vs = null;
  addEventListener('touchstart', e => {
    vs = null; if (e.touches.length !== 1 || pz) return; const f = e.touches[0], t = T(); if (!t || !t.details) return;
    const scr = t.screen(); if (scr !== 'shelf' && scr !== 'details') return;
    if (e.target.closest && e.target.closest('.hints,.tabs,#tabs,.hud-top,input,textarea,[data-hswipe],[data-hold]')) return;
    vs = { id: f.identifier, x: f.clientX, y: f.clientY, t: e.timeStamp, scr };
  }, { capture: true, passive: true });
  addEventListener('touchmove', e => { if (vs && (e.touches.length !== 1 || pz)) vs = null; }, { capture: true, passive: true });
  addEventListener('touchend', e => {
    const v = vs; vs = null; if (!v || e.touches.length) return; const f = [...e.changedTouches].find(x => x.identifier === v.id); if (!f) return;
    const dx = f.clientX - v.x, dy = f.clientY - v.y, dt = e.timeStamp - v.t;
    if (dt > 500 || Math.abs(dy) < 90 || Math.abs(dx) > Math.abs(dy) * .6) return;
    const t = T(); if (!t || !t.details) return;
    if (v.scr === 'shelf' && dy < 0) t.details(true); else if (v.scr === 'details' && dy > 0) t.details(false);
  }, { capture: true, passive: true });
  addEventListener('touchcancel', e => { end(e, true); if (!e.touches.length) down.clear(); }, { capture: true, passive: true });








  const TAP_SLOP = 12, TAP_LONG = 450, TAP_WAIT = 140, LATE = 700;
  let tp = null, afterDrag = false, waitTap = null, synthAt = 0, synthX = 0, synthY = 0;
  addEventListener('touchstart', e => {
    if (e.touches.length !== 1) { if (tp) afterDrag = true; tp = null; return; }
    const f = e.touches[0];
    tp = { id: f.identifier, x: f.clientX, y: f.clientY, t: e.timeStamp, el: e.target, moved: false, armed: afterDrag, skip: !!mg || !down.size };
  }, { capture: true, passive: true });
  addEventListener('touchmove', e => {
    if (!tp || tp.moved) return;
    for (const c of e.changedTouches) if (c.identifier === tp.id && Math.hypot(c.clientX - tp.x, c.clientY - tp.y) > TAP_SLOP) { tp.moved = true; afterDrag = true; }
  }, { capture: true, passive: true });
  addEventListener('touchend', e => {
    const t = tp; if (!t || e.touches.length) return; tp = null;
    if (t.moved) { afterDrag = true; return; }
    afterDrag = false;
    if (!t.armed || t.skip || e.timeStamp - t.t > TAP_LONG || performance.now() < eatClickUntil) return;
    const w = waitTap = { ...t, got: false };
    setTimeout(() => {
      if (waitTap !== w) return; waitTap = null;
      if (w.got || w.el.isConnected === false || performance.now() < eatClickUntil) return;
      const el = document.elementFromPoint(w.x, w.y);
      if (!el || !(el === w.el || w.el.contains(el) || el.contains(w.el))) return;
      synthAt = performance.now(); synthX = w.x; synthY = w.y;
      const f = el.closest('button,a[href],input,select,textarea,[tabindex]'); if (f && f.focus) { try { f.focus({ preventScroll: true }); } catch {} }
      el.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true, composed: true, view: window, detail: 1, button: 0, clientX: w.x, clientY: w.y }));
    }, TAP_WAIT);
  }, { capture: true, passive: true });
  addEventListener('touchcancel', () => { tp = null; }, { capture: true, passive: true });

  const tapSeen = e => {
    if (waitTap) { waitTap.got = true; return; }

    if (e.isTrusted && synthAt && performance.now() - synthAt < LATE && Math.abs(e.clientX - synthX) < 24 && Math.abs(e.clientY - synthY) < 24) { if (e.type === 'click') synthAt = 0; e.stopImmediatePropagation(); e.preventDefault(); }
  };
  addEventListener('mousedown', tapSeen, true); addEventListener('click', tapSeen, true);
  window.BS_TAPFIX = { wait: TAP_WAIT };



  let tipDone = false; try { tipDone = localStorage.getItem('bs:touchTip') === '1'; } catch {}
  if (!tipDone) {
    const first = () => {
      removeEventListener('touchstart', first, true); tipDone = true;
      const say = n => { const S = window.Shelf; if (!S || !S.getMode || !S.toast) return;
        if ((window.BS_BUSY && BS_BUSY()) || S.getMode() !== 'browse') { if (n < 20) setTimeout(() => say(n + 1), 1500); return; }
        try { localStorage.setItem('bs:touchTip', '1'); } catch {}
        S.toast('Touch: double-tap a case to pick it up · swipe up for Details · swipe in from an edge to go back'); };
      setTimeout(() => say(0), 2500);
    };
    addEventListener('touchstart', first, { capture: true, passive: true });
  }
})();
