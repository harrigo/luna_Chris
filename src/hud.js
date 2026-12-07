// =====================================================================================================================
//  hud.js - the level's HUD and on-screen text: layout, the overlay (CLEAR!/TOAST screens), banners, popups,
//  hearts, the rank letter, the buff and shield readouts, the boss card and warnings, the pause menu.
//  (Moved out of main.js in v3.228 - Level1 methods, mixed in straight after the class.)
// =====================================================================================================================
// FPS READOUT (hidden): add ?fps to the address once - it's remembered on that phone; ?fps=0 turns it off again.
// Shows frames per second over the last second and the slowest frame in it (a hitch shows up there).
const FPS_ON = (() => { try { const m = location.search.match(/[?&]fps(=0)?\b/); if (m) localStorage.setItem('lc_fps', m[1] ? '' : '1'); return !!localStorage.getItem('lc_fps'); } catch (e) { return /[?&]fps\b/.test(location.search); } })();
const HudMixin = {
  fpsTick(ms) {
    if (this.fpsS && !this.fpsS.txt.scene) this.fpsS = null;      // (a new level: the old text went with the old one)
    const F = this.fpsS || (this.fpsS = { n: 0, t: 0, worst: 0, txt: this.add.text(6, this.H - 14, '', { fontFamily: PIXEL, fontSize: '8px', color: '#7dff8a', stroke: '#1a1020', strokeThickness: 3 }).setDepth(40).setScrollFactor(0) });
    F.n++; F.t += ms; F.worst = Math.max(F.worst, ms);
    if (F.t >= 1000) { F.txt.setText(Math.round(F.n * 1000 / F.t) + ' FPS  WORST ' + Math.round(F.worst) + 'MS  ' + this.children.list.length + ' OBJ').setColor(F.n * 1000 / F.t < 50 ? '#ffd23f' : '#7dff8a'); F.n = 0; F.t = 0; F.worst = 0; }
    F.txt.setPosition(6, this.H - 14);
  },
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
      // (v3.241: drawn at one screen pixel per pixel, like everything else, instead of chunky 3x3 blocks)
      const SK = this.skyK = 1, sw = Math.ceil(W / SK), sh = Math.ceil(H / SK), arc = { cx: this.cx / SK, cy: (this.groundY + Rz) / SK, R: Rz / SK, g: this.groundY / SK };
      if (this.skyImg) this.skyImg.destroy();
      makeSkyDither(this, 'skyd' + (this.camp ? 77 : this.levelId), sw, sh, this.def.skyCols, this.def.skyClean, arc);
      this.skyImg = this.add.image(0, 0, 'skyd' + (this.camp ? 77 : this.levelId)).setOrigin(0).setScale(SK).setDepth(-1);
      if ((this.camp || this.def.dn) && this.dnSkies) this.dnSkies(sw, sh, arc);   // day and night
      this.skyG.clear();
    } else this.skyG.clear().fillGradientStyle(this.def.sky[0], this.def.sky[0], this.def.sky[1], this.def.sky[1], 1).fillRect(0, 0, W, H);

    // touch layout: floating MOVE stick (left side), floating AIM+FIRE stick (right side), JUMP button up the right edge
    this.btn = {
      move: { x: 92, y: H - 86, r: 52 },
      aim:  { x: W - 170, y: H - 86, r: 52 },
      bash: { x: W - 48, y: Math.max(H * 0.36, H - 215), r: 32 }      // up the right edge, clear of where the thumb lands to aim
    };
    if (!this.camp && !this.training) this.btn.slow = { x: W - 48, y: Math.min(H - 70, this.btn.bash.y + 72), r: 24 };   // CHEESE TIME (only live while you've a Slow-Mo cheese)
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
  },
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
    this.menuText = this.add.text(0, 0, 'MENU', f(8, '#ffffff')).setOrigin(0.5, 0.5).setDepth(20);       // small buttons now (hudBox)
    this.pauseBtnText = this.add.text(0, 0, 'PAUSE', f(8, '#ffffff')).setOrigin(0.5, 0.5).setDepth(20);
    this.zoneText = this.add.text(0, 0, '', f(9, '#9bff6a', { stroke: '#1a1020', strokeThickness: 3 })).setOrigin(0.5, 0).setDepth(20);
    this.bannerText = this.add.text(0, 0, '', f(17, '#ffd23f', { align: 'center', stroke: '#1a1020', strokeThickness: 4, lineSpacing: 8 })).setOrigin(0.5).setDepth(20).setAlpha(0);
    this.hudG = this.add.graphics().setDepth(20);
    this.hudBackG = this.add.graphics().setDepth(19.8);   // plates and buttons behind the HUD text
  },
  buildControls() {
    this.ctrlG = this.add.graphics().setDepth(20);
    const labels = { move: 'MOVE  (TAP/UP = JUMP)', aim: 'AIM+FIRE', bash: 'BASH' };
    this.btnLabels = {};
    for (const k in labels) {
      this.btnLabels[k] = this.add.text(0, 0, labels[k], { fontFamily: PIXEL, fontSize: '8px', color: '#ffffff', align: 'center', lineSpacing: 6 }).setOrigin(0.5).setDepth(21).setAlpha(0.7);
    }
    this.sticks = { move: null, aim: null };          // live twin-stick state (touch)
  },
  buildOverlay() {
    this.ovBg = this.add.rectangle(0, 0, 10, 10, 0x000000, 0.62).setOrigin(0).setDepth(30);
    this.ovTitle = this.add.text(0, 0, '', { fontFamily: PIXEL, fontSize: '22px', color: '#ffd23f', align: 'center', stroke: '#1a1020', strokeThickness: 5 }).setOrigin(0.5).setDepth(31);
    this.ovBody = this.add.text(0, 0, '', { fontFamily: PIXEL, fontSize: '9px', color: '#ffffff', align: 'center', lineSpacing: 9 }).setOrigin(0.5, 0).setDepth(31);
  },
  showOverlay(title, body) {
    this.ovTitle.setText(title);
    this.ovBody.setText(body);
    this.ovBg.setVisible(true); this.ovTitle.setVisible(true); this.ovBody.setVisible(true);
  },
  hideOverlay() { this.ovBg.setVisible(false); this.ovTitle.setVisible(false); this.ovBody.setVisible(false); },
  banner(text) {
    // LESS TEXT: status chatter (power-up worn off, gun back to level 1, squashed, stunned...) isn't shown at all,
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
  },
  updateHearts() {
    const hp = Math.max(0, this.pl.hp);
    this.cheeseIcons.forEach((c, i) => c.setTexture(hp >= i + 1 ? 'hud_cheese' : hp >= i + 0.5 ? 'hud_cheese_half' : 'hud_cheese_off').setVisible(i < this.maxHp));
    // the cheeseburger heart sits after the cheese ones: it's the extra heart above the usual (half gone = see-through)
    if (!this.burgerIcon) this.burgerIcon = this.add.image(0, 0, 'burger').setDepth(20).setScale(0.55).setVisible(false);
    const over = hp - this.maxHp;
    this.burgerIcon.setPosition(66 + this.maxHp * 28 + 12, 30).setVisible(over > 0).setAlpha(over >= 1 ? 1 : 0.45);
    if (over <= 0) this.bonusHeart = false;
  },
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
  },
  togglePause() {
    this.paused = !this.paused;
    this.time.paused = this.paused;
    if (this.paused) this.tweens.pauseAll(); else this.tweens.resumeAll();
    Sound.pause(this.paused);
    if (this.paused) {
      this.pauseMenu = makeMenu(this, { title: 'PAUSED', depth: 40, items: [
        { label: () => 'RESUME', act: d => { if (!d) this.togglePause(); } },
        // run-mode test buttons, at the camp only
        ...(this.camp ? [
          { label: () => 'TEST: UNLOCK ALL CAMP', act: d => { if (d) return; Story.unlockAll(); Sound.sfx('power'); this.togglePause(); this.scene.restart({ camp: true }); } },
          { label: () => 'TEST: +500 CRUMBS', act: d => { if (d) return; Meta.addCrumbs(500); Sound.sfx('pickup'); this.togglePause(); this.scene.restart({ camp: true }); } }
        ] : []),
        { label: () => 'CONTROLS', act: d => { if (!d) this.showPauseControls(inputDevice()); } },
        ...optionItems(() => this.applyGfx()),
        { label: () => 'QUIT TO MENU', act: d => { if (!d) { this.togglePause(); this.leaveTo('menu'); } } }
      ] });
    } else if (this.pauseMenu) { this.pauseMenu.destroy(); this.pauseMenu = null; }
  },
  // the controls for whatever you're playing with (cycle through the others with left/right on the SHOW line)
  showPauseControls(dev) {
    const I = (text, color) => ({ info: true, text, color }), back = () => { this.pauseMenu.destroy(); this.paused = false; this.togglePause(); };
    this.pauseMenu.setItems(controlItems(dev, I).concat([
      { label: () => 'SHOW: ' + { kb: 'KEYBOARD', pad: 'CONTROLLER', touch: 'TOUCH' }[dev] + '  >', act: d => { const o = ['kb', 'pad', 'touch']; this.showPauseControls(o[(o.indexOf(dev) + (d || 1) + 3) % 3]); } },
      { label: () => 'BACK', act: d => { if (!d) back(); } }
    ]), 'CONTROLS');
  },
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
  },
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
  },
  // little floating score numbers (pooled text objects)
  popup(theta, h, str, col, big) {
    // LESS TEXT: no cheddar tallies and no plain little score/damage numbers (big ones - the boss, a combo - stay);
    // and only one word callout (SMASH!, PARRY!...) at a time: a new one replaces the one before
    str = String(str);
    if (/CHEDDAR/.test(str)) return;
    if (!big && /^[+-]\d+$/.test(str)) return;
    if (/[A-Z]/.test(str) && !big) { if (this.t - (this.popWordT || -9) < 0.7) return; this.popWordT = this.t; }   // word callouts rationed
    if (/[A-Z]/.test(str)) for (let i = this.popups.length - 1; i >= 0; i--) { const q = this.popups[i]; if (/[A-Z]/.test(q.t.text)) { q.t.setVisible(false); this.popPool.push(q.t); this.popups.splice(i, 1); } }
    let t = this.popPool.pop();
    if (!t) t = this.add.text(0, 0, '', { fontFamily: PIXEL, fontSize: '8px', color: '#ffffff', stroke: '#1a1020', strokeThickness: 3 }).setOrigin(0.5).setDepth(19);
    t.setText(str).setColor(col || '#ffffff').setVisible(true).setAlpha(1);
    t.bsx = t.bsy = big ? 1.5 : 1;
    const pp = { theta, h, vh: 70, life: big ? 1.2 : 0.8, t }; this.popups.push(pp); return pp;
  },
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
  },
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
  },
  // BOSS TELLS: a big blinking "!" over the boss for the length of a wind-up, so every big attack is readable
  bossWarn(e, dur) {
    if (!e || !(dur > 0)) return;
    const tx = this.add.text(0, 0, '!', { fontFamily: PIXEL, fontSize: '22px', color: '#ffd23f', stroke: '#1a1020', strokeThickness: 6 }).setOrigin(0.5, 1).setDepth(9.8);
    this.warns.push({ e, t: dur, max: dur, tx }); Sound.sfx('zing');
  },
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
  },
};
