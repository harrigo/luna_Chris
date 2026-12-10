// =====================================================================================================================
//  bike.js - RIDES: power-ups Chris climbs onto (v3.263 / v3.264)
//  ------------------------------------------------------------------------------------------------------------------
//  Timed power-ups (BUFFS.bike / jetski / uni in levels.js). Each one is a vehicle drawn round Chris in screen space
//  every frame, pivoting on its contact point (back tyre / stern / the wheel) for wheelies and wobbles. Chris's rig is
//  fed a "standing still" copy of the player so his body sits still, then his legs are bent to the footrests (or
//  pumped round with the pedals). One art pixel = one world unit, like everything.
//    THE CHEDDAR CHOPPER (bike, the Great Grater and on) - a red chopper, cheese-wedge tank, spatula sissy bar,
//      cheese-wheel tyres. x1.8 speed. Small rats under the wheels are FLATTENED (front down) or BONKED (front up).
//    THE FONDUE JET-SKI (jetski, the sea planet only) - a red hull with a bubbling fondue-pot cowl and a fondue-fork
//      for handlebars. It rides the surface of the sea (the waves are its floor), launches off the storm swell, jumps
//      clean over ironclads, throws a rooster tail of spray, and a big landing is a BELLY-FLOP that blasts what's near.
//      Anything near the surface it hits is knocked flying.
//    THE PIZZA-CUTTER UNICYCLE (uni, the Fondue Fountain only) - one huge chrome pizza-cutter wheel with Chris on a
//      tall red handle, pedalling, wobbling to keep his balance. It SLICES rats clean in half (bigger ones too).
//  Hold DOWN: wheelie / nose up / lean back (points every second). A hit costs no heart: he WIPES OUT and the ride
//  blows up. Gun and jetpack still work. On each ride's home level one always drops in at the start and for the boss.
//  Hooks in main.js: bikeInit (create), startBuff / endBuff, hurt (bikeCrash), updatePlayer (speed, DOWN, no swimming
//  on the jet-ski), floorAt (the sea is the jet-ski's floor), update (bikeUpdate), render (bikeRigP + bikeRender),
//  reapEnemies (e.bikeKill: its own corpse).
// =====================================================================================================================
const BIKE = {        // (the chopper's frame layout, used by its art)
  k: 1.7, base: 71, axle: 18, texW: 118, texH: 74, texRX: 23
};
// per ride: speed/grip multipliers, the held tilt, where the pivot is (along from Chris), the art and its pivot pixel,
// wheels [along from Chris, height of the axle, radius, texture], how high his feet line sits, the footrests, what he
// can run over (base hp), and how they die
const RIDE = {
  bike:   { speed: 1.8, grip: 0.38, tilt: 0.5, pivX: -25, tex: 'bk_frame', ox: 23.5, oy: 74, wheels: [[-25, 18, 18, 'bk_wheel'], [46, 18, 18, 'bk_wheel']],
            seat: 17, feet: [[13, -6], [9, -7]], ramHp: 8, kill: 'run', ram: 70, maxA: 0.7, name: 'CHOPPER' },
  jetski: { speed: 1.9, grip: 0.6, tilt: 0.35, pivX: -34, tex: 'js_back', front: 'js_hull', ox: 3.5, oy: 24, wheels: [],
            seat: -6, feet: [[12, -12], [8, -12]], ramHp: 8, kill: 'splash', ram: 60, maxA: 0.6, name: 'JET-SKI' },
  uni:    { speed: 1.5, grip: 0.5, tilt: 0.25, pivX: 0, tex: 'uc_frame', ox: 15.5, oy: 58, wheels: [[0, 20, 20, 'uc_wheel']],
            seat: 33, pedals: 40, crank: 5, ramHp: 12, kill: 'slice', ram: 50, maxA: 0.4, name: 'UNICYCLE' },
  bessie: { speed: 2.05, grip: 0.5, tilt: 0.45, pivX: -20, tex: 'bs_body', front: 'bs_bubble', ox: 18.5, oy: 50, wheels: [], gallop: [[-20, 18], [20, 18]],
            seat: 21, feet: [[6, -3], [2, -4]], ramHp: 12, kill: 'trample', ram: 40, maxA: 0.55, name: 'BESSIE' }
};
const BESSIE_RARE = 0.08;   // the chance a power-up drop is the Bessie Stampede instead (at most once a level)
const RIDE_HOME = { 5: 'bike', 7: 'jetski', 5.5: 'uni' };   // where one always drops in
function makeBikeArt(scene) {
  if (madeTex(scene, 'bk_frame')) return;
  const RED = [0xff6a5a, 0xd8302a, 0x8a1a18], CHROME = [0xffffff, 0xc8d0de, 0x6a7488], IRON = [0x6a7080, 0x3a3e4c, 0x1e2028];
  const CHEESE = [0xfff0a0, 0xffd23f, 0xd09a10], LEATHER = [0x5a4038, 0x3a2620, 0x1e1210];
  const W = BIKE.texW, H = BIKE.texH, G = H - 1, rx = BIKE.texRX, fx = rx + BIKE.base, ay = G - BIKE.axle, k0 = BIKE.k;
  // THE FRAME (no wheels - they're separate and spin). Faces right; the ground is the bottom row. Laid out at a base
  // size, then every offset is multiplied by k (rounded to whole pixels) so the bike can be sized to Chris.
  const k = BIKE.k, K = n => Math.round(n * k), P = (x, y) => [rx + K(x), ay - K(y)];
  pixSprite(scene, 'bk_frame', W, H, a => {
    const hb = BIKE.base / k;                                                              // the front axle, in base units
    a.poly([[0, ay - K(1)], [K(2), ay - K(4)], P(17, 1), P(17, -2), [K(2), ay + K(1)]], CHROME);   // the exhaust pipes, out the back
    a.line([[K(2), ay - K(3)], P(15, 0)], 0xffffff);
    a.ell(K(1.5), ay - K(1), K(2), K(3), IRON);                                           // fishtail
    a.line([P(0, 0), P(13, 3)], CHROME[1], 3);                                            // swing arm
    a.rrect(rx + K(9), ay - K(8), rx + K(23), ay + K(2), 3, IRON);                        // the engine block, with fins
    for (let x = 11; x <= 21; x += 3) a.line([P(x, 7), P(x, -1)], IRON[2]);
    a.ell(rx + K(18), ay - K(1), K(3.5), K(3.5), CHROME); a.ell(rx + K(18), ay - K(1), 1, 1, IRON[1]);   // the chrome cover
    a.line([P(17, 9), P(hb - 13, 15)], RED[1], 4);                                         // the top tube to the steering head
    a.line([P(hb - 13, 14), P(22, 0)], RED[1], 4);                                         // the down tube
    a.line([P(17, 10), P(hb - 14, 16)], RED[0]);
    a.rrect(rx - K(10), ay - K(14), rx + K(8), ay - K(10), 2, RED);                        // the rear fender, over the back tyre
    a.line([P(-9, 14), P(7, 14)], RED[0]);
    a.rect(rx - K(10), ay - K(13), rx - K(10) + 1, ay - K(11), 0xff3a2a);                  // tail light
    a.line([P(6, 10), P(1, 23)], CHROME[1], 2);                                            // the sissy bar... is a spatula
    a.rrect(rx - K(3), ay - K(29), rx + K(5), ay - K(22), 2, CHROME);
    for (const x of [-1, 1, 3]) a.line([P(x, 28), P(x, 24)], CHROME[2]);
    a.rrect(rx + K(7), ay - K(13), rx + K(21), ay - K(8), 3, LEATHER);                     // the seat
    a.line([P(8, 13), P(19, 13)], LEATHER[0]);
    a.poly([P(20, 8), P(32, 9), P(30, 16), P(22, 17)], CHEESE);                           // the petrol tank: a wedge of cheese
    for (const [x, y, r] of [[23, 12, 1.6], [27, 14, 1.2], [29, 11, 1.4], [25, 9.5, 1]]) a.ell(rx + K(x), ay - K(y), r * k, r * k, CHEESE[2]);
    a.line([P(23, 16), P(29, 15)], 0xfff8d0);
    a.line([P(hb - 13, 15), P(hb, 0)], CHROME[1], 3);                                      // the long raked fork
    a.line([P(hb - 12, 15), P(hb + 0.7, 1)], CHROME[0]);
    a.line([P(hb - 13, 16), P(hb - 16, 26), P(hb - 20, 27)], CHROME[1], 2);                // ape-hanger bars
    a.rect(rx + K(hb - 23), ay - K(28), rx + K(hb - 19), ay - K(26), 0x1e1210);            // grip
    a.ell(rx + K(hb - 8), ay - K(12), K(3.5), K(3.5), CHROME); a.ell(rx + K(hb - 7), ay - K(12), K(2), K(2.5), [0xffffff, 0xfff6a0, 0xffd23f]);   // headlight
    a.rrect(rx + K(hb - 7), ay - K(14), rx + K(hb + 7), ay - K(11), 2, RED);              // the front fender
    a.line([P(hb - 6, 14), P(hb + 6, 14)], RED[0]);
    a.rrect(rx + K(20), ay - K(3), rx + K(25), ay - K(1), 1, CHROME);                      // footboard
  });
  // A TYRE: a black rubber ring with chunky tread round a cheese-wheel hub (with holes, so you can see it spin)
  const D = BIKE.axle * 2 + 2, c = D / 2;
  pixSprite(scene, 'bk_wheel', D, D, a => {
    a.ell(c, c, BIKE.axle, BIKE.axle, [0x6a6a7a, 0x3a3a46, 0x1e1e26]);
    for (let q = 0; q < 16; q++) { const an = q / 16 * TAU; a.px(Math.round(c - 0.5 + Math.cos(an) * (BIKE.axle - 0.5)), Math.round(c - 0.5 + Math.sin(an) * (BIKE.axle - 0.5)), 0x16161c); a.px(Math.round(c - 0.5 + Math.cos(an + 0.2) * (BIKE.axle - 2.5)), Math.round(c - 0.5 + Math.sin(an + 0.2) * (BIKE.axle - 2.5)), 0x8a8a9c); }
    a.ell(c, c, BIKE.axle - 5, BIKE.axle - 5, [0xc8d0de, 0x9aa4b4, 0x5a6272]);   // a chrome rim
    a.ell(c, c, BIKE.axle - 6, BIKE.axle - 6, [0xff7a6a, 0xd0301a, 0x8a1a10]);              // red wax rind
    a.ell(c, c, BIKE.axle - 7, BIKE.axle - 7, CHEESE);
    for (const [dx, dy, r] of [[-4, -3, 2], [4, -4, 1.5], [3, 4, 2], [-4, 4, 1.5], [0, -6, 1]]) a.ell(c + dx, c + dy, r, r, CHEESE[2]);
    a.ell(c, c, 2, 2, CHROME);
  });
  // the pick-up: a little chopper
  pixSprite(scene, 'pu_bike', 26, 18, a => {
    for (const x of [6, 20]) { a.ell(x, 12, 5, 5, [0x4a4a58, 0x2a2a34, 0x16161c]); a.ell(x, 12, 2.5, 2.5, CHEESE); }
    a.line([[6, 12], [12, 10], [20, 12]], CHROME[1]);
    a.line([[8, 7], [16, 6]], RED[1], 2); a.poly([[11, 8], [18, 8], [17, 4], [12, 4]], CHEESE);
    a.rect(4, 6, 10, 7, LEATHER[1]); a.line([[16, 5], [20, 12]], CHROME[1]); a.line([[16, 5], [14, 1], [12, 1]], CHROME[1]);
    a.ell(19, 6, 1.5, 1.5, 0xfff6a0);
  });
}


function makeRideArt(scene) {
  if (madeTex(scene, 'js_hull')) return;
  const RED = [0xff6a5a, 0xd8302a, 0x8a1a18], CHROME = [0xffffff, 0xc8d0de, 0x6a7488], CHEESE = [0xfff0a0, 0xffd23f, 0xd09a10];
  const POT = [0xb87a4a, 0x8a5030, 0x4e2a18], LEATHER = [0x5a4038, 0x3a2620, 0x1e1210], WL0 = 24;
  // THE FONDUE JET-SKI (faces right; its waterline is row 24): BACK layer = the seat, the fondue-pot cowl, the fork
  pixSprite(scene, 'js_back', 96, 40, a => {
    a.rrect(14, 6, 44, 12, 3, LEATHER); a.line([[16, 6], [42, 6]], LEATHER[0]);                       // the saddle
    a.ell(62, 10, 11, 6, POT); a.ell(62, 6, 10, 3, CHEESE);                                             // the fondue pot cowl, full and bubbling
    for (const [x, y] of [[57, 5], [63, 4], [67, 6]]) a.px(x, y, 0xfff8d0);
    a.line([[60, 6], [57, 0], [55, 0]], CHROME[1], 2); a.line([[62, 6], [62, 0]], CHROME[1]);           // the fondue fork: its prongs are the handlebars
    a.rect(52, 0, 56, 1, 0x1e1210);
  });
  // ...FRONT layer: the hull's side (in front of his legs), red with a cheese-yellow stripe, a rubber bumper, a jet
  pixSprite(scene, 'js_hull', 96, 40, a => {
    a.poly([[2, 12], [70, 12], [94, 18], [86, 27], [60, 32], [8, 32], [2, 26]], RED);
    a.line([[4, 12], [70, 12], [92, 18]], RED[0]);
    a.poly([[6, 17], [74, 17], [88, 21], [74, 22], [6, 22]], CHEESE);                                  // the cheese stripe
    for (const x of [20, 34, 48, 62]) a.ell(x, 19.5, 1.3, 1.3, CHEESE[2]);
    a.rect(2, 24, 66, 26, 0x2a2a34); a.line([[66, 25], [84, 26]], 0x2a2a34, 2);                          // the rubber rub-strake
    a.rrect(0, 26, 6, 30, 1, CHROME);                                                                   // the jet nozzle
    a.ell(84, 16, 2.5, 2, [0xffffff, 0xfff6a0, 0xffd23f]);                                              // a little headlight
  });
  // THE PIZZA-CUTTER UNICYCLE: a chrome cutter wheel (bevelled edge, red hub, bolts so you see it spin)...
  pixSprite(scene, 'uc_wheel', 42, 42, a => {
    a.ell(21, 21, 20, 20, [0xffffff, 0xd8e0ec, 0x7a8498]);
    a.ell(21, 21, 16, 16, [0xe8eef8, 0xaab4c4, 0x5a6478]);
    a.line([[8, 12], [12, 7]], 0xffffff); a.line([[29, 35], [34, 30]], 0x5a6478);                     // glints on the blade
    a.ell(21, 21, 5, 5, RED); a.ell(21, 21, 2, 2, CHROME);
    for (let q = 0; q < 4; q++) { const an = q / 4 * TAU + 0.4; a.ell(Math.round(21 + Math.cos(an) * 10), Math.round(21 + Math.sin(an) * 10), 1.2, 1.2, 0x4a5262); }
    a.ell(31, 13, 2, 1.5, 0xffd23f); a.px(12, 29, 0xffd23f); a.px(13, 30, 0xffd23f);                  // cheese stuck to it
  });
  // ...its fork and tall red handle with a saddle on top (the ground is the bottom row, the hub 20 up)
  pixSprite(scene, 'uc_frame', 32, 58, a => {
    const hub = 57 - 20;
    a.line([[12, hub], [12, 14]], CHROME[1], 2); a.line([[19, hub], [19, 14]], CHROME[1], 2);          // the fork's two prongs
    a.line([[11, hub], [11, 15]], CHROME[0]);
    a.rrect(10, 12, 21, 16, 1, CHROME);                                                                 // the crown
    a.rrect(12, 4, 19, 13, 2, RED); a.line([[13, 5], [13, 12]], RED[0]);                                // the handle (the post)
    a.rrect(5, 0, 26, 4, 2, LEATHER); a.line([[7, 0], [24, 0]], LEATHER[0]);                            // the saddle
    a.ell(15.5, 17, 2.5, 2.5, CHROME);                                                                  // the crank's axle
  });
  // BESSIE, redrawn bigger for riding (same look as her portrait: cream with black patches, pink nose and udder, little
  // horns, a space bubble round her head). No legs: they're separate and gallop. Faces right; hips on row 32.
  const COW = [0xffffff, 0xf4f0e6, 0xc8c0b0], PINKC = [0xffc0d0, 0xf0a0b8, 0xc07088], HORN = [0xf0e8c0, 0xc8c090, 0x8a8458];
  const cowBody = (key, spots, tint) => pixSprite(scene, key, 92, 40, a => {
    a.line([[8, 13], [2, 6]], COW[2], 2); a.ell(2, 5, 2, 2, 0x2a2a34);                                    // tail and its tuft
    a.rrect(6, 8, 68, 34, 11, tint || COW);                                                              // the body
    for (const [x, y, rx, ry] of spots) a.ell(x, y, rx, ry, [0x3a3a48, 0x24242e, 0x14141c]);
    a.ell(40, 34, 6, 3, PINKC);                                                                           // udder
    a.rrect(62, 12, 74, 26, 4, tint || COW);                                                             // the neck
    a.poly([[70, 3], [72, 0], [74, 4]], HORN); a.poly([[82, 3], [85, 0], [86, 4]], HORN);                  // horns
    a.ell(66, 8, 4, 2, COW[1]);                                                                           // ear
    a.rrect(68, 4, 90, 26, 7, tint || COW);                                                              // the head
    a.ell(82, 22, 7, 5, PINKC); a.px(80, 22, 0x8a4050); a.px(85, 22, 0x8a4050);                          // the nose
    a.ell(75, 12, 2, 2.5, 0x1a1020); a.px(75, 11, 0xffffff); a.line([[72, 8], [77, 9]], 0x1a1020);        // a determined eye
    a.ell(74, 15, 3, 2, spots.length > 3 ? [0x3a3a48, 0x24242e, 0x14141c] : (tint || COW));
  });
  cowBody('bs_body', [[22, 18, 8, 6], [44, 26, 6, 5], [54, 14, 6, 4], [14, 28, 4, 3]]);
  cowBody('bs_cowA', [[28, 16, 9, 7], [50, 26, 7, 5], [12, 26, 4, 4]], [0xe8b888, 0xc08a5a, 0x7a5030]);   // the herd: brown,
  cowBody('bs_cowB', [[20, 22, 10, 8], [46, 16, 8, 6], [60, 28, 4, 3], [34, 30, 4, 3]]);                  // black and white,
  cowBody('bs_cowC', [[24, 14, 5, 4], [48, 24, 5, 4]], [0xf8e8d0, 0xe0c8a8, 0xa88a68]);                   // and dun
  { // her space bubble (see-through: drawn on its own, with real alpha)
    const W = 92, H = 40, t = scene.textures.createCanvas('bs_bubble', W, H), c = t.getContext(), img = c.createImageData(W, H), D = img.data, cx = 79, cy = 15, r = 14.5;
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      const d = Math.hypot(x + 0.5 - cx, y + 0.5 - cy); if (d > r) continue;
      const i = (y * W + x) * 4, rim = d > r - 1.2, hi = d > r - 4 && d < r - 2 && x < cx - 3 && y < cy - 3;
      D[i] = rim ? 0x9f : 0xd8; D[i + 1] = rim ? 0xd8 : 0xf4; D[i + 2] = 0xff; D[i + 3] = rim ? 230 : hi ? 200 : 60;
      if (hi) { D[i] = D[i + 1] = D[i + 2] = 255; }
    }
    c.putImageData(img, 0, 0); t.refresh();
  }
  pixArt(scene, 'bs_leg', { c: 0xf4f0e6, s: 0xc8c0b0, k: 0x24242e }, ['cccccs', 'cccccs', 'cccccs', 'cccccs', 'cccccs', 'cccccs', 'cccccs', 'cccccs', 'cccccs', 'cccccs', 'cccccs', 'cccccs', 'cccccs', 'cccccs', 'cccccs', 'kkkkkk', 'kkkkkk', 'kkkkkk']);
  pixArt(scene, 'bs_legB', { c: 0xc08a5a, s: 0x7a5030, k: 0x24242e }, ['cccccs', 'cccccs', 'cccccs', 'cccccs', 'cccccs', 'cccccs', 'cccccs', 'cccccs', 'cccccs', 'cccccs', 'cccccs', 'cccccs', 'cccccs', 'cccccs', 'cccccs', 'kkkkkk', 'kkkkkk', 'kkkkkk']);
  pixSprite(scene, 'pu_bessie', 24, 20, a => {
    a.rrect(1, 5, 16, 14, 4, COW); a.ell(6, 8, 3, 2, 0x24242e); a.ell(12, 12, 2, 2, 0x24242e);
    a.rrect(15, 2, 23, 11, 3, COW); a.ell(20, 9, 3, 2, PINKC); a.px(17, 5, 0x1a1020);
    for (const x of [3, 7, 11, 14]) a.rect(x, 14, x + 1, 18, x % 2 ? COW[2] : COW[1]);
  });
  pixSprite(scene, 'uc_pedal', 8, 4, a => { a.rect(0, 0, 7, 3, 0x2a2a34); a.line([[1, 0], [6, 0]], 0x6a6a7a); });
  pixSprite(scene, 'pu_jetski', 26, 16, a => {
    a.poly([[1, 6], [18, 6], [25, 9], [21, 13], [3, 13]], RED); a.rect(3, 8, 20, 9, CHEESE[1]); a.rrect(5, 3, 13, 6, 1, LEATHER); a.ell(17, 5, 3, 2, POT); a.line([[16, 4], [15, 0]], CHROME[1]);
    for (const x of [2, 7, 12]) a.px(x, 15, 0x9fe8ff);
  });
  pixSprite(scene, 'pu_uni', 18, 24, a => {
    a.ell(9, 16, 7, 7, [0xffffff, 0xd8e0ec, 0x7a8498]); a.ell(9, 16, 2, 2, RED);
    a.line([[6, 16], [6, 5]], CHROME[1]); a.line([[12, 16], [12, 5]], CHROME[1]); a.rect(7, 2, 11, 5, RED[1]); a.rrect(4, 0, 14, 2, 1, LEATHER);
  });
}

if (typeof Sound !== 'undefined' && Sound.addSfx) Sound.addSfx({
  bkput: A => { const k = Math.min(1, (window.bikeRpm || 0) / 500), j = window.bikeKind === 'jetski' ? 1.6 : window.bikeKind === 'uni' ? 0 : 1; if (!j) return;
    A.tone({ type: 'square', f: (52 + 70 * k) * j, f2: (40 + 50 * k) * j, dur: 0.05, vol: 0.07 }); A.tone({ type: 'pulse', duty: 0.125, f: (104 + 140 * k) * j, dur: 0.03, vol: 0.03 }); },
  bkrev: A => { const t = A.now(); A.tone({ type: 'square', f: 60, f2: 220, dur: 0.32, vol: 0.12, t }); A.tone({ type: 'sawtooth', f: 62, f2: 230, dur: 0.32, vol: 0.06, t }); A.tone({ type: 'square', f: 220, f2: 140, dur: 0.3, vol: 0.09, t: t + 0.32 }); A.noise({ f1: 300, f2: 900, dur: 0.5, vol: 0.12 }); },
  bkpop: A => { const t = A.now(); A.tone({ type: 'square', f: 90, f2: 260, dur: 0.18, vol: 0.12, t }); A.noise({ f1: 400, f2: 1400, dur: 0.2, vol: 0.1 }); },
  bksplat: A => { const t = A.now(); A.noise({ f1: 1800, f2: 200, dur: 0.22, vol: 0.4, q: 1.5 }); A.tone({ type: 'triangle', f: 160, f2: 50, dur: 0.18, vol: 0.4, t }); A.tone({ type: 'square', f: 900, f2: 300, dur: 0.06, vol: 0.06, t }); },
  bkbonk: A => { const t = A.now(); A.tone({ type: 'square', f: 300, f2: 1200, dur: 0.16, vol: 0.12, t }); A.tone({ type: 'triangle', f: 140, f2: 60, dur: 0.15, vol: 0.4, t }); A.noise({ ft: 'highpass', f1: 3000, dur: 0.05, vol: 0.1 }); },
  bkslice: A => { const t = A.now(); A.tone({ type: 'square', f: 2400, f2: 900, dur: 0.12, vol: 0.08, t }); A.tone({ type: 'pulse', duty: 0.125, f: 3200, f2: 3600, dur: 0.18, vol: 0.05, t: t + 0.03 }); A.noise({ ft: 'highpass', f1: 5000, dur: 0.12, vol: 0.12 }); A.tone({ type: 'triangle', f: 180, f2: 70, dur: 0.12, vol: 0.3, t }); },
  bksqueak: A => { const t = A.now(); A.tone({ type: 'pulse', duty: 0.25, f: 1400, f2: 1700, dur: 0.05, vol: 0.035, t }); A.tone({ type: 'pulse', duty: 0.25, f: 1700, f2: 1300, dur: 0.05, vol: 0.03, t: t + 0.06 }); },
  bkhoof: A => { const t = A.now(); A.tone({ type: 'triangle', f: 90 + Math.random() * 30, f2: 45, dur: 0.06, vol: 0.22, t }); A.noise({ f1: 500, f2: 200, dur: 0.04, vol: 0.08 }); },
  bkspray: A => A.noise({ ft: 'highpass', f1: 2000, f2: 3500, dur: 0.09, vol: 0.05 })
});

const BikeMixin = {
  bikeInit() {
    this.bk = null; window.bikeRpm = 0; this.herd = []; this.bessieHad = false;
    const k = RIDE_HOME[this.levelId];
    if (k && !this.training && !this.camp) this.time.delayedCall(4500, () => this.bikeDrop(0, k));   // a ride falls in to start with on its home planet
  },
  rideK() { return this.bk ? RIDE[this.bk.kind] : null; },

  // a ride pick-up falls in, just ahead of Chris (on the sea it bobs on the surface)
  bikeDrop(tries, kind) {
    const P = this.pl; kind = kind || RIDE_HOME[this.levelId] || 'bike';
    if (this.pickups.some(p => p.bk === kind)) return;
    if (this.state !== 'play' || P.buff || this.pickups.some(p => p.kind === 'buff' && !p.hover)) {     // busy (the hovering CHEESE TIME brie doesn't count): try again in a bit
      if ((tries || 0) < 6 && this.state !== 'rescue' && this.state !== 'gameover') this.time.delayedCall(3000, () => this.bikeDrop((tries || 0) + 1, kind));
      return;
    }
    const B = BUFFS[kind], im = this.add.image(0, 0, B.tex).setDepth(6); bakedGlow(im, B.col, 3, 8);
    const pk = { kind: 'buff', bk: kind, theta: wrap(P.theta + (P.facing || 1) * 70 / R), h: 260, vh: 0, life: 16, spr: im };
    if (kind === 'jetski') { pk.hover = WL + 26; pk.life = 30; }
    this.pickups.push(pk);
  },

  bikeMount(kind) {
    makeBikeArt(this); makeRideArt(this);
    if (this.bk) this.bikeParts(false);
    const P = this.pl, V = RIDE[kind];
    this.bk = { kind, a: 0, av: 6, wa: 0, air: false, land: 0, wt: 0, put: 0, smoke: 0, spark: 0, prevSpd: Math.abs(P.vx || 0), prevVx: P.vx || 0, ramCd: 0, hold: false, wob: Math.random() * 6, airT: 0,
      frame: this.add.image(0, 0, V.tex).setDepth(6.95), front: V.front ? this.add.image(0, 0, V.front).setDepth(7.06) : null,
      wheels: V.wheels.map((w, i) => this.add.image(0, 0, w[3]).setDepth(i ? 7.05 : 6.94)),
      pedals: V.pedals ? [this.add.image(0, 0, 'uc_pedal').setDepth(6.93), this.add.image(0, 0, 'uc_pedal').setDepth(7.07)] : [],
      legs: V.gallop ? [6.9, 6.9, 6.97, 6.97].map((dp, i) => this.add.image(0, 0, 'bs_leg').setOrigin(0.5, 0).setDepth(dp).setTint(i < 2 ? 0xb8b0a8 : 0xffffff)) : [], ph: 0, moo: 0.8, herdT: 0, hoof: 0 };
    if (kind === 'bessie') { this.herd = this.herd || []; for (let i = 0; i < 4; i++) this.herdCow(i * 0.12); Sound.sfx('moo'); this.cameras.main.flash(200, 255, 255, 255); this.cameras.main.shake(300, 0.01); }
    window.bikeKind = kind;
    if (kind === 'jetski') {                                     // from under the sea: he rockets up out of it on the thing
      const surf = WL + this.waveAt(P.theta);
      if (P.h < surf) { P.h = surf; P.vh = 520; if (this.bigSplash) this.bigSplash(P.theta, 1, false, P.vx); } else P.vh = Math.max(P.vh, 200);
      P.swim = false; P.swimLean = 0; P.air = 1;
    } else P.vh = Math.max(P.vh, 160);                           // a hop up onto it
    if (kind !== 'bessie') Sound.sfx(kind === 'uni' ? 'bksqueak' : 'bkrev'); this.bikeSmoke(6, 1.3);
  },

  bikeSprites(B) { return [B.frame, B.front, ...B.wheels, ...B.pedals, ...B.legs].filter(Boolean); },

  // the ride leaves: crash = cartwheels off and blows up; otherwise it rolls on by itself and falls over
  bikeParts(crash) {
    const B = this.bk; if (!B) return; this.bk = null; window.bikeRpm = 0;
    const P = this.pl, f = P.facing < 0 ? -1 : 1, dir = Math.sign(P.vx || 0) || f, d = angDiff(P.theta, this.viewT());
    const fling = (spr, h, vt, vh, rv, life, end) => { spr.setOrigin(0.5, 0.5); spr.bsx = spr.bsy = 1; this.parts.push({ theta: P.theta, h, vt, vh, life, fade: 0.3, rot: spr.rotation - d, rv, spr, end }); };
    const boom = function (p) { this.bang(p.theta, p.h, 22); this.burst(p.theta, p.h, 'spark', 14, 1.2); this.bikeSmoke(8, 1.6, p.theta, p.h); Sound.sfx('boom'); this.cameras.main.shake(160, 0.008); if (B.kind === 'jetski' && this.waterSplash) this.waterSplash(p.theta, 14); };
    const sp = this.bikeSprites(B), y0 = P.h + 16;
    if (crash) sp.forEach((s, i) => fling(s, y0 + (i ? -5 : 4), dir * rnd(60, 320), rnd(300, 460), dir * rnd(9, 18), i ? 1.4 : 1.0, i ? undefined : boom));
    else { sp.forEach((s, i) => fling(s, y0, dir * rnd(130, 170), rnd(120, 160), dir * (i ? 12 : 2.5), 0.9)); this.bikeSmoke(5, 1.2); }
  },

  bikeEnd(quiet) {
    if (!this.bk || this.bk.crashing) return;
    const P = this.pl;
    this.bikeParts(false);
    if (!quiet && this.state === 'play') { P.vh = Math.max(P.vh, 300); Sound.sfx('bkpop'); }
  },

  // a hit while riding: no heart lost - he WIPES OUT
  bikeCrash() {
    const P = this.pl, f = P.facing < 0 ? -1 : 1, dir = Math.sign(P.vx || 0) || f;
    this.bk.crashing = true; this.bikeParts(true); this.endBuff(true);
    P.invuln = 1.6; P.vh = 430; P.vx = -dir * 160;
    this.rig.ouch(true); this.banner('WIPEOUT!'); Sound.sfx('crash'); buzz([60, 40, 90]);
    this.camPunch(0.04); this.camKick(-dir * 10, -6); this.cameras.main.shake(200, 0.009);
  },

  // the rig, seated: he's always "standing still on the ground" as far as his body goes; the ride does the moving
  bikeRigP(P) {
    const q = Object.create(P);
    q.vx = 0; q.h = P.floor || 0; q.vh = 0; q.thrusting = false; q.duck = false; q.diving = false; q.swim = false;
    return q;
  },

  // the sea is the jet-ski's floor (floorAt)
  bikeFloor(theta) { return this.bk && this.bk.kind === 'jetski' ? WL + this.waveAt(theta) - 1 : -1e9; },

  bikeSmoke(n, sc, theta, h) {
    const P = this.pl, B = this.bk, f = P.facing < 0 ? -1 : 1;
    if (B && (B.kind === 'uni' || B.kind === 'bessie') && theta === undefined) return;   // (no engine)
    let th = theta, hh = h;
    if (th === undefined) { const e = B && B.kind === 'jetski' ? this.bikePt(RIDE.jetski.pivX - 2, 6) : this.bikePt(RIDE.bike.pivX - BIKE.texRX, BIKE.axle + 2); th = wrap(P.theta + e.u / (R + P.h)); hh = P.h + e.v; }
    for (let k = 0; k < n; k++) {
      const im = this.add.image(0, 0, 'puff').setDepth(6.8).setTint(Math.random() < 0.5 ? 0x6a6a7a : 0x4a4a58).setAlpha(0.6);
      im.bsx = im.bsy = rnd(0.1, 0.16) * (sc || 1);
      this.parts.push({ theta: th, h: hh, vt: -f * rnd(20, 70) + rnd(-30, 30), vh: rnd(20, 60), life: rnd(0.5, 0.9), noGrav: true, grow: 0.5, spr: im });
    }
  },

  // a point on the ride (forward from Chris, up from the ground) -> along (u) and up (v), with the tilt turned in
  bikePt(lx, ly) {
    const B = this.bk, P = this.pl, f = P.facing < 0 ? -1 : 1, a = B ? B.a : 0, rx = B ? RIDE[B.kind].pivX : 0, dx = lx - rx;
    const px = dx * Math.cos(a) - ly * Math.sin(a), py = dx * Math.sin(a) + ly * Math.cos(a), u = f * (rx + px);
    return { u, v: py - u * u / (2 * (R + P.h)) };   // (the planet curves away under the front wheel)
  },

  bikeUpdate(dt) {
    if (this.herd && this.herd.length) this.herdTick(dt);
    const P = this.pl, B = this.bk; if (!B) return;
    const V = RIDE[B.kind], ski = B.kind === 'jetski', uni = B.kind === 'uni', cow = B.kind === 'bessie';
    if (cow) this.stampedeTick(dt);
    const f = P.facing < 0 ? -1 : 1, spd = Math.abs(P.vx || 0), dir = Math.sign(P.vx || 0) || f;
    const grounded = P.h <= (P.floor || 0) + 0.5 && P.vh <= 0;
    if (ski) P.air = 1;
    if (ski) {                                                   // riding the swell: the rising sea throws him up, and off the crests
      const sv = (this.waveAt(P.theta, this.t + 0.05) - this.waveAt(P.theta)) / 0.05;
      if (grounded && sv > 30) P.vh = Math.max(P.vh, sv * 1.6);
      for (const e of this.enemies) if (e.ship && grounded && B.ramCd <= 0) {      // an ironclad ahead: up and over it
        const rel = angDiff(e.theta, P.theta) * R * dir, hw = e.ship.big ? 120 : 75;
        if (rel > 0 && rel < hw * 0.5 + 40 && spd > 60) { P.vh = e.ship.big ? 700 : 560; B.av += 6; B.ramCd = 0.6; this.popup(P.theta, P.h + 90, 'AIRTIME!', '#7dff8a', true); Sound.sfx('bkrev'); this.waterSplash(P.theta, 10); break; }
      }
    }
    // ---- the tilt spring (wheelie / nose up / the unicycle's lean)
    if (grounded && B.prevSpd < 45 && spd >= 45 && !uni) { B.av += 5; Sound.sfx(cow ? 'moo' : 'bkrev'); this.bikeSmoke(4, 1.2); if (!ski) this.dustPuff(P.theta, P.floor || 0, 5, -dir); }   // pulling away: the front comes up
    if (!grounded && !B.air && P.vh > 150) { B.av += uni ? 2 : 4; Sound.sfx(uni ? 'bksqueak' : 'bkpop'); }                    // jump: pop a wheelie
    if (!grounded) B.airT += dt;
    if (grounded && B.air) {                                                                                              // landing
      B.land = 1; this.rig.squash = 1; this.camKick(0, 4); buzz(25);
      if (ski) {                                                 // a BELLY-FLOP: the bigger the air, the bigger the blast
        const k = Math.min(1, B.airT / 1.2); this.bigSplash(P.theta, 0.4 + 0.6 * k, false, P.vx);
        if (k > 0.35) { const rad = 50 + 60 * k; for (const e of this.enemies) if (e.type !== 'boss' && e.hp > 0 && !e.ship && dist2(e.theta, e.h, P.theta, P.h) < rad * rad) { e.hp -= 4 + 6 * k; e.hitT = 0.15; }
          this.popup(P.theta, P.h + 70, 'BELLY-FLOP!', '#9fe8ff', true); this.cameras.main.shake(160, 0.008); this.reapEnemies(); }
      } else { this.burst(P.theta, P.floor || 0, 'spark', 8, 0.9); this.dustPuff(P.theta, P.floor || 0, 6, 0); Sound.sfx('clunk'); }
    }
    if (grounded) B.airT = 0;
    B.air = !grounded;
    let slope = 0;
    if (ski && grounded) { const s = 26 / R, wf = this.waveAt(wrap(P.theta + f * s)), wb = this.waveAt(wrap(P.theta - f * s)); slope = Math.atan2(wf - wb, 52); }   // nose follows the swell
    const acc = ((P.vx || 0) - B.prevVx) / Math.max(dt, 0.001) * f;
    B.wob += dt * (2.2 + spd / 120);
    let tgt = grounded ? (B.hold ? V.tilt : 0) + slope : Math.max(-0.2, Math.min(0.45, 0.12 + P.vh / 1400));
    if (uni) tgt = (B.hold ? V.tilt : 0) - Math.max(-0.25, Math.min(0.25, acc / 1400)) + Math.sin(B.wob) * 0.07 + Math.sin(B.wob * 2.3) * 0.03;   // the unicycle: always wobbling, leaning into the pedalling
    B.av += ((tgt - B.a) * 70 - B.av * 9) * dt; B.a += B.av * dt;
    if (grounded && !uni && !ski && B.a < 0) { B.a = 0; B.av = Math.max(0, B.av); }
    B.a = Math.max(-0.3, Math.min(V.maxA, B.a));
    B.land = Math.max(0, B.land - dt * 5);
    B.wa += (P.vx || 0) * dt / (V.wheels.length ? V.wheels[0][2] : 10); B.ph += Math.abs(P.vx || 0) * dt / 16;
    B.prevSpd = spd; B.prevVx = P.vx || 0;
    // ---- tilt points, and sparks / spray
    if (grounded && B.hold && B.a > V.tilt * 0.6) {
      B.wt += dt; if (B.wt >= 1) { B.wt -= 1; this.addScore(100); this.popup(P.theta, P.h + 90, ski ? 'NOSE UP!' : uni ? 'SHOWING OFF!' : cow ? 'YEE-HAW!' : 'WHEELIE!', '#ffd23f'); }
      if (!ski && !uni && !cow && B.a > 0.42 && spd > 40 && (B.spark -= dt) <= 0) { B.spark = 0.05; const e = this.bikePt(V.pivX - 5, 1); this.burst(wrap(P.theta + e.u / R), P.h + 2, 'spark', 2, 0.6); }
    } else B.wt = 0;
    if (ski && grounded && spd > 40 && (B.spark -= dt) <= 0) {   // the rooster tail
      B.spark = 0.03; const e = this.bikePt(V.pivX - 1, 2), th = wrap(P.theta + e.u / R);
      for (let q = 0; q < 2; q++) { const im = this.add.image(0, 0, 'wdrop').setDepth(7.7); im.bsx = im.bsy = rnd(0.7, 1.4); this.parts.push({ theta: th, h: P.h + 4, vt: -dir * rnd(60, 160), vh: rnd(160, 300) * (0.6 + spd / 600), life: rnd(0.4, 0.7), spr: im }); }
      if (Math.random() < dt * 8) Sound.sfx('bkspray');
    }
    if (uni && spd > 30 && Math.floor(B.wa / Math.PI) !== Math.floor((B.wa - (P.vx || 0) * dt / 20) / Math.PI)) Sound.sfx('bksqueak');   // squeak, squeak
    // ---- engine and exhaust
    window.bikeRpm = spd + (B.hold ? 160 : 0) + (grounded ? 0 : 120);
    if (!uni && !cow && (B.put -= dt) <= 0) { B.put = 1 / (7 + window.bikeRpm / 30); Sound.sfx('bkput'); }
    if (!uni && !ski && !cow && (B.smoke -= dt) <= 0) { B.smoke = spd > 60 ? 0.1 : 0.25; this.bikeSmoke(1, spd > 60 ? 1 : 0.7); }
    // ---- RUN 'EM OVER
    B.ramCd = Math.max(0, B.ramCd - dt);
    const lo = ski ? -50 : 0, front = V.wheels.length > 1 ? V.wheels[1][0] : V.pivX + 90, back = V.pivX;
    let hit = false;
    for (const e of this.enemies) {
      if (e.hp <= 0 || e.type === 'boss' || e.phased || e.noTouch || e.ship) continue;
      if (e.h > P.h + 26 || e.h + e.ch + e.r < P.h + lo) continue;                    // above or below the ride
      const rel = angDiff(e.theta, P.theta) * R * f, r0 = uni ? -22 : back - 8, r1 = uni ? 22 : front + 8;
      if (rel < r0 - e.r * 0.5 || rel > r1 + e.r * 0.5) continue;
      if (spd < V.ram && !(B.air || P.vh < -150) && !uni) continue;                    // too slow: they can still get him (the cutter always cuts)
      if (Math.sign(angDiff(e.theta, P.theta)) !== dir && Math.abs(rel) > 12) continue;   // it's behind him as he goes away
      this.bikeRam(e, dir); hit = true;
    }
    if (hit) this.reapEnemies();
  },

  bikeRam(e, dir) {
    const P = this.pl, B = this.bk, V = RIDE[B.kind];
    const big = ((ENEMY[e.type] && ENEMY[e.type].hp) || e.hpMax || e.hp) > V.ramHp;
    if (big) {                                                   // a big one: ram it, bounce back off it
      if (B.ramCd > 0) return;
      B.ramCd = 0.5; e.hp -= 6; e.hitT = 0.15;
      P.vx = -dir * 220; P.invuln = Math.max(P.invuln, 0.5); B.av += 7;
      this.popup(e.theta, e.h + e.ch + 20, 'CLONK!', '#ffd23f', true); Sound.sfx('clang'); Sound.sfx('clunk'); buzz(40);
      this.burst(e.theta, e.h + e.ch, 'spark', 10, 1); this.camKick(-dir * 8, 3); this.camPunch(0.03);
      return;
    }
    const style = V.kill === 'slice' ? 'slice' : V.kill === 'splash' || V.kill === 'trample' ? 'launch' : (B.a > 0.22 || P.h > (P.floor || 0) + 4 ? 'launch' : 'flat');   // the chopper: front wheel up (or landing on them) = BONK into the sky, otherwise SPLAT flat
    e.hp = 0; e.bikeKill = style;
    const s = e.spr, fr = s.frame && s.frame.name;
    const pick = a => a[Math.floor(Math.random() * a.length)];
    if (s && s.texture) {
      const copy = () => { const c = this.add.image(0, 0, s.texture.key, fr).setOrigin(s.originX, s.originY).setDepth(s.depth).setFlipX(s.flipX); c.bsx = s.bsx || 1; c.bsy = s.bsy || 1; return c; };
      if (style === 'slice') {                                   // clean in half: the two halves fly apart, spinning
        const W = s.frame.cutWidth, H = s.frame.cutHeight, ang = rnd(-0.4, 0.4);
        for (const side of [-1, 1]) {
          const c = copy(); c.setCrop(side < 0 ? 0 : Math.floor(W / 2), 0, Math.ceil(W / 2), H);
          this.parts.push({ theta: e.theta, h: e.h, vt: dir * rnd(60, 140) + side * (s.flipX ? -1 : 1) * rnd(90, 160), vh: rnd(300, 460), life: 1.1, fade: 0.3, spr: c, rot: ang, rv: side * rnd(5, 9), stay: true });
        }
        this.popup(e.theta, e.h + e.ch + 16, pick(['SLICED!', 'HALVED!', 'ONE PIZZA, TWO SLICES!', 'SHING!']), '#ff7ad8', true); Sound.sfx('bkslice');
        this.burst(e.theta, e.h + e.ch, 'spark', 8, 1); if (this.dzGoo) this.dzGoo(e.theta, e.h + e.ch, 3, typeof DZ_RED !== 'undefined' ? DZ_RED : 0xd8283a, 0.7, 0.8);
        B.av -= 1.5;
      } else if (style === 'launch') {
        const c = copy(); c.setTintFill(0xffffff);
        this.parts.push({ theta: e.theta, h: e.h, vt: dir * rnd(260, 400), vh: rnd(560, 720), life: 1.3, spr: c, rot: 0, rv: dir * rnd(16, 24), corpse: true, flashT: 0.07 });
        this.popup(e.theta, e.h + e.ch + 16, B.kind === 'bessie' ? pick(['TRAMPLED!', 'STAMPEDE!', 'MOO-VE!', 'UDDERLY FLATTENED!']) : B.kind === 'jetski' ? pick(['WIPED OUT!', 'SPLOOSH!', 'MAN OVERBOARD!']) : pick(['BONK!', 'YEEHAW!', 'BOING!']), '#7dff8a', true); Sound.sfx('bkbonk');
        if (B.kind === 'jetski' && this.waterSplash) this.waterSplash(e.theta, 8);
        B.av += 2;
      } else {
        const c = copy(); c.setDepth(5.4); c.bsx *= 1.5; c.bsy *= 0.2; c.setOrigin(s.originX, 1);
        this.parts.push({ theta: e.theta, h: e.h, vt: 0, vh: 0, life: 1.8, fade: 0.5, noGrav: true, spr: c, fn: (p) => { p.h = e.h; p.vh = 0; } });
        this.popup(e.theta, e.h + 24, pick(['SPLAT!', 'SQUISH!', 'FLATTENED!']), '#ff9d3a', true); Sound.sfx('bksplat');
        if (this.dzGoo) this.dzGoo(e.theta, e.h + 4, 4, typeof DZ_RED !== 'undefined' ? DZ_RED : 0xd8283a, 0.6, 0.6);
        B.av += 3.5;                                             // the front wheel bumps up over it
        this.burst(e.theta, e.h + 4, 'crumb', 5, 0.8);
      }
    }
    this.camKick(dir * 4, 2); buzz(30); this.hitStop = Math.max(this.hitStop || 0, 0.04);
  },

  // draw the ride round Chris, and sit him on it (after rig.update)
  bikeRender() {
    if (this.herd && this.herd.length) this.herdDraw();
    const P = this.pl, B = this.bk; if (!B) return;
    const V = RIDE[B.kind];
    if (this.state === 'chef' || this.state === 'gameover') { this.endBuff(true); return; }
    const z = this.zoom, f = P.facing < 0 ? -1 : 1, d = angDiff(P.theta, this.viewT());
    const s = this.screenPos(P.theta, P.h), tx = Math.cos(d), ty = Math.sin(d), nx = Math.sin(d), ny = -Math.cos(d);
    const at = (lx, ly) => { const p = this.bikePt(lx, ly); return { x: s.x + z * (p.u * tx + p.v * nx), y: s.y + z * (p.u * ty + p.v * ny) }; };
    const rot = d - f * B.a, sq = 1 - 0.08 * Math.sin(B.land * Math.PI), al = P.spr.alpha;
    const vis = s.vis && P.spr.visible !== false;
    const gal = Math.min(1, Math.abs(P.vx || 0) / 120), bob = V.gallop && !B.air ? Math.abs(Math.sin(B.ph)) * 4 * gal : 0;   // galloping: she bounds along
    const fr = at(V.pivX, bob), W = B.frame.width, H = B.frame.height;
    for (const im of [B.frame, B.front]) if (im) im.setVisible(vis).setFlipX(f < 0).setOrigin(f > 0 ? V.ox / W : 1 - V.ox / W, V.oy / H)
      .setPosition(fr.x, fr.y).setRotation(rot).setScale(z, z * sq).setAlpha(al);
    V.wheels.forEach((w, i) => { const p = at(w[0], w[1]); B.wheels[i].setVisible(vis).setPosition(p.x, p.y).setRotation(B.wa).setScale(z).setAlpha(al); });
    // Chris on the seat: the whole rig tips with the ride
    if (V.gallop) {                                              // her legs: front and back pairs swing out of step, far ones darker
      const sw = B.air ? [0.7, 0.5, -0.6, -0.4] : [0, 0.7, Math.PI, Math.PI + 0.7].map(o => Math.sin(B.ph + o) * 0.75 * gal);
      B.legs.forEach((lg, i) => { const hp = V.gallop[i % 2 ? 0 : 1], p = at(hp[0] + (i < 2 ? -3 : 0), hp[1] + bob); lg.setVisible(vis).setPosition(p.x, p.y).setRotation(rot - f * sw[i]).setScale(z).setAlpha(al); });
    }
    const r = this.rig, seat = at(0, V.seat + bob - 2 * (1 - sq));
    r.root.setPosition(seat.x, seat.y).setRotation(rot);
    const T = r.torso, AH = LIMB.ankH;
    let feet = V.feet;
    if (V.pedals) {                                              // pedalling: the boots go round with the cranks
      const pa = B.wa, lift = V.seat;
      feet = [0, Math.PI].map(o => [Math.cos(pa + o) * V.crank * 1.4 + 3, -(V.pedals - lift) + Math.sin(pa + o) * V.crank]);
      feet.forEach((ft, i) => { const p = at(ft[0] * 1, V.seat - ft[1]); B.pedals[i].setVisible(vis).setPosition(p.x, p.y).setRotation(rot).setScale(z).setAlpha(al); });
    }
    [[r.legF, r.bootF, 5, feet[0]], [r.legB, r.bootB, -5, feet[1]]].forEach(([leg, boot, hx, ft]) => {   // feet up on the rests, knees up
      const bx = ft[0], by = ft[1]; boot.setPosition(bx, by).setRotation(-0.15);
      const hip = [T.x + hx, T.y + 1], ank = [bx + Math.sin(-0.15) * AH, by - Math.cos(-0.15) * AH];
      r.bendLimb(leg, hip, r.limbJoint(hip, ank, 6.6, 6.6, -1), ank, 0, LIMB.legIK);
      leg.setVisible(true);
    });
  },

  // ================================================================ THE BESSIE STAMPEDE
  // A thundering herd comes up from behind and charges past him, trampling every rat in its path; Bessie MOOs every
  // so often (a shockwave), the ground shakes, dust everywhere. The herd cows are their own little actors (this.herd):
  // they keep running off screen after the ride's over.
  herdCow(delay) {
    const P = this.pl, dir = Math.sign(P.vx || 0) || (P.facing < 0 ? -1 : 1), keys = ['bs_cowA', 'bs_cowB', 'bs_cowC', 'bs_cowB'];
    const k = keys[Math.floor(Math.random() * keys.length)], front = Math.random() < 0.3;
    const C = { theta: wrap(P.theta - dir * ((this.visHalf || 0.9) + rnd(0.05, 0.35)) ), dir, v: rnd(430, 560), ph: rnd(0, 6), wait: delay || 0, life: 6, dust: 0, h: 0, vh: 0,
      body: this.add.image(0, 0, k).setDepth(front ? 7.2 : 6.6).setVisible(false),
      legs: [0, 1, 2, 3].map(i => this.add.image(0, 0, k === 'bs_cowA' ? 'bs_legB' : 'bs_leg').setOrigin(0.5, 0).setDepth((front ? 7.2 : 6.6) + (i < 2 ? -0.01 : 0.01)).setTint(i < 2 ? 0xb8b0a8 : 0xffffff).setVisible(false)) };
    this.herd.push(C);
  },
  stampedeTick(dt) {
    const P = this.pl, B = this.bk;
    if ((B.herdT -= dt) <= 0) { B.herdT = rnd(0.35, 0.7); if (this.herd.length < 9) this.herdCow(0); }      // more keep coming
    if (Settings.shake && Math.random() < dt * 8) this.camKick(rnd(-2, 2), rnd(-1.5, 1.5));                    // the ground shakes
    if ((B.hoof -= dt) <= 0) { B.hoof = 0.09; Sound.sfx('bkhoof'); }
    if (Math.abs(P.vx || 0) > 60 && P.h <= (P.floor || 0) + 1 && Math.random() < dt * 14) this.dustPuff(P.theta, P.floor || 0, 2, -Math.sign(P.vx));
    if ((B.moo -= dt) <= 0) {                                    // MOO: a shockwave round her
      B.moo = 1.7; Sound.sfx('moo'); buzz(40); this.cameras.main.shake(180, 0.008);
      if (this.blastRing) this.blastRing(P.theta, P.h + 24, 120, 0xffffff);
      this.popup(P.theta, P.h + 96, 'MOO!', '#ffffff', true);
      for (const e of this.enemies) {
        if (e.hp <= 0 || e.ship || e.phased) continue;
        if (dist2(e.theta, e.h + e.ch, P.theta, P.h + 24) > 120 * 120) continue;
        if (e.type === 'boss') { e.hp -= 8; e.hitT = 0.15; continue; }
        if (((ENEMY[e.type] && ENEMY[e.type].hp) || e.hp) > 12) { e.hp -= 8; e.hitT = 0.15; } else this.bikeRam(e, Math.sign(angDiff(e.theta, P.theta)) || 1);
      }
      this.reapEnemies();
    }
  },
  herdTick(dt) {
    const P = this.pl; let hit = false;
    for (let i = this.herd.length - 1; i >= 0; i--) {
      const C = this.herd[i];
      if (C.wait > 0) { C.wait -= dt; continue; }
      C.theta = wrap(C.theta + C.dir * C.v * dt / R); C.ph += C.v * dt / 16; C.life -= dt;
      C.vh -= 900 * dt; C.h = Math.max(0, C.h + C.vh * dt); if (C.h === 0 && Math.random() < dt * 1.2) C.vh = rnd(180, 260);   // now and then one bounds over something
      if ((C.dust -= dt) <= 0 && C.h === 0) { C.dust = 0.12; this.dustPuff(C.theta, 0, 2, -C.dir); }
      for (const e of this.enemies) {                            // trample
        if (e.hp <= 0 || e.type === 'boss' || e.ship || e.phased || e.noTouch || e.h > C.h + 40) continue;
        if (Math.abs(angDiff(e.theta, C.theta)) * R > 34 + e.r * 0.5) continue;
        if (((ENEMY[e.type] && ENEMY[e.type].hp) || e.hp) > 12) { if (!(e.cowT > 0)) { e.hp -= 6; e.hitT = 0.15; e.cowT = 0.5; } continue; }
        if (this.bk && this.bk.kind === 'bessie') this.bikeRam(e, C.dir); else { e.hp = 0; }
        hit = true;
      }
      for (const e of this.enemies) if (e.cowT > 0) e.cowT -= dt;
      const gone = C.life <= 0 || (Math.abs(angDiff(C.theta, P.theta)) > (this.visHalf || 0.9) + 0.5 && Math.sign(angDiff(C.theta, P.theta)) === C.dir);
      if (gone) { C.body.destroy(); C.legs.forEach(l => l.destroy()); this.herd.splice(i, 1); }
    }
    if (hit) this.reapEnemies();
  },
  herdDraw() {
    const z = this.zoom, V = RIDE.bessie;
    for (const C of this.herd) {
      if (C.wait > 0) continue;
      const s = this.screenPos(C.theta, C.h), d = angDiff(C.theta, this.viewT()), f = C.dir, bob = C.h > 0 ? 0 : Math.abs(Math.sin(C.ph)) * 4;
      const tx = Math.cos(d), ty = Math.sin(d), nx = Math.sin(d), ny = -Math.cos(d), at = (u, v) => ({ x: s.x + z * (f * u * tx + v * nx), y: s.y + z * (f * u * ty + v * ny) });
      const W = C.body.width, H = C.body.height, b0 = at(V.pivX, bob);
      C.body.setVisible(s.vis).setFlipX(f < 0).setOrigin(f > 0 ? V.ox / W : 1 - V.ox / W, V.oy / H).setPosition(b0.x, b0.y).setRotation(d).setScale(z);
      const sw = C.h > 0 ? [0.7, 0.5, -0.6, -0.4] : [0, 0.7, Math.PI, Math.PI + 0.7].map(o => Math.sin(C.ph + o) * 0.75);
      C.legs.forEach((lg, i) => { const hp = V.gallop[i % 2 ? 0 : 1], p = at(hp[0] + (i < 2 ? -3 : 0), hp[1] + bob); lg.setVisible(s.vis).setPosition(p.x, p.y).setRotation(d - f * sw[i]).setScale(z); });
    }
  }
};
