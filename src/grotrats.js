// =====================================================================================================================
//  grotrats.js - THE RAT-PALADIN AND THE WELDER RAT, REDRAWN GROTESQUE (v3.243)
//  ------------------------------------------------------------------------------------------------------------------
//  The two weakest enemies in the game (a grey lump, and a muddle of shapes behind a grey bar), repainted with the
//  richer Parmesan Prime painter (ppPaint: 5-tone ramps, dithering, grain, ink outline) in a grotesque, funny style:
//   RAT-PALADIN  a fat, mangy rat crammed into dented, rusty tin armour three sizes too small: his hairy pink belly
//                spills out under the breastplate, his snout pokes out of a hole in the bucket helm with a bloodshot
//                eye pressed to the slit, yellow buck teeth, a string of drool, a moulting plume, a cheese-wedge shield
//                with a bite out of it and a rusty butter knife (with butter on). He waddles; every so often he flips
//                the visor up for a gawp (bulging mismatched eyes, rotten grin, tongue out) and then BURPS.
//   WELDER RAT   a hunched, singed sewer rat in a scorched leather apron, a gas tank strapped to his back, cracked
//                goggles, a burnt-off ear, a bald smouldering patch, a matchstick in his buck teeth and a pink toe out
//                of a hole in his boot. His riot shield is a sheet of grater with his nose poking through one of the
//                holes. On the tell he pops up, torch held high spitting sparks, grinning like a maniac; torching, he
//                cackles with the goggles lit orange.
//  Same keys as before (en_paladin_*, en_goggle_*), so EN_ANIM (enemyanim.js) picks the frames as it did.
// =====================================================================================================================
function makeGrotRats(scene) {
  const P = PPR, INK = PPR.INK;
  const FUR = [0xc4b4ae, 0x9c8a86, 0x74625e, 0x4e3e3c, 0x2c2224];            // mangy grey-brown
  const BFUR = [0xb8b0a8, 0x8e8680, 0x686060, 0x464040, 0x282424];           // the welder's sooty grey fur
  const SKIN = [0xffd4d4, 0xf4a2ac, 0xd4707e, 0x9c4656, 0x622838];           // pink: belly, ears, nose, tail
  const TIN = [0xe2e8ee, 0xaeb6c2, 0x7c8494, 0x515868, 0x2c3140];            // dull, dented tin
  const CHED = [0xfff0a0, 0xffcc3c, 0xeea020, 0xb46810, 0x683406];           // cheddar
  const TEETH = [0xfff8d0, 0xf2dc80, 0xcaa446, 0x8c6624, 0x4c3210];          // yellowed teeth
  const LEATH = [0xd09a66, 0xa8703e, 0x7c4c24, 0x522e10, 0x2e1806];          // the apron
  const BOOT = [0x7e6650, 0x5c4632, 0x3e2c1c, 0x281a0e, 0x160c06];
  const CLOTH = [0x9ab0d0, 0x6c84ac, 0x4a5e84, 0x303e5c, 0x1a2234];          // grubby blue overalls
  const MOULD = 0x7aa83a, DROOL = 0xd8f2ff, MAW = 0x3a0c18, EYEW = [0xffffff, 0xf8f2e2, 0xe0d4c0, 0xb8a890, 0x8a7a64];
  const BURP = [0xe4f4a0, 0xbcd86a, 0x8eb444, 0x648a2c, 0x3e5a18];
  const clear = (a, x, y) => a.set(x, y, -1);
  const eye = (a, x, y, r, dx, dy, o) => { o = o || {};                    // a bulging, bloodshot eye
    a.ell(x, y, r, r, EYEW); const vr = o.veins === undefined ? 3 : o.veins;
    for (let k = 0; k < vr; k++) { const t = k * 2.1 + x * 0.7; a.set(Math.round(x + Math.cos(t) * (r - 0.6)), Math.round(y + Math.sin(t) * (r - 0.6)), 0xe23a3a); }
    const pr = o.pr || Math.max(1, Math.round(r * 0.35));
    a.ell(x + Math.round(dx * r * 0.45), y + Math.round(dy * r * 0.45), pr, pr, o.iris || INK);
    a.set(Math.round(x - r * 0.4), Math.round(y - r * 0.45), 0xffffff); };
  const fly = (a, x, y) => { a.set(x, y, 0x2a2a30); a.set(x + 1, y, 0x2a2a30); a.set(x, y - 1, 0xdff4ff); a.set(x + 1, y - 1, 0xb8d8f0); };

  // ---------------------------------------------------------------- THE RAT-PALADIN (54 x 50, feet on row 48)
  const paladin = (key, o) => ppPaint(scene, key, 54, 50, a => {
    const by = o.by || 0, sh = o.sh || 0, pl = o.pl || 0, t = o.tail || 0;
    // the tail: bald, pink, scabby, a grubby plaster on the end
    a.line([[13, 39], [7, 39], [3, 35], [2, 29], [4, 24 + t], [8, 21 + t]], SKIN[2], 2);
    a.line([[12, 40], [7, 40], [4, 37]], SKIN[3]); a.set(3, 31, SKIN[4]); a.set(4, 27 + t, 0x6a2a20);
    a.box(7, 20 + t, 9, 22 + t, [0xf4ead0, 0xe0d0b0, 0xc4b08c, 0x9a8462, 0x6a5a40], 0.2); a.set(8, 21 + t, 0xb04030);
    // the butter knife, over the back shoulder (rusty, with a pat of butter still on it)
    const kb = by + (o.kb || 0);
    a.poly([[12, 29 + kb], [2, 10 + kb], [4, 5 + kb], [10, 6 + kb], [16, 27 + kb]], TIN, 0.3, { grain: 0.1 }); a.line([[3, 10 + kb], [11, 28 + kb]], TIN[3]);
    a.line([[6, 8 + kb], [12, 26 + kb]], TIN[0]); a.pits(5, 10 + kb, 14, 26 + kb, 7, P.RUST[2], P.RUST[1]);
    a.ell(7, 6 + kb, 3, 2, [0xfffce0, 0xfff09a, 0xf4d460, 0xc8a438, 0x8a6e1c]);
    a.line([[13, 28 + kb], [15, 33 + kb]], 0x6a4020, 2);
    // the legs: tin greaves, pointy sabatons
    for (const [x, d] of [[19, o.l[0]], [31, o.l[1]]]) { const lift = d > 0 ? 1 : 0, xx = x + d;
      a.box(xx - 2, 40, xx + 2, 45 - lift, TIN, 0.1); a.line([[xx - 2, 42], [xx + 2, 42]], TIN[3]);
      a.poly([[xx - 3, 45 - lift], [xx + 4, 45 - lift], [xx + 7, 48 - lift], [xx - 3, 48 - lift]], TIN, 0.25); a.set(xx - 1, 46 - lift, 0xffffff); }
    // the hairy pink belly, spilling out under the breastplate
    a.ell(27, 41 + by, 10, 5, SKIN, { grain: 0.4 }); a.set(28, 42 + by, SKIN[4]); a.set(29, 42 + by, SKIN[3]);
    for (const [x, y] of [[22, 42], [25, 44], [31, 44], [33, 41], [20, 40], [35, 43]]) a.set(x, y + by, FUR[3]);
    // the breastplate: dented, rusting, a size too small
    a.ell(25, 31 + by, 13, 10, TIN, { grain: 0.08 }); a.ell(19, 24 + by, 6, 4, TIN);       // + the pauldron
    a.line([[19, 27 + by], [24, 31 + by]], TIN[3]); a.line([[20, 28 + by], [24, 32 + by]], TIN[0]);   // a dent
    a.line([[28, 24 + by], [30, 29 + by]], TIN[3]); a.pits(14, 26 + by, 36, 38 + by, 9, P.RUST[3], P.RUST[1]);
    a.set(15, 30 + by, 0xffffff); a.set(35, 33 + by, 0xffffff);
    a.line([[14, 37 + by], [38, 37 + by]], 0x5a3418, 2); a.box(25, 36 + by, 28, 38 + by, P.GOLD, 0.3); a.set(26, 37 + by, P.GOLD[4]);   // the straining belt
    a.set(18, 38 + by, SKIN[1]); a.set(34, 38 + by, SKIN[1]);                                   // flesh bulging over it
    // the shield: a wedge of cheddar with a bite out of it (and a bit of mould)
    a.poly([[40, 27 + sh], [53, 27 + sh], [53, 38 + sh], [47, 47 + sh], [40, 38 + sh]], CHED, undefined, { grain: 0.35 });
    for (const [x, y, r] of [[44, 31, 2], [49, 35, 1.5], [45, 40, 1.6], [49, 30, 1.2]]) { a.ell(x, y + sh, r, r * 0.8, CHED[4]); a.set(x - 1, y + sh - 1, CHED[3]); }
    for (let y = 26; y <= 30; y++) for (let x = 49; x <= 54; x++) if ((x - 53) * (x - 53) + (y - 26) * (y - 26) < 9) clear(a, x, y + sh);   // the bite
    for (const [x, y] of [[41, 41], [42, 42], [41, 43]]) a.set(x, y + sh, MOULD);
    a.ell(40, 35 + sh, 2, 2.4, FUR);                                                             // his paw on the rim
    // the head
    const hy = by;
    if (!o.peek) {
      // ears through holes in the helm (the front one torn)
      a.ell(31, 4 + hy, 3, 4, SKIN); a.ell(31, 4 + hy, 1.4, 2.4, SKIN[3]);
      a.ell(37, 3 + hy, 3, 3.6, SKIN); a.ell(37, 3 + hy, 1.4, 2.2, SKIN[3]); clear(a, 39, 1 + hy); clear(a, 39, 2 + hy);
      // the bucket helm
      a.poly([[28, 8 + hy], [30, 5 + hy], [41, 5 + hy], [43, 8 + hy], [44, 23 + hy], [27, 23 + hy]], TIN, undefined, { grain: 0.08 });
      a.line([[29, 7 + hy], [41, 7 + hy]], TIN[0]); a.line([[27, 22 + hy], [44, 22 + hy]], TIN[3]);
      a.box(33, 12 + hy, 43, 13 + hy, INK, 0);                                              // the eye slit...
      a.set(39, 12 + hy, 0xfff6e0); a.set(40, 12 + hy, 0xe23a3a); a.set(41, 12 + hy, 0xfff6e0); a.set(40, 13 + hy, 0xffe060); a.set(39, 13 + hy, 0xe23a3a);   // ...a bloodshot eye pressed to it
      for (const [x, y] of [[37, 17], [40, 17], [37, 19], [40, 19]]) a.set(x, y + hy, INK);   // breathing holes
      a.set(29, 10 + hy, 0xffffff); a.set(29, 20 + hy, 0xffffff); a.pits(28, 14 + hy, 36, 22 + hy, 4, P.RUST[2]);
      a.line([[31, 9 + hy], [33, 14 + hy]], TIN[3]);                                        // a dent in the helm
      // the snout, poking out of a hole in the front
      a.ell(44, 18 + hy, 2, 4, INK);
      a.poly([[43, 14 + hy], [51, 17 + hy], [50, 21 + hy], [43, 22 + hy]], FUR, 0.2, { grain: 0.4 });
      a.ell(51, 18 + hy, 2.4, 2, SKIN); a.set(51, 17 + hy, 0xffffff);
      a.line([[48, 17 + hy], [53, 14 + hy]], 0x4a3a40); a.line([[48, 20 + hy], [53, 22 + hy]], 0x4a3a40);
      a.box(45, 22 + hy, 48, 26 + hy, TEETH, 0.5); a.line([[46, 22 + hy], [46, 26 + hy]], TEETH[3]); a.set(48, 26 + hy, -1); a.set(45, 26 + hy, TEETH[3]);   // buck teeth (one wonky)
      if (o.drool) { a.line([[44, 25 + hy], [44, 27 + hy + o.drool]], DROOL); a.set(44, 28 + hy + o.drool, 0xffffff); }
      // the plume: moulting, flopping about
      a.line([[35, 5 + hy], [31 - pl, 0 + hy], [26 - pl, 1 + hy]], P.RED[1], 2);
      a.line([[36, 5 + hy], [33 - pl, 1 + hy], [29 - pl, 3 + hy]], P.RED[2], 1); a.line([[34, 5 + hy], [29 - pl, 3 + hy], [25 - pl, 6 + hy]], P.RED[0], 1);
      if (o.feather) { a.line([[o.feather[0], o.feather[1]], [o.feather[0] + 2, o.feather[1] + 1]], P.RED[1]); }
    } else {
      // VISOR UP: the face plate flipped up, and the horror underneath
      a.ell(31, 5 + hy, 3, 4, SKIN); a.ell(31, 5 + hy, 1.4, 2.4, SKIN[3]);
      a.poly([[28, 9 + hy], [30, 6 + hy], [33, 6 + hy], [33, 23 + hy], [27, 23 + hy]], TIN, undefined, { grain: 0.25 });   // the back of the helm
      a.poly([[33, 3 + hy], [43, 0 + hy], [45, 4 + hy], [34, 7 + hy]], TIN, 0.3);           // the visor, flipped up
      a.line([[36, 4 + hy], [43, 2 + hy]], INK);
      a.ell(38, 15 + hy, 8, 8, FUR, { grain: 0.7 });                                        // a mangy face
      a.pits(31, 9 + hy, 44, 22 + hy, 6, SKIN[2], SKIN[1]);                                  // bald patches
      a.ell(33, 19 + hy, 1.4, 1.4, SKIN); a.set(33, 18 + hy, INK);                           // a hairy wart
      if (o.peek === 2) {                                                                     // ...the BURP
        eye(a, 36, 11 + hy, 3.6, 1, 0.4, { veins: 4 }); eye(a, 43, 11 + hy, 2.8, -1, 0.4, { veins: 2 });   // cross-eyed
        a.poly([[42, 15 + hy], [51, 17 + hy], [50, 20 + hy], [42, 21 + hy]], FUR, 0.2, { grain: 0.5 }); a.ell(51, 18 + hy, 2, 1.6, SKIN);
        a.ell(45, 22 + hy, 3, 2.6, MAW); a.box(43, 20 + hy, 44, 21 + hy, TEETH, 0.4);
        a.ell(49, 9 + hy, 4, 3, BURP, { grain: 0.5 }); a.ell(52, 13 + hy, 1.6, 1.4, BURP); a.ell(46, 5 + hy, 2, 1.6, BURP);
        fly(a, 47, 2 + hy);
      } else {                                                                                // the gawp
        eye(a, 36, 11 + hy, 4.4, 1, 0.2, { veins: 4 }); eye(a, 43, 12 + hy, 2.8, 1, 0.6, { veins: 2 });
        a.poly([[42, 15 + hy], [51, 17 + hy], [50, 20 + hy], [42, 21 + hy]], FUR, 0.2, { grain: 0.5 }); a.ell(51, 18 + hy, 2, 1.6, SKIN); a.set(51, 17 + hy, 0xffffff);
        a.box(39, 21 + hy, 48, 23 + hy, MAW, 0);                                              // a rotten grin
        for (const [x, c] of [[40, TEETH[1]], [42, TEETH[3]], [43, TEETH[1]], [45, TEETH[2]], [47, TEETH[1]]]) a.set(x, 21 + hy, c);
        a.set(41, 23 + hy, TEETH[2]); a.set(46, 23 + hy, TEETH[3]);
        a.ell(46, 25 + hy, 2, 2.4, SKIN); a.line([[46, 24 + hy], [46, 26 + hy]], SKIN[3]);    // tongue lolling out
        a.line([[44, 25 + hy], [44, 28 + hy]], DROOL);
        fly(a, 49, 7 + hy);
      }
      a.line([[48, 16 + hy], [53, 13 + hy]], 0x4a3a40); a.line([[49, 19 + hy], [53, 21 + hy]], 0x4a3a40);
    }
    if (o.fly) fly(a, o.fly[0], o.fly[1]);
  });
  const PLL = [[-2, 2], [0, 0], [2, -2], [0, 0]];
  for (let k = 0; k < 4; k++) paladin('en_paladin_w' + k, { l: PLL[k], by: k % 2 ? 0 : -1, tail: [-1, 0, 1, 0][k], pl: [0, 1, 2, 1][k], sh: k % 2, kb: [0, 1, 0, -1][k],
    drool: [1, 2, 3, 0][k], fly: [[2, 12], [4, 10], [1, 13], [3, 15]][k], feather: k === 2 ? [22, 6] : null });
  paladin('en_paladin_p', { l: [0, 0], tail: 1, peek: 1 });
  paladin('en_paladin_p2', { l: [0, 0], tail: 0, peek: 2, by: -1 });

  // ---------------------------------------------------------------- THE WELDER RAT (58 x 46, feet on row 44)
  const welder = (key, o) => ppPaint(scene, key, 58, 46, a => {
    const by = o.by || 0, hy = (o.hy || 0) + by, sy = o.sy || 0, t = o.tail || 0, b = o.b;
    // the tail: scaly, burnt black at the end, still smoking
    a.line([[13, 37], [7, 40], [2, 38 + t], [1, 34 + t]], SKIN[2], 2); a.line([[12, 39], [7, 41]], SKIN[3]);
    a.box(1, 32 + t, 2, 34 + t, 0x1a1414, 0); a.ell(2, 29 + t, 1.6, 1.6, [0xd8d4d0, 0xb0aaa6, 0x8a8480, 0x66605c, 0x46403c]);
    // the gas tank on his back: dented, hazard-striped
    a.cyl(4, 15 + by, 11, 31 + by, P.RED, { grain: 0.15 }); a.ell(7, 15 + by, 3.6, 2, P.RED); a.ell(7, 31 + by, 3.6, 2, P.RED[3]);
    a.box(6, 10 + by, 8, 13 + by, TIN, 0.2); a.line([[4, 10 + by], [10, 10 + by]], TIN[2]);
    for (let x = 4; x <= 11; x++) for (let y = 25; y <= 28; y++) a.set(x, y + by, ((x + y) >> 1) % 2 ? 0xffd23f : 0x241a10);
    a.line([[5, 17 + by], [6, 20 + by]], P.RED[4]); a.set(5, 16 + by, 0xffffff);
    // the legs: patched trousers, steel-toe boots (one with a toe out)
    for (const [x, i] of [[18, 0], [29, 2]]) { const xx = x + b[i], up = b[i + 1];
      a.box(xx - 2, 35, xx + 2, 40 - up, CLOTH, 0.1);
      a.poly([[xx - 3, 40 - up], [xx + 4, 40 - up], [xx + 7, 42 - up], [xx + 7, 44 - up], [xx - 3, 44 - up]], BOOT, 0.1);
      a.ell(xx + 5, 42 - up, 2, 1.6, TIN); if (i === 2) { a.ell(xx + 3, 40 - up, 1.6, 1.4, SKIN); a.set(xx + 3, 39 - up, 0xffffff); } }
    a.box(16, 37, 18, 38, CLOTH[3], 0);                                                     // a patch
    // the hose, tank to torch
    const tp = o.torch === 'up' ? [20, 10] : o.torch === 'fwd' ? [38, 30] : [13, 33];
    a.line([[9, 32 + by], [12, 36 + by], [tp[0] - 2, tp[1] + 4]], 0x2a2a2a, 1);
    // the body: hunched, a grubby vest under a scorched apron
    a.ell(24, 29 + by, 11, 10, CLOTH, { grain: 0.3 });
    a.poly([[18, 23 + by], [31, 23 + by], [34, 39 + by], [16, 39 + by]], LEATH, undefined, { grain: 0.4 });
    a.pits(17, 26 + by, 33, 38 + by, 9, 0x1a1210, LEATH[1]);                                  // scorch marks
    a.ell(27, 33 + by, 2, 1.6, INK); a.set(27, 33 + by, BFUR[2]);                             // a burn hole
    a.line([[10, 19 + by], [20, 24 + by]], LEATH[3], 2);                                      // the tank strap
    // the head
    const pop = o.torch === 'up';
    a.poly([[23, 9 + hy], [21, 3 + hy], [24, 5 + hy], [25, 1 + hy], [27, 5 + hy], [28, 7 + hy]], 0x2a1e1c);   // the burnt-off ear
    a.set(23, 4 + hy, 0x6a3a20); a.set(25, 3 + hy, 0xff8a30);
    a.ell(31, 15 + hy, 8, 7, BFUR, { grain: 0.7 });
    a.ell(28, 10 + hy, 3, 2, SKIN); a.pits(26, 8 + hy, 31, 12 + hy, 3, 0x2a1a14);              // a bald, singed patch
    a.line([[30, 8 + hy], [30, 5 + hy], [31, 3 + hy]], 0x2a1e1c); a.line([[32, 8 + hy], [33, 5 + hy]], 0x2a1e1c);   // frizzled hair
    a.ell(35, 7 + hy, 3, 4, SKIN); a.ell(35, 7 + hy, 1.4, 2.4, SKIN[3]); clear(a, 37, 4 + hy);   // the good ear (nicked)
    if (o.smoke) a.ell(31, 1 + hy, 1.6, 1.4, [0xd8d4d0, 0xb0aaa6, 0x8a8480, 0x66605c, 0x46403c]);
    // the shield: a sheet of grater, his nose poking through one of the holes
    const st = o.torch === 'fwd' ? 22 : 11;
    a.poly([[45, st + 2 + sy], [56, st + sy], [56, 44], [45, 44]], TIN, undefined, { grain: 0.2 });
    a.line([[45, st + 2 + sy], [56, st + sy]], TIN[0]); a.line([[56, st + sy], [56, 44]], TIN[3]);
    for (let y = st + 5; y <= 41; y += 4) for (let x = 47 + ((y >> 2) % 2) * 2; x <= 53; x += 4) { a.box(x, y + sy, x + 1, y + sy, INK, 0); a.set(x, y + sy + 1, 0xffffff); }
    a.set(46, st + 4 + sy, 0xffffff); a.set(55, 42, P.RUST[2]); a.set(54, 43, P.RUST[2]);
    // the snout (through the shield when it's up)
    const sx = o.torch === 'fwd' ? 0 : 0;
    a.poly([[36, 12 + hy], [47 + sx, 16 + hy], [46 + sx, 19 + hy], [36, 21 + hy]], BFUR, 0.2, { grain: 0.5 });
    if (o.torch !== 'fwd') a.ell(48, 17 + hy, 2, 2, INK);
    a.ell(48 + sx, 17 + hy, 2, 1.8, [0xff9a9a, 0xf06a72, 0xc84858, 0x8a2a3a, 0x501424]); a.set(47 + sx, 16 + hy, 0xffffff);   // a sore red nose
    a.line([[43, 14 + hy], [45, 12 + hy], [47, 12 + hy]], 0x2a1e1c); a.line([[43, 19 + hy], [44, 21 + hy], [46, 21 + hy]], 0x2a1e1c);   // singed, curly whiskers
    // goggles: thick rims, one lens cracked
    a.line([[23, 12 + hy], [29, 12 + hy]], 0x2a2a2a, 2);
    const lens = o.glow === 2 ? [0xffffff, 0xfff0a0, 0xffb040, 0xe0701a, 0x9a3a0a] : o.glow ? [0xffffff, 0xe8ffe8, 0x9af0a0, 0x4ac860, 0x1a7a30] : [0xb0ffb8, 0x5ad070, 0x2a9a44, 0x14602a, 0x0a3416];
    a.ell(32, 12 + hy, 4, 4, TIN[3]); a.ell(39, 13 + hy, 3.4, 3.4, TIN[3]);
    a.ell(32, 12 + hy, 3, 3, lens); a.ell(39, 13 + hy, 2.4, 2.4, lens);
    a.set(31, 11 + hy, 0xffffff); a.set(38, 12 + hy, 0xffffff);
    a.line([[39, 11 + hy], [40, 13 + hy], [39, 15 + hy]], 0xffffff);                         // the crack
    // the mouth: buck teeth and a matchstick (a cackling grin and a tongue when he's torching)
    if (o.grin) {
      a.poly([[36, 19 + hy], [44, 20 + hy], [42, 24 + hy], [37, 23 + hy]], MAW);
      a.box(41, 20 + hy, 43, 22 + hy, TEETH, 0.4); a.set(42, 21 + hy, TEETH[3]);
      a.set(37, 20 + hy, TEETH[1]); a.set(39, 20 + hy, TEETH[2]);
      if (pop) { a.ell(40, 25 + hy, 2, 2, SKIN); a.set(40, 24 + hy, SKIN[3]); }
    } else {
      a.line([[36, 21 + hy], [41, 21 + hy]], INK);
      a.box(40, 21 + hy, 43, 25 + hy, TEETH, 0.5); a.line([[41, 21 + hy], [41, 25 + hy]], TEETH[3]); a.set(43, 25 + hy, -1);   // buck teeth, chipped
    }
    // the blowtorch: held low behind, held HIGH (the tell), or thrust forward over the lowered shield
    if (o.torch === 'up') {
      a.line([[22, 26 + by], [20, 12]], BFUR[2], 3); a.ell(21, 11, 2, 2, BFUR);
      a.box(17, 4, 23, 9, P.RED, 0.2); a.box(19, 1, 21, 3, P.GOLD, 0.3); a.set(20, 0, 0x9ff0ff);
      for (const [x, y, c] of [[16, 0, 0xffe060], [24, 1, 0xffffff], [14, 3, 0xffe060], [25, 5, 0xffa020], [18, -1, 0xffffff]]) a.set(x, y, c);
    } else if (o.torch === 'fwd') {
      a.line([[28, 28 + by], [38, 30]], BFUR[2], 3); a.ell(38, 31, 2, 2, BFUR);
      a.box(38, 28, 44, 31, P.RED, 0.2); a.box(41, 32, 42, 34, 0x3a2a20, 0); a.box(45, 29, 49, 30, P.GOLD, 0.3);
      a.set(50, 29, o.f ? 0xffffff : 0x9ff0ff); a.set(51, 29, 0x9ff0ff); a.set(50, 30, 0x5ce1ff); if (o.f) a.set(52, 30, 0x9ff0ff);
    } else {
      a.line([[18, 27 + by], [14, 32]], BFUR[2], 3); a.ell(14, 33, 2, 2, BFUR);
      a.box(10, 32, 15, 34, P.RED, 0.2); a.box(13, 35, 14, 37, 0x3a2a20, 0); a.box(5, 32, 9, 33, P.GOLD, 0.3); a.set(4, 32, 0x9ff0ff); a.set(3, 32 + (t > 0 ? 1 : 0), 0x5ce1ff);
    }
  });
  const GB = [[-2, 1, 2, 0], [0, 0, 0, 0], [2, 0, -2, 1], [0, 0, 0, 0]];
  for (let k = 0; k < 4; k++) welder('en_goggle_w' + k, { b: GB[k], by: k % 2 ? 1 : 0, tail: [-1, 0, 1, 0][k], sy: k % 2, smoke: k % 2 === 0 });
  welder('en_goggle_t', { b: [0, 0, 0, 0], tail: 1, hy: -4, torch: 'up', glow: 1, grin: 1 });
  welder('en_goggle_f0', { b: [1, 0, 0, 0], tail: 0, torch: 'fwd', glow: 2, grin: 1, f: 1 });
  welder('en_goggle_f1', { b: [1, 0, 0, 0], tail: 1, by: 1, torch: 'fwd', glow: 2, grin: 1, f: 0 });
}
