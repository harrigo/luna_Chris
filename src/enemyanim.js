// =====================================================================================================================
//  enemyanim.js - THE STIFF ENEMIES, ANIMATED (v3.223)
//  ------------------------------------------------------------------------------------------------------------------
//  Nine enemies had one drawing each and lived on squash-and-stretch alone. They're redrawn here with proper frame sets,
//  and EN_ANIM picks the frame from what the enemy is actually doing (its AI state), so the poses tell the story:
//   drone        a goggled rat RIDING the pizza-cutter rocket: the wheel spins, the flame flickers, his scarf flaps; on
//                the aim he leans in and the wheel squints; jammed in the floor he's thrown over the handle, the wheel
//                gone cross-eyed, the rocket coughing
//   slicer       a saw-blade with a face - two mismatched googly eyes and a mouthful of teeth that chomps as it rolls
//                (and spins round with it); revving up, the eyes go huge and it SCREAMS
//   polterwedge  its ghost tail waves; it gnashes; flickering it goes "O!"; solid, it shrieks with its tongue out
//   mgolem       a lumbering four-frame stomp - knees up, fists swinging, the cheese on its head bubbling and popping,
//                its jaw chewing - and a big roar with its fists up when it lobs; molten (cracked open) has the set too
//   dipped       scuttles on four spindly legs, googly eyes rolling about, screaming, its toadstool wobbling; it glares
//                red when it locks on and opens wide when it dives
//   gogglerat    marches behind his riot shield (boots stamping, tail swishing); on the tell he pops up over it with the
//                blowtorch held high; blowtorching, he grins
//   paladin      clanks along - plume bouncing, shield bobbing - and every so often flips his visor up to have a goggle
//   ovendrone    the oven's fire roars and flickers, the pizza bobs, its eyes flare; on the tell it glows white-hot
//   ironclad     the crew bob at the rail, the lookout swings his spyglass round, the flag flies (armada.js hull frames)
//  Hooked into toonUpdate (toons.js) - the squash-and-stretch still runs on top.
// =====================================================================================================================
const EN_DARK = 0x1a1018;

function makeEnemyAnimArt(scene) {
  if (scene.textures.exists('en_drone_f0')) { enAnimRegister(); return; }
  const DARK = EN_DARK, WH = [0xffffff, 0xf2ece0, 0xc8bca8], PINK = [0xffc0cc, 0xf08aa0, 0xb04a68], FUR = [0xc8b8a8, 0x8e7e70, 0x54463c];
  const STEEL = [0xeef2f8, 0xa8b2c4, 0x5a6478], RED = [0xff8a8a, 0xe03030, 0x901818], GOLD = [0xffe88a, 0xf0b828, 0x9a6410];
  const FLAME = [0xfff6a0, 0xffa21a, 0xd04a10], TOOTH = 0xfffbe8;
  const googly = (a, x, y, r, dx, dy, pr) => { a.ell(x, y, r, r, WH); a.ell(x + dx * r * 0.45, y + dy * r * 0.45, pr || Math.max(1, r * 0.38), pr || Math.max(1, r * 0.38), DARK); a.px(Math.round(x - r * 0.35), Math.round(y - r * 0.45), 0xffffff); };
  const spiral = (a, x, y, r) => { a.ell(x, y, r, r, WH); for (let t = 0; t < 12; t += 0.4) { const rr = r * t / 13; a.px(Math.round(x + Math.cos(t) * rr), Math.round(y + Math.sin(t) * rr), DARK); } };

  // ---- THE DRONE: a pizza-cutter on a rocket, a goggled rat riding it
  const drone = (key, o) => pixSprite(scene, key, 50, 38, a => {
    const fl = o.flame, wa = o.spin * Math.PI / 8;
    // the flame (a cough of smoke when it's jammed)
    if (o.cough) { a.ell(4, 20, 3.5, 3, [0x9a9098, 0x6a6068, 0x3a3238]); a.ell(1, 16, 2, 2, 0x6a6068); }
    else { a.poly([[9, 16], [9 - fl, 20 + (o.spin % 2)], [9, 24]], FLAME); a.poly([[9, 18], [9 - fl * 0.55, 20], [9, 22]], 0xffffff); }
    // fins and the rocket
    a.poly([[8, 13], [4, 8], [12, 13]], RED); a.poly([[8, 25], [4, 30], [12, 25]], RED);
    a.rrect(8, 14, 24, 25, 4, RED); a.rect(11, 16, 21, 17, 0xffb0b0); a.rect(15, 20, 17, 22, GOLD[1]);
    // the handle and the wheel
    a.rrect(22, 17, 30, 21, 1, [0xd09a5a, 0x9a6a34, 0x5e3a18]); a.rect(28, 16, 32, 22, STEEL[1]);
    a.ell(37 + (o.wob || 0), 19, 12, 12, STEEL); a.ell(37 + (o.wob || 0), 19, 9.5, 9.5, [0xf8faff, 0xc8d0dc, 0x8a96aa]);
    const wx = 37 + (o.wob || 0);
    for (let k = 0; k < 8; k++) { const an = wa + k * Math.PI / 4; a.px(Math.round(wx + Math.cos(an) * 11), Math.round(19 + Math.sin(an) * 11), k % 2 ? 0xffffff : 0x6a7488); }   // the notched edge going round
    for (let k = 0; k < 3; k++) { const an = wa + k * Math.PI * 2 / 3; a.line([[wx + Math.cos(an) * 4, 19 + Math.sin(an) * 4], [wx + Math.cos(an) * 8, 19 + Math.sin(an) * 8]], 0xa8b2c4); }   // spokes
    // the wheel's face: one huge eye in the hub, a jagged grin
    if (o.dizzy) spiral(a, wx, 17, 4.2);
    else { a.ell(wx, 17, 4.4, o.squint ? 2.2 : 4.2, WH); a.ell(wx + 1.4, 17, o.squint ? 1.4 : 1.8, o.squint ? 1.2 : 2.2, [0xff6a6a, 0xd01010, 0x700808]); a.px(wx - 1, 15, 0xffffff);
      a.line([[wx - 5, o.squint ? 13 : 12], [wx + 4, 14]], DARK, 1); }
    a.rect(wx - 5, 23, wx + 5, 25, DARK); for (const dx of [-4, -1, 2]) a.poly([[wx + dx, 23], [wx + dx + 2, 23], [wx + dx + 1, 25]], TOOTH);
    if (o.tongue) a.ell(wx + 2, 26, 2, 1.6, PINK);
    // the rat riding it: suit, goggles, a scarf streaming back
    const ry = o.thrown ? 2 : 0, rx = o.thrown ? 5 : (o.lean ? 2 : 0);
    a.line([[14 + rx, 8 + ry], [8 - (o.spin % 2) * 2, 6 + ry + (o.spin % 2)], [3 - (o.spin % 3), 8 + ry - (o.spin % 2)]], 0xe03030, 2);   // scarf
    a.ell(14 + rx, 11 + ry, 4.5, 3.5, [0x9aa4b4, 0x5e6878, 0x323a48]);                       // body (sitting astride)
    a.line([[16 + rx, 11 + ry], [23, 16]], FUR[1], 2);                                        // arm on the handle
    a.ell(19 + rx, 6 + ry, 4.5, 3.8, FUR); a.poly([[22 + rx, 4 + ry], [28 + rx, 7 + ry], [22 + rx, 9 + ry]], FUR); a.px(28 + rx, 7 + ry, PINK[1]);   // head + snout
    a.ell(16 + rx, 2 + ry, 2, 2.4, PINK);                                                     // ear
    a.rect(15 + rx, 4 + ry, 24 + rx, 5 + ry, 0x2a2a2a); a.ell(21 + rx, 5 + ry, 2.2, 2, [0x9affa0, 0x3ac850, 0x1a6a2a]); a.px(20 + rx, 4 + ry, 0xffffff);   // goggles
    if (o.thrown) { a.px(18, 1, 0xffe060); a.px(24, 0, 0xffe060); a.px(12, 3, 0xffe060); }   // seeing stars
    if (o.tongue) a.px(26 + rx, 9 + ry, PINK[1]);
  });
  for (let k = 0; k < 4; k++) drone('en_drone_f' + k, { spin: k, flame: [8, 11, 7, 10][k] });
  drone('en_drone_a0', { spin: 0, flame: 12, squint: 1, lean: 1, tongue: 1 }); drone('en_drone_a1', { spin: 2, flame: 13, squint: 1, lean: 1, tongue: 1 });
  drone('en_drone_s0', { spin: 1, flame: 0, cough: 1, dizzy: 1, thrown: 1, wob: -1 }); drone('en_drone_s1', { spin: 3, flame: 0, cough: 1, dizzy: 1, thrown: 1, wob: 1 });

  // ---- THE SLICER: a rolling saw-blade with a face
  const slicer = (key, o) => pixSprite(scene, key, 46, 46, a => {
    for (let i = 0; i < 14; i++) { const an = (i / 14) * Math.PI * 2;
      a.poly([[23 + Math.cos(an - 0.15) * 16, 23 + Math.sin(an - 0.15) * 16], [23 + Math.cos(an + 0.15) * 16, 23 + Math.sin(an + 0.15) * 16], [23 + Math.cos(an + 0.05) * 22, 23 + Math.sin(an + 0.05) * 22]], [0xf2f6fc, 0xcfd8e6, 0x9aa6ba]); }
    a.ell(23, 23, 17, 17, [0xc4cede, 0x8c98ab, 0x56607a]); a.ell(23, 23, 15, 15, [0xd8e0ec, 0xaab4c4, 0x7a8698]);
    for (let i = 0; i < 8; i++) { const an = i / 8 * Math.PI * 2; a.px(23 + Math.cos(an) * 15, 23 + Math.sin(an) * 15, 0x3b4252); }
    // two mismatched googly eyes
    const big = o.mad ? 1.35 : 1;
    googly(a, 17, 18, 4.5 * big, o.look, -0.3, o.mad ? 1 : null); googly(a, 29, 17, 5.5 * big, o.look, -0.2, o.mad ? 1 : null);
    if (!o.mad) { a.line([[12, 12], [20, 14]], DARK, 2); a.line([[34, 11], [26, 13]], DARK, 2); }   // angry brows
    // the mouth
    if (o.mad) { a.ell(23, 30, 8, 5.5, 0x4a0a14); a.ell(23, 33, 4, 2, PINK); for (let x = 16; x <= 28; x += 4) { a.poly([[x, 25], [x + 3, 25], [x + 1.5, 28]], TOOTH); a.poly([[x + 1, 35], [x + 4, 35], [x + 2.5, 32]], TOOTH); } a.px(36, 22, 0x9fe8ff); a.px(37, 24, 0x9fe8ff); }
    else if (o.chomp) { a.rect(14, 28, 32, 31, DARK); for (let x = 14; x <= 30; x += 3) { a.rect(x, 28, x + 1, 29, TOOTH); a.rect(x + 1, 30, x + 2, 31, TOOTH); } }
    else { a.ell(23, 29, 9, 4, 0x4a0a14); a.rect(14, 26, 32, 28, 0x4a0a14); for (let x = 15; x <= 30; x += 3) a.poly([[x, 26], [x + 2, 26], [x + 1, 29]], TOOTH); a.ell(26, 31, 3, 1.5, PINK); }
  });
  slicer('en_slicer_r0', { look: 0.6 }); slicer('en_slicer_r1', { look: 0.8, chomp: 1 }); slicer('en_slicer_v0', { look: 0.2, mad: 1 }); slicer('en_slicer_v1', { look: -0.2, mad: 1 });

  // ---- THE POLTERWEDGE: a cheese wedge gone bad and gone ghost
  const polter = (key, o) => pixSprite(scene, key, 36, 30, a => {
    const GHO = [0xd8ffec, 0x6ee0b0, 0x2a8a6a], w = o.w;
    a.poly([[0, 21 + w], [5, 17], [10, 24], [6, 28], [2, 29 - w]], GHO); a.poly([[3, 26], [0 + (w > 0 ? 1 : 0), 29 + (w < 0 ? -1 : 0)], [6, 27]], GHO);   // the wispy tail, waving
    a.px(1, 18 + w * 2, GHO[0]); a.px(0, 24 - w, GHO[1]);
    a.poly([[6, 23], [33, 23], [33, 5]], GHO); a.poly([[6, 23], [33, 5], [33, 2], [6, 19]], [0xb070e0, 0x7a3aa8, 0x4a1a70]);
    for (const [x, y, r] of [[27, 19, 2], [13, 21, 1.4], [30, 11, 1.3]]) a.ell(x, y, r, r, 0x3a1a5a);
    if (o.oh) { a.ell(19, 15, 2.6, 2.6, WH); a.px(19, 15, DARK); a.ell(26, 14, 2.4, 2.4, WH); a.px(26, 14, DARK); a.ell(22, 20, 2, 2.2, 0x1a0a2a); a.line([[16, 10], [21, 9]], DARK); a.line([[29, 8], [24, 9]], DARK); }
    else if (o.scream) {
      a.ell(19, 14, 3.2, 3.2, [0xfff0a0, 0xff3a3a, 0x9a1010]); a.ell(26, 13, 3, 3, [0xfff0a0, 0xff3a3a, 0x9a1010]); a.px(19, 14, 0xffffff); a.px(26, 13, 0xffffff);
      a.line([[15, 9], [21, 12]], DARK, 2); a.line([[30, 7], [24, 10]], DARK, 2);
      a.ell(22, 20, 6, 3 + o.scream, 0x1a0a2a); for (const x of [17, 21, 25]) { a.poly([[x, 17], [x + 2, 17], [x + 1, 20]], 0xffffff); }
      a.poly([[20, 21 + o.scream], [25, 21 + o.scream], [23, 25 + o.scream * 2]], PINK);   // the tongue lolling out
    } else {
      a.line([[16, 11], [21, 13]], DARK, 2); a.line([[29, 9], [24, 12]], DARK, 2);
      a.ell(19, 15, 2.2, 2, [0xfff0a0, 0xff3a3a, 0x9a1010]); a.ell(26, 14, 2, 2, [0xfff0a0, 0xff3a3a, 0x9a1010]);
      a.rect(16, 19, 28, 20 + o.g, 0x1a0a2a); for (const x of [17, 21, 25]) a.poly([[x, 19], [x + 2, 19], [x + 1, 22 - o.g]], 0xffffff);   // gnashing fangs
    }
  });
  for (let k = 0; k < 3; k++) polter('en_polter_g' + k, { w: [-1, 0, 1][k], g: k % 2 });
  polter('en_polter_o', { w: 0, oh: 1 }); polter('en_polter_s0', { w: 1, scream: 1 }); polter('en_polter_s1', { w: -1, scream: 2 });

  // ---- THE MAGMA GOLEM (armoured and molten): a lumbering stomp, and a roar
  const MOZ = [0xffffff, 0xf4ead6, 0xc8b496], CHAR = [0xb0703a, 0x7a4220, 0x3a1c0c], HOT = [0xfff4a0, 0xffa030, 0xd04a10];
  const golem = (key, armoured, o) => pixSprite(scene, key, 64, 68, a => {
    const lL = o.lL || 0, lR = o.lR || 0, aL = o.aL || 0, aR = o.aR || 0, by = o.by || 0;
    a.rrect(10, 46 - lL, 26, 67 - lL, 4, armoured ? CHAR : MOZ); a.rrect(38, 46 - lR, 54, 67 - lR, 4, armoured ? CHAR : MOZ);
    a.ell(32, 36 + by, 24, 22, MOZ);
    for (const [x, y] of [[12, 44], [20, 52], [44, 50], [52, 42]]) a.poly([[x - 3, y + by], [x + 3, y + by], [x, y + 9 + by + (o.drip || 0)]], MOZ);
    a.ell(10, 34 + by + aL, 8, 11, MOZ); a.ell(54, 34 + by + aR, 8, 11, MOZ); a.ell(8, 46 + by + aL * 2, 7, 6, MOZ); a.ell(56, 46 + by + aR * 2, 7, 6, MOZ);
    if (armoured) {
      for (const [x, y, w, h] of [[16, 18, 14, 10], [34, 16, 14, 12], [22, 34, 12, 9], [40, 34, 10, 10], [4, 30, 10, 9], [50, 30, 10, 9], [11, 52, 14, 10], [39, 52, 14, 10]]) {
        const yy = y + (x < 10 ? aL : x > 46 ? aR : 0) + (y > 50 ? (x < 30 ? -lL : -lR) : by);
        a.poly([[x - 2, yy + 2], [x + 3, yy - 2], [x + w + 2, yy], [x + w + 1, yy + h + 1], [x, yy + h + 1]], CHAR); a.px(x + 3, yy + 2, 0x2a1408); a.px(x + w - 2, yy + h - 2, 0x2a1408); a.px(x + 5, yy + 4, 0xe0a060); }
      for (const [x, y] of [[30, 24], [20, 42], [46, 44], [8, 40]]) { a.px(x, y + by, o.glow ? 0xfff0a0 : 0xffa030); a.px(x + 1, y + by, 0xff6a1a); }
    } else {
      for (const [x, y, w] of [[16, 22, 10], [36, 20, 10], [24, 38, 12], [42, 40, 8]]) a.ell(x + w / 2, y + by, w / 2, 3, o.glow ? [0xffffff, 0xfff4a0, 0xffa030] : HOT);
      a.ell(14, 52 - lL, 5, 3, HOT); a.ell(48, 54 - lR, 5, 3, HOT);
    }
    // the face: furious eyes, a chewing / roaring mouth
    a.ell(24, 26 + by, 5, o.roar ? 5 : 4, 0xffffff); a.ell(40, 26 + by, 5, o.roar ? 5 : 4, 0xffffff);
    a.rect(25 + (o.look || 0), 26 + by, 27 + (o.look || 0), 28 + by, 0x1a1020); a.rect(39 + (o.look || 0), 26 + by, 41 + (o.look || 0), 28 + by, 0x1a1020);
    a.line([[18, 20 + by - (o.roar ? 2 : 0)], [29, 24 + by]], 0x1a1020, 2); a.line([[46, 20 + by - (o.roar ? 2 : 0)], [35, 24 + by]], 0x1a1020, 2);
    const mo = o.roar ? 10 : o.chew ? 2 : 6;
    a.poly([[24, 34 + by], [40, 34 + by], [37, 36 + by + mo], [27, 36 + by + mo]], 0x5a0a14); a.rect(26, 34 + by, 38, 35 + by, 0xffffff);
    if (mo > 3) a.ell(32, 34 + by + mo, 4, 2, [0xff8aa0, 0xe0405a, 0x90203a]);
    if (o.roar) { a.rect(26, 34 + by + mo, 38, 35 + by + mo, 0xffffff); }
    // the cheese bubbling on its head: one pops each step
    const B = [[18, 10, 3], [28, 6, 4], [40, 8, 3.5], [48, 14, 2.5], [33, 2, 2]];
    B.forEach(([x, y, r], i) => { const g = ((o.pop || 0) + i) % 4; if (g === 0) { a.px(x - 2, y + by - 2, MOZ[0]); a.px(x + 2, y + by - 3, MOZ[0]); a.px(x, y + by + 1, MOZ[1]); } else a.ell(x, y + by + (g === 3 ? 1 : 0), r * (g === 1 ? 0.7 : 1), r * (g === 1 ? 0.7 : 1), MOZ); });
  });
  const GW = [{ lL: 6, aL: -3, aR: 2, by: -1, pop: 0, look: 1 }, { by: 1, chew: 1, pop: 1, drip: 2 }, { lR: 6, aR: -3, aL: 2, by: -1, pop: 2, look: 1 }, { by: 1, chew: 1, pop: 3, drip: 2 }];
  for (const [arm, pre] of [[true, 'en_mgolem_'], [false, 'en_mgolemh_']]) {
    GW.forEach((o, k) => golem(pre + 'w' + k, arm, o));
    golem(pre + 'r', arm, { aL: -7, aR: -7, roar: 1, by: -2, glow: 1, pop: 1, look: 0 });
  }

  // ---- THE DIPPED: a soggy mould blob on spindly legs
  const dipped = (key, o) => pixSprite(scene, key, 46, 40, a => {
    const MOULD = [0xb8d860, 0x6a9a2a, 0x2e4a12], CHL = [0xfff0b0, 0xf0c050, 0xb07a20], bq = o.sq || 0;
    // four spindly legs, scuttling
    [[6, o.l[0]], [14, o.l[1]], [30, o.l[2]], [40, o.l[3]]].forEach(([x, d]) => { a.line([[x, 32], [x + d, 36 - Math.abs(d) * 0.3], [x + d * 1.4, 39]], CHL[2], 2); a.px(Math.round(x + d * 1.4), 39, CHL[1]); });
    a.ell(23, 24 + bq, 20, 15 - bq, MOULD);
    for (const [x, y, r] of [[30, 18, 3], [16, 30, 2.5], [36, 28, 2], [22, 14, 2]]) a.ell(x, y + bq, r, r, 0x1e3a0a);
    for (const [x, y] of [[33, 21], [11, 27], [27, 34]]) a.ell(x, y + bq, 2, 1.5, [0xd8ff8a, 0x9aff4a, 0x4aa82a]);
    a.ell(12 + (o.cap || 0), 13 + bq, 8, 5, [0xd8a0ff, 0x9a4ae0, 0x4a1a8a]); a.rect(10, 16 + bq, 14, 20 + bq, 0xe8d8f0); a.px(9 + (o.cap || 0), 11 + bq, 0xffffff); a.px(15 + (o.cap || 0), 12 + bq, 0xffffff);
    a.rrect(30, 26 + bq, 38, 33, 2, [0xb06048, 0x7a3a2a, 0x4a2018]);
    a.ell(26, 12 + bq, 4, 3, [0x9ad86a, 0x5aa83a, 0x2a6a1a]);
    // googly eyes rolling about (red-rimmed when it's locked on)
    const ec = o.red ? [0xffd0d0, 0xff6a6a, 0xa01010] : WH;
    a.ell(17, 24 + bq, 4, 4, ec); a.ell(17 + o.e[0], 24 + bq + o.e[1], 1.6, 1.6, DARK);
    a.ell(27, 21 + bq, 3, 3, ec); a.ell(27 + o.e[0] * 0.8, 21 + bq + o.e[1] * 0.8, 1.2, 1.2, DARK);
    a.ell(21, 31 + bq, 4, o.mo, DARK); if (o.mo > 3) a.ell(21, 32 + bq + o.mo * 0.4, 2.4, 1.4, PINK); a.px(19, 30 + bq, 0xffffff);
    if (o.drool) a.line([[24, 32 + bq], [25, 36]], 0x9aff4a);
  });
  const DL = [[-2, 2, -2, 2], [0, 0, 0, 0], [2, -2, 2, -2], [0, 0, 0, 0]], DE = [[1, -1], [-1, 0], [1, 1], [0, -1]];
  for (let k = 0; k < 4; k++) dipped('en_dipped_w' + k, { l: DL[k], e: DE[k], mo: [3, 4, 3, 2][k], sq: k % 2, cap: [0, 1, 0, -1][k], drool: k === 1 });
  dipped('en_dipped_l', { l: [0, 0, 0, 0], e: [1.6, 0], mo: 1.5, red: 1 }); dipped('en_dipped_d0', { l: [-3, -2, 2, 3], e: [1, 1], mo: 5, red: 1, sq: 1, drool: 1 });

  // ---- THE GOGGLE RAT (the welder): behind his riot shield, blowtorch in hand
  const goggle = (key, o) => pixSprite(scene, key, 46, 34, a => {
    const SUIT = [0x9aa4b4, 0x5e6878, 0x323a48], BOOT = [0x5a4a3a, 0x3a2e22, 0x221a12], by = o.by || 0, hy = (o.hy || 0) + by;
    a.line([[6, 26], [2 + o.tail, 20], [3 + o.tail, 13], [7 + o.tail * 0.5, 10]], 0xe9a8b8, 2);
    a.rrect(8 + o.b[0], 28 - o.b[1], 15 + o.b[0], 33 - o.b[1], 2, BOOT); a.rrect(18 + o.b[2], 28 - o.b[3], 25 + o.b[2], 33 - o.b[3], 2, BOOT);
    a.ell(16, 23 + by, 11, 9, SUIT); a.rect(10, 20 + by, 22, 22 + by, 0xffd23f);
    a.ell(24, 13 + hy, 9, 8, FUR); a.poly([[28, 10 + hy], [36, 14 + hy], [34, 17 + hy], [28, 18 + hy]], FUR); a.ell(35, 14 + hy, 1.6, 1.6, PINK);
    a.ell(18, 6 + hy, 4, 4.5, FUR); a.ell(18, 6 + hy, 2, 2.5, 0xe9a8b8);
    a.rect(17, 10 + hy, 32, 12 + hy, 0x2a2a2a);
    const lens = o.glow ? [0xffffff, 0xd8ffd8, 0x6ae870] : [0x9affa0, 0x3ac850, 0x1a6a2a];
    a.ell(25, 11 + hy, 4, 4, lens); a.ell(31, 11 + hy, 3, 3.5, lens); a.px(24, 9 + hy, 0xffffff); a.px(30, 9 + hy, 0xffffff);
    if (o.grin) { a.rect(29, 17 + hy, 34, 18 + hy, DARK); a.rect(30, 17 + hy, 33, 17 + hy, TOOTH); }
    // the blowtorch: held back, held HIGH (the tell), or poking out past the shield
    if (o.torch === 'up') { a.line([[14, 20 + by], [10, 8]], SUIT[1], 3); a.rrect(6, 2, 13, 7, 1, RED); a.rect(12, 3, 15, 5, 0x5a6272); a.px(16, 4, 0x9ff0ff); a.px(17, 3, 0xffffff); a.px(15, 1, 0xffe060); a.px(18, 6, 0xffe060); }
    else if (o.torch === 'fwd') { a.line([[20, 22 + by], [33, 25]], SUIT[1], 3); a.rrect(30, 23, 36, 27, 1, RED); }
    else { a.line([[14, 20 + by], [8, 16]], SUIT[1], 3); a.rrect(2, 12, 9, 16, 1, RED); a.rect(0, 13, 2, 15, 0x5a6272); a.px(0, 14, o.tail > 0 ? 0x9ff0ff : 0x5ce1ff); }
    const sy = o.sy || 0;
    a.rrect(35, 6 + sy, 45, 33, 2, [0xc8d0dc, 0x8a96aa, 0x4a5262]);
    for (const y of [9 + sy, 30]) for (const x of [37, 43]) a.px(x, y, 0xffffff);
    a.rect(36, 18 + sy, 44, 22 + sy, 0xffd23f); a.px(38, 19 + sy, 0x1a1020); a.px(40, 21 + sy, 0x1a1020); a.px(42, 19 + sy, 0x1a1020);
    a.rect(36, 8 + sy, 37, 31, 0xeef4fc);
  });
  const GB = [[-2, 2, 2, 0], [0, 0, 0, 0], [2, 0, -2, 2], [0, 0, 0, 0]];
  for (let k = 0; k < 4; k++) goggle('en_goggle_w' + k, { b: GB[k], by: k % 2 ? 1 : 0, tail: [-1, 0, 1, 0][k], sy: k % 2 });
  goggle('en_goggle_t', { b: [0, 0, 0, 0], tail: 1, hy: -4, torch: 'up', glow: 1, grin: 1 });
  goggle('en_goggle_f0', { b: [1, 0, 0, 0], tail: 0, torch: 'fwd', glow: 1, grin: 1 }); goggle('en_goggle_f1', { b: [1, 0, 0, 0], tail: 1, by: 1, torch: 'fwd', glow: 0, grin: 1 });

  // ---- THE PALADIN: clanks along, and now and then flips his visor up for a look
  const paladin = (key, o) => pixSprite(scene, key, 38, 32, a => {
    const PL = [0xe8eef8, 0xa0aabc, 0x5a6272], by = o.by || 0;
    a.line([[3, 22], [0 + o.tail, 14], [3 + o.tail, 9]], 0xd9a5b3, 2);
    for (const [x, d] of [[11, o.l[0]], [21, o.l[1]]]) a.rect(x + d, 27 - Math.max(0, d) , x + 3 + d, 31 - Math.max(0, d), 0x5a6272);
    a.ell(17, 20 + by, 12, 8, PL); a.rect(9, 18 + by, 25, 19 + by, 0x5a6272); a.px(13, 22 + by, 0xffffff); a.px(19, 23 + by, 0xffffff);
    a.ell(28, 14 + by, 7, 7, PL);
    if (o.peek) { a.rect(24, 6 + by, 33, 9 + by, 0x5a6272); a.ell(29, 14 + by, 4.5, 3.5, FUR); googly(a, 28, 13 + by, 2.4, 1, 0); googly(a, 32, 13 + by, 2, 1, 0.2); a.ell(34, 16 + by, 1.4, 1.2, PINK); }
    else { a.rect(28, 13 + by, 35, 14 + by, 0x1a1020); a.px(31 + (o.eye || 0), 13 + by, 0xff4040); }
    a.poly([[25, 7 + by], [29 - o.pl, 1 + by], [33 - o.pl, 2 + by], [30, 8 + by]], [0xff6a6a, 0xe02a2a, 0x8a1010]);
    a.ell(24, 6 + by, 2, 3, 0xffb5c8);
    a.rrect(29, 18 + by + (o.sh || 0), 37, 28 + by + (o.sh || 0), 2, GOLD); a.px(33, 22 + by + (o.sh || 0), 0xe63946); a.px(33, 23 + by + (o.sh || 0), 0xe63946);
  });
  const PLL = [[-2, 2], [0, 0], [2, -2], [0, 0]];
  for (let k = 0; k < 4; k++) paladin('en_paladin_w' + k, { l: PLL[k], by: k % 2 ? 0 : -1, tail: [-1, 0, 1, 0][k], pl: [0, 1, 2, 1][k], sh: k % 2, eye: [0, 1, 2, 1][k] });
  paladin('en_paladin_p', { l: [0, 0], by: 0, tail: 1, pl: 1, peek: 1 });

  // ---- the oven drone: frames from its own painter (mozz.js); the ironclad's come with the armada art (armada.js)
  if (typeof makeOvenDroneFrames === 'function') makeOvenDroneFrames(scene);
  enAnimRegister();
}

// point the enemy defs at the new art (frame 0 as the spawn texture); eye-pop positions for the new faces
function enAnimRegister() {
  const k = d => d.k || 1.22, E = ENEMY;
  const set = (t, tex, eyes) => { if (!E[t] || E[t].__ea) return; E[t].tex = tex; E[t].frames = undefined; if (eyes !== undefined) E[t].eyes = eyes ? eyes.map(q => q.map(v => v * (k(E[t]) >= DENS_K ? k(E[t]) : 1))) : undefined; E[t].__ea = 1; };
  set('drone', 'en_drone_f0', [[37, 17, 3.6]]); set('slicer', 'en_slicer_r0', [[17, 18, 4.5], [29, 17, 5.5]]); set('polterwedge', 'en_polter_g0', [[19, 15, 2.2], [26, 14, 2]]);
  set('mgolem', 'en_mgolem_w0', [[24, 26, 4], [40, 26, 4]]); set('dipped', 'en_dipped_w0', [[17, 24, 3.5], [27, 21, 2.6]]);
  set('gogglerat', 'en_goggle_w0'); set('paladin', 'en_paladin_w0');
  // every frame queued for its finer redraw with the level (main.js densQ), not drawn the moment it first shows
  const AF = { drone: ['f0', 'f1', 'f2', 'f3', 'a0', 'a1', 's0', 's1'].map(x => 'en_drone_' + x), slicer: ['r0', 'r1', 'v0', 'v1'].map(x => 'en_slicer_' + x),
    polterwedge: ['g0', 'g1', 'g2', 'o', 's0', 's1'].map(x => 'en_polter_' + x), mgolem: ['w0', 'w1', 'w2', 'w3', 'r'].flatMap(x => ['en_mgolem_' + x, 'en_mgolemh_' + x]),
    dipped: ['w0', 'w1', 'w2', 'w3', 'l', 'd0'].map(x => 'en_dipped_' + x), gogglerat: ['w0', 'w1', 'w2', 'w3', 't', 'f0', 'f1'].map(x => 'en_goggle_' + x),
    paladin: ['w0', 'w1', 'w2', 'w3', 'p'].map(x => 'en_paladin_' + x), ovendrone: ['k0', 'k1', 'k2', 't0', 't1'].map(x => 'ovendrone_' + x), ironclad: ['k0', 'k1', 'k2', 'k3'].map(x => 'ironclad_' + x) };
  for (const t in AF) if (E[t]) E[t].allFrames = AF[t];
}

// which frame, from what it's doing
const EN_ANIM = {
  drone(e, t, T) { const s = e.state; if (s === 'stuck') return 'en_drone_s' + (Math.floor(t * 8) % 2); if (s === 'aim' || s === 'tele') return 'en_drone_a' + (Math.floor(t * 14) % 2); return 'en_drone_f' + (Math.floor(t * (s === 'dive' ? 24 : 12) + T.ph) % 4); },
  slicer(e, t, T) { if (e.state === 'rev' || e.state === 'leap') return 'en_slicer_v' + (Math.floor(t * 16) % 2); return 'en_slicer_r' + (Math.floor(t * 6 + T.ph) % 2); },
  polterwedge(e, t, T) { if (e.phase === 'flicker') return 'en_polter_o'; if (e.phase === 'solid') return 'en_polter_s' + (Math.floor(t * 10) % 2); return 'en_polter_g' + [0, 1, 2, 1][Math.floor(t * 6 + T.ph) % 4]; },
  mgolem(e, t, T, sp) { const p = e.hot ? 'en_mgolemh_' : 'en_mgolem_'; if (e.burstQ > 0 || (e.spr.hsq || 0) > 1.05) return p + 'r'; return p + 'w' + (sp > 8 ? Math.floor(T.wk) % 4 : (Math.floor(t * 1.6 + T.ph) % 2) * 1); },
  dipped(e, t, T) { if (e.st === 'lock') return 'en_dipped_l'; if (e.st === 'dive') return 'en_dipped_d0'; return 'en_dipped_w' + (Math.floor(t * 10 + T.ph) % 4); },
  gogglerat(e, t, T, sp) { if (e.state === 'tell') return 'en_goggle_t'; if (e.state === 'flame') return 'en_goggle_f' + (Math.floor(t * 14) % 2); return 'en_goggle_w' + (sp > 8 ? Math.floor(T.wk) % 4 : 1); },
  paladin(e, t, T, sp) { const c = (t * 0.23 + T.ph * 0.31) % 1; if (c < 0.09) return 'en_paladin_p'; return 'en_paladin_w' + (sp > 8 ? Math.floor(T.wk) % 4 : 1); },
  ovendrone(e, t, T) { if (!game.textures.exists('ovendrone_k0')) return null; if (e.st === 'tell') return 'ovendrone_t' + (Math.floor(t * 16) % 2); return 'ovendrone_k' + (Math.floor(t * 9 + T.ph) % 3); },
  ironclad(e, t, T) { if (!game.textures.exists('ironclad_k0')) return null; return 'ironclad_k' + (Math.floor(t * 3 + T.ph) % 4); },
};
const EnemyAnimMixin = {
  enAnim(e, dt, T, sp) {
    const f = EN_ANIM[e.type]; if (!f || !e.spr) return;
    T.wk = (T.wk || 0) + sp * dt / 14;                       // (the walk frame advances with the distance covered: no moonwalking)
    const want = f(e, this.t, T, sp); if (!want) return;
    const ck = e.spr.texture.key, cur = ck.endsWith('@d') ? ck.slice(0, -2) : ck;
    if (cur !== want && this.textures.exists(want)) e.spr.setTexture(want);
  },
};
