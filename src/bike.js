// =====================================================================================================================
//  bike.js - THE CHEDDAR CHOPPER : a chef's motorbike power-up (v3.263)
//  ------------------------------------------------------------------------------------------------------------------
//  A timed power-up (BUFFS.bike, levels.js). Chris jumps on a chopper: a red frame, a cheese-wedge petrol tank full of
//  holes, chrome ape-hanger bars, a spatula for a sissy bar and two cheese-wheel tyres. While he's on it:
//    - he goes ~1.8x as fast, with a bit of weight to it (it takes a moment to get going and to stop);
//    - small rats in his path get RUN OVER: flattened into pancakes, or - if the front wheel is up - BONKED into
//      the sky, spinning. Big ones get rammed (a chunk of damage) and the bike bounces back;
//    - hold DOWN for a WHEELIE (points every second you keep it up; the rear fender scrapes sparks off the deck).
//      It also pops a wheelie by itself when he pulls away, on every jump, and bumps up over every rat;
//    - a hit doesn't cost a heart: he WIPES OUT instead - the bike cartwheels off and blows up, he flies off it;
//    - the gun and the jetpack still work (yes, he can fly the bike).
//  Drops like any power-up from the Great Grater (L5) on; on L5 one always drops in at the start and for the boss.
//  The bike is drawn round Chris in screen space each frame (bikeRender), pivoting on the back tyre for wheelies; the
//  rig is posed sitting (legs bent to the footpegs) and rides on it. One art pixel = one world unit, like everything.
//  Hooks in main.js: bikeInit (create), startBuff / endBuff, hurt (bikeCrash), updatePlayer (speed, DOWN = wheelie),
//  update (bikeUpdate after updatePlayer), render (bikeRigP + bikeRender), reapEnemies (e.bikeKill: own corpse).
// =====================================================================================================================
const BIKE = {
  speed: 1.8,      // top speed x
  grip: 0.38,      // how quickly the speed changes (x the normal rate): a bit of weight
  wheelie: 0.5,    // radians, the held wheelie
  k: 1.7,          // the frame is laid out at a base size and drawn this much bigger
  rearX: -25,       // the back tyre's contact point, along from Chris (world units, + = the way he faces)
  base: 71,        // wheelbase (42 x k)
  axle: 18,        // wheel radius
  seat: 17,        // how far his feet line sits up off the ground (he's on the seat)
  ram: 70,         // speed needed to run something over
  texW: 118, texH: 74, texRX: 23   // the frame texture, and where the back axle is in it
};

function makeBikeArt(scene) {
  if (madeTex(scene, 'bk_frame')) return;
  const RED = [0xff6a5a, 0xd8302a, 0x8a1a18], CHROME = [0xffffff, 0xc8d0de, 0x6a7488], IRON = [0x6a7080, 0x3a3e4c, 0x1e2028];
  const CHEESE = [0xfff0a0, 0xffd23f, 0xd09a10], LEATHER = [0x5a4038, 0x3a2620, 0x1e1210];
  const W = BIKE.texW, H = BIKE.texH, G = H - 1, rx = BIKE.texRX, fx = rx + BIKE.base, ay = G - BIKE.axle, k0 = BIKE.k;
  // THE FRAME (no wheels - they're separate and spin). Faces right; the ground is the bottom row. Laid out at a base
  // size, then every offset is multiplied by k (rounded to whole pixels) so the bike can be sized to Chris.
  const k = BIKE.k, K = n => Math.round(n * k), P = (x, y) => [rx + K(x), ay - K(y)];
  pixSprite(scene, 'bk_frame', W, H, a => {
    const hb = BIKE.base / k;                                                              // the front axle, in base units
    a.poly([[0, ay - K(1)], [K(2), ay - K(4)], P(17, 1), P(17, -2), [K(2), ay + K(1)]], CHROME);   // the exhaust pipes, out the back
    a.line([[K(2), ay - K(3)], P(15, 0)], 0xffffff);
    a.ell(K(1.5), ay - K(1), K(2), K(3), IRON);                                           // fishtail
    a.line([P(0, 0), P(13, 3)], CHROME[1], 3);                                            // swing arm
    a.rrect(rx + K(9), ay - K(8), rx + K(23), ay + K(2), 3, IRON);                        // the engine block, with fins
    for (let x = 11; x <= 21; x += 3) a.line([P(x, 7), P(x, -1)], IRON[2]);
    a.ell(rx + K(18), ay - K(1), K(3.5), K(3.5), CHROME); a.ell(rx + K(18), ay - K(1), 1, 1, IRON[1]);   // the chrome cover
    a.line([P(17, 9), P(hb - 13, 15)], RED[1], 4);                                         // the top tube to the steering head
    a.line([P(hb - 13, 14), P(22, 0)], RED[1], 4);                                         // the down tube
    a.line([P(17, 10), P(hb - 14, 16)], RED[0]);
    a.rrect(rx - K(10), ay - K(14), rx + K(8), ay - K(10), 2, RED);                        // the rear fender, over the back tyre
    a.line([P(-9, 14), P(7, 14)], RED[0]);
    a.rect(rx - K(10), ay - K(13), rx - K(10) + 1, ay - K(11), 0xff3a2a);                  // tail light
    a.line([P(6, 10), P(1, 23)], CHROME[1], 2);                                            // the sissy bar... is a spatula
    a.rrect(rx - K(3), ay - K(29), rx + K(5), ay - K(22), 2, CHROME);
    for (const x of [-1, 1, 3]) a.line([P(x, 28), P(x, 24)], CHROME[2]);
    a.rrect(rx + K(7), ay - K(13), rx + K(21), ay - K(8), 3, LEATHER);                     // the seat
    a.line([P(8, 13), P(19, 13)], LEATHER[0]);
    a.poly([P(20, 8), P(32, 9), P(30, 16), P(22, 17)], CHEESE);                           // the petrol tank: a wedge of cheese
    for (const [x, y, r] of [[23, 12, 1.6], [27, 14, 1.2], [29, 11, 1.4], [25, 9.5, 1]]) a.ell(rx + K(x), ay - K(y), r * k, r * k, CHEESE[2]);
    a.line([P(23, 16), P(29, 15)], 0xfff8d0);
    a.line([P(hb - 13, 15), P(hb, 0)], CHROME[1], 3);                                      // the long raked fork
    a.line([P(hb - 12, 15), P(hb + 0.7, 1)], CHROME[0]);
    a.line([P(hb - 13, 16), P(hb - 16, 26), P(hb - 20, 27)], CHROME[1], 2);                // ape-hanger bars
    a.rect(rx + K(hb - 23), ay - K(28), rx + K(hb - 19), ay - K(26), 0x1e1210);            // grip
    a.ell(rx + K(hb - 8), ay - K(12), K(3.5), K(3.5), CHROME); a.ell(rx + K(hb - 7), ay - K(12), K(2), K(2.5), [0xffffff, 0xfff6a0, 0xffd23f]);   // headlight
    a.rrect(rx + K(hb - 7), ay - K(14), rx + K(hb + 7), ay - K(11), 2, RED);              // the front fender
    a.line([P(hb - 6, 14), P(hb + 6, 14)], RED[0]);
    a.rrect(rx + K(20), ay - K(3), rx + K(25), ay - K(1), 1, CHROME);                      // footboard
  });
  // A TYRE: a black rubber ring with chunky tread round a cheese-wheel hub (with holes, so you can see it spin)
  const D = BIKE.axle * 2 + 2, c = D / 2;
  pixSprite(scene, 'bk_wheel', D, D, a => {
    a.ell(c, c, BIKE.axle, BIKE.axle, [0x6a6a7a, 0x3a3a46, 0x1e1e26]);
    for (let q = 0; q < 16; q++) { const an = q / 16 * TAU; a.px(Math.round(c - 0.5 + Math.cos(an) * (BIKE.axle - 0.5)), Math.round(c - 0.5 + Math.sin(an) * (BIKE.axle - 0.5)), 0x16161c); a.px(Math.round(c - 0.5 + Math.cos(an + 0.2) * (BIKE.axle - 2.5)), Math.round(c - 0.5 + Math.sin(an + 0.2) * (BIKE.axle - 2.5)), 0x8a8a9c); }
    a.ell(c, c, BIKE.axle - 5, BIKE.axle - 5, [0xc8d0de, 0x9aa4b4, 0x5a6272]);   // a chrome rim
    a.ell(c, c, BIKE.axle - 6, BIKE.axle - 6, [0xff7a6a, 0xd0301a, 0x8a1a10]);              // red wax rind
    a.ell(c, c, BIKE.axle - 7, BIKE.axle - 7, CHEESE);
    for (const [dx, dy, r] of [[-4, -3, 2], [4, -4, 1.5], [3, 4, 2], [-4, 4, 1.5], [0, -6, 1]]) a.ell(c + dx, c + dy, r, r, CHEESE[2]);
    a.ell(c, c, 2, 2, CHROME);
  });
  // the pick-up: a little chopper
  pixSprite(scene, 'pu_bike', 26, 18, a => {
    for (const x of [6, 20]) { a.ell(x, 12, 5, 5, [0x4a4a58, 0x2a2a34, 0x16161c]); a.ell(x, 12, 2.5, 2.5, CHEESE); }
    a.line([[6, 12], [12, 10], [20, 12]], CHROME[1]);
    a.line([[8, 7], [16, 6]], RED[1], 2); a.poly([[11, 8], [18, 8], [17, 4], [12, 4]], CHEESE);
    a.rect(4, 6, 10, 7, LEATHER[1]); a.line([[16, 5], [20, 12]], CHROME[1]); a.line([[16, 5], [14, 1], [12, 1]], CHROME[1]);
    a.ell(19, 6, 1.5, 1.5, 0xfff6a0);
  });
}

if (typeof Sound !== 'undefined' && Sound.addSfx) Sound.addSfx({
  bkput: A => { const k = Math.min(1, (window.bikeRpm || 0) / 500); A.tone({ type: 'square', f: 52 + 70 * k, f2: 40 + 50 * k, dur: 0.05, vol: 0.07 }); A.tone({ type: 'pulse', duty: 0.125, f: 104 + 140 * k, dur: 0.03, vol: 0.03 }); },
  bkrev: A => { const t = A.now(); A.tone({ type: 'square', f: 60, f2: 220, dur: 0.32, vol: 0.12, t }); A.tone({ type: 'sawtooth', f: 62, f2: 230, dur: 0.32, vol: 0.06, t }); A.tone({ type: 'square', f: 220, f2: 140, dur: 0.3, vol: 0.09, t: t + 0.32 }); A.noise({ f1: 300, f2: 900, dur: 0.5, vol: 0.12 }); },
  bkpop: A => { const t = A.now(); A.tone({ type: 'square', f: 90, f2: 260, dur: 0.18, vol: 0.12, t }); A.noise({ f1: 400, f2: 1400, dur: 0.2, vol: 0.1 }); },
  bksplat: A => { const t = A.now(); A.noise({ f1: 1800, f2: 200, dur: 0.22, vol: 0.4, q: 1.5 }); A.tone({ type: 'triangle', f: 160, f2: 50, dur: 0.18, vol: 0.4, t }); A.tone({ type: 'square', f: 900, f2: 300, dur: 0.06, vol: 0.06, t }); },
  bkbonk: A => { const t = A.now(); A.tone({ type: 'square', f: 300, f2: 1200, dur: 0.16, vol: 0.12, t }); A.tone({ type: 'triangle', f: 140, f2: 60, dur: 0.15, vol: 0.4, t }); A.noise({ ft: 'highpass', f1: 3000, dur: 0.05, vol: 0.1 }); }
});

const BikeMixin = {
  bikeInit() {
    this.bk = null; window.bikeRpm = 0;
    if (this.levelId === 5 && !this.training && !this.camp) this.time.delayedCall(4500, () => this.bikeDrop());   // the Great Grater: a bike falls in to start with
  },

  // a bike pick-up falls in, just ahead of Chris
  bikeDrop(tries) {
    const P = this.pl;
    if (this.state !== 'play' || P.buff || this.pickups.some(p => p.kind === 'buff' && !p.hover)) {     // busy (the hovering CHEESE TIME brie doesn't count): try again in a bit
      if ((tries || 0) < 6 && this.state !== 'rescue' && this.state !== 'gameover') this.time.delayedCall(3000, () => this.bikeDrop((tries || 0) + 1));
      return;
    }
    const B = BUFFS.bike, im = this.add.image(0, 0, B.tex).setDepth(6); bakedGlow(im, B.col, 3, 8);
    this.pickups.push({ kind: 'buff', bk: 'bike', theta: wrap(P.theta + (P.facing || 1) * 70 / R), h: 260, vh: 0, life: 16, spr: im });
  },

  bikeMount() {
    makeBikeArt(this);
    if (this.bk) this.bikeParts(false);
    const P = this.pl;
    this.bk = { a: 0, av: 6, wa: 0, air: false, land: 0, wt: 0, put: 0, smoke: 0, spark: 0, prevSpd: Math.abs(P.vx || 0), ramCd: 0, hold: false,
      frame: this.add.image(0, 0, 'bk_frame').setDepth(6.95), wr: this.add.image(0, 0, 'bk_wheel').setDepth(6.94), wf: this.add.image(0, 0, 'bk_wheel').setDepth(7.05) };
    P.vh = Math.max(P.vh, 160);                                   // a hop up onto it
    Sound.sfx('bkrev'); this.bikeSmoke(6, 1.3);
  },

  // the bike leaves: crash = cartwheels off and blows up; otherwise it rolls on by itself and falls over
  bikeParts(crash) {
    const B = this.bk; if (!B) return; this.bk = null; window.bikeRpm = 0;
    const P = this.pl, f = P.facing < 0 ? -1 : 1, dir = Math.sign(P.vx || 0) || f;
    const fling = (spr, h, vt, vh, rv, life, end) => { spr.setOrigin(0.5, 0.5); spr.bsx = spr.bsy = 1; this.parts.push({ theta: P.theta, h, vt, vh, life, fade: 0.3, rot: spr.rotation - angDiff(P.theta, this.viewT()), rv, spr, end }); };
    if (crash) {
      fling(B.frame, 20, dir * rnd(160, 220), rnd(380, 460), dir * rnd(9, 13), 1.0, function (p) { this.bang(p.theta, 20, 22); this.burst(p.theta, 16, 'spark', 14, 1.2); this.bikeSmoke(8, 1.6, p.theta, 16); Sound.sfx('boom'); this.cameras.main.shake(160, 0.008); });
      fling(B.wr, 11, dir * rnd(60, 120), rnd(300, 420), dir * 16, 1.4); fling(B.wf, 11, dir * rnd(240, 320), rnd(260, 360), dir * 18, 1.4);
    } else {
      fling(B.frame, 18, dir * 150, 120, dir * 2.5, 0.9); fling(B.wr, 11, dir * 130, 160, dir * 12, 0.9); fling(B.wf, 11, dir * 170, 140, dir * 12, 0.9);
      this.bikeSmoke(5, 1.2);
    }
  },

  bikeEnd(quiet) {
    if (!this.bk || this.bk.crashing) return;
    const P = this.pl;
    this.bikeParts(false);
    if (!quiet && this.state === 'play') { P.vh = Math.max(P.vh, 300); Sound.sfx('bkpop'); }
  },

  // a hit while riding: no heart lost - he WIPES OUT
  bikeCrash() {
    const P = this.pl, f = P.facing < 0 ? -1 : 1, dir = Math.sign(P.vx || 0) || f;
    this.bk.crashing = true; this.bikeParts(true); this.endBuff(true);
    P.invuln = 1.6; P.vh = 430; P.vx = -dir * 160;
    this.rig.ouch(true); this.banner('WIPEOUT!'); Sound.sfx('crash'); buzz([60, 40, 90]);
    this.camPunch(0.04); this.camKick(-dir * 10, -6); this.cameras.main.shake(200, 0.009);
  },

  // the rig, seated: he's always "standing still on the ground" as far as his body goes; the bike does the moving
  bikeRigP(P) {
    const q = Object.create(P);
    q.vx = 0; q.h = P.floor || 0; q.vh = 0; q.thrusting = false; q.duck = false; q.diving = false;
    return q;
  },

  bikeSmoke(n, sc, theta, h) {
    const P = this.pl, B = this.bk, f = P.facing < 0 ? -1 : 1;
    let th = theta, hh = h;
    if (th === undefined) { const e = this.bikePt(BIKE.rearX - BIKE.texRX, BIKE.axle + 2); th = wrap(P.theta + e.u / (R + P.h)); hh = P.h + e.v; }
    for (let k = 0; k < n; k++) {
      const im = this.add.image(0, 0, 'puff').setDepth(6.8).setTint(Math.random() < 0.5 ? 0x6a6a7a : 0x4a4a58).setAlpha(0.6);
      im.bsx = im.bsy = rnd(0.1, 0.16) * (sc || 1);
      this.parts.push({ theta: th, h: hh, vt: -f * rnd(20, 70) + rnd(-30, 30), vh: rnd(20, 60), life: rnd(0.5, 0.9), noGrav: true, grow: 0.5, spr: im });
    }
  },

  // a point on the bike (forward from Chris, up from the ground) -> along (u) and up (v), with the wheelie turned in
  bikePt(lx, ly) {
    const B = this.bk, P = this.pl, f = P.facing < 0 ? -1 : 1, a = B ? B.a : 0, rx = BIKE.rearX, dx = lx - rx;
    const px = dx * Math.cos(a) - ly * Math.sin(a), py = dx * Math.sin(a) + ly * Math.cos(a), u = f * (rx + px);
    return { u, v: py - u * u / (2 * (R + P.h)) };   // (the planet curves away under the front wheel)
  },

  bikeUpdate(dt) {
    const P = this.pl, B = this.bk; if (!B) return;
    const f = P.facing < 0 ? -1 : 1, spd = Math.abs(P.vx || 0), dir = Math.sign(P.vx || 0) || f;
    const grounded = P.h <= (P.floor || 0) + 0.5 && P.vh <= 0;
    // ---- the wheelie spring
    if (grounded && B.prevSpd < 45 && spd >= 45) { B.av += 5; Sound.sfx('bkrev'); this.bikeSmoke(4, 1.2); this.dustPuff(P.theta, P.floor || 0, 5, -dir); }   // pulling away: the front comes up
    if (!grounded && !B.air && P.vh > 150) { B.av += 4; Sound.sfx('bkpop'); }                                              // jump: pop a wheelie
    if (grounded && B.air) {                                                                                              // landing: the forks dip, sparks fly
      B.land = 1; this.rig.squash = 1; this.burst(P.theta, P.floor || 0, 'spark', 8, 0.9); this.dustPuff(P.theta, P.floor || 0, 6, 0);
      this.camKick(0, 4); Sound.sfx('clunk'); buzz(25);
    }
    B.air = !grounded;
    const tgt = grounded ? (B.hold ? BIKE.wheelie : 0) : Math.max(-0.2, Math.min(0.45, 0.12 + P.vh / 1400));
    B.av += ((tgt - B.a) * 70 - B.av * 9) * dt; B.a += B.av * dt;
    if (grounded && B.a < 0) { B.a = 0; B.av = Math.max(0, B.av); }
    B.a = Math.max(-0.3, Math.min(0.7, B.a));
    B.land = Math.max(0, B.land - dt * 5);
    B.wa += (P.vx || 0) * dt / BIKE.axle;
    B.prevSpd = spd;
    // ---- WHEELIE points, and the fender scraping the deck
    if (grounded && B.a > 0.3) {
      B.wt += dt; if (B.wt >= 1) { B.wt -= 1; this.addScore(100); this.popup(P.theta, P.h + 90, 'WHEELIE!', '#ffd23f'); }
      if (B.a > 0.42 && spd > 40 && (B.spark -= dt) <= 0) { B.spark = 0.05; const e = this.bikePt(BIKE.rearX - 5, 1); this.burst(wrap(P.theta + e.u / R), P.h + 2, 'spark', 2, 0.6); }
    } else B.wt = 0;
    // ---- engine and exhaust
    window.bikeRpm = spd + (B.hold ? 160 : 0) + (grounded ? 0 : 120);
    if ((B.put -= dt) <= 0) { B.put = 1 / (7 + window.bikeRpm / 30); Sound.sfx('bkput'); }
    if ((B.smoke -= dt) <= 0) { B.smoke = spd > 60 ? 0.1 : 0.25; this.bikeSmoke(1, spd > 60 ? 1 : 0.7); }
    // ---- RUN 'EM OVER
    B.ramCd = Math.max(0, B.ramCd - dt);
    let hit = false;
    for (const e of this.enemies) {
      if (e.hp <= 0 || e.type === 'boss' || e.phased || e.noTouch) continue;
      if (e.h > P.h + 26 || e.h + e.ch + e.r < P.h) continue;                          // above or below the bike
      const rel = angDiff(e.theta, P.theta) * R * f;
      if (rel < BIKE.rearX - 8 - e.r * 0.5 || rel > BIKE.rearX + BIKE.base + 8 + e.r * 0.5) continue;
      if (spd < BIKE.ram && !(B.air || P.vh < -150)) continue;                           // too slow: they can still get him
      if (Math.sign(angDiff(e.theta, P.theta)) !== dir && Math.abs(rel) > 12) continue;   // it's behind him as he drives away
      this.bikeRam(e, dir); hit = true;
    }
    if (hit) this.reapEnemies();
  },

  bikeRam(e, dir) {
    const P = this.pl, B = this.bk, z = this.zoom;
    const big = ((ENEMY[e.type] && ENEMY[e.type].hp) || e.hpMax || e.hp) > 8;     // (slicers and smaller go under the wheels)
    if (big) {                                                   // a big one: ram it, bounce back off it
      if (B.ramCd > 0) return;
      B.ramCd = 0.5; e.hp -= 6; e.hitT = 0.15;
      P.vx = -dir * 220; P.invuln = Math.max(P.invuln, 0.5); B.av += 7;
      this.popup(e.theta, e.h + e.ch + 20, 'CLONK!', '#ffd23f', true); Sound.sfx('clang'); Sound.sfx('clunk'); buzz(40);
      this.burst(e.theta, e.h + e.ch, 'spark', 10, 1); this.camKick(-dir * 8, 3); this.camPunch(0.03);
      return;
    }
    const launch = B.a > 0.22 || P.h > (P.floor || 0) + 4;       // front wheel up (or landing on them): BONK into the sky; otherwise SPLAT flat
    e.hp = 0; e.bikeKill = launch ? 'launch' : 'flat';
    const s = e.spr, fr = s.frame && s.frame.name;
    if (s && s.texture) {
      const c = this.add.image(0, 0, s.texture.key, fr).setOrigin(s.originX, s.originY).setDepth(launch ? s.depth : 5.4).setFlipX(s.flipX);
      if (launch) {
        c.setTintFill(0xffffff); c.bsx = s.bsx || 1; c.bsy = s.bsy || 1;
        this.parts.push({ theta: e.theta, h: e.h, vt: dir * rnd(260, 400), vh: rnd(560, 720), life: 1.3, spr: c, rot: 0, rv: dir * rnd(16, 24), corpse: true, flashT: 0.07 });
        this.popup(e.theta, e.h + e.ch + 16, ['BONK!', 'YEEHAW!', 'BOING!'][Math.floor(Math.random() * 3)], '#7dff8a', true); Sound.sfx('bkbonk');
        B.av += 2;
      } else {
        c.bsx = (s.bsx || 1) * 1.5; c.bsy = (s.bsy || 1) * 0.2; c.setOrigin(s.originX, 1);
        this.parts.push({ theta: e.theta, h: e.h, vt: 0, vh: 0, life: 1.8, fade: 0.5, noGrav: true, spr: c, fn: (p) => { p.h = e.h; p.vh = 0; } });
        this.popup(e.theta, e.h + 24, ['SPLAT!', 'SQUISH!', 'FLATTENED!'][Math.floor(Math.random() * 3)], '#ff9d3a', true); Sound.sfx('bksplat');
        if (this.dzGoo) this.dzGoo(e.theta, e.h + 4, 4, typeof DZ_RED !== 'undefined' ? DZ_RED : 0xd8283a, 0.6, 0.6);
        B.av += 3.5;                                             // the front wheel bumps up over it
        this.burst(e.theta, e.h + 4, 'crumb', 5, 0.8);
      }
    }
    this.camKick(dir * 4, 2); buzz(30); this.hitStop = Math.max(this.hitStop || 0, 0.04);
  },

  // draw the bike round Chris, and sit him on it (after rig.update)
  bikeRender() {
    const P = this.pl, B = this.bk;
    if (this.state === 'chef' || this.state === 'gameover') { this.endBuff(true); return; }
    const z = this.zoom, f = P.facing < 0 ? -1 : 1, d = angDiff(P.theta, this.viewT());
    const s = this.screenPos(P.theta, P.h), tx = Math.cos(d), ty = Math.sin(d), nx = Math.sin(d), ny = -Math.cos(d);
    const at = (lx, ly) => { const p = this.bikePt(lx, ly); return { x: s.x + z * (p.u * tx + p.v * nx), y: s.y + z * (p.u * ty + p.v * ny) }; };
    const rot = d - f * B.a, sq = 1 - 0.08 * Math.sin(B.land * Math.PI);
    const vis = s.vis && P.spr.visible !== false;
    const fr = at(BIKE.rearX, 0);
    B.frame.setVisible(vis).setFlipX(f < 0).setOrigin(f > 0 ? (BIKE.texRX + 0.5) / BIKE.texW : 1 - (BIKE.texRX + 0.5) / BIKE.texW, 1)
      .setPosition(fr.x, fr.y).setRotation(rot).setScale(z, z * sq).setAlpha(P.spr.alpha);
    const wr = at(BIKE.rearX, BIKE.axle), wf = at(BIKE.rearX + BIKE.base, BIKE.axle);
    B.wr.setVisible(vis).setPosition(wr.x, wr.y).setRotation(B.wa).setScale(z).setAlpha(P.spr.alpha);
    B.wf.setVisible(vis).setPosition(wf.x, wf.y).setRotation(B.wa).setScale(z).setAlpha(P.spr.alpha);
    // Chris on the seat: the whole rig tips back with the wheelie
    const r = this.rig, seat = at(0, BIKE.seat + 2 * (1 - sq) * -1);
    r.root.setPosition(seat.x, seat.y).setRotation(rot);
    const T = r.torso, AH = LIMB.ankH;
    for (const [leg, boot, hx, bx, by] of [[r.legF, r.bootF, 5, 13, -6], [r.legB, r.bootB, -5, 9, -7]]) {   // feet up on the pegs, knees up
      boot.setPosition(bx, by).setRotation(-0.15);
      const hip = [T.x + hx, T.y + 1], ank = [bx + Math.sin(-0.15) * AH, by - Math.cos(-0.15) * AH];
      r.bendLimb(leg, hip, r.limbJoint(hip, ank, 6.6, 6.6, -1), ank, 0, LIMB.legIK);
      leg.setVisible(true);
    }
  }
};
