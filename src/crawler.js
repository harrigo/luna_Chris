// ============================================================================
//  crawler.js - THE DANGLER (v3.204): a thing that lives on the cave roof
//
//  A cave has a ceiling, and until now nothing used it. The Dangler does: a bloated, pale grub-spider that scuttles
//  along the roof upside down on six jointed legs, a swollen sac of glowing bile hanging under it, a head at the
//  bottom with a cluster of mismatched eyes and a maw that splits open sideways. It's out of reach of a chef on the
//  ground - he has to jet up to it, or wait for it to come down.
//
//    CRAWL   scuttles along the roof to get over him
//    AIM     stops, swells, its maw gapes and drools (the tell, about half a second)
//    SPIT    three gobs of bile, lobbed at where he's standing
//    DROP    every other attack it lets itself down on a thread to about head height, hangs there swinging, and
//            sprays a fan of bile sideways - nasty, but that's when it's easy to hit - then hauls itself back up
//
//  The little one (danglet) is half the size, quicker, spits once and never comes down: for other caves, or in packs.
//  Any level can have them: it needs a roof (def.roof = { fn: 'methodName' } for a height that varies, or { h: 230 }).
// ============================================================================

function makeCrawlerArt(scene) {
  if (scene.textures.exists('dangler')) return;
  const INK = 0x1a1020, LEG = [0x6a5a66, 0x40343e, 0x221a24], FLESH = [0xf2dcd0, 0xd0a8a4, 0x94686e], SAC = [0xe8f07a, 0xa8c838, 0x5e7a1c], VEIN = 0x8a3a4a, MAW = 0x3a0a14, GUM = [0xe86a7a, 0xb03a50, 0x701c30];
  const eye = (a, x, y, r, col) => { a.ell(x, y, r + 1, r + 1, INK); a.ell(x, y, r, r, [0xffffff, 0xf0e8d8, 0xc8b8a8]); a.ell(x + 0.5, y + 0.8, r * 0.55, r * 0.55, col); a.ell(x + 0.5, y + 0.8, r * 0.26, r * 0.26, INK); a.px(Math.round(x - r * 0.3), Math.round(y - r * 0.3), 0xffffff); };
  // it's drawn HANGING: the top of the picture is the roof it's gripping
  const body = (a, f, open) => {
    const cx = 36, sw = [0, 1, 0, -1][f], pulse = open ? 2 : [0, 1, 0, 1][f];
    // six legs: up from the shoulders to a knee, then up again to a claw hooked in the rock (they take turns to step)
    for (let i = 0; i < 6; i++) { const sd = i < 3 ? -1 : 1, j = i % 3, step = ((f + (i % 2) * 2) % 4 === 1) ? 3 : 0;
      const sx = cx + sd * (5 + j * 3), sy = 20 + j * 2, kx = cx + sd * (15 + j * 7) + sw, ky = 14 - j * 2 + step, fx = cx + sd * (21 + j * 6) + sw * 2, fy = 2 + step;
      a.line([[sx, sy], [kx, ky], [fx, fy]], INK, 4); a.line([[sx, sy], [kx, ky], [fx, fy]], LEG[1], 2); a.line([[sx, sy - 1], [kx, ky - 1]], LEG[0], 1);
      a.ell(kx, ky, 2, 2, LEG[0]); a.px(fx, fy - 1, 0xf0e0c0); a.px(fx + sd, fy, 0xf0e0c0);                                    // a knuckle, a claw
      for (const u of [0.35, 0.7]) a.px(Math.round(kx + (fx - kx) * u + sd), Math.round(ky + (fy - ky) * u), INK); }               // bristles
    // the thorax, hunched against the roof
    a.ell(cx, 19, 12, 8, INK); a.ell(cx, 19, 11, 7, FLESH); a.ell(cx - 4, 16, 4, 2, 0xfff4ec);
    for (const x of [-7, 0, 7]) a.line([[cx + x, 13], [cx + x + 1, 24]], FLESH[2], 1);                                             // the plates of its back
    // the sac of bile, swelling when it's about to spit: veined, lit from inside
    const sy0 = 33 + pulse * 0.5, rx = 13 + pulse, ry = 12 + pulse;
    a.ell(cx + sw, sy0, rx + 1, ry + 1, INK); a.ell(cx + sw, sy0, rx, ry, SAC); a.ell(cx + sw - 4, sy0 - 4, rx * 0.45, ry * 0.4, 0xfbffc0); a.ell(cx + sw - 5, sy0 - 5, 2, 1.5, 0xffffff);
    a.line([[cx + sw - 9, sy0 - 6], [cx + sw - 5, sy0], [cx + sw - 8, sy0 + 7]], VEIN, 1); a.line([[cx + sw + 8, sy0 - 7], [cx + sw + 5, sy0 - 1], [cx + sw + 9, sy0 + 6]], VEIN, 1); a.line([[cx + sw - 5, sy0], [cx + sw - 1, sy0 + 3]], VEIN, 1);
    for (const [x, y] of [[-3, 4], [4, -2], [1, 7]]) a.ell(cx + sw + x, sy0 + y, 1.5, 1.5, SAC[2]);                                // things floating in it
    // the head, at the bottom: too many eyes, none the same size
    const hy = 50 + pulse;
    a.ell(cx + sw, hy, 11, 9, INK); a.ell(cx + sw, hy, 10, 8, FLESH); a.ell(cx + sw - 3, hy - 4, 5, 2, 0xfff4ec);
    eye(a, cx + sw - 5, hy - 2, 4.2, 0xd8281e); eye(a, cx + sw + 5, hy - 3, 2.8, 0xf0b020); eye(a, cx + sw + 1, hy - 6, 1.9, 0xd8281e); eye(a, cx + sw - 9, hy + 2, 1.6, 0xf0b020); eye(a, cx + sw + 9, hy + 1, 1.7, 0xd8281e);
    // the maw: it splits SIDEWAYS, needle teeth both sides, a string of drool
    if (open) { a.ell(cx + sw, hy + 9, 7, 8, INK); a.ell(cx + sw, hy + 9, 6, 7, MAW); a.ell(cx + sw, hy + 11, 3, 3.5, GUM);
      for (const y of [4, 7, 10, 13]) { a.poly([[cx + sw - 6, hy + y], [cx + sw - 1.5, hy + y + 1.2], [cx + sw - 6, hy + y + 2.4]], 0xfff6e0); a.poly([[cx + sw + 6, hy + y], [cx + sw + 1.5, hy + y + 1.2], [cx + sw + 6, hy + y + 2.4]], 0xfff6e0); }
      a.line([[cx + sw - 1, hy + 16], [cx + sw - 1, hy + 21]], SAC[1], 1); a.px(cx + sw - 1, hy + 22, SAC[0]); }
    else { a.line([[cx + sw, hy + 3], [cx + sw, hy + 11]], INK, 2); a.ell(cx + sw, hy + 8, 3, 4.5, INK); a.ell(cx + sw, hy + 8, 2, 3.5, MAW);
      for (const y of [5, 8]) { a.poly([[cx + sw - 2.5, hy + y], [cx + sw, hy + y + 1], [cx + sw - 2.5, hy + y + 2]], 0xfff6e0); a.poly([[cx + sw + 2.5, hy + y], [cx + sw, hy + y + 1], [cx + sw + 2.5, hy + y + 2]], 0xfff6e0); }
      if (f % 2) a.line([[cx + sw + 1, hy + 12], [cx + sw + 1, hy + 15 + f]], SAC[1], 1); }
    for (const sd of [-1, 1]) a.line([[cx + sw + sd * 7, hy + 5], [cx + sw + sd * 10, hy + 10], [cx + sw + sd * 7, hy + 13]], INK, 2);  // feelers either side of it
  };
  for (let f = 0; f < 4; f++) pixSprite(scene, 'dangler' + (f ? '_w' + f : ''), 72, 76, a => body(a, f, false));
  pixSprite(scene, 'dangler_s', 72, 76, a => body(a, 0, true));
  // a gob of bile
  pixSprite(scene, 'dglob', 14, 14, a => { a.ell(7, 7, 6, 6, INK); a.ell(7, 7, 5, 5, SAC); a.ell(5, 5, 2, 1.6, 0xfbffc0); a.px(9, 9, SAC[2]); });
}

Object.assign(ENEMY, {
  dangler: { hp: 9, r: 20, ch: -34, tex: 'dangler', oy: 0.03, drop: 0.5, ai: 'dangler', k: 1.2, big: true },
  danglet: { hp: 4, r: 13, ch: -22, tex: 'dangler', oy: 0.03, drop: 0.3, ai: 'dangler', k: 0.72 },
});

const CrawlerMixin = {
  // how high the roof is over an angle on the planet
  crawlRoof(theta) { const RF = this.def.roof; return RF && RF.fn && this[RF.fn] ? this[RF.fn](theta) : (RF && RF.h) || 230; },
  crawlerAI(e, dt, P) {
    const big = e.type === 'dangler', toP = angDiff(P.theta, e.theta), distP = Math.abs(toP) * R, side = Math.sign(toP) || 1, roof = this.crawlRoof(e.theta);
    if (!e.cw) { makeCrawlerArt(this); e.cw = { st: 'crawl', t: 0, cd: rnd(1.2, 2.2), n: 0, len: 0, want: (Math.random() < 0.5 ? -1 : 1) * rnd(70, 120) }; e.h = roof; e.noStomp = true; e.noToon = true; e.spr.setDepth(5.2); }
    const C = e.cw; C.t += dt; C.cd -= dt;
    const set = s => { C.st = s; C.t = 0; };
    const wantOff = () => (Math.random() < 0.5 ? -1 : 1) * (big ? rnd(80, 130) : rnd(30, 90));   // never straight overhead: off to one side, where he can see it (and where it comes down beside him, not on him)
    const SCALE = e.spr.bsy || 1, mouth = () => e.h - 66 * SCALE;                                  // where the bile comes out
    const spitAt = (spread) => {                                                                    // lob one at where he is
      const y0 = mouth(), g = 620, fall = Math.max(40, y0 - (P.h + 20)), air = Math.sqrt(2 * fall / g) + 0.12, vt = Math.max(-300, Math.min(300, toP * R / air)) + spread;
      const b = this.addEBullet('dglob', e.theta, y0, vt, 30, 8, 3); b.grav = g; Sound.sfx('splat');
    };
    let moving = false, open = false;
    if (C.st === 'crawl') {
      e.h = roof; C.len = 0;
      const tgt = toP * R + C.want, sp = big ? 78 : 120;
      if (Math.abs(tgt) > 14) { e.theta = wrap(e.theta + Math.sign(tgt) * sp / R * dt); moving = true; }
      if (C.cd <= 0 && distP < (big ? 190 : 150)) { set('aim'); Sound.sfx('growl'); if (this.bossWarn) this.bossWarn(e, big ? 0.55 : 0.4); }
    } else if (C.st === 'aim') {
      e.h = roof; open = true;
      if (C.t > (big ? 0.55 : 0.4)) {
        C.n++;
        // (the anchor: its body hangs about 80 below that, so its head ends up at his chest)
        if (big && C.n % 2 === 0) { set('drop'); C.hangH = Math.max(120, Math.min(roof - 50, P.h + 128)); Sound.sfx('swish'); }
        else { set('spit'); C.shots = big ? 3 : 1; C.gap = 0; }
      }
    } else if (C.st === 'spit') {
      e.h = roof; open = true; C.gap -= dt;
      if (C.gap <= 0 && C.shots > 0) { C.shots--; C.gap = 0.2; spitAt((1 - C.shots) * 34 * (Math.random() < 0.5 ? -1 : 1) * (big ? 1 : 0)); }
      if (C.shots <= 0 && C.gap <= -0.15) { set('crawl'); C.cd = big ? rnd(2.2, 3.2) : rnd(1.6, 2.4); C.want = wantOff(); }
    } else if (C.st === 'drop') {                                                                   // letting itself down on a thread
      C.len = Math.min(roof - C.hangH, C.len + 260 * dt); e.h = roof - C.len;
      if (C.len >= roof - C.hangH - 1) { set('hang'); C.fired = 0; }
    } else if (C.st === 'hang') {                                                                   // swinging at head height: a fan of bile each way it swings
      e.h = roof - C.len; e.theta = wrap(e.theta + Math.cos(C.t * 2.6) * 34 / R * dt);
      open = C.t > 0.5 && (C.t % 0.9) < 0.35;
      if (C.t > 0.65 + C.fired * 0.9 && C.fired < 2) { C.fired++; const y0 = mouth();
        for (let k = -1; k <= 1; k++) { const b = this.addEBullet('dglob', e.theta, y0, side * (210 + k * 40), 120 + k * 90, 8, 2.6); b.grav = 520; }
        Sound.sfx('splat'); Sound.sfx('swish'); }
      if (C.t > 2.5) set('climb');
    } else if (C.st === 'climb') {
      C.len = Math.max(0, C.len - 200 * dt); e.h = roof - C.len;
      if (C.len <= 0) { set('crawl'); C.cd = rnd(2, 3); C.want = wantOff(); }
    }
    e.dir = side; e.spr.setFlipX(side < 0);
    e.roll = C.st === 'hang' ? Math.sin(C.t * 2.6) * 0.16 : C.st === 'aim' ? Math.sin(C.t * 44) * 0.03 : 0;   // swinging on its thread; shuddering as it swells
    e.spr.setTexture(open ? 'dangler_s' : 'dangler' + (moving || C.st === 'drop' || C.st === 'climb' ? ['', '_w1', '_w2', '_w3'][Math.floor(e.t * 9) % 4] : (Math.floor(e.t * 2.2) % 2 ? '_w1' : '')));
    this.crawlLive = true;
  },
  // the threads they hang from (and the drool), drawn once a frame for all of them
  crawlerDraw() {
    if (!this.crawlLive && !this.crawlG) return;
    const g = this.crawlG || (this.crawlG = this.add.graphics().setDepth(5.1)); g.clear(); this.crawlLive = false;
    const z = this.zoom;
    for (const e of this.enemies) { const C = e.cw; if (!C || e.hp <= 0 || C.len < 2 || !e.spr.visible) continue;
      const a = this.screenPos(e.theta, this.crawlRoof(e.theta)), b = this.screenPos(e.theta, e.h);
      g.lineStyle(3 * z, 0x1a1020, 0.9).lineBetween(a.x, a.y, b.x, b.y); g.lineStyle(1.4 * z, 0xe8f0c0, 0.9).lineBetween(a.x, a.y, b.x, b.y); }
  },
};
