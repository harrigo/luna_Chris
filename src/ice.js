// =====================================================================================================================
//  ice.js - BONUS: THE FROZEN FETA FJORDS (v3.226)
//  ------------------------------------------------------------------------------------------------------------------
//  A short bonus stage on a little moon of frozen feta: a slidey, low-friction run (snow drifts give you your grip
//  back), icicles that drop off the ledges when you pass under, thin ice that cracks and dumps you in freezing water,
//  and blizzards that shove everyone sideways. Penguin rats belly-slide at you (and can't stop), snowball rats roll
//  bigger and bigger snowballs, and rats frozen in ice blocks get kicked across the ice like curling stones, skittling
//  their mates. At the end: the HALLOUMI YETI - a big shaggy squeaky lump of grilled cheese that slams the ground
//  (a shockwave you must jump, and the floor goes glassy), and spits ice shards.
//  3 goes at it, like the other bonus rooms; clear it for a cheddar prize. A fall costs no lives.
//  Level 6.6 in LEVELS (a bonus node on the map between 6 and 7). Mixed into Level1 (IceMixin) + a few wraps at the end.
// =====================================================================================================================
const ICE_ID = 6.6, ICE_PRIZE = 250;

function makeIceArt(scene) {
  if (scene.textures.exists('ic_peng_w0')) return;
  const DARK = 0x1a1018, WH = [0xffffff, 0xeef4fa, 0xb8c8dc], ICE = [0xeaf8ff, 0xa8dcf4, 0x5aa0d0], ICED = [0xc8ecff, 0x6ab4e0, 0x2a6a9a];
  const SNOW = [0xffffff, 0xe4eef8, 0xaabcd4], FUR = [0xc8b8a8, 0x8e7e70, 0x54463c], PINK = [0xffc0cc, 0xf08aa0, 0xb04a68], ORANGE = [0xffc860, 0xf08a1a, 0xa04a08];
  const RED = [0xff8a8a, 0xe03030, 0x901818], TOOTH = 0xfffbe8;
  const goog = (a, x, y, r, dx, dy) => { a.ell(x, y, r, r, WH); a.ell(x + dx * r * 0.45, y + dy * r * 0.45, Math.max(1, r * 0.4), Math.max(1, r * 0.4), DARK); a.px(Math.round(x - r * 0.35), Math.round(y - r * 0.45), 0xffffff); };

  // ---- props
  pixSprite(scene, 'ic_feta', 60, 60, a => {                       // a block of frozen feta: crumbly white, a snow cap, icicles hanging off it
    a.rrect(4, 14, 56, 58, 3, [0xfffcf4, 0xece4d4, 0xbcb09a]);
    for (const [x, y, r] of [[14, 30, 3], [40, 24, 2.5], [28, 44, 3.5], [48, 46, 2], [12, 50, 2]]) a.ell(x, y, r, r * 0.8, 0xc8bca4);
    a.line([[4, 36], [56, 34]], 0xd8d0bc); a.line([[30, 14], [32, 58]], 0xd8d0bc);
    a.ell(30, 14, 28, 7, SNOW); a.ell(10, 12, 7, 5, SNOW); a.ell(48, 11, 9, 6, SNOW);
    for (const [x, l] of [[10, 9], [18, 6], [27, 11], [38, 7], [47, 10], [53, 5]]) a.poly([[x - 2, 19], [x + 2, 19], [x, 19 + l]], ICE);
  });
  pixSprite(scene, 'ic_crystal', 40, 52, a => {                    // a cluster of ice crystals
    a.poly([[18, 51], [12, 18], [20, 2], [26, 20], [24, 51]], ICE); a.poly([[8, 51], [2, 30], [8, 22], [14, 34], [14, 51]], ICED); a.poly([[26, 51], [28, 28], [36, 16], [38, 34], [34, 51]], ICED);
    a.line([[19, 6], [17, 44]], 0xffffff); a.line([[8, 26], [6, 46]], 0xffffff); a.line([[35, 20], [32, 46]], 0xffffff);
  });
  pixSprite(scene, 'ic_igloo', 70, 44, a => {                      // a rat's igloo, a little flag on top, a lamp lit inside
    a.ell(35, 42, 32, 30, SNOW); a.rect(2, 42, 68, 43, SNOW[2]);
    for (const y of [22, 30, 37]) a.line([[6, y], [64, y]], 0xc8d8ea);
    for (const [x, y] of [[20, 18], [34, 15], [48, 18], [14, 26], [28, 26], [42, 26], [56, 26], [20, 34], [36, 34], [50, 34]]) a.line([[x, y], [x, y + 6]], 0xc8d8ea);
    a.ell(54, 38, 9, 8, SNOW); a.ell(56, 40, 5, 5.5, 0x2a2040); a.ell(56, 41, 3, 3, [0xfff0a0, 0xffb030, 0xc06010]);
    a.line([[35, 12], [35, 2]], 0x6a4a2a); a.poly([[36, 2], [44, 4], [36, 7]], RED);
  });
  pixSprite(scene, 'ic_snowrat', 34, 50, a => {                    // a snow-rat snowman: coal eyes, a carrot snout, a twig tail, a little scarf
    a.ell(17, 40, 14, 10, SNOW); a.ell(17, 24, 10, 9, SNOW); a.ell(17, 11, 8, 7, SNOW);
    a.ell(10, 4, 3.5, 4, SNOW); a.ell(24, 4, 3.5, 4, SNOW); a.ell(10, 4, 1.6, 2, PINK[0]); a.ell(24, 4, 1.6, 2, PINK[0]);
    a.px(14, 10, DARK); a.px(20, 10, DARK); a.poly([[17, 12], [30, 14], [17, 15]], ORANGE);
    a.rect(9, 17, 25, 19, RED[1]); a.rect(21, 19, 23, 25, RED[1]);
    for (const y of [24, 30, 38]) a.px(17, y, DARK);
    a.line([[3, 40], [0, 33], [3, 28]], 0x6a4a2a);
  });
  pixSprite(scene, 'ic_tuft', 20, 12, a => { for (const [x, h] of [[4, 8], [8, 11], [12, 7], [16, 10]]) a.poly([[x - 2, 11], [x + 2, 11], [x, 11 - h]], [0xe8f6ff, 0x9ac8e8, 0x5a88b0]); });
  pixSprite(scene, 'ic_icicle', 14, 34, a => { a.poly([[1, 0], [13, 0], [9, 12], [7, 33], [5, 14]], ICE); a.line([[4, 1], [6, 22]], 0xffffff); });
  pixSprite(scene, 'ic_shard', 14, 10, a => { a.poly([[0, 5], [6, 0], [14, 5], [6, 10]], ICE); a.line([[3, 4], [10, 4]], 0xffffff); });
  pixSprite(scene, 'ic_snowball', 24, 24, a => { a.ell(12, 12, 11, 11, SNOW); for (const [x, y] of [[8, 9], [15, 14], [10, 17], [16, 7]]) a.px(x, y, 0xc8d8ea); a.ell(8, 8, 3, 2, 0xffffff); });

  // ---- PENGUIN RAT: a rat in a penguin suit, waddling - then flat on its belly, sliding, flippers out, can't stop
  const peng = (key, o) => pixSprite(scene, key, 44, 36, a => {
    const BL = [0x4a4a6a, 0x2a2a40, 0x14141e];
    if (o.slide) {
      a.ell(22, 26, 18, 8, BL); a.ell(24, 28, 13, 5, WH);                                         // flat on its belly
      a.poly([[6, 24], [0, 20 + o.f], [4, 28]], BL); a.poly([[22, 20], [16, 14 - o.f], [26, 19]], BL);   // flippers out
      a.ell(38, 22, 7, 6, FUR); a.poly([[42, 20], [44, 24], [40, 25]], PINK); goog(a, 37, 19, 3.2, 1, 0); goog(a, 41, 20, 2.4, 1, 0.2);
      a.ell(36, 26, 3, 2, DARK); a.ell(37, 27, 1.6, 1, PINK[1]);                                     // screaming
      a.poly([[38, 16], [36, 12], [42, 14]], BL); a.ell(33, 15, 2, 2.5, PINK[0]);                     // the hood's beak, an ear poking out
      for (const x of [8, 14, 20]) a.px(x - o.f * 2, 33, 0xffffff);                                    // ice spray
    } else {
      const lean = o.f ? 1 : -1;
      a.ell(20 + lean, 22, 11, 13, BL); a.ell(22 + lean, 24, 7, 10, WH);
      a.poly([[10 + lean, 18], [5, 26 + o.f * 2], [11, 26]], BL); a.poly([[30 + lean, 18], [35, 26 - o.f * 2], [29, 26]], BL);
      a.poly([[13, 34], [19, 34], [16, 31 - o.f]], ORANGE); a.poly([[22, 34], [28, 34], [25, 31 - (1 - o.f)]], ORANGE);   // feet slapping
      a.ell(22 + lean, 10, 8, 7, BL); a.ell(24 + lean, 12, 5.5, 4.5, FUR);                               // hood + rat face poking out
      a.poly([[29 + lean, 11], [36 + lean, 13], [29 + lean, 15]], ORANGE);                                // the hood's beak
      goog(a, 22 + lean, 10, 2.6, 1, 0); goog(a, 26 + lean, 10, 2, 1, 0.2); a.px(28 + lean, 15, PINK[1]);
      a.ell(16 + lean, 4, 2, 2.6, PINK[0]);
    }
  });
  peng('ic_peng_w0', { f: 0 }); peng('ic_peng_w1', { f: 1 }); peng('ic_peng_s0', { slide: 1, f: 0 }); peng('ic_peng_s1', { slide: 1, f: 1 });

  // ---- SNOWBALL RAT: a rat in earmuffs and a bobble hat, pushing (then booting) a snowball
  const snowr = (key, o) => pixSprite(scene, key, 40, 36, a => {
    const COAT = [0x8ac8ff, 0x3a8ae0, 0x1a4a8a];
    a.line([[6, 28], [2, 22 + o.t], [4, 16 + o.t]], 0xe9a8b8, 2);
    a.rrect(8 + o.l[0], 30, 14 + o.l[0], 35, 2, [0x6a4a3a, 0x4a3022, 0x2a1a12]); a.rrect(17 + o.l[1], 30, 23 + o.l[1], 35, 2, [0x6a4a3a, 0x4a3022, 0x2a1a12]);
    a.ell(16, 24, 10, 8, COAT); a.rect(8, 21, 24, 22, 0xffffff);
    a.ell(22, 13, 8, 7, FUR); a.poly([[27, 11], [35, 14], [27, 17]], FUR); a.px(35, 14, PINK[1]);
    goog(a, 24, 11, 2.6, 1, 0); goog(a, 28, 12, 2, 1, 0.2);
    a.ell(17, 13, 3, 3.5, RED); a.rect(17, 6, 26, 8, RED[1]); a.ell(21, 5, 5, 3, RED); a.ell(21, 1, 2, 2, WH);   // earmuff + bobble hat
    if (o.kick) { a.line([[22, 30], [34, 26]], 0x4a3022, 3); a.rrect(32, 23, 38, 28, 2, [0x6a4a3a, 0x4a3022, 0x2a1a12]); a.rect(28, 17, 33, 18, DARK); }
    else a.line([[24, 22], [33, 22 + o.t]], FUR[1], 2);                                                    // arms out, pushing
  });
  [[[-2, 2], 0], [[0, 0], 1], [[2, -2], 0], [[0, 0], -1]].forEach(([l, t], k) => snowr('ic_snowr_w' + k, { l, t }));
  snowr('ic_snowr_k', { l: [0, 0], t: 1, kick: 1 });

  // ---- FROZEN RAT: a rat caught mid-scream in a block of ice, its eyes darting about (the ice glints)
  const block = (key, o) => pixSprite(scene, key, 40, 40, a => {
    a.rrect(1, 3, 39, 39, 4, [0xd8f4ff, 0x8acaf0, 0x4a8ab8]);
    a.ell(20, 26, 10, 8, FUR); a.ell(22, 16, 8, 7, FUR); a.poly([[27, 14], [34, 17], [27, 20]], FUR); a.px(34, 17, PINK[1]);
    a.ell(16, 9, 2.6, 3, PINK[0]); goog(a, 22, 14, 3, o.e[0], o.e[1]); goog(a, 27, 15, 2.4, o.e[0], o.e[1]);
    a.ell(26, 21, 2.4, 2, DARK);
    a.line([[10, 30], [4, 34], [4, 38]], 0xe9a8b8);
    for (const [x, y] of [[6, 8], [32, 30], [10, 34]]) { a.px(x, y, 0xffffff); a.px(x + 1, y + 1, 0xffffff); }
    a.line([[4, 6], [12, 6]], 0xffffff); a.line([[4, 6], [4, 14]], 0xffffff);
    if (o.crack) { a.line([[30, 4], [26, 12], [30, 18], [24, 24]], 0xffffff); a.line([[8, 38], [12, 30], [8, 24]], 0xffffff); }
  }, 1, null);
  block('ic_block_0', { e: [1, 0] }); block('ic_block_1', { e: [-1, -0.4] }); block('ic_block_c', { e: [0, 1], crack: 1 });

  // ---- THE HALLOUMI YETI: a great shaggy slab of grilled halloumi with char stripes, little angry eyes, tusks, big arms
  const yeti = (key, o) => pixSprite(scene, key, 120, 130, a => {
    const HAL = [0xfffcf0, 0xf2e8d2, 0xc8b898], CHAR = 0x6a4a22, by = o.by || 0, aL = o.aL || 0, aR = o.aR || 0, lL = o.lL || 0, lR = o.lR || 0;
    a.rrect(34, 96 - lL, 54, 129 - lL, 6, HAL); a.rrect(66, 96 - lR, 86, 129 - lR, 6, HAL);          // legs
    a.ell(44, 127 - lL, 14, 4, [0x9ac8e8, 0x5a88b0, 0x2a4a70]); a.ell(76, 127 - lR, 14, 4, [0x9ac8e8, 0x5a88b0, 0x2a4a70]);   // icy feet
    a.ell(60, 66 + by, 40, 42, HAL);                                                                 // the body
    for (let k = 0; k < 40; k++) { const t = k / 40 * Math.PI * 2, r = 41 + (k % 3) * 2; a.poly([[60 + Math.cos(t) * (r - 6), 66 + by + Math.sin(t) * (r - 6)], [60 + Math.cos(t + 0.06) * (r + 3), 66 + by + Math.sin(t + 0.06) * (r + 3)], [60 + Math.cos(t + 0.14) * (r - 6), 66 + by + Math.sin(t + 0.14) * (r - 6)]], HAL); }   // shaggy fringe
    for (const y of [48, 64, 80, 96]) for (let x = 26; x < 96; x++) { const d = (x - 60) / 40, yy = y + by + Math.round(Math.sin(x * 0.15) * 1.5); if (d * d + ((yy - 66 - by) / 42) ** 2 < 0.92) { a.px(x, yy, CHAR); a.px(x, yy + 1, 0x8a6a3a); } }   // grill stripes
    // arms
    for (const [sd, aa] of [[-1, aL], [1, aR]]) {
      const sx = 60 + sd * 36, sy = 56 + by, hx = 60 + sd * (48 + Math.abs(aa) * 0.3), hy = 92 + by + aa;
      a.line([[sx, sy], [hx, hy]], HAL[2], 18); a.line([[sx, sy], [hx, hy]], HAL[1], 13);
      a.ell(hx, hy, 11, 10, HAL); for (let k = -1; k <= 1; k++) a.poly([[hx + k * 6 - 2, hy + 8], [hx + k * 6 + 2, hy + 8], [hx + k * 6, hy + 14]], [0xd8f4ff, 0x8acaf0, 0x4a8ab8]);   // icy claws
      a.line([[hx - 8, hy - 2], [hx + 8, hy - 2]], CHAR);
    }
    // face
    const fy = 42 + by + (o.fy || 0);
    a.ell(60, fy + 8, 26, 20, [0xd8ecff, 0x9ac8e8, 0x5a88b0]);                                        // the frosty blue face patch
    a.line([[42, fy - 2 - (o.mad ? 3 : 0)], [56, fy + 3]], DARK, 3); a.line([[78, fy - 2 - (o.mad ? 3 : 0)], [64, fy + 3]], DARK, 3);   // brows
    a.ell(50, fy + 6, 4, o.blink ? 1 : 3.5, WH); a.ell(70, fy + 6, 4, o.blink ? 1 : 3.5, WH);
    if (!o.blink) { a.ell(51 + (o.look || 0), fy + 7, 1.8, 1.8, o.mad ? 0xff3a2a : DARK); a.ell(71 + (o.look || 0), fy + 7, 1.8, 1.8, o.mad ? 0xff3a2a : DARK); }
    const mo = o.roar ? 12 : o.chew ? 3 : 6;
    a.ell(60, fy + 18 + mo * 0.4, 12, mo, 0x3a0a1a); if (mo > 4) a.ell(60, fy + 20 + mo * 0.7, 6, 3, PINK);
    for (const sd of [-1, 1]) a.poly([[60 + sd * 8, fy + 14], [60 + sd * 12, fy + 14], [60 + sd * 10, fy + 24 + (o.roar ? 4 : 0)]], TOOTH);   // tusks
    for (let x = 52; x <= 66; x += 4) a.poly([[x, fy + 14], [x + 2, fy + 14], [x + 1, fy + 17]], TOOTH);
    if (o.spit) for (let k = 0; k < 4; k++) a.poly([[72 + k * 6, fy + 18 - k], [76 + k * 6, fy + 16 - k], [75 + k * 6, fy + 21 - k]], [0xd8f4ff, 0x8acaf0, 0x4a8ab8]);   // shards flying
    for (const [x, y] of [[46, 30], [76, 34], [38, 70], [84, 76]]) { a.px(x, y + by, 0xffffff); a.px(x + 1, y + by + 1, 0xd8f4ff); }   // frost
  });
  [{ lL: 8, aL: -6, aR: 6, by: -2, look: 1 }, { by: 1, chew: 1 }, { lR: 8, aR: -6, aL: 6, by: -2, look: 1 }, { by: 1, chew: 1, blink: 1 }].forEach((o, k) => yeti('ic_yeti_w' + k, o));
  yeti('ic_yeti_i', { by: 0 }); yeti('ic_yeti_up', { aL: -46, aR: -46, by: -4, roar: 1, mad: 1, fy: -2 }); yeti('ic_yeti_slam', { aL: 14, aR: 14, by: 6, roar: 1, mad: 1, fy: 4 });
  yeti('ic_yeti_spit', { aL: 4, aR: -10, by: -2, roar: 1, spit: 1, look: 2 }); yeti('ic_yeti_ow', { by: 2, blink: 1, roar: 1, aL: -10, aR: -10 });
}

Object.assign(ENEMY, {
  icepeng:  { hp: 3, r: 16, ch: 14, tex: 'ic_peng_w0', oy: 0.95, drop: 0.25, ai: 'icepeng', eyes: [[22, 10, 2.6], [26, 10, 2]] },
  icesnow:  { hp: 4, r: 16, ch: 14, tex: 'ic_snowr_w0', oy: 0.95, drop: 0.3, ai: 'icesnow', eyes: [[24, 11, 2.6]] },
  iceblock: { hp: 3, r: 18, ch: 18, tex: 'ic_block_0', oy: 0.97, drop: 0.4, ai: 'iceblock', noToon: true },
});

const IceMixin = {
  iceInit() {
    makeIceArt(this);
    const D = this.def;
    this.ic = { snow: (D.snow || []).map(s => ({ theta: s[0], half: s[1] })), thin: (D.thin || []).map(s => ({ theta: s[0], half: s[1], st: 'ok', t: 0 })), icicles: [], waves: [],
      gust: { st: 'calm', t: rnd(9, 13), dir: 1 }, flakes: [], g: this.add.graphics().setDepth(4.9), fg: this.add.graphics().setDepth(8.6).setScrollFactor(0), sx: 0, glassy: 0 };
    for (const L of (D.ledges || [])) for (const dx of [-0.6, 0, 0.6]) {                     // icicles hanging under every ledge
      const im = this.add.image(0, 0, 'ic_icicle').setOrigin(0.5, 0).setDepth(2.9); im.bsx = im.bsy = rnd(0.9, 1.25);
      this.ic.icicles.push({ im, theta: wrap(L.theta + dx * L.half), h0: L.h - 6, h: L.h - 6, st: 'hang', t: 0, vh: 0 });
    }
    for (let k = 0; k < 90; k++) this.ic.flakes.push({ x: Math.random(), y: Math.random(), s: 1 + Math.random() * 2, v: 0.04 + Math.random() * 0.06, ph: Math.random() * 6 });
    // a bonus room's go
    if (!Run.on && !Progress.testMode) { this.icePractice = Progress.bonusWon(ICE_ID); this.iceTry = this.icePractice ? 0 : Progress.bonusStart(ICE_ID); } else { this.icePractice = false; this.iceTry = 1; }
  },
  iceOnSnow(th) { return this.ic && this.ic.snow.some(s => Math.abs(angDiff(th, s.theta)) < s.half); },
  // the run blend: how fast your speed catches up with what you're asking for (normally 12/s on the ground)
  iceGrip(P, ax) {
    if (!this.ic || P.h > (P.floor || 0) + 0.5 || P.floor > 0 || this.iceOnSnow(P.theta)) return null;
    return (ax ? 1.5 : 0.42) * (this.ic.glassy > 0 ? 0.4 : 1);
  },
  iceUpdate(dt) {
    const I = this.ic; if (!I) return; const P = this.pl, t = this.t;
    I.glassy = Math.max(0, I.glassy - dt);
    // skidding: spray off his boots when he's sliding against where he's heading
    if (P.h <= 0.5 && !(P.floor > 0) && Math.abs(P.vx) > 120 && !this.iceOnSnow(P.theta) && Math.random() < dt * 20) this.burst(wrap(P.theta - Math.sign(P.vx) * 8 / R), 2, 'spark', 1, 0.3);
    // ---- thin ice: stand on it and it cracks... then gives way into the water. It freezes over again after a bit.
    for (const T of I.thin) {
      const on = P.h <= 0.5 && !(P.floor > 0) && Math.abs(angDiff(P.theta, T.theta)) < T.half;
      if (T.st === 'ok' && on) { T.st = 'crack'; T.t = 0.9; Sound.sfx('crash'); }
      else if (T.st === 'crack') { T.t -= dt; if (Math.random() < dt * 6) Sound.sfx('tink');
        if (T.t <= 0) { T.st = 'hole'; T.t = 7; T.cr = { theta: T.theta, half: T.half, kind: 'pit', ice: true }; this.craters.push(T.cr); Sound.sfx('splash'); this.burst(T.theta, 4, 'spark', 14, 1); this.cameras.main.shake(140, 0.006); } }
      else if (T.st === 'hole') { T.t -= dt; if (T.t <= 0 && !(P.pit && P.pit.cr === T.cr)) { T.st = 'ok'; const i = this.craters.indexOf(T.cr); if (i >= 0) this.craters.splice(i, 1); T.cr = null; Sound.sfx('tink'); } }
    }
    // ---- icicles: wobble when he's underneath, then drop; shatter on the ground (or on him); grow back
    for (const C of I.icicles) {
      if (C.st === 'hang') { if (this.state === 'play' && Math.abs(angDiff(P.theta, C.theta)) * R < 34 && P.h < C.h0 - 20) { C.st = 'wobble'; C.t = 0.45; Sound.sfx('tink'); } }
      else if (C.st === 'wobble') { C.t -= dt; if (C.t <= 0) { C.st = 'fall'; C.vh = 0; } }
      else if (C.st === 'fall') { C.vh -= 1100 * dt; C.h += C.vh * dt;
        if (P.invuln <= 0 && this.state === 'play' && Math.abs(angDiff(P.theta, C.theta)) * R < 14 && C.h < P.h + 60 && C.h > P.h) { this.hurt(); C.h = 0; }
        if (C.h <= 0) { C.st = 'gone'; C.t = 6; this.burst(C.theta, 4, 'spark', 8, 0.8); Sound.sfx('tink'); } }
      else if (C.st === 'gone') { C.t -= dt; if (C.t <= 0) { C.st = 'hang'; C.h = C.h0; } }
      const wob = C.st === 'wobble' ? Math.sin(t * 60) * 0.12 : 0, grow = C.st === 'gone' ? 0 : 1;
      C.im.setVisible(grow > 0); if (grow) this.place(C.im, C.theta, C.h, wob);
    }
    // ---- blizzard: a gust every so often - the snow thickens (the tell), then everyone's shoved sideways
    const G = I.gust; G.t -= dt;
    if (G.st === 'calm' && G.t <= 0 && this.state === 'play') { G.st = 'warn'; G.t = 1.3; G.dir = Math.random() < 0.5 ? -1 : 1; Sound.sfx('wail'); }
    else if (G.st === 'warn' && G.t <= 0) { G.st = 'blow'; G.t = 3.2; Sound.sfx('whoosh'); this.cameras.main.shake(200, 0.004); }
    else if (G.st === 'blow') {
      if (!P.pit && !P.ob) P.vx += G.dir * 300 * dt * (this.iceOnSnow(P.theta) ? 0.45 : 1);
      for (const e of this.enemies) if (e.type !== 'boss' && e.hp > 0 && e.h < 4) e.theta = wrap(e.theta + G.dir * 50 / R * dt);
      if (G.t <= 0) { G.st = 'calm'; G.t = rnd(11, 15); }
    }
    // ---- the boss's shockwaves: they run along the ground both ways - jump them
    for (let i = I.waves.length - 1; i >= 0; i--) { const W = I.waves[i]; W.t += dt; const th = wrap(W.theta + W.dir * 330 * W.t / R);
      if (!W.hit && P.invuln <= 0 && this.state === 'play' && Math.abs(angDiff(P.theta, th)) * R < 16 && P.h < 18) { W.hit = true; this.hurt(true); }
      if (Math.random() < dt * 30) this.burst(th, 4, 'spark', 1, 0.5);
      if (W.t > 1.6) I.waves.splice(i, 1); }
  },
  iceDraw() {
    const I = this.ic; if (!I) return; const g = I.g, z = this.zoom, t = this.t, vt = this.viewT(), vh = this.visHalf + 0.2; g.clear();
    // snow drifts: soft white humps on the ice (grip)
    for (const S of I.snow) { if (Math.abs(angDiff(S.theta, vt)) > vh + S.half) continue; const n = 16, top = [], bot = [];
      for (let k = 0; k <= n; k++) { const u = k / n, a = wrap(S.theta + (u * 2 - 1) * S.half), s = Math.sin(u * Math.PI); top.push(this.screenPos(a, 1 + 7 * Math.pow(s, 0.7) + Math.sin(u * 19) * 1.2 * s)); bot.unshift(this.screenPos(a, -2)); }
      g.fillStyle(0xaabcd4, 1).fillPoints(top.map(p => ({ x: p.x, y: p.y + 2 * z })).concat(bot), true); g.fillStyle(0xffffff, 1).fillPoints(top.concat(bot), true);
      g.lineStyle(1.5 * z, 0xe4eef8, 1).strokePoints(top.slice(2, n - 1).map(p => ({ x: p.x, y: p.y + 3 * z })), false); }
    // thin ice: pale glassy patches, dark water under them; cracks spreading once he's on it
    for (const T of I.thin) { if (T.st === 'hole' || Math.abs(angDiff(T.theta, vt)) > vh + T.half) continue; const n = 12, pts = [];
      for (let k = 0; k <= n; k++) pts.push(this.screenPos(wrap(T.theta + (k / n * 2 - 1) * T.half), 0.6));
      g.lineStyle(7 * z, 0x2a5a8a, 0.55).strokePoints(pts, false); g.lineStyle(3 * z, 0xd8f4ff, 0.9).strokePoints(pts, false);
      if (T.st === 'crack') { const k = 1 - T.t / 0.9; for (let c = 0; c < 5; c++) { const a = this.screenPos(wrap(T.theta + (c / 4 * 2 - 1) * T.half * 0.8 * k), 0.6), b = this.screenPos(wrap(T.theta + (c / 4 * 2 - 1) * T.half * 0.8 * k + (c % 2 ? 6 : -6) / R), -6 * k); g.lineStyle(1.6 * z, 0x1a3a5a, 1).lineBetween(a.x, a.y, b.x, b.y); }
        const jit = Math.sin(t * 50) * k; for (let c = 0; c < 3; c++) { const p = this.screenPos(wrap(T.theta + (c - 1) * T.half * 0.5), 2 + jit); g.fillStyle(0xffffff, 0.8).fillRect(p.x - z, p.y - z, 2 * z, 2 * z); } } }
    // the boss's shockwaves: a rolling ridge of snow and ice
    for (const W of I.waves) { const th = wrap(W.theta + W.dir * 330 * W.t / R), a = Math.max(0, 1 - W.t / 1.6);
      for (let k = 0; k < 4; k++) { const p = this.screenPos(wrap(th - W.dir * k * 7 / R), 6 + 10 * (1 - k / 4) * Math.abs(Math.sin(t * 20 + k))); g.fillStyle(k ? 0xd8f4ff : 0xffffff, a * (1 - k * 0.2)).fillEllipse(p.x, p.y, (16 - k * 2) * z, (14 - k * 2.5) * z); } }
    // the glassy floor after a slam: a sheen over everything
    if (I.glassy > 0) { const pts = []; for (let k = 0; k <= 30; k++) pts.push(this.screenPos(wrap(vt + (k / 30 * 2 - 1) * vh), 1)); g.lineStyle(4 * z, 0xffffff, 0.45 * Math.min(1, I.glassy)).strokePoints(pts, false); }
    // snow falling - and streaming sideways in a gust (screen space)
    const F = I.fg; F.clear(); const W = this.W, H = this.H, dt = this.lastDt || 0.016, G = I.gust, wind = G.st === 'blow' ? G.dir * 1.6 : G.st === 'warn' ? G.dir * 0.5 : 0.08;
    const n = Settings.gfx === 'low' ? 30 : G.st === 'calm' ? 50 : 90;
    for (let k = 0; k < n; k++) { const f = I.flakes[k]; f.y += f.v * dt * (1 + Math.abs(wind) * 0.4); f.x += (wind * 0.25 + Math.sin(t + f.ph) * 0.01) * dt * f.s; if (f.y > 1.05) { f.y = -0.05; f.x = Math.random(); } if (f.x > 1.05) f.x -= 1.1; if (f.x < -0.05) f.x += 1.1;
      const x = f.x * W, y = f.y * H, sz = f.s * (W / 870); if (Math.abs(wind) > 0.4) F.lineStyle(sz, 0xffffff, 0.6).lineBetween(x, y, x - wind * 14 * sz, y - 2); else F.fillStyle(0xffffff, 0.75).fillRect(x, y, sz * 1.4, sz * 1.4); }
  },
  // a hole through the thin ice: jagged broken edges, black freezing water slopping about, floes bobbing in it
  iceDrawPit(g, C) {
    const z = this.zoom, t = this.t, n = 18, lip = [], water = [], bowl = [];
    for (let k = 0; k <= n; k++) { const u = k / n; lip.push(this.screenPos(wrap(C.theta + (u * 2 - 1) * C.half), 0.5));
      water.push(this.screenPos(wrap(C.theta + (u * 2 - 1) * C.half * 0.94), -10 + Math.sin(t * 4 + k * 0.8) * 2 * Math.sin(u * Math.PI))); }
    for (let k = n; k >= 0; k--) { const u = k / n, s = Math.sin(u * Math.PI); bowl.push(this.screenPos(wrap(C.theta + (u * 2 - 1) * C.half * 0.9), -10 - 46 * Math.pow(s, 0.6))); }
    g.fillStyle(0x1a3a5a, 1).fillPoints(lip.concat(water.slice().reverse()), true);          // the ice's broken wall down to the waterline
    g.fillStyle(0x0a1a30, 1).fillPoints(water.concat(bowl), true);                            // the water: near-black blue
    g.lineStyle(2.5 * z, 0x5aa0d0, 1).strokePoints(water, false); g.lineStyle(1.2 * z, 0xd8f4ff, 0.7).strokePoints(water.slice(3, n - 2), false);
    for (let k = 0; k < 3; k++) { const u = 0.25 + k * 0.25, p = this.screenPos(wrap(C.theta + (u * 2 - 1) * C.half * 0.8 + Math.sin(t * 0.7 + k * 2) * 0.004), -9 + Math.sin(t * 3 + k) * 1.5); g.fillStyle(0xeaf8ff, 1).fillEllipse(p.x, p.y, (8 + k * 3) * z, 4 * z); g.fillStyle(0x8acaf0, 1).fillRect(p.x - 3 * z, p.y + z, 6 * z, 1.5 * z); }   // floes
    g.lineStyle(4 * z, 0xeaf8ff, 1).strokePoints(lip, false);
    for (const sd of [-1, 1]) for (let k = 0; k < 3; k++) { const a = wrap(C.theta + sd * (C.half - k * 5 / R)), p = this.screenPos(a, 0), q = this.screenPos(a, -6 - k * 4); g.fillStyle(k % 2 ? 0xa8dcf4 : 0xeaf8ff, 1).fillTriangle(p.x - 4 * z, p.y, p.x + 4 * z, p.y, q.x, q.y); }   // jagged teeth of ice
    for (let k = 0; k < 2; k++) { const ph = (t * 0.6 + k * 0.5) % 1, p = this.screenPos(wrap(C.theta + (k ? 0.4 : -0.4) * C.half), -6 + ph * 20); g.fillStyle(0xffffff, 0.35 * (1 - ph)).fillCircle(p.x, p.y, (3 + ph * 5) * z); }   // the cold steaming off it
  },
  // ---- the ice folk
  iceAI(e, dt, P, dirP, distP) {
    const t = this.t, grounded = e.h <= 0.5;
    if (e.kind === 'icepeng') {
      // waddles at him; when it's close it flops onto its belly and slides - straight on, can't steer, slows only slowly
      e.ip = e.ip || { st: 'walk', v: 0, cd: rnd(0.5, 1.5) };
      const S = e.ip;
      if (S.st === 'walk') { S.v += (dirP * 70 - S.v) * Math.min(1, dt * 3); e.dir = dirP; S.cd -= dt; if (S.cd <= 0 && distP < 320 && grounded) { S.st = 'dive'; S.v = dirP * 330; e.vh = 120; Sound.sfx('squeak'); } }
      else if (S.st === 'dive') { S.v *= Math.exp(-0.35 * dt); if (Math.abs(S.v) < 50 && grounded) { S.st = 'up'; S.t = 0.6; } if (grounded && Math.random() < dt * 20) this.burst(e.theta, 1, 'spark', 1, 0.3); }
      else { S.v *= Math.exp(-3 * dt); S.t -= dt; if (S.t <= 0) { S.st = 'walk'; S.cd = rnd(1.2, 2.2); } }
      e.theta = wrap(e.theta + S.v / R * dt); if (S.st !== 'walk') e.dir = Math.sign(S.v) || e.dir;
      e.vh -= this.gAt(e.theta) * dt; e.h = Math.max(0, e.h + e.vh * dt); if (e.h <= 0) e.vh = 0;
      e.spr.setTexture(S.st === 'walk' ? 'ic_peng_w' + (Math.floor(t * 7 + e.seed) % 2) : 'ic_peng_s' + (Math.floor(t * 10) % 2));
    } else if (e.kind === 'icesnow') {
      // pushes a snowball that grows as it rolls; close enough, it boots it at him (a rolling snowball to jump)
      e.is = e.is || { r: 7, cd: rnd(2.5, 3.5), kick: 0 };
      const S = e.is; e.dir = dirP;
      if (S.kick > 0) S.kick -= dt;
      else { if (distP > 140) e.theta = wrap(e.theta + dirP * 60 / R * dt); S.r = Math.min(22, S.r + dt * 2.5); S.cd -= dt;
        if (S.cd <= 0 && distP < 360) { S.kick = 0.45; S.cd = rnd(2.8, 3.8); Sound.sfx('whoosh');
          const b = this.addEBullet('ic_snowball', wrap(e.theta + dirP * 26 / R), S.r * 0.9, dirP * 230, 0, S.r * 0.75, 3.5); b.spr.bsx = b.spr.bsy = S.r / 11; b.spinV = dirP * 8; b.roll = true; S.r = 6; } }
      e.spr.setTexture(S.kick > 0 ? 'ic_snowr_k' : 'ic_snowr_w' + (Math.floor(t * 8 + e.seed) % 4));
      if (!e.ball) { e.ball = this.add.image(0, 0, 'ic_snowball').setDepth(5.05); (e.ov = e.ov || {}).ball = e.ball; }
      e.ball.setVisible(S.kick <= 0); e.ball.bsx = e.ball.bsy = S.r / 11; this.place(e.ball, wrap(e.theta + dirP * (20 + S.r) / R), 0, (e.theta * R / S.r) % TAU);
    } else if (e.kind === 'iceblock') {
      // a rat frozen in ice: harmless where it stands. Hit it and it's KICKED away across the ice like a curling stone,
      // skittling any rat in its way; the third hit shatters it
      e.ib = e.ib || { v: 0, hp: e.hp }; const S = e.ib; e.noTouch = true; e.noToon = true;
      if (e.hp < S.hp) { const away = Math.sign(angDiff(e.theta, P.theta)) || 1; S.v = away * 420; S.hp = e.hp; Sound.sfx('clunk'); this.burst(e.theta, 14, 'spark', 6, 0.6); }
      S.v *= Math.exp(-0.5 * dt); if (Math.abs(S.v) < 8) S.v = 0;
      e.theta = wrap(e.theta + S.v / R * dt); e.h = 0;
      if (Math.abs(S.v) > 120) { for (const o of this.enemies) if (o !== e && o.type !== 'boss' && o.hp > 0 && o.kind !== 'iceblock' && Math.abs(angDiff(o.theta, e.theta)) * R < 24 && o.h < 30) { o.hp -= 6; o.vh = 260; this.burst(o.theta, 16, 'spark', 8, 0.8); Sound.sfx('bowlPin'); this.popup(o.theta, 40, 'STRIKE!', '#9fe8ff'); }
        if (Math.random() < dt * 30) this.burst(e.theta, 2, 'spark', 1, 0.4); }
      e.spr.setTexture(e.hp < e.maxHp * 0.5 ? 'ic_block_c' : 'ic_block_' + (Math.floor(t * 1.5 + e.seed) % 2));
      e.roll = 0;
    }
  },
  // ---- THE HALLOUMI YETI
  yetiSetup(e) {
    e.h = 0; e.vh = 0; e.ch = 70; e.r = 46; e.spr.setOrigin(0.5, 0.985).setTexture('ic_yeti_i'); e.spr.bsx = e.spr.bsy = 1.15;
    e.ys = { st: 'walk', t: 0, cd: 3, slams: 0, gait: 0 };
    e.theta = wrap(this.pl.theta + 0.7);
  },
  yetiAI(e, dt, P) {
    const Y = e.ys, d = angDiff(P.theta, e.theta), dist = Math.abs(d) * R, dir = Math.sign(d) || 1, mad = e.hp < e.maxHp * 0.5;
    e.dir = dir; Y.t += dt; Y.cd -= dt;
    if (e.hp < (Y.lastHp || e.maxHp)) { Y.ow = 0.2; if (Math.random() < 0.6) Sound.sfx('squeak'); }   // it SQUEAKS (it's halloumi)
    Y.lastHp = e.hp; Y.ow = Math.max(0, (Y.ow || 0) - dt);
    if (Y.st === 'walk') {
      const sp = (mad ? 78 : 55) * (dist > 90 ? 1 : 0.2); e.theta = wrap(e.theta + dir * sp / R * dt); Y.gait += sp * dt / 22;
      if (Y.cd <= 0) { if (Math.random() < 0.55 || dist < 220) { Y.st = 'up'; Y.t = 0; Sound.sfx('growl'); } else { Y.st = 'spit'; Y.t = 0; } }
    } else if (Y.st === 'up' && Y.t > (mad ? 0.5 : 0.75)) {                                     // SLAM: shockwaves both ways, the floor goes glassy, icicles drop
      Y.st = 'slam'; Y.t = 0; Sound.sfx('boom'); this.cameras.main.shake(320, 0.014); buzz([60, 40, 90]);
      for (const sd of [-1, 1]) this.ic.waves.push({ theta: e.theta, dir: sd, t: 0 });
      this.ic.glassy = 4; this.burst(e.theta, 4, 'spark', 22, 1.4);
      for (const C of this.ic.icicles) if (C.st === 'hang' && Math.abs(angDiff(C.theta, e.theta)) < this.visHalf) { C.st = 'wobble'; C.t = rnd(0.1, 0.5); }
    } else if (Y.st === 'slam' && Y.t > 0.6) { Y.slams++; if (mad && Y.slams % 2 === 1) { Y.st = 'up'; Y.t = 0.25; } else { Y.st = 'walk'; Y.cd = rnd(2.2, 3.2); } }
    else if (Y.st === 'spit') {                                                                  // a fan of ice shards
      if (Y.t > 0.45 && !Y.spat) { Y.spat = true; Sound.sfx('zing'); const n = mad ? 5 : 3;
        for (let k = 0; k < n; k++) { const b = this.addEBullet('ic_shard', wrap(e.theta + dir * 40 / R), 100, dir * rnd(220, 300), 120 + k * 70, 8, 3); b.grav = 420; b.spinV = dir * 6; } }
      if (Y.t > 0.9) { Y.st = 'walk'; Y.spat = false; Y.cd = rnd(2, 3); }
    }
    e.spr.setTexture(Y.ow > 0.05 && Y.st === 'walk' ? 'ic_yeti_ow' : Y.st === 'up' ? 'ic_yeti_up' : Y.st === 'slam' ? 'ic_yeti_slam' : Y.st === 'spit' ? 'ic_yeti_spit' : 'ic_yeti_w' + (Math.floor(Y.gait) % 4));
    e.xrot = Y.st === 'slam' ? Math.sin(Y.t * 30) * 0.03 : Math.sin(Y.gait * Math.PI / 2) * 0.04;
  },
};

// ---- the bonus room's rules on top of the normal level: no lives lost, 3 goes at the prize, back to the map after
function iceInstall(L) {
  const P = L.prototype;
  Object.assign(P, IceMixin);
  const finishWin = P.finishWin, die = P.die, wonNext = P.wonNext, retry = P.retry, win = P.win;
  P.win = function () { if (this.def.iceBonus) { this.finishWin(); return; } return win.call(this); };   // (no Bessie rescue scene: straight to the result)
  P.finishWin = function () {
    if (!this.def.iceBonus) return finishWin.call(this);
    this.state = 'won'; this.endT = this.t; Sound.music('win'); Sound.say('woohoo', { force: true });
    let extra = '';
    if (Run.on) { Shop.earn(this.registry, 60); extra = '\n+60 CHEDDAR'; }
    else if (!this.icePractice) { const first = !Progress.bonusWon(ICE_ID); Progress.bonusWin(ICE_ID); const spare = Math.max(0, 3 - this.iceTry);
      const n = (first ? ICE_PRIZE : 0) + spare * 50; if (n) Shop.earn(this.registry, n); extra = '\n+' + n + ' CHEDDAR' + (spare ? ' (' + spare + ' SPARE GO' + (spare > 1 ? 'ES' : '') + ')' : ''); }
    this.showOverlay('THE FJORDS ARE CLEAR!', 'The Halloumi Yeti squeaks off into the snow.' + extra + '\n\nTap for the map');
  };
  P.die = function () {
    if (!this.def.iceBonus) return die.call(this);
    if (this.bossDown && this.state === 'play') { this.pl.hp = Math.max(1, this.pl.hp); this.updateHearts(); return; }
    buzz([120, 60, 250]); Sound.sfx('ouchBig'); this.state = 'dead'; Sound.jet(false); Sound.music('lose'); this.endT = this.t;
    const left = this.icePractice ? -1 : 3 - this.iceTry;
    this.showOverlay('FROZEN SOLID', (this.icePractice ? 'Practice run.' : left > 0 ? 'Goes left at the prize: ' + left : 'That was the last go at the prize.') + '\n\nTap for the map');
  };
  P.retry = function () { if (this.def.iceBonus && this.state === 'dead') { this.scene.start('select'); return; } return retry.call(this); };
  P.wonNext = function () { if (this.def.iceBonus && !Run.on) { this.scene.start('select'); return; } return wonNext.call(this); };
}

// ---- the level itself: a small frosty moon. Snow drifts = grip; pale glassy strips = thin ice.
LEVELS[ICE_ID] = {
  id: ICE_ID, hpMul: 1.4, iceBonus: true, ice: true, name: 'The Frozen Feta Fjords', short: 'FETA FJORDS', blurb: 'A slippery little moon of frozen feta.',
  music: 'level2', bossName: 'THE HALLOUMI YETI', tip: 'SNOW = GRIP',
  radius: 380, sky: [0x0a1a40, 0x2a5a8a], skyCols: [0x060c2a, 0x0a1a40, 0x123060, 0x1a4a7a, 0x2a6a90, 0x4a90a8], bg: '#060c2a', starTint: 0xd8f4ff, dustAlpha: 0.8, bgDecor: 'cosmic',
  surface: { pal: [0x2a4a7a, 0x4a7ab0, 0x7aaad8, 0xa8d0f0, 0xd8ecff, 0xffffff], seed: 6606, clean: true }, skyClean: true,
  depth: { clean: true, light: [-0.55, -0.75, 0.45], dark: [20, 40, 90], shadeA: [0, 55, 100, 140], rim: [220, 245, 255], atmo: [160, 230, 255], atmoW: 0.07, atmoA: 70,
    ridges: [{ style: 'spires', shade: true, n: 20, off: 90, amp: 60, col: [70, 110, 170], top: [190, 225, 255], k: 0.4, depth: 0.33, seed: 66 },
             { style: 'rolling', shade: true, n: 14, off: 40, amp: 34, col: [90, 140, 190], top: [235, 248, 255], k: 0.68, depth: 0.37, seed: 67 }],
    fg: { style: 'chips', col: [16, 30, 60], glow: [180, 240, 255] } },
  dn: { skies: { day: [0x1a4a8a, 0x2a6aa8, 0x4a8ac0, 0x7ab0d8, 0xa8d0e8, 0xd8f0ff], dusk: [0x0a1240, 0x1a2a6a, 0x2a6a8a, 0x3aa08a, 0x7ad8a0, 0xc8f0c0],
               night: null, dawn: [0x0a1240, 0x2a2a7a, 0x5a3a9a, 0x3a8aa0, 0x8ad8c0, 0xe0f8e0] },
        day: 0xf4faff, gold: 0xd8f0ff, dark: 0x8a9ac8, stars: 0.2, fav: 'day', hint: '', sunScale: 1.3, cycle: 200, tw: 0.25, spread: 3.5 },
  planet: { fill: 0xa8d0f0, inner: 0x7aaad8, rim: 0xeaf8ff, glow: 0xd8f4ff },
  dust: [0xd8f4ff, 0x9fe8ff, 0xffffff, 0x7ad8c0], decorTint: 0xd8f4ff, decorAlpha: 0.8,
  gravity: 1, ledgeTypes: ['crystal'], ledgeTex: 'ledge1',
  ledges: [{ theta: 0.8, half: 0.14, h: 90 }, { theta: 2.0, half: 0.12, h: 160 }, { theta: 3.2, half: 0.14, h: 90 }, { theta: 4.4, half: 0.12, h: 160 }, { theta: 5.5, half: 0.14, h: 90 }],
  snow: [[0.25, 0.1], [1.45, 0.09], [2.6, 0.1], [3.85, 0.09], [5.0, 0.1], [6.0, 0.08]],
  thin: [[0.95, 0.07], [2.25, 0.06], [3.45, 0.07], [4.7, 0.06], [5.75, 0.06]],
  props: [
    { tex: 'ic_feta', n: 4, sc: [0.9, 1.3] },
    { tex: 'ic_igloo', n: 2, sc: [1, 1.2] },
    { tex: 'ic_snowrat', n: 3, sc: [0.9, 1.1] },
    { tex: 'ic_crystal', n: 5, sc: [0.7, 1.2] },
    { tex: 'ic_tuft', n: 12, sc: [0.8, 1.4], fg: true }],
  waves: [
    { name: 'WAVE 1', spawns: [S('icepeng', 0), S('icepeng', 1.2), S('iceblock', 1.6), S('icesnow', 2.6), S('icepeng', 3.6), S('iceblock', 4.4), S('icepeng', 5.2), S('icesnow', 6.4)] },
    { name: 'WAVE 2', spawns: [S('icesnow', 0), S('icepeng', 0.8), S('iceblock', 1.4), S('icepeng', 2.2), S('icepeng', 3), S('icesnow', 3.8), S('iceblock', 4.6), S('icepeng', 5.4), S('icepeng', 6.2), S('icesnow', 7)] }
  ],
  boss: { tex: 'ic_yeti_i', hp: 150, ai: 'yeti' },
  win: 'The Halloumi Yeti squeaks off into the snow.'
};

Object.assign(PROP_LIFE, {
  ic_tuft: { sway: 0.06, sp: 2 },
  ic_crystal: { breathe: 0.02, sp: 1.2, fx: [{ k: 'glint', pts: [[0, 44]] }] },
  ic_feta: { fx: [{ k: 'glint', pts: [[-12, 34]] }, { k: 'drip', x: [-22, 22], y: [36, 40], rate: 0.5, col: 0xd8f4ff }] },
  ic_igloo: { fx: [{ k: 'steam', x: [18, 24], y: [8, 12], rate: 1.2 }] },
  ic_snowrat: { sway: 0.03, sp: 1.4 },
});
