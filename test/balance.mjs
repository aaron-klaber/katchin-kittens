// Plays every world with bots of different skill and prints how it went. node test/balance.mjs
import { createRequire } from 'module'; const req = createRequire(import.meta.url);
req('../src/data.js'); req('../src/sim.js'); const KK = globalThis.KK;
function run(world, skills, seed, mode = 'adv') {
  const s = new KK.Sim({ mode, world, seed, players: skills.map((k, i) => ({ cpu: true })) }); s.players.forEach((p, i) => p.skill = skills[i]);
  let maxAir = 0; for (let n = 0; n < 60 * 900 && s.phase !== 'over'; n++) { s.step(); maxAir = Math.max(maxAir, s.alive()); for (const e of s.ents) if (!isFinite(e.x + e.y)) throw Error('NaN'); }
  return { win: !!s.win, t: s.t, drops: s.dropsTotal, lives: s.lives, score: s.score[0], score1: s.score[1], stars: s.stars(), maxAir, round: s.round, purr: s.purr, best: s.best, phase: s.phase };
}
const N = 12, avg = (a, f) => (a.reduce((s, x) => s + +f(x), 0) / a.length);
let bad = 0; const only = process.argv[2] || '';   // node test/balance.mjs [1P expert|1P good|1P kid|2P good|other]
for (const [label, sk] of [['1P expert', [1]], ['1P good', [.8]], ['1P kid', [.5]], ['2P good', [.8, .8]]].filter(q => !only || q[0] === only)) for (let w = 0; w < 5; w++) {
  const r = Array.from({ length: N }, (_, i) => run(w, sk, 1000 + i * 77));
  if (r.some(x => x.phase !== 'over')) { bad++; }
  console.log(label.padEnd(10), KK.WORLDS[w].id.padEnd(6), 'win', (avg(r, x => x.win) * 100).toFixed(0).padStart(3) + '%', 'time', avg(r, x => x.t).toFixed(0).padStart(4) + 's', 'drops', avg(r, x => x.drops).toFixed(1).padStart(5), 'stars', avg(r, x => x.win ? x.stars : 0).toFixed(1), 'score', avg(r, x => x.score).toFixed(0), 'air', Math.max(...r.map(x => x.maxAir)));
}
if (!only || only === 'other') { const e = Array.from({ length: N }, (_, i) => run(0, [.8], i + 5, 'endless')); console.log('endless good: waves', avg(e, x => x.round).toFixed(1), 'time', avg(e, x => x.t).toFixed(0));
const v = Array.from({ length: N }, (_, i) => run(1, [.8, .8], i + 5, 'vs')); console.log('versus: ', avg(v, x => x.score).toFixed(0), avg(v, x => x.score1).toFixed(0), 'time', avg(v, x => x.t).toFixed(0)); }
if (bad) { console.log('STUCK RUNS', bad); process.exit(1); }
