// =====================================================================================================================
//  minecart.js - BONUS: MINE CART MAYHEM (v3.265)
//  ------------------------------------------------------------------------------------------------------------------
//  Chris rides a mine cart down the rails of an old cheese mine. The cart rolls on by itself (faster downhill, slower
//  up, and it LEAPS the broken bits of track); all you do is shoot. Rats are everywhere:
//      LEDGE RATS   - scurry along rock shelves on the back wall, heading for the hole at the far end
//      MINER RATS   - pop up from behind crates by the track in hard hats and lob lit cheese bombs at the cart
//      ROCKET RATS  - zoom in from ahead, low over the rails
//      ROOF RATS    - (v3.266) run upside down along the cave roof to a hole in it
//      DANGLERS     - (v3.266) drop down from the roof on strings of mozzarella, swing, and climb back up
//  Shoot every rat you can: let more than 3 get away and the ride's over. Shoot the cheese bombs out of the air - three
//  bombs on the cart and it comes off the rails. Reach the buffers at the end to win the bonus prize (the same prize
//  rules as the other bonus rooms: Bonus.begin / Bonus.win, a gun, a life, or a run's legendary perk).
//  Controls: TOUCH / MOUSE - hold anywhere on the screen: Chris aims there and fires (a light-gun). Keys: hold Space /
//  Z / X to fire at the nearest rat (or bomb). Pad: the aim stick aims and fires, A fires at the nearest.
//  Side-on, one pixel grid: the view is MINE.RH art px tall, z screen px per art px. The near layer (rails, rock,
//  ledges, crates, lanterns) is pre-drawn into 512-px-wide canvas chunks; two wall layers scroll behind it.
// =====================================================================================================================
const MINE = {
  RH: 300,                    // the view's height (art px)
  len: 14500,                 // where the buffers are (art px of track)
  speed: 240,                 // the cart's speed on the flat (art px / s)
  escMax: 5,                  // rats that may get away
  hits: 3,                    // cheese bombs the cart can take
  fire: 0.09, shot: 760,      // fire interval (s), pellet speed
  g: 300,                     // gravity for bombs and leaps
  CW: 512                     // the near layer's chunk width
};

// (v3.272) THE ZONES: the mine changes as you go deeper - its rock, the light on the walls, what grows there, what's in
// the air. rock: [top, second, body, dark], roof: [body, speckle, edge], tint: wall light, deep: far light, acc: the glow
const MINE_ZONES = [
  { at: 0, name: null, rock: [0x6a5070, 0x4a3852, 0x3a2c42, 0x2a1e30], roof: [0x2e2236, 0x3e3046, 0x4a3a52], tint: 0xb8a0e0, deep: 0x9a80d0, acc: 0xffc23a, life: 'drip', deco: 'nugget' },
  { at: 0.2, name: 'THE CHEDDAR SEAM', rock: [0xb07a40, 0x7a5028, 0x5a3a1e, 0x3a2410], roof: [0x3a2614, 0x4e3420, 0x7a5028], tint: 0xffb070, deep: 0xff9040, acc: 0xffd23f, life: 'sparkle', deco: 'nugget' },
  { at: 0.42, name: 'CRYSTAL CAVERN', rock: [0x5a7ab0, 0x3a5488, 0x2a3c66, 0x1a2644], roof: [0x1a2644, 0x2a3c66, 0x3a5488], tint: 0x88b4ff, deep: 0x5a90ff, acc: 0x7ae8ff, life: 'sparkle', deco: 'crystal' },
  { at: 0.62, name: 'BLUE-MOULD GROTTO', rock: [0x5a8a6a, 0x3a6448, 0x2a4a34, 0x18301e], roof: [0x18301e, 0x2a4a34, 0x3a6448], tint: 0x8ae0a4, deep: 0x4ac070, acc: 0x9aff6a, life: 'spore', deco: 'shroom' },
  { at: 0.82, name: 'THE MOLTEN FORGE', rock: [0x8a4030, 0x642c20, 0x461e16, 0x2a100c], roof: [0x2a100c, 0x461e16, 0x642c20], tint: 0xff8a6a, deep: 0xff5020, acc: 0xffa030, life: 'ember', deco: 'magma' }
];
const mineLerp = (a, b, k) => { const r = (a >> 16 & 255) + ((b >> 16 & 255) - (a >> 16 & 255)) * k, g = (a >> 8 & 255) + ((b >> 8 & 255) - (a >> 8 & 255)) * k, bl = (a & 255) + ((b & 255) - (a & 255)) * k; return (Math.round(r) << 16) | (Math.round(g) << 8) | Math.round(bl); };

// (v3.273) SET PIECES: big scenery between the timber wall and the track (parallax 0.75), so the cave changes as you
// go - waterfalls (water / green slime / lava), clusters of diamonds, boulder heaps with a pickaxe, a rat fossil, a
// winding tower with a turning wheel, cheese geodes, giant glowing mushrooms, a heap of broken carts, rock pillars.
// Each stands on its own rock shelf (y 236 down) and is drawn in its own colours, lit only lightly by the zone.
const MINE_SP = {
  par: 0.75, gap: [230, 380],
  // which pieces each zone likes (repeats = more likely)
  pick: [
    ['rocks', 'water', 'tower', 'gems', 'carts', 'pillar', 'fossil'],
    ['geode', 'rocks', 'tower', 'geode', 'water', 'gems', 'carts'],
    ['gems', 'gems', 'water', 'pillar', 'gemsB', 'rocks', 'fossil'],
    ['shrooms', 'slime', 'shrooms', 'rocks', 'pillar', 'fossil'],
    ['lava', 'rocks', 'lava', 'tower', 'pillar', 'gemsR']
  ]
};
function makeMineSetPieces(scene) {
  if (madeTex(scene, 'mc_sp_rocks')) return;
  const ROCK = [0x6a6470, 0x4a4652, 0x34303c], DK = 0x1e1c24, WOOD = [0xc08850, 0x8a5a30, 0x5a3818], IRON = [0x8a90a0, 0x5a6070, 0x2e3240];
  const h = (x, y) => { const v = Math.sin(x * 12.9898 + y * 78.233) * 43758.5453; return v - Math.floor(v); };
  // the rock shelf every piece stands on: a lumpy ledge from y 236 down to the bottom of the view
  const shelf = (a, W, H, x0, x1) => {
    const top = H - 64;
    for (let x = x0; x <= x1; x++) {
      const t = top + Math.round(Math.sin(x * 0.21) * 2 + Math.sin(x * 0.07) * 3 + 4 * Math.pow(Math.abs((x - (x0 + x1) / 2) / ((x1 - x0) / 2)), 4));
      for (let y = t; y < H; y++) { if ((x * 7 + y * 3) % 5 < (y - t - 8) / 7) continue; a.px(x, y, y === t ? ROCK[0] : y < t + 3 ? ROCK[1] : (h(x, y) < 0.05 ? ROCK[2] : 0x2a2632)); }   // fading off into the dark below
    }
  };
  // ---- a waterfall: a lip of rock at the top, the fall, a churning pool on the shelf. 3 frames (streaks move down)
  const fall = (key, C, foam) => { for (let f = 0; f < 3; f++) pixSprite(scene, key + f, 64, 300, a => {
    shelf(a, 64, 300, 0, 63);
    a.poly([[0, 0], [63, 0], [58, 18], [44, 26], [22, 26], [6, 18]], ROCK); a.line([[10, 22], [24, 27], [42, 27], [54, 21]], DK);
    for (let y = 26; y < 240; y++) {
      const w = 11 + Math.round(y / 60), cx = 32 + Math.round(Math.sin(y * 0.03) * 1.5);
      for (let x = cx - w; x <= cx + w; x++) {
        const s = (x * 5 + Math.floor((y - f * 7) / 3) * 3) % 11, edge = Math.abs(x - cx) >= w - 1;
        a.px(x, y, edge ? C[2] : s === 0 ? C[3] : s < 4 ? C[0] : s < 7 ? C[1] : C[2]);
      }
    }
    for (let i = 0; i < 26; i++) { const x = 32 + Math.round(Math.sin(i * 2.3 + f * 1.7) * 22), y = 236 + Math.round(Math.cos(i * 1.9 + f) * 5) - (i % 3); a.ell(x, y, 3, 2, i % 2 ? foam : C[3]); }
    a.rect(6, 240, 57, 244, C[1]); a.rect(10, 240, 53, 241, foam);
  }, 0); };
  fall('mc_sp_water', [0x6ac8ff, 0x3a90e0, 0x2a60b0, 0xe8f8ff], 0xffffff);
  fall('mc_sp_slime', [0x9aff6a, 0x5ac84a, 0x2a8a3a, 0xe8ffd0], 0xd8ffb0);
  fall('mc_sp_lava', [0xffc040, 0xff8020, 0xc83a10, 0xfff0a0], 0xffe080);
  // ---- diamonds (or rubies / amethysts): a cluster of big cut crystals on the shelf, 2 frames (a glint moves)
  const gems = (key, G) => { for (let f = 0; f < 2; f++) pixSprite(scene, key + f, 96, 300, a => {
    shelf(a, 96, 300, 4, 91);
    for (const [x, w, ht, lean] of [[24, 9, 60, -10], [44, 13, 92, -2], [62, 10, 70, 8], [76, 7, 44, 14], [32, 7, 36, -16], [54, 6, 30, 4]]) {
      const b = 240, tx = x + lean, ty = b - ht;
      a.poly([[x - w, b], [tx - Math.round(w * 0.7), ty + 8], [tx, ty], [x, b]], G[1]);                     // the lit face
      a.poly([[x, b], [tx, ty], [tx + Math.round(w * 0.7), ty + 8], [x + w, b]], G[2]);                     // the shaded face
      a.line([[x, b], [tx, ty]], G[0]); a.line([[tx - Math.round(w * 0.7), ty + 8], [tx, ty], [tx + Math.round(w * 0.7), ty + 8]], G[0]);
      a.line([[x - w, b], [tx - Math.round(w * 0.7), ty + 8]], G[3]);
    }
    for (const [x, y] of f ? [[46, 156], [26, 186], [78, 200]] : [[64, 176], [36, 210], [43, 150]]) { a.rect(x - 3, y, x + 3, y, 0xffffff); a.rect(x, y - 3, x, y + 3, 0xffffff); a.px(x, y, G[0]); }
  }, 0); };
  gems('mc_sp_gems', [0xffffff, 0xb8f0ff, 0x6ab0e0, 0x3a6aa0]);
  gems('mc_sp_gemsB', [0xf0e0ff, 0xc89aff, 0x8a5ad0, 0x5a3a90]);
  gems('mc_sp_gemsR', [0xffe0d8, 0xff6a6a, 0xc02a3a, 0x7a1a2a]);
  // ---- a heap of boulders with a pickaxe stuck in it and a lantern
  pixSprite(scene, 'mc_sp_rocks', 120, 300, a => {
    shelf(a, 120, 300, 2, 117);
    for (const [x, y, rx, ry] of [[30, 228, 22, 16], [84, 226, 26, 18], [58, 214, 24, 20], [42, 196, 15, 12], [74, 192, 16, 13], [58, 178, 12, 10], [100, 234, 12, 8], [14, 234, 10, 7]]) {
      a.ell(x, y, rx, ry, [0x8a8490, 0x5a5662, 0x3a3644]); a.ell(x - Math.round(rx / 3), y - Math.round(ry / 2), Math.round(rx / 3), 2, 0x9a94a0);
      a.line([[x - Math.round(rx / 2), y + 2], [x, y + Math.round(ry / 2)]], DK);
    }
    a.line([[70, 186], [88, 150]], WOOD[2], 4); a.line([[70, 186], [88, 150]], WOOD[0], 2);                       // the pickaxe
    a.line([[76, 146], [88, 150], [100, 160]], IRON[1], 4); a.line([[77, 145], [88, 149], [99, 158]], IRON[0], 1);
    a.rect(24, 168, 25, 180, IRON[2]); a.rrect(20, 180, 29, 192, 2, [0xfff0a0, 0xffc040, 0xc08a20]); a.rect(19, 179, 30, 180, IRON[1]); a.rect(19, 193, 30, 194, IRON[1]);   // the lantern
  }, 0);
  // ---- a rat skeleton set in a slab of rock (a fossil)
  pixSprite(scene, 'mc_sp_fossil', 120, 300, a => {
    shelf(a, 120, 300, 2, 117);
    a.poly([[8, 238], [14, 150], [40, 128], [92, 132], [112, 160], [114, 238]], ROCK);
    for (let i = 0; i < 260; i++) { const x = 12 + (i * 37) % 100, y = 136 + (i * 53) % 100; a.px(x, y, ROCK[2]); }
    const B = 0xe8e0c8, B2 = 0xb8ae98;
    a.ell(36, 170, 11, 9, B); a.ell(33, 172, 3, 3, DK); a.poly([[44, 166], [56, 172], [44, 176]], B); a.ell(30, 160, 5, 5, B); a.ell(30, 160, 2, 2, B2);   // skull, ear
    for (let i = 0; i < 6; i++) { const x = 50 + i * 8; a.rect(x, 168, x + 5, 171, B); a.line([[x + 2, 172], [x + 1, 186 - Math.abs(i - 2.5) * 2]], B2, 2); }   // spine + ribs
    a.line([[98, 170], [104, 190], [100, 212], [92, 224]], B, 2);                                                    // the tail
    a.line([[58, 186], [56, 204]], B2, 2); a.line([[88, 186], [90, 204]], B2, 2);
  }, 0);
  // ---- a winding tower: timber legs, cross-braces, a wheel on top (the wheel is its own sprite, it turns)
  pixSprite(scene, 'mc_sp_tower', 80, 300, a => {
    shelf(a, 80, 300, 0, 79);
    a.line([[10, 240], [34, 96]], WOOD[1], 5); a.line([[70, 240], [46, 96]], WOOD[1], 5);
    a.line([[10, 240], [34, 96]], WOOD[0], 1); a.line([[70, 240], [46, 96]], WOOD[2], 1);
    for (const y of [130, 170, 210]) { const k = (240 - y) / 144, l = Math.round(10 + 24 * k), r = Math.round(70 - 24 * k); a.rect(l, y, r, y + 3, WOOD[1]); a.rect(l, y, r, y, WOOD[0]); }
    a.line([[16, 206], [60, 132]], WOOD[2], 2); a.line([[64, 206], [20, 132]], WOOD[2], 2);
    a.rect(28, 92, 52, 98, IRON[1]); a.rect(28, 92, 52, 92, IRON[0]);
    a.line([[48, 92], [62, 240]], 0x2a2a30); a.rect(58, 226, 66, 236, IRON[1]); a.rect(58, 226, 66, 228, 0xf8c840);   // the cable and a cheese bucket
  }, 0);
  pixSprite(scene, 'mc_sp_wheel', 36, 36, a => {
    a.ell(18, 18, 17, 17, IRON[2]); a.ell(18, 18, 15, 15, IRON[1]); a.ell(18, 18, 13, 13, -1);
    for (let i = 0; i < 6; i++) { const an = i * Math.PI / 3; a.line([[18, 18], [18 + Math.round(Math.cos(an) * 13), 18 + Math.round(Math.sin(an) * 13)]], IRON[0], 2); }
    a.ell(18, 18, 3, 3, IRON[0]);
  }, true);
  // ---- a cheese geode: a cracked rock egg, the inside lined with crystals of cheddar
  pixSprite(scene, 'mc_sp_geode', 100, 300, a => {
    shelf(a, 100, 300, 2, 97);
    a.ell(50, 194, 40, 46, [0x7a7480, 0x5a5662, 0x3a3644]);
    a.ell(50, 196, 28, 34, [0xfff0a0, 0xf8c840, 0xc08a20]);
    for (let i = 0; i < 18; i++) { const an = i / 18 * Math.PI * 2, x = 50 + Math.round(Math.cos(an) * 22), y = 196 + Math.round(Math.sin(an) * 28); a.poly([[x - 3, y], [50 + Math.round(Math.cos(an) * 12), 196 + Math.round(Math.sin(an) * 16)], [x + 3, y]], i % 2 ? 0xffd23f : 0xfff6c0); }
    a.ell(50, 196, 9, 12, [0xffe070, 0xe8a020, 0xa86a10]); a.ell(46, 190, 2, 3, 0xffffff);
    for (const [x, y] of [[36, 174], [62, 214], [58, 180]]) a.ell(x, y, 2, 2, 0xb87a18);
  }, 0);
  // ---- giant blue-mould mushrooms: tall stalks, glowing spotted caps
  pixSprite(scene, 'mc_sp_shrooms', 110, 300, a => {
    shelf(a, 110, 300, 2, 107);
    for (const [x, ht, r] of [[30, 110, 22], [72, 150, 28], [96, 70, 14], [52, 60, 12]]) {
      const top = 240 - ht;
      a.rect(x - 3, top, x + 3, 240, [0xe8f0e0, 0xb8c8b0, 0x8a9a84]); a.rect(x - 3, top, x - 2, 240, 0xf8fff0);
      a.ell(x, top, r, Math.round(r * 0.5), [0xb8ffb0, 0x5ad07a, 0x2a8a4a]); a.rect(x - r, top, x + r, top + 2, 0x2a6a3a);
      for (let i = 0; i < 4; i++) a.ell(x - r + 5 + i * Math.round((2 * r - 10) / 3), top - 3 + (i % 2) * 2, 2, 1, 0xe8ffe0);
    }
  }, 0);
  // ---- a heap of broken old carts
  pixSprite(scene, 'mc_sp_carts', 110, 300, a => {
    shelf(a, 110, 300, 2, 107);
    a.poly([[8, 238], [12, 208], [52, 206], [50, 238]], [0x8a6a50, 0x6a4a34, 0x4a3020]); a.rect(10, 207, 52, 209, IRON[1]);
    a.ell(18, 238, 5, 5, IRON[2]); a.ell(44, 238, 5, 5, IRON[2]);
    a.poly([[52, 240], [60, 200], [96, 186], [102, 222]], [0x8a6a50, 0x6a4a34, 0x4a3020]); a.line([[60, 200], [96, 186]], IRON[1], 2);
    a.ell(90, 232, 6, 6, IRON[1]); a.ell(90, 232, 3, 3, IRON[2]);
    a.poly([[28, 206], [36, 186], [74, 180], [70, 198]], [0x9a7a5a, 0x7a5a40, 0x5a3a24]); a.line([[36, 186], [74, 180]], IRON[0], 2);   // one on top, tipped
    for (const [x, y] of [[40, 196], [60, 190], [66, 230]]) a.poly([[x, y], [x + 4, y - 5], [x + 8, y]], [0xfff0a0, 0xf8c840, 0xc08a20]);
  }, 0);
  // ---- a rock pillar from floor to roof, worn in the middle
  pixSprite(scene, 'mc_sp_pillar', 64, 300, a => {
    shelf(a, 64, 300, 0, 63);
    for (let y = 0; y < 242; y++) {
      const w = Math.round(12 + 14 * Math.pow(Math.abs(y - 120) / 120, 1.6) + Math.sin(y * 0.15) * 1.5);
      for (let x = 32 - w; x <= 32 + w; x++) a.px(x, y, x < 32 - w + 3 ? ROCK[0] : x > 32 + w - 4 ? ROCK[2] : (Math.sin(y * 0.4 + x * 0.1) > 0.85 ? ROCK[0] : ROCK[1]));
    }
  }, 0);
}

function makeMineArt(scene) {
  if (madeTex(scene, 'mc_cartF')) return;
  const CHZ = [0xfff0a0, 0xf8c840, 0xc08a20], INK = 0x1a1020, IRON = [0x8a90a0, 0x5a6070, 0x2e3240], WOOD = [0xc08850, 0x8a5a30, 0x5a3818];
  // ---- the cart (v3.266: three-quarter view): the BACK layer (inside, the far rim, a pile of cheese, behind Chris)
  // and the FRONT layer (the planked front, the right side going back, a headlamp). 88 x 50; the pivot is the bottom
  // centre of the front face (40, 50). Both get pre-turned frames (cartFrames) so the pixels stay crisp at any tilt.
  pixSprite(scene, 'mc_cartB', 88, 50, a => {
    a.poly([[0, 12], [8, 4], [87, 4], [79, 12]], 0x2a1808);                                       // the inside
    a.line([[9, 6], [86, 6]], 0x5a3818); a.line([[9, 7], [86, 7]], 0x3a2410);
    for (const [x0, x1, top] of [[52, 66, 2], [62, 78, 0], [70, 84, 4]]) {                         // a pile of cheese wedges
      a.poly([[x0, 12], [Math.round((x0 + x1) / 2), top], [x1, 12]], CHZ);
      a.ell(Math.round((x0 + x1) / 2), top + 6, 1, 1, CHZ[2]); a.px(Math.round((x0 + x1) / 2) - 1, top + 2, CHZ[0]);
    }
    a.line([[8, 4], [87, 4]], IRON[0]); a.line([[8, 5], [87, 5]], IRON[1]); a.line([[0, 12], [8, 4]], IRON[1]);   // the far rim
  });
  pixSprite(scene, 'mc_cartF', 88, 50, a => {
    a.poly([[79, 12], [87, 5], [87, 34], [73, 49]], [0x8a5a30, 0x6a4422, 0x4a2c14]);                // the right side, going back
    for (const y of [20, 28]) a.line([[78, y], [86, y - 7]], 0x3a2410);
    a.line([[79, 11], [87, 4]], IRON[0]); a.line([[87, 4], [87, 33]], IRON[1]);
    a.poly([[0, 12], [79, 12], [73, 49], [6, 49]], WOOD);                                          // the front: oak planks
    for (const y of [21, 30, 39]) { a.line([[2, y], [77, y]], WOOD[2]); a.line([[2, y + 1], [77, y + 1]], WOOD[0]); }
    for (const [x, y, w] of [[9, 16, 6], [44, 25, 9], [22, 34, 7], [58, 43, 6], [62, 16, 5]]) a.line([[x, y], [x + w, y]], WOOD[2]);
    a.rrect(0, 10, 79, 14, 1, IRON); a.line([[1, 11], [78, 11]], 0xc8d0de);                       // the near rim
    for (const [xa, xb] of [[1, 7], [72, 78]]) a.poly([[xa, 14], [xb, 14], [xb + (xa < 40 ? 6 : -1), 49], [xa + (xa < 40 ? 6 : -1), 49]], IRON);   // corner bands
    a.rect(6, 45, 73, 49, IRON[1]); a.line([[6, 45], [73, 45]], IRON[0]); a.line([[6, 49], [73, 49]], IRON[2]);
    for (const [x, y] of [[4, 19], [5, 27], [6, 35], [75, 19], [74, 27], [73, 35], [14, 47], [30, 47], [49, 47], [65, 47]]) { a.px(x, y, 0xffffff); a.px(x, y + 1, IRON[2]); }
    a.rrect(30, 22, 49, 35, 2, CHZ);                                                               // a holey cheese badge
    for (const [x, y, r] of [[35, 27, 2], [43, 30, 1], [44, 25, 1], [37, 32, 1]]) a.ell(x, y, r, r, CHZ[2]);
    a.ell(66, 20, 4, 4, [0xffffff, 0xc8d0de, 0x6a7488]); a.ell(66, 20, 2, 2, [0xffffff, 0xfff6a0, 0xffd23f]);   // a headlamp
  });
  pixSprite(scene, 'mc_wheel', 17, 17, a => {
    a.ell(8, 8, 8, 8, IRON); a.ell(8, 8, 6, 6, IRON[2]); a.ell(8, 8, 2, 2, IRON[0]);
    a.line([[8, 3], [8, 13]], IRON[1], 2); a.line([[3, 8], [13, 8]], IRON[1], 2); a.px(8, 8, 0xffffff);
  });
  // ---- a MINER RAT: a bust (he hides behind a crate), hard hat and lamp, two frames: ready / throwing
  const F = [0xb8b0c0, 0x8a8296, 0x5a5266], PINK = [0xffc0d0, 0xf090a8, 0xb05a70], HAT = [0xffe060, 0xf0b020, 0xa06a10];
  for (const [key, up] of [['mc_miner', 0], ['mc_miner_b', 1]]) pixSprite(scene, key, 34, 36, a => {
    a.rrect(6, 24, 27, 35, 5, [0x6a8ac8, 0x3a5a98, 0x1e3460]);                             // dungarees
    a.rect(10, 24, 11, 31, 0x2a3a6a); a.rect(22, 24, 23, 31, 0x2a3a6a);
    a.ell(8, 9, 4, 4, F); a.ell(25, 9, 4, 4, F); a.ell(8, 9, 2, 2, PINK); a.ell(25, 9, 2, 2, PINK);   // ears
    a.ell(17, 16, 9, 8, F);                                                                  // head
    a.ell(17, 21, 5, 3, [0xffffff, F[0], F[1]]); a.ell(17, 19, 2, 1, PINK);
    for (const s of [-1, 1]) a.line([[17 + s * 4, 21], [17 + s * 11, 20]], 0xe0e0f0);
    for (const x of [13, 20]) { a.rect(x, 14, x + 1, 16, INK); a.px(x, 14, 0xffffff); }
    a.line([[15, 24], [17, 25], [19, 24]], INK);
    a.ell(17, 8, 10, 6, HAT); a.rect(5, 9, 29, 14, -1); a.rect(5, 10, 29, 11, HAT[1]); a.rect(6, 11, 28, 11, HAT[2]);   // the hard hat
    a.rrect(14, 3, 20, 8, 1, [0xffffff, 0xd0d8e8, 0x8a90a0]); a.rect(15, 4, 19, 6, 0xfff6a0);   // its lamp
    if (up) {                                                                                // arm up, a bomb in the paw
      a.line([[27, 26], [30, 18], [31, 12]], F[1], 2); a.ell(31, 9, 4, 4, [0xfff0a0, 0xf8c840, 0xc08a20]); a.line([[32, 5], [34, 2]], 0x5a3818); a.px(33, 1, 0xff9a2a);
    } else { a.line([[27, 28], [29, 24]], F[1], 2); a.ell(29, 22, 3, 3, F); }
  });
  // a lit cheese bomb: a little round of cheddar, a fuse, a spark (two frames)
  for (const [key, s] of [['mc_bomb', 0], ['mc_bomb_b', 1]]) pixSprite(scene, key, 20, 22, a => {
    a.ell(9, 13, 8, 8, CHZ); a.ell(6, 12, 2, 2, CHZ[2]); a.ell(12, 16, 1, 1, CHZ[2]); a.ell(13, 10, 1, 1, CHZ[2]); a.rect(5, 8, 6, 9, 0xffffff);
    a.rect(8, 4, 11, 6, 0x5a6070); a.line([[10, 4], [13, 1]], 0x5a3818);
    if (s) { a.rect(14, 0, 15, 1, 0xffffff); a.px(16, 0, 0xffd23f); a.px(13, 0, 0xff9a2a); a.px(16, 2, 0xff9a2a); } else { a.px(14, 0, 0xff9a2a); a.px(13, 1, 0xffd23f); a.px(15, 1, 0xffd23f); }
  });
  pixSprite(scene, 'mc_pellet', 6, 4, a => { a.rrect(0, 0, 5, 3, 1, [0xfff6c0, 0xffd23f, 0xc08a10]); });
  // ---- the cave walls (scrolling layers behind the rails). Back: deep, dark, a few cheese crystals. Mid: the mine's
  // timber arches, cheese seams in the rock, and the drop into the dark below.
  // (v3.272) all three are drawn in neutral greys and lit (tinted) by the zone you're in
  pixSprite(scene, 'mc_deep', 256, 300, a => {                                     // the far dark: faint glows, a bright floor far below
    a.rect(0, 0, 255, 299, 0x1e1e26);
    for (let i = 0; i < 420; i++) { const x = (i * 53) % 256, y = (i * 97) % 300; a.px(x, y, 0x26262e); }
    for (const [x, y, r] of [[40, 90, 18], [170, 60, 12], [210, 150, 22], [100, 190, 14]]) for (let yy = -r; yy <= r; yy++) for (let xx = -r; xx <= r; xx++) { const d = (xx * xx + yy * yy) / (r * r); if (d < 1 && (xx + yy * 3 + 99) % (d < 0.4 ? 2 : 3) === 0) a.px(x + xx, y + yy, d < 0.4 ? 0x3a3a46 : 0x2e2e38); }
    for (let y = 236; y < 300; y++) for (let x = 0; x < 256; x++) if ((x + y * 3) % 4 < Math.min(4, (y - 236) / 12)) a.px(x, y, 0x4a4a58);   // a glow down in the depths
  }, 0);
  pixSprite(scene, 'mc_far', 320, 300, a => {                                      // distant caverns: columns, spikes, a rock bridge, lamps
    const C0 = 0x383844, C1 = 0x4a4a58;
    for (const [x, w] of [[30, 26], [170, 38], [262, 20]]) for (let y = 0; y < 300; y++) { const ww = Math.round(w * (0.55 + 0.45 * Math.abs(Math.cos(y / 300 * Math.PI))) + Math.sin(y * 0.2 + x) * 2); a.rect(x - ww, y, x + ww, y, C0); a.px(x - ww, y, C1); }
    for (const [x, h, w] of [[90, 70, 12], [120, 40, 8], [230, 56, 10], [300, 34, 7]]) a.poly([[x - w, 300], [x, 300 - h], [x + w, 300]], C0);
    for (const [x, h, w] of [[100, 46, 9], [214, 30, 7], [300, 52, 10]]) a.poly([[x - w, 0], [x, h], [x + w, 0]], C0);
    a.poly([[30, 176], [100, 160], [170, 172], [170, 184], [100, 172], [30, 188]], C0);
    for (const [x, y] of [[64, 168], [130, 162], [196, 120], [36, 60], [262, 200]]) { a.rect(x, y, x + 1, y + 1, 0xfff0c0); a.px(x - 1, y, 0x8a8070); a.px(x + 2, y + 1, 0x8a8070); }
  });
  pixSprite(scene, 'mc_wall', 384, 300, a => {
    const h = (x, y) => { const v = Math.sin(x * 12.9898 + y * 78.233) * 43758.5453; return v - Math.floor(v); };
    // two openings onto the caverns behind (irregular): the wall is see-through there
    const holes = [[96, 112, 46, 62], [292, 86, 30, 40]];
    const inHole = (x, y) => holes.some(([cx, cy, rx, ry]) => { const th = Math.atan2(y - cy, x - cx), n = 1 + 0.1 * Math.sin(th * 3 + cx) + 0.06 * Math.sin(th * 7 + cy) + 0.03 * Math.sin(th * 13); const dx = (x - cx) / (rx * n), dy = (y - cy) / (ry * n); return dx * dx + dy * dy < 1; });
    const rim = (x, y) => !inHole(x, y) && (inHole(x + 2, y) || inHole(x - 2, y) || inHole(x, y + 2) || inHole(x, y - 2));
    for (let y = 0; y < 300; y++) for (let x = 0; x < 384; x++) {                   // rock in strata, with little lumps
      if (inHole(x, y)) continue;
      if (rim(x, y)) { a.px(x, y, inHole(x, y - 2) ? 0x5a5a66 : 0x1e1e24); continue; }
      const band = Math.sin((y + Math.sin(x * 0.05) * 6) * 0.11), lump = Math.sin(x * 0.31 + y * 0.17) * Math.sin(x * 0.13 - y * 0.29);
      a.px(x, y, band > 0.93 ? 0x46464f : lump > 0.6 ? 0x42424b : lump < -0.65 ? 0x3a3a43 : 0x3e3e48);
      if (h(x, y) < 0.012) a.px(x, y, 0x5a5a64);
    }
    for (const [x, y] of [[18, 210], [160, 64], [200, 230], [250, 180], [350, 150], [330, 250]]) {   // little clusters of cheese in the rock
      for (const [dx, dy, r] of [[0, 0, 2], [4, 1, 1.5], [-3, 3, 1.5], [2, 4, 1]]) a.ell(x + dx, y + dy, r, r, [0xe8b840, 0xc89a30, 0x8a6a20]);
    }
    // timber arches: two posts and a beam each, iron brackets
    for (const [p0, p1] of [[44, 146], [236, 338]]) {
      for (const x of [p0, p1]) { a.rect(x, 30, x + 7, 299, WOOD[1]); a.rect(x, 30, x + 1, 299, WOOD[0]); a.rect(x + 7, 30, x + 7, 299, WOOD[2]); for (let y = 60; y < 300; y += 47) a.rect(x + 2, y, x + 6, y, WOOD[2]); }
      a.rect(p0 - 8, 22, p1 + 15, 31, WOOD[1]); a.rect(p0 - 8, 22, p1 + 15, 23, WOOD[0]); a.rect(p0 - 8, 31, p1 + 15, 31, WOOD[2]);
      for (const x of [p0, p1]) { a.rect(x - 2, 29, x + 9, 35, IRON[1]); a.px(x + 1, 32, IRON[0]); a.px(x + 6, 32, IRON[0]); }
    }
    // a little far-off rail line along the wall (the rats' ore trains run on it), bridging the openings on stilts
    for (let x = 0; x < 384; x++) { a.px(x, 150, 0x8a90a0); a.px(x, 151, 0x4a4e5a); if (x % 6 < 3) a.px(x, 152, 0x5a3818); if (inHole(x, 156)) { if (x % 14 < 2) a.rect(x, 153, x, 190, 0x4a2c14); a.px(x, 153, 0x3a2410); } else { a.rect(x, 153, x, 154, 0x5a5a66); a.rect(x, 155, x, 157 + (x * 7 % 3), 0x2a2a32); } }
    for (let y = 210; y < 300; y++) for (let x = 0; x < 384; x++) if (!inHole(x, y) && (x * 7 + y * 3) % 5 < Math.min(5, (y - 210) / 13)) a.px(x, y, 0x18181e);   // falling away into the dark
  }, 0);
  // the near-dark foreground: rock teeth and a chain hanging into the top of the view, mounds along the bottom
  pixSprite(scene, 'mc_fore', 640, 300, a => {
    const K = 0x0c0a10, E = 0x1c1824;
    for (const [x, w, h] of [[40, 16, 26], [190, 26, 34], [330, 12, 18], [470, 22, 30], [590, 14, 22]]) { a.poly([[x - w, 0], [x + w, 0], [x + Math.round(w / 3), Math.round(h * 0.6)], [x, h], [x - Math.round(w / 2), Math.round(h * 0.5)]], K); a.line([[x - w, 1], [x - Math.round(w / 2), Math.round(h * 0.5)]], E); }
    for (const [x, w, h] of [[110, 60, 16], [400, 46, 12], [560, 70, 19]]) { a.ell(x, 300, w, h, K); a.ell(x - 4, 300 - h + 2, Math.round(w * 0.6), 2, E); }
    for (let y = 0; y < 64; y += 4) { a.rect(270, y, 272, y + 2, 0x2a2a30); a.rect(269, y + 2, 273, y + 3, 0x1e1e24); }   // the chain
    a.line([[271, 64], [271, 70], [276, 74], [279, 70]], 0x2a2a30, 2);
  });
  // an ore train far off along the wall: a rat in the front tub, then tubs of cheese
  pixSprite(scene, 'mc_train', 58, 14, a => {
    for (let i = 0; i < 3; i++) {
      const x = 2 + i * 19;
      a.rect(x, 5, x + 15, 11, IRON[1]); a.rect(x, 5, x + 15, 5, IRON[0]); a.px(x + 3, 13, 0x1a1a20); a.px(x + 12, 13, 0x1a1a20); a.rect(x + 2, 12, x + 4, 12, 0x2a2a30); a.rect(x + 11, 12, x + 13, 12, 0x2a2a30);
      if (i) a.poly([[x + 2, 5], [x + 6, 1], [x + 10, 3], [x + 13, 5]], [0xfff0a0, 0xf8c840, 0xc08a20]);
      if (i < 2) a.rect(x + 16, 8, x + 18, 8, 0x2a2a30);
    }
    a.ell(48, 3, 3, 3, [0xc8c0d0, 0x9a92a6, 0x6a6276]); a.px(46, 0, 0x9a92a6); a.px(51, 2, 0xffc0d0); a.px(49, 2, 0x1a1020);   // the rat driver (at the front: it heads right)
  });
  // the end of the line: red-and-white buffers, a MINE EXIT sign
  pixSprite(scene, 'mc_buffer', 36, 44, a => {
    a.rect(8, 10, 13, 43, WOOD[1]); a.rect(8, 10, 8, 43, WOOD[0]); a.rect(22, 10, 27, 43, WOOD[1]); a.rect(22, 10, 22, 43, WOOD[0]);
    a.line([[10, 40], [25, 18]], WOOD[2], 2);
    a.rrect(0, 6, 35, 19, 2, [0xff7a6a, 0xd83a3a, 0x8a1a1a]); for (const x of [5, 15, 25]) a.rect(x, 7, x + 4, 18, 0xf4f0e4);
    a.ell(1, 12, 3, 4, IRON); a.ell(34, 12, 3, 4, IRON);
  });
  pixSprite(scene, 'mc_sign', 64, 26, a => { a.rrect(0, 0, 63, 17, 2, WOOD); a.rect(3, 3, 60, 14, 0x2a6a2a); a.rect(12, 18, 14, 25, WOOD[2]); a.rect(49, 18, 51, 25, WOOD[2]); });
}

// turn a sprite to N angles, pixel by pixel (nearest), round a pivot: crisp turned art instead of a rotated sprite
function mineTurnFrames(scene, src, pfx, px0, py0, N, S) {
  if (scene.textures.exists(pfx + '0')) return;
  const img = scene.textures.get(src).getSourceImage(), w = img.width, h = img.height;
  const cv = document.createElement('canvas'); cv.width = w; cv.height = h; const cx = cv.getContext('2d'); cx.drawImage(img, 0, 0);
  const sd = cx.getImageData(0, 0, w, h).data;
  for (let i = 0; i < N; i++) {
    const t = scene.textures.createCanvas(pfx + i, S, S), ctx = t.getContext(), out = ctx.createImageData(S, S), od = out.data;
    const ang = i * Math.PI * 2 / N, ca = Math.cos(ang), sa = Math.sin(ang);
    for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
      const dx = x + 0.5 - S / 2, dy = y + 0.5 - S / 2, ix = Math.floor(dx * ca + dy * sa + px0), iy = Math.floor(-dx * sa + dy * ca + py0);
      if (ix < 0 || iy < 0 || ix >= w || iy >= h) continue;
      const si = (iy * w + ix) * 4, oi = (y * S + x) * 4;
      od[oi] = sd[si]; od[oi + 1] = sd[si + 1]; od[oi + 2] = sd[si + 2]; od[oi + 3] = sd[si + 3];
    }
    ctx.putImageData(out, 0, 0); t.refresh();
  }
}
const MINE_TURNS = 72;   // cart frames: one every 5 degrees

class MineScene extends Phaser.Scene {
  constructor() { super('minecart'); }

  create() {
    buildAllTextures(this); makeMineArt(this); makeMineSetPieces(this);
    mineTurnFrames(this, 'mc_cartF', 'mc_cartF_', 40, 50, MINE_TURNS, 140); mineTurnFrames(this, 'mc_cartB', 'mc_cartB_', 40, 50, MINE_TURNS, 140);
    Sound.init(); Sound.music('minecart');
    this.cameras.main.setBackgroundColor('#0a0610').fadeIn(300, 0, 0, 0);
    this.t = 0; this.done = false; this.leaving = false; this.goalHud = null; this.intro = 2.4;
    this.shot = 0; this.esc = 0; this.hits = 0; this.total = 0; this.fireCd = 0; this.flash = 0; this.hurtT = 0;
    this.fx = []; this.rats = []; this.bombs = []; this.shots = []; this.corpses = []; this.goo = [];
    this.P = { h: 0, floor: 0, vh: 0, vx: 0, thrusting: false, firing: 0, aimA: 0.15, power: 0, duck: false, facing: 1 };
    this.prize = ZeroGScene.prototype.pickPrize.call(this);
    Bonus.begin(this, 'minecart');
    this.f = (s, c) => ({ fontFamily: PIXEL, fontSize: s + 'px', color: c, stroke: '#1a1020', strokeThickness: 4 });
    this.makeTrack();
    this.build();
    this.cart = { x: 40, v: 0, air: null, ang: 0, bump: 0, gone: null };
    this.ptr = null;
    this.keys = this.input.keyboard ? this.input.keyboard.addKeys({ space: 'SPACE', z: 'Z', x: 'X' }) : null;
    const padOff = Pad.on(b => {
      if (b === 'back') return this.leave();
      if (this.done && this.t - this.doneT > 0.8) { if (b === 'x' || b === 'y') this.again(); else if (b === 'a' || b === 'b' || b === 'start') this.leave(); }
    });
    this.events.once('shutdown', padOff);
    if (this.input.keyboard) {
      this.input.keyboard.on('keydown-ESC', () => this.leave());
      this.input.keyboard.on('keydown', e => { if (this.done && this.t - this.doneT > 0.8) { if (e.key === 'r' || e.key === 'R') this.again(); else if (e.key === 'Enter') this.leave(); } });
    }
    // the light-gun: hold anywhere (not on the MAP button) and he shoots there
    const onBtn = p => p.x < 96 && p.y < 44;
    this.input.on('pointerdown', p => { if (!onBtn(p)) this.ptr = p; });
    this.input.on('pointerup', p => { if (this.ptr === p) this.ptr = null; });
    this.scale.on('resize', this.rebuild, this);
    this.events.once('shutdown', () => { this.scale.off('resize', this.rebuild, this); this.dropChunks(); });
  }
  rebuild() { if (!this.done) this.scene.restart(); }

  // ---- THE TRACK: a run of pieces - flat, hills, wooden trestle bridges over the drop, and gaps the cart leaps
  makeTrack() {
    const S = this.segs = [], L = MINE.len, R = (a, b) => a + Math.random() * (b - a);
    let x = 0, y = 225, last = 'rail';
    const add = (len, y1, kind) => { S.push({ x0: x, x1: x + len, y0: y, y1, kind }); x += len; y = y1; last = kind; return S[S.length - 1]; };
    this.loops = [];
    const loopAt = [0.27, 0.55, 0.8].map(f => f * L);
    add(520, 225, 'rail');
    while (x < L - 520) {
      const r = Math.random();
      if (loopAt.length && x >= loopAt[0]) {                                           // (v3.266) a LOOP-THE-LOOP
        loopAt.shift(); const R0 = 84;
        add(170, Math.min(250, Math.max(236, y)), 'rail');
        const sg = add(2 * R0 + 150, y, 'rail'); this.loops.push({ xL: Math.round(sg.x0 + 70 + R0), yL: y, R: R0 });
      } else if (r < 0.2 && last !== 'gap' && x > 900) {                                     // a leap: a little ramp, the gap, a landing
        add(120, Math.max(180, y - 16), 'rail'); add(R(100, 140), Math.min(250, Math.max(184, y + R(-8, 26))), 'gap'); add(170, y, 'rail');
      } else if (r < 0.75) add(R(160, 280), Math.min(255, Math.max(165, y + (Math.random() < 0.5 ? -1 : 1) * R(30, 64))), Math.random() < 0.5 && x > 600 ? 'bridge' : 'rail');   // swooping hills
      else add(R(110, 200), y, Math.random() < 0.4 ? 'bridge' : 'rail');
    }
    add(L + 600 - x, y, 'rail');
    this.endX = L; this.endY = y;
  }
  seg(x) { const S = this.segs; let lo = 0, hi = S.length - 1; while (lo < hi) { const m = (lo + hi + 1) >> 1; if (S[m].x0 <= x) lo = m; else hi = m - 1; } return S[lo]; }
  ty(x) { const s = this.seg(x), u = Math.max(0, Math.min(1, (x - s.x0) / (s.x1 - s.x0))); return s.y0 + (s.y1 - s.y0) * (1 - Math.cos(Math.PI * u)) / 2; }
  ceil(x) { return 24 + 9 * Math.sin(x * 0.009) + 6 * Math.sin(x * 0.031 + 1); }

  // ---- the near layer, drawn once into canvas chunks: rock, rails, trestles, ledges, crates, lanterns
  drawChunks() {
    const CW = MINE.CW, RH = MINE.RH, n = Math.ceil((MINE.len + 700) / CW);
    this.chunkKeys = [];
    const hash = (x, y) => { const h = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return h - Math.floor(h); };
    const col = c => '#' + c.toString(16).padStart(6, '0');
    for (let c = 0; c < n; c++) {
      const key = 'mc_chunk' + c, x0 = c * CW;
      if (this.textures.exists(key)) this.textures.remove(key);
      const tex = this.textures.createCanvas(key, CW + 2, RH), ctx = tex.getContext();   // (2 px over into the next: no seams)
      const BW = CW + 2, img = ctx.createImageData(BW, RH), d = img.data;                   // (v3.272: into a pixel buffer - much quicker)
      const px = (x, y, w, h, cc, al) => {
        x = Math.round(x - x0); y = Math.round(y); const r = cc >> 16 & 255, g = cc >> 8 & 255, b = cc & 255, A = al === undefined ? 1 : al;
        for (let yy = Math.max(0, y); yy < Math.min(RH, y + h); yy++) for (let xx = Math.max(0, x); xx < Math.min(BW, x + w); xx++) {
          const i = (yy * BW + xx) * 4;
          if (A >= 1 || d[i + 3] === 0) { d[i] = r; d[i + 1] = g; d[i + 2] = b; d[i + 3] = A >= 1 ? 255 : Math.max(d[i + 3], A * 255); }
          else { d[i] += (r - d[i]) * A; d[i + 1] += (g - d[i + 1]) * A; d[i + 2] += (b - d[i + 2]) * A; }
        }
      };
      // (v3.272) zone extras behind everything: molten cheese falls into the drop (the forge)
      for (let fx = Math.ceil(x0 / 170) * 170; fx < x0 + CW + 2; fx += 170) {
        const Z = this.zoneOf(fx); if (Z.deco !== 'magma' || this.seg(fx).kind === 'rail' || hash(fx, 9) < 0.3) continue;
        for (let y = Math.round(this.ceil(fx)); y < RH; y++) { px(fx - 3, y, 7, 1, 0xc8401a); px(fx - 2, y, 5, 1, (y >> 2) % 3 ? 0xff8a2a : 0xffc040); px(fx, y, 1, 1, 0xfff0a0); px(fx - 8, y, 16, 1, 0xff6a20, 0.12); }
      }
      // the ceiling: rock and stalactites
      for (let x = x0; x < x0 + CW + 2; x++) {
        const cy = Math.round(this.ceil(x)), sp = (x % 47), spike = sp < 13 && !this.noSpike(x) ? Math.round((13 - Math.abs(sp - 6.5) * 2) * (0.8 + hash(Math.floor(x / 47), 3) * 1.5)) : 0;
        const Z = this.pal(x);
        for (let y = 0; y < cy + spike; y++) px(x, y, 1, 1, y > cy + spike - 2 ? Z.roof[2] : hash(x, y) < 0.08 ? Z.roof[1] : Z.roof[0]);
        if (hash(x, 7) < 0.03) px(x, cy - 4, 3, 2, Z.acc);                     // cheese nuggets in the roof
      }
      // the ground / the drop, and the rails
      for (let x = x0; x < x0 + CW + 2; x++) {
        const s = this.seg(x), y = Math.round(this.ty(x)), Z = this.pal(x), RK = Z.rock;
        if (s.kind === 'rail') {
          const gy0 = y + 28;                                                       // (v3.266) the line stands up on stilts
          for (let yy = gy0; yy < RH; yy++) { const h = hash(x, yy), lump = Math.sin(x * 0.23 + yy * 0.11) * Math.sin(x * 0.07 - yy * 0.31); px(x, yy, 1, 1, yy < gy0 + 2 ? RK[0] : yy < gy0 + 4 ? RK[1] : h < 0.05 ? RK[3] : h > 0.996 ? Z.acc : lump > 0.55 ? Z.lumpL : lump < -0.6 ? Z.lumpD : RK[2]); }
        }
        if (s.kind === 'bridge' || s.kind === 'rail') {                             // a timber trestle (down into the dark, or to the ground)
          const k = (x - s.x0) % 36;
          if (k < 5) for (let yy = y + 4; yy < (s.kind === 'rail' ? y + 28 : RH); yy++) px(x, yy, 1, 1, k === 0 ? 0xa87a48 : k === 4 ? 0x3a2410 : 0x7a4e28);
          const u = k / 36, d1 = Math.round(y + 8 + u * 34), d2 = Math.round(y + 42 - u * 34);
          px(x, d1, 1, 3, 0x5a3818); px(x, d2, 1, 3, 0x5a3818); px(x, y + 4, 1, 3, 0x6a4422);
        }
        if (s.kind !== 'gap') {
          // (v3.266: bolder, so the line reads at a glance) a gravel bed, chunky oak sleepers, a thick bright steel rail
          const k = x % 13;
          if (k < 9) px(x, y + 1, 1, 5, k === 0 ? 0x3a2410 : k === 8 ? 0x3a2410 : 0xa06a38);            // sleepers
          if (k > 0 && k < 8) { px(x, y + 1, 1, 1, 0xd09a58); px(x, y + 5, 1, 1, 0x6a4422); }
          const yn = Math.round(this.ty(x + 1)), top = Math.min(y, yn), drop = Math.abs(yn - y);
          px(x, top - 5, 1, 1, 0x0a0610);                                                                  // a dark line over it
          px(x, top - 4, 1, 1, 0xffffff); px(x, top - 3, 1, 1, 0xd8e0ec); px(x, top - 2, 1, 2 + drop, 0x9aa4b8); px(x, y, 1, 1, 0x5a6274); px(x, y + 1, 1, 1, 0x1e2230);   // the rail
        } else {
          const e0 = x - s.x0, e1 = s.x1 - x;                                       // broken rail ends
          if (e0 < 5) px(x, y - 4 + e0, 1, 4, 0x9aa4b8); if (e1 < 5) px(x, y - 4 + e1, 1, 4, 0x9aa4b8);
        }
      }
      // the loop-the-loops: a ring of rail on a timber frame
      for (const Lp of this.loops) {
        if (Lp.xL + Lp.R + 20 < x0 || Lp.xL - Lp.R - 20 > x0 + CW + 2) continue;
        const ox = Lp.xL, oy = Lp.yL - Lp.R, R0 = Lp.R;
        for (const sx of [-1, 1]) for (let yy = Math.round(oy); yy < Lp.yL + 28; yy++) { px(ox + sx * (R0 + 8) - 2, yy, 5, 1, 0x7a4e28); px(ox + sx * (R0 + 8) - 2, yy, 1, 1, 0xa87a48); }
        for (let yy = Math.round(oy - R0 * 0.2); yy < Lp.yL + 28; yy++) { px(ox - 2, yy, 5, 1, 0x6a4422); }
        for (let k = 0; k < 2400; k++) {
          const th = k / 2400 * Math.PI * 2, c = Math.cos(th), sn = Math.sin(th);
          for (let r = R0 - 5; r <= R0 + 6; r++) {
            const d = r - R0, arc = Math.round(th * R0) % 13;
            const cc = d === -5 ? 0x0a0610 : d === -4 ? 0xffffff : d === -3 ? 0xd8e0ec : d < 0 ? 0x9aa4b8 : d === 0 ? 0x5a6274 : d === 1 ? 0x1e2230 : arc < 9 ? (arc === 0 || arc === 8 ? 0x3a2410 : 0xa06a38) : -1;
            if (cc >= 0) px(Math.round(ox + sn * r), Math.round(oy + c * r), 1, 1, cc);
          }
        }
      }
      // under each crate: a solid stack of planks (the miner hides in there)
      for (const p of this.props) if (p.kind === 'crate' && p.x1 > x0 - 20 && p.x0 < x0 + CW + 20) {
        const gy = Math.round(this.ty(p.x)); px(p.x - 17, gy + 1, 34, 27, 0x3a2410); for (let yy = gy + 2; yy < gy + 28; yy += 5) px(p.x - 16, yy, 32, 4, 0x7a4e28);
      }
      // lanterns on posts, by the track
      for (let lx = Math.ceil(x0 / 290) * 290 + 80; lx < x0 + CW; lx += 290) {
        if (this.seg(lx).kind !== 'rail' || this.props.some(p => Math.abs(p.x - lx) < 40) || this.loops.some(q => Math.abs(q.xL - lx) < q.R + 40)) continue;
        const gy = Math.round(this.ty(lx)), top = gy - 92;
        px(lx, top, 4, gy - top + 2, 0x7a4e28); px(lx, top, 1, gy - top + 2, 0xa87a48); px(lx + 3, top, 1, gy - top + 2, 0x3a2410);
        px(lx - 9, top, 13, 3, 0x5a3818); px(lx - 8, top + 3, 1, 4, 0x3a3e4c);
        px(lx - 13, top + 7, 11, 13, 0x3a3e4c); px(lx - 12, top + 8, 9, 11, 0xffd060); px(lx - 10, top + 10, 3, 5, 0xfff6c0); px(lx - 13, top + 13, 11, 1, 0x3a3e4c);
        for (let yy = -22; yy <= 22; yy++) for (let xx = -22; xx <= 22; xx++) { const dd = xx * xx + yy * yy; if (dd > 64 && dd < 484 && (xx + yy + 64) % 3 === 0 && hash(xx + lx, yy) < 0.9 - dd / 600) px(lx - 8 + xx, top + 13 + yy, 1, 1, 0xffd060, 0.22); }
      }
      // the props the rats use: rock shelves with a hole at each end, crates by the rails
      for (const p of this.props) {
        if (p.x1 < x0 - 20 || p.x0 > x0 + CW + 20) continue;
        if (p.kind === 'ledge') {
          for (let x = p.x0; x <= p.x1; x++) {
            const e = Math.min(x - p.x0, p.x1 - x), under = Math.max(3, Math.min(16, e)) + Math.round(hash(x, 1) * 3);
            const Z = this.pal(x); px(x, p.y, 1, 1, Z.hi); px(x, p.y + 1, 1, 2, Z.rock[0]); px(x, p.y + 3, 1, under, hash(x, 2) < 0.1 ? Z.rock[2] : Z.rock[1]); px(x, p.y + 3 + under, 1, 1, Z.rock[3]);
          }
          for (const hx of [p.x0 + 10, p.x1 - 10]) for (let yy = -16; yy <= 0; yy++) for (let xx = -9; xx <= 9; xx++) {
            const dd = (xx * xx) / 81 + ((yy + 8) * (yy + 8)) / 72; if (dd <= 1) px(hx + xx, p.y + yy, 1, 1, dd > 0.72 ? this.pal(hx).rock[3] : 0x0a0610);
          }
        } else if (p.kind === 'roof' || p.kind === 'dangle') {                     // a hole in the roof (the dangler's a small crack)
          for (const hx of p.kind === 'roof' ? [p.x0 + 10, p.x1 - 10] : [p.x]) {
            const hy = Math.round(this.ceil(hx)), rx = p.kind === 'roof' ? 10 : 6, ry = p.kind === 'roof' ? 6 : 4;
            for (let yy = -ry; yy <= ry; yy++) for (let xx = -rx; xx <= rx; xx++) { const dd = (xx * xx) / (rx * rx) + (yy * yy) / (ry * ry); if (dd <= 1) px(hx + xx, hy + yy, 1, 1, dd > 0.7 ? this.pal(hx).roof[2] : 0x0a0610); }
          }
        } else if (p.kind === 'crate') {
          const gy = Math.round(this.ty(p.x)), cx = p.x - 17, cy = gy - 30;
          px(cx, cy, 34, 31, 0x3a2410); px(cx + 1, cy + 1, 32, 29, 0x9a6634); px(cx + 1, cy + 1, 32, 1, 0xc08850);
          for (const yy of [10, 20]) { px(cx + 1, cy + yy, 32, 1, 0x5a3818); px(cx + 1, cy + yy + 1, 32, 1, 0xb07a40); }
          px(cx + 1, cy + 1, 3, 29, 0x7a4e28); px(cx + 30, cy + 1, 3, 29, 0x7a4e28);
          px(cx + 10, cy + 12, 14, 7, 0xd8a830); px(cx + 10, cy + 12, 14, 1, 0xf8d860); px(cx + 13, cy + 14, 2, 2, 0x8a6a20); px(cx + 19, cy + 15, 2, 2, 0x8a6a20);   // a cheese stencil
        }
      }
      // (v3.272) what grows in each zone: crystals, blue-mould mushrooms, glowing cracks, cheese nuggets
      for (let gx = Math.ceil(x0 / 23) * 23; gx < x0 + CW + 2; gx += 23) {
        const Z = this.zoneOf(gx), P2 = this.pal(gx), hh = hash(gx, 11); if (hh < 0.35 || this.loops.some(q => Math.abs(q.xL - gx) < q.R + 12)) continue;
        const sg = this.seg(gx), gy = Math.round(this.ty(gx)) + 28, onGround = sg.kind === 'rail', cy = Math.round(this.ceil(gx));
        const A = P2.acc, AL = mineLerp(A, 0xffffff, 0.5), AD = mineLerp(A, 0x000000, 0.45);
        if (Z.deco === 'crystal') {
          const spike = (bx, by, w, h, dir) => { for (let i = -w; i <= w; i++) { const len = Math.round(h * (1 - Math.abs(i) / (w + 1))); for (let k = 0; k < len; k++) px(bx + i, by + dir * k, 1, 1, i < 0 ? AL : i === 0 ? A : AD); } };
          if (onGround) { spike(gx, gy, 2, 10 + Math.round(hh * 10), -1); spike(gx + 5, gy, 1, 6 + Math.round(hh * 6), -1); }
          if (hh > 0.6) spike(gx + 9, cy, 2, 8 + Math.round(hh * 8), 1);
          for (let k = 0; k < 30; k++) { const a = k / 30 * 6.28, r = 7 + (k % 3) * 3; px(gx + Math.cos(a) * r, (onGround ? gy - 6 : cy + 5) + Math.sin(a) * r, 1, 1, A, 0.18); }
        } else if (Z.deco === 'shroom' && onGround) {
          for (const [ox, s2] of [[0, 1], [7, 0.7]]) { const hgt = Math.round((7 + hh * 6) * s2), cw = Math.round(5 * s2) + 1; px(gx + ox, gy - hgt, 2, hgt, 0xe8e0d0); for (let i = -cw; i <= cw; i++) { const hgt2 = Math.round(3 * Math.sqrt(1 - (i * i) / ((cw + 1) * (cw + 1)))); px(gx + ox + 1 + i, gy - hgt - hgt2, 1, hgt2 + 1, i < 0 ? AL : A); } px(gx + ox - 1, gy - hgt - 1, 1, 1, 0xffffff); }
          for (let k = 0; k < 24; k++) { const a = k / 24 * 6.28; px(gx + 4 + Math.cos(a) * 11, gy - 10 + Math.sin(a) * 9, 1, 1, A, 0.2); }
        } else if (Z.deco === 'magma' && onGround) {
          let yy = gy + 6 + Math.round(hh * 10); for (let i = 0; i < 18; i++) { px(gx + i, yy, 1, 2, i % 5 ? A : 0xffe080); if (i % 4 === 3) yy += hash(gx, i) < 0.5 ? 1 : -1; }
        } else if (onGround && hh > 0.7) { px(gx, gy + 8, 4, 3, A); px(gx + 1, gy + 8, 2, 1, AL); }
      }
      // the end of the line: a big MINE EXIT arch of daylight
      if (this.endX + 60 > x0 && this.endX - 40 < x0 + CW) {
        const ex = this.endX + 50, ey = this.endY;
        for (let x = ex - 60; x < ex + 120; x++) for (let y = 40; y < ey - 2; y++) {
          const dx = (x - ex - 30) / 70, dy = (y - ey) / 170; if (dx * dx + dy * dy > 1) continue;
          const k = (y - 40) / (ey - 40); px(x, y, 1, 1, k < 0.3 ? 0x2a2a5a : k < 0.6 ? 0x3a3a7a : 0x5a4a8a);
          if (hash(x, y) < 0.01) px(x, y, 1, 1, 0xffffff);
        }
      }
      ctx.putImageData(img, 0, 0); tex.refresh(); this.chunkKeys.push(key);
    }
  }
  zoneOf(x) { let z = MINE_ZONES[0]; for (const q of MINE_ZONES) if (x >= q.at * MINE.len) z = q; return z; }
  zoneIdx(x) { let i = 0; MINE_ZONES.forEach((q, j) => { if (x >= q.at * MINE.len) i = j; }); return i; }
  // the zone's colours at x, blended over the 600 px before the next zone
  pal(x) {
    const key = Math.floor(x / 6), C = this.palC || (this.palC = new Map()); if (C.has(key)) return C.get(key);
    const i = this.zoneIdx(x), a = MINE_ZONES[i], b = MINE_ZONES[i + 1], k = b ? Math.max(0, Math.min(1, (x - (b.at * MINE.len - 600)) / 600)) : 0;
    const L = (p, q) => b ? mineLerp(p, q, k) : p, M = (arr, brr) => arr.map((c, j) => L(c, brr ? brr[j] : c));
    const rock = M(a.rock, b && b.rock), roof = M(a.roof, b && b.roof);
    const o = { rock, roof, acc: L(a.acc, b && b.acc), tint: L(a.tint, b && b.tint), deep: L(a.deep, b && b.deep), lumpL: mineLerp(rock[1], rock[2], 0.5), lumpD: mineLerp(rock[2], rock[3], 0.5), hi: mineLerp(rock[0], 0xffffff, 0.2) };
    C.set(key, o); return o;
  }
  noSpike(x) { return (this.loops || []).some(q => Math.abs(x - q.xL) < q.R + 50) || this.props && this.props.some(p => (p.kind === 'ledge' && x > p.x0 - 20 && x < p.x1 + 20) || (p.kind === 'roof' && x > p.x0 - 30 && x < p.x1 + 30) || (p.kind === 'dangle' && Math.abs(x - p.x) < 26)); }
  dropChunks() { for (const k of this.chunkKeys || []) if (this.textures.exists(k)) this.textures.remove(k); this.chunkKeys = []; }

  // ---- WHO'S WHERE: the rats' set pieces along the line, worked out before the chunks are drawn (they need the props)
  plan() {
    const R = (a, b) => a + Math.random() * (b - a), ev = this.events2 = [], props = this.props = [];
    let x = 700, n = 0;
    const flatAt = (a, b) => { for (let q = a; q <= b; q += 6) if (this.seg(q).kind !== 'rail') return false; return Math.abs(this.ty(a) - this.ty(b)) < 6; };
    while (x < MINE.len - 380) {
      if (this.loops.some(q => x > q.xL - 170 && x < q.xL + q.R + 70)) { x += 40; continue; }
      const late = x / MINE.len, r = Math.random();
      if (r < 0.28) {                                                              // a shelf on the back wall
        const len = R(170, 260), x0 = x, x1 = x + len;
        let top = 1e9; for (let q = x0 - 40; q <= x1 + 40; q += 8) top = Math.min(top, this.ty(q));
        const y = Math.round(Math.max(88, Math.min(top - 96, 136)));
        props.push({ kind: 'ledge', x0: Math.round(x0), x1: Math.round(x1), y });
        const k = late > 0.35 && Math.random() < 0.55 ? 2 : 1;
        for (let i = 0; i < k; i++) ev.push({ at: x0 - 80 + i * 30, kind: 'ledge', p: props[props.length - 1], i });
        n += k; x += len + R(90, 170);
      } else if (r < 0.5 && flatAt(x - 20, x + 20)) {                              // a miner behind a crate
        props.push({ kind: 'crate', x: Math.round(x), x0: x - 18, x1: x + 18 });
        ev.push({ at: x - 90, kind: 'miner', p: props[props.length - 1] }); n++; x += R(200, 300);
      } else if (r < 0.66) {                                                       // rats running upside down along the roof
        const len = R(200, 290), x0 = x, x1 = x + len;
        props.push({ kind: 'roof', x0: Math.round(x0), x1: Math.round(x1) });
        const k = late > 0.3 && Math.random() < 0.5 ? 2 : 1;
        for (let i = 0; i < k; i++) ev.push({ at: x0 - 70 + i * 30, kind: 'ledge', p: props[props.length - 1], i });
        n += k; x += len + R(80, 150);
      } else if (r < 0.8) {                                                        // rats dangling down on strings of mozzarella
        const k = late < 0.3 ? 1 : Math.random() < 0.5 ? 2 : 1;
        for (let i = 0; i < k; i++) { const px = Math.round(x + i * 70); props.push({ kind: 'dangle', x: px, x0: px - 8, x1: px + 8 }); ev.push({ at: px - 40, kind: 'dangle', p: props[props.length - 1], i }); }
        n += k; x += R(220, 300) + k * 60;
      } else {                                                                     // rocket rats
        const k = late < 0.25 ? 1 : late < 0.6 ? (Math.random() < 0.5 ? 2 : 1) : (Math.random() < 0.6 ? 3 : 2);
        const y = R(70, 124);
        for (let i = 0; i < k; i++) ev.push({ at: x + i * 44, kind: 'flyer', y: y + (i % 2) * 22, i });
        n += k; x += R(250, 350) + k * 40;
      }
    }
    ev.sort((a, b) => a.at - b.at);
    this.total = n;
  }

  build() {
    const W = this.scale.width, H = this.scale.height, RH = MINE.RH;
    const z = this.z = H / RH; this.oy = 0; this.VW = W / z;
    this.plan(); this.drawChunks();
    this.deep = this.add.tileSprite(0, 0, W, H, 'mc_deep').setOrigin(0).setTileScale(z).setDepth(-4);
    this.far = this.add.tileSprite(0, 0, W, H, 'mc_far').setOrigin(0).setTileScale(z).setDepth(-3.5);
    this.wall = this.add.tileSprite(0, 0, W, H, 'mc_wall').setOrigin(0).setTileScale(z).setDepth(-3);
    this.fore = this.add.tileSprite(0, 0, W, H, 'mc_fore').setOrigin(0).setTileScale(z).setDepth(9);
    this.trains = []; this.trainT = 1; this.zoneI = 0;
    // (v3.273) the set pieces along the cave (see MINE_SP): laid out once, each picked by the zone it shows up in
    this.sps = [];
    { let sx = 160, last = '';
      const end = (MINE.len + 200) * MINE_SP.par + this.VW;
      while (sx < end) {
        const wx = (sx - this.VW / 2) / MINE_SP.par + this.VW / 2, zi = this.zoneIdx(Math.max(0, wx)), L = MINE_SP.pick[zi];
        let k = L[Math.floor(Math.random() * L.length)]; if (k === last) k = L[(L.indexOf(k) + 1) % L.length]; last = k;
        const fr = ['water', 'slime', 'lava'].includes(k) ? 3 : k.startsWith('gems') ? 2 : 0;
        const key = 'mc_sp_' + k + (fr ? '0' : ''), im = this.add.image(0, 0, key).setOrigin(0.5, 1).setScale(z).setDepth(-2.5).setVisible(false).setFlipX(k !== 'tower' && Math.random() < 0.5);
        const wheel = k === 'tower' ? this.add.image(0, 0, 'mc_sp_wheel').setScale(z).setDepth(-2.49).setVisible(false) : null;
        this.sps.push({ x: sx, k, fr, im, wheel, ph: Math.random() * 3, w: this.textures.get(key).getSourceImage().width, glow: ['slime', 'lava', 'shrooms'].includes(k) });
        sx += MINE_SP.gap[0] + Math.random() * (MINE_SP.gap[1] - MINE_SP.gap[0]);
      }
    }
    this.zoneTxt = this.add.text(W / 2, 36, '', Object.assign(this.f(9, '#ffffff'), { align: 'center' })).setOrigin(0.5, 0).setDepth(21).setAlpha(0);
    this.chunks = this.chunkKeys.map((k, i) => this.add.image(0, 0, k).setOrigin(0).setScale(z).setDepth(-1).setVisible(false));
    this.buffer = this.add.image(0, 0, 'mc_buffer').setOrigin(0.5, 1).setScale(z).setDepth(-0.9);
    this.sign = this.add.image(0, 0, 'mc_sign').setOrigin(0.5, 1).setScale(z).setDepth(-0.95);
    this.signTxt = this.add.text(0, 0, 'EXIT', { fontFamily: PIXEL, fontSize: Math.round(8 * z) + 'px', color: '#ffffff', stroke: '#0a2a0a', strokeThickness: 2 }).setOrigin(0.5).setDepth(-0.94);
    // the cart and Chris in it
    this.rig = new ChrisRig(this); this.rig.root.setDepth(2);
    this.rig.setWeapon(WEAPONS[0]);
    this.cartIm = this.add.image(0, 0, 'mc_cartF_0').setScale(z).setDepth(3);
    this.cartBack = this.add.image(0, 0, 'mc_cartB_0').setScale(z).setDepth(1.5);
    this.wheels = [0, 1].map(() => this.add.image(0, 0, 'mc_wheel').setScale(z).setDepth(3.1));
    this.fxG = this.add.graphics().setDepth(6);
    this.threadG = this.add.graphics().setDepth(0.4);
    this.macG = dglow(this.add.graphics().setDepth(4.95).setBlendMode(Phaser.BlendModes.ADD));   // (v3.273) the Mac-Grinder's ribbon of sauce, as in the levels
    this.aimG = this.add.graphics().setDepth(7);
    // HUD
    const f = this.f;
    this.barG = this.add.graphics().setDepth(20);
    this.msg = this.add.text(W / 2, H * 0.36, 'MINE CART MAYHEM!\nSHOOT EVERY RAT\nHOLD ON THE SCREEN TO FIRE', Object.assign(f(12, '#ffcf9a'), { align: 'center', lineSpacing: 8 })).setOrigin(0.5).setDepth(21);
    Bonus.tag(this);
    this.tweens.add({ targets: this.msg, alpha: 0, delay: 2600, duration: 500 });
    this.exitBtn = this.add.text(10, 10, '< MAP', Object.assign(f(10, '#ffffff'), { backgroundColor: '#3a1a1a', padding: { x: 8, y: 7 } })).setDepth(25).setInteractive({ useHandCursor: true });
    this.exitBtn.on('pointerdown', () => this.leave());
  }

  // world (art px) -> screen
  sx(x) { return (x - this.camX) * this.z; }
  sy(y) { return y * this.z; }

  // ---- a rat arrives
  spawn(e) {
    const z = this.z, R = (a, b) => a + Math.random() * (b - a);
    if (e.kind === 'ledge') {
      const p = e.p, roof = p.kind === 'roof', spr = this.add.image(0, 0, 'mouse').setOrigin(0.5, roof ? 0 : 1).setScale(z / 1.1).setDepth(0).setFlipY(roof);
      // (v3.272: they run AWAY now, the way the cart goes - on screen longer, and clear of the goals panel)
      this.rats.push({ kind: 'ledge', roof, spr, x: p.x0 + 10, y: roof ? this.ceil(p.x0 + 10) : p.y, p, vx: R(44, 62) * (roof ? 1.15 : 1), st: 'out', t: -e.i * 0.6, r: 23, cy: roof ? -15 : 15, frames: ['mouse', 'mouse_b'], fps: 9 });
    } else if (e.kind === 'dangle') {
      const p = e.p, spr = this.add.image(0, 0, 'mouse').setOrigin(0.12, 0.5).setScale(z / 1.1).setDepth(0.5);
      this.rats.push({ kind: 'dangle', spr, ax: p.x, ay: this.ceil(p.x) + 2, x: p.x, y: this.ceil(p.x), len: 0, L: R(60, 110) + e.i * 25, st: 'down', t: -e.i * 0.3, sw: 0, ph: Math.random() * 6, r: 23, cy: 0, frames: ['mouse', 'mouse_b'], fps: 6, dropped: Math.random() < 0.5 ? 0 : 1 });
    } else if (e.kind === 'miner') {
      const p = e.p, gy = Math.round(this.ty(p.x)), spr = this.add.image(0, 0, 'mc_miner').setOrigin(0.5, 1).setScale(z).setDepth(-1.5);
      this.rats.push({ kind: 'miner', spr, x: p.x + 1, y: gy - 29, base: gy - 29, p, st: 'hide', t: -R(0, 0.4), up: 0, thrown: 0, r: 21, cy: 22 });
    } else {
      const spr = this.add.image(0, 0, 'rocketrat').setOrigin(0.5, 0.5).setScale(z / 1.22).setDepth(4).setFlipX(true);
      const x = this.camX + this.VW + 40 + e.i * 30;
      this.rats.push({ kind: 'flyer', spr, x, y: e.y, y0: e.y, vx: -R(40, 60), t: Math.random() * 6, st: 'fly', r: 25, cy: 0, frames: ['rocketrat', 'rocketrat_b', 'rocketrat_c', 'rocketrat_d'], fps: 12, dropped: Math.random() < 0.5 ? 0 : 1 });
    }
  }

  // ---- the ride
  update(time, dms) {
    const dt = Math.min(0.05, dms / 1000); this.t += dt;
    const z = this.z, C = this.cart, P = this.P;
    if (this.intro > 0) this.intro -= dt;
    // ---- the cart rolls
    if (C.gone) {                                                                   // off the rails: tumbling into the dark
      C.gone.t += dt; C.gone.vy += MINE.g * dt; C.x += C.gone.vx * dt; C.gone.y += C.gone.vy * dt; C.ang += C.gone.spin * dt;
    } else if (C.loop) {                                                            // round the loop-the-loop
      const Lp = C.loop; Lp.ph += Math.max(C.v, 290) / Lp.R * dt;
      if (Math.random() < dt * 40) { const q = Lp.ph; this.sparks(Lp.xL + Math.sin(q) * Lp.R, Lp.yL - Lp.R + Math.cos(q) * Lp.R, 1); }
      if (Lp.ph >= Math.PI * 2) { C.loop = null; C.ang = 0; C.x = Lp.xL + 1; C.bump = 0.6; Sound.sfx('clang'); this.pop(this.sx(C.x), this.sy(Lp.yL - 140), 'LOOP!', '#ffd23f'); }
    } else if (!this.done || C.v > 0) {
      const slope = (this.ty(C.x + 6) - this.ty(C.x - 6)) / 12;
      let vt = this.intro > 0 ? 0 : Math.max(160, Math.min(380, MINE.speed * (1 + 1.3 * slope)));
      if (C.x > this.endX - 360) vt = Math.max(0, Math.min(vt, (this.endX - 44 - C.x) * 1.4));   // braking into the buffers
      C.v += (vt - C.v) * Math.min(1, dt * (vt < C.v ? 2.2 : 1.4));
      C.x += C.v * dt;
      const s = this.seg(C.x + 30);
      if (!C.air && s.kind === 'gap' && C.x + 30 >= s.x0) {                          // LEAP!
        C.air = { x0: C.x, x1: s.x1 + 40, y0: this.ty(C.x), y1: this.ty(s.x1 + 40), hgt: 40 + (s.x1 - s.x0) * 0.15 };
        C.v = Math.max(C.v, 260); Sound.sfx('jump'); Sound.sfx('whoo');
      }
      const lp = this.loops.find(q => !q.used && C.x >= q.xL);
      if (lp && !C.air) { lp.used = true; C.loop = { xL: lp.xL, yL: lp.yL, R: lp.R, ph: 0 }; C.x = lp.xL; C.v = Math.max(C.v, 290); Sound.sfx('whoo'); Sound.say && Sound.say('woohoo', { force: true }); }
      if (C.air && C.x >= C.air.x1) { C.air = null; C.bump = 1; Sound.sfx('clang'); this.cameras.main.shake(120, 0.006); buzz(30); this.sparks(C.x, this.ty(C.x), 18); }
      if (!this.done && C.x >= this.endX - 50 && C.v < 8) this.finish(true);
    }
    const W = this.scale.width, H = this.scale.height;
    this.camX = Math.round((C.x - this.VW * 0.2) * z) / z;
    if (C.gone) this.camX = this.camLock; else this.camLock = this.camX;
    // ---- where the cart is: the wheels on the rails (or in the air), the body on top, tipped to match
    let yL, yR, ang, rbx = C.x;
    if (C.loop) { const Lp = C.loop; rbx = Lp.xL + Math.sin(Lp.ph) * Lp.R; yL = yR = Lp.yL - Lp.R + Math.cos(Lp.ph) * Lp.R; ang = -Lp.ph; }
    else if (C.gone) { yL = yR = C.gone.y; ang = C.ang; }
    else if (C.air) {
      const A = C.air, at = x => { const u = Math.max(0, Math.min(1, (x - A.x0) / (A.x1 - A.x0))); return A.y0 + (A.y1 - A.y0) * u - 4 * A.hgt * u * (1 - u); };
      yL = at(C.x - 25); yR = at(C.x + 25); ang = Math.atan2(yR - yL, 50) * 0.7;
    } else { yL = this.ty(C.x - 25); yR = this.ty(C.x + 25); ang = Math.atan2(yR - yL, 50); }
    if (C.loop) C.ang = ang; else if (!C.gone) C.ang += (ang - C.ang) * Math.min(1, dt * 14);
    C.bump = Math.max(0, C.bump - dt * 4);
    const ca = Math.cos(C.ang), sa = Math.sin(C.ang), my = (yL + yR) / 2 + Math.sin(C.bump * 9) * C.bump * 3 + (C.v > 60 && !C.air && !C.loop ? (Math.floor(this.t * 14) % 2) * 0.5 : 0);
    const loc = (lx, ly) => ({ x: rbx + lx * ca - (ly - 12) * sa, y: my + lx * sa + (ly - 12) * ca });   // a point on the cart (art px), +y = down; (0, 12) = on the rail
    const wheelSpin = (C.v * dt) / 8;
    this.wheels.forEach((w, i) => { const p = loc(i ? 25 : -25, 1); w.setPosition(this.sx(p.x), this.sy(p.y)).setRotation(w.rotation + wheelSpin); });
    const body = loc(0, 0), fi = ((Math.round(C.ang / (Math.PI * 2 / MINE_TURNS)) % MINE_TURNS) + MINE_TURNS) % MINE_TURNS;
    this.cartIm.setTexture('mc_cartF_' + fi).setPosition(Math.round(this.sx(body.x)), Math.round(this.sy(body.y)));
    this.cartBack.setTexture('mc_cartB_' + fi).setPosition(this.cartIm.x, this.cartIm.y);
    // ---- aiming and shooting
    let aim = null, fire = false;
    if (!this.done && this.intro <= 0 && !C.gone) {   // (v3.272: and round the loops too)
      if (this.ptr && this.ptr.isDown) { aim = { x: this.ptr.x / z + this.camX, y: this.ptr.y / z }; fire = true; }
      else if (this.input.activePointer && !this.ptr && this.input.activePointer.wasTouch === false && this.input.activePointer.isDown) { const m = this.input.activePointer; aim = { x: m.x / z + this.camX, y: m.y / z }; fire = true; }
      const k = this.keys, held = (k && (k.space.isDown || k.z.isDown || k.x.isDown)) || (Pad.state.connected && Pad.state.a);
      if (!aim && Pad.state.connected && Pad.state.aimOn) { const fp = loc(0, -56); aim = { x: fp.x + Pad.state.aimX * 160, y: fp.y + Pad.state.aimY * 160 }; fire = true; }
      if (!aim && held) { const tg = this.nearest(); const fp = loc(0, -56); aim = tg || { x: fp.x + 160, y: fp.y - 10 }; fire = true; }
    }
    const shoulder = loc(0, -58);
    if (aim) {
      const dx = aim.x - shoulder.x, dy = aim.y - shoulder.y;
      // the shot's direction in Chris's own (tipped, maybe upside-down) frame: face whichever way that points
      const wrapA = a => Math.atan2(Math.sin(a), Math.cos(a)), loc_ = wrapA(Math.atan2(dy, dx) - C.ang);
      P.facing = Math.cos(loc_) >= 0 ? 1 : -1;
      P.aimA = Math.max(-1.3, Math.min(1.5, P.facing > 0 ? -loc_ : -wrapA(Math.PI - loc_)));
    } else if (!C.gone) { P.facing = 1; P.aimA += (0.12 - P.aimA) * Math.min(1, dt * 4); }
    this.fireCd -= dt; P.firing = Math.max(0, P.firing - dt);
    if (fire && this.fireCd <= 0 && this.muzzle) {
      this.fireCd = MINE.fire; P.firing = 0.14; this.flash = 0.05;
      const m = this.muzzle, wx = m.x / z + this.camX, wy = m.y / z, dx = aim.x - wx, dy = aim.y - wy, d = Math.hypot(dx, dy) || 1;
      // (v3.273) the real Mac-Grinder shot: a tumbling elbow of macaroni in molten cheese, a ribbon of sauce, drips
      const spr = this.add.image(0, 0, 'mac0').setScale(z * 1.15).setDepth(5);
      this.shots.push({ x: wx, y: wy, vx: dx / d * MINE.shot + C.v * 0.3, vy: dy / d * MINE.shot, life: 0.7, spr, age: 0, ph: Math.floor(Math.random() * 3), tr: [], dripT: 0.05 + Math.random() * 0.06 });
      if (Math.random() < 0.5) this.drip(wx, wy, dx / d * (60 + Math.random() * 100) + C.v * 0.5, dy / d * (60 + Math.random() * 100) - 20 - Math.random() * 70);
      if (Math.floor(this.t / MINE.fire) % 2 === 0) Sound.sfx('shoot');
    }
    // ---- Chris: stood in the cart, his legs hidden by it, tipping with it
    P.vx = 0; P.h = 0; P.vh = C.air ? 80 : 0;
    const feet = loc(-3, -7);
    this.rig.update(P, dt, Math.round(this.sx(feet.x)), Math.round(this.sy(feet.y)), z, this.hurtT > 0 && Math.floor(this.t * 20) % 2 ? 0.4 : 1, Math.floor(this.t * (P.firing > 0 ? 40 : 4)) % 4);
    this.rig.root.setRotation(C.ang);
    this.hurtT = Math.max(0, this.hurtT - dt);
    { const tip = this.rig.auger, mt = tip.getWorldTransformMatrix(), tp = mt.transformPoint(tip.width * (1 - tip.originX) - 1, 0); this.muzzle = { x: tp.x, y: tp.y }; }
    // ---- spawns
    if (!this.done) while (this.events2.length && this.camX + this.VW >= this.events2[0].at) this.spawn(this.events2.shift());
    this.updateRats(dt);
    { const tg = this.threadG; tg.clear(); for (const r of this.rats) if (r.kind === 'dangle' && r.thread && r.t >= 0) { const w = Math.max(2, Math.round(z * 1.4)); tg.lineStyle(w, 0xf8eec0, 1).lineBetween(Math.round(this.sx(r.ax)), Math.round(this.sy(r.ay)), Math.round(this.sx(r.thread[0])), Math.round(this.sy(r.thread[1]))); } }
    this.updateShots(dt);
    this.updateBombs(dt);
    this.updateCorpses(dt);
    // ---- the scenery: chunks and the wall layers
    this.chunks.forEach((im, i) => { const x = i * MINE.CW, on = x + MINE.CW > this.camX - 4 && x < this.camX + this.VW + 4; im.setVisible(on); if (on) im.setPosition(Math.round(this.sx(x)), 0); });
    this.deep.tilePositionX = this.camX * 0.12; this.far.tilePositionX = this.camX * 0.28; this.wall.tilePositionX = this.camX * 0.5; this.fore.tilePositionX = this.camX * 1.4;
    { const Pz = this.pal(this.camX + this.VW * 0.5); this.wall.setTint(Pz.tint); this.far.setTint(mineLerp(Pz.tint, 0x000000, 0.25)); this.deep.setTint(Pz.deep); }
    this.updateLife(dt); this.updateSetPieces(dt);
    const bx = this.endX, by = Math.round(this.ty(bx));
    this.buffer.setPosition(Math.round(this.sx(bx)), this.sy(by + 1));
    this.sign.setPosition(Math.round(this.sx(bx - 70)), this.sy(by - 110)); this.signTxt.setPosition(this.sign.x, this.sign.y - 17 * z);
    // ---- sparks off the wheels going fast downhill
    if (!C.air && !C.gone && !C.loop && C.v > 300 && Math.random() < dt * 30) this.sparks(C.x - 25 + Math.random() * 50, (yL + yR) / 2, 1);
    // ---- particles, the muzzle flash, the aim mark
    const g = this.fxG; g.clear();
    for (let i = this.fx.length - 1; i >= 0; i--) {
      const p = this.fx[i]; p.life -= dt; if (p.life <= 0) { this.fx.splice(i, 1); continue; }
      p.x += p.vx * dt; p.y += p.vy * dt; if (p.float) { p.vx += Math.sin(this.t * 3 + p.ph) * 20 * dt; } else if (p.rise) p.vy -= 20 * dt; else p.vy += (p.drip ? 520 : 260) * dt;
      if (p.drip && (p.y > MINE.RH || (this.seg(p.x).kind !== 'gap' && Math.abs(p.y - (this.ty(p.x) - 4)) < 4 && p.vy > 0))) { this.fx.splice(i, 1); for (let k = 0; k < 3; k++) this.fx.push({ x: p.x, y: p.y, vx: (Math.random() - 0.5) * 60, vy: -30 - Math.random() * 40, life: 0.25, max: 0.25, col: p.col, size: 1 }); continue; }
      if (p.star) { const k2 = p.life / p.max, u = Math.max(1, Math.round(z)), L2 = Math.round((1 + 3 * Math.sin(k2 * Math.PI)) * u), cx = Math.round(this.sx(p.x)), cy = Math.round(this.sy(p.y)); g.fillStyle(p.col, 1).fillRect(cx - L2, cy, L2 * 2 + u, u).fillRect(cx, cy - L2, u, L2 * 2 + u); continue; }
      const s = Math.max(1, Math.round(p.size * z * (p.float ? 1 : p.rise ? 1 + (1 - p.life / p.max) : Math.max(0.4, p.life / p.max))));
      g.fillStyle(p.col, p.float ? Math.min(1, p.life) * 0.8 : p.rise ? 0.6 * p.life / p.max : 1).fillRect(Math.round(this.sx(p.x) - s / 2), Math.round(this.sy(p.y) - s / 2), s, s);
    }
    this.flash = Math.max(0, this.flash - dt);
    if (this.flash > 0 && this.muzzle) { const s = Math.round(3 * z); g.fillStyle(0xffd23f, 1).fillRect(Math.round(this.muzzle.x - s), Math.round(this.muzzle.y - s), s * 2, s * 2); g.fillStyle(0xffffff, 1).fillRect(Math.round(this.muzzle.x - s / 2), Math.round(this.muzzle.y - s / 2), s, s); }
    const ag = this.aimG; ag.clear();
    if (aim && this.ptr) {                                                           // a little crosshair under the finger
      const ax = Math.round(this.sx(aim.x)), ay = Math.round(this.sy(aim.y)), u = Math.round(z);
      ag.fillStyle(0xffffff, 0.8); for (const [ox, oy, w, h] of [[-7, 0, 4, 1], [4, 0, 4, 1], [0, -7, 1, 4], [0, 4, 1, 4]]) ag.fillRect(ax + ox * u, ay + oy * u, w * u, h * u);
    }
    // ---- HUD: how far along the line, and the goals
    const bg = this.barG; bg.clear();
    if (!this.done) {
      const bw = Math.min(260, W * 0.34), bx0 = W / 2 - bw / 2, by0 = 16, u = Math.max(0, Math.min(1, C.x / this.endX));
      bg.fillStyle(0x0a0c14, 0.62).fillRoundedRect(bx0 - 8, by0 - 8, bw + 16, 16, 6);
      bg.fillStyle(0x7a8294, 1).fillRect(bx0, by0, bw, 2); for (let k = 0; k <= bw; k += 8) bg.fillStyle(0x5a3818, 1).fillRect(bx0 + k, by0 + 2, 3, 2);
      bg.fillStyle(0xd83a3a, 1).fillRect(bx0 + bw - 2, by0 - 5, 4, 7);
      bg.fillStyle(0x9a6634, 1).fillRect(Math.round(bx0 + bw * u - 6), by0 - 7, 12, 6); bg.fillStyle(0x3a3e4c, 1).fillRect(Math.round(bx0 + bw * u - 5), by0 - 1, 3, 3).fillRect(Math.round(bx0 + bw * u + 2), by0 - 1, 3, 3);
      (this.goalHud || (this.goalHud = new GoalHud(this))).update([
        { label: 'SHOOT THE RATS', frac: this.shot / this.total, right: this.shot + '/' + this.total, done: this.shot >= this.total },
        { label: 'GOT AWAY', frac: 1 - this.esc / (MINE.escMax + 1), right: this.esc + '/' + MINE.escMax, hot: this.esc >= MINE.escMax },
        { label: 'CART', frac: (MINE.hits - this.hits) / MINE.hits, right: (MINE.hits - this.hits) + '/' + MINE.hits, hot: this.hits >= MINE.hits - 1 }], 10, 46);
    }
  }

  // (v3.272) the cave's life: water dripping from the roof everywhere, and each zone's own - glints in the cheese and
  // crystal, blue-mould spores drifting up, embers off the forge; ore trains trundling along the far wall; the zone's name
  updateSetPieces(dt) {
    const z = this.z, cam = this.camX * MINE_SP.par, Pz = this.pal(this.camX + this.VW * 0.5), lit = mineLerp(0xd0d0d0, Pz.tint, 0.4), glo = mineLerp(0xffffff, Pz.tint, 0.12);
    for (const p of this.sps) {
      const sx = (p.x - cam) * z, on = sx > -p.w * z && sx < this.scale.width + p.w * z;
      p.im.setVisible(on); if (p.wheel) p.wheel.setVisible(on);
      if (!on) continue;
      p.im.setPosition(Math.round(sx), Math.round(MINE.RH * z)).setTint(p.glow ? glo : lit);
      if (p.fr) p.im.setTexture('mc_sp_' + p.k + (Math.floor(this.t * (p.fr === 3 ? 12 : 1.5) + p.ph) % p.fr));
      if (p.wheel) p.wheel.setPosition(Math.round(sx), Math.round(92 * z)).setRotation(this.t * 1.6).setTint(lit);
    }
  }
  updateLife(dt) {
    const z = this.z, cx = this.camX + this.VW * 0.5, Z = this.zoneOf(cx), Pz = this.pal(cx), R = (a, b) => a + Math.random() * (b - a);
    const zi = this.zoneIdx(cx);
    if (zi !== this.zoneI) { this.zoneI = zi; if (Z.name && !this.done) { this.zoneTxt.setText(Z.name).setColor('#' + Pz.acc.toString(16).padStart(6, '0')).setAlpha(1); this.tweens.killTweensOf(this.zoneTxt); this.tweens.add({ targets: this.zoneTxt, alpha: 0, delay: 1800, duration: 600 }); } }
    if (Math.random() < dt * 5) { const x = this.camX + R(0, this.VW); this.fx.push({ x, y: this.ceil(x) + 3, vx: 0, vy: 0, life: 3, max: 3, col: Z.deco === 'magma' ? 0xffb040 : 0xa8d8ff, size: 1, drip: true }); }
    if (Z.life === 'sparkle' && Math.random() < dt * 9) this.fx.push({ x: this.camX + R(0, this.VW), y: R(40, 260), vx: 0, vy: 0, life: 0.5, max: 0.5, col: mineLerp(Pz.acc, 0xffffff, 0.4), size: 1, star: true, rise: true });
    if (Z.life === 'spore' && Math.random() < dt * 12) this.fx.push({ x: this.camX + R(0, this.VW + 100), y: R(150, 300), vx: R(-10, 10), vy: R(-24, -10), life: 3.5, max: 3.5, col: Math.random() < 0.5 ? Pz.acc : 0xd8ffc0, size: 1, float: true, ph: R(0, 6) });
    if (Z.life === 'ember' && Math.random() < dt * 22) this.fx.push({ x: this.camX + R(0, this.VW + 100), y: R(220, 310), vx: R(-20, 10), vy: R(-90, -40), life: 2, max: 2, col: Math.random() < 0.5 ? 0xffa030 : 0xffe060, size: 1, float: true, ph: R(0, 6) });
    // the ore trains (they live in the far wall's space: half the camera's speed)
    this.trainT -= dt;
    if (this.trainT <= 0 && this.trains.length < 2) {
      this.trainT = R(3, 6); const right = Math.random() < 0.5, wx = this.camX * 0.5 + (right ? -70 : this.VW + 10);
      this.trains.push({ x: wx, v: right ? R(50, 80) : -R(30, 50), im: this.add.image(0, 0, 'mc_train').setOrigin(0, 1).setScale(z).setDepth(-2.95).setFlipX(!right) });
    }
    for (let i = this.trains.length - 1; i >= 0; i--) {
      const T = this.trains[i]; T.x += T.v * dt;
      const sx = (T.x - this.camX * 0.5) * z; T.im.setPosition(Math.round(sx), Math.round(150 * z)).setTint(Pz.tint);
      if (sx < -80 * z || sx > this.scale.width + 80 * z) { T.im.destroy(); this.trains.splice(i, 1); }
    }
  }

  // the nearest live thing to shoot at (keys / pad A): bombs first if they're close
  nearest() {
    const C = this.cart; let best = null, bd = 1e9;
    for (const b of this.bombs) { const d = Math.hypot(b.x - C.x, b.y - this.ty(C.x)); if (d < 220 && d < bd) { bd = d; best = { x: b.x, y: b.y }; } }
    if (best) return best;
    for (const r of this.rats) { if (r.dead || !this.shootable(r)) continue; const sx = r.x - this.camX; if (sx < 10 || sx > this.VW - 10) continue; const d = Math.abs(r.x - C.x) + (r.x < C.x ? 120 : 0); if (d < bd) { bd = d; best = { x: r.x, y: r.y - r.cy }; } }
    return best;
  }
  shootable(r) { return (r.kind !== 'miner' || r.up > 0.35) && (r.kind !== 'dangle' || r.len > 20); }

  updateRats(dt) {
    const z = this.z, C = this.cart;
    for (let i = this.rats.length - 1; i >= 0; i--) {
      const r = this.rats[i]; r.t += dt;
      let gone = false;
      if (r.kind === 'ledge') {
        if (r.t < 0) { r.spr.setVisible(false); continue; }
        r.spr.setVisible(true);
        if (r.st === 'out') { r.a = Math.min(1, r.t / 0.3); if (r.t > 0.3) r.st = 'run'; }
        else if (r.st === 'run') { r.x += r.vx * dt; if (r.x >= r.p.x1 - 10) { r.st = 'in'; r.t = 0; } }
        if (r.roof) r.y = this.ceil(r.x) + 1;
        else if (r.st === 'in') { r.a = 1 - Math.min(1, r.t / 0.25); if (r.t > 0.25) gone = 'hole'; }
        r.spr.setTexture(r.frames[Math.floor(this.t * r.fps) % 2]).setAlpha(1).setScale(z / 1.1 * (r.st === 'run' ? 1 : 0.4 + 0.6 * (r.a || 0)));
        r.spr.setPosition(Math.round(this.sx(r.x)), Math.round(this.sy(r.y)));
      } else if (r.kind === 'dangle') {
        // down on a string of mozzarella, a swing about, back up into the roof once the cart's gone by
        if (r.t < 0) { r.spr.setVisible(false); continue; }
        r.spr.setVisible(true);
        if (r.st === 'down') { r.len = r.L * Math.min(1, r.t / 0.9); if (r.t > 0.9) { r.st = 'hang'; r.t = 0; } }
        else if (r.st === 'hang') { if (r.ax < C.x - 70 || r.t > 6) { r.st = 'up'; r.t = 0; } }
        else if (r.st === 'up') { r.len = r.L * Math.max(0, 1 - r.t / 0.7); if (r.t > 0.7) gone = 'hole'; }
        r.sw = Math.sin(this.t * 2.2 + r.ph) * (r.st === 'hang' ? 0.28 : 0.1);
        const ex = r.ax + Math.sin(r.sw) * r.len, ey = r.ay + Math.cos(r.sw) * r.len;
        r.x = ex + Math.sin(r.sw) * 22; r.y = ey + Math.cos(r.sw) * 22;
        if (!r.dropped && r.st === 'hang' && r.ax - C.x < 200 && r.ax - C.x > 70 && !this.done) { r.dropped = 1; this.lob(r, true); }
        r.spr.setTexture(r.frames[Math.floor(this.t * (r.st === 'hang' ? r.fps : 14)) % 2]).setPosition(Math.round(this.sx(ex)), Math.round(this.sy(ey))).setRotation(Math.PI / 2 - r.sw);
        r.thread = [ex, ey];
      } else if (r.kind === 'miner') {
        // up from behind the crate, a look round, a bomb, back down; then again
        const cyc = r.t % 3.2, onScreen = r.x - this.camX < this.VW - 20;
        const want = r.t > 0 && onScreen && cyc < 2.0 ? 1 : 0;
        r.up += (want - r.up) * Math.min(1, dt * 10);
        if (want && cyc > 0.9 && cyc < 1.0 && r.thrown < Math.floor(r.t / 3.2) + 1 && r.x > C.x + 60 && !this.done) { r.thrown = Math.floor(r.t / 3.2) + 1; r.throwT = 0.35; this.lob(r); }
        r.throwT = Math.max(0, (r.throwT || 0) - dt);
        r.y = r.base + 34 * (1 - r.up);
        r.spr.setTexture(cyc > 0.6 && cyc < 1.0 && r.x > C.x + 60 ? 'mc_miner_b' : 'mc_miner').setFlipX(r.x > C.x);
        r.spr.setPosition(Math.round(this.sx(r.x)), Math.round(this.sy(r.y + 17)));
      } else {
        r.x += r.vx * dt; r.y = r.y0 + Math.sin(r.t * 2.4) * 10;
        if (!r.dropped && r.x < C.x + 220 && r.x > C.x + 100 && !this.done) { r.dropped = 1; this.lob(r, true); }
        r.spr.setTexture(r.frames[Math.floor(this.t * r.fps) % 4]).setPosition(Math.round(this.sx(r.x)), Math.round(this.sy(r.y))).setRotation(Math.sin(r.t * 2.4 + 1) * 0.12);
      }
      if (!gone && r.x < this.camX - 40) gone = 'edge';
      if (gone) { this.rats.splice(i, 1); r.spr.destroy(); if (!this.done) this.escaped(r); }
    }
  }
  escaped(r) {
    this.esc++; Sound.sfx('cackle');
    const x = Math.max(this.camX + 30, Math.min(this.camX + this.VW - 30, r.x)), y = r.kind === 'dangle' || r.roof ? r.y + 50 : r.y - 30;
    this.pop(this.sx(x), this.sy(Math.max(40, y)), 'GOT AWAY!', '#ff9a5a');
    if (this.esc > MINE.escMax) this.time.delayedCall(400, () => this.finish(false, 'esc'));
  }
  // a cheese bomb lobbed at where the cart will be
  lob(r, drop) {
    const C = this.cart, T = drop ? 1.0 : 1.3, tx = C.x + C.v * T + 6, ty = this.ty(tx) - 40, sx = r.x - (drop ? 0 : 4), sy = r.y - (drop ? -8 : 30);
    const vx = (tx - sx) / T, vy = (ty - sy - 0.5 * MINE.g * T * T) / T;
    const spr = this.add.image(0, 0, 'mc_bomb').setScale(this.z).setDepth(4.5);
    this.bombs.push({ x: sx, y: sy, vx, vy, spr, t: 0 });
    Sound.sfx('swish');
  }
  updateBombs(dt) {
    const C = this.cart;
    for (let i = this.bombs.length - 1; i >= 0; i--) {
      const b = this.bombs[i]; b.t += dt;
      b.vy += MINE.g * dt; b.x += b.vx * dt; b.y += b.vy * dt;
      b.spr.setTexture(Math.floor(this.t * 16) % 2 ? 'mc_bomb' : 'mc_bomb_b').setPosition(Math.round(this.sx(b.x)), Math.round(this.sy(b.y))).setRotation(b.t * 5);
      const cy = this.ty(C.x) - 40;
      let boom = null;
      if (!C.gone && !C.loop && !this.done && Math.abs(b.x - C.x) < 38 && Math.abs(b.y - cy) < 32) boom = 'cart';
      else if (b.y > this.ty(b.x) - 4 && this.seg(b.x).kind !== 'gap') boom = 'rail';
      else if (b.y > MINE.RH + 20 || b.t > 4) boom = 'lost';
      if (boom) { this.bombs.splice(i, 1); b.spr.destroy(); if (boom !== 'lost') this.blast(b.x, b.y, boom === 'cart'); }
    }
  }
  blast(x, y, onCart) {
    this.puff(x, y, 14, 0xffd23f, 140, 0.45, 3); this.puff(x, y, 8, 0xff7a2a, 90, 0.35, 3); this.puff(x, y - 4, 6, 0x5a5060, 30, 0.9, 4, true);
    Sound.sfx('boom');
    if (!onCart) return;
    this.hits++; this.hurtT = 0.8; this.cart.bump = 1; this.cameras.main.shake(200, 0.012); buzz(80);
    Sound.sfx(['ouch1', 'ouch2', 'ouch3'][Math.floor(Math.random() * 3)]);
    if (this.hits >= MINE.hits) this.derail();
  }
  derail() {
    const C = this.cart; if (C.gone) return;
    C.gone = { t: 0, vx: C.v * 0.6, vy: -200, y: this.ty(C.x) - 10, spin: 4 }; C.v = 0;
    Sound.sfx('crash'); Sound.sfx('ouchBig');
    this.time.delayedCall(1100, () => this.finish(false, 'cart'));
  }

  updateShots(dt) {
    for (let i = this.shots.length - 1; i >= 0; i--) {
      const s = this.shots[i], ox = s.x, oy = s.y; s.life -= dt;
      s.x += s.vx * dt; s.y += s.vy * dt; s.age += dt;
      s.spr.setPosition(Math.round(this.sx(s.x)), Math.round(this.sy(s.y))).setTexture('mac' + (Math.floor(s.age * 20 + s.ph) % 3)).setFlipX(s.vx < 0);
      s.tr.unshift(s.x, s.y); if (s.tr.length > 14) s.tr.length = 14;
      if ((s.dripT -= dt) <= 0) { s.dripT = 0.07 + Math.random() * 0.09; this.drip(s.x, s.y, s.vx * 0.12, s.vy * 0.12 + Math.random() * 40); }
      let hit = false;
      const seg = (px, py, rr) => { const dx = s.x - ox, dy = s.y - oy, L2 = dx * dx + dy * dy || 1, u = Math.max(0, Math.min(1, ((px - ox) * dx + (py - oy) * dy) / L2)); return Math.hypot(ox + dx * u - px, oy + dy * u - py) < rr; };
      for (let j = this.bombs.length - 1; j >= 0 && !hit; j--) { const b = this.bombs[j]; if (seg(b.x, b.y, 14)) { hit = true; this.bombs.splice(j, 1); b.spr.destroy(); this.blast(b.x, b.y, false); this.pop(this.sx(b.x), this.sy(b.y - 12), 'POP!', '#ffd23f'); } }
      for (let j = this.rats.length - 1; j >= 0 && !hit; j--) {
        const r = this.rats[j]; if (((r.kind === 'ledge' || r.kind === 'dangle') && r.t < 0) || !this.shootable(r)) continue;
        if (seg(r.x, r.y - r.cy, r.r)) { hit = true; this.kill(r, j, s); }
      }
      if (hit || s.life <= 0 || s.y > MINE.RH + 10 || s.y < -10) { this.shots.splice(i, 1); s.spr.destroy(); this.splat(s, hit); }
    }
    // the ribbon: thick and bright at the shot, thinning to a thread (the same as drawMacTrails in the levels)
    const g = this.macG, z = this.z; g.clear();
    for (const s of this.shots) {
      const t = s.tr; if (t.length < 4) continue;
      const n = t.length / 2, fo = Math.min(1, s.life * 6);
      let x0 = this.sx(t[0]), y0 = this.sy(t[1]);
      g.fillStyle(0xff8a1a, 0.16 * fo).fillCircle(x0, y0, 11 * z); g.fillStyle(0xffd060, 0.2 * fo).fillCircle(x0, y0, 6 * z);
      for (let k = 1; k < n; k++) {
        const x1 = this.sx(t[k * 2]), y1 = this.sy(t[k * 2 + 1]), q = 1 - k / n;
        g.lineStyle(Math.max(1.5, 10 * q * z), 0xff6a08, 0.42 * q * fo).lineBetween(x0, y0, x1, y1);
        g.lineStyle(Math.max(1, 4.5 * q * z), 0xffc840, 0.55 * q * fo).lineBetween(x0, y0, x1, y1);
        x0 = x1; y0 = y1;
      }
    }
    // drips of cheese and splats
    for (let i = this.goo.length - 1; i >= 0; i--) {
      const q = this.goo[i]; q.t += dt;
      if (!q.splat) { q.vy += 700 * dt; q.x += q.vx * dt; q.y += q.vy * dt; }
      const k = q.t / q.life;
      q.im.setPosition(Math.round(this.sx(q.x)), Math.round(this.sy(q.y)));
      if (q.splat) q.im.setScale(z * q.s * (1 + q.grow * k)).setAlpha(1 - k * k);
      else q.im.setAlpha(Math.min(1, (q.life - q.t) / 0.25));
      if (q.t >= q.life || (!q.splat && q.y > this.ty(q.x) - 2 && q.vy > 0 && Math.abs(q.y - this.ty(q.x)) < 6)) { q.im.destroy(); this.goo.splice(i, 1); }
    }
  }
  drip(x, y, vx, vy) {
    if (this.goo.length > 60) return;
    this.goo.push({ x, y, vx, vy, t: 0, life: 0.35 + Math.random() * 0.25, im: this.add.image(0, 0, 'macdrip').setScale(this.z * (0.7 + Math.random() * 0.45)).setDepth(4.9) });
  }
  splat(s, hit) {   // hit something: a star of cheese and flung drips; ran out of puff: a little fizzle
    this.goo.push({ x: s.x, y: s.y, vx: 0, vy: 0, t: 0, life: hit ? 0.2 : 0.13, splat: true, s: hit ? 0.55 : 0.3, grow: hit ? 5 : 2.5, im: this.add.image(0, 0, 'macsplat').setDepth(5.1).setRotation(Math.random() * 6.3) });
    if (hit) for (let k = 0; k < 3; k++) this.drip(s.x, s.y, -Math.sign(s.vx || 1) * (20 + Math.random() * 170), -(40 + Math.random() * 220));
  }
  kill(r, j, s) {
    this.rats.splice(j, 1); this.shot++;
    const x = r.x, y = r.y - r.cy;
    this.puff(x, y, 10, 0xc8c0d0, 120, 0.4, 2); this.puff(x, y, 6, 0xffd23f, 150, 0.5, 2);
    Sound.sfx(r.kind === 'flyer' ? 'splat' : 'squish'); Sound.sfx('kill');
    const tex = r.spr.texture.key, im = this.add.image(r.spr.x, r.spr.y, tex).setOrigin(r.spr.originX, r.spr.originY).setScale(r.spr.scaleX, r.spr.scaleY).setFlipX(r.spr.flipX).setFlipY(r.spr.flipY).setRotation(r.spr.rotation).setDepth(r.kind === 'miner' ? 4 : r.spr.depth);
    r.spr.destroy();
    this.corpses.push({ im, x, y: r.kind === 'flyer' ? r.y : r.y, vx: s.vx * 0.12, vy: -110 - Math.random() * 60, spin: (Math.random() < 0.5 ? -1 : 1) * (6 + Math.random() * 4), t: 0, oy: r.kind === 'flyer' ? 0 : 1 });
    if (r.kind === 'flyer') { this.puff(x + 14, y, 8, 0xff7a2a, 100, 0.4, 3); Sound.sfx('boom'); }
    if (this.shot === this.total) this.pop(this.sx(x), this.sy(y - 20), 'EVERY LAST RAT!', '#7dff8a');
  }
  updateCorpses(dt) {
    for (let i = this.corpses.length - 1; i >= 0; i--) {
      const c = this.corpses[i]; c.t += dt; c.vy += 420 * dt; c.x += c.vx * dt; c.y += c.vy * dt;
      c.im.setPosition(Math.round(this.sx(c.x)), Math.round(this.sy(c.y))).setRotation(c.im.rotation + c.spin * dt).setAlpha(c.t > 0.7 ? Math.max(0, 1 - (c.t - 0.7) * 3) : 1);
      if (c.t > 1.1) { c.im.destroy(); this.corpses.splice(i, 1); }
    }
  }

  sparks(x, y, n) { for (let i = 0; i < n; i++) this.fx.push({ x, y, vx: -60 - Math.random() * 80, vy: -40 - Math.random() * 60, life: 0.3, max: 0.3, col: Math.random() < 0.5 ? 0xffd23f : 0xff9a2a, size: 1 }); }
  puff(x, y, n, col, spd, life, size, rise) {
    for (let i = 0; i < n; i++) { const a = rise ? -Math.PI / 2 + (Math.random() - 0.5) * 0.8 : Math.random() * Math.PI * 2, s = spd * (0.4 + Math.random() * 0.6) / 2; this.fx.push({ x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s, life, max: life, col, size, rise }); }
  }
  pop(x, y, txt, col) {
    const t = this.add.text(Math.round(x), Math.round(y), txt, this.f(9, col)).setOrigin(0.5).setDepth(12);
    this.tweens.add({ targets: t, y: y - 30, alpha: 0, delay: 350, duration: 700, ease: 'Cubic.out', onComplete: () => t.destroy() });
  }

  finish(won, why) {
    if (this.done) return;
    this.done = true; this.doneT = this.t; this.aimG.clear(); this.barG.clear();
    for (const b of this.bombs) b.spr.destroy(); this.bombs = [];
    let body;
    const all = this.shot >= this.total;
    if (won) {
      Sound.sfx('power'); Sound.music('win'); Sound.say('woohoo', { force: true });
      if (this.practice) body = 'PRACTICE RIDE DONE!';
      else if (this.prize) { Progress.giveGun(this.prize.id); body = 'A CRATE AT THE BUFFERS!\n\nNEW GUN: ' + this.prize.name; }
      else if (Run.on) { Run.freePerk = 'gold'; body = 'BONUS CLEAR!\n\nA LEGENDARY PERK!'; }
      else { const lives = Math.min(CFG.maxLives, (this.registry.get('lives') || CFG.startLives) + 1); this.registry.set('lives', lives); body = 'END OF THE LINE!\n\n+1 LIFE'; }
      body += '\n\n' + (all ? 'EVERY LAST RAT!' : 'RATS ' + this.shot + ' / ' + this.total) + Bonus.win(this);
    } else {
      Sound.music('lose');
      body = (why === 'cart' ? 'OFF THE RAILS!' : 'TOO MANY GOT AWAY!') + '\n\nRATS ' + this.shot + ' / ' + this.total;
    }
    const W = this.scale.width, H = this.scale.height, D = 30;
    this.add.rectangle(0, 0, W, H, 0x000000, 0.55).setOrigin(0).setDepth(D);
    this.add.text(W / 2, H * 0.2, won ? 'BONUS CLEAR!' : why === 'cart' ? 'DERAILED' : 'RIDE OVER', { fontFamily: PIXEL, fontSize: '22px', color: '#ffd23f', stroke: '#1a1020', strokeThickness: 6 }).setOrigin(0.5).setDepth(D + 1);
    body += won ? '' : Bonus.lose(this);
    this.add.text(W / 2, H * 0.32, body, { fontFamily: PIXEL, fontSize: '10px', color: '#ffffff', align: 'center', lineSpacing: 8 }).setOrigin(0.5, 0).setDepth(D + 1);
    const pad = typeof inputDevice === 'function' && inputDevice() === 'pad';
    const btn = (x, label, fn, col) => {
      const b = this.add.text(x, H * 0.82, label, { fontFamily: PIXEL, fontSize: '11px', color: '#1a1020', backgroundColor: col, padding: { x: 12, y: 10 } }).setOrigin(0.5).setDepth(D + 2).setInteractive({ useHandCursor: true });
      b.on('pointerup', () => { if (this.t - this.doneT > 0.5) fn(); });
    };
    const more = Bonus.canAgain(this);
    btn(more ? W / 2 - 80 : W / 2, pad ? 'A: MAP' : 'MAP', () => this.leave(), '#ffd23f');
    if (more) btn(W / 2 + 80, pad ? 'X: AGAIN' : 'AGAIN', () => this.again(), '#ffb07a');
    this.exitBtn.setVisible(false);
  }
  again() { if (this.leaving || !Bonus.canAgain(this)) return; this.leaving = true; this.cameras.main.fadeOut(200, 0, 0, 0); this.time.delayedCall(220, () => this.scene.restart()); }
  leave() { if (this.leaving) return; this.leaving = true; this.cameras.main.fadeOut(250, 0, 0, 0); this.time.delayedCall(280, () => { if (typeof BarRoom !== 'undefined' && BarRoom.back) { BarRoom.back = false; this.scene.start('barroom'); return; } this.scene.start(Run.on ? 'runpick' : 'select', Run.on ? { phase: Run.freePerk ? 'perk' : 'route' } : undefined); }); }
}
