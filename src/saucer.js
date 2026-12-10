// LEVEL 10 (the finale, in progress): THE RAT KING'S ROYAL SAUCER (v2.62 - stage 1: the ship, the deck, the crew).
//
// Not a planet: the curved top deck of an enormous flying saucer. Under the bonnet it's still the polar world (a very big
// radius, so the deck is a gentle arc), but only the middle is deck: +-SAUCER_HALF px from the dome. Step off either rim
// and you FALL (a heart, and the tractor beam drops you back on board). Rats can be shoved overboard too.
//
//   THE DOME      in the middle, the Grand Rat-King at the yoke (a first sketch of him: stage 2 is the fight).
//   STEERING      every so often he throws the ship hard over. The deck lights run the way you're about to slide, an
//                 alarm sounds, then everything on deck (Chris, the crew, loose cheddar) slides that way for a few seconds.
//   HATCHES       the crew don't walk in from the sides: four flaps in the deck bang open and they climb out.
//   STRAFING RUN  (from the second wave) an escort fighter screams over and stitches a line of laser bolts along the deck:
//                 red rings mark where each will land.
//   THE CREW      posh: STEWARDS (tailcoat, monocle, a silver cloche), ADMIRALS (bicorne, epaulettes, sabre: tough),
//                 TOFFS (top hat, monocle, floating under a parasol, popping champagne corks).
//
// Still to come: the Rat King fight (his knotted minions for limbs), Bessie in the dome, the ending and credits.

const SAUCER_HALF = 560;                                  // half the deck, px along the surface

function makeSaucerTextures(scene, toonRat) {
  makeKingTextures(scene);
  makeSaucerFlyTextures(scene);
  if (scene.game.__saucerTex) return; scene.game.__saucerTex = true;
  const INK = 0x1a1020, STEEL = [0xdfe6f0, 0x8a94a6, 0x4a5262], DARK = [0x5a6688, 0x2a3044, 0x141826], GOLD = [0xfff0a0, 0xffc83a, 0xb07a1a];
  const BLK = [0x4a4a5e, 0x1e1e2c, 0x0a0a12], RED = [0xff7a5a, 0xd8301a, 0x8a1408], FUR = [0xc4c8dc, 0x868ca6, 0x4a4f6a], PINK = [0xffb0c0, 0xe07a90, 0xa04a60];
  const monocle = (a, x, y, r) => { for (let k = 0; k < 14; k++) { const t = k / 14 * 6.283; a.px(Math.round(x + Math.cos(t) * r), Math.round(y + Math.sin(t) * r), GOLD[1]); } a.px(Math.round(x - r * 0.5), Math.round(y - r * 0.6), 0xffffff); a.line([[x + r * 0.5, y + r], [x + r * 0.2, y + r + 6], [x - 4, y + r + 8]], GOLD[2]); };
  if (toonRat) {
    // ---- STEWARD: tailcoat, bow tie, slicked hair, monocle, a silver cloche carried before him
    [{ f: 0 }, { f: 1, drool: true }, { f: 0, blink: true }, { f: 1, look: 0.3 }].forEach((o, i) => pixSprite(scene, 'steward' + ['', '_b', '_c', '_d'][i], 56, 40, a => {
      const ox = 3, oy = 10, bob = i % 2;
      a.poly([[ox + 3, oy + 26], [ox + 8, oy + 15], [ox + 12, oy + 20]], BLK); a.poly([[ox + 7, oy + 28], [ox + 11, oy + 17], [ox + 15, oy + 22]], BLK);   // coat tails
      toonRat(a, ox, oy, Object.assign({ shell: false }, o));
      a.poly([[ox + 8, oy + 12], [ox + 24, oy + 11], [ox + 27, oy + 16], [ox + 25, oy + 23], [ox + 10, oy + 23], [ox + 7, oy + 18]], BLK);            // the coat
      a.poly([[ox + 22, oy + 13], [ox + 27, oy + 15], [ox + 25, oy + 22], [ox + 21, oy + 21]], [0xffffff, 0xeef2f8, 0xbcc6d6]);                          // shirt front
      a.px(ox + 23, oy + 16, INK); a.px(ox + 23, oy + 19, INK); a.line([[ox + 10, oy + 13], [ox + 20, oy + 12]], 0x6a6a80);                              // studs, a sheen on the shoulder
      a.poly([[ox + 24, oy + 12], [ox + 27, oy + 10], [ox + 27, oy + 14]], RED); a.poly([[ox + 30, oy + 12], [ox + 27, oy + 10], [ox + 27, oy + 14]], RED);   // bow tie
      a.ell(ox + 30, oy + 3, 6, 2.2, BLK); a.px(ox + 28, oy + 2, 0x6a6a80);                                                                              // hair, slicked flat
      monocle(a, ox + 31, oy + 11, 5.4);
      a.line([[ox + 27, oy + 18], [ox + 34, oy + 22], [ox + 40, oy + 21 - bob]], FUR[1], 2);                                                              // the arm
      a.ell(ox + 45, oy + 21 - bob, 8, 1.6, STEEL); a.ell(ox + 45, oy + 16 - bob, 6, 5, STEEL); a.rect(ox + 39, oy + 17 - bob, ox + 51, oy + 20 - bob, STEEL[1]); a.ell(ox + 45, oy + 15 - bob, 5.5, 4, STEEL);   // tray + cloche
      a.px(ox + 45, oy + 10 - bob, GOLD[1]); a.px(ox + 42, oy + 13 - bob, 0xffffff); a.px(ox + 43, oy + 12 - bob, 0xffffff);
      if (i === 1 || i === 3) { a.px(ox + 50, oy + 9, 0xd8dee8); a.px(ox + 51, oy + 7, 0xbcc6d6); }                                                       // a wisp of steam
    }));
    // ---- ADMIRAL: bicorne and plume, navy coat, epaulettes, a sash of medals, a sabre. Big and slow to drop.
    [{ f: 0 }, { f: 1, drool: true }].forEach((o, i) => pixSprite(scene, 'admiral' + (i ? '_b' : ''), 60, 46, a => {
      const ox = 4, oy = 15, NAVY = [0x5a6ac0, 0x2a3478, 0x141a44];
      toonRat(a, ox, oy, Object.assign({ shell: false }, o));
      a.poly([[ox + 7, oy + 11], [ox + 25, oy + 10], [ox + 28, oy + 16], [ox + 25, oy + 24], [ox + 9, oy + 24], [ox + 6, oy + 18]], NAVY);
      a.line([[ox + 9, oy + 13], [ox + 25, oy + 22]], RED[1], 3); a.line([[ox + 9, oy + 12], [ox + 25, oy + 21]], RED[0], 1);                             // the sash
      for (const [x, y, c] of [[14, 18, GOLD[1]], [17, 20, 0xdfe6f0], [20, 22, GOLD[1]]]) { a.px(ox + x, oy + y, c); a.px(ox + x, oy + y + 1, c); }      // medals
      a.ell(ox + 23, oy + 10, 4.5, 2.2, GOLD); for (const x of [20, 22, 24, 26]) a.px(ox + x, oy + 12 + (x % 4 ? 1 : 0), GOLD[2]);                        // epaulette, fringe
      for (const y of [14, 17, 20]) a.px(ox + 26, oy + y, GOLD[0]);                                                                                       // buttons
      a.poly([[ox + 19, oy + 5], [ox + 24, oy - 4], [ox + 31, oy - 8], [ox + 38, oy - 4], [ox + 44, oy + 4], [ox + 38, oy + 3], [ox + 31, oy - 1], [ox + 25, oy + 3]], BLK);   // the bicorne
      a.line([[ox + 20, oy + 5], [ox + 25, oy + 2], [ox + 31, oy - 2], [ox + 38, oy + 2], [ox + 43, oy + 4]], GOLD[1]); a.ell(ox + 31, oy - 4, 2, 2, GOLD);
      a.ell(ox + 29, oy - 10, 4, 3, [0xffffff, 0xeef2f8, 0xbcc6d6]); a.ell(ox + 25, oy - 9, 3, 2, [0xffffff, 0xeef2f8, 0xbcc6d6]); a.px(ox + 31, oy - 12, 0xffffff);   // plume
      a.line([[ox + 38, oy + 16], [ox + 42, oy + 15]], 0xffffff, 1); a.line([[ox + 38, oy + 17], [ox + 34, oy + 18]], 0xffffff, 1);                       // waxed whiskers
      const sy = i ? -2 : 0;
      a.line([[ox + 28, oy + 19], [ox + 34, oy + 21]], FUR[1], 2); a.line([[ox + 35, oy + 20], [ox + 52, oy + 2 + sy]], STEEL[0], 2); a.line([[ox + 36, oy + 21], [ox + 53, oy + 3 + sy]], STEEL[2], 1);   // sabre
      a.ell(ox + 35, oy + 20, 2.6, 2.6, GOLD); a.px(ox + 52, oy + 1 + sy, 0xffffff);
    }));
    // ---- TOFF: top hat, monocle, cravat, floating under a striped parasol (it spins), little rocket spats
    [{ f: 2, tail: 0 }, { f: 3, tail: 1, drool: true }, { f: 4, tail: 2 }, { f: 3, tail: 0, blink: true }].forEach((o, i) => pixSprite(scene, 'toff' + ['', '_b', '_c', '_d'][i], 54, 56, a => {
      const ox = 4, oy = 24, PK = [0xffd0e0, 0xff8ab0, 0xc04a78], WH = [0xffffff, 0xeef2f8, 0xbcc6d6];
      a.line([[ox + 24, oy + 14], [ox + 24, oy - 12]], 0x7a4a1a, 2); a.line([[ox + 24, oy + 14], [ox + 27, oy + 17]], 0x7a4a1a, 2);                       // the parasol's stick
      a.ell(ox + 24, oy - 14, 20, 8, WH);
      for (let k = 0; k < 5; k++) { const x0 = ox + 6 + ((k * 9 + i * 4) % 40); a.poly([[ox + 24, oy - 22], [x0, oy - 9], [x0 + 5, oy - 8]], PK); }       // stripes (they turn)
      for (let x = ox + 6; x <= ox + 42; x += 6) a.ell(x, oy - 8, 3, 2.2, x % 12 ? WH : PK);                                                              // scalloped edge
      a.px(ox + 24, oy - 23, GOLD[1]); a.px(ox + 24, oy - 24, GOLD[0]);
      toonRat(a, ox, oy, Object.assign({ shell: false }, o));
      a.poly([[ox + 22, oy + 12], [ox + 27, oy + 11], [ox + 28, oy + 17], [ox + 24, oy + 19]], WH); a.px(ox + 25, oy + 14, RED[1]);                        // cravat, a ruby pin
      a.rect(ox + 26, oy - 8, ox + 35, oy + 2, BLK[1]); a.rect(ox + 26, oy - 8, ox + 27, oy + 2, BLK[0]); a.rect(ox + 26, oy - 1, ox + 35, oy, RED[1]); a.ell(ox + 30.5, oy + 3, 8, 1.6, BLK); a.px(ox + 28, oy - 6, 0x6a6a80);   // top hat
      monocle(a, ox + 31, oy + 11, 5.4);
      for (const [x, y] of [[12, 28], [24, 28]]) { a.rect(ox + x, oy + y - 1, ox + x + 3, oy + y, WH[1]); a.poly([[ox + x, oy + y + 1], [ox + x + 3, oy + y + 1], [ox + x + 1.5, oy + y + 4 + (i % 2)]], [0xfff6c0, 0xffb52a, 0xff6a1a]); }   // rocket spats
    }));
  }
  // a deck LASER TURRET: an armoured base bolted to the deck, a glass bubble with a rat gunner squinting through
  // it (goggles), and a separate twin-barrelled gun that tracks Chris
  pixSprite(scene, 'lturret', 44, 34, a => {
    a.rrect(2, 22, 41, 33, 3, DARK); a.rect(4, 24, 39, 25, DARK[0]); for (const x of [6, 14, 29, 37]) { a.px(x, 29, STEEL[0]); a.px(x + 1, 30, INK); }
    for (let k = 0; k < 5; k++) { a.poly([[6 + k * 7, 33], [9 + k * 7, 33], [12 + k * 7, 26], [9 + k * 7, 26]], k % 2 ? 0xffc23a : INK); }   // hazard stripes on the base
    a.ell(22, 18, 13, 11, [0x9fd8ff, 0x5a9ac8, 0x2a5a88]);                                                                               // the bubble
    a.ell(22, 18, 6, 5.5, FUR); a.ell(18, 13, 2, 2.4, PINK); a.ell(26, 13, 2, 2.4, PINK); a.ell(22, 18, 4.5, 2.2, 0x2a3044); a.px(20, 18, 0xff3a2a); a.px(24, 18, 0xff3a2a); a.rect(21, 22, 23, 23, 0xfffbe8);   // the gunner, goggles glowing red
    a.ell(16, 11, 3, 2, 0xffffff); a.px(29, 23, 0xffffff);                                                                              // glints on the glass
  });
  pixSprite(scene, 'lturret_gun', 34, 14, a => {                                                         // the gun (pivot at its left end)
    a.rrect(0, 2, 12, 12, 3, STEEL); a.rect(10, 3, 32, 5, DARK[1]); a.rect(10, 9, 32, 11, DARK[1]); a.rect(10, 3, 32, 3, STEEL[0]); a.rect(10, 9, 32, 9, STEEL[0]);
    a.rect(30, 2, 33, 6, 0xff3a2a); a.rect(30, 8, 33, 12, 0xff3a2a); a.px(4, 6, 0xff3a2a);
  });
  pixSprite(scene, 'cork', 10, 13, a => { a.rrect(2, 4, 7, 12, 1, [0xe8c890, 0xc09a58, 0x8a6a30]); a.ell(4.5, 3.5, 4, 3, [0xf0d8a0, 0xc8a060, 0x8a6a30]); a.px(3, 2, 0xfff6d8); a.px(4, 8, 0x8a6a30); a.px(6, 10, 0x8a6a30); });
  pixSprite(scene, 'sbolt', 8, 24, a => { a.rrect(1, 0, 6, 23, 3, [0xffb0a0, 0xff3a2a, 0xa01008]); a.rect(3, 2, 4, 21, 0xffffff); }, 0);
  // an escort fighter: a ball cockpit (a rat squinting out of it) between two cheese-grater wings
  pixSprite(scene, 'sfighter', 46, 28, a => {
    for (const x0 of [0, 37]) { a.poly([[x0, 2], [x0 + 8, 0], [x0 + 8, 27], [x0, 25]], DARK); for (let y = 4; y < 24; y += 4) for (let x = x0 + 2; x < x0 + 7; x += 3) a.px(x, y + (x % 2), 0x0a0c14); a.line([[x0 + 1, 2], [x0 + 1, 24]], STEEL[1]); }
    a.rect(8, 12, 37, 15, STEEL[2]); a.ell(22.5, 14, 9.5, 9.5, STEEL);
    a.ell(22.5, 14, 5.5, 5.5, [0xff8a7a, 0xc0201a, 0x600808]); a.px(20, 13, 0xffffff); a.px(25, 13, 0xffffff); a.px(20, 14, INK); a.px(25, 14, INK); a.rect(21, 17, 24, 17, 0xfffbe8);
    a.px(18, 8, 0xffffff); a.px(19, 7, 0xffffff); a.rect(21, 23, 24, 24, 0xffb52a);
  });
  // deck hatch: shut / ajar / flung open (amber light pouring out)
  [0, 1, 2].forEach(f => pixSprite(scene, 'hatch' + f, 64, 30, a => {
    a.rrect(2, 18, 61, 29, 2, DARK); a.rect(6, 20, 57, 27, f ? 0x0a0c14 : DARK[1]);
    if (f) { a.rect(8, 21, 55, 27, f === 2 ? 0xffb040 : 0xa85a10); a.rect(14, 23, 49, 27, f === 2 ? 0xffe890 : 0xffb040); }
    const flap = (x0, dir) => {
      const pts = f === 0 ? [[x0, 18], [x0 + dir * 26, 18], [x0 + dir * 26, 22], [x0, 22]] : f === 1 ? [[x0, 20], [x0 + dir * 22, 8], [x0 + dir * 24, 12], [x0 + dir * 2, 23]] : [[x0, 21], [x0 + dir * 8, 0], [x0 + dir * 12, 2], [x0 + dir * 3, 23]];
      a.poly(pts, STEEL);
      for (let k = 1; k < 4; k++) { const t = k / 4, x = pts[0][0] + (pts[1][0] - pts[0][0]) * t, y = pts[0][1] + (pts[1][1] - pts[0][1]) * t; a.px(Math.round(x), Math.round(y + 1), k % 2 ? 0xffd23f : INK); a.px(Math.round(x + dir), Math.round(y + 1), k % 2 ? 0xffd23f : INK); }
    };
    flap(6, 1); flap(57, -1);
    for (const x of [3, 60]) { a.px(x, 20, STEEL[0]); a.px(x, 27, STEEL[0]); }
    a.rect(30, 16, 33, 17, f ? 0xff3a2a : 0x7a1a14);                                                                                                       // a warning lamp
  }));
  // the dome: a dark interior, then (drawn over the King) the glass: ribs, a rim, a long glint
  pixSprite(scene, 'sdome_back', 180, 124, a => {
    a.ell(90, 110, 80, 100, [0x3e6e90, 0x1e3c5c, 0x10203a]); a.rect(0, 110, 179, 123, 0x000000);
    a.rrect(2, 106, 177, 123, 4, STEEL); a.rect(4, 115, 175, 117, STEEL[2]);
    for (let x = 10; x < 172; x += 12) { a.px(x, 110, 0xffffff); a.px(x + 1, 111, 0x4a5262); a.rect(x + 4, 119, x + 6, 120, (x / 12) % 2 ? 0xffd23f : 0xff3a2a); }
  }, true, (grid, w, h) => { for (let y = 110; y < 124; y++) for (let x = 0; x < w; x++) if (grid[y * w + x] === 0x000000) grid[y * w + x] = -1; });
  pixSprite(scene, 'sdome_glass', 180, 124, a => {
    for (let k = 0; k <= 200; k++) { const t = Math.PI + k / 200 * Math.PI, x = 90 + Math.cos(t) * 80, y = 110 + Math.sin(t) * 100; a.px(Math.round(x), Math.round(y), 0xd8f0ff); a.px(Math.round(x), Math.round(y) + 1, 0x8ac0e8); }
    for (const m of [-0.55, 0, 0.55]) for (let k = 0; k <= 90; k++) { const t = k / 90 * Math.PI / 2, x = 90 + Math.sin(t) * 80 * m, y = 110 - Math.cos(t) * 100; if (k % 3) a.px(Math.round(x), Math.round(y), 0x9ad0f0); }   // ribs
    for (let k = 0; k < 44; k++) { const t = Math.PI * 1.18 + k / 44 * 0.5, x = 90 + Math.cos(t) * 68, y = 110 + Math.sin(t) * 86; a.px(Math.round(x), Math.round(y), 0xffffff); if (k > 8 && k < 30) a.px(Math.round(x) + 1, Math.round(y), 0xffffff); }   // the glint
    for (const [x, y] of [[132, 42], [134, 44], [140, 58]]) a.px(x, y, 0xffffff);
  }, 0);
  // THE GRAND RAT-KING (a first sketch, seen through the glass): a bloated, mottled head, a crown far too small, one
  // great bloodshot eye and one sunk in fat, rotten buck teeth, ropes of drool, an ermine collar, fat paws on the yoke
  pixSprite(scene, 'sking', 120, 100, a => {
    a.ell(22, 30, 12, 15, PINK); a.ell(22, 31, 6, 9, PINK[2]); a.ell(98, 30, 12, 15, PINK); a.ell(98, 31, 6, 9, PINK[2]); a.poly([[104, 18], [110, 22], [106, 26]], INK);   // ears (one torn)
    a.ell(60, 48, 38, 34, FUR);                                                                                                                             // the head
    a.ell(36, 66, 16, 14, [0xd4d8ec, 0x9aa0b8, 0x5a6080]); a.ell(84, 66, 16, 14, [0xb0b4cc, 0x7a8098, 0x4a4f6a]);                                          // jowls
    for (const [x, y, r] of [[30, 40, 3], [88, 36, 2.4], [74, 74, 2.6], [44, 78, 2], [96, 56, 2]]) { a.ell(x, y, r, r * 0.9, [0xe8a0b0, 0xc06a80, 0x8a3a54]); a.px(x - 1, y - 1, 0xffd0d8); if (r > 2.5) a.line([[x, y - r], [x + 1, y - r - 3]], INK); }   // warts, a hair in the big ones
    for (const [x, y] of [[40, 30], [52, 24], [70, 26], [80, 44], [48, 60], [66, 58]]) a.px(x, y, FUR[2]);                                                   // mange
    a.line([[30, 30], [50, 36]], INK, 4); a.line([[92, 26], [70, 36]], INK, 5);                                                                             // brows
    a.ell(42, 44, 6, 3.4, INK); a.ell(42, 44, 4.6, 2, [0xfff0e0, 0xe8d0c0, 0xc0a090]); a.px(43, 44, INK); a.line([[35, 48], [48, 49]], FUR[2]);              // the small eye, sunk in fat
    a.ell(76, 44, 13.5, 12.5, INK); a.ell(76, 44, 12, 11, [0xffffff, 0xfff0e0, 0xd8c0b0]);                                                                   // the big one
    for (let k = 0; k < 8; k++) { const t = k / 8 * 6.283 + 0.4; a.line([[76 + Math.cos(t) * 11, 44 + Math.sin(t) * 10], [76 + Math.cos(t + 0.3) * 7, 44 + Math.sin(t + 0.3) * 6.5]], 0xe0301a); }
    a.ell(78, 45, 4.5, 5, [0xffd23f, 0xc8901a, 0x7a5210]); a.ell(78, 45, 2, 3, INK); a.px(74, 40, 0xffffff); a.px(75, 40, 0xffffff);
    a.ell(60, 60, 9, 7, PINK); a.px(56, 58, 0xffffff); a.px(57, 62, PINK[2]); a.px(63, 62, PINK[2]);                                                         // a wet pink nose
    for (const sd of [-1, 1]) for (const dy of [-3, 0, 4]) a.line([[60 + sd * 10, 62 + dy * 0.3], [60 + sd * 34, 58 + dy * 2]], 0xe8ecf8);                   // whiskers
    a.poly([[44, 70], [76, 70], [72, 80], [48, 80]], [0x8a1a1a, 0x5a0a0a, 0x2a0404]);                                                                        // the mouth
    a.rect(52, 70, 58, 80, 0xf0e090); a.rect(60, 70, 66, 78, 0xfffbe8); a.line([[59, 70], [59, 80]], 0x8a7a40); a.px(54, 76, 0x8a7a40); a.px(55, 73, 0x6a8a30); a.px(63, 75, 0xc8b060);   // buck teeth, one rotten
    a.line([[48, 80], [47, 90]], 0x9ae8ff); a.px(47, 91, 0xc8f4ff); a.line([[70, 80], [71, 86]], 0x9ae8ff);                                                  // drool
    a.poly([[44, 18], [46, 6], [52, 12], [58, 3], [64, 12], [70, 5], [73, 17]], GOLD); a.rect(45, 16, 72, 19, GOLD[1]); a.px(58, 6, RED[0]); a.px(52, 16, 0x5ce1ff); a.px(64, 16, RED[1]); a.px(58, 17, 0x7dff8a);   // the crown
    a.ell(60, 92, 44, 9, [0xffffff, 0xeef2f8, 0xc8d0e0]); for (let x = 22; x < 100; x += 9) { a.px(x, 90 + (x % 2), INK); a.px(x + 1, 91 + (x % 2), INK); }  // ermine
  });
  pixSprite(scene, 'sking_yoke', 64, 30, a => {                                                          // the yoke, his paws on it
    a.line([[32, 29], [32, 14]], DARK[1], 5); a.line([[8, 4], [8, 14], [56, 14], [56, 4]], DARK[1], 5); a.line([[9, 5], [9, 13]], DARK[0], 1);
    for (const x of [8, 56]) { a.ell(x, 8, 7, 6, PINK); a.line([[x - 4, 6], [x - 4, 10]], PINK[2]); a.line([[x, 5], [x, 10]], PINK[2]); a.line([[x + 4, 6], [x + 4, 10]], PINK[2]); a.px(x - 5, 4, 0xfffbe8); a.px(x + 5, 4, 0xfffbe8); }
    a.px(26, 14, RED[0]); a.px(32, 13, 0x7dff8a); a.px(38, 14, 0xffd23f);
  });
  pixSprite(scene, 'sking_rat', 30, 26, a => {                                                           // one of his knotted minions, hauling on a lever
    a.line([[2, 22], [8, 18], [12, 22], [6, 25]], PINK[1], 2);                                                                                              // its tail, off to the knot
    a.ell(16, 16, 8, 6, FUR); a.ell(22, 11, 6, 5.5, FUR); a.ell(19, 6, 3, 3.6, PINK); a.ell(27, 13, 2, 1.6, PINK);
    a.ell(23, 10, 2.6, 2.6, INK); a.ell(23, 10, 1.8, 1.8, 0xffffff); a.px(24, 10, INK); a.rect(25, 15, 26, 17, 0xfffbe8);
    a.line([[20, 18], [26, 22]], FUR[1], 2); a.line([[27, 24], [27, 14]], DARK[1], 2); a.ell(27, 13, 2, 2, RED);
  });
}

const SaucerMixin = {
  // a laser turret: bolted to the deck, the gun tracks him, a red sight line, then a bolt. Every wave: tougher, quicker, faster bolts.
  turretSetup(e) {
    const w = this.waveIdx || 0;
    e.hp = e.maxHp = (4 + 3 * w) * Settings.dk.hp; e.h = 0; e.noStomp = false;
    e.tur = { cd: rnd(1, 2), aim: 0, ang: -Math.PI / 2, every: Math.max(0.9, 2.4 - 0.55 * w), speed: 380 + 110 * w, burst: 1 + Math.min(2, w), left: 0 };
    e.spr.setOrigin(0.5, 1); e.ov = e.ov || {}; const g = this.add.image(0, 0, 'lturret_gun').setOrigin(0.18, 0.5).setDepth(4.95); g.bsx = g.bsy = e.spr.bsx || 1; e.ov.gun = g;
  },
  turretAI(e, dt, P) {
    const T = e.tur, k = e.spr.bsx || 1, gh = e.h + 20 * k, w = this.waveIdx || 0;
    if (Math.abs(this.sz.tilt) > 0.02) e.theta = wrap(e.theta);                                    // (bolted down: it doesn't slide)
    const ex = angDiff(P.theta, e.theta) * R, ey = P.h + 30 - gh, want = Math.max(0.15, Math.min(Math.PI - 0.15, Math.atan2(ey, ex)));   // (angle up from the deck, toward him)
    T.ang = T.ang < 0 ? Math.PI / 2 : T.ang;
    T.ang += Math.max(-1, Math.min(1, want - T.ang)) * (2.2 + 0.6 * w) * dt;
    this.place(e.ov.gun, e.theta, gh, -T.ang);
    T.cd -= dt;
    if (T.left <= 0 && T.cd <= 0 && this.state === 'play' && Math.abs(ex) < 520) { T.aim = 0.55; T.left = T.burst; T.cd = T.every; Sound.sfx('charge'); }
    if (T.aim > 0) { T.aim -= dt; if (T.aim <= 0) T.shot = 0; }
    else if (T.left > 0 && (T.shot = (T.shot || 0) - dt) <= 0) {
      T.shot = 0.16; T.left--;
      const c = Math.cos(T.ang), sn = Math.sin(T.ang), b = this.addEBullet('sbolt', wrap(e.theta + c * 26 * k / R), gh + sn * 26 * k, c * T.speed, sn * T.speed, 7, 3);
      b.face = true; Sound.sfx('zing'); this.muzzleFlash(b.theta, b.h);
    }
  },
  saucerInit() {
    const DH = SAUCER_HALF / R;
    const G = this.sz = { DH, tilt: 0, tiltDir: 0, tState: 'idle', tT: rnd(7, 10), hatches: [], strafe: null, strafeT: 16, streaks: [], t: 0 };
    G.sky = this.add.graphics().setDepth(0.45);
    G.g = this.add.graphics().setDepth(1.02);                 // the hull
    G.lights = this.add.graphics().setDepth(1.06).setBlendMode(Phaser.BlendModes.ADD);
    G.fx = this.add.graphics().setDepth(7.9);                 // strafing-run rings and bolts
    for (const px of [-400, -190, 190, 400]) { const spr = this.add.image(0, 0, 'hatch0').setOrigin(0.5, 0.74).setDepth(2.2); spr.bsx = spr.bsy = 1.25; G.hatches.push({ theta: wrap(px / R), open: 0, spr }); }
    G.domeBack = this.add.image(0, 0, 'sdome_back').setOrigin(0.5, 0.9).setDepth(2.3);
    G.king = this.add.image(0, 0, 'sking').setOrigin(0.5, 1).setDepth(2.32);
    G.minions = [-1, 1].map(sd => { const m = this.add.image(0, 0, 'sking_rat').setOrigin(0.5, 1).setDepth(2.33); m.sd = sd; return m; });
    G.yoke = this.add.image(0, 0, 'sking_yoke').setOrigin(0.5, 1).setDepth(2.34);
    G.domeGlass = this.add.image(0, 0, 'sdome_glass').setOrigin(0.5, 0.9).setDepth(2.36);
    G.fighter = this.add.image(0, 0, 'sfighter').setDepth(8.3).setVisible(false); G.fighter.bsx = G.fighter.bsy = 1.5;
    for (let i = 0; i < 46; i++) G.streaks.push({ x: Math.random(), y: Math.random(), len: 20 + Math.random() * 90, sp: 0.5 + Math.random() * 1.2, c: [0xffffff, 0x9fd8ff, 0xffd8a0][i % 3] });
  },
  // the crew climb out of whichever hatch is a fair way from Chris
  saucerSpawnTheta() {
    // (v3.229) never a hatch that already has a turret bolted over it (two used to stack on one hatch now and then)
    const G = this.sz, P = this.pl, free = G.hatches.filter(h => !this.enemies.some(e => e.kind === 'lturret' && e.hp > 0 && Math.abs(angDiff(e.theta, h.theta)) * R < 40));
    const pool = free.length ? free : G.hatches, far = pool.filter(h => Math.abs(angDiff(h.theta, P.theta)) * R > 170);
    const h = (far.length ? far : pool)[Math.floor(Math.random() * (far.length || pool.length))];
    if (h.open <= 0) { Sound.sfx('clunk'); this.burst(h.theta, 8, 'spark', 5, 0.7); }
    h.open = 1.3;
    return h.theta;
  },
  saucerEdgeBack() { const P = this.pl, sd = Math.sign(angDiff(P.theta, 0)) || 1; return wrap(sd * (SAUCER_HALF - 120) / R); },
  // OVERBOARD: he slips off the lip, tumbles away down past the hull, and the ship's tractor beam catches him
  // (that costs a heart), hauls him back up in a green column of light, still spinning, and sets him down on deck.
  saucerOB(dt) {
    const P = this.pl, O = P.ob; if (!O) return;
    O.t += dt; P.vx = 0; P.firing = 0; P.thrusting = false; P.duck = false;
    if (O.st === 'fall') {
      O.vh -= 950 * dt; O.h += O.vh * dt; O.th = wrap(O.th + O.vt / (R + Math.max(0, O.h)) * dt); O.vt *= Math.exp(-0.6 * dt);
      P.spinA = (P.spinA || 0) + O.sd * (4 + O.t * 6) * dt;
      P.theta = O.th; P.h = O.h; P.vh = O.vh; P.invuln = Math.max(P.invuln, 0.25);
      if (Math.random() < dt * 30) this.burst(O.th, O.h + 30, 'puff', 1, 0.3);
      if (O.t > 0.8) {
        O.st = 'beam'; O.t = 0; O.h0 = O.h; O.th0 = O.th; O.to = this.saucerEdgeBack(); O.spin0 = Math.atan2(Math.sin(P.spinA), Math.cos(P.spinA));
        P.invuln = 0; this.hurt(); if (this.state !== 'play') { P.ob = null; P.spinA = 0; return; }
        P.invuln = Math.max(P.invuln, 2.4); Sound.sfx('beam'); this.cameras.main.flash(120, 140, 255, 180); buzz([40, 30, 40]);
      }
    } else {
      const D = 1.35, u = Math.min(1, O.t / D), e = u < 0.5 ? 2 * u * u : 1 - Math.pow(-2 * u + 2, 2) / 2;
      P.theta = wrap(O.th0 + angDiff(O.to, O.th0) * e);
      P.h = O.h0 + (70 - O.h0) * e + Math.sin(Math.PI * u) * 70 + Math.sin(O.t * 9) * 4 * (1 - u);
      P.vh = 0; P.spinA = O.spin0 * (1 - e);
      if (Math.random() < dt * 25) this.burst(P.theta, P.h + 30, 'spark', 1, 0.4);
      if (u >= 1) { P.ob = null; P.spinA = 0; P.h = 70; P.vh = -40; Sound.sfx('clunk'); this.burst(P.theta, 60, 'spark', 8, 0.7); }
    }
  },
  saucerUpdate(dt, bossUp) {
    const G = this.sz, P = this.pl; if (!G) return;
    G.t += dt;
    // ---- HE STEERS: idle -> warn (lights run, alarm) -> hard over -> ease back
    if (this.state === 'play') G.tT -= dt;
    if (G.fall) { this.saucerFall(dt); this.kingWaves(dt); }
    if (G.tState === 'idle' && G.tT <= 0) { G.tState = 'warn'; G.tT = G.fall ? 0.7 : 1.3; G.tiltDir = Math.random() < 0.5 ? -1 : 1; Sound.sfx('alarm'); this.banner(G.tiltDir < 0 ? '<<<  HARD TO PORT!' : 'HARD TO STARBOARD!  >>>'); }
    else if (G.tState === 'warn' && G.tT <= 0) { G.tState = 'over'; G.tT = G.fall ? rnd(1.4, 2.4) : rnd(2.6, 3.4) + 0.3 * (this.waveIdx || 0); Sound.sfx('whoosh'); this.cameras.main.shake(260, 0.006); buzz(60); }
    else if (G.tState === 'over' && G.tT <= 0) { G.tState = 'idle'; G.tT = G.fall ? rnd(2.5, 4.5) : rnd(7, 11) - 1.2 * (this.waveIdx || 0); }
    const goal = (G.tState === 'over' ? G.tiltDir : 0) + (G.fall ? 0.22 * Math.sin(G.t * 1.7) + 0.12 * Math.sin(G.t * 4.3) : 0);   // (diving: it never sits level)
    G.tilt += (goal - G.tilt) * Math.min(1, dt * (goal ? 3.5 : 2.2));
    if (Math.abs(G.tilt) > 0.02 && this.state === 'play' && !P.pitFall && !P.ob) {
      const onDeck = P.h <= (P.floor || 0) + 0.5;
      P.theta = wrap(P.theta + G.tilt * (onDeck ? 118 : 60) / R * dt);                                   // (you can run against it, just)
      if (onDeck && Math.random() < dt * 14) this.burst(wrap(P.theta - G.tilt * 10 / R), 2, 'spark', 1, 0.3);   // boots scraping
    }
    // ---- the edges: no deck, no floor
    const d = angDiff(P.theta, 0);
    // the rim is deck too: he stands on its curved lip (sinking down its slope), and only goes over past it
    const px = Math.abs(d) * R, lip = Math.max(0, px - SAUCER_HALF) / 40;
    if (!P.ob && !P.pit && P.h <= 0.5 && !(P.floor > 0)) P.sink = px > SAUCER_HALF ? 22 * lip * lip : 0;
    if (px > SAUCER_HALF + 27 && P.h <= 0.5 && !(P.floor > 0) && !P.ob && !P.pit && this.state === 'play') {
      const sd = Math.sign(d) || 1;
      P.ob = { st: 'fall', t: 0, sd, th: P.theta, h: -P.sink, vt: sd * Math.max(90, Math.abs(P.vx || 0) * 0.7), vh: 150 };
      P.sink = 0; Sound.sfx('whoosh'); this.banner('OVERBOARD!'); buzz(80);
    }
    for (const e of this.enemies) {
      if (e.type === 'boss' || e.hp <= 0 || e.launch) continue;
      if (e.tossV) { e.theta = wrap(e.theta + e.tossV / R * dt); if (e.h <= 1) e.tossV = 0; }
      const st = ENEMY[e.type] || {};
      if (!e.over) {
        if (st.deck && e.h <= 1) {
          if (Math.abs(G.tilt) > 0.02) e.theta = wrap(e.theta + G.tilt * 95 / R * dt);                   // the crew slide too
          if (Math.abs(angDiff(e.theta, 0)) > (SAUCER_HALF + 27) / R) { e.over = { h: 0, vh: 120, vt: Math.sign(angDiff(e.theta, 0)) * 60, th: e.theta }; Sound.sfx('squeak'); this.popup(e.theta, 40, 'OVERBOARD!', '#ffd23f'); }
        }
      } else {                                                                                           // over the side: arms windmilling, gone
        const O = e.over; O.vh -= 900 * dt; O.h += O.vh * dt; O.th = wrap(O.th + O.vt / R * dt);
        e.theta = O.th; e.h = O.h; e.roll = (e.roll || 0) + dt * 9; e.phased = true;
        if (O.h < -300) { e.phased = false; e.hp = 0; }
      }
    }
    for (const h of G.hatches) { h.open = Math.max(0, h.open - dt); h.spr.setTexture(h.open > 1.05 || (h.open > 0 && h.open < 0.2) ? 'hatch1' : (h.open > 0 ? 'hatch2' : 'hatch0')); }
    // ---- STRAFING RUN (from the second wave): a fighter screams over, a line of bolts walks along the deck
    if (!G.strafe && !bossUp && this.state === 'play' && (this.waveIdx || 0) >= 1 && (G.strafeT -= dt) <= 0) {
      const dir = Math.random() < 0.5 ? -1 : 1, bolts = [];
      for (let k = 0; k < 8; k++) { const th = wrap(P.theta + dir * (-260 + k * 74) / R); if (Math.abs(angDiff(th, 0)) < G.DH) bolts.push({ theta: th, t: -1.0 - k * 0.14 }); }
      G.strafe = { dir, bolts, t: 0 }; G.strafeT = rnd(11, 15); Sound.sfx('alarm');
    }
    if (G.strafe) {
      const S = G.strafe; S.t += dt; let live = false;
      for (const B of S.bolts) {
        B.t += dt; if (B.t < 0.35) live = true;
        if (B.t >= 0 && !B.hit) { B.hit = true; Sound.sfx('zing'); this.burst(B.theta, 4, 'spark', 8, 1); this.bang(B.theta, 6, 14); this.addLight(B.theta, 10, 70, 0xff4a2a, 0.9, 0.25); this.cameras.main.shake(50, 0.003);
          if (Math.abs(angDiff(P.theta, B.theta)) * R < 22 && P.h < 56 && P.invuln <= 0 && this.state === 'play') this.hurt(); }
      }
      if (!live && S.t > 2.4) G.strafe = null;
    }
  },
  // the hull, the sky, the dome and everything bolted to the deck
  saucerDraw() {
    const G = this.sz; if (!G) return;
    const z = this.zoom, W = this.W, H = this.H, t = this.t, DH = G.DH, P = this.pl;
    const sp = (px, h) => this.screenPos(wrap(px / R), h);
    // ---- sky: hyperspace streaks (they lean with the helm), and the cheese world far below
    const sk = G.sky; sk.clear();
    if (G.fall) for (const s of G.streaks) {                                                         // diving: everything rushes up past us
      s.y -= (0.5 * s.sp) * (this.lastDt || 0.016); if (s.y < -0.2) { s.y += 1.4; s.x = Math.random(); }
      const x = s.x * W + G.tilt * 30, y = s.y * H, len = s.len * 1.4;
      sk.lineStyle(s.sp > 1.3 ? 2 : 1, s.c, 0.3 + 0.3 * s.sp / 1.7).lineBetween(x, y, x - G.tilt * len * 0.3, y + len);
    }
    else for (const s of G.streaks) {
      s.x -= (0.22 * s.sp + G.tilt * 0.3 * s.sp) * (this.lastDt || 0.016); if (s.x < -0.2) s.x += 1.4; if (s.x > 1.2) s.x -= 1.4;
      const x = s.x * W, y = s.y * H * 0.8, len = s.len * (1 + Math.abs(G.tilt) * 1.5);
      sk.lineStyle(s.sp > 1.3 ? 2 : 1, s.c, 0.25 + 0.3 * s.sp / 1.7).lineBetween(x, y, x + len, y - G.tilt * len * 0.12);
    }
    if (this.scFlyDraw) this.scFlyDraw();   // Parmesan Prime far below, the clouds, the escort fleet (SaucerFlyMixin)
    // ---- the hull
    const g = G.g, N = 44, E = SAUCER_HALF, RIM = 40; g.clear();
    const top = [], low = [], bowl = [];
    for (let k = 0; k <= N; k++) { const u = k / N * 2 - 1, px = u * (E + RIM), over = Math.max(0, Math.abs(px) - E) / RIM; top.push(sp(px, -22 * over * over)); low.push(sp(px, -30 - 14 * (1 - over))); bowl.push(sp(u * (E + RIM), -34 - 230 * Math.sqrt(Math.max(0, 1 - u * u)))); }
    g.fillStyle(0x10131e, 1).fillPoints(top.concat(bowl.slice().reverse()), true);                         // silhouette
    g.fillStyle(0x232a3e, 1).fillPoints(low.concat(bowl.slice().reverse()), true);                         // the bowl underneath
    for (const f of [0.3, 0.6]) { const ring = []; for (let k = 0; k <= N; k++) { const u = k / N * 2 - 1; ring.push(sp(u * (E + RIM) * (1 - f * 0.25), -34 - 230 * f * Math.sqrt(Math.max(0, 1 - u * u)))); } g.lineStyle(2 * z, 0x10131e, 1).strokePoints(ring, false); g.lineStyle(1 * z, 0x3a4460, 1).strokePoints(ring.map(q => ({ x: q.x, y: q.y + 2 * z })), false); }
    g.fillStyle(0x4a5672, 1).fillPoints(top.concat(low.slice().reverse()), true);                          // the deck's edge plate
    for (let px = -E; px <= E; px += 70) { const a = sp(px, -1), b = sp(px, -36); g.lineStyle(1.5 * z, 0x232a3e, 1).lineBetween(a.x, a.y, b.x, b.y); const c = sp(px + 35, -20); g.fillStyle(0x8a94a6, 1).fillCircle(c.x, c.y, 1.8 * z); }   // panel seams, rivets
    for (const sd of [-1, 1]) for (let k = 0; k < 6; k++) { const a = sp(sd * (E - 8 - k * 14), 0), b = sp(sd * (E - 15 - k * 14), 0), c = sp(sd * (E - 15 - k * 14), -9), d2 = sp(sd * (E - 8 - k * 14), -9); g.fillStyle(k % 2 ? 0x1a1020 : 0xffc23a, 1).fillPoints([a, b, c, d2], true); }   // hazard stripes at the rims
    g.lineStyle(3 * z, 0xb8c4e0, 1).strokePoints(top.filter((q, k) => Math.abs((k / N * 2 - 1) * (E + RIM)) <= E + 4), false);   // the deck itself, catching the light
    g.lineStyle(3 * z, 0x1a1020, 1).strokePoints(top, false); g.lineStyle(2 * z, 0xb8c4e0, 1).strokePoints(top.filter((q, k) => Math.abs((k / N * 2 - 1) * (E + RIM)) <= E + 4).map(q => ({ x: q.x, y: q.y + 2 * z })), false);
    // ---- lights (ADD): the rim, the deck chevrons that run the way you're about to slide, thrusters, the underside lamp
    const L = G.lights; L.clear();
    if (P.ob && P.ob.st === 'beam') {                                                                   // the tractor beam hauling him back
      const sd = P.ob.sd, src = sp(sd * (E - 40), -70), dst = this.screenPos(P.theta, P.h + 34), ux = dst.x - src.x, uy = dst.y - src.y, ln = Math.hypot(ux, uy) || 1, nx = -uy / ln, ny = ux / ln;
      const w0 = 8 * z, w1 = 46 * z, a = 0.85 - 0.6 * Math.min(1, P.ob.t / 1.35);
      for (const [k, al] of [[1, 0.14], [0.6, 0.18], [0.25, 0.3]]) L.fillStyle(0x7dffb0, al * a).fillPoints([{ x: src.x + nx * w0 * k, y: src.y + ny * w0 * k }, { x: src.x - nx * w0 * k, y: src.y - ny * w0 * k }, { x: dst.x - nx * w1 * k, y: dst.y - ny * w1 * k }, { x: dst.x + nx * w1 * k, y: dst.y + ny * w1 * k }], true);
      for (let i = 0; i < 5; i++) { const f = ((t * 1.6 + i / 5) % 1), cx = dst.x - ux * f, cy = dst.y - uy * f, rw = (w0 + (w1 - w0) * (1 - f)); L.lineStyle(2 * z, 0xb8ffd8, 0.5 * a * (1 - f)).strokeEllipse(cx, cy, rw * 1.6, rw * 0.5); }
      L.fillStyle(0xb8ffd8, 0.35 * a).fillCircle(dst.x, dst.y, w1 * 0.9);
    }
    for (let px = -E - 20, k = 0; px <= E + 20; px += 62, k++) { const q = sp(px, -52), on = (Math.floor(t * 5) + k) % 5 === 0; L.fillStyle(on ? 0xffe27a : 0xff5a2a, on ? 0.9 : 0.35).fillCircle(q.x, q.y, (on ? 4 : 2.5) * z); if (on) L.fillStyle(0xffe27a, 0.18).fillCircle(q.x, q.y, 11 * z); }
    const warn = G.tState === 'warn' || G.tState === 'over', dir = G.tiltDir;
    if (warn) for (let px = -E + 40, k = 0; px <= E - 40; px += 46, k++) {
      const ph = ((t * 7 - k * dir) % 6 + 6) % 6; if (ph > 2) continue;
      const a = sp(px + dir * 16, -9), b = sp(px - dir * 8, -1), c = sp(px - dir * 8, -17);
      L.fillStyle(G.tState === 'warn' ? 0xffc23a : 0xff5a2a, 0.9).fillPoints([a, b, c], true);
    }
    for (const sd of [-1, 1]) {                                                                           // thrusters under each rim: the far one fires to shove the ship over
      const n0 = sp(sd * (E + 6), -58), fire = warn && sd === -dir ? 1 : 0.25, n1 = sp(sd * (E + 6) + sd * 6, -58 - (30 + 70 * fire + Math.sin(t * 40) * 8 * fire));
      L.lineStyle(10 * z * (0.5 + fire), 0xff8a2a, 0.5 * (0.4 + fire)).lineBetween(n0.x, n0.y, n1.x, n1.y); L.lineStyle(4 * z, 0xfff6c0, 0.9 * (0.3 + fire * 0.7)).lineBetween(n0.x, n0.y, (n0.x + n1.x) / 2, (n0.y + n1.y) / 2);
    }
    // ---- hatches, the dome, the King at the yoke (he throws his weight into every turn), his two knotted rats on the levers
    for (const h of G.hatches) this.place(h.spr, h.theta, 0, 0);
    const lean = G.tilt * 0.3 + (G.tState === 'warn' ? dir * 0.12 * Math.sin(t * 30) * 0.3 : 0), bob = Math.sin(t * 2.2) * 1.5;
    this.place(G.domeBack, 0, 0, 0); G.domeBack.setScale(G.domeBack.scaleX * 1.25, G.domeBack.scaleY * 1.25);
    this.place(G.king, wrap(G.tilt * 14 / R), 22 + bob, lean); G.king.setScale(G.king.scaleX * 1.0, G.king.scaleY * (1 + 0.02 * Math.sin(t * 2.2)));
    for (const m of G.minions) { this.place(m, wrap((m.sd * 62 + G.tilt * 8) / R), 20 + Math.abs(Math.sin(t * 5 + m.sd)) * 4 + (warn && m.sd === dir ? 5 : 0), 0); m.setFlipX(m.sd > 0); m.setScale(m.scaleX * 1.2, m.scaleY * 1.2); }
    this.place(G.yoke, wrap(G.tilt * 20 / R), 14, G.tilt * 0.6);
    if (G.broken) {                                                                                    // the wreck smokes and sparks; glass all over the deck
      if (!G.litter) { G.litter = []; for (let i = 0; i < 18; i++) { const im = this.add.image(0, 0, 'glassshard').setDepth(2.25).setAlpha(0.9); im.bsx = im.bsy = rnd(0.5, 1.1); G.litter.push({ im, px: rnd(-150, 150), rot: rnd(0, 6) }); } }
      for (const q of G.litter) this.place(q.im, wrap(q.px / R), 2, q.rot);
      G.smokeT = (G.smokeT || 0) - (this.lastDt || 0.016);
      if (G.smokeT <= 0) { G.smokeT = 0.1; const im = this.add.image(0, 0, 'puff').setDepth(2.2).setTint(Math.random() < 0.5 ? 0x2a2a38 : 0x5a5a6a).setAlpha(0.55); im.bsx = im.bsy = rnd(0.3, 0.5); this.parts.push({ theta: wrap(rnd(-30, 30) / R), h: 30, vt: rnd(-20, 20), vh: rnd(50, 90), life: rnd(1.2, 1.8), noGrav: true, grow: 2, spr: im });
        if (Math.random() < 0.35) this.burst(wrap(rnd(-25, 25) / R), 18, 'spark', 3, 0.7); }
    }
    if (G.broken) { G.king.setVisible(false); G.yoke.setVisible(false); G.minions.forEach(m => m.setVisible(false)); if (G.domeGlass.texture.key !== 'sdome_broken') G.domeGlass.setTexture('sdome_broken'); }
    if (G.breakout) {                                                                                  // the King throwing himself at the glass
      G.lunge = Math.max(0, (G.lunge || 0) - (this.lastDt || 0.016));
      const l = G.lunge / 0.18; G.king.x += Math.sin(t * 50) * 3 + l * 10 * Math.sin(t * 9); G.king.y -= l * 22 * z; G.king.setScale(G.king.scaleX * (1 + 0.32 * l), G.king.scaleY * (1 - 0.14 * l));   // slamming his face into it
      for (const m of G.minions) m.x += Math.sin(t * 60 + m.sd) * 3;
      // his FISTS: one winds right back, then slams into the glass at the crack; they alternate, left, right, left...
      if (!G.fists) { G.armG = this.add.graphics().setDepth(2.41); G.fists = [-1, 1].map(() => this.add.image(0, 0, 'kfist').setDepth(2.42)); }
      const kr = G.king.rotation, dh = G.king.displayHeight, cs = Math.cos(kr), sn = Math.sin(kr), rot = (dx, dy) => ({ x: G.king.x + dx * cs - dy * sn, y: G.king.y + dx * sn + dy * cs });
      const last = G.impacts && G.impacts.length ? G.impacts[G.impacts.length - 1] : null, lastSide = last ? Math.sign(last.x) : 0, ext = G.lunge / 0.18;
      G.armG.clear();
      [-1, 1].forEach((sd, i) => {
        const F = G.fists[i], sh = rot(sd * dh * 0.22, -dh * 0.55);                                  // shoulder
        let p = rot(sd * dh * 0.38, -dh * 0.42), sc = 1.15 * z, ang = sd * 0.3;                         // resting, fists up by his face
        if (G.nextSide === sd && G.windup > 0) { const w = G.windup < 0.75 ? G.windup / 0.75 : 1 - (G.windup - 0.75) / 0.25 * 1.2;   // draw it right back...
          const b = rot(sd * dh * (0.42 + 0.15 * w), -dh * (0.5 + 0.35 * w)); p = { x: p.x + (b.x - p.x) * Math.min(1, w), y: p.y + (b.y - p.y) * Math.min(1, w) }; sc *= 1 - 0.2 * w; ang = sd * (0.3 + 0.9 * w); }
        if (last && lastSide === sd && ext > 0) { const q = this.screenPos(wrap(last.x / R), last.h), e2 = Math.min(1, ext * 1.6);   // ...and SLAM it into the glass
          p = { x: p.x + (q.x - p.x) * e2, y: p.y + (q.y - p.y) * e2 }; sc *= 1 + 0.55 * e2; ang = sd * 0.1 * (1 - e2); }
        G.armG.lineStyle(14 * z, 0x4a0a1e, 1).lineBetween(sh.x, sh.y, p.x, p.y); G.armG.lineStyle(9 * z, 0xc84a6a, 1).lineBetween(sh.x, sh.y, p.x, p.y);   // the robe sleeve
        F.setPosition(p.x, p.y).setScale(sc).setRotation(kr + ang).setFlipX(sd < 0).setVisible(true);
      });
    }
    this.place(G.domeGlass, 0, 0, 0); G.domeGlass.setScale(G.domeGlass.scaleX * 1.25, G.domeGlass.scaleY * 1.25); G.domeGlass.setAlpha(G.broken ? 1 : 0.8);
    if (G.breakout && G.impacts) {                                                                     // a starburst of cracks at every blow, growing with each one after
      const lv = G.crackLv || 0, L = G.crackG || (G.crackG = this.add.graphics().setDepth(2.4)); L.clear();   // (over the dome glass)
      const bb = this.enemies.find(q => q.type === 'boss'); if (bb) bb.spr.setAlpha(0);
      G.impacts.forEach((I, n) => {
        const c = this.screenPos(wrap(I.x / R), I.h), grow = Math.min(1, 0.45 + (lv - n) * 0.18), arms = 6 + n;
        L.fillStyle(0xffffff, 0.7).fillCircle(c.x, c.y, 2.5 * z);
        for (let i = 0; i < arms; i++) {
          const a = I.a + i * 6.283 / arms + Math.sin(i * 7.1 + n) * 0.25, r2 = (16 + 26 * grow + (i % 3) * 6) * z, mid = r2 * 0.55, kink = Math.sin(i * 3.3 + n) * 0.3;
          const p1 = { x: c.x + Math.cos(a) * mid, y: c.y + Math.sin(a) * mid }, p2 = { x: c.x + Math.cos(a + kink) * r2, y: c.y + Math.sin(a + kink) * r2 };
          L.lineStyle(2 * z, 0xffffff, 0.9).lineBetween(c.x, c.y, p1.x, p1.y); L.lineStyle(1.2 * z, 0xd8f4ff, 0.8).lineBetween(p1.x, p1.y, p2.x, p2.y);
        }
        L.lineStyle(1 * z, 0xffffff, 0.5).strokeCircle(c.x, c.y, (8 + 6 * grow) * z);                  // the ring round the impact
      });
      if (G.lunge > 0.06 && G.impacts.length) {                                                          // a flash and a shock ring at each blow
        const I = G.impacts[G.impacts.length - 1], q = this.screenPos(wrap(I.x / R), I.h), k = 1 - G.lunge / 0.18;
        L.fillStyle(0xffffff, 0.45 * (1 - k)).fillCircle(q.x, q.y, (24 + 40 * k) * z); L.lineStyle(3 * z, 0xffffff, 0.9 * (1 - k)).strokeCircle(q.x, q.y, (20 + 70 * k) * z);
        for (let i = 0; i < 8; i++) { const a = i * 0.785 + I.a; L.lineStyle(2.5 * z, 0xfff6c0, 1 - k).lineBetween(q.x + Math.cos(a) * 18 * z, q.y + Math.sin(a) * 18 * z, q.x + Math.cos(a) * (40 + 40 * k) * z, q.y + Math.sin(a) * (40 + 40 * k) * z); }
      }

    }
    if (G.fall) for (const sd of [-1, 1]) for (let k = 0; k < 3; k++) {                               // re-entry: flames streaming up off the rims
      const q = sp(sd * (E + 20 - k * 30), -60), len = (40 + 40 * Math.random()) * z;
      L.fillStyle(k % 2 ? 0xff8a2a : 0xffd23f, 0.5).fillTriangle(q.x - 8 * z, q.y, q.x + 8 * z, q.y, q.x + G.tilt * 10, q.y - len);
    }
    if (G.waves) for (const Wv of G.waves) { const q = this.screenPos(wrap(Wv.theta + Wv.dir * 300 * Wv.t / R), 6); L.fillStyle(0xffe27a, 0.8).fillEllipse(q.x, q.y, 34 * z, 12 * z); L.fillStyle(0xffffff, 0.9).fillEllipse(q.x, q.y, 14 * z, 5 * z); }
    { const b = this.enemies.find(q => q.type === 'boss'); if (b && b.ks && b.ks.swing) {                // the knot sweeping across: a smear in front of him, low or high
      const S2 = b.ks.swing; S2.t += this.lastDt || 0.016; if (S2.t > 0.35) b.ks.swing = null; else { const a = S2.t / 0.35, hh = S2.high ? 100 : 26; const pts = []; for (let i = 0; i <= 10; i++) { const u = i / 10; pts.push(this.screenPos(wrap(b.theta + S2.dir * (20 + 150 * u * a) / R), hh + 20 * Math.sin(u * Math.PI))); } L.lineStyle(16 * z, 0xffd23f, 0.35 * (1 - a)).strokePoints(pts, false); L.lineStyle(5 * z, 0xffffff, 0.8 * (1 - a)).strokePoints(pts, false); } }
      if (b && b.ks && b.ks.st === 'sweep' && !b.ks.hit) { const q = this.screenPos(wrap(b.theta + b.ks.dir * 70 / R), b.ks.high ? 100 : 26); L.fillStyle(0xff3a2a, 0.25 + 0.2 * Math.sin(t * 30)).fillEllipse(q.x, q.y, 150 * z, 26 * z); } }
    // ---- the strafing run
    const fx = G.fx; fx.clear(); G.fighter.setVisible(false);
    for (const e of this.enemies) if (e.tur && e.tur.aim > 0 && e.hp > 0) {                         // turrets taking aim: a flickering red sight line
      const T = e.tur, k = e.spr.bsx || 1, gh = e.h + 20 * k, a = this.screenPos(wrap(e.theta + Math.cos(T.ang) * 26 * k / R), gh + Math.sin(T.ang) * 26 * k), b = this.screenPos(wrap(e.theta + Math.cos(T.ang) * 600 / R), gh + Math.sin(T.ang) * 600);
      fx.lineStyle((1 + 2 * (1 - T.aim / 0.55)) * z, 0xff3a2a, 0.35 + 0.4 * Math.sin(t * 40)).lineBetween(a.x, a.y, b.x, b.y);
    }
    if (G.strafe) {
      const S = G.strafe;
      if (S.t < 1.9) { const u = S.t / 1.9; this.place(G.fighter, wrap(P.theta + S.dir * (u * 2 - 1) * (this.visHalf + 0.25)), 300 - 60 * Math.sin(u * Math.PI), S.dir * 0.2); G.fighter.setFlipX(S.dir < 0); }
      for (const B of S.bolts) {
        const q = this.screenPos(B.theta, 1); if (!q.vis) continue;
        if (B.t < 0) { const k = Math.max(0, 1 + B.t / 1.0), w = (20 - 9 * k) * z; fx.lineStyle(2.5 * z, 0xff3a2a, 0.4 + 0.6 * k).strokeEllipse(q.x, q.y, w * 2, w * 0.7); fx.fillStyle(0xff3a2a, 0.25 * k).fillEllipse(q.x, q.y, w * 1.2, w * 0.4); if (k > 0.7) { const s0 = this.screenPos(B.theta, 420 * (1 - (k - 0.7) / 0.3) + 20), s1 = this.screenPos(B.theta, 420 * (1 - (k - 0.7) / 0.3) + 70); fx.lineStyle(5 * z, 0xff3a2a, 1).lineBetween(s0.x, s0.y, s1.x, s1.y); fx.lineStyle(2 * z, 0xffffff, 1).lineBetween(s0.x, s0.y, s1.x, s1.y); } }
        else if (B.t < 0.3) { const k = 1 - B.t / 0.3; fx.fillStyle(0xfff0c0, k).fillEllipse(q.x, q.y, 44 * z * (1.3 - k * 0.3), 14 * z); fx.fillStyle(0xff5a2a, k * 0.7).fillCircle(q.x, q.y - 8 * z, 16 * z * k); }
      }
    }
  }
};

// ---------------------------------------------------------------- STAGE 2 : THE RAT KING BREAKS OUT
// When the waves are done he smashes out through the dome glass and comes for Chris on the open deck. With nobody at the
// wheel the saucer goes into a dive: it pitches about at random (short warnings), and FREE FALL / PULL UP spells swing the
// gravity - floaty while it plunges, crushing when it lurches level. Parmesan Prime swells up below, streaks rush past.
//   THE KING      a bloated mangy rat in a tattered ermine robe, the crown jammed on, the one huge eye - and for arms,
//                 two writhing knots of his own minions, tails tangled together.
//   KNOT SWEEP    he hauls a knot back (it glows), then sweeps it across the deck: LOW (jump it) or HIGH (duck it).
//   MINION TOSS   he plucks rats off his knot and lobs them; they land and scurry at you.
//   BELLY SLAM    he leaps, hangs, and drops on the deck: a shockwave runs both ways along it (jump), and the ship
//                 pitches toward the impact.
//   Half health: everything faster, the dive gets wilder.
function makeKingTextures(scene) {
  if (scene.game.__kingTex) return; scene.game.__kingTex = true;
  const INK = 0x1a1020, FUR = [0xc4c8dc, 0x868ca6, 0x4a4f6a], MANGE = [0x9aa0b8, 0x6a7088, 0x3a3f54], PINK = [0xffb0c0, 0xe07a90, 0xa04a60];
  const GOLD = [0xfff0a0, 0xffc83a, 0xb07a1a], ERM = [0xffffff, 0xeef2f8, 0xc8d0e0], ROBE = [0xc84a6a, 0x8a1a3a, 0x4a0a1e];
  pixSprite(scene, 'kfist', 40, 36, a => {                                      // the King's big mangy fist, knuckles front-on, for hammering the dome
    a.ell(20, 20, 16, 14, FUR); a.ell(14, 14, 6, 4, 0xe0e4f0);
    for (const x of [9, 16, 23, 30]) { a.ell(x, 10, 4.5, 5, MANGE); a.ell(x, 9, 2.5, 2.5, PINK); a.poly([[x - 2, 6], [x, 1], [x + 2, 6]], [0xfffbe8, 0xe8dcb0, 0xa89a6a]); }   // knuckles and claws
    a.line([[12, 15], [12, 22]], 0x4a4f6a); a.line([[19, 15], [19, 23]], 0x4a4f6a); a.line([[26, 15], [26, 22]], 0x4a4f6a);
    a.ell(6, 22, 5, 6, FUR); a.ell(30, 13, 3, 3, GOLD); a.px(30, 12, 0xff3a2a);       // thumb, signet ring
    a.rect(10, 30, 30, 35, ERM); a.px(14, 32, INK); a.px(22, 33, INK); a.px(27, 31, INK);   // ermine cuff
  });
  const minirat = (a, x, y, ang, s, eyeOpen) => {                          // one of the rats in the knot: a body, a head, an eye, a tail
    const c = Math.cos(ang), sn = Math.sin(ang);
    a.ell(x, y, 6 * s, 4 * s, FUR); a.ell(x + c * 6 * s, y + sn * 6 * s, 3.6 * s, 3.2 * s, FUR);
    a.ell(x + c * 4 * s - sn * 3 * s, y + sn * 4 * s + c * 3 * s - 2 * s, 1.8 * s, 2 * s, PINK);
    a.px(Math.round(x + c * 9 * s), Math.round(y + sn * 9 * s), PINK[1]);
    if (eyeOpen) { a.ell(x + c * 7 * s, y + sn * 7 * s - 1, 1.6, 1.6, 0xffffff); a.px(Math.round(x + c * 7 * s + c), Math.round(y + sn * 7 * s - 1), INK); }
    a.line([[x - c * 5 * s, y - sn * 5 * s], [x - c * 9 * s + sn * 3, y - sn * 9 * s - c * 3], [x - c * 12 * s, y - sn * 12 * s + 2]], PINK[1]);
  };
  // ---- the King himself, posable: every frame is the same rat in a different pose (v3.231). The canvas is 160x140 with
  // his feet on the bottom edge; `o` = { by: body bob, sq: squash, legs: 'stand'|'stepL'|'stepR'|'spread'|'tuck',
  // aN/aF: [angle, length] of the near / far knot-arm, ph: how the knots writhe, mouth: 'shut'|'open'|'roar'|'grin',
  // eye: 'open'|'blink'|'squint'|'glow', look: pupil shift, mad: phase-two (bloodshot, foaming, crown knocked askew),
  // glowN / glowF: the knot glows (an attack's tell), tilt: head tilt px }
  const shift = (a, dx, dy) => ({
    ell: (x, y, ...r) => a.ell(x + dx, y + dy, ...r), rect: (x0, y0, x1, y1, c) => a.rect(x0 + dx, y0 + dy, x1 + dx, y1 + dy, c),
    rrect: (x0, y0, x1, y1, r, c) => a.rrect(x0 + dx, y0 + dy, x1 + dx, y1 + dy, r, c), px: (x, y, c) => a.px(Math.round(x + dx), Math.round(y + dy), c),
    poly: (pts, c) => a.poly(pts.map(([x, y]) => [x + dx, y + dy]), c), line: (pts, c, w) => a.line(pts.map(([x, y]) => [x + dx, y + dy]), c, w),
  });
  const knotP = (a, cx, cy, ang, len, ph, glow) => {                     // an arm made of rats, writhing (ph), maybe glowing
    if (glow) for (let k = 0; k <= 6; k++) { const u = k / 6; a.ell(cx + Math.cos(ang) * (len + 6) * u, cy + Math.sin(ang) * (len + 6) * u, 9, 8, [0xfff6b0, 0xffd23f, 0xd88a1a]); }
    for (let k = 0; k < 5; k++) { const u = k / 4, x = cx + Math.cos(ang) * len * u + Math.sin(k * 2.1 + ph) * 4, y = cy + Math.sin(ang) * len * u + Math.cos(k * 1.7 + ph * 1.3) * 4; minirat(a, x, y, ang + Math.sin(k * 2.7 + ph) * 1.4 + (k % 2 ? Math.PI : 0), 1 - u * 0.15, (k + Math.round(ph * 2)) % 2 === 0); }
    for (let k = 0; k < 6; k++) { const u = (k + 0.5) / 6, x = cx + Math.cos(ang) * len * u, y = cy + Math.sin(ang) * len * u, w = Math.sin(ph + k) * 2; a.line([[x - 4, y - 3 + w], [x + 2, y + 4], [x + 5, y - 2 - w]], PINK[1]); }
    const ex = cx + Math.cos(ang) * (len + 6), ey = cy + Math.sin(ang) * (len + 6); a.ell(ex, ey, 7, 6, FUR); a.ell(ex + 2, ey - 1, 2.6, 2.6, 0xffffff); a.px(Math.round(ex + 3), Math.round(ey - 1), INK); a.rect(Math.round(ex + 4), Math.round(ey + 2), Math.round(ex + 6), Math.round(ey + 4), 0xfffbe8);
  };
  const king = (key, o) => pixSprite(scene, key, 160, 140, a0 => {
    const legs = o.legs || 'stand', by = (o.by || 0) + (legs === 'tuck' ? -8 : 0), sq = o.sq || 0, ph = o.ph || 0;
    const L = shift(a0, 10, 10), a = shift(a0, 10, 10 + by);          // legs stay planted (L); everything else bobs (a)
    // legs first (behind the robe hem)
    const legX = legs === 'spread' ? [44, 96] : [52, 88];
    legX.forEach((x, i) => {
      let lift = 0, dx = 0;
      if (legs === 'stepL' && i === 0) { lift = 6; dx = 3; } if (legs === 'stepR' && i === 1) { lift = 6; dx = -3; }
      if (legs === 'tuck') { lift = 14; dx = i ? -6 : 6; }
      L.rrect(x + dx - 7, 112 - lift, x + dx + 7, 128 - lift, 3, MANGE); for (const t2 of [-5, 0, 5]) L.ell(x + dx + t2, 128 - lift, 2, 1.6, PINK);
    });
    const aF = o.aF || [2.5, 34], aN = o.aN || [0.9, 34];
    if (o.pants) {                                                        // (v3.262) THE ENDING: beaten, robe gone, knots untangled - just him, in his pants
      const arm = (x0, ang, near) => {                                    // a stubby mangy arm and a pink paw
        const x1 = x0 + Math.cos(ang) * 26, y1 = 66 + Math.sin(ang) * 26;
        a.line([[x0, 66], [x1, y1]], near ? FUR[1] : FUR[2], 8); a.line([[x0, 64], [x1, y1 - 2]], near ? FUR[0] : FUR[1], 2);
        a.ell(x1, y1, 5, 4.5, PINK); a.px(Math.round(x1) - 2, Math.round(y1) - 2, 0xffd0d8);
      };
      const armL = o.arms === 'up' ? -2.2 : o.arms === 'fist' ? -1.9 : 2.0, armR = o.arms === 'up' ? -0.9 : o.arms === 'fist' ? 1.2 : 1.1;
      arm(42, armL, false);
      a.ell(70, 88 + sq * 0.5, 36 + sq * 0.4, 30 - sq * 0.3, FUR);                                              // the bare body
      a.ell(70, 94 + sq * 0.5, 26 + sq * 0.4, 22 - sq * 0.3, MANGE); a.ell(66, 88 + sq * 0.5, 16, 11, FUR);     // the sagging belly
      a.ell(70, 92 + sq * 0.5, 2.4, 2, PINK[2]);
      for (const [x, y] of [[48, 76], [92, 80], [56, 70], [88, 66]]) { a.px(x, y, MANGE[2]); a.px(x + 1, y, PINK[1]); }
      // the famous pants: white, red polka dots, a saggy waistband
      a.poly([[38, 102], [102, 102], [106, 116], [84, 120], [70, 112], [56, 120], [34, 116]], [0xffffff, 0xf0f0f0, 0xc8c8c8]);
      a.line([[38, 102], [70, 105], [102, 102]], 0xc8c8d0, 2);
      for (const [x, y] of [[46, 108], [58, 112], [74, 108], [88, 112], [96, 106], [64, 104], [50, 114], [82, 104], [100, 112]]) { a.rect(x, y, x + 2, y + 1, 0xe63946); a.px(x + 1, y + 2, 0xa01a28); }
      if (o.apron) { a.rrect(48, 74, 92, 116, 3, [0xffffff, 0xe8e8f0, 0xb8b8c8]); a.rect(52, 84, 88, 86, 0xe63946); a.line([[50, 74], [56, 52]], 0xb8b8c8); a.line([[90, 74], [84, 52]], 0xb8b8c8); }
      a.ell(70, 58 + sq, 22, 6, FUR);                                                                           // a neck, of sorts
      arm(98, armR, true);
    } else {
    knotP(a, 46, 70 + sq, aF[0], aF[1], ph + 1.3, o.glowF);              // the far knot, behind him
    // robe, tattered at the hem; the sagging belly
    a.poly([[30, 72 + sq], [46, 52 + sq], [94, 52 + sq], [110, 72 + sq], [112 + sq, 118 - by], [100, 124 - by], [92, 116 - by], [82, 126 - by], [70, 118 - by], [58, 126 - by], [48, 116 - by], [36, 124 - by], [28 - sq, 118 - by]], ROBE);
    for (let x = 34; x < 108; x += 7) a.line([[x, 70 + sq], [x + 2 + Math.sin(ph + x) * 2, 116 - by]], ROBE[2]);
    a.ell(70, 96 + sq * 0.5, 26 + sq * 0.4, 22 - sq * 0.3, MANGE); a.ell(66, 92 + sq * 0.5, 16, 12, FUR); a.ell(70, 98 + sq * 0.5, 2.4, 2, PINK[2]);
    for (const [x, y] of [[54, 104], [84, 88], [76, 110], [60, 86]]) { a.px(x, y + sq * 0.5, MANGE[2]); a.px(x + 1, y + sq * 0.5, PINK[1]); }
    a.ell(70, 52 + sq, 42, 8, ERM); for (let x = 34; x < 108; x += 8) { a.px(x, 51 + sq, INK); a.px(x + 1, 52 + sq, INK); }
    }
    // the head
    const hy = 34 + sq, tl = o.tilt || 0, H = shift(a0, 10 + tl, 10 + by);
    H.ell(40, hy - 14, 10, 13, PINK); H.ell(100, hy - 14 + (o.mad ? 3 : 0), 10, 13, PINK); H.ell(40, hy - 13, 5, 8, PINK[2]); H.ell(100, hy - 13 + (o.mad ? 3 : 0), 5, 8, PINK[2]); H.poly([[104, hy - 24], [110, hy - 20], [105, hy - 17]], INK);
    H.ell(70, hy, 32, 26, FUR); H.ell(52, hy + 14, 14, 10, MANGE); H.ell(88, hy + 14, 14, 10, MANGE);
    for (const [x, y] of [[50, hy - 8], [92, hy - 2], [62, hy + 20], [80, hy - 16]]) { H.ell(x, y, 2.4, 2, PINK); H.px(x - 1, y - 1, 0xffd0d8); }
    const bw = o.mad || o.eye === 'glow' ? 4 : 0;                       // angrier brows
    H.line([[46, hy - 10 - bw * 0.5], [62, hy - 4 + bw * 0.5]], INK, 4); H.line([[96, hy - 14 - bw * 0.5], [78, hy - 4 + bw * 0.5]], INK, 5);
    // the little eye, and the huge one
    if (o.eye === 'blink' || o.eye === 'squint') H.line([[52, hy], [60, hy + 1]], INK, 2); else { H.ell(56, hy, 4.6, 2.6, INK); H.ell(56, hy, 3.4, 1.4, 0xffe8d0); H.px(57, hy, INK); }
    if (o.eye === 'blink') { H.ell(84, hy + 1, 12, 11, INK); H.ell(84, hy + 1, 10.6, 9.6, MANGE); H.line([[74, hy + 2], [94, hy + 2]], INK, 2); }
    else if (o.eye === 'squint') { H.ell(84, hy + 1, 12, 8, INK); H.ell(84, hy + 1, 10.6, 4, [0xffffff, 0xfff0e0, 0xd8c0b0]); H.line([[73, hy - 4], [95, hy + 4]], INK, 3); H.line([[73, hy + 6], [95, hy - 2]], INK, 2); }
    else {
      const glow = o.eye === 'glow';
      H.ell(84, hy + 1, 12, 11, INK); H.ell(84, hy + 1, 10.6, 9.6, glow ? [0xffffff, 0xffd0a0, 0xff6a3a] : [0xffffff, 0xfff0e0, 0xd8c0b0]);
      for (let k = 0; k < (o.mad ? 11 : 7); k++) { const t2 = k / (o.mad ? 11 : 7) * 6.283; H.line([[84 + Math.cos(t2) * 9.5, hy + 1 + Math.sin(t2) * 8.6], [84 + Math.cos(t2 + 0.3) * 6, hy + 1 + Math.sin(t2 + 0.3) * 5.5]], 0xe0301a); }
      const lx = 85 + (o.look || 0);
      if (glow) { H.ell(lx, hy + 2, 5.5, 5.5, [0xffffff, 0xff8a3a, 0xc8201a]); H.ell(lx, hy + 2, 2.4, 2.4, 0xffffff); for (const [dx, dy] of [[-9, -9], [9, -9], [-10, 8], [10, 9]]) H.line([[lx + dx * 0.6, hy + 2 + dy * 0.6], [lx + dx * 1.2, hy + 2 + dy * 1.2]], 0xffd23f); }
      else { H.ell(lx, hy + 2, 4, 4.5, o.mad ? [0xff8a6a, 0xe0301a, 0x8a1408] : [0xffd23f, 0xc8901a, 0x7a5210]); H.ell(lx, hy + 2, 1.8, 2.8, INK); H.px(81, hy - 3, 0xffffff); }
    }
    H.ell(70, hy + 14, 7, 5.5, PINK); H.px(67, hy + 12, 0xffffff);
    // the mouth
    const m = o.mouth || 'shut';
    if (m === 'roar') { H.ell(70, hy + 24, 15, 11, [0x8a1a1a, 0x5a0a0a, 0x2a0404]); H.rect(62, hy + 14, 68, hy + 22, 0xf0e090); H.rect(72, hy + 14, 78, hy + 21, 0xfffbe8); H.ell(70, hy + 30, 7, 3, [0xff8a9a, 0xd04a5a, 0x8a1a2a]); for (const x of [58, 82]) H.poly([[x, hy + 32], [x + 3, hy + 32], [x + 1.5, hy + 27]], 0xfffbe8); }
    else if (m === 'open') { H.ell(70, hy + 22, 11, 7, [0x8a1a1a, 0x5a0a0a, 0x2a0404]); H.rect(64, hy + 15, 69, hy + 22, 0xf0e090); H.rect(71, hy + 15, 76, hy + 21, 0xfffbe8); H.ell(70, hy + 26, 5, 2, [0xff8a9a, 0xd04a5a, 0x8a1a2a]); }
    else if (m === 'grin') { H.poly([[54, hy + 18], [86, hy + 18], [80, hy + 25], [60, hy + 25]], [0x8a1a1a, 0x5a0a0a, 0x2a0404]); for (let x = 57; x < 84; x += 4) H.rect(x, hy + 18, x + 2, hy + 21, 0xfffbe8); }
    else { H.poly([[58, hy + 19], [82, hy + 19], [78, hy + 26], [62, hy + 26]], [0x8a1a1a, 0x5a0a0a, 0x2a0404]); H.rect(64, hy + 19, 69, hy + 27, 0xf0e090); H.rect(71, hy + 19, 76, hy + 25, 0xfffbe8); }
    H.line([[62, hy + 26], [61, hy + 33 + (o.mad ? 4 : 0)]], 0x9ae8ff);                                        // drool
    if (o.mad) for (const [x, y] of [[56, hy + 27], [60, hy + 29], [80, hy + 28], [84, hy + 26], [77, hy + 30]]) { H.ell(x, y, 2, 1.6, 0xffffff); }   // foaming
    for (const sd of [-1, 1]) for (const dy of [-2, 1, 4]) H.line([[70 + sd * 8, hy + 13 + dy * 0.3], [70 + sd * 30, hy + 9 + dy * 2 + (m === 'roar' ? -3 : 0)]], 0xe8ecf8);
    // the crown, jammed on (knocked askew when he's mad)
    const cy2 = hy - 26 - (m === 'roar' ? 3 : 0), cx = o.mad ? 8 : 0, ct = o.mad ? 4 : 0;
    H.poly([[56 + cx, cy2 + 8 + ct], [58 + cx, cy2 - 4 + ct], [63 + cx, cy2 + 2 + ct * 0.7], [70 + cx, cy2 - 7 + ct * 0.5], [77 + cx, cy2 + 2 + ct * 0.3], [82 + cx, cy2 - 4], [84 + cx, cy2 + 8]], GOLD);
    H.line([[57 + cx, cy2 + 7 + ct], [83 + cx, cy2 + 7]], GOLD[1], 3);
    H.px(70 + cx, cy2 - 4 + ct * 0.5, 0xff3a2a); H.px(63 + cx, cy2 + 6 + ct * 0.7, 0x5ce1ff); H.px(77 + cx, cy2 + 6 + ct * 0.3, 0x7dff8a);
    // the near knot, in front
    if (!o.pants) knotP(a, 96, 70 + sq, aN[0], aN[1], ph, o.glowN);
    if (o.chefHat) { H.ell(70, hy - 40, 16, 10, [0xffffff, 0xeef0f8, 0xc8ccd8]); H.ell(60, hy - 44, 8, 7, [0xffffff, 0xeef0f8, 0xc8ccd8]); H.ell(80, hy - 44, 8, 7, [0xffffff, 0xeef0f8, 0xc8ccd8]); H.rect(56, hy - 34, 84, hy - 26, 0xeef0f8); H.line([[56, hy - 27], [84, hy - 27]], 0xc8ccd8); }
  });
  const W = (st, ph, by, mad) => ({ legs: st, ph, by, mad, aN: [0.9 + Math.sin(ph) * 0.25, 34], aF: [2.5 - Math.sin(ph) * 0.25, 34], mouth: mad ? 'grin' : 'shut', look: 1 });
  [['stepL', 0, -2], ['stand', 1.6, 1], ['stepR', 3.1, -2], ['stand', 4.7, 1]].forEach(([st, ph, by], i) => { king('k_w' + i, W(st, ph, by, false)); king('k_mw' + i, W(st, ph, by, true)); });
  king('k_i0', { ph: 0.4, by: 0 }); king('k_i1', { ph: 0.9, by: 1, sq: 1 }); king('k_bl', { ph: 0.6, eye: 'blink' });
  king('k_mi0', { ph: 0.4, mad: true, mouth: 'grin' }); king('k_mi1', { ph: 0.9, by: 1, sq: 1, mad: true, mouth: 'open' });
  king('k_wl', { aN: [2.7, 36], aF: [2.9, 30], glowN: true, sq: 2, mouth: 'grin', eye: 'squint', legs: 'spread', ph: 1 });    // wind-up, LOW sweep: knot hauled back low
  king('k_wh', { aN: [-2.2, 38], aF: [-2.6, 30], glowN: true, by: -3, mouth: 'grin', ph: 2 });                                 // wind-up, HIGH sweep: knot raised behind
  king('k_sl', { aN: [0.25, 40], aF: [1.6, 30], mouth: 'roar', legs: 'spread', sq: 3, ph: 3 });                               // the sweep, low
  king('k_sh', { aN: [-0.55, 40], aF: [2.0, 30], mouth: 'roar', by: -2, ph: 4 });                                             // the sweep, high
  king('k_toss', { aN: [-1.1, 40], aF: [2.4, 34], mouth: 'open', look: 2, ph: 5 });
  king('k_cr', { sq: 7, legs: 'spread', aN: [1.6, 30], aF: [1.9, 30], mouth: 'grin', eye: 'squint', by: 4 });                 // crouch before the leap
  king('k_air', { legs: 'tuck', aN: [-1.3, 38], aF: [-1.9, 38], mouth: 'roar', ph: 2 });                                       // in the air, arms up
  king('k_land', { sq: 9, legs: 'spread', aN: [0.6, 38], aF: [2.6, 38], mouth: 'open', eye: 'squint', by: 6 });               // SLAM
  king('k_hurt', { eye: 'squint', mouth: 'open', by: 2, tilt: -4, aN: [1.4, 30], aF: [2.2, 30], ph: 1.5 });
  king('k_roar', { mouth: 'roar', aN: [-0.6, 40], aF: [-2.5, 40], by: -4, mad: true, eye: 'glow', ph: 3 });
  king('k_eye', { eye: 'glow', mouth: 'grin', tilt: 3, aN: [1.2, 32], aF: [2.3, 32], ph: 1 });                                // the eye charging
  king('k_swat', { aN: [-1.2, 58], aF: [-1.95, 58], mouth: 'roar', by: -5, glowN: true, glowF: true, ph: 2.5 });            // both knots straight up: GET OFF
  // the ending (ending.js): beaten, in his pants. Defiant, fist shaking, cured and happy, and on the grill in an apron
  king('kp_0', { pants: true, mouth: 'shut', eye: 'squint', ph: 0 });
  king('kp_1', { pants: true, mouth: 'roar', arms: 'fist', mad: true, by: -2 });
  king('kp_2', { pants: true, mouth: 'grin', arms: 'up', look: -1 });
  king('kp_chef', { pants: true, apron: true, chefHat: true, mouth: 'grin', look: -2 });
  // the old three keys, for anything else that shows him (the slot machine's symbol)
  king('kingboss', { ph: 0.4 }); king('kingboss_b', { aN: [-1.0, 40], aF: [-2.2, 40], mouth: 'open' }); king('kingboss_c', { sq: 6, aN: [0.3, 34], mouth: 'open' });
  pixSprite(scene, 'sdome_broken', 180, 124, a => {                         // what's left: a jagged ring of glass teeth, a buckled rib, scorching, a wrecked console
    const r = rng(77), GL = [0xe8f8ff, 0x9ad0f0, 0x3a7aa8];
    // the interior, blackened and open to the sky
    a.ell(90, 112, 76, 30, [0x2a2a38, 0x16161e, 0x08080c]);
    for (let k = 0; k < 9; k++) { const x = 30 + r() * 120, y = 96 + r() * 14; a.ell(x, y, 4 + r() * 8, 2 + r() * 3, 0x050508); }                   // scorch
    // the console, smashed: the yoke snapped, a screen cracked, wires hanging out (they spark)
    a.rrect(66, 92, 114, 108, 2, [0x5a6688, 0x2a3044, 0x141826]); a.rect(72, 95, 90, 102, 0x0a1a10); a.line([[73, 96], [80, 101], [86, 96], [89, 101]], 0x5aff8a);
    a.rect(94, 95, 108, 102, 0x2a0a0a); a.line([[95, 101], [101, 96], [107, 100]], 0x8a2a2a); a.line([[100, 92], [104, 80], [101, 74]], 0x4a5262, 3); a.px(101, 73, 0xffb0c0);   // the yoke, bent up
    for (const [x0, x1, c] of [[70, 62, 0xff3a2a], [78, 76, 0xffd23f], [110, 118, 0x3ad0ff]]) a.line([[x0, 106], [x0 + (x1 - x0) * 0.5, 112], [x1, 116]], c);
    // the rim: dented, the lights out
    a.rrect(2, 106, 177, 123, 4, [0xdfe6f0, 0x8a94a6, 0x4a5262]); a.rect(4, 115, 175, 117, 0x4a5262);
    for (let x = 10; x < 172; x += 12) { a.px(x, 110, 0xffffff); a.rect(x + 4, 119, x + 6, 120, x % 36 === 10 ? 0xff3a2a : 0x2a2a38); }
    a.poly([[60, 106], [70, 110], [80, 106]], [0x5a606a, 0x3a3f4a, 0x1a1e26]); a.poly([[132, 106], [138, 111], [146, 106]], [0x5a606a, 0x3a3f4a, 0x1a1e26]);   // dents
    // glass teeth all round the rim, tall and short, some cracked
    let x = 6;
    while (x < 172) {
      const w = 6 + r() * 12, h = 6 + r() * (x < 40 || x > 140 ? 40 : 26), lean = (r() - 0.5) * 8;
      a.poly([[x, 107], [x + w * 0.25 + lean, 107 - h], [x + w * 0.5, 107 - h * (0.4 + r() * 0.3)], [x + w * 0.8 + lean * 0.5, 107 - h * (0.6 + r() * 0.3)], [x + w, 107]], GL);
      a.line([[x + w * 0.3, 106], [x + w * 0.25 + lean, 108 - h]], 0xffffff);
      if (r() < 0.5) a.line([[x + w * 0.5, 104], [x + w * 0.6, 107 - h * 0.5]], 0x3a7aa8);
      x += w + r() * 6;
    }
    // a rib of the frame buckled up and snapped, and one still standing with a shard stuck to it
    a.line([[30, 106], [38, 70], [52, 50], [58, 54]], 0x8a94a6, 3); a.line([[31, 104], [39, 70], [52, 51]], 0xdfe6f0, 1);
    a.line([[150, 106], [146, 80], [136, 64]], 0x8a94a6, 3); a.poly([[140, 70], [148, 62], [150, 74]], GL);
    a.ell(58, 54, 2, 2, 0xffd23f);
  }, 0);
  pixSprite(scene, 'glassshard', 12, 12, a => { a.poly([[1, 10], [5, 1], [11, 6], [7, 11]], [0xffffff, 0xb8e4ff, 0x6aa8d8]); }, 0);
}

Object.assign(SaucerMixin, {
  // the boss turns up in the dome: he shakes, the glass cracks... and he bursts out
  kingSetup(e) {
    const G = this.sz;
    e.theta = 0; e.h = 20; e.phased = true; e.ch = 80; e.r = 58; e.ks = { st: 'breakout', t: 0, cd: 1.5, seq: 0, gait: 0, last: '', stomps: [], zap: 0, flinch: 0, swatCd: 0, phase: 1 };
    e.stompTop = 172;                                     // (his head and crown, not the middle of his belly: main.js stomp check)
    e.spr.setOrigin(0.5, 1).setDepth(6); e.spr.bsx = e.spr.bsy = 1.5; e.spr.setVisible(false);
    e.ov = e.ov || {}; e.ov.kg = this.add.graphics().setDepth(7.45);            // his beam, its aim line, falling-rat shadows, the crown's sparks
    G.breakout = 0.001; this.banner('THE RAT KING IS COMING OUT!');
  },
  // ---- THE RAT KING (v3.231): he never stands still for long, and there's no safe spot.
  //   KNOT SWEEP   haul a knot back (it glows), then sweep it across in front: LOW (jump) or HIGH (duck). Mad: a second
  //                sweep straight after at the other height.
  //   BELLY SLAM   crouch, leap at you, drop: shockwaves both ways (jump them), the ship pitches. Mad: 2 in a row, then 3.
  //   EYE BEAM     the huge eye glows and a thin red line follows you; it LOCKS (flashes white) - then fires a beam
  //                along that line. Move off the line after the flash.
  //   RAT RAIN     a roar, shadows on the deck: rats drop out of the sky onto them.
  //   MINION TOSS  plucks rats off his knot and lobs them.
  //   GET OFF!     stand (or bounce) on his head and both knots swat straight up. Bounce on him three times in a few
  //                seconds and his crown CRACKLES: landing on it then hurts.
  //   Half health he roars, his crown's knocked askew, he's faster and chains moves; a fifth left, faster again.
  kingAI(e, dt, P) {
    const G = this.sz, K = e.ks, toP = angDiff(P.theta, e.theta), dirP = Math.sign(toP) || 1, dist = Math.abs(toP) * R;
    const ph = e.hp < e.maxHp * 0.2 ? 3 : e.hp < e.maxHp * 0.5 ? 2 : 1, sp = ph === 3 ? 1.45 : ph === 2 ? 1.3 : 1, mad = ph >= 2;
    const g = e.ov.kg; g.clear();
    K.t += dt;
    if (K.st === 'breakout') {
      // he HAMMERS on the glass: blows coming faster and harder, each one a thud, a shake, spreading cracks and a
      // spray of shards; the last one takes the dome out
      e.spr.setAlpha(0);
      const HITS = [0.3, 0.8, 1.25, 1.65, 2.0, 2.3, 2.55, 2.75];
      K.hitN = K.hitN || 0;
      G.windup = K.hitN < HITS.length ? Math.max(0, Math.min(1, 1 - (HITS[K.hitN] - K.t) / 0.28)) : 0; G.nextSide = (K.hitN + 1) % 2 ? -1 : 1;
      if (K.hitN < HITS.length && K.t >= HITS[K.hitN]) {
        K.hitN++; G.crackLv = K.hitN; G.lunge = 0.18; const pw = K.hitN / HITS.length;
        const hx = (K.hitN % 2 ? -1 : 1) * rnd(10, 34), hh = rnd(60, 105); G.impacts = (G.impacts || []).concat([{ x: hx, h: hh, a: rnd(0, 6) }]);
        for (let k = 0; k < 3 + K.hitN * 2; k++) { const im = this.add.image(0, 0, 'glassshard').setDepth(8); im.bsx = im.bsy = rnd(0.5, 1.1); this.parts.push({ theta: wrap(hx / R), h: hh, vt: rnd(-160, 160), vh: rnd(80, 260), life: rnd(0.5, 0.9), spr: im, rot: 0, rv: rnd(-12, 12) }); }
        this.cameras.main.shake(160 + 160 * pw, 0.008 + 0.012 * pw); Sound.sfx('crash'); Sound.sfx(K.hitN % 2 ? 'clunk' : 'boom'); buzz(40 + 50 * pw);
        this.hitStop = Math.max(this.hitStop || 0, 0.05 + 0.04 * pw); this.cameras.main.flash(70, 255, 255, 255);
        this.addLight(wrap(hx / R), hh, 120, 0xd8f4ff, 1, 0.25);
        this.popup(wrap(hx / R), hh + 30, ['BANG!', 'THUD!', 'BANG!', 'CRACK!', 'WHAM!', 'BANG!', 'CRUNCH!', 'SMASH!'][K.hitN - 1], K.hitN > 5 ? '#ff5a3a' : '#ffffff', true); { const pp = this.popups[this.popups.length - 1]; if (pp) { pp.t.bsx = pp.t.bsy = 2.4 + 0.25 * K.hitN; pp.vh = 40; } }
        if (K.hitN === 3) this.banner('THE GLASS IS GIVING WAY...');
      }
      if (K.t > 3.0) {
        K.st = 'land'; K.t = 0; e.phased = false; e.spr.setVisible(true).setAlpha(1); if (G.crackG) G.crackG.clear(); e.spr.setTexture('k_air');
        e.h = 140; e.vh = 360; e.vt = dirP * 90;
        G.broken = true; G.breakout = 0; G.fall = 0.001; if (G.fists) { G.fists.forEach(f => f.destroy()); G.armG.destroy(); G.fists = null; }
        for (let k = 0; k < 40; k++) { const im = this.add.image(0, 0, 'glassshard').setDepth(8); im.bsx = im.bsy = rnd(0.7, 1.6); this.parts.push({ theta: wrap(rnd(-60, 60) / R), h: rnd(40, 140), vt: rnd(-300, 300), vh: rnd(150, 520), life: rnd(0.8, 1.4), spr: im, rot: 0, rv: rnd(-14, 14) }); }
        this.cameras.main.shake(400, 0.016); this.cameras.main.flash(200, 220, 240, 255); Sound.sfx('crash'); Sound.sfx('boom'); buzz([80, 40, 120]);
        this.banner('NOBODY AT THE WHEEL... WE\'RE GOING DOWN!');
      }
      return;
    }
    // ---- phase changes: a roar that stops everything for a moment
    if (ph > K.phase) { K.phase = ph; if (K.st !== 'land') { K.st = 'roar'; K.t = 0; } else K.roarNext = true; Sound.sfx('growl'); Sound.sfx('wail'); this.cameras.main.shake(500, 0.014); buzz([60, 30, 90]); }
    K.flinch = Math.max(0, K.flinch - dt); K.zap = Math.max(0, K.zap - dt); K.swatCd -= dt;
    K.stomps = K.stomps.filter(t => this.t - t < 4);
    if (ph === 3 && K.zap <= 0 && (K.zapCd = (K.zapCd || 6) - dt) <= 0) { K.zapCd = rnd(6, 9); K.zap = 2.5; Sound.sfx('zap'); }   // last fifth: the crown crackles now and then anyway
    if (K.zap > 0) this.kingZapFx(e, g);
    let frame = null;
    if (K.st === 'land') {                                // in the air (out of the dome, or a slam): ballistic
      e.vh -= this.gAt(e.theta) * dt; e.h += e.vh * dt; e.theta = wrap(e.theta + e.vt / R * dt);
      frame = 'k_air';
      if (e.h <= 0 && e.vh < 0) {
        e.h = 0; e.vh = 0;
        this.kingShock(e, K.slam ? 1 : 0.6);
        K.squash = 0.3;
        if (K.slam && K.combo > 0) { K.combo--; K.st = 'slamup'; K.t = 0.75 / sp - 0.35; }            // mad: straight back up for another
        else { K.slam = false; K.st = K.roarNext ? 'roar' : 'walk'; K.roarNext = false; K.t = 0; K.cd = rnd(0.7, 1.1) / sp; }
      }
      this.kingFrame(e, K, frame, mad); return;
    }
    // slides with the deck; holds on at the rim
    if (Math.abs(G.tilt) > 0.02) e.theta = wrap(e.theta + G.tilt * 70 / R * dt);
    if (Math.abs(angDiff(e.theta, 0)) > G.DH - 40 / R) e.theta = wrap(Math.sign(angDiff(e.theta, 0)) * (G.DH - 40 / R));
    K.squash = Math.max(0, (K.squash || 0) - dt);
    // GET OFF! - he hates you on (or right over) his head: both knots swat straight up
    const above = Math.abs(toP) * R < 75 && P.h > 70 && P.h < 300;
    K.aboveT = above ? (K.aboveT || 0) + dt : 0;
    if (K.st === 'walk' && K.swatCd <= 0 && K.aboveT > (mad ? 0.12 : 0.25)) { K.st = 'swat'; K.t = 0; K.hit = false; Sound.sfx('growl'); }
    if (K.st === 'walk') {
      if (K.squash > 0) frame = 'k_land';
      const moving = dist > 90;
      if (moving) { const v = 62 * sp; e.theta = wrap(e.theta + dirP * v / R * dt); K.gait += v * dt / 24; }
      e.spr.setFlipX(dirP < 0);
      if (!frame) frame = moving ? (mad ? 'k_mw' : 'k_w') + (Math.floor(K.gait) % 4) : (Math.sin(this.t * 7) > 0.97 && !mad ? 'k_bl' : (mad ? 'k_mi' : 'k_i') + (Math.floor(this.t * 2.5) % 2));
      if ((K.cd -= dt) <= 0) this.kingPick(e, K, P, dist, dirP, ph, sp);
    } else if (K.st === 'roar') {                          // phase change: rats rain down with it
      frame = 'k_roar'; e.spr.setFlipX(dirP < 0);
      if (K.t > 0.15 && !K.roared) { K.roared = true; this.popup(e.theta, e.h + 210, 'ROOOAAAR!', '#ff5a3a', true); }
      if (K.t > 1.1) { K.roared = false; K.st = 'rain'; K.t = 0; K.n = 0; }
    } else if (K.st === 'sweep') {                        // wind-up, then the knot sweeps across in front of him
      const wind = (K.second ? 0.4 : 0.7) / sp;
      frame = K.t < wind ? (K.high ? 'k_wh' : 'k_wl') : (K.high ? 'k_sh' : 'k_sl');
      if (K.t > wind && !K.hit) {
        K.hit = true; Sound.sfx('whoosh'); this.cameras.main.shake(120, 0.006);
        K.swing = { t: 0, dir: K.dir, high: K.high };
        const dx = angDiff(P.theta, e.theta) * R * K.dir, low = !K.high;
        const hitLow = low && P.h < 46, hitHigh = !low && P.h + (P.duck ? 30 : 62) > 64 && P.h < 150;
        if (dx > -20 && dx < 170 && (hitLow || hitHigh) && P.invuln <= 0 && this.state === 'play') { this.hurt(); P.vx = K.dir * 320; P.vh = Math.max(P.vh, 260); }
      }
      if (K.t > wind + 0.45) {
        if (mad && !K.second && Math.random() < (ph === 3 ? 0.75 : 0.45)) { K.second = true; K.high = !K.high; K.t = 0; K.hit = false; K.dir = dirP; Sound.sfx('charge'); this.popup(e.theta, e.h + 200, K.high ? 'DUCK!' : 'JUMP!', '#ffd23f'); }
        else { K.st = 'walk'; K.second = false; K.cd = rnd(0.8, 1.3) / sp; K.hit = false; }
      }
    } else if (K.st === 'toss') {                         // plucks rats off his arm and lobs them
      frame = Math.floor(K.t * 6) % 2 ? 'k_toss' : 'k_i0';
      if (K.t > 0.45 && K.n > 0) {
        K.t = 0.2; K.n--;
        const r = this.makeEnemy('steward', e.theta, dirP); r.h = 150; r.vh = 420; r.tossV = dirP * rnd(140, 260); this.enemies.push(r);
        Sound.sfx('squeak'); this.burst(e.theta, 150, 'spark', 4, 0.6);
      }
      if (K.n <= 0 && K.t > 0.6) { K.st = 'walk'; K.cd = rnd(0.7, 1.2) / sp; }
    } else if (K.st === 'slamup') {                       // a crouch, then a huge leap at where Chris is (where he's heading, when mad)
      frame = 'k_cr';
      if (K.t > 0.75 / sp) {
        K.st = 'land'; K.slam = true; e.vh = 640;
        const lead = mad ? (P.vx || 0) * 0.6 : 0;
        e.vt = Math.max(-300, Math.min(300, (toP * R + lead) / 1.3)); Sound.sfx('jump');
      }
    } else if (K.st === 'beam') {                         // EYE BEAM: track... LOCK (white flash)... FIRE
      frame = 'k_eye'; e.spr.setFlipX(dirP < 0);
      const track = 0.95 / sp, lock = 0.3, fire = 0.32, eye = this.kingEye(e);
      if (K.t < track) { K.aim = { theta: P.theta, h: P.h + 24 }; }
      if (K.t >= track && !K.locked) { K.locked = true; Sound.sfx('charged'); }
      const A = this.kingBeamLine(e, eye, K.aim);
      if (K.t < track + lock) {                            // the aim line: thin and red, flashing white once it's locked
        const pa = this.screenPos(eye.theta, eye.h), pb = this.screenPos(A.theta, A.h), lk = K.t >= track;
        g.lineStyle((lk ? 3 : 2) * this.zoom, lk && Math.floor(K.t * 24) % 2 ? 0xffffff : 0xff3a2a, lk ? 1 : 0.8).lineBetween(pa.x, pa.y, pb.x, pb.y); g.fillStyle(0xff3a2a, 0.9).fillCircle(pb.x, pb.y, 4 * this.zoom);
      } else if (K.t < track + lock + fire) {             // the beam itself
        if (!K.fired) { K.fired = true; Sound.sfx('beam'); this.cameras.main.shake(180, 0.008); this.burst(A.theta, Math.max(4, A.h), 'spark', 14, 1.2); this.addLight(A.theta, Math.max(10, A.h), 120, 0xff4a2a, 1, 0.3); }
        const pa = this.screenPos(eye.theta, eye.h), pb = this.screenPos(A.theta, A.h), z = this.zoom, w = 1 - (K.t - track - lock) / fire;
        g.lineStyle(16 * z * (0.5 + w * 0.5), 0xff3a2a, 0.55).lineBetween(pa.x, pa.y, pb.x, pb.y); g.lineStyle(6 * z, 0xffffff, 0.95).lineBetween(pa.x, pa.y, pb.x, pb.y);
        if (!K.beamHit && P.invuln <= 0 && this.state === 'play' && this.kingBeamHits(e, eye, A, P)) { K.beamHit = true; this.hurt(); P.vh = Math.max(P.vh, 240); }
        if (Math.random() < dt * 40) this.burst(A.theta, Math.max(4, A.h), 'flame', 1, 0.5);
      } else {
        K.locked = K.fired = K.beamHit = false;
        if (mad && !K.again && Math.random() < 0.5) { K.again = true; K.t = 0.35; } else { K.again = false; K.st = 'walk'; K.cd = rnd(0.7, 1.2) / sp; }
      }
    } else if (K.st === 'rain') {                         // RAT RAIN: shadows on the deck, then rats drop on them
      frame = K.t < 0.5 ? 'k_roar' : (mad ? 'k_mi' : 'k_i') + (Math.floor(this.t * 2.5) % 2);
      if (!K.drops) {
        const n = ph === 3 ? 6 : ph === 2 ? 5 : 3; K.drops = [];
        for (let k = 0; k < n; k++) {                      // one right on him, the rest spread round him (never two on top of each other)
          let th = k === 0 ? P.theta : wrap(P.theta + (k % 2 ? 1 : -1) * Math.ceil(k / 2) * rnd(70, 110) / R);
          if (Math.abs(angDiff(th, 0)) > G.DH - 30 / R) th = wrap(Math.sign(angDiff(th, 0)) * (G.DH - 30 / R));
          K.drops.push({ theta: th, t: -0.15 * k - 0.9 });
        }
        Sound.sfx('alarm');
      }
      let live = false;
      for (const D of K.drops) {
        D.t += dt; if (D.done) continue; live = true;
        const p = this.screenPos(D.theta, 0), z = this.zoom, u = Math.min(1, Math.max(0, (D.t + 0.9) / 0.9));
        if (D.t > -0.9) {                                  // the shadow grows as the rat comes down; a ring round it, flashing at the end
          g.fillStyle(0x000000, 0.35 + 0.35 * u).fillEllipse(p.x, p.y, (14 + 30 * u) * z, (5 + 7 * u) * z);
          g.lineStyle(2 * z, 0xff5a3a, D.t > -0.3 && Math.floor(this.t * 16) % 2 ? 1 : 0.6).strokeEllipse(p.x, p.y, 46 * z, 14 * z);
          const q = this.screenPos(D.theta, 30 + 400 * (1 - u)); g.fillStyle(0xc4c8dc, 0.9).fillEllipse(q.x, q.y, 10 * z, 8 * z); g.fillStyle(0xffb0c0, 1).fillCircle(q.x - 3 * z, q.y - 4 * z, 2 * z).fillCircle(q.x + 3 * z, q.y - 4 * z, 2 * z);   // the rat itself, falling
        }
        if (D.t >= 0) {
          D.done = true;
          if (this.enemies.length < 10) { const r = this.makeEnemy('steward', D.theta, dirP); r.h = 34; r.vh = -500; this.enemies.push(r); }
          this.burst(D.theta, 4, 'crumb', 8, 0.9); Sound.sfx('splat'); this.cameras.main.shake(60, 0.004);
          if (Math.abs(angDiff(P.theta, D.theta)) * R < 22 && P.h < 34 && P.invuln <= 0 && this.state === 'play') this.hurt();   // landed right on him
        }
      }
      if (!live && K.t > 1) { K.drops = null; K.st = 'walk'; K.cd = rnd(0.6, 1.0) / sp; }
    } else if (K.st === 'swat') {                         // GET OFF!: both knots shoot straight up
      const tell = mad ? 0.28 : 0.38;
      frame = K.t < tell ? 'k_cr' : 'k_swat';
      if (K.t >= tell && !K.hit) {
        K.hit = true; Sound.sfx('whoosh'); Sound.sfx('squeak'); this.cameras.main.shake(140, 0.008);
        if (Math.abs(angDiff(P.theta, e.theta)) * R < 82 && P.h > 40 && P.h < 290 && P.invuln <= 0 && this.state === 'play') { this.hurt(); P.vx = (Math.sign(angDiff(P.theta, e.theta)) || P.facing || 1) * 380; P.vh = Math.max(P.vh, 380); }
      }
      if (K.t > tell + 0.35) { K.st = 'walk'; K.swatCd = mad ? 1.1 : 1.6; K.cd = Math.max(K.cd, 0.4); K.hit = false; }
    }
    this.kingFrame(e, K, frame, mad);
  },
  kingFrame(e, K, frame, mad) {
    if (K.flinch > 0 && (K.st === 'walk' || K.st === 'toss')) frame = 'k_hurt';
    if (frame && e.spr.texture.key.replace(/@d$/, '') !== frame) e.spr.setTexture(frame);
  },
  // what next: mostly at random (never the same thing twice running), but it suits the distance
  kingPick(e, K, P, dist, dirP, ph, sp) {
    const W = { sweep: dist < 230 ? 3 : 0.4, slam: 2, beam: dist > 180 ? 3 : 1, rain: ph >= 2 ? 2.2 : 1.2, toss: this.enemies.length < 6 ? 1 : 0 };
    W[K.last] = 0;
    let tot = 0; for (const k in W) tot += W[k];
    let r = Math.random() * tot, m = 'slam'; for (const k in W) { r -= W[k]; if (r <= 0) { m = k; break; } }
    K.last = m; K.t = 0;
    if (m === 'sweep') { K.st = 'sweep'; K.high = Math.random() < 0.5; K.dir = dirP; K.hit = false; Sound.sfx('charge'); this.popup(e.theta, e.h + 200, K.high ? 'DUCK!' : 'JUMP!', '#ffd23f'); }
    else if (m === 'toss') { K.st = 'toss'; K.n = ph >= 2 ? 3 : 2; if (this.bossWarn) this.bossWarn(e, 0.45); }
    else if (m === 'beam') { K.st = 'beam'; Sound.sfx('charge'); if (this.bossWarn) this.bossWarn(e, 0.9 / sp); }
    else if (m === 'rain') { K.st = 'roar'; K.roared = true; Sound.sfx('growl'); }
    else { K.st = 'slamup'; K.combo = ph === 3 ? 2 : ph === 2 ? 1 : 0; Sound.sfx('charge'); if (this.bossWarn) this.bossWarn(e, 0.75 / sp); }
  },
  // the big eye, in the world (his art is 160x140 at 1.5x, feet at the bottom middle; the eye at (94, 45))
  kingEye(e) { const f = e.spr.flipX ? -1 : 1, k = e.spr.bsx || 1.5; return { theta: wrap(e.theta + f * 14 * k / (R + e.h + 95 * k)), h: e.h + 95 * k }; },
  // the beam runs from the eye through where it was aimed, on until it hits the deck (or 620 px)
  kingBeamLine(e, eye, aim) {
    const ax = angDiff(aim.theta, eye.theta) * R, ah = aim.h - eye.h, L = Math.hypot(ax, ah) || 1, ux = ax / L, uh = ah / L;
    let len = 620; if (uh < -0.05) len = Math.min(len, eye.h / -uh);
    return { theta: wrap(eye.theta + ux * len / R), h: eye.h + uh * len, ux, uh, len };
  },
  kingBeamHits(e, eye, A, P) {                            // Chris's middle within 18 px of the beam (his body's ~12: a graze doesn't count)
    for (const yy of [P.h + 10, P.h + 26, P.h + 40]) {
      const px = angDiff(P.theta, eye.theta) * R, ph = yy - eye.h, s = Math.max(0, Math.min(A.len, px * A.ux + ph * A.uh));
      if (Math.hypot(px - A.ux * s, ph - A.uh * s) < (P.duck && yy > P.h + 20 ? 0 : 14)) return true;
    }
    return false;
  },
  // his crown crackling: sparks and little arcs (landing on him now hurts)
  kingZapFx(e, g) {
    const k = e.spr.bsx || 1.5, top = { theta: e.theta, h: e.h + 172 }, z = this.zoom, c = this.screenPos(top.theta, top.h);
    for (let i = 0; i < 3; i++) { let x = c.x + rnd(-30, 30) * z, y = c.y - rnd(0, 10) * z; const pts = [{ x, y }]; for (let j = 0; j < 4; j++) { x += rnd(-10, 10) * z; y -= rnd(4, 12) * z; pts.push({ x, y }); } g.lineStyle(2 * z, Math.random() < 0.5 ? 0x9ae8ff : 0xffffff, 0.9).strokePoints(pts, false); }
    if (Math.random() < 0.3) this.burst(top.theta, top.h, 'spark', 1, 0.6);
  },
  // jumped on: a little damage, a flinch - and three in a few seconds sets the crown crackling. Landing on it then HURTS.
  kingStomped(e, top, pound) {
    const K = e.ks, P = this.pl;
    P.vh = pound ? 560 : 480; P.h = top + 1; P.diving = false; P.bounceT = 0.45; P.jetArmed = false;
    P.vx = (Math.sign(angDiff(P.theta, e.theta)) || P.facing || 1) * 230;
    if (K.zap > 0) {
      this.hurt(); this.burst(P.theta, top, 'spark', 16, 1.3); Sound.sfx('zap'); this.cameras.main.shake(120, 0.008);
      if (!this.kingZapTip) { this.kingZapTip = true; this.banner('ZAP! NOT THE CROWN!'); }
      return;
    }
    e.hp -= pound ? 8 : 4; K.flinch = 0.25; K.stomps.push(this.t);
    this.stompBoost(); P.invuln = Math.max(P.invuln, 0.2);
    e.flash = 0.08; e.flashCd = 0.15; e.spr.setTintFill(0xffffff); e.spr.hsq = 1.3; this.hitStop = Math.max(this.hitStop || 0, 0.05);
    this.burst(e.theta, top, 'spark', 8, 0.9); Sound.sfx('jump'); Sound.sfx('squeak'); buzz(20);
    if (K.stomps.length >= 3) { K.stomps = []; K.zap = K.phase >= 2 ? 3.2 : 2.6; Sound.sfx('zap'); }
    K.swatCd = Math.min(K.swatCd, 0.2);                   // ...and he wants you OFF
  },
  // the slam: a shockwave runs both ways along the deck, and the ship pitches toward it
  kingShock(e, power) {
    const G = this.sz;
    G.waves = G.waves || [];
    for (const d of [-1, 1]) G.waves.push({ theta: e.theta, dir: d, t: 0, power });
    this.cameras.main.shake(260, 0.012 * power); Sound.sfx('crash'); this.burst(e.theta, 4, 'spark', 16, 1.3); buzz(70);
    if (G.tState === 'idle' && power >= 1) { G.tState = 'over'; G.tiltDir = Math.sign(angDiff(e.theta, 0)) || 1; G.tT = 1.4; }
  },
  kingWaves(dt) {
    const G = this.sz, P = this.pl; if (!G.waves) return;
    for (let i = G.waves.length - 1; i >= 0; i--) {
      const W = G.waves[i]; W.t += dt; const px = W.dir * 300 * W.t;
      const th = wrap(W.theta + px / R);
      if (!W.hit && Math.abs(angDiff(P.theta, th)) * R < 18 && P.h < 24 && P.invuln <= 0 && this.state === 'play') { W.hit = true; this.hurt(); P.vh = 300; }
      if (Math.random() < dt * 30) this.burst(th, 4, 'spark', 1, 0.5);
      if (W.t > 2.2 || Math.abs(angDiff(th, 0)) > G.DH) G.waves.splice(i, 1);
    }
  },
  // the dive: FREE FALL (light) and PULL UP (heavy) spells, wild pitching
  saucerFall(dt) {
    const G = this.sz, P = this.pl;
    G.fall += dt;
    G.fs = G.fs || { st: 'dive', t: 3 };
    G.fs.t -= dt;
    if (G.fs.t <= 0) {
      if (G.fs.st === 'dive') { G.fs.st = Math.random() < 0.5 ? 'free' : 'pull'; G.fs.t = G.fs.st === 'free' ? rnd(2.2, 3) : rnd(1.4, 2); this.banner(G.fs.st === 'free' ? 'FREE FALL!' : 'PULL UP!'); Sound.sfx(G.fs.st === 'free' ? 'whoosh' : 'alarm'); if (G.fs.st === 'pull') this.cameras.main.shake(300, 0.01); }
      else { G.fs.st = 'dive'; G.fs.t = rnd(3, 5); }
    }
    const goalG = G.fs.st === 'free' ? 0.35 : (G.fs.st === 'pull' ? 1.55 : 1);
    this.gravMul = (this.gravMul || 1) + (goalG - (this.gravMul || 1)) * Math.min(1, dt * 4);
    if (G.fs.st === 'free' && Math.random() < dt * 6) { P.vh += 30; }                                    // lifted off the deck
    if (Math.random() < dt * 1.5) this.cameras.main.shake(80, 0.003);
  }
});

// =====================================================================================================================
//  THE SAUCER, FLYING. It sat in a flat purple sky with a little disc of a planet in the corner. Now:
//   - PARMESAN PRIME far below, curving across the bottom of the screen (the real planet, hazed by the height), turning
//     slowly under us - we're flying over it. Diving at the end, it swells up to meet us.
//   - CLOUDS rushing past in two layers below the deck (and the odd wisp whipping past in front), banking with the helm
//   - THE ESCORT FLEET: little saucers keeping station in the distance, lights blinking, banking with us
//   - working kit on the deck: radio masts with blinking tips, a radar dish sweeping round, vents letting off steam,
//     the Rat King's flags snapping in the wind (props + proplife.js)
// =====================================================================================================================
function makeSaucerFlyTextures(scene) {
  if (scene.textures.exists('sc_mast')) return;
  const INK = 0x1a1020, STEEL = [0xdfe6f0, 0x8a94a6, 0x4a5262], DARKS = [0x6a7488, 0x3a4256, 0x1e2232], GOLD = [0xfff0a0, 0xffc83a, 0xb07a1a], RED = [0xff7a5a, 0xd8301a, 0x8a1408];
  pixSprite(scene, 'sc_mast', 20, 90, a => {                       // a radio mast: lattice, cross-arms, a red lamp on top
    a.rrect(4, 82, 16, 89, 2, DARKS); a.rect(9, 6, 11, 84, STEEL[1]); a.rect(9, 6, 9, 84, STEEL[0]);
    for (let y = 14; y < 82; y += 8) { a.line([[6, y], [14, y + 6]], DARKS[1]); a.line([[14, y], [6, y + 6]], DARKS[1]); }
    for (const [y, w] of [[18, 7], [34, 5], [50, 6]]) { a.rect(10 - w, y, 10 + w, y + 1, STEEL[1]); a.px(10 - w, y + 2, STEEL[2]); a.px(10 + w, y + 2, STEEL[2]); }
    a.ell(10, 4, 3, 3, RED);
  });
  for (let f = 1; f <= 4; f++) pixSprite(scene, 'sc_radar_' + f, 40, 46, a => {   // the radar dish, sweeping round (4 frames: the dish turning)
    const w = [1, 0.55, 0.15, 0.55][f - 1], fl = f === 4 ? -1 : 1;
    a.rrect(13, 38, 27, 45, 2, DARKS); a.rect(18, 24, 22, 39, STEEL[1]);
    const cx = 20, cy = 18;
    if (w > 0.2) { a.ell(cx, cy, 17 * w, 12, STEEL); a.ell(cx + fl * 2 * w, cy, 13 * w, 9, [0xc8d0dc, 0x8a94a6, 0x5a6478]); a.line([[cx, cy], [cx + fl * 10 * w, cy - 8]], STEEL[2]); a.ell(cx + fl * 10 * w, cy - 8, 1.6, 1.6, GOLD); }
    else { a.rect(cx - 2, cy - 12, cx + 2, cy + 12, STEEL[1]); a.rect(cx - 2, cy - 12, cx - 2, cy + 12, STEEL[0]); }
  });
  pixSprite(scene, 'sc_vent', 34, 18, a => {                       // a deck vent: a grille in a raised housing
    a.rrect(1, 6, 33, 17, 3, DARKS); a.rrect(5, 8, 29, 14, 2, [0x2a3044, 0x1a1e2c, 0x0e101a]);
    for (let x = 7; x < 28; x += 4) a.rect(x, 8, x + 1, 14, STEEL[2]);
    a.px(3, 9, STEEL[0]); a.px(31, 9, STEEL[0]);
  });
  pixSprite(scene, 'sc_flag', 40, 64, a => {                       // the Rat King's flag on a gold pole: purple, a crowned rat skull
    a.rect(2, 4, 3, 63, GOLD[1]); a.ell(2.5, 3, 2.5, 2.5, GOLD);
    a.poly([[4, 6], [38, 8], [34, 18], [38, 30], [4, 28]], [0x9a4ae0, 0x6a2aa8, 0x3a1470]);
    a.rect(4, 6, 38, 7, GOLD[1]);
    a.ell(19, 18, 5, 4.5, 0xfffbe8); a.px(17, 18, INK); a.px(21, 18, INK); a.rect(17, 21, 21, 22, 0xfffbe8); a.px(18, 22, INK); a.px(20, 22, INK);
    a.poly([[14, 13], [16, 9], [19, 12], [22, 9], [24, 13]], GOLD);
  });
  pixSprite(scene, 'sc_escort', 44, 20, a => {                     // a distant escort saucer (drawn small, tinted into the haze)
    a.ell(22, 12, 21, 5, [0x8a94a6, 0x4a5262, 0x232a3e]); a.ell(22, 8, 9, 6, [0xbfe6ff, 0x5aa0d0, 0x2a5a8a]); a.rect(4, 13, 40, 14, 0x141826);
    for (const x of [9, 16, 28, 35]) a.px(x, 12, 0xffd86a);
  });
}

const SaucerFlyMixin = {
  scFlyInit() {
    const G = this.sz; if (!G || G.fly) return;
    makeSaucerFlyTextures(this);
    if (!this.textures.exists('sc_below')) makeParmPlanet(this, 'sc_below', 520);
    const F = G.fly = { clouds: [], fleet: [], t: 0 };
    F.planet = this.add.image(0, 0, 'sc_below').setDepth(0.42).setScrollFactor(0);
    F.atmo = this.add.graphics().setDepth(0.425).setScrollFactor(0);
    F.haze = this.add.graphics().setDepth(0.43).setScrollFactor(0);
    // clouds: a far layer just above the planet's horizon, a near one under the deck, and a few wisps that whip past in front
    for (let i = 0; i < 14; i++) F.clouds.push({ im: this.add.image(0, 0, 'fogbank' + (i % 2)).setDepth(0.44).setScrollFactor(0), lay: 0, x: Math.random() * 1.4 - 0.2, y: 0.55 + Math.random() * 0.12, s: 2 + Math.random() * 2, sp: 0.03 + Math.random() * 0.02 });
    for (let i = 0; i < 8; i++) F.clouds.push({ im: this.add.image(0, 0, 'fogbank' + (i % 2)).setDepth(1.04).setScrollFactor(0), lay: 1, x: Math.random() * 1.4 - 0.2, y: 0.9 + Math.random() * 0.1, s: 3.5 + Math.random() * 2.5, sp: 0.11 + Math.random() * 0.05 });
    for (let i = 0; i < 2; i++) F.clouds.push({ im: this.add.image(0, 0, 'fogbank' + (i % 2)).setDepth(8.45).setScrollFactor(0), lay: 2, x: 1.3 + i * 1.2, y: 0.9 + Math.random() * 0.08, s: 5 + Math.random() * 2, sp: 0.34 });
    // the escort fleet keeping station out there, at different distances
    for (const [x, y, s] of [[0.12, 0.3, 1.0], [0.82, 0.22, 0.7], [0.66, 0.46, 1.25], [0.3, 0.16, 0.55]]) F.fleet.push({ im: this.add.image(0, 0, 'sc_escort').setDepth(0.455).setScrollFactor(0), x, y, s, ph: Math.random() * 6 });
    F.lights = this.add.graphics().setDepth(0.46).setScrollFactor(0).setBlendMode(Phaser.BlendModes.ADD);
  },
  scFlyDraw() {
    const G = this.sz; if (!G) return; if (!G.fly) this.scFlyInit(); const F = G.fly; if (!F) return;
    const dt = this.lastDt || 0.016, W = this.W, H = this.H, t = this.t, tilt = G.tilt || 0, sky = 0x2a2a5a;
    F.t += dt;
    const fk = G.fall ? Math.min(1, G.fall / 40) : 0, bank = tilt * 0.06;          // (diving: the planet swells up to meet us)
    // ---- the planet below
    const pr = W * (0.85 + 0.9 * fk), top = H * (0.56 - 0.4 * fk) + tilt * 10, cx = W * 0.5 - tilt * W * 0.05, cy = top + pr;
    const sc = pr * 2 / F.planet.width; F.planet.setPosition(cx, cy).setScale(sc).setRotation(-F.t * 0.02 + bank).setTint(0xc8d4f0).setAlpha(1);
    const A = F.atmo; A.clear();
    for (let k = 0; k < 5; k++) A.lineStyle((14 - k * 2.5) * (W / 870), [0x9fd8ff, 0xb8e4ff, 0xd8f0ff, 0xeef8ff, 0xffffff][k], 0.10 + k * 0.05).strokeCircle(cx, cy, pr + (10 - k * 2) * (W / 870));   // the atmosphere's rim
    const Hz = F.haze; Hz.clear();                                                                // the height: everything below hazed into the sky
    for (let k = 0; k < 4; k++) Hz.fillStyle(sky, 0.07).fillCircle(cx, cy, pr - k * 10 * (W / 870));
    Hz.fillStyle(0x5a6a9a, 0.12).fillCircle(cx, cy, pr);
    // ---- clouds
    for (const C of F.clouds) {
      C.x -= (C.sp * (1 + Math.abs(tilt) * 0.6) + (C.lay === 2 ? 0 : 0)) * dt * (G.fall ? 0.4 : 1);
      if (G.fall) C.y -= C.sp * 0.8 * dt;
      if (C.x < -0.35) { C.x += 1.7 + Math.random() * 0.2; C.y = C.lay === 0 ? 0.55 + Math.random() * 0.12 : C.lay === 1 ? 0.9 + Math.random() * 0.1 : 0.9 + Math.random() * 0.08; }
      if (C.y < -0.2) C.y += 1.3;
      const y = H * (C.y - fk * 0.3) + tilt * (C.lay + 1) * 14 + Math.sin(t * 0.4 + C.x * 6) * 3;
      C.im.setPosition(C.x * W, y).setScale(C.s * (W / 870), C.s * 0.8 * (W / 870)).setRotation(bank * (C.lay + 1) * 0.5)
        .setAlpha(C.lay === 0 ? 0.45 : C.lay === 1 ? 0.38 : 0.28).setTint(C.lay === 0 ? 0xc8c0e8 : 0xe8e4ff);
    }
    // ---- the escort fleet
    const L = F.lights; L.clear();
    for (const E of F.fleet) {
      const x = W * E.x + Math.sin(t * 0.3 + E.ph) * 12 - tilt * 20 * E.s, y = H * E.y + Math.sin(t * 0.7 + E.ph) * 4 + tilt * 8 * E.s - fk * H * 0.3;
      E.im.setPosition(x, y).setScale(E.s * 1.6 * (W / 870)).setRotation(bank * 2).setTint(E.s > 1 ? 0xb0b8d0 : 0x8088a8).setAlpha(0.55 + 0.35 * E.s / 1.25);
      const on = Math.floor(t * 2 + E.ph) % 2, w2 = 22 * E.s * 1.6 * (W / 870);
      L.fillStyle(on ? 0xff3a2a : 0x3aff8a, 0.9).fillCircle(x - w2 * 0.9, y + 2, 1.6 * E.s); L.fillStyle(on ? 0x3aff8a : 0xff3a2a, 0.9).fillCircle(x + w2 * 0.9, y + 2, 1.6 * E.s);
      L.fillStyle(0x9fd8ff, 0.25).fillEllipse(x, y + 8 * E.s, w2 * 0.6, 4 * E.s);              // its underside glow
    }
  },
};
