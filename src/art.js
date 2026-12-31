/* Katchin' Kittens - every character and prop, drawn with code (no image files). */
(function () {
  const KK = window.KK, INK = '#2a1636', TAU = Math.PI * 2;
  const A = KK.Art = { INK };
  const lerp = (a, b, t) => a + (b - a) * t; KK.lerp = lerp;
  const hex = (h) => { h = h.replace('#', ''); return [0, 2, 4].map(i => parseInt(h.substr(i, 2), 16)); };
  const mixC = {}; A.mix = (a, b, t) => { const k = a + b + t; if (mixC[k]) return mixC[k]; const x = hex(a), y = hex(b); return mixC[k] = '#' + x.map((v, i) => Math.round(lerp(v, y[i], t)).toString(16).padStart(2, '0')).join(''); };
  const sh = (c, t) => A.mix(c, '#2a1050', t), hi = (c, t) => A.mix(c, '#ffffff', t); A.shade = sh; A.light = hi;

  // ---- path helpers --------------------------------------------------------------------------------------
  const el = A.el = (c, x, y, rx, ry, rot) => { c.beginPath(); c.ellipse(x, y, Math.abs(rx), Math.abs(ry == null ? rx : ry), rot || 0, 0, TAU); };
  const fs = A.fs = (c, fill, lw, st) => { if (fill) { c.fillStyle = fill; c.fill(); } if (lw) { c.lineWidth = lw; c.strokeStyle = st || INK; c.stroke(); } };
  const blob = A.blob = (c, p) => { const n = p.length; c.beginPath(); c.moveTo((p[n - 1][0] + p[0][0]) / 2, (p[n - 1][1] + p[0][1]) / 2); for (let i = 0; i < n; i++) { const q = p[(i + 1) % n]; c.quadraticCurveTo(p[i][0], p[i][1], (p[i][0] + q[0]) / 2, (p[i][1] + q[1]) / 2); } c.closePath(); };
  const rr = A.rr = (c, x, y, w, h, r) => { c.beginPath(); c.roundRect(x, y, w, h, r); };
  const poly = A.poly = (c, p, open) => { c.beginPath(); p.forEach((q, i) => i ? c.lineTo(q[0], q[1]) : c.moveTo(q[0], q[1])); if (!open) c.closePath(); };
  const limb = A.limb = (c, pts, w, col) => { c.lineCap = c.lineJoin = 'round'; c.beginPath(); c.moveTo(pts[0][0], pts[0][1]); if (pts.length === 3) c.quadraticCurveTo(pts[1][0], pts[1][1], pts[2][0], pts[2][1]); else for (let i = 1; i < pts.length; i++) c.lineTo(pts[i][0], pts[i][1]); c.lineWidth = w + 7; c.strokeStyle = INK; c.stroke(); c.lineWidth = w; c.strokeStyle = col; c.stroke(); };
  /* two-bone limb: from a to b with bones l1, l2; side picks the way it bends */
  const ik = (a, b, l1, l2, side) => { let dx = b[0] - a[0], dy = b[1] - a[1], d = Math.hypot(dx, dy) || 1; const D = Math.min(d, (l1 + l2) * .999); const k = (l1 * l1 - l2 * l2 + D * D) / (2 * D), h = Math.sqrt(Math.max(0, l1 * l1 - k * k)) * side; dx /= d; dy /= d; return [[a[0] + dx * k - dy * h, a[1] + dy * k + dx * h], [a[0] + dx * D, a[1] + dy * D]]; };
  const grad = A.grad = (c, x0, y0, x1, y1, ...s) => { const g = c.createLinearGradient(x0, y0, x1, y1); s.forEach((q, i) => g.addColorStop(s.length > 1 ? i / (s.length - 1) : 0, q)); return g; };
  const rgrad = A.rgrad = (c, x, y, r0, r1, ...s) => { const g = c.createRadialGradient(x, y, r0, x, y, r1); s.forEach((q, i) => g.addColorStop(i / (s.length - 1), q)); return g; };
  A.star = (c, x, y, r, n, inner, rot) => { c.beginPath(); for (let i = 0; i < n * 2; i++) { const a = (rot || 0) - Math.PI / 2 + i * Math.PI / n, q = i % 2 ? r * inner : r; c.lineTo(x + Math.cos(a) * q, y + Math.sin(a) * q); } c.closePath(); };
  A.paw = (c, x, y, s, col) => { c.fillStyle = col; el(c, x, y + s * .25, s * .5, s * .4); c.fill(); for (let i = 0; i < 4; i++) { const a = -2.5 + i * .62; el(c, x + Math.cos(a) * s * .68, y + Math.sin(a) * s * .62 + s * .1, s * .18, s * .23, a + 1.57); c.fill(); } };

  // ---- eyes shared by all cats ---------------------------------------------------------------------------
  function catEyes(c, x, y, s, col, mood, lx, ly, gap) {
    gap = gap || 11;
    for (const d of [-1, 1]) {
      const ex = x + d * gap * s;
      if (mood === 'squint') { c.beginPath(); c.moveTo(ex - d * 5 * s, y - 5 * s); c.lineTo(ex + d * -5 * s + d * 9 * s, y); c.lineTo(ex - d * 5 * s, y + 5 * s); c.lineWidth = 3.4 * s; c.strokeStyle = INK; c.lineJoin = c.lineCap = 'round'; c.stroke(); continue; }
      if (mood === 'happy') { c.beginPath(); c.arc(ex, y + 3 * s, 6 * s, Math.PI * 1.1, Math.PI * 1.9); c.lineWidth = 3.4 * s; c.strokeStyle = INK; c.lineCap = 'round'; c.stroke(); continue; }
      if (mood === 'dizzy') { c.beginPath(); for (let a = 0; a < 11; a += .5) c.lineTo(ex + Math.cos(a) * a * .62 * s, y + Math.sin(a) * a * .62 * s); c.lineWidth = 2 * s; c.strokeStyle = INK; c.stroke(); continue; }
      const big = mood === 'scared' ? 1.22 : 1;
      el(c, ex, y, 7.6 * s * big, 9 * s * big); fs(c, '#fff', 2.4 * s); c.save(); c.clip();
      el(c, ex + lx * 2.2 * s, y + ly * 2.4 * s, 6.2 * s, 7.6 * s); fs(c, col);
      el(c, ex + lx * 2.8 * s, y + ly * 3 * s, (mood === 'scared' ? 2.3 : 4) * s, (mood === 'scared' ? 2.6 : 5.6) * s); fs(c, '#1b0f26');
      if (mood === 'grumpy') { c.fillStyle = 'rgba(42,22,54,.95)'; c.beginPath(); c.moveTo(ex - 11 * s, y - 13 * s); c.lineTo(ex + 11 * s, y - 13 * s); c.lineTo(ex + 11 * s, y - (d < 0 ? 0 : 8) * s); c.lineTo(ex - 11 * s, y - (d < 0 ? 8 : 0) * s); c.fill(); }
      c.restore(); el(c, ex + 2.4 * s, y - 3.4 * s, 2.2 * s); fs(c, '#fff'); el(c, ex - 2.2 * s, y + 3 * s, 1.1 * s); fs(c, 'rgba(255,255,255,.8)');
    }
  }
  function catMouth(c, x, y, s, mood) {
    c.fillStyle = '#ff7f9f'; c.beginPath(); c.moveTo(x - 3.4 * s, y - 2 * s); c.lineTo(x + 3.4 * s, y - 2 * s); c.lineTo(x, y + 1.6 * s); c.closePath(); fs(c, '#ff7f9f', 1.6 * s);
    c.lineWidth = 2.2 * s; c.strokeStyle = INK; c.lineCap = 'round';
    if (mood === 'scared') { el(c, x, y + 9 * s, 5 * s, 6.4 * s); fs(c, '#8c1f3f', 2.2 * s); el(c, x, y + 12 * s, 3 * s, 2.4 * s); fs(c, '#ff8fa6'); }
    else if (mood === 'happy') { c.beginPath(); c.moveTo(x - 8 * s, y + 3 * s); c.quadraticCurveTo(x, y + 6 * s, x + 8 * s, y + 3 * s); c.quadraticCurveTo(x, y + 18 * s, x - 8 * s, y + 3 * s); fs(c, '#8c1f3f', 2.2 * s); }
    else if (mood === 'grumpy' || mood === 'dizzy') { c.beginPath(); c.moveTo(x - 6 * s, y + 8 * s); c.quadraticCurveTo(x, y + 3 * s, x + 6 * s, y + 8 * s); c.stroke(); }
    else { c.beginPath(); c.moveTo(x - 6 * s, y + 4 * s); c.quadraticCurveTo(x - 3 * s, y + 8 * s, x, y + 2.6 * s); c.quadraticCurveTo(x + 3 * s, y + 8 * s, x + 6 * s, y + 4 * s); c.stroke(); }
  }

  // ---- kittens -------------------------------------------------------------------------------------------------
  /* o: x, y, s (1 = 34 units radius), rot, t, mood, pose (fly | sit | run | peek), lx, ly, sx, sy, glow */
  A.kitten = function (c, look, o) {
    const k = KK.ALBUM[look] || KK.ALBUM[0], t = o.t || 0, s = o.s || 1, pose = o.pose || 'fly', L = 3.4, mood = o.mood || 'calm';
    const chonk = k.type === 'chonk', fur = k.fur, dark = k.pat === 'ninja';
    c.save(); c.translate(o.x, o.y); c.rotate(o.rot || 0); c.scale(s * (o.sx || 1) * (o.flip ? -1 : 1), s * (o.sy || 1));
    const w = Math.sin(t * 9 + look), W = chonk ? 1.28 : 1;
    // tail
    if (pose !== 'peek') {
      const tp = pose === 'fly' ? [[-10, 14], [-34 - w * 5, 20 + w * 9], [-34 + w * 6, 40 + w * 5]] : pose === 'run' ? [[-24, 4], [-44, -6 + w * 5], [-46, -28 + w * 8]] : [[14, 24], [38, 26], [32 + w * 4, 2 + w * 5]];
      limb(c, tp, 9, k.pat === 'siam' ? k.mark : fur);
      if (k.pat === 'tabby' || k.pat === 'socks') { c.beginPath(); c.arc(tp[2][0], tp[2][1], 4.5, 0, TAU); fs(c, k.pat === 'socks' ? k.belly : k.mark); }
    }
    const leg = (x0, y0, x1, y1) => { limb(c, [[x0, y0], [x1, y1]], 12, fur); const paw = k.pat === 'siam' ? k.mark : k.pat === 'socks' || k.pat === 'tux' ? '#fff' : fur; el(c, x1, y1, 7.4, 6.4); fs(c, paw, L); };
    if (pose === 'fly') { const q = w * 3; leg(-12, 14, -29 * W, 4 + q); leg(12, 14, 29 * W, 4 - q); leg(-9, 28, -20 * W, 42 - q); leg(9, 28, 20 * W, 42 + q); }
    else if (pose === 'run') { const q = Math.sin(t * 26); leg(-16, 18, -20 + q * 13, 33); leg(-10, 18, -14 - q * 13, 33); leg(14, 18, 18 - q * 13, 33); leg(9, 18, 12 + q * 13, 33); }
    // body
    if (pose === 'run') el(c, 0, 8, 27 * W, 16 * W); else el(c, 0, pose === 'sit' ? 16 : 18, 18 * W * (chonk ? 1.15 : 1), (pose === 'sit' ? 21 : 18) * W);
    fs(c, fur, L);
    if (pose !== 'run') { el(c, 0, 22, 11 * W, 13 * W); fs(c, k.belly); }
    if (pose === 'sit' || pose === 'splat') { el(c, -9, 35, 8, 6); fs(c, k.pat === 'socks' || k.pat === 'tux' ? '#fff' : k.pat === 'siam' ? k.mark : fur, L); el(c, 9, 35, 8, 6); fs(c, k.pat === 'socks' || k.pat === 'tux' ? '#fff' : k.pat === 'siam' ? k.mark : fur, L); }
    if (pose === 'wave') { limb(c, [[14, 10], [30, -4 + w * 9]], 11, fur); }
    // head
    const hx = pose === 'run' ? 17 : 0, hy = pose === 'run' ? -10 : -10, hw = 27 * (chonk ? 1.14 : 1), hh = 22.5 * (chonk ? 1.06 : 1);
    c.translate(hx, hy);
    const ear = (d) => { const fl = mood === 'scared' || mood === 'grumpy' ? 5 : 0; c.beginPath(); c.moveTo(d * 24, -5); c.quadraticCurveTo(d * (26 + fl), -28 + fl, d * (23 + fl * 1.5), -35 + fl * 1.5); c.quadraticCurveTo(d * 10, -29, d * 5, -18); c.closePath(); fs(c, k.pat === 'siam' || k.pat === 'patch' && d > 0 || k.pat === 'calico' && d < 0 ? k.mark : fur, L); c.beginPath(); c.moveTo(d * 20, -12); c.lineTo(d * (21 + fl), -27 + fl); c.lineTo(d * 11, -19); c.closePath(); fs(c, '#ff9db5'); };
    ear(-1); ear(1);
    el(c, 0, 0, hw, hh); fs(c, fur, L); c.save(); c.clip();
    if (k.pat === 'tabby') { c.strokeStyle = k.mark; c.lineWidth = 4.2; c.lineCap = 'round'; for (const d of [-7, 0, 7]) { c.beginPath(); c.moveTo(d, -24); c.lineTo(d * .75, -13 + Math.abs(d) * .3); c.stroke(); } for (const d of [-1, 1]) for (const y of [1, 8]) { c.beginPath(); c.moveTo(d * 29, y); c.lineTo(d * 21, y + 1); c.stroke(); } }
    if (k.pat === 'patch') { el(c, 16, -10, 16, 14, .4); fs(c, k.mark); }
    if (k.pat === 'calico') { el(c, -17, -10, 15, 14); fs(c, k.mark); el(c, 17, -14, 13, 11); fs(c, '#fff'); }
    if (k.pat === 'siam') { el(c, 0, 8, 17, 15); fs(c, k.mark); }
    if (k.pat === 'tux') { el(c, 0, 14, 13, 13); fs(c, '#fff'); c.beginPath(); c.moveTo(-4, 6); c.lineTo(0, -16); c.lineTo(4, 6); c.fill(); }
    if (k.pat !== 'siam' && !dark) { el(c, 0, 12, 13, 9); fs(c, k.belly); }
    el(c, -5, -22, 24, 11, -.1); fs(c, 'rgba(255,255,255,.18)');
    c.restore();
    if (dark) { c.save(); el(c, 0, 0, hw, hh); c.clip(); c.fillStyle = k.mark; c.fillRect(-32, -24, 64, 15); c.fillRect(-32, 7, 64, 20); c.restore(); c.fillStyle = '#e23b4e'; c.fillRect(-26, -13, 52, 5); limb(c, [[-25, -10], [-40, -12 + w * 4], [-50, -6 - w * 5]], 4, '#e23b4e'); }
    c.globalAlpha *= .5; el(c, -17, 7, 5, 3.2); fs(c, '#ff8aa8'); el(c, 17, 7, 5, 3.2); fs(c, '#ff8aa8'); c.globalAlpha /= .5;
    catEyes(c, 0, -1, 1, k.eye, mood, o.lx || 0, o.ly || 0); if (!dark) catMouth(c, 0, 8.6, 1, mood);
    if (!dark) { c.strokeStyle = 'rgba(42,22,54,.55)'; c.lineWidth = 1.5; for (const d of [-1, 1]) for (const a of [-2, 3]) { c.beginPath(); c.moveTo(d * 18, 8 + a); c.lineTo(d * 35, 6 + a * 2.4); c.stroke(); } }
    if (k.type === 'uni') { c.beginPath(); c.moveTo(-5, -19); c.lineTo(1, -48); c.lineTo(7, -19); c.closePath(); fs(c, grad(c, 0, -46, 0, -19, '#fff6b0', '#ffb3ec', '#a6b8ff'), L); ['#ff6b9d', '#ffc24d', '#5fe0a0', '#69b4ff'].forEach((q, i) => { el(c, -12 - i * 4.5, -22 + i * 7, 6, 5.4); fs(c, q, 2); }); }
    if (k.type === 'gold') { c.beginPath(); c.moveTo(-13, -20); c.lineTo(-15, -36); c.lineTo(-6, -28); c.lineTo(0, -40); c.lineTo(6, -28); c.lineTo(15, -36); c.lineTo(13, -20); c.closePath(); fs(c, '#ffe45c', L); el(c, 0, -26, 3); fs(c, '#ff4d6d'); }
    if (k.type === 'zoom') { c.fillStyle = '#ff3b3b'; rr(c, -27, -15, 54, 7, 3); fs(c, '#ff4646', 2.4); c.fillStyle = '#ffe14d'; poly(c, [[2, -19], [-6, -10], [0, -10], [-3, -3], [7, -13], [1, -13]]); fs(c, '#ffe14d', 1.8); }
    if (k.type === 'astro') { el(c, 0, -5, 38, 36); c.fillStyle = 'rgba(170,220,255,.22)'; c.fill(); c.lineWidth = 3.2; c.strokeStyle = '#eaf4ff'; c.stroke(); c.beginPath(); c.arc(0, -5, 31, 3.6, 4.6); c.lineWidth = 4.5; c.strokeStyle = 'rgba(255,255,255,.85)'; c.stroke(); }
    c.restore();
  };

  // ---- the cushions the kids carry (origin = centre of the top edge; 208 wide, 60 thick) -------------------------
  A.pad = function (c, id, sq, wide, flat, t, rush) {
    c.save(); const w = 104 * wide * (1 + sq * .22), h = Math.max(16, 60 * (1 - sq * .75) * (flat ? .45 : 1)), L = 4.5; c.translate(0, 62 - h);
    const body = (dip) => { c.beginPath(); c.moveTo(-w + 16, 2); c.quadraticCurveTo(0, dip, w - 16, 2); c.bezierCurveTo(w + 6, 2, w + 8, h, w - 12, h); c.quadraticCurveTo(0, h + 7, -w + 12, h); c.bezierCurveTo(-w - 8, h, -w - 6, 2, -w + 16, 2); c.closePath(); };
    const dip = sq > 0 ? sq * 34 - 6 : -9 + sq * 30, shine = () => { c.beginPath(); c.moveTo(-w + 26, h * .24); c.quadraticCurveTo(-w * .4, h * .1 + dip * .4, 0, h * .14 + dip * .5); c.lineWidth = 6; c.lineCap = 'round'; c.strokeStyle = 'rgba(255,255,255,.75)'; c.stroke(); };
    const clipIn = (f) => { body(dip); c.save(); c.clip(); f(); c.restore(); body(dip); c.lineWidth = L; c.strokeStyle = INK; c.stroke(); };
    if (rush || id === 'rainbow') clipIn(() => { const R = ['#ff4d6d', '#ff9a3c', '#ffe14d', '#4fd975', '#4db4ff', '#a26bff']; R.forEach((q, i) => { c.fillStyle = R[(i + (rush ? Math.floor(t * 10) : 0)) % 6]; c.fillRect(-w - 9, -12 + i * (h + 14) / 6, w * 2 + 18, (h + 14) / 6 + 1); }); });
    else if (id === 'donut') { body(dip); fs(c, '#e9a85d', L); clipIn(() => { c.fillStyle = '#ff7ac0'; c.beginPath(); c.moveTo(-w - 9, -20); c.lineTo(w + 9, -20); c.lineTo(w + 9, h * .45); for (let i = 8; i >= 0; i--) { const x = -w - 9 + (2 * w + 18) * i / 9; c.quadraticCurveTo(x + (w * 2) / 18, h * (.5 + (i % 2) * .34), x, h * .45); } c.fill(); const C = ['#fff', '#ffe14d', '#6fe3ff', '#8c5bff']; for (let i = 0; i < 16; i++) { c.save(); c.translate(-w + 14 + i * (w * 2 - 20) / 15, 6 + (i * 37 % 17) * h / 60); c.rotate(i * 1.7); c.fillStyle = C[i % 4]; c.fillRect(-5, -2, 10, 4); c.restore(); } }); }
    else if (id === 'burger') clipIn(() => { c.fillStyle = '#eda03f'; c.fillRect(-w - 9, -30, w * 2 + 18, h + 50); c.fillStyle = '#f7bd62'; el(c, 0, 0, w, h * .3); c.fill(); c.fillStyle = '#5ec23f'; c.fillRect(-w - 9, h * .44, w * 2 + 18, h * .12); c.fillStyle = '#ffd23e'; for (let i = -4; i < 5; i++) { c.beginPath(); c.moveTo(i * w / 4 - 15, h * .55); c.lineTo(i * w / 4 + 15, h * .55); c.lineTo(i * w / 4, h * .74); c.fill(); } c.fillStyle = '#7a3a22'; c.fillRect(-w - 9, h * .56, w * 2 + 18, h * .2); c.fillStyle = '#fff3cf'; for (let i = 0; i < 9; i++) { el(c, -w * .75 + i * w * .19, h * (.16 + (i % 3) * .06), 5, 3, i); c.fill(); } });
    else if (id === 'melon') clipIn(() => { c.fillStyle = '#ff4f64'; c.fillRect(-w - 9, -30, w * 2 + 18, h + 50); c.fillStyle = '#eaffd0'; c.fillRect(-w - 9, h * .66, w * 2 + 18, h); c.fillStyle = '#2fa04a'; c.fillRect(-w - 9, h * .76, w * 2 + 18, h); c.fillStyle = '#3a1626'; for (let i = 0; i < 9; i++) { el(c, -w * .8 + i * w * .2, h * (.24 + (i % 2) * .22), 3, 5); c.fill(); } });
    else if (id === 'slime') { c.globalAlpha = .93; clipIn(() => { c.fillStyle = grad(c, 0, 0, 0, h, '#a6ff5c', '#35c24a'); c.fillRect(-w - 9, -30, w * 2 + 18, h + 50); c.fillStyle = 'rgba(255,255,255,.4)'; for (let i = 0; i < 7; i++) { el(c, -w * .7 + i * w * .23, h * .55 + Math.sin(t * 2 + i) * 9, 4 + i % 3 * 2); c.fill(); } el(c, -20, h * .5, 6, 8); c.fillStyle = INK; c.fill(); el(c, 20, h * .5, 6, 8); c.fill(); }); }
    else if (id === 'cloud') { c.fillStyle = '#fff'; c.beginPath(); for (let i = 0; i < 7; i++) { const x = -w * .8 + i * w * .267; c.moveTo(x + 32, h * .5); c.arc(x, h * .5 + (i % 2 ? -6 : 4) + dip * .3 * (1 - Math.abs(i - 3) / 3), 30, 0, TAU); } c.lineWidth = L * 2; c.strokeStyle = INK; c.stroke(); c.fillStyle = grad(c, 0, 0, 0, h, '#ffffff', '#b9c6ec'); c.fill(); if (Math.sin(t * 7) > .7) { poly(c, [[6, h - 6], [-10, h + 18], [2, h + 18], [-6, h + 36], [16, h + 10], [4, h + 10]]); fs(c, '#ffe14d', 3); } }
    else if (id === 'pizza') clipIn(() => { c.fillStyle = '#ffd05a'; c.fillRect(-w - 9, -30, w * 2 + 18, h + 50); c.fillStyle = '#d98a3a'; c.fillRect(-w - 9, h * .62, w * 2 + 18, h); c.fillStyle = '#e23b34'; for (let i = 0; i < 5; i++) { el(c, -w * .76 + i * w * .38, h * (.26 + (i % 2) * .16), 17, 9); c.fill(); } c.fillStyle = '#4c9c3a'; for (let i = 0; i < 6; i++) c.fillRect(-w * .6 + i * w * .24, h * .18 + (i % 3) * 8, 9, 5); });
    else clipIn(() => { c.fillStyle = grad(c, 0, -10, 0, h, '#ffffff', '#fdeef6', '#e3c6e6'); c.fillRect(-w - 9, -40, w * 2 + 18, h + 60); c.fillStyle = 'rgba(255,150,190,.55)'; el(c, -30, h * .62, 9, 5); c.fill(); el(c, 30, h * .62, 9, 5); c.fill(); c.strokeStyle = INK; c.lineWidth = 3.4; c.lineCap = 'round'; const b = sq > .12; for (const d of [-17, 17]) { c.beginPath(); if (b) { c.moveTo(d - 5, h * .5 - 4); c.lineTo(d + 5, h * .5); c.lineTo(d - 5, h * .5 + 4); } else c.arc(d, h * .5, 1.6, 0, TAU); c.stroke(); } c.beginPath(); c.arc(0, h * .55, 6, .3, 2.85); c.stroke(); });
    if (id !== 'cloud') shine();
    if (flat) { c.save(); c.translate(0, h * .4); c.rotate(-.12); c.fillStyle = '#ffcf9f'; rr(c, -26, -8, 52, 16, 7); fs(c, '#ffcf9f', 3); c.restore(); }
    c.restore();
  };

  // ---- hats (origin = top of the head) ---------------------------------------------------------------------------------
  A.hat = function (c, id, t) {
    const L = 3.6; if (id === 'none') return;
    if (id === 'ears') { for (const d of [-1, 1]) { c.beginPath(); c.moveTo(d * 32, 18); c.quadraticCurveTo(d * 36, -10, d * 30, -20); c.quadraticCurveTo(d * 14, -12, d * 8, 2); c.closePath(); fs(c, '#3a3350', L); c.beginPath(); c.moveTo(d * 27, 6); c.lineTo(d * 28, -10); c.lineTo(d * 15, 0); c.closePath(); fs(c, '#ff9db5'); } }
    if (id === 'party') { poly(c, [[-18, 6], [4, -34], [22, 6]]); fs(c, '#4db4ff', L); c.fillStyle = '#ffe14d'; for (const q of [[-4, -2], [8, -8], [4, -20], [13, 1]]) { el(c, q[0], q[1], 3); c.fill(); } el(c, 4, -36, 7); fs(c, '#ff6b9d', 3); }
    if (id === 'phones') { c.beginPath(); c.arc(0, 38, 41, Math.PI * 1.04, Math.PI * 1.96); c.lineWidth = 12; c.strokeStyle = INK; c.stroke(); c.lineWidth = 6; c.strokeStyle = '#ff4d6d'; c.stroke(); for (const d of [-1, 1]) { rr(c, d * 41 - 8, 26, 16, 26, 7); fs(c, '#ff4d6d', L); } }
    if (id === 'pirate') { c.beginPath(); c.moveTo(-46, 10); c.quadraticCurveTo(-30, -22, 0, -22); c.quadraticCurveTo(30, -22, 46, 10); c.quadraticCurveTo(0, -4, -46, 10); fs(c, '#33304a', L); c.fillStyle = '#fff'; el(c, 0, -11, 6, 5.4); c.fill(); c.fillRect(-3.6, -8, 7, 5); c.fillStyle = INK; el(c, -2.4, -11, 1.5); c.fill(); el(c, 2.4, -11, 1.5); c.fill(); }
    if (id === 'wizard') { c.beginPath(); c.moveTo(-28, 6); c.quadraticCurveTo(-4, -16, 16 + Math.sin(t * 3) * 3, -42); c.quadraticCurveTo(14, -12, 30, 6); c.closePath(); fs(c, '#6a4cff', L); el(c, 0, 6, 46, 8); fs(c, '#6a4cff', L); c.fillStyle = '#ffe14d'; A.star(c, 6, -10, 7, 5, .45); c.fill(); A.star(c, -10, -1, 4, 5, .45); c.fill(); }
    if (id === 'viking') { for (const d of [-1, 1]) { c.beginPath(); c.moveTo(d * 28, 0); c.quadraticCurveTo(d * 56, -2, d * 50, -30); c.quadraticCurveTo(d * 40, -14, d * 24, -12); c.closePath(); fs(c, '#fff4d8', L); } c.beginPath(); c.arc(0, 14, 34, Math.PI, 0); c.closePath(); fs(c, '#a9b4c9', L); rr(c, -37, 6, 74, 11, 4); fs(c, '#e0a63a', L); }
    if (id === 'space') { el(c, 0, 38, 50, 48); c.fillStyle = 'rgba(160,215,255,.22)'; c.fill(); c.lineWidth = 5; c.strokeStyle = '#eef5ff'; c.stroke(); c.beginPath(); c.arc(0, 38, 41, 3.5, 4.5); c.lineWidth = 6; c.strokeStyle = 'rgba(255,255,255,.8)'; c.stroke(); }
    if (id === 'crown') { poly(c, [[-26, 10], [-30, -18], [-14, -5], [0, -26], [14, -5], [30, -18], [26, 10]]); fs(c, grad(c, 0, -26, 0, 10, '#fff19a', '#ffb81f'), L); for (const q of [[-15, 3, '#4db4ff'], [0, 1, '#ff4d6d'], [15, 3, '#4fd975']]) { el(c, q[0], q[1], 4); fs(c, q[2], 2); } }
  };

  // ---- Michael and Isabelle ----------------------------------------------------------------------------------------------
  /* p: a sim player; v: view state { f (smoothed facing), ph (run phase), tail: [x,y,vx,vy]x2, blink, mood, lx, ly } */
  A.kid = function (c, p, v, t) {
    const girl = p.char === 'i', SK = '#ffd6b8', HAIR = girl ? '#ffd766' : '#ffce52', HD = girl ? '#e9a93a' : '#e39c2c', L = 4, f = v.f, sp = Math.min(1, Math.abs(p.vx) / 500), sq = p.sq;
    const by = Math.max(0, sq) * 24, run = p.air ? 0 : sp, bob = Math.abs(Math.sin(v.ph)) * 6 * run, lean = f * run * .13 + (p.dash > 0 ? f * .25 : 0);
    c.save(); c.translate(p.x, p.y);
    const hip = [0, -52 + by * .5 - bob], neck = [Math.sin(lean) * 44, -96 + by * .8 - bob], head = [neck[0] + Math.sin(lean) * 26 + f * 3, -133 + by * .85 - bob];
    const handY = KK.GEO.PAD + 62 + by * .9 + 6, shirt = girl ? '#ff6fb1' : '#2f7ff0', shirt2 = girl ? '#d9468c' : '#1c57bd', pants = girl ? '#7a4be0' : '#e8622c', shoe = girl ? '#33d1c4' : '#ff3d4d';
    // back hair / pigtails (they swing on springs)
    if (girl) for (let i = 0; i < 2; i++) { const d = i ? 1 : -1, a = [head[0] + d * 34 - f * 6, head[1] - 4], q = v.tail[i]; const m = [a[0] + d * 20 + q[0] * .5, a[1] + 14 + q[1] * .3], e = [a[0] + d * 17 + q[0], a[1] + 48 + q[1]]; c.beginPath(); c.moveTo(a[0], a[1] - 9); c.quadraticCurveTo(m[0] + d * 13, m[1] - 9, e[0] + d * 3, e[1]); c.quadraticCurveTo(m[0] - d * 13, m[1] + 14, a[0] - d * 2, a[1] + 11); c.closePath(); fs(c, HAIR, L); c.beginPath(); c.moveTo(a[0] + d * 5, a[1] + 1); c.quadraticCurveTo(m[0] + d * 2, m[1], e[0], e[1] - 7); c.lineWidth = 2.6; c.strokeStyle = HD; c.stroke(); el(c, a[0] + d * 2, a[1], 6.5); fs(c, '#33d1c4', 3); }
    // legs
    for (let i = 0; i < 2; i++) {
      const d = i ? 1 : -1, a = v.ph + (i ? Math.PI : 0); let fx = d * 13, fy = 0;
      if (p.air) { fx = d * 17 + f * 6; fy = -12 - (i ? 8 : 0) + Math.min(10, p.vy * .012); } else if (run > .05) { fx = lerp(d * 13, Math.cos(a) * 34 * f, run); fy = -Math.max(0, Math.sin(a)) * 24 * run; }
      const bones = ik([hip[0] + d * 9, hip[1]], [fx, fy - 9], 23, 23, f >= 0 ? -1 : 1);
      limb(c, [[hip[0] + d * 9, hip[1]], bones[0]], 16, pants); limb(c, [bones[0], bones[1]], girl ? 13 : 12, girl ? '#7a4be0' : SK);
      const [X, Y] = bones[1]; c.save(); c.translate(X, Y + 3); c.rotate(run > .05 && fy < -4 ? f * .5 : 0); c.beginPath(); c.moveTo(-10, -6); c.lineTo(8, -6); c.quadraticCurveTo(f >= 0 ? 21 : 11, -3, f >= 0 ? 20 : 11, 6); c.lineTo(f >= 0 ? -11 : -20, 6); c.quadraticCurveTo(f >= 0 ? -12 : -21, -3, -10, -6); c.closePath(); fs(c, shoe, 3.6); c.fillStyle = '#fff'; c.fillRect(f >= 0 ? -10 : -19, 2.5, 29, 3.4); c.restore();
    }
    // torso
    c.beginPath(); c.moveTo(neck[0] - 20, neck[1] + 6); c.quadraticCurveTo(neck[0], neck[1] - 5, neck[0] + 20, neck[1] + 6);
    if (girl) { c.lineTo(hip[0] + 29, hip[1] + 8); c.quadraticCurveTo(hip[0], hip[1] + 15, hip[0] - 29, hip[1] + 8); } else { c.lineTo(hip[0] + 19, hip[1] + 5); c.quadraticCurveTo(hip[0], hip[1] + 10, hip[0] - 19, hip[1] + 5); }
    c.closePath(); fs(c, shirt, L);
    c.save(); c.clip(); c.fillStyle = shirt2; c.beginPath(); c.moveTo(neck[0] - 30 * f - 30, neck[1]); c.lineTo(neck[0] - 9 * f - (f > 0 ? 6 : -6), neck[1]); c.lineTo(hip[0] - 10 * f - (f > 0 ? 6 : -6), hip[1] + 20); c.lineTo(hip[0] - (f > 0 ? 42 : -42), hip[1] + 20); c.lineTo(neck[0] - (f > 0 ? 42 : -42), neck[1]); c.globalAlpha = .55; c.fill(); c.restore();
    const mx = (hip[0] + neck[0]) / 2 + f * 5, my = (hip[1] + neck[1]) / 2 + 3; if (girl) A.paw(c, mx, my, 12, '#fff'); else { poly(c, [[mx + 4, my - 14], [mx - 9, my + 3], [mx - 1, my + 3], [mx - 5, my + 15], [mx + 10, my - 3], [mx + 1, my - 3]]); fs(c, '#ffe14d', 2.6); }
    // head
    c.save(); c.translate(head[0], head[1]); c.rotate(lean * .4 + (v.mood === 'dizzy' ? Math.sin(t * 8) * .14 : 0));
    if (!girl) { blob(c, [[-40, -8], [-44, 14], [-30, 24], [0, 20], [30, 24], [44, 14], [40, -8], [30, -36], [0, -44], [-30, -36]]); fs(c, HD, L); }
    else { blob(c, [[-42, -6], [-42, 18], [-24, 26], [0, 22], [24, 26], [42, 18], [42, -6], [28, -38], [0, -45], [-28, -38]]); fs(c, HD, L); }
    for (const d of [-1, 1]) if (d * f < .5) { el(c, d * 36 - f * 3, 4, 7, 9); fs(c, SK, 3.4); }
    blob(c, [[-36, -16], [-37, 8], [-27, 30], [0, 39], [27, 30], [37, 8], [36, -16], [22, -36], [-22, -36]]); fs(c, SK, L);
    const fx = f * 9; c.globalAlpha = .55; el(c, fx - 21, 17, 7, 4.6); fs(c, '#ff9b8f'); el(c, fx + 21, 17, 7, 4.6); fs(c, '#ff9b8f'); c.globalAlpha = 1;
    c.fillStyle = 'rgba(196,110,70,.65)'; for (const q of [[-23, 13], [-17, 15], [-20, 18], [23, 13], [17, 15], [20, 18]]) { el(c, fx + q[0], q[1], 1.2); c.fill(); }
    // eyes
    const mood = v.mood, shut = v.blink > 0 && mood !== 'wow';
    for (const d of [-1, 1]) {
      const ex = fx + d * 14, ey = 2, ew = 9.6 * (1 - Math.max(0, d * f) * .16), eh = mood === 'wow' ? 14.5 : 12.6;
      if (mood === 'dizzy') { c.beginPath(); for (let a = 0; a < 12; a += .5) c.lineTo(ex + Math.cos(a + t * 6) * a * .75, ey + Math.sin(a + t * 6) * a * .75); c.lineWidth = 2.4; c.strokeStyle = INK; c.stroke(); }
      else if (mood === 'cheer' || shut) { c.beginPath(); c.arc(ex, ey + (shut ? -2 : 4), 8, shut ? .25 : Math.PI * 1.12, shut ? Math.PI - .25 : Math.PI * 1.88); c.lineWidth = 3.6; c.lineCap = 'round'; c.strokeStyle = INK; c.stroke(); }
      else {
        el(c, ex, ey, ew, eh); fs(c, '#fff', 2.8); c.save(); c.clip(); const ix = ex + v.lx * 3.4, iy = ey + v.ly * 4.2; el(c, ix, iy, 7.4, 8.8); fs(c, rgrad(c, ix, iy + 4, 1, 10, '#7fd4ff', '#2f8df0', '#1b55c0'), 0); el(c, ix, iy, 3.7, 4.6); fs(c, '#14102b'); c.restore();
        el(c, ix + 2.8, iy - 3.6, 2.6, 3); fs(c, '#fff'); el(c, ix - 2.6, iy + 3.4, 1.3); fs(c, '#fff');
        if (girl) { c.beginPath(); c.moveTo(ex + d * 7.5, ey - 9); c.lineTo(ex + d * 13, ey - 13); c.moveTo(ex + d * 9, ey - 5.5); c.lineTo(ex + d * 14.5, ey - 7.5); c.lineWidth = 2.8; c.lineCap = 'round'; c.strokeStyle = INK; c.stroke(); }
      }
      const up = mood === 'wow' ? -6 : mood === 'effort' ? 4 : 0; c.beginPath(); c.moveTo(ex - 7, ey - 17 + up + (mood === 'effort' ? -d * 3.4 : mood === 'worry' ? d * 3.4 : 1)); c.lineTo(ex + 7, ey - 17 + up + (mood === 'effort' ? d * 3.4 : mood === 'worry' ? -d * 3.4 : 1)); c.lineWidth = 4; c.lineCap = 'round'; c.strokeStyle = '#a86d1c'; c.stroke();
    }
    c.beginPath(); c.arc(fx + f * 5, 14, 3.4, .1, Math.PI * .9); c.lineWidth = 2.6; c.strokeStyle = '#d98a66'; c.stroke();
    const mxx = fx + f * 3; c.lineWidth = 3; c.strokeStyle = INK; c.lineCap = 'round';
    if (mood === 'cheer' || mood === 'smile') { c.beginPath(); c.moveTo(mxx - 11, 21); c.quadraticCurveTo(mxx, 25, mxx + 11, 21); c.quadraticCurveTo(mxx + 2, 38, mxx - 11, 21); fs(c, '#8c1f3f', 3); c.beginPath(); c.moveTo(mxx - 8, 22.8); c.quadraticCurveTo(mxx, 26, mxx + 8, 22.8); c.lineWidth = 3.4; c.strokeStyle = '#fff'; c.stroke(); }
    else if (mood === 'wow') { el(c, mxx, 27, 6, 7.4); fs(c, '#8c1f3f', 3); } else if (mood === 'effort') { rr(c, mxx - 9, 22, 18, 7.5, 3); fs(c, '#fff', 2.8); c.beginPath(); c.moveTo(mxx, 22); c.lineTo(mxx, 29); c.lineWidth = 1.8; c.stroke(); }
    else if (mood === 'worry' || mood === 'dizzy') { c.beginPath(); c.moveTo(mxx - 8, 27); c.quadraticCurveTo(mxx - 3, 21, mxx, 26); c.quadraticCurveTo(mxx + 3, 30, mxx + 8, 25); c.stroke(); } else { c.beginPath(); c.arc(mxx, 20, 8, .45, Math.PI - .45); c.stroke(); }
    // front hair
    if (girl) { c.beginPath(); c.moveTo(-39, 6); c.quadraticCurveTo(-45, -36, 0, -45); c.quadraticCurveTo(45, -36, 39, 6); c.quadraticCurveTo(33, -12, 22 + f * 5, -20); c.quadraticCurveTo(6 + f * 8, -12, -8 + f * 9, -23); c.quadraticCurveTo(-24, -12, -30, -9); c.quadraticCurveTo(-37, -4, -39, 6); c.closePath(); fs(c, HAIR, L); }
    else { c.beginPath(); c.moveTo(-41, 2); c.quadraticCurveTo(-48, -32, -22, -43); c.lineTo(-16, -52); c.lineTo(-4, -46); c.lineTo(8, -55); c.lineTo(15, -45); c.lineTo(29, -46); c.quadraticCurveTo(47, -28, 41, 2); c.lineTo(33, -15); c.lineTo(24 + f * 5, -7); c.lineTo(16 + f * 5, -19); c.lineTo(3 + f * 6, -6); c.lineTo(-7 + f * 5, -19); c.lineTo(-19 + f * 4, -7); c.lineTo(-29, -17); c.closePath(); c.lineJoin = 'round'; fs(c, HAIR, L); }
    c.beginPath(); c.moveTo(-26, -28); c.quadraticCurveTo(-10, -39, 12, -37); c.lineWidth = 5; c.lineCap = 'round'; c.strokeStyle = 'rgba(255,255,255,.65)'; c.stroke();
    if (girl && p.hat === 'none') { c.save(); c.translate(21, -37); c.rotate(.35); for (const d of [-1, 1]) { c.beginPath(); c.moveTo(0, 0); c.quadraticCurveTo(d * 16, -17, d * 21, -4); c.quadraticCurveTo(d * 21, 11, 0, 0); c.closePath(); fs(c, '#33d1c4', 3); } el(c, 0, 0, 5); fs(c, '#1ea79c', 2.6); c.restore(); }
    c.restore();
    // the cushion, then the arms in front of it
    const wide = (p.big > 0 || v.rush ? 1.45 : 1) * (v.wide = lerp(v.wide || 1, 1, .1));
    c.save(); c.translate(lean * 40, KK.GEO.PAD + by * .9); c.rotate(-lean * .5 + (v.mood === 'dizzy' ? Math.sin(t * 9) * .06 : 0)); A.pad(c, p.pad, sq, wide, p.flat > 0, t, v.rush); c.restore();
    c.save(); c.translate(head[0], head[1]); c.rotate(lean * .4); c.translate(0, -38); A.hat(c, p.hat, t); c.restore();
    for (const d of [-1, 1]) {
      const a = [neck[0] + d * 20, neck[1] + 12], h = [d * 60 + lean * 40, handY - 9 - d * lean * 30], b = ik(a, h, 41, 41, d > 0 ? 1 : -1);
      limb(c, [a, b[0]], 14, shirt); limb(c, [b[0], b[1]], 11, SK); el(c, b[1][0], b[1][1], 9.4); fs(c, SK, 3.6); c.beginPath(); c.moveTo(b[1][0] - 3, b[1][1] - 7); c.lineTo(b[1][0] - 3, b[1][1] - 1); c.moveTo(b[1][0] + 3, b[1][1] - 7); c.lineTo(b[1][0] + 3, b[1][1] - 1); c.lineWidth = 1.8; c.strokeStyle = '#c77e5c'; c.stroke();
    }
    c.restore();
  };

  // ---- Rascal the raccoon, in his window (origin = window centre) ---------------------------------------------------------------
  A.rascal = function (c, r, t, robo) {
    const L = 4; let up = 0, arm = 0; const st = r.st, k = r.t;
    if (st === 'hide') up = 0; else if (st === 'wind') { up = Math.min(1, k * 7); arm = -Math.min(1, k * 2.2); } else if (st === 'throw') { up = 1 - Math.max(0, k - .22) * 4; arm = Math.min(1, k * 14); } else if (st === 'laugh') up = Math.min(1, k * 7); else if (st === 'panic') up = 1; else if (st === 'boom') up = 1;
    if (up <= 0) return;
    c.save(); c.beginPath(); c.rect(-54, -200, 330, 262); c.clip(); c.translate(6, 78 - up * 78 + (st === 'laugh' ? Math.abs(Math.sin(k * 16)) * -9 : 0)); if (st === 'panic') c.translate(Math.sin(t * 50) * 3, 0); const lean = arm * .2; c.rotate(lean);
    const fur = st === 'boom' ? '#54506a' : '#8d93a8';
    blob(c, [[-34, 74], [-36, 20], [0, 6], [36, 20], [34, 74]]); fs(c, '#7b2fd0', L);           // cape
    blob(c, [[-22, 74], [-24, 26], [0, 14], [24, 26], [22, 74]]); fs(c, fur, L); el(c, 0, 52, 15, 24); fs(c, '#d9dcea');
    if (st === 'laugh') for (const d of [-1, 1]) { limb(c, [[d * 22, 28], [d * 40, 44], [d * 14, 50]], 11, fur); el(c, d * 14, 50, 7); fs(c, '#3b3650', 3); }
    else if (st === 'panic') for (const d of [-1, 1]) { limb(c, [[d * 22, 28], [d * 46, 4 + Math.sin(t * 40) * 6]], 11, fur); el(c, d * 47, 0 + Math.sin(t * 40) * 6, 8); fs(c, '#3b3650', 3); }
    else { limb(c, [[-20, 30], [-38, 52]], 11, fur); const a = lerp(-1.75, .1, (arm + 1) / 2), hx = 20 + Math.cos(a) * 52, hy = 24 + Math.sin(a) * 52; limb(c, [[20, 28], [hx, hy]], 11, fur); el(c, hx, hy, 9); fs(c, '#3b3650', 3); if (st === 'wind') { c.save(); c.translate(hx, hy - 24); c.rotate(-lean); A.thing(c, { kind: r.kind, type: r.type, look: r.look, x: 0, y: 0, rot: Math.sin(t * 20) * .1, r: KK.TYPES[r.type].r }, t, { mood: 'scared', s: .8 }); c.restore(); } }
    // head
    c.save(); c.translate(0, -14); for (const d of [-1, 1]) { el(c, d * 28, -26, 12, 13); fs(c, fur, L); el(c, d * 28, -25, 6, 7); fs(c, '#3b3650'); }
    blob(c, [[-46, 4], [-36, -30], [0, -40], [36, -30], [46, 4], [26, 24], [0, 30], [-26, 24]]); fs(c, fur, L);
    blob(c, [[-40, 2], [-28, -16], [-6, -8], [0, -4], [6, -8], [28, -16], [40, 2], [24, 14], [0, 6], [-24, 14]]); fs(c, '#3b3650');
    for (const d of [-1, 1]) { c.beginPath(); c.moveTo(d * 8, -14); c.quadraticCurveTo(d * 24, -27, d * 37, -9); c.lineWidth = 6; c.strokeStyle = '#eef0fa'; c.lineCap = 'round'; c.stroke(); }
    el(c, 3, 15, 15, 11); fs(c, '#eef0fa'); el(c, 5, 8, 7, 5); fs(c, INK); el(c, 3, 6.4, 2, 1.4); fs(c, '#fff');
    if (st === 'laugh') { for (const d of [-1, 1]) { c.beginPath(); c.arc(d * 19, 0, 7, Math.PI * 1.1, Math.PI * 1.9); c.lineWidth = 4; c.strokeStyle = '#fff'; c.stroke(); } c.beginPath(); c.moveTo(-9, 16); c.lineTo(16, 16); c.quadraticCurveTo(4, 36, -9, 16); fs(c, '#8c1f3f', 3); }
    else if (st === 'boom') { for (const d of [-1, 1]) { c.beginPath(); c.moveTo(d * 19 - 6, -6); c.lineTo(d * 19 + 6, 6); c.moveTo(d * 19 + 6, -6); c.lineTo(d * 19 - 6, 6); c.lineWidth = 4; c.strokeStyle = '#fff'; c.stroke(); } el(c, 4, 22, 6, 4); fs(c, '#8c1f3f', 2.6); }
    else { for (const d of [-1, 1]) { el(c, d * 19, 0, 8.4, st === 'panic' ? 11 : 8); fs(c, '#fff8d6', 2.6); el(c, d * 19 + 2.6, 1, st === 'panic' ? 2.4 : 4); fs(c, INK); if (st !== 'panic') { c.beginPath(); c.moveTo(d * 9, -5); c.lineTo(d * 29, -11); c.lineWidth = 5; c.strokeStyle = INK; c.stroke(); } } c.beginPath(); if (st === 'panic') { el(c, 4, 22, 9, 7); fs(c, '#8c1f3f', 3); } else { c.moveTo(-6, 17); c.quadraticCurveTo(8, 27, 20, 13); c.lineWidth = 3; c.strokeStyle = INK; c.stroke(); poly(c, [[10, 19], [16, 17], [14, 24]]); fs(c, '#fff', 1.6); } }
    c.save(); c.translate(0, -34); rr(c, -26, -8, 52, 13, 6); fs(c, '#6b4a2e', 3); for (const d of [-1, 1]) { el(c, d * 13, -2, 11, 10); fs(c, '#ffcf4d', 3.4); el(c, d * 13, -2, 7, 6.4); fs(c, '#7fe4ff'); el(c, d * 13 - 2, -4, 2.4, 1.8); fs(c, '#fff'); } c.restore();
    if (st === 'boom') for (let i = 0; i < 7; i++) { const a = i * 1.1 + t; c.beginPath(); c.arc(Math.cos(a) * 24, Math.sin(a * 1.3) * 20, 15, a, a + 3); c.lineWidth = 5; c.strokeStyle = ['#ff5b9d', '#4db4ff', '#ffe14d', '#4fd975'][i % 4]; c.stroke(); }
    c.restore(); c.restore();
  };

  // ---- Mama Mittens ---------------------------------------------------------------------------------------------------------------
  /* st: idle catch wind throw cheer mega; anger 0-1 */
  A.mama = function (c, x, y, st, k, t, anger, s) {
    const L = 4.4 / (s || 1) ** .3, mega = st === 'mega', hot = mega ? 1 : anger; c.save(); c.translate(x, y); c.scale(s || 1, s || 1); if (hot > .7) c.translate(Math.sin(t * 45) * 2 * hot, 0);
    const br = Math.sin(t * 3) * 2, fur = A.mix('#fff6ea', '#ff7a5c', Math.round(hot * hot * 5) / 8), or = A.mix('#f59a3e', '#d9301f', Math.round(hot * 6) / 8), dk = '#5b4a5e'; let rot = 0, hop = 0;
    if (st === 'catch') rot = -.32 * Math.sin(Math.min(1, k / .5) * Math.PI); if (st === 'cheer') hop = -Math.abs(Math.sin(k * 9)) * 34; if (st === 'wind') rot = .22; if (st === 'throw') rot = -.3; c.translate(0, hop); c.rotate(rot);
    limb(c, [[42, -14], [98, -20 + Math.sin(t * (2 + hot * 8)) * 12], [92, -78 + Math.sin(t * (2 + hot * 8)) * 10]], 24, or); el(c, 92, -84 + Math.sin(t * (2 + hot * 8)) * 10, 14, 17); fs(c, '#fff', L);
    const n = 26, P = []; for (let i = 0; i < n; i++) { const a = i / n * TAU, sp = i % 2 ? (mega ? 24 : 7 + hot * 8) : 0; P.push([Math.cos(a) * (62 + sp + br), -58 + Math.sin(a) * (60 + sp)]); } if (mega || hot > .6) poly(c, P); else blob(c, P); c.lineJoin = 'round'; fs(c, fur, L);
    el(c, -30, -84, 24, 30, .3); fs(c, or); el(c, 36, -38, 22, 26, -.3); fs(c, dk); el(c, 0, -34, 32, 34); fs(c, '#fffdf8');
    rr(c, -32, -106, 64, 15, 7); fs(c, '#ff4d6d', L * .8); el(c, 0, -92, 10); fs(c, '#ffe14d', L * .8);
    const arm = (d, hx, hy) => { limb(c, [[d * 44, -86], [(d * 44 + hx) / 2 + d * 14, (-86 + hy) / 2], [hx, hy]], 22, d < 0 ? or : fur); el(c, hx, hy, 15); fs(c, '#fff', L); };
    if (st === 'catch') { const q = Math.sin(Math.min(1, k / .5) * Math.PI); arm(-1, -62 - q * 46, -60 - q * 28); arm(1, 44, -36); } else if (st === 'wind') { arm(-1, -26, -236); arm(1, 30, -236); } else if (st === 'throw') { arm(-1, -112, -118); arm(1, -84, -150); } else if (st === 'cheer') { arm(-1, -64, -170 + Math.sin(t * 20) * 8); arm(1, 64, -170 - Math.sin(t * 20) * 8); } else if (mega) { arm(-1, -92, -120 + Math.sin(t * 22) * 30); arm(1, 92, -120 - Math.sin(t * 22) * 30); } else if (hot > .4) { arm(-1, -48, -44); arm(1, 48, -44); } else { arm(-1, -34, -52 + br); arm(1, 34, -52 + br); }
    for (const d of [-1, 1]) { el(c, d * 30, 0, 24, 13); fs(c, '#fff', L); for (const q of [-7, 0, 7]) { c.beginPath(); c.moveTo(d * 30 + q, 0); c.lineTo(d * 30 + q, 8); c.lineWidth = 2.4; c.strokeStyle = INK; c.stroke(); } }
    c.translate(0, -150 + br * .6); if (mega) c.scale(1.12, 1.12);
    for (const d of [-1, 1]) { const fl = hot * 14; c.beginPath(); c.moveTo(d * 52, -12); c.quadraticCurveTo(d * (58 + fl), -50 + fl, d * (50 + fl), -72 + fl); c.quadraticCurveTo(d * 24, -58, d * 12, -40); c.closePath(); fs(c, d < 0 ? or : dk, L); c.beginPath(); c.moveTo(d * 43, -26); c.lineTo(d * (45 + fl), -55 + fl); c.lineTo(d * 23, -42); c.closePath(); fs(c, '#ff9db5'); }
    const H = []; for (let i = 0; i < 28; i++) { const a = i / 28 * TAU, cheek = Math.abs(Math.cos(a)) > .75 && Math.sin(a) > -.2 ? 10 : 0, sp = i % 2 ? (cheek ? 9 : 0) + hot * 7 : 0; H.push([Math.cos(a) * (58 + cheek + sp), Math.sin(a) * (47 + sp)]); } blob(c, H); fs(c, fur, L);
    c.save(); blob(c, H); c.clip(); el(c, -40, -30, 38, 30, .4); fs(c, or); el(c, 42, -34, 36, 26, -.4); fs(c, dk); el(c, 0, 22, 32, 24); fs(c, '#fffdf8'); c.restore();
    if (st === 'cheer') catEyes(c, 0, -4, 2, '#3fae5a', 'happy', 0, 0, 12); else for (const d of [-1, 1]) { const ex = d * 25; el(c, ex, -5, 15, mega ? 17 : 15 - hot * 3); fs(c, mega ? '#ffef5c' : '#fff', L * .8); c.save(); c.clip(); el(c, ex - 2 + (mega ? Math.sin(t * 30) * 3 : -3), -3, mega ? 4 : 10, mega ? 12 : 12); fs(c, mega ? '#c01020' : '#3fae5a'); el(c, ex - 3, -2, mega ? 2 : 5, 8); fs(c, INK); const lid = hot * 13; c.fillStyle = or; c.beginPath(); c.moveTo(ex - 20, -26); c.lineTo(ex + 20, -26); c.lineTo(ex + 20, -21 + (d < 0 ? lid * 1.5 : lid * .3)); c.lineTo(ex - 20, -21 + (d < 0 ? lid * .3 : lid * 1.5)); c.fill(); c.restore(); if (hot > .2) { c.beginPath(); c.moveTo(d * 8, -14 - 6 + hot * 8); c.lineTo(d * 42, -24 - hot * 8); c.lineWidth = 7; c.lineCap = 'round'; c.strokeStyle = INK; c.stroke(); } el(c, ex + 3, -10, 3.6); fs(c, '#fff'); }
    if (hot < .5) { c.beginPath(); for (const d of [-1, 1]) for (const q of [0, 1, 2]) { c.moveTo(d * (36 + q * 2), -13 + q * 4); c.lineTo(d * (45 + q * 2), -18 + q * 5); } c.lineWidth = 2.6; c.strokeStyle = INK; c.stroke(); }
    poly(c, [[-8, 10], [8, 10], [0, 18]]); c.lineJoin = 'round'; fs(c, '#ff7f9f', L * .7);
    if (mega) { c.beginPath(); c.moveTo(-34, 20); c.quadraticCurveTo(0, 12, 34, 20); c.quadraticCurveTo(28, 58, 0, 58); c.quadraticCurveTo(-28, 58, -34, 20); fs(c, '#7a1030', L); c.fillStyle = '#fff'; for (const q of [-24, 24]) { poly(c, [[q - 7, 19], [q + 7, 19], [q, 38]]); c.fill(); } el(c, 0, 50, 16, 8); fs(c, '#ff7f9f'); }
    else if (hot > .5) { rr(c, -16, 23, 32, 11, 4); fs(c, '#fff', L * .7); c.beginPath(); for (const q of [-8, 0, 8]) { c.moveTo(q, 23); c.lineTo(q, 34); } c.lineWidth = 2; c.stroke(); } else { c.beginPath(); c.moveTo(-14, 22); c.quadraticCurveTo(-7, 31, 0, 19); c.quadraticCurveTo(7, 31, 14, 22); c.lineWidth = 3.4; c.strokeStyle = INK; c.lineCap = 'round'; c.stroke(); }
    c.strokeStyle = 'rgba(42,22,54,.6)'; c.lineWidth = 2.2; for (const d of [-1, 1]) for (const a of [-3, 5]) { c.beginPath(); c.moveTo(d * 38, 14 + a); c.lineTo(d * 76, 10 + a * 2.6); c.stroke(); }
    if (hot > .3) { c.save(); c.translate(44, -52); c.scale(hot, hot); c.strokeStyle = '#ff2f4a'; c.lineWidth = 6; for (let i = 0; i < 4; i++) { c.rotate(Math.PI / 2); c.beginPath(); c.arc(13, 13, 9, Math.PI, Math.PI * 1.5); c.stroke(); } c.restore(); }
    c.restore();
  };

  // ---- everything else that gets thrown ---------------------------------------------------------------------------------------------
  A.yarn = function (c, r, t, lit) { el(c, 0, 0, r, r); fs(c, rgrad(c, -r * .3, -r * .4, r * .1, r * 1.3, '#ff9ad0', '#f0408f', '#a01468'), 4.4); c.save(); el(c, 0, 0, r - 2, r - 2); c.clip(); c.lineWidth = 3; c.strokeStyle = 'rgba(255,215,238,.8)'; for (let i = -3; i < 4; i++) { c.beginPath(); c.arc(i * r * .28 - r, -r * .5, r * 1.3, -.6, 1.1); c.stroke(); } c.strokeStyle = 'rgba(120,10,80,.5)'; for (let i = -2; i < 4; i++) { c.beginPath(); c.arc(r * .8, i * r * .3 + r, r * 1.2, 3.1, 4.8); c.stroke(); } c.restore(); limb(c, [[r * .3, -r * .9], [r * .6, -r * 1.35], [r * .95, -r * 1.25]], 5, '#ffe9b0'); if (lit) { const q = 9 + Math.sin(t * 40) * 3; A.star(c, r * .98, -r * 1.28, q * 1.7, 8, .45, t * 9); fs(c, '#ffb01f'); A.star(c, r * .98, -r * 1.28, q, 6, .5, -t * 12); fs(c, '#fffbd0'); } };
  A.power = function (c, k, t) {
    const P = KK.POWERS[k]; el(c, 0, 0, 38, 38); c.fillStyle = rgrad(c, -8, -10, 4, 40, 'rgba(255,255,255,.55)', P.color + 'aa', P.color); c.fill(); c.lineWidth = 4; c.strokeStyle = INK; c.stroke(); c.lineWidth = 3; c.strokeStyle = 'rgba(255,255,255,.9)'; c.beginPath(); c.arc(0, 0, 31, 3.4, 4.5); c.stroke();
    c.save(); c.scale(1.05, 1.05); if (k === 'heart') { const s = 1 + Math.sin(t * 8) * .08; c.scale(s, s); c.beginPath(); c.moveTo(0, 17); c.bezierCurveTo(-28, -2, -14, -22, 0, -8); c.bezierCurveTo(14, -22, 28, -2, 0, 17); fs(c, '#ff3355', 3.4); }
    if (k === 'mag') { for (const a of [-1.1, 0, 1.1]) { c.save(); c.rotate(a); c.beginPath(); c.moveTo(0, 10); c.quadraticCurveTo(-13, -6, 0, -21); c.quadraticCurveTo(13, -6, 0, 10); fs(c, '#2fb552', 3); c.beginPath(); c.moveTo(0, 8); c.lineTo(0, -13); c.lineWidth = 2; c.strokeStyle = '#c8ffd2'; c.stroke(); c.restore(); } limb(c, [[0, 8], [2, 20]], 4, '#2fb552'); }
    if (k === 'big') { rr(c, -22, -7, 44, 15, 8); fs(c, '#fff', 3); for (const d of [-1, 1]) { poly(c, [[d * 14, -14], [d * 26, -19], [d * 21, -9]]); fs(c, '#ffe14d', 2.4); poly(c, [[d * 14, 15], [d * 26, 20], [d * 21, 10]]); fs(c, '#ffe14d', 2.4); } }
    if (k === 'slow') { c.beginPath(); c.arc(3, 0, 17, .7, 5.2); c.arc(11, -4, 14, 4.6, 1.2, true); c.closePath(); fs(c, '#fff3a8', 3); c.font = '900 15px Lilita One, sans-serif'; c.fillStyle = INK; c.fillText('z', 8, 2 + Math.sin(t * 4) * 2); }
    if (k === 'shoe') { poly(c, [[5, -23], [-14, 3], [-2, 3], [-6, 22], [14, -5], [2, -5]]); c.lineJoin = 'round'; fs(c, '#fff36b', 3.6); } c.restore();
  };
  A.duck = function (c, t) { el(c, -2, 10, 29, 19); fs(c, '#ffd93b', 4); c.beginPath(); c.moveTo(-28, 4); c.lineTo(-41, -9); c.lineTo(-18, -4); fs(c, '#ffd93b', 4); el(c, 13, -14, 18, 17); fs(c, '#ffd93b', 4); el(c, -6, 11, 13, 8, -.2); fs(c, '#ffb81f', 2.6); c.beginPath(); c.moveTo(27, -18); c.quadraticCurveTo(45, -15, 43, -9); c.quadraticCurveTo(33, -4, 26, -8); c.closePath(); fs(c, '#ff7a2f', 3); el(c, 17, -18, 4.4, 5.4); fs(c, INK); el(c, 18.4, -20, 1.7); fs(c, '#fff'); el(c, 6, -24, 6, 3, -.5); fs(c, 'rgba(255,255,255,.7)'); };
  A.cactus = function (c, t) { limb(c, [[-12, 6], [-29, 4], [-28, -12]], 13, '#46b35a'); limb(c, [[12, 0], [30, -2], [28, -20]], 13, '#46b35a'); rr(c, -15, -36, 30, 60, 15); fs(c, '#4fc466', 4); c.strokeStyle = '#eaffd8'; c.lineWidth = 2.6; c.lineCap = 'round'; for (let i = 0; i < 9; i++) { const x = (i % 3 - 1) * 9, y = -26 + Math.floor(i / 3) * 15; c.beginPath(); c.moveTo(x - 3, y - 3); c.lineTo(x + 3, y + 3); c.moveTo(x + 3, y - 3); c.lineTo(x - 3, y + 3); c.stroke(); } poly(c, [[-19, 16], [19, 16], [14, 36], [-14, 36]]); fs(c, '#e0703a', 4); for (const d of [-1, 1]) { el(c, d * 6, -9, 3.2, 4.4); fs(c, INK); c.beginPath(); c.moveTo(d * 2, -17); c.lineTo(d * 11, -20); c.lineWidth = 3; c.strokeStyle = INK; c.stroke(); } c.beginPath(); c.arc(0, 6, 5, Math.PI * 1.15, Math.PI * 1.85); c.lineWidth = 3; c.strokeStyle = INK; c.stroke(); el(c, 4, -38, 8, 6); fs(c, '#ff7ac0', 3); };
  /* any sim entity */
  A.thing = function (c, e, t, o) {
    o = o || {}; const s = o.s || 1;
    if (e.kind === 'kit') return A.kitten(c, e.look, { x: e.x, y: e.y - 8 * s, s: e.r / 34 * s * 1.08, rot: e.rot, t: t + e.look, mood: o.mood, pose: o.pose, lx: o.lx, ly: o.ly, sx: o.sx, sy: o.sy, flip: o.flip });
    c.save(); c.translate(e.x, e.y); c.rotate(e.rot || 0); c.scale(s * (o.sx || 1), s * (o.sy || 1));
    if (e.kind === 'bomb') A.yarn(c, 38, t, true); else if (e.kind === 'duck') A.duck(c, t); else if (e.kind === 'cactus') A.cactus(c, t); else if (e.kind === 'pow') { c.rotate(-(e.rot || 0)); A.power(c, e.look, t); } c.restore();
  };
})();
