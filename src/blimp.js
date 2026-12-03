// =====================================================================================================================
//  blimp.js - THE IMPERIAL BOMBER (v3.221): the Rat Empire's airships over Parmesan Prime, as real enemies
//  ------------------------------------------------------------------------------------------------------------------
//  The blimps in the sky over the city were scenery. These ones fight: a patched red gasbag with gold ribs and the
//  crown on its side, a wooden gondola slung under it with a goggled rat at the wheel and a propeller thrashing at
//  the back. It makes BOMBING RUNS - cruises over, and as it comes up on Chris the bay doors drop open (the tell: a
//  bomb hanging there, a '!'), then it lets a rind bomb go, sails on past and comes about for another run. Hurt, it
//  smokes, lists and speeds up, dropping two a run. Shot down, it doesn't just pop: the wreck goes down burning, nose
//  first, and blows up where it lands - flattening any rats underneath it.
//  Shoot it (aim up), jump at it off a ledge, or jetpack up to it. Mixed into Level1 (blimpAI from the enemy loop,
//  blimpUpdate from parmUpdate, blimpDown when one's killed).
// =====================================================================================================================
function makeBlimpArt(scene) {
  if (scene.game.__blimpArt) return; scene.game.__blimpArt = true;
  const DARK = 0x1a1018, RED = [0xf0644a, 0xb82c1c, 0x66100e], REDL = [0xffa080, 0xf0644a, 0xb82c1c], GOLD = [0xfff0a0, 0xf0b828, 0x9a6410], WOOD = [0xc89058, 0x8a5a2a, 0x4e3014];
  const STEEL = [0xeaf2ff, 0x9aa8c0, 0x4a5670], FUR = [0xc8bcb4, 0x8e7e76, 0x54443e], PINK = [0xffc0cc, 0xf08aa0, 0xb04a68], GLOW = [0xfff6a0, 0xffb030, 0xe0501a], PARM = [0xfff4c0, 0xf2d27a, 0xb8903a];
  const paint = (a, o) => {
    const cx = 56, cy = 24, rx = 50, ry = 19, hh = x => ry * Math.sqrt(Math.max(0, 1 - ((x - cx) / rx) ** 2));
    // the tail: two gold fins and a red rudder that waggles
    a.poly([[2, 6], [20, 16], [20, 24], [4, 22]], GOLD); a.poly([[2, 42], [20, 32], [20, 24], [4, 26]], GOLD);
    a.poly([[0, 20 + o.rud], [12, 21], [12, 27], [0, 28 + o.rud]], RED);
    // the gasbag: red, lit along the top, darker ribs, a gold band round its middle, patches, the crown
    a.ell(cx, cy, rx, ry, RED); a.ell(cx - 2, cy - 7, rx - 9, ry - 10, REDL);
    for (const x of [22, 38, 56, 74, 90]) { const h = hh(x); a.line([[x, cy - h + 1], [x - 2, cy + h - 1]], RED[2]); }
    for (let x = 8; x <= 104; x++) { const y = cy + 3 + Math.round(((x - cx) / rx) ** 2 * 2); if (Math.abs(y - cy) < hh(x)) { a.px(x, y, GOLD[1]); a.px(x, y + 1, GOLD[2]); } }
    a.ell(104, cy, 4, 6, GOLD);
    a.poly([[48, 23], [48, 12], [52, 17], [56, 9], [60, 17], [64, 12], [64, 23]], GOLD); a.rect(48, 21, 64, 23, GOLD[1]); a.px(56, 18, RED[0]); a.px(51, 20, 0x9ab8ff); a.px(61, 20, 0x9ab8ff);
    a.rect(28, 10, 34, 15, RED[2]); for (const [x, y] of [[27, 9], [35, 9], [27, 16], [35, 16], [31, 9], [31, 16]]) a.px(x, y, GOLD[0]);      // a stitched patch
    a.rect(78, 30, 83, 34, RED[2]); for (const [x, y] of [[77, 29], [84, 29], [77, 35], [84, 35]]) a.px(x, y, GOLD[0]);
    // the rigging, and the gondola: planks, a gold rail, lit portholes
    for (const [x0, x1] of [[40, 38], [52, 51], [64, 65], [74, 76]]) a.line([[x0, cy + hh(x0) - 1], [x1, 48]], DARK);
    a.rrect(34, 47, 80, 58, 3, WOOD); a.rect(35, 47, 79, 48, GOLD[1]); a.rect(36, 53, 78, 53, WOOD[2]);
    for (const x of [40, 49]) { a.rect(x - 1, 49, x + 5, 53, DARK); a.rect(x, 50, x + 4, 52, o.hurt ? GLOW[2] : GLOW[0]); }
    // the pilot leaning out of the front: a leather cap, goggles, a long snout into the wind
    a.ell(67, 45, 6, 4, WOOD); a.ell(69, 49, 6, 5.5, FUR); a.poly([[73, 47], [83, 50], [73, 54]], FUR); a.ell(83, 50, 1.8, 1.8, PINK);
    a.ell(69, 47, 4, 4, GOLD[2]); a.ell(69, 47, 3, 3, 0xffffff); a.px(70 + (o.hurt ? -1 : 0), 47 + o.rud, DARK); a.px(68, 46, 0xffffff);
    a.line([[74, 53], [80, 53 + (o.hurt ? 2 : 0)]], 0x4a0a14); if (o.hurt) a.px(77, 56, 0x9fe8ff);
    a.line([[62, 44], [58, 41 + o.rud]], WOOD[1], 2);                                                                                       // the scarf streaming back
    // the propeller at the back: a blade, or a blur
    a.rect(30, 52, 34, 54, STEEL[2]); a.ell(30, 53, 2, 2, STEEL);
    if (o.prop) { a.rect(29, 44, 30, 62, STEEL[1]); a.rect(29, 44, 29, 62, STEEL[0]); } else { a.ell(29, 53, 1.6, 8, STEEL[0]); a.rect(27, 52, 32, 54, STEEL[1]); }
    // the bomb bay: shut, or the doors hanging open and a rind bomb ready
    if (o.open) { a.line([[48, 58], [44, 63]], WOOD[2], 2); a.line([[64, 58], [68, 63]], WOOD[2], 2); a.rect(49, 58, 63, 59, DARK);
      a.ell(56, 63, 4.5, 3.6, PARM); a.px(54, 61, 0xffffff); a.line([[56, 59], [57, 57]], DARK); a.px(58, 56 + o.rud, GLOW[0]); }
    else { a.rect(48, 58, 64, 59, WOOD[2]); a.px(56, 59, GOLD[1]); }
  };
  for (const hurt of [0, 1]) for (const open of [0, 1]) for (const prop of [0, 1])
    pixSprite(scene, 'ppblimp' + (hurt ? '_h' : '') + (open ? '_o' : '') + (prop ? '_b' : ''), 112, 68, a => paint(a, { hurt, open, prop, rud: prop ? 1 : 0 }));
}

Object.assign(ENEMY, {
  ppblimp: { hp: 10, r: 30, ch: 2, tex: 'ppblimp', oy: 0.42, drop: 0.6, ai: 'ppblimp', k: 1.2, eyes: [[69, 47, 4]] },
});

const BlimpMixin = {
  blimpAI(e, dt, P) {
    if (!e.bl) { makeBlimpArt(this); e.bl = { st: 'cruise', t: 0, cd: rnd(1.2, 2.2), dir: Math.sign(angDiff(P.theta, e.theta)) || 1, v: 0, n: 0, stT: 0, smT: 0 }; e.h = 320; e.baseH = rnd(150, 186); e.noKnock = true; }
    const B = e.bl, toP = angDiff(P.theta, e.theta), dist = Math.abs(toP) * R, side = Math.sign(toP) || 1, hurt = e.hp < e.maxHp * 0.45;
    B.t += dt; B.cd -= dt;
    if (side !== B.dir && dist > 230) B.dir = side;                                    // well past him: come about
    const want = B.dir * (B.st === 'bay' ? 46 : 80) * (hurt ? 1.3 : 1) * (dist > 420 ? 2.4 : 1);   // (full steam to catch him up if he's run off)
    B.v += (want - B.v) * Math.min(1, dt * 1.5);                                       // (it's heavy: it eases round)
    e.theta = wrap(e.theta + B.v / R * dt); if (Math.abs(B.v) > 6) e.dir = B.v > 0 ? 1 : -1;
    e.h += (e.baseH + Math.sin(B.t * 1.3 + e.seed) * 9 - e.h) * Math.min(1, dt * 1.8);
    // nose down into its run, rocking; listing and shuddering once it's holed
    e.roll = Math.sin(B.t * 1.1 + e.seed) * 0.03 + (hurt ? Math.sin(B.t * 7) * 0.05 - e.dir * 0.08 : 0);   // (the cartoon pass, toons.js, already banks it into its run)
    if (B.st === 'cruise' && B.cd <= 0 && dist < 170 && side === B.dir) { B.st = 'bay'; B.stT = 0.55; B.n = hurt ? 2 : 1; Sound.sfx('clunk'); if (this.bossWarn) this.bossWarn(e, 0.55); }
    else if (B.st === 'bay') {
      B.stT -= dt;
      if (B.stT <= 0) {
        const im = this.add.image(0, 0, 'ppgrenade').setDepth(6.2); im.bsx = im.bsy = 1.5;
        this.pp.nades.push({ theta: e.theta, h: e.h - 26, vt: B.v * 0.7, vh: -60, fuse: 1.25, rot: 0, spr: im }); Sound.sfx('swish');
        if (--B.n > 0) B.stT = 0.32; else { B.st = 'cruise'; B.cd = hurt ? rnd(1.6, 2.2) : rnd(2.6, 3.4); }
      }
    }
    e.spr.setTexture('ppblimp' + (hurt ? '_h' : '') + (B.st === 'bay' ? '_o' : '') + (Math.floor(B.t * 16) % 2 ? '_b' : ''));
    // prop wash behind it; black smoke once it's holed
    B.smT -= dt;
    if (B.smT <= 0 && this.ppSmoke && e.spr.visible) { B.smT = hurt ? 0.06 : 0.22; const q = this.screenPos(wrap(e.theta - e.dir * 34 / R), e.h + (hurt ? 14 : 2)); this.ppSmoke.push({ x: q.x - this.cameras.main.scrollX, y: q.y - this.cameras.main.scrollY, r: hurt ? 3.5 : 2, a: hurt ? 0.6 : 0.3 }); }
    if (hurt && Math.random() < dt * 5) this.burst(wrap(e.theta + rnd(-30, 30) / R), e.h + rnd(0, 16), 'spark', 2, 0.6);
  },
  // shot down: the wreck goes down burning and blows up where it lands (main.js calls this as it's removed)
  blimpDown(e) {
    if (!this.pp) return;
    const im = this.add.image(0, 0, 'ppblimp_h').setOrigin(0.5, 0.42).setDepth(5).setFlipX(e.spr.flipX).setTint(0xb08a7a); im.bsx = im.bsy = e.spr.bsx || 1.2;
    (this.pp.wrecks = this.pp.wrecks || []).push({ im, theta: e.theta, h: e.h, vt: (e.bl ? e.bl.v : 0) * 0.9, vh: 90, rot: e.roll || 0, rv: (e.dir || 1) * 1.1, t: 0 });
    this.bang(e.theta, e.h, 40); this.burst(e.theta, e.h, 'spark', 16, 1.2); Sound.sfx('boom'); this.cameras.main.shake(160, 0.01);
  },
  blimpUpdate(dt) {
    const S = this.pp; if (!S || !S.wrecks || !S.wrecks.length) return;
    for (let i = S.wrecks.length - 1; i >= 0; i--) {
      const W = S.wrecks[i]; W.t += dt; W.vh -= 520 * dt; W.h += W.vh * dt; W.theta = wrap(W.theta + W.vt / R * dt); W.rot += W.rv * dt;
      W.im.bsy = W.im.bsx * Math.max(0.6, 1 - W.t * 0.35);                                                       // the bag going down
      W.im.setTint(Math.floor(W.t * 18) % 2 ? 0xffb070 : 0x8a5a4a); this.place(W.im, W.theta, W.h, W.rot);
      if (Math.random() < dt * 40) this.burst(wrap(W.theta + rnd(-26, 26) / R), W.h + rnd(-6, 14), Math.random() < 0.5 ? 'spark' : 'crumb', 2, 0.7);
      if (this.ppSmoke && Math.random() < dt * 30) { const q = this.screenPos(W.theta, W.h + 10); this.ppSmoke.push({ x: q.x - this.cameras.main.scrollX, y: q.y - this.cameras.main.scrollY, r: 4, a: 0.7 }); }
      if (W.h <= 8) {
        this.bang(W.theta, 10, 60); this.burst(W.theta, 8, 'spark', 22, 1.5); this.burst(W.theta, 8, 'crumb', 18, 1.5); Sound.sfx('boom'); Sound.sfx('crash'); this.cameras.main.shake(260, 0.016); buzz([50, 30, 80]);
        for (const o of this.enemies) if (o.type !== 'boss' && o.hp > 0 && o.h < 60 && Math.abs(angDiff(o.theta, W.theta)) * R < 70) o.hp -= 6;   // flattens whoever's under it
        W.im.destroy(); S.wrecks.splice(i, 1);
      }
    }
  },
};
