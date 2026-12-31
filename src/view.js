/* Katchin' Kittens - the view: camera, drawing order, reactions to what the simulation reports, and the score display. */
(function () {
  const KK = window.KK, A = KK.Art, W = KK.World, S = KK.Snd, G = KK.GEO, TAU = Math.PI * 2, clamp = KK.clamp, lerp = KK.lerp;
  const cache = {}; let cacheK = 0;
  const layers = (i, k) => { if (cacheK !== k) { for (const q in cache) delete cache[q]; cacheK = k; } if (!cache[i]) { const ids = Object.keys(cache); if (ids.length > 1) delete cache[ids[0]]; cache[i] = W.build(i, k); } return cache[i]; };
  const MAMA = [2205, -446];

  class View {
    constructor(sim, o) {
      this.sim = sim; this.o = o || {}; this.fx = new KK.FX(); this.cam = { x: 0, vw: 1778, init: false }; this.t = 0; this.banner = null; this.rushA = 0; this.shown = [0, 0]; this.seats = []; this.dark = 0; this.shot = 0;
      this.ps = sim.players.map(p => ({ f: p.face, ph: 0, tail: [[0, 0, 0, 0], [0, 0, 0, 0]], blink: 0, nb: 2, mood: 'smile', lx: 0, ly: -1, wide: 1, cheer: 0, px: p.x })); this.mamaX = MAMA[0]; this.tut = 0; this.lastId = 0;
    }
    say(s, sub, col, life) { this.banner = { s, sub, col: col || '#ffe14d', t: 0, life: life || 2 }; }

    // ---- reactions ------------------------------------------------------------------------------------------------------------
    event(e) {
      const [, n, x, y, a, b] = e, fx = this.fx, sim = this.sim, quiet = this.o.demo, P = (k, o) => { if (!quiet) S.play(k, Object.assign({ pan: (x - this.cam.x - this.cam.vw / 2) / this.cam.vw * 1.6 }, o)); }, th = W.THEMES[sim.world];
      switch (n) {
        case 'round': { this.seats = sim.round === 0 || sim.mode === 'endless' ? [] : this.seats; const boss = sim.mode === 'adv' && sim.world === 4 && sim.round === 3; if (!quiet) { this.say(sim.mode === 'vs' ? 'SIBLING SHOWDOWN!' : sim.mode === 'endless' ? 'WAVE ' + (sim.round + 1) : boss ? 'ROBO-RASCAL!' : 'ROUND ' + (sim.round + 1), sim.mode === 'vs' ? 'Bounce a kitten the most to win it!' : boss ? 'Three yarn bombs to stop him!' : sim.round === 0 || sim.mode === 'endless' ? sim.w.sub : ['', 'More kittens!', 'Here comes trouble!', 'Last round! Get them all!'][sim.round], '#ffe14d', 2.1); P('fan'); } break; }
        case 'bounce': {
          const p = b & 1, sup = b & 2, ch = b & 4, w = this.ps[a]; w.wide = 1.12; fx.puff(x, y + 26, sup ? 10 : 5); fx.ring(x, y + 20, sup ? 130 : 80, sup ? '#ffe14d' : '#fff', sup ? 14 : 8, .3);
          P(sup ? 'boingbig' : ch ? 'thump' : 'boing', { pitch: ch ? .7 : 1 + Math.random() * .12 }); if (Math.random() < .4) P('mew'); if (ch) fx.kick(.35);
          if (p) { fx.stars(x, y, 7); P('perfect', { k: Math.min(12, sim.streak) }); fx.say(x, y - 50, 'PURRFECT!', '#ffe14d', 36, { rot: -.06, life: .7 }); } else if (sup) fx.say(x, y - 50, 'SUPER BOUNCE!', '#7fe4ff', 40, { rot: .05 }); this.bonus(x, y, b); break; }
        case 'bonus': this.bonus(x, y, b); break;
        case 'jump': P('jump'); fx.puff(x, 0, 4, 'rgba(255,255,255,.9)'); break;
        case 'land': fx.puff(x, 0, 3, 'rgba(255,255,255,.8)'); break;
        case 'dash': P('dash'); fx.puff(x - b * 30, -10, 6); break;
        case 'launch': P('launch'); fx.ring(x, y + 20, 160, '#7fe4ff', 14, .4); fx.say(x, y - 60, 'SIBLING LAUNCH!', '#7fe4ff', 40); break;
        case 'toss': P('toss'); if (a === 'kit') P('meow', { pitch: b === 'chonk' ? .55 : 1.1 }); if (a === 'cactus') { P('uhoh'); fx.say(x + 70, y - 40, 'WATCH OUT!', '#ff5b6e', 30); } if (a === 'bomb') P('fuse'); break;
        case 'save': {
          P('save', { k: Math.min(12, sim.streak) }); P('purr'); fx.hearts(x, y - 20, 7); fx.stars(x, y, 8); fx.say(x - 40, y - 90, '+' + a, '#fff', 44, { rot: -.05 }); for (const w of this.ps) w.cheer = .8; if (this.seats.length < 6) this.seats.push(b); else this.seats[(Math.random() * 6) | 0] = b;
          if (this.o.onSave) this.o.onSave(b); break; }
        case 'streak': fx.say(this.cam.x + this.cam.vw / 2, -640, a >= 5 ? 'CAT-TASTIC!  x5' : ['', '', 'NICE STREAK!  x2', 'PAWESOME!  x3', 'MEOWNIFICENT!  x4'][a], '#ffe14d', 58, { life: 1.4, vy: -40 }); P('star', { k: a * 2 }); break;
        case 'drop': P('splat'); P('sad'); fx.puff(x, -6, 12); fx.ring(x, 0, 110, '#fff', 9, .35); fx.kick(.4); fx.say(x, -120, ['Oof!', 'Hmph!', 'Rude!', 'My tail!'][(Math.random() * 4) | 0], '#ffb3c1', 34); if (Math.random() < .6) P('laugh'); if (b >= 4) fx.say(x, -180, 'Streak lost', '#c9c9e0', 28); if (sim.mode !== 'vs' && sim.patience === 1 && !quiet) this.say('MAMA IS GETTING ANGRY!', 'One more drop is OK. Then... run!', '#ff5b6e', 1.7); break;
        case 'power': P('power'); fx.ring(x, y, 150, KK.POWERS[a].color, 16, .5); fx.stars(x, y, 12, [KK.POWERS[a].color, '#fff']); fx.say(x, y - 80, KK.POWERS[a].name, KK.POWERS[a].color, 44, { life: 1.2 }); if (a === 'slow') P('purr'); break;
        case 'rush': P('rush'); fx.flash = .7; fx.confetti(this.cam.x + this.cam.vw / 2, -500, 60, 700); if (!quiet) this.say('RAINBOW RUSH!', 'Double points! Giant cushion!', '#ff7ac0', 1.5); break;
        case 'usebomb': if (!quiet) this.say('YARN BOMB COMING!', 'Bounce it to Mama!', '#ff7ac0', 1.9); P('uhoh'); break;
        case 'gotbomb': P('mama'); fx.stars(x, y, 12); if (!quiet) this.say('GO MAMA!', '', '#ffe14d', 1.2); break;
        case 'pitch': P('dash'); P('mama'); break;
        case 'boom': P('boom'); P('star', { k: 0 }); fx.kick(1.3); fx.flash = 1; fx.freeze = .09; fx.yarn(x + 60, y, 70); fx.confetti(x + 200, y - 100, 60, 260); fx.ring(x, y, 520, '#fff', 40, .6); fx.ring(x, y, 380, '#ff7ac0', 30, .8); fx.puff(x, y, 18, '#ffd3ea'); fx.say(x + 260, y - 60, a < b ? 'DIRECT HIT ' + a + ' / ' + b : 'KA-YARN!', '#ffe14d', 80, { life: 1.5, rot: -.08 }); for (const w of this.ps) w.cheer = 3; break;
        case 'clear': if (!quiet) this.say(sim.mode === 'endless' ? 'WAVE CLEAR!' : 'ROUND CLEAR!', '+' + a + (sim.mode === 'adv' ? ' for a calm Mama' : ' bonus'), '#4fd975', 3); P('fan'); fx.confetti(this.cam.x + this.cam.vw / 2, -700, 110, this.cam.vw / 2); for (const w of this.ps) w.cheer = 3.4; break;
        case 'bang': P('boom'); fx.kick(.9); fx.flash = .5; fx.yarn(x, -20, 40); fx.ring(x, -20, 260, '#ff7ac0', 24, .5); fx.say(x, -200, 'TANGLED!', '#ff7ac0', 54); break;
        case 'bubble': fx.bubble(x, y, a); P('pop'); break;
        case 'pop': P('pop'); fx.puff(x, y, 12); fx.stars(x, y, 6, ['#fff']); fx.say(x, y - 60, 'POP! Flat cushion!', '#ff5b6e', 38); fx.kick(.3); break;
        case 'mega': P('roar'); if (!quiet) this.say('MEGA MAMA!!', 'RUN!!!', '#ff3b4e', 3.4); fx.kick(1.2); fx.flash = .6; S.duck(.3); break;
        case 'quack': P('quack'); P('save'); fx.stars(x, y, 12); fx.say(x - 60, y - 40, 'QUACK! +' + a, '#ffe14d', 46); break;
        case 'squeak': P('squeak'); break; case 'thud': P('thump'); fx.puff(x, 0, 5); break; case 'bonk': P('bonk'); fx.stars(x, y, 4); break;
        case 'bump': P('bump'); fx.ring(x, y, 110, '#fff', 12, .3); fx.stars(x, y, 6, ['#ff7ac0', '#7fe4ff', '#ffe14d']); this['bmp' + a] = this.t; break; case 'poof': fx.puff(x, y, 6); break;
        case 'win': P('fan'); break; case 'over': P(sim.mode === 'vs' ? 'fan' : 'lose'); break;
      }
    }
    bonus(x, y, b) { const fx = this.fx; if (b & 8) fx.say(x, y - 100, 'TEAMWORK! +50', '#a8ff6a', 34, { life: .9 }); if (b & 16 && !(b & 1)) fx.say(x, y - 60, 'Keep it up!', '#ff9ad0', 32); if (b & 32) S.play('squeak'); }

    // ---- once per frame ---------------------------------------------------------------------------------------------------------
    update(dt) {
      const sim = this.sim, fx = this.fx; this.t += dt; fx.step(dt);
      for (const e of sim.events) if (e[0] > this.lastId) { this.lastId = e[0]; this.event(e); } while (sim.inbox.length) this.event(sim.inbox.shift());
      if (this.banner) { this.banner.t += dt; if (this.banner.t > this.banner.life) this.banner = null; }
      this.rushA = clamp(this.rushA + (sim.rush > 0 ? dt : -dt) * 3, 0, 1);
      for (let i = 0; i < 2; i++) this.shown[i] += (sim.score[i] - this.shown[i]) * Math.min(1, dt * 9);
      sim.players.forEach((p, i) => {
        const v = this.ps[i], sp = Math.abs(p.vx); v.f += (p.face * (sp > 40 ? 1 : .45) - v.f) * Math.min(1, dt * 12); v.ph += dt * sp * .030 * Math.sign(p.vx || 1) * p.face; if (sp < 30) v.ph *= .8;
        v.cheer = Math.max(0, v.cheer - dt); v.nb -= dt; if (v.nb < 0) { v.blink = .13; v.nb = 1.5 + Math.random() * 3; } v.blink = Math.max(0, v.blink - dt); v.rush = sim.rush > 0;
        let near = null, nd = 1e9, dang = 0; for (const e of sim.ents) if (e.st === 'fly') { const d = Math.hypot(e.x - p.x, e.y + 130); if (d < nd) { nd = d; near = e; } if (e.kind === 'kit' && e.vy > 300 && e.y > -420 && Math.abs(e.x - p.x) > 160) dang = 1; }
        const tx = near ? clamp((near.x - p.x) / 260, -1, 1) : p.face * .4, ty = near ? clamp((near.y + 130) / 260, -1, .6) : 0; v.lx += (tx - v.lx) * dt * 14; v.ly += (ty - v.ly) * dt * 14;
        v.mood = p.stun > 0 ? 'dizzy' : sim.phase === 'mega' ? 'wow' : v.cheer > 0 || sim.phase === 'clear' ? 'cheer' : p.sq > .18 ? 'effort' : p.air ? 'wow' : dang ? 'worry' : sp > 300 ? 'effort' : 'smile';
        for (let k = 0; k < 2; k++) { const q = v.tail[k], ax = -p.vx * .045, ay = -p.vy * .03 - Math.abs(Math.sin(v.ph)) * sp * .012; q[2] += ((ax - q[0]) * 130 - q[2] * 9) * dt; q[3] += ((ay - q[1]) * 130 - q[3] * 9) * dt; q[0] = clamp(q[0] + q[2] * dt, -34, 34); q[1] = clamp(q[1] + q[3] * dt, -40, 26); }
        if ((p.dash > 0 || p.shoe > 0 && sp > 300) && Math.random() < dt * 60) fx.add({ k: 'spark', x: p.x - p.face * 30, y: p.y - 30 - Math.random() * 150, life: .35, s: 26, col: p.shoe > 0 ? '#ffe14d' : '#9fe8ff' });
      });
      for (const e of sim.ents) if (e.st === 'fly' && Math.random() < dt * 40) { const T = e.type; if (T === 'gold') fx.add({ k: 'spark', x: e.x + (Math.random() - .5) * 60, y: e.y + (Math.random() - .5) * 60, life: .5, s: 22, col: '#ffe98a' }); else if (T === 'uni') fx.add({ k: 'star', x: e.x, y: e.y + 8, vx: -e.vx * .2, life: .6, s: 11, col: ['#ff6b9d', '#ffc24d', '#5fe0a0', '#69b4ff', '#c08bff'][(Math.random() * 5) | 0] }); else if (T === 'zoom') fx.add({ k: 'streak', x: e.x - 20, y: e.y + (Math.random() - .5) * 40, vx: e.vx * 2, vy: e.vy * .5, life: .25, s: 9, col: '#ffe14d' }); else if (e.kind === 'bomb') fx.add({ k: 'spark', x: e.x + 30, y: e.y - 44, vy: -60, life: .5, s: 24, col: '#ffb01f' }); }
      const wi = sim.windAt(sim.t); if (Math.abs(wi) > 20 && Math.random() < dt * 50) fx.add({ k: 'streak', x: this.cam.x + Math.random() * this.cam.vw, y: -Math.random() * 850, vx: wi * 22, vy: 60, life: .5, s: 5, col: 'rgba(255,255,255,.8)' });
      // lights out in the manor
      let want = 0; if (sim.w.gim === 'dark' && (sim.phase === 'play' || sim.phase === 'bomb') && (sim.round > 0 || sim.mode !== 'adv' || sim.t > 25)) { const c = sim.t % 17; want = c > 8 && c < 15 ? 1 : 0; if (want && !this.wasDark && !this.o.demo) { S.play('thunder'); fx.flash = 1; } this.wasDark = want; } this.dark += (want - this.dark) * Math.min(1, dt * 4);
      S.heat = this.o.demo ? 0 : sim.rush > 0 ? 2 : sim.phase === 'bomb' || sim.mode === 'vs' && sim.time < 20 ? 1 : 0;
    }

    camera(dt, asp) {
      const sim = this.sim, c = this.cam, n = sim.players.length, me = this.o.focus == null ? -1 : this.o.focus; const min = asp < 1 ? 1000 : Math.min(2100, 1000 * asp); let vw = min, tx;
      if (n > 1 && me < 0) { const a = sim.players[0].x, b = sim.players[1].x; vw = clamp(Math.abs(a - b) + 1000, min, Math.max(min, asp < 1 ? 1700 : 2440)); tx = (a + b) / 2; }
      else { const p = sim.players[Math.max(0, me)]; tx = p.x; let s = null, st = 9; for (const e of sim.ents) if (e.st === 'fly' && e.kind !== 'pow') { const l = sim.landing(e, G.PAD); if (l.t < st && !l.goal) { st = l.t; s = l.x; } } if (s != null) tx += clamp((s - p.x) * .42, -vw * .24, vw * .24); }
      if (sim.phase === 'pitch') tx = sim.mama.st === 'throw' ? lerp(1900, 300, clamp(sim.mama.t / .7, 0, 1)) : sim.mama.st === 'cheer' ? 300 : 2100; else if (sim.phase === 'mega' && sim.pt < 1.05) tx = 2100; else if (sim.phase === 'intro' && sim.mode !== 'vs' && !this.o.demo) tx = lerp(100, tx, clamp((sim.pt - .8) / 1.2, 0, 1)); if (this.o.demo) { vw = Math.max(min, 1700); tx = 1100 + Math.sin(this.t * .12) * 380; }
      const k = c.init ? 1 - Math.exp(-dt * (sim.phase === 'pitch' || sim.phase === 'mega' ? 8 : 4.2)) : 1; c.vw += (vw - c.vw) * (c.init ? 1 - Math.exp(-dt * 2.2) : 1); c.init = true;
      const L = -110, R = 2510, half = c.vw / 2; tx = R - L <= c.vw ? (L + R) / 2 : clamp(tx, L + half, R - half); c.x += (tx - half - c.x) * k;
    }

    draw(ctx, PW, PH, dt, ui) {
      const sim = this.sim, asp = PW / PH, t = this.t, fx = this.fx; this.camera(dt, asp); const cam = this.cam, k = PW / cam.vw, vh = PH / k, ground = asp < 1 ? this.o.demo ? .56 : .70 : this.o.demo ? .63 : .865; const L = layers(sim.world, Math.min(1.5, Math.round(PW / Math.min(1778, Math.max(1000, 1000 * asp)) * 4) / 4)), T = L.T;
      const sx = (Math.sin(t * 71) + Math.sin(t * 43)) * 13 * fx.shake * fx.shake, sy = (Math.sin(t * 57) + Math.cos(t * 37)) * 11 * fx.shake * fx.shake, v = { x: cam.x + sx, y: -vh * ground + sy, w: cam.vw, h: vh }; this.v = v; this.k = k;
      const c = ctx; c.setTransform(k, 0, 0, k, -v.x * k, -v.y * k); c.lineJoin = 'round'; c.lineCap = 'butt';
      W.sky(c, L, v, t, sim.world === 2 ? fx.flash : 0);
      const par = (f, fn) => { c.save(); c.translate((v.x + v.w / 2 - 1150) * (1 - f), 0); fn(); c.restore(); };
      par(.35, () => W.put(c, L.far)); par(.62, () => { W.live(c, L, t); W.put(c, L.mid); });
      W.put(c, L.ground); if (v.y + v.h > 410) { c.fillStyle = T.ground[2]; c.fillRect(v.x, 400, v.w, v.y + v.h - 400); }
      this.towerDraw(c, L, t); this.castleDraw(c, L, t); W.mood(c, L, v, t);
      if (sim.w.gim === 'bump' && (sim.round > 0 || sim.mode !== 'adv')) for (const b of sim.bumpers()) { const q = 1 + Math.max(0, .3 - (t - (this['bmp' + b.i] || -9))) * 1.2; c.save(); c.translate(b.x, b.y); c.scale(q, 2 - q); c.beginPath(); c.moveTo(-54, 34); c.quadraticCurveTo(-58, -46, 0, -52); c.quadraticCurveTo(58, -46, 54, 34); c.quadraticCurveTo(0, 50, -54, 34); A.fs(c, b.i ? '#5fe08a' : '#ff5fa2', 5); A.el(c, -18, -24, 16, 9, -.5); A.fs(c, 'rgba(255,255,255,.7)'); c.fillStyle = '#fff'; for (let i = 0; i < 14; i++) c.fillRect(-42 + (i * 37 % 84), -34 + (i * 23 % 62), 4, 4); for (const d of [-15, 15]) { A.el(c, d, 2, 5, 7); A.fs(c, A.INK); } c.beginPath(); c.arc(0, 11, 9, .2, 2.94); c.lineWidth = 3.4; c.strokeStyle = A.INK; c.stroke(); c.restore(); }
      this.markers(c, t);
      for (const e of sim.ents) if (e.st === 'fly' || e.st === 'limbo') { const h = clamp(1 + e.y / 1000, .25, 1); A.el(c, e.x + (e.ox || 0), 12, e.r * 1.25 * h, 9 * h); c.fillStyle = T.shadow; c.fill(); }
      sim.players.forEach(p => { A.el(c, p.x, 10, 62 * (1 + p.y / 900), 12); c.fillStyle = T.shadow; c.fill(); });
      if (sim.world === 3) { c.save(); c.globalAlpha = .13; c.scale(1, -.55); sim.players.forEach((p, i) => A.kid(c, p, this.ps[i], t)); c.restore(); }
      for (const e of sim.ents) if (e.st !== 'fly') this.ent(c, e, t);
      const ord = sim.players.map((p, i) => i).sort((a, b) => sim.players[a].y - sim.players[b].y); for (const i of ord) { const p = sim.players[i]; if (p.dash > 0) { c.save(); c.globalAlpha = .25; for (const d of [2, 1]) { c.translate(-p.face * 42, 0); A.kid(c, p, this.ps[i], t); } c.restore(); } A.kid(c, p, this.ps[i], t); if (sim.players.length > 1 && !this.o.demo) { const you = this.o.focus === i; c.save(); c.translate(p.x, p.y + 38); KK.text(c, (p.char === 'm' ? 'MICHAEL' : 'ISABELLE') + (you ? ' (YOU)' : p.cpu ? ' (CPU)' : ''), 0, 0, 22, p.char === 'm' ? '#9fd0ff' : '#ffb3dc'); c.restore(); } }
      for (const e of sim.ents) if (e.st === 'fly') this.ent(c, e, t);
      if (sim.phase === 'mega') this.mega(c, t);
      fx.draw(c, t); this.ambient(c, L, v, t, dt);
      par(1.18, () => { c.translate(0, 40); if (asp >= 1 && !this.o.demo) W.put(c, L.front); });
      if (this.dark > .02) this.night(c, PW, PH, k, v, t);
      fx.words(c);
      c.setTransform(1, 0, 0, 1, 0, 0);
      if (this.vigW !== PW || this.vigH !== PH) { this.vigW = PW; this.vigH = PH; this.vig = A.rgrad(c, PW / 2, PH / 2, Math.min(PW, PH) * .45, Math.hypot(PW, PH) * .56, 'rgba(30,5,60,0)', 'rgba(30,5,60,.42)'); } c.fillStyle = this.vig; c.fillRect(0, 0, PW, PH);
      if (this.rushA > 0) { const g = c.createLinearGradient(0, 0, PW, 0), n = 6; for (let i = 0; i <= n; i++) g.addColorStop(i / n, `hsl(${(t * 220 + i * 60) % 360},95%,65%)`); c.save(); c.globalAlpha = this.rushA * (.65 + Math.sin(t * 12) * .15); c.strokeStyle = g; c.lineWidth = Math.min(PW, PH) * .035; c.strokeRect(0, 0, PW, PH); c.restore(); }
      if (fx.flash > 0 && sim.world !== 2) { c.fillStyle = `rgba(255,255,255,${fx.flash * .55})`; c.fillRect(0, 0, PW, PH); }
      if (!this.o.demo) this.hud(c, PW, PH, t, ui);
    }

    ent(c, e, t) {
      const ph = this.sim.phase, o = {}, q = { kind: e.kind, type: e.type, look: e.look, r: e.r, x: e.x + (e.ox || 0), y: e.y + (e.oy || 0), rot: e.rot };
      if (e.kind === 'kit') {
        const age = this.sim.t - (e.lb || -9);
        if (e.st === 'fly') { q.rot = Math.sin(e.rot) * .5; o.mood = age < .22 ? 'squint' : e.vy < -80 ? 'happy' : e.y > -520 && e.vy > 250 ? 'scared' : 'calm'; if (age < .3) { const s = Math.sin(age / .3 * Math.PI * 2) * (1 - age / .3) * .32; o.sx = 1 + s; o.sy = 1 - s; } else { const s = Math.min(.14, Math.abs(e.vy) / 9000); o.sx = 1 - s; o.sy = 1 + s; } o.lx = .5; o.ly = e.vy > 0 ? 1 : -.6; }
        else if (e.st === 'limbo') { o.sx = 1.3; o.sy = .7; o.mood = 'squint'; }
        else if (e.st === 'splat') { const s = Math.max(0, 1 - e.stt * 4); o.sx = 1 + s * .7; o.sy = 1 - s * .6; o.pose = 'sit'; o.mood = e.stt < .7 ? 'dizzy' : 'grumpy'; q.y = -40 * o.sy * e.r / 34 + 8; q.rot = 0; for (let i = 0; i < 3 && e.stt < .75; i++) { const a = t * 6 + i * 2.1; A.star(c, q.x + Math.cos(a) * 38, q.y - 48 + Math.sin(a) * 9, 9, 5, .45, a); A.fs(c, '#ffe14d', 3); } }
        else if (e.st === 'run') { o.pose = 'run'; o.flip = true; o.mood = 'grumpy'; q.y = -34 * e.r / 34 - Math.abs(Math.sin(t * 13)) * 12; q.rot = 0; if (Math.random() < .25) this.fx.puff(q.x + 30, 0, 1); }
        else if (e.st === 'funnel') { const s = Math.max(.3, 1 - e.stt * 2); o.s = s; o.mood = 'happy'; q.rot += e.stt * 12; }
        if (e.type === 'ninja' && e.st === 'fly' && age > .5) { const a = clamp(Math.abs(((this.sim.t * .8 + e.id) % 1.6) - .8) * 3 - .3, .1, 1); c.globalAlpha = a; }
        if (e.type === 'gold' || e.type === 'uni') { c.fillStyle = A.rgrad(c, q.x, q.y, 6, 92, e.type === 'gold' ? 'rgba(255,230,110,.7)' : 'rgba(255,180,240,.65)', 'rgba(255,255,255,0)'); A.el(c, q.x, q.y, 92); c.fill(); }
      } else if (e.st === 'funnel') { o.s = Math.max(.3, 1 - e.stt * 2); }
      if (e.kind === 'bomb') { c.fillStyle = A.rgrad(c, q.x, q.y, 10, 110, 'rgba(255,120,200,.55)', 'rgba(255,120,200,0)'); A.el(c, q.x, q.y, 110); c.fill(); q.rot = Math.sin(e.rot) * .3; }
      if (e.kind === 'pow') q.y += Math.sin(t * 5) * 4; if (e.st === 'ground' && e.stt > (e.kind === 'pow' ? 3 : 1) && Math.sin(t * 30) > 0) c.globalAlpha = .3;
      A.thing(c, q, t, o); c.globalAlpha = 1;
    }
    markers(c, t) {
      if (this.o.demo || KK.opts && !KK.opts.guide) return; const sim = this.sim;
      for (const e of sim.ents) {
        if (e.st !== 'fly') continue; const l = sim.landing(e, G.PAD); if (l.goal || l.t <= 0 || l.t > 2.4) continue; const u = 1 - clamp(l.t / 1.6, 0, 1), bad = e.kind === 'cactus', col = bad ? '#ff3b4e' : e.kind === 'pow' ? KK.POWERS[e.look].color : e.kind === 'bomb' ? '#ff7ac0' : '#fff'; const x = l.x + (e.ox || 0);
        c.save(); c.globalAlpha = .28 + u * .65; c.beginPath(); c.ellipse(x, 14, 74 - u * 24, 17 - u * 5, 0, 0, TAU); c.lineWidth = 4 + u * 4; c.strokeStyle = col; c.setLineDash([16, 10]); c.lineDashOffset = -t * 40; c.stroke(); c.setLineDash([]);
        if (bad) { c.lineWidth = 7; c.beginPath(); c.moveTo(x - 18, 8); c.lineTo(x + 18, 20); c.moveTo(x + 18, 8); c.lineTo(x - 18, 20); c.stroke(); } else { c.translate(x, 14); c.scale(1, .32); A.paw(c, 0, 0, 26, col); } c.restore();
      }
    }
    towerDraw(c, L, t) {
      const sim = this.sim, r = sim.rascal; W.put(c, L.tower); const w = G.WIN[r.win], boss = sim.mode === 'adv' && sim.world === 4 && sim.round === 3;
      // his flag
      c.save(); c.translate(168, sim.world === 4 ? -1090 : -1094); if (sim.world !== 4) { A.limb(c, [[0, 6], [0, -90]], 7, '#e8cfa0'); c.beginPath(); c.moveTo(4, -90); for (let i = 0; i <= 8; i++) c.lineTo(4 + i * 13, -90 + Math.sin(t * 6 - i * .7) * i * 1.1); for (let i = 8; i >= 0; i--) c.lineTo(4 + i * 13, -36 + Math.sin(t * 6 - i * .7) * i * 1.1); c.closePath(); A.fs(c, '#7b2fd0', 4); c.translate(54, -62 + Math.sin(t * 6 - 3) * 3); for (const d of [-1, 1]) { A.el(c, d * 9, -9, 5); A.fs(c, '#fff'); } A.el(c, 0, 0, 14, 11); A.fs(c, '#fff'); A.el(c, 0, -1, 12, 5); A.fs(c, A.INK); for (const d of [-1, 1]) { A.el(c, d * 5, -1, 2); A.fs(c, '#fff'); } } c.restore();
      if (boss && sim.hits) for (let i = 0; i < sim.hits; i++) { c.save(); c.translate(120 + i * 70, -640 + i * 210); for (let q = 0; q < 6; q++) { c.beginPath(); c.arc((q % 3 - 1) * 26, Math.floor(q / 3) * 24, 22, q, q + 4.4); c.lineWidth = 11; c.strokeStyle = A.INK; c.stroke(); c.lineWidth = 6; c.strokeStyle = ['#ff5b9d', '#4db4ff', '#ffe14d'][q % 3]; c.stroke(); } c.restore(); if (Math.random() < .1) this.fx.add({ k: 'puff', x: 120 + i * 70, y: -640 + i * 210, vy: -90, vx: 10, life: 1.2, s: 34, col: 'rgba(60,50,80,.7)' }); }
      c.save(); c.translate(w.x - 20, w.y); if (sim.phase !== 'mega' || r.st === 'laugh') A.rascal(c, r, t, boss); c.restore(); W.put(c, L.sill);
    }
    castleDraw(c, L, t) {
      const sim = this.sim, m = sim.mama; W.put(c, L.castle);
      this.seats.forEach((l, i) => { const s = W.SEATS[i], hop = Math.abs(Math.sin(t * 3 + i * 1.7)) * 4 * (sim.phase === 'clear' ? 4 : 1); c.save(); c.beginPath(); c.rect(s[0] - 40, s[1] - 80, 80, 103); c.clip(); A.kitten(c, l, { x: s[0], y: s[1] + 2 - hop, s: .78, pose: 'sit', t: t + i, mood: sim.phase === 'clear' || (t + i * 1.3) % 5 < 1 ? 'happy' : 'calm', lx: -.7, ly: -.3 }); c.restore(); });
      const an = sim.mode === 'vs' ? 0 : 1 - sim.patience / 4;
      if (sim.phase !== 'mega') { if (m.st === 'wind') { c.save(); c.translate(MAMA[0] + 58, MAMA[1] - 268); A.yarn(c, 40, t, true); c.restore(); } A.mama(c, MAMA[0], MAMA[1], m.st === 'idle' && sim.phase === 'clear' ? 'cheer' : m.st, m.st === 'cheer' || sim.phase === 'clear' ? t : m.t, t, m.st === 'idle' ? an : 0, .96); }
      if (m.st === 'throw' && sim.phase === 'pitch') { const q = clamp(m.t / .8, 0, 1), x = lerp(MAMA[0] - 60, 240, q), y = lerp(-690, -520, q) - Math.sin(q * Math.PI) * 150; c.save(); c.translate(x, y); c.rotate(-t * 16); A.yarn(c, 44, t, true); c.restore(); for (let i = 0; i < 3; i++) this.fx.add({ k: 'star', x: x + 30, y: y + (Math.random() - .5) * 50, vx: 140, life: .7, s: 14, col: ['#ff7ac0', '#ffe14d', '#fff'][i] }); }
      W.put(c, L.funnel); if (sim.ents.some(e => e.st === 'funnel')) { for (const e of sim.ents) if (e.st === 'funnel') this.ent(c, e, t); } W.funnelLip(c);
    }
    mega(c, t) {
      const sim = this.sim, p = sim.pt, g = sim.players.reduce((a, q) => a + q.x, 0) / sim.players.length; if (p < 1.1) { const s = .96 + clamp(p, 0, 1) * .5; A.mama(c, MAMA[0] + Math.sin(t * 60) * 5, MAMA[1], 'mega', p, t, 1, s); this.mamaX = MAMA[0]; return; }
      const u = clamp((p - 1.1) / .9, 0, 1), near = g - 340 * clamp(Math.sin(Math.min(p, 4) * 2.6) * 2.5, -1, 1), k = u * u * (3 - 2 * u); this.mamaX = p < 4 ? lerp(MAMA[0], near, k) : lerp(near, 2700, (p - 4) / .6); const hop = p < 1.6 ? -446 * (1 - (p - 1.1) * 2) - Math.sin((p - 1.1) * TAU) * 220 : -Math.abs(Math.sin(t * 11)) * 60; if (p > 1.6 && Math.abs(Math.sin(t * 11)) < .12) { this.fx.kick(.32); this.fx.puff(this.mamaX, 0, 4); } A.mama(c, this.mamaX, Math.min(0, hop) + 6, 'mega', p, t, 1, 1.75);
    }
    ambient(c, L, v, t, dt) {
      const i = L.i, n = i === 3 ? 70 : 26; if (i === 0 || i === 1 || i === 2 || i === 3) for (let q = 0; q < n; q++) {
        const a = q * 127.1, sp = i === 3 ? 70 + q % 5 * 26 : 14, x = v.x + (((a * 7.7 + Math.sin(t * .8 + q) * 40 + t * (i === 3 ? 26 + this.sim.windAt(this.sim.t) * 1.2 : 16) - v.x * .5) % v.w) + v.w) % v.w, y = i === 3 ? v.y + ((a * 3.1 + t * sp) % v.h) : -40 - ((a * 5.3 + t * sp) % 760);
        if (i === 3) { c.fillStyle = 'rgba(255,255,255,.9)'; A.el(c, x, y, 2.4 + q % 4 * 1.3); c.fill(); } else { const g = .25 + .75 * Math.abs(Math.sin(t * 1.8 + q)); c.globalAlpha = g; c.fillStyle = ['rgba(255,250,190,.9)', 'rgba(255,200,235,.9)', 'rgba(170,255,120,.95)'][i]; A.el(c, x, y, i === 2 ? 4 : 3); c.fill(); c.globalAlpha = g * .25; A.el(c, x, y, 11); c.fill(); c.globalAlpha = 1; }
      }
    }
    night(c, PW, PH, k, v, t) {
      const q = 5, w = Math.ceil(PW / q), h = Math.ceil(PH / q); if (!this.nc) this.nc = document.createElement('canvas'); const n = this.nc; if (n.width !== w || n.height !== h) { n.width = w; n.height = h; } const d = n.getContext('2d'); d.globalCompositeOperation = 'source-over'; d.clearRect(0, 0, w, h); d.fillStyle = `rgba(8,2,30,${.90 * this.dark})`; d.fillRect(0, 0, w, h); d.globalCompositeOperation = 'destination-out';
      const hole = (x, y, r) => { const X = (x - v.x) * k / q, Y = (y - v.y) * k / q, R = r * k / q; d.fillStyle = A.rgrad(d, X, Y, R * .35, R, 'rgba(0,0,0,1)', 'rgba(0,0,0,0)'); d.fillRect(X - R, Y - R, R * 2, R * 2); }; for (const p of this.sim.players) hole(p.x, p.y - 130, 300 + Math.sin(t * 9) * 6); hole(2160, -440, 380); for (const e of this.sim.ents) if (e.kind !== 'kit' && e.st === 'fly') hole(e.x, e.y, 130);
      c.save(); c.setTransform(1, 0, 0, 1, 0, 0); c.imageSmoothingEnabled = true; c.drawImage(n, 0, 0, PW, PH); c.restore();
      c.save(); c.globalAlpha = this.dark; for (const e of this.sim.ents) if (e.kind === 'kit' && e.st === 'fly') { const col = KK.ALBUM[e.look].eye, s = e.r / 34; for (const x of [-12, 12]) { c.fillStyle = A.rgrad(c, e.x + x * s, e.y - 18 * s, 1, 26 * s, '#fff', col, 'rgba(0,0,0,0)'); A.el(c, e.x + x * s, e.y - 18 * s, 26 * s); c.fill(); A.el(c, e.x + x * s, e.y - 18 * s, 7 * s, 9 * s); A.fs(c, col); A.el(c, e.x + x * s, e.y - 18 * s, 2.4 * s, 7 * s); A.fs(c, '#0a0420'); } } c.restore();
    }

    // ---- score display -------------------------------------------------------------------------------------------------------------
    hud(c, PW, PH, t, ui) {
      const sim = this.sim, dpr = ui.dpr, W0 = PW / dpr, H0 = PH / dpr, port = W0 < H0, u = clamp(Math.min(W0 / (port ? 560 : 1000), H0 / 620), .5, 1.5) * dpr; c.save(); c.scale(u, u); const w = PW / u, h = PH / u, X = KK.text, sl = (ui.safe && ui.safe.l || 0) * dpr / u, st = (ui.safe && ui.safe.t || 0) * dpr / u; c.translate(0, st); const edge = Math.max(70, 64 * dpr / u) + (ui.safe && ui.safe.r || 0) * dpr / u;
      const face = (ch, x, y, s) => { c.save(); c.beginPath(); c.arc(x, y, 30 * s, 0, TAU); A.fs(c, ch === 'm' ? '#7fc0ff' : '#ffa6d6', 4); c.clip(); c.translate(x, y + 132 * s * .62 + 4); c.scale(s * .62, s * .62); const p = sim.players.find(q => q.char === ch) || sim.players[0]; A.kid(c, Object.assign({}, p, { x: 0, y: 0, vx: 0, vy: 0, sq: 0, dash: 0, air: false, stun: 0, pad: 'mallow', big: 0 }), Object.assign({}, this.ps[sim.players.indexOf(p)], { f: .4, ph: 0, rush: false }), t); c.restore(); };
      if (sim.mode === 'vs') {
        [0, 1].forEach(i => { const p = sim.players[i], x = i ? w - edge - 52 : 52 + sl, lead = sim.score[i] >= sim.score[1 - i]; face(p.char, x, 46, 1); X(c, Math.round(this.shown[i]).toLocaleString('en-US'), x + (i ? -44 : 44), 40, 38, lead ? '#ffe14d' : '#fff', i ? 'right' : 'left'); X(c, sim.saves[i] + ' saved', x + (i ? -44 : 44), 70, 18, '#d8e8ff', i ? 'right' : 'left'); });
        const s = Math.ceil(sim.time); X(c, Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'), w / 2, port ? 118 : 46, s <= 10 ? 58 + Math.sin(t * 12) * 5 : 50, s <= 10 ? '#ff5b6e' : '#fff'); if (s <= 10 && s !== this.lastS && sim.phase === 'play') { this.lastS = s; S.play('tick'); }
      } else {
        X(c, Math.round(this.shown[0]).toLocaleString('en-US'), 22 + sl, 34, 44, '#fff', 'left'); const m = sim.mult(); if (sim.streak > 0) X(c, 'x' + m + '   streak ' + sim.streak, 24 + sl, 92, 21, m > 1 ? '#ffe14d' : '#fff', 'left');
        // purr power
        const bx = 24 + sl, by = 60, bw = 190; A.rr(c, bx, by, bw, 16, 8); A.fs(c, 'rgba(42,22,54,.75)', 4); const q = sim.rush > 0 ? sim.rush / 9 : sim.meter; if (q > .02) { A.rr(c, bx + 2, by + 2, Math.max(12, (bw - 4) * q), 12, 6); const g = c.createLinearGradient(bx, 0, bx + bw, 0); if (sim.rush > 0) for (let i = 0; i < 6; i++) g.addColorStop(i / 5, `hsl(${(t * 300 + i * 60) % 360},95%,65%)`); else { g.addColorStop(0, '#ff7ac0'); g.addColorStop(1, '#ffe14d'); } c.fillStyle = g; c.fill(); } A.paw(c, bx + bw + 16, by + 6, 13 + (q > .85 ? Math.sin(t * 14) * 2 : 0), '#ff7ac0');
        // progress to the bomb
        const cx = w / 2, cy = port ? 128 : 30, pw = port ? 300 : 280; X(c, sim.mode === 'endless' ? 'WAVE ' + (sim.round + 1) : sim.w.name.toUpperCase() + '  ' + (sim.round + 1) + ' / 4', cx, cy, 21, '#fff'); A.rr(c, cx - pw / 2, cy + 18, pw, 20, 10); A.fs(c, 'rgba(42,22,54,.75)', 4); const pr = clamp(sim.saved / sim.R.q, 0, 1); this.prog = lerp(this.prog || 0, pr, .15); if (this.prog > .02) { A.rr(c, cx - pw / 2 + 2, cy + 20, Math.max(16, (pw - 4) * this.prog), 16, 8); c.fillStyle = A.grad(c, 0, cy + 20, 0, cy + 36, '#a8ff6a', '#3fbf55'); c.fill(); } X(c, Math.min(sim.saved, sim.R.q) + ' / ' + sim.R.q, cx, cy + 28, 16, '#fff'); c.save(); c.translate(cx + pw / 2 + 4, cy + 28); const hot = sim.phase === 'bomb'; c.scale(.44 + (hot ? Math.sin(t * 12) * .06 : 0), .44 + (hot ? Math.sin(t * 12) * .06 : 0)); A.yarn(c, 38, t, hot); c.restore(); if (sim.R.hits > 1) X(c, 'ROBO-RASCAL  ' + '★'.repeat(sim.hits) + '☆'.repeat(sim.R.hits - sim.hits), cx, cy + 58, 20, '#ff9ad0');
        // mama's patience, lives
        const mx = w - edge - 40, my = 46, an = 1 - sim.patience / 4; c.save(); c.beginPath(); c.arc(mx, my, 34, 0, TAU); A.fs(c, ['#a8e8b0', '#d8e88a', '#ffd76a', '#ffa95c', '#ff6a5c'][4 - sim.patience] || '#fff', 4.5); c.clip(); c.translate(mx, my + 74); A.mama(c, 0, 0, 'idle', 0, t, an, .46); c.restore();
        for (let i = 0; i < 4; i++) A.paw(c, mx - 58 - i * 27, 34, 20, i < sim.patience ? '#fff' : 'rgba(42,22,54,.45)'); if (sim.mode === 'adv') for (let i = 0; i < 3; i++) { const x = mx - 58 - i * 27, y = 64, s = 9; c.beginPath(); c.moveTo(x, y + s); c.bezierCurveTo(x - s * 1.8, y - s * .2, x - s * .8, y - s * 1.4, x, y - s * .4); c.bezierCurveTo(x + s * .8, y - s * 1.4, x + s * 1.8, y - s * .2, x, y + s); A.fs(c, i < sim.lives ? '#ff4f6d' : 'rgba(42,22,54,.35)', 3); }
      }
      // things in the air that the camera cannot see
      for (const e of sim.ents) { if (e.st !== 'fly') continue; const x = (e.x + (e.ox || 0) - this.v.x) * this.k / u, y = (e.y - this.v.y) * this.k / u - st; const ox = x < -10 || x > w + 10, oy = y < -10; if (!ox && !oy) continue; const px = clamp(x, 44, w - 44), py = clamp(y, 128, h - 160), a = Math.atan2(y - py, x - px); c.save(); c.translate(px, py); c.rotate(a); c.beginPath(); c.moveTo(42, 0); c.lineTo(24, -13); c.lineTo(24, 13); c.closePath(); A.fs(c, '#fff', 4); c.rotate(-a); A.el(c, 0, 0, 28); A.fs(c, e.kind === 'cactus' ? '#ffb3b3' : e.kind === 'bomb' ? '#ffd0ea' : '#d8f0ff', 4); if (e.kind === 'kit') A.kitten(c, e.look, { x: 0, y: 7, s: .62, pose: 'peek', t, mood: 'scared' }); else A.thing(c, { kind: e.kind, look: e.look, type: e.type, x: 0, y: 0, rot: 0, r: 30 }, t, { s: .52 }); c.restore(); }
      // power timers
      let py = port ? 190 : 122; const chip = (k, v2) => { if (v2 <= 0) return; c.save(); c.translate(42 + sl, py + 14); c.scale(.5, .5); A.power(c, k, t); c.restore(); A.rr(c, 70 + sl, py + 8, 90 * Math.min(1, v2 / KK.POWERS[k].time), 11, 5); A.fs(c, KK.POWERS[k].color, 3); py += 42; }; chip('mag', sim.power.mag); chip('slow', sim.power.slow); sim.players.forEach((p, i) => { if (this.o.focus == null || this.o.focus === i) { chip('big', p.big); chip('shoe', p.shoe); } });
      this.lesson(c, w, h, t, ui); 
      const b = this.banner; if (b) { const q = b.t < .28 ? 1 + Math.sin(b.t / .28 * Math.PI) * .22 - (1 - b.t / .28) * .6 : 1, a = b.t > b.life - .25 ? (b.life - b.t) / .25 : 1, sz = Math.min(84, w / (b.s.length * .56)); c.save(); c.translate(w / 2, h * (port ? .33 : .36)); c.scale(1, clamp(a, .01, 1)); c.save(); c.scale(1, clamp(b.t * 7, 0, 1)); c.fillStyle = 'rgba(42,22,54,.55)'; c.beginPath(); c.moveTo(-w, -64); c.lineTo(w, -76); c.lineTo(w, 70); c.lineTo(-w, 82); c.fill(); c.restore(); c.rotate(-.025); c.scale(q, q); X(c, b.s, 0, b.sub ? -14 : 0, sz, b.col); if (b.sub) X(c, b.sub, 0, sz * .62, Math.min(28, w / (b.sub.length * .5)), '#fff'); c.restore(); }
      if (ui.touch) this.pads(c, w, h, t, ui, u); c.restore();
    }
    /* the first round teaches by doing */
    lesson(c, w, h, t, ui) {
      const sim = this.sim; if (sim.mode !== 'adv' || sim.world || sim.round || sim.phase !== 'play' || this.o.demo || ui.learned) return; const n = sim.saved, e = sim.ents.find(k => k.st === 'fly' && k.kind === 'kit'); let s = '';
      if (n === 0) s = !e ? 'Rascal throws the kittens. Get ready!' : e.b === 0 ? 'Get under the kitten! Follow the paw print.' : 'Yes! Bounce it all the way to Mama!'; else if (n === 1) s = ui.touch ? 'Tap JUMP just before it lands for a SUPER BOUNCE!' : 'Jump just before it lands for a SUPER BOUNCE!'; else if (n === 2) s = 'Hit it in the middle for a PURRFECT bounce!'; else s = 'Drop too many and Mama gets ANGRY...';
      KK.text(c, s, w / 2, h * .27 + Math.sin(t * 3) * 3, Math.min(30, w / (s.length * .5)), '#fff');
    }
    pads(c, w, h, t, ui, u) {
      const k = ui.dpr / u; for (const z of ui.zones || []) { c.save(); c.globalAlpha = z.on ? .85 : .42; const x = z.x * k, y = z.y * k, r = z.r * k; if (z.kind === 'stick') { A.rr(c, x - r * 1.6, y - r * .62, r * 3.2, r * 1.24, r * .62); A.fs(c, 'rgba(42,22,54,.45)', 3, '#fff'); for (const d of [-1, 1]) { c.beginPath(); c.moveTo(x + d * r * 1.35, y); c.lineTo(x + d * r * 1.02, y - r * .24); c.lineTo(x + d * r * 1.02, y + r * .24); c.closePath(); A.fs(c, '#fff'); } A.el(c, x + (z.mx || 0) * r * .8, y, r * .52); A.fs(c, z.col || '#fff', 4); A.paw(c, x + (z.mx || 0) * r * .8, y, r * .36, 'rgba(42,22,54,.55)'); } else { A.el(c, x, y, r); A.fs(c, z.kind === 'jump' ? '#4fd975' : '#4db4ff', 4); KK.text(c, z.kind === 'jump' ? 'JUMP' : 'DASH', x, y, r * .52, '#fff'); } c.restore(); }
    }
  }
  KK.View = View; KK.viewLayers = layers;
})();
