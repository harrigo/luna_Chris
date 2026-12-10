// =====================================================================================================================
//  dog.js - BISCUIT THE SPACE DOG, a sidekick power-up (v3.270)
//  ------------------------------------------------------------------------------------------------------------------
//  BUFFS.dog in levels.js (from L2, not the sea, caves or the Parmesan planet). Pick up the helmet and Biscuit - the
//  camp's golden space dog in his bubble helmet - drops out of the sky beside Chris for 15 seconds:
//    FETCH: cheddar, cheese wedges and Parmesan lying about away from Chris get picked up (a mouthful at a time) and
//      brought back to his feet, before they fade.
//    BITE:  he runs down the nearest rat and chomps its ankles (2 damage a chomp, a little knockback). Small rats go
//      in one bite; he leaps at low flyers. Bosses he leaves alone (he's brave, not daft).
//    Otherwise he trots at Chris's heel and sits when he stops. When the time's up he sits, waves a paw and leaps
//      back off into space. He can't be hurt and the rats ignore him.
//  Hooks in main.js: dogInit (create), startBuff / endBuff (dogArrive / dogLeave), update (dogUpdate, every state:
//  he heads home when the level ends), render (dogRender).
//  Art: one art pixel = one world unit. 52x38 frames, facing right, feet on the bottom rows.
// =====================================================================================================================
const DOG = { W: 52, H: 38, run: 340, chase: 380, bite: 2, biteCd: 0.42, fetchR: 520, chaseR: 430, carryMax: 6 };

function makeDogArt(scene) {
  const FUR = [0xffd08a, 0xd0904a, 0x7a4a1a], DARK = [0xb87a3a, 0x8a5420, 0x5a3010], CREAM = 0xfff0d0, GL = [0xf0faff, 0xc8eaff, 0x7ab0d8];
  const ST = [0xeef2f8, 0x9aa4b4, 0x4a5262], RED = 0xd83a2a, INK = 0x1a1020, GOLD = 0xffd23f;
  // the helmet icon for the pick-up and the HUD chip
  pixSprite(scene, 'pu_dog', 20, 20, a => {
    a.ell(10, 10, 9, 9, GL); a.ell(4, 9, 2, 4, DARK[1]); a.ell(16, 9, 2, 4, DARK[1]);
    a.ell(10, 11, 6, 6, FUR); a.ell(10, 14, 3, 2, CREAM); a.px(10, 13, INK); a.px(9, 13, INK);
    a.px(7, 10, INK); a.px(13, 10, INK); a.px(4, 4, 0xffffff); a.px(5, 3, 0xffffff); a.rect(5, 18, 15, 19, ST[1]);
  });
  // head + helmet: hx, hy = the centre of the bubble. open = biting jaw
  const head = (a, hx, hy, ear, open) => {
    a.ell(hx, hy, 10, 9, GL);
    a.ell(hx - 1, hy + 1, 7, 6, FUR);
    if (open) {
      a.ell(hx + 6, hy - 1, 5, 2, FUR); a.rect(hx + 3, hy + 2, hx + 11, hy + 3, 0xa01a2a);             // top jaw, open mouth
      a.rect(hx + 3, hy + 4, hx + 9, hy + 5, FUR[1]); a.px(hx + 10, hy + 1, 0xffffff); a.px(hx + 6, hy + 1, 0xffffff); a.px(hx + 8, hy + 4, 0xffffff);
      a.rect(hx + 10, hy - 2, hx + 11, hy - 1, INK);
    } else {
      a.ell(hx + 5, hy + 2, 3, 2, CREAM); a.rect(hx + 7, hy + 1, hx + 8, hy + 2, INK);                // snout, nose
      a.rect(hx + 4, hy + 4, hx + 6, hy + 4, DARK[2]);                                                // mouth
    }
    a.rect(hx + 1, hy - 2, hx + 2, hy - 1, INK); a.px(hx + 1, hy - 2, 0xffffff);                       // eye
    a.ell(hx - 5, hy + ear, 2, 4, DARK[1]); a.px(hx - 5, hy + ear + 3, DARK[2]);                       // floppy ear
    a.px(hx - 5, hy - 6, 0xffffff); a.px(hx - 4, hy - 7, 0xffffff); a.px(hx - 6, hy - 5, 0xffffff);    // glass shine
    a.rect(hx - 6, hy + 7, hx + 3, hy + 8, ST[1]); a.rect(hx - 5, hy + 7, hx - 3, hy + 7, ST[0]);      // helmet ring
  };
  const leg = (a, hip, ft, tone, back) => {
    const knee = back ? [Math.round((hip[0] + ft[0]) / 2) - 2, Math.round((hip[1] + ft[1]) / 2)] : [Math.round((hip[0] + ft[0]) / 2) + 1, Math.round((hip[1] + ft[1]) / 2)];
    a.line([hip, knee, ft], tone, 3); a.rect(ft[0] - 1, ft[1], ft[0] + 2, ft[1] + 1, tone);
  };
  // RUN: a four-frame gallop. per frame: [backFar, backNear, frontFar, frontNear] foot offsets from the hip, body bob, tail tip
  const GAIT = [
    { f: [[-8, 0], [-5, 0], [5, 0], [8, 0]], bob: 0, tail: [[3, 13], [1, 9]], ear: 0 },
    { f: [[-3, -1], [0, 0], [1, 0], [4, -1]], bob: -1, tail: [[3, 15], [0, 13]], ear: -1 },
    { f: [[3, -3], [5, -2], [-4, -2], [-1, -3]], bob: -3, tail: [[2, 17], [0, 18]], ear: -2 },
    { f: [[0, 0], [2, -1], [-1, -1], [2, 0]], bob: -1, tail: [[3, 15], [1, 12]], ear: 1 }
  ];
  const body = (a, g, open, hdy) => {
    const b = g.bob, hipB = [14, 25 + b], hipF = [31, 25 + b];
    a.line([[10, 20 + b], [g.tail[0][0] + 4, g.tail[0][1] + b], g.tail[1]], FUR[1], 3);                 // tail
    leg(a, [hipB[0] + 2, hipB[1]], [hipB[0] + 2 + g.f[0][0], 35 + g.f[0][1]], DARK[2], true);          // far legs, darker
    leg(a, [hipF[0] - 1, hipF[1]], [hipF[0] - 1 + g.f[2][0], 35 + g.f[2][1]], DARK[2], false);
    a.ell(22, 22 + b, 13, 7, FUR); a.ell(20, 25 + b, 8, 3, CREAM);                                       // body, belly
    a.ell(13, 21 + b, 4, 5, FUR);                                                                        // haunch
    leg(a, hipB, [hipB[0] + g.f[1][0], 35 + g.f[1][1]], FUR[1], true);                                  // near legs
    leg(a, hipF, [hipF[0] + g.f[3][0], 35 + g.f[3][1]], FUR[1], false);
    a.rect(27, 17 + b, 31, 21 + b, RED); a.ell(29, 23 + b, 1, 1, GOLD);                                  // collar + tag
    head(a, 38, 12 + b + (hdy || 0), g.ear, open);
  };
  GAIT.forEach((g, i) => pixSprite(scene, 'dg_run' + i, DOG.W, DOG.H, a => body(a, g, false)));
  pixSprite(scene, 'dg_bite', DOG.W, DOG.H, a => body(a, { f: [[-8, 0], [-6, 0], [6, 0], [9, 0]], bob: 1, tail: [[3, 12], [0, 8]], ear: -2 }, true, 3));
  // JUMP: stretched out flat, legs fore and aft (a leap at a flyer, the drop in, the leap home)
  pixSprite(scene, 'dg_jump', DOG.W, DOG.H, a => {
    a.line([[10, 18], [5, 16], [1, 12]], FUR[1], 3);
    leg(a, [15, 23], [3, 28], DARK[2], true); leg(a, [30, 23], [42, 28], DARK[2], false);
    a.ell(22, 20, 14, 6, FUR); a.ell(21, 23, 9, 2, CREAM); a.ell(12, 19, 4, 4, FUR);
    leg(a, [13, 23], [1, 26], FUR[1], true); leg(a, [31, 23], [44, 26], FUR[1], false);
    a.rect(28, 15, 32, 19, RED); a.ell(30, 21, 1, 1, GOLD);
    head(a, 39, 11, -3, false);
  });
  // SIT: upright on his haunches, tail thumping; sit1 = a paw up (a wave)
  for (let f = 0; f < 2; f++) pixSprite(scene, 'dg_sit' + f, DOG.W, DOG.H, a => {
    a.line(f ? [[12, 33], [6, 30], [2, 26]] : [[12, 34], [6, 35], [1, 34]], FUR[1], 3);               // tail
    a.rect(26, 26, 28, 35, DARK[2]); a.rect(25, 35, 29, 36, DARK[2]);                                    // far front leg
    a.ell(20, 27, 9, 9, FUR); a.ell(23, 28, 4, 6, CREAM);                                                // chest
    a.ell(15, 32, 7, 4, FUR); a.rect(9, 34, 21, 36, FUR[1]); a.rect(19, 35, 23, 36, FUR[2]);             // haunch, back foot
    if (f) { a.line([[27, 25], [35, 21], [40, 15]], FUR[1], 3); a.ell(41, 13, 2, 2, FUR[0]); }         // the waving paw
    else { a.rect(29, 26, 31, 35, FUR[1]); a.rect(28, 35, 32, 36, FUR[1]); }
    a.rect(21, 17, 24, 21, RED); a.ell(23, 22, 1, 1, GOLD);
    head(a, 28, 10, f ? -1 : 0, false);
  });
}

if (typeof Sound !== 'undefined' && Sound.addSfx) Sound.addSfx({
  // a chip-tune WOOF: a square blip that drops, twice
  bark: A => { const t = A.now(); for (let i = 0; i < 2; i++) { A.tone({ type: 'square', f: 520, f2: 260, dur: 0.07, vol: 0.12, t: t + i * 0.13 }); A.noise({ ft: 'bandpass', f1: 1400, f2: 700, dur: 0.05, vol: 0.08, t: t + i * 0.13 }); } },
  chomp: A => { const t = A.now(); A.tone({ type: 'square', f: 180, f2: 90, dur: 0.06, vol: 0.14, t }); A.noise({ ft: 'highpass', f1: 2600, dur: 0.04, vol: 0.12, t }); A.tone({ type: 'pulse', duty: 0.125, f: 900, f2: 600, dur: 0.04, vol: 0.05, t: t + 0.05 }); },
  howl: A => { A.wobble({ type: 'triangle', f: 500, f2: 820, dur: 0.6, vol: 0.12, rate: 7, depth: 30 }); }
});

const DogMixin = {
  dogInit() { this.dg = null; makeDogArt(this); },

  dogArrive() {
    const P = this.pl, f = P.facing || 1;
    if (this.dg) this.dogGone();
    const spr = this.add.image(0, 0, 'dg_jump').setOrigin(0.5, 1).setDepth(6.8);
    this.dg = { theta: wrap(P.theta - f * 46 / R), h: 380, vh: -250, f, st: 'drop', t: 0, dist: 0, carry: [], biteCd: 0, biteT: 0, barkT: rnd(2, 4), idleT: 0, ground: false, spr, tgt: null };
    Sound.sfx('howl');
  },

  // the power-up's run out (quiet: the level's over / Chris died - just gone)
  dogLeave(quiet) {
    const D = this.dg; if (!D) return;
    if (quiet) { this.burst(D.theta, D.h + 14, 'spark', 8, 0.8); this.dogGone(); return; }
    this.dogDrop(); if (D.st !== 'leave') { D.st = 'wave'; D.t = 0; }
  },

  dogGone() { const D = this.dg; if (!D) return; this.dogDrop(); D.spr.destroy(); this.dg = null; },

  // let go of what's in his mouth (it falls where he is)
  dogDrop(atChris) {
    const D = this.dg, P = this.pl;
    for (const p of D.carry) if (this.pickups.includes(p)) {
      p.dogC = false; p.vh = 120; p.vt = 0;
      if (atChris) { p.theta = P.theta; p.h = P.h + 12; p.vh = 0; p.life = Math.max(p.life, 4); }
    }
    D.carry.length = 0;
  },

  dogUpdate(dt) {
    const D = this.dg, P = this.pl, g = this.gAt(D.theta);
    D.t += dt; D.biteCd = Math.max(0, D.biteCd - dt); D.biteT = Math.max(0, D.biteT - dt);
    if (this.state !== 'play' && D.st !== 'leave' && D.st !== 'wave') this.dogLeave(this.state === 'gameover');
    if (!this.dg) return;
    // ---- going home: sit, wave, then a big leap off into space
    if (D.st === 'wave') {
      D.vh -= g * dt; D.h = Math.max(this.floorAt(D.theta, D.h), D.h + D.vh * dt); if (D.h <= this.floorAt(D.theta, D.h)) D.vh = 0;
      if (D.t > 0.1 && D.t - dt <= 0.1) { Sound.sfx('bark'); this.popup(D.theta, D.h + 50, 'WOOF!', '#ffd890'); }
      if (D.t > 1.3) { D.st = 'leave'; D.vh = 760; D.t = 0; Sound.sfx('howl'); this.burst(D.theta, D.h + 2, 'crumb', 6, 0.7); }
      return;
    }
    if (D.st === 'leave') {
      D.h += D.vh * dt; D.vh += 300 * dt; D.theta = wrap(D.theta + D.f * 60 / R * dt);
      if (Math.random() < dt * 30) this.burst(D.theta, D.h + 6, 'spark', 1, 0.3);
      if (D.h > 900 || D.t > 3) this.dogGone();
      return;
    }
    // ---- physics
    const floor = this.floorAt(D.theta, D.h);
    D.vh -= g * dt; D.h += D.vh * dt;
    const wasAir = !D.ground; D.ground = false;
    if (D.h <= floor) {
      D.h = floor; D.ground = true;
      if (wasAir && D.vh < -300) { this.burst(D.theta, floor + 2, 'crumb', D.st === 'drop' ? 10 : 4, 0.8); if (D.st === 'drop') { this.cameras.main.shake(80, 0.004); Sound.sfx('clunk'); } }
      D.vh = 0;
      if (D.st === 'drop') { D.st = 'follow'; Sound.sfx('bark'); this.popup(D.theta, D.h + 50, 'WOOF!', '#ffd890'); }
    }
    if (D.st === 'drop') return;
    // ---- what to do: see off a rat that's right on Chris > bring back what he's carrying > fetch what's lying about >
    //      chase a rat further off > stay at heel
    const pxTo = th => angDiff(th, D.theta) * R;
    let goal = null, speed = DOG.run;
    D.carry = D.carry.filter(p => { const ok = this.pickups.includes(p) && !p.suck; if (!ok) p.dogC = false; return ok; });   // (one that's homing in on Chris: let it go)
    const rat = near => {                               // the nearest biteable rat (on or just over the ground) within `near` of Chris
      let e0 = null, ed = 1e9;
      for (const e of this.enemies) {
        if (e.hp <= 0 || e.type === 'boss' || e.phased || e.ship || e.noTouch || e.h > this.floorAt(e.theta, 0) + 110) continue;
        if (Math.abs(angDiff(e.theta, P.theta)) * R > near) continue;
        const d = Math.abs(pxTo(e.theta)); if (d < ed) { ed = d; e0 = e; }
      }
      return e0;
    };
    let foe = rat(150), fetch = null;
    if (!foe && D.carry.length) {
      goal = wrap(P.theta - (P.facing || 1) * 18 / R);
      if (Math.abs(pxTo(P.theta)) < 30 && D.ground) { this.dogDrop(true); D.vh = 260; Sound.sfx('bark'); }
    } else if (!foe) {
      let bd = 1e9;
      for (const p of this.pickups) {                   // FETCH: things on the floor, away from Chris, that aren't flying in already
        if (p.kind === 'buff' || p.hover !== undefined || p.suck || p.pull || p.dogC || p.h > this.floorAt(p.theta, p.h) + 30) continue;
        if (Math.abs(angDiff(p.theta, P.theta)) * R < 80) continue;
        const d = Math.abs(pxTo(p.theta)); if (d < DOG.fetchR && d < bd) { bd = d; fetch = p; }
      }
      if (fetch) {
        goal = fetch.theta; speed = DOG.chase;
        if (bd < 14) {                                  // got it: and anything else in reach
          for (const p of this.pickups) if (D.carry.length < DOG.carryMax && p.kind !== 'buff' && p.hover === undefined && !p.dogC && Math.abs(pxTo(p.theta)) < 28 && p.h < D.h + 40) { p.dogC = true; D.carry.push(p); }
          Sound.sfx('chomp');
        }
      } else foe = rat(DOG.chaseR);
    }
    if (foe) {                                          // BITE
      const e = foe, ed = Math.abs(pxTo(e.theta)), side = Math.sign(pxTo(e.theta)) || D.f, reach = (e.r || 14) + 12;
      goal = wrap(e.theta - side * (reach - 6) / R); speed = DOG.chase;
      if ((D.barkT -= dt) <= 0) { D.barkT = rnd(2.5, 5); Sound.sfx('bark'); }
      const up = e.h + (e.ch || 10) * 0.5 - D.h;
      if (D.ground && ed < reach + 30 && up > 26) D.vh = Math.min(820, Math.sqrt(2 * g * (up + 12)));   // a leap at a flyer
      if (ed < reach + 4 && Math.abs(up) < 30 && D.biteCd <= 0) this.dogBite(e, side);
      D.f = side;
    } else if (goal === null) {                         // HEEL: just behind Chris
      goal = wrap(P.theta - (P.facing || 1) * 40 / R);
      if (Math.abs(pxTo(goal)) < 60) speed = Math.max(Math.abs(P.vx || 0), 120);
    }
    // ---- run to the goal
    const dx = pxTo(goal), step = Math.min(Math.abs(dx), speed * dt);
    if (Math.abs(dx) > 4) {
      D.theta = wrap(D.theta + Math.sign(dx) * step / R); D.dist += step; D.idleT = 0;
      if (!(D.biteT > 0)) D.f = Math.sign(dx);
      const nf = this.floorAt(D.theta, D.h + 40);                      // hop up onto a ledge he's run into
      if (D.ground && nf > D.h + 2) D.vh = Math.min(900, Math.sqrt(2 * g * (nf - D.h + 16)));
    } else { D.idleT += dt; if (D.carry.length === 0 && Math.abs(pxTo(P.theta)) < 70) D.f = Math.sign(pxTo(P.theta)) || D.f; }
    // ---- carried things ride in his mouth
    const mouth = wrap(D.theta + D.f * 20 / R);
    D.carry.forEach((p, i) => { p.theta = mouth; p.h = D.h + 14 + i * 3; p.vh = 0; p.vt = 0; p.life = Math.max(p.life, 3); });
  },

  dogBite(e, side) {
    const D = this.dg, k = this.hitK ? this.hitK(e) : 1;
    D.biteCd = DOG.biteCd; D.biteT = 0.22; D.f = side;
    Sound.sfx('chomp'); buzz(10);
    this.burst(e.theta, e.h + Math.min(10, e.ch || 10), 'spark', 4, 0.6);
    if (k === 0) { this.knock(e, D.theta, 120); return; }               // shielded: just shoved
    e.hp -= DOG.bite * k; this.knock(e, D.theta, 160);
    if (!(e.flashCd > 0)) { e.flash = 0.06; e.flashCd = 0.15; e.spr.setTintFill(0xffffff); e.spr.hsq = 1; }
    if (e.hp <= 0) { this.popup(e.theta, e.h + (e.ch || 10) + 18, Math.random() < 0.5 ? 'CHOMP!' : 'GOOD BOY!', '#ffd890'); this.reapEnemies(); }
  },

  dogRender() {
    const D = this.dg, s = D.spr;
    let tex;
    if (D.st === 'wave') tex = 'dg_sit' + (Math.floor(D.t * 6) % 2);
    else if (D.st === 'drop' || D.st === 'leave' || !D.ground) tex = 'dg_jump';
    else if (D.biteT > 0) tex = 'dg_bite';
    else if (D.idleT > 0.5 && !D.carry.length) tex = 'dg_sit0';
    else tex = 'dg_run' + (Math.floor(D.dist / 10) % 4);
    s.setTexture(tex).setFlipX(D.f < 0);
    this.place(s, D.theta, D.h, D.st === 'leave' ? -D.f * 0.5 : 0);
  }
};
