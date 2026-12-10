// =====================================================================================================================
//  hop.js - PLANET HOP : a launch pad flings Chris up to STILTON STAR, a tiny glowing blue-cheese moon, for a
//  20-second treasure grab, then back down for the next wave
//  ------------------------------------------------------------------------------------------------------------------
//  Happens inside the level (no overlay, no new scene): once a level at most, when a wave has just been cleared, a
//  spring pad drops onto the planet ahead of him with a bouncing arrow over it. Run onto it (or wait: after a few
//  seconds he trots there himself) and it BOINGS him into the sky. The camera rises with him - the planet slides away
//  under the screen and the little moon comes down into view - and he lands on top of it beside a treasure chest that
//  bursts open and scatters gold cheese wedges all round the moon (a few float higher up: jump for those). The moon is
//  so small you see nearly all of it; it turns under his feet as he runs (he stays on top, like on the planet) and its
//  gravity is floaty. 20 seconds, then a spring pops up under his feet and fires him home onto the pad.
//  Grab every wedge and the JACKPOT pays out and he heads home early.
//  No rats, no hazards, nothing can hurt him (Level1.update runs only the world, hopUpdate and the render while state
//  is 'hop'; hurt() ignores him). Reward: cheddar (the shop money) + score. All art is one art pixel = one world unit.
//  Mixed into Level1 (HopMixin). Hooks in main.js: hopInit (level set-up), hopWant / hopStart (updateWaves, instead
//  of nextWave), hopUpdate (update, while state === 'hop'), hopPose (render: where the rig is drawn), updateCamera.
// =====================================================================================================================
const HOP = {
  chance: 0.6,          // the chance a level gets a hop at all (L1 always has one); it comes at one random wave clear
  secs: 20,             // time on the moon
  MR: 110,               // the moon's radius, world units
  grav: 1150, jumpV: 400, run: 230,   // floaty moon gravity
  flight: 1.45,         // seconds up / down
  small: 6, big: 30, jackpot: 50       // cheddar per wedge / per golden wheel / for clearing the lot
};

function makeHopArt(scene) {
  makeChefArt(scene);                                                            // (borrows the chef's dust puff)
  if (madeTex(scene, 'hop_moon')) return;
  const INK = 0x1a1020, GOLD = [0xfff0a0, 0xffc62a, 0xb8780a], STEEL = [0xc8cede, 0x8a90a2, 0x4a5062];
  // STILTON STAR: a pale little moon of blue cheese - cream rind, blue veins, a few craters, blue crystals poking out
  const M = HOP.MR, S = M * 2 + 12, c = S / 2;
  pixSprite(scene, 'hop_moon', S, S, a => {
    a.ell(c, c, M, M, [0xfffaf0, 0xf2e6cc, 0xc8b8a0]);
    a.ell(c + 6, c + 6, M - 10, M - 10, 0xe6d6b6);                                  // the shaded lower side
    a.ell(c - 4, c - 4, M - 14, M - 14, 0xf4e8d0);
    // the veins: wandering blue lines (a fixed seed so it's always the same moon)
    let s = 7177; const rr = () => { s = (s * 16807) % 2147483647; return s / 2147483647; };
    for (let v = 0; v < 14; v++) {
      let ang = rr() * Math.PI * 2, d = rr() * (M - 22), x = c + Math.cos(ang) * d, y = c + Math.sin(ang) * d, dir = rr() * Math.PI * 2;
      for (let k = 0; k < 26; k++) {
        dir += (rr() - 0.5) * 1.1; x += Math.cos(dir) * 2; y += Math.sin(dir) * 2;
        if (Math.hypot(x - c, y - c) > M - 5) break;
        a.px(x, y, 0x2a5ab0); a.px(x + 1, y, k % 4 === 0 ? 0x1a3a80 : 0x3a78d0); if (k % 3 === 0) a.px(x, y + 1, 0x8ab8f0);
      }
    }
    for (const [dx0, dy0, r] of [[-30, -22, 12], [24, -36, 8], [30, 20, 15], [-20, 34, 9], [4, 4, 6], [-46, 8, 6], [44, -6, 5], [-6, -50, 5], [8, 50, 7]]) {   // craters
      const dx = Math.round(dx0 * M / 76), dy = Math.round(dy0 * M / 76);
      a.ell(c + dx, c + dy, r, r, 0xc8b490); a.ell(c + dx + 1, c + dy + 1, r - 2, r - 2, 0xddcaa6); a.px(c + dx - r + 2, c + dy - r + 3, 0xfffaf0);
    }
    a.ell(c - 48, c - 56, 12, 6, 0xffffff);                                           // a shine, top left
  });
  pixSprite(scene, 'hop_halo', S + 40, S + 40, a => {                                // a dithered blue glow round it (drawn with alpha)
    const cc = (S + 40) / 2;
    for (let y = 0; y < S + 40; y++) for (let x = 0; x < S + 40; x++) {
      const d = Math.hypot(x + 0.5 - cc, y + 0.5 - cc) - M;
      if (d < 0 || d > 20) continue;
      if (d < 7 || (d < 13 && (x + y) % 2 === 0) || (d < 20 && x % 2 === 0 && y % 2 === 0)) a.px(x, y, 0x7ab8ff);
    }
  }, -1);
  pixSprite(scene, 'hop_crys', 8, 12, a => { a.poly([[1, 11], [3, 0], [7, 11]], [0xc8f0ff, 0x5aa8ff, 0x2a5ab0]); a.line([[3, 2], [3, 9]], 0xffffff); });
  // a gold cheese wedge with holes (the loot) and a big golden wheel (worth five)
  pixSprite(scene, 'hop_wedge', 16, 13, a => {
    a.poly([[0, 12], [15, 12], [15, 2]], GOLD); a.poly([[0, 12], [15, 2], [15, 0], [0, 9]], [0xfff8c8, 0xffe070, 0xc89020]);
    a.ell(9, 9, 1, 1, GOLD[2]); a.ell(13, 6, 1, 1, GOLD[2]); a.px(5, 11, GOLD[2]);
  });
  pixSprite(scene, 'hop_wheel', 22, 22, a => {
    a.ell(11, 11, 10, 10, GOLD); a.ell(11, 11, 6, 6, [0xffe070, 0xffc62a, 0xc89020]);
    a.ell(11, 11, 2, 2, 0xfff8c8); for (const [x, y] of [[5, 7], [16, 6], [15, 15], [6, 16]]) a.px(x, y, GOLD[2]);
  });
  pixSprite(scene, 'hop_spark', 7, 7, a => { a.line([[3, 0], [3, 6]], 0xffffff); a.line([[0, 3], [6, 3]], 0xffffff); a.px(3, 3, 0xfff6a0); }, -1);
  // the treasure chest: shut / lid flung open
  const WOOD = [0xb87a40, 0x7a4a22, 0x4a2a12];
  pixSprite(scene, 'hop_chest', 26, 20, a => {
    a.rect(1, 8, 24, 19, WOOD[1]); a.rrect(1, 1, 24, 9, 3, WOOD); a.line([[1, 9], [24, 9]], WOOD[2]);
    for (const x of [4, 20]) a.rect(x, 1, x + 1, 19, 0xd8b048);
    a.rect(11, 7, 14, 12, 0xffd860); a.px(12, 10, INK);
  });
  pixSprite(scene, 'hop_chest_o', 26, 24, a => {
    a.rect(1, 12, 24, 23, WOOD[1]); for (const x of [4, 20]) a.rect(x, 12, x + 1, 23, 0xd8b048);
    a.rect(2, 10, 23, 13, 0xffe070); a.ell(12, 10, 8, 3, GOLD);                      // a glint of gold inside
    a.poly([[1, 0], [24, 0], [24, 6], [1, 6]], WOOD); a.line([[1, 6], [24, 6]], WOOD[2]);   // the lid, flung back
  });
  // the launch pad: a steel base, a fat coil spring, a cheese-wheel top with arrow lights (three heights)
  for (const [key, sp] of [['hop_pad', 8], ['hop_pad_c', 3], ['hop_pad_u', 20]]) {
    const top = 26 - sp - 8;
    pixSprite(scene, key, 44, 30, a => {
      a.rrect(2, 24, 41, 29, 2, STEEL); a.rect(6, 23, 37, 24, STEEL[2]);
      for (let k = 0; k < 4; k++) { const y = 23 - Math.round((k + 0.5) * sp / 4); a.line([[12, y], [31, y]], k % 2 ? 0x8a90a2 : 0xdfe6f0, 2); }   // the coil
      a.rrect(3, top, 40, top + 7, 3, [0xfff0a0, 0xffc62a, 0xb8780a]);              // the cheese-wheel platter
      a.line([[6, top + 1], [37, top + 1]], 0xfff8d0);
      for (const x of [9, 21, 33]) { a.rect(x - 1, top + 3, x + 1, top + 4, 0x4af0ff); }   // the lights
    });
  }
  pixSprite(scene, 'hop_arrow', 14, 16, a => { a.rect(4, 0, 9, 7, [0xa0ffb0, 0x3ad86a, 0x1a8a3a]); a.poly([[0, 7], [13, 7], [6.5, 15]], [0xa0ffb0, 0x3ad86a, 0x1a8a3a]); });
}

const HopMixin = {
  hopInit() {
    this.hopS = null; this.hopDone = false; this.hopForce = /[?&]hop\b/.test(location.search);
    const d = this.def, n = this.waves ? this.waves.length : 0;
    // which wave clear brings the pad (never the one before the boss); -1 = no hop this level
    this.hopAt = -1;
    if (n >= 3 && (this.hopForce || d.id === 1 || Math.random() < HOP.chance)) this.hopAt = this.hopForce ? 0 : 1 + Math.floor(Math.random() * Math.max(1, n - 3));
  },

  hopWant() {
    const d = this.def, P = this.pl;
    if (this.hopDone || this.hopS || this.hopAt < 0 || this.camp || this.training || !d) return false;
    if (d.cave || d.gorge || d.ocean || d.parm || d.saucer || d.ice || d.hop === false || this.ic || this.bk || (this.herd && this.herd.length)) return false;
    if (typeof Rush !== 'undefined' && Rush.on) return false;
    if (!this.waves || this.waveIdx < this.hopAt || this.waveIdx + 1 >= this.waves.length) return false;
    if (this.gv && this.gv.st !== 'idle') return false;
    if (this.state !== 'play' || !P || P.hp <= 0 || P.pit || P.ob || P.swim || P.buff) return false;
    return true;
  },

  hopProp(key, theta, h, depth) {
    const spr = this.add.image(0, 0, key).setOrigin(0.5, 1).setDepth(depth); spr.bsx = 1; spr.bsy = 1;
    const a = { spr, theta, h, rot: 0 }; this.actors.push(a); this.hopS.props.push(a); return a;
  },
  hopText(txt, y, size, col) {
    const t = this.add.text(this.W / 2, y, txt, { fontFamily: PIXEL, fontSize: size + 'px', color: col || '#ffd23f', stroke: '#1a1020', strokeThickness: 5, align: 'center' }).setOrigin(0.5).setDepth(20);
    this.hopS.hud.push(t); return t;
  },
  // the moon on screen: its centre at the current camera rise (slide 0 = still on the planet, H = up at the moon)
  hopMoonXY(slide) { return { x: this.W / 2, y: Math.round(this.H * 0.66 - this.H + slide) }; },   // (most of the moon on screen, room over him to jump)
  // a point on (or above) the moon, on screen; a = the angle on screen (0 = straight up). The moon turns under him
  // like the planet does (he stays on top), so a spot at moon angle w is at w - spin on screen (hopW)
  hopAt2(a, h, slide) { const m = this.hopMoonXY(slide), r = (HOP.MR + h) * this.zoom; return { x: m.x + r * Math.sin(a), y: m.y - r * Math.cos(a) }; },
  hopW(w, h, slide) { return this.hopAt2(w - (this.hopS.spin || 0), h, slide); },
  // where the pad's top is on screen at a given rise (the planet slides down by it)
  hopPadXY(slide) {
    const S = this.hopS, d = angDiff(S.K, this.camT === undefined ? this.pl.theta : this.camT), r = (R + 18) * this.zoom, cy = this.groundY + R * this.zoom + slide;
    return { x: this.cx + r * Math.sin(d), y: cy - r * Math.cos(d), rot: d };
  },

  hopStart() {
    makeHopArt(this);
    this.hopDone = true; this.state = 'hop';
    const P = this.pl, f = P.facing || 1, K = wrap(P.theta + f * 95 / R);
    const S = this.hopS = { st: 'pad', t: 0, K, props: [], hud: [], moon: [], loot: [], slide: 0, got: 0, jumpWas: true, spin: -0.35 };
    P.vx = 0;
    S.pad = this.hopProp('hop_pad', K, 340, 2.9);                                // it drops out of the sky
    S.arrow = this.hopProp('hop_arrow', K, 999, 2.91); S.arrow.spr.setAlpha(0);
    // the moon and its bits, drawn straight on screen (it isn't on the planet)
    const z = this.zoom;
    S.halo = this.add.image(0, 0, 'hop_halo').setDepth(0.9).setScale(z).setAlpha(0.5);
    S.moonIm = this.add.image(0, 0, 'hop_moon').setDepth(0.95).setScale(z);
    S.crys = [-2.4, -1.2, 0.9, 2.0, 2.9].map(a => ({ a, im: this.add.image(0, 0, 'hop_crys').setOrigin(0.5, 1).setDepth(0.94).setScale(z) }));
    S.chest = { a: 0.35, im: this.add.image(0, 0, 'hop_chest').setOrigin(0.5, 1).setDepth(6.4).setScale(z) };
    S.hud.push(S.halo, S.moonIm, S.chest.im); for (const k of S.crys) S.hud.push(k.im);
    S.title = this.hopText('PLANET HOP!', Math.max(90, this.H * 0.26), 14);
    this.tweens.add({ targets: S.title, alpha: 0, delay: 1700, duration: 500 });
    Sound.sfx('whoosh');
  },

  // the loot: 10 gold wedges round the moon (a few higher up - jump for those) and two golden wheels up top
  hopLoot() {
    const S = this.hopS, z = this.zoom, spots = [];
    for (let i = 0; i < 10; i++) { const a = 0.32 + (i + 1) * Math.PI * 2 / 11; spots.push({ a, h: i % 3 === 1 ? 52 : 14, big: false }); }
    spots.push({ a: Math.PI * 0.62, h: 72, big: true }, { a: -Math.PI * 0.6, h: 72, big: true });
    for (const s of spots) {
      const im = this.add.image(0, 0, s.big ? 'hop_wheel' : 'hop_wedge').setDepth(6.5).setScale(z).setAlpha(0);
      S.hud.push(im); S.loot.push({ a: s.a, h: s.h, big: s.big, im, fly: 0, ph: Math.random() * 6 });
    }
  },

  hopUpdate(dt, raw) {
    const S = this.hopS; if (!S) return;
    const P = this.pl, z = this.zoom, H = this.H;
    S.t += dt;
    if (S.st === 'pad') {
      // the pad drops and lands; an arrow bobs over it; run onto it (or he walks there himself after a while)
      S.pad.h = Math.max(0, S.pad.h - dt * 900);
      if (S.pad.h <= 0 && !S.padDown) { S.padDown = true; Sound.sfx('clunk'); this.burst(S.K, 4, 'crumb', 8, 0.7); this.cameras.main.shake(90, 0.004); S.arrow.spr.setAlpha(1); }
      S.arrow.h = 48 + Math.abs(Math.sin(S.t * 5)) * 14;
      const inp = { left: !!raw.left, right: !!raw.right, jump: !!raw.jump, fire: false, down: false };
      if (S.t > 3.2) { inp.left = inp.right = false; inp.jump = false; const d = angDiff(S.K, P.theta) * R; if (d > 0) inp.right = true; else inp.left = true; }
      this.updatePlayer(dt, inp);
      this.updatePickups(dt);
      if (S.padDown && Math.abs(angDiff(S.K, P.theta)) * R < 16 && P.h <= 2 && P.vh <= 0) {
        P.theta = S.K; P.vx = 0; P.vh = 0; P.h = 0;
        S.pad.spr.setTexture('hop_pad_c'); Sound.sfx('stretch'); S.arrow.spr.setAlpha(0);
        S.st = 'crouch'; S.t = 0;
      }
      return;
    }
    if (S.st === 'crouch') {                                                      // squash down on the spring... BOING
      if (S.t > 0.22) {
        S.pad.spr.setTexture('hop_pad_u'); Sound.sfx('boing'); Sound.sfx('whoosh'); if (typeof buzz === 'function') buzz(40);
        S.from = this.hopPadXY(0); S.st = 'up'; S.t = 0;
      }
      this.hopRise(0); return;
    }
    if (S.st === 'up' || S.st === 'down') {
      const u = Math.min(1, S.t / HOP.flight), e = u < 0.5 ? 2 * u * u : 1 - Math.pow(-2 * u + 2, 2) / 2;
      const up = S.st === 'up', slide = up ? H * e : H * (1 - e);
      this.hopRise(slide);
      // his flight, in the starting camera's frame (then the camera's rise is added back on)
      // his flight, worked out in the world (the camera's rise is added back on): pad <-> the moon
      const a0 = up ? S.from : this.hopAt2(0, 0, 0), a1 = up ? this.hopAt2(0, 0, 0) : this.hopPadXY(0);
      const k = up ? 1 - Math.pow(1 - u, 2.2) : Math.pow(u, 1.6), side = Math.sin(u * Math.PI) * 70 * z * (up ? 1 : -1);
      S.cx = a0.x + (a1.x - a0.x) * k + side; S.cy = a0.y + (a1.y - a0.y) * k + slide;
      S.rot = Math.PI * 2 * (u < 0.5 ? 2 * u * u : 1 - Math.pow(-2 * u + 2, 2) / 2) * (up ? 1 : -1);
      S.vh = up ? (u < 0.85 ? 400 : -200) : -300;
      if (u >= 1) {
        if (up) {
          S.st = 'moon'; S.t = 0; S.M = { a: S.spin, h: 0, vh: 0, f: 1 }; S.left = HOP.secs;
          Sound.sfx('clunk'); this.cameras.main.shake(100, 0.005); this.hopDust(0, 6);
          S.name = this.hopText('STILTON STAR', H - 22, 12, '#9ad0ff');
          this.tweens.add({ targets: S.name, alpha: 0, delay: 1500, duration: 600 });
          S.clock = this.hopText('' + HOP.secs, 64, 14, '#ffffff'); S.clock.setAlpha(0);
          S.pad.spr.setTexture('hop_pad');
        } else this.hopEnd();
      }
      return;
    }
    if (S.st === 'moon') {
      this.hopRise(H);
      const M = S.M, inp = raw;
      // the chest bursts open and flings the loot out round the moon
      if (!S.opened && S.t > 0.35) {
        S.opened = true; S.chest.im.setTexture('hop_chest_o'); Sound.sfx('reveal'); Sound.sfx('coin'); this.hopLoot();
        S.clock.setAlpha(1);
        for (const L of S.loot) L.fly = 0.001;
      }
      if (S.opened) S.left = Math.max(0, S.left - dt);
      if (S.clock) { const n = Math.ceil(S.left); S.clock.setText('' + n).setColor(n <= 5 ? '#ff7a6a' : '#ffffff'); if (n <= 5 && n !== S.lastTick) { S.lastTick = n; Sound.sfx('blip'); } }
      // running round the moon: right is his right, so he goes round and upside down underneath
      const mv = (inp.right ? 1 : 0) - (inp.left ? 1 : 0);
      if (mv) M.f = mv;
      M.vx = mv * HOP.run;
      M.a = wrap(M.a + M.vx * dt / (HOP.MR + M.h));
      const jp = !!inp.jump;
      if (jp && !S.jumpWas && M.h <= 0) { M.vh = HOP.jumpV; Sound.sfx('jump'); }
      S.jumpWas = jp;
      M.vh -= HOP.grav * dt; M.h += M.vh * dt;
      if (M.h <= 0) { if (M.vh < -250) this.hopDust(0, 3); M.h = 0; M.vh = 0; }
      S.spin = M.a;
      const me = this.hopAt2(0, M.h, H);
      S.cx = me.x; S.cy = me.y; S.rot = 0; S.vh = M.vh; S.vx = M.vx;
      // grab the loot
      const body = this.hopAt2(0, M.h + 26, H);
      for (const L of S.loot) {
        if (L.got || L.fly < 1) continue;
        const p = this.hopW(L.a, L.h, H);
        if (Math.hypot(p.x - body.x, p.y - body.y) < 30 * z) {
          L.got = true; S.got++;
          const v = L.big ? HOP.big : HOP.small;
          Shop.earn(this.registry, v); if (typeof Ach !== 'undefined') Ach.stat('cheddar', v); this.addScore(L.big ? 1000 : 200);
          Sound.sfx(L.big ? 'power' : 'pickup'); this.pl.coinPop = 0.3;
          this.tweens.add({ targets: L.im, scale: z * 1.8, alpha: 0, duration: 260, onComplete: () => L.im.setVisible(false) });
          this.hopFloat(p.x, p.y - 12 * z, '+' + v, L.big);
        }
      }
      if (S.opened && S.got >= S.loot.length && !S.all) {
        S.all = true; Shop.earn(this.registry, HOP.jackpot); this.addScore(3000); Sound.sfx('bells'); Sound.sfx('achieve');
        const j = this.hopText('JACKPOT!\n+' + HOP.jackpot + ' CHEDDAR', Math.max(90, H * 0.28), 14); this.tweens.add({ targets: j, alpha: 0, delay: 1300, duration: 400 });
        S.left = Math.min(S.left, 1.4);
      }
      if (S.opened && S.left <= 0 && M.h <= 0.01) {                               // time's up: a spring pops up under his feet - home
        S.st = 'pop'; S.t = 0; S.clock.setVisible(false);
        S.spring = this.add.image(0, 0, 'hop_pad_c').setOrigin(0.5, 1).setDepth(6.9).setScale(z); S.hud.push(S.spring);
        Sound.sfx('stretch');
      }
    }
    else if (S.st === 'pop') {
      this.hopRise(H);
      const q = this.hopAt2(0, -6, H);
      S.spring.setPosition(Math.round(q.x), Math.round(q.y)).setTexture(S.t > 0.25 ? 'hop_pad_u' : 'hop_pad_c');
      const me = this.hopAt2(0, S.t > 0.25 ? 14 : 4, H); S.cx = me.x; S.cy = me.y; S.rot = 0; S.vh = 0; S.vx = 0;
      if (S.t > 0.3) {
        Sound.sfx('boing'); Sound.sfx('whoosh');
        this.tweens.add({ targets: S.spring, alpha: 0, duration: 400 });
        // he's going back to the pad: put him there now (so the camera's already looking at it)
        P.theta = S.K; P.h = 0; P.vh = 0; P.vx = 0; this.camT = P.theta; this.camV = 0;
        S.st = 'down'; S.t = 0;
      }
    }
    // the loot flying out of the chest, then bobbing in place
    for (const L of S.loot) {
      if (L.got) continue;
      if (L.fly > 0 && L.fly < 1) L.fly = Math.min(1, L.fly + dt / 0.7);
      const c0 = this.hopW(S.chest.a, 10, S.slide), c1 = this.hopW(L.a, L.h + Math.sin(this.t * 3 + L.ph) * 3, S.slide), k = L.fly;
      const x = c0.x + (c1.x - c0.x) * k, y = c0.y + (c1.y - c0.y) * k - Math.sin(k * Math.PI) * 60 * z;
      L.im.setPosition(Math.round(x), Math.round(y)).setAlpha(L.fly > 0 ? 1 : 0).setRotation(L.fly < 1 ? k * 9 : L.a - S.spin + Math.sin(this.t * 2 + L.ph) * 0.15);
      if (L.fly >= 1 && Math.random() < dt * 2.5) this.hopSpark(x + rnd(-8, 8) * z, y + rnd(-8, 8) * z);
    }
  },

  // the camera's rise: the planet slides down off the screen, the moon slides down into view
  hopRise(slide) {
    const S = this.hopS, z = this.zoom; S.slide = slide;
    this.camSlide = slide; this.cy = this.groundY + R * z + slide;
    const m = this.hopMoonXY(slide);
    S.moonIm.setPosition(m.x, m.y).setRotation(-S.spin); S.halo.setPosition(m.x, m.y).setAlpha(0.45 + 0.1 * Math.sin(this.t * 2));
    for (const k of S.crys) { const p = this.hopW(k.a, -2, slide); k.im.setPosition(Math.round(p.x), Math.round(p.y)).setRotation(k.a - S.spin); }
    const c = this.hopW(S.chest.a, -1, slide); S.chest.im.setPosition(Math.round(c.x), Math.round(c.y)).setRotation(S.chest.a - S.spin);
  },

  hopDust(a, n) {
    const S = this.hopS, z = this.zoom;
    for (let i = 0; i < n; i++) {
      const p = this.hopAt2(a + rnd(-0.06, 0.06), 0, S.slide), im = this.add.image(p.x, p.y, 'ck_puff').setDepth(7.1).setScale(z).setAlpha(0.8);
      S.hud.push(im);
      const out = this.hopAt2(a + rnd(-0.25, 0.25), rnd(10, 22), S.slide);
      this.tweens.add({ targets: im, x: out.x, y: out.y, alpha: 0, duration: rnd(350, 550), onComplete: () => im.setVisible(false) });
    }
  },
  hopSpark(x, y) {
    const S = this.hopS, im = this.add.image(Math.round(x), Math.round(y), 'hop_spark').setDepth(6.6).setScale(this.zoom);
    S.hud.push(im); this.tweens.add({ targets: im, alpha: 0, scale: this.zoom * 0.3, duration: 380, onComplete: () => im.destroy() });
  },
  hopFloat(x, y, txt, big) {
    const t = this.add.text(Math.round(x), Math.round(y), txt, { fontFamily: PIXEL, fontSize: big ? '12px' : '9px', color: '#ffd23f', stroke: '#1a1020', strokeThickness: 3 }).setOrigin(0.5).setDepth(20);
    this.hopS.hud.push(t); this.tweens.add({ targets: t, y: y - 26, alpha: 0, duration: 700, onComplete: () => t.setVisible(false) });
  },

  // render: where to draw him while he's off the planet (null = the usual place)
  hopPose(P) {
    const S = this.hopS;
    if (!S || !(S.st === 'up' || S.st === 'down' || S.st === 'moon' || S.st === 'pop') || S.cx === undefined) return null;
    const Q = Object.create(P);
    Q.h = S.st === 'moon' ? S.M.h : (S.st === 'pop' ? 0 : 200); Q.vh = S.vh || 0; Q.vx = S.vx || 0; Q.floor = 0;
    Q.facing = S.st === 'moon' ? S.M.f : (P.facing || 1); Q.firing = 0; Q.aimA = 0; Q.duck = false; Q.thrusting = false; Q.swim = false;
    return { P: Q, x: Math.round(S.cx), y: Math.round(S.cy), rot: S.rot || 0 };
  },

  hopEnd() {
    const S = this.hopS; if (!S) return;
    for (const a of S.props) {
      if (a === S.pad) continue;
      const i = this.actors.indexOf(a); if (i >= 0) this.actors.splice(i, 1); a.spr.destroy();
    }
    for (const o of S.hud) if (o && o.destroy) o.destroy();
    const pad = S.pad;                                                            // the pad sinks away
    this.tweens.add({ targets: pad.spr, bsy: 0.02, alpha: 0, duration: 300, delay: 500, onComplete: () => { const i = this.actors.indexOf(pad); if (i >= 0) this.actors.splice(i, 1); pad.spr.destroy(); } });
    this.camSlide = 0; this.cy = this.groundY + R * this.zoom;
    const P = this.pl; P.theta = S.K; P.h = 0; P.vh = 0; P.vx = 0;
    Sound.sfx('clunk'); this.cameras.main.shake(120, 0.006); this.burst(S.K, 4, 'crumb', 10, 0.8);
    this.hopS = null;
    P.invuln = Math.max(P.invuln || 0, 1);
    this.state = 'play';
    this.nextWave();
  }
};
