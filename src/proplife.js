// =====================================================================================================================
//  proplife.js - BRINGING THE SCENERY TO LIFE
//  ------------------------------------------------------------------------------------------------------------------
//  Most of the planets' props were dead stamps. Each prop texture can now have a LIFE entry: a gentle sway, a breath
//  (squash in and out), rippling frames, and little EMITTERS at points on the sprite - smoke and embers from the
//  Mozzarella craters, ghost wisps from skull eyes, steam from pipes, bubbles from the wreck and the clam, fireflies
//  round the swamp trees, spores off the mushrooms, drips, glints, a blinking work-light. Positions are in the
//  texture's own pixels: x from its centre, y up from its feet. The particles are drawn by three Graphics (behind,
//  among and in front of the scenery), only for props on screen, and not at all on low graphics.
// =====================================================================================================================
// v3.253: the scenery's effects (fireflies, spores, smoke, eyes, glints...) toned down by about half: half as many, and fainter
const PL_RATE = 8, PL_A = 0.75;
const PROP_LIFE = {
  // grass and reeds
  p_tuft1: { sway: 0.09, sp: 2.4 }, p_tuft2: { sway: 0.09, sp: 2.2 }, p_stalk: { sway: 0.05, sp: 1.3 },
  // Gorgonzola: the trees creak, fireflies round them; the mushrooms breathe and let off spores
  bg_swamptree: { sway: 0.015, sp: 0.6, fx: [{ k: 'firefly', x: [-50, 50], y: [50, 115], rate: 0.9 }] },
  bg_swamptree2: { sway: 0.018, sp: 0.7, fx: [{ k: 'firefly', x: [-40, 40], y: [45, 100], rate: 0.7 }] },
  bg_shroom: { breathe: 0.025, sp: 1.1, fx: [{ k: 'spore', x: [-22, 22], y: [86, 96], rate: 1.2, col: 0x9ff0ff }] },
  bg_shroom2: { breathe: 0.03, sp: 1.3, fx: [{ k: 'spore', x: [-16, 16], y: [50, 58], rate: 0.8, col: 0x9ff0ff }] },
  p_shroom: { breathe: 0.035, sp: 1.6, fx: [{ k: 'spore', x: [-12, 12], y: [32, 40], rate: 0.5, col: 0xb8d8ff }] },
  // bones and skulls: ghost-lights in the eye sockets, wisps curling up out of them
  p_skull: { fx: [{ k: 'eyes', pts: [[-4, 15], [4, 15]], col: 0x9affc8, r: 2.6 }, { k: 'wisp', x: [-5, 5], y: [16, 18], rate: 0.5, col: 0x9affc8 }] },
  bone_skull: { fx: [{ k: 'eyes', pts: [[-13, 22]], col: 0x7ae8ff, r: 3.4 }, { k: 'wisp', x: [-15, -11], y: [22, 24], rate: 0.8, col: 0x9ad8ff }] },
  pile_bones: { fx: [{ k: 'eyes', pts: [[-8, 39], [4, 39]], col: 0xd08aff, r: 3.2 }, { k: 'wisp', x: [-9, 5], y: [39, 41], rate: 0.8, col: 0xc89aff }] },
  bone_ribcage: { fx: [{ k: 'wisp', x: [-50, 50], y: [8, 40], rate: 0.5, col: 0xb89aff }] },
  // Mount Mozzarella: the craters smoke and spit embers
  mozzmtn0: { fx: [{ k: 'smoke', x: [-4, 4], y: [86, 88], rate: 3.5 }, { k: 'ember', x: [-3, 3], y: [86, 88], rate: 2.5 }] },
  mozzmtn3: { fx: [{ k: 'smoke', x: [-4, 4], y: [64, 66], rate: 3 }, { k: 'ember', x: [-3, 3], y: [64, 66], rate: 2 }] },
  mozzmtn5: { fx: [{ k: 'smoke', x: [-11, -3], y: [90, 92], rate: 3.5 }, { k: 'ember', x: [-10, -4], y: [90, 92], rate: 2.5 }] },
  mozzmtn1: { fx: [{ k: 'dust', x: [-40, 40], y: [20, 60], rate: 0.4 }] }, mozzmtn2: { fx: [{ k: 'dust', x: [-30, 30], y: [20, 70], rate: 0.4 }] }, mozzmtn4: { fx: [{ k: 'dust', x: [-25, 25], y: [20, 50], rate: 0.4 }] },
  // the Great Grater: steam pipes hiss, the scaffold's work-light blinks, oil barrels fume
  p_pipe: { fx: [{ k: 'steam', x: [-2, 2], y: [35, 36], rate: 4 }] },
  scaffold: { fx: [{ k: 'blink', pts: [[6, 115]], col: 0xff3030 }] },
  barrel: { fx: [{ k: 'fume', x: [-4, 4], y: [29, 30], rate: 0.8 }] },
  // Cheddar Gorge: crumbs trickle out of the arches, the spires glint, the chilli cacti sway in the heat
  gorge_arch: { fx: [{ k: 'crumb', x: [-26, 26], y: [48, 56], rate: 0.6 }] },
  chip_spire: { fx: [{ k: 'glint', pts: [[4, 76]] }] },
  chili_cactus: { sway: 0.03, sp: 1.8, breathe: 0.02, fx: [{ k: 'ember', x: [-6, 6], y: [42, 46], rate: 0.35, small: 1 }] },
  // the Armada's sea bed: bubbles off the wreck, the corals and the clam; the pearl glints
  sea_wreck: { fx: [{ k: 'bubble', x: [-6, 0], y: [74, 78], rate: 2.4 }, { k: 'bubble', x: [-60, 70], y: [20, 50], rate: 1.2 }] },
  sea_coral: { sway: 0.02, sp: 0.9, fx: [{ k: 'bubble', x: [-30, 30], y: [60, 88], rate: 0.5 }] }, sea_coral2: { sway: 0.02, sp: 1.0, fx: [{ k: 'bubble', x: [-30, 30], y: [60, 88], rate: 0.5 }] },
  sea_brain: { breathe: 0.03, sp: 0.8, fx: [{ k: 'bubble', x: [-20, 20], y: [40, 44], rate: 0.6 }] },
  sea_clam: { breathe: 0.04, sp: 0.7, fx: [{ k: 'glint', pts: [[0, 22]] }, { k: 'bubble', x: [-14, 14], y: [34, 40], rate: 0.9 }] },
  // the Labyrinth: the pipes drip
  labpipe: { fx: [{ k: 'drip', x: [20, 21], y: [28, 29], rate: 0.9 }] },
  // Fondue Fountain: the bunting ripples, the goblets glint, the mushrooms breathe
  p_bunting: { wave: 4 },
  p_goblet: { fx: [{ k: 'glint', pts: [[3, 30]] }] },
  p_mushroom: { breathe: 0.04, sp: 1.7 },
  // the Royal Saucer's deck
  sc_mast: { fx: [{ k: 'blink', pts: [[0, 86]], col: 0xff3030 }] },
  sc_radar: { frames: 4, fps: 3 },
  sc_vent: { fx: [{ k: 'steam', x: [-10, 10], y: [10, 12], rate: 5 }] },
  sc_flag: { flag: 4 },
};

const PropLifeMixin = {
  propLifeReset() { for (const g of [this.plG0, this.plG1, this.plG2]) if (g && g.scene) g.destroy(); this.plG0 = this.plG1 = this.plG2 = null; this.plParts = []; },
  propLifeUpdate(dt) {
    if (!this.props) return;
    if (!this.plG0 || !this.plG0.scene) { this.plG0 = this.add.graphics().setDepth(0.97).setAlpha(PL_A); this.plG1 = this.add.graphics().setDepth(2.56).setAlpha(PL_A); this.plG2 = this.add.graphics().setDepth(8.25).setAlpha(PL_A); this.plParts = []; }
    const low = Settings.gfx === 'low', t = this.t, vt = this.viewT(), vh = (this.visHalf || 1) + 0.15, z = this.zoom;
    for (const q of this.props) {
      if (q.life === undefined) {                                    // first sight of it: look up its life, remember its base size
        const key = q.spr.texture.key.replace(/_\d+$/, ''); q.life = PROP_LIFE[key] || null; q.lkey = key; q.b0x = q.spr.bsx; q.b0y = q.spr.bsy; q.lph = Math.random() * 6; q.em = [];
        if (q.life && q.life.sway && q.sway < 0) { q.sway = Math.random() * 6; q.swayA = q.life.sway; q.swaySp = q.life.sp || 1.6; }
        if (q.life && q.life.wave) plWaveFrames(this, key, q.life.wave);
        if (q.life && q.life.flag && typeof ppWaveFrames === 'function') ppWaveFrames(this, key, q.life.flag);
      }
      const L = q.life; if (!L || q.hidden) continue;
      if (L.breathe) { const b = Math.sin(t * (L.sp || 1) + q.lph); q.spr.bsy = q.b0y * (1 + L.breathe * b); q.spr.bsx = q.b0x * (1 - L.breathe * 0.5 * b); }
      if (L.wave) q.spr.setTexture(q.lkey + '_' + (1 + Math.floor(t * 6 + q.lph) % L.wave));
      if (L.flag) q.spr.setTexture(q.lkey + '_' + (1 + Math.floor(t * 9 + q.lph) % L.flag));
      if (L.frames) q.spr.setTexture(q.lkey + '_' + (1 + Math.floor(t * (L.fps || 6) + q.lph) % L.frames));
      if (!L.fx || low || Math.abs(angDiff(q.theta, vt)) > vh) continue;
      const g = (q.spr.depth < 2 ? this.plG0 : q.spr.depth < 8 ? this.plG1 : this.plG2), s = q.b0x, fl = q.spr.flipX ? -1 : 1;
      const at = (x, y) => { const hh = q.h + y * s; return { th: wrap(q.theta + fl * x * s / (R + hh)), h: hh }; };
      L.fx.forEach((F, i) => {
        if (F.pts) { for (const [x, y] of F.pts) { const p = at(x, y), sp = this.screenPos(p.th, p.h);   // lights drawn in place each frame
          if (F.k === 'eyes') { const fl2 = 0.55 + 0.45 * Math.sin(t * 2.3 + q.lph + x) * (Math.random() < 0.04 ? 0 : 1); g.fillStyle(F.col, 0.3 * fl2).fillCircle(sp.x, sp.y, (F.r || 2.2) * 3.4 * s * z); g.fillStyle(F.col, 0.95 * fl2).fillCircle(sp.x, sp.y, (F.r || 2.2) * 1.1 * s * z); g.fillStyle(0xffffff, 0.9 * fl2).fillCircle(sp.x, sp.y, (F.r || 2.2) * 0.45 * s * z); }
          else if (F.k === 'blink') { const on = ((t * 1.2 + q.lph) % 1) < 0.45; if (on) { g.fillStyle(F.col, 0.25).fillCircle(sp.x, sp.y, 9 * s * z); g.fillStyle(0xffd0c0, 1).fillCircle(sp.x, sp.y, 1.8 * s * z); } }
          else if (F.k === 'glint') { const c = ((t * 0.45 + q.lph * 0.37) % 1); if (c < 0.12) { const k = Math.sin(c / 0.12 * Math.PI), l = 9 * k * s * z; g.fillStyle(0xffffff, 0.95 * k).fillRect(sp.x - l, sp.y - 0.7 * z, l * 2, 1.4 * z).fillRect(sp.x - 0.7 * z, sp.y - l, 1.4 * z, l * 2); g.fillStyle(0xffffff, 0.3 * k).fillCircle(sp.x, sp.y, 4 * s * z); } } }
          return; }
        q.em[i] = (q.em[i] || Math.random()) - dt * F.rate * PL_RATE;   // (v3.247: 1.6x as many; v3.253: halved again, too busy)
        if (q.em[i] > 0) return; q.em[i] += 1;     // spawn (v3.253: this line had slipped into the comment above, so every emitter spawned EVERY frame)
        if (this.plParts.length > 360) return;
        const p = at(F.x[0] + Math.random() * (F.x[1] - F.x[0]), F.y[0] + Math.random() * (F.y[1] - F.y[0]));
        const P = { k: F.k, th: p.th, h: p.h, vt: 0, vh: 0, t: 0, g, col: F.col, s, ph: Math.random() * 6 };
        switch (F.k) {
          case 'smoke': P.vh = 14 + Math.random() * 8; P.vt = 4 + Math.random() * 4; P.life = 3.2; P.r = 3; break;
          case 'steam': P.vh = 34 + Math.random() * 12; P.vt = (Math.random() - 0.5) * 6; P.life = 1.0; P.r = 2; break;
          case 'fume': P.vh = 8; P.vt = 2; P.life = 1.8; P.r = 2; break;
          case 'ember': P.vh = (F.small ? 12 : 30) + Math.random() * 20; P.vt = (Math.random() - 0.5) * 16; P.life = F.small ? 1.0 : 1.6; break;
          case 'dust': P.vh = -6; P.vt = (Math.random() - 0.5) * 4; P.life = 1.6; break;
          case 'wisp': P.vh = 10 + Math.random() * 6; P.life = 2.2; break;
          case 'spore': P.vh = 6 + Math.random() * 6; P.vt = (Math.random() - 0.5) * 6; P.life = 3; break;
          case 'firefly': P.life = 3 + Math.random() * 2; P.ox = p.th; P.oh = p.h; break;
          case 'bubble': P.vh = 22 + Math.random() * 14; P.life = 2.4; P.r = 1.6 + Math.random() * 2.2; break;
          case 'crumb': P.vh = -10; P.life = 1.4; break;
          case 'drip': P.vh = 0; P.life = 1.2; P.hang = 0.5; break;
        }
        this.plParts.push(P);
      });
    }
    // the particles
    for (const g of [this.plG0, this.plG1, this.plG2]) g.clear();
    const keep = [];
    for (const P of this.plParts) {
      P.t += dt; if (P.t >= P.life) continue; keep.push(P);
      const u = P.t / P.life;
      if (P.k === 'firefly') { P.th = wrap(P.ox + Math.sin(P.t * 0.9 + P.ph) * 14 / R); P.h = P.oh + Math.sin(P.t * 1.3 + P.ph * 2) * 10; }
      else if (P.k === 'wisp' || P.k === 'spore' || P.k === 'bubble') { P.th = wrap(P.th + (Math.sin(P.t * 3 + P.ph) * (P.k === 'bubble' ? 10 : 7) + P.vt) / R * dt); P.h += P.vh * dt; }
      else if (P.k === 'drip') { if (P.t > P.hang) { P.vh -= 300 * dt; P.h += P.vh * dt; } }
      else if (P.k === 'crumb' || P.k === 'dust') { P.vh -= 60 * dt; P.h += P.vh * dt; P.th = wrap(P.th + P.vt / R * dt); }
      else { P.th = wrap(P.th + P.vt / R * dt); P.h += P.vh * dt; if (P.k === 'ember') P.vh -= 18 * dt; }
      if (Math.abs(angDiff(P.th, vt)) > vh) continue;
      const sp = this.screenPos(P.th, P.h), g = P.g, s = P.s * z * 1.1, a = Math.min(1, P.t / 0.2) * (1 - u);
      switch (P.k) {
        case 'smoke': g.fillStyle(u < 0.3 ? 0x5a4a44 : 0x8a8080, 0.6 * a).fillCircle(sp.x, sp.y, (P.r + 1 + u * 12) * s); g.fillStyle(0xb8acaa, 0.35 * a).fillCircle(sp.x - (P.r + u * 12) * 0.3 * s, sp.y - (P.r + u * 12) * 0.3 * s, (P.r + u * 12) * 0.5 * s); break;
        case 'steam': g.fillStyle(0xf4f8ff, 0.65 * a).fillCircle(sp.x, sp.y, (P.r + 1 + u * 8) * s); break;
        case 'fume': g.fillStyle(0x9ac070, 0.4 * a).fillCircle(sp.x, sp.y, (P.r + 1 + u * 5) * s); break;
        case 'ember': { const c = u < 0.4 ? 0xffe080 : u < 0.75 ? 0xff9a2a : 0xd0401a; g.fillStyle(c, 0.3 * Math.min(1, (1 - u) * 1.6)).fillCircle(sp.x, sp.y, 3 * s); g.fillStyle(c, Math.min(1, (1 - u) * 1.6)).fillRect(sp.x - 1.4 * s, sp.y - 1.4 * s, 2.8 * s, 2.8 * s); break; }
        case 'dust': g.fillStyle(0xd8c8a0, 0.8 * a).fillRect(sp.x - 1.1 * s, sp.y - 1.1 * s, 2.2 * s, 2.2 * s); break;
        case 'wisp': { const w = 2 + Math.sin(P.t * 9 + P.ph); g.fillStyle(P.col, 0.25 * a).fillCircle(sp.x, sp.y, (5 + u * 5) * s); g.fillStyle(P.col, 0.8 * a).fillEllipse(sp.x, sp.y, (w + 1) * s, (4 + w) * s); g.fillStyle(0xffffff, 0.6 * a).fillEllipse(sp.x, sp.y + 1 * s, 1.2 * s, 2 * s); break; }
        case 'spore': g.fillStyle(P.col, 0.35 * a).fillCircle(sp.x, sp.y, 3.2 * s); g.fillStyle(0xffffff, 0.9 * a).fillRect(sp.x - 0.9 * s, sp.y - 0.9 * s, 1.8 * s, 1.8 * s); break;
        case 'firefly': { const on = 0.5 + 0.5 * Math.sin(P.t * 4 + P.ph * 3), aa = Math.min(1, P.t / 0.5, (P.life - P.t) / 0.5) * on; g.fillStyle(0xd8ff6a, 0.3 * aa).fillCircle(sp.x, sp.y, 5 * s); g.fillStyle(0xf4ffb0, aa).fillRect(sp.x - 1.2 * s, sp.y - 1.2 * s, 2.4 * s, 2.4 * s); break; }
        case 'bubble': g.lineStyle(1.1 * s, 0xcff4ff, 0.9 * a).strokeCircle(sp.x, sp.y, P.r * s); g.fillStyle(0xffffff, 0.8 * a).fillRect(sp.x - P.r * 0.5 * s, sp.y - P.r * 0.5 * s, 0.8 * s, 0.8 * s); break;
        case 'crumb': g.fillStyle(0xc8781e, a).fillRect(sp.x - 1.3 * s, sp.y - 1.3 * s, 2.6 * s, 2.6 * s); break;
        case 'drip': { const r = P.t < P.hang ? 0.6 + P.t / P.hang : 1.4; g.fillStyle(0x7ad0ff, 0.9 * (1 - Math.max(0, u - 0.8) * 5)).fillEllipse(sp.x, sp.y, 1.8 * r * s, 2.4 * r * s); break; }
      }
    }
    this.plParts = keep;
  },
};

// RIPPLING FRAMES of something strung between two posts (bunting): key_1..key_n, each column slid up and down along a
// travelling wave, nothing at the posts and most in the middle
function plWaveFrames(scene, key, n) {
  if (!scene.textures.exists(key) || scene.textures.exists(key + '_1')) return;
  const fr = scene.textures.getFrame(key), W = fr.cutWidth, H = fr.cutHeight, c = document.createElement('canvas'); c.width = W; c.height = H;
  const x = c.getContext('2d'); x.drawImage(fr.source.image, fr.cutX, fr.cutY, W, H, 0, 0, W, H); const src = x.getImageData(0, 0, W, H).data;
  const solid = cx => { let k = 0; for (let y = 0; y < H; y++) if (src[(y * W + cx) * 4 + 3] > 128) k++; return k > H * 0.6; };
  let p0 = 0, p1 = W - 1; for (let cx = 0; cx < W; cx++) if (solid(cx)) { p0 = cx; break; } for (let cx = W - 1; cx >= 0; cx--) if (solid(cx)) { p1 = cx; break; }
  for (let f = 1; f <= n; f++) {
    const tex = scene.textures.createCanvas(key + '_' + f, W, H), ctx = tex.getContext(), img = ctx.createImageData(W, H), D = img.data, ph = (f - 1) / n * Math.PI * 2;
    for (let cx = 0; cx < W; cx++) { const u = (cx - p0 - 2) / Math.max(1, p1 - p0 - 4), env = u <= 0 || u >= 1 ? 0 : Math.sin(u * Math.PI), sh = Math.round(Math.sin(u * 7 - ph) * 2 * env);
      for (let y = 0; y < H; y++) { const sy = y - sh; if (sy < 0 || sy >= H) continue; const si = (sy * W + cx) * 4, di = (y * W + cx) * 4; D[di] = src[si]; D[di + 1] = src[si + 1]; D[di + 2] = src[si + 2]; D[di + 3] = src[si + 3]; } }
    ctx.putImageData(img, 0, 0); tex.refresh();
    if (typeof TEX_DENS !== 'undefined' && TEX_DENS[key]) TEX_DENS[key + '_' + f] = TEX_DENS[key];
  }
}
