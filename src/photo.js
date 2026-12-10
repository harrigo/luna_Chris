// PHOTO FINISH (v3.271). Every level, the game quietly watches for your best kill - a multi-kill, a big combo, a
// mid-air splat, the boss going down - and the moment it happens it snaps a burst of photos of that spot of the
// screen (8 frames, 70 ms apart: half a second of the rat's funny death). When the level's cleared, a camera
// flash, a shutter clack, and the shot drops onto the screen as a polaroid, developing, playing that half second
// back in SLOW MOTION. Your best photo for each planet is kept (on the device, localStorage) and pinned up in the
// MOON BAR: on a string of pegs above the arcade, and in the scrapbook lying open on the counter.
//  - Photo:          the store (one photo per level: the frames as one WebP strip + the caption)
//  - PhotoMixin:     the level side (pfKill from reapEnemies, pfGrab after each render, pfShow from finishWin)
//  - ScrapbookMixin: the Moon Bar side (the photo line, the book on the counter, the open scrapbook)
const PF = { W: 240, H: 160, N: 8, GAP: 70, PLAY: 210 };   // a photo: size (screen px), frames, ms between frames, ms per frame played back (3x slower)

const Photo = {
  _cache: {},     // lv -> { stamp, frames: [canvas] }   (decoded once a session)
  _k(lv) { return 'lc_photo_' + lv; },
  ids() { try { return JSON.parse(localStorage.getItem('lc_photos') || '[]'); } catch (e) { return []; } },
  get(lv) { try { const s = localStorage.getItem(this._k(lv)); return s ? JSON.parse(s) : null; } catch (e) { return null; } },
  list() { return this.ids().map(lv => this.get(lv)).filter(r => r && r.strip).sort((a, b) => a.lv - b.lv); },
  // keep it if it's this planet's best (or its first); true if it went in the scrapbook
  save(rec, frames) {
    const old = this.get(rec.lv);
    if (old && old.d >= rec.d) return false;
    try {
      const n = frames.length, cv = document.createElement('canvas'); cv.width = PF.W * n; cv.height = PF.H;
      const g = cv.getContext('2d'); frames.forEach((f, i) => g.drawImage(f, i * PF.W, 0));
      let url = cv.toDataURL('image/webp', 0.85); if (url.indexOf('image/webp') < 0) url = cv.toDataURL('image/jpeg', 0.85);
      rec.n = n; rec.strip = url;
      localStorage.setItem(this._k(rec.lv), JSON.stringify(rec));
      const ids = this.ids(); if (ids.indexOf(rec.lv) < 0) { ids.push(rec.lv); localStorage.setItem('lc_photos', JSON.stringify(ids)); }
      this._cache[rec.lv] = { stamp: rec.date, frames };
      return true;
    } catch (e) { return false; }   // (out of room: the old photo stays)
  },
  // the frames of a saved photo, as canvases (cb once decoded)
  frames(rec, cb) {
    const c = this._cache[rec.lv]; if (c && c.stamp === rec.date) { cb(c.frames); return; }
    const im = new Image();
    im.onload = () => { const fr = []; for (let i = 0; i < rec.n; i++) { const cv = document.createElement('canvas'); cv.width = PF.W; cv.height = PF.H; const g = cv.getContext('2d'); g.imageSmoothingEnabled = false; g.drawImage(im, i * PF.W, 0, PF.W, PF.H, 0, 0, PF.W, PF.H); fr.push(cv); }
      this._cache[rec.lv] = { stamp: rec.date, frames: fr }; cb(fr); };
    im.onerror = () => cb(null);
    im.src = rec.strip;
  },
  // a Phaser texture per frame (made once)
  texKeys(scene, rec, frames, pre) {
    return frames.map((f, i) => { const k = (pre || 'pfx_') + rec.lv + '_' + rec.date + '_' + i; if (!scene.textures.exists(k)) scene.textures.addCanvas(k, f); return k; });
  },
  dateText(ms) { const d = new Date(ms); return d.getDate() + ' ' + ['JAN', 'FEB', 'MAR', 'APR', 'MAY', 'JUN', 'JUL', 'AUG', 'SEP', 'OCT', 'NOV', 'DEC'][d.getMonth()] + ' ' + d.getFullYear(); },
};

// the polaroid card: cream card, a black window for the photo, a strip of tape across the top
function makePhotoCard(scene) {
  if (scene.textures.exists('pf_card')) return;
  const w = PF.W + 16, h = PF.H + 44, t = scene.textures.createCanvas('pf_card', w, h + 4), c = t.getContext();
  c.fillStyle = 'rgba(0,0,0,0.45)'; c.fillRect(4, 4, w - 4, h);                         // its shadow
  c.fillStyle = '#d8d0bc'; c.fillRect(0, 0, w - 4, h - 4);
  c.fillStyle = '#f6f0e0'; c.fillRect(1, 1, w - 6, h - 6);
  c.fillStyle = '#ebe3cf'; for (let y = h - 34; y < h - 6; y += 4) c.fillRect(1, y, w - 6, 1);   // a faint grain on the chin
  c.fillStyle = '#1a1020'; c.fillRect(7, 7, PF.W + 2, PF.H + 2);
  c.fillStyle = 'rgba(255,226,120,0.7)'; c.fillRect(w / 2 - 30, -0, 56, 9); c.fillStyle = 'rgba(255,255,255,0.35)'; c.fillRect(w / 2 - 30, 0, 56, 2);
  t.refresh();
}

const PhotoMixin = {
  // from create: after every frame's drawn, pfGrab gets a look in
  pfStart() {
    this.pf = { best: null, cur: null, lastT: -9, pre: null, preNext: 0 };
    const gm = this.game, hk = () => this.pfGrab(); gm.events.on('postrender', hk); this.events.once('shutdown', () => gm.events.off('postrender', hk));
  },
  pfOff() { return this.training || this.camp || (typeof Run !== 'undefined' && Run.on) || !this.game.canvas; },
  pfBox(s) { const W = this.scale.width, H = this.scale.height;   // the box round a point (kept below the HUD along the top)
    return { x0: Math.round(Math.max(0, Math.min(W - PF.W, s.x - PF.W / 2))), y0: Math.round(Math.max(Math.min(H - PF.H, 86), Math.min(H - PF.H, s.y - PF.H * 0.6))) }; },
  pfCopy(x0, y0) {
    const src = this.game.canvas, kx = src.width / this.scale.width, ky = src.height / this.scale.height;
    const cv = document.createElement('canvas'); cv.width = PF.W; cv.height = PF.H; const g = cv.getContext('2d'); g.imageSmoothingEnabled = false;
    try { g.drawImage(src, x0 * kx, y0 * ky, PF.W * kx, PF.H * ky, 0, 0, PF.W, PF.H); } catch (err) { return null; }
    return cv;
  },
  // from reapEnemies: e just died for pts points. Is it the best kill yet? Then start a burst.
  pfKill(e, pts) {
    const F = this.pf; if (!F || this.pfOff()) return;
    const boss = e.type === 'boss', mk = (this.mk && Math.abs(this.mk.t - this.t) < 1e-6) ? this.mk.n : 1, air = this.pl.h > 40, combo = this.combo || 0;
    let d = pts * (1 + 0.7 * (mk - 1)) * (air ? 1.3 : 1) * (e.bikeKill ? 1.5 : 1);
    if (boss) d = (2000 + combo * 40) * (air ? 1.3 : 1);
    const cap = boss ? 'BOSS DOWN!' : mk >= 6 ? 'CHEESEPOCALYPSE!' : mk >= 2 ? ['DOUBLE', 'TRIPLE', 'QUAD', 'MEGA'][mk - 2] + ' KILL!' : e.bikeKill ? 'ROADKILL!' : combo >= 5 ? combo + ' COMBO!' : air ? 'MID-AIR SPLAT!' : 'GOTCHA!';
    if (boss && F.pre && performance.now() - F.pre.at < 250) {   // the boss: the last few frames before the blow were already taken (pfGrab)
      F.cur = { d, cap, x0: F.pre.x0, y0: F.pre.y0, frames: F.pre.frames.slice(), next: 0 }; F.pre = null; F.lastT = this.t; return; }
    if (F.cur && !boss) { if (d > F.cur.d) Object.assign(F.cur, { d, cap }); return; }     // a burst's running: a multi-kill just makes it a better photo
    if (F.best && d <= F.best.d * 1.15) return;
    if (!boss && this.t - F.lastT < 1.5) return;                                  // (not a burst every few kills)
    const s = this.screenPos(e.theta, e.h + (e.ch || 0)); if (!s.vis) return;
    if (this.scale.width < PF.W || this.scale.height < PF.H) return;
    F.lastT = this.t;
    F.cur = Object.assign({ d, cap, frames: [], next: 0 }, this.pfBox(s));
  },
  // straight after the frame is drawn, copy the box out of the game's canvas
  // (and while a boss is nearly beaten, it keeps the last 3 frames round it, so its photo has the killing blow in it)
  pfGrab() {
    const F = this.pf; if (!F || !this.sys.isActive()) return;
    const c = F.cur, now = performance.now();
    if (!c) {
      if (now < F.preNext) return; F.preNext = now + PF.GAP;
      const bo = this.pfOff() || this.state !== 'play' ? null : (this.enemies || []).find(e => e.type === 'boss' && e.hp > 0 && e.maxHp && e.hp <= e.maxHp * 0.25);
      const s = bo && this.screenPos(bo.theta, bo.h + (bo.ch || 0)); if (!s || !s.vis) { F.pre = null; return; }
      const bx = this.pfBox(s); if (!F.pre || Math.abs(F.pre.x0 - bx.x0) > 50 || Math.abs(F.pre.y0 - bx.y0) > 40) F.pre = Object.assign({ frames: [] }, bx);
      const cv = this.pfCopy(F.pre.x0, F.pre.y0); if (cv) { F.pre.frames.push(cv); if (F.pre.frames.length > 3) F.pre.frames.shift(); F.pre.at = now; }
      return;
    }
    if (now < c.next) return; c.next = now + PF.GAP;
    const cv = this.pfCopy(c.x0, c.y0); if (!cv) { F.cur = null; return; }
    c.frames.push(cv);
    if (c.frames.length >= PF.N) { F.cur = null; if (!F.best || c.d > F.best.d) F.best = c; }
  },
  // from finishWin: the flash, the shutter, and the polaroid drops in, developing, playing the shot in slow motion
  pfShow() {
    const F = this.pf; if (!F) return; let b = F.best; const c = F.cur;
    if (c && c.frames.length >= 3 && (!b || c.d > b.d)) b = c;
    F.cur = null; if (!b || !b.frames.length) return;
    const rec = { lv: this.levelId, name: this.def.short || String(this.def.name || '').toUpperCase(), cap: b.cap, d: Math.round(b.d), date: Date.now() };
    const saved = Photo.save(rec, b.frames);
    makePhotoCard(this);
    const keys = b.frames.map((f, i) => { const k = 'pf_now_' + i; if (this.textures.exists(k)) this.textures.remove(k); this.textures.addCanvas(k, f); return k; });
    const W = this.scale.width, H = this.scale.height, cw = PF.W + 16, ch = PF.H + 44;
    const x = Math.round(Math.max(cw / 2 + 8, Math.min(W * 0.17, W / 2 - 300 + cw / 2))), y = Math.round(Math.min(H - ch / 2 - 10, Math.max(ch / 2 + 90, H * 0.6)));
    const C = this.add.container(x, -ch).setDepth(33).setScrollFactor(0).setAngle(-18);
    const card = this.add.image(0, 0, 'pf_card').setOrigin(0.5, 0.5);
    const ox = -cw / 2 - 2, oy = -(ch + 4) / 2;
    const ph = this.add.image(ox + 8, oy + 8, keys[0]).setOrigin(0).setTint(0x2a2438);
    const cap = this.add.text(ox + cw / 2 - 2, oy + PF.H + 28, b.cap, { fontFamily: PIXEL, fontSize: '10px', color: '#3a2448' }).setOrigin(0.5);
    C.add([card, ph, cap]);
    if (saved) {   // a red star sticker: this one's going in the scrapbook
      const st = this.add.graphics(), sx = ox + cw - 14, sy = oy + 10;
      st.fillStyle(0x1a1020, 1).fillCircle(sx + 1, sy + 1, 17); st.fillStyle(0xff4a6a, 1).fillCircle(sx, sy, 16); st.fillStyle(0xff8a9a, 1).fillCircle(sx - 4, sy - 5, 5);
      C.add([st, this.add.text(sx, sy, 'NEW!', { fontFamily: PIXEL, fontSize: '7px', color: '#ffffff' }).setOrigin(0.5).setAngle(14)]);
    }
    this.pfCard = C;
    this.cameras.main.flash(140, 255, 255, 255); Sound.sfx('shutter');
    this.tweens.add({ targets: C, y, angle: -5, duration: 520, delay: 120, ease: 'Back.easeOut' });
    const dv = { k: 0 };   // develops: dark and blue to full colour
    this.tweens.add({ targets: dv, k: 1, duration: 1400, delay: 500, onUpdate: () => { const k = dv.k, ch3 = (a, b2) => Math.round(a + (b2 - a) * k); ph.setTint((ch3(0x2a, 255) << 16) | (ch3(0x24, 255) << 8) | ch3(0x38, 255)); } });
    let i = 0, hold = 0;   // the slow-motion loop: each frame 3x as long as it lasted, a pause on the last one
    this.time.addEvent({ delay: PF.PLAY, loop: true, callback: () => { if (!ph.scene) return; if (i === keys.length - 1 && hold++ < 3) return; hold = 0; i = (i + 1) % keys.length; ph.setTexture(keys[i]); } });
  },
};

// ---------------- the Moon Bar ----------------
const PF_LINE = { x0: 334, x1: 670, y: 31, max: 10 };   // the string of pegs above the arcade (art px)
const ScrapbookMixin = {
  sbArt() {
    const cv = (k, w, h, fn) => { if (this.textures.exists(k)) return; const t = this.textures.createCanvas(k, w, h), c = t.getContext(); fn((x, y, ww, hh, col) => { c.fillStyle = '#' + col.toString(16).padStart(6, '0'); c.fillRect(x, y, ww, hh); }); t.refresh(); };
    cv('br_book', 24, 8, (R) => {   // the scrapbook, lying open on the counter
      R(0, 3, 24, 5, 0x5a0e1a); R(1, 2, 11, 4, 0xf6f0e0); R(12, 2, 11, 4, 0xe8e0cc); R(11, 2, 2, 5, 0x8a6a5a);
      R(2, 1, 9, 2, 0xf6f0e0); R(13, 1, 9, 2, 0xe8e0cc); R(3, 2, 5, 2, 0x5ce1ff); R(15, 2, 5, 2, 0xffd23f); R(0, 7, 24, 1, 0x2a0610);
    });
    cv('br_peg', 3, 6, (R) => { R(0, 0, 3, 6, 0xc8902a); R(1, 0, 1, 6, 0x8a5a1a); R(0, 0, 3, 1, 0xffd890); });
    cv('br_pol', 30, 26, (R) => { R(1, 1, 29, 25, 0x1a1020); R(0, 0, 29, 25, 0xd8d0bc); R(1, 1, 27, 23, 0xf6f0e0); R(2, 2, 25, 17, 0x1a1020); });
  },
  // the photos on the line (called from build)
  sbBuild(z) {
    this.sbArt();
    const A = (x, y) => [x * z, y * z], L = PF_LINE;
    this.sbG = this.add.graphics().setDepth(1.4);
    this.add.image(...A(204, 124), 'br_book').setOrigin(0.5, 1).setScale(z).setDepth(1.65);
    this.sbPol = [];
    const recs = this.sbRecs = Photo.list().slice(-L.max), n = recs.length;
    const xs = this.sbXs = []; for (let i = 0; i < Math.max(n, 4); i++) xs.push(L.x0 + (L.x1 - L.x0) * (i + 1) / (Math.max(n, 4) + 1));
    recs.forEach((r, i) => {
      const C = this.add.container(xs[i] * z, (L.y + this.sbSag(xs[i])) * z).setDepth(1.45);
      C.add(this.add.image(0, -1 * z, 'br_pol').setOrigin(0.5, 0).setScale(z));
      C.add(this.add.image(0, -2 * z, 'br_peg').setOrigin(0.5, 0).setScale(z));
      C.ph0 = (i * 1.7) % 6.28; C.rec = r; this.sbPol.push(C);
      Photo.frames(r, (fr) => {   // a little print of the shot (finer than the room's pixels, like a real photo)
        if (!fr || !C.scene) return; const tk = 'pf_th_' + r.lv + '_' + r.date + '_' + Math.round(z * 10);
        if (!this.textures.exists(tk)) { const w = Math.round(25 * z), h = Math.round(17 * z), t = this.textures.createCanvas(tk, w, h), g = t.getContext(); g.imageSmoothingEnabled = true; g.imageSmoothingQuality = 'high'; g.drawImage(fr[Math.min(fr.length - 1, 2)], 0, 0, w, h); t.refresh(); }
        C.add(this.add.image(-12.5 * z + 0.5 * z, 2 * z - 1 * z, tk).setOrigin(0).setScale(1));
      });
    });
  },
  sbSag(x) { const L = PF_LINE, xs = this.sbXs || [], pts = [L.x0].concat(xs, [L.x1]);   // the string droops between pegs
    for (let i = 0; i < pts.length - 1; i++) if (x >= pts[i] && x <= pts[i + 1]) { const u = (x - pts[i]) / (pts[i + 1] - pts[i]); return Math.sin(u * Math.PI) * 4 + (i === 0 || i === pts.length - 2 ? 0 : 1.5); }
    return 0; },
  sbTick(t) {
    const g = this.sbG, z = this.z, L = PF_LINE; if (!g || !g.scene) return; g.clear();
    g.fillStyle(0x9aa4b8, 1).fillRect((L.x0 - 1) * z, (L.y - 1) * z, 2 * z, 2 * z).fillRect((L.x1 - 1) * z, (L.y - 1) * z, 2 * z, 2 * z);   // the nails
    for (let x = L.x0; x < L.x1; x += 1) g.fillStyle(0xe8dcc0, 0.85).fillRect(x * z, Math.round(L.y + this.sbSag(x)) * z, z, z * 0.7);
    for (const C of this.sbPol) C.setRotation(Math.sin(t * 1.1 + C.ph0) * 0.06);
    if (this.book) this.bookTick(t);
  },
  // tapped on the wall: which photo?
  sbHit(wx, wy) {
    if (!this.sbPol || !this.sbPol.length || wy > 64 || wy < 20) return -1;
    let bi = -1, bd = 16; this.sbPol.forEach((C, i) => { const d = Math.abs(C.x / this.z - wx); if (d < bd) { bd = d; bi = i; } }); return bi;
  },

  // ---- the open scrapbook: two pages a spread, each a photo (playing in slow motion) and its caption in ink
  openBook(i) {
    if (this.book) return; Sound.sfx('page');
    const recs = Photo.list(); this.book = { recs, sp: Math.max(0, Math.floor((i || 0) / 2)), items: [], t0: this.t, f: 0 };
    this.prompt.setVisible(false); this.bookDraw();
  },
  closeBook() { if (!this.book) return; Sound.sfx('page'); this.book.root.destroy(); this.book = null; },
  bookDraw() {
    const B = this.book, W = this.scale.width, H = this.scale.height;
    if (B.root) B.root.destroy();
    const pw = PF.W + 36, phh = PF.H + 80, bw = pw * 2 + 20, bh = phh + 16, x0 = Math.round((W - bw) / 2), y0 = Math.round((H - bh) / 2);
    B.box = { x0, y0, bw, bh };
    const R = B.root = this.add.container(0, 0).setDepth(8).setScrollFactor(0);
    const g = this.add.graphics(); R.add(g);
    g.fillStyle(0x0a0410, 0.78).fillRect(0, 0, W, H);
    g.fillStyle(0x1a0408, 1).fillRect(x0 + 4, y0 + 6, bw, bh);                              // shadow
    g.fillStyle(0x5a0e1a, 1).fillRect(x0, y0, bw, bh); g.fillStyle(0x7a1a2a, 1).fillRect(x0 + 2, y0 + 2, bw - 4, 2);   // the leather cover
    for (const [px, col] of [[x0 + 8, 0xf6f0e0], [x0 + 12 + pw, 0xf0e8d4]]) {                // the pages
      g.fillStyle(0xd8d0bc, 1).fillRect(px - 2, y0 + 6, pw + 2, phh + 4); g.fillStyle(col, 1).fillRect(px, y0 + 8, pw - 2, phh);
      for (let yy = y0 + 20; yy < y0 + phh; yy += 12) g.fillStyle(0xc8d8f0, 0.35).fillRect(px + 4, yy, pw - 10, 1);
    }
    g.fillStyle(0x3a0610, 1).fillRect(x0 + 8 + pw - 2, y0 + 4, 6, phh + 8);                   // the spine
    const txt = (x, y, s, size, col, o) => { const t = this.add.text(x, y, s, Object.assign({ fontFamily: PIXEL, fontSize: size + 'px', color: col }, o || {})).setOrigin(0.5); R.add(t); return t; };
    B.items = [];
    for (let k = 0; k < 2; k++) {
      const r = B.recs[B.sp * 2 + k], px = k ? x0 + 12 + pw : x0 + 8, cx = px + pw / 2 - 1;
      if (!r && B.recs.length) {   // an empty slot, waiting for the next planet's photo: a dashed outline
        const ix = Math.round(cx - PF.W / 2), iy = y0 + 18;
        for (let q = 0; q < PF.W; q += 8) g.fillStyle(0xc8b8d8, 1).fillRect(ix + q, iy, 4, 2).fillRect(ix + q, iy + PF.H - 2, 4, 2);
        for (let q = 0; q < PF.H; q += 8) g.fillStyle(0xc8b8d8, 1).fillRect(ix, iy + q, 2, 4).fillRect(ix + PF.W - 2, iy + q, 2, 4);
        txt(cx, iy + PF.H / 2, '?', 16, '#c8b8d8'); continue; }
      if (!r) { if (k === 0 || B.recs.length === 0) txt(cx, y0 + 8 + phh / 2, B.recs.length ? '' : 'NO PHOTOS YET\n\nCLEAR A PLANET\nAND SMILE!', 9, '#6a5a78', { align: 'center', lineSpacing: 6 }); continue; }
      const ix = Math.round(cx - PF.W / 2), iy = y0 + 18;
      g.fillStyle(0x1a1020, 0.25).fillRect(ix + 3, iy + 3, PF.W, PF.H);
      const im = this.add.image(ix, iy, '__WHITE').setOrigin(0).setDisplaySize(PF.W, PF.H).setTint(0x2a2438); R.add(im);
      for (const [cxx, cyy, sx, sy] of [[ix, iy, 1, 1], [ix + PF.W, iy, -1, 1], [ix, iy + PF.H, 1, -1], [ix + PF.W, iy + PF.H, -1, -1]])   // photo corners
        g.fillStyle(0x2a1a3a, 1).fillTriangle(cxx - sx * 3, cyy - sy * 3, cxx + sx * 14, cyy - sy * 3, cxx - sx * 3, cyy + sy * 14);
      txt(cx, iy + PF.H + 16, r.cap, 10, '#2a1a4a');
      txt(cx, iy + PF.H + 34, (r.name || 'LEVEL ' + r.lv) + '   ' + Photo.dateText(r.date), 7, '#7a5a8a');
      const it = { im, keys: null }; B.items.push(it);
      Photo.frames(r, (fr) => { if (!fr || !im.scene) return; it.keys = Photo.texKeys(this, r, fr); im.setTexture(it.keys[0]).setScale(1).clearTint(); });
    }
    const pages = Math.max(1, Math.ceil(B.recs.length / 2));
    const arrow = (x, dir, on) => { const a = this.add.graphics(); a.fillStyle(on ? 0xffd23f : 0x4a3a5a, 1).fillTriangle(x, H / 2, x - dir * 14, H / 2 - 14, x - dir * 14, H / 2 + 14); R.add(a); };
    arrow(Math.max(6, x0 - 10), -1, B.sp > 0); arrow(Math.min(W - 6, x0 + bw + 10), 1, B.sp < pages - 1);
    txt(x0 + bw / 2, y0 - 12, 'SCRAPBOOK  ' + (B.sp + 1) + '/' + pages, 8, '#ffd9f0', { stroke: '#1a1020', strokeThickness: 3 });
    const xb = this.add.text(x0 + bw - 4, y0 - 4, 'X', { fontFamily: PIXEL, fontSize: '11px', color: '#ffffff', backgroundColor: '#2a1a2a', padding: { x: 6, y: 5 } }).setOrigin(1, 1); R.add(xb);
    B.xBox = { x: x0 + bw - 4 - xb.width, y: y0 - 4 - xb.height, w: xb.width, h: xb.height };
  },
  bookTick(t) {
    const B = this.book, n = PF.N + 3, f = Math.floor((t - B.t0) * 1000 / PF.PLAY) % n;   // (the slow-motion loop, a pause on the last frame)
    for (const it of B.items) if (it.keys && it.im.scene) it.im.setTexture(it.keys[Math.min(it.keys.length - 1, f)]);
  },
  bookFlip(d) { const B = this.book, pages = Math.max(1, Math.ceil(B.recs.length / 2)), s = Math.max(0, Math.min(pages - 1, B.sp + d)); if (s === B.sp) return; B.sp = s; B.t0 = this.t; Sound.sfx('page'); this.bookDraw(); },
  bookTap(p) {
    const B = this.book, X = B.xBox, bx = B.box;
    if (p.x >= X.x && p.x <= X.x + X.w && p.y >= X.y && p.y <= X.y + X.h) { this.closeBook(); return; }
    if (p.y < bx.y0 - 24 || p.y > bx.y0 + bx.bh + 24) { this.closeBook(); return; }
    if (p.x < bx.x0 + bx.bw * 0.3) this.bookFlip(-1); else if (p.x > bx.x0 + bx.bw * 0.7) this.bookFlip(1);
  },
};
