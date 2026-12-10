// =====================================================================================================================
//  swamp.js - Gorgonzola Swamp (level 2) and friends: the frogs (tongues, grabs, flips), the purple goop pits,
//  the psychic ray, and BARON VON BLUE (his AI, his acid, his drawing and cracks).
//  (Moved out of main.js in v3.228 - Level1 methods, mixed in straight after the class.)
// =====================================================================================================================
const SwampMixin = {
  // Chris tears free: the tongue snaps back and yanks the rat clean off its feet: it's flung up, somersaults, and
  // lands flat on its back with its legs kicking in the air, dizzy, before it rolls back over (1.7 s: free hits)
  // v3.255: the somersault turns in crisp quarter-turn steps (a tucked frame, not a stiff standing rat spun smoothly),
  // the rat lands on its back in its own drawn frames (frog_back0-3: belly up, legs bicycling, tongue lolling out,
  // a dizzy spiral eye), bounces once, and at the end rolls onto its side and hops back onto its feet.
  frogFlip(e) {
    if (this.pl.grabbed === e) this.releaseGrab(false);
    e.state = 'stun'; e.stunT = 1.15; e.tongue = 0; e.flip = { t: 0, dir: -(e.lashDir || 1), landed: false, big: true };
    e.vh = 300; e.leapV = -(e.lashDir || 1) * 70; this.frogPivot(e, 0);
    Sound.sfx('squeak'); Sound.sfx('bonk'); this.burst(e.theta, 20, 'spark', 8, 0.8); this.hitStop = Math.max(this.hitStop || 0, 0.05);
  },
  // flopped over by a bash or its own belly-flop landing: a little hop and a half-turn onto its back (no more snapping
  // upside down on the spot)
  frogStun(e, t) {
    if (this.pl.grabbed === e) this.releaseGrab(false);
    e.state = 'stun'; e.stunT = t; e.tongue = 0; e.leapV = 0; e.spr.setFlipY(false);
    e.flip = { t: 0, dir: -(e.dir || 1), landed: false, big: false }; e.vh = Math.max(e.vh || 0, 190); this.frogPivot(e, 0);
  },
  // spin it about its middle (n = 0: upright, 1: on its side) or stand it back on its feet (n < 0)
  frogPivot(e, n) {
    const k = e.spr.bsy || 1.22;
    if (n < 0) { e.spr.setOrigin(0.5, ENEMY.frog.oy); e.lift = 0; }
    else { e.spr.setOrigin(0.5, 0.5); e.lift = (n % 2 ? 30 : 23) * k; }
  },
  releaseGrab(chomped) {
    const P = this.pl, e = P.grabbed; if (!e) return;
    P.grabbed = null; P.mash = 0;
    if (e.hp > 0 && (e.state === 'grab' || e.state === 'lash')) { e.state = 'sit'; e.lashCd = 1.6; e.tongueOut = 0; }
    if (chomped) { const away = Math.sign(angDiff(P.theta, e.theta)) || 1; P.theta = wrap(P.theta + away * 26 / R); P.vh = 380; P.vx = away * 220; }
  },
  // RAT-FROG PACK. Learnable rules:
  //  * sitting frogs are slime-shielded: shots plink off. They hang back at mid-range, spaced out, on their own side.
  //  * they take turns: one LASHES its tongue at a time, the next a beat later. The TELL says which height:
  //      squats flat + GREEN throat  -> LOW tongue along the floor  -> JUMP it
  //      rears up tall + PINK throat -> HIGH tongue at chest height -> DUCK it
  //    (a pack alternates low / high, so you learn the rhythm)
  //  * caught? it reels you in: mash JUMP x3 to break free, or shoot its open mouth. Reeled all the way in = a chomp.
  //  * get too close and it POUNCES straight at you: run under it. It lands belly-up, stunned.
  //  * open mouth, mid-pounce and stunned = double damage. BASH always connects and stuns.
  frogAI(e, dt, toP, distP, dirP, fooled) {
    const P = this.pl, side = -(Math.sign(toP) || 1);            // which side of Chris this frog lives on
    if (!e.state || e.state === 'idle' || e.state === 'air') e.state = 'approach';
    e.lashCd = Math.max(0, (e.lashCd || 0) - dt); e.pounceCd = Math.max(0, (e.pounceCd === undefined ? 1.5 : e.pounceCd) - dt);
    const grounded = e.h <= 0 && e.vh <= 0;
    // where it wants to sit: 170px out on its own side, then 55px further per frog ahead of it in the queue
    let slot = 0;
    for (const f of this.enemies) if (f !== e && f.kind === 'frog' && f.hp > 0 && Math.sign(angDiff(f.theta, P.theta)) === side && Math.abs(angDiff(f.theta, P.theta)) < Math.abs(toP)) slot++;
    const want = wrap(P.theta + side * (170 + slot * 55) / R), off = angDiff(want, e.theta) * R;
    if (e.state !== 'stun') e.spr.setFlipY(false);
    if (e.state !== 'tell') { e.sacK = 0; }
    const face = (e.state === 'approach' && Math.abs(off) > 30) ? Math.sign(off) : dirP;
    if (face !== e.dir && (grounded || e.state !== 'approach')) { if (e.dir) e.turnT = 0.12; e.dir = face; }   // turns round on the ground, not in mid-air
    e.turnT = Math.max(0, (e.turnT || 0) - dt);

    if (e.state === 'approach') {
      if (grounded) {
        e.hopT = (e.hopT || 0) - dt;
        if (Math.abs(off) < 25 && distP < 320) { e.state = 'sit'; e.leapV = 0; }
        else if (e.hopT <= 0) { e.vh = rnd(250, 310); e.leapV = Math.sign(off) * Math.min(320, Math.abs(off) * 2.6 + 100); e.lastHop = e.leapV; e.hopT = 0.1; Sound.sfx('squeak'); }
      }
    } else if (e.state === 'sit') {
      e.leapV = 0;
      if (fooled) { /* disguise: it just sits */ }
      else if (distP < 105 && e.pounceCd <= 0) {                 // too close: POUNCE
        e.state = 'pounce'; e.vh = 560; e.pounceCd = 3;
        const air = 2 * e.vh / this.gAt(e.theta);
        e.leapV = Math.max(-420, Math.min(420, (toP * R + (P.vx || 0) * air * 0.5) / air)) || dirP * 200;
        Sound.sfx('ribbit'); e.spr.hsq = 1;
      }
      else if (Math.abs(off) > 40 || distP > 340 || distP < 150) e.state = 'approach';      // Chris comes closer: it hops back to keep its distance
      else if (e.lashCd <= 0 && distP < 245 && this.t >= (this.frogNextLash || 0) && this.state === 'play') {
        this.frogLow = !this.frogLow;                              // the pack alternates low / high
        e.state = 'tell'; e.tellT = 0.65; e.low = this.frogLow; e.lashDir = dirP;
        this.frogNextLash = this.t + 0.8;
        Sound.sfx('ribbit');
      }
    } else if (e.state === 'tell') {
      e.tellT -= dt; e.sacK = Math.min(1, 1 - e.tellT / 0.65);
      if (distP < 95 && !fooled) { e.state = 'approach'; e.sacK = 0; this.frogNextLash = Math.min(this.frogNextLash || 0, this.t + 0.4); }   // rushed mid-tell: it bails and hops away
      if (e.tellT <= 0) { e.state = 'lash'; e.tongue = 0; e.tongueT = 0; Sound.sfx('stretch'); }
    } else if (e.state === 'lash') {
      e.tongueT += dt;
      const L = 245, ext = 0.16, hold = 0.22, back = 0.3;
      e.tongue = e.tongueT < ext ? L * e.tongueT / ext : (e.tongueT < ext + hold ? L : L * Math.max(0, 1 - (e.tongueT - ext - hold) / back));
      // does it catch Chris? (anywhere along its length, at its height)
      const th = e.low ? 14 : 32, along = angDiff(P.theta, e.theta) * R * e.lashDir;
      const pc = P.h + (P.duck ? 10 : 22), pr = P.duck ? 9 : 12;
      if (e.tongueT < ext + hold && along > 0 && along < e.tongue + 6 && Math.abs(th - pc) < pr + 3 && P.invuln <= 0 && !P.grabbed && this.state === 'play') {
        e.state = 'grab'; P.grabbed = e; P.mash = 0; e.grabHp = e.hp; Sound.sfx('squelch'); buzz([40, 30, 40]);
        this.banner('GRABBED!');
      }
      if (e.tongueT >= ext + hold + back) { e.state = 'sit'; e.lashCd = rnd(1.4, 2.2); e.tongue = 0; }
    } else if (e.state === 'grab') {
      // reel him in
      const along = Math.abs(angDiff(P.theta, e.theta)) * R;
      e.tongue = along;
      P.theta = wrap(P.theta - e.lashDir * 175 / R * dt); P.vx = 0; P.vh = Math.min(P.vh, 0); P.h = Math.max(0, P.h - 300 * dt);
      if (P.mash >= 2) {                                          // a double jump tears him free!
        this.releaseGrab(false); P.vh = 400; P.jetArmed = true; this.frogFlip(e); this.banner('BROKE FREE!'); Sound.sfx('jump'); Sound.say('hup', { force: true }); buzz(30);
      } else if (along < e.r + 16) {                              // CHOMP
        this.releaseGrab(true); this.hurt(); e.state = 'sit'; e.lashCd = 2.2; Sound.sfx('bonk');
      }
    } else if (e.state === 'pounce') {
      if (grounded && e.t > 0.2) {                                 // lands: a splash either side, then flops over stunned
        Sound.sfx('squelch'); this.cameras.main.shake(90, 0.005);
        if (distP < 400) for (const sd of [-1, 1]) this.addEBullet('spore', wrap(e.theta + sd * 20 / R), 8, sd * 180, 0, 9, 1.1);
        this.frogStun(e, 0.95);
      }
    } else if (e.state === 'stun' && e.flip) {                     // the somersault (frogFlip) / the flop (frogStun)
      const Fp = e.flip; Fp.t += dt; e.stunT -= dt;
      if (!Fp.landed) {
        // tumbling: quarter-turn steps of the tucked frame (a 1.5 turn somersault, or a half-turn flop)
        const q = Fp.big ? Math.floor(Math.max(0, Fp.t - 0.05) / 0.075) + (Fp.t > 0.05 ? 1 : 0) : Math.min(2, Math.floor(Fp.t / 0.09) + 1);
        Fp.fr = Fp.big && Fp.t < 0.05 ? 'frog_leap' : 'frog_fall'; e.roll = Fp.dir * q * Math.PI / 2; this.frogPivot(e, q);
        if (e.h <= 0 && Fp.t > 0.12) {                             // THUD: flat on its back
          Fp.landed = true; Fp.lt = 0; e.roll = 0; e.leapV = 0; this.frogPivot(e, -1); e.vh = Fp.big ? 150 : 100; e.spr.hsq = 1;
          Sound.sfx('squelch'); this.burst(e.theta, 4, 'crumb', 8, 0.8); this.cameras.main.shake(80, 0.004);
        }
      } else if (Fp.up === undefined) {
        e.leapV = 0; e.roll = 0; Fp.lt += dt;
        Fp.fr = 'frog_back' + (Math.floor(Fp.lt * 11) % 4);        // legs bicycling in the air
        if (e.h <= 0 && e.vh <= 0 && !Fp.settled) { Fp.settled = true; e.spr.hsq = 0.7; }   // the little bounce settles
        if (Math.random() < dt * 4) this.burst(e.theta, 44, 'spark', 1, 0.4);   // dizzy stars, above it
        if (e.stunT <= 0) { Fp.up = 0; Sound.sfx('squeak'); }
      } else {                                                    // rolls onto its side, then springs back onto its feet
        Fp.up += dt; e.leapV = 0;
        Fp.fr = 'frog_crouch'; e.roll = -e.dir * Math.PI / 2; this.frogPivot(e, 1);
        if (Fp.up > 0.1) {
          e.flip = null; e.roll = 0; this.frogPivot(e, -1); e.state = 'sit'; e.vh = 220; e.lashCd = Math.max(e.lashCd, 0.8);
        }
      }
    } else if (e.state === 'stun') {
      e.stunT -= dt; e.leapV = 0;
      if (e.stunT <= 0) { e.state = 'sit'; e.spr.setFlipY(false); e.lashCd = Math.max(e.lashCd, 0.8); }
    } else if (e.state === 'goop') {                              // stuck in a goop pool, flailing: no shield, double damage
      e.goopT -= dt; e.leapV = 0; e.vh = 0;
      if (Math.random() < dt * 6) this.burst(e.theta, 2, 'spark', 1, 0.3);
      if (e.goopT <= 0) { e.state = 'approach'; e.vh = 420; e.leapV = (Math.sign(angDiff(e.theta, e.pool.theta)) || 1) * 230; e.hopT = 0.4; Sound.sfx('squelch'); }   // hauls itself out
    }
    // goop pools: a frog landing in one jumps straight back out... unless it was RUNNING AWAY from Chris while he's
    // shooting at it: then it panics, lands badly and gets stuck
    if (grounded && e.state !== 'goop' && e.state !== 'pounce' && e.state !== 'grab' && e.state !== 'lash' && this.goops && this.goops.length && !this.def.goopMode) {
      const pool = this.goops.find(g => Math.abs(angDiff(e.theta, g.theta)) < g.half * 0.9);
      if (pool) {
        const fleeing = e.state === 'approach' && Math.sign(e.lastHop || 0) === side;
        if (fleeing && (P.firing > 0 || P.beamOn)) { e.state = 'goop'; e.goopT = 1.3; e.pool = pool; e.tongue = 0; e.spr.setFlipY(false); Sound.sfx('squelch'); this.burst(e.theta, 4, 'spark', 6, 0.6); if (!this.goopTip) { this.goopTip = true; this.banner('STUCK IN THE GOOP!'); } }
        else if (e.state !== 'stun') { e.vh = 380; e.leapV = (Math.sign(angDiff(e.theta, pool.theta)) || 1) * 220; Sound.sfx('squeak'); }   // hop clear
      }
    }
    e.theta = wrap(e.theta + ((e.leapV || 0) / R) * dt);
    e.vh -= this.gAt(e.theta) * dt;
    e.h += e.vh * dt;
    e.landT = Math.max(0, (e.landT || 0) - dt);
    if (e.h <= 0) { if (e.vh < -120) e.landT = 0.14; e.h = 0; if (e.vh < 0) e.vh = 0; if (e.state === 'approach') e.leapV *= 0.5; }
    // which frame: leaping in the air, crouched just before a hop, mouth open for the tongue, blinking now and then
    let fr = 'frog';
    if (e.state === 'stun' && e.flip) fr = e.flip.fr || 'frog_blink';
    else if (e.state === 'tell' || e.state === 'lash' || e.state === 'grab') { const tw = e.state === 'grab' && Math.floor(this.t * 14 + e.seed) % 3 === 0; fr = e.low ? (tw ? 'frog_open_ct' : 'frog_open_c') : (tw ? 'frog_open_t' : 'frog_open'); }   // (the pupil twitches while it reels you in)
    else if (e.h > 2 || e.state === 'pounce') fr = e.vh < -60 && e.h > 2 ? 'frog_fall' : 'frog_leap';   // rising: stretched out; falling: legs swung forward
    else if (e.state === 'approach' && (e.hopT || 0) < 0.08) fr = 'frog_crouch';
    else if (e.state === 'stun' || e.state === 'goop') fr = 'frog_blink';
    else if ((e.t + e.seed * 3) % 3.2 < 0.14) fr = 'frog_blink';
    if (e.spr.texture.key !== fr) e.spr.setTexture(fr);
    // body language: low tell = squat flat, high tell = rear up tall
    if (e.state === 'tell') { const k = e.sacK; e.spr.sqx = e.low ? 1 + 0.22 * k : 1 - 0.1 * k; e.spr.sqy = e.low ? 1 - 0.3 * k : 1 + 0.28 * k; }
    else if (e.state === 'lash' || e.state === 'grab') { const strain = e.state === 'grab' ? Math.sin(this.t * 42) * 0.04 : 0; e.spr.sqx = (e.low ? 1.3 : 1.08) + strain; e.spr.sqy = (e.low ? 0.7 : 1.2) - strain; }   // hunched and straining
    else if (e.state === 'stun' && e.flip) { const w = e.flip.landed && e.flip.up === undefined ? 0.03 : 0; e.spr.sqx = 1 + w * Math.sin(e.t * 22); e.spr.sqy = 1 - w * Math.sin(e.t * 22 + 1); }   // squirming on its back
    else if (e.state === 'goop') { e.spr.sqx = 1.15 + 0.06 * Math.sin(e.t * 18); e.spr.sqy = 0.62 + 0.06 * Math.sin(e.t * 18 + 1); }   // sunk to the armpits, struggling
    else {
      const lk = Math.max(0, e.landT || 0) / 0.14, tk = (e.turnT || 0) / 0.12;   // landing squash; turning round (squeezed thin as it swaps sides)
      e.spr.sqx = (1 + 0.18 * lk) * (1 - 0.35 * Math.sin(Math.PI * tk)); e.spr.sqy = (1 + Math.max(0, Math.min(0.15, e.vh / 3500))) * (1 - 0.15 * lk);
    }
  },
  // BARON VON BLUE: fast, in your face, with a spiked flail on a chain and an evil animated mouth.
  //  * the flail swings under him (don't camp below him)
  //  * WHIRL (0.8s, he grins, ball circles over his head) -> THROW straight at where you're going -> reels back in
  //  * he ROARS wide (mouth tell) then spits an aimed triple of spores; every so often he cackles
  //  * a spore ring now and then, and germ pals when angry (stink-flies too in phase 2)
  //  Three acts like the Croque: act 2 (2/3 health) he ROARS, cracks with glowing mould and HUNTS - races over your head,
  //  shudders and BELLY-FLOPS, splashing spores both ways; act 3 (1/3) he's rotting away: double throws, a five-spore
  //  spit, pals, and homing mould rockets you can shoot down - and he still hunts and flops.
  baronAI(e, dt, phase2, toP, distP) {
    const P = this.pl, st = e.stage || 1;
    phase2 = st >= 2;
    if (!e.fl) e.fl = { st: 'hang', t: 0, a: 0, len: 95, cd: 2.5, n: 0 };
    if (!e.mouth) e.mouth = { f: 0, t: 0, cackleCd: 3 };
    const F = e.fl, M = e.mouth;
    this.drawBaronCracks(e, st);
    if (e.rage > 0) {                                           // the roar: shudders in place, jaw wide, nothing else
      e.rage -= dt;
      e.theta = wrap(e.rageTh + Math.sin(e.t * 80) * 4 / R); e.h += (165 - e.h) * Math.min(1, dt * 4);
      e.spr.setTint(Math.floor(e.t * 16) % 2 ? 0x7dff8a : 0xffffff); M.f = 2;
      if (e.rage <= 0) { e.spr.setTint(e.baseTint); e.spitCd = 1.5; e.fanCd = 3; e.missCd = 1.5; e.slamCd = 0.6; F.st = 'hang'; F.cd = 1.5; M.f = 0; }
      F.dx = 0; F.dy = -60; F.theta = wrap(e.theta); F.h = e.h - 86; F.ath = e.theta; F.ah = e.h - 26;
      return;
    }
    e.slamCd = Math.max(0, (e.slamCd || 0) - dt);
    if (st === 1 && !e.slam) {                                  // act 1 flops too now (so there's a daze window to stomp in)
      e.slam1Cd = (e.slam1Cd === undefined ? 5 : e.slam1Cd) - dt;
      if (e.slam1Cd <= 0 && Math.abs(toP) * R < 170 && F.st === 'hang') { e.slam1Cd = rnd(6.5, 8.5); e.slam = { st: 'rise', t: 0, th: wrap(e.theta + Math.max(-60, Math.min(60, toP * R)) / R), h0: e.h }; e.charge = 1; Sound.sfx('growl'); M.f = 2; }
    }
    if (st >= 2 && !e.slam) {                                   // hunting: race over Chris's head
      const top = (st === 2 ? 360 : 290) / R, want = Math.max(-top, Math.min(top, angDiff(P.theta, e.theta) * 6));
      e.huntV = (e.huntV || 0) + (want - (e.huntV || 0)) * Math.min(1, dt * (st === 2 ? 5 : 3.5));
      e.theta = wrap(e.theta + e.huntV * dt);
      e.h += (175 + Math.sin(e.t * 3) * 10 - e.h) * Math.min(1, dt * 3);
      if (e.slamCd <= 0 && Math.abs(toP) * R < 28 && F.st === 'hang') { e.slam = { st: 'rise', t: 0, th: e.theta, h0: e.h }; e.charge = 1; e.huntV = 0; Sound.sfx('growl'); M.f = 2; }
    }
    if (e.slam) {                                               // the belly-flop
      const SL = e.slam; SL.t += dt;
      if (SL.st === 'rise') {
        const tell = st === 2 ? 0.5 : 0.55, k = Math.min(1, SL.t / tell);
        e.h = SL.h0 + 30 * Math.sin(k * Math.PI / 2);
        e.theta = wrap(SL.th + Math.sin(SL.t * 70) * (2 + 3 * k) / R);
        e.spr.setTint(Math.floor(SL.t * 14) % 2 ? 0xc8ffb0 : e.baseTint); M.f = 2;
        if (SL.t > tell) { SL.st = 'drop'; SL.t = 0; SL.v = 0; e.theta = SL.th; e.spr.setTint(e.baseTint); Sound.sfx('whoosh'); }
      } else if (SL.st === 'drop') {
        SL.v += 2600 * dt; e.h -= SL.v * dt;
        if (e.h <= 58) {
          e.h = 58; SL.st = 'land'; SL.t = 0; M.f = 1;
          Sound.sfx('boom'); Sound.sfx('squelch'); buzz([60, 30, 90]); this.cameras.main.shake(260, 0.014); this.camPunch(0.04);
          this.burst(e.theta, 6, 'spark', 18, 1.4); this.bang(e.theta, 10, 36);
          for (const sd of [-1, 1]) this.addEBullet('bspore', wrap(e.theta + sd * 50 / R), 9, sd * 250, 0, 11, 2.4);   // spore wash skimming the floor both ways: jump it
          for (let k = 0; k < (st >= 3 ? 6 : 4); k++) { const a = (k - (st >= 3 ? 2.5 : 1.5)) * 0.42; this.addEBullet('bspore', e.theta, 70, 250 * Math.sin(a), 380 * Math.cos(a) * 0.8, 10, 3).grav = 480; }
        }
      } else if (SL.st === 'land') {                          // DAZED in the muck, spore crown squashed flat: STOMP HIM NOW
        if (!SL.told && !this.baronDazeTip) { SL.told = this.baronDazeTip = true; this.banner('HE\'S DAZED!'); }
        if (SL.t > (st >= 3 ? 1.7 : 2.0)) SL.st = 'up';
      } else if (SL.st === 'up') {
        e.h += 190 * dt;
        if (e.h >= 160) { e.slam = null; e.charge = 0; e.slamCd = st === 2 ? 1.8 : 2.6; e.spitCd = Math.max(e.spitCd || 0, 0.6); }
        if (st === 1 && e.h >= 160) e.slam = null;
      }
    }
    e.mmLock = !!e.slam;                                        // (keeps the usual hovering from fighting the flop)
    const hunting = st >= 2 && (e.slam || e.slamCd <= 0);     // no flail or spit while he's diving in for a flop
    if (st >= 3) {                                               // homing mould rockets: shoot them down
      e.missCd = (e.missCd === undefined ? 1.5 : e.missCd) - dt;
      if (e.missCd <= 0 && !e.slam) {
        e.missCd = 3.6;
        for (const sd of [-1, 1]) {
          const mh = e.h + 40 * (e.spr.bsy || 1), b = this.addEBullet('mouldmissile', wrap(e.theta + sd * 30 / R), mh, sd * 120, 230, 9, 5.5);
          b.home = 3.2; b.homeV = 175; b.face = true; b.shootable = true; b.smoke = 0;
        }
        Sound.sfx('alarm'); Sound.sfx('whoosh');
      }
    }
    if (hunting) { F.cd = Math.max(F.cd, 0.4); e.spitCd = Math.max(e.spitCd === undefined ? 0.5 : e.spitCd, 0.5); e.fanCd = Math.max(e.fanCd, 0.5); }
    F.t += dt; F.cd -= dt;
    // RAT-CLAW PUNCH (replaces the old flail): mutated rat claws on long elastic strands of mould. One claw winds back
    // and trembles (the tell), then PUNCHES out at where Chris is heading, holds, and snaps back like a rubber band.
    if (F.side === undefined) F.side = 1;
    const kk = e.spr.bsx || 1, anchor = { theta: wrap(e.theta + F.side * 46 * kk / (R + e.h)), h: e.h - 4 * kk };   // the shoulder on the punching side
    if (F.st === 'hang') {                                       // claws hovering at his sides, flexing
      F.dx = F.side * 26 + Math.sin(F.t * 2.2) * 4; F.dy = -18 + Math.sin(F.t * 3.1) * 5; F.len = Math.hypot(F.dx, F.dy);
      if (F.cd <= 0 && distP < 420 && this.state === 'play') { F.side = toP >= 0 ? 1 : -1; F.st = 'whirl'; F.t = 0; M.f = 1; Sound.sfx('growl'); this.bossWarn(e, phase2 ? 1.05 : 1.4); }   // (v3.86: the '!' tell)
    } else if (F.st === 'whirl') {                               // the tell: the claw pulls right back, trembling
      const tell = phase2 ? 1.05 : 1.4, k2 = Math.min(1, F.t / tell)   /* (v3.51: 20% slower, was 0.6 / 0.8; v3.71: 20% slower again) */, sh = 3 + 8 * k2;              // shaking HARD, harder as it winds up
      F.dx = F.side * (26 - 30 * k2) + Math.sin(F.t * 47) * sh; F.dy = -18 + 14 * k2 + Math.cos(F.t * 61) * sh * 0.8; F.len = Math.hypot(F.dx, F.dy);
      F.tell = k2;
      if (Math.random() < dt * 16) this.burst(F.theta, F.h, 'swampbub', 1, 0.5);                                  // slobbering mould off it
      if (F.t > tell) {                                          // PUNCH at where Chris is heading
        const lead = (P.vx || 0) * 0.2, tx = angDiff(P.theta, anchor.theta) * R + lead, ty = (P.h + 20) - anchor.h;
        const d = Math.hypot(tx, ty) || 1, reach = Math.min(280, d + 30);
        F.st = 'throw'; F.t = 0; F.ux = tx / d; F.uy = ty / d; F.reach = reach; F.ox = F.dx; F.oy = F.dy; F.tell = 0;
        Sound.sfx('whoosh'); Sound.sfx('stretch'); M.f = 2; M.t = 0.5;
      }
    } else if (F.st === 'throw') {
      const out = 0.46, hold = 0.14, back = 0.5;   // (v3.193: 25% slower again, shorter reach, aims less far ahead)
                      // (v3.51: the punch 20% slower, was 0.24 - dodgeable; v3.71: 20% slower again)
      let k2;
      if (F.t < out) k2 = 1 - Math.pow(1 - F.t / out, 3);
      else if (F.t < out + hold) k2 = 1;
      else { const u = Math.min(1, (F.t - out - hold) / back); k2 = 1 - u - Math.sin(u * Math.PI) * 0.18; }   // SNAP back, overshooting a touch like elastic
      F.dx = F.ux * F.reach * k2 + F.ox * (1 - k2); F.dy = F.uy * F.reach * k2 + F.oy * (1 - k2); F.len = Math.hypot(F.dx, F.dy);
      if (F.t > out && F.t - dt <= out) { this.cameras.main.shake(90, 0.004); Sound.sfx('squelch'); }
      if (F.t >= out + hold + back) {
        F.n++;
        if (phase2 && F.n % 2 === 1) { F.side = -F.side; F.st = 'whirl'; F.t = 0.3; }   // angry: the other claw straight after
        else { F.st = 'hang'; F.t = 0; F.cd = phase2 ? 3.0 : 4.2; }
      }
    }
    // the claw: where it is, and does it hit Chris? (only while it's punching: hovering at his sides it's harmless)
    F.theta = wrap(anchor.theta + F.dx / (R + anchor.h)); F.h = anchor.h + F.dy; F.ath = anchor.theta; F.ah = anchor.h;
    if (F.st === 'throw' && P.invuln <= 0 && this.state === 'play' && dist2(F.theta, F.h, P.theta, P.h + (P.duck ? 10 : 22)) < (16 + (P.duck ? 9 : 12)) ** 2) { this.hurt(true); M.f = 1; M.cackle = 1.0; }

    // mouth: sneer by default; cackles now and then; roars wide before he spits
    M.t -= dt; M.cackleCd -= dt;
    if (M.cackle > 0) { M.cackle -= dt; M.f = Math.floor(M.cackle * 12) % 2 ? 1 : 2; if (M.cackle <= 0) M.f = 0; }
    else if (M.cackleCd <= 0 && F.st === 'hang') { M.cackle = 0.9; M.cackleCd = rnd(4.5, 7); Sound.sfx('cackle'); }
    else if (M.t <= 0 && M.f !== 0 && !(M.roar > 0)) M.f = 0;
    // INHALE... COUGH: he sucks in air and swells up (the tell), then hacks out big bubbling globes of toxic blue cheese
    // that lob over and SPLAT on the ground into pools of acid that linger: jetpack over them.
    e.spitCd = (e.spitCd === undefined ? 3 : e.spitCd) - dt;
    if (e.spitCd <= 0.75 && e.spitCd > 0 && !e.inhaling) { e.inhaling = true; Sound.sfx('sigh'); Sound.sfx('stretch'); }
    e.swell = e.inhaling ? Math.min(1, (e.swell || 0) + dt / 0.75) : Math.max(0, (e.swell || 0) - dt * 5);
    if (e.inhaling) M.f = 0;
    if (e.spitCd <= 0) {
      e.inhaling = false; e.spitCd = st >= 3 ? 2.8 : st === 2 ? 3.3 : 4; M.roar = 0; M.f = 2; M.t = 0.45;
      const mh = e.h - 18 * (e.spr.bsy || 1), n = st >= 3 ? 4 : st === 2 ? 3 : 2;
      for (let k = 0; k < n; k++) {
        const land = angDiff(P.theta, e.theta) * R + (k - (n - 1) / 2) * 70 + rnd(-15, 15), air = rnd(0.95, 1.2);
        const vh = 320 + rnd(0, 60), b = this.addEBullet('cheeseglobe', e.theta, mh, land / air, vh, 12, 4);
        b.grav = 2 * (vh * air + mh) / (air * air); b.acid = true; b.spinV = rnd(-3, 3);
      }
      Sound.sfx('squelch'); Sound.sfx('growl'); this.cameras.main.shake(140, 0.005);
      this.burst(e.theta, mh, 'spark', 8, 0.8);
    }
    // the SCREAM: jaw wide, the whole graveyard shakes, the giant ribcages on the skyline rattle, and bones rain down
    // (each one throws a shadow first: watch the ground)
    e.fanCd = Math.min(e.fanCd, 99);
    if (e.fanCd <= 0 && !e.slam) {
      e.fanCd = st >= 3 ? 7 : st === 2 ? 9 : 11; M.f = 2; M.t = 1.1; e.screamT = 1.1;
      Sound.sfx('growl'); Sound.sfx('crash'); buzz([60, 40, 120]); this.cameras.main.shake(700, 0.012);
      for (const q of this.props) if (q.spr.texture && (q.spr.texture.key === 'bg_swamptree' || q.spr.texture.key === 'bg_swamptree2')) q.shakeT = 1.4;
      const nb = st >= 3 ? 7 : 5;
      for (let k = 0; k < nb; k++) {
        const th = wrap(P.theta + (rnd(-1, 1) * 220 + (k === 0 ? 0 : 0)) / R);
        this.time.delayedCall(250 + k * 160, () => { if (this.state !== 'play') return; const b = this.addEBullet('bonechunk', th, 420, 0, -40, 10, 3); b.grav = 650; b.shadow = true; b.spinV = rnd(-8, 8); });
      }
      if (!this.screamTip) { this.screamTip = true; this.banner('WATCH FOR THE SHADOWS!'); }
    }
    if (e.screamT > 0) { e.screamT -= dt; M.f = 2; }
    if (e.sumCd <= 0 && st >= 3 && this.enemies.length < 6) {     // rotting: calls in pals
      e.sumCd = 7;
      for (const sd of [-1, 1]) { const c = this.makeEnemy(sd > 0 ? 'stinkfly' : 'germ', wrap(e.theta + sd * 0.08), sd); if (c.kind !== 'flyer') { c.h = e.h; c.vh = 120; } this.enemies.push(c); }
    }
    e.rainCd = 99;                                               // (no more spore rain from the sky)
    // drool
    e.droolT = (e.droolT || 0) - dt;
    if (e.droolT <= 0) {                                         // toxic slime dripping off his underside all the time
      e.droolT = rnd(0.12, 0.3); const kb = e.spr.bsy || 1, im = this.add.image(0, 0, 'goopbub').setDepth(6.3).setTint(0x8ae84a); im.bsx = im.bsy = rnd(0.5, 0.9);
      this.parts.push({ theta: wrap(e.theta + rnd(-34, 34) * kb / (R + e.h)), h: e.h - rnd(34, 44) * kb, vt: 0, vh: -rnd(20, 60), life: 0.8, spr: im, grav: 500 });
    }
  },
  // ---- acid pools from the Baron's cheese globes: lie on the ground for a few seconds and burn Chris's boots
  acidSplat(theta) {
    const boss = this.enemies.find(e => e.type === 'boss'), st = (boss && boss.stage) || 1;
    this.acidPools.push({ theta, half: 32 / R, life: st >= 3 ? 6 : 5, max: st >= 3 ? 6 : 5, t: 0 });
    this.burst(theta, 6, 'spark', 10, 0.9); this.bang(theta, 6, 12); Sound.sfx('squelch'); this.cameras.main.shake(80, 0.004);
    if (!this.acidTip) { this.acidTip = true; this.banner('ACID!'); }
  },
  updateAcid(dt) {
    const P = this.pl;
    for (let i = this.acidPools.length - 1; i >= 0; i--) {
      const A = this.acidPools[i]; A.life -= dt; A.t += dt;
      if (A.life <= 0) { this.acidPools.splice(i, 1); continue; }
      if (Math.random() < dt * 4) this.burst(wrap(A.theta + rnd(-A.half, A.half) * 0.8), 6, 'spark', 1, 0.3);
      if (this.state === 'play' && P.invuln <= 0 && P.h < 6 && !(P.floor > 0) && Math.abs(angDiff(P.theta, A.theta)) < A.half * 0.9) { this.hurt(); Sound.sfx('hiss'); }
    }
  },
  drawAcid() {
    if (!this.acidG) this.acidG = this.add.graphics().setDepth(7.55);
    const g = this.acidG, t = this.t, z = this.zoom; g.clear();
    for (const A of this.acidPools) {
      if (Math.abs(angDiff(A.theta, this.pl.theta)) > this.visHalf + 0.2) continue;
      const fade = Math.min(1, A.life / 0.6, A.t / 0.15), W = A.half * R, n = 14, top = [], bot = [];
      for (let i = 0; i <= n; i++) {
        const x = -W + 2 * W * i / n, e = x / W, th = wrap(A.theta + x / R), bump = Math.sqrt(Math.max(0, 1 - e * e));
        top.push(this.screenPos(th, bump * (4 + Math.sin(t * 9 + i) * 1.2) * fade));
        bot.unshift(this.screenPos(th, -bump * 5));
      }
      g.fillStyle(0x1a5a60, 0.9 * fade).fillPoints(top.concat(bot), true);
      g.lineStyle(Math.max(1, 2 * z), 0x9affe8, fade).beginPath(); top.forEach((p, i) => i ? g.lineTo(p.x, p.y) : g.moveTo(p.x, p.y)); g.strokePath();
      for (let k = 0; k < 3; k++) { const u = (k * 0.33 + t * 0.7 + A.theta) % 1, x = -W * 0.8 + u * W * 1.6, p = this.screenPos(wrap(A.theta + x / R), 5 + (u * 13 % 4)); g.fillStyle(0xc8fff0, fade).fillCircle(p.x, p.y, (1.2 + (u * 7 % 1.5)) * z); }
    }
    for (const b of this.eBullets) if (b.shadow && b.h > 0) {     // a falling bone throws a shadow that grows as it nears the ground
      const k = 1 - Math.min(1, b.h / 420), p = this.screenPos(b.theta, 1);
      g.fillStyle(0x000000, 0.25 + 0.4 * k).fillEllipse(p.x, p.y, (8 + 16 * k) * z, (3 + 4 * k) * z);
    }
  },
  // the Baron's overlays: animated mouth, pupils that follow Chris, chain + spiked ball
  drawBaron(e) {
    const k = e.spr.bsx || 1, z = this.zoom, P = this.pl, t = this.t;
    if (!e.ov) {
      e.ov = { mouth: this.add.image(0, 0, 'baron_m0').setDepth(6.1), pl: this.add.image(0, 0, 'baron_pupil').setDepth(6.1), pr: this.add.image(0, 0, 'baron_pupil').setDepth(6.1),
        clawA: this.add.image(0, 0, 'ratclaw').setDepth(6.3), clawB: this.add.image(0, 0, 'ratclaw').setDepth(5.95), chain: this.add.graphics().setDepth(5.9) };
      e.ov.clawA.bsx = e.ov.clawA.bsy = e.ov.clawB.bsx = e.ov.clawB.bsy = 1.3;
    }
    // the jiggle: he wobbles and warps like a sack of jelly, sloshes when he moves, swells up when he inhales
    const sw = e.swell || 0, mv = Math.max(-1, Math.min(1, (e.vx || 0) / 300)), slam = e.slam && e.slam.st === 'land' ? 0.25 : 0;
    e.spr.sqx = 1 + 0.045 * Math.sin(t * 7.3) + 0.03 * Math.sin(t * 13.1 + 1) + Math.abs(mv) * 0.06 + sw * 0.16 + slam;
    e.spr.sqy = 1 + 0.045 * Math.sin(t * 7.3 + Math.PI) + 0.02 * Math.sin(t * 11.7) - Math.abs(mv) * 0.04 + sw * 0.12 - slam * 0.6;
    const O = e.ov, rot = Math.sin(t * 1.5) * 0.08 - mv * 0.06, M = e.mouth || { f: 0 }, gx = e.spr.sqx, gy = e.spr.sqy;
    const atOff = (o, ox, oy, extra) => { this.place(o, wrap(e.theta + ox * k * gx / (R + e.h)), e.h - oy * k * gy, rot + (extra || 0)); o.setScale(o.scaleX * k, o.scaleY * k); };
    O.mouth.setTexture('baron_m' + (M.f || 0)).setOrigin(0.5, 0.3);
    const scream = e.screamT > 0 ? Math.sin(t * 60) * 1.5 : 0;
    atOff(O.mouth, 1 + scream, 18 + (M.f === 2 ? 1 : 0) + (M.cackle > 0 ? Math.sin(t * 40) : 0));
    const lookX = Math.max(-3, Math.min(3, angDiff(P.theta, e.theta) * R * 0.03)), lookY = Math.max(-2, Math.min(3, (e.h - P.h) * 0.02));
    atOff(O.pl, -20 + lookX * 1.4, -6 + lookY * 1.4); O.pl.setScale(O.pl.scaleX * 1.9, O.pl.scaleY * 1.9);          // the big bulging one, staring
    const tw = Math.floor(t * 9 + e.seed) % 7 === 0 ? rnd(-1.5, 1.5) : 0;                                            // the tiny one twitches
    atOff(O.pr, 22 + lookX * 0.4 + tw, -9 + lookY * 0.4 + tw * 0.5); O.pr.setScale(O.pr.scaleX * 0.55, O.pr.scaleY * 0.55);
    for (const o of [O.mouth, O.pl, O.pr, O.clawA, O.clawB]) { o.setAlpha(e.spr.alpha); if (e.flash > 0) o.setTintFill(0xffffff); else if (e.baseTint && o !== O.mouth && o !== O.pl && o !== O.pr) o.setTint(e.baseTint); else o.clearTint(); }
    // his SPORE CROWN: mouldy caps on top that puff when you land on them; squashed flat while he's dazed (stars spin round)
    if (!O.crown) {
      if (!this.textures.exists('baron_crown')) pixSprite(this, 'baron_crown', 64, 20, p => {
        for (const [x, w, h] of [[8, 7, 8], [20, 9, 12], [33, 11, 15], [46, 9, 11], [57, 6, 7]]) {
          p.rect(x - 1, 20 - h + 4, x + 1, 19, 0xc8e8d0);                                    // stalk
          p.ell(x, 20 - h + 3, w, w * 0.55, [0x9fe8ff, 0x4aa8c8, 0x1a5a7a]);               // mouldy cap
          p.px(x - 2, 20 - h + 2, 0xeaffff); p.px(x + 2, 20 - h + 3, 0x7dff9a); p.px(x, 20 - h + 1, 0x7dff9a);   // spores
        }
      }, 1);
      O.crown = this.add.image(0, 0, 'baron_crown').setDepth(6.12).setOrigin(0.5, 1); O.stars = this.add.graphics().setDepth(6.4);
    }
    const dazed = e.slam && e.slam.st === 'land', topOff = -(e.spr.height / (TEX_DENS[e.spr.texture.key] || 1) / 2) + 10;   // (texture px of the original art)
    e.crownPuff = Math.max(0, (e.crownPuff || 0) - (this.lastDt || 0.016));
    atOff(O.crown, 0, topOff);
    O.crown.setScale(O.crown.scaleX * 1.1 * (1 + e.crownPuff * 0.6), O.crown.scaleY * 1.1 * (dazed ? 0.35 : 1 + e.crownPuff * 0.8)).setAlpha(e.spr.alpha).setTint(dazed ? 0x6a8a90 : 0xffffff);
    O.stars.clear();
    if (dazed && e.spr.visible) {
      const c = this.screenPos(e.theta, e.h - topOff * k * gy + 26);
      for (let i = 0; i < 4; i++) {
        const a = t * 5 + i * Math.PI / 2, x = c.x + Math.cos(a) * 34 * z, y = c.y + Math.sin(a) * 10 * z, rr = 6 * z;
        const pts = []; for (let j = 0; j < 10; j++) { const q = j * Math.PI / 5 - Math.PI / 2, rad = j % 2 ? rr * 0.45 : rr; pts.push({ x: x + Math.cos(q) * rad, y: y + Math.sin(q) * rad }); }
        O.stars.fillStyle(0xffe24a, 1).fillPoints(pts, true);
      }
    }
    // the claws on their stretchy, bubbling strands of mould
    const F = e.fl;
    O.chain.clear();
    if (!F || F.theta === undefined) return;
    const strand = (a, b, taut) => {                               // three wobbly strands, thinner the further they stretch, with bubbles along them
      const len = Math.hypot(b.x - a.x, b.y - a.y), th = Math.max(1, (taut ? 2.2 : 3.4) * z * Math.max(0.5, 1 - len / 500));
      for (let s2 = -1; s2 <= 1; s2++) {
        O.chain.lineStyle(th + (s2 === 0 ? 1 : 0), s2 === 0 ? 0x5a7ad0 : 0x3ac0a0, 1).beginPath();
        const n = 10;
        for (let i = 0; i <= n; i++) {
          const u = i / n, sag = Math.sin(u * Math.PI) * (taut ? 2 : 7) * z, wob = Math.sin(u * 9 + t * 8 + s2 * 2) * (taut ? 1 : 2.5) * z;
          const x = a.x + (b.x - a.x) * u + (-(b.y - a.y) / (len || 1)) * (s2 * 3 * z + wob), y = a.y + (b.y - a.y) * u + ((b.x - a.x) / (len || 1)) * (s2 * 3 * z + wob) + sag;
          if (i) O.chain.lineTo(x, y); else O.chain.moveTo(x, y);
        }
        O.chain.strokePath();
      }
      for (let i = 1; i < 4; i++) { const u = ((i / 4 + t * 0.6) % 1), x = a.x + (b.x - a.x) * u, y = a.y + (b.y - a.y) * u + Math.sin(u * Math.PI) * (taut ? 2 : 7) * z; O.chain.fillStyle(0x9affe0, 0.9).fillCircle(x, y, 1.6 * z); }
    };
    // the punching claw (F), and the other one hovering on the far side
    const sA = this.screenPos(F.ath, F.ah), cA = this.screenPos(F.theta, F.h);
    strand(sA, cA, F.st === 'throw');
    const ang = Math.atan2(cA.y - sA.y, cA.x - sA.x);
    const tl = F.st === 'whirl' ? (F.tell || 0) : 0;            // winding up: the claw swells and flashes red
    O.clawA.setPosition(cA.x, cA.y).setRotation((F.st === 'hang' ? (F.side > 0 ? 0.6 : Math.PI - 0.6) : ang) + (tl ? Math.sin(t * 50) * 0.22 * tl : 0)).setFlipY(F.st === 'hang' ? F.side < 0 : Math.cos(ang) < 0).setScale(1.3 * k * z * 0.75 * (1 + 0.25 * tl));
    if (tl && !(e.flash > 0)) O.clawA.setTint(Math.floor(t * 18) % 2 ? 0xff6a5a : 0xffffff);
    const oSide = -F.side, oth = wrap(e.theta + oSide * 46 * k / (R + e.h)), oh = e.h - 4 * k;
    const sB = this.screenPos(oth, oh), cB = this.screenPos(wrap(oth + (oSide * 26 + Math.sin(t * 2.4 + 1) * 4) / (R + oh)), oh - 18 + Math.cos(t * 3.3) * 5);
    strand(sB, cB, false);
    O.clawB.setVisible(true).setPosition(cB.x, cB.y).setRotation(oSide > 0 ? 0.6 : Math.PI - 0.6).setFlipY(oSide < 0).setScale(1.3 * k * z * 0.75);
  },
  // craters cut into the curved surface: a pit is a black void with a crusty lip, a speed bump is a shallow bowl
  // Goop pools (L2 purple quicksand, L4 string cheese) drawn along the planet's curve, so they sit IN the ground: a pit
  // that's deepest in the middle and meets the surface flush at both ends, layered murk, a glossy top. The surface is
  // alive: a slow swell all the time, a wobble round anything standing in it, and rings that spread out when something
  // splashes in or wades about (Chris, frogs, germs...).
  drawGoop() {
    const g = this.goopG, P = this.pl, t = this.t, dt = this.lastDt || 0.016, z = this.zoom;
    const PAL = this.def.goopPal || (this.def.goopMode === 'string'
      ? { edge: 0x2a0e04, deep: 0x8a2a08, mid: 0xd0601a, top: 0xffa030, gloss: 0xffe8a0 }
      : { edge: 0x12061e, deep: 0x3e1470, mid: 0x7a32c0, top: 0xb468f0, gloss: 0xf0c8ff });
    const D = this.def.goopMode === 'string' ? 22 : 26;
    g.clear();
    const gl = this.goopGl; if (gl) gl.clear();
    const mixC = (a, b, k) => { const ar = a >> 16 & 255, ag = a >> 8 & 255, ab = a & 255; return (Math.round(ar + ((b >> 16 & 255) - ar) * k) << 16) | (Math.round(ag + ((b >> 8 & 255) - ag) * k) << 8) | Math.round(ab + ((b & 255) - ab) * k); };
    const depthC = k => k < 0.3 ? mixC(PAL.top, PAL.mid, k / 0.3) : mixC(PAL.mid, PAL.deep, (k - 0.3) / 0.7);   // bright at the surface, dark at the bottom
    for (const G of this.goops) {
      if (Math.abs(angDiff(G.theta, P.theta)) > this.visHalf + G.half + 0.1) continue;
      const W = G.half * R;
      // who's in it: things at the surface over the pool make it wobble, and splash rings when they arrive or move
      const occ = [];
      const visit = (key, theta, h, vx, vh, big) => {
        const x = angDiff(theta, G.theta) * R;
        if (Math.abs(x) > W * 0.95 || h > 26) { G.inside.delete(key); return; }
        occ.push({ x, k: big ? 1.6 : 1 });
        if (!G.inside.has(key)) { G.inside.add(key); G.rip.push({ x, t: 0, a: 6 * (big ? 1.4 : 1) }); if (vh < -150) this.burst(theta, 4, 'spark', 4, 0.5); }
        else if ((Math.abs(vx) > 40 || Math.abs(vh) > 60) && Math.random() < dt * 7) G.rip.push({ x, t: 0, a: 3 });
      };
      visit('P', P.theta, P.h, P.vx || 0, P.vh || 0, false);
      for (const e of this.enemies) if (e.hp > 0 && e.type !== 'boss') visit(e, e.theta, e.h, e.vx || 0, e.vh || 0, !!e.big);
      for (let i = G.rip.length - 1; i >= 0; i--) { G.rip[i].t += dt; if (G.rip[i].t > 1.6) G.rip.splice(i, 1); }
      if (G.rip.length > 10) G.rip.splice(0, G.rip.length - 10);
      const wave = x => {
        let y = 1.3 * Math.sin(x * 0.09 + t * 2.2 + G.theta * 7) + 0.8 * Math.sin(x * 0.19 - t * 3.1);     // the slow swell
        for (const o of occ) { const d = (x - o.x) / 18; y += o.k * 2.6 * Math.sin(t * 11 + o.x) * Math.exp(-d * d); }   // churned up round whoever's in it
        for (const r of G.rip) { const d = Math.abs(x - r.x), front = r.t * 95; if (d < front) y += r.a * Math.exp(-r.t * 2.4) * Math.exp(-d / 90) * Math.sin((d - front) * 0.26); }
        const e = x / W, taper = Math.max(0, 1 - e * e * e * e);                                             // pinned flush at the ends
        return y * taper;
      };
      const n = Math.max(16, Math.round(W / 5)), top = [], bot = [], lay = [];
      for (let i = 0; i <= n; i++) {
        const x = -W + (2 * W * i) / n, th = wrap(G.theta + x / R), e = x / W, dep = D * Math.sqrt(Math.max(0, 1 - Math.pow(Math.abs(e), 5)));   // flat-bottomed, steep banks
        const y = wave(x) - 2.5 * Math.min(1, (1 - Math.abs(e)) * 6);                                                            // the surface sits just below ground level
        top.push({ th, y, dep });
      }
      const pt = (th, h) => { const p = this.screenPos(th, h); return { x: Math.round(p.x), y: Math.round(p.y) }; };
      const band = (fromK, toK, col, off) => {          // a layer from depth fraction fromK (0 = surface) to toK (1 = floor)
        const pts = [];
        for (const T of top) pts.push(pt(T.th, T.y - T.dep * fromK + (off || 0)));
        for (let i = top.length - 1; i >= 0; i--) { const T = top[i]; pts.push(pt(T.th, -T.dep * toK)); }
        g.fillStyle(col, 1).fillPoints(pts, true);
      };
      // BLENDING IT IN: the ground darkens as it dips towards the pit (two soft dark skirts, wider than the hole) ...
      const GR = (this.def.surface && this.def.surface.rim) || [0x2a2a3a, 0x5a5a6a, 0x9a9aaa];
      const rnd2 = k => { const v = Math.sin(G.theta * 91.7 + k * 12.9898) * 43758.5453; return v - Math.floor(v); };
      const at = (x, h) => pt(wrap(G.theta + x / R), h);
      for (const [ex, dp, al] of [[20, 9, 0.16], [10, 5, 0.24]]) {
        const pts = [at(-W - ex, 0), at(W + ex, 0), at(W + ex * 0.5, -D * 0.55)];
        for (let i = top.length - 1; i >= 0; i--) { const T = top[i]; pts.push(pt(T.th, -T.dep - dp)); }
        pts.push(at(-W - ex * 0.5, -D * 0.55));
        g.fillStyle(0x000000, al).fillPoints(pts, true);
      }
      // outline (a hair wider and deeper), then the murk in layers, then the glossy surface
      { const pts = [], ex = 3 / R;                      // the hole in the ground: dark banks, level with the ground at the top
        pts.push(pt(wrap(top[0].th - ex), 0));
        for (const T of top) pts.push(pt(T.th, Math.max(0, T.y + 1)));
        pts.push(pt(wrap(top[top.length - 1].th + ex), 0));
        for (let i = top.length - 1; i >= 0; i--) { const T = top[i]; pts.push(pt(T.th, -T.dep - 2)); }
        g.fillStyle(PAL.edge, 1).fillPoints(pts, true); }
      // a DITHERED fade down into the murk (it was three flat bands): seven steps of colour, each boundary broken up with a
      // stipple of the lighter step, like the shading on the planets
      const KS = [0, 0.09, 0.2, 0.33, 0.48, 0.66, 0.84, 1];
      for (let j = KS.length - 2; j >= 0; j--) band(0, KS[j + 1], depthC((KS[j] + KS[j + 1]) / 2));
      { const stepW = Math.max(3, 4 / z);
        for (let j = 0; j < KS.length - 2; j++) {
          g.fillStyle(depthC((KS[j] + KS[j + 1]) / 2), 1);
          let odd = j % 2;
          for (let x = -W * 0.94; x < W * 0.94; x += stepW) {
            odd ^= 1; if (odd) continue;
            const e = x / W, dep = D * Math.sqrt(Math.max(0, 1 - Math.pow(Math.abs(e), 5)));
            const span = dep * (KS[j + 2] - KS[j + 1]), q = at(x, -dep * KS[j + 1] - Math.min(2.2, span * 0.45));
            g.fillRect(q.x, q.y, Math.max(1, Math.round(2 * z)), Math.max(1, Math.round(2 * z)));
          }
        } }
      // murky swirls drifting in the depths
      for (let k = 0; k < 4; k++) {
        const fx = ((k * 0.31 + t * 0.05 * (k % 2 ? 1 : -1) + G.theta) % 1 + 1) % 1, x = -W * 0.8 + fx * W * 1.6, e = x / W, dep = D * Math.sqrt(Math.max(0, 1 - e * e));
        const p = pt(wrap(G.theta + x / R), -dep * (0.55 + 0.15 * Math.sin(t + k)));
        g.fillStyle(PAL.mid, 0.8).fillRect(p.x - 3 * z, p.y, 6 * z, 2 * z);
      }
      // the glossy skin: a bright line riding the waves, with glints that slide along
      g.lineStyle(Math.max(1, 2 * z), PAL.gloss, 1).beginPath();
      top.forEach((T, i) => { const p = pt(T.th, T.y); if (i) g.lineTo(p.x, p.y); else g.moveTo(p.x, p.y); });
      g.strokePath();
      for (let k = 0; k < 3; k++) {
        const fx = ((t * 0.12 + k / 3 + G.theta) % 1 + 1) % 1, i = Math.round(fx * n), T = top[Math.min(n, Math.max(0, i))];
        const p = pt(T.th, T.y - 3);
        g.fillStyle(0xffffff, 0.8).fillRect(p.x - 2 * z, p.y, 4 * z, Math.max(1, z));
      }
      // ... the banks are RAGGED: clumps of the level's own ground hang over both edges of the pool (no two pits alike),
      // with a few blades standing up on the lip ...
      for (const sd of [-1, 1]) {
        for (let k = 0; k < 4; k++) {
          const q = (sd > 0 ? 10 : 0) + k, x = sd * (W * (1.02 - 0.075 * k) - rnd2(q) * 3), sz = (k === 0 ? 7 : 3.5) + rnd2(q + 20) * 4, up = 1.5 + rnd2(q + 40) * 2.5, dn = 4 + rnd2(q + 60) * (k === 0 ? 9 : 5);
          const body = [at(x - sz, 0), at(x - sz * 0.5, up), at(x + sz * 0.4, up * 0.7), at(x + sz, 0), at(x + sz * 0.7, -dn * 0.7), at(x, -dn), at(x - sz * 0.7, -dn * 0.6)];
          g.fillStyle(GR[0], 1).fillPoints(body, true);
          g.fillStyle(GR[1], 1).fillPoints([at(x - sz, 0), at(x - sz * 0.5, up), at(x + sz * 0.4, up * 0.7), at(x + sz, 0), at(x + sz * 0.5, -dn * 0.3), at(x - sz * 0.5, -dn * 0.3)], true);
          const a0 = at(x - sz * 0.5, up), a1 = at(x + sz * 0.4, up * 0.7); g.lineStyle(Math.max(1, 1.5 * z), GR[2], 1).lineBetween(a0.x, a0.y, a1.x, a1.y);
        }
        for (let k = 0; k < 3; k++) { const q = (sd > 0 ? 100 : 80) + k, x = sd * (W + 1 + k * 4 + rnd2(q) * 3), hh = 4 + rnd2(q + 5) * 5, b0 = at(x - 1.5, 0), b1 = at(x + 1.5, 0), tp = at(x + sd * 1.5, hh); g.fillStyle(GR[k % 2 + 1], 1).fillTriangle(b0.x, b0.y, b1.x, b1.y, tp.x, tp.y); }
      }
      // ... it LIGHTS the ground round it (a soft pulsing wash of its own colour over the banks, a faint shaft above) ...
      if (gl && Settings.lights) {
        const pu = 0.75 + 0.25 * Math.sin(t * 2.1 + G.theta * 5), GC = this.def.goopGlow || PAL.top;
        for (const [ex, up, dn, al] of [[34, 5, 12, 0.07], [18, 9, 18, 0.1], [6, 14, 6, 0.1]]) {
          const pts = []; for (let i = 0; i <= 10; i++) pts.push(at(-W - ex + (2 * W + 2 * ex) * i / 10, up * Math.sin(i / 10 * Math.PI)));
          for (let i = 10; i >= 0; i--) pts.push(at(-W - ex + (2 * W + 2 * ex) * i / 10, -dn * Math.sin(i / 10 * Math.PI)));
          gl.fillStyle(GC, al * pu).fillPoints(pts, true);
        }
        gl.fillStyle(GC, 0.045 * pu).fillPoints([at(-W * 0.8, 0), at(W * 0.8, 0), at(W * 1.1, 46), at(-W * 1.1, 46)], true);
      }
      // ... and goo has slopped over the rim and is running down the outside
      for (let k = 0; k < 4; k++) {
        const sd = k % 2 ? 1 : -1, x = sd * (W + 5 + rnd2(200 + k) * 12), len = 5 + rnd2(210 + k) * 11 + Math.sin(t * 1.3 + k * 2) * 1.5;
        const a0 = at(x, 1), a1 = at(x, -len), sl = at(x - sd * 3, 1.5);
        g.fillStyle(PAL.top, 1).fillEllipse((a0.x + sl.x) / 2, (a0.y + sl.y) / 2, 9 * z, 3 * z);
        g.lineStyle(Math.max(2, 2.2 * z), PAL.mid, 1).lineBetween(a0.x, a0.y, a1.x, a1.y);
        g.fillStyle(PAL.top, 1).fillCircle(a1.x, a1.y, 1.8 * z); g.fillStyle(PAL.gloss, 1).fillRect(a1.x - z, a1.y - z, Math.max(1, z), Math.max(1, z));
      }
    }
  },
  // tongues + throat sacs (drawn along the curve of the planet)
  drawTongues() {
    if (!this.tongueG) { this.tongueG = this.add.graphics().setDepth(4.9);   // BEHIND the rats: the tongue comes out of the open mouth
      this.eyeG = this.add.graphics().setDepth(4.95).setBlendMode(Phaser.BlendModes.ADD); }   // (eye glow sits behind the rat, so it haloes round the eye)
    const g = this.tongueG; g.clear(); this.eyeG.clear();
    for (const e of this.enemies) {
      if (e.kind !== 'frog' || e.hp <= 0) continue;
      const mouthH = e.low ? 14 : 32;
      if ((e.state === 'lash' || e.state === 'grab') && e.tongue > 2) {
        // a fat, wet, elastic tongue: thick at the mouth, tapering to a sticky blob, rippling as it shoots out and
        // sagging under its own weight; taut and trembling while it reels Chris in. Drool drips off it.
        const grab = e.state === 'grab', n = Math.max(4, Math.ceil(e.tongue / 9)), pts = [], z = this.zoom;
        const out = grab ? 1 : Math.min(1, e.tongueT / 0.16), slack = grab ? 0 : 1 - out;
        const ks = e.spr.bsx || 1, mx = 24 * ks * (e.spr.sqx || 1), mh = (e.low ? 8 : 12) * ks * (e.spr.sqy || 1);   // starts inside the open mouth
        const L0 = Math.max(mx + 2, e.tongue);
        for (let k = 0; k <= n; k++) {
          const u = k / n, a = wrap(e.theta + e.lashDir * (mx + (L0 - mx) * u) / R);
          const ripple = Math.sin(u * 7 - this.t * 26) * (grab ? 1.2 : 4 * (1 - u * 0.5)) * (grab ? 1 : 0.4 + slack) * Math.min(1, u * 4);
          const sag = Math.sin(u * Math.PI) * (grab ? 2 : 6 + 10 * slack);
          const hh = mh + (mouthH - mh) * Math.min(1, u * 3);                       // rises from the mouth to strike height
          pts.push(this.screenPos(a, hh + ripple - sag));
        }
        if (grab) pts[n] = this.screenPos(this.pl.theta, this.pl.h + (this.pl.duck ? 10 : 22));
        for (const [extra, col] of [[3, 0x1a1020], [0, 0xff5a8a], [-2.6, 0xffa0bc]]) {      // outline, flesh, wet shine (tapering)
          for (let k = 0; k < n; k++) {
            const w = Math.max(1, ((7.5 - 4 * k / n) + extra) * z);
            g.lineStyle(w, col, 1).lineBetween(pts[k].x, pts[k].y - (extra < 0 ? 1.5 * z : 0), pts[k + 1].x, pts[k + 1].y - (extra < 0 ? 1.5 * z : 0));
          }
        }
        const t = pts[n]; g.fillStyle(0x1a1020, 1).fillCircle(t.x, t.y, 7 * z); g.fillStyle(0xff3a6a, 1).fillCircle(t.x, t.y, 5.5 * z); g.fillStyle(0xffc0d4, 1).fillCircle(t.x - 1.5 * z, t.y - 2 * z, 1.6 * z);
        if (Math.random() < 0.35) {                                // drool dripping off the tongue
          const k = 1 + Math.floor(Math.random() * (n - 1)), a = wrap(e.theta + e.lashDir * (12 + (e.tongue - 12) * k / n) / R);
          const im = this.add.image(0, 0, 'goopbub').setDepth(5.6).setTint(0xb8ffe0); im.bsx = im.bsy = rnd(0.35, 0.6);
          this.parts.push({ theta: a, h: mouthH - 3, vt: 0, vh: -rnd(20, 60), life: 0.5, spr: im });
        }
      }
      // the big yellow eye glows (brighter while it's attacking)
      if (e.spr.visible) {
        const k = e.spr.bsx || 1, sgn = e.spr.flipX ? -1 : 1, ox = 15 * k * (e.spr.sqx || 1) * sgn, oh = 27 * k * (e.spr.sqy || 1);
        const p = this.screenPos(wrap(e.theta + ox / (R + e.h)), e.h + oh), hot = (e.state === 'tell' || e.state === 'lash' || e.state === 'grab') ? 1 : 0;
        const r = (10 + 1.5 * Math.sin(this.t * 6 + e.seed) + hot * 3) * this.zoom * k;
        this.eyeG.fillStyle(0xc8a020, 0.25 + hot * 0.2).fillCircle(p.x, p.y, r * 1.4); this.eyeG.fillStyle(0xffe23a, 0.3 + hot * 0.25).fillCircle(p.x, p.y, r);
      }
    }
  },
  // SAVED FOR LATER: the telekinesis ray (was on the L2 rat-frogs). An enemy stops, flashes purple, then streams
  // 10 psychic orbs along one big lobbed arc that lands where Chris will be. Call psyRayStart(e) from any enemy's AI,
  // then psyRayUpdate(e, dt) every frame while e.psy is set (returns true when finished).
  psyRayStart(e, toP) {
    const P = this.pl, air = 1.25, g = 430, dx = toP * R + (P.vx || 0) * air * 0.4;
    e.psy = { t: 0.55, n: 10, gap: 0, vt: Math.max(-360, Math.min(360, dx / air)), vh: 0.5 * g * air + (P.h + 20 - (e.h + e.ch + 8)) / air, g };
    Sound.sfx('psy');
  },
  psyRayUpdate(e, dt) {
    const S = e.psy; if (!S) return true;
    S.t -= dt; e.spr.setTint(Math.floor(e.t * 16) % 2 ? 0xd890ff : 0xffffff);
    if (S.t <= 0 && S.n > 0) { S.gap -= dt; if (S.gap <= 0) { S.gap = 0.045; S.n--; const b = this.addEBullet('psyorb', e.theta, e.h + e.ch + 8, S.vt, S.vh, 8, 2.6); b.grav = S.g * Settings.dk.shot * Settings.dk.shot; b.spinV = 8; } }
    if (S.n <= 0) { e.psy = null; e.spr.clearTint(); return true; }
    return false;
  },
  goopSplash(theta) {
    for (let k = 0; k < 7; k++) {
      const im = this.add.image(0, 0, this.def.goopBub || 'goopbub').setDepth(7.7); im.bsx = im.bsy = rnd(0.8, 1.5);
      this.parts.push({ theta, h: 6, vt: rnd(-120, 120), vh: rnd(150, 300), life: rnd(0.35, 0.6), spr: im });
    }
  },
  drawBaronCracks(e, st) {                                     // mouldy fissures across his head (points from his centre, y down)
    const CR = [[[-40, -30], [-30, -20], [-34, -8]], [[30, -34], [38, -22], [32, -12]], [[-6, -46], [0, -38], [-8, -30]]];
    if (st >= 3) CR.push([[-48, 8], [-38, 16], [-42, 30]], [[46, 4], [38, 14], [44, 28]], [[18, -46], [24, -36], [16, -26]]);
    const k = e.spr.bsx || 1;
    this.drawBossCracks(e, st, CR, (ox, oy) => ({ theta: wrap(e.theta + ox * k / (R + e.h)), h: e.h - oy * k }), [0x7dff8a, 0x3aff5a]);
  },
};
