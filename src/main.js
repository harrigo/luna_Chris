// Luna Chris - Level 1: The Gruyere Globe
//
// Everything lives in polar coordinates around the planet centre:
//   theta = angle around the planet (radians), h = height above the surface.
// The "camera" rotates so the player is always at the top of the screen, which is
// what makes the planet feel spherical. Arcade physics is NOT used.

const CHEDDAR_K = 0.8;                                                   // (v3.47) every cheddar drop is scaled by this
const BUILD = 'v3.226';
const verEl = document.getElementById('ver');
if (verEl) verEl.textContent = BUILD;

const TAU = Math.PI * 2;
let R = 420; // planet radius in world units (set per level from LEVELS[n].radius)
const PIX_HD_R = 620;
// (v3.80) PIXEL SIZE for scenery: a sprite drawn 1.3x or 1.6x has some art pixels one screen pixel wide and some two. Scenery
// (level props, decor, the camp's furniture and toys) is snapped to a whole number of screen pixels per art pixel, 1x or 2x
// (or 3x for the really big ones), whichever's nearest. Sign is kept (a flipped sprite stays flipped).
// (v3.84) THE HUD PANEL: every box in the HUD is drawn the same way - a 2px dark outline, a 1px bevelled rim (light on the
// top and left, darker on the bottom and right, the same top-left light as the sprites) and a dark fill
function hudBox(g, x, y, w, h, fill, a) {
  x = Math.round(x); y = Math.round(y); w = Math.round(w); h = Math.round(h);
  g.fillStyle(0x1a1020, a === undefined ? 1 : a).fillRect(x - 2, y - 2, w + 4, h + 4);
  g.fillStyle(0x6e74a0, 1).fillRect(x - 1, y - 1, w + 2, h + 2);               // shadow side
  g.fillStyle(0xc9cde0, 1).fillRect(x - 1, y - 1, w + 1, 1).fillRect(x - 1, y - 1, 1, h + 1);   // lit side
  if (fill !== null) g.fillStyle(fill === undefined ? 0x2a1f5a : fill, 1).fillRect(x, y, w, h);
}
// a soft backing plate behind a group of HUD readouts, so they sit together and read on any background
function hudPlate(g, x, y, w, h) {
  x = Math.round(x); y = Math.round(y);
  g.fillStyle(0x1a1020, 0.5).fillRect(x, y, w, h);
  g.fillStyle(0x1a1020, 0.35).fillRect(x + 2, y + h, w - 2, 2).fillRect(x + w, y + 2, 2, h);   // a little drop shadow
}
// (v3.83) CONSISTENCY: textures redrawn with more pixels so their pixel size matches Chris's and the ground's (1 art px = 1 world
// unit). The number is how many times finer than before; place() shrinks them back by it, so they're the same size on screen.
const TEX_DENS = { admiral: 1.3, admiral_b: 1.3, anchovy0: 1.38, anchovy1: 1.38, baron: 1.35, baron_m0: 1.35, baron_m1: 1.35, baron_m2: 1.35, baron_pupil: 1.35, chiprat: 1.1, chiprat_b: 1.1, chiprat_c: 1.1, chiprat_d: 1.1, dipped: 1.1, drone: 1.22, flyer: 1.22, flyer_b: 1.22, flyer_c: 1.22, flyer_d: 1.22, forkrat0: 1.1, forkrat0b: 1.1, forkrat1: 1.1, frog: 1.22, germ: 1.22, germ_b: 1.22, ghostpirate: 1.22, ghostpirate_b: 1.22, gogglerat: 1.22, golem: 1.22, golem_b: 1.22, mgolem: 1.22, milkmaid: 1.25, minigerm: 1.22, minigerm_b: 1.22, miniwheel: 1.22, miniwheel_b: 1.22, mouse: 1.1, mouse_b: 1.1, paladin: 1.22, pepwasp: 1.22, pepwasp_b: 1.22, phantom: 1.22, phantom_b: 1.22, polterwedge: 1.22, rocketrat: 1.22, rocketrat_b: 1.22, rocketrat_c: 1.22, rocketrat_d: 1.22, skimmer: 1.15, skimmer_b: 1.15, slicer: 1.22, steward: 1.1, steward_b: 1.1, steward_c: 1.1, steward_d: 1.1, stinkfly: 1.22, stinkfly_b: 1.22, toff: 1.22, toff_b: 1.22, toff_c: 1.22, toff_d: 1.22 };
// (v3.84) every enemy drawn bigger than 1 art px per world unit (its scale k >= 1.1, and the bosses below) is shown with a
// finer redraw of whatever frame it's on: the PNGs above were redrawn offline, anything else is redrawn once at runtime (densTex)
// the first time place() meets it, and its '@d' copy is used. Same size on screen, hitboxes unchanged.
const DENS_K = 1.1;
const BOSS_DENS = { baron: 1.35, milkmaid: 1.25, kingboss: 1.15 };
// enemy eye-pop positions are in texture pixels: move them to the finer textures' pixels
for (const t in ENEMY) { const e = ENEMY[t], k = e.k || 1.22; if (e.eyes && k >= DENS_K) e.eyes = e.eyes.map(q => q.map(v => v * k)); }
// redraw a code-drawn texture with f times the pixels, as if drawn at that size: a soft area sample, snapped back to the sprite's own
// colours, then a clean one-pixel outline in its own outline colour (the same as tools used offline for the PNGs)
function densTex(scene, key, f) {
  const nk = key + '@d', T = scene.textures;
  if (T.exists(nk)) return nk;
  if (densTex.bad[key] || key.endsWith('@d') || key.startsWith('__')) return null;
  try {
    const fr = T.getFrame(key), w = fr.cutWidth, h = fr.cutHeight, W = Math.max(1, Math.round(w * f)), H = Math.max(1, Math.round(h * f));
    const sc = document.createElement('canvas'); sc.width = w; sc.height = h;
    const sx = sc.getContext('2d'); sx.drawImage(fr.source.image, fr.cutX, fr.cutY, w, h, 0, 0, w, h);
    const S = sx.getImageData(0, 0, w, h).data, op = i => S[i * 4 + 3] > 128;
    const lum = i => S[i * 4] * 0.299 + S[i * 4 + 1] * 0.587 + S[i * 4 + 2] * 0.114;
    const cnt = new Map(), dark = new Map();
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const i = y * w + x; if (!op(i)) continue;
      const c = (S[i * 4] << 16) | (S[i * 4 + 1] << 8) | S[i * 4 + 2]; cnt.set(c, (cnt.get(c) || 0) + 1);
      const edge = x === 0 || y === 0 || x === w - 1 || y === h - 1 || !op(i - 1) || !op(i + 1) || !op(i - w) || !op(i + w);
      if (edge && lum(i) < 90) dark.set(c, (dark.get(c) || 0) + 1);
    }
    const pal = [...cnt.entries()].sort((a, b) => b[1] - a[1]).slice(0, 64).map(e => e[0]), near = new Map();   // (v3.88) near: nearest-colour cache
    let oc = -1, best = 0; for (const [c, n] of dark) if (n > best) { best = n; oc = c; }
    const outl = oc >= 0 && best > 8;
    const D = new Uint8ClampedArray(W * H * 4), A = new Float32Array(W * H), N = 4, pad = 0.35;
    for (let Y = 0; Y < H; Y++) for (let X = 0; X < W; X++) {
      const x0 = X / f - pad, y0 = Y / f - pad, sw = 1 / f + 2 * pad;
      let r = 0, g = 0, b = 0, a = 0;
      for (let j = 0; j < N; j++) for (let k = 0; k < N; k++) {
        const qx = Math.floor(x0 + (k + 0.5) * sw / N), qy = Math.floor(y0 + (j + 0.5) * sw / N);
        if (qx < 0 || qy < 0 || qx >= w || qy >= h) continue;
        const i = (qy * w + qx) * 4, al = S[i + 3] / 255; r += S[i] * al; g += S[i + 1] * al; b += S[i + 2] * al; a += al;
      }
      a /= N * N; const o = Y * W + X; A[o] = a;
      if (a <= 0.43) continue;
      r /= a * N * N; g /= a * N * N; b /= a * N * N;
      const qk = ((r >> 3) << 10) | ((g >> 3) << 5) | (b >> 3);
      let pk = near.get(qk);
      if (pk === undefined) { pk = pal[0]; let pd = 1e9;
        for (const c of pal) { const dr = r - (c >> 16), dg = g - ((c >> 8) & 255), db = b - (c & 255), dd = dr * dr * 0.3 + dg * dg * 0.59 + db * db * 0.11; if (dd < pd) { pd = dd; pk = c; } }
        near.set(qk, pk); }
      D[o * 4] = pk >> 16; D[o * 4 + 1] = (pk >> 8) & 255; D[o * 4 + 2] = pk & 255; D[o * 4 + 3] = 255;
    }
    if (outl) for (let Y = 0; Y < H; Y++) for (let X = 0; X < W; X++) {
      const o = Y * W + X; if (!D[o * 4 + 3]) continue;
      const on = (x, y) => x >= 0 && y >= 0 && x < W && y < H && D[(y * W + x) * 4 + 3];
      if (!on(X - 1, Y) || !on(X + 1, Y) || !on(X, Y - 1) || !on(X, Y + 1)) { D[o * 4] = oc >> 16; D[o * 4 + 1] = (oc >> 8) & 255; D[o * 4 + 2] = oc & 255; }
    }
    const t = T.createCanvas(nk, W, H); t.getContext().putImageData(new ImageData(D, W, H), 0, 0); t.refresh();
    TEX_DENS[nk] = f;
    return nk;
  } catch (e) { densTex.bad[key] = 1; return null; }
}
densTex.bad = {};
const pixSnap = s => { const a = Math.abs(s); if (a < 0.75) return s; return Math.sign(s) * Math.max(1, Math.round(a)); };   // (v3.79) planets up to this radius are drawn at full resolution (see the level create)

const CFG = {
  finalLevel: 10,         // Bessie only stays rescued after this level; before it the rats always snatch her back
  gravity: 1500,
  jumpV: 560,
  runSpeed: 230,
  maxHp: 3, heartCap: 8,          // hearts to start with (the shop sells up to 2 more)
  startLives: 3,     // lives per game; GAME OVER when they run out
  maxLives: 5,       // (v3.09: was 9 - lives are meant to be rare)
  lifeEvery: 100000, // a bonus life for every this many points scored in a level (v3.09: was 40000)
  jumpBuffer: 0.12,   // a jump pressed this long before landing still happens
  coyoteTime: 0.1,    // ...and you can still jump this long after running off an edge
  jetHoldDelay: 0.28, // hold jump this long after take-off and the jetpack lights by itself
  fireInterval: 0.085,
  bulletSpeed: 760,
  bulletLife: 0.6,
  invuln: 1.7,                   // (v3.40: 10% shorter, was 1.6; v3.86: 1.44 -> 1.7, a little more breathing room after a hit)
  jetAccel: 2400,   // jetpack thrust
  jetMaxV: 260,     // max climb speed under thrust
  jetDrain: 0.5,    // fuel per second (full tank = 2s)
  jetRegen: 0.7,    // fuel per second while standing on the ground
  jetCeiling: 300,  // max height
  ammoPerShot: 0.014, // Mac-Grinder gauge: full tank is about 70 shots (v2.16: was 45)
  ammoRegen: 0.6,     // refill per second once you stop shooting (v2.16: was 0.5)
  ammoDelay: 0.35,    // pause after the last shot before it refills
  bashTime: 0.3,      // melee: whole move (120-degree butt swing, a beat at the hit, snap back)
  bashCd: 0.45,        // melee: time between bashes
  bashRange: 64,      // melee: reach in front of Chris
  bashDmg: 4,         // melee: one-shots small fry, two hits for the bigger ones
  // (v3.100) SWEET SPOT (Smash's tipper): where the butt lands at the end of the swing, about 0.7 of the reach out and at
  // chest height, is a small zone that hits far harder; the edges of the swing (right up against Chris, the very tip,
  // well above or below) only clip. Ratios against a normal hit: damage, launch power, knockback, hit-stop.
  bashSweet: { at: 0.7, w: 0.1, h: 8, dmg: 1.75, fling: 1.5, kb: 1.75, stop: 0.15 },
  bashSour: { dmg: 0.5, fling: 0.6, kb: 0.5, stop: 0.035 },
  ammoRestart: 0.25,  // after running dry the gun stays jammed until the gauge climbs back to this (v2.16: was 0.3)
  // Parmesan Power-Up (triple shot + unlimited pasta) lasts until Chris is hit: it soaks up that hit instead of a heart
  aimAssist: false, // true = shots home in on the nearest enemy; false = shots fly straight the way Chris faces
  autoFire: false   // true = guns fire by themselves whenever an enemy is on screen; false = hold the FIRE button
};

// ---- weapons. `unlock` = the level you must have reached to own it (the progression system).
// For now CFG.allWeapons = true unlocks everything on every level.
const WEAPONS = [
  { id: 'grinder', name: 'MAC-GRINDER 3000', short: 'MAC', gunTex: 'c_gun', tipTex: 'auger', shot: 'mac0', mac: true, ballScale: 1.15, unlock: 1,
    interval: 0.085, speed: 760, life: 0.75, ammo: 0.014, dmg: 1, wobble: 5, pierce: 0, sfxEvery: 2, sfx: 'shoot', pressure: true,
    lv: [null, 'SINGLE STREAM', 'TWIN HELIX', 'TRIPLE SPREAD', 'TRIPLE + PIERCING'],
    blurb: 'A fast stream of molten mac and cheese: dripping, stringy, and it splats.', stats: { POWER: 2, RATE: 5, RANGE: 3, PIERCE: 1 } },
  { id: 'spinner', name: 'SPAGHETTI SPINNER', short: 'SPG', gunTex: 'c_gun2', tipTex: 'c_nozzle', shot: 'spaghetti', unlock: 2,
    beam: true, range: 320, reachMin: 0.3, droop: 50, drain: 0.29, tick: 0.1, dmg: 99, bossDmg: 2.5, sfx: 'shoot',   // a constant stream: ~3.4s per tank (was 2.2s); anything it touches is taken out (boss: 25/s)
    lvRange: [0, 0.82, 0.92, 1, 1.06], lvDmg: [0, 3, 6, 99, 99], lvBoss: [0, 2, 2.25, 2.5, 2.8], lv: [null, 'SHORT WHIP', 'LONGER + CRACK HURTS', 'FULL REACH, CLEAN CUT', 'FORKED DOUBLE WHIP'],
    blurb: 'A whip of spaghetti: push harder to reach further, swing it and the tip CRACKS. Cuts through everything it passes.', stats: { POWER: 5, RATE: 5, RANGE: 4, PIERCE: 5 } },
  { id: 'swiss', name: 'SWISS-SHOT', short: 'SWS', gunTex: 'c_gun3', tipTex: 'c_bell', shot: 'swissball', unlock: 3,
    lob: true, aimed: true, plough: true, charge: true, chargeTime: 0.8, interval: 0.3, speed: 447, angle: 0.8, gravity: 420, life: 3, ammo: 0.075, dmg: 0, blast: 130, blastDmg: 20, bossDmg: 12, ballScale: 2.2, wobble: 0, pierce: 0, sfxEvery: 1, sfx: 'jump',
    lvBlast: [0, 0.85, 1, 1, 1.1], lv: [null, 'ONE BOUNCE', 'TWO BOUNCES, BIGGER BLAST', 'CLUSTER OF 4', 'CLUSTER OF 6 THAT BOUNCE'],
    blurb: 'HOLD to charge a ball of Swiss, RELEASE to lob it. It BOUNCES, bursting each time; a full charge splits into a cluster of little ones.', stats: { POWER: 4, RATE: 1, RANGE: 4, PIERCE: 4 } }
];
CFG.allWeapons = false;          // (v2.39 playtest) only the Mac-Grinder to start; the others are won in the bonus rooms
CFG.powerT = 10;   // (v3.02: was 15)                 // seconds the Parmesan Power-Up lasts (a hit still knocks it off sooner)
// graphics quality comes from Settings.gfx (menu.js): HIGH = glow + lights, MEDIUM = lights only, LOW = none (?lowfx forces LOW)
const glowFx = (obj, col, strength, dist) => { try { if (Settings.glow && obj && obj.preFX) return obj.preFX.addGlow(col, strength, 0, false, 0.1, dist || 8); } catch (e) { /* canvas renderer */ } return null; };
// Same look as glowFx for things that never change texture, but the halo is drawn once into a cached texture
// instead of costing a shader pass every frame (lava pools, enemy shots, swiss balls, power-ups...).
// animated enemy shots: frames, fps, and a trail of little particles behind them
const FX_ANIM = {
  bspore: { anim: ['bspore', 'bspore1', 'bspore2'], animFps: 12, trailTex: 'spark', trailEvery: 0.04, scale: 1.15 },
  cheeseglobe: { anim: ['cheeseglobe', 'cheeseglobe1', 'cheeseglobe2'], animFps: 7, trailTex: 'swampbub', trailEvery: 0.05, scale: 1.4 },
  mm_wisp: { anim: ['mm_wisp0', 'mm_wisp1', 'mm_wisp2'], animFps: 14, trailTex: 'spark', trailEvery: 0.05, scale: 1.5 }   // (v3.39) the Phantom Milkmaid's ghost-fire
};
const glowKey = (base, col, strength, d) => base + '_g' + col.toString(16) + '_' + strength + '_' + d;
function makeGlowTexture(sc, base, col, strength, dist) {
  const d = Math.ceil(dist || 8), gk = glowKey(base, col, strength, d);
  if (!sc.textures.exists(gk)) {
    {
      const f = sc.textures.getFrame(base), w = f.cutWidth, h = f.cutHeight, W = w + d * 2, H = h + d * 2;    // works on atlas frames too
      const ct = sc.textures.createCanvas(gk, W, H), ctx = ct.getContext();
      ctx.drawImage(f.source.image, f.cutX, f.cutY, w, h, d, d, w, h);
      const img = ctx.getImageData(0, 0, W, H), D = img.data, N = W * H;
      let A = new Float32Array(N), B = new Float32Array(N);
      for (let i = 0; i < N; i++) A[i] = D[i * 4 + 3] / 255;
      const rad = Math.max(1, Math.round(d / 2));
      for (let pass = 0; pass < 2; pass++) {                         // two box-blur passes ~ a soft gaussian halo
        for (let y = 0; y < H; y++) { let acc = 0; for (let x = -rad; x < W + rad; x++) { if (x + rad < W) acc += A[y * W + x + rad]; if (x - rad - 1 >= 0) acc -= A[y * W + x - rad - 1]; if (x >= 0 && x < W) B[y * W + x] = acc / (rad * 2 + 1); } }
        for (let x = 0; x < W; x++) { let acc = 0; for (let y = -rad; y < H + rad; y++) { if (y + rad < H) acc += B[(y + rad) * W + x]; if (y - rad - 1 >= 0) acc -= B[(y - rad - 1) * W + x]; if (y >= 0 && y < H) A[y * W + x] = acc / (rad * 2 + 1); } }
      }
      const r = (col >> 16) & 255, g = (col >> 8) & 255, bl = col & 255, k = 0.75 * strength;
      for (let i = 0; i < N; i++) {
        // (v3.77) SLIGHTLY stepped: the soft glow kept, but in five even steps of strength rather than a smooth fade, so it
        // reads as pixel-art light (no hard rings or dither patterns: those looked odd round the floating power-ups)
        const g0 = Math.min(1, A[i] * k), gq = g0 < 0.06 ? 0 : Math.ceil(g0 * 5) / 5;
        const oa = D[i * 4 + 3] / 255, ga = gq * (1 - oa);
        const a = oa + ga; if (a <= 0) continue;
        D[i * 4] = (D[i * 4] * oa + r * ga) / a; D[i * 4 + 1] = (D[i * 4 + 1] * oa + g * ga) / a; D[i * 4 + 2] = (D[i * 4 + 2] * oa + bl * ga) / a; D[i * 4 + 3] = a * 255;
      }
      ctx.putImageData(img, 0, 0); ct.refresh();
    }
  }
  return gk;
}
const bakedGlow = (obj, col, strength, dist) => {
  try {
    if (!Settings.glow || !obj || !obj.scene || obj.__glowBase) return;
    const base = obj.texture.key, d = Math.ceil(dist || 8), gk = makeGlowTexture(obj.scene, base, col, strength, d);
    const dox = obj.displayOriginX, doy = obj.displayOriginY;
    obj.__glowBase = { key: base, dox, doy };
    obj.setTexture(gk); obj.setDisplayOrigin(dox + d, doy + d);
  } catch (e) { /* ignore */ }
};
// v2.39 PLAYTEST: a one-off fresh start on every device - levels, secret routes and won guns locked again
// (golden wheels, Lucky Wheel spins and best ranks are kept)
try {
  if (localStorage.getItem('lc_fresh_239') !== '1') {
    for (const k of Object.keys(localStorage)) if (k === 'lc_best' || k === 'lc_cbeat' || /^lc_(found|sbeat_|gun_)/.test(k)) localStorage.removeItem(k);
    localStorage.setItem('lc_fresh_239', '1');
  }
} catch (e) { /* ignore */ }
const Progress = {           // remembered on the device: highest level beaten
  // TEST MODE (the switch top right of the route map): every level and gun open, real progress left untouched underneath
  get testMode() { try { return localStorage.getItem('lc_testmode') === '1'; } catch (e) { return false; } },
  setTestMode(on) { try { localStorage.setItem('lc_testmode', on ? '1' : '0'); } catch (e) { /* ignore */ } },
  get best() { try { return +(localStorage.getItem('lc_best') || 0); } catch (e) { return 0; } },
  beat(n) { if (this.testMode) return; try { if (LEVELS[n] && LEVELS[n].secret) localStorage.setItem('lc_sbeat_' + n, '1'); else if (n > this.best) localStorage.setItem('lc_best', String(n)); } catch (e) { /* ignore */ } },
  get centBeat() { try { return localStorage.getItem('lc_cbeat') === '1'; } catch (e) { return false; } },
  secretBeat(n) { try { return localStorage.getItem('lc_sbeat_' + n) === '1'; } catch (e) { return false; } },
  setBest(n) { try { localStorage.setItem('lc_best', String(n)); } catch (e) { /* ignore */ } },
  found(n) { try { if (n === 5.5 && localStorage.getItem('lc_found6') === '1') return true; return localStorage.getItem('lc_found' + n) === '1'; } catch (e) { return false; } },    // secret warp levels (5.5 was briefly numbered 6)
  find(n) { if (this.testMode) return; try { localStorage.setItem('lc_found' + n, '1'); } catch (e) { /* ignore */ } },
  // best rank per level (S A B C D) and which of its 3 golden cheese wheels have been found (bitmask)
  rank(n) { try { return localStorage.getItem('lc_rank_' + n) || ''; } catch (e) { return ''; } },
  setRank(n, r) { const o = 'SABCD'; try { const old = this.rank(n); if (!old || o.indexOf(r) < o.indexOf(old)) localStorage.setItem('lc_rank_' + n, r); } catch (e) { /* ignore */ } },
  wheels(n) { try { return +(localStorage.getItem('lc_wheels_' + n) || 0); } catch (e) { return 0; } },
  addWheel(n, i) { try { localStorage.setItem('lc_wheels_' + n, String(this.wheels(n) | (1 << i))); } catch (e) { /* ignore */ } },
  wheelCount(n) { const m = this.wheels(n); return (m & 1) + ((m >> 1) & 1) + ((m >> 2) & 1); },
  // guns won from the bonus rooms' crates (the Zero-G Recoil Room): owned for good, on every level
  hasGun(id) { try { return localStorage.getItem('lc_gun_' + id) === '1'; } catch (e) { return false; } },
  giveGun(id) { if (this.testMode) return; try { localStorage.setItem('lc_gun_' + id, '1'); } catch (e) { /* ignore */ } },
  // (v2.77) the bonus rooms give you 3 goes at their prize: tries used, cleared, locked for good
  bonusTries(id) { try { return +(localStorage.getItem('lc_btry_' + id) || 0); } catch (e) { return 0; } },
  bonusWon(id) { try { return localStorage.getItem('lc_bwon_' + id) === '1'; } catch (e) { return false; } },
  bonusLocked(id) { return !this.testMode && !this.bonusWon(id) && this.bonusTries(id) >= 3; },
  bonusStart(id) { const n = this.bonusTries(id) + 1; if (this.testMode) return Math.min(3, n); try { localStorage.setItem('lc_btry_' + id, String(n)); } catch (e) { /* ignore */ } return n; },
  bonusWin(id) { if (this.testMode) return; try { localStorage.setItem('lc_bwon_' + id, '1'); } catch (e) { /* ignore */ } }
};
// (v2.77) shared bonus-room rules: 3 tries at the prize. Clear it with goes to spare and each spare go is +50 cheddar.
// Use them all up and the room LOCKS: its gun is gone. A room you've cleared can be replayed as practice (no prize).
const BONUS_TRIES = 3, BONUS_SPARE = 50;
const Bonus = {
  begin(sc, id) {
    if (Run.on) { sc.bonusId = id; sc.practice = false; sc.tryNo = 1; sc.runBonus = true; sc.prize = null; return; }     // (v3.11: a legendary perk, not a gun)     // (v3.10) a run's bonus stop: one go, the campaign's tries untouched
    sc.bonusId = id; sc.practice = !Progress.testMode && (Progress.bonusWon(id) || (typeof BarRoom !== 'undefined' && BarRoom.back && Progress.bonusLocked(id)));   // (v3.113) the bar's cabinets: out of prize goes = practice
    sc.tryNo = sc.practice ? 0 : Progress.bonusStart(id);
    if (sc.practice) sc.prize = null;
  },
  label(sc) { return sc.practice ? 'PRACTICE RUN: YOU\'VE CLEARED THIS ONE' : 'TRY ' + sc.tryNo + ' OF ' + BONUS_TRIES + (sc.tryNo === BONUS_TRIES ? ': LAST CHANCE!' : ''); },
  tag(sc) { if (sc.msg) sc.msg.setText(sc.msg.text + '\n\n' + this.label(sc)); },
  // returns the extra lines for the results screen
  win(sc) {
    if (sc.runBonus) { Shop.earn(sc.registry, 60); return '\n+60 CHEDDAR'; }
    if (sc.practice) return '';
    Progress.bonusWin(sc.bonusId);
    const spare = Math.max(0, BONUS_TRIES - sc.tryNo);
    if (spare > 0) { Shop.earn(sc.registry, spare * BONUS_SPARE); return '\n' + (sc.tryNo === 1 ? 'FIRST TRY! ' : '') + '+' + spare * BONUS_SPARE + ' CHEDDAR (' + spare + ' SPARE GO' + (spare > 1 ? 'ES' : '') + ' x ' + BONUS_SPARE + ')'; }
    return '\nON THE LAST GO!';
  },
  lose(sc) {
    if (sc.runBonus) return '\n\nBACK TO THE RUN.';
    if (sc.practice) return '';
    const left = BONUS_TRIES - sc.tryNo;
    return left > 0 ? '\n\n' + left + ' TR' + (left > 1 ? 'IES' : 'Y') + ' LEFT' : '\n\nNO TRIES LEFT: THE ROOM IS LOCKED' + (sc.prize ? '\nTHE ' + sc.prize.name + ' IS GONE' : '');
  },
  canAgain(sc) { if (sc.runBonus) return false; return sc.practice || Progress.testMode || sc.tryNo < BONUS_TRIES; },
};
const weaponUnlocked = (w, levelId) => CFG.allWeapons || Progress.testMode || w.unlock <= 1 || Progress.hasGun(w.id);     // the Spinner and the Swiss-Shot come out of the bonus rooms' crates
// (v3.136) how many guns you can actually use: one = no SWAP label, no gun pick screen, no camp gun rack
const gunsOwned = () => WEAPONS.filter(w => weaponUnlocked(w, 99)).length;

// phone buzz (Android Chrome; ignored elsewhere)
const buzz = p => {           // phone vibration + controller rumble
  if (typeof Settings !== 'undefined' && !Settings.rumble) return;
  safeVibrate(p);
  try { if (typeof Pad !== 'undefined' && Pad.state.connected) Pad.rumble(p); } catch (e) { /* not supported */ }
};

const rnd = (a, b) => a + Math.random() * (b - a);
const wrap = a => { a %= TAU; return a < 0 ? a + TAU : a; };
const angDiff = (a, b) => {
  let d = (a - b) % TAU;
  if (d > Math.PI) d -= TAU; else if (d < -Math.PI) d += TAU;
  return d;
};
// squared distance between two polar points (arc length approximated at mean radius)
const dist2 = (t1, h1, t2, h2) => {
  const dx = angDiff(t1, t2) * (R + (h1 + h2) * 0.5);
  const dy = h1 - h2;
  return dx * dx + dy * dy;
};
// (v3.85) HITBOXES FITTED TO THE ART. A texture's solid shape, measured once from its pixels (texture px, y down): the box
// holding the middle 90% of its solid pixels on each axis, and the radius holding 90% of them round the texture's centre.
const TEX_SHAPE = {};
// (v3.224) MUCH LESS TEXT. Big banners only for what you need to know or do: a wave starting, a boss arriving or
// running off with Bessie, an instruction (JUMP!/DUCK!/PULL UP!), a secret opening. Rewards and pick-ups become a small
// word over Chris. Everything else - hazard commentary, boss taunts, flavour - isn't shown (the sound and shake carry it).
const BANNER_KEEP = /^WAVE|^LAP|^FINAL|BOSS|^JUMP!|^DUCK!|^PULL UP|^FREE FALL|HARD TO|IS COMING|COMING OUT|COMING HOME|ON FOOT|BESSIE AGAIN|GOT BESSIE|TAKING BESSIE|SAUCER|GOING DOWN|WARP|HAS OPENED|^CHECKPOINT| \(/;
const BANNER_SMALL = /^1UP|HEART|CHEESEBURGER|LEVEL \d|MAX LEVEL|TREASURE|THE BIG ONE|GOLDEN|HOARD|SLOW-MO|CROWN|SHIELD!|REFUND|CROUTONS|ZIPLINE|^SPARE|CHEESE TIME|DOUBLE CHEDDAR|SECONDS/;
const BANNER_DROP = /WORN OFF|POWER-UP LOST|GUN BACK TO LEVEL|^SHIELD|^SQUASHED|^STUNNED|^FLATTENED|^OUCH|^KNOCKED OUT|^BROKE FREE|^CLANG|^BONK|^ONE MORE|COMBO!$|^OUT OF PASTA|^A+R+G+H|^ARMOUR CRACKED|^BLACK RIND SHATTERED|^GORED|^GRABBED|^STICKY|^STUCK IN THE GOOP|^STRING CHEESE|^YOU CAN'T STOMP|^SPARE /;   // (v3.95) status chatter, not shown
const PERF_OFF = /[?&]noauto/.test(location.search) || !!navigator.webdriver;   // (automated test browsers run slowly on purpose)
const HITBOX_DEBUG = /[?&]hitbox/.test(location.search);   // ?hitbox: draw every hitbox (see drawHitboxes)
function texShape(scene, key) {
  if (key in TEX_SHAPE) return TEX_SHAPE[key];
  let S = null;
  try {
    const fr = scene.textures.getFrame(key), w = fr.cutWidth, h = fr.cutHeight;
    const c = document.createElement('canvas'); c.width = w; c.height = h;
    const x = c.getContext('2d'); x.drawImage(fr.source.image, fr.cutX, fr.cutY, w, h, 0, 0, w, h);
    const D = x.getImageData(0, 0, w, h).data, xs = [], ys = [], ds = [];
    for (let y = 0; y < h; y++) for (let i = 0; i < w; i++) if (D[(y * w + i) * 4 + 3] >= 160) { xs.push(i + 0.5); ys.push(y + 0.5); ds.push(Math.hypot(i + 0.5 - w / 2, y + 0.5 - h / 2)); }
    if (xs.length > 4) {
      const q = (a, f) => a[Math.min(a.length - 1, Math.floor(a.length * f))];
      xs.sort((a, b) => a - b); ys.sort((a, b) => a - b); ds.sort((a, b) => a - b);
      S = { x0: q(xs, 0.05), x1: q(xs, 0.95), y0: q(ys, 0.05), y1: q(ys, 0.95), r90: q(ds, 0.9), w, h };
    }
  } catch (e) { S = null; }
  return (TEX_SHAPE[key] = S);
}

class Level1 extends Phaser.Scene {
  constructor() { super('level1'); }

  init(data) {
    this.autostart = !!(data && data.autostart); this.capeDone = false; this.cape = null;   // (capeintro.js: once per level start)
    this.warped = !!(data && data.warped);                       // arrived through a warp hole
    this.direct = !!(data && data.direct);
    this.fromPrime = !!(data && data.fromPrime);                 // (v2.79) arrived hanging off the Royal Saucer's ladder from Parmesan Prime                       // arrived from the level-select screen
    this.levelId = (data && data.level) || 1;
    this.cp = (data && data.cp) || null;                         // checkpoint to resume from after dying: { wave, score }
    this.deaths = (data && data.deaths) || 0;                    // deaths this attempt (counts against the level rank)
    this.runT0 = (data && data.runT) || 0;                       // time already spent before the last death
    this.def = LEVELS[this.levelId];
    R = this.def.radius || 420;
    this.waves = (Run.on ? Run.trimWaves(this.def.waves) : this.def.waves).concat([{ name: 'BOSS FIGHT!', spawns: [{ type: 'boss', t: 0.6 }] }]);
    this.camp = false; this.campCave = null; this.striker = null; this.toysOn = false; this.cvKO = false; this.cvLeaving = false; if (data && data.camp) this.campInit(data);
    this.training = null; if (data && data.training) this.trainInit(data);
    if (data && data.cavern) this.cavernInit(data);                          // (v3.41) the secret cavern under camp (cavern.js)     // (v3.16) the training ground (training.js)     // (v3.07) MOON CAMP: run mode's home (runhub.js)   // the boss (and its tune) lands just after the fill's crash
  }

  // ------------------------------------------------------------------ setup
  create() {
    if (typeof Sound !== 'undefined' && Sound.ahead) Sound.ahead(2);     // (v3.100) building a level holds the page up: keep the tune going through it
    makeTextures(this);
    makeLevelTextures(this); makeShopTextures(this);
    this.cameras.main.setBackgroundColor(this.def.bg);
    this.cameras.main.fadeIn(300, 0, 0, 0);
    this.skyG = this.add.graphics().setDepth(-1);

    this.t = 0;
    this.state = 'intro';           // intro | play | dead | won
    this.endT = 0;
    this.fpsT = 0;
    this.enemies = [];
    this.pBullets = [];
    this.eBullets = [];
    this.parts = []; this.acidPools = []; this.acidG = null; this.ppEsc = null; this.pp = null; this.ppWarnTxt = null; this.bossDown = false; this.cave = null; this.caveHole = null; this.caveG = null; this.caveFg = this.caveTxt = this.caveBessie = null; this.labFurn = null; this.roomTxt = this.roomBig = null; this.roomBigT = 0; this.labRT = this.labStamp = this.labEyes = this.labRock = this.labSign = this.labMoon = null; this.labLights = [];   // (v2.72: a retry starts clean)
    this.pickups = [];
    this.waveIdx = -1;
    this.queue = [];
    Tel.begin(this);                // (v2.69) the playtest recorder
    this.waveT = 0;
    this.clearT = 0;
    this.spawnSide = 1;
    this.ball = null;               // (v3.32) the camp's beach ball
    this.actors = [];               // decorative things placed in the world: Bessie, the rat-ship, falling debris
    this.rescue = null;
    this.nap = null;
    this.paused = false; this.time.paused = false; if (typeof Sound !== 'undefined' && Sound.pause) Sound.pause(false);
    this.skyImg = null; this.abduct = null; this.beamG = null;
    { const cam = this.cameras.main, sh = cam.shake.bind(cam); cam.shake = (...a) => Settings.shake ? sh(...a) : cam; }   // SCREEN SHAKE setting
    this.hitStop = 0; this.slowT = 0; this.kick = { x: 0, y: 0, vx: 0, vy: 0 }; this.punch = 0; this.lights = []; this.lightPool = []; this.hazeT = 0; this.warns = []; this.gpList = []; this.bossGear = false; this.bannerAt = undefined; this.mk = null; this.mkText = null; this.perf = null; this.perfNoHalo = false;
    this.score = 0; this.scoreShown = 0; this.waveTotal = 1;
    this.bonusHeart = false; this.burgerIcon = null;      // the scene object is reused, so reset everything that survives restarts
    this.strands = []; this.strandT = 2; this.chaser = null; this.sweeps = []; this.sweepT = 3; this.rocks = []; this.rockT = 2; this.lumps = []; this.erupt = null; this.eruptT = 9; this.bossLaser = null; this.hazG = null;
    this.buffFx = null; this.giantK = 1; this.slowRect = null; this.buffIcon = null; this.buffHead = null; this.stepT = 0; this.buffsSeen = []; this.waveBuff = -1;
    this.bashTipShown = false; this.chargeSpr = null; this.chargeG = null; this.macG = null; this.magG = null; this.bashTrail = null; this.blastFx = []; this.puddles = []; this.blastG = null; this.puddleG = null;
    this.popups = []; this.popPool = []; this.combo = 0; this.comboT = 0; this.maxCombo = 0; this.comboText = null; this.vign = null; this.beatT = 0;
    this.hurtCount = 0; this.wheelsGot = []; this.wheels = []; this.bossCard = null; this.oneUp = null; this.ko = null; this.koStars = null; this.goCam = null; this.goReady = false; this.leavingGO = false;
    if (!(this.registry.get('lives') > 0)) { this.registry.set('lives', CFG.startLives); this.registry.set('gunLv', {}); Shop.reset(this.registry); }   // a fresh game
    this.nextLife = (Math.floor(((this.cp && this.cp.score) || 0) / CFG.lifeEvery) + 1) * CFG.lifeEvery;
    this.gotPower = !!(this.cp && this.cp.power); this.shootG = null; this.jetOn = false; this.shotN = 0; this.glintT = 0; this.lastDt = 0.016;

    // distant stars
    // Parallax sky, all circling the planet centre at different speeds (k). Layers, far to near:
    //   milky-way dust band (slowest) -> faint far stars -> mid stars -> a few big twinkling near stars (fastest)
    this.bgStars = [];
    this.unw = 0; this.lastTheta = 0; this.camT = undefined; this.camV = 0; this.camLag = 0; this.lagU = undefined; this.lastLag = 0; this.fullCam = false; this.axHeld = false; this.axFlip = 1;      // unwrapped player angle, so the sky never jumps when theta wraps past 2*pi
    const dust = this.def.dust;
    for (let i = 0; i < (this.def.bgDecor === 'cosmic' ? 0 : 46); i++) {
      const a = rnd(-0.55, 0.55) + (Math.random() < 0.5 ? 0 : Math.PI);        // two opposite smears so one is always passing
      const s = this.add.image(0, 0, 'blob').setDepth(0).setTint(dust[i % dust.length]).setAlpha(Math.min(0.6, rnd(0.16, 0.32) * this.def.dustAlpha)).setScale(rnd(1.0, 2.4) * (this.levelId === 2 ? 1.5 : 1));
      this.bgStars.push({ s, a: a + 0.8, r: 0.25 + rnd(0, 0.5) + Math.sin(a * 2) * 0.1, k: 0.08, dust: true });
    }
    if (this.def.bgDecor === 'cosmic') {               // level 1: 16-bit parallax space, far -> near
      makeCosmicTextures(this);
      for (let i = 0; i < 5; i++) {                    // swirling nebulae (slowest)
        const s = this.add.image(0, 0, 'neb' + i).setDepth(0).setAlpha(0.9).setFlipX(i % 2 === 1);
        s.setScale(3);
        this.bgStars.push({ s, a: i * TAU / 5 + rnd(-0.3, 0.3), r: rnd(0.35, 0.95), k: rnd(0.035, 0.06), rv: rnd(0.01, 0.03) * (i % 2 ? 1 : -1) });
      }
      for (let i = 0; i < 4; i++) {                    // pixel spiral galaxies
        const s = this.add.image(0, 0, 'gal' + i).setDepth(0).setScale(i < 2 ? 3 : 2).setRotation(rnd(-0.5, 0.5));
        this.bgStars.push({ s, a: i * TAU / 4 + 0.7, r: rnd(0.3, 0.9), k: rnd(0.06, 0.09), rv: 0.05 * (i % 2 ? 1 : -1) });
      }
      for (let i = 0; i < 6; i++) {                    // glowing star clusters
        const s = this.add.image(0, 0, 'clu' + i).setDepth(0).setScale(2);
        this.bgStars.push({ s, a: i * TAU / 6 + 0.3, r: rnd(0.2, 0.95), k: rnd(0.1, 0.14), pulse: rnd(0, 6), bsc: 2 });
      }
      for (let i = 0; i < 2; i++) {                    // black holes
        const s = this.add.image(0, 0, 'px_bhole').setDepth(0).setScale(2);
        this.bgStars.push({ s, a: i * Math.PI + rnd(0.6, 1.4), r: rnd(0.45, 0.85), k: 0.12, rv: 0.25, pulse: rnd(0, 6), bsc: 2 });
      }
      for (let i = 0; i < 3; i++) {
        const s = this.add.image(0, 0, 'c_ringed').setDepth(0).setScale(rnd(0.5, 0.9)).setRotation(rnd(-0.4, 0.4)).setTint([0xffffff, 0x9fd8ff, 0xffb0e0][i]);
        this.bgStars.push({ s, a: i * TAU / 3 + 1, r: rnd(0.3, 0.8), k: rnd(0.16, 0.24) });
      }
    }
    for (let i = 0; i < 200; i++) {
      const s = this.add.image(0, 0, 'bgstar').setDepth(0).setAlpha(rnd(0.15, 0.45)).setScale(rnd(0.4, 0.8));
      this.bgStars.push({ s, a: rnd(0, TAU), r: rnd(0, 1), k: 0.15 });
    }
    for (let i = 0; i < 160; i++) {
      const s = this.add.image(0, 0, 'bgstar').setDepth(0).setAlpha(rnd(0.25, 0.9)).setScale(rnd(0.6, 1.4));
      this.bgStars.push({ s, a: rnd(0, TAU), r: rnd(0, 1), k: 0.35 });   // r = fraction of the way out from the planet
    }
    for (let i = 0; i < 26; i++) {
      const s = this.add.image(0, 0, 'bgstar').setDepth(0).setAlpha(1).setScale(rnd(1.6, 2.6));
      this.bgStars.push({ s, a: rnd(0, TAU), r: rnd(0, 1), k: 0.7, tw: rnd(0, 6) });
    }
    for (const b of this.bgStars) if (!b.dust && this.def.starTint !== 0xffffff) b.s.setTint(this.def.starTint);
    if (this.def.bgDecor === 'cosmic') {               // chunky coloured stars, nearer and faster, spinning and twinkling
      const scol = [0xffd23f, 0x5ce1ff, 0xff6ad5, 0x7dff8a, 0xffffff, 0xff9a3a];
      for (let i = 0; i < 34; i++) {
        const near = i < 12;
        const s = this.add.image(0, 0, 'px_star').setDepth(0).setTint(scol[i % scol.length]).setScale(near ? 3 : 2);
        this.bgStars.push({ s, a: rnd(0, TAU), r: rnd(0.05, 1), k: near ? rnd(0.75, 0.95) : rnd(0.4, 0.55), tws: rnd(0, 6), bsc: s.scale });
      }
      const deb = ['db_rock', 'db_rock', 'db_sat', 'db_bolt', 'db_rock', 'db_sat'];   // (no cheese chunks: they looked like the heart pickups)
      for (let i = 0; i < 12; i++) {                   // orbital debris tumbling past (nearest layer)
        const s = this.add.image(0, 0, deb[i % deb.length]).setDepth(0.4).setScale(2);
        this.bgStars.push({ s, a: rnd(0, TAU), r: rnd(0.02, 0.6), k: rnd(0.6, 1.1), rv: rnd(-1.6, 1.6) });
      }
      // the rat UFO beaming Bessie up: always hangs in the sky as a reminder of the goal
      this.abduct = {
        beam: this.add.image(0, 0, 'beam0').setOrigin(0.5, 0).setDepth(0.6).setScale(2).setAlpha(0),
        cow: this.add.image(0, 0, 'bessie').setDepth(0.62).setAlpha(0),

        ship: this.add.image(0, 0, 'ratship').setDepth(0.64).setAlpha(0),
        f: 0, ft: 0, a: 0
      };
      // (v3.101) no live glow shader on the beam (it cost two extra full GPU passes a frame): the beam is bright enough
    }
    if (this.def.bgDecor === 'dusk') this.duskDecor();   // (v3.142) the Moon Camp at sundown (runhub.js)
    else if (this.def.dn && this.dnSetup) this.dnSetup();   // (v3.177) a level with its own day and night
    if (this.def.nebula) {                              // big swirling pixel nebulae + four-point sparkle stars (level 2: turquoise)
      const NB = this.def.nebula;
      for (let i = 0; i < NB.n; i++) {
        const key = 'neb' + this.levelId + '_' + i; if (!this.textures.exists(key)) makeNebula(this, key, 900 + i * 41, NB.pal);
        const s = this.add.image(0, 0, key).setDepth(0).setAlpha(0.8).setScale(rnd(4.5, 5.5)).setFlipX(i % 2 === 1).setRotation(rnd(-0.6, 0.6));
        this.bgStars.push({ s, a: i * TAU / NB.n + rnd(-0.4, 0.4), r: rnd(0.12, 0.4), k: rnd(0.035, 0.06), rv: rnd(0.008, 0.02) * (i % 2 ? 1 : -1) });
      }
      for (let i = 0; i < 26; i++) {
        const near = i < 8, s = this.add.image(0, 0, 'px_star').setDepth(0).setTint(NB.sparkles[i % NB.sparkles.length]).setScale(near ? 3 : 2);
        this.bgStars.push({ s, a: rnd(0, TAU), r: rnd(0.05, 1), k: near ? rnd(0.6, 0.85) : rnd(0.3, 0.5), tws: rnd(0, 6), bsc: s.scale });
      }
    }
    if (this.def.bgDecor === 'motes') {                 // level 2: drifting glowing spores
      for (let i = 0; i < 40; i++) {
        const s = this.add.image(0, 0, 'spore').setDepth(0).setScale(rnd(0.4, 1.1)).setAlpha(0.5).setBlendMode(Phaser.BlendModes.ADD);
        this.bgStars.push({ s, a: rnd(0, TAU), r: rnd(0.05, 0.95), k: 0.22, tw: rnd(0, 6), ta: 0.6 });
      }
    } else if (this.def.bgDecor === 'haze') {           // level 5: a purple haze, drifting fog and glowing geometric anomalies
      makeBrieTextures(this);
      for (let i = 0; i < 8; i++) {
        const s = this.add.image(0, 0, 'fogbank' + (i % 2)).setDepth(0.3).setScale(rnd(3, 5)).setAlpha(rnd(0.12, 0.22)).setTint(0xb8a0f0).setFlipX(i % 2 === 1);
        this.bgStars.push({ s, a: i * TAU / 8 + rnd(-0.3, 0.3), r: rnd(0.05, 0.8), k: rnd(0.05, 0.12) });
      }
      for (let i = 0; i < 34; i++) {
        const s = this.add.image(0, 0, ['tri_p', 'tri_c', 'tri_k'][i % 3]).setDepth(0.35).setScale(rnd(0.4, 1.3)).setRotation(rnd(0, TAU)).setBlendMode(Phaser.BlendModes.ADD);
        this.bgStars.push({ s, a: rnd(0, TAU), r: rnd(0.05, 1), k: rnd(0.15, 0.5), rv: rnd(-0.4, 0.4), tw: rnd(0, 6), ta: rnd(0.4, 0.9) });
      }
    } else if (this.def.bgDecor === 'oven') {           // level 4: inside a cosmic oven - greasy black smoke drifting in layers,
      makeOvenTextures(this);                            // glowing embers rising, and the rat UFO with Bessie far off in the smoke
      for (let i = 0; i < 12; i++) {
        const s = this.add.image(0, 0, 'smokecloud' + (i % 3)).setDepth(0.3 + (i % 3) * 0.02).setScale(rnd(2.5, 4.5)).setAlpha(rnd(0.35, 0.65)).setFlipX(i % 2 === 1);
        this.bgStars.push({ s, a: i * TAU / 12 + rnd(-0.2, 0.2), r: rnd(0.05, 0.85), k: [0.06, 0.12, 0.2][i % 3], rv: rnd(-0.01, 0.01) });
      }
      const ufo = this.add.image(0, 0, 'ratship').setDepth(0.25).setScale(0.45).setAlpha(0.75).setTint(0xffb08a);
      const ubeam = this.add.image(0, 0, 'beam0').setDepth(0.24).setOrigin(0.5, 0).setScale(0.3, 0.32).setAlpha(0.6);
      const ucow = this.add.image(0, 0, 'bessie').setDepth(0.25).setScale(0.16).setAlpha(0.8);
      this.bgUfo = { ufo, ubeam, ucow };
      this.bgStars.push({ s: ufo, a: 2.4, r: 0.55, k: 0.16, radial: true });
      this.embers = this.add.particles(0, 0, 'spark', { x: { min: 0, max: this.scale.width }, y: this.scale.height + 10, lifespan: 4500, speedY: { min: -60, max: -20 }, speedX: { min: -14, max: 14 }, scale: { start: 0.9, end: 0.2 },
        alpha: { start: 1, end: 0 }, tint: [0xff8a2a, 0xffd23f, 0xff4a1a], blendMode: 'ADD', frequency: 70 }).setDepth(0.45).setScrollFactor(0);
    } else if (this.def.bgDecor === 'factory') {        // level 3: the cheese factory. Rusty cogs turning in the dark, meshing in pairs,
      makeFactoryTextures(this);                         // (the Mega-Mandoline itself lurks overhead: mandoline.js)
      const cogs = [['cog_big', 2.6, 0x8a5a3a, 0.55, 0.12], ['cog_mid', 2.4, 0x6a7488, 0.6, 0.13], ['cog_big', 3.2, 0x5a3a2a, 0.4, 0.08], ['cog_small', 2.6, 0x9a6a3a, 0.7, 0.16],
                    ['cog_mid', 3, 0x4a5262, 0.45, 0.1], ['cog_big', 2.2, 0x7a4a2a, 0.6, 0.14], ['cog_small', 2.4, 0x6a7488, 0.65, 0.15], ['cog_mid', 2.8, 0x8a5a3a, 0.5, 0.11]];
      cogs.forEach(([k, sc, tint, al, kk], i) => {
        const s = this.add.image(0, 0, k).setDepth(0.2).setScale(sc).setTint(tint).setAlpha(Math.min(0.85, al + 0.15)), a = i * TAU / cogs.length + rnd(-0.2, 0.2), r = rnd(0.06, 0.4);
        const spin = (k === 'cog_small' ? 0.5 : k === 'cog_mid' ? 0.3 : 0.18) * (i % 2 ? 1 : -1);
        this.bgStars.push({ s, a, r, k: kk, rv: spin });
        if (k === 'cog_big') {                           // a little partner cog meshing with it, turning the other way
          const s2 = this.add.image(0, 0, 'cog_small').setDepth(0.21).setScale(sc * 0.9).setTint(tint).setAlpha(al);
          this.bgStars.push({ s: s2, a: a + 0.13, r: r + 0.05, k: kk, rv: -spin * 2.4 });
        }
      });
    } else if (this.def.bgDecor === 'gears') {          // level 3: huge slow gears in the haze
      for (let i = 0; i < 9; i++) {
        const s = this.add.image(0, 0, 'gear').setDepth(0).setTint(i % 2 ? 0x7a3a1c : 0x4a4f5a).setAlpha(rnd(0.16, 0.3)).setScale(rnd(0.7, 2.0));
        this.bgStars.push({ s, a: rnd(0, TAU), r: rnd(0.1, 0.95), k: 0.1, rv: rnd(0.08, 0.3) * (i % 2 ? 1 : -1) });
      }
    }
    this.shoot = null; this.shootCd = rnd(3, 6);

    this.planetG = this.add.graphics().setDepth(1);

    // surface decoration: pits on the surface line and cheese holes inside the planet
    this.decor = [];
    this.planetImg = null;
    if (this.def.surface) {                              // pixel-art planet surface (rotates with the world) + fixed shading
      // (v3.79) PIXEL SIZE: the planet used to be drawn at half resolution (each of its pixels twice the size of a sprite's);
      // planets up to 620 across now get a full-resolution copy for play, so the ground's pixels match everyone's on it.
      // (The half-size one is still made at boot for the maps.) The special planets draw their own way and keep theirs.
      const sf = this.def.surface, hd = R <= PIX_HD_R && !sf.grater && !sf.fountain && !sf.parm;
      this.pixRes = hd ? 2 : 1;
      // (the full-resolution layers are big: only keep the current planet's)
      for (const k of Object.keys(this.textures.list)) { const m = /^(?:surfhd|shadehd)([\d.]+)$/.exec(k) || /^d(?:shade|rim|ridge|crack|orn|fg)([\d.]+)hd/.exec(k); if (m && m[1] !== String(this.camp ? 77 : this.levelId)) this.textures.remove(k); }
      const lid = this.camp ? 77 : this.levelId;   // (v3.142) the camp has its own look: its own textures (77)
      const key = (hd ? 'surfhd' : 'surf') + lid;
      makePlanetTexture(this, key, R * this.pixRes, sf.pal, sf.seed, Object.assign({}, sf, { res: this.pixRes }));
      makePlanetShade(this, (hd ? 'shadehd' : 'shade') + lid, R * this.pixRes, sf.rimLight, sf.dark);
      this.planetImg = this.add.image(0, 0, key).setDepth(1.05);
      this.planetShade = this.add.image(0, 0, (hd ? 'shadehd' : 'shade') + lid).setDepth(1.1);
      this.rimG = this.add.graphics().setDepth(1.12);
    }
    this.fx = null; this.toon = null;
    this.depthFx = null; this.depthInit();               // neo-retro depth: sphere shading, parallax hills, foreground rocks (depth.js)
    if (!this.def.surface && !this.def.saucer) for (let i = 0; i < 28; i++) {
      const spr = this.add.image(0, 0, 'crater').setDepth(2).setTint(this.def.decorTint).setAlpha(this.def.decorAlpha);
      spr.bsx = rnd(0.6, 1.5); spr.bsy = rnd(0.8, 1.3); spr.pixSnap = true;
      this.decor.push({ spr, theta: rnd(0, TAU), h: -8 });
    }
    if (!this.def.surface && !this.def.saucer) for (let i = 0; i < 60; i++) {
      const spr = this.add.image(0, 0, 'hole').setDepth(2).setTint(this.def.decorTint).setAlpha(rnd(0.5, 1) * this.def.decorAlpha);
      spr.bsx = spr.bsy = rnd(0.5, 2.2); spr.pixSnap = true;
      this.decor.push({ spr, theta: rnd(0, TAU), h: -rnd(30, 170) });
    }

    // bubbling lava craters (level 1): glowing pools that spit droplets now and then
    this.lavas = [];
    for (let i = 0; i < (this.def.lava || 0); i++) {
      const theta = i * TAU / this.def.lava + rnd(0.1, 0.5);
      const glow = this.add.image(0, 0, 'lava_glow').setDepth(2).setBlendMode(Phaser.BlendModes.ADD);
      const pool = this.add.image(0, 0, 'lava_pool').setDepth(2.2);
      const bub = this.add.image(0, 0, 'lava_drop').setDepth(2.3);
      pool.bsx = glow.bsx = rnd(0.8, 1.4); pool.bsy = glow.bsy = rnd(0.9, 1.3);
      this.lavas.push({ theta, h: -rnd(22, 190), pool, glow, bub, bt: rnd(0, 1), bx: 0, ph: rnd(0, 6) });
      bakedGlow(pool, 0xff7a1a, 3, 6);   // set into the planet at random depths
    }

    // fondue geysers (level 1): idle -> warn (vent glows, bubbles, rumble) -> erupt (column of molten cheese that hurts)
    this.geysers = [];
    const gd = this.def.geysers;
    if (gd) for (let i = 0; i < gd.n; i++) {
      const theta = wrap(0.45 + i * (TAU - 0.9) / gd.n + rnd(0, 0.15));          // none right where Chris starts
      const glow = this.add.image(0, 0, gd.float ? 'halo' : 'lava_glow').setDepth(2.5).setBlendMode(Phaser.BlendModes.ADD).setAlpha(0);
      if (gd.float) glow.setTint(0xc8e0ff);                     // steam vents: a cool white glow, not molten orange
      const vent = this.add.image(0, 0, gd.vent || 'geyser_vent').setOrigin(0.5, 0.75).setDepth(2.6);
      glow.bsx = gd.float ? 0.6 : 1.3; glow.bsy = gd.float ? 1.2 : 2;
      this.geysers.push({ theta, glow, vent, st: 'idle', cd: rnd(1.5, gd.idle[1]), emitT: 0, fx: null });   // (v3.88: no shader glow on the vents - each one cost the GPU extra passes every frame; the light map and halos light them)
    }

    // ledges you can hop onto, plus scenery props standing on the surface (some behind Chris, some in front)
    // L2: green quicksand goop pools (drawn IN FRONT of Chris, so he visibly sinks into them)
    this.goops = (this.def.goop || []).map(g => {
      const spr = this.add.image(0, 0, this.def.goopTex || 'goop').setOrigin(0.5, this.def.goopMode === 'string' ? 0.14 : 0.12).setDepth(7.6).setVisible(false);   // (old flat sprite: the pool is drawn along the curve now, drawGoop)
      let halo = null;
      if (Settings.lights) { halo = this.add.image(0, 0, 'halo').setDepth(2.4).setTint(this.def.goopGlow || 0xb05aff).setBlendMode(Phaser.BlendModes.ADD).setAlpha(0.35); halo.bsx = (2 * g.half * R) / 128 * 1.6; halo.bsy = 0.7; }
      spr.bsx = (2 * g.half * R) / 64 * 1.1; spr.bsy = 1.7;
      return Object.assign({}, g, { spr, halo, bubT: rnd(0, 1), rip: [], inside: new Set() });
    });
    this.goopG = this.goops.length ? this.add.graphics().setDepth(7.6) : null;
    this.goopGl = this.goops.length ? this.add.graphics().setDepth(7.59).setBlendMode(Phaser.BlendModes.ADD) : null;   // its light on the ground round it
    // L6: bottomless pits / speed-bump craters (drawn in front, flush with the ground) and razor tortilla chips
    this.craters = (this.def.craters || []).map(c => Object.assign({}, c)); this.crG = null;   // drawn along the planet's curve (drawCraters)
    this.chips = (this.def.chips || []).map(theta => { const spr = this.add.image(0, 0, 'nacho').setOrigin(0.5, 1).setDepth(5.2); spr.bsx = spr.bsy = 1.3; return { theta, hp: 4, alive: true, regrow: 0, spr, flash: 0 }; });
    this.pinT = 0; this.gravMul = 1;
    if (this.def.ocean) this.armadaInit();              // L7: the ocean (armada.js)
    if (this.def.saucer) this.saucerInit();             // L10: the Royal Saucer's deck (saucer.js)
    if (this.fromPrime) this.time.delayedCall(1400, () => this.banner('HANGING ON BY A RUNG...\nTIME TO GET BESSIE BACK!'));
    if (this.def.gorge) this.gorgeInit();               // L6: snappers in the salsa pits, rind shards (gorge.js)
    if (this.def.parm) this.parmInit();                 // L9: the Royal Rasp, crumbling ground, grenades (parmesan.js)
    this.specLights = []; this.fogFg = [];
    if (this.def.bgDecor === 'haze' && Settings.lights) {   // eerie coloured light from the anomalies, sweeping slowly over the pale ground
      for (let i = 0; i < 7; i++) { const hl = this.add.image(0, 0, 'halo').setDepth(2.45).setTint([0xd070ff, 0x5ce1ff, 0xff7ad8][i % 3]).setBlendMode(Phaser.BlendModes.ADD); hl.bsx = rnd(1.6, 2.6); hl.bsy = hl.bsx * 0.45; this.specLights.push({ spr: hl, theta: i * TAU / 7, v: rnd(-0.05, 0.05), ph: rnd(0, 6) }); }
    }
    if (this.def.bgDecor === 'haze') {                   // fog banks that drift IN FRONT of everything, sometimes hiding what's coming
      for (let i = 0; i < 6; i++) { const f = this.add.image(0, 0, 'fogbank' + (i % 2)).setDepth(8.6).setTint(0xe8dcff); f.bsx = rnd(2.2, 3.4); f.bsy = f.bsx * 0.8; this.fogFg.push({ spr: f, theta: i * TAU / 6 + rnd(0, 0.5), h: rnd(10, 130), v: rnd(0.025, 0.06) * (i % 2 ? 1 : -1), ph: rnd(0, 6) }); }
    }
    this.goopTip = false; this.blocks = []; this.dynLedges = []; this.strG = null; this.bgUfo = null; this.embers = null; this.clawT = undefined; this.mando = null; this.potTip = false; this.mm = null; this.mz = null; this.fd = null; this.stickyTip = false; this.eruptTip = false; this.crownTip = false; this.baronDazeTip = false; this.facG = null; this.slimeTip = false; this.frogNextLash = 0; this.frogLow = false; this.tongueG = null;
    this.ledgeSprs = [];
    makePlatformTextures(this); makeRoadmapTextures(this); makePowerupTextures(this);
    (this.def.ledges || []).forEach((L, i) => {
      const types = this.def.ledgeTypes, type = L.type || (types ? types[i % types.length] : null), T = type && PLATFORMS[type];
      if (!T) {                                                      // old-style slab (fallback)
        const spr = this.add.image(0, 0, this.def.ledgeTex || 'ledge1').setOrigin(0.5, 0.1).setDepth(3);
        spr.bsx = (L.half * 2 * R) / 72; spr.bsy = 1;
        this.ledgeSprs.push({ spr, L, extras: [] }); return;
      }
      const tex = this.textures.get(T.key).getSourceImage ? this.textures.getFrame(T.key) : null, th = tex ? tex.cutHeight : 30;
      const spr = this.add.image(0, 0, T.key).setOrigin(0.5, T.top / th).setDepth(3);
      spr.bsx = spr.bsy = (L.half * 2 * R) / 124;                    // scaled evenly to the ledge's width
      const q = { spr, L, type, extras: [], t: rnd(0, 6), f: 0, ft: 0 };
      const ex = (key, dx, dy, depth, add) => { const im = this.add.image(0, 0, key).setDepth(depth); if (add) im.setBlendMode(Phaser.BlendModes.ADD); q.extras.push({ im, dx, dy }); return im; };
      if (type === 'energy') { q.glow = ex('pxglow', 0, 5, 2.95, true).setTint(0x5ce1ff); q.glow.bsx = 2.4; q.glow.bsy = 0.5; }
      if (type === 'girder') { ex('pl_siren', 26, -5, 3.05); q.beacon = ex('pxglow', 26, -6, 3.06, true).setTint(0xff3030); q.beacon.bsx = q.beacon.bsy = 0.5; }
      if (type === 'crystal') { q.sparks = [ex('spark', -56, -8, 3.06, true), ex('spark', 56, -8, 3.06, true), ex('spark', -48, -12, 3.06, true)]; q.glow = ex('pxglow', 0, 6, 2.95, true).setTint(0xb060f0); q.glow.bsx = 2.2; q.glow.bsy = 0.7; }
      if (type === 'panini') { q.glow = ex('pxglow', 0, 4, 2.95, true).setTint(0xffb040); q.glow.bsx = 2.2; q.glow.bsy = 0.45; q.dripT = rnd(0.2, 1); }
      this.ledgeSprs.push(q);
    });
    if (this.def.fondue) this.fdInit();                   // L5.5: resets the soggy croutons too (fondue.js)
    this.ic = null; if (this.def.ice && this.iceInit) this.iceInit();   // (v3.226) the Frozen Feta Fjords (ice.js)
    this.props = []; if (this.propLifeReset) this.propLifeReset();
    for (const pr of (this.def.props || [])) {
      for (let i = 0; i < (pr.at ? pr.at.length : pr.n); i++) {
        const spot = pr.at ? pr.at[i] : null;                         // hand-placed: [theta, scale, flipX]
        const spr = this.add.image(0, 0, pr.tex).setOrigin(0.5, 1).setDepth(pr.depth || (pr.fg ? 8.2 : 2.5));
        const cd = spr.texture.customData; if (pr.oy || (cd && cd.oy)) spr.setOrigin(0.5, pr.oy || cd.oy);   // feet below the base row (mozz.js mountains)
        if (pr.tint) spr.setTint(pr.tint);
        if (pr.alpha) spr.setAlpha(pr.alpha);
        spr.bsx = spr.bsy = (spot ? spot[1] : rnd(pr.sc[0], pr.sc[1])) * 1.35; spr.pixSnap = true;
        if (spot ? spot[2] : Math.random() < 0.5) spr.setFlipX(true);
        let halo = null;
        if (pr.glow && Settings.lights) {                // a soft pulsing glow behind it (bioluminescent mushrooms, crystals)
          halo = this.add.image(0, 0, 'halo').setDepth((pr.depth || (pr.fg ? 8.2 : 2.5)) - 0.01).setTint(pr.glow).setBlendMode(Phaser.BlendModes.ADD);
          halo.bsx = halo.bsy = spr.bsx * (spr.width / 128) * 2.6; halo.baseA = pr.glowA || 0.75; halo.blink = pr.blink || 0; halo.blinkOff = pr.blinkOff || 0;
        }
        this.props.push({ spr, halo, theta: spot ? spot[0] : wrap((i + rnd(0.1, 0.9)) * TAU / pr.n), h: pr.h !== undefined ? pr.h : (pr.fg ? -4 : -2), sway: pr.sway ? rnd(0, 6) : -1, ph: rnd(0, 6) });
      }
    }

    // level hazards: gravity spore clouds (level 2) and the moving grater floor (level 3)
    this.zoneSprs = [];
    // SECRET WARP: a dull black hole in the sky + floating junk to smash (see LEVELS[n].warp)
    this.warp = null; this.relics = []; this.warpK = 1;
    const wd = !Run.on && this.def.warp;        // (v3.05: no secret warps on a run)
    if (wd) {
      makeWarpTextures(this);
      const glow = this.add.image(0, 0, 'pxglow').setDepth(0.29).setBlendMode(Phaser.BlendModes.ADD).setAlpha(0).setTint(0xa040ff);
      const tri = wd.style === 'triangle';                          // L3: the Brie-muda Triangle (lanterns + a triangular rift)
      const hole = this.add.image(0, 0, tri ? 'w_tri' : 'px_bhole').setDepth(0.3).setTint(0x6a6268).setAlpha(0.6);
      if (wd.afterBoss) { hole.setVisible(false); glow.setVisible(false); }       // (L3: nothing to see until the churn is smashed)
      this.warp = { def: wd, theta: wd.theta, h: wd.h, hole, glow, stage: 0, size: 0.8, tgt: 0.8, pulse: 0, spin: 0, open: false, entering: false, t: 0 };
      for (const r of wd.relics) {
        const spr = this.add.image(0, 0, tri ? 'w_lantern' : 'w_relic').setDepth(2.9);
        if (tri) spr.bsx = spr.bsy = 1.7;
        const light = this.add.image(0, 0, 'spark').setDepth(2.95).setBlendMode(Phaser.BlendModes.ADD).setTint(tri ? 0xb06aff : 0xff3030);
        this.relics.push({ theta: r.theta, h: r.h, hp: 6, r: 16, spr, light, ph: rnd(0, 6), flash: 0 });
      }
    }

    for (const z of (this.def.zones || [])) {
      const col = z.mult < 1 ? 0x6dff9a : 0xb06aff;
      for (let i = 0; i < 9; i++) {
        const spr = this.add.image(0, 0, 'pxglow').setDepth(5.5).setTint(col).setAlpha(0.28).setBlendMode(Phaser.BlendModes.ADD);
        spr.bsx = spr.bsy = rnd(1.2, 2.4);
        this.zoneSprs.push({ spr, theta: z.theta + rnd(-z.half, z.half) * 0.9, h: rnd(10, 150), ph: rnd(0, 6) });
      }
    }
    this.convPhase = 0; this.bladeT = 0;

    this.augerPhase = 0;
    this.netRigs = new Map(); this.netTxt = null; this.netToast = null;        // other players (multiplayer, src/net.js)
    this.rig = new ChrisRig(this); this.bootLv = Shop.get(this.registry).boots || 0; this.magOwned = !!Shop.get(this.registry).magnet; this.rig.setArmour(Shop.get(this.registry).armHp > 0, Shop.get(this.registry).armMk);
    this.fxInit();                                        // neo-retro lighting (fx.js)
    { let wi = 0; try { wi = +(localStorage.getItem('lc_weapon') || 0); } catch (e) { /* ignore */ }
      if (!WEAPONS[wi] || !weaponUnlocked(WEAPONS[wi], this.levelId)) wi = 0;
      this.weaponIdx = wi; this.weapon = WEAPONS[wi]; this.rig.setWeapon(this.weapon); }        // the animated chef-astronaut (src/chris.js); P.spr below is just an invisible anchor
    this.pl = {
      theta: 0, h: 0, vh: 0, vx: 0, facing: 1,
      hp: this.maxHp, invuln: 0, fireCd: 0, ammo: 1, ammoHold: 0, overheat: false, bashT: 0, bashCd: 0, bashA: 0, bashX: 0, bashY: 0, bashSpin: 0, bashLean: 0, charge: 0, charging: false, beamReach: 1, power: 0, fuel: 1, jetArmed: false, thrusting: false,
      spr: this.add.image(0, 0, 'blank').setOrigin(0.5, 1).setDepth(7)
    };

    // particle emitters (screen space; positions come from screenPos())
    this.fxJet = this.add.particles(0, 0, 'flame', { lifespan: { min: 160, max: 340 }, speedY: { min: 140, max: 280 }, speedX: { min: -45, max: 45 }, scale: { start: 1.4, end: 0 }, alpha: { start: 0.95, end: 0 }, blendMode: 'ADD', emitting: false }).setDepth(6);
    this.fxBang = this.add.particles(0, 0, 'spark', { lifespan: { min: 300, max: 750 }, speed: { min: 60, max: 300 }, angle: { min: 0, max: 360 }, scale: { start: 1.5, end: 0 }, alpha: { start: 1, end: 0 }, gravityY: 260, color: [0xfff3a0, 0xff9a2a, 0x8a2a10], colorEase: 'quad.out', blendMode: 'ADD', emitting: false }).setDepth(9);
    { // (v3.88) redraw this level's enemies' frames finer now, a couple a frame (drawFrame), not the moment each one first appears
      const Q = this.densQ = [], seen = new Set(), add = (k, f) => { if (k && !seen.has(k) && !TEX_DENS[k]) { seen.add(k); Q.push([k, f]); } };
      for (const w of (this.def.waves || [])) for (const sp of (w.spawns || [])) { const st = ENEMY[sp.type], k = st && (st.k || 1.22); if (st && k >= DENS_K) { add(st.tex, k); for (const fr of (st.frames || [])) add(fr, k); for (const fr of (st.allFrames || [])) add(fr, k); } }
      const bd = this.def.boss && BOSS_DENS[this.def.boss.tex]; if (bd) add(this.def.boss.tex, bd); }
    this.pxInit();                                        // (v3.81) the pixel look trial (pixellook.js): after fxBang, which it restyles
    // (v3.115) heat haze: little stepped pixel glows that dim in three hard steps (was a soft blob fading out)
    this.fxHaze = this.add.particles(0, 0, 'pxglow', { lifespan: { min: 1100, max: 1700 }, speedY: { min: -40, max: -18 }, speedX: { min: -10, max: 10 }, scale: { start: 0.14, end: 0.36 }, alpha: { onEmit: () => 0.34, onUpdate: (p, k, t) => t < 0.4 ? 0.34 : t < 0.7 ? 0.22 : t < 0.9 ? 0.12 : 0 }, tint: [0xff9a2a, 0xffc04a], blendMode: 'ADD', emitting: false }).setDepth(2.9);
    this.fxNoodle = this.add.particles(0, 0, 'spark', { lifespan: { min: 300, max: 650 }, speedX: { min: -30, max: 30 }, speedY: { min: 10, max: 60 }, gravityY: 500, scale: { start: 1.3, end: 0.4 }, tint: [0xffd23f, 0xffb52a, 0xffe27a], emitting: false }).setDepth(8);
    this.fxRatJet = this.add.particles(0, 0, 'flame', { lifespan: { min: 220, max: 420 }, speedY: { min: 30, max: 80 }, speedX: { min: -14, max: 14 }, scale: { start: 0.8, end: 0 }, alpha: { start: 0.8, end: 0 }, blendMode: 'ADD', emitting: false }).setDepth(4.8);
    this.fxGlint = this.add.particles(0, 0, 'spark', { lifespan: { min: 350, max: 700 }, speed: { min: 5, max: 40 }, scale: { start: 1.2, end: 0 }, alpha: { start: 1, end: 0 }, tint: 0xfff3a0, blendMode: 'ADD', emitting: false }).setDepth(9);
    this.buildHud();
    this.buildControls();
    this.buildOverlay();

    this.keys = this.input.keyboard
      ? this.input.keyboard.addKeys({ left: 'LEFT', right: 'RIGHT', a: 'A', d: 'D', up: 'UP', w: 'W', space: 'SPACE', z: 'Z', x: 'X', down: 'DOWN', s: 'S', f: 'F', v: 'V', shift: 'SHIFT', j: 'J', k: 'K' })
      : null;

    if (this.wantFs === undefined) this.wantFs = false;
    this.coarse = !!(window.matchMedia && window.matchMedia('(pointer: coarse)').matches);

    // on-screen buttons only on touch devices (a PC uses keyboard / controller); they appear if a touch ever happens
    this.touchUI = (navigator.maxTouchPoints || 0) > 0 || ('ontouchstart' in window);
    if (this.input.keyboard) ['Q', 'C', 'E'].forEach(k => this.input.keyboard.on('keydown-' + k, () => { if (!this.paused && (this.state === 'play' || this.state === 'rescue')) this.switchWeapon(k === 'Q' ? -1 : 1); }));
    if (this.input.keyboard) ['ONE', 'TWO', 'THREE'].forEach((k, i) => this.input.keyboard.on('keydown-' + k, () => { if (!this.paused && (this.state === 'play' || this.state === 'rescue')) this.pickWeapon(i); }));
    if (this.input.keyboard) ['P', 'ESC'].forEach(k => this.input.keyboard.on('keydown-' + k, () => { if (this.state === 'play' || this.state === 'rescue' || this.paused) this.togglePause(); }));
    this.input.on('pointerdown', p => {
      if (p.wasTouch) this.touchUI = true;
      if (this.paused || Board.open) return;            // taps go to the pause menu / the high-score box
      if (p.x > this.W - 74 && p.y > 92 && p.y < 118 && (this.state === 'play' || this.state === 'rescue')) { this.togglePause(); return; }   // PAUSE button
      if (p.x >= 232 && p.x <= 300 && p.y >= 36 && p.y <= 86 && (this.state === 'play' || this.state === 'rescue')) { this.switchWeapon(1); return; }   // tap the weapon box to swap
      if (p.x > this.W - 74 && p.y > 70 && p.y <= 92) { this.leaveTo('select'); return; }   // MENU button
      if (this.state === 'intro' || this.state === 'dead' || this.state === 'won') this.wantFs = true;
      if (this.state === 'capeup') { if (this.cape && this.cape.t > 0.25) this.cape.skip = true; }
      else if (this.state === 'intro') this.startGame();
      else if (this.state === 'dead' && this.t - this.endT > 0.5) this.retry();
      else if (this.state === 'won' && this.t - this.endT > 0.8) this.wonNext();
      else if (this.state === 'gameover' && this.goReady) this.leaveGameOver();
    });
    // controller: A/Start = start / retry / continue, View (back) = level menu
    const padOff = Pad.on(b => {
      if (Board.open) return;                           // the high-score box has the controller
      if (b === 'back') { this.leaveTo('select'); return; }
      if (b === 'start' && (this.state === 'play' || this.state === 'rescue' || this.paused)) { this.togglePause(); return; }
      if (this.paused) return;                          // the pause menu handles its own buttons
      if (b === 'rb' && this.state === 'play') { this.ctReq = true; return; }   // (v3.28) CHEESE TIME on RB (X fires)
      if (b === 'y' && (this.state === 'play' || this.state === 'rescue')) { this.switchWeapon(1); return; }
      if (b !== 'a' && b !== 'start') return;
      if (this.state === 'capeup') { if (this.cape && this.cape.t > 0.25) this.cape.skip = true; }
      else if (this.state === 'intro') this.startGame();
      else if (this.state === 'dead' && this.t - this.endT > 0.5) this.retry();
      else if (this.state === 'won' && this.t - this.endT > 0.8) this.wonNext();
      else if (this.state === 'gameover' && this.goReady) this.leaveGameOver();
    });
    this.events.once('shutdown', padOff);
    this.events.once('shutdown', () => Board.close(true));
    // cheat mode: H / phone shake gives a heart
    const cheatOff = Cheat.on_(type => {
      if (type === 'mode') { this.cheatText.setVisible(Cheat.on); return; }
      if (type !== 'heart' || !Cheat.on || (this.state !== 'play' && this.state !== 'rescue')) return;
      const P = this.pl;
      if (P.hp < this.maxHp) { P.hp = Math.min(this.maxHp, P.hp + 1); this.updateHearts(); this.banner('+1 HEART'); }
      Sound.sfx('pickup'); buzz(25);
      this.burst(P.theta, P.h + 30, 'spark', 8, 0.6);
    });
    this.events.once('shutdown', cheatOff);
    // Fullscreen needs a real tap *release* (user activation), so ask for it on pointerup.
    this.input.on('pointerup', p => {
      if (this.wantFs) { this.wantFs = false; this.enterFullscreen(); }
      // touch: a quick tap on the left (MOVE) side = jump
      if (p.wasTouch && this.state === 'play' && !this.paused && p.downX < this.W * 0.45 && p.downY >= this.H * 0.28
        && p.upTime - p.downTime < 230 && Math.hypot(p.upX - p.downX, p.upY - p.downY) < 16) this.tapJumpT = 0.2;   // held ~0.2s = a full-height hop
    });
    // PC: mouse aims, left click fires, right click bashes, wheel swaps (switches on as soon as a real mouse moves)
    this.mouseAim = false; this.tapJumpT = 0; this.wheelCd = 0;
    if (this.input.mouse) this.input.mouse.disableContextMenu();
    this.input.on('pointermove', p => { if (!p.wasTouch && p === this.input.manager.mousePointer) this.mouseAim = true; });
    this.input.on('pointerdown', p => {
      if (p.wasTouch) this.mouseAim = false;
      const Bb = this.btn && this.btn.bash;                // touch BASH button reacts on the press, so even a flick of a tap counts
      if (p.wasTouch && Bb && this.touchUI && Math.hypot(p.x - Bb.x, p.y - Bb.y) < Bb.r * 1.05) this.bashReq = true;
      const Sb = this.btn && this.btn.slow;
      if (p.wasTouch && Sb && this.touchUI && Shop.get(this.registry).slowmo > 0 && Math.hypot(p.x - Sb.x, p.y - Sb.y) < Sb.r * 1.1) this.ctReq = true;
    });
    this.input.on('wheel', (p, objs, dx, dy) => {
      if (this.state !== 'play' || this.paused || this.time.now < this.wheelCd || !dy) return;
      this.wheelCd = this.time.now + 160; this.switchWeapon(dy > 0 ? 1 : -1);
    });
    this.events.once('shutdown', () => { if (this.game.canvas) this.game.canvas.style.cursor = ''; });

    const lockLandscape = () => {
      try { if (screen.orientation && screen.orientation.lock) screen.orientation.lock('landscape').catch(() => {}); } catch (e) { /* not supported */ }
    };
    this.scale.on('enterfullscreen', lockLandscape);
    this.scale.on('resize', this.layout, this);
    this.events.once('shutdown', () => {
      this.scale.off('resize', this.layout, this);
      this.scale.off('enterfullscreen', lockLandscape);
    });

    this.layout();
    this.updateHearts();
    this.styleInit();                          // (v3.16) the style meter (style.js)
    this.ctInit();                             // (v3.24) CHEESE TIME slow-mo from SLOW-MO CHEESE (cheesetime.js)
    if (this.autostart || this.direct) {
      this.startGame();                       // retry after dying / picked from the level select: straight in
    } else {
      this.showOverlay(
        'LEVEL ' + this.levelId,
        this.def.name + '\n\n' + ({
          touch: 'LEFT: drag to run, tap or push up to jump,\nhold up to fly   RIGHT: drag to aim + fire   BASH button',
          pad: 'L-stick run  R-stick aim + fire  A jump (hold = jet)\nRT fire (pressure!)  B bash  LT jetpack  Y swap',
          kb: 'A/D run  SPACE jump (hold = jet)  SHIFT jetpack\nMOUSE aim  CLICK fire  RIGHT-CLICK bash  Q/E/WHEEL swap'
        }[inputDevice()]) + '\nAll controls: PAUSE > CONTROLS\n\nTap to start'
      );
    }
  }

  layout() {
    const W = this.scale.width, H = this.scale.height;
    this.W = W; this.H = H;
    this.landscape = W > H * 1.1;
    this.zoom = Math.min(1, H / 470);          // short (landscape) screens zoom the world out so the boss still fits
    const z = this.zoom, Rz = R * z;
    this.cx = W / 2;
    this.groundY = H * (this.landscape ? 0.70 : 0.58) * (this.def.viewY || 1);   // where the player stands on screen (an ocean world sits lower: room above for the water and the ships)
    this.cy = this.groundY + Rz + (this.camSlide || 0);    // planet centre (camSlide: easing the view down/up a cave ring)
    // how far round the planet (radians) you can see before things drop off-screen
    const byX = Math.asin(Math.min(1, (W / 2) / Rz));
    const byY = Math.acos(Math.max(-1, Math.min(1, (this.cy - H) / Rz)));
    this.visHalf = Math.min(byX, byY);
    this.visArc = R * this.visHalf;
    this.maxStarR = Math.hypot(W, this.cy);

    if (this.def.skyCols) {                             // 16-bit dithered sky bands
      const sw = Math.ceil(W / 3), sh = Math.ceil(H / 3);
      if (this.skyImg) this.skyImg.destroy();
      makeSkyDither(this, 'skyd' + (this.camp ? 77 : this.levelId), sw, sh, this.def.skyCols, this.def.skyClean, { cx: this.cx / 3, cy: (this.groundY + Rz) / 3, R: Rz / 3, g: this.groundY / 3 });
      this.skyImg = this.add.image(0, 0, 'skyd' + (this.camp ? 77 : this.levelId)).setOrigin(0).setScale(3).setDepth(-1);
      if ((this.camp || this.def.dn) && this.dnSkies) this.dnSkies(sw, sh, { cx: this.cx / 3, cy: (this.groundY + Rz) / 3, R: Rz / 3, g: this.groundY / 3 });   // (v3.143) day and night
      this.skyG.clear();
    } else this.skyG.clear().fillGradientStyle(this.def.sky[0], this.def.sky[0], this.def.sky[1], this.def.sky[1], 1).fillRect(0, 0, W, H);

    // touch layout: floating MOVE stick (left side), floating AIM+FIRE stick (right side), JUMP button up the right edge
    this.btn = {
      move: { x: 92, y: H - 86, r: 52 },
      aim:  { x: W - 170, y: H - 86, r: 52 },
      bash: { x: W - 48, y: Math.max(H * 0.36, H - 215), r: 32 }      // up the right edge, clear of where the thumb lands to aim
    };
    if (!this.camp && !this.training) this.btn.slow = { x: W - 48, y: Math.min(H - 70, this.btn.bash.y + 72), r: 24 };   // (v3.23) CHEESE TIME (only live while you've a Slow-Mo cheese)
    this.btnLabels.move.setPosition(this.btn.move.x, this.btn.move.y + 64);
    this.btnLabels.aim.setPosition(this.btn.aim.x, this.btn.aim.y + 64);
    this.btnLabels.bash.setPosition(this.btn.bash.x, this.btn.bash.y);

    this.waveText.setPosition(W / 2, 4);
    this.scoreText.setPosition(W / 2, 26); this.coinText.setPosition(W / 2, 38); this.armText.setPosition(66, 80); this.armShown = -1;
    if (this.portrait) this.portrait.setPosition(10, 10);
    this.livesText.setPosition(60, 60);
    this.nameText.setPosition(66, 8);
    this.cheeseIcons.forEach((c, i) => c.setPosition(66 + i * 28, 20));
    this.macIcons.forEach((c, i) => c.setPosition(96 + i * 20, 61));
    this.hud = { dx0: W - 280, dx1: W - 96, dy: 24 };      // the cow track, left of the radar in the corner
    this.distText.setPosition(this.hud.dx0, 8);
    this.cowIcon.setPosition(this.hud.dx1 + 14, this.hud.dy + 1);
    this.bannerText.setPosition(W / 2, H * 0.22).setWordWrapWidth(W - 40);
    this.jetText.setPosition(66, 46);
    this.macText.setPosition(66, 63);
    this.menuText.setPosition(W - 33, 82);
    this.pauseBtnText.setPosition(W - 33, 104);
    this.zoneText.setPosition(W / 2, 52);
    this.fpsText.setPosition(10, 66);
    this.cheatText.setPosition(10, 76);
    this.weaponIcon.setPosition(266, 56);
    this.swapText.setPosition(266, 72); this.lvText.setPosition(266, 83);
    this.swapText.setVisible(gunsOwned() > 1); if (gunsOwned() < 2) this.lvText.setPosition(266, 74);
    if (this.weapon) { this.weaponIcon.setTexture(this.weapon.gunTex); this.macText.setText(this.weapon.short); }
    this.ovBg.setSize(W, H);
    this.ovTitle.setPosition(W / 2, H * (this.landscape ? 0.17 : 0.28)).setWordWrapWidth(W - 40);
    this.ovBody.setFontSize(this.landscape ? '9px' : '10px').setPosition(W / 2, H * (this.landscape ? 0.3 : 0.4)).setWordWrapWidth(W - 40);
  }

  buildHud() {
    const f = (size, color, extra) => Object.assign({ fontFamily: PIXEL, fontSize: size + 'px', color }, extra || {});
    makeHudTextures(this);
    const ink = { stroke: '#1a1020', strokeThickness: 3 };
    this.heartsText = this.add.text(12, 8, '', f(22, '#ff4d6d', { fontFamily: 'monospace', fontStyle: 'bold' })).setDepth(20).setVisible(false);
    this.waveText = this.add.text(0, 0, '', f(16, '#ffd23f', { stroke: '#1a1020', strokeThickness: 5 })).setOrigin(0.5, 0).setDepth(20);
    this.scoreText = this.add.text(0, 0, 'SCORE: 0000000', f(8, '#ffffff', ink)).setOrigin(0.5, 0).setDepth(20);
    this.fpsText = this.add.text(0, 0, '', f(6, '#6b7390')).setDepth(20).setVisible(/[?&]fps/.test(location.search));   // (v3.95: the fps counter only with ?fps)
    this.nameText = this.add.text(0, 0, 'CHRIS', f(8, '#ffd23f', ink)).setDepth(20);
    this.jetText = this.add.text(0, 0, 'JET', f(8, '#9fd8ff', ink)).setDepth(20);
    this.macText = this.add.text(0, 0, 'MAC', f(8, '#ffc36a', ink)).setDepth(20);
    this.portrait = this.textures.exists('portrait') ? this.add.image(0, 0, 'portrait').setOrigin(0).setScale(2).setDepth(20.5) : null;
    this.cheeseIcons = []; for (let i = 0; i < CFG.heartCap; i++) this.cheeseIcons.push(this.add.image(0, 0, 'hud_cheese').setOrigin(0).setScale(2).setDepth(20.5));
    this.macIcons = []; for (let i = 0; i < 7; i++) this.macIcons.push(this.add.image(0, 0, 'hud_mac').setOrigin(0).setScale(2).setDepth(20.5));
    this.distText = this.add.text(0, 0, 'DISTANCE TO COW', f(8, '#ffffff', ink)).setDepth(20);
    this.weaponIcon = this.add.image(0, 0, 'c_gun').setOrigin(0.5).setScale(1).setDepth(20.6);
    this.swapText = this.add.text(0, 0, 'SWAP', f(8, '#9fa6c2', ink)).setOrigin(0.5, 0).setDepth(20);
    this.armText = this.add.text(0, 0, 'RIND', f(8, '#aab4d0', ink)).setDepth(20).setVisible(false); this.armG = this.add.graphics().setDepth(20.5); this.armShown = -1;
    this.coinText = this.add.text(0, 0, '', f(8, '#ffe27a', ink)).setOrigin(0.5, 0).setDepth(20); this.coinShown = -1;
    this.lvText = this.add.text(0, 0, 'LV 1', f(8, '#ffe27a', ink)).setOrigin(0.5, 0).setDepth(20); this.lvShown = 0;
    this.cheatText = this.add.text(0, 0, 'CHEAT', f(8, '#ff4d8d', ink)).setDepth(20).setVisible(Cheat.on);
    this.livesText = this.add.text(0, 0, '', f(10, '#ffffff', { stroke: '#1a1020', strokeThickness: 4 })).setOrigin(1, 1).setDepth(20.7);
    this.cowIcon = this.add.image(0, 0, 'bessie').setScale(0.36).setDepth(20.5);
    this.chrisMark = this.textures.exists('portrait') ? this.add.image(0, 0, 'portrait').setScale(0.5).setDepth(20.6) : null;
    this.menuText = this.add.text(0, 0, 'MENU', f(8, '#ffffff')).setOrigin(0.5, 0.5).setDepth(20);       // (v3.84) small buttons now (hudBox)
    this.pauseBtnText = this.add.text(0, 0, 'PAUSE', f(8, '#ffffff')).setOrigin(0.5, 0.5).setDepth(20);
    this.zoneText = this.add.text(0, 0, '', f(9, '#9bff6a', { stroke: '#1a1020', strokeThickness: 3 })).setOrigin(0.5, 0).setDepth(20);
    this.bannerText = this.add.text(0, 0, '', f(17, '#ffd23f', { align: 'center', stroke: '#1a1020', strokeThickness: 4, lineSpacing: 8 })).setOrigin(0.5).setDepth(20).setAlpha(0);
    this.hudG = this.add.graphics().setDepth(20);
    this.hudBackG = this.add.graphics().setDepth(19.8);   // (v3.84) plates and buttons behind the HUD text
  }

  buildControls() {
    this.ctrlG = this.add.graphics().setDepth(20);
    const labels = { move: 'MOVE  (TAP/UP = JUMP)', aim: 'AIM+FIRE', bash: 'BASH' };
    this.btnLabels = {};
    for (const k in labels) {
      this.btnLabels[k] = this.add.text(0, 0, labels[k], { fontFamily: PIXEL, fontSize: '8px', color: '#ffffff', align: 'center', lineSpacing: 6 }).setOrigin(0.5).setDepth(21).setAlpha(0.7);
    }
    this.sticks = { move: null, aim: null };          // live twin-stick state (touch)
  }

  buildOverlay() {
    this.ovBg = this.add.rectangle(0, 0, 10, 10, 0x000000, 0.62).setOrigin(0).setDepth(30);
    this.ovTitle = this.add.text(0, 0, '', { fontFamily: PIXEL, fontSize: '22px', color: '#ffd23f', align: 'center', stroke: '#1a1020', strokeThickness: 5 }).setOrigin(0.5).setDepth(31);
    this.ovBody = this.add.text(0, 0, '', { fontFamily: PIXEL, fontSize: '9px', color: '#ffffff', align: 'center', lineSpacing: 9 }).setOrigin(0.5, 0).setDepth(31);
  }

  enterFullscreen() {
    const standalone = window.matchMedia && (matchMedia('(display-mode: fullscreen)').matches || matchMedia('(display-mode: standalone)').matches);
    if (standalone) return;     // installed app is already fullscreen
    try { if (!this.scale.isFullscreen) this.scale.startFullscreen({ navigationUI: 'hide' }); } catch (e) { /* not supported (e.g. iPhone Safari) */ }
  }

  showOverlay(title, body) {
    this.ovTitle.setText(title);
    this.ovBody.setText(body);
    this.ovBg.setVisible(true); this.ovTitle.setVisible(true); this.ovBody.setVisible(true);
  }
  hideOverlay() { this.ovBg.setVisible(false); this.ovTitle.setVisible(false); this.ovBody.setVisible(false); }

  banner(text) {
    // (v3.95) LESS TEXT: status chatter (power-up worn off, gun back to level 1, squashed, stunned...) isn't shown at all,
    // and a message is its headline only - the explanation lines under it are gone. One main message on screen at once:
    // a new one replaces the last, and clears a multi-kill callout.
    text = String(text);
    if (BANNER_DROP.test(text)) return;
    text = text.split('\n')[0];
    if (!BANNER_KEEP.test(text)) {
      if (BANNER_SMALL.test(text) && this.pl) this.popup(this.pl.theta, this.pl.h + 64, text.replace(/[!.]+$/, '!'), '#ffd23f', false);
      return;
    }
    this.bannerAt = this.t;
    if (this.mkText) { this.mkText.destroy(); this.mkText = null; }
    this.tweens.killTweensOf(this.bannerText);
    this.bannerText.setText(text).setAlpha(1).setY(Math.max(74, this.H * ((this.enemies && this.enemies.some(e => e.type === 'boss')) || (this.cave && this.cave.ring > 0) ? 0.34 : 0.22)));   // below the boss bar in a boss fight (and never up in the HUD)
    this.tweens.add({ targets: this.bannerText, alpha: 0, delay: 1400, duration: 500 });
  }

  addScore(n) {
    this.score += n;
    if (this.score >= this.nextLife && this.state === 'play' && !Run.on) { this.nextLife += CFG.lifeEvery; this.gainLife(); }
  }

  get lives() { return this.registry.get('lives') || 0; }
  get maxHp() { const q = Shop.get(this.registry); return Math.max(1, Math.min(CFG.heartCap, CFG.maxHp + (q.hearts || 0) + (q.burgers || 0)) - Run.hpPenalty()); }   // (v2.49: + a heart for every level's cheeseburger eaten this game)
  // GUN LEVELS (1-4, per gun): Parmesan raises the gun in your hands a level; losing a life puts them all back to 1
  // a gun's level: what the shop (START CHIPS) and the Lucky Wheel have given it for good, +1 while PARMESAN POWER runs (15 s)
  gunLvBase(id) { const g = this.registry.get('gunLv'); return Math.max((g && g[id]) || 1, 1 + Shop.chip(this.registry, id)); }
  gunLv(id) { return Math.min(4, this.gunLvBase(id) + (this.pl && this.pl.power > 0 ? 1 : 0)); }
  get lv() { return this.weapon ? this.gunLv(this.weapon.id) : 1; }
  gunLvUp() {
    const g = Object.assign({}, this.registry.get('gunLv') || {}), id = this.weapon.id, was = this.gunLv(id);
    if (was >= 4) return false;
    g[id] = was + 1; this.registry.set('gunLv', g); return true;
  }
  gainLife() {
    this.registry.set('lives', Math.min(CFG.maxLives, this.lives + 1));
    Sound.sfx('power'); buzz([20, 30, 20, 30, 60]); this.banner('1UP!');
    this.popup(this.pl.theta, this.pl.h + 70, '1UP', '#7dff8a', true);
    this.tweens.add({ targets: this.livesText, scale: 1.8, yoyo: true, duration: 160 });
  }

  // one 1UP floats somewhere in every level (high up, so it takes the jetpack). Once taken it stays taken until GAME OVER.
  placeOneUp() {
    if (this.oneUp) { this.oneUp.spr.destroy(); this.oneUp = null; }
    if (this.registry.get('oneup_' + this.levelId) || Run.on) return;      // (v3.09: no 1UPs on a run)
    const ledges = (this.def.ledges || []).slice().sort((a, b) => b.h - a.h), L = ledges[1] || ledges[0];
    const theta = L ? L.theta : wrap(this.pl.theta - 1.6), h = L ? L.h + 70 : 220;
    const spr = this.add.image(0, 0, 'oneup').setDepth(6); bakedGlow(spr, 0x7dff8a, 3, 8);
    this.oneUp = { theta, h, spr };
  }
  updateOneUp() {
    const U = this.oneUp, P = this.pl; if (!U) return;
    const bob = Math.sin(this.t * 3) * 5;
    this.place(U.spr, U.theta, U.h + bob, Math.sin(this.t * 2) * 0.15);
    if (this.state === 'play' && dist2(U.theta, U.h + bob, P.theta, P.h + 22) < 30 * 30) {
      this.registry.set('oneup_' + this.levelId, true);
      this.burst(U.theta, U.h, 'spark', 14, 1); this.bang(U.theta, U.h, 20);
      U.spr.destroy(); this.oneUp = null; this.gainLife();
    }
  }

  updateHearts() {
    const hp = Math.max(0, this.pl.hp);
    this.cheeseIcons.forEach((c, i) => c.setTexture(hp >= i + 1 ? 'hud_cheese' : hp >= i + 0.5 ? 'hud_cheese_half' : 'hud_cheese_off').setVisible(i < this.maxHp));
    // the cheeseburger heart sits after the cheese ones: it's the extra heart above the usual (half gone = see-through)
    if (!this.burgerIcon) this.burgerIcon = this.add.image(0, 0, 'burger').setDepth(20).setScale(0.55).setVisible(false);
    const over = hp - this.maxHp;
    this.burgerIcon.setPosition(66 + this.maxHp * 28 + 12, 30).setVisible(over > 0).setAlpha(over >= 1 ? 1 : 0.45);
    if (over <= 0) this.bonusHeart = false;
  }

  // ------------------------------------------------------------- game flow
  startGame() {
    if (this.camp) { this.campStart(); return; }
    if (this.training) { this.trainStart(); return; }
    if (this.capeIntroOK()) { this.capeIntro(); return; }       // (v3.63) CAPE UP: the apron spins into the cape, then we're off (capeintro.js)
    this.hideOverlay();
    try { Board.startRun(this.levelId, !this.cp); } catch (e) { /* offline: no board */ }
    this.placeWheels(); this.placeOneUp(); this.ctPlace();
    this.state = 'play';
    // (v3.48) MEGA WHEEL prizes that carry into the next level: a power-up to start with, and double cheddar
    this.cheddarX2 = !!this.registry.get('cheddarX2') && !this.def.cavern; if (this.cheddarX2) { this.registry.set('cheddarX2', false); this.time.delayedCall(1800, () => this.banner('DOUBLE CHEDDAR\nALL LEVEL!')); }
    { const sb = this.registry.get('startBuff'); if (sb && BUFFS[sb] && !this.def.cavern) { this.registry.set('startBuff', null); this.time.delayedCall(3200, () => { if (this.state === 'play') this.startBuff(sb); }); } }
    Sound.init();
    this.waveText.setText('LEVEL ' + this.levelId);
    if (this.warped) { this.warped = false; Sound.music('stinger', this.def.music); this.nextWave(); this.banner('WARP ZONE!\n' + this.def.name.toUpperCase()); this.cameras.main.fadeIn(600, 255, 255, 255); return; }
    if (this.autostart) {                                    // retry: no cutscene, straight back in (from the checkpoint if one was reached)
      Sound.music(this.def.music);
      if (this.cp) { this.waveIdx = this.cp.wave - 1; this.score = this.scoreShown = this.cp.score; this.resumed = true; }
      this.nextWave(); this.resumed = false;
      if (this.cp) this.banner('CHECKPOINT\n' + this.waves[this.waveIdx].name);
      return;
    }
    Sound.music('stinger', this.def.music);
    this.clearT = -1.8;                // first wave starts about 3s in, once the rat-ship has made off with Bessie
    this.banner('THE RATS ARE TAKING BESSIE!');
    this.startNap();
  }

  // Start of the level: a rat-ship tractor-beams Bessie and scuttles off round the planet.
  startNap() {
    const P = this.pl;
    const ship = { spr: this.add.image(0, 0, 'ratship').setDepth(6), theta: wrap(P.theta + 0.5), h: 250, rot: 0 };
    const cow = { spr: this.add.image(0, 0, 'bessie').setOrigin(0.5, 1).setDepth(6), theta: ship.theta, h: 205, rot: 0 };
    this.actors.push(ship, cow);
    this.nap = { ship, cow, t: 0 };
    Sound.sfx('beam'); Sound.sfx('moo');
  }

  updateNap(dt) {
    const n = this.nap;
    n.t += dt;
    n.ship.theta = wrap(n.ship.theta - (0.12 + n.t * 0.22) * dt);   // accelerates away
    n.ship.h += n.t * 26 * dt;
    n.cow.theta = n.ship.theta;
    n.cow.h = n.ship.h - 58 - Math.sin(n.t * 5) * 4;
    n.cow.rot = Math.sin(n.t * 4) * 0.25;
    if (n.t > 4) {
      for (const a of [n.ship, n.cow]) { a.spr.destroy(); this.actors.splice(this.actors.indexOf(a), 1); }
      this.nap = null;
    }
  }

  // End of the level: the Croque Monsieur's wreck drops Bessie, she dodges the falling debris by a whisker.
  startRescue() {
    Tel.end(this, 'won');
    const P = this.pl;
    const T0 = wrap(P.theta + 0.3);
    const cow = { spr: this.add.image(0, 0, 'bessie').setOrigin(0.5, 1).setDepth(6), theta: T0, h: 330, rot: 0 };
    const ham = { spr: this.add.image(0, 0, 'ham').setDepth(8), theta: wrap(T0 - 0.02), h: 640, rot: 0 };
    this.actors.push(cow, ham);
    this.rescue = { cow, ham, T0, t: 0, landed: false, smashed: false, burger: null, got: false };
    if (this.warp && this.warp.def.afterBoss && !this.warp.open) {     // L3: the Milkmaid's CHURN tumbles down and hangs there, shining. Smash it (6 hits) and the Triangle opens
      const th = wrap(P.theta - 0.5), W = this.warp;      // (v2.49: no glow, no banner: it's tossed up high behind you, with only the odd glint to give it away)
      const spr = this.add.image(0, 0, 'mm_churn').setDepth(2.9); spr.bsx = spr.bsy = 1.1;
      const light = this.add.image(0, 0, 'spark').setDepth(2.95).setBlendMode(Phaser.BlendModes.ADD).setTint(0xfff6d0); light.bsx = light.bsy = 1.2;
      this.relics.push({ theta: th, h: 250, hp: 6, r: 20, spr, light, ph: 0, flash: 0, churn: true });
      W.theta = th; W.h = 270;
    }
    this.state = 'rescue';
    this.clearEBullets();
    Sound.jet(false); Sound.music(null);
    this.banner('BESSIE!');
    Sound.sfx('moo');
  }

  updateRescue(dt) {
    const r = this.rescue;
    r.t += dt;
    if (this.warp && this.warp.open && !this.warp.entering && r.t > 4.6 && this.t - this.warp.openT < 12) r.t = 4.6;   // (the warp's open: Bessie can wait while you decide)
    const t = r.t, k = Math.min(1, t / 2.4);
    r.cow.h = 330 * (1 - k * k);                                     // floats down, zero-g style
    r.cow.theta = wrap(r.T0 + 0.1 * Math.min(1, Math.max(0, (t - 1.0) / 1.4)));   // sidesteps at the last moment
    r.cow.rot = Math.sin(t * 3.2) * 0.3 * (1 - k);
    r.ham.h = Math.max(0, 640 - t * t * 250);                        // hot ham from the wreck, falling fast
    r.ham.rot += dt * 6;
    if (!r.smashed && r.ham.h <= 0) {
      r.smashed = true;
      this.burst(r.ham.theta, 6, 'crumb', 18, 1.3);
      this.cameras.main.shake(260, 0.012);
      Sound.sfx('boom');
      r.ham.spr.destroy(); this.actors.splice(this.actors.indexOf(r.ham), 1);
    }
    if (!r.landed && k >= 1) {
      r.landed = true;
      this.burst(r.cow.theta, 30, 'spark', 14, 0.9);
      Sound.music('win');
      Sound.sfx('moo');
      this.banner('MOO! ...Bessie is safe!');
    }
    if (r.landed && !r.burger && t > 2.8) {           // the end-of-level treat: a cheeseburger falls from the sky
      r.burger = { spr: this.add.image(0, 0, 'burger').setDepth(8), theta: wrap(this.pl.theta + 0.05), h: 330, rot: 0 };
      this.actors.push(r.burger);
      Sound.sfx('whoosh');
    }
    if (r.burger && !r.got) {
      const b = r.burger, P = this.pl;
      b.rot = Math.sin(t * 6) * 0.2;
      b.theta = wrap(b.theta + angDiff(P.theta, b.theta) * Math.min(1, dt * 2.5));
      b.h += (P.h + 34 - b.h) * Math.min(1, dt * 1.8);
      if (Math.abs(b.h - (P.h + 34)) < 14 && Math.abs(angDiff(b.theta, P.theta)) * R < 18) {
        r.got = true;
        this.actors.splice(this.actors.indexOf(b), 1); b.spr.destroy();
        this.burst(P.theta, P.h + 30, 'spark', 14, 1);
        this.addScore(1000);
        buzz([25, 40, 25, 40, 90]);
        this.bang(P.theta, P.h + 30, 40);
        const q = Shop.get(this.registry); q.burgerLv = Object.assign({}, q.burgerLv);    // (v2.49) a heart for keeps (till game over): one per level per game
        const fresh = !q.burgerLv[this.levelId] && this.maxHp < CFG.heartCap;
        if (fresh) { q.burgerLv[this.levelId] = true; q.burgers = (q.burgers || 0) + 1; Shop.set(this.registry, q); }
        P.hp = this.maxHp;                                 // ...and it fills you right up
        this.updateHearts();
        Sound.sfx('power');
        this.banner(fresh ? 'CHEESEBURGER!\n+1 HEART FOR GOOD' : 'CHEESEBURGER!\nHEARTS FILLED');
      }
    }
    if (this.levelId < CFG.finalLevel) {            // Bessie is never really safe until the last level: the rats swoop back in
      if (!r.snatch && t > (this.relics.some(q => q.churn && q.hp > 0) ? 8.5 : 5.2)) this.startSnatch();   // (a little longer to spot the churn)
      if (r.snatch) { if (this.updateSnatch(dt)) { this.rescue = null; this.finishWin(); } return; }
    }
    if (t > 7.4) {
      r.cow.spr.destroy(); this.actors.splice(this.actors.indexOf(r.cow), 1);
      if (r.burger && !r.got) { r.burger.spr.destroy(); this.actors.splice(this.actors.indexOf(r.burger), 1); }
      this.rescue = null;
      this.finishWin();
    }
  }

  // ...and just when you think she's safe: a rat-ship drops out of the sky, beams Bessie up and legs it.
  startSnatch() {
    const r = this.rescue;
    const ship = { spr: this.add.image(0, 0, 'ratship').setDepth(7), theta: r.cow.theta, h: 720, rot: 0 };
    const beam = this.add.image(0, 0, 'beam0').setOrigin(0.5, 0).setDepth(5.9).setAlpha(0);
    this.actors.push(ship);
    r.snatch = { ship, beam, t: 0, f: 0, ft: 0, grabbed: false };
    const lines = ['WAIT... WHAT\'S THAT NOISE?', 'OH NO. NOT AGAIN...', 'IS THAT... ANOTHER SHIP?!', 'SQUEAK SQUEAK SQUEAK!'];
    this.banner(lines[(this.levelId - 1) % lines.length]);
    Sound.music(null); Sound.sfx('whoosh');
  }

  updateSnatch(dt) {
    const r = this.rescue, S = r.snatch, cow = r.cow, ship = S.ship;
    S.t += dt;
    const t = S.t;
    if (t < 1.3) {                                    // dives in fast and brakes over her
      const k = t / 1.3, e = 1 - Math.pow(1 - k, 3);
      ship.h = 720 - (720 - 175) * e; ship.theta = cow.theta; ship.rot = Math.sin(t * 9) * 0.12 * (1 - k);
    } else if (t < 2.9) {                             // tractor beam: up she goes, legs flailing
      if (!S.grabbed) { S.grabbed = true; Sound.sfx('beam'); Sound.sfx('moo'); this.banner('THEY\'VE GOT BESSIE AGAIN!'); buzz([40, 30, 40]); this.cameras.main.shake(200, 0.006); }
      const k = (t - 1.3) / 1.6;
      ship.h = 175 + Math.sin(t * 3) * 4; ship.rot = Math.sin(t * 2) * 0.05;
      cow.h = (ship.h - 48) * k * k; cow.rot = Math.sin(t * 7) * 0.35;
    } else {                                          // ...and away round the planet, accelerating
      const k = t - 2.9;
      ship.theta = wrap(ship.theta - (0.1 + k * 0.5) * dt); ship.h += k * 60 * dt; ship.rot = -0.25;
      cow.theta = ship.theta; cow.h = ship.h - 48 - Math.sin(t * 5) * 4; cow.rot = Math.sin(t * 4) * 0.25;
      if (!S.taunt && k > 0.4) { S.taunt = true; Sound.sfx('squeak'); }
    }
    // the beam hangs off the bottom of the ship while it's grabbing her
    const ba = t < 1.1 ? 0 : (t < 2.9 ? Math.min(1, (t - 1.1) * 4) : Math.max(0, 1 - (t - 2.9) * 2.5));
    const sp = this.screenPos(ship.theta, ship.h - 10), d = angDiff(ship.theta, this.pl.theta), z = this.zoom;
    S.ft += dt; if (S.ft > 0.09) { S.ft = 0; S.f = (S.f + 1) % 4; S.beam.setTexture('beam' + S.f); }
    S.beam.setPosition(sp.x, sp.y).setRotation(d).setScale(2 * z, (ship.h - 10) / 84 * z).setAlpha(sp.vis ? ba * 0.85 : 0);
    if (t > 5.4) {
      for (const a of [ship, cow]) { a.spr.destroy(); this.actors.splice(this.actors.indexOf(a), 1); }
      S.beam.destroy();
      if (r.burger && !r.got) { r.burger.spr.destroy(); this.actors.splice(this.actors.indexOf(r.burger), 1); }
      return true;
    }
    return false;
  }

  // ---------------------------------------------------------------- the secret warp
  relicHit(theta, h, rad, dmg) {
    let hit = false;
    for (const r of this.relics) {
      if (r.hp <= 0) continue;
      const rr = r.r + rad;
      if (dist2(theta, h, r.theta, r.h) > rr * rr) continue;
      r.hp -= dmg; hit = true;
      r.spr.hsq = 1; r.spr.setTintFill(0xffffff); r.flash = 0.06;
      Sound.sfx('clang');
      if (r.hp <= 0) this.breakRelic(r);
    }
    return hit;
  }

  breakRelic(r) {
    const W = this.warp;
    this.burst(r.theta, r.h, 'spark', 16, 1.1); this.bang(r.theta, r.h, 34);
    for (let k = 0; k < 5; k++) { const im = this.add.image(0, 0, 'db_bolt').setDepth(9); im.bsx = im.bsy = 1.5; this.parts.push({ theta: r.theta, h: r.h, vt: rnd(-200, 200), vh: rnd(100, 380), life: rnd(0.6, 1), spr: im }); }
    this.addLight(r.theta, r.h, 90, 0xd0a0ff, 1, 0.5);
    Sound.sfx('kill'); buzz(40);
    r.spr.destroy(); r.light.destroy();
    W.stage++; W.pulse = 1;
    const left = this.relics.filter(x => x.hp > 0).length;
    if (r.churn) { this.burst(r.theta, r.h, 'mm_splat', 18, 1.4); Sound.sfx('bigsplat'); Sound.sfx('churnclang'); this.cameras.main.shake(300, 0.012); }   // it bursts: milk everywhere
    if (left === 0) this.time.delayedCall(r.churn ? 300 : 500, () => this.openWarp());
    else { W.tgt = 0.8 + W.stage * 0.35; this.time.delayedCall(250, () => Sound.sfx('beam')); }      // the "background" black hole thrums and swells
  }

  openWarp() {
    const W = this.warp;
    if (!W || W.open) return;
    W.open = true; W.tgt = 2.6; W.pulse = 1; W.openT = this.t;
    W.hole.clearTint().setAlpha(1).setVisible(true); W.glow.setVisible(true);
    Sound.sfx('reveal'); this.cameras.main.shake(400, 0.01); this.camPunch(0.04);
    this.addLight(W.theta, W.h, 260, 0xb04aff, 1, 1.2);
    this.banner(W.def.style === 'triangle' ? 'THE TRIANGLE HAS OPENED!' : 'A WARP HOLE HAS OPENED!');
    buzz([40, 40, 40, 40, 120]);
  }

  updateWarp(dt) {
    const W = this.warp, P = this.pl;
    W.t += dt;
    W.spin += dt * (W.open ? 2.4 : 0.12);
    W.size += (W.tgt - W.size) * Math.min(1, dt * 2.2);
    W.pulse = Math.max(0, W.pulse - dt * 1.2);
    const s = W.size * (1 + 0.18 * W.pulse + (W.open ? 0.05 * Math.sin(this.t * 7) : 0));
    W.hole.bsx = W.hole.bsy = s; this.place(W.hole, W.theta, W.h, W.spin);
    W.glow.bsx = W.glow.bsy = s * 1.7; this.place(W.glow, W.theta, W.h);
    W.glow.setAlpha(W.open ? 0.55 + 0.2 * Math.sin(this.t * 5) : 0.6 * W.pulse);
    if (!W.open) W.hole.setTint(W.pulse > 0.25 ? 0xc8a0ff : 0x6a6268);
    if (W.open && Math.random() < dt * 14) {                          // sparks spiralling in
      const a = rnd(0, TAU), d = rnd(60, 110) * W.size / 2.6;
      const im = this.add.image(0, 0, 'spark').setDepth(0.35).setTint(Math.random() < 0.5 ? 0xd0a0ff : 0xffd23f).setBlendMode(Phaser.BlendModes.ADD);
      this.tweens.addCounter({ from: 1, to: 0, duration: 650, onUpdate: tw => { const k = tw.getValue(), aa = a + (1 - k) * 2.5; this.place(im, wrap(W.theta + Math.cos(aa) * d * k / R), W.h + Math.sin(aa) * d * k); im.setScale(im.scaleX * (0.6 + k)); }, onComplete: () => im.destroy() });
    }
    for (const r of this.relics) {
      if (r.hp <= 0) continue;
      r.ph += dt;
      const bob = Math.sin(r.ph * 1.6) * 4;
      this.place(r.spr, r.theta, r.h + bob, Math.sin(r.ph * 0.9) * 0.25);
      if (r.churn) { const g = (this.t % 2.6) / 2.6; this.place(r.light, r.theta + 0.012, r.h + bob + 8, g * 6); r.light.setAlpha(g > 0.88 ? Math.sin((g - 0.88) / 0.12 * Math.PI) : 0); }   // a quick glint now and then
      else { this.place(r.light, r.theta, r.h + bob + 13); r.light.setAlpha(Math.sin(this.t * 4 + r.ph) > 0.5 ? 1 : 0.15); }
      r.spr.hsq = Math.max(0, (r.spr.hsq || 0) - dt * 7);
      if (r.flash > 0) { r.flash -= dt; if (r.flash <= 0) r.spr.clearTint(); }
    }
    if (W.open && !W.entering && (this.state === 'play' || this.state === 'rescue')) {
      const rr = 24 * W.size;
      if (dist2(P.theta, P.h + 30, W.theta, W.h) < rr * rr) this.enterWarp();
    }
    if (W.entering) {                                                  // sucked in: spiral to the centre, shrink, white-out
      const k = Math.min(1, W.t / 1.4);
      P.theta = wrap(P.theta + angDiff(W.theta, P.theta) * Math.min(1, dt * 4));
      P.h += (W.h - 30 - P.h) * Math.min(1, dt * 4);
      P.vx = 0; P.vh = 0;
      this.warpK = Math.max(0.05, 1 - k);
      W.size += dt * 0.8;
    }
  }

  enterWarp() {
    const W = this.warp;
    if (this.state === 'rescue') { Progress.beat(this.levelId); this.rescue = null; }     // (the boss is beaten: the level counts as cleared)
    W.entering = true; W.t = 0;
    this.state = 'warp';
    Progress.find(W.def.to);
    this.clearEBullets(); Sound.jet(false); Sound.music(null);
    Sound.sfx('whoosh'); Sound.sfx('beam'); buzz([80, 40, 200]);
    this.banner('WARP ZONE!');
    this.cameras.main.shake(1400, 0.006);
    this.time.delayedCall(1300, () => this.cameras.main.fadeOut(450, 255, 255, 255));
    const viaDrum = W.def.to === 5.5 && !Progress.centBeat && !Progress.bonusLocked('centrifuge');   // (locked after 3 failed goes: the warp goes straight on)          // (v2.40) the warp drops you in the CENTRIFUGE first; beat it and it carries on to the Fondue Fountain
    this.time.delayedCall(1800, () => viaDrum ? this.scene.start('centrifuge', { warp: true }) : this.scene.restart({ level: W.def.to, warped: true, autostart: true }));
  }

  nextWave() {
    if (this.def.cave) { this.waveIdx = 0; this.queue = []; this.waveTotal = 1; this.waveText.setText(this.def.caveLabel || 'LEVEL 8'); this.banner(this.def.caveIntro || 'IT\'S QUIET...\nTOO QUIET.'); return; }   // the cave test: no waves
    this.waveIdx++;
    if (this.waveIdx >= this.waves.length) { this.win(); return; }
    const w = this.waves[this.waveIdx];
    this.queue = Run.moreSpawns(w.spawns.map(s => Object.assign({}, s)).sort((a, b) => a.t - b.t));
    { const k = Settings.dk.more || 0, add = [];                          // (v3.34) DIFFICULTY: each rat may bring a mate (25% normal, 40% hard)
      if (k > 0 && !this.training) for (const s of this.queue) if (s.type !== 'boss' && Math.random() < k) add.push(Object.assign({}, s, { t: s.t + 0.5 + Math.random() * 1.4 }));
      if (add.length) this.queue = this.queue.concat(add).sort((a, b) => a.t - b.t); }
    this.waveTotal = Math.max(1, this.queue.length);
    if (this.waveIdx > 0 && !this.resumed) this.addScore(1000);                // wave-clear bonus
    this.waveT = 0;
    this.clearT = 0; this.fillAsked = false; this.fillDone = false;
    Sound.intensity(this.musicTier(this.waveIdx));                            // the tune builds wave by wave (already there if a fill led in)
    // checkpoints: halfway through the waves, and just before the boss
    const half = Math.max(1, Math.floor((this.waves.length - 1) / 2)), isCp = this.waveIdx === half || this.waveIdx === this.waves.length - 1 || (Settings.diff === 'easy' && this.waveIdx > 0);
    if (isCp && !Run.on && !this.resumed && (!this.cp || this.cp.wave < this.waveIdx)) {
      this.cp = { wave: this.waveIdx, score: this.score, power: this.gotPower };
      Sound.sfx('shine');
    }
    this.banner((Run.on && this.waveIdx === 0 ? (this.def.short || this.def.name) + ' (' + Run.str().name + ')\n' : '') + w.name + (isCp && !this.resumed && !Run.on ? '\nCHECKPOINT!' : ''));
    if (this.waveIdx > 0 && this.waveIdx < this.waves.length - 1) Sound.sfx('wave');
    if (this.waveIdx > 0 && this.pl.hp < this.maxHp && Settings.diff !== 'hard' && !(Run.on && (Run.str().noHeal || Math.random() < 0.6))) {      // (v3.136: in a run, only 4 breaks in 10) a breather: a cheese wedge drops in between waves when you're hurt
      this.pickups.push({ kind: 'heal', theta: wrap(this.pl.theta + 0.14), h: 330, vh: 0, life: 16, spr: this.add.image(0, 0, 'wedge').setDepth(6) });
    }
    this.waveText.setText(this.waveIdx < this.waves.length - 1 ? 'WAVE ' + (this.waveIdx + 1) + '/' + (this.waves.length - 1) : 'BOSS');
  }

  win() { if (this.def.parm) { this.parmEscape(); return; } this.startRescue(); }   // (L9: the planet splits - run for the Royal Saucer)
  // which arrangement of the level tune a wave gets: 0 the first wave, 2 the last before the boss, 1 the ones between
  musicTier(i) { const n = this.waves.length - 1; return i <= 0 ? 0 : i >= n - 1 ? 2 : 1; }

  // ---- golden cheese wheels: 3 hidden per level, remembered on the device
  //  #1 sits on the highest ledge (or floats mid-air), #2 hangs right up at the jetpack ceiling on the far side,
  //  #3 only drops when you finish off a medium-or-bigger enemy with a BASH
  placeWheels() {
    for (const w of this.wheels) w.spr.destroy();
    this.wheels = [];
    const ledges = (this.def.ledges || []).slice().sort((a, b) => b.h - a.h), have = Progress.wheels(this.levelId);
    const top = ledges[0];
    this.addWheel(0, top ? top.theta : wrap(this.pl.theta + 2.2), top ? top.h + 22 : 170, have);
    this.addWheel(1, wrap(this.pl.theta + Math.PI), CFG.jetCeiling - 20, have);
  }
  addWheel(i, theta, h, have) {
    if (this.wheels.some(w => w.i === i) || this.wheelsGot.includes(i)) return;
    have = have === undefined ? Progress.wheels(this.levelId) : have;
    const spr = this.add.image(0, 0, 'goldwheel').setDepth(6);
    if (have & (1 << i)) spr.setAlpha(0.45); else bakedGlow(spr, 0xffd23f, 3, 8);   // already found on an earlier run: a ghost of it
    this.wheels.push({ i, theta, h, spr, ph: rnd(0, 6), old: !!(have & (1 << i)) });
  }
  updateWheels(dt) {
    const P = this.pl;
    for (let k = this.wheels.length - 1; k >= 0; k--) {
      const w = this.wheels[k], bob = Math.sin(this.t * 3 + w.ph) * 4;
      if (w.vh !== undefined) { w.vh -= 600 * dt; w.h = Math.max(w.rest || 20, w.h + w.vh * dt); if (w.h <= (w.rest || 20)) w.vh = 0; }
      this.place(w.spr, w.theta, w.h + bob, 0);
      w.spr.setScale(w.spr.scaleX * Math.max(0.15, Math.abs(Math.cos(this.t * 2.4 + w.ph))), w.spr.scaleY);     // spins like a coin
      if (this.state === 'play' && dist2(w.theta, w.h + bob, P.theta, P.h + 22) < 30 * 30) {
        this.wheels.splice(k, 1); w.spr.destroy(); this.wheelsGot.push(w.i);
        Progress.addWheel(this.levelId, w.i);
        this.addScore(2500); this.popup(w.theta, w.h + 20, '+2500', '#ffd23f', true);
        Sound.sfx('reveal'); buzz([30, 30, 60]);
        this.burst(w.theta, w.h, 'crumb', 16, 1.2); this.bang(w.theta, w.h, 24); this.addLight(w.theta, w.h, 120, 0xffd23f, 1, 0.5);
        if (Progress.wheelCount(this.levelId) >= 3) {      // the GOLDEN SET: a pile of cheddar now, and every new game starts with more in hand
          this.spillCheddar(w.theta, w.h + 20, 100); this.cameras.main.flash(300, 255, 230, 140); Sound.sfx('power');
          this.banner('GOLDEN SET! ALL 3 FOUND\n+' + SHOP.setBonus + ' CHEDDAR AT THE START OF EVERY GAME');
        } else
        this.banner('GOLDEN CHEESE WHEEL!\n' + Progress.wheelCount(this.levelId) + ' / 3 FOUND');
      }
    }
  }

  // the end-of-level rank: S A B C D from hits taken, deaths, time and best combo
  levelRank() {
    const time = this.runT0 + this.t, par = this.def.par || (70 + 35 * this.waves.length);
    let pts = (Settings.diff === 'hard' ? 108 : 100) - 12 * this.hurtCount - 20 * this.deaths - Math.max(0, (time - par) / 5) + Math.min(10, this.maxCombo / 2);
    if (Settings.diff === 'easy') pts = Math.min(pts, 91);      // S rank needs Normal or Hard
    const r = pts >= 92 ? 'S' : pts >= 78 ? 'A' : pts >= 60 ? 'B' : pts >= 40 ? 'C' : 'D';
    return { r, time, pts };
  }

  finishWin() {
    if (typeof Tipsy !== 'undefined' && Tipsy.held()) { Ach.unlock('legless'); Tipsy.release(); }   // (v3.122) cleared a level legless
    if (Run.on) { this.runWin(); return; }             // (v3.05) a run: no ranks, unlocks or boards
    Progress.beat(this.levelId); Sound.say('woohoo', { force: true });
    if (this.hurtCount === 0) Ach.unlock('flawless'); if (this.levelId === CFG.finalLevel) Ach.unlock('theend');   // (v3.92) trophies
    this.state = 'won';
    const RK = this.levelRank(), prev = Progress.rank(this.levelId);
    Progress.setRank(this.levelId, RK.r); if (RK.r === 'S') Ach.unlock('ranks');
    const mm = Math.floor(RK.time / 60), ss = String(Math.floor(RK.time % 60)).padStart(2, '0');
    const stats = 'TIME ' + mm + ':' + ss + '   HITS ' + this.hurtCount + (this.deaths ? '   DEATHS ' + this.deaths : '') + '   BEST COMBO ' + this.maxCombo +
      '\nCHEESE WHEELS ' + Progress.wheelCount(this.levelId) + '/3' + (prev && 'SABCD'.indexOf(RK.r) < 'SABCD'.indexOf(prev) ? '   NEW BEST!' : '');
    this.time.delayedCall(700, () => this.showRank(RK.r));
    // made the level's online top 10? the name box pops up once the rank has landed
    const score = this.score, title = 'LEVEL ' + this.levelId + ' ' + (this.def.short || this.def.name);
    const offerBoard = (then) => this.time.delayedCall(1700, () => { if (this.state === 'won') Board.offer(this.levelId, score, title, () => { this.endT = this.t; if (then) then(); }); });
    if (this.levelId === CFG.finalLevel) {               // the whole game is done: on to the ending
      Sound.music('win'); this.endT = this.t;
      this.showOverlay('YOU DID IT!', 'Bessie is safe at last...\n\n' + stats);
      const toEnding = () => { if (this.state !== 'won' || this.toEnding) return; this.toEnding = true; this.cameras.main.fadeOut(600, 0, 0, 0); this.time.delayedCall(650, () => this.scene.start('ending')); };
      offerBoard(() => this.time.delayedCall(400, toEnding));
      this.time.delayedCall(2600, () => { if (!Board.open) toEnding(); });
      return;
    }
    offerBoard();
    if (this.levelId < CFG.finalLevel) Sound.music('win');
    this.endT = this.t;
    this.showOverlay('LEVEL ' + this.levelId + ' CLEAR!', this.def.win + '\n\n' + stats + '\n\nTap for level select');
  }

  die() {
    if (this.bossDown && this.state === 'play') { this.pl.hp = Math.max(1, this.pl.hp); this.updateHearts(); return; }   // (squashed, pits... nothing kills him after the boss)
    if (this.runToque && this.runToque()) return;           // (v3.06) the camp's SPARE TOQUE
    buzz([120, 60, 250]); Sound.sfx('ouchBig');
    this.state = 'dead';
    Sound.jet(false); Sound.music('lose');
    this.endT = this.t;
    this.burst(this.pl.theta, this.pl.h + 20, 'spark', 14, 1.2);
    this.deaths++; Tel.end(this, 'died'); Ach.stat('deaths');
    this.registry.set('lives', this.lives - 1); this.registry.set('gunLv', {});          // the guns go back to level 1
    if (this.lives <= 0) { this.hideOverlay(); this.gameOver(); return; }
    const quips = ['The rats got away with Bessie.', 'Chris has been grated.', 'That was cheesy.', 'Bessie is NOT impressed.', 'Squeak squeak. (The rats are laughing.)', 'Brie-lliant effort. Not really.', 'You got Camem-BURNT.'];
    this.showOverlay('CHRIS IS TOAST', quips[(this.deaths - 1) % quips.length] + '\n\nLIVES LEFT: ' + this.lives + '\n\n' + (this.cp ? 'Tap to retry from the checkpoint' : 'Tap to try again'));
  }

  // the big rank letter that slams onto the clear screen
  showRank(r) {
    if (this.state !== 'won') return;
    const col = { S: '#ffd23f', A: '#7dff8a', B: '#5ce1ff', C: '#ffffff', D: '#ff9db8' }[r];
    const rx = Math.min(this.W - 40, this.ovTitle.x + this.ovTitle.width / 2 + 54), ry = this.ovTitle.y;
    const t = this.add.text(rx, ry, r, { fontFamily: PIXEL, fontSize: '44px', color: col, stroke: '#1a1020', strokeThickness: 8 }).setOrigin(0.5).setDepth(32).setScale(4).setAlpha(0).setRotation(-0.3);
    const lab = this.add.text(rx, ry + 34, 'RANK', { fontFamily: PIXEL, fontSize: '8px', color: '#ffffff' }).setOrigin(0.5).setDepth(32).setAlpha(0);
    this.tweens.add({ targets: t, scale: 1, alpha: 1, rotation: -0.12, duration: 260, ease: 'Back.In', onComplete: () => {
      this.cameras.main.shake(180, 0.008); Sound.sfx(r === 'S' ? 'reveal' : 'clunk'); buzz(40); this.tweens.add({ targets: lab, alpha: 1, duration: 200 });
      if (r === 'S') this.tweens.add({ targets: t, scale: 1.12, yoyo: true, repeat: -1, duration: 420 });
    } });
  }

  // GAME OVER: the camera pushes in on Chris where he fell and the world goes dark around him (a spotlight).
  // In the spotlight: his helmet glass cracks... and shatters, he keels over flat on his back with stars circling,
  // and far off in the sky the rat UFO whisks Bessie away. Then black, a big old-school GAME OVER drops in letter
  // by letter, and it all fades out back to the menu.
  gameOver() {
    const P = this.pl;
    this.state = 'gameover'; this.cp = null;
    this.registry.set('lives', 0);
    Sound.jet(false); Sound.music(null);
    if (P.buff) this.endBuff(true);
    this.time.delayedCall(0, () => this.clearEBullets());       // not right now: we may be inside the bullet loop
    P.invuln = 0; P.thrusting = false; P.vx = 0; P.duck = false; P.firing = 0;
    this.slowT = 1.2; this.hitStop = 0.25;
    if (this.ctrlG) this.ctrlG.setVisible(false); for (const k in (this.btnLabels || {})) this.btnLabels[k].setVisible(false);
    // knocked out in mid-air? he drops like a stone first; the push-in and the helmet only start once he's down
    const ground = Math.max(0, this.floorAt(P.theta, P.h) || 0);
    if (P.h > ground + 2) {
      P.vh = Math.min(P.vh || 0, 120);
      const fall = (time, dms) => {
        if (this.state !== 'gameover') { this.events.off('update', fall); return; }
        const d = Math.min(0.05, dms / 1000);
        P.vh -= CFG.gravity * 1.3 * d; P.h += P.vh * d;
        if (P.h <= ground) {
          P.h = ground; P.vh = 0; this.events.off('update', fall);
          Sound.sfx('clunk'); buzz(50); this.cameras.main.shake(160, 0.007); this.burst(P.theta, ground + 4, 'crumb', 10, 0.8);
          this.time.delayedCall(350, () => { if (this.state === 'gameover') this.gameOverSeq(); });
        }
      };
      this.events.on('update', fall);
    } else this.gameOverSeq();
  }

  gameOverSeq() {
    if (Run.on && typeof this.runRescue === 'function') { this.runRescue(); return; }   // (v3.134) a run: someone comes to get you
    const P = this.pl, rig = this.rig, dirn = P.facing || 1, cam = this.cameras.main;
    const at = (ms, fn) => this.time.delayedCall(ms, () => { if (this.state === 'gameover') fn(); });
    const fx = P.spr.x, fy = P.spr.y - 34 * this.zoom;                         // centre of Chris on screen
    // 0. push in + spotlight
    if (!this.textures.exists('go_spot')) {
      const ct = this.textures.createCanvas('go_spot', 256, 256), c = ct.getContext(), g = c.createRadialGradient(128, 128, 0, 128, 128, 128);
      g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(0.13, 'rgba(0,0,0,0)'); g.addColorStop(0.24, 'rgba(4,2,10,0.85)'); g.addColorStop(1, 'rgba(4,2,10,0.97)');
      c.fillStyle = g; c.fillRect(0, 0, 256, 256); ct.refresh(); ct.setFilter(Phaser.Textures.FilterMode.LINEAR);
    }
    const spot = this.add.image(fx, fy - 20, 'go_spot').setDepth(25).setDisplaySize(1000, 1000).setAlpha(0);
    this.tweens.add({ targets: spot, alpha: 1, duration: 900 });
    this.goCam = { z: 1, x: this.W / 2, y: this.H / 2 };
    this.tweens.add({ targets: this.goCam, z: 1.9, x: fx, y: fy, duration: 1000, ease: 'Sine.easeInOut' });
    // 1. crack
    at(700, () => { rig.crack.setVisible(true); Sound.sfx('clang'); buzz(40); cam.shake(120, 0.004); });
    at(1150, () => { rig.crack.setScale(1.15); Sound.sfx('clang'); });
    // 2. shatter
    at(1600, () => {
      rig.crack.setVisible(false); rig.setFace('c_head_bare');
      this.burst(P.theta, P.h + 50, 'shard', 16, 1.1); this.bang(P.theta, P.h + 50, 24);
      Sound.sfx('crash'); buzz([60, 40, 120]); cam.flash(160, 255, 255, 255); cam.shake(250, 0.008);
    });
    // 3. timber! keels over backwards
    at(2100, () => {
      this.ko = { rot: 0 };
      Sound.sfx('sigh');
      rig.gunArm.setVisible(false); P.aimA = 0;                               // the gun clatters away
      const gun = this.add.image(0, 0, rig.gun.texture.key).setDepth(7).setFlipX(dirn < 0); gun.bsx = gun.bsy = 1.2;
      this.parts.push({ theta: wrap(P.theta + dirn * 20 / R), h: 40, vt: dirn * 90, vh: 260, life: 30, spr: gun, rot: 0, rv: dirn * 9, stay: true });
      this.tweens.add({ targets: this.ko, rot: -dirn * 1.5, duration: 650, ease: 'Bounce.easeOut', onComplete: () => {
        Sound.sfx('clunk'); this.burst(P.theta, 6, 'spark', 8, 0.6); cam.shake(160, 0.006);
        this.koStars = this.add.text(0, 0, '* * *', { fontFamily: PIXEL, fontSize: '8px', color: '#ffd23f', stroke: '#1a1020', strokeThickness: 3 }).setOrigin(0.5).setDepth(19);
      } });
    });
    // 4. far off in the night sky above him, the rat UFO whisks Bessie away (small, drifting up and away into the dark)
    at(3000, () => {
      const sx = fx + dirn * 70, sy = fy - 70;
      const ship = this.add.image(sx, sy, 'ratship').setDepth(5.5).setScale(0.32);
      const beam = this.add.image(sx, sy + 4, 'beam0').setDepth(5.4).setOrigin(0.5, 0).setScale(0.22, 0.2).setAlpha(0.8);
      const cow = this.add.image(sx, sy + 20, 'bessie').setDepth(5.5).setScale(0.2).setOrigin(0.5, 0);
      Sound.sfx('beam'); this.time.delayedCall(400, () => Sound.sfx('moo')); this.time.delayedCall(1300, () => Sound.sfx('ufoFly'));
      const T = { k: 0 };
      this.tweens.add({ targets: T, k: 1, duration: 2600, ease: 'Quad.easeIn', onUpdate: () => {
        const k = T.k, x = sx - dirn * 120 * k, y = sy - 70 * k - Math.sin(k * 9) * 4, sc = 1 - 0.85 * k;
        ship.setPosition(x, y).setScale(0.32 * sc).setRotation(-0.15 * Math.sin(k * 14));
        beam.setPosition(x, y + 4 * sc).setScale(0.22 * sc, 0.2 * sc).setAlpha(0.8 * (1 - k));
        cow.setPosition(x, y + 20 * sc).setScale(0.2 * sc).setRotation(Math.sin(k * 22) * 0.4);
        for (const o of [ship, cow]) o.setAlpha(1 - Math.max(0, k - 0.8) * 5);
      }, onComplete: () => { ship.destroy(); cow.destroy(); beam.destroy(); } });
      const moo = this.add.text(sx, sy - 14, 'moooo...', { fontFamily: PIXEL, fontSize: '6px', color: '#ffffff', stroke: '#1a1020', strokeThickness: 2 }).setOrigin(0.5).setDepth(26).setResolution(3);
      this.tweens.add({ targets: moo, x: sx - dirn * 70, y: sy - 50, alpha: 0, duration: 1800, onComplete: () => moo.destroy() });
    });
    // 5. black... and the big GAME OVER
    at(5900, () => {
      const W = this.W, H = this.H;
      const black = this.add.rectangle(-W, -H, W * 3, H * 3, 0x000000, 1).setOrigin(0).setDepth(40).setAlpha(0).setScrollFactor(0);
      this.tweens.add({ targets: black, alpha: 1, duration: 600, onComplete: () => {
        this.goCam = null;                                                    // reset the push-in behind the black
        Sound.music('lose');
        const word = 'GAME OVER', cx = W / 2, cy = H * 0.42, sp = Math.min(34, W / 12), x0 = cx - (word.length - 1) * sp / 2;
        [...word].forEach((ch, i) => {
          if (ch === ' ') return;
          const t = this.add.text(x0 + i * sp, -40, ch, { fontFamily: PIXEL, fontSize: '32px', color: '#ff3a3a', stroke: '#ffd23f', strokeThickness: 4 }).setOrigin(0.5).setDepth(41).setScrollFactor(0);
          t.setShadow(4, 4, '#5a0a0a', 0, true, true);
          this.tweens.add({ targets: t, y: cy, delay: 300 + i * 110, duration: 520, ease: 'Bounce.easeOut', onStart: () => Sound.sfx('clunk') });
        });
        const sub = this.add.text(cx, cy + 46, 'BESSIE IS STILL OUT THERE...', { fontFamily: PIXEL, fontSize: '9px', color: '#ffffff' }).setOrigin(0.5).setDepth(41).setAlpha(0).setScrollFactor(0);
        this.tweens.add({ targets: sub, alpha: 1, delay: 1700, duration: 500 });
        const fin = this.add.text(cx, cy + 66, 'FINAL SCORE ' + String(this.score).padStart(7, '0'), { fontFamily: PIXEL, fontSize: '8px', color: '#ffd23f' }).setOrigin(0.5).setDepth(41).setAlpha(0).setScrollFactor(0);
        this.tweens.add({ targets: fin, alpha: 1, delay: 2100, duration: 500 });
        this.time.delayedCall(2300, () => {
          this.goReady = true;
          // the run's score still counts if it made the level's online top 10
          if (!Run.on) Board.offer(this.levelId, this.score, 'LEVEL ' + this.levelId + ' ' + (this.def.short || this.def.name), () => { if (this.goLeaveLater) this.time.delayedCall(300, () => this.leaveGameOver()); });
        });
      } });
    });
    // 6. fade out, back to the start
    at(11500, () => { if (Board.open) this.goLeaveLater = true; else this.leaveGameOver(); });
  }
  leaveGameOver() {
    if (Run.on) { this.runLost(); return; }
    if (this.leavingGO) return;
    this.leavingGO = true;
    for (const k of Object.keys(this.registry.getAll())) if (k.startsWith('oneup_')) this.registry.remove(k);   // a fresh game next time
    this.registry.set('lives', CFG.startLives); this.registry.set('gunLv', {}); this.registry.set('bonusHeart', false); Shop.reset(this.registry);       // the shop's wares go with the game
    this.cameras.main.fadeOut(900, 0, 0, 0);
    this.time.delayedCall(950, () => { Sound.music(null); this.scene.start('menu'); });
  }

  // straight back in: from the last checkpoint if one was reached this attempt
  retry() {
    this.scene.restart({ autostart: true, level: this.levelId, cp: this.cp, deaths: this.deaths, runT: this.runT0 + this.t });
  }

  // HEARTS are worth two hits: an ordinary hit costs HALF a heart, a HEAVY one (boss slams, claws, lances, being rammed by a boss) a whole one
  hurt(heavy) {
    this.camKick((Math.random() < 0.5 ? -1 : 1) * 7, -4);
    const P = this.pl;
    if (P.invuln > 0 || this.state !== 'play') return;
    if (this.bossDown) return;                                // the boss is beaten: nothing can hurt Chris on the way to the rescue
    if (P.dash) { this.closeCall(); return; }                 // (v3.20) mid-dodge: nothing touches him
    if (this.training) return;                                // (v3.16) the training ground can't hurt you
    this.styleHit();
    if (this.buffOn('giant')) return;                        // too big to hurt
    if (this.buffOn('shield') && P.buff.charges > 0) {       // the Fondue Shield soaks it
      P.buff.charges--; P.invuln = 0.8; this.shieldHit();
      Sound.sfx('clang'); buzz(30); this.burst(P.theta, P.h + 30, 'fondue', 10, 1); this.bang(P.theta, P.h + 30, 16);
      this.banner(P.buff.charges > 0 ? 'SHIELD: ' + P.buff.charges + ' LEFT' : 'SHIELD GONE!');
      if (P.buff.charges <= 0) this.endBuff();
      return;
    }
    this.rig.ouch(heavy);                                    // (v2.59) eyes pop, stars, a squashed impact frame
    { const ar = Shop.hit(this.registry);                    // BLACK RIND armour: its plates go before the cheese does
      if (ar !== 'none') {
        P.invuln = CFG.invuln; Sound.sfx('clang'); buzz(40); this.cameras.main.shake(120, 0.006);
        this.burst(P.theta, P.h + 28, 'spark', 8, 1);
        for (let k = 0; k < (ar === 'broke' ? 16 : 5); k++) { const im = this.add.image(0, 0, 'crumb').setDepth(9).setTintFill(k % 3 ? 0x4a5268 : 0x9aa6c0); im.bsx = im.bsy = rnd(0.8, 1.7);
          this.parts.push({ theta: P.theta, h: P.h + rnd(10, 50), vt: rnd(-260, 260), vh: rnd(120, 460), life: rnd(0.5, 0.9), spr: im, rot: 0, rv: rnd(-14, 14) }); }
        if (ar === 'broke') { this.rig.setArmour(false); Sound.sfx('crash'); this.cameras.main.flash(160, 200, 210, 255); this.hitStop = Math.max(this.hitStop || 0, 0.1); this.banner('BLACK RIND SHATTERED!'); }
        return;
      } }
    if (false) {                           // (v2.46: Parmesan no longer soaks a hit - it's just the gun level now)
      P.power = 0;
      P.invuln = CFG.invuln;
      Sound.sfx('clunk');
      buzz(35);
      this.bang(P.theta, P.h + 24, 18);
      this.burst(P.theta, P.h + 24, 'spark', 10, 1);
      this.cameras.main.shake(100, 0.005);
      this.banner('POWER-UP LOST!');
      return;
    }
    P.hp = Math.max(0, P.hp - (heavy ? 1 : 0.5)); this.hurtCount++;
    if (heavy) { this.popup(P.theta, P.h + 70, 'CRUNCH!', '#ff5a3a', true); this.hitStop = Math.max(this.hitStop || 0, 0.06); }
    P.invuln = CFG.invuln;
    // (v3.40) a small flinch, not a launch - and no stomping on the way down: getting hit shouldn't kill what hit you
    P.vh = Math.max(P.vh, 150); P.hurtHop = true;
    this.updateHearts();
    Sound.sfx('hurt');
    // Chris yelps: an abstract chiptune 'owch' (three flavours), a bigger falling one on his last heart
    if (P.hp > 0) Sound.sfx(P.hp <= 1 ? 'ouchBig' : ['ouch1', 'ouch2', 'ouch3'][Math.floor(Math.random() * 3)]);
    this.bang(P.theta, P.h + 24, 12);
    buzz(60);
    this.cameras.main.shake(heavy ? 220 : 120, heavy ? 0.012 : 0.006);
    if (P.hp <= 0) this.die();
  }

  // per-level world rules: the scrolling grater floor, gravity-zone label
  updateWorld(dt) {
    const d = this.def, P = this.pl;
    if (d.conveyor) this.convPhase = wrap(this.convPhase + d.conveyor / R * dt);
    if (this.acidPools.length) this.updateAcid(dt);
    for (const g of (this.goops || [])) {                   // goop bubbles plop up near Chris
      if (Math.abs(angDiff(g.theta, P.theta)) > 1.2) continue;
      g.bubT -= dt;
      if (g.bubT <= 0) {
        g.bubT = rnd(0.25, 0.7);
        const im = this.add.image(0, 0, this.def.goopBub || 'goopbub').setDepth(7.7); im.bsx = im.bsy = rnd(0.6, 1.2);
        this.parts.push({ theta: wrap(g.theta + rnd(-g.half, g.half) * 0.85), h: 4, vt: 0, vh: rnd(60, 120), life: rnd(0.25, 0.4), spr: im });
      }
    }
    if (d.zones) {
      const g = this.gAt(P.theta);
      this.zoneText.setText(g < CFG.gravity ? 'LOW GRAVITY' : (g > CFG.gravity ? 'HEAVY GRAVITY' : '')).setColor(g < CFG.gravity ? '#9bff6a' : '#d6a6ff');
    }
  }

  // floating ledges (one-way: jump up through them, land on top). Returns the height of the highest ledge you could be standing on, else 0.
  floorAt(theta, h) {
    if (this.cave && this.def.cave) {                     // the cave: floor holes let you fall through; no ledges underground
      const C = this.cave; if (C.ring < this.def.cave.rings.length - 1 && this.caveHoleAt(C.ring, theta)) return -999;
      if (C.ring > 0) return 0;
    }
    let f = 0;
    if (this.pl && this.pl.dropT > 0) return 0;          // dropping through a ledge
    for (const L of (this.def.ledges || [])) if (L.h > f && L.h <= h + 4 && Math.abs(angDiff(theta, L.theta)) < L.half) f = L.h;
    for (const L of (this.dynLedges || [])) if (L.h > f && L.h <= h + 4 && Math.abs(angDiff(theta, L.theta)) < L.half) f = L.h;   // claw-dropped cheese blocks
    return f;
  }

  onPlatform(theta) {
    const pf = this.def.platforms;
    for (let i = 0; i < pf.count; i++) if (Math.abs(angDiff(theta, wrap(i * TAU / pf.count - this.convPhase))) < pf.half) return true;
    return false;
  }

  // gravity at a spot on the surface (level 2's spore clouds make it floaty or heavy)
  gAt(theta) {
    const zs = this.def.zones;
    if (zs) for (const z of zs) if (Math.abs(angDiff(theta, z.theta)) < z.half) return CFG.gravity * z.mult;
    return CFG.gravity * (this.gravMul || 1);            // (L10: the saucer's dive swings it about)
  }

  // ----------------------------------------------------------------- update
  update(time, delta) {
    // (v3.151) a NaN or negative frame time (Android hands one over when the app comes back from the background) used to
    // turn Chris's position into NaN for good - he vanished. Any bad delta is just one ordinary frame.
    const rawDt = delta > 0 && delta < 1e7 ? Math.min(delta / 1000, 0.05) : 0.016;
    const inp = this.readInput();
    this.lastDt = rawDt;
    Tel.tick(this, rawDt);
    if (this.coarse && this.H > this.W) { this.render(inp); return; }   // paused while the "rotate your phone" prompt shows
    if (this.paused) { this.render(inp); return; }
    if (this.hitStop > 0) { this.hitStop -= rawDt; this.fxTick(rawDt); this.render(inp); return; }   // hit-stop: freeze for a few frames on big impacts
    this.slowT = Math.max(0, (this.slowT || 0) - rawDt);
    const dt = rawDt * (this.slowT > 0 ? 0.3 + 0.7 * Math.pow(Math.max(0, 1 - this.slowT / 1.4), 3) : 1);   // boss-kill slow motion, easing back
    this.lastDt = dt;
    this.fxTick(rawDt);
    this.t += dt;
    this.ctUpdate(rawDt);
    if (this.state === 'capeup') this.capeTick(rawDt);

    if (this.state === 'play') {
      const ek = (this.buffOn('slowmo') ? 0.4 : 1) * this.ctK();          // Slow-Mo Brie / CHEESE TIME: everything but Chris crawls
      const pk = this.ctT > 0 ? CT.chris : 1;                              // (v3.27) ...and Chris slows a little too
      this.updateBuff(dt);
      this.updateHazards(dt * ek);
      this.updateWorld(dt);
      if (this.def.parm && this.pp && ((this.pp.drop && this.pp.drop.st !== 'land') || this.pl.stunT > 0)) this.parmDropPlayer(dt * pk); else this.updatePlayer(dt * pk, inp);   // (v3.209: held still from the first rumble, and dazed a moment after he lands)   // (v2.90: L9 falling through to the next layer)
      if (this.pl.pit) this.pitUpdate(dt * pk);
      if (this.pl.ob) this.saucerOB(dt * pk);
      this.styleUpdate(dt); if (this.camp) this.campUpdate(dt, inp); else if (this.training) this.trainingUpdate(dt, inp); else if (this.def.cave) { this.updateCave(dt); if (this.def.cavern) this.cavernUpdate(dt); } else this.updateWaves(dt);
      this.updateEnemies(dt * ek * (Settings.dk.spd || 1));                  // (v3.33) the difficulty sets how lively the rats are too
      this.toonUpdate(dt * ek);                                                       // cartoon squash-and-stretch, walk cycles (toons.js)
      this.updatePlayerBullets(dt * pk);
      this.updateEnemyBullets(dt * ek);
      this.updatePickups(dt);
      this.updateWheels(dt); this.updateOneUp(); this.updateClawDrops(dt);
      if (this.def.boss && this.def.boss.ai === 'mandoline') this.updateMando(dt);
      if (this.def.boss && this.def.boss.ai === 'milkmaid') this.mmUpdate(dt);       // L3 boss hazards (milkmaid.js)
      if (this.def.ocean) this.armadaUpdate(dt);                                     // L7 (armada.js)
      if (this.def.saucer) this.saucerUpdate(dt, this.enemies.some(e => e.type === 'boss'));   // L10 (saucer.js)
      if (this.def.gorge) this.gorgeUpdate(dt, this.enemies.some(e => e.type === 'boss'));   // L6 (gorge.js)
      if (this.def.mozz) this.mozzUpdate(dt);                                         // L4: volcano, boulders, golem puddles (mozz.js)
      if (this.def.parm) this.parmUpdate(dt, this.enemies.some(e => e.type === 'boss'));   // L9 (parmesan.js)
      if (this.ic) this.iceUpdate(dt);                                                      // (v3.226) ice.js
      if (this.def.fondue) this.fondueUpdate(dt, inp);                                     // L5.5: cheese curtains, soggy croutons, waves (fondue.js)
    }
    else if (this.state === 'campmenu') this.campUpdate(dt, {});
    else if (this.state === 'rescue') {
      this.updatePlayer(dt, inp); if (this.pl.pit) this.pitUpdate(dt); if (this.pl.ob) this.saucerOB(dt);
      if (this.pBullets.length) this.updatePlayerBullets(dt);     // (shots still fly: the Milkmaid's churn can be smashed)
      if (this.pickups.length) this.updatePickups(dt);            // (v3.04) any coins still about keep coming - nothing freezes mid-air
      if (this.ppEsc) this.parmEscapeUpdate(dt); else this.updateRescue(dt);
    }
    if (this.nap) this.updateNap(dt);
    if (this.warp) this.updateWarp(dt);
    this.updateFeel(rawDt);
    this.updateParticles(dt);

    this.fpsT += dt;
    if (this.fpsT > 0.5) { this.fpsT = 0; this.fpsText.setText(Math.round(this.game.loop.actualFps) + ' fps'); }

    this.render(inp);
  }

  // combo timer, low-health heartbeat + red vignette
  updateFeel(dt) {
    if (this.comboT > 0) {
      this.comboT -= dt;
      if (this.comboT <= 0) { if (this.combo >= 5) this.banner(this.combo + ' COMBO!'); this.combo = 0; if (this.comboText) this.tweens.add({ targets: this.comboText, alpha: 0, duration: 250 }); }
    }
    if (this.comboText) this.comboText.setPosition(this.W / 2, 40);
    const low = this.state === 'play' && this.pl.hp <= 1 && !this.bonusHeart;
    // (v3.96) THE MUSIC FOLLOWS THE PLAY: heat from your style rank and combo (audio.js adds the wave's tier), a muffled
    // heartbeat version on the last heart, and up a gear when the boss is down to half
    if (this.state === 'play' && !this.camp && !this.training) {
      const c = this.combo || 0;
      Sound.heat((this.styleRank || 0) * 0.55 + (c >= 5 ? 0.5 : 0) + (c >= 10 ? 0.5 : 0) + (this.pl.power > 0 ? 0.4 : 0));
      Sound.danger(low && this.maxHp > 1);
      if (!this.bossGear) { const b = this.enemies.find(e => e.type === 'boss'); if (b && b.maxHp && b.hp > 0 && b.hp < b.maxHp * 0.5) { this.bossGear = true; Sound.gear(); } }
    } else Sound.danger(false);
    if (low && !this.vign) {
      const key = 'vign_red';
      if (!this.textures.exists(key)) {
        const ct = this.textures.createCanvas(key, 160, 90), c = ct.getContext();
        const g = c.createRadialGradient(80, 45, 28, 80, 45, 95);
        g.addColorStop(0, 'rgba(255,0,40,0)'); g.addColorStop(0.45, 'rgba(255,20,40,0.3)'); g.addColorStop(1, 'rgba(170,0,20,1)');
        c.fillStyle = g; c.fillRect(0, 0, 160, 90); ct.refresh(); ct.setFilter(Phaser.Textures.FilterMode.LINEAR);
      }
      this.vign = this.add.image(0, 0, key).setOrigin(0).setDepth(19.4).setAlpha(0);
    }
    if (this.vign) {
      if (low) {
        this.beatT -= dt;
        if (this.beatT <= 0) { this.beatT = 0.9; Sound.sfx('beat'); }
        const ph = 0.9 - this.beatT, pulse = Math.exp(-ph * 9) + 0.6 * Math.exp(-Math.max(0, ph - 0.18) * 9) * (ph > 0.18 ? 1 : 0);
        this.vign.setDisplaySize(this.W, this.H).setAlpha(0.6 + 0.4 * Math.min(1, pulse));
      } else this.vign.setAlpha(Math.max(0, this.vign.alpha - dt * 2));
    }
  }

  pickWeapon(i) {                                          // 1 / 2 / 3: straight to that gun (if you've got it)
    if (i >= WEAPONS.length || i === this.weaponIdx || !weaponUnlocked(WEAPONS[i], this.levelId)) return;
    this.weaponIdx = (i - 1 + WEAPONS.length) % WEAPONS.length; this.switchWeapon(1);
  }

  switchWeapon(dirn) {
    const n = WEAPONS.length;
    for (let k = 1; k <= n; k++) {
      const i = ((this.weaponIdx + (dirn || 1) * k) % n + n) % n;
      if (!weaponUnlocked(WEAPONS[i], this.levelId)) continue;
      if (i === this.weaponIdx) return;
      this.weaponIdx = i; this.weapon = WEAPONS[i]; this.pl.charging = false; this.pl.charge = 0;
      try { localStorage.setItem('lc_weapon', String(i)); } catch (e) { /* ignore */ }
      this.rig.setWeapon(this.weapon);
      this.pl.fireCd = Math.max(this.pl.fireCd, 0.15);
      this.banner(this.weapon.name);
      this.macText.setText(this.weapon.short);
      this.weaponIcon.setTexture(this.weapon.gunTex);
      Sound.sfx('power'); buzz(20);
      return;
    }
  }

  togglePause() {
    this.paused = !this.paused;
    this.time.paused = this.paused;
    if (this.paused) this.tweens.pauseAll(); else this.tweens.resumeAll();
    Sound.pause(this.paused);
    if (this.paused) {
      this.pauseMenu = makeMenu(this, { title: 'PAUSED', depth: 40, items: [
        { label: () => 'RESUME', act: d => { if (!d) this.togglePause(); } },
        // (v3.141) run-mode test buttons, at the camp only
        ...(this.camp ? [
          { label: () => 'TEST: UNLOCK ALL CAMP', act: d => { if (d) return; Story.unlockAll(); Sound.sfx('power'); this.togglePause(); this.scene.restart({ camp: true }); } },
          { label: () => 'TEST: +500 CRUMBS', act: d => { if (d) return; Meta.addCrumbs(500); Sound.sfx('pickup'); this.togglePause(); this.scene.restart({ camp: true }); } }
        ] : []),
        { label: () => 'CONTROLS', act: d => { if (!d) this.showPauseControls(inputDevice()); } },
        ...optionItems(() => this.applyGfx()),
        { label: () => 'QUIT TO MENU', act: d => { if (!d) { this.togglePause(); this.leaveTo('menu'); } } }
      ] });
    } else if (this.pauseMenu) { this.pauseMenu.destroy(); this.pauseMenu = null; }
  }

  // the controls for whatever you're playing with (cycle through the others with left/right on the SHOW line)
  showPauseControls(dev) {
    const I = (text, color) => ({ info: true, text, color }), back = () => { this.pauseMenu.destroy(); this.paused = false; this.togglePause(); };
    this.pauseMenu.setItems(controlItems(dev, I).concat([
      { label: () => 'SHOW: ' + { kb: 'KEYBOARD', pad: 'CONTROLLER', touch: 'TOUCH' }[dev] + '  >', act: d => { const o = ['kb', 'pad', 'touch']; this.showPauseControls(o[(o.indexOf(dev) + (d || 1) + 3) % 3]); } },
      { label: () => 'BACK', act: d => { if (!d) back(); } }
    ]), 'CONTROLS');
  }

  // graphics setting changed mid-level: drop shader glows if they're now off (lights follow the setting live)
  applyGfx() {
    this.fxApply();                                     // camera bloom, vignette (fx.js)
    if (!Settings.glow) {
      for (const o of this.children.list) {
        try { if (o.preFX) o.preFX.clear(); if (o.postFX) o.postFX.clear(); } catch (e) { /* ignore */ }
        if (o.__glowBase) { const g = o.__glowBase; o.setTexture(g.key); o.setDisplayOrigin(g.dox, g.doy); o.__glowBase = null; }
      }
    }
  }

  readInput() {
    const d = { left: false, right: false, jump: false, fire: false, down: false };
    // touch twin-sticks: each finger is a stick based where it first touched down
    const S = this.sticks; S.move = null; S.aim = null;
    let moveTouched = false;
    if (this.touchUI && this.btn) for (const p of this.input.manager.pointers) {
      if (!p || !p.isDown || (p === this.input.manager.mousePointer && !p.wasTouch)) continue;   // a real mouse isn't a thumbstick
      const ox = p.downX, oy = p.downY;
      if (oy < this.H * 0.28) continue;                                  // the HUD / menu area isn't a stick
      const Bb = this.btn.bash;
      if (Math.hypot(ox - Bb.x, oy - Bb.y) < Bb.r * 1.05) { d.melee = true; continue; }      // the right-hand button = BASH (only if the press starts on it)
      if (this.btn.slow && (Shop.get(this.registry).slowmo > 0 || this.ctT > 0) && Math.hypot(ox - this.btn.slow.x, oy - this.btn.slow.y) < this.btn.slow.r * 1.1) continue;   // (the SLOW button isn't a stick)
      const rad = 46, vx = Math.max(-1, Math.min(1, (p.x - ox) / rad)), vy = Math.max(-1, Math.min(1, (p.y - oy) / rad));
      if (ox < this.W * 0.45) {                                          // MOVE stick
        S.move = { ox, oy, vx, vy }; moveTouched = true; d.mvx = vx; d.mvy = vy;      // (v3.21: the raw stick, for the dodge's double-flick)
        if (vx < -0.3) d.left = true; else if (vx > 0.3) d.right = true;
        if (vy > 0.55 && Math.abs(vy) > Math.abs(vx) * 0.8) d.down = true;            // pull down: duck / drop fast
        // push UP to jump: must be a clear upward push (not a sloppy diagonal while running), and you have to come back
        // down past -0.3 before it can jump again (hysteresis: no accidental double-jumps from thumb wobble)
        const upish = -vy > Math.abs(vx) * 0.6;
        if (this.stickUp) { if (vy > -0.3) this.stickUp = false; } else if (vy < -0.6 && upish) this.stickUp = true;
        if (this.stickUp) d.jump = true;                                 // held up = keep holding jump (jetpack after a beat)
        if (vy < -0.88) d.jetNow = true;                                  // pushed right to the top: jetpack straight away
      } else {                                                           // AIM+FIRE stick: touching fires, dragging aims
        S.aim = { ox, oy, vx, vy };
        d.fire = true; d.reach = Math.max(d.reach || 0, 0.12 + 0.88 * Math.min(1, Math.hypot(vx, vy) / 0.9));   // touch: push the stick further = the spaghetti goes further (a light push is a short lash)
        if (Math.hypot(vx, vy) > 0.35) d.aim = { x: vx, y: vy };
      }
    }
    if (!moveTouched) this.stickUp = false;
    if (this.tapJumpT > 0) { this.tapJumpT -= this.lastDt || 0.016; d.jump = true; }
    if (this.bashReq) { this.bashReq = false; d.melee = true; }
    if (d.fire && !d.fireP) d.fireP = 1;
    if (this.mouseAim && this.pl && this.pl.spr) {                       // mouse aim: point from Chris's gun to the cursor
      const m = this.input.manager.mousePointer, gx = this.pl.spr.x, gy = this.pl.spr.y - 40 * this.zoom;
      const ax = m.x - gx, ay = m.y - gy, len = Math.hypot(ax, ay);
      if (len > 18) d.mouseV = { x: ax / len, y: ay / len };          // (v3.28) only used while firing - otherwise he faces where he walks
      if (m.leftButtonDown()) { d.fire = true; d.fireP = 1; }
      if (m.rightButtonDown()) d.melee = true;
    }
    const k = this.keys;
    if (k) {
      if (k.left.isDown || k.a.isDown) d.left = true;
      if (k.right.isDown || k.d.isDown) d.right = true;
      if (k.space.isDown || k.up.isDown || k.w.isDown) d.jump = true;
      if (k.z.isDown || k.x.isDown || k.j.isDown) { d.fire = true; d.fireP = 1; }
      if (k.down.isDown || k.s.isDown) d.down = true;
      if (k.f.isDown || k.v.isDown || k.k.isDown) d.melee = true;
      if (k.shift.isDown) { d.jump = true; d.jetNow = true; }          // SHIFT: straight onto the jetpack (like LT on a pad)
    }
    const g = Pad.state;
    if (g.connected && g.busy) this.mouseAim = false;               // (v3.28) picked up the pad: stop aiming at a mouse that was nudged once
    if (g.connected) {
      if (!moveTouched && !g.dpad && Math.abs(g.lx || 0) > 0.05) { d.mvx = g.lx; d.mvy = g.ly || 0; d.mvxHi = 0.85; }   // the raw stick, for a strict double-flick dodge
      if (g.left) d.left = true;
      if (g.right) d.right = true;
      if (g.jump) d.jump = true;
      if (g.fire) { d.fire = true; d.fireP = Math.max(d.fireP || 0, g.fireP || 1); d.reach = Math.max(d.reach || 0, g.fireP || 1); }
      if (g.down) d.down = true;
      if (g.melee) d.melee = true;
      if (g.jet) { d.jump = true; d.jetNow = true; }
      if (Settings.padUpJump) {                     // option: push the left stick UP to jump (hold = jetpack, all the way = jet now), like the touch stick
        const ly = g.ly || 0, upish = -ly > Math.abs(g.lx || 0) * 0.6;
        if (this.padUp) { if (ly > -0.3) this.padUp = false; } else if (ly < -0.6 && upish) this.padUp = true;   // (hysteresis: no accidental double jumps)
        if (this.padUp) d.jump = true;
        if (ly < -0.92 && upish) d.jetNow = true;
      }
      if (g.aimOn) { d.aim = { x: g.aimX, y: g.aimY }; d.fire = true; d.fireP = Math.max(d.fireP || 0, g.fireP || 1); }   // twin-stick: aiming fires
    }
    if (d.fire) { d.fireP = d.fireP || 1; d.reach = d.reach || d.fireP; }
    if (d.mouseV && d.fire && !d.aim) d.aim = d.mouseV;
    return d;
  }

  // ---- (v3.01) DOWN A PIT, AND OUT AGAIN - one smooth move instead of a sink-and-teleport:
  //  fall    he slides to the middle of the hole and drops in, arms up, accelerating, gone below the lip
  //  bottom  a muffled THUD down there, a puff of dust out of the hole (a heart lighter)
  //  pop     his rocket boots light up red-hot and he BLASTS out in one smooth arc - a somersault - and lands on the far side
  //          (the side he was heading), boots trailing fire; a moment's grace after
  pitUpdate(dt) {
    const P = this.pl, S = P.pit; if (!S) return;
    S.t += dt; P.vx = 0; P.duck = false; P.thrusting = false; P.firing = 0;
    const C = S.cr, half = C.half * R, eio = u => u < 0.5 ? 2 * u * u : 1 - Math.pow(-2 * u + 2, 2) / 2;
    if (S.st === 'fall') {
      const u = Math.min(1, S.t / 0.42);
      P.theta = wrap(S.x0 + angDiff(C.theta, S.x0) * eio(Math.min(1, u * 1.6)));
      P.h = 0; P.vh = 0; P.sink = 64 * u * u;
      if (u >= 1) { S.st = 'bottom'; S.t = 0; Sound.sfx('bonk'); this.cameras.main.shake(140, 0.008); this.burst(C.theta, -6, 'crumb', 10, 0.9); this.hurt(); P.invuln = Math.max(P.invuln, 2.2); }
    } else if (S.st === 'bottom') {
      P.theta = C.theta; P.h = 0; P.vh = 0; P.sink = 64;
      if (Math.random() < dt * 20) this.burst(C.theta, 0, 'puff', 1, 0.6);
      if (S.t > 0.38) {
        S.st = 'pop'; S.t = 0; Sound.sfx('jump'); Sound.sfx('power'); buzz([30, 20, 60]);
        const dir = Math.sign(angDiff(C.theta, S.x0)) || (P.facing || 1);          // out the far side: the way he was going
        const away = this.chaser ? (Math.sign(angDiff(C.theta, this.chaser.theta)) || dir) : dir;
        S.to = wrap(C.theta + away * (half + 34) / R); S.dir = away; P.facing = away;
      }
    } else if (S.st === 'pop') {
      const D = 0.78, u = Math.min(1, S.t / D), e = eio(u);
      P.theta = wrap(C.theta + angDiff(S.to, C.theta) * e);
      // out of the hole (sink 64 -> 0 over the first third), up over an arc, down onto the far side
      P.sink = 64 * Math.max(0, 1 - u * 3) ** 2;
      P.h = Math.max(0, 118 * Math.sin(Math.PI * Math.min(1, u * 1.05)) * (u < 0.33 ? u / 0.33 : 1));
      P.vh = u < 0.5 ? 200 : -260; P.thrusting = u < 0.55; { const s = Math.max(0, Math.min(1, (u - 0.18) / 0.62)); P.spinA = S.dir * TAU * eio(s); }   // a somersault at the top
      if (Math.random() < dt * 40) this.burst(P.theta, Math.max(0, P.h - P.sink + 2), 'flame', 1, 0.5);
      if (u >= 1) { P.pit = null; P.sink = 0; P.h = 0; P.vh = 0; P.spinA = 0; P.spr.setAlpha(1); P.thrusting = false; this.burst(P.theta, 2, 'crumb', 6, 0.6); Sound.sfx('clunk'); }
    }
    // the boots glow red-hot while he's down there and on the way out
    if (this.rig && this.rig.parts) {
      const hot = S && (S.st === 'bottom' || (S.st === 'pop' && S.t < 0.6)), k = hot ? 0.5 + 0.5 * Math.sin(this.t * 30) : 0;
      if (hot) { const c = Phaser.Display.Color.GetColor(255, 120 + 80 * k, 100 + 60 * k); for (const p of this.rig.parts) p.setTint(c); this.rig.__pitTint = true; }
      else if (this.rig.__pitTint) { this.rig.__pitTint = false; for (const p of this.rig.parts) { if (this.rig.tinted) p.setTint(0xffe9a0); else p.clearTint(); } }
    }
  }

  updatePlayer(dt, inp) {
    const P = this.pl;
    this.lastInp = inp; P.vhPre = P.vh;                  // (v3.19) momentum before this frame's dive/jump changes it
    if (this.fullCam) {                                         // FULL camera: on a SIDE of the planet, holding DOWN walks him down it (like RIGHT),
      const side = Math.abs(Math.cos(this.camLag || 0)) < 0.5;  // and keeps doing so while held, on round underneath
      if (inp.down && !inp.left && !inp.right && (this.downWalk || (side && P.h <= (P.floor || 0) + 1))) {
        if (!this.downWalk) this.downDir = Math.sign(this.camLag || 1);    // down the side = further round, away from the top
        this.downWalk = true; inp = Object.assign({}, inp, { down: false });
      }
      else if (!inp.down) this.downWalk = false;
    } else this.downWalk = false;
    // jump vs down: the most recent press wins while both are held (no fighting / bouncing)
    if (inp.jump && !this.prevJ) P.jumpAt = this.t;
    if (inp.down && !this.prevD) P.downAt = this.t;
    this.prevJ = inp.jump; this.prevD = inp.down;
    P.dropT = Math.max(0, (P.dropT || 0) - dt);
    if (!inp.jump) P.jumpEaten = false;
    if (inp.jump && inp.down) {
      const onLedge = (P.floor || 0) > 0 && P.h <= P.floor + 0.5 && P.vh <= 0;
      if (P.jumpAt >= P.downAt && onLedge && !P.jumpEaten) { P.dropT = 0.35; P.floor = 0; P.h -= 1; P.jumpEaten = true; }   // down + jump on a ledge = drop through it
      inp = Object.assign({}, inp, (P.downAt > P.jumpAt || P.jumpEaten) ? { jump: false } : { down: false });
    } else if (P.jumpEaten) inp = Object.assign({}, inp, { jump: false });
    P.duck = !!inp.down && !inp.jump;                        // on the ground: crouch; in the air: tuck and drop   // crouch: stop, shoot low, smaller target
    const onGround = P.h <= (P.floor || 0) + 0.5 && P.vh <= 0;
    let ax = (inp.right ? 1 : 0) - (inp.left ? 1 : 0);      // crouched: a slow waddle (and steering while dropping)
    if ((this.camp || (typeof Tipsy !== 'undefined' && Tipsy.held())) && typeof Tipsy !== 'undefined' && Tipsy.level() > 0 && !inp.down) ax = Tipsy.steer(ax, this.time.now);   // (v3.121) a pint or two: he staggers (v3.122: all level long, if you blasted off tipsy)
    if (this.fullCam) {                                       // FULL camera: left/right follow the SCREEN. The way round is decided when you
      if (ax && !this.axHeld) {                               // press, and kept while
        const lag = this.camLag || 0, c = Math.cos(lag);
        if (Math.abs(c) > 0.35) this.axFlip = Math.sign(c);    // top half / underneath: left is screen-left
        else this.axFlip = (ax < 0 ? -Math.sign(lag) : Math.sign(lag)) / ax;   // on a SIDE: LEFT climbs back up towards the top, RIGHT carries on down underneath
      }
      this.axHeld = !!ax; ax *= (this.axFlip || 1);           // you hold it, so you can run on round the sides and underneath without flip-flopping
      if (this.downWalk) ax = this.downDir || 1;
    } else this.axFlip = 1;
    if (P.duck && ax) P.facing = ax;

    const squishy = this.def.squish && P.h <= (P.floor || 0) + 0.5 && !(P.floor > 0);         // the brie rind: soft, slidey, sluggish (jet boots don't care)
    if (!(this.def.ocean && P.swim)) P.vx += (ax * CFG.runSpeed * (this.def.runK || 1) * (1 + 0.05 * this.bootLv) * (P.duck && onGround ? 0.38 : 1) * (squishy ? 0.82 : 1) * (1 - 0.3 * (P.charge || 0)) * (P.goop ? 0.2 : (P.suck ? 0.4 : (P.bump ? 0.45 : 1))) * (P.grabbed || P.cheese || P.pitFall > 0 ? 0 : 1) - P.vx) * Math.min(1, dt * ((this.ic && this.iceGrip(P, ax)) || (P.h > 0 ? 6 : (squishy ? 2.4 : 12))));
    if (P.tripT > 0) { P.tripT -= dt; P.vx = Math.max(-110, Math.min(110, P.vx)); }   // (stumbling)
    if (!(this.def.ocean && P.swim)) this.dashUpdate(dt, inp);   // (v3.20) double-tap a direction: DODGE (style.js); (v3.196) not under water
    P.theta = wrap(P.theta + (P.vx / R) * dt);
    if (this.chips && this.chips.length) {               // tortilla chips are solid: you can't run (or be pushed) through them
      this.pinT = Math.max(0, this.pinT - dt);
      for (const C of this.chips) {
        if (!C.alive || P.h >= 52) continue;
        const rel = angDiff(P.theta, C.theta) * R;
        if (Math.abs(rel) < 15 && this.def.gorge) {      // (v2.61) L6: clip a chip and it shatters - Chris TRIPS (a beat of lost speed, no damage). The jalapeno ploughs straight through.
          C.alive = false; C.spr.setVisible(false); this.burst(C.theta, 20, 'crumb', 14, 1.1); this.bang(C.theta, 20, 16); Sound.sfx('clunk');
          if (!this.buffOn('jalapeno')) { P.vx *= 0.15; P.tripT = 0.5; if (P.h <= 0) P.vh = 170; this.rig.ouch(false); this.popup(P.theta, P.h + 80, 'OOF!', '#ffd23f'); this.camKick((P.facing || 1) * 6, 3); buzz(25); }
          continue;
        }
        if (Math.abs(rel) < 15) { const side = Math.sign(rel) || -(P.facing || 1); P.theta = wrap(C.theta + side * 15 / R); if (Math.sign(P.vx) === -side) P.vx = 0; this.pinT = 0.15; this.pinSide = side; }
      }
    }
    if (this.craters && this.craters.length && (this.state === 'play' || this.ppEsc)) {
      const onGround = P.h <= 0.5 && !(P.floor > 0);
      const cr = this.craters.find(c => Math.abs(angDiff(P.theta, c.theta)) < c.half * (c.kind === 'pit' ? 0.8 : 1));
      P.bump = !!(cr && cr.kind === 'bump' && onGround);
      if (cr && cr.kind === 'pit' && onGround && !P.pitFall && !P.pit && P.invuln <= 0) { P.pit = { st: 'fall', t: 0, cr, x0: P.theta }; Sound.sfx('whoosh'); buzz(40); }   // (v3.01) see pitUpdate
    }
    if (P.pitFall > 0) {                                 // down the bottomless pit... then hauled out further along, a heart lighter
      P.pitFall -= dt; P.vx = 0; P.sink = (P.sink || 0) + dt * 160;
      if (P.pitFall <= 0) {
        P.pitFall = 0; P.sink = 0; this.hurt();
        const away = this.chaser ? (Math.sign(angDiff(P.theta, this.chaser.theta)) || 1) : (P.facing || 1);
        const cr = this.craters.find(c => Math.abs(angDiff(P.theta, c.theta)) < c.half * 1.2);
        P.theta = this.def.saucer ? this.saucerEdgeBack() : wrap((cr ? cr.theta : P.theta) + away * ((cr ? cr.half * R : 20) + 26) / R); P.h = 40; P.vh = 320; P.invuln = Math.max(P.invuln, 1.2);
      }
    }
    if (this.def.conveyor && this.state === 'play' && P.h <= 0) {          // the grater floor: the treadmill carries you back...
      P.theta = wrap(P.theta - this.def.conveyor / R * dt);
      if (this.onPlatform(P.theta)) this.bladeT = 0;
      else {                                                                // ...and the bare blades hurt
        this.bladeT -= dt;
        if (this.bladeT <= 0) {
          this.bladeT = 0.7;
          const s = this.screenPos(P.theta, 0);
          this.fxBang.emitParticleAt(s.x, s.y, 10);
          Sound.sfx('zing');
          this.hurt();
        }
      }
    }
    if (ax !== 0) P.facing = ax;
    if (inp.aim) {                                      // twin-stick: face and aim where the right stick points, whatever way you run
      const cl = Math.cos(this.camLag || 0), sl = Math.sin(this.camLag || 0);
      const aimX = inp.aim.x * cl + inp.aim.y * sl, aimY = -inp.aim.x * sl + inp.aim.y * cl;   // (screen -> Chris's own up, when the camera's swung)
      if (Math.abs(aimX) > 0.2) P.facing = aimX > 0 ? 1 : -1;
      const up = Math.atan2(-aimY, Math.abs(aimX));
      P.aimA = Math.max(-Math.PI / 2, Math.min(Math.PI / 2, up));          // anywhere from straight down to straight up
    } else P.aimA = (P.aimA || 0) * Math.max(0, 1 - dt * 10);

    const hPrev = P.h;
    P.floor = this.floorAt(P.theta, P.h);
    const grounded = P.h <= P.floor && P.vh <= 0;
    // quicksand goop: sink in, crawl along, and the first couple of jumps only squelch you up a little (or hop then jet out)
    const pool = (this.goops && this.goops.length && P.floor === 0 && P.h <= 1 && this.state === 'play') ? this.goops.find(g => Math.abs(angDiff(P.theta, g.theta)) < g.half) : null;
    const stringy = this.def.goopMode === 'string';
    P.cheeseFree = Math.max(0, (P.cheeseFree || 0) - dt);
    if (pool && !P.goop) {
      P.stuck = 2; Sound.sfx('squelch'); this.goopSplash(P.theta); buzz(30);
      if (stringy && P.cheeseFree <= 0) {                // molten mozzarella: stretchy strands GRAB you. Mash jump x3 before it burns.
        P.cheese = { pool, burnT: 1.3, ph: rnd(0, 6) }; P.mash = 0; Sound.sfx('stretch');
        if (!this.goopTip) { this.goopTip = true; this.banner('STRING CHEESE!'); }
      } else if (!this.goopTip && !stringy) { this.goopTip = true; this.banner('STUCK IN THE GOOP!'); }
    }
    if (P.cheese) {
      P.vx = 0; P.vh = Math.min(P.vh, 0);
      if (inp.jump && P.fuel > 0) { P.fuel = Math.max(0, P.fuel - dt * 0.9); P.mash = (P.mash || 0) + dt * 2.2; if (Math.random() < dt * 20) this.burst(P.theta, 6, 'flame', 1, 0.5); }   // ...or hold jump to burn jetpack fuel and rip out
      P.cheese.burnT -= dt;
      if (P.cheese.burnT <= 0) { P.cheese.burnT = 1.3; this.hurt(); Sound.sfx('hiss'); this.burst(P.theta, 10, 'flame', 6, 0.6); }
      if (P.mash >= 3 || !pool) {                        // TORE FREE: the strands snap and fling him up
        P.cheese = null; P.mash = 0; P.cheeseFree = 0.7; P.vh = 480; P.h = Math.max(P.h, 1); P.jetArmed = true; P.holdT = CFG.jetHoldDelay + 1;
        Sound.sfx('stretch'); Sound.sfx('jump'); buzz(30); for (let k = 0; k < 10; k++) this.burst(P.theta, 12, this.def.goopBub || 'goopbub', 1, 1.2);
      }
    }
    P.goop = !!pool;
    const edgeK = pool ? Math.max(0, Math.min(1, (1 - Math.abs(angDiff(P.theta, pool.theta)) / pool.half) * 4)) : 0;   // shallower at the very edges, so feet never poke out below
    P.sink = pool ? Math.min(18 * edgeK, (P.sink || 0) + dt * 26) : Math.max(0, (P.sink || 0) - dt * 90);
    if (this.def.squish && !pool) {                     // sink into the fuzz a little when standing on the rind
      const onRind = grounded && !(P.floor > 0);
      if (onRind && !P.wasOnRind) { for (let k = 0; k < 6; k++) { const im = this.add.image(0, 0, 'blob').setDepth(7.7).setTint(0xf4f0ff).setAlpha(0.8); im.bsx = im.bsy = rnd(0.3, 0.6); this.parts.push({ theta: P.theta, h: 2, vt: rnd(-90, 90), vh: rnd(40, 110), life: 0.4, spr: im }); } }
      P.wasOnRind = onRind; P.sink = onRind ? Math.min(5, (P.sink || 0) + dt * 30) : Math.max(0, (P.sink || 0) - dt * 60);
    }
    P.jumpBufT = Math.max(0, (P.jumpBufT || 0) - dt); P.coyT = grounded ? CFG.coyoteTime : Math.max(0, (P.coyT || 0) - dt);
    if (inp.jump && !P.jumpWas) {
      if (P.grabbed || P.cheese) {
        P.mash = (P.mash || 0) + 1; this.burst(P.theta, P.h + 10, 'spark', 3, 0.5);
        if (P.grabbed && P.mash >= 2) { const fe = P.grabbed; this.releaseGrab(false); P.vh = 400; P.jetArmed = true; this.frogFlip(fe); this.banner('BROKE FREE!'); Sound.sfx('jump'); Sound.say('hup', { force: true }); buzz(30); }   // the second press tears him free, right then
      } else P.jumpBufT = CFG.jumpBuffer;
    }     // jumps fire on the PRESS (buffered), not while held: no accidental bunny-hops
    P.jumpWas = !!inp.jump;
    if (P.jumpBufT > 0 && (grounded || P.coyT > 0) && P.vh <= 0) {
      if (P.goop && P.stuck > 0) { P.vh = CFG.jumpV * 0.42; P.stuck--; Sound.sfx('squelch'); this.goopSplash(P.theta); }   // glorp: only a little hop
      else { P.vh = CFG.jumpV * (1 + 0.035 * this.bootLv); Sound.sfx('jump'); if (P.goop) this.goopSplash(P.theta); }
      P.jetArmed = false; P.holdT = 0; P.jumpBufT = 0; P.coyT = 0;
      if (P.goop) { P.jetArmed = true; P.holdT = CFG.jetHoldDelay + 1; }      // out of the goop, holding jump lights the boots at once (they just struggle)
      if (!grounded) P.h = Math.max(P.h, P.floor || 0);
    }
    if (!grounded && inp.jump) { P.holdT = (P.holdT || 0) + dt; if (P.holdT > CFG.jetHoldDelay || inp.jetNow) P.jetArmed = true; }   // keep holding jump: the jetpack kicks in after a beat
    else if (!inp.jump) P.holdT = CFG.jetHoldDelay + 1;                                                                                // (a fresh press in mid-air lights it at once)
    P.springT = Math.max(0, (P.springT || 0) - dt);
    if (!inp.jump && P.vh > 320 && !(P.springT > 0)) P.vh = 320;      // release early = shorter hop (not off a spring: L5.5's croutons)
    if (!grounded && !inp.jump) P.jetArmed = true; // let go in mid-air, then hold again to light the jetpack

    if (P.bounceT > 0) P.bounceT -= dt;
    P.diving = !grounded && !!inp.down && !(P.bounceT > 0);  // duck in mid-air = tuck and drop fast (cuts the jetpack); not while bouncing off a big one
    P.thrusting = !grounded && inp.jump && P.jetArmed && P.fuel > 0 && !P.diving && !(this.def.ocean && P.h < WL - 4);   // (no jet under water: it stuttered on and off)
    if (P.thrusting !== this.jetOn) { this.jetOn = P.thrusting; Sound.jet(P.thrusting); }
    // goop suction: just above a pool the muck clings to the jet boots - weak thrust, slow climb, and it drags you back down
    const suck = (this.goops && this.goops.length && P.h < 46 && P.floor === 0 && !this.def.goopMode) ? this.goops.some(g => Math.abs(angDiff(P.theta, g.theta)) < g.half * 1.05) : false;
    if (suck && P.thrusting && Math.random() < dt * 14) { const im = this.add.image(0, 0, this.def.goopBub || 'goopbub').setDepth(7.7); this.parts.push({ theta: P.theta + rnd(-0.02, 0.02), h: P.h, vt: rnd(-40, 40), vh: rnd(-60, 20), life: 0.4, spr: im }); }
    P.suck = suck;
    if (suck && !this.def.goopMode) P.vh -= 320 * dt;
    if (P.thrusting) {
      const jal = this.buffOn('jalapeno'), rb = this.buffOn('boots') || jal;
      if (jal) {                                         // JALAPENO BOOST: a roaring green-hot jet and a flame trail that scorches what's behind
        P.vh = Math.max(P.vh, Math.min(CFG.jetMaxV * 1.7, P.vh + CFG.jetAccel * 0.6 * dt));
        if (Math.random() < dt * 40) { const im = this.add.image(0, 0, 'flame').setDepth(6.9).setTint(Math.random() < 0.5 ? 0x8aff4a : 0xffa21a); this.parts.push({ theta: wrap(P.theta - (P.facing || 1) * rnd(4, 20) / R), h: P.h + rnd(-4, 8), vt: -(P.facing || 1) * rnd(40, 120), vh: rnd(-160, -60), life: rnd(0.3, 0.5), spr: im }); }
        for (const e of this.enemies) if (e.type !== 'boss' && Math.abs(angDiff(e.theta, P.theta)) * R < 34 && e.h + e.ch < P.h + 6 && e.h + e.ch > P.h - 80) { e.hp -= 4 * dt; e.burn = 1.5; }
      }
      P.vh = Math.max(P.vh, Math.min(CFG.jetMaxV * (rb ? 1.45 : 1) * (suck ? 0.3 : 1), P.vh + CFG.jetAccel * (rb ? 1.35 : 1) * (suck ? 0.85 : 1) * dt));   // (never slows a bounce down)
      P.fuel = rb ? 1 : Math.max(0, P.fuel - CFG.jetDrain * (1 - 0.1 * this.bootLv) * dt);
      this.jetFlames(2);
    } else if (grounded) {
      P.fuel = Math.min(1, P.fuel + CFG.jetRegen * (1 + 0.12 * this.bootLv) * dt);
    } else {                                                   // gliding with the jet off: a slow trickle back after half a second
      P.airRegenT = (P.airRegenT || 0) + dt;
      if (P.airRegenT > 0.5) P.fuel = Math.min(1, P.fuel + CFG.jetRegen * 0.3 * dt);
    }
    if (P.thrusting) P.airRegenT = 0;

    if (this.def.ocean) this.oceanSwim(P, inp, dt);      // L7: under the water, swim (armada.js)
    P.vh -= this.gAt(P.theta) * dt * (P.diving ? 3.2 : 1) * (P.swim ? 0.2 : 1);
    if (P.diving && P.vh > -220) P.vh = -220;                // kill the upward float straight away
    if (P.diving) P.vh = Math.max(P.vh, -900);
    P.h += P.vh * dt;
    const ceilH = this.def.jetCeil ? this.def.jetCeil : this.cave && this.cave.ring > 0 ? (this.caveHoleAt(this.cave.ring - 1, P.theta) ? 1e9 : this.def.cave.rings[this.cave.ring].ceil - 50) : CFG.jetCeiling;      // in the cave: the tunnel roof (open under a hole)
    if (P.h >= ceilH) { P.h = ceilH; if (P.vh > 0) P.vh = 0; }
    const fl2 = this.floorAt(P.theta, hPrev);
    if (P.h <= fl2) {
      if (P.diving && P.vh < -420) { this.cameras.main.shake(90, 0.006); this.burst(P.theta, fl2 + 4, 'spark', 8, 0.8); Sound.sfx('jump'); buzz(25); }   // ground-pound thud
      P.h = fl2; P.floor = fl2; if (P.vh < 0) P.vh = 0;
    }

    P.invuln = Math.max(0, P.invuln - dt);

    // Mac-Grinder: hold FIRE (Z/X on keyboard). Pasta gauge drains per shot and refills when you let off.
    P.fireCd -= dt;
    P.ammoHold = Math.max(0, P.ammoHold - dt);
    if (P.overheat && P.ammo >= CFG.ammoRestart && !(P.jam && P.jam.t < 1.6 && P.bashT <= 0 && !P.grabbed)) P.overheat = false;   // (the jam lasts at least long enough for a shake and two thumps)
    const tgt = CFG.aimAssist ? this.pickTarget() : null;
    const want = !P.grabbed && ((CFG.autoFire && tgt) || inp.fire);
    this.jamUpdate(dt);      // caught on a rat's tongue: the gun's useless (he waves it about)
    const W = this.weapon;
    // ---- MELEE: gun-butt bash (Halo style). B / F / V / right-click / the BASH button. Never automatic.
    P.bashCd = Math.max(0, P.bashCd - dt);
    // (no auto-bash: it only ever happens when you press BASH)
    if (inp.melee && P.bashCd <= 0 && P.bashT <= 0 && this.state === 'play') this.startBash();
    if (P.bashT > 0) {
      this.parryCheck();                                                     // (v3.16) the opening of the swing parries shots
      P.bashT = Math.max(0, P.bashT - dt);
      const k = 1 - P.bashT / CFG.bashTime;                                  // 0 -> 1 through the swing
      // 1) SWING: the gun whips ~120 degrees anticlockwise round the grip - barrel up and back, butt swinging
      //    forward into whatever's in front - with a lunge and a lean (the hit lands at the end of the swing)
      // 2) a split-second hold at the hit, 3) SNAP back to normal
      const SW = -2.1;                                                     // about 120 degrees
      if (P.upperAnim) {                                                   // (v3.22) the UPPERCUT: cock the gun down and back, then whip it UP past his face, arm high, leaning back
        const pose = (a, y, x, l, s) => { P.bashA = a; P.bashY = y; P.bashX = x; P.bashLean = l; P.bashSpin = s; };
        const W0 = [0.75, 7, -7, 0.22, 0.55], W1 = [-1.65, -15, 5, -0.24, -1.95], mix = (A, B, e) => pose(...A.map((v, i) => v + (B[i] - v) * e));
        if (k < 0.18) mix([0, 0, 0, 0, 0], W0, 1 - Math.pow(1 - k / 0.18, 2));
        else if (k < 0.4) mix(W0, W1, 1 - Math.pow(1 - (k - 0.18) / 0.22, 3));
        else if (k < 0.56) mix(W1, W1, 0);
        else if (k < 0.86) { const q = (k - 0.56) / 0.3; mix(W1, [0, 0, 0, 0, 0], q * q * (3 - 2 * q)); }
        else pose(0, 0, 0, 0, 0);
      }
      else if (k < 0.36) { const q = k / 0.36, e = 1 - Math.pow(1 - q, 3);
        P.bashSpin = SW * e; P.bashX = 10 * e; P.bashY = 2 * e; P.bashA = 0.1 * e; P.bashLean = 0.16 * e;
        P.theta = wrap(P.theta + (P.facing || 1) * 230 / R * dt); }         // lunge into it
      else if (k < 0.48) { P.bashSpin = SW - 0.06; P.bashX = 10; P.bashY = 2; P.bashA = 0.1; P.bashLean = 0.16; }
      else if (k < 0.82) { const q = (k - 0.48) / 0.34, e = q * q * (3 - 2 * q);
        P.bashSpin = (SW - 0.06) * (1 - e); P.bashX = 10 * (1 - e); P.bashY = 2 * (1 - e); P.bashA = 0.1 * (1 - e); P.bashLean = 0.16 * (1 - e); }
      else { P.bashSpin = 0; P.bashX = 0; P.bashY = 0; P.bashA = 0; P.bashLean = 0; }
      if (!P.bashHit && k >= 0.33) { P.bashHit = true; this.bashHit(); }
    } else { P.bashA = 0; P.bashX = 0; P.bashY = 0; P.bashSpin = 0; P.bashLean = 0; P.upperAnim = false; }
    const sauceK = this.buffOn('sauce') ? 0.4 : 1;        // HOT SAUCE: every gun's gauge lasts 2.5x as long and refills twice as fast (and what it hits burns)
    const canShoot = this.state === 'play' || (this.state === 'rescue' && this.relics.some(q => q.hp > 0));     // (after a boss, only while there's a churn to smash)
    P.beamOn = !!(W.beam && want && !P.overheat && P.bashT <= 0 && canShoot);
    if (W.beam) {                                       // Spaghetti Spinner: a continuous stream instead of shots
      P.beamReach = (P.beamReach || 1) + ((W.reachMin + (1 - W.reachMin) * (inp.reach || 1)) - (P.beamReach || 1)) * Math.min(1, dt * 10);   // trigger pressure / drag = reach
      if (P.beamOn) {
        P.firing = 0.12;
        {
          P.ammo = Math.max(0, P.ammo - W.drain * dt * sauceK); P.ammoHold = CFG.ammoDelay;
          if (P.ammo <= 0) { P.overheat = true; P.beamOn = false; this.gunJam(); }
        }
        P.beamT = (P.beamT || 0) - dt;
        if (P.beamT <= 0) { P.beamT = W.tick; Sound.sfx(W.sfx); if (Pad.state.connected) Pad.pulse(110, 0.15, 0.45); }
        this.beamSim(W, dt); this.beamHit(W, dt);         // the whip, and whatever it's passing through (every frame)
      } else P.whip = null;
    } else if (W.charge) {                              // Swiss-Shot: HOLD to charge (ball grows, Chris slows), RELEASE to fire
      const ok = canShoot && !P.overheat && P.bashT <= 0;
      if (want && ok && P.fireCd <= 0) {
        if (!P.charging) { P.charging = true; P.charge = 0; P.chargeSnd = 0; P.chargeFull = false; P.chargeAim = null; P.throwK = inp.reach || 1; }
        P.throwK = Math.max(inp.reach || 1, (P.throwK || 1) - dt * 1.3);     // how hard the stick / trigger is pushed = how FAR it will be thrown (eases down, so letting go to fire doesn't kill the throw)
        if (inp.aim) P.chargeAim = { facing: P.facing, aimA: P.aimA || 0, t: this.time.now };   // remember where it was aimed (the stick may be let go to fire)
        P.charge = Math.min(1, P.charge + dt / W.chargeTime);    // charges with TIME alone; the push sets the distance
        P.chargeSnd -= dt;
        if (P.charge < 1 && P.chargeSnd <= 0) { P.chargeSnd = 0.13; Sound.sfx('charge', P.charge); if (Pad.state.connected) Pad.pulse(60, 0.1 + 0.5 * P.charge, 0.2 + 0.4 * P.charge); }
        if (P.charge >= 1 && !P.chargeFull) { P.chargeFull = true; Sound.sfx('charged'); buzz(40); this.addLight(this.muzzle ? this.muzzle.theta : P.theta, this.muzzle ? this.muzzle.h : P.h + 40, 80, 0xffe27a, 1, 0.3); }
      } else if (P.charging) {                          // let go: fire it
        P.charging = false;
        // letting go of the aim stick (or button) is what fires it, so by now the aim has gone and he'd face the way he's
        // running: fire it where it was AIMED while charging instead
        if (P.chargeAim && !inp.aim && this.time.now - P.chargeAim.t < 400) { P.facing = P.chargeAim.facing; P.aimA = P.chargeAim.aimA; }
        P.chargeAim = null;
        if (ok) this.fireCharged(Math.max(0.2, P.charge), tgt);
        P.charge = 0;
      }
    } else if (P.fireCd <= 0 && want && !P.overheat && P.bashT <= 0) {
      const pr = W.pressure ? (inp.fireP || 1) : 1;      // Mac-Grinder: light trigger = slower, shorter shots
      this.fire(tgt, W.pressure ? { speedK: 0.6 + 0.4 * pr, lifeK: 0.6 + 0.4 * pr } : null);
      P.fireCd = this.weapon.interval / (W.pressure ? 0.45 + 0.55 * pr : 1) * (this.lv <= 1 ? 1.12 : 1);
      {
        P.ammo = Math.max(0, P.ammo - this.weapon.ammo * sauceK);
        P.ammoHold = CFG.ammoDelay;
        if (P.ammo <= 0) { P.overheat = true; this.gunJam(); }
      }
    }
    if (P.ammoHold <= 0) P.ammo = Math.min(1, P.ammo + CFG.ammoRegen * dt * (this.buffOn('sauce') ? 2 : 1));
  }

  // release a charged Swiss-Shot: everything scales with the charge (c = 0.2 .. 1)
  fireCharged(c, tgt) {
    const P = this.pl, W = this.weapon, lv = this.lv, LB = W.lvBlast[lv];
    this.fire(tgt, { ploughDmg: 3 + 6 * c, speedK: (0.65 + 0.75 * c) * (0.42 + 0.58 * Math.min(1, P.throwK || 1)), scaleK: 0.45 + 0.95 * c, blast: W.blast * (0.45 + 0.85 * c) * LB, blastDmg: W.blastDmg * (0.4 + 1.0 * c) * LB, bossDmg: W.bossDmg * (0.4 + 1.0 * c) * LB, angleK: 0.85 + 0.25 * c,
      bounce: lv >= 2 && c > 0.55 ? 2 : 1, cluster: c > 0.7 ? (lv >= 4 ? 6 : lv >= 3 ? 4 : 0) : 0, miniBounce: lv >= 4 ? 1 : 0 });     // it skips along the ground bursting as it goes; big ones split into a cluster
    P.fireCd = W.interval;
    {
      P.ammo = Math.max(0, P.ammo - W.ammo * (0.5 + 0.9 * c) * (this.buffOn('sauce') ? 0.4 : 1)); P.ammoHold = CFG.ammoDelay;
      if (P.ammo <= 0) { P.overheat = true; this.gunJam(); }
    }
    if (c > 0.6) { this.camKick(-(P.facing || 1) * 6 * c, 0); P.vx -= (P.facing || 1) * 160 * c; buzz(Math.round(30 + 40 * c)); }   // a big one kicks back
  }

  // comic impact on a bash: a spinning pixel star flash and a "BONK!" that pops up and drifts off
  // tier (v3.100): 2 = sweet spot (a big gold CRACK! and a double star), 0 = sour (a small grey tap), else the normal BONK
  bashPop(theta, h, tier) {
    const s = this.screenPos(theta, h), z = this.zoom, sw = tier === 2, so = tier === 0;
    const star = this.add.image(s.x, s.y, 'px_star').setDepth(9.5).setScale(0.5 * z).setTint(sw ? 0xfff0a0 : 0xffffff).setBlendMode(Phaser.BlendModes.ADD).setAlpha(so ? 0.5 : 1);
    this.tweens.add({ targets: star, scale: (sw ? 7 : so ? 2 : 4.2) * z, angle: 90, alpha: 0, duration: sw ? 360 : 260, ease: 'Quad.easeOut', onComplete: () => star.destroy() });
    if (sw) { const s2 = this.add.image(s.x, s.y, 'px_star').setDepth(9.5).setScale(0.4 * z).setTint(0xffffff).setBlendMode(Phaser.BlendModes.ADD).setAngle(45);
      this.tweens.add({ targets: s2, scale: 4.5 * z, angle: -45, alpha: 0, duration: 300, ease: 'Quad.easeOut', onComplete: () => s2.destroy() }); }
    const words = sw ? ['CRACK!', 'SMASH!', 'KA-POW!'] : so ? ['tap', 'tik', 'plip'] : ['BONK!', 'THWACK!', 'BOP!', 'WHAM!'];
    const t = this.add.text(s.x, s.y - 18 * z, words[(this.bashN = (this.bashN || 0) + 1) % words.length], { fontFamily: PIXEL, fontSize: Math.round((sw ? 16 : so ? 8 : 11) * z) + 'px', color: sw ? '#fff0a0' : so ? '#b8b0c8' : '#ffd23f', stroke: '#1a1020', strokeThickness: Math.max(3, Math.round(4 * z)) })
      .setOrigin(0.5).setDepth(9.6).setScale(0.4).setAngle(-8 + Math.random() * 16);
    this.tweens.add({ targets: t, scale: 1.15, duration: 120, ease: 'Back.easeOut' });
    this.tweens.add({ targets: t, y: t.y - 26 * z, alpha: 0, delay: 260, duration: 380, ease: 'Quad.easeIn', onComplete: () => t.destroy() });
  }

  // ================================================================= timed power-ups (see BUFFS in levels.js)
  buffOn(k) { const b = this.pl && this.pl.buff; return !!(b && b.kind === k); }

  startBuff(k) {
    const P = this.pl, B = BUFFS[k];
    if (P.buff) this.endBuff(true);
    Sound.sfx('power'); Sound.boost(); buzz([20, 30, 20, 30, 60]); this.bang(P.theta, P.h + 24, 26);   // (v3.96) the band kicks up for four bars
    this.banner(B.name + (B.t ? '\n' + B.t + ' SECONDS!' : '')); this.addScore(300);
    this.addLight(P.theta, P.h + 30, 140, B.col, 1, 0.5);
    if (k === 'moo') { this.mooBomb(); return; }
    P.buff = { kind: k, t: B.t, max: B.t, charges: k === 'shield' ? 3 : 0 };
    if (k === 'giant') this.cameras.main.shake(300, 0.01);
  }

  endBuff(quiet) {
    const P = this.pl; if (!P.buff) return;
    const k = P.buff.kind; P.buff = null;
    if (!quiet && BUFFS[k] && BUFFS[k].t) this.banner(BUFFS[k].name.replace('!', '') + ' WORN OFF');
    if (this.buffFx) { this.buffFx.forEach(o => o.destroy()); this.buffFx = null; }
    if (this.slowRect) this.slowRect.setVisible(false);
    if (k === 'giant') P.invuln = Math.max(P.invuln, 1);           // a moment's grace as he shrinks back
    Sound.sfx('flap');
  }

  updateBuff(dt) {
    const P = this.pl, b = P.buff;
    if (P.power > 0) {                                           // the Parmesan Power-Up runs down too
      P.power -= dt;
      if (P.power <= 0) { P.power = 0; Sound.sfx('flap'); this.banner('GUN BACK TO LEVEL ' + this.lv); P.lvFlash = 1.2; }
      else if (P.power <= 3 && Math.ceil(P.power) !== Math.ceil(P.power + dt)) { Sound.sfx('blip'); this.popup(P.theta, P.h + 116, String(Math.ceil(P.power)), '#fff3a0', true); }
    }
    if (!b) return;
    const was = Math.ceil(b.t); b.t -= dt;
    if (b.t > 0 && b.t <= 3 && Math.ceil(b.t) !== was) { Sound.sfx('blip'); this.popup(P.theta, P.h + 116, String(Math.ceil(b.t)), '#ff7a5a', true); }   // 3, 2, 1...
    if (b.kind === 'giant') {                                    // stomp stomp: flattens anything small he walks into
      for (const e of this.enemies) if (e.type !== 'boss' && e.hp > 0 && Math.abs(angDiff(e.theta, P.theta)) * R < 46 && e.h < 100) { e.hp = 0; this.burst(e.theta, e.h + 10, 'spark', 8, 1); }
      this.stepT -= dt;
      if (Math.abs(P.vx) > 60 && P.h <= (P.floor || 0) + 1 && this.stepT <= 0) { this.stepT = 0.3; this.cameras.main.shake(90, 0.007); Sound.sfx('clunk'); this.burst(P.theta, 2, 'crumb', 5, 0.7); }
      this.reapEnemies();
    }
    if (b.t <= 0) this.endBuff();
  }

  // the visible side of the power-ups: orbiting fondue, rat ears, the slow-mo wash and the HUD timer
  drawBuff() {
    const P = this.pl, b = P.buff, z = this.zoom;
    // the HUD timers: one chip per thing running (Parmesan Power, then the timed power-up), under the portrait.
    // A ring round each icon empties as it runs down, with the seconds left beneath; it flashes in the last quarter.
    if (!this.buffIcon) {
      this.buffIcon = [0, 1].map(() => this.add.image(0, 0, 'power').setDepth(20.7).setVisible(false));
      this.buffSecs = [0, 1].map(() => this.add.text(0, 0, '', { fontFamily: PIXEL, fontSize: '8px', color: '#ffffff', stroke: '#1a1020', strokeThickness: 3 }).setOrigin(0.5, 0).setDepth(20.7).setVisible(false));
      this.buffBarG = this.add.graphics().setDepth(20.6);
    }
    this.buffBarG.clear();
    const chips = [];
    if (P.power > 0) chips.push({ tex: 'power', col: 0xfff3a0, t: P.power, max: CFG.powerT });
    if (b && b.max) chips.push({ tex: BUFFS[b.kind].tex, col: BUFFS[b.kind].col, t: b.t, max: b.max, n: b.kind === 'shield' ? b.charges : 0 });
    for (let i = 0; i < 2; i++) {
      const c = chips[i], im = this.buffIcon[i], tx = this.buffSecs[i];
      if (!c || this.state === 'intro') { im.setVisible(false); tx.setVisible(false); continue; }
      const x = 30 + i * 46, y = 100, r = 18, frac = Math.max(0, Math.min(1, c.t / c.max));
      const flash = frac < 0.25 && Math.floor(this.t * 8) % 2;
      this.buffBarG.fillStyle(0x1a1020, 0.85).fillCircle(x, y, r + 3);
      this.buffBarG.lineStyle(3, 0x3a2f5a, 1).strokeCircle(x, y, r);
      this.buffBarG.lineStyle(3, flash ? 0xffffff : c.col, 1).beginPath().arc(x, y, r, -Math.PI / 2, -Math.PI / 2 + TAU * frac, false).strokePath();
      const fr = this.textures.getFrame(c.tex), sz = fr ? Math.max(fr.width, fr.height) : 20;
      im.setTexture(c.tex).setPosition(x, y).setScale(24 / sz).setVisible(!flash || frac > 0.1);
      tx.setText(Math.ceil(c.t) + 's' + (c.n ? ' x' + c.n : '')).setPosition(x, y + r + 4).setVisible(true).setColor(frac < 0.25 ? '#ff7a5a' : '#ffffff');
    }
    // ...and over Chris's head: a bar that drains, with the icon and the seconds, so it's obvious it won't last
    if (!this.buffHead) { this.buffHead = this.add.graphics().setDepth(9.5); this.buffHeadIm = this.add.image(0, 0, 'power').setDepth(9.6); this.buffHeadTx = this.add.text(0, 0, '', { fontFamily: PIXEL, fontSize: '8px', color: '#ffffff', stroke: '#1a1020', strokeThickness: 3 }).setOrigin(0, 0.5).setDepth(9.6); }
    this.buffHead.clear();
    const hb = b && b.max ? { kind: b.kind, t: b.t, max: b.max, tex: BUFFS[b.kind].tex, col: BUFFS[b.kind].col } : P.power > 0 ? { t: P.power, max: CFG.powerT, tex: 'power', col: 0xfff3a0 } : null;
    const showHead = hb && this.state === 'play';
    this.buffHeadIm.setVisible(!!showHead); this.buffHeadTx.setVisible(!!showHead);
    if (showHead) {
      const q = this.screenPos(P.theta, P.h + 100 * this.giantK), fr = Math.max(0, hb.t / hb.max), low = hb.t < 3, fl = low && Math.floor(this.t * 8) % 2, col = hb.col;
      const bw = 46, bh = 6, bx = q.x - bw / 2 + 8, by = q.y - bh / 2;
      this.buffHead.fillStyle(0x1a1020, 0.85).fillRect(bx - 2, by - 2, bw + 4, bh + 4);
      this.buffHead.fillStyle(0x3a2f5a, 1).fillRect(bx, by, bw, bh);
      this.buffHead.fillStyle(fl ? 0xffffff : low ? 0xff5a3a : col, 1).fillRect(bx, by, bw * fr, bh);
      this.buffHead.fillStyle(0xffffff, 0.35).fillRect(bx, by, bw * fr, 2);
      const fr2 = this.textures.getFrame(hb.tex), sz = fr2 ? Math.max(fr2.width, fr2.height) : 20;
      this.buffHeadIm.setTexture(hb.tex).setPosition(bx - 11, q.y).setScale(16 / sz * (low ? 1 + 0.15 * Math.sin(this.t * 20) : 1));
      this.buffHeadTx.setText(Math.ceil(hb.t) + 's').setPosition(bx + bw + 5, q.y).setColor(low ? '#ff7a5a' : '#ffffff');
    }
    if (!b) return;
    if (b.kind === 'shield') this.drawShield(b);
    if (b.kind === 'disguise') {
      if (!this.buffFx) this.buffFx = [this.add.image(0, 0, 'pu_ears').setDepth(7.5)];
      const hd = this.rig.head.getWorldTransformMatrix();
      this.buffFx[0].setPosition(hd.tx, hd.ty - 25 * z * this.giantK).setScale(z * 1.1 * this.giantK).setRotation(hd.rotation);   // up on top, either side of the hat
    }
    if (b.kind === 'slowmo') {
      if (!this.slowRect) this.slowRect = this.add.rectangle(0, 0, this.W, this.H, 0x7a6aff, 0.13).setOrigin(0).setDepth(19).setBlendMode(Phaser.BlendModes.ADD);
      this.slowRect.setSize(this.W, this.H).setVisible(true).setAlpha(0.2 + 0.05 * Math.sin(this.t * 6));
    }
  }

  // FONDUE SHIELD: a wobbling bubble of molten cheese round Chris. The rim runs and drips, a sheen slides over it, and the
  // three charges orbit it as glowing gobs (passing behind him and in front). A hit ripples it, flings cheese and bursts a gob.
  drawShield(b) {
    const P = this.pl, z = this.zoom, gk = this.giantK || 1;
    if (!this.buffFx) this.buffFx = [this.add.graphics().setDepth(6.6), this.add.graphics().setDepth(7.62), this.add.graphics().setDepth(7.63).setBlendMode(Phaser.BlendModes.ADD),
      ...[0, 1, 2].map(() => this.add.image(0, 0, 'fondue'))];
    const [gB, gF, gA] = this.buffFx, t = this.t, dtR = Math.min(0.05, this.game.loop.delta / 1000);
    gB.clear(); gF.clear(); gA.clear();
    const c = this.screenPos(P.theta, P.h + 35 * gk), ft = this.screenPos(P.theta, P.h - 60), dl = Math.hypot(ft.x - c.x, ft.y - c.y) || 1, dnx = (ft.x - c.x) / dl, dny = (ft.y - c.y) / dl;   // (dn: towards the ground)
    const age = b.max - b.t, grow = Math.min(1, age / 0.35), pop = grow < 1 ? 1 + 0.35 * Math.sin(grow * Math.PI) : 1;
    b.hitT = Math.max(0, (b.hitT || 0) - dtR); const hk = b.hitT / 0.45;                                     // the wobble after a hit
    const dying = b.t < 2.5 && Math.floor(t * 9) % 2 === 0, al = dying ? 0.45 : 1;
    const Rr = 54 * gk * z * grow * pop, wobA = 0.035 + 0.16 * hk, N = 40, pts = [];
    const rad = a => Rr * (1 + wobA * Math.sin(a * 3 + t * 5.2) + wobA * 0.7 * Math.sin(a * 5 - t * 7.1) + 0.02 * Math.sin(a * 2 + t * 2));
    const dnA = Math.atan2(dny, dnx);
    for (let i = 0; i <= N; i++) { const a = TAU * i / N, r = rad(a) * (1 + 0.07 * Math.max(0, Math.cos(a - dnA)));   // it sags a little at the bottom
      pts.push({ x: c.x + Math.cos(a) * r, y: c.y + Math.sin(a) * r }); }
    // behind Chris: the far wall of the bubble
    gB.fillStyle(0xe89a18, 0.13 * al).fillPoints(pts, true); gB.lineStyle(Math.max(2, 5 * z), 0xb86a08, 0.55 * al).strokePoints(pts, true);
    // in front: a thin skin of cheese, the thick running rim, and the sheen
    gF.fillStyle(0xf0b030, (0.05 + 0.2 * hk) * al).fillPoints(pts, true);
    gF.lineStyle(Math.max(3, 6.5 * z), 0x8a4a08, 0.9 * al).strokePoints(pts, true);
    gF.lineStyle(Math.max(2, 4 * z), hk > 0.5 ? 0xffffff : 0xeaa21e, al).strokePoints(pts, true);
    gF.lineStyle(Math.max(1, 1.2 * z), 0xffe08a, 0.7 * al).strokePoints(pts.map(q => ({ x: c.x + (q.x - c.x) * 0.955, y: c.y + (q.y - c.y) * 0.955 })), true);
    for (const [a0, w, o] of [[t * 0.9, 0.7, 0.86], [t * 0.9 + 0.95, 0.22, 0.86], [-t * 0.6 + 3.4, 0.4, 0.8]]) {      // sheen: bright arcs sliding round inside the rim
      const hp = []; for (let i = 0; i <= 8; i++) { const a = a0 + w * i / 8; hp.push({ x: c.x + Math.cos(a) * rad(a) * o, y: c.y + Math.sin(a) * rad(a) * o }); }
      gF.lineStyle(Math.max(1.5, 2.6 * z), 0xfff6d8, 0.6 * al).strokePoints(hp);
    }
    // cheese running off the bottom: drips that swell on the rim, stretch and let go
    for (let k = 0; k < 4; k++) {
      const ph = (t * 0.55 + k * 0.27) % 1, a = dnA + (k - 1.5) * 0.42, r = rad(a) * (1 + 0.07 * Math.max(0, Math.cos(a - dnA))), bx = c.x + Math.cos(a) * r, by = c.y + Math.sin(a) * r;
      const len = (ph < 0.75 ? ph / 0.75 : 1) * 11 * z * gk, fall = ph > 0.75 ? (ph - 0.75) / 0.25 : 0, ex = bx + dnx * (len + fall * 26 * z), ey = by + dny * (len + fall * 26 * z);
      if (!fall) { gF.lineStyle(Math.max(2, 3.4 * z), 0x8a4a08, al).lineBetween(bx, by, ex, ey); gF.lineStyle(Math.max(1, 2 * z), 0xffc23a, al).lineBetween(bx, by, ex, ey); }
      gF.fillStyle(0x8a4a08, al * (1 - fall)).fillCircle(ex, ey, (2.2 + 1.6 * Math.min(1, ph / 0.75)) * z + 1); gF.fillStyle(0xffd23a, al * (1 - fall)).fillCircle(ex, ey, (2.2 + 1.6 * Math.min(1, ph / 0.75)) * z);
    }
    // warm glow, and the ripple ring thrown off by a hit
    gA.fillStyle(0xffa020, (0.045 + 0.02 * Math.sin(t * 4)) * al).fillCircle(c.x, c.y, Rr * 1.3);
    if (hk > 0) { gA.lineStyle(Math.max(2, 7 * hk * z), 0xfff3a0, hk).strokeCircle(c.x, c.y, Rr * (1.05 + 0.9 * (1 - hk))); gA.fillStyle(0xfff3a0, 0.16 * hk).fillCircle(c.x, c.y, Rr); }
    // the charges: gobs of fondue on a tilted orbit, with a tail of smaller ones
    for (let i = 0; i < 3; i++) {
      const o = this.buffFx[3 + i], a = t * 3.2 + i * TAU / 3, front = Math.sin(a) > 0, on = i < b.charges;
      const ox = Math.cos(a) * Rr * 1.08, oy = Math.sin(a) * Rr * 0.34 - ox * 0.25, k = (front ? 1.25 : 0.85) * gk * grow;
      o.setVisible(on && !dying).setDepth(front ? 7.66 : 6.55).setPosition(c.x + ox, c.y + oy).setScale(1.5 * k * z).setRotation(0);
      if (on) for (let j = 1; j <= 4; j++) { const a2 = a - j * 0.17, x2 = Math.cos(a2) * Rr * 1.08, y2 = Math.sin(a2) * Rr * 0.34 - x2 * 0.25; (Math.sin(a2) > 0 ? gF : gB).fillStyle(0xffc23a, 0.6 * (1 - j / 5) * al).fillCircle(c.x + x2, c.y + y2, (5 - j) * 0.9 * k * z); }
    }
    if (Math.random() < dtR * 5) this.macDrip(wrap(P.theta + rnd(-26, 26) * gk / R), P.h + rnd(0, 14), rnd(-20, 20), rnd(-10, 30));   // real drips falling from it
  }
  shieldHit() {                                           // (called when the shield soaks a hit)
    const P = this.pl, b = P.buff; if (!b) return;
    b.hitT = 0.45;
    for (let k = 0; k < 12; k++) { const an = TAU * k / 12; this.macDrip(P.theta, P.h + 30, Math.cos(an) * rnd(120, 260), Math.sin(an) * rnd(120, 260) + 120); }
    this.addLight(P.theta, P.h + 30, 130, 0xffd23f, 1, 0.3); this.camPunch(0.02);
  }

  // Bessie's Moo Bomb: a giant ghostly Bessie moos everything small off the screen
  mooBomb() {
    const P = this.pl;
    Sound.sfx('moo'); Sound.sfx('boom'); this.cameras.main.flash(300, 255, 255, 255); this.cameras.main.shake(500, 0.014); buzz([60, 40, 120]);
    const s = this.screenPos(P.theta, P.h + 60);
    const g = this.add.image(s.x, s.y, 'bessie').setDepth(19).setBlendMode(Phaser.BlendModes.ADD).setScale(this.zoom).setAlpha(0.9);
    this.tweens.add({ targets: g, scale: this.zoom * 9, alpha: 0, duration: 900, ease: 'Quad.easeOut', onComplete: () => g.destroy() });
    for (const e of this.enemies) {
      if (Math.abs(angDiff(e.theta, P.theta)) > 1.3) continue;
      if (e.type === 'boss') { e.hp -= 25; e.flash = 0.1; e.spr.setTintFill(0xffffff); } else e.hp = 0;
    }
    this.clearEBullets();
    this.reapEnemies();
  }

  startBash() {
    const P = this.pl;
    P.bashT = CFG.bashTime; P.bashCd = CFG.bashCd; P.bashHit = false; P.charging = false; P.charge = 0; P.parried = false; P.upper = false; P.upperAnim = false;
    // (v3.19) DOWN + BASH follows your momentum: on the way DOWN it's a SPIKE; standing still or on the way UP it's an UPPERCUT
    P.spikeArm = !!(this.lastInp && this.lastInp.down && P.h > (P.floor || 0) + 8 && (P.vhPre !== undefined ? P.vhPre : P.vh) < -40 && !(P.vhPre > 0 && P.vh === -220));
    if (this.lastInp && this.lastInp.down && !P.spikeArm && this.uppercutStart) this.uppercutStart();
    Sound.sfx('swish');
    if (this.def.fondue) this.fondueBash();                                           // L5.5: a swipe parts a curtain of cheese
    if (P.overheat && !this.bashTipShown) { this.bashTipShown = true; this.banner('OUT OF PASTA!'); }
  }

  // how much damage a hit does: rat-frogs are slime-shielded (0) except when attacking / pouncing / stunned (x2)
  hitK(e, th, h) {
    if (e.ai === 'milkmaid') return this.mmHitK(e, th, h);
    if (e.type === 'ppguard') return this.ppHitK(e);
    if (e.ai === 'colossus') return this.colHitK(e, th, h);         // L9: the Royal Guard's tower shield
    if (e.ai === 'magmagolem') return this.mgHitK(e, th, h);   // crust plates soak shots until they break   // act 2: her heart is the weak spot
    if (e.ai === 'wheel' && e.core) return 0.12;           // the gooey core shrugs off normal shots: charge up and hit the eye
    if (e.type === 'mgolem') {                          // charred crust armour: half damage, chips flying, until it cracks open
      if (!e.hot && e.hp < e.maxHp * 0.5) { e.hot = true; e.spr.setTexture('mgolem_hot'); bakedGlow(e.spr, 0xff8a2a, 2, 6); this.burst(e.theta, e.h + 30, 'crumb', 14, 1.2); Sound.sfx('crash'); this.banner('ARMOUR CRACKED!'); }
      if (!e.hot && Math.random() < 0.5) { const im = this.add.image(0, 0, 'db_rock').setDepth(6).setTint(0x2a1a10); im.bsx = im.bsy = rnd(0.8, 1.4); this.parts.push({ theta: e.theta, h: e.h + rnd(15, 50), vt: rnd(-140, 140), vh: rnd(120, 260), life: 0.6, spr: im, rot: 0, rv: rnd(-8, 8) }); }
      return e.hot ? 1.3 : 0.5;
    }
    if (e.kind === 'welder') return (Math.sign(angDiff(this.pl.theta, e.theta)) || 1) === e.face && e.state !== 'flame' ? 0 : 1;   // riot shield faces you (it drops its guard while torching)
    if (e.kind === 'drone') return e.state === 'stuck' ? 2 : 1;
    if (e.kind !== 'frog') return 1;
    if (e.state === 'stun') return 2;                            // flipped over: wide open
    return (e.state === 'lash' || e.state === 'grab' || e.state === 'pounce' || e.state === 'goop') ? 1.5 : 0;   // attacking or stuck in goop: no shield
  }
  // a shot glances off a shield (frog slime, riot shields...): it ricochets away up into the air, harmless and green,
  // and a bubble of shield flashes round the enemy so it's obvious the hit didn't count
  deflect(e, theta, h, b) {
    if (b) {
      const away = -Math.sign(b.vt) || Math.sign(angDiff(b.theta, e.theta)) || 1, sp = Math.max(240, Math.hypot(b.vt, b.vh) * 0.6), a = rnd(0.55, 1.1);
      b.bt = b.theta; b.bh = b.h; b.vt = away * sp * Math.cos(a); b.vh = sp * Math.sin(a); b.wob = 0; b.grav = 700; b.deflected = true;
      b.age = Math.max(b.age, (b.life || CFG.bulletLife) - 0.45); b.spr.setTint(0x9fffb0).setAlpha(0.75);
    }
    if ((e.plinkT || 0) > this.t) return;
    e.plinkT = this.t + 0.12;
    this.burst(theta, h, 'spark', 3, 0.5); Sound.sfx('clang');
    e.spr.setTintFill(0xc8ffd0); e.flash = 0.05;
    const sp = this.screenPos(e.theta, e.h + e.ch), rr = (e.r + 10) * this.zoom, ring = this.add.graphics().setDepth((e.spr.depth || 5) + 0.3);
    ring.lineStyle(3, 0x9fffb0, 0.9).strokeEllipse(0, 0, rr * 2.2, rr * 1.9); ring.lineStyle(1, 0xffffff, 0.8).strokeEllipse(0, 0, rr * 1.9, rr * 1.6);
    ring.setPosition(sp.x, sp.y);
    this.tweens.add({ targets: ring, alpha: 0, scale: 1.25, duration: 260, onComplete: () => ring.destroy() });
    if (!this.slimeTip) { this.slimeTip = true; this.banner('SLIME SHIELD!'); }
  }
  // Chris tears free: the tongue snaps back and yanks the rat clean off its feet: it's flung up, somersaults, and
  // lands flat on its back with its legs kicking in the air, dizzy, before it rolls back over (1.7 s: free hits)
  frogFlip(e) {
    if (this.pl.grabbed === e) this.releaseGrab(false);
    e.state = 'stun'; e.stunT = 1.15; e.tongue = 0; e.flip = { t: 0, dir: -(e.lashDir || 1), landed: false };
    e.vh = 300; e.leapV = -(e.lashDir || 1) * 70; e.spr.setOrigin(0.5, 0.5); e.lift = 23 * (e.spr.bsy || 1.22);
    Sound.sfx('squeak'); Sound.sfx('bonk'); this.burst(e.theta, 20, 'spark', 8, 0.8); this.hitStop = Math.max(this.hitStop || 0, 0.05);
  }
  frogStun(e, t) {
    if (this.pl.grabbed === e) this.releaseGrab(false);
    e.state = 'stun'; e.stunT = t; e.tongue = 0; e.leapV = 0; e.spr.setFlipY(true);
  }
  releaseGrab(chomped) {
    const P = this.pl, e = P.grabbed; if (!e) return;
    P.grabbed = null; P.mash = 0;
    if (e.hp > 0 && (e.state === 'grab' || e.state === 'lash')) { e.state = 'sit'; e.lashCd = 1.6; e.tongueOut = 0; }
    if (chomped) { const away = Math.sign(angDiff(P.theta, e.theta)) || 1; P.theta = wrap(P.theta + away * 26 / R); P.vh = 380; P.vx = away * 220; }
  }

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
    e.dir = (e.state === 'approach' && Math.abs(off) > 30) ? Math.sign(off) : dirP;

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
    } else if (e.state === 'stun' && e.flip) {                     // the somersault (frogFlip)
      const Fp = e.flip; Fp.t += dt; e.stunT -= dt;
      if (!Fp.landed) {
        e.roll = Fp.dir * Math.PI * 3 * Math.min(1, Fp.t / 0.5);    // one and a half turns, ending on its back
        if (e.h <= 0 && Fp.t > 0.15) { Fp.landed = true; e.roll = Math.PI; e.leapV = 0; Sound.sfx('squelch'); this.burst(e.theta, 4, 'crumb', 8, 0.8); this.cameras.main.shake(80, 0.004); e.spr.hsq = 1; }
      } else {
        e.leapV = 0; e.roll = Math.PI + Math.sin(Fp.t * 14) * 0.08;  // rocking on its back
        if (Math.random() < dt * 5) this.burst(e.theta, 34, 'spark', 1, 0.4);   // dizzy stars
      }
      if (e.stunT <= 0) {                                         // rolls back onto its feet with a hop
        e.flip = null; e.roll = 0; e.lift = 0; e.spr.setOrigin(0.5, ENEMY.frog.oy); e.state = 'sit'; e.vh = 220; e.lashCd = Math.max(e.lashCd, 0.8); Sound.sfx('squeak');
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
    if (e.h <= 0) { e.h = 0; if (e.vh < 0) e.vh = 0; if (e.state === 'approach') e.leapV *= 0.5; }
    // which frame: leaping in the air, crouched just before a hop, mouth open for the tongue, blinking now and then
    let fr = 'frog';
    if (e.state === 'tell' || e.state === 'lash' || e.state === 'grab') { const tw = e.state === 'grab' && Math.floor(this.t * 14 + e.seed) % 3 === 0; fr = e.low ? (tw ? 'frog_open_ct' : 'frog_open_c') : (tw ? 'frog_open_t' : 'frog_open'); }   // (the pupil twitches while it reels you in)
    else if (e.h > 2 || e.state === 'pounce') fr = e.vh < -60 && e.h > 2 ? 'frog_fall' : 'frog_leap';   // rising: stretched out; falling: legs swung forward
    else if (e.state === 'approach' && (e.hopT || 0) < 0.08) fr = 'frog_crouch';
    else if (e.state === 'stun' || e.state === 'goop') fr = 'frog_blink';
    else if ((e.t + e.seed * 3) % 3.2 < 0.14) fr = 'frog_blink';
    if (e.spr.texture.key !== fr) e.spr.setTexture(fr);
    // body language: low tell = squat flat, high tell = rear up tall
    if (e.state === 'tell') { const k = e.sacK; e.spr.sqx = e.low ? 1 + 0.22 * k : 1 - 0.1 * k; e.spr.sqy = e.low ? 1 - 0.3 * k : 1 + 0.28 * k; }
    else if (e.state === 'lash' || e.state === 'grab') { const strain = e.state === 'grab' ? Math.sin(this.t * 42) * 0.04 : 0; e.spr.sqx = (e.low ? 1.3 : 1.08) + strain; e.spr.sqy = (e.low ? 0.7 : 1.2) - strain; }   // hunched and straining
    else if (e.state === 'stun' && e.flip && e.flip.landed) { e.spr.sqx = 1 + 0.07 * Math.sin(e.t * 32); e.spr.sqy = 1 - 0.05 * Math.sin(e.t * 32 + 1); }   // legs kicking in the air
    else if (e.state === 'goop') { e.spr.sqx = 1.15 + 0.06 * Math.sin(e.t * 18); e.spr.sqy = 0.62 + 0.06 * Math.sin(e.t * 18 + 1); }   // sunk to the armpits, struggling
    else { e.spr.sqx = 1; e.spr.sqy = 1 + Math.max(0, Math.min(0.15, e.vh / 3500)); }
  }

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
  }

  // ================================================================== THE CAVE (level 8 test): a labyrinth inside the planet
  // Rings nested inside each other: the surface, two tunnel rings, and the core chamber where Bessie is wired into a
  // milking pump. Each ring has a floor (its radius) and a roof. Holes in a floor drop you into the ring below (and you
  // can jetpack back up through them); rock walls block the tunnels so the way on is round the long way: right in one
  // ring, back left in the next. The pump thumps on the beat and every thump sends a cheese wave out of the outlet in
  // the ring you're in (LOW = jump, HIGH = duck, the tunnel glows where it'll be a beat early; walls stop them).
  // The core is filling with cheese: get to Bessie before it's full. Roof valves vent it.
  caveRing(i) { return this.def.cave.rings[i]; }
  caveAbs(o) { return wrap(this.caveHole.theta + o); }
  updateCave(dt) {
    const P = this.pl, CV = this.def.cave;
    if (!this.caveHole) this.caveHole = { theta: wrap(P.theta + (CV.holeOff || 0.6)), half: 28 / R };
    if (!this.cave) this.cave = { ring: 0, t: 0, vent: 0, fill: 0, cheeseH: 0, beatT: 0, beatN: 0, next: null, won: false,
      valves: CV.rings.flatMap((rg, ri) => (rg.valves || []).map(o => ({ ring: ri, theta: this.caveAbs(o), hp: 3, alive: true }))) };
    const C = this.cave, ring = C.ring, RG = this.caveRing(ring);
    if (!(this.pp && this.pp.fall)) { this.camSlide = (this.camSlide || 0) * Math.max(0, 1 - dt * 7); if (Math.abs(this.camSlide) < 0.5) this.camSlide = 0; }   // (v3.203: not while Parmesan Prime's collapse is driving it)
    { const Rz = R * this.zoom; this.cy = this.groundY + Rz + this.camSlide;          // the camera follows Chris down/up the rings
      this.visHalf = Math.min(Math.asin(Math.min(1, (this.W / 2) / Rz)), Math.acos(Math.max(-1, Math.min(1, (this.cy - this.H) / Rz)))); this.visArc = R * this.visHalf; }
    if (ring > 0) C.t += dt;
    // the core fills with cheese
    const core = CV.rings[CV.rings.length - 1];
    if (C.won) C.vent += dt * 25;
    const f = Math.max(0, Math.min(1, (C.t - C.vent) / CV.fillT)) ** 1.6;
    C.fill = f; C.cheeseH = f * (core.ceil - 55);
    // dropping through a floor hole / rising up through a roof hole
    if (ring < CV.rings.length - 1 && P.h < -14) this.caveMove(ring + 1);
    else if (ring > 0 && P.h > RG.ceil - 30 && P.vh > 0 && this.caveHoleAt(ring - 1, P.theta)) this.caveMove(ring - 1);
    if (C.ring === 0) return;                                   // up on the surface: nothing else
    // rock walls in the tunnel
    for (const w of (this.caveRing(C.ring).walls || [])) {
      const wt = this.caveAbs(w), d = angDiff(P.theta, wt) * R;
      if (Math.abs(d) < 18) { P.theta = wrap(wt + Math.sign(d || -(P.vx || 1)) * 18 / R); P.vx = 0; }
    }
    // the pump's beat
    const RGc = this.caveRing(C.ring), beat = 60 / 118, every = RGc.every || 4;
    if (!C.won && RGc.outlet !== undefined) {
      C.beatT += dt;
      if (C.beatT >= beat) {
        C.beatT -= beat; C.beatN++;
        if (C.next && C.beatN === C.next.at) {
          for (const dir of [-1, 1]) this.caveWave(C.next.kind, dir);
          if (C.next.double) { const k2 = C.next.kind === 'low' ? 'high' : 'low'; this.time.delayedCall(330, () => { if (this.cave && !this.cave.won) for (const dir of [-1, 1]) this.caveWave(k2, dir); }); }
          Sound.sfx('beat'); Sound.sfx('squelch'); this.cameras.main.shake(70, 0.004); buzz(15);
          C.thump = 1; C.next = null;
        }
        if (!C.next && C.beatN % every === every - 1) { C.next = { at: C.beatN + 1, kind: Math.random() < 0.5 ? 'low' : 'high', double: !!RGc.doubles && Math.random() < 0.45 }; Sound.sfx('blip'); }
      }
    }
    C.thump = Math.max(0, (C.thump || 0) - dt * 4);
    // the core: wading in cheese, reaching Bessie, or running out of time
    if (RGc.core) {
      if (P.h < C.cheeseH) { P.vx *= Math.max(0, 1 - dt * 6); if (P.vh < 0) P.vh *= 0.92; if (C.cheeseH - P.h > 14) this.hurt(); }
      if (!C.won && Math.abs(angDiff(P.theta, this.caveAbs(RGc.bessie))) * R < 40) {
        C.won = true; this.clearEBullets(); this.bossDown = true;
        Sound.sfx('moo'); Sound.sfx('power'); this.cameras.main.flash(300, 255, 240, 180);
        this.banner('BESSIE UNPLUGGED!\nTHE CHEESE IS DRAINING...');
        this.time.delayedCall(2600, () => { if (this.state === 'play') this.finishWin(); });
      }
    }
    if (!C.won && f >= 1 && !C.flooded) {
      C.flooded = true; this.banner('BESSIE\'S UNDER THE CHEESE!'); Sound.sfx('crash'); this.cameras.main.shake(600, 0.02);
      this.time.delayedCall(900, () => { if (this.state === 'play') { P.invuln = 0; P.hp = 0; this.die(); } });
    }
  }
  caveHoleAt(ri, theta) { const RG = this.caveRing(ri), h = RG.hole; if (h === undefined) return false; return Math.abs(angDiff(theta, ri === 0 ? this.caveHole.theta : this.caveAbs(h))) < (ri === 0 ? this.caveHole.half : 28 / R); }
  caveMove(to) {
    const P = this.pl, C = this.cave, from = C.ring, CV = this.def.cave;
    const Rf = from === 0 ? (this.def.radius || 420) : CV.rings[from].R, Rt = to === 0 ? (this.def.radius || 420) : CV.rings[to].R;
    C.ring = to; R = Rt;
    if (to > from) { P.h = CV.rings[to].ceil - 40; P.vh = Math.min(P.vh, -120); }       // drop in from the roof of the ring below
    else { P.h = 2; P.vh = Math.max(P.vh, 380); }                                         // pop up out of the hole into the ring above
    this.camSlide = (to > from ? 1 : -1) * Math.abs(Rf - Rt) * this.zoom + (this.camSlide || 0);
    this.clearEBullets(); C.next = null;
    const under = to > 0;                                                                // surface scenery only on the surface
    if (this.planetImg) this.planetImg.setVisible(!under);
    for (const q of this.props) { q.hidden = under; q.spr.setVisible(!under); if (q.halo) q.halo.setVisible(!under); }
    for (const q of this.ledgeSprs || []) { if (q.spr) q.spr.setVisible(!under); for (const x of (q.extras || [])) if (x.setVisible) x.setVisible(!under); }
    if (!this.caveBessie) { this.caveBessie = this.add.image(0, 0, 'bessie').setOrigin(0.5, 1).setDepth(6.2); this.caveBessie.bsx = this.caveBessie.bsy = 0.9; }
    Sound.sfx(to > from ? 'whoosh' : 'jump');
    if (to > from && !C['seen' + to]) { C['seen' + to] = true; this.banner(CV.rings[to].core ? 'THE CORE!' : (to === 1 ? 'IT\'S DARK DOWN HERE...' : 'DEEPER...')); }
  }
  caveWave(kind, dir) {
    const RG = this.caveRing(this.cave.ring), o = this.caveAbs(RG.outlet);
    const b = this.addEBullet('cwave', wrap(o + dir * 24 / R), kind === 'low' ? 8 : 40, dir * 230, 0, 10, 7);
    b.spr.setFlipX(dir < 0); b.spinV = 0; b.caveWave = kind;
  }
  caveWallHit(theta) { for (const w of (this.caveRing(this.cave.ring).walls || [])) if (Math.abs(angDiff(theta, this.caveAbs(w))) * R < 12) return true; return false; }
  caveValveHit(b) {
    const C = this.cave; if (!C || C.ring === 0) return false;
    if (this.caveWallHit(b.theta)) { this.burst(b.theta, b.h, 'spark', 2, 0.4); return true; }   // shots stop at rock walls
    const ceil = this.caveRing(C.ring).ceil;
    for (const V of C.valves) {
      if (!V.alive || V.ring !== C.ring || dist2(b.theta, b.h, V.theta, ceil - 16) > 20 * 20) continue;
      V.hp--; this.burst(V.theta, ceil - 16, 'spark', 4, 0.5); Sound.sfx('clang');
      if (V.hp <= 0) { V.alive = false; C.vent += 22; this.burst(V.theta, ceil - 16, 'spark', 16, 1.2); Sound.sfx('hiss'); this.banner('VALVE VENTED!\nTHE CHEESE DROPS'); this.addScore(500); }
      return true;
    }
    return false;
  }
  // where to head next in this ring (the hole down, or Bessie), and which way round is open (walls block one way)
  caveTarget() {
    const C = this.cave, RG = this.caveRing(C.ring), P = this.pl;
    const tgt = C.ring === 0 ? this.caveHole.theta : this.caveAbs(RG.core ? RG.bessie : RG.hole);
    const d = angDiff(tgt, P.theta), blocked = (dir, span) => (RG.walls || []).some(w => { const a = angDiff(this.caveAbs(w), P.theta) * dir; return a > 0 && a < span; });
    let dir = Math.sign(d) || 1, span = Math.abs(d);
    if (C.ring > 0 && blocked(dir, span)) { dir = -dir; span = TAU - span; }
    return { theta: tgt, dir };
  }
  drawCave() {
    if (!this.caveG) { this.caveG = this.add.graphics().setDepth(4.5); this.caveFg = this.add.graphics().setDepth(7.65); this.caveTxt = this.add.text(0, 0, '', { fontFamily: PIXEL, fontSize: '8px', color: '#ffd23f', stroke: '#1a1020', strokeThickness: 3 }).setOrigin(0.5).setDepth(21); }
    const g = this.caveG, fg = this.caveFg, z = this.zoom, P = this.pl, t = this.t, cx = this.cx, cy = this.cy, C = this.cave, CV = this.def.cave;
    g.clear(); fg.clear(); this.caveTxt.setVisible(false);
    if (!C || !this.caveHole) return;
    const rot = -P.theta, ring = C.ring;
    const polar = (th, rad) => ({ x: cx + rad * Math.sin(th + rot), y: cy - rad * Math.cos(th + rot) });
    const wedge = (th, half, r0, r1, col, a) => {             // a shaft / wall: a slice of an annulus
      const pts = [], n = 6;
      for (let k = 0; k <= n; k++) pts.push(polar(th + (k / n * 2 - 1) * half, r1));
      for (let k = n; k >= 0; k--) pts.push(polar(th + (k / n * 2 - 1) * half, r0));
      g.fillStyle(col, a === undefined ? 1 : a).fillPoints(pts, true);
    };
    const Rs = (this.def.radius || 420);
    if (ring === 0) {                                           // on the surface: the hole down, with a bobbing DROP IN
      const H = this.caveHole, pts = [], n = 12;
      for (let k = 0; k <= n; k++) pts.push(this.screenPos(wrap(H.theta + (k / n * 2 - 1) * H.half), 1));
      for (let k = n; k >= 0; k--) pts.push(this.screenPos(wrap(H.theta + (k / n * 2 - 1) * H.half * 0.85), -30 * Math.sin(k / n * Math.PI) - 6));
      fg.fillStyle(0x0a0402, 1).fillPoints(pts, true);
      fg.lineStyle(2 * z, 0xffd23f, 0.6 + 0.4 * Math.sin(t * 6)).beginPath(); pts.slice(0, n + 1).forEach((p, i) => i ? fg.lineTo(p.x, p.y) : fg.moveTo(p.x, p.y)); fg.strokePath();
      const a = this.screenPos(H.theta, 70 + Math.sin(t * 5) * 8);
      if (a.vis) { fg.fillStyle(0xffd23f, 1).fillTriangle(a.x - 8, a.y - 6, a.x + 8, a.y - 6, a.x, a.y + 8); this.caveTxt.setVisible(true).setText('DROP IN!').setPosition(a.x, a.y - 16); }
      return;
    }
    // the rock, with every ring's tunnel cut out of it (outer to inner), then shafts, walls, cheese, valves, the pump
    g.fillStyle(0xb8862a, 1).fillRect(0, 0, this.W, this.H);
    for (let k = 0; k < 900; k++) {                             // Swiss holes in the rock (only the ones in view get drawn)
      const th = (k * 0.6180339887 * TAU) % TAU; if (Math.abs(angDiff(th, P.theta)) > this.visHalf + 0.05) continue;
      const rr = (Rs - 30 - (k * 53) % 560) * z, r2 = (6 + (k * 13) % 18) * z, p = polar(th, rr);
      g.fillStyle(0x7a5418, 1).fillCircle(p.x, p.y, r2); g.fillStyle(0x5a3a0e, 1).fillCircle(p.x + r2 * 0.2, p.y + r2 * 0.2, r2 * 0.7);
    }
    CV.rings.forEach((RG, ri) => {
      if (ri === 0) return;
      g.fillStyle(0x1a0e04, 1).fillCircle(cx, cy, (RG.R + RG.ceil) * z);
      g.fillStyle(ri === ring ? 0x2e1a0a : 0x22140a, 1).fillCircle(cx, cy, (RG.R + RG.ceil - 5) * z);
      if (RG.core && C.cheeseH > 0.5) { g.fillStyle(0xffb52a, 1).fillCircle(cx, cy, (RG.R + C.cheeseH) * z); g.lineStyle(2 * z, 0xfff0a0, 1).strokeCircle(cx, cy, (RG.R + C.cheeseH - 1) * z); }
      g.fillStyle(0xd8a838, 1).fillCircle(cx, cy, RG.R * z); g.fillStyle(0xc89428, 1).fillCircle(cx, cy, (RG.R - 4) * z);
    });
    // shafts: the hole in each floor, down through the rock to the ring below (the surface hole too)
    CV.rings.forEach((RG, ri) => {
      if (RG.hole === undefined || ri >= CV.rings.length - 1) return;
      const below = CV.rings[ri + 1], top = ri === 0 ? Rs + 2 : RG.R + 2, th = ri === 0 ? this.caveHole.theta : this.caveAbs(RG.hole);
      wedge(th, 28 / Math.max(1, (top + below.R) / 2), (below.R + below.ceil - 4) * z, top * z, ri + 1 === ring || ri === ring ? 0x2e1a0a : 0x22140a);
    });
    // rock walls blocking the tunnels
    CV.rings.forEach((RG, ri) => { for (const w of (RG.walls || [])) { wedge(this.caveAbs(w), 12 / RG.R, (RG.R - 2) * z, (RG.R + RG.ceil + 2) * z, 0xb8862a); wedge(this.caveAbs(w), 7 / RG.R, RG.R * z, (RG.R + RG.ceil) * z, 0x8a6418); } });
    const RG = this.caveRing(ring);
    if (C.next) { const low = C.next.kind === 'low'; g.lineStyle(26 * z, low ? 0xff8a2a : 0x5ce1ff, 0.18 + 0.12 * Math.sin(t * 30)).strokeCircle(cx, cy, (RG.R + (low ? 8 : 40)) * z); }
    // the outlet the waves come from, in this ring
    if (RG.outlet !== undefined) { const o = this.caveAbs(RG.outlet), p = this.screenPos(o, RG.ceil - 10), q = this.screenPos(o, RG.ceil + 6), pul = 1 + (C.thump || 0) * 0.4; if (p.vis) { fg.lineStyle(8 * z * pul, 0x3a3a48, 1).lineBetween(q.x, q.y, p.x, p.y); fg.fillStyle(0xffd23f, 1).fillCircle(p.x, p.y, 6 * z * pul); } }
    // Bessie in the core, wired into the pump
    const core = CV.rings[CV.rings.length - 1], bth = this.caveAbs(core.bessie);
    if (ring === CV.rings.length - 1) {
      this.caveBessie.setVisible(true); this.place(this.caveBessie, bth, C.won ? Math.abs(Math.sin(t * 8)) * 10 : Math.min(30, C.cheeseH * 0.4), 0);
      const pp = this.screenPos(bth, 0);
      if (pp.vis && !C.won) for (const o of [-14, 14]) { const a2 = this.screenPos(wrap(bth + o / R), 30), b2 = this.screenPos(wrap(bth + o * 2.5 / R), core.ceil); fg.lineStyle(6 * z, 0x3a3a48, 1).lineBetween(a2.x, a2.y, b2.x, b2.y); fg.lineStyle(3 * z, 0xffd23f, 1).lineBetween(a2.x, a2.y, b2.x, b2.y); }
    } else if (this.caveBessie) this.caveBessie.setVisible(false);
    // valves
    for (const V of C.valves) {
      if (!V.alive || V.ring !== ring) continue;
      const p = this.screenPos(V.theta, RG.ceil - 16), q = this.screenPos(V.theta, RG.ceil); if (!p.vis) continue;
      fg.lineStyle(5 * z, 0x5a6272, 1).lineBetween(q.x, q.y, p.x, p.y);
      fg.fillStyle(0x1a1020, 1).fillCircle(p.x, p.y, 10 * z); fg.fillStyle(V.hp === 3 ? 0xd62828 : 0xff8a5a, 1).fillCircle(p.x, p.y, 8 * z);
      fg.lineStyle(2 * z, 0xffffff, 0.9).lineBetween(p.x - 6 * z, p.y, p.x + 6 * z, p.y).lineBetween(p.x, p.y - 6 * z, p.x, p.y + 6 * z);
    }
  }
  drawCaveHud() {
    const C = this.cave; if (!C || !this.caveG) return;
    const g = this.caveG, fg = this.caveFg, z = this.zoom, P = this.pl, t = this.t, RG = this.caveRing(C.ring);
    if (C.ring > 0) {
    // HUD: how full the core is, and which way to go
      const bw = 170, bx = this.W / 2 - bw / 2, by = 42, hg = this.hudG;
      hg.fillStyle(0x1a1020, 1).fillRect(bx - 2, by - 2, bw + 4, 12); hg.fillStyle(0xc9cde0, 1).fillRect(bx - 1, by - 1, bw + 2, 10); hg.fillStyle(0x0c0a24, 1).fillRect(bx, by, bw, 8);
      hg.fillStyle(C.fill > 0.75 && Math.floor(t * 6) % 2 ? 0xff5a3a : 0xffb52a, 1).fillRect(bx, by, bw * C.fill, 8);
      this.caveTxt.setVisible(true).setText(C.won ? 'DRAINING!' : 'BESSIE\'S DROWNING IN CHEESE  ' + Math.round(C.fill * 100) + '%').setPosition(this.W / 2, by + 18);
      const T = this.caveTarget(), tp = this.screenPos(T.theta, 0);
      if (!tp.vis || tp.x < 30 || tp.x > this.W - 30) {
        const side = T.dir, ax = side > 0 ? this.W - 22 : 22, ay = this.groundY - 40;
        hg.fillStyle(0x1a1020, 1).fillTriangle(ax + side * 14, ay, ax - side * 8, ay - 13, ax - side * 8, ay + 13);
        hg.fillStyle(0xffd23f, 1).fillTriangle(ax + side * 10, ay, ax - side * 5, ay - 9, ax - side * 5, ay + 9);
      } else if (!RG.core) { const p = this.screenPos(T.theta, 40 + Math.sin(t * 5) * 6); fg.fillStyle(0xffd23f, 1).fillTriangle(p.x - 7, p.y - 5, p.x + 7, p.y - 5, p.x, p.y + 7); }
      }
    this.drawCaveMap();
  }
  // the cave map in the corner: the rings, their walls and holes, where Chris is, and Bessie
  drawCaveMap() {
    if (!this.landscape) return;
    const g = this.hudG, C = this.cave, CV = this.def.cave, P = this.pl, t = this.t;
    const bx = this.W - 58, by = 10, rx = bx + 24, ry = by + 24, Rs = (this.def.radius || 420), k = 21 / Rs;
    g.fillStyle(0x1a1020, 1).fillRect(bx - 2, by - 2, 52, 52); g.fillStyle(0xc9cde0, 1).fillRect(bx - 1, by - 1, 50, 50); g.fillStyle(0x2a1f5a, 1).fillRect(bx, by, 48, 48);
    const rot = -P.theta, pt = (th, rad) => [rx + rad * k * Math.sin(th + rot), ry - rad * k * Math.cos(th + rot)];
    g.fillStyle(0xb8862a, 1).fillCircle(rx, ry, Rs * k);
    CV.rings.forEach((RG, ri) => { if (ri) { g.fillStyle(ri === C.ring ? 0x4a2e12 : 0x2a1808, 1).fillCircle(rx, ry, (RG.R + RG.ceil) * k); g.fillStyle(0xb8862a, 1).fillCircle(rx, ry, RG.R * k); } });
    CV.rings.forEach((RG, ri) => {
      for (const w of (RG.walls || [])) { const [x, y] = pt(this.caveAbs(w), RG.R + RG.ceil * 0.5); g.fillStyle(0xffffff, 1).fillRect(Math.round(x) - 1, Math.round(y) - 1, 2, 2); }
      if (RG.hole !== undefined && ri < CV.rings.length - 1) { const [x, y] = pt(ri === 0 ? this.caveHole.theta : this.caveAbs(RG.hole), RG.R); g.fillStyle(0x5ce1ff, 1).fillRect(Math.round(x) - 1, Math.round(y) - 1, 3, 3); }
    });
    const core = CV.rings[CV.rings.length - 1], [bxx, byy] = pt(this.caveAbs(core.bessie), core.R + 10);
    g.fillStyle(Math.floor(t * 4) % 2 ? 0xffffff : 0xff5a8a, 1).fillRect(Math.round(bxx) - 2, Math.round(byy) - 2, 4, 4);   // Bessie
    const myR = C.ring === 0 ? Rs + 10 : this.caveRing(C.ring).R + 10, [cxx, cyy] = pt(P.theta, myR);
    g.fillStyle(0x1a1020, 1).fillRect(Math.round(cxx) - 3, Math.round(cyy) - 3, 6, 6); g.fillStyle(0xffd23f, 1).fillRect(Math.round(cxx) - 2, Math.round(cyy) - 2, 4, 4);   // Chris
  }

  // ---- acid pools from the Baron's cheese globes: lie on the ground for a few seconds and burn Chris's boots
  acidSplat(theta) {
    const boss = this.enemies.find(e => e.type === 'boss'), st = (boss && boss.stage) || 1;
    this.acidPools.push({ theta, half: 32 / R, life: st >= 3 ? 6 : 5, max: st >= 3 ? 6 : 5, t: 0 });
    this.burst(theta, 6, 'spark', 10, 0.9); this.bang(theta, 6, 12); Sound.sfx('squelch'); this.cameras.main.shake(80, 0.004);
    if (!this.acidTip) { this.acidTip = true; this.banner('ACID!'); }
  }
  updateAcid(dt) {
    const P = this.pl;
    for (let i = this.acidPools.length - 1; i >= 0; i--) {
      const A = this.acidPools[i]; A.life -= dt; A.t += dt;
      if (A.life <= 0) { this.acidPools.splice(i, 1); continue; }
      if (Math.random() < dt * 4) this.burst(wrap(A.theta + rnd(-A.half, A.half) * 0.8), 6, 'spark', 1, 0.3);
      if (this.state === 'play' && P.invuln <= 0 && P.h < 6 && !(P.floor > 0) && Math.abs(angDiff(P.theta, A.theta)) < A.half * 0.9) { this.hurt(); Sound.sfx('hiss'); }
    }
  }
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
  }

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
  }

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
      if (ahead > 0 && ahead < 95 && P.h < 50 && P.invuln <= 0 && this.state === 'play') this.hurt();
      if (Math.random() < dt * 40) { const im = this.add.image(0, 0, 'flame').setDepth(7.5); this.parts.push({ theta: wrap(e.theta + e.face * rnd(18, 75) / R), h: rnd(6, 30), vt: e.face * rnd(60, 140), vh: rnd(20, 90), life: rnd(0.2, 0.35), spr: im }); }
      if (e.tT <= 0) { e.state = 'walk'; e.torchCd = 1.3; }
    }
    e.vh -= this.gAt(e.theta) * dt; e.h += e.vh * dt; if (e.h <= 0) { e.h = 0; if (e.vh < 0) e.vh = 0; }
  }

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
  }
  blockHit(theta, h, dmg) {                                       // player shots chip away at the blocks
    for (const B of (this.blocks || [])) if (B.st === 'sit' && Math.abs(angDiff(theta, B.theta)) * R < 26 && h < 50) { B.hp -= dmg; B.spr.setTintFill(0xffffff); B.flash = 0.05; this.burst(theta, h, 'crumb', 3, 0.5); return true; }
    return false;
  }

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
  }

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
  }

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
  }

  // (v3.01) a pit: a ragged crumbling lip with chunks breaking off, layered strata walls going down into the dark, crumbs
  // trickling in; the parmesan chasms glow molten at the bottom
  drawPit(g, C) {
    if (C.ice) return this.iceDrawPit(g, C);
    const z = this.zoom, t = this.t, n = 22, hsh = k => { const v = Math.sin(C.theta * 977 + k * 12.9898) * 43758.5453; return v - Math.floor(v); };
    const pp = !!C.pp, pal = pp ? [0xd8b86a, 0xa8823a, 0x6e4e1e, 0x3a2410, 0x140a04] : this.def.gorge ? [0xc86a1a, 0x8a3a0e, 0x5a1e08, 0x2e0c04, 0x0e0402] : [0xc88a3a, 0x8a5418, 0x5a300c, 0x2e1606, 0x0c0402];
    const lip = []; for (let k = 0; k <= n; k++) { const u = k / n; lip.push(this.screenPos(wrap(C.theta + (u * 2 - 1) * C.half), 0.5 + (k % 3 === 1 ? hsh(k) * 3 : 0))); }
    const depth = 58;
    // the layers of wall, each a little deeper, narrower and darker
    for (let L = 0; L < 5; L++) {
      const w0 = 1 - L * 0.07, d0 = depth * (L + 1) / 5, pts = [];
      for (let k = 0; k <= n; k++) { const u = k / n, s = Math.sin(u * Math.PI), j = (hsh(k + L * 31) - 0.5) * 4; pts.push(this.screenPos(wrap(C.theta + (u * 2 - 1) * C.half * w0), -(d0 * Math.pow(s, 0.6)) + j * s)); }
      g.fillStyle(pal[L], 1).fillPoints(lip.concat(pts.reverse()), true);
      if (L > 0 && L < 4) { g.lineStyle(1.4 * z, pal[Math.max(0, L - 1)], 0.6).strokePoints(pts.slice(3, n - 2), false); }   // a strata line
    }
    if (pp) { const p = this.screenPos(C.theta, -depth * 0.85); g.fillStyle(0xff6a1a, 0.55 + 0.2 * Math.sin(t * 4 + C.theta)).fillEllipse(p.x, p.y, C.half * R * 1.1 * z, 18 * z); g.fillStyle(0xffd23f, 0.6).fillEllipse(p.x, p.y + 2 * z, C.half * R * 0.5 * z, 7 * z); }
    // the lip: a pale crust with a ragged dark underside, chunks hanging over the edge
    g.lineStyle(4 * z, pal[0], 1).strokePoints(lip, false); g.lineStyle(1.6 * z, 0xffffff, 0.35).strokePoints(lip.slice(2, n - 1), false);
    for (let k = 1; k < n; k += 3) { const u = k / n, a = wrap(C.theta + (u * 2 - 1) * C.half * 0.98), s = 3 + hsh(k) * 5, p = this.screenPos(a, -s * 0.4); g.fillStyle(pal[1], 1).fillTriangle(p.x - s * z, p.y - s * 0.4 * z, p.x + s * z, p.y - s * 0.4 * z, p.x + (hsh(k + 9) - 0.5) * 3 * z, p.y + s * z); }
    for (const sd of [-1, 1]) { for (let k = 0; k < 3; k++) { const p = this.screenPos(wrap(C.theta + sd * (C.half + (4 + k * 6 + hsh(k + sd * 7) * 4) / R)), 1 + k % 2 * 2), s = (4 - k) * z; g.fillStyle(pal[k % 2], 1).fillRect(p.x - s, p.y - s, s * 2, s * 1.6); } }   // rubble at the edges
    // crumbs trickling down off the edges
    for (let k = 0; k < 4; k++) { const ph = (t * 0.9 + k * 0.29 + C.theta) % 1, sd = k % 2 ? 1 : -1, p = this.screenPos(wrap(C.theta + sd * C.half * (0.9 - ph * 0.15)), -ph * depth * 0.8); g.fillStyle(pal[0], 1 - ph).fillRect(p.x - 1.5 * z, p.y - 1.5 * z, 3 * z, 3 * z); }
  }

  drawCraters() {
    if (!this.craters || !this.craters.length) return;
    if (!this.crG) this.crG = this.add.graphics().setDepth(7.6);
    const g = this.crG, z = this.zoom; g.clear();
    for (const C of this.craters) {
      const d = angDiff(C.theta, this.pl.theta); if (Math.abs(d) > this.visHalf + 0.3) continue;
      const pit = C.kind === 'pit', depth = pit ? 46 : 9, n = 14, top = [], bot = [];
      for (let k = 0; k <= n; k++) {
        const u = k / n, a = wrap(C.theta + (u * 2 - 1) * C.half), sag = Math.sin(u * Math.PI);
        top.push(this.screenPos(a, 0.5)); bot.unshift(this.screenPos(wrap(C.theta + (u * 2 - 1) * C.half * (pit ? 0.82 : 0.9)), -depth * sag - (pit ? 6 : 0)));
      }
      if (pit) { this.drawPit(g, C); if (!this.def.gorge) continue; }
      else {
        g.fillStyle(0xc87a1a, 1).fillPoints(top.concat(bot), true);
        g.fillStyle(0xe89a3a, 1).fillPoints(top.concat(bot.slice(0, Math.ceil(bot.length / 2))), true);
      }
      if (pit && this.def.gorge) {                         // (v2.61) L6: the pits are full of SALSA: a red pool part-way down, a hot skin on it, bubbles
        const lvl = [], n2 = 12;
        for (let k = 0; k <= n2; k++) { const u = k / n2; lvl.push(this.screenPos(wrap(C.theta + (u * 2 - 1) * C.half * 0.86), -16 - 3 * Math.sin(u * Math.PI) + Math.sin(this.t * 3 + k * 0.9) * 1.2)); }
        const bowl = []; for (let k = n2; k >= 0; k--) { const u = k / n2, s = Math.sin(u * Math.PI); bowl.push(this.screenPos(wrap(C.theta + (u * 2 - 1) * C.half * 0.74), -16 - 40 * Math.pow(s, 0.6))); }
        g.fillStyle(0xa81808, 1).fillPoints(lvl.concat(bowl), true);
        g.lineStyle(3 * z, 0xff6a2a, 1).strokePoints(lvl, false); g.lineStyle(1.5 * z, 0xffc23a, 0.8).strokePoints(lvl.slice(2, 6), false);
        for (let k = 0; k < 3; k++) { const ph = (this.t * 0.8 + k * 0.37 + C.theta) % 1, q = this.screenPos(wrap(C.theta + (k - 1) * C.half * 0.45), -19); g.fillStyle(0xff8a4a, 1 - ph).fillCircle(q.x, q.y, (1.5 + 3 * ph) * z); }
        for (const [u, c] of [[0.3, 0x3a9a2a], [0.62, 0xffe08a], [0.8, 0x3a9a2a]]) { const q = this.screenPos(wrap(C.theta + (u * 2 - 1) * C.half * 0.8), -18 + Math.sin(this.t * 2 + u * 9)); g.fillStyle(c, 1).fillRect(q.x - 1.5 * z, q.y - 1 * z, 3 * z, 2 * z); }   // bits of pepper and chip bobbing in it
      }
      if (pit) { const lp = []; for (let k = 0; k <= 22; k++) lp.push(this.screenPos(wrap(C.theta + (k / 22 * 2 - 1) * C.half), 0.5)); g.lineStyle(3 * z, 0xc86a1a, 1).strokePoints(lp, false); continue; }   // (re-draw the lip over the salsa)
      g.lineStyle(3.5 * z, 0xffc860, 1).strokePoints(top, false);                       // the bright crusty lip
      for (const e of [top[0], top[n]]) g.fillStyle(0xa85a10, 1).fillCircle(e.x, e.y, 3.5 * z);
    }
  }

  chipHit(theta, h, dmg) {
    for (const C of this.chips) if (C.alive && Math.abs(angDiff(theta, C.theta)) * R < 16 && h < 70) {
      C.hp -= dmg; C.flash = 0.06; C.spr.setTintFill(0xffffff); this.burst(C.theta, h, 'crumb', 3, 0.5); Sound.sfx('hit');
      if (C.hp <= 0) {
        C.alive = false; C.regrow = 22; C.spr.setVisible(false); this.burst(C.theta, 20, 'crumb', 14, 1.1); this.bang(C.theta, 20, 18); Sound.sfx('kill'); this.addScore(100);
        if (Math.random() < 0.3 && !this.pickups.some(p => p.kind === 'buff')) { const B = BUFFS.jalapeno; this.pickups.push({ kind: 'buff', bk: 'jalapeno', theta: C.theta, h: 30, vh: 240, life: 12, spr: (() => { const im = this.add.image(0, 0, B.tex).setDepth(6); bakedGlow(im, B.col, 3, 8); return im; })() }); }
      }
      return true;
    }
    return false;
  }
  stunChaser(t) {
    const C = this.chaser; if (!C) return;
    if (!(C.stun > 0)) { this.banner('STUNNED!'); Sound.sfx('clang'); this.cameras.main.shake(120, 0.006); }
    C.stun = Math.max(C.stun || 0, t); C.v = -Math.sign(C.v || 1) * 80;
  }
  miniWheelAI(e, dt, toP, distP) {                        // little wheels: roll flat out at Chris with little bounces, overshoot, turn
    const want = (distP > 140 || Math.sign(e.v || 0) === Math.sign(toP)) ? Math.sign(toP) * 290 : (e.v || 0);
    e.v = (e.v || 0) + (want - (e.v || 0)) * Math.min(1, dt * 2.5);
    e.theta = wrap(e.theta + e.v / R * dt); e.roll = (e.roll || 0) + e.v / 14 * dt; e.dir = Math.sign(e.v) || 1;
    e.vh -= this.gAt(e.theta) * dt; e.h += e.vh * dt; if (e.h <= 0) { e.h = 0; e.vh = Math.random() < 0.04 ? 220 : 0; }
  }
  // the boss wheel's face (upright, not spinning): furious face, then the exposed gooey core with its eye
  drawWheelFace(e) {
    if (!e.face) e.face = this.add.image(0, 0, 'jack_face').setDepth(6.1);
    e.face.setTexture(e.core ? 'jack_core' : (e.flash > 0 ? 'jack_hurt' : (Math.floor(this.t * 7) % 2 ? 'jack_face_b' : 'jack_face')));
    this.place(e.face, e.theta, e.h + (e.core ? 2 : 6), Math.sin(this.t * 6) * 0.04);
    e.face.setScale(e.face.scaleX * (e.spr.bsx || 1), e.face.scaleY * (e.spr.bsy || 1));
    if (e.flash > 0) e.face.setTintFill(0xffffff); else e.face.clearTint();
  }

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
  }

  // SAVED FOR LATER: the telekinesis ray (was on the L2 rat-frogs). An enemy stops, flashes purple, then streams
  // 10 psychic orbs along one big lobbed arc that lands where Chris will be. Call psyRayStart(e) from any enemy's AI,
  // then psyRayUpdate(e, dt) every frame while e.psy is set (returns true when finished).
  psyRayStart(e, toP) {
    const P = this.pl, air = 1.25, g = 430, dx = toP * R + (P.vx || 0) * air * 0.4;
    e.psy = { t: 0.55, n: 10, gap: 0, vt: Math.max(-360, Math.min(360, dx / air)), vh: 0.5 * g * air + (P.h + 20 - (e.h + e.ch + 8)) / air, g };
    Sound.sfx('psy');
  }
  psyRayUpdate(e, dt) {
    const S = e.psy; if (!S) return true;
    S.t -= dt; e.spr.setTint(Math.floor(e.t * 16) % 2 ? 0xd890ff : 0xffffff);
    if (S.t <= 0 && S.n > 0) { S.gap -= dt; if (S.gap <= 0) { S.gap = 0.045; S.n--; const b = this.addEBullet('psyorb', e.theta, e.h + e.ch + 8, S.vt, S.vh, 8, 2.6); b.grav = S.g * Settings.dk.shot * Settings.dk.shot; b.spinV = 8; } }
    if (S.n <= 0) { e.psy = null; e.spr.clearTint(); return true; }
    return false;
  }

  goopSplash(theta) {
    for (let k = 0; k < 7; k++) {
      const im = this.add.image(0, 0, this.def.goopBub || 'goopbub').setDepth(7.7); im.bsx = im.bsy = rnd(0.8, 1.5);
      this.parts.push({ theta, h: 6, vt: rnd(-120, 120), vh: rnd(150, 300), life: rnd(0.35, 0.6), spr: im });
    }
  }

  // bouncing off a head refuels the jetpack (half a tank) and re-arms it: keep holding jump and it lights as you rise
  stompBoost() {
    const P = this.pl, before = P.fuel;
    P.fuel = Math.min(1, P.fuel + 0.5);
    P.jetArmed = true; P.holdT = CFG.jetHoldDelay + 1; P.airRegenT = 0;
    if (P.fuel > before + 0.05) { Sound.sfx('charged'); this.popup(P.theta, P.h + 60, 'BOOST!', '#5ce1ff'); this.fuelFlash = 0.35; }
  }

  // shove an enemy away from a point (bosses don't budge, big ones only a little)
  knock(e, fromTheta, v) {
    if (e.type === 'boss' || e.noKnock) return;
    const s = Math.sign(angDiff(e.theta, fromTheta)) || (this.pl.facing || 1);
    e.kb = (e.kb || 0) + s * v * (e.big ? 0.35 : 1);
    if (Math.abs(e.kb) > 420) e.kb = Math.sign(e.kb) * 420;
  }

  // little floating score numbers (pooled text objects)
  popup(theta, h, str, col, big) {
    // (v3.95) LESS TEXT: no cheddar tallies and no plain little score/damage numbers (big ones - the boss, a combo - stay);
    // and only one word callout (SMASH!, PARRY!...) at a time: a new one replaces the one before
    str = String(str);
    if (/CHEDDAR/.test(str)) return;
    if (!big && /^[+-]\d+$/.test(str)) return;
    if (/[A-Z]/.test(str) && !big) { if (this.t - (this.popWordT || -9) < 0.7) return; this.popWordT = this.t; }   // (v3.224) word callouts rationed
    if (/[A-Z]/.test(str)) for (let i = this.popups.length - 1; i >= 0; i--) { const q = this.popups[i]; if (/[A-Z]/.test(q.t.text)) { q.t.setVisible(false); this.popPool.push(q.t); this.popups.splice(i, 1); } }
    let t = this.popPool.pop();
    if (!t) t = this.add.text(0, 0, '', { fontFamily: PIXEL, fontSize: '8px', color: '#ffffff', stroke: '#1a1020', strokeThickness: 3 }).setOrigin(0.5).setDepth(19);
    t.setText(str).setColor(col || '#ffffff').setVisible(true).setAlpha(1);
    t.bsx = t.bsy = big ? 1.5 : 1;
    this.popups.push({ theta, h, vh: 70, life: big ? 1.2 : 0.8, t });
  }

  updatePopups(dt) {
    for (let i = this.popups.length - 1; i >= 0; i--) {
      const p = this.popups[i];
      p.h += p.vh * dt; p.vh *= Math.exp(-3 * dt); p.life -= dt;
      if (p.life <= 0) { p.t.setVisible(false); this.popPool.push(p.t); this.popups.splice(i, 1); continue; }
      this.place(p.t, p.theta, p.h, 0);
      p.t.setAlpha(Math.min(1, p.life * 4));
      const pop = Math.max(0, p.life - (p.t.bsx > 1 ? 1.0 : 0.6)) * 6;            // pops in big then settles
      p.t.setScale(p.t.scaleX * (1 + pop), p.t.scaleY * (1 + pop));
    }
  }

  // kill streaks: kills close together build a combo that multiplies the score
  comboKill() {
    this.combo = this.comboT > 0 ? this.combo + 1 : 1;
    this.comboT = 1.6;
    this.maxCombo = Math.max(this.maxCombo, this.combo); if (!this.training) Ach.best('combo', this.combo);
    if (this.combo >= 3) {
      if (!this.comboText) this.comboText = this.add.text(0, 0, '', { fontFamily: PIXEL, fontSize: '10px', color: '#ff9d3a', stroke: '#1a1020', strokeThickness: 4 }).setOrigin(0.5, 0).setDepth(20);
      this.comboText.setText(this.combo + ' COMBO' + (this.comboMult() > 1 ? '  x' + this.comboMult() : '')).setAlpha(1).setScale(1.5);
      this.tweens.add({ targets: this.comboText, scale: 1, duration: 140, ease: 'Back.Out' });
      if (this.combo % 5 === 0) { Sound.sfx('charged'); buzz(15); }
    }
  }
  comboMult() { return this.combo >= 15 ? 4 : this.combo >= 10 ? 3 : this.combo >= 5 ? 2 : 1; }

  // is there anything in front of Chris that a bash would connect with?
  bashTargetNear() {
    const P = this.pl, dir = P.facing || 1, cy = P.h + (P.duck ? 28 : 34), reachT = CFG.bashRange / R;
    for (const e of this.enemies) {
      if (e.hp <= 0) continue;
      const a = angDiff(e.theta, P.theta) * dir;
      if (a < -14 / R || a > reachT + e.r / R + 10 / R) continue;
      if (Math.abs(e.h + e.ch - cy) > e.r + 34) continue;
      return true;
    }
    return !!(this.relics && this.relics.some(r => Math.abs(angDiff(r.theta, P.theta)) * R < CFG.bashRange + 10 && Math.abs(r.h - cy) < 50));
  }

  // (v3.100) how cleanly a bash lands on e: 2 = SWEET SPOT, 1 = normal, 0 = SOUR (clipped with the edge of the swing).
  // a: how far in front (radians), cy: the swing's height. The sweet zone is an ellipse round the butt's end point, sized a
  // little by the target (a big one has more to hit); sour is the inside of the swing and its outer and upper/lower rims.
  bashZone(e, a, cy) {
    const S = CFG.bashSweet, d = a * R, dy = e.h + e.ch - cy, er = Math.min(e.r, 22);
    const q = Math.hypot((d - CFG.bashRange * S.at) / (CFG.bashRange * S.w + er * 0.25), dy / (S.h + er * 0.3));
    if (q <= 1) return 2;
    if (d - er < CFG.bashRange * 0.12 || d - er * 0.5 > CFG.bashRange * 0.98 || Math.abs(dy) > er + 16) return 0;
    return 1;
  }

  bashHit() {
    const P = this.pl, dir = P.facing || 1, cy = P.h + (P.duck ? 28 : 34);
    if (this.ball) this.ballBash(dir, cy);
    if (this.campCave && this.camp) this.campCaveBash(dir, cy);
    if (this.camp && this.toysOn) this.toyBash(dir, cy);                                  // (v3.32) the camp's beach ball (beachball.js)
    if (P.upper) { P.upper = false; this.uppercutHit(); this.reapEnemies(); return; }   // (v3.17) UPPERCUT: down + bash on the ground (style.js)
    if (P.spikeArm) { P.spikeArm = false; if (this.spikeHit()) { this.reapEnemies(); return; } }   // ...and a SPIKE in the air
    const reachT = CFG.bashRange / R;
    let hit = 0, best = -1, worst = 3, sweetAt = null;
    for (const e of this.enemies) {
      if (e.hp <= 0) continue;
      const a = angDiff(e.theta, P.theta) * dir;                           // how far in front (radians)
      if (a < -14 / R || a > reachT + e.r / R) continue;
      if (Math.abs(e.h + e.ch - cy) > e.r + 34) continue;
      if (this.sfIs(e) && this.sfBashBlock(e, dir)) { hit++; continue; }   // (v3.35) a shield / wax rind just clangs
      const zn = this.bashZone(e, a, cy), K = zn === 2 ? CFG.bashSweet : zn === 0 ? CFG.bashSour : null;   // (v3.100) sweet spot / sour edge
      best = Math.max(best, zn); worst = Math.min(worst, zn);
      e.hp -= (e.type === 'boss' ? 4 : CFG.bashDmg) * (K ? K.dmg : 1); hit++;
      if (e.type === 'boss') this.bossRecoil(e, dir, 'bash', zn === 2 ? 7 : zn === 0 ? 2 : 4);       // (v3.52) bosses REEL from a bash
      if (e.hp <= 0 && e.type !== 'boss' && ((ENEMY[e.type] && ENEMY[e.type].hp) || 0) >= 3 && !this.wheels.some(w => w.i === 2)) {   // bash-finish a tough one: wheel #3
        this.addWheel(2, e.theta, e.h + e.ch + 10); const w = this.wheels.find(w => w.i === 2); if (w) { w.vh = 300; w.rest = 24; }
      }
      e.flash = 0.08; e.flashCd = 0.15; e.spr.setTintFill(0xffffff); e.spr.hsq = 1;
      if (e.kind === 'frog' && e.hp > 0) this.frogStun(e, 1.1);        // bash cracks the slime: stunned and open
      if (e.type !== 'boss' && this.canLaunch(e)) { this.launchEnemy(e, dir, K ? K.fling : 1, e.hp <= 0); this.smashChain = 0; if (zn === 2) e.launch.sweet = true; }   // (v3.15) small fry go FLYING (smash.js)
      else if (e.type !== 'boss') { e.theta = wrap(e.theta + dir * (K ? K.kb : 1) * 12 / R); this.knock(e, P.theta, 300 * (K ? K.kb : 1)); if (e.h > 0 || e.baseH) e.h += 18 * (K ? K.kb : 1); }   // knocked back
      this.burst(e.theta, e.h + e.ch, 'spark', zn === 2 ? 18 : zn === 0 ? 3 : 8, zn === 2 ? 1.4 : 0.9);
      this.bang(e.theta, e.h + e.ch, zn === 2 ? 30 : zn === 0 ? 8 : 16);
      if (zn === 2) { this.burst(e.theta, e.h + e.ch, 'cheddar', 6, 1.1); sweetAt = e; }
    }
    if (this.relics && this.relics.length) hit += this.relicHit(wrap(P.theta + dir * reachT * 0.6), cy, CFG.bashRange * 0.5, CFG.bashDmg) ? 1 : 0;
    if (this.lumps && this.lumps.length) hit += this.lumpHit(wrap(P.theta + dir * reachT * 0.6), cy, CFG.bashRange * 0.5, CFG.bashDmg) ? 1 : 0;
    if (hit) {
      const sweet = best === 2, sour = best === 0;                           // (v3.100) the cleanest contact sets the feel
      if (sweet) {
        this.styleAdd('sweet', 45); if (typeof Ach !== 'undefined') Ach.stat('sweets');
        const st = sweetAt ? sweetAt.theta : wrap(P.theta + dir * reachT * CFG.bashSweet.at), sh = sweetAt ? sweetAt.h + sweetAt.ch : cy;
        this.bashPop(st, sh, 2);
        Sound.sfx('sweet'); buzz([60, 30, 90]);
        this.hitStop = Math.max(this.hitStop || 0, CFG.bashSweet.stop); this.camKick(dir * 13, 4); this.camPunch(0.05); this.cameras.main.shake(140, 0.006);
        this.addLight(st, sh, 130, 0xfff0b0, 1.2, 0.35);
      } else if (sour) {
        this.styleAdd('bash', 8);
        this.bashPop(wrap(P.theta + dir * reachT * 0.45), cy, 0);
        Sound.sfx('sour'); buzz([15]);
        this.hitStop = Math.max(this.hitStop || 0, CFG.bashSour.stop); this.camKick(dir * 2, 1);
      } else {
        this.styleAdd('bash', 20);
        this.bashPop(wrap(P.theta + dir * reachT * 0.45), cy);
        Sound.sfx('bonk'); buzz([30, 20, 50]);
        this.hitStop = Math.max(this.hitStop || 0, 0.07); this.camKick(dir * 6, 2); this.camPunch(0.02);
        this.addLight(wrap(P.theta + dir * reachT * 0.5), cy, 70, 0xffe0a0, 0.8, 0.25);
      }
    }
    this.reapEnemies();
  }

  pickTarget() {
    const P = this.pl;
    const halfW = this.visArc + 30;
    let best = null, bd = 1e12;
    for (const e of this.enemies) {
      const ex = angDiff(e.theta, P.theta) * R;
      if (Math.abs(ex) > halfW) continue;
      const ey = e.h + e.ch - (P.h + 40);
      let d = ex * ex + ey * ey;
      if (e.type === 'boss') d *= 0.25;
      if (d < bd) { bd = d; best = e; }
    }
    return best;
  }

  // The Mac-Grinder 3000: a fast stream of spiralling macaroni, auto-aimed at the nearest enemy.
  fire(tgt, o) {
    const P = this.pl;
    const W = this.weapon;
    o = o || {};
    if ((this.shotN = (this.shotN || 0) + 1) % W.sfxEvery === 0) Sound.sfx(W.sfx);
    let dx = P.facing * Math.cos(P.aimA || 0), dy = Math.sin(P.aimA || 0);    // aimed up/down with the right stick
    if (P.tipsy > 0) { const w = (Math.sin(this.time.now / 1000 * 1.9) * 0.065 + Math.sin(this.time.now / 1000 * 3.1 + 1) * 0.03) * Math.min(1, P.tipsy * 1.6) * 1.3, c = Math.cos(w), sn = Math.sin(w) * P.facing; const nx = dx * c - dy * sn, ny = dx * sn + dy * c; dx = nx; dy = ny; }   // (v3.126) tipsy: the gun sways about 5 degrees, and the shots go where it points
    const M = this.muzzle;
    const gh = M ? M.h : P.h + (P.duck ? 29 : 40);   // shots leave the real muzzle (falls back to chest / crouch height)
    if (tgt) {
      let ex = angDiff(tgt.theta, P.theta) * R;
      let ey = tgt.h + tgt.ch - gh;
      const t0 = Math.hypot(ex, ey) / W.speed;              // lead the target
      ex += tgt.vx * t0;
      ey += Math.max(-150, Math.min(150, tgt.dh * t0));
      const len = Math.hypot(ex, ey) || 1;
      dx = ex / len; dy = ey / len;
      P.facing = ex >= 0 ? 1 : -1;
    }
    P.firing = 0.12;
    if (Pad.state.connected) Pad.pulse(90, 0.05, 0.3);          // a light buzz in the hands while the Mac-Grinder fires
    { const sp = this.screenPos(P.theta, P.h), z = this.zoom; this.fxBang.emitParticleAt(sp.x + P.facing * 74 * z, sp.y - (P.duck ? 29 : 40) * z, 1); }                      // keeps the drill-bit spinning for a moment
    const bt = M ? M.theta : wrap(P.theta + (Math.sign(dx) || 1) * (70 / R));
    if (W.lob && !W.aimed) { const fc = dx >= 0 ? 1 : -1, la = Math.max(0.15, Math.min(1.3, W.angle * (o.angleK || 1) + (P.aimA || 0) * 0.6)); dx = fc * Math.cos(la); dy = Math.sin(la); }      // the Swiss-Shot lobs upwards (aim tilts the arc)
    // MAC-GRINDER by level: 1 a single stream, 2 a twin helix (two strands winding round each other), 3 a triple spread, 4 the spread PIERCES
    const lv = W.mac ? this.lv : 1, ph0 = rnd(0, TAU);
    const shots = !W.mac || lv <= 1 ? [[0, 0, 0]] : lv === 2 ? [[0, 0, 0], [0, 0, Math.PI]] : [[-0.2, 0, 0], [0, 0, 0], [0.2, 0, 0]];
    const mdmg = W.mac ? [1, 1, 0.75, 0.72, 0.8][lv] : W.dmg, mpierce = W.mac && lv >= 4 ? 2 : W.pierce;
    for (const [a, off, phs] of shots) {
      const c = Math.cos(a), s = Math.sin(a);
      const ux = dx * c - dy * s, uy = dx * s + dy * c;
      this.pBullets.push({
        bt, bh: gh, theta: bt, h: gh,
        vt: ux * W.speed * (o.speedK || 1), vh: uy * W.speed * (o.speedK || 1),
        px: -uy, py: ux, ph: lv === 2 ? ph0 + phs : rnd(0, TAU), age: 0,
        life: W.life * (o.lifeK || 1), wob: W.wobble * (lv === 2 ? 1.6 : 1), dmg: mdmg, pierce: mpierce, hits: mpierce ? [] : null, grav: W.gravity || 0,
        blast: o.blast || W.blast || 0, blastDmg: o.blastDmg || W.blastDmg || 0, bossDmg: o.bossDmg, charged: (o.scaleK || 0) > 1.1,
        plough: !!W.plough, ploughDmg: o.ploughDmg || 4, minScale: (W.ballScale || 1) * 0.32, bounce: o.bounce || 0, cluster: o.cluster || 0, miniBounce: o.miniBounce || 0, rot: 0, trailT: 0, mac: !!W.mac, dripT: rnd(0.03, 0.1), tr: W.mac ? [] : null,
        spr: (() => { const im = this.add.image(0, 0, W.shot).setDepth(8); im.bsx = im.bsy = (W.ballScale || 1) * (o.scaleK || 1); if (W.lob) bakedGlow(im, 0xffe27a, 2, 6); return im; })()
      });
    }
    if (W.mac) {                                          // the Mac-Grinder spits: a flicker of hot light and a spatter of sauce off the muzzle
      if (this.lights.length < 22) this.addLight(bt, gh, 58, 0xffa030, 0.7, 0.09);
      if (Math.random() < 0.5) this.macDrip(bt, gh, dx * rnd(60, 160), dy * rnd(60, 160) + rnd(20, 90));
    }
  }

  // Boss acts (the Croque on L1, the Baron on L2): at 2/3 and 1/3 health it roars, cracks and changes how it fights.
  croqueStage(e, P) {
    const f = e.hp / e.maxHp, want = f > 0.66 ? 1 : f > 0.33 ? 2 : 3;
    if (!e.stage) e.stage = 1;
    if (want <= e.stage || e.hp <= 0) return;
    e.stage = want; e.rage = 1.3; e.rageTh = e.theta; e.slam = null; e.charge = 0; e.huntV = 0;
    const baron = e.ai === 'baron';
    e.baseTint = baron ? (want === 2 ? 0xd8ffd0 : 0xa8ffb8) : (want === 2 ? 0xffc8b8 : 0xff9a88);   // angrier: redder toast / greener mould
    if (baron && e.mouth) { e.mouth.f = 2; e.mouth.t = 1.3; }
    Sound.sfx('growl'); Sound.sfx('crash'); buzz([80, 40, 160]);
    this.cameras.main.shake(500, 0.016); this.camPunch(0.05); this.hitStop = Math.max(this.hitStop || 0, 0.12);
    this.burst(e.theta, e.h, 'crumb', 30, 1.6); this.bang(e.theta, e.h, 30);
    this.banner(baron ? (want === 2 ? 'THE BARON IS FURIOUS!' : 'HE\'S ROTTING AWAY!')
      : (want === 2 ? 'THE CROQUE IS FURIOUS!\nDON\'T LET IT GET OVER YOU!' : 'IT\'S FALLING APART!\nSHOOT DOWN THE MISSILES!'));
    if (want === 2 && !e.healed) {                                        // a cheese wedge drops in to help
      e.healed = true;
      this.pickups.push({ kind: 'heal', theta: wrap(P.theta + 0.12), h: 320, vh: 0, life: 14, spr: this.add.image(0, 0, 'wedge').setDepth(6) });
    }
  }
  // cracks across the toast, following the sprite (act 2: dark; act 3: more of them, glowing and smoking)
  drawCroqueCracks(e, st) {
    const CR = [[[-40, 30], [-30, 40], [-34, 52], [-22, 60]], [[22, 24], [32, 36], [27, 47]], [[-8, 70], [2, 78], [-4, 86]]];
    if (st >= 3) CR.push([[-62, 48], [-50, 57], [-55, 70]], [[44, 40], [56, 50], [50, 64], [60, 74]], [[2, 18], [8, 32], [-3, 43], [5, 58]]);
    this.drawBossCracks(e, st, CR, (tx, ty) => this.bossGun(e, tx, ty), [0xff7a2a, 0xffc040]);
  }
  drawBaronCracks(e, st) {                                     // mouldy fissures across his head (points from his centre, y down)
    const CR = [[[-40, -30], [-30, -20], [-34, -8]], [[30, -34], [38, -22], [32, -12]], [[-6, -46], [0, -38], [-8, -30]]];
    if (st >= 3) CR.push([[-48, 8], [-38, 16], [-42, 30]], [[46, 4], [38, 14], [44, 28]], [[18, -46], [24, -36], [16, -26]]);
    const k = e.spr.bsx || 1;
    this.drawBossCracks(e, st, CR, (ox, oy) => ({ theta: wrap(e.theta + ox * k / (R + e.h)), h: e.h - oy * k }), [0x7dff8a, 0x3aff5a]);
  }
  drawBossCracks(e, st, CR, map, glows) {
    if (!e.crackG) { e.crackG = this.add.graphics().setDepth((e.spr.depth || 5) + 0.25); e.spr.once('destroy', () => e.crackG.destroy()); }
    const g = e.crackG; g.clear();
    if (st < 2 || e.hp <= 0) return;
    const z = this.zoom * (e.spr.bsx || 1), glow = st >= 3 ? glows[Math.floor(this.t * 6) % 2] : null;
    for (const line of CR) {
      const pts = line.map(([tx, ty]) => { const w = map(tx, ty); return this.screenPos(w.theta, w.h); });
      for (const [wd, c] of glow ? [[3.2, 0x1a1020], [1.2, glow]] : [[2.6, 0x1a1020]]) {
        g.lineStyle(Math.max(1, wd * z), c, 1).beginPath(); g.moveTo(pts[0].x, pts[0].y);
        for (let k = 1; k < pts.length; k++) g.lineTo(pts[k].x, pts[k].y);
        g.strokePath();
      }
      if (st >= 3 && Math.random() < 0.05) this.fxHaze.emitParticleAt(pts[1].x, pts[1].y, 1);   // smoke curling out of the cracks
    }
  }

  // world position of a point on the boss sprite (texture pixels from its top-left), so shots leave real cannons
  bossGun(e, tx, ty) {
    const k = e.spr.bsx || 1, ox = tx * k, oy = -(ty - 48) * k;            // croque texture is 160x96, origin at its centre
    const rot = e.spr.rotation - angDiff(e.theta, this.viewT());          // the sprite's own tilt on top of the world angle
    const rx = ox * Math.cos(rot) + oy * Math.sin(rot), ry = -ox * Math.sin(rot) + oy * Math.cos(rot);
    const flip = e.spr.flipX ? -1 : 1;
    return { theta: wrap(e.theta + (rx * flip) / (R + e.h)), h: e.h + ry };
  }
  muzzleFlash(theta, h) {
    const s = this.screenPos(theta, h);
    if (s.vis) for (let i = 0; i < 6; i++) this.fxBang.emitParticleAt(s.x, s.y, 1);
    this.addLight(theta, h, 60, 0xffa040, 0.8, 0.2);
  }

  // ---------------------------------------------------------------- modern FX layer
  camKick(x, y) { if (Settings.shake) { this.kick.vx += x * 22; this.kick.vy += y * 22; } }          // directional camera knock (springs back)
  // what an enemy sounds like: squishy cheese (most of them), clanking metal, or a ghost
  matOf(e) {
    if (e.type === 'boss') return ['mandoline', 'flagship', 'king', 'paladin'].includes(e.ai) ? 'metal' : (e.ai === 'phantom' || e.ai === 'milkmaid' ? 'ghost' : 'squish');
    return ({ drone: 'metal', slicer: 'metal', paladin: 'metal', ghostpirate: 'ghost', phantom: 'ghost', polterwedge: 'ghost' })[e.type] || 'squish';
  }
  hitSfx(e) { Sound.sfx(({ metal: 'tink', ghost: 'hit', squish: 'squish' })[this.matOf(e)]); }
  killSfx(e) {
    const m = this.matOf(e);
    if (e.type === 'boss') { Sound.sfx('boom'); Sound.sfx(m === 'metal' ? 'scrap' : m === 'ghost' ? 'whoo' : 'bigsplat'); return; }
    Sound.sfx(m === 'metal' ? 'scrap' : m === 'ghost' ? 'whoo' : (e.big ? 'bigsplat' : 'splat'));
  }
  dustPuff(theta, h, n, dir) {
    if (Math.abs(angDiff(theta, this.pl.theta)) > this.visHalf + 0.1 || !this.textures.exists('puff')) return;
    const tint = this.def.dustTint || 0xe8dcc0;
    for (let k = 0; k < n; k++) {
      const im = this.add.image(0, 0, 'puff').setDepth(4.6).setAlpha(0.5).setTint(tint); im.bsx = im.bsy = rnd(0.12, 0.2);
      this.parts.push({ theta: wrap(theta + rnd(-10, 10) / R), h: h + rnd(1, 5), vt: (dir || (k % 2 ? 1 : -1)) * rnd(40, 110), vh: rnd(10, 45), life: rnd(0.3, 0.5), noGrav: true, grow: 0.5, spr: im });
    }
  }
  camPunch(a) { if (Settings.shake) this.punch = Math.max(this.punch, a); }                        // quick zoom-in punch on big impacts
  addLight(theta, h, r, col, a, life) { if (Settings.lights && this.lights.length < 30) this.lights.push({ theta, h, r, col, a, life, max: life }); }
  fxTick(dt) {
    const K = this.kick;                                                         // spring the camera kick back to centre
    K.vx += (-K.x * 260 - K.vx * 18) * dt; K.vy += (-K.y * 260 - K.vy * 18) * dt;
    K.x += K.vx * dt; K.y += K.vy * dt;
    this.punch = Math.max(0, this.punch - dt * 0.35);
    const cam = this.cameras.main;
    if (this.goCam) { cam.setZoom(this.goCam.z); cam.centerOn(this.goCam.x, this.goCam.y); }     // game over push-in
    else { cam.setScroll(Math.round(K.x), Math.round(K.y)); cam.setZoom(1 + this.punch); }
    for (let i = this.lights.length - 1; i >= 0; i--) { this.lights[i].life -= dt; if (this.lights[i].life <= 0) this.lights.splice(i, 1); }
    for (const e of this.enemies) if (e.spr.hsq > 0) e.spr.hsq = Math.max(0, e.spr.hsq - dt * 7);
  }
  // soft additive light halos (the "next-gen" layer over the pixel art): brightens whatever is near a light source
  drawLights() {
    if (!Settings.lights || this.perfNoHalo || (this.px && this.px.on)) { for (const im of this.lightPool) im.setVisible(false); return; }   // (v3.82) the pixel look's light map replaces the soft halos
    makeHalo(this);
    const P = this.pl, L = [];
    for (const l of this.lights) L.push([l.theta, l.h, l.r, l.col, l.a * (l.life / l.max)]);
    for (const lv of (this.lavas || [])) if (Math.abs(angDiff(lv.theta, P.theta)) < 1.2) L.push([lv.theta, lv.h + 6, 70, 0xff7a1a, 0.22 + 0.08 * Math.sin(this.t * 4 + lv.ph)]);
    for (const G of (this.geysers || [])) if (Math.abs(angDiff(G.theta, P.theta)) < 1.2) {
      if (G.st === 'erupt') L.push([G.theta, 70, 150, 0xff9a2a, 0.55 + 0.1 * Math.sin(this.t * 30)]);
      else if (G.st === 'warn') L.push([G.theta, 10, 70, 0xff7a1a, 0.25 + 0.2 * Math.abs(Math.sin(this.t * 14))]);
    }
    if (this.muzzle && (P.firing > 0 || P.beamOn)) L.push([this.muzzle.theta, this.muzzle.h, P.beamOn ? 60 : 45, 0xffd27a, 0.35 + Math.random() * 0.15]);
    if (P.power > 0) L.push([P.theta, P.h + 30, 60, 0xfff3a0, 0.18]);
    for (const pk of this.pickups) if (pk.kind === 'power') L.push([pk.theta, pk.h + 8, 50, 0xfff3a0, 0.3]);
    const A = this.abduct; if (A && A.theta !== undefined && A.a > 0.05) L.push([A.theta, A.h - 70, 110, 0xffd23f, 0.22 * A.a]);
    const z = this.zoom;
    while (this.lightPool.length < L.length) this.lightPool.push(this.add.image(0, 0, 'halo').setBlendMode(Phaser.BlendModes.ADD).setDepth(9.6));
    this.lightPool.forEach((im, i) => {
      const l = L[i];
      if (!l) { im.setVisible(false); return; }
      const sp = this.screenPos(l[0], l[1]);
      im.setVisible(sp.vis).setPosition(sp.x, sp.y).setScale(l[2] * 2 * z / 128).setTint(l[3]).setAlpha(Math.max(0, Math.min(1, l[4])));
    });
    // heat haze rising off the geysers
    this.hazeT -= this.lastDt || 0.016;
    if (this.hazeT <= 0 && this.geysers && this.geysers.length) {
      this.hazeT = 0.12;
      for (const G of this.geysers) if (Math.abs(angDiff(G.theta, P.theta)) < 1) { const sp = this.screenPos(G.theta, 6); this.fxHaze.emitParticleAt(sp.x, sp.y, G.st === 'idle' ? 1 : 3); }
    }
  }

  // Swiss-Shot burst: hurts everything within the blast radius
  swissBlast(theta, h, rad, dmg, bossDmg, charged, lite) {     // lite: a bounce splat or a cluster bomblet (smaller fx, no stop-frame)
    if (this.chaser && Math.sqrt(dist2(theta, h, this.chaser.theta, this.chaser.r)) < rad + this.chaser.r) this.stunChaser(1.8);   // a Swiss-Shot blast knocks the wheel silly
    if (this.chips) for (const C of this.chips) if (C.alive && Math.abs(angDiff(theta, C.theta)) * R < rad + 12) this.chipHit(C.theta, 20, dmg * 2);
    for (const e of this.enemies) if (e.ai === 'wheel' && e.core && charged && Math.sqrt(dist2(theta, h, e.theta, e.h)) < rad + 30) {   // a CHARGED shot into the exposed eye
      e.hp -= 45; e.flash = 0.15; e.spr.setTintFill(0xffffff); this.hitStop = 0.15; this.camPunch(0.05); this.banner('BULLSEYE!'); Sound.sfx('crash');
    }
    for (const e of this.enemies) {
      if (e.hp <= 0) continue;
      if (e.phased) continue;
      const d = Math.sqrt(dist2(theta, h, e.theta, e.h + e.ch));
      if (d > rad + e.r) continue;
      const full = d < rad * 0.55 + e.r;
      e.hp -= (e.type === 'boss' ? (bossDmg || dmg) : dmg) * (full ? 1 : 0.6) * this.hitK(e, theta, h); if (this.buffOn('sauce')) e.burn = 2;
      if (e.ai === 'milkmaid') this.mmOnHit(e, theta, h);
      if (e.ai === 'magmagolem') this.mgOnHit(e, theta, h);
      this.knock(e, theta, full ? 240 : 130);
      if (!(e.flashCd > 0)) { e.flash = 0.06; e.flashCd = 0.15; e.spr.setTintFill(0xffffff); e.spr.hsq = 1; }
    }
    if (this.relics.length) this.relicHit(theta, h, rad, dmg);
    if (this.lumps.length) this.lumpHit(theta, h, rad, dmg);
    if (this.gz) this.gorgeHit(theta, h, rad);
    if (this.az) this.armadaHit(theta, h, rad, dmg);
    // big cheesy splat: shockwave ring, chunks, sparks, a puddle left on the ground
    const s = this.screenPos(theta, h + 4), z = this.zoom;
    // (shockwave, stretchy strings of molten cheese and popping Swiss holes: drawn in planet coordinates by drawBlastFx)
    const FXB = { theta, h, rad, t: 0, lite: !!lite, strs: [], holes: [] };
    for (let k = 0, n = lite ? 4 : 8; k < n; k++) FXB.strs.push({ a: (h < 20 ? Math.PI * (0.06 + 0.88 * (k + rnd(0.2, 0.8)) / n) : TAU * (k + rnd(0, 1)) / n), l: rnd(0.75, 1.35), w: rnd(0.7, 1.3) });
    if (!lite) for (let k = 0; k < 6; k++) FXB.holes.push({ a: rnd(0, TAU), d: rnd(0.2, 0.75), r: rnd(0.1, 0.22), t0: rnd(0, 0.18) });
    this.blastFx.push(FXB);
    this.bang(theta, h + 6, lite ? 30 : 60);
    this.burst(theta, h + 6, 'crumb', lite ? 9 : 26, lite ? 1.2 : 1.8);
    for (let k = 0; k < (lite ? 2 : 8); k++) { const im = this.add.image(0, 0, 'swissball').setDepth(9); im.bsx = im.bsy = rnd(0.5, 0.9);   // flying cheese chunks
      this.parts.push({ theta, h: h + 8, vt: rnd(-300, 300), vh: rnd(250, 560), life: rnd(0.6, 1), spr: im, rot: 0, rv: rnd(-12, 12) }); }
    for (let k = 0; k < (lite ? 2 : 5); k++) { const im = this.add.image(0, 0, 'puff').setDepth(8.4).setTint(0xfff0c0).setAlpha(0.6); im.bsx = im.bsy = rnd(0.3, 0.55) * (rad / 130 + 0.4);   // steam rolling up off it
      this.parts.push({ theta: wrap(theta + rnd(-rad, rad) * 0.5 / R), h: h + rnd(4, 20), vt: rnd(-30, 30), vh: rnd(60, 130), life: rnd(0.6, 1), fade: 1, a0: 0.6, noGrav: true, grow: 0.9, spr: im, rot: 0, rv: 0 }); }
    for (let k = 0; k < (lite ? 6 : 18); k++) this.fxBang.emitParticleAt(s.x + rnd(-10, 10) * z, s.y + rnd(-10, 10) * z, 1);
    if (h < 30) this.puddles.push({ theta, rad: lite ? rad * 0.8 : rad, t: 0, life: lite ? 1.6 : 2.6 });   // landed: a melted-cheese smear that hugs the curve of the ground, then fades
    this.cameras.main.shake(lite ? 70 : 160 + rad * 0.6, lite ? 0.003 : 0.006 + rad * 0.00005);       // bigger blast, bigger shake
    if (!lite) { this.hitStop = Math.max(this.hitStop || 0, 0.08); this.camPunch(charged ? 0.05 : 0.035); if (charged) this.cameras.main.flash(120, 255, 236, 170); }
    this.addLight(theta, h + 10, rad * 1.6, 0xffe080, 1, lite ? 0.25 : 0.45);
    Sound.sfx(lite ? 'splat' : 'boom'); if (!lite) buzz([60, 30, 90]);
  }

  // THE SPAGHETTI SPINNER is a WHIP. The stream is a chain of links: the first leaves the nozzle the way Chris is aiming,
  // each one after it is sprung to the one before (a little under-damped), so when the aim swings the stream lags
  // behind, bows, and the tip cracks round after it and overshoots. It droops under its own weight and drags along the
  // ground. How far it reaches is how hard the fire control is pushed (trigger pressure / how far the stick is dragged).
  //  P.whip = { a[], v[] link angles (in the flat frame at the nozzle: +x the way theta grows, +y up) and their speeds,
  //             pts[] / prev[] the links' world positions {theta, h} this frame and last }
  beamSim(W, dt) {
    const P = this.pl, M = this.muzzle, N = 18;
    const dir = P.facing || 1, aa = P.aimA || 0, A0 = Math.atan2(Math.sin(aa), dir * Math.cos(aa));
    const gh = M ? M.h : P.h + (P.duck ? 29 : 40), t0 = M ? M.theta : wrap(P.theta + dir * (70 / R));
    let Wp = P.whip;
    if (!Wp) { Wp = P.whip = { a: new Array(N).fill(A0), v: new Array(N).fill(0), pts: [], prev: null, crackCd: 0, tipV: 0 }; }
    const K = 3400, C = 46, sub = 3, h2 = Math.min(0.034, dt) / sub, turn = (x) => Math.atan2(Math.sin(x), Math.cos(x));
    for (let s2 = 0; s2 < sub; s2++) {
      Wp.a[0] = A0; Wp.v[0] = 0;
      for (let i = 1; i < N; i++) {
        const stiff = K * (1 - 0.45 * i / N);                                   // looser towards the tip: that's what cracks
        Wp.v[i] += (stiff * turn(Wp.a[i - 1] - Wp.a[i]) - C * Wp.v[i]) * h2;
        Wp.a[i] += Wp.v[i] * h2;
      }
    }
    const lv = this.lv, rng = W.range * (P.beamReach || 1) * W.lvRange[lv], L = rng / N, Rg = R + gh, fork = lv >= 4;
    Wp.prev = Wp.pts.length ? Wp.pts : null;
    const build = spread => {                            // (level 4: the stream FORKS into two that peel apart towards the tips)
      const q = [{ theta: t0, h: gh, x: 0 }];
      let x = 0, y = gh;
      for (let i = 0; i < N; i++) {
        const f = (i + 1) / N, an = Wp.a[i] + spread * Math.min(1, f * 1.6);
        x += Math.cos(an) * L; y += Math.sin(an) * L;
        q.push({ theta: wrap(t0 + x / Rg), h: Math.max(3, y - f * f * (W.droop || 0)), x });
      }
      return q;
    };
    Wp.prev2 = Wp.pts2 || null;
    const pts = build(fork ? -0.2 : 0); Wp.pts2 = fork ? build(0.2) : null;
    Wp.pts = pts; Wp.rng = rng; Wp.band = lv >= 3 ? 14 : 11;
    // the CRACK: the tip whipping round fast
    const tip = pts[N], pt = Wp.prev && Wp.prev[N];
    Wp.tipV = pt && dt > 0 ? Math.hypot(angDiff(tip.theta, pt.theta) * Rg, tip.h - pt.h) / dt : 0;
    Wp.crackCd = Math.max(0, Wp.crackCd - dt); Wp.crack = Math.max(0, (Wp.crack || 0) - dt * 6);
    if (Wp.tipV > 1500 && Wp.crackCd <= 0) { Wp.crackCd = 0.28; Wp.crack = 1; Sound.sfx('swish'); Sound.sfx('zap'); this.burst(tip.theta, tip.h, 'spark', 8, 0.9); this.cameras.main.shake(60, 0.003);
      if (lv >= 2) for (const tp of (Wp.pts2 ? [tip, Wp.pts2[N]] : [tip])) for (const e of this.enemies) {     // level 2+: the CRACK itself hurts whatever is at the tip
        if (e.hp <= 0 || e.phased || dist2(tp.theta, tp.h, e.theta, e.h + e.ch) > (46 + e.r) * (46 + e.r)) continue;
        e.hp -= (e.type === 'boss' ? 4 : 8) * this.hitK(e); e.flash = 0.08; e.spr.setTintFill(0xffffff); this.knock(e, tp.theta, 120);
      } }
  }
  // Whatever the stream passes THROUGH gets hit - like a lightsabre: every frame each enemy is tested against the whole
  // length of the stream AND against the path every link swept since the last frame, so a fast sweep can't skip over
  // anything. Each thing it touches is hit at most once per `tick`.
  beamHit(W, dt) {
    const P = this.pl, Wp = P.whip; if (!Wp || !Wp.pts.length) return;
    const N = Wp.pts.length - 1, tick = W.tick, lv = this.lv, sets = Wp.pts2 ? [[Wp.pts, Wp.prev], [Wp.pts2, Wp.prev2]] : [[Wp.pts, Wp.prev]];
    const segD = (px, py, ax, ay, bx, by) => { const ex = bx - ax, ey = by - ay, q = Math.max(0, Math.min(1, ((px - ax) * ex + (py - ay) * ey) / (ex * ex + ey * ey || 1))); return Math.hypot(px - ax - ex * q, py - ay - ey * q); };
    const near = (theta, h, reach) => {                 // is (theta, h) within `reach` of the stream or of where it has just swept?
      const Rh = R + h, lx = q => angDiff(q.theta, theta) * Rh;
      for (const [pts, prev] of sets) for (let i = 0; i <= N; i++) {
        const b = pts[i], bx = lx(b), by = b.h - h, tipK = i >= N - 2 && Wp.crack > 0 ? 1.8 : 1;
        if (Math.abs(bx) > reach * tipK + 90 && Math.abs(by) > reach * tipK + 90) continue;
        if (i < N) { const c = pts[i + 1]; if (segD(0, 0, bx, by, lx(c), c.h - h) < reach * tipK) return true; }
        if (prev && prev[i]) { const c = prev[i]; if (segD(0, 0, bx, by, lx(c), c.h - h) < reach * tipK) return true; }
      }
      return false;
    };
    let hitAny = false;
    for (const e of this.enemies) {
      e.beamCd = Math.max(0, (e.beamCd || 0) - dt);
      if (e.hp <= 0 || e.phased || e.beamCd > 0) continue;
      if (!near(e.theta, e.h + e.ch, e.r + Wp.band)) continue;
      e.beamCd = tick;
      if (this.hitK(e) === 0) { this.deflect(e, e.theta, e.h + e.ch); hitAny = true; continue; }
      e.hp -= (e.type === 'boss' ? W.lvBoss[lv] : W.lvDmg[lv]) * this.hitK(e); hitAny = e; if (this.buffOn('sauce')) e.burn = 2;
      if (!(e.flashCd > 0)) { e.flash = 0.05; e.flashCd = 0.15; e.spr.setTintFill(0xffffff); e.spr.hsq = 1; }
      this.burst(e.theta, e.h + e.ch, 'spark', 3, 0.5);
    }
    for (const r of this.relics) {
      r.beamCd = Math.max(0, (r.beamCd || 0) - dt);
      if (r.hp <= 0 || r.beamCd > 0) continue;
      if (near(r.theta, r.h, r.r + Wp.band)) { r.beamCd = tick; this.relicHit(r.theta, r.h, 1, W.dmg); }
    }
    for (const L of this.lumps) {
      L.beamCd = Math.max(0, (L.beamCd || 0) - dt);
      if (L.beamCd <= 0 && near(L.theta, L.h, L.r + Wp.band)) { L.beamCd = tick * 2; this.lumpHit(L.theta, L.h, 1, 1); break; }
    }
    if (hitAny) { if (hitAny === true) Sound.sfx('hit'); else this.hitSfx(hitAny); }
    this.reapEnemies();
  }
  drawBeam() {
    if (!this.beamG) this.beamG = this.add.graphics().setDepth(8);   // (v3.101) no glow shader: a soft wide strand under the pasta does it, drawn below
    const g = this.beamG;
    g.clear();
    const P = this.pl;
    if (!P.beamOn) { P.whip = null; return; }
    const Wp = P.whip;
    if (!Wp || Wp.pts.length < 3) return;
    const z = this.zoom, lvW = this.lv;
    for (const src of (Wp.pts2 ? [Wp.pts, Wp.pts2] : [Wp.pts])) {
    const N = src.length - 1, pts = [];
    const n = N * 2, thick = [1, 0.85, 1, 1.2, 1.05][lvW], solid = Math.round(n * 0.7);
    for (let i = 0; i <= n; i++) {                                              // two points per link, wobbling like wet pasta (pinned at the nozzle)
      const f = i / n, k = Math.min(N - 1, Math.floor(i / 2)), u = i / 2 - k, a = src[k], b = src[k + 1];
      const wv = (Math.sin(this.t * 34 - f * 22) * (1.5 + f * 3) + Math.sin(this.t * 11 + f * 7) * 1.2) * Math.min(1, f * 6);
      pts.push(this.screenPos(wrap(a.theta + angDiff(b.theta, a.theta) * u), a.h + (b.h - a.h) * u + wv));
    }
    if (this.muzzle) { pts[0] = { x: this.muzzle.x, y: this.muzzle.y }; }
    const strand = (a, b, w, c, al) => { g.lineStyle(Math.max(1, Math.round(w * z * thick)), c, al || 1); g.beginPath(); g.moveTo(pts[a].x, pts[a].y); for (let i = a + 1; i <= b; i++) g.lineTo(pts[i].x, pts[i].y); g.strokePath(); };
    const seg = (a, b, sc) => { if (Settings.glow) { strand(a, b, 20 * sc, 0xffd23f, 0.12); strand(a, b, 14 * sc, 0xffd23f, 0.18); } strand(a, b, 9 * sc, 0x1a1020); strand(a, b, 6 * sc, 0xffb52a); strand(a, b, 3 * sc, 0xffe27a); };
    // tapering like a whip: fat at the nozzle, thin at the tip
    for (let i = 0; i < solid; i += 4) seg(i, Math.min(solid, i + 4), 1.15 - 0.45 * (i / solid));
    const flick = Math.floor(this.t * 20);
    for (let i = solid, k = 0; i < n; i += 2, k++) {                                                                   // then it breaks up into bits
      if ((i + flick) % 5 === 0) continue;                                                                             // gaps flicker as it crumbles
      seg(i, Math.min(n, i + 1), Math.max(0.4, 0.7 - k * 0.07));
    }
    for (let i = 3; i < solid; i += 6) { const p = pts[i]; g.fillStyle(0xfff4c4, 1).fillRect(Math.round(p.x) - 1, Math.round(p.y) - 1, 2, 2); }   // glints
    for (let k = 0; k < 2; k++) { const p = pts[solid + Math.floor(Math.random() * (n - solid))]; this.fxNoodle.emitParticleAt(p.x, p.y, 1); }   // crumbs falling off the end
    const tip = pts[n];
    if (Wp.tipV > 500) for (let k = 0; k < Math.min(4, Math.floor(Wp.tipV / 500)); k++) this.fxNoodle.emitParticleAt(tip.x, tip.y, 1);       // sauce flying off the tip as it swings
    if (Wp.crack > 0) {                                                                                                 // CRACK: a flash at the tip
      const r = (10 + 22 * (1 - Wp.crack)) * z;
      g.lineStyle(Math.max(2, 3 * z), 0xffffff, Wp.crack).strokeCircle(tip.x, tip.y, r);
      for (let k = 0; k < 6; k++) { const an = k * 1.047 + this.t * 3; g.lineBetween(tip.x + Math.cos(an) * r * 0.5, tip.y + Math.sin(an) * r * 0.5, tip.x + Math.cos(an) * r * 1.3, tip.y + Math.sin(an) * r * 1.3); }
    }
    }
  }

  jetFlames(n) {
    const P = this.pl;
    const s = this.screenPos(P.theta, P.h), z = this.zoom;
    this.fxJet.emitParticleAt(s.x - P.facing * 17 * z, s.y - 19 * z, n + 1);
  }

  updateWaves(dt) {
    this.waveT += dt;
    while (this.queue.length && this.queue[0].t <= this.waveT) this.spawnEnemy(this.queue.shift().type);
    if (!this.queue.length && this.enemies.length === 0) {
      this.clearT += dt;
      // wave cleared: the music plays a fill to the next bar line and the next wave drops on the downbeat
      if (!this.fillAsked && this.clearT > 0.3) {
        this.fillAsked = true; this.fillDone = false;
        const more = this.waveIdx >= 0 && this.waveIdx + 1 < this.waves.length;   // not before the first wave: the level starts snappily
        if (!more || !Sound.fill(() => { this.fillDone = true; }, this.musicTier(this.waveIdx + 1), this.waveIdx + 1 === this.waves.length - 1)) this.fillDone = 'none';   // the last fill leads into the boss
      }
      // (v3.04) after the boss: his cheddar flies to Chris (bossDown, updatePickups) - wait for it all to land in your pocket (up to 5 s) before the rescue
      const loot = this.bossDown && this.waveIdx + 1 >= this.waves.length && this.pickups.some(p => p.kind === 'cheddar') && this.clearT < 5;
      if (!loot && (this.fillDone === true || (this.fillDone === 'none' && this.clearT > 1.4) || this.clearT > 6)) { if (!(this.def.parm && this.parmGate())) this.nextWave(); }   // (v2.90: L9's crust may give way first)
    } else {
      this.clearT = 0;
    }
  }

  // pick an off-screen spot and spawn one enemy there
  spawnEnemy(type) {
    const P = this.pl;
    let theta, side = this.spawnSide;
    if (type === 'boss') theta = this.chaser && this.def.gorge ? this.chaser.theta : wrap(P.theta + 0.2);
    if (this.def.saucer) theta = type === 'boss' ? wrap((angDiff(P.theta, 0) > 0 ? -1 : 1) * 200 / R) : this.saucerSpawnTheta();
    else {
      this.spawnSide = -this.spawnSide;
      theta = wrap(P.theta + side * (this.visHalf + 0.1 + rnd(0, 0.15)));
    }
    const e = this.makeEnemy(type, theta, side);
    if (type !== 'boss' && this.dnTough && e.hp > 0) { const tf = this.dnTough(theta); if (tf > 1.05) { e.hp = Math.ceil(e.hp * tf); if (e.hpMax) e.hpMax = Math.ceil(e.hpMax * tf); } }   // (v3.190) spawns on the level's bad side are up to 20% tougher
    this.enemies.push(e);
    if (type === 'anchovy') this.anchovySwarm(e);      // they come in shoals of five
    if (type === 'boss') { Sound.sfx('bossIn'); Sound.music(this.def.bossMusic || 'boss'); buzz(150); this.showBossCard();
      if (this.levelId === 1 && !this.rushOn && !this.pl.buff) this.time.delayedCall(1800, () => {   // (v3.70) level 1: a power-up falls in for the boss fight
        if (this.state !== 'play' || this.pl.buff || this.pickups.some(p => p.kind === 'buff')) return;
        const pool = Object.keys(BUFFS).filter(k => BUFFS[k].from <= 1 && !BUFFS[k].off), bk = pool[Math.floor(Math.random() * pool.length)], B = BUFFS[bk];
        this.pickups.push({ kind: 'buff', bk, theta: wrap(this.pl.theta + (this.pl.facing || 1) * 60 / R), h: 260, vh: 0, life: 16, spr: (() => { const im = this.add.image(0, 0, B.tex).setDepth(6); bakedGlow(im, B.col, 3, 8); return im; })() });
      }); }
    return e;
  }

  // a fighting-game style name card when the boss arrives
  showBossCard() {
    if (this.bossCard) this.bossCard.destroy();
    const W = this.W, H = this.H, y = H * 0.8, c = this.add.container(0, 0).setDepth(25);
    const g = this.add.graphics();
    g.fillStyle(0x000000, 0.7).fillRect(0, y - 30, W, 60);
    g.fillStyle(0xffd23f, 1).fillRect(0, y - 30, W, 3).fillRect(0, y + 27, W, 3);
    const sm = this.add.text(W / 2, y - 16, 'WARNING!  BOSS APPROACHING', { fontFamily: PIXEL, fontSize: '8px', color: '#ff8a6a', stroke: '#1a1020', strokeThickness: 3 }).setOrigin(0.5);
    const nm = this.add.text(W / 2, y + 6, this.def.bossName, { fontFamily: PIXEL, fontSize: (this.def.bossName.length > 20 ? 14 : 18) + 'px', color: '#ffd23f', stroke: '#1a1020', strokeThickness: 5 }).setOrigin(0.5);
    c.add([g, sm, nm]);
    c.x = W; nm.x += 60;
    this.tweens.add({ targets: c, x: 0, duration: 260, ease: 'Cubic.Out' });
    this.tweens.add({ targets: nm, x: W / 2, duration: 1800, ease: 'Linear' });
    this.tweens.add({ targets: sm, alpha: 0.3, duration: 180, yoyo: true, repeat: 5 });
    this.tweens.add({ targets: c, x: -W, delay: 2000, duration: 260, ease: 'Cubic.In', onComplete: () => { c.destroy(); if (this.bossCard === c) this.bossCard = null; } });
    this.cameras.main.shake(300, 0.006);
    this.bossCard = c;
  }

  // Build an enemy object. Sprites are drawn a bit bigger than their art; hitboxes grow less so it stays fair.
  // (v2.70) later worlds' enemies are tougher (def.hpMul): one-hit fodder stays one-hit, ships and turrets keep their own scaling
  hpMul(type, st) { const m = this.def.hpMul || 1; return type === 'boss' || m === 1 || st.hp < 2 || type === 'ironclad' || type === 'lturret' ? 1 : Math.round(st.hp * m) / st.hp; }
  makeEnemy(type, theta, side) {
    let st, tex, oy, k;
    if (type === 'boss') {
      const b = this.def.boss;
      st = { hp: b.hp, r: 54, ch: 0, drop: 0 }; tex = b.tex; oy = 0.5; k = b.scale || 1.12;
    } else {
      st = ENEMY[type]; tex = st.tex; oy = st.oy; k = st.k || 1.22;
    }
    const e = {
      type, theta, h: type === 'boss' ? 240 : 0, vh: 0, hp: st.hp * Settings.dk.hp * this.hpMul(type, st) * Run.hpK(type, st), maxHp: st.hp * Settings.dk.hp * this.hpMul(type, st) * Run.hpK(type, st), r: st.r * (1 + (k - 1) * 0.5), ch: st.ch * k,
      big: !!st.big, drop: st.drop,
      spr: this.add.image(0, 0, tex).setOrigin(0.5, oy).setDepth(type === 'boss' ? 6 : 5),
      t: 0, seed: rnd(0, 6), flash: 0, vx: 0, dh: 0, dir: -(side || 1)
    };
    e.spr.bsx = e.spr.bsy = k;
    { const df = type === 'boss' ? BOSS_DENS[tex] : (k >= DENS_K ? k : 0); if (df) e.spr.densF = df; }   // (v3.84) shown with finer redraws of its frames
    e.kind = type === 'boss' ? 'boss' : ((ENEMY[type] && ENEMY[type].ai) || type);   // which behaviour it uses (new enemies reuse old ones)
    const kind = e.kind;
    if (type === 'boss') {
      e.ai = this.def.boss.ai; e.rainCd = 1.5; e.fanCd = 3; e.sumCd = 5; e.dir = 1;
      if (e.ai === 'wheel') { e.h = 54; e.roll = 0; e.v = 0; }
      if (this.def.boss.tint) { e.baseTint = this.def.boss.tint; e.spr.setTint(e.baseTint); }
    } else if (kind === 'flyer') {
      e.h = e.baseH = rnd(110, 270); e.bombCd = rnd(0.8, 1.8);
    } else if (kind === 'mouse' || kind === 'germ' || kind === 'minigerm') {
      e.hopCd = rnd(0.2, 1);
    } else if (kind === 'golem') {
      e.shootCd = rnd(0.8, 1.6); e.volley = 0;
    } else if (kind === 'frog') {
      e.state = 'idle'; e.cd = rnd(0.6, 1.4); e.leapV = 0;
    } else if (kind === 'drone') {
      e.h = e.baseH = rnd(100, 210); e.state = 'hover'; e.cd = rnd(1.4, 2.4); e.tx = 0; e.ty = 0;
    } else if (kind === 'slicer') {
      e.shootCd = rnd(1.4, 2.4); e.roll = 0; e.flipCd = rnd(3, 6);
    }
    if (this.def.ocean) this.armadaSetup(e, kind);
    if (type === 'boss' && this.def.boss.ai === 'saucerking') this.kingSetup(e);
    if (type === 'boss' && this.def.boss.ai === 'colossus') this.colossusSetup(e);
    if (type === 'boss' && this.def.boss.ai === 'yeti') this.yetiSetup(e);
    if (type === 'boss' && this.def.boss.ai === 'paladin') { this.gpSetup(e); (this.gpList || (this.gpList = [])).push(e); }   // (v3.91) the Grand Paladin's rig (bossart.js)
    if (type === 'lturret') this.turretSetup(e);
    return e;
  }

  updateEnemies(dt) {
    const P = this.pl;
    if (this.smashChainT > 0 && (this.smashChainT -= dt) <= 0) this.smashChain = 0;
    for (const e of this.enemies) {
      const pt = e.theta, ph = e.h;
      e.t += dt;
      if (e.launch) { this.launchUpdate(e, dt); continue; }   // (v3.15) bashed into orbit: smash.js
      if (e.dummy) { if (e.h > 0) e.h = Math.max(0, e.h - 300 * dt); continue; }   // (v3.16) a training-ground target rat just stands there
      if (e.kb) {                                        // knockback from hits: a shove that dies away quickly
        e.theta = wrap(e.theta + e.kb / R * dt); e.kb *= Math.exp(-11 * dt);
        if (Math.abs(e.kb) < 3) e.kb = 0;
      }
      const pt0 = e.theta;                               // (v2.98) where it stood before its own move this frame
      const toP = angDiff(P.theta, e.theta);
      const fooled = e.type !== 'boss' && this.buffOn('disguise');
      const distP = fooled ? 9999 : Math.abs(toP) * R;
      // (v2.98) each enemy homes on its OWN spot near Chris (up to ~55px either side, drifting), so a crowd doesn't
      // collapse into one stompable heap on top of him
      if (e.aimA === undefined) { e.aimA = e.type === 'boss' ? 0 : rnd(25, 65); e.aimF = rnd(0.25, 0.7); }
      const toA = toP + (fooled ? 0 : e.aimA * Math.sin(e.t * e.aimF + e.seed * 5)) / R;
      if (e.fdir === undefined || Math.abs(toA) * R > 16) e.fdir = toA >= 0 ? 1 : -1;      // keep facing when right next to the spot: no flip flicker
      if (fooled && !e.wdir) e.wdir = Math.random() < 0.5 ? -1 : 1;
      const dirP = fooled ? e.wdir : e.fdir;
      if (e.burn > 0) {                                  // Hot Sauce: on fire for a bit
        e.burn -= dt; e.burnT = (e.burnT || 0) - dt;
        if (e.burnT <= 0) { e.burnT = 0.3; e.hp -= (e.type === 'boss' ? 0.5 : 0.7) * (e.kind === 'frog' ? 0.5 : 1); this.burst(e.theta, e.h + e.ch, 'flame', 2, 0.5); }
      }
      const ai = e.kind || e.type;
      if (e.type === 'phantom') e.spr.setAlpha(0.6 + 0.3 * Math.sin(e.t * 5 + e.seed));     // ghostly flicker

      if (ai === 'mouse') {
        const grounded = e.h <= 0 && e.vh <= 0;
        const sp = 85 + 35 * Math.sin(e.t * 7 + e.seed);
        e.theta = wrap(e.theta + (dirP * sp / R) * dt);
        e.dir = dirP;
        e.hopCd -= dt;
        if (grounded && e.hopCd <= 0) { e.vh = rnd(260, 450) * (e.hopK || (e.hopK = rnd(0.8, 1.15))); e.hopCd = rnd(0.4, 1.6); }
        e.vh -= this.gAt(e.theta) * dt;
        e.h += e.vh * dt;
        if (e.h <= 0) { e.h = 0; if (e.vh < 0) e.vh = 0; }

      } else if (ai === 'flyer') {
        const want = e.baseH + Math.sin(e.t * 2 + e.seed) * 28;
        e.h += (want - e.h) * Math.min(1, dt * 3);
        const hold = e.type === 'rocketrat' ? 18 + Math.sin(e.t * 0.9 + e.seed) * 30 : (e.type === 'ghostpirate' ? 150 + Math.sin(e.t * 0.7 + e.seed) * 60 : 90 + Math.sin(e.t * 0.7 + e.seed) * 70);   // rocket rats park right over you
        const mv = distP > hold ? dirP : -dirP * 0.6;
        e.theta = wrap(e.theta + (mv * 105 / R) * dt);
        e.dir = dirP;
        e.bombCd -= dt;
        if (e.bombCd <= 0 && distP < (e.type === 'stinkfly' ? 320 : 230)) {
          if (e.type === 'ghostpirate') {                // a bolt that zig-zags towards Chris in sharp triangular turns
            const ex = angDiff(P.theta, e.theta) * R, ey = P.h + 22 - e.h, len = Math.hypot(ex, ey) || 1;
            const bb = this.addEBullet('tribolt', e.theta, e.h, ex / len * 110, ey / len * 110, 8, 4.5); bb.tri = { t: 0, s: 1, bx: ex / len * 110, by: ey / len * 110, per: rnd(0.28, 0.4) }; bb.spinV = 5;
            e.bombCd = rnd(1.8, 2.6); Sound.sfx('psy');
          } else if (e.type === 'rocketrat') {                  // a sizzling pepperoni bomb: blinks as it falls, bursts into greasy shrapnel on the crust
            const bb = this.addEBullet('pepbomb', e.theta, e.h - 10, (P.vx || 0) * 0.25, -40, 9, 4); bb.grav = 420; bb.bomb = true; bb.spinV = 6;
            e.bombCd = rnd(1.8, 2.6); Sound.sfx('cube');
          } else if (e.type === 'toff') {                // (v2.62) a champagne cork, popped at him
            const bb = this.addEBullet('cork', e.theta, e.h - 6, Math.sign(angDiff(P.theta, e.theta)) * 70, 150, 7, 3); bb.grav = 520; bb.spinV = 9; bb.shootable = true;
            e.bombCd = rnd(1.8, 2.6); Sound.sfx('cube');
          } else if (e.type === 'pepwasp') {             // (v2.61) a drip of hot sauce, straight down
            const bb = this.addEBullet('chili', e.theta, e.h - 10, (P.vx || 0) * 0.2, -30, 7, 3); bb.grav = 380;
            e.bombCd = rnd(1.6, 2.4); Sound.sfx('cube');
          } else if (e.type === 'stinkfly') {            // spore bomb: a lob that leads Chris, and a stink puff either side
            // (v3.45) aimed at Chris (leading him a little), not just dropped
            const lead = (P.vx || 0) * 0.45, ex = angDiff(P.theta, e.theta) * R + lead, ey = P.h + 26 - e.h, len = Math.hypot(ex, ey) || 1;
            const sb = this.addEBullet('spore', e.theta, e.h, ex / len * 170, ey / len * 170, 11, 3.2); sb.grav = 40;
            e.bombCd = rnd(2.0, 3.0);
          } else {
            this.addEBullet('cube', e.theta, e.h, dirP * 40, -190, 9, 3);
            e.bombCd = rnd(1.5, 2.5);
          }
          Sound.sfx('cube');
        }

      } else if (ai === 'golem') {
        let mv = 0;
        if (distP > 270) mv = dirP; else if (distP < 160) mv = -dirP;
        e.theta = wrap(e.theta + (mv * 42 / R) * dt);
        e.dir = dirP;
        e.shootCd -= dt;
        // (v3.44) a volley comes out DOM... DOM... DOM over about a second, each at a slightly random height, not all at once
        if (e.shootCd <= 0 && distP < 460 && !(e.burstQ > 0)) {
          e.burstN = (e.volley++ % 3 === 2) ? 5 : 3; e.burstQ = e.burstN; e.burstT = 0;
          e.shootCd = rnd(1.8, 2.4) + e.burstN * 0.46;
        }
        if (e.burstQ > 0 && (e.burstT -= dt) <= 0) {
          const n = e.burstN, k = n - e.burstQ; e.burstQ--; e.burstT = rnd(0.4, 0.52);
          Sound.sfx('cube'); e.spr.hsq = 1.25;
          if (e.type === 'mgolem') { const b = this.addEBullet('crumb', e.theta + dirP * (32 / R), e.h + 40, dirP * (150 + k * 35 + rnd(-15, 15)), 260 + k * 30 + rnd(-30, 30), 9, 3.5); b.grav = 500; }   // lobs molten cheese
          else this.addEBullet('cube', e.theta + dirP * (32 / R), e.h + 30 + rnd(-6, 10), dirP * rnd(170, 200), (k - (n - 1) / 2) * 38 + rnd(-28, 28), 9, 3.5);
        }

      } else if (ai === 'germ' || ai === 'minigerm') {
        // fuzzy bacteria: slow squelchy hops (floaty in the green spore clouds)
        const grounded = e.h <= 0 && e.vh <= 0;
        const mini = e.type === 'minigerm';
        e.theta = wrap(e.theta + (dirP * (mini ? 95 : 55) / R) * dt);
        e.dir = dirP;
        e.hopCd -= dt;
        if (grounded && e.hopCd <= 0) { e.vh = mini ? rnd(260, 360) : rnd(340, 500); e.hopCd = mini ? rnd(0.4, 0.9) : rnd(0.9, 1.7); }
        if (!mini) {                                     // big germs spit an arcing spore glob at Chris (a red flash warns first)
          e.spitCd = (e.spitCd === undefined ? rnd(2.5, 4.5) : e.spitCd) - dt;
          if (e.spitCd < 0.35 && e.spitCd + dt >= 0.35 && distP < 280) { e.spr.setTintFill(0xff6060); e.flash = 0.12; }
          if (e.spitCd <= 0) {
            e.spitCd = rnd(3.4, 5);
            if (distP < 280 && !fooled) {
              const ex = toP * R, air = 1.0, vt = Math.max(-260, Math.min(260, ex / air)), vh = 300;
              this.addEBullet('spore', e.theta, e.h + e.ch, vt, vh, 10, 3).grav = 2 * vh / air;
              Sound.sfx('cube'); e.spr.hsq = 1;
            }
          }
        }
        e.vh -= this.gAt(e.theta) * dt;
        e.h += e.vh * dt;
        if (e.h <= 0) { e.h = 0; if (e.vh < 0) e.vh = 0; }
        e.spr.sqx = 1 + Math.sin(e.t * 9) * 0.05; e.spr.sqy = 1 - Math.sin(e.t * 9) * 0.05;

      } else if (ai === 'frog') {
        this.frogAI(e, dt, toP, distP, dirP, fooled);

      } else if (ai === 'miniwheel') {
        this.miniWheelAI(e, dt, toP, distP);

      } else if (ai === 'polter') {
        // poltergeist wedge: drifts, see-through and UNTOUCHABLE (shots pass through) ... flickers (the tell) ... turns SOLID
        // and swoops at you for a moment - that's when you can hit it (and when it can hit you)
        // (v3.189) MOONLIGHT makes them solid: out under the moon they spend longer solid and less time see-through
        // (mk 0..1: how deep into the night it is where it is) - so the hunting's best in the dark
        const mk = this.dnMoonK ? this.dnMoonK(e.theta) : 0.5;
        e.phT = (e.phT === undefined ? rnd(0.5, 1.6) : e.phT) - dt;
        if (e.phase === undefined) e.phase = 'ghost';
        if (e.phT <= 0) {
          if (e.phase === 'ghost') { e.phase = 'flicker'; e.phT = 0.4; }
          else if (e.phase === 'flicker') { e.phase = 'solid'; e.phT = 1.3 * (0.7 + 0.9 * mk); Sound.sfx('swish'); }
          else { e.phase = 'ghost'; e.phT = rnd(1.4, 2) * (1.5 - 0.9 * mk); }
        }
        e.phased = e.phase !== 'solid';
        const solid = e.phase === 'solid', want = solid ? P.h + 26 : 90 + Math.sin(e.t * 1.7 + e.seed) * 40;
        e.h += (want - e.h) * Math.min(1, dt * (solid ? 3 : 1.5));
        e.theta = wrap(e.theta + (dirP * (solid ? 175 : 70) / R) * dt); e.dir = dirP;
        e.spr.setAlpha(e.phase === 'ghost' ? 0.14 + 0.2 * mk : (e.phase === 'flicker' ? (Math.floor(e.t * 20) % 2 ? 0.9 : 0.3) : 1));
        if (e.phase === 'solid' && mk > 0.5) e.spr.setTint(0xe0e8ff); else e.spr.clearTint();   // silvered by the moon
        e.roll = Math.sin(e.t * 3) * 0.25;

      } else if (ai === 'icepeng' || ai === 'icesnow' || ai === 'iceblock') {   // (v3.226) the Frozen Feta Fjords (ice.js)
        this.iceAI(e, dt, P, dirP, distP);
      } else if (ai === 'ppblimp') {                                        // (v3.221) the Imperial bombers over Parmesan Prime (blimp.js)
        this.blimpAI(e, dt, P);
      } else if (ai === 'dangler') {                                        // (v3.204) the things on the cave roof (crawler.js)
        this.crawlerAI(e, dt, P);
      } else if (ai === 'ppguard' || ai === 'ppgren' || ai === 'pptax' || ai === 'ppcav' || ai === 'ppminer' || ai === 'ppdyna' || ai === 'ppcart' || ai === 'ppmite' || ai === 'ppslug' || ai === 'ppgolem') {   // L9 (parmesan.js): the Rat Empire's finest
        this.parmAI(e, dt, P, dirP);
      } else if (ai === 'rindtick' || ai === 'gnawer' || ai === 'grub') {   // L8 (labyrinth.js): ceiling ticks, wall gnawers, floor grubs
        this.labAI(e, dt, P, dirP);
      } else if (ai === 'lturret') {                     // L10: deck laser turrets (saucer.js)
        this.turretAI(e, dt, P);
      } else if (ai === 'ironclad' || ai === 'torprat' || ai === 'nibbler' || ai === 'sharkrat') {   // L7 (armada.js): ships on the waterline, torpedo rats under it
        this.armadaAI(e, dt, P);
      } else if (ai === 'anchovy') {                    // L4 (mozz.js): a shoal of tin anchovies
        this.anchovyAI(e, dt, P);
      } else if (ai === 'ovendrone') {                  // L4 (mozz.js): the Toasty Oven Drone
        this.ovenDroneAI(e, dt, P, dirP);
      } else if (ai === 'forkrat') {                    // L5.5 (fondue.js): Fork Fanatics
        this.forkratAI(e, dt, P, dirP);
      } else if (ai === 'dipped') {                     // L5.5: the Dipped
        this.dippedAI(e, dt, P);
      } else if (ai === 'kamikaze') {                   // L5.5: Kamikaze Croutons
        this.kamikazeAI(e, dt, P);
      } else if (ai === 'skimmer') {                    // L5.5: Skimmer flies
        this.skimmerAI(e, dt, P);
      } else if (ai === 'shieldrat' || ai === 'shellbug' || ai === 'sniper') {   // (v3.35) the skill foes (skillfoes.js)
        this.sfAI(e, dt, toP, distP, dirP, fooled);
      } else if (ai === 'welder') {
        this.welderAI(e, dt, toP, distP, fooled);

      } else if (ai === 'drone') {
        // pizza-cutter drone: hovers, then a red LASER SIGHT tracks Chris (aim), FREEZES and blinks (lock - the tell),
        // and it DASHES straight down that line. Miss, and it jams into the floor spinning (stuck = double damage).
        if (e.state === 'hover') {
          const want = e.baseH + Math.sin(e.t * 2 + e.seed) * 14;
          e.h += (want - e.h) * Math.min(1, dt * 3);
          const hold = 120 + Math.sin(e.t * 0.6 + e.seed) * 50;
          e.theta = wrap(e.theta + ((distP > hold ? dirP : -dirP * 0.5) * 95 / R) * dt);
          e.dir = dirP;
          e.cd -= dt;
          if (e.cd <= 0 && !fooled && distP < 380) { e.state = 'aim'; e.cd = 0.6; Sound.sfx('charge'); }
        } else if (e.state === 'aim') {                  // laser follows Chris
          e.cd -= dt; e.tx = P.theta; e.ty = P.h + 20; e.dir = dirP;
          if (e.cd <= 0) { e.state = 'tele'; e.cd = 0.35; e.spr.setTint(0xff6060); Sound.sfx('zing'); }
        } else if (e.state === 'tele') {                 // locked: the line freezes and blinks
          e.cd -= dt; e.h += Math.sin(e.t * 60) * 0.6;
          if (e.cd <= 0) {
            e.state = 'dive'; e.spr.clearTint(); e.cd = 1.2; e.flipP = 0; Sound.sfx('whoosh');
            const dx = angDiff(e.tx, e.theta) * R, dy = e.ty - e.h, len = Math.hypot(dx, dy) || 1; e.ux = dx / len; e.uy = dy / len;
          }
        } else if (e.state === 'dive') {                // straight along the locked line, and on past it
          e.theta = wrap(e.theta + (e.ux * 620 / R) * dt); e.h += e.uy * 620 * dt;
          e.dir = e.ux >= 0 ? 1 : -1; e.cd -= dt;
          if (e.h <= 6) { e.h = 4; e.state = 'stuck'; e.cd = 1.4; this.cameras.main.shake(80, 0.004); Sound.sfx('clang'); this.burst(e.theta, 4, 'spark', 10, 0.9); }
          else if (e.cd <= 0) { e.state = 'rise'; e.cd = 1; }
        } else if (e.state === 'stuck') {               // jammed in the grater, wheel screaming: punish it!
          e.cd -= dt; e.roll = Math.sin(e.t * 50) * 0.15;
          if (Math.random() < dt * 20) this.burst(e.theta, 6, 'spark', 1, 0.6);
          if (e.cd <= 0) { e.state = 'rise'; e.cd = 1; e.roll = undefined; }
        } else {
          e.h += (e.baseH - e.h) * Math.min(1, dt * 2.2);
          e.cd -= dt;
          if (e.cd <= 0) { e.state = 'hover'; e.cd = rnd(1.2, 2.2); }
        }

      } else if (ai === 'slicer') {
        // rolling saw-blade bot: fast and low, throws flat discs you have to jump, and every few seconds REVS UP
        // (spins faster, sparks, grinding whine - the tell) and LEAPS in an arc at where you're heading. Never stomp it.
        const conv = this.def.conveyor || 0, grounded = e.h <= 0 && e.vh <= 0;
        e.leapCd = (e.leapCd === undefined ? rnd(2, 3.5) : e.leapCd) - dt;
        if (e.state === 'rev') {
          e.revT -= dt; e.roll += dirP * 40 * dt; e.dir = dirP;
          if (Math.random() < dt * 30) this.burst(e.theta, 4, 'spark', 1, 0.7);
          if (e.revT <= 0) {
            e.state = 'leap'; e.vh = 520; const air = 2 * e.vh / this.gAt(e.theta);
            e.leapV = Math.max(-380, Math.min(380, (toP * R + (P.vx || 0) * air * 0.5) / air)) || dirP * 200; Sound.sfx('whoosh');
          }
        } else if (e.state === 'leap') {
          e.theta = wrap(e.theta + (e.leapV / R) * dt); e.roll += e.leapV / 20 * dt;
          if (grounded) { e.state = 'roll'; e.leapCd = rnd(2.8, 4.2); this.cameras.main.shake(70, 0.004); Sound.sfx('clang'); this.burst(e.theta, 4, 'spark', 8, 0.9); }
        } else {
          e.theta = wrap(e.theta + ((dirP * 135 - conv) / R) * dt);
          e.dir = dirP;
          e.roll += ((dirP * 135 - conv) / 25) * dt;                 // rolls like a wheel (rotation follows the ground speed)
          e.flipCd -= dt;
          if (e.flipCd <= 0 && e.flipP === undefined) { e.flipP = 0; e.flipCd = rnd(4, 7); }   // the odd coin-flip spin
          e.shootCd -= dt;
          if (e.shootCd <= 0 && distP < 420 && distP > 90) {
            e.shootCd = rnd(1.8, 2.8);
            this.addEBullet('blade', e.theta + dirP * (24 / R), 14, dirP * 270, 0, 10, 2.2);
            Sound.sfx('zing');
          }
          if (e.leapCd <= 0 && distP > 90 && distP < 320 && grounded && !fooled) { e.state = 'rev'; e.revT = 0.6; Sound.sfx('grind'); }
        }
        e.vh -= this.gAt(e.theta) * dt; e.h += e.vh * dt; if (e.h <= 0) { e.h = 0; if (e.vh < 0) e.vh = 0; }

      } else if (e.type === 'boss') {
        if (e.ai === 'croque' || e.ai === 'baron') this.croqueStage(e, P);
        // slow, heavy drifting: Chris (230 units/s) can run clean past it, turn round and shoot back
        if (e.ai === 'dreadnought') this.armadaAI(e, dt, P);   // L7's boss steers itself (armada.js)
        else if (e.ai === 'saucerking') this.kingAI(e, dt, P);  // L10: the Rat King on the deck (saucer.js)
        else if (e.ai === 'colossus') this.colossusAI(e, dt, P);
        else if (e.ai === 'yeti') this.yetiAI(e, dt, P);          // (v3.226) the Halloumi Yeti (ice.js)  // L9: the Parmesan Colossus (parmesan.js)
        else if (e.ai !== 'wheel' && !e.mmLock && !((e.ai === 'croque' || e.ai === 'baron') && e.stage >= 2)) {
          const baron = e.ai === 'baron';
          const target = P.theta + (baron ? Math.sin(e.t * 0.9) * 75 / R : Math.sin(e.t * 0.5) * 0.3);      // the Baron hunts you down, weaving over your head
          const maxV = baron ? (e.hp < e.maxHp * 0.5 ? 270 : 225) / R : (e.hp < e.maxHp * 0.5 ? 0.3 : 0.24);   // (the Baron runs about as fast as Chris)
          const step = Math.max(-maxV, Math.min(maxV, angDiff(target, e.theta) * 0.9));
          if (!(e.charge > 0)) e.theta = wrap(e.theta + step * dt);
          if (!(e.charge > 0)) e.h = (e.ai === 'paladin' ? 130 : e.ai === 'milkmaid' ? MM.idleH : (baron ? 165 : 175)) + Math.sin(e.t * (baron ? 2.2 : 1.3)) * (baron ? 18 : 30);       // low enough to hit with a jump (shots fly straight)
        }
        const phase2 = e.hp < e.maxHp * 0.5;

        if (phase2 && !e.healed) {          // halfway: a cheese wedge drops in to help
          e.healed = true;
          this.pickups.push({ kind: 'heal', theta: wrap(P.theta + 0.12), h: 320, vh: 0, life: 14, spr: this.add.image(0, 0, 'wedge').setDepth(6) });
        }
        e.rainCd -= dt;
        e.fanCd -= dt;
        e.sumCd -= dt;
        if (e.ai === 'croque') {
          // THE CROQUE MONSIEUR, in three acts:
          //  1 (full to 2/3 health): drifts slowly, meatballs from a side cannon, a crumb fan from the belly, and a BODY SLAM
          //    if you camp underneath it for too long (a shudder and a lift first: the tell).
          //  2 ANGRY (2/3 to 1/3): it roars, cracks and turns red, then HUNTS: races across the sky to get right over your
          //    head, shudders and slams down. Get out from under it during the shudder. After each slam it sits low on
          //    the ground (hit it!) and lobs meatballs from both cannons while it gets its breath back.
          //  3 FALLING APART (last third): cracks glow and smoke; upgraded triple-spread cannons, homing toast missiles
          //    from the top hatches (shoot them down!), and it still hunts and slams, a little slower.
          const st = e.stage || 1, toast = this.def.boss;
          e.slamCd = Math.max(0, (e.slamCd || 0) - dt);
          this.drawCroqueCracks(e, st);
          if (e.rage > 0) {                                                 // the roar: shakes in place, no attacks
            e.rage -= dt;
            e.theta = wrap(e.rageTh + Math.sin(e.t * 80) * 4 / R); e.h += (175 - e.h) * Math.min(1, dt * 4);
            e.spr.setTint(Math.floor(e.t * 16) % 2 ? 0xff5a4a : 0xffffff);
            if (e.rage <= 0) { e.spr.setTint(e.baseTint); e.rainCd = 0.8; e.fanCd = 2; e.missCd = 1.5; e.slamCd = 0.6; }
          } else {
            if (st >= 2 && !e.slam) {                                       // hunting: race over Chris's head
              const top = (st === 2 ? 330 : 270) / R, want = Math.max(-top, Math.min(top, angDiff(P.theta, e.theta) * 6));
              e.huntV = (e.huntV || 0) + (want - (e.huntV || 0)) * Math.min(1, dt * (st === 2 ? 5 : 3.5));
              e.theta = wrap(e.theta + e.huntV * dt);
              e.h += (185 + Math.sin(e.t * 3) * 10 - e.h) * Math.min(1, dt * 3);
              if (e.slamCd <= 0 && Math.abs(toP) * R < 28) e.slam = { st: 'rise', t: 0, th: e.theta, h0: e.h };
            }
            if (st === 1) {                                                 // act 1: slams only if you camp underneath
              const under = Math.abs(toP) * R < 70 && P.h < e.h;
              e.underT = under ? (e.underT || 0) + dt : Math.max(0, (e.underT || 0) - dt * 2);
              if (!e.slam && e.slamCd <= 0 && e.underT > 1.7) e.slam = { st: 'rise', t: 0, th: e.theta, h0: e.h };
            }
            if (e.slam && !e.slam.started) { e.slam.started = true; e.charge = 1; e.underT = 0; e.huntV = 0; Sound.sfx('grind'); this.bossWarn(e, st === 1 ? 0.75 : st === 2 ? 0.5 : 0.55); }   // (v3.86: the '!' tell)
            if (e.slam) {
              const SL = e.slam; SL.t += dt;
              if (SL.st === 'rise') {                      // the tell: a nervous shudder and a little lift
                const tell = st === 1 ? 0.75 : st === 2 ? 0.5 : 0.55, k = Math.min(1, SL.t / tell);
                e.h = SL.h0 + 30 * Math.sin(k * Math.PI / 2);
                e.theta = wrap(SL.th + Math.sin(SL.t * 70) * (2 + 3 * k) / R);
                if (Math.floor(SL.t * 14) % 2) e.spr.setTint(0xffb0a0); else e.spr.setTint(e.baseTint);
                if (SL.t > tell) { SL.st = 'drop'; SL.t = 0; SL.v = 0; e.theta = SL.th; e.spr.setTint(e.baseTint); Sound.sfx('whoosh'); }
              } else if (SL.st === 'drop') {
                SL.v += 2600 * dt; e.h -= SL.v * dt;
                if (e.h <= 62) {
                  e.h = 62; SL.st = 'land'; SL.t = 0;
                  Sound.sfx('boom'); buzz([60, 30, 90]); this.cameras.main.shake(260, 0.014); this.camPunch(0.04);
                  this.burst(e.theta, 6, 'crumb', 22, 1.5); this.bang(e.theta, 10, 40);
                  for (const sd of [-1, 1]) this.addEBullet('crumb', wrap(e.theta + sd * 50 / R), 9, sd * 250, 0, 11, 2.4);   // shockwaves skimming the floor both ways
                  if (st >= 2) for (let k = 0; k < 4; k++) { const a = (k - 1.5) * 0.45; this.addEBullet('meatball', e.theta, 80, 260 * Math.sin(a), 420 * Math.cos(a) * 0.8, 9, 3).grav = 500; }   // meatballs spray up and rain back down
                }
              } else if (SL.st === 'land') {
                if (SL.t > (st === 1 ? 1.1 : st === 2 ? 1.0 : 0.85)) SL.st = 'up';   // sat on the ground: hit it now
              } else if (SL.st === 'up') {
                e.h += 190 * dt;
                if (e.h >= 170) { e.slam = null; e.charge = 0; e.slamCd = st === 1 ? 3.5 : st === 2 ? 1.8 : 2.6; e.rainCd = 0.5; }
              }
            } else {
              const hunting = st >= 2 && e.slamCd <= 0;                   // while racing in for a slam it doesn't stop to shoot
              if (e.rainCd <= 0 && !hunting) {      // side cannons fire meatballs at him (both in act 2, triple spreads in act 3)
                e.rainCd = st === 1 ? 0.85 : st === 2 ? 0.75 : 1.05;
                const facing = toP >= 0 ? 1 : -1, v = st === 1 ? 245 : 290;
                for (const side of (st === 1 ? [facing] : [-1, 1])) {
                  const c = this.bossGun(e, side * 80, 56);
                  const ex = angDiff(P.theta, c.theta) * R + (P.vx || 0) * 0.18, ey = P.h + 24 - c.h, len = Math.hypot(ex, ey) || 1;   // leads Chris a little
                  for (const sp of (st === 3 ? [-0.22, 0, 0.22] : [0])) {
                    const ux = ex / len, uy = ey / len, cs = Math.cos(sp), sn = Math.sin(sp);
                    this.addEBullet('meatball', c.theta, c.h, (ux * cs - uy * sn) * v, (ux * sn + uy * cs) * v, 9, 3);
                  }
                  this.muzzleFlash(c.theta, c.h);
                }
                Sound.sfx('cube');
              }
              if (e.fanCd <= 0 && !hunting) {           // belly turret: a spread of toast crumbs fired downwards
                e.fanCd = st === 1 ? 4.6 : st === 2 ? 3.6 : 3.2;
                Sound.sfx('fan');
                const c = this.bossGun(e, 0, 93), n = st === 1 ? 4 : st === 2 ? 5 : 7;
                for (let k = 0; k < n; k++) {
                  const a = (k - (n - 1) / 2) * 0.36;
                  this.addEBullet('crumb', c.theta, c.h, 210 * Math.sin(a), -210 * Math.cos(a), 7, 2.5);
                }
                this.muzzleFlash(c.theta, c.h);
              }
            }
            if (st === 3) {                                                 // homing toast missiles out of the top hatches: shoot them down
              e.missCd = (e.missCd === undefined ? 1.5 : e.missCd) - dt;
              if (e.missCd <= 0 && !(e.slam && e.slam.st !== 'up')) {
                e.missCd = 3.4;
                for (const sd of [-1, 1]) {
                  const c = this.bossGun(e, sd * 34, 6), b = this.addEBullet('toastmissile', c.theta, c.h, sd * 120, 230, 9, 5.5);
                  b.home = 3.2; b.homeV = 175; b.face = true; b.shootable = true; b.smoke = 0; this.muzzleFlash(c.theta, c.h);
                }
                Sound.sfx('alarm'); Sound.sfx('whoosh');
              }
            }
          }
        } else if (e.ai === 'baron') {
          this.baronAI(e, dt, phase2, toP, distP);
        } else if (e.ai === 'mandoline') {              // L3: see mandoline.js (laser eye, claw slams, three acts)
          this.mandoAI(e, dt, P, dirP);
        } else if (e.ai === 'oven') {                    // L4: homing pepperoni from the side chutes, and a fan of molten cheese from the mouth
          if (e.rainCd <= 0) {
            e.rainCd = phase2 ? 1.2 : 1.7;
            for (const side of (phase2 ? [-1, 1] : [toP >= 0 ? 1 : -1])) {
              const c = this.bossGun(e, side * 68, 66), b = this.addEBullet('pepper', c.theta, c.h, side * 150, 80, 9, 4.5);
              b.home = 2.4; b.homeV = phase2 ? 200 : 165; this.muzzleFlash(c.theta, c.h);
            }
            Sound.sfx('cube');
          }
          if (e.fanCd <= 0) {
            e.fanCd = phase2 ? 3.2 : 4.6; Sound.sfx('fan');
            const c = this.bossGun(e, 0, 84), n = phase2 ? 7 : 5;
            for (let k = 0; k < n; k++) { const a = (k - (n - 1) / 2) * 0.32; this.addEBullet('crumb', c.theta, c.h, 230 * Math.sin(a), -230 * Math.cos(a), 7, 2.5); }
            this.muzzleFlash(c.theta, c.h);
          }
        } else if (e.ai === 'grandfromage') {            // L5.5: Le Grand Fromage (fondue.js)
          this.gfAI(e, dt, P, phase2);
        } else if (e.ai === 'magmagolem') {              // L4: the Mozzarella Magma-Golem (mozz.js)
          this.mgAI(e, dt, P, phase2);
        } else if (e.ai === 'milkmaid') {                // L3: the Phantom Milkmaid (milkmaid.js)
          this.mmAI(e, dt, P, phase2);
        } else if (e.ai === 'phantom') {                 // L5: spinning geometric pinwheel patterns, and she vanishes and reappears
          if (!e.blinking) e.spr.setAlpha(0.7 + 0.25 * Math.sin(e.t * 4));
          e.spinA = (e.spinA || 0) + dt * (phase2 ? 1.6 : 1.1);
          if (e.rainCd <= 0) {
            e.rainCd = phase2 ? 0.12 : 0.17;
            const arms = phase2 ? 4 : 3;
            for (let k = 0; k < arms; k++) { const a = e.spinA + k * TAU / arms; this.addEBullet('ghostorb', e.theta, e.h, 150 * Math.sin(a), 150 * Math.cos(a), 8, 3.2); }
          }
          if (e.fanCd <= 0) {
            e.fanCd = phase2 ? 4 : 5.5; e.rainCd = 1.1;                 // a breather while she blinks across the sky
            Sound.sfx('whoosh'); e.blinking = true;
            this.tweens.add({ targets: e.spr, alpha: 0, duration: 250, yoyo: true, onYoyo: () => { e.theta = wrap(P.theta + (Math.random() < 0.5 ? -1 : 1) * rnd(0.3, 0.5)); }, onComplete: () => { e.blinking = false; } });
          }
          if (phase2 && e.sumCd <= 0 && this.enemies.length < 5) { e.sumCd = 6; this.spawnEnemy('phantom'); }
        } else if (e.ai === 'wheel') {                   // L6: the giant Pepper Jack rolls at Chris, overshoots, turns and comes again
          if (!e.core && e.hp < e.maxHp * 0.45) {          // the rind breaks open: now only a CHARGED shot into the eye does real damage
            e.core = true; this.burst(e.theta, e.h, 'crumb', 30, 1.6); this.cameras.main.shake(300, 0.012); Sound.sfx('crash');
            this.banner('THE RIND CRACKED!');
          }
          const top = (phase2 ? 290 : 240) * (e.core ? 0.75 : 1);
          const want = (Math.abs(toP) * R > 30 || Math.abs(e.v) < 60) ? dirP * top : e.v;
          e.v += (want - e.v) * Math.min(1, dt * (Math.sign(want) !== Math.sign(e.v) ? 0.9 : 1.6));   // slow to turn round: jump it as it passes
          e.theta = wrap(e.theta + (e.v / R) * dt); e.roll += (e.v / 54) * dt; e.h = 54;
          if (e.rainCd <= 0) {                                         // spits chilli flakes up out of the rind
            e.rainCd = phase2 ? 0.9 : 1.4;
            for (let k = 0; k < (phase2 ? 3 : 2); k++) { const b = this.addEBullet('chili', e.theta, 100, rnd(-140, 140), rnd(260, 360), 7, 3); b.grav = 420; }
            Sound.sfx('cube');
          }
          if (e.fanCd <= 0) { e.fanCd = phase2 ? 3 : 4.5; this.cameras.main.shake(160, 0.006); Sound.sfx('clunk'); }
        } else if (e.ai === 'flagship') {                // L7: sweeping laser from the belly, side cannons, launches drones
          if (e.rainCd <= 0) {
            e.rainCd = phase2 ? 0.9 : 1.3;
            const side = toP >= 0 ? 1 : -1, c = this.bossGun(e, side * 74, 48);
            const ex = angDiff(P.theta, c.theta) * R, ey = P.h + 24 - c.h, len = Math.hypot(ex, ey) || 1, v = phase2 ? 270 : 230;
            this.addEBullet('meatball', c.theta, c.h, ex / len * v, ey / len * v, 9, 3); this.muzzleFlash(c.theta, c.h); Sound.sfx('cube');
          }
          if (e.fanCd <= 0 && !this.bossLaser) {
            e.fanCd = phase2 ? 4 : 5.5;
            const d = Math.random() < 0.5 ? -1 : 1;
            this.bossLaser = { boss: e, from: wrap(P.theta - d * 0.45), to: wrap(P.theta + d * 0.45), t: 0, warn: 0.75, dur: phase2 ? 1.4 : 1.8 };
            Sound.sfx('alarm');
          }
          if (e.sumCd <= 0 && this.enemies.length < 4) { e.sumCd = phase2 ? 6 : 9; this.spawnEnemy('drone'); }
        } else if (e.ai === 'paladin') {                 // L8: sword waves at different heights, shield-first charges
          if (e.rainCd < 0.45 && !e.rainWarn) { e.rainWarn = true; this.bossWarn(e, Math.max(0.2, e.rainCd)); }   // (v3.86) the tells
          if (e.fanCd < 0.6 && !e.fanWarn && !(e.charge > 0)) { e.fanWarn = true; this.bossWarn(e, Math.max(0.25, e.fanCd)); e.spr.setTint(0xffb0a0); }
          if (e.rainCd <= 0) {
            e.rainWarn = false;
            e.rainCd = phase2 ? 1.5 : 2.2;
            for (const hh of (phase2 ? [14, 80] : [14])) this.addEBullet('blade', e.theta, hh, dirP * (phase2 ? 300 : 260), 0, 11, 3);
            Sound.sfx('zing');
          }
          if (e.fanCd <= 0) {                                         // CHARGE: a quick dash across at Chris's height
            e.fanWarn = false; e.fanCd = phase2 ? 3.5 : 5; e.charge = 0.9; e.chargeDir = dirP; e.spr.setTint(0xff8080); Sound.sfx('whoosh');
          }
          if (e.charge > 0) { e.charge -= dt; e.theta = wrap(e.theta + e.chargeDir * 420 / R * dt); e.h += (Math.max(62, P.h + 30) - e.h) * Math.min(1, dt * 6); if (e.charge <= 0) e.spr.clearTint(); }
          if (phase2 && e.sumCd <= 0 && this.enemies.length < 4) { e.sumCd = 8; this.spawnEnemy('paladin'); }
        } else if (e.ai === 'king') {                    // L9: the Rat-King's mech throws everything at you
          if (e.rainCd <= 0) {
            e.rainCd = phase2 ? 0.7 : 1.0;
            const side = toP >= 0 ? 1 : -1, c = this.bossGun(e, side * 70, 49);
            const ex = angDiff(P.theta, c.theta) * R, ey = P.h + 24 - c.h, len = Math.hypot(ex, ey) || 1, v = phase2 ? 290 : 240;
            this.addEBullet('meatball', c.theta, c.h, ex / len * v, ey / len * v, 9, 3); this.muzzleFlash(c.theta, c.h); Sound.sfx('cube');
          }
          if (e.fanCd <= 0) {
            e.fanCd = phase2 ? 3.2 : 4.6; Sound.sfx('fan');
            const c = this.bossGun(e, 0, 56), n = phase2 ? 14 : 10;      // a ring from the cheese reactor
            for (let k = 0; k < n; k++) { const a = (k / n) * TAU + e.t; this.addEBullet('ghostorb', c.theta, c.h, 170 * Math.sin(a), 170 * Math.cos(a), 8, 2.6); }
            if (phase2) for (const sd of [-1, 1]) { const g = this.bossGun(e, sd * 70, 49), b = this.addEBullet('pepper', g.theta, g.h, sd * 140, 60, 9, 4); b.home = 2; b.homeV = 190; }
          }
          if (e.sumCd <= 0 && this.enemies.length < 5) { e.sumCd = phase2 ? 6 : 9; this.spawnEnemy(Math.random() < 0.5 ? 'paladin' : 'phantom'); }
        }
      }

      if (e.flashCd > 0) e.flashCd -= dt;
      if (e.stompCd > 0) e.stompCd -= dt;
      if (e.flash > 0) { e.flash -= dt; if (e.flash <= 0) { if (e.baseTint) e.spr.setTint(e.baseTint); else e.spr.clearTint(); } }
      if (e.state === 'tele') e.spr.setTint(0xff6060);               // drone warning colour wins over the hit flash
      if (e.flipP !== undefined) {                                   // coin-flip spin around the vertical axis
        e.flipP += dt * TAU / 0.6;
        if (e.flipP >= TAU) { e.flipP = undefined; e.spr.sqx = 1; } else e.spr.sqx = Math.cos(e.flipP);
      }
      // (v2.98) PERSONALITY: every enemy walks at its own pace (0.7-1.25x), which drifts up and down on its own rhythm,
      // and now and then it dawdles for a moment - so a crowd strings out instead of arriving in one stompable heap
      if (e.type !== 'boss' && !e.noPace) {
        if (e.pace === undefined) { e.pace = rnd(0.68, 1.3); e.paceF = rnd(0.35, 1.1); e.lull = 0; e.lullT = rnd(0.5, 4); }
        if ((e.lullT -= dt) <= 0) { e.lull = rnd(0.25, 0.8); e.lullT = rnd(2.5, 6.5); }
        if (e.lull > 0) e.lull -= dt;
        const k = e.pace * (1 + 0.28 * Math.sin(e.t * e.paceF + e.seed * 3)) * (e.lull > 0 ? 0.2 : 1), d = angDiff(e.theta, pt0);
        if (Math.abs(d) * R < 40) e.theta = wrap(pt0 + d * k);
      }
      const idt = Math.max(dt, 1e-4);
      e.vx = angDiff(e.theta, pt) * R / idt;
      e.dh = (e.h - ph) / idt;

      // touching Chris
      // stomp: little enemies get squashed and Chris ploughs on down through them; big ones bounce him back off and take two
      if (P.hurtHop && ((P.h <= (P.floor || 0) + 1 && P.vh <= 0 && P.invuln < CFG.invuln - 0.15) || P.invuln < CFG.invuln - 0.4)) P.hurtHop = false;   // (v3.40) back on his feet: stomps count again (v3.86: or 0.4 s after the hit, even in the air - you can stomp while you're still flashing)
      if (P.vh < -40 && e.hp > 0 && this.state === 'play' && !e.noStomp && !P.hurtHop) {
        const top = e.h + e.ch + e.r * 0.6;
        if (Math.abs(angDiff(P.theta, e.theta)) * (R + e.h) < e.r + 8 && P.h >= top - 18 && P.h <= top + 20) {
          const pound = P.diving && P.vh < -380;
          if (this.sfIs(e) && this.sfStomp(e, top)) continue;             // (v3.35) a Rind Beetle's wax: you bounce off
          if (e.kind === 'slicer') {                                      // a spinning saw-blade: you do NOT land on that
            P.vh = 420; P.h = top + 1; P.jetArmed = false; this.hurt(); P.vx = -(Math.sign(angDiff(e.theta, P.theta)) || 1) * 200;
            this.burst(P.theta, top, 'spark', 14, 1.2); Sound.sfx('zing'); this.banner('OUCH! NOT THE SAW!');
            continue;
          }
          if (e.ai === 'milkmaid') {                                       // the MILKMAID can't be stomped. Bonnet on: his boots go straight through the ghost and he's shrugged off. HORNS out: gored.
            const horns = e.mmS && e.mmS.p2;
            P.vh = horns ? 440 : 360; P.h = top + 1; P.jetArmed = false;
            P.vx = (Math.sign(angDiff(P.theta, e.theta)) || P.facing || 1) * 240;
            if (horns) { this.hurt(true); this.burst(P.theta, top, 'spark', 14, 1.2); Sound.sfx('zing'); this.cameras.main.shake(120, 0.008); if (!this.hornTip) { this.hornTip = true; this.banner('GORED!'); } }
            else { this.burst(P.theta, top, 'spark', 6, 0.8); Sound.sfx('whoosh'); if (!this.ghostTip) { this.ghostTip = true; this.banner('BOO!'); } }
            continue;
          }
          if (e.ai === 'baron' && !(e.slam && e.slam.st === 'land')) {     // BARON's SPORE CROWN: it bursts in your face and throws you off
            P.vh = 430; P.h = top + 1; P.jetArmed = false; this.hurt();
            P.vx = (Math.sign(angDiff(P.theta, e.theta)) || P.facing || 1) * 230;
            for (let k = 0; k < 14; k++) this.parts.push({ theta: wrap(P.theta + rnd(-24, 24) / R), h: top + rnd(0, 20), vt: rnd(-120, 120), vh: rnd(40, 200), life: rnd(0.6, 1.1), noGrav: true, grow: 1.2, spr: (() => { const im = this.add.image(0, 0, 'puff').setDepth(6.4).setTint(0x7dff9a).setAlpha(0.6); im.bsx = im.bsy = rnd(0.25, 0.45); return im; })() });
            Sound.sfx('squelch'); Sound.sfx('hiss'); e.crownPuff = 0.4;
            if (!this.crownTip) { this.crownTip = true; this.banner('SPORE CROWN!'); }
            continue;
          }
          if (e.ai === 'grandfromage' && !(e.gfS && e.gfS.p2)) {          // a pot of boiling fondue: OUCH
            P.vh = 460; P.h = top + 1; P.jetArmed = false; this.hurt();
            P.vx = (Math.sign(angDiff(P.theta, e.theta)) || P.facing || 1) * 230;
            this.burst(P.theta, top, 'fdrop', 14, 1.3); Sound.sfx('splat');
            if (!this.potTip) { this.potTip = true; this.banner('THAT POT\'S BOILING!'); }
            continue;
          }
          if (e.ai === 'magmagolem') { this.mgGrab(e); continue; }       // (v3.03) jump on the Magma Golem's head and he grabs you and throws you
          if (e.type === 'boss' && this.def.boss.armouredTop) {           // armour plating: Chris just bounces off
            P.vh = 380; P.h = top + 1; P.jetArmed = false; P.invuln = Math.max(P.invuln, 0.2);
            this.burst(P.theta, top, 'spark', 12, 1.1); this.cameras.main.shake(80, 0.005);
            Sound.sfx('zing'); buzz(30); this.banner('CLANG!');
            continue;
          }
          if (!e.big && e.type !== 'boss') {                              // little ones: Chris ploughs straight through, squashing as he goes
            e.hp = 0;
            P.vh = Math.min(P.vh, pound ? -520 : -260);                    // no bounce: keep falling into the next one
            this.stompBoost();                                            // still tops up and re-arms the jetpack
            P.invuln = Math.max(P.invuln, 0.3);                           // landing in the middle of a pack doesn't hurt
            e.flash = 0.08; e.spr.setTintFill(0xffffff); e.spr.hsq = 1.6; this.hitStop = Math.max(this.hitStop || 0, 0.03);
            this.burst(e.theta, top, 'spark', pound ? 12 : 7, 0.8); this.cameras.main.shake(50, 0.003);
            Sound.sfx('jump'); buzz(14);
            this.addScore(50); this.styleAdd('stomp', 22); this.airChainUp();
            continue;
          }
          if (e.stompCd > 0) continue;                                    // one stomp per landing: no double hits
          e.stompCd = 0.45;
          if (e.ai === 'baron') { e.hp -= pound ? 22 : 15; e.slam.t = 99; this.hitStop = Math.max(this.hitStop || 0, 0.07); this.cameras.main.shake(160, 0.01); this.popup(e.theta, top + 30, pound ? 'SQUELCH!!' : 'SQUELCH!', '#7dff8a', true); }   // a dazed stomp: big, and it wakes him
          else if (e.type === 'boss') e.hp -= pound ? 12 : 6;
          else { e.stomps = (e.stomps || 0) + 1; if (e.stomps >= 2) e.hp = 0; else e.hp = Math.max(1, e.hp - (pound ? 5 : 3)); }   // big ones always take two
          P.vh = pound ? 560 : 480; P.h = top + 1; P.diving = false; P.bounceT = 0.45;   // a real bounce: holding down can't cancel it
          this.styleAdd('stomp', 28); this.airChainUp();
          if (e.hp > 0) P.vx = (Math.sign(angDiff(P.theta, e.theta)) || P.facing || 1) * 170;   // bounced back off them, not down onto them again
          this.stompBoost();                                          // a head-bounce tops up the jetpack and re-arms it
          P.invuln = Math.max(P.invuln, 0.2);
          e.flash = 0.08; e.flashCd = 0.15; e.spr.setTintFill(0xffffff); e.spr.hsq = 1.4; this.hitStop = Math.max(this.hitStop || 0, 0.06); this.camKick(0, 5);
          this.burst(e.theta, top, 'spark', pound ? 16 : 8, pound ? 1.3 : 0.8);
          this.cameras.main.shake(pound ? 140 : 70, pound ? 0.008 : 0.004);
          Sound.sfx('jump'); buzz(pound ? 40 : 18);
          if (e.hp > 0) this.banner(e.type === 'boss' ? 'BONK!' : 'ONE MORE!');
          this.addScore(50);
          continue;
        }
      }
      if (e.kbT > 0) { e.kbT -= dt; e.theta = wrap(e.theta + e.kbV * dt / (R + e.h)); e.kbV *= Math.max(0, 1 - dt * 7); }   // (v3.52) a boss reeling from a hit
      if (e.kbLift > 0.5) { const back = e.kbLift * Math.min(1, dt * 3); e.h = Math.max(0, e.h - back); e.kbLift -= back; } else e.kbLift = 0;
      if (e.graceT > 0) e.graceT -= dt;
      if (!(e.graceT > 0) && !fooled && !e.phased && !e.noTouch && !(e.mmS && e.mmS.st === 'teleport') && !(e.kind === 'frog' && e.state === 'stun') && P.invuln <= 0 && dist2(e.theta, e.h + e.ch, P.theta, P.h + (P.duck ? 10 : 22)) < (e.r + (P.duck ? 9 : 12)) * (e.r + (P.duck ? 9 : 12))) {
        this.hurt(e.type === 'boss');                       // a boss landing on him or ramming him is a HEAVY hit
        if (e.type !== 'boss' && this.knock) this.knock(e, P.theta, 180);   // (v3.40) small fry bump off and come again - they no longer blow themselves up on him
      }
    }
    this.reapEnemies();
  }

  // (v3.52) BASHING A BOSS: it REELS - shoved away from you (an uppercut lifts it, a spike drives it down and away),
  // flashes, shows the damage - and you bounce back off it, with a moment where touching it doesn't hurt, so you can get
  // clear. The huge ones (the dreadnought, the saucer king, the colossus) don't budge, but you still get the bounce.
  bossRecoil(e, dir, kind, dmg) {
    const P = this.pl, big = ['dreadnought', 'saucerking', 'colossus'].includes(e.ai);
    if (!big) {
      e.kbV = dir * (kind === 'upper' ? 220 : kind === 'spike' ? 340 : 420); e.kbT = 0.35;
      if (kind === 'upper') { e.h += 46; e.kbLift = (e.kbLift || 0) + 46; }
      else if (kind === 'spike' && e.h > 0) e.h = Math.max(0, e.h - 30);   // a side-spike drives it sideways AND down   // (an offset that drains away: every boss AI settles back down)
      e.spr.hsq = 1.3;
    }
    e.graceT = 0.8;                                                   // touching it right after doesn't hurt
    if (kind !== 'spike') { P.vx = -dir * 260; if (P.h < 4) P.vh = Math.max(P.vh, 170); }
    P.invuln = Math.max(P.invuln, 0.25);
    this.popup(e.theta, e.h + e.ch + 40, '-' + dmg, kind === 'upper' ? '#ff9d3a' : '#ffffff');
    this.cameras.main.shake(110, 0.006); this.hitStop = Math.max(this.hitStop || 0, 0.08);
  }

  reapEnemies() {
    for (let i = this.enemies.length - 1; i >= 0; i--) {
      const e = this.enemies[i];
      if (e.hp > 0) continue;
      if (this.pl.grabbed === e) this.releaseGrab(false);
      if (e.quietKill) {                               // (a kamikaze crouton that hit the fondue: no points, no drop)
        e.spr.destroy(); this.enemies.splice(i, 1); continue;
      }
      if (e.type === 'dipped') this.fdPuddle(e.theta);   // bursts into a sticky puddle
      if (e.type === 'ppmite' && this.ppMiteBurst) this.ppMiteBurst(e);   // (v2.91) bursts into crystal shards
      if (e.type !== 'boss') { this.comboKill(); this.multiKill(); if (!this.training) Ach.stat('kills'); }   // (v3.92) multi-kills and the trophies
      else if (!this.training) Ach.bossBeaten(this.levelId);
      Tel.kill(e); if (Run.on) this.runKill(e); this.styleAdd('kill', 8); if (this.trainEvent) this.trainEvent('kill', e);
      this.rig.grin();                                   // (v2.59) a smug grin
      let pts = ({ ppguard: 400, ppgren: 300, pptax: 500, ppcav: 450, ppminer: 350, ppdyna: 350, ppcart: 400, ppmite: 150, ppslug: 300, ppgolem: 700, rindtick: 250, gnawer: 300, grub: 250, mouse: 100, flyer: 150, golem: 400, germ: 150, minigerm: 50, frog: 200, drone: 250, slicer: 200, stinkfly: 150, gogglerat: 200, mgolem: 600, anchovy: 60, ovendrone: 500, forkrat: 200, dipped: 300, kamikaze: 150, skimmer: 150, rocketrat: 200, lturret: 300, ironclad: 600, torprat: 120, nibbler: 50, sharkrat: 350, steward: 150, admiral: 400, toff: 200, chiprat: 150, pepwasp: 150, ghostpirate: 200, polterwedge: 250, boss: 5000 }[e.type] || 100) * (e.type === 'boss' ? 1 : this.comboMult());
      // (v3.188/v3.190) THE GOOD-SIDE BONUS: a kill on the level's good side (day or night) scores and spills up to x1.2
      const nb = this.dnNight ? this.dnNight(e.theta) : 1; if (nb > 1.05) pts = Math.round(pts * nb);
      this.addScore(pts);
      if (!this.training) this.spillCheddar(e.theta, e.h + e.ch, Math.round((e.type === 'boss' ? 60 : Math.max(1, Math.round(pts / nb * 0.022))) * nb));     // (v2.40: cut by ~69%; v2.45: ~30% less again)       // CHEDDAR for the space shop: it spills out, and doesn't lie about for long
      this.popup(e.theta, e.h + e.ch + e.r + 6, '+' + pts, e.type === 'boss' ? '#ffd23f' : nb > 1.12 ? '#7dff8a' : (this.comboMult() > 1 ? '#ff9d3a' : '#ffffff'), e.type === 'boss' || this.comboMult() > 1);
      if (e.type !== 'boss' && e.spr.frame) {          // the body tumbles off, spinning, instead of just vanishing
        const c = this.add.image(0, 0, e.spr.texture.key, e.spr.frame.name).setOrigin(e.spr.originX, e.spr.originY).setDepth(e.spr.depth).setFlipX(e.spr.flipX).setTintFill(0xffffff);
        c.bsx = e.spr.bsx || 1; c.bsy = e.spr.bsy || 1;
        const away = Math.sign(angDiff(e.theta, this.pl.theta)) || 1;
        this.parts.push({ theta: e.theta, h: e.h, vt: away * rnd(110, 200), vh: rnd(260, 380), life: 0.75, spr: c, rot: 0, rv: away * rnd(9, 14), corpse: true, flashT: 0.07 });
      }
      this.killSfx(e);
      if (e.type === 'nibbler') this.fishPop(e);         // L7: the little fish go POP (armada.js)
      this.bang(e.theta, e.h + e.ch, e.type === 'boss' ? 90 : (e.big ? 30 : 14));
      if (e.type === 'boss') { this.cameras.main.flash(450, 255, 255, 255); buzz([80, 50, 80, 50, 220]); this.hitStop = 0.3; this.slowT = 1.4; this.camPunch(0.08); }
      else if (e.big) { buzz(25); this.hitStop = Math.max(this.hitStop || 0, 0.07); this.camPunch(0.025); }
      else this.hitStop = Math.max(this.hitStop || 0, 0.035);
      this.addLight(e.theta, e.h + e.ch, e.type === 'boss' ? 260 : (e.big ? 110 : 70), 0xffc060, e.type === 'boss' ? 1 : 0.7, 0.35);
      this.burst(e.theta, e.h + e.ch, e.type === 'boss' ? 'crumb' : 'spark', e.type === 'boss' ? 40 : 8, e.type === 'boss' ? 2 : 1);
      if (e.type === 'boss') {
        this.clearEBullets(); this.cameras.main.shake(300, 0.012); this.acidPools.length = 0; this.bossDown = true;
        for (const o of this.enemies) if (o !== e && o.hp > 0) { o.hp = 0; this.burst(o.theta, o.h + o.ch, 'spark', 6, 0.8); }   // his minions go pop with him: no stragglers to hunt down
      }
      if (e.type === 'germ' && !this.bossDown) {          // bacteria split in two (not once the boss is dead)
        for (const sd of [-1, 1]) { const c = this.makeEnemy('minigerm', wrap(e.theta + sd * 0.03), sd); c.h = e.h + e.ch * 0.5; c.vh = 260; this.enemies.push(c); }
      }
      const midSize = e.type !== 'boss' && ((ENEMY[e.type] && ENEMY[e.type].hp) || 0) >= 3;   // medium and big enemies can drop a timed power-up
      const pool = Object.keys(BUFFS).filter(k => BUFFS[k].from <= Math.floor(this.levelId) && !BUFFS[k].off);   // (v3.50: 'off' = retired)
      const fresh = pool.filter(k => !(this.buffsSeen || []).includes(k));
      const firstOfWave = midSize && this.waveBuff !== this.waveIdx; if (firstOfWave) { this.waveBuff = this.waveIdx; this.waveBuffRoll = this.levelId === 1 || Math.random() < 0.7; }   // (v3.02) the wave's power-up: only half the time (v3.69: 7 times in 10)
      if (e.big && !this.gotPower) {                     // the first big enemy always drops the Parmesan Power-Up
        this.gotPower = true;
        this.pickups.push({ kind: 'power', theta: e.theta, h: e.h + e.ch, vh: 220, life: 14, spr: (() => { const im = this.add.image(0, 0, 'power').setDepth(6); bakedGlow(im, 0xfff3a0, 3, 8); return im; })() });
      } else if (midSize && ((firstOfWave && this.waveBuffRoll) || Math.random() < (this.levelId === 1 ? 0.15 : 0.07)) && !this.pickups.some(p => p.kind === 'buff') && !this.pl.buff && pool.length) {   // (v3.70: level 1 is generous - a taste of the power)   // (v3.69: 4% -> 7% after the wave's first)   // (v2.41: 1 in 12 after the first, and never while one's running)
        // every wave's first medium/big kill drops a timed power-up, then 1 in 4 after that; ones not yet had this level come first
        const from = fresh.length ? fresh : pool, bk = from[Math.floor(Math.random() * from.length)], B = BUFFS[bk];
        (this.buffsSeen = this.buffsSeen || []).push(bk);
        this.pickups.push({ kind: 'buff', bk, theta: e.theta, h: e.h + e.ch, vh: 240, life: 14, spr: (() => { const im = this.add.image(0, 0, B.tex).setDepth(6); bakedGlow(im, B.col, 3, 8); return im; })() });
      } else if (e.big && Math.random() < 0.05) {        // later big ones: now and then another Parmesan (v2.45: 1 in 8, was 3 in 10; v3.02: 1 in 20)
        this.gotPower = true;
        this.pickups.push({ kind: 'power', theta: e.theta, h: e.h + e.ch, vh: 220, life: 14, spr: (() => { const im = this.add.image(0, 0, 'power').setDepth(6); bakedGlow(im, 0xfff3a0, 3, 8); return im; })() });
      } else if (Math.random() < (e.drop || 0) * (Run.on ? 0.35 : 1)) {   // (v3.136) runs: about a third as many wedges
        this.pickups.push({ kind: 'heal', theta: e.theta, h: e.h + e.ch, vh: 150, life: 12, spr: this.add.image(0, 0, 'wedge').setDepth(6) });
      }
      if (e.kind === 'ppblimp' && this.blimpDown) this.blimpDown(e);   // (v3.221) goes down burning
      e.spr.destroy();
      if (e.jet) e.jet.destroy();
      if (e.ov) for (const o of Object.values(e.ov)) o.destroy();
      if (e.face && e.face.destroy) e.face.destroy();          // (a welder's face is just which way it looks)
      this.enemies.splice(i, 1);
    }
  }

  // (v3.85) does player shot b hit enemy e? The old circle round its centre, OR an ellipse fitted to its sprite's solid
  // pixels, so a shot that visibly hits the art always counts (never harder to hit than before, only fairer)
  shotHits(e, b, pad) {
    if (dist2(b.theta, b.h, e.theta, e.h + e.ch) < (e.r + pad) * (e.r + pad)) return true;
    if (e.type === 'boss') return false;
    if (e.shape === undefined) {
      const S = texShape(this, e.spr.texture.key.replace(/@d$/, '')), k = e.spr.bsx || 1;
      e.shape = S ? { cx: ((S.x0 + S.x1) / 2 - S.w * e.spr.originX) * k, cy: -((S.y0 + S.y1) / 2 - S.h * e.spr.originY) * k, rx: (S.x1 - S.x0) / 2 * k, ry: (S.y1 - S.y0) / 2 * k } : null;
    }
    const Q = e.shape; if (!Q) return false;
    const px = pad * 0.6, dx = angDiff(b.theta, e.theta) * (R + b.h) - (e.spr.flipX ? -Q.cx : Q.cx), dy = b.h - (e.h + (e.lift || 0) + Q.cy);
    return (dx * dx) / ((Q.rx + px) * (Q.rx + px)) + (dy * dy) / ((Q.ry + px) * (Q.ry + px)) < 1;
  }
  // (v3.92) MULTI-KILLS: kills that come within 0.6 s of each other add up; from the second one on, the count is called
  // out big in the middle of the screen with a fanfare that climbs (the music ducks under it), and it earns trophies
  multiKill() {
    const now = this.t, M = this.mk || (this.mk = { n: 0, t: -9, shown: 0 });
    M.n = now - M.t <= 0.6 ? M.n + 1 : 1; M.t = now;
    if (M.n < 2) { M.shown = 0; return; }
    if (!this.training) Ach.best('multi', M.n);
    if (M.n === M.shown) return; M.shown = M.n;
    if (M.n < 3) { Sound.sfx('multi', 2); this.addScore(200); this.styleAdd('multi', 30); return; }   // (v3.224) a double: just the sound
    const words = ['', '', 'DOUBLE KILL!', 'TRIPLE KILL!', 'QUAD KILL!', 'MEGA KILL!', 'CHEESEPOCALYPSE!'], cols = ['', '', '#7dc8ff', '#7dff8a', '#ffd23f', '#ff9d3a', '#ff5a8a'];
    const k = Math.min(6, M.n);
    Sound.sfx('multi', k); Sound.duck(0.45 + k * 0.08);
    this.addScore(100 * (M.n - 1) * M.n); this.styleAdd('multi', 15 * M.n);
    if (this.mkText) this.mkText.destroy();
    if (this.bannerAt !== undefined && this.t - this.bannerAt < 1.2 && this.bannerText.alpha > 0.2) return;   // (v3.95) a main message is up: just the fanfare
    const W = this.scale.width, H = this.scale.height;
    const t = this.mkText = this.add.text(W / 2, Math.max(74, H * 0.22), words[k], { fontFamily: PIXEL, fontSize: (12 + k * 2) + 'px', color: cols[k], stroke: '#1a1020', strokeThickness: 7 }).setOrigin(0.5).setScrollFactor(0).setDepth(32).setScale(2.2).setAngle(-6);
    this.tweens.add({ targets: t, scale: 1, angle: 0, duration: 260, ease: 'Back.easeOut' });
    this.tweens.add({ targets: t, alpha: 0, y: Math.max(74, H * 0.22) - 20, delay: 700, duration: 380, onComplete: () => { t.destroy(); if (this.mkText === t) this.mkText = null; } });
    if (k >= 4) { this.cameras.main.flash(90, 255, 230, 160); this.camPunch(0.03); }
  }
  // (v3.88) AUTO QUALITY: if the game is really running slowly (under ~45 fps over 3 seconds of play), step the costliest
  // effects down for the rest of this level, one at a time: the moody light map, then the bloom, then the light halos
  perfTick() {
    const now = performance.now(), F = this.perf || (this.perf = { last: now, acc: 0, n: 0, step: 0 });
    const d = (now - F.last) / 1000; F.last = now;
    if (this.state !== 'play' || this.paused || d > 0.25 || F.step >= 3 || PERF_OFF) { F.acc = 0; F.n = 0; return; }   // (a long gap = backgrounded or loading: ignore it)
    F.acc += d; F.n++;
    if (F.acc < 3) return;
    const fps = F.n / F.acc; F.acc = 0; F.n = 0;
    if (fps >= 45) return;
    F.step++;
    if (F.step === 1 && this.px) { this.px.on = false; this.px.rt.setVisible(false); }
    else if (F.step <= 2) { try { this.cameras.main.removePostPipeline('LCBloom'); } catch (e) { /* ignore */ } if (F.step === 1) F.step = 2; }
    else { this.perfNoHalo = true; for (const im of this.lightPool) im.setVisible(false); }
    if (typeof Tel !== 'undefined' && Tel.note) Tel.note('autoQuality ' + F.step + ' at ' + fps.toFixed(0) + 'fps');
  }
  // (v3.86) BOSS TELLS: a big blinking "!" over the boss for the length of a wind-up, so every big attack is readable
  bossWarn(e, dur) {
    if (!e || !(dur > 0)) return;
    const tx = this.add.text(0, 0, '!', { fontFamily: PIXEL, fontSize: '22px', color: '#ffd23f', stroke: '#1a1020', strokeThickness: 6 }).setOrigin(0.5, 1).setDepth(9.8);
    this.warns.push({ e, t: dur, max: dur, tx }); Sound.sfx('zing');
  }
  drawWarns() {
    const dt = this.lastDt || 0.016;
    for (let i = this.warns.length - 1; i >= 0; i--) {
      const W = this.warns[i]; W.t -= dt;
      if (W.t <= 0 || !W.e || W.e.hp <= 0) { W.tx.destroy(); this.warns.splice(i, 1); continue; }
      const e = W.e, top = e.h + (e.ch || 0) + (e.r || 30) + 26, k = 1 - W.t / W.max;
      W.tx.bsx = W.tx.bsy = 1 + 0.25 * Math.abs(Math.sin(k * Math.PI * 4));
      this.place(W.tx, e.theta, top, 0);
      W.tx.setColor(Math.floor(this.t * 14) % 2 ? '#ff3a2a' : '#ffd23f');
    }
  }
  // ?hitbox: player shots hit the yellow circle OR the cyan ellipse; touching the red circle hurts Chris;
  // Chris's green circle is where he can be hit (enemy contact adds the enemy's red circle, enemy shots their orange one)
  drawHitboxes() {
    if (!this.hbG || !this.hbG.scene) this.hbG = this.add.graphics().setDepth(9.9);   // (the scene object is reused: a destroyed one is left over from the last run)
    const g = this.hbG, z = this.zoom, P = this.pl, sp = (t, h) => this.screenPos(t, h);
    g.clear().setVisible(true);
    const ell = (t, h, rx, ry, col) => { const c = sp(t, h); if (!c.vis) return; g.lineStyle(1.5, col, 0.9); g.save(); g.translateCanvas(c.x, c.y); g.rotateCanvas(angDiff(t, this.viewT())); g.strokeEllipse(0, 0, rx * 2 * z, ry * 2 * z); g.restore(); };
    for (const e of this.enemies) {
      if (e.hp <= 0) continue;
      ell(e.theta, e.h + e.ch, e.r + 8, e.r + 8, 0xffd23f);
      ell(e.theta, e.h + e.ch, e.r, e.r, 0xff3a3a);
      if (e.type !== 'boss') { if (e.shape === undefined) this.shotHits(e, { theta: 9, h: -9999 }, 8); const Q = e.shape;
        if (Q) ell(wrap(e.theta + (e.spr.flipX ? -Q.cx : Q.cx) / (R + e.h)), e.h + (e.lift || 0) + Q.cy, Q.rx + 5, Q.ry + 5, 0x5ce1ff); }
    }
    for (const b of this.eBullets) ell(b.theta, b.h, this.eShotR(b), this.eShotR(b), 0xff9a2a);
    if (P) ell(P.theta, P.h + (P.duck ? 10 : 22), P.duck ? 8 : 12, P.duck ? 8 : 12, 0x6aff6a);
    if (P) {                                                     // (v3.100) the bash: its reach (white) and the sweet spot (gold)
      const dir = P.facing || 1, cy = P.h + (P.duck ? 28 : 34), S = CFG.bashSweet, rg = CFG.bashRange;
      ell(wrap(P.theta + dir * rg * 0.5 / R), cy, rg * 0.55, 34, 0xffffff);
      ell(wrap(P.theta + dir * rg * S.at / R), cy, rg * S.w + 4, S.h + 4, 0xffd23f);
    }
  }
  // (v3.85) an enemy shot's hit radius against Chris: never bigger than what you can see of it
  eShotR(b) {
    if (b.hr === undefined) { const S = texShape(this, b.kind); b.hr = S ? Math.min(b.r, Math.max(3, S.r90 * (b.spr.bsx || 1))) : b.r; }
    return b.hr;
  }
  addEBullet(kind, theta, h, vt, vh, r, life) {
    const glow = { spore: 0x7dff8a, blade: 0xdfe6f0, pepper: 0xff6a3a, ghostorb: 0x9fd8ff, chili: 0xff4a2a, psyorb: 0xc080ff, curd: 0xffe68a, mm_wisp: 0xa050ff, ghostcow0: 0x7ab8ff, marinara: 0xff3a1a, mg_glob: 0xff8a2a, mg_bomb: 0xff8a2a, boulder: 0xff6a1a, pizzacutter: 0xdfe6f0 }[kind] || 0xffc040;
    const b = {
      kind, theta: wrap(theta), h, vt: vt * Settings.dk.shot, vh: vh * Settings.dk.shot, r, life: life / Settings.dk.shot,
      spin: 0, spinV: (kind === 'cube' || kind === 'meatball' || kind === 'chili') ? rnd(-6, 6) : (kind === 'ham' ? rnd(-3, 3) : (kind === 'blade' ? 16 : (kind === 'pepper' ? 12 : 0))),
      spr: (() => { const im = this.add.image(0, 0, kind).setDepth(8); if (!FX_ANIM[kind]) bakedGlow(im, glow, 2, 6); return im; })()
    };
    if (FX_ANIM[kind]) { Object.assign(b, FX_ANIM[kind], { animPh: Math.floor(Math.random() * 3) }); if (b.scale) b.spr.bsx = b.spr.bsy = b.scale; }   // (animated: no baked glow, the bloom does that)
    b.gcol = glow; b.trail = [];                                               // (v3.38) for the glow + trail (bulletFx)
    this.eBullets.push(b);
    return b;
  }
  // (v3.38) ENEMY SHOTS GLOW: a soft halo that breathes, a fading comet-trail behind them, and the biggest ones light
  // up the ground as they pass. One additive graphics layer for the lot, so it's cheap.
  bulletFx() {
    if (!this.bfxG) this.bfxG = this.add.graphics().setDepth(7.95).setBlendMode(Phaser.BlendModes.ADD);
    const g = this.bfxG, z = this.zoom || 1, t = this.t || 0; g.clear();
    for (const b of this.eBullets) {
      if (!b.trail) b.trail = [];
      const p = this.screenPos(b.theta, b.h); if (!p.vis) { b.trail.length = 0; continue; }
      const col = b.reflected ? 0xff8ad8 : (b.gcol || 0xffc040), r = Math.max(3, b.r || 6) * z;
      b.age = (b.age || 0) + (this.lastDt || 0.016);
      const K = 0.8 * Math.min(1, b.life > 0 ? b.life / 0.35 : 0);              // (v3.44) 20% dimmer than before, and it fades out with the shot
      if (b.age < 0.12 && !b.reflected) { const f = 1 - b.age / 0.12; g.fillStyle(0xffffff, 0.55 * f).fillCircle(p.x, p.y, r * (1.6 + 1.6 * (1 - f))); g.fillStyle(col, 0.45 * f).fillCircle(p.x, p.y, r * (3 + 3 * (1 - f))); }   // the muzzle flash
      b.trail.unshift({ x: p.x, y: p.y }); if (b.trail.length > 12) b.trail.length = 12;
      for (let i = b.trail.length - 1; i >= 1; i--) {                           // the comet tail
        const q = b.trail[i], k = 1 - i / b.trail.length;
        g.fillStyle(col, 0.32 * k * K).fillCircle(q.x, q.y, r * (0.4 + 0.75 * k));
      }
      const pulse = 1 + 0.18 * Math.sin(t * 14 + b.theta * 50);
      g.fillStyle(col, 0.1 * K).fillCircle(p.x, p.y, r * 3.4 * pulse);          // the halo
      g.fillStyle(col, 0.2 * K).fillCircle(p.x, p.y, r * 2.2 * pulse);
      g.fillStyle(col, 0.3 * K).fillCircle(p.x, p.y, r * 1.4 * pulse);
      g.fillStyle(0xffffff, 0.25 * K).fillCircle(p.x, p.y, r * 0.75);
      if (Math.sin(t * 23 + b.theta * 90) > 0.85) { g.fillStyle(0xffffff, 0.4 * K).fillRect(p.x - r * 1.8, p.y - 0.5, r * 3.6, 1).fillRect(p.x - 0.5, p.y - r * 1.8, 1, r * 3.6); }   // a twinkle                  // a hot core
      if ((b.r || 0) >= 8 && (b.litT = (b.litT || 0) - (this.lastDt || 0.016)) <= 0) { b.litT = 0.12; this.addLight(b.theta, b.h, 34 + b.r * 3, col, 0.4 * K, 0.14); }
    }
  }

  clearEBullets() {
    for (const b of this.eBullets) this.ebFade(b);
    this.eBullets = [];
  }
  // (v3.44) a shot that's being cleared away: a quick swell and fade with a wisp of smoke, not a blink
  ebFade(b) {
    const s = b.spr; if (!s || !s.active) return;
    try { if (this.sys && this.sys.isActive() && this.tweens) { this.burst(b.theta, b.h, 'spark', 2, 0.4); this.tweens.add({ targets: s, alpha: 0, scaleX: s.scaleX * 1.6, scaleY: s.scaleY * 1.6, duration: 220, onComplete: () => s.destroy() }); return; } } catch (e) { /* the scene's going */ }
    s.destroy();
  }

  updatePlayerBullets(dt) {
    for (let i = this.pBullets.length - 1; i >= 0; i--) {
      const b = this.pBullets[i];
      b.age += dt;
      b.bt = wrap(b.bt + (b.vt / R) * dt);
      if (b.grav) b.vh -= b.grav * dt;
      b.bh += b.vh * dt;
      const w = Math.sin(b.age * 38 + b.ph) * (b.wob === undefined ? 5 : b.wob);      // corkscrew: pasta twisting out of the extruder
      b.theta = wrap(b.bt + (b.px * w) / R);
      b.h = b.bh + b.py * w;

      const roofH = this.cave && this.cave.ring > 0 ? this.def.cave.rings[this.cave.ring].ceil : CFG.jetCeiling + 30;
      if (this.def.ricochet && !b.grav && (b.bnc || 0) < 2 && (b.bh < 0 || b.bh > roofH)) {   // L8: shots bounce off floor and ceiling
        b.bh = b.bh < 0 ? -b.bh : 2 * roofH - b.bh; b.vh = -b.vh; b.bnc = (b.bnc || 0) + 1; b.age = Math.max(0, b.age - 0.2);
        b.h = b.bh; this.burst(b.theta, Math.max(0, b.h), 'spark', 3, 0.5);
      }
      if (b.mac) {                                        // MAC-GRINDER in flight: the elbow tumbles, strings a ribbon of sauce behind it and drips as it goes
        b.spr.setTexture('mac' + (Math.floor(b.age * 20 + b.ph) % 3));
        b.tr.unshift(b.theta, b.h); if (b.tr.length > 14) b.tr.length = 14;
        if ((b.dripT -= dt) <= 0) { b.dripT = rnd(0.07, 0.16); this.macDrip(b.theta, b.h, b.vt * 0.12, b.vh * 0.12 - rnd(0, 40)); }
      }
      if (b.blast) {                                      // SWISS-SHOT in flight: spinning, stretched along its path, shedding ghosts and molten drips
        b.rot += dt * 11 * Math.sign(b.vt || 1); b.sq = Math.max(0, (b.sq || 0) - dt * 5);
        const spd = Math.hypot(b.vt, b.vh), st = Math.min(0.28, spd / 2600), q = b.sq * Math.cos(b.sq * 9);
        b.spr.sqx = (1 + st) * (1 + 0.45 * q); b.spr.sqy = (1 - st * 0.6) * (1 - 0.4 * q);
        if ((b.trailT -= dt) <= 0) {
          b.trailT = 0.035;
          const gh2 = this.add.image(0, 0, 'swissball').setDepth(7.9).setTint(0xffc040).setAlpha(0.5); gh2.bsx = gh2.bsy = b.spr.bsx * 0.8;
          this.parts.push({ theta: b.theta, h: b.h, vt: 0, vh: 0, life: 0.22, fade: 0.22, a0: 0.5, spr: gh2, noGrav: true, grow: -b.spr.bsx * 2.4, rot: b.rot, rv: 0 });
          if (Math.random() < 0.6) this.burst(b.theta, b.h, 'crumb', 1, 0.35);
        }
        if (b.bounce > 0 && b.bh < 0 && b.vh < 0) {       // BOUNCE: it skips off the ground with a splat and a small burst, and carries on
          b.bounce--; b.bh = 2; b.h = 2; b.vh = Math.max(190, -b.vh * 0.62); b.vt *= 0.86; b.sq = 1; b.age = Math.max(0, b.age - 0.9);
          this.swissBlast(b.theta, 0, b.blast * 0.5, b.blastDmg * 0.45, (b.bossDmg || this.weapon.bossDmg) * 0.45, false, true);
        }
      }
      let dead = b.age > (b.life || CFG.bulletLife) || b.h < 0;
      if (!dead) for (let j = this.eBullets.length - 1; j >= 0; j--) {      // shootable enemy shots (the Croque's missiles)
        const m = this.eBullets[j];
        if (!m.shootable || dist2(b.theta, b.h, m.theta, m.h) > (m.r + 9) * (m.r + 9)) continue;
        if (m.hp > 1) { m.hp--; m.spr.setTintFill(0xffffff); this.time.delayedCall(60, () => { if (m.spr.active) m.spr.clearTint(); }); this.burst(m.theta, m.h, 'crumb', 3, 0.6); Sound.sfx('bonk'); if (!b.plough) { dead = true; break; } continue; }   // tough ones (boulders) take a few
        this.bang(m.theta, m.h, 18); this.burst(m.theta, m.h, 'flame', 6, 0.8); Sound.sfx('kill'); buzz(20);
        this.addScore(100); this.popup(m.theta, m.h + 14, '+100', '#ffd23f', false);
        m.spr.destroy(); this.eBullets.splice(j, 1);
        if (!b.plough) { dead = true; break; }
      }
      if (b.h < 0 && !b.blast && Math.random() < 0.6) this.burst(b.theta, 2, 'spark', 2, 0.35);   // shots aimed down spark off the ground
      if (!dead && this.chaser) {                         // shooting the rolling Pepper Jack slows it a touch
        const C = this.chaser;
        if (dist2(b.theta, b.h, C.theta, C.r) < (C.r + 6) * (C.r + 6)) { dead = true; C.v *= 0.92; this.burst(b.theta, b.h, 'crumb', 3, 0.6); C.hurtT = 0.12;
          if (!(C.stun > 0) && !(C.stagCd > 0)) { C.stag = (C.stag || 0) + (b.dmg || 1); if (C.stag >= 12) { C.stag = 0; C.stagCd = 3.2; this.stunChaser(1.7); if (this.gz) this.gorgeFling(C, 2); } }   // (v2.61) enough hits: it reels back, and rind flies
        }
      }
      if (!dead && this.ball && this.ballShot(b)) dead = true;
      if (!dead && this.campCave && this.camp && this.campCaveShot(b)) dead = true;
      if (!dead && this.camp && this.toysOn && this.toyShot(b)) dead = true;
      if (!dead && this.gz && this.gorgeHit(b.theta, b.h, 6)) dead = true;
      if (!dead && this.az && this.armadaHit(b.theta, b.h, 6, b.dmg || 1)) dead = true;
      if (false) {
      }
      if (!dead && b.deflected) { /* glancing off a shield: harmless now */ }
      else if (!dead && b.plough) {                            // Swiss-Shot: ploughs THROUGH enemies, shrinking (and losing blast) with every one
        if (!b.hits) b.hits = [];
        for (const e of this.enemies) {
          if (e.hp <= 0 || e.phased || b.hits.includes(e)) continue;
          if (!this.shotHits(e, b, 9 * b.spr.bsx)) continue;
          if (e.type === 'boss') { dead = true; break; }  // too big to plough through: burst on it
          b.hits.push(e);
          if (this.hitK(e) === 0) { this.deflect(e, b.theta, b.h, b); break; }
          e.hp -= b.ploughDmg * this.hitK(e); this.knock(e, b.theta, 190);
          if (!(e.flashCd > 0)) { e.flash = 0.06; e.flashCd = 0.15; e.spr.setTintFill(0xffffff); e.spr.hsq = 1; }
          this.burst(b.theta, b.h, 'crumb', 8, 0.9); this.bang(b.theta, b.h, 14);
          Sound.sfx('bonk'); this.hitStop = Math.max(this.hitStop || 0, 0.03);
          const k = e.hp > 0 ? 0.72 : 0.82;               // a tough one that survives takes more out of the ball
          b.spr.bsx *= k; b.spr.bsy *= k; b.blast *= k; b.blastDmg *= k; b.ploughDmg *= k;
          b.vt *= 0.94; b.vh *= 0.94;
          if (b.spr.bsx < b.minScale) { dead = true; break; }      // worn down to a crumb: pops early
        }
      } else if (!dead) {
        for (const e of this.enemies) {
          if (e.phased) continue;                                // a poltergeist out of phase: shots pass right through
          if (b.hits && b.hits.includes(e)) continue;           // a piercing noodle hits each enemy once
          if (this.shotHits(e, b, 8)) {
            const hk = this.hitK(e, b.theta, b.h);
            if (hk === 0) { this.deflect(e, b.theta, b.h, b); break; }
            if (e.ai === 'milkmaid') this.mmOnHit(e, b.theta, b.h);
            if (e.ai === 'magmagolem') this.mgOnHit(e, b.theta, b.h);
            e.hp -= (b.dmg || 1) * hk; if (this.buffOn('sauce')) e.burn = 2;
            if (e.launch) this.juggleHit(e);                      // (v3.16) a flying rat stays up
            this.knock(e, b.theta, 70 * Math.sqrt(b.dmg || 1));
            this.hitSfx(e);
            if (!(e.flashCd > 0)) { e.flash = 0.05; e.flashCd = 0.15; e.spr.setTintFill(0xffffff); e.spr.hsq = 1; }      // limited blink rate, not constant flicker
            if (b.hits) { b.hits.push(e); this.burst(b.theta, b.h, 'spark', 3, 0.4); if (b.hits.length >= b.pierce) { dead = true; break; } }
            else { dead = true; break; }
          }
        }
      }
      if (!dead && this.cave && this.caveValveHit(b)) dead = true;
      if (!dead && this.relics.length && this.relicHit(b.theta, b.h, 6, b.dmg || 1)) dead = true;
      if (!dead && this.lumps.length && this.lumpHit(b.theta, b.h, 6, b.dmg || 1)) dead = true;
      if (!dead && this.blocks && this.blocks.length && this.blockHit(b.theta, b.h, b.dmg || 1)) dead = true;
      if (!dead && this.chips && this.chips.length && this.chipHit(b.theta, b.h, b.dmg || 1)) dead = true;
      if (dead && b.blast) {
        this.swissBlast(b.theta, Math.max(0, b.h), b.blast, b.blastDmg, b.bossDmg || this.weapon.bossDmg, b.charged, b.mini);
        for (let k = 0; k < (b.cluster || 0); k++) {       // CLUSTER: a big one bursts into little ones that scatter and pop
          const an = Math.PI * (0.18 + 0.64 * (k + 0.5) / b.cluster) + rnd(-0.12, 0.12), v = rnd(260, 380), th0 = b.theta, h0 = Math.max(6, b.h);
          const im = this.add.image(0, 0, 'swissball').setDepth(8); im.bsx = im.bsy = (this.weapon.ballScale || 2.2) * 0.42;
          this.pBullets.push({ bt: th0, bh: h0, theta: th0, h: h0, vt: Math.cos(an) * v, vh: Math.sin(an) * v, px: 0, py: 0, ph: 0, age: 0, life: 2.4, wob: 0, dmg: 0, pierce: 0, hits: null, grav: 620,
            blast: b.blast * 0.42, blastDmg: b.blastDmg * 0.3, bossDmg: (b.bossDmg || this.weapon.bossDmg) * 0.3, charged: false, plough: false, ploughDmg: 0, minScale: 0, bounce: b.miniBounce || 0, cluster: 0, rot: 0, trailT: 0, mini: true, spr: im });
        }
      }
      if (dead && b.mac) this.macSplat(b, !(b.age > (b.life || CFG.bulletLife)));
      if (dead) { b.spr.destroy(); this.pBullets.splice(i, 1); }
    }
    this.reapEnemies();
  }

  updateEnemyBullets(dt) {
    const P = this.pl;
    for (let i = this.eBullets.length - 1; i >= 0; i--) {
      if (this.state !== 'play') return;                // a hit just ended the game (and cleared the bullets)
      const b = this.eBullets[i];
      if (!b) continue;
      if (b.home > 0) {                                  // homing (pepperoni): steer towards Chris for a while
        b.home -= dt;
        const ex = angDiff(P.theta, b.theta) * R, ey = P.h + 22 - b.h, len = Math.hypot(ex, ey) || 1, v = b.homeV || 160;
        b.vt += (ex / len * v - b.vt) * Math.min(1, dt * 2.2); b.vh += (ey / len * v - b.vh) * Math.min(1, dt * 2.2);
      }
      if (b.grav) b.vh -= b.grav * dt;
      if (b.curl) { const c = Math.cos(b.curl * dt), sn = Math.sin(b.curl * dt), vt0 = b.vt; b.vt = vt0 * c - b.vh * sn; b.vh = vt0 * sn + b.vh * c; }   // curling paths (the Milkmaid's spiral rings)
      b.theta = wrap(b.theta + (b.vt / R) * dt);
      b.h += b.vh * dt;
      b.life -= dt;
      if (b.smoke !== undefined && (b.smoke -= dt) <= 0) { b.smoke = 0.06; const L = Math.hypot(b.vt, b.vh) || 1; this.burst(wrap(b.theta - b.vt / L * 10 / R), b.h - b.vh / L * 10, 'spark', 1, 0.25); }   // rocket trail
      if (this.buffOn('magnet')) {                       // Magnet Fork: shots bend away
        const ex = angDiff(b.theta, P.theta) * R, ey = b.h - (P.h + 22), dd = Math.hypot(ex, ey);
        if (dd < 110 && dd > 1) { b.vt += ex / dd * 420 * dt; b.vh += ey / dd * 420 * dt; }
      }
      b.spin += b.spinV * dt;
      if (b.anim) {                                      // animated shots (the Baron's spores and globes): flip frames, leave a trail
        const fr = b.anim[Math.floor(this.t * (b.animFps || 10) + b.animPh) % b.anim.length]; if (b.spr.texture.key !== fr) b.spr.setTexture(fr);
        if ((b.trailT = (b.trailT || 0) - dt) <= 0) { b.trailT = b.trailEvery || 0.05; const im = this.add.image(0, 0, b.trailTex).setDepth(7.9); im.bsx = im.bsy = rnd(0.5, 0.9); this.parts.push({ theta: b.theta, h: b.h, vt: rnd(-15, 15), vh: rnd(-30, 10), life: rnd(0.25, 0.45), spr: im, noGrav: true, rot: 0, rv: 0 }); }
      }
      if (b.tri) {                                       // triangular zig-zag: the sideways push flips every fraction of a second
        b.tri.t += dt; if (b.tri.t > b.tri.per) { b.tri.t = 0; b.tri.s = -b.tri.s; b.tri.per = rnd(0.25, 0.42); }
        const L = Math.hypot(b.tri.bx, b.tri.by) || 1, px = -b.tri.by / L, py = b.tri.bx / L;
        b.vt = b.tri.bx + px * 170 * b.tri.s; b.vh = b.tri.by + py * 170 * b.tri.s;
      }
      if (b.bomb) {
        b.spr.setTint(Math.floor(this.t * 14) % 2 ? 0xffffff : 0xffd0a0);
        if (b.h <= 4 && !b.bounced) { b.bounced = true; b.h = 5; b.vh = 260; b.vt = (b.vt || 0) + (Math.random() < 0.5 ? -60 : 60); Sound.sfx('clunk'); }   // a Pepp-Grenade bounces once...
        else if (b.h <= 4) {                                  // KA-BLAM: greasy shrapnel fans up and out
          this.bang(b.theta, 6, 24); this.burst(b.theta, 6, 'flame', 6, 0.8); Sound.sfx('kill'); this.cameras.main.shake(70, 0.004);
          for (let k = 0; k < 6; k++) { const a = -1.2 + k * 0.48, sh = this.addEBullet('pepper', b.theta, 8, Math.sin(a) * 210, Math.cos(a) * 240, 6, 1.4); sh.grav = 520; sh.spr.bsx = sh.spr.bsy = 0.6; }
          b.life = 0;
        }
      }
      if (b.caveWave && this.cave && this.caveWallHit(b.theta)) { this.burst(b.theta, b.h, 'spark', 3, 0.5); b.life = 0; }   // cheese waves splat on the rock walls
      if (b.acid && b.h <= 6) { this.acidSplat(b.theta); b.life = 0; }            // the Baron's cheese globe splats into a pool of acid
      if (b.pizza) {                                     // (v2.57) the oven drone's flying pizza: trails smoke, splats on the crust
        if (Math.random() < dt * 14) { const im = this.add.image(0, 0, 'puff').setDepth(7.8).setTint(0x3a2a24).setAlpha(0.5); im.bsx = im.bsy = rnd(0.2, 0.35); this.parts.push({ theta: b.theta, h: b.h, vt: rnd(-10, 10), vh: rnd(10, 30), life: rnd(0.5, 0.8), noGrav: true, grow: 1.2, spr: im }); }
        if (b.h <= 6) { this.burst(b.theta, 6, 'flame', 5, 0.7); this.burst(b.theta, 6, 'crumb', 8, 0.9); this.bang(b.theta, 6, 22); Sound.sfx('splat'); this.cameras.main.shake(60, 0.003); b.life = 0; }
      }
      if (b.shadow && b.h <= 4) { this.burst(b.theta, 4, 'crumb', 5, 0.6); Sound.sfx('clunk'); b.life = 0; }   // a falling bone lands
      if (b.life < 0.35 && b.life > 0) b.spr.setAlpha(Math.max(0, b.life / 0.35));   // (v3.44) shots fade out at the end of their life, not blink out
      let dead = b.life <= 0 || b.h < -2;
      if (b.reflected && b.from && b.from.hp > 0 && this.enemies.includes(b.from)) {   // (v3.35) a parried sniper bolt homes in on its sniper
        const T = b.from, dx = angDiff(T.theta, b.theta) * R, dy = T.h + T.ch - b.h, L = Math.hypot(dx, dy) || 1, sp = Math.max(420, Math.hypot(b.vt, b.vh));
        b.vt += (dx / L * sp - b.vt) * Math.min(1, dt * 8); b.vh += (dy / L * sp - b.vh) * Math.min(1, dt * 8);
      }
      if (b.reflected) { if (!dead && this.reflectHit(b)) dead = true; if (dead) { b.spr.destroy(); this.eBullets.splice(i, 1); } continue; }   // (v3.16) parried back
      if (!dead && P.dash) { const rr = b.r + 22; if (dist2(b.theta, b.h, P.theta, P.h + 22) < rr * rr) this.closeCall(); }   // (v3.20) dodged right through it
      if (!dead && P.invuln <= 0 && !P.dash) {
        const rr = this.eShotR(b) + (P.duck ? 8 : 12);
        if (dist2(b.theta, b.h, P.theta, P.h + (P.duck ? 10 : 22)) < rr * rr) { this.hurt(); dead = true; }
      }
      if (dead) { b.spr.destroy(); this.eBullets.splice(i, 1); }
    }
  }

  // an enemy's cheddar bursts out of it as coins: grab them within 10 seconds or they're gone (they blink for the last 3)
  spillCheddar(theta, h, total) {
    total = Math.max(1, Math.round(total * CHEDDAR_K * (this.cheddarX2 ? 2 : 1)));   // (v3.48: a MEGA WHEEL '2X' doubles it for a level)                    // (v3.47) 20% less cheddar everywhere: levelling up was too quick
    const n = Math.min(total, total >= 40 ? 10 : 5);
    for (let k = 0; k < n; k++) {
      const val = Math.floor(total / n) + (k < total % n ? 1 : 0), im = this.add.image(0, 0, 'cheddar').setDepth(6.1);
      im.bsx = im.bsy = val >= 20 ? 1.5 : val >= 6 ? 1.2 : 0.95;
      this.pickups.push({ kind: 'cheddar', val, theta, h: Math.max(4, h), vt: rnd(-150, 150), vh: rnd(200, 380), life: 29, spr: im });
    }
  }
  updatePickups(dt) {
    const P = this.pl;
    if (this.coinAcc && (this.coinAccT -= dt) <= 0) { this.popup(P.theta, P.h + 62, '+' + this.coinAcc + ' CHEDDAR', '#ffd23f', this.coinAcc >= 50); this.coinAcc = 0; }
    for (let i = this.pickups.length - 1; i >= 0; i--) {
      const p = this.pickups[i];
      const magB = this.buffOn('magnet');               // Magnet Fork (the power-up, or the shop's permanent one with a shorter reach): everything comes to Chris
      p.pull = (magB || this.magOwned) && Math.abs(angDiff(p.theta, P.theta)) * R < (magB ? 420 : 250) && this.state === 'play';
      if (p.kind === 'cheddar' && this.bossDown && !p.suck && (p.h <= 2 || p.life < 28.3)) p.suck = true;   // (v3.04) the boss is down: once his coins land they all come flying to Chris
      if (p.kind === 'cheddar' && (this.state === 'play' || this.state === 'rescue')) {   // CHEDDAR sucks in by itself once you're close: within ~140px, or anywhere in a column above / below you
        const cx = angDiff(p.theta, P.theta) * R, cy = p.h - (P.h + 24), cd = Math.hypot(cx, cy), big = this.magOwned || magB;
        const near = big ? (cd < 140 || (Math.abs(cx) < 80 && Math.abs(cy) < 300)) : (cd < 70 || (Math.abs(cx) < 75 && p.h < 50 && P.h < 60));   // (v3.86: a wider tug without the magnet)   // (no magnet: just a little tug along the ground)
        if (p.suck || near || p.pull) {
          p.suck = true; p.pull = true; p.pullT = (p.pullT || 0) + dt;
          const sp = Math.min(cd, (260 + 1100 * p.pullT) * dt) / (cd || 1);                  // homes straight in, faster and faster
          p.theta = wrap(p.theta - cx * sp / R); p.h -= cy * sp; p.vh = 0; p.vt = 0;
          p.spr.setAlpha(1);
        }
      }
      if (p.pull && !p.suck) {
        p.theta = wrap(p.theta + Math.sign(angDiff(P.theta, p.theta)) * Math.min(Math.abs(angDiff(P.theta, p.theta)), 360 / R * dt));
        p.h += (P.h + 14 - p.h) * Math.min(1, dt * 4); p.vh = 0; p.vt = 0; p.pullT = (p.pullT || 0) + dt;
      }
      if (p.hover !== undefined && !p.pull) { p.vh = 0; p.h = p.hover + Math.sin(this.t * 2.2 + p.theta * 5) * 6; } else
      p.vh -= this.gAt(p.theta) * 0.6 * dt;
      p.h += p.vh * dt;
      if (p.vt) { p.theta = wrap(p.theta + p.vt / R * dt); if (p.h <= 0) { p.vt *= Math.exp(-5 * dt); if (p.vh < -90) { p.vh = -p.vh * 0.4; p.h = 0.5; } } }   // (coins scatter, bounce and roll to a stop)
      if (p.kind === 'cheddar' && !p.suck) p.spr.setAlpha(p.life < 5 && Math.floor(p.life * (p.life < 2 ? 12 : 6)) % 2 ? 0.25 : 1);
      if (p.kind === 'buff') p.spr.setScale(p.spr.scaleX * (1 + 0.1 * Math.sin(this.t * 8)));
      if (p.h <= 0) { p.h = 0; p.vh = 0; }
      p.life -= dt;
      let dead = p.life <= 0;
      if (!dead && dist2(p.theta, p.h + 8, P.theta, P.h + 22) < 36 * 36) {   // (v3.86: 30 -> 36, pickups are easier to grab)
        if (p.pull) { this.burst(P.theta, P.h + 26, 'spark', 3, 0.6); if (this.t - (this.magLT || 0) > 0.25) { this.magLT = this.t; this.addLight(P.theta, P.h + 26, 46, 0x8ad8ff, 0.5, 0.12); } }   // snapped onto the fork
        if (p.kind === 'buff' && p.bk === 'magnet' && this.magOwned) {       // already own the fork for good: it's worth cheddar instead
          Shop.earn(this.registry, 40); P.coinPop = 0.4; Sound.sfx('power'); this.addScore(300); this.banner('SPARE MAGNET FORK!\n+40 CHEDDAR');
        } else
        if (p.kind === 'buff' && p.bk === 'slowmo' && this.ctPocketAdd(p)) { /* (v3.24) saved for later: CHEESE TIME */ }
        else if (p.kind === 'buff') this.startBuff(p.bk);
        else if (p.kind === 'cheddar') { Shop.earn(this.registry, p.val); Ach.stat('cheddar', p.val); Sound.sfx('pickup'); P.coinPop = 0.25; this.coinAcc = (this.coinAcc || 0) + p.val; this.coinAccT = 0.22; }
        else if (p.kind === 'power') {
          // PARMESAN POWER (v2.46): +1 gun level for 15 seconds, not for good (the shop's START CHIPS are the lasting kind)
          const up = this.gunLvBase(this.weapon.id) < 4; P.power = up ? CFG.powerT : 0; P.overheat = false; P.ammo = 1; this.addScore(up ? 500 : 1500); P.lvFlash = 1.2;
          this.addLight(P.theta, P.h + 30, 150, 0xfff3a0, 1, 0.5);
          Sound.sfx('power');
          buzz([20, 30, 20, 30, 60]);
          this.bang(P.theta, P.h + 24, 26);
          this.banner(up ? this.weapon.short + ' LEVEL ' + this.lv + '!' : 'MAX LEVEL! +1500');
        } else {
          if (P.hp < this.maxHp) { P.hp = Math.min(this.maxHp, P.hp + 1); this.updateHearts(); }
          this.addScore(50);
          Sound.sfx('pickup'); Sound.say('yum');
          buzz(20);
        }
        this.burst(p.theta, p.h + 8, 'spark', 6, 0.6);
        dead = true;
      }
      if (dead) { p.spr.destroy(); this.pickups.splice(i, 1); }
    }
  }

  // ---- Mac-Grinder sauce: drips, splats and the glowing ribbons behind the shots
  macDrip(theta, h, vt, vh) {
    if (this.parts.length > 170) return;
    const im = this.add.image(0, 0, 'macdrip').setDepth(7.9); im.bsx = im.bsy = rnd(0.7, 1.15);
    this.parts.push({ theta, h, vt, vh, life: rnd(0.35, 0.6), fade: 0.25, spr: im, rot: 0, rv: 0 });
  }
  macSplat(b, hit) {                                      // hit something: a star of cheese, flung drips and a pop of light. Ran out of puff: it just fizzles.
    const h = Math.max(2, b.h), dir = Math.sign(b.vt) || 1;
    const im = this.add.image(0, 0, 'macsplat').setDepth(9.1); im.bsx = im.bsy = hit ? 0.55 : 0.3;
    this.parts.push({ theta: b.theta, h, vt: 0, vh: 0, life: hit ? 0.2 : 0.13, fade: hit ? 0.2 : 0.13, noGrav: true, grow: hit ? 5 : 2.5, spr: im, rot: rnd(0, TAU), rv: rnd(-3, 3) });
    if (!hit) return;
    for (let k = 0; k < 3; k++) this.macDrip(b.theta, h, -dir * rnd(20, 190), rnd(40, 260));
    if (this.lights.length < 22) this.addLight(b.theta, h, 54, 0xffc040, 0.9, 0.14);
  }
  // ---- CHEESE JAM: the gauge has run dry and the gun has clogged. Pure show (the gun was already going to stop):
  // it bucks back with a belch of smoke and a gob of cheese, then smokes, drips and gives the odd cough while it sorts itself out.
  jamSmoke(th, h, n, big) {
    for (let k = 0; k < n && this.parts.length < 180; k++) {
      const im = this.add.image(0, 0, 'puff').setDepth(8.4).setTint(k % 3 ? 0xb8b2c4 : 0x7a7488); im.bsx = im.bsy = rnd(0.26, 0.42) * (big ? 1.5 : 1);
      this.parts.push({ theta: wrap(th + rnd(-6, 6) / R), h: h + rnd(0, 10), vt: rnd(-30, 30) + this.pl.facing * (big ? rnd(20, 90) : 0), vh: rnd(50, 120), life: rnd(0.8, 1.4), fade: 1.2, a0: 1, noGrav: true, grow: big ? 1.3 : 0.9, spr: im, rot: 0, rv: 0 });
    }
  }
  gunJam() {
    const P = this.pl, M = this.muzzle; if (P.jam) return;
    P.jam = { t: 0, steam: 0, drip: 0, cough: rnd(0.5, 0.8) };
    P.jamKick = 1; Sound.sfx('jam'); buzz([30, 40, 60]);
    const th = M ? M.theta : P.theta, h = M ? M.h : P.h + 36;
    this.jamSmoke(th, h, 7, true);
    const im = this.add.image(0, 0, 'macsplat').setDepth(9.1); im.bsx = im.bsy = 0.45;
    this.parts.push({ theta: th, h, vt: 0, vh: 0, life: 0.22, fade: 0.22, noGrav: true, grow: 4, spr: im, rot: rnd(0, TAU), rv: 2 });
    for (let k = 0; k < 7; k++) this.macDrip(th, h, P.facing * rnd(20, 220), rnd(40, 280));
    this.burst(th, h, 'spark', 6, 0.9);
  }
  jamUpdate(dt) {
    const P = this.pl, J = P.jam, M = this.muzzle;
    P.jamKick = Math.max(0, (P.jamKick || 0) - dt * 4.5);
    if (!J) return;
    const th = M ? M.theta : P.theta, h = M ? M.h : P.h + 36;
    if (!P.overheat) { P.jam = null; P.jamShake = 0; P.jamBang = 0; P.jamKick = Math.max(P.jamKick, 0.45); this.jamSmoke(th, h, 3); for (let k = 0; k < 3; k++) this.macDrip(th, h, P.facing * rnd(60, 200), rnd(40, 160)); return; }   // sorted: one last cough clears the barrel
    J.t += dt;
    if ((J.steam -= dt) <= 0) { J.steam = rnd(0.05, 0.1); this.jamSmoke(th, h, 2); }                 // smoke curling off the muzzle
    if ((J.drip -= dt) <= 0) { J.drip = rnd(0.12, 0.28); this.macDrip(th, h - 3, rnd(-15, 15), rnd(-10, 20)); }   // cheese running out of it
    // CHRIS LOSES HIS TEMPER WITH IT: a furious shake, then a thump with his fist, over and over until it clears
    if (P.bashT > 0 || P.grabbed || this.state !== 'play') { P.jamShake = 0; P.jamBang = 0; return; }
    // (half a second of shaking, then TWO deliberate thumps half a second each, a breath, and round again)
    J.cyc = (J.cyc || 0) + dt; const c = J.cyc % 1.9, bi = c < 0.5 ? -1 : c < 1.0 ? 0 : c < 1.5 ? 1 : -1;
    P.jamShake = c < 0.5 ? 1 : bi >= 0 ? 0.1 : 0; P.jamBang = bi >= 0 ? (c - 0.5 - bi * 0.5) / 0.5 : 0;
    if (J.bi !== bi) { J.bi = bi; J.hit = false; }
    if (bi >= 0 && !J.hit && P.jamBang >= 0.62) {         // THUMP
      J.hit = true; P.jamKick = Math.max(P.jamKick, 0.35); Sound.sfx('clunk'); buzz(20);
      this.jamSmoke(th, h, 4, true); this.burst(th, h, 'spark', 5, 0.9); this.burst(th, h, 'crumb', 3, 0.6);
      for (let k = 0; k < 3; k++) this.macDrip(th, h, P.facing * rnd(30, 160), rnd(40, 180));
      this.cameras.main.shake(60, 0.003);
    }
  }
  // the Magnet Fork's pull, made visible: a crackling thread of blue-white light from the fork to each thing it has hold of,
  // a halo round the thing, and motes streaming down the thread into Chris's hand
  drawMagnet() {
    if (!this.magG) this.magG = this.add.graphics().setDepth(6.05).setBlendMode(Phaser.BlendModes.ADD);
    const g = this.magG, z = this.zoom, P = this.pl, t = this.t; g.clear();
    let any = false;
    const c = this.screenPos(P.theta, P.h + 26);
    for (const p of this.pickups) {
      if (!p.pull) continue; any = true;
      const q = this.screenPos(p.theta, p.h + (p.kind === 'cheddar' ? 6 : 0)), dx = c.x - q.x, dy = c.y - q.y, L = Math.hypot(dx, dy) || 1, nx = -dy / L, ny = dx / L;
      const k = Math.min(1, (p.pullT || 0) * 5), N = 7, pts = [], seed = p.theta * 977;
      for (let i = 0; i <= N; i++) { const u = i / N, w = Math.sin(u * Math.PI) * (5 + L * 0.035) * Math.sin(t * 23 + i * 2.1 + seed); pts.push({ x: q.x + dx * u + nx * w, y: q.y + dy * u + ny * w }); }
      g.lineStyle(Math.max(2, 5 * z), 0x3a8aff, 0.22 * k).strokePoints(pts); g.lineStyle(Math.max(1, 2 * z), 0x9ad8ff, 0.7 * k).strokePoints(pts); g.lineStyle(1, 0xffffff, 0.8 * k).strokePoints(pts);
      g.fillStyle(0x6ab8ff, 0.2 * k).fillCircle(q.x, q.y, 13 * z); g.fillStyle(0xcfeeff, 0.3 * k).fillCircle(q.x, q.y, 7 * z);                 // halo
      for (let m = 0; m < 3; m++) { const u = (t * 2.4 + m / 3 + seed) % 1; g.fillStyle(0xffffff, 0.9 * k * (1 - u * 0.4)).fillCircle(q.x + dx * u, q.y + dy * u, Math.max(1, 2.2 * z)); }   // motes
    }
    if (any) { g.fillStyle(0x6ab8ff, 0.16 + 0.06 * Math.sin(t * 18)).fillCircle(c.x, c.y, 20 * z); g.fillStyle(0xffffff, 0.25).fillCircle(c.x, c.y, 6 * z); }   // the fork hums
  }
  drawMacTrails() {
    if (!this.macG) this.macG = this.add.graphics().setDepth(7.95).setBlendMode(Phaser.BlendModes.ADD);
    const g = this.macG, z = this.zoom; g.clear();
    for (const b of this.pBullets) {
      const t = b.tr; if (!t || t.length < 4) continue;
      const n = t.length / 2, fadeOut = Math.min(1, ((b.life || CFG.bulletLife) - b.age) * 6);
      let p0 = this.screenPos(t[0], t[1]);
      g.fillStyle(0xff8a1a, 0.16 * fadeOut).fillCircle(p0.x, p0.y, 11 * z); g.fillStyle(0xffd060, 0.2 * fadeOut).fillCircle(p0.x, p0.y, 6 * z);     // hot halo round the shot
      for (let i = 1; i < n; i++) {                       // the ribbon: thick and bright at the shot, thinning to a thread
        const p1 = this.screenPos(t[i * 2], t[i * 2 + 1]), k = 1 - i / n;
        g.lineStyle(Math.max(1.5, 10 * k * z), 0xff6a08, 0.6 * k * fadeOut).lineBetween(p0.x, p0.y, p1.x, p1.y);
        g.lineStyle(Math.max(1, 4.5 * k * z), 0xffc840, 0.8 * k * fadeOut).lineBetween(p0.x, p0.y, p1.x, p1.y);
        p0 = p1;
      }
    }
  }
  burst(theta, h, tex, n, spd) {
    if (this.px && this.px.grid && PX_TEX.has(tex)) return this.pxBurst(theta, h, tex, n, spd);
    for (let i = 0; i < n; i++) {
      this.parts.push({
        theta, h, vt: rnd(-160, 160) * spd, vh: rnd(60, 300) * spd, life: rnd(0.3, 0.6),
        spr: this.add.image(0, 0, tex).setDepth(9)
      });
    }
  }

  updateParticles(dt) {
    const gd = this.def.geysers, P = this.pl;
    for (const G of (this.geysers || [])) {
      const near = Math.abs(angDiff(G.theta, P.theta)) < 1.3;
      G.cd -= dt;
      if (G.st === 'idle' && G.cd <= 0) {
        if (this.state !== 'play') { G.cd = 1; continue; }
        G.st = 'warn'; G.cd = gd.warn;
        if (near) Sound.sfx('zing');
      } else if (G.st === 'warn') {
        G.emitT -= dt;
        if (near && G.emitT <= 0) { G.emitT = 0.12; this.parts.push({ theta: G.theta, h: 2, vt: rnd(-40, 40), vh: rnd(80, 160), life: 0.4, noGrav: gd.float, spr: this.add.image(0, 0, gd.puff || 'fondue').setDepth(2.7) }); if (gd.float && Math.random() < 0.3) Sound.sfx('hiss'); }
        if (G.cd <= 0) { G.st = 'erupt'; G.cd = gd.erupt; if (near) { this.cameras.main.shake(160, 0.005); Sound.sfx('boom'); buzz(30); } }
      } else if (G.st === 'erupt') {
        G.emitT -= dt;
        if (near && G.emitT <= 0) {
          G.emitT = 0.035;
          if (gd.marinara && this.state === 'play' && Math.random() < 0.12) { const mb = this.addEBullet('marinara', G.theta, 30, rnd(-190, 190), rnd(460, 640), 7, 3); mb.grav = 760; mb.spinV = 5; }   // boiling marinara rains back down round the vent
          this.parts.push({ theta: G.theta, h: 2, vt: rnd(-55, 55), vh: gd.float ? rnd(300, 420) : rnd(420, 640), life: gd.float ? rnd(0.5, 0.7) : rnd(0.9, 1.3), noGrav: gd.float, grow: gd.float ? 2.2 : 0, spr: (() => { const im = this.add.image(0, 0, gd.puff || 'fondue').setDepth(2.7); im.bsx = im.bsy = rnd(0.9, 1.7); return im; })() });
        }
        // standing in the column hurts
        if (P.invuln <= 0 && this.state === 'play' && Math.abs(angDiff(P.theta, G.theta)) * R < 20 && P.h < gd.height) this.hurt();
        if (G.cd <= 0) { G.st = 'idle'; G.cd = rnd(gd.idle[0], gd.idle[1]); }
      }
    }
    for (let i = this.parts.length - 1; i >= 0; i--) {
      const p = this.parts[i];
      p.theta = wrap(p.theta + (p.vt / R) * dt);
      if (!p.noGrav) p.vh -= 900 * dt; else p.vh *= Math.exp(-1.5 * dt);
      if (p.grow) { p.spr.bsx += p.grow * dt; p.spr.bsy += p.grow * dt; }
      p.h += p.vh * dt;
      p.life -= dt;
      if (p.rv) p.rot += p.rv * dt;
      if (p.flashT > 0) { p.flashT -= dt; if (p.flashT <= 0) p.spr.setTint(0xff9d9d); }
      if (p.stay && p.h < 0) { p.h = 0; p.vh = Math.abs(p.vh) > 120 ? -p.vh * 0.35 : 0; p.vt *= 0.5; p.rv *= 0.5; if (!p.vh) { p.vt = 0; p.rv = 0; } if (Math.abs(p.vh) > 0) Sound.sfx('clang'); }
      if (p.corpse && p.h < 0 && p.vh < 0) { this.burst(p.theta, 4, 'spark', 3, 0.4); p.h = 0; p.life = 0; }    // a little poof as it lands
      if (p.puff === undefined) p.puff = p.spr.texture && p.spr.texture.key === 'puff' ? p.life : 0;   // (v3.76) smoke breaks up through a pixel pattern as it goes
      if (p.puff > 0) { const f = p.life / p.puff, k = f > 0.6 ? 'puff' : f > 0.4 ? 'puff_1' : f > 0.2 ? 'puff_2' : 'puff_3'; if (p.spr.texture.key !== k) p.spr.setTexture(k); }
      if (p.life <= 0 || p.h < 0) { p.spr.destroy(); this.parts.splice(i, 1); }
    }
  }

  // ----------------------------------------------------------------- render
  // Convert (theta, h) to screen space relative to the player and position a sprite.
  // level 3: the sharp scrolling blades and the safe platforms riding on them
  drawGrater(pg) {
    const z = this.zoom, cx = this.cx, cy = this.cy, P = this.pl, pf = this.def.platforms;
    const pol = (d, h) => { const r = (R + h) * z; return { x: cx + r * Math.sin(d), y: cy - r * Math.cos(d) }; };
    const vis = this.visHalf + 0.15, n = 126, step = TAU / n;
    const kmin = Math.floor((P.theta - vis + this.convPhase) / step), kmax = Math.ceil((P.theta + vis + this.convPhase) / step);
    for (let k = kmin; k <= kmax; k++) {
      const a = k * step - this.convPhase, d = angDiff(a, P.theta);
      if (this.onPlatform(wrap(a))) continue;
      const b1 = pol(d - step * 0.5, 0), b2 = pol(d + step * 0.5, 0), tip = pol(d + step * 0.2, 12), mid = pol(d - step * 0.1, 5);
      pg.fillStyle(0x3a4252, 1).fillTriangle(b1.x, b1.y, b2.x, b2.y, tip.x, tip.y);             // dark steel tooth...
      pg.fillStyle(0xeef4fc, 1).fillTriangle(mid.x, mid.y, b2.x, b2.y, tip.x, tip.y);           // ...with a bright honed edge
    }
    for (let i = 0; i < pf.count; i++) {
      const c = wrap(i * TAU / pf.count - this.convPhase), d = angDiff(c, P.theta);
      if (Math.abs(d) > vis + pf.half) continue;
      const top = [], bot = [];
      for (let j = 0; j <= 8; j++) { const a = d - pf.half + (j / 8) * pf.half * 2; top.push(pol(a, 4)); bot.unshift(pol(a, -9)); }
      pg.fillStyle(0x4a5568, 1).fillPoints(top.concat(bot), true);
      for (let j = 0; j < 8; j++) if (j % 2 === 0) {                                           // hazard stripes along the top
        const a0 = d - pf.half + (j / 8) * pf.half * 2, a1 = a0 + pf.half * 2 / 8, q1 = pol(a0, 4), q2 = pol(a1, 4), q3 = pol(a1 - pf.half * 0.08, -3), q4 = pol(a0 - pf.half * 0.08, -3);
        pg.fillStyle(0xffd23f, 1).fillPoints([q1, q2, q3, q4], true);
      }
      pg.lineStyle(3, 0x1a1020, 1).strokePoints(top, false);
      const e1 = pol(d - pf.half, 4), e2 = pol(d + pf.half, 4), f1 = pol(d - pf.half, 14), f2 = pol(d + pf.half, 14);
      pg.lineStyle(3, 0xffd23f, 1).lineBetween(e1.x, e1.y, f1.x, f1.y).lineBetween(e2.x, e2.y, f2.x, f2.y);    // little end posts
    }
  }

  // screen position of a polar point (what place() does, for particle emitters)
  // the camera's angle round the planet. Normally exactly Chris's; with CAMERA: SWING it trails a little behind him, so
  // when he runs the planet visibly turns under him and catches up (and he leans with the curve)
  viewT() { return this.camT === undefined ? this.pl.theta : this.camT; }
  // ---- MULTIPLAYER (src/net.js, server/): send my state each frame; draw everyone else on this planet
  netTick() {
    if (typeof Net === 'undefined' || (Net.status === 'off')) return;
    const P = this.pl, dt = this.lastDt || 0.016, W = this.scale.width, H = this.scale.height;
    if (Net.on && this.def) {
      const grounded = P.h <= (P.floor || 0) + 0.5 && P.vh <= 0;
      const fl = (P.duck ? 1 : 0) | (P.thrusting ? 2 : 0) | (P.firing > 0 ? 4 : 0) | (P.power > 0 ? 8 : 0) | (grounded ? 16 : 0);
      Net.send([this.def.id, P.theta, P.h, P.vx || 0, P.vh || 0, P.facing || 1, P.aimA || 0, fl, this.weaponIdx || 0]);
    }
    const COLS = [0x9fffb0, 0xffb0e0, 0xa0d8ff, 0xffe08a], seen = new Set();
    const tintAll = (o, c) => { if (o.list) o.list.forEach(x => tintAll(x, c)); else if (o.setTint) o.setTint(c); };
    for (const p of Net.peers()) {
      const d = p.d; if (d[0] !== this.def.id) continue;              // only the ones on this planet
      seen.add(p.id);
      let N = this.netRigs.get(p.id);
      if (!N) {
        const col = COLS[p.id % COLS.length];
        N = { rig: new ChrisRig(this), w: -1, col, tag: this.add.text(0, 0, p.name, { fontFamily: PIXEL, fontSize: '8px', color: '#' + col.toString(16).padStart(6, '0'), stroke: '#1a1020', strokeThickness: 3 }).setOrigin(0.5, 1).setDepth(7.5) };
        N.rig.root.setDepth(6.95);
        this.netRigs.set(p.id, N);
      }
      if (N.w !== d[8]) { N.w = d[8]; N.rig.setWeapon(WEAPONS[d[8]] || WEAPONS[0]); tintAll(N.rig.root, N.col); }
      const f = d[7];
      const Pp = { h: d[2], floor: f & 16 ? d[2] : -1, vh: d[4], vx: d[3], duck: !!(f & 1), facing: d[5] || 1, aimA: d[6], thrusting: !!(f & 2), firing: f & 4 ? 0.1 : 0, power: f & 8 ? 1 : 0 };
      const s = this.screenPos(d[1], d[2]), top = this.screenPos(d[1], d[2] + 104);
      N.rig.update(Pp, dt, s.x, s.y, this.zoom, s.vis ? 1 : 0, Math.floor(this.augerPhase) % 4);
      N.rig.root.setRotation(angDiff(d[1], this.viewT()));
      N.tag.setText(p.name).setPosition(top.x, top.y).setRotation(angDiff(d[1], this.viewT())).setVisible(s.vis);
    }
    for (const [id, N] of this.netRigs) if (!seen.has(id)) { N.rig.root.destroy(); N.tag.destroy(); this.netRigs.delete(id); }
    // a little status line along the bottom: room, how many are in it, joins and leaves
    if (!this.netTxt) this.netTxt = this.add.text(0, 0, '', { fontFamily: PIXEL, fontSize: '8px', color: '#9fd8ff', stroke: '#1a1020', strokeThickness: 3 }).setOrigin(0.5, 1).setDepth(21);
    const ts = Net.takeToasts(), st = Net.status;
    this.netTxt.setPosition(W / 2, H - 6).setText(ts.length ? ts[ts.length - 1].s
      : st === 'online' ? 'ONLINE  ROOM ' + String(Net.room).toUpperCase() + '  ' + Net.count + ' PLAYER' + (Net.count === 1 ? '' : 'S')
      : st === 'full' ? 'ROOM FULL' : 'CONNECTING...').setColor(ts.length ? '#ffd23f' : st === 'online' ? '#9fd8ff' : '#ff9a7a');
  }

  screenPos(theta, h) {
    const d = angDiff(theta, this.viewT()), r = (R + h) * this.zoom;
    return { x: this.cx + r * Math.sin(d), y: this.cy - r * Math.cos(d), vis: Math.abs(this.fullCam ? angDiff(theta, this.pl.theta) : d) < 1.45 };
  }

  bang(theta, h, n) {
    const s = this.screenPos(theta, h);
    if (s.vis) this.fxBang.emitParticleAt(s.x, s.y, n);
  }

  place(o, theta, h, extraRot) {
    if (o.hidden) { o.setVisible(false); return; }   // (v3.151) an actor that's been put away stays put away
    const d = angDiff(theta, this.viewT());
    if (Math.abs(this.fullCam ? angDiff(theta, this.pl.theta) : d) > 1.45) { o.setVisible(false); return; }   // far side of the planet (from Chris)
    const z = this.zoom, r = (R + h) * z;
    o.setVisible(true);
    o.setPosition(this.cx + r * Math.sin(d), this.cy - r * Math.cos(d));
    o.setRotation(d + (extraRot || 0) + (o.trot || 0));                    // (trot / tqx / tqy: the cartoon squash-and-stretch, toons.js)
    const hq = o.hsq || 0;                                   // hit squash (impact) on top of any other squash
    let bx = (o.bsx || 1) * z, by = (o.bsy || 1) * z;
    { let tk = o.texture && o.texture.key;
      if (o.densF && tk && !TEX_DENS[tk]) { const nk = densTex(this, tk, o.densF); if (nk) { o.setTexture(nk); tk = nk; } }   // (v3.84) an enemy frame: its finer copy
      const dn = TEX_DENS[tk]; if (dn) { bx /= dn; by /= dn; } }   // (v3.83) art redrawn at a finer density: same size on screen   // (v3.83) art redrawn at a finer density: same size on screen
    if (o.pixSnap) { bx = pixSnap(bx); by = pixSnap(by); }   // (v3.80) scenery: whole screen pixels per art pixel, so they're all one size
    o.setScale(bx * (o.sqx || 1) * (o.tqx || 1) * (1 + 0.28 * hq), by * (o.sqy || 1) * (o.tqy || 1) * (1 - 0.22 * hq));
  }

  // ================================================================= level hazards (roadmap levels)
  //  strands  (L4): boiling string cheese stretches between two points, then SNAPS taut and whips - don't be on it
  //  chaser   (L6): a gargantuan Pepper Jack wheel rolls after Chris all level
  //  sweep    (L7): the flagship's lasers sweep the deck from the sky
  //  debris   (L9): chunks of the collapsing planet rain down (a shadow warns where)
  //  + the L7 boss's own belly laser (bossLaser)
  updateHazards(dt) {
    const d = this.def, P = this.pl, ph = P.h + (P.duck ? 10 : 22);
    const hit = () => { if (P.invuln <= 0) this.hurt(); };
    const bossUp = this.enemies.some(e => e.type === 'boss');
    if (d.strands) {
      this.strandT -= dt;
      if (this.strandT <= 0) {
        this.strandT = rnd(d.strands.every[0], d.strands.every[1]) * (bossUp ? 1.5 : 1);
        const span = rnd(0.25, 0.45), off = rnd(-0.2, 0.2);
        this.strands.push({ a: wrap(P.theta + off - span), b: wrap(P.theta + off + span), ha: rnd(10, 150), hb: rnd(10, 150), t: 0, warn: 1.0, snap: 0.55, ph: rnd(0, 6) });
        Sound.sfx('stretch');
      }
      for (let i = this.strands.length - 1; i >= 0; i--) {
        const S = this.strands[i]; S.t += dt;
        if (S.t > S.warn && !S.snapped) { S.snapped = true; Sound.sfx('zing'); this.camKick(0, 3); buzz(20); }
        if (S.t > S.warn && S.t < S.warn + S.snap) {               // live: distance from Chris to the strand
          const ax = angDiff(S.a, P.theta) * R, bx = angDiff(S.b, P.theta) * R, dx = bx - ax, dy = S.hb - S.ha;
          const u = Math.max(0, Math.min(1, ((0 - ax) * dx + (ph - S.ha) * dy) / (dx * dx + dy * dy || 1)));
          if (Math.hypot(ax + dx * u, S.ha + dy * u - ph) < 13) hit();
        }
        if (S.t > S.warn + S.snap + 0.4) this.strands.splice(i, 1);
      }
    }
    if (d.eruption) this.updateEruption(dt, bossUp, hit);
    if (d.chaser) {
      if (bossUp) { if (this.chaser) { this.chaser.spr.destroy(); this.chaser.face.destroy(); this.chaser = null; } }
      else {
        if (!this.chaser) {
          const r = 72, spr = this.add.image(0, 0, 'jack_rind').setDepth(5.5), face = this.add.image(0, 0, 'jack_face').setDepth(5.6); spr.bsx = spr.bsy = 1.2;
          this.chaser = { theta: wrap(P.theta - (P.facing || 1) * 420 / R), v: 0, r, roll: 0, spr, face, stun: 0, spitT: 3, spawnT: 6 };
          this.banner('THE PEPPER JACK IS COMING - RUN!'); Sound.sfx('bossIn');
        }
        const C = this.chaser, to = angDiff(P.theta, C.theta), dir = Math.sign(to) || 1;
        const gapPx = Math.abs(to) * R, sp = (d.chaser.speed + 15 * Math.max(0, this.waveIdx)) * (gapPx > 520 ? 1.3 : (gapPx < 170 ? 0.84 : 1));   // (v2.61: it eases off when it's on top of him, floors it when he's far ahead)
        C.hurtT = Math.max(0, (C.hurtT || 0) - dt); C.stagCd = Math.max(0, (C.stagCd || 0) - dt);
        if (C.stun > 0) { C.stun -= dt; C.v *= Math.exp(-3 * dt); }
        else C.v += (dir * sp - C.v) * Math.min(1, dt * 1.2);
        C.theta = wrap(C.theta + (C.v / R) * dt); C.roll += (C.v / C.r) * dt;
        if (C.stun <= 0 && Math.abs(to) * R < 360) {
          C.spitT -= dt; C.spawnT -= dt;
          if (C.spitT <= 0) {                            // spits spicy pepper shrapnel up and forward
            C.spitT = rnd(d.chaser.spit[0], d.chaser.spit[1]);
            for (let k = 0; k < 3; k++) { const b = this.addEBullet('chili', C.theta, C.r * 1.6, dir * rnd(140, 260), rnd(260, 380), 7, 3); b.grav = 420; }
            Sound.sfx('cube');
          }
          if (C.spawnT <= 0 && this.enemies.filter(e => e.type === 'miniwheel').length < 3) {   // and sends little wheels racing ahead
            C.spawnT = rnd(d.chaser.spawn[0], d.chaser.spawn[1]);
            const m = this.makeEnemy('miniwheel', wrap(C.theta + dir * (C.r + 10) / R), dir); m.v = dir * 320; this.enemies.push(m); Sound.sfx('squeak');
          }
        }
        if (Math.abs(to) * R < C.r * 0.8 && P.h < C.r * 1.6 && P.invuln <= 0 && this.state === 'play') {
          if (this.pinT > 0 && this.pinSide === -dir) {    // pinned between the wheel and a chip: SQUASHED
            this.banner('SQUASHED!'); P.hp = 0; this.updateHearts(); Sound.sfx('crash'); this.cameras.main.shake(400, 0.02); this.die();
          } else {                                       // run over: two hearts, flung up and ahead
            this.hurt(true); if (P.hp > 1) { P.hp--; this.updateHearts(); }
            P.vh = 560; P.theta = wrap(P.theta + dir * 0.08); this.banner('FLATTENED!');
          }
        }
        // jalapeno flames stall it
        if (this.buffOn('jalapeno') && P.thrusting && Math.abs(to) * R < C.r + 80) this.stunChaser(0.5);
        this.rumbleT = (this.rumbleT || 0) - dt;
        if (this.rumbleT <= 0 && Math.abs(to) * R < 260) { this.rumbleT = 0.45; this.cameras.main.shake(120, 0.003); }
      }
    }
    if (this.chips) for (const Cp of this.chips) {
      if (Cp.flash > 0) { Cp.flash -= dt; if (Cp.flash <= 0) Cp.spr.clearTint(); }
      if (!Cp.alive && this.def.gorge) continue;
      if (!Cp.alive) { Cp.regrow -= dt; if (Cp.regrow <= 0 && Math.abs(angDiff(P.theta, Cp.theta)) * R > 60) { Cp.alive = true; Cp.hp = 4; Cp.spr.setVisible(true); Cp.spr.hsq = 1; } }
    }
    if (d.sweep) {
      this.sweepT -= dt;
      if (this.sweepT <= 0 && !bossUp) {
        this.sweepT = rnd(d.sweep.every[0], d.sweep.every[1]);
        const dd = Math.random() < 0.5 ? -1 : 1;
        this.sweeps.push({ from: wrap(P.theta - dd * 0.5), to: wrap(P.theta + dd * 0.5), t: 0, warn: 0.8, dur: 1.6 });
        Sound.sfx('alarm');
      }
    }
    const lasers = this.sweeps.slice(); if (this.bossLaser) lasers.push(this.bossLaser);
    for (const L of lasers) {
      L.t += dt;
      const k = Math.max(0, Math.min(1, (L.t - L.warn) / L.dur));
      L.at = wrap(L.from + angDiff(L.to, L.from) * k);
      if (L.t > L.warn && L.t < L.warn + L.dur && Math.abs(angDiff(P.theta, L.at)) * R < 14) hit();
      if (L.t > L.warn && !L.zap) { L.zap = true; Sound.sfx('beam'); }
    }
    this.sweeps = this.sweeps.filter(L => L.t < L.warn + L.dur + 0.2);
    if (this.bossLaser && (this.bossLaser.t >= this.bossLaser.warn + this.bossLaser.dur + 0.2 || !this.enemies.includes(this.bossLaser.boss))) this.bossLaser = null;
    if (d.debris) {
      this.rockT -= dt;
      if (this.rockT <= 0) {
        this.rockT = rnd(d.debris.every[0], d.debris.every[1]) * (bossUp ? 1.4 : 1);
        const dtx = d.debris.tex ? d.debris.tex[Math.floor(Math.random() * d.debris.tex.length)] : 'db_rock';   // (L9: palace rubble)
        const spr = this.add.image(0, 0, dtx).setDepth(7); spr.bsx = spr.bsy = d.debris.tex ? rnd(1.4, 2) : rnd(2, 3);
        this.rocks.push({ theta: wrap(P.theta + rnd(-0.45, 0.45) + P.vx / R * 0.8), h: 460, vh: -200, spr, rot: 0, rv: rnd(-6, 6) });
      }
      for (let i = this.rocks.length - 1; i >= 0; i--) {
        const K = this.rocks[i]; K.vh -= 600 * dt; K.h += K.vh * dt; K.rot += K.rv * dt;
        if (K.h <= 0) {
          this.burst(K.theta, 4, 'crumb', 10, 1); this.bang(K.theta, 6, 20); this.cameras.main.shake(90, 0.004); Sound.sfx('clunk');
          if (Math.abs(angDiff(P.theta, K.theta)) * R < 30 && P.h < 40) hit();
          K.spr.destroy(); this.rocks.splice(i, 1);
        }
      }
    }
  }

  // ---- L4 (v2.51): VOLCANO TANTRUMS. A rumble, then a shower of molten boulders round Chris (a red shadow marks each one).
  // Some land and sit there cooling, glowing: crack them (3 hits) for cheddar - but they crumble away once they've cooled.
  updateEruption(dt, bossUp, hit) {
    const d = this.def.eruption, P = this.pl;
    if (!this.erupt) {
      if (!bossUp && this.state === 'play') this.eruptT -= dt;
      if (this.eruptT <= 0) { this.erupt = { t: 0, rumble: 2, dropT: 0 }; this.banner('THE VOLCANO RUMBLES...'); Sound.sfx('charge'); }
    } else {
      const E = this.erupt; E.t += dt;
      if (E.t < E.rumble) { if (Math.random() < dt * 8) this.cameras.main.shake(120, 0.002 + 0.004 * E.t / E.rumble); }
      else if (E.t < E.rumble + d.shower) {
        if (!E.go) { E.go = true; this.cameras.main.shake(300, 0.01); this.cameras.main.flash(200, 255, 120, 40); Sound.sfx('clang'); buzz(60); this.banner('ERUPTION!'); }
        E.dropT -= dt;
        if (E.dropT <= 0) {
          E.dropT = rnd(0.3, 0.55);
          const spr = this.add.image(0, 0, 'lavarock').setDepth(7); spr.bsx = spr.bsy = rnd(1.1, 1.6); bakedGlow(spr, 0xff8a2a, 3, 8);
          this.rocks.push({ theta: wrap(P.theta + rnd(-0.5, 0.5) + P.vx / R * 0.6), h: 460, vh: -160, spr, rot: 0, rv: rnd(-5, 5), lava: true });
        }
      } else if (!this.rocks.some(K => K.lava)) { this.erupt = null; this.eruptT = rnd(d.every[0], d.every[1]); }
    }
    for (let i = this.rocks.length - 1; i >= 0; i--) {
      const K = this.rocks[i]; if (!K.lava) continue;
      K.vh -= 560 * dt; K.h += K.vh * dt; K.rot += K.rv * dt;
      if (Math.random() < dt * 20) this.burst(K.theta, K.h + 8, 'spark', 1, 0.4);
      if (K.h > 0) continue;
      this.burst(K.theta, 4, 'spark', 10, 1); this.bang(K.theta, 6, 24); this.addLight(K.theta, 10, 80, 0xff8a2a, 0.9, 0.4); this.cameras.main.shake(90, 0.004); Sound.sfx('clunk');
      if (Math.abs(angDiff(P.theta, K.theta)) * R < 30 && P.h < 40) hit();
      if (Math.random() < 0.6 && this.lumps.length < 6) {            // it lands in one piece: a cooling lump, crack it for cheddar
        K.spr.setDepth(5.9); this.lumps.push({ theta: K.theta, h: 12, hp: 3, r: 18, spr: K.spr, t: 0, life: 7, rot: K.rot });
      } else K.spr.destroy();
      this.rocks.splice(i, 1);
    }
    for (let i = this.lumps.length - 1; i >= 0; i--) {
      const L = this.lumps[i]; L.t += dt; L.flash = Math.max(0, (L.flash || 0) - dt);
      const cool = Math.min(1, L.t / L.life);
      if (L.flash <= 0) L.spr.setTint(Phaser.Display.Color.GetColor(255, Math.round(255 - 120 * cool), Math.round(255 - 170 * cool)));
      L.spr.setAlpha(L.t > L.life - 0.6 ? Math.max(0, (L.life - L.t) / 0.6) : 1);
      this.place(L.spr, L.theta, L.h + Math.sin(L.t * 30) * (L.flash > 0 ? 1.5 : 0), L.rot);
      if (L.t >= L.life) { this.burst(L.theta, 10, 'crumb', 6, 0.6); L.spr.destroy(); this.lumps.splice(i, 1); }
    }
  }
  lumpHit(theta, h, rad, dmg) {
    let hit = false;
    for (let i = this.lumps.length - 1; i >= 0; i--) {
      const L = this.lumps[i], rr = L.r + rad;
      if (dist2(theta, h, L.theta, L.h) > rr * rr) continue;
      L.hp -= Math.max(1, Math.min(2, dmg)); hit = true; L.flash = 0.06; L.spr.setTintFill(0xffffff); L.spr.hsq = 1; Sound.sfx('clang');
      if (L.hp <= 0) {
        this.burst(L.theta, L.h, 'spark', 12, 1); this.bang(L.theta, L.h, 26); Sound.sfx('kill');
        this.spillCheddar(L.theta, L.h + 10, 3);
        if (Math.random() < (Run.on ? 0.04 : 0.12)) this.pickups.push({ kind: 'heal', theta: L.theta, h: L.h + 10, vh: 180, life: 12, spr: this.add.image(0, 0, 'wedge').setDepth(6) });
        L.spr.destroy(); this.lumps.splice(i, 1);
      }
    }
    return hit;
  }

  drawHazards() {
    if (!this.hazG) this.hazG = this.add.graphics().setDepth(7.6);
    const g = this.hazG, z = this.zoom; g.clear();
    const at = (th, h) => this.screenPos(th, h);
    for (const S of this.strands) {                                 // string cheese: a faint stretch, then a thick whipping strand
      const live = S.t > S.warn, pts = [], n = 18, dA = angDiff(S.b, S.a);
      for (let k = 0; k <= n; k++) {
        const u = k / n, wob = live ? Math.sin(u * Math.PI) * Math.sin(S.t * 38 + S.ph) * 16 * Math.max(0, 1 - (S.t - S.warn) * 1.6) : Math.sin(u * Math.PI) * 6;
        pts.push(at(wrap(S.a + dA * u), S.ha + (S.hb - S.ha) * u + wob));
      }
      const draw = (w, col, a) => { g.lineStyle(w, col, a); g.beginPath(); g.moveTo(pts[0].x, pts[0].y); for (const q of pts) g.lineTo(q.x, q.y); g.strokePath(); };
      if (!live) draw(2 * z, 0xfff6d0, 0.35 + 0.3 * Math.abs(Math.sin(S.t * 20)));
      else { const f = Math.max(0, 1 - Math.max(0, S.t - S.warn - S.snap) / 0.4); draw(8 * z, 0x1a1020, 0.9 * f); draw(5 * z, 0xfff6e0, f); draw(2 * z, 0xffffff, f); }
      for (const [th, h] of [[S.a, S.ha], [S.b, S.hb]]) { const q = at(th, h); g.fillStyle(0xfff6e0, 0.9).fillCircle(q.x, q.y, 4 * z); }
    }
    const lasers = this.sweeps.slice(); if (this.bossLaser) lasers.push(this.bossLaser);
    for (const L of lasers) {                                       // lasers from the sky (or the flagship's belly)
      const top = L.boss ? Math.max(40, L.boss.h - 40) : 520, live = L.t > L.warn;
      if (!live) { const q0 = at(L.from, 0), q1 = at(L.from, top); g.lineStyle(2 * z, 0xff3030, 0.4 + 0.4 * Math.abs(Math.sin(L.t * 24))).lineBetween(q0.x, q0.y, q1.x, q1.y); continue; }
      const q0 = at(L.at, 0), q1 = at(L.at, top);
      g.lineStyle(14 * z, 0xff2020, 0.35).lineBetween(q0.x, q0.y, q1.x, q1.y);
      g.lineStyle(6 * z, 0xff6060, 0.9).lineBetween(q0.x, q0.y, q1.x, q1.y);
      g.lineStyle(2 * z, 0xffffff, 1).lineBetween(q0.x, q0.y, q1.x, q1.y);
      g.fillStyle(0xffd0d0, 0.8).fillCircle(q0.x, q0.y, 8 * z);
    }
    for (const K of this.rocks) {                                   // falling debris + its shadow warning on the ground
      this.place(K.spr, K.theta, K.h, K.rot);
      const q = at(K.theta, 1), k = Math.max(0, 1 - K.h / 460);
      g.fillStyle(0xff3020, 0.15 + 0.35 * k).fillEllipse(q.x, q.y, (14 + 26 * k) * z, (5 + 6 * k) * z);
    }
  }

  // Swiss blasts, drawn every frame in the planet's own (curved) coordinates:
  //  - a shockwave dome/ring that bends with the surface and is cut off at the ground
  //  - a ripple that runs along the ground either side of the impact
  //  - a melted-cheese smear that follows the curve, tapers at both ends and fades
  drawBlastFx() {
    if (!this.blastG) { this.blastG = this.add.graphics().setDepth(8.5); this.puddleG = this.add.graphics().setDepth(2.85); }
    const g = this.blastG, pg = this.puddleG, z = this.zoom, dt = this.paused ? 0 : (this.lastDt || 0.016);
    g.clear(); pg.clear();
    const at = (th, h) => this.screenPos(th, h);
    const stroke = (gr, pts, w, col, a) => {
      let open = false;
      gr.lineStyle(w, col, a); gr.beginPath();
      for (const p of pts) { if (!p) { open = false; continue; } if (!open) { gr.moveTo(p.x, p.y); open = true; } else gr.lineTo(p.x, p.y); }
      gr.strokePath();
    };
    for (let i = this.blastFx.length - 1; i >= 0; i--) {
      const B = this.blastFx[i]; B.t += dt;
      const k = Math.min(1, B.t / 0.45); if (k >= 1) { this.blastFx.splice(i, 1); continue; }
      const e = 1 - Math.pow(1 - k, 3), r = B.rad * e, a = 1 - k, base = R + Math.max(0, B.h);
      for (const [rr, w, col, al] of [[r, 10, 0xffe27a, a], [r * 0.78, 4, 0xffffff, a * 0.75]]) {
        const pts = [];
        for (let s = 0; s <= 48; s++) {
          const ang = s / 48 * TAU, hh = B.h + Math.sin(ang) * rr;
          pts.push(hh < 0 ? null : at(wrap(B.theta + Math.cos(ang) * rr / base), hh));        // clipped at the ground
        }
        stroke(g, pts, Math.max(1.5, w * a * z), col, al);
      }
      // strings of molten cheese fling out, stretch thin, then snap back; blobs on the ends
      { const out = k < 0.4 ? 1 - Math.pow(1 - k / 0.4, 2) : 1 - Math.pow((k - 0.4) / 0.6, 2) * 0.85;
        for (const S of B.strs) {
          const L = B.rad * S.l * out, hh = Math.max(1, B.h + Math.sin(S.a) * L), c1 = at(wrap(B.theta + Math.cos(S.a) * L / base), hh);
          const w = Math.max(1.5, (8 * S.w * (1 - out * 0.6)) * z * (B.lite ? 0.7 : 1)), pts = [];
          for (let q = 0; q <= 6; q++) { const u = q / 6, sag = Math.sin(u * Math.PI) * L * 0.22 * (k > 0.4 ? 1 + (k - 0.4) * 1.5 : 1);     // the string sags in the middle, more as it cools
            pts.push(at(wrap(B.theta + Math.cos(S.a) * L * u / base), Math.max(1, B.h + Math.sin(S.a) * L * u - sag))); }
          g.lineStyle(w + 2 * z, 0x8a4a08, a).strokePoints(pts);
          g.lineStyle(w, 0xffc83a, a).strokePoints(pts);
          g.lineStyle(Math.max(1, w * 0.35), 0xfff4b0, a).strokePoints(pts);
          g.fillStyle(0xffc83a, a).fillCircle(c1.x, c1.y, (3 + 3 * S.w) * z * (B.lite ? 0.7 : 1)); g.fillStyle(0xfff4b0, a).fillCircle(c1.x - z, c1.y - z, 1.5 * z);
        } }
      // Swiss HOLES popping open across the blast
      for (const Hh of B.holes) {
        const kk = (k - Hh.t0) / 0.5; if (kk <= 0 || kk >= 1) continue;
        const hx = Math.cos(Hh.a) * B.rad * Hh.d, hy = Math.max(4, B.h + Math.abs(Math.sin(Hh.a)) * B.rad * Hh.d), c = at(wrap(B.theta + hx / base), hy), rr = B.rad * Hh.r * (0.3 + 0.7 * kk) * z;
        g.lineStyle(Math.max(1.5, 4 * (1 - kk) * z), 0xffe27a, 1 - kk).strokeCircle(c.x, c.y, rr);
        g.lineStyle(Math.max(1, 1.5 * z), 0xffffff, (1 - kk) * 0.8).strokeCircle(c.x, c.y, rr * 0.7);
      }
      if (B.h < r * 1.1) {                                             // ground ripple, curving with the planet
        const span = (Math.sqrt(Math.max(0, r * r - B.h * B.h)) * 1.2 + 8) / R, pts = [];
        for (let s = 0; s <= 30; s++) pts.push(at(wrap(B.theta - span + 2 * span * s / 30), 1.5));
        stroke(g, pts, Math.max(2, 8 * a * z), 0xfff1a0, a * 0.85);
      }
    }
    for (let i = this.puddles.length - 1; i >= 0; i--) {
      const Q = this.puddles[i]; Q.t += dt;
      const f = Q.t < Q.life - 0.9 ? 1 : Math.max(0, (Q.life - Q.t) / 0.9);
      if (f <= 0) { this.puddles.splice(i, 1); continue; }
      const grow = Math.min(1, Q.t / 0.18), span = Q.rad * 0.85 * grow / R, N = 22;
      for (let s = 0; s < N; s++) {                                    // short segments so the smear can taper and thin at the ends
        const u0 = -1 + 2 * s / N, u1 = -1 + 2 * (s + 1) / N, um = (u0 + u1) / 2, taper = 1 - um * um;
        const p0 = at(wrap(Q.theta + u0 * span), 0.5), p1 = at(wrap(Q.theta + u1 * span), 0.5);
        pg.lineStyle((3 + 8 * taper) * z, 0xff9a1a, f * (0.45 + 0.5 * taper)).lineBetween(p0.x, p0.y, p1.x, p1.y);
        const q0 = at(wrap(Q.theta + u0 * span), 2 + 2 * taper), q1 = at(wrap(Q.theta + u1 * span), 2 + 2 * taper);
        pg.lineStyle((1.5 + 3.5 * taper) * z, 0xffffff, f * 0.85 * taper).lineBetween(q0.x, q0.y, q1.x, q1.y);
      }
    }
  }

  // THE CAMERA. locked: glued to Chris (he's always on top). swing: trails a little behind him round the planet.
  // full (levels with fullCam): "up" stays up on screen; the camera slides after him, so he can run right round the
  // planet and be upside down at the bottom (left/right follow the screen: see updatePlayer).
  updateCamera() {
    const P = this.pl, dtc = this.lastDt || 0.016, mode = Settings.cam, Rz = R * this.zoom;
    const full = mode === 'full' && this.def.fullCam && !this.def.cave && this.state !== 'gameover';
    if (full) { if (this.camT === undefined || !this.fullCam) this.camT = P.theta; }   // fixed: "up" is wherever he started
    else if (mode !== 'swing' || this.def.cave || this.camT === undefined) this.camT = P.theta;
    else {
      // a springy, UNDER-damped camera: it eases off, catches up quickly, swings a little PAST Chris and settles back,
      // so starting and stopping feel bouncy rather than linear
      const K = 30, C = 4, n = Math.max(1, Math.ceil(dtc / 0.012)), h = dtc / n;
      for (let i = 0; i < n; i++) {
        const lag = angDiff(P.theta, this.camT);
        this.camV = (this.camV || 0) + (K * lag - C * (this.camV || 0)) * h;
        this.camT = wrap(this.camT + this.camV * h);
      }
      const lag = angDiff(P.theta, this.camT), m = 150 / R;
      if (Math.abs(lag) > m) { this.camT = wrap(P.theta - Math.sign(lag) * m); if (Math.sign(this.camV) !== Math.sign(lag)) this.camV *= 0.5; }
    }
    this.camLag = angDiff(P.theta, this.camT);
    if (full) {                                                         // slide the planet so Chris stays framed, with room above HIS head
      const ux = Math.sin(this.camLag), uy = -Math.cos(this.camLag), off = this.groundY - this.H / 2;
      const tx = this.W / 2 - ux * off - ux * Rz, ty = this.H / 2 - uy * off - uy * Rz;
      if (!this.fullCam) { this.cx = tx; this.cy = ty; }
      const k = Math.min(1, dtc * 7); this.cx += (tx - this.cx) * k; this.cy += (ty - this.cy) * k;
    } else if (this.fullCam) { this.cx = this.W / 2; this.cy = this.groundY + Rz + (this.camSlide || 0); }
    this.fullCam = full;
  }

  render(inp) {
    const P = this.pl;
    this.updateCamera();
    const { cx, cy } = this;
    this.drawBlastFx(); this.drawMacTrails(); this.drawMagnet();
    this.drawHazards();
    this.drawTongues(); this.drawFactory(); this.sfDraw(); this.drawCheeseStrings(); this.drawMando();

    const Rz = R * this.zoom;
    this.unw += angDiff(P.theta, this.lastTheta); this.lastTheta = P.theta;
    // the camera's own unwrapped angle (Chris's unwrapped angle minus how far behind it is). The lag is tracked unwrapped
    // too: in FULL it runs past +-180 degrees when he's underneath, and a wrapped value would jump 360 degrees there,
    // which snapped the parallax layers (they turn at fractional speeds) to a different arrangement
    this.lagU = (this.lagU === undefined ? this.camLag : this.lagU + angDiff(this.camLag, this.lastLag || 0)); this.lastLag = this.camLag;
    const unwV = this.unw - this.lagU;
    const r0 = Rz + 24, span = Math.max(100, this.maxStarR - r0), wv = this.cameras.main.worldView, X0 = wv.x - 60, Y0 = wv.y - 60, X1 = wv.right + 60, Y1 = wv.bottom + 60;
    for (const b of this.bgStars) {
      if (b.big === undefined) b.big = !b.s.texture || b.s.texture.key !== 'bgstar';
      const a = b.a - (unwV + this.t * 0.03) * b.k, rr = r0 + b.r * span;     // drifts slowly even when standing still
      const sx = cx + rr * Math.sin(a), sy = cy - rr * Math.cos(a);
      if (!b.big && (sx < X0 || sy < Y0 || sx > X1 || sy > Y1)) { if (b.s.visible) { b.s.setVisible(false); b.off = true; } continue; }   // (v3.101) off screen: not drawn at all
      if (b.off) { b.s.setVisible(true); b.off = false; }
      b.s.setPosition(sx, sy);
      if (b.tw !== undefined) b.s.setAlpha((b.ta || 1) * (0.55 + 0.45 * Math.sin(this.t * 3 + b.tw)));     // near stars twinkle
      if (b.rv) b.s.rotation += b.rv * (this.lastDt || 0.016);
      if (b.s === (this.bgUfo && this.bgUfo.ufo)) {      // the distant UFO: its beam and Bessie hang underneath, towards the planet
        const U = this.bgUfo, dn = 14 * b.s.scaleY / 0.45;
        U.ubeam.setPosition(b.s.x - Math.sin(a) * 4, b.s.y + Math.cos(a) * 4).setRotation(a);
        U.ucow.setPosition(b.s.x - Math.sin(a) * dn * 3.2, b.s.y + Math.cos(a) * dn * 3.2).setRotation(a + Math.sin(this.t * 3) * 0.3);
      }
      if (b.radial) {                                    // hangs "down" towards the planet (the claw), swaying a touch
        b.s.setRotation(a + Math.sin(this.t * 0.8) * 0.05);
        if (b.emit) { const d = 40 * b.s.scaleY; b.emit.setPosition(b.s.x - Math.sin(a) * d * 0.5, b.s.y + Math.cos(a) * d * 0.5); b.emit.gravityX = -Math.sin(a) * 180; b.emit.gravityY = Math.cos(a) * 180; }
      }
      if (b.tws !== undefined) b.s.setScale(b.bsc * (0.75 + 0.3 * Math.sin(this.t * 2.2 + b.tws)));
      if (b.pulse !== undefined) b.s.setScale(b.bsc * (1 + 0.08 * Math.sin(this.t * 3 + b.pulse)));
    }
    if (this.abduct) {                                  // the rat UFO with Bessie: lives up in the world and keeps its distance
      const A = this.abduct, dtA = this.lastDt || 0.016, P = this.pl, z = this.zoom;
      A.a += ((this.state === 'play' && !this.nap && !this.camp ? 1 : 0) - A.a) * Math.min(1, dtA * 2);
      if (A.theta === undefined) { A.theta = wrap(P.theta + 0.4); A.tgt = A.theta; A.st = 'hover'; A.vt = 0; A.wt = 0; A.h = 215; }
      const off = angDiff(A.theta, P.theta);
      if (A.st !== 'flee' && Math.abs(off) < 0.14) {                     // Chris got too close: zip off to one side
        const away = Math.sign(off) || (P.facing || 1);
        A.fdir = Math.random() < 0.45 ? -away : away;                    // sometimes swoops over to the other side
        A.fd = rnd(0.45, 0.6); A.st = 'flee'; Sound.sfx('whoosh');
      } else if (A.st === 'hover' && Math.abs(off) > 0.8) {              // left far behind: drift back into view (slower than Chris runs)
        A.st = 'return'; A.tgt = wrap(P.theta + Math.sign(off) * 0.5);
      }
      if (A.st === 'hover') {                                            // idle wander
        A.wt -= dtA; if (A.wt <= 0) { A.wt = rnd(1.5, 3.5); A.tgt = wrap(A.theta + rnd(-0.08, 0.08)); A.th = rnd(190, 240); }
      }
      if (A.st === 'return') A.tgt = wrap(P.theta + Math.sign(angDiff(A.theta, P.theta) || 1) * 0.5);
      if (A.st === 'flee') A.tgt = wrap(P.theta + A.fdir * A.fd);          // keeps its distance while you chase
      const toT = angDiff(A.tgt, A.theta), maxV = A.st === 'flee' ? 1.3 : (A.st === 'return' ? 0.3 : 0.08);
      const want = Math.max(-maxV, Math.min(maxV, toT * (A.st === 'flee' ? 4 : 2)));
      A.vt += (want - A.vt) * Math.min(1, dtA * (A.st === 'flee' ? 5 : 2));
      A.theta = wrap(A.theta + A.vt * dtA);
      if (A.st !== 'hover' && Math.abs(toT) < 0.02) A.st = 'hover';
      A.h += ((A.th || 215) - A.h) * Math.min(1, dtA * 0.8);
      // project into the rotating view like everything else
      const d = angDiff(A.theta, this.viewT()), rr = (R + A.h + Math.sin(this.t * 1.3) * 6) * z;
      const sx = this.cx + rr * Math.sin(d), sy = this.cy - rr * Math.cos(d), tilt = d - A.vt * 0.35;
      const vis = Math.abs(d) < 1.45 ? A.a : 0;
      A.ship.setPosition(sx, sy).setScale(z * 0.9).setRotation(tilt + Math.sin(this.t * 1.1) * 0.05).setAlpha(vis);
      A.ft += dtA; if (A.ft > 0.09) { A.ft = 0; A.f = (A.f + 1) % 4; A.beam.setTexture('beam' + A.f); }
      A.beam.setPosition(sx - Math.sin(tilt) * 8 * z, sy + Math.cos(tilt) * 8 * z).setScale(2 * z).setRotation(tilt).setAlpha(A.st === 'flee' ? vis * 0.6 : vis);
      A.swing = (A.swing || 0) + (-A.vt * 0.9 - (A.swing || 0)) * Math.min(1, dtA * 3);        // Bessie lags behind when it moves
      const cd = (75 + Math.sin(this.t * 0.8) * 18) * z, ca = tilt + A.swing;
      A.cow.setPosition(sx - Math.sin(ca) * cd, sy + Math.cos(ca) * cd).setScale(z * 0.55).setRotation(this.t * 0.8).setAlpha(vis);
    }
    // the odd shooting star
    const dtS = this.lastDt || 0.016;
    this.shootCd -= dtS;
    if (!this.shoot && this.shootCd <= 0) {
      const x = rnd(0.1, 0.9) * this.W, y = rnd(0.02, 0.35) * this.H;
      this.shoot = { x, y, vx: rnd(380, 520) * (Math.random() < 0.5 ? 1 : -1), vy: rnd(120, 200), life: 0.55 };
    }
    this.shootG = this.shootG || this.add.graphics().setDepth(0.5);
    this.shootG.clear();
    if (this.shoot) {
      const s = this.shoot;
      s.x += s.vx * dtS; s.y += s.vy * dtS; s.life -= dtS;
      this.shootG.lineStyle(2, 0xffffff, Math.max(0, s.life * 1.8)).lineBetween(s.x, s.y, s.x - s.vx * 0.09, s.y - s.vy * 0.09);
      if (s.life <= 0) { this.shoot = null; this.shootCd = rnd(4, 9); }
    }

    const pg = this.planetG;
    pg.clear();
    const pc = this.def.planet;
    if (!this.def.saucer) { pg.fillStyle(pc.glow, 0.08).fillCircle(cx, cy, Rz + 30);
    pg.fillStyle(pc.glow, 0.14).fillCircle(cx, cy, Rz + 14); }
    if (this.def.saucer) { /* no planet: saucerDraw draws the hull */ } else if (this.planetImg) {
      const ps = (2 * Rz) / this.planetImg.width;
      this.planetImg.setPosition(cx, cy).setScale(ps).setRotation(-unwV);
      this.planetShade.setPosition(cx, cy).setScale((2 * Rz) / this.planetShade.width);
      this.drawDepth(cx, cy, Rz, unwV);
      this.rimG.clear().lineStyle(3, 0x1a1020, 1).strokeCircle(cx, cy, Rz + 1);
      if (this.def.rimGlow) {                           // neon rim light (level 2)
        const gl = this.def.rimGlow, pulse = 0.85 + 0.15 * Math.sin(this.t * 2);
        this.rimG.lineStyle(14 * this.zoom, gl, 0.1 * pulse).strokeCircle(cx, cy, Rz + 3);
        this.rimG.lineStyle(6 * this.zoom, gl, 0.28 * pulse).strokeCircle(cx, cy, Rz + 1);
        this.rimG.lineStyle(2.5 * this.zoom, 0xd8ffc0, 0.95).strokeCircle(cx, cy, Rz - 1);
      }
    } else {
      pg.fillStyle(pc.fill, 1).fillCircle(cx, cy, Rz);
      pg.fillStyle(pc.inner, 1).fillCircle(cx, cy, Rz - 70 * this.zoom);
      pg.lineStyle(5, pc.rim, 1).strokeCircle(cx, cy, Rz);
    }
    if (this.def.conveyor) this.drawGrater(pg);
    for (const zs of this.zoneSprs) { this.place(zs.spr, zs.theta, zs.h + Math.sin(this.t * 0.9 + zs.ph) * 12, 0); zs.spr.setAlpha(0.2 + 0.1 * Math.sin(this.t * 1.3 + zs.ph)); }

    for (const d of this.decor) this.place(d.spr, d.theta, d.h, 0);
    for (const G of this.geysers) {
      this.place(G.vent, G.theta, -3, 0);
      const k = G.st === 'warn' ? 0.4 + 0.4 * Math.abs(Math.sin(this.t * 14)) : (G.st === 'erupt' ? 1 : 0);
      G.glow.setAlpha(k);
      this.place(G.glow, G.theta, 6, 0);
      G.vent.sqx = G.st === 'warn' ? 1 + 0.08 * Math.sin(this.t * 40) : 1;
      if (G.fx) G.fx.outerStrength = G.st === 'erupt' ? 6 : (G.st === 'warn' ? 2 + 2 * Math.abs(Math.sin(this.t * 14)) : 0.8);
    }
    for (const L of this.lavas) {
      this.place(L.glow, L.theta, L.h + 4, 0); this.place(L.pool, L.theta, L.h, 0);
      L.glow.setAlpha(0.55 + 0.35 * Math.sin(this.t * 4 + L.ph));
      L.bt += (this.lastDt || 0.016) * 0.9;                                    // a bubble swells and pops, over and over
      if (L.bt >= 1) { L.bt = 0; L.bx = rnd(-0.02, 0.02) * (420 / R); }
      L.bub.sqx = L.bub.sqy = 0.3 + L.bt * 1.3;
      this.place(L.bub, L.theta + L.bx, L.h + 2 + L.bt * 5, 0);
      L.bub.setAlpha(L.bt < 0.9 ? 1 : (1 - L.bt) * 10);
    }
    for (const q of this.ledgeSprs) {
      if (this.cave) continue;                           // (down in the cave: the surface is out of sight)
      this.place(q.spr, q.L.theta, q.L.h - 1, 0);
      if (!q.type) continue;
      const dt = this.lastDt || 0.016, sc = q.spr.bsx, L = q.L;
      q.t += dt;
      for (const e of q.extras) this.place(e.im, wrap(L.theta + e.dx * sc / (R + L.h)), L.h - e.dy * sc, 0);   // dx along the ledge, dy below its top
      if (q.type === 'energy') {                                       // lightning flickers between frames, the glow hums
        q.ft += dt; if (q.ft > 0.06) { q.ft = 0; q.f = (q.f + 1 + (Math.random() < 0.3 ? 1 : 0)) % 3; q.spr.setTexture('pl_energy' + q.f); }
        q.glow.setAlpha(0.35 + 0.2 * Math.random());
      } else if (q.type === 'girder') {
        const on = Math.floor(q.t * 2.5) % 2 === 0; q.beacon.setAlpha(on ? 0.85 : 0.05); q.extras[0].im.setTint(on ? 0xffffff : 0x803030);
      } else if (q.type === 'crystal') {
        q.sparks.forEach((s, k) => s.setScale(s.scaleX * (0.4 + 0.6 * Math.max(0, Math.sin(q.t * 3 + k * 2.1)))));
        q.glow.setAlpha(0.22 + 0.1 * Math.sin(q.t * 2));
      } else if (q.type === 'panini') {
        q.glow.setAlpha(0.2 + 0.08 * Math.sin(q.t * 3));
        q.dripT -= dt;
        if (q.dripT <= 0 && this.state === 'play') {                   // a blob of cheese drops off now and then
          q.dripT = rnd(0.5, 1.4);
          const dx = rnd(-0.7, 0.7) * L.half;
          const im = this.add.image(0, 0, 'fondue').setDepth(2.9); im.bsx = im.bsy = rnd(0.4, 0.6);
          this.parts.push({ theta: wrap(L.theta + dx), h: L.h - 26 * sc, vt: 0, vh: -10, life: 1.6, spr: im });
        }
      }
    }
    for (const q of this.props) {
      if (q.hidden) continue;
      let jit = 0;
      if (q.shakeT > 0) { q.shakeT -= this.lastDt || 0.016; jit = Math.sin(this.t * 55 + q.theta * 9) * 0.05 * q.shakeT; }   // rattled by the Baron's scream
      this.place(q.spr, q.theta, q.h, (q.sway >= 0 ? Math.sin(this.t * (q.swaySp || 1.6) + q.sway) * (q.swayA || 0.07) : 0) + jit);
      if (q.halo) {
        if (q.halo.blink) {                              // warning beacon: the light flashes on and off
          const on = ((this.t * q.halo.blink / 2 + q.halo.blinkOff) % 1) < 0.5;
          this.place(q.halo, q.theta, q.h + q.spr.height * q.spr.bsy * 0.82, 0); q.halo.setAlpha(on ? q.halo.baseA : 0.04);
          q.spr.setTint(on ? 0xffffff : 0x8a8a9a);
        } else { this.place(q.halo, q.theta, q.h + q.spr.height * q.spr.bsy * 0.5, 0); q.halo.setAlpha(q.halo.baseA * (0.75 + 0.25 * Math.sin(this.t * 1.8 + q.ph))); }
      }
    }

    if (this.propLifeUpdate) this.propLifeUpdate(this.lastDt || 0.016);
    this.place(P.spr, P.theta, P.h, 0);
    P.spr.setFlipX(P.facing < 0);
    P.spr.setAlpha(P.pit ? Math.max(0.05, 1 - (P.sink || 0) / 56) : (P.invuln > 0 && !(this.pp && this.pp.drop) && !(P.stunT > 0) && Math.floor(this.t * 20) % 2 ? 0.35 : 1));   // (v3.208: no flashing while he's falling through Parmesan Prime)   // (v3.01: swallowed by the pit's dark)

    // sparkles: Chris while powered up, power-up pickups and Bessie's trail
    this.glintT = (this.glintT || 0) + (this.lastDt || 0.016);
    if (this.glintT > 0.05) {
      this.glintT = 0;
      if (P.power > 0) this.fxGlint.emitParticleAt(P.spr.x + rnd(-18, 18) * this.zoom, P.spr.y - rnd(4, 56) * this.zoom, 1);
      for (const p of this.pickups) if (p.kind === 'power') this.fxGlint.emitParticleAt(p.spr.x + rnd(-12, 12), p.spr.y + rnd(-12, 12), 1);
      const cows = this.nap ? [this.nap.cow] : (this.rescue && !this.rescue.landed ? [this.rescue.cow] : []);
      for (const c of cows) this.fxGlint.emitParticleAt(c.spr.x + rnd(-14, 14), c.spr.y + rnd(-6, 24), 2);
    }

    // spinning drill-bit on the end of the Mac-Grinder, like a mincer's auger: fast while firing, idle-slow otherwise
    P.firing = Math.max(0, (P.firing || 0) - (this.lastDt || 0.016));
    this.augerPhase += (this.lastDt || 0.016) * (P.firing > 0 ? 40 : 5);
    this.giantK += ((this.buffOn('giant') ? 1.9 : 1) - this.giantK) * Math.min(1, (this.lastDt || 0.016) * 6);
    P.tipsy = typeof Tipsy !== 'undefined' && (this.camp || Tipsy.held()) ? Tipsy.level() : 0;   // (v3.126) the rig does the drunk: legs, sway, hiccups
    this.rig.update(P, this.lastDt || 0.016, P.spr.x, P.spr.y + (P.sink || 0) * this.zoom, this.zoom * this.warpK * this.giantK, P.spr.alpha, Math.floor(this.augerPhase) % 4);
    if (this.koLie && this.state === 'gameover') this.rig.root.setRotation(this.rig.root.rotation - this.koLie * 1.45 * (this.pl.facing || 1));   // (v3.134) knocked flat, waiting for the rescue
    if (this.rig.hicFlag) { this.rig.hicFlag = false; Sound.sfx('squeak'); const sp = this.screenPos(P.theta, P.h + 62), hx = this.add.text(sp.x, sp.y, '*HIC*', { fontFamily: PIXEL, fontSize: '10px', color: '#ffd9a0', stroke: '#1a1020', strokeThickness: 3 }).setOrigin(0.5).setDepth(20); this.tweens.add({ targets: hx, y: hx.y - 18, alpha: 0, angle: (Math.random() - 0.5) * 30, duration: 1000, onComplete: () => hx.destroy() }); }
    { // (v3.65) grounding: a puff of dust where he lands, and a skid of it when he turns on his heel at a run
      const fl = P.floor || 0, g = P.h <= fl + 0.5 && P.vh <= 0, dir = Math.abs(P.vx || 0) > 120 ? Math.sign(P.vx) : 0;
      if (this.state === 'play' && !this.cave) {
        if (g && this._wasAir) this.dustPuff(P.theta, fl, 6, 0);
        else if (g && dir && this._runDir && dir !== this._runDir) this.dustPuff(P.theta, fl, 4, -dir);
      }
      this._wasAir = !g; if (dir) this._runDir = dir; else if (!g) this._runDir = 0;
    }
    this.rig.root.setRotation(this.camLag || 0);                       // (camera swing: he stands square to the planet, wherever it's turned)
    if (this.def.ocean && this.rigSwim) this.rigSwim(P);                     // (v3.196) under water he leans into the stroke (armada.js)
    if (P.stunT > 0) {                                                       // (v3.211) DAZED after the fall: he rocks side to side on his heels, settling, with stars round his head
      // (v3.216) longer and bigger: he lands with a squash, then reels side to side on his heels (slow, big swings that
      // settle), knees buckling a touch at the bottom of each swing
      const e = 1.5 - P.stunT, k = P.stunT / 1.5, r = this.rig.root, sw = Math.sin(e * 8.5), a = sw * 0.42 * Math.pow(k, 0.7);
      const sq = e < 0.16 ? 1 - 0.22 * Math.sin(e / 0.16 * Math.PI) : 1 - 0.05 * Math.abs(sw) * k;
      r.setRotation(r.rotation + a); r.setScale(r.scaleX, Math.abs(r.scaleX) * sq); this._stunSq = true;
      const st = this.stunStars || (this.stunStars = [0, 1, 2].map(() => this.add.image(0, 0, 'spark').setDepth(9.2).setTint(0xfff2a0)));
      const hp = this.screenPos(P.theta, 92); st.forEach((o, i) => { const an = this.t * 7 + i * 2.094; o.setVisible(true).setPosition(hp.x + Math.cos(an) * 20 * this.zoom, hp.y + Math.sin(an) * 6 * this.zoom).setScale(this.zoom * (0.9 + 0.3 * Math.sin(an))).setAlpha(Math.min(1, k * 2)); });
    } else { if (this.stunStars) this.stunStars.forEach(o => o.setVisible(false)); if (this._stunSq) { this._stunSq = false; this.rig.root.setScale(this.rig.root.scaleX, Math.abs(this.rig.root.scaleX)); } }
    if (P.spinA) { const a = P.spinA, ch = 26 * this.zoom, r = this.rig.root, px = r.x, py = r.y - ch; r.setPosition(px - Math.sin(a) * ch, py + Math.cos(a) * ch).setRotation((this.camLag || 0) + a); }   // (v3.01) the somersault out of a pit, round his middle
    this.netTick();
    this.drawBuff();
    if (this.ko) {                                           // game over: flat on his back (rotates about his feet), little stars circling
      const r = this.rig.root; r.setRotation(this.ko.rot); r.y -= Math.abs(this.ko.rot) * 7 * this.zoom; r.x += this.ko.rot * 4 * this.zoom;   // lies ON the ground
      if (this.koStars) { const a = this.t * 5; this.koStars.setPosition(r.x - (P.facing || 1) * 52 * this.zoom + Math.cos(a) * 10, r.y - 12 * this.zoom + Math.sin(a) * 4); }
    }
    this.livesText.setText(Run.on ? '' : 'x' + this.lives);
    if (this.warp && this.warp.entering) this.rig.root.setRotation(this.rig.root.rotation + this.warp.t * 9);
    { // where the gun's muzzle actually is this frame (after recoil, crouch and facing), in world terms
      const tipImg = this.rig.auger, m = tipImg.getWorldTransformMatrix();
      const tp = m.transformPoint(tipImg.width * (1 - tipImg.originX) - 1, 0);
      const dx = tp.x - this.cx, dy = this.cy - tp.y;
      this.muzzle = { theta: wrap(this.viewT() + Math.atan2(dx, dy)), h: Math.hypot(dx, dy) / this.zoom - R, x: tp.x, y: tp.y };
      const tb = m.transformPoint(-tipImg.width * tipImg.originX, 0), ml = Math.hypot(tp.x - tb.x, tp.y - tb.y) || 1;
      this.muzzle.dx = (tp.x - tb.x) / ml; this.muzzle.dy = (tp.y - tb.y) / ml;          // which way the barrel points on screen
    }
    { // melee flip: motion-blur trails following the barrel tip and the butt as the gun spins
      const B = this.bashTrail || (this.bashTrail = { tip: [], butt: [], g: this.add.graphics().setDepth(8.4) });
      B.g.clear();
      if (P.bashT > 0) {
        const tipImg = this.rig.auger, gun = this.rig.gun;
        const tp = tipImg.getWorldTransformMatrix().transformPoint(tipImg.width * (1 - tipImg.originX), 0);
        const bp = gun.getWorldTransformMatrix().transformPoint(-gun.width * gun.originX + 1, 0);
        B.tip.push({ x: tp.x, y: tp.y }); B.butt.push({ x: bp.x, y: bp.y });
        if (B.tip.length > 7) { B.tip.shift(); B.butt.shift(); }
        const z = this.zoom;
        for (const [pts, col, w] of [[B.tip, 0xffffff, 7], [B.butt, 0xffd23f, 9]]) {
          for (let i = 1; i < pts.length; i++) {
            const a = i / pts.length;
            B.g.lineStyle(Math.max(1, w * a * z), col, 0.55 * a).lineBetween(pts[i - 1].x, pts[i - 1].y, pts[i].x, pts[i].y);
          }
        }
      } else if (B.tip.length) { B.tip.length = 0; B.butt.length = 0; }
    }
    { // Swiss-Shot charge: the ball swells on the end of the gun, wobbling faster as it fills
      if (!this.chargeSpr) { this.chargeSpr = this.add.image(0, 0, 'swissball').setDepth(8.6).setVisible(false); bakedGlow(this.chargeSpr, 0xffe27a, 2, 6); }
      const c = P.charging ? Math.max(0.2, P.charge) : 0, M = this.muzzle;
      if (c > 0 && M) {
        const z = this.zoom, W = this.weapon, wob = 1 + (0.05 + 0.08 * c) * Math.sin(this.t * (18 + 40 * c));
        const sc = (W.ballScale || 1) * (0.45 + 0.95 * c) * z, r = 11 * sc;                  // swissball is 22px across
        this.chargeSpr.setPosition(M.x + M.dx * r * 0.8, M.y + M.dy * r * 0.8).setScale(sc * wob, sc / wob).setRotation(this.t * 2).setVisible(true);
        if (P.chargeFull && Math.floor(this.t * 16) % 2) this.chargeSpr.setTint(0xfff6c0); else this.chargeSpr.clearTint();
        if (Math.random() < c * 0.5) this.fxBang.emitParticleAt(M.x + M.dx * r + rnd(-r, r), M.y + M.dy * r + rnd(-r, r), 1);    // sizzling sparks
        // energy streaking IN to the ball, and the ARC it will fly (dotted: first flight, then the bounce), with a ring where it lands
        if (!this.chargeG) this.chargeG = this.add.graphics().setDepth(8.55);
        const cg = this.chargeG; cg.clear();
        const bx = M.x + M.dx * r * 0.8, by = M.y + M.dy * r * 0.8;
        for (let k = 0; k < 7; k++) { const an = k * 0.898 + this.t * 2.2, ph = ((this.t * (2.2 + c * 2.5) + k * 0.37) % 1), d0 = r * (2.6 - 1.7 * ph), d1 = d0 - r * 0.55; cg.lineStyle(Math.max(1, 2 * z), ph > 0.6 ? 0xffffff : 0xffe27a, 0.35 + 0.6 * ph).lineBetween(bx + Math.cos(an) * d0, by + Math.sin(an) * d0, bx + Math.cos(an) * d1, by + Math.sin(an) * d1); }
        { const spd = W.speed * (0.65 + 0.75 * c) * (0.42 + 0.58 * Math.min(1, P.throwK || 1)), dir = P.facing || 1, aa = P.aimA || 0, RR = R + M.h;
          let th = M.theta, hh = M.h, vt = dir * Math.cos(aa) * spd, vh = Math.sin(aa) * spd, bn = this.lv >= 2 && c > 0.55 ? 2 : 1, n = 0, land = null;
          for (let step = 0; step < 150; step++) {
            th = wrap(th + vt / RR * 0.03); vh -= (W.gravity || 420) * 0.03; hh += vh * 0.03;
            if (hh < 0) { if (!land) land = th; if (bn-- <= 0) break; hh = 2; vh = Math.max(190, -vh * 0.62); vt *= 0.86; }
            if (step % 2 === 0 && step > 1) { const q = this.screenPos(th, hh), rr = Math.max(2, (land ? 2.4 : 3.4) * z); cg.fillStyle(0x5a2c06, land ? 0.4 : 0.7).fillCircle(q.x, q.y, rr + 1.5); cg.fillStyle(land ? 0xffc83a : 0xfff4b0, land ? 0.7 : 1).fillCircle(q.x, q.y, rr); }
          }
          if (land !== null) { const rad = W.blast * (0.45 + 0.85 * c) * 0.5, pts = []; for (let k = 0; k <= 12; k++) pts.push(this.screenPos(wrap(land + (-1 + 2 * k / 12) * rad / R), 1.5)); cg.lineStyle(Math.max(4, 7 * z), 0x5a2c06, 0.5).strokePoints(pts); cg.lineStyle(Math.max(2.5, 4 * z), 0xfff4b0, 0.7 + 0.3 * Math.sin(this.t * 14)).strokePoints(pts); } }
      } else { this.chargeSpr.setVisible(false); if (this.chargeG) this.chargeG.clear(); }
    }

    for (const e of this.enemies) {
      this.place(e.spr, e.theta, e.h + (e.lift || 0), e.type === 'boss' ? (e.ai === 'wheel' ? e.roll : e.xrot !== undefined ? e.xrot : Math.sin(e.t * 1.5) * 0.08) : (e.roll !== undefined ? e.roll : 0));
      if (e.ai === 'baron') this.drawBaron(e);
      if (e.ai === 'milkmaid') this.mmDraw(e);
      if (e.ai === 'grandfromage') this.gfDraw(e);
      if (e.ai === 'wheel') this.drawWheelFace(e);
      if (e.type !== 'boss' && e.type !== 'slicer') e.spr.setFlipX(e.dir < 0);
      if (e.type === 'flyer') {                          // wobbly jet flame under the tank + a little exhaust stream
        if (!e.jet) e.jet = this.add.image(0, 0, 'ratjet0').setOrigin(0.5, 0).setDepth(4.9);
        const sc = Math.abs(e.spr.scaleX), fl = e.dir < 0 ? -1 : 1, r = e.spr.rotation;
        const ox = -9 * fl * sc, oy = 5 * sc;                         // tank bottom, relative to the sprite origin
        const jx = e.spr.x + ox * Math.cos(r) - oy * Math.sin(r), jy = e.spr.y + ox * Math.sin(r) + oy * Math.cos(r);
        e.jet.setTexture('ratjet' + (Math.floor(this.t * 18 + e.theta * 10) % 3)).setPosition(jx, jy)
          .setRotation(r + Math.sin(this.t * 23 + e.theta * 7) * 0.18).setScale(sc * 1.3 * (0.95 + Math.sin(this.t * 31) * 0.08), sc * 1.3 * (0.85 + Math.abs(Math.sin(this.t * 17 + e.theta)) * 0.35))
          .setVisible(e.spr.visible).setAlpha(e.spr.alpha);
        e.jetT = (e.jetT || 0) - (this.lastDt || 0.016);
        if (e.spr.visible && e.jetT <= 0) { e.jetT = 0.05; this.fxRatJet.emitParticleAt(jx - Math.sin(r) * 9 * sc, jy + Math.cos(r) * 9 * sc, 1); }
      }
    }
    if (this.crawlerDraw) this.crawlerDraw();                    // (v3.204) the roof-crawlers' threads
    if (this.def.ocean) this.armadaDraw();
    if (this.def.saucer) this.saucerDraw();
    if (this.def.gorge) this.gorgeDraw();
    if (this.def.mozz) this.mozzDraw();                  // L4: the volcano, puddles, the golem's armour (mozz.js)
    if (this.def.parm) this.parmDraw();                  // L9: the Royal Rasp, cracks, lettering (parmesan.js)
    if (this.def.fondue) this.fondueDraw(this.unw - (this.lagU || 0));   // L5.5: curtains, waves, party lights, the fountain (fondue.js)
    for (const b of this.pBullets) this.place(b.spr, b.theta, b.h, b.blast ? b.rot : Math.atan2(-b.vh, b.vt));   // (the Swiss ball spins)
    this.drawBeam();
    this.drawLights();
    if (HITBOX_DEBUG) this.drawHitboxes();
    this.drawWarns();
    this.perfTick();
    for (let i = 0; i < 2 && this.densQ && this.densQ.length; i++) { const [k, f] = this.densQ.shift(); if (this.textures.exists(k)) densTex(this, k, f); }   // (v3.88)
    if (this.def.dn && !this.camp && this.dayNight) { this.dayNight(0.016); if (this.dnMech) this.dnMech(0.016); if (this.dnWeather) this.dnWeather(); }   // (v3.177) the level's day and night (it feeds the light map's ambient)
    this.pxLights();
    for (const b of this.eBullets) this.place(b.spr, b.theta, b.h, b.face ? Math.atan2(-b.vh, b.vt) : b.spin);
    this.bulletFx();
    for (const p of this.pickups) this.place(p.spr, p.theta, p.h + (p.kind === "cheddar" ? 6 : 0), 0);
    if (this.chaser) {                                   // spinning rind, upright furious face (dizzy wobble when stunned)
      const C = this.chaser; this.place(C.spr, C.theta, C.r, C.roll);
      this.place(C.face, C.theta, C.r + 4, C.stun > 0 ? Math.sin(this.t * 20) * 0.3 : 0); C.face.setScale(C.face.scaleX * 1.25, C.face.scaleY * 1.25);
      C.face.setTexture(C.stun > 0 ? 'jack_dizzy' : (C.hurtT > 0 ? 'jack_hurt' : (Math.floor(this.t * 7) % 2 ? 'jack_face_b' : 'jack_face')));
    }
    for (const Cp of (this.chips || [])) if (Cp.alive) { this.place(Cp.spr, Cp.theta, -2, 0); if (Cp.spr.hsq > 0) Cp.spr.hsq = Math.max(0, Cp.spr.hsq - this.lastDt * 4); }
    this.drawCraters();
    if (this.ic) this.iceDraw();
    for (const L of (this.specLights || [])) { L.theta = wrap(L.theta + L.v * this.lastDt); this.place(L.spr, L.theta, 10, 0); L.spr.setAlpha(0.18 + 0.12 * Math.sin(this.t * 1.3 + L.ph)); }
    for (const F of (this.fogFg || [])) { F.theta = wrap(F.theta + F.v * this.lastDt); this.place(F.spr, F.theta, F.h + Math.sin(this.t * 0.4 + F.ph) * 14, 0); F.spr.setAlpha(0.32 + 0.12 * Math.sin(this.t * 0.5 + F.ph)); }
    for (const g of this.goops) if (g.halo) this.place(g.halo, g.theta, 4, 0);
    if (this.goopG) this.drawGoop();
    if (this.def.cave) this.drawCave();
    if (this.acidPools.length || this.eBullets.some(b => b.shadow) || this.acidG) this.drawAcid();
    for (const a of this.actors) this.place(a.spr, a.theta, a.h, a.rot);
    for (const p of this.parts) { this.place(p.spr, p.theta, p.h, p.rot || 0); p.spr.setAlpha(p.puff > 0 && !p.spr.blendMode ? 1 : p.fade ? Math.max(0, Math.min(1, p.life / p.fade)) * (p.a0 || 1) : Math.min(1, p.life * 3)); }   // (v3.114) smoke never fades: it breaks up (puff_1..3)
    for (const e of this.enemies) if (e.gp) this.gpDraw(e);                              // (v3.91) rigged bosses (bossart.js)
    if (this.gpList) for (let i = this.gpList.length - 1; i >= 0; i--) if (!this.enemies.includes(this.gpList[i])) { this.gpClear(this.gpList[i]); this.gpList.splice(i, 1); }
    this.updatePopups(this.lastDt || 0.016);

    // controls
    const cg = this.ctrlG;
    cg.clear();
    // a controller plugged into a phone: hide the on-screen sticks and buttons while it's the thing being used
    // (they come straight back the moment the screen is touched)
    const showTouch = this.touchUI && !this.mouseAim && !(typeof Pad !== 'undefined' && Pad.state.connected && LAST_INPUT !== 'touch');
    for (const k in this.btnLabels) this.btnLabels[k].setVisible(showTouch);
    if (showTouch && this.btn) {
      const stick = (rest, live) => {                       // base ring where the thumb landed (or a ghost at rest) + the knob
        const bx = live ? live.ox : rest.x, by = live ? live.oy : rest.y;
        cg.fillStyle(0xffffff, live ? 0.12 : 0.06).fillCircle(bx, by, rest.r);
        cg.lineStyle(3, 0xffffff, live ? 0.6 : 0.25).strokeCircle(bx, by, rest.r);
        const kx = bx + (live ? live.vx * rest.r * 0.75 : 0), ky = by + (live ? live.vy * rest.r * 0.75 : 0);
        cg.fillStyle(0xffffff, live ? 0.5 : 0.18).fillCircle(kx, ky, rest.r * 0.42);
        cg.lineStyle(2, 0x1a1020, live ? 0.6 : 0.2).strokeCircle(kx, ky, rest.r * 0.42);
      };
      stick(this.btn.move, this.sticks.move);
      stick(this.btn.aim, this.sticks.aim);
      const Bb = this.btn.bash, bOn = inp.melee || this.pl.bashT > 0;
      cg.fillStyle(0xffffff, bOn ? 0.38 : 0.14).fillCircle(Bb.x, Bb.y, Bb.r);
      cg.lineStyle(3, 0xffffff, bOn ? 0.9 : 0.45).strokeCircle(Bb.x, Bb.y, Bb.r);
    }
    // PC mouse aim: a chunky pixel crosshair instead of the system cursor
    const mouseOn = this.mouseAim && (this.state === 'play' || this.state === 'rescue') && !this.paused;
    if (this.game.canvas) this.game.canvas.style.cursor = mouseOn ? 'none' : '';
    if (mouseOn) {
      const m = this.input.manager.mousePointer, x = Math.round(m.x), y = Math.round(m.y), firing = inp.fire;
      cg.fillStyle(0x1a1020, 1);
      for (const [rx, ry, rw, rh] of [[-10, -2, 6, 4], [5, -2, 6, 4], [-2, -10, 4, 6], [-2, 5, 4, 6]]) cg.fillRect(x + rx, y + ry, rw, rh);
      cg.fillStyle(firing ? 0xffd23f : 0xffffff, 1);
      for (const [rx, ry, rw, rh] of [[-9, -1, 4, 2], [6, -1, 4, 2], [-1, -9, 2, 4], [-1, 6, 2, 4], [-1, -1, 2, 2]]) cg.fillRect(x + rx, y + ry, rw, rh);
    }

    // boss health bar
    const hg = this.hudG;
    hg.clear();
    const boss = this.enemies.find(e => e.type === 'boss');
    if (this.state === 'play' && !this.paused && !this.def.cave) this.drawRadar(hg);
    if (this.def.cave && this.state === 'play') this.drawCaveHud();
    if (boss) {
      const w = this.landscape ? Math.min(this.W * 0.5, 420) : this.W - 40;
      const x0 = (this.W - w) / 2, y0 = this.landscape ? 104 : 108;          // below the HUD plate (v3.84: was 90, over the gun's LV)
      const frac = Math.max(0, boss.hp / boss.maxHp);
      hudBox(hg, x0, y0, w, 10, 0x0c0a24);                                     // (v3.84) the HUD panel, filled in blocks like the JET bar
      const nb = Math.max(8, Math.round(w / 10)), bw = w / nb, lit = Math.ceil(frac * nb - 0.001);
      for (let i = 0; i < lit; i++) { const x = Math.round(x0 + i * bw); hg.fillStyle(frac < 0.25 && Math.floor(this.t * 8) % 2 ? 0xff5a3c : 0xff8c1a, 1).fillRect(x + 1, y0 + 1, Math.round(bw) - 2, 8); hg.fillStyle(0xffd27a, 0.7).fillRect(x + 1, y0 + 1, Math.round(bw) - 2, 2); }
    }

    // 16-bit HUD: framed portrait, JET bar, macaroni ammo icons, distance-to-cow track, rolling score
    const pix = (x, y, w, h, fill) => hudBox(hg, x, y, w, h, fill);   // (v3.84) the shared HUD panel
    { const bg = this.hudBackG; bg.clear();
      {
        // (v3.89: no dark plates behind the readouts - they sit straight on the scene again)
        for (const b of [this.menuText, this.pauseBtnText]) if (b.visible) hudBox(bg, b.x - 23, b.y - 7, 46, 14, 0x2a1f5a);
      } }
    if (this.portrait) pix(10, 10, 48, 48, 0x2a1f5a);
    pix(244, 42, 44, 28, 0x2a1f5a);                                              // weapon box (tap / Q / Y to swap)
    const flash = Math.floor(this.t * 8) % 2;
    const gx = 96, gy = 46, gw = 136, gh = 8;
    pix(gx, gy, gw, gh, 0x0c0a24);
    this.fuelFlash = Math.max(0, (this.fuelFlash || 0) - (this.lastDt || 0.016));
    const fc = this.fuelFlash > 0 && Math.floor(this.fuelFlash * 20) % 2 ? 0xffffff : (P.fuel > 0.3 ? 0x39c6ff : (flash ? 0xff5a3c : 0xa02a1a)), nb = 17, bw = gw / nb;   // (flashes white when a stomp refuels it)    // fills in chunky 8px blocks
    const litB = Math.ceil(P.fuel * nb - 0.05);
    for (let i = 0; i < litB; i++) { const x = Math.round(gx + i * bw); hg.fillStyle(fc, 1).fillRect(x + 1, gy + 1, Math.round(bw) - 2, gh - 2); hg.fillStyle(0xffffff, 0.55).fillRect(x + 1, gy + 1, Math.round(bw) - 2, 2); }
    const lit = Math.ceil(P.ammo * this.macIcons.length - 0.001);
    { const sh = Shop.get(this.registry);                    // cheddar, and the armour gauge (plates; dark ones are gone)
      if (sh.coins !== this.coinShown) { this.coinShown = sh.coins; this.coinText.setText('CHEDDAR ' + sh.coins); }
      P.coinPop = Math.max(0, (P.coinPop || 0) - 0.016); this.coinText.setScale(1 + P.coinPop * 1.2);
      const key = sh.armMk * 10 + sh.armHp;
      if (key !== this.armShown) {
        this.armShown = key; this.armG.clear(); this.armText.setVisible(sh.armHp > 0);
        if (sh.armHp > 0) for (let i = 0; i < SHOP.armHp[sh.armMk]; i++) { const x = 104 + i * 21, y = 79, on = i < sh.armHp;
          this.armG.fillStyle(0x1a1020, 1).fillRect(x - 2, y - 2, 20, 13); this.armG.fillStyle(on ? 0x4a5268 : 0x20222c, 1).fillRect(x, y, 16, 9);
          if (on) { this.armG.fillStyle(0xa8b4d0, 1).fillRect(x, y, 16, 2); this.armG.fillStyle(0x30364a, 1).fillRect(x, y + 7, 16, 2); } }
      } }
    { const lv = this.lv; P.lvFlash = Math.max(0, (P.lvFlash || 0) - 0.016);                  // gun level by the gun icon (flashes when it goes up)
      if (lv !== this.lvShown) { this.lvShown = lv; this.lvText.setText(lv >= 4 ? 'LV MAX' : 'LV ' + lv); }
      { const c = P.lvFlash > 0 && Math.floor(this.t * 12) % 2 ? '#ffffff' : '#ffe27a'; if (this.lvText.__c !== c) { this.lvText.__c = c; this.lvText.setColor(c); } }   // (v3.88: only when it changes - each setColor redraws the text and re-uploads it to the GPU)
      this.lvText.setScale(1 + 0.5 * Math.min(1, P.lvFlash)); }
    this.macIcons.forEach((m, i) => m.setTexture(P.power > 0 ? (flash ? 'hud_mac_gold' : 'hud_mac') : P.overheat ? (flash ? 'hud_mac_hot' : 'hud_mac_off') : (i < lit ? 'hud_mac' : 'hud_mac_off')));

    // distance to the cow = progress through the level (waves, then the boss)
    const D = this.hud, nW = this.waves.length;
    let prog = 0;
    if (this.state === 'rescue' || this.state === 'won') prog = 1;
    else if (this.waveIdx >= 0) {
      let frac = 1 - ((this.queue || []).length + this.enemies.filter(e => e.type !== 'boss').length) / this.waveTotal;
      if (boss) frac = 1 - Math.max(0, boss.hp / boss.maxHp);
      prog = Math.min(1, (this.waveIdx + Math.max(0, Math.min(1, frac))) / nW);
    }
    this.distProg = (this.distProg || 0) + (prog - (this.distProg || 0)) * Math.min(1, (this.lastDt || 0.016) * 3);
    const dw = D.dx1 - D.dx0, db = 6, dn = Math.floor(dw / db), dl = Math.floor(this.distProg * dn + 0.001);   // chunky 6px blocks
    pix(D.dx0, D.dy - 3, dn * db, 6, 0x0c0a24);
    for (let i = 0; i < dl; i++) hg.fillStyle(i % 2 ? 0xffb52a : 0xffd23f, 1).fillRect(D.dx0 + i * db, D.dy - 3, db - 1, 6);
    for (let i = 1; i < nW; i++) hg.fillStyle(0xffffff, 1).fillRect(D.dx0 + Math.round(dn * i / nW) * db - 1, D.dy - 5, 2, 10);
    if (this.chrisMark) this.chrisMark.setPosition(D.dx0 + dl * db, D.dy);
    this.cowIcon.setRotation(Math.sin(this.t * 2) * 0.15);

    this.scoreShown += Math.ceil((this.score - this.scoreShown) * Math.min(1, (this.lastDt || 0.016) * 8));
    if (this.scoreShown > this.score) this.scoreShown = this.score;
    this.scoreText.setText('SCORE: ' + String(this.scoreShown).padStart(7, '0'));
    P.spr.setTint(P.power > 0 ? 0xffe27a : 0xffffff);
    this.fxDraw();                                        // ground shadows, rim light (fx.js)
    this.toonDraw();                                      // eyes popping out of whatever's been hit (toons.js)
    if (this.camp) this.campDraw();
    this.styleDraw(); this.ctDraw();
  }
}

// ---- where the off-screen enemies are
// 1. Edge arrows: every enemy off the screen gets a chunky pixel arrow pinned to the screen edge, pointing at it
//    on the side they're coming from, at their height (a flyer up high shows near the top). Closer = bigger and brighter;
//    about to come into view = blinking. Big enemies are orange, the boss red, the rest yellow.
// 2. Planet radar (landscape): a little planet under the cow track with Chris on top, the slice you can see
//    lit up on its rim, and a dot for every enemy round the world, further out the higher it flies.
Object.assign(Level1.prototype, MandolineMixin);
Object.assign(Level1.prototype, MilkmaidMixin);
Object.assign(Level1.prototype, CapeIntroMixin);     // the start-of-level apron spin (src/capeintro.js)
Object.assign(Level1.prototype, MozzMixin, MagmaMixin);   // (magmagolem.js: the boss)
Object.assign(Level1.prototype, GorgeMixin);
Object.assign(Level1.prototype, SaucerMixin);
Object.assign(Level1.prototype, ArmadaMixin);
Object.assign(Level1.prototype, LabMixin);
if (typeof LabRoomsMixin !== "undefined") Object.assign(Level1.prototype, LabRoomsMixin);
sfInstall(Level1); runInstall(Level1); ctInstall(Level1); Object.assign(Level1.prototype, CampMixin, SmashMixin, StyleMixin, TrainingMixin, BallMixin, RushCampMixin, CampGrowMixin, CavernMixin, CampToysMixin); rushInstall(Level1); if (typeof iceInstall === 'function') iceInstall(Level1);
{ const die = Level1.prototype.die, leaveTo = Level1.prototype.leaveTo;                           // (v3.41) the cavern: knocked out or quitting just takes you back up to camp
  Level1.prototype.die = function () { if (this.def && this.def.cavern) { if (this.cvLeaving || this.cvKO) return; this.cvKO = true; this.state = 'dead'; this.banner('KNOCKED OUT!'); Sound.sfx('ouchBig'); this.time.delayedCall(1600, () => this.cavernLeave(true)); return; } return die.apply(this, arguments); };
  Level1.prototype.leaveTo = function (key) { if (this.def && this.def.cavern) { this.cavernLeave(false); return; } return leaveTo.call(this, key); }; }   // (v3.05) RUN MODE hooks (run.js)   // (v2.97) the labyrinth's rooms
Object.assign(Level1.prototype, BlimpMixin);
Object.assign(Level1.prototype, PropLifeMixin);
Object.assign(Level1.prototype, EnemyAnimMixin);
Object.assign(Level1.prototype, SaucerFlyMixin);     // (v3.225) the Royal Saucer flying (src/saucer.js)     // (v3.223) the stiff enemies animated (src/enemyanim.js)      // (v3.222) the scenery's sway, breath, smoke, wisps, bubbles... (src/proplife.js)         // (v3.221) the Imperial bombers (src/blimp.js)
Object.assign(Level1.prototype, CrawlerMixin);       // (v3.204) roof-crawlers (src/crawler.js)
Object.assign(Level1.prototype, ParmMixin);          // L9's Parmesan Prime (src/parmesan.js)           // L8's Lactose Labyrinth (src/labyrinth.js)         // L7's ocean world (src/armada.js)         // L10's Royal Saucer (src/saucer.js)          // L6's Cheddar Gorge (src/gorge.js)
Object.assign(Level1.prototype, FondueMixin);        // L5.5's Fondue Fountain and Le Grand Fromage (src/fondue.js)
Object.assign(Level1.prototype, DepthMixin);
Object.assign(Level1.prototype, ToonMixin);          // the cartoon pass: squash-and-stretch, walk cycles, eye pops (src/toons.js)
Object.assign(Level1.prototype, GrandPaladinMixin);  // (v3.91) the Grand Paladin, redrawn and rigged (src/bossart.js)
Object.assign(Level1.prototype, PixelLookMixin);    // (v3.81) the pixel look: one grid, light and dark, pixel particles (src/pixellook.js)
Object.assign(Level1.prototype, FxMixin);            // neo-retro lighting: bloom, vignette, ground shadows, rim light (src/fx.js)         // planet depth effects (src/depth.js)          // L4's Pizza Inferno and the Magma-Golem (src/mozz.js)      // L3's Phantom Milkmaid (src/milkmaid.js)     // L3's Mega-Mandoline (src/mandoline.js)

Level1.prototype.drawRadar = function (g) {
  const P = this.pl, W = this.W, H = this.H, z = this.zoom, t = this.t;
  const col = e => (e.type === 'boss' ? 0xff3a3a : e.big ? 0xff9d3a : 0xffd23f);
  // -- edge arrows: on the side they're coming from, at the height they're flying (as if the world were flat)
  const top = 118, bot = H - 40;                                      // clear of the HUD along the top
  let n = 0;
  for (const e of this.enemies) {
    if (e.hp <= 0 || n >= 12) continue;
    const d = angDiff(e.theta, P.theta), sp = this.screenPos(e.theta, e.h + (e.ch || 0));
    if (Math.abs(d) < 1.45 && sp.x > -6 && sp.x < W + 6 && sp.y > -6 && sp.y < H + 6) continue;   // on screen
    n++;
    const side = Math.sign(d) || 1, far = Math.min(1, Math.max(0, (Math.abs(d) - this.visHalf) / 1.4));   // 0 = just off screen
    if (far < 0.08 && Math.floor(t * 8) % 2) continue;                                         // about to arrive: blink
    const sz = (e.type === 'boss' ? 14 : e.big ? 11 : 9) * (1 - far * 0.4), a = 1 - far * 0.5;
    const px = side > 0 ? W - 10 - sz + Math.sin(t * 7 + n) * 2 : 10 + sz - Math.sin(t * 7 + n) * 2;
    const py = Math.round(Math.max(top, Math.min(bot, this.groundY - (24 + Math.max(0, e.h + (e.ch || 0))) * z)));
    const ang = side > 0 ? 0 : Math.PI;
    const tri = (r, c, al) => {
      const c0 = Math.cos(ang), s0 = Math.sin(ang);
      g.fillStyle(c, al).fillTriangle(px + c0 * r, py + s0 * r, px - c0 * r * 0.7 - s0 * r * 0.85, py - s0 * r * 0.7 + c0 * r * 0.85, px - c0 * r * 0.7 + s0 * r * 0.85, py - s0 * r * 0.7 - c0 * r * 0.85);
    };
    tri(sz + 3, 0x1a1020, a * 0.9);                                   // dark outline
    tri(sz, col(e), a);
    g.fillStyle(0xffffff, a * 0.7).fillRect(Math.round(px - side * sz * 0.2) - 1, py - Math.round(sz * 0.45), 2, 2);   // a glint
    if (e.type === 'boss') g.fillStyle(0x1a1020, a).fillRect(px - side * 3 - 2, py - 2, 4, 4);
  }
  // -- planet radar (landscape only: there's room under the cow track)
  if (!this.landscape || !this.hud) return;
  const bx = W - 58, by = 10, bw = 48, bh = 48, rx = bx + 24, ry = by + 24, rr = 11;   // mirrors Chris's portrait box on the left
  hudBox(g, bx, by, bw, bh, 0x2a1f5a);                                // (v3.84) the shared HUD panel
  this.drawMiniPlanet(g, rx, ry, rr, -P.theta);
  g.lineStyle(3, 0x5ce1ff, 0.9).beginPath().arc(rx, ry, rr + 2, -Math.PI / 2 - this.visHalf, -Math.PI / 2 + this.visHalf).strokePath();   // what's on screen
  for (const e of this.enemies) {
    if (e.hp <= 0) continue;
    const d = angDiff(e.theta, P.theta), r = rr + 3 + Math.min(1, Math.max(0, e.h) / 320) * 6;
    const x = Math.round(rx + r * Math.sin(d)), y = Math.round(ry - r * Math.cos(d)), q = e.type === 'boss' ? 5 : e.big ? 3 : 2;
    g.fillStyle(0x1a1020, 1).fillRect(x - q / 2 - 1, y - q / 2 - 1, q + 2, q + 2); g.fillStyle(col(e), 1).fillRect(x - q / 2, y - q / 2, q, q);
  }
  const cy0 = ry - rr - 3 - Math.min(1, Math.max(0, P.h) / 320) * 6;
  g.fillStyle(0x1a1020, 1).fillRect(rx - 3, cy0 - 3, 6, 6);
  g.fillStyle(Math.floor(t * 4) % 2 ? 0x5ce1ff : 0xffffff, 1).fillRect(rx - 2, cy0 - 2, 4, 4);   // Chris
};

// The radar's planet, in the style of the level (the first five have their own look; it spins as Chris walks).
Level1.prototype.drawMiniPlanet = function (g, x, y, r, rot) {
  const id = this.levelId, t = this.t, SF = this.def.surface || {}, pal = SF.pal || [];
  const at = (a, d) => [Math.round(x + d * Math.sin(a + rot)), Math.round(y - d * Math.cos(a + rot))];   // a point on the spinning planet
  const dots = (list, col, al) => { for (const [a, d, q] of list) { const [px, py] = at(a, d * r); g.fillStyle(col, al === undefined ? 1 : al).fillCircle(px, py, q); } };
  if (id === 1) {                       // The Gruyère Globe: a yellow cheese moon, lumpy edge, holes
    dots([[0.3, 1, 3], [1.4, 1, 2.5], [2.6, 1, 3], [3.7, 1, 2.5], [4.9, 1, 3], [5.8, 1, 2]], 0xf0cb52);
    g.fillStyle(0xf0cb52, 1).fillCircle(x, y, r);
    g.fillStyle(0xffe27a, 1).fillCircle(x - 3, y - 3, r * 0.7);
    dots([[0.6, 0.45, 3], [2.1, 0.6, 2.5], [3.3, 0.3, 2], [4.4, 0.62, 3], [5.5, 0.4, 2]], 0xb8761a);
    dots([[1.2, 0.95, 2.5], [4.0, 0.97, 2]], 0x0c0a24);                // bites out of the rim
  } else if (id === 2) {                // Gorgonzola Gulch: dark slate, blue veins, neon green moss rim, glowing mushrooms
    g.fillStyle(0x7ee05a, 0.25 + 0.1 * Math.sin(t * 3)).fillCircle(x, y, r + 3);
    g.fillStyle(0x3a9a3a, 1).fillCircle(x, y, r);
    g.fillStyle(0x34506e, 1).fillCircle(x, y, r - 3);
    g.fillStyle(0x4a6a8a, 1).fillCircle(x - 3, y - 3, r * 0.5);
    g.lineStyle(1, 0x5aa0d8, 0.8);
    for (const [a0, a1] of [[0.4, 1.6], [2.4, 3.3], [4.2, 5.4]]) { const [x0, y0] = at(a0, r * 0.2), [x1, y1] = at(a1, r * 0.7); g.lineBetween(x0, y0, x1, y1); }
    for (const a of [0.9, 3.0, 5.0]) { const [px, py] = at(a, r + 2); g.fillStyle(0x7ee05a, 1).fillRect(px - 1, py, 3, 3); g.fillStyle(0x5ce1ff, 1).fillRect(px - 2, py - 3, 5, 3); }   // glowing mushrooms
  } else if (id === 5) {                // The Great Grater: a steel cog with grater slots
    for (let i = 0; i < 12; i++) { const [px, py] = at(i * TAU / 12, r + 1.5); g.fillStyle(0xaab6c8, 1).fillRect(px - 2, py - 2, 4, 4); }
    g.fillStyle(0x76839a, 1).fillCircle(x, y, r);
    g.fillStyle(0xaab6c8, 1).fillCircle(x - 3, y - 3, r * 0.65);
    for (const [a, d] of [[0.5, 0.5], [1.9, 0.55], [3.1, 0.35], [4.3, 0.6], [5.6, 0.45]]) { const [px, py] = at(a, d * r); g.fillStyle(0x2a3242, 1).fillRect(px - 2, py - 1, 5, 2); }
    g.fillStyle(0x2a3242, 1).fillCircle(x, y, 3);                     // the axle
  } else if (id === 4) {                // Mount Mozzarella: a pizza, crust rim, sauce, pepperoni, and a smoking volcano
    const [vx, vy] = at(2.6, r + 1);
    g.fillStyle(0xb06a30, 1).fillTriangle(vx, vy - 6, vx - 6, vy + 4, vx + 6, vy + 4);
    g.fillStyle(0xff7a2a, 0.6 + 0.4 * Math.sin(t * 6)).fillRect(vx - 1, vy - 6, 3, 3);
    g.fillStyle(0xb06a30, 1).fillCircle(x, y, r);
    g.fillStyle(0xd8402a, 1).fillCircle(x, y, r - 3);
    dots([[0.4, 0.5, 3], [1.8, 0.35, 2.5], [2.9, 0.62, 3], [4.6, 0.45, 3], [5.6, 0.2, 2]], 0xf6ead2);   // mozzarella
    dots([[1.1, 0.6, 2], [3.6, 0.3, 2], [5.1, 0.7, 2]], 0x7a1a14);                                  // pepperoni
  } else if (id === 7) {                // (v2.83) The Astro-Rat Armada: an ocean world - deep blue, rolling crests, foam, a ship on top
    g.fillStyle(0x0c2840, 1).fillCircle(x, y, r); g.fillStyle(0x18507a, 1).fillCircle(x - 1, y - 1, r - 1.5); g.fillStyle(0x2a8ab8, 1).fillCircle(x - 2, y - 2, r - 4);
    g.fillStyle(0x342c40, 0.8).fillCircle(x + 1, y + 3, r * 0.42);
    for (let k = 0; k < 3; k++) { const yy = y - r * 0.45 + k * r * 0.4, hw = Math.sqrt(Math.max(0, r * r - (yy - y) * (yy - y))) - 2; for (let xx = -hw; xx < hw; xx += 4) g.fillStyle(0xc8faff, 0.7).fillRect(Math.round(x + xx + ((t * 6 + k * 2) % 4)), Math.round(yy + Math.sin(xx + t * 3) * 0.8), 2, 1); }
    for (let k = 0; k < 14; k++) { const [px, py] = at(k / 14 * 6.283 + t * 0.3, r); g.fillStyle(0xffffff, 0.9).fillCircle(px, py, 1.2); }
    const [sx, sy] = at(0.0, r + 1.5); g.fillStyle(0x52606e, 1).fillRect(sx - 4, sy - 2, 8, 3); g.fillStyle(0xc0763e, 1).fillRect(sx - 1, sy - 5, 2, 3);
  } else if (id === 3) {                // The Brie-muda Triangle: a soft, slightly squashed wheel of brie in purple haze
    g.fillStyle(0x8a5ad8, 0.25 + 0.1 * Math.sin(t * 2)).fillEllipse(x, y + 1, (r + 5) * 2, (r + 3) * 2);
    g.fillStyle(0xd8d4e0, 1).fillEllipse(x, y + 1, r * 2 + 2, r * 2 - 2);
    g.fillStyle(0xf8f4ea, 1).fillEllipse(x - 1, y, r * 2 - 4, r * 2 - 7);
    dots([[0.7, 0.5, 2], [2.3, 0.4, 1.5], [3.9, 0.55, 2], [5.3, 0.3, 1.5]], 0xe0d4b0);           // the mottled rind
    const [px, py] = at(2.0, r * 0.45); g.fillStyle(0x8a5ad8, 0.8).fillTriangle(px, py - 3, px - 3, py + 2, px + 3, py + 2);   // the triangle
  } else {
    g.fillStyle((SF.rim && SF.rim[1]) || pal[3] || 0x8a6a2a, 1).fillCircle(x, y, r);
    g.fillStyle(0xffffff, 0.12).fillCircle(x - 4, y - 4, r * 0.55);
  }
};

  // (v3.151) every scene gets a sane frame time, whatever the browser does on the way back from the background
  { const st = Phaser.Game.prototype.step; Phaser.Game.prototype.step = function (time, delta) { return st.call(this, time, delta > 0 && delta < 1e7 ? delta : 16.67); }; }
const startPhaser = () => { window.game = new Phaser.Game({
  type: Phaser.AUTO,
  parent: 'game',
  backgroundColor: '#0b1020',
  pixelArt: true,                  // hard-edged pixels everywhere (16-bit look)
  // Fixed-ish logical height: the game is laid out at about phone height (~430px) on every screen and
  // then scaled up, so a big PC monitor shows the same framing as a phone instead of a tiny world.
  scale: { mode: Phaser.Scale.NONE, width: fitSize().w, height: fitSize().h, zoom: fitSize().k, fullscreenTarget: document.documentElement },
  input: { activePointers: 4 },
  loader: { timeout: 15000 },   // (v3.172) a download that stalls gives up after 15s (the game carries on with drawn-in-code sprites) instead of hanging the loading screen
  scene: [IntroScene, EndingScene, MenuScene, SelectScene, WeaponScene, ShopScene, FruityScene, TentScene, BarRoomScene, Level1, ZeroGScene, FreefallScene, CentrifugeScene, RunScene, TrophyScene]
});
  // Phones report the new size late when going fullscreen / rotating, so check a few times after each
  // event and also poll: whenever the window size and the game size disagree, refit.
  const apply = () => {
    if (document.hidden) return;                               // (v3.151) don't refit to a backgrounded (zero-sized) window
    const f = fitSize(), sc = window.game.scale; if (f.w < 100 || f.h < 100) return;
    if (Math.abs(sc.width - f.w) > 1 || Math.abs(sc.height - f.h) > 1 || Math.abs(sc.zoom - f.k) > 0.01) { sc.setZoom(f.k); sc.resize(f.w, f.h); }
  };
  const refit = () => [50, 200, 500, 1000].forEach(ms => setTimeout(apply, ms));
  window.addEventListener('resize', refit);
  window.addEventListener('orientationchange', refit);
  document.addEventListener('fullscreenchange', refit);
  if (window.visualViewport) window.visualViewport.addEventListener('resize', refit);
  setInterval(apply, 400);
};
const DESIGN_H = 516;          // logical height on big screens (bigger = more zoomed out)
function fitSize() {
  const el = document.getElementById('game');
  const vw = (el && el.clientWidth) || window.innerWidth, vh = (el && el.clientHeight) || window.innerHeight;
  const k = Math.max(1, vh / DESIGN_H);
  return { k, w: Math.ceil(vw / k), h: Math.ceil(vh / k) };
}
// wait (briefly) for the pixel font so the first text isn't drawn in the fallback font
if (document.fonts && document.fonts.load) {
  Promise.race([document.fonts.load('12px "Press Start 2P"'), new Promise(res => setTimeout(res, 2500))]).then(startPhaser, startPhaser);
} else startPhaser();
