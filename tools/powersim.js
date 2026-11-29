// (v3.164) THE POWER ROUTE report: what RIDIC LOUISE (MATURE) pays back at each planet of the route (powers on), and
// over long play. node tools/powersim.js [spins]   (--fx prints the raw bonus averages to hand-set TUNE.mature)
const SLOT = require('../src/slotmath.js'), N = +(process.argv[2] || 300000), sk = 'mature';
let seed = 12345; const rnd = () => { seed ^= seed << 13; seed >>>= 0; seed ^= seed >>> 17; seed ^= seed << 5; seed >>>= 0; return seed / 4294967296; };
const T = SLOT.STRENGTHS[sk].trail;
if (process.argv.includes('--fx')) { for (const k of ['FREE', 'COLLECT']) { let a = 0; for (let i = 0; i < 40000; i++) a += SLOT.bonusRaw(sk, k, rnd).x; console.log(k, 'raw avg', (a / 40000).toFixed(2)); } }
for (let pos = -1; pos < T.length - 1; pos++) {
  let paid = 0, feat = 0, sum2 = 0, max = 0;
  for (let i = 0; i < N; i++) { const r = SLOT.play(sk, rnd, pos); let x = r.x + (r.feat && (r.feat.walk || r.feat.scatter || r.feat.gift) ? r.feat.x : 0); paid += x; sum2 += x * x; if (x > max) max = x; }
  console.log(('at ' + (pos < 0 ? 'start' : T[pos])).padEnd(12), 'RTP ' + (paid / N * 100).toFixed(1) + '%', ' sd ' + Math.sqrt(sum2 / N - (paid / N) ** 2).toFixed(1), ' max x' + max.toFixed(0));
}
let pos = -1, paid = 0, laps = 0; const M = N * 5;
for (let i = 0; i < M; i++) { const r = SLOT.play(sk, rnd, pos); paid += r.x + (r.feat ? r.feat.x : 0); if (r.feat && r.feat.kind === 'jackpot') laps++; pos = r.pos; }
console.log('long play RTP ' + (paid / M * 100).toFixed(1) + '% (reels+route; the udder's milking comes on top), a full route every ' + Math.round(M / Math.max(1, laps)) + ' spins');
