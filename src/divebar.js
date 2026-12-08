// ================================================================= THE BACK ROOM : three grotty dive-bar machines
// Past the jukebox the Moon Bar goes downhill: damp tiles, a dripping pipe, flies - and three machines under dust
// sheets. Clank will fix each one for a pile of golden crumbs, then it costs a few crumbs a go and pays crumbs back.
//   RAT-A-WHACK    (whack-a-rat): rats pop out of a mouldy cheese, splat them with Chris's pan. Don't whack Granny.
//   KNUCKLE BUSTER (pub boxer machine): stop the power meter at the top, punch the rat-faced bag. Three goes, 999 max.
//   THE GRABBER    (claw machine): hold to slide the claw, let go to drop it. Full of junk... and one golden wedge.
// Payouts: the two skill games pay about your crumbs back for a good go (max 10); the claw's best target (the golden
// wedge, the hardest grab) returns 112% at perfect aim, everything else far less - under the 120% cap for the slots.
const DIVE_GAMES = [
  { id: 'whack', x: 800, name: 'RAT-A-WHACK', scene: 'dv_whack', fix: 30, cost: 5, w: 60, h: 66 },
  { id: 'punch', x: 872, name: 'KNUCKLE BUSTER', scene: 'dv_punch', fix: 50, cost: 5, w: 44, h: 104 },
  { id: 'claw', x: 944, name: 'THE GRABBER', scene: 'dv_claw', fix: 80, cost: 8, w: 54, h: 96 }
];
const Dive = {
  get(id) { return DIVE_GAMES.find(g => g.id === id); },
  _g(k, d) { try { const v = localStorage.getItem(k); return v === null ? d : JSON.parse(v); } catch (e) { return d; } },
  _s(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { /* ignore */ } },
  open(id) { return (typeof Progress !== 'undefined' && Progress.testMode) || this._g('lc_dive_' + id, 0) === 1; },
  fix(id) { this._s('lc_dive_' + id, 1); },
  best(id) { return this._g('lc_dive_hi_' + id, 0); },
  setBest(id, n) { if (n > this.best(id)) { this._s('lc_dive_hi_' + id, n); return true; } return false; },
  addHaul(k) { const h = this._g('lc_dive_haul', {}); h[k] = (h[k] || 0) + 1; this._s('lc_dive_haul', h); }
};
// the claw machine's junk: [key, name, crumbs, grip (chance the claw holds it, dead centre), how common]
const CLAW_ITEMS = [
  ['sock', 'A MOULDY SOCK', 0, 0.95, 5], ['nails', 'A JAR OF TOENAILS', 1, 0.7, 4], ['teeth', 'SOMEONE\'S FALSE TEETH', 3, 0.7, 4],
  ['egg', 'A PICKLED EGG', 3, 0.6, 4], ['eye', 'A BOUNCY EYEBALL', 4, 0.5, 3], ['skull', 'A RAT SKULL', 4, 0.65, 3],
  ['rat', 'A PLUSH RAT', 5, 0.7, 6], ['bessie', 'A BESSIE PLUSH!', 18, 0.45, 1], ['gold', 'THE GOLDEN WEDGE!!', 40, 0.3, 0]
];
const CLAW_KEEP = 0.75;   // a held prize makes it to the chute this often (the dodgy claw)

// ---------------------------------------------------------------- the art
function makeDiveArt(scene) {
  if (scene.textures.exists('dv_crumb')) return;
  const cv = (key, w, h, fn) => { const T = scene.textures.createCanvas(key, w, h), c = T.getContext(); c.imageSmoothingEnabled = false; fn(c, w, h); T.refresh(); T.setFilter(Phaser.Textures.FilterMode.NEAREST); };
  const hex = n => '#' + n.toString(16).padStart(6, '0');
  const R = (c, x, y, w, h, col, a) => { c.globalAlpha = a === undefined ? 1 : a; c.fillStyle = typeof col === 'number' ? hex(col) : col; c.fillRect(x, y, w, h); c.globalAlpha = 1; };
  const E = (c, cx, cy, rx, ry, col, a) => { for (let y = Math.floor(cy - ry); y <= Math.ceil(cy + ry); y++) for (let x = Math.floor(cx - rx); x <= Math.ceil(cx + rx); x++) { const nx = (x + 0.5 - cx) / rx, ny = (y + 0.5 - cy) / ry; if (nx * nx + ny * ny <= 1) R(c, x, y, 1, 1, col, a); } };
  let seed = 11; const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
  const INK = 0x1a1020;
  cv('dv_crumb', 6, 6, c => { R(c, 1, 0, 4, 6, INK); R(c, 0, 1, 6, 4, INK); R(c, 1, 1, 4, 4, 0xe0a548); R(c, 1, 1, 2, 2, 0xffd27a); R(c, 3, 3, 1, 1, 0x8a5a1f); });
  // ---- the grotty wall of the back room (tiles once white, now not): tiles + damp + a rusty pipe
  cv('dv_wall', 64, 64, c => {
    for (let y = 0; y < 64; y += 8) for (let x = 0; x < 64; x += 8) { const v = rnd(); R(c, x, y, 8, 8, v < 0.15 ? 0x2a3a2a : v < 0.6 ? 0x24302a : 0x1e2a24); R(c, x, y, 8, 1, 0x101814); R(c, x, y, 1, 8, 0x101814); R(c, x + 1, y + 1, 3, 1, 0x3a4a3a, 0.7); }
    for (let k = 0; k < 5; k++) { const x = Math.floor(rnd() * 60), y = Math.floor(rnd() * 60); R(c, x, y, 1, 1, 0x4a5a2a); R(c, x + 1, y, 1, 1, 0x3a3a1a); }   // grot
  });
  // ---- the bar-room views of the three machines (art px = the bar's px)
  cv('br_dv_whack', 60, 66, c => {
    R(c, 27, 0, 6, 30, INK); R(c, 28, 0, 4, 30, 0x5a3a20);                                         // the sign post
    R(c, 4, 0, 52, 15, INK); R(c, 5, 1, 50, 13, 0x2a0e14); R(c, 5, 1, 50, 1, 0x8a2a3a);                 // the sign
    for (let x = 7; x < 54; x += 5) R(c, x, 13, 2, 2 + Math.floor(rnd() * 5), 0x7dff5a, 0.85);          // slime drips off it
    E(c, 30, 34, 29, 9, INK); E(c, 30, 34, 28, 8, 0xe0b030); E(c, 30, 32, 26, 5, 0xffd23f);            // the cheese top
    for (const [x, y] of [[14, 33], [30, 31], [46, 33]]) { E(c, x, y, 6, 3, 0x0e0610); R(c, x - 2, y - 6, 5, 4, 0x8a8498); R(c, x - 2, y - 7, 1, 2, 0xff9ab0); R(c, x + 2, y - 7, 1, 2, 0xff9ab0); R(c, x - 1, y - 5, 1, 1, 0xff3a3a); R(c, x + 1, y - 5, 1, 1, 0xff3a3a); }
    for (let k = 0; k < 8; k++) R(c, 8 + Math.floor(rnd() * 44), 35 + Math.floor(rnd() * 5), 2, 1, 0x5a9a6a);   // mould
    R(c, 3, 38, 54, 28, INK); R(c, 4, 39, 52, 26, 0x6a1a2a); R(c, 4, 39, 52, 2, 0xb83a4a); R(c, 4, 39, 3, 26, 0x8a2a3a);
    R(c, 22, 50, 16, 4, INK); R(c, 23, 51, 14, 2, 0xffd23f);                                            // coin slot
    R(c, 6, 62, 48, 4, INK);
    R(c, 52, 36, 2, 12, 0x9aa4b8); E(c, 55, 50, 4, 3, INK); E(c, 55, 50, 3, 2, 0x3a3448);              // the pan on its chain
  });
  cv('br_dv_punch', 44, 104, c => {
    R(c, 2, 0, 40, 26, INK); R(c, 3, 1, 38, 24, 0xa01a1a); R(c, 3, 1, 38, 2, 0xff5a4a);                // the head box
    R(c, 7, 10, 30, 12, INK); R(c, 8, 11, 28, 10, 0x200404);                                           // the LED window
    R(c, 18, 26, 8, 70, INK); R(c, 19, 26, 6, 70, 0x8a1010); R(c, 19, 26, 2, 70, 0xc83030);              // the post
    R(c, 14, 30, 16, 3, 0x9aa4b8);                                                                     // the arm
    E(c, 22, 50, 11, 15, INK); E(c, 22, 50, 10, 14, 0x8a8498); E(c, 20, 46, 6, 8, 0xb8b4c4);           // the rat bag
    R(c, 17, 46, 2, 2, 0xff3a3a); R(c, 25, 46, 2, 2, 0xff3a3a); R(c, 20, 54, 4, 3, 0xffe8a0); R(c, 21, 51, 2, 2, 0xff6a8a);
    E(c, 13, 37, 3, 3, 0xff9ab0); E(c, 31, 37, 3, 3, 0xff9ab0);
    R(c, 0, 94, 44, 10, INK); R(c, 1, 95, 42, 8, 0x5a0e0e); R(c, 1, 95, 42, 1, 0xc83030);
  });
  cv('br_dv_claw', 54, 96, c => {
    R(c, 0, 0, 54, 14, INK); R(c, 1, 1, 52, 12, 0xff6ad0); R(c, 1, 1, 52, 2, 0xffc0f0);                // marquee
    R(c, 1, 14, 52, 46, INK); R(c, 3, 15, 48, 44, 0x2a1440);                                           // the glass box
    R(c, 3, 18, 48, 1, 0x9aa4b8); R(c, 26, 18, 2, 10, 0x9aa4b8); R(c, 23, 28, 8, 2, 0xc8ccd8); R(c, 23, 30, 1, 4, 0xc8ccd8); R(c, 30, 30, 1, 4, 0xc8ccd8);
    const J = [0x8a8498, 0xff9ab0, 0x5a9a3a, 0xf4ecd8, 0xffd23f, 0x6a4a2a, 0xffffff, 0xd83a2a];
    for (let k = 0; k < 26; k++) { const x = 4 + Math.floor(rnd() * 44), y = 46 + Math.floor(rnd() * 10); R(c, x, y, 3 + Math.floor(rnd() * 3), 3, J[Math.floor(rnd() * J.length)]); }
    R(c, 3, 40, 10, 19, 0xdff4ff, 0.25); R(c, 3, 40, 10, 1, 0xdff4ff, 0.6);                            // the chute
    for (let k = 0; k < 4; k++) R(c, 8 + k * 11, 16, 1, 42, 0xffffff, 0.12);                           // glass glints
    R(c, 0, 60, 54, 36, INK); R(c, 1, 61, 52, 34, 0x3a1a5a); R(c, 1, 61, 52, 2, 0x8a5ac8);
    R(c, 4, 72, 14, 12, INK); R(c, 5, 73, 12, 10, 0x140820);                                           // the prize flap
    R(c, 32, 70, 10, 4, INK); R(c, 33, 71, 8, 2, 0xffd23f);
    R(c, 2, 92, 50, 4, INK);
  });
  // ---- dust sheets over the broken machines (grubby, stained, with a tattered hem)
  for (const g of DIVE_GAMES) cv('br_dv_sheet_' + g.id, g.w + 8, g.h + 6, (c, w, h) => {
    for (let y = 0; y < h; y++) { const half = y < 10 ? Math.round(w / 2 - 6 + y * 0.6) : w / 2; const x0 = Math.max(0, Math.round(w / 2 - half)), x1 = Math.min(w, Math.round(w / 2 + half));
      for (let x = x0; x < x1; x++) { const fold = Math.sin(x * 0.7 + y * 0.05) > 0.55, hem = y > h - 5 && ((x * 7) % 5) < (h - y); if (hem) continue;
        R(c, x, y, 1, 1, x === x0 || x === x1 - 1 || y === 0 ? INK : fold ? 0x9a9488 : 0xc8c2b4); } }
    for (let k = 0; k < 4; k++) { const x = 8 + Math.floor(rnd() * (w - 16)), y = 16 + Math.floor(rnd() * (h - 30)); E(c, x, y, 3 + rnd() * 3, 2 + rnd() * 2, 0x8a6a3a, 0.55); }   // stains
  });
  cv('br_dv_wanted', 24, 30, c => {   // a peeling WANTED poster of the Rat King
    R(c, 0, 0, 24, 30, 0xd8c8a0); R(c, 0, 0, 24, 1, 0xf4ecd8); R(c, 19, 0, 5, 5, 0x24302a); R(c, 20, 1, 4, 3, 0xb8a880);
    E(c, 12, 15, 6, 6, 0x6a6478); R(c, 6, 8, 12, 3, 0xffd23f); R(c, 7, 6, 2, 2, 0xffd23f); R(c, 11, 6, 2, 2, 0xffd23f); R(c, 15, 6, 2, 2, 0xffd23f);
    R(c, 9, 13, 2, 2, 0xff3a3a); R(c, 13, 13, 2, 2, 0xff3a3a); R(c, 11, 18, 2, 2, 0xffe8a0);
    R(c, 3, 2, 18, 2, 0x5a2a1a); R(c, 4, 24, 16, 1, 0x5a2a1a); R(c, 6, 26, 12, 1, 0x5a2a1a);
  });

  // ---- RAT-A-WHACK: the rats (pixSprite: shaded shapes + outline)
  const GR = [0xb8b4c4, 0x8a8498, 0x5a5468], PK = [0xffc0d0, 0xff9ab0, 0xc85a78], BR = [0xc89a6a, 0x9a6a3a, 0x5a3a1a], GD = [0xfff0a0, 0xffd23f, 0xc8902a];
  const ratHead = (p, tones, o) => {
    o = o || {};
    p.ell(13, 33, 12, 8, tones);                                  // shoulders
    p.ell(4, 25, 3, 3, PK); p.ell(22, 25, 3, 3, PK);              // paws up on the hole's edge
    p.ell(5, 8, 5, 5, tones); p.ell(21, 8, 5, 5, tones); p.ell(5, 8, 3, 3, PK); p.ell(21, 8, 3, 3, PK);   // ears
    p.ell(13, 15, 9, 9, tones);                                   // head
    p.ell(13, 21, 5, 4, [0xe8e4f0, 0xd0ccd8, 0xa8a4b8]);          // snout
    p.rect(12, 17, 14, 18, 0xff6a8a);                             // nose
    if (!o.noEyes) { p.rect(8, 11, 10, 13, 0xffffff); p.rect(16, 11, 18, 13, 0xffffff); p.rect(9, 12, 10, 13, o.eye || 0xff2a2a); p.rect(16, 12, 17, 13, o.eye || 0xff2a2a); }
    p.rect(11, 24, 15, 26, 0xffe8a0); p.px(13, 24, 0x1a1020); p.px(13, 25, 0x1a1020);   // buck teeth
    p.line([[2, 19], [8, 20]], 0x1a1020); p.line([[2, 22], [8, 21]], 0x1a1020); p.line([[18, 20], [24, 19]], 0x1a1020); p.line([[18, 21], [24, 22]], 0x1a1020);   // whiskers
  };
  pixSprite(scene, 'dv_rat', 27, 40, p => { ratHead(p, GR); p.ell(18, 6 + 12, 2, 1, 0x7a3a3a); p.px(12, 27, 0x7dff5a); p.px(12, 28, 0x7dff5a); });   // a scab, drool
  pixSprite(scene, 'dv_fat', 27, 40, p => { ratHead(p, BR, { eye: 0xffd23f }); p.ell(13, 8, 11, 6, [0xd8dce8, 0x9aa4b8, 0x5a6070]); p.rect(2, 11, 24, 12, 0x5a6070); p.px(9, 5, 0xffffff); p.px(10, 5, 0xffffff); });   // a saucepan helmet
  pixSprite(scene, 'dv_fat1', 27, 40, p => { ratHead(p, BR, { noEyes: true }); p.line([[8, 11], [10, 13]], 0x1a1020); p.line([[10, 11], [8, 13]], 0x1a1020); p.line([[16, 11], [18, 13]], 0x1a1020); p.line([[18, 11], [16, 13]], 0x1a1020); p.ell(16, 5, 3, 2, [0xff9ab0, 0xff6a8a, 0xc83a5a]); });   // dizzy, a lump
  pixSprite(scene, 'dv_gold', 27, 40, p => { ratHead(p, GD, { eye: 0x2a6ad8 }); p.poly([[6, 6], [8, 0], [11, 4], [13, -1], [15, 4], [18, 0], [20, 6]], [0xffffff, 0xffe040, 0xc8902a]); p.px(13, 3, 0xff2a5a); });
  pixSprite(scene, 'dv_gran', 27, 40, p => {
    p.ell(13, 33, 12, 8, [0xffa0c8, 0xe05a9a, 0xa03a6a]);         // a pink cardigan
    p.ell(4, 25, 3, 3, PK); p.ell(22, 25, 3, 3, PK);
    p.ell(13, 15, 9, 9, [0xe8e4f0, 0xd0ccd8, 0xa8a4b8]);
    for (const [x, y] of [[6, 6], [10, 3], [14, 2], [18, 3], [21, 7], [4, 10], [22, 11]]) p.ell(x, y, 3, 3, [0xd0c0ff, 0xa08ae0, 0x6a5aa0]);   // a blue rinse
    p.ell(13, 21, 5, 4, [0xf4f0f8, 0xe0dce8, 0xb8b4c4]); p.rect(12, 18, 14, 19, 0xff8aa8);
    p.ell(9, 12, 3, 3, 0xfff8e0); p.ell(17, 12, 3, 3, 0xfff8e0); p.rect(9, 12, 9, 12, 0x2a2a3a); p.rect(17, 12, 17, 12, 0x2a2a3a); p.rect(12, 12, 14, 12, 0xc8902a);   // specs
    p.line([[11, 24], [15, 24]], 0xa03a6a); p.rect(9, 28, 17, 29, 0xfff8e0);   // a little smile, pearls
  });
  pixSprite(scene, 'dv_gran_mad', 27, 40, p => {
    p.ell(13, 33, 12, 8, [0xffa0c8, 0xe05a9a, 0xa03a6a]); p.ell(4, 25, 3, 3, PK);
    p.ell(13, 15, 9, 9, [0xffd0d0, 0xff9a9a, 0xd06a6a]);
    for (const [x, y] of [[6, 6], [10, 3], [14, 2], [18, 3], [21, 7], [4, 10], [22, 11]]) p.ell(x, y, 3, 3, [0xd0c0ff, 0xa08ae0, 0x6a5aa0]);
    p.ell(13, 21, 5, 4, [0xffe0e0, 0xffc0c0, 0xd89a9a]); p.rect(12, 18, 14, 19, 0xff5a7a);
    p.ell(9, 12, 3, 3, 0xfff8e0); p.ell(17, 12, 3, 3, 0xfff8e0); p.rect(8, 9, 10, 9, 0x1a1020); p.rect(16, 9, 18, 9, 0x1a1020); p.rect(9, 12, 9, 12, 0xff2a2a); p.rect(17, 12, 17, 12, 0xff2a2a);
    p.rect(10, 23, 16, 25, 0x5a1a2a); p.rect(11, 23, 15, 23, 0xffffff);
    p.rect(21, 18, 26, 26, 0x8a2a8a); p.rect(22, 15, 25, 17, 0xffd23f);      // the HANDBAG, raised
  });
  pixSprite(scene, 'dv_splat', 33, 40, p => {   // flattened: a pancake of rat, eyes out on stalks, tongue out
    p.ell(16, 34, 15, 5, GR); p.ell(6, 36, 4, 2, PK); p.ell(27, 36, 4, 2, PK); p.ell(16, 33, 7, 3, [0xe8e4f0, 0xd0ccd8, 0xa8a4b8]);
    p.line([[11, 31], [8, 22]], 0xff9ab0, 2); p.line([[21, 31], [24, 22]], 0xff9ab0, 2);
    p.ell(8, 20, 4, 4, [0xffffff, 0xf0f0f0, 0xc8c8d8]); p.ell(24, 20, 4, 4, [0xffffff, 0xf0f0f0, 0xc8c8d8]); p.rect(8, 20, 9, 21, 0xff2a2a); p.rect(23, 19, 24, 20, 0xff2a2a);
    p.ell(16, 38, 3, 2, [0xff8aa8, 0xff5a7a, 0xc83a5a]);
  });
  pixSprite(scene, 'dv_pan', 40, 18, p => { p.ell(10, 9, 9, 8, [0x6a7088, 0x3a3448, 0x1e1a28]); p.ell(10, 8, 6, 5, [0x3a3448, 0x2a2638, 0x1e1a28]); p.rect(19, 7, 38, 10, 0x5a3a20); p.rect(19, 7, 38, 7, 0x8a5a2a); p.px(35, 8, 0xc8ccd8); });
  pixSprite(scene, 'dv_helmet', 22, 12, p => { p.ell(11, 7, 9, 5, [0xd8dce8, 0x9aa4b8, 0x5a6070]); p.rect(1, 9, 20, 10, 0x5a6070); });
  pixSprite(scene, 'dv_tooth', 3, 4, p => p.rect(0, 0, 2, 3, 0xffe8a0), 0);
  // the cabinet: a mouldy cheese playfield with six rat holes, a sign, a front panel
  cv('dv_wk_cab', 300, 180, (c, w, h) => {
    const top = 46, bot = 160;
    for (let y = top; y < bot; y++) { const k = (y - top) / (bot - top), x0 = Math.round(30 - 30 * k), x1 = Math.round(270 + 30 * k);
      R(c, x0, y, x1 - x0, 1, y < top + 2 ? 0xfff0a0 : k < 0.3 ? 0xffd23f : k < 0.75 ? 0xf0c030 : 0xd8a828); R(c, x0, y, 1, 1, INK); R(c, x1 - 1, y, 1, 1, INK); }
    for (let k = 0; k < 40; k++) { const y = top + 4 + rnd() * (bot - top - 8), kk = (y - top) / (bot - top), x = 34 - 30 * kk + rnd() * (232 + 60 * kk); E(c, x, y, 2 + rnd() * 4, 1 + rnd() * 2, 0xc8902a); }   // cheese holes
    for (let k = 0; k < 9; k++) { const x = 40 + rnd() * 220, y = top + 6 + rnd() * 100; for (let j = 0; j < 30; j++) { const a = rnd() * 6.28, d = rnd() * 9; R(c, Math.round(x + Math.cos(a) * d), Math.round(y + Math.sin(a) * d * 0.5), 1, 1, j % 3 ? 0x5a9a6a : 0x2a6a4a); } }   // blue-green mould
    for (const [x, y, rx, ry] of DV_HOLES.map(H => [150 + H[0], H[1] - 20, 19 * H[2], 6.5 * H[2]])) { E(c, x, y + 1, rx + 2, ry + 2, 0xa07820); E(c, x, y, rx, ry, 0x1a0e0a); E(c, x, y + 1, rx - 2, ry - 2, 0x0a0406); }
    R(c, 0, bot, w, h - bot, INK); R(c, 1, bot + 1, w - 2, h - bot - 1, 0x6a1a2a); R(c, 1, bot + 1, w - 2, 2, 0xb83a4a);
    for (let x = 8; x < w - 8; x += 24) R(c, x, bot + 6, 2, 2, 0xffd23f);
    R(c, 136, bot + 6, 28, 6, INK); R(c, 137, bot + 7, 26, 4, 0xffd23f);
    R(c, 40, 0, 220, 34, INK); R(c, 42, 2, 216, 30, 0x2a0e14); R(c, 42, 2, 216, 2, 0x8a2a3a);   // the sign board
    for (let x = 46; x < 256; x += 7) R(c, x, 32, 3, 2 + Math.floor(rnd() * 10), 0x7dff5a, 0.8);
    R(c, 60, 34, 6, 12, INK); R(c, 234, 34, 6, 12, INK);
  });

  // ---- KNUCKLE BUSTER: the machine, the rat-faced bag (4 states of battered), the glove
  cv('dv_pn_cab', 130, 200, c => {
    R(c, 0, 0, 130, 50, INK); R(c, 2, 2, 126, 46, 0xa01a1a); R(c, 2, 2, 126, 3, 0xff5a4a); R(c, 2, 2, 4, 46, 0xc83030);
    R(c, 14, 14, 102, 30, INK); R(c, 16, 16, 98, 26, 0x200404);                         // the LED window
    R(c, 56, 50, 18, 136, INK); R(c, 58, 50, 14, 136, 0x8a1010); R(c, 58, 50, 4, 136, 0xc83030);   // the post
    R(c, 40, 54, 50, 6, INK); R(c, 41, 55, 48, 4, 0x9aa4b8); R(c, 41, 55, 48, 1, 0xd8dce8);        // the arm
    R(c, 6, 184, 118, 16, INK); R(c, 8, 186, 114, 14, 0x5a0e0e); R(c, 8, 186, 114, 2, 0xc83030);
    for (let k = 0; k < 7; k++) R(c, 12 + k * 16, 192, 8, 4, 0x2a0404);
    R(c, 70, 120, 2, 50, 0x7dff5a, 0.5); R(c, 69, 168, 4, 2, 0x7dff5a, 0.5);   // someone's dribble down the post
  });
  for (let d = 0; d < 4; d++) pixSprite(scene, 'dv_bag' + d, 62, 82, p => {
    const T = [[0xb8b4c4, 0x8a8498, 0x5a5468], [0xb8b4c4, 0x8a8498, 0x5a5468], [0xc8a4b4, 0x9a7488, 0x6a4458], [0xd8a4a4, 0xa87478, 0x7a4448]][d];
    p.rect(29, 0, 32, 6, 0x9aa4b8);                                          // the hook
    p.ell(9, 14, 8, 8, T); p.ell(52, 14, 8, 8, T); p.ell(9, 14, 5, 5, PK); p.ell(52, 14, 5, 5, PK);   // ears
    p.ell(31, 44, 26, 34, T);                                                // the padded head
    p.ell(31, 58, 13, 10, [0xe8e4f0, 0xd0ccd8, 0xa8a4b8]); p.ell(31, 50, 4, 3, [0xff9ab0, 0xff6a8a, 0xc83a5a]);   // snout, nose
    if (d < 1) { p.ell(20, 36, 5, 5, 0xffffff); p.ell(42, 36, 5, 5, 0xffffff); p.rect(20, 36, 22, 38, 0xff2a2a); p.rect(40, 36, 42, 38, 0xff2a2a); p.line([[13, 28], [25, 31]], 0x1a1020, 2); p.line([[37, 31], [49, 28]], 0x1a1020, 2); }
    else { p.ell(20, 36, 7, 6, d > 1 ? [0x8a4aa0, 0x5a2a7a, 0x3a1a4a] : [0xa07ac8, 0x7a5aa0, 0x4a3a6a]); p.rect(19, 36, 21, 37, 0xff2a2a); p.ell(42, 36, 5, 5, 0xffffff); p.rect(41, 36, 42, 38, 0xff2a2a); }   // a shiner
    if (d > 2) { p.line([[37, 33], [45, 39]], 0x1a1020); p.line([[45, 33], [37, 39]], 0x1a1020); p.ell(42, 36, 6, 1, 0xffffff); }   // the other eye: x'd out
    if (d < 2) { p.rect(27, 66, 35, 72, 0xffe8a0); p.rect(31, 66, 31, 72, 0x1a1020); }   // buck teeth
    else if (d < 3) { p.rect(27, 66, 30, 72, 0xffe8a0); p.rect(31, 66, 35, 70, 0x2a0a10); }
    else { p.rect(27, 66, 35, 70, 0x2a0a10); p.rect(32, 66, 33, 69, 0xffe8a0); p.ell(36, 74, 4, 4, [0xff8aa8, 0xff5a7a, 0xc83a5a]); }   // one tooth left, tongue out
    p.line([[8, 56], [20, 58]], 0x1a1020); p.line([[8, 62], [20, 60]], 0x1a1020); p.line([[42, 58], [54, 56]], 0x1a1020); p.line([[42, 60], [54, 62]], 0x1a1020);
    if (d > 0) { p.line([[31, 53], [30, 58], [32, 64]], 0xffd23f); }        // a cheesy nosebleed
    if (d > 1) { p.rect(44, 22, 52, 23, 0xf4ecd8); p.rect(47, 19, 48, 26, 0xf4ecd8); }   // a plaster
    for (let y = 14; y < 76; y += 8) { p.px(6, y, 0x3a3448); p.px(56, y, 0x3a3448); }   // stitching
  });
  pixSprite(scene, 'dv_glove', 70, 56, p => {
    p.rrect(0, 30, 22, 55, 4, [0xffffff, 0xe8e4f0, 0xb8b4c4]);              // the chef's sleeve
    p.rect(18, 30, 26, 55, 0xd83a2a);                                       // the cuff
    p.ell(44, 26, 24, 22, [0xff6a5a, 0xd82a1a, 0x8a1010]);                  // the glove
    p.ell(30, 38, 9, 8, [0xff6a5a, 0xd82a1a, 0x8a1010]);                    // the thumb
    p.line([[30, 14], [56, 10]], 0xff9a8a, 2); p.px(36, 18, 0xffffff); p.px(37, 17, 0xffffff);
    p.line([[26, 30], [40, 44]], 0x8a1010);
  });
  pixSprite(scene, 'dv_lamp', 12, 5, p => p.rrect(0, 0, 11, 4, 1, 0xffffff), 0);

  // ---- THE GRABBER: the cabinet, the claw (open / shut), and its junk
  cv('dv_cl_cab', 250, 200, c => {
    R(c, 0, 0, 250, 28, INK); R(c, 2, 2, 246, 24, 0xc83aa0); R(c, 2, 2, 246, 3, 0xff8ae0);
    for (let x = 8; x < 244; x += 10) { R(c, x, 22, 4, 3, 0xfff0a0); }
    R(c, 0, 28, 250, 136, INK); R(c, 4, 30, 242, 132, 0x1a0e2a);           // the box
    for (let y = 30; y < 162; y++) R(c, 4, y, 242, 1, y % 6 === 0 ? 0x22122e : 0x1a0e2a);
    for (let k = 0; k < 30; k++) R(c, 6 + Math.floor(rnd() * 236), 32 + Math.floor(rnd() * 80), 1, 1, rnd() < 0.5 ? 0xff6ad0 : 0x5ce1ff, 0.6);   // starry back wall
    R(c, 4, 36, 242, 3, 0x6a7088); R(c, 4, 36, 242, 1, 0xc8ccd8);           // the gantry rail
    for (let k = 0; k < 140; k++) { const x = 58 + rnd() * 186, hgt = 14 * Math.sin((x - 58) / 186 * Math.PI) + 4, y = 160 - rnd() * hgt; R(c, Math.round(x), Math.round(y), 3 + Math.floor(rnd() * 4), 2 + Math.floor(rnd() * 3), [0x3a2a4a, 0x4a2a3a, 0x2a3a3a, 0x4a3a2a][k % 4]); }   // the junk pile, deep down
    R(c, 4, 160, 242, 4, 0x3a2a4a);
    R(c, 52, 114, 3, 48, 0xdff4ff, 0.55); R(c, 4, 114, 51, 2, 0xdff4ff, 0.7);   // the chute's perspex guard
    R(c, 4, 116, 48, 46, 0x05020a);
    R(c, 0, 164, 250, 36, INK); R(c, 2, 166, 246, 34, 0x3a1a5a); R(c, 2, 166, 246, 2, 0x8a5ac8);
    R(c, 8, 172, 44, 22, INK); R(c, 10, 174, 40, 18, 0x140820); R(c, 10, 174, 40, 2, 0x2a1440);   // the prize flap
    R(c, 150, 176, 30, 8, INK); R(c, 152, 178, 26, 4, 0xffd23f);           // coin slot
    R(c, 196, 172, 30, 22, INK); E(c, 211, 183, 9, 9, 0xd83a2a); E(c, 209, 181, 4, 4, 0xff8a7a);     // the big button
  });
  cv('dv_cl_glass', 242, 132, c => { for (const [x, wd] of [[30, 6], [44, 2], [150, 10], [168, 3], [220, 4]]) for (let y = 0; y < 132; y++) R(c, x + Math.floor(y * 0.25), y, wd, 1, 0xffffff, 0.07); });
  const CL = [0xd8dce8, 0x9aa4b8, 0x5a6070];
  pixSprite(scene, 'dv_claw_o', 30, 24, p => { p.rect(11, 0, 18, 6, CL); p.line([[12, 6], [4, 14], [6, 22]], 0x9aa4b8, 2); p.line([[17, 6], [25, 14], [23, 22]], 0x9aa4b8, 2); p.line([[14, 6], [14, 19]], 0x9aa4b8, 2); });
  pixSprite(scene, 'dv_claw_c', 30, 24, p => { p.rect(11, 0, 18, 6, CL); p.line([[12, 6], [9, 14], [13, 21]], 0x9aa4b8, 2); p.line([[17, 6], [20, 14], [16, 21]], 0x9aa4b8, 2); p.line([[14, 6], [14, 20]], 0x9aa4b8, 2); });
  pixSprite(scene, 'dv_carriage', 16, 6, p => p.rrect(0, 0, 15, 5, 1, [0xd8dce8, 0x9aa4b8, 0x5a6070]));
  const ITEM = {
    sock: [14, 20, p => { p.rrect(2, 0, 9, 14, 2, [0x9aa46a, 0x6a7a3a, 0x3a4a1a]); p.ell(8, 15, 6, 4, [0x9aa46a, 0x6a7a3a, 0x3a4a1a]); p.rect(2, 1, 9, 3, 0xd83a2a); p.ell(5, 9, 2, 2, 0x4a3a1a); p.px(10, 15, 0xc8b48a); }],
    nails: [14, 18, p => { p.rrect(1, 3, 12, 17, 2, [0xdff4ff, 0xb8d8e8, 0x8aa8b8]); p.rect(2, 0, 11, 3, 0x5a3a20); for (const [x, y] of [[4, 14], [8, 12], [6, 10], [9, 15], [4, 8], [8, 7]]) p.rect(x, y, x + 1, y, 0xf0d870); }],
    teeth: [18, 12, p => { p.ell(9, 6, 8, 5, [0xffa0b0, 0xff7a90, 0xc84a60]); for (let x = 3; x <= 14; x += 2) { p.rect(x, 3, x, 5, 0xfff8e0); p.rect(x, 7, x, 9, 0xfff8e0); } p.rect(11, 3, 11, 5, 0xffd23f); }],
    egg: [14, 18, p => { p.rrect(1, 3, 12, 17, 2, [0xc8e8a0, 0x9ac86a, 0x6a9a3a]); p.rect(2, 0, 11, 3, 0xd83a2a); p.ell(7, 11, 4, 5, [0xffffff, 0xf4ecd8, 0xc8c0a8]); }],
    eye: [14, 14, p => { p.ell(7, 7, 6, 6, [0xffffff, 0xf0ecf0, 0xc8c0d0]); p.line([[1, 6], [4, 7]], 0xff3a3a); p.line([[11, 10], [9, 9]], 0xff3a3a); p.line([[6, 12], [7, 10]], 0xff3a3a); p.ell(8, 6, 3, 3, 0x2a8ad8); p.rect(8, 6, 8, 6, 0x1a1020); }],
    skull: [16, 13, p => { p.ell(9, 5, 6, 5, [0xfff8e0, 0xe8dcc0, 0xb8a888]); p.poly([[3, 6], [0, 11], [8, 12], [10, 8]], [0xfff8e0, 0xe8dcc0, 0xb8a888]); p.rect(9, 4, 10, 5, 0x1a1020); p.rect(1, 11, 1, 12, 0xfff8e0); p.rect(3, 11, 3, 12, 0xfff8e0); }],
    rat: [20, 16, p => { p.ell(10, 10, 8, 6, GR); p.ell(4, 6, 4, 4, GR); p.ell(4, 2, 2, 2, PK); p.rect(2, 5, 2, 5, 0x1a1020); p.line([[3, 7], [3, 9]], 0x1a1020); p.line([[18, 12], [19, 8], [17, 5]], 0xff9ab0); p.line([[8, 7], [8, 13]], 0xf4ecd8); }],
    bessie: [22, 18, p => { p.ell(11, 11, 9, 6, [0xffffff, 0xf0ecf0, 0xc8c0d0]); p.ell(7, 10, 3, 2, 0x2a2a3a); p.ell(15, 13, 2, 2, 0x2a2a3a); p.ell(4, 6, 4, 4, [0xffffff, 0xf0ecf0, 0xc8c0d0]); p.ell(3, 8, 3, 2, [0xffc0d0, 0xff9ab0, 0xc85a78]); p.rect(2, 1, 2, 2, 0xffd23f); p.rect(6, 1, 6, 2, 0xffd23f); p.rect(3, 5, 3, 5, 0x1a1020); }],
    gold: [22, 16, p => { p.poly([[1, 15], [21, 15], [21, 5], [1, 10]], [0xfff8b0, 0xffd23f, 0xc8902a]); p.poly([[1, 10], [21, 5], [17, 1]], [0xfffce0, 0xfff0a0, 0xffd23f]); p.ell(7, 12, 2, 1, 0xc8902a); p.ell(15, 10, 2, 2, 0xc8902a); p.px(19, 3, 0xffffff); }]
  };
  for (const k in ITEM) pixSprite(scene, 'dv_it_' + k, ITEM[k][0], ITEM[k][1], ITEM[k][2]);
}
// rat holes on the whack cabinet: [x from centre, y on screen (art px), scale]. Back row smaller.
const DV_HOLES = [[-78, 104, 0.95], [0, 104, 0.95], [78, 104, 0.95], [-104, 152, 1.15], [0, 152, 1.15], [104, 152, 1.15]];

// 7-segment LED digits, drawn with rects (art px s per segment-thickness)
const DV_SEG = [0x3f, 0x06, 0x5b, 0x4f, 0x66, 0x6d, 0x7d, 0x07, 0x7f, 0x6f];
function dvLed(g, x, y, s, n, digits, on, off, z) {
  const str = String(Math.max(0, Math.floor(n))).padStart(digits, ' ').slice(-digits), L = 4 * s, T = s;
  for (let i = 0; i < digits; i++) {
    const ch = str[i], m = ch === ' ' ? 0 : DV_SEG[+ch], ox = x + i * (L + 3 * T);
    const S = [[ox + T, y, L, T], [ox + T + L, y + T, T, L], [ox + T + L, y + 2 * T + L, T, L], [ox + T, y + 2 * T + 2 * L, L, T], [ox, y + 2 * T + L, T, L], [ox, y + T, T, L], [ox + T, y + T + L, L, T]];
    S.forEach((r, k) => g.fillStyle((m >> k) & 1 ? on : off, 1).fillRect(r[0] * z, r[1] * z, r[2] * z, r[3] * z));
  }
}

// ---------------------------------------------------------------- shared: paying, prizes, the HUD, leaving
class DiveBase extends Phaser.Scene {
  diveInit(id) {
    this.G = Dive.get(id); this.t = 0; this.going = false; this.ph = 'title'; this.fx = [];
    makeTextures(this); makeDiveArt(this);
    this.cameras.main.setBackgroundColor('#0a0610'); this.cameras.main.fadeIn(260, 0, 0, 0);
    Sound.init(); Sound.music('bar');
    const W = this.scale.width, H = this.scale.height; this.W = W; this.H = H; this.z = H / 200; this.cw = W / this.z; this.mx = this.cw / 2;
    const z = this.z;
    this.F = (s, c, o) => Object.assign({ fontFamily: PIXEL, fontSize: Math.max(7, Math.round(s * z)) + 'px', color: c, stroke: '#1a1020', strokeThickness: Math.max(2, Math.round(z * 1.4)) }, o || {});
    this.add.tileSprite(0, 0, Math.ceil(this.cw) + 2, 200, 'dv_wall').setOrigin(0).setScale(z).setDepth(0);
    const ex = this.add.text(8, 8, 'LEAVE  (B)', { fontFamily: PIXEL, fontSize: Math.max(9, Math.round(3.6 * z)) + 'px', color: '#ffffff', stroke: '#1a1020', strokeThickness: 3, backgroundColor: '#2a1a2a', padding: { x: 6, y: 4 } }).setDepth(30);
    this.exitBox = { x: 8, y: 8, w: ex.width, h: ex.height };
    this.add.image(W - 10, 10 + 3 * z, 'dv_crumb').setOrigin(1, 0.5).setScale(z * 1.6).setDepth(30);
    this.crT = this.add.text(W - 16 - 10 * z, 10 + 3 * z, '', this.F(4.4, '#ffd23f')).setOrigin(1, 0.5).setDepth(30); this.shownCr = Meta.crumbs();
    this.capT = this.add.text(W / 2, H - 3 * z, '', this.F(3.6, '#ffe0f0', { align: 'center' })).setOrigin(0.5, 1).setDepth(30);
    this.input.on('pointerdown', p => { if (p.x <= this.exitBox.x + this.exitBox.w && p.y <= this.exitBox.y + this.exitBox.h) { this.leave(); return; } this.held = true; this.press(true, p); });
    this.input.on('pointerup', p => { if (this.held) { this.held = false; this.press(false, p); } });
    const kb = this.input.keyboard;
    if (kb) { for (const k of ['SPACE', 'ENTER', 'UP']) { kb.on('keydown-' + k, e => { if (!e.repeat) this.press(true, null); }); kb.on('keyup-' + k, () => this.press(false, null)); } kb.on('keydown-ESC', () => this.leave()); }
    const padOff = typeof Pad !== 'undefined' ? Pad.on(b => { if (b === 'a' || b === 'x' || b === 'up') { if (this.padPress) this.padPress(); else { this.press(true, null); this.time.delayedCall(140, () => this.press(false, null)); } } else if (b === 'b' || b === 'back') this.leave(); }) : null;
    if (padOff) this.events.once('shutdown', padOff);
    const rs = () => { if (this.ph === 'title' || this.ph === 'over') this.scene.restart(); };
    this.scale.on('resize', rs); this.events.once('shutdown', () => this.scale.off('resize', rs));
  }
  A(x, y) { return [x * this.z, y * this.z]; }
  say(m) { this.capT.setText(m).setAlpha(1); this.capT0 = this.t; }
  // a go costs crumbs. Test mode (everything open) plays free if you're short.
  payGo() {
    const c = this.G.cost, cr = Meta.crumbs();
    if (cr < c && !Progress.testMode) { Sound.sfx('clunk'); this.say('NOT ENOUGH CRUMBS: ' + c + ' A GO'); this.cameras.main.shake(120, 0.004); return false; }
    if (cr >= c) Meta.addCrumbs(-c); Sound.sfx('coin'); return true;
  }
  // pay out: crumbs fly from (x, y) to the counter, a few at a time
  payOut(n, x, y) {
    if (n <= 0) return; Meta.addCrumbs(n);
    const W = this.W, z = this.z, k = Math.min(14, n);
    for (let i = 0; i < k; i++) { const im = this.add.image(x, y, 'dv_crumb').setScale(z * 1.4).setDepth(29);
      this.tweens.add({ targets: im, x: x + (Math.random() - 0.5) * 60 * z, y: y - 20 * z - Math.random() * 30 * z, duration: 260, ease: 'Quad.easeOut', delay: i * 50,
        onComplete: () => this.tweens.add({ targets: im, x: W - 10 - 3 * z, y: 10 + 3 * z, scale: z, duration: 420, ease: 'Quad.easeIn', onComplete: () => { im.destroy(); Sound.sfx('coin'); } }) }); }
  }
  pop(x, y, s, col, size, up) {   // a word that pops and floats off
    const t = this.add.text(x, y, s, this.F(size || 6, col || '#ffffff', { strokeThickness: Math.max(3, Math.round(this.z * 2)) })).setOrigin(0.5).setDepth(25).setScale(0.3);
    this.tweens.add({ targets: t, scale: 1, duration: 180, ease: 'Back.easeOut' });
    this.tweens.add({ targets: t, y: y - (up === undefined ? 18 : up) * this.z, alpha: 0, delay: 500, duration: 500, onComplete: () => t.destroy() });
    return t;
  }
  bits(x, y, n, cols, spd, grav, tex) {   // little flying bits (teeth, goo, sparks)
    for (let i = 0; i < n; i++) { const a = -Math.PI / 2 + (Math.random() - 0.5) * 2.6, v = (0.5 + Math.random()) * (spd || 60) * this.z;
      const o = tex ? this.add.image(x, y, tex).setScale(this.z) : this.add.rectangle(x, y, (1 + Math.floor(Math.random() * 2)) * this.z, (1 + Math.floor(Math.random() * 2)) * this.z, cols[i % cols.length]);
      o.setDepth(24); this.fx.push({ o, vx: Math.cos(a) * v, vy: Math.sin(a) * v, g: (grav || 220) * this.z, life: 0.9 + Math.random() * 0.4, spin: tex ? (Math.random() - 0.5) * 20 : 0 }); }
  }
  tickFx(dt) {
    this.fx = this.fx.filter(f => { f.life -= dt; f.vy += f.g * dt; f.o.x += f.vx * dt; f.o.y += f.vy * dt; if (f.spin) f.o.rotation += f.spin * dt; if (f.life < 0.3) f.o.setAlpha(Math.max(0, f.life / 0.3)); if (f.life <= 0) { f.o.destroy(); return false; } return true; });
    const cr = Meta.crumbs(); if (this.shownCr !== cr) this.shownCr += Math.sign(cr - this.shownCr) * Math.max(1, Math.floor(Math.abs(cr - this.shownCr) / 6)); this.crT.setText(String(this.shownCr));
    if (this.capT0 !== undefined && this.t - this.capT0 > 4) this.capT.setAlpha(Math.max(0, 1 - (this.t - this.capT0 - 4)));
  }
  // the title card / the results: a panel in the middle
  panel(lines) {
    if (this.pan) this.pan.destroy(); const z = this.z, c = this.pan = this.add.container(this.W / 2, this.H * 0.5).setDepth(26);
    const T = lines.map(([s, col, sz]) => this.add.text(0, 0, s, this.F(sz || 5, col || '#ffffff', { align: 'center' })).setOrigin(0.5));
    const h = T.reduce((a, t) => a + t.height + 3 * z, 0) + 6 * z, w = Math.max(...T.map(t => t.width)) + 16 * z;
    c.add(this.add.rectangle(0, 0, w, h, 0x0e0618, 0.92).setStrokeStyle(Math.max(2, z), 0xffd23f));
    let y = -h / 2 + 6 * z; for (const t of T) { t.setY(y + t.height / 2); y += t.height + 3 * z; c.add(t); }
    c.setScale(0.6); this.tweens.add({ targets: c, scale: 1, duration: 220, ease: 'Back.easeOut' });
  }
  hidePanel() { if (this.pan) { const p = this.pan; this.pan = null; this.tweens.add({ targets: p, scale: 0.5, alpha: 0, duration: 140, onComplete: () => p.destroy() }); } }
  titleCard(how) { this.panel([[this.G.name, '#ffd23f', 7], [how, '#ffe0f0', 3.6], ['TAP TO PLAY: ' + this.G.cost + ' CRUMBS', '#7dff8a', 4.2]].concat(Dive.best(this.G.id) ? [['BEST ' + Dive.best(this.G.id), '#9fa6c2', 3.4]] : [])); }
  results(score, prize, extra) {
    const nb = Dive.setBest(this.G.id, score);
    this.panel([[extra || 'GAME OVER', '#ff9ab0', 4.4], [String(score), '#ffd23f', 11], [nb ? 'NEW BEST!' : 'BEST ' + Dive.best(this.G.id), nb ? '#7dff8a' : '#9fa6c2', 3.6], [prize > 0 ? '+' + prize + ' CRUMBS' : 'NO CRUMBS', prize > 0 ? '#ffd23f' : '#9fa6c2', 5], ['TAP TO GO AGAIN', '#ffffff', 3.4]]);
    if (prize > 0) this.time.delayedCall(500, () => this.payOut(prize, this.W / 2, this.H / 2));
    if (nb) Sound.sfx('bells'); else Sound.sfx(prize > 0 ? 'ding' : 'slotaww');
    this.ph = 'over'; this.overT = this.t;
  }
  leave() { if (this.going) return; this.going = true; Sound.sfx('wave'); this.cameras.main.fadeOut(260, 0, 0, 0); this.time.delayedCall(280, () => this.scene.start('barroom', { at: this.G.x })); }
}

// ---------------------------------------------------------------- RAT-A-WHACK
// 30 seconds. Rats pop up out of six holes in a mouldy cheese: tap one to splat it with the pan. RAT +1, a FAT RAT in
// a saucepan helmet needs two whacks (+3), a GOLDEN RAT +5 (quick!). GRANNY: don't. She's -5 and she swings her handbag.
// A streak of 5 hits adds +1 a hit, 10 adds +2. Crumbs: a crumb per 12 points, up to 10 (a go costs 5).
const WK = { T: 30, KIND: [['rat', 60], ['fat', 15], ['gold', 8], ['gran', 17]] };
class DiveWhackScene extends DiveBase {
  constructor() { super('dv_whack'); }
  create() {
    this.diveInit('whack'); const z = this.z, mx = this.mx;
    this.add.image(...this.A(mx, 200), 'dv_wk_cab').setOrigin(0.5, 1).setScale(z).setDepth(1);
    this.add.text(...this.A(mx - 7, 37), 'RAT-A-WHACK', this.F(8.6, '#9aff5a', { stroke: '#0e3a0e', strokeThickness: Math.round(z * 2.2) })).setOrigin(0.5).setDepth(2);
    this.led = this.add.graphics().setDepth(2);
    this.holes = DV_HOLES.map(([dx, y, s]) => ({ x: mx + dx, y, s, rat: null }));
    this.holeIm = this.holes.map(h => this.add.image(h.x * z, h.y * z, 'dv_rat').setOrigin(0.5, 0).setScale(z * h.s).setDepth(3 + h.y / 1000).setVisible(false));
    this.score = 0; this.streak = 0; this.left = WK.T;
    this.titleCard('SPLAT THE RATS. NOT GRANNY.');
    this.say(['CLANK: MIND YOUR FINGERS.', 'CLANK: THE RATS ARE REAL. DON\'T ASK.', 'CLANK: GRANNY PLAYS FOR FREE.'][Math.floor(Math.random() * 3)]);
  }
  press(down, p) {
    if (!down || this.going) return;
    if (this.ph === 'title' || (this.ph === 'over' && this.t - this.overT > 0.8)) { if (!this.payGo()) return; this.hidePanel(); this.ph = 'play'; this.score = 0; this.streak = 0; this.left = WK.T; this.spawnT = 0.6; this.pops = 0; Sound.sfx('power'); return; }
    if (this.ph !== 'play' || !p) return;
    const z = this.z, wx = p.x / z, wy = p.y / z;
    let best = null, bd = 1e9; for (const h of this.holes) { const dx = Math.abs(wx - h.x), dy = wy - h.y; if (dx < 26 * h.s && dy > -40 * h.s && dy < 12) { const d = dx + Math.abs(dy + 14 * h.s); if (d < bd) { bd = d; best = h; } } }
    this.swing(p.x, p.y);
    const r = best && best.rat;
    if (!r || r.st === 'hit' || r.rise < 0.35) { Sound.sfx('tink'); this.streak = 0; return; }
    this.whack(best, r);
  }
  swing(x, y) {   // the pan comes down where you tapped
    const z = this.z, pan = this.add.image(x + 20 * z, y - 4 * z, 'dv_pan').setOrigin(0.25, 0.5).setScale(z * 1.2).setDepth(20).setAngle(-70);
    this.tweens.add({ targets: pan, angle: 10, duration: 70, ease: 'Quad.easeIn', onComplete: () => this.tweens.add({ targets: pan, alpha: 0, angle: -20, duration: 220, delay: 80, onComplete: () => pan.destroy() }) });
  }
  whack(h, r) {
    const z = this.z, x = h.x * z, y = (h.y - 18 * h.s) * z;
    if (r.k === 'gran') {
      r.st = 'hit'; r.hold = 0.9; r.tex = 'dv_gran_mad'; this.score = Math.max(0, this.score - 5); this.streak = 0;
      Sound.sfx('bonk'); Sound.sfx('cackle'); this.cameras.main.shake(260, 0.014); this.cameras.main.flash(120, 255, 60, 60);
      this.pop(x, y - 10 * z, ['OI!', 'MANNERS!', 'I\'M 94!', 'CHEEKY!'][Math.floor(Math.random() * 4)], '#ff6a8a', 7); this.pop(x, y + 8 * z, '-5', '#ff3a3a', 5, 10);
      return;
    }
    if (r.k === 'fat' && r.hp > 1) { r.hp--; r.tex = 'dv_fat1'; r.hold = Math.max(r.hold, 0.7); Sound.sfx('clang'); this.bits(x, y - 6 * z, 1, null, 90, 300, 'dv_helmet'); this.bits(x, y, 5, [0xffffff, 0xffe040], 70); this.streak++; this.score += 1; this.pop(x, y - 6 * z, 'CLANG!', '#c8ccd8', 5.5); return; }
    this.streak++; const bonus = this.streak >= 10 ? 2 : this.streak >= 5 ? 1 : 0, pts = ({ rat: 1, fat: 3, gold: 5 })[r.k] + bonus;
    this.score += pts; r.st = 'hit'; r.hold = 0.4; r.tex = 'dv_splat';
    Sound.sfx(r.k === 'gold' ? 'ding' : 'splat'); if (r.k !== 'gold') Sound.sfx('squeak');
    this.cameras.main.shake(70, 0.004);
    this.bits(x, y + 4 * z, 8, [0x9aff5a, 0x7dcc3a, 0xffd23f, 0xff6a8a], 70);           // cheesy rat goo
    this.bits(x, y + 6 * z, 2 + Math.floor(Math.random() * 2), null, 80, 260, 'dv_tooth');   // and teeth
    if (r.k === 'gold') { this.bits(x, y, 10, [0xffd23f, 0xffffff, 0xfff0a0], 90); }
    this.pop(x, y - 4 * z, '+' + pts, r.k === 'gold' ? '#ffd23f' : '#ffffff', r.k === 'gold' ? 8 : 6.5);
    if (this.streak === 5 || this.streak === 10 || this.streak % 10 === 0) this.pop(this.W / 2, 68 * z, 'STREAK ' + this.streak + '!', '#7dff8a', 5, 8);
  }
  spawn() {
    const free = this.holes.filter(h => !h.rat); if (!free.length) return;
    const h = free[Math.floor(Math.random() * free.length)], prog = 1 - this.left / WK.T;
    let roll = Math.random() * 100, k = 'rat'; for (const [kk, w] of WK.KIND) { if (roll < w) { k = kk; break; } roll -= w; }
    if (this.pops < 2 && k === 'gran') k = 'rat';
    const up = (k === 'gold' ? 0.55 : 1.25) - prog * (k === 'gold' ? 0.15 : 0.6);
    h.rat = { k, st: 'up', rise: 0, hold: up + (k === 'gran' ? 0.4 : 0), hp: k === 'fat' ? 2 : 1, tex: 'dv_' + k }; this.pops++;
    if (k !== 'gran') Sound.sfx('squeak');
  }
  update(time, delta) {
    const dt = Math.min(0.05, delta / 1000); this.t += dt; const z = this.z;
    if (this.ph === 'play') {
      this.left -= dt; const prog = 1 - this.left / WK.T;
      this.spawnT -= dt; if (this.spawnT <= 0) { this.spawn(); if (prog > 0.5 && Math.random() < prog * 0.5) this.spawn(); this.spawnT = 0.85 - prog * 0.45 + Math.random() * 0.25; }
      if (this.left <= 0) { this.left = 0; this.ph = 'end'; for (const h of this.holes) if (h.rat) { h.rat.st = 'down'; } Sound.sfx('alarm');
        this.time.delayedCall(900, () => this.results(this.score, Math.min(10, Math.floor(this.score / 12)), 'TIME!')); }
    }
    this.holes.forEach((h, i) => {
      const r = h.rat, im = this.holeIm[i]; if (!r) { im.setVisible(false); return; }
      if (r.st === 'up') { r.rise = Math.min(1, r.rise + dt * 7); if (r.rise >= 1) r.st = 'hold'; }
      else if (r.st === 'hold') { r.hold -= dt; if (r.hold <= 0) { r.st = 'down'; if (r.k !== 'gran' && this.ph === 'play') { this.streak = 0; if (Math.random() < 0.3) this.pop(h.x * z, (h.y - 30 * h.s) * z, 'NYAH!', '#c8ccd8', 3.6, 10); } } }
      else if (r.st === 'hit') { r.hold -= dt; if (r.hold <= 0) r.st = 'down'; }
      else if (r.st === 'down') { r.rise -= dt * (r.tex === 'dv_splat' ? 3 : 6); if (r.rise <= 0) { h.rat = null; im.setVisible(false); return; } }
      im.setTexture(r.tex); const fh = im.frame.realHeight, vis = Math.max(1, Math.round(fh * Math.min(1, r.rise))), wob = r.st === 'hold' && r.k !== 'gran' ? Math.round(Math.sin(this.t * 14 + i) * 0.6) : 0;
      im.setVisible(true).setCrop(0, 0, im.frame.realWidth, vis).setPosition(Math.round((h.x + wob) * z), Math.round((h.y + 1) * z - vis * z * h.s));
      if (r.k === 'gran' && r.st === 'hit') im.setAngle(Math.sin(this.t * 30) * 8); else im.setAngle(0);
    });
    // the LEDs on the sign: time left and the score
    const g = this.led; g.clear(); const mx = this.mx;
    dvLed(g, mx - 104, 26, 2, Math.ceil(this.left), 2, this.left < 6 && this.ph === 'play' && Math.floor(this.t * 4) % 2 ? 0xffffff : 0xff3a3a, 0x3a0a0a, z);
    dvLed(g, mx + 62, 26, 2, this.score, 3, 0xffd23f, 0x3a2a0a, z);
    if (this.ph === 'play' && this.streak >= 5) g.fillStyle(0x7dff8a, 0.5 + 0.5 * Math.sin(this.t * 10)).fillRect((mx - 30) * z, 46 * z, 60 * z, z);
    this.tickFx(dt);
  }
}

// ---------------------------------------------------------------- KNUCKLE BUSTER
// The pub boxer machine. Three punches. Each one: the power meter races up and down - tap to stop it, Chris swings.
// Higher = harder (333 max a punch; the red lamp at the very top is a CRITICAL). The bag's rat face gets more battered
// as you go, teeth everywhere. 850 or more knocks it clean off its chain. Crumbs: one per 100, +1 for a knockout.
const PN = { SPEED: [0.85, 1.15, 1.5], LAMPS: 22, KO: 850 };
class DivePunchScene extends DiveBase {
  constructor() { super('dv_punch'); }
  create() {
    this.diveInit('punch'); const z = this.z, mx = this.mx;
    this.add.image(...this.A(36, 108), 'br_dv_wanted').setScale(z * 1.6).setAngle(-4).setDepth(0.5).setAlpha(0.8);
    this.cab = this.add.image(...this.A(mx + 30, 200), 'dv_pn_cab').setOrigin(0.5, 1).setScale(z).setDepth(1);
    this.add.text(...this.A(mx + 30, 8), 'KNUCKLE BUSTER', this.F(5.4, '#ffd23f', { stroke: '#5a0e0e' })).setOrigin(0.5).setDepth(2);
    this.bag = this.add.image(...this.A(mx + 30, 58), 'dv_bag0').setOrigin(0.5, 0.02).setScale(z).setDepth(3);
    this.glove = this.add.image(...this.A(mx - 140, 250), 'dv_glove').setOrigin(0.6, 0.5).setScale(z * 1.3).setDepth(10).setAngle(-28);
    this.g = this.add.graphics().setDepth(2);
    this.add.text(...this.A(mx - 74, 34), 'POWER', this.F(3.2, '#ffffff')).setOrigin(0.5).setDepth(2);
    this.ba = 0; this.bv = 0; this.punchN = 0; this.total = 0; this.shown = 0; this.v = 0; this.dmg = 0; this.ph0 = 0;
    this.titleCard('STOP THE METER AT THE TOP');
    this.say(['CLANK: PRETEND IT\'S THE RAT KING.', 'CLANK: IT CAN\'T FEEL A THING. PROBABLY.', 'CLANK: NO KICKING. THIS IS A CLASSY JOINT.'][Math.floor(Math.random() * 3)]);
  }
  meter() { const p = this.ph0 % 2; return p < 1 ? p : 2 - p; }
  press(down) {
    if (!down || this.going) return;
    if (this.ph === 'title' || (this.ph === 'over' && this.t - this.overT > 0.8)) {
      if (!this.payGo()) return; this.hidePanel(); this.punchN = 0; this.total = 0; this.shown = 0; this.dmg = 0; this.ph = 'aim'; this.ph0 = 0;
      if (this.bagGone) { this.bagGone = false; this.bag.setTexture('dv_bag0').setPosition(...this.A(this.mx + 30, -80)).setAngle(0).setScale(this.z); this.tweens.add({ targets: this.bag, y: 58 * this.z, duration: 500, ease: 'Bounce.easeOut' }); }
      else this.bag.setTexture('dv_bag0');
      Sound.sfx('power'); return;
    }
    if (this.ph === 'aim') this.punch();
  }
  punch() {
    const z = this.z, mx = this.mx, v = this.v = this.meter(); this.ph = 'punch'; this.punchN++;
    const crit = v > 0.955, pts = crit ? 333 : Math.round(318 * Math.pow(v, 1.35));
    Sound.sfx('swish');
    // wind up, then in
    this.tweens.add({ targets: this.glove, x: (mx - 160) * z, y: 260 * z, angle: -34, duration: 140, ease: 'Quad.easeOut', onComplete: () => {
      this.tweens.add({ targets: this.glove, x: (mx + 22) * z, y: (106 + (1 - v) * 20) * z, angle: -6, scale: z * (1.15 + 0.15 * v), duration: 90, ease: 'Quad.easeIn', onComplete: () => {
        // IMPACT
        this.bv += 3 + v * 9; this.cameras.main.shake(80 + v * 200, 0.004 + v * 0.016);
        Sound.sfx(v > 0.6 ? 'bigsplat' : 'bonk'); if (crit) { Sound.sfx('crash'); this.cameras.main.flash(90, 255, 255, 255); }
        const bx = (mx + 30) * z, by = 112 * z;
        this.bits(bx, by, Math.floor(v * 5), null, 110, 300, 'dv_tooth');
        this.bits(bx, by, 4 + Math.floor(v * 10), [0xffd23f, 0x9aff5a, 0xffffff], 100 + v * 60);
        if (v > 0.4) this.dmg++;
        this.bag.setTexture('dv_bag' + Math.min(3, this.dmg));
        this.total += pts;
        this.pop(bx + 30 * z, by - 30 * z, crit ? 'CRITICAL!' : v > 0.8 ? 'WALLOP!' : v > 0.5 ? 'THWACK' : v > 0.25 ? 'BOP' : 'PAT...', crit ? '#ff3a3a' : '#ffffff', crit ? 7 : 5.5, 24);
        this.tweens.add({ targets: this.glove, x: (mx - 140) * z, y: 250 * z, angle: -28, scale: z * 1.3, duration: 320, delay: 140, ease: 'Quad.easeInOut' });
        this.time.delayedCall(1100, () => {
          if (this.punchN < 3) { this.ph = 'aim'; this.ph0 = 0; return; }
          const ko = this.total >= PN.KO;
          if (ko) { this.bagGone = true; Sound.sfx('clang'); Sound.sfx('bells'); this.pop(this.W / 2, 60 * z, 'KNOCKOUT!!', '#ff3a3a', 10, 6);
            this.tweens.add({ targets: this.bag, x: this.W + 80 * z, y: -60 * z, angle: 540, duration: 900, ease: 'Quad.easeIn' }); }
          this.ph = 'end'; this.time.delayedCall(ko ? 1300 : 500, () => this.results(this.total, Math.min(10, Math.floor(this.total / 100) + (ko ? 1 : 0)), ko ? 'KNOCKOUT!' : 'FINAL SCORE'));
        });
      } });
    } });
  }
  update(time, delta) {
    const dt = Math.min(0.05, delta / 1000); this.t += dt; const z = this.z, mx = this.mx, g = this.g;
    if (this.ph === 'aim') this.ph0 += dt * 2 * PN.SPEED[Math.min(2, this.punchN)];
    // the bag on its hinge: a spring. It swings back (foreshortens) and a little to the right
    if (!this.bagGone) { this.bv += (-30 * this.ba - 2.2 * this.bv) * dt; this.ba += this.bv * dt; const a = Math.max(-0.6, Math.min(1.45, this.ba));
      this.bag.setScale(z, z * Math.max(0.15, Math.cos(a))).setAngle(a * 9 + Math.sin(this.t * 1.3) * 1.5); }
    // the LED score rolls up
    if (this.shown < this.total) { this.shown = Math.min(this.total, this.shown + Math.max(3, Math.ceil((this.total - this.shown) * dt * 6))); if (Math.floor(this.t * 30) % 2) Sound.sfx('blip'); }
    g.clear();
    dvLed(g, mx + 30 - 38, 20, 3, this.shown, 3, 0xff3a2a, 0x3a0808, z);
    for (let k = 0; k < 3; k++) g.fillStyle(k < this.punchN ? 0xffd23f : 0x3a2a0a, 1).fillRect((mx + 30 - 50 + k * 4) * z, 22 * z, 2 * z, 2 * z);   // punches used
    // the power meter: a column of lamps, green to red, a skull lamp on top
    const n = PN.LAMPS, x0 = mx - 80, y0 = 40, lh = 6, lit = this.ph === 'aim' ? this.meter() : this.ph === 'punch' || this.ph === 'end' ? this.v : 0;
    g.fillStyle(0x1a1020, 1).fillRect((x0 - 2) * z, (y0 - 2) * z, 16 * z, (n * lh + 4) * z);
    for (let i = 0; i < n; i++) { const u = i / (n - 1), on = lit * n > i + 0.01, col = i === n - 1 ? 0xff2a2a : u < 0.5 ? 0x5aff5a : u < 0.8 ? 0xffd23f : 0xff8a2a;
      const y = y0 + (n - 1 - i) * lh; g.fillStyle(on ? col : Phaser.Display.Color.IntegerToColor(col).darken(70).color, 1).fillRect(x0 * z, y * z, 12 * z, (lh - 1) * z);
      if (on) g.fillStyle(0xffffff, 0.35).fillRect(x0 * z, y * z, 12 * z, z); }
    if (this.ph === 'aim' && Math.floor(this.t * 6) % 2) g.lineStyle(z, 0xff2a2a, 1).strokeRect((x0 - 2) * z, (y0 - 2) * z, 16 * z, (lh + 2) * z);
    this.tickFx(dt);
  }
}

// ---------------------------------------------------------------- THE GRABBER
// Hold to slide the claw right; let go and it drops. It grabs the top thing under it - dead centre holds best, and
// some things are just slippery. The claw is dodgy: a quarter of what it lifts falls off on the way back.
// The pile is mostly junk worth a crumb or nothing, a couple of plushies, and (when you're lucky) the GOLDEN WEDGE.
class DiveClawScene extends DiveBase {
  constructor() { super('dv_claw'); }
  create() {
    this.diveInit('claw'); const z = this.z, mx = this.mx;
    this.bx = mx - 125; this.by = 0;               // the cabinet's top-left (art px); the box is 4..246 x 30..162 inside it
    this.add.image(...this.A(mx, 200), 'dv_cl_cab').setOrigin(0.5, 1).setScale(z).setDepth(1);
    this.add.text(...this.A(mx, 13), 'THE GRABBER', this.F(7, '#fff0ff', { stroke: '#7a0e5a', strokeThickness: Math.round(z * 2) })).setOrigin(0.5).setDepth(2).setShadow(0, 0, '#ff2aa0', 8 * z, true, true);
    this.add.image(...this.A(this.bx + 4, 30), 'dv_cl_glass').setOrigin(0).setScale(z).setDepth(8);
    this.add.text(...this.A(this.bx + 28, 120), 'PRIZE', this.F(2.6, '#dff4ff')).setOrigin(0.5).setDepth(8).setAlpha(0.6);
    this.cable = this.add.graphics().setDepth(5);
    this.carr = this.add.image(0, 0, 'dv_carriage').setOrigin(0.5, 0.5).setScale(z).setDepth(5);
    this.claw = this.add.image(0, 0, 'dv_claw_o').setOrigin(0.5, 0).setScale(z).setDepth(6);
    this.FLOOR = 160; this.TOP = 40; this.HOME = this.bx + 28; this.RIGHT = this.bx + 232;
    this.cx = this.HOME; this.cy = this.TOP;
    this.items = []; for (const it of (this.registry.get('dv_pile') || this.makePile(24, true))) this.items.push(this.itemIm(it));
    this.titleCard('HOLD TO MOVE. LET GO TO DROP.');
    this.say(['CLANK: IT\'S NOT RIGGED. IT\'S... TEMPERAMENTAL.', 'CLANK: I DON\'T KNOW WHOSE TEETH THOSE ARE.', 'CLANK: THE GOLDEN ONE? NOBODY\'S EVER GOT IT.'][Math.floor(Math.random() * 3)]);
    this.events.once('shutdown', () => this.registry.set('dv_pile', this.items.map(o => o.it)));
  }
  pick(gold) { if (gold) return CLAW_ITEMS.find(c => c[0] === 'gold'); const tot = CLAW_ITEMS.reduce((a, c) => a + c[4], 0); let r = Math.random() * tot; for (const c of CLAW_ITEMS) { if (r < c[4]) return c; r -= c[4]; } return CLAW_ITEMS[0]; }
  makePile(n, fresh) {
    const out = [], spec = []; for (let i = 0; i < n; i++) spec.push(this.pick(fresh && i === 19));
    if (fresh) spec[13] = CLAW_ITEMS.find(c => c[0] === 'bessie');
    else if (Math.random() < 0.35) spec[Math.floor(Math.random() * n)] = CLAW_ITEMS.find(c => c[0] === 'gold');   // a refill might have a golden one in it
    spec.forEach((c, i) => { const row = i < 9 ? 0 : i < 17 ? 1 : 2, j = row === 0 ? i : row === 1 ? i - 9 : i - 17;
      out.push({ k: c[0], x: this.bx + 66 + row * 10 + j * (row === 2 ? 22 : 20) + Math.floor(Math.random() * 7) - 3, row, a: Math.floor(Math.random() * 3) * 15 - 15 }); });
    return out;
  }
  itemIm(it) { const im = this.add.image(0, 0, 'dv_it_' + it.k).setOrigin(0.5, 1).setScale(this.z).setDepth(3 + it.row * 0.1).setAngle(it.a); const o = { it, im }; this.place(o); return o; }
  restY(x, self) {   // where something dropped at x comes to rest: the floor, or on top of whatever's under it
    let y = this.FLOOR; for (const o of (this.items || [])) { if (o === self || o.it.gone) continue; const hw = (o.im.frame.realWidth + (self ? self.im.frame.realWidth : 14)) / 4 + 1; if (Math.abs(o.it.x - x) < hw) y = Math.min(y, o.it.y - o.im.frame.realHeight + 3); } return Math.max(this.TOP + 50, y);
  }
  place(o) { if (o.it.y === undefined) o.it.y = this.restY(o.it.x, o); o.im.setPosition(o.it.x * this.z, o.it.y * this.z).setDepth(3 + (this.FLOOR - o.it.y) / 400); }
  under() { let best = null; for (const o of this.items) { const hw = o.im.frame.realWidth / 2 + 3, top = o.it.y - o.im.frame.realHeight; if (Math.abs(o.it.x - this.cx) < hw && (!best || top < best.top)) best = { o, top, aim: 1 - Math.abs(o.it.x - this.cx) / hw }; } return best; }
  press(down) {
    if (this.going) return;
    if (down && (this.ph === 'title' || (this.ph === 'over' && this.t - this.overT > 0.6))) {
      if (!this.payGo()) return; this.hidePanel(); this.ph = 'ready'; this.say('HOLD TO MOVE THE CLAW');
      if (this.items.length < 16) { for (const it of this.makePile(8, false)) { it.x = this.bx + 66 + Math.floor(Math.random() * 170); this.items.push(this.itemIm(it)); } this.say('CLANK TOPS IT UP WITH... MORE JUNK'); }
      return;
    }
    if (this.ph === 'ready' && down) { this.ph = 'move'; Sound.sfx('grind'); return; }
    if (this.ph === 'move' && !down) this.drop();
  }
  padPress() { if (this.ph === 'move') this.drop(); else this.press(true); }   // a controller: A to start the claw, A again to drop it
  drop() { this.ph = 'drop'; Sound.sfx('whoosh'); const u = this.under(); this.target = u; this.dropTo = u ? u.top + 2 : this.FLOOR - 4; }
  grab() {
    const u = this.target; this.claw.setTexture('dv_claw_c'); Sound.sfx('clunk');
    if (!u) { this.prize = null; return; }
    const c = CLAW_ITEMS.find(q => q[0] === u.o.it.k), p = c[3] * Math.min(1, 0.3 + u.aim);
    if (Math.random() < p) { this.prize = u.o; this.slipAt = Math.random() < 1 - CLAW_KEEP ? 0.2 + Math.random() * 0.7 : 2; this.items = this.items.filter(o => o !== u.o); u.o.im.setDepth(6.5); }
    else { this.prize = null; this.tweens.add({ targets: u.o.im, angle: u.o.it.a + (Math.random() < 0.5 ? -20 : 20), duration: 120, yoyo: true }); this.say(['IT SLIPPED RIGHT THROUGH.', 'THE CLAW TICKLED IT.', 'NOT EVEN CLOSE. WELL, CLOSE.'][Math.floor(Math.random() * 3)]); }
  }
  fall(o, x, y) {   // something drops back onto the pile
    o.it.x = Math.max(this.bx + 62, Math.min(this.RIGHT, x)); o.it.y = undefined; this.items.push(o); const ry = this.restY(o.it.x, o); o.it.y = ry; o.it.a = Math.floor(Math.random() * 3) * 15 - 15;
    o.im.setDepth(6.5); this.tweens.add({ targets: o.im, y: ry * this.z, angle: o.it.a, duration: 380, ease: 'Bounce.easeOut', onComplete: () => this.place(o) }); Sound.sfx('boing');
  }
  win(o) {
    const c = CLAW_ITEMS.find(q => q[0] === o.it.k), z = this.z; Dive.addHaul(c[0]);
    this.tweens.add({ targets: o.im, y: 190 * z, duration: 300, ease: 'Quad.easeIn', onComplete: () => {
      o.im.destroy(); const ring = this.add.circle(this.W / 2, this.H * 0.42, 22 * z, 0x0e0618, 0.9).setStrokeStyle(z, 0xffd23f).setDepth(26.5).setScale(0.2), show = this.add.image(this.W / 2, this.H * 0.42, 'dv_it_' + c[0]).setScale(z).setDepth(27).setAlpha(0);
      this.tweens.add({ targets: ring, scale: 1, duration: 300, ease: 'Back.easeOut' }); this.tweens.add({ targets: show, alpha: 1, angle: 360, duration: 500, ease: 'Back.easeOut' });
      this.time.delayedCall(1600, () => this.tweens.add({ targets: [show, ring], alpha: 0, duration: 250, onComplete: () => { show.destroy(); ring.destroy(); } }));
      this.pop(this.W / 2, this.H * 0.72, c[1], c[2] >= 18 ? '#ffd23f' : '#ffffff', c[2] >= 18 ? 6.5 : 5, 4);
      this.time.delayedCall(450, () => this.pop(this.W / 2, this.H * 0.85, c[2] ? '+' + c[2] + ' CRUMB' + (c[2] > 1 ? 'S' : '') : 'WORTH NOTHING', c[2] ? '#ffd23f' : '#9fa6c2', 4.4, 4));
      if (c[2]) this.time.delayedCall(700, () => this.payOut(c[2], this.W / 2, this.H * 0.42));
      Sound.sfx(c[2] >= 18 ? 'bells' : c[2] ? 'ding' : 'slotaww');
      if (c[0] === 'gold') { this.cameras.main.flash(200, 255, 220, 80); this.bits(this.W / 2, this.H * 0.42, 30, [0xffd23f, 0xffffff, 0xfff0a0], 140); }
      Dive.setBest('claw', c[2]);
      this.time.delayedCall(1900, () => this.goAgain());
    } });
  }
  goAgain() { this.ph = 'over'; this.overT = this.t; this.panel([['ANOTHER GO?', '#ffd23f', 5], ['TAP: ' + this.G.cost + ' CRUMBS', '#7dff8a', 4]]); }
  update(time, delta) {
    const dt = Math.min(0.05, delta / 1000); this.t += dt; const z = this.z;
    if (this.ph === 'move') { this.cx += 46 * dt; if (this.cx >= this.RIGHT) { this.cx = this.RIGHT; this.drop(); } }
    else if (this.ph === 'drop') { this.cy += 60 * dt; if (this.cy + 20 >= this.dropTo) { this.cy = this.dropTo - 20; this.ph = 'shut'; this.shutT = 0.45; this.grab(); } }
    else if (this.ph === 'shut') { this.shutT -= dt; if (this.shutT <= 0) { this.ph = 'lift'; Sound.sfx('grind'); } }
    else if (this.ph === 'lift') { this.cy -= 45 * dt; if (this.cy <= this.TOP) { this.cy = this.TOP; this.ph = 'home'; this.from = this.cx; } }
    else if (this.ph === 'home') {
      this.cx -= 50 * dt;
      if (this.prize && (this.from - this.cx) / Math.max(1, this.from - this.HOME) > this.slipAt) { const o = this.prize; this.prize = null; this.claw.setTexture('dv_claw_o'); this.fall(o, this.cx, this.cy); Sound.sfx('slotaww'); this.say(['NOOO! THE DODGY CLAW!', 'IT JUST... LET GO.', 'CLANK: THAT\'S NORMAL.'][Math.floor(Math.random() * 3)]); }
      if (this.cx <= this.HOME) { this.cx = this.HOME; this.claw.setTexture('dv_claw_o'); Sound.sfx('clunk');
        if (this.prize) { const o = this.prize; this.prize = null; this.ph = 'won'; this.win(o); } else { this.ph = 'won'; this.time.delayedCall(400, () => this.goAgain()); } }
    }
    // the carriage on the rail, the cable, the claw, a held prize
    const sway = this.ph === 'move' || this.ph === 'home' ? Math.sin(this.t * 9) * 1.2 : 0;
    this.carr.setPosition(this.cx * z, 37.5 * z);
    this.cable.clear().lineStyle(Math.max(1, Math.round(z * 0.8)), 0x9aa4b8, 1).lineBetween(this.cx * z, 38 * z, (this.cx + sway) * z, (this.cy + 1) * z);
    this.claw.setPosition(Math.round((this.cx + sway) * z), Math.round(this.cy * z)).setAngle(-sway * 3);
    if (this.prize) this.prize.im.setPosition((this.cx + sway) * z, (this.cy + 20 + this.prize.im.frame.realHeight * 0.75) * z);
    // the junk is alive (ish): the teeth chatter, the eyeball looks about, the sock stinks
    for (const o of this.items) { const k = o.it.k;
      if (k === 'teeth') o.im.setScale(z, z * (1 + 0.12 * Math.max(0, Math.sin(this.t * 22 + o.it.x)) * (Math.sin(this.t * 0.9 + o.it.x) > 0.6 ? 1 : 0)));
      else if (k === 'eye') o.im.setFlipX(Math.sin(this.t * 0.7 + o.it.x) > 0);
      else if (k === 'sock' && Math.random() < dt * 1.5) { const s = this.add.rectangle(o.im.x + (Math.random() - 0.5) * 8 * z, o.im.y - 16 * z, z, 2 * z, 0x9aff5a, 0.8).setDepth(7); this.tweens.add({ targets: s, y: s.y - 14 * z, x: s.x + Math.sin(this.t) * 4 * z, alpha: 0, duration: 900, onComplete: () => s.destroy() }); }
      else if (k === 'gold' && Math.random() < dt * 3) { const s = this.add.rectangle(o.im.x + (Math.random() - 0.5) * 18 * z, o.im.y - Math.random() * 14 * z, z, z, 0xffffff).setDepth(7); this.tweens.add({ targets: s, alpha: 0, scale: 2, duration: 400, onComplete: () => s.destroy() }); } }
    this.tickFx(dt);
  }
}
