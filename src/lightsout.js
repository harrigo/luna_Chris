// =====================================================================================================================
//  lightsout.js - LIGHTS-OUT WAVE (level 5, The Great Grater - an industrial asteroid with its own power plant)
//  ------------------------------------------------------------------------------------------------------------------
//  A wave marked `dark: true` in LEVELS starts with a POWER CUT: the factory hum winds down, the lights stutter a few
//  times and go out. For the whole wave the planet is dark: you see by Chris's muzzle flash, the glow of every shot,
//  explosions and steam vents, the emergency beacons still flashing on the deck - and the rats' glowing eyes
//  (red pairs for the rats, a single red lamp on each drone), which show even far off in the black.
//  When the wave's last rat falls the power clunks back on with a flicker.
//  Meant as variety, NOT extra difficulty: every warning (drone laser sights, falling-block targets) and every enemy
//  shot is drawn above the dark, Chris keeps a soft glow round him, the radar still works, and the wave's rats arrive
//  a moment later so nobody jumps you while the lights stutter.
//  The dark is the same trick as the Lactose Labyrinth's (labyrinth.js labDark): one render texture over the world,
//  with every light rubbed out of it in a single pass.
//  Mixed into Level1 (LightsOutMixin). Hooks in main.js: loInit (set-up), loWave (nextWave), loDraw (every frame).
// =====================================================================================================================
const LO = {
  dark: 0.84,                  // how black it gets (1 = pitch black)
  col: 0x02030a,               // the colour of the dark (a cold blue-black)
  cut: 1.5,                    // seconds the lights stutter before they go out
  back: 0.8,                   // seconds they stutter coming back
  delay: 1.6,                  // the dark wave's rats arrive this much later (they don't jump you mid-flicker)
  me: 135, flash: 250, shot: 54, eShot: 46, boom: 1.25, eyeFar: 70
};

const LightsOutMixin = {
  loInit() {
    this.lo = null;
    if (this.loRT) { this.loRT.destroy(); this.loEyes.destroy(); this.loRT = this.loEyes = this.loStamp = null; }
  },

  // nextWave: a dark wave cuts the power; the wave after it (or the boss) brings it back if it isn't back already
  loWave(w) {
    if (w && w.dark && !this.training && !this.def.cave) {
      for (const s of this.queue) s.t += LO.delay;
      this.lo = { st: 'cut', t: 0, k: 0 }; Sound.sfx('powercut'); this.cameras.main.shake(120, 0.003);
    } else if (this.lo && this.lo.st !== 'back') this.loRestore();
  },
  loRestore() { if (!this.lo) return; this.lo.st = 'back'; this.lo.t = 0; Sound.sfx('powerup'); },

  // how dark it is right now (0..1 of LO.dark): the stutter is a fixed on/off pattern, so it reads as a real fault
  loLevel(dt) {
    const L = this.lo; L.t += dt;
    if (L.st === 'cut') {
      if (L.t >= LO.cut) { L.st = 'dark'; this.banner('LIGHTS OUT!'); Sound.sfx('clunk'); return 1; }
      const f = L.t / LO.cut, pat = [0, 1, 0, 0, 1, 1, 0, 1, 1, 1, 0, 1, 1, 1, 1, 1];
      return pat[Math.min(pat.length - 1, Math.floor(f * pat.length))] * (0.55 + 0.45 * f);
    }
    if (L.st === 'back') {
      if (L.t >= LO.back) { this.lo = null; return 0; }
      const pat = [1, 0, 1, 1, 0, 1, 0, 0, 0, 0], f = L.t / LO.back;
      return pat[Math.min(pat.length - 1, Math.floor(f * pat.length))];
    }
    // the wave is over: every rat gone and none to come
    if (this.state === 'play' && !this.queue.length && !this.enemies.some(e => e.hp > 0)) this.loRestore();
    return 1;
  },

  loDraw() {
    if (!this.lo) { if (this.loRT) this.loRT.setVisible(false), this.loEyes.clear(); if (this.facG) this.facG.setDepth(7.55); return; }
    const W = this.W, H = this.H, z = this.zoom, t = this.t, P = this.pl, dt = this.paused ? 0 : (this.lastDt || 0.016);
    if (!this.textures.exists('lolamp')) {        // the disc each light is rubbed out with: stepped rings, dithered at the edges (the retro look, like glow.js)
      const N = 64, tx = this.textures.createCanvas('lolamp', N, N), c = tx.getContext(), img = c.createImageData(N, N), B = [[0, 2], [3, 1]];
      for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
        const d = Math.hypot(x + 0.5 - N / 2, y + 0.5 - N / 2) / (N / 2), v = Math.max(0, 1 - d * d) * 5 + (B[(y >> 1) & 1][(x >> 1) & 1] - 1.5) * 0.25;
        img.data[(y * N + x) * 4 + 3] = Math.round(Math.max(0, Math.min(5, Math.floor(v + 0.5))) / 5 * 255); img.data[(y * N + x) * 4] = img.data[(y * N + x) * 4 + 1] = img.data[(y * N + x) * 4 + 2] = 255;
      }
      c.putImageData(img, 0, 0); tx.refresh(); tx.setFilter(Phaser.Textures.FilterMode.NEAREST);
    }
    if (!this.loRT || !this.loRT.scene) {
      this.loRT = this.add.renderTexture(0, 0, W + 64, H + 64).setOrigin(0).setPosition(-32, -32).setDepth(14).setScrollFactor(0);
      this.loStamp = this.make.image({ key: 'lolamp', add: false }); this.loEyes = this.add.graphics().setDepth(14.2);
    }
    if (this.loRT.width !== W + 64 || this.loRT.height !== H + 64) this.loRT.setSize(W + 64, H + 64);
    const k = this.loLevel(dt); if (!this.lo) return this.loDraw();
    const RT = this.loRT.setVisible(true), S = this.loStamp, eg = this.loEyes; eg.clear();
    if (this.facG) this.facG.setDepth(14.3);      // drone laser sights and falling-block targets glow through the dark
    RT.clear(); RT.fill(LO.col, LO.dark * k);
    if (k <= 0) return;
    RT.beginDraw();
    const rub = (x, y, r, a) => { S.setPosition(x + 32, y + 32).setScale(r * 2 / 64).setAlpha(Math.min(1, a)); RT.batchDraw(S); };
    const at = (th, h) => this.screenPos(th, h);
    // Chris: a soft glow round him, so you never lose yourself
    const me = at(P.theta, P.h + 26); rub(me.x, me.y, LO.me * z, 0.95);
    // the MUZZLE FLASH: every shot lights up a big patch for a blink
    if (this.muzzle && (P.firing > 0 || P.beamOn)) { const m = this.muzzle; rub(m.x, m.y, LO.flash * z * (0.85 + Math.random() * 0.3), 1); }
    // shots, his and theirs, carry their own light
    for (const b of this.pBullets.slice(0, 16)) { const q = at(b.theta, b.h); if (q.vis !== false) rub(q.x, q.y, LO.shot * z, 0.75); }
    for (const b of this.eBullets.slice(0, 24)) { const q = at(b.theta, b.h); if (q.vis !== false) rub(q.x, q.y, LO.eShot * z, 0.9); }
    // every other light in the level: bangs, sparks, the charged shot, power-ups (main.js addLight)
    for (const l of this.lights) { const q = at(l.theta, l.h); if (q.vis !== false) rub(q.x, q.y, l.r * LO.boom * z, l.a * (l.life / l.max) * 1.4); }
    // steam vents about to blow (and blowing) light themselves up - you can always see the hazard coming
    for (const G of (this.geysers || [])) {
      if (G.st === 'erupt') { const q = at(G.theta, 60); rub(q.x, q.y, 150 * z, 0.9); }
      else if (G.st === 'warn') { const q = at(G.theta, 10); rub(q.x, q.y, 80 * z, 0.5 + 0.4 * Math.abs(Math.sin(t * 14))); }
    }
    // the emergency beacons on the deck keep flashing: little pools of light
    for (const q of this.props) if (q.halo && q.halo.blink && !q.hidden) {
      const on = ((t * q.halo.blink / 2 + q.halo.blinkOff) % 1) < 0.5; if (!on) continue;
      const s = at(q.theta, q.h + 14); if (s.vis !== false) rub(s.x, s.y, 95 * z, 0.8);
    }
    // pickups glint so you can find them
    for (const pk of this.pickups) { const q = at(pk.theta, pk.h + 6); if (q.vis !== false) rub(q.x, q.y, 34 * z, 0.6); }
    // the welders' blowtorches light their own faces
    for (const e of this.enemies) if (e.ai === 'welder' && (e.state === 'tell' || e.state === 'flame')) {   // (and you see the flame coming)
      const R = this.def.radius || 300, q = at(wrap(e.theta + (e.face || 1) * (e.state === 'flame' ? 45 : 18) / R), e.h + 16);
      rub(q.x, q.y, (e.state === 'flame' ? 120 : 60) * z, 0.9);
    }
    RT.endDraw(true);
    // EYES in the dark: drawn over it. Rats get a pair (looking the way they face), drones one red lamp. They blink.
    const r = Math.max(2, Math.round(2.2 * z));
    for (const e of this.enemies) {
      if (e.hp <= 0 || e.dead || e.type === 'boss' || (e.spr && !e.spr.visible)) continue;
      const seed = e.seed || 0, bl = (t * 0.8 + seed * 3) % 4; if (bl < 0.1) continue;   // a blink every few seconds
      const fly = e.type === 'drone' || e.type === 'flyer', dir = e.face || e.dir || (e.spr && e.spr.flipX ? -1 : 1) || 1, R = this.def.radius || 300;
      const hh = fly ? e.h + (e.ch || 12) * 0.1 : e.h + (e.ch || 12) * 1.35, th = wrap(e.theta + dir * (e.r || 14) * (fly ? 0 : 0.3) / R);
      const q = at(th, hh); if (q.vis === false) continue;
      if (Math.hypot(q.x - me.x, q.y - me.y) < LO.eyeFar * z * 0.6) continue;   // right next to Chris his glow shows the whole rat
      const a = 0.65 + 0.35 * Math.sin(t * 3 + seed * 7);
      if (fly) {
        eg.fillStyle(0xff2a1a, 0.25 * a).fillRect(Math.round(q.x - r * 3), Math.round(q.y - r * 3), r * 6, r * 6);
        eg.fillStyle(0xff4a2a, 1).fillRect(Math.round(q.x - r), Math.round(q.y - r), r * 2, r * 2);
      } else {
        const col = e.type === 'gogglerat' ? 0x8aff4a : 0xffd23f, gap = Math.round((e.type === 'slicer' ? 6 : 4.5) * z);   // goggles glow green, the rest a hungry yellow
        eg.fillStyle(col, 0.22 * a).fillRect(Math.round(q.x - gap - r * 3), Math.round(q.y - r * 2.5), gap * 2 + r * 6, r * 5);
        eg.fillStyle(col, 1).fillRect(Math.round(q.x - gap - r), Math.round(q.y - r), r * 2, r * 2).fillRect(Math.round(q.x + gap - r), Math.round(q.y - r), r * 2, r * 2);
      }
    }
  }
};
