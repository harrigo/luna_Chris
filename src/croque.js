// =====================================================================================================================
//  croque.js - the CRUSTY CROQUE MONSIEUR, level 1's boss, brought to life (v3.232). His moves are in main.js (the
//  'croque' boss branch, three acts); this file is how he LOOKS doing them:
//   - one posable drawing (same burger drop-ship as before, same 160x96 canvas so the cannons, cracks and bossGun
//     still line up) drawn in 17 poses: flying (lettuce fluttering, cheese dripping), blinking, the pilot rat looking
//     at you, each cannon recoiling, the belly turret dropping, the shudder before a slam, the slam, flattened on the
//     ground with the pilot seeing stars, roaring when he's angrier, top hatches open for the missiles, a flinch
//   - thruster flames as their own little flickering sprites (long when he's racing about, a sputter when he's down)
// =====================================================================================================================
function makeCroqueArt(scene) {
  if (scene.textures.exists('cq_idle0')) return;
  const BREAD = [0xf0c070, 0xd9a04f, 0x9a6a2a], STL = [0xdfe6f0, 0x8c98ab, 0x4a5262], ARM = [0xeef2f8, 0xa8b0bc, 0x5a6272];
  const CHEESE = [0xfff09a, 0xffd23f, 0xd9a51a], LET = [0x9aff6a, 0x4fcf4a, 0x2a8a2a], RAT = [0xc4c8da, 0x868ca6, 0x5a5e78], INK = 0x1a1020;
  // o: { sq: squash px (+ flatter, - taller), rL / rR: cannon recoil px, tur: belly turret drop 0..1, drip: 0..2 cheese drip phase,
  //      fl: lettuce flutter phase, pilot: 'idle'|'blink'|'lookL'|'lookR'|'grin'|'grit'|'yell'|'dizzy'|'ow', hatch: top hatches open,
  //      stars: 0..1 phase of the stars round his head, sweat: bool }
  const croque = (key, o) => pixSprite(scene, key, 160, 96, a => {
    const sq = o.sq || 0, top = Math.round(sq * 0.8), bot = -Math.round(sq * 0.3), w = Math.round(sq * 0.6);   // squash: the top comes down, the sides go out
    const rL = o.rL || 0, rR = o.rR || 0, tur = o.tur || 0, d = o.drip || 0, fl = o.fl || 0;
    // belly turret (drops down when it fires) and the thruster nozzles
    a.rrect(70, 70 + bot, 90, 84 + bot + tur * 4, 4, STL); a.rect(76, 84 + bot + tur * 4, 84, 92 + tur * 4, 0x4a5262); a.rect(77, 84 + bot + tur * 4, 83, 91 + tur * 4, 0x8c98ab); a.rect(76, 91 + tur * 4, 84, 92 + tur * 4, INK);
    for (const x of [47, 113]) { a.poly([[x - 7, 70 + bot], [x + 7, 70 + bot], [x + 5, 77 + bot], [x - 5, 77 + bot]], STL); a.rect(x - 4, 76 + bot, x + 4, 77 + bot, INK); }
    // side cannons (they kick back when they fire)
    a.rrect(0 + rL - w, 50 + top * 0.5, 16 + rL - w, 62 + top * 0.5, 3, STL); a.rect(0 + rL - w, 52 + top * 0.5, 3 + rL - w, 60 + top * 0.5, INK); a.rect(5 + rL - w, 50 + top * 0.5, 6 + rL - w, 62 + top * 0.5, 0x4a5262);
    a.rrect(144 - rR + w, 50 + top * 0.5, 160 - rR + w, 62 + top * 0.5, 3, STL); a.rect(157 - rR + w, 52 + top * 0.5, 160 - rR + w, 60 + top * 0.5, INK); a.rect(154 - rR + w, 50 + top * 0.5, 155 - rR + w, 62 + top * 0.5, 0x4a5262);
    if (rL) for (const [x, y] of [[0, 54], [1, 58], [2, 51]]) a.px(x, y + top * 0.5, 0xffd23f);      // a puff of smoke at the muzzle
    if (rR) for (const [x, y] of [[159, 54], [158, 58], [157, 51]]) a.px(x, y + top * 0.5, 0xffd23f);
    // bottom bun, lettuce frill (fluttering), the patty, the cheese (dripping)
    a.rrect(12 - w, 56 + top * 0.6, 148 + w, 74 + bot, 9, BREAD);
    a.px(30, 64 + top * 0.5, 0x8b5a2b); a.px(31, 64 + top * 0.5, 0x8b5a2b); a.px(124, 66 + top * 0.5, 0x8b5a2b);
    for (let x = 12 - w, k = 0; x < 148 + w; x += 8, k++) { const f = Math.round(Math.sin(fl + k * 1.3) * 2); a.poly([[x, 56 + top * 0.6], [x + 4, 51 + top * 0.6 + f], [x + 8, 56 + top * 0.6], [x + 4, 59 + top * 0.6 - f * 0.5]], LET); }
    a.rrect(10 - w, 42 + top * 0.7, 150 + w, 56 + top * 0.6, 6, [0x9a5a2a, 0x6a3a1a, 0x3a200c]);
    for (let y = 44; y < 55; y++) for (let x = 12; x < 148; x++) if (((x * 7 + y * 13) % 11) === 0) a.px(x, y + Math.round(top * 0.65), 0x4a2a10);
    for (const x of [30, 58, 86, 114]) a.line([[x, 46 + top * 0.65], [x + 10, 52 + top * 0.65]], 0x2a1608, 2);
    const cy = 36 + top * 0.8, dr = [[34, 52 + d * 3], [78, 58 + d * 2], [122, 54 + (2 - d) * 3], [58, 48 + (d === 1 ? 6 : 0)], [104, 47 + (d === 2 ? 7 : 0)]];
    a.poly([[8 - w, cy], [152 + w, cy], [152 + w, cy + 8], [8 - w, cy + 8]], CHEESE);
    for (const [x, y] of dr) { const yy = y + top * 0.7; a.poly([[x - 6, cy + 7], [x + 6, cy + 7], [x + 3, yy - 2], [x, yy], [x - 3, yy - 2]], CHEESE); if (yy - cy > 16) a.ell(x, yy + 2, 2, 2.5, CHEESE); }
    a.rect(10 - w, cy + 1, 150 + w, cy + 1, 0xfff8c0);
    // top bun + the pilot's cockpit
    const tb = top;
    a.rrect(14 - w, 11 + tb, 145 + w, 39 + tb * 0.8, 11, BREAD);
    for (const [x, y] of [[30, 16], [44, 22], [60, 15], [104, 16], [118, 23], [132, 15]]) a.rect(x, y + tb, x + 2, y + tb + 1, 0xfff4d8);
    a.ell(80, 18 + tb, 15, 15, [0xd8f4ff, 0x7fd3ff, 0x3a8ac0]);
    // the pilot: a rat in goggles
    const P = o.pilot || 'idle', lx = P === 'lookL' ? -3 : P === 'lookR' ? 3 : 0, py = 18 + tb + (P === 'ow' ? 2 : 0) + (P === 'dizzy' ? 1 : 0);
    a.ell(73 + lx, py - 5, 4, 4, 0xf49ab0); a.ell(87 + lx, py - 5, 4, 4, 0xf49ab0);
    a.ell(80 + lx, py + 3, 8, 7, RAT);
    const ey = py + 1;
    if (P === 'blink') { a.rect(75 + lx, ey + 1, 78 + lx, ey + 1, INK); a.rect(82 + lx, ey + 1, 85 + lx, ey + 1, INK); }
    else if (P === 'dizzy') { for (const x of [76, 83]) { a.line([[x + lx, ey - 1], [x + 2 + lx, ey + 2]], INK); a.line([[x + 2 + lx, ey - 1], [x + lx, ey + 2]], INK); } }
    else if (P === 'grit' || P === 'ow') { a.line([[75 + lx, ey - 1], [78 + lx, ey + 1]], 0xff2020, 2); a.line([[85 + lx, ey - 1], [82 + lx, ey + 1]], 0xff2020, 2); }
    else { const px = P === 'lookL' ? -1 : P === 'lookR' ? 1 : 0; a.rect(76 + lx + px, ey, 77 + lx + px, ey + 2, 0xff2020); a.rect(83 + lx + px, ey, 84 + lx + px, ey + 2, 0xff2020); }
    const my = py + 7;
    if (P === 'yell' || P === 'ow') { a.ell(80 + lx, my, 3, 2.5, 0x5a0a0a); a.px(79 + lx, my - 2, 0xffffff); a.px(81 + lx, my - 2, 0xffffff); }
    else if (P === 'grin') { a.rect(76 + lx, my, 84 + lx, my + 1, 0x5a0a0a); for (const x of [77, 79, 81, 83]) a.px(x + lx, my, 0xffffff); }
    else if (P === 'grit') { a.rect(76 + lx, my, 84 + lx, my + 1, 0xffffff); a.line([[76 + lx, my + 1], [84 + lx, my + 1]], INK); }
    else if (P === 'dizzy') { a.line([[77 + lx, my + 1], [79 + lx, my], [81 + lx, my + 1], [83 + lx, my]], INK); }
    else a.rect(79 + lx, my, 81 + lx, my + 1, 0xffffff);
    if (o.sweat) { a.ell(91 + lx, py - 2, 1.5, 2.5, 0x9ae8ff); a.ell(69 + lx, py, 1.2, 2, 0x9ae8ff); }
    a.line([[69, 9 + tb], [75, 6 + tb]], 0xffffff, 2);
    // armour plates (stomp-proof), the hatches (open for missiles in act 3), the cockpit cage
    for (const [x0, x1, hx] of [[16, 64, 34], [96, 144, 126]]) {
      a.poly([[x0 - w, 20 + tb], [x0 + 4 - w, 9 + tb], [x1 - 2, 7 + tb], [x1, 20 + tb]], ARM); a.rect(x0 - w, 19 + tb, x1, 21 + tb, 0x3b4252);
      for (let x = x0 + 8; x < x1; x += 12) { a.px(x, 12 + tb, 0x3b4252); a.px(x, 16 + tb, 0x3b4252); a.px(x - 1, 11 + tb, 0xffffff); }
      for (let x = x0 + 4; x <= x1 - 2; x += 6) a.poly([[x, 8 + tb], [x + 3, 3 + tb], [x + 6, 8 + tb]], ARM);
      if (o.hatch) { a.rect(hx - 6, 6 + tb, hx + 6, 12 + tb, INK); a.poly([[hx - 7, 6 + tb], [hx - 9, -2 + tb + 2], [hx - 4, 0 + tb + 2], [hx - 4, 6 + tb]], ARM); a.ell(hx, 9 + tb, 3, 2, 0xff5a2a); }
    }
    a.line([[66, 18 + tb], [70, 6 + tb], [80, 2 + tb], [90, 6 + tb], [94, 18 + tb]], 0x5a6272, 2);
    a.line([[80, 2 + tb], [80, 33 + tb]], 0x5a6272, 2); a.line([[67, 12 + tb], [93, 12 + tb]], 0x5a6272, 1);
    // stars round his head (flattened on the ground)
    if (o.stars !== undefined) for (let k = 0; k < 3; k++) { const t2 = o.stars * 2.1 + k * 2.09, x = 80 + Math.cos(t2) * 24, y = 5 + tb + Math.sin(t2) * 2.5; a.poly([[x, y - 3], [x + 1, y - 1], [x + 3, y], [x + 1, y + 1], [x, y + 3], [x - 1, y + 1], [x - 3, y], [x - 1, y - 1]], [0xfff6b0, 0xffd23f, 0xd88a1a]); }
  }, 2);
  croque('cq_idle0', { drip: 0, fl: 0 }); croque('cq_idle1', { drip: 1, fl: 1.6 }); croque('cq_idle2', { drip: 2, fl: 3.1 });
  croque('cq_blink', { drip: 1, fl: 0.8, pilot: 'blink' });
  croque('cq_lookL', { drip: 0, fl: 2.2, pilot: 'lookL' }); croque('cq_lookR', { drip: 2, fl: 4.2, pilot: 'lookR' });
  croque('cq_fireL', { rL: 5, pilot: 'grin', drip: 1, fl: 1 }); croque('cq_fireR', { rR: 5, pilot: 'grin', drip: 1, fl: 1 }); croque('cq_fireB', { rL: 5, rR: 5, pilot: 'grin', drip: 2, fl: 2 });
  croque('cq_fan', { tur: 1, pilot: 'grit', drip: 0, fl: 3 });
  croque('cq_tell', { pilot: 'grit', sweat: true, drip: 2, fl: 0.5 });                // the shudder before the slam: bunched up
  croque('cq_slam', { pilot: 'yell', drip: 2, fl: 5 });                              // coming down: stretched
  croque('cq_land', { pilot: 'ow', drip: 2, fl: 1 });                                 // SPLAT
  croque('cq_dz0', { pilot: 'dizzy', stars: 0, drip: 2 }); croque('cq_dz1', { pilot: 'dizzy', stars: 1, drip: 1 });
  croque('cq_roar', { pilot: 'yell', rL: 2, rR: 2, drip: 2, fl: 5, sweat: true });
  croque('cq_hatch', { hatch: true, pilot: 'grin', drip: 0, fl: 2 });
  croque('cq_ow', { pilot: 'ow', drip: 1, fl: 1 });
  // thruster flames: their own sprites so they can flicker on their own (and stretch when he's racing about)
  for (let k = 0; k < 3; k++) pixSprite(scene, 'cq_flame' + k, 14, 26, a => {
    const L = [22, 18, 25][k], wd = [6, 5, 6][k];
    a.poly([[7 - wd, 0], [7 + wd, 0], [7 + (k - 1), L]], [0xffe27a, 0xff8a1a, 0xd04a10]); a.poly([[7 - wd * 0.5, 0], [7 + wd * 0.5, 0], [7 + (k - 1) * 0.5, L * 0.55]], 0xfff8d0);
  }, 0);
}
const CROQUE_FRAMES = ['cq_idle0', 'cq_idle1', 'cq_idle2', 'cq_blink', 'cq_lookL', 'cq_lookR', 'cq_fireL', 'cq_fireR', 'cq_fireB', 'cq_fan', 'cq_tell', 'cq_slam', 'cq_land', 'cq_dz0', 'cq_dz1', 'cq_roar', 'cq_hatch', 'cq_ow'];

const CroqueAnimMixin = {
  // called every frame at the end of the croque boss branch: picks his pose and runs his flames
  croqueAnim(e, toP, st) {
    const t = this.t, A = e.cqA || (e.cqA = { blinkT: rnd(2, 4) });
    let f;
    const SL = e.slam;
    if (e.rage > 0) f = 'cq_roar';
    else if (SL && SL.st === 'rise') f = 'cq_tell';
    else if (SL && SL.st === 'drop') f = 'cq_slam';
    else if (SL && SL.st === 'land') f = SL.t < 0.22 ? 'cq_land' : 'cq_dz' + (Math.floor(t * 5) % 2);
    else if (e.cqHatchT > t) f = 'cq_hatch';
    else if (e.cqFireT > t) f = e.cqFireSide === 0 ? 'cq_fireB' : e.cqFireSide < 0 ? 'cq_fireL' : 'cq_fireR';
    else if (e.cqFanT > t) f = 'cq_fan';
    else if (A.owT > t || (e.flash > 0 && !(A.owCd > t) && (A.owT = t + 0.18) && (A.owCd = t + 0.9))) f = 'cq_ow';   // a flinch now and then when hit (not every shot)
    else {
      A.blinkT -= this.lastDt || 0.016;
      if (A.blinkT < 0) { f = 'cq_blink'; if (A.blinkT < -0.12) A.blinkT = rnd(2, 4.5); }
      else if (Math.abs(toP) * R > 60) f = toP < 0 ? 'cq_lookL' : 'cq_lookR';
      else f = 'cq_idle' + (Math.floor(t * 6) % 3);
    }
    if (e.spr.texture.key.replace(/@d$/, '') !== f) e.spr.setTexture(f);
    // squash and stretch (the sprite's scale, round its middle): bunched up in the tell, long on the way down, splatted
    // flat on landing and springing back, a wobble while he's dazed, a puff-up when he roars
    let sx = 1, sy = 1;
    if (SL && SL.st === 'rise') { const j = Math.sin(t * 60) * 0.02; sx = 1.07 + j; sy = 0.92 - j; }
    else if (SL && SL.st === 'drop') { sx = 0.9; sy = 1.13; }
    else if (SL && SL.st === 'land') { const k = Math.min(1, SL.t / 0.35), b = (1 - k) * Math.cos(k * 9); sx = 1 + 0.06 + 0.22 * b; sy = 1 - 0.05 - 0.2 * b; }
    else if (e.rage > 0) { const j = Math.sin(t * 30) * 0.03; sx = 1.05 + j; sy = 1.05 - j; }
    else { const j = Math.sin(t * 2.6) * 0.015; sx = 1 + j; sy = 1 - j; }                 // breathing
    e.spr.sqx = sx; e.spr.sqy = sy;
    // flames under the two thrusters
    if (!A.fl) { A.fl = [0, 1].map(() => this.add.image(0, 0, 'cq_flame0').setOrigin(0.5, 0).setDepth((e.spr.depth || 5) - 0.02)); e.ov = e.ov || {}; e.ov.cqf0 = A.fl[0]; e.ov.cqf1 = A.fl[1]; }
    const racing = st >= 2 && !SL && Math.abs(e.huntV || 0) * R > 120, down = SL && SL.st === 'land', len = down ? 0.35 : racing || (SL && SL.st === 'up') ? 1.45 : SL && SL.st === 'rise' ? 1.2 : 1;
    const k = e.spr.bsx || 1, tilt = racing ? -Math.sign(e.huntV) * 0.35 : 0;
    A.fl.forEach((im, i) => {
      const g = this.bossGun(e, i ? 33 : -33, 76), vis = e.hp > 0 && e.spr.visible && !(down && Math.random() < 0.5);
      im.setVisible(vis); if (!vis) return;
      im.setTexture('cq_flame' + (Math.floor(t * 18 + i * 1.5) % 3)); im.bsx = k * (0.9 + Math.random() * 0.15); im.bsy = k * len * (0.85 + Math.random() * 0.3);
      this.place(im, g.theta, g.h, tilt);
    });
  },
};
