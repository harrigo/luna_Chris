// =====================================================================================================================
//  chef.js - CHEF'S BREAK : Chris cooks between waves
//  ------------------------------------------------------------------------------------------------------------------
//  Once a level, after a wave is cleared (wave 2 normally), Chris takes a break - in the level itself. The crate on his
//  back hops off and UNFOLDS on the planet beside him: a worktop on cross legs, a gas hob, a striped awning that pops
//  up, a folding stool. He swaps his gun for a frying pan with a twirl.
//    1. CATCH (up to 12 s): ingredients tumble out of the sky round the kitchen - bread, cheese, ham, tomato, gherkin -
//       and the odd bit of rat junk (an old boot, a sock, a fish skeleton). He walks, jumps and jets as normal to catch
//       them in the pan; they stack up in it. Junk knocks the top layer off. Six layers ends the catch early.
//    2. COOK: walk to the hob (an arrow shows it; after 4 s he goes by himself). The layers squash into a toastie, a
//       gauge over the hob runs pale -> golden -> burnt. Tap (fire / jump / bash) to FLIP it when it's golden. Two sides.
//    3. EAT: he takes it to the stool, sits down and eats it off the worktop. A good dish heals and gives something for
//       the fight ahead; a bad one just gives a few points - nothing is ever taken away (depth, not difficulty).
//    4. The kitchen folds back up into the crate, which hops back onto his back, the gun comes back, next wave.
//  No rats, no hazards, no shooting while it's on (Level1.update hands the frame to chefUpdate, which runs only Chris's
//  own movement), and he can't be hurt. The kitchen parts are world props (this.actors), one art pixel = one unit.
//  Mixed into Level1 (ChefMixin). Hooks in main.js: chefInit (level set-up), chefWant/chefStart (updateWaves, instead
//  of nextWave once), chefUpdate (update, while state === 'chef').
// =====================================================================================================================
const CHEF = {
  catchT: 12, need: 6,                 // seconds of catching at most; layers that fill the pan
  every: [0.5, 0.78], fall: [105, 150],   // seconds between drops; fall speed (world units / s)
  junkK: 0.24,                         // how much of what falls is rat junk
  cook: 0.36,                          // how fast a side cooks (gauge per second: burnt at 1 after ~2.8 s)
  gold: [0.42, 0.74], perfect: [0.52, 0.66]    // the golden part of the gauge, and the perfect bit in its middle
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
  // THE FOLDING CAMP KITCHEN: a crate on his back that unfolds into a worktop on cross legs, a hob, a striped awning
  // and a stool. All drawn at one art pixel = one world unit, standing on the planet like any other prop.
  const CRATE = [0xd8a868, 0xa87438, 0x6a4420];
  pixSprite(scene, 'kc_crate', 36, 26, a => {                                    // shut: a stencilled crate with a rope handle
    a.rect(0, 4, 35, 25, CRATE[1]); a.rect(0, 4, 35, 5, CRATE[0]); a.rect(0, 24, 35, 25, CRATE[2]);
    for (const y of [11, 18]) a.line([[1, y], [34, y]], CRATE[2]);
    a.rect(2, 4, 4, 25, CRATE[2]); a.rect(31, 4, 33, 25, CRATE[2]);
    a.line([[13, 4], [14, 0], [21, 0], [22, 4]], 0xe8d8a8);                     // the handle
    a.ell(18, 15, 4, 4, [0xffffff, 0xe8e8f0, 0xb8b8c8]); a.rect(14, 11, 22, 13, 0xffffff); a.rect(15, 9, 21, 11, 0xffffff);   // a chef's hat stencil
  });
  pixSprite(scene, 'kc_crate_o', 36, 30, a => {                                  // the lid flipped up
    a.rect(0, 8, 35, 29, CRATE[1]); a.rect(0, 28, 35, 29, CRATE[2]); a.rect(2, 8, 4, 29, CRATE[2]); a.rect(31, 8, 33, 29, CRATE[2]);
    a.rect(4, 8, 31, 12, 0x3a2418);                                               // the dark inside
    a.poly([[0, 8], [35, 8], [31, 0], [4, 0]], CRATE);
  });
  pixSprite(scene, 'kc_bench', 100, 40, a => {                                   // the worktop on folding cross legs (top at y 4: 36 up)
    a.rect(0, 4, 99, 9, CRATE[1]); a.line([[0, 4], [99, 4]], CRATE[0]); a.line([[0, 9], [99, 9]], CRATE[2]);
    for (const x of [8, 60]) { a.line([[x, 10], [x + 30, 39]], 0x8a90a2, 2); a.line([[x + 30, 10], [x, 39]], 0x5a6072, 2); a.ell(x + 15, 24, 1, 1, 0xdfe6f0); }
    a.rect(52, 2, 78, 3, 0xe8d0a0); a.rect(53, 1, 77, 1, 0xf4e0b8);              // a chopping board, a knife
    a.poly([[58, 0], [70, 0], [70, 0], [58, 0]], 0xdfe6f0); a.line([[57, 0], [69, 0]], 0xdfe6f0); a.rect(70, 0, 75, 0, CRATE[2]);
  });
  pixSprite(scene, 'kc_hob', 32, 10, a => {                                      // a single gas ring with a knob
    a.rrect(0, 3, 31, 9, 2, [0xd8dce8, 0x9aa0b4, 0x5a6074]); a.ell(16, 2, 9, 2, [0x8a90a2, 0x4a5062, 0x262a36]);
    a.ell(4, 6, 2, 2, [0xff7060, 0xd03020, 0x801010]);
  });
  for (let f = 0; f < 2; f++) pixSprite(scene, 'kc_flame' + f, 20, 12, a => {    // blue gas flames, two frames
    for (let k = 0; k < 4; k++) { const x = 1 + k * 5, hgt = 5 + ((k + f) % 3) * 3; a.poly([[x, 11], [x + 2, 11 - hgt], [x + 4, 11]], [0xc8f0ff, 0x4aa8ff, 0x2050c0]); }
  });
  pixSprite(scene, 'kc_awning', 112, 112, a => {                                 // a striped awning on two poles (pops up)
    for (const x of [8, 103]) { a.rect(x - 1, 16, x + 1, 111, 0x8a90a2); a.line([[x - 1, 16], [x - 1, 111]], 0xc8cede); }
    for (let x = 0; x < 112; x++) { const red = Math.floor(x / 14) % 2 === 0, c = red ? [0xff7a6a, 0xd83a2a, 0x8a1a14] : [0xfff6e0, 0xe8dcc0, 0xb0a080];
      a.line([[x, 4], [x, 15]], x % 14 < 2 ? c[2] : c[1]); a.px(x, 4, c[0]);
      const sc = 7 - Math.abs(x % 14 - 7); if (sc > 2) a.line([[x, 16], [x, 16 + Math.min(4, sc - 2)]], c[1]); }
    a.poly([[0, 4], [111, 4], [104, 0], [7, 0]], [0xff9a8a, 0xd83a2a, 0x8a1a14]);
    a.line([[100, 22], [100, 34]], 0x3a3a48); a.rrect(96, 34, 104, 43, 1, [0xfff6c0, 0xffd860, 0xb08020]); a.rect(99, 37, 101, 40, 0xffffff);   // a lantern on a hook
  });
  pixSprite(scene, 'kc_stool', 22, 18, a => {                                    // a folding stool, canvas seat
    a.rect(0, 0, 21, 3, 0x4a7ad0); a.line([[0, 0], [21, 0]], 0x8ab4ff);
    a.line([[2, 4], [19, 17]], 0x8a90a2, 2); a.line([[19, 4], [2, 17]], 0x5a6072, 2);
  });
  pixSprite(scene, 'kc_arrow', 14, 16, a => { a.poly([[4, 0], [9, 0], [9, 7], [13, 7], [6, 15], [0, 7], [4, 7]], [0xfff6a0, 0xffd23f, 0xc08a10]); });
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
    const d = this.def;
    if (this.chefDone || this.ck || this.camp || this.training || !d || d.cave || d.gorge || d.ocean || d.parm || d.saucer || d.chef === false || this.ic) return false;
    if (typeof Rush !== 'undefined' && Rush.on) return false;
    if (!this.waves || this.waves.length < 4 || this.waveIdx < 1 || this.waveIdx + 1 >= this.waves.length) return false;
    if (this.gv && this.gv.st !== 'idle') return false;
    const P = this.pl;
    return this.state === 'play' && P && P.hp > 0 && !P.pit && !P.ob && !P.swim;
  },

  // a world prop of the kitchen: placed on the planet every frame like Bessie and the rat-ship (this.actors)
  chefProp(key, theta, h, depth, ox, oy) {
    const spr = this.add.image(0, 0, key).setOrigin(ox === undefined ? 0.5 : ox, oy === undefined ? 1 : oy).setDepth(depth);
    spr.bsx = 1; spr.bsy = 1;
    const a = { spr, theta, h, rot: 0 }; this.actors.push(a); this.ck.props.push(a); return a;
  },
  chefAt(u) { return wrap(this.ck.K + u / R); },                          // a spot so many world units along from the kitchen

  chefStart() {
    makeChefArt(this);
    this.chefDone = true; this.state = 'chef';
    const P = this.pl, f = P.facing || 1, K = wrap(P.theta + f * 70 / R);
    const C = this.ck = { st: 'unpack', t: 0, K, f, props: [], items: [], layers: [], hud: [], good: 0, flips: [], done: 0, spawnT: 0.6, catchT: CHEF.catchT,
      fireWas: true, puffT: 0, hissT: 0 };
    P.vx = 0;                                                          // (hurt() ignores him while state isn't 'play')
    // the crate comes off his back in a little arc and lands where the kitchen will be
    C.crate = this.chefProp('kc_crate', wrap(P.theta), P.h + 40, 2.9); C.crateFrom = P.theta;
    C.bench = this.chefProp('kc_bench', K, 0, 2.8); C.bench.spr.bsy = 0.02; C.bench.spr.setVisible(false);
    C.awn = this.chefProp('kc_awning', K, 0, 2.6); C.awn.spr.bsy = 0.02;
    C.hob = this.chefProp('kc_hob', this.chefAt(34), 36, 2.85); C.hob.spr.bsx = C.hob.spr.bsy = 0.02;
    C.flame = this.chefProp('kc_flame0', this.chefAt(34), 43, 2.86); C.flame.spr.setAlpha(0);
    C.stool = this.chefProp('kc_stool', this.chefAt(-72), 0, 2.82); C.stool.spr.bsx = C.stool.spr.bsy = 0.02;
    for (const a of [C.bench, C.awn, C.hob, C.stool]) a.spr.setAlpha(0);
    // HUD: the title, six pips (how full the pan is), the time bar
    const W = this.W, tx = (y, str, size, col) => { const o = this.add.text(W / 2, y, str, { fontFamily: PIXEL, fontSize: size + 'px', color: col, stroke: '#1a1020', strokeThickness: 5 }).setOrigin(0.5).setDepth(20); C.hud.push(o); return o; };
    C.title = tx(Math.max(90, this.H * 0.26), "CHEF'S BREAK!", 14, '#ffd23f');
    C.gift = tx(Math.max(108, this.H * 0.26 + 20), '', 9, '#9fffb0').setAlpha(0);
    C.pips = [];
    for (let i = 0; i < CHEF.need; i++) { const o = this.add.image(W / 2 + (i - (CHEF.need - 1) / 2) * 16, 60, 'ck_star0').setDepth(20).setAlpha(0); C.pips.push(o); C.hud.push(o); }
    C.bar = this.add.rectangle(W / 2, 72, CHEF.need * 16, 3, 0xffd23f, 1).setDepth(20).setAlpha(0); C.hud.push(C.bar);
    Sound.sfx('whoosh');
  },

  // where the middle of his pan is on screen (the food sits on it)
  chefPanPt() {
    const g = this.rig.gun, m = g.getWorldTransformMatrix();
    return m.transformPoint(29 - g.displayOriginX, 8 - g.displayOriginY);
  },

  chefPuff(x, y) {
    const C = this.ck, z = this.zoom, p = this.add.image(x + rnd(-8, 8) * z, y, 'ck_puff').setScale(z).setDepth(7.1).setAlpha(0.85);
    C.hud.push(p);
    this.tweens.add({ targets: p, y: y - rnd(30, 50) * z, x: p.x + rnd(-10, 10) * z, alpha: 0, duration: rnd(600, 900), onComplete: () => p.setVisible(false) });
  },
  chefPop(x, y, s, col) {
    const t = this.add.text(x, y, s, { fontFamily: PIXEL, fontSize: '9px', color: col, stroke: '#1a1020', strokeThickness: 3 }).setOrigin(0.5).setDepth(20);
    this.tweens.add({ targets: t, y: y - 26, alpha: 0, duration: 800, delay: 250, onComplete: () => t.destroy() });
  },
  // pop a prop up out of nothing (squash and stretch) / fold it away again
  chefPopUp(a, delay, dur) { this.tweens.add({ targets: a.spr, bsx: 1, bsy: 1, alpha: 1, duration: dur || 380, delay: delay || 0, ease: 'Back.easeOut' }); },
  chefFold(a, delay) { this.tweens.add({ targets: a.spr, bsy: 0.02, alpha: 0, duration: 260, delay: delay || 0, ease: 'Back.easeIn' }); },

  // walk him towards a spot (for the bits he does by himself); true when he's there
  chefSteer(th, inp) {
    const d = angDiff(th, this.pl.theta) * R;
    if (Math.abs(d) < 5) return true;
    if (d > 0) inp.right = true; else inp.left = true;
    return false;
  },

  chefUpdate(dt, raw) {
    const C = this.ck; if (!C) return;
    const P = this.pl, z = this.zoom;
    C.t += dt;
    const press = !!(raw.fire || raw.jump || raw.melee), tap = press && !C.fireWas; C.fireWas = press;
    // what Chris is allowed to do: walk, jump and jet while he catches; nothing else (no gun!)
    const inp = { left: false, right: false, jump: false, fire: false, down: false };
    if (C.st === 'catch' || C.st === 'tohob') { inp.left = raw.left; inp.right = raw.right; inp.jump = raw.jump; inp.down = raw.down; inp.jetNow = raw.jetNow; inp.mvx = raw.mvx; inp.mvy = raw.mvy; }
    // ---- the phases
    if (C.st === 'unpack') {
      // the crate: off his back in a hop, lands, the lid flips, it unfolds
      const k = Math.min(1, C.t / 0.55);
      C.crate.theta = wrap(C.crateFrom + angDiff(C.K, C.crateFrom) * k); C.crate.h = Math.max(0, (P.h + 40) * (1 - k) + Math.sin(k * Math.PI) * 50);
      C.crate.rot = (1 - k) * 2.4 * C.f;
      if (!C.landed && k >= 1) { C.landed = true; C.crate.rot = 0; Sound.sfx('clunk'); this.burst(C.K, 4, 'crumb', 8, 0.7); this.cameras.main.shake(90, 0.004); }
      if (!C.opened && C.t > 0.85) { C.opened = true; C.crate.spr.setTexture('kc_crate_o'); Sound.sfx('swish'); }
      if (!C.unfold && C.t > 1.15) {
        C.unfold = true; Sound.sfx('stretch');
        this.tweens.add({ targets: C.crate.spr, bsx: 0.3, bsy: 0.3, alpha: 0, duration: 200 });
        C.bench.spr.setVisible(true); this.chefPopUp(C.bench, 60, 420);
        this.chefPopUp(C.awn, 420, 520); this.time.delayedCall(420, () => Sound.sfx('boing'));
        this.chefPopUp(C.hob, 850); this.chefPopUp(C.stool, 950);
        this.time.delayedCall(900, () => Sound.sfx('ding'));
      }
      if (!C.panned && C.t > 2.1) {                                   // swaps the gun for the pan, with a twirl
        C.panned = true; this.rig.setWeapon({ gunTex: 'ck_pan', tipTex: 'ck_none' }); C.twirl = 0.5; Sound.sfx('tink');
        this.tweens.add({ targets: [...C.pips, C.bar], alpha: 1, duration: 300 });
        this.tweens.add({ targets: C.title, alpha: 0, delay: 600, duration: 400 });
      }
      if (C.t > 2.5) { C.st = 'catch'; C.t = 0; }
    }
    else if (C.st === 'catch') {
      C.catchT -= dt; C.bar.width = Math.max(0, CHEF.need * 16 * C.catchT / CHEF.catchT);
      C.spawnT -= dt;
      if (C.spawnT <= 0 && C.catchT > 1.5) {
        C.spawnT = rnd(CHEF.every[0], CHEF.every[1]);
        const junk = C.items.length > 2 && Math.random() < CHEF.junkK, kind = junk ? CHEF_JUNK[Math.floor(Math.random() * CHEF_JUNK.length)] : CHEF_GOOD[Math.floor(Math.random() * CHEF_GOOD.length)];
        // round the kitchen, more often near him so there's always something to go for
        const u = Math.random() < 0.45 ? angDiff(P.theta, C.K) * R + rnd(-140, 140) : rnd(-230, 230);
        const spr = this.add.image(0, 0, 'ck_' + kind).setDepth(6.2); spr.bsx = spr.bsy = 1;
        const it = { kind, junk, spr, theta: this.chefAt(Math.max(-260, Math.min(260, u))), h: rnd(380, 440), v: rnd(CHEF.fall[0], CHEF.fall[1]), ph: Math.random() * 6, rot: 0, st: 'fall' };
        C.items.push(it); this.actors.push(it);
      }
      const pt = this.chefPanPt();
      let topY = pt.y; for (const L of C.layers) topY -= (L.height - 1) * z;
      for (const it of C.items) {
        if (it.landT > 0) { it.landT -= dt; if (it.landT <= 0) { it.spr.setVisible(false); it.spr.hidden = true; } }
        if (it.st !== 'fall') continue;
        it.h -= it.v * dt; it.ph += dt * 5; it.rot = Math.sin(it.ph) * 0.25;
        const sx = it.spr.x, sy = it.spr.y + 6 * z;                     // (last frame's spot on screen)
        if (it.spr.visible && Math.abs(sy - topY) < 14 * z && Math.abs(sx - pt.x) < 26 * z) {
          it.st = 'gone'; it.spr.setVisible(false); it.spr.hidden = true;
          if (it.junk) {
            Sound.sfx('bonk'); this.rig.ouch(false); this.chefPop(pt.x, topY - 16 * z, 'YUCK!', '#9aff6a');
            const L = C.layers.pop(); if (L) { L.destroy(); C.good--; }
          } else if (C.layers.length < CHEF.need) {
            Sound.sfx('pickup'); C.good++;
            const L = this.add.image(pt.x, topY, 'ck_l_' + it.kind).setOrigin(0.5, 1).setScale(z).setDepth(7.05); C.layers.push(L);
            if (C.layers.length >= CHEF.need) { this.chefPop(pt.x, topY - 24 * z, 'FULL!', '#ffd23f'); Sound.sfx('shine'); C.catchT = Math.min(C.catchT, 0.6); }
          }
        } else if (it.h <= 0) {                                         // missed: a splat on the ground, then gone
          it.st = 'gone'; it.h = 0; it.rot = 0; it.landT = 0.7; Sound.sfx('squish');
        }
      }
      C.pips.forEach((p, i) => p.setTexture(i < C.layers.length ? 'ck_star' : 'ck_star0'));
      if (C.catchT <= 0) {
        for (const it of C.items) { it.st = 'gone'; it.landT = 0; it.spr.setVisible(false); it.spr.hidden = true; }
        this.tweens.add({ targets: [C.bar, ...C.pips], alpha: 0, duration: 250 });
        if (!C.layers.length) { C.st = 'eat'; C.t = 0; this.chefDish(); }
        else {
          C.st = 'tohob'; C.t = 0;
          C.arrow = this.chefProp('kc_arrow', this.chefAt(34), 70, 7.6);
        }
      }
    }
    else if (C.st === 'tohob') {
      // walk to the hob (after a few seconds he goes by himself)
      const spot = this.chefAt(4);
      if (C.t > 4) { inp.left = inp.right = inp.jump = false; this.chefSteer(spot, inp); }
      if (C.arrow) C.arrow.h = 70 + Math.abs(Math.sin(C.t * 6)) * 8;
      if (Math.abs(angDiff(spot, P.theta)) * R < 10 && P.h <= (P.floor || 0) + 1) {
        P.theta = spot; P.vx = 0; P.facing = 1;
        if (C.arrow) { C.arrow.spr.setVisible(false); C.arrow.spr.hidden = true; }
        for (const L of C.layers) L.setVisible(false);
        C.toast = this.add.image(0, 0, 'ck_toast0').setOrigin(0.5, 1).setScale(z).setDepth(7.05);
        Sound.sfx('squelch'); C.flame.spr.setAlpha(1);
        C.gauge = this.chefProp('ck_gauge', this.chefAt(20), 142, 7.6); C.tick = this.chefProp('ck_tick', this.chefAt(20), 150, 7.61);
        C.title.setText(inputDevice() === 'touch' ? 'TAP TO FLIP!' : 'FIRE TO FLIP!').setColor('#ffffff').setFontSize(10).setAlpha(1);
        C.st = 'cook'; C.t = 0; C.done = 0;
      }
    }
    else if (C.st === 'cook' || C.st === 'toss') {
      P.facing = 1;
      C.flame.spr.setTexture('kc_flame' + (Math.floor(C.t * 10) % 2));
      if (C.st === 'cook') {
        C.done = Math.min(1, C.done + CHEF.cook * dt);
        C.toast.setTexture(C.done < CHEF.gold[0] ? 'ck_toast0' : C.done < CHEF.gold[1] ? 'ck_toast1' : C.done < 0.9 ? 'ck_toast2' : 'ck_toast3');
        C.hissT -= dt; if (C.hissT <= 0) { C.hissT = 0.5; Sound.sfx('hiss'); }
        if (C.done > CHEF.gold[1]) { C.puffT -= dt; if (C.puffT <= 0) { const pt = this.chefPanPt(); C.puffT = C.done > 0.9 ? 0.08 : 0.2; this.chefPuff(pt.x, pt.y - 10 * z); } }
        if ((tap && C.t > 0.25) || C.done >= 1) {                       // FLIP!
          const d = C.done, q = d >= CHEF.perfect[0] && d <= CHEF.perfect[1] ? 2 : d >= CHEF.gold[0] && d <= CHEF.gold[1] ? 1 : 0, pt = this.chefPanPt();
          C.flips.push(q); C.st = 'toss'; C.tossT = 0; C.lastTex = C.toast.texture.key;
          this.chefPop(pt.x, pt.y - 44 * z, q === 2 ? 'PERFECT!' : q === 1 ? 'GOLDEN!' : d < CHEF.gold[0] ? 'TOO SOON!' : 'BURNT!', q === 2 ? '#ffd23f' : q === 1 ? '#ffb04a' : '#c8c0d0');
          Sound.sfx(q === 2 ? 'chime' : q ? 'ding' : 'flap'); Sound.sfx('whoosh');
        }
      } else {
        C.tossT += dt;
        if (C.tossT >= 0.55) {
          Sound.sfx('squish');
          if (C.flips.length >= 2) { C.st = 'tostool'; C.t = 0; C.flame.spr.setAlpha(0); C.title.setAlpha(0); for (const a of [C.gauge, C.tick]) { a.spr.setVisible(false); a.spr.hidden = true; } }
          else { C.st = 'cook'; C.t = 0; C.done = 0; }
        }
      }
      const gw = 100 * 0.96; C.tick.theta = this.chefAt(20 + (C.done - 0.5) * gw);
    }
    else if (C.st === 'tostool') {                                      // carries it to the stool and sits down
      if (this.chefSteer(this.chefAt(-72), inp) || C.t > 3) { P.theta = this.chefAt(-72); P.vx = 0; this.chefDish(); C.st = 'eat'; C.t = 0; }
    }
    else if (C.st === 'eat') {
      P.facing = 1; inp.down = true;                                    // (crouched on the stool)
      if (C.t > 3.4) { C.st = 'pack'; C.t = 0; this.chefPack(); }
    }
    else if (C.st === 'pack') {
      C.crate.h = C.t < 0.7 ? 0 : (C.t - 0.7) * 260; C.crate.theta = wrap(C.K + angDiff(P.theta, C.K) * Math.min(1, Math.max(0, (C.t - 0.7) / 0.5)));
      if (C.t > 0.7) C.crate.spr.setAlpha(Math.max(0, 1 - (C.t - 0.9) * 3));
      if (C.t > 1.3) this.chefEnd();
    }
    if (!this.ck) return;
    // ---- Chris himself: the real one, on the planet (no gun, nothing can hurt him)
    this.updatePlayer(dt, inp);
    if (C.st === 'eat') P.theta = this.chefAt(-72);
    if (C.twirl > 0) { C.twirl -= dt; P.aimA = Math.sin((0.5 - C.twirl) * 25) * 0.6; }
    if (C.st === 'toss') P.aimA = Math.sin(Math.min(1, C.tossT / 0.2) * Math.PI) * 0.7;
    // ---- the food in the pan follows it (stack while catching, the toastie while cooking)
    if (C.layers.length || C.toast) {
      const pt = this.chefPanPt();
      let sy = pt.y; for (const L of C.layers) { L.setPosition(Math.round(pt.x), Math.round(sy)); sy -= (L.height - 1) * z; }
      if (C.toast && C.st !== 'eat') {
        const k = C.st === 'toss' ? Math.min(1, C.tossT / 0.55) : 0;
        C.toast.setPosition(Math.round(pt.x), Math.round(pt.y - Math.sin(k * Math.PI) * 60 * z)).setAngle(Math.round(k * 2) * 180 % 360);
      }
    }
  },

  // the dish: on a plate on the worktop by the stool, rated, and what it does for him (never a penalty)
  chefDish() {
    const C = this.ck, z = this.zoom, P = this.pl;
    const caught = Math.min(CHEF.need, C.good), q = C.flips.reduce((a, b) => a + b, 0);
    const s = caught ? caught / CHEF.need * 0.5 + q / 4 * 0.5 : 0;
    const tier = s >= 0.88 ? 3 : s >= 0.62 ? 2 : s >= 0.3 ? 1 : 0;
    const nm = !caught ? 'AN EMPTY PLATE' : tier === 0 && !C.flips.some(f => f === 0) ? 'SAD TOASTIE' : CHEF_DISH[tier][0];
    C.plate = this.chefProp('ck_plate', this.chefAt(-36), 36, 2.95);
    if (C.toast) { C.toast.destroy(); C.toast = null; }
    if (caught) C.dish = this.chefProp(C.lastTex || 'ck_toast0', this.chefAt(-36), 42, 2.96);
    C.title.setText(nm).setFontSize(14).setColor(tier >= 2 ? '#ffd23f' : tier ? '#ffffff' : '#c8c0d0').setAlpha(1);
    C.stars = [];
    for (let i = 0; i < 3; i++) {
      const lit = caught && i < CHEF_DISH[tier][1], st = this.add.image(this.W / 2 + (i - 1) * 22, 62, lit ? 'ck_star' : 'ck_star0').setDepth(20).setAlpha(0); C.hud.push(st);
      this.tweens.add({ targets: st, alpha: 1, duration: 200, delay: 300 + i * 220, onStart: () => { if (lit) Sound.sfx('coin'); } });
    }
    const noHeal = typeof Run !== 'undefined' && Run.on && Run.str && Run.str().noHeal;
    const pts = [300, 500, 1000, 2000][caught ? tier : 0];
    this.addScore(pts);
    let gift = '+' + pts;
    if (caught && tier >= 1 && !noHeal) {
      const was = P.hp; P.hp = tier >= 2 ? this.maxHp : Math.min(this.maxHp, P.hp + 1);
      if (P.hp > was) { this.updateHearts(); gift = tier >= 2 ? 'HEARTS FULL' : '+1 HEART'; }
    }
    if (caught && tier === 3 && this.ctOn && this.ctOn() && this.ctCount() < CT.max) { this.ctPocketAdd(); gift += '  SLOW-MO CHEESE'; }
    else if (caught && tier >= 2) { C.shield = true; gift += '  FONDUE SHIELD'; }
    C.gift.setText(gift); this.tweens.add({ targets: C.gift, alpha: 1, duration: 250, delay: 900 });
    this.time.delayedCall(1500, () => {                                   // ...and he tucks in
      if (this.ck !== C) return;
      if (C.dish) this.tweens.add({ targets: C.dish.spr, bsx: 0.05, bsy: 0.05, duration: 700, ease: 'Sine.easeIn' });
      Sound.sfx(tier ? 'squish' : 'sigh'); if (tier) this.rig.grin(); else this.rig.ouch(false);
      if (tier) this.time.delayedCall(400, () => { if (this.ck === C) Sound.sfx('squish'); });
    });
    Sound.sfx(tier >= 2 ? 'achieve' : 'blip');
  },

  // folds it all back up into the crate, which hops back onto his back
  chefPack() {
    const C = this.ck;
    this.tweens.add({ targets: [C.title, C.gift, ...(C.hud.filter(o => o.texture && (o.texture.key === 'ck_star' || o.texture.key === 'ck_star0')))], alpha: 0, duration: 300 });
    for (const a of [C.plate, C.dish].filter(Boolean)) this.chefFold(a, 0);
    this.chefFold(C.stool, 0); this.chefFold(C.hob, 60); this.chefFold(C.awn, 140); this.chefFold(C.bench, 320);
    C.crate.spr.setTexture('kc_crate'); C.crate.theta = C.K; C.crate.h = 0; C.crate.rot = 0;
    this.tweens.add({ targets: C.crate.spr, bsx: 1, bsy: 1, alpha: 1, duration: 250, delay: 450, ease: 'Back.easeOut' });
    this.rig.setWeapon(this.weapon); C.twirl = 0.5;
    Sound.sfx('swish'); this.time.delayedCall(500, () => Sound.sfx('clunk')); this.time.delayedCall(800, () => Sound.sfx('whoosh'));
  },

  chefClean(C) {
    for (const a of [...C.props, ...C.items]) { const i = this.actors.indexOf(a); if (i >= 0) this.actors.splice(i, 1); if (a.spr) a.spr.destroy(); }
    for (const o of [...C.hud, ...C.layers]) if (o && o.destroy) o.destroy();
    if (C.toast) C.toast.destroy();
  },

  chefEnd() {
    const C = this.ck; if (!C) return;
    this.chefClean(C); this.ck = null;
    if (this.rig) this.rig.setWeapon(this.weapon);
    this.pl.invuln = Math.max(this.pl.invuln || 0, 1);               // a moment's grace as the next wave drops in
    this.state = 'play';
    this.nextWave();
    if (C.shield) this.startBuff('shield');
  }
};
