// =====================================================================================================================
//  bglife.js - LIFE IN THE DISTANCE
//  ------------------------------------------------------------------------------------------------------------------
//  The far hills (depth.js ridges) and the sky were empty scenery. Each planet now gets a sprinkle of distant life,
//  all on the parallax layers so it slides past slower than the ground as Chris runs:
//    WALKERS   little processions of rat silhouettes trudging along the top of the far hills - carrying cheese wedges,
//              lanterns or torches (the light glows), hopping in the swamp, see-through ghosts in the Brie-muda.
//    VISITORS  things that come across the sky every so often: rat cargo barges with a flickering engine and a smoke
//              trail, zeppelins, a ghost galleon; flocks of birds, gulls, bats, a buzzing cloud of stink-flies.
//    MOONS     little cheese moons turning slowly far out in the sky.
//    LIGHTS    searchlights sweeping up from the factory and city skylines; fireworks over the fondue party.
//    ASH       ash and embers drifting down over Mount Mozzarella.
//  Positions on the hills use the ridge's height profile (depth.js keeps it in scene.ridgeProf). Art is one pixel per
//  world unit like everything else. Particles (fireworks, ash, smoke) are skipped on low graphics.
// =====================================================================================================================
const BG_LIFE = {
  1: { walk: { carry: 'wedge', groups: 4 }, ships: ['bg_barge'], moons: 2 },
  2: { walk: { carry: 'lantern', glow: 0x9affc8, hop: true, groups: 4 }, flock: { k: 'fly', n: 16, col: 0x0e2418, w: 0.05 } },
  3: { walk: { carry: 'none', ghost: true, glow: 0x9affc8, groups: 4 }, ships: ['bg_ghost'] },
  4: { walk: { carry: 'torch', glow: 0xffa040, groups: 4 }, ships: ['bg_zep'], ash: true },
  5: { walk: { carry: 'lantern', glow: 0xffd070, groups: 3 }, ships: ['bg_barge', 'bg_barge'], search: { n: 3, col: 0xfff0b0 } },
  6: { walk: { carry: 'wedge', groups: 4 }, flock: { k: 'bird', n: 6, col: 0x3a1418, w: 0.07 }, moons: 1 },
  7: { flock: { k: 'gull', n: 7, col: 0xf4f8ff, w: 0.07 }, ships: ['bg_barge'] },
  8: { walk: { carry: 'lantern', glow: 0xffd070, groups: 4 }, flock: { k: 'bat', n: 9, col: 0x0c0a14, w: 0.09 } },
  9: { ships: ['bg_zep', 'bg_barge'], search: { n: 4, col: 0xfff0c0 } },
  5.5: { walk: { carry: 'lantern', glow: 0xff8ae0, groups: 4 }, fireworks: true },
};

// the rat, side on, facing right: 24 x 22. a = body, b = lit top edge, e = eye. Rows 0-10 are room for what he carries.
const BGL_RAT = [
  '........................', '........................', '........................', '........................', '........................',
  '........................', '........................', '........................', '........................',
  '...................bb...',
  '..................baab..',
  '..........bbbbbbbbaaab..',
  '.......bbbaaaaaaaaaaaab.',
  '.....bbaaaaaaaaaaaaaaeab',
  '....baaaaaaaaaaaaaaaaaab',
  '...baaaaaaaaaaaaaaaaaa..',
  'b..aaaaaaaaaaaaaaaaaa...',
  '.b.aaaaaaaaaaaaaaaaa....',
  '..baaaaaaaaaaaaaaaa.....',
  '...aaaaaaaaaaaaaaa......',
];
const BGL_LEGS = [['...aa...aa...aa...aa....', '..aa.....aa.aa.....aa...'], ['.....aa..aa...aa..aa....', '.....aa..aa...aa..aa....']];
const POLE = '.........a..............';
const BGL_CARRY = {
  wedge: ['', '', '', '', '........c...............', '........ccc.............', '........ccccc...........', '........cdcccc..........', '........cccccdc.........', '........ccdcccccc.......', '........cccccccccc......'],
  lantern: ['........aga.............', '........ggg.............', '........aga.............', POLE, POLE, POLE, POLE, POLE, POLE, POLE, POLE],
  torch: ['.........g..............', '........ggg.............', '........ggg.............', POLE, POLE, POLE, POLE, POLE, POLE, POLE, POLE],
  none: [],
};
// flock birds: frames of a flap (x = a pixel), drawn with Graphics
const BGL_BIRD = {
  bird: [['x.........x', '.xx.....xx.', '...xx.xx...', '.....x.....'], ['...........', 'xxxx...xxxx', '....xxx....', '.....x.....'], ['...........', '....xxx....', '.xxx...xxx.', 'x.........x']],
  gull: [['x.........x', '.x.......x.', '..xx...xx..', '....xxx....'], ['...........', 'xxx.....xxx', '...xxxxx...', '...........'], ['...........', '....xxx....', '..xx...xx..', '.x.......x.']],
  bat: [['x.........x', 'xx..x.x..xx', '.xxxxxxxxx.', '...xx.xx...'], ['....x.x....', '..xxxxxxx..', '.xx.....xx.', 'x.........x']],
};

function bglCol(c) { return (c[0] << 16) | (c[1] << 8) | c[2]; }
function bglArt(scene, key, rows, pal) {
  if (scene.textures.exists(key)) scene.textures.remove(key);
  const h = rows.length, w = rows[0].length, tex = scene.textures.createCanvas(key, w, h), ctx = tex.getContext(), img = ctx.createImageData(w, h), D = img.data;
  rows.forEach((row, y) => [...row].forEach((ch, x) => { const c = pal[ch]; if (c === undefined) return; const i = (y * w + x) * 4; D[i] = (c >> 16) & 255; D[i + 1] = (c >> 8) & 255; D[i + 2] = c & 255; D[i + 3] = 255; }));
  ctx.putImageData(img, 0, 0); tex.refresh(); tex.setFilter(Phaser.Textures.FilterMode.NEAREST);
}

function makeBgLifeTextures(scene, lid, cfg, rg) {
  if (cfg.walk) {                                                 // the walkers, in the far hill's own colours
    const C = rg.col, T = rg.top || C, W = cfg.walk;
    const body = bglCol(C.map(v => Math.round(v * 0.55))), rim = bglCol(T), glow = W.glow || 0xffe8a0;
    const carry = BGL_CARRY[W.carry || 'none'];
    for (let f = 0; f < 2; f++) {
      const rows = BGL_RAT.concat(BGL_LEGS[f]).map((r, y) => {
        const o = carry[y]; if (!o) return r;   // (laid over the rat)
        return [...r].map((ch, x) => o[x] !== '.' ? o[x] : ch).join('');
      });
      bglArt(scene, 'bgrat' + lid + '_' + f, rows, { a: body, b: rim, e: W.ghost || W.glow ? glow : rim, c: 0xf2c440, d: 0xc08a20, g: glow });
    }
  }
  const tone = (a, b, c) => [a, b, c];
  if (!scene.textures.exists('bg_barge')) pixSprite(scene, 'bg_barge', 34, 16, a => {      // a rat cargo barge hauling a crate of cheese
    a.ell(17, 10, 14, 4.5, tone(0x9aa0b4, 0x5a6074, 0x2e3244));
    a.rect(8, 3, 19, 7, 0x7a5030); a.rect(9, 4, 18, 6, 0xf2c440); a.rect(9, 4, 18, 4, 0xffe07a); a.px(12, 5, 0xc08a20); a.px(16, 6, 0xc08a20);
    a.ell(25, 7, 4, 3, tone(0xcff4ff, 0x6ab0e0, 0x2a5a8a)); a.px(26, 6, 0xffffff);
    a.rect(1, 8, 4, 12, 0x3a3e50); a.rect(0, 9, 1, 11, 0x24283a);
    for (const x of [10, 15, 20]) a.px(x, 11, 0xffd86a);
  });
  if (!scene.textures.exists('bg_zep')) pixSprite(scene, 'bg_zep', 40, 20, a => {          // the rats' zeppelin: striped envelope, gondola, fins
    a.ell(21, 8, 17, 6.5, tone(0xe8645a, 0xb03a3a, 0x6a1a24));
    for (const x of [13, 21, 29]) a.rect(x, 2, x + 1, 14, 0xf4e2b0);
    a.poly([[3, 4], [8, 7], [8, 9], [3, 12]], tone(0xb03a3a, 0x8a2a2a, 0x5a1420));
    a.rect(16, 15, 26, 18, 0x5a3a2a); a.rect(17, 16, 25, 16, 0xffd86a); a.px(19, 16, 0x3a2418); a.px(23, 16, 0x3a2418);
    a.line([[18, 14], [17, 15]], 0x3a2418); a.line([[24, 14], [25, 15]], 0x3a2418);
  });
  if (!scene.textures.exists('bg_ghost')) pixSprite(scene, 'bg_ghost', 34, 30, a => {      // a ghost galleon, tattered sails
    const P = tone(0xdcfff0, 0x9ae0d0, 0x4a8a90);
    a.poly([[2, 20], [32, 20], [28, 27], [6, 27]], P);
    a.rect(16, 2, 16, 20, 0x4a8a90); a.rect(8, 7, 8, 20, 0x4a8a90); a.rect(25, 9, 25, 20, 0x4a8a90);
    a.poly([[10, 4], [22, 4], [21, 15], [11, 15]], P); a.px(14, 9, -1); a.px(18, 12, -1); a.px(15, 13, -1);
    a.poly([[4, 9], [12, 9], [11, 17], [5, 17]], P); a.poly([[22, 11], [30, 11], [29, 18], [23, 18]], P); a.px(26, 14, -1);
    a.rect(16, 0, 19, 2, 0x9ae0d0); for (const x of [8, 13, 18, 23]) a.px(x, 23, 0x2a5a60);
  });
  if (cfg.moons && !scene.textures.exists('bg_moon')) pixSprite(scene, 'bg_moon', 40, 40, a => {   // a little cheese moon
    a.ell(20, 20, 18, 18, tone(0xffe07a, 0xe8b440, 0xa8701e));
    for (const [x, y, r] of [[13, 13, 4], [25, 11, 2.5], [27, 24, 5], [14, 27, 3], [20, 19, 2]]) a.ell(x, y, r, r, tone(0x8a5a18, 0xb07a24, 0xd8a03a));
  });
}

const BgLifeMixin = {
  bgLifeInit() {
    const cfg = BG_LIFE[this.levelId], F = this.depthFx;
    if (!cfg || this.camp || !F || !this.ridgeProf) return null;
    const rcfg = this.def.depth.ridges || [];
    let ri = -1; rcfg.forEach((r, i) => { if (ri < 0 || (r.k || 0.6) >= (rcfg[ri].k || 0.6)) ri = i; });   // the nearest hill ring
    if (ri < 0 || !this.ridgeProf[ri]) return null;
    makeBgLifeTextures(this, this.levelId, cfg, rcfg[ri]);
    const B = { cfg, ri, prof: this.ridgeProf[ri], walkers: [], vis: [], moons: [], parts: [], lastU: undefined, fwT: 1, rnd: Math.random };
    const rd = rcfg[ri].depth || 0.36;
    B.gBack = this.add.graphics().setDepth(0.2);                                   // smoke, ash: behind the hills
    B.gAdd = this.add.graphics().setDepth(0.21).setBlendMode(Phaser.BlendModes.ADD);   // fireworks, searchlights, engine flames
    B.gHill = this.add.graphics().setDepth(rd + 0.002).setBlendMode(Phaser.BlendModes.ADD);   // the walkers' lantern glows
    B.gFlock = this.add.graphics().setDepth(0.22);
    if (cfg.walk) {
      const W = cfg.walk, G = Math.round((W.groups || 3) * Math.max(1, B.prof.Rw / 420));   // (more on the big planets)
      for (let g = 0; g < G; g++) {
        const a0 = -Math.PI + (g + Math.random() * 0.6) / G * Math.PI * 2, dir = Math.random() < 0.5 ? -1 : 1, n = 2 + Math.floor(Math.random() * 4), v = 7 + Math.random() * 7;
        for (let i = 0; i < n; i++) {
          const im = this.add.image(0, 0, 'bgrat' + this.levelId + '_0').setOrigin(0.5, 1).setDepth(rd + 0.001);
          B.walkers.push({ im, a: a0 - dir * i * (26 + Math.random() * 12) / B.prof.base, dir, v, d: Math.random() * 10, ph: Math.random() * 6 });
        }
      }
    }
    for (const k of (cfg.ships || [])) B.vis.push({ kind: 'ship', key: k, im: this.add.image(0, 0, k).setDepth(0.205), wait: 2 + Math.random() * 10 * B.vis.length, on: false });
    if (cfg.flock) B.vis.push({ kind: 'flock', f: cfg.flock, wait: 3 + Math.random() * 4, on: false, mem: [] });
    for (let i = 0; i < (cfg.moons || 0); i++) B.moons.push({ im: this.add.image(0, 0, 'bg_moon').setDepth(0.1).setScale(i ? 0.7 : 1), a: Math.random() * Math.PI * 2, r: 0.75 - i * 0.35, k: 0.07 + i * 0.05, rot: Math.random() * 6 });
    if (cfg.search) { B.search = []; for (let i = 0; i < cfg.search.n; i++) B.search.push({ a: -Math.PI + (i + 0.5) / cfg.search.n * Math.PI * 2 + (Math.random() - 0.5) * 0.3, ph: Math.random() * 6, sp: 0.5 + Math.random() * 0.4 }); }
    return B;
  },
  bgLifeDraw(cx, cy, Rz, unwV) {
    if (this.bgL === undefined || (this.bgL && (!this.bgL.gAdd || !this.bgL.gAdd.scene))) this.bgL = this.bgLifeInit();
    const B = this.bgL; if (!B) return;
    const F = this.depthFx, rim = F && F.ridges[B.ri] && F.ridges[B.ri].im, show = !!(rim && rim.visible);
    const dt = this.lastDt || 0.016, t = this.t, z = Rz / R, low = typeof Settings !== 'undefined' && Settings.gfx === 'low';
    const dU = B.lastU === undefined ? 0 : unwV - B.lastU; B.lastU = unwV;
    for (const g of [B.gBack, B.gAdd, B.gHill, B.gFlock]) g.clear().setVisible(show);
    const wv = this.cameras.main.worldView, inView = (x, y, m) => x > wv.x - m && x < wv.right + m && y > wv.y - m && y < wv.bottom + m;
    const P = B.prof, HN = P.HN, top = a => { let u = (a + Math.PI) / (Math.PI * 2); u -= Math.floor(u); return P.base + P.amp * P.HL[Math.round(u * HN)]; };
    const rot = rim ? rim.rotation : 0;
    // WALKERS along the top of the far hills
    const W = B.cfg.walk;
    for (const w of B.walkers) {
      w.a += w.dir * w.v * dt / P.base; if (w.a > Math.PI) w.a -= Math.PI * 2; if (w.a < -Math.PI) w.a += Math.PI * 2;
      w.d += w.v * dt;
      const phi = w.a + rot, h = top(w.a), hop = W.hop ? Math.max(0, Math.sin(w.d * 0.35 + w.ph)) * 5 : 0, rr = (h - 1 + hop) * z;
      const sx = cx + rr * Math.cos(phi), sy = cy + rr * Math.sin(phi);
      if (!show || !inView(sx, sy, 40)) { w.im.setVisible(false); continue; }
      const da = 3 / P.base, slope = Math.atan2(top(w.a + da) - top(w.a - da), 6), tilt = Math.max(-0.6, Math.min(0.6, slope));
      w.im.setVisible(true).setPosition(Math.round(sx), Math.round(sy)).setScale(z).setRotation(phi + Math.PI / 2 - tilt).setFlipX(w.dir < 0)
        .setTexture('bgrat' + this.levelId + '_' + (W.hop ? (hop > 0.5 ? 1 : 0) : Math.floor(w.d / 6) % 2));
      if (W.ghost) w.im.setAlpha(0.45 + 0.25 * Math.sin(t * 2 + w.ph) * (Math.random() < 0.03 ? 0 : 1));
      if (W.glow && W.carry !== 'none') {                          // the light he's carrying glows (and a torch flickers)
        const up = 20 * z, xo = (w.dir < 0 ? 1 : -1) * 2.5 * z, c = Math.cos(phi), s = Math.sin(phi), gx = sx + c * up - s * xo, gy = sy + s * up + c * xo;
        const fl = W.carry === 'torch' ? 0.75 + 0.25 * Math.random() : 0.85 + 0.15 * Math.sin(t * 3 + w.ph);
        B.gHill.fillStyle(W.glow, 0.12 * fl).fillCircle(gx, gy, 12 * z).fillStyle(W.glow, 0.25 * fl).fillCircle(gx, gy, 6 * z);
      } else if (W.ghost) B.gHill.fillStyle(W.glow, 0.1).fillCircle(sx + Math.cos(phi) * 8 * z, sy + Math.sin(phi) * 8 * z, 11 * z);
    }
    // MOONS, far out and slow
    // the sky band that's on screen: from just over the far hills to just under the HUD
    const r0 = (P.base + P.amp) * z + 24, span = Math.max(60, (cy - wv.y - 84) - r0);
    for (const m of B.moons) {
      m.a += dt * 0.004 - dU * m.k; m.rot += dt * 0.05;
      const phi = m.a, rr = r0 + span * m.r, sx = cx + rr * Math.cos(phi), sy = cy + rr * Math.sin(phi);
      m.im.setVisible(show && inView(sx, sy, 60)).setPosition(Math.round(sx), Math.round(sy)).setRotation(m.rot);
      if (m.im.scaleX !== z * (m.im === B.moons[0].im ? 1 : 0.7)) m.im.setScale(z * (m.im === B.moons[0].im ? 1 : 0.7));
    }
    // VISITORS: a ship or a flock comes across the sky, goes off the far side, and after a while another comes
    for (const V of B.vis) {
      if (!V.on) {
        if (V.im) V.im.setVisible(false);
        V.wait -= dt; if (V.wait > 0) continue;
        V.on = true; V.dir = Math.random() < 0.5 ? -1 : 1; V.rel = -V.dir * 1.0; V.r = 0.15 + Math.random() * 0.6; V.ph = Math.random() * 6;
        V.w = V.kind === 'ship' ? 0.022 + Math.random() * 0.014 : (V.f.w || 0.06); V.k = V.kind === 'ship' ? 0.14 : 0.2; V.pt = 0;
        if (V.kind === 'flock') { V.mem = []; const n = V.f.n; for (let i = 0; i < n; i++) V.mem.push(V.f.k === 'fly' || V.f.k === 'bat' ? { u: (Math.random() - 0.5) * 70, v: (Math.random() - 0.5) * 40, ph: Math.random() * 6, f: Math.random() * 3 } : { u: -Math.abs(i - (n - 1) / 2) * 13 - Math.random() * 3, v: (i - (n - 1) / 2) * 10 + (Math.random() - 0.5) * 3, ph: Math.random() * 6, f: Math.random() * 3 }); }
      }
      V.rel += V.dir * V.w * dt - dU * V.k;
      if (V.rel * V.dir > 1.15 || Math.abs(V.rel) > 2.4) { V.on = false; V.wait = 6 + Math.random() * 14; continue; }
      const phi = -Math.PI / 2 + V.rel, rr = r0 + span * V.r + Math.sin(t * 0.6 + V.ph) * 8 * z, sx = cx + rr * Math.cos(phi), sy = cy + rr * Math.sin(phi);
      if (V.kind === 'ship') {
        const ghost = V.key === 'bg_ghost';
        V.im.setVisible(show).setPosition(Math.round(sx), Math.round(sy)).setScale(z).setFlipX(V.dir < 0).setRotation(phi + Math.PI / 2 + Math.sin(t * 0.9 + V.ph) * 0.04)
          .setAlpha(ghost ? 0.5 + 0.2 * Math.sin(t * 1.7 + V.ph) * (Math.random() < 0.04 ? 0 : 1) : 1);
        if (!show) continue;
        const back = -V.dir, hw = V.im.width / 2 * z, ex = sx + Math.cos(phi + Math.PI / 2) * back * hw, ey = sy + Math.sin(phi + Math.PI / 2) * back * hw;
        if (V.key === 'bg_barge') {                                  // engine flame + a puff of smoke every so often
          const fl = 0.6 + 0.4 * Math.random();
          B.gAdd.fillStyle(0xff9a3a, 0.5 * fl).fillCircle(ex + Math.cos(phi + Math.PI / 2) * back * 3 * z, ey + Math.sin(phi + Math.PI / 2) * back * 3 * z, 4 * z * fl).fillStyle(0xfff0a0, 0.8).fillRect(ex - z, ey - z, 2 * z, 2 * z);
          if (((t * 1.4 + V.ph) % 1) < 0.5) B.gAdd.fillStyle(0xff4040, 0.9).fillRect(sx - z, sy - 6 * z, 2 * z, 2 * z);   // the beacon
        }
        if (!low && V.key !== 'bg_ghost') { V.pt -= dt; if (V.pt <= 0) { V.pt = 0.35; B.parts.push({ k: 'smoke', x: ex, y: ey, vx: back * 4, vy: -3, t: 0, life: 3 }); } }
        if (ghost) B.gAdd.fillStyle(0x9affd8, 0.06 + 0.03 * Math.sin(t * 2)).fillCircle(sx, sy, 26 * z);
      } else {
        if (!show) continue;
        const fr = BGL_BIRD[V.f.k], c = Math.cos(phi + Math.PI / 2), s = Math.sin(phi + Math.PI / 2);
        for (const M of V.mem) {
          let u = M.u, v = M.v;
          if (V.f.k === 'fly') { u += Math.sin(t * 5 + M.ph) * 9; v += Math.cos(t * 6.3 + M.ph * 2) * 7; }
          else if (V.f.k === 'bat') { u += Math.sin(t * 2.3 + M.ph) * 14; v += Math.sin(t * 3.1 + M.ph * 2) * 10; }
          else v += Math.sin(t * 1.2 + M.ph) * 2;
          u *= V.dir;
          const px = Math.round(sx + (u * c - v * s) * z), py = Math.round(sy + (u * s + v * c) * z);
          if (V.f.k === 'fly') { B.gFlock.fillStyle(V.f.col, 1).fillRect(px, py, 2 * z, 2 * z); if (((t * 20 + M.ph) | 0) % 2) B.gFlock.fillStyle(0xb0d8c0, 0.8).fillRect(px - z, py - z, z, z).fillRect(px + 2 * z, py - z, z, z); continue; }
          M.f += dt * (V.f.k === 'bat' ? 9 : 5);
          const rows = fr[Math.floor(M.f) % fr.length];
          B.gFlock.fillStyle(V.f.col, 1);
          rows.forEach((row, y) => { for (let x = 0; x < row.length; x++) if (row[x] === 'x') B.gFlock.fillRect(px + (x - 5) * z, py + (y - 2) * z, z, z); });
        }
      }
    }
    // SEARCHLIGHTS sweeping up from the skyline
    if (B.search && show) for (const S of B.search) {
      const phi = S.a + rot, h = top(S.a), bx = cx + h * z * Math.cos(phi), by = cy + h * z * Math.sin(phi);
      if (!inView(bx, by, 300)) continue;
      const ang = phi + Math.sin(t * S.sp + S.ph) * 0.55, L = 320 * z, col = B.cfg.search.col;
      for (const [hw, al] of [[0.09, 0.08], [0.045, 0.1], [0.018, 0.12]]) {
        const ax = bx + Math.cos(ang - hw) * L, ay = by + Math.sin(ang - hw) * L, qx = bx + Math.cos(ang + hw) * L, qy = by + Math.sin(ang + hw) * L;
        B.gAdd.fillStyle(col, al).fillTriangle(bx, by, ax, ay, qx, qy);
      }
      B.gAdd.fillStyle(col, 0.6).fillCircle(bx, by, 3 * z);
    }
    // FIREWORKS over the party
    if (B.cfg.fireworks && show && !low) {
      B.fwT -= dt;
      if (B.fwT <= 0) {
        B.fwT = 0.9 + Math.random() * 2.2;
        const phi = -Math.PI / 2 + (Math.random() - 0.5) * 1.0, rr = r0 + span * (0.2 + Math.random() * 0.7), x = cx + rr * Math.cos(phi), y = cy + rr * Math.sin(phi);
        const cols = [0xff6ad8, 0xffe07a, 0x7ae8ff, 0x9aff8a, 0xff8a5a], col = cols[(Math.random() * cols.length) | 0], n = 22 + ((Math.random() * 10) | 0), sp = 55 + Math.random() * 35;
        for (let i = 0; i < n; i++) { const a = i / n * Math.PI * 2, v = sp * (0.85 + Math.random() * 0.3) * z; B.parts.push({ k: 'spark', x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, t: 0, life: 1.3 + Math.random() * 0.4, col, gx: -Math.cos(phi) * 30 * z, gy: -Math.sin(phi) * 30 * z }); }
        B.parts.push({ k: 'flash', x, y, t: 0, life: 0.25, col });
      }
    }
    // ASH drifting down (Mount Mozzarella)
    if (B.cfg.ash && show && !low && B.parts.length < 120 && Math.random() < dt * 14) {
      const x = wv.x + Math.random() * wv.width, y = wv.y - 4, ember = Math.random() < 0.3;
      B.parts.push({ k: ember ? 'ember' : 'ash', x, y, vx: (Math.random() - 0.3) * 12, vy: 14 + Math.random() * 12, t: 0, life: 9, ph: Math.random() * 6 });
    }
    const keep = [];
    for (const p of B.parts) {
      p.t += dt; if (p.t >= p.life) continue; keep.push(p); if (!show) continue;
      const u = p.t / p.life;
      if (p.k === 'smoke') { p.x += p.vx * dt; p.y += p.vy * dt; p.x -= dU * 0.14 * (Rz + 200); B.gBack.fillStyle(0x9a9aa8, 0.35 * (1 - u)).fillCircle(p.x, p.y, (2 + u * 7) * z); }
      else if (p.k === 'spark') { p.vx += p.gx * dt; p.vy += p.gy * dt; p.vx *= 0.985; p.vy *= 0.985; p.x += p.vx * dt; p.y += p.vy * dt;
        if (u < 0.85 || Math.random() < 0.5) B.gAdd.fillStyle(u < 0.2 ? 0xffffff : p.col, 1 - u * u).fillRect(Math.round(p.x), Math.round(p.y), 3 * z, 3 * z); }
      else if (p.k === 'flash') B.gAdd.fillStyle(p.col, 0.45 * (1 - u)).fillCircle(p.x, p.y, 30 * z * (0.5 + u));
      else { p.x += (p.vx + Math.sin(p.t * 1.3 + p.ph) * 8) * dt; p.y += p.vy * dt; p.x -= dU * 0.2 * (Rz + 200);
        if (p.y > wv.bottom + 10) { p.t = p.life; continue; }
        if (p.k === 'ash') B.gBack.fillStyle(0xb8aca8, 0.75).fillRect(Math.round(p.x), Math.round(p.y), 2 * z, 2 * z);
        else { const f = 0.6 + 0.4 * Math.sin(p.t * 8 + p.ph); B.gAdd.fillStyle(0xff8a2a, 0.35 * f).fillCircle(p.x, p.y, 3 * z).fillStyle(0xffd080, f).fillRect(Math.round(p.x), Math.round(p.y), 2 * z, 2 * z); } }
    }
    B.parts = keep;
  },
};
