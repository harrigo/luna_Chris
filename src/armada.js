// L7: THE ASTRO-RAT ARMADA, an OCEAN WORLD .
//
//   TWO RINGS       a small cratered rock core (the seabed, R) and a thick translucent cyan ocean on top of it, up to the
//                   waterline at WL. Open space above that for jetpack breaches.
//   SWIMMING        under the water gravity is light and everything drags: tap JUMP for a stroke, hold it to swim up,
//                   hold DOWN to dive. No jetpack under water (the tank refills instead). Hold JUMP as you break the
//                   surface and the jet lights at once: a BREACH.
//   IRONCLADS       rusty rat ironclads sail the waterline, lobbing arcing cannonballs (they splash and slow right down
//                   in the water) and dropping spiky depth charges on anyone swimming beneath. Their iron is too thick
//                   to shoot through: dive under and hit the glowing yellow KEEL.
//   TORPEDO RATS    rats strapped to propeller torpedoes: they circle, line up (a shudder, a stream of bubbles) and dart.
//   THE DREADNOUGHT the boss: the biggest ironclad, three keels, broadsides, depth-charge barrages, torpedo rats.

const WL = 270;                                        // the waterline, px above the seabed (v2.64: a deeper ocean, more room to swim)
// THE STORM SIDE: half the little planet is under a storm (centred opposite where Chris lands). The sea there
// is choppy (big, sharp, overlapping swells that toss ships and swimmers), dark clouds hang over it, it pours (the
// rain is runhub.js's dnWeather, zoned by stormK), and lightning hits the sea.
const STORM_AT = Math.PI, STORM_IN = 0.8, STORM_OUT = 1.5;

function makeArmadaTextures(scene, toonRat) {
  if (scene.game.__armadaTex) return; scene.game.__armadaTex = true;
  const INK = 0x1a1020, IRON = [0x8a7a72, 0x5a4a44, 0x2e2420], RUST = [0xd8803a, 0xa8501a, 0x6a2a0c], STEEL = [0xdfe6f0, 0x8a94a6, 0x4a5262];
  const FUR = [0xc4c8dc, 0x868ca6, 0x4a4f6a], PINK = [0xffb0c0, 0xe07a90, 0xa04a60], GLOW = [0xfff6c0, 0xffd23f, 0xd8901a];
  // ---- an IRONCLAD: a riveted rusty hull riding low (waterline at y 52 of 80), a red boot-topping stripe, portholes,
  // a squat funnel, a deck gun in a turret, a bridge, a skull-and-crossforks flag, three rats at the rail, the keel glowing.
  const hull = (key, W2, H2, wl, keels, big, f, gun) => pixSprite(scene, key, W2, H2, p => {   // f: an animation frame (crew bob, spyglass, flag); gun: 'aim' (barrels cocked high: about to fire) | 'fire' (recoiled, muzzle flash)
    const fq = f || 0;
    const r = rng(W2 * 7 + H2);
    const x0 = 4, x1 = W2 - 5, bow = x1 - (big ? 26 : 18);
    // hull below the waterline (darker, weeded) and above it
    p.poly([[x0, wl - 16], [x1, wl - 18], [x1 - 6, wl + 2], [bow - 6, wl + 14], [x0 + 22, wl + 16], [x0 + 6, wl + 6]], IRON);
    p.poly([[x0 + 6, wl + 2], [x1 - 7, wl], [bow - 6, wl + 14], [x0 + 22, wl + 16]], [0x4a5a3a, 0x2e3a24, 0x1a2414]);                   // below the line: dark and weedy
    p.rect(x0 + 4, wl - 4, x1 - 6, wl - 1, 0xc8301a); p.rect(x0 + 4, wl - 4, x1 - 6, wl - 4, 0xff6a4a);                                 // boot-topping stripe
    for (let x = x0 + 8; x < x1 - 8; x += 7) { p.px(x, wl - 12, 0xd8c8b8); p.px(x + 1, wl - 11, INK); p.px(x, wl + 6, 0x8a9a6a); }      // rivets
    for (let k = 0; k < (big ? 9 : 5); k++) { const x = x0 + 16 + k * (big ? 22 : 20); p.ell(x, wl - 9, 2.4, 2.4, [0xfff0b0, 0xffc23a, 0x8a5a10]); p.px(x - 1, wl - 10, 0xffffff); }   // portholes, lit
    for (let k = 0; k < 14; k++) { const x = x0 + 8 + r() * (x1 - x0 - 16), y = wl - 15 + r() * 12; p.rect(x, y, x + 2, y + 1, RUST[1]); p.px(x, y, RUST[0]); }   // rust streaks
    for (let k = 0; k < 8; k++) { const x = x0 + 24 + r() * (x1 - x0 - 50); p.line([[x, wl + 2], [x + 1, wl + 7 + r() * 5]], 0x3a8a3a); }   // weed
    // the keels: glowing yellow plates (the weak points)
    for (const kx of keels) { p.ell(kx, wl + 12, 8, 5, [0x3a3a48, 0x1e1e2c, 0x0a0a12]); for (const dx of [-7, 7]) p.px(kx + dx, wl + 12, 0x8a8a9a); }   // (the keel plates are their own sprites: they change colour, crack and blow off)
    // the deck
    p.rect(x0 + 2, wl - 19, x1 - 2, wl - 17, IRON[2]); p.line([[x0 + 2, wl - 20], [x1 - 2, wl - 20]], 0xb8a898);
    for (let x = x0 + 4; x < x1 - 4; x += 5) p.line([[x, wl - 25], [x, wl - 20]], 0x6a5a54); p.line([[x0 + 4, wl - 25], [x1 - 4, wl - 25]], 0x8a7a72);   // the rail
    // superstructure: bridge, funnel, turret
    const bx = big ? 60 : 34;
    p.rrect(bx, wl - 40, bx + (big ? 38 : 26), wl - 20, 2, IRON); for (let x = bx + 4; x < bx + (big ? 34 : 22); x += 6) p.rect(x, wl - 35, x + 3, wl - 32, 0x9fd8ff);   // bridge windows
    p.rrect(bx + 4, wl - 46, bx + (big ? 28 : 18), wl - 40, 1, RUST);
    const fx = big ? 116 : 70;
    p.rrect(fx, wl - (big ? 62 : 52), fx + (big ? 14 : 11), wl - 20, 2, [0x5a5a6a, 0x3a3a48, 0x1e1e2c]); p.rect(fx, wl - (big ? 58 : 48), fx + (big ? 14 : 11), wl - (big ? 55 : 45), 0xc8301a); p.rect(fx + 1, wl - (big ? 62 : 52), fx + (big ? 13 : 10), wl - (big ? 61 : 51), INK);   // funnel
    for (const tx of big ? [24, bow - 10] : [bow - 12]) {                                                                                  // turrets, guns cocked up
      const rc = gun === 'fire' ? 4 : 0, up = gun === 'aim' ? 5 : 0, ex = tx + 18 - rc, ey = wl - 34 + rc * 0.5 - up;
      p.ell(tx, wl - 22, 10, 6, IRON); p.rect(tx - 10, wl - 22, tx + 10, wl - 20, IRON[1]); p.line([[tx + 4 - rc, wl - 26 + rc * 0.3], [ex, ey]], 0x3a3a48, 4); p.line([[tx + 4 - rc, wl - 27 + rc * 0.3], [ex, ey - 1]], 0x8a8a98, 1); p.ell(ex, ey, 2, 2, INK);
      if (gun === 'aim') p.ell(ex, ey, 2.6, 2.6, [0xfff6c0, 0xffd23f, 0xd8901a]);                                       // a lit fuse glowing in the muzzle
      if (gun === 'fire') { p.poly([[ex + 1, ey - 4], [ex + 12, ey - 9], [ex + 8, ey - 1], [ex + 14, ey + 2], [ex + 2, ey + 3]], [0xfff6c0, 0xffb03a, 0xd8501a]); p.ell(ex - 2, ey - 7, 3, 2.5, 0x8a8a9a); }   // FLASH, and a puff
    }
    // the flag: a rat skull over crossed forks
    const fpx = bx + 10;
    p.line([[fpx, wl - 46], [fpx, wl - (big ? 78 : 68)]], 0x3a2a1a, 1);
    p.rect(fpx + 1, wl - (big ? 78 : 68), fpx + 16, wl - (big ? 68 : 58), INK); if (f !== undefined) { const fy0 = wl - (big ? 78 : 68); for (let x = fpx + 4; x <= fpx + 16; x++) { const d = Math.round(Math.sin(x * 0.7 - fq * 1.57) * 1.2); if (d > 0) p.rect(x, fy0, x, fy0 + d - 1, -1); else if (d < 0) p.rect(x, fy0 + 10 + d + 1, x, fy0 + 10, -1); } } p.ell(fpx + 8, wl - (big ? 74 : 64), 3, 2.6, 0xfffbe8); p.px(fpx + 7, wl - (big ? 74 : 64), INK); p.px(fpx + 9, wl - (big ? 74 : 64), INK);
    p.line([[fpx + 3, wl - (big ? 70 : 60)], [fpx + 13, wl - (big ? 76 : 66)]], 0xdfe6f0); p.line([[fpx + 3, wl - (big ? 76 : 66)], [fpx + 13, wl - (big ? 70 : 60)]], 0xdfe6f0);
    // the crew at the rail: grubby rat heads, one in a bosun's cap, one with a spyglass
    for (const [hx, cap, glass, ci] of (big ? [[20, 0, 0], [46, 1, 0], [104, 0, 1], [160, 1, 0]] : [[18, 0, 0], [96, 1, 0], [110, 0, 1]]).map((q, i) => [...q, i])) {
      const wl0 = wl; { const wl = wl0 + (f === undefined ? 0 : [0, -1, 0, 1][(fq + ci) % 4]);
      p.ell(hx, wl - 28, 4.5, 4, FUR); p.ell(hx - 3, wl - 33, 2.2, 2.6, PINK); p.ell(hx + 3, wl - 33, 2.2, 2.6, PINK); p.px(hx + 4, wl - 28, PINK[1]);
      p.ell(hx + 1, wl - 29, 1.8, 1.8, 0xffffff); p.px(hx + 2, wl - 29, INK); p.px(hx, wl - 25, 0xfffbe8);
      if (cap) { p.rect(hx - 4, wl - 34, hx + 3, wl - 32, 0x2a3478); p.rect(hx - 1, wl - 33, hx + 6, wl - 32, INK); }
      if (glass) { const gd = f !== undefined && fq >= 2 ? -1 : 1; p.line([[hx + 3 * gd, wl - 30], [hx + 11 * gd, wl - 32 - (fq % 2)]], GLOW[2], 2); p.px(hx + 11 * gd, wl - 32 - (fq % 2), 0x9fd8ff); }   // (the lookout swings his spyglass round)
    } }
  });
  hull('ironclad', 140, 82, 58, [70], false);
  for (let f = 0; f < 4; f++) hull('ironclad_k' + f, 140, 82, 58, [70], false, f);   // its animation frames (enemyanim.js)
  hull('dreadnought', 230, 104, 76, [60, 115, 170], true);
  for (let f = 0; f < 4; f++) hull('dn_k' + f, 230, 104, 76, [60, 115, 170], true, f);   // (v3.234) the Dreadnought animates too: crew, lookout, flag
  hull('dn_aim', 230, 104, 76, [60, 115, 170], true, 1, 'aim'); hull('dn_fire', 230, 104, 76, [60, 115, 170], true, 2, 'fire');
  pixSprite(scene, 'keelglow', 24, 16, a => { a.ell(12, 8, 11, 7, 0xd8901a); a.ell(12, 8, 7, 4.5, 0xffd23f); a.ell(12, 8, 3.5, 2.2, 0xfff6c0); }, 0);
  pixSprite(scene, 'keelplate', 22, 14, a => { a.ell(11, 7, 10, 6, [0xffffff, 0xf0f0f0, 0xb8b8b8]); a.ell(11, 7, 5, 3, 0xffffff); for (const x of [3, 19]) a.px(x, 7, 0x6a6a6a); });   // (tinted: green -> amber -> red as it takes damage)
  pixSprite(scene, 'keelcrack', 22, 14, a => { a.line([[4, 4], [9, 7], [7, 11]], 0x1a1020); a.line([[9, 7], [15, 5], [18, 9]], 0x1a1020); a.line([[13, 6], [14, 11]], 0x1a1020); a.px(16, 3, 0x1a1020); }, 0);
  pixSprite(scene, 'keelhole', 28, 20, a => {                             // blown open: a ragged black hole, torn plate curling out, embers at the lip
    a.poly([[2, 10], [6, 3], [12, 5], [16, 1], [22, 4], [26, 10], [21, 17], [14, 15], [8, 19]], [0x6a4a3a, 0x3a2a20, 0x1a120c]);
    a.poly([[6, 9], [10, 6], [15, 7], [20, 6], [22, 11], [17, 15], [10, 14]], 0x050304);
    for (const [x, y] of [[7, 6], [17, 4], [23, 9], [11, 15], [19, 15]]) { a.px(x, y, 0xffa030); a.px(x + 1, y, 0xff5a1a); }
    a.line([[2, 10], [0, 6]], 0x8a6a5a); a.line([[22, 4], [26, 0]], 0x8a6a5a);
  });
  // ---- TORPEDO RAT: a rat in diving goggles, strapped to a dented torpedo, propeller whirring (two frames), bubbles
  [0, 1].forEach(f => pixSprite(scene, 'torprat' + (f ? '_b' : ''), 54, 30, a => {
    a.poly([[2, f ? 9 : 13], [8, 15], [2, f ? 21 : 17]], STEEL); a.poly([[8, 15], [3, f ? 13 : 9], [3, f ? 17 : 21]], [0xb8c0cc, 0x6a7280, 0x3a4250]);   // the prop
    a.rect(8, 13, 11, 17, STEEL[2]);
    a.rrect(10, 10, 46, 20, 5, [0x7a8aa8, 0x4a5a78, 0x2a3450]); a.poly([[45, 10], [52, 15], [45, 20]], [0xff7a5a, 0xd8301a, 0x8a1408]);   // body, a red warhead
    a.line([[12, 12], [42, 12]], 0xa8b8d8); a.rect(28, 10, 29, 20, 0x2a3450); a.px(49, 14, 0xffd0c0);
    a.poly([[14, 10], [20, 4], [22, 10]], [0x7a8aa8, 0x4a5a78, 0x2a3450]); a.poly([[14, 20], [20, 26], [22, 20]], [0x7a8aa8, 0x4a5a78, 0x2a3450]);   // fins
    for (const x of [16, 24, 34, 40]) a.px(x, 18, 0xd8c8b8);
    // the rat lying along it, arms round it, goggles
    a.ell(30, 7, 9, 4.5, FUR); a.ell(38, 6, 5, 4, FUR); a.ell(35, 2, 2.4, 2.6, PINK); a.ell(43, 7, 1.8, 1.4, PINK);
    a.ell(39, 5, 2.6, 2.4, 0x2a3450); a.ell(39, 5, 1.8, 1.6, 0x9fe8ff); a.px(39, 4, 0xffffff); a.line([[35, 4], [41, 4]], 0x2a3450);
    a.rect(41, 8, 42, 9, 0xfffbe8);
    a.line([[28, 10], [31, 12]], FUR[1]); a.line([[34, 10], [36, 12]], FUR[1]);                                                         // paws round it
    a.line([[21, 7], [16, 4], [12, 6]], PINK[1]);                                                                                       // the tail, streaming back
    if (f) { a.px(0, 8, 0xc8f0ff); a.px(1, 23, 0x9fd8ff); }
  }));
  // ---- SHARK RAT: a great grey shark body with a RAT'S head where the snout should be - jaws ringed with shark teeth,
  // pink rat ears, a bloodshot eye, whiskers, a torn dorsal fin, scars. (jaws shut / jaws gaping)
  [0, 1].forEach(f => pixSprite(scene, 'sharkrat' + (f ? '_b' : ''), 76, 40, a => {
    const SK = [0x9aa8c0, 0x5a6880, 0x2a3448], BELLY = [0xf0f4fa, 0xc8d0dc, 0x8a96a8];
    a.poly([[2, 8], [12, 18], [2, 30], [6, 19]], SK);                                                                                   // tail
    a.poly([[10, 18], [22, 11], [44, 9], [58, 14], [62, 22], [52, 29], [28, 30], [12, 23]], SK);                                       // body
    a.poly([[16, 23], [30, 27], [50, 26], [58, 22], [52, 29], [28, 31], [14, 26]], BELLY);
    a.poly([[30, 11], [36, 0], [39, 1], [42, 10]], SK); a.px(36, 2, 0x2a3448); a.px(37, 4, 0x8a96a8);                                  // the dorsal fin, a notch torn out
    a.poly([[34, 26], [40, 36], [44, 27]], SK);                                                                                         // pectoral fin
    for (const x of [44, 47, 50]) a.line([[x, 15], [x - 1, 21]], 0x2a3448);                                                             // gills
    a.line([[20, 16], [26, 20]], 0xd8c8c8); a.line([[24, 14], [22, 19]], 0xd8c8c8);                                                     // scars
    // the rat head up front
    a.ell(64, 18, 10, 9, [0xc4c8dc, 0x868ca6, 0x4a4f6a]); a.ell(59, 9, 3, 3.6, [0xffb0c0, 0xe07a90, 0xa04a60]); a.ell(66, 8, 2.6, 3.2, [0xffb0c0, 0xe07a90, 0xa04a60]);
    a.ell(66, 14, 3.4, 3.2, 0x1a1020); a.ell(66, 14, 2.6, 2.4, 0xffffff); a.px(67, 14, 0x1a1020); a.px(67, 15, 0x1a1020); a.px(64, 13, 0xe0301a); a.px(68, 16, 0xe0301a);
    a.line([[60, 11], [69, 12]], 0x1a1020, 2);                                                                                          // a furious brow
    for (const dy of [-1, 1]) a.line([[72, 17 + dy], [76, 15 + dy * 3]], 0xe8ecf8);
    if (f) { a.poly([[60, 20], [75, 17], [76, 30], [60, 27]], [0x8a1a1a, 0x5a0a0a, 0x2a0404]);
      for (const x of [62, 66, 70, 74]) { a.poly([[x - 1.5, 18], [x + 1.5, 18], [x, 22]], 0xfffbe8); a.poly([[x - 1.5, 29], [x + 1.5, 29], [x, 25]], 0xfffbe8); } }
    else { a.rect(60, 21, 74, 24, 0x5a0a0a); for (const x of [61, 64, 67, 70, 73]) { a.poly([[x - 1, 21], [x + 1, 21], [x, 24]], 0xfffbe8); } a.ell(74, 19, 1.8, 1.4, [0xffb0c0, 0xe07a90, 0xa04a60]); }
  }));
  // ---- NIBBLER: a little bug-eyed puffer with buck teeth, bright as a sweet (two frames: tail wag, gob open)
  [['nibbler', 0, [0xffc85a, 0xff8a2a, 0xb8481a]], ['nibbler_b', 1, [0xffc85a, 0xff8a2a, 0xb8481a]], ['nibbler_c', 0, [0x8ae8ff, 0x3aa8e8, 0x1a5aa8]], ['nibbler_d', 1, [0x8ae8ff, 0x3aa8e8, 0x1a5aa8]]].forEach(([key, f, C]) => pixSprite(scene, key, 26, 20, a => {
    a.poly([[1, f ? 4 : 6], [7, 10], [1, f ? 16 : 14]], C);                                                                             // tail
    a.ell(13, 10, 8.5, 7.5, C); a.ell(11, 8, 4, 2.5, [0xffffff, C[0], C[1]]);                                                          // a round body, shiny
    for (const [x, y] of [[9, 13], [13, 15], [16, 13]]) a.px(x, y, C[2]);                                                               // spots
    a.poly([[12, 3], [15, 0], [17, 4]], C); a.poly([[11, 17], [14, 19], [15, 16]], C);                                                  // fins
    a.ell(18, 7, 3.6, 3.8, INK); a.ell(18, 7, 2.8, 3, 0xffffff); a.px(19, 7, INK); a.px(19, 8, INK); a.px(17, 6, 0xe0301a);             // one huge eye
    if (f) { a.ell(22, 12, 2.6, 2.6, [0x8a1a1a, 0x5a0a0a, 0x2a0404]); a.rect(21, 10, 23, 10, 0xfffbe8); a.rect(21, 14, 23, 14, 0xfffbe8); }
    else { a.rect(19, 12, 24, 13, 0x5a0a0a); a.rect(21, 11, 23, 14, 0xfffbe8); a.line([[22, 11], [22, 14]], 0xb8a888); }               // buck teeth
  }));
  // ---- cannonball (a fizzing fuse) and a depth charge (a spiky sea mine, a blinking red light)
  pixSprite(scene, 'cannonball', 14, 14, a => { a.ell(7, 8, 6, 6, [0x6a6a7a, 0x3a3a48, 0x141420]); a.px(5, 6, 0xc8c8d8); a.line([[9, 3], [11, 1]], 0x8a6a3a); a.px(12, 0, 0xffd23f); });
  pixSprite(scene, 'dcharge', 26, 26, a => {
    for (let k = 0; k < 8; k++) { const t = k / 8 * 6.283; a.line([[13 + Math.cos(t) * 8, 13 + Math.sin(t) * 8], [13 + Math.cos(t) * 12, 13 + Math.sin(t) * 12]], 0x2a2a38, 2); a.px(Math.round(13 + Math.cos(t) * 12), Math.round(13 + Math.sin(t) * 12), 0x8a8a9a); }
    a.ell(13, 13, 8.5, 8.5, [0x5a5a6a, 0x2e2e3c, 0x141420]); a.line([[6, 13], [20, 13]], 0x6a6a7a); a.px(10, 9, 0xb8b8c8); a.px(11, 9, 0xb8b8c8);
    a.ell(13, 13, 2, 2, [0xff9a8a, 0xff2a1a, 0x8a0a04]);
  });
  pixSprite(scene, 'bubl', 8, 8, a => { for (let k = 0; k < 16; k++) { const t = k / 16 * 6.283; a.px(Math.round(3.5 + Math.cos(t) * 3), Math.round(3.5 + Math.sin(t) * 3), 0xc8f4ff); } a.px(2, 2, 0xffffff); }, 0);
  pixSprite(scene, 'wdrop', 6, 6, a => { a.ell(3, 3, 2.6, 2.6, [0xffffff, 0xc8f4ff, 0x6ad0ff]); }, 0);
  // ---- the seabed: kelp, a sunken wreck, a giant clam
  pixSprite(scene, 'kelp', 20, 60, a => {
    for (let y = 59; y > 2; y--) { const x = 10 + Math.sin(y * 0.18) * 4; a.rect(Math.round(x) - 1, y, Math.round(x) + 1, y, y % 9 < 2 ? 0x2a6a2a : 0x3a8a3a); if (y % 9 === 4) { a.ell(x + (y % 18 ? 4 : -4), y, 3.5, 1.6, [0x6ac85a, 0x3a8a3a, 0x1a4a1a]); } }
  });
  pixSprite(scene, 'wreck', 90, 44, a => {
    a.poly([[4, 43], [10, 22], [40, 18], [60, 28], [86, 26], [80, 43]], [0x6a5a4a, 0x3a2e24, 0x1a140e]);
    for (let x = 14; x < 78; x += 8) a.line([[x, 24 + (x % 3)], [x - 2, 42]], 0x2a201a);
    a.line([[30, 19], [26, 2]], 0x3a2e24, 2); a.line([[26, 6], [38, 10]], 0x3a2e24); a.poly([[27, 4], [40, 9], [30, 14]], [0x8a7a6a, 0x5a4a3a, 0x3a2e24]);   // a broken mast, a tattered sail
    for (const [x, y] of [[20, 30], [52, 32], [68, 34]]) a.ell(x, y, 2.6, 2.6, 0x0a0806);
    a.line([[10, 22], [12, 30], [8, 38]], 0x3a8a3a); a.line([[60, 28], [64, 36]], 0x3a8a3a);
  });
  if (typeof makeSeaArt === 'function') makeSeaArt(scene);   // the sculpted deep-sea art (seaart.js)
  pixSprite(scene, 'clam', 36, 24, a => {
    a.poly([[2, 22], [6, 10], [18, 4], [30, 10], [34, 22]], [0xd8b8c8, 0xa8889a, 0x6a4a5a]); for (const x of [10, 18, 26]) a.line([[18, 5], [x, 22]], 0x6a4a5a);
    a.ell(18, 21, 15, 3, [0xffe0f0, 0xd8a8c0, 0x8a5a70]); a.ell(18, 19, 3, 2.6, [0xffffff, 0xe8f0ff, 0xb8c8e0]); a.px(17, 18, 0xffffff);
  });
}

const ArmadaMixin = {
  // how stormy it is at an angle on the planet (0 calm .. 1 the heart of it)
  stormK(th) { const d = Math.abs(angDiff(th, STORM_AT)), u = Math.max(0, Math.min(1, (STORM_OUT - d) / (STORM_OUT - STORM_IN))); return u * u * (3 - 2 * u); },
  // the height of the sea's surface above the waterline: a gentle ripple everywhere, big choppy swells in the storm
  // (|sin|^0.6 with the sign kept: sharp peaked crests and wide flat troughs, like real chop)
  waveAt(th, t) {
    if (t === undefined) t = this.t;
    const calm = Math.sin(th * 18 + t * 2.2) * 2, k = this.stormK(th);
    if (k <= 0) return calm;
    const ch = v => Math.sign(v) * Math.pow(Math.abs(v), 0.6);
    return calm + k * (ch(Math.sin(th * 7 - t * 2.4)) * 11 + ch(Math.sin(th * 13 + t * 3.7)) * 6 + Math.sin(th * 29 - t * 6.1) * 2.5);
  },
  // (for the rain) where a drop hits: the sea's surface
  weatherFloor(th) { return WL + this.waveAt(th); },
  armadaInit() {
    const A = this.az = { t: 0, rays: [0.3, 1.4, 2.6, 3.7, 4.9, 5.8].map(a => ({ a, w: rnd(0.05, 0.12), ph: rnd(0, 6) })), bub: 0 };
    A.back = this.add.graphics().setDepth(1.15);                  // the ocean, behind everything that lives in it
    A.front = this.add.graphics().setDepth(7.45);                 // a faint wash over everything under the water
    A.foam = this.add.graphics().setDepth(7.5);                   // the foamy wave line
    A.cloud = this.add.graphics().setDepth(1.1);                  // the overcast: the storm side's sky goes slate-dark, its water murky
    // THE STORM CLOUDS: hand-pixelled cloud banks (three shapes: lumpy tops lit from above, a dark flat
    // underside, rain hanging off it in dithered streaks), riding low over the waves and drifting downwind. They're
    // drawn mid-grey and TINTED dark, so a lightning flash can light them up (the tint lifts to white).
    for (let v = 0; v < 3; v++) if (!this.textures.exists('stcl' + v)) {
      const Wd = 96 + v * 20, Ht = 40; let sd = 911 + v * 37; const rr = () => { sd = (sd * 16807) % 2147483647; return sd / 2147483647; };
      const bumps = []; for (let k = 0; k < 5 + v; k++) bumps.push([8 + rr() * (Wd - 16), 6 + rr() * 9, 9 + rr() * 14]);
      const topAt = x => { let tp = 26 - Math.min(10, Math.min(x, Wd - 1 - x) / 3); for (const [bx, bh, bw] of bumps) tp = Math.min(tp, 22 - bh * Math.sqrt(Math.max(0, 1 - ((x - bx) / bw) ** 2)) - (bh > 10 ? 3 : 0)); return Math.max(1, tp); };
      pixTex(this, 'stcl' + v, Wd, Ht, put => {
        for (let x = 0; x < Wd; x++) {
          const tp = Math.round(topAt(x)), edge = Math.min(x, Wd - 1 - x), bot = 27 + Math.round(Math.sin(x * 0.37 + v) * 1.5) - (edge < 6 ? 6 - edge : 0);
          for (let y = tp; y <= bot; y++) {
            const u = (y - tp) / Math.max(1, bot - tp), up = topAt(x - 2) > topAt(x) ? 1 : 0;        // u: down through the cloud; up: a lump's sunward (left) slope
            let c = u < 0.18 + up * 0.15 ? 0xb8c0d0 : u < 0.45 ? 0x9098aa : u + bay(x, y) * 0.25 < 0.82 ? 0x707888 : 0x50586a;
            if (y === tp || y === bot) c = 0x2a3040;                                                   // a hand-drawn dark outline
            put(x, y, c);
          }
          if (x % 3 === v % 3 || x % 7 === 0) for (let y = bot + 1; y < Ht; y++) if (bay(x, y) * 1.4 > (y - bot) / (Ht - bot) && (y + x) % 2 === 0) put(x, y, 0x707888);   // rain hanging off it
        }
      });
    }
    A.clouds = []; for (let i = 0; i < 11; i++) {
      const im = this.add.image(0, 0, 'stcl' + (i % 3)).setOrigin(0.5, 0.7).setDepth(i % 2 ? 1.13 : 1.12);
      A.clouds.push({ im, a: STORM_AT + (i / 10 * 2 - 1) * STORM_OUT * 0.95 + rnd(-0.05, 0.05), h: WL + 24 + (i % 3) * 8 + rnd(0, 5), ph: rnd(0, 6), sc: rnd(0.85, 1.15), dk: i % 2 ? 0x8a92a8 : 0x6a7288 });
    }
    A.spray = 0;
  },
  // new enemies on an ocean world: ships on the waterline, flyers above it, swimmers below
  armadaSetup(e, kind) {
    if (kind === 'ironclad' || (e.type === 'boss' && e.ai === 'dreadnought')) {
      const big = e.type === 'boss';
      e.h = WL; e.phased = true; e.noStomp = true; e.ship = { big, dir: Math.random() < 0.5 ? -1 : 1, fireCd: rnd(1.5, 2.6), chargeCd: rnd(1, 2), torpCd: 6, smoke: 0, bob: rnd(0, 6) };
      const keelX = big ? [60, 115, 170] : [70], w = big ? 230 : 140, wl = big ? 76 : 58;
      e.keels = keelX.map(x => ({ dx: (x - w / 2), dh: -(12 + 2) , hp: big ? e.maxHp / 3 : e.maxHp, flash: 0, dead: false }));
      e.spr.setOrigin(0.5, wl / (big ? 104 : 82)).setDepth(4.9);
      e.ov = e.ov || {};
      e.keels.forEach((K, i) => { K.max = K.hp; const g = this.add.image(0, 0, 'keelglow').setDepth(5.0).setBlendMode(Phaser.BlendModes.ADD), pl = this.add.image(0, 0, 'keelplate').setDepth(5.02), cr = this.add.image(0, 0, 'keelcrack').setDepth(5.03).setVisible(false); e.ov['keel' + i] = g; e.ov['kplate' + i] = pl; e.ov['kcrack' + i] = cr; g.bsx = g.bsy = pl.bsx = pl.bsy = cr.bsx = cr.bsy = (e.spr.bsx || 1) * 1.1; K.spr = g; K.plate = pl; K.crack = cr; K.smoke = 0; });
    } else if (kind === 'torprat') {
      e.h = rnd(40, WL - 40); e.tp = { st: 'cruise', t: rnd(1.2, 2.2), off: rnd(-1, 1) * 140, vt: 0, vh: 0 };
    } else if (kind === 'sharkrat') {
      e.h = rnd(50, WL - 50); e.shark = { st: 'circle', t: rnd(1.5, 2.5), ang: rnd(0, 6), sd: Math.random() < 0.5 ? -1 : 1 };
    } else if (kind === 'nibbler') {                   // schools: each one turns up near the last one spawned
      const A = this.az, L = A.lastFish && this.t - A.lastFish.t < 0.6 ? A.lastFish : null;
      if (L) e.theta = wrap(L.theta + rnd(-30, 30) / R);
      e.h = L ? Math.max(20, Math.min(WL - 20, L.h + rnd(-25, 25))) : rnd(40, WL - 40);
      A.lastFish = { theta: e.theta, h: e.h, t: this.t };
      e.fish = { ph: rnd(0, 6), cd: rnd(0.5, 1.5), dash: 0, vt: 0, vh: 0, off: rnd(-1, 1) * 70, offH: rnd(-30, 50) };
      if (Math.random() < 0.5) { e.spr.setTexture('nibbler_c'); e.fishBlue = true; }
    } else if (kind === 'flyer' || kind === 'drone') {
      e.h = e.baseH = WL + rnd(70, 170);
    }
  },
  armadaAI(e, dt, P) {
    const k = e.spr.bsx || 1, under = P.h < WL - 10;
    if (e.ship) {
      const S = e.ship, toP = angDiff(P.theta, e.theta), dist = Math.abs(toP) * R;
      // sail: close in when he's far, drift and turn round when he's close; ride the swell
      if (dist > (S.big ? 160 : 260)) S.dir = Math.sign(toP) || 1; else if (Math.random() < dt * 0.15) S.dir = -S.dir;
      e.theta = wrap(e.theta + S.dir * (S.big ? 26 : 38) / R * dt);
      S.bob += dt;
      { // ride the swell: up and down with the sea under the hull, pitched to its slope (tossed about in the storm)
        const hw = (S.big ? 90 : 55) / R, wf = this.waveAt(wrap(e.theta + hw)), wb = this.waveAt(wrap(e.theta - hw)), sk = this.stormK(e.theta);
        e.h = WL + (wf + wb) * 0.5 * (S.big ? 0.6 : 0.85) + Math.sin(S.bob * 1.6) * 2.5;
        e.spr.rotation = Math.sin(S.bob * 1.1) * 0.03 + Math.atan2(wf - wb, 2 * hw * R) * (S.big ? 0.5 : 0.8) * (0.4 + 0.6 * sk);
      }
      e.spr.setFlipX(S.dir < 0);
      const fl = S.dir < 0 ? -1 : 1;
      if (S.big && game.textures.exists('dn_k0')) {          // (v3.234) its frames: crew and flag going; the guns cocked up a moment before a broadside, then the recoil
        const f = S.fireT > this.t ? 'dn_fire' : (S.fireCd < 0.55 && dist < 520 && this.state === 'play') ? (Math.floor(this.t * 12) % 2 ? 'dn_aim' : 'dn_k1') : 'dn_k' + (Math.floor(this.t * 3) % 4);
        if (e.spr.texture.key.replace(/@d$/, '') !== f) e.spr.setTexture(f);
      }
      if ((S.smoke -= dt) <= 0) { S.smoke = 0.12; const im = this.add.image(0, 0, 'puff').setDepth(4.8).setTint(Math.random() < 0.5 ? 0x3a3a48 : 0x6a6a7a).setAlpha(0.6); im.bsx = im.bsy = rnd(0.25, 0.4); this.parts.push({ theta: wrap(e.theta + fl * ((S.big ? 1 : -1) * (S.big ? 8 : 6)) * k / (R + e.h)), h: e.h + (S.big ? 62 : 52) * k, vt: -S.dir * 30, vh: rnd(30, 55), life: rnd(1, 1.6), noGrav: true, grow: 1.8, spr: im }); }
      // keels: follow the hull, pulse
      for (const K of e.keels) {                         // keels: follow the hull. Star Fox style: green -> amber -> red, cracks, smoke; blown off = a smoking hole
        K.flash = Math.max(0, K.flash - dt); K.theta = wrap(e.theta + fl * K.dx * k / (R + e.h)); K.h = e.h + K.dh * k;
        const f = Math.max(0, K.hp / K.max), col = f > 0.66 ? 0x7dff6a : (f > 0.33 ? 0xffb03a : 0xff3a2a), crit = f <= 0.33 && !K.dead;
        if (!K.spr) continue;
        this.place(K.spr, K.theta, K.h, 0); this.place(K.plate, K.theta, K.h, 0); this.place(K.crack, K.theta, K.h, 0);
        if (K.dead) {
          K.spr.setVisible(false); K.crack.setVisible(false); K.plate.setTexture('keelhole').clearTint().setVisible(true);
          if ((K.smoke -= dt) <= 0) { K.smoke = 0.09; this.burst(K.theta, K.h - 4, 'bubl', 1, 0.6); if (Math.random() < 0.4) this.burst(K.theta, K.h, 'spark', 1, 0.4); }   // leaking: bubbles pour out, embers
          continue;
        }
        if (Math.abs(angDiff(K.theta, this.viewT())) > 1.45) { K.spr.setVisible(false); K.plate.setVisible(false); K.crack.setVisible(false); continue; }   // round the far side
        K.plate.setVisible(true); K.spr.setVisible(true);
        if (K.flash > 0) K.plate.setTintFill(0xffffff); else K.plate.setTint(crit && Math.floor(this.t * 10) % 2 ? 0xffffff : col);
        K.spr.setTint(col).setAlpha(K.flash > 0 ? 1 : 0.45 + 0.35 * Math.sin(this.t * (crit ? 16 : 6))).setScale((K.spr.bsx || 1) * this.zoom * (K.flash > 0 ? 1.5 : 1.2));   // (v2.84: from the base scale - it used to multiply its own scale, and while the ship was round the far side, place() left it alone, so it grew x1.2 every frame into a screen-filling green flash)
        K.crack.setVisible(f <= 0.66).setAlpha(f <= 0.33 ? 1 : 0.6);
        if (f <= 0.66 && (K.smoke -= dt) <= 0) { K.smoke = crit ? 0.07 : 0.22; this.burst(K.theta, K.h, crit ? 'spark' : 'bubl', 1, 0.5); }
      }
      if (this.state !== 'play') return;
      // the deck guns: an arcing cannonball at him (a broadside of three from the Dreadnought)
      if ((S.fireCd -= dt) <= 0 && dist < 520) {
        S.fireCd = (S.big ? rnd(2.4, 3.2) : rnd(2.6, 3.6)) * (P.h > WL ? 0.5 : 1);   // (above the water the guns are on him: twice as often)
        const n = S.big ? 3 : 1;
        for (let i = 0; i < n; i++) {
          const gx = wrap(e.theta + fl * (S.big ? (i - 1) * 50 : 52) * k / (R + e.h)), gh = e.h + 34 * k, tx = angDiff(P.theta, gx) * R + (P.h > WL ? P.vx * 1.1 : 0) + (i - (n - 1) / 2) * 60, T = 1.25 + i * 0.12, g = 430;
          const tgtH = Math.max(WL + 4, P.h + 20), vh = ((tgtH - gh) + 0.5 * g * T * T) / T;
          const b = this.addEBullet('cannonball', gx, gh, tx / T, vh, 9, 6); b.grav = g; b.cball = true; b.shootable = true; b.spr.bsx = b.spr.bsy = 1.4;
          this.muzzleFlash(gx, gh); this.burst(gx, gh, 'spark', 4, 0.6);
        }
        Sound.sfx('crash'); this.cameras.main.shake(70, 0.003); S.fireT = this.t + 0.22;
        if (S.big) { e.spr.hsq = 0.6; for (let i = 0; i < 3; i++) this.burst(wrap(e.theta + fl * (i - 1) * 50 * k / (R + e.h)), e.h + 40 * k, 'puff', 2, 0.5); }   // the whole ship shudders; gun smoke
      }
      // depth charges on anyone swimming underneath
      if (under && (S.chargeCd -= dt) <= 0 && dist < (S.big ? 260 : 160)) {
        S.chargeCd = S.big ? 1.6 : 2.4;
        for (let i = 0; i < (S.big ? 2 : 1); i++) { const b = this.addEBullet('dcharge', wrap(e.theta + (S.big ? (i ? 40 : -40) : 0) * k / (R + e.h)), e.h - 20 * k, rnd(-15, 15), -40, 13, 12); b.dcharge = true; b.spinV = 0.8; b.shootable = true; }
        Sound.sfx('clunk'); this.burst(e.theta, e.h - 14, 'bubl', 6, 0.8);
      }
      // the Dreadnought launches torpedo rats
      if (S.big && (S.torpCd -= dt) <= 0 && this.enemies.length < 9) { S.torpCd = rnd(5, 7); if (Math.random() < 0.5) this.spawnEnemy('torprat'); else for (let i = 0; i < 4; i++) this.spawnEnemy('nibbler'); }
      return;
    }
    if (e.fish) {                                        // NIBBLER: swarm round him (each keeps its own spot), wobble, peck when close
      const F = e.fish, prev = e.theta;
      F.ph += dt; F.cd -= dt;
      const tt = wrap(P.theta + (F.off + Math.sin(F.ph * 1.7) * 30) / R), th = Math.max(16, Math.min(WL - 16, (under ? P.h + 26 : WL - 40) + F.offH + Math.sin(F.ph * 2.3) * 14));
      if (F.dash > 0) { F.dash -= dt; e.theta = wrap(e.theta + F.vt / R * dt); e.h = Math.max(12, Math.min(WL - 10, e.h + F.vh * dt)); }
      else {
        e.theta = wrap(e.theta + Math.max(-1, Math.min(1, angDiff(tt, e.theta) * R / 60)) * 120 / R * dt);
        e.h += Math.max(-1, Math.min(1, (th - e.h) / 30)) * 90 * dt;
        const ex = angDiff(P.theta, e.theta) * R, ey = P.h + 26 - e.h, d = Math.hypot(ex, ey);
        if (under && d < 90 && F.cd <= 0) { F.cd = rnd(1.4, 2.2); F.dash = 0.32; F.vt = ex / d * 280; F.vh = ey / d * 280; }   // a darting peck
      }
      const mv = angDiff(e.theta, prev) * R; if (Math.abs(mv) > 0.1) e.spr.setFlipX(mv < 0);
      const fr = (Math.floor(this.t * 9 + F.ph * 3) % 2) ? 1 : 0; e.spr.setTexture((e.fishBlue ? (fr ? 'nibbler_d' : 'nibbler_c') : (fr ? 'nibbler_b' : 'nibbler')));
      e.spr.rotation = Math.sin(F.ph * 6) * 0.12;
      return;
    }
    if (e.shark) {                                       // SHARK RAT: circles him, a twitch, then a lunge, jaws wide. Above water: the fin cuts along the surface after him.
      const Sh = e.shark, prev = e.theta, prevH = e.h;
      Sh.t -= dt; Sh.ang += dt * 1.3 * Sh.sd;
      if (Sh.st === 'circle') {
        const tth = wrap(P.theta + Math.cos(Sh.ang) * 150 / R), th = under ? Math.max(24, Math.min(WL - 24, P.h + 26 + Math.sin(Sh.ang) * 70)) : WL - 12;
        e.theta = wrap(e.theta + Math.max(-1, Math.min(1, angDiff(tth, e.theta) * R / 60)) * 150 / R * dt); e.h += Math.max(-1, Math.min(1, (th - e.h) / 30)) * 110 * dt;
        const d = dist2(e.theta, e.h, P.theta, P.h + 26);
        if (Sh.t <= 0 && (under || P.h < WL + 20) && d < 260 * 260) { Sh.st = 'tell'; Sh.t = 0.45; Sound.sfx('charge'); }
      } else if (Sh.st === 'tell') {
        e.theta = wrap(e.theta + Math.sin(this.t * 70) * 0.7 / R);
        if (Sh.t <= 0) { Sh.st = 'lunge'; Sh.t = 0.5; const ex = angDiff(P.theta, e.theta) * R, ey = P.h + 26 - e.h, L = Math.hypot(ex, ey) || 1; Sh.vt = ex / L * 400; Sh.vh = ey / L * 400; Sound.sfx('whoosh'); }
      } else {
        e.theta = wrap(e.theta + Sh.vt / R * dt); e.h = Math.max(14, Math.min(WL - 6, e.h + Sh.vh * dt));
        if (Math.random() < dt * 30) this.burst(e.theta, e.h, 'bubl', 1, 0.5);
        if (Sh.t <= 0) { Sh.st = 'circle'; Sh.t = rnd(2.4, 3.4); }
      }
      const mv = angDiff(e.theta, prev) * R; if (Math.abs(mv) > 0.2) e.spr.setFlipX(mv < 0);
      e.spr.setTexture(Sh.st === 'lunge' || (Sh.st === 'tell' && Math.floor(this.t * 12) % 2) ? 'sharkrat_b' : 'sharkrat');
      e.spr.rotation = (mv < 0 ? -1 : 1) * Math.atan2(e.h - prevH, Math.abs(mv) + 0.01) * 0.5;
      if (e.h > WL - 18 && Math.random() < dt * 10) this.waterSplash(e.theta, 1);              // the fin slicing the surface
      return;
    }
    if (e.tp) {                                          // TORPEDO RAT
      const T = e.tp, prev = { th: e.theta, h: e.h };
      T.t -= dt;
      if (T.st === 'cruise') {
        const tth = wrap(P.theta + T.off / R), th = under ? Math.max(30, Math.min(WL - 30, P.h + 20)) : WL - 50;
        e.theta = wrap(e.theta + Math.max(-1, Math.min(1, angDiff(tth, e.theta) * R / 80)) * 90 / R * dt); e.h += Math.max(-1, Math.min(1, (th - e.h) / 40)) * 70 * dt;
        if (T.t <= 0 && under) { T.st = 'aim'; T.t = 0.55; T.lock = { th: P.theta, h: P.h + 22 }; Sound.sfx('charge'); }
      } else if (T.st === 'aim') {                        // lining up: it shudders, the prop spins up, bubbles stream back
        e.theta = wrap(e.theta + Math.sin(this.t * 60) * 0.6 / R);
        if (Math.random() < dt * 30) this.burst(e.theta, e.h, 'bubl', 1, 0.5);
        if (T.t <= 0) { T.st = 'dash'; T.t = 1.1; const ex = angDiff(T.lock.th, e.theta) * R, ey = T.lock.h - e.h, L = Math.hypot(ex, ey) || 1; T.vt = ex / L * 330; T.vh = ey / L * 330; Sound.sfx('whoosh'); }
      } else {                                            // DASH
        e.theta = wrap(e.theta + T.vt / R * dt); e.h += T.vh * dt;
        if (Math.random() < dt * 40) { const im = this.add.image(0, 0, 'bubl').setDepth(4.7); im.bsx = im.bsy = rnd(0.6, 1.2); this.parts.push({ theta: e.theta, h: e.h, vt: -T.vt * 0.1 + rnd(-20, 20), vh: rnd(10, 40), life: rnd(0.5, 0.9), noGrav: true, spr: im }); }
        if (T.t <= 0 || e.h < 12 || e.h > WL - 8) { T.st = 'cruise'; T.t = rnd(1.4, 2.4); T.off = rnd(-1, 1) * 150; e.h = Math.max(14, Math.min(WL - 10, e.h)); }
      }
      const mv = angDiff(e.theta, prev.th) * R, mh = e.h - prev.h;
      if (Math.abs(mv) > 0.2) e.spr.setFlipX(mv < 0);
      e.spr.rotation = (mv < 0 ? -1 : 1) * Math.atan2(mh, Math.abs(mv) + 0.01) * 0.6;
    }
  },
  // a player shot against the ironclads: the keel takes it, the iron above just rings
  armadaHit(theta, h, rad, dmg) {
    for (const e of this.enemies) {
      if (!e.ship || e.hp <= 0) continue;
      for (const K of e.keels) {
        if (K.dead || K.theta === undefined) continue;
        const kr = 11 * (e.spr.bsx || 1);                 // (v2.66: a smaller target)
        if (dist2(theta, h, K.theta, K.h) > (kr + rad) * (kr + rad)) continue;
        const d = Math.min(dmg, K.hp); K.hp -= d; K.flash = 0.08; e.flash = 0.06; Sound.sfx('tink'); this.burst(theta, h, 'spark', 4, 0.6);
        e.hp = e.keels.reduce((sum, q) => sum + Math.max(0, q.hp), 0);
        if (K.hp <= 0) {                                  // a keel blown open: flooding, a list, a burst of bubbles
          K.dead = true; K.hp = 0; this.bang(K.theta, K.h, 34); this.burst(K.theta, K.h, 'bubl', 28, 1.8); this.burst(K.theta, K.h, 'spark', 14, 1.4); this.addLight(K.theta, K.h, 110, 0xffa030, 1, 0.4); Sound.sfx('crash'); Sound.sfx('boom'); this.cameras.main.shake(200, 0.01); this.hitStop = Math.max(this.hitStop || 0, 0.08);
          if (e.ship.big && e.keels.some(q => !q.dead)) this.banner('A KEEL IS BREACHED! ' + e.keels.filter(q => !q.dead).length + ' TO GO');
        }
        e.hp = e.keels.reduce((sum, q) => sum + Math.max(0, q.hp), 0); if (e.keels.every(q => q.dead)) e.hp = 0;
        return true;
      }
      const k = e.spr.bsx || 1, half = (e.ship.big ? 104 : 62) * k;          // the hull: shots spark off the iron
      if (Math.abs(angDiff(theta, e.theta)) * (R + h) < half && h > e.h - 14 * k && h < e.h + (e.ship.big ? 50 : 40) * k) {
        this.burst(theta, h, 'spark', 3, 0.5); if (Math.random() < 0.3) Sound.sfx('tink');
        if (!this.keelTip && h > WL) { this.keelTip = true; this.popup(e.theta, e.h + 80, 'TOO THICK! HIT THE KEEL!', '#ffd23f'); }
        return true;
      }
    }
    return false;
  },
  armadaUpdate(dt) {
    const A = this.az, P = this.pl; if (!A) return;
    A.t += dt;
    // enemy shots meeting the water: a splash, then they slow right down and sink. Depth charges go off near him.
    for (const b of this.eBullets) {
      if (b.h < WL && !b.wet) { b.wet = true; this.waterSplash(b.theta, 6); b.vt *= 0.35; b.vh *= 0.25; b.grav = (b.grav || 0) * 0.12; b.life = Math.min(b.life, 4); }
      if (b.dcharge) {
        b.spr.setTint(Math.floor(this.t * 6) % 2 ? 0xffffff : 0xff8a7a);
        const near = dist2(b.theta, b.h, P.theta, P.h + 22) < 46 * 46;
        if (near || b.h <= 12 || b.life <= 0.05) {
          b.life = 0; this.bang(b.theta, b.h, 30); this.burst(b.theta, b.h, 'bubl', 20, 1.5); Sound.sfx('crash'); this.cameras.main.shake(140, 0.008);
          this.blastRing(b.theta, b.h, 42, 0x9fe8ff);                                     // (v3.230) the blast's real reach, drawn
          if (dist2(b.theta, b.h, P.theta, P.h + 22) < 54 * 54 && P.invuln <= 0 && this.state === 'play') this.hurt();
        }
      }
    }
    // bubbles off his shots under water
    for (const b of this.pBullets) if (b.h < WL && Math.random() < dt * 30) { const im = this.add.image(0, 0, 'bubl').setDepth(7.6); im.bsx = im.bsy = rnd(0.4, 0.8); this.parts.push({ theta: b.theta, h: b.h, vt: rnd(-15, 15), vh: rnd(20, 50), life: rnd(0.4, 0.8), noGrav: true, spr: im }); }
    // and off Chris, and the odd stream from the seabed
    if (P.h < WL - 20 && Math.random() < dt * 4) { const im = this.add.image(0, 0, 'bubl').setDepth(7.6); this.parts.push({ theta: wrap(P.theta + (P.facing || 1) * 8 / R), h: P.h + 52, vt: rnd(-8, 8), vh: rnd(40, 70), life: 1.2, noGrav: true, spr: im }); }
    if ((A.bub -= dt) <= 0) { A.bub = rnd(0.08, 0.2); const im = this.add.image(0, 0, 'bubl').setDepth(1.2); im.bsx = im.bsy = rnd(0.4, 1.1); this.parts.push({ theta: wrap(P.theta + rnd(-1, 1) * this.visHalf), h: rnd(0, 30), vt: rnd(-6, 6), vh: rnd(25, 60), life: rnd(2.5, 3.5), noGrav: true, spr: im }); }
  },
  // swimming (called from updatePlayer, before gravity): sets P.swim
  oceanSwim(P, inp, dt) {
    const was = !!P.swim, surf = WL + this.waveAt(P.theta); P.swim = P.h < surf - 4;
    P.splashCd = Math.max(0, (P.splashCd || 0) - dt);
    if (P.swim !== was) {
      if (P.splashCd <= 0) { P.splashCd = 0.35; this.bigSplash(P.theta, Math.min(1, (Math.abs(P.vh) + Math.abs(P.vx) * 0.3) / 420), P.swim, P.vx); }
      if (!P.swim) P.dripT = 1.1;                                                      // out: he streams water for a moment
      if (P.swim) { P.vh *= 0.35; } else if (P.vh > 120 && inp.jump) { P.vh = Math.max(P.vh, 440); P.jetArmed = true; P.holdT = 99; this.banner('BREACH!'); }   // out of the water with a kick
    }
    // AIR: 15 s under water; 2.5 s above it fills him back up. Out of air: a heart every 1.4 s until he surfaces.
    if (P.air === undefined) P.air = 1;
    if (!P.swim) {
      P.air = Math.min(1, P.air + dt / 2.5); P.drownT = 0;
      if (P.dripT > 0) { P.dripT -= dt; if ((P.dripK = (P.dripK || 0) - dt) <= 0) { P.dripK = 0.04 + (1.1 - P.dripT) * 0.08;   // drips, thinning out
        const im = this.add.image(0, 0, 'wdrop').setDepth(7.7); im.bsx = im.bsy = rnd(0.4, 0.9);
        this.parts.push({ theta: wrap(P.theta + rnd(-12, 12) / R), h: P.h + rnd(8, 60), vt: P.vx * 0.5 + rnd(-20, 20), vh: rnd(-60, 30), life: rnd(0.4, 0.8), spr: im }); } }
      return;
    }
    P.air = Math.max(0, P.air - dt / 15);
    if (P.air < 0.34 && (P.airBeep = (P.airBeep || 0) - dt) <= 0) { P.airBeep = P.air > 0 ? 0.6 : 0.3; Sound.sfx('blip'); if (!this.airTip) { this.airTip = true; this.banner('AIR!'); } }
    if (P.air <= 0 && this.state === 'play') { P.drownT = (P.drownT || 0) - dt; if (P.drownT <= 0) { P.drownT = 1.4; P.invuln = 0; this.hurt(); this.burst(P.theta, P.h + 50, 'bubl', 14, 1.2); } }
    P.thrusting = false; if (this.jetOn) { this.jetOn = false; Sound.jet(false); }
    P.fuel = Math.min(1, P.fuel + CFG.jetRegen * 0.6 * dt);
    // SWIMMING IS HARD WORK: no running about under water. He swims in STROKES - a surge on each pull, then a
    // glide that the water drags away - so he's slow (under half his running speed), slow to get going and slow to turn
    // round (the momentum has to die first). Tap JUMP for a big kick upward, but only once a stroke has finished;
    // hold it to paddle up, hold DOWN to dive. The arms and legs (chris.js) follow the same stroke.
    const ax = (inp.right ? 1 : 0) - (inp.left ? 1 : 0), working = ax !== 0 || inp.jump || inp.down;
    const was2 = P.swimPh || 0; P.swimPh = was2 + dt * (working ? 6.283 / 0.75 : 6.283 / 1.8);           // one stroke every 0.75s (treading water: slowly)
    const pull = Math.max(0, Math.sin(P.swimPh)), surge = 0.3 + 0.7 * pull;                                  // the power of this moment in the stroke
    if (working && Math.floor(P.swimPh / 6.283 + 0.25) !== Math.floor(was2 / 6.283 + 0.25)) { this.burst(P.theta, P.h + 30, 'bubl', 2, 0.5); }   // a puff of bubbles on each pull
    const TOP = CFG.runSpeed * 0.6, A = TOP * 1.9 / 0.56;                                                    // (A: so the surge-and-glide averages out at TOP)
    if (ax) { P.vx += ax * A * surge * dt; if (Math.sign(P.vx) !== ax) P.vx *= Math.exp(-1.2 * dt); }       // turning round: fighting your own momentum
    P.vx *= Math.exp(-(ax ? 1.9 : 2.4) * dt);
    P.vx = Math.max(-TOP * 1.25, Math.min(TOP * 1.25, P.vx));
    P.strokeCd = Math.max(0, (P.strokeCd || 0) - dt);
    // PUMP IT, Mario-style: every tap of JUMP is a stroke - a kick upward AND a shove the way you're
    // holding - and you can tap them out quickly (one every 0.2s). Tapping fast is the quick way to swim; just holding
    // a direction is a slower cruise.
    if (inp.jump && !P.swimJ && P.strokeCd <= 0) { P.strokeCd = 0.2; P.vh = Math.max(P.vh, 0) * 0.6 + 170; if (ax) P.vx += ax * TOP * 0.45; P.swimPh = 6.283 * Math.ceil(P.swimPh / 6.283) - 1.2; Sound.sfx('bubble'); this.burst(P.theta, P.h + 10, 'bubl', 5, 0.7); }   // a kick (and the stroke jumps to its pull)
    if ((inp.jump || inp.down || Math.abs(P.vx) > 50) && (P.blubT = (P.blubT || 0) - dt) <= 0) { P.blubT = rnd(0.3, 0.5); Sound.sfx('bubble'); }   // bubbly while he swims
    P.swimJ = !!inp.jump;
    if (inp.jump) P.vh = Math.max(P.vh, Math.min(P.vh + 360 * surge * dt, 170));       // hold it: paddle up, in surges
    if (inp.down) P.vh = Math.min(P.vh, Math.max(P.vh - 300 * surge * dt, -150));     // hold DOWN: dive
    P.vh *= Math.exp(-2.6 * dt);                                                       // the water drags
    // THE STORM: near the surface on the storm side the swell heaves him up and down and a current shoves him along
    { const sk = this.stormK(P.theta), near = Math.max(0, Math.min(1, 1 - (surf - P.h) / 90));
      if (sk > 0.02 && near > 0) {
        const lift = (this.waveAt(P.theta, this.t + 0.05) - this.waveAt(P.theta)) / 0.05;                 // which way the sea above him is moving
        P.vh += lift * 2.2 * sk * near * dt * 6; P.vx += Math.sin(this.t * 0.6) * 70 * sk * near * dt;
      } }
    P.vh = Math.max(-200, Math.min(P.vh, 420));
    P.jetArmed = true; P.holdT = 99;                                                   // (so the jet lights the moment he breaks the surface)
    P.diving = false;
  },
  // under water he isn't standing up: he leans forward into the stroke (more the faster he goes, less as he
  // swims up, more as he dives), turning about his middle, with a slow bob. Firing straightens him up a lot, so the gun
  // still points where the shots go.
  rigSwim(P) {
    const r = this.rig.root, sw = !!P.swim && this.state !== 'gameover', dt = this.lastDt || 0.016;
    const tgt = sw ? Math.max(-0.3, Math.min(0.85, 0.15 + 0.7 * Math.min(1, Math.abs(P.vx) / (CFG.runSpeed * 0.42)) - P.vh / 420)) * ((P.firing || 0) > 0 ? 0.3 : 1) : 0;
    P.swimLean = (P.swimLean || 0) + (tgt - (P.swimLean || 0)) * Math.min(1, dt * 5);
    const a = P.swimLean * (P.facing || 1) + (sw ? Math.sin(this.t * 2) * 0.04 : 0);
    if (Math.abs(a) < 0.001) return;
    const ch = 34 * this.zoom * (this.giantK || 1), r0 = r.rotation, px = r.x + Math.sin(r0) * ch, py = r.y - Math.cos(r0) * ch, r1 = r0 + a;
    r.setPosition(px - Math.sin(r1) * ch, py + Math.cos(r1) * ch).setRotation(r1);
  },
  fishPop(e) {                                          // the little ones go POP: a ring of bubbles, a flash, a high blip (the combo does the rest)
    Sound.sfx('fishpop'); this.burst(e.theta, e.h, 'bubl', 12, 1.2); this.addLight(e.theta, e.h, 50, e.fishBlue ? 0x8ae8ff : 0xffc85a, 0.8, 0.2);
    for (let k = 0; k < 6; k++) { const a = k / 6 * 6.283, im = this.add.image(0, 0, 'wdrop').setDepth(7.7).setTint(e.fishBlue ? 0x8ae8ff : 0xffc85a); this.parts.push({ theta: e.theta, h: e.h, vt: Math.cos(a) * 120, vh: Math.sin(a) * 120, life: 0.35, noGrav: true, spr: im }); }
  },
  // A PROPER SPLASH going in or coming out, sized by how hard he hit the water (k 0..1): a crown of
  // droplets thrown out and up (carried along the way he was going), a spout straight up when it's a big one, rings
  // running out along the surface, a white burst of foam, and going in, a cloud of bubbles chasing him down
  bigSplash(theta, k, into, vx) {
    k = Math.max(0.25, k);
    const n = Math.round(8 + 16 * k), sh = WL + 2 + this.waveAt(theta);
    for (let i = 0; i < n; i++) { const im = this.add.image(0, 0, 'wdrop').setDepth(7.7); im.bsx = im.bsy = rnd(0.7, 1.2 + 0.6 * k);
      this.parts.push({ theta: wrap(theta + rnd(-8, 8) / R), h: sh, vt: rnd(-1, 1) * (60 + 130 * k) + (vx || 0) * 0.3, vh: rnd(150, 240 + 260 * k), life: rnd(0.5, 0.9), spr: im }); }
    if (k > 0.35) for (let i = 0; i < 6; i++) { const im = this.add.image(0, 0, 'wdrop').setDepth(7.7); im.bsx = im.bsy = rnd(1.1, 1.8);
      this.parts.push({ theta: wrap(theta + rnd(-3, 3) / R), h: sh, vt: rnd(-25, 25), vh: rnd(360, 380 + 320 * k), life: rnd(0.6, 1), spr: im }); }
    (this.az.ripples || (this.az.ripples = [])).push({ th: theta, t: 0, k });
    if (into) this.burst(theta, WL - 30, 'bubl', Math.round(6 + 10 * k), 0.8);
    Sound.sfx(k > 0.45 ? 'splash' : 'splat');
  },
  waterSplash(theta, n) {
    for (let k = 0; k < n; k++) { const im = this.add.image(0, 0, 'wdrop').setDepth(7.7); im.bsx = im.bsy = rnd(0.6, 1.3); this.parts.push({ theta: wrap(theta + rnd(-6, 6) / R), h: WL + 2 + this.waveAt(theta), vt: rnd(-90, 90), vh: rnd(140, 320), life: rnd(0.4, 0.7), spr: im }); }
  },
  // the ocean: a translucent ring from the seabed to the waterline, light shafts, a wash in front, a foamy wave crest
  armadaDraw() {
    const A = this.az; if (!A) return;
    { const P = this.pl, g2 = A.air || (A.air = this.add.graphics().setDepth(9.2)); g2.clear();
      if (P.air !== undefined && P.air < 0.999 && this.state === 'play') {
        const q = this.screenPos(P.theta, P.h + 98), n = 5, z2 = this.zoom, low = P.air < 0.34, sh = low ? Math.sin(this.t * 40) * 2 : 0;
        for (let i = 0; i < n; i++) { const x = q.x + (i - (n - 1) / 2) * 14 * z2 + sh, fill = Math.max(0, Math.min(1, P.air * n - i));
          g2.lineStyle(2 * z2, 0x0a1a3a, 0.9).strokeCircle(x, q.y, 5.5 * z2);
          if (fill > 0) { g2.fillStyle(low ? 0xff5a4a : 0x9fe8ff, 0.95).fillCircle(x, q.y, 5 * z2 * fill); g2.fillStyle(0xffffff, 0.9).fillCircle(x - 1.5 * z2, q.y - 1.5 * z2, 1.4 * z2 * fill); }
          g2.lineStyle(1.5 * z2, low ? 0xff8a7a : 0xd8f8ff, 1).strokeCircle(x, q.y, 5 * z2); }
      }
    }
    const z = this.zoom, t = this.t, vt = this.viewT ? this.viewT() : this.pl.theta, span = Math.PI, N = 120;   // (the whole ring: the core's small, the edges of a partial band showed)
    // a ring as a strip of quads: one big polygon round the whole ring sometimes triangulated wrong and flooded
    // half the screen with green-blue for a frame
    const band = (h0, h1) => { const out = [], inn = []; for (let k = 0; k <= N; k++) { const th = vt - span + 2 * span * k / N; out.push(this.screenPos(th, h1 + (h1 >= WL ? this.waveAt(th) : Math.sin(th * 18 + t * 2.2) * 2))); inn.push(this.screenPos(th, h0)); } return { out, inn }; };
    const fillBand = (gr, col, al, B) => { gr.fillStyle(col, al); for (let k = 0; k < N; k++) { const a = B.out[k], b = B.out[k + 1], c = B.inn[k + 1], d = B.inn[k]; gr.fillTriangle(a.x, a.y, b.x, b.y, c.x, c.y); gr.fillTriangle(a.x, a.y, c.x, c.y, d.x, d.y); } };
    const g = A.back; g.clear();
    fillBand(g, 0x0a3a7a, 0.55, band(0, WL * 0.4)); fillBand(g, 0x1a7ac8, 0.42, band(WL * 0.4, WL * 0.75)); fillBand(g, 0x3ad0f0, 0.32, band(WL * 0.75, WL));
    for (const r of A.rays) {                                   // shafts of light from the surface, swaying
      const th = r.a + Math.sin(t * 0.4 + r.ph) * 0.04; if (Math.abs(angDiff(th, vt)) > span) continue;
      const a = this.screenPos(th - r.w * 0.5, WL), b = this.screenPos(th + r.w * 0.5, WL), c = this.screenPos(th + r.w * 0.9 + 0.05, 10), d = this.screenPos(th + r.w * 0.2 + 0.05, 10);
      g.fillStyle(0xc8f8ff, (0.05 + 0.02 * Math.sin(t * 1.3 + r.ph)) * (1 - this.stormK(th))).fillPoints([a, b, c, d], true);   // no sunbeams under the storm
    }
    const f = A.front; f.clear(); fillBand(f, 0x3ad0f0, 0.12, band(0, WL));
    const fo = A.foam; fo.clear();                              // the wave line: a white crest, foam blobs riding it
    const top = [], tops = []; for (let k = 0; k <= N * 2; k++) { const th = vt - span + 2 * span * k / (N * 2), w = this.waveAt(th); top.push(this.screenPos(th, WL + w + Math.sin(th * 41 - t * 3.1) * 1.2)); tops.push(w); }
    fo.lineStyle(7 * z, 0xffffff, 0.35).strokePoints(top, false); fo.lineStyle(3.5 * z, 0xffffff, 1).strokePoints(top, false); fo.lineStyle(1.5 * z, 0x9fe8ff, 1).strokePoints(top.map(q => ({ x: q.x, y: q.y + 3 * z })), false);
    for (let k = 0; k < 40; k++) { const th = vt - span + 2 * span * ((k * 0.618 + t * 0.03) % 1), q = this.screenPos(th, WL + 2 + this.waveAt(th)); fo.fillStyle(0xffffff, 0.85).fillCircle(q.x, q.y, (1.5 + (k % 3)) * z); }
    // splash rings: two little crests running out along the surface either side, and a white burst of foam
    if (A.ripples) for (let i = A.ripples.length - 1; i >= 0; i--) {
      const Q = A.ripples[i]; Q.t += this.lastDt || 0.016; const u = Q.t / 0.9; if (u >= 1) { A.ripples.splice(i, 1); continue; }
      const al = (1 - u) * (0.6 + 0.4 * Q.k), d = (6 + 70 * Q.k) * Math.sqrt(u) + 4;
      for (const sg of [-1, 1]) { const pts = []; for (let j = -2; j <= 2; j++) { const th = Q.th + (sg * d + j * 3) / R; pts.push(this.screenPos(th, WL + this.waveAt(th) + 2 + (2 - Math.abs(j)) * 1.5 * (1 - u))); }
        fo.lineStyle(2.5 * z, 0xffffff, al).strokePoints(pts, false); }
      if (u < 0.35) { const b = 1 - u / 0.35; for (let j = -3; j <= 3; j++) { const th = Q.th + j * (3 + 5 * Q.k) / R, q = this.screenPos(th, WL + this.waveAt(th) + 3); fo.fillStyle(0xffffff, 0.9 * b).fillCircle(q.x, q.y, (2 + 3 * Q.k) * z * (1 - Math.abs(j) / 5)); } }
    }
    // whitecaps: on the storm side every crest that's up high breaks into a ragged cap of foam
    for (let k = 1; k < N * 2; k++) {
      const w = tops[k]; if (w < 8 || w < tops[k - 1] || w < tops[k + 1]) continue;   // a peak, and a tall one
      const th = vt - span + 2 * span * k / (N * 2), sk = this.stormK(th); if (sk < 0.3) continue;
      for (let j = -2; j <= 2; j++) { const q = this.screenPos(th + j * 3 / R, WL + w + 1 - Math.abs(j) * 1.5); fo.fillStyle(0xffffff, 0.9 * sk).fillCircle(q.x, q.y, (2.6 - Math.abs(j) * 0.5) * z); }
      for (let j = 0; j < 4; j++) {   // spray torn off the crest and blown downwind
        const u = ((t * 1.6 + j * 0.25 + k * 0.137) % 1), q = this.screenPos(th + (4 + u * 26) / R, WL + w + 2 + 10 * Math.sin(u * Math.PI) - u * 4);
        fo.fillStyle(0xffffff, 0.75 * sk * (1 - u)).fillRect(q.x - z, q.y - z, 2 * z, 2 * z);
      }
    }
    // THE OVERCAST: strip by strip round the ring, the storm side's sky goes a heavy slate (hiding the nebula),
    // and the water under it murky (it's behind the translucent sea, so the sea reads darker and greyer there)
    const cg = A.cloud; cg.clear();
    { const sky = band(WL - 4, WL + 520), sea = band(0, WL - 4);
      for (let k = 0; k < N; k++) {
        const th = vt - span + 2 * span * (k + 0.5) / N, sk = this.stormK(th); if (sk < 0.02) continue;
        for (const [B, col, al] of [[sky, 0x141a26, 0.88], [sea, 0x0c1420, 0.55]]) {
          const a = B.out[k], b = B.out[k + 1], c = B.inn[k + 1], d = B.inn[k];
          cg.fillStyle(col, al * sk); cg.fillTriangle(a.x, a.y, b.x, b.y, c.x, c.y); cg.fillTriangle(a.x, a.y, c.x, c.y, d.x, d.y);
        }
      }
    }
    // the clouds drift downwind; one that blows out of the storm comes back in upwind of it
    const fl = this.dnFlashA || 0;
    for (const C of A.clouds) {
      C.a += 0.004 * this.lastDt; if (angDiff(C.a, STORM_AT) > STORM_OUT * 0.95) C.a -= STORM_OUT * 1.9;
      const sk = this.stormK(C.a); if (sk < 0.05) { C.im.setVisible(false); continue; }
      this.place(C.im, C.a, C.h + Math.sin(t * 0.4 + C.ph) * 3);
      if (!C.im.visible) continue;
      C.im.setScale(z * C.sc * (0.8 + 0.2 * sk)).setAlpha(Math.min(1, sk * 1.4));
      const lit = Math.min(1, fl * 5), base = C.dk, c = ((((base >> 16) & 255) + (255 - ((base >> 16) & 255)) * lit) << 16) | ((((base >> 8) & 255) + (255 - ((base >> 8) & 255)) * lit) << 8) | ((base & 255) + (255 - (base & 255)) * lit);
      C.im.setTint(c);
    }
  }
};
