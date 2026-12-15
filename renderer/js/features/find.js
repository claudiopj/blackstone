'use strict';
(() => {
  const B = () => (window.Shelf && Shelf._find) || null;
  const ANDROID = () => !!(window.bsPlatform && bsPlatform.os === 'android');
  const LINUX = () => !!((window.bsPlatform && bsPlatform.os === 'linux') || (window.blackstone && blackstone.platform && blackstone.platform.os === 'linux'));
  const S = { open: false, pad: false, zone: 'keys', kr: 0, kc: 0, sel: 0, q: '', list: null, res: [], total: 0, rows: new Map(), prev: null, rep: {}, eat: '', ptrAt: -1e9, gen: 0,
    folT: 0, here: null, from: null, moved: false, eatClick: -1e9 };
  const E = {};
  let el = null;
  const $ = (t, c, p) => { const e = document.createElement(t); if (c) e.className = c; if (p) p.append(e); return e; };
  const MAX = 40, RECENT = 12;
  const I_FIND = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><circle cx="11" cy="11" r="6.5"/><path d="M16 16l4.5 4.5"/></svg>';
  const I_X = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg>';
  const I_BACK = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 6h10a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H9l-6-6z"/><path d="M12 10l4 4M16 10l-4 4"/></svg>';

  const GRID = ['ABCDEFGH', 'IJKLMNOP', 'QRSTUVWX', 'YZ012345'].map(r => [...r]);
  const LAST = ['6', '7', '8', '9', 'space', 'space', 'back', 'clear'];
  const keyAt = (r, c) => (r < GRID.length ? GRID[r][c] : LAST[c]);
  const ROWS = GRID.length + 1, COLS = 8;

  function build() {
    if (el) return el;
    el = $('div', 'fg'); el.id = 'bsFind'; el.setAttribute('role', 'dialog'); el.setAttribute('aria-label', 'Find a game'); el.setAttribute('aria-hidden', 'true');
    const box = $('div', 'fg-box', el), head = $('div', 'fg-head', box);
    $('div', 'fg-title', head).textContent = 'Find a game';
    E.count = $('div', 'fg-count', head);
    E.x = $('button', 'fg-x', head); E.x.type = 'button'; E.x.setAttribute('aria-label', 'Close'); E.x.title = 'Close (Esc)'; E.x.innerHTML = I_X;
    const main = $('div', 'fg-main', box), side = $('div', 'fg-side', main);
    E.field = $('div', 'fg-field', side); E.field.innerHTML = I_FIND;
    E.in = $('input', 'fg-in', E.field); E.in.type = 'text'; E.in.placeholder = 'Type a title'; E.in.maxLength = 60; E.in.autocomplete = 'off'; E.in.spellcheck = false;
    E.in.setAttribute('autocapitalize', 'off'); E.in.setAttribute('autocorrect', 'off'); E.in.setAttribute('enterkeyhint', 'search'); E.in.setAttribute('aria-label', 'Game title');
    E.clr = $('button', 'fg-clr', E.field); E.clr.type = 'button'; E.clr.setAttribute('aria-label', 'Clear'); E.clr.innerHTML = I_X; E.clr.hidden = true;
    E.keys = $('div', 'fg-keys', side); E.keys.setAttribute('aria-hidden', 'true'); E.key = {};
    const key = (k, r, c) => { const b = $('button', 'fg-key', E.keys); b.type = 'button'; b.tabIndex = -1; b.dataset.k = k; b.dataset.r = r; b.dataset.c = c; E.key[k] = b; return b; };
    GRID.forEach((row, r) => row.forEach((k, c) => { key(k, r, c).textContent = k; }));
    LAST.forEach((k, c) => { if (E.key[k]) return; const b = key(k, GRID.length, c);
      if (k === 'space') { b.classList.add('wide'); b.textContent = 'Space'; } else if (k === 'back') { b.innerHTML = I_BACK; b.title = 'Delete'; } else if (k === 'clear') { b.classList.add('word'); b.textContent = 'Clear'; } else b.textContent = k; });
    const res = $('div', 'fg-res', main);
    E.cap = $('div', 'fg-cap', res); E.list = $('div', 'fg-list', res); E.empty = $('div', 'fg-empty', res);
    E.hints = $('div', 'fg-hints', box);

    el.addEventListener('click', e => {
      const t = e.target; if (!t || !t.closest) return;
      const row = t.closest('.fg-row'); if (row) { choose(+row.dataset.i); return; }
      const k = t.closest('.fg-key'); if (k) { S.zone = 'keys'; S.kr = +k.dataset.r; S.kc = +k.dataset.c; type(k.dataset.k); paintKeys(); paintSel(); hints(); return; }
      if (t.closest('.fg-x')) { close(); return; }
      if (t.closest('.fg-clr')) { setQ(''); if (!S.pad) focusIn(); return; }
      if (t.closest('.fg-field')) focusIn();
    });

    E.keys.addEventListener('pointerdown', e => e.preventDefault());
    E.in.addEventListener('input', () => { S.q = E.in.value; update(); });

    E.in.addEventListener('focus', () => { if (S.open && S.pad) setPad(false); });
    document.body.appendChild(el); return el;
  }

  const norm = s => String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/&/g, ' and ').replace(/[^\p{L}\p{N}]+/gu, ' ').trim();
  function search(q) {
    const L = S.list || [], n = norm(q);
    if (!n) { const r = L.filter(g => g.last > 0).sort((a, b) => b.last - a.last).slice(0, RECENT); S.total = r.length; return r; }
    const c = n.replace(/ /g, ''), toks = n.split(' '), out = [];
    for (const g of L) {
      const t = g.n; let r = -1;
      if (t === n) r = 0; else if (t.startsWith(n)) r = 1; else if ((' ' + t).includes(' ' + n)) r = 2; else if (t.includes(n)) r = 3;
      else if (g.c.startsWith(c)) r = 1; else if (g.c.includes(c)) r = 3;
      else if (toks.length > 1 && toks.every(k => (' ' + t).includes(' ' + k))) r = 4;
      else if (toks.length > 1 && toks.every(k => t.includes(k))) r = 5;
      if (r >= 0) out.push({ g, r });
    }
    out.sort((a, b) => a.r - b.r || (a.g.hidden ? 1 : 0) - (b.g.hidden ? 1 : 0) || (a.g.n < b.g.n ? -1 : a.g.n > b.g.n ? 1 : 0) || (a.g.sys < b.g.sys ? -1 : 1));
    S.total = out.length; return out.slice(0, MAX).map(x => x.g);
  }

  function load(gen) {
    const run = n => {
      if (!S.open || S.gen !== gen) return;
      if (window.BS_BUSY && BS_BUSY() && n < 20) { setTimeout(() => run(n + 1), 50); return; }
      let L = []; try { L = B().games() || []; } catch {}
      for (const g of L) { g.n = norm(g.title); g.c = g.n.replace(/ /g, ''); }
      const on = L.filter(g => !g.hidden).length, hid = L.length - on;
      S.list = L; E.count.textContent = L.length ? on + (on === 1 ? ' game' : ' games') + ' on your shelves' + (hid ? ` · ${hid} hidden` : '') : '';
      update();
    };
    run(0);
  }

  function row(g) {
    const b = $('button', 'fg-row'); b.type = 'button'; b.tabIndex = -1;
    const th = $('span', 'fg-th', b); th.style.setProperty('--h', String(Number.isFinite(+g.hue) ? +g.hue : 220)); th.textContent = (g.title.trim()[0] || '?').toUpperCase();
    if (g.art) { let u = ''; try { u = B().thumb(g.art) || g.art; } catch { u = g.art; }

      const im = new Image(); im.decoding = 'async'; im.loading = 'lazy'; im.alt = ''; im.draggable = false;
      im.onload = () => { th.classList.add('has'); }; im.onerror = () => { im.remove(); }; im.src = u; th.append(im); }
    $('span', 'fg-t', b).textContent = g.title; $('span', 'fg-s', b).textContent = g.hidden ? g.sys + ' · Hidden: choose to unhide' : g.sys;
    if (g.hidden) b.classList.add('hid');
    return b;
  }
  function render() {
    const out = [];
    S.res.forEach((g, i) => { let r = S.rows.get(g.id); if (!r) { r = row(g); S.rows.set(g.id, r); } r.dataset.i = i; out.push(r); });
    E.list.replaceChildren(...out); E.list.scrollTop = 0; E.list.scrollLeft = 0;
    const typed = !!norm(S.q), n = S.res.length;
    E.cap.textContent = !S.list ? '' : !typed ? (n ? 'Recently played' : '') : !n ? '' : S.total > n ? `The first ${n} of ${S.total} matches` : n === 1 ? '1 game' : n + ' games';
    E.empty.textContent = !S.list ? '' : n ? '' : typed ? `Nothing called “${S.q.trim()}” on your shelves.` : S.list.length ? 'Type a few letters of a title. Every shelf is searched.' : 'There are no games on your shelves yet.';
    E.empty.hidden = !!n || !S.list; E.clr.hidden = !S.q;
    paintSel();
  }
  function update() { S.res = S.list ? search(S.q) : []; S.sel = 0; if (S.zone === 'list' && !S.res.length) S.zone = 'keys'; render(); paintKeys(); hints(); ctx(); if (norm(S.q)) followSoon(); }

  const ctx = () => { try { if (window.Shelf && Shelf._ctxSoon) Shelf._ctxSoon(); } catch {} };
  function setQ(q) { S.q = String(q).slice(0, 60); if (E.in.value !== S.q) E.in.value = S.q; update(); }
  function paintSel(show) {
    const on = !S.pad || S.zone === 'list' || S.bottomKb, kids = E.list.children;
    for (let i = 0; i < kids.length; i++) kids[i].classList.toggle('cur', on && i === S.sel);
    if (show && kids[S.sel]) kids[S.sel].scrollIntoView({ block: 'nearest' });
  }
  function paintKeys() {
    const k = S.pad && S.zone === 'keys' ? keyAt(S.kr, S.kc) : '';
    if (E.kcur && E.kcur !== E.key[k]) E.kcur.classList.remove('cur');
    E.kcur = k ? E.key[k] : null; if (E.kcur) E.kcur.classList.add('cur');
  }
  const snd = (n, o) => { try { B().snd(n, o); } catch {} };
  const focusIn = () => { try { E.in.focus({ preventScroll: true }); } catch {} };

  function listMove(d) { const n = S.res.length; if (!n) return; const i = Math.max(0, Math.min(n - 1, S.sel + d)); if (i === S.sel) return; S.sel = i; paintSel(true); snd('tick', { dir: d > 0 ? 1 : -1 }); followSoon(); }
  function setZone(z) { if (z === 'list' && !S.res.length) return; if (S.zone === z) return; S.zone = z; paintKeys(); paintSel(true); hints(); snd('tick', { dir: z === 'list' ? 1 : -1 }); }
  function move(dx, dy) {
    if (S.zone === 'list') { if (dy) listMove(dy); else if (dx < 0) setZone('keys'); return; }
    const r = S.kr + dy; let c = S.kc + dx;
    if (r < 0 || r >= ROWS) return;
    if (dx && r === ROWS - 1 && c >= 0 && c < COLS && keyAt(r, c) === keyAt(r, S.kc)) c += dx;
    if (c >= COLS) { setZone('list'); return; }
    if (c < 0) return;
    S.kr = r; S.kc = c; paintKeys(); snd('tick', { dir: dx + dy > 0 ? 1 : -1 });
  }
  function type(k) {
    let q = S.q;
    if (k === 'back') q = q.slice(0, -1); else if (k === 'clear') q = '';
    else if (k === 'space') { if (q && !q.endsWith(' ')) q += ' '; }
    else q += !q || q.endsWith(' ') ? k : k.toLowerCase();
    if (q === S.q) return; setQ(q); snd('tick', { dir: k === 'back' || k === 'clear' ? -1 : 1 });
  }
  function act() { if (S.zone === 'list') choose(S.sel); else type(keyAt(S.kr, S.kc)); }
  function setPad(on, zone) {
    S.pad = !!on; el.classList.toggle('pad', S.pad);
    if (S.pad) { S.zone = zone || 'keys'; if (S.zone === 'list' && !S.res.length) S.zone = 'keys'; if (document.activeElement === E.in) E.in.blur(); } else focusIn();
    paintKeys(); paintSel(); hints();
  }
  function hints() {
    const b = B(); if (!b || !el) return; let rows = [];
    const cap = t => `<span class="fg-kc">${t}</span>`, G = k => { try { return b.glyph(k); } catch { return cap(k); } };

    if (S.bottomKb) { if (S.padSeen || b.pad()) rows = [[G('↔'), 'Choose'], [G('x'), 'Go to game'], [G('o'), 'Close']]; }
    else if (S.pad) rows = [[G('x'), S.zone === 'list' ? 'Go to game' : 'Type'], [G('sq'), 'Delete'], [G('tri'), 'Space'], [G('L1') + G('R1'), 'Letters · Results'], [G('o'), 'Close']];
    else if (!ANDROID()) rows = [[cap('↑') + cap('↓'), 'Choose'], [cap('Enter'), 'Go to game'], [cap('Esc'), 'Close']];
    const h = rows.map(([k, l]) => `<span class="fg-hint"><span class="fg-hk">${k}</span>${l}</span>`).join('');
    if (E.hints._h !== h) { E.hints._h = h; E.hints.innerHTML = h; }
  }

  function followSoon() { if (!S.open || !S.bottomKb) return; clearTimeout(S.folT); S.folT = setTimeout(follow, 300); }
  function follow() {
    S.folT = 0; if (!S.open || !S.bottomKb) return;
    if (window.BS_SLIDING && BS_SLIDING()) { S.folT = setTimeout(follow, 120); return; }
    const g = S.res[S.sel]; if (!g) return;

    if (!S.here) { let f = null, c = null, now = null; try { f = Shelf.artFocus(true); c = (Shelf.bottomShelves() || []).find(s => s.cur); now = Shelf._lib.cur(); } catch {}
      S.here = { ids: new Set(((f && f.ids) || []).map(String)), name: c && f && c.id === String(f.sys) ? c.name : null }; S.from = now ? now.id : null; }
    if (!S.here.name || g.sys !== S.here.name || !S.here.ids.has(String(g.id))) return;
    try { Shelf.setMode('browse'); if (quietGo(g.id)) S.moved = true; } finally { try { if (S.open) Shelf.setMode('find'); } catch {} }
  }

  function quietGo(id) { const so = window.Sound, P = so && so.play; let ok = false; try { if (P) so.play = () => {}; ok = !!B().go(id); } catch (e) { console.warn('find', e); } finally { if (P) so.play = P; } return ok; }

  function open(how) {
    const b = B(); if (S.open || !b) return false;
    try { if (!b.can() || (window.BS_STUDIO && BS_STUDIO.isOpen && BS_STUDIO.isOpen())) return false; } catch { return false; }
    build();

    const ptr = performance.now() - S.ptrAt < 900, deckTouch = ptr && S.ptrType === 'touch' && LINUX();

    let bottomKb = false; try { const bs = ANDROID() && window.blackstone && blackstone.bottomScreen; const st = bs && bs.status(); bottomKb = !!(st && st.available && st.enabled); } catch {}
    S.bottomKb = bottomKb;
    const pad = !bottomKb && (how === 'pad' || deckTouch || (how !== 'kbd' && !ptr && !!b.pad()));
    Shelf.setMode('find');
    clearTimeout(S.folT);
    Object.assign(S, { open: true, pad, zone: 'keys', kr: 0, kc: 0, sel: 0, q: '', list: null, res: [], total: 0, prev: null, rep: {}, gen: S.gen + 1, folT: 0, here: null, from: null, moved: false, padSeen: false });
    S.rows.clear(); E.in.value = ''; E.count.textContent = '';
    el.classList.toggle('pad', pad); el.classList.toggle('bottomkb', bottomKb); el.classList.add('on'); el.setAttribute('aria-hidden', 'false');
    if (bottomKb) document.body.classList.add('find-slim');
    E.in.placeholder = bottomKb ? 'Type on the bottom screen' : 'Type a title';
    render(); paintKeys(); hints();
    if (!pad && !bottomKb) focusIn();
    snd('panel'); load(S.gen);
    return true;
  }

  function close(quiet, stay) {
    if (!S.open) return; S.open = false; S.gen++;
    clearTimeout(S.folT); S.folT = 0;
    el.classList.remove('on'); el.setAttribute('aria-hidden', 'true'); document.body.classList.remove('find-slim');
    if (document.activeElement === E.in) E.in.blur();
    try { if (Shelf.getMode() === 'find') Shelf.setMode('browse'); Shelf._wake(); } catch {}
    if (S.moved && !stay && S.from != null) quietGo(S.from);
    S.moved = false;
    if (!quiet) snd('back');
    ctx();
  }
  function choose(i) {
    const g = S.res[i]; if (!g) return;
    close(true, true);
    if (g.hidden && B().unhide) { Promise.resolve(B().unhide(g.id)).then(ok => { snd(ok ? 'open' : 'error'); try { Shelf.toast(ok ? `${g.title} is back on the shelf` : `Couldn’t unhide ${g.title}`); } catch {} }).catch(e => console.warn('find', e)); return; }
    let ok = false; try { ok = B().go(g.id); } catch (e) { console.warn('find', e); }
    if (ok) snd('open'); else { try { let busy = false; try { busy = !B().can(); } catch {} Shelf.toast(busy ? 'One moment: the shelf is still changing. Try again' : `${g.title} isn’t on the shelf right now`); } catch {} }
  }

  function pad(gp, t) {
    if (!S.open || !gp) return;
    const P = i => !!(gp.buttons[i] && gp.buttons[i].pressed), ax = gp.axes || [];
    const now = { a: P(0), b: P(1), x: P(2), y: P(3), lb: P(4), rb: P(5), u: P(12) || ax[1] < -.6, d: P(13) || ax[1] > .6, l: P(14) || ax[0] < -.6, r: P(15) || ax[0] > .6 };
    const was = S.prev; S.prev = now; if (!was) return;
    const edge = k => now[k] && !was[k];

    const rep = k => { if (!now[k]) { S.rep[k] = 0; return false; } if (!was[k]) { S.rep[k] = t + 380; return true; } if (S.rep[k] && t > S.rep[k]) { S.rep[k] = t + 95; return true; } return false; };
    if (edge('b')) { close(); return; }

    if (S.bottomKb) {
      if (!S.padSeen) { for (const k in now) if (edge(k)) { S.padSeen = true; hints(); break; } }
      const back = rep('u') | rep('l'), fwd = rep('d') | rep('r');
      if (back) listMove(-1); else if (fwd) listMove(1); if (edge('a')) choose(S.sel); if (rep('x')) type('back'); return; }

    if (!S.pad) { let any = false; for (const k in now) if (edge(k)) any = true; if (!any) return; setPad(true, S.q && S.res.length ? 'list' : 'keys'); if (S.zone === 'keys') return; }
    if (rep('u')) move(0, -1); else if (rep('d')) move(0, 1); else if (rep('l')) move(-1, 0); else if (rep('r')) move(1, 0);
    if (edge('a')) { act(); if (!S.open) return; }
    if (rep('x')) type('back'); if (edge('y')) type('space');
    if (edge('lb')) setZone('keys'); else if (edge('rb')) setZone('list');
  }

  const typing = t => !!(t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA' || t.tagName === 'SELECT' || t.isContentEditable));
  addEventListener('keydown', e => {
    const k = e.key;

    if (S.eat) { if (k === S.eat && e.repeat) { e.preventDefault(); e.stopImmediatePropagation(); return; } S.eat = ''; }
    if (window.BS_TOUR && BS_TOUR.on()) return;
    if (!S.open) {
      const slash = k === '/' && !e.ctrlKey && !e.altKey && !e.metaKey, ctrlF = (e.ctrlKey || e.metaKey) && !e.altKey && !e.shiftKey && (k === 'f' || k === 'F');
      if (!slash && !ctrlF) return;
      if (typing(e.target) || !window.Shelf || !Shelf.getMode || Shelf.getMode() !== 'browse' || (Shelf.quickMenuOpen && Shelf.quickMenuOpen())) return;
      e.preventDefault(); e.stopImmediatePropagation(); if (!e.repeat) open('kbd');
      return;
    }
    if (k === 'F11' || k === 'F12' || (e.ctrlKey && e.shiftKey && (k === 'I' || k === 'i'))) return;
    e.stopImmediatePropagation();
    if (k === 'Escape') { e.preventDefault(); if (!e.repeat) { S.eat = k; close(); } return; }
    if (k === 'Enter') { e.preventDefault(); if (e.repeat || e.isComposing) return; S.eat = k; if (S.pad) act(); else choose(S.sel); return; }
    if (k === 'ArrowDown' || k === 'ArrowUp') { e.preventDefault(); const d = k === 'ArrowDown' ? 1 : -1; if (S.pad) move(0, d); else listMove(d); return; }
    if (k === 'PageDown' || k === 'PageUp') { e.preventDefault(); if (!S.pad || S.zone === 'list') listMove(k === 'PageDown' ? 5 : -5); return; }
    if (k === 'ArrowLeft' || k === 'ArrowRight') { if (S.pad) { e.preventDefault(); move(k === 'ArrowRight' ? 1 : -1, 0); } else if (S.bottomKb && document.activeElement !== E.in) { e.preventDefault(); listMove(k === 'ArrowRight' ? 1 : -1); } return; }
    if (k === 'Tab') { e.preventDefault(); if (S.pad) setZone(S.zone === 'keys' ? 'list' : 'keys'); return; }
    if ((e.ctrlKey || e.metaKey) && (k === 'f' || k === 'F')) { e.preventDefault(); if (S.pad) setPad(false); else focusIn(); E.in.select(); return; }

    if (S.pad) setPad(false); else if (document.activeElement !== E.in) focusIn();
  }, true);
  addEventListener('keyup', e => { if (S.open && !(window.BS_TOUR && BS_TOUR.on())) e.stopImmediatePropagation(); }, true);

  addEventListener('pointerdown', e => { S.ptrAt = performance.now(); S.ptrType = e.pointerType || ''; }, { capture: true, passive: true });

  addEventListener('pointerdown', e => {
    if (!S.open || !S.bottomKb || !el || (window.BS_TOUR && BS_TOUR.on())) return;
    const t = e.target; if (!t || el.contains(t) || (t.closest && t.closest('#toast'))) return;
    e.stopImmediatePropagation(); S.eatClick = performance.now(); close();
  }, true);
  addEventListener('click', e => { if (performance.now() - S.eatClick < 700) { S.eatClick = -1e9; e.stopImmediatePropagation(); e.preventDefault(); } }, true);

  function ready() {
    const b = document.getElementById('findBtn');
    if (b) b.addEventListener('click', e => { e.stopPropagation(); if (S.open) close(); else open('ptr'); });
    const warm = () => { try { build(); } catch {} };
    if (window.requestIdleCallback) requestIdleCallback(warm, { timeout: 10000 }); else setTimeout(warm, 4000);
  }
  if (document.readyState === 'loading') addEventListener('DOMContentLoaded', ready, { once: true }); else ready();

  function remote(k, v) {
    if (!S.open) return false;
    if (S.pad) { S.pad = false; el.classList.remove('pad'); paintKeys(); paintSel(); hints(); }
    if (document.activeElement === E.in) E.in.blur();
    if (k === 'k') { const ch = String(v == null ? '' : v).slice(0, 1); if (!/^[\p{L}\p{N}]$/u.test(ch)) return false; type(ch.toUpperCase()); }
    else if (k === 'back' || k === 'space' || k === 'clear') type(k);
    else if (k === 'pick') choose(Math.max(0, +v | 0));
    else if (k === 'close') close();
    else return false;
    return true;
  }
  window.BS_FIND = { isOpen: () => S.open, open, close: () => close(), pad, remote, top: n => S.res.slice(0, n).map((g, i) => ({ i, title: g.title, sys: g.sys })),
    _st: () => ({ open: S.open, pad: S.pad, zone: S.zone, q: S.q, sel: S.sel, key: keyAt(S.kr, S.kc), total: S.total, loaded: !!S.list, res: S.res.map(g => g.title + ' · ' + g.sys) }) };
})();
