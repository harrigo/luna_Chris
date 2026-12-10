// =====================================================================================================================
//  diner.js - BONUS: RAT DINER RUSH (v3.258)
//  ------------------------------------------------------------------------------------------------------------------
//  No gun at all. Chris, in his apron, runs a little space diner. Hungry rats pop up at three serving hatches in the
//  back wall, each with an order in a speech bubble: a TOASTIE, a CHEESY TOASTIE (a toastie smothered in grated
//  cheese) or a GLASS OF MILK - later on, two things at once. Along the counter:
//      BIN  -  BREAD BIN  -  GRILL (two hot plates)  -  CHEESE GRATER  -  MILK CHURN
//  Bread -> a hot plate -> wait till it's golden (a ring fills; it dings) -> pick it up. Grate cheese on it if they
//  want it cheesy. Milk comes straight from the churn. Take it to the hatch. Chris carries one thing at a time; the
//  bin takes anything you don't want. Leave toast on too long and it burns (you lose it). Wait too long and the rat
//  storms off. Serve 10 rats before closing time to win the bonus prize (the same prize rules as the other bonus
//  rooms: Bonus.begin / Bonus.win, a gun, a life, or a run's legendary perk).
//  Controls: TAP a station or hatch - Chris walks there and uses it (the phone way). Keys / pad: left-right walk,
//  Space / Z / Up / pad A = use what he's standing at.
//  Side-on, one pixel grid: the room is DINER.RH art px tall, z screen px per art px (like the Moon Bar).
// =====================================================================================================================
const DINER = {
  RH: 200, TOP: 166, FL: 196,            // room height, counter top, floor (art px)
  HY: 106,                               // the hatches' sill (where the rats lean)
  shift: 100, need: 10,                  // seconds of opening time; rats to serve
  speed: 165,                            // Chris's walk (art px / s)
  cook: [3.0, 7.0],                      // a toastie on the grill: golden from, burnt at (s)
  grateT: 0.45, milkT: 0.8,              // busy times
  patience: [26, 16],                    // a rat's patience: the first ones, the later ones (+7 s per extra item)
  gap: [[3.5, 5.5], [2.2, 3.6]],         // seconds between rats: at the start, at the end
  helpUntil: 3                           // the pointing arrow shows the next step until this many rats are served
};
const DINER_ITEMS = { toast: 'A TOASTIE', cheesy: 'A CHEESY TOASTIE', milk: 'MILK' };

function makeDinerArt(scene) {
  makeChefArt(scene);
  if (madeTex(scene, 'dn_grill')) return;
  const INK = 0x1a1020, CHROME = [0xf4f8ff, 0xb8c0d0, 0x6a7284], WOOD = [0xd09a5a, 0x9a6634, 0x5e3a1c];
  const CHZ = [0xfff0a0, 0xf8c840, 0xc08a20], MILK = [0xffffff, 0xeef0f8, 0xc0c8dc];
  // ---- the room: diner wall (mint above, a chrome rail, black-and-white check below), the counter, the floor
  pixSprite(scene, 'dn_wall', 16, 16, a => { a.rect(0, 0, 15, 15, 0x7ad8c0); a.rect(0, 15, 15, 15, 0x6ac4ae); a.px(4, 4, 0x8ae8d0); a.px(11, 10, 0x8ae8d0); }, 0);
  pixSprite(scene, 'dn_check', 16, 16, a => { a.rect(0, 0, 7, 7, 0xf4f0e4); a.rect(8, 8, 15, 15, 0xf4f0e4); a.rect(8, 0, 15, 7, 0x2a2638); a.rect(0, 8, 7, 15, 0x2a2638); }, 0);
  pixSprite(scene, 'dn_rail', 16, 6, a => { a.rect(0, 0, 15, 5, CHROME[1]); a.rect(0, 0, 15, 1, CHROME[0]); a.rect(0, 5, 15, 5, CHROME[2]); a.px(7, 3, 0xffffff); }, 0);
  pixSprite(scene, 'dn_cfront', 24, 24, a => {                                   // the counter front: buttoned red vinyl
    a.rect(0, 0, 23, 23, 0xc8303a);
    for (let k = 0; k < 2; k++) for (let j = 0; j < 2; j++) { const x = 6 + j * 12, y = 6 + k * 12; a.ell(x, y, 5, 5, [0xf05a5a, 0xc8303a, 0x8a1a24]); a.px(x, y, 0x5a0a14); }
  }, 0);
  pixSprite(scene, 'dn_ctop', 16, 8, a => {                                     // the counter top: speckled formica, a chrome edge
    a.rect(0, 0, 15, 4, 0xf0e8d8); a.px(3, 1, 0xd8c8b0); a.px(9, 3, 0xd8c8b0); a.px(13, 1, 0xc8b8a0);
    a.rect(0, 5, 15, 7, CHROME[1]); a.rect(0, 5, 15, 5, CHROME[0]); a.rect(0, 7, 15, 7, CHROME[2]);
  }, 0);
  pixSprite(scene, 'dn_floor', 16, 8, a => { a.rect(0, 0, 7, 7, 0xe8e0d0); a.rect(8, 0, 15, 7, 0x3a3448); a.rect(0, 0, 15, 0, 0x1a1020); }, 0);
  // a porthole: stars and a little cheese moon outside
  pixSprite(scene, 'dn_port', 34, 34, a => {
    a.ell(17, 17, 16, 16, CHROME); a.ell(17, 17, 12, 12, 0x0a0c24);
    for (const [x, y] of [[10, 12], [22, 9], [14, 24], [25, 20], [8, 19], [19, 15]]) a.px(x, y, 0xffffff);
    a.ell(21, 21, 4, 4, [0xffe880, 0xf8c840, 0xb08020]); a.px(20, 20, 0xc08a20); a.px(23, 22, 0xc08a20);
    a.line([[9, 11], [12, 8]], 0x9aa8d8);
    for (let k = 0; k < 8; k++) { const ang = k / 8 * Math.PI * 2; a.px(Math.round(17 + Math.cos(ang) * 14), Math.round(17 + Math.sin(ang) * 14), 0x5a6274); }
  });
  // ---- a serving hatch: a chrome frame round a window onto space, a little ledge at the bottom
  pixSprite(scene, 'dn_hatchin', 46, 46, a => {
    a.rect(0, 0, 45, 45, 0x101438);
    for (let y = 0; y < 46; y += 2) for (let x = 0; x < 46; x++) if ((x * 7 + y * 13) % 97 === 0) a.px(x, y, 0xc8d0ff);
    a.ell(34, 12, 6, 6, [0x9ab4ff, 0x5a78d8, 0x2a3a88]); a.px(32, 10, 0xc8d8ff);   // a far blue planet
  }, 0);
  pixSprite(scene, 'dn_hatch', 54, 56, a => {
    a.rrect(0, 0, 53, 51, 5, CHROME); a.rect(4, 4, 49, 47, -1);
    for (let y = 4; y <= 47; y++) for (let x = 4; x <= 49; x++) a.px(x, y, -1);
    a.rect(0, 47, 53, 55, 0); a.rrect(0, 46, 53, 55, 2, CHROME); a.rect(2, 47, 51, 48, 0xffffff);   // the ledge
    for (const x of [8, 45]) a.ell(x, 51, 1, 1, [0xffffff, 0x9aa4b4, 0x5a6274]);
  });
  // ---- the stations
  pixSprite(scene, 'dn_bin', 20, 26, a => {                                    // a pedal bin
    a.rrect(2, 6, 17, 25, 2, CHROME); a.rrect(1, 2, 18, 7, 2, [0xff7a6a, 0xd83a3a, 0x8a1a1a]); a.rect(8, 0, 11, 2, 0x8a1a1a);
    for (const x of [6, 10, 14]) a.line([[x, 10], [x, 22]], CHROME[2]); a.rect(4, 24, 9, 25, 0x3a3448);
  });
  pixSprite(scene, 'dn_breadbin', 34, 26, a => {                               // a wooden bread bin, a loaf poking out
    a.rrect(0, 8, 33, 25, 3, WOOD); a.rect(2, 22, 31, 23, WOOD[2]);
    a.ell(15, 9, 11, 7, [0xf8d898, 0xe0a858, 0xa86a2c]); for (const x of [9, 14, 19]) a.line([[x, 5], [x + 2, 8]], 0xa86a2c);
    a.rrect(0, 8, 33, 13, 3, [0xe0aa6a, 0xb07a40, 0x6a4424]); a.rect(13, 15, 20, 16, 0xffe080);
  });
  pixSprite(scene, 'dn_grill', 74, 22, a => {                                  // the grill: two hot plates on a steel unit, knobs
    a.rrect(0, 6, 73, 21, 2, CHROME); a.rect(2, 4, 71, 7, 0x2a2630);
    for (const cx of [21, 52]) { a.ell(cx, 5, 13, 2, [0x5a4a4a, 0x3a3034, 0x1a1418]); }
    for (const x of [8, 30, 44, 66]) a.ell(x, 14, 3, 3, [0x5a5a6a, 0x2a2a34, 0x1a1a20]);
    a.rect(32, 11, 41, 17, 0x1a1418); a.ell(36, 14, 2, 2, [0xff9a5a, 0xff4a1a, 0xa01a0a]);   // the pilot light
  });
  pixSprite(scene, 'dn_glow', 28, 4, a => { a.ell(13, 1, 13, 1, [0xffd060, 0xff7a2a, 0xc0300a]); }, 0);
  pixSprite(scene, 'dn_grater', 30, 34, a => {                                 // a block of cheese and a box grater
    a.poly([[0, 33], [18, 33], [18, 20], [2, 24]], CHZ); a.poly([[2, 24], [18, 20], [16, 18], [6, 20]], 0xfff6c0);
    a.ell(7, 28, 2, 1, CHZ[2]); a.ell(13, 26, 1, 1, CHZ[2]);
    a.poly([[15, 33], [29, 33], [27, 6], [17, 6]], CHROME); a.rect(19, 2, 25, 5, CHROME[2]); a.rect(20, 0, 24, 2, 0x3a3448);
    for (let y = 10; y <= 30; y += 4) for (let x = 19; x <= 26; x += 3) a.px(x, y, 0x3a3448);
  });
  pixSprite(scene, 'dn_churn', 26, 38, a => {                                  // a milk churn with a tap
    a.rrect(3, 10, 22, 37, 3, CHROME); a.rrect(6, 4, 19, 11, 2, CHROME); a.rrect(5, 0, 20, 4, 1, CHROME);
    a.rect(3, 16, 22, 17, CHROME[2]); a.rect(3, 30, 22, 31, CHROME[2]);
    a.rrect(7, 20, 18, 27, 2, [0x8ac8ff, 0x3a8ad8, 0x1a4a8a]); a.ell(12, 23, 2, 2, 0xffffff);   // a blue cow-spot label
    a.rect(21, 25, 25, 27, 0x5a6274); a.rect(24, 25, 25, 30, 0x5a6274);
  });
  // ---- what Chris carries, and the order icons in the bubbles
  pixSprite(scene, 'dn_tray', 48, 26, a => {                                   // a little round tray, held like his gun (grip at 15/26)
    a.rect(0, 13, 14, 17, WOOD[1]); a.line([[1, 13], [13, 13]], WOOD[0]);
    a.ell(30, 16, 16, 3, CHROME); a.line([[15, 15], [45, 15]], 0xffffff);
  });
  pixSprite(scene, 'dn_cheesy', 30, 16, a => {                                 // a toastie smothered in grated cheese
    a.rrect(0, 4, 29, 9, 2, [0xffd870, 0xf0a838, 0xb86a1c]); a.rrect(0, 10, 29, 15, 2, [0xffd870, 0xf0a838, 0xb86a1c]); a.rect(1, 9, 28, 10, CHZ[1]);
    a.poly([[2, 5], [8, 1], [14, 3], [20, 0], [27, 4], [28, 6], [2, 6]], CHZ);
    for (const [x, y] of [[6, 3], [11, 2], [17, 2], [23, 3], [4, 8], [26, 8]]) a.px(x, y, CHZ[0]);
    a.rect(5, 6, 6, 8, CHZ[1]); a.rect(22, 6, 23, 9, CHZ[1]);
  });
  pixSprite(scene, 'dn_milk', 14, 20, a => {                                   // a glass of milk
    a.poly([[1, 0], [12, 0], [11, 19], [2, 19]], [0xe8f0ff, 0xc8d4ec, 0x9aa8c8]); a.poly([[2, 4], [11, 4], [10, 18], [3, 18]], MILK);
    a.line([[3, 5], [3, 16]], 0xffffff); a.rect(2, 3, 11, 4, 0xffffff);
  });
  // the bubble icons (small)
  pixSprite(scene, 'dn_i_toast', 18, 12, a => {
    a.rrect(0, 0, 17, 5, 2, [0xffd870, 0xf0a838, 0xb86a1c]); a.rrect(0, 6, 17, 11, 2, [0xffd870, 0xf0a838, 0xb86a1c]); a.rect(1, 5, 16, 6, CHZ[1]);
    for (const x of [3, 8, 13]) a.line([[x, 1], [x + 2, 4]], 0xb86a1c);
  });
  pixSprite(scene, 'dn_i_cheesy', 18, 14, a => {
    a.rrect(0, 3, 17, 7, 2, [0xffd870, 0xf0a838, 0xb86a1c]); a.rrect(0, 8, 17, 13, 2, [0xffd870, 0xf0a838, 0xb86a1c]);
    a.poly([[1, 4], [5, 0], [9, 2], [13, 0], [17, 3], [17, 5], [1, 5]], CHZ); a.px(5, 2, CHZ[0]); a.px(12, 2, CHZ[0]);
  });
  pixSprite(scene, 'dn_i_milk', 10, 14, a => { a.poly([[0, 0], [9, 0], [8, 13], [1, 13]], [0xe8f0ff, 0xc8d4ec, 0x9aa8c8]); a.poly([[1, 3], [8, 3], [7, 12], [2, 12]], MILK); a.line([[2, 4], [2, 11]], 0xffffff); });
  pixSprite(scene, 'dn_tick', 12, 10, a => { a.line([[1, 5], [4, 8], [10, 1]], 0x3ad84a, 2); });
  // speech bubbles: one item, two items
  for (const [key, w] of [['dn_bub1', 30], ['dn_bub2', 50]]) pixSprite(scene, key, w, 28, a => {
    a.rrect(0, 0, w - 1, 21, 5, 0xffffff); a.poly([[8, 20], [16, 20], [9, 27]], 0xffffff); a.line([[3, 19], [w - 4, 19]], 0xdce0ec);
  });
  // ---- the customers: a rat leaning on the ledge, four coats, four faces (ok, fed up, cross, happy)
  const FURS = [[0xb8b0c0, 0x8a8296, 0x5a5266], [0xd0a070, 0x9a6a40, 0x6a4424], [0xf4f0f8, 0xc8c0d0, 0x8a8296], [0x7a7488, 0x4e485c, 0x2a2638]];
  const SHIRTS = [[0x6aa8ff, 0x3a6ad8, 0x1a3a8a], [0xff7a6a, 0xd83a3a, 0x8a1a1a], [0x8ae07a, 0x4aa83a, 0x2a6a20], [0xd8a0ff, 0x9a5ad8, 0x5a2a8a]];
  const PINK = [0xffc0d0, 0xf090a8, 0xb05a70];
  for (let v = 0; v < 4; v++) for (let m = 0; m < 4; m++) pixSprite(scene, 'dn_rat' + v + m, 38, 36, a => {
    const F = FURS[v], S = SHIRTS[v];
    a.rrect(5, 24, 32, 35, 5, S); a.poly([[15, 24], [19, 29], [23, 24]], 0xffffff);          // a shirt with a collar
    if (v === 0) a.poly([[17, 26], [21, 26], [20, 28], [18, 28]], 0xd83a3a);                     // a bow tie
    a.ell(9, 6, 6, 6, F); a.ell(29, 6, 6, 6, F); a.ell(9, 6, 3, 3, PINK); a.ell(29, 6, 3, 3, PINK);   // ears
    a.ell(19, 15, 11, 10, F);                                                                   // head
    a.ell(19, 21, 6, 4, [0xffffff, F[0], F[1]]); a.ell(19, 18, 2, 1, PINK);                      // muzzle, nose
    for (const s of [-1, 1]) { a.line([[19 + s * 5, 20], [19 + s * 13, 18]], 0xe0e0f0); a.line([[19 + s * 5, 21], [19 + s * 13, 22]], 0xe0e0f0); }
    const ey = 12;
    if (m === 0) { for (const x of [14, 23]) { a.rect(x, ey, x + 1, ey + 2, INK); a.px(x, ey, 0xffffff); } a.line([[17, 24], [19, 25], [21, 24]], INK); }
    else if (m === 1) { for (const x of [13, 22]) { a.rect(x, ey + 1, x + 3, ey + 1, INK); a.rect(x + 1, ey + 2, x + 2, ey + 2, INK); } a.line([[17, 24], [21, 24]], INK); }
    else if (m === 2) { for (const [x, s] of [[13, 1], [22, -1]]) { a.line([[x, ey - 1 + (s < 0 ? 2 : 0)], [x + 3, ey - 1 + (s < 0 ? 0 : 2)]], INK); a.rect(x + 1, ey + 2, x + 2, ey + 3, INK); }
      a.line([[17, 25], [19, 24], [21, 25]], INK); a.ell(11, 18, 2, 1, 0xff6a6a); a.ell(27, 18, 2, 1, 0xff6a6a); }
    else { for (const x of [13, 22]) a.line([[x, ey + 2], [x + 1, ey], [x + 2, ey], [x + 3, ey + 2]], INK); a.ell(19, 25, 3, 2, 0x6a1a2a); a.rect(18, 23, 20, 23, 0xffffff); }
    a.ell(7, 34, 4, 2, F); a.ell(31, 34, 4, 2, F);                                               // paws on the ledge
  });
  pixSprite(scene, 'dn_hat0', 20, 16, a => { a.rect(4, 0, 15, 11, [0x4a4458, 0x2a2638, 0x1a1020][1]); a.rect(4, 0, 15, 1, 0x4a4458); a.rect(4, 8, 15, 10, 0xd83a3a); a.rect(0, 12, 19, 14, 0x2a2638); });   // a top hat
  pixSprite(scene, 'dn_hat1', 24, 10, a => { a.ell(11, 6, 10, 5, [0x6aa86a, 0x3a7a3a, 0x1a4a1a]); a.rect(1, 6, 22, 9, -1); a.rect(14, 6, 23, 8, 0x2a5a2a); a.px(11, 1, 0xffd23f); });   // a flat cap
  pixSprite(scene, 'dn_hat2', 22, 12, a => { a.ell(11, 10, 10, 3, [0xfff0a0, 0xf8c840, 0xc08a20]); a.ell(11, 6, 7, 6, [0xfff0a0, 0xf8c840, 0xc08a20]); a.rect(4, 6, 18, 11, -1); a.ell(11, 10, 10, 2, [0xfff0a0, 0xf8c840, 0xc08a20]); a.rect(5, 7, 17, 8, 0xd83a3a); });   // a straw boater
  pixSprite(scene, 'dn_arrow', 13, 11, a => { a.poly([[0, 0], [12, 0], [6, 9]], [0xfff6a0, 0xffd23f, 0xc08a10]); });
  pixSprite(scene, 'dn_star', 9, 9, a => { a.poly([[4, 0], [5, 3], [8, 3], [6, 5], [7, 8], [4, 6], [1, 8], [2, 5], [0, 3], [3, 3]], [0xfff6a0, 0xffd23f, 0xc08a10]); });
}

class DinerScene extends Phaser.Scene {
  constructor() { super('diner'); }

  create() {
    buildAllTextures(this); makeDinerArt(this);
    Sound.init(); Sound.music('bar');
    this.cameras.main.setBackgroundColor('#101428').fadeIn(300, 0, 0, 0);
    this.t = 0; this.done = false; this.leaving = false; this.goalHud = null;
    this.timeLeft = DINER.shift; this.served = 0; this.lost = 0; this.stars = 0; this.spawned = 0;
    this.intro = 2.2; this.nextRat = 0.4;
    this.hand = null; this.busy = 0; this.busyKind = null; this.goal = null; this.useOnArrive = false; this.serveT = 0; this.actWas = true;
    this.fx = [];
    this.P = { h: 0, floor: 0, vh: 0, vx: 0, thrusting: false, firing: 0, aimA: 0.1, power: 0, duck: false, facing: 1 };
    this.plates = [{ item: null, t: 0, dinged: false, smokeT: 0 }, { item: null, t: 0, dinged: false, smokeT: 0 }];
    this.rats = [null, null, null];
    this.prize = ZeroGScene.prototype.pickPrize.call(this);
    Bonus.begin(this, 'diner');
    this.f = (s, c) => ({ fontFamily: PIXEL, fontSize: s + 'px', color: c, stroke: '#1a1020', strokeThickness: 4 });
    this.build();
    this.keys = this.input.keyboard ? this.input.keyboard.addKeys({ left: 'LEFT', right: 'RIGHT', up: 'UP', a: 'A', d: 'D', w: 'W', z: 'Z', space: 'SPACE', enter: 'ENTER' }) : null;
    const padOff = Pad.on(b => {
      if (b === 'back') return this.leave();
      if (this.done) { if (this.t - this.doneT > 0.8) { if (b === 'x' || b === 'y') this.again(); else if (b === 'a' || b === 'b' || b === 'start') this.leave(); } return; }
      if (b === 'a' || b === 'x') this.useHere();
    });
    this.events.once('shutdown', padOff);
    if (this.input.keyboard) {
      this.input.keyboard.on('keydown-ESC', () => this.leave());
      this.input.keyboard.on('keydown', e => {
        if (this.done) { if (this.t - this.doneT < 0.8) return; if (e.key === 'r' || e.key === 'R') this.again(); else if (e.key === 'Enter') this.leave(); return; }
        if (e.key === ' ' || e.key === 'z' || e.key === 'Z' || e.key === 'ArrowUp' || e.key === 'w' || e.key === 'W' || e.key === 'Enter') this.useHere();
      });
    }
    // tap a station or a hatch: Chris walks there and uses it
    this.input.on('pointerdown', p => {
      if (this.done || this.intro > 0.3 || p.y < 34 || (p.x < 90 && p.y < 44)) return;
      const ax = p.x / this.z, s = this.spotAt(ax);
      if (s) { this.goal = s; this.useOnArrive = true; }
    });
    this.scale.on('resize', this.rebuild, this);
    this.events.once('shutdown', () => this.scale.off('resize', this.rebuild, this));
  }
  rebuild() { if (!this.done) this.scene.restart(); }

  // ---- the room, laid out to the screen: kitchen on the left, three hatches on the right
  build() {
    const W = this.scale.width, H = this.scale.height, { RH, TOP, FL, HY } = DINER;
    const z = this.z = Math.min(H / RH, W / 430), RW = this.RW = W / z, oy = this.oy = (H - RH * z) / 2;
    const A = (x, y) => [Math.round(x * z), Math.round(oy + y * z)];
    this.A = A;
    // wall, a chrome rail, the check below it; the counter; the floor
    this.add.tileSprite(0, 0, W, oy + 120 * z, 'dn_wall').setOrigin(0).setTileScale(z).setDepth(-1);
    this.add.tileSprite(0, oy + 120 * z, W, (TOP - 120) * z, 'dn_check').setOrigin(0).setTileScale(z).setDepth(-1);
    this.add.tileSprite(0, oy + 117 * z, W, 6 * z, 'dn_rail').setOrigin(0).setTileScale(z).setDepth(-0.9);
    this.add.tileSprite(0, oy + (TOP + 6) * z, W, (FL - TOP - 6) * z, 'dn_cfront').setOrigin(0).setTileScale(z).setDepth(2);
    this.add.tileSprite(0, oy + TOP * z, W, 8 * z, 'dn_ctop').setOrigin(0).setTileScale(z).setDepth(2.01);
    this.add.tileSprite(0, oy + FL * z, W, H - oy - FL * z + 2, 'dn_floor').setOrigin(0).setTileScale(z).setDepth(2);
    if (oy > 0) this.add.rectangle(0, 0, W, oy, 0x0a0c18).setOrigin(0).setDepth(1.99);
    // where everything goes
    const k0 = 14, k1 = RW * 0.56, span = k1 - k0;
    const S = this.spots = [
      { id: 'bin', x: k0 + span * 0.05 }, { id: 'bread', x: k0 + span * 0.2 },
      { id: 'plate', i: 0, x: k0 + span * 0.42 - 16 }, { id: 'plate', i: 1, x: k0 + span * 0.42 + 15 },
      { id: 'grater', x: k0 + span * 0.68 }, { id: 'milk', x: k0 + span * 0.88 }];
    const h0 = k1 + 30, h1 = RW - 34;
    for (let i = 0; i < 3; i++) S.push({ id: 'hatch', i, x: h0 + (h1 - h0) * i / 2 });
    for (const s of S) s.x = Math.round(s.x);
    this.minX = S[0].x; this.maxX = S[S.length - 1].x;
    this.cx = this.spots[1].x + 12;
    const sp = id => S.find(s => s.id === id);
    // the kitchen wall: two portholes, a rail of utensils, a neon sign
    for (const fx of [0.3, 0.55]) this.add.image(...A(k0 + span * fx, 52), 'dn_port').setScale(z).setDepth(-0.8);
    const hang = ['ck_ladle', 'ck_whisk', 'ck_spat', 'ck_garlic', 'ck_pot'];
    this.add.tileSprite(...A(k0 + span * 0.62, 78), span * 0.36 * z, 3 * z, 'dn_rail').setOrigin(0, 0.5).setTileScale(z * 0.5).setDepth(-0.7);
    hang.forEach((k, i) => this.add.image(...A(k0 + span * (0.66 + i * 0.075), 78), k).setOrigin(0.5, 0).setScale(z).setDepth(-0.69));
    this.sign = this.add.text(...A(k0 + span * 0.8, 30), 'RAT DINER', { fontFamily: PIXEL, fontSize: Math.round(7 * z) + 'px', color: '#ff6ad0', stroke: '#3a0a30', strokeThickness: Math.round(2 * z) }).setOrigin(0.5).setDepth(-0.6);
    // the stations on the counter
    this.add.image(...A(sp('bin').x, TOP + 2), 'dn_bin').setOrigin(0.5, 1).setScale(z).setDepth(2.1);
    this.add.image(...A(sp('bread').x, TOP + 1), 'dn_breadbin').setOrigin(0.5, 1).setScale(z).setDepth(2.1);
    const gx = (S[2].x + S[3].x) / 2;
    this.add.image(...A(gx, TOP + 1), 'dn_grill').setOrigin(0.5, 1).setScale(z).setDepth(2.1);
    this.plateGlow = [S[2], S[3]].map(s => this.add.image(...A(s.x, TOP - 19), 'dn_glow').setOrigin(0.5, 0).setScale(z).setDepth(2.11).setBlendMode(Phaser.BlendModes.ADD).setAlpha(0.7));
    this.plateIm = [S[2], S[3]].map(s => this.add.image(...A(s.x, TOP - 15), 'ck_toast0').setOrigin(0.5, 1).setScale(z).setDepth(2.15).setVisible(false));
    this.add.image(...A(sp('grater').x, TOP + 1), 'dn_grater').setOrigin(0.5, 1).setScale(z).setDepth(2.1);
    this.add.image(...A(sp('milk').x, TOP + 1), 'dn_churn').setOrigin(0.5, 1).setScale(z).setDepth(2.1);
    // the hatches: a window onto space behind, the rat (masked to the window), the chrome frame, the order bubble
    this.hatches = S.filter(s => s.id === 'hatch').map(s => {
      const [hx, hy] = A(s.x, HY);
      this.add.image(hx, hy, 'dn_hatchin').setOrigin(0.5, 1).setScale(z).setDepth(-0.5);
      const mg = this.make.graphics({ add: false }); mg.fillStyle(0xffffff).fillRect(hx - 23 * z, hy - 46 * z, 46 * z, 46 * z);
      const mask = mg.createGeometryMask();
      const rat = this.add.image(hx, hy + 40 * z, 'dn_rat00').setOrigin(0.5, 1).setScale(z).setDepth(-0.4).setMask(mask);
      const hat = this.add.image(hx, hy, 'dn_hat0').setOrigin(0.5, 1).setScale(z).setDepth(-0.39).setMask(mask).setVisible(false);
      this.add.image(hx, hy + 9 * z, 'dn_hatch').setOrigin(0.5, 1).setScale(z).setDepth(-0.3);
      const bub = this.add.container(hx - 4 * z, hy - 52 * z).setDepth(4).setVisible(false);
      return { s, hx, hy, rat, hat, bub, bar: this.add.graphics().setDepth(4.1) };
    });
    // Chris, in his apron, with a tray
    this.rig = new ChrisRig(this); this.rig.root.setDepth(1); this.rig.setChef(true);
    this.rig.setWeapon({ gunTex: 'dn_tray', tipTex: 'ck_none' }); this.rig.gun.setScale(1);
    this.held = this.add.image(0, 0, 'ck_bread').setOrigin(0.5, 1).setScale(z).setDepth(1.5).setVisible(false);
    this.fxG = this.add.graphics().setDepth(3);
    this.ringG = this.add.graphics().setDepth(3.1);
    this.arrow = this.add.image(0, 0, 'dn_arrow').setOrigin(0.5, 1).setScale(z).setDepth(5).setVisible(false);
    // HUD
    const f = this.f;
    this.timeTxt = this.add.text(W / 2, 8, '', f(16, '#ffd23f')).setOrigin(0.5, 0).setDepth(20);
    this.gotTxt = this.add.text(W / 2, 30, '', f(9, '#ffffff')).setOrigin(0.5, 0).setDepth(20);
    this.msg = this.add.text(W / 2, H * 0.36, 'RAT DINER RUSH!\nSERVE ' + DINER.need + ' HUNGRY RATS\nBEFORE CLOSING TIME', Object.assign(f(12, '#ffcf9a'), { align: 'center', lineSpacing: 8 })).setOrigin(0.5).setDepth(21);
    Bonus.tag(this);
    this.tweens.add({ targets: this.msg, alpha: 0, delay: 2600, duration: 500 });
    this.exitBtn = this.add.text(10, 10, '< MAP', Object.assign(f(10, '#ffffff'), { backgroundColor: '#3a1a1a', padding: { x: 8, y: 7 } })).setDepth(25).setInteractive({ useHandCursor: true });
    this.exitBtn.on('pointerdown', () => this.leave());
  }

  spotAt(ax) { let best = null, bd = 1e9; for (const s of this.spots) { const d = Math.abs(s.x - ax); if (d < bd) { bd = d; best = s; } } return bd < 40 ? best : null; }
  nearSpot() { let best = null, bd = 1e9; for (const s of this.spots) { const d = Math.abs(s.x - this.cx); if (d < bd) { bd = d; best = s; } } return bd <= 16 ? best : null; }
  useHere() { if (this.done || this.intro > 0) return; const s = this.nearSpot(); if (s) { if (this.busy > 0) { this.goal = s; this.useOnArrive = true; } else this.use(s); } }

  // ---- doing a thing at a station
  use(s) {
    if (this.busy > 0) return;
    const h = this.hand, at = (x, y) => [x * this.z, this.oy + y * this.z], top = DINER.TOP;
    const say = (txt, col) => this.pop(...at(s.x, top - 46), txt, col || '#ffffff');
    if (s.id === 'bin') {
      if (!h) return say('EMPTY HANDS');
      this.hand = null; Sound.sfx('clunk'); this.puff(...at(s.x, top - 22), 8, 0xc8c0d0, 70, 0.5, 2); say('BINNED', '#c8c0d0');
    } else if (s.id === 'bread') {
      if (h) return say('HANDS FULL', '#ffb07a');
      this.hand = 'bread'; Sound.sfx('pickup');
    } else if (s.id === 'plate') {
      const pl = this.plates[s.i];
      if (!pl.item) {
        if (h !== 'bread') return say(h ? 'BREAD GOES HERE' : 'BREAD FIRST', '#ffb07a');
        pl.item = 'toast'; pl.t = 0; pl.dinged = false; this.hand = null; Sound.sfx('hiss'); this.puff(...at(s.x, top - 18), 10, 0xffffff, 60, 0.6, 2);
      } else {
        if (h) return say('HANDS FULL', '#ffb07a');
        if (pl.t < DINER.cook[0]) return say('NOT YET!', '#ffe0a0');
        if (pl.t >= DINER.cook[1]) { pl.item = null; Sound.sfx('squish'); this.puff(...at(s.x, top - 18), 14, 0x3a3440, 80, 0.8, 3); return say('BURNT! BINNED', '#ff7a5a'); }
        pl.item = null; this.hand = 'toast'; Sound.sfx('pickup');
      }
    } else if (s.id === 'grater') {
      if (h !== 'toast') return say(h === 'cheesy' ? 'CHEESY ENOUGH!' : 'TOASTIE FIRST', '#ffb07a');
      this.busy = DINER.grateT; this.busyKind = 'grate'; Sound.sfx('swish');
    } else if (s.id === 'milk') {
      if (h) return say('HANDS FULL', '#ffb07a');
      this.busy = DINER.milkT; this.busyKind = 'milk'; Sound.sfx('fan');
    } else if (s.id === 'hatch') {
      const r = this.rats[s.i];
      if (!r || r.st !== 'wait') return;
      if (!h) return say('WANTS ' + r.want.filter((w, i) => !r.got[i]).map(w => DINER_ITEMS[w]).join(' + '), '#ffe0a0');
      const i = r.want.findIndex((w, k) => w === h && !r.got[k]);
      if (i < 0) { r.pat -= 2; Sound.sfx('sour'); this.cameras.main.shake(80, 0.003); return say(h === 'bread' ? 'IT\'S NOT COOKED!' : 'WRONG ORDER!', '#ff7a5a'); }
      r.got[i] = true; this.hand = null; this.serveT = 0.35; Sound.sfx('coin');
      if (r.got.every(Boolean)) this.fed(s.i);
    }
  }
  // a rat gets everything it ordered: a grin, stars for how quick, off it goes
  fed(i) {
    const r = this.rats[i], H = this.hatches[i], frac = Math.max(0, r.pat / r.max), st = frac > 0.6 ? 3 : frac > 0.3 ? 2 : 1;
    r.st = 'happy'; r.t = 0; this.served++; this.stars += st;
    Sound.sfx(st === 3 ? 'power' : 'pickup');
    for (let k = 0; k < st; k++) {
      const im = this.add.image(H.hx + (k - (st - 1) / 2) * 12 * this.z, H.hy - 30 * this.z, 'dn_star').setScale(this.z).setDepth(6);
      this.tweens.add({ targets: im, y: im.y - 26 * this.z, alpha: 0, delay: 200 + k * 90, duration: 900, onComplete: () => im.destroy() });
    }
    this.pop(H.hx, H.hy - 58 * this.z, st === 3 ? 'SUPERB!' : st === 2 ? 'TASTY!' : 'ABOUT TIME', st === 3 ? '#7dff8a' : '#ffffff');
    if (this.served >= DINER.need) this.time.delayedCall(700, () => this.finish(true));
  }

  // ---- a new rat at an empty hatch
  newRat() {
    const free = [0, 1, 2].filter(i => !this.rats[i]); if (!free.length) return;
    const i = free[Math.floor(Math.random() * free.length)], n = this.spawned++, H = this.hatches[i];
    const pick = a => a[Math.floor(Math.random() * a.length)];
    let want;
    if (n < 2) want = [pick(['toast', 'milk'])];
    else if (n < 5) want = [pick(['toast', 'milk', 'cheesy', 'cheesy'])];
    else want = Math.random() < 0.45 ? pick([['toast', 'milk'], ['cheesy', 'milk'], ['toast', 'cheesy']]) : [pick(['toast', 'milk', 'cheesy'])];
    const k = Math.min(1, n / 12), max = DINER.patience[0] + (DINER.patience[1] - DINER.patience[0]) * k + 7 * (want.length - 1);
    const v = Math.floor(Math.random() * 4), hat = Math.random() < 0.6 ? Math.floor(Math.random() * 3) : -1;
    this.rats[i] = { want, got: want.map(() => false), pat: max, max, st: 'in', t: 0, v, hat };
    H.rat.setTexture('dn_rat' + v + '0');
    H.hat.setVisible(hat >= 0); if (hat >= 0) H.hat.setTexture('dn_hat' + hat);
    // the bubble: one or two icons
    H.bub.removeAll(true);
    const z = this.z, w = want.length > 1 ? 50 : 30;
    H.bub.add(this.add.image(0, 0, want.length > 1 ? 'dn_bub2' : 'dn_bub1').setOrigin(0.5, 1).setScale(z));
    H.icons = want.map((it, j) => {
      const x = (want.length > 1 ? (j ? 11 : -11) : 0) * z + (w / 2 - w / 2) * z;
      const ic = this.add.image(x + (want.length > 1 ? 0 : 0), -17 * z, 'dn_i_' + it).setOrigin(0.5).setScale(z);
      const tk = this.add.image(x, -17 * z, 'dn_tick').setOrigin(0.5).setScale(z).setVisible(false);
      H.bub.add([ic, tk]); return { ic, tk };
    });
    H.bub.setPosition(H.hx + (w / 2 - 12) * z, H.hy - 50 * z);
    H.bub.setVisible(true).setScale(0.2); this.tweens.add({ targets: H.bub, scale: 1, duration: 260, ease: 'Back.out' });
    Sound.sfx('ding');
  }

  // what to do next (shown with a bouncing arrow while you learn the ropes)
  hint() {
    const S = this.spots, sp = id => S.find(s => s.id === id), h = this.hand, waiting = this.rats.map((r, i) => r && r.st === 'wait' ? i : -1).filter(i => i >= 0);
    const wants = it => waiting.find(i => this.rats[i].want.some((w, k) => w === it && !this.rats[i].got[k]));
    if (h === 'bread') { const p = this.plates.findIndex(q => !q.item); return p >= 0 ? S[2 + p] : null; }
    if (h === 'toast') { const i = wants('toast'); if (i !== undefined) return S[6 + i]; return wants('cheesy') !== undefined ? sp('grater') : sp('bin'); }
    if (h === 'cheesy' || h === 'milk') { const i = wants(h); return i !== undefined ? S[6 + i] : sp('bin'); }
    const ready = this.plates.findIndex(q => q.item && q.t >= DINER.cook[0]);
    if (ready >= 0 && (wants('toast') !== undefined || wants('cheesy') !== undefined)) return S[2 + ready];
    if (wants('milk') !== undefined) return sp('milk');
    const toastNeed = waiting.reduce((n, i) => n + this.rats[i].want.filter((w, k) => (w === 'toast' || w === 'cheesy') && !this.rats[i].got[k]).length, 0);
    if (toastNeed > this.plates.filter(q => q.item).length && this.plates.some(q => !q.item)) return sp('bread');
    return null;
  }

  update(time, dms) {
    const dt = Math.min(0.05, dms / 1000); this.t += dt;
    const z = this.z, { TOP, HY } = DINER, P = this.P, k = this.keys;
    // ---- the clock and the queue
    if (this.intro > 0) this.intro -= dt;
    else if (!this.done) {
      this.timeLeft -= dt;
      if (this.timeLeft <= 0) { this.timeLeft = 0; this.finish(false); }
      this.nextRat -= dt;
      if (this.nextRat <= 0 && this.timeLeft > 6) {
        this.newRat();
        const u = Math.min(1, (DINER.shift - this.timeLeft) / DINER.shift), g0 = DINER.gap[0], g1 = DINER.gap[1];
        this.nextRat = (g0[0] + (g1[0] - g0[0]) * u) + Math.random() * ((g0[1] + (g1[1] - g0[1]) * u) - (g0[0] + (g1[0] - g0[0]) * u));
        if (this.rats.every(Boolean)) this.nextRat = Math.max(this.nextRat, 1.2);
      }
    }
    // ---- walking: keys / pad, or towards the spot that was tapped
    let ax = 0;
    if (!this.done && this.intro <= 0 && this.busy <= 0) {
      if (k) ax += (k.right.isDown || k.d.isDown ? 1 : 0) - (k.left.isDown || k.a.isDown ? 1 : 0);
      if (Pad.state.connected) { if (Pad.state.left || Pad.state.lx < -0.3) ax = -1; if (Pad.state.right || Pad.state.lx > 0.3) ax = 1; }
      if (ax) this.goal = null;
      else if (this.goal) {
        const dx = this.goal.x - this.cx;
        if (Math.abs(dx) < 2) { this.cx = this.goal.x; const g = this.goal; this.goal = null; if (this.useOnArrive) { this.useOnArrive = false; this.use(g); } }
        else ax = Math.sign(dx) * Math.min(1, Math.abs(dx) / 10);
      }
    }
    const vx = ax * DINER.speed;
    P.vx += (vx - P.vx) * Math.min(1, dt * 16);
    this.cx = Math.max(this.minX, Math.min(this.maxX, this.cx + P.vx * dt));
    if (Math.abs(P.vx) > 15) P.facing = P.vx > 0 ? 1 : -1;
    // ---- busy: grating cheese, pouring milk
    if (this.busy > 0) {
      this.busy -= dt;
      if (Math.floor(this.t * 14) % 2 === 0) { const s = this.spots.find(q => q.id === (this.busyKind === 'grate' ? 'grater' : 'milk')); this.puff(s.x * z + (this.busyKind === 'milk' ? 10 * z : 0), this.oy + (TOP - (this.busyKind === 'grate' ? 26 : 12)) * z, 1, this.busyKind === 'grate' ? 0xffd23f : 0xffffff, 40, 0.4, 2); }
      if (this.busy <= 0) { this.hand = this.busyKind === 'grate' ? 'cheesy' : 'milk'; Sound.sfx('pickup'); this.busyKind = null; if (this.goal && this.useOnArrive && Math.abs(this.goal.x - this.cx) < 2) { const g = this.goal; this.goal = null; this.useOnArrive = false; this.use(g); } }
    }
    // ---- Chris
    this.serveT = Math.max(0, this.serveT - dt);
    const aim = this.serveT > 0 ? -0.9 : this.busy > 0 ? 0.35 + 0.25 * Math.sin(this.t * 30) : 0.1;
    P.aimA += (aim - P.aimA) * Math.min(1, dt * 16);
    this.rig.update(P, dt, Math.round(this.cx * z), Math.round(this.oy + (TOP + 8) * z), z * 0.68, 1, 0);
    { const g = this.rig.gun, m = g.getWorldTransformMatrix(), p = m.transformPoint(31 - g.displayOriginX, 14 - g.displayOriginY);
      const tex = { bread: 'ck_bread', toast: 'ck_toast1', cheesy: 'dn_cheesy', milk: 'dn_milk' }[this.hand];
      this.held.setVisible(!!tex); if (tex) this.held.setTexture(tex).setPosition(Math.round(p.x), Math.round(p.y + z)); }
    // ---- the grill
    const rg = this.ringG; rg.clear();
    this.plates.forEach((pl, i) => {
      const im = this.plateIm[i], s = this.spots[2 + i], sx = s.x * z, sy = this.oy + (TOP - 15) * z;
      this.plateGlow[i].setAlpha(0.55 + 0.2 * Math.sin(this.t * 3 + i));
      if (!pl.item) { im.setVisible(false); return; }
      if (!this.done) pl.t += dt;
      const c0 = DINER.cook[0], c1 = DINER.cook[1];
      im.setVisible(true).setTexture(pl.t < c0 * 0.6 ? 'ck_toast0' : pl.t < c0 ? 'ck_toast0' : pl.t < c1 - 1.3 ? 'ck_toast1' : pl.t < c1 ? 'ck_toast2' : 'ck_toast3');
      if (pl.t >= c0 && !pl.dinged) { pl.dinged = true; Sound.sfx('chime'); this.puff(sx, sy - 6 * z, 8, 0xffe060, 60, 0.4, 2); }
      if (pl.t >= c1 && !pl.burnt) { pl.burnt = true; Sound.sfx('hiss'); }
      if (pl.t < c1) pl.burnt = false;
      // the doneness ring over the plate
      const cx = sx, cy = sy - 24 * z, r = 5 * z, u = Math.min(1, pl.t / c0);
      rg.fillStyle(0x1a1020, 0.8).fillCircle(cx, cy, r + z * 1.5);
      if (pl.t < c0) { rg.fillStyle(0xf8e8b8, 1).slice(cx, cy, r, -Math.PI / 2, -Math.PI / 2 + u * Math.PI * 2, false).fillPath(); }
      else if (pl.t < c1) { const warn = pl.t > c1 - 1.3 && Math.floor(this.t * 8) % 2; rg.fillStyle(warn ? 0xff7a2a : 0xffd23f, 1).fillCircle(cx, cy, r); }
      else rg.fillStyle(0x3a3440, 1).fillCircle(cx, cy, r);
      pl.smokeT -= dt;
      if (pl.smokeT <= 0) { pl.smokeT = pl.t >= c1 ? 0.08 : 0.35; this.puff(sx + (Math.random() - 0.5) * 16 * z, sy - 8 * z, 1, pl.t >= c1 ? 0x3a3440 : 0xffffff, 30, pl.t >= c1 ? 1 : 0.6, pl.t >= c1 ? 3 : 1.5, true); }
    });
    // ---- the rats
    this.rats.forEach((r, i) => {
      const H = this.hatches[i]; H.bar.clear();
      if (!r) { H.rat.y = H.hy + 40 * z; H.hat.setVisible(false); return; }
      r.t += dt;
      let off = 0;
      if (r.st === 'in') { off = 40 * (1 - Math.min(1, r.t / 0.35)); if (r.t >= 0.35) { r.st = 'wait'; r.t = 0; } }
      else if (r.st === 'wait') {
        if (!this.done && this.intro <= 0) r.pat -= dt;
        const f = r.pat / r.max;
        H.rat.setTexture('dn_rat' + r.v + (f > 0.55 ? 0 : f > 0.25 ? 1 : 2));
        if (f < 0.25) off = (Math.floor(this.t * 20) % 2) * 1;
        // the patience bar under the bubble
        const bw = 26 * z, bx = H.hx - bw / 2, by = H.hy + 12 * z;
        H.bar.fillStyle(0x1a1020, 0.85).fillRect(bx - z, by - z, bw + 2 * z, 4 * z);
        H.bar.fillStyle(f > 0.55 ? 0x7dff8a : f > 0.25 ? 0xffd23f : 0xff5a3a, 1).fillRect(bx, by, Math.max(0, bw * f), 2 * z);
        H.icons.forEach((q, j) => { q.tk.setVisible(r.got[j]); q.ic.setAlpha(r.got[j] ? 0.45 : 1); });
        if (r.pat <= 0) { r.st = 'cross'; r.t = 0; this.lost++; H.bub.setVisible(false); Sound.sfx('sour'); this.pop(H.hx, H.hy - 58 * z, 'HMPH!', '#ff7a5a'); this.cameras.main.shake(100, 0.004); }
      } else if (r.st === 'happy') {
        H.rat.setTexture('dn_rat' + r.v + 3); H.bub.setVisible(false);
        off = r.t < 0.9 ? -Math.abs(Math.sin(r.t * 12)) * 3 : 46 * Math.min(1, (r.t - 0.9) / 0.35);
        if (r.t > 1.3) this.rats[i] = null;
      } else if (r.st === 'cross') {
        H.rat.setTexture('dn_rat' + r.v + 2);
        off = r.t < 0.4 ? (Math.floor(r.t * 30) % 2 ? 1 : -1) * 0 : 46 * Math.min(1, (r.t - 0.4) / 0.3);
        H.rat.x = H.hx + (r.t < 0.4 ? (Math.floor(r.t * 30) % 2 ? 1 : -1) * z : 0);
        if (r.t > 0.75) { this.rats[i] = null; H.rat.x = H.hx; }
      }
      H.rat.y = Math.round(H.hy + (off + 1) * z);
      if (r.hat >= 0) H.hat.setPosition(H.rat.x, Math.round(H.rat.y - 31 * z + (r.hat === 1 ? 3 * z : 0))).setVisible(true);
    });
    // ---- the helping arrow
    const hs = this.served < DINER.helpUntil && !this.done && this.intro <= 0 ? this.hint() : null;
    this.arrow.setVisible(!!hs);
    if (hs) { const yy = hs.id === 'hatch' ? HY - 60 : TOP - 40; this.arrow.setPosition(Math.round(hs.x * z), Math.round(this.oy + (yy + Math.sin(this.t * 7) * 3) * z)); }
    // ---- particles
    const g = this.fxG; g.clear();
    for (let i = this.fx.length - 1; i >= 0; i--) {
      const p = this.fx[i]; p.life -= dt; if (p.life <= 0) { this.fx.splice(i, 1); continue; }
      p.x += p.vx * dt; p.y += p.vy * dt; if (p.rise) p.vy -= 20 * dt; else p.vy += 160 * dt;
      const s = Math.max(1, Math.round(p.size * z * (p.rise ? 1 + (1 - p.life / p.max) : p.life / p.max)));
      g.fillStyle(p.col, p.rise ? 0.6 * p.life / p.max : 1).fillRect(Math.round(p.x - s / 2), Math.round(p.y - s / 2), s, s);
    }
    // ---- HUD
    if (!this.done) {
      const sec = Math.ceil(this.timeLeft);
      this.timeTxt.setText(Math.floor(sec / 60) + ':' + String(sec % 60).padStart(2, '0')).setColor(this.timeLeft < 15 && Math.floor(this.t * 4) % 2 ? '#ff5a3a' : '#ffd23f');
      this.gotTxt.setText('SERVED ' + this.served + ' / ' + DINER.need);
      (this.goalHud || (this.goalHud = new GoalHud(this))).update([
        { label: 'SERVE ' + DINER.need + ' RATS', frac: this.served / DINER.need, right: this.served + '/' + DINER.need, done: this.served >= DINER.need },
        { label: 'BEFORE CLOSING', frac: this.timeLeft / DINER.shift, right: Math.ceil(this.timeLeft) + 's', hot: this.timeLeft < 15 }], 10, 46);
    }
  }

  puff(x, y, n, col, spd, life, size, rise) {
    for (let i = 0; i < n; i++) { const a = rise ? -Math.PI / 2 + (Math.random() - 0.5) * 0.8 : Math.random() * Math.PI * 2, s = spd * (0.4 + Math.random() * 0.6) * this.z / 2; this.fx.push({ x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s, life, max: life, col, size, rise }); }
  }
  pop(x, y, txt, col) {
    const t = this.add.text(Math.round(x), Math.round(y), txt, this.f(9, col)).setOrigin(0.5).setDepth(12);
    this.tweens.add({ targets: t, y: y - 30, alpha: 0, delay: 350, duration: 700, ease: 'Cubic.out', onComplete: () => t.destroy() });
  }

  finish(won) {
    if (this.done) return;
    this.done = true; this.doneT = this.t; this.arrow.setVisible(false);
    let body;
    if (won) {
      Sound.sfx('power'); Sound.music('win'); Sound.say('woohoo', { force: true });
      if (this.practice) body = 'PRACTICE SHIFT DONE!';
      else if (this.prize) { Progress.giveGun(this.prize.id); body = 'THE RATS LEFT A TIP!\n\nNEW GUN: ' + this.prize.name; }
      else if (Run.on) { Run.freePerk = 'gold'; body = 'BONUS CLEAR!\n\nA LEGENDARY PERK!'; }
      else { const lives = Math.min(CFG.maxLives, (this.registry.get('lives') || CFG.startLives) + 1); this.registry.set('lives', lives); body = 'FULL HOUSE!\n\n+1 LIFE'; }
      body += '\n\n' + this.stars + ' STARS   (' + Math.ceil(this.timeLeft) + 's TO SPARE)' + Bonus.win(this);
    } else { Sound.music('lose'); body = 'CLOSING TIME!\n\nSERVED ' + this.served + ' OF ' + DINER.need + (this.lost ? '   (' + this.lost + ' WALKED OUT)' : ''); }
    const W = this.scale.width, H = this.scale.height, D = 30;
    this.add.rectangle(0, 0, W, H, 0x000000, 0.55).setOrigin(0).setDepth(D);
    this.add.text(W / 2, H * 0.2, won ? 'BONUS CLEAR!' : 'TIME UP', { fontFamily: PIXEL, fontSize: '22px', color: '#ffd23f', stroke: '#1a1020', strokeThickness: 6 }).setOrigin(0.5).setDepth(D + 1);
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
