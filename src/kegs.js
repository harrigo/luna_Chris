// =====================================================================================================================
//  kegs.js - THINGS THAT GO BOOM
//  ------------------------------------------------------------------------------------------------------------------
//  Every planet has a few explosive props sat on the ground (each planet its own: Gouda kegs, spore pods, powder
//  barrels, chilli drums, gas tanks, TNT, sea mines, whey-gas jars, dynamite, power cells). One shot sets one off:
//  a big blast that hurts RATS ONLY (never Chris), throws them about, and sets off any other prop in reach - a chain.
//  When rats are close to one it blinks, to say "now!". A blast that takes out 3+ rats shouts KABOOM! and spills
//  a little extra cheddar. They grow back a while later, so you can lure the next lot in.
//  Mixed into Level1 (KegMixin). Hooks in main.js: kegInit (level set-up), kegUpdate (play loop), kegHit (shots,
//  the bash, the spaghetti whip, Swiss blasts).
// =====================================================================================================================
const KEG = { rad: 96, dmg: 12, bossDmg: 8, fuse: 0.12, chain: 0.2, regrow: 14, near: 120, r: 18 };
// per planet: art key, blast colour, extra (burn: sets rats alight), float: bobs on the waterline (Armada)
const KEG_STYLE = {
  1: { key: 'kg_gouda', col: 0xffc040 }, 2: { key: 'kg_pod', col: 0x7cff8a, burn: true }, 3: { key: 'kg_powder', col: 0xffa040 },
  4: { key: 'kg_chilli', col: 0xff5a20, burn: true }, 5: { key: 'kg_tank', col: 0xffe060 }, 6: { key: 'kg_tnt', col: 0xff8a30 },
  7: { key: 'kg_mine', col: 0xff6040, float: true }, 8: { key: 'kg_jar', col: 0xa8ff90, glow: true }, 9: { key: 'kg_dyna', col: 0xff7030 },
  10: { key: 'kg_cell', col: 0x70e0ff }
};

function makeKegArt(scene) {
  if (scene.textures.exists('kg_gouda')) return;
  const WOOD = [0xc89058, 0x8a5a30, 0x54301a], IRON = [0xa8aebe, 0x646a7e, 0x363a4a], RED = [0xff806a, 0xd83a2a, 0x861a14];
  const CHE = [0xfff0a0, 0xf8c840, 0xb08020], WAX = [0xff6a5a, 0xc82a20, 0x801812], FUSE = 0x3a2a20, WH = 0xfff8e8, INK = 0x1a1020;
  const barrel = (a, body, band) => {                    // a fat barrel, 32 x 40: bulging staves, two hoops, a lid
    a.rrect(4, 10, 27, 39, 5, body); a.rect(2, 16, 29, 32, body[1]); a.rrect(2, 14, 29, 34, 4, body);
    for (const x of [9, 15, 21]) a.line([[x, 11], [x, 38]], body[2]);
    for (const x of [10, 16, 22]) a.line([[x, 12], [x, 37]], body[0]);
    for (const y of [15, 31]) { a.rect(2, y, 29, y + 2, band[1]); a.rect(3, y, 28, y, band[0]); a.rect(3, y + 2, 28, y + 2, band[2]); }
    a.ell(16, 10, 11, 3, body[2]); a.ell(16, 10, 9, 2, body[1]);
  };
  const fuse = (a, x) => { a.line([[x, 9], [x + 1, 5], [x + 3, 2]], FUSE); a.px(x + 3, 1, 0xffe060); };
  pixSprite(scene, 'kg_gouda', 32, 40, a => {            // L1: a Gouda keg - waxy red hoops, full of fizzing cheese gas
    barrel(a, CHE, WAX); fuse(a, 16);
    for (const [x, y] of [[7, 20], [24, 22], [12, 27], [21, 12], [6, 36]]) { a.px(x, y, CHE[2]); a.px(x + 1, y, CHE[2]); }
    for (const x0 of [9, 15, 21]) { a.line([[x0, 20], [x0 + 3, 25]], INK); a.line([[x0 + 3, 20], [x0, 25]], INK); }
  });
  pixSprite(scene, 'kg_pod', 32, 40, a => {              // L2: a swollen spore pod, ready to pop
    const POD = [0xa4e4c8, 0x4a9a88, 0x245a54];
    a.line([[16, 39], [15, 32]], 0x3a5a3a, 2); a.poly([[10, 38], [16, 33], [22, 38]], [0x6a9a5a, 0x3a6a3a, 0x224a24]);
    a.ell(16, 21, 12, 13, POD);
    for (const [x, y] of [[10, 16], [20, 13], [18, 25], [9, 25], [23, 21], [14, 30]]) { a.ell(x, y, 2, 2, [0xd0ffa0, 0x8ae070, 0x4a9a40]); }
    a.ell(16, 8, 4, 3, [0x7ab070, 0x4a7a40, 0x2a4a24]); a.line([[11, 12], [10, 18]], 0xe0fff0);
  });
  pixSprite(scene, 'kg_powder', 32, 40, a => {           // L3: a ghost ship's powder keg - skull and bones on the front
    barrel(a, WOOD, IRON); fuse(a, 16);
    a.line([[10, 20], [22, 29]], WH, 2); a.line([[22, 20], [10, 29]], WH, 2);
    a.ell(16, 23, 5, 4, [WH, 0xd8d0c0, 0xa8a090]); a.rect(13, 26, 19, 28, 0xd8d0c0);
    a.rect(13, 22, 14, 23, INK); a.rect(18, 22, 19, 23, INK); a.px(16, 25, INK); a.px(14, 28, INK); a.px(16, 28, INK); a.px(18, 28, INK);
  });
  pixSprite(scene, 'kg_chilli', 32, 40, a => {           // L4: a drum of chilli oil, a flame on the label
    a.rrect(4, 8, 27, 39, 3, RED); for (const y of [15, 30]) { a.rect(3, y, 28, y + 1, RED[2]); a.rect(4, y + 2, 27, y + 2, RED[0]); }
    a.rect(6, 6, 25, 8, IRON[1]); a.rect(18, 4, 22, 6, IRON[2]); a.ell(16, 7, 9, 1, IRON[0]);
    a.poly([[16, 17], [21, 23], [20, 28], [12, 28], [11, 23], [14, 21]], [0xffe060, 0xffa020, 0xc05010]); a.poly([[16, 22], [18, 26], [14, 26]], 0xfff0a0);
    a.line([[6, 10], [6, 37]], RED[0]);
  });
  pixSprite(scene, 'kg_tank', 32, 40, a => {             // L5: a gas canister in hazard stripes, valve and gauge on top
    a.rrect(7, 9, 24, 39, 6, [0xffe870, 0xf0b820, 0x9a6a10]);
    for (let k = 0; k < 4; k++) a.poly([[7, 18 + k * 5], [10, 18 + k * 5], [24, 12 + k * 5], [24, 15 + k * 5]], 0x2a2420);
    a.rect(7, 16, 24, 16, 0x9a6a10); a.rect(7, 36, 24, 36, 0x9a6a10);
    a.rect(13, 4, 18, 8, IRON[1]); a.rect(10, 2, 21, 3, IRON); a.rect(10, 2, 21, 2, IRON[0]); a.ell(23, 6, 3, 3, [WH, 0xd8d8d8, 0x989898]); a.px(23, 5, RED[1]);
    a.line([[10, 12], [10, 32]], 0xfff4b0);
  });
  pixSprite(scene, 'kg_tnt', 32, 40, a => {              // L6: a mining crate of TNT, sticks poking out
    for (const x of [7, 13, 19]) { a.rrect(x, 4, x + 5, 18, 1, RED); }
    a.line([[9, 4], [9, 1]], FUSE); a.line([[16, 4], [17, 1]], FUSE); a.line([[22, 4], [23, 2]], FUSE);
    a.rect(2, 15, 29, 39, WOOD[1]); a.rect(2, 15, 29, 17, WOOD[0]); a.rect(2, 37, 29, 39, WOOD[2]); a.rect(2, 15, 4, 39, WOOD[2]); a.rect(27, 15, 29, 39, WOOD[2]);
    a.line([[5, 18], [26, 36]], WOOD[2], 2); a.line([[26, 18], [5, 36]], WOOD[2], 2);
    a.rect(8, 22, 23, 31, RED[1]); a.rect(9, 23, 22, 30, 0xfff0d0);
    a.rect(10, 25, 12, 25, RED[2]); a.rect(11, 26, 11, 28, RED[2]); a.rect(14, 25, 14, 28, RED[2]); a.px(15, 26, RED[2]); a.px(16, 27, RED[2]); a.rect(17, 25, 17, 28, RED[2]); a.rect(19, 25, 21, 25, RED[2]); a.rect(20, 26, 20, 28, RED[2]);
  });
  pixSprite(scene, 'kg_mine', 34, 34, a => {             // L7: a spiky sea mine (floats on the waves)
    for (const [x0, y0, x1, y1] of [[17, 1, 17, 7], [17, 27, 17, 33], [1, 17, 7, 17], [27, 17, 33, 17], [5, 5, 10, 10], [24, 24, 29, 29], [29, 5, 24, 10], [5, 29, 10, 24]]) { a.line([[x0, y0], [x1, y1]], IRON[1], 2); }
    for (const [x, y] of [[17, 1], [17, 32], [1, 17], [32, 17], [5, 5], [28, 28], [28, 5], [5, 28]]) a.rect(x - 1, y - 1, x + 1, y + 1, IRON[0]);
    a.ell(17, 17, 11, 11, [0x76809a, 0x3e465c, 0x1e2232]); a.rect(6, 17, 28, 18, 0x2a3040);
    for (const [x, y] of [[11, 12], [23, 12], [11, 23], [23, 23]]) a.px(x, y, 0xa8b0c8);
    a.ell(17, 11, 2, 2, [0xffa090, 0xff3020, 0xa01010]); a.px(12, 13, 0xd0d8ff);
  });
  pixSprite(scene, 'kg_jar', 32, 40, a => {              // L8: a jar of whey gas, glowing in the dark
    a.rrect(5, 11, 26, 39, 6, [0xe8ffd8, 0x9ad890, 0x4a8a50]); a.rect(9, 6, 22, 10, WOOD[1]); a.rect(9, 6, 22, 6, WOOD[0]); a.rect(7, 10, 24, 12, WOOD[2]);
    for (const [x, y, r] of [[11, 20, 2], [19, 26, 3], [14, 32, 2], [21, 17, 1], [10, 29, 1]]) a.ell(x, y, r, r, [0xffffff, 0xf0fff0, 0xc8f0c0]);
    a.line([[8, 15], [8, 33]], 0xf8fff0);
  });
  pixSprite(scene, 'kg_dyna', 32, 40, a => {             // L9: dynamite, taped up in a bundle
    for (const x of [4, 11, 18]) a.rrect(x, 12, x + 9, 39, 2, RED);
    for (const x of [6, 13, 20]) a.line([[x, 14], [x, 37]], RED[0]);
    for (const y of [18, 31]) { a.rect(3, y, 28, y + 2, 0x4a4040); a.rect(3, y, 28, y, 0x6a6060); }
    a.line([[15, 12], [15, 7], [18, 4], [20, 2]], FUSE); a.px(20, 1, 0xffe060);
  });
  pixSprite(scene, 'kg_cell', 32, 40, a => {             // L10: one of the saucer's power cells, humming
    a.rect(5, 6, 26, 9, IRON[1]); a.rect(5, 6, 26, 6, IRON[0]); a.rect(5, 35, 26, 39, IRON[1]); a.rect(5, 39, 26, 39, IRON[2]);
    a.rrect(7, 9, 24, 35, 3, [0xb8f6ff, 0x40b0e0, 0x1a5a8a]);
    a.rect(12, 12, 19, 32, 0xd8fcff); a.rect(13, 13, 18, 31, 0x80e8ff); a.line([[16, 14], [14, 20], [17, 22], [15, 29]], 0xffffff);
    a.px(9, 12, 0xffffff); a.rect(12, 2, 19, 5, IRON[0]); a.rect(14, 1, 17, 1, IRON[2]);
  });
}

const KegMixin = {
  kegInit() {
    this.kegs = [];
    const id = this.def && this.def.id, S = KEG_STYLE[id];
    if (!S || this.camp || this.training || this.def.ice) return;
    makeKegArt(this);
    if (this.def.cave) { this.kegCave = 'wait'; return; }        // the Labyrinth: jars in every tunnel, placed once the cave is laid out
    this.kegCave = null;
    let lo = 0, span = TAU;
    if (this.def.saucer) { span = 2 * (SAUCER_HALF - 60) / R; lo = -span / 2; }       // the Royal Saucer: on the deck only
    const n = this.def.saucer ? 3 : Math.max(3, Math.min(6, Math.round(TAU * R / 650)));
    for (let i = 0; i < n; i++) {
      let th = wrap(lo + span * (i + rnd(0.3, 0.7)) / n);
      if (!this.def.saucer && Math.abs(angDiff(th, 0)) < 200 / R) th = wrap(th + 260 / R);   // not on top of Chris at the start
      this.kegAdd(th, S);
    }
  },
  kegAdd(th, S, ring) {
    const spr = this.add.image(0, 0, S.key).setOrigin(0.5, S.float ? 0.5 : 1).setDepth(5.2);
    const spark = this.add.image(0, 0, 'spark').setDepth(5.25).setBlendMode(Phaser.BlendModes.ADD).setTint(S.col);
    const halo = this.add.image(0, 0, 'pxglow').setDepth(5.15).setBlendMode(Phaser.BlendModes.ADD).setTint(S.col).setAlpha(0);
    this.kegs.push({ theta: th, h: 0, spr, spark, halo, S, ring, st: 'idle', t: rnd(0, 6), fuse: 0, regrow: 0, blink: 0, grow: 1, litT: 0 });
  },
  // THE LACTOSE LABYRINTH: glowing jars of whey gas down every tunnel - kept clear of the rock walls, the holes in the
  // floor and the pipes, so they never block the way or sit where you drop in
  kegCaveBuild() {
    const CV = this.def.cave, S = KEG_STYLE[this.def.id];
    CV.rings.forEach((RG, ri) => {
      const Rr = ri === 0 ? (this.def.radius || R) : RG.R, n = ri === 0 ? 3 : RG.core ? 0 : Math.max(3, Math.round(TAU * Rr / 1000));
      const avoid = ri === 0 ? [this.caveHole.theta, 0] : [...(RG.walls || []), ...(RG.holes || []), ...(RG.hole !== undefined ? [RG.hole] : []), ...(RG.pipes || []).map(q => q[2])].map(o => this.caveAbs(o));
      const hole = ri > 0 ? this.caveAbs(0) : null;                     // (where you drop in from above)
      for (let i = 0; i < n; i++) {
        let th = null;
        for (let tries = 0; tries < 8 && th === null; tries++) {
          const c = wrap((i + rnd(0.2, 0.8)) * TAU / n);
          if (avoid.every(a => Math.abs(angDiff(c, a)) * Rr > 70) && (hole === null || Math.abs(angDiff(c, hole)) * Rr > 120)) th = c;
        }
        if (th !== null) this.kegAdd(th, S, ri);
      }
    });
  },
  kegBase(K) { return K.S.float && this.def.ocean ? WL + this.waveAt(K.theta) - 4 : 0; },
  kegUpdate(dt) {
    if (this.kegCave === 'wait' && this.caveHole) { this.kegCave = 'done'; this.kegCaveBuild(); }
    if (!this.kegs || !this.kegs.length) return;
    const ring = this.cave ? this.cave.ring : 0;
    for (const K of this.kegs) {
      if (K.ring !== undefined && K.ring !== ring) { K.spr.setVisible(false); K.spark.setVisible(false); K.halo.setVisible(false); K.hidden = true; continue; }
      K.hidden = false;
      K.t += dt;
      if (K.st === 'gone') {
        K.spr.setVisible(false); K.spark.setVisible(false); K.halo.setVisible(false);
        if ((K.regrow -= dt) <= 0 && Math.abs(angDiff(K.theta, this.pl.theta)) * R > 90) {   // grows back (never right under Chris's feet)
          K.st = 'idle'; K.grow = 0; this.burst(K.theta, 6, 'crumb', 5, 0.5);
        }
        continue;
      }
      K.grow = Math.min(1, K.grow + dt * 2.5);
      K.h = this.kegBase(K) + (K.S.float ? Math.sin(K.t * 2.2) * 3 : 0);
      if (K.st === 'lit') {                                // shot: a quick swell and white flash, then BOOM
        K.fuse -= dt; K.spr.setTintFill(Math.floor(K.fuse * 40) % 2 ? 0xffffff : K.S.col);
        K.spr.bsx = K.spr.bsy = 1 + (1 - Math.max(0, K.fuse / KEG.fuse)) * 0.3;
        if (K.fuse <= 0) this.kegBlow(K);
      } else {
        let near = false;                                  // rats close by: it blinks, to say "now!"
        for (const e of this.enemies) if (e.hp > 0 && !e.phased && Math.sqrt(dist2(K.theta, K.h + 12, e.theta, e.h + (e.ch || 0))) < KEG.near) { near = true; break; }
        K.blink = near ? K.blink + dt : 0;
        K.spr.clearTint();
        K.halo.setAlpha(near ? 0.35 + 0.3 * (Math.floor(K.blink * 6) % 2) : K.S.glow ? 0.22 : 0);   // a stepped pulse of glow round it (the jars glow anyway)
        if (K.S.glow && (K.litT -= dt) <= 0 && Math.abs(angDiff(K.theta, this.pl.theta)) * R < 700) { K.litT = 0.15; this.addLight(K.theta, K.h + 20, near ? 110 : 80, K.S.col, near ? 0.6 : 0.4, 0.2); }   // lights up the tunnel
        const e = (1 - Math.pow(1 - K.grow, 3)), wob = near ? Math.sin(K.t * 30) * 0.04 : 0;
        K.spr.bsx = e * (1 + wob); K.spr.bsy = e * (1 - wob);
      }
      this.place(K.spr, K.theta, K.h, K.S.float ? Math.sin(K.t * 1.7) * 0.15 : 0);
      K.halo.bsx = K.halo.bsy = 1.1 * K.grow; this.place(K.halo, K.theta, K.h + (K.S.float ? 0 : 20), 0);
      const fl = 0.5 + 0.5 * Math.sin(K.t * 25) * Math.sin(K.t * 7.3);  // the fuse fizzes (or the pod/cell glows)
      K.spark.bsx = K.spark.bsy = (0.35 + 0.25 * fl) * K.grow * (K.blink > 0 ? 1.6 : 1);
      this.place(K.spark, K.theta, K.h + (K.S.float ? 12 : 39) * K.spr.bsy, 0);
    }
  },
  // a shot / bash / blast at (theta, h, rad): lights any prop it touches. Returns true if it hit one (the shot stops)
  kegHit(theta, h, rad, chained) {
    if (!this.kegs || !this.kegs.length) return false;
    let hit = false;
    for (const K of this.kegs) {
      if (K.st !== 'idle' || K.grow < 0.6 || K.hidden) continue;
      // (generous: a level shot from Chris's gun height still catches it - anything over it up to waist height counts)
      const lo = K.h - (K.S.float ? 30 : 4) - (rad || 0), hi = K.h + (K.S.float ? 30 : 52) + (rad || 0), dx = Math.abs(angDiff(theta, K.theta)) * R;
      if (h < lo || h > hi || dx > KEG.r + (rad || 0)) continue;
      K.st = 'lit'; K.fuse = chained ? KEG.chain : KEG.fuse; hit = true;
      if (!chained) Sound.sfx('clang');
    }
    return hit;
  },
  kegBlow(K) {
    K.st = 'gone'; K.regrow = KEG.regrow; K.spr.clearTint(); K.halo.setAlpha(0);
    const cy = K.h + (K.S.float ? 0 : 18), was = this.enemies.filter(e => e.hp > 0 && e.type !== 'boss');
    if (K.S.burn) for (const e of this.enemies) if (e.hp > 0 && Math.sqrt(dist2(K.theta, cy, e.theta, e.h + (e.ch || 0))) < KEG.rad + e.r) e.burn = 3;
    this.swissBlast(K.theta, Math.max(0, cy - 8), KEG.rad, KEG.dmg, KEG.bossDmg, false, false);   // (the blast, the knock-back, the shake: rats only)
    this.burst(K.theta, cy, 'flame', 14, 1.4); this.burst(K.theta, cy, 'spark', 10, 1.2);
    this.addLight(K.theta, cy + 10, KEG.rad * 2, K.S.col, 1, 0.5);
    for (let k = 0; k < 4; k++) { const im = this.add.image(0, 0, 'puff').setDepth(8.4).setTint(K.S.burn || K.S.glow ? K.S.col : 0x6a5a50).setAlpha(0.7); im.bsx = im.bsy = rnd(0.45, 0.7);   // a mushroom of smoke
      this.parts.push({ theta: wrap(K.theta + rnd(-20, 20) / R), h: cy + rnd(10, 30), vt: rnd(-40, 40), vh: rnd(90, 170), life: rnd(0.8, 1.2), fade: 1, a0: 0.7, noGrav: true, grow: 1.1, spr: im, rot: 0, rv: 0 }); }
    this.kegHit(K.theta, cy, KEG.rad, true);                 // CHAIN: sets off any other prop in reach
    const kills = was.filter(e => e.hp <= 0).length;
    if (kills >= 3) { this.popup(K.theta, cy + 50, 'KABOOM!', '#ffd23f', true); this.spillCheddar(K.theta, cy + 20, kills * 4); this.hitStop = Math.max(this.hitStop || 0, 0.12); }
    this.reapEnemies();
  }
};
