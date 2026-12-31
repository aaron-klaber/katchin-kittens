/* Katchin' Kittens - all sound is synthesised here: effects, cat voices and a small step sequencer for the music.
   Candy = Offenbach's Can-Can, Spooky = Grieg's Mountain King, Snow = Jingle Bells (all public domain). Yard and Moon are original. */
(function () {
  const KK = window.KK, S = KK.Snd = { on: true, music: true, vol: .8 }; let ac, out, mus, fxb, noiseB, timer;
  const f = (m) => 440 * Math.pow(2, (m - 69) / 12), rnd = (a, b) => a + Math.random() * (b - a);
  S.init = () => {
    if (ac) { if (ac.state !== 'running') ac.resume().catch(() => {}); return; }
    const C = window.AudioContext || window.webkitAudioContext; if (!C) return; try { ac = new C(); } catch (e) { return; }
    const comp = ac.createDynamicsCompressor(); comp.threshold.value = -16; comp.ratio.value = 5; out = ac.createGain(); out.gain.value = S.on ? S.vol : 0; out.connect(comp); comp.connect(ac.destination);
    mus = ac.createGain(); mus.gain.value = S.music ? .34 : 0; mus.connect(out); fxb = ac.createGain(); fxb.gain.value = .8; fxb.connect(out);
    const n = ac.sampleRate; noiseB = ac.createBuffer(1, n, n); const d = noiseB.getChannelData(0); for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1;
    ac.resume().catch(() => {});
  };
  S.set = () => { if (!ac) return; out.gain.setTargetAtTime(S.on ? S.vol : 0, ac.currentTime, .03); mus.gain.setTargetAtTime(S.music ? .34 : 0, ac.currentTime, .05); };
  const pan = (p, dst) => { if (!ac.createStereoPanner) return dst; const n = ac.createStereoPanner(); n.pan.value = Math.max(-.8, Math.min(.8, p || 0)); n.connect(dst); return n; };
  function tone(type, f0, f1, t0, len, vol, dst, o) { o = o || {}; const os = ac.createOscillator(), g = ac.createGain(); os.type = type; os.frequency.setValueAtTime(f0, t0); if (f1 !== f0) os.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t0 + len * (o.bend || 1)); g.gain.setValueAtTime(0, t0); g.gain.linearRampToValueAtTime(vol, t0 + (o.a || .006)); g.gain.exponentialRampToValueAtTime(.0008, t0 + len); let last = os; if (o.lp) { const q = ac.createBiquadFilter(); q.type = 'lowpass'; q.frequency.value = o.lp; os.connect(q); last = q; } last.connect(g); g.connect(dst || fxb); os.start(t0); os.stop(t0 + len + .03); return os; }
  function noise(t0, len, vol, type, f0, f1, q, dst) { const s = ac.createBufferSource(), g = ac.createGain(), b = ac.createBiquadFilter(); s.buffer = noiseB; s.loop = true; b.type = type; b.Q.value = q || 1; b.frequency.setValueAtTime(f0, t0); b.frequency.exponentialRampToValueAtTime(Math.max(30, f1 || f0), t0 + len); g.gain.setValueAtTime(vol, t0); g.gain.exponentialRampToValueAtTime(.0008, t0 + len); s.connect(b); b.connect(g); g.connect(dst || fxb); s.start(t0, Math.random() * .5); s.stop(t0 + len + .02); }
  /* a cat voice: saw through two moving formants */
  function meow(p, len, vol, dst, shape) { const t = ac.currentTime + .005, os = ac.createOscillator(), g = ac.createGain(), v = ac.createOscillator(), vg = ac.createGain(); os.type = 'sawtooth'; const c = shape || [.8, 1.25, .75]; os.frequency.setValueAtTime(p * c[0], t); os.frequency.linearRampToValueAtTime(p * c[1], t + len * .35); os.frequency.linearRampToValueAtTime(p * c[2], t + len); v.frequency.value = 22; vg.gain.value = p * .018; v.connect(vg); vg.connect(os.frequency); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + .04); g.gain.setValueAtTime(vol, t + len * .55); g.gain.exponentialRampToValueAtTime(.001, t + len); for (const q of [[650, 1250, 620, 5, 1], [1500, 2500, 1300, 8, .7]]) { const b = ac.createBiquadFilter(); b.type = 'bandpass'; b.Q.value = q[3]; b.frequency.setValueAtTime(q[0], t); b.frequency.linearRampToValueAtTime(q[1], t + len * .4); b.frequency.linearRampToValueAtTime(q[2], t + len); const bg = ac.createGain(); bg.gain.value = q[4] * 2.6; os.connect(b); b.connect(bg); bg.connect(g); } g.connect(dst || fxb); os.start(t); v.start(t); os.stop(t + len + .02); v.stop(t + len + .02); }

  S.play = (n, o) => {
    if (!ac || !S.on || ac.state !== 'running') return; o = o || {}; const t = ac.currentTime, d = pan(o.pan, fxb), p = o.pitch || 1;
    switch (n) {
      case 'boing': tone('sine', 170 * p, 460 * p, t, .26, .5, d, { bend: .5 }); tone('triangle', 340 * p, 900 * p, t, .16, .16, d, { bend: .5 }); break;
      case 'boingbig': tone('sine', 120, 720, t, .42, .55, d, { bend: .6 }); tone('square', 240, 1300, t, .3, .07, d, { bend: .6, lp: 2400 }); break;
      case 'thump': tone('sine', 150, 48, t, .3, .8, d); noise(t, .12, .3, 'lowpass', 700, 200, 1, d); break;
      case 'perfect': [0, 4, 7].forEach((k, i) => tone('triangle', f(79 + k + (o.k || 0)), f(79 + k + (o.k || 0)), t + i * .045, .22, .2, d)); break;
      case 'save': [0, 4, 7, 12].forEach((k, i) => tone('square', f(72 + k + (o.k || 0)), f(72 + k + (o.k || 0)), t + i * .06, .17, .1, d, { lp: 3600 })); break;
      case 'meow': meow(p * rnd(560, 700), rnd(.26, .42), .3, d); break;
      case 'mew': meow(p * rnd(780, 980), .2, .24, d, [.9, 1.2, 1.05]); break;
      case 'sad': meow(p * 620, .55, .3, d, [1.15, .95, .55]); break;
      case 'purr': for (let i = 0; i < 9; i++) noise(t + i * .045, .035, .2, 'lowpass', 320, 180, 2, d); break;
      case 'toss': noise(t, .25, .3, 'bandpass', 500, 2200, 1.5, d); break;
      case 'jump': tone('square', 260, 560, t, .14, .1, d, { lp: 2000 }); break;
      case 'dash': noise(t, .22, .35, 'bandpass', 2600, 500, 1.2, d); break;
      case 'launch': tone('sine', 200, 1150, t, .5, .45, d, { bend: .8 }); break;
      case 'splat': noise(t, .2, .6, 'lowpass', 1600, 200, 1, d); tone('sine', 260, 60, t, .22, .5, d); break;
      case 'pop': noise(t, .06, .8, 'highpass', 1200, 900, 1, d); tone('sawtooth', 700, 70, t + .05, .8, .16, d, { lp: 1500 }); break;
      case 'boom': noise(t, 1.1, 1, 'lowpass', 1800, 60, 1, d); tone('sine', 130, 28, t, .9, 1, d); tone('sawtooth', 90, 30, t, .4, .3, d, { lp: 600 }); break;
      case 'laugh': for (let i = 0; i < 6; i++) tone('sawtooth', 420 - i * 22, 250 - i * 14, t + i * .11, .09, .16, d, { lp: 1500 }); break;
      case 'uhoh': tone('square', 330, 320, t, .14, .12, d, { lp: 1400 }); tone('square', 220, 200, t + .18, .24, .12, d, { lp: 1400 }); break;
      case 'power': [0, 5, 9, 12, 17].forEach((k, i) => tone('triangle', f(67 + k), f(67 + k), t + i * .05, .2, .24, d)); break;
      case 'rush': for (let i = 0; i < 12; i++) tone('square', f(60 + i * 2), f(60 + i * 2), t + i * .035, .12, .1, d, { lp: 4000 }); break;
      case 'quack': for (const q of [0, .17]) { tone('sawtooth', 420, 300, t + q, .13, .3, d, { lp: 1300 }); tone('square', 840, 560, t + q, .11, .1, d, { lp: 2200 }); } break;
      case 'squeak': tone('sine', 1300, 2100, t, .09, .3, d); tone('sine', 1900, 1100, t + .1, .12, .3, d); break;
      case 'roar': noise(t, 1.5, .8, 'bandpass', 260, 130, 2, d); meow(150, 1.5, .8, d, [.9, 1.5, .7]); meow(225, 1.4, .4, d, [.9, 1.4, .7]); break;
      case 'mama': meow(300, .55, .34, d, [.9, 1.15, .85]); break;
      case 'bonk': tone('triangle', 300, 120, t, .12, .5, d); break;
      case 'bump': tone('sine', 520, 980, t, .16, .4, d); tone('sine', 780, 1400, t + .04, .16, .2, d); break;
      case 'click': tone('triangle', 660, 990, t, .07, .25, d); break;
      case 'tick': tone('square', 880, 880, t, .05, .1, d, { lp: 3000 }); break;
      case 'star': [0, 7, 12, 19].forEach((k, i) => tone('triangle', f(74 + k + (o.k || 0)), f(74 + k + (o.k || 0)), t + i * .05, .4, .22, d)); break;
      case 'fan': [[60, 0, .15], [60, .16, .1], [60, .28, .1], [67, .4, .5], [64, .4, .5], [72, .55, .7], [76, .55, .7]].forEach(q => tone('sawtooth', f(q[0]), f(q[0]), t + q[1], q[2], .13, d, { lp: 2600 })); break;
      case 'lose': [67, 66, 65, 60].forEach((k, i) => tone('sawtooth', f(k), f(k) * .97, t + i * .24, i === 3 ? .8 : .24, .14, d, { lp: 1500 })); break;
      case 'thunder': noise(t, 1.8, .7, 'lowpass', 500, 50, 1, d); break;
      case 'fuse': noise(t, .5, .12, 'highpass', 5000, 6000, 1, d); break;
    }
  };

  // ---- music -----------------------------------------------------------------------------------------------------------------
  /* tunes: melody as "note:length" in eighths, one chord per bar of `bar` eighths */
  const N = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
  const note = (s) => { if (s === '-') return 0; let m = N[s[0]], i = 1; if (s[i] === '#') { m++; i++; } else if (s[i] === 'b') { m--; i++; } return m + 12 * (+s[i] + 1); };
  const mel = (s) => { const o = []; let t = 0; s.trim().split(/\s+/).forEach(q => { const [n, l] = q.split(':'), k = +(l || 1); if (n !== '-') o.push([t, note(n), k]); t += k; }); return { o, len: t }; };
  const CH = { C: [48, 64, 67, 72], G: [43, 62, 65, 71], G7: [43, 62, 65, 71], F: [41, 60, 65, 69], Am: [45, 60, 64, 69], Dm: [50, 62, 65, 69], E: [40, 59, 64, 68], Em: [40, 59, 64, 67], Fm: [41, 60, 65, 68], 'D#': [39, 58, 63, 67], Bb: [46, 58, 62, 65], Cm: [48, 60, 63, 67], D: [50, 62, 66, 69] };
  const T = {
    yard: { bpm: 138, bar: 8, wave: 'square', lp: 2300, swing: .12, mel: mel(`E5 G5 C6 G5 A5 G5 E5 - F5 A5 C6 A5 G5:2 E5:2 D5 F5 A5 F5 E5 G5 C6:2 B5 A5 G5 F5 E5 D5 C5:2
      E5 G5 C6 G5 A5 G5 E5 - F5 A5 C6 D6 E6:2 C6:2 D6 C6 A5 F5 E5 C6 G5 E5 D5 E5 F5 B4 C5:2 -:2
      A5:2 A5 G5 A5 B5 C6:2 B5:2 B5 A5 G5:4 F5:2 F5 E5 F5 G5 A5:2 G5 F#5 G5 A5 G5:4 A5:2 A5 G5 A5 B5 C6:2 D6:2 C6 B5 E6:4 D6 C6 A5 F5 E5 G5 C6 G5 F5 D5 E5 B4 C5:4`), ch: 'C F Dm G C F Dm G C C Am Em F C Am Em F G'.split(' ') },
    candy: { bpm: 152, bar: 4, wave: 'square', lp: 2600, swing: 0, mel: mel(`C5:4 D5 F5 E5 D5 G5:2 G5:2 G5 A5 E5 F5 D5:2 D5:2 D5 F5 E5 D5 C5 C6 B5 A5 G5 F5 E5 D5 C5:4 D5 F5 E5 D5 G5:2 G5:2 G5 A5 E5 F5 D5:2 D5:2 D5 F5 E5 D5 C5 G5 D5 E5 C5:4
      G5:2 E5 G5 A5:2 G5:2 C6:2 B5 A5 G5:4 F5:2 D5 F5 G5:2 F5:2 A5:2 G5 F5 E5:4 G5:2 E5 G5 A5:2 G5:2 C6:2 D6 C6 B5:4 A5:2 D6:2 C6:2 B5:2 C6:2 G5:2 C6:4`), ch: 'C G C C G G C G C G C C G G G C C C F C G G G C C C D G D G C C'.split(' ') },
    spook: { bpm: 122, bar: 8, wave: 'triangle', lp: 1800, swing: 0, stac: 1, mel: mel(`A4 B4 C5 D5 E5 C5 E5:2 D#5 B4 D#5:2 D5 A#4 D5:2 A4 B4 C5 D5 E5 C5 E5 A5 G5 E5 C5 E5 G5:4 A4 B4 C5 D5 E5 C5 E5:2 D#5 B4 D#5:2 D5 A#4 D5:2 A4 B4 C5 D5 E5 C5 E5 A5 G5 E5 C5 E5 G5:4
      E5 F#5 G#5 A5 B5 G#5 B5:2 C6 G#5 C6:2 B5 G#5 B5:2 E5 F#5 G#5 A5 B5 G#5 B5 E6 D6 B5 G#5 B5 D6:4 A5 B5 C6 D6 E6 C6 E6:2 D#6 B5 D#6:2 D6 A#5 D6:2 A5 B5 C6 D6 E6 C6 A5 C6 E6 C6 E5 G#5 A5:4`), ch: 'Am Bb Am C Am Bb Am C E E E E Am Bb Am E'.split(' ') },
    snow: { bpm: 168, bar: 8, wave: 'triangle', lp: 5000, swing: 0, bell: 1, mel: mel(`E5:2 E5:2 E5:4 E5:2 E5:2 E5:4 E5:2 G5:2 C5:3 D5 E5:8 F5:2 F5:2 F5:3 F5 F5:2 E5:2 E5:2 E5 E5 E5:2 D5:2 D5:2 E5:2 D5:4 G5:4
      E5:2 E5:2 E5:4 E5:2 E5:2 E5:4 E5:2 G5:2 C5:3 D5 E5:8 F5:2 F5:2 F5:3 F5 F5:2 E5:2 E5:2 E5 E5 G5:2 G5:2 F5:2 D5:2 C5:8
      G4:2 E5:2 D5:2 C5:2 G4:6 G4 G4 G4:2 E5:2 D5:2 C5:2 A4:8 A4:2 F5:2 E5:2 D5:2 B4:8 G5:2 G5:2 F5:2 D5:2 E5:8`), ch: 'C C C C F C D G C C C C F C G C C C C F F G G C'.split(' ') },
    moon: { bpm: 112, bar: 8, wave: 'sawtooth', lp: 1500, swing: 0, arp: 1, mel: mel(`A5:3 E5 C6:4 B5:2 A5:2 G5:4 F5:3 A5 C6:4 B5:2 G5:2 E5:4 A5:3 E5 C6:4 D6:2 C6:2 B5:4 A5:2 C6:2 E6:2 D6:2 C6:2 B5:2 A5:4
      E6:4 C6:2 D6:2 E6:4 G6:4 F6:2 E6:2 D6:2 C6:2 B5:8 C6:3 D6 E6:4 D6:2 C6:2 A5:4 F5:2 A5:2 C6:2 B5:2 A5:8`), ch: 'Am G F Em Am G F Am C C F G Am F F Am'.split(' ') }
  };
  let cur = null, step = 0, next = 0; S.heat = 0;     // heat 0-2: how exciting the music gets
  S.tune = (n) => { if (cur === T[n]) return; cur = T[n] || null; step = 0; if (ac) next = ac.currentTime + .08; if (!timer) timer = setInterval(tick, 30); };
  S.duck = (v) => { if (ac && S.music) mus.gain.setTargetAtTime(.34 * v, ac.currentTime, .1); };
  function tick() {
    if (!ac || !cur || ac.state !== 'running') return; if (next < ac.currentTime - .3) next = ac.currentTime + .05;
    while (next < ac.currentTime + .14) { const spb = 30 / (cur.bpm * (1 + S.heat * .13)); if (S.on && S.music) bar(cur, step, next + (step % 2 ? spb * cur.swing : 0), spb); step++; next += spb; }
  }
  function bar(m, s, t, spb) {
    const len = m.mel.len, p = s % len, ci = Math.floor(p / m.bar) % m.ch.length, ch = CH[m.ch[ci]] || CH.C, b = s % m.bar;
    for (const n of m.mel.o) if (n[0] === p) { const L = n[2] * spb * (m.stac ? .55 : .92), q = f(n[1]); if (m.bell) { tone('sine', q * 2, q * 2, t, .7, .16, mus); tone('triangle', q, q, t, .4, .22, mus); } else { tone(m.wave, q, q, t, Math.max(.12, L), .2, mus, { lp: m.lp }); tone(m.wave, q * 1.005, q * 1.005, t, Math.max(.12, L), .1, mus, { lp: m.lp }); if (S.heat >= 2) tone('square', q * 2, q * 2, t, L * .6, .05, mus, { lp: 4000 }); } }
    if (b % 2 === 0) { const root = b % 4 === 0; tone('triangle', f(ch[0] + (root ? 0 : 7)), f(ch[0] + (root ? 0 : 7)), t, spb * 1.5, .42, mus); }
    else if (!m.arp) for (const k of [1, 2, 3]) tone('triangle', f(ch[k]), f(ch[k]), t, spb * .8, .085, mus);
    if (m.arp) for (const h of [0, .5]) { const k = ch[1 + (s * 2 + h * 2) % 3] + 12; tone('square', f(k), f(k), t + h * spb, spb * .5, .045, mus, { lp: 2600 }); }
    if (b % 4 === 0) tone('sine', 130, 42, t, .16, .5, mus); if (b % 4 === 2) noise(t, .11, .22, 'highpass', 1500, 1200, 1, mus); if (S.heat > 0 || b % 2) noise(t, .035, .1, 'highpass', 7000, 7000, 1, mus); if (m.bell && b % 2 === 0) noise(t, .05, .13, 'bandpass', 8000, 8000, 6, mus);
  }
  document.addEventListener('visibilitychange', () => { if (!ac) return; if (document.hidden) ac.suspend(); else ac.resume().catch(() => {}); });
})();
