// ===== L9: PARMESAN PRIME (v2.78, part 1) =====
// The rats' homeworld: one colossal, ancient wheel of Parmesan, rock-hard and glittering with crunchy crystals, its rind
// stamped with giant dotted lettering. A decadent rat empire sits on top (gold domes, marble columns, banners, statues of
// the King), and it's all coming apart, because the rats have been grating their own planet for cheese.
//  * THE ROYAL RASP: a planet-sized grater blade on cables from a mining ship sweeps right round the world. A siren, a
//    warning on the side it's coming from and a red band at its height: LOW (jump it) or HIGH (duck under it). It shreds
//    any rat in its way, and every pass grates a layer off: the planet gets SMALLER all level (520 -> 380).
//  * The ground cracks and then falls away into chasms (down to the glowing core): fall in and you're hauled out a heart
//    lighter. They're refilled with rubble after a while.
//  * Palace rubble rains down (columns, statue heads, gold dome chunks), a shadow showing where.
//  * The Rat Empire's finest: ROYAL GUARDS (tower shield in front - shots plink off; slow to turn; halberd jab),
//    GRENADIERS (lob rind grenades that bounce once then go off), THE TAXMAN (snatches your cheddar and legs it - splat
//    him for a refund with interest) and COCKROACH CAVALRY (paw the ground, then charge straight through: jump it).
// Part 2 brings the Parmesan Colossus and the escape to the Royal Saucer.

function makeParmTextures(scene) {
  if (typeof makeParmArt === 'function') makeParmArt(scene);         // (v2.80) the city, the machines, the props (parmart.js)
  if (scene.game.__parmTex) return; scene.game.__parmTex = true;
  const INK = 0x1a1020, FUR = [0xc4c8dc, 0x868ca6, 0x4a4f6a], PINK = [0xffb0c0, 0xe07a90, 0xa04a60], GOLD = [0xfff0a0, 0xffc83a, 0xb07a1a],
    RED = [0xff5a4a, 0xc81e2a, 0x6a0a14], MARB = [0xfff8ec, 0xe0d8c8, 0x9a9282], STEEL = [0xe8eef8, 0xa8b0c0, 0x5a6272], ROACH = [0xb8703a, 0x7a3e18, 0x3a1a08];
  const ratHead = (a, x, y, f) => {                                    // a rat's head facing right (x,y = skull centre)
    a.ell(x, y, 7, 6, FUR); a.poly([[x + 4, y - 3], [x + 13, y + 1], [x + 4, y + 5]], FUR); a.ell(x + 13, y + 1, 1.8, 1.6, PINK);
    a.ell(x + 2, y - 1, 1.8, 1.8, 0xff2a1a); a.px(x + 2, y - 2, 0xffffff); a.rect(x + 8, y + 4, x + 9, y + 6, 0xfff4d8);
    for (let k = 0; k < 3; k++) a.line([[x + 11, y + 1], [x + 17, y - 1 + k * 2]], 0x2a2030);
  };
  // ---- ROYAL GUARD: plumed helmet, red tunic, a tower shield in front embossed with the rat crown, a halberd behind
  for (const f of [0, 1]) pixSprite(scene, 'ppguard' + (f ? '_b' : ''), 52, 60, a => {
    a.line([[10, 58], [12, 4]], 0x6a4a2a, 3); a.poly([[8, 10], [12, 0], [18, 8], [12, 14]], STEEL); a.poly([[12, 8], [20, 6], [18, 14]], STEEL);   // halberd
    const lg = f ? [[18, 59], [26, 57]] : [[16, 57], [27, 59]]; for (const [x, y] of lg) a.rect(x - 2, 44, x + 2, y, 0x3a2a40);
    a.ell(22, 36, 11, 12, RED); a.rect(14, 40, 30, 43, GOLD[1]);                                           // tunic + belt
    ratHead(a, 22, 20, f); a.poly([[14, 16], [22, 6], [30, 16]], STEEL); a.rect(14, 15, 30, 17, GOLD[1]);   // helmet
    a.poly([[20, 7], [26, 0], [30, 2], [24, 9]], RED);                                                     // plume
    a.rrect(31, 18, 49, 56, 3, [0xd8b850, 0xa88420, 0x5a420a]); a.rrect(34, 22, 46, 52, 2, RED);            // tower shield
    a.poly([[36, 32], [38, 26], [40, 30], [42, 26], [44, 32]], GOLD); a.rect(36, 32, 44, 34, GOLD[1]);     // the crown on it
    for (const [x, y] of [[33, 20], [47, 20], [33, 54], [47, 54]]) a.px(x, y, 0xfff4c0);
  });
  // ---- GRENADIER: a towering bearskin hat, a bandolier of rind grenades; frame b winds up to throw
  for (const f of [0, 1]) pixSprite(scene, 'ppgren' + (f ? '_b' : ''), 44, 52, a => {
    a.rect(14, 38, 18, 51, 0x3a2a40); a.rect(23, 38, 27, 51, 0x3a2a40);
    a.ell(20, 30, 10, 11, [0x5a7ad8, 0x2a4aa8, 0x142a5a]); a.line([[12, 22], [28, 40]], 0x6a4a2a, 3);
    for (const [x, y] of [[15, 26], [20, 31], [25, 36]]) a.ell(x, y, 2.5, 2.5, [0xe8d8a0, 0xb8a060, 0x6a5a2a]);
    ratHead(a, 20, 16, f); a.rrect(11, -1, 29, 14, 4, [0x4a3a3a, 0x2a1e1e, 0x120a0a]); a.rect(11, 11, 29, 13, RED[1]);   // bearskin
    if (f) { a.line([[26, 26], [34, 14], [36, 8]], FUR[1], 3); a.ell(37, 6, 3.5, 3.5, [0xe8d8a0, 0xb8a060, 0x6a5a2a]); a.px(39, 3, 0xffd23f); }
    else a.line([[26, 26], [32, 32]], FUR[1], 3);
  });
  // ---- THE TAXMAN: a fat rat in a top hat and monocle, a sack over his shoulder
  for (const f of [0, 1]) pixSprite(scene, 'pptax' + (f ? '_b' : ''), 50, 50, a => {
    const lg = f ? [[17, 49], [27, 47]] : [[15, 47], [29, 49]]; for (const [x, y] of lg) a.rect(x - 2, 40, x + 2, y, 0x2a2030);
    a.ell(10, 24, 9, 10, [0xd8b878, 0xa8884a, 0x6a5428]); a.line([[8, 18], [12, 16]], 0x6a5428); a.rect(6, 26, 13, 28, 0x6a5428);   // the sack (with a coin mark)
    a.ell(9, 27, 3, 3, GOLD);
    a.ell(23, 32, 13, 11, [0x5a5a6a, 0x3a3a4a, 0x1e1e2a]); a.rect(21, 22, 25, 40, 0xf0f0f0); a.px(23, 26, RED[1]); a.px(23, 30, RED[1]);   // waistcoat
    a.line([[16, 33], [28, 34]], GOLD[1]);                                                                 // watch chain
    ratHead(a, 25, 15, f);
    a.line([[25, 11], [29, 11]], GOLD[1]); a.ell(27, 14, 2.6, 2.6, 0xbfe8ff); a.line([[29, 15], [29, 20]], GOLD[1]);   // monocle
    a.rect(17, -1, 30, 7, 0x1a1a22); a.rect(14, 7, 33, 9, 0x1a1a22); a.rect(17, 5, 30, 6, RED[1]);          // top hat
  });
  // ---- COCKROACH CAVALRY: a rat in a little crown riding a giant greasy cockroach, lance couched
  for (const f of [0, 1]) pixSprite(scene, 'ppcav' + (f ? '_b' : ''), 76, 52, a => {
    for (let k = 0; k < 3; k++) { const x = 18 + k * 14, s = (k + f) % 2 ? 4 : -4; a.line([[x, 38], [x + s, 44], [x + s * 2, 51]], 0x2a1408, 2); }
    a.ell(36, 36, 26, 9, ROACH); a.ell(30, 33, 14, 4, 0xd8904a); a.line([[12, 36], [60, 36]], 0x3a1a08);   // glossy shell + its seam
    a.ell(64, 38, 8, 6, ROACH); a.line([[68, 34], [76, 22]], 0x3a1a08); a.line([[66, 34], [72, 20]], 0x3a1a08);   // head + antennae
    a.ell(66, 37, 1.5, 1.5, 0xfff4c0);
    a.ell(32, 22, 8, 8, RED); ratHead(a, 33, 10, f); a.poly([[27, 5], [29, 0], [32, 3], [35, 0], [38, 3], [40, 0], [40, 5]], GOLD);   // rider + crown
    a.line([[30, 24], [64, 16]], 0x6a4a2a, 2); a.poly([[62, 14], [72, 15], [62, 19]], STEEL);              // lance
  });
  pixSprite(scene, 'ppgrenade', 14, 16, a => { a.ell(7, 10, 6, 6, [0xe8d8a0, 0xb8a060, 0x6a5a2a]); for (const [x, y] of [[5, 8], [9, 12]]) a.ell(x, y, 1.2, 1, 0x8a7a40); a.rect(6, 1, 8, 4, 0x6a6a72); a.px(7, 0, 0xffd23f); });
  // ---- palace rubble that rains down
  pixSprite(scene, 'pp_column', 26, 46, a => { a.rect(4, 2, 22, 44, MARB[1]); for (const x of [7, 11, 15, 19]) a.line([[x, 4], [x, 42]], MARB[2]); a.rect(2, 0, 24, 5, MARB); a.poly([[2, 40], [24, 38], [22, 46], [4, 46]], MARB); a.line([[6, 20], [14, 26], [10, 32]], 0x5a5242); });
  pixSprite(scene, 'pp_head', 40, 36, a => {                                     // a marble statue head of the Rat-King, crown and all
    a.ell(16, 20, 13, 12, MARB); a.poly([[24, 14], [40, 22], [24, 28]], MARB); a.ell(39, 22, 2, 2, MARB[2]);
    a.poly([[6, 10], [8, 2], [12, 7], [16, 1], [20, 7], [24, 2], [26, 10]], GOLD); a.ell(16, 18, 3, 3, MARB[2]); a.line([[4, 26], [12, 30], [8, 34]], 0x5a5242);
  });
  pixSprite(scene, 'pp_dome', 40, 26, a => { a.ell(20, 22, 19, 16, GOLD); a.rect(0, 22, 40, 26, 0x1a1020); a.line([[8, 10], [12, 20]], GOLD[2]); a.line([[20, 6], [20, 20]], GOLD[2]); a.line([[32, 10], [28, 20]], GOLD[2]); a.ell(14, 12, 3, 2, 0xffffff); });
  // ---- the ruined empire on the surface
  pixSprite(scene, 'ppstatue', 50, 92, a => {                                     // a statue of the King, cracked, an arm gone
    a.rect(6, 78, 44, 91, MARB[2]); a.rect(4, 74, 46, 80, MARB); a.rect(14, 82, 36, 86, GOLD[1]);
    a.ell(25, 54, 13, 20, MARB); a.poly([[13, 70], [37, 70], [40, 76], [10, 76]], MARB); a.line([[34, 44], [44, 30], [46, 22]], MARB[1], 5);   // robe, sceptre arm
    a.ell(46, 20, 3, 3, GOLD); ratHead(a, 25, 27, 0); a.poly([[17, 20], [19, 12], [23, 17], [27, 11], [31, 17], [33, 20]], GOLD);
    a.line([[20, 40], [28, 52], [24, 64]], 0x5a5242, 2); a.line([[28, 52], [34, 56]], 0x5a5242); a.ell(12, 44, 3, 2, 0x5a5242);   // cracks, a stump
  });
  pixSprite(scene, 'ppcol', 28, 80, a => { a.rect(4, 74, 24, 79, MARB); a.rect(6, 18, 22, 74, MARB[1]); for (const x of [9, 13, 17]) a.line([[x, 18], [x, 72]], MARB[2]); a.poly([[6, 18], [10, 8], [15, 14], [19, 4], [22, 18]], MARB); a.line([[10, 40], [16, 48]], 0x5a5242); });
  pixSprite(scene, 'ppbanner', 34, 90, a => {
    a.line([[4, 89], [4, 2]], 0x6a4a2a, 3); a.ell(4, 2, 2.5, 2.5, GOLD);
    a.poly([[6, 6], [32, 6], [30, 40], [24, 34], [20, 48], [14, 36], [6, 44]], RED); a.rect(6, 6, 32, 9, GOLD[1]);
    a.poly([[13, 22], [15, 16], [18, 20], [21, 16], [24, 22]], GOLD); a.rect(13, 22, 24, 24, GOLD[1]);
  });
  if (typeof makeParmFolk === 'function') makeParmFolk(scene);
  if (typeof makeParmStatues === 'function') makeParmStatues(scene);
  if (typeof makeParmDeep === 'function') makeParmDeep(scene);
  if (typeof makeParmFolk2 === 'function') makeParmFolk2(scene);
  if (typeof makeCrawlerArt === 'function') makeCrawlerArt(scene);
  if (typeof makeBlimpArt === 'function') makeBlimpArt(scene);
  if (typeof makeParmCity === 'function') makeParmCity(scene);       // (v2.96) the palace, column, arch, treasury and machines redrawn (parmcity.js)
  if (typeof makeColossus3 === 'function') makeColossus3(scene);     // ...and the Colossus monuments (parmboss.js)   // (v2.91) everyone repainted, and the new folk of the mines and the core   // (v2.90) the mines and the crystal core   // (v2.82) the King's statues, sculpted       // (v2.80) repainted richer: guards, grenadiers, the Taxman, cavalry, the Colossus
}

Object.assign(ENEMY, {
  ppguard: { hp: 9, r: 18, ch: 26, tex: 'ppguard', oy: 0.97, drop: 0.4, ai: 'ppguard', k: 1.25, frames: ['ppguard', 'ppguard_b'], fps: 5 },
  ppgren:  { hp: 5, r: 15, ch: 22, tex: 'ppgren',  oy: 0.97, drop: 0.35, ai: 'ppgren', k: 1.2, frames: ['ppgren', 'ppgren'], fps: 4 },
  pptax:   { hp: 6, r: 17, ch: 22, tex: 'pptax',   oy: 0.97, drop: 0.2, ai: 'pptax', k: 1.25, frames: ['pptax', 'pptax_b'], fps: 9 },
  ppcav:   { hp: 7, r: 24, ch: 20, tex: 'ppcav',   oy: 0.97, drop: 0.4, ai: 'ppcav', k: 1.25, frames: ['ppcav', 'ppcav_b'], fps: 10 },
});

const inView0 = (sc, th) => Math.abs(angDiff(th, sc.viewT())) < sc.visHalf + 0.4;
const PP_RMIN = 380;
// (v2.90) THE COLLAPSING LAYERS. Parmesan Prime is grated so hard the crust gives way: after wave 1 the Imperial City
// collapses and Chris drops through to THE MINES; after wave 2 they cave in too and he falls to THE CRYSTAL CORE (wave 3
// and the boss). Each layer is smaller (520 -> 420 -> 320), and the Rasp keeps shaving it down in between.
const PP_LAYERS = [
  { R: 520, name: 'THE IMPERIAL CITY' },
  { R: 420, name: 'THE MINES', sub: 'DOWN WHERE THE GRATERS DIG' },
  { R: 320, name: 'THE CRYSTAL CORE', sub: 'THE HEART OF PARMESAN PRIME' },
  { R: 250, name: 'THE MOLTEN HEART', sub: 'THE BOTTOM OF EVERYTHING' },     // (v2.91) the boss's arena: one more drop
];
const ParmMixin = {
  // (v3.199) how hard the grated Parmesan is coming down (runhub.js dnWeather): a steady fall in the city, a thin drift of crumbs below
  // (v3.199) no sun down here: each layer has its own light (runhub.js dayNight: dn.washFn). The mines are dim and
  // lamp-warm, the crystal core is COLD blue, the molten heart glows hot.
  ppWash() {
    const S = this.pp; if (!S || !S.layer) return null;
    const LC = [0, 0xdcf4ec, 0xa8d4f0, 0xffcca4], c = LC[Math.min(3, S.layer)], F = S.fall; if (!F) return c;
    // (v3.205) during the fall the light changes over as the new cavern rises, not in one snap
    const u = Math.min(1, F.t / F.T), k = Math.max(0, Math.min(1, (u * u * u - 0.25) / 0.6));
    if (!F.from) return k < 0.5 ? null : c;
    const a = LC[F.from], m = sh => Math.round(((a >> sh) & 255) + (((c >> sh) & 255) - ((a >> sh) & 255)) * k);
    return (m(16) << 16) | (m(8) << 8) | m(0);
  },
  // (v3.204) how high the cave roof is here (what the roof-crawlers cling to: crawler.js; the same sum parmDraw draws it with)
  ppRoofAt(th) { return 236 + Math.sin(th * 37) * 10 + Math.sin(th * 91) * 6; },
  ppRings(n) { if (typeof makeParmCaveRing !== 'function' || !n) return; const cv = Math.min(3, n); for (const s2 of ['f', 'n']) makeParmCaveRing(this, 'ppring' + n + s2, 'ppcave' + cv + s2, PP_LAYERS[n].R); },   // (if the background job hasn't got there yet)
  // (v3.216) BACKGROUND JOBS: heavy pixel work is done a slice at a time (~5ms a frame) instead of in one go - the
  // cave backdrops for the lower levels from the start of the level, the join while the ground shakes
  ppRunJobs(ms) {
    const J = this.ppJobs; if (!J || !J.length) return; const t0 = performance.now();
    while (J.length && performance.now() - t0 < ms) { const r = J[0].g.next(); if (r.done) { const j = J.shift(); if (j.then) j.then(r.value); } }
  },
  ppDrain(tag) { const J = this.ppJobs || []; for (const j of J.filter(j => !tag || j.tag === tag)) { let r; while (!(r = j.g.next()).done); J.splice(J.indexOf(j), 1); if (j.then) j.then(r.value); } },
  ppJoin(n) {   // (v3.213) built for the arc round where he is (he can't move while it shakes, so the view stays put); each
    // piece only as wide as the screen can show; (v3.216) a slice per frame, so the shake doesn't hitch
    if (typeof makeParmJoinRock !== 'function' || n < 1) return;
    const S = this.pp, L = Math.min(3, n), ac = this.viewT() - Math.PI / 2, up = n === 1 ? 'surf9' : 'surf9_' + (n - 1), Rn = PP_LAYERS[n].R, z = this.zoom;
    const span = Math.min(1.0, Math.asin(Math.min(1, (this.scale.width / 2 / z + 40) / (Rn + 170))) + 0.08);
    S.join = null; const rot = this.planetImg ? this.planetImg.rotation : 0; let a = null;
    (this.ppJobs = this.ppJobs || []).push({ tag: 'join', g: makeParmJoinRock(this, 'ppjoinr', up, Rn, L, ac, span), then: v => { a = v; } },
      { tag: 'join', g: makeParmJoinTop(this, 'ppjoint', up, L, ac), then: b => { if (!a || !b || !S.drop || S.fall) return;
        this.ppJoinIm.setTexture('ppjoinr').setOrigin(a.ox, a.oy); this.ppJoinTop.setTexture('ppjoint').setOrigin(b.ox, b.oy); S.join = { rot }; } });
  },
  ppSnowK() { const S = this.pp; return !S ? 0 : S.layer === 0 ? 1 : 0.35; },
  parmInit() {
    this.pp = { rasp: { st: 'idle', t: 9, theta: 0, dir: 1, kind: 'low', hitDone: false, passes: 0, run: 0 }, cracks: [], crackT: 7, nades: [], taxmen: [], R0: R, sparkle: 0, layer: 0, rmin: PP_LAYERS[0].R - 70, geysers: [], drop: null, trails: [], gwaves: [] };
    // (v2.80) THE CITY on the horizon (behind the planet's curve: their feet are hidden by it), two layers, plus the
    // mining machines chewing at it; braziers burning in the street; the mining mothership up in the sky
    const NEAR = ['ppb_palace', 'ppb_minaret', 'ppb_drill', 'ppb_temple', 'ppb_arch', 'ppb_statue', 'ppb_grater', 'ppb_minaret'], FAR = ['ppb_minaret', 'ppb_palace', 'ppb_statue', 'ppb_temple', 'ppb_drill', 'ppb_arch'];
    this.ppCity = [];
    // (v3.199) GROUNDED: the buildings stood at 1.5x (so their pixels didn't match anything), slid along slower than the
    // street, and sat in a thick orange fog - see-through cut-outs hovering behind it. Now they're at their true size,
    // FIXED to the planet (no slide), their feet sunk behind the horizon, twelve of them round the ring, and between
    // and behind them runs the city wall (parmcity.js ppb_wall): one continuous city along the far side of the street.
    const ROW = ['ppb_palace', 'ppb_minaret', 'ppb_temple', 'ppb_drill', 'ppb_arch', 'ppb_statue', 'ppb_minaret', 'ppb_palace', 'ppb_grater', 'ppb_temple', 'ppb_minaret', 'ppb_arch'];
    ROW.forEach((k, i) => { const im = this.add.image(0, 0, k).setOrigin(0.5, 1).setDepth(1.0); im.bsx = im.bsy = 1; if (i % 2) im.setFlipX(k !== 'ppb_drill' && k !== 'ppb_grater');
      this.ppCity.push({ im, theta: i * TAU / ROW.length + 0.17, h: -Math.max(8, Math.round((im.width / 2) ** 2 / (2 * R)) + 5), drill: k === 'ppb_drill', grater: k === 'ppb_grater' }); });   // (v3.221: sunk by its own width, so no corner floats over the curve)
    { const NW = Math.round(TAU * R / 192); for (let i = 0; i < NW; i++) { const im = this.add.image(0, 0, 'ppb_wall').setOrigin(0.5, 1).setDepth(0.985).setTint(0xe0c8b8); im.bsx = im.bsy = 1; this.ppCity.push({ im, theta: (i + 0.5) * TAU / NW, h: -12, wall: true }); } }
    // (the far skyline is a parallax ring now: depth.js 'skyline' / 'machines')
    this.ppFire = []; this.ppSmoke = [];
    for (let i = 0; i < 6; i++) {
      const th = i * TAU / 6 + 0.42, base = this.add.image(0, 0, 'ppbrazier').setOrigin(0.5, 1).setDepth(2.55), fl = this.add.image(0, 0, 'ppflame0').setOrigin(0.5, 1).setDepth(2.56), gl = this.add.image(0, 0, 'pxglow').setDepth(2.54).setBlendMode(Phaser.BlendModes.ADD).setTint(0xff9a3a);
      base.bsx = base.bsy = 1.2; fl.bsx = fl.bsy = 1.3; gl.bsx = gl.bsy = 1.8; this.ppFire.push({ th, base, fl, gl, ph: i * 1.7 });
    }
    this.ppShip = null;   // (v3.221) the near one was scenery: real bombers fly there now (blimp.js); the far one still drifts by
    this.ppShip2 = this.add.image(0, 0, 'ppb_ship').setDepth(0.34).setScrollFactor(0).setAlpha(0.7).setTint(0x3a6a70);     // (v2.95) a second one, far off
    ppWaveFrames(this, 'ppbanner2', 4);   // (v3.221) rippling frames of the street banners
    this.ppHaze = this.add.graphics().setDepth(1.02);                                // (v2.95) heat-haze at the horizon: pushes the palaces back behind the street
    this.ppG = this.add.graphics().setDepth(7.7); this.ppBack = this.add.graphics().setDepth(2.9); this.ppHud = this.add.graphics().setDepth(19);
    // (v2.90) the underground: a dark sheet over the sky, the cavern roof (the underside of the layer above), shafts of light
    this.ppDark = this.add.graphics().setDepth(0.5).setScrollFactor(0).setVisible(false);
    // (v3.199) the painted caverns behind (parmart.js makeParmCaves): a far band and a nearer one, sliding at their own speeds
    if (typeof makeParmCaves === 'function') makeParmCaves(this);
    // (v3.212) rings round the planet now, not strips across the screen (parmart.js makeParmCaveRing)
    this.ppCaveF = this.add.image(0, 0, '__WHITE').setDepth(0.52).setVisible(false);
    this.ppCaveN = this.add.image(0, 0, '__WHITE').setDepth(0.56).setVisible(false);
    this.ppJoinIm = this.add.image(0, 0, '__WHITE').setDepth(2.84).setVisible(false);   // (v3.213) the rock between the levels, seen while falling
    this.ppJoinTop = this.add.image(0, 0, '__WHITE').setDepth(2.845).setVisible(false);  //   and the old ground going down into it
    // (v3.216) the lower levels' planets are made NOW, while the level opens - not at the instant the floor breaks (that
    // was the big hitch); their cave backdrops are built a slice per frame in the background from here on
    for (let n = 1; n <= 3; n++) {
      if (!this.textures.exists('surf9_' + n)) makeParmPlanet(this, 'surf9_' + n, PP_LAYERS[n].R, { layer: n });
      if (typeof makePlanetShade === 'function' && !this.textures.exists('shade9_' + n)) makePlanetShade(this, 'shade9_' + n, PP_LAYERS[n].R, this.def.surface.rimLight, this.def.surface.dark);
    }
    this.ppJobs = [];
    if (typeof makeParmCaveRingG === 'function') for (let n = 1; n <= 3; n++) for (const s2 of ['f', 'n']) this.ppJobs.push({ tag: 'ring' + n, g: makeParmCaveRingG(this, 'ppring' + n + s2, 'ppcave' + n + s2, PP_LAYERS[n].R) });
    this.ppRoof = this.add.graphics().setDepth(2.85); this.ppShaft = this.add.graphics().setDepth(2.86).setBlendMode(Phaser.BlendModes.ADD);
    this.ppDropFx = this.add.graphics().setDepth(18).setScrollFactor(0);
    if (this.cp && this.cp.wave) this.pp.pending = Math.min(3, this.cp.wave);      // a retry from a checkpoint: already down there (applied on the first draw, once the props exist)
  },

  // ---- (v2.90) swap the world to layer n
  ppApplyLayer(n) {
    const S = this.pp, L = PP_LAYERS[n]; S.layer = n; S.rmin = L.R - 70; R = L.R;
    if (n > 0) {
      const key = 'surf9_' + n; if (!this.textures.exists(key)) makeParmPlanet(this, key, L.R, { layer: n });
      if (this.planetImg) this.planetImg.setTexture(key);
      if (this.planetShade) { const sk = 'shade9_' + n; if (!this.textures.exists(sk)) makePlanetShade(this, sk, L.R, this.def.surface.rimLight, this.def.surface.dark); this.planetShade.setTexture(sk); }   // (sized for the new radius)
      for (const B of this.ppCity || []) B.im.destroy(); this.ppCity = [];
      for (const F of this.ppFire || []) [F.base, F.fl, F.gl].forEach(o => o.destroy()); this.ppFire = [];
      if (this.ppShip) { this.ppShip.destroy(); this.ppShip = null; } if (this.ppShip2) { this.ppShip2.destroy(); this.ppShip2 = null; } if (this.ppHaze) this.ppHaze.clear();
      for (const p of this.props || []) { p.spr.destroy(); if (p.halo) p.halo.destroy(); } this.props = [];
      const add = (tex, n2, sc, tint, h, depth) => { for (let i = 0; i < n2; i++) { const spr = this.add.image(0, 0, tex).setOrigin(0.5, 1).setDepth(depth || 2.5); if (tint) spr.setTint(tint); spr.bsx = spr.bsy = rnd(sc[0], sc[1]) * 1.35; if (Math.random() < 0.5) spr.setFlipX(true);
        let halo = null;   // (v3.221) the crystals glow, pulsing slowly, each in its own time (they were dead props)
        if (tex.startsWith('ppcrys') && Settings.lights && !(depth < 1)) { halo = this.add.image(0, 0, 'halo').setDepth((depth || 2.5) - 0.01).setTint(n === 3 ? 0xff8a3a : n === 1 ? 0xffd880 : 0x6ad8ff).setBlendMode(Phaser.BlendModes.ADD); halo.bsx = halo.bsy = spr.bsx * (spr.width / 128) * 2.4; halo.baseA = 0.5; halo.blink = 0; }
        this.props.push({ spr, halo, theta: wrap((i + rnd(0.1, 0.9)) * TAU / n2 + n * 0.37), h: h === undefined ? -2 : h, sway: -1, ph: rnd(0, 6) }); } };
      if (n === 1) { add('ppmine_prop', 7, [0.75, 0.95]); add('ppmine_cart', 4, [0.6, 0.75]); add('ppmine_wheel', 3, [0.8, 1], 0x9a8070, -6, 0.97); add('ppcrys2', 4, [0.45, 0.6]); add('pprubble', 4, [0.9, 1.2]); add('ppcolbroke', 3, [0.9, 1.1], 0x8a7a6a); }
      else if (n === 3) { add('ppcrys3', 3, [0.8, 1.1], 0xc06040); add('ppcrys1', 3, [1.2, 1.5], 0x8a3a20, -10, 0.97); add('pprubble', 3, [0.9, 1.1], 0xa06a4a); }
      else { add('ppcrys1', 6, [0.7, 1]); add('ppcrys3', 4, [0.6, 0.85]); add('ppcrys2', 6, [0.5, 0.7]); add('ppcrys1', 4, [1.4, 1.8], 0x3a86a8, -10, 0.97); add('ppcolbroke', 2, [0.8, 1], 0x7a9ab0); }
      for (const C of S.cracks) { const i = this.craters.indexOf(C.cr); if (i >= 0) this.craters.splice(i, 1); } S.cracks = [];
      const ng = [0, 3, 5, 4][n]; S.geysers = Array.from({ length: ng }, (_, i) => ({ theta: wrap(i * TAU / ng + 0.6), st: 'idle', t: 4 + i * 2.3 }));
      S.rasp.st = 'idle'; S.rasp.t = 10;
      this.ppDark.setVisible(true);
      const cv = Math.min(3, n); this.ppRings(n); this.ppCaveF.setTexture('ppring' + n + 'f').setVisible(true); this.ppCaveN.setTexture('ppring' + n + 'n').setVisible(true);
    }
  },
  // the wave gate (main.js updateWaves): before wave 2 and wave 3, the crust gives way first
  parmGate() {
    const S = this.pp; if (!S) return false;
    if (S.drop) return true;
    const next = this.waveIdx + 1;
    if ((next === 1 || next === 2 || next === 3) && S.layer < next) { this.ppStartDrop(next); return true; }
    return false;
  },
  // ================= (v3.202) THE COLLAPSE, REBUILT =================
  // He used to just sink through the floor and the planet swapped. Now each layer GIVES WAY:
  //  1. THE QUAKE (2.4s): cracks race out along the ground from under his feet and fork down into the cheese, the light of
  //     whatever's below (lamp-amber, crystal-blue, furnace-orange) blazing up through them in shafts; rubble rains.
  //  2. THE BREAK: the whole picture is photographed (renderer.snapshot, HUD hidden for that one frame) and cut into
  //     blocks. The next layer is built behind it. A white flash - and the blocks drop away, the ones under his feet
  //     first, then outward and upward (the city caves into the hole), each tumbling and falling off the screen.
  //  3. Through the hole: he's already falling into the new cavern behind them; he lands in a ring of dust.
  // (If the snapshot can't be had inside half a second, it swaps without the blocks.)
  ppStartDrop(n) {
    const S = this.pp, P = this.pl; S.drop = { to: n, st: 'quake', t: 0, at: P.theta };
    if (this.ppJobs) this.ppJobs.sort((x, y) => (y.tag === 'ring' + n) - (x.tag === 'ring' + n));   // (v3.216) its cave backdrops first, if they're not done yet
    this.time.delayedCall(140, () => this.ppJoin(n));   // (v3.213) and the rock between the two levels   // (v3.212) the next cavern's backdrop rings, built now while it rumbles
    Sound.sfx('alarm'); Sound.sfx('grind');
    S.rasp.st = 'idle'; S.rasp.t = 99;
    // the cracks: each a zig-zag along the ground away from him, forking downward
    const C = S.drop.cracks = [];
    // (v3.203: more of them, finer - a web of hairline cracks, not eight great gashes)
    for (let k = 0; k < 18; k++) { const dir = k % 2 ? 1 : -1, x0 = k < 6 ? 0 : dir * rnd(20, 200), pts = [[x0, 0]]; let x = x0, y = 0; const down = k % 3 !== 0;
      for (let q = 0; q < 10; q++) { x += dir * rnd(down ? 3 : 10, down ? 10 : 20); y = down ? y - rnd(6, 15) : -rnd(0, 6) * (q % 2); pts.push([x, y]); }
      C.push({ pts, delay: k * 0.09, thin: k >= 6 ? 0.55 : 1, col: [0, 0xffc060, 0x9af0ff, 0xff8a2a][Math.min(3, n)] }); }
    if (!this.ppQG || !this.ppQG.scene) { this.ppQG = this.add.graphics().setDepth(6.6); this.ppQA = this.add.graphics().setDepth(6.61).setBlendMode(Phaser.BlendModes.ADD); }
  },
  // (v3.208) THE BREAK, WITHOUT A JUMP. Frame-by-frame captures showed what was wrong: at the break the game switched
  // to the next layer's smaller planet, and everything from the old one (buildings, props, braziers, rubble, crumbs,
  // the moon) was put back by the NEW planet's size and centre - so in one frame they were flung sideways off the
  // screen or jumped. Now nothing is re-placed: every one of them keeps the exact spot it had on screen the frame
  // before, and moves on from THERE, in screen space:
  //   the view descends by F.cam pixels (on the fall's curve), so the old world slides up the screen - nearer things
  //   faster (par) - while each thing rumbles, sinks a little, drifts and tips its own way;
  //   the ground breaks into irregular chunks (ppBreak) that sag in the middle and fall away with him;
  //   the cracks stay drawn on the old ground for a moment and fade; the moon keeps the old planet's arc.
  // The fall's curve: e(u) = 0.12u + 0.88u^3 - moving (just) from the first frame, then running away.
  ppFallE(u) { return 0.12 * u + 0.88 * u * u * u; },
  // (v3.209) from the first rumble he's HELD: no walking or jumping (moving off the spot is what broke things), though
  // if he was in the air he drops back to the ground; and after the landing he's dazed for a moment - stuck, wobbling
  parmDropPlayer(dt) {
    const P = this.pl, D = this.pp.drop; P.vx = 0; P.invuln = Math.max(P.invuln, 0.5);
    if (D && D.st === 'quake' && P.h > 0) { P.vh = (P.vh || 0) - 1400 * dt; P.h = Math.max(0, P.h + P.vh * dt); if (P.h <= 0) P.vh = 0; }
    if (!D && P.stunT > 0) { P.stunT -= dt; P.h = 0; P.vh = 0; if (P.stunT <= 0) P.stunT = 0; }
  },
  ppDropSwap() {
    this.ppDrain('ring' + this.pp.drop.to); this.ppDrain('join');   // (v3.216: normally long finished - the shake lasts 2.4s)
    const S = this.pp, D = S.drop, P = this.pl, z = this.zoom, DROP = 300, fallers = [],   // (v3.209: the next level is RIGHT UNDER the old floor - its roof 64 below his feet - so it's what's revealed as the floor breaks up)
           from = S.layer, W = this.scale.width, H = this.scale.height;
    if (from > 0) {   // the old cavern's backdrop: frozen copies, slid up out of view as the view goes down
      const og = this.add.graphics().setDepth(0.47).setScrollFactor(0), GR = [null, [[8, 26, 32], [44, 104, 104]], [[6, 8, 26], [20, 86, 110]], [[24, 4, 2], [226, 96, 26]]][Math.min(3, from)], gy = this.groundY + 40;
      for (let i = 0; i < 16; i++) { const u = Math.min(1, (H * (i + 0.5) / 16) / gy), q = u * u; og.fillStyle(Phaser.Display.Color.GetColor(Math.round(GR[0][0] + (GR[1][0] - GR[0][0]) * q), Math.round(GR[0][1] + (GR[1][1] - GR[0][1]) * q), Math.round(GR[0][2] + (GR[1][2] - GR[0][2]) * q)), 1).fillRect(0, Math.floor(H * i / 16), W, Math.ceil(H / 16) + 1); }
      const cp = (T, d) => this.add.image(T.x, T.y, T.texture.key).setScale(T.scaleX, T.scaleY).setRotation(T.rotation).setDepth(d).setTint(T.tintTopLeft);
      S.oldBg = [og, cp(this.ppCaveF, 0.48), cp(this.ppCaveN, 0.49)]; S.oldBg.forEach(o => { o.y0 = o.y; o.par = o === og ? 0 : 1; });
    }
    for (const e of this.enemies) if (e.type !== 'boss') { e.quietKill = true; e.hp = 0; }
    // take something off the old layer, exactly where it is on screen now
    const take = (im, par, seed, life) => {
      if (!im || !im.scene) return null;
      if (!im.visible || im.x < -300 || im.x > W + 300 || im.y < -300 || im.y > H + 400) { im.destroy(); return null; }
      im.setDepth(2.86 + Math.min(1, Math.max(0, im.depth / 10)) * 0.009);   // (v3.210) IN FRONT of the next level's cave, roof and ground (and behind the breaking floor): you see them sink over it, keeping their order among themselves
      const q = seed || { rv: rnd(0.04, 0.14) * (Math.random() < 0.5 ? -1 : 1), drift: rnd(-14, 14), delay: rnd(0, 0.2), sink: rnd(8, 24) };
      fallers.push({ im, x0: im.x, y0: im.y, r0: im.rotation, par, rv: q.rv, drift: q.drift, delay: q.delay, sink: q.sink, life, life0: life, a0: im.alpha }); return q;
    };
    for (const B of this.ppCity || []) take(B.im, B.wall ? 0.72 : 0.82); this.ppCity = [];
    for (const p of this.props || []) { if (p.halo) p.halo.destroy(); take(p.spr, 1); } this.props = [];
    for (const F of this.ppFire || []) { const q = take(F.base, 1); if (q) { take(F.fl, 1, q); take(F.gl, 1, q); } else { F.fl.destroy(); F.gl.destroy(); } } this.ppFire = [];
    for (const p of this.parts || []) if (p.spr) take(p.spr, 1, { rv: rnd(-0.5, 0.5), drift: rnd(-30, 30), delay: 0, sink: rnd(40, 120) }, p.stay ? undefined : Math.max(0.15, p.life || 0.3)); this.parts = [];   // the rubble and the crumbs in the air
    const ships = [this.ppShip, this.ppShip2].filter(o => o); ships.forEach(o => { o.y0 = o.y; o.setDepth(o === this.ppShip ? 2.856 : 2.854); }); this.ppShip = this.ppShip2 = null;
    // (v3.208) copies of what's drawn ON or OVER the old planet, so none of it blinks out at the break: its rim of light
    // and the dark foreground ruins (the city), the cave roof with its drips and the lamps' glow (a cavern) - they ride
    // up with the old world and fade as it breaks apart
    const ghosts = [], DF = this.depthFx;
    const cloneIm = (o, par, fade) => { if (!o || !o.visible || !o.scene) return; const c = this.add.image(o.x, o.y, o.texture.key, o.frame.name).setOrigin(o.originX, o.originY).setScale(o.scaleX, o.scaleY).setRotation(o.rotation).setDepth(o.depth).setAlpha(o.alpha).setBlendMode(o.blendMode).setScrollFactor(o.scrollFactorX); ghosts.push({ o: c, y0: c.y, a0: c.alpha, par, fade }); };
    const cloneG = (o, par, fade) => { if (!o || !o.visible || !o.scene || !o.commandBuffer.length) return; const c = this.add.graphics().setDepth(Math.max(o.depth, 2.858)).setBlendMode(o.blendMode).setScrollFactor(o.scrollFactorX); c.commandBuffer = o.commandBuffer.slice(); ghosts.push({ o: c, y0: 0, a0: 1, par, fade }); };
    if (DF) { cloneIm(DF.rim, 1, 0.3); cloneIm(DF.fg, 1.25, 0.9); }
    cloneG(this.ppRoof, 1, 0.9); cloneG(this.ppShaft, 1, 0.5);
    // the old planet's geometry, for the things still drawn on it (the cracks, the moon, the far skyline)
    const old = { cx: this.cx, cy: this.cy, Rz: R * z, R0: R, vt: this.viewT(), line: this.screenPos(P.theta, 0).y };
    this.ppApplyLayer(D.to);
    S.fall = { t: 0, T: 1.8, fallers, ghosts, DROP, drop: DROP * z, from, ships, cx0: old.cx, cy0: old.cy, Rz0: old.Rz, R0: old.R0, vt0: old.vt, cam: 0, pan: 0, PAN: H * 1.75,   /* (v3.211: far enough that everything's gone off the top BEFORE he lands, not vanishing on the landing) */ line0: old.line, cracks: D.cracks, at: D.at };
    // (v3.209) THE REVEAL: the next level is only shown BELOW the old floor's line (which rides up the screen with the old
    // world). Its cave backdrop, roof and the light through it are masked to that; the rock between the two levels is the
    // roof slab, drawn deep while falling, so what's under the crumbling floor is solid rock and the cavern - never sky.
    { const mg = this.make.graphics({ add: false }), mk = mg.createGeometryMask(); S.fall.maskG = mg; S.fall.masked = [this.ppDark, this.ppCaveF, this.ppCaveN, this.ppRoof, this.ppShaft, S.join ? this.ppJoinIm : null, S.join ? this.ppJoinTop : null].filter(o => o); S.fall.masked.forEach(o => o.setMask(mk)); }
    this.camSlide = S.fall.drop; P.sink = 0; P.h = DROP; P.vh = 0; P.pitFall = 0; P.vx = 0;
    this.cy = this.groundY + R * z + this.camSlide;
    for (const o of [this.ppDark, this.ppCaveF, this.ppCaveN, this.ppRoof]) if (o) o.setAlpha(1);
    if (S.join) { this.ppRoof.setAlpha(0); this.ppJoinIm.setAlpha(1); }   // (v3.213) the roof comes in as the join goes, at the landing
    D.st = 'plunge'; D.t = 0;
    Sound.sfx('grind'); Sound.sfx('crash'); buzz([40, 30, 40]);
  },
  ppFallUpdate(dt) {
    const S = this.pp, F = S.fall, P = this.pl, D = S.drop; if (!F) return; F.t += dt;
    const u = Math.min(1, F.t / F.T), e = this.ppFallE(u), live = D && D.st === 'plunge', z = this.zoom;
    F.cam = F.drop * e; F.pan = F.PAN * e;
    F.line = F.line0 - F.pan;   // the old floor's line on screen: the next level shows below it
    if (F.maskG) F.maskG.clear().fillStyle(0xffffff, 1).fillCircle(F.cx0, F.cy0 - F.pan, F.Rz0 - 2 * this.zoom).fillRect(-60, F.cy0 - F.pan, this.scale.width + 120, this.scale.height * 4);   // (the inside of the OLD planet - the edge follows its curve - and everything below it: v3.211, or as it rushed off the top the sky showed through round the new ground)
    if (live) {
      this.camSlide = F.drop - F.cam;
      P.h = Math.max(0, F.DROP * (1 - e) - 40 * Math.sin(Math.PI * Math.pow(u, 0.7)) * (1 - u * u * u)); P.vh = 0;   // he drops with the ground; the view catches him up by the landing
      if (Math.random() < dt * (4 + 30 * u)) this.cameras.main.shake(100, 0.003 + 0.016 * u * u);
      if (Math.random() < dt * (1 + 5 * u)) Sound.sfx(Math.random() < 0.5 ? 'clunk' : 'grind');
      if (u >= 1) { this.camSlide = 0; P.h = 0; D.st = 'land'; D.t = 0; Sound.sfx('boom'); Sound.sfx('whoosh'); buzz([80, 40, 160]); }
    }
    for (const o of F.ships) { o.y = o.y0 - F.pan * (o.alpha < 0.9 ? 0.3 : 0.5); if (u >= 1) o.destroy(); } if (u >= 1) F.ships = [];
    for (const G of F.ghosts) { if (!G.o) continue; G.o.y = G.y0 - F.pan * G.par; G.o.setAlpha(G.a0 * Math.max(0, 1 - u / G.fade)); if (u >= 1 || u >= G.fade) { G.o.destroy(); G.o = null; } }
    for (const f of F.fallers) {
      if (!f.im) continue;
      const lag = Math.max(0, Math.min(1, (u - f.delay) / (1 - f.delay))), jit = (1 - u) * Math.min(1, F.t * 5) * 1.8;
      f.im.setPosition(f.x0 + f.drift * lag + rnd(-1, 1) * jit, f.y0 - F.pan * f.par + f.sink * lag * lag + rnd(-1, 1) * jit).setRotation(f.r0 + f.rv * lag);
      if (f.life !== undefined) { f.life -= dt; f.im.setAlpha(f.a0 * Math.max(0, f.life / f.life0)); }
      if (u >= 1 || (f.life !== undefined && f.life <= 0)) { f.im.destroy(); f.im = null; }
    }
    // the cracks: still drawn on the OLD ground for a moment, riding up with it, fading
    { const g = this.ppQG, ga = this.ppQA; if (g) { g.clear(); ga.clear(); }
      const fa = 1 - F.t / 0.35;
      if (g && fa > 0 && F.cracks) {
        const op = q => { const d = angDiff(wrap(F.at + q[0] / F.R0), F.vt0), r = (F.R0 + q[1]) * z; return { x: F.cx0 + r * Math.sin(d), y: F.cy0 - r * Math.cos(d) - F.pan }; };
        for (const C of F.cracks) for (let q = 1; q < C.pts.length; q++) { const a = op(C.pts[q - 1]), b = op(C.pts[q]), w = 3.4 * z * C.thin * (1 - q / C.pts.length * 0.5);
          g.lineStyle(w + 1.6 * z, 0x1a0c04, fa).lineBetween(a.x, a.y, b.x, b.y); ga.lineStyle(w, C.col, fa).lineBetween(a.x, a.y, b.x, b.y); }
      } }
    if (S.oldBg) for (const o of S.oldBg) o.y = o.y0 - F.pan * (o.par ? 1 : 0.4);
    if (u >= 1 && S.oldBg) { S.oldBg.forEach(o => o.destroy()); S.oldBg = null; }
    if (S.join) { const xf = Math.max(0, Math.min(1, (u - 0.8) / 0.2)); this.ppJoinIm.setAlpha(1 - xf); this.ppRoof.setAlpha(xf); }   // (v3.213) cross-fade to the cavern's own roof and air as he lands
    if (S.join) this.ppJoinTop.setVisible(u < 1).setPosition(F.cx0, F.cy0 - F.pan).setScale(2 * z).setRotation(S.join.rot);   // rides up with the old world
    if (u >= 1) { this.ppJoinIm.setVisible(false).setAlpha(1); this.ppJoinTop.setVisible(false); this.ppRoof.setAlpha(1); S.join = null; this.camSlide = 0; if (F.masked) F.masked.forEach(o => o.clearMask()); if (F.maskG) F.maskG.destroy(); S.fall = null; }
  },
  // (v3.208) THE GROUND BREAKS INTO CHUNKS, cut from the planet's own texture (no photograph). The grid is jittered -
  // every corner nudged at random, shared by the four chunks that meet there - so they're irregular lumps that still
  // fit together exactly, and some are split corner to corner into wedges. All of them go into ONE texture, each laid
  // where its piece of the planet already is on screen, so at the break nothing on screen changes. Then ppShardsUpdate.
  ppBreak() {
    const S = this.pp, PI = this.planetImg, W = this.scale.width, H = this.scale.height;
    if (PI && PI.visible) {
      const src = PI.frame.source.image, fr = PI.frame, tw = PI.width,   // (the planet's picture can sit inside a bigger shared canvas: cut from ITS area, cutX/cutY)
            th = PI.height, ps = PI.scaleX, rot = PI.rotation, cr = Math.cos(rot), sr = Math.sin(rot);
      const g = Math.max(6, Math.round((W / 11) / ps)), toScr = (tx, ty) => { const dx = (tx - tw / 2) * ps, dy = (ty - th / 2) * ps; return [PI.x + dx * cr - dy * sr, PI.y + dx * sr + dy * cr]; };
      const nx = Math.ceil(tw / g), ny = Math.ceil(th / g), J = [];
      for (let j = 0; j <= ny; j++) { J.push([]); for (let i = 0; i <= nx; i++) { const edge = i === 0 || j === 0 || i === nx || j === ny; J[j].push([Math.min(tw, i * g) + (edge ? 0 : rnd(-0.38, 0.38) * g), Math.min(th, j * g) + (edge ? 0 : rnd(-0.38, 0.38) * g)]); } }
      const polys = [];
      for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) {
        const q = [J[j][i], J[j][i + 1], J[j + 1][i + 1], J[j + 1][i]], cx = (q[0][0] + q[2][0]) / 2, cy = (q[0][1] + q[2][1]) / 2;
        if (Math.hypot(cx - tw / 2, cy - th / 2) > tw / 2 + g * 0.5) continue;
        const [sx, sy] = toScr(cx, cy); if (sx < -g * ps || sx > W + g * ps || sy < -g * ps || sy > H + g * ps) continue;
        if (Math.random() < 0.4) { const fl = Math.random() < 0.5; polys.push(fl ? [q[0], q[1], q[2]] : [q[0], q[1], q[3]]); polys.push(fl ? [q[0], q[2], q[3]] : [q[1], q[2], q[3]]); } else polys.push(q);
      }
      // pack them into one canvas, shelf by shelf
      const boxes = polys.map(pg => { const xs = pg.map(p => p[0]), ys = pg.map(p => p[1]), bx = Math.floor(Math.min(...xs)), by = Math.floor(Math.min(...ys)); return { pg, bx, by, bw: Math.ceil(Math.max(...xs)) - bx + 1, bh: Math.ceil(Math.max(...ys)) - by + 1 }; });
      const DF = this.depthFx, shades = [this.planetShade, DF && DF.shade].filter(o => o && o.visible && o.blendMode === 0).map(o => ({ src: o.frame.source.image, fr: o.frame, a: o.alpha, sz: o.displayWidth / ps }));
      const CW = 1024; let ax = 0, ay = 0, rowH = 0;
      for (const B of boxes) { if (ax + B.bw > CW) { ax = 0; ay += rowH + 1; rowH = 0; } B.ax = ax; B.ay = ay; ax += B.bw + 1; rowH = Math.max(rowH, B.bh); }
      const key = 'ppchunks' + (S.chunkN = (S.chunkN || 0) + 1), tex = this.textures.createCanvas(key, CW, Math.max(1, ay + rowH + 1)), ctx = tex.getContext();
      ctx.imageSmoothingEnabled = false;
      boxes.forEach((B, n) => { ctx.save(); ctx.beginPath(); B.pg.forEach((p, k) => { const x = B.ax + p[0] - B.bx, y = B.ay + p[1] - B.by; if (k) ctx.lineTo(x, y); else ctx.moveTo(x, y); }); ctx.closePath(); ctx.clip();
        ctx.drawImage(src, fr.cutX + B.bx, fr.cutY + B.by, B.bw, B.bh, B.ax, B.ay, B.bw, B.bh);
        // (v3.208) the planet's SHADING baked into each chunk - it's an overlay fixed to the screen, not the planet, so it's laid in counter-rotated - or the ground went a shade lighter the moment it broke
        for (const L of shades) { ctx.save(); ctx.translate(B.ax - B.bx + tw / 2, B.ay - B.by + th / 2); ctx.rotate(-rot); ctx.globalAlpha = L.a; ctx.drawImage(L.src, L.fr.cutX, L.fr.cutY, L.fr.cutWidth, L.fr.cutHeight, -L.sz / 2, -L.sz / 2, L.sz, L.sz); ctx.restore(); }
        ctx.restore(); tex.add('c' + n, 0, B.ax, B.ay, B.bw, B.bh); });
      tex.refresh();
      const pc = this.screenPos(this.pl.theta, 0), tiles = [], CD = ctx.getImageData(0, 0, tex.width, tex.height).data;
      boxes.forEach((B, n) => {
        const cx = B.pg.reduce((a, p) => a + p[0], 0) / B.pg.length, cy = B.pg.reduce((a, p) => a + p[1], 0) / B.pg.length, [x, y] = toScr(cx, cy);
        const im = this.add.image(x, y, key, 'c' + n).setOrigin((cx - B.bx) / B.bw, (cy - B.by) / B.bh).setScale(ps).setRotation(rot).setDepth(2.88);
        const d = Math.hypot(x - pc.x, (y - pc.y) * 0.7), sd = Math.sign(x - pc.x) || 1;
        // (v3.215) each one crumbles to dust at its own, wildly different moment as it falls - so the screen clears as we drop.
        // Its dust takes its colours (read from the chunk itself)
        const fr = tex.get('c' + n), cols = [];
        for (const [fx, fy] of [[0.5, 0.5], [0.3, 0.4], [0.7, 0.6], [0.5, 0.25], [0.45, 0.75]]) { const sx = Math.floor(fr.cutX + fr.cutWidth * fx), sy = Math.floor(fr.cutY + fr.cutHeight * fy), si = (sy * tex.width + sx) * 4;
          if (CD[si + 3] > 128) cols.push((CD[si] << 16) | (CD[si + 1] << 8) | CD[si + 2]); }
        if (!cols.length) cols.push(0x8a7040);
        tiles.push({ im, x, y, rot, in: -(x - pc.x) * rnd(0.2, 0.45), fall: rnd(1.0, 1.45), rv: -sd * rnd(0.4, 1.4), delay: Math.min(0.4, d / 1600) + rnd(0, 0.06),
          dis: 0.08 + Math.pow(Math.random(), 1.25) * 0.86, cols, ps0: ps, sz: Math.max(fr.cutWidth, fr.cutHeight) * ps });
      });
      S.shards = { tiles, key, dust: [], dg: this.add.graphics().setDepth(2.885), lastT: 0 };
    }
    this.ppDropSwap();
  },
  // the chunks: they sag in the middle first and come apart - folding in, tipping, falling with him and away below
  // (each on the fall's curve, the ones further out starting later, so they ride up with the old world a little first)
  ppShardsUpdate() {
    const S = this.pp, Q = S.shards, F = S.fall; if (!Q) return;
    const u = F ? Math.min(1, F.t / F.T) : 1, pan = F ? F.pan : 0, Hs = this.scale.height;
    const ft = F ? F.t : 99, dt = Math.max(0, Math.min(0.05, ft - Q.lastT)); Q.lastT = ft;
    for (const T of Q.tiles) {
      if (T.gone) continue;
      const lag = Math.max(0, Math.min(1, (u - T.delay) / (1 - T.delay))), eL = this.ppFallE(lag), jit = (1 - Math.min(1, lag * 3)) * Math.min(1, (F ? F.t : 1) * 4) * 1.2;
      const x = T.x + T.in * eL + rnd(-1, 1) * jit, y = T.y - pan * (1 - eL) + Hs * 0.95 * T.fall * eL + rnd(-1, 1) * jit;
      let sc = 1, al = Math.max(0, Math.min(1, (1 - u) / 0.12));
      if (u >= T.dis) {                                    // crumbling: it shrinks away in chunky steps as it sheds its dust
        const c = Math.min(1, (u - T.dis) / 0.08); sc = Math.max(0, 1 - Math.ceil(c * 4) / 4); al *= sc > 0 ? 1 : 0;
        const want = Math.ceil(c * 4), vy = Hs * 0.95 * T.fall * 1.6 * (1 - lag) * 0.6;
        while ((T.shed || 0) < want) { T.shed = (T.shed || 0) + 1;                       // a puff of dust at each step
          const n = Math.max(3, Math.min(10, Math.round(T.sz / 9)));
          for (let k = 0; k < n; k++) { const a = Math.random() * Math.PI * 2, rr = Math.random() * T.sz * 0.4 * (1 - (T.shed - 1) / 4);
            Q.dust.push({ x: x + Math.cos(a) * rr, y: y + Math.sin(a) * rr, vx: Math.cos(a) * rnd(20, 90), vy: vy * rnd(0.3, 0.8) + rnd(-60, 10), s: rnd(1.5, 3.6) * this.zoom, t: rnd(0.4, 0.9), col: T.cols[Math.floor(Math.random() * T.cols.length)] }); } }
        if (c >= 1) { T.gone = true; T.im.setVisible(false); continue; }
      }
      T.im.setPosition(x, y).setRotation(T.rot + T.rv * eL).setScale(T.ps0 * sc).setAlpha(al);
    }
    const dg = Q.dg; dg.clear();
    for (const q of Q.dust) { q.t -= dt; q.x += q.vx * dt; q.y += q.vy * dt; q.vy += 260 * dt; q.vx *= 1 - dt * 2;
      if (q.t > 0) { const sz = q.s * Math.min(1, q.t / 0.3); dg.fillStyle(q.col, Math.min(1, q.t / 0.25)).fillRect(Math.round(q.x - sz / 2), Math.round(q.y - sz / 2), sz, sz); } }
    Q.dust = Q.dust.filter(q => q.t > 0);
    if (u >= 1) { for (const T of Q.tiles) T.im.destroy(); Q.dg.destroy(); if (this.textures.exists(Q.key)) this.textures.remove(Q.key); S.shards = null; }
  },
  ppDropUpdate(dt) {
    const S = this.pp, D = S.drop, P = this.pl; if (!D) return; D.t += dt;
    if (D.st === 'quake') {
      const QT = 2.4, k = Math.min(1, D.t / QT), z = this.zoom, t = this.t;
      if (Math.random() < dt * (4 + 12 * k)) this.cameras.main.shake(120, 0.004 + 0.014 * k);
      if (Math.random() < dt * (3 + 8 * k)) { const th = wrap(P.theta + rnd(-1, 1) * this.visHalf), im = this.add.image(0, 0, ['pp_column', 'pp_head', 'pp_dome', 'db_rock', 'pprubble'][Math.floor(Math.random() * 5)]).setDepth(6.5); im.bsx = im.bsy = rnd(0.8, 1.6);
        this.parts.push({ theta: th, h: rnd(380, 520), vt: rnd(-30, 30), vh: rnd(-200, -60), life: 3, stay: true, spr: im, rot: rnd(0, 6), rv: rnd(-4, 4) }); }
      if (Math.random() < dt * (6 + 14 * k)) { const th = wrap(D.at + rnd(-1, 1) * (0.1 + k * 0.5)); this.burst(th, 2, 'crumb', 6, 0.9); }
      if (Math.random() < dt * 2.5) Sound.sfx(Math.random() < 0.5 ? 'crash' : 'grind');
      for (const B of this.ppCity || []) { B.h -= dt * 22 * k; B.im.setRotation((B.im.rotation || 0) + dt * 0.04 * (B.theta % 1 < 0.5 ? 1 : -1)); }
      // the cracks
      const g = this.ppQG, ga = this.ppQA; g.clear(); ga.clear();
      for (const C of D.cracks) {
        const u = Math.max(0, Math.min(1, (D.t - C.delay) / (QT * 0.6))), nseg = u * (C.pts.length - 1); if (nseg <= 0) continue;
        const P2 = q => this.screenPos(wrap(D.at + q[0] / R), q[1]);
        for (let q = 0; q < Math.ceil(nseg); q++) {
          const f = Math.min(1, nseg - q), a = C.pts[q], b = [a[0] + (C.pts[q + 1][0] - a[0]) * f, a[1] + (C.pts[q + 1][1] - a[1]) * f], pa = P2(a), pb = P2(b), wdt = (1 + 2.4 * k) * z * C.thin * (1 - q / C.pts.length * 0.5);
          g.lineStyle(wdt + 1.6 * z, 0x1a0c04, 1).lineBetween(pa.x, pa.y, pb.x, pb.y);
          ga.lineStyle(wdt, C.col, 0.55 + 0.45 * Math.sin(t * 22 + q)).lineBetween(pa.x, pa.y, pb.x, pb.y);
          if (C.thin === 1 && a[1] > -12 && q % 2 === 0 && k > 0.3) {                                          // a shaft of the light below, blazing up out of the crack
            const top = this.screenPos(wrap(D.at + a[0] / R), 40 + 90 * k * (0.6 + 0.4 * Math.sin(t * 9 + q * 2))), hw = (3 + 5 * k) * z;
            ga.fillStyle(C.col, 0.10 + 0.14 * k).fillTriangle(pa.x - hw, pa.y, pa.x + hw, pa.y, top.x, top.y);
          }
        }
      }
      if (D.t > QT && P.h <= 0.5) this.ppBreak();                                               // it goes
    } else if (D.st === 'land') {
      if (P.h <= 0.5 || D.t > 4) {
        this.cameras.main.shake(420, 0.024); Sound.sfx('crash'); buzz([40, 20, 60]);
        this.burst(P.theta, 4, 'crumb', 12, 1.2);
        for (const sd of [-1, 1]) for (let q = 3; q <= 6; q++)   // (v3.216: rolling out from either side of him, not over him - it hid the daze)
          this.burst(wrap(P.theta + sd * q * 16 / R), 3, this.textures.exists('puff') ? 'puff' : 'crumb', 3, 0.5 + q * 0.1);   // a ring of dust rolling out both ways
        P.stunT = 1.5; this.burst(P.theta, 70, 'spark', 6, 0.5);   // (v3.209) dazed
        S.drop = null; this.nextWave();
      }
    }
  },
  parmUpdate(dt, bossUp) {
    if (this.blimpUpdate) this.blimpUpdate(dt);
    this.ppRunJobs(5);
    const S = this.pp, P = this.pl; if (!S || this.state !== 'play') return;
    if (S.drop) this.ppDropUpdate(dt);
    if (S.shards) this.ppShardsUpdate();
    if (S.fall) this.ppFallUpdate(dt);
    // ---- (v2.90) molten-cheese geysers down in the mines and the core: bubbling... then a scalding column
    // (v3.212) and redrawn: a vent mound that's always there, a swelling bubbling warning, a wobbling column that rises
    // fast, throws droplets off a splash crown, and collapses back down at the end (it used to just switch off)
    for (const G of S.geysers) {
      G.t -= dt;
      if (G.st === 'idle' && G.t <= 0) { G.st = 'warn'; G.t = 1.3; if (inView0(this, G.theta)) Sound.sfx('hiss'); }
      else if (G.st === 'warn') { if (G.t <= 0) { G.st = 'blow'; G.t = 1.6; if (inView0(this, G.theta)) { Sound.sfx('boom'); this.cameras.main.shake(150, 0.006); } } }
      else if (G.st === 'blow') {
        const up = Math.min(1, (1.6 - G.t) / 0.18), down = Math.min(1, G.t / 0.3); G.hT = 230 * (1 - Math.pow(1 - up, 3)) * down;
        if (inView0(this, G.theta) && Math.random() < dt * 26 && G.hT > 60) { const im = this.add.image(0, 0, 'spark').setDepth(6.7).setTint(Math.random() < 0.5 ? 0xffb52a : 0xfff0a0); im.bsx = im.bsy = rnd(1.2, 2.4); this.parts.push({ theta: wrap(G.theta + rnd(-10, 10) / R), h: G.hT - 6, vt: rnd(-150, 150), vh: rnd(80, 260), life: rnd(0.7, 1.1), spr: im }); }
        if (Math.abs(angDiff(P.theta, G.theta)) * R < 22 && P.h < G.hT && P.invuln <= 0 && !S.drop) { this.hurt(); this.popup(P.theta, P.h + 60, 'SCALDED!', '#ffb52a'); P.vh = 380; P.vx = (Math.sign(angDiff(P.theta, G.theta)) || 1) * 300; }
        for (const e of this.enemies) if (e.type !== 'boss' && e.hp > 0 && Math.abs(angDiff(e.theta, G.theta)) * R < 22 && e.h < G.hT) { e.hp = 0; this.addScore(100); }
        if (G.t <= 0) { G.st = 'idle'; G.t = rnd(4, 7); G.hT = 0; }
      }
    }
    // ---- (v2.91) the slugs' burning trails, the golems' shockwaves
    for (const T of S.trails) { T.t -= dt; if (T.t > 0.5 && Math.abs(angDiff(P.theta, T.theta)) * R < 14 && P.h < 4 && P.invuln <= 0) { this.hurt(); this.popup(P.theta, P.h + 60, 'HOT HOT HOT!', '#ffb52a'); P.vh = 300; } }
    S.trails = S.trails.filter(T => T.t > 0);
    for (const Wv of S.gwaves) { const v = 320 * dt; Wv.run += v; Wv.theta = wrap(Wv.theta + Wv.dir * v / R);
      if (!Wv.hit && Math.abs(angDiff(P.theta, Wv.theta)) * R < 18 && P.h < 14 && P.invuln <= 0) { Wv.hit = true; this.hurt(); P.vh = 420; this.popup(P.theta, P.h + 60, 'SHOCKWAVE!', '#9fd8ff'); }
      if (Math.random() < dt * 30 && inView0(this, Wv.theta)) this.burst(Wv.theta, 2, 'spark', 1, 0.6); }
    S.gwaves = S.gwaves.filter(Wv => Wv.run < 340);
    // ---- THE ROYAL RASP
    const RS = S.rasp; RS.t -= dt;
    if (RS.st === 'idle' && RS.t <= 0 && !bossUp && !S.drop && R > S.rmin + 2) {
      RS.st = 'warn'; RS.t = 2.6; RS.dir = Math.random() < 0.5 ? 1 : -1; RS.kind = RS.passes % 3 === 2 ? 'high' : (Math.random() < 0.6 ? 'low' : 'high'); RS.hitDone = false;
      Sound.sfx('alarm'); this.banner(RS.kind === 'low' ? 'JUMP!' : 'DUCK!');
    } else if (RS.st === 'warn') {
      if (Math.floor(RS.t * 4) !== Math.floor((RS.t + dt) * 4)) Sound.sfx('blip');
      if (RS.t <= 0) { RS.st = 'pass'; RS.theta = wrap(P.theta - RS.dir * (this.visHalf + 0.9)); RS.run = 0; Sound.sfx('grind'); Sound.sfx('crash'); }
    } else if (RS.st === 'pass') {
      // (v2.85) it rumbles in at a steady 470 px/s near Chris (it was 820 - too fast to react to), and only speeds up
      // round the back of the planet where you can't see it
      const dist = Math.abs(angDiff(P.theta, RS.theta)) * R, ahead = angDiff(P.theta, RS.theta) * RS.dir > 0;
      const sp = (dist < 900 || ahead ? 470 : 1100) / R; RS.theta = wrap(RS.theta + RS.dir * sp * dt); RS.run += sp * dt;
      // (v3.212: no shavings - the curls of Parmesan it threw off and left lying about are gone; the freshly grated strip of ground stays)
      if ((RS.shT = (RS.shT || 0) - dt) <= 0) { RS.shT = 0.03; S.scars = S.scars || []; S.scars.push({ theta: wrap(RS.theta + RS.dir * 150 / R * 0.9), t: 4 }); }
      R = Math.max(S.rmin, R - 30 * (sp * dt) / TAU);                   // (v2.90) every lap grates ~30 units off this layer
      const near = Math.abs(angDiff(P.theta, RS.theta)) * R;
      if (near < 500 && Math.random() < dt * 12) { this.cameras.main.shake(60, 0.006); if (Math.random() < 0.3) Sound.sfx('grind'); }
      const [h0, h1] = RS.kind === 'low' ? [0, 36] : [24, 118];
      if (!RS.hitDone && near < 150) {
        const top = P.h + (P.duck ? 19 : 34), bot = P.h + (P.duck ? 1 : 10);
        if (bot < h1 && top > h0 && P.invuln <= 0) { RS.hitDone = true; this.hurt(); this.popup(P.theta, P.h + 70, 'GRATED!', '#ffd23f'); P.vh = 300; }
      }
      // (v2.92) it's the Empire's own machine: the rats know the drill and hop it (or flatten under it) - it doesn't clear your waves for you
      for (const e of this.enemies) if (e.type !== 'boss' && !e.phased && e.hp > 0 && Math.abs(angDiff(e.theta, RS.theta)) * R < 220 && !e.raspDodge) {
        e.raspDodge = 0.8; if (RS.kind === 'low' && e.h <= 1 && e.type !== 'ppcart') e.vh = 420;
      }
      for (const e of this.enemies) if (e.raspDodge) { e.raspDodge -= dt; if (e.raspDodge <= 0) e.raspDodge = 0; }
      if (RS.run >= TAU && Math.abs(angDiff(P.theta, RS.theta)) > this.visHalf + 150 / R + 0.15) { RS.st = 'idle'; RS.t = rnd(11, 15); RS.passes++; }   // (v3.212: only once it's out of sight - it used to vanish on the spot)
    }
    if (S.scars) { for (const q of S.scars) q.t -= dt; S.scars = S.scars.filter(q => q.t > 0); }
    // ---- the ground cracks... then falls away into a chasm
    S.crackT -= dt;
    const open = S.cracks.filter(c => c.st !== 'gone').length;
    if (S.crackT <= 0 && open < (S.layer ? 3 : 2) && !bossUp && !S.drop) {
      S.crackT = rnd(5.5, 9);
      const th = wrap(P.theta + (P.facing || 1) * rnd(0.12, 0.45) + rnd(-0.08, 0.08));
      if (!this.craters.some(c => Math.abs(angDiff(c.theta, th)) < 0.2) && !S.cracks.some(c => c.st !== 'gone' && Math.abs(angDiff(c.theta, th)) < 0.25)) {
        S.cracks.push({ theta: th, half: 36 / R, st: 'crack', t: 1.7 }); Sound.sfx('clunk'); Sound.sfx('grind');
      }
    }
    // (v3.212) the holes OPEN (the edges fall away, widening over a beat) and CLOSE again (crumbling shut) instead of
    // popping in and out; and about one in three is a CREEPER - once it's open it slides along the ground after him,
    // a scorched crack trailing behind it, slower than he runs (you can always get away from it, but not stand still)
    for (const C of S.cracks) {
      C.t -= dt;
      if (C.st === 'crack' && C.t <= 0) {
        C.st = 'open'; C.t = rnd(10, 13); C.ot = 0; C.full = C.half; C.creep = C.creep !== undefined ? C.creep : Math.random() < 0.36;
        C.cr = { theta: C.theta, half: C.half * 0.2, kind: 'pit', pp: true }; this.craters.push(C.cr);
        this.burst(C.theta, 6, 'crumb', 22, 1.4); this.bang(C.theta, 4, 26); this.cameras.main.shake(220, 0.012); Sound.sfx('crash'); buzz([40, 20, 60]);
        for (let k = 0; k < 6; k++) { const im = this.add.image(0, 0, 'db_rock').setDepth(6).setTint(0xc8b080); im.bsx = im.bsy = rnd(0.8, 1.6); this.parts.push({ theta: wrap(C.theta + rnd(-1, 1) * C.half), h: 2, vt: rnd(-40, 40), vh: rnd(-260, -80), life: 0.8, spr: im }); }
      } else if (C.st === 'open') {
        C.ot += dt; const k = Math.min(1, C.ot / 0.45); C.cr.half = C.full * (0.2 + 0.8 * (1 - Math.pow(1 - k, 3)));
        if (C.creep && k >= 1 && !S.drop) {                         // the creeper: after him, steadily
          const d = angDiff(P.theta, C.theta), dist = Math.abs(d) * R;
          if (dist < 520 && dist > 6) { const mv = Math.sign(d) * Math.min(dist, 34 * dt) / R; C.theta = wrap(C.theta + mv); C.cr.theta = C.theta;
            if ((C.trT = (C.trT || 0) - dt) <= 0) { C.trT = 0.09; (S.ctrail = S.ctrail || []).push({ theta: wrap(C.theta - Math.sign(d) * C.cr.half * 1.05), t: 1.6, s: Math.random() }); }
            if (Math.random() < dt * 8) this.burst(wrap(C.theta + Math.sign(d) * C.cr.half), 3, 'crumb', 2, 0.5); }
        }
        if (C.t <= 0) { C.st = 'closing'; C.t = 0.5; Sound.sfx('grind'); }
      } else if (C.st === 'closing') {
        C.cr.half = C.full * Math.max(0.05, C.t / 0.5); if (Math.random() < dt * 20) this.burst(wrap(C.theta + rnd(-1, 1) * C.cr.half), 2, 'crumb', 2, 0.6);
        if (C.t <= 0) { C.st = 'gone'; const i = this.craters.indexOf(C.cr); if (i >= 0) this.craters.splice(i, 1); this.burst(C.theta, 4, 'crumb', 12, 1); Sound.sfx('clunk'); }
      }
    }
    if (S.ctrail) { for (const q of S.ctrail) q.t -= dt; S.ctrail = S.ctrail.filter(q => q.t > 0); }
    S.cracks = S.cracks.filter(c => c.st !== 'gone' || c.t > -1);
    // ---- grenades: bounce once, then go off
    for (let i = S.nades.length - 1; i >= 0; i--) {
      const N = S.nades[i]; N.fuse -= dt; N.vh -= this.gAt(N.theta) * dt; N.h += N.vh * dt; N.theta = wrap(N.theta + N.vt / R * dt); N.rot += N.vt / 30 * dt;
      if (N.h <= 0) { N.h = 0; if (N.vh < -80 && !N.bounced) { N.vh = -N.vh * 0.4; N.vt *= 0.5; N.bounced = true; Sound.sfx('tink'); } else { N.vh = 0; N.vt *= Math.max(0, 1 - dt * 6); } }
      this.place(N.spr, N.theta, N.h + 6, N.rot);
      if (N.fuse <= 0) {
        this.bang(N.theta, N.h + 6, 30); this.burst(N.theta, N.h + 6, 'spark', 12, 1); this.burst(N.theta, N.h + 6, 'crumb', 10, 1); Sound.sfx('boom'); this.cameras.main.shake(120, 0.008);
        if (dist2(N.theta, N.h, P.theta, P.h + 20) < (N.dyn ? 80 : 58) ** 2 && P.invuln <= 0) this.hurt();
        if (N.dyn) { this.bang(N.theta, N.h + 6, 50); this.burst(N.theta, 4, 'crumb', 20, 1.6); this.cameras.main.shake(260, 0.014);   // (v2.91) dynamite: blows a hole in the ground
          if (N.h < 10 && !this.craters.some(c => Math.abs(angDiff(c.theta, N.theta)) < 0.15)) S.cracks.push({ theta: N.theta, half: 30 / R, st: 'crack', t: 0.05 }); }
        N.spr.destroy(); S.nades.splice(i, 1);
      }
    }
    // ---- taxmen who died with your money: refund with interest
    for (const e of S.taxmen) if (!e.refunded && e.hp <= 0) {
      e.refunded = true;
      if (e.escaped) continue;
      if (e.loot > 0) { this.spillCheddar(e.theta, e.h + 30, e.loot * 2); this.banner('TAX REFUND!'); Sound.sfx('power'); }
    }
    S.taxmen = S.taxmen.filter(e => !e.refunded);
    S.sparkle += dt;
    this.colUpdate(dt);
  },
  // ---- the empire's finest
  parmAI(e, dt, P, dirP) {
    const toP = angDiff(P.theta, e.theta), distP = Math.abs(toP) * R, side = Math.sign(toP) || 1, g = this.gAt(e.theta);
    const ground = () => { e.vh = (e.vh || 0) - g * dt; e.h += e.vh * dt; if (e.h <= 0) { e.h = 0; if (e.vh < 0) e.vh = 0; } };
    e.cd = (e.cd || 0) - dt; e.st = e.st || 'walk'; e.stT = (e.stT || 0) + dt;
    const set = s => { e.st = s; e.stT = 0; };
    if (e.type === 'ppguard') {
      if (e.face === undefined) e.face = side;
      if (side !== e.face && e.st === 'walk') { e.turnT = (e.turnT || 0) + dt; if (e.turnT > 0.6) { e.face = side; e.turnT = 0; Sound.sfx('clunk'); } } else e.turnT = 0;
      e.dir = e.face;
      if (e.st === 'walk') {
        if (distP > 55) e.theta = wrap(e.theta + e.face * 55 / R * dt);
        if (distP < 85 && side === e.face && e.cd <= 0 && P.h < 60) { set('wind'); Sound.sfx('swish'); }
      } else if (e.st === 'wind') { if (e.stT > 0.45) { set('jab'); Sound.sfx('swish'); e.theta = wrap(e.theta + e.face * 14 / R); } }
      else if (e.st === 'jab') {
        if (!e.jabbed && distP < 100 && side === e.face && P.h < 50 && P.invuln <= 0) { e.jabbed = true; this.hurt(); }
        if (e.stT > 0.25) { set('walk'); e.cd = 1.5; e.jabbed = false; }
      }
      ground();
    } else if (e.type === 'ppgren') {
      e.dir = side;
      if (e.st === 'walk') {
        if (distP < 230) e.theta = wrap(e.theta - side * 70 / R * dt); else if (distP > 380) e.theta = wrap(e.theta + side * 60 / R * dt);
        if (e.cd <= 0 && distP < 520) { set('wind'); e.spr.setTexture('ppgren_b'); }
      } else if (e.st === 'wind' && e.stT > 0.45) {
        const vt = side * Math.max(120, Math.min(380, distP * 0.95)), im = this.add.image(0, 0, 'ppgrenade').setDepth(6.2); im.bsx = im.bsy = 1.5;
        this.pp.nades.push({ theta: e.theta, h: e.h + 46, vt, vh: 420, fuse: 1.5, rot: 0, spr: im }); Sound.sfx('swish');
        set('walk'); e.cd = rnd(2.2, 3); e.spr.setTexture('ppgren');
      }
      ground();
    } else if (e.type === 'pptax') {
      if (!e.taxInit) { e.taxInit = true; e.loot = 0; this.pp.taxmen.push(e); }
      if (e.st === 'walk') {
        e.noTouch = true; e.dir = side; e.theta = wrap(e.theta + side * 175 / R * dt);
        if (distP < 26 && P.h < 40) {
          const sh = Shop.get(this.registry), take = Math.min(40, sh.coins || 0);
          if (take >= 5) { sh.coins -= take; Shop.set(this.registry, sh); e.loot = take; this.popup(P.theta, P.h + 70, 'TAXED! -' + take, '#ff9a5a'); Sound.sfx('cackle'); }
          else { this.hurt(); Sound.sfx('cackle'); }
          set('flee'); e.fleeDir = -side;
        }
      } else if (e.st === 'flee') {
        e.dir = e.fleeDir; e.theta = wrap(e.theta + e.fleeDir * 215 / R * dt);
        if (Math.random() < dt * 8) this.burst(e.theta, 10, 'crumb', 1, 0.3);
        if (e.stT > 6.5) { e.escaped = true; e.quietKill = true; e.hp = 0; this.burst(e.theta, 30, 'spark', 14, 1); Sound.sfx('whoosh'); if (e.loot) this.popup(e.theta, 80, 'HE GOT AWAY WITH IT!', '#ff9a5a'); }
      }
      if (e.h <= 0 && Math.random() < dt * 3) e.vh = 120;
      ground();
    } else if (e.type === 'ppcav') {
      if (e.st === 'walk') {
        e.dir = side; e.theta = wrap(e.theta + side * 45 / R * dt);
        if (e.cd <= 0 && distP < 430 && distP > 90 && P.h < 120) { set('paw'); e.chDir = side; Sound.sfx('squeak'); }
      } else if (e.st === 'paw') {
        e.dir = e.chDir; if (Math.random() < dt * 14) this.burst(wrap(e.theta - e.chDir * 22 / R), 2, 'crumb', 1, 0.4);
        if (e.stT > 0.75) { set('charge'); Sound.sfx('growl'); }
      } else if (e.st === 'charge') {
        e.theta = wrap(e.theta + e.chDir * 400 / R * dt); if (Math.random() < dt * 20) this.burst(e.theta, 2, 'crumb', 1, 0.5);
        if (e.stT > 1.4 || (angDiff(P.theta, e.theta) * e.chDir < -220 / R)) { set('skid'); Sound.sfx('scrap'); }
      } else if (e.st === 'skid') { e.theta = wrap(e.theta + e.chDir * 400 * Math.max(0, 1 - e.stT * 2.2) / R * dt); if (e.stT > 0.55) { set('walk'); e.cd = rnd(2, 3); } }
      ground();
    }
    // ======== (v2.91) the folk of the mines and the core ========
    else if (e.type === 'ppminer') {                                    // burrows up under you, swings the pick, digs off again
      if (e.st === 'walk' && !e.dug) { e.dug = true; set('under'); }
      if (e.st === 'under') {
        e.phased = true; e.noTouch = true; e.spr.setAlpha(0); e.h = 0; e.dir = side;
        e.theta = wrap(e.theta + side * Math.min(130, distP * 3) / R * dt);
        if (Math.random() < dt * 14) this.burst(e.theta, 2, 'crumb', 1, 0.5);
        if (distP < 26 && e.stT > 1) { set('pop'); Sound.sfx('crash'); this.burst(e.theta, 4, 'crumb', 16, 1.2); this.cameras.main.shake(100, 0.006); }
      } else if (e.st === 'pop') {
        e.spr.setAlpha(1); e.phased = false; e.h = Math.min(0, -30 + e.stT * 120); e.vh = 0;
        if (e.stT < 0.25 && distP < 28 && P.h < 30 && P.invuln <= 0) { this.hurt(); P.vh = 360; }
        if (e.stT > 0.35) { e.h = 0; set('walk2'); e.noTouch = false; e.digT = rnd(5, 7); }
      } else if (e.st === 'walk2') {
        e.dir = side; if (distP > 40) e.theta = wrap(e.theta + side * 70 / R * dt);
        e.spr.setTexture('ppminer');
        if (distP < 70 && e.cd <= 0 && P.h < 60) { set('swing'); Sound.sfx('swish'); }
        if ((e.digT -= dt) <= 0) { set('under'); this.burst(e.theta, 4, 'crumb', 12, 1); Sound.sfx('clunk'); }
        ground();
      } else if (e.st === 'swing') {
        e.spr.setTexture(e.stT > 0.3 ? 'ppminer_b' : 'ppminer_r');
        if (e.stT > 0.3 && !e.hit && distP < 80 && P.h < 50 && P.invuln <= 0) { e.hit = true; this.hurt(); this.burst(P.theta, P.h + 20, 'spark', 6, 0.8); Sound.sfx('clang'); }
        if (e.stT > 0.6) { set('walk2'); e.cd = 1.4; e.hit = false; }
        ground();
      }
    } else if (e.type === 'ppdyna') {                                  // lobs lit dynamite: a big bang that blows a hole in the ground
      e.dir = side;
      if (e.st === 'walk') {
        if (distP < 260) e.theta = wrap(e.theta - side * 70 / R * dt); else if (distP > 420) e.theta = wrap(e.theta + side * 60 / R * dt);
        if (e.cd <= 0 && distP < 560) { set('wind'); e.spr.setTexture('ppdyna_b'); Sound.sfx('hiss'); }
      } else if (e.st === 'wind' && e.stT > 0.7) {
        const vt = side * Math.max(120, Math.min(380, distP * 0.85)), im = this.add.image(0, 0, 'ppdynamite').setDepth(6.2); im.bsx = im.bsy = 0.9;
        this.pp.nades.push({ theta: e.theta, h: e.h + 60, vt, vh: 440, fuse: 2.2, rot: 0, spr: im, dyn: true }); Sound.sfx('swish');
        set('walk'); e.cd = rnd(3, 4); e.spr.setTexture('ppdyna');
      }
      ground();
    } else if (e.type === 'ppcart') {                                  // a runaway mine cart: round and round the planet, jump it
      if (!e.cartDir) { e.cartDir = side; Sound.sfx('grind'); }
      e.dir = e.cartDir; e.theta = wrap(e.theta + e.cartDir * 300 / R * dt);
      if (Math.random() < dt * 12) this.burst(wrap(e.theta - e.cartDir * 14 / R), 2, 'spark', 1, 0.4);
      if (distP < 400 && Math.random() < dt * 3) Sound.sfx('grind');
      ground();
    } else if (e.type === 'ppmite') {                                  // scuttles at you in hops; bursts into shards
      e.dir = side; e.theta = wrap(e.theta + side * 150 / R * dt);
      if (e.h <= 0 && e.cd <= 0 && distP < 140) { e.vh = 360; e.cd = rnd(1, 1.6); Sound.sfx('squeak'); }
      ground();
    } else if (e.type === 'ppslug') {                                  // oozes after you, leaving a burning trail
      e.dir = side; e.theta = wrap(e.theta + side * 38 / R * dt);
      if ((e.trT = (e.trT || 0) - dt) <= 0) { e.trT = 0.25; this.pp.trails.push({ theta: e.theta, t: 5 }); }
      ground();
    } else if (e.type === 'ppgolem') {                                 // rises out of the crystal, lumbers, slams: a shockwave to jump
      if (!e.risen) { e.risen = true; set('rise'); Sound.sfx('crash'); }
      if (e.st === 'rise') { e.h = Math.min(0, -60 + e.stT * 80); e.noTouch = e.stT < 0.6; if (Math.random() < dt * 20) this.burst(e.theta, 2, 'spark', 1, 0.6); if (e.stT > 0.75) { e.h = 0; set('walk'); e.noTouch = false; } }
      else if (e.st === 'walk') {
        e.dir = side; if (distP > 60) e.theta = wrap(e.theta + side * 32 / R * dt);
        if (e.cd <= 0 && distP < 230) { set('raise'); e.spr.setTexture('ppgolem_b'); Sound.sfx('charge'); }
        ground();
      } else if (e.st === 'raise' && e.stT > 0.8) {
        set('walk'); e.cd = rnd(3, 4.2); e.spr.setTexture('ppgolem'); Sound.sfx('boom'); this.cameras.main.shake(250, 0.014); this.burst(e.theta, 4, 'spark', 14, 1.2);
        for (const d of [-1, 1]) this.pp.gwaves.push({ theta: e.theta, dir: d, run: 0, hit: false });
      }
    }
  },
  ppMiteBurst(e) { for (let k = 0; k < 6; k++) { const a = -0.2 + k / 5 * (Math.PI + 0.4); const b = this.addEBullet('ppshard', e.theta, e.h + 12, Math.cos(a) * 220, Math.sin(a) * 260 + 80, 7, 1.2); b.grav = 600; } Sound.sfx('tink'); },
  // the guard's shield: shots from in front plink off (unless he's mid-jab), from behind they bite
  ppHitK(e) {
    if (e.type !== 'ppguard') return 1;
    const from = Math.sign(angDiff(this.pl.theta, e.theta)) || 1;
    if (from === e.face && e.st !== 'jab') return 0;
    return from === e.face ? 0.8 : 1.5;
  },

  parmDraw() {
    const S = this.pp; if (!S) return;
    if (S.pending !== undefined) { const n = S.pending; S.pending = undefined; this.ppApplyLayer(n); }
    // (v2.90) keep the planet's top where Chris stands as it shrinks (layout() only sets the centre on a resize)
    if (!this.fullCam) { const Rz = R * this.zoom, W = this.W, H = this.H; this.cy = this.groundY + Rz + (this.camSlide || 0);
      this.visHalf = S.fall ? Math.asin(Math.min(1, (W / 2) / Rz)) : Math.min(Math.asin(Math.min(1, (W / 2) / Rz)), Math.acos(Math.max(-1, Math.min(1, (this.cy - H) / Rz)))); this.visArc = R * this.visHalf; }   // (v3.205: while it's rising from under the screen, the full width of it is drawn)
    const g = this.ppG, bg = this.ppBack, hg = this.ppHud;
    this.ppG.clear(); this.colDraw(this.ppG); this.parmEscapeDraw(this.ppG); const _ = 0, z = this.zoom, t = this.t, P = this.pl, vt = this.viewT(), vh = this.visHalf + 0.15;
    bg.clear(); hg.clear();
    const inView = th => Math.abs(angDiff(th, vt)) < vh;
    // ---- (v2.80) the city on the horizon, the machines working, the braziers, the mothership
    for (const B of this.ppCity || []) {
      const th = B.theta;   // (v3.199) fixed to the planet: no parallax slide
      const vis = Math.abs(angDiff(th, vt)) < vh + 0.5; B.im.setVisible(vis); if (!vis) continue;
      if (B.drill) { B.im.setTexture(Math.floor(t * 8 + B.theta * 5) % 2 ? 'ppb_drill_b' : 'ppb_drill'); if (Math.random() < 0.15) this.burst(th, 2, 'spark', 1, 0.5); }
      if (B.grater) { this.place(B.im, th, B.h + Math.round(Math.sin(t * 34) * 0.8), Math.sin(t * 2.2) * 0.006);   // (v3.221) the crawler's engine shakes it, its stack puffs
        if (inView(th) && Math.random() < 0.12) { const q = this.screenPos(wrap(th + 57 / R), B.h + 108); this.ppSmoke.push({ x: q.x - this.cameras.main.scrollX, y: q.y - this.cameras.main.scrollY, r: 2.5, a: 0.4 }); } }
      else if (B.drill) { this.place(B.im, th, B.h, Math.sin(t * 41) * 0.004);
        if (inView(th) && Math.random() < 0.1) { const q = this.screenPos(wrap(th + (Math.random() < 0.5 ? -14 : 12) / R), B.h + 232); this.ppSmoke.push({ x: q.x - this.cameras.main.scrollX, y: q.y - this.cameras.main.scrollY, r: 2.5, a: 0.4 }); } }
      else this.place(B.im, th, B.h, 0);
    }
    for (const F of this.ppFire || []) {
      const vis = Math.abs(angDiff(F.th, vt)) < vh; [F.base, F.fl, F.gl].forEach(o => o.setVisible(vis)); if (!vis) continue;
      this.place(F.base, F.th, 0, 0); this.place(F.fl, F.th, 52 * 1.2 / 1.2 - 4, Math.sin(t * 6 + F.ph) * 0.08); F.fl.setTexture('ppflame' + (Math.floor(t * 12 + F.ph) % 3));
      this.place(F.gl, F.th, 56, 0); F.gl.setAlpha(0.35 + 0.15 * Math.sin(t * 9 + F.ph));
    }
    // (v2.95) the blimps actually FLY: they cruise across the sky (and slide with the camera), bobbing, nosing up and
    // down, trailing smoke; when one's gone off one side it comes back the other way
    const unw = this.unw - (this.lagU || 0);
    for (const [im, sp, par, yy, sc, ph] of [[this.ppShip, 26, 260, 0.27, 0.75, 0], [this.ppShip2, -14, 120, 0.16, 0.36, 400]]) {
      if (!im) continue; const span = this.W + 520, raw = t * sp + ph - unw * par, cyc = Math.floor(raw / span), u = ((raw % span) + span) % span, fwd = (((cyc % 2) + 2) % 2 === 0) === (sp > 0);
      const x = (fwd ? u : span - u) - 260, bobv = Math.sin(t * 0.7 + ph) * 6;
      im.setPosition(x, this.H * yy + bobv).setScale(z * sc).setFlipX(!fwd).setRotation(Math.cos(t * 0.7 + ph) * 0.03 * (fwd ? 1 : -1)); 
      if (im === this.ppShip && Math.random() < 0.25 && x > -100 && x < this.W + 100) this.ppSmoke.push({ x: x - (fwd ? 1 : -1) * 120 * z * sc, y: this.H * yy + bobv + 14 * z, r: 4, a: 0.5 });
    }
    { const hz = this.ppHaze; hz.clear();
      if (S.layer === 0) {
        for (const q of this.ppSmoke) { q.y -= 0.25; q.r += 0.12; q.a -= 0.006; pxCloud(hz, q.x + this.cameras.main.scrollX, q.y + this.cameras.main.scrollY, q.r * z * Math.min(1, q.a / 0.15), Math.max(2, Math.round(z)), [0x2a5a60, 0x1c4048, 0x102a30]); }   // (v3.114) hard pixels that shrink away, no fade this.ppSmoke = this.ppSmoke.filter(q => q.a > 0);
        const n = 40, a0 = vt - vh - 0.05, st = (vh * 2 + 0.1) / n;
        for (const [h0, h1, al] of [[-30, 22, 0.14], [22, 60, 0.07]]) for (let i = 0; i < n; i++) { const p1 = this.screenPos(wrap(a0 + i * st), h0), p2 = this.screenPos(wrap(a0 + (i + 1) * st), h0), p3 = this.screenPos(wrap(a0 + (i + 1) * st), h1), p4 = this.screenPos(wrap(a0 + i * st), h1); hz.fillStyle(this.def.hazeCol || 0xff8a3a, al).fillTriangle(p1.x, p1.y, p2.x, p2.y, p3.x, p3.y).fillTriangle(p1.x, p1.y, p3.x, p3.y, p4.x, p4.y); }
      } }
    for (const p of this.props) if (p.spr.texture.key.startsWith('ppbanner2')) p.spr.setTexture('ppbanner2_' + (1 + Math.floor(t * 7 + p.ph * 3) % 4));   // (v3.221) the banners ripple in the wind
    for (const p of this.props) if (p.spr.texture.key.startsWith('ppfountain')) p.spr.setTexture('ppfountain' + ['', '_1', '_2', '_3'][Math.floor(t * 9 + p.ph * 3) % 4]);   // the fountains play
    for (let k = 0; k < 90; k++) {
      const th = wrap(k * 0.0698 + Math.sin(k * 7.1) * 0.02); if (!inView(th)) continue;
      const tw = Math.sin(t * 3 + k * 1.7); if (tw < 0.6) continue;
      const p = this.screenPos(th, -4 - (k * 13) % 40), s = (tw - 0.6) * 6 * z;
      bg.fillStyle(0xffffff, 0.9).fillRect(p.x - s, p.y - 0.6 * z, s * 2, 1.2 * z).fillRect(p.x - 0.6 * z, p.y - s, 1.2 * z, s * 2);
    }
    // ---- (v2.90) underground: the dark, the cavern roof far above (the underside of the layer you fell through, with the
    // holes you came down by and shafts of light through them), and the geysers
    const rf = this.ppRoof, sh = this.ppShaft; rf.clear(); sh.clear();
    if (S.layer > 0) {
      const W = this.W, H = this.H, dk = this.ppDark; dk.clear();
      // (v3.199) the air of each cavern: lamp-brown in the mines, deep indigo going teal in the crystal core, black going furnace-orange in the heart
      { const GR = [null, [[8, 26, 32], [44, 104, 104]], [[6, 8, 26], [20, 86, 110]], [[24, 4, 2], [226, 96, 26]]][Math.min(3, S.layer)], gy = this.groundY + 40;
        // (v3.205) during the fall only what's UNDER the new roof slab is the new cavern (the slab hides the join); above it the old place still shows
        const bandH = 600, clipY = 0;
        for (let i = 0; i < 16; i++) { const u = Math.min(1, (H * (i + 0.5) / 16) / gy), q = u * u; dk.fillStyle(Phaser.Display.Color.GetColor(Math.round(GR[0][0] + (GR[1][0] - GR[0][0]) * q), Math.round(GR[0][1] + (GR[1][1] - GR[0][1]) * q), Math.round(GR[0][2] + (GR[1][2] - GR[0][2]) * q)), 1).fillRect(0, Math.max(clipY, Math.floor(H * i / 16)), W, Math.max(0, Math.floor(H * i / 16) + Math.ceil(H / 16) + 1 - Math.max(clipY, Math.floor(H * i / 16)))); }
        const un = this.unw - (this.lagU || 0), yy = this.groundY + 34 * z + (this.camSlide || 0);
        { const pr = this.planetImg ? this.planetImg.rotation : 0;   // (v3.212) bent round the planet and turned with it: the far band at half its speed, the near one at three-quarters
          this.ppCaveF.setPosition(this.cx, this.cy).setScale(2 * z).setRotation(pr * 0.5); this.ppCaveN.setPosition(this.cx, this.cy).setScale(2 * z).setRotation(pr * 0.75); }
        if (S.layer === 2) { const pu = 0.5 + 0.5 * Math.sin(t * 1.3), v = Math.round(200 + 55 * pu); this.ppCaveN.setTint(Phaser.Display.Color.GetColor(v, v, 255)); } else this.ppCaveN.clearTint();   // the crystals breathe
      }
      if (S.fall && S.join) this.ppJoinIm.setVisible(true).setPosition(this.cx, this.cy).setScale(2 * z).setRotation(this.planetImg ? this.planetImg.rotation : 0);
      else this.ppJoinIm.setVisible(false);
      const slabH = S.fall ? (S.join ? 240 : 900) : 240, step = TAU / 314, a0 = Math.floor((vt - vh - 0.1) / step) * step, n = Math.ceil((vh * 2 + 0.2) / step) + 1, base = 236,   // (v3.202) sampled on a FIXED grid round the planet: it was sampled from the edge of the screen, so every point of the roof slid and the spikes jittered as he moved
      RC = [0, 0x10303a, 0x0e2236, 0x2a0a04][Math.min(3, S.layer)], RL = [0, 0x3a8a88, 0x5ab8d0, 0xff8a2a][Math.min(3, S.layer)], holes = [0.4, 1.9, 3.3, 4.6, 5.8].map(x => wrap(x + S.layer));
      for (let i = 0; i < n; i++) {
        const th = wrap(a0 + i * step), th2 = wrap(th + step), hole = holes.some(hh => Math.abs(angDiff(th, hh)) < 0.09), gi = ((Math.round(th / step) % 314) + 314) % 314;
        if (hole) continue;
        const j = Math.sin(th * 37) * 10 + Math.sin(th * 91) * 6, j2 = Math.sin(th2 * 37) * 10 + Math.sin(th2 * 91) * 6;
        const p1 = this.screenPos(th, base + j), p2 = this.screenPos(th2, base + j2), p3 = this.screenPos(th2, base + slabH), p4 = this.screenPos(th, base + slabH);
        rf.fillStyle(RC, 1).fillPoints([p1, p2, p3, p4], true);
        const q1 = this.screenPos(th, base + j + 5), q2 = this.screenPos(th2, base + j2 + 5); rf.fillStyle(RL, 1).fillPoints([p1, p2, q2, q1], true);
        if (gi % 4 === 0) { const s1 = this.screenPos(th, base + j + 1), s2 = this.screenPos(wrap(th + step * 0.5), base + (j + j2) / 2 - 26 - ((gi * 7) % 5) * 9), s3 = this.screenPos(th2, base + j2 + 1); rf.fillStyle(S.layer === 2 ? 0x9ae8f8 : S.layer === 3 ? 0xffc840 : RL, 1).fillTriangle(s1.x, s1.y, s2.x, s2.y, s3.x, s3.y); }   // drips of old cheese (crystal points in the core, molten strings in the heart)
        if (S.layer === 2 && gi % 6 === 3) { const c = this.screenPos(th, base + j - 6); rf.fillStyle(0xfff6d0, 1).fillCircle(c.x, c.y, 2 * z); }
      }
      // (v3.200) the mines' lanterns GLOW: a warm halo round every pit-prop's lamp, flickering, and a pool of light on the ground under it
      if (S.layer === 1) for (const p of this.props) { if (p.spr.texture.key !== 'ppmine_prop' || !inView(p.theta)) continue;
        const fl2 = 0.85 + 0.15 * Math.sin(t * 7 + p.ph * 3) * Math.sin(t * 13 + p.ph), q = this.screenPos(p.theta, 64 * p.spr.bsy), gq = this.screenPos(p.theta, 3);
        sh.fillStyle(0xff8a28, 0.10 * fl2).fillCircle(q.x, q.y, 92 * z); sh.fillStyle(0xffa838, 0.13 * fl2).fillCircle(q.x, q.y, 54 * z); sh.fillStyle(0xffd070, 0.2 * fl2).fillCircle(q.x, q.y, 22 * z);
        sh.fillStyle(0xffa838, 0.12 * fl2).fillEllipse(gq.x, gq.y, 150 * z, 26 * z); }
      for (const hh of holes) { if (!inView(hh)) continue; const a = this.screenPos(wrap(hh - 0.07), base), b = this.screenPos(wrap(hh + 0.07), base), c = this.screenPos(wrap(hh + 0.11), 0), d = this.screenPos(wrap(hh - 0.11), 0);
        sh.fillStyle(0xffc070, 0.08 + 0.03 * Math.sin(t * 1.3 + hh)).fillPoints([a, b, c, d], true); }
      for (const G of S.geysers) {
        if (!inView(G.theta)) continue;
        const L = S.layer, P0 = this.screenPos(G.theta, 0), warnK = G.st === 'warn' ? 1 - Math.max(0, G.t) / 1.3 : 0, blow = G.st === 'blow';
        const ROCK = [0, [0x5a3a1c, 0x3a2410, 0x8a5a2a], [0x1c4a66, 0x0e2a40, 0x4a8ab0], [0x3a0e06, 0x1e0602, 0x8a2a0a]][Math.min(3, L)];
        // the vent: a rough cone of rock with a crater on top, a pool glowing in it
        const cone = []; for (let k = 0; k <= 8; k++) { const u = k / 8, w = 26 - 15 * Math.sin(u * Math.PI) * 0, x = (u * 2 - 1); cone.push(this.screenPos(wrap(G.theta + x * (26 - 12 * (1 - Math.abs(x))) / R), (1 - x * x) * 13 + (k % 2) * 2)); }
        const base = [this.screenPos(wrap(G.theta + 30 / R), -2), this.screenPos(wrap(G.theta - 30 / R), -2)];
        g.fillStyle(ROCK[1], 1).fillPoints(cone.concat(base), true);
        g.fillStyle(ROCK[2], 1).fillPoints(cone.slice(0, 5).concat([this.screenPos(G.theta, 0)]), true);
        const pool = this.screenPos(G.theta, 12.5 + warnK * 4 * (0.6 + 0.4 * Math.sin(t * 30))), pk = 0.55 + 0.3 * Math.sin(t * 3 + G.theta * 9) + warnK * 0.5;
        g.fillStyle(0x1a0602, 1).fillEllipse(pool.x, pool.y, 22 * z, 7 * z);
        g.fillStyle(0xff8a1a, Math.min(1, pk)).fillEllipse(pool.x, pool.y + 0.5 * z, 17 * z, 5 * z); g.fillStyle(0xfff0a0, Math.min(1, pk * 0.8)).fillEllipse(pool.x - 2 * z, pool.y, 7 * z, 2 * z);
        sh.fillStyle(0xff7a1a, 0.07 + 0.08 * pk).fillCircle(pool.x, pool.y, (26 + 24 * warnK) * z);
        if (G.st === 'warn') {                                        // it swells: bubbles burst in the pool, spits of it jump out, steam
          for (let k = 0; k < 4; k++) { const ph = (t * (1.6 + warnK * 2) + k * 0.27) % 1, q = this.screenPos(wrap(G.theta + (k - 1.5) * 4.5 / R), 13 + ph * (8 + warnK * 26)); g.fillStyle(k % 2 ? 0xffd23f : 0xff9a2a, 1 - ph).fillCircle(q.x, q.y, (2 + 2.5 * (1 - ph)) * z); }
          for (let k = 0; k < 3; k++) { const ph = (t * 0.7 + k * 0.33) % 1, q = this.screenPos(wrap(G.theta + Math.sin(t * 2 + k) * 6 / R), 16 + ph * 70); g.fillStyle(0xfff4e0, 0.18 * (1 - ph) * (0.4 + warnK)).fillCircle(q.x, q.y, (6 + ph * 14) * z); }
          if (warnK > 0.6) { const fl = 0.5 + 0.5 * Math.sin(t * 40); g.fillStyle(0xfff0a0, 0.5 * fl).fillEllipse(pool.x, pool.y - 2 * z, 26 * z, 9 * z); }
        }
        if (blow && G.hT > 2) {                                       // the column: wobbling, tapering, three tones and a white-hot core, a crown of splashes on top
          const hT = G.hT, segs = 14, L1 = [], R1 = [], L2 = [], R2 = [], L3 = [], R3 = [];
          for (let k = 0; k <= segs; k++) { const hh = 10 + (hT - 10) * k / segs, wob = Math.sin(t * 17 + hh * 0.07) * 4 + Math.sin(t * 29 + hh * 0.13) * 2, w = 20 - 6 * (k / segs);
            const at = (dw, sd) => this.screenPos(wrap(G.theta + (sd * dw + wob) / R), hh);
            L1.push(at(w, -1)); R1.unshift(at(w, 1)); L2.push(at(w * 0.66, -1)); R2.unshift(at(w * 0.66, 1)); L3.push(at(w * 0.26, -1)); R3.unshift(at(w * 0.26, 1)); }
          sh.fillStyle(0xff9a2a, 0.16).fillPoints(L1.map(p => ({ x: p.x - 14 * z, y: p.y })).concat(R1.map(p => ({ x: p.x + 14 * z, y: p.y }))), true);
          g.fillStyle(0xd8501a, 1).fillPoints(L1.concat(R1), true); g.fillStyle(0xffb52a, 1).fillPoints(L2.concat(R2), true); g.fillStyle(0xfff0a0, 1).fillPoints(L3.concat(R3), true);
          for (let k = 0; k < 7; k++) {                               // the crown: blobs heaving up and falling back round the top
            const ph = (t * 2.2 + k * 0.143) % 1, sd = (k / 6) * 2 - 1, q = this.screenPos(wrap(G.theta + (sd * 26 * ph + Math.sin(t * 17 + hT * 0.07) * 4) / R), hT + 18 * Math.sin(ph * Math.PI) - 4);
            g.fillStyle(k % 2 ? 0xffb52a : 0xffd860, 1).fillCircle(q.x, q.y, (9 - 5 * ph) * z); }
          const top = this.screenPos(G.theta, hT); g.fillStyle(0xffd860, 1).fillCircle(top.x, top.y, 13 * z); g.fillStyle(0xfff8d0, 1).fillCircle(top.x - 2 * z, top.y - 3 * z, 6 * z);
          const bs = this.screenPos(G.theta, 4); g.fillStyle(0xffb52a, 0.9).fillEllipse(bs.x, bs.y, 58 * z, 12 * z);   // splashing at its foot
        }
      }
    }
    for (const T of S.trails) { if (!inView(T.theta)) continue; const a = this.screenPos(wrap(T.theta - 9 / R), 0), b = this.screenPos(wrap(T.theta + 9 / R), 0), c = this.screenPos(T.theta, 6 * Math.min(1, T.t)); g.fillStyle(0xffa030, Math.min(0.9, T.t)).fillTriangle(a.x, a.y, b.x, b.y, c.x, c.y); if (Math.random() < 0.05) this.burst(T.theta, 4, 'spark', 1, 0.3); }
    for (const Wv of S.gwaves) { if (!inView(Wv.theta)) continue; const k = 1 - Wv.run / 340; for (const [w, hh, col] of [[18, 26, 0x9fd8ff], [10, 14, 0xffffff]]) { const a = this.screenPos(wrap(Wv.theta - w / R), 0), b = this.screenPos(wrap(Wv.theta + w / R), 0), c = this.screenPos(Wv.theta, hh * k); g.fillStyle(col, 0.8 * k + 0.2).fillTriangle(a.x, a.y, b.x, b.y, c.x, c.y); } }
    for (const e of this.enemies) if (e.type === 'ppminer' && e.st === 'under' && inView(e.theta)) { const p = this.screenPos(e.theta, 0); g.fillStyle(0x5a4028, 1).fillEllipse(p.x, p.y, 34 * z, 14 * z); g.fillStyle(0x8a6a48, 1).fillEllipse(p.x - 3 * z, p.y - 2 * z, 22 * z, 8 * z); }
    { const fx = this.ppDropFx; fx.clear(); const D = S.drop;                // the fall: the screen goes dark, rubble whooshing up past
      // (v3.203: the old fall went dark here with rubble whooshing past; it was still firing over the new collapse and blacking out the top of the screen)
    }
    // ---- cracks spreading before the ground gives way; the chasms' glow, embers and steam (v3.212)
    if (S.ctrail) for (const q of S.ctrail) { if (!inView(q.theta)) continue; const a = Math.min(1, q.t / 0.8);
      const p0 = this.screenPos(wrap(q.theta - 7 / R), 0.5), p1 = this.screenPos(wrap(q.theta + (q.s - 0.5) * 6 / R), -3), p2 = this.screenPos(wrap(q.theta + 7 / R), 0.5);
      g.lineStyle(2.4 * z, 0x2a1406, a).lineBetween(p0.x, p0.y, p1.x, p1.y).lineBetween(p1.x, p1.y, p2.x, p2.y); g.lineStyle(1 * z, 0xff7a1a, a * 0.8).lineBetween(p0.x, p0.y, p1.x, p1.y); }
    for (const C of S.cracks) {
      if (!inView(C.theta)) continue;
      if (C.st === 'crack') {                                          // a zig-zag fissure racing out both ways, glowing, the ground either side of it jolting
        const k = 1 - Math.max(0, C.t) / 1.7, n = 9, fl = 0.6 + 0.4 * Math.sin(t * 24);
        const pts = []; for (let i = 0; i <= n; i++) { const u = (i / n * 2 - 1) * k; pts.push(this.screenPos(wrap(C.theta + u * C.half * 1.2), 0.6 - (i % 2) * 2.5 * k)); }
        g.lineStyle(4 * z, 0x2a1406, 1).strokePoints(pts, false); g.lineStyle(1.6 * z, 0xff8a2a, fl).strokePoints(pts, false);
        for (let i = 1; i < n; i += 2) { const a0 = this.screenPos(wrap(C.theta + (i / n * 2 - 1) * k * C.half * 1.2), 0.5), b0 = this.screenPos(wrap(C.theta + (i / n * 2 - 1) * k * C.half * 1.2 + 3 / R), -10 * k); g.lineStyle(2 * z, 0x2a1406, 1).lineBetween(a0.x, a0.y, b0.x, b0.y); }
        const p = this.screenPos(C.theta, 2); sh.fillStyle(0xff6a2a, 0.18 * k * fl).fillEllipse(p.x, p.y, 80 * z * k, 14 * z);
        if (Math.random() < 0.3) this.burst(wrap(C.theta + rnd(-1, 1) * C.half * k), 2, 'crumb', 1, 0.4);
      } else if ((C.st === 'open' || C.st === 'closing') && C.cr) {   // (the hole itself is drawPit, main.js) light welling up out of it, embers, steam
        const hw = C.cr.half * R, pu = 0.6 + 0.4 * Math.sin(t * 3.4 + C.theta * 7), m = this.screenPos(C.theta, -8);
        sh.fillStyle(0xff7a1a, 0.12 * pu).fillEllipse(m.x, m.y, hw * 2.6 * z, 46 * z); sh.fillStyle(0xffc060, 0.10 * pu).fillEllipse(m.x, m.y + 6 * z, hw * 1.4 * z, 20 * z);
        for (let k = 0; k < 7; k++) { const ph = (t * (0.6 + (k % 3) * 0.2) + k * 0.141 + C.theta) % 1, q = this.screenPos(wrap(C.theta + (Math.sin(k * 2.3 + t * 1.5) * 0.7) * C.cr.half), -30 + ph * 90);
          const fl = Math.floor(t * 14 + k) % 2 ? 1 : 0.6; g.fillStyle(k % 3 ? 0xffb52a : 0xfff0a0, (1 - ph) * fl).fillRect(q.x - 1.2 * z, q.y - 1.2 * z, 2.4 * z, 2.4 * z); }
        for (let k = 0; k < 3; k++) { const ph = (t * 0.45 + k * 0.33 + C.theta * 3) % 1, q = this.screenPos(wrap(C.theta + Math.sin(t + k * 2) * C.cr.half * 0.4), ph * 80); g.fillStyle(0xfff4e0, 0.14 * (1 - ph)).fillCircle(q.x, q.y, (8 + ph * 16) * z); }
        if (C.creep && C.st === 'open') { const d = Math.sign(angDiff(P.theta, C.theta)) || 1, e0 = this.screenPos(wrap(C.theta + d * C.cr.half * 1.08), 1); g.fillStyle(0xff8a2a, 0.5 + 0.5 * Math.sin(t * 18)).fillRect(e0.x - 2 * z, e0.y - 2 * z, 4 * z, 3 * z); }
      }
    }
    // ---- grenades' fuses fizz
    for (const N of S.nades) { const p = this.screenPos(N.theta, N.h + 14); if (Math.floor(t * 16) % 2) g.fillStyle(0xffd23f, 1).fillCircle(p.x, p.y, 2.5 * z); }
    // ---- the guards' halberd jab
    for (const e of this.enemies) if (e.type === 'ppguard' && (e.st === 'wind' || e.st === 'jab')) {
      const reach = e.st === 'jab' ? 70 : 10, a = this.screenPos(e.theta, e.h + 34), b = this.screenPos(wrap(e.theta + e.face * (20 + reach) / R), e.h + 34);
      g.lineStyle(4 * z, 0x6a4a2a, 1).lineBetween(a.x, a.y, b.x, b.y); g.fillStyle(0xe8eef8, 1).fillCircle(b.x, b.y, 4 * z);
      if (e.st === 'wind' && Math.floor(t * 14) % 2) g.fillStyle(0xffffff, 0.8).fillCircle(b.x, b.y, 6 * z);
    }
    // ---- THE ROYAL RASP: a vast curved grater face hung on cables, rasp holes rushing past, shavings spraying off it
    const RS = S.rasp, W = this.W, H = this.H;
    const [h0, h1] = RS.kind === 'low' ? [0, 36] : [24, 118];
    if (RS.st === 'warn') {                                       // where it's coming from and at what height
      const a = 0.4 + 0.4 * Math.sin(t * 20), sx = RS.dir > 0 ? 0 : W;
      const band = [], n = 24;
      for (let k = 0; k <= n; k++) band.push(this.screenPos(wrap(vt + (k / n * 2 - 1) * vh), h1));
      for (let k = n; k >= 0; k--) band.push(this.screenPos(wrap(vt + (k / n * 2 - 1) * vh), h0));
      g.fillStyle(0xff2a1a, 0.12 + 0.12 * Math.sin(t * 20)).fillPoints(band, true);
      hg.fillStyle(0xff3a1a, a).fillTriangle(sx + (RS.dir > 0 ? 8 : -8), H * 0.5, sx + (RS.dir > 0 ? 44 : -44), H * 0.5 - 30, sx + (RS.dir > 0 ? 44 : -44), H * 0.5 + 30);
      if (!this.ppWarnTxt) this.ppWarnTxt = this.add.text(0, 0, '', { fontFamily: PIXEL, fontSize: '12px', color: '#ffffff', stroke: '#1a1020', strokeThickness: 4 }).setOrigin(0.5).setDepth(20);
      this.ppWarnTxt.setVisible(true).setText(RS.kind === 'low' ? 'JUMP!' : 'DUCK!').setPosition(RS.dir > 0 ? 80 : W - 80, H * 0.5 - 44).setAlpha(0.6 + 0.4 * Math.sin(t * 20));
    } else if (this.ppWarnTxt) this.ppWarnTxt.setVisible(false);
    if (S.scars && S.scars.length) {                              // (v2.85) a raw, freshly-shaved strip of Parmesan where it's been
      for (const q of S.scars) { if (!inView(q.theta)) continue; const a = this.screenPos(wrap(q.theta - 9 / R), -1), b = this.screenPos(wrap(q.theta + 9 / R), -1), c = this.screenPos(wrap(q.theta + 9 / R), -9), d = this.screenPos(wrap(q.theta - 9 / R), -9);
        g.fillStyle(0xfff4cc, Math.min(0.8, q.t / 3)).fillPoints([a, b, c, d], true); const m = this.screenPos(q.theta, -4); g.fillStyle(0xd6b66a, Math.min(0.9, q.t / 3)).fillRect(m.x - 1, m.y - 1, 3 * z, 1.5 * z); }
    }
    const raspSeen = RS.st === 'pass' && Math.abs(angDiff(RS.theta, vt)) < vh + 150 / R;   // (v3.212) any part of it on screen (it was its middle: half of it popped out of sight)
    if (RS.st === 'pass' && !raspSeen) {                 // (v2.85) INCOMING: an edge marker that grows as it closes in, and the distance
      const d = angDiff(RS.theta, P.theta), side = d > 0 ? 1 : -1, dist = Math.abs(d) * R;
      if ((side === -RS.dir) && dist < 1400) {                     // it's coming at him
        const k = 1 - Math.min(1, dist / 1400), sx = side > 0 ? W - 30 : 30, sy = this.groundY - (RS.kind === 'low' ? 18 : 70) * z, sz = 14 + 22 * k, a = 0.55 + 0.45 * Math.sin(t * (8 + 14 * k));
        hg.fillStyle(0x1a1020, 0.9).fillTriangle(sx + side * (sz + 4), sy, sx - side * 4, sy - sz - 4, sx - side * 4, sy + sz + 4);
        hg.fillStyle(0xff3a1a, a).fillTriangle(sx + side * sz, sy, sx, sy - sz, sx, sy + sz);
        if (!this.ppWarnTxt) this.ppWarnTxt = this.add.text(0, 0, '', { fontFamily: PIXEL, fontSize: '12px', color: '#ffffff', stroke: '#1a1020', strokeThickness: 4 }).setOrigin(0.5).setDepth(20);
        this.ppWarnTxt.setVisible(true).setText((RS.kind === 'low' ? 'JUMP!' : 'DUCK!') + '\n' + Math.max(1, Math.round(dist / 47)) + 'm').setAlign('center').setPosition(side > 0 ? W - 80 : 80, sy - 40).setAlpha(a);
        if (Math.floor(t * (3 + 9 * k)) !== Math.floor((t - 1 / 60) * (3 + 9 * k))) Sound.sfx('blip');
      }
    } else if (RS.st === 'pass' && this.ppWarnTxt) this.ppWarnTxt.setVisible(false);
    if (raspSeen) {
      const half = 150 / R, n = 18, top = [], bot = [];
      for (let k = 0; k <= n; k++) { const th = wrap(RS.theta + (k / n * 2 - 1) * half); top.push(this.screenPos(th, h1)); bot.unshift(this.screenPos(th, h0)); }
      g.fillStyle(0x1a1020, 1).fillPoints(top.concat(bot), true);
      const inner = []; for (let k = 0; k <= n; k++) inner.push(this.screenPos(wrap(RS.theta + (k / n * 2 - 1) * half * 0.98), h1 - 3)); for (let k = n; k >= 0; k--) inner.push(this.screenPos(wrap(RS.theta + (k / n * 2 - 1) * half * 0.98), h0 + 3));
      g.fillStyle(0x9aa4b4, 1).fillPoints(inner, true);
      g.lineStyle(3 * z, 0xeef4ff, 1).strokePoints(top.slice(1, -1), false);
      const rows = RS.kind === 'low' ? 2 : 5, scroll = (t * 600) % 26;
      for (let r = 0; r < rows; r++) for (let x = -150 + scroll + (r % 2) * 13; x < 150; x += 26) {         // the rasp holes, rushing past
        const th = wrap(RS.theta + x / R), hh = h0 + 8 + r * ((h1 - h0 - 16) / Math.max(1, rows - 1)), p = this.screenPos(th, hh);
        g.fillStyle(0x2a2e38, 1).fillEllipse(p.x, p.y, 9 * z, 5 * z); g.fillStyle(0xffffff, 0.9).fillRect(p.x - 4 * z, p.y - 3.5 * z, 8 * z, 1.4 * z);
      }
      for (const sd of [-1, 1]) {                                  // cables up to the mining ship
        const a = this.screenPos(wrap(RS.theta + sd * half * 0.85), h1), b = this.screenPos(wrap(RS.theta + sd * half * 0.5), 700);
        g.lineStyle(5 * z, 0x1a1020, 1).lineBetween(a.x, a.y, b.x, b.y); g.lineStyle(2 * z, 0x8a94a6, 1).lineBetween(a.x, a.y, b.x, b.y);
      }
      const lead = wrap(RS.theta + RS.dir * half);                // the cutting edge: sparks and parmesan shavings spraying off
      for (let k = 0; k < 4; k++) { const q = this.screenPos(wrap(lead - RS.dir * rnd(0, 18) / R), rnd(h0, h1)); g.fillStyle(0xffffff, 0.95).fillRect(q.x - z, q.y - z, 2 * z, 2 * z); }   // (v3.212) just sparks off the cutting edge
    }
  },
};

// ===== L9 part 2 (v2.79): THE PARMESAN COLOSSUS, and the ESCAPE to the Royal Saucer =====
// A giant marble-and-Parmesan statue of the Rat-King comes alive in the palace plaza.
//  1 (full to 65%): it plods after you. STOMP: a foot lifts (the tell), slams, and a shockwave runs round the ground both
//    ways: jump it. CROWN LASER: a red sight-line from the crown, then a beam that sweeps across the ground through where
//    you are. Shots chip lumps off it.
//  2 (65% to 30%): it cracks open: three glowing crystals (knee, chest, crown). Only shots near a crystal hurt it
//    properly (1.6x); the rest of it shrugs them off (0.3x). Faster stomps, double lasers.
//  3 (below 30%): its HEAD snaps off and comes after you on its own, bouncing round the planet in big arcs (each landing
//    a shockwave), spitting rubble and firing the crown laser. The body stays behind as a crumbled heap.
// When it falls the real King flies over in his Royal Saucer, laughing, Bessie in the dome, and the planet SPLITS:
// run (the ground collapsing behind you, chasms opening ahead, palace rubble raining) and grab the saucer's dangling
// ladder as it lifts off. Then straight on board: Level 10.
function makeColossusTextures(scene) {
  if (scene.game.__colTex) return; scene.game.__colTex = true;
  const MARB = [0xfff8ec, 0xe0d8c8, 0x9a9282], PARM = [0xf4e6b4, 0xd8c488, 0x9a864a], GOLD = [0xfff0a0, 0xffc83a, 0xb07a1a], CRY = [0xffffff, 0xfff0a0, 0xffb03a], INK = 0x1a1020;
  const crown = (a, x, y, w) => { a.poly([[x - w, y], [x - w + 2, y - 12], [x - w / 2, y - 5], [x, y - 15], [x + w / 2, y - 5], [x + w - 2, y - 12], [x + w, y]], GOLD); a.rect(x - w, y - 2, x + w, y + 2, GOLD[1]); a.ell(x, y - 9, 2.5, 2.5, 0xd62828); };
  const head = (a, x, y, cr) => {                                     // the statue's rat head facing right
    a.ell(x, y, 22, 19, PARM); a.poly([[x + 12, y - 8], [x + 42, y + 4], [x + 12, y + 14]], PARM); a.ell(x + 42, y + 4, 4, 3.5, 0xc89a8a);
    a.ell(x - 10, y - 18, 8, 10, PARM); a.ell(x - 10, y - 18, 4, 6, PARM[2]);
    a.ell(x + 6, y - 4, 5, 4, 0x3a2a10); a.ell(x + 7, y - 4, 2.5, 2.5, cr ? 0xff3a1a : 0x9a864a);       // the eye: dead, or glowing
    a.line([[x + 26, y + 10], [x + 32, y + 14]], 0x6a5a2a); a.rect(x + 30, y + 10, x + 32, y + 15, MARB[0]);
    for (const [dx, dy] of [[-12, 6], [2, 10], [-4, -6], [14, 4]]) a.ell(x + dx, y + dy, 2, 1.5, 0xb8a464);   // parmesan pits
  };
  for (const v of [0, 1]) pixSprite(scene, v ? 'colossus_b' : 'colossus', 120, 160, a => {
    a.rect(20, 146, 100, 159, MARB[2]); a.rect(16, 142, 104, 148, MARB); a.rect(30, 150, 90, 154, GOLD[1]);   // plinth
    a.rect(38, 112, 52, 142, PARM[1]); a.rect(66, 112, 80, 142, PARM[1]); a.ell(46, 140, 12, 5, PARM); a.ell(74, 140, 12, 5, PARM);   // legs + feet
    a.poly([[30, 60], [90, 60], [100, 120], [20, 120]], [0xd84a5a, 0xa01a2a, 0x5a0a14]);                       // the robe (painted)
    a.poly([[26, 66], [34, 60], [40, 120], [26, 120]], MARB); a.poly([[94, 66], [86, 60], [80, 120], [94, 120]], MARB);   // ermine trim
    for (const [x, y] of [[30, 80], [32, 100], [90, 84], [88, 106]]) a.px(x, y, INK);
    a.line([[90, 70], [106, 50], [110, 30]], PARM[1], 7); a.ell(110, 26, 6, 6, GOLD);                          // sceptre arm
    a.line([[30, 70], [18, 90], [22, 104]], PARM[1], 7);
    head(a, 56, 40, v); crown(a, 50, 22, 16);
    if (v) {                                                                                                  // cracked open: the crystals glow through
      for (const [x, y] of [[44, 120], [62, 78], [50, 16]]) { a.poly([[x - 8, y], [x - 3, y - 9], [x + 4, y - 7], [x + 8, y + 2], [x + 2, y + 9], [x - 6, y + 6]], CRY); a.px(x - 2, y - 4, 0xffffff); }
      a.line([[30, 64], [40, 80], [36, 96]], 0x3a2a10, 2); a.line([[84, 66], [76, 90]], 0x3a2a10, 2); a.line([[60, 30], [66, 44]], 0x3a2a10, 2);
      a.line([[46, 112], [40, 126]], 0x3a2a10, 2);
    } else for (const [x0, y0, x1, y1] of [[34, 70, 40, 84], [80, 72, 86, 88]]) a.line([[x0, y0], [x1, y1]], 0x9a864a);
  });
  pixSprite(scene, 'colhead', 84, 70, a => {
    head(a, 30, 36, 1); crown(a, 26, 18, 15);
    a.poly([[6, 50], [12, 58], [22, 54], [30, 62], [40, 56], [46, 62], [50, 50]], CRY);                        // the snapped neck, glowing
    a.line([[10, 30], [18, 40]], 0x3a2a10, 2); a.line([[40, 24], [46, 32]], 0x3a2a10, 2);
  });
  pixSprite(scene, 'colrubble', 120, 70, a => {
    a.rect(20, 56, 100, 69, MARB[2]); a.rect(16, 52, 104, 58, MARB);
    a.poly([[24, 52], [34, 22], [52, 30], [60, 14], [78, 26], [92, 20], [100, 52]], PARM);
    a.poly([[36, 40], [48, 34], [56, 44]], [0xd84a5a, 0xa01a2a, 0x5a0a14]); for (const [x, y] of [[44, 26], [70, 34], [84, 30]]) a.ell(x, y, 5, 4, PARM[2]);
    a.poly([[54, 18], [60, 12], [66, 18], [60, 24]], CRY);
  });
}

Object.assign(ParmMixin, {
  colossusSetup(e) {
    makeColossusTextures(this); if (typeof makeColossus3 === 'function') makeColossus3(this);   // (v2.94) redrawn: parmboss.js
    e.h = 0; e.vh = 0; e.ch = 150; e.r = 60; e.spr.setOrigin(0.5, 0.978).setTexture('colossus'); e.spr.bsx = e.spr.bsy = 1.35;
    e.cs = { st: 'wake', t: 0, ph: 1, stompCd: 2.5, laserCd: 4, walkDir: 1, lift: 0 };
    e.theta = wrap(this.pl.theta + 0.6);
    this.pp.waves = []; this.pp.beams = [];
  },
  colHitK(e, th, h) {
    const C = e.cs; if (!C || C.st === 'wake' || C.st === 'snap') return 0;
    C.flinch = 0.14;
    if (C.ph === 1) { if (Math.random() < 0.5) this.burst(e.theta, h, 'crumb', 3, 0.6); return 1; }
    if (C.ph === 2) {
      const sc = e.spr.bsy / 1.35, cry = [40, 95, 150].map(v => v * sc), near = cry.some(c => Math.abs(h - c) < 18);
      if (near) { this.burst(e.theta, h, 'spark', 4, 0.8); return 1.6; }
      this.burst(e.theta, h, 'crumb', 2, 0.4); return 0.3;
    }
    return 1;
  },
  colStomp(theta) {
    this.pp.waves.push({ theta, d: 0, dirs: [-1, 1], hit: false });
    this.bang(theta, 4, 40); this.burst(theta, 4, 'crumb', 18, 1.3); this.cameras.main.shake(260, 0.016); Sound.sfx('boom'); Sound.sfx('crash'); buzz([60, 30, 60]);
  },
  colLaser(e, crownH) {
    const P = this.pl, sd = Math.sign(angDiff(P.theta, e.theta)) || 1;
    this.pp.beams.push({ from: e, crownH, a0: wrap(P.theta - sd * 130 / R), a1: wrap(P.theta + sd * 130 / R), t: 0, warn: 0.85, dur: 0.75, hit: false });
    Sound.sfx('charge');
  },
  colossusAI(e, dt, P) {
    const C = e.cs || (this.colossusSetup(e), e.cs), toP = angDiff(P.theta, e.theta), side = Math.sign(toP) || 1;
    C.t += dt;
    const frac = e.hp / e.maxHp;
    if (C.st === 'wake') {                                                 // the statue shudders, cracks, its eye lights up
      { const u = C.t / 2.2; e.xrot = Math.sin(C.t * 46) * 0.035 * u; e.spr.bsy = 1.35 * (1 + 0.03 * u * Math.sin(C.t * 31)); }   // (v3.202) shuddering harder and harder as it comes alive
      if (Math.random() < dt * 12) this.burst(e.theta, rnd(20, 180), 'crumb', 2, 0.6);
      if (C.t > 2.2) { C.st = 'fight'; e.xrot = 0; e.spr.bsy = 1.35; e.spr.setTexture('colossus'); Sound.sfx('growl'); this.banner('IT\'S ALIVE!'); this.cameras.main.shake(400, 0.012); }
      return;
    }
    if (C.ph === 1 && frac < 0.65) { C.ph = 2; e.spr.setTexture('colossus_b'); this.cameras.main.shake(500, 0.02); Sound.sfx('crash'); this.banner('IT\'S CRACKING!'); for (let k = 0; k < 10; k++) this.burst(e.theta, rnd(20, 190), 'crumb', 3, 1); }
    if (C.ph === 2 && frac < 0.3 && C.st !== 'snap') {
      C.st = 'snap'; C.t = 0; this.clearEBullets(); this.pp.beams = [];
      Sound.sfx('crash'); Sound.sfx('boom'); this.cameras.main.shake(700, 0.025); this.banner('ITS HEAD CAME OFF!\n...AND IT\'S STILL COMING!');
      const im = this.add.image(0, 0, 'colrubble').setOrigin(0.5, 0.97).setDepth(4.9); im.bsx = im.bsy = 1.35; this.place(im, e.theta, 0, 0); this.pp.rubble = { im, theta: e.theta };
      e.xrot = undefined; e.spr.setTexture('colhead'); e.spr.setOrigin(0.5, 0.6); e.h = 150; e.vh = 420; e.ch = 30; e.r = 40; e.spr.bsx = e.spr.bsy = 1.5;
    }
    if (C.st === 'snap') { e.vh -= 900 * dt; e.h += e.vh * dt; if (e.h <= 30 && e.vh < 0) { e.h = 30; C.st = 'head'; C.ph = 3; C.hopCd = 0.6; C.spitCd = 1.5; this.colStomp(e.theta); } e.dir = side; e.spr.setFlipX(side < 0); return; }
    if (C.ph < 3) {
      // ---- the statue: plods after you, stomps, crown laser
      const fast = C.ph === 2;
      C.stompCd -= dt; C.laserCd -= dt;
      if (C.lift > 0) {                                                  // a foot's up: the tell
        C.lift -= dt;
        if (C.lift <= 0) { C.slam = 0.3; this.colStomp(wrap(e.theta + side * 30 / R)); }
      } else {
        if (Math.abs(toP) * R > 120) e.theta = wrap(e.theta + side * (fast ? 62 : 46) / R * dt);
        if (C.stompCd <= 0) { C.lift = 0.6; C.stompCd = fast ? 2.4 : 3.3; Sound.sfx('grind'); if (this.bossWarn) this.bossWarn(e, 0.6); }   // (v3.86: the '!' tell)
        else if (C.laserCd <= 0) { this.colLaser(e, 185 * e.spr.bsy / 1.35); if (fast) this.time.delayedCall(900, () => { if (e.hp > 0 && e.cs.ph === 2) this.colLaser(e, 185 * e.spr.bsy / 1.35); }); C.laserCd = fast ? 3.8 : 4.6; }
      }
      e.dir = side; e.spr.setFlipX(side < 0);
      // (v2.94) his frames: the stomp wind-up, the laser (maw wide, eye blazing), a lumbering walk
      const base = C.ph === 2 ? 'colossus_b' : 'colossus', firing = this.pp.beams.some(B => B.from === e && B.t < B.warn + B.dur), walking = C.lift <= 0 && Math.abs(toP) * R > 120;
      if (walking) { C.gait = (C.gait || 0) + dt * (fast ? 3.6 : 2.8); const fr = Math.floor(C.gait) % 4; if (fr !== C.lastFr) { C.lastFr = fr; if (fr % 2 === 0) { this.cameras.main.shake(90, 0.005); Sound.sfx('clunk'); this.burst(wrap(e.theta + side * (fr ? 26 : -8) / R), 3, 'crumb', 5, 0.7); } } }
      // (v3.202) HE MOVES NOW. The walk frames only shift his feet a few pixels, so he read as a still drawing sliding
      // about. On top of the frames his whole body is animated:
      //   walking   a heavy rock from foot to foot, rising on each step and dropping onto it (with a puff of crumbs)
      //   standing  breathing (a slow swell) and a slight sway
      //   stomp     rears back and stretches up through the wind-up, then SLAMS down squashed and springs back
      //   hit       flinches away from the shot
      C.an = (C.an || 0) + dt; C.flinch = Math.max(0, (C.flinch || 0) - dt); C.slam = Math.max(0, (C.slam || 0) - dt);
      let rot = 0, sx = 1, sy = 1, lift = 0;
      if (C.lift > 0) { const u = 1 - C.lift / 0.6, q = Math.sin(u * Math.PI * 0.5); rot = -side * 0.15 * q; sy = 1 + 0.08 * q; sx = 1 - 0.04 * q; lift = 10 * q; }
      else if (walking) { const gp = (C.gait || 0) * Math.PI / 2, st = Math.abs(Math.sin(gp)); rot = Math.sin(gp) * 0.05; sy = 1 + 0.02 * st; lift = 2 * st; }   // (v3.221: the frames carry the walk now - this is just his weight rolling from foot to foot)
      else { sy = 1 + 0.012 * Math.sin(C.an * 2.1); sx = 1 - 0.008 * Math.sin(C.an * 2.1); rot = 0.014 * Math.sin(C.an * 1.4); }
      if (C.slam > 0) { const u = C.slam / 0.3, q = Math.sin(u * Math.PI); sy *= 1 - 0.13 * q; sx *= 1 + 0.08 * q; rot += side * 0.06 * u; }
      if (C.flinch > 0) rot += -side * 0.07 * (C.flinch / 0.14);
      e.xrot = rot; e.spr.bsx = 1.35 * sx; e.spr.bsy = 1.35 * sy; e.h = lift;   // (xrot: main.js hands it to place(), which adds it to the planet's angle; setting rotation here would just be overwritten)
      e.spr.setTexture(C.slam > 0.08 ? base + '_m' : C.lift > 0 ? base + '_s' : firing ? base + (Math.floor(C.an * 11) % 2 ? '_l2' : '_l') : walking ? base + '_k' + (Math.floor((C.gait || 0) * 2) % 8) : base + ['', '_i1', '_i2', '_i3'][Math.floor(C.an * 2.6) % 4]);
    } else {
      // ---- the head: bounces after you in big arcs, a shockwave each landing, spits rubble, crown laser
      e.vh -= 900 * dt; e.h += e.vh * dt; e.theta = wrap(e.theta + (C.vt || 0) / R * dt); C.spin = (C.spin || 0) + (C.vt || 0) / 200 * dt; e.xrot = C.spin;   // (v3.202: the head really tumbles in the air now; its rotation was being overwritten)
      if (e.h <= 30 && e.vh < 0) {
        e.h = 30; e.vh = 0; C.vt = 0; C.spin = 0; e.xrot = Math.sin(C.t * 3) * 0.05;
        if (!C.landed) { C.landed = true; this.colStomp(e.theta); }
        C.hopCd -= dt;
        if (C.hopCd <= 0) { C.landed = false; e.vh = rnd(520, 640); C.vt = side * Math.min(330, Math.abs(toP) * R * 0.9 + 60); C.hopCd = rnd(0.5, 0.9); Sound.sfx('jump'); }
      }
      C.spitCd -= dt;
      if (C.spitCd <= 0) {
        C.spitCd = rnd(1.4, 2);
        for (let k = -1; k <= 1; k++) { const b = this.addEBullet('db_rock', e.theta, e.h + 20, side * (230 + k * 60), 260 + k * 60, 11, 3); b.grav = 700; b.spinV = 8; }
        Sound.sfx('swish');
      }
      C.laserCd -= dt; if (C.laserCd <= 0 && e.h <= 31) { this.colLaser(e, 60); C.laserCd = 4.2; }
      e.dir = side; e.spr.setFlipX(side < 0);
      e.spr.setTexture(e.h > 34 || C.spitCd < 0.35 ? 'colhead_o' : Math.floor(C.t * 8) % 2 ? 'colhead_c' : 'colhead');   // (v3.221: gnashing while it sits)   // screaming through the air, spitting
    }
  },
  // shockwaves and the crown laser (called from parmUpdate; they need to run during the boss)
  colUpdate(dt) {
    const S = this.pp, P = this.pl; if (!S.waves) return;
    for (const W of S.waves) {
      W.d += 330 * dt;
      for (const sd of W.dirs) { const th = wrap(W.theta + sd * W.d / R); if (!W.hit && Math.abs(angDiff(P.theta, th)) * R < 16 && P.h < 24 && P.invuln <= 0) { W.hit = true; this.hurt(); } }
    }
    S.waves = S.waves.filter(W => W.d < 520);
    for (const B of S.beams) {
      B.t += dt;
      if (B.t > B.warn && B.t < B.warn + B.dur && !B.hit) {
        const u = (B.t - B.warn) / B.dur, at = wrap(B.a0 + angDiff(B.a1, B.a0) * u);
        if (Math.abs(angDiff(P.theta, at)) * R < 20 && P.h < 60 && P.invuln <= 0) { B.hit = true; this.hurt(); }
        if (Math.random() < dt * 30) this.burst(at, 2, 'spark', 2, 0.5);
      }
    }
    S.beams = S.beams.filter(B => B.t < B.warn + B.dur + 0.1 && B.from.hp > 0);
  },
  colDraw(g) {
    const S = this.pp, z = this.zoom, t = this.t; if (!S.waves) return;
    for (const W of S.waves) for (const sd of W.dirs) {                    // a rolling ridge of cracked ground
      const th = wrap(W.theta + sd * W.d / R), k = 1 - W.d / 520, a = this.screenPos(th, 0), b = this.screenPos(th, 24 * k + 6);
      g.lineStyle(10 * z, 0xc8a860, 0.9 * k).lineBetween(a.x, a.y, b.x, b.y); g.lineStyle(4 * z, 0xfff0c0, k).lineBetween(a.x, a.y, b.x, b.y);
      if (Math.random() < 0.5) this.burst(th, 4, 'crumb', 1, 0.4);
    }
    for (const B of S.beams) {
      const e = B.from, c = this.screenPos(e.theta, e.h + B.crownH);
      if (B.t < B.warn) { const q = this.screenPos(B.a0, 0); g.lineStyle(1.5 * z, 0xff3a1a, 0.5 + 0.5 * Math.sin(t * 40)).lineBetween(c.x, c.y, q.x, q.y); g.fillStyle(0xff3a1a, 0.6).fillCircle(c.x, c.y, (5 + 3 * Math.sin(t * 30)) * z); }
      else if (B.t < B.warn + B.dur) {
        const u = (B.t - B.warn) / B.dur, at = wrap(B.a0 + angDiff(B.a1, B.a0) * u), q = this.screenPos(at, 0);
        g.lineStyle(12 * z, 0xff3a1a, 0.5).lineBetween(c.x, c.y, q.x, q.y); g.lineStyle(5 * z, 0xfff0a0, 1).lineBetween(c.x, c.y, q.x, q.y);
        g.fillStyle(0xffffff, 0.9).fillCircle(q.x, q.y, 9 * z); g.fillStyle(0xff7a1a, 0.6).fillCircle(q.x, q.y, 16 * z);
      }
    }
    if (S.rubble) this.place(S.rubble.im, S.rubble.theta, 0, 0);
    // (v3.202) his bad eye burns: a red glow that pulses, flaring when a laser's coming
    for (const e of this.enemies) { const C = e.cs; if (!C || e.hp <= 0 || C.st === 'wake' || C.ph >= 3 || C.st === 'snap') continue;
      const sc = e.spr.bsy / 1.35, hot = S.beams.some(B => B.from === e) ? 1 : 0, q = this.screenPos(wrap(e.theta + (e.dir || 1) * 22 * sc / R), e.h + 166 * sc), pu = 0.5 + 0.5 * Math.sin(t * (hot ? 26 : 4));
      g.fillStyle(0xff2a1a, 0.10 + 0.08 * pu + 0.12 * hot).fillCircle(q.x, q.y, (16 + 6 * pu + 10 * hot) * z); g.fillStyle(0xffb080, 0.18 + 0.14 * pu).fillCircle(q.x, q.y, (5 + 2 * pu) * z);
      // (v3.221) once he's cracked the crystals in him throb (the weak points), one after another; molten cheese drips from his jaw
      if (C.ph === 2) [[35, 40], [43, 95], [32, 150]].forEach(([dx, hh], i) => { const c = this.screenPos(wrap(e.theta + (e.dir || 1) * dx * sc / R), e.h + hh * sc), p2 = 0.5 + 0.5 * Math.sin(t * 5 - i * 1.4);
        g.fillStyle(0xffe89a, 0.10 + 0.14 * p2).fillCircle(c.x, c.y, (13 + 7 * p2) * z); g.fillStyle(0xffffff, 0.25 * p2).fillCircle(c.x, c.y, 4 * z); });
      if (Math.random() < 0.05) this.burst(wrap(e.theta + (e.dir || 1) * 60 * sc / R), e.h + 150 * sc, 'spark', 1, 0.25); }
  },

  // ================= THE ESCAPE =================
  parmEscape() {
    Tel.end(this, 'won');
    const P = this.pl, dir = P.facing || 1, S = this.pp;
    this.state = 'rescue'; this.rescue = null; this.clearEBullets(); Sound.jet(false); Sound.music('tense');
    for (const e of this.enemies) { e.quietKill = true; e.hp = 0; }
    S.waves = []; S.beams = [];
    const ship = this.add.image(0, 0, 'ratship').setDepth(6.5); ship.bsx = ship.bsy = 2.4;
    const cow = this.add.image(0, 0, 'bessie').setDepth(6.4).setOrigin(0.5, 1); cow.bsx = cow.bsy = 0.55;
    this.ppEsc = { t: 0, dir, front: wrap(P.theta - dir * 340 / R), ship, cow, st: 'intro', sTheta: wrap(P.theta + dir * 520 / R), sH: 520, ladder: 0, crackT: 2, rockT: 0.6, rocks: [], grab: 0 };
    this.banner('A STATUE?! HA HA HA!\nTOODLE-OO, CHEF!');
    Sound.sfx('ufoFly'); Sound.sfx('moo');
  },
  escHurt() {                                                                // (hurt() is off after a boss: this costs a heart, never the last)
    const P = this.pl; if (P.invuln > 0) return;
    P.hp = Math.max(1, P.hp - 1); this.updateHearts(); P.invuln = 1.2; this.rig.ouch(true); Sound.sfx('hurt'); Sound.sfx(['ouch1', 'ouch2', 'ouch3'][Math.floor(Math.random() * 3)]); this.cameras.main.shake(150, 0.01); buzz(60);
  },
  parmEscapeUpdate(dt) {
    const E = this.ppEsc, P = this.pl, S = this.pp; E.t += dt;
    const dir = E.dir;
    if (E.st === 'intro') {                                                  // the saucer swoops in low, Bessie in the dome
      E.sH += (190 - E.sH) * Math.min(1, dt * 2);
      if (E.t > 2.6) {
        E.st = 'run'; E.t = 0; Sound.music('final'); Sound.sfx('crash'); Sound.sfx('boom'); this.cameras.main.shake(900, 0.02);
        this.banner('THE PLANET\'S SPLITTING!\nCATCH THAT SAUCER!');
      }
    } else if (E.st === 'run') {
      // the saucer pulls away slower than you can run; its ladder dangles down
      E.sTheta = wrap(E.sTheta + dir * 150 / R * dt); E.ladder = Math.min(1, E.ladder + dt);
      E.sH = 190 + Math.sin(this.t * 2) * 10;
      // the collapse front chases you
      const gap = angDiff(P.theta, E.front) * dir * R, sp = gap > 260 ? 260 : gap > 140 ? 210 : 170;
      E.front = wrap(E.front + dir * sp / R * dt);
      if (gap < 0 && P.invuln <= 0) {                                         // it caught you: down you go... and you're thrown clear, a heart lighter
        this.escHurt(); this.banner('AAAARGH!'); P.theta = wrap(E.front + dir * 140 / R); P.h = 60; P.vh = 420; P.invuln = Math.max(P.invuln, 1.4);
      }
      if (Math.random() < dt * 30) this.burst(E.front, 4, 'crumb', 2, 1.2);
      if (Math.random() < dt * 4) this.cameras.main.shake(80, 0.008);
      // chasms open up ahead, rubble rains down
      E.crackT -= dt;
      if (E.crackT <= 0) {
        E.crackT = rnd(2, 3);
        const th = wrap(P.theta + dir * rnd(220, 340) / R);
        if (Math.abs(angDiff(th, E.sTheta)) * R > 120) S.cracks.push({ theta: th, half: 30 / R, st: 'crack', t: 0.9 });
      }
      for (const C of S.cracks) {
        C.t -= dt;
        if (C.st === 'crack' && C.t <= 0) { C.st = 'open'; C.t = 99; C.cr = { theta: C.theta, half: C.half, kind: 'pit', pp: true }; this.craters.push(C.cr); this.burst(C.theta, 6, 'crumb', 16, 1.2); Sound.sfx('crash'); this.cameras.main.shake(150, 0.01); }
      }
      E.rockT -= dt;
      if (E.rockT <= 0) {
        E.rockT = rnd(0.5, 0.9);
        const tx = ['pp_column', 'pp_head', 'pp_dome', 'db_rock'][Math.floor(Math.random() * 4)], spr = this.add.image(0, 0, tx).setDepth(7); spr.bsx = spr.bsy = rnd(1.3, 1.9);
        E.rocks.push({ theta: wrap(P.theta + dir * rnd(60, 360) / R), h: 460, vh: -150, spr, rot: 0, rv: rnd(-6, 6) });
      }
      for (let i = E.rocks.length - 1; i >= 0; i--) {
        const K = E.rocks[i]; K.vh -= 600 * dt; K.h += K.vh * dt; K.rot += K.rv * dt; this.place(K.spr, K.theta, K.h, K.rot);
        if (K.h <= 0) { this.burst(K.theta, 4, 'crumb', 10, 1); this.bang(K.theta, 6, 20); Sound.sfx('clunk'); if (Math.abs(angDiff(P.theta, K.theta)) * R < 30 && P.h < 40 && P.invuln <= 0) this.escHurt(); K.spr.destroy(); E.rocks.splice(i, 1); }
      }
      // grab the ladder!
      const lx = Math.abs(angDiff(P.theta, E.sTheta)) * R, ladBot = E.sH - 60 - 70 * E.ladder;
      if (lx < 34 && P.h + 40 > ladBot) {
        E.st = 'grab'; E.t = 0; Sound.sfx('power'); Sound.say && Sound.say('woohoo', { force: true });
        this.banner('GOT YOU!\nHANG ON, BESSIE!'); this.cameras.main.flash(200, 255, 240, 200);
      }
    } else if (E.st === 'grab') {                                             // up and away, Chris hanging off the ladder
      E.sH += (120 + E.t * 260) * dt; E.sTheta = wrap(E.sTheta + dir * 260 / R * dt);
      P.theta = E.sTheta; P.h = E.sH - 60 - 70; P.vh = 0; P.vx = 0; P.invuln = 5;
      if (E.t > 0.5 && !E.split) { E.split = true; Sound.sfx('boom'); Sound.sfx('crash'); this.cameras.main.shake(1500, 0.03); }
      if (E.t > 2.4 && !E.out) {
        E.out = true;
        Progress.beat(this.levelId); const RK = this.levelRank(); Progress.setRank(this.levelId, RK.r);
        this.cameras.main.fadeOut(700, 255, 255, 255);
        this.time.delayedCall(750, () => this.scene.restart({ level: 10, autostart: true, fromPrime: true }));
      }
    }
    // draw the saucer + Bessie + the ladder
    this.place(E.ship, E.sTheta, E.sH, Math.sin(this.t * 3) * 0.06);
    this.place(E.cow, E.sTheta, E.sH + 10, 0);
    if (E.cow.depth > E.ship.depth) E.cow.setDepth(E.ship.depth - 0.1);
  },
  parmEscapeDraw(g) {
    const E = this.ppEsc; if (!E) return;
    const z = this.zoom, t = this.t, vt = this.viewT(), vh = this.visHalf + 0.2;
    // behind the collapse front: the ground's gone - a great dark rift down to the glowing core
    if (E.st !== 'intro') {
      const n = 24, top = [], bot = [];
      for (let k = 0; k <= n; k++) { const th = wrap(E.front - E.dir * (k / n) * 1.2); top.push(this.screenPos(th, 2)); bot.unshift(this.screenPos(th, -160)); }
      g.fillStyle(0x0a0204, 1).fillPoints(top.concat(bot), true);
      const glow = []; for (let k = 0; k <= n; k++) glow.push(this.screenPos(wrap(E.front - E.dir * (k / n) * 1.2), -120 + Math.sin(t * 3 + k) * 6));
      g.lineStyle(10 * z, 0xff5a1a, 0.5).strokePoints(glow, false); g.lineStyle(3 * z, 0xffd23f, 0.7).strokePoints(glow, false);
      const e0 = this.screenPos(E.front, 0), e1 = this.screenPos(E.front, -50); g.lineStyle(4 * z, 0xffb03a, 0.9).lineBetween(e0.x, e0.y, e1.x, e1.y);
    }
    // the ladder
    if (E.ladder > 0) {
      const a = this.screenPos(E.sTheta, E.sH - 30), b = this.screenPos(E.sTheta, E.sH - 60 - 70 * E.ladder), sw = Math.sin(t * 3) * 6 * z;
      g.lineStyle(3 * z, 0x8a94a6, 1).lineBetween(a.x - 6 * z, a.y, b.x - 6 * z + sw, b.y).lineBetween(a.x + 6 * z, a.y, b.x + 6 * z + sw, b.y);
      for (let k = 1; k < 8; k++) { const u = k / 8, x = a.x + (b.x + sw - a.x) * u, y = a.y + (b.y - a.y) * u; g.lineStyle(2 * z, 0xc8d0dc, 1).lineBetween(x - 6 * z, y, x + 6 * z, y); }
      if (E.st === 'run' && Math.floor(t * 4) % 2) { g.lineStyle(2 * z, 0xffd23f, 0.9).strokeCircle(b.x + sw, b.y, 14 * z); }
    }
  },
});
