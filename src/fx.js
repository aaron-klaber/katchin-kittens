/* Katchin' Kittens - particles, shock rings, floating words, screen shake. */
(function () {
  const KK = window.KK, A = KK.Art, TAU = Math.PI * 2, R = (a, b) => a + Math.random() * (b - a), pick = (a) => a[Math.floor(Math.random() * a.length)];
  const PARTY = ['#ff4f7d', '#ffe14d', '#4db4ff', '#4fd975', '#a26bff', '#ff9a3c'];
  class FX {
    constructor() { this.p = []; this.txt = []; this.shake = 0; this.flash = 0; this.freeze = 0; this.max = 460; }
    add(o) { if (this.p.length < this.max) this.p.push(Object.assign({ t: 0, life: 1, g: 0, drag: 0, rot: 0, vr: 0, vx: 0, vy: 0, s: 8 }, o)); }
    burst(k, x, y, n, sp, o) { for (let i = 0; i < n; i++) { const a = R(0, TAU), v = R(.3, 1) * sp; this.add(Object.assign({ k, x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, life: R(.4, .9), rot: a, vr: R(-6, 6) }, typeof o === 'function' ? o(i) : o)); } }
    ring(x, y, r, col, w, life) { this.add({ k: 'ring', x, y, s: r, col: col || '#fff', w: w || 10, life: life || .4 }); }
    puff(x, y, n, col) { for (let i = 0; i < n; i++) this.add({ k: 'puff', x: x + R(-16, 16), y: y + R(-6, 6), vx: R(-190, 190), vy: R(-120, -10), drag: 3.5, life: R(.35, .7), s: R(14, 30), col: col || '#fff' }); }
    stars(x, y, n, cols) { this.burst('star', x, y, n, 460, () => ({ g: 700, s: R(9, 17), col: pick(cols || ['#ffe14d', '#fff', '#ffb01f']) })); }
    hearts(x, y, n) { for (let i = 0; i < n; i++) this.add({ k: 'heart', x: x + R(-50, 50), y: y + R(-30, 10), vx: R(-40, 40), vy: R(-190, -80), life: R(.7, 1.3), s: R(9, 18), col: pick(['#ff4f7d', '#ff8fb4']) }); }
    confetti(x, y, n, w) { for (let i = 0; i < n; i++) this.add({ k: 'conf', x: x + R(-w, w), y, vx: R(-240, 240), vy: R(-620, -100), g: 620, drag: 1.1, life: R(1.6, 3), s: R(8, 15), rot: R(0, 6), vr: R(-9, 9), col: pick(PARTY) }); }
    yarn(x, y, n) { for (let i = 0; i < n; i++) this.add({ k: 'yarn', x, y, vx: R(-820, 820), vy: R(-980, 160), g: 900, drag: 1, life: R(1.2, 2.6), s: R(16, 38), rot: R(0, 6), vr: R(-7, 7), col: pick(PARTY) }); }
    bubble(x, y, look) { this.add({ k: 'bub', x, y, vx: 170, vy: -230, life: 2.6, s: 48, look }); }
    say(x, y, s, col, size, o) { this.txt.push(Object.assign({ x, y, s, col: col || '#fff', size: size || 40, t: 0, life: 1, vy: -90 }, o)); if (this.txt.length > 26) this.txt.shift(); }
    kick(v) { this.shake = Math.min(1.4, this.shake + v); }
    step(dt) {
      this.shake = Math.max(0, this.shake - dt * 2.4); this.flash = Math.max(0, this.flash - dt * 2.6);
      for (const p of this.p) { p.t += dt; const d = Math.max(0, 1 - p.drag * dt); p.vx *= d; p.vy = p.vy * d + p.g * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.rot += p.vr * dt; if (p.y > 6 && p.g && p.vy > 0) { p.y = 6; p.vy *= -.35; p.vx *= .6; } }
      this.p = this.p.filter(p => p.t < p.life); for (const q of this.txt) { q.t += dt; q.y += q.vy * dt * Math.max(0, 1 - q.t * 1.4); } this.txt = this.txt.filter(q => q.t < q.life);
    }
    draw(c, t) {
      for (const p of this.p) {
        const k = p.t / p.life, a = 1 - k;
        if (p.k === 'ring') { c.beginPath(); c.ellipse(p.x, p.y, p.s * (1 - a * a), p.s * (1 - a * a) * (p.flat || 1), 0, 0, TAU); c.lineWidth = p.w * a; c.strokeStyle = p.col; c.stroke(); continue; }
        c.globalAlpha = Math.min(1, a * 2.2);
        if (p.k === 'puff') { c.fillStyle = p.col; c.globalAlpha = a * .8; A.el(c, p.x, p.y, p.s * (.5 + k * .8)); c.fill(); }
        else if (p.k === 'star') { A.star(c, p.x, p.y, p.s * (.4 + a * .6), 5, .48, p.rot); A.fs(c, p.col, 3); }
        else if (p.k === 'spark') { c.save(); c.globalCompositeOperation = 'lighter'; c.fillStyle = p.col; A.star(c, p.x, p.y, p.s * a, 4, .22, 0); c.fill(); c.restore(); }
        else if (p.k === 'heart') { const s = p.s; c.beginPath(); c.moveTo(p.x, p.y + s); c.bezierCurveTo(p.x - s * 1.7, p.y - s * .2, p.x - s * .8, p.y - s * 1.3, p.x, p.y - s * .4); c.bezierCurveTo(p.x + s * .8, p.y - s * 1.3, p.x + s * 1.7, p.y - s * .2, p.x, p.y + s); A.fs(c, p.col, 3); }
        else if (p.k === 'conf') { c.save(); c.translate(p.x, p.y); c.rotate(p.rot); c.scale(1, Math.cos(p.t * 9 + p.s)); c.fillStyle = p.col; c.fillRect(-p.s / 2, -p.s / 3, p.s, p.s * .66); c.restore(); }
        else if (p.k === 'yarn') { c.save(); c.translate(p.x, p.y); c.rotate(p.rot); c.beginPath(); for (let i = 0; i < 9; i++) c.lineTo((i - 4) * p.s * .3, Math.sin(i * 1.5 + p.t * 5) * p.s * .4); c.lineCap = 'round'; c.lineWidth = 9; c.strokeStyle = A.INK; c.stroke(); c.lineWidth = 5; c.strokeStyle = p.col; c.stroke(); c.restore(); }
        else if (p.k === 'bub') { A.kitten(c, p.look, { x: p.x, y: p.y, s: .85, pose: 'sit', mood: 'happy', t }); A.el(c, p.x, p.y, 54 + Math.sin(t * 5) * 2); c.fillStyle = 'rgba(180,230,255,.28)'; c.fill(); c.lineWidth = 4; c.strokeStyle = 'rgba(255,255,255,.9)'; c.stroke(); c.beginPath(); c.arc(p.x, p.y, 43, 3.6, 4.5); c.lineWidth = 6; c.stroke(); }
        else if (p.k === 'streak') { c.beginPath(); c.moveTo(p.x, p.y); c.lineTo(p.x - p.vx * .06, p.y - p.vy * .06); c.lineWidth = p.s * a; c.lineCap = 'round'; c.strokeStyle = p.col; c.stroke(); }
        c.globalAlpha = 1;
      }
    }
    words(c) { for (const q of this.txt) { const k = q.t / q.life, pop = q.t < .16 ? .4 + q.t / .16 * .8 : Math.max(1, 1.2 - (q.t - .16) * 2); c.save(); c.translate(q.x, q.y); c.rotate(q.rot || 0); c.scale(pop, pop); c.globalAlpha = k > .7 ? (1 - k) / .3 : 1; KK.text(c, q.s, 0, 0, q.size, q.col); c.restore(); } }
  }
  /* the game's lettering: chunky, outlined, with a soft drop */
  KK.text = (c, s, x, y, size, col, al, lw) => { c.font = `400 ${size}px "Lilita One", "Arial Black", Impact, sans-serif`; c.textAlign = al || 'center'; c.textBaseline = 'middle'; c.lineJoin = 'round'; c.lineWidth = lw || size * .24; c.strokeStyle = A.INK; c.strokeText(s, x, y + size * .06); c.fillStyle = col; c.fillText(s, x, y); };
  KK.FX = FX;
})();
