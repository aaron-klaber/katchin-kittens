/* Katchin' Kittens - the simulation. No drawing, no sound, no DOM: it runs at a fixed 60 steps a second in the
   browser, on the online host, as the guest's prediction, and in node for the balance tests.
   Everything that happens is pushed to sim.events so the view can react to it. */
(function (root) {
  const KK = root.KK = root.KK || {};
  const G = KK.GEO, DT = 1 / 60;
  const clamp = (v, a, b) => v < a ? a : v > b ? b : v;

  class Sim {
    constructor(o) {
      this.mode = o.mode || 'adv';                 // adv | endless | vs
      this.world = o.world || 0;
      this.round = o.round || 0;                   // adv: 0-3, endless: wave number
      this.guest = !!o.guest;                      // online guest: predicts, never decides
      this.me = o.me == null ? -1 : o.me;          // guest: my player index
      this.remote = o.remote == null ? -1 : o.remote;  // host: the player who sits at the other end
      this.claims = []; this.claimed = {}; this.inbox = []; this.lastEv = 0;
      this.seed = (o.seed || (Math.random() * 1e9)) | 0;
      this.t = 0; this.nid = 1; this.evId = 1; this.events = [];
      this.players = o.players.map((p, i) => this.makePlayer(p, i, o.players.length));
      this.score = [0, 0]; this.streak = 0; this.best = 0; this.saves = [0, 0]; this.purr = 0; this.dropsTotal = 0;
      this.lives = this.mode === 'endless' ? 1 : 3;
      this.meter = 0; this.rush = 0;
      this.saved = 0;                              // this round
      this.patience = 4;
      this.album = {};                             // looks rescued in this run
      this.time = this.mode === 'vs' ? (o.time || 90) : 0;
      this.startRound(true);
    }
    rnd() { let t = this.seed = (this.seed + 0x6D2B79F5) | 0; t = Math.imul(t ^ t >>> 15, 1 | t); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }
    ev(name, x, y, a, b) { this.events.push([this.evId++, name, Math.round(x || 0), Math.round(y || 0), a == null ? 0 : a, b == null ? 0 : b, this.t]); if (this.events.length > 90) this.events.splice(0, 40); }

    makePlayer(p, i, n) {
      return { char: p.char || (i ? 'i' : 'm'), hat: p.hat || 'none', pad: p.pad || 'mallow', cpu: !!p.cpu,
        x: n > 1 ? 780 + i * 380 : 900, y: 0, vx: 0, vy: 0, face: 1, in: { mx: 0, jump: 0, dash: 0 }, pj: 0, pd: 0,
        jt: 9, dash: 0, dcd: 0, stun: 0, flat: 0, sq: 0, sqv: 0, air: false, big: 0, shoe: 0, hitT: 9 };
    }
    get w() { return KK.WORLDS[this.world]; }
    spec() {
      let r;
      if (this.mode === 'endless') r = KK.endlessRound(this.round);
      else if (this.mode === 'vs') r = KK.versusRound();
      else r = KK.ROUNDS[this.world][this.round];
      if (this.players.length > 1 && this.mode !== 'vs') r = Object.assign({}, r, { q: Math.round(r.q * 1.3), gap: r.gap * .74, air: r.air + 1 });
      return r;
    }
    startRound(first) {
      this.R = this.spec(); this.ents = []; this.saved = 0; this.hits = 0; this.nextT = 1.0; this.bombT = -1;
      this.rascal = { win: 1, st: 'hide', t: 0, kind: 'kit', type: 'norm', look: 0 };
      this.mama = { st: 'idle', t: 0 };
      if (this.mode !== 'endless' || first) this.patience = this.mode === 'vs' ? 99 : 4;
      this.power = { mag: 0, slow: 0 }; this.drops = 0;
      this.setPhase('intro'); this.ev('round', 0, 0, this.round);
    }
    setPhase(p) { this.phase = p; this.pt = 0; }

    // ---- ballistics ---------------------------------------------------------------------------------
    grav(e) { return KK.TYPES[e.type].g * this.w.g; }
    windAt(t) { if (this.w.gim !== 'wind') return 0; const c = (t % 13), k = Math.floor(t / 13) % 2 ? -1 : 1; return c > 6 && c < 10 ? k * 95 * Math.sin((c - 6) / 4 * Math.PI) : 0; }
    /* seconds until e comes down to height y, and where */
    landing(e, y) {
      const g = this.grav(e), d = e.vy * e.vy + 2 * g * (y - e.y); if (d < 0) return { t: 0, x: e.x };
      const t = (-e.vy + Math.sqrt(d)) / g; let x = e.x + e.vx * t;
      if (x > G.WALL_R && e.x <= G.WALL_R) { const tw = (G.WALL_R - e.x) / e.vx, yw = e.y + e.vy * tw + g * tw * tw / 2; if (yw < G.FY + 40) return { t, x, goal: true }; x = G.WALL_R - (x - G.WALL_R) * .5; }
      return { t, x };
    }
    padHalf(p) { return G.HALF * (p.flat > 0 ? .55 : 1) * (p.big > 0 || this.rush > 0 ? 1.45 : 1); }

    // ---- one step -------------------------------------------------------------------------------------
    step() {
      const dt = DT; this.t += dt; this.pt += dt;
      if (this.rush > 0) { this.rush -= dt; if (this.rush <= 0) { this.rush = 0; this.ev('rushend'); } }
      for (const k in this.power) if (this.power[k] > 0) this.power[k] = Math.max(0, this.power[k] - dt);
      this.players.forEach((p, i) => {
        if (p.cpu && !this.guest) this.think(p, i);
        if (i === this.remote || this.guest && i !== this.me) this.coast(p, dt); else this.stepPlayer(p, i, dt);
      });
      const edt = dt * (this.power.slow > 0 ? .55 : 1);
      for (const e of this.ents) this.stepEnt(e, edt);
      this.ents = this.ents.filter(e => !e.dead);
      this.rascal.t += dt; this.mama.t += dt;
      if (this.mama.st === 'catch' && this.mama.t > .55) { this.mama.st = 'idle'; this.mama.t = 0; }
      if (!this.guest) this.direct(dt);
    }

    // ---- the round director -------------------------------------------------------------------------
    direct(dt) {
      const r = this.rascal;
      switch (this.phase) {
        case 'intro': if (this.pt > 2.3) this.setPhase('play'); break;
        case 'play': case 'bomb':
          if (this.mode === 'vs') { this.time -= dt; if (this.time <= 0) { this.time = 0; this.ents = []; r.st = 'hide'; this.setPhase('over'); this.ev('over'); return; } }
          if (this.phase === 'play' && this.saved >= this.R.q) { this.setPhase('bomb'); this.bombT = .6; this.ev('usebomb'); }
          this.throwing(dt); break;
        case 'pitch':     // mama has the bomb: she winds up, throws, the tower goes up
          if (this.pt > .95 && this.mama.st === 'wind') { this.mama.st = 'throw'; this.mama.t = 0; this.ev('pitch', G.FX + 90, -560); }
          if (this.pt > 1.75 && this.mama.st === 'throw') {
            this.mama.st = 'cheer'; this.mama.t = 0; this.hits++; r.st = 'boom'; r.t = 0; this.ev('boom', 220, -480, this.hits, this.R.hits);
            this.addScore(-1, 1000);
          }
          if (this.pt > 2.9) {
            if (this.hits < this.R.hits) { this.R = Object.assign({}, this.R, { gap: Math.max(1.4, this.R.gap * .85), q: Math.max(3, this.R.q - 2) }); this.saved = 0; this.nextT = .8; r.st = 'hide'; this.setPhase('play'); }
            else { this.setPhase('clear'); this.bonus = this.mode === 'adv' ? this.patience * 250 : 500; this.addScore(-1, this.bonus); this.ev('clear', 0, 0, this.bonus); }
          } break;
        case 'clear':
          if (this.pt > 3.4) {
            if (this.mode === 'endless') { this.round++; this.world = Math.floor(this.round / 2) % 5; this.patience = Math.min(4, this.patience + 1); this.startRound(); }
            else if (this.round < 3) { this.round++; this.startRound(); }
            else { this.setPhase('over'); this.win = true; this.ev('win'); }
          } break;
        case 'mega':      // too many drops: mama loses it
          if (this.pt > 4.6) { this.lives--; if (this.lives <= 0) { this.setPhase('over'); this.ev('over'); } else this.startRound(); }
          break;
      }
    }
    alive() { return this.ents.filter(e => e.st === 'fly' && e.kind !== 'pow' && e.kind !== 'cactus').length; }
    throwing(dt) {
      const r = this.rascal, R = this.R;
      if (this.bombT > 0 && this.phase === 'bomb') { this.bombT -= dt; if (this.bombT <= 0) this.nextKind = 'bomb'; }
      if (r.st === 'hide' || r.st === 'laugh') {
        this.nextT -= dt;
        if (r.st === 'laugh' && r.t < .9) return;
        const airOK = this.alive() < R.air || this.nextKind === 'bomb';
        if (this.nextT <= 0 && airOK) {
          // the fair director: only throw when every landing can still be reached in time
          if (!r.next || this.nextKind === 'bomb') { this.pick(r); r.next = this.plan(r); }
          if (!this.fair(r.next)) { this.nextT = .08; return; }
          r.st = 'wind'; r.t = 0; this.ev('peek', G.WIN[r.win].x, G.WIN[r.win].y);
        }
      } else if (r.st === 'wind') {
        if (r.t > .6) { this.toss(r); r.st = 'throw'; r.t = 0; this.nextT = R.gap * (.75 + this.rnd() * .5) * (this.phase === 'bomb' ? 1.5 : 1) - .9; }
      } else if (r.st === 'throw' && r.t > .4) { r.st = 'hide'; r.t = 0; }
      else if (r.st === 'boom' && r.t > 1.2) { r.st = 'hide'; r.t = 0; }
    }
    pick(r) {
      let w = Math.floor(this.rnd() * 3); if (w === r.win) w = (w + 1) % 3; r.win = w;
      if (this.nextKind === 'bomb') { this.nextKind = null; r.kind = 'bomb'; r.type = 'bomb'; r.look = 0; return; }
      if (this.rnd() < this.R.junk && !(this.lastJunk)) {
        this.lastJunk = true; const v = this.rnd();
        if (v < .24) { r.kind = r.type = 'cactus'; r.look = 0; }
        else if (v < .40) { r.kind = r.type = 'duck'; r.look = 0; }
        else { r.kind = 'pow'; r.type = 'pow'; const l = ['mag', 'big', 'slow', 'shoe']; if (this.patience < 4 && this.mode !== 'vs' && this.rnd() < .5) r.look = 'heart'; else r.look = l[Math.floor(this.rnd() * 4)]; }
        return;
      }
      this.lastJunk = false; r.kind = 'kit';
      const m = this.R.mix; let tot = 0; for (const k in m) tot += m[k]; let v = this.rnd() * tot; r.type = 'norm';
      for (const k in m) { v -= m[k]; if (v < 0) { r.type = k; break; } }
      const L = KK.looksFor(r.type); let l = L[Math.floor(this.rnd() * L.length)];
      if (this.ents.some(e => e.look === l) || l === this.lastLook) l = L[Math.floor(this.rnd() * L.length)];
      this.lastLook = l; r.look = l;
    }
    /* works out the throw before it is made */
    plan(r) {
      const w = G.WIN[r.win], T = KK.TYPES[r.type], g = T.g * this.w.g, up = -(430 + this.rnd() * 160) * this.w.s * (r.kind === 'pow' ? .6 : 1), y = w.y - 40, x = w.x + 70;
      const target = r.kind === 'pow' ? 700 + this.rnd() * 900 : r.kind === 'cactus' ? 560 + this.rnd() * 900 : 560 + this.rnd() * 230;
      const t = (-up + Math.sqrt(up * up + 2 * g * (G.PAD - y))) / g;
      return { x, y, vx: (target - x) / t, vy: up, t, target, vr: 2 + this.rnd() * 3 };
    }
    /* every coming landing of a thing that is due at (t, x), if it is bounced each time */
    chain(type, t, x, out) {
      const T = KK.TYPES[type], air = 2 * T.vy * this.w.s / (T.g * this.w.g), d = T.vx * (this.w.g < 1 ? .74 : 1) * air;
      for (let n = 0; n < 7 && x < G.WALL_R - 20; n++) { out.push([t, x]); t += air; x += d; }
    }
    fair(pl) {
      const r = this.rascal; if (this.mode === 'vs' || r.kind === 'pow' || r.kind === 'cactus') return true;
      const L = []; this.chain(r.type, .6 + pl.t, pl.target, L); const last = L[L.length - 1][0];
      for (const e of this.ents) if (e.st === 'fly' && e.kind !== 'pow' && e.kind !== 'cactus') { const l = this.landing(e, G.PAD); if (!l.goal) this.chain(e.type, l.t, l.x, L); }
      L.sort((a, b) => a[0] - b[0]);
      const lvl = this.mode === 'endless' ? Math.min(1, this.round / 12) : (this.world * 4 + this.round) / 19, speed = (this.players.length > 1 ? 720 : 800) * (.74 + .3 * lvl);
      const P = this.players.map(p => [0, p.x]);
      for (const [t, x] of L) {
        if (t > last) break; let b = null, bs = -1e9;
        for (const p of P) { const slack = (t - p[0]) - Math.max(0, Math.abs(x - p[1]) - 70) / speed - .12; if (slack >= 0 && (!b || Math.abs(x - p[1]) < Math.abs(x - b[1]))) { b = p; bs = slack; } }
        if (!b) return false; b[0] = t; b[1] = x;
      }
      return true;
    }
    toss(r) {
      const T = KK.TYPES[r.type], pl = r.next; r.next = null;
      const e = { id: this.nid++, kind: r.kind, type: r.type, look: r.look, x: pl.x, y: pl.y, vx: pl.vx, vy: pl.vy, r: T.r, rot: 0, vr: pl.vr, b: 0, last: -1, st: 'fly', stt: 0 };
      this.ents.push(e); this.ev('toss', e.x, e.y, r.kind, r.type);
    }

    /* a player simulated somewhere else: keep going the way they were last seen going */
    coast(p, dt) {
      for (const k of ['stun', 'flat', 'big', 'shoe', 'dcd', 'dash']) p[k] = Math.max(0, p[k] - dt); p.jt += dt; p.hitT += dt; p.seen = (p.seen || 0) + dt;
      if (p.seen < .25) { p.x = clamp(p.x + p.vx * dt, G.P_MIN, G.P_MAX); if (p.air) { p.vy += 2500 * (this.w.g < 1 ? .72 : 1) * dt; p.y = Math.min(0, p.y + p.vy * dt); } }
      p.sqv += (-p.sq * 420 - p.sqv * 16) * dt; p.sq = clamp(p.sq + p.sqv * dt, -.5, .6);
    }

    // ---- players -----------------------------------------------------------------------------------------
    stepPlayer(p, i, dt) {
      const ctl = this.phase !== 'mega' && this.phase !== 'over', ice = this.w.ice;
      p.stun = Math.max(0, p.stun - dt); p.flat = Math.max(0, p.flat - dt); p.big = Math.max(0, p.big - dt); p.shoe = Math.max(0, p.shoe - dt);
      p.dcd = Math.max(0, p.dcd - dt); p.jt += dt; p.hitT += dt;
      let mx = ctl && p.stun <= 0 ? clamp(p.in.mx, -1, 1) : 0;
      if (this.phase === 'mega') mx = this.pt > 1.4 && this.pt < 4 ? (Math.sin(this.pt * 2.6 + i * .5) > 0 ? 1 : -1) : 0;      // running for it
      const max = 800 * (p.shoe > 0 ? 1.35 : 1) * (p.stun > 0 ? .5 : 1), acc = (mx ? (ice ? 2900 : 7600) : (ice ? 1100 : 6800)) * (p.air ? .75 : 1);
      if (p.dash > 0) { p.dash -= dt; p.vx = p.face * 1650; if (p.dash <= 0) p.vx = p.face * max; }
      else { const tv = mx * max, dv = tv - p.vx; p.vx += clamp(dv, -acc * dt, acc * dt); }
      if (Math.abs(mx) > .15 && p.dash <= 0) p.face = mx > 0 ? 1 : -1;
      if (ctl && p.stun <= 0) {
        if (p.in.jump && !p.pj) p.buf = .13; p.pj = p.in.jump;
        if (p.in.dash && !p.pd && p.dcd <= 0) { p.dash = .17; p.dcd = 1.1; this.ev('dash', p.x, p.y, i, p.face); } p.pd = p.in.dash;
      }
      if (p.buf > 0) { p.buf -= dt; if (!p.air) { p.vy = -780; p.air = true; p.jt = 0; p.buf = 0; this.ev('jump', p.x, 0, i); } }
      if (p.air) {
        const py = p.y; p.vy += 2500 * (this.w.g < 1 ? .72 : 1) * dt; p.y += p.vy * dt;
        for (const q of this.players) if (q !== p && p.vy > 0) {   // land on the other one's cushion: sibling launch
          const top = q.y + G.PAD - 4; if (py <= top + 6 && p.y >= top && Math.abs(q.x - p.x) < this.padHalf(q)) { p.y = top; p.vy = -1220; p.jt = 0; q.sqv += 9; this.ev('launch', p.x, top, i); }
        }
        if (p.y >= 0) { p.y = 0; p.air = false; p.vy = 0; p.sqv += 3; this.ev('land', p.x, 0, i); }
      }
      p.x += p.vx * dt; if (p.x < G.P_MIN) { p.x = G.P_MIN; p.vx = 0; } if (p.x > G.P_MAX) { p.x = G.P_MAX; p.vx = 0; }
      p.sqv += (-p.sq * 420 - p.sqv * 16) * dt; p.sq = clamp(p.sq + p.sqv * dt, -.5, .6);        // the cushion's spring
    }

    // ---- everything that flies ------------------------------------------------------------------------
    stepEnt(e, dt) {
      e.stt += dt;
      if (e.ox) { const k = Math.exp(-dt * 11); e.ox *= k; e.oy *= k; }
      if (e.st === 'wait') return;
      if (e.st === 'limbo') { if (e.stt > .4) { e.st = 'fly'; this.drop(e, true); } return; }
      if (e.st === 'splat') { if (e.stt > 1.15) { e.st = 'run'; e.stt = 0; } return; }
      if (e.st === 'run') { e.x -= 620 * dt; if (e.x < 250) e.dead = true; return; }
      if (e.st === 'ground') { if (e.kind === 'pow') this.collect(e); if (e.stt > (e.kind === 'pow' ? 4 : 1.6)) { e.dead = true; this.ev('poof', e.x, e.y); } return; }
      if (e.st === 'funnel') { const k = Math.min(1, dt * 12); e.x += (G.FX - e.x) * k; e.y += (G.FY + e.stt * 260 - e.y) * k; if (e.stt > .32) e.dead = true; return; }
      const py = e.y, g = this.grav(e);
      let wind = this.windAt(this.t);
      e.vx += wind * dt * (e.kind === 'bomb' ? .5 : 1);
      if (this.power.mag > 0 && e.kind !== 'cactus' && e.vy > 0) {     // catnip: drift toward the nearest cushion
        let q = null, bd = 420; for (const p of this.players) { const d = Math.abs(p.x - e.x); if (d < bd) { bd = d; q = p; } }
        if (q) e.x += clamp(q.x - e.x, -1, 1) * Math.min(Math.abs(q.x - e.x), 330 * dt);
      }
      e.vy += g * dt; e.y += e.vy * dt; e.x += e.vx * dt; e.rot += e.vr * dt;
      if (e.x < G.WALL_L + e.r) { e.x = G.WALL_L + e.r; e.vx = Math.abs(e.vx); }
      if (e.kind === 'cactus' || e.kind === 'pow') { if (e.x > G.WALL_R - e.r) { e.x = G.WALL_R - e.r; e.vx = -Math.abs(e.vx); } }
      else if (e.x > G.WALL_R - e.r * .4) {
        if (e.y < G.FY + 45 || (e.y < G.FY + 110 && e.vy < 0)) { if (e.vy > 0 || e.x > G.FX + 40) return this.goal(e); }
        else { e.x = G.WALL_R - e.r * .4; e.vx = -Math.abs(e.vx) * .55; this.ev('bonk', e.x, e.y); }
      }
      if (this.w.gim === 'bump' && this.round > 0 || (this.w.gim === 'bump' && this.mode !== 'adv')) for (const b of this.bumpers()) {
        const dx = e.x - b.x, dy = e.y - b.y; if (dx * dx + dy * dy < (e.r + 52) ** 2 && (e.bt || 0) < this.t) { e.bt = this.t + .4; e.vy = -760 * this.w.s; e.vx = 150 + Math.abs(dx) * 1.2 + this.rnd() * 60; e.vr = -e.vr; this.ev('bump', b.x, b.y, b.i); }
      }
      if (e.kind === 'pow') { if (this.collect(e)) return; if (e.y > -e.r) { e.y = -e.r; e.st = 'ground'; e.stt = 0; } return; }
      if (e.vy > 0) this.players.forEach((p, i) => {
        if (e.dead || e.vy <= 0) return;
        if (i === this.remote ? e.kind !== 'cactus' : this.guest && (i !== this.me || e.kind === 'cactus')) return;
        const top = p.y + G.PAD - e.r * .72, hw = this.padHalf(p) + e.r * .62;
        const ppy = top - p.vy * dt;
        if (e.y >= top && (py <= ppy + 4 || e.y < top + 74) && Math.abs(e.x - p.x) < hw && !(e.hb && e.hb > this.t)) this.bounce(e, p, i, top, hw);
      });
      if (e.y > -e.r && e.vy > 0) this.drop(e);
    }
    bumpers() { const t = this.t, n = this.mode === 'adv' && this.round < 3 ? 1 : 2; return [{ i: 0, x: 1130 + Math.sin(t * .6) * 230, y: -620 + Math.sin(t * 1.3) * 40 }, { i: 1, x: 1130 - Math.sin(t * .6) * 330, y: -430 + Math.cos(t) * 40 }].slice(0, n); }

    bounce(e, p, i, top, hw) {
      const T = KK.TYPES[e.type], s = this.w.s, vs = this.w.g < 1 ? .74 : 1, off = clamp((e.x - p.x) / hw, -1, 1);
      e.hb = this.t + .25; p.hitT = 0;
      if (e.kind === 'cactus') { p.flat = 3; e.vy = -520; e.vx = 160 * (off >= 0 ? 1 : -1); e.st = 'fly'; e.kind = 'cactus'; e.hb = this.t + 9; p.sqv += 6; this.ev('pop', e.x, top, i); return; }
      const sup = p.y < 0 && p.vy < 60 && p.jt < .34, perfect = Math.abs(off) < .24;
      e.y = top; e.b++; e.rot = 0; e.vr = (off + .3) * 6; p.sqv += e.type === 'chonk' ? 15 : 10;
      let vy = T.vy * s, vx = T.vx * vs;
      if (sup) { vy *= 1.14; vx *= 1.42; } else if (p.flat > 0) { vy *= .78; vx *= .8; }
      e.vy = -vy; e.vx = clamp(vx + off * 130 * vs, 30, 700);
      const fl = (perfect ? 1 : 0) + (sup ? 2 : 0) + (e.type === 'chonk' ? 4 : 0);
      if (this.guest) { e.last = i; this.claims.push([e.id, e.b, Math.round(e.x), Math.round(e.y), Math.round(e.vx), Math.round(e.vy), fl, +this.t.toFixed(3)]); if (this.claims.length > 8) this.claims.shift(); e.mine = this.t; this.ev('bounce', e.x, top, i, fl); return; }
      this.award(e, i, fl, top);
    }
    /* points and glory for a bounce */
    award(e, i, fl, top) {
      const perfect = fl & 1, sup = fl & 2, combo = this.mode !== 'vs' && this.players.length > 1 && e.last >= 0 && e.last !== i && e.kind === 'kit';
      e.last = i; e.lb = this.t;
      let pts = 10; if (perfect) { pts += 25; this.purr++; this.fill(.05); } if (combo) { pts += 40; this.fill(.05); } if (e.kind === 'duck') pts += 40; if (sup) pts += 15;
      if (this.mode === 'vs') pts *= 2; (e.by = e.by || [0, 0])[i]++;      // who did the work? a showdown splits the points by it
      this.addScore(i, pts);
      this.ev('bounce', e.x, top, i, fl + (combo ? 8 : 0) + (e.kind === 'bomb' ? 16 : 0) + (e.kind === 'duck' ? 32 : 0));
    }
    /* host: the guest says they bounced something. Trust it if it can be true. late = seconds it took to get here */
    claim(q, late) {
      const [id, b, x, y, vx, vy, fl] = q; if (this.claimed[id + ':' + b]) return; this.claimed[id + ':' + b] = 1;
      const e = this.ents.find(k => k.id === id), i = this.remote; if (!e || (e.st !== 'fly' && e.st !== 'limbo') || b !== e.b + 1 || Math.abs(x - this.players[i].x) > 420) return;
      const g = this.grav(e), l = Math.min(.3, late); e.st = 'fly'; e.b = b; e.rot = 0; e.vr = 2; e.vx = clamp(vx, 20, 720); e.vy = Math.max(-1600, vy) + g * l; e.x = x + e.vx * l; e.y = y + vy * l + g * l * l / 2; e.hb = this.t + .2; this.players[i].hitT = 0;
      this.award(e, i, fl & 7, y);
    }
    /* host -> guest: the whole truth in one small message */
    snap() {
      const n = (v) => Math.round(v), d = (v) => Math.round(v * 100) / 100, ph = this.phase, r = this.rascal;
      return { t: d(this.t), ph, pt: d(this.pt), w: this.world, r: this.round, q: this.R.q, sv: this.saved, pa: this.patience, li: this.lives, sc: this.score, sk: this.streak, me: d(this.meter), ru: d(this.rush), ti: d(this.time), ht: this.hits, hs: this.R.hits, po: [d(this.power.mag), d(this.power.slow)], win: this.win ? 1 : 0, bo: this.bonus || 0, dr: this.dropsTotal, ss: this.saves, pu: this.purr, be: this.best,
        p: this.players.map(p => [n(p.x), n(p.y), n(p.vx), n(p.vy), p.face, d(p.stun), d(p.flat), d(p.big), d(p.shoe), p.air ? 1 : 0, d(p.dash)]),
        e: this.ents.map(e => [e.id, e.kind, e.type, e.look, n(e.x), n(e.y), n(e.vx), n(e.vy), d(e.rot), d(e.vr), e.b, e.st, d(e.stt), e.last]),
        ra: [r.win, r.st, d(r.t), r.kind, r.type, r.look], ma: [this.mama.st, d(this.mama.t)],
        ev: this.events.filter(e => this.t - e[6] < 1.1 && e[1] !== 'peek').slice(-22).map(e => e.slice(0, 6)) };
    }
    /* guest: take the host's snapshot, wound forward by `lead` seconds so that it shows the present */
    apply(s, lead) {
      if (s.r !== this.round || s.w !== this.world || s.ph === 'intro' && this.phase !== 'intro') this.claims = [];
      this.t = s.t + lead; this.phase = s.ph; this.pt = s.pt + lead; this.world = s.w; this.round = s.r; this.R = Object.assign({}, this.R, { q: s.q, hits: s.hs }); this.saved = s.sv; this.patience = s.pa; this.lives = s.li; this.score = s.sc; this.streak = s.sk; this.meter = s.me; this.rush = s.ru; this.time = s.ti; this.hits = s.ht; this.power = { mag: s.po[0], slow: s.po[1] }; this.win = !!s.win; this.bonus = s.bo; this.dropsTotal = s.dr; this.saves = s.ss; this.purr = s.pu; this.best = s.be;
      s.p.forEach((q, i) => { const p = this.players[i]; p.stun = q[5]; p.flat = q[6]; p.big = q[7]; p.shoe = q[8]; if (i === this.me) return; const x = q[0] + q[2] * lead; p.x += (x - p.x) * (Math.abs(x - p.x) > 300 ? 1 : .4); p.y = q[1]; p.vx = q[2]; p.vy = q[3]; p.face = q[4]; p.air = !!q[9]; p.dash = q[10]; p.seen = 0; });
      const slow = this.power.slow > 0 ? .55 : 1, old = {}; for (const e of this.ents) old[e.id] = e;
      this.ents = s.e.map(q => {
        const o = old[q[0]], fly = q[11] === 'fly';
        if (o && o.b > q[10] && o.mine && this.t - o.mine < .7) return o;                    // my bounce has not reached the host yet
        const e = { id: q[0], kind: q[1], type: q[2], look: q[3], x: q[4], y: q[5], vx: q[6], vy: q[7], rot: q[8], vr: q[9], b: q[10], st: q[11], stt: q[12], last: q[13], r: KK.TYPES[q[2]].r, ox: 0, oy: 0 };
        if (fly) { const l = lead * slow, g = this.grav(e); e.x += e.vx * l; e.y = Math.min(-e.r * .6, e.y + e.vy * l + g * l * l / 2); e.vy += g * l; if (o) { e.lb = o.b < e.b ? this.t : o.lb; if (o.b === e.b) e.rot = o.rot; } }
        if (o) { e.ox = clamp(o.x + (o.ox || 0) - e.x, -260, 260); e.oy = clamp(o.y + (o.oy || 0) - e.y, -260, 260); e.mine = o.mine; if (o.hb) e.hb = o.hb; }
        return e;
      });
      this.rascal = { win: s.ra[0], st: s.ra[1], t: s.ra[2] + lead, kind: s.ra[3], type: s.ra[4], look: s.ra[5] }; this.mama = { st: s.ma[0], t: s.ma[1] + lead };
      for (const e of s.ev) if (e[0] > this.lastEv) { this.lastEv = e[0]; if ((e[1] === 'bounce' || e[1] === 'jump' || e[1] === 'land' || e[1] === 'dash' || e[1] === 'launch') && +e[4] === this.me) { if (e[1] === 'bounce' && e[5] & 56) this.inbox.push([0, 'bonus', e[2], e[3], e[4], e[5]]); continue; } this.inbox.push(e); }
    }
    fill(v) { if (this.rush > 0 || this.phase === 'mega') return; this.meter = Math.min(1, this.meter + v); if (this.meter >= 1) { this.meter = 0; this.rush = 9; this.ev('rush'); } }
    mult() { return Math.min(5, 1 + Math.floor(this.streak / 4)) * (this.rush > 0 ? 2 : 1); }
    addScore(i, pts) { const v = pts * (this.rush > 0 ? 2 : 1); this.score[i < 0 ? 0 : this.mode === 'vs' ? i : 0] += v; return v; }

    goal(e) {
      if (this.guest) { e.st = 'funnel'; e.stt = 0; return; }
      const far = e.x - e.vx * .5; e.st = 'funnel'; e.stt = 0; const i = Math.max(0, e.last);
      this.mama.st = 'catch'; this.mama.t = 0;
      if (e.kind === 'bomb') {
        if (this.phase !== 'bomb') { this.ev('poof', e.x, e.y); return; }
        this.setPhase('pitch'); this.mama.st = 'wind'; this.mama.t = 0; this.ev('gotbomb', G.FX, G.FY);
        for (const k of this.ents) if (k !== e && k.st === 'fly' && k.kind === 'kit') { k.st = 'float'; k.dead = true; this.ev('bubble', k.x, k.y, k.look); }     // nobody gets hurt: bubbles carry the rest home
        for (const k of this.ents) if (k !== e && k.kind !== 'kit') k.dead = true;
        this.rascal.st = 'panic'; this.rascal.t = 0; this.rascal.win = 1; return;
      }
      if (e.kind === 'duck') { const v = this.addScore(i, KK.TYPES.duck.pts); this.ev('quack', G.FX, G.FY - 60, v); this.fill(.2); return; }
      this.saved++; this.saves[this.mode === 'vs' && e.by && e.by[1 - i] > e.by[i] ? 1 - i : i]++; this.streak++; this.best = Math.max(this.best, this.streak);
      const m = Math.min(5, 1 + Math.floor((this.streak - 1) / 4)), pts = KK.TYPES[e.type].pts * m; let v;
      if (this.mode === 'vs' && e.by) { const all = e.by[0] + e.by[1] || 1; v = 0; for (const k of [0, 1]) v += this.addScore(k, Math.round(pts * e.by[k] / all / 5) * 5); } else v = this.addScore(i, pts);
      this.album[e.look] = (this.album[e.look] || 0) + 1;
      this.fill(e.type === 'uni' ? 1 : e.type === 'gold' ? .35 : .11);
      this.ev('save', G.FX, G.FY - 40, v, e.look); if (this.streak % 4 === 0 && this.streak <= 16) this.ev('streak', G.FX, G.FY, this.streak / 4 + 1);
    }
    drop(e, sure) {
      e.y = -e.r * .6;
      if (!sure && this.remote >= 0 && e.kind !== 'cactus' && Math.abs(this.players[this.remote].x - e.x) < 380) { e.st = 'limbo'; e.stt = 0; return; }      // their bounce may still be on its way
      if (this.guest) { e.vy = 0; e.vx = 0; e.st = 'wait'; return; }      // the host decides
      if (e.kind === 'cactus') { e.st = 'ground'; e.stt = 0; this.ev('thud', e.x, 0); return; }
      if (e.kind === 'duck') { e.dead = true; this.ev('squeak', e.x, 0); this.ev('poof', e.x, -20); return; }
      if (e.kind === 'bomb') {
        e.dead = true; this.ev('bang', e.x, 0); this.bombT = 2.6;
        for (const p of this.players) if (Math.abs(p.x - e.x) < 230) { p.stun = 1.3; p.vx = 0; }
        return;
      }
      e.st = 'splat'; e.stt = 0; e.rot = 0; this.drops++; this.dropsTotal++; const had = this.streak; this.streak = 0;
      this.ev('drop', e.x, 0, e.look, had);
      if (this.mode === 'vs') { const i = e.last; if (i >= 0) this.score[i] = Math.max(0, this.score[i] - 50); return; }
      this.patience--; if (this.rascal.st === 'hide') { this.rascal.st = 'laugh'; this.rascal.t = 0; }
      if (this.patience < 0) { this.patience = 0; for (const k of this.ents) if (k.st === 'fly') { k.dead = true; if (k.kind === 'kit') this.ev('bubble', k.x, k.y, k.look); } this.setPhase('mega'); this.mama.st = 'mega'; this.mama.t = 0; this.rascal.st = 'laugh'; this.ev('mega', G.FX, G.FY); }
    }
    collect(e) {
      for (let i = 0; i < this.players.length; i++) {
        const p = this.players[i], hw = this.padHalf(p) + 24;
        if (Math.abs(e.x - p.x) < hw && e.y > p.y + G.PAD - 60 && e.y < p.y + 20) {
          e.dead = true; if (this.guest) return true; const k = e.look, P = KK.POWERS[k];
          if (k === 'mag' || k === 'slow') this.power[k] = P.time; else if (k === 'big') p.big = P.time; else if (k === 'shoe') p.shoe = P.time; else if (k === 'heart') this.patience = Math.min(4, this.patience + 1);
          this.addScore(i, 50); this.ev('power', e.x, e.y, k, i); return true;
        }
      }
      return false;
    }

    // ---- the CPU sibling (also the balance tester) ----------------------------------------------------
    think(p, i) {
      const skill = p.skill == null ? .85 : p.skill, other = this.players[1 - i];
      p.think = (p.think || 0) - DT; if (p.think > 0 && p.goalX != null) return this.steer(p);
      p.think = .10 + (1 - skill) * .35;
      let best = null, bs = 1e9;
      for (const e of this.ents) {
        if (e.st === 'ground' && e.kind === 'pow') { const s = 3 + Math.abs(e.x - p.x) / 800; if (s < bs) { bs = s; best = { x: e.x, t: 2 }; } continue; }
        if (e.st !== 'fly' || e.kind === 'cactus') continue;
        const l = this.landing(e, G.PAD - e.r * .7); if (l.goal) continue;
        const need = Math.max(0, Math.abs(l.x - p.x) - 60) / 780; if (need > l.t + .12) continue;        // cannot make it
        if (other) { const on = Math.max(0, Math.abs(l.x - other.x) - 60) / 780, mineIsCloser = Math.abs(l.x - p.x) < Math.abs(l.x - other.x); if (!mineIsCloser && on < l.t - (other.cpu ? 0 : .25)) continue; }
        let s = l.t + (e.kind === 'pow' ? 1.2 : 0) + (e.kind === 'duck' ? .3 : 0) - (e.kind === 'bomb' ? .3 : 0);
        if (s < bs) { bs = s; best = { x: l.x, t: l.t, e }; }
      }
      if (best) p.goalX = clamp(best.x - 14 + (this.rnd() - .5) * (1 - skill) * 260, G.P_MIN, G.P_MAX); else p.goalX = other ? (i ? 1350 : 760) : 900;
      for (const e of this.ents) if (e.kind === 'cactus' && e.st === 'fly' && e.vy > 0 && !(e.hb > this.t)) { const l = this.landing(e, G.PAD); if (l.t < .5 && Math.abs(l.x - p.goalX) < 150 && (!best || best.t > l.t)) p.goalX += l.x > p.goalX ? -200 : 200; }
      this.steer(p);
    }
    steer(p) { const d = p.goalX - p.x, stop = p.vx * p.vx / (this.w.ice ? 5000 : 14000); p.in.mx = Math.abs(d) < 12 ? 0 : Math.abs(d) < stop && Math.sign(p.vx) === Math.sign(d) ? 0 : clamp(d / 60, -1, 1); p.in.jump = 0; p.in.dash = Math.abs(d) > 520 && p.dcd <= 0 && Math.sign(d) === p.face ? 1 : 0; }

    /* 1-3 stars for a finished world */
    stars() { const l = 3 - this.lives, d = this.dropsTotal; return l === 0 && d <= 3 ? 3 : l <= 1 && d <= 10 ? 2 : 1; }
  }
  KK.Sim = Sim; KK.DT = DT; KK.clamp = clamp;
})(typeof window !== 'undefined' ? window : globalThis);
