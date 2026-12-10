// =====================================================================================================================
//  chef.js - CHEF'S BREAK : Chris cooks between waves
//  ------------------------------------------------------------------------------------------------------------------
//  Once a level, after a wave is cleared (wave 2 normally), the fight stops for a breather: the world dims, a little
//  kitchen drops in front of it - a tiled wall, a worktop, a camping hob - and Chris stands behind the counter with a
//  frying pan instead of his gun.
//    1. CATCH (up to 12 s): ingredients tumble down - bread, cheese, ham, tomato, gherkin - and the odd bit of rat junk
//       (an old boot, a sock, a fish skeleton). Walk left and right to catch them in the pan. Junk knocks the top layer
//       off. Six layers fills the pan and ends the catch early.
//    2. COOK: he takes the pan to the hob, the layers squash into a toastie, and a gauge fills from pale to golden to
//       burnt. Tap (fire / jump / bash) to FLIP it when it's golden. Two sides.
//    3. THE DISH: it's plated up and Chris eats it. A good dish heals and gives something for the fight ahead; a bad one
//       just gives a few points - nothing is ever taken away (depth, not difficulty).
//  The world is frozen the whole time (Level1.update hands the frame to chefUpdate), so nothing can hurt him.
//  Everything here is HUD depth (19.5 - 19.8): crisp, unlit, under the hearts and score, under the steady gravity-flip
//  camera's line. Mixed into Level1 (ChefMixin). Hooks in main.js: chefInit (level set-up), chefWant/chefStart
//  (updateWaves, instead of nextWave once), chefUpdate (update, while state === 'chef').
// =====================================================================================================================
const CHEF = {
  catchT: 12, need: 6,                 // seconds of catching at most; layers that fill the pan
  every: [0.5, 0.78], fall: [105, 150],   // seconds between drops; fall speed (world units / s)
  junkK: 0.24,                         // how much of what falls is rat junk
  speed: 310,                          // Chris's walking speed behind the counter (world units / s)
  cook: 0.36,                          // how fast a side cooks (gauge per second: burnt at 1 after ~2.8 s)
  gold: [0.42, 0.74], perfect: [0.52, 0.66],   // the golden part of the gauge, and the perfect bit in its middle
  D: 19.5                              // base depth (HUD: see pixellook PX_HUD_DEPTH 19, gflip GV.hudDepth 19.8)
};
const CHEF_GOOD = ['bread', 'cheese', 'ham', 'tomato', 'pickle'];
const CHEF_JUNK = ['boot', 'sock', 'bone'];
// the dishes, worst to best: [name, stars]
const CHEF_DISH = [['BURNT TOASTIE', 0], ['CHEESE TOASTIE', 1], ['CROQUE MONSIEUR', 2], ['GOLDEN CROQUE', 3]];

function makeChefArt(scene) {
  if (madeTex(scene, 'ck_pan')) return;
  const INK = 0x1a1020, IRON = [0x8a90a2, 0x4a5062, 0x262a36], WOOD = [0xd09a5a, 0x9a6634, 0x5e3a1c];
  const BREAD = [0xf8d898, 0xe0a858, 0xa86a2c], CHZ = [0xfff0a0, 0xf8c840, 0xc08a20], HAM = [0xffb0b8, 0xf07888, 0xb04858];
  const TOM = [0xff7a5a, 0xe0301a, 0x8a1010], PCK = [0xb8e070, 0x6aa83a, 0x3a6a20];
  // the frying pan, held like his gun: the grip is the handle (the rig hangs it at 15/26 of its height)
  pixSprite(scene, 'ck_pan', 44, 24, a => {
    a.rect(0, 12, 17, 15, WOOD[1]); a.line([[1, 12], [16, 12]], WOOD[0]); a.line([[1, 15], [16, 15]], WOOD[2]);
    a.px(3, 13, INK); a.px(3, 14, INK);                                            // the hanging hole
    a.poly([[15, 9], [43, 9], [39, 17], [19, 17]], IRON);
    a.line([[15, 9], [43, 9]], 0xc8cede); a.line([[17, 10], [41, 10]], IRON[0]);   // the rim, catching the light
    a.line([[20, 16], [38, 16]], IRON[2]);
  });
  pixSprite(scene, 'ck_none', 2, 2, () => {});
  // the ingredients, falling (about Chris's head size)
  pixSprite(scene, 'ck_bread', 22, 20, a => {                                     // a slice of bread: crust round a soft middle
    a.ell(6, 6, 6, 5, BREAD); a.ell(15, 6, 6, 5, BREAD); a.rrect(1, 5, 20, 19, 2, BREAD);
    a.ell(6, 7, 4, 3, 0xfff0d0); a.ell(15, 7, 4, 3, 0xfff0d0); a.rect(4, 7, 17, 16, 0xfff0d0);
    for (const [x, y] of [[7, 10], [13, 12], [10, 15], [15, 9], [6, 14]]) a.px(x, y, 0xe8d0a0);
  });
  pixSprite(scene, 'ck_cheese', 22, 16, a => {                                    // a wedge of cheese with holes
    a.poly([[1, 15], [21, 15], [21, 4], [3, 10]], CHZ); a.poly([[3, 10], [21, 4], [21, 1], [12, 3]], 0xfff6c0);
    a.ell(8, 12, 2, 1, CHZ[2]); a.ell(16, 9, 2, 2, CHZ[2]); a.px(13, 13, CHZ[2]); a.px(19, 13, CHZ[2]);
  });
  pixSprite(scene, 'ck_ham', 22, 16, a => {                                       // a round slice of ham, fat rind
    a.ell(11, 8, 10, 7, [0xfff0f0, 0xf0d0d0, 0xc8a0a0]); a.ell(11, 8, 8, 5, HAM);
    a.line([[6, 6], [9, 5]], 0xffd0d8); a.line([[12, 10], [15, 9]], HAM[2]);
  });
  pixSprite(scene, 'ck_tomato', 20, 18, a => {                                    // a tomato, a green star on top
    a.ell(10, 10, 9, 7, TOM); a.ell(7, 7, 2, 1, 0xffc0a8);
    a.poly([[10, 2], [12, 4], [15, 3], [13, 5], [10, 6], [7, 5], [5, 3], [8, 4]], PCK); a.line([[10, 0], [10, 3]], PCK[2]);
  });
  pixSprite(scene, 'ck_pickle', 22, 14, a => {                                    // a fat gherkin, warty
    a.ell(11, 7, 10, 5, PCK);
    for (const [x, y] of [[5, 5], [9, 4], [14, 5], [17, 7], [7, 9], [12, 9]]) a.px(x, y, PCK[0]);
    a.line([[4, 6], [8, 4]], 0xe0ffa8);
  });
  pixSprite(scene, 'ck_boot', 22, 20, a => {                                      // an old rat boot, sole flapping
    a.rrect(4, 1, 12, 14, 2, [0x8a6a4a, 0x5a4030, 0x3a2818]); a.rrect(4, 10, 20, 16, 3, [0x8a6a4a, 0x5a4030, 0x3a2818]);
    a.line([[5, 18], [21, 17]], 0x2a2420, 2); a.line([[6, 4], [11, 4]], 0xc8b8a0); a.line([[6, 7], [11, 7]], 0xc8b8a0);
    a.px(15, 12, 0x3a2818); a.px(17, 13, 0x3a2818);
  });
  pixSprite(scene, 'ck_sock', 18, 20, a => {                                      // a stripy sock, very worn
    a.rrect(3, 0, 10, 15, 2, [0xf0f0e8, 0xc8c8c0, 0x909088]); a.rrect(3, 11, 16, 18, 3, [0xf0f0e8, 0xc8c8c0, 0x909088]);
    a.rect(3, 2, 10, 3, 0xd04a4a); a.rect(3, 6, 10, 7, 0x4a6ad0); a.ell(14, 15, 1, 1, 0x7a6a50); a.px(6, 14, 0x9aa060);
  });
  pixSprite(scene, 'ck_bone', 24, 12, a => {                                      // an anchovy skeleton
    a.poly([[0, 2], [5, 6], [0, 10]], 0xe8e4d8); a.line([[4, 6], [19, 6]], 0xe8e4d8);
    for (let x = 7; x <= 17; x += 3) a.line([[x, 2], [x + 1, 10]], 0xd0ccc0);
    a.ell(20, 6, 3, 4, [0xf8f4e8, 0xe0dcd0, 0xa8a498]); a.px(21, 5, INK);
  });
  // the same things as flat layers in the pan (24 wide, 4-5 tall)
  pixSprite(scene, 'ck_l_bread', 26, 5, a => { a.rrect(0, 0, 25, 4, 1, BREAD); a.rect(2, 1, 23, 2, 0xfff0d0); });
  pixSprite(scene, 'ck_l_cheese', 26, 5, a => { a.rect(0, 0, 25, 2, CHZ[1]); a.line([[0, 0], [25, 0]], CHZ[0]); a.rect(3, 3, 4, 4, CHZ[1]); a.rect(14, 3, 15, 4, CHZ[1]); a.px(21, 3, CHZ[1]); });
  pixSprite(scene, 'ck_l_ham', 26, 4, a => { a.rrect(0, 0, 25, 3, 1, HAM); a.line([[1, 0], [24, 0]], 0xfff0f0); });
  pixSprite(scene, 'ck_l_tomato', 26, 4, a => { for (const x of [3, 12, 21]) a.ell(x, 1, 3, 2, TOM); });
  pixSprite(scene, 'ck_l_pickle', 26, 4, a => { for (const x of [5, 16]) a.ell(x, 1, 4, 2, PCK); });
  // the toastie as it cooks: pale, golden, dark, burnt
  const toast = (key, top, mid, low, burnt) => pixSprite(scene, key, 30, 12, a => {
    a.rrect(0, 0, 29, 5, 2, [top, mid, low]); a.rrect(0, 6, 29, 11, 2, [top, mid, low]);
    a.rect(1, 5, 28, 6, CHZ[1]); a.rect(4, 7, 6, 8, CHZ[1]); a.rect(18, 7, 19, 9, CHZ[0]); a.px(24, 7, CHZ[1]);   // cheese oozing out the side
    if (!burnt) { for (const x of [5, 11, 17, 23]) a.line([[x, 1], [x + 3, 4]], low); }    // grill lines
    else { for (const [x, y] of [[4, 2], [12, 1], [20, 3], [25, 2], [8, 9], [22, 9]]) a.px(x, y, 0x5a5a5a); }
  });
  toast('ck_toast0', 0xfff0d0, 0xf8d898, 0xe0b070);
  toast('ck_toast1', 0xffd870, 0xf0a838, 0xb86a1c);
  toast('ck_toast2', 0xd08a40, 0xa05a20, 0x6a3410);
  toast('ck_toast3', 0x5a4030, 0x3a2a20, 0x1a1410, true);
  // the kitchen: wall tiles, worktop, cupboards, the hob and its flame
  pixSprite(scene, 'ck_tile', 24, 24, a => {
    a.rect(0, 0, 23, 23, 0x8a7a6a); a.rect(0, 0, 22, 22, 0xf0e6cc); a.rect(1, 1, 21, 21, 0xe4d8b8);
    a.line([[1, 1], [21, 1]], 0xfff8e4); a.line([[1, 1], [1, 21]], 0xfff8e4); a.line([[2, 21], [21, 21]], 0xcabc98); a.line([[21, 2], [21, 21]], 0xcabc98);
    a.px(17, 5, 0xfff8e4); a.px(18, 4, 0xfff8e4);
  });
  pixSprite(scene, 'ck_tile2', 24, 24, a => {                                    // every so often a blue tile with a cheese on it
    a.rect(0, 0, 23, 23, 0x8a7a6a); a.rect(0, 0, 22, 22, 0x6a8ad8); a.rect(1, 1, 21, 21, 0x5a78c8);
    a.line([[1, 1], [21, 1]], 0x9ab4f0); a.line([[1, 1], [1, 21]], 0x9ab4f0);
    a.poly([[4, 17], [18, 17], [18, 8], [6, 12]], CHZ); a.px(9, 14, CHZ[2]); a.px(14, 12, CHZ[2]); a.px(12, 15, CHZ[2]);
  });
  pixSprite(scene, 'ck_wood', 32, 12, a => {
    a.rect(0, 0, 31, 11, WOOD[1]); a.rect(0, 0, 31, 1, WOOD[0]); a.rect(0, 10, 31, 11, WOOD[2]);
    a.line([[2, 4], [12, 4]], WOOD[2]); a.line([[16, 6], [29, 6]], WOOD[2]); a.line([[5, 8], [10, 8]], WOOD[0]);
  });
  pixSprite(scene, 'ck_cab', 48, 40, a => {                                      // cupboard doors, a knob each
    a.rect(0, 0, 47, 39, 0x5e3a1c); a.rrect(2, 2, 22, 37, 1, [0xb07a40, 0x8a5a2c, 0x5e3a1c]); a.rrect(25, 2, 45, 37, 1, [0xb07a40, 0x8a5a2c, 0x5e3a1c]);
    a.rect(5, 5, 19, 34, 0x9a6634); a.rect(28, 5, 42, 34, 0x9a6634);
    a.ell(19, 20, 1, 1, [0xffe080, 0xd0a030, 0x806010]); a.ell(28, 20, 1, 1, [0xffe080, 0xd0a030, 0x806010]);
  });
  pixSprite(scene, 'ck_hob', 64, 14, a => {                                      // a little camping hob
    a.rrect(0, 4, 63, 13, 2, [0xd8dce8, 0x9aa0b4, 0x5a6074]); a.rect(2, 6, 61, 6, 0xf0f4ff);
    a.ell(32, 3, 14, 2, IRON); a.line([[20, 3], [44, 3]], 0x3a3a48);
    a.ell(8, 10, 2, 2, [0xff7060, 0xd03020, 0x801010]); a.ell(56, 10, 2, 2, [0xff7060, 0xd03020, 0x801010]);
  });
  for (let f = 0; f < 2; f++) pixSprite(scene, 'ck_flame' + f, 28, 14, a => {     // blue gas flames, two frames
    for (let k = 0; k < 6; k++) { const x = 2 + k * 5, hgt = 6 + ((k + f) % 3) * 3; a.poly([[x, 13], [x + 2, 13 - hgt], [x + 4, 13]], [0xc8f0ff, 0x4aa8ff, 0x2050c0]); a.px(x + 2, 12, 0xffffff); }
  });
  // things hanging off the rail along the top of the wall
  pixSprite(scene, 'ck_ladle', 14, 34, a => { a.line([[7, 0], [7, 2]], 0x5a5a6a); a.rect(6, 3, 8, 24, 0xa8aebe); a.line([[6, 3], [6, 24]], 0xdfe6f0); a.ell(7, 28, 6, 4, [0xdfe6f0, 0x9aa4b4, 0x5a6272]); a.ell(7, 27, 4, 2, 0x5a6272); });
  pixSprite(scene, 'ck_whisk', 12, 34, a => { a.line([[6, 0], [6, 2]], 0x5a5a6a); a.rect(5, 3, 7, 14, WOOD[1]); a.line([[5, 3], [5, 14]], WOOD[0]);
    for (const dx of [-5, -2, 2, 5]) a.line([[6, 15], [6 + dx, 23], [6 + Math.round(dx * 0.8), 30], [6, 33]], 0xc8cede); });
  pixSprite(scene, 'ck_spat', 14, 34, a => { a.line([[7, 0], [7, 2]], 0x5a5a6a); a.rect(6, 3, 8, 18, WOOD[1]); a.line([[6, 3], [6, 18]], WOOD[0]); a.rrect(2, 19, 12, 33, 1, [0xdfe6f0, 0x9aa4b4, 0x5a6272]);
    for (const x of [5, 7, 9]) a.line([[x, 22], [x, 30]], 0x5a6272); });
  pixSprite(scene, 'ck_pot', 26, 24, a => { a.line([[13, 0], [13, 3]], 0x5a5a6a); a.line([[7, 6], [13, 3], [19, 6]], 0x5a5a6a); a.rrect(3, 7, 22, 22, 2, [0xff9a5a, 0xd8602a, 0x8a3414]);
    a.rect(1, 7, 24, 8, 0xffb080); a.rect(0, 11, 2, 13, 0x8a3414); a.rect(23, 11, 25, 13, 0x8a3414); a.line([[6, 10], [6, 19]], 0xffc0a0); });
  pixSprite(scene, 'ck_garlic', 14, 38, a => { a.line([[7, 0], [7, 36]], 0xc8a868);
    for (let k = 0; k < 4; k++) { const y = 6 + k * 8, x = 7 + (k % 2 ? 2 : -2); a.ell(x, y, 4, 4, [0xffffff, 0xece4d8, 0xb8ac98]); a.line([[x, y - 4], [x, y + 3]], 0xd8ccb8); } });
  // the doneness gauge: pale, golden (the perfect bit brightest), dark, burnt
  pixSprite(scene, 'ck_gauge', 100, 10, a => {
    a.rect(0, 0, 99, 9, INK);
    for (let x = 1; x < 99; x++) {
      const d = (x - 1) / 97, c = d < CHEF.gold[0] ? 0xf8e8b8 : d < CHEF.perfect[0] ? 0xf8c040 : d < CHEF.perfect[1] ? 0xffe060 : d < CHEF.gold[1] ? 0xf8c040 : d < 0.88 ? 0x9a5a20 : 0x3a2a20;
      a.line([[x, 1], [x, 8]], c);
    }
    a.line([[1, 1], [98, 1]], 0xffffff);
    for (const d of [CHEF.perfect[0], CHEF.perfect[1]]) { const x = Math.round(1 + d * 97); a.line([[x, 1], [x, 8]], 0xffffff); }
  });
  pixSprite(scene, 'ck_tick', 13, 11, a => { a.poly([[0, 0], [12, 0], [6, 9]], [0xffffff, 0xe0e0f0, 0xa0a0c0]); });
  pixSprite(scene, 'ck_plate', 56, 10, a => { a.ell(28, 4, 27, 4, [0xffffff, 0xe0e4f0, 0xa0a8c0]); a.ell(28, 3, 19, 2, 0xf4f6ff); a.rect(16, 7, 40, 9, 0xa0a8c0); });
  pixSprite(scene, 'ck_star', 13, 12, a => { a.poly([[6, 0], [8, 4], [12, 4], [9, 7], [10, 11], [6, 9], [2, 11], [3, 7], [0, 4], [4, 4]], [0xfff6a0, 0xffd23f, 0xc08a10]); });
  pixSprite(scene, 'ck_star0', 13, 12, a => { a.poly([[6, 0], [8, 4], [12, 4], [9, 7], [10, 11], [6, 9], [2, 11], [3, 7], [0, 4], [4, 4]], [0x6a6070, 0x4a4050, 0x2a2430]); });
  pixSprite(scene, 'ck_puff', 8, 8, a => { a.ell(4, 4, 3, 3, [0xe0e0e8, 0xa8a8b4, 0x707080]); });
}

const ChefMixin = {
  chefInit() { this.chefDone = false; this.ck = null; },

  // is now the moment? once a level, after wave 2 (or the first clear after that, if the moon is mid-flip)
  chefWant() {
    if (this.chefDone || this.ck || this.camp || this.training || !this.def || this.def.cave || this.def.gorge || this.def.chef === false || this.ic) return false;
    if (typeof Rush !== 'undefined' && Rush.on) return false;
    if (!this.waves || this.waves.length < 4 || this.waveIdx < 1 || this.waveIdx + 1 >= this.waves.length) return false;
    if (this.gv && this.gv.st !== 'idle') return false;
    return this.state === 'play' && this.pl && this.pl.hp > 0;
  },

  chefStart() {
    makeChefArt(this);
    this.chefDone = true; this.state = 'chef';
    const W = this.W, H = this.H, z = this.zoom, D = CHEF.D;
    const half = Math.min(W * 0.28, 250), kx0 = Math.round(W / 2 - half), kx1 = Math.round(W / 2 + half);
    const ky0 = Math.round(Math.max(84, H * 0.29)), cy = Math.round(H * 0.75);
    const objs = [], add = o => { objs.push(o); return o; };
    const C = this.ck = { st: 'in', t: 0, kx0, kx1, ky0, cy, objs, items: [], layers: [], good: 0, flips: [], side: 0, done: 0, spawnT: 0.8, catchT: CHEF.catchT,
      x: W / 2, vx: 0, fireWas: true, puffT: 0, hissT: 0, panX: W / 2, panY: cy - 30 };
    C.dim = add(this.add.rectangle(0, 0, W, H, 0x0a0614, 1).setOrigin(0).setDepth(D).setAlpha(0));
    // the kitchen: tiled wall, a shelf along the top, the worktop and the cupboards under it
    C.wall = add(this.add.tileSprite(kx0, ky0, kx1 - kx0, cy - ky0, 'ck_tile').setOrigin(0).setTileScale(z).setDepth(D + 0.01));
    for (let i = 0; i < 5; i++) {                                               // a few blue cheese tiles, scattered
      const ts = 24 * z, cols = Math.floor((kx1 - kx0) / ts), rows = Math.floor((cy - ky0) / ts);
      const gx = (i * 7 + 3) % Math.max(1, cols), gy = (i * 3 + 1) % Math.max(1, rows);
      add(this.add.image(kx0 + gx * ts, ky0 + gy * ts, 'ck_tile2').setOrigin(0).setScale(z).setDepth(D + 0.015));
    }
    add(this.add.tileSprite(kx0 - 8, ky0 - 8 * z, kx1 - kx0 + 16, 12 * z, 'ck_wood').setOrigin(0).setTileScale(z).setDepth(D + 0.02));
    { const hang = ['ck_ladle', 'ck_whisk', 'ck_spat', 'ck_pot', 'ck_garlic'], n = Math.max(3, Math.floor((kx1 - kx0) / (70 * z)));
      for (let i = 0; i < n; i++) { if (i === Math.floor(n / 2)) continue;                 // (the middle stays clear for the words)
        add(this.add.image(Math.round(kx0 + (i + 0.5) * (kx1 - kx0) / n), ky0 + 3 * z, hang[i % hang.length]).setOrigin(0.5, 0).setScale(z).setDepth(D + 0.03)); } }
    C.counter = add(this.add.tileSprite(kx0 - 14, cy, kx1 - kx0 + 28, 12 * z, 'ck_wood').setOrigin(0).setTileScale(z).setDepth(D + 0.2));
    add(this.add.tileSprite(kx0 - 8, cy + 12 * z, kx1 - kx0 + 16, H - cy, 'ck_cab').setOrigin(0).setTileScale(z).setDepth(D + 0.2));
    C.hob = add(this.add.image(W / 2, cy + 1, 'ck_hob').setOrigin(0.5, 1).setScale(z).setDepth(D + 0.21));
    C.flame = add(this.add.image(W / 2, cy - 2 * z, 'ck_flame0').setOrigin(0.5, 1).setScale(z).setDepth(D + 0.205).setVisible(false));
    // Chris, behind the counter, with the pan
    C.rig = new ChrisRig(this); C.rig.root.setDepth(D + 0.1);
    C.rig.setWeapon({ gunTex: 'ck_pan', tipTex: 'ck_none' }); C.rig.gun.setScale(1);
    C.P = { h: 0, floor: 0, vh: 0, vx: 0, thrusting: false, firing: 0, aimA: 0, power: 0, duck: false, facing: 1 };
    C.toast = add(this.add.image(0, 0, 'ck_toast0').setOrigin(0.5, 1).setScale(z).setDepth(D + 0.15).setVisible(false));
    // the gauge (cooking only) and the words
    C.gauge = add(this.add.image(W / 2, ky0 + 30 * z, 'ck_gauge').setScale(z).setDepth(D + 0.25).setVisible(false));
    C.tick = add(this.add.image(0, C.gauge.y - 4 * z, 'ck_tick').setOrigin(0.5, 1).setScale(z).setDepth(D + 0.26).setVisible(false));
    const txt = (y, s, size, col) => add(this.add.text(W / 2, y, s, { fontFamily: PIXEL, fontSize: size + 'px', color: col, stroke: '#1a1020', strokeThickness: 4 }).setOrigin(0.5).setDepth(D + 0.28));
    C.title = txt(ky0 - 22, "CHEF'S BREAK!", 16, '#ffd23f').setAlpha(0);
    C.hint = txt(ky0 + 14, 'CATCH!', 9, '#ffffff').setAlpha(0);
    C.pips = [];                                                                // six little pips: how full the pan is
    for (let i = 0; i < CHEF.need; i++) C.pips.push(add(this.add.image(W / 2 + (i - (CHEF.need - 1) / 2) * 15 * z, ky0 + 30 * z, 'ck_star0').setScale(z * 0.8).setDepth(D + 0.27).setAlpha(0)));
    C.timer = add(this.add.rectangle(W / 2, ky0 + 2, kx1 - kx0 - 20, 3, 0xffd23f, 1).setOrigin(0.5, 0).setDepth(D + 0.27).setAlpha(0));
    if (this.rig && this.rig.root) { C.hidRig = this.rig.root.visible; this.rig.root.setVisible(false); }
    this.tweens.add({ targets: C.dim, alpha: 0.72, duration: 400 });
    for (const o of objs) if (o !== C.dim && o !== C.title && o !== C.hint && !C.pips.includes(o) && o !== C.timer && o.visible) { const y = o.y; o.y -= H; this.tweens.add({ targets: o, y, duration: 520, ease: 'Back.easeOut' }); }
    this.tweens.add({ targets: [C.title, C.hint, C.timer, ...C.pips], alpha: 1, duration: 300, delay: 350 });
    Sound.sfx('whoosh'); Sound.sfx('ding');
  },

  // where the middle of the pan is on screen (the food sits on it)
  chefPanPt() {
    const C = this.ck, g = C.rig.gun;
    const m = g.getWorldTransformMatrix(), p = m.transformPoint(29 - g.displayOriginX, 8 - g.displayOriginY);
    C.panX = p.x; C.panY = p.y; return p;
  },

  chefPop(x, y, s, col) {
    const t = this.add.text(x, y, s, { fontFamily: PIXEL, fontSize: '9px', color: col, stroke: '#1a1020', strokeThickness: 3 }).setOrigin(0.5).setDepth(CHEF.D + 0.29);
    this.tweens.add({ targets: t, y: y - 26, alpha: 0, duration: 800, delay: 250, onComplete: () => t.destroy() });
  },

  chefPuff(x, y) {
    const C = this.ck, z = this.zoom, p = this.add.image(x + rnd(-8, 8) * z, y, 'ck_puff').setScale(z).setDepth(CHEF.D + 0.16).setAlpha(0.85);
    C.objs.push(p);
    this.tweens.add({ targets: p, y: y - rnd(30, 50) * z, x: p.x + rnd(-10, 10) * z, alpha: 0, duration: rnd(600, 900), onComplete: () => p.setVisible(false) });
  },

  chefUpdate(dt, inp) {
    const C = this.ck; if (!C) return;
    const z = this.zoom, W = this.W, P = C.P;
    C.t += dt;
    const press = !!(inp.fire || inp.jump || inp.melee), tap = press && !C.fireWas; C.fireWas = press;
    // ---- Chris walks behind the counter (or is walked to the hob)
    let want = 0;
    if (C.st === 'catch') want = (inp.left ? -1 : 0) + (inp.right ? 1 : 0);
    if (C.st === 'catch' && inp.mvx !== undefined && Math.abs(inp.mvx) > 0.15) want = Math.max(-1, Math.min(1, inp.mvx * 1.4));
    if (C.st === 'walk') { const dx = C.hobX - C.x; want = Math.abs(dx) < 3 ? 0 : Math.sign(dx) * Math.min(1, Math.abs(dx) / 30); if (!want) { C.x = C.hobX; P.facing = 1; } }
    const tgt = want * CHEF.speed * z;
    C.vx += (tgt - C.vx) * Math.min(1, dt * (want ? 14 : 18));
    C.x = Math.max(C.kx0 + 26 * z, Math.min(C.kx1 - 56 * z, C.x + C.vx * dt));
    if (Math.abs(C.vx) > 20 * z && C.st === 'catch') P.facing = C.vx > 0 ? 1 : -1;
    P.vx = C.vx / z;
    P.aimA += ((C.flipT > 0 ? 0.75 : 0) - P.aimA) * Math.min(1, dt * 18); if (C.flipT > 0) C.flipT -= dt;
    C.rig.update(P, dt, C.x, C.cy + 30 * z, z, 1, 0);
    const pt = this.chefPanPt();
    // ---- the stack of layers in the pan follows it
    let sy = pt.y;
    for (const L of C.layers) { L.setPosition(Math.round(pt.x), Math.round(sy)); sy -= (L.height - 1) * z; }
    // ---- the phases
    if (C.st === 'in' && C.t > 0.9) { C.st = 'catch'; C.t = 0; }
    else if (C.st === 'catch') {
      C.catchT -= dt; C.timer.width = Math.max(0, (C.kx1 - C.kx0 - 20) * C.catchT / CHEF.catchT);
      C.spawnT -= dt;
      if (C.spawnT <= 0 && C.catchT > 1.2) {
        C.spawnT = rnd(CHEF.every[0], CHEF.every[1]);
        const junk = C.items.length > 2 && Math.random() < CHEF.junkK, kind = junk ? CHEF_JUNK[Math.floor(Math.random() * CHEF_JUNK.length)] : CHEF_GOOD[Math.floor(Math.random() * CHEF_GOOD.length)];
        // drop it somewhere he can reach, more often near him so there's always something to go for
        const near = Math.random() < 0.45, x = near ? C.x + rnd(-150, 150) * z : rnd(C.kx0 + 30 * z, C.kx1 - 30 * z);
        const it = { kind, junk, x: Math.max(C.kx0 + 30 * z, Math.min(C.kx1 - 30 * z, x)), y: C.ky0, v: rnd(CHEF.fall[0], CHEF.fall[1]) * z, ph: Math.random() * 6, st: 'fall' };
        it.spr = this.add.image(it.x, it.y, 'ck_' + kind).setScale(z).setDepth(CHEF.D + 0.18); C.objs.push(it.spr);
        C.items.push(it);
      }
      for (const it of C.items) {
        if (it.st !== 'fall') continue;
        it.y += it.v * dt; it.ph += dt * 5;
        it.spr.setPosition(Math.round(it.x + Math.sin(it.ph) * 3 * z), Math.round(it.y)).setFlipX(Math.sin(it.ph * 0.5) < 0);
        const topY = sy;                                                         // the top of the stack
        if (Math.abs(it.y - topY) < 12 * z && Math.abs(it.x - pt.x) < 26 * z) {
          it.st = 'gone'; it.spr.setVisible(false);
          if (it.junk) {
            Sound.sfx('bonk'); C.rig.ouch(false); this.chefPop(pt.x, topY - 14 * z, 'YUCK!', '#9aff6a');
            const L = C.layers.pop(); if (L) { L.setVisible(false); C.good--; }
          } else if (C.layers.length < CHEF.need) {
            Sound.sfx('pickup'); C.good++;
            const L = this.add.image(pt.x, topY, 'ck_l_' + it.kind).setOrigin(0.5, 1).setScale(z).setDepth(CHEF.D + 0.15); C.objs.push(L); C.layers.push(L);
            if (C.layers.length >= CHEF.need) { this.chefPop(pt.x, topY - 22 * z, 'FULL!', '#ffd23f'); Sound.sfx('shine'); C.catchT = Math.min(C.catchT, 0.6); }
          }
        } else if (it.y > C.cy + 4 * z) {                                       // missed: it lands on the worktop and fades
          it.st = 'gone'; it.spr.setY(C.cy + 2 * z).setOrigin(0.5, 1); Sound.sfx('squish');
          this.tweens.add({ targets: it.spr, alpha: 0, duration: 500, delay: 150 });
        }
      }
      C.pips.forEach((p, i) => p.setTexture(i < C.layers.length ? 'ck_star' : 'ck_star0'));
      if (C.catchT <= 0) {
        for (const it of C.items) if (it.st === 'fall') { it.st = 'gone'; this.tweens.add({ targets: it.spr, alpha: 0, duration: 250 }); }
        this.tweens.add({ targets: [C.timer, ...C.pips], alpha: 0, duration: 250 });
        if (!C.layers.length) { C.st = 'plate'; C.t = 0; this.chefPlate(); }
        else { C.st = 'walk'; C.t = 0; C.hobX = Math.round(W / 2 - 29 * z); C.hint.setText('GET IT ON THE HOB...'); }
      }
    }
    else if (C.st === 'walk') {
      if (C.x === C.hobX || C.t > 2) {
        C.x = C.hobX; P.facing = 1;
        for (const L of C.layers) L.setVisible(false);                         // the layers squash into a toastie
        C.toast.setTexture('ck_toast0').setVisible(true); Sound.sfx('squelch');
        C.flame.setVisible(true); C.gauge.setVisible(true); C.tick.setVisible(true);
        C.hint.setText(inputDevice() === 'touch' ? 'TAP TO FLIP!' : 'FIRE TO FLIP!');
        C.st = 'cook'; C.t = 0; C.done = 0; C.side = 0;
      }
    }
    else if (C.st === 'cook' || C.st === 'toss') {
      C.flame.setTexture('ck_flame' + (Math.floor(C.t * 10) % 2)).setX(Math.round(pt.x));
      const gw = C.gauge.displayWidth, gx = C.gauge.x - gw / 2;
      if (C.st === 'cook') {
        C.done = Math.min(1, C.done + CHEF.cook * dt);
        C.toast.setTexture(C.done < CHEF.gold[0] ? 'ck_toast0' : C.done < CHEF.gold[1] ? 'ck_toast1' : C.done < 0.9 ? 'ck_toast2' : 'ck_toast3');
        C.toast.setPosition(Math.round(pt.x), Math.round(pt.y));
        C.hissT -= dt; if (C.hissT <= 0) { C.hissT = 0.5; Sound.sfx('hiss'); }
        if (C.done > CHEF.gold[1]) { C.puffT -= dt; if (C.puffT <= 0) { C.puffT = C.done > 0.9 ? 0.08 : 0.2; this.chefPuff(pt.x, pt.y - 10 * z); } }
        if ((tap && C.t > 0.25) || C.done >= 1) {                             // FLIP!
          const d = C.done, q = d >= CHEF.perfect[0] && d <= CHEF.perfect[1] ? 2 : d >= CHEF.gold[0] && d <= CHEF.gold[1] ? 1 : 0;
          C.flips.push(q); C.flipT = 0.2; C.st = 'toss'; C.tossT = 0;
          this.chefPop(pt.x, pt.y - 40 * z, q === 2 ? 'PERFECT!' : q === 1 ? 'GOLDEN!' : d < CHEF.gold[0] ? 'TOO SOON!' : 'BURNT!', q === 2 ? '#ffd23f' : q === 1 ? '#ffb04a' : '#c8c0d0');
          Sound.sfx(q === 2 ? 'chime' : q ? 'ding' : 'flap'); Sound.sfx('whoosh');
        }
      } else {                                                                  // the toastie in the air, spinning over
        C.tossT += dt; const k = Math.min(1, C.tossT / 0.55);
        C.toast.setPosition(Math.round(pt.x), Math.round(pt.y - Math.sin(k * Math.PI) * 60 * z)).setAngle(Math.round(k * 2) * 180 % 360);
        if (k >= 1) {
          C.toast.setAngle(0); Sound.sfx('squish');
          if (C.flips.length >= 2) { C.st = 'plate'; C.t = 0; this.chefPlate(); }
          else { C.st = 'cook'; C.t = 0; C.done = 0; C.side = 1; }
        }
      }
      C.tick.setX(Math.round(gx + C.done * gw));
    }
    else if (C.st === 'plate') {
      if (C.dish) C.dish.setPosition(Math.round(C.plateX), Math.round(C.plateY - 6 * z));
      if (C.t > 3.2) {
        C.st = 'out'; C.t = 0;
        this.tweens.add({ targets: C.objs.filter(o => o.active), alpha: 0, duration: 400 });
        this.tweens.add({ targets: C.rig.root, alpha: 0, duration: 400 });
      }
    }
    else if (C.st === 'out' && C.t > 0.45) this.chefEnd();
  },

  // the dish: plated, rated, eaten - and what it does for him
  chefPlate() {
    const C = this.ck, z = this.zoom, W = this.W;
    C.flame.setVisible(false); C.gauge.setVisible(false); C.tick.setVisible(false); C.hint.setVisible(false);
    const caught = Math.min(CHEF.need, C.good), q = C.flips.reduce((a, b) => a + b, 0);
    const s = caught ? caught / CHEF.need * 0.5 + q / 4 * 0.5 : 0;
    const tier = s >= 0.88 ? 3 : s >= 0.62 ? 2 : s >= 0.3 ? 1 : 0;
    const [name] = CHEF_DISH[tier], nm = !caught ? 'AN EMPTY PLATE' : tier === 0 && !C.flips.some(f => f === 0) ? 'SAD TOASTIE' : name;
    C.plateX = Math.round(W / 2 + 84 * z); C.plateY = C.cy - 3 * z;
    const plate = this.add.image(C.plateX, C.plateY, 'ck_plate').setOrigin(0.5, 1).setScale(z).setDepth(CHEF.D + 0.22); C.objs.push(plate);
    C.toast.setVisible(false);
    if (caught) { C.dish = this.add.image(C.plateX, C.plateY - 6 * z, C.toast.texture.key).setOrigin(0.5, 1).setScale(plate.scaleX).setDepth(CHEF.D + 0.23); C.objs.push(C.dish); }
    C.title.setText(nm).setColor(tier >= 2 ? '#ffd23f' : tier ? '#ffffff' : '#c8c0d0');
    for (let i = 0; i < 3; i++) {
      const st = this.add.image(W / 2 + (i - 1) * 22, C.ky0 + 18, i < CHEF_DISH[tier][1] && caught ? 'ck_star' : 'ck_star0').setScale(1.5).setDepth(CHEF.D + 0.27).setAlpha(0); C.objs.push(st);
      this.tweens.add({ targets: st, alpha: 1, duration: 200, delay: 300 + i * 220, onStart: () => { if (i < CHEF_DISH[tier][1] && caught) Sound.sfx('coin'); } });
    }
    // what it does: never a penalty
    const P = this.pl, noHeal = typeof Run !== 'undefined' && Run.on && Run.str && Run.str().noHeal;
    const pts = [300, 500, 1000, 2000][caught ? tier : 0];
    this.addScore(pts);
    let gift = '+' + pts;
    if (caught && tier >= 1 && !noHeal) {
      const was = P.hp; P.hp = tier >= 2 ? this.maxHp : Math.min(this.maxHp, P.hp + 1);
      if (P.hp > was) { this.updateHearts(); gift = (tier >= 2 ? 'HEARTS FULL' : '+1 HEART'); }
    }
    if (caught && tier === 3 && this.ctOn && this.ctOn() && this.ctCount() < CT.max) { this.ctPocketAdd(); gift += '  SLOW-MO CHEESE'; }
    else if (caught && tier >= 2) { C.shield = true; gift += '  FONDUE SHIELD'; }
    C.gift = this.add.text(W / 2, C.ky0 + 40, gift, { fontFamily: PIXEL, fontSize: '9px', color: '#9fffb0', stroke: '#1a1020', strokeThickness: 4 }).setOrigin(0.5).setDepth(CHEF.D + 0.28).setAlpha(0);
    C.objs.push(C.gift); this.tweens.add({ targets: C.gift, alpha: 1, duration: 250, delay: 1000 });
    // ...and he eats it
    this.time.delayedCall(1700, () => {
      if (!this.ck || this.ck !== C) return;
      if (C.dish) this.tweens.add({ targets: C.dish, scaleX: 0, scaleY: 0, duration: 450, ease: 'Back.easeIn' });
      Sound.sfx(tier ? 'squish' : 'sigh'); if (tier) C.rig.grin(); else C.rig.ouch(false);
    });
    Sound.sfx(tier >= 2 ? 'achieve' : 'blip');
  },

  chefEnd() {
    const C = this.ck; if (!C) return;
    for (const o of C.objs) if (o && o.destroy) o.destroy();
    C.rig.root.destroy();
    this.ck = null;
    if (this.rig && this.rig.root) this.rig.root.setVisible(C.hidRig !== false);
    this.state = 'play';
    this.nextWave();
    if (C.shield) this.startBuff('shield');
  },

  // leaving the level mid-break (quit, restart): tidy up without starting the wave
  chefAbort() {
    const C = this.ck; if (!C) return;
    for (const o of C.objs) if (o && o.destroy) o.destroy();
    if (C.rig && C.rig.root) C.rig.root.destroy();
    this.ck = null;
  }
};
