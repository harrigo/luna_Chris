// =====================================================================================================================
//  factory.js - the welders, the claw drops, the cheese strings and the factory floor drawing.
//  (Moved out of main.js in v3.228 - Level1 methods, mixed in straight after the class.)
// =====================================================================================================================
const FactoryMixin = {
  // WELDER RAT (L3). Learnable rules:
  //  * it carries a riveted riot shield on the side it's FACING: shots from the front plink off
  //  * it plods towards you, and is SLOW TO TURN (0.7s after you get behind it): jump over / go round and shoot its back
  //  * get close in front and it lowers its goggles (blue sparks, 0.5s) then BLASTS its blowtorch (0.7s): back off or jump it
  //  * stomping it works (it's not armoured on top); BASH knocks the shield aside
  welderAI(e, dt, toP, distP, fooled) {
    const P = this.pl, side = Math.sign(toP) || 1;
    if (e.face === undefined) { e.face = side; e.state = 'walk'; e.turnT = 0; e.torchCd = 1; }
    const grounded = e.h <= 0 && e.vh <= 0;
    e.torchCd -= dt;
    if (side !== e.face && !fooled) { e.turnT += dt; if (e.turnT > 0.45 && e.state === 'walk') { e.face = side; e.turnT = 0; Sound.sfx('clunk'); e.spr.hsq = 1; } }
    else e.turnT = 0;
    e.dir = e.face;
    if (e.state === 'walk') {
      if (grounded && distP > 46) e.theta = wrap(e.theta + e.face * 82 / R * dt);
      if (!fooled && side === e.face && distP < 100 && e.torchCd <= 0 && Math.abs(P.h) < 60) { e.state = 'tell'; e.tT = 0.5; Sound.sfx('charge'); }
    } else if (e.state === 'tell') {                 // goggles down, sparks
      e.tT -= dt; if (Math.random() < dt * 30) this.burst(wrap(e.theta - e.face * 18 / R), 16, 'spark', 1, 0.4);
      e.spr.setTint(Math.floor(e.t * 16) % 2 ? 0x9ad8ff : 0xffffff);
      if (e.tT <= 0) { e.state = 'flame'; e.tT = 0.7; e.spr.clearTint(); Sound.sfx('hiss'); }
    } else if (e.state === 'flame') {
      e.tT -= dt;
      const ahead = angDiff(P.theta, e.theta) * R * e.face;
      if (ahead > 0 && ahead < 90 && P.h < 40 && P.invuln <= 0 && this.state === 'play') this.hurt();
      if (Math.random() < dt * 40) { const im = this.add.image(0, 0, 'flame').setDepth(7.5); this.parts.push({ theta: wrap(e.theta + e.face * rnd(18, 75) / R), h: rnd(6, 30), vt: e.face * rnd(60, 140), vh: rnd(20, 90), life: rnd(0.2, 0.35), spr: im }); }
      if (e.tT <= 0) { e.state = 'walk'; e.torchCd = 1.3; }
    }
    e.vh -= this.gAt(e.theta) * dt; e.h += e.vh * dt; if (e.h <= 0) { e.h = 0; if (e.vh < 0) e.vh = 0; }
  },
  // L3: the Claw drops cheese blocks. A target marker (pulsing ring + line from the sky) warns where; then it slams down
  // (crush!) and stays as a block you can stand on or shoot apart (it might drop a cheese wedge).
  updateClawDrops(dt) {
    const d = this.def.clawDrops, P = this.pl; if (!d) return;
    this.blocks = this.blocks || []; this.clawT = (this.clawT === undefined ? 4 : this.clawT) - dt;
    const bossUp = this.enemies.some(e => e.type === 'boss');
    if (this.clawT <= 0 && this.blocks.filter(b => b.st !== 'gone').length < d.max) {
      this.clawT = rnd(d.every[0], d.every[1]) * (bossUp ? 1.3 : 1);
      this.blocks.push({ st: 'warn', t: 1.2, theta: wrap(P.theta + (P.vx || 0) / R * 0.6 + rnd(-0.18, 0.18)), h: 420, vh: 0, hp: 6, life: 12, spr: null });
      Sound.sfx('alarm');
    }
    for (let i = this.blocks.length - 1; i >= 0; i--) {
      const B = this.blocks[i];
      if (B.st === 'warn') { B.t -= dt; if (B.t <= 0) { B.st = 'fall'; B.vh = -500; B.spr = this.add.image(0, 0, 'cheeseblock').setOrigin(0.5, 1).setDepth(4); B.spr.bsx = B.spr.bsy = 1.3; Sound.sfx('whoosh'); } }
      else if (B.st === 'fall') {
        B.vh -= 1400 * dt; B.h += B.vh * dt;
        if (B.h <= 0) {
          B.h = 0; B.st = 'sit'; this.cameras.main.shake(160, 0.009); Sound.sfx('clunk'); buzz(30);
          this.burst(B.theta, 6, 'crumb', 16, 1.1); this.bang(B.theta, 10, 24);
          if (Math.abs(angDiff(P.theta, B.theta)) * R < 30 && P.h < 44 && P.invuln <= 0) { this.hurt(true); P.vh = 300; }
          for (const e of this.enemies) if (e.type !== 'boss' && e.h < 40 && Math.abs(angDiff(e.theta, B.theta)) * R < 28) e.hp = 0;   // squashes rats too
          B.ledge = { theta: B.theta, half: 22 / R, h: 44 }; this.dynLedges.push(B.ledge);
        }
      } else if (B.st === 'sit') {
        B.life -= dt;
        if (B.flash > 0) { B.flash -= dt; if (B.flash <= 0) B.spr.clearTint(); }
        if (B.life < 2) B.spr.setAlpha(Math.floor(B.life * 8) % 2 ? 0.5 : 1);
        if (B.hp <= 0 || B.life <= 0) {
          this.burst(B.theta, 20, 'crumb', 18, 1.2); Sound.sfx('kill');
          if (B.hp <= 0 && Math.random() < (Run.on ? 0.12 : 0.35)) this.pickups.push({ kind: 'heal', theta: B.theta, h: 30, vh: 160, life: 12, spr: this.add.image(0, 0, 'wedge').setDepth(6) });
          this.dynLedges.splice(this.dynLedges.indexOf(B.ledge), 1); B.spr.destroy(); this.blocks.splice(i, 1);
        }
      }
    }
  },
  blockHit(theta, h, dmg) {                                       // player shots chip away at the blocks
    for (const B of (this.blocks || [])) if (B.st === 'sit' && Math.abs(angDiff(theta, B.theta)) * R < 26 && h < 50) { B.hp -= dmg; B.spr.setTintFill(0xffffff); B.flash = 0.05; this.burst(theta, h, 'crumb', 3, 0.5); return true; }
    return false;
  },
  // claw-drop target markers + drone laser sights + welder flames
  drawFactory() {
    if (!this.facG) this.facG = this.add.graphics().setDepth(7.55);
    const g = this.facG, z = this.zoom; g.clear();
    for (const B of (this.blocks || [])) {
      if (B.st === 'warn' || B.st === 'fall') {
        const k = 1 - (B.st === 'warn' ? B.t / 1.2 : 1), s0 = this.screenPos(B.theta, 2), s1 = this.screenPos(B.theta, 420); if (!s0.vis) continue;
        const pulse = 0.5 + 0.5 * Math.sin(this.t * 18);
        g.lineStyle(2 * z, 0xff3030, 0.35 + 0.4 * pulse).lineBetween(s0.x, s0.y, s1.x, s1.y);
        g.lineStyle(3 * z, 0xff3030, 0.6 + 0.4 * pulse).strokeEllipse(s0.x, s0.y, (40 - 16 * k) * z, (12 - 4 * k) * z);
        g.fillStyle(0x000000, 0.25 + 0.3 * k).fillEllipse(s0.x, s0.y, 34 * z, 9 * z);
      }
      if (B.spr && B.st !== 'warn') this.place(B.spr, B.theta, B.h, 0);
    }
    for (const e of this.enemies) {
      if (e.kind === 'drone' && (e.state === 'aim' || e.state === 'tele')) {
        const a = this.screenPos(e.theta, e.h), b = this.screenPos(e.tx, e.ty); if (!a.vis) continue;
        const ex = b.x + (b.x - a.x) * 0.4, ey = b.y + (b.y - a.y) * 0.4, lock = e.state === 'tele';
        if (!lock || Math.floor(this.t * 14) % 2) {
          g.lineStyle((lock ? 3 : 1.5) * z, 0xff2a2a, lock ? 0.95 : 0.45 + 0.2 * Math.sin(this.t * 30)).lineBetween(a.x, a.y, ex, ey);
          g.fillStyle(0xff2a2a, lock ? 1 : 0.6).fillCircle(b.x, b.y, (lock ? 4 : 3) * z);
        }
      }
      if (e.kind === 'welder' && e.state === 'flame') {
        const n = 6;
        for (let k = 0; k < n; k++) {
          const u = (k + Math.random() * 0.5) / n, p0 = this.screenPos(wrap(e.theta + e.face * (16 + u * 82) / R), 14 + Math.sin(this.t * 40 + k) * 4 * u), r = (4 + u * 12) * z;
          g.fillStyle(u < 0.3 ? 0xffffff : (u < 0.6 ? 0xffd23f : 0xff6a1a), 0.85 - u * 0.4).fillCircle(p0.x, p0.y, r);
        }
      }
    }
  },
  // molten mozzarella strands holding Chris (thinner with every mash)
  drawCheeseStrings() {
    const P = this.pl; if (!P.cheese) { if (this.strG) this.strG.clear(); return; }
    if (!this.strG) this.strG = this.add.graphics().setDepth(7.65);
    const g = this.strG, z = this.zoom, th = Math.max(1, 3.4 - (P.mash || 0)) * z; g.clear();
    for (let k = 0; k < 5; k++) {
      const off = (k - 2) * 14, bh = 8 + (k % 3) * 7, a = this.screenPos(wrap(P.theta + off / R), 2), b = this.screenPos(P.theta, P.h + bh);
      const mx = (a.x + b.x) / 2 + Math.sin(this.t * 9 + k + P.cheese.ph) * 4 * z, my = (a.y + b.y) / 2 + 4 * z;
      g.lineStyle(th + 2 * z, 0x8a5a2a, 0.8).beginPath(); g.moveTo(a.x, a.y); g.lineTo(mx, my); g.lineTo(b.x, b.y); g.strokePath();
      g.lineStyle(th, 0xfff6e0, 1).beginPath(); g.moveTo(a.x, a.y); g.lineTo(mx, my); g.lineTo(b.x, b.y); g.strokePath();
    }
    if (P.cheese.burnT < 0.5 && Math.floor(this.t * 12) % 2) { const s = this.screenPos(P.theta, P.h + 20); g.fillStyle(0xff6a1a, 0.35).fillCircle(s.x, s.y, 26 * z); }   // about to burn
  },
};
