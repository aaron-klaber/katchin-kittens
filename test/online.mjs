// Host + guest over a simulated bad connection. node test/online.mjs [one-way ms] [loss %]
import { createRequire } from 'module'; const req = createRequire(import.meta.url); req('../src/data.js'); req('../src/sim.js'); const KK = globalThis.KK;
let fail = 0;
for (const [ow, loss] of [[0, 0], [40, 2], [90, 5], [150, 8]]) for (const world of [0, 1, 3, 4]) {
  const P = [{ cpu: true }, {}], H = new KK.Sim({ mode: 'adv', world, seed: 9, players: P, remote: 1 }), Gs = new KK.Sim({ mode: 'adv', world, seed: 9, players: P.map(() => ({})), guest: true, me: 1 });
  let toG = [], toH = [], now = 0, big = 0, snapJump = 0, n = 0, rejected = 0; const lead = ow / 1000 + .012;
  for (; n < 60 * 600 && H.phase !== 'over'; n++) {
    now += 1000 / 60;
    H.step(); if (n % 2 === 0 && Math.random() * 100 > loss) { const s = JSON.stringify(H.snap()); big = Math.max(big, s.length); toG.push([now + ow + Math.random() * 15, s]); }
    while (toG.length && toG[0][0] <= now) Gs.apply(JSON.parse(toG.shift()[1]), lead);
    const me = Gs.players[1]; me.skill = .85; Gs.guest = true; Gs.think(me, 1); Gs.step(); for (const e of Gs.ents) snapJump = Math.max(snapJump, Math.abs(e.ox || 0));
    if (n % 2 === 0 && Math.random() * 100 > loss) toH.push([now + ow + Math.random() * 15, JSON.stringify({ p: [me.x, me.y, me.vx, me.vy, me.face, me.air, me.dash], c: Gs.claims, t: Gs.t })]);
    while (toH.length && toH[0][0] <= now) { const m = JSON.parse(toH.shift()[1]), r = H.players[1]; [r.x, r.y, r.vx, r.vy, r.face, r.air, r.dash] = m.p; r.seen = 0; for (const c of m.c) H.claim(c, Math.max(0, H.t - c[7])); }
  }
  const claims = Object.keys(H.claimed).length; if (!H.win) fail++;
  console.log(`one-way ${ow}ms loss ${loss}% world ${world}: win ${!!H.win} drops ${H.dropsTotal} guest bounces ${claims} time ${H.t.toFixed(0)}s biggest message ${big} bytes phase same ${H.phase === Gs.phase}`);
  if (big > 3600) { console.log('MESSAGE TOO BIG'); fail++; }
}
process.exit(fail > 2 ? 1 : 0);
