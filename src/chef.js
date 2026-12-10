// =====================================================================================================================
//  chef.js - CHEF'S BREAK : now and then, when he's low on hearts, Chris stops for a burger
//  ------------------------------------------------------------------------------------------------------------------
//  Not a mini-game: a little animation in the level itself (v3.261; Harri: "just sometimes if you are low on health it
//  happens by chance... he makes a burger and eats it").
//  When a wave is cleared and Chris is down to half his hearts or less, there's a chance (once a level) that he takes
//  a break. The crate on his back hops off and UNFOLDS on the planet beside him: a worktop on cross legs, a striped
//  awning that pops up, a gas hob, a folding stool. He twirls his gun into a frying pan, walks to the hob and fries a
//  patty (sizzle, a flip). The burger builds itself on a plate on the worktop - bun, patty off the pan, cheese and
//  lettuce, the top bun with a ding - then he picks it up, sits on the stool and eats it in three bites, a heart back
//  with each bite (all of them by the end). Then the kitchen folds back into the crate, the crate hops onto his back,
//  the gun comes back and the next wave drops in. About 11 seconds; no input needed (tap to hurry it along).
//  No rats, no hazards, no shooting while it's on (Level1.update runs only the world, Chris's own movement and the
//  pickups while state is 'chef'), and hurt() ignores him. The kitchen parts are world props (this.actors), one art
//  pixel = one world unit. Mixed into Level1 (ChefMixin). Hooks in main.js: chefInit (level set-up), chefWant /
//  chefStart (updateWaves, instead of nextWave), chefUpdate (update, while state === 'chef').
// =====================================================================================================================
const CHEF = {
  low: 0.5,        // only when he's at or under this share of his hearts
  chance: 0.5,     // the chance of a break at each wave clear while he's that low (once a level at most)
  hob: 34, spot: 4, plate: -22, stool: -72   // where things stand, in world units along from the middle of the kitchen
};

function makeChefArt(scene) {
  if (madeTex(scene, 'ck_pan')) return;
  const INK = 0x1a1020, IRON = [0x8a90a2, 0x4a5062, 0x262a36], WOOD = [0xd09a5a, 0x9a6634, 0x5e3a1c];
  const BUN = [0xf0b870, 0xc88440, 0x8a5020], MEAT = [0xa86a48, 0x7a4430, 0x4a2418], RAW = [0xf09a9a, 0xd86a72, 0x9a3a48];
  // the burger, built up in layers to match the cheeseburger you get at the end of a level ('burger', 34 x 30)
  pixSprite(scene, 'ck_bunb', 34, 8, a => { a.rrect(1, 0, 32, 7, 3, BUN); a.line([[3, 1], [30, 1]], 0xf8d098); });
  pixSprite(scene, 'ck_patty', 32, 8, a => { a.rrect(0, 0, 31, 7, 3, MEAT); for (const x of [5, 12, 19, 25]) a.px(x, 3, MEAT[2]); a.line([[3, 1], [27, 1]], 0xc88a68); });
  pixSprite(scene, 'ck_pattyr', 32, 8, a => { a.rrect(0, 0, 31, 7, 3, RAW); for (const x of [5, 12, 19, 25]) a.px(x, 3, 0xffd0d0); });
  pixSprite(scene, 'ck_lett', 34, 5, a => {
    a.rect(1, 0, 32, 2, 0x5ac83a); for (let x = 0; x < 34; x += 4) a.rect(x, 2, x + 2, 3, 0x3a9a2a);
    a.rect(4, 0, 29, 1, 0xffd23f); a.rect(6, 2, 8, 3, 0xffd23f); a.rect(24, 2, 25, 4, 0xffd23f);   // the cheese, melting over the side
  });
  pixSprite(scene, 'ck_bunt', 34, 14, a => {
    a.ell(17, 9, 16, 9, BUN); a.rect(1, 9, 32, 13, BUN[1]); a.line([[2, 13], [31, 13]], BUN[2]);
    for (const [x, y] of [[8, 4], [15, 3], [22, 4], [12, 7], [19, 6], [26, 7]]) { a.px(x, y, 0xfff6e0); a.px(x + 1, y, 0xfff6e0); }
  });
  pixSprite(scene, 'ck_pan', 44, 24, a => {
    a.rect(0, 12, 17, 15, WOOD[1]); a.line([[1, 12], [16, 12]], WOOD[0]); a.line([[1, 15], [16, 15]], WOOD[2]);
    a.px(3, 13, INK); a.px(3, 14, INK);                                            // the hanging hole
    a.poly([[15, 9], [43, 9], [39, 17], [19, 17]], IRON);
    a.line([[15, 9], [43, 9]], 0xc8cede); a.line([[17, 10], [41, 10]], IRON[0]);   // the rim, catching the light
    a.line([[20, 16], [38, 16]], IRON[2]);
  });
  pixSprite(scene, 'ck_none', 2, 2, () => {});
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
  pixSprite(scene, 'ck_plate', 56, 10, a => { a.ell(28, 4, 27, 4, [0xffffff, 0xe0e4f0, 0xa0a8c0]); a.ell(28, 3, 19, 2, 0xf4f6ff); a.rect(16, 7, 40, 9, 0xa0a8c0); });
  pixSprite(scene, 'ck_puff', 8, 8, a => { a.ell(4, 4, 3, 3, [0xe0e0e8, 0xa8a8b4, 0x707080]); });
}

const ChefMixin = {
  chefInit() { this.chefDone = false; this.chefRolled = -1; this.ck = null; this.tweens.timeScale = 1; this.time.timeScale = 1; },

  // is now the moment? a wave's just been cleared, he's low on hearts, and the dice say yes (once a level at most)
  chefWant() {
    const d = this.def, P = this.pl;
    if (this.chefDone || this.ck || this.camp || this.training || !d || d.cave || d.gorge || d.ocean || d.parm || d.saucer || d.chef === false || this.ic) return false;
    if (typeof Rush !== 'undefined' && Rush.on) return false;
    if (!this.waves || this.waveIdx < 0 || this.waveIdx + 1 >= this.waves.length) return false;   // (never before the first wave)
    if (this.gv && this.gv.st !== 'idle') return false;
    if (this.state !== 'play' || !P || P.hp <= 0 || P.pit || P.ob || P.swim) return false;
    if (P.hp > Math.max(1, Math.floor(this.maxHp * CHEF.low))) return false;
    if (Run.on && Run.str && Run.str().noHeal) return false;
    if (this.chefRolled === this.waveIdx) return false;                  // one roll per wave clear
    this.chefRolled = this.waveIdx;
    return this.chefForce || Math.random() < CHEF.chance;
  },

  // a world prop of the kitchen: placed on the planet every frame like Bessie and the rat-ship (this.actors)
  chefProp(key, theta, h, depth, ox, oy) {
    const spr = this.add.image(0, 0, key).setOrigin(ox === undefined ? 0.5 : ox, oy === undefined ? 1 : oy).setDepth(depth);
    spr.bsx = 1; spr.bsy = 1;
    const a = { spr, theta, h, rot: 0 }; this.actors.push(a); this.ck.props.push(a); return a;
  },
  chefAt(u) { return wrap(this.ck.K + u / R); },                          // a spot so many world units along from the kitchen
  chefHide(a) { if (a) { a.spr.setVisible(false); a.spr.hidden = true; } },
  // pop a prop up out of nothing (squash and stretch) / fold it away again
  chefPopUp(a, delay, dur) { this.tweens.add({ targets: a.spr, bsx: 1, bsy: 1, alpha: 1, duration: dur || 380, delay: delay || 0, ease: 'Back.easeOut' }); },
  chefFold(a, delay) { this.tweens.add({ targets: a.spr, bsy: 0.02, alpha: 0, duration: 260, delay: delay || 0, ease: 'Back.easeIn' }); },
  // drop a layer of the burger onto the plate from above
  chefDrop(key, h0, h1, delay, sfx) {
    const C = this.ck, a = this.chefProp(key, this.chefAt(CHEF.plate), h0, 2.96 + C.layers.length * 0.001); a.spr.setAlpha(0); C.layers.push(a);
    this.time.delayedCall(delay, () => {
      if (this.ck !== C) return;
      a.spr.setAlpha(1); this.tweens.add({ targets: a, h: h1, duration: 260, ease: 'Quad.easeIn', onComplete: () => { if (this.ck === C) { Sound.sfx(sfx || 'squish'); a.spr.bsy = 0.7; this.tweens.add({ targets: a.spr, bsy: 1, duration: 160, ease: 'Back.easeOut' }); } } });
    });
  },
  chefPuff(x, y) {
    const C = this.ck, z = this.zoom, p = this.add.image(x + rnd(-8, 8) * z, y, 'ck_puff').setScale(z).setDepth(7.1).setAlpha(0.85);
    C.hud.push(p);
    this.tweens.add({ targets: p, y: y - rnd(30, 50) * z, x: p.x + rnd(-10, 10) * z, alpha: 0, duration: rnd(600, 900), onComplete: () => p.setVisible(false) });
  },
  // where the middle of his pan (or his hand, holding the burger) is on screen
  chefPanPt() {
    const g = this.rig.gun, m = g.getWorldTransformMatrix();
    return m.transformPoint(29 - g.displayOriginX, 8 - g.displayOriginY);
  },
  // walk him towards a spot; true when he's there
  chefSteer(th, inp) {
    const d = angDiff(th, this.pl.theta) * R;
    if (Math.abs(d) < 5) return true;
    if (d > 0) inp.right = true; else inp.left = true;
    return false;
  },

  chefStart() {
    makeChefArt(this);
    this.chefDone = true; this.state = 'chef';
    const P = this.pl, f = P.facing || 1, K = wrap(P.theta + f * 70 / R);
    const C = this.ck = { st: 'unpack', t: 0, K, f, props: [], layers: [], hud: [], hissT: 0, puffT: 0, fireWas: true, speed: 1 };
    P.vx = 0;
    C.crate = this.chefProp('kc_crate', wrap(P.theta), P.h + 40, 2.9); C.crateFrom = P.theta;
    C.bench = this.chefProp('kc_bench', K, 0, 2.8); C.bench.spr.bsy = 0.02;
    C.awn = this.chefProp('kc_awning', K, 0, 2.6); C.awn.spr.bsy = 0.02;
    C.hob = this.chefProp('kc_hob', this.chefAt(CHEF.hob), 36, 2.85); C.hob.spr.bsx = C.hob.spr.bsy = 0.02;
    C.flame = this.chefProp('kc_flame0', this.chefAt(CHEF.hob), 43, 2.86);
    C.stool = this.chefProp('kc_stool', this.chefAt(CHEF.stool), 0, 2.82); C.stool.spr.bsx = C.stool.spr.bsy = 0.02;
    C.plate = this.chefProp('ck_plate', this.chefAt(CHEF.plate), 36, 2.95); C.plate.spr.bsx = C.plate.spr.bsy = 0.02;
    for (const a of [C.bench, C.awn, C.hob, C.flame, C.stool, C.plate]) a.spr.setAlpha(0);
    C.title = this.add.text(this.W / 2, Math.max(90, this.H * 0.26), "CHEF'S BREAK!", { fontFamily: PIXEL, fontSize: '14px', color: '#ffd23f', stroke: '#1a1020', strokeThickness: 5 }).setOrigin(0.5).setDepth(20);
    C.hud.push(C.title);
    this.tweens.add({ targets: C.title, alpha: 0, delay: 1600, duration: 500 });
    Sound.sfx('whoosh');
  },

  chefUpdate(dt0, raw) {
    const C = this.ck; if (!C) return;
    const P = this.pl, z = this.zoom;
    // tap to hurry it along
    const press = !!(raw.fire || raw.jump || raw.melee); if (press && !C.fireWas && C.t > 0.3) C.speed = 2.2; C.fireWas = press;
    const dt = dt0 * C.speed; this.tweens.timeScale = C.speed; this.time.timeScale = C.speed;
    C.t += dt;
    const inp = { left: false, right: false, jump: false, fire: false, down: false };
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
        this.chefPopUp(C.bench, 60, 420);
        this.chefPopUp(C.awn, 420, 520); this.time.delayedCall(420, () => Sound.sfx('boing'));
        this.chefPopUp(C.hob, 850); this.chefPopUp(C.stool, 950); this.chefPopUp(C.plate, 1050);
        this.time.delayedCall(900, () => Sound.sfx('ding'));
      }
      if (!C.panned && C.t > 2.1) { C.panned = true; this.rig.setWeapon({ gunTex: 'ck_pan', tipTex: 'ck_none' }); C.twirl = 0.5; Sound.sfx('tink'); }
      if (C.t > 2.5) { C.st = 'tohob'; C.t = 0; }
    }
    else if (C.st === 'tohob') {
      if (this.chefSteer(this.chefAt(CHEF.spot), inp) || C.t > 3) {
        P.theta = this.chefAt(CHEF.spot); P.vx = 0; P.facing = 1;
        C.patty = this.add.image(0, 0, 'ck_pattyr').setOrigin(0.5, 1).setScale(z).setDepth(7.05); C.hud.push(C.patty);
        C.flame.spr.setAlpha(1); Sound.sfx('hiss');
        C.st = 'fry'; C.t = 0;
      }
    }
    else if (C.st === 'fry') {
      // sizzles, gets flipped (the cooked side up), sizzles a bit more
      P.facing = 1;
      C.flame.spr.setTexture('kc_flame' + (Math.floor(C.t * 10) % 2));
      C.hissT -= dt; if (C.hissT <= 0) { C.hissT = 0.45; Sound.sfx('hiss'); }
      C.puffT -= dt; if (C.puffT <= 0) { C.puffT = 0.25; const pt = this.chefPanPt(); this.chefPuff(pt.x, pt.y - 8 * z); }
      const pt = this.chefPanPt(), tk = C.t > 1.4 && C.t < 1.95 ? (C.t - 1.4) / 0.55 : 0;
      if (C.t > 1.4 && !C.flipped) { C.flipped = true; Sound.sfx('whoosh'); }
      if (C.t > 1.95 && !C.landed2) { C.landed2 = true; C.patty.setTexture('ck_patty'); Sound.sfx('squish'); }
      C.patty.setPosition(Math.round(pt.x), Math.round(pt.y - Math.sin(tk * Math.PI) * 50 * z)).setAngle(Math.round(tk * 2) * 180 % 360);
      if (tk > 0) P.aimA = Math.sin(Math.min(1, tk / 0.35) * Math.PI) * 0.7;
      if (C.t > 3) {
        // the burger builds on the plate: bun, the patty off the pan, cheese and lettuce, the lid
        C.flame.spr.setAlpha(0); C.patty.setVisible(false);
        this.chefDrop('ck_bunb', 70, 36, 0, 'tink');
        this.chefDrop('ck_patty', 60, 43, 260, 'squish');
        this.chefDrop('ck_lett', 80, 50, 560, 'squish');
        this.chefDrop('ck_bunt', 100, 54, 860, 'ding');
        this.time.delayedCall(1350, () => {
          if (this.ck !== C) return;
          for (const L of C.layers) this.chefHide(L);
          C.burger = this.chefProp('burger', this.chefAt(CHEF.plate), 37, 2.97); this.burst(this.chefAt(CHEF.plate), 60, 'spark', 8, 0.6); Sound.sfx('shine');
        });
        C.st = 'build'; C.t = 0;
      }
    }
    else if (C.st === 'build') {
      if (C.t > 2.0) {                                                  // picks it up (the pan goes away)
        this.rig.setWeapon({ gunTex: 'ck_none', tipTex: 'ck_none' }); this.chefHide(C.burger);
        C.held = this.add.image(0, 0, 'burger').setOrigin(0.5, 1).setScale(z).setDepth(7.05); C.hud.push(C.held);
        C.st = 'tostool'; C.t = 0;
      }
    }
    else if (C.st === 'tostool') {
      if (this.chefSteer(this.chefAt(CHEF.stool), inp) || C.t > 3) { P.theta = this.chefAt(CHEF.stool); P.vx = 0; C.st = 'eat'; C.t = 0; C.bites = 0; }
    }
    else if (C.st === 'eat') {
      P.facing = 1; inp.down = true;                                    // (sat on the stool)
      const bite = Math.floor((C.t - 0.5) / 0.7);
      if (bite >= 0 && bite < 3 && bite >= C.bites) {                   // CHOMP: a bite gone, a heart back (the last bite tops him right up)
        C.bites = bite + 1; this.rig.grin(); Sound.sfx('squish'); Sound.sfx('pickup');
        C.held.setScale(z * (1 - C.bites * 0.28));
        this.burst(P.theta, P.h + 40, 'crumb', 5, 0.5);
        const was = P.hp; P.hp = C.bites >= 3 ? this.maxHp : Math.min(this.maxHp, P.hp + 1);
        if (P.hp > was) { this.updateHearts(); this.popup(P.theta, P.h + 90, '+' + (P.hp - was), '#ff7a9a', true); }
        if (C.bites >= 3) { C.held.setVisible(false); Sound.sfx('power'); this.addScore(500); }
      }
      if (C.t > 3.1) { C.st = 'pack'; C.t = 0; this.chefPack(); }
    }
    else if (C.st === 'pack') {
      C.crate.h = C.t < 0.7 ? 0 : (C.t - 0.7) * 260; C.crate.theta = wrap(C.K + angDiff(P.theta, C.K) * Math.min(1, Math.max(0, (C.t - 0.7) / 0.5)));
      if (C.t > 0.7) C.crate.spr.setAlpha(Math.max(0, 1 - (C.t - 0.9) * 3));
      if (C.t > 1.3) { this.chefEnd(); return; }
    }
    // ---- Chris himself: the real one, on the planet (no gun, nothing can hurt him)
    this.updatePlayer(dt, inp);
    if (C.st === 'eat') P.theta = this.chefAt(CHEF.stool);
    if (C.twirl > 0) { C.twirl -= dt; P.aimA = Math.sin((0.5 - C.twirl) * 25) * 0.6; }
    if (C.held && C.held.visible) { const g = this.rig.gun, pt = g.getWorldTransformMatrix().transformPoint(6 - g.displayOriginX, 12 - g.displayOriginY); C.held.setPosition(Math.round(pt.x), Math.round(pt.y)); }   // in his hand
  },

  // folds it all back up into the crate, which hops back onto his back
  chefPack() {
    const C = this.ck;
    for (const a of [C.plate, C.burger].filter(Boolean)) this.chefFold(a, 0);
    this.chefFold(C.stool, 0); this.chefFold(C.hob, 60); this.chefFold(C.awn, 140); this.chefFold(C.bench, 320);
    C.crate.spr.setTexture('kc_crate'); C.crate.theta = C.K; C.crate.h = 0; C.crate.rot = 0;
    this.tweens.add({ targets: C.crate.spr, bsx: 1, bsy: 1, alpha: 1, duration: 250, delay: 450, ease: 'Back.easeOut' });
    this.rig.setWeapon(this.weapon); C.twirl = 0.5;
    Sound.sfx('swish'); this.time.delayedCall(500, () => Sound.sfx('clunk')); this.time.delayedCall(800, () => Sound.sfx('whoosh'));
  },

  chefClean(C) {
    for (const a of C.props) { const i = this.actors.indexOf(a); if (i >= 0) this.actors.splice(i, 1); if (a.spr) a.spr.destroy(); }
    for (const o of C.hud) if (o && o.destroy) o.destroy();
  },

  chefEnd() {
    const C = this.ck; if (!C) return;
    this.tweens.timeScale = 1; this.time.timeScale = 1;
    this.chefClean(C); this.ck = null;
    if (this.rig) this.rig.setWeapon(this.weapon);
    this.pl.invuln = Math.max(this.pl.invuln || 0, 1);               // a moment's grace as the next wave drops in
    this.state = 'play';
    this.nextWave();
  }
};
