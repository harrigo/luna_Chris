// Luna Chris - ARRIVAL cutscenes: a short pixel cutscene the first time Chris reaches each planet, showing why the rats
// brought Bessie there (the story beats are in GAME_DESIGN.md, "Story cutscenes"). Same engine as the intro and the
// ending: ArrivalScene extends IntroScene and borrows its stage, letterbox bars, typed captions, speech bubbles and the
// real Chris rig. Level1.create() sends a level start here once (Arrival.want), then we hand the same start data back.

const ARRIVALS = { 1: 'arrGruyere' };            // level id -> the method that plays its cutscene

const Arrival = {
  _seen() { try { return JSON.parse(localStorage.getItem('lc_arrived') || '[]'); } catch (e) { return []; } },
  has(id) { return !!ARRIVALS[id]; },
  want(id) { return this.has(id) && !this._seen().includes(id); },
  mark(id) { const s = this._seen(); if (!s.includes(id)) { s.push(id); try { localStorage.setItem('lc_arrived', JSON.stringify(s)); } catch (e) { /* ignore */ } } }
};

function makeArrivalPix(scene) {
  if (madeTex(scene, 'ax_drill')) return;
  const WOOD = [0xc08a4a, 0x8a5a2a, 0x5a3618], METAL = [0xdfe6f0, 0x9aa4b4, 0x5a6272], RUST = [0xd8784a, 0xa04a24, 0x6a2a14];
  const CHZ = [0xffe27a, 0xf0bc36, 0xb8801c];
  // the rats' rickety cheese drill: a lashed-together timber tower, a big auger into the crater, a sputtering engine, the rat flag
  pixSprite(scene, 'ax_drill', 48, 100, p => {
    p.line([[22, 14], [22, 2]], 0x5a3618);                                          // flag pole
    p.rect(23, 2, 35, 10, 0x2a2030); p.ell(29, 6, 2.5, 2.5, CHZ); p.px(28, 5, 0x2a2030); p.px(30, 5, 0x2a2030);   // a cheese skull on black
    p.line([[25, 9], [33, 3]], 0xe8e8f0); p.line([[25, 3], [33, 9]], 0xe8e8f0);
    p.line([[6, 97], [17, 16]], WOOD[1], 3); p.line([[40, 97], [28, 16]], WOOD[1], 3);   // the legs
    p.line([[9, 76], [37, 76]], WOOD[2], 2); p.line([[12, 52], [34, 52]], WOOD[2], 2); p.line([[15, 32], [31, 32]], WOOD[2], 2);
    p.line([[9, 76], [34, 52]], WOOD[0]); p.line([[12, 52], [31, 32]], WOOD[0]);
    for (const [x, y] of [[10, 76], [36, 76], [13, 52], [33, 52]]) p.px(x, y, 0xdfe6f0);   // nails
    p.rrect(12, 13, 34, 18, 1, WOOD);                                                // the top deck
    p.rect(21, 18, 24, 86, METAL[1]); p.line([[21, 18], [21, 86]], METAL[0]);        // the drill shaft
    for (let y = 60; y < 92; y += 5) p.line([[17, y + 3], [28, y]], METAL[2], 2);     // auger flights
    p.poly([[16, 88], [29, 88], [22, 99]], METAL);
    p.rrect(30, 58, 46, 74, 2, RUST); p.rect(33, 62, 43, 64, 0x2a2030); p.rect(33, 67, 43, 69, 0x2a2030);   // the engine
    p.line([[42, 58], [42, 50], [45, 48]], METAL[2], 2);                             // exhaust
    p.ell(38, 76, 3, 3, METAL); p.px(38, 76, 0x2a2030);                             // flywheel
  });
  pixSprite(scene, 'ax_chunk', 14, 10, p => {                                       // a hacked-out lump of Gruyere
    p.poly([[0, 9], [13, 9], [13, 2], [5, 0]], CHZ);
    p.ell(5, 6, 1.5, 1.5, CHZ[2]); p.ell(10, 4, 1, 1, CHZ[2]); p.px(9, 7, CHZ[2]);
  });
  pixSprite(scene, 'ax_pile', 50, 22, p => {                                        // the heap they're loading
    p.ell(25, 18, 24, 5, [0xd8b84a, 0xb8902a, 0x8a6418]);
    for (const [x, y, w] of [[4, 12, 14], [16, 8, 16], [30, 11, 14], [22, 2, 12], [36, 6, 10]]) {
      p.poly([[x, y + 9], [x + w, y + 9], [x + w, y + 2], [x + 5, y]], CHZ);
      p.ell(x + 4, y + 6, 1.5, 1.5, CHZ[2]); p.px(x + w - 3, y + 4, CHZ[2]);
    }
  });
}

class ArrivalScene extends IntroScene {
  constructor() { super('arrival'); }
  init(data) { this.next = (data && data.next) || { level: 1, direct: true }; this.lv = this.next.level; }
  preload() {}

  create() {
    buildAllTextures(this); makeIntroPix(this); makeArrivalPix(this);
    this.cameras.main.setBackgroundColor('#000000');
    this.phase = 'play'; this.leaving = false; this.rig = null; this.shot = null; this.acts = []; this.skipArmed = false;
    this.stage = this.add.container(0, 0).setDepth(1);
    this.bars = this.add.graphics().setDepth(8);
    this.caption = this.add.text(0, 0, '', { fontFamily: PIXEL, fontSize: '11px', color: '#ffffff', lineSpacing: 7 }).setDepth(10);
    this.chapter = this.add.text(0, 0, '', { fontFamily: PIXEL, fontSize: '8px', color: '#ffd23f' }).setDepth(10);
    this.skipText = this.add.text(0, 0, 'SKIP >>', { fontFamily: PIXEL, fontSize: '8px', color: '#9fa6c2' }).setOrigin(1, 0.5).setDepth(10);
    this.flashRect = this.add.rectangle(0, 0, 10, 10, 0xffffff, 0).setOrigin(0).setDepth(9);
    this.capText = this.add.text(0, 0, '').setVisible(false); this.gateTitle = this.add.text(0, 0, '').setVisible(false); this.gateSub = this.add.text(0, 0, '').setVisible(false);
    this.fit();
    this.scale.on('resize', this.fit, this);
    const padOff = Pad.on(b => { if (['a', 'b', 'x', 'y', 'start'].includes(b)) this.press(); });
    this.events.once('shutdown', () => { this.scale.off('resize', this.fit, this); padOff(); Sound.jet(false); });
    if (this.input.keyboard) this.input.keyboard.on('keydown', e => { if (['Enter', ' ', 'Escape', 'x', 'X', 'z', 'Z'].includes(e.key)) this.press(); });
    this.input.on('pointerdown', () => this.press());
    Sound.init();
    const play = ARRIVALS[this.lv];
    if (!play) { this.leave(); return; }
    this.cameras.main.fadeIn(500, 0, 0, 0);
    this.clearShot();
    this[play]();
  }

  leave() {
    if (this.leaving) return;
    this.leaving = true;
    Arrival.mark(this.lv);
    Sound.jet(false); Sound.music(null);
    this.cameras.main.fadeOut(350, 0, 0, 0);
    this.time.delayedCall(380, () => this.scene.start('level1', Object.assign({}, this.next, { arrived: true })));
  }

  // a rat trudging between two points with a lump of cheese over its head, round and round
  porter(x0, x1, delay) {
    const rat = this.img(x0, GY + 2, 'mouse').setFlipX(true).setScale(0.8);
    const lump = this.img(x0, GY - 14, 'ax_chunk', 0.5, 1).setVisible(false);
    const st = { x: x0, dir: -1, carry: false, ft: 0, wait: delay / 1000, stop: false };
    this.acts.push(dt => {
      if (st.wait > 0) { st.wait -= dt; return; }
      if (!st.stop) {
        st.x += st.dir * 46 * dt; st.ft += dt;
        rat.setTexture(st.ft % 0.24 < 0.12 ? 'mouse' : 'mouse_b').setFlipX(st.dir < 0);
        if (st.dir < 0 && st.x <= x1) {                              // at the beam: up goes the cheese
          st.dir = 1; st.carry = false;
          const up = this.img(x1, GY - 14, 'ax_chunk', 0.5, 1);
          this.tweens.add({ targets: up, y: GY - 70, angle: 200, scale: 0.4, alpha: 0, duration: 900, ease: 'Quad.easeIn', onComplete: () => up.destroy() });
        } else if (st.dir > 0 && st.x >= x0) { st.dir = -1; st.carry = true; }
      }
      rat.x = Math.round(st.x);
      lump.setVisible(st.carry).setPosition(rat.x, GY - 12 - (st.ft % 0.24 < 0.12 ? 0 : 1));
    });
    st.carry = true;
    return { rat, lump, st };
  }

  // ============================================================= LEVEL 1: the far side of the Gruyere Globe
  arrGruyere() {
    this.chapter.setText('LEVEL 1  -  THE GRUYERE GLOBE');
    Sound.music('sneak');
    this.sky('ix_sky_night');
    this.twinkles(-380, 420, -300, 0);
    this.img(290, -80, 'c_ringed', 0.5, 0.5).setScale(0.45).setAlpha(0.9);
    this.img(0, GY + 2, 'ix_hills_far').setTint(0x6a6aa0);
    this.img(0, GY + 4, 'ix_hills_mid').setTint(0x8a7a90);
    const croque = this.img(236, GY + 120, 'cq_idle0').setScale(0.8).setVisible(false);   // behind the ground: it rises out of the dig
    this.img(0, GY - 1, 'ix_ground', 0.5, 0).setTint(0xd0c8e0);
    const drill = this.img(170, GY + 6, 'ax_drill');
    this.tweens.add({ targets: drill, x: 171, yoyo: true, repeat: -1, duration: 60 });       // it judders as it bores
    this.add2(this.add.particles(171 + 21, GY - 46, '__puffs', ixSmoke(this, { lifespan: 1600, speedX: { min: 2, max: 10 }, speedY: { min: -20, max: -10 }, scale: { start: 0.35, end: 0.9 }, alpha: { start: 0.7, end: 0 }, frequency: 260 })));
    this.add2(this.add.particles(170, GY, 'ix_dust', { lifespan: 500, speedX: { min: -40, max: 40 }, speedY: { min: -40, max: -10 }, gravityY: 120, scale: { start: 0.8, end: 0 }, frequency: 120, tint: 0xffd23f }));
    this.img(238, GY + 3, 'ax_pile');

    // the rat-ship, parked over the dig with Bessie hanging in its beam
    const ship = this.img(40, GY - 78, 'ratship', 0.5, 0.5).setScale(0.9);
    this.tweens.add({ targets: ship, y: ship.y - 4, yoyo: true, repeat: -1, duration: 900, ease: 'Sine.easeInOut' });
    const beam = this.img(40, GY - 66, 'beam0', 0.5, 0).setAlpha(0.75);
    const bessie = this.img(40, GY - 18, 'bessie', 0.5, 0.5).setScale(0.8);
    this.tweens.add({ targets: bessie, angle: { from: -10, to: 10 }, yoyo: true, repeat: -1, duration: 700, ease: 'Sine.easeInOut' });
    let bf = 0, bt = 0;
    this.acts.push(dt => {
      bt += dt; if (bt > 0.08) { bt = 0; bf = (bf + 1) % 4; beam.setTexture('beam' + bf); }
      beam.setPosition(ship.x, ship.y + 12).setScale(1.3, Math.max(0.1, (GY + 2 - ship.y - 12) / 84));
      bessie.setPosition(ship.x, Math.round(ship.y + 54));
    });
    const rats = [this.porter(232, 52, 0), this.porter(232, 52, 1500), this.porter(232, 52, 3000)];

    this.camX = 65;
    this.say('MEANWHILE, ON THE FAR SIDE OF THE GRUYERE GLOBE...');
    this.at(1900, () => this.bubble(ship.x, ship.y - 34, 'FILL HER UP, LADS!', 1800));
    this.at(2300, () => { Sound.sfx('moo'); this.bubble(bessie.x + 26, bessie.y - 16, 'MOO?!', 1200); });
    this.at(3300, () => this.say('THE RATS HAD STOPPED TO REFUEL. ON CHEESE. HACKED STRAIGHT OUT OF THE GROUND.'));

    // ---- Chris arrives on his jet boots
    this.at(6200, () => {
      this.say('BUT THEY HADN\'T BANKED ON A RETIRED ASTRONAUT WITH JET BOOTS.');
      this.tweens.add({ targets: this, camX: -30, duration: 1100, ease: 'Sine.easeInOut' });
      this.makeChris(-330, 1, 'gun');
      const P = this.P; P.h = 70; P.vh = -6; P.thrusting = true; this.hop = true; this.thrustAcc = 1;
      this.walkSpeed = 150; this.walkTo = -150;
      const jets = [0, 1].map(() => this.add2(this.add.particles(0, 0, 'flame', { lifespan: 300, speedY: { min: 60, max: 140 }, speedX: { min: -16, max: 16 }, scale: { start: 2, end: 0 }, blendMode: 'ADD', frequency: 22 })));
      Sound.jet(true);
      this.acts.push(() => {
        if (!this.rig) return;
        const root = this.rig.root, sx = root.scaleX, sy = root.scaleY;
        jets[0].setPosition(root.x + this.rig.bootF.x * sx, root.y + 2 * sy);
        jets[1].setPosition(root.x + this.rig.bootB.x * sx, root.y + 2 * sy);
        if (this.walkTo === null && P.thrusting) {                     // there: cut the jets and drop
          P.thrusting = false; jets.forEach(j => j.stop()); Sound.jet(false);
        }
        if (!this.hop && !this.landed) {
          this.landed = true; Sound.sfx('bonk'); this.shake(120, 0.004);
          for (const r of rats) { r.st.stop = true; r.rat.setTexture('mouse').setFlipX(true); }
          rats.forEach((r, i) => this.at(150 + i * 120, () => { Sound.sfx('squeak'); this.bubble(r.rat.x, GY - 30, '!', 1200, '#d0302a'); }));
        }
      });
    });

    // ---- ...and the rats' bodyguard comes up out of the dig
    this.at(9300, () => {
      this.say('SO THE RATS WOKE THEIR BODYGUARD: THE CRUSTY CROQUE MONSIEUR!');
      Sound.music('stinger', 'tense'); Sound.sfx('rumble');
      this.shake(1400, 0.006);
      this.tweens.add({ targets: this, camX: 75, duration: 900, ease: 'Sine.easeInOut' });
      croque.setVisible(true);
      this.dust(236, GY, 14, 'ix_dust', 50, 40);
      this.tweens.add({ targets: croque, y: GY - 14, duration: 1500, ease: 'Back.easeOut' });
      let cf = 0;
      this.acts.push(dt => { cf += dt; if (!this.roared) croque.setTexture('cq_idle' + ((cf * 6 | 0) % 3)); });
    });
    this.at(11000, () => {
      this.roared = true; croque.setTexture('cq_roar'); Sound.sfx('growl'); this.shake(300, 0.01);
      this.bubble(croque.x - 10, croque.y - 90, 'ORDER UP!', 1600, '#d0302a');
    });
    this.at(11600, () => { if (this.P) this.P.facing = 1; });

    // ---- comic-book close-up: Chris has had no breakfast
    this.at(13000, () => {
      Sound.sfx('clang'); this.shake(200, 0.008);
      const panel = this.add2(this.add.container(Math.round(this.camX) - 40, -8)).setScale(0).setAngle(-4);
      panel.add(this.add.image(0, 0, 'ix_speed'));
      const face = this.add.image(-22, 4, 'portrait').setScale(3.6);
      panel.add(face);
      this.tweens.add({ targets: panel, scale: 1, duration: 260, ease: 'Back.easeOut' });
      this.at(400, () => this.bubble(Math.round(this.camX) + 10, -72, 'RIGHT. BREAKFAST.', 2000));
      this.say('LUNA CHRIS HADN\'T HAD HIS BREAKFAST YET.');
    });
    this.at(16000, () => this.leave());
  }
}
