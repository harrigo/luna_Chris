// =====================================================================================================================
//  gflip.js - GRAVITY FLIP (level 1, the Gruyere Globe - a little moon with weak gravity)
//  ------------------------------------------------------------------------------------------------------------------
//  Every half a minute or so the moon's gravity hiccups. First a clear warning (an alarm, a rumble, the rats hop about
//  and look worried, the planet's rim flashes), then the whole world turns over: the camera spins 180 degrees so the
//  planet hangs at the top of the screen. Chris's boots keep him stuck on, but every rat on the ground FALLS OFF THE
//  CEILING - floating away from the planet, flailing, harmless - and his shots curve "down" after them. Chris is
//  floaty too: big, slow jumps. A few seconds later a second warning, the world spins back the right way up and
//  everything that was floating drops back onto the planet with a splat (a few points of damage).
//  Meant to be fun and surprising, not harder: floating rats can't touch or shoot you, and controls stay screen-true
//  (left on the stick is left on the screen, the aim stick points where you point).
//  The HUD and the touch buttons stay put: while the world is turned, they are drawn by a second camera that doesn't spin.
//  Mixed into Level1 (GFlipMixin). Hooks in main.js: gvInit (set-up), gvUpdate (every frame), gvFloat (enemy loop),
//  gvInput (readInput), gvShot (player bullets), fxTick (zoom).
// =====================================================================================================================
const GV = {
  first: 14, gap: [24, 32],          // seconds of play before the first flip, then between flips
  warn: 2.4, warnBack: 1.4,          // warning before flipping over / before flipping back
  spin: 0.75, hold: 7,               // how long the turn takes, how long the world stays upside down
  shotLift: 520,                     // px/s/s: shots curve away from the planet while flipped
  chrisGrav: 0.55,                   // Chris's gravity while flipped (floaty jumps)
  landDmg: 2,                        // damage a floating rat takes when gravity comes back and it lands
  hudDepth: 19.8                     // things at or above this depth are HUD (drawn by the steady camera)
};
const GV_FLYERS = new Set(['flyer', 'drone', 'anchovy', 'ovendrone', 'kamikaze', 'skimmer']);

const GFlipMixin = {
  gvInit() {
    this.gvDropCam();
    this.cameras.main.setRotation(0);
    this.gv = this.def && this.def.gflip && !this.camp && !this.training && !this.def.cave ? { st: 'idle', t: GV.first, rot: 0, k: 0 } : null;
    this.gvOn = false; this.gvMirror = false; this.gvZoom = 1;
  },

  gvDropCam() {                                       // back to one world camera: nothing ignores the main camera any more, the HUD camera goes
    const C = this.gvCam; if (!C) return;
    if (this.gvSplitFn) { this.events.off('prerender', this.gvSplitFn); this.gvSplitFn = null; }
    const mask = ~(this.cameras.main.id | C.id);
    for (const o of this.children.list) o.cameraFilter &= mask;      // (the pixel look, if on, sets its own split again next frame)
    this.cameras.remove(C, true); this.gvCam = null;
  },
  gvSplitCam() {                                      // HUD (high depth) onto its own camera that never turns
    if (this.gvCam) return;
    const C = this.gvCam = this.cameras.add(0, 0, this.W, this.H).setName('gvHud'); C.transparent = true;
    // which camera draws what, every frame just before drawing (after the pixel look's own split, pixellook.js):
    // the HUD only on the steady camera; the world on whichever camera it was on before, never the steady one
    this.gvSplitFn = () => {
      let all = 0; for (const c of this.cameras.cameras) all |= c.id;
      const solo = all & ~C.id;
      for (const o of this.children.list) o.cameraFilter = o.depth >= GV.hudDepth ? solo : (o.cameraFilter | C.id);
    };
    this.events.on('prerender', this.gvSplitFn);
    this.events.once('shutdown', () => { if (this.gvSplitFn) this.events.off('prerender', this.gvSplitFn); this.gvSplitFn = null; this.gvCam = null; });
  },

  gvEligible(e) { return e.type !== 'boss' && !e.launch && !e.dummy && !e.gv && e.hp > 0 && !GV_FLYERS.has(e.kind) && e.baseH === undefined; },
  gvLift(e) {                                         // a rat loses its footing and falls off the ceiling
    e.gv = { vh: rnd(160, 260), th: rnd(95, 190) * (e.big ? 0.75 : 1), spin: rnd(2.2, 4) * (Math.random() < 0.5 ? -1 : 1), vt: rnd(-30, 30), down: false, roll0: e.roll };
    e.roll = e.roll || 0;
  },

  gvUpdate(dt) {
    const G = this.gv; if (!G) return;
    const cam = this.cameras.main, play = this.state === 'play' && !this.paused;
    const boss = this.enemies.some(e => e.type === 'boss');
    G.t -= dt;
    if (G.st === 'idle') {
      if (!play || boss || this.waveIdx < 0) { G.t = Math.max(G.t, 4); }
      else if (G.t <= 0) { G.st = 'warn'; G.t = GV.warn; G.beep = 0; this.banner('GRAVITY FLIP!'); Sound.sfx('alarm'); Sound.sfx('rumble'); buzz([30, 60, 30]); }
    } else if (G.st === 'warn' || G.st === 'warnBack') {
      if (!play) { if (G.st === 'warn') { G.st = 'idle'; G.t = 4; return; } G.t = Math.min(G.t, 0); }
      G.beep -= dt; if (G.beep <= 0 && G.t > 0.4) { G.beep = 0.6; Sound.sfx('gfbeep'); }
      cam.shake(80, 0.0025);
      if (G.t <= 0) {
        if (G.st === 'warn') { G.st = 'spin'; G.t = GV.spin; G.from = 0; this.gvFlipOver(); }
        else { G.st = 'spinBack'; G.t = GV.spin; G.from = Math.PI; this.gvFlipBack(); }
      }
    } else if (G.st === 'spin' || G.st === 'spinBack') {
      const u = 1 - Math.max(0, G.t) / GV.spin, e = u < 0.5 ? 4 * u * u * u : 1 - Math.pow(-2 * u + 2, 3) / 2;   // ease in-out
      G.rot = G.from + Math.PI * e;
      this.gvZoom = 1 + 0.18 * Math.sin(Math.PI * u);                   // a little push-in mid-turn
      if (G.t <= 0) {
        this.gvZoom = 1;
        if (G.st === 'spin') { G.st = 'flipped'; G.t = GV.hold; G.rot = Math.PI; }
        else { G.st = 'idle'; G.t = rnd(GV.gap[0], GV.gap[1]); G.rot = 0; this.gvMirror = false; this.gvDropCam(); }
      }
    } else if (G.st === 'flipped') {
      if (!play || boss) G.t = Math.min(G.t, 0);
      if (G.t <= 0) { G.st = 'warnBack'; G.t = play && !boss ? GV.warnBack : 0.01; G.beep = 0; Sound.sfx('alarm'); }
    }
    if (this.gvOn) for (const e of this.enemies) if (this.gvEligible(e)) this.gvLift(e);   // newcomers fall off too
    this.gvMirror = Math.cos(G.rot) < 0;
    cam.setRotation(G.rot);
  },

  gvFlipOver() {
    this.gvOn = true; this.gvSplitCam();
    this.gvGrav0 = this.gravMul; this.gravMul = (this.gravMul || 1) * GV.chrisGrav;
    Sound.sfx('gflip'); Sound.sfx('whoosh'); buzz([50, 30, 80]);
    this.cameras.main.flash(160, 200, 220, 255);
    for (const e of this.enemies) if (this.gvEligible(e)) this.gvLift(e);
  },
  gvFlipBack() {
    this.gvOn = false; this.gravMul = this.gvGrav0;
    Sound.sfx('gflipBack'); Sound.sfx('whoosh'); buzz([50, 30, 80]);
    for (const e of this.enemies) if (e.gv) { e.gv.down = true; e.gv.vh = Math.min(e.gv.vh, 0); }
  },
  // a rat floating loose (called from updateEnemies instead of its own behaviour: it can't walk, bite or shoot)
  gvFloat(e, dt) {
    const F = e.gv;
    e.theta = wrap(e.theta + F.vt / (R + e.h) * dt); F.vt *= Math.exp(-0.6 * dt);
    if (!F.down) {
      F.vh += ((F.th + 8 * Math.sin(e.t * 2.2 + e.seed)) - e.h) * 5 * dt - F.vh * 1.8 * dt;   // drift out to its own height and bob
      e.roll += F.spin * dt * (0.5 + 0.5 * Math.min(1, Math.abs(F.vh) / 120 + 0.4));
      if (e.spr) e.spr.trot = Math.sin(e.t * 14 + e.seed) * 0.12;     // flailing
    } else {
      F.vh -= 1500 * dt;                                                  // gravity's back
      e.roll += F.spin * dt * 1.6;
    }
    e.h = Math.max(0, e.h + F.vh * dt);
    if (F.down && e.h <= 0) {                                             // THUD
      e.h = 0; e.roll = F.roll0; if (e.spr) e.spr.trot = 0; e.gv = null; e.stunT = 0.6;
      e.hp -= GV.landDmg; e.flash = 0.08; e.flashCd = 0.15; if (e.spr) { e.spr.setTintFill(0xffffff); e.spr.hsq = 1.4; }
      this.burst(e.theta, 4, 'crumb', 8, 0.8); Sound.sfx(e.hp <= 0 ? 'squelch' : 'bonk');
      if (e.hp <= 0) this.popup(e.theta, e.ch + 30, 'SPLAT!', '#ffd23f', false);
      this.cameras.main.shake(60, 0.003);
    }
  },

  // controls stay true to the SCREEN while the world is upside down: left is still left, the aim stick points where you push
  gvInput(d) {
    const l = d.left; d.left = d.right; d.right = l;
    if (d.mvx !== undefined) d.mvx = -d.mvx;
    if (d.aim) d.aim = { x: -d.aim.x, y: -d.aim.y };
  },

  // shots curve away from the planet - "down" the screen, after the floating rats
  gvShot(b, dt) { if (!b.grav && !b.blast) b.vh += GV.shotLift * dt; }
};
