// =====================================================================================================================
//  roundup.js - COW ROUND-UP : the end of the Brie-muda Triangle
//  ------------------------------------------------------------------------------------------------------------------
//  The Phantom Milkmaid is beaten, and the herd she followed into the Triangle - the skeletal ghost cows she threw at
//  you - is loose and lost all over the brie. Before Bessie drops in, herd them home: a column of moonlight comes down
//  on an old cattle gate, and a cow that wanders into it is lifted up and away, at rest at last.
//  Ghost cows are skittish: walk up to one and it trots away from you, so you get round the far side of it and drive
//  it towards the light (jet over one to get behind it). Shots go straight through them.
//  No gun needed, nothing can hurt you (the boss is down), and nothing is lost if you run out of time: each cow home is
//  points and cheddar, all five is a big bonus. Then the rescue plays as usual.
//  Mixed into Level1 (RoundupMixin). LEVELS entry: roundup: true. Hooks in main.js: ruInit (level set-up), win()
//  (starts it once instead of the rescue), updateWaves (waits while it runs), the play loop (ruUpdate).
// =====================================================================================================================
const RU = {
  n: 5, time: 45,                     // cows; seconds before the light goes
  near: 120, flee: 250, wander: 22,   // how close Chris spooks a cow (world units); its top trot; its idle drift
  pen: 24,                            // how close to the middle of the light counts as in
  penOff: 1.1,                        // where the light comes down: this far round from Chris (radians)
  pts: 500, ched: 6, allPts: 3000, allChed: 30
};

function makeRoundupArt(scene) {
  if (madeTex(scene, 'ru_beam')) return;
  // the column of moonlight: soft and dithered at the edges, brightest down the middle
  pixSprite(scene, 'ru_beam', 56, 160, () => {}, -1, (g, w, h) => {
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const e = 1 - Math.abs(x + 0.5 - w / 2) / (w / 2), k = e * (0.55 + 0.45 * y / h);
      const c = k > 0.8 ? 0xf4fcff : k > 0.55 ? 0xc8ecff : k > 0.3 ? 0x8ac8f0 : 0x5a8ad0;
      const keep = k > 0.55 || (k > 0.3 && (x + y) % 2 === 0) || (k > 0.12 && (x + y * 3) % 4 === 0);
      if (keep) g[y * w + x] = c;
    }
  });
  // an old cattle gate: two posts, a crossbar, a lantern
  pixSprite(scene, 'ru_gate', 64, 40, a => {
    const WD = [0xb08a5a, 0x7a5a34, 0x4a3420];
    a.rect(4, 6, 9, 39, WD[1]); a.line([[4, 6], [4, 39]], WD[0]); a.rect(54, 6, 59, 39, WD[1]); a.line([[54, 6], [54, 39]], WD[0]);
    a.rect(9, 14, 54, 17, WD[1]); a.line([[9, 14], [54, 14]], WD[0]); a.rect(9, 26, 54, 28, WD[2]);
    a.line([[10, 27], [53, 15]], WD[2], 2);
    a.line([[57, 6], [57, 2]], 0x3a3a48); a.rrect(53, 0, 61, 8, 1, [0xfff6c0, 0xffd860, 0xb08020]); a.rect(56, 3, 58, 5, 0xffffff);
    a.rect(2, 4, 11, 6, WD[2]); a.rect(52, 4, 61, 5, WD[2]);
  });
  // a pale ring on the ground under each ghost cow, so you can spot them on the white brie
  pixSprite(scene, 'ru_halo', 60, 12, () => {}, -1, (g, w, h) => {
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const nx = (x + 0.5 - w / 2) / (w / 2), ny = (y + 0.5 - h / 2) / (h / 2), r = nx * nx + ny * ny;
      if (r <= 1 && r > 0.55) g[y * w + x] = 0x7dfcff; else if (r <= 0.55 && (x + y) % 2 === 0) g[y * w + x] = 0x4a9ad8; }
  });
  // the herd counter: a little cow skull, lit (home) or dark (still out)
  const head = (key, lit) => pixSprite(scene, key, 14, 12, a => {
    const B = lit ? [0xffffff, 0xd8f0ff, 0x8ab0d8] : [0x6a6a80, 0x4a4a60, 0x2a2a3a];
    a.poly([[2, 3], [12, 3], [11, 9], [7, 11], [3, 9]], B); a.poly([[2, 3], [0, 0], [4, 2]], B); a.poly([[12, 3], [13, 0], [10, 2]], B);
    a.px(5, 5, lit ? 0x2a2a3a : 0x1a1020); a.px(9, 5, lit ? 0x2a2a3a : 0x1a1020); if (lit) { a.px(5, 5, 0x7dfcff); a.px(9, 5, 0x7dfcff); }
  });
  head('ru_head1', true); head('ru_head0', false);
  // the arrow at the edge of the screen that points the way to the light
  pixSprite(scene, 'ru_arrow', 16, 14, a => { a.poly([[0, 4], [8, 4], [8, 0], [15, 7], [8, 13], [8, 10], [0, 10]], [0xf4fcff, 0xa8dcff, 0x5a8ad0]); });
}

const RoundupMixin = {
  ruInit() { this.ru = null; this.ruDone = false; },

  ruStart() {
    makeRoundupArt(this);
    this.ruDone = true;
    const P = this.pl, side = Math.random() < 0.5 ? 1 : -1, pen = wrap(P.theta + side * RU.penOff);
    const cowKey = this.textures.exists('ghostcow0') ? 'ghostcow' : null;
    const U = this.ru = { t: 0, left: RU.time, pen, home: 0, cows: [], end: 0, mooT: 2 };
    // the light and the gate (world things, placed every frame)
    U.beam = { spr: this.add.image(0, 0, 'ru_beam').setOrigin(0.5, 1).setDepth(2.95).setAlpha(0), theta: pen, h: 0, rot: 0 };
    U.gate = { spr: this.add.image(0, 0, 'ru_gate').setOrigin(0.5, 1).setDepth(3.05), theta: pen, h: -2, rot: 0 };
    U.beam.spr.bsx = 1; U.beam.spr.bsy = 2.4;
    this.actors.push(U.beam, U.gate);
    this.tweens.add({ targets: U.beam.spr, alpha: 0.75, duration: 900 });
    // the herd, scattered round the planet (never right on top of the light, or of Chris)
    for (let i = 0; i < RU.n; i++) {
      let th = 0;
      for (let k = 0; k < 20; k++) { th = wrap(pen + (i + 0.5 + rnd(-0.3, 0.3)) * TAU / RU.n); if (Math.abs(angDiff(th, pen)) * R > 160 && Math.abs(angDiff(th, P.theta)) * R > 90) break; }
      const spr = this.add.image(0, 0, cowKey ? 'ghostcow0' : 'bessie').setOrigin(0.5, 1).setDepth(5.5).setAlpha(0);
      const c = { spr, theta: th, h: 6, rot: 0, vt: 0, st: 'wander', drift: rnd(-1, 1), dT: rnd(1, 3), ph: Math.random() * 6, f: 0, key: cowKey };
      this.tweens.add({ targets: spr, alpha: 1, duration: 600, delay: 200 + i * 150 });
      c.halo = { spr: this.add.image(0, 0, 'ru_halo').setOrigin(0.5, 0.5).setDepth(5.45).setAlpha(0.9), theta: th, h: 2, rot: 0 }; this.actors.push(c.halo);
      U.cows.push(c); this.actors.push(c);
    }
    // the HUD: five skulls (lit as each cow gets home), the time left, the arrow to the light
    const W = this.W;
    U.heads = U.cows.map((c, i) => this.add.image(W / 2 + (i - (RU.n - 1) / 2) * 18, 60, 'ru_head0').setDepth(20).setScrollFactor(0));
    U.bar = this.add.rectangle(W / 2, 72, RU.n * 18, 3, 0xa8dcff, 1).setDepth(20).setScrollFactor(0);
    U.arrow = this.add.image(0, 0, 'ru_arrow').setDepth(20).setScrollFactor(0).setVisible(false);
    U.title = this.add.text(W / 2, Math.max(90, this.H * 0.26), 'ROUND UP THE HERD!', { fontFamily: PIXEL, fontSize: '14px', color: '#d8f0ff', stroke: '#1a1020', strokeThickness: 5 }).setOrigin(0.5).setDepth(20).setScrollFactor(0);
    this.tweens.add({ targets: U.title, alpha: 0, delay: 2200, duration: 600 });
    if (this.waveText) this.waveText.setText('ROUND-UP');
    Sound.music(this.def.music); Sound.intensity(0); Sound.sfx('moo'); Sound.sfx('shine');
  },

  ruUpdate(dt) {
    const U = this.ru; if (!U) return;
    const P = this.pl;
    U.t += dt;
    if (!U.end) U.left = Math.max(0, U.left - dt);
    U.bar.width = RU.n * 18 * U.left / RU.time;
    for (const c of U.cows) {
      c.ph += dt;
      if (c.st === 'home') {                                       // lifted up the light, fading
        if (c.halo) { c.halo.spr.setAlpha(Math.max(0, c.halo.spr.alpha - dt * 2)); }
        c.h += 90 * dt; c.spr.setAlpha(Math.max(0, c.spr.alpha - dt * 0.5)); c.theta = wrap(c.theta + angDiff(U.pen, c.theta) * Math.min(1, dt * 3));
        c.rot = Math.sin(c.ph * 2) * 0.15; continue;
      }
      if (c.halo) c.halo.theta = c.theta;
      if (c.st === 'gone') continue;
      const d = angDiff(c.theta, P.theta) * R, ad = Math.abs(d);   // + : the cow is ahead of Chris (higher theta)
      let want;
      if (ad < RU.near && P.h < 140 && !U.end) {                   // spooked: trot away from him
        const k = 1 - ad / RU.near;
        want = Math.sign(d || 1) * (RU.flee * (0.35 + 0.65 * k));   // (up close it trots faster than he runs: you drive it, you don't overtake it)
        if (c.st !== 'flee') { c.st = 'flee'; if (Math.random() < 0.4) Sound.sfx('moo'); if (U.t - (c.yelp || -9) > 3) { c.yelp = U.t; this.popup(c.theta, c.h + 50, '!', '#d8f0ff', false); } }
      } else {                                                     // drifting about, nibbling the brie
        c.st = 'wander'; c.dT -= dt;
        if (c.dT <= 0) { c.dT = rnd(1.5, 3.5); c.drift = Math.random() < 0.3 ? 0 : rnd(-1, 1); }
        want = c.drift * RU.wander;
      }
      c.vt += (want - c.vt) * Math.min(1, dt * 5);
      c.theta = wrap(c.theta + c.vt * dt / R);
      c.h = 6 + Math.sin(c.ph * 1.6) * 4;
      c.rot = c.st === 'flee' ? Math.sin(c.ph * 12) * 0.06 : 0;
      if (Math.abs(c.vt) > 4) c.spr.setFlipX(c.vt < 0);
      if (c.key) { c.f += dt * (2 + Math.abs(c.vt) / 25); c.spr.setTexture(c.key + (Math.floor(c.f) % 2)); }
      if (Math.abs(angDiff(c.theta, U.pen)) * R < RU.pen && !U.end) this.ruHome(c);
    }
    // the arrow at the screen edge, when the light is out of sight
    const dPen = angDiff(U.pen, this.viewT()), off = Math.abs(dPen) * R * this.zoom > this.W * 0.42;
    U.arrow.setVisible(off && !U.end);
    if (off) { const s = Math.sign(dPen); U.arrow.setFlipX(s < 0).setPosition(s > 0 ? this.W - 26 : 26, this.H * 0.5 + Math.sin(U.t * 4) * 3); }
    U.mooT -= dt; if (U.mooT <= 0) { U.mooT = rnd(3, 6); if (!U.end) Sound.sfx('moo'); }
    // all home, or the light's going
    if (!U.end && (U.home >= RU.n || U.left <= 0)) {
      U.end = U.t;
      const all = U.home >= RU.n;
      if (all) { this.addScore(RU.allPts); this.spillCheddar(U.pen, 40, RU.allChed); Sound.sfx('achieve'); }
      else Sound.sfx('sigh');
      for (const c of U.cows) if (c.st !== 'home' && c.st !== 'gone') { c.st = 'gone'; this.tweens.add({ targets: [c.spr, c.halo.spr], alpha: 0, duration: 1200 }); }
      U.title.setText(all ? 'THE HERD IS HOME!' : U.home + ' OF ' + RU.n + ' HOME').setAlpha(1).setColor(all ? '#ffd23f' : '#d8f0ff');
      this.tweens.add({ targets: U.title, alpha: 0, delay: 1800, duration: 500 });
      this.tweens.add({ targets: U.beam.spr, alpha: 0, delay: 1400, duration: 900 });
    }
    if (U.end && U.t - U.end > 2.6) this.ruEnd();
  },

  ruHome(c) {
    const U = this.ru;
    c.st = 'home'; c.vt = 0; U.home++;
    U.heads[U.home - 1].setTexture('ru_head1').setScale(1.8); this.tweens.add({ targets: U.heads[U.home - 1], scale: 1, duration: 300, ease: 'Back.easeOut' });
    this.addScore(RU.pts); this.spillCheddar(U.pen, 30, RU.ched);
    this.burst(U.pen, 30, 'spark', 10, 0.8);
    Sound.sfx('moo'); Sound.sfx('chime');
  },

  ruEnd() {
    const U = this.ru; if (!U) return;
    for (const a of [U.beam, U.gate, ...U.cows, ...U.cows.map(c => c.halo)]) { const i = this.actors.indexOf(a); if (i >= 0) this.actors.splice(i, 1); a.spr.destroy(); }
    for (const o of [...U.heads, U.bar, U.arrow, U.title]) o.destroy();
    this.ru = null;
    this.startRescue();
  }
};
