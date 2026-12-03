// ===== L9 PARMESAN PRIME: the art (v2.80) =====
// A richer pixel painter (5-tone ramps, ordered dithering, grain, crystal glints, cracks, ink outline) and everything
// drawn with it: the Parmesan planet itself (stamped rind lettering, crunchy crystals, strata, fissures to a molten
// core, grated scars), the ruined imperial city on its horizon (the great palace with its cracked gold onion dome,
// minarets, a triumphal arch, a temple, a colossal statue of the King), the mining machines chewing it up (drill rigs and
// a grater crawler), the props in the street, the marble balconies you stand on, and the mining mothership in the sky.

const PPR = {                                                         // ramps, light -> dark
  MARB: [0xfffcf4, 0xf2e8d6, 0xdcceb6, 0xb6a68c, 0x7c6e5a],
  VEIN: [0xd8c8b0, 0xb8a488, 0x948064, 0x6e5c44, 0x4a3c2c],
  GOLD: [0xfff8c0, 0xffdc50, 0xe8a822, 0xb06e12, 0x6e3e08],
  PARM: [0xfff4cc, 0xf2da92, 0xd6b66a, 0xaa8a4a, 0x705628],
  RIND: [0xe0b866, 0xc0923e, 0x9a6c28, 0x704a18, 0x4a2e0c],
  RED:  [0xff8a76, 0xe63e40, 0xb41c2c, 0x7c0c1a, 0x4c0610],
  BLUE: [0x8ab0ff, 0x4a6ad8, 0x2a40a0, 0x18246a, 0x0c1240],
  STONE:[0xb8a490, 0x8e7a68, 0x6a584a, 0x4a3c32, 0x2e2420],
  STEEL:[0xf2f6fc, 0xc4ccd8, 0x8e98aa, 0x5c6476, 0x343a48],
  RUST: [0xf0a866, 0xc0763e, 0x904c24, 0x5e2e14, 0x361a0a],
  FIRE: [0xffffff, 0xfff0a0, 0xffc040, 0xff7a1a, 0xc8300a],
  INK: 0x1a1020
};
const PP_BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5].map(v => (v + 0.5) / 16 - 0.5);

function ppPaint(scene, key, w, h, paint, opts) {
  opts = opts || {};
  if (typeof SPRITE_FILES !== 'undefined' && SPRITE_FILES.has(key)) return;
  if (scene.textures.exists(key)) scene.textures.remove(key);
  const grid = new Int32Array(w * h).fill(-1);
  let seed = 1; for (const ch of key) seed = (seed * 31 + ch.charCodeAt(0)) % 2147483647;
  const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const hash = (x, y) => { let n = (x * 374761393 + y * 668265263 + seed) | 0; n = (n ^ (n >>> 13)) * 1274126177 | 0; return ((n ^ (n >>> 16)) >>> 0) / 4294967296; };
  const set = (x, y, c) => { x |= 0; y |= 0; if (x >= 0 && y >= 0 && x < w && y < h) grid[y * w + x] = c; };
  const get = (x, y) => (x < 0 || y < 0 || x >= w || y >= h) ? -1 : grid[y * w + x];
  // light l in [-1, 1] -> a dithered tone from the ramp
  const tone = (ramp, l, x, y, grain) => { const n = ramp.length; let t = (1 - l) / 2 * (n - 1) + PP_BAYER[(y & 3) * 4 + (x & 3)] * 0.9 + (grain ? (hash(x, y) - 0.5) * grain : 0); return ramp[Math.max(0, Math.min(n - 1, Math.round(t)))]; };
  const LX = -0.55, LY = -0.75;
  const api = {
    rnd, hash, set, get, tone,
    // a lit ellipse (a sphere-ish blob)
    ell(cx, cy, rx, ry, ramp, o) { o = o || {};
      for (let y = Math.floor(cy - ry); y <= Math.ceil(cy + ry); y++) for (let x = Math.floor(cx - rx); x <= Math.ceil(cx + rx); x++) {
        const nx = (x + 0.5 - cx) / rx, ny = (y + 0.5 - cy) / ry, d = nx * nx + ny * ny; if (d > 1) continue;
        if (!Array.isArray(ramp)) { set(x, y, ramp); continue; }
        const l = (LX * nx + LY * ny) * 0.9 + 0.35 * (1 - d) + (o.bias || 0); set(x, y, tone(ramp, l, x, y, o.grain));
      } },
    // a vertical cylinder (columns, towers): lit from the left
    cyl(x0, y0, x1, y1, ramp, o) { o = o || {};
      for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) { const nx = ((x + 0.5 - x0) / (x1 - x0 + 1)) * 2 - 1; const l = -0.85 * nx + 0.3 * (1 - nx * nx) - 0.15 + (o.bias || 0) + (o.vgrad ? -o.vgrad * (y - y0) / (y1 - y0 + 1) : 0); set(x, y, tone(ramp, l, x, y, o.grain)); } },
    // a flat face at a fixed light (with an optional top-to-bottom fade)
    box(x0, y0, x1, y1, ramp, l, o) { o = o || {}; for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) set(x, y, tone(ramp, l - (o.vgrad || 0) * (y - y0) / Math.max(1, y1 - y0) + (o.hgrad || 0) * (x - x0) / Math.max(1, x1 - x0), x, y, o.grain)); },
    // a polygon lit by a fixed light (or by its own bounding-box normal when l is undefined)
    poly(pts, ramp, l, o) { o = o || {};
      let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9; for (const [x, y] of pts) { x0 = Math.min(x0, x); y0 = Math.min(y0, y); x1 = Math.max(x1, x); y1 = Math.max(y1, y); }
      const cx = (x0 + x1) / 2, cy = (y0 + y1) / 2, hw = Math.max(1, (x1 - x0) / 2), hh = Math.max(1, (y1 - y0) / 2);
      for (let y = Math.floor(y0); y <= Math.ceil(y1); y++) for (let x = Math.floor(x0); x <= Math.ceil(x1); x++) {
        const px = x + 0.5, py = y + 0.5; let inside = false;
        for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) { const [xi, yi] = pts[i], [xj, yj] = pts[j]; if ((yi > py) !== (yj > py) && px < (xj - xi) * (py - yi) / (yj - yi) + xi) inside = !inside; }
        if (!inside) continue;
        if (!Array.isArray(ramp)) { set(x, y, ramp); continue; }
        const ll = l !== undefined ? l - (o.vgrad || 0) * (py - y0) / Math.max(1, y1 - y0) : (LX * (px - cx) / hw + LY * (py - cy) / hh) * 0.8 + 0.1;
        set(x, y, tone(ramp, ll, x, y, o.grain));
      } },
    // an onion dome: base at (cx, by), width 2*rx, height hgt
    dome(cx, by, rx, hgt, ramp, o) {
      const pts = []; for (let k = 0; k <= 24; k++) { const u = k / 24, yy = by - hgt * u, bulge = Math.sin(Math.min(1, u * 1.25) * Math.PI) * (u < 0.8 ? 1 : 1 - (u - 0.8) * 4.5); pts.push([cx - rx * Math.max(0.04, bulge * (u < 0.5 ? 0.8 + u * 0.4 : 1)), yy]); }
      const R2 = pts.map(([x, y]) => [2 * cx - x, y]).reverse(); api.poly(pts.concat(R2), ramp, undefined, o);
      api.line([[cx, by - hgt], [cx, by - hgt - 6]], ramp[3], 1); api.ell(cx, by - hgt - 7, 2, 2, PPR.GOLD);
    },
    line(pts, c, th) { th = th || 1;
      for (let i = 0; i < pts.length - 1; i++) { const [xa, ya] = pts[i], [xb, yb] = pts[i + 1], n = Math.max(1, Math.round(Math.max(Math.abs(xb - xa), Math.abs(yb - ya))));
        for (let k = 0; k <= n; k++) { const x = Math.round(xa + (xb - xa) * k / n), y = Math.round(ya + (yb - ya) * k / n); for (let dy = 0; dy < th; dy++) for (let dx = 0; dx < th; dx++) set(x + dx, y + dy, c); } } },
    // a jagged crack: dark, with a lit lower edge (only over what's already painted)
    crack(x, y, len, ang, o) { o = o || {}; let px = x, py = y, a = ang;
      for (let i = 0; i < len; i++) { if (get(px | 0, py | 0) >= 0) { set(px, py, o.c || 0x2a1a10); if (get((px | 0) + 1, (py | 0) + 1) >= 0 && hash(i, len) < 0.6) set(px + 1, py + 1, o.hi || 0xfff4dc); }
        a += (rnd() - 0.5) * 0.9; px += Math.cos(a); py += Math.sin(a);
        if (o.branch && rnd() < 0.06) api.crack(px, py, len * 0.4, a + (rnd() < 0.5 ? 1 : -1) * 0.9, { c: o.c, hi: o.hi }); } },
    // crystal glints: white flecks with a little cross
    glints(x0, y0, x1, y1, n) { for (let i = 0; i < n; i++) { const x = Math.round(x0 + rnd() * (x1 - x0)), y = Math.round(y0 + rnd() * (y1 - y0)); if (get(x, y) < 0) continue; set(x, y, 0xffffff); if (rnd() < 0.5) { for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) if (get(x + dx, y + dy) >= 0) set(x + dx, y + dy, 0xfff6d8); } } },
    // speckle what's painted in a rect with darker/lighter pits
    pits(x0, y0, x1, y1, n, dark, light) { for (let i = 0; i < n; i++) { const x = Math.round(x0 + rnd() * (x1 - x0)), y = Math.round(y0 + rnd() * (y1 - y0)); if (get(x, y) < 0) continue; set(x, y, dark); if (light && get(x + 1, y + 1) >= 0) set(x + 1, y + 1, light); } },
    // a glowing window: an arch of warm light with a dark frame
    window(x, y, ww, hh, lit) { api.poly([[x, y + hh], [x, y + ww / 2], [x + ww / 2, y], [x + ww, y + ww / 2], [x + ww, y + hh]], PPR.INK); const r = lit ? [0xfff6c0, 0xffd860, 0xffa830, 0xe86a18, 0xa83a0a] : [0x3a2a30, 0x2a1e26, 0x1e141c, 0x140c12, 0x0a0608]; api.box(x + 1, y + Math.ceil(ww / 2), x + ww - 1, y + hh - 1, r, lit ? 0.7 : 0, { vgrad: lit ? 1.2 : 0 }); api.poly([[x + 1, y + ww / 2 + 1], [x + ww / 2, y + 1], [x + ww - 1, y + ww / 2 + 1]], r[lit ? 1 : 2]); },
    // a little rat-crown emblem
    crown(cx, cy, s) { api.poly([[cx - 5 * s, cy], [cx - 5 * s, cy - 6 * s], [cx - 2.5 * s, cy - 3 * s], [cx, cy - 7 * s], [cx + 2.5 * s, cy - 3 * s], [cx + 5 * s, cy - 6 * s], [cx + 5 * s, cy]], PPR.GOLD); api.set(cx, cy - 4 * s, 0xd62828); },
  };
  paint(api, w, h);
  // ink outline
  for (let pass = 0; pass < (opts.outline === undefined ? 1 : opts.outline); pass++) {
    const src = grid.slice(), at = (x, y) => (x < 0 || y < 0 || x >= w || y >= h) ? -1 : src[y * w + x];
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (src[y * w + x] < 0 && (at(x - 1, y) >= 0 || at(x + 1, y) >= 0 || at(x, y - 1) >= 0 || at(x, y + 1) >= 0)) grid[y * w + x] = PPR.INK;
  }
  const tex = scene.textures.createCanvas(key, w, h), ctx = tex.getContext(), img = ctx.createImageData(w, h), D = img.data;
  for (let i = 0; i < w * h; i++) { const c = grid[i]; if (c < 0) continue; D[i * 4] = (c >> 16) & 255; D[i * 4 + 1] = (c >> 8) & 255; D[i * 4 + 2] = c & 255; D[i * 4 + 3] = opts.alpha ? Math.round(opts.alpha * 255) : 255; }
  ctx.putImageData(img, 0, 0); tex.refresh();
}

// ---------------------------------------------------------------- the planet itself
function makeParmPlanet(scene, key, Rw, opt) {
  // (v3.199) REPAINTED AS A REAL WHEEL OF PARMESAN. The old one was dithered and speckled all over, so it read as
  // sand and the stamped rind was lost in the noise. Now it's bold and clean, cartoon-flat with hard shapes:
  //  - the city layer: a marble street paved on top (slabs and joints, a gold kerb), then a thick waxy golden RIND
  //    stamped PARMESAN PRIME in big pin-dots (the way a real wheel is branded), in three flat tones;
  //  - under it the PASTE: broken into craggy chunks the way Parmesan snaps (a Voronoi of flat-toned lumps with dark
  //    cracks between them and a lit edge), studded with clusters of white crystals;
  //  - the mines: raw paste raked into rows by the graters; the crystal core: a cold crust of pale blue facets; the
  //    molten heart: a scorched crust cracked through with fire.
  const LY = (opt && opt.layer) || 0;
  if (scene.textures.exists(key)) return;
  const S = Math.round(Rw), c = S / 2, rad = S / 2 - 1;
  const tex = scene.textures.createCanvas(key, S, S), ctx = tex.getContext(), img = ctx.createImageData(S, S), D = img.data;
  let sd = 9191; const rnd = () => (sd = (sd * 16807) % 2147483647) / 2147483647;
  const hash = (x, y) => { let n = (x * 374761393 + y * 668265263 + 777) | 0; n = (n ^ (n >>> 13)) * 1274126177 | 0; return ((n ^ (n >>> 16)) >>> 0) / 4294967296; };
  const hx = v => [(v >> 16) & 255, (v >> 8) & 255, v & 255];
  const PARM = [0xfff6d4, 0xf6e2a0, 0xe6c878, 0xb8924a, 0x7a5a28].map(hx), RIND = [0xf0c870, 0xd8a444, 0xb47e2c, 0x80541a, 0x4a2e0c].map(hx), MARB = PPR.MARB.map(hx), GOLDC = PPR.GOLD.map(hx);
  const CORE = [0xfff6c0, 0xffd860, 0xffa030, 0xe8601a, 0xa8300a].map(hx), CRY = [0xffffff, 0xdcf8ff, 0xa4e0f0, 0x5eaccc, 0x2c6c90].map(hx), INK = hx(0x3a220a);
  // chunks: the nearest and second-nearest of a jittered grid of points (d2 - d1 is small along the cracks between lumps)
  const vor = (x, y, CS) => { const gx = Math.floor(x / CS), gy = Math.floor(y / CS); let d1 = 1e9, d2 = 1e9, id = 0, py1 = 0;
    for (let j = -1; j <= 1; j++) for (let k = -1; k <= 1; k++) { const cx2 = gx + k, cy2 = gy + j, px = (cx2 + 0.15 + 0.7 * hash(cx2 * 7 + 1, cy2 * 13 + 5)) * CS, py = (cy2 + 0.15 + 0.7 * hash(cx2 * 11 + 3, cy2 * 5 + 9)) * CS, dd = Math.hypot(x - px, y - py);
      if (dd < d1) { d2 = d1; d1 = dd; id = hash(cx2 * 3 + 17, cy2 * 19 + 2); py1 = py; } else if (dd < d2) d2 = dd; }
    return [d2 - d1, id, y - py1]; };
  const FONT = { P: ['111', '101', '111', '100', '100'], A: ['010', '101', '111', '101', '101'], R: ['110', '101', '110', '101', '101'], M: ['10001', '11011', '10101', '10001', '10001'],
    E: ['111', '100', '110', '100', '111'], S: ['111', '100', '111', '001', '111'], N: ['1001', '1101', '1011', '1001', '1001'], I: ['1', '1', '1', '1', '1'], O: ['111', '101', '101', '101', '111'], ' ': ['00', '00', '00', '00', '00'],
    '*': ['00000', '00000', '00000', '00000', '00000'] };
  let starC = 0;
  const cols = []; for (const ch of 'PARMESAN PRIME * ') { const F = FONT[ch]; if (ch === '*') starC = cols.length + 2.5; for (let k = 0; k < F[0].length; k++) cols.push(F.map(r => r[k] === '1')); cols.push([false, false, false, false, false]); }
  const ST = LY === 0 ? 5 : 0, KERB = LY === 0 ? 1.6 : 0, R0 = ST + KERB, RB = LY === 0 ? 27 : 0, pitch = 4.3;       // the street, its gold kerb, the rind (texture px: 1 = 2 on screen)
  const ring = 2 * Math.PI * (rad - R0 - RB / 2), reps = Math.max(1, Math.round(ring / (cols.length * pitch))), pitchA = 2 * Math.PI / (cols.length * reps);
  const scars = []; for (let k = 0; k < 5; k++) scars.push([rnd() * Math.PI * 2, 0.1 + rnd() * 0.14]);              // where the rasp has raked the paste into rows
  const coreR = LY === 3 ? rad * 0.78 : LY === 2 ? 92 : 64;
  for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
    const dx = x + 0.5 - c, dy = y + 0.5 - c, r = Math.hypot(dx, dy); if (r > rad) continue;
    const d = rad - r, a = Math.atan2(dy, dx), b = PP_BAYER[(y & 3) * 4 + (x & 3)], i = (y * S + x) * 4;
    let col;
    if (d < 1.1) col = INK;                                                                       // a hand-drawn outline round the whole wheel
    else if (d < ST) { const arc = (a + Math.PI) * rad; col = (arc % 12) < 1 ? MARB[3] : d < 2.4 ? MARB[0] : d < ST - 1 ? MARB[1] : MARB[3]; }   // the paved street
    else if (d < R0) col = d < ST + 0.8 ? GOLDC[1] : GOLDC[3];                                    // its gold kerb
    else if (d < R0 + RB) {                                                                       // THE RIND
      const dr = d - R0, q = dr + b * 1.6;
      let t = q < 2.2 ? 0 : q < RB * 0.5 ? 1 : q < RB - 3 ? 2 : 3;
      if (hash(x >> 1, y >> 1) < 0.012) t = Math.min(4, t + 1);                                   // the odd pore
      const ai = Math.floor((a + Math.PI) / pitchA), ci = ai % cols.length, aC = (ai + 0.5) * pitchA - Math.PI, row = Math.floor((dr - 3) / pitch);
      if (row >= 0 && row < 5 && cols[ci] && cols[ci][row]) {                                     // a stamped pin-dot: a dark pit with a lit lip under it
        const dc = (row + 0.5) * pitch + 3, ddx = (a - aC) * r, ddy = dr - dc, dd = Math.hypot(ddx, ddy);
        if (dd < 1.75) t = dd < 1.15 ? 4 : (ddy > 0 ? 0 : 3);
      }
      if (dr > RB - 1.2) t = 4;                                                                   // the line where rind meets paste
      col = RIND[t];
    } else if (r < coreR) {                                                                       // the molten core
      const t = r / coreR * 3.4 + ((hash(x >> 2, y >> 2) - 0.5) * 0.8) + b; col = CORE[Math.max(0, Math.min(4, Math.round(t)))];
    } else {                                                                                      // THE PASTE
      const dp = d - R0 - RB, V = vor(x, y, 20);
      let t = V[1] < 0.3 ? 0 : V[1] < 0.72 ? 1 : 2;
      if (V[0] < 1.3) t = 3; else if (V[0] < 2.8 && V[2] < 0) t = Math.max(0, t - 1);             // the crack between two lumps; a lit upper edge
      let cool = false;
      if (LY === 1 && dp < 44) { const g2 = Math.floor((dp + Math.sin(a * 46) * 1.2) / 3.2) % 2; t = g2 ? 3 : (Math.floor(a * rad / 7) % 5 === 0 ? 2 : 1); if (dp < 2) t = 0; }   // the mines: raked into rows, tooth-nicked
      if (LY === 2 && dp < 32) { const F = vor(x, y, 8); t = F[0] < 0.9 ? 4 : F[1] < 0.35 ? 0 : F[1] < 0.7 ? 1 : F[2] < 0 ? 2 : 3; cool = true; }                               // the core: a cold crust of facets
      if (LY === 3 && dp < 16) { const F = vor(x, y, 11); if (F[0] < 1.2) { col = CORE[dp < 8 ? 1 : 2]; } else t = F[1] < 0.5 ? 3 : 4; }                                          // the heart: scorched, cracked with fire
      if (LY === 0 && dp < 34) for (const [sa, sw] of scars) { const da = Math.abs(((a - sa + Math.PI * 3) % (Math.PI * 2)) - Math.PI); if (da < sw) t = Math.floor(dp / 2.6) % 2 ? 3 : 1; }
      const deep = r - coreR; if (deep < 60) t += (60 - deep) / 22 + b * 0.8;                     // going dark and hot towards the core
      if (!col) col = (cool ? CRY : PARM)[Math.max(0, Math.min(4, Math.round(t)))];
      // crystals: tight little clusters of white (many more of them down in the core)
      const cx3 = Math.floor(x / 3), cy3 = Math.floor(y / 3), hc = hash(cx3 * 5 + 1, cy3 * 9 + 4), cd = LY === 2 ? 0.07 : LY === 1 ? 0.03 : 0.022;
      if (hc < cd && (x % 3) < 2 && (y % 3) < 2 && deep > 30 && !(LY === 3 && dp < 16)) col = ((x % 3) + (y % 3) === 0) ? [255, 255, 255] : (cool ? CRY[1] : [255, 248, 224]);
    }
    D[i] = col[0]; D[i + 1] = col[1]; D[i + 2] = col[2]; D[i + 3] = 255;
  }
  ctx.putImageData(img, 0, 0);
  // fissures from the core towards the surface, glowing deep down
  ctx.lineCap = 'square';
  for (let k = 0; k < (LY === 2 ? 22 : LY === 1 ? 16 : 10); k++) {
    let a = rnd() * Math.PI * 2, r0 = 66 + rnd() * 20, len = 50 + rnd() * Math.max(20, rad - R0 - RB - 170);
    let px = c + Math.cos(a) * r0, py = c + Math.sin(a) * r0;
    for (let s2 = 0; s2 < len; s2 += 3) {
      const nx = px + Math.cos(a) * 3, ny = py + Math.sin(a) * 3, rr = Math.hypot(nx - c, ny - c), hot = Math.max(0, 1 - (rr - 60) / 120);
      ctx.strokeStyle = hot > 0.1 ? `rgba(255,${Math.round(120 + 100 * hot)},40,${0.5 + 0.5 * hot})` : 'rgba(122,90,40,0.9)'; ctx.lineWidth = hot > 0.3 ? 2 : 1;
      ctx.beginPath(); ctx.moveTo(Math.round(px), Math.round(py)); ctx.lineTo(Math.round(nx), Math.round(ny)); ctx.stroke();
      px = nx; py = ny; a += (rnd() - 0.5) * 0.5;
    }
  }
  // ---- (v3.201) WHAT'S IN THE GROUND. The cut-away under his feet was one big flat texture. Now it's a cross-section
  // of the rats' workings, like an ant farm: tunnels winding through the cheese (a dark bore, a paler back wall, a lit
  // floor), pit-props, hanging lamps with a glow, tiny rats and loaded carts, chambers at the tunnel ends piled with
  // gold or stacked with little cheeses, and ladder shafts up to the street. On the rind, between each PARMESAN PRIME,
  // a red wax seal with the crown on it. The crystal core has geodes instead: dark hollows lined with blue crystals.
  {
    const TAU2 = Math.PI * 2, P2 = (a, d) => [c + Math.cos(a) * (rad - d), c + Math.sin(a) * (rad - d)];
    const dot = (a, d, col) => { const q = P2(a, d); ctx.fillStyle = col; ctx.fillRect(Math.round(q[0] - 0.5), Math.round(q[1] - 0.5), 1, 1); };
    const blob = (a, d, r, col) => { const q = P2(a, d), x0 = Math.round(q[0]), y0 = Math.round(q[1]); ctx.fillStyle = col; for (let y = -Math.ceil(r); y <= Math.ceil(r); y++) for (let x = -Math.ceil(r); x <= Math.ceil(r); x++) if (x * x + y * y <= r * r) ctx.fillRect(x0 + x, y0 + y, 1, 1); };
    // a tiny sprite standing on (a, d): rows top to bottom, 'up' is out of the planet; drawn at half-steps so it has no holes when it's round the side
    const spr = (a, d, rows, pal) => { const hgt = rows.length; for (let j = 0; j < hgt; j += 0.5) { const row = rows[Math.floor(j)]; for (let k = 0; k < row.length; k += 0.5) { const ch = row[Math.floor(k)]; if (ch !== '.') dot(a + (k - row.length / 2) / (rad - d), d - (hgt - 1 - j), pal[ch]); } } };
    const PAL = { G: '#b8aca4', g: '#8e7e76', p: '#f08aa0', k: '#1a1018', y: '#f0b828', Y: '#fff0a0', w: '#ffffff', B: '#8a5a2a', b: '#4e3014', o: '#34323e', r: '#d0281e', c: '#f2d27a', C: '#b8903a', t: '#2a180a' };
    const RAT = ['..pG.', '.GGGk', 'pGgG.', '.p.p.'], CART = ['.yYy.', 'BBBBB', 'bBBBb', 'o...o'], HOARD = ['...Y...', '..yYy..', '.yywyy.', 'yyYyyYy'], WHEELS = ['.cc..cc.', 'cCCccCCc', 'cccccccc', 'CccCCccC'], BARREL = ['.BB.', 'BbbB', 'tttt', 'BbbB'];
    const lamp = (a, d) => { for (const [dx, dy, col] of [[-2, 0, '#8a4a14'], [2, 0, '#8a4a14'], [0, 2, '#8a4a14'], [-1, -1, '#c8701c'], [1, -1, '#c8701c'], [-1, 1, '#c8701c'], [1, 1, '#c8701c'], [-1, 0, '#ffb040'], [1, 0, '#ffb040'], [0, 1, '#ffb040'], [0, -1, '#2a180a'], [0, 0, '#fff0b0']]) dot(a + dx / (rad - d), d + dy, col); };
    if (LY <= 1) {
      const T0 = R0 + RB, NT = LY === 0 ? 17 : 11;
      for (let k = 0; k < NT; k++) {
        const a0 = k / NT * TAU2 + rnd() * 0.25, L = 0.42 + rnd() * 0.5, D = T0 + (LY === 1 ? 58 : 18) + (k % 4) * 30 + rnd() * 8, w = 4.2, k1 = 5 + rnd() * 6, p1 = rnd() * 6;
        const dAt = a => D + 6 * Math.sin(a * k1 + p1) + 3 * Math.sin(a * k1 * 2.7 + 1), n = Math.ceil(L * (rad - D) / 0.7), aAt = q => a0 + L * q / n;
        const aE = aAt(n), dE = dAt(aE) - 2;
        for (let q = 0; q <= n; q++) blob(aAt(q), dAt(aAt(q)), w + 0.8, '#3a2410');
        blob(aE, dE, 10.5, '#3a2410');                                                               // the chamber at the end
        if (k % 4 === 0 && LY === 0) { const aS = aAt(Math.round(n * 0.3)); for (let d = T0 - 1; d < dAt(aS); d += 0.5) for (const dx of [-1.5, -1, -0.5, 0, 0.5, 1, 1.5]) dot(aS + dx / (rad - d), d, Math.abs(dx) > 1 ? '#8a5a2a' : (Math.floor(d) % 3 === 0 ? '#c89a50' : '#3a2410')); }   // a ladder shaft up to the street
        for (let q = 0; q <= n; q++) blob(aAt(q), dAt(aAt(q)) - 0.3, w - 0.5, '#6a441e');
        blob(aE, dE, 9.5, '#6a441e');
        for (let q = 0; q <= n; q++) dot(aAt(q), dAt(aAt(q)) + w - 0.4, '#d8aa5c');                // the floor, lit
        for (let x = -8; x <= 8; x += 0.5) dot(aE + x / (rad - dE), dE + 8.6 - Math.abs(x) * 0.22, '#d8aa5c');
        const step = Math.round(13 / 0.7); let it = k;
        for (let q = Math.round(step * 0.6); q < n - step * 0.8; q += step, it++) {
          const a = aAt(q), fl = dAt(a) + w - 1.2, m = it % 5;
          if (m === 0) lamp(a, fl - 2 * w + 3.4);
          else if (m === 1) spr(a, fl, RAT, PAL);
          else if (m === 2) { for (let d = fl - 2 * w + 2; d <= fl; d += 0.5) { dot(a - 2 / (rad - d), d, '#2a180a'); dot(a + 2 / (rad - d), d, '#2a180a'); } for (let x = -2.5; x <= 2.5; x += 0.5) dot(a + x / (rad - fl), fl - 2 * w + 2.4, '#2a180a'); }   // a pit-prop
          else if (m === 3) spr(a, fl, CART, PAL);
          else lamp(a, fl - 2 * w + 3.4);
        }
        spr(aE, dE + 8, k % 2 ? HOARD : WHEELS, PAL); if (k % 4 === 1) spr(aE - 7 / (rad - dE), dE + 7.5, BARREL, PAL); lamp(aE, dE - 6);
        if (k % 2) spr(aE + 7 / (rad - dE), dE + 7.5, RAT, PAL);
      }
    }
    if (LY === 2) for (let k = 0; k < 12; k++) {                                                   // geodes
      const a = k / 12 * TAU2 + rnd() * 0.3, d = 44 + rnd() * 70, r = 6 + rnd() * 4;
      blob(a, d, r + 1, '#0a1626'); blob(a, d, r, '#12304a');
      for (let j = 0; j < 14; j++) { const an = j / 14 * TAU2, L2 = 2 + (j % 3); for (let u = 0; u <= L2; u += 0.5) { const q = P2(a, d); ctx.fillStyle = u >= L2 - 0.5 ? '#ffffff' : j % 2 ? '#a4e0f0' : '#5eaccc'; ctx.fillRect(Math.round(q[0] + Math.cos(an) * (r - u)), Math.round(q[1] + Math.sin(an) * (r - u)), 1, 1); } }
    }
    if (LY === 0) for (let rp = 0; rp < reps; rp++) {                                               // the wax seals on the rind
      const a = (rp * cols.length + starC) * pitchA - Math.PI, dC = R0 + 3 + 2.5 * pitch, CROWN = ['y.y.y', 'yYyYy', 'yyyyy'];
      for (let y = -8; y <= 8; y += 0.5) for (let x = -8; x <= 8; x += 0.5) { const dd = Math.hypot(x, y); if (dd > 8) continue;
        dot(a + x / (rad - dC), dC + y, dd > 6.8 ? '#7c0c1a' : (x + y < -5 ? '#ff8a76' : dd > 5.6 && x + y > 4 ? '#8c1020' : '#c8242e')); }
      spr(a, dC + 1.5, CROWN, PAL);
    }
  }
  tex.refresh();
}

// ---------------------------------------------------------------- the city, the machines, the props
function makeParmArt(scene) {
  if (scene.game.__parmArt) return; scene.game.__parmArt = true;
  const P = PPR;
  // --- THE GREAT PALACE: a wide hall of marble on steps, arched windows still glowing, two towers, and the great gold
  // onion dome - cracked, a chunk bitten out of it showing the iron ribs - with the rat crown on top. A corner's fallen.
  ppPaint(scene, 'ppb_palace', 220, 230, (a) => {
    a.box(10, 206, 210, 228, P.MARB, 0.1, { vgrad: 0.8 }); for (let y = 210; y < 228; y += 6) a.line([[10, y], [210, y]], P.MARB[3]);       // steps
    a.box(26, 120, 194, 206, P.MARB, 0.25, { vgrad: 0.5, grain: 0.6 });                                                                // the hall
    for (let x = 34; x < 190; x += 22) { a.cyl(x, 124, x + 8, 204, P.MARB, { grain: 0.4 }); a.box(x - 2, 120, x + 10, 124, P.MARB, 0.6); a.box(x - 2, 200, x + 10, 204, P.MARB, 0.2); }   // pilasters
    for (let x = 44; x < 180; x += 22) a.window(x, 140, 10, 26, ((x / 22) | 0) % 3 !== 1);
    a.box(20, 108, 200, 120, P.MARB, 0.5); for (let x = 22; x < 200; x += 5) a.box(x, 116, x + 2, 120, P.MARB, -0.4);                   // cornice + dentils
    a.box(20, 104, 200, 108, P.GOLD, 0.3);
    for (const tx of [26, 170]) {                                                                                                         // the towers
      a.cyl(tx, 60, tx + 24, 120, P.MARB, { grain: 0.4 }); a.window(tx + 7, 74, 10, 20, true); a.box(tx - 3, 56, tx + 27, 62, P.GOLD, 0.2);
      a.dome(tx + 12, 56, 13, 34, P.GOLD, { grain: 0.3 });
    }
    a.cyl(84, 70, 136, 108, P.MARB, { grain: 0.3 }); for (let x = 88; x < 134; x += 9) a.window(x, 80, 6, 20, true);                    // the drum
    a.box(80, 64, 140, 70, P.GOLD, 0.3);
    a.dome(110, 64, 44, 66, P.GOLD, { grain: 0.35 });                                                                                     // THE DOME
    a.poly([[122, 20], [142, 34], [148, 56], [130, 50], [126, 36]], 0x1e1410);                                                            // a bite out of it...
    for (const [x0, y0, x1, y1] of [[124, 24, 134, 52], [132, 30, 140, 54], [128, 40, 146, 44]]) a.line([[x0, y0], [x1, y1]], 0x6a5a50, 1);   // ...iron ribs inside
    a.crown(110, 2 + 8, 1.4);
    a.crack(96, 30, 30, 1.9, { c: 0x6e3e08, hi: 0xfff8c0 }); a.crack(80, 52, 18, 0.5, { c: 0x6e3e08, hi: 0xfff8c0 });
    a.poly([[180, 120], [194, 120], [194, 206], [170, 206], [176, 170]], 0x1e1410);                                                      // the fallen corner
    for (const [x, y, s] of [[176, 210, 8], [190, 214, 6], [200, 220, 9], [160, 216, 5]]) a.poly([[x - s, y + s / 2], [x - s / 2, y - s / 2], [x + s, y - s / 3], [x + s / 2, y + s / 2]], P.MARB);
    a.crack(60, 126, 40, 1.6, { branch: true, c: 0x5a4c3c }); a.crack(150, 130, 30, 1.4, { c: 0x5a4c3c });
    for (const bx of [58, 152]) { a.line([[bx, 104], [bx, 86]], 0x5a3a1a, 1); a.poly([[bx + 1, 86], [bx + 14, 86], [bx + 12, 102], [bx + 7, 98], [bx + 2, 104]], P.RED, 0.2); a.crown(bx + 7, 95, 0.5); }   // banners
    a.glints(80, 10, 140, 64, 18);
  });
  // --- a MINARET: tall, slender, lantern balconies; a section's blown out and a chain dangles from it
  ppPaint(scene, 'ppb_minaret', 60, 250, (a) => {
    a.box(8, 228, 52, 249, P.MARB, 0.1, { vgrad: 0.6 });
    a.cyl(16, 70, 44, 228, P.MARB, { grain: 0.4 });
    for (const y of [190, 130]) { a.box(10, y, 50, y + 6, P.GOLD, 0.3); for (let x = 12; x < 50; x += 5) a.box(x, y + 6, x + 1, y + 12, P.GOLD, -0.2); a.box(10, y + 12, 50, y + 14, P.GOLD, 0); }
    for (const y of [150, 204, 96]) a.window(25, y, 10, 18, y !== 96);
    a.poly([[16, 100], [30, 92], [44, 104], [44, 118], [16, 112]], 0x1e1410); a.line([[30, 112], [32, 124], [29, 136]], 0x8a8a92, 1);    // blown out; a chain
    a.box(12, 64, 48, 70, P.GOLD, 0.3); a.cyl(20, 40, 40, 64, P.MARB); a.window(26, 46, 8, 14, true);
    a.poly([[18, 40], [30, 2], [42, 40]], P.GOLD, undefined, { grain: 0.3 }); a.crown(30, 6, 0.6);
    a.crack(22, 160, 40, 1.4, { c: 0x5a4c3c }); a.glints(18, 4, 42, 40, 8);
  });
  // --- the TRIUMPHAL ARCH, a relief of the King on it, its top half broken away
  ppPaint(scene, 'ppb_arch', 180, 160, (a) => {
    a.box(6, 30, 174, 158, P.MARB, 0.25, { vgrad: 0.6, grain: 0.5 });
    a.poly([[56, 158], [56, 96], [90, 62], [124, 96], [124, 158]], 0x1e1410);                                                            // the archway
    a.poly([[60, 158], [60, 98], [90, 68], [120, 98], [120, 158]], [0x3a1e18, 0x2e1812, 0x24120e, 0x1a0c0a, 0x120806], 0);
    for (const x of [16, 36, 136, 156]) { a.cyl(x, 40, x + 10, 156, P.MARB, { grain: 0.3 }); a.box(x - 3, 36, x + 13, 42, P.GOLD, 0.3); }
    a.box(60, 34, 120, 58, P.VEIN, 0.3); a.ell(90, 46, 9, 9, P.MARB); a.crown(90, 38, 0.9); a.poly([[96, 44], [110, 48], [96, 52]], P.MARB);   // the King in relief
    a.box(4, 22, 176, 34, P.GOLD, 0.25); for (let x = 6; x < 176; x += 6) a.box(x, 30, x + 3, 34, P.GOLD, -0.5);
    a.poly([[4, 22], [4, 6], [30, 2], [50, 14], [64, 6], [70, 22]], P.MARB, 0.2); a.poly([[110, 22], [118, 10], [140, 14], [150, 4], [176, 10], [176, 22]], P.MARB, 0.2);   // what's left of the attic
    a.crack(40, 60, 50, 1.3, { branch: true, c: 0x5a4c3c }); a.crack(150, 50, 40, 1.8, { c: 0x5a4c3c });
  });
  // --- the TEMPLE: a pediment with the rat crown, six columns - two snapped - and a fallen roof beam
  ppPaint(scene, 'ppb_temple', 220, 150, (a) => {
    a.box(4, 132, 216, 149, P.MARB, 0.1, { vgrad: 0.7 });
    a.box(24, 52, 196, 132, [0x6a4a3a, 0x4a3228, 0x34221c, 0x241612, 0x160c0a], 0.2);                                                    // the dark inside
    for (let i = 0; i < 6; i++) { const x = 20 + i * 34, broke = i === 2 || i === 4, top = broke ? 92 + i * 3 : 52; a.cyl(x, top, x + 14, 132, P.MARB, { grain: 0.4 }); for (let f = x + 3; f < x + 13; f += 3) a.line([[f, top + 2], [f, 130]], P.MARB[3]);
      if (broke) a.poly([[x, top], [x + 4, top - 6], [x + 9, top - 2], [x + 14, top - 8], [x + 14, top]], P.MARB); else { a.box(x - 3, 46, x + 17, 52, P.GOLD, 0.3); a.ell(x + 7, 50, 8, 3, P.GOLD); } }
    a.poly([[10, 46], [110, 8], [210, 46]], P.MARB, 0.3); a.poly([[26, 42], [110, 14], [194, 42]], P.VEIN, 0.1); a.crown(110, 34, 1.3);
    a.box(8, 44, 212, 48, P.GOLD, 0.3);
    a.poly([[150, 46], [210, 46], [214, 58], [160, 60]], 0x1e1410);                                                                       // a bite out of the roof
    a.poly([[96, 132], [168, 116], [170, 122], [98, 138]], P.MARB, 0.2);                                                                  // a fallen beam
    a.crack(60, 20, 40, 0.3, { c: 0x5a4c3c }); a.glints(20, 40, 200, 52, 10);
  });
  // --- the COLOSSAL STATUE of the King, scaffolded, an arm gone, a miner's ladder up it
  ppPaint(scene, 'ppb_statue', 130, 260, (a) => {
    a.box(14, 226, 116, 259, P.MARB, 0.15, { vgrad: 0.6 }); a.box(10, 220, 120, 228, P.GOLD, 0.3); a.box(30, 236, 100, 246, P.GOLD, 0.0);
    a.poly([[30, 220], [38, 110], [92, 110], [100, 220]], P.RED, undefined, { grain: 0.3 }); a.poly([[30, 220], [38, 110], [48, 110], [44, 220]], P.MARB); a.poly([[100, 220], [92, 110], [82, 110], [86, 220]], P.MARB);
    for (let y = 120; y < 216; y += 12) a.set(40 + (y % 3), y, P.INK);
    a.ell(65, 92, 26, 28, P.MARB, { grain: 0.3 }); a.ell(66, 60, 22, 20, P.PARM, { grain: 0.4 }); a.poly([[78, 52], [110, 64], [78, 74]], P.PARM); a.ell(110, 64, 4, 3, 0xd89a8a);
    a.ell(52, 40, 8, 10, P.PARM); a.ell(74, 56, 4, 4, 0x2a1a10); a.set(75, 55, 0xffffff);
    a.poly([[44, 44], [46, 26], [56, 36], [66, 20], [76, 36], [86, 26], [88, 44]], P.GOLD); a.set(66, 30, 0xd62828);
    a.line([[90, 96], [116, 70], [124, 40]], P.PARM[1], 7); a.ell(124, 36, 6, 6, P.GOLD);                                                 // the pointing arm
    a.poly([[34, 110], [24, 132], [30, 136], [40, 118]], P.PARM); a.poly([[24, 132], [20, 140], [30, 142]], 0x1e1410);                     // the other one: snapped off
    for (const x of [8, 120]) { a.line([[x, 258], [x, 90]], P.RUST[2], 2); for (let y = 100; y < 250; y += 16) a.line([[x, y], [x + (x < 60 ? 16 : -16), y + 8]], P.RUST[3], 1); }   // scaffolding
    for (let y = 120; y < 220; y += 20) a.box(4, y, 26, y + 2, P.RUST, 0.2);
    a.crack(60, 70, 30, 1.6, { c: 0x6e5428 }); a.crack(70, 140, 50, 1.4, { branch: true, c: 0x5a1020 }); a.glints(44, 40, 90, 70, 10);
  });
  // --- a MINING DRILL RIG: a rusty girder tower, smokestacks, hazard stripes, the King's crown on it, and the great drill
  // bit chewing into the ground (2 frames: the spiral turning)
  for (const f of [0, 1]) ppPaint(scene, 'ppb_drill' + (f ? '_b' : ''), 120, 220, (a) => {
    for (const x of [14, 100]) a.box(x, 30, x + 6, 168, P.RUST, 0.1, { grain: 0.5 });
    for (let y = 40; y < 166; y += 18) { a.line([[18, y], [102, y + 16]], P.RUST[2], 2); a.line([[102, y], [18, y + 16]], P.RUST[3], 2); }
    a.box(8, 20, 112, 34, P.STEEL, 0.2); for (let x = 10; x < 112; x += 8) a.poly([[x, 34], [x + 4, 34], [x + 8, 20], [x + 4, 20]], 0xffd23f); a.crown(60, 30, 0.9);
    a.cyl(20, 0, 32, 20, P.STEEL); a.cyl(84, 4, 96, 20, P.STEEL); a.box(18, 0, 34, 3, P.RUST, 0); a.box(82, 4, 98, 7, P.RUST, 0);   // smokestacks
    a.box(30, 120, 90, 150, P.STEEL, 0.15); a.window(40, 126, 10, 18, true); a.window(70, 126, 10, 18, true);                        // the engine house
    a.cyl(50, 150, 70, 170, P.STEEL); a.poly([[34, 170], [86, 170], [60, 219]], P.STEEL, undefined);                                  // the drill bit
    for (let k = 0; k < 6; k++) { const y = 172 + k * 8 + f * 4; const hw = 26 * (1 - (y - 170) / 49); a.line([[60 - hw, y], [60 + hw, y + 6]], P.STEEL[4], 2); }
    a.ell(60, 216, 20, 5, P.PARM);
  });
  // --- a GRATER CRAWLER: a box grater the size of a house on caterpillar tracks, shaving a hill, shavings piling up
  ppPaint(scene, 'ppb_grater', 200, 150, (a) => {
    a.ell(40, 140, 40, 18, P.PARM, { grain: 0.6 }); for (let i = 0; i < 26; i++) { const x = 10 + a.rnd() * 60, y = 124 + a.rnd() * 20; a.line([[x, y], [x + 3, y - 2], [x + 5, y]], P.PARM[0]); }   // the pile of shavings
    a.box(70, 112, 196, 146, P.STEEL, 0.1); for (let x = 74; x < 196; x += 12) a.ell(x + 4, 129, 6, 6, P.STEEL); a.box(70, 112, 196, 116, P.RUST, 0.3);   // tracks
    a.poly([[80, 112], [100, 14], [170, 14], [190, 112]], P.STEEL, undefined, { grain: 0.2 });                                        // the grater body
    for (let y = 24; y < 106; y += 10) for (let x = 0; x < 6; x++) { const xx = 96 + x * 14 - (y - 24) * 0.06, yy = y; a.ell(xx, yy, 3.5, 2.2, 0x2a2e38); a.line([[xx - 3, yy - 2], [xx + 3, yy - 2]], 0xffffff); }
    a.box(118, 2, 152, 14, P.RUST, 0.2); a.crown(135, 12, 0.9);
    a.poly([[78, 100], [40, 118], [46, 124], [84, 108]], P.STEEL);                                                                    // the chute
    a.glints(96, 20, 176, 104, 14);
  });
  // --- the MINING MOTHERSHIP in the sky: rusty, crowned, its belly lit, cables hanging down to the Rasp
  ppPaint(scene, 'ppb_ship', 280, 110, (a) => {
    a.ell(140, 60, 136, 30, P.RUST, { grain: 0.5 }); a.ell(140, 50, 110, 18, P.STEEL, { grain: 0.3 });
    a.poly([[4, 60], [30, 44], [30, 76]], P.GOLD); a.crown(70, 40, 1.4); a.crown(210, 40, 1.4);
    for (let x = 40; x < 250; x += 18) a.window(x, 62, 8, 12, true);
    a.box(110, 82, 170, 96, P.STEEL, 0.1); a.ell(140, 98, 14, 8, [0xfff6c0, 0xffd860, 0xffa830, 0xe86a18, 0xa83a0a]);
    for (const x of [116, 164]) a.line([[x, 96], [x - 6, 109]], 0x5a6272, 2);
    a.crack(60, 70, 30, 0.2, { c: 0x361a0a }); a.crack(220, 64, 20, 0.6, { c: 0x361a0a });
  });
  // (v2.85) Parmesan shavings off the Royal Rasp: a curled ribbon, and a flat flake
  ppPaint(scene, 'ppshave', 16, 12, (a) => { for (let k = 0; k < 22; k++) { const t = k / 21 * 5.2, r = 5.5 - t * 0.7, x = 8 + Math.cos(t) * r, y = 6 + Math.sin(t) * r * 0.75; a.ell(x, y, 1.6, 1.4, P.PARM); } a.set(5, 3, 0xffffff); });
  ppPaint(scene, 'ppshave2', 12, 8, (a) => { a.poly([[1, 6], [3, 1], [10, 2], [11, 6], [6, 7]], P.PARM); a.set(4, 3, 0xfff8e0); });
  // ---- the street: props you walk past
  ppPaint(scene, 'ppstatue2', 70, 130, (a) => {                                    // a statue of the King on a plinth, an arm off, cracked
    a.box(8, 104, 62, 129, P.MARB, 0.15, { vgrad: 0.6 }); a.box(4, 98, 66, 106, P.GOLD, 0.3); a.box(18, 112, 52, 118, P.GOLD, 0);
    a.poly([[18, 98], [22, 50], [48, 50], [52, 98]], P.MARB, undefined, { grain: 0.4 }); a.poly([[22, 98], [24, 60], [30, 60], [28, 98]], P.MARB[1]);
    a.ell(35, 38, 13, 13, P.MARB, { grain: 0.3 }); a.poly([[42, 32], [58, 38], [42, 44]], P.MARB); a.ell(30, 26, 4, 6, P.MARB); a.ell(38, 35, 2, 2, P.MARB[4]);
    a.poly([[24, 30], [26, 18], [31, 25], [35, 14], [39, 25], [44, 18], [46, 30]], P.GOLD); a.set(35, 20, 0xd62828);
    a.line([[48, 58], [62, 44], [64, 30]], P.MARB[1], 4); a.ell(64, 26, 4, 4, P.GOLD);
    a.poly([[18, 58], [12, 66], [16, 70], [22, 62]], P.MARB); a.ell(10, 120, 6, 4, P.MARB);                                    // stump; the arm on the ground
    a.crack(30, 50, 40, 1.5, { branch: true, c: 0x5a4c3c }); a.glints(26, 18, 46, 32, 6);
  });
  ppPaint(scene, 'ppcol2', 36, 110, (a) => {                                       // a fluted column, gold acanthus capital, cracked
    a.box(2, 100, 34, 109, P.MARB, 0.2); a.box(4, 94, 32, 100, P.MARB, 0.5);
    a.cyl(7, 24, 29, 94, P.MARB, { grain: 0.3 }); for (let x = 10; x < 28; x += 4) a.line([[x, 26], [x, 92]], P.MARB[3]);
    a.box(2, 16, 34, 24, P.GOLD, 0.3); for (let x = 4; x < 34; x += 6) a.ell(x, 14, 4, 5, P.GOLD); a.box(0, 6, 36, 10, P.MARB, 0.4);
    a.crack(18, 40, 40, 1.6, { c: 0x5a4c3c, branch: true });
  });
  ppPaint(scene, 'ppcolbroke', 40, 70, (a) => {                                    // a snapped column with its drum fallen beside it
    a.box(2, 60, 30, 69, P.MARB, 0.2); a.cyl(6, 20, 26, 60, P.MARB, { grain: 0.3 }); for (let x = 9; x < 25; x += 4) a.line([[x, 22], [x, 58]], P.MARB[3]);
    a.poly([[6, 20], [10, 12], [15, 18], [20, 8], [26, 20]], P.MARB); a.ell(33, 63, 7, 6, P.MARB);
  });
  ppPaint(scene, 'ppbanner2', 46, 120, (a) => {                                    // a royal banner on a gold pole, tattered, embroidered crest, tassels
    a.line([[6, 119], [6, 6]], P.GOLD[3], 3); a.ell(7, 5, 4, 4, P.GOLD);
    a.box(8, 10, 44, 14, P.GOLD, 0.3);
    a.poly([[9, 14], [43, 14], [42, 70], [36, 62], [32, 84], [26, 66], [20, 90], [16, 70], [9, 78]], P.RED, undefined, { grain: 0.4 });
    a.ell(26, 36, 9, 10, P.GOLD); a.ell(26, 36, 6, 7, P.RED); a.crown(26, 40, 0.8);
    for (const [x, y] of [[12, 78], [42, 70]]) { a.line([[x, y], [x, y + 8]], P.GOLD[2]); a.ell(x, y + 9, 2, 2, P.GOLD); }
    a.poly([[30, 20], [38, 28], [34, 30]], 0x1e1410);                                                                           // a moth hole
  });
  for (let f = 0; f < 3; f++) ppPaint(scene, 'ppflame' + f, 16, 26, (a) => { const sw = [0, 2, -2][f]; a.poly([[8 + sw, 0], [15, 15], [13, 24], [8, 25], [3, 24], [1, 15]], [0xff8a2a, 0xff6a1a, 0xe8401a, 0xc0300a, 0xa01a0a], undefined); a.poly([[8 - sw, 8], [12, 17], [10, 24], [6, 24], [4, 17]], [0xffffff, 0xfff0a0, 0xffd23f, 0xffb030, 0xff9020]); }, { outline: 0 });
  ppPaint(scene, 'ppbrazier', 34, 48, (a) => {                                     // a gold tripod brazier (its flame is a separate sprite)
    a.line([[6, 47], [14, 22]], P.GOLD[3], 2); a.line([[28, 47], [20, 22]], P.GOLD[3], 2); a.line([[17, 47], [17, 22]], P.GOLD[2], 2);
    a.ell(17, 18, 15, 7, P.GOLD); a.ell(17, 14, 13, 3, [0xffd860, 0xffa830, 0xe86a18, 0xa83a0a, 0x6a1a06]);
    a.ell(4, 18, 3, 3, P.GOLD); a.ell(30, 18, 3, 3, P.GOLD); a.ell(17, 25, 4, 3, P.GOLD); a.set(17, 24, 0xd62828);
  });
  ppPaint(scene, 'ppfountain', 100, 64, (a) => {                                   // a broken fountain: a rat statue spouting, the bowl cracked, cheese pooled
    a.ell(50, 54, 46, 9, P.MARB); a.ell(50, 50, 40, 6, [0xfff0a0, 0xffd860, 0xe8b030, 0xb07a18, 0x7a4a08]);
    a.box(44, 26, 56, 50, P.MARB, 0.2); a.ell(50, 24, 10, 6, P.MARB);
    a.ell(50, 14, 7, 7, P.MARB); a.poly([[55, 12], [66, 16], [55, 19]], P.MARB); a.ell(46, 7, 3, 4, P.MARB); a.line([[66, 16], [72, 22], [74, 40]], 0xffd860, 2);
    a.poly([[84, 50], [96, 52], [92, 60], [80, 58]], 0x1e1410); a.crack(30, 52, 20, 0.1, { c: 0x5a4c3c });
  });
  ppPaint(scene, 'pprubble', 90, 36, (a) => {                                      // marble blocks, a gold dome shard, a column drum
    a.poly([[4, 35], [10, 18], [30, 14], [36, 35]], P.MARB, undefined, { grain: 0.4 }); a.poly([[30, 35], [40, 10], [60, 16], [64, 35]], P.MARB, undefined, { grain: 0.4 });
    a.poly([[56, 35], [64, 22], [82, 20], [88, 35]], P.GOLD); a.ell(22, 30, 8, 6, P.MARB); a.crack(46, 20, 12, 1.3, { c: 0x5a4c3c }); a.glints(40, 12, 86, 34, 6);
  });
  // ---- the marble balcony slabs you stand on: cornice, gold trim, dentils, a broken end
  ppPaint(scene, 'pl_marble', 124, 34, (a) => {
    a.box(2, 0, 122, 6, P.MARB, 0.6); a.box(0, 6, 124, 10, P.GOLD, 0.35); a.box(4, 10, 118, 20, P.MARB, 0.15, { vgrad: 0.4 });
    for (let x = 6; x < 118; x += 7) a.box(x, 20, x + 3, 25, P.MARB, -0.2);
    for (let x = 12; x < 118; x += 26) { a.ell(x, 15, 3, 3, P.GOLD); }
    a.poly([[100, 20], [118, 20], [114, 32], [106, 26]], P.MARB, 0.1); a.poly([[110, 0], [124, 0], [124, 10], [116, 12]], 0x1e1410);
    a.crack(30, 12, 30, 0.1, { c: 0x5a4c3c });
  });
}

// ---------------------------------------------------------------- (v2.80) the Rat Empire's finest + the Colossus, repainted
function makeParmFolk(scene) {
  if (scene.game.__parmFolk) return; scene.game.__parmFolk = true; scene.game.__colTex = true;   // (blocks the old flat versions)
  const P = PPR, FUR = [0xeef0f8, 0xc8cce0, 0x9ea4bc, 0x747a94, 0x4c5068], PINK = [0xffd6dc, 0xffacbc, 0xe27c92, 0xb05a70, 0x783a4a],
    BLK = [0x6a5a5a, 0x4a3e3e, 0x32282a, 0x221a1c, 0x140e10], TEAL = [0x8ae0d8, 0x3aa8a8, 0x1e7878, 0x0e4a4e, 0x062a2e], ROACH = [0xf0b070, 0xc0763a, 0x8a4a1e, 0x5a2a0e, 0x341606];
  // a rat's head facing right; (x,y) = the skull's centre
  const rat = (a, x, y, o) => { o = o || {};
    a.ell(x - 5, y - 7, 4, 5, PINK); a.ell(x - 5, y - 7, 2, 3, PINK[2]);                                   // ear
    a.ell(x, y, 8, 7, FUR, { grain: 0.4 }); a.poly([[x + 3, y - 4], [x + 15, y + 1], [x + 3, y + 6]], FUR, 0.1); a.ell(x + 15, y + 1, 2.2, 2, PINK);
    a.ell(x + 3, y - 2, 2.4, 2.4, o.eye || 0xff2a1a); a.set(x + 2, y - 3, 0xffffff); a.line([[x, y - 5], [x + 5, y - 4]], 0x2a2030);   // eye, a mean brow
    a.box(x + 9, y + 4, x + 10, y + 7, 0xfff8e0, 0.9); a.line([[x + 6, y + 4], [x + 12, y + 4]], 0x3a2030);
    for (let k = 0; k < 3; k++) a.line([[x + 13, y + 1], [x + 19, y - 2 + k * 2]], 0x4a4058);
  };
  // ---- ROYAL GUARD: plumed steel helmet with a gold crest, a red tunic trimmed in gold with the crown on it, chainmail
  // sleeves, a great gold-and-red tower shield, a halberd over the shoulder
  for (const f of [0, 1]) ppPaint(scene, 'ppguard' + (f ? '_b' : ''), 52, 60, (a) => {
    a.line([[9, 59], [12, 4]], 0x6a4a2a, 2); a.poly([[7, 10], [12, 0], [19, 8], [12, 15]], P.STEEL); a.poly([[12, 8], [21, 5], [19, 15]], P.STEEL);
    const lg = f ? [[17, 59], [27, 56]] : [[15, 56], [27, 59]]; for (const [x, y] of lg) { a.box(x - 2, 44, x + 2, y - 3, BLK, 0.2); a.box(x - 3, y - 3, x + 3, y, BLK, -0.3); }
    a.ell(21, 36, 11, 12, P.RED, { grain: 0.3 }); a.box(12, 41, 30, 43, P.GOLD, 0.3); a.crown(21, 36, 0.6);
    a.ell(14, 30, 4, 5, P.STEEL); a.pits(10, 26, 18, 34, 10, 0x5c6476);                                    // chainmail shoulder
    rat(a, 22, 20);
    a.poly([[13, 17], [15, 9], [22, 6], [29, 9], [31, 17]], P.STEEL); a.box(13, 15, 31, 17, P.GOLD, 0.3);  // helmet
    a.poly([[19, 7], [24, -1], [31, 0], [27, 7]], P.RED); a.poly([[22, 7], [26, 1], [29, 2], [25, 7]], P.RED[0]);   // plume
    a.ell(33, 44, 2.5, 2.5, FUR);                                                                          // the hand on the shield
    a.poly([[31, 17], [50, 17], [50, 47], [40, 57], [31, 47]], P.GOLD, undefined, { grain: 0.2 }); a.poly([[34, 21], [47, 21], [47, 45], [40, 52], [34, 45]], P.RED, undefined, { grain: 0.3 });
    a.crown(40.5, 36, 0.8); a.line([[34, 27], [47, 27]], P.GOLD[2]); for (const [x, y] of [[33, 19], [48, 19], [33, 45], [48, 45]]) a.set(x, y, 0xfff8c0);
    a.glints(31, 17, 50, 30, 3);
  });
  // ---- GRENADIER: a towering shaggy bearskin with a red plume, a blue coat with gold buttons, a white crossbelt, a
  // bandolier of rind grenades; frame b has one wound back to throw, its fuse fizzing
  for (const f of [0, 1]) ppPaint(scene, 'ppgren' + (f ? '_b' : ''), 44, 52, (a) => {
    for (const x of [16, 25]) { a.box(x - 2, 38, x + 2, 49, BLK, 0.2); a.box(x - 3, 48, x + 3, 51, BLK, -0.4); }
    a.ell(20, 30, 10, 11, P.BLUE, { grain: 0.3 }); for (const y of [24, 29, 34]) a.ell(16, y, 1.3, 1.3, P.GOLD);
    a.line([[12, 21], [28, 39]], 0xf0f0f0, 2); a.line([[12, 22], [28, 40]], 0xb8b8c0);
    for (const [x, y] of [[23, 27], [26, 31]]) a.ell(x, y, 2.6, 2.6, P.RIND);
    rat(a, 20, 16);
    a.ell(20, 4, 10, 9, BLK, { grain: 0.8 }); a.box(11, 4, 29, 11, BLK, 0, { grain: 0.8 }); a.box(11, 10, 29, 12, P.GOLD, 0.2);   // bearskin
    a.poly([[27, 2], [31, -2], [32, 6]], P.RED);
    if (f) { a.line([[26, 26], [33, 15], [36, 9]], FUR[2], 3); a.ell(37, 7, 4, 4, P.RIND, { grain: 0.5 }); a.line([[38, 3], [40, 0]], 0x6a6a72); a.set(41, 0, 0xffe060); a.set(40, -1, 0xffffff); }
    else { a.line([[26, 26], [31, 33]], FUR[2], 3); a.ell(32, 35, 2.5, 2.5, FUR); }
  });
  ppPaint(scene, 'ppgrenade', 14, 16, (a) => { a.ell(7, 10, 6, 6, P.RIND, { grain: 0.7 }); a.pits(2, 5, 12, 15, 5, P.RIND[4]); a.box(6, 1, 8, 4, P.STEEL, 0.2); a.set(7, 0, 0xffe060); });
  // ---- THE TAXMAN: fat, sneering, a tall top hat, a monocle on a gold chain, a pinstripe waistcoat with a watch chain,
  // a bulging sack of stolen cheddar, a ledger under his arm
  for (const f of [0, 1]) ppPaint(scene, 'pptax' + (f ? '_b' : ''), 50, 50, (a) => {
    const lg = f ? [[18, 49], [28, 46]] : [[15, 46], [30, 49]]; for (const [x, y] of lg) { a.box(x - 2, 40, x + 2, y - 2, BLK, 0.2); a.box(x - 3, y - 2, x + 4, y, 0x140e10); }
    a.ell(10, 25, 9, 10, [0xf0d8a0, 0xd8b878, 0xb0904e, 0x806430, 0x544018], { grain: 0.6 }); a.line([[7, 17], [13, 15]], 0x6a5428);   // the sack
    for (const [x, y] of [[6, 30], [11, 33], [14, 27]]) a.ell(x, y, 2.4, 2, P.GOLD);
    a.ell(24, 32, 14, 12, [0x6a6a7e, 0x4c4c60, 0x363648, 0x242432, 0x161620], { grain: 0.2 });          // the coat
    a.ell(25, 33, 8, 9, [0xf0e0c0, 0xd8c098, 0xb89c70, 0x8a7048, 0x5a4428]); for (let x = 19; x < 31; x += 3) a.line([[x, 25], [x, 41]], 0x8a7048);   // waistcoat, pinstripes
    a.line([[19, 34], [31, 35]], P.GOLD[1]); a.ell(31, 35, 2, 2, P.GOLD);
    a.poly([[34, 30], [44, 28], [44, 40], [34, 41]], [0x8a3a2a, 0x6a2a1e, 0x4a1a12, 0x2e0e0a, 0x1a0606], 0.1); a.line([[36, 32], [42, 31]], 0xf0e0c0);   // the ledger
    rat(a, 25, 15, { eye: 0xffd23f });
    a.ell(28, 13, 3.2, 3.2, 0xbfe8ff); a.set(27, 12, 0xffffff); a.line([[28, 16], [27, 24]], P.GOLD[1]);   // monocle
    a.box(17, -1, 31, 7, BLK, 0.2); a.box(17, 4, 31, 6, P.RED, 0.2); a.box(13, 7, 35, 9, BLK, 0);       // top hat
    a.glints(17, -1, 31, 7, 2);
  });
  // ---- COCKROACH CAVALRY: a giant glossy cockroach (wing cases, spiky legs, waving feelers) with a rat in a little gold
  // crown and a red cape riding it, lance couched
  for (const f of [0, 1]) ppPaint(scene, 'ppcav' + (f ? '_b' : ''), 76, 52, (a) => {
    for (let k = 0; k < 3; k++) { const x = 18 + k * 14, s = (k + f) % 2 ? 4 : -4; a.line([[x, 38], [x + s, 44], [x + s * 2, 51]], 0x2a1408, 2); a.set(x + s, 45, 0x8a4a1e); }
    a.ell(36, 36, 26, 9, ROACH, { grain: 0.25 }); a.poly([[14, 34], [36, 27], [58, 34], [36, 38]], ROACH, 0.5); a.line([[36, 28], [36, 44]], 0x341606);
    a.ell(26, 31, 8, 2, 0xffe0b0);                                                                            // the gloss
    a.ell(64, 38, 8, 6, ROACH); a.line([[68, 34], [74, 24], [70, 16]], 0x341606); a.line([[66, 34], [70, 22], [64, 14]], 0x341606); a.ell(67, 37, 1.6, 1.6, 0xfff4c0);
    a.poly([[24, 22], [34, 16], [38, 36], [20, 34]], P.RED, undefined, { grain: 0.3 });                     // cape
    a.ell(32, 23, 7, 8, P.STEEL); rat(a, 33, 10);
    a.poly([[27, 4], [29, -1], [32, 2], [35, -1], [38, 2], [40, -1], [40, 4]], P.GOLD);
    a.line([[30, 24], [66, 15]], 0x6a4a2a, 2); a.poly([[64, 12], [75, 15], [64, 19]], P.STEEL); a.poly([[44, 21], [50, 16], [50, 24]], P.RED);   // lance + pennant
  });
  // ---- THE PARMESAN COLOSSUS: the King carved from marble and Parmesan, his robe once painted red (flaking), an ermine
  // trim, a gold crown and sceptre; b = cracked open, three crystals blazing through
  const statue = (a, cracked) => {
    a.box(16, 146, 104, 159, P.MARB, 0.15, { vgrad: 0.6 }); a.box(12, 140, 108, 147, P.GOLD, 0.3); a.box(30, 150, 90, 154, P.GOLD, 0);
    for (const x of [38, 66]) { a.cyl(x, 112, x + 14, 140, P.PARM, { grain: 0.5 }); a.ell(x + 7, 140, 12, 5, P.PARM); }
    a.poly([[28, 58], [92, 58], [102, 122], [18, 122]], P.RED, undefined, { grain: 0.5 }); a.pits(22, 62, 98, 120, 60, P.PARM[1], P.PARM[3]);   // painted robe, flaking to the cheese
    a.poly([[24, 64], [34, 58], [42, 122], [24, 122]], P.MARB, undefined, { grain: 0.3 }); a.poly([[96, 64], [86, 58], [78, 122], [96, 122]], P.MARB, undefined, { grain: 0.3 });
    for (let y = 66; y < 120; y += 9) { a.set(30, y, P.INK); a.set(90, y + 4, P.INK); }
    a.line([[88, 70], [104, 50], [108, 28]], P.PARM[2], 7); a.ell(108, 24, 7, 7, P.GOLD); a.set(106, 21, 0xffffff);
    a.line([[32, 70], [20, 90], [24, 104]], P.PARM[2], 7); a.ell(24, 106, 5, 5, P.PARM);
    a.ell(56, 40, 22, 19, P.PARM, { grain: 0.6 }); a.poly([[68, 32], [98, 44], [68, 54]], P.PARM, 0.2); a.ell(98, 44, 4, 3.5, 0xd8a090);   // the head
    a.ell(46, 22, 8, 10, P.PARM); a.ell(46, 22, 4, 6, P.PARM[3]);
    a.ell(62, 36, 5, 4, 0x2a1a10); a.ell(63, 36, 2.6, 2.6, cracked ? 0xff3a1a : 0xc8a050); a.line([[58, 31], [67, 33]], 0x6e5428, 2);
    a.box(86, 48, 88, 53, 0xfff8e0, 0.8); a.line([[80, 48], [92, 48]], 0x6e5428);
    a.pits(36, 26, 92, 56, 30, P.PARM[3], P.PARM[0]);
    a.poly([[34, 22], [36, 6], [43, 14], [50, 0], [57, 14], [64, 6], [66, 22]], P.GOLD, undefined, { grain: 0.2 }); a.box(34, 19, 66, 23, P.GOLD, 0.2); a.ell(50, 9, 2.5, 2.5, 0xd62828);
    a.glints(36, 0, 66, 22, 6); a.glints(30, 30, 90, 140, 16);
    if (cracked) {
      for (const [x, y] of [[44, 120], [62, 78], [50, 16]]) { a.poly([[x - 9, y], [x - 3, y - 10], [x + 5, y - 8], [x + 9, y + 2], [x + 2, y + 10], [x - 7, y + 7]], P.FIRE, undefined); a.set(x - 2, y - 4, 0xffffff); }
      a.crack(30, 64, 40, 1.2, { branch: true, c: 0x3a2a10, hi: 0xffd860 }); a.crack(84, 66, 36, 1.9, { c: 0x3a2a10, hi: 0xffd860 }); a.crack(60, 26, 22, 1.2, { c: 0x3a2a10, hi: 0xffd860 }); a.crack(46, 112, 20, 2, { c: 0x3a2a10, hi: 0xffd860 });
    } else { a.crack(34, 70, 16, 1.2, { c: 0x6e5428 }); a.crack(82, 72, 16, 1.8, { c: 0x6e5428 }); }
  };
  ppPaint(scene, 'colossus', 120, 160, (a) => statue(a, false));
  ppPaint(scene, 'colossus_b', 120, 160, (a) => statue(a, true));
  ppPaint(scene, 'colhead', 84, 70, (a) => {
    a.ell(26, 16, 8, 10, P.PARM); a.ell(26, 16, 4, 6, P.PARM[3]);
    a.ell(32, 36, 22, 19, P.PARM, { grain: 0.6 }); a.poly([[44, 28], [76, 40], [44, 50]], P.PARM, 0.2); a.ell(76, 40, 4, 3.5, 0xd8a090);
    a.ell(40, 32, 5, 4, 0x2a1a10); a.ell(41, 32, 3, 3, 0xff3a1a); a.set(40, 31, 0xffffff); a.line([[35, 26], [46, 29]], 0x6e5428, 2);
    a.box(62, 44, 64, 50, 0xfff8e0, 0.8); a.pits(14, 22, 70, 52, 24, P.PARM[3], P.PARM[0]);
    a.poly([[12, 20], [14, 4], [21, 12], [28, 0], [35, 12], [42, 4], [44, 20]], P.GOLD); a.box(12, 17, 44, 21, P.GOLD, 0.2); a.ell(28, 8, 2.5, 2.5, 0xd62828);
    a.poly([[8, 50], [14, 60], [24, 55], [32, 66], [42, 58], [48, 64], [52, 50]], P.FIRE); a.crack(18, 30, 16, 1.2, { c: 0x3a2a10, hi: 0xffd860 }); a.glints(12, 0, 44, 20, 5);
  });
  ppPaint(scene, 'colrubble', 120, 70, (a) => {
    a.box(20, 56, 100, 69, P.MARB, 0.15); a.box(16, 52, 104, 58, P.GOLD, 0.3);
    a.poly([[24, 52], [34, 22], [52, 30], [60, 12], [78, 26], [92, 18], [100, 52]], P.PARM, undefined, { grain: 0.6 });
    a.poly([[36, 44], [48, 34], [58, 46]], P.RED); a.pits(28, 20, 98, 50, 30, P.PARM[3], P.PARM[0]);
    a.poly([[54, 18], [60, 10], [66, 18], [60, 26]], P.FIRE); a.crack(70, 30, 18, 1.4, { c: 0x3a2a10 });
  });
}

// ---------------------------------------------------------------- (v2.82) the statues of the King, sculpted properly
// Drawn with smooth canvas paths and gradients (so the forms are rounded and the folds flow), then crushed back down to
// the game's palette with ordered dithering and an ink outline, so they sit with the rest of the pixel art.
function ppSculpt(scene, key, w, h, s, draw, opts) {
  opts = opts || {};
  if (typeof SPRITE_FILES !== 'undefined' && SPRITE_FILES.has(key)) return;
  if (scene.textures.exists(key)) scene.textures.remove(key);
  const cv = document.createElement('canvas'); cv.width = w; cv.height = h;
  const g = cv.getContext('2d');
  let seed = 7; for (const ch of key) seed = (seed * 31 + ch.charCodeAt(0)) % 2147483647;
  const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const css = c => '#' + c.toString(16).padStart(6, '0');
  // a smooth closed (or open) curve through the points (Catmull-Rom as beziers)
  const path = (pts, open) => {
    g.beginPath(); const n = pts.length, P = i => open ? pts[Math.max(0, Math.min(n - 1, i))] : pts[(i + n) % n];
    g.moveTo(pts[0][0], pts[0][1]);
    for (let i = 0; i < (open ? n - 1 : n); i++) { const p0 = P(i - 1), p1 = P(i), p2 = P(i + 1), p3 = P(i + 2);
      g.bezierCurveTo(p1[0] + (p2[0] - p0[0]) / 6, p1[1] + (p2[1] - p0[1]) / 6, p2[0] - (p3[0] - p1[0]) / 6, p2[1] - (p3[1] - p1[1]) / 6, p2[0], p2[1]); }
    if (!open) g.closePath();
  };
  const bbox = pts => { let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9; for (const [x, y] of pts) { x0 = Math.min(x0, x); y0 = Math.min(y0, y); x1 = Math.max(x1, x); y1 = Math.max(y1, y); } return [x0, y0, x1, y1]; };
  // fill the current path lit from the upper left: 'round' (a radial highlight), 'cyl' (left to right), 'down' (top to bottom)
  const grad = (b, ramp, mode) => {
    const [x0, y0, x1, y1] = b, W = x1 - x0, H = y1 - y0; let gr;
    if (mode === 'cyl') { gr = g.createLinearGradient(x0, 0, x1, 0); [[0, 1], [0.22, 0], [0.5, 1], [0.75, 2], [1, 4]].forEach(([t, k]) => gr.addColorStop(t, css(ramp[k]))); }
    else if (mode === 'down') { gr = g.createLinearGradient(0, y0, 0, y1); [[0, 0], [0.35, 1], [0.7, 2], [1, 3]].forEach(([t, k]) => gr.addColorStop(t, css(ramp[k]))); }
    else { gr = g.createRadialGradient(x0 + W * 0.32, y0 + H * 0.28, 0, x0 + W * 0.4, y0 + H * 0.4, Math.max(W, H) * 0.85); [[0, 0], [0.22, 1], [0.46, 2], [0.7, 3], [0.95, 4]].forEach(([t, k]) => gr.addColorStop(t, css(ramp[k]))); }
    return gr;
  };
  const H = {
    g, rnd, css, path,
    ink: 0,                                                                       // when set, shapes get a carved dark contour
    edge() { if (H.ink && arguments[0] !== false) { g.strokeStyle = css(H.ink); g.lineWidth = 0.9; g.stroke(); } },
    shape(pts, ramp, mode, open) { path(pts, open); g.fillStyle = Array.isArray(ramp) ? grad(bbox(pts), ramp, mode) : css(ramp); g.fill(); if (Array.isArray(ramp)) H.edge(); },
    poly(pts, ramp, mode) { g.beginPath(); g.moveTo(pts[0][0], pts[0][1]); for (const p of pts.slice(1)) g.lineTo(p[0], p[1]); g.closePath(); g.fillStyle = Array.isArray(ramp) ? grad(bbox(pts), ramp, mode) : css(ramp); g.fill(); },
    ell(cx, cy, rx, ry, ramp, mode, rot) { g.beginPath(); g.ellipse(cx, cy, rx, ry, rot || 0, 0, Math.PI * 2); g.fillStyle = Array.isArray(ramp) ? grad([cx - rx, cy - ry, cx + rx, cy + ry], ramp, mode) : css(ramp); g.fill(); if (Array.isArray(ramp) && rx > 2.5) H.edge(); },
    rect(x, y, w2, h2, ramp, mode) { g.fillStyle = Array.isArray(ramp) ? grad([x, y, x + w2, y + h2], ramp, mode) : css(ramp); g.fillRect(x, y, w2, h2); },
    line(pts, c, wd, smooth) { if (smooth) path(pts, true); else { g.beginPath(); g.moveTo(pts[0][0], pts[0][1]); for (const p of pts.slice(1)) g.lineTo(p[0], p[1]); }
      g.strokeStyle = css(c); g.lineWidth = wd || 1; g.lineCap = 'round'; g.lineJoin = 'round'; g.stroke(); },
    // a limb or a tail: a tapering tube along a smooth curve, shaded across its width
    tube(pts, w0, w1, ramp) { const S = []; path(pts, true); // sample the curve
      const n = 60; for (let i = 0; i <= n; i++) { const t = i / n * (pts.length - 1), k = Math.min(pts.length - 2, Math.floor(t)), f = t - k, p0 = pts[Math.max(0, k - 1)], p1 = pts[k], p2 = pts[k + 1], p3 = pts[Math.min(pts.length - 1, k + 2)];
        const cr = (a, b, c, d) => 0.5 * ((2 * b) + (-a + c) * f + (2 * a - 5 * b + 4 * c - d) * f * f + (-a + 3 * b - 3 * c + d) * f * f * f); S.push([cr(p0[0], p1[0], p2[0], p3[0]), cr(p0[1], p1[1], p2[1], p3[1])]); }
      if (H.ink) { g.fillStyle = css(H.ink); S.forEach(([x, y], i) => { const r = (w0 + (w1 - w0) * i / n) / 2 + 0.8; g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); g.fill(); }); }
      for (const [k, off] of [[4, 0.08], [3, 0], [2, -0.12], [1, -0.25], [0, -0.33]]) { g.fillStyle = css(ramp[k]);
        S.forEach(([x, y], i) => { const r = (w0 + (w1 - w0) * i / n) / 2 * (1 - Math.max(0, 3 - k) * 0.2); g.beginPath(); g.arc(x + off * r, y + off * r, Math.max(0.4, r), 0, Math.PI * 2); g.fill(); }); }
    },
    // a jagged crack with a lit lower lip
    crack(x, y, len, ang, wd) { let a = ang; const pts = [[x, y]]; for (let i = 0; i < len; i += 2.5) { a += (rnd() - 0.5) * 1.1; x += Math.cos(a) * 2.5; y += Math.sin(a) * 2.5; pts.push([x, y]); }
      g.globalCompositeOperation = 'source-atop'; H.line(pts.map(([px, py]) => [px + 0.7, py + 0.8]), PPR.MARB[0], wd || 0.9); H.line(pts, PPR.INK, wd || 0.9); g.globalCompositeOperation = 'source-over'; return pts; },
    // dark weathering streaks running down from a line
    streaks(x0, x1, y, len, n, c) { g.globalCompositeOperation = 'source-atop';
      for (let i = 0; i < n; i++) { const x = x0 + rnd() * (x1 - x0), L = len * (0.4 + rnd() * 0.8), gr = g.createLinearGradient(0, y, 0, y + L); gr.addColorStop(0, css(c)); gr.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = gr; g.globalAlpha = 0.55 + rnd() * 0.3; g.fillRect(x, y, 0.8 + rnd() * 1.6, L); }
      g.globalAlpha = 1; g.globalCompositeOperation = 'source-over'; },
    // flecks scattered over what's already drawn (gold leaf flaking off, bird mess, crystal glints)
    flecks(x0, y0, x1, y1, n, c, r) { g.globalCompositeOperation = 'source-atop'; g.fillStyle = css(c);
      for (let i = 0; i < n; i++) { g.beginPath(); g.ellipse(x0 + rnd() * (x1 - x0), y0 + rnd() * (y1 - y0), (r || 1) * (0.5 + rnd()), (r || 1) * (0.4 + rnd() * 0.7), rnd() * 3, 0, Math.PI * 2); g.fill(); }
      g.globalCompositeOperation = 'source-over'; },
    cut(pts) { g.globalCompositeOperation = 'destination-out'; path(pts); g.fillStyle = '#000'; g.fill(); g.globalCompositeOperation = 'source-over'; },
  };
  g.save(); g.scale(s, s); draw(H); g.restore();
  // crush to the palette with ordered dithering
  const pal = (opts.pal || [].concat(PPR.MARB, PPR.VEIN, PPR.GOLD, PPR.RED, PPR.PARM, PPR.RUST, PPR.STEEL.slice(1), [PPR.BLUE[1], PPR.BLUE[2], PPR.INK, 0xffffff])).map(c => [(c >> 16) & 255, (c >> 8) & 255, c & 255, c]);
  const img = g.getImageData(0, 0, w, h), D = img.data, grid = new Int32Array(w * h).fill(-1), cache = new Map();
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const i = (y * w + x) * 4; if (D[i + 3] < 120) continue;
    const d = PP_BAYER[(y & 3) * 4 + (x & 3)] * 30, r = D[i] + d, gg = D[i + 1] + d, b = D[i + 2] + d, k = ((r >> 2) << 14) | ((gg >> 2) << 7) | (b >> 2);
    let best = cache.get(k); if (best === undefined) { let bd = 1e9; for (const p of pal) { const dr = r - p[0], dg = gg - p[1], db = b - p[2], dd = dr * dr * 0.3 + dg * dg * 0.59 + db * db * 0.11 + Math.abs(dr - dg - (p[0] - p[1])) * 6; if (dd < bd) { bd = dd; best = p[3]; } } cache.set(k, best); }
    grid[y * w + x] = best; }
  const src = grid.slice(), at = (x, y) => (x < 0 || y < 0 || x >= w || y >= h) ? -1 : src[y * w + x];
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (src[y * w + x] < 0 && (at(x - 1, y) >= 0 || at(x + 1, y) >= 0 || at(x, y - 1) >= 0 || at(x, y + 1) >= 0)) grid[y * w + x] = PPR.INK;
  const tex = scene.textures.createCanvas(key, w, h), ctx = tex.getContext(), out = ctx.createImageData(w, h), O = out.data;
  for (let i = 0; i < w * h; i++) { const c = grid[i]; if (c < 0) continue; O[i * 4] = (c >> 16) & 255; O[i * 4 + 1] = (c >> 8) & 255; O[i * 4 + 2] = c & 255; O[i * 4 + 3] = 255; }
  ctx.putImageData(out, 0, 0); tex.refresh();
}

// The King on his plinth, in a 100 x 200 box, facing right: fat and imperious in a porphyry cape trimmed with ermine, a
// gold-leaf crown, belt and teeth, the sceptre raised to the sky; blank carved eyes. Weathered: grime streaks, gold leaf
// flaking, cracks, a chunk knocked out of the plinth, an ear chipped, bird mess on his crown. broken: his sceptre arm
// has snapped off (it lies on the step, the Parmesan showing through the break), the crown has slipped, a big crack.
function ppKingStatue(H, broken, scaffold) {
  const P = PPR, M = P.MARB, G = P.GOLD, g = H.g;
  // --- the plinth
  H.rect(3, 187, 94, 13, M, 'down'); H.rect(8, 177, 84, 11, M, 'down');
  H.poly([[14, 134], [86, 134], [86, 178], [14, 178]], M, 'cyl');
  H.poly([[10, 127], [90, 127], [88, 135], [12, 135]], G, 'down');
  for (let x = 13; x < 87; x += 5) H.rect(x, 135, 3, 3, P.VEIN[2]);
  H.rect(22, 143, 56, 29, P.VEIN[3]); H.rect(23, 144, 54, 27, M, 'cyl');            // the relief panel
  H.line([[23, 171], [77, 171], [77, 144]], P.VEIN[3], 1); H.line([[23, 171], [23, 144], [77, 144]], M[0], 1);
  for (const sd of [-1, 1]) for (let k = 0; k < 7; k++) { const t = 0.5 + k * 0.33, x = 50 + sd * Math.sin(t) * 18, y = 166 - (1 - Math.cos(t)) * 14 - k * 0.6; H.ell(x, y, 3.2, 1.6, G, 'round', sd * (t + 0.9)); }   // laurels
  H.shape([[42, 160], [42, 152], [45.5, 156], [50, 149], [54.5, 156], [58, 152], [58, 160]], G, 'round'); H.ell(50, 157, 1.6, 1.6, P.RED[1]);   // the crown emblem
  H.line([[34, 167], [66, 167]], G[2], 1.6);
  H.streaks(14, 86, 136, 30, 14, P.VEIN[4]); H.streaks(8, 92, 179, 12, 8, P.VEIN[4]);
  H.flecks(10, 127, 90, 135, 18, M[2], 1);                                          // the gold leaf flaking off the cornice
  H.crack(20, 137, 40, 1.35); H.crack(70, 178, 16, -2.2);
  H.cut([[90, 126], [91, 152], [84, 148], [80, 140], [75, 130], [76, 126]]);           // a chunk knocked out
  H.ell(84, 184, 4, 3, M, 'round'); H.ell(91, 186, 2.6, 2, M, 'round'); H.ell(13, 186, 3, 2, M, 'round');
  H.ink = P.VEIN[4];
  // --- the tail, draped over the front of the plinth
  H.tube([[38, 118], [26, 122], [16, 132], [12, 146], [16, 160], [24, 163], [27, 156]], 6.5, 1.5, M);
  // --- the cape (porphyry), behind him, with deep folds and an ermine hem
  H.shape([[44, 52], [32, 60], [24, 82], [18, 106], [12, 128], [24, 125], [34, 128], [45, 125], [55, 128], [52, 90], [58, 56]], P.RED, 'round');
  for (const f of [[[34, 66], [27, 96], [22, 124]], [[42, 72], [38, 100], [35, 126]], [[49, 80], [48, 104], [47, 125]]]) { H.line(f, P.RED[4], 1.6, true); H.line(f.map(([x, y]) => [x + 2, y]), P.RED[1], 0.9, true); }
  H.line([[12, 128], [24, 125], [34, 128], [45, 125], [55, 128]], M[0], 4.5, true);
  for (let x = 14; x < 55; x += 6) H.line([[x, 127], [x + 0.6, 129]], P.INK, 1.2);
  // --- the far arm: fist on his hip (snapped stump if broken? no - that's the sceptre arm)
  H.tube([[44, 60], [34, 74], [33, 86]], 9, 7, M);
  // --- the robe and the great belly
  H.shape([[46, 56], [60, 54], [68, 62], [73, 80], [77, 100], [75, 116], [70, 126], [58, 127], [46, 126], [40, 112], [38, 90], [40, 70]], M, 'round');
  H.ell(61, 99, 15, 17, M, 'round');
  for (const f of [[[50, 104], [48, 116], [47, 126]], [[63, 114], [64, 120], [64, 126]], [[43, 88], [42, 100], [43, 112]]]) H.line(f, P.VEIN[3], 1.1, true);
  H.ell(66, 127.5, 8, 3, M, 'round'); H.ell(46, 127.5, 7, 3, M, 'round');
  for (let k = 0; k < 3; k++) { H.line([[71 + k * 1.6, 127], [74 + k * 1.6, 129]], P.VEIN[3], 0.9); }
  H.line([[39, 93], [55, 99], [74, 93]], G[1], 4.2, true); H.line([[39, 95], [55, 101], [74, 95]], G[3], 1, true);   // the belt
  H.ell(56, 99, 4, 4, G, 'round'); H.ell(56, 99, 1.8, 1.8, P.RED[1]);
  H.tube([[33, 86], [38, 93], [43, 95]], 7, 6, M); H.ell(44, 95, 4, 3.6, M, 'round');                 // forearm and fist on the hip
  H.ell(54, 58, 16, 6.5, M, 'round'); for (let x = 42; x < 68; x += 5) H.line([[x, 58], [x + 0.6, 60.5]], P.INK, 1.1);   // the ermine mantle
  // --- the sceptre arm
  if (!broken) {
    H.tube([[64, 60], [76, 56], [82, 44]], 10, 8, M);
    H.rect(82.5, 6, 3, 70, G, 'cyl'); H.ell(84, 76, 2.4, 2.4, G, 'round');
    H.ell(84, 5, 5, 5, G, 'round'); H.shape([[80.5, 1], [80.5, -4], [82.3, -2], [84, -6], [85.7, -2], [87.5, -4], [87.5, 1]], G, 'round');
    H.ell(82, 44, 6.5, 3.2, M[0], 'round', -0.5); H.ell(84, 37, 4.8, 5, M, 'round'); H.line([[81, 35], [87, 35]], P.VEIN[3], 0.8);
  } else {
    H.tube([[64, 60], [74, 57]], 10, 9, M); H.shape([[72, 52], [77, 51], [79, 55], [77.5, 58], [79, 61], [73, 62]], P.PARM, 'round');   // the stump: Parmesan inside the marble
    H.rect(40, 183, 52, 3, G, 'down'); H.ell(88, 184, 4.5, 4, G, 'round');                            // the sceptre, fallen
    H.tube([[28, 184], [38, 182], [44, 180]], 8, 7, M); H.ell(46, 180, 4.5, 4.5, M, 'round');           // the arm, on the step
    H.shape([[24, 180], [28, 178], [30, 182], [27, 187], [24, 186]], P.PARM, 'round');
  }
  // --- the head
  H.ell(58, 50, 11, 7.5, M, 'round');                                                 // jowls / neck
  const tilt = broken ? 0.12 : 0;
  g.save(); g.translate(56, 38); g.rotate(tilt); g.translate(-56, -38);
  H.ell(43, 26, 8.5, 10, M, 'round', -0.3); H.ell(43.5, 27, 4.8, 6.5, P.VEIN, 'round', -0.3);      // far ear
  H.ell(55, 38, 13.5, 12.5, M, 'round');
  H.shape([[58, 29], [72, 32], [83, 38], [87, 43], [82, 48], [68, 51], [57, 48]], M, 'round');      // the snout
  H.ell(62, 46, 9, 6, M, 'round');                                                    // fat cheek
  H.ell(86, 42, 3.2, 2.8, P.VEIN, 'round');
  H.line([[70, 48.5], [80, 47.5]], P.INK, 0.9); H.rect(76, 47.5, 2.6, 3.4, G, 'down'); H.rect(78.8, 47.4, 2.4, 3.2, G, 'down');   // gold teeth
  H.line([[80, 44], [92, 40]], P.VEIN[3], 0.7); H.line([[80, 46], [91, 47.5]], P.VEIN[3], 0.7);
  H.ell(67, 36, 4.4, 3.2, P.VEIN[3]); H.ell(67.6, 36.4, 2, 1.7, P.INK);                  // the blank carved eye
  H.shape([[61, 33.5], [66, 31.5], [72, 33], [71, 35], [66, 34.5]], M, 'down');                     // the heavy lid: bored, cruel
  H.line([[63, 39.5], [67, 40.5], [71, 39]], P.VEIN[3], 0.8, true);                                  // a bag under it
  H.ell(77, 40, 1.5, 1.4, M[3]); H.line([[72, 49], [76, 50.5], [80, 49]], P.VEIN[3], 0.7, true);     // a wart; the jowl sagging
  H.streaks(64, 70, 38, 14, 3, P.VEIN[4]);
  H.ell(65, 23, 7.5, 9, M, 'round', 0.3); H.ell(65.5, 24, 4, 5.5, P.VEIN, 'round', 0.3);            // near ear
  H.cut([[69, 14], [72, 17], [71.5, 20], [68.5, 18]]);                                 // chipped
  // the crown: gold leaf flaking, jewels
  g.save(); if (broken) { g.translate(54, 26); g.rotate(-0.3); g.translate(-50, -26); }
  H.shape([[44, 31], [44, 24], [62, 21.5], [63, 28]], G, 'down');
  H.shape([[44, 25], [42.5, 13], [48, 20], [52, 9], [56.5, 19], [61, 10], [62, 22]], G, 'round');
  for (const [x, y] of [[42.5, 12.5], [52, 8.5], [61, 9.5]]) H.ell(x, y, 1.7, 1.7, G, 'round');
  H.ell(53, 26, 2, 1.8, P.RED, 'round'); H.ell(47, 27, 1.5, 1.5, [0x8ab0ff, 0x4a6ad8, 0x2a40a0, 0x18246a, 0x0c1240], 'round'); H.ell(59, 25, 1.4, 1.4, 0x4a6ad8);
  H.flecks(42, 9, 63, 30, 7, M[1], 0.8);
  H.flecks(48, 8, 58, 14, 3, 0xffffff, 1.1);                                          // the pigeons have been at him
  g.restore(); g.restore();
  // --- cracks, grime, mess
  H.crack(44, 76, 34, 0.9, broken ? 1.3 : 0.9); if (broken) { H.crack(52, 30, 30, 1.7, 1.2); H.crack(40, 110, 20, 0.2); }
  H.streaks(40, 76, 104, 18, 4, P.VEIN[4]);
  H.flecks(66, 52, 76, 58, 4, 0xffffff, 1.2);
  if (scaffold) {                                                                    // the miners' scaffold up the side
    const R = P.RUST;
    for (const x of [4, 96]) H.rect(x - 1.2, 20, 2.4, 167, R, 'cyl');
    H.ink = 0; for (let y = 30; y < 180; y += 26) { H.rect(1, y, 16, 2, R, 'down'); H.rect(84, y + 9, 14, 2, R, 'down'); }
    H.line([[96, 20], [72, 6], [84, 4]], R[2], 1); H.line([[72, 6], [72, 24]], 0x5a6272, 0.6);       // a little crane jib
    for (let y = 40; y < 180; y += 5) H.line([[9, y], [14, y]], R[2], 0.8); H.line([[9, 36], [9, 180]], R[1], 0.9); H.line([[14, 36], [14, 180]], R[3], 0.9);   // the ladder
  }
}

function makeParmStatues(scene) {
  if (scene.game.__ppStatTex) return; scene.game.__ppStatTex = true;
  ppSculpt(scene, 'ppstatue2', 100, 208, 1, H => { H.g.translate(0, 7); ppKingStatue(H, false); });
  ppSculpt(scene, 'ppstatue3', 100, 208, 1, H => { H.g.translate(0, 7); ppKingStatue(H, true); });
  ppSculpt(scene, 'ppstatue_big', 160, 332, 1.6, H => { H.g.translate(0, 7); ppKingStatue(H, false); });
  ppSculpt(scene, 'ppb_statue', 130, 270, 1.3, H => { H.g.translate(0, 7); ppKingStatue(H, true, true); });
}

// ---------------------------------------------------------------- (v2.90) the layers under the crust
// The mines: timber pit-props with a hanging lantern, a rat mine-cart full of grated Parmesan, a grater-wheel on a
// gantry. The crystal core: great clusters of cheese crystals (tyrosine), glowing.
function makeParmDeep(scene) {
  if (scene.game.__ppDeep || typeof ppSculpt !== 'function') return; scene.game.__ppDeep = true;
  const P = PPR, INK = P.INK, WOOD = [0xe0b07a, 0xb07a44, 0x7a4e24, 0x4e3014, 0x2a1a0a];
  const CRY = [0xffffff, 0xfff6d0, 0xffe08a, 0xd8a440, 0x8a5a18], CRYB = [0xffffff, 0xe8f4ff, 0xb8d8f4, 0x7aa0c8, 0x3a5a84];
  const pal = [].concat(P.MARB, P.VEIN, P.GOLD, P.RED, P.PARM, P.RUST, P.STEEL.slice(1), WOOD, CRY, CRYB, [INK, 0xffffff, 0xffb52a]);
  ppSculpt(scene, 'ppmine_prop', 90, 110, 1, H => {                                      // a timber pit-prop frame with a lantern
    H.ink = INK;
    for (const x of [14, 74]) H.shape([[x - 4, 110], [x - 3, 14], [x + 4, 12], [x + 5, 110]], WOOD, 'cyl');
    H.shape([[4, 18], [86, 10], [88, 20], [6, 28]], WOOD, 'down');
    H.line([[18, 30], [70, 92]], WOOD[3], 3); H.line([[70, 30], [18, 92]], WOOD[3], 3);
    for (const [x, y] of [[14, 22], [74, 16], [14, 60], [74, 60]]) H.ell(x, y, 1.6, 1.6, P.STEEL[2]);
    H.line([[46, 16], [46, 38]], INK, 1); H.shape([[40, 38], [52, 38], [53, 54], [39, 54]], P.RUST, 'cyl'); H.ell(46, 46, 4, 5, [0xffffff, 0xfff0a0, 0xffb52a, 0xe0601a, 0x8a2a0a], 'round');
    H.flecks(4, 10, 88, 110, 30, WOOD[4], 0.9);
  }, { pal });
  ppSculpt(scene, 'ppmine_cart', 96, 70, 1, H => {                                       // a mine-cart heaped with grated cheese
    H.ink = INK;
    H.shape([[8, 20], [88, 20], [80, 56], [16, 56]], P.RUST, 'cyl');
    for (let x = 14; x < 86; x += 8) { H.ell(x, 24, 1.2, 1.2, P.STEEL[1]); H.ell(x + 2, 52, 1.2, 1.2, P.STEEL[1]); }
    H.shape([[10, 22], [24, 6], [40, 12], [54, 2], [72, 10], [86, 22]], P.PARM, 'round');
    H.flecks(14, 2, 84, 22, 26, 0xffffff, 0.9);
    for (const x of [26, 70]) { H.ell(x, 60, 9, 9, P.STEEL, 'round'); H.ell(x, 60, 3, 3, INK); }
    H.line([[0, 69], [96, 69]], P.STEEL[3], 2);
  }, { pal });
  ppSculpt(scene, 'ppmine_wheel', 100, 120, 1, H => {                                    // a grater-wheel on a gantry, teeth worn
    H.ink = INK;
    for (const x of [16, 84]) H.shape([[x - 4, 120], [x + 4, 120], [x + 2, 40], [x - 2, 40]], P.STEEL, 'cyl');
    H.shape([[8, 40], [92, 40], [92, 46], [8, 46]], P.RUST, 'down');
    H.ell(50, 74, 32, 32, P.STEEL, 'round');
    for (let k = 0; k < 40; k++) { const a = k / 40 * Math.PI * 2; H.ell(50 + Math.cos(a) * 26, 74 + Math.sin(a) * 26, 2, 1.2, INK, null, a); }
    H.ell(50, 74, 8, 8, P.RUST, 'round'); H.flecks(20, 44, 82, 106, 20, P.PARM[1], 1.2);
  }, { pal });
  for (const [key, ramp, n, sd] of [['ppcrys1', CRY, 7, 1], ['ppcrys2', CRY, 5, 2], ['ppcrys3', CRYB, 6, 3]]) ppSculpt(scene, key, 90, 110, 1, H => {   // crystal clusters
    H.ink = INK; let q = sd * 97;
    const rr = () => (q = (q * 16807) % 2147483647) / 2147483647;
    H.ell(45, 106, 32, 6, P.PARM, 'round');
    const spikes = []; for (let k = 0; k < n; k++) spikes.push({ a: -Math.PI / 2 + (k - (n - 1) / 2) * 0.32 + (rr() - 0.5) * 0.2, L: 40 + rr() * 50 * (1 - Math.abs(k - (n - 1) / 2) / n), w: 6 + rr() * 6 });
    spikes.sort((a, b) => a.L - b.L);
    for (const sp of spikes) { const bx = 45 + Math.cos(sp.a + Math.PI / 2) * 6, by = 104, tx = bx + Math.cos(sp.a) * sp.L, ty = by + Math.sin(sp.a) * sp.L, nx = Math.cos(sp.a + Math.PI / 2) * sp.w, ny = Math.sin(sp.a + Math.PI / 2) * sp.w;
      H.poly([[bx - nx, by - ny], [bx + nx, by + ny], [tx + nx * 0.6, ty + ny * 0.6 + 6], [tx, ty], [tx - nx * 0.6, ty - ny * 0.6 + 6]], ramp, 'cyl');
      H.line([[bx, by], [tx, ty]], ramp[3], 0.8); H.line([[bx - nx * 0.5, by - ny * 0.5], [tx - nx * 0.3, ty - ny * 0.3 + 4]], 0xffffff, 0.8); }
  }, { pal });
}


// ================= (v3.199) THE CAVERNS =================
// Under the crust it used to be one flat brown sheet. Each layer now has a painted cavern behind it, in two bands that
// slide past at different speeds as he runs (so the cave has depth): far away, and nearer. They tile sideways.
//   THE MINES         umber rock, timber pit-props and cross-beams, a colossal bucket-wheel, lanterns glowing on the beams;
//                     nearer, black columns of rock with a rim of lamplight and a string of lamps slung between them
//   THE CRYSTAL CORE  COLD: a deep indigo-teal cave full of giant crystal spires (three facets each, a bright edge),
//                     dim far off, glowing nearer, glints and haloes
//   THE MOLTEN HEART  black-red rock with falls of molten cheese pouring down it; nearer, great strings of melted
//                     cheese stretching from the roof, fat at the top, thin in the middle, a drip on the end
function makeParmCaves(scene) {
  if (scene.textures.exists('ppcave1f')) return;
  const mk = (key, W, H, seed, paint) => {
    const tex = scene.textures.createCanvas(key, W, H), ctx = tex.getContext(), img = ctx.createImageData(W, H), D = img.data;
    let sd = seed; const rnd = (a, b) => { sd = (sd * 16807) % 2147483647; const u = sd / 2147483647; return a === undefined ? u : a + (b - a) * u; };
    const put = (x, y, c, al) => { x = ((Math.round(x) % W) + W) % W; y = Math.round(y); if (y < 0 || y >= H) return; const i = (y * W + x) * 4; D[i] = (c >> 16) & 255; D[i + 1] = (c >> 8) & 255; D[i + 2] = c & 255; D[i + 3] = al === undefined ? 255 : al; };
    const rect = (x0, y0, x1, y1, c) => { for (let y = Math.round(y0); y <= Math.round(y1); y++) for (let x = Math.round(x0); x <= Math.round(x1); x++) put(x, y, c); };
    // a soft glow as a dithered disc (hard pixels, thinning out with distance)
    const glow = (cx, cy, r, c) => { for (let y = -r; y <= r; y++) for (let x = -r; x <= r; x++) { const d = Math.hypot(x, y) / r; if (d < 1 && PP_BAYER[((cy + y) & 3) * 4 + ((cx + x) & 3)] + 0.5 > d * d * 1.15) put(cx + x, cy + y, c); } };
    // rock: everything above top(x), and everything below bot(x), with a lit edge
    const rock = (top, bot, c, lit) => { for (let x = 0; x < W; x++) { const t0 = top ? Math.round(top(x)) : -1, b0 = bot ? Math.round(bot(x)) : H;
      for (let y = 0; y <= t0; y++) put(x, y, y > t0 - 2 ? lit : c); for (let y = b0; y < H; y++) put(x, y, y < b0 + 2 ? lit : c); } };
    const TAU2 = Math.PI * 2, wv = (x, n, ph) => Math.sin(x / W * TAU2 * n + (ph || 0));
    paint({ put, rect, glow, rock, rnd, W, H, wv });
    ctx.putImageData(img, 0, 0); tex.refresh();
  };
  const lantern = (P, x, y) => { P.glow(x, y + 3, 46, 0xa85a18); P.glow(x, y + 3, 28, 0xe8902a); P.glow(x, y + 3, 13, 0xffc860); P.rect(x - 2, y, x + 2, y + 5, 0xffe9a0); P.rect(x - 2, y - 1, x + 2, y - 1, 0x3a2412); P.rect(x - 2, y + 6, x + 2, y + 6, 0x3a2412); P.rect(x, y - 5, x, y - 2, 0x3a2412); };
  // ---- THE MINES
  mk('ppcave1f', 512, 300, 1811, P => {
    const top = x => 46 + 26 * Math.abs(P.wv(x, 3)) + 9 * P.wv(x, 11, 1) + 5 * P.wv(x, 23, 2), bot = x => 252 - 22 * Math.abs(P.wv(x, 2, 0.7)) - 6 * P.wv(x, 9);
    P.rock(top, bot, 0x163a44, 0x3a8a88);   // (v3.201) slate-teal rock (it was brown), lit amber by the lamps
    // the bucket-wheel: a great spoked wheel with a bucket on every other spoke, an arm holding it
    { const cx = 256, cy = 150, r = 62; for (let a = 0; a < 720; a++) { const an = a / 720 * Math.PI * 2; for (const rr of [r, r - 1, r - 2, r - 7]) P.put(cx + Math.cos(an) * rr, cy + Math.sin(an) * rr, rr === r ? 0x5a3a20 : 0x24160c); }
      for (let k = 0; k < 12; k++) { const an = k / 12 * Math.PI * 2; for (let q = 8; q < r - 6; q++) P.put(cx + Math.cos(an) * q, cy + Math.sin(an) * q, 0x24160c);
        if (k % 2 === 0) { const bx = cx + Math.cos(an) * (r + 5), by = cy + Math.sin(an) * (r + 5); P.rect(bx - 5, by - 4, bx + 5, by + 4, 0x24160c); P.rect(bx - 5, by - 4, bx + 5, by - 4, 0x5a3a20); } }
      P.rect(cx - 7, cy - 7, cx + 7, cy + 7, 0x3a2412); P.rect(cx - 2, cy - 2, cx + 2, cy + 2, 0xffb040);
      for (let q = 0; q < 110; q++) { P.rect(cx + q * 0.9, cy + q * 0.95 - 3, cx + q * 0.9 + 3, cy + q * 0.95 + 3, 0x24160c); } }
    // (v3.200) seams of crystal in the back wall, catching the lamplight
    for (let k = 0; k < 46; k++) { const x = Math.round(P.rnd(0, 512)), yy = Math.round(P.rnd(96, 236)); P.put(x, yy, 0xffe6a8); if (k % 3 === 0) { P.put(x + 1, yy, 0xd89a48); P.put(x, yy + 1, 0xd89a48); } }
    for (const yy of [112, 150, 196]) for (let x = 0; x < 512; x++) if (PP_BAYER[(yy & 3) * 4 + (x & 3)] > 0.1 && Math.sin(x * 0.05 + yy) > -0.3) P.put(x, yy + Math.round(3 * Math.sin(x / 512 * Math.PI * 2 * 3 + yy)), 0x2a6a70);
    // a tunnel mouth, lit from deep inside: a bright arch, rails running into it, timber round it
    { const cx = 330, yb = 246, hw = 30, hh = 62;
      for (let y = -hh; y <= 0; y++) for (let x = -hw; x <= hw; x++) { const inA = y > -hh + hw ? true : Math.hypot(x, y + hh - hw) <= hw; if (!inA) continue;
        const d = Math.hypot(x / hw, (y + hh * 0.45) / hh); P.put(cx + x, yb + y, d < 0.35 ? 0xfff0b0 : d < 0.6 + PP_BAYER[((yb + y) & 3) * 4 + ((cx + x) & 3)] * 0.2 ? 0xffc860 : d < 0.85 ? 0xe89030 : 0xb86420); }
      for (const sx of [-1, 1]) { P.rect(cx + sx * (hw + 2) - 2, yb - hh + 6, cx + sx * (hw + 2) + 2, yb, 0x3a2412); for (let q = 0; q < 22; q++) P.put(cx + sx * (4 + q * 0.9), yb - q * 0.5, 0x3a2412); }
      P.rect(cx - hw - 6, yb - hh + 2, cx + hw + 6, yb - hh + 7, 0x3a2412); P.rect(cx - hw - 6, yb - hh + 2, cx + hw + 6, yb - hh + 2, 0x7a4e24);
      P.glow(cx, yb - 28, 58, 0x9a5418); }
    // a trestle bridge with a loaded cart on it
    { const x0 = 196, x1 = 300, yy = 178; P.rect(x0, yy, x1, yy + 3, 0x3a2412); P.rect(x0, yy, x1, yy, 0x7a4e24);
      for (let x = x0 + 6; x < x1; x += 22) { P.rect(x, yy + 4, x + 3, 250, 0x3a2412); for (let q = 0; q < 20; q++) { P.put(x + 3 + q, yy + 6 + q * 2.2, 0x3a2412); P.put(x + 22 - q, yy + 6 + q * 2.2, 0x3a2412); } }
      P.rect(232, yy - 12, 258, yy - 3, 0x5a3a1c); P.rect(232, yy - 12, 258, yy - 12, 0x9a6630); for (let x = 233; x < 258; x++) P.put(x, yy - 13 - Math.round(3 * Math.sin((x - 233) / 25 * Math.PI)), 0xf2d27a); P.rect(236, yy - 3, 239, yy - 1, 0x24160c); P.rect(251, yy - 3, 254, yy - 1, 0x24160c); }
    // pit-props: posts, a cross-beam, braces, a lantern hanging off the beam
    for (const x0 of [40, 150, 380, 470]) { const y0 = 104 + (x0 % 3) * 8, yb = Math.round(bot(x0)) + 4;
      for (const dx of [0, 44]) { P.rect(x0 + dx, y0, x0 + dx + 5, yb, 0x3a2412); P.rect(x0 + dx, y0, x0 + dx, yb, 0x6a4424); }
      P.rect(x0 - 6, y0 - 6, x0 + 55, y0, 0x3a2412); P.rect(x0 - 6, y0 - 6, x0 + 55, y0 - 6, 0x6a4424);
      for (let q = 0; q < 16; q++) { P.rect(x0 + 6 + q, y0 + 16 - q, x0 + 7 + q, y0 + 17 - q, 0x3a2412); P.rect(x0 + 43 - q, y0 + 16 - q, x0 + 44 - q, y0 + 17 - q, 0x3a2412); }
      lantern(P, x0 + 24, y0 + 8); }
  });
  mk('ppcave1n', 384, 300, 2903, P => {
    for (const [x0, w] of [[30, 30], [170, 22], [290, 36]]) {                              // columns of rock from roof to floor, waisted, lamplit on one side
      for (let y = 0; y < 300; y++) { const u = y / 299, ww = w * (0.45 + 0.55 * Math.pow(Math.abs(u - 0.5) * 2, 1.6)) + 2 * Math.sin(y * 0.21 + x0);
        for (let x = -ww; x <= ww; x++) P.put(x0 + x, y, x > ww - 3 ? 0xe09a40 : x > ww - 7 ? 0x2a5a60 : 0x0c2028); } }
    const pts = [[30, 70], [170, 96], [290, 64], [414, 70]];                                // a string of lamps slung between them
    for (let k = 0; k < 3; k++) { const [xa, ya] = pts[k], [xb, yb] = pts[k + 1]; for (let q = 0; q <= 60; q++) { const u = q / 60, x = xa + (xb - xa) * u, y = ya + (yb - ya) * u + 26 * Math.sin(u * Math.PI); P.put(x, y, 0x3a2412); if (q % 15 === 8) lantern(P, Math.round(x), Math.round(y) + 6); } }
  });
  // ---- THE CRYSTAL CORE
  const crystal = (P, x0, yb, w, h, lean, C) => {                                          // a spire: three facets, a bright edge, a point
    for (let y = 0; y < h; y++) { const u = y / h, tip = Math.min(1, (1 - u) * 5), ww = w * tip, xc = x0 + lean * y;
      for (let x = -ww; x <= ww; x++) { const f = x / Math.max(1, ww); P.put(xc + x, yb - y, f < -0.34 ? C[1] : f < 0.3 ? C[0] : C[2]); }
      P.put(xc - ww * 0.34, yb - y, C[3]); if (u > 0.8) P.put(xc + ww, yb - y, C[3]); }
  };
  mk('ppcave2f', 512, 300, 4417, P => {
    P.rock(x => 30 + 18 * Math.abs(P.wv(x, 4)) + 6 * P.wv(x, 13, 1), x => 262 - 16 * Math.abs(P.wv(x, 3, 0.4)) - 5 * P.wv(x, 10), 0x0a1626, 0x1c4a66);
    const F = [0x1c5a78, 0x2a7896, 0x123e5a, 0x5ab8d0];
    for (let k = 0; k < 16; k++) { const x0 = k * 32 + P.rnd(-10, 10), up = k % 3 !== 0; const h = P.rnd(70, 190), w = P.rnd(7, 16);
      if (up) crystal(P, x0, 270, w, h, P.rnd(-0.18, 0.18), F); else { for (let y = 0; y < h * 0.6; y++) { const ww = w * Math.min(1, (1 - y / (h * 0.6)) * 4); for (let x = -ww; x <= ww; x++) P.put(x0 + x, 30 + y, x < -ww * 0.3 ? F[1] : x < ww * 0.3 ? F[0] : F[2]); } } }
  });
  mk('ppcave2n', 384, 300, 5521, P => {
    const N = [0x4ac4e0, 0x9ae8f8, 0x1e6e94, 0xffffff];
    for (const [x0, h, w, ln] of [[40, 210, 20, 0.12], [70, 130, 13, -0.2], [20, 90, 10, 0.3], [200, 250, 24, -0.08], [232, 150, 14, 0.22], [176, 110, 11, -0.3], [330, 180, 18, 0.16], [352, 100, 10, -0.24]]) {
      P.glow(Math.round(x0 + ln * h * 0.5), Math.round(300 - h * 0.55), Math.round(w * 2.2), 0x1e6e94); crystal(P, x0, 299, w, h, ln, N); }
    for (let k = 0; k < 26; k++) { const x = Math.round(P.rnd(0, 384)), y = Math.round(P.rnd(60, 280)); P.put(x, y, 0xffffff); if (k % 3 === 0) { P.put(x - 1, y, 0x9ae8f8); P.put(x + 1, y, 0x9ae8f8); P.put(x, y - 1, 0x9ae8f8); P.put(x, y + 1, 0x9ae8f8); } }
  });
  // ---- THE MOLTEN HEART
  mk('ppcave3f', 512, 300, 6607, P => {
    const top = x => 54 + 30 * Math.abs(P.wv(x, 2)) + 12 * P.wv(x, 7, 1) + 5 * P.wv(x, 19), bot = x => 258 - 26 * Math.abs(P.wv(x, 3, 1.1)) - 5 * P.wv(x, 12);
    P.rock(top, bot, 0x240804, 0xc8501a);
    for (const [x0, w] of [[70, 7], [214, 11], [330, 6], [450, 9]]) {                      // falls of molten cheese
      const y0 = Math.round(top(x0)) - 2, y1 = Math.round(bot(x0)) + 3; P.glow(x0, Math.round((y0 + y1) / 2), 46, 0x8a2a0a);
      for (let y = y0; y <= y1; y++) { const ww = w + Math.sin(y * 0.3 + x0) * 1.2; for (let x = -ww; x <= ww; x++) P.put(x0 + x, y, Math.abs(x) < ww * 0.35 ? 0xfff0a0 : Math.abs(x) < ww * 0.75 ? 0xffc040 : 0xf07a1a); }
      P.glow(x0, y1, 16, 0xffc040); }
  });
  mk('ppcave3n', 384, 300, 7717, P => {
    for (const [x0, len, w, full] of [[26, 150, 9, 0], [92, 300, 12, 1], [150, 96, 7, 0], [226, 210, 10, 0], [300, 300, 14, 1], [352, 120, 8, 0]]) {   // strings of melted cheese
      for (let y = 0; y < len; y++) { const u = y / len, ww = full ? Math.max(1.5, w * (0.25 + 0.75 * Math.pow(Math.abs(u - 0.55) * 1.9, 1.5))) : Math.max(1, w * Math.pow(1 - u, 0.8)), xc = x0 + Math.sin(y * 0.03 + x0) * 4;
        for (let x = -ww; x <= ww; x++) P.put(xc + x, y, x < -ww * 0.4 ? 0xfff0a0 : x < ww * 0.5 ? 0xffc840 : 0xe08a1a); P.put(xc + ww + 1, y, 0x8a3a0a); }
      if (!full) { const xc = Math.round(x0 + Math.sin(len * 0.03 + x0) * 4); P.glow(xc, len + 2, 6, 0xffc840); P.rect(xc - 2, len, xc + 2, len + 5, 0xffc840); P.rect(xc - 1, len, xc, len + 2, 0xfff0a0); }
    }
  });
}


// (v3.212) THE CAVE BACKDROPS, BENT ROUND THE PLANET. They were flat strips across the screen: on these little curved
// worlds the ground falls away at the sides, so the strip's straight bottom edge showed above it, and they slid at a
// different rate to the ground, so they seemed to spin. Now each band is wrapped into a RING round that layer's planet
// (repeated a whole number of times so it joins up), drawn centred on the planet and turned with it - slower than the
// ground (parallax) - so it curves with the horizon and never shows an edge. Built in texture pixels at half size and
// shown at 2x, like the strips were. (Built just before it's needed: makeParmCaveRing at the start of each quake.)
// (v3.216) built a few rows per frame in the background (no hitch); the texture appears only when it's finished
function makeParmCaveRing(scene, key, bandKey, Rw) { const g = makeParmCaveRingG(scene, key, bandKey, Rw); while (!g.next().done); }
function* makeParmCaveRingG(scene, key, bandKey, Rw) {
  if (scene.textures.exists(key) || !scene.textures.exists(bandKey)) return;
  const band = scene.textures.get(bandKey).getSourceImage(), BW = band.width, BH = band.height;
  const bc = document.createElement('canvas'); bc.width = BW; bc.height = BH; const bx = bc.getContext('2d'); bx.drawImage(band, 0, 0); const bd = bx.getImageData(0, 0, BW, BH).data;
  const rIn = Math.max(4, Math.round((Rw - 40) / 2)), rOut = rIn + BH, S = rOut * 2 + 2, c = S / 2;
  const reps = Math.max(1, Math.round(2 * Math.PI * (rIn + BH * 0.3) / BW));
  const img = new ImageData(S, S), D = img.data;
  yield;
  for (let y = 0; y < S; y++) {
    const dy = y + 0.5 - c, ady = Math.abs(dy); if (ady >= rOut) continue;
    // (only the columns inside the ring on this row)
    const xo = Math.sqrt(rOut * rOut - dy * dy), xi = ady < rIn ? Math.sqrt(rIn * rIn - dy * dy) : -1;
    const spans = xi < 0 ? [[c - xo, c + xo]] : [[c - xo, c - xi], [c + xi, c + xo]];
    for (const [x0, x1] of spans) for (let x = Math.max(0, Math.floor(x0)); x < Math.min(S, Math.ceil(x1)); x++) {
      const dx = x + 0.5 - c, r = Math.hypot(dx, dy); if (r < rIn || r >= rOut) continue;
      const a = (Math.atan2(dy, dx) / (2 * Math.PI) + 1) % 1, u = Math.floor(a * reps * BW) % BW, v = Math.min(BH - 1, Math.floor(rOut - r));
      const si = (v * BW + u) * 4, di = (y * S + x) * 4; if (!bd[si + 3]) continue;
      D[di] = bd[si]; D[di + 1] = bd[si + 1]; D[di + 2] = bd[si + 2]; D[di + 3] = bd[si + 3];
    }
    if ((y & 15) === 15) yield;
  }
  if (scene.textures.exists(key)) return;
  const tex = scene.textures.createCanvas(key, S, S); tex.getContext().putImageData(img, 0, 0); tex.refresh();
}

// (v3.213) THE JOIN between two levels of Parmesan Prime, seen while you fall. Two pieces, both built only for the arc
// round the view (in a planet's own frame, half-res like the planets, so the pixels match):
//  - makeParmJoinTop rides with the OLD world, just under its broken floor: the old level's own ground carrying on
//    down (its inside - under the city's street and rind it's the paste - sampled from that planet's texture at the
//    same pixel size), darkening, then dithered away (4x4 Bayer) to nothing, so...
//  - makeParmJoinRock shows through: the new cavern's roof rock (its colour, strata, specks of its light) filling
//    the space between the two levels down to the roof. So the floor you broke through runs seamlessly into the
//    place you land in, instead of a flat dark gap.
const PP_JB = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5].map(v => (v + 0.5) / 16);
function ppArcCanvas(scene, key, ac, span, rIn, rOut) {
  if (scene.textures.exists(key)) scene.textures.remove(key);
  let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9;
  for (let i = 0; i <= 32; i++) { const a = ac - span + 2 * span * i / 32; for (const r of [rIn, rOut]) { const x = Math.cos(a) * r, y = Math.sin(a) * r; x0 = Math.min(x0, x); y0 = Math.min(y0, y); x1 = Math.max(x1, x); y1 = Math.max(y1, y); } }
  x0 = Math.floor(x0) - 1; y0 = Math.floor(y0) - 1; const W = Math.ceil(x1) - x0 + 2, H = Math.ceil(y1) - y0 + 2;
  const img = new ImageData(W, H);
  return { img, D: img.data, W, H, x0, y0, done() { if (scene.textures.exists(key)) scene.textures.remove(key); const tex = scene.textures.createCanvas(key, W, H); tex.getContext().putImageData(img, 0, 0); tex.refresh(); return { ox: -x0 / W, oy: -y0 / H }; } };
}
const ppJHash = (x, y) => { let n = (x * 374761393 + y * 668265263 + 991) | 0; n = (n ^ (n >>> 13)) * 1274126177 | 0; return ((n ^ (n >>> 16)) >>> 0) / 4294967296; };
const ppJRock = L => { const hx = v => [(v >> 16) & 255, (v >> 8) & 255, v & 255], RC = hx([0, 0x10303a, 0x0e2236, 0x2a0a04][L]);
  return { RC, RL: hx([0, 0x3a8a88, 0x5ab8d0, 0xff8a2a][L]), RD: RC.map(v => Math.round(v * 0.62)), RM: RC.map((v, i) => Math.round(v * 0.75 + hx([0, 0x3a8a88, 0x5ab8d0, 0xff8a2a][L])[i] * 0.25)) }; };
// (v3.214) the soft fade: a smooth gradient (the old ground's colour sliding into the new cavern's own tone, alpha
// easing out) with only a fine ordered-dither grain on the alpha (5 steps), instead of hard on/off dots and an outline
function ppJSoft(K, c, k, b) {
  const s = k * k * (3 - 2 * k), m = Math.pow(1 - s, 1.2) * 0.85, lo = 0.55 + 0.45 * s;
  const col = [(c[0] * (1 - m) + K.RM[0] * m) * lo, (c[1] * (1 - m) + K.RM[1] * m) * lo, (c[2] * (1 - m) + K.RM[2] * m) * lo];
  return [col, Math.min(1, Math.floor(s * 5 + b) / 5)];
}
function ppJRockAt(K, r, a, px, py) {      // the cavern's roof rock at ring radius r, angle a
  const st = Math.sin(r * 0.5 + Math.sin(a * 23) * 2.4 + Math.sin(a * 7) * 3), hh = ppJHash(Math.round(a * r * 0.5), Math.round(r * 0.5));
  if (st > 0.86) return K.RD; if (st < -0.9 && PP_JB[(py & 3) * 4 + (px & 3)] < 0.5) return K.RM;
  return hh < 0.02 ? K.RL : hh < 0.06 ? K.RD : K.RC;
}
// sample the level above's ground: its planet texture, `dd` texture px under its surface, keeping the pixel size
// (angles are stretched about the view so the arc length matches)
function ppJUpper(scene, upKey) {
  if (!scene.textures.exists(upKey)) return null;
  const fr = scene.textures.getFrame(upKey), UW = fr.cutWidth, UH = fr.cutHeight;
  const uc = document.createElement('canvas'); uc.width = UW; uc.height = UH; const ux = uc.getContext('2d'); ux.drawImage(fr.source.image, fr.cutX, fr.cutY, UW, UH, 0, 0, UW, UH);
  const ud = ux.getImageData(0, 0, UW, UH).data, urad = UW / 2 - 1, [dMin, dSpan, pp] = upKey === 'surf9' ? [34, 44, 0] : upKey === 'surf9_1' ? [5, 40, 1] : [3, 24, 0];   // (a shallow band of each, ping-ponged: the paste under the city's street and stamped rind; the mines' wavy strata; the crystal cobbles - deeper there are tunnels and worms that would repeat)
  const one = (dd, r, da, ac) => { const rs = Math.max(4, urad - dd), aa = ac + da * r / rs;
    const sx = Math.max(0, Math.min(UW - 1, Math.floor(UW / 2 + Math.cos(aa) * rs))), sy = Math.max(0, Math.min(UH - 1, Math.floor(UH / 2 + Math.sin(aa) * rs))), si = (sy * UW + sx) * 4;
    return ud[si + 3] < 128 ? null : [ud[si], ud[si + 1], ud[si + 2]]; };
  return { at(depth, r, da, ac) {
    const q = Math.max(0, depth) % (dSpan * 2), dd = dMin + (pp ? (q < dSpan ? q : dSpan * 2 - q) : q % dSpan);   // (strata ping-pong; lumps and cobbles just repeat)
    // (the worm tunnels and dark scars would repeat all over it: skip past anything that dark)
    if (upKey !== 'surf9_2') for (const off of [0, dSpan * 0.5, dSpan * 0.25, dSpan * 0.75]) {   // (the crystal cobbles' dark edges are the look: not there)
      const c = one(dMin + ((dd - dMin + off) % dSpan), r, da, ac); if (c && c[0] * 0.3 + c[1] * 0.59 + c[2] * 0.11 > 95) return c; }
    return one(dd, r, da, ac); }, urad };
}
// the space between the levels, new planet's frame: the new cavern's roof rock just above its roof, dithered UP into
// the level above's own ground, which carries on up to the old floor - so the old level runs down into the new one
function* makeParmJoinRock(scene, key, upKey, Rw, L, ac, span) {
  const U = ppJUpper(scene, upKey); if (!U) return null;
  const rIn = (Rw + 170) / 2, rOut = (Rw + 980) / 2, C = ppArcCanvas(scene, key, ac, span, rIn, rOut), K = ppJRock(L);
  const k0 = (Rw + 150) / 2, k1 = (Rw + 520) / 2;   // (over the top of the new cavern's backdrop - its peaks reach ~200-350 up)
  for (let py = 0; py < C.H; py++) { if ((py & 7) === 7) yield; for (let px = 0; px < C.W; px++) {
    const lx = px + C.x0 + 0.5, ly = py + C.y0 + 0.5, r = Math.hypot(lx, ly); if (r < rIn || r >= rOut) continue;
    const a = Math.atan2(ly, lx), da = Math.atan2(Math.sin(a - ac), Math.cos(a - ac)); if (Math.abs(da) > span) continue;
    const wob = Math.sin(a * 23) * 10 + Math.sin(a * 61 + 1.3) * 5;   // (a gently wavering fade, not a ruled line)
    const k = Math.max(0, Math.min(1, (r + wob - k0) / (k1 - k0))), b = PP_JB[(py & 3) * 4 + (px & 3)];
    if (k <= 0) continue;                                                        // (below: the new backdrop shows through)
    const c = U.at(rOut - r, r, da, ac) || ppJRockAt(K, r, a, px, py), [col, al] = ppJSoft(K, c, k, b); if (al <= 0) continue;
    const di = (py * C.W + px) * 4; C.D[di] = col[0]; C.D[di + 1] = col[1]; C.D[di + 2] = col[2]; C.D[di + 3] = al * 255;
  } }
  return C.done();
}
// just under the OLD floor's line, riding up with the old world: its ground carrying on down a little way (the
// inside of it), then breaking up into nothing - behind the chunks, so where they've gone it isn't a clean edge
function* makeParmJoinTop(scene, key, upKey, L, ac, span) {
  const U = ppJUpper(scene, upKey); if (!U) return null;
  const urad = U.urad, rOut = urad + 1, rIn = Math.max(3, urad - 56), C = ppArcCanvas(scene, key, ac, 1.5, rIn, rOut), K = ppJRock(L);   // (just the top: the old planet's underside comes into view as it rises)
  for (let py = 0; py < C.H; py++) { if ((py & 7) === 7) yield; for (let px = 0; px < C.W; px++) {
    const lx = px + C.x0 + 0.5, ly = py + C.y0 + 0.5, r = Math.hypot(lx, ly); if (r < rIn || r >= rOut) continue;
    const a = Math.atan2(ly, lx), da = Math.atan2(Math.sin(a - ac), Math.cos(a - ac)), depth = urad - r, side = Math.min(1, (1.5 - Math.abs(da)) / 0.45); if (side <= 0) continue;
    const wob = Math.sin(a * 37) * 6 + Math.sin(a * 89 + 1.3) * 4 + (ppJHash(Math.round(a * 300), 7) - 0.5) * 5;
    const k = Math.max(0, Math.min(1, 1 - (depth + wob * 0.4 - 14) / 40)) * side, b = PP_JB[(py & 3) * 4 + (px & 3)];
    if (k <= 0) continue;
    const c = U.at(depth, r, da, ac); if (!c) continue;
    const [col, al] = ppJSoft(K, c, k, b), di = (py * C.W + px) * 4; if (al <= 0) continue;
    C.D[di] = col[0]; C.D[di + 1] = col[1]; C.D[di + 2] = col[2]; C.D[di + 3] = al * 255;
  } }
  return C.done();
}

// (v3.221) RIPPLING FRAMES of a flag: key_1..key_n, the cloth's columns slid up and down along a travelling wave that
// grows away from the pole (the pole, on the left, and the foot stay put)
function ppWaveFrames(scene, key, n) {
  if (!scene.textures.exists(key) || scene.textures.exists(key + '_1')) return;
  const fr = scene.textures.getFrame(key), W = fr.cutWidth, H = fr.cutHeight, c = document.createElement('canvas'); c.width = W; c.height = H;
  const x = c.getContext('2d'); x.drawImage(fr.source.image, fr.cutX, fr.cutY, W, H, 0, 0, W, H); const src = x.getImageData(0, 0, W, H).data;
  // the pole: the first column that's solid most of the way down
  let pole = 0; for (let cx = 0; cx < W; cx++) { let k = 0; for (let y = 0; y < H; y++) if (src[(y * W + cx) * 4 + 3] > 128) k++; if (k > H * 0.6) { pole = cx; break; } }
  let right = 0; for (let cx = pole + 2; cx < W; cx++) { let k = 0; for (let y = 0; y < H; y++) if (src[(y * W + cx) * 4 + 3] > 128) k++; if (k > H * 0.6) right = cx; }   // (a pole on the right instead?)
  for (let f = 1; f <= n; f++) {
    const tex = scene.textures.createCanvas(key + '_' + f, W, H), ctx = tex.getContext(), img = ctx.createImageData(W, H), D = img.data, ph = (f - 1) / n * Math.PI * 2;
    for (let cx = 0; cx < W; cx++) { const d = Math.abs(cx - pole) - 3, sh = d <= 0 ? 0 : Math.round(Math.sin(cx * 0.42 - ph) * 2.2 * Math.min(1, d / 10));
      for (let y = 0; y < H; y++) { const sy = y - (y < H - 14 ? sh : 0); if (sy < 0 || sy >= H) continue; const si = (sy * W + cx) * 4, di = (y * W + cx) * 4; D[di] = src[si]; D[di + 1] = src[si + 1]; D[di + 2] = src[si + 2]; D[di + 3] = src[si + 3]; } }
    ctx.putImageData(img, 0, 0); tex.refresh();
  }
}
