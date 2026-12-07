// =====================================================================================================================
//  pixmatch.js - ONE PIXEL SIZE (v3.241). Chris, the enemies and the ground are drawn at one art pixel per world unit,
//  but a lot of the scenery behind them was small art blown up 2x, 3x, even 5x (nebulae, suns, cogs, swamp trees,
//  coral, smoke...), so its pixels were great blocks next to everyone else's. This finds anything on screen that's
//  shown at more than about 1.3 screen pixels per art pixel and gives it a FINER copy of its art - the same picture, the same
//  size on screen, but drawn in pixels as small as everyone else's.
//
//  HOW: the finer copy is a separate texture, f times the pixels, whose frame still CLAIMS the original size (its UVs
//  cover the whole bigger image). The object keeps its own texture key, size, origin and scale - only the frame it
//  draws with changes - so nothing that positions, scales, tweens or animates it has to know. If it's handed another
//  texture or frame later (an animation), that one gets its finer copy too.
//
//  The art for the copy: anything with a generator that can draw itself at any size (FINE_NATIVE: nebulae, galaxies,
//  star clusters, black holes, the tractor beam...) is simply drawn again, bigger. Anything else is redrawn like the
//  enemies were (densTex): a soft area sample, snapped back to the art's own colours, its own outline kept.
//  Left alone: glows and light (soft on purpose), the planets and skies (drawn at full size where they're made), the HUD.
// =====================================================================================================================
const FINE_NATIVE = {};          // key -> (scene, newKey, f) => draws the same art at f times the pixels
const PM_SKIP = /^(blob|halo|puff|pxglow|lava_glow|spore|spark|flame|glow|bgstar|skyd|dnsky_|surf|shade|dshade|drim|dridge|dcrack|dorn|dfg|__)|glow|light|_lt$|@/;
const PM_MAXPX = 1600000;
const PM_M1 = new Phaser.GameObjects.Components.TransformMatrix(), PM_M2 = new Phaser.GameObjects.Components.TransformMatrix();        // never make a copy bigger than this many pixels (memory): a smaller factor instead

function pmFineFrame(scene, key, frameName, f) {
  const T = scene.textures, nk = key + (frameName && frameName !== '__BASE' ? '#' + frameName : '') + '@x' + f;
  if (!T.exists(nk)) {
    const src = T.getFrame(key, frameName); if (!src) return null;
    const w = src.realWidth, h = src.realHeight;
    let made = false;
    if (FINE_NATIVE[key] && (!frameName || frameName === '__BASE')) { try { FINE_NATIVE[key](scene, nk, f); made = T.exists(nk); } catch (e) { made = false; } }
    if (!made && !pmResample(scene, src, nk, f)) return null;
    // the copy's frame claims the original size; its UVs cover the whole finer image
    const fr = T.getFrame(nk), W = fr.source.width, H = fr.source.height;
    fr.setSize(w, h, 0, 0); fr.setUVs(W, H, 0, 0, 1, 1); fr.source.resolution = W / w;
    fr.pmFine = f;
  }
  return T.getFrame(nk);
}

// the enemies' redraw (main.js densTex), but keeping see-through art see-through and without forcing an outline
function pmResample(scene, fr, nk, f) {
  try {
    const w = fr.cutWidth, h = fr.cutHeight, W = Math.max(1, Math.round(w * f)), H = Math.max(1, Math.round(h * f));
    const sc = document.createElement('canvas'); sc.width = w; sc.height = h;
    const sx = sc.getContext('2d'); sx.drawImage(fr.source.image, fr.cutX, fr.cutY, w, h, 0, 0, w, h);
    const S = sx.getImageData(0, 0, w, h).data, op = i => S[i * 4 + 3] > 128;
    const lum = i => S[i * 4] * 0.299 + S[i * 4 + 1] * 0.587 + S[i * 4 + 2] * 0.114;
    const cnt = new Map(), dark = new Map();
    let soft = 0, solid = 0;
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const i = y * w + x, a = S[i * 4 + 3]; if (a === 0) continue;
      if (a < 250) soft++; else solid++;
      if (!op(i)) continue;
      const c = (S[i * 4] << 16) | (S[i * 4 + 1] << 8) | S[i * 4 + 2]; cnt.set(c, (cnt.get(c) || 0) + 1);
      const edge = x === 0 || y === 0 || x === w - 1 || y === h - 1 || !op(i - 1) || !op(i + 1) || !op(i - w) || !op(i + w);
      if (edge && lum(i) < 90) dark.set(c, (dark.get(c) || 0) + 1);
    }
    const pal = [...cnt.entries()].sort((a, b) => b[1] - a[1]).slice(0, 64).map(e => e[0]), near = new Map();
    if (!pal.length) return false;
    let oc = -1, best = 0; for (const [c, n] of dark) if (n > best) { best = n; oc = c; }
    const outl = oc >= 0 && best > 8 && soft < solid * 0.1;          // a clean outline only on solid, outlined art
    // art with no outline (clouds, nebulae, suns, smoke, fog: mostly dithered) is SOFT: blurred over about two of its
    // pixels to find the gradient under the dither, then dithered again at the fine size between its own two nearest
    // colours, so the dither comes out in fine pixels too. Outlined art is CRISP: each fine pixel snaps to one colour.
    const SOFT = !outl, D = new Uint8ClampedArray(W * H * 4), N = 4, pad = SOFT ? 0.8 : 0.35;
    const BY = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5].map(v => (v + 0.5) / 16);
    const dist = (r, g, b, c) => { const dr = r - (c >> 16), dg = g - ((c >> 8) & 255), db = b - (c & 255); return dr * dr * 0.3 + dg * dg * 0.59 + db * db * 0.11; };
    for (let Y = 0; Y < H; Y++) for (let X = 0; X < W; X++) {
      const x0 = X / f - pad, y0 = Y / f - pad, sw = 1 / f + 2 * pad, th = BY[(Y & 3) * 4 + (X & 3)];
      let r = 0, g = 0, b = 0, a = 0, cov = 0, tot = 0;
      for (let j = 0; j < N; j++) for (let k = 0; k < N; k++) {
        const qx = Math.floor(x0 + (k + 0.5) * sw / N), qy = Math.floor(y0 + (j + 0.5) * sw / N);
        if (qx < 0 || qy < 0 || qx >= w || qy >= h) { tot++; continue; }
        tot++;
        const i = (qy * w + qx) * 4, al = S[i + 3] / 255; if (al <= 0) continue;
        r += S[i] * al; g += S[i + 1] * al; b += S[i + 2] * al; a += al; cov++;
      }
      if (a <= 0 || (SOFT ? cov / tot <= th * 0.9 + 0.05 : cov / tot <= 0.43)) continue;
      const o = Y * W + X; r /= a; g /= a; b /= a;
      const qk = ((r >> 3) << 10) | ((g >> 3) << 5) | (b >> 3);
      let nb = near.get(qk);
      if (nb === undefined) { let p1 = pal[0], p2 = pal[0], d1 = 1e9, d2 = 1e9;
        for (const c of pal) { const dd = dist(r, g, b, c); if (dd < d1) { d2 = d1; p2 = p1; d1 = dd; p1 = c; } else if (dd < d2) { d2 = dd; p2 = c; } }
        nb = [p1, p2, d1, d2]; near.set(qk, nb); }
      let pk = nb[0];
      if (SOFT && nb[1] !== nb[0]) { const t = Math.sqrt(nb[2]) / (Math.sqrt(nb[2]) + Math.sqrt(nb[3])); if (t > th) pk = nb[1]; }   // (t: 0 on the nearest colour, 0.5 halfway to the next)
      D[o * 4] = pk >> 16; D[o * 4 + 1] = (pk >> 8) & 255; D[o * 4 + 2] = pk & 255; D[o * 4 + 3] = Math.round(255 * a / cov);
    }
    if (outl) for (let Y = 0; Y < H; Y++) for (let X = 0; X < W; X++) {
      const o = Y * W + X; if (!D[o * 4 + 3]) continue;
      const on = (x, y) => x >= 0 && y >= 0 && x < W && y < H && D[(y * W + x) * 4 + 3];
      if (!on(X - 1, Y) || !on(X + 1, Y) || !on(X, Y - 1) || !on(X, Y + 1)) { D[o * 4] = oc >> 16; D[o * 4 + 1] = (oc >> 8) & 255; D[o * 4 + 2] = oc & 255; }
    }
    const t = scene.textures.createCanvas(nk, W, H); t.getContext().putImageData(new ImageData(D, W, H), 0, 0); t.refresh(); t.setFilter(Phaser.Textures.FilterMode.NEAREST);
    return true;
  } catch (e) { return false; }
}

// a real texture at f times the pixels (for the planets that draw their own way)
function pmUpscale(scene, key, nk, f) {
  if (scene.textures.exists(nk)) return nk;
  const fr = scene.textures.exists(key) && scene.textures.getFrame(key); if (!fr) return key;
  return pmResample(scene, fr, nk, f) ? nk : key;
}

// put an object on its finer frame (and keep it there whatever frame it's handed later)
function pmApply(o) {
  const f = o.__pmF, fr = o.frame; if (!f || !fr || fr.pmFine) return;
  const key = o.texture && o.texture.key; if (!key || PM_SKIP.test(key)) return;
  const ff = pmFineFrame(o.scene, key, fr.name, f); if (!ff) { o.__pmF = 0; return; }
  if (Math.abs(ff.realWidth - fr.realWidth) > 0.5 || Math.abs(ff.realHeight - fr.realHeight) > 0.5) return;
  o.frame = ff;                                     // (o.texture stays the original: keys, sizes and origins are unchanged)
}
for (const C of [Phaser.GameObjects.Image, Phaser.GameObjects.Sprite]) {
  const st = C.prototype.setTexture, sf = C.prototype.setFrame;
  C.prototype.setFrame = function (frame, us, uo) { const r = sf.call(this, frame, us, uo); if (this.__pmF) pmApply(this); return r; };
  C.prototype.setTexture = function (key, frame, us, uo) { const r = st.call(this, key, frame, us, uo); if (this.__pmF) pmApply(this); return r; };
}

const PixMatchMixin = {
  // every so often: anything (new) that's on show at more than ~1.3 screen pixels per art pixel gets its finer art
  pixMatchTick() {
    if (/[?&]nopm/.test(location.search)) return;
    if (this.state !== 'play' && this.state !== 'rescue') return;      // (not during the intro's camera moves)
    const n = this.pmN = (this.pmN || 0) + 1;
    if (!(n === 2 || n === 8 || n % 10 === 0)) return;
    const cap = n === 2 ? 1e9 : 6;                                         // (after the start: a few new ones a go, so it never stutters)
    let made = 0;
    const foes = new Set(); for (const e of this.enemies || []) if (e.spr) foes.add(e.spr);   // (the cast has its own finer redraws, and their hitboxes read their art)
    const walk = list => { for (const o of list) {
      if (made >= cap) return;
      if (o.type === 'Container' || o.type === 'Layer' || foes.has(o) || o.noPM) continue;   // (containers: Chris's rig and the like)
      if ((o.__pmF !== undefined && !(o.__pmF === 0 && n % 60 === 0 && !o.frame.pmFine && o.__pmT !== 1)) || !o.visible || !o.frame || !o.texture || (o.depth || 0) >= 19) continue;
      if (o.type !== 'Image' && o.type !== 'Sprite') { o.__pmF = 0; o.__pmT = 1; continue; }
      const key = o.texture.key; if (PM_SKIP.test(key) || o.frame.pmFine) { o.__pmF = 0; o.__pmT = 1; continue; }
      let m; try { m = o.getWorldTransformMatrix(PM_M1, PM_M2); } catch (e) { continue; }
      const s = Math.min(Math.hypot(m.a, m.b), Math.hypot(m.c, m.d));   // screen pixels per art pixel (the camera's own zoom is only ever a passing punch)
      // the finer copy has as many pixels as the art covers on screen (to a quarter), so one of its pixels is one screen pixel
      let f = s >= 1.3 ? Math.round(s * 4) / 4 : 0;
      const fr = o.frame; while (f >= 1.3 && fr.realWidth * fr.realHeight * f * f > PM_MAXPX) f -= 0.25;
      o.__pmF = f >= 1.3 ? f : 0;
      if (o.__pmF) { pmApply(o); made++; }
    } };
    walk(this.children.list);
  },
};
