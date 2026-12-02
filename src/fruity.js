// ================================================================= THE CHEESE SLOT (v3.102): the casino at the Moon Bar
// A 5 x 3 video slot with a UK-style FEATURE TRAIL, played with your own cheese: cheddar in story mode (from the shop's
// MEGA FRUITY button), golden crumbs in camp (the MOON BAR). The maths lives in slotmath.js and is tuned by
// tools/slotsim.js so it returns 95% however you play it.
//   * 10 paylines; BESSIE is wild (reels 2-4); three CHEESE STRENGTHS (Mild / Mature / Extra Mature) = volatility
//   * a STAR on the centre line climbs the trail a step; a spin without one may slip you back. (v3.111) Climbing onto a
//     BONUS lamp plays it there and then (FREE SPINS with sticky Bessies, the RAT TRAP pick-em, CHEDDAR RESPINS
//     hold-and-spin) and you climb on from it. Any lamp can be TAKEN as cash; the top pays the JACKPOT
//   * any win can be GAMBLED on hi-lo at true odds (it never changes the 95%)
//   * MEGA SPINS (one per golden set) are 10 free spins at your bet
const FM_INK = 0x1a1020;
const SLOT_BETS = { shop: [5, 10, 25, 50, 100], camp: [3, 5, 15, 30] };   // (v3.136 camp: x3 with the crumbs)
const SLOT_TIERS = [[50, 'CHEESE-TASTROPHIC!', 0xff6ad0], [25, 'MEGA WIN!', 0xffd23f], [10, 'BIG WIN!', 0x7dff8a]];

// ---- the art: nine reel symbols (22 x 22), each lit from the top left with a dark outline, in the game's palette
// ---- (v3.147) THE MILKING: when the udder's full, you milk her. Five rounds, each a bigger thing to fill; four teats a
// round, most squirt and show your new multiplier, one (two, later) is DRY - Bessie's had enough, she plods off, and you
// keep what you've got. It never loses: it can only stop. The udder's pot becomes the STAKE: stake = pot / E[multiplier],
// so the milking pays the pot on average (the slot's RTP doesn't move) - but anything from x1 to x300 of it.
const MILK_LV = [
  // (v3.217) calmed by 10% (each round's average x0.9; was 2-5, 6-15, 18-40, 50-120, 150-300)
  { name: 'PAIL',       m: [2, 3, 3, 5],          dry: 1 },
  { name: 'CHURN',      m: [5, 7, 9, 14],         dry: 1 },
  { name: 'BATHTUB',    m: [16, 20, 27, 36],      dry: 2 },
  { name: 'MILK FLOAT', m: [45, 63, 81, 108],     dry: 2 },
  { name: 'TANKER',     m: [135, 180, 225, 270],  dry: 2 }
];
// (v3.160) THE UDDER BURSTS AT RANDOM: each milk pail that feeds her has a chance to set her off - 1 in 100 for the
// first, about 2 in 100 by the fourth, rising faster and faster until it's a coin toss (50/50) from about the 20th
// on, and it stays there. So she could go on the very first pail, or swell for ages. No count is shown: her size is the tell.
// (v3.163) every pail that lands feeds her (pails are rarer on the reels now, ~0.8 a spin), so the odds climb gentler
// (v3.168) 1 in 1000 for the first pail, +1 in 1000 each pail after, capped at 166 in 1000 (a dice roll, 1 in 6)
const udderOdds = n => Math.min(0.166, n / 1000);   // (n is the pail count after this one lands: 1 for the first)
const udderSize = n => Math.min(1, n / 55);
const UDDER_PAIL = 0.115;   // each pail's squirt, in bets (x0.5-1.5): ~10% of the stakes go into the udder
const MILK_EM = (() => {             // the expected final multiplier, starting from a splash (x1) in the pail
  const E = (i, c) => { if (i >= MILK_LV.length) return c; const L = MILK_LV[i], pd = L.dry / 4; return pd * c + (1 - pd) * L.m.reduce((a, m) => a + E(i + 1, m), 0) / L.m.length; };
  return E(0, 1);
})();
// (v3.147) little WILD / BONUS flags baked in pixels, stuck on the bottom of those symbols on the reels
const FM_GLYPH = { K: ['101', '101', '110', '101', '101'], C: ['111', '100', '100', '100', '111'], A: ['010', '101', '111', '101', '101'], T: ['111', '010', '010', '010', '010'], E: ['111', '100', '110', '100', '111'], R: ['110', '101', '110', '101', '101'], W: ['101', '101', '101', '111', '101'], I: ['111', '010', '010', '010', '111'], L: ['100', '100', '100', '100', '111'], D: ['110', '101', '101', '101', '110'],
  B: ['110', '101', '110', '101', '110'], O: ['111', '101', '101', '101', '111'], N: ['101', '111', '111', '111', '101'], U: ['101', '101', '101', '101', '111'], S: ['111', '100', '111', '001', '111'] };
function makeFruityFlags(scene) {
  if (scene.textures.exists('fm_lbl_walk')) return;
  for (const [key, word, bg, fg] of [['wild', 'WILD', 0xff2a8a, 0xffffff], ['bonus', 'BONUS', 0xffd23f, 0x1a1020], ['free', 'SCATTER', 0x2ad8ff, 0x1a1020], ['walk', 'WALK', 0xffd23f, 0x1a1020]]) {
    const w = word.length * 4 + 3, h = 9;
    pixTex(scene, 'fm_lbl_' + key, w, h, put => {
      for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const edge = x === 0 || y === 0 || x === w - 1 || y === h - 1; if ((x === 0 || x === w - 1) && (y === 0 || y === h - 1)) continue; put(x, y, edge ? 0x1a1020 : y === 1 ? 0xffffff : bg, 255); }
      [...word].forEach((ch, i) => FM_GLYPH[ch].forEach((row, yy) => [...row].forEach((b, xx) => { if (b === '1') put(2 + i * 4 + xx, 2 + yy, fg, 255); })));
    });
  }
}
// ---- (v3.154) BESSIE, PAINTED: the cow and her udder drawn with the boss painter (BA.paint): rounded lumpy forms, cel
// tones lit from the top-left, ink outlines - no more flat circles and ruler-straight sticks. Two sizes: the little one in
// the machine's window (the udder in 5 swelling stages) and the big one for the Milking (udder, and a teat to stretch).
const COW_W = [0xffffff, 0xeeeef6, 0xcfcfdc, 0xa2a2b6], COW_K = [0x4e4860, 0x34304a, 0x1e1a2c], COW_P = [0xffdcea, 0xf8aec6, 0xe482a2, 0xb85278], COW_H = [0x7a6450, 0x52402e, 0x2e2218];
const cowSeg = (a, b, r, ramp, g) => ({ e: [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, Math.hypot(b[0] - a[0], b[1] - a[1]) / 2 + r * 0.7, r], rot: Math.atan2(b[1] - a[1], b[0] - a[0]), r: ramp, g });
const cowTube = (pts, r0, r1, ramp, g) => pts.slice(0, -1).map((q, i) => cowSeg(q, pts[i + 1], r0 + (r1 - r0) * (i / Math.max(1, pts.length - 2)), ramp, g));
// a leg: a thick thigh tapering through a knobbly knee to a slim shin, a dark hoof with a split
const cowLeg = (top, knee, foot, r, g) => [...cowTube([top, [(top[0] + knee[0]) / 2 + r * 0.25, (top[1] + knee[1]) / 2], knee], r * 1.35, r, COW_W, g), { e: [knee[0], knee[1], r * 1.05, r * 0.95], r: COW_W, g },
  ...cowTube([knee, [(knee[0] + foot[0]) / 2 - r * 0.15, (knee[1] + foot[1]) / 2], foot], r * 0.85, r * 0.7, COW_W, g), { e: [foot[0], foot[1] + r * 0.7, r * 1.05, r * 0.85], r: COW_H }, { l: [[foot[0], foot[1] + r * 0.2], [foot[0], foot[1] + r * 1.4]], c: 0x1a1020, w: 1, m: true }];
// the udder at growth g (0..1), centred on (cx, top): a back bag, two front lobes that sag and bulge, a crease, veins
// when she's full, and four teats splayed outwards. Returns { shapes, tips } (the teat tips, for the milk drips).
function cowUdder(cx, top, g, teats, k) {
  k = k || 1; const rx = (9 + 14 * g) * k, ry = (7 + 12 * g) * k, sh = [], tips = [];
  // (v3.154) one heavy BAG, not two balls: flat where it hangs off her belly, swelling out at the sides, sagging lowest
  // just either side of a soft dip in the middle (where the four quarters meet), a little lopsided
  const cy = top + ry * 0.75, pts = [];
  for (let i = 0; i < 48; i++) {
    const a = i / 48 * Math.PI * 2, sa = Math.sin(a), ca = Math.cos(a);
    let x = cx + rx * ca * (1 + 0.1 * sa) * (ca > 0 ? 1.04 : 1), y = cy + ry * sa * (sa > 0 ? 0.95 + 0.1 * Math.abs(ca) : 0.78);
    y -= ry * 0.16 * Math.exp(-Math.pow((a - Math.PI / 2) / 0.22, 2));               // the dip between the front quarters
    y += ry * 0.06 * Math.exp(-Math.pow((a - Math.PI * 0.32) / 0.3, 2));            // the right side hangs a touch lower
    pts.push([x, Math.max(top, y)]);
  }
  sh.push({ p: pts, r: COW_P, bulge: 0.85, g: 1 });
  sh.push({ l: [[cx - rx * 0.05, top + ry * 0.55], [cx + 0.5 * k, top + ry * 1.1], [cx, top + ry * 1.5]], c: COW_P[3], w: 1, m: true });
  sh.push({ l: [[cx - rx * 0.55, top + ry * 0.9], [cx - rx * 0.5, top + ry * 1.35]], c: COW_P[2], w: 1, m: true }, { l: [[cx + rx * 0.55, top + ry * 0.95], [cx + rx * 0.52, top + ry * 1.38]], c: COW_P[2], w: 1, m: true });
  if (g > 0.55) for (const [a, b, c2] of [[-0.6, 0.6, 1.1], [0.5, 0.7, 1.2], [-0.2, 0.9, 1.4]]) sh.push({ l: [[cx + rx * a, top + ry * b], [cx + rx * a + 2 * k, top + ry * (b + 0.25)], [cx + rx * (a + 0.08), top + ry * c2]], c: 0xc0507a, w: 1, m: true });
  if (teats) [[-0.62, -0.45], [-0.22, -0.14], [0.24, 0.16], [0.64, 0.48]].forEach(([f, ang]) => {
    // each teat hangs from the bag's lower edge (found by walking down the outline at that x)
    const bx = cx + f * rx; let by = cy; for (let yy = cy; yy < cy + ry * 2; yy += 0.5) { let ins = false; for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) { const [xi, yi] = pts[i], [xj, yj] = pts[j]; if ((yi > yy) !== (yj > yy) && bx < (xj - xi) * (yy - yi) / (yj - yi) + xi) ins = !ins; } if (!ins) break; by = yy; }
    const L = (4 + 5 * g) * k, ex = bx + Math.sin(ang) * L, ey = by + Math.cos(ang) * L;
    sh.push(...cowTube([[bx, by - 2 * k], [(bx + ex) / 2 + Math.sin(ang) * 0.8 * k, (by + ey) / 2], [ex, ey]], 2.4 * k, 1.8 * k, COW_P, 2)); tips.push([ex, ey + 1.6 * k]);
  });
  return { shapes: sh, tips };
}
function makeCowTextures(scene) {
  if (scene.textures.exists('cow_wbelly') || typeof BA === 'undefined') return;
  // the window cow (66 x 116): (v3.180) a DEEP body that carries on up out of the top of the window (the drawing
  // crops it at the frame), her belly rounding off at the bottom, patches, two legs. Everything sits 30px lower than
  // the old shallow one, so the belly, legs and udder land in the same places.
  const D = 30;
  BA.paint(scene, 'cow_wbelly', 66, 86 + D, [
    ...cowLeg([12, 22 + D], [9, 50 + D], [11, 74 + D], 5.2, 3), ...cowLeg([54, 22 + D], [58, 49 + D], [55, 74 + D], 5.2, 4),
    // (v3.180b) no straight slab: a big rounded barrel of a body, with a lumpy flank bulging out on each side
    { e: [33, 20, 30, 42], r: COW_W, g: 5 }, { e: [11, 33, 11, 24], rot: 0.18, r: COW_W, g: 5 }, { e: [55, 28, 11, 27], rot: -0.14, r: COW_W, g: 5 },
    { e: [7, 44, 8, 9], rot: 0.3, r: COW_W, g: 5 }, { e: [59, 46, 8, 8], rot: -0.3, r: COW_W, g: 5 },
    { e: [33, 14 + D, 33, 15], r: COW_W, g: 5 }, { e: [14, 20 + D, 13, 10], rot: 0.2, r: COW_W, g: 5 }, { e: [52, 20 + D, 14, 10], rot: -0.2, r: COW_W, g: 5 },
    { e: [16, 12, 13, 11], rot: 0.4, r: COW_K }, { e: [54, 26, 10, 14], rot: -0.2, r: COW_K }, { e: [30, 32, 7, 4], r: COW_K },
    { e: [19, 10 + D, 10, 6], rot: 0.35, r: COW_K }, { e: [47, 17 + D, 8, 5], rot: -0.3, r: COW_K }, { e: [35, 5 + D, 6, 3], r: COW_K }, { e: [8, 22 + D, 4, 3], r: COW_K }
  ]);
  for (let i = 0; i < 5; i++) { const U = cowUdder(32, 6, i / 4, true); BA.paint(scene, 'cow_udder' + i, 64, 64, U.shapes); scene.registry.set('cowTips' + i, U.tips); }
  // the big cow for the Milking (in Milking units; drawn scaled by S): belly, patches, four legs
  BA.paint(scene, 'cow_bbody', 380, 230, [
    ...cowLeg([60, 60], [50, 132], [56, 210], 12, 6), ...cowLeg([92, 66], [98, 136], [92, 210], 11, 7),
    ...cowLeg([300, 64], [292, 134], [298, 210], 11, 8), ...cowLeg([330, 58], [340, 130], [334, 210], 12, 9),
    { e: [190, 44, 182, 46], r: COW_W, g: 10 }, { e: [80, 58, 70, 30], rot: 0.12, r: COW_W, g: 10 }, { e: [300, 58, 72, 30], rot: -0.12, r: COW_W, g: 10 }, { e: [190, 70, 90, 22], r: COW_W, g: 10 },
    { e: [110, 36, 46, 22], rot: 0.25, r: COW_K }, { e: [262, 26, 36, 18], rot: -0.2, r: COW_K }, { e: [330, 52, 20, 12], r: COW_K }, { e: [40, 50, 14, 10], r: COW_K }, { e: [200, 14, 22, 9], r: COW_K }
  ]);
  // (v3.155) a PICKLED ONION for the reels (in place of the gold "+" coin): a glossy purple bulb, a curl of stalk, a root tuft
  BA.paint(scene, 'fm_onion', 22, 22, [{ e: [11, 13.5, 8.2, 7.4], r: [0xf0b0e8, 0xc870c8, 0x9a3a9e, 0x5e1a66] }, { p: [[9.5, 7], [12.5, 7], [13.5, 2], [11, 3.2]], r: [0xb0e070, 0x6aa030, 0x3a6018], bulge: 0.3 },
    { l: [[6, 10], [8, 16.5]], c: 0xe8a0e0, w: 1, m: true }, { l: [[14.5, 9.5], [15, 16]], c: 0x7a2a80, w: 1, m: true }, { d: [[8, 9], [7, 10]], c: 0xffffff },
    { l: [[9, 20.5], [8, 21.5]], c: 0xd8c8a0, w: 1 }, { l: [[11, 20.8], [11, 21.8]], c: 0xd8c8a0, w: 1 }, { l: [[13, 20.5], [14, 21.5]], c: 0xd8c8a0, w: 1 }]);
  BA.paint(scene, 'cow_budder', 150, 110, cowUdder(75, 8, 1, false, 2.4).shapes);
  BA.paint(scene, 'cow_teat', 18, 42, cowTube([[9, 2], [9.6, 20], [9, 38]], 7, 5, COW_P, 1).concat([{ e: [9, 38, 4.5, 3.5], r: [0xe07898, 0xc0587a] }]));
}
// (v3.145) every symbol sits on its own bright tile (like the bosses: loud, saturated, never the same colour twice)
const FM_TILE = { wedge: [0xd8581a, 0xffb43a], coin: [0x0a6a7a, 0x2ad8c8], slow: [0x4a1aa0, 0xa07af6], plate: [0x123ab0, 0x4a9aff], power: [0x127a32, 0x6ade5a],
  heart: [0xa0105a, 0xff5ab0], wheel: null, bessie: [0x4a8a12, 0xb8ec4a], star: [0x140c48, 0x7a3ad0], gouda: [0x6a0a3a, 0xe8408a], scatter: [0x8a5a0a, 0xffd23f], walker: [0x6a0a4a, 0xff6ad0] };
function makeFruityTiles(scene) {
  if (scene.textures.exists('fm_t_star')) return;
  const TW = 36, TH = 28;
  for (const k of Object.keys(FM_TILE)) pixTex(scene, 'fm_t_' + k, TW, TH, put => {
    const C = FM_TILE[k];
    for (let y = 0; y < TH; y++) for (let x = 0; x < TW; x++) {
      const cx = Math.min(x, TW - 1 - x), cy = Math.min(y, TH - 1 - y); if (cx + cy < 3) continue;          // the corners clipped off
      let col;
      if (!C) col = FM_RAINBOW[Math.floor(((x + y * 0.8) / 5 + 100)) % FM_RAINBOW.length];                  // the jackpot wheel: a rainbow
      else { const v = 1 - y / (TH - 1) + (k === 'star' ? -Math.hypot(x - TW / 2, y - TH / 2) / 30 : 0); col = v * 16 > bay(x, y) + 4 ? C[1] : C[0]; }
      if (y === 1 || (cx + cy === 3 && y < TH / 2)) col = 0xffffff;                                           // a glossy top edge
      else if (y === TH - 2) col = 0x1a1020;
      put(x, y, col, y === 1 ? 190 : 255);
    }
  });
}
// (v3.149) THE BOSSES ON THE REELS: the four top-paying symbols are now the game's bosses (portraits cut from their real
// sprites, at twice the detail of the other symbols): the Magma Golem, Baron von Blue, the Mandoline and the Rat King.
const FM_BOSS = { plate: ['magmagolem', 18, 0, 114, 104], power: ['baron', 0, 0, 157, 135], heart: ['mandoline', 0, 0, 120, 128], scatter: ['lou_wink', 7, 0, 30, 30], wheel: ['kingboss', 14, 0, 112, 108] };
const FM_BOSS_NAME = { scatter: 'LOUISE - SCATTER', plate: 'THE MAGMA GOLEM', power: 'BARON VON BLUE', heart: 'THE MANDOLINE', wheel: 'THE RAT KING' };
function makeBossSyms(scene) {
  for (const [sym, [src, sx, sy, sw, sh]] of Object.entries(FM_BOSS)) {
    const key = 'fm_boss_' + sym; if (scene.textures.exists(key) || !scene.textures.exists(src)) continue;
    const f = scene.textures.get(src).get(), N = 44, c = document.createElement('canvas'); c.width = N; c.height = N; const x = c.getContext('2d');
    const k = Math.min((N - 4) / sw, (N - 4) / sh), w = sw * k, h = sh * k;
    x.imageSmoothingEnabled = true; x.imageSmoothingQuality = 'high';
    x.drawImage(f.source.image, f.cutX + sx, f.cutY + sy, sw, sh, (N - w) / 2, (N - h) / 2, w, h);
    // a crisp dark outline round the portrait so it pops off its tile
    const im = x.getImageData(0, 0, N, N), d = im.data, a = i => d[i * 4 + 3] > 90, out = new Uint8ClampedArray(d);
    for (let y = 0; y < N; y++) for (let xx = 0; xx < N; xx++) { const i = y * N + xx; if (a(i)) { out[i * 4 + 3] = 255; continue; }
      if ((xx > 0 && a(i - 1)) || (xx < N - 1 && a(i + 1)) || (y > 0 && a(i - N)) || (y < N - 1 && a(i + N))) { out[i * 4] = 26; out[i * 4 + 1] = 16; out[i * 4 + 2] = 32; out[i * 4 + 3] = 255; } else out[i * 4 + 3] = 0; }
    im.data.set(out); x.putImageData(im, 0, 0); scene.textures.addCanvas(key, c);
  }
}
// (v3.179) the WALKER: a Bessie with a thick gold outline (she struts), on a hot pink tile with a WALK tag
function makeWalkerSym(scene) {
  const T = scene.textures; if (T.exists('fm_walker') || !T.exists('fm_bessie')) return;
  const fr = T.getFrame('fm_bessie'), src = fr.source.image, c = T.createCanvas('fm_walker', 22, 22), x = c.getContext(), tmp = document.createElement('canvas');
  tmp.width = 22; tmp.height = 22; const tx = tmp.getContext('2d'); tx.imageSmoothingEnabled = false; x.imageSmoothingEnabled = false;
  tx.drawImage(src, fr.cutX, fr.cutY, 22, 22, 0, 0, 22, 22); tx.globalCompositeOperation = 'source-in'; tx.fillStyle = '#1a1020'; tx.fillRect(0, 0, 22, 22);
  for (const [dx, dy] of [[-1, 0], [1, 0], [0, -1], [0, 1], [-1, -1], [1, 1], [1, -1], [-1, 1]]) x.drawImage(tmp, dx, dy);
  tx.globalCompositeOperation = 'source-over'; tx.clearRect(0, 0, 22, 22); tx.drawImage(src, fr.cutX, fr.cutY, 22, 22, 0, 0, 22, 22); tx.globalCompositeOperation = 'source-in'; tx.fillStyle = '#ffd23f'; tx.fillRect(0, 0, 22, 22);
  for (const [dx, dy] of [[-1, 0], [1, 0], [0, -1], [0, 1]]) x.drawImage(tmp, dx, dy);
  x.drawImage(src, fr.cutX, fr.cutY, 22, 22, 0, 0, 22, 22); c.refresh();
}
const fmSym = k => FM_BOSS[k] ? 'fm_boss_' + k : k === 'coin' ? 'fm_onion' : 'fm_' + k;   // the texture a symbol draws with ((v3.155) the plain gold coin is a PICKLED ONION now)
function makeFruityTextures(scene) {
  makeFruityTiles(scene); makeFruityFlags(scene); makeBossSyms(scene); makeCowTextures(scene);
  if (scene.textures.exists('fm_wheel')) return;
  const S = 22, c = 10.5;
  const icon = (key, shape) => pixTex(scene, key, S, S, put => {
    const g = []; for (let y = 0; y < S; y++) { g.push([]); for (let x = 0; x < S; x++) g[y].push(shape(x + 0.5, y + 0.5, x, y)); }
    for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
      if (g[y][x] != null) { put(x, y, g[y][x]); continue; }
      const n = [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([dx, dy]) => g[y + dy] && g[y + dy][x + dx] != null);
      if (n) put(x, y, FM_INK);
    }
  });
  const shade = (ramp, v, x, y) => { const f = Math.max(0, Math.min(ramp.length - 1, v * (ramp.length - 1))), i = Math.floor(f); return ramp[Math.min(ramp.length - 1, i + ((f - i) * 16 > bay(x, y) ? 1 : 0))]; };
  const disc = (x, y, cx, cy, r) => Math.hypot(x - cx, y - cy) <= r;
  const CH = [0x8a5a12, 0xc08a18, 0xf0c030, 0xffe070, 0xfff6c0];
  const GOLD = [0x7a4a0a, 0xb8781a, 0xe8b030, 0xffe070, 0xfffad0];
  // the cheese wedge
  icon('fm_wedge', (x, y, px, py) => {
    if (y < 7 || y > 18 || x < 2 || x > 20) return null;
    const top = 7 + (20 - x) * 0.33; if (y < top) return null;
    if (y < top + 3) return shade(CH, 0.95 - (x / 22) * 0.3, px, py);                   // the top face
    for (const [hx, hy, hr] of [[7, 13, 1.8], [13, 15, 1.4], [16, 11.5, 1.1]]) if (disc(x, y, hx, hy, hr)) return y < hy ? CH[0] : CH[1];
    return shade(CH, 0.62 - (y - 12) * 0.04 - (x / 22) * 0.15, px, py);
  });
  // a cheddar coin
  icon('fm_coin', (x, y, px, py) => {
    const d = Math.hypot(x - c, y - c); if (d > 9) return null;
    if (d > 7.2) return shade(GOLD, 0.55 + (-(x - c) - (y - c)) / 18 * 0.5, px, py);
    if (Math.abs(x - c) < 1.2 && Math.abs(y - c) < 4.5) return GOLD[1];                 // a "C"? no: a cheese-slice mark
    if (Math.abs(y - c) < 1.2 && Math.abs(x - c) < 4.5) return GOLD[1];
    return shade(GOLD, 0.62 + (-(x - c) - (y - c)) / 20 * 0.6, px, py);
  });
  // an armour plate
  const ST = [0x2a3048, 0x55618a, 0x8a9ac0, 0xc8d4ec, 0xffffff];
  icon('fm_plate', (x, y, px, py) => {
    const hw = y < 14 ? 8 : 8 - (y - 14) * 1.1; if (y < 3 || y > 20 || Math.abs(x - c) > hw) return null;
    if (Math.abs(x - c) < 1 && y > 5 && y < 17) return ST[1];
    if (disc(x, y, c - 5, 6, 0.9) || disc(x, y, c + 5, 6, 0.9)) return 0xffd23f;
    return shade(ST, 0.6 + (-(x - c)) / 16 * 0.6 - (y - 3) * 0.02, px, py);
  });
  // (v3.160) a MILK PAIL (the symbol that feeds the udder; it was a stopwatch): a tapered tin bucket, milk to the brim,
  // two ribs, a wire hoop handle with a wooden grip
  const PU = [0x2a1a5a, 0x5a3aa0, 0x8a6ad0, 0xc0a8f0, 0xf0e8ff];
  icon('fm_slow', (x, y, px, py) => {
    const me = ((x - c) / 8.6) ** 2 + ((y - 8.5) / 2.6) ** 2;
    if (me <= 1) { const mi = ((x - c) / 7) ** 2 + ((y - 8.8) / 1.7) ** 2; return mi <= 1 ? (y < 8.6 ? 0xffffff : 0xeef0fa) : (x < c ? ST[4] : ST[3]); }
    if (y < 8.5) { if (y > 1 && y < 3 && Math.abs(x - c) < 2.8) return y < 2 ? 0xe8a04a : 0xa8682a;     // the wooden grip
      const hr = Math.hypot((x - c) / 8.4, (y - 9) / 7); return Math.abs(hr - 1) < 0.1 ? ST[2] : null; }   // the wire hoop
    if (y > 20) return null;
    const hw = 8.4 - (y - 8.5) * 0.22; if (Math.abs(x - c) > hw) return null;
    if (Math.abs(y - 12.5) < 0.55 || Math.abs(y - 17) < 0.55) return ST[1];                               // pressed ribs
    return shade(ST, 0.95 - (x - c + hw) / (2 * hw) * 0.8, px, py);
  });
  // a chilli (POWER)
  const RD = [0x5a0e12, 0x9a1a1a, 0xd83a2a, 0xff7a5a, 0xffd0c0];
  icon('fm_power', (x, y, px, py) => {
    if (x > 13 && x < 17 && y > 1 && y < 6 && Math.abs((x - 15) - (y - 3) * 0.4) < 1.3) return 0x3a9a2a;     // the stalk
    const t = (x - 3) / 14; if (t < 0 || t > 1) return null;
    const cy = 6 + t * 3 + Math.sin(t * 3.1) * 5, r = 4.2 * Math.sin(Math.PI * Math.min(1, t * 1.05 + 0.08)) + 0.6;
    if (Math.abs(y - cy) > r) return null;
    if (y - cy < -r * 0.45 && x > 6 && x < 14) return RD[4];
    return shade(RD, 0.7 - (y - cy) / r * 0.3, px, py);
  });
  // 2X
  const GR = [0x0e3a20, 0x1a6a36, 0x2aa04a, 0x6ad878, 0xc8ffd0];
  const X2 = ['##..#.....#', '..#..#...#.', '..#...#.#..', '.#.....#...', '#.....#.#..', '#....#...#.', '###.#.....#'];
  icon('fm_x2', (x, y, px, py) => {
    const bx = Math.floor(x) - 5, by = Math.floor(y) - 8;
    if (by >= 0 && by < 7 && bx >= 0 && bx < 11 && X2[by][bx] === '#') return 0xffffff;
    if (Math.abs(x - c) > 9.5 || Math.abs(y - c) > 7.5) return null;
    return shade(GR, 0.65 - (y - 4) * 0.035 - (x / 22) * 0.12, px, py);
  });
  // a heart
  icon('fm_heart', (x, y, px, py) => {
    const X = (x - c) / 8, Y = -(y - 11) / 8, q = X * X + Y * Y - 0.85, v = q * q * q - X * X * Y * Y * Y;
    if (v > 0) return null;
    if (disc(x, y, c - 3.5, 7.5, 1.6)) return RD[4];
    return shade(RD, 0.72 - (y - 5) * 0.03 - (x - 4) * 0.012, px, py);
  });
  // the golden cheese wheel (the jackpot)
  icon('fm_wheel', (x, y, px, py) => {
    const d = Math.hypot(x - c, (y - c) * 1.05); if (d > 9.6) return null;
    const a = Math.atan2(y - c, x - c);
    if (d < 2.2) return GOLD[4];
    if (d > 8) return shade(GOLD, 0.45 + (-(x - c) - (y - c)) / 20 * 0.6, px, py);
    if (Math.abs(((a / (Math.PI / 4)) % 1 + 1) % 1 - 0.5) > 0.42 && d > 2.5) return GOLD[1];   // the cuts between wedges
    return shade(GOLD, 0.7 + (-(x - c) - (y - c)) / 20 * 0.55, px, py);
  });
  // the rat (the dud)
  const RT = [0x3a3448, 0x5a5468, 0x8a8498, 0xb8b2c4, 0xe8e4f0];
  icon('fm_rat', (x, y, px, py) => {
    if (disc(x, y, 5.5, 6.5, 3.2) || disc(x, y, 16.5, 6.5, 3.2)) return disc(x, y, 5.5, 6.5, 1.6) || disc(x, y, 16.5, 6.5, 1.6) ? 0xd88a9a : RT[2];
    const d = Math.hypot((x - c) / 7.5, (y - 12.5) / 6.5); if (d > 1) return null;
    if (disc(x, y, 8, 11.5, 1.1) || disc(x, y, 13, 11.5, 1.1)) return 0xff3a3a;
    if (disc(x, y, c, 16.5, 1.3)) return 0xd88a9a;
    return shade(RT, 0.62 - (y - 7) * 0.03 - (x - 4) * 0.01, px, py);
  });
  // BESSIE (the wild): a cow's head, white with black patches, pink muzzle, little horns
  const WH = [0x8a8498, 0xc8c4d4, 0xf4f0f8, 0xffffff];
  icon('fm_bessie', (x, y, px, py) => {
    if ((disc(x, y, 4, 5, 2) && y < 6) || (disc(x, y, 18, 5, 2) && y < 6)) return 0xf0e0b0;              // horns
    if (disc(x, y, 3, 9, 2.6) || disc(x, y, 19, 9, 2.6)) return disc(x, y, 3, 9, 1.2) || disc(x, y, 19, 9, 1.2) ? 0xd88a9a : WH[1];   // ears
    const head = Math.hypot((x - c) / 7, (y - 10) / 7.5) <= 1, muz = Math.hypot((x - c) / 6, (y - 16.5) / 4) <= 1;
    if (!head && !muz) return null;
    if (muz) return disc(x, y, c - 2.5, 16.5, 1) || disc(x, y, c + 2.5, 16.5, 1) ? 0x8a3a4a : shade([0xb86a7a, 0xe8a0b0, 0xffd0dc], 0.7 - (y - 13) * 0.06, px, py);
    if (disc(x, y, 7.5, 10, 1.3) || disc(x, y, 13.5, 10, 1.3)) return FM_INK;
    if (disc(x, y, 8, 9.6, 0.5) || disc(x, y, 14, 9.6, 0.5)) return 0xffffff;
    if (disc(x, y, 14, 5.5, 3) || disc(x, y, 6, 13, 1.8)) return 0x2a2438;                                // patches
    return shade(WH, 0.85 - (y - 3) * 0.02 - (x - 4) * 0.012, px, py);
  });
  // (v3.161) the STAR is a ROCKET now (it flies the rocket along the route): white body, red nose and fins, a porthole,
  // a flame out the back, pointing up and to the right
  const RK = [0x6a7488, 0xa8b2c8, 0xdfe6f2, 0xffffff], RR = [0x7a0e18, 0xc8202a, 0xff4a4a, 0xff9a8a];
  icon('fm_star', (x, y, px, py) => {
    const dx = x - c, dy = y - 11, u = (dx - dy) * 0.7071, v = (dx + dy) * 0.7071, av = Math.abs(v);
    if (u > 3.5 && u < 9.5 && av < 3.4 * (9.5 - u) / 6) return shade(RR, 0.85 - v / 8 - (9.5 - u) * 0.02, px, py);           // the nose cone
    if (u >= -4.5 && u <= 3.5 && av < 3.4) {
      if (Math.hypot(u - 0.8, v) < 1.9) return Math.hypot(u - 0.8, v) < 1.2 ? (u > 1 && v < 0 ? 0xc8f4ff : 0x3a9ae0) : RR[1];   // the porthole
      if (Math.abs(u + 3) < 0.6) return RR[1];                                                                                     // a red band
      return shade(RK, 0.85 - v / 7, px, py); }
    if (u > -7.5 && u < -2 && av >= 3.4 && av < 3.4 + (u + 7.5) * 0.0 + Math.min(3.6, (-2 - u) * 0.9)) return shade(RR, 0.7 - v / 10, px, py);   // the fins
    if (u <= -4.5 && u > -10 && av < 2.6 * (u + 10) / 5.5) return u > -6.5 ? 0xfff2a0 : av < 0.9 ? 0xffd23f : 0xff7a2a;            // the flame
    return null;
  });
  // (v3.161) the COLLECT CHEESE: a round red-waxed cheese wheel with a wedge cut out (the plain cheese is a wedge), so they never look alike
  const WX = [0x6a0a12, 0xa8141e, 0xe0303a, 0xff7a6a];
  icon('fm_gouda', (x, y, px, py) => {
    const dx = x - c, dy = y - 11, d = Math.hypot(dx, dy); if (d > 9.6) return null;
    const a = Math.atan2(dy, dx); if (a > -1.15 && a < -0.05 && d > 1.2) return null;                                    // the wedge cut out
    if (d > 7.4) return shade(WX, 0.8 - (dx + dy) / 24, px, py);                                                           // the wax rind
    if (Math.abs(a + 1.15) < 0.18 && d > 1.2 || Math.abs(a + 0.05) < 0.18 && d > 1.2) return CH[1];                       // the cut faces
    for (const [hx, hy, hr] of [[-3, 2.5, 1.5], [2.5, 3.5, 1.2], [-4, -2.5, 1], [0.5, -0.5, 0.9]]) if (Math.hypot(dx - hx, dy - hy) < hr) return CH[1];
    return shade(CH, 0.9 - (dx + dy) / 26, px, py);
  });
}

// ---- the camp bar (a station on the moon): a little lean-to with a counter, a stool, a neon sign and the machine
// (v3.119) THE MOON BAR, a proper building: a plank-walled pub with a pitched tin roof, a MOON BAR marquee on top,
// a CHEESE HERE banner under the eaves, BEER glowing in the window, a SPINS board, and the door propped open - the
// doorway is see-through, and the camp draws a slice of the bar's real inside behind it (runhub.js: barInside), which
// slides as you walk past. Outside on the plinth: a little beer garden - a parasol table, a stool and a GAMES A-board.
// 76 x 84 art px, two frames (the bulbs chase). Stone plinth along the bottom 8 rows.
const BAR_DOOR = { x0: 24, x1: 37, y0: 47, y1: 75 };      // the doorway (art px, transparent)
function makeBarTexture(scene) {
  const F = {
    M: ['#.#', '###', '###', '#.#', '#.#'], O: ['###', '#.#', '#.#', '#.#', '###'], N: ['##.', '#.#', '#.#', '#.#', '#.#'], B: ['##.', '#.#', '##.', '#.#', '##.'],
    A: ['.#.', '#.#', '###', '#.#', '#.#'], R: ['##.', '#.#', '##.', '#.#', '#.#'], C: ['###', '#..', '#..', '#..', '###'], H: ['#.#', '#.#', '###', '#.#', '#.#'],
    E: ['###', '#..', '##.', '#..', '###'], S: ['###', '#..', '###', '..#', '###'], P: ['##.', '#.#', '##.', '#..', '#..'], I: ['###', '.#.', '.#.', '.#.', '###'],
    G: ['###', '#..', '#.#', '#.#', '###'], '!': ['#', '#', '#', '.', '#'], ' ': ['..', '..', '..', '..', '..']
  };
  for (const fr of [0, 1]) pixTex(scene, fr ? 'cr_bar1' : 'cr_bar', 76, 84, (put, w, h) => {
    const rect = (x0, y0, x1, y1, f) => { for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) { const c = typeof f === 'function' ? f(x, y) : f; if (c != null) put(x, y, c); } };
    const text = (str, x, y, col) => { for (const ch of str) { const g = F[ch] || F[' ']; g.forEach((row, gy) => [...row].forEach((q, gx) => { if (q === '#') put(x + gx, y + gy, typeof col === 'function' ? col(ch) : col); })); x += g[0].length + 1; } };
    const tw = str => [...str].reduce((a, ch) => a + (F[ch] || F[' '])[0].length + 1, -1);
    const INK = 0x1a1020, WD = [0x2a160c, 0x4a2a14, 0x6a3e1e, 0x8a5a2a, 0xa8743a], ROOF = [0x3a3448, 0x5e566e, 0x7a7290, 0x9a92b0];
    // --- the plinth (whole width) and the beer-garden deck on it
    for (let y = 76; y < 84; y++) for (let x = 0; x < 76; x++) { const row = (y - 76) >> 2, mort = (y - 76) % 4 === 3 || (x + row * 5) % 10 === 0; put(x, y, x === 0 || x === 75 ? INK : mort ? 0x3a3448 : y === 76 ? 0xa8a0b8 : row ? 0x5e566e : 0x7a7290); }
    rect(56, 74, 75, 75, (x, y) => y === 74 ? WD[3] : (x % 4 === 0 ? WD[0] : WD[1]));
    // --- the building: plank walls
    rect(3, 34, 55, 75, (x, y) => x === 3 || x === 55 ? INK : (y % 5 === 0 ? WD[0] : (x * 7 + Math.floor(y / 5) * 13) % 23 === 0 ? WD[1] : x < 8 ? WD[3] : x > 50 ? WD[1] : WD[2]));
    rect(4, 70, 54, 75, (x, y) => y === 70 ? INK : (x + y) % 6 === 0 ? 0x5e566e : 0x7a7290);              // stone skirting
    // --- the pitched tin roof, overhanging both sides
    for (let y = 18; y <= 33; y++) { const half = 8 + Math.round((y - 18) * 1.45); for (let x = 29 - half; x <= 29 + half; x++) { if (x < 0 || x > 58) continue; const edge = x === 29 - half || x === 29 + half || y === 33;
      put(x, y, edge ? INK : (x % 3 === 0 ? ROOF[0] : x < 29 ? ROOF[2] : ROOF[1])); } }
    rect(0, 33, 58, 34, (x, y) => y === 33 ? INK : ROOF[3]);
    rect(22, 14, 25, 20, (x, y) => x === 22 || x === 25 ? INK : 0x7a2a2a); rect(21, 13, 26, 14, INK);         // the chimney
    // --- the MOON BAR marquee on two posts over the roof ridge, bulbs chasing round it
    rect(17, 6, 18, 18, INK); rect(40, 6, 41, 18, INK);
    rect(9, 0, 49, 9, (x, y) => (x === 9 || x === 49 || y === 0 || y === 9) ? INK : 0x2a0a3a);
    for (let x = 10; x <= 48; x += 2) for (const y of [1, 8]) put(x, y, ((x >> 1) + fr) % 2 ? 0xfff0a0 : 0x8a5a12);
    { const T = 'MOON BAR'; text(T, 29 - (tw(T) >> 1), 2, ch => (('MOON BAR'.indexOf(ch) + fr) % 2 ? 0xff6ad0 : 0xffd23f)); }
    // --- CHEESE HERE banner under the eaves
    rect(5, 36, 53, 43, (x, y) => (x === 5 || x === 53 || y === 36 || y === 43) ? INK : 0xffd23f);
    rect(6, 37, 52, 37, 0xfff0a0); rect(6, 42, 52, 42, 0xc8902a);
    { const T = 'CHEESE HERE'; text(T, 29 - (tw(T) >> 1), 37, 0x8a1a2a); }
    // --- the door: frame, the open door swung back against the wall (left), the doorway itself left see-through
    const D = BAR_DOOR;
    rect(D.x0 - 2, D.y0 - 2, D.x1 + 2, D.y1, (x, y) => (x < D.x0 || x > D.x1 || y < D.y0) ? (x === D.x0 - 2 || x === D.x1 + 2 || y === D.y0 - 2 ? INK : WD[4]) : null);
    for (let y = D.y0; y <= D.y1; y++) for (let x = D.x0; x <= D.x1; x++) put(x, y, 0, 0);
    rect(D.x0 - 9, D.y0 + 1, D.x0 - 3, D.y1, (x, y) => (x === D.x0 - 9 || x === D.x0 - 3 || y === D.y0 + 1) ? INK : (y - D.y0) % 9 === 4 ? WD[1] : WD[3]);     // the door, open
    rect(D.x0 - 6, D.y0 + 13, D.x0 - 5, D.y0 + 14, 0xffd23f);
    rect(D.x0 - 1, D.y1 + 1, D.x1 + 1, D.y1 + 1, 0x8a1a2a);                                                     // a red mat
    // --- the window, glowing, BEER in amber neon
    rect(41, 48, 53, 62, (x, y) => (x === 41 || x === 53 || y === 48 || y === 62) ? INK : (x === 47 || y === 55) ? WD[0] : ((x + y + fr) % 7 === 0 ? 0xffe8a0 : 0xffc860));
    rect(40, 63, 54, 64, (x, y) => y === 63 ? WD[4] : INK);
    { const T = 'BEER'; rect(41, 66, 41 + tw(T) + 2, 72, (x, y) => (y === 66 || y === 72 || x === 41 || x === 41 + tw(T) + 2) ? INK : 0x2a0a10); text(T, 43, 67, fr ? 0xffb03a : 0xffd27a); }
    // --- SPINS board hung by the door (left wall), with chasing dots
    rect(5, 49, 18, 57, (x, y) => (x === 5 || x === 18 || y === 49 || y === 57) ? INK : 0x3a0e4a);
    { const T = 'SPINS'; text(T, 6 + ((12 - tw(T)) >> 1) + 1, 51, 0xff6ad0); }
    for (let x = 6; x <= 17; x += 2) put(x, 58, ((x >> 1) + fr) % 2 ? 0xff6ad0 : 0x5a1a5a);
    // --- bulbs along the eaves
    for (let x = 1; x <= 57; x += 3) put(x, 35, (Math.floor(x / 3) + fr) % 2 ? 0xffe060 : 0x7dff8a);
    // --- the beer garden: parasol table, a stool, the GAMES A-board
    rect(63, 50, 64, 73, 0xc8ccd8);                                                                              // parasol pole
    for (let y = 44; y <= 50; y++) { const hw = 1 + (y - 44) * 1.6; for (let x = Math.round(63.5 - hw); x <= Math.round(63.5 + hw); x++) if (x >= 56 && x <= 75) put(x, y, y === 50 || x === Math.round(63.5 - hw) || x === Math.round(63.5 + hw) ? INK : ((x >> 1) % 2 ? 0xff4a6a : 0xf4ecd8)); }
    rect(58, 64, 69, 65, (x, y) => y === 64 ? WD[4] : WD[1]); rect(59, 66, 59, 73, WD[1]); rect(68, 66, 68, 73, WD[1]);   // the table
    rect(60, 61, 61, 63, 0xf4ecd8); rect(60, 60, 61, 60, 0xffffff); rect(66, 61, 67, 63, 0xffb03a);              // a pint and a cheese
    rect(71, 68, 74, 69, 0xd83a2a); rect(72, 70, 72, 73, 0xc8ccd8); rect(73, 70, 73, 73, 0xc8ccd8);                 // a stool
  });
  // the GAMES A-board is its own little sprite (it stands on the ground in front)
  pixTex(scene, 'cr_games', 22, 18, (put) => {
    const INK = 0x1a1020;
    for (let y = 0; y < 18; y++) for (let x = 0; x < 22; x++) {
      const lx = 1 + Math.round(y * 0.12), rx = 20 - Math.round(y * 0.12);
      if (x < lx || x > rx || y > 14) continue;
      put(x, y, x === lx || x === rx || y === 0 || y === 14 ? INK : 0x0e2a20);
    }
    for (const x0 of [3, 18]) for (let y = 14; y < 18; y++) put(x0 + (x0 < 11 ? -Math.round((y - 14) * 0.4) : Math.round((y - 14) * 0.4)), y, INK);
    const G = { G: ['###', '#..', '#.#', '#.#', '###'], A: ['.#.', '#.#', '###', '#.#', '#.#'], M: ['#.#', '###', '###', '#.#', '#.#'], E: ['###', '#..', '##.', '#..', '###'], S: ['###', '#..', '###', '..#', '###'] };
    let x = 2; for (const ch of 'GAMES') { G[ch].forEach((row, gy) => [...row].forEach((q, gx) => { if (q === '#') put(x + gx, 4 + gy, 0x5ce1ff); })); x += 4; }
    for (let k = 0; k < 4; k++) put(5 + k * 4, 11, [0xffd23f, 0xff6ad0, 0x7dff8a, 0xff9a2a][k]);
  });
}


// ---------------------------------------------------------------- the machine (v3.104: one cabinet, four buttons)
// Everything is part of the cabinet: the TRAIL is a row of lamps on the top glass, the reels sit in the window, the
// LEFT GLASS shows the cheese strength, the RIGHT GLASS a little pay table at your bet, an LED ticker talks to you, and
// the deck has four arcade buttons: BET -, BET +, the lit one (TAKE when you're on the trail, MEGA when you have one)
// and SPIN. Controller: A spin, X take / mega, LB / RB (or left / right) bet, Y strength, B leave.
const FM_ICON = 1.28;   // (v3.120) symbols drawn 28% bigger on the upright machine
const FM_RAINBOW = [0xff4a6a, 0xff9a2a, 0xffe040, 0x7dff8a, 0x2ad8e8, 0x6a8aff, 0xc86aff, 0xff6ad0];
const FM = { red: [0x3a0810, 0x5a0e1a, 0x8a1a2a, 0xb83040, 0xe05a5a], gold: [0x5a3a0a, 0x8a5a12, 0xc8902a, 0xffd23f, 0xfff0a0], chrome: [0x3a3448, 0x6a7088, 0x9aa4b8, 0xc8ccd8, 0xf4f8ff] };
const FM_LAMP = { C: [0x2a2440, 0x6a5aa0], FREE: [0x0e3a44, 0x2ad8e8], SUPER: [0x0e3a44, 0x7af0ff], RAT: [0x4a1a08, 0xff8a2a], RESPIN: [0x4a3a08, 0xffd23f], JACKPOT: [0x5a3a0a, 0xfff0a0],
  COLLECT: [0x0a3a1a, 0x4ae86a], CHAIN: [0x3a0a3a, 0xe85ae8], MARCH: [0x0a2a4a, 0x5aa8ff], MEGA: [0x4a0a1a, 0xff4a6a],
  LOU: [0x4a0a3a, 0xff6ad0], WALK: [0x2a3a0a, 0xb8ec4a], BOTH: [0x3a2a0a, 0xffb43a], STACK: [0x1a3a2a, 0x6affc0], WALK2: [0x2a3a0a, 0xd8ff6a], WX2: [0x3a0a0a, 0xff5a5a], WX3: [0x3a0a0a, 0xff8a5a] };   // (v3.164) the POWERS
const FM_SHORT = { LOU: 'LOUISE GOES WILD', WALK: 'WALKING WILDS', BOTH: 'PAYS BOTH WAYS', STACK: 'STACKED BESSIES', WALK2: 'MORE WALKERS', WX2: 'BESSIE WINS x2', WX3: 'BESSIE WINS x3', FREE: 'FREE', SUPER: 'SUPER', RAT: 'RAT', RESPIN: 'COINS', JACKPOT: 'JACKPOT', COLLECT: 'COLLECT', CHAIN: 'CHAIN COLLECT', MARCH: 'MARCH COLLECT', MEGA: 'MEGA COLLECT' };

class FruityScene extends Phaser.Scene {
  constructor() { super('fruity'); }
  init(data) { this.from = (data && data.from) || 'shop'; this.backTo = data && data.back; }
  bal() { return this.from === 'camp' ? Meta.crumbs() : Shop.get(this.registry).coins; }
  addBal(n) {                                       // whole units only; the fractions are carried, so the 95% is exact
    const t = n + (this.carry || 0), w = Math.floor(t + 1e-9); this.carry = t - w;
    if (w === 0) return 0;
    if (this.from === 'camp') Meta.addCrumbs(w); else { const s = Shop.get(this.registry); s.coins += w; Shop.set(this.registry, s); }
    return w;
  }
  unit() { return this.from === 'camp' ? 'CRUMBS' : 'CHEDDAR'; }
  bet() { return SLOT_BETS[this.from][this.betI]; }
  saveTrail() { this.registry.set('slot_' + this.from, { sk: this.sk, betI: this.betI, pos: this.pos }); }
  create() {
    makeTextures(this); makeFruityTextures(this); makeLouiseTextures(this); makeBossSyms(this); makeWalkerSym(this);   // (v3.162) again, now Louise exists: her scatter portrait
    this.cameras.main.setBackgroundColor('#0e0810'); this.cameras.main.fadeIn(220, 0, 0, 0);
    Sound.init(); Sound.music('slots');   // (v3.145) its own tune
    const sv = this.registry.get('slot_' + this.from) || {};
    // (v3.153) one strength (mature): the cheese button's gone - too complicated
    this.sk = 'mature'; this.betI = sv.betI !== undefined ? sv.betI : 1; this.pos = sv.pos !== undefined ? Math.min(sv.pos, SLOT.STRENGTHS.mature.trail.length - 2) : -1; this.dispPos = this.pos;
    this.carry = 0; this.going = false; this.ph = 'idle'; this.t = 0; this.free = 0; this.lastWin = 0; this.winLines = []; this.coins = []; this.sparks = []; this.flyers = []; this.banner = null;
    // (v3.146) sess0: the balance you walked up with, for this session's win/loss
    this.shownBal = this.bal(); this.sess0 = this.bal(); this.sessN = 0; this.press = {}; this.R = [0, 1, 2, 3, 4].map(() => ({ pos: Math.floor(Math.random() * 30), stop: null, v: 0, ant: false })); this.sticky = [];
    this.bg = this.add.graphics().setDepth(0); this.cab = this.add.graphics().setDepth(1);
    this.sym = this.R.map(() => [0, 1, 2, 3, 4].map(() => this.add.image(0, 0, 'fm_wedge').setDepth(2)));
    this.tile = this.R.map(() => [0, 1, 2, 3, 4].map(() => this.add.image(0, 0, 'fm_t_wedge').setDepth(1.95)));
    this.flag = this.R.map(() => [0, 1, 2, 3, 4].map(() => this.add.image(0, 0, 'fm_lbl_wild').setDepth(2.05).setVisible(false)));   // (v3.147) WILD / BONUS
    this.stickyIm = []; for (let i = 0; i < 15; i++) this.stickyIm.push(this.add.image(0, 0, 'fm_bessie').setDepth(2.5).setVisible(false));
    this.payIm = []; this.fg = this.add.graphics().setDepth(3); this.ui = this.add.container(0, 0).setDepth(4);
    this.fx = this.add.graphics().setDepth(6);
    this.lou = this.add.image(0, 0, 'lou_idle').setOrigin(0.5, 1).setDepth(1.5); this.louPose = 'idle'; this.louT = 0;
    const kb = this.input.keyboard;
    if (kb) {
      kb.on('keydown-SPACE', () => this.act('spin')); kb.on('keydown-ENTER', () => this.act('spin'));
      kb.on('keydown-T', () => this.act('take')); kb.on('keydown-X', () => this.act('take'));
      kb.on('keydown-LEFT', () => this.act('down')); kb.on('keydown-RIGHT', () => this.act('up')); kb.on('keydown-S', () => this.act('strength'));
      kb.on('keydown-ESC', () => this.act('back'));
    }
    const padOff = typeof Pad !== 'undefined' ? Pad.on(b => this.act({ a: 'spin', x: 'take', lb: 'down', left: 'down', rb: 'up', right: 'up', y: 'strength', b: 'back', back: 'back' }[b])) : null;
    if (padOff) this.events.once('shutdown', padOff);
    this.input.on('pointerdown', p => { if (this.mk) { const Gm = this.milkGeo(); let best = -1, bd = 1e9; Gm.teats.forEach((tp, k) => { const d = Math.hypot(p.x - tp.x, (p.y - tp.y - 20 * Gm.S) * 0.6); if (d < bd) { bd = d; best = k; } }); if (bd < 60 * Gm.S) { this.mk.sel = best; this.milkPick(best); } return; } if (this.rules) { const q = this.rules.boxes.find(b => p.x >= b.x && p.x <= b.x + b.w && p.y >= b.y && p.y <= b.y + b.h); if (q) q.fn(); return; } const hit = [...(this.boxes || []), ...(this.oBoxes || [])].reverse().find(q => q.on() && p.x >= q.x && p.x <= q.x + q.w && p.y >= q.y && p.y <= q.y + q.h); if (hit) hit.fn(); });
    this.bcLoad(); this.leverT = 0;
    this.build();
    this.scale.on('resize', this.build, this);
    this.events.once('shutdown', () => { this.scale.off('resize', this.build, this); this.saveTrail(); });
    this.say(this.from === 'camp' ? 'LOUISE: WELCOME TO THE MOON BAR, CHRIS!' : 'LOUISE: SPIN ME, CHEF!');
  }
  say(m, col) { this.msg = m; this.msgCol = col || '#ff5a3a'; this.msgT0 = this.t; if (this.msgT) this.msgT.setText(m).setColor(this.msgCol); }
  // ---------------------------------------------------------------- layout (v3.120): an UPRIGHT cabinet, cash-register shaped
  // In art pixels (z screen px each). The cabinet is CWa wide and runs off the bottom of the screen; beside it on the
  // right, the pull LEVER and THE BIG CHEESE builder tower. FW = the whole footprint (cabinet + lever + tower).
  geom() {
    // (v3.145) wider: the BURSTING UDDER lives inside the cabinet now, in a window right of the reels
    const W = this.scale.width, H = this.scale.height, CHa = 204, CWa = 300, FW = CWa + 28;
    const z = Math.max(1, Math.min((H - 2) / CHa, (W - 8) / (FW + 50)));
    const ox = Math.round((W - FW * z) / 2 + 24 * z), oy = Math.round((H - CHa * z) / 2);
    const A = (x, y) => ({ x: ox + x * z, y: oy + y * z });
    const cw = 40 * z, chh = 30 * z, gap = 3 * z, rw = 5 * cw + 4 * gap, rh = 3 * chh, rx = ox + 8 * z, ry = oy + 68 * z;
    return { W, H, z, zi: z, CWa, CHa, FW, ox, oy, A, cw, chh, rw, rh, rx, ry, gap, LX: CWa + 14, LY: 112, TX: 228, TW: 66 };   // TX/TW: the udder window
  }
  cell(r, k) { const G = this.geom(); return { x: G.rx + r * (G.cw + G.gap) + G.cw / 2, y: G.ry + k * G.chh + G.chh / 2 }; }
  // the deck's buttons: [id, x, w (art px), label, controller hint]
  deck() { const o = 34, mg = typeof Shop !== 'undefined' && Shop.megaLeft() > 0; return mg ? [['down', o + 8, 32, 'BET-', 'LB'], ['up', o + 43, 32, 'BET+', 'RB'], ['spin', o + 82, 92, 'SPIN', 'A'], ['take', o + 178, 46, 'MEGA', 'X']] : [['down', o + 8, 32, 'BET-', 'LB'], ['up', o + 43, 32, 'BET+', 'RB'], ['spin', o + 82, 142, 'SPIN', 'A']]; }   // (v3.153) no TAKE, no strength: bet and spin (and MEGA spins if you've bought any)
  lampGeo() { const n = SLOT.STRENGTHS[this.sk].trail.length, lw = 212 / n; return { n, lw, x: p => 8 + p * lw, y: 44 }; }
  build() {
    const G = this.geom(), z = G.z, f = (s, c, o) => Object.assign({ fontFamily: PIXEL, fontSize: Math.max(6, Math.round(s * z)) + 'px', color: c, stroke: '#1a1020', strokeThickness: Math.max(2, Math.round(z * 1.2)) }, o || {});
    this.ui.removeAll(true); this.boxes = []; this.payIm.forEach(im => im.destroy()); this.payIm = [];
    if (this.glows) this.glows.forEach(q => q.destroy()); this.glows = [];
    // deck buttons
    this.btnT = {};
    for (const [id, x, w, , hint] of this.deck()) {
      const p = G.A(x, 186), B = { id, x: p.x, y: p.y, w: w * z, h: 18 * z, on: () => true, fn: () => this.act(id) }; this.boxes.push(B);
      const pad = typeof inputDevice === 'function' && inputDevice() === 'pad';   // (v3.157) bigger labels; the pad hints only on a pad
      this.btnT[id] = [this.add.text(p.x + w * z / 2, p.y + 7 * z, '', f(id === 'spin' ? 7.5 : 4.6, '#ffffff', { strokeThickness: Math.round(z * 1.4) })).setOrigin(0.5), this.add.text(p.x + w * z - 3 * z, p.y + 14 * z, hint, f(2.4, '#ffffff', { strokeThickness: 2 })).setOrigin(1, 0.5).setAlpha(0.7).setVisible(pad)];
      this.ui.add(this.btnT[id]);
    }
    // the lever: tap the ball (or anywhere on the arm's sweep) to pull it
    { const p = G.A(G.LX - 12, G.LY - 76); this.boxes.push({ x: p.x, y: p.y, w: 26 * z, h: 100 * z, on: () => true, fn: () => this.act('spin') }); }
    this.boxes.push({ x: G.rx, y: G.ry, w: G.rw, h: G.rh, on: () => true, fn: () => this.act('spin') });   // (v3.157) tap the reels to spin (or skip the count-up)
    const ex = this.add.text(8, 8, 'EXIT  (B)', f(3.6, '#ffffff', { backgroundColor: '#2a1a2a', padding: { x: 6, y: 4 } })).setDepth(4); this.ui.add(ex);
    this.boxes.push({ x: 8, y: 8, w: ex.width, h: ex.height, on: () => true, fn: () => this.act('back') });
    // THE NAME: a letter each, so they can bounce and flash one by one
    this.nameL = [...'RIDIC LOUISE'].map((ch, i, all) => { const q = G.A(G.CWa / 2 + (i - (all.length - 1) / 2) * 18.5, 19); const t = this.add.text(q.x, q.y, ch, f(20, '#ffd23f', { stroke: '#2a0a0a', strokeThickness: Math.round(z * 3) })).setOrigin(0.5); this.ui.add(t); return t; });
    if (this.sticker) this.sticker.destroy();
    { const q = G.A(G.CWa / 2, 37), t = this.add.text(q.x, q.y, 'BURSTING UDDER MAX CHEESE GRATER 9000', f(5, '#1a1020', { stroke: '#fff6c0', strokeThickness: Math.max(1, Math.round(z * 0.7)), backgroundColor: '#ffd23f', padding: { x: Math.round(3 * z), y: Math.round(0.6 * z) } })).setOrigin(0.5).setRotation(-0.03).setDepth(4.5); this.sticker = t; }
    // the meters, the LED ticker
    this.metT = ['CREDIT', 'BET', 'WIN'].map((lab, i) => { const p = G.A(10 + i * 72, 165); const L = this.add.text(p.x + 2 * z, p.y, lab, f(2.4, '#c8ccd8', { strokeThickness: 2 })).setOrigin(0, 0.5), V = this.add.text(p.x + 68 * z, p.y, '', f(4.6, '#ff4a2a', { stroke: '#1a0404' })).setOrigin(1, 0.5); this.ui.add([L, V]); return V; });
    this.sessT = [this.add.text(G.A(230, 175).x, G.A(230, 175).y, 'SESSION', f(2.2, '#c8ccd8', { strokeThickness: 2 })).setOrigin(0, 0.5), this.add.text(G.A(292, 175).x, G.A(292, 175).y, '', f(4, '#7dff8a', { stroke: '#1a0404' })).setOrigin(1, 0.5)]; this.ui.add(this.sessT);
    this.msgT = this.add.text(G.A(116, 177).x, G.A(G.CWa / 2, 177).y, this.msg || '', f(3.2, this.msgCol || '#ff5a3a', { stroke: '#1a0404' })).setOrigin(0.5); this.ui.add(this.msgT);
    // trail lamps
    const LG = this.lampGeo();
    this.lampT = SLOT.STRENGTHS[this.sk].trail.map(() => { const t = this.add.text(0, 0, '', f(2.7, '#ffffff', { strokeThickness: 2, align: 'center', lineSpacing: -Math.round(z * 0.6) })).setOrigin(0.5); this.ui.add(t); return t; });
    // (v3.145) THE BURSTING UDDER window texts: a label up top, the pot on the pail, the must-burst count under it
    { const c = G.TX + G.TW / 2;
      this.bcT = [this.add.text(G.A(c, 49).x, G.A(c, 49).y, 'THE BIG UDDER', f(2.8, '#ffd0dc', { stroke: '#5a0e2a', strokeThickness: Math.round(z * 1.2) })).setOrigin(0.5),
        this.add.text(G.A(c, 142.5).x, G.A(c, 142.5).y, '', f(3.4, '#ffffff', { stroke: '#123a70' })).setOrigin(0.5),
        this.add.text(G.A(c, 160).x, G.A(c, 160).y, '', f(2.3, '#ffd0dc', { strokeThickness: 2, align: 'center' })).setOrigin(0.5, 0)];
      this.ui.add(this.bcT); }
    // RULES (v3.145)
    { const rb = this.add.text(G.W - 8, 8, 'RULES  ?', f(3.6, '#1a1020', { stroke: '#1a1020', strokeThickness: 0, backgroundColor: '#ffd23f', padding: { x: 6, y: 4 } })).setOrigin(1, 0).setDepth(4); this.ui.add(rb);
      this.boxes.push({ x: G.W - 8 - rb.width, y: 8, w: rb.width, h: rb.height, on: () => true, fn: () => this.rulesOpen() }); }
    // a strength badge on the topper's corner
    this.strT = this.add.text(G.A(G.CWa - 10, 52 + 3).x, G.A(G.CWa - 10, 52 + 3).y, '', f(2.4, '#ffffff')).setOrigin(1, 0.5).setVisible(false); this.ui.add(this.strT);
    // pixel glows: behind the name, the SPIN button and the jar
    const gl = (x, y, s, col) => { const q = G.A(x, y), im = this.add.image(q.x, q.y, 'pxglow').setBlendMode(Phaser.BlendModes.ADD).setTint(col).setScale(s * z).setDepth(0.95); this.glows.push(im); return im; };
    this.glowName = gl(G.CWa / 2, 20, 3.6, 0xff4a9a); this.glowSpin = gl(230, 194, 1.4, 0x2aff6a); this.glowJar = gl(G.TX + G.TW / 2, 100, 1.6, 0xff8ab0);
    this.neon = [];
    this.refresh();
  }
  refresh() {
    if (!this.btnT) return;
    const live = this.live(), lab = { down: 'BET-', up: 'BET+', strength: '', take: this.ctxLabel(), spin: this.ph === 'idle' ? (this.free > 0 ? 'FREE ' + this.free : 'SPIN') : this.ph === 'show' ? 'SKIP' : '...' };
    for (const id in this.btnT) { if (id !== 'strength') this.btnT[id][0].setText(lab[id]); this.btnT[id][0].setAlpha(live[id] ? 1 : 0.35); }
    if (this.btnT.strength) this.btnT.strength[0].setText(SLOT.STRENGTHS[this.sk].name.split(' ').pop()).setColor('#' + SLOT.STRENGTHS[this.sk].col.toString(16).padStart(6, '0'));
    this.bcRefresh();
  }
  ctxLabel() { return 'MEGA x' + Shop.megaLeft(); }
  live() { const idle = this.ph === 'idle'; return { down: this.canSetup(), up: this.canSetup(), strength: this.canSetup(), take: idle && Shop.megaLeft() > 0 && this.free <= 0, spin: idle || this.ph === 'show' }; }
  canSetup() { return this.ph === 'idle' && this.free <= 0; }
  stepName(p) { const s = SLOT.STRENGTHS[this.sk].trail[p]; return s === 'C' ? String(Math.max(1, Math.round(SLOT.TUNE[this.sk].val[p] * this.bet()))) : FM_SHORT[s]; }
  // ---------------------------------------------------------------- the four buttons (and Y / B)
  act(id) {
    if (!id || this.going) return;
    if (this.rules) { if (id === 'back' || id === 'take') this.rulesClose(); else if (id === 'spin' || id === 'up') this.rulesPage(1); else if (id === 'down') this.rulesPage(-1); return; }
    this.press[id] = 0.15;
    if (this.mk) { const M = this.mk; if (id === 'up' || id === 'down') { M.sel = (M.sel + (id === 'up' ? 1 : 3)) % 4; Sound.sfx('blip'); } else if (id === 'spin' || id === 'take') this.milkPick(M.sel); return; }
    if (this.ph === 'rat' && this.ratCells && !this.ratDone) {          // the rat trap on a controller: left / right choose, A picks
      const n = this.ratCells.length, closed = i => !this.ratCells[i].open;
      if (id === 'up' || id === 'down') { let k = this.ratSel; for (let j = 0; j < n; j++) { k = (k + (id === 'up' ? 1 : -1) + n) % n; if (closed(k)) break; } this.ratSel = k; this.ratPaint(); Sound.sfx('blip'); return; }
      if (id === 'spin' || id === 'take') { if (!closed(this.ratSel)) { const k = this.ratCells.findIndex((c, i) => closed(i)); if (k < 0) return; this.ratSel = k; } this.ratPick(this.ratCells[this.ratSel]); return; }
    }
    if (id === 'back') { if (this.ph !== 'idle') return; this.going = true; this.saveTrail(); Sound.sfx('wave'); this.cameras.main.fadeOut(200, 0, 0, 0); this.time.delayedCall(220, () => { if (this.backTo === 'bar') this.scene.start('barroom'); else if (this.from === 'camp') this.scene.start('level1', { camp: true, at: 2.62 }); else this.scene.start('shop'); }); return; }
    if (id === 'spin') { if (this.ph === 'show') { if (this.count) this.count.t = this.count.dur; return; } if (this.ph === 'idle') this.spin(); return; }
    if (id === 'take') { if (this.ph !== 'idle') return; if (Shop.megaLeft() > 0 && this.free <= 0) this.mega(); return; }
    if (id === 'up' || id === 'down') {
      if (!this.canSetup()) { if (this.ph === 'idle' && this.pos >= 0) this.say('TAKE YOUR TRAIL PRIZE BEFORE CHANGING THE BET', '#ffb04a'); return; }
      const nb = Math.max(0, Math.min(SLOT_BETS[this.from].length - 1, this.betI + (id === 'up' ? 1 : -1))); if (nb === this.betI) { Sound.sfx('clunk'); return; }
      this.betI = nb; Sound.sfx('blip'); this.saveTrail(); this.say('BET ' + this.bet() + ' ' + this.unit(), '#ffd23f'); this.refresh(); return;
    }
    if (id === 'strength') { return; }
    if (id === '__strength_old') {
      if (!this.canSetup()) { if (this.ph === 'idle' && this.pos >= 0) this.say('FINISH THE TRAIL FIRST', '#ffb04a'); return; }
      const ks = Object.keys(SLOT.STRENGTHS); this.sk = ks[(ks.indexOf(this.sk) + 1) % ks.length]; Sound.sfx('jump');
      this.say(SLOT.STRENGTHS[this.sk].name + ' - ' + SLOT.STRENGTHS[this.sk].desc.toUpperCase(), '#ffffff'); this.saveTrail(); this.build();
    }
  }
  // (v3.145) THE RULES: four pages over the machine - how to play, the pays (at your bet), the trail and bonuses, the udder
  rulesOpen() {
    if (this.rules || this.ph !== 'idle') return; Sound.sfx('blip');
    this.rules = { page: 0, boxes: [], c: this.add.container(0, 0).setDepth(20) }; this.rulesDraw();
  }
  rulesClose() { if (!this.rules) return; this.rules.c.destroy(); this.rules = null; Sound.sfx('blip'); }
  rulesPage(d) { const R = this.rules; R.page = Math.max(0, Math.min(3, R.page + d)); Sound.sfx('blip'); this.rulesDraw(); }
  rulesDraw() {
    const R = this.rules, W = this.scale.width, H = this.scale.height, c = R.c; c.removeAll(true); R.boxes = [];
    const pw = Math.min(W - 24, 620), ph = Math.min(H - 20, 360), x0 = (W - pw) / 2, y0 = (H - ph) / 2, s = Math.max(1, Math.min(pw / 620, ph / 360) * 1.6);
    const f = (sz, col, o) => Object.assign({ fontFamily: PIXEL, fontSize: Math.round(sz * s) + 'px', color: col, stroke: '#1a1020', strokeThickness: 3, lineSpacing: Math.round(3 * s) }, o || {});
    const g = this.add.graphics(); g.fillStyle(0x08040e, 0.82).fillRect(0, 0, W, H);
    g.fillStyle(0xffd23f, 1).fillRect(x0 - 3, y0 - 3, pw + 6, ph + 6); g.fillStyle(0x1a1020, 1).fillRect(x0 - 1, y0 - 1, pw + 2, ph + 2); g.fillStyle(0x2a1046, 1).fillRect(x0, y0, pw, ph);
    g.fillStyle(0x3a1a5a, 1).fillRect(x0, y0, pw, 26 * s); c.add(g);
    const TITLES = ['HOW TO PLAY', 'THE PAYS (AT YOUR BET OF ' + this.bet() + ')', 'THE TRAIL AND THE BONUSES', 'THE BIG UDDER'];
    c.add(this.add.text(W / 2, y0 + 13 * s, TITLES[R.page], f(8, '#ffd23f')).setOrigin(0.5));
    const body = (lines, y) => c.add(this.add.text(x0 + 16 * s, y || y0 + 36 * s, lines.join('\n\n'), f(6.4, '#ffffff', { wordWrap: { width: pw - 32 * s } })));
    if (R.page === 0) body([
      'PULL THE LEVER (OR PRESS SPIN). 10 LINES PAY LEFT TO RIGHT: 3, 4 OR 5 OF A KIND.',
      'BESSIE THE COW (MARKED WILD) STANDS IN FOR ANY SYMBOL. SHE ONLY TURNS UP ON REELS 2-4.',
      'BET- / BET+ CHANGE YOUR STAKE. EVERY WIN IS PAID STRAIGHT TO YOUR CREDIT.',
      'SO CLOSE? WHEN TWO LOUISES LAND AND THE SPIN WINS NOTHING, SHE OFTEN HOLDS THEM AND RESPINS THE OTHER REELS FOR FREE - ONE MORE GO AT THE THIRD.']);
    else if (R.page === 1) {
      // (v3.149) every symbol, what it is and what it pays at your bet (3 / 4 / 5 on a line); the star and the collect cheese too
      const T = SLOT.STRENGTHS[this.sk].trail, ci = T.indexOf('COLLECT'), unit = ci >= 0 ? (SLOT.TUNE[this.sk].fx[ci] || 0) * this.bet() : 0;
      const keys = ['scatter', 'wheel', 'heart', 'power', 'plate', 'bessie', 'slow', 'coin', 'wedge', 'star', 'cheese'], cols = 2, cw2 = (pw - 32 * s) / cols, rh2 = (ph - 52 * s) / 6;
      const NM = Object.assign({ bessie: 'BESSIE - WILD', slow: 'MILK PAIL - FEEDS THE UDDER', coin: 'PICKLED ONION', wedge: 'CHEESE', star: 'ROCKET - BONUS', cheese: 'COLLECT CHEESE' }, FM_BOSS_NAME);
      keys.forEach((k, i) => {
        const x = x0 + 16 * s + (i % cols) * cw2, y = y0 + 30 * s + Math.floor(i / cols) * rh2, ic = rh2 * 0.82 / 28, sym = k === 'cheese' ? 'gouda' : k;
        c.add(this.add.image(x + 18 * ic, y + rh2 / 2, 'fm_t_' + sym).setScale(ic)); c.add(this.add.image(x + 18 * ic, y + rh2 / 2, fmSym(sym)).setScale(ic * 1.1 / (FM_BOSS[sym] ? 2 : 1)));
        const pay = n => { const v = SLOT.PAYS[k][n] / 10 * SLOT.TUNE[this.sk].line * this.bet(); return v >= 10 ? String(Math.round(v)) : v.toFixed(1).replace(/\.0$/, ''); };
        const top = k === 'wheel' || k === 'bessie' ? '#ffd23f' : FM_BOSS[k] ? '#ff9ad0' : '#ffffff';
        const sp = n => Math.round(SLOT.SCAT_PAY[n] * (SLOT.TUNE[this.sk].scat || 0) * this.bet());
        const line = k === 'scatter' ? 'ANYWHERE - 3: ' + sp(3) + ' 4: ' + sp(4) + ' 5: ' + sp(5) + ' + RIDIC SPINS' : k === 'star' ? 'FLIES 1 PLANET ALONG THE ROUTE (ANYWHERE)' : k === 'cheese' ? 'IN THE COLLECTS: ' + Math.max(1, Math.round(unit * 2)) + ' TO ' + Math.max(2, Math.round(unit * 100)) : (k === 'bessie' ? 'SUBS ALL  ' : '') + (SLOT.PAYS[k][0] ? '3: ' + pay(0) + '  ' : '') + '4: ' + pay(1) + '  5: ' + pay(2);
        c.add(this.add.text(x + 40 * ic, y + rh2 / 2 - 5 * s, NM[k], f(4.4, top)).setOrigin(0, 0.5));
        c.add(this.add.text(x + 40 * ic, y + rh2 / 2 + 5 * s, line, f(5, '#ffffff')).setOrigin(0, 0.5));
      });
    } else if (R.page === 2) body([
      'THE ROCKET (MARKED BONUS) FLIES YOU ONE PLANET ALONG THE ROUTE ABOVE THE REELS. MOST PLANETS SWITCH ON A POWER THAT STAYS ON TILL YOU HIT THE JACKPOT - THE FURTHER YOU GET, THE MORE BROKEN THE MACHINE PLAYS:',
      'LOU - LOUISE THROWS IN WILDS MORE OFTEN.   WALK - A STACK OF 3 WALKERS CAN DROP ON REELS 2-5: ALL 3 AND THEY SLIDE LEFT A REEL EVERY FREE RESPIN TILL THEY WALK OFF (1 OR 2 = JUST WILDS).   BOTH - 4 OR 5 IN A ROW ALSO PAY RIGHT TO LEFT.   STACK - REELS 2-4 CAN LAND ALL WILD.   WALK+ - WALKERS TWICE AS OFTEN.',
      'FREE AND COLLECT PLANETS PLAY THEIR BONUS STRAIGHT AWAY (WITH YOUR POWERS ON). IN FREE SPINS BESSIES STICK AND LOUISE KEEPS THROWING MORE IN. THE CHEESE MOON AT THE END PAYS THE JACKPOT AND STARTS THE ROUTE AGAIN.',
      'LOUISE IS THE SCATTER: 3 OR MORE OF HER ANYWHERE PAYS AND STARTS RIDIC SPINS - 8, 12 OR 20 FREE SPINS, EVERY WIN x2, BESSIES STICK. LAND 3 MORE LOUISES DURING THEM FOR +5 SPINS.']);
    else body([
      'EVERY MILK PAIL THAT LANDS ON A PAID SPIN FLIES UP AND FEEDS BESSIE\'S UDDER. SHE SWELLS - AND EVERY PAIL MIGHT BE THE ONE THAT BURSTS HER. THE BIGGER SHE IS, THE MORE LIKELY. THEN IT\'S MILKING TIME.',
      'THEN YOU MILK HER: 5 ROUNDS - PAIL, CHURN, BATHTUB, MILK FLOAT, TANKER. PICK 1 OF 4 TEATS EACH ROUND. EVERY SQUIRT ADDS TO YOUR MULTIPLIER (x2 THEN x10 = x12) OF YOUR BET (UP TO x300 IN THE TANKER - x20 AT A BET OF 5 PAYS 100). A DRY TEAT AND SHE PLODS OFF - BUT YOU KEEP WHAT YOU\'VE GOT. YOU NEVER LOSE IT.',
      'IT STARTS TIGHT AND LOOSENS UP: AT THE START OF THE ROUTE IT PAYS BACK ABOUT 75%, BY THE END A BIT OVER 100%, AND THE BONUSES ON THE WAY TAKE IT PAST THAT.']);
    // the buttons
    const btn = (label, x, fn, col) => { const t = this.add.text(x, y0 + ph - 12 * s, label, f(5.4, '#1a1020', { stroke: '#1a1020', strokeThickness: 0, backgroundColor: col || '#ffd23f', padding: { x: 8, y: 5 } })).setOrigin(0.5); c.add(t); R.boxes.push({ x: t.x - t.width / 2, y: t.y - t.height / 2, w: t.width, h: t.height, fn }); };
    if (R.page > 0) btn('< BACK', x0 + 50 * s, () => this.rulesPage(-1));
    btn('CLOSE', W / 2, () => this.rulesClose(), '#ff8aa8');
    if (R.page < 3) btn('NEXT >', x0 + pw - 50 * s, () => this.rulesPage(1));
    c.add(this.add.text(x0 + pw - 8 * s, y0 + 13 * s, (R.page + 1) + '/4', f(5, '#c8b8e8')).setOrigin(1, 0.5));
  }
  louise(pose, secs, line) { this.louPose = pose; this.louT = secs || 1.2; if (line) this.say('LOUISE: ' + line, '#ff6ad0'); }
  // ---------------------------------------------------------------- spinning
  mega() {
    Shop.useMega(); this.free = 10; Sound.sfx('reveal'); this.cameras.main.flash(250, 255, 220, 120);
    this.comic('MEGA SPIN!', '#5ce1ff', { big: true, sub: '10 FREE SPINS' }); this.say('MEGA SPIN - 10 FREE SPINS AT ' + this.bet(), '#5ce1ff'); this.refresh();
    this.time.delayedCall(1400, () => { if (this.ph === 'idle' && this.free > 0) this.spin(); });
  }
  spin() {
    const bet = this.bet(), freeSpin = this.free > 0;
    if (!freeSpin && this.bal() < bet) { Sound.sfx('clunk'); this.say('NOT ENOUGH ' + this.unit() + ' - BET LOWER', '#ff4a2a'); this.cameras.main.shake(100, 0.004); return; }
    if (freeSpin) this.free--; else { this.addBal(-bet); this.sessN++; }
    this.leverT = 0.5; this.coinDrop = true;   // (v3.164) every milk pail that lands feeds the udder, free spins too
    this.lastWin = 0; this.winLines = []; this.res = SLOT.play(this.sk, Math.random, this.pos);
    this.boneStage = this.res.bone ? 1 : 0; this.showGrid = this.res.bone ? this.res.bone.grid : null;   // (v3.145) a close call first...
    this.giftStage = 0; if (this.res.gift && this.res.gift.kind === 'wilds') { this.giftStage = 1; this.showGrid = this.res.gift.pre.map(c => c.slice()); }   // (v3.150) Louise will throw wilds in
    if (this.res.walker) this.showGrid = this.walkerShow(this.res);   // (v3.179) the walker stack lands looking like walkers
    this.startReels(this.res.bone ? this.res.bone.stops : this.res.stops); this.ph = 'spin'; this.say(freeSpin ? 'FREE SPIN - ' + this.free + ' LEFT' : 'GOOD LUCK!', '#ff5a3a'); Sound.sfx('clang'); this.refresh();
    if (Math.random() < 0.25) this.louise('wink', 0.9);
  }
  startReels(stops, only) {
    const res = this.showGrid ? { grid: this.showGrid } : this.res, starsBy = i => res && res.grid ? res.grid.slice(0, i).reduce((a, c) => a + c.filter(q => q === SLOT.STAR).length, 0) : 0, top = SLOT.STRENGTHS[this.sk].trail.length - 1;
    let t = 0.45;
    this.R.forEach((R, i) => {
      if (only && !only.includes(i)) return;
      const lead = starsBy(i), ant = res && res.grid && i >= 2 && (lead >= 2 || (this.pos >= 0 && this.pos + lead >= top - 1 && lead >= 1));
      t += ant ? 0.9 : 0.2; R.v = 22 + i * 2; R.stop = { at: t, to: stops[i], go: false }; R.ant = ant;
    });
    this.spinT = 0;
  }
  walkerShow(r) { const g = r.grid.map(c => c.slice()); for (const [i, k] of r.walker.cells) g[i][k] = 'walker'; return g; }
  reelsMoving() { return this.R.some(R => R.stop); }
  onReelStop(i) {
    Sound.sfx('clunk');
    const g = this.showGrid || (this.res && this.res.grid); if (!g) return;
    for (let k = 0; k < 3; k++) if (g[i][k] === SLOT.STAR) { Sound.sfx('chime'); const c = this.cell(i, k); this.flyers.push({ x: c.x, y: c.y, t: 0 }); this.burstAt(c.x, c.y, 0xffd23f, 10); }   // (v3.155) a star anywhere
    if (this.R[i + 1] && this.R[i + 1].ant && this.R[i + 1].stop) { Sound.sfx('reveal'); this.cameras.main.shake(120, 0.003); }
    // (v3.170) THE SCATTER CHASE: every Louise that lands BOINGs, louder each time; the second one, with reels still to
    // come, drops the machine into slow motion (sloStart) for the rest of the spin; the third ends it with a bang
    const k = g[i].indexOf(SLOT.SCAT);
    if (k >= 0) {
      const n = g.filter((col, j) => !this.R[j].stop && col.includes(SLOT.SCAT)).length, c = this.cell(i, k);
      Sound.sfx('boing', n); this.burstAt(c.x, c.y, 0xffd23f, 8 + n * 8); this.cameras.main.shake(80 + n * 50, 0.002 + n * 0.002);
      const ring = this.add.circle(c.x, c.y, 8 * this.geom().z).setStrokeStyle(2.5 * this.geom().z, 0xffd23f).setDepth(7); this.tweens.add({ targets: ring, scale: 2 + n, alpha: 0, duration: 380 + n * 80, onComplete: () => ring.destroy() });
      if (n === 2 && this.reelsMoving()) this.sloStart();
      else if (n >= 3 && this.slo) { this.sloEnd(true); this.cameras.main.flash(260, 255, 230, 140); }
    }
  }
  // ---------------------------------------------------------------- (v3.170) SLOW MOTION (the scatter chase)
  // Like Cheese Time in the levels: the world drains to grey, but the reel symbols keep their colour (they're drawn by a
  // second camera on top); the reels crawl; both cameras push in on the reels still turning; a tension bed plays.
  sloStart() {
    if (this.slo) return; const main = this.cameras.main, W = this.scale.width, H = this.scale.height;
    const icons = [].concat(...this.sym, ...this.tile, ...this.flag, this.stickyIm), set = new Set(icons);
    this.slo = { k: 0, to: 1, cam: null, fx: null };
    try {
      const cam = this.cameras.add(0, 0, W, H); cam.ignore(this.children.list.filter(o => !set.has(o))); main.ignore(icons); this.slo.cam = cam;
      if (main.postFX) { this.slo.fx = main.postFX.addColorMatrix(); this.slo.fx.grayscale(1); }
    } catch (e) { /* no second camera: it still slows and zooms */ }
    Sound.sfx('slotslo'); Sound.sfx('psy'); if (Sound.duck) Sound.duck(4.5);
    // (v3.174) the reels still to stop hold on longer (on the reels' own slowed clock), the last one longest: time for
    // the camera to find them, the world to drain to grey, and the tension to build
    // (v3.178) no more slowed clock: the reels still to stop keep spinning at FULL SPEED for longer (the camera finds
    // them, the colour drains), then each glides in on a long smooth deceleration - the last one longest
    const mv = this.R.map((Rl, i) => Rl.stop && !Rl.stop.go ? i : -1).filter(i => i >= 0);
    mv.forEach((i, n) => { const St = this.R[i].stop, last = n === mv.length - 1; St.at = (this.spinT || 0) + 0.9 + n * 1.5; St.slo = last ? 2.6 : 1.3; });
  }
  sloEnd(hit) {
    const S = this.slo; if (!S || S.to === 0) return; S.to = 0; S.hit = !!hit;
    if (!hit) Sound.sfx('slotaww'); else { Sound.sfx('slotyes'); Sound.sfx('whoosh'); }
  }
  sloTick(dt) {
    const S = this.slo; if (!S) return 1;
    S.k += (S.to - S.k) * Math.min(1, dt * (S.to ? 2.2 : 7));   // (v3.174) eases in slower: a proper slow-down
    const G = this.geom(), main = this.cameras.main, W = this.scale.width, H = this.scale.height, mv = this.R.map((R, i) => R.stop ? i : -1).filter(i => i >= 0);
    if (mv.length) { const c0 = this.cell(mv[0], 1), c1 = this.cell(mv[mv.length - 1], 1); S.tx = (c0.x + c1.x) / 2; S.ty = c0.y; S.last = mv.length === 1; }
    const e = S.k * S.k * (3 - 2 * S.k), zm = 1 + (S.last ? 0.45 : 0.25) * e, cx = W / 2 + ((S.tx || W / 2) - W / 2) * e * 0.85, cy = H / 2 + ((S.ty || H / 2) - H / 2) * e * 0.7;
    S.zm = S.zm === undefined ? zm : S.zm + (zm - S.zm) * Math.min(1, dt * 2.5);
    S.cx = S.cx === undefined ? cx : S.cx + (cx - S.cx) * Math.min(1, dt * 3); S.cy = S.cy === undefined ? cy : S.cy + (cy - S.cy) * Math.min(1, dt * 3);
    for (const cam of [main, S.cam]) if (cam) { cam.roundPixels = false; cam.setZoom(S.zm); cam.centerOn(S.cx, S.cy); }   // (v3.178) eased and unrounded: no 1px judder
    if (S.fx) { try { S.fx.reset(); S.fx.grayscale(e); } catch (err) { /* */ } }
    if (S.to === 0 && S.k < 0.02) {                                  // out of it: colour back, cameras home
      try { if (S.fx && main.postFX) main.postFX.remove(S.fx); } catch (err) { /* */ }
      if (S.cam) this.cameras.remove(S.cam);
      this.children.list.forEach(o => { o.cameraFilter = 0; });
      main.setZoom(1); main.centerOn(W / 2, H / 2); main.roundPixels = true; this.slo = null; return 1;
    }
    return 1;   // (v3.178) the reels keep their own speed now - the slow motion is in the long glide-in
  }
  settle() {
    const r = this.res, bet = this.bet();
    this.sloEnd();
    if (this.boneStage === 1) {                      // (v3.170) two Louises and nothing else: she holds them and respins the other reels for the third
      this.boneStage = 2; this.ph = 'bone'; const RS = r.bone.reels;
      this.louise('wink', 1.6, ['TWO OF ME! ONE MORE GO, CHRIS...', 'SO CLOSE! LET ME SPIN THOSE AGAIN...', 'ONE MORE LOUISE! GO ON...'][Math.floor(Math.random() * 3)]);
      Sound.sfx('reveal'); this.boneFlash = 1.1; this.comic('SO CLOSE!', '#ff6ad0', { burst: 0x5a1a8a }); for (const i of RS) { const c = this.cell(i, 1); this.burstAt(c.x, c.y, 0xff6ad0, 10); }
      this.time.delayedCall(1100, () => { this.showGrid = null; this.startReels(r.stops, RS); this.ph = 'spin'; Sound.sfx('clang'); this.leverT = 0.5; this.sloStart(); });
      return;
    }
    if (this.giftStage === 1) {                      // (v3.150) LOUISE'S GIFT: she leaps in and throws Bessies onto the reels
      this.giftStage = 2; this.ph = 'gift';
      this.louiseThrow(r.gift.cells.map(([i, k]) => ({ cell: [i, k] })), ['HAVE SOME OF THESE, CHRIS!', 'A LITTLE SOMETHING FROM ME!', 'CATCH, CHRIS!'][Math.floor(Math.random() * 3)], 'LOUISE\'S WILDS!', () => this.settle());
      return;
    }
    this.boneStage = 0; this.giftStage = 0; this.showGrid = null;
    if (r.walker) {                                   // (v3.179) the walkers stay walkers on screen; a partial stack is a near miss
      this.showGrid = this.walkerShow(r); this.walkGlow = { c: r.walker.c, cells: r.walker.cells, t: 0 };
      if (!r.walker.full) { this.comic('SO CLOSE!', '#ff6ad0', { sub: r.walker.cells.length + ' OF 3 WALKERS', burst: 0x6a0a4a, size: 0.85 }); Sound.sfx('slotaww'); this.louise('wink', 1.4, ['ONE MORE AND SHE\'D HAVE WALKED!', 'OOH, NEARLY A WALKER!', 'SO CLOSE, CHRIS!'][Math.floor(Math.random() * 3)]); }
      else { this.comic('WALKERS!', '#ffd23f', { sub: 'ALL THREE - SHE\'S OFF!', burst: 0x6a0a4a }); Sound.sfx('reveal'); for (const [i, k] of r.walker.cells) { const c = this.cell(i, k); this.burstAt(c.x, c.y, 0xff6ad0, 14); } }
    } else this.walkGlow = null;
    if (this.coinDrop) { this.feedPails(r.grid); this.coinDrop = null; }
    { const T = SLOT.STRENGTHS[this.sk].trail, gained = []; for (let p = this.pos + 1; p <= r.pos; p++) if (SLOT.POWERS[T[p]]) gained.push(T[p]);   // (v3.164) a POWER switched on
      gained.forEach((q, n) => { this.comic(SLOT.POWERS[q] + '!', '#' + FM_LAMP[q][1].toString(16).padStart(6, '0'), { big: true, delay: 300 + n * 1400, burst: FM_LAMP[q][0] }); this.time.delayedCall(300 + n * 1400, () => { Sound.sfx('power'); this.cameras.main.flash(200, 255, 255, 255); }); });
      if (gained.length) this.louise('cheer', 2, gained.length > 1 ? 'POWERS! IT\'S GOING RIDIC!' : ['OOH, ' + SLOT.POWERS[gained[0]] + '!', 'THAT\'S A POWER, CHRIS!', 'NOW WE\'RE COOKING!'][Math.floor(Math.random() * 3)]); }
    this.winLines = r.wins; let win = r.x * bet; this.pos = r.pos;
    if (r.stars > 1) { this.louise('cheer', 1, 'TWO ROCKETS!'); this.comic('DOUBLE ROCKET!', '#ffd23f', { sub: '2 PLANETS ON', burst: 0x1a3a8a }); }
    if (r.cash > 0) { const c = Math.max(1, Math.round(r.cash * bet)); this.say('PLANET PRIZE! +' + c, '#ffd23f'); this.comic('PLANET PRIZE!', '#ffd23f', { sub: '+' + c + ' ' + this.unit(), burst: 0x1a3a8a }); Sound.sfx('coin'); const LG = this.lampGeo(), q = this.geom().A(LG.x(r.pos) + LG.lw / 2, LG.y + 4); this.burstAt(q.x, q.y, 0xffd23f, 14); }
    else if (r.stars > 0) this.say(r.stars > 1 ? r.stars + ' ROCKETS - ' + r.stars + ' PLANETS ON!' : 'A ROCKET - ONE PLANET ON!', '#ffd23f');
    else if (r.slipped) { this.say('NO ROCKET - THE TRAIL SLIPS', '#ffb04a'); Sound.sfx('zing'); }
    if (r.feat && r.feat.kind === 'jackpot') { win += r.feat.x * bet; this.jackpot(); if (typeof Ach !== 'undefined') Ach.unlock('jackpot'); }
    else if (r.feat) {                                   // (v3.111) landed on a bonus lamp: it plays now, straight after the line wins
      this.lastWin = this.addBal(win); this.saveTrail(); this.refresh();
      if (r.feat.gift) {                               // (v3.150) LOUISE'S GIFT: she throws you one of the bonuses you've unlocked
        this.ph = 'feat'; const LG = this.lampGeo();
        this.time.delayedCall(win > 0 ? 700 : 200, () => this.louiseThrow([{ planet: r.feat.step }], ['THIS ONE\'S ON ME!', 'FANCY A BONUS, CHRIS?', 'GO ON - HAVE IT!'][Math.floor(Math.random() * 3)], 'LOUISE\'S GIFT: ' + FM_SHORT[r.gift.name] + '!', () => this.time.delayedCall(500, () => this.playFeat(r.feat))));
        return;
      }
      if (r.feat.scatter) { r.grid.forEach((col, i) => col.forEach((q, k) => { if (q === SLOT.SCAT) { const c = this.cell(i, k); this.burstAt(c.x, c.y, 0xffd23f, 22); } })); this.cameras.main.flash(300, 255, 230, 140); this.louise('wink', 2, 'THAT\'S ME! RIDIC SPINS, CHRIS!'); }   // (v3.162) the scatters light up
      else this.louise('cheer', 1.6, ['BONUS! RIDIC!', 'OOH, A BONUS!', 'GRATE STUFF!'][Math.floor(Math.random() * 3)]); Sound.sfx('reveal');
      this.ph = 'feat'; this.time.delayedCall(win > 0 ? 900 : 500, () => this.playFeat(r.feat));
      return;
    }
    this.lastWin = this.addBal(win);
    this.streak = win > 0 ? (this.streak || 0) + 1 : 0;   // (v3.159) win streaks get called out like multi-kills
    if (this.streak >= 2) { const s2 = Math.min(7, this.streak); this.comic(['', '', 'DOUBLE WIN!', 'TRIPLE WIN!', 'QUAD WIN!', 'ON FIRE!', 'UNSTOPPABLE!', 'RIDICULOUS!'][s2], ['', '', '#7dc8ff', '#7dff8a', '#ffd23f', '#ff9d3a', '#ff5a8a', '#ff5a8a'][s2], { delay: 350, size: 0.9 + s2 * 0.06, sub: this.streak > 7 ? this.streak + ' IN A ROW' : null }); this.time.delayedCall(350, () => Sound.sfx('multi', Math.min(6, s2))); }
    if (r.wins.length >= 3) this.comic(r.wins.length + ' LINES!', '#5ce1ff', { delay: 650, size: 0.9 });
    if (win > 0) { this.countWin(win, win / bet); if (r.wins.length) Sound.sfx('pickup'); } else { this.ph = 'idle'; if (!r.stars && !r.slipped) { const T = SLOT.STRENGTHS[this.sk].trail, nb = T.findIndex((q, i) => i > this.pos && q !== 'JACKPOT'); this.say(nb >= 0 ? (nb - this.pos) + (nb - this.pos > 1 ? ' ROCKETS' : ' ROCKET') + ' TO ' + FM_SHORT[T[nb]] : (T.length - 1 - this.pos) + ' ROCKETS TO THE JACKPOT', '#c8a0ff'); } }   // (v3.157) always know how close you are
    this.saveTrail(); this.refresh();
    if (this.free > 0 && this.ph === 'idle') this.time.delayedCall(500, () => { if (this.ph === 'idle' && this.free > 0) this.spin(); });
  }
  countWin(amount, x) {
    const tier = SLOT_TIERS.find(q => x >= q[0]);
    this.ph = 'show'; this.count = { v: 0, to: amount, dur: tier ? 1.6 + SLOT_TIERS.length - SLOT_TIERS.indexOf(tier) : Math.min(1.2, 0.3 + x * 0.12), t: 0 };
    { const N = Math.round(amount), U = this.unit();   // (v3.159) a comic call-out for every win
      if (tier) this.comic('WON ' + N + ' ' + U + '!', '#ffd23f', { delay: 500, size: 1.1, dur: 1.8, burst: 0x8a1a4a });
      else if (x >= 2) this.comic(['NICE!', 'TASTY!', 'GRATE!', 'CHEESY!', 'LOVELY!', 'GET IN!'][Math.floor(Math.random() * 6)], ['#7dff8a', '#ffd23f', '#5ce1ff', '#ff9d3a'][Math.floor(Math.random() * 4)], { sub: 'WON ' + N + ' ' + U });
      else if (x > 0) this.comic('+' + N, '#7dff8a', { size: 0.75, dur: 0.8 }); }
    if (tier) { this.louise('cheer', this.count.dur + 0.6, ['THAT\'S RIDIC!', 'OOH, CHRIS!', 'WHAT A SPIN!'][Math.floor(Math.random() * 3)]); this.bigBanner(tier[1], tier[2], this.count.dur); this.cameras.main.shake(400, 0.008); Sound.jingle('slotbig', 'slots'); this.time.delayedCall(300, () => Sound.sfx('bells')); this.fountain(tier[0] >= 50 ? 90 : tier[0] >= 25 ? 60 : 36); }
    else if (x >= 2) { this.fountain(8 + Math.round(x * 2)); this.louise('cheer', 1.4); Sound.sfx('bells'); }
    else if (x > 0) Sound.sfx('ding');
    this.refresh();
  }
  // (v3.159) COMIC CALL-OUTS, like the rest of the game's DOUBLE KILL!s: a fat word on a jagged starburst that slams
  // in with a tilt, wobbles, then floats off. They find a free spot over the reels so several can pile up at once.
  // o: { sub: a smaller line under it, big: centre stage, size: scale, at: {x,y}, dur: seconds, burst: colour, delay }
  comic(text, col, o) {
    o = o || {}; if (o.delay) { this.time.delayedCall(o.delay, () => this.comic(text, col, Object.assign({}, o, { delay: 0 }))); return; }
    const G = this.geom(), z = G.z; this.comics = (this.comics || []).filter(c => c.scene);
    let at = o.at;
    // (v3.186) out of the way of the reels: the big ones up over the route, the rest in the strips above and below the reels
    if (!at && o.big) at = { x: G.rx + G.rw / 2, y: G.ry - 12 * z };
    if (!at) { let bd = -1; for (let k = 0; k < 10; k++) { const up = Math.random() < 0.5, p = { x: G.rx + G.rw * (0.12 + Math.random() * 0.76), y: up ? G.ry - 15 * z : G.ry + G.rh + 16 * z };
      const d = this.comics.length ? Math.min(...this.comics.map(c => Math.hypot(c.x - p.x, (c.y - p.y) * 1.8))) : 999; if (d > bd) { bd = d; at = p; } } }
    const sz = (o.size || 1) * (o.big ? 11 : 7) * z, PX = typeof PIXEL !== 'undefined' ? PIXEL : 'monospace';
    const c = this.add.container(at.x, at.y).setDepth(20);
    const tx = this.add.text(0, 0, text, { fontFamily: PX, fontSize: Math.round(sz) + 'px', color: col, stroke: '#1a1020', strokeThickness: Math.max(4, Math.round(sz * 0.24)), align: 'center' }).setOrigin(0.5);
    const sb = o.sub ? this.add.text(0, tx.height * 0.5, o.sub, { fontFamily: PX, fontSize: Math.round(sz * 0.55) + 'px', color: '#ffffff', stroke: '#1a1020', strokeThickness: Math.max(3, Math.round(sz * 0.16)), align: 'center' }).setOrigin(0.5, 0.1) : null;
    const bw = Math.max(tx.width, sb ? sb.width : 0) * 0.62 + sz * 0.7, bh = (tx.height + (sb ? sb.height : 0)) * 0.72 + sz * 0.5, cyb = sb ? sb.height * 0.4 : 0;
    const jit = []; for (let i = 0; i < 36; i++) jit.push(1 + Math.random() * 0.28);
    const pts = k => { const P = []; for (let i = 0; i < 36; i++) { const a = i / 36 * Math.PI * 2, j = i % 2 ? 0.74 : jit[i]; P.push({ x: Math.cos(a) * bw * j * k, y: cyb + Math.sin(a) * bh * j * k }); } return P; };
    const bc = o.burst !== undefined ? o.burst : [0x5a1a8a, 0x1a3a8a, 0x8a1a4a, 0x1a6a5a][Math.floor(Math.random() * 4)];
    const g = this.add.graphics(); g.fillStyle(0x1a1020, 1).fillPoints(pts(1.1), true); g.fillStyle(bc, 1).fillPoints(pts(1), true); g.fillStyle(0xffffff, 0.18).fillPoints(pts(0.72), true);
    for (let i = 0; i < 5; i++) { const a = Math.random() * 6.28; g.fillStyle(0xffffff, 0.9).fillCircle(Math.cos(a) * bw * 1.1, cyb + Math.sin(a) * bh * 1.1, (1 + Math.random() * 1.4) * z); }   // a few speck flecks
    c.add(sb ? [g, tx, sb] : [g, tx]); this.comics.push(c);
    const ang = (Math.random() < 0.5 ? -1 : 1) * (4 + Math.random() * 7), dur = (o.dur || (o.big ? 1.6 : 1.1)) * 1000;
    c.setScale(0.15).setAngle(-ang * 2.5);
    this.tweens.add({ targets: c, scale: 1, angle: ang, duration: 260, ease: 'Back.easeOut' });
    this.tweens.add({ targets: c, scale: 1.08, duration: 180, delay: 260, yoyo: true, repeat: Math.max(0, Math.floor(dur / 360) - 1), ease: 'Sine.easeInOut' });
    this.tweens.add({ targets: g, angle: 14, duration: dur + 600 });
    this.tweens.add({ targets: c, alpha: 0, y: at.y - 22 * z, scale: 1.2, delay: dur, duration: 340, ease: 'Sine.easeIn', onComplete: () => c.destroy() });
  }
  bigBanner(text, col, dur) {
    if (this.banner) this.banner.t.destroy();
    const G = this.geom(), t = this.add.text(G.rx + G.rw / 2, G.ry + G.rh / 2, text, { fontFamily: PIXEL, fontSize: Math.round(9 * G.z) + 'px', color: '#' + col.toString(16).padStart(6, '0'), stroke: '#1a1020', strokeThickness: Math.round(G.z * 2.5) }).setOrigin(0.5).setDepth(8).setScale(0.1);
    this.banner = { t, life: dur + 1, max: dur + 1 };
  }
  fountain(n, at) { const G = this.geom(); for (let k = 0; k < n; k++) this.coins.push({ x: (at ? at.x : G.ox + G.CWa / 2 * G.z) + (Math.random() - 0.5) * 60, y: at ? at.y : G.oy + 176 * G.z, vx: (Math.random() - 0.5) * 420, vy: -260 - Math.random() * 420, r: Math.random() * 6, d: Math.random() < 0.5 }); }
  burstAt(x, y, col, n) { for (let k = 0; k < n; k++) { const a = Math.random() * 6.28, s = 60 + Math.random() * 160; this.sparks.push({ x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s, life: 0.5 + Math.random() * 0.4, col }); } }
  jackpot() { Sound.jingle('slotbig', 'slots'); this.louise('cheer', 4, 'JACKPOT! THAT IS TOTALLY RIDIC!'); this.comic('JACKPOT!!!', '#ffd23f', { big: true, size: 1.3, dur: 3.2, burst: 0x8a1a4a }); this.comic('TOTALLY RIDIC!', '#ff6ad0', { delay: 900, dur: 2 }); this.comic('BACK TO THE START', '#ffffff', { delay: 3000, sub: 'POWERS RESET - GO AGAIN!' }); this.cameras.main.flash(500, 255, 240, 150); this.cameras.main.shake(900, 0.014); this.fountain(140); Sound.sfx('achieve'); this.time.delayedCall(400, () => Sound.sfx('power')); this.time.delayedCall(900, () => Sound.sfx('achieve')); }
  // ---------------------------------------------------------------- (v3.150) LOUISE'S THROW
  // The room dims and a spotlight finds her; she crouches, springs up into a full twirl, and at the top of it flings
  // her gifts in high arcs with glittering trails - each one lands with a flash, a ring and a stamp - then she lands
  // with a little bounce and takes a bow. targets: [{ cell: [reel, row] }] (a Bessie for each) or [{ planet: step }].
  louiseThrow(targets, line, banner, done) {
    const G = this.geom(), z = G.z, L = this.lou;
    const dim = this.add.rectangle(0, 0, G.W, G.H, 0x05020a, 0).setOrigin(0).setDepth(0.6), spot = this.add.image(L.x, L.y - 20 * z, 'blob').setDepth(0.65).setTint(0xfff0d0).setBlendMode(Phaser.BlendModes.ADD).setAlpha(0).setScale(0.5);
    L.setDepth(9);
    this.tweens.add({ targets: dim, fillAlpha: 0.55, duration: 300 }); this.tweens.add({ targets: spot, alpha: 0.55, scale: 4.5 * z / 2, duration: 420, ease: 'Cubic.easeOut' });
    this.louise('cheer', 3, line); Sound.sfx('reveal');
    // (v3.156) the acrobatics are timed in update() (louAc): lunge, CARTWHEEL toward the machine, crouch, spring into a
    // split leap and throw at the top, land arms up, cartwheel back home
    this.louAc = { t0: this.time.now, spot }; Sound.sfx('zing');
    this.time.delayedCall(290, () => Sound.sfx('whoosh')); this.time.delayedCall(640, () => Sound.sfx('clunk')); this.time.delayedCall(1310, () => Sound.sfx('jump'));
    this.time.delayedCall(1630, () => fling()); this.time.delayedCall(2070, () => Sound.sfx('clunk')); this.time.delayedCall(2280, () => Sound.sfx('whoosh'));
    let landed = 0;
    const fling = () => {
      const hand = this.louHand || { x: L.x + 14 * z, y: L.y - 12 * z };
      targets.forEach((tg, n) => this.time.delayedCall(n * 140, () => {
        let to, tex, col;
        if (tg.cell) { to = this.cell(tg.cell[0], tg.cell[1]); tex = 'fm_bessie'; col = 0xff6ad0; }
        else { const LG = this.lampGeo(), q = G.A(LG.x(tg.planet) + LG.lw / 2, LG.y + 4); to = q; tex = 'fm_star'; col = FM_LAMP[SLOT.STRENGTHS[this.sk].trail[tg.planet]][1]; }
        const im = this.add.image(hand.x, hand.y, tex).setDepth(9.5).setScale(z * 0.9), peak = Math.min(hand.y, to.y) - (90 + n * 12) * z, o = { u: 0 };
        Sound.sfx('zing');
        this.tweens.add({ targets: o, u: 1, duration: 620 + n * 40, ease: 'Sine.easeInOut',
          onUpdate: () => { const u = o.u, a = (1 - u) * (1 - u), b = 2 * u * (1 - u), c = u * u, mx = (hand.x + to.x) / 2;
            im.setPosition(a * hand.x + b * mx + c * to.x, a * hand.y + b * peak + c * to.y).setRotation(u * Math.PI * 4).setScale(z * (0.9 + 0.6 * Math.sin(u * Math.PI)));
            if (Math.random() < 0.8) this.sparks.push({ x: im.x + (Math.random() - 0.5) * 8 * z, y: im.y + (Math.random() - 0.5) * 8 * z, vx: (Math.random() - 0.5) * 40, vy: 20 + Math.random() * 40, life: 0.45, col: Math.random() < 0.5 ? col : 0xfff4c0 }); },
          onComplete: () => {
            im.destroy(); this.burstAt(to.x, to.y, col, 22); this.burstAt(to.x, to.y, 0xffffff, 10);
            const ring = this.add.circle(to.x, to.y, 6 * z).setStrokeStyle(3 * z, col).setDepth(9.4); this.tweens.add({ targets: ring, scale: 4, alpha: 0, duration: 420, onComplete: () => ring.destroy() });
            const fl = this.add.rectangle(to.x, to.y, G.cw, G.chh, 0xffffff, 0.9).setDepth(9.3); this.tweens.add({ targets: fl, alpha: 0, duration: 260, onComplete: () => fl.destroy() });
            if (tg.cell && this.showGrid) this.showGrid[tg.cell[0]][tg.cell[1]] = SLOT.WILD;
            Sound.sfx(tg.cell ? 'ding' : 'bells'); this.cameras.main.shake(120, 0.004);
            if (++landed === targets.length) {
              this.bigBanner(banner, 0xff6ad0, 1.4); Sound.sfx('bells');
              this.time.delayedCall(900, () => { this.tweens.add({ targets: dim, fillAlpha: 0, duration: 300, onComplete: () => dim.destroy() }); this.tweens.add({ targets: spot, alpha: 0, duration: 300, onComplete: () => spot.destroy() });
                this.time.delayedCall(320, () => { if (!this.louAc) L.setDepth(1.5); done(); }); });
            }
          } });
      }));
    };
  }
  // ---------------------------------------------------------------- TAKE: cash, or a bonus game
  takeStep() {
    const f = SLOT.take(this.sk, this.pos), bet = this.bet(); this.pos = -1; this.dispPos = -1; this.saveTrail();
    if (typeof Ach !== 'undefined') Ach.unlock('fruity');
    const w = f.x * bet; this.lastWin = this.addBal(w); this.say('BANKED ' + Math.round(w) + ' ' + this.unit() + '!', '#7dff8a'); Sound.sfx('power'); this.countWin(w, f.x);
  }
  playFeat(f) {
    if (typeof Ach !== 'undefined') Ach.unlock('fruity');
    this.feat = f;
    if (f.kind === 'free' || f.kind === 'super') this.freeStart(f); else if (f.kind === 'rat') this.ratStart(f); else if (f.frames) this.colStart(f); else this.respinStart(f);
    this.refresh();
  }
  freeStart(f) {
    this.ph = 'free'; this.fi = 0; this.sticky = []; this.freeTot = 0; this.freeN = f.log.length - f.log.reduce((a, L) => a + (L.more || 0), 0);
    if (f.scatter) {                                     // (v3.162) RIDIC SPINS from Louise scatters: her pay first, then the spins at x2
      const p = Math.round(f.pay * f.k * this.bet()); this.freeTot = p; this.addBal(p);
      this.comic('RIDIC SPINS!', '#ffd23f', { big: true, size: 1.15, dur: 2, sub: f.scatter + ' LOUISES - ' + this.freeN + ' SPINS AT x2', burst: 0x8a1a4a });
      this.comic('+' + p + ' ' + this.unit(), '#7dff8a', { delay: 700 }); Sound.jingle('slotbig', 'slots');
    } else if (f.walk) this.comic('WALKING WILDS!', '#ff6ad0', { big: true, sub: f.log.length + (f.log.length > 1 ? ' FREE RESPINS' : ' FREE RESPIN') + ' - THEY WALK LEFT', burst: 0x6a0a4a });
    else this.comic(f.kind === 'super' ? 'SUPER SPINS!' : 'FREE SPINS!', '#5ce1ff', { big: true, sub: f.log.length + ' SPINS' }); Sound.sfx('reveal'); this.cameras.main.flash(250, 120, 220, 255);
    this.say(f.walk ? 'WALKING WILDS' : f.log.length + ' FREE SPINS' + (f.scatter ? ' - WINS x2' : ''), '#5ce1ff');
    this.time.delayedCall(1500, () => this.freeNext());
  }
  freeNext() {
    const f = this.feat; if (!f) return;
    if (this.fi >= f.log.length) { const amt = this.freeTot; this.bigBanner('FREE SPINS WON ' + Math.round(amt), 0x5ce1ff, 1.6); this.sticky = []; this.feat = null; this.lastWin = Math.round(amt); if (amt > 0) this.countWin(amt, amt / this.bet()); else this.ph = 'idle'; this.refresh(); return; }
    const L = f.log[this.fi]; this.res = { grid: L.grid, stops: L.stops }; this.freeEntry = L; if (L.pre) this.sticky = f.walk ? L.sticky : L.pre;
    this.showGrid = L.thrown && L.thrown.length && L.shown ? L.shown.map(c => c.slice()) : null;   // (v3.178) the reels land on what was there BEFORE Louise throws, so her Bessies arrive on empty cells
    if (f.walk) { this.walkSlide = { t: 0, dur: 0.45 }; Sound.sfx('whoosh'); this.time.delayedCall(380, () => { Sound.sfx('jump'); this.cameras.main.shake(100, 0.003); }); }   // (v3.179) the walkers SLIDE one reel left
    this.startReels(L.stops); this.ph = 'freespin'; Sound.sfx('clang'); this.say((f.walk ? 'WALKING WILD ' : f.scatter ? 'RIDIC SPIN ' : 'FREE SPIN ') + (this.fi + 1) + ' OF ' + this.freeN, '#5ce1ff');
  }
  freeSettle() {
    const L = this.freeEntry, f = this.feat, bet = this.bet(); this.sloEnd();
    if (L.thrown && L.thrown.length && !L.shown) {   // (v3.164) Louise throws more Bessies in (and they stick)
      L.shown = true; this.ph = 'gift'; this.sticky = L.sticky.filter(q => !L.thrown.some(c => c[0] === q[0] && c[1] === q[1]));
      this.louiseThrow(L.thrown.map(c => ({ cell: c })), ['MORE BESSIES!', 'HAVE SOME WILDS, CHRIS!', 'CATCH!'][Math.floor(Math.random() * 3)], 'LOUISE\'S WILDS!', () => { this.ph = 'freespin'; this.freeSettle(); }); return;
    }
    this.feedPails(L.grid); this.showGrid = null;
    this.sticky = L.sticky; this.winLines = SLOT.lineWins(L.grid, f.mods);
    const w = L.w * L.mult * f.k * bet; this.freeTot += w; this.addBal(w);
    if (w > 0) { Sound.sfx('pickup'); this.fountain(Math.min(30, 6 + Math.round(w / bet))); this.say('+' + Math.round(w) + '  (TOTAL ' + Math.round(this.freeTot) + ')', '#7dff8a'); }
    if (L.more) { this.freeN += L.more; this.comic('+' + L.more + ' SPINS!', '#ffd23f', { big: true, sub: 'LOUISE IS BACK!' }); Sound.sfx('reveal'); this.louise('cheer', 1.5); }   // (v3.162) retrigger
    this.fi++; this.ph = 'free'; this.time.delayedCall(L.more ? 1600 : w > 0 ? 900 : 450, () => this.freeNext());
  }
  ratStart(f) {
    this.ph = 'rat'; this.ratN = 0; this.ratTot = 0; this.ratDone = false; this.ratSel = 0;
    this.comic('RAT TRAP!', '#ff9a2a', { big: true, sub: 'PICK A CHEESE' }); Sound.sfx('reveal'); this.say('PICK CHEESES - FIND A RAT AND IT\'S OVER', '#ff9a2a');
    this.overlay(o => {
      const G = this.geom(), n = f.cards.length, cols = Math.ceil(n / 3), cw = Math.min(G.rw / cols - 4, 30 * G.z), ch = G.chh - 3, x0 = G.rx + G.rw / 2 - (cols * (cw + 4) - 4) / 2, y0 = G.ry + 2;
      this.ratCells = [];
      for (let i = 0; i < n; i++) {
        const x = x0 + (i % cols) * (cw + 4), y = y0 + Math.floor(i / cols) * (ch + 3), g = this.add.graphics(), im = this.add.image(x + cw / 2, y + ch / 2 - 2 * G.z, 'fm_wedge').setScale(G.z * 0.6), t = this.add.text(x + cw / 2, y + ch - 4 * G.z, '', { fontFamily: PIXEL, fontSize: Math.round(3.2 * G.z) + 'px', color: '#ffffff', stroke: '#1a1020', strokeThickness: 3 }).setOrigin(0.5);
        o.add([g, im, t]); const C = { x, y, w: cw, h: ch, g, im, t, open: false }; this.ratCells.push(C);
        this.oBoxes.push({ x, y, w: cw, h: ch, on: () => this.ph === 'rat' && !C.open && !this.ratDone, fn: () => this.ratPick(C) });
      }
    });
    this.ratPaint();
  }
  ratPaint() { (this.ratCells || []).forEach((C, i) => { C.g.clear(); hudBox(C.g, C.x, C.y, C.w, C.h, C.open ? 0x2a1a0a : i === this.ratSel ? 0x8a5a12 : 0x4a2a0a, 1); }); }
  ratPick(C) {
    const f = this.feat, v = f.cards[this.ratN++]; C.open = true; this.ratPaint();
    this.tweens.add({ targets: C.im, scaleX: 0, duration: 90, yoyo: true, onYoyo: () => C.im.setTexture(v ? 'fm_wedge' : 'fm_rat') });
    if (!v) { Sound.sfx('squish'); this.cameras.main.shake(250, 0.01); C.t.setText('RAT!').setColor('#ff7a6a'); this.ratDone = true; this.time.delayedCall(900, () => this.ratEnd()); return; }
    const w = v * f.k * this.bet(); this.ratTot += w; this.addBal(w); C.t.setText('+' + Math.round(w)).setColor('#7dff8a');
    Sound.sfx('pickup'); this.burstAt(C.x + C.w / 2, C.y + C.h / 2, 0xffd23f, 12); this.say('TOTAL ' + Math.round(this.ratTot) + ' - KEEP PICKING!', '#ffd23f');
    if (this.ratN >= f.cards.length) { this.ratDone = true; this.time.delayedCall(700, () => this.ratEnd()); }
  }
  ratEnd() { const amt = this.ratTot; this.closeOverlay(); this.feat = null; this.lastWin = Math.round(amt); if (amt > 0) this.countWin(amt, amt / this.bet()); else this.ph = 'idle'; this.say('THE RAT TRAP PAID ' + Math.round(amt), '#ffd23f'); this.refresh(); }
  // ---------------------------------------------------------------- (v3.148) THE COLLECTS: a board of cheese coins with
  // values over the reels, and THE COLLECTOR - a big cheese grater on the right of the reels - that scoops them up
  colStart(f) {
    const NAMES = { collect: ['HOLD AND SPIN!', 0x4ae86a, 'CHEESES STICK - EVERY NEW ONE RESETS 3 RESPINS'], chain: ['CHAIN COLLECT!', 0xe85ae8, 'COLLECT, RESPIN, COLLECT AGAIN - EACH LINK PAYS ONE TIMES MORE'],
      march: ['MARCH COLLECT!', 0x5aa8ff, 'THE COINS MARCH RIGHT INTO THE GRATER, ONE REEL A STEP'], mega: ['MEGA COLLECT!', 0xff4a6a, 'A BIG BOARD - AND THE GRATER\'S GOT A MULTIPLIER'] }[f.kind];
    this.ph = 'collect'; this.colTot = 0; this.colI = 0; this.colName = NAMES; this.colMult = 1;
    this.comic(NAMES[0], '#' + NAMES[1].toString(16).padStart(6, '0'), { big: true, sub: 'BONUS!' }); Sound.sfx('reveal'); this.cameras.main.flash(250, 120, 255, 160); this.say(NAMES[0], '#' + NAMES[1].toString(16).padStart(6, '0'));
    this.overlay(o => {
      const G = this.geom(); this.colCells = [];
      for (let i = 0; i < 15; i++) { const c = this.cell(Math.floor(i / 3), i % 3), g = this.add.graphics(), im = this.add.image(c.x, c.y, 'fm_gouda').setScale(G.z * 1.2).setVisible(false), t = this.add.text(c.x, c.y, '', { fontFamily: PIXEL, fontSize: Math.round(6 * G.z) + 'px', color: '#ffffff', stroke: '#1a1020', strokeThickness: 4 }).setOrigin(0.5); const sp = ['fm_gouda', 'fm_gouda', 'fm_gouda'].map(k => this.add.image(c.x, c.y, k).setVisible(false)), sh = this.add.graphics();   // (v3.217) a little reel strip per cell, and its curve shading
        o.add([g, ...sp, sh, im, t]); this.colCells.push({ c, G, g, im, t, sp, sh, v: 0, ox: 0 }); }
      // (v3.186) no grater: the cheeses pay straight into the WIN meter (it counts the total up as they arrive);
      // the respins left sit in the udder window
      this.colGr = null; this.colGrAt = G.A(196, 165); this.colRespAt = G.A(G.TX + G.TW / 2, 96);
    });
    this.time.delayedCall(1200, () => this.colFrame());
  }
  colDraw() {
    if (!this.colCells) return; const bet = this.bet(), f = this.feat, G = this.geom(), z = G.z;
    // (v3.149) each prize is a big CHEESE with its value in fat numbers; the bigger the value the louder it shouts:
    // little ones white, decent ones orange, big ones gold and glowing, the fat 20s strobing rainbow
    this.colCells.forEach(C => { const { c } = C, w = G.cw - 2, h = G.chh - 2, x = c.x + C.ox; C.g.clear();
      C.g.fillStyle(0x0e0a16, 0.9).fillRect(c.x - w / 2, c.y - h / 2, w, h);
      if (C.v) {
        const tier = C.v >= 20 ? 3 : C.v >= 10 ? 2 : C.v >= 3 ? 1 : 0, glow = [0xfff4c0, 0xffa040, 0xffd23f, FM_RAINBOW[Math.floor(this.t * 12) % FM_RAINBOW.length]][tier];
        if (tier) { C.g.fillStyle(glow, 0.25 + 0.15 * Math.sin(this.t * 8 + c.x)).fillCircle(x, c.y, h * (0.5 + tier * 0.06)); }
        C.im.setVisible(true).setPosition(x, c.y - h * 0.08).setScale(G.z * (1.15 + tier * 0.08 + (tier === 3 ? 0.05 * Math.sin(this.t * 10) : 0)));
        C.t.setPosition(x, c.y + h * 0.22).setText(String(Math.max(1, Math.round(C.v * f.k * bet)))).setColor('#' + [0xffffff, 0xffb060, 0xffe070, glow][tier].toString(16).padStart(6, '0')).setFontSize(Math.round((5.5 + tier) * G.z));
      } else { C.im.setVisible(false); C.t.setText(''); }
      // (v3.217) THE RESPIN, properly: each empty cell is a little reel - a strip of cheeses, onions and stars whizzing
      // down through it, stretched and see-through with speed, slowing as it comes in - and they stop reel by reel,
      // left to right, each with a jolt (they only shimmered before: nothing looked like it was spinning)
      const idx = this.colCells.indexOf(C), stopAt = this.colSpin && this.colSpin.includes(idx) ? this.colSpinT0 + 0.3 + Math.floor(idx / 3) * 0.085 : -1;
      const spinning = !C.v && stopAt > 0 && this.t < stopAt, top = c.y - h / 2, bot = c.y + h / 2; C.sh.clear();
      if (spinning) {
        const el = this.t - this.colSpinT0, left = stopAt - this.t, step = h * 0.85, sc = G.z * 1.15, sy = 1, off = (el * 7 * step + idx * 17) % (C.sp.length * step);
        C.sp.forEach((im, j) => { let y = top - step * 0.5 + ((j * step + off) % (C.sp.length * step)); const ih = 22 * sc * sy;
          const cutT = Math.max(0, (top - (y - ih / 2)) / (sc * sy)), cutB = Math.max(0, ((y + ih / 2) - bot) / (sc * sy));
          if (cutT + cutB >= 22) { im.setVisible(false); return; }
          const flip = 0.6 + 0.4 * Math.abs(Math.cos(this.t * 9 + j * 1.9 + idx));   // (v3.219: a gentle turn, no stretching - they read as coins)   // (v3.218) spinning COINS, as it used to be: cheese coins only, each flipping over as it whizzes through
          im.setVisible(true).setPosition(c.x, y).setScale(sc * flip, sc * sy).setCrop(0, cutT, 22, 22 - cutT - cutB).setAlpha(0.9).setTint(flip < 0.75 ? 0xe0c080 : 0xffffff); });
        for (let q = 0; q < 4; q++) { const yy = top + ((el * 9 + q / 4 + idx * 0.13) % 1) * h; C.sh.fillStyle(0xffffff, 0.08).fillRect(c.x - w / 2 + 2, yy, w - 4, 1.5 * G.z); }   // speed streaks
      } else { C.sp.forEach(im => im.setVisible(false));
        if (stopAt > 0 && this.t - stopAt < 0.14) { const k = 1 - (this.t - stopAt) / 0.14; C.sh.fillStyle(0xffffff, 0.22 * k).fillRect(c.x - w / 2, top, w, h); C.sh.lineStyle(1.5 * G.z, 0xffd23f, 0.8 * k).strokeRect(c.x - w / 2 + 1, top + 1, w - 2, h - 2); } }   // the jolt as it stops
      // the reel's curve: darker toward the top and bottom of every cell
      for (let q = 0; q < 4; q++) { const bh = h * 0.07, a = [0.42, 0.28, 0.16, 0.07][q]; C.sh.fillStyle(0x05020a, a).fillRect(c.x - w / 2, top + q * bh, w, bh).fillRect(c.x - w / 2, bot - (q + 1) * bh, w, bh); }
      if (C.v) C.im.setAlpha(1); });
    if (f.hold) { const g2 = this.colGr; this.colLT = this.colLT || this.add.text(0, 0, '', { fontFamily: PIXEL, fontSize: Math.round(5 * G.z) + 'px', color: '#ffffff', stroke: '#1a1020', strokeThickness: 4 }).setOrigin(0.5).setDepth(8);
      const at = this.colRespAt; this.colLT.setPosition(at.x, at.y).setText('RESPINS ' + '* '.repeat(this.colLives || 0) + '- '.repeat(3 - (this.colLives || 0))).setVisible(true); }
    // the grater
  }
  // (v3.153) COLLECT as a HOLD AND SPIN: the first cheeses drop in and stick; then the empty spaces spin; any cheese that
  // lands sticks too and resets you to 3 respins; 3 dead spins (or a full board) and the grater takes the lot
  colHold() {
    const f = this.feat, F = f.frames[this.colI], G = this.geom(); if (!F) return;
    const show = (last) => { this.colCells.forEach((C, i) => { C.v = F.cells[i]; }); this.colDraw(); this.colLives = F.lives; };
    if (this.colI === 0) {
      F.add.forEach((i, n) => this.time.delayedCall(n * 160, () => this.colPeek(i, true, F.cells[i])));   // (v3.185) the first cheeses slide in
      this.colLives = 3; this.colI++; this.time.delayedCall(F.add.length * 160 + 1500, () => this.colHold()); return;
    }
    // a respin: the empty spaces flicker, then stop
    const empty = this.colCells.map((C, i) => i).filter(i => !f.frames[this.colI - 1].cells[i]); let k = 0;
    this.colSpin = empty; this.colSpinT0 = this.t; Sound.sfx('clang');
    for (let r = 0; r < 5; r++) if (empty.some(i => Math.floor(i / 3) === r)) this.time.delayedCall(300 + r * 85, () => Sound.sfx('tink'));   // (v3.217) a tick as each reel stops
    this.time.addEvent({ delay: 55, repeat: 11, callback: () => { if (++k < 12) return;
      this.colSpin = null;
      // (v3.185) the 50/50s: every cheese that lands peeks in first, and about as many more peek in that DON'T land
      const fakes = empty.filter(i => !F.add.includes(i)).sort(() => Math.random() - 0.5), nf = Math.min(fakes.length, F.add.length ? F.add.length + (Math.random() < 0.4 ? 1 : 0) - (Math.random() < 0.3 ? 1 : 0) : (Math.random() < 0.7 ? 1 : 0));
      const peeks = F.add.map(i => [i, true]).concat(fakes.slice(0, Math.max(0, nf)).map(i => [i, false])).sort(() => Math.random() - 0.5);
      if (peeks.length) { let left = peeks.length; peeks.forEach(([i, ok], n) => this.time.delayedCall(n * 180, () => this.colPeek(i, ok, F.cells[i], () => { if (--left === 0) this.time.delayedCall(250, after); }))); }
      else after();
    } });
    const after = () => {
      show();
      if (F.add.length) { F.add.forEach(i => { const C = this.colCells[i]; this.burstAt(C.c.x, C.c.y, 0xffd23f, 14); const fl = this.add.rectangle(C.c.x, C.c.y, G.cw, G.chh, 0xffffff, 0.9).setDepth(7); this.tweens.add({ targets: fl, alpha: 0, duration: 260, onComplete: () => fl.destroy() }); }); Sound.sfx('bells'); this.say('CHEESE! BACK TO 3 RESPINS', '#7dff8a'); this.comic(F.add.length > 1 ? F.add.length + ' CHEESES!' : ['CHEESE!', 'SPLAT!', 'BOOM!', 'KERCHING!'][Math.floor(Math.random() * 4)], '#ffd23f', { sub: 'RESPINS RESET', size: 0.85 }); }
      else { Sound.sfx('clunk'); this.say(F.lives ? F.lives + (F.lives > 1 ? ' RESPINS LEFT' : ' RESPIN LEFT') : 'NO MORE RESPINS - GRATE IT!', F.lives ? '#ffb04a' : '#ff5a3a'); }
      this.colI++;
      if (this.colI < f.frames.length) { this.time.delayedCall(F.add.length ? 750 : 520, () => this.colHold()); return; }
      // the end: every cheese into the grater (and the GRAND if the board's full)
      let d = 600; F.cells.forEach((v, i) => { if (v) { this.time.delayedCall(d, () => this.colFly(this.colCells[i], v, 1)); d += 110; } });
      if (f.full) this.time.delayedCall(d + 200, () => { this.colTot += 50; this.comic('THE GRAND!', '#ffd23f', { big: true, size: 1.2, dur: 2, sub: 'FULL BOARD +50x' }); this.jackpotFx && this.jackpotFx(); Sound.jingle('slotbig', 'slots'); this.colDraw(); });
      this.time.delayedCall(d + (f.full ? 1600 : 700), () => this.colEnd());
    };
  }
  colFrame() {
    const f = this.feat; if (!f) return; if (f.hold) { this.colHold(); return; } const F = f.frames[this.colI];
    if (!F) { this.colEnd(); return; }
    const bet = this.bet(), G = this.geom();
    if (f.kind === 'march') {
      // step: the coins on reel 5 drop into the grater, everything else slides one reel right, new coins may land on reel 1
      if (this.colI > 0) {
        const prev = f.frames[this.colI - 1].cells;
        [12, 13, 14].forEach(i => { if (prev[i]) this.colFly(this.colCells[i], prev[i], 1); });
        this.colCells.forEach((C, i) => { C.v = prev[i]; }); this.tweens.addCounter({ from: 0, to: 1, duration: 260, onUpdate: tw => { const u = tw.getValue(); this.colCells.forEach((C, i) => { C.ox = (i < 12 && prev[i]) ? u * (G.cw + G.gap) : 0; if (i >= 12 && prev[i]) C.v = 0; }); this.colDraw(); },
          onComplete: () => { this.colCells.forEach((C, i) => { C.ox = 0; C.v = F.cells[i]; }); this.colDraw(); for (let k = 0; k < 3; k++) if (F.cells[k] && !(prev[k - 3] || 0)) { const c = this.colCells[k].c; this.burstAt(c.x, c.y, 0xffd23f, 6); Sound.sfx('ding'); } } });
        Sound.sfx('clunk'); this.say('MARCH! ' + Math.round(this.colTot * f.k * bet), '#5aa8ff');
      } else { this.colCells.forEach((C, i) => { C.v = F.cells[i]; }); this.colDraw(); Sound.sfx('clang'); }
      this.colI++; this.time.delayedCall(this.colI === 1 ? 900 : 620, () => this.colFrame()); return;
    }
    // collect / chain / mega: the board lands, then everything flies into the grater
    this.colMult = F.mult; let k = 0;
    this.time.addEvent({ delay: 60, repeat: 7, callback: () => { this.colCells.forEach(C => { C.v = Math.random() < 0.3 ? SLOT.STRENGTHS[this.sk].respin.vals[0] : 0; }); this.colDraw(); if (++k === 8) {
      this.colCells.forEach((C, i) => { C.v = F.cells[i]; }); this.colDraw(); Sound.sfx('clang');
      const any = F.cells.some(v => v);
      if (f.kind === 'chain') this.say(any ? 'CHAIN LINK ' + F.mult + ' - EVERY COIN x' + F.mult : 'NOTHING LANDED - THE CHAIN\'S DONE', any ? '#e85ae8' : '#a898d8');
      if (f.kind === 'mega') { this.say('THE GRATER\'S GOT x' + F.mult + '!', '#ff4a6a'); Sound.sfx('power'); }
      let d = 500; F.cells.forEach((v, i) => { if (v) { this.time.delayedCall(d, () => this.colFly(this.colCells[i], v, F.mult)); d += 110; } });
      this.colI++; this.time.delayedCall(d + (any ? 700 : 900), () => this.colFrame());
    } } });
  }
  // (v3.185) THE 50/50: a cheese peeks down into a cell from the top, hangs there a moment... then either drops all the
  // way in (true: it lands with a bounce) or slips down a touch more and springs back up out of sight (false)
  colPeek(i, lands, v, done) {
    const G = this.geom(), C = this.colCells[i], c = C.c, h = G.chh - 2, top = c.y - h / 2, sc = G.z * 1.2, ih = 22 * sc;
    const im = this.add.image(c.x, top - ih / 2, 'fm_gouda').setScale(sc).setDepth(7.5), st = { y: top - ih / 2 };
    const crop = () => { im.setPosition(c.x, st.y); const cut = Math.max(0, Math.min(22, (top - (st.y - ih / 2)) / sc)); im.setCrop(0, cut, 22, 22 - cut); };
    crop(); Sound.sfx('tink');
    this.tweens.add({ targets: st, y: top + ih * 0.05, duration: 380, ease: 'Sine.easeOut', onUpdate: crop, onComplete: () => this.time.delayedCall(420 + Math.random() * 260, () => {
      if (lands) this.tweens.add({ targets: st, y: c.y - h * 0.08, duration: 300, ease: 'Back.easeOut', onUpdate: crop, onComplete: () => { im.destroy(); C.v = v; this.colDraw(); this.burstAt(c.x, c.y, 0xffd23f, 14); Sound.sfx('ding');
        const fl = this.add.rectangle(c.x, c.y, G.cw, G.chh, 0xffffff, 0.7).setDepth(7); this.tweens.add({ targets: fl, alpha: 0, duration: 240, onComplete: () => fl.destroy() }); done && done(); } });
      else this.tweens.add({ targets: st, y: top + ih * 0.22, duration: 200, ease: 'Sine.easeOut', yoyo: false, onUpdate: crop, onComplete: () =>
        this.tweens.add({ targets: st, y: top - ih / 2, duration: 340, ease: 'Back.easeIn', onUpdate: crop, onComplete: () => { im.destroy(); Sound.sfx('clunk'); done && done(); } }) });
    }) });
  }
  colFly(C, v, mult) {
    const G = this.geom(), from = { x: C.c.x + C.ox, y: C.c.y }, to = this.colGrAt, im = this.add.image(from.x, from.y, 'fm_gouda').setDepth(8).setScale(G.z * 1.2);
    if (v >= 20) { Sound.sfx('bells'); this.burstAt(from.x, from.y, 0xffd23f, 18); }
    C.v = 0; this.colDraw();
    this.tweens.add({ targets: im, x: to.x, y: to.y, scale: G.z * 0.6, duration: 380, ease: 'Cubic.easeIn', onComplete: () => { im.destroy(); this.colTot += v * mult; this.colDraw(); Sound.sfx('coin'); this.burstAt(to.x, to.y, 0xffd23f, 8); const p2 = this.metT[2]; if (p2) { p2.setScale(1.35); this.tweens.add({ targets: p2, scale: 1, duration: 160 }); } } });
  }
  colEnd() {
    const f = this.feat, amt = f.x * this.bet();
    this.time.delayedCall(500, () => { if (this.colLT) { this.colLT.destroy(); this.colLT = null; } this.closeOverlay(); this.colCells = null; this.feat = null; this.addBal(amt); this.lastWin = Math.round(amt); if (amt > 0) this.countWin(amt, amt / this.bet()); else this.ph = 'idle'; this.say(this.colName[0].replace('!', '') + ' PAID ' + Math.round(amt), '#ffd23f'); this.refresh(); });
  }
  respinStart(f) {
    this.ph = 'respin'; this.rsLeft = 3; this.rsRound = 0;
    this.bigBanner('CHEDDAR RESPINS!', 0xffd23f, 1.2); Sound.sfx('reveal');
    const added = new Set([].concat(...f.rounds)); this.rsOn = f.cells.map((v, i) => v && !added.has(i));
    this.overlay(o => { this.rsCells = []; for (let i = 0; i < 15; i++) { const c = this.cell(Math.floor(i / 3), i % 3), G = this.geom(), g = this.add.graphics(), t = this.add.text(c.x, c.y, '', { fontFamily: PIXEL, fontSize: Math.round(3.6 * G.z) + 'px', color: '#1a1020' }).setOrigin(0.5); o.add([g, t]); this.rsCells.push({ c, g, t, G }); } });
    this.rsDraw(); this.say('3 RESPINS - EVERY NEW COIN RESETS THEM', '#ffd23f');
    this.time.delayedCall(1300, () => this.rsNext());
  }
  rsDraw(flick) {
    const f = this.feat, bet = this.bet();
    this.rsCells.forEach((C, i) => {
      const { c, G } = C, w = G.cw - 2, h = G.chh - 2; C.g.clear();
      if (this.rsOn[i]) { C.g.fillStyle(FM_INK, 1).fillRect(c.x - w / 2, c.y - h / 2, w, h); C.g.fillStyle(0xc8902a, 1).fillRect(c.x - w / 2 + 2, c.y - h / 2 + 2, w - 4, h - 4); C.g.fillStyle(0xffd23f, 1).fillRect(c.x - w / 2 + 2, c.y - h / 2 + 2, w - 4, 3); C.t.setText(String(Math.round(f.cells[i] * f.k * bet)));
      } else { C.g.fillStyle(0x0e0a16, 0.92).fillRect(c.x - w / 2, c.y - h / 2, w, h); if (flick && Math.random() < 0.3) C.g.fillStyle(0xffd23f, 0.25).fillRect(c.x - w / 2, c.y - h / 2, w, h); C.t.setText(''); }
    });
  }
  rsNext() {
    const f = this.feat;
    if (this.rsRound >= f.rounds.length) { this.rsEnd(); return; }
    Sound.sfx('clang'); let k = 0;
    this.time.addEvent({ delay: 70, repeat: 9, callback: () => { this.rsDraw(true); if (++k === 10) {
      const add = f.rounds[this.rsRound++];
      add.forEach(i => { this.rsOn[i] = true; const C = this.rsCells[i]; this.burstAt(C.c.x, C.c.y, 0xffd23f, 14); });
      if (add.length) { this.rsLeft = 3; Sound.sfx('chime'); this.cameras.main.shake(150, 0.005); } else { this.rsLeft--; Sound.sfx('clunk'); }
      this.say('RESPINS LEFT: ' + this.rsLeft, '#ffd23f'); this.rsDraw(); this.time.delayedCall(add.length ? 800 : 500, () => this.rsNext());
    } } });
  }
  rsEnd() {
    const f = this.feat, bet = this.bet(), amt = f.x * bet;
    if (f.full) { this.bigBanner('GRAND!!!', 0xff6ad0, 2.5); this.cameras.main.flash(400, 255, 200, 255); }
    this.addBal(amt); this.time.delayedCall(f.full ? 1800 : 700, () => { this.closeOverlay(); this.feat = null; this.lastWin = Math.round(amt); this.countWin(amt, amt / bet); this.say('CHEDDAR RESPINS PAID ' + Math.round(amt), '#ffd23f'); this.refresh(); });
  }
  overlay(fill) { this.closeOverlay(); this.oBoxes = []; this.ov = this.add.container(0, 0).setDepth(5); const G = this.geom(), g = this.add.graphics(); g.fillStyle(0x0a0612, 0.85).fillRect(G.rx, G.ry, G.rw, G.rh); this.ov.add(g); fill(this.ov); }
  closeOverlay() { if (this.ov) { this.ov.destroy(); this.ov = null; } this.oBoxes = []; }
  // ---------------------------------------------------------------- the frame loop
  update(time, delta) {
    const dt = Math.min(0.05, delta / 1000); this.t += dt;
    if (this.mk) this.milkDraw(dt);
    if (this.colCells && this.feat) this.colDraw();
    for (const k in this.press) this.press[k] = Math.max(0, this.press[k] - dt);
    const dtR = dt * this.sloTick(dt);   // (v3.170) the reels' own clock: it crawls in slow motion
    if (this.spinT !== undefined) this.spinT += dtR;
    for (let i = 0; i < 5; i++) {
      const R = this.R[i], S = R.stop; if (!S) continue;
      if (!S.go) { R.pos -= R.v * (R.ant && !S.slo && this.spinT > S.at - 0.9 ? 0.55 : 1) * dtR;
        if (this.spinT >= S.at) { const n = SLOT.STRIPS[this.sk][i].length;
          if (S.slo) {
            // (v3.178) THE SLOW-MO LANDING: the reel keeps its full speed until its stop symbol is exactly the right distance
            // ahead for a smooth glide in (a constant deceleration over S.slo seconds: distance = v x D / 2), then glides to
            // a halt - the speed never jumps, so there's nothing to stutter
            const want = R.v * S.slo / 2, k = (((R.pos - want - S.to) % n) + n) % n;
            if (k < R.v * dtR + 0.001 || S.late) { S.go = true; S.from = R.pos; S.end = R.pos - want - k; S.u = 0; S.glide = 2 * (S.from - S.end) / R.v; }
            else if (this.spinT > S.at + 3) S.late = true;
          } else { S.go = true; S.from = R.pos; S.end = S.to + n * Math.floor((R.pos - 3 - S.to) / n); S.u = 0; }
        } }
      else if (S.glide) { S.u += dtR / S.glide; const u = Math.min(1, S.u), e = 1 - (1 - u) * (1 - u); R.pos = S.from + (S.end - S.from) * e; if (u >= 1) { R.pos = S.end; R.stop = null; this.onReelStop(i); } }
      else { S.u += dtR / 0.42; const u = Math.min(1, S.u), c1 = 1.6, e = 1 + (c1 + 1) * Math.pow(u - 1, 3) + c1 * Math.pow(u - 1, 2); R.pos = S.from + (S.end - S.from) * e; if (u >= 1) { R.pos = S.end; R.stop = null; this.onReelStop(i); } }
    }
    if (this.ph === 'spin' && !this.reelsMoving()) this.settle();
    if (this.ph === 'freespin' && !this.reelsMoving()) this.freeSettle();
    if (this.count) { const C = this.count; C.t += dt; this.tickT = (this.tickT || 0) - dt; if (this.tickT <= 0 && C.t < C.dur) { this.tickT = 0.07; Sound.sfx('coin'); } const u = Math.min(1, C.t / C.dur); C.v = C.to * (1 - Math.pow(1 - u, 2)); if (u >= 1) { this.count = null; if (this.ph === 'show') this.ph = 'idle'; this.refresh(); if (this.free > 0) this.time.delayedCall(400, () => { if (this.ph === 'idle' && this.free > 0) this.spin(); }); } }
    if (this.bcPending && this.ph === 'idle' && !this.count) this.bcPop();
    // the trail lamp chases up (or down) to where you are, a step at a time
    this.chaseT = (this.chaseT || 0) - dt;
    if (this.dispPos !== this.pos && this.chaseT <= 0 && !this.flyers.length) { this.dispPos += this.pos > this.dispPos ? 1 : -1; this.chaseT = 0.16; Sound.sfx('blip'); if (this.pos > -1 && this.dispPos === this.pos) this.refresh(); }
    this.draw(dt);
  }
  // (v3.111) THE MOON BAR behind the machine: a purple bar with sweeping spotlights, two disco balls throwing specks
  // round the walls, cheese bunting, a neon sign, the next machine along blinking away, and a dance floor of coloured
  // light pools. All one Graphics, redrawn each frame (it's only rectangles and a few triangles).
  drawBar(G, t, hot) {
    const { W, H, z } = G, bg = this.bg, P = Math.max(1, Math.round(z)); bg.clear();
    const fy = G.oy + 172 * z, band = [0x12081e, 0x170a28, 0x1d0c32, 0x240e3c, 0x2c1046, 0x351250];
    for (let i = 0; i < band.length; i++) bg.fillStyle(band[i], 1).fillRect(0, Math.floor(fy * i / band.length), W, Math.ceil(fy / band.length) + 1);
    for (let y = 6 * z, j = 0; y < fy; y += 14 * z, j++) for (let x = (j % 2) * 9 * z; x < W; x += 18 * z) bg.fillStyle(0x3a1a5a, 0.55).fillRect(x, y, 2 * P, 2 * P);   // wallpaper diamonds
    // the dance floor: chequered, with pools of light drifting about
    for (let y = fy, j = 0; y < H; y += 8 * z, j++) for (let x = 0, i = 0; x < W; x += 12 * z, i++) bg.fillStyle((i + j) % 2 ? 0x241034 : 0x160a22, 1).fillRect(x, y, 12 * z, 8 * z);
    bg.fillStyle(0xffd23f, 1).fillRect(0, fy, W, P);
    [[0xff6ad0, 0.7, 0], [0x2ad8e8, 0.5, 2], [0xffe040, 0.9, 4]].forEach(([c, sp, ph]) => { const x = W * (0.5 + 0.45 * Math.sin(t * sp + ph)); bg.fillStyle(c, hot ? 0.3 : 0.18).fillEllipse(x, fy + 12 * z, 70 * z, 14 * z); });
    // spotlights sweeping from the ceiling
    const beams = [[0.08, 0xff6ad0, 0], [0.32, 0x2ad8e8, 1.7], [0.68, 0xffe040, 3.1], [0.92, 0x7dff8a, 4.4]];
    for (const [fx, c, ph] of beams) {
      const x0 = W * fx, a = Math.sin(t * (hot ? 1.6 : 0.6) + ph) * 0.55, L = H * 1.15, sp = 0.13;
      bg.fillStyle(c, hot ? 0.22 : 0.14).fillTriangle(x0, 0, x0 + Math.sin(a - sp) * L, Math.cos(a - sp) * L, x0 + Math.sin(a + sp) * L, Math.cos(a + sp) * L);
      bg.fillStyle(c, 1).fillRect(x0 - 3 * P, 0, 6 * P, 3 * P);
    }
    const left = G.ox, right = W - (G.ox + G.FW * z);
    // the next machine along (right of ours), lights chasing
    if (right > 40 * z * 0.6) {
      const mw = Math.min(56 * z, right - 10 * P), mx = G.ox + G.FW * z + 8 * P + Math.max(0, (right - 8 * P - mw) / 2), my = G.oy + 70 * z, mh = fy - my + 6 * z;
      bg.fillStyle(0x08040e, 1).fillRect(mx - P, my - P, mw + 2 * P, mh + 2 * P); bg.fillStyle(0x0e3a5a, 1).fillRect(mx, my, mw, mh); bg.fillStyle(0x1a5a80, 1).fillRect(mx, my, 3 * P, mh);
      bg.fillStyle(0x08040e, 1).fillRect(mx + 5 * P, my + 12 * z, mw - 10 * P, 22 * z);
      for (let k = 0; k < 3; k++) { const c = FM_RAINBOW[(k * 3 + Math.floor(t * 3 + k)) % FM_RAINBOW.length], cw2 = (mw - 14 * P) / 3; bg.fillStyle(c, 1).fillRect(mx + 7 * P + k * (cw2 + 0 * P), my + 14 * z, cw2 - 2 * P, 18 * z); }
      for (let k = 0; k * 6 * P < mw - 4 * P; k++) bg.fillStyle((k + Math.floor(t * 8)) % 3 ? 0x5a3a0a : 0xffe070, 1).fillRect(mx + 3 * P + k * 6 * P, my + 3 * z, 3 * P, 3 * P);
      bg.fillStyle(0xff4a6a, 0.6 + 0.4 * Math.sin(t * 6)).fillCircle(mx + mw / 2, my - 4 * z, 4 * z);
      bg.fillStyle(0xc8902a, 1).fillRect(mx + 4 * P, my + 42 * z, mw - 8 * P, 10 * z);
    }
    // disco balls over each side, throwing specks that wheel round the walls
    const balls = [left > 30 ? left / 2 : null, right > 30 ? W - right / 2 : null].filter(x => x !== null);
    for (const bx of balls) {
      const by = G.oy + 22 * z, br = Math.max(5, 7 * z);
      bg.lineStyle(P, 0x9aa4b8, 1).lineBetween(bx, 0, bx, by - br);
      bg.fillStyle(0x6a7088, 1).fillCircle(bx, by, br);
      for (let k = 0; k < 6; k++) for (let j = -2; j <= 2; j++) { const u = ((k / 6 + t * 0.15) % 1) * 2 - 1, xx = bx + u * br * Math.sqrt(1 - (j / 3) ** 2), yy = by + j * br / 3; if (Math.abs(u) < 0.95) bg.fillStyle((k + j) % 2 ? 0xf4f8ff : 0xc8ccd8, 1).fillRect(xx - P, yy - P, 2 * P, 2 * P); }
      for (let i = 0; i < 18; i++) { const a = i * 2.39996 + t * 0.35 * (bx < W / 2 ? 1 : -1), rr = (30 + (i * 37) % 120) * z, x = bx + Math.cos(a) * rr, y = by + Math.abs(Math.sin(a)) * rr * 0.8;
        if (y > fy) continue; const c = FM_RAINBOW[i % FM_RAINBOW.length], tw = 0.5 + 0.5 * Math.sin(t * 5 + i); bg.fillStyle(c, 0.35 + 0.5 * tw).fillRect(x - P, y - P, 2 * P + (tw > 0.8 ? P : 0), 2 * P); }
    }
    // cheese bunting strung across the top, swaying
    for (const [x0, x1] of [[0, G.ox], [G.ox + G.FW * z, W]]) {
      if (x1 - x0 < 20) continue; const n = Math.max(2, Math.floor((x1 - x0) / (12 * z)));
      for (let k = 0; k < n; k++) { const x = x0 + (k + 0.5) * (x1 - x0) / n, sag = Math.sin(Math.PI * (k + 0.5) / n) * 8 * z, y = G.oy + 2 * z + sag, sw = Math.sin(t * 2 + k) * 1.5 * z;
        bg.fillStyle([0xffe040, 0xff6ad0, 0x2ad8e8, 0xff9a2a, 0x7dff8a][k % 5], 1).fillTriangle(x - 4 * z, y, x + 4 * z, y, x + sw, y + 9 * z); }
      bg.lineStyle(P, 0xf4ecd8, 0.8); bg.beginPath(); for (let k = 0; k <= 12; k++) { const x = x0 + (x1 - x0) * k / 12, y = G.oy + 2 * z + Math.sin(Math.PI * k / 12) * 8 * z; if (k) bg.lineTo(x, y); else bg.moveTo(x, y); } bg.strokePath();
    }
    if (this.sticker) this.sticker.setScale(1 + 0.06 * Math.max(0, Math.sin(t * 3))).setRotation(-0.08 + Math.sin(t * 1.3) * 0.03);
    if (this.neon) { this.neon.forEach((n, i) => n.setAlpha(Math.random() < 0.015 ? 0.35 : (hot ? 0.85 + 0.15 * Math.sin(t * 12 + i) : 1))); }
  }
  draw(dt) {
    const G = this.geom(), { W, H, z, A, rx, ry, rw, rh, cw, chh, gap } = G, t = this.t, g = this.cab, LG = this.lampGeo(), n = LG.n, lw = LG.lw;
    const r = (x, y, w, h, col, a) => g.fillStyle(col, a === undefined ? 1 : a).fillRect(G.ox + x * z, G.oy + y * z, w * z, h * z);
    const hot = this.count || this.ph === 'free' || this.ph === 'freespin' || this.ph === 'respin';
    // ---- the bar behind: dark panelling, a warm wash on the floor
    this.drawBar(G, t, hot);
    this.drawCab(G, t, hot, dt);
    // ---- the symbols on the reels
    const strips = SLOT.STRIPS[this.sk];
    this.R.forEach((R, i) => {
      const nn = strips[i].length, base = Math.floor(R.pos), cx = rx + i * (cw + gap) + cw / 2, blur = R.stop && !R.stop.go;
      this.sym[i].forEach((im, j) => {
        const idx = ((base + j - 1) % nn + nn) % nn, row = base + j - 1 - R.pos, y = ry + (row + 0.5) * chh;
        let key = strips[i][idx];
        const shown = this.showGrid || (this.res && this.res.grid); if (!R.stop && shown && Math.abs(row - Math.round(row)) < 0.01 && row > -0.5 && row < 2.5) key = shown[i][Math.round(row)] || key;
        const wob = !R.stop && this.winLines.length && this.winCell(i, Math.round(row)) ? 0.08 + Math.abs(Math.sin(t * 9 + i)) * 0.14 : 0, sy = z * FM_ICON * (blur ? 1.3 : 1 + wob);
        const q = FM_BOSS[key] ? 2 : 1;   // (v3.149) boss portraits are drawn at twice the detail
        im.setTexture(fmSym(key)).setPosition(Math.round(cx), Math.round(y)).setScale(z * FM_ICON * (1 + wob) / q, sy / q).setAlpha(blur ? 0.75 : 1);
        const ti = this.tile[i][j], ts = z * (blur ? 1.15 : 1), th = 14 * ts, t0 = y - th, t1 = y + th, w0 = Math.max(t0, ry), w1 = Math.min(t1, ry + rh);
        if (w1 <= w0 || !FM_TILE.hasOwnProperty(key)) ti.setVisible(false); else ti.setVisible(true).setTexture('fm_t_' + key).setPosition(Math.round(cx), Math.round(y)).setScale(z, ts).setAlpha(blur ? 0.8 : 1).setCrop(0, (w0 - t0) / ts, 36, (w1 - w0) / ts);
        { const fl = this.flag[i][j], fk = key === SLOT.WILD ? 'wild' : key === SLOT.STAR ? 'bonus' : key === SLOT.SCAT ? 'free' : key === 'walker' ? 'walk' : null, fh = 4.5 * sy, fy = Math.min(y + 10 * sy, y + chh / 2 - fh - 0.5 * z);   // (v3.220) tucked inside its own cell - it hung below it, so on the bottom row the window edge hid it
          if (!fk || blur || fy - fh < ry || fy + fh > ry + rh) fl.setVisible(false); else fl.setVisible(true).setTexture('fm_lbl_' + fk).setPosition(Math.round(cx), Math.round(fy)).setScale(z * 0.95, sy * 0.95); }
        const hh = 11 * sy, y0 = y - hh, y1 = y + hh, v0 = Math.max(y0, ry), v1 = Math.min(y1, ry + rh);
        if (v1 <= v0) { im.setVisible(false); return; }
        im.setVisible(true).setCrop(0, (v0 - y0) / sy * q, 22 * q, (v1 - v0) / sy * q);
      });
    });
    const walking = this.feat && this.feat.walk, WS = this.walkSlide;
    if (WS) { WS.t += 1 / 60; if (WS.t >= WS.dur) this.walkSlide = null; }
    this.stickyIm.forEach((im, k) => { const s = this.sticky[k]; if (!s || !(this.ph === 'free' || this.ph === 'freespin' || (this.ph === 'gift' && this.feat))) { im.setVisible(false); return; }
      let c = this.cell(s[0], s[1]);
      if (walking && WS) { const fl = this.freeEntry && this.freeEntry.walkCol, u = Math.min(1, WS.t / WS.dur), e = u < 0.5 ? 4 * u * u * u : 1 - Math.pow(-2 * u + 2, 3) / 2;   // (v3.179) a smooth slide from the reel it was on
        if (fl !== undefined) { const to = this.cell(fl, s[1]), from = this.cell(Math.min(4, fl + 1), s[1]); c = { x: from.x + (to.x - from.x) * e, y: to.y - Math.sin(u * Math.PI) * 6 * z }; } }
      im.setTexture(walking ? 'fm_walker' : 'fm_bessie').setVisible(true).setPosition(c.x, c.y).setScale(z * FM_ICON * (1 + Math.sin(t * 6 + k) * 0.06) * (walking ? 1.08 : 1)); });
    // ---- the win lines
    const fg = this.fg; fg.clear(); this.drawGlass(G, t);
    fg.fillStyle(0xff3a3a, 0.8).fillRect(rx - 6 * z, ry + rh / 2 - z, 3 * z, 2 * z).fillRect(rx + rw + 3 * z, ry + rh / 2 - z, 3 * z, 2 * z);
    if (!this.reelsMoving() && this.winLines.length) {
      const cols = [0xffd23f, 0x7dff8a, 0x5ce1ff, 0xff6ad0, 0xff9a2a], k = Math.floor(t * 1.5) % this.winLines.length;
      this.winLines.forEach((wl, j) => {
        const L = SLOT.LINES[wl.line], col = cols[wl.line % cols.length], a = j === k ? 1 : 0.3, path = () => { fg.beginPath(); L.forEach((row, rr) => { const c = this.cell(rr, row); if (rr) fg.lineTo(c.x, c.y); else fg.moveTo(c.x, c.y); }); fg.strokePath(); };
        fg.lineStyle((j === k ? 2.5 : 1.2) * z, FM_INK, a); path(); fg.lineStyle((j === k ? 1.2 : 0.6) * z, col, a); path();
        if (j === k) for (let rr = 0; rr < wl.n; rr++) { const c = this.cell(rr, L[rr]); fg.lineStyle(z, col, 1).strokeRect(c.x - cw / 2 + z, c.y - chh / 2 + z, cw - 2 * z, chh - 2 * z); }
      });
    }
    // ---- the numbers and the LED ticker
    const bal = this.bal(); this.shownBal += (bal - this.shownBal) * Math.min(1, dt * 8); if (Math.abs(bal - this.shownBal) < 0.5) this.shownBal = bal;
    this.metT[0].setText(String(Math.round(this.shownBal))); this.metT[1].setText(String(this.bet())); this.metT[2].setText(this.colCells && this.feat && this.feat.k ? String(Math.round(this.colTot * this.feat.k * this.bet())) : this.count ? String(Math.round(this.count.v)) : this.lastWin > 0 ? String(this.lastWin) : '0');
    this.msgT.setAlpha(0.75 + 0.25 * Math.sin(t * 6));
    { const d = Math.round(this.shownBal - this.sess0); this.sessT[1].setText((d > 0 ? '+' : '') + d).setColor(d > 0 ? '#7dff8a' : d < 0 ? '#ff4a2a' : '#c8ccd8'); }
    // ---- effects: coins, sparks, stars flying to your lamp, the banner
    const fx = this.fx; fx.clear();
    if (this.boneFlash > 0) { this.boneFlash -= dt; for (const i of ((this.res && this.res.bone && this.res.bone.reels) || [])) { const x = rx + i * (cw + gap); fx.fillStyle(0xff6ad0, (Math.floor(t * 10) % 2 ? 0.35 : 0.15) * Math.min(1, this.boneFlash * 2)).fillRect(x, ry, cw, rh); } }
    for (const c of this.coins) { c.vy += 760 * dt; c.x += c.vx * dt; c.y += c.vy * dt; c.r += dt * 12; const w = (Math.abs(Math.cos(c.r)) * 3.5 + 1) * z; fx.fillStyle(FM_INK, 1).fillRect(c.x - w / 2 - z / 2, c.y - 2.5 * z, w + z, 5 * z); fx.fillStyle(c.d ? 0xffd23f : 0xffe070, 1).fillRect(c.x - w / 2, c.y - 2 * z, w, 4 * z); }
    this.coins = this.coins.filter(c => c.y < H + 20);
    for (const s of this.sparks) { s.life -= dt; s.x += s.vx * dt; s.y += s.vy * dt; s.vy += 200 * dt; fx.fillStyle(s.col, Math.max(0, s.life * 2)).fillRect(s.x - z, s.y - z, 2 * z, 2 * z); }
    this.sparks = this.sparks.filter(s => s.life > 0);
    for (const q of this.flyers) {
      q.t += dt * 1.8; const tgt = Math.max(0, Math.min(n - 1, this.dispPos + 1)), tp = A(LG.x(tgt) + lw / 2, LG.y + 4), u = Math.min(1, q.t), e = u * u * (3 - 2 * u), x = q.x + (tp.x - q.x) * e, y = q.y + (tp.y - q.y) * e - Math.sin(u * Math.PI) * 30 * z;
      if (!q.im) q.im = this.add.image(x, y, 'fm_star').setDepth(7.5);
      q.im.setPosition(x, y).setScale(z * (1 + Math.sin(u * Math.PI) * 0.6)).setRotation(u * 6); this.sparks.push({ x, y, vx: 0, vy: 0, life: 0.3, col: 0xffd23f });
      if (u >= 1) { q.im.destroy(); q.dead = true; this.burstAt(tp.x, tp.y, 0xffd23f, 14); }
    }
    this.flyers = this.flyers.filter(q => !q.dead);
    if (this.banner) { const B = this.banner; B.life -= dt; const age = B.max - B.life, s = age < 0.35 ? 0.1 + (age / 0.35) * 1.25 : 1.2 + Math.sin(age * 10) * 0.06; B.t.setScale(s).setRotation(Math.sin(age * 7) * 0.06).setAlpha(Math.min(1, B.life * 2)); if (B.life <= 0) { B.t.destroy(); this.banner = null; } }
  }
  // (v3.120) THE CABINET: an upright, cash-register shaped machine. Topper: an arched sign with the name in big
  // bouncing letters, sunburst rays turning behind it, a ring of chasing bulbs. Then the trail glass, the reel window
  // (big drums, glass glare, scanlines), the meters and ticker, and a deck that steps out wider like a till, with five
  // light-up buttons. On its right side: a chrome pull lever. Beyond it: THE BIG CHEESE builder tower.
  drawCab(G, t, hot, dt) {
    const { z, A, rx, ry, rw, rh, cw, chh, gap, CWa: CW } = G, g = this.cab, H = G.H;
    const r = (x, y, w, h, col, a) => g.fillStyle(col, a === undefined ? 1 : a).fillRect(G.ox + x * z, G.oy + y * z, w * z, h * z);
    const bottom = (H - G.oy) / z + 2, win = !!this.count, strobe = win || this.ph === 'pop' || this.ph === 'feat';
    const RB = k => FM_RAINBOW[((k % 8) + 8) % 8];
    g.clear();
    // (v3.157) THE POLISH PASS. One lighting system: round bulbs in sockets, evenly spaced, a slow rainbow wave with a
    // white chaser running through it (they all strobe on a win). And the machine's a bit ALIVE: gums and teeth round
    // the reels... (v3.158: the horror dressing came back off - no eyes, teeth or dripping cheese; it's a cheery machine.)
    const circ = (cx, cy, rr, col, a) => g.fillStyle(col, a === undefined ? 1 : a).fillCircle(G.ox + cx * z, G.oy + cy * z, rr * z);
    const bulb = (x, y, rad, k, chase) => {
      const on = strobe ? (Math.floor(t * 12) + k) % 2 === 0 : chase, col = RB(Math.floor(k * 0.5 + t * (strobe ? 8 : 1.2)));
      circ(x, y, rad + 0.9, FM_INK); circ(x, y, rad, on ? 0xffffff : col); if (on) circ(x, y, rad + 2.2, col, 0.28); else circ(x + rad * 0.2, y + rad * 0.25, rad * 0.55, 0x000000, 0.25);
      circ(x - rad * 0.35, y - rad * 0.35, rad * 0.3, 0xffffff, on ? 1 : 0.7);
    };
    // -- the body: red, lit from the left, a gold pinstripe; it runs off the bottom of the screen
    r(-2, 44, CW + 4, bottom - 44, FM_INK); r(0, 46, CW, bottom - 46, FM.red[2]); r(0, 46, 4, bottom - 46, FM.red[3]); r(CW - 4, 46, 4, bottom - 46, FM.red[1]);
    for (let y = 46; y < bottom; y += 2) r(4, y, CW - 8, 1, FM.red[1], 0.16);
    // the side light rails: a dark channel each side with a neat column of bulbs
    for (const sx of [-4.5, CW + 4.5]) { r(sx - 3.5, 50, 7, 130, FM_INK); r(sx - 2.5, 51, 5, 128, 0x2a0a14); r(sx - 2.5, 51, 1, 128, 0x5a1a2a);
      for (let k = 0; k < 13; k++) bulb(sx, 57 + k * 9.6, 1.9, k, (Math.floor(t * 7) - k + 130) % 13 < 2); }
    // -- the topper: an arch. Dark glass inside, sunburst rays, a gold frame, bulbs all round
    const AH = 44, arch = y => y >= 18 ? CW / 2 : Math.sqrt(Math.max(0, 1 - Math.pow((18 - y) / 18, 2))) * CW / 2;
    for (let y = 0; y < AH; y++) { const hw = arch(y); if (hw < 1) continue; r(CW / 2 - hw - 2, y, hw * 2 + 4, 1, FM_INK); r(CW / 2 - hw, y, hw * 2, 1, FM.gold[y < 3 ? 4 : 2]); const ih = Math.max(0, hw - 4); if (y > 3 && y < AH - 3 && ih > 0) r(CW / 2 - ih, y, ih * 2, 1, y < 20 ? 0x2a0a3a : 0x1a0828); }
    { const cxp = G.ox + CW / 2 * z, cyp = G.oy + 26 * z, nR = 18, spin = t * (strobe ? 1.6 : 0.35);           // sunburst rays (clipped to the arch's inside)
      for (let k = 0; k < nR; k++) { const a0 = spin + k * Math.PI * 2 / nR, a1 = a0 + Math.PI / nR;
        const reach = a => { let L = 200; for (let s2 = 4; s2 < 200; s2 += 2) { const xx = Math.cos(a) * s2, yy = 26 + Math.sin(a) * s2; if (yy < 4 || yy > AH - 4 || Math.abs(xx) > arch(yy) - 5) { L = s2 - 2; break; } } return L; };
        const L0 = reach(a0), L1 = reach(a1); g.fillStyle(k % 2 ? (strobe ? RB(k + Math.floor(t * 6)) : 0x8a2a9a) : 0x3a0e4a, strobe ? 0.7 : 1).fillTriangle(cxp, cyp, cxp + Math.cos(a0) * L0 * z, cyp + Math.sin(a0) * L0 * z, cxp + Math.cos(a1) * L1 * z, cyp + Math.sin(a1) * L1 * z); } }
    { const nb = 31; for (let k = 0; k < nb; k++) {                                                                  // bulbs round the arch, evenly spaced
      const u = k / (nb - 1), ang = Math.PI * (1 - u), bx = CW / 2 + Math.cos(ang) * (CW / 2 - 2.6), by = Math.max(2.6, 18 - Math.sin(ang) * 15.6);
      bulb(bx, by, 1.7, k, (Math.floor(t * 9) + k) % 8 < 2); }
      for (const sx of [2.6, CW - 2.6]) for (let k = 0; k < 3; k++) bulb(sx, 24 + k * 7, 1.7, k + 40, (Math.floor(t * 9) + k) % 3 === 0); }
    // the name: each letter bobs on a wave and cycles colour; on a win they jump and strobe
    this.nameL.forEach((L, i) => { const ph = t * (strobe ? 9 : 3) - i * 0.5, q = A(CW / 2 + (i - 5.5) * 18.5, 19.5 - Math.max(0, Math.sin(ph)) * (strobe ? 3 : 1.4));   // (v3.157: bigger, and it fills the marquee)
      L.setPosition(q.x, q.y).setColor('#' + (strobe ? RB(i + Math.floor(t * 14)) : [0xffd23f, 0xffe070, 0xffffff, 0xffd23f][Math.floor((t * 5 - i) % 4 + 4) % 4]).toString(16).padStart(6, '0')).setScale(strobe ? 1 + Math.max(0, Math.sin(ph)) * 0.18 : 1); });
    if (this.sticker) this.sticker.setScale(1 + 0.05 * Math.max(0, Math.sin(t * 3))).setRotation(-0.03 + Math.sin(t * 1.3) * 0.02);
    this.glowName.setAlpha(strobe ? 0.75 + 0.25 * Math.sin(t * 20) : 0.42 + 0.12 * Math.sin(t * 2)).setTint(strobe ? RB(Math.floor(t * 8)) : 0xff4a9a);
    // -- (v3.148) THE ROUTE: Chris's rocket flying a line of planets. Each planet is a prize - its size and colour say
    // what kind, the label under it says what (a cash amount, or the bonus). The bonuses get better further along:
    // COLLECT, then CHAIN, MARCH and MEGA collects, with the cheese moon JACKPOT at the end.
    const LG = this.lampGeo(), T = SLOT.STRENGTHS[this.sk].trail, py = LG.y + 4;
    r(5, LG.y - 3, 218, 21, FM.chrome[3]); r(6, LG.y - 2, 216, 19, 0x070414);
    for (let k = 0; k < 40; k++) { const sx = 7 + ((k * 53.7) % 214), sy = LG.y - 1 + ((k * 29.3) % 17), tw = 0.4 + 0.6 * Math.abs(Math.sin(t * 2 + k)); r(sx, sy, 0.6, 0.6, 0xffffff, tw * 0.7); }
    const PX = p => LG.x(p) + LG.lw / 2, PY = p => py + Math.sin(p * 1.3) * 1.2;
    for (let p = 0; p < LG.n - 1; p++) { const x0 = PX(p), x1 = PX(p + 1), done = p < this.dispPos; for (let u = 0.25; u < 0.9; u += 0.25) r(x0 + (x1 - x0) * u - 0.4, PY(p) + (PY(p + 1) - PY(p)) * u - 0.4, 0.8, 0.8, done ? 0xffd23f : 0x5a4a8a); }
    for (let p = 0; p < LG.n; p++) {
      const s2 = T[p], C = FM_LAMP[s2] || FM_LAMP.C, x = PX(p), y = PY(p), at = p === this.dispPos, lit = p <= this.dispPos, big = s2 === 'JACKPOT', bonus = s2 !== 'C';
      const rad = big ? 6.2 : bonus ? 4.6 : 3, col = lit ? C[1] : (strobe && Math.random() < 0.08 ? C[1] : C[0]);
      const circ = (cx, cy, rr, c2, a2) => g.fillStyle(c2, a2 === undefined ? 1 : a2).fillCircle(G.ox + cx * z, G.oy + cy * z, rr * z);
      if (at) circ(x, y, rad + 2.2 + Math.sin(t * 8) * 0.6, 0xffffff, 0.35);
      circ(x, y, rad + 0.7, FM_INK); circ(x, y, rad, big ? (lit ? 0xffe070 : 0x8a6a1a) : col);
      if (big) { circ(x - 2, y - 1, 1.2, lit ? 0xc8a030 : 0x5a4a10); circ(x + 1.5, y + 2, 0.9, lit ? 0xc8a030 : 0x5a4a10); circ(x + 2, y - 2.5, 0.7, lit ? 0xc8a030 : 0x5a4a10); }
      else if (bonus) { g.lineStyle(0.8 * z, lit ? 0xffffff : C[1], lit ? 0.9 : 0.5).strokeEllipse(G.ox + x * z, G.oy + y * z, (rad * 2 + 4.5) * z, 2.2 * z); }   // the bonus planets have rings
      circ(x - rad * 0.35, y - rad * 0.35, rad * 0.35, 0xffffff, lit ? 0.45 : 0.15);
      const L = this.lampT[p]; if (L) { const q = A(x, LG.y + 13.5); L.setPosition(q.x, q.y).setText(this.lampName(p)).setColor(at ? '#ffffff' : lit ? '#' + C[1].toString(16).padStart(6, '0') : bonus ? '#' + C[1].toString(16).padStart(6, '0') : '#a898d8').setStroke('#070414', 2).setAlpha(lit || bonus ? 1 : 0.75); }
    }
    // the rocket: glides to the planet you're on (sits before the first planet when you're not on the route yet)
    { const tx = this.dispPos >= 0 ? PX(this.dispPos) : LG.x(0) - 1, ty = this.dispPos >= 0 ? PY(this.dispPos) - 6.5 : py;
      this.rkX = this.rkX === undefined ? tx : this.rkX + (tx - this.rkX) * Math.min(1, dt * 6); this.rkY = this.rkY === undefined ? ty : this.rkY + (ty - this.rkY) * Math.min(1, dt * 6);
      const rx2 = this.rkX - 3, ry2 = this.rkY + Math.sin(t * 5) * 0.4, fl = Math.floor(t * 20) % 2, moving = Math.abs(tx - this.rkX) > 0.3;
      r(rx2 - (moving ? 4 : 2) - fl, ry2 - 0.5, (moving ? 4 : 2) + fl, 1.6, fl ? 0xffd23f : 0xff7a2a); r(rx2 - 1, ry2 - 1.6, 1, 1, FM_INK); r(rx2 - 1, ry2 + 1.2, 1, 1, FM_INK);
      r(rx2, ry2 - 1.2, 5, 3, FM_INK); r(rx2 + 0.3, ry2 - 0.9, 4.4, 2.4, 0xf4f0f8); r(rx2 + 4.4, ry2 - 0.6, 1.4, 1.8, 0xff3a3a); r(rx2 + 1.6, ry2 - 0.5, 1.2, 1.2, 0x5ad8ff); r(rx2 - 1, ry2 - 2, 2, 1, 0xff3a3a); r(rx2 - 1, ry2 + 1.6, 2, 1, 0xff3a3a); }
    // -- (v3.158) the reel window: a chunky gold bezel with rivets (it flashes when something's about to happen)
    const bz = 5, wx = (rx - G.ox) / z, wy = (ry - G.oy) / z, ww = rw / z, wh = rh / z, GD = [0xfff2a0, 0xffd23f, 0xd89a20, 0x9a6410];
    { const thr = strobe || this.R.some(q => q.ant) ? 0.5 + 0.5 * Math.sin(t * 14) : 0;
      r(wx - bz - 1, wy - bz - 1, ww + 2 * bz + 2, wh + 2 * bz + 2, FM_INK); r(wx - bz, wy - bz, ww + 2 * bz, wh + 2 * bz, thr > 0.5 ? GD[0] : GD[1]);
      r(wx - bz, wy - bz, ww + 2 * bz, 1.2, GD[0]); r(wx - bz, wy + wh + bz - 1.6, ww + 2 * bz, 1.6, GD[2]); r(wx - bz, wy - bz, 1.2, wh + 2 * bz, GD[0]); r(wx + ww + bz - 1.4, wy - bz, 1.4, wh + 2 * bz, GD[2]);
      r(wx - 2, wy - 2, ww + 4, wh + 4, GD[3]); r(wx - 1, wy - 1, ww + 2, wh + 2, FM_INK);
      for (let k = 0; k < 10; k++) { const sx = wx - bz + 5 + k * (ww + 2 * bz - 10) / 9; circ(sx, wy - bz + 2.3, 1.1, GD[3]); circ(sx - 0.3, wy - bz + 2, 0.6, 0xffffff, 0.9); }
    }
    for (let i = 0; i < 5; i++) { const x = rx + i * (cw + gap), R = this.R[i]; g.fillStyle(R.ant && R.stop ? (Math.floor(t * 10) % 2 ? 0xfff0b0 : 0xf4ecd8) : 0xf4ecd8, 1).fillRect(x, ry, cw, rh);
      for (let b = 0; b < 7; b++) { g.fillStyle(0x000000, 0.32 - b * 0.045).fillRect(x, ry + b * z, cw, z); g.fillStyle(0x000000, 0.32 - b * 0.045).fillRect(x, ry + rh - (b + 1) * z, cw, z); }
      if (i < 4) g.fillStyle(FM_INK, 1).fillRect(x + cw, ry, gap, rh); }
    // -- the meters and the ticker
    for (let k = 0; k < 3; k++) { r(9 + k * 72, 159, 70, 12, FM.chrome[1]); r(10 + k * 72, 160, 68, 10, 0x140404); }
    r(9, 172, 214, 10, FM.chrome[1]); r(10, 173, 212, 8, 0x140404);
    for (let x = 11; x < 221; x += 2) r(x, 173, 1, 8, 0x2a0a0a, 0.5);
    r(227, 168, 68, 14, FM.chrome[1]); r(228, 169, 66, 12, 0x140404);   // (v3.146) the session box
    // -- (v3.157) THE DECK: a sloped console that steps out wider than the body - a lit top face, a darker front, a gold
    // lip, screws - with real PUSH BUTTONS sunk into it: a chrome collar, a coloured plunger with a wall you can see
    // (it sinks when you press it), a glossy cap with a highlight, lit from inside when it's live
    r(-10, 182, CW + 20, bottom - 182, FM_INK); r(-8, 183, CW + 16, 4, FM.gold[3]); r(-8, 183, CW + 16, 1, FM.gold[4]); r(-8, 186, CW + 16, 1, FM.gold[1]);
    r(-8, 187, CW + 16, bottom - 187, FM.red[1]); for (let y = 187; y < bottom; y += 1) r(-8, y, CW + 16, 1, 0x000000, Math.min(0.35, (y - 187) * 0.018));
    r(-8, 187, 3, bottom - 187, FM.red[2], 0.6); r(CW + 5, 187, 3, bottom - 187, 0x000000, 0.3);
    for (const sx of [-3, CW + 3]) { circ(sx, 191, 1.6, FM_INK); circ(sx, 191, 1.1, FM.chrome[3]); r(sx - 1, 190.8, 2, 0.5, FM_INK); }
    const live = this.live();
    for (const [id, x, w] of this.deck()) {
      const on = live[id], dn = this.press[id] > 0, col = id === 'spin' ? [0x0a3a14, 0x1c8a3a, 0x3ad060, 0xa8ffb8] : id === 'take' ? [0x4a2a04, 0x9a6a14, 0xe8b030, 0xfff0a0] : [0x0a2244, 0x1c52a8, 0x3a86e8, 0xa8d0ff];
      const flash = on && id === 'spin' && Math.floor(t * 3) % 2, C = on ? col : [0x1a1622, 0x2a2434, 0x3a3446, 0x5a5468];
      const y0 = 188, h = 15, wall = dn ? 0.8 : 3, cy = y0 + (dn ? 2.2 : 0);
      const rr = (x2, y2, w2, h2, c2, a2) => { r(x2 + 1.5, y2, w2 - 3, h2, c2, a2); r(x2 + 0.5, y2 + 0.6, w2 - 1, h2 - 1.2, c2, a2); r(x2, y2 + 1.5, w2, h2 - 3, c2, a2); };   // a rounded slab
      rr(x - 2.5, y0 - 1.5, w + 5, h + 4, FM_INK); rr(x - 1.8, y0 - 0.8, w + 3.6, h + 2.6, FM.chrome[2]); r(x - 0.5, y0 - 0.8, w + 1, 0.8, FM.chrome[4]); rr(x - 0.8, y0 + 0.2, w + 1.6, h + 0.8, FM_INK);   // the collar and the well
      rr(x, cy + (h - wall - (h - 3)), w, h - 3 + wall, C[0]);                                              // the plunger's wall
      rr(x, cy, w, h - 3, flash ? C[3] : C[2]); rr(x + 1, cy + (h - 3) * 0.55, w - 2, (h - 3) * 0.4, C[1], 0.55);   // the cap, darker toward the bottom
      r(x + 2.5, cy + 1, w - 5, 1.2, 0xffffff, on ? 0.75 : 0.25); r(x + 2, cy + 2.2, 1.4, 2.2, 0xffffff, on ? 0.6 : 0.2);   // gloss
      if (on && !dn) rr(x + 1, cy + 1, w - 2, h - 5, C[3], 0.12 + 0.1 * Math.sin(t * 5 + x));           // lit from inside
      this.btnT[id][0].setY(G.oy + (cy + 6.2) * z); this.btnT[id][1].setY(G.oy + (cy + 9.6) * z);
    }
    this.glowSpin.setAlpha(live.spin ? 0.35 + 0.3 * Math.abs(Math.sin(t * 3)) : 0.05);
    // -- (v3.145) THE BURSTING UDDER: a window in the cabinet with Bessie's belly at the top and her udder underneath,
    // swelling with every coin that flies in, throbbing as it nears bursting, dripping milk into a pail that fills up
    { const x0 = G.TX, w = G.TW, B = this.bc, frac = udderSize(B.n), cxj = x0 + w / 2, near = frac > 0.8, y0 = 44, y1 = 158;
      const e = (cx, cy, rx2, ry2, col, a2) => g.fillStyle(col, a2 === undefined ? 1 : a2).fillEllipse(G.ox + cx * z, G.oy + cy * z, rx2 * 2 * z, ry2 * 2 * z);
      r(x0 - 3, y0 - 2, w + 6, y1 - y0 + 4, FM_INK); r(x0 - 2, y0 - 1, w + 4, y1 - y0 + 2, FM.chrome[3]);
      // the field behind: a sky and a strip of grass, a chasing ring of pink bulbs on the frame
      for (let k = 0; k < 6; k++) r(x0, y0 + 9 + k * 12, w, 12, [0x3a7ad0, 0x4a8ade, 0x5a9ae6, 0x6aaaea, 0x7ab8ee, 0x8ac6f0][k]);
      r(x0, 138, w, y1 - 138, 0x3a8a3a); r(x0, 138, w, 2, 0x6ad06a); r(x0, y0, w, 9, 0x5a0e2a);
      for (const [qx, qy] of [[x0 - 1, y0], [x0 + w + 1, y0], [x0 - 1, y1], [x0 + w + 1, y1]]) { circ(qx, qy, 1.8, FM_INK); circ(qx, qy, 1.2, near && Math.floor(t * 8) % 2 ? 0xffffff : 0xff6aa0); }   // (v3.157) four studs, not a ring of dots
      // (v3.154) Bessie, painted (makeCowTextures): her belly and legs over the window, the udder in 5 swelling stages
      const sw = Math.sin(t * 1.4) * 0.8;
      if (!this.cowIm || !this.cowIm.b.scene) { this.cowIm = { b: this.add.image(0, 0, 'cow_wbelly').setOrigin(0.5, 0).setDepth(1.02), u: this.add.image(0, 0, 'cow_udder0').setOrigin(0.5, 6 / 64).setDepth(1.03) }; }
      { const q = G.A(cxj + sw, y0 + 8 - 30); this.cowIm.b.setPosition(q.x, q.y).setScale(z).setCrop(0, 30 + 1, 66, 86); }   // (v3.180) her deep body, cut off at the top of the window (under its band)
      // the udder: grows stage by stage; boings when a coin lands; jiggles; throbs and flushes near the end
      this.udderBoing = Math.max(0, (this.udderBoing || 0) - dt); this.udderPop = Math.max(0, (this.udderPop || 0) - dt * 0.7);
      const grow = this.udderPop > 0 ? 0.15 : frac, boing = Math.sin(this.udderBoing * 30) * this.udderBoing * 0.5, throb = near ? 1 + Math.sin(t * 14) * 0.05 : 1;
      const stg = Math.min(4, Math.floor(grow * 4 + 0.001)), sub = 1 + (grow * 4 - stg) * 0.07, jig = Math.sin(t * 3.1) * 0.02 * (0.6 + grow);
      const usx = sub * throb * (1 + boing + jig), usy = sub * throb * (1 - boing * 0.6 - jig), ua = G.A(cxj + sw, y0 + 24);
      this.cowIm.u.setTexture('cow_udder' + stg).setPosition(ua.x, ua.y).setScale(z * usx, z * usy).setRotation(Math.sin(t * 2.1) * 0.04);
      if (near && Math.floor(t * 8) % 2) this.cowIm.u.setTint(0xffc8d8); else this.cowIm.u.clearTint();
      const tips = (this.registry.get('cowTips' + stg) || []).map(([tx, ty]) => [cxj + sw + (tx - 32) * usx, y0 + 24 + (ty - 6) * usy]);
      const teats = tips.length ? tips : [[cxj, y0 + 50]];
      // milk dripping (faster the fuller she is) into the pail, which fills up with the pot
      this.drips = this.drips || []; this.dripT = (this.dripT || 0) - dt * (0.6 + frac * 6 + (near ? 6 : 0));
      if (this.dripT <= 0 && B.n > 0) { this.dripT = 1; const tq = teats[Math.floor(Math.random() * teats.length)]; this.drips.push({ x: tq[0], y: tq[1], vy: 10 }); }
      const pailTop = 116;   // (v3.155) the drips land in the bottle's neck
      for (const d of this.drips) { d.vy += 160 * dt; d.y += d.vy * dt; r(d.x - 0.8, d.y - 1.6, 1.6, 2.4, 0xffffff); if (d.y >= pailTop) { d.dead = true; this.sparks.push({ x: G.ox + d.x * z, y: G.oy + pailTop * z, vx: (Math.random() - 0.5) * 40, vy: -30 - Math.random() * 40, life: 0.25, col: 0xffffff }); } }
      this.drips = this.drips.filter(d => !d.dead);
      // (v3.155) THE MILK BOTTLE: fills up with every squirt; when it's full, she's ready to milk. Glass, a red foil cap,
      // a label, the milk level with a wobble on top, and a shine down the side
      { const bx = cxj - 13, bw = 26, by0 = 123, by1 = 156, nk = 9, ny0 = 113, lvl = by1 - 2 - (by1 - by0 - 4) * frac, wob = Math.sin(t * 6) * 0.6 * (frac > 0 ? 1 : 0);
        r(cxj - nk / 2 - 1, ny0 - 1, nk + 2, by0 - ny0 + 2, FM_INK); r(bx - 1, by0 - 1, bw + 2, by1 - by0 + 2, FM_INK); r(bx + 2, by0 - 3, bw - 4, 3, FM_INK);   // the outline
        r(cxj - nk / 2, ny0, nk, by0 - ny0, 0xbfe6f2); r(bx, by0, bw, by1 - by0, 0xbfe6f2); r(bx + 3, by0 - 2, bw - 6, 2, 0xbfe6f2);                                   // the glass
        r(bx + 1, lvl + wob, bw - 2, by1 - 1 - lvl - wob, 0xffffff); r(bx + 1, lvl + wob, bw - 2, 1, 0xf2f2fa);                                                         // the milk
        if (frac >= 0.999) r(cxj - nk / 2 + 1, ny0 + 1, nk - 2, by0 - ny0, 0xffffff);
        r(cxj - nk / 2 - 1, ny0 - 4, nk + 2, 4, near ? (Math.floor(t * 6) % 2 ? 0xff4a4a : 0xd02a2a) : 0xd02a2a); r(cxj - nk / 2, ny0 - 4, nk, 1, 0xff8a8a);   // the foil cap
        r(bx + 2, by0 + 2, 2, by1 - by0 - 4, 0xffffff, 0.7); r(bx + bw - 4, by0 + 4, 1, by1 - by0 - 8, 0x8ac8da, 0.8);                                              // shine
        r(bx + 1, 138, bw - 2, 9, 0x2a6ab0); r(bx + 1, 138, bw - 2, 1, 0x5a9ae0); }                                                                             // the label band (n / N on it)
      this.glowJar.setAlpha(near ? 0.5 + 0.4 * Math.abs(Math.sin(t * 8)) : 0.12 + frac * 0.3);
      if (this.ph === 'pop') { const k = Math.floor(t * 20); r(x0, y0, w, y1 - y0, k % 2 ? 0xffffff : 0xffd0dc, 0.35); }
      this.bcT[0].setText('THE BIG UDDER').setColor(near ? '#ff6aa0' : '#ffd0dc');
    }
    // -- the LEVER: a chrome mount on the cabinet's side, a long arm and a red ball. It swings down when the reels go
    this.leverT = Math.max(0, (this.leverT || 0) - dt); const lu = this.leverT > 0 ? 1 - this.leverT / 0.5 : 1, pull = lu < 0.35 ? Math.sin(lu / 0.35 * Math.PI / 2) : Math.cos((lu - 0.35) / 0.65 * Math.PI / 2);
    { const px = G.LX, py = G.LY, ang = -Math.PI / 2 + 0.12 + pull * (Math.PI - 0.5), L = 70, bx = px + Math.cos(ang) * L, by = py + Math.sin(ang) * L;
      r(CW - 1, py - 12, 10, 24, FM_INK); r(CW, py - 11, 8, 22, FM.chrome[2]); r(CW, py - 11, 8, 2, FM.chrome[4]);
      g.lineStyle(5 * z, FM_INK, 1).lineBetween(G.ox + px * z, G.oy + py * z, G.ox + bx * z, G.oy + by * z);
      g.lineStyle(3 * z, FM.chrome[3], 1).lineBetween(G.ox + px * z, G.oy + py * z, G.ox + bx * z, G.oy + by * z);
      g.lineStyle(1 * z, 0xffffff, 0.8).lineBetween(G.ox + (px - 0.8) * z, G.oy + py * z, G.ox + (bx - 0.8) * z, G.oy + by * z);
      g.fillStyle(FM_INK, 1).fillCircle(G.ox + px * z, G.oy + py * z, 6 * z); g.fillStyle(FM.chrome[2], 1).fillCircle(G.ox + px * z, G.oy + py * z, 5 * z);
      // (v3.158) a classic glossy red ball knob; it glows a little when it's waiting for a pull
      const idleHint = this.ph === 'idle' ? 0.5 + 0.5 * Math.sin(t * 4) : 0, kx = G.ox + bx * z, ky = G.oy + by * z;
      g.fillStyle(FM_INK, 1).fillCircle(kx, ky, 9 * z); g.fillStyle(0xb81428, 1).fillCircle(kx, ky, 8 * z); g.fillStyle(0xff3a4a, 1).fillCircle(kx - 0.8 * z, ky - 0.8 * z, 6.6 * z);
      g.fillStyle(0xff8a8a, 0.5 + idleHint * 0.4).fillCircle(kx - 2 * z, ky - 2 * z, 4 * z); g.fillStyle(0xffffff, 0.95).fillCircle(kx - 3.2 * z, ky - 3.2 * z, 1.7 * z); }
    // -- Louise, left of the cabinet
    // (v3.145) she DANCES to the music (150 bpm: a beat every 0.4s), arms swapping on the beat, hips swinging; on a win
    // she goes wild (cheer and dance frames, double time); a wink still pops in now and then
    { this.louT = Math.max(0, this.louT - dt); if (this.louT <= 0 && this.louPose !== 'idle') this.louPose = 'idle';
      const room = G.ox - 14 * z, sc = Math.min(z * 1.1, room / 46);
      if (sc < 1) this.lou.setVisible(false);
      else {
        const beat = t * 2.5, wild = this.louPose === 'cheer', ph = (wild ? beat * 2 : beat) % 1, k = Math.floor(wild ? beat * 2 : beat);
        const tex = this.louPose === 'wink' ? 'lou_wink' : wild ? (k % 3 === 0 ? 'lou_cheer' : 'lou_dance' + (k % 2)) : 'lou_dance' + (k % 2);
        const bob = Math.abs(Math.sin(ph * Math.PI)) * (wild ? 4 : 1.6) * sc, sway = Math.sin(beat * Math.PI) * (wild ? 0.09 : 0.05);
        this.lou.setVisible(true).setTexture(tex).setScale(sc * (1 + (wild ? 0.03 * Math.sin(ph * Math.PI) : 0))).setRotation(sway).setPosition(Math.round((G.ox - 10 * z) / 2 + Math.sin(beat * Math.PI) * 2 * sc), Math.round(Math.min(G.H + 4, G.oy + 206 * z) - bob));
        if (this.louAc) {                                       // (v3.156) LOUISE THE ACROBAT
          const A = this.louAc, u = (this.time.now - A.t0) / 1000, floorY = Math.round(Math.min(G.H + 4, G.oy + 206 * z)), x0 = Math.round((G.ox - 10 * z) / 2);
          const D = Math.max(0, Math.min(150 * sc / 1.1, G.ox - 34 * sc - x0)), stand = floorY - 42 * sc, sm = q => q * q * (3 - 2 * q), cl = q => Math.max(0, Math.min(1, q));
          // a star rolling on its hands and feet: the body's lowest point stays on the floor as it turns
          const TIPS = [[-30, -35], [30, -35], [-17, 44], [17, 44]], low = th => Math.max(...TIPS.map(([px, py]) => px * Math.sin(th) + py * Math.cos(th)));
          let tex = 'lou_ac_tuck', x = x0, y = stand, rot = 0, sx = 1, sy = 1;
          if (u < 0.25) { const q = sm(u / 0.25); tex = 'lou_ac_lunge'; rot = 0.22 * q; y = stand + 3 * sc * q; }
          else if (u < 1.15) { const q = sm((u - 0.25) / 0.9), th = q * Math.PI * 2; tex = 'lou_ac_star'; rot = th; x = x0 + D * q; y = floorY - low(th) * sc; }
          else if (u < 1.3) { const q = (u - 1.15) / 0.15; tex = 'lou_ac_tuck'; x = x0 + D; sy = 1 - 0.14 * Math.sin(q * Math.PI); sx = 1 + 0.08 * Math.sin(q * Math.PI); y = stand + 6 * sc * Math.sin(q * Math.PI); }
          else if (u < 2.06) { const q = (u - 1.3) / 0.76, hgt = 4 * q * (1 - q) * 46 * sc; tex = u < 1.59 ? 'lou_ac_tuck' : 'lou_ac_throw'; x = x0 + D; y = stand - hgt; rot = u < 1.59 ? -0.1 : -0.06 + 0.12 * cl((u - 1.59) / 0.4); sy = u < 1.43 ? 1.08 : 1; }
          else if (u < 2.25) { const q = (u - 2.06) / 0.19; tex = 'lou_ac_land'; x = x0 + D; sy = 1 - 0.12 * Math.sin(q * Math.PI); sx = 1 + 0.07 * Math.sin(q * Math.PI); y = stand + 5 * sc * Math.sin(q * Math.PI); }
          else if (u < 3.1) { const q = sm((u - 2.25) / 0.85), th = (1 - q) * Math.PI * 2; tex = 'lou_ac_star'; rot = th; x = x0 + D * (1 - q); y = floorY - low(th) * sc; }
          else { this.louAc = null; tex = null; }
          if (tex) {
            this.lou.setVisible(true).setTexture(tex).setOrigin(0.5, 0.52).setScale(sc * sx, sc * sy).setRotation(rot).setPosition(Math.round(x), Math.round(y)).setDepth(9);
            this.louHand = { x: x + 26 * sc, y: y - 39 * sc };
            if (A.spot && A.spot.scene) A.spot.setPosition(x, y);
            if (u > 0.25 && u < 1.15 && Math.random() < 0.5) this.sparks.push({ x: x + (Math.random() - 0.5) * 30 * sc, y: y + (Math.random() - 0.5) * 30 * sc, vx: 0, vy: 30, life: 0.35, col: Math.random() < 0.5 ? 0xffe070 : 0xfff4c0 });   // a glittering trail
          } else { this.lou.setOrigin(0.5, 1).setDepth(1.5); }
        } else this.lou.setOrigin(0.5, 1);   // (v3.156: the old twirl is gone)
      } }
  }
  // the reel glass over the symbols: scanlines and a glare that sweeps across now and then
  drawGlass(G, t) {
    const fg = this.fg, { rx, ry, rw, rh, z } = G;
    for (let y = 0; y < rh; y += 3 * z) fg.fillStyle(0x000000, 0.12).fillRect(rx, ry + y, rw, Math.max(1, z * 0.8));
    const u = (t * 0.25) % 1.6; if (u < 1) { const x = rx - rh + u * (rw + rh * 2); fg.fillStyle(0xffffff, 0.12).fillTriangle(x, ry, x + 18 * z, ry, x - rh + 18 * z, ry + rh).fillTriangle(x, ry, x - rh, ry + rh, x - rh + 18 * z, ry + rh); }
  }
  lampName(p) { const s2 = SLOT.STRENGTHS[this.sk].trail[p]; return s2 === 'C' ? String(Math.max(1, Math.round(SLOT.TUNE[this.sk].val[p] * this.bet()))) : { LOU: 'LOU', WALK: 'WALK', BOTH: 'BOTH', STACK: 'STACK', WALK2: 'WALK+', WX2: 'Wx2', WX3: 'Wx3', FREE: 'FREE', SUPER: 'SUPR', RAT: 'RAT', RESPIN: 'COIN', JACKPOT: 'JACK', COLLECT: 'COLL', CHAIN: 'CHAIN', MARCH: 'MRCH', MEGA: 'MEGA' }[s2]; }
  // ---------------------------------------------------------------- (v3.120) THE BIG CHEESE: an American-style builder
  // About one base spin in five drops a cheese coin (worth 0.1x-1x the bet) on a reel; it flies up into the dome and
  // the pot grows. The dome MUST POP by a hidden-ish count (shown as the meter, 18-30 coins): then the whole pot pays.
  // Coins are worth 5.1% of the bet on average, so with the reels and trail at ~90% the machine stays at ~95%.
  bcLoad() { let B = null; try { B = JSON.parse(localStorage.getItem('lc_bigcheese_' + this.from) || 'null'); } catch (e) { /* */ } this.bc = B && B.N ? B : { pot: 0, n: 0, N: 18 + Math.floor(Math.random() * 13) }; }
  bcSave() { try { localStorage.setItem('lc_bigcheese_' + this.from, JSON.stringify(this.bc)); } catch (e) { /* */ } }
  bcRefresh() { if (!this.bcT || !this.bc) return; this.bcT[1].setText(''); this.bcT[2].setText('SHE COULD BURST ANY TIME!'); }   // (v3.160) no count: her size is the only tell
  feedPails(grid) { let d = 0; grid.forEach((col, i) => col.forEach((q, k) => { if (q === 'slow') { const c = { v: this.bet() * UDDER_PAIL * (0.5 + Math.random()), reel: i, row: k }; this.time.delayedCall(d, () => this.bcFly(c)); d += 160; } })); }   // (v3.163) EVERY milk pail on the reels feeds her
  bcDrop() {                                           // called as a paid spin settles: maybe a coin lands
    if (Math.random() >= 0.2) return null;
    const vs = [[0.1, 0.35], [0.2, 0.3], [0.3, 0.2], [0.5, 0.1], [1, 0.05]]; let u = Math.random(), v = 0.1; for (const [x, p] of vs) { if ((u -= p) <= 0) { v = x; break; } }
    return { v: v * this.bet(), reel: Math.floor(Math.random() * 5), row: Math.floor(Math.random() * 3) };
  }
  bcFly(c) {
    const G = this.geom(), from = this.cell(c.reel, c.row), to = G.A(G.TX + G.TW / 2, 92), im = this.add.image(from.x, from.y, 'fm_slow').setDepth(7.6).setScale(G.z * 1.6);
    const tx = this.add.text(from.x, from.y + 12 * G.z, '+' + Math.round(c.v), { fontFamily: PIXEL, fontSize: Math.round(4 * G.z) + 'px', color: '#ffd23f', stroke: '#1a1020', strokeThickness: 3 }).setOrigin(0.5).setDepth(7.7);
    Sound.sfx('chime'); this.burstAt(from.x, from.y, 0xffd23f, 12);
    this.tweens.add({ targets: im, scale: G.z * 2.2, duration: 200, yoyo: true });
    this.tweens.add({ targets: [im], x: to.x, y: to.y, delay: 420, duration: 520, ease: 'Cubic.easeIn', onComplete: () => { im.destroy(); this.bc.pot += c.v; this.bc.n++; this.bcSave(); this.bcRefresh(); Sound.sfx('moo'); this.burstAt(to.x, to.y, 0xffffff, 16); this.udderBoing = 0.5; if (Math.random() < udderOdds(this.bc.n)) this.bcPending = true; } });
    this.tweens.add({ targets: tx, y: tx.y - 20 * G.z, alpha: 0, delay: 300, duration: 900, onComplete: () => tx.destroy() });
  }
  bcPop() {
    const B = this.bc, G = this.geom(), at = G.A(G.TX + G.TW / 2, 92); this.bcPending = false; this.ph = 'milk'; this.udderPop = 1;
    const stake = this.bet();   // (v3.166) the milking pays its multiplier TIMES YOUR BET (x20 at a bet of 5 = 100)
    this.bc = { pot: 0, n: 0, N: 18 + Math.floor(Math.random() * 13) }; this.bcSave(); this.bcRefresh();
    Sound.sfx('moo'); this.comic('MILKING TIME!', '#ffd0dc', { big: true, sub: 'SHE\'S FULL!', burst: 0x8a1a4a }); this.cameras.main.flash(300, 255, 240, 250); this.fountain(30, at);
    this.louise('cheer', 2, 'SHE\'S FULL! GRAB A STOOL, CHRIS!');
    this.time.delayedCall(1500, () => this.milkStart(stake));
  }
  // ---------------------------------------------------------------- (v3.147) THE MILKING
  milkStart(stake) {
    const W = this.scale.width, H = this.scale.height;
    this.mk = { lvl: 0, mult: 0, wob: 0, gush: null, stake, sel: 1, busy: false, teats: [], sq: [0, 0, 0, 0], off: 0, gone: false, fill: 0.15, msg: 'PICK A TEAT TO SQUEEZE', t: 0, fly: null, drops: [] };
    this.mkC = this.add.container(0, 0).setDepth(15); this.mkG = this.add.graphics(); this.mkC.add(this.mkG);
    const f = (sz, col, o) => Object.assign({ fontFamily: PIXEL, fontSize: Math.round(sz) + 'px', color: col, stroke: '#1a1020', strokeThickness: 4 }, o || {});
    const S = Math.min(W / 420, H / 240); this.mk.S = S;
    this.mkT = {
      title: this.add.text(W * 0.4, 6 * S, 'MILK HER FOR ALL SHE\'S WORTH', f(9 * S, '#ffd0dc')).setOrigin(0.5, 0),
      mult: this.add.text(0, 0, 'x0', f(22 * S, '#ffffff', { strokeThickness: 6 })).setOrigin(0.5),
      win: this.add.text(0, 0, '', f(7 * S, '#ffd23f')).setOrigin(0.5),
      msg: this.add.text(W * 0.4, 20 * S, '', f(6 * S, '#ffd23f')).setOrigin(0.5, 0),
      teat: [0, 1, 2, 3].map(() => this.add.text(0, 0, '', f(9 * S, '#ffffff', { strokeThickness: 5 })).setOrigin(0.5)),
      lad: MILK_LV.map(() => this.add.text(0, 0, '', f(5.2 * S, '#ffffff', { strokeThickness: 3, lineSpacing: 2 * S })).setOrigin(0, 0.5)),
      ladT: this.add.text(0, 0, 'THE MILK RUN', f(5.6 * S, '#2a1640', { strokeThickness: 0 })).setOrigin(0.5)
    };
    this.mkLou = this.add.image(0, 0, 'lou_dance0');
    // (v3.154) the painted cow: body, udder, four teats (stretch when squeezed), then the layer for the milk and the vessel
    this.mkCow = { b: this.add.image(0, 0, 'cow_bbody').setOrigin(0.5, 44 / 230), u: this.add.image(0, 0, 'cow_budder').setOrigin(0.5, 0.42), t: [0, 1, 2, 3].map(() => this.add.image(0, 0, 'cow_teat').setOrigin(0.5, 0.05)), sel: [0, 1, 2, 3].map(() => this.add.image(0, 0, 'blob').setTint(0xffd23f).setBlendMode(Phaser.BlendModes.ADD)) };
    this.mkF = this.add.graphics();
    this.mkC.add([this.mkCow.b, ...this.mkCow.sel, ...this.mkCow.t, this.mkCow.u, this.mkF]);
    this.mkC.add([this.mkLou, this.mkT.title, this.mkT.mult, this.mkT.win, this.mkT.msg, ...this.mkT.teat, ...this.mkT.lad, this.mkT.ladT]);
    this.mkC.setAlpha(0); this.tweens.add({ targets: this.mkC, alpha: 1, duration: 300 });
    Sound.music('slots');
    this.milkRound();
  }
  milkRound() {
    const M = this.mk, L = MILK_LV[M.lvl], vals = L.m.slice().sort(() => Math.random() - 0.5).slice(0, 4 - L.dry), cells = vals.concat(Array(L.dry).fill(0)).sort(() => Math.random() - 0.5);
    M.teats = cells.map(v => ({ v, open: false })); M.busy = false; M.msg = 'ROUND ' + (M.lvl + 1) + ' OF 5: FILL THE ' + L.name + '!  ' + (4 - L.dry) + ' TEATS SQUIRT, ' + L.dry + ' ' + (L.dry > 1 ? 'ARE' : 'IS') + ' DRY';
    this.mkT.teat.forEach(t => t.setText(''));
  }
  milkGeo() {
    const W = this.scale.width, H = this.scale.height, S = this.mk.S, cx = W * 0.4 + this.mk.off * W, ux = cx, uy = 74 * S, urx = 58 * S, ury = 36 * S;
    const teats = [-0.66, -0.22, 0.22, 0.66].map((f2, k) => ({ x: ux + f2 * urx * 1.1, y: uy + ury * (0.7 + 0.3 * (1 - Math.abs(f2))), k }));
    return { W, H, S, cx, ux, uy, urx, ury, teats, vy: H - 6 * S, lx: W - 116 * S };
  }
  milkPick(k) {
    const M = this.mk; if (!M || M.busy || M.gone) return; const T = M.teats[k]; if (!T || T.open) return;
    M.busy = true; T.open = true; M.sq[k] = 1; Sound.sfx('squish');
    const Gm = this.milkGeo(), tp = Gm.teats[k];
    if (!T.v) {                                                   // DRY: a puff of dust, a fly, a look, and off she plods
      this.time.delayedCall(250, () => {
        Sound.sfx('clunk'); this.mkT.teat[k].setText('DRY').setColor('#c8a878').setPosition(tp.x, tp.y + 40 * Gm.S);
        for (let q = 0; q < 14; q++) M.drops.push({ x: tp.x, y: tp.y + 24 * Gm.S, vx: (Math.random() - 0.5) * 120, vy: -Math.random() * 60, life: 0.7, col: 0xc8a878, r: 3 + Math.random() * 3 });
        M.fly = { x: tp.x, y: tp.y + 20 * Gm.S, t: 0 };
        M.teats.forEach((q, i) => { if (!q.open) { const p = Gm.teats[i]; this.mkT.teat[i].setText(q.v ? 'x' + q.v : 'DRY').setColor(q.v ? '#a0a0b8' : '#8a7a60').setAlpha(0.7).setPosition(p.x, p.y + 40 * Gm.S); } });
        this.louise('wink', 2, 'BESSIE\'S HAD ENOUGH!'); this.comic('DRY!', '#c8a878', { sub: 'YOU KEEP x' + Math.max(1, M.mult), at: { x: this.scale.width * 0.66, y: this.scale.height * 0.38 }, burst: 0x4a3a2a }); M.msg = 'DRY! BESSIE\'S HAD ENOUGH - YOU KEEP x' + M.mult;
      });
      this.time.delayedCall(1500, () => { Sound.sfx('moo'); this.tweens.add({ targets: M, off: 1.4, duration: 2200, ease: 'Sine.easeIn' }); M.gone = true; });
      this.time.delayedCall(3600, () => this.milkEnd());
      return;
    }
    // a squirt: milk arcs into the vessel and the multiplier ADDS UP (v3.179: x2 then x10 = x12). The bigger the teat's
    // number, the bigger the show: a longer, thicker gush, a harder squeeze, the udder wobbling, the screen shaking, a
    // camera punch, a flash, more noise
    this.time.delayedCall(180, () => {
      const I = Math.max(0, Math.min(1, Math.log(T.v) / Math.log(300))), was = M.mult;
      M.mult += T.v; M.fill = Math.min(1, 0.25 + Math.random() * 0.5); M.sq[k] = 1 + 1.6 * I; M.wob = 0.3 + 1.4 * I;
      M.gush = { k, t: 0.35 + 1.9 * I, I };
      Sound.sfx('splash'); if (I > 0.35) this.time.delayedCall(120, () => Sound.sfx('splash')); if (I > 0.5) Sound.sfx('moo'); if (I > 0.8) { Sound.sfx('honk'); this.time.delayedCall(300, () => Sound.sfx('bells')); }
      for (let q = 0; q < 26 + Math.round(120 * I); q++) M.drops.push({ x: tp.x, y: tp.y + 24 * Gm.S, vx: (Gm.cx - tp.x) * (0.6 + Math.random() * 0.6) + (Math.random() - 0.5) * (40 + 260 * I), vy: 40 + Math.random() * (80 + 200 * I) - 160 * I * Math.random(), life: 1.2, col: 0xffffff, r: (2 + Math.random() * 2.5) * (1 + I), milk: true });
      this.cameras.main.shake(120 + 600 * I, 0.003 + 0.014 * I);
      if (I > 0.45) { this.cameras.main.flash(120 + 200 * I, 255, 255, 255); this.tweens.add({ targets: this.cameras.main, zoom: 1 + 0.07 * I, duration: 140, yoyo: true, ease: 'Sine.easeOut' }); }
      this.mkT.teat[k].setText('+x' + T.v).setColor('#7dff8a').setPosition(tp.x, tp.y + 40 * Gm.S);
      this.mkT.mult.setText('x' + was); this.tweens.add({ targets: this.mkT.mult, scale: 1.5 + 1.6 * I, angle: (Math.random() < 0.5 ? -1 : 1) * 10 * I, yoyo: true, duration: 160 + 220 * I, ease: 'Back.easeOut' });
      // the total counts up to its new value
      const o = { v: was }; this.tweens.add({ targets: o, v: M.mult, duration: 350 + 600 * I, ease: 'Cubic.easeOut', onUpdate: () => { M.showMult = Math.round(o.v); } });
      Sound.sfx(M.lvl >= 3 ? 'bells' : 'ding');
      M.msg = ['LOVELY!', 'GET IN!', 'UDDERLY BRILLIANT!', 'THE CREAM OF THE CROP!', 'MOO-VELLOUS!'][M.lvl] + '  +x' + T.v + ' = x' + M.mult;
      this.comic(['SQUIRT!', 'GET IN!', 'UDDERLY BRILLIANT!', 'CREAM OF THE CROP!', 'MOO-VELLOUS!'][M.lvl], '#ffffff', { sub: '+x' + T.v + ' = x' + M.mult + '!', at: { x: this.scale.width * (0.62 + Math.random() * 0.12), y: this.scale.height * (0.3 + Math.random() * 0.2) }, size: 0.85 + 0.5 * I, dur: 1.1 + 0.8 * I });
      this.louise('cheer', 1.2 + I);
    });
    this.time.delayedCall(1100, () => {
      M.teats.forEach((q, i) => { if (!q.open) { const p = Gm.teats[i]; this.mkT.teat[i].setText(q.v ? 'x' + q.v : 'DRY').setColor(q.v ? '#a0a0b8' : '#8a7a60').setAlpha(0.7).setPosition(p.x, p.y + 40 * Gm.S); } });
    });
    this.time.delayedCall(2200, () => {
      this.mkT.teat.forEach(t => t.setAlpha(1));
      if (M.lvl >= MILK_LV.length - 1) { M.msg = 'THE TANKER\'S FULL! x' + M.mult + '!!'; this.comic('TANKER FULL!', '#ffd23f', { big: true, at: { x: this.scale.width * 0.5, y: this.scale.height * 0.4 }, sub: 'x' + M.mult + '!!' }); Sound.sfx('honk'); this.time.delayedCall(400, () => Sound.sfx('honk')); this.time.delayedCall(1400, () => this.milkEnd()); return; }
      M.lvl++; M.fill = 0.12; Sound.sfx('reveal'); this.milkRound();
    });
  }
  milkEnd() {
    const M = this.mk; if (!M || M.ended) return; M.ended = true;
    const amt = Math.max(1, Math.round(M.stake * Math.max(1, M.mult)));
    this.tweens.add({ targets: this.mkC, alpha: 0, duration: 300, onComplete: () => { this.mkC.destroy(); this.mkC = null; this.mk = null; } });
    this.addBal(amt); this.lastWin = amt; this.countWin(amt, Math.max(M.mult, amt / this.bet()));
    if (M.mult >= 50) Sound.jingle('slotbig', 'slots');
    this.say('THE MILKING PAID ' + amt + '  (x' + M.mult + ')', '#ffd0dc'); this.refresh();
  }
  milkDraw(dt) {
    const M = this.mk; if (!M) return; M.t += dt; const t = M.t, Gm = this.milkGeo(), { W, H, S } = Gm; let g = this.mkG; g.clear();
    // the barn at night-ish: a warm wall, hay on the floor
    for (let k = 0; k < 8; k++) g.fillStyle([0x3a1a12, 0x42201a, 0x4a2a1e, 0x522e20, 0x5a3424, 0x623a28, 0x6a422c, 0x724a30][k], 1).fillRect(0, k * H / 8, W, H / 8 + 1);
    for (let x = 0; x < W; x += 26 * S) g.fillStyle(0x2a120a, 0.5).fillRect(x, 0, 2 * S, H * 0.8);
    g.fillStyle(0xc8a040, 1).fillRect(0, H * 0.8, W, H * 0.2); for (let x = 0; x < W; x += 6 * S) g.fillStyle(0xe8c060, 1).fillRect(x + (x * 7 % 5), H * 0.8 + ((x * 13) % 17) * S * 0.5, 4 * S, 1.5 * S);
    // BESSIE (v3.154, painted): the body with its four legs, the udder jiggling, and four teats that stretch when squeezed
    const sw = Math.sin(t * 1.3) * 3 * S + (M.gone ? Math.sin(t * 9) * 4 * S : 0), cx = Gm.cx + sw, CW = this.mkCow, { uy } = Gm;
    CW.b.setPosition(cx, 16 * S).setScale(S).setRotation(M.gone ? Math.sin(t * 9) * 0.01 : 0);
    // (v3.179) a big squirt sets her wobbling
    M.wob = Math.max(0, (M.wob || 0) - dt * 0.9); const jig = Math.sin(t * 3) * 0.025 + Math.sin(t * 17) * 0.09 * M.wob; CW.u.setPosition(cx, uy).setScale(S * (1 + jig), S * (1 - jig)).setRotation(Math.sin(t * 2.1) * 0.03);
    Gm.teats.forEach((tp, k) => {
      const T = M.teats[k] || {}, sq = M.sq[k] = Math.max(0, M.sq[k] - dt * 2.5), ang = (tp.k - 1.5) * 0.2 + Math.sin(t * 2.2 + k) * 0.12, x0 = tp.x + sw, y0 = tp.y;
      const len = (30 + sq * 14) * S, x1 = x0 + Math.sin(ang) * len, y1 = y0 + Math.cos(ang) * len, sel = !M.busy && !T.open && M.sel === k && !M.gone;
      CW.t[k].setPosition(x0, y0).setRotation(-ang).setScale(S * 1.05 * (1 - sq * 0.25), S * (0.95 + sq * 0.45)).setTint(T.open ? (T.v ? 0xffe0ea : 0xc8a0a0) : 0xffffff);
      CW.sel[k].setVisible(sel).setPosition((x0 + x1) / 2, (y0 + y1) / 2).setScale(S * 0.5, S * 0.9).setAlpha(0.5 + 0.3 * Math.sin(t * 8));
      if (!T.open && !M.gone && !M.busy) { const tt = this.mkT.teat[k]; tt.setText('?').setColor('#ffffff').setAlpha(0.6 + 0.4 * Math.sin(t * 4 + k)).setPosition(x1, y1 + 14 * S); }
    });
    g = this.mkF; g.clear();
    // the vessel for this round, filling with milk
    const V = MILK_LV[M.lvl].name, vx = W * 0.4, vy = Gm.vy, fill = M.fill = Math.min(1, M.fill + dt * 0.02);
    this.milkVessel(g, V, vx, vy, S * 0.78, fill, t);
    // the multiplier + what it's worth
    const shm = M.showMult !== undefined ? M.showMult : M.mult; this.mkT.mult.setText('x' + shm).setPosition(W * 0.4 - 118 * S, H * 0.42); this.mkT.win.setText('x' + shm + ' YOUR BET = ' + Math.max(1, Math.round(M.stake * Math.max(1, shm)))).setPosition(W * 0.4 - 118 * S, H * 0.42 + 22 * S);
    // milk and dust in flight, the fly
    if (M.gush) { const Gg = M.gush, tp = Gm.teats[Gg.k]; Gg.t -= dt; M.sq[Gg.k] = Math.max(M.sq[Gg.k], 0.6 + Gg.I);   // (v3.179) the GUSH: a stream that keeps coming, thicker for bigger numbers
      for (let q = 0; q < 2 + Math.round(10 * Gg.I); q++) M.drops.push({ x: tp.x + sw + (Math.random() - 0.5) * 6 * S, y: tp.y + 30 * S, vx: (Gm.cx - tp.x) * (0.8 + Math.random() * 0.3) + (Math.random() - 0.5) * 30, vy: 80 + Math.random() * 60, life: 1.2, col: Math.random() < 0.85 ? 0xffffff : 0xfff2d8, r: (2.5 + Math.random() * 2) * (1 + 1.2 * Gg.I) * S / 2, milk: true });
      if (Gg.t <= 0) M.gush = null; }
    for (const d of M.drops) { d.vy += 300 * dt; d.x += d.vx * dt; d.y += d.vy * dt; d.life -= dt; g.fillStyle(d.col, Math.min(1, d.life * 2)).fillRect(d.x - d.r / 2, d.y - d.r / 2, d.r, d.r); if (d.milk && d.y > vy - 30 * S) d.life = 0; }
    M.drops = M.drops.filter(d => d.life > 0);
    if (M.fly) { const F = M.fly; F.t += dt; const fx = F.x + Math.sin(F.t * 7) * 30 * S + F.t * 40 * S, fy = F.y - F.t * 30 * S + Math.cos(F.t * 11) * 10 * S; g.fillStyle(0x1a1020, 1).fillCircle(fx, fy, 3 * S); g.fillStyle(0xffffff, 0.7).fillEllipse(fx - 2 * S, fy - 3 * S, 4 * S, 3 * S).fillEllipse(fx + 2 * S, fy - 3 * S, 4 * S, 3 * S); }
    // the ladder: five vessels, best at the bottom
    // (v3.217) THE MILK RUN, the panel down the side: a proper bevelled cabinet panel with a title plate; each round a
    // slot with a little picture of its vessel (filling as you go), its name and multipliers; the one you're on framed
    // in pulsing gold, the ones you've done ticked green, the ones to come dim (it was a flat dark box of small text)
    const lx = Gm.lx, ly = 40 * S, lh = 38 * S, pw = 114 * S, px0 = lx - 6 * S, py0 = ly - 30 * S, ph = lh * 5 + 36 * S;
    g.fillStyle(0x000000, 0.35).fillRoundedRect(px0 + 3 * S, py0 + 4 * S, pw, ph, 7 * S);
    g.fillStyle(FM_INK, 1).fillRoundedRect(px0 - 2 * S, py0 - 2 * S, pw + 4 * S, ph + 4 * S, 8 * S);
    g.fillStyle(0x6a3a8a, 1).fillRoundedRect(px0, py0, pw, ph, 7 * S); g.fillStyle(0x2a1640, 1).fillRoundedRect(px0 + 3 * S, py0 + 3 * S, pw - 6 * S, ph - 6 * S, 5 * S);
    g.lineStyle(1 * S, 0xa070c8, 0.8).strokeRoundedRect(px0 + 1.5 * S, py0 + 1.5 * S, pw - 3 * S, ph - 3 * S, 6 * S);
    for (const [bx, by] of [[px0 + 6 * S, py0 + 6 * S], [px0 + pw - 6 * S, py0 + 6 * S], [px0 + 6 * S, py0 + ph - 6 * S], [px0 + pw - 6 * S, py0 + ph - 6 * S]]) { g.fillStyle(FM_INK, 1).fillCircle(bx, by, 2.4 * S); g.fillStyle(0xffd23f, 1).fillCircle(bx - 0.4 * S, by - 0.4 * S, 1.4 * S); }   // brass screws
    g.fillStyle(FM_INK, 1).fillRoundedRect(px0 + 12 * S, py0 + 6 * S, pw - 24 * S, 15 * S, 4 * S); g.fillStyle(0xffd23f, 1).fillRoundedRect(px0 + 13 * S, py0 + 7 * S, pw - 26 * S, 13 * S, 3.5 * S); g.fillStyle(0xffeea0, 1).fillRect(px0 + 16 * S, py0 + 8.5 * S, pw - 32 * S, 2 * S);
    this.mkT.ladT.setPosition(px0 + pw / 2, py0 + 14 * S);
    const ICON = { PAIL: [62, 84], CHURN: [52, 100], BATHTUB: [130, 64], 'MILK FLOAT': [156, 76], TANKER: [222, 84] };
    this.mkT.lad.forEach((tx, i) => {
      const L = MILK_LV[i], y = ly + i * lh, cur = i === M.lvl, done = i < M.lvl, rx = px0 + 6 * S, rw = pw - 12 * S, rh = lh - 5 * S, pu = 0.5 + 0.5 * Math.sin(t * 6);
      g.fillStyle(FM_INK, 1).fillRoundedRect(rx - 1 * S, y - 1 * S, rw + 2 * S, rh + 2 * S, 5 * S);
      g.fillStyle(cur ? 0x5a3a14 : done ? 0x173a26 : 0x1c1028, 1).fillRoundedRect(rx, y, rw, rh, 4 * S);
      g.fillStyle(0xffffff, cur ? 0.10 : 0.04).fillRoundedRect(rx + 2 * S, y + 1.5 * S, rw - 4 * S, rh * 0.4, 3 * S);
      if (cur) { g.lineStyle(2 * S, 0xffd23f, 0.65 + 0.35 * pu).strokeRoundedRect(rx - 0.5 * S, y - 0.5 * S, rw + 1 * S, rh + 1 * S, 4.5 * S); g.lineStyle(4 * S, 0xffd23f, 0.15 * pu).strokeRoundedRect(rx - 2.5 * S, y - 2.5 * S, rw + 5 * S, rh + 5 * S, 6 * S); }
      else if (done) g.lineStyle(1.5 * S, 0x4ae86a, 0.7).strokeRoundedRect(rx - 0.5 * S, y - 0.5 * S, rw + 1 * S, rh + 1 * S, 4.5 * S);
      // the vessel's little picture, sitting on the slot's floor
      const [iw, ih] = ICON[L.name], isc = Math.min(30 / iw, (rh / S - 5) / ih), icx = rx + 19 * S;
      g.fillStyle(0x000000, 0.25).fillEllipse(icx, y + rh - 3.5 * S, 30 * S, 3 * S);
      this.milkVessel(g, L.name, icx, y + rh - 3.5 * S, S * isc, done ? 1 : cur ? M.fill : 0, t);
      if (!done && !cur) g.fillStyle(0x1c1028, 0.55).fillRect(rx + 2 * S, y + 2 * S, 34 * S, rh - 4 * S);                     // (dim the ones to come)
      if (done) { const kx = rx + rw - 9 * S, ky = y + rh / 2; g.fillStyle(FM_INK, 1).fillCircle(kx, ky, 5.5 * S); g.fillStyle(0x4ae86a, 1).fillCircle(kx, ky, 4.3 * S);
        g.lineStyle(1.6 * S, 0xffffff, 1).beginPath().moveTo(kx - 2.3 * S, ky).lineTo(kx - 0.6 * S, ky + 1.8 * S).lineTo(kx + 2.5 * S, ky - 1.8 * S).strokePath(); }
      tx.setText(L.name + '\nx' + L.m[0] + ' - x' + L.m[3]).setPosition(rx + 38 * S, y + rh / 2).setColor(cur ? '#ffd23f' : done ? '#9dffaa' : '#9a88c0');
    });
    this.mkT.lad[0].scene && 0;
    this.mkT.msg.setText(M.msg);
    // Louise, cheering from the left
    const beat = this.t * 2.5, k2 = Math.floor(beat); this.mkLou.setTexture(this.louPose === 'wink' ? 'lou_wink' : this.louPose === 'cheer' ? (k2 % 2 ? 'lou_cheer' : 'lou_dance0') : 'lou_dance' + (k2 % 2)).setScale(S * 1.1).setPosition(24 * S, H * 0.8 - 52 * S - Math.abs(Math.sin(beat * Math.PI)) * 3 * S).setRotation(Math.sin(beat * Math.PI) * 0.05);
  }
  milkVessel(g, V, x, y, S, fill, t) {
    const K = 0x1a1020, ST = 0xb8c0cc, ST2 = 0x8a92a0, MILK = 0xfcfcff;
    const box = (x0, y0, w, h, col) => g.fillStyle(col, 1).fillRect(x0, y0, w, h);
    const STEEL = [0x5a6472, 0x7a8492, 0x9ea8b6, 0xc8d0da, 0xeef2f6, 0xd2dae2, 0xaab4c0, 0x88929e, 0x68727e];
    // an upright tapered slab (wBot at yBot -> wTop at yTop) shaded in vertical slices from a ramp
    const vSlab = (cx, yBot, yTop, wBot, wTop, ramp) => { const n = ramp.length === 1 ? 1 : 18; for (let k = 0; k < n; k++) { const u0 = k / n, u1 = (k + 1) / n, col = ramp[Math.min(ramp.length - 1, Math.floor(u0 * ramp.length))];
      g.fillStyle(col, 1).fillPoints([{ x: cx - wTop / 2 + u0 * wTop, y: yTop }, { x: cx - wTop / 2 + u1 * wTop + 0.5, y: yTop }, { x: cx - wBot / 2 + u1 * wBot + 0.5, y: yBot }, { x: cx - wBot / 2 + u0 * wBot, y: yBot }], true); } };
    // a wheel: tyre, sidewall, a chrome hub with nuts, a glint
    const wheel = (wx, wy, r) => { g.fillStyle(K, 1).fillCircle(wx, wy, r + 1.5 * S); g.fillStyle(0x2a2632, 1).fillCircle(wx, wy, r); g.fillStyle(0x45404e, 1).fillCircle(wx - r * 0.15, wy - r * 0.15, r * 0.82);
      g.fillStyle(K, 1).fillCircle(wx, wy, r * 0.55); g.fillStyle(0xb8c0cc, 1).fillCircle(wx, wy, r * 0.45); g.fillStyle(0xe8eef4, 1).fillCircle(wx - r * 0.12, wy - r * 0.12, r * 0.25);
      for (let k = 0; k < 5; k++) { const a = k * 1.2566 + 0.3; g.fillStyle(0x5a6472, 1).fillCircle(wx + Math.cos(a) * r * 0.32, wy + Math.sin(a) * r * 0.32, 0.9 * S); } };
    if (V === 'PAIL') {      // (v3.159) a proper galvanised milk pail: tapered tin with two pressed ribs, a seam, a shiny rolled rim, milk inside, a wire handle with a wooden grip
      const wt = 58 * S, wb = 42 * S, h = 46 * S, yt = y - h, RAMP = [0x5a6472, 0x7a8492, 0x9ea8b6, 0xc8d0da, 0xeef2f6, 0xd2dae2, 0xaab4c0, 0x88929e, 0x68727e], n = 18;
      const hwAt = f2 => wt / 2 + (wb / 2 - wt / 2) * f2;
      g.fillStyle(K, 1).fillEllipse(x, y, wb + 6 * S, 10 * S);                                                                           // the base and its shadow
      g.fillStyle(K, 1).fillPoints([{ x: x - wt / 2 - 2.5 * S, y: yt }, { x: x + wt / 2 + 2.5 * S, y: yt }, { x: x + wb / 2 + 2.5 * S, y: y + 1 * S }, { x: x - wb / 2 - 2.5 * S, y: y + 1 * S }], true);
      for (let k = 0; k < n; k++) { const u0 = k / n, u1 = (k + 1) / n, col = RAMP[Math.min(RAMP.length - 1, Math.floor(u0 * RAMP.length))];      // the body in shaded slices
        g.fillStyle(col, 1).fillPoints([{ x: x - wt / 2 + u0 * wt, y: yt }, { x: x - wt / 2 + u1 * wt + 0.5, y: yt }, { x: x - wb / 2 + u1 * wb + 0.5, y }, { x: x - wb / 2 + u0 * wb, y }], true); }
      g.fillStyle(0x5a6472, 1).fillEllipse(x, y, wb, 5 * S);
      for (const f2 of [0.34, 0.72]) { const yy = yt + h * f2, hw = hwAt(f2);                                                         // two pressed ribs
        g.fillStyle(K, 0.55).fillRect(x - hw, yy + 1.5 * S, hw * 2, 1.5 * S); g.fillStyle(0xf4f8fc, 0.8).fillRect(x - hw, yy, hw * 2, 1.5 * S); }
      g.fillStyle(K, 0.35).fillPoints([{ x: x + wt * 0.22, y: yt }, { x: x + wt * 0.22 + 1.5 * S, y: yt }, { x: x + wb * 0.22 + 1.5 * S, y }, { x: x + wb * 0.22, y }], true);   // the seam
      g.fillStyle(K, 0.3).fillEllipse(x - wt * 0.18, yt + h * 0.55, 6 * S, 4 * S); g.fillStyle(0xffffff, 0.35).fillEllipse(x - wt * 0.19, yt + h * 0.53, 3 * S, 1.6 * S);   // a little dent
      // the mouth: rolled rim, dark tin inside, the milk rising toward the rim (with a froth when it's nearly full)
      g.fillStyle(K, 1).fillEllipse(x, yt, wt + 5 * S, 14 * S); g.fillStyle(0xe4eaf0, 1).fillEllipse(x, yt, wt, 11 * S); g.fillStyle(0x9aa4b0, 1).fillEllipse(x, yt + 1 * S, wt - 4 * S, 8 * S);
      g.fillStyle(0x3a424e, 1).fillEllipse(x, yt + 1 * S, wt - 6 * S, 7 * S);
      if (fill > 0) { const mrx = (wt - 6 * S) * (0.8 + 0.2 * fill), mry = 7 * S * (0.6 + 0.4 * fill), my = yt + 1 * S + (1 - fill) * 1.5 * S;
        g.fillStyle(0xfcfcff, 1).fillEllipse(x, my, mrx, mry); g.fillStyle(0xfff6dc, 0.7).fillEllipse(x + 3 * S, my + 0.8 * S, mrx * 0.6, mry * 0.5); g.fillStyle(0xffffff, 1).fillEllipse(x - mrx * 0.2, my - mry * 0.15, mrx * 0.3, mry * 0.3);
        if (fill > 0.7) for (let k = 0; k < 7; k++) { const a = k * 0.9 + t * 0.6; g.fillStyle(0xffffff, 0.95).fillCircle(x + Math.cos(a) * mrx * 0.38, my + Math.sin(a) * mry * 0.3, (1.2 + (k % 3) * 0.6) * S); } }
      g.fillStyle(0xffffff, 0.9).fillRect(x - wt * 0.3, yt - 4.5 * S, wt * 0.22, 1.2 * S);                                            // shine on the rim
      // the handle: a wire hoop from two lugs, a turned wooden grip at the top
      const hp = []; for (let k = 0; k <= 20; k++) { const a = Math.PI + k / 20 * Math.PI; hp.push({ x: x + Math.cos(a) * (wt / 2 + 1 * S), y: yt + 4 * S + Math.sin(a) * h * 0.78 }); }
      g.lineStyle(4.5 * S, K, 1).strokePoints(hp); g.lineStyle(2.2 * S, 0xb8c2ce, 1).strokePoints(hp);
      for (const sd of [-1, 1]) { g.fillStyle(K, 1).fillCircle(x + sd * (wt / 2 + 1 * S), yt + 4 * S, 3.4 * S); g.fillStyle(0xc8d0da, 1).fillCircle(x + sd * (wt / 2 + 1 * S), yt + 4 * S, 2.2 * S); }
      const gy = yt + 4 * S - h * 0.78; g.fillStyle(K, 1).fillRoundedRect(x - 9 * S, gy - 3.5 * S, 18 * S, 7 * S, 3.5 * S); g.fillStyle(0xa8682a, 1).fillRoundedRect(x - 8 * S, gy - 2.5 * S, 16 * S, 5 * S, 2.5 * S); g.fillStyle(0xd89a4a, 1).fillRect(x - 6 * S, gy - 2 * S, 12 * S, 1.2 * S);
    }
    // (v3.217) THE REST OF THE VESSELS, drawn like the pail: shaded in slices from a light-from-the-left ramp, dark ink
    // outlines, rivets, rims and highlights (they were flat boxes)
    else if (V === 'CHURN') {   // a tall dairy churn: belly, sloping shoulders, neck, a lid with a knob; two handles, pressed bands; the lid's lifted, milk foaming at the neck
      const wb = 44 * S, hb = 50 * S, wn = 24 * S, hs = 16 * S, hn = 12 * S, yb = y - hb, ys = yb - hs, yn = ys - hn;
      g.fillStyle(K, 1).fillEllipse(x, y, wb + 8 * S, 9 * S);
      vSlab(x, y, yb, wb + 5 * S, wb + 5 * S, [K]); vSlab(x, yb + 1 * S, ys, wb + 5 * S, wn + 5 * S, [K]); vSlab(x, ys + 1 * S, yn - 1 * S, wn + 5 * S, wn + 5 * S, [K]);
      vSlab(x, y - 1 * S, yb, wb, wb, STEEL); vSlab(x, yb, ys, wb, wn, STEEL); vSlab(x, ys, yn, wn, wn, STEEL);
      g.fillStyle(0x5a6472, 1).fillEllipse(x, y - 1 * S, wb, 5 * S);
      for (const yy of [y - 8 * S, yb + 10 * S, yb + hb * 0.5]) { g.fillStyle(K, 0.5).fillRect(x - wb / 2, yy + 1.5 * S, wb, 1.5 * S); g.fillStyle(0xf4f8fc, 0.85).fillRect(x - wb / 2, yy, wb, 1.5 * S); }
      g.fillStyle(K, 1).fillEllipse(x, yb, wb + 4 * S, 7 * S); g.fillStyle(0xdfe6ee, 1).fillEllipse(x, yb, wb, 5 * S);    // the shoulder ring
      for (const sd of [-1, 1]) { const hx = x + sd * (wb / 2 + 3 * S), hy = yb + 6 * S;                                // handles: loops off the shoulder
        g.lineStyle(5 * S, K, 1).beginPath().arc(hx, hy, 6 * S, sd < 0 ? Math.PI * 0.5 : -Math.PI * 0.5, sd < 0 ? Math.PI * 1.5 : Math.PI * 0.5, false).strokePath();
        g.lineStyle(2.5 * S, 0xc8d0da, 1).beginPath().arc(hx, hy, 6 * S, sd < 0 ? Math.PI * 0.5 : -Math.PI * 0.5, sd < 0 ? Math.PI * 1.5 : Math.PI * 0.5, false).strokePath(); }
      g.fillStyle(K, 0.35).fillRect(x + wb * 0.2, yb + 2 * S, 1.5 * S, hb - 4 * S);                                       // the seam
      g.fillStyle(0xd8a040, 1).fillRoundedRect(x - 9 * S, yb + hb * 0.62, 18 * S, 9 * S, 2 * S); g.fillStyle(K, 1).fillRect(x - 6 * S, yb + hb * 0.62 + 3 * S, 12 * S, 1.2 * S).fillRect(x - 4 * S, yb + hb * 0.62 + 5.5 * S, 8 * S, 1.2 * S);   // a brass dairy plate
      // the mouth, milk in it and frothing over as it fills; the lid tipped up on top
      g.fillStyle(K, 1).fillEllipse(x, yn, wn + 5 * S, 8 * S); g.fillStyle(0xe4eaf0, 1).fillEllipse(x, yn, wn + 1 * S, 6 * S); g.fillStyle(fill > 0.05 ? MILK : 0x3a424e, 1).fillEllipse(x, yn + 0.5 * S, wn - 3 * S, 4 * S);
      if (fill > 0.55) for (let k = 0; k < 6; k++) { const a = k * 1.1 + t * 0.8; g.fillStyle(0xffffff, 1).fillCircle(x + Math.cos(a) * wn * 0.32, yn - (fill - 0.55) * 8 * S + Math.sin(a) * 1.5 * S, (1.6 + (k % 2)) * S); }
      const ly = yn - 6 * S - fill * 4 * S, la = -0.25 - fill * 0.15;
      g.fillStyle(K, 1).fillPoints([{ x: x - wn / 2 - 3 * S, y: ly + Math.sin(la) * -wn * 0.5 }, { x: x + wn / 2 + 3 * S, y: ly + Math.sin(la) * wn * 0.5 }, { x: x + wn / 2 + 3 * S, y: ly + Math.sin(la) * wn * 0.5 - 6 * S }, { x: x - wn / 2 - 3 * S, y: ly + Math.sin(la) * -wn * 0.5 - 6 * S }], true);
      g.fillStyle(0xc8d0da, 1).fillPoints([{ x: x - wn / 2 - 1.5 * S, y: ly + Math.sin(la) * -wn * 0.5 - 1 * S }, { x: x + wn / 2 + 1.5 * S, y: ly + Math.sin(la) * wn * 0.5 - 1 * S }, { x: x + wn / 2 + 1.5 * S, y: ly + Math.sin(la) * wn * 0.5 - 4.5 * S }, { x: x - wn / 2 - 1.5 * S, y: ly + Math.sin(la) * -wn * 0.5 - 4.5 * S }], true);
      g.fillStyle(K, 1).fillCircle(x, ly - 6 * S, 3.4 * S); g.fillStyle(0xeef2f6, 1).fillCircle(x - 0.6 * S, ly - 6.6 * S, 1.8 * S);
      g.fillStyle(0xffffff, 0.85).fillRect(x - wb * 0.36, yb + 4 * S, 2 * S, hb - 14 * S);                                 // the shine down the belly
    }
    else if (V === 'BATHTUB') {   // a roll-top clawfoot bath: white enamel, a rolled rim, gold claw feet and taps, full of milk and bubbles
      const w = 120 * S, h = 40 * S, yt = y - 9 * S - h, r = 18 * S;
      for (const fx of [x - w * 0.36, x + w * 0.36]) { g.fillStyle(K, 1).fillEllipse(fx, y - 4 * S, 16 * S, 11 * S); g.fillStyle(0xd8a040, 1).fillEllipse(fx, y - 5 * S, 12 * S, 8 * S); g.fillStyle(0xffe08a, 1).fillEllipse(fx - 2 * S, y - 7 * S, 4 * S, 3 * S);
        for (let c = -1; c <= 1; c++) { g.fillStyle(K, 1).fillCircle(fx + c * 4 * S, y - 0.5 * S, 2.4 * S); g.fillStyle(0xc88a30, 1).fillCircle(fx + c * 4 * S, y - 1 * S, 1.5 * S); } }
      g.fillStyle(K, 1).fillRoundedRect(x - w / 2 - 3 * S, yt - 3 * S, w + 6 * S, h + 6 * S, { tl: 6 * S, tr: 6 * S, bl: r + 3 * S, br: r + 3 * S });
      const EN = [0xa8b4c8, 0xc8d2e2, 0xe2e8f2, 0xf6f8fc, 0xffffff, 0xf0f4fa, 0xd8e0ec, 0xbcc8da];
      for (let k = 0; k < EN.length; k++) { const y0 = yt + h * k / EN.length, y1 = yt + h * (k + 1) / EN.length, f0 = k / EN.length;
        const inset = f0 > 0.55 ? Math.pow((f0 - 0.55) / 0.45, 2) * r * 0.9 : 0;
        g.fillStyle(EN[EN.length - 1 - Math.abs(k - 4)] || 0xffffff, 1).fillRect(x - w / 2 + inset, y0, w - inset * 2, y1 - y0 + 0.6); }
      g.fillStyle(0x9aa8bc, 0.6).fillRoundedRect(x - w / 2 + 4 * S, yt + h - 8 * S, w - 8 * S, 6 * S, 3 * S);              // shadow along the underside
      g.fillStyle(0xffffff, 0.9).fillRect(x - w * 0.38, yt + 9 * S, w * 0.5, 1.6 * S);                                    // shine
      // the rolled rim and the milk inside it
      g.fillStyle(K, 1).fillEllipse(x, yt, w + 8 * S, 14 * S); g.fillStyle(0xffffff, 1).fillEllipse(x, yt - 0.5 * S, w + 3 * S, 10 * S); g.fillStyle(0xc8d2e2, 1).fillEllipse(x, yt + 1 * S, w - 4 * S, 7 * S);
      g.fillStyle(fill > 0.05 ? MILK : 0x8a94a8, 1).fillEllipse(x, yt + 1.5 * S, w - 8 * S, 5.5 * S); g.fillStyle(0xfff6dc, 0.6).fillEllipse(x + 10 * S, yt + 2 * S, w * 0.4, 2.5 * S);
      for (let k = 0; k < 9; k++) { const bx = x - w * 0.38 + k * w * 0.095, by = yt - Math.abs(Math.sin(t * 2.2 + k * 1.7)) * 5 * S * fill - 1 * S, br = (2.2 + (k % 3) * 1.3) * S * (0.5 + fill * 0.5);
        g.fillStyle(K, 0.5).fillCircle(bx, by + 0.6 * S, br + 0.6 * S); g.fillStyle(0xffffff, 1).fillCircle(bx, by, br); g.fillStyle(0xd8e4f4, 1).fillCircle(bx + br * 0.3, by + br * 0.3, br * 0.45); }
      const tx = x + w / 2 - 8 * S;                                                                                      // the gold mixer tap, dripping
      g.fillStyle(K, 1).fillRoundedRect(tx - 9 * S, yt - 13 * S, 18 * S, 7 * S, 3 * S); g.fillStyle(0xd8a040, 1).fillRoundedRect(tx - 8 * S, yt - 12 * S, 16 * S, 5 * S, 2.5 * S);
      g.fillStyle(K, 1).fillRect(tx - 2.5 * S, yt - 8 * S, 5 * S, 7 * S); g.fillStyle(0xffd060, 1).fillRect(tx - 1.5 * S, yt - 8 * S, 3 * S, 6 * S);
      for (const sd of [-1, 1]) { g.fillStyle(K, 1).fillCircle(tx + sd * 8 * S, yt - 15 * S, 3.2 * S); g.fillStyle(0xffe08a, 1).fillCircle(tx + sd * 8 * S, yt - 15.5 * S, 2 * S); }
      const dp = (t * 1.3) % 1; g.fillStyle(MILK, 1).fillCircle(tx, yt - 1 * S + dp * 4 * S, 1.6 * S * (1 - dp * 0.4));
    }
    else if (V === 'MILK FLOAT') {   // a proper British milk float: the cab up front with its wraparound windscreen, a white canopy, crates of pint bottles on the back (they fill), green livery with a gold stripe
      const w = 150 * S, x0 = x - w / 2, x1 = x + w / 2, yd = y - 12 * S, hb = 22 * S, yr = yd - hb - 40 * S, GR = [0x1a5a32, 0x237a42, 0x2e9a54, 0x3aae62, 0x2e9a54];
      g.fillStyle(K, 0.35).fillEllipse(x, y + 1 * S, w * 0.95, 6 * S);
      for (const wx of [x0 + 26 * S, x1 - 26 * S]) wheel(wx, y - 9 * S, 9.5 * S);
      g.fillStyle(K, 1).fillRect(x0 - 2 * S, yd - hb - 2 * S, w + 4 * S, hb + 4 * S);                                     // the body
      for (let k = 0; k < GR.length; k++) g.fillStyle(GR[k], 1).fillRect(x0, yd - hb + k * hb / GR.length, w, hb / GR.length + 0.6);
      g.fillStyle(0xffd23f, 1).fillRect(x0, yd - hb * 0.55, w, 2.5 * S); g.fillStyle(0xb88a20, 1).fillRect(x0, yd - hb * 0.55 + 2.5 * S, w, 1 * S);
      for (const wx of [x0 + 26 * S, x1 - 26 * S]) { g.fillStyle(K, 1).fillCircle(wx, yd + 1 * S, 13 * S); g.fillStyle(GR[0], 1).fillCircle(wx, yd + 1 * S, 11 * S); }
      for (const wx of [x0 + 26 * S, x1 - 26 * S]) wheel(wx, y - 9 * S, 9.5 * S);
      // the cab at the front (right): door, wraparound windscreen with a shine, a headlamp
      const cx0 = x1 - 34 * S; g.fillStyle(K, 1).fillRect(cx0 - 2 * S, yr, 36 * S, yd - hb - yr + 2 * S);
      g.fillStyle(0xf2f2ea, 1).fillRect(cx0, yr + 2 * S, 32 * S, yd - hb - yr - 2 * S); g.fillStyle(0xd8d8cc, 1).fillRect(cx0, yr + 2 * S, 3 * S, yd - hb - yr - 2 * S);
      g.fillStyle(K, 1).fillRect(cx0 + 6 * S, yr + 6 * S, 24 * S, 20 * S); g.fillStyle(0x7ac0e8, 1).fillRect(cx0 + 7 * S, yr + 7 * S, 22 * S, 18 * S); g.fillStyle(0xbfe6ff, 1).fillPoints([{ x: cx0 + 9 * S, y: yr + 7 * S }, { x: cx0 + 15 * S, y: yr + 7 * S }, { x: cx0 + 9 * S, y: yr + 19 * S }], true);
      g.fillStyle(K, 1).fillCircle(x1 - 2 * S, yd - hb + 6 * S, 4 * S); g.fillStyle(0xfff4a0, 1).fillCircle(x1 - 2.5 * S, yd - hb + 5.5 * S, 2.6 * S);
      // the canopy over the back on two posts, and the crates of bottles under it
      g.fillStyle(K, 1).fillRect(x0 - 3 * S, yr - 3 * S, w - 30 * S, 7 * S); g.fillStyle(0xffffff, 1).fillRect(x0 - 2 * S, yr - 2 * S, w - 32 * S, 4 * S); g.fillStyle(0xd0d8e0, 1).fillRect(x0 - 2 * S, yr + 1 * S, w - 32 * S, 1.5 * S);
      for (const px2 of [x0 + 2 * S, cx0 - 6 * S]) { g.fillStyle(K, 1).fillRect(px2 - 1.5 * S, yr + 3 * S, 3.5 * S, yd - hb - yr - 3 * S); g.fillStyle(0xc8d0da, 1).fillRect(px2 - 0.5 * S, yr + 3 * S, 1.5 * S, yd - hb - yr - 3 * S); }
      const nb = 14, bw = (cx0 - x0 - 12 * S) / nb;
      for (let row = 0; row < 2; row++) { const cy0 = yd - hb - (row + 1) * 16 * S;
        g.fillStyle(K, 1).fillRect(x0 + 4 * S, cy0 + 9 * S, cx0 - x0 - 12 * S, 7 * S); g.fillStyle(row ? 0x3a6ae8 : 0xe83a3a, 1).fillRect(x0 + 5 * S, cy0 + 10 * S, cx0 - x0 - 14 * S, 5 * S);   // a crate
        for (let k = 0; k < nb; k++) { const bx = x0 + 5 * S + k * bw + bw / 2, full = (k + row * nb) / (2 * nb) < fill;
          g.fillStyle(K, 1).fillRoundedRect(bx - bw * 0.42, cy0 - 1 * S, bw * 0.84, 12 * S, 1.5 * S);
          g.fillStyle(full ? MILK : 0xbfdce8, 1).fillRoundedRect(bx - bw * 0.32, cy0 + 1 * S, bw * 0.64, 9.5 * S, 1 * S);
          g.fillStyle(full ? (k % 3 ? 0xc0c8d4 : 0xffd23f) : 0x9aa8b6, 1).fillRect(bx - bw * 0.3, cy0 - 1 * S, bw * 0.6, 2 * S); } }   // silver and gold tops
    }
    else {   // THE TANKER: a polished stainless milk tank on a trailer, a big cab, three axles; its sight gauge shows the milk
      const w = 214 * S, x0 = x - w / 2, x1 = x + w / 2, ct = x1 - 46 * S, yd = y - 16 * S, tr = 24 * S, tcy = yd - 4 * S - tr, tx0 = x0 + 4 * S, tx1 = ct - 8 * S;
      g.fillStyle(K, 0.35).fillEllipse(x, y + 1 * S, w * 0.98, 6 * S);
      g.fillStyle(K, 1).fillRect(x0, yd - 3 * S, ct - x0 + 6 * S, 8 * S); g.fillStyle(0x3a3846, 1).fillRect(x0 + 1 * S, yd - 2 * S, ct - x0 + 4 * S, 6 * S);   // the chassis
      for (const wx of [x0 + 24 * S, x0 + 46 * S, x0 + 68 * S, ct + 12 * S, x1 - 12 * S]) wheel(wx, y - 9.5 * S, 10 * S);
      for (const wx of [x0 + 35 * S, x0 + 57 * S]) { g.fillStyle(K, 1).fillRect(wx - 22 * S, yd - 6 * S, 44 * S, 5 * S); g.fillStyle(0x2a2832, 1).fillRect(wx - 21 * S, yd - 5 * S, 42 * S, 3 * S); }   // mudguards
      // the tank: a fat horizontal cylinder, polished, with rounded ends, three bands, a walkway and hatches
      g.fillStyle(K, 1).fillRoundedRect(tx0 - 3 * S, tcy - tr - 3 * S, tx1 - tx0 + 6 * S, tr * 2 + 6 * S, tr + 3 * S);
      const TS = [0x6a7482, 0x9aa4b2, 0xc8d0dc, 0xeef2f8, 0xffffff, 0xe2e8f0, 0xc0c8d4, 0xa0aab8, 0x808a98, 0x5e6876];
      for (let k = 0; k < TS.length; k++) { const a0 = -1 + 2 * k / TS.length, a1 = -1 + 2 * (k + 1) / TS.length, y0 = tcy + a0 * tr, y1 = tcy + a1 * tr, mid = (a0 + a1) / 2, ins = tr * (1 - Math.sqrt(Math.max(0, 1 - mid * mid)));
        g.fillStyle(TS[k], 1).fillRect(tx0 + ins, y0, tx1 - tx0 - ins * 2, y1 - y0 + 0.6); }
      for (const ex of [tx0 + 2 * S, tx1 - 2 * S]) { g.fillStyle(0xb0bac8, 0.7).fillEllipse(ex, tcy, 8 * S, tr * 1.6); }
      for (const bx of [tx0 + (tx1 - tx0) * 0.25, tx0 + (tx1 - tx0) * 0.5, tx0 + (tx1 - tx0) * 0.75]) { g.fillStyle(K, 0.55).fillRect(bx, tcy - tr, 2 * S, tr * 2); g.fillStyle(0xffffff, 0.7).fillRect(bx - 1.5 * S, tcy - tr + 2 * S, 1.5 * S, tr * 2 - 4 * S); }
      g.fillStyle(0xffffff, 0.95).fillRect(tx0 + tr * 0.6, tcy - tr * 0.55, tx1 - tx0 - tr * 1.2, 2 * S);                 // the long shine
      g.fillStyle(K, 1).fillRect(tx0 + 14 * S, tcy - tr - 6 * S, tx1 - tx0 - 28 * S, 4 * S); g.fillStyle(0x9aa4b2, 1).fillRect(tx0 + 15 * S, tcy - tr - 5 * S, tx1 - tx0 - 30 * S, 2 * S);   // walkway rail
      for (const hx of [tx0 + (tx1 - tx0) * 0.3, tx0 + (tx1 - tx0) * 0.62]) { g.fillStyle(K, 1).fillEllipse(hx, tcy - tr - 1 * S, 16 * S, 7 * S); g.fillStyle(0xd8dee8, 1).fillEllipse(hx, tcy - tr - 1.5 * S, 12 * S, 4.5 * S); }
      // MILK in big blue letters on the side, and the sight gauge under it filling white
      const lx0 = tx0 + 26 * S, gw = tx1 - tx0 - 52 * S;
      g.fillStyle(K, 1).fillRoundedRect(lx0 - 2 * S, tcy + tr * 0.35 - 2 * S, gw + 4 * S, 7 * S, 3 * S); g.fillStyle(0x3a4a5e, 1).fillRoundedRect(lx0, tcy + tr * 0.35, gw, 3 * S, 1.5 * S);
      g.fillStyle(MILK, 1).fillRoundedRect(lx0, tcy + tr * 0.35, Math.max(2 * S, gw * fill), 3 * S, 1.5 * S);
      const LET = { M: ['10001', '11011', '10101', '10001', '10001'], I: ['111', '010', '010', '010', '111'], L: ['100', '100', '100', '100', '111'], K: ['1001', '1010', '1100', '1010', '1001'] }; let lx = x0 + (tx1 - tx0) / 2 - 26 * S; const ps = 2.6 * S;
      for (const ch of 'MILK') { const P = LET[ch]; P.forEach((row, ry) => [...row].forEach((b, rx) => { if (b === '1') { g.fillStyle(K, 1).fillRect(lx + rx * ps - 0.6 * S, tcy - tr * 0.45 + ry * ps - 0.6 * S, ps + 1.2 * S, ps + 1.2 * S); } })); 
        P.forEach((row, ry) => [...row].forEach((b, rx) => { if (b === '1') g.fillStyle(0x2a6ae8, 1).fillRect(lx + rx * ps, tcy - tr * 0.45 + ry * ps, ps, ps); })); lx += (P[0].length + 1) * ps; }
      // the cab: tall, square-nosed, a big windscreen, chrome grille and bumper, an exhaust stack, roof lamps
      const cy0 = yd - 52 * S; g.fillStyle(K, 1).fillRoundedRect(ct - 2 * S, cy0 - 2 * S, x1 - ct + 4 * S, yd - cy0 + 4 * S, 5 * S);
      const CB = [0xa02a2a, 0xc83a3a, 0xe04a4a, 0xc83a3a]; for (let k = 0; k < CB.length; k++) g.fillStyle(CB[k], 1).fillRect(ct + k * (x1 - ct) / CB.length, cy0 + 2 * S, (x1 - ct) / CB.length + 0.6, yd - cy0 - 2 * S);
      g.fillStyle(0xe04a4a, 1).fillRoundedRect(ct, cy0, x1 - ct, 8 * S, 4 * S);
      g.fillStyle(K, 1).fillRect(ct + 14 * S, cy0 + 7 * S, x1 - ct - 16 * S, 18 * S); g.fillStyle(0x7ac0e8, 1).fillRect(ct + 15 * S, cy0 + 8 * S, x1 - ct - 18 * S, 16 * S); g.fillStyle(0xbfe6ff, 1).fillPoints([{ x: ct + 17 * S, y: cy0 + 8 * S }, { x: ct + 24 * S, y: cy0 + 8 * S }, { x: ct + 17 * S, y: cy0 + 20 * S }], true);
      g.fillStyle(K, 1).fillRect(ct + 3 * S, cy0 + 9 * S, 9 * S, 13 * S); g.fillStyle(0x5a92b8, 1).fillRect(ct + 4 * S, cy0 + 10 * S, 7 * S, 11 * S);   // the side window
      g.fillStyle(K, 1).fillRect(x1 - 9 * S, cy0 + 28 * S, 9 * S, 14 * S); for (let k = 0; k < 4; k++) g.fillStyle(0xd8dee8, 1).fillRect(x1 - 8 * S, cy0 + 29 * S + k * 3.3 * S, 7 * S, 2 * S);   // the grille
      g.fillStyle(K, 1).fillCircle(x1 - 3 * S, cy0 + 45 * S, 3.6 * S); g.fillStyle(0xfff4a0, 1).fillCircle(x1 - 3.5 * S, cy0 + 44.5 * S, 2.3 * S);
      g.fillStyle(K, 1).fillRect(ct + 4 * S, yd - 2 * S, x1 - ct, 5 * S); g.fillStyle(0xd8dee8, 1).fillRect(ct + 5 * S, yd - 1 * S, x1 - ct - 2 * S, 3 * S);   // the bumper
      g.fillStyle(K, 1).fillRect(ct - 6 * S, cy0 - 12 * S, 5 * S, yd - cy0 + 6 * S); g.fillStyle(0xc8d0da, 1).fillRect(ct - 5 * S, cy0 - 12 * S, 3 * S, yd - cy0 + 6 * S);   // the exhaust stack
      g.fillStyle(0x4a4656, 0.5).fillCircle(ct - 3.5 * S + Math.sin(t * 3) * 2 * S, cy0 - 16 * S - ((t * 12) % 10) * S, 3 * S);
      for (let k = 0; k < 3; k++) { g.fillStyle(K, 1).fillRect(ct + 10 * S + k * 8 * S, cy0 - 3 * S, 5 * S, 3 * S); g.fillStyle(0xffb030, 1).fillRect(ct + 11 * S + k * 8 * S, cy0 - 2.5 * S, 3 * S, 2 * S); }
    }
  }
  winCell(rr, row) { return this.winLines.some(w => (w.dir === 'R' ? rr >= 5 - w.n : rr < w.n) && SLOT.LINES[w.line][rr] === row); }
}

// ---- LOUISE (v3.106): the machine's hostess, standing beside the cabinet. A 1950s casino girl with a red bob and a
// sparkly gold dress. Three poses: 'idle' (hand on hip, presenting the machine), 'cheer' (both arms up), 'wink'
// (a thumbs-up and a wink). 44 x 96 art pixels, lit from the left, with a dark outline.
// (v3.156) LOUISE THE ACROBAT: poses for a proper cartwheel - drawn on a bigger square canvas (100 x 100) so arms and legs
// can reach out wide, with her waist at (50, 52) so she can turn about it. Arms and legs are two-segment limbs (shoulder/
// hip -> elbow/knee -> hand/foot), the dress, head and hair as in her standing sprite.
const LOU_AC = {
  //          left arm                      right arm                      left leg (back)              right leg (front)
  lunge: { a: [[[13, 30], [11, 17], [10, 5]], [[31, 30], [33, 17], [34, 5]]], l: [[[19, 70], [14, 80], [9, 90]], [[25, 70], [31, 78], [33, 90]]], lean: 0 },
  star:  { a: [[[13, 30], [4, 24], [-6, 17]], [[31, 30], [40, 24], [50, 17]]], l: [[[19, 70], [12, 80], [5, 91]], [[25, 70], [32, 80], [39, 91]]] },
  tuck:  { a: [[[13, 30], [8, 19], [12, 8]], [[31, 30], [36, 19], [32, 8]]], l: [[[19, 70], [17, 80], [19, 89]], [[25, 70], [27, 80], [25, 89]]] },
  throw: { a: [[[13, 30], [5, 37], [-2, 44]], [[31, 30], [40, 21], [48, 11]]], l: [[[19, 70], [10, 75], [1, 80]], [[25, 70], [35, 72], [45, 75]]], open: true },
  land:  { a: [[[13, 30], [4, 20], [-1, 9]], [[31, 30], [40, 20], [45, 9]]], l: [[[19, 70], [15, 80], [16, 90]], [[25, 70], [29, 80], [28, 90]]], open: true }
};
function makeLouiseAcro(scene) {
  if (scene.textures.exists('lou_ac_star')) return;
  const N = 100, OX = 28, OY = 2, INK = 0x1a1020;
  const SK = [0xa8604a, 0xd88a6a, 0xf4b490, 0xffd8bc], HR = [0x5a0e1a, 0x9a1a2a, 0xd83a3a, 0xff7a6a], GD = [0x7a4a0a, 0xb8781a, 0xe8b030, 0xffe070, 0xfffad0], RD = [0x5a0e1a, 0x9a1a2a, 0xd83a2a, 0xff6a5a];
  const segD = (x, y, a, b) => { const dx = b[0] - a[0], dy = b[1] - a[1], t = Math.max(0, Math.min(1, ((x - a[0]) * dx + (y - a[1]) * dy) / (dx * dx + dy * dy))); return Math.hypot(x - a[0] - t * dx, y - a[1] - t * dy); };
  for (const [pose, P] of Object.entries(LOU_AC)) pixTex(scene, 'lou_ac_' + pose, N, N, put => {
    const g = []; for (let y = 0; y < N; y++) g.push(Array(N).fill(null));
    const set = (x, y, c) => { if (x >= 0 && y >= 0 && x < N && y < N) g[y][x] = c; };
    const sh = (Rm, v, x, y) => { const f = Math.max(0, Math.min(Rm.length - 1, v * (Rm.length - 1))), i = Math.floor(f); return Rm[Math.min(Rm.length - 1, i + ((f - i) * 16 > bay(x, y) ? 1 : 0))]; };
    const rnd = rng(31);
    const limb = (A, rad, ramp, end) => { for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const X = x + 0.5 - OX, Y = y + 0.5 - OY, d = Math.min(segD(X, Y, A[0], A[1]), segD(X, Y, A[1], A[2])); if (d < rad) set(x, y, sh(ramp, 0.74 - d * 0.1, x, y)); if (end && Math.hypot(X - A[2][0], Y - A[2][1]) < end[0]) set(x, y, end[1](X, Y)); } };
    // legs first (behind the skirt): skin, with a red shoe at the end
    for (const A of P.l) limb(A, 2.0, SK, [2.7, (X, Y) => Y < A[2][1] - 0.5 ? RD[3] : RD[2]]);
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
      const X = x + 0.5 - OX, Y = y + 0.5 - OY;
      // the dress (a little shorter and flared out when she's flying, so the legs read)
      const flare = P.open ? 1.25 : 1, hem = P.open ? 69 : 74;
      const hw = Y < 28 ? -1 : Y < 42 ? 9.5 - (Y - 28) * 0.18 : Y < hem ? 7 + (Y - 42) * 0.25 * flare : -1;
      if (hw > 0 && Math.abs(X - 22) < hw) { let c = sh(GD, 0.72 - (X - 22) / hw * 0.3 - (Y > 42 ? Math.abs(Math.sin((X - 22) * 0.9 + Y * 0.05)) * 0.25 : 0), x, y); if (rnd() < 0.05) c = GD[4]; if (Y > 41 && Y < 44) c = Y < 42.5 ? RD[3] : RD[2]; if (Y > hem - 2) c = GD[1]; set(x, y, c); }
      if (Math.abs(X - 23) < 2.5 && Y > 22 && Y < 29) set(x, y, sh(SK, 0.55, x, y));
      if (Math.hypot((X - 23) / 7, (Y - 16) / 8) <= 1) set(x, y, sh(SK, 0.78 - (X - 18) * 0.03 - (Y - 10) * 0.01, x, y));
      const hair = (Math.hypot((X - 22) / 10.5, (Y - 13) / 10) <= 1 && (Y < 11.5 || X < 16.5 || X > 29.5 || Y < 9 + Math.abs(X - 26) * 0.25)) || (Y > 19 && Y < 25 && (Math.abs(X - 13.5) < 3 || Math.abs(X - 31.5) < 2.5));
      if (hair) set(x, y, Math.hypot(X - 17, Y - 7) < 2.2 ? HR[3] : sh(HR, 0.75 - (X - 12) * 0.03 - (Y - 3) * 0.015, x, y));
    }
    // arms over the dress, with hands and the little gold sleeves
    for (const A of P.a) { limb(A, 1.7, SK, [2.3, () => SK[2]]); for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const X = x + 0.5 - OX, Y = y + 0.5 - OY; if (segD(X, Y, A[0], A[1]) < 2.4 && Math.hypot(X - A[0][0], Y - A[0][1]) < 4) set(x, y, GD[2]); } }
    // the face: eyes shut tight with effort in the star, a big open grin when she lands and throws
    const F = (x, y, c) => set(x + OX, y + OY, c);
    if (pose === 'star' || pose === 'lunge') { F(18, 16, INK); F(19, 15, INK); F(20, 16, INK); F(25, 16, INK); F(26, 15, INK); F(27, 16, INK); }
    else { F(19, 15, INK); F(19, 16, INK); F(18, 14, INK); F(26, 15, INK); F(26, 16, INK); F(27, 14, INK); }
    F(18, 19, 0xff8a8a); F(28, 19, 0xff8a8a);
    for (const x of [22, 23, 24]) F(x, 21, RD[2]); if (pose !== 'star') { F(22, 22, RD[1]); F(23, 22, 0x5a0e1a); F(24, 22, RD[1]); }
    F(15, 20, GD[3]); F(15, 21, GD[2]);
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
      if (g[y][x] != null) { put(x, y, g[y][x]); continue; }
      if ([[1, 0], [-1, 0], [0, 1], [0, -1]].some(([dx, dy]) => g[y + dy] && g[y + dy][x + dx] != null)) put(x, y, INK);
    }
  });
}
function makeLouiseTextures(scene) {
  makeLouiseAcro(scene);
  if (scene.textures.exists('lou_idle')) return;
  const Wd = 44, Ht = 96, INK = 0x1a1020;
  const SK = [0xa8604a, 0xd88a6a, 0xf4b490, 0xffd8bc], HR = [0x5a0e1a, 0x9a1a2a, 0xd83a3a, 0xff7a6a], GD = [0x7a4a0a, 0xb8781a, 0xe8b030, 0xffe070, 0xfffad0], RD = [0x5a0e1a, 0x9a1a2a, 0xd83a2a, 0xff6a5a];
  const segD = (x, y, a, b) => { const dx = b[0] - a[0], dy = b[1] - a[1], t = Math.max(0, Math.min(1, ((x - a[0]) * dx + (y - a[1]) * dy) / (dx * dx + dy * dy))); return Math.hypot(x - a[0] - t * dx, y - a[1] - t * dy); };
  const ARMS = {
    idle: [[[13, 30], [9, 41], [15, 47]], [[31, 30], [37, 39], [42, 35]]],
    cheer: [[[13, 30], [7, 18], [10, 5]], [[31, 30], [37, 18], [34, 5]]],
    wink: [[[13, 30], [9, 41], [15, 47]], [[31, 30], [38, 36], [33, 25]]],
    dance0: [[[13, 30], [6, 20], [9, 8]], [[31, 30], [37, 38], [29, 43]]],      // (v3.145) she dances: one arm up, one on her hip...
    dance1: [[[13, 30], [7, 38], [15, 43]], [[31, 30], [38, 20], [35, 8]]]      // ...and swap
  };
  for (const pose of ['idle', 'cheer', 'wink', 'dance0', 'dance1']) pixTex(scene, 'lou_' + pose, Wd, Ht, put => {
    const g = []; for (let y = 0; y < Ht; y++) g.push(Array(Wd).fill(null));
    const set = (x, y, c) => { if (x >= 0 && y >= 0 && x < Wd && y < Ht) g[y][x] = c; };
    const sh = (R, v, x, y) => { const f = Math.max(0, Math.min(R.length - 1, v * (R.length - 1))), i = Math.floor(f); return R[Math.min(R.length - 1, i + ((f - i) * 16 > bay(x, y) ? 1 : 0))]; };
    const rnd = rng(31);
    for (let y = 0; y < Ht; y++) for (let x = 0; x < Wd; x++) {
      const X = x + 0.5, Y = y + 0.5;
      // legs and shoes
      for (const lx of [19, 25]) { if (Math.abs(X - lx) < 1.8 && Y > 70 && Y < 89) set(x, y, sh(SK, 0.7 - (X - lx + 2) * 0.05, x, y)); if (Math.abs(X - lx - 0.5) < 2.6 && Y >= 89 && Y < 93) set(x, y, Y < 90 ? RD[3] : RD[2]); }
      // the dress: bodice to a nipped waist, then a flared skirt to the knee; gold, sparkling
      const hw = Y < 28 ? -1 : Y < 42 ? 9.5 - (Y - 28) * 0.18 : Y < 74 ? 7 + (Y - 42) * 0.25 : -1;
      if (hw > 0 && Math.abs(X - 22) < hw) { let c = sh(GD, 0.72 - (X - 22) / hw * 0.3 - (Y > 42 ? Math.abs(Math.sin((X - 22) * 0.9 + Y * 0.05)) * 0.25 : 0), x, y); if (rnd() < 0.05) c = GD[4]; if (Y > 41 && Y < 44) c = Y < 42.5 ? RD[3] : RD[2]; if (Y > 72) c = GD[1]; set(x, y, c); }
      // the neck and the face
      if (Math.abs(X - 23) < 2.5 && Y > 22 && Y < 29) set(x, y, sh(SK, 0.55, x, y));
      if (Math.hypot((X - 23) / 7, (Y - 16) / 8) <= 1) set(x, y, sh(SK, 0.78 - (X - 18) * 0.03 - (Y - 10) * 0.01, x, y));
      // the hair: a glossy red bob with a curl over the brow
      const hair = (Math.hypot((X - 22) / 10.5, (Y - 13) / 10) <= 1 && (Y < 11.5 || X < 16.5 || X > 29.5 || Y < 9 + Math.abs(X - 26) * 0.25)) || (Y > 19 && Y < 25 && (Math.abs(X - 13.5) < 3 || Math.abs(X - 31.5) < 2.5));
      if (hair) set(x, y, Math.hypot(X - 17, Y - 7) < 2.2 ? HR[3] : sh(HR, 0.75 - (X - 12) * 0.03 - (Y - 3) * 0.015, x, y));
    }
    // the arms, in the pose
    for (const A of ARMS[pose]) for (let y = 0; y < Ht; y++) for (let x = 0; x < Wd; x++) {
      const d = Math.min(segD(x + 0.5, y + 0.5, A[0], A[1]), segD(x + 0.5, y + 0.5, A[1], A[2]));
      if (d < 1.7) set(x, y, sh(SK, 0.72 - d * 0.12, x, y));
      if (Math.hypot(x + 0.5 - A[2][0], y + 0.5 - A[2][1]) < 2.3) set(x, y, SK[2]);
      if (d < 2.4 && segD(x + 0.5, y + 0.5, A[0], A[1]) < 2.4 && Math.hypot(x + 0.5 - A[0][0], y + 0.5 - A[0][1]) < 4) set(x, y, GD[2]);   // the dress's little sleeve
    }
    // the face: eyes (or a wink), lashes, blush, red lips, a gold earring
    set(19, 15, INK); set(19, 16, INK); set(18, 14, INK);
    if (pose === 'wink') { set(26, 16, INK); set(27, 16, INK); set(25, 16, INK); } else { set(26, 15, INK); set(26, 16, INK); set(27, 14, INK); }
    set(18, 19, 0xff8a8a); set(28, 19, 0xff8a8a);
    for (const [x, y] of [[22, 21], [23, 21], [24, 21]]) set(x, y, RD[2]); if (pose === 'cheer') { set(22, 22, RD[1]); set(23, 22, 0x5a0e1a); set(24, 22, RD[1]); }
    set(15, 20, GD[3]); set(15, 21, GD[2]);
    // ink outline round the lot, then put it down
    for (let y = 0; y < Ht; y++) for (let x = 0; x < Wd; x++) {
      if (g[y][x] != null) { put(x, y, g[y][x]); continue; }
      if ([[1, 0], [-1, 0], [0, 1], [0, -1]].some(([dx, dy]) => g[y + dy] && g[y + dy][x + dx] != null)) put(x, y, INK);
    }
  });
}
