/* Katchin' Kittens - keyboard, gamepads and touch, turned into { mx, jump, dash } for each player at this screen. */
(function () {
  const KK = window.KK, I = KK.Input = { touch: matchMedia('(pointer: coarse)').matches, zones: [], onpause: null, players: 1 }, keys = {}, tap = {}; const clamp = KK.clamp;
  const SETS = [{ l: ['KeyA'], r: ['KeyD'], j: ['KeyW', 'Space'], d: ['KeyS', 'ShiftLeft'] }, { l: ['ArrowLeft'], r: ['ArrowRight'], j: ['ArrowUp'], d: ['ArrowDown', 'ShiftRight', 'Enter', 'Slash'] }];
  const GAME = new Set(SETS.flatMap(s => [...s.l, ...s.r, ...s.j, ...s.d]));
  addEventListener('keydown', (e) => { if (/INPUT|TEXTAREA/.test(e.target.tagName)) return; if (I.active && GAME.has(e.code)) e.preventDefault(); if (e.repeat) return; I.touch = false; keys[e.code] = tap[e.code] = true; if ((e.code === 'Escape' || e.code === 'KeyP') && I.onpause) I.onpause(); });
  addEventListener('keyup', (e) => { keys[e.code] = false; }); addEventListener('blur', () => { for (const k in keys) keys[k] = false; });
  const any = (a) => a.some(k => keys[k] || tap[k]);

  // ---- touch: one player gets a stick and two buttons; two players get half the screen each and flick up to jump -------
  const fingers = new Map(); let W = 0, H = 0;
  I.layout = (w, h) => {
    W = w; H = h; const s = Math.min(w, h), r = clamp(s * .13, 40, 64), b = Math.max(14, I.safe ? I.safe.b : 0);
    if (I.players === 1) I.zones = [{ kind: 'stick', p: 0, x: Math.max(r * 1.9, w * .17), y: h - b - r * 1.05, r }, { kind: 'jump', p: 0, x: w - r * 1.35, y: h - b - r * 1.25, r: r * 1.06 }, { kind: 'dash', p: 0, x: w - r * 3.5, y: h - b - r * .95, r: r * .82 }];
    else I.zones = [{ kind: 'stick', p: 0, x: w * .23, y: h - b - r * 1.05, r, col: '#9fd0ff' }, { kind: 'stick', p: 1, x: w * .77, y: h - b - r * 1.05, r, col: '#ffb3dc' }];
    for (const z of I.zones) { z.hx = z.x; z.hy = z.y; z.on = false; z.mx = 0; } fingers.clear();
  };
  I.attach = (cv) => {
    const pos = (e) => { const b = cv.getBoundingClientRect(); return [e.clientX - b.left, e.clientY - b.top]; };
    cv.addEventListener('pointerdown', (e) => { if (e.pointerType === 'mouse') return; I.touch = true; e.preventDefault(); const [x, y] = pos(e); let z = I.zones.find(q => q.kind !== 'stick' && Math.hypot(x - q.x, y - q.y) < q.r * 1.3); if (!z) { z = I.zones.find(q => q.kind === 'stick' && !q.on && (I.players === 1 ? x < W * .56 : q.p ? x >= W / 2 : x < W / 2)); if (!z && I.players === 1) z = I.zones.find(q => q.kind === 'jump'); } if (!z) return; const f = { z, x0: x, y0: y, t: performance.now() }; if (z.kind === 'stick') { z.x = clamp(x, z.r * 1.6, W - z.r * 1.6); z.y = Math.max(y, H * .35); f.ax = x; const l = z.lt || 0; if (performance.now() - l < 260) z.dash = performance.now(); z.lt = performance.now(); } else z.tap = true; z.on = true; fingers.set(e.pointerId, f); try { cv.setPointerCapture(e.pointerId); } catch (q) {} });
    cv.addEventListener('pointermove', (e) => { const f = fingers.get(e.pointerId); if (!f || f.z.kind !== 'stick') return; const [x, y] = pos(e), z = f.z, m = z.r * .75; if (x - f.ax > m) f.ax = x - m; if (x - f.ax < -m) f.ax = x + m; const q = (x - f.ax) / m; z.mx = Math.abs(q) < .16 ? 0 : clamp(q * 1.25, -1, 1); if (f.y0 - y > 38) { z.jump = performance.now(); f.y0 = y; } else if (y > f.y0) f.y0 = y; });
    const up = (e) => { const f = fingers.get(e.pointerId); if (!f) return; fingers.delete(e.pointerId); const z = f.z; z.on = false; z.mx = 0; z.x = z.hx; z.y = z.hy; }; cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up);
  };

  let padStart = false;
  I.pads = () => { try { return [...(navigator.getGamepads ? navigator.getGamepads() : [])].filter(p => p && p.connected && p.mapping === 'standard' || p && p.connected && p.axes.length >= 2); } catch (e) { return []; } };
  /* called once a frame; returns one state per local player */
  I.read = (n) => {
    const out = [], P = I.pads(), t = performance.now(); let st = false;
    for (let i = 0; i < n; i++) {
      const o = { mx: 0, jump: 0, dash: 0 }, S = n === 1 ? SETS : [SETS[i]];
      for (const s of S) { o.mx += (any(s.r) ? 1 : 0) - (any(s.l) ? 1 : 0); if (any(s.j)) o.jump = 1; if (any(s.d)) o.dash = 1; }
      const mine = n === 1 ? P : P.length > 1 ? (P[i] ? [P[i]] : []) : i === 1 || !P[0] ? (P[0] && i === 1 ? [P[0]] : []) : [];
      for (const p of mine) { const b = (k) => p.buttons[k] && p.buttons[k].pressed; if (Math.abs(p.axes[0]) > .2) o.mx += p.axes[0] * 1.15; if (b(14)) o.mx -= 1; if (b(15)) o.mx += 1; if (b(0) || b(1) || b(12)) o.jump = 1; if (b(2) || b(3) || b(5) || b(7)) o.dash = 1; }
      for (const z of I.zones) if (z.p === i) { if (z.kind === 'stick') { o.mx += z.mx; if (t - (z.jump || -999) < 90) o.jump = 1; if (t - (z.dash || -999) < 90) o.dash = 1; } if (z.kind === 'jump' && (z.on || z.tap)) o.jump = 1; if (z.kind === 'dash' && (z.on || z.tap)) o.dash = 1; }
      o.mx = clamp(o.mx, -1, 1); out.push(o);
    }
    for (const p of P) if (p.buttons[9] && p.buttons[9].pressed) st = true; if (st && !padStart && I.onpause) I.onpause(); padStart = st;
    for (const k in tap) delete tap[k]; for (const z of I.zones) z.tap = false; return out;
  };
  // gamepad in the menus: d-pad or stick moves between buttons, A presses, B goes back
  let held = {};
  I.menu = (box, back) => {
    const P = I.pads(); if (!P.length) return; const p = P[0], b = (k) => p.buttons[k] && p.buttons[k].pressed, now = { l: b(14) || p.axes[0] < -.6, r: b(15) || p.axes[0] > .6, u: b(12) || p.axes[1] < -.6, d: b(13) || p.axes[1] > .6, a: b(0), b: b(1) }; const hit = (k) => now[k] && !held[k];
    if (hit('l') || hit('r') || hit('u') || hit('d')) { const L = [...box.querySelectorAll('button:not([disabled]),input')].filter(e => e.offsetParent), c = document.activeElement; if (!L.includes(c)) { if (L[0]) L[0].focus(); } else { const r = c.getBoundingClientRect(), dx = now.r ? 1 : now.l ? -1 : 0, dy = dx ? 0 : now.d ? 1 : -1; let best = null, bs = 1e9; for (const e of L) if (e !== c) { const q = e.getBoundingClientRect(), x = q.left + q.width / 2 - r.left - r.width / 2, y = q.top + q.height / 2 - r.top - r.height / 2, al = x * dx + y * dy; if (al < 8) continue; const s = al + Math.abs(dx ? y : x) * 2.4; if (s < bs) { bs = s; best = e; } } if (best) { best.focus(); KK.Snd.play('click'); } } }
    if (hit('a') && document.activeElement && box.contains(document.activeElement)) document.activeElement.click(); if (hit('b') && back) back(); held = now;
  };
})();
