// =====================================================================================================================
//  deaths.js - GORY, FUNNY DEATHS (v3.247)
//  ------------------------------------------------------------------------------------------------------------------
//  Every rat used to die the same way: a white flash and a spin off screen. Now each kind gets its own cartoon death,
//  built from the rat's OWN pixels (its frame is cut into chunks that fly apart), plus a kit of grisly bits: eyeballs
//  trailing their nerves, bones, teeth, a floppy tongue, and goo that splats and lies on the ground for a moment.
//  Planet by planet - so far:
//    mouse  (space-mouse)   POP: swells up, shaking... and bursts. Chunks, eyeballs and red goo everywhere.
//    flyer  (jetpack rat)   CRASH: the jetpack conks out, he spirals down trailing smoke with a falling whistle,
//                           and goes up in a ball of fire when he hits the ground. Goggles fly off.
//    golem  (Gouda-Golem)   CRUMBLE: cracks into cheese cubes that tumble, sit there, then melt into puddles.
//                           His eyes roll away, his teeth scatter, his tongue flops out.
//  Hook: reapEnemies (main.js) asks dzKill(e) first; true means the death is handled here (no old tumble).
//  The bits are ordinary entries in this.parts, with three extra hooks the particle loop calls:
//    p.fn(p, dt) every frame, p.land(p) when it reaches the ground, p.end(p) when it expires.
// =====================================================================================================================
const DZ_MAXPARTS = 240;                       // over this many particles: fewer gory bits (busy screens stay smooth)
const DZ_RED = 0xd8283a, DZ_CHEESE = 0xffc040;

const DeathMixin = {
  dzArt() {
    if (this.textures.exists('dz_eye3')) return;
    const WH = [0xffffff, 0xeee4dc, 0xbcaca4], VEIN = 0xe0302a, PUP = 0x1a1020, NERVE = [0xff8a9a, 0xd04a5e, 0x8a2236];
    for (const r of [3, 4, 6, 8]) {            // an eyeball (radius r) with its optic nerve dangling out the back
      const w = r * 3 + 5, h = r * 2 + 4, cx = w - r - 2, cy = r + 1;
      pixSprite(this, 'dz_eye' + r, w, h, a => {
        a.line([[cx - r + 1, cy], [cx - r - 2, cy + 1], [Math.round(cx - r * 1.7), cy + 2], [2, cy + 1]], NERVE[1], r >= 6 ? 2 : 1);
        if (r >= 6) a.line([[cx - r, cy - 1], [cx - r - 3, cy]], NERVE[0]);
        a.ell(cx, cy, r, r, WH);
        if (r >= 4) { a.line([[cx - r + 1, cy - 1], [cx - 2, cy]], VEIN); a.line([[cx - 1, cy + r - 1], [cx, cy + 2]], VEIN); if (r >= 6) a.line([[cx + 1, cy - r + 1], [cx + 2, cy - 2]], VEIN); }
        const pr = Math.max(1, Math.round(r * 0.4)), px = cx + Math.round(r * 0.35);
        a.ell(px, cy, pr, pr, PUP); a.px(px - 1, cy - 1, 0xffffff);
      });
      this.textures.get('dz_eye' + r).dzO = [(cx + 0.5) / w, (cy + 0.5) / h];
    }
    const G = [0xffffff, 0xc4c4c4, 0x7c7c7c];  // goo is drawn grey and tinted (blood, cheese, oil...)
    pixSprite(this, 'dz_goo1', 3, 3, a => { a.rect(0, 1, 2, 1, G[1]); a.rect(1, 0, 1, 2, G[1]); a.px(1, 1, G[0]); });
    pixSprite(this, 'dz_goo2', 5, 5, a => { a.ell(2, 2, 2, 2, G); a.px(1, 1, G[0]); });
    pixSprite(this, 'dz_goo3', 8, 7, a => { a.ell(4, 3, 3, 3, G); a.ell(2, 5, 1, 1, G[1]); a.px(3, 2, G[0]); a.px(4, 2, G[0]); });
    pixSprite(this, 'dz_pud', 17, 5, a => {    // a splat lying on the ground
      a.ell(8, 3, 7, 2, G[1]); a.ell(3, 3, 2, 1, G[1]); a.ell(14, 4, 2, 1, G[1]); a.rect(5, 2, 11, 2, G[0]); a.px(1, 4, G[2]); a.px(16, 3, G[2]);
    });
    pixSprite(this, 'dz_pud_s', 9, 4, a => { a.ell(4, 2, 4, 1, G[1]); a.rect(3, 1, 5, 1, G[0]); a.px(0, 3, G[2]); });
    pixSprite(this, 'dz_bone', 11, 5, a => {
      const B = [0xfff8ec, 0xe0d4bc, 0xa89880];
      a.rect(2, 2, 8, 2, B[1]); a.rect(2, 1, 8, 1, B[0]);
      for (const x of [1, 9]) { a.ell(x, 1, 1, 1, B); a.ell(x, 3, 1, 1, B); }
    });
    pixSprite(this, 'dz_tooth', 4, 5, a => { a.rect(0, 0, 3, 2, 0xfff4d0); a.rect(1, 3, 2, 4, 0xe8dcb0); a.px(0, 0, 0xffffff); });
    pixSprite(this, 'dz_tongue', 12, 7, a => {
      const T = [0xffb0c8, 0xf06a92, 0xa83460];
      a.ell(6, 3, 5, 2, T); a.ell(9, 4, 2, 2, T); a.line([[2, 3], [8, 3]], T[2]); a.px(4, 2, 0xffe0ea);
    });
    pixSprite(this, 'dz_goggles', 13, 6, a => {
      const BR = [0xffe08a, 0xd09a2a, 0x7a5210];
      a.line([[0, 3], [12, 3]], 0x3a2a20); a.ell(3, 3, 2, 2, BR); a.ell(9, 3, 2, 2, BR); a.px(3, 3, 0x9ad8ff); a.px(9, 3, 0x9ad8ff); a.px(2, 2, 0xffffff); a.px(8, 2, 0xffffff);
    });
    if (typeof Sound !== 'undefined' && Sound.addSfx) Sound.addSfx(DZ_SFX);
  },

  // a snapshot of how the rat looks right now: which texture and frame, where its origin sits, which way it faces,
  // how many world units one of its texture pixels covers, and its eyes (ENEMY.eyes) - the sprite is gone after this
  dzSnap(e) {
    const s = e.spr, fr = s.frame, wpp = Math.abs(s.scaleX) / (this.zoom || 1) || 1;
    return { e, key: s.texture.key, fr, ox: s.originX, oy: s.originY, fl: s.flipX ? -1 : 1, bsx: s.bsx || 1, bsy: s.bsy || 1, wpp,
      W: fr.cutWidth, H: fr.cutHeight, theta: e.theta, h: e.h, depth: s.depth, rot: s.rotation - angDiff(e.theta, this.viewT()),
      eyes: ((ENEMY[e.type] && ENEMY[e.type].eyes) || []).map(([x, y, r]) => ({ dx: (x - fr.cutWidth * s.originX) * (s.flipX ? -1 : 1) * wpp, dy: -(y - fr.cutHeight * s.originY) * wpp, r: r * wpp })),
      away: Math.sign(angDiff(e.theta, this.pl.theta)) || 1 };
  },
  // world point of a texture point of the snapshot (texture px from its top-left)
  dzAt(S, tx, ty) {
    const dx = (tx - S.W * S.ox) * S.fl * S.wpp, dy = -(ty - S.H * S.oy) * S.wpp;
    return { theta: wrap(S.theta + dx / (R + S.h)), h: S.h + dy, dx, dy };
  },
  dzRoom() { return this.parts.length < DZ_MAXPARTS; },
  dzPush(tex, frame, theta, h, o) {
    const im = this.add.image(0, 0, tex, frame).setDepth(o.depth || 5.3);
    if (o.tint !== undefined) im.setTint(o.tint);
    if (o.origin) im.setOrigin(o.origin[0], o.origin[1]); else { const t = this.textures.get(tex); if (t.dzO) im.setOrigin(t.dzO[0], t.dzO[1]); }
    if (o.flip) im.setFlipX(true);
    im.bsx = o.bsx || 1; im.bsy = o.bsy || o.bsx || 1;
    const p = Object.assign({ theta, h, vt: 0, vh: 0, life: 1, spr: im, rot: 0, rv: 0 }, o);
    delete p.tint; delete p.origin; delete p.flip; delete p.depth; delete p.bsx; delete p.bsy;
    this.parts.push(p); return p;
  },

  // cut the rat's frame into cols x rows chunks (its own pixels), and throw them out from the middle
  dzGibs(S, cols, rows, o) {
    o = o || {};
    const T = this.textures.get(S.key), fr = S.fr, cw = Math.ceil(S.W / cols), ch = Math.ceil(S.H / rows), out = [];
    for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
      const x0 = c * cw, y0 = r * ch, w = Math.min(cw, S.W - x0), h = Math.min(ch, S.H - y0);
      if (w < 2 || h < 2) continue;
      const name = 'dz|' + fr.name + '|' + cols + 'x' + rows + '|' + c + ',' + r;
      if (!T.has(name)) T.add(name, fr.sourceIndex, fr.cutX + x0, fr.cutY + y0, w, h);
      if (!this.dzOpaque(T.get(name))) continue;        // an empty corner of the frame: nothing to throw
      const at = this.dzAt(S, x0 + w / 2, y0 + h / 2);
      const nx = at.dx / Math.max(8, S.W * S.wpp * 0.5), ny = at.dy / Math.max(8, S.H * S.wpp * 0.5);
      const sp = o.spd || 1;
      const p = this.dzPush(S.key, name, at.theta, at.h, { depth: S.depth, flip: S.fl < 0, bsx: S.bsx, bsy: S.bsy,
        vt: (nx * rnd(150, 260) + S.away * rnd(20, 90)) * sp, vh: (rnd(180, 330) + ny * 120) * sp * (o.up || 1),
        life: o.life || rnd(1.6, 2.2), fade: 0.5, rot: S.rot, rv: rnd(-14, 14) * sp,
        land: o.land || this.dzBounce, fn: o.trail ? this.dzTrail : null, trailTint: o.trail, trailT: rnd(0, 0.05) });
      out.push(p);
    }
    return out;
  },
  dzOpaque(fr) {                                 // does this chunk have any pixels in it? (cached on the frame)
    if (fr.dzOp !== undefined) return fr.dzOp;
    try {
      const img = fr.source.image, c = document.createElement('canvas'); c.width = fr.cutWidth; c.height = fr.cutHeight;
      const g = c.getContext('2d'); g.drawImage(img, fr.cutX, fr.cutY, fr.cutWidth, fr.cutHeight, 0, 0, fr.cutWidth, fr.cutHeight);
      const d = g.getImageData(0, 0, c.width, c.height).data; let n = 0;
      for (let i = 3; i < d.length; i += 4) if (d[i] > 128) n++;
      fr.dzOp = n >= 4;
    } catch (err) { fr.dzOp = true; }
    return fr.dzOp;
  },
  // goo spraying out of a point: it flies, lands and lies there as a splat for a moment
  dzGoo(theta, h, n, tint, spd, up) {
    spd = spd || 1;
    for (let k = 0; k < n && this.dzRoom(); k++) {
      const big = Math.random();
      this.dzPush(big < 0.25 ? 'dz_goo3' : big < 0.6 ? 'dz_goo2' : 'dz_goo1', undefined, theta, h, { tint, depth: 5.35,
        vt: rnd(-230, 230) * spd, vh: rnd(120, 380) * spd * (up || 1), life: 2.5, fade: 0.4, rot: rnd(0, TAU), rv: rnd(-6, 6), land: this.dzSplat });
    }
  },
  dzEyes(S, o) {                                 // its eyes pop out, trailing their nerves, and roll away
    o = o || {};
    const list = S.eyes.length ? S.eyes : [{ dx: S.fl * S.W * S.wpp * 0.25, dy: S.H * S.wpp * 0.3, r: 3 }];
    for (const E of list) {
      const r = E.r >= 7 ? 8 : E.r >= 5 ? 6 : E.r >= 3.6 ? 4 : 3;
      const dir = S.fl * (Math.random() < 0.7 ? 1 : -1);
      this.dzPush('dz_eye' + r, undefined, wrap(S.theta + E.dx / (R + S.h)), S.h + E.dy, { depth: S.depth + 0.05, flip: dir < 0,
        vt: dir * rnd(60, 180) * (o.spd || 1) + S.away * 40, vh: rnd(300, 470) * (o.up || 1), life: rnd(2.4, 3), fade: 0.5, rv: dir * rnd(6, 12), land: this.dzBounce, roll: true });
    }
  },
  dzBits(theta, h, tex, n, o) {                  // bones, teeth: tossed out, bounce, lie there
    o = o || {};
    for (let k = 0; k < n && this.dzRoom(); k++) this.dzPush(tex, undefined, theta, h, { depth: 5.32, tint: o.tint, flip: Math.random() < 0.5,
      vt: rnd(-200, 200) * (o.spd || 1), vh: rnd(220, 420) * (o.up || 1), life: rnd(1.8, 2.4), fade: 0.5, rot: rnd(0, TAU), rv: rnd(-16, 16), land: this.dzBounce });
  },

  // ---- landing behaviours (called with this = the scene)
  dzBounce(p) {                                  // bounce, roll a bit, lie still
    p.h = 0;
    if (p.vh < -150) { p.vh = -p.vh * 0.42; p.vt *= 0.6; p.rv *= 0.6; if (p.roll) p.rv = p.vt * 0.06; }
    else { p.vh = 0; p.noGrav = true; p.vt = p.roll ? p.vt * 0.5 : 0; p.rv = p.roll ? p.vt * 0.08 : 0; p.fn = p.roll ? this.dzRollStop : p.melt ? this.dzMelt : null; p.land = null; if (!p.roll && !p.melt) p.rot = Math.round(p.rot / Math.PI) * Math.PI; }
  },
  dzSplat(p) {                                   // goo hits the ground: a splat that lies there and fades
    p.spr.setTexture(Math.random() < 0.6 ? 'dz_pud' : 'dz_pud_s').setOrigin(0.5, 1).setDepth(4.65);
    p.h = 0.5; p.vh = p.vt = p.rv = p.rot = 0; p.noGrav = true; p.land = null; p.fn = null; p.life = rnd(1.6, 2.6); p.fade = 0.9;
  },
  dzRollStop(p, dt) { p.vt *= Math.exp(-4 * dt); p.rv = p.vt * 0.08; },
  dzMelt(p, dt) {                                // a cheese cube lying there sags and melts into a puddle
    if (p.life > 1.1) return;
    if (!p.melting) { p.melting = 1; p.spr.setOrigin(0.5, 1); p.rot = 0; p.h = 0; p.spr.setTint(0xfff0c0); }
    p.spr.bsy = Math.max(0.18, p.spr.bsy - dt * 0.75); p.spr.bsx += dt * 0.35;
  },
  dzTrail(p, dt) {                               // a chunk in the air dribbles goo behind it
    if (p.h < 2 || (p.trailT -= dt) > 0) return;
    p.trailT = 0.06;
    if (!this.dzRoom()) return;
    this.dzPush('dz_goo1', undefined, p.theta, p.h, { tint: p.trailTint, depth: 5.3, vt: p.vt * 0.2, vh: rnd(-40, 30), life: 1.5, fade: 0.3, land: this.dzSplat });
  },

  // ================================================================= the deaths themselves
  dzKill(e) {
    const fn = DZ_DEATH[e.type];
    if (!fn || !e.spr || !e.spr.frame || !this.textures.exists('dz_eye3')) return false;
    try { fn.call(this, this.dzSnap(e)); return true; } catch (err) { console.warn('dzKill', e.type, err); return false; }
  },

  // MOUSE: swells up, shaking... and POPS
  dzMouse(S) {
    const p = this.dzPush(S.key, S.fr.name, S.theta, S.h, { origin: [S.ox, S.oy], flip: S.fl < 0, depth: S.depth, bsx: S.bsx, bsy: S.bsy,
      noGrav: true, life: 0.16, fade: 0, rot: S.rot });
    p.spr.setTintFill(0xffffff);
    p.fn = function (q, dt) { q.spr.bsx *= 1 + 3.4 * dt; q.spr.bsy *= 1 + 2.4 * dt; q.rot = S.rot + Math.sin(q.life * 90) * 0.08;
      if (q.life < 0.11 && !q.red) { q.red = 1; q.spr.clearTint().setTint(0xff9090); } };
    p.end = () => {
      Sound.sfx('dzPop');
      const c = this.dzAt(S, S.W / 2, S.H / 2);
      this.dzGibs(S, 3, 2, { trail: DZ_RED, spd: 0.8 });
      this.dzEyes(S);
      this.dzGoo(c.theta, c.h, 11, DZ_RED);
      if (Math.random() < 0.6) this.dzBits(c.theta, c.h, 'dz_bone', 1);
      this.bang(c.theta, c.h, 10);
    };
  },

  // FLYER: the jetpack conks out - he spins down trailing smoke and fire, whistling... BOOM
  dzFlyer(S) {
    Sound.sfx('dzFall');
    const p = this.dzPush(S.key, S.fr.name, S.theta, S.h, { origin: [S.ox, S.oy], flip: S.fl < 0, depth: S.depth, bsx: S.bsx, bsy: S.bsy,
      vt: S.away * rnd(70, 120), vh: rnd(150, 230), life: 4, fade: 0, rot: S.rot, rv: S.away * rnd(11, 15), smokeT: 0 });
    p.spr.setTint(0xffd0c0);
    p.fn = function (q, dt) {
      q.vt *= Math.exp(-0.6 * dt);
      if ((q.smokeT -= dt) > 0) return; q.smokeT = 0.045;
      if (this.parts.length > DZ_MAXPARTS) return;
      const sm = this.add.image(0, 0, 'puff').setDepth(S.depth - 0.05).setTint(0x40342e).setAlpha(0.6); sm.bsx = sm.bsy = rnd(0.2, 0.32);
      this.parts.push({ theta: q.theta, h: q.h, vt: rnd(-20, 20), vh: rnd(10, 40), life: rnd(0.5, 0.8), noGrav: true, grow: 1, spr: sm });
      if (Math.random() < 0.5) this.parts.push({ theta: q.theta, h: q.h, vt: rnd(-40, 40), vh: rnd(-40, 30), life: 0.25, noGrav: true, spr: this.add.image(0, 0, 'flame').setDepth(S.depth + 0.02) });
    };
    // his goggles come off on the way down
    this.dzPush('dz_goggles', undefined, S.theta, S.h + 6, { depth: S.depth + 0.04, vt: -S.away * rnd(60, 120), vh: rnd(260, 360), life: 2.6, fade: 0.5, rv: rnd(-10, 10), land: this.dzBounce });
    p.land = function (q) {
      q.life = 0; q.h = 0;
      const S2 = Object.assign({}, S, { theta: q.theta, h: 4, rot: 0, away: Math.sign(q.vt) || 1 });
      Sound.sfx('dzCrash');
      this.dzGibs(S2, 3, 2, { trail: 0x8a2020, up: 1.2 });
      this.dzEyes(S2, { up: 1.1 });
      this.dzGoo(q.theta, 6, 8, DZ_RED, 1, 1.1);
      this.dzBits(q.theta, 6, 'dz_bone', 2);
      this.burst(q.theta, 8, 'flame', 10, 1); this.burst(q.theta, 8, 'spark', 6, 1);
      this.bang(q.theta, 10, 18); this.addLight(q.theta, 14, 90, 0xff9040, 0.9, 0.35);
      this.cameras.main.shake(90, 0.004);
    };
  },

  // GOUDA-GOLEM: cracks into cubes of cheese - they tumble, sit there, then melt. Eyes roll off, teeth everywhere.
  dzGolem(S) {
    Sound.sfx('dzCrunch');
    for (const g of this.dzGibs(S, 4, 4, { spd: 0.4, up: 0.6, life: rnd(2.6, 3.2), trail: null })) g.melt = true;
    this.dzEyes(S, { spd: 1.3, up: 0.9 });
    const m = this.dzAt(S, S.W * 0.5, S.H * 0.68);
    this.dzBits(m.theta, m.h, 'dz_tooth', 5, { spd: 0.9 });
    this.dzPush('dz_tongue', undefined, m.theta, m.h, { depth: S.depth + 0.04, flip: S.fl < 0, vt: S.fl * rnd(40, 90), vh: rnd(200, 280), life: 2.6, fade: 0.5, rot: 0, rv: S.fl * rnd(3, 6), land: this.dzBounce });
    this.dzGoo(m.theta, m.h, 12, DZ_CHEESE, 0.9);
    this.dzGoo(m.theta, m.h, 4, DZ_RED, 0.7);
  }
};
const DZ_DEATH = { mouse: DeathMixin.dzMouse, flyer: DeathMixin.dzFlyer, golem: DeathMixin.dzGolem };

// the deaths' own sounds (added to the chip SFX bank by audio.js's addSfx)
const DZ_SFX = {
  // a balloon squeak as it swells, then a wet POP
  dzPop: (A) => { const t = A.now(); A.tone({ type: 'square', f: 500, f2: 1300, dur: 0.12, vol: 0.09 }); A.noise({ ft: 'lowpass', f1: 2400, f2: 200, dur: 0.22, vol: 0.4, t: t + 0.13 }); A.tone({ type: 'sine', f: 900, f2: 160, dur: 0.12, vol: 0.22, t: t + 0.13 }); },
  // the cartoon falling whistle
  dzFall: (A) => { A.wobble({ type: 'square', f: 1500, f2: 420, dur: 0.75, vol: 0.06, rate: 7, depth: 30, lp: 2600 }); },
  // crash: a crunchy little boom
  dzCrash: (A) => { const t = A.now(); A.noise({ f1: 2200, f2: 100, dur: 0.5, vol: 0.45 }); A.tone({ type: 'sawtooth', f: 160, f2: 40, dur: 0.4, vol: 0.3 }); A.tone({ type: 'square', f: 300, f2: 120, dur: 0.06, vol: 0.12, t: t + 0.2 }); },
  // a block of cheese cracking up: crunch-crunch-crunch, then a soft wet slump
  dzCrunch: (A) => { const t = A.now(); for (let i = 0; i < 4; i++) A.noise({ ft: 'bandpass', f1: 1400 - i * 200, f2: 500, dur: 0.07, vol: 0.32, q: 1.5, t: t + i * 0.07 }); A.wobble({ type: 'sine', f: 200, f2: 60, dur: 0.4, vol: 0.22, rate: 18, depth: 30, lp: 700, t: t + 0.28 }); }
};
