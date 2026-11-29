// ================================================================= THE CHEESE SLOT: the maths (v3.102)
// Pure numbers, no Phaser: the game plays it, and a simulator (tools/slotsim.js) plays it millions of times to tune it.
// A 5 x 3 video slot with 10 paylines, a wild (Bessie), a TRAIL star, and a UK-style FEATURE TRAIL you climb across spins.
// (v3.160: the game plays MATURE only, tuned to 110% with the udder - it's a game, not real money, so it gives)
// Three CHEESE STRENGTHS, all tuned to the same return (RTP ~95%) but with different VOLATILITY:
//   MILD           lots of small wins, a short trail that barely slips, modest bonuses
//   MATURE         in between
//   EXTRA MATURE   long dry spells, a long trail that slips back, huge top prizes
// Everything is in multiples of the TOTAL BET (10 lines, a tenth of the bet each). `scale` (per strength) is set by the
// simulator so the whole thing returns 95%: every payout constant is multiplied by it.
const SLOT = (() => {
  const LINES = [[1, 1, 1, 1, 1], [0, 0, 0, 0, 0], [2, 2, 2, 2, 2], [0, 1, 2, 1, 0], [2, 1, 0, 1, 2], [0, 0, 1, 2, 2], [2, 2, 1, 0, 0], [1, 0, 0, 0, 1], [1, 2, 2, 2, 1], [1, 0, 1, 2, 1]];
  const SYMS = ['wedge', 'coin', 'slow', 'plate', 'power', 'heart', 'wheel', 'bessie', 'star', 'scatter'];
  const WILD = 'bessie', STAR = 'star', SCAT = 'scatter';
  // (v3.162) THE SCATTER: Louise winking. 3, 4 or 5 of her ANYWHERE pay (total-bet multiples, scaled by TUNE.scat) and
  // start RIDIC SPINS - free spins at x2 with sticky Bessies; 3 more Louises during them add 5 spins
  const SCAT_PAY = [0, 0, 0, 2, 10, 50], SCAT_SPINS = [0, 0, 0, 8, 12, 20], SCAT_MULT = 2, SCAT_RETRIG = 5;
  // line pays, in LINE-BET multiples, for 3 / 4 / 5 in a row from the left
  const PAYS = {
    // (v3.160) HIGH VOLATILITY: the little ones pay less, the bosses and Bessies a LOT more
    wedge: [0, 5, 20], coin: [0, 6, 25], slow: [2, 8, 30], plate: [5, 20, 100],
    power: [8, 40, 250], heart: [15, 80, 600], wheel: [40, 300, 3000], bessie: [40, 300, 3000]
  };
  // symbol counts on each reel's strip (reels 1..5). Bessie only on reels 2-4. One star per reel at most in view.
  const STRENGTHS = {
    mild: {
      name: 'MILD', col: 0xffe070, desc: 'Small wins, often. A short trail that barely slips.',
      counts: { wedge: [7, 7, 7, 7, 7], coin: [6, 6, 6, 6, 6], slow: [5, 5, 5, 5, 5], plate: [5, 5, 5, 5, 5], power: [3, 3, 3, 3, 3], heart: [2, 2, 2, 2, 2], wheel: [1, 1, 1, 1, 1], bessie: [0, 2, 2, 2, 0], star: [1, 2, 1, 2, 1] },
      trail: ['C', 'COLLECT', 'C', 'FREE', 'C', 'CHAIN', 'RAT', 'C', 'MARCH', 'RESPIN', 'C', 'MEGA', 'JACKPOT'], slip: 0.08, split: [0.57, 0.33], jackK: 6,
      free: { spins: 8, mult: 1 }, rat: [1, 1, 2, 2, 3, 3, 4, 5, 8, 12], rats: 2, respin: { start: 6, p: 0.075, vals: [1, 1, 1, 2, 2, 3, 5], grand: 50 }
    },
    mature: {
      name: 'MATURE', col: 0xf0c030, desc: 'Balanced. A longer trail and bigger bonuses.',
      counts: { wedge: [12, 9, 9, 9, 18], coin: [10, 8, 8, 8, 15], slow: [2, 1, 2, 1, 2], plate: [5, 5, 5, 5, 5], power: [3, 3, 3, 3, 3], heart: [2, 2, 2, 2, 2], wheel: [1, 1, 1, 1, 1], bessie: [0, 1, 1, 1, 0], star: [0, 0, 0, 0, 1], scatter: [1, 1, 1, 1, 1] },
      trail: ['LOU', 'FREE', 'WALK', 'BOTH', 'COLLECT', 'STACK', 'WALK2', 'FREE', 'JACKPOT'], slip: 0, manual: true, split: [0.32, 0.54], scatShare: 0.14, jackK: 18, kindW: { COLLECT: 3.2, FREE: 4 },   // (v3.155) 11 planets you can read; fewer, bigger bonuses
      free: { spins: 10, mult: 1, louT: 0.14 }, rat: [1, 2, 2, 3, 4, 5, 8, 10, 15, 25], rats: 2, respin: { start: 6, p: 0.07, vals: [1, 1, 2, 2, 3, 5, 10], grand: 200 }
    },
    extra: {
      name: 'EXTRA MATURE', col: 0xd87a1a, desc: 'Long dry spells. The trail slips back. Massive top end.',
      counts: { wedge: [9, 9, 9, 9, 9], coin: [8, 8, 8, 8, 8], slow: [7, 7, 7, 7, 7], plate: [6, 6, 6, 6, 6], power: [3, 3, 3, 3, 3], heart: [2, 2, 2, 2, 2], wheel: [1, 1, 1, 1, 1], bessie: [0, 1, 2, 1, 0], star: [1, 1, 1, 1, 1] },
      trail: ['C', 'COLLECT', 'C', 'FREE', 'C', 'RAT', 'CHAIN', 'C', 'RESPIN', 'C', 'MARCH', 'FREE', 'C', 'MEGA', 'C', 'SUPER', 'JACKPOT'], slip: 0.15, split: [0.40, 0.50], jackK: 25,
      free: { spins: 10, mult: 1 }, super: { spins: 12, mult: 3 }, rat: [1, 2, 3, 5, 8, 10, 15, 25, 50, 100], rats: 3, respin: { start: 5, p: 0.065, vals: [1, 2, 2, 3, 5, 10, 25], grand: 1000 }
    }
  };
  // TUNE (written by tools/slotsim.js --write): line = multiplier on line wins; val = what each trail step is worth if
  // you TAKE it there (total-bet multiples), the last being the jackpot; fx = per step, the multiplier that makes that
  // step's bonus game worth its val on average. Each val is exactly what carrying on from that step is worth, so taking
  // is never a mistake: it's banking versus gambling, and the RTP is the same however you play.
  // @@TUNE@@
  const TUNE = {"mild":{"line":1.44117,"val":[0.029,0,0.031,0,0.034,0,0,0.039,0,0,0.043,0,2.863],"fx":[0,0.00502,0,0.03702,0,0.00442,0.04333,0,0.00382,0.03207,0,0.00138,0],"gift":{"COLLECT":0.00478,"FREE":0.03219,"CHAIN":0.00354,"RAT":0.03333,"MARCH":0.00273,"RESPIN":0.02211,"MEGA":0.00089},"scat":0},"mature":{"line":1.12,"val":[0,0,0,0,0,0,0,0,25],"fx":[0,0.25,0,0,0.264,0,0,0.3,0],"gift":{"FREE":0.25,"COLLECT":0.264},"scat":0.29},"extra":{"line":1.32491,"val":[0.042,0,0.045,0,0.048,0,0,0.053,0,0.056,0,0,0.061,0,0.064,0,17.546],"fx":[0,0.00729,0,0.08377,0,0.0139,0.0064,0,0.01376,0,0.00552,0.10636,0,0.00196,0,0.02601,0],"gift":{"COLLECT":0.00703,"FREE":0.0753,"RAT":0.01171,"CHAIN":0.00522,"RESPIN":0.01059,"MARCH":0.00401,"MEGA":0.00132,"SUPER":0.01665},"scat":0}};
  // @@END@@
  // (v3.164) THE POWER ROUTE (MATURE): most planets switch on a POWER that stays on until the jackpot resets the route,
  // so the further the rocket gets, the more broken the machine plays (it heads for ~200% near the end):
  //   BOTH   wins pay both ways (left to right AND right to left)
  //   LOU    Louise throws wilds in 4x as often
  //   WALK   now and then a whole reel of Bessies lands on reel 5 and WALKS left one reel a spin, respinning for free
  //   WX2/WX3  any win with a Bessie in it pays x2 / x3
  //   STACK  reels 2-4 can land fully wild
  //   WALK2  walking wilds twice as often
  const POWERS = { BOTH: 'PAYS BOTH WAYS', LOU: 'LOUISE GOES WILD', WALK: 'WALKING WILDS', WX2: 'BESSIE WINS x2', STACK: 'STACKED BESSIES', WALK2: 'MORE WALKERS', WX3: 'BESSIE WINS x3' };
  const NOMODS = { both: false, mult: 1, wildX: 1, louP: 1 / 70, walkP: 0, stack: 0 };   // (v3.179) fewer Louise wilds
  function modsAt(sk, pos) {
    const T = STRENGTHS[sk].trail, m = Object.assign({}, NOMODS);
    for (let p = 0; p <= pos && p < T.length; p++) {
      const q = T[p];
      if (q === 'BOTH') m.both = true; else if (q === 'LOU') m.louP = 2 / 70; else if (q === 'WALK') m.walkP = 1 / 20; else if (q === 'WALK2') m.walkP = 1 / 12;   // (v3.179) how often a WALKER stack shows (full ~30% of those)
      else if (q === 'WX2') m.wildX = 2; else if (q === 'WX3') m.wildX = 3; else if (q === 'STACK') m.stack = 0.015;
    }
    return m;
  }
  // reel strips: the counts, spread out so stars and wilds never bunch (a star at most once in any 3-high window)
  function strips(sk) {
    const C = STRENGTHS[sk].counts, out = [];
    for (let r = 0; r < 5; r++) {
      const bag = []; for (const s of SYMS) for (let k = 0; k < (C[s] ? C[s][r] : 0); k++) bag.push(s);
      let seed = 1234 + r * 977 + sk.length * 31; const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
      for (let tries = 0; tries < 400; tries++) {
        for (let i = bag.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [bag[i], bag[j]] = [bag[j], bag[i]]; }
        const n = bag.length; let ok = true;
        for (let i = 0; i < n && ok; i++) if (bag[i] === STAR || bag[i] === WILD || bag[i] === SCAT) for (const d of [1, 2]) if (bag[(i + d) % n] === bag[i]) ok = false;
        if (ok) break;
      }
      out.push(bag.slice());
    }
    return out;
  }
  const STRIPS = {}; for (const k of Object.keys(STRENGTHS)) STRIPS[k] = strips(k);

  // a spin: stop positions -> the 5 x 3 grid (grid[reel][row])
  function spin(sk, rnd, sticky) {
    const S = STRIPS[sk], stops = [], grid = [];
    for (let r = 0; r < 5; r++) { const n = S[r].length, p = Math.floor(rnd() * n); stops.push(p); grid.push([0, 1, 2].map(k => S[r][(p + k) % n])); }
    if (sticky) for (const [r, k] of sticky) grid[r][k] = WILD;     // free spins: Bessies that stay put
    return { stops, grid };
  }
  // (v3.145) LOUISE THROWS YOU A BONE: a dead spin (no win, no star) that was CLOSE - two of a good symbol (shield, chilli, heart,
  // golden wheel or Bessie) lined up from the left on any line - and 80% of the time she gives reels 3-5 another spin.
  // It's part of the base game, so the simulator tunes the RTP with it in (it stays 95%).
  const PREMIUM = { plate: 1, power: 1, heart: 1, wheel: 1, bessie: 1 }, BONE_P = 0.5;
  function closeCall(grid) {
    return LINES.some(L => { const a = grid[0][L[0]], b = grid[1][L[1]]; return (PREMIUM[a] && (b === a || b === WILD)); });
  }
  // (v3.150) LOUISE'S GIFTS - now and then (about 1 spin in 30, by chance) she leaps in and throws something:
  //   WILDS  (1 in ~45)  2-4 Bessies thrown onto reels 2-4 (never over a star) - part of the base spin, so the tuner
  //                      measures the line wins with them in
  //   BONUS  (1 in ~90)  one of the bonuses you've unlocked on the route (any bonus planet at or behind the rocket; the
  //                      first one if you're not that far yet), worth what a bonus is worth on average - budgeted by the
  //                      tuner out of the lines' share, so the RTP doesn't move
  const GIFT_WILD_P = 1 / 45, GIFT_BONUS_P = 1 / 160;   // (v3.184) Louise's bonus gift rarer (was 1/90)
  function giftWilds(sk, rnd, first) {
    const grid = first.grid.map(c => c.slice()), spots = [];
    for (let r = 1; r <= 3; r++) for (let k = 0; k < 3; k++) if (grid[r][k] !== STAR && grid[r][k] !== WILD && grid[r][k] !== SCAT) spots.push([r, k]);
    const n = Math.min(spots.length, [1, 1, 2, 2, 2, 3, 3, 4][Math.floor(rnd() * 8)]), cells = [];   // (v3.178) 1-4, more random
    for (let i = 0; i < n; i++) { const j = Math.floor(rnd() * spots.length), c = spots.splice(j, 1)[0]; grid[c[0]][c[1]] = WILD; cells.push(c); }
    return { stops: first.stops, grid, gift: { kind: 'wilds', cells, pre: first.grid } };
  }
  function baseSpin(sk, rnd, mods) {
    const M = mods || NOMODS, first = spin(sk, rnd);
    let res = rnd() < M.louP ? giftWilds(sk, rnd, first) : null;
    if (M.stack) for (let r = 1; r <= 3; r++) if (rnd() < M.stack) {                // (v3.164) STACKED BESSIES: a whole reel goes wild
      if (!res) res = { stops: first.stops, grid: first.grid.map(c => c.slice()), gift: { kind: 'wilds', cells: [], pre: first.grid } };
      for (let k = 0; k < 3; k++) if (res.grid[r][k] !== STAR && res.grid[r][k] !== SCAT && res.grid[r][k] !== WILD) { res.grid[r][k] = WILD; res.gift.cells.push([r, k]); }
    }
    if (res && res.gift.cells.length) return res;
    // (v3.170) LOUISE'S BONE is a SCATTER CHASE now: exactly two Louises on a spin that won nothing (and moved no rocket)
    // and, BONE_P of the time, she holds those two reels and respins every reel WITHOUT a Louise - one more go at the third
    const has = first.grid.map(col => col.includes(SCAT));
    if (has.filter(Boolean).length !== 2 || lineWins(first.grid, M).length || stars(first.grid) || rnd() >= BONE_P) return first;
    const S = STRIPS[sk], stops = first.stops.slice(), grid = first.grid.map(c => c.slice()), reels = [];
    for (let r = 0; r < 5; r++) if (!has[r]) { const n = S[r].length, p = Math.floor(rnd() * n); stops[r] = p; grid[r] = [0, 1, 2].map(k => S[r][(p + k) % n]); reels.push(r); }
    return { stops, grid, bone: { stops: first.stops, grid: first.grid, reels } };
  }
  // the line wins on a grid: [{ line, sym, n, x (total-bet multiple, before scale) }]
  function evalLine(syms) {
    let base = null; for (const s of syms) { if (s === STAR || s === SCAT) break; if (s !== WILD) { base = s; break; } }
    if (base === null) base = syms[0] === WILD ? WILD : null;
    if (!base) return null;
    let n = 0; for (const s of syms) { if (s === base || (s === WILD && base !== STAR && base !== SCAT)) n++; else break; }
    // an all-wild run that's longer than the paying symbol's run pays as wilds instead
    let nw = 0; for (const s of syms) { if (s === WILD) nw++; else break; }
    let best = n >= 3 && PAYS[base] ? PAYS[base][n - 3] : 0, bs = base, bn = n;
    if (nw >= 3 && PAYS[WILD][nw - 3] > best) { best = PAYS[WILD][nw - 3]; bs = WILD; bn = nw; }
    return best > 0 ? { sym: bs, n: bn, x: best / 10, wild: syms.slice(0, bn).includes(WILD) } : null;
  }
  // the line wins on a grid: [{ line, sym, n, x (total-bet multiple, before scale), dir }]. (v3.164) mods.both: right to left too
  function lineWins(grid, mods) {
    const wins = [];
    LINES.forEach((L, li) => {
      const syms = L.map((row, r) => grid[r][row]), a = evalLine(syms);
      if (a) wins.push(Object.assign({ line: li, dir: 'L' }, a));
      if (mods && mods.both && !(a && a.n === 5)) { const b2 = evalLine(syms.slice().reverse()); if (b2 && b2.n >= 4) wins.push(Object.assign({ line: li, dir: 'R' }, b2)); }   // (v3.183) right to left pays 4 or 5 in a row
    });
    if (mods && mods.wildX > 1) wins.forEach(w => { if (w.wild) { w.x *= mods.wildX; w.wx = mods.wildX; } });
    return wins;
  }
  const scats = grid => grid.reduce((a, col) => a + col.filter(q => q === SCAT).length, 0);
  // a scatter bonus, raw: the scatter pay plus the RIDIC SPINS (scaled by TUNE.scat in play)
  function scatBonus(sk, n, rnd, mods) { const f = freeSpins(sk, rnd, { spins: SCAT_SPINS[Math.min(5, n)], mult: SCAT_MULT, retrig: SCAT_RETRIG, louT: 0.14 }, mods); return Object.assign({ kind: 'free', scatter: n, pay: SCAT_PAY[Math.min(5, n)] }, f, { x: f.x + SCAT_PAY[Math.min(5, n)] * (mods ? mods.mult : 1) }); }
  const stars = grid => grid.reduce((a, col) => a + col.filter(q => q === STAR).length, 0);   // (v3.155) a star ANYWHERE on the reels moves the rocket (was: only the centre line)

  // ---- the bonuses (all return total-bet multiples before scale; rnd is a 0..1 random source)
  // free spins: sticky Bessies; (v3.164) Louise throws 1-3 more (sticky) in now and then (F.louT a spin), and the
  // route's powers count (both ways, x2/x3). Each log entry's w is the spin's win, all multipliers in (raw: x k to pay).
  function freeSpins(sk, rnd, cfg, mods) {
    let F = cfg || STRENGTHS[sk].free; const M = Object.assign({}, mods || NOMODS, { both: false }), sticky = []; let tot = 0, log = [];   // (v3.183) both-ways is a base-game power: free spins pay left to right
    for (let i = 0; i < F.spins; i++) {
      const pre = sticky.map(q => q.slice()), { grid, stops } = spin(sk, rnd, sticky);
      for (let r = 1; r < 4; r++) for (let k = 0; k < 3; k++) if (grid[r][k] === WILD && !sticky.some(q => q[0] === r && q[1] === k)) sticky.push([r, k]);
      const thrown = [], shown = grid.map(c => c.slice());   // shown: what the reels land on, BEFORE Louise throws
      if (F.louT && rnd() < F.louT) { const spots = []; for (let r = 1; r < 4; r++) for (let k = 0; k < 3; k++) if (grid[r][k] !== WILD && grid[r][k] !== STAR && grid[r][k] !== SCAT) spots.push([r, k]);
        for (let n = [1, 1, 1, 2, 2, 3][Math.floor(rnd() * 6)]; n > 0 && spots.length; n--) { const c = spots.splice(Math.floor(rnd() * spots.length), 1)[0]; grid[c[0]][c[1]] = WILD; sticky.push(c); thrown.push(c); } }
      const w = lineWins(grid, M).reduce((a, q) => a + q.x, 0) * (F.mult || 1) * M.mult;
      tot += w;
      const sc = F.retrig ? scats(grid) : 0, more = sc >= 3 && F.spins < 60 ? F.retrig : 0;
      if (more) F = Object.assign({}, F, { spins: F.spins + more });
      log.push({ grid, stops, w, mult: 1, sticky: sticky.map(q => q.slice()), pre, thrown, shown, more });
    }
    return { x: tot, log, mult: (F.mult || 1) * M.mult };
  }
  // (v3.164) WALKING WILDS: (v3.179) a full stack of WALKERS lands on reel c (2-5) and it slides one reel left each
  // respin (free) until it walks off reel 1 - from reel 5 that's 4 respins, from reel 2 just 1. pre = where it was.
  function walkGame(sk, rnd, mods, c0) {
    const M = mods || NOMODS, log = []; let tot = 0, prev = c0 === undefined ? 4 : c0;
    for (let c = prev - 1; c >= 0; c--) {
      const { grid, stops } = spin(sk, rnd), col = [[c, 0], [c, 1], [c, 2]];
      for (const [r, k] of col) grid[r][k] = WILD;
      const w = lineWins(grid, M).reduce((a, q) => a + q.x, 0) * M.mult; tot += w;
      log.push({ grid, stops, w, mult: 1, sticky: col, pre: [[c + 1, 0], [c + 1, 1], [c + 1, 2]], thrown: [], more: 0, walkCol: c });
    }
    return { kind: 'free', walk: true, from: prev, x: tot, log, mult: M.mult };
  }
  function ratTrap(sk, rnd) {
    const T = STRENGTHS[sk], cards = T.rat.map(v => v).concat(Array(T.rats).fill(0));
    for (let i = cards.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [cards[i], cards[j]] = [cards[j], cards[i]]; }
    if (cards[0] === 0) { const j = cards.findIndex(c => c > 0); [cards[0], cards[j]] = [cards[j], cards[0]]; }   // (v3.111) the first pick is never the rat
    let tot = 0, picks = 0; for (const c of cards) { picks++; if (c === 0) break; tot += c; }
    return { x: tot, cards, picks };
  }
  function respins(sk, rnd) {
    const P = STRENGTHS[sk].respin, cells = Array(15).fill(0), val = () => P.vals[Math.floor(rnd() * P.vals.length)];
    let placed = 0; while (placed < P.start) { const i = Math.floor(rnd() * 15); if (!cells[i]) { cells[i] = val(); placed++; } }
    let left = 3, rounds = [];
    while (left > 0 && cells.some(c => !c)) {
      left--; const add = [];
      for (let i = 0; i < 15; i++) if (!cells[i] && rnd() < P.p) { cells[i] = val(); add.push(i); }
      if (add.length) left = 3;
      rounds.push(add);
    }
    const full = cells.every(c => c);
    return { x: cells.reduce((a, c) => a + c, 0) + (full ? P.grand : 0), cells, full, rounds };
  }
  // (v3.148) THE COLLECT FAMILY - coins with values land on the grid and a COLLECTOR on the right scoops them up.
  // Unlocked further along the trail, each one better than the last:
  //   (v3.149: few cheeses on a board - usually 3 or 4 - but each one worth a lot more, from a little 1 to a fat 20)
  //   COLLECT  one board of coins, all collected
  //   CHAIN    collect, then the board respins; every board that lands a coin is collected too, and each link in the
  //            chain multiplies its board by one more (x1, x2, x3...) until a board lands nothing
  //   MARCH    the coins MARCH: every step they move one reel right, the ones reaching reel 5 drop into the collector,
  //            and fresh coins can land on reel 1; it ends when the board's empty
  //   MEGA     one big board, and the collector's got a multiplier (x2 to x10)
  // cells: 15 values, index = reel * 3 + row, 0 = empty. Every frame is kept so the game can play it back.
  function collectGame(sk, kind, rnd) {
    // (v3.149) cheeses with a wide spread of values: mostly little ones, now and then a big fat 10 or 20 (times the coin unit)
    const V = [2, 2, 3, 5, 5, 10, 15, 25, 50, 100], val = () => V[Math.floor(rnd() * V.length)];   // (v3.155: chunkier)
    const board = (p, min) => { const c = Array(15).fill(0); let n = 0; for (let i = 0; i < 15; i++) if (rnd() < p) { c[i] = val(); n++; } while (n < min) { const i = Math.floor(rnd() * 15); if (!c[i]) { c[i] = val(); n++; } } return c; };
    const sum = c => c.reduce((a, v) => a + v, 0);
    // (v3.153) COLLECT is a HOLD AND SPIN now: a few cheeses land and stick, the empty spaces respin, and every new
    // cheese resets you to 3 respins; when 3 go by with nothing (or the board's full) the grater collects the lot.
    // Fill all 15 for the GRAND (x50 of the cheese unit on top).
    if (kind === 'COLLECT') {
      const c = board(0.06, 2), frames = [{ cells: c.slice(), add: c.map((v, i) => v ? i : -1).filter(i => i >= 0), lives: 3 }]; let lives = 3;
      while (lives > 0 && c.some(v => !v)) {
        lives--; const add = []; for (let i = 0; i < 15; i++) if (!c[i] && rnd() < 0.035) { c[i] = val(); add.push(i); }
        if (add.length) lives = 3;
        frames.push({ cells: c.slice(), add, lives });
      }
      const full = c.every(v => v);
      return { kind: 'collect', hold: true, x: sum(c) + (full ? 50 : 0), full, frames };
    }
    if (kind === 'MEGA') { const c = board(0.15, 3), m = [2, 3, 3, 5, 5, 10, 25][Math.floor(rnd() * 7)]; return { kind: 'mega', x: sum(c) * m, frames: [{ cells: c, mult: m, got: sum(c) * m }] }; }
    if (kind === 'CHAIN') {
      const frames = []; let c = board(0.1, 3), link = 1, x = 0;
      while (sum(c) > 0 && link <= 10) { frames.push({ cells: c, mult: link, got: sum(c) * link }); x += sum(c) * link; link++; c = board(0.04, 0); }
      frames.push({ cells: c, mult: link, got: 0 });                 // the board that came up empty
      return { kind: 'chain', x, frames };
    }
    // MARCH
    let c = board(0.1, 3), x = 0; const frames = [{ cells: c.slice(), got: 0, mult: 1 }];
    for (let step = 0; step < 30 && sum(c) > 0; step++) {
      const got = c[12] + c[13] + c[14]; x += got;
      const n = Array(15).fill(0); for (let r = 3; r >= 0; r--) for (let k = 0; k < 3; k++) n[(r + 1) * 3 + k] = c[r * 3 + k];
      for (let k = 0; k < 3; k++) if (rnd() < 0.12) n[k] = val();
      c = n; frames.push({ cells: c.slice(), got, mult: 1 });
    }
    return { kind: 'march', x, frames };
  }
  // the trail: what a step pays (or plays). Returns total-bet multiple before scale.
  // a bonus game, raw (unscaled) - the sim measures these; the game scales them by fx[step]
  function bonusRaw(sk, kind, rnd, mods) {
    const T = STRENGTHS[sk];
    if (kind === 'FREE') return Object.assign({ kind: 'free' }, freeSpins(sk, rnd, null, mods));
    if (kind === 'SUPER') return Object.assign({ kind: 'super' }, freeSpins(sk, rnd, T.super));
    if (kind === 'RAT') return Object.assign({ kind: 'rat' }, ratTrap(sk, rnd));
    if (kind === 'COLLECT' || kind === 'CHAIN' || kind === 'MARCH' || kind === 'MEGA') return collectGame(sk, kind, rnd);
    return Object.assign({ kind: 'respin' }, respins(sk, rnd));
  }
  // (v3.111) BONUS STEPS PLAY THEMSELVES: climbing the trail, you stop on the first bonus lamp you reach and its game
  // plays there and then (you stay on that lamp and climb on from it). Any lamp you're sitting on can be TAKEN as cash
  // (back to the start); the top pays the JACKPOT and sends you back to the start.
  const isBonus = s => s && s !== 'C' && s !== 'JACKPOT' && !POWERS[s];
  // the bonus game at a step, scaled by that step's fx
  function bonusAt(sk, step, rnd, mods) { const b = bonusRaw(sk, STRENGTHS[sk].trail[step], rnd, mods), M = mods || NOMODS, isF = b.kind === 'free'; let k = TUNE[sk].fx[step] || 1; if (!isF) k *= M.mult; b.k = k; b.x *= k; b.step = step; return b; }   // (free spins carry the multiplier in their wins)
  // TAKE the lamp you're on: its cash. Returns { kind, x (total-bet multiple), step }
  function take(sk, step) {
    const T = STRENGTHS[sk], U = TUNE[sk], top = T.trail.length - 1;
    return { kind: step === top ? 'jackpot' : 'cash', x: U.val[step] || 0, step };
  }
  // where k stars take you from pos: up k lamps, but stopping on the first bonus lamp on the way
  function climb(sk, pos, k) {
    const T = STRENGTHS[sk], top = T.trail.length - 1; let q = Math.min(top, pos + k);
    for (let b = pos + 1; b < q; b++) if (isBonus(T.trail[b])) { q = b; break; }
    return q;
  }
  // one base-game spin plus what it does to the trail. pos: trail position before (-1 = not on it yet).
  // Each star ON THE CENTRE LINE moves you up a lamp; a spin with none may SLIP you back one (the strength's slip chance).
  function play(sk, rnd, pos) {
    const T = STRENGTHS[sk], mods = modsAt(sk, pos), B0 = baseSpin(sk, rnd, mods), { stops, grid, bone } = B0;
    // (v3.179) THE WALKER STACK (WALK power): a tall stack of three WALKER Bessies slides down a reel (2-5). If all
    // three show it starts WALKING WILDS from there; if it lands half off the top or bottom, the one or two that show
    // are wilds for this spin but nothing walks - so close
    let walker = null;
    if (mods.walkP && !bone && !B0.gift && rnd() < mods.walkP) {
      const c = 1 + Math.floor(rnd() * 4), u = rnd(), off = u < 0.3 ? 0 : u < 0.55 ? -1 : u < 0.8 ? 1 : u < 0.9 ? -2 : 2;
      if (!grid[c].some(q => q === STAR || q === SCAT)) { const cells = []; for (let k = 0; k < 3; k++) if (k - off >= 0 && k - off <= 2) { grid[c][k] = WILD; cells.push([c, k]); } walker = { c, off, cells, full: off === 0 }; }
    }
    const wins = lineWins(grid, mods), st = stars(grid), L = TUNE[sk].line, top = T.trail.length - 1;
    wins.forEach(w => { w.x *= L * mods.mult; });
    let x = wins.reduce((a, q) => a + q.x, 0), np = pos, feat = null, slipped = false, gift = B0.gift || null;
    // (v3.162) 3+ Louises anywhere: RIDIC SPINS - it takes the spin's bonus slot (the rocket stays put this spin)
    const scN = scats(grid);
    if (scN >= 3 && TUNE[sk].scat) { const b = scatBonus(sk, scN, rnd, mods), k = TUNE[sk].scat; b.mods = mods; b.k = k; b.x *= k; return { stops, grid, wins, stars: 0, x, pos, feat: b, slipped: false, bone, gift, cash: 0 }; }
    if (st > 0) np = climb(sk, pos, st);
    else if (pos >= 0 && rnd() < T.slip) { np = pos - 1; slipped = true; }
    // (v3.153) no more TAKE: land on a cash planet and its prize is paid there and then
    let cash = 0; if (st > 0 && np !== pos && np >= 0 && np < top && T.trail[np] === 'C') { cash = TUNE[sk].val[np] || 0; x += cash; }
    if (np === top) { feat = take(sk, top); np = -1; }
    else if (np !== pos && np >= 0 && st > 0 && isBonus(T.trail[np])) feat = bonusAt(sk, np, rnd, modsAt(sk, np));
    // (v3.164) WALKING WILDS (a route power): a reel of Bessies walks across the machine, a free respin a step
    else if (walker && walker.full) { feat = walkGame(sk, rnd, mods, walker.c); feat.k = L; feat.x *= L; }
    // (v3.150) LOUISE'S BONUS GIFT: only when nothing else is going on this spin
    else if (!feat && !bone && !(gift && gift.kind === 'wilds') && rnd() < GIFT_BONUS_P && TUNE[sk].gift) {
      const reach = Math.max(np, pos), steps = T.trail.map((s, p) => isBonus(s) && p <= reach ? p : -1).filter(p => p >= 0);
      const step = steps.length ? steps[Math.floor(rnd() * steps.length)] : T.trail.findIndex(isBonus), kind = T.trail[step];
      const b = bonusRaw(sk, kind, rnd, mods), k = (TUNE[sk].gift[kind] || 0) * (b.kind === 'free' ? 1 : mods.mult); b.k = k; b.x *= k; b.step = step; b.gift = true; feat = b;
      gift = { kind: 'bonus', name: kind };
    }
    if (feat) feat.mods = feat.mods || modsAt(sk, Math.max(pos, np));
    return { stops, grid, wins, stars: st, x, pos: np, feat, slipped, bone, gift, cash, mods, walker };
  }
  const valAt = (sk, pos) => pos >= 0 ? (TUNE[sk].val[pos] || 0) : 0;
  return { LINES, SYMS, PAYS, STRENGTHS, TUNE, STRIPS, WILD, STAR, SCAT, POWERS, modsAt, walkGame, scats, scatBonus, SCAT_PAY, spin, baseSpin, closeCall, collectGame, lineWins, stars, freeSpins, ratTrap, respins, bonusRaw, bonusAt, take, play, climb, isBonus, valAt, GIFT_BONUS_P };
})();
if (typeof module !== 'undefined') module.exports = SLOT;
