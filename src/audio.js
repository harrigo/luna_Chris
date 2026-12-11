// Luna Chris - chiptune sound. Everything is synthesised with Web Audio, so there are no audio files.
//
//   Sound.sfx('jump')        one-shot effect (see SFX below)
//   Sound.music('level1')    start a looping track (null stops); Sound.jingle('win') plays a one-off
//   Sound.jet(true/false)    jetpack loop
//
// Browsers only allow audio after a tap, so the engine wakes up on the first tap (the "TAP TO PLAY" gate).
// Music is a tiny tracker: each channel is a string of "NOTE:LENGTH" tokens (length in 16th notes, '-' = rest).
// Note names (A4, C#5, Bb3) or raw MIDI numbers both work. Drum channels use k = kick, s = snare, h = hat.

const Sound = (() => {
  let ctx = null, master = null, sfxBus = null, musicBus = null, analyser = null, noiseBuf = null;
  let muted = false;
  try { muted = localStorage.getItem('lc_mute') === '1'; } catch (e) { /* storage blocked */ }
  const last = {};
  const pulses = {};
  let cur = null, timer = null, jetNode = null;
  const MIN_GAP = { coin: 0.05, ding: 0.1, shoot: 0.07, macshot: 0.07, hit: 0.07, squish: 0.07, tink: 0.07, kill: 0.05, splat: 0.05, scrap: 0.05, whoo: 0.08, cube: 0.05, flap: 0.2 };

  // ------------------------------------------------------------ setup
  function init() {
    if (!ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return false;
      try { ctx = new AC({ latencyHint: 'interactive' }); } catch (e) { try { ctx = new AC(); } catch (e2) { return false; } }   // ask for the shortest output delay
      const comp = ctx.createDynamicsCompressor();
      comp.threshold.value = -16; comp.knee.value = 20; comp.ratio.value = 6; comp.attack.value = 0.003; comp.release.value = 0.2;
      master = ctx.createGain(); master.gain.value = muted ? 0 : 0.9;
      sfxBus = ctx.createGain(); sfxBus.gain.value = 0.9 * vol.sfx;
      musicBus = ctx.createGain(); musicBus.gain.value = 0.5 * vol.music;
      analyser = ctx.createAnalyser(); analyser.fftSize = 512;
      sfxBus.connect(comp); musicBus.connect(comp); comp.connect(master);
      master.connect(analyser); master.connect(ctx.destination);
      noiseBuf = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
      const d = noiseBuf.getChannelData(0);
      for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
      timer = setInterval(tick, 40);
    }
    if (ctx.state === 'suspended') ctx.resume();
    return true;
  }

  // volumes (0..1), remembered on the device: OPTIONS > MUSIC VOLUME / SFX VOLUME
  const vol = (() => { const g = (k) => { try { const v = localStorage.getItem('lc_vol_' + k); return v === null ? 1 : Math.max(0, Math.min(1, +v)); } catch (e) { return 1; } }; return { music: g('music'), sfx: g('sfx') }; })();
  let paused = false;
  function setVolume(kind, v) {
    vol[kind] = Math.max(0, Math.min(1, v));
    try { localStorage.setItem('lc_vol_' + kind, String(vol[kind])); } catch (e) { /* ignore */ }
    if (!ctx) return;
    if (kind === 'sfx' && sfxBus) sfxBus.gain.setTargetAtTime(0.9 * vol.sfx, ctx.currentTime, 0.02);
    if (kind === 'music' && musicBus) musicBus.gain.setTargetAtTime((paused ? 0.12 : 0.5) * vol.music, ctx.currentTime, 0.02);
  }
  function setMuted(m) {
    muted = m;
    try { localStorage.setItem('lc_mute', m ? '1' : '0'); } catch (e) { /* ignore */ }
    if (master) master.gain.setTargetAtTime(m ? 0 : 0.9, ctx.currentTime, 0.02);
    if (m) jet(false);
    const b = document.getElementById('mute');
    if (b) b.textContent = m ? '🔇' : '🔊';
  }

  // ------------------------------------------------------------ synth voices
  function pulseWave(duty) {
    const key = duty.toFixed(3);
    if (!pulses[key]) {
      const n = 48, real = new Float32Array(n), imag = new Float32Array(n);
      for (let k = 1; k < n; k++) real[k] = (2 / (k * Math.PI)) * Math.sin(k * Math.PI * duty);
      pulses[key] = ctx.createPeriodicWave(real, imag);
    }
    return pulses[key];
  }

  // o: { type:'pulse'|'square'|'triangle'|'sawtooth'|'sine', duty, f, f2, dur, vol, atk, sustain, t, bus }
  function tone(o) {
    const t = o.t != null ? o.t : ctx.currentTime;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    if (o.type === 'pulse') osc.setPeriodicWave(pulseWave(o.duty || 0.5)); else osc.type = o.type || 'square';
    osc.frequency.setValueAtTime(o.f, t);
    if (o.f2) osc.frequency.exponentialRampToValueAtTime(Math.max(1, o.f2), t + o.dur);
    const v = o.vol == null ? 0.2 : o.vol;
    const atk = o.atk || 0.004;
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(v, t + atk);
    if (o.sustain) {
      g.gain.setValueAtTime(v, t + Math.max(atk, o.dur - 0.03));
      g.gain.linearRampToValueAtTime(0.0001, t + o.dur);
    } else {
      g.gain.exponentialRampToValueAtTime(0.0001, t + o.dur);
    }
    osc.connect(g); g.connect(o.bus || sfxBus);
    osc.start(t); osc.stop(t + o.dur + 0.05);
  }

  // o: { ft:'bandpass'|'highpass'|'lowpass', f1, f2, q, dur, vol, t, bus }
  function noise(o) {
    const t = o.t != null ? o.t : ctx.currentTime;
    const src = ctx.createBufferSource();
    src.buffer = noiseBuf; src.loop = true;
    const f = ctx.createBiquadFilter();
    f.type = o.ft || 'bandpass'; f.Q.value = o.q || 0.8;
    f.frequency.setValueAtTime(o.f1 || 1500, t);
    if (o.f2) f.frequency.exponentialRampToValueAtTime(o.f2, t + o.dur);
    const g = ctx.createGain();
    g.gain.setValueAtTime(o.vol == null ? 0.3 : o.vol, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + o.dur);
    src.connect(f); f.connect(g); g.connect(o.bus || sfxBus);
    src.start(t); src.stop(t + o.dur + 0.05);
  }

  // oscillator with vibrato + low-pass, for the moo and the tractor beam
  function wobble(o) {
    const t = o.t != null ? o.t : ctx.currentTime;   // can start later, like tone()
    const osc = ctx.createOscillator();
    osc.type = o.type;
    osc.frequency.setValueAtTime(o.f, t);
    if (o.f2) osc.frequency.exponentialRampToValueAtTime(o.f2, t + o.dur);
    const lfo = ctx.createOscillator(), lg = ctx.createGain();
    lfo.frequency.value = o.rate; lg.gain.value = o.depth;
    lfo.connect(lg); lg.connect(osc.frequency);
    const filt = ctx.createBiquadFilter();
    filt.type = 'lowpass'; filt.frequency.value = o.lp || 4000;
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(o.vol, t + 0.06);
    g.gain.setValueAtTime(o.vol, t + o.dur - 0.12);
    g.gain.linearRampToValueAtTime(0.0001, t + o.dur);
    osc.connect(filt); filt.connect(g); g.connect(sfxBus);
    osc.start(t); lfo.start(t);
    osc.stop(t + o.dur + 0.05); lfo.stop(t + o.dur + 0.05);
  }

  // ---- CHRIS'S VOICE: a little formant synth. A buzzy glottal source (sawtooth + vibrato) through three resonant
  // band-pass "mouth" filters that glide from vowel to vowel; 'm' is a hummed nasal, 'h'/'f' a puff of breath.
  // A phrase is a list of [sound, seconds, pitch multiplier at its end, loudness]. Chris is a big-voiced chef.
  const VOWEL = { a: [780, 1180, 2500], o: [520, 880, 2400], u: [340, 760, 2300], i: [300, 2250, 3000], e: [480, 1850, 2600], r: [460, 1300, 1700], m: [260, 1100, 2300], w: [320, 700, 2300] };
  function voice(phrase, o) {
    o = o || {};
    const t0 = ctx.currentTime + 0.01, f0 = (o.f0 || 128) * (0.94 + Math.random() * 0.12);
    const src = ctx.createOscillator(); src.type = 'sawtooth';
    const vib = ctx.createOscillator(), vg = ctx.createGain(); vib.frequency.value = 6.5; vg.gain.value = f0 * 0.025; vib.connect(vg); vg.connect(src.frequency);
    const amp = ctx.createGain(); amp.gain.setValueAtTime(0.0001, t0);
    const out = ctx.createGain(); out.gain.value = o.vol || 0.5;
    const F = [0, 1, 2].map(k => { const f = ctx.createBiquadFilter(); f.type = 'bandpass'; f.Q.value = [7, 11, 13][k]; const g = ctx.createGain(); g.gain.value = [1, 0.55, 0.25][k]; amp.connect(f); f.connect(g); g.connect(out); return f; });
    src.connect(amp); out.connect(sfxBus);
    let t = t0, first = true;
    src.frequency.setValueAtTime(f0, t0);
    for (const [ph, d, pm, loud] of phrase) {
      if (ph === 'h' || ph === 'f') { noise({ ft: ph === 'f' ? 'highpass' : 'bandpass', f1: ph === 'f' ? 2600 : 1400, dur: d, vol: 0.16 * (loud || 1), t, q: 0.7 }); amp.gain.setTargetAtTime(0.0001, t, 0.01); t += d; continue; }
      const V = VOWEL[ph] || VOWEL.a, nasal = ph === 'm' || ph === 'w';
      F.forEach((f, k) => { if (first) f.frequency.setValueAtTime(V[k], t); else f.frequency.setTargetAtTime(V[k], t, 0.018); });
      amp.gain.setTargetAtTime((nasal ? 0.35 : 1) * (loud || 1), t, first ? 0.008 : 0.02);
      src.frequency.linearRampToValueAtTime(f0 * (pm || 1), t + d);
      t += d; first = false;
    }
    amp.gain.setTargetAtTime(0.0001, t, 0.035);
    src.start(t0); vib.start(t0); src.stop(t + 0.3); vib.stop(t + 0.3);
  }
  const PHRASES = {
    oof:   [['u', 0.05, 1.05, 0.7], ['o', 0.13, 0.8], ['f', 0.07]],
    ow:    [['a', 0.07, 1.35], ['o', 0.08, 1.25], ['u', 0.12, 0.85, 0.8]],
    ugh:   [['e', 0.05, 1], ['r', 0.16, 0.8, 0.9], ['h', 0.06]],
    oi:    [['o', 0.1, 1.2], ['i', 0.12, 1.45]],
    blimey: [['m', 0.03, 1.1, 0.6], ['i', 0.12, 1.35], ['m', 0.06, 1.2], ['a', 0.09, 1.25], ['i', 0.26, 0.85]],   // "BLIMEY!"
    woohoo:[['w', 0.07, 1], ['u', 0.12, 1.25], ['h', 0.04], ['u', 0.06, 1.5], ['o', 0.28, 1.75]],
    yum:   [['i', 0.04, 1.1, 0.8], ['u', 0.11, 1.2], ['m', 0.16, 1.0]],
    hup:   [['h', 0.03], ['u', 0.08, 1.3]],
    heehee: [['h', 0.03], ['i', 0.09, 1.9], ['h', 0.04], ['i', 0.2, 2.15, 0.9]]   // the moonwalk's "HEE-HEE!"
  };
  function say(k, o) { if (!ctx || muted || ctx.state !== 'running' || !PHRASES[k]) return; const now = ctx.currentTime; if (last.__voice && now - last.__voice < 0.35 && !(o && o.force)) return; last.__voice = now; voice(PHRASES[k], o); }

  function arp(notes, step, o) {
    const t = ctx.currentTime;
    notes.forEach((f, i) => tone(Object.assign({ f, dur: step * 1.6, t: t + i * step }, o)));
  }

  // ------------------------------------------------------------ sound effects
  const SFX = {
    shoot:  () => tone({ type: 'pulse', duty: 0.25, f: 900, f2: 420, dur: 0.05, vol: 0.06 }),
    // the Mac-Grinder: a mincer crank. A clunk of the ratchet, a gritty grind of the auger, a little macaroni 'pip'
    macshot: () => {
      const t = ctx.currentTime;
      tone({ type: 'square', f: 130 + Math.random() * 20, f2: 70, dur: 0.05, vol: 0.22 });
      noise({ ft: 'bandpass', f1: 900, f2: 500, dur: 0.06, vol: 0.22, q: 2.5 });
      for (let i = 0; i < 3; i++) tone({ type: 'square', f: 210 - i * 25, dur: 0.012, vol: 0.11, t: t + 0.012 + i * 0.016 });
      tone({ type: 'pulse', duty: 0.25, f: 1100, f2: 700, dur: 0.03, vol: 0.06, t: t + 0.03 });
    },
    // the freefall cheese trail: a bright little bell, one step further up a major-pentatonic scale for every bit in
    // the chain (wraps up an octave), so following the line plays a rising run
    chime: () => {
      const n = Math.max(0, (SFX._ch || 1) - 1), steps = [0, 2, 4, 7, 9], f = 523.25 * Math.pow(2, (steps[n % 5] + 12 * Math.min(2, Math.floor(n / 5))) / 12);
      tone({ type: 'pulse', duty: 0.125, f, dur: 0.12, vol: 0.09 }); tone({ type: 'triangle', f: f * 2, dur: 0.08, vol: 0.05 });
    },
    // Chris getting hurt: abstract chiptune 'owch' yelps (no words). A quick squeak up and a tumble down, three flavours,
    // and a bigger wobbling 'waa-waa' fall for the last heart / losing a life
    ouch1: () => { const t = ctx.currentTime; tone({ type: 'pulse', duty: 0.25, f: 520, f2: 980, dur: 0.05, vol: 0.16 }); tone({ type: 'pulse', duty: 0.25, f: 900, f2: 300, dur: 0.14, vol: 0.16, t: t + 0.05 }); },
    ouch2: () => { const t = ctx.currentTime; tone({ type: 'square', f: 700, f2: 1200, dur: 0.04, vol: 0.12 }); tone({ type: 'square', f: 1100, f2: 500, dur: 0.06, vol: 0.12, t: t + 0.045 }); tone({ type: 'square', f: 600, f2: 260, dur: 0.1, vol: 0.12, t: t + 0.11 }); },
    ouch3: () => { wobble({ type: 'square', f: 880, f2: 330, dur: 0.22, vol: 0.12, rate: 26, depth: 90, lp: 3000 }); },
    ouchBig: () => { const t = ctx.currentTime; [[660, 0], [520, 0.16], [380, 0.32]].forEach(([f, d]) => { tone({ type: 'pulse', duty: 0.25, f, f2: f * 0.8, dur: 0.14, vol: 0.15, t: t + d }); }); wobble({ type: 'square', f: 300, f2: 110, dur: 0.6, vol: 0.1, rate: 9, depth: 25, lp: 1600 }); },
    // cheesy, squishy enemies: a wet splat (hit) and a big plopping SPLAT (kill)
    squish: () => { tone({ type: 'sine', f: 260, f2: 110, dur: 0.08, vol: 0.22 }); noise({ ft: 'lowpass', f1: 900, f2: 200, dur: 0.07, vol: 0.2 }); },
    splat:  () => {
      noise({ ft: 'lowpass', f1: 1600, f2: 120, dur: 0.28, vol: 0.38 });
      wobble({ type: 'sine', f: 340, f2: 70, dur: 0.24, vol: 0.2, rate: 34, depth: 60, lp: 1200 });
      tone({ type: 'sine', f: 520, f2: 900, dur: 0.06, vol: 0.08, t: ctx.currentTime + 0.17 });                   // ...plop
    },
    bigsplat: () => { SFX.splat(); noise({ ft: 'lowpass', f1: 700, f2: 60, dur: 0.6, vol: 0.4 }); wobble({ type: 'sine', f: 160, f2: 45, dur: 0.5, vol: 0.25, rate: 20, depth: 30, lp: 600 }); },
    // (photo.js) the PHOTO FINISH camera: a shutter clack, the flash whine, and the print whirring out
    shutter: () => { const t = ctx.currentTime;
      noise({ ft: 'highpass', f1: 3500, dur: 0.035, vol: 0.28 }); tone({ type: 'square', f: 180, f2: 90, dur: 0.04, vol: 0.12 });
      noise({ ft: 'bandpass', f1: 2400, dur: 0.05, vol: 0.2, t: t + 0.07 }); tone({ type: 'square', f: 140, f2: 70, dur: 0.05, vol: 0.1, t: t + 0.07 });
      tone({ type: 'sine', f: 2200, f2: 5200, dur: 0.32, vol: 0.035, t: t + 0.1 });
      for (let i = 0; i < 6; i++) tone({ type: 'pulse', duty: 0.25, f: 90 + (i % 2) * 20, dur: 0.05, vol: 0.05, t: t + 0.45 + i * 0.055 }); },
    page:   () => { noise({ ft: 'bandpass', f1: 1800, f2: 700, dur: 0.14, vol: 0.16, q: 0.6 }); tone({ type: 'triangle', f: 330, f2: 220, dur: 0.06, vol: 0.05 }); },
    // metal ones: a tink, and a crunch of scrap with bolts rattling off
    tink:   () => { tone({ type: 'square', f: 1500 + Math.random() * 300, f2: 900, dur: 0.05, vol: 0.1 }); noise({ ft: 'highpass', f1: 5000, dur: 0.03, vol: 0.1 }); },
    scrap:  () => {
      const t = ctx.currentTime;
      noise({ f1: 3200, f2: 500, dur: 0.25, vol: 0.32, q: 1.2 }); tone({ type: 'square', f: 300, f2: 90, dur: 0.18, vol: 0.14 });
      for (let i = 0; i < 4; i++) tone({ type: 'square', f: 1200 + Math.random() * 900, f2: 700, dur: 0.035, vol: 0.06, t: t + 0.08 + i * 0.06 + Math.random() * 0.03 });
    },
    // ghosts: an airy 'whoo' that pops
    whoo:   () => { wobble({ type: 'sine', f: 700, f2: 300, dur: 0.35, vol: 0.12, rate: 9, depth: 50 }); noise({ ft: 'highpass', f1: 1800, f2: 6000, dur: 0.25, vol: 0.12 }); tone({ type: 'sine', f: 900, f2: 1600, dur: 0.05, vol: 0.1, t: ctx.currentTime + 0.3 }); },
    jump:   () => tone({ type: 'pulse', duty: 0.5, f: 260, f2: 640, dur: 0.16, vol: 0.16 }),
    hit:    () => tone({ type: 'square', f: 210, f2: 120, dur: 0.04, vol: 0.07 }),
    kill:   () => { noise({ f1: 3000, f2: 400, dur: 0.22, vol: 0.28 }); tone({ type: 'square', f: 420, f2: 90, dur: 0.2, vol: 0.18 }); },
    hurt:   () => { noise({ f1: 2400, f2: 300, dur: 0.28, vol: 0.38 }); tone({ type: 'sawtooth', f: 320, f2: 80, dur: 0.32, vol: 0.22 }); },
    pickup: () => arp([660, 880, 1320], 0.06, { type: 'square', vol: 0.16 }),
    cube:   () => tone({ type: 'pulse', duty: 0.125, f: 520, f2: 300, dur: 0.09, vol: 0.09 }),
    fan:    () => tone({ type: 'sawtooth', f: 200, f2: 760, dur: 0.3, vol: 0.13 }),
    power:  () => { arp([523, 659, 784, 1047, 1319], 0.055, { type: 'pulse', duty: 0.25, vol: 0.17 }); arp([262, 330, 392], 0.08, { type: 'triangle', vol: 0.2 }); },
    ribbit: () => { wobble({ type: 'square', f: 150, f2: 95, dur: 0.22, vol: 0.14, rate: 28, depth: 40, lp: 900 }); },
    zing:   () => { noise({ ft: 'highpass', f1: 2500, f2: 9000, dur: 0.18, vol: 0.14 }); tone({ type: 'sawtooth', f: 1400, f2: 500, dur: 0.14, vol: 0.07 }); },
    wave:   () => arp([440, 660], 0.08, { type: 'pulse', duty: 0.5, vol: 0.16 }),
    bossIn: () => { tone({ type: 'sawtooth', f: 74, f2: 46, dur: 1.5, vol: 0.4 }); noise({ ft: 'lowpass', f1: 400, f2: 80, dur: 1.5, vol: 0.4 }); },
    boom:   () => {
      noise({ f1: 2500, f2: 120, dur: 1.2, vol: 0.6 }); tone({ type: 'sawtooth', f: 120, f2: 30, dur: 1.0, vol: 0.5 });
      setTimeout(() => { if (ctx && !muted) noise({ f1: 1800, f2: 100, dur: 0.8, vol: 0.4 }); }, 220);
    },
    // cutscene
    flap:    () => tone({ type: 'triangle', f: 300, f2: 480, dur: 0.06, vol: 0.07 }),
    splash:  () => { noise({ ft: 'bandpass', f1: 2400, f2: 700, dur: 0.45, vol: 0.32, q: 0.8 }); noise({ ft: 'lowpass', f1: 500, f2: 120, dur: 0.3, vol: 0.3 }); },   // a proper plunge
    rumble:  () => { noise({ ft: 'lowpass', f1: 220, f2: 60, dur: 2.4, vol: 0.3, q: 0.6 }); noise({ ft: 'lowpass', f1: 140, f2: 50, dur: 1.6, vol: 0.2, t: ctx.currentTime + 0.35 }); },   // far-off thunder
    swish:   () => noise({ ft: 'highpass', f1: 1800, f2: 5200, dur: 0.12, vol: 0.18, q: 0.7 }),
    // MULTI-KILLS: a fanfare that climbs with the count (_ch: 2 double, 3 triple, 4 quad, 5 mega, 6+ cheesepocalypse)
    multi: () => {
      const n = Math.max(2, Math.min(6, SFX._ch || 2)), t = ctx.currentTime, base = 523.25 * Math.pow(2, (n - 2) * 2 / 12);
      const steps = [0, 4, 7, 12, 16, 19].slice(0, n);
      steps.forEach((st, i) => { const f = base * Math.pow(2, st / 12); tone({ type: 'pulse', duty: 0.25, f, dur: 0.11, vol: 0.13, t: t + i * 0.06 }); tone({ type: 'triangle', f: f / 2, dur: 0.1, vol: 0.12, t: t + i * 0.06 }); });
      const end = t + n * 0.06;
      tone({ type: 'pulse', duty: 0.125, f: base * 2, dur: 0.32, vol: 0.1, t: end, sustain: true }); tone({ type: 'pulse', duty: 0.5, f: base * 1.5, dur: 0.32, vol: 0.07, t: end, sustain: true });
      if (n >= 4) noise({ ft: 'highpass', f1: 5000, dur: 0.5, vol: 0.12, t: end });                  // a cymbal on the big ones
      if (n >= 5) tone({ type: 'square', f: 110, f2: 55, dur: 0.35, vol: 0.2, t: end });
    },
    // BOWLING: every rat a smashed rat bowls into rings out a step higher (a run up the scale), and what it's made of
    bowlPin: () => { const n = Math.max(0, (SFX._ch || 1) - 1), sc = [0, 2, 4, 7, 9, 12, 14, 16, 19, 21], f = 392 * Math.pow(2, sc[Math.min(9, n)] / 12); tone({ type: 'triangle', f, dur: 0.16, vol: 0.2 }); tone({ type: 'pulse', duty: 0.125, f: f * 2, dur: 0.09, vol: 0.07 }); },
    bowlMetal: () => { const t = ctx.currentTime; for (const [f, v] of [[1180, 0.09], [1730, 0.06], [2460, 0.05], [3410, 0.03]]) tone({ type: 'sine', f, dur: 0.45, vol: v, t }); noise({ ft: 'bandpass', f1: 3000, dur: 0.05, vol: 0.12, q: 3 }); },   // CLANG
    bowlSqueak: () => { tone({ type: 'sine', f: 1300, f2: 2400, dur: 0.07, vol: 0.12 }); tone({ type: 'sine', f: 2400, f2: 1700, dur: 0.06, vol: 0.08, t: ctx.currentTime + 0.07 }); },   // EEP!
    bowlBoing: () => wobble({ type: 'triangle', f: 220, f2: 520, dur: 0.28, vol: 0.18, rate: 18, depth: 60, lp: 4000 }),   // BOING
    bowlGhost: () => wobble({ type: 'sine', f: 700, f2: 300, dur: 0.4, vol: 0.12, rate: 7, depth: 40, lp: 3000 }),        // wooo...
    // an achievement: a bright little fanfare
    // the trophy jingle plays IN the music: it waits for the next eighth note, takes its key from the bass note
    // playing now (root, fifth, octave, octave+fifth: fits a major or a minor tune), and its notes are the tune's own 16ths
    achieve: () => {
      const c = cur && cur.rootF && ctx.state === 'running' ? cur : null, now = ctx.currentTime;
      const d = c ? c.dur : 0.06;
      let t0 = now + 0.02;
      if (c) { const kNow = c.step - Math.floor((c.next - now) / d); let k = kNow + 1; while (k % 2) k++; t0 = c.next + (k - c.step) * d; if (t0 < now + 0.01) t0 += 2 * d; }
      let r = c ? c.rootF : 523.25; while (r < 440) r *= 2; while (r >= 880) r /= 2;
      const N = [1, 1.5, 2, 3], vol = c ? 0.09 : 0.13;
      N.forEach((m, i) => tone({ type: 'pulse', duty: 0.25, f: r * m, dur: d * 0.9, vol, t: t0 + i * d }));
      tone({ type: 'pulse', duty: 0.125, f: r * 4, dur: d * 6, vol: vol * 0.55, t: t0 + 4 * d, sustain: true });
      tone({ type: 'triangle', f: r / 2, dur: d * 6, vol: 0.14, t: t0 + 4 * d });
    },
    sweet:   () => { tone({ type: 'square', f: 1400, f2: 300, dur: 0.06, vol: 0.3 }); tone({ type: 'square', f: 300, f2: 55, dur: 0.22, vol: 0.4 }); noise({ f1: 5000, f2: 300, dur: 0.18, vol: 0.55 }); setTimeout(() => tone({ type: 'triangle', f: 1760, f2: 1760, dur: 0.12, vol: 0.12 }), 40); },   // the sweet spot: a sharp CRACK with a ring
    sour:    () => { tone({ type: 'sine', f: 180, f2: 120, dur: 0.07, vol: 0.18 }); noise({ f1: 600, f2: 200, dur: 0.05, vol: 0.15 }); },   // a weak tap
    bonk:    () => { tone({ type: 'square', f: 240, f2: 70, dur: 0.14, vol: 0.32 }); noise({ f1: 900, f2: 120, dur: 0.12, vol: 0.4 }); },
    charge:  () => tone({ type: 'pulse', duty: 0.25, f: 300 + (SFX._ch || 0) * 700, f2: 340 + (SFX._ch || 0) * 760, dur: 0.07, vol: 0.07 }),   // pitch rises with the charge
    charged: () => arp([880, 1320, 1760], 0.04, { type: 'pulse', duty: 0.125, vol: 0.09 }),
    squelch: () => { wobble({ type: 'square', f: 110, f2: 60, dur: 0.25, vol: 0.16, rate: 30, depth: 25, lp: 700 }); noise({ ft: 'lowpass', f1: 500, f2: 120, dur: 0.2, vol: 0.2 }); },
    psy:     () => wobble({ type: 'sine', f: 600, f2: 1400, dur: 0.45, vol: 0.12, rate: 18, depth: 120 }),
    // the slot's scatter chase: a BOING for each Louise that lands (sfx('boing', n): higher, longer and louder each time),
    // and a slow-motion tension bed - a rising drone, a quickening heartbeat and a hiss - while the last reels crawl round
    boing:   () => { const n = Math.max(1, Math.min(5, SFX._ch || 1)), v = Math.min(0.55, 0.12 + n * 0.11), t = ctx.currentTime;
      wobble({ type: 'sine', f: 170 + n * 70, f2: 380 + n * 150, dur: 0.3 + n * 0.07, vol: v, rate: 13 + n * 2, depth: 50 + n * 25 });
      tone({ type: 'triangle', f: 110 + n * 20, f2: 55, dur: 0.12, vol: v * 0.8 }); tone({ type: 'pulse', duty: 0.25, f: 660 + n * 220, f2: 990 + n * 330, dur: 0.07, vol: v * 0.35, t: t + 0.05 }); },
    slotslo: () => { const t = ctx.currentTime, D = 4.6;
      wobble({ type: 'sawtooth', f: 70, f2: 260, dur: D, vol: 0.2, rate: 7, depth: 14, lp: 900 }); wobble({ type: 'sine', f: 300, f2: 1400, dur: D, vol: 0.09, rate: 22, depth: 60 });
      noise({ ft: 'bandpass', f1: 300, f2: 3600, dur: D, vol: 0.1, q: 1.2 });
      let d = 0, gap = 0.6; for (let i = 0; i < 20 && d < D - 0.1; i++) { tone({ type: 'sine', f: 78, f2: 40, dur: 0.11, vol: 0.3 + i * 0.012, t: t + d }); tone({ type: 'sine', f: 64, f2: 36, dur: 0.1, vol: 0.22, t: t + d + 0.13 }); d += gap; gap = Math.max(0.17, gap * 0.88); } },
    // the payoffs: YES = a bright rising fanfare with a sparkle on top; AWW = a sad trombone, wah-wah-wahhh
    slotyes: () => { const t = ctx.currentTime;
      [523, 659, 784, 1047, 1319, 1568].forEach((f, i) => { tone({ type: 'pulse', duty: 0.25, f, dur: 0.16, vol: 0.13, t: t + i * 0.07 }); tone({ type: 'triangle', f: f / 2, dur: 0.18, vol: 0.12, t: t + i * 0.07 }); });
      [1047, 1319, 1568].forEach(f => tone({ type: 'square', f, dur: 0.9, vol: 0.05, t: t + 0.45 }));
      wobble({ type: 'sine', f: 2100, f2: 2600, dur: 0.9, vol: 0.06, rate: 16, depth: 120 });
      noise({ ft: 'highpass', f1: 3000, f2: 9000, dur: 0.6, vol: 0.06, t: t + 0.4 }); },
    slotaww: () => { const t = ctx.currentTime;
      [[392, 0, 0.32], [370, 0.36, 0.32], [349, 0.72, 0.32], [330, 1.08, 0.95]].forEach(([f, d, dur], i) => wobble({ type: 'sawtooth', f, f2: i === 3 ? f * 0.92 : f * 0.97, dur, vol: 0.14, rate: i === 3 ? 6 : 0.1, depth: i === 3 ? 10 : 0, lp: 1100, t: t + d })); },
    cackle:  () => { for (let i = 0; i < 6; i++) tone({ type: 'square', f: 520 - i * 40 + (i % 2) * 90, f2: 380 - i * 30, dur: 0.09, vol: 0.12, t: ctx.currentTime + i * 0.13 }); },   // "NYEH-HEH-HEH-HEH"
    growl:   () => { wobble({ type: 'sawtooth', f: 90, f2: 70, dur: 0.45, vol: 0.2, rate: 25, depth: 18, lp: 700 }); },
    beat:    () => { tone({ type: 'sine', f: 70, f2: 40, dur: 0.12, vol: 0.4 }); tone({ type: 'sine', f: 62, f2: 38, dur: 0.12, vol: 0.3, t: ctx.currentTime + 0.18 }); },   // low-health heartbeat
    combo:   () => arp([660, 990], 0.04, { type: 'pulse', duty: 0.25, vol: 0.08 }),
    blip:    () => tone({ type: 'pulse', duty: 0.5, f: 740 + Math.random() * 120, dur: 0.025, vol: 0.035 }),     // caption typewriter
    // the Phantom Milkmaid: a high, warbling, crunchy 16-bit wail; her churn hitting the ground; her laser cage locking on
    wail:    () => { wobble({ type: 'square', f: 1250, f2: 620, dur: 0.75, vol: 0.07, rate: 7, depth: 90 }); wobble({ type: 'square', f: 1262, f2: 640, dur: 0.75, vol: 0.05, rate: 5.5, depth: 70 }); noise({ ft: 'bandpass', f1: 2400, f2: 1200, dur: 0.6, vol: 0.05 }); },
    churnclang: () => { tone({ type: 'square', f: 170, f2: 55, dur: 0.5, vol: 0.32 }); tone({ type: 'square', f: 523, f2: 500, dur: 0.6, vol: 0.09 }); tone({ type: 'square', f: 787, f2: 760, dur: 0.45, vol: 0.07 }); tone({ type: 'triangle', f: 1310, f2: 1290, dur: 0.35, vol: 0.06 }); noise({ ft: 'lowpass', f1: 1800, f2: 120, dur: 0.35, vol: 0.35 }); },
    zap:     () => { tone({ type: 'sawtooth', f: 1600, f2: 200, dur: 0.25, vol: 0.12 }); tone({ type: 'square', f: 90, f2: 60, dur: 0.3, vol: 0.12 }); },
    alarm:   () => { for (let i = 0; i < 3; i++) tone({ type: 'square', f: 880, f2: 620, dur: 0.18, vol: 0.09, t: ctx.currentTime + i * 0.24 }); },
    shine:   () => arp([1320, 1760, 2640], 0.05, { type: 'pulse', duty: 0.125, vol: 0.08 }),
    ufoFly:  () => tone({ type: 'sawtooth', f: 1100, f2: 180, dur: 0.85, vol: 0.1 }),
    crash:   () => { noise({ f1: 3200, f2: 90, dur: 0.9, vol: 0.6 }); tone({ type: 'sawtooth', f: 95, f2: 32, dur: 0.7, vol: 0.5 }); },
    squeak:  () => arp([1500, 2200], 0.05, { type: 'square', vol: 0.1 }),
    bubble:  () => { const t0 = ctx.currentTime; for (let i = 0; i < 3; i++) { const f = 260 + Math.random() * 380; tone({ type: 'sine', f, f2: f * 2.6, dur: 0.07, vol: 0.09, t: t0 + i * 0.045 + Math.random() * 0.02 }); } },   // swimming: little rising sine blips
    fishpop: () => { const t0 = ctx.currentTime; tone({ type: 'sine', f: 520, f2: 1400, dur: 0.08, vol: 0.16, t: t0 }); tone({ type: 'square', f: 1300, f2: 2100, dur: 0.05, vol: 0.06, t: t0 + 0.05 }); noise({ ft: 'highpass', f1: 3000, dur: 0.04, vol: 0.08 }); },   // a juicy pop
    beam:    () => wobble({ type: 'sine', f: 330, f2: 520, dur: 1.3, vol: 0.16, rate: 9, depth: 70 }),
    moo:     () => wobble({ type: 'sawtooth', f: 150, f2: 98, dur: 1.0, vol: 0.22, rate: 6, depth: 7, lp: 900 }),
    whoosh:  () => noise({ f1: 400, f2: 4000, dur: 0.7, vol: 0.28, q: 0.5 }),
    // gravity flip (gflip.js): a warning pip, then a rising chip sweep as the world turns over, and a falling one as it turns back
    gfbeep:    () => { tone({ type: 'square', f: 988, dur: 0.07, vol: 0.08 }); tone({ type: 'square', f: 1319, dur: 0.07, vol: 0.07, t: ctx.currentTime + 0.09 }); },
    gflip:     () => { const t = ctx.currentTime; for (let i = 0; i < 6; i++) tone({ type: 'pulse', duty: 0.25, f: 262 * Math.pow(1.26, i), f2: 262 * Math.pow(1.26, i + 1), dur: 0.09, vol: 0.08, t: t + i * 0.07 }); wobble({ type: 'sine', f: 300, f2: 1200, dur: 0.6, vol: 0.08, rate: 14, depth: 60 }); },
    gflipBack: () => { const t = ctx.currentTime; for (let i = 0; i < 6; i++) tone({ type: 'pulse', duty: 0.25, f: 1046 / Math.pow(1.26, i), f2: 1046 / Math.pow(1.26, i + 1), dur: 0.09, vol: 0.08, t: t + i * 0.07 }); wobble({ type: 'sine', f: 1200, f2: 300, dur: 0.6, vol: 0.08, rate: 14, depth: 60 }); },
    sigh:    () => noise({ f1: 1400, f2: 260, dur: 0.9, vol: 0.14, q: 0.6 }),
    clang:   () => { tone({ type: 'square', f: 820, f2: 300, dur: 0.1, vol: 0.14 }); noise({ ft: 'highpass', f1: 4000, dur: 0.05, vol: 0.12 }); },
    stretch: () => tone({ type: 'sine', f: 180, f2: 900, dur: 0.32, vol: 0.2 }),
    grind:   () => { for (let i = 0; i < 7; i++) tone({ type: 'square', f: 140 + (i % 2) * 20, dur: 0.035, vol: 0.13, t: ctx.currentTime + i * 0.13 }); },
    hiss:    () => noise({ ft: 'highpass', f1: 3000, dur: 0.7, vol: 0.26, q: 0.4 }),
    // the gun JAMS with cheese: the motor chokes (blips slowing and sinking), a wet squelch as it plugs, a thunk, then steam
    jam:     () => { const t = ctx.currentTime; let at = 0;
      for (let i = 0; i < 6; i++) { tone({ type: 'square', f: 300 - i * 34, f2: 240 - i * 34, dur: 0.05, vol: 0.17, t: t + at }); noise({ f1: 1800 - i * 200, dur: 0.03, vol: 0.12, t: t + at }); at += 0.05 + i * 0.022; }
      noise({ f1: 1100, f2: 180, dur: 0.26, vol: 0.4, q: 2.5, t: t + at }); tone({ type: 'sine', f: 260, f2: 70, dur: 0.22, vol: 0.3, t: t + at });
      tone({ type: 'triangle', f: 90, f2: 40, dur: 0.3, vol: 0.5, t: t + at + 0.16 });
      noise({ ft: 'highpass', f1: 2200, f2: 5200, dur: 0.9, vol: 0.2, q: 0.4, t: t + at + 0.24 }); },
    // the slot machine's party noises
    coin:    () => { const t = ctx.currentTime; tone({ type: 'square', f: 1976, dur: 0.04, vol: 0.06, t }); tone({ type: 'square', f: 2637, dur: 0.08, vol: 0.06, t: t + 0.04 }); },
    ding:    () => { arp([1047, 1568], 0.06, { type: 'triangle', vol: 0.16 }); },
    bells:   () => { const t = ctx.currentTime; [1047, 1319, 1568, 2093, 1568, 2093, 2637].forEach((f, i) => tone({ type: 'triangle', f, dur: 0.22, vol: 0.13, t: t + i * 0.06 })); noise({ ft: 'highpass', f1: 6000, dur: 0.6, vol: 0.05, t: t + 0.1 }); },
    moo:     () => { const t = ctx.currentTime; tone({ type: 'sawtooth', f: 160, f2: 120, dur: 0.55, vol: 0.09, t, sustain: true }); tone({ type: 'sawtooth', f: 165, f2: 118, dur: 0.55, vol: 0.06, t }); tone({ type: 'sine', f: 520, f2: 880, dur: 0.12, vol: 0.08, t: t + 0.5 }); },
    honk:    () => { const t = ctx.currentTime; tone({ type: 'square', f: 330, dur: 0.35, vol: 0.12, t, sustain: true }); tone({ type: 'square', f: 415, dur: 0.35, vol: 0.1, t, sustain: true }); },
    splash:  () => { noise({ f1: 2400, f2: 500, dur: 0.6, vol: 0.32, q: 1.2 }); tone({ type: 'sine', f: 300, f2: 60, dur: 0.4, vol: 0.35 }); },
    clunk:   () => { tone({ type: 'triangle', f: 95, f2: 45, dur: 0.28, vol: 0.5 }); noise({ f1: 600, dur: 0.08, vol: 0.3 }); },
    powercut: () => { const t = ctx.currentTime;   // lights out: a buzzing hum winds down, a relay clacks, then the big breaker THUNK
      tone({ type: 'sawtooth', f: 120, f2: 30, dur: 0.9, vol: 0.12, t }); tone({ type: 'square', f: 240, f2: 50, dur: 0.8, vol: 0.06, t });
      noise({ f1: 2400, dur: 0.04, vol: 0.25, t: t + 0.2 }); noise({ f1: 2000, dur: 0.04, vol: 0.2, t: t + 0.45 });
      tone({ type: 'triangle', f: 80, f2: 32, dur: 0.4, vol: 0.55, t: t + 0.85 }); noise({ f1: 500, dur: 0.12, vol: 0.35, t: t + 0.85 }); },
    powerup:  () => { const t = ctx.currentTime;   // lights back on: a clack and a rising generator hum
      noise({ f1: 2200, dur: 0.05, vol: 0.25, t }); tone({ type: 'sawtooth', f: 40, f2: 140, dur: 0.7, vol: 0.1, t: t + 0.05 });
      arp([392, 523, 659, 784], 0.07, { type: 'square', vol: 0.08 }); },
    reveal:  () => {
      arp([392, 494, 587, 784, 988], 0.09, { type: 'square', vol: 0.14 });
      [523, 659, 784].forEach(f => tone({ type: 'pulse', duty: 0.25, f, dur: 0.9, vol: 0.09, t: ctx.currentTime + 0.45, sustain: true }));
    }
  };

  function sfx(name, v) {
    if (v !== undefined) SFX._ch = v;
    if (!ctx || muted || ctx.state !== 'running') return;
    const now = ctx.currentTime, gap = MIN_GAP[name] || 0;
    if (gap && last[name] && now - last[name] < gap) return;
    last[name] = now;
    const fn = SFX[name];
    if (fn) fn();
  }

  function jet(on) {
    if (!ctx) return;
    const t = ctx.currentTime;
    if (on && !jetNode && !muted) {
      const src = ctx.createBufferSource();
      src.buffer = noiseBuf; src.loop = true;
      const f = ctx.createBiquadFilter();
      f.type = 'bandpass'; f.frequency.value = 650; f.Q.value = 0.6;
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(0.13, t + 0.05);
      src.connect(f); f.connect(g); g.connect(sfxBus); src.start(t);
      jetNode = { src, g };
    } else if (!on && jetNode) {
      jetNode.g.gain.cancelScheduledValues(t);
      jetNode.g.gain.setValueAtTime(Math.max(0.0001, jetNode.g.gain.value), t);
      jetNode.g.gain.linearRampToValueAtTime(0.0001, t + 0.08);
      jetNode.src.stop(t + 0.1);
      jetNode = null;
    }
  }

  // a DISTORTED GUITAR for the metal tracks: detuned saws (a power chord: root, fifth, octave) through a drive
  // and a tanh clipper, then a cab-ish low-pass. Short notes are palm-muted (darker and choked).
  let distCurve = null;
  function guitar(o) {
    const t = o.t != null ? o.t : ctx.currentTime;
    if (!distCurve) { const n = 1024; distCurve = new Float32Array(n); for (let i = 0; i < n; i++) { const x = i / (n - 1) * 2 - 1; distCurve[i] = Math.tanh(x * 3.4); } }
    const pre = ctx.createGain(), hp = ctx.createBiquadFilter(), sh = ctx.createWaveShaper(), lp = ctx.createBiquadFilter(), out = ctx.createGain();
    sh.curve = distCurve; pre.gain.value = o.drive || 5;
    hp.type = 'highpass'; hp.frequency.value = 80;
    lp.type = 'lowpass'; lp.frequency.value = o.pm ? 1000 : 3000; lp.Q.value = 1.1;
    const v = o.vol, len = o.pm ? Math.min(o.dur, 0.085) : o.dur;
    out.gain.setValueAtTime(0.0001, t); out.gain.linearRampToValueAtTime(v, t + 0.004);
    out.gain.setValueAtTime(v, t + Math.max(0.006, len * 0.7)); out.gain.exponentialRampToValueAtTime(0.0001, t + len + 0.05);
    for (const iv of (o.chord || [0])) for (const det of [-8, 8]) {
      const osc = ctx.createOscillator(); osc.type = 'sawtooth'; osc.frequency.setValueAtTime(o.f * Math.pow(2, iv / 12), t); osc.detune.value = det;
      if (o.bend) osc.frequency.exponentialRampToValueAtTime(o.f * Math.pow(2, (iv + o.bend) / 12), t + Math.min(0.12, len));
      osc.connect(pre); osc.start(t); osc.stop(t + len + 0.08);
    }
    pre.connect(hp); hp.connect(sh); sh.connect(lp); lp.connect(out); out.connect(o.bus || sfxBus);
  }

  // a WOOZY lead for the swamp: two slightly detuned reedy pulses that scoop up into the note from a little below,
  // and a slow wobble that creeps in on the long ones
  function wob(o) {
    const t = o.t, f = o.f, d = o.dur, g = ctx.createGain(), lp = ctx.createBiquadFilter();
    lp.type = 'lowpass'; lp.frequency.value = 2600; lp.Q.value = 2;
    g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(o.vol, t + 0.02); g.gain.setValueAtTime(o.vol, t + Math.max(0.03, d - 0.05)); g.gain.linearRampToValueAtTime(0.0001, t + d);
    const lfo = ctx.createOscillator(), lg = ctx.createGain(); lfo.frequency.value = 4.6; lg.gain.setValueAtTime(0, t); lg.gain.linearRampToValueAtTime(f * 0.018, t + Math.min(d, 0.35));
    lfo.connect(lg);
    for (const [duty, det, v] of [[0.25, -7, 1], [0.5, 7, 0.55]]) {
      const osc = ctx.createOscillator(), og = ctx.createGain(); osc.setPeriodicWave(pulseWave(duty)); osc.detune.value = det; og.gain.value = v;
      osc.frequency.setValueAtTime(f * 0.94, t); osc.frequency.exponentialRampToValueAtTime(f, t + 0.06);
      lg.connect(osc.frequency); osc.connect(og); og.connect(lp); osc.start(t); osc.stop(t + d + 0.05);
    }
    lfo.start(t); lfo.stop(t + d + 0.05); lp.connect(g); g.connect(o.bus || sfxBus);
  }

  // the GHOST lead (16-bit style): two thin pulses, a hair apart, that swoop up into each note and waver, the waver
  // deepening as it's held - a chip-tune theremin
  function ghost(o) {
    const t = o.t, f = o.f, d = o.dur, g = ctx.createGain();
    const lfo = ctx.createOscillator(), lg = ctx.createGain(); lfo.frequency.value = 5.4; lg.gain.setValueAtTime(f * 0.004, t); lg.gain.linearRampToValueAtTime(f * 0.022, t + Math.min(d, 1));
    lfo.connect(lg);
    for (const [duty, det, v] of [[0.25, -6, 1], [0.125, 6, 0.6]]) {
      const q = ctx.createOscillator(), qg = ctx.createGain(); q.setPeriodicWave(pulseWave(duty)); q.detune.value = det; qg.gain.value = v;
      q.frequency.setValueAtTime(f * 0.89, t); q.frequency.exponentialRampToValueAtTime(f, t + 0.12);
      lg.connect(q.frequency); q.connect(qg); qg.connect(g); q.start(t); q.stop(t + d + 0.05);
    }
    g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(o.vol, t + 0.05); g.gain.setValueAtTime(o.vol * 0.8, t + Math.max(0.1, d - 0.15)); g.gain.linearRampToValueAtTime(0.0001, t + d);
    lfo.start(t); lfo.stop(t + d + 0.05); g.connect(o.bus || sfxBus);
  }
  // the CHOIR pad (16-bit style): a soft square and a triangle an octave down, slow to swell, slow to fade, with a gentle
  // chorus wobble - the 'aah' pad off an old console
  function choir(o) {
    const t = o.t, f = o.f, d = o.dur, g = ctx.createGain(), lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 2200;
    const lfo = ctx.createOscillator(), lg = ctx.createGain(); lfo.frequency.value = 3.1; lg.gain.value = f * 0.006; lfo.connect(lg);
    for (const [w, mul, det, v] of [['p50', 1, -5, 0.8], ['p50', 1, 5, 0.6], ['triangle', 0.5, 0, 1.1]]) {
      const q = ctx.createOscillator(), qg = ctx.createGain(); if (w === 'p50') q.setPeriodicWave(pulseWave(0.5)); else q.type = w;
      q.frequency.value = f * mul; q.detune.value = det; qg.gain.value = v; lg.connect(q.frequency); q.connect(qg); qg.connect(lp); q.start(t); q.stop(t + d + 0.3);
    }
    g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(o.vol, t + Math.min(0.5, d * 0.35)); g.gain.setValueAtTime(o.vol, t + Math.max(0.5, d - 0.35)); g.gain.linearRampToValueAtTime(0.0001, t + d + 0.25);
    lfo.start(t); lfo.stop(t + d + 0.3); lp.connect(g); g.connect(o.bus || sfxBus);
  }

  // ------------------------------------------------------------ music (tiny tracker)
  const NOTE = { C: 0, 'C#': 1, Db: 1, D: 2, 'D#': 3, Eb: 3, E: 4, F: 5, 'F#': 6, Gb: 6, G: 7, 'G#': 8, Ab: 8, A: 9, 'A#': 10, Bb: 10, B: 11 };
  function midi(tok) {
    if (/^\d+$/.test(tok)) return +tok;
    const m = /^([A-G][#b]?)(-?\d)$/.exec(tok);
    return 12 * (+m[2] + 1) + NOTE[m[1]];
  }
  function parseNotes(str) {
    const events = [];
    let step = 0;
    for (const tok of str.trim().split(/\s+/)) {
      const [n, l] = tok.split(':');
      const len = +(l || 1);
      if (n !== '-') events.push({ step, note: midi(n), len });
      step += len;
    }
    return { events, steps: step };
  }
  function parseDrums(str) {
    const events = [];
    for (let i = 0; i < str.length; i++) if (str[i] !== '.') events.push({ step: i, d: str[i] });
    return { events, steps: str.length };
  }
  function build(def) {
    const chans = def.ch.map(c => {
      const p = c.drums ? parseDrums(c.p) : parseNotes(c.p);
      const by = {};
      p.events.forEach(e => { (by[e.step] = by[e.step] || []).push(e); });
      let byAlt = null;
      if (c.alt) { byAlt = {}; parseNotes(c.alt).events.forEach(e => { (byAlt[e.step] = byAlt[e.step] || []).push(e); }); }   // an alternate take on the melody
      return Object.assign({}, c, { steps: p.steps, by, byAlt });
    });
    return { bpm: def.bpm, tempo: def.tempo || null, swing: def.swing || 0, loop: def.loop !== false, hook: !!def.hook, chans, total: Math.max(...chans.map(c => c.steps)) };
  }
  // a SONG: named sections played in an order ('ABACB'), each one a little track of its own
  function song(def) {
    const secs = {};
    for (const k of new Set(def.order.split(''))) secs[k] = build(Object.assign({ bpm: def.bpm, swing: def.swing }, def[k]));
    return { song: true, bpm: def.bpm, loop: true, order: def.order.split(''), secs };
  }

  const J = (...a) => a.join(' ');
  const bassBar = r => `${r}:2 ${r}:2 ${r + 12}:2 ${r}:2 ${r}:2 ${r}:2 ${r + 12}:2 ${r}:2`;
  const arpBar = c => (`${c[0]}:1 ${c[1]}:1 ${c[2]}:1 ${c[1]}:1 `).repeat(4).trim();
  const Am = [57, 60, 64], F = [53, 57, 60], G = [55, 59, 62], E = [52, 56, 59], Em = [52, 55, 59], C = [48, 52, 55], D = [50, 54, 57];

  const TRACKS = {
    // Level 1: driving A-minor chase
    // (v3.96: a SONG now - verse, chorus, verse, breakdown, chorus: about a minute before it comes round, and never
    // quite the same twice)
    level1: song({ bpm: 142, order: 'ABACB',
      A: { ch: [                                                          // the verse: the A-minor chase
        { p: J('A4:2 C5:2 E5:2 A5:2 G5:4 E5:4', 'D5:2 E5:2 G5:2 E5:2 C5:4 -:4', 'C5:2 F5:2 A5:2 F5:2 E5:4 C5:4', 'B4:2 D5:2 G5:2 D5:2 B4:4 -:2 D5:2',
                'E5:2 E5:2 A5:2 B5:2 C6:4 A5:4', 'G5:2 A5:2 G5:2 E5:2 D5:4 C5:4', 'A5:2 G5:2 F5:2 E5:2 F5:4 A5:4', 'G#5:2 B5:2 E5:2 G#5:2 B5:4 -:4'),
          alt: J('A4:4 E5:4 A5:2 G5:2 E5:4', 'D5:4 G5:4 E5:2 D5:2 C5:4', 'C5:4 A5:4 F5:2 E5:2 C5:4', 'B4:2 D5:2 G5:4 B5:4 -:2 G5:2',
                 'E5:1 E5:1 E5:2 A5:2 B5:2 C6:2 B5:2 A5:4', 'G5:4 E5:2 G5:2 D5:2 E5:2 C5:4', 'F5:2 A5:2 C6:4 A5:2 F5:2 A5:4', 'E5:2 G#5:2 B5:2 E6:2 B5:4 -:4'),
          w: 'pulse', duty: 0.5, vol: 0.15, gate: 0.85 },
        { p: J(arpBar(Am), arpBar(Am), arpBar(F), arpBar(G), arpBar(Am), arpBar(Am), arpBar(F), arpBar(E)), w: 'pulse', duty: 0.25, vol: 0.07, pluck: true, gate: 1 },
        { p: J(bassBar(45), bassBar(45), bassBar(41), bassBar(43), bassBar(45), bassBar(45), bassBar(41), bassBar(40)), w: 'triangle', vol: 0.32, gate: 0.8 },
        { drums: true, p: 'k.h.s.h.kkh.s.h.', vol: 1 }
      ] },
      B: { hook: true, ch: [                                              // the chorus: up high, long notes, F G Am
        { p: J('A5:4 C6:4 A5:4 F5:4', 'B5:4 D6:4 B5:4 G5:4', 'C6:6 B5:2 A5:4 E5:4', 'A5:8 -:4 E5:2 G5:2',
                'A5:4 C6:4 F5:4 A5:4', 'G5:4 B5:4 D6:4 B5:4', 'E6:6 D6:2 B5:4 G#5:4', 'E5:2 G#5:2 B5:2 E6:2 D6:2 B5:2 G#5:2 E5:2'),
          alt: J('A5:2 A5:2 C6:4 A5:2 G5:2 F5:4', 'B5:2 B5:2 D6:4 B5:2 A5:2 G5:4', 'C6:4 E6:4 C6:2 B5:2 A5:4', 'A5:6 G5:2 E5:4 -:4',
                 'F5:2 A5:2 C6:4 A5:2 C6:2 F6:4', 'G5:2 B5:2 D6:4 B5:2 D6:2 G6:4', 'E6:4 B5:4 G#5:4 B5:4', 'E6:8 B5:2 G#5:2 E5:4'),
          w: 'pulse', duty: 0.25, vol: 0.16, gate: 0.92 },
        { p: J(arpBar(F), arpBar(G), arpBar(Am), arpBar(Am), arpBar(F), arpBar(G), arpBar(E), arpBar(E)), w: 'pulse', duty: 0.25, vol: 0.07, pluck: true, gate: 1 },
        { p: J(bassBar(41), bassBar(43), bassBar(45), bassBar(45), bassBar(41), bassBar(43), bassBar(40), bassBar(40)), w: 'triangle', vol: 0.32, gate: 0.8 },
        { drums: true, p: 'k.h.s.h.k.k.s.hs', vol: 1 }
      ] },
      C: { ch: [                                                          // the breakdown: it all drops away, then builds back
        { p: J('A4:8 -:8', 'C5:8 A4:8', 'C5:8 -:8', 'E5:4 D5:4 C5:4 B4:4'), w: 'pulse', duty: 0.5, vol: 0.12, gate: 0.9 },   // (v3.247: bar 2 used to be a whole bar of rest - near silence on a phone)
        { p: J(arpBar(Am), arpBar(F), arpBar(G), arpBar(E)), w: 'pulse', duty: 0.25, vol: 0.1, pluck: true, keep: true, gate: 1 },   // (keep: without it a calm wave left only bass a phone can't play)
        { p: J('45:8 45:8', '41:8 41:8', '43:8 43:8', '40:4 40:4 40:2 40:2 40:2 40:2'), w: 'triangle', vol: 0.34, gate: 0.9 },
        { drums: true, p: 'k.......k.......' + 'k.......k.....s.' + 'k...h...k...h...' + 'k...k...k.k.kkss', vol: 0.9 }
      ] } }),

    // Boss: faster, nastier E minor
    boss: build({ bpm: 164, ch: [
      { p: J('E5:1 E5:1 -:1 G5:1 E5:2 B4:2 E5:1 E5:1 -:1 G5:1 F#5:2 D5:2', 'E5:1 E5:1 -:1 G5:1 B5:2 A5:2 G5:2 F#5:2 E5:2 -:2',
              'C5:1 C5:1 -:1 E5:1 C5:2 G4:2 C5:1 C5:1 -:1 E5:1 D5:2 B4:2', 'D5:1 D5:1 -:1 F#5:1 A5:2 F#5:2 D6:4 -:2 A5:2'),
        w: 'pulse', duty: 0.25, vol: 0.17, gate: 0.8 },
      { p: J(arpBar(Em), arpBar(Em), arpBar(C), arpBar(D)), w: 'pulse', duty: 0.125, vol: 0.07, pluck: true, gate: 1 },
      { p: J(bassBar(40), bassBar(40), bassBar(36), bassBar(38)), w: 'triangle', vol: 0.34, gate: 0.8 },
      { drums: true, p: 'k.hks.hkk.hks.hs', vol: 1 }
    ] }),

    // Stinger at the start of every level: the rats snatch Bessie. Rising chromatic dread, a moo-wobble, a stomp.
    stinger: build({ bpm: 152, loop: false, ch: [
      { p: 'A3:1 A#3:1 B3:1 C4:1 C#4:1 D4:1 D#4:1 E4:1 F4:1 F#4:1 G4:1 G#4:1 A4:4 E5:3 D#5:1 E5:3 D#5:1 E5:2 B4:2 A4:8',
        w: 'pulse', duty: 0.25, vol: 0.2, gate: 0.85 },
      { p: 'A4:1 A#4:1 B4:1 C5:1 C#5:1 D5:1 D#5:1 E5:1 F5:1 F#5:1 G5:1 G#5:1 A5:4 -:20', w: 'pulse', duty: 0.125, vol: 0.07, gate: 0.8 },
      { p: 'A2:2 A2:2 A2:2 A2:2 A2:2 A2:2 A2:2 A2:2 F2:4 E2:4 A2:12', w: 'triangle', vol: 0.36, gate: 0.85 },
      { drums: true, p: 'k.k.s.k.k.k.s.sk' + 'k.k.s.k.k.k.s.sk' + 'k...', vol: 0.9 }
    ] }),

    // Level 2: GORGONZOLA GULCH - a lazy, swung swamp-blues shuffle in D minor (v3.235). A woozy lead that scoops up into
    // every note and wobbles on the long ones, a banjo picking the chords, a walking boogie bass, washboard and frog
    // croaks for drums; verse, chorus, verse, a murky breakdown (bubbles and frogs) and the chorus again.
    level2: song({ bpm: 98, swing: 0.34, order: 'ABACB',
      A: { ch: [
        { p: J('D5:3 F5:1 A5:4 G5:2 F5:2 D5:4', 'F5:2 G5:2 G#5:1 A5:3 C6:4 A5:4', 'G5:3 A#5:1 D6:4 C6:2 A#5:2 G5:4', 'A5:2 G5:2 F5:2 D5:2 F5:4 -:4',
                'E5:3 G5:1 C#6:4 A#5:2 A5:2 G5:4', 'D6:2 C6:2 A#5:2 G5:2 A#5:4 -:2 G5:2', 'A5:3 F5:1 D5:2 F5:2 G#5:2 A5:2 F5:4', 'E5:2 F5:2 E5:2 C#5:2 D5:6 -:2'),
          alt: J('D5:2 D5:2 F5:2 A5:2 G5:4 F5:4', 'G#5:2 A5:6 C6:2 A5:2 G5:4', 'A#5:2 A#5:2 D6:4 A#5:2 G5:2 A#5:4', 'A5:4 F5:4 D5:4 -:4',
                 'C#6:2 E6:2 C#6:2 A5:2 G5:4 E5:4', 'A#5:4 D6:4 C6:2 A#5:2 G5:4', 'F5:2 A5:2 C6:2 A5:2 G#5:2 G5:2 F5:4', 'E5:4 C#5:4 D5:8'),
          w: 'wob', vol: 0.13, gate: 0.9 },
        { p: J(arpBar([62, 65, 69]), arpBar([62, 65, 69]), arpBar([55, 58, 62]), arpBar([62, 65, 69]), arpBar([57, 61, 64]), arpBar([55, 58, 62]), arpBar([62, 65, 69]), arpBar([57, 61, 64])), w: 'pulse', duty: 0.125, vol: 0.055, pluck: true, gate: 0.5 },
        { p: J(...['D2 F2 A2 C3', 'D2 F2 A2 C3', 'G2 A#2 D3 F3', 'D2 F2 A2 C3', 'A2 C#3 E3 G3', 'G2 A#2 D3 F3', 'D2 F2 A2 C3', 'A2 C#3 E3 C#3'].map(q => q.split(' ').map(n => n + ':2').join(' ') + ' ' + q.split(' ').reverse().map(n => n + ':2').join(' '))), w: 'triangle', vol: 0.34, gate: 0.75 },
        { drums: true, p: 'k.w.s.w.k.wks.w.' + 'k.w.s.w.k.wks.wf' + 'k.w.s.w.k.wks.w.' + 'k.w.s.wbk.wks.fs', vol: 0.9 }
      ] },
      B: { hook: true, ch: [                                              // the chorus: the long notes, Gm Dm A7 Dm
        { p: J('A#5:4 D6:4 C6:4 A#5:4', 'A5:6 F5:2 D5:8', 'C#6:4 E6:4 D6:2 C#6:2 A5:4', 'D6:8 -:4 A5:2 C6:2',
                'D6:4 A#5:4 G5:4 A#5:4', 'A5:4 F5:2 A5:2 D6:8', 'E6:3 D6:1 C#6:4 A#5:4 G5:4', 'A5:4 F5:4 D5:8'),
          alt: J('G5:2 A#5:2 D6:4 C6:2 A#5:2 G5:4', 'F5:2 A5:2 D6:4 C6:2 A5:2 F5:4', 'E5:2 A5:2 C#6:4 E6:4 C#6:4', 'D6:4 C6:2 A5:2 F5:4 A5:4',
                 'A#5:4 G5:2 A#5:2 D6:4 F6:4', 'F6:4 D6:4 A5:4 D6:4', 'C#6:2 E6:2 G6:4 E6:2 C#6:2 A5:4', 'D6:8 -:8'),
          w: 'wob', vol: 0.14, gate: 0.95 },
        { p: J(arpBar([55, 58, 62]), arpBar([62, 65, 69]), arpBar([57, 61, 64]), arpBar([62, 65, 69]), arpBar([55, 58, 62]), arpBar([62, 65, 69]), arpBar([57, 61, 64]), arpBar([62, 65, 69])), w: 'pulse', duty: 0.125, vol: 0.055, pluck: true, gate: 0.5 },
        { p: J(...['G2 A#2 D3 F3', 'D2 F2 A2 C3', 'A2 C#3 E3 G3', 'D2 F2 A2 C3', 'G2 A#2 D3 F3', 'D2 F2 A2 C3', 'A2 C#3 E3 G3', 'D2 A2 D3 A2'].map(q => q.split(' ').map(n => n + ':2').join(' ') + ' ' + q.split(' ').reverse().map(n => n + ':2').join(' '))), w: 'triangle', vol: 0.34, gate: 0.75 },
        { drums: true, p: 'k.w.s.wwk.wks.ws' + 'k.w.s.wwk.wks.wf', vol: 1 }
      ] },
      C: { ch: [                                                          // the breakdown: murk, bubbles, frogs, then it creeps back in
        { p: J('D5:8 -:8', 'F5:4 G#5:4 A5:8', 'D6:8 A5:8', 'C6:2 A5:2 G5:2 F5:2 E5:4 -:4'), w: 'wob', vol: 0.11, gate: 0.95 },   // (v3.247: bar 3 was a whole bar of rest)
        { p: J(arpBar([62, 65, 69]), arpBar([55, 58, 62]), arpBar([62, 65, 69]), arpBar([57, 61, 64])), w: 'pulse', duty: 0.125, vol: 0.07, pluck: true, keep: true, gate: 0.5 },
        { p: J('D2:8 D2:8', 'G2:8 G2:8', 'D2:8 D2:8', 'A2:4 A2:4 A2:2 A2:2 A2:2 A2:2'), w: 'triangle', vol: 0.34, gate: 0.9 },
        { drums: true, p: 'f.....b.....f...' + '..b...f.b.......' + 'f.....b...f.b...' + 'k...k...k.k.kkss', vol: 0.9 }
      ] } }),

    // the Frozen Feta Fjords (the old level-2 loop: a woozy minor-key tune)
    icefjord: build({ bpm: 120, ch: [
      { p: J('D5:2 -:1 C#5:1 D5:2 F5:2 A5:4 G5:2 F5:2', 'E5:2 -:1 D#5:1 E5:2 G5:2 A#5:4 A5:2 G5:2', 'F5:2 -:1 E5:1 F5:2 A5:2 C6:4 A#5:2 A5:2', 'G5:2 F5:2 E5:2 D5:2 C#5:4 D5:4'),
        w: 'pulse', duty: 0.125, vol: 0.22, gate: 0.85 },
      { p: J(arpBar([50, 53, 57]), arpBar([52, 55, 59]), arpBar([53, 57, 60]), arpBar([55, 58, 62])), w: 'pulse', duty: 0.5, vol: 0.08, pluck: true, gate: 1 },
      { p: J(bassBar(38), bassBar(40), bassBar(41), bassBar(43)), w: 'triangle', vol: 0.34, gate: 0.8 },
      { drums: true, p: 'k...s...k.k.s...', vol: 0.85 }
    ] }),

    // Level 3: The Great Grater, clanking industrial E minor
    level3: build({ bpm: 134, ch: [
      { p: J('E5:1 -:1 E5:1 -:1 G5:2 E5:2 D5:1 -:1 D5:1 -:1 B4:2 -:2', 'E5:1 -:1 E5:1 -:1 G5:2 E5:2 F#5:1 -:1 F#5:1 -:1 A5:2 -:2',
              'C5:1 -:1 C5:1 -:1 E5:2 C5:2 B4:1 -:1 B4:1 -:1 G4:2 -:2', 'D5:1 -:1 D5:1 -:1 F#5:2 D5:2 B4:4 -:2 A4:2'),
        w: 'pulse', duty: 0.25, vol: 0.17, gate: 0.6 },
      { p: J(arpBar([52, 55, 59]), arpBar([52, 55, 59]), arpBar([48, 52, 55]), arpBar([50, 54, 57])), w: 'pulse', duty: 0.125, vol: 0.06, pluck: true, gate: 1 },
      { p: J(bassBar(40), bassBar(40), bassBar(36), bassBar(38)), w: 'triangle', vol: 0.34, gate: 0.75 },
      { drums: true, p: 'k.h.s.h.k.h.s.hh', vol: 1 }
    ] }),

    // The Great Grater, METAL: E-minor palm-muted chugs and power chords on a distorted rhythm guitar, a wailing
    // lead, double-kick drums. Layers like the other level tracks (the tremolo picking comes in on wave 2).
    levelmetal: song({ bpm: 172, order: 'AABACB',
      A: { ch: [                                                          // the riff
        { p: J('E2:1 E2:1 E2:1 -:1 E2:1 E2:1 G2:2 E2:1 E2:1 E2:1 -:1 A2:2 G2:2', 'E2:1 E2:1 E2:1 -:1 E2:1 E2:1 A#2:2 A2:2 G2:2 F#2:2 G2:2',
                'C3:2 C3:1 C3:1 -:1 C3:1 C3:2 D3:2 D3:1 D3:1 -:1 D3:1 D3:2', 'E2:1 E2:1 E2:1 E2:1 G2:2 E2:2 A2:2 G2:2 B2:4'),
          w: 'dist', rhythm: true, chord: [0, 7, 12], pm: true, vol: 0.1, drive: 6, gate: 0.95 },
        { p: J('E4:2 G4:2 B4:2 E5:4 D5:2 B4:2 G4:2', 'A4:2 B4:2 C5:2 B4:2 A4:2 G4:2 F#4:4', 'G4:2 A4:2 B4:2 C5:4 B4:2 A4:2 G4:2', 'F#4:2 G4:2 A4:2 B4:6 -:4'),
          alt: J('E5:4 D5:2 B4:2 G4:4 B4:4', 'A4:4 C5:4 B4:2 A4:2 F#4:4', 'G4:4 C5:4 E5:4 D5:4', 'B4:2 D5:2 F#5:2 B5:6 -:4'),
          w: 'dist', chord: [0, 12], vol: 0.09, drive: 9, gate: 0.92 },
        { p: J(...['E5', 'E5', 'C5', 'D5'].map(n => (n + ':1 ').repeat(16).trim())), w: 'pulse', duty: 0.125, vol: 0.05, pluck: true, gate: 0.6 },
        { p: J(bassBar(28), bassBar(28), bassBar(36), bassBar(28)), w: 'triangle', vol: 0.36, gate: 0.7 },
        { drums: true, p: 'c.kks.kkk.kks.kk' + 'k.kks.kkk.kks.ks' + 'k.kks.kkk.kks.kk' + 'kkkks.kkkkkks.ss', vol: 1 }
      ] },
      B: { hook: true, ch: [                                              // the chorus: big ringing chords, half-time, the lead soaring
        { p: J('C3:4 C3:2 C3:2 G2:4 G2:2 G2:2', 'D3:4 D3:2 D3:2 A2:4 A2:2 B2:2', 'C3:4 C3:2 C3:2 G2:4 G2:2 G2:2', 'B2:2 B2:2 B2:2 B2:2 B2:1 B2:1 B2:1 B2:1 B2:1 B2:1 B2:1 B2:1'),
          w: 'dist', rhythm: true, chord: [0, 7, 12], pm: true, vol: 0.1, drive: 6, gate: 0.95 },
        { p: J('E5:6 G5:2 E5:4 D5:4', 'F#5:6 A5:2 F#5:4 E5:4', 'G5:6 E5:2 G5:4 B5:4', 'B5:8 A5:2 G5:2 F#5:2 D#5:2'),
          alt: J('G5:4 E5:4 C5:4 D5:4', 'A5:4 F#5:4 D5:4 E5:4', 'G5:2 E5:2 G5:2 B5:2 C6:4 B5:4', 'B5:4 F#5:4 D#5:2 F#5:2 B5:4'),
          w: 'dist', chord: [0, 12], vol: 0.095, drive: 9, gate: 0.95 },
        { p: J(bassBar(36), bassBar(38), bassBar(36), bassBar(35)), w: 'triangle', vol: 0.36, gate: 0.7 },
        { drums: true, p: 'c.h.s.h.k.h.s.h.' + 'k.h.s.h.k.h.s.h.' + 'k.h.s.h.k.h.s.h.' + 'k.k.s.k.kkkkssss', vol: 1 }
      ] },
      C: { ch: [                                                          // the solo: a gallop underneath, the lead shredding
        { p: J(('E2:2 E2:1 E2:1 ').repeat(4).trim(), ('E2:2 E2:1 E2:1 ').repeat(4).trim(), ('G2:2 G2:1 G2:1 ').repeat(4).trim(), ('A2:2 A2:1 A2:1 ').repeat(4).trim()),
          w: 'dist', rhythm: true, chord: [0, 7, 12], pm: true, vol: 0.095, drive: 6, gate: 0.9 },
        { p: J('E5:1 G5:1 A5:1 B5:1 D6:1 B5:1 A5:1 G5:1 E5:1 G5:1 A5:1 B5:1 D6:1 E6:1 D6:1 B5:1', 'E6:2 D6:1 B5:1 A5:2 G5:1 E5:1 G5:2 A5:2 B5:4',
                'G5:1 B5:1 D6:1 G6:1 D6:1 B5:1 G5:1 B5:1 D6:1 G6:1 D6:1 B5:1 G5:1 D5:1 G5:1 B5:1', 'A5:2 C6:2 E6:4 D6:2 B5:2 E6:4'),
          w: 'dist', chord: [0], vol: 0.09, drive: 10, gate: 0.9 },
        { p: J(bassBar(28), bassBar(28), bassBar(31), bassBar(33)), w: 'triangle', vol: 0.36, gate: 0.7 },
        { drums: true, p: 'kkkkskkkkkkkskkk'.repeat(3) + 'kkkkskkkkkssssss', vol: 1 }
      ] } }),

    // Title screen and menus: heroic fanfare in C major
    // (v3.99: a SONG now, like level 1 - fanfare, a singing middle section, the fanfare again, a quiet bit, then both
    // once more: over a minute before it comes round instead of ten seconds, and the tune varies each pass)
    title: song({ bpm: 126, order: 'ABACAB',
      A: { hook: true, ch: [
        { p: J('C5:2 -:1 C5:1 G4:2 C5:2 E5:4 -:2 D5:2', 'E5:2 -:1 E5:1 D5:2 C5:2 G5:6 -:2',
                'A4:2 -:1 A4:1 C5:2 F5:2 A5:4 G5:2 F5:2', 'E5:2 D5:2 C5:2 D5:2 G4:6 G4:2', 'C5:8 -:8', '-:8 G4:2 A4:2 B4:2 D5:2',
                'C5:2 -:1 C5:1 E5:2 G5:2 C6:4 -:2 B5:2', 'A5:2 -:1 A5:1 G5:2 E5:2 G5:6 -:2'),
          alt: J('C5:4 G4:2 C5:2 E5:2 G5:2 E5:2 D5:2', 'E5:4 D5:2 C5:2 G5:4 E5:2 -:2',
                 'A4:4 C5:2 F5:2 A5:2 C6:2 A5:2 F5:2', 'E5:2 G5:2 E5:2 D5:2 G4:4 B4:2 D5:2', 'C5:8 -:4 E5:2 G5:2', 'C6:8 -:2 A4:2 B4:2 D5:2',
                 'C5:1 C5:1 C5:2 E5:2 G5:2 C6:4 B5:2 G5:2', 'A5:4 G5:2 E5:2 D5:4 G5:4'),
          w: 'pulse', duty: 0.25, vol: 0.18, gate: 0.9 },
        { p: J(arpBar([48, 52, 55]), arpBar([48, 52, 55]), arpBar([53, 57, 60]), arpBar([55, 59, 62]), arpBar([48, 52, 55]), arpBar([55, 59, 62]), arpBar([48, 52, 55]), arpBar([53, 57, 60])), w: 'pulse', duty: 0.125, vol: 0.06, pluck: true, gate: 1 },
        { p: J(bassBar(36), bassBar(36), bassBar(41), bassBar(43), bassBar(36), bassBar(43), bassBar(36), bassBar(41)), w: 'triangle', vol: 0.32, gate: 0.8 },
        { drums: true, p: 'k...s...k.k.s...', vol: 0.9 }
      ] },
      B: { ch: [                                                          // the middle: long singing notes over F G Em Am
        { p: J('A5:4 G5:2 F5:2 C5:4 F5:4', 'B5:4 A5:2 G5:2 D5:4 G5:4', 'G5:6 E5:2 B4:4 E5:4', 'A5:8 -:2 E5:2 A5:2 B5:2',
                'C6:4 A5:2 F5:2 A5:4 C6:4', 'D6:4 B5:2 G5:2 B5:4 D6:4', 'E6:6 D6:2 C6:4 G5:4', 'C6:8 -:8'),
          alt: J('F5:2 A5:2 C6:4 A5:2 G5:2 F5:4', 'G5:2 B5:2 D6:4 B5:2 A5:2 G5:4', 'E5:4 G5:4 B5:4 G5:4', 'A5:6 G5:2 E5:4 -:4',
                 'A5:2 C6:2 F6:4 C6:2 A5:2 F5:4', 'B5:2 D6:2 G6:4 D6:2 B5:2 G5:4', 'C6:4 E6:4 G6:4 E6:4', 'C6:8 G5:4 C6:4'),
          w: 'pulse', duty: 0.5, vol: 0.15, gate: 0.95 },
        { p: J(arpBar(F), arpBar(G), arpBar(Em), arpBar(Am), arpBar(F), arpBar(G), arpBar(C), arpBar(C)), w: 'pulse', duty: 0.125, vol: 0.06, pluck: true, gate: 1 },
        { p: J(bassBar(41), bassBar(43), bassBar(40), bassBar(45), bassBar(41), bassBar(43), bassBar(36), bassBar(36)), w: 'triangle', vol: 0.32, gate: 0.8 },
        { drums: true, p: 'k.h.s.h.k.khs.h.', vol: 0.85 }
      ] },
      C: { ch: [                                                          // the quiet bit: nearly nothing, then it climbs back
        { p: J('E5:8 -:8', 'C5:8 -:8', 'D5:8 -:4 F5:4', 'G4:4 B4:4 D5:4 G5:4'), w: 'pulse', duty: 0.5, vol: 0.12, gate: 0.95 },
        { p: J(arpBar(Am), arpBar(F), arpBar([50, 53, 57]), arpBar(G)), w: 'pulse', duty: 0.125, vol: 0.06, pluck: true, gate: 1 },
        { p: J('45:8 45:8', '41:8 41:8', '38:8 38:8', '43:4 43:4 43:2 43:2 43:2 43:2'), w: 'triangle', vol: 0.32, gate: 0.9 },
        { drums: true, p: 'k.......k.......' + 'k.......k.....s.' + 'k...h...k...h...' + 'k...k...k.k.kkss', vol: 0.85 }
      ] } }),

    // Cutscene: jaunty space-ranch hoedown
    ranch: build({ bpm: 108, ch: [
      { p: J('G4:2 B4:2 D5:2 B4:2 G5:4 D5:2 B4:2', 'E5:2 G5:2 C6:2 G5:2 E5:4 C5:4', 'D5:2 F#5:2 A5:2 F#5:2 D5:4 A4:4', 'B4:2 D5:2 G5:2 D5:2 G4:8'),
        w: 'pulse', duty: 0.25, vol: 0.2, pluck: true, gate: 1 },
      { p: J(...[43, 48, 50, 43].map(r => `${r}:2 -:2 ${r + 7}:2 -:2 ${r}:2 -:2 ${r + 7}:2 -:2`)), w: 'triangle', vol: 0.3, gate: 0.7 },
      { drums: true, p: '..h...h...h...h.', vol: 0.5 }
    ] }),

    // Cutscene: something is coming
    tense: build({ bpm: 84, ch: [
      { p: J('-:8 E5:1 F5:1 E5:1 F5:1 E5:4', '-:8 D#5:1 E5:1 D#5:1 E5:1 D5:4'), w: 'pulse', duty: 0.5, vol: 0.11, gate: 0.9 },
      { p: J('33:8 -:4 34:4', '33:8 -:4 32:4'), w: 'triangle', vol: 0.36, gate: 0.95 },
      { drums: true, p: 'k.......k.......k.......k.s.....', vol: 0.8 }
    ] }),

    // Cutscene: creeping through the cabin
    sneak: build({ bpm: 110, ch: [
      { p: J('A2:1 -:1 A2:1 -:1 C3:1 -:1 A2:1 -:1 E3:1 -:1 A2:1 -:1 G2:1 -:1 A2:1 -:1'), w: 'triangle', vol: 0.3, gate: 0.6 },
      { p: J('-:4 E5:2 -:2 C5:2 -:2 A4:4', '-:4 D5:2 -:2 B4:2 -:2 G4:4'), w: 'pulse', duty: 0.125, vol: 0.1, pluck: true, gate: 1 },
      { drums: true, p: 'h.h.h.h.h.h.h.h.', vol: 0.35 }
    ] }),

    // Level 4: Mount Mozzarella - a fiery Italian tarantella in D harmonic minor
    level4: build({ bpm: 150, ch: [
      { p: J('D5:2 E5:2 F5:2 D5:2 A5:4 F5:4', 'G5:2 F5:2 E5:2 D5:2 C#5:4 A4:4', 'D5:2 F5:2 A5:2 D6:2 C6:2 A#5:2 A5:4', 'G5:2 A5:2 F5:2 E5:2 D5:8'),
        w: 'pulse', duty: 0.25, vol: 0.16, gate: 0.8 },
      { p: J(arpBar([50, 53, 57]), arpBar([45, 49, 52]), arpBar([46, 50, 53]), arpBar([50, 53, 57])), w: 'pulse', duty: 0.125, vol: 0.06, pluck: true, gate: 1 },
      { p: J(bassBar(38), bassBar(33), bassBar(34), bassBar(38)), w: 'triangle', vol: 0.34, gate: 0.75 },
      { drums: true, p: 'k.hsk.hsk.hsk.hs', vol: 0.95 }
    ] }),

    // LEVEL 10: THE RAT KING'S SAUCER - sci-fi (v3.238). A minor at 138 bpm: a sequencer bass pumping 16ths with octave
    // jumps, fast space arpeggios, a sustained pad, a long-note lead that soars, and laser zaps in the drums. Verse
    // (Am F Dm E) twice, then the hook (F G Am, F G E) twice; alternate melodies come round on repeats.
    level10: song({ bpm: 138, order: 'AABB',
      A: { ch: [
        { p: J('A4:6 C5:2 E5:4 A5:4', 'G5:4 E5:4 D5:2 C5:2 B4:4', 'C5:6 F5:2 A5:8', 'G5:2 A5:2 G5:2 F5:2 E5:8', 'D5:6 F5:2 A5:4 D6:4', 'C6:4 A5:4 F5:4 D5:4', 'E5:4 G#5:4 B5:4 D6:4', 'C6:2 B5:2 G#5:4 E5:8'),
          alt: J('A5:2 E5:1 A5:1 C6:4 B5:2 A5:2 E5:4', 'G5:2 A5:2 B5:2 C6:2 D6:4 E6:4', 'F6:4 E6:2 C6:2 A5:8', 'G5:2 F5:2 E5:2 F5:2 G5:8', 'A5:2 D6:2 F6:4 E6:2 D6:2 A5:4', 'C6:2 D6:2 C6:2 A5:2 F5:8', 'G#5:2 B5:2 E6:4 D6:2 B5:2 G#5:4', 'B5:4 C6:4 B5:4 G#5:4'),
          w: 'pulse', duty: 0.25, vol: 0.19, gate: 0.92 },
        { p: J('C5:32', 'A4:32', 'F4:32', 'G#4:32'), w: 'pulse', duty: 0.5, vol: 0.04, gate: 1, rhythm: true },   // a pad, holding the chord
        { p: J(arpBar([69, 72, 76]), arpBar([69, 72, 76]), arpBar([65, 69, 72]), arpBar([65, 69, 72]), arpBar([62, 65, 69]), arpBar([62, 65, 69]), arpBar([64, 68, 71]), arpBar([64, 68, 71])), w: 'pulse', duty: 0.125, vol: 0.065, pluck: true, gate: 0.6 },
        { p: J(...[45, 45, 41, 41, 38, 38, 40, 40].map(r => `${r}:1 ${r}:1 ${r+12}:1 ${r}:1 `.repeat(4).trim())), w: 'triangle', vol: 0.4, gate: 0.6 },
        { drums: true, p: 'k.h.s.hkk.h.s.h.' + 'k.h.s.hkk.hks.hz', vol: 0.9 }
      ] },
      B: { hook: true, ch: [
        { p: J('A5:4 C6:4 F6:6 E6:2', 'D6:4 B5:4 G5:4 D6:4', 'E6:8 C6:4 A5:4', 'B5:2 C6:2 B5:2 A5:2 E5:8', 'A5:4 C6:4 F6:4 A6:4', 'G6:4 F6:2 E6:2 D6:8', 'E6:4 D6:2 C6:2 B5:4 G#5:4', 'B5:8 -:4 E5:2 G#5:2'),
          alt: J('F5:2 A5:2 C6:4 F6:4 E6:4', 'D6:2 B5:2 G5:4 B5:4 D6:4', 'C6:4 E6:4 A6:8', 'G6:2 E6:2 C6:2 B5:2 A5:8', 'C6:2 F6:2 A6:4 G6:2 F6:2 C6:4', 'D6:4 G6:4 F6:2 E6:2 D6:4', 'B5:2 D6:2 E6:4 G#6:4 B6:4', 'A6:8 -:8'),
          w: 'pulse', duty: 0.25, vol: 0.2, gate: 0.92 },
        { p: J('A4:16', 'B4:16', 'C5:32', 'A4:16', 'B4:16', 'G#4:32'), w: 'pulse', duty: 0.5, vol: 0.04, gate: 1, rhythm: true },
        { p: J(arpBar([65, 69, 72]), arpBar([67, 71, 74]), arpBar([69, 72, 76]), arpBar([69, 72, 76]), arpBar([65, 69, 72]), arpBar([67, 71, 74]), arpBar([64, 68, 71]), arpBar([64, 68, 71])), w: 'pulse', duty: 0.125, vol: 0.065, pluck: true, gate: 0.6 },
        { p: J(...[41, 43, 45, 45, 41, 43, 40, 40].map(r => `${r}:1 ${r}:1 ${r+12}:1 ${r}:1 `.repeat(4).trim())), w: 'triangle', vol: 0.4, gate: 0.6 },
        { drums: true, p: 'k.hks.hkk.hks.hk' + 'k.hks.hkkkhks.zz', vol: 1 }
      ] } }),

    // Level 5: The Brie-muda Triangle - slow, spooky and echoey. A SONG: the main loop as it always was (twice), then
    // THE GHOST SHIP - a wavering ghost lead over a choir pad of drowned sailors and a ship's bell - the main loop again,
    // then THE FOG: the choir, a drone, creaking timbers and the wind. (v3.239: the v3.236 song back, but the ghost and
    // choir are chip voices now - pulse and triangle, 16-bit style - instead of the smooth theremin and saw choir)
    level5: song({ bpm: 100, order: 'AABAC',
      A: { ch: [
      { p: J('B4:4 C5:2 B4:2 G4:4 F#4:4', 'E4:4 G4:2 B4:2 D#5:8', 'C5:4 D5:2 C5:2 A4:4 G4:4', 'F#4:2 A4:2 C5:2 D#5:2 E5:8'), w: 'triangle', vol: 0.22, gate: 0.95 },
      { p: J('-:1 B4:4 C5:2 B4:2 G4:4 F#4:3', 'E4:4 G4:2 B4:2 D#5:8', 'C5:4 D5:2 C5:2 A4:4 G4:4', 'F#4:2 A4:2 C5:2 D#5:2 E5:8'), w: 'pulse', duty: 0.125, vol: 0.045, gate: 0.9 },   // a ghostly echo, one step behind
      { p: J(arpBar([52, 55, 59]), arpBar([47, 51, 54]), arpBar([48, 52, 55]), arpBar([47, 51, 54])), w: 'pulse', duty: 0.5, vol: 0.04, pluck: true, gate: 1 },
      { p: J(...[40, 35, 36, 35].map(r => `${r}:8 ${r + 12}:8`)), w: 'triangle', vol: 0.3, gate: 0.9 },
      { drums: true, p: 'k.......s.......', vol: 0.6 }
      ] },
      B: { hook: true, ch: [                                              // THE GHOST SHIP
        { p: J('E5:8 G5:4 F#5:4', 'D#5:12 -:4', 'E5:4 G5:4 C6:6 B5:2', 'A#5:4 B5:12', 'G5:8 F#5:4 E5:4', 'D#5:8 F#5:4 A5:4', 'G5:6 F#5:2 E5:4 C5:4', 'B4:16'), w: 'ghost', vol: 0.15, gate: 0.97 },
        { p: J('G4:16 F#4:16 G4:16 F#4:16 G4:16 F#4:16 E4:16 D#4:16'), w: 'choir', rhythm: true, vol: 0.07, gate: 1 },
        { p: J('E4:16 D#4:16 E4:16 D#4:16 B3:16 B3:16 C4:16 B3:16'), w: 'choir', rhythm: true, vol: 0.06, gate: 1 },
        { p: J(arpBar([52, 55, 59]), arpBar([47, 51, 54]), arpBar([48, 52, 55]), arpBar([47, 51, 54]), arpBar([52, 55, 59]), arpBar([47, 51, 54]), arpBar([48, 52, 55]), arpBar([47, 51, 54])), w: 'pulse', duty: 0.5, vol: 0.035, pluck: true, gate: 1 },
        { p: J(...[40, 35, 36, 35, 40, 35, 36, 35].map(r => `${r}:8 ${r + 12}:8`)), w: 'triangle', vol: 0.3, gate: 0.9 },
        { drums: true, p: 'x...............' + 'k.......s.....r.' + 'k.......s.......' + 'k.....k.s...r...', vol: 0.7 }
      ] },
      C: { ch: [                                                          // THE FOG: the main tune, slowed, sung by the drowned
        { p: J('B4:8 G4:8', 'D#5:16', 'C5:8 A4:8', 'B4:16'), w: 'choir', rhythm: true, vol: 0.09, gate: 1 },
        { p: J('E4:16', 'B3:16', 'A3:16', 'B3:16'), w: 'choir', rhythm: true, vol: 0.05, gate: 1 },
        { p: J('E2:16', 'B1:16', 'C2:16', 'B1:16'), w: 'triangle', vol: 0.3, gate: 1 },
        { drums: true, p: 'g.......r.......' + 'x...............' + 'g.......r.....r.' + 'k...k...k.k.k.s.', vol: 0.8 }
      ] } }),

    // Level 6: Cheddar Gorge - breakneck punk, the Pepper Jack is right behind you
    // (v3.274: a SONG now, not one four-bar loop. A: the old riff, then a new turn through E minor. B: the chase chorus
    // up high, Em C G D, ending on a big B. C: a climbing bridge that lands on E major. D: THE SLOW-DOWN - the band
    // brakes hard (172 down to 88 bpm over a bar), a half-time stomp with a choir pad and long, high lead notes, then
    // speeds back up over a bar with a snare roll and slams into the chorus. About 85 s before it comes round.)
    level6: song({ bpm: 172, order: 'AABACDB',
      A: { ch: [
        { p: J('G5:2 G5:1 G5:1 F#5:2 D5:2 E5:2 D5:2 B4:4', 'C5:2 C5:1 C5:1 D5:2 E5:2 D5:4 -:4', 'G5:2 G5:1 G5:1 A5:2 B5:2 C6:2 B5:2 A5:4', 'G5:2 F#5:2 E5:2 F#5:2 G5:8',
                'E5:2 E5:1 E5:1 G5:2 B5:2 A5:2 G5:2 E5:4', 'E5:2 E5:1 E5:1 F#5:2 G5:2 E5:4 C5:4', 'A5:2 A5:1 A5:1 B5:2 C6:2 B5:2 A5:2 E5:4', 'F#5:2 G5:2 A5:2 B5:2 A5:2 F#5:2 D5:4'),
          alt: J('G5:2 B5:2 D6:2 B5:2 G5:2 F#5:2 D5:4', 'C5:2 E5:2 G5:2 E5:2 D5:4 -:4', 'G5:1 G5:1 G5:2 B5:2 D6:2 C6:2 B5:2 A5:4', 'G5:2 F#5:2 E5:2 D5:2 G5:8',
                 'B5:2 B5:1 B5:1 G5:2 E5:2 G5:2 B5:2 E6:4', 'E6:2 D6:1 C6:1 B5:2 G5:2 E5:4 G5:4', 'C6:2 C6:1 C6:1 B5:2 A5:2 E5:2 A5:2 C6:4', 'D6:2 C6:2 A5:2 F#5:2 D5:2 F#5:2 A5:4'),
          w: 'pulse', duty: 0.5, vol: 0.14, gate: 0.75 },
        { p: J(arpBar([55, 59, 62]), arpBar([48, 52, 55]), arpBar([55, 59, 62]), arpBar([50, 54, 57]), arpBar([52, 55, 59]), arpBar([48, 52, 55]), arpBar([57, 60, 64]), arpBar([50, 54, 57])), w: 'pulse', duty: 0.25, vol: 0.06, pluck: true, gate: 1 },
        { p: J(bassBar(43), bassBar(36), bassBar(43), bassBar(38), bassBar(40), bassBar(36), bassBar(45), bassBar(38)), w: 'triangle', vol: 0.34, gate: 0.7 },
        { drums: true, p: 'k.hsk.hskkhsk.hs', vol: 1 }
      ] },
      B: { hook: true, ch: [                                              // the chase chorus: Em C G D, Em C D B
        { p: J('B5:4 G5:2 B5:2 E6:6 D6:2', 'C6:4 B5:2 A5:2 G5:4 E5:4', 'D6:4 B5:2 D6:2 G6:6 F#6:2', 'E6:4 D6:2 C6:2 A5:8',
                'B5:4 G5:2 B5:2 E6:6 D6:2', 'E6:4 G6:4 E6:2 D6:2 C6:4', 'D6:4 F#6:4 A6:4 F#6:2 D6:2', 'D#6:4 F#6:4 B6:6 A6:2'),
          w: 'pulse', duty: 0.25, vol: 0.18, gate: 0.9 },
        { p: J(arpBar([52, 55, 59]), arpBar([48, 52, 55]), arpBar([55, 59, 62]), arpBar([50, 54, 57]), arpBar([52, 55, 59]), arpBar([48, 52, 55]), arpBar([50, 54, 57]), arpBar([47, 51, 54])), w: 'pulse', duty: 0.25, vol: 0.06, pluck: true, gate: 1 },
        { p: J(bassBar(40), bassBar(36), bassBar(43), bassBar(38), bassBar(40), bassBar(36), bassBar(38), bassBar(35)), w: 'triangle', vol: 0.34, gate: 0.7 },
        { drums: true, p: 'k.hsk.hskkhsk.hs' + 'k.hsk.hskkhsksss', vol: 1 }
      ] },
      C: { ch: [                                                          // the bridge: climbing, C D Bm Em, C D E E
        { p: J('G5:2 C6:2 E6:2 C6:2 G5:2 C6:2 E6:2 G6:2', 'F#5:2 A5:2 D6:2 A5:2 F#5:2 A5:2 D6:2 F#6:2', 'F#5:2 B5:2 D6:2 B5:2 F#5:2 B5:2 D6:2 F#6:2', 'G6:4 F#6:2 E6:2 B5:8',
                'G5:2 C6:2 E6:2 C6:2 G5:2 C6:2 E6:2 G6:2', 'A5:2 D6:2 F#6:2 D6:2 A5:2 D6:2 F#6:2 A6:2', 'G#6:4 E6:2 B5:2 G#5:4 B5:4', 'E6:2 D6:2 B5:2 G#5:2 E5:8'),
          w: 'pulse', duty: 0.5, vol: 0.13, gate: 0.8 },
        { p: J(arpBar([48, 52, 55]), arpBar([50, 54, 57]), arpBar([47, 50, 54]), arpBar([52, 55, 59]), arpBar([48, 52, 55]), arpBar([50, 54, 57]), arpBar([52, 56, 59]), arpBar([52, 56, 59])), w: 'pulse', duty: 0.25, vol: 0.06, pluck: true, gate: 1 },
        { p: J(bassBar(36), bassBar(38), bassBar(35), bassBar(40), bassBar(36), bassBar(38), bassBar(40), bassBar(40)), w: 'triangle', vol: 0.34, gate: 0.7 },
        { drums: true, p: 'k.hsk.hsk.hsk.hs' + 'k.hsk.hsk.hskkss', vol: 1 }
      ] },
      D: { tempo: [[0, 172], [16, 88], [112, 88], [128, 172]], ch: [   // THE SLOW-DOWN: brake, half-time stomp, rev back up
        { p: J('E6:4 B5:4 G5:4 E5:4', 'B5:8 A5:4 G5:4', 'E5:8 G5:4 C6:4', 'B5:6 A5:2 E5:8', 'D#5:8 F#5:4 A5:4', 'G5:6 F#5:2 E5:4 B5:4', 'C6:8 B5:4 A5:4',
                'B4:2 D#5:2 F#5:2 A5:2 B5:2 D#6:2 F#6:2 B6:2'),
          w: 'pulse', duty: 0.5, vol: 0.13, gate: 0.95 },
        { p: J('B4:16 B4:16 C5:16 C5:16 B4:16 B4:16 C5:16 B4:16'), w: 'choir', rhythm: true, vol: 0.065, gate: 1 },
        { p: J('G4:16 G4:16 G4:16 A4:16 F#4:16 G4:16 E4:16 F#4:16'), w: 'choir', rhythm: true, vol: 0.06, gate: 1 },
        { p: J(arpBar([52, 55, 59]), arpBar([52, 55, 59]), arpBar([48, 52, 55]), arpBar([45, 48, 52]), arpBar([47, 51, 54]), arpBar([52, 55, 59]), arpBar([48, 52, 55]), arpBar([47, 51, 54])), w: 'pulse', duty: 0.25, vol: 0.07, pluck: true, keep: true, gate: 1 },
        { p: J('40:4 40:4 52:4 40:4', ...[40, 36, 45, 35, 40, 36].map(r => `${r}:6 ${r}:2 ${r + 12}:4 ${r}:4`), '35:2 35:2 47:2 35:2 35:2 35:2 47:2 35:2'), w: 'triangle', vol: 0.36, gate: 0.85 },
        { drums: true, p: 'c...k...s...k.k.' + 'k.......s.......' + 'k.......s.....k.' + 'k...k...s.......' + 'k.......s...t.m.' +
                          'k.......s.......' + 'k...k...s...l.l.' + 'k.k.k.k.s.s.ssss', vol: 1 }
      ] } }),

    // Level 7: The Astro-Rat Armada - a pompous rat military march
    level7: build({ bpm: 128, ch: [
      { p: J('C5:3 C5:1 C5:2 Eb5:2 G5:4 F5:2 Eb5:2', 'D5:3 D5:1 D5:2 F5:2 Ab5:4 G5:4', 'Eb5:3 Eb5:1 Eb5:2 G5:2 C6:4 Bb5:2 Ab5:2', 'G5:2 F5:2 Eb5:2 D5:2 C5:8'),
        w: 'pulse', duty: 0.25, vol: 0.24, gate: 0.85 },
      { p: J(arpBar([48, 51, 55]), arpBar([43, 47, 50]), arpBar([44, 48, 51]), arpBar([43, 47, 50])), w: 'pulse', duty: 0.25, vol: 0.085, pluck: true, gate: 1 },
      { p: J(bassBar(36), bassBar(31), bassBar(32), bassBar(31)), w: 'triangle', vol: 0.34, gate: 0.8 },
      { drums: true, p: 's.s.k...s.ssk...', vol: 1 }
    ] }),

    // Level 8: Lactose Labyrinth - creeping through the holes in the Swiss
    level8: build({ bpm: 118, ch: [
      { p: J('F5:2 -:2 Ab5:2 -:2 G5:2 F5:2 E5:4', 'C5:2 -:2 Db5:2 -:2 C5:2 Bb4:2 C5:4', 'F5:2 -:2 Ab5:2 -:2 Bb5:2 C6:2 Db6:4', 'C6:2 Bb5:2 Ab5:2 G5:2 F5:8'),
        w: 'pulse', duty: 0.25, vol: 0.2, gate: 0.7 },
      { p: J(arpBar([53, 56, 60]), arpBar([49, 53, 56]), arpBar([46, 49, 53]), arpBar([48, 52, 55])), w: 'pulse', duty: 0.5, vol: 0.08, pluck: true, gate: 1 },
      { p: J(bassBar(41), bassBar(37), bassBar(34), bassBar(36)), w: 'triangle', vol: 0.34, gate: 0.7 },
      { drums: true, p: 'k..hk..hs..hk.hh', vol: 0.95 }
    ] }),

    // Level 9: Parmesan Prime - the big one, eight bars of A-minor heroics
    level9: build({ bpm: 158, ch: [
      { p: J('A4:2 E5:2 A5:2 G5:2 F5:2 E5:2 D5:2 E5:2', 'F5:4 E5:2 D5:2 C5:4 B4:4', 'C5:2 G5:2 C6:2 B5:2 A5:2 G5:2 F5:2 G5:2', 'A5:4 G#5:2 F5:2 E5:8',
              'A5:2 A5:2 C6:2 A5:2 G5:2 G5:2 B5:2 G5:2', 'F5:2 F5:2 A5:2 F5:2 E5:4 D5:4', 'D5:2 F5:2 A5:2 D6:2 C6:2 B5:2 A5:2 G#5:2', 'A5:8 E5:4 A4:4'),
        w: 'pulse', duty: 0.25, vol: 0.16, gate: 0.85 },
      { p: J(arpBar(Am), arpBar(F), arpBar(C), arpBar(E), arpBar(Am), arpBar(F), arpBar([50, 53, 57]), arpBar(E)), w: 'pulse', duty: 0.125, vol: 0.06, pluck: true, gate: 1 },
      { p: J(bassBar(45), bassBar(41), bassBar(36), bassBar(40), bassBar(45), bassBar(41), bassBar(38), bassBar(40)), w: 'triangle', vol: 0.34, gate: 0.8 },
      { drums: true, p: 'k.hskkhsk.hskkss', vol: 1 }
    ] }),

    // Secret level 5.5: The Forbidden Fondue Fountain - a bouncy fondue party
    level55: build({ bpm: 140, ch: [
      { p: J('F5:2 A5:2 C6:2 A5:1 C6:1 D6:4 C6:4', 'Bb5:2 A5:2 G5:2 F5:2 G5:4 -:4', 'E5:2 G5:2 Bb5:2 G5:1 Bb5:1 C6:4 Bb5:4', 'A5:2 G5:2 F5:2 E5:2 F5:8'),
        w: 'pulse', duty: 0.5, vol: 0.16, gate: 0.6 },   // (v3.240: not a pluck - plucks wait for the action to warm up, so the tune went missing)
      { p: J(arpBar([53, 57, 60]), arpBar([46, 50, 53]), arpBar([48, 52, 55]), arpBar([53, 57, 60])), w: 'pulse', duty: 0.25, vol: 0.09, pluck: true, gate: 1 },
      { p: J(...[41, 34, 36, 41].map(r => `${r}:3 ${r + 7}:1 ${r + 12}:2 ${r + 7}:2 ${r}:3 ${r + 7}:1 ${r + 12}:2 ${r + 7}:2`)), w: 'triangle', vol: 0.32, gate: 0.7 },
      { drums: true, p: 'k.hsh.k.hkh.s.hh', vol: 1 }
    ] }),

    // MINE CART MAYHEM (minecart.js): a galloping ride down the rails in E minor - the bass clatters like wheels over
    // the joints (root, fifth-fifth, octave), the drums go clickety-clack. A: the ride (8 bars); B: down in the deep
    // seam, darker, the lead dropping to a low square, then back out into the light.
    minecart: song({ bpm: 160, order: 'AAB',
      A: { hook: true, ch: [
        { p: J('E5:2 G5:1 E5:1 B5:2 E5:2 G5:2 A5:2 B5:4', 'C6:2 B5:1 A5:1 G5:2 E5:2 G5:2 A5:2 G5:4', 'F#5:2 A5:1 F#5:1 D6:2 A5:2 F#5:2 G5:2 A5:4', 'B5:2 A5:2 G5:2 F#5:2 D#5:4 B4:4',
                'E5:2 G5:1 E5:1 B5:2 E6:2 D6:2 B5:2 G5:4', 'C6:2 E6:1 C6:1 G5:2 C6:2 B5:2 A5:2 G5:4', 'A5:2 C6:2 E6:2 C6:2 B5:2 A5:2 G5:2 F#5:2', 'G5:2 F#5:2 D#5:2 F#5:2 E5:8'),
          w: 'pulse', duty: 0.5, vol: 0.14, gate: 0.75 },
        { p: J(arpBar([52, 55, 59]), arpBar([48, 52, 55]), arpBar([50, 54, 57]), arpBar([47, 51, 54]), arpBar([52, 55, 59]), arpBar([48, 52, 55]), arpBar([45, 48, 52]), arpBar([47, 51, 54])), w: 'pulse', duty: 0.25, vol: 0.055, gate: 1 },
        { p: J(...[40, 36, 38, 35, 40, 36, 45, 35].map(r => `${r}:2 ${r + 7}:1 ${r + 7}:1 ${r + 12}:2 ${r + 7}:2 ${r}:2 ${r + 7}:1 ${r + 7}:1 ${r + 12}:2 ${r + 7}:2`)), w: 'triangle', vol: 0.34, gate: 0.7 },
        { drums: true, p: 'k.hhs.hkk.hhs.hh', vol: 1 }
      ] },
      B: { ch: [
        { p: J('E5:4 D5:4 C5:4 G5:4', 'F#5:4 E5:4 D5:4 A5:4', 'G5:2 F#5:2 E5:2 B4:2 E5:2 G5:2 B5:4', 'D#6:4 B5:4 A5:2 F#5:2 D#5:4',
                'E5:4 D5:4 C5:4 G5:4', 'F#5:4 E5:4 D5:4 A5:4', 'G5:2 A5:2 B5:2 E6:2 D6:2 B5:2 G5:4', 'F#5:2 G5:2 A5:2 B5:2 D#6:8'),
          w: 'pulse', duty: 0.25, vol: 0.15, gate: 0.85 },
        { p: J(arpBar([48, 52, 55]), arpBar([50, 54, 57]), arpBar([52, 55, 59]), arpBar([47, 51, 54]), arpBar([48, 52, 55]), arpBar([50, 54, 57]), arpBar([52, 55, 59]), arpBar([47, 51, 54])), w: 'pulse', duty: 0.125, vol: 0.05, gate: 1 },
        { p: J(...[36, 38, 40, 35, 36, 38, 40, 35].map(r => `${r}:2 ${r + 7}:1 ${r + 7}:1 ${r + 12}:2 ${r + 7}:2 ${r}:2 ${r + 7}:1 ${r + 7}:1 ${r + 12}:2 ${r + 7}:2`)), w: 'triangle', vol: 0.34, gate: 0.7 },
        { drums: true, p: 'k.h.s.h.k.hks.hh', vol: 0.95 }
      ] } }),

    // The final boss: the Grand Rat-King. Fastest thing in the game.
    final: build({ bpm: 176, ch: [
      { p: J('D5:1 D5:1 D6:2 A5:2 F5:2 D5:1 D5:1 C6:2 A5:2 F5:2', 'A#4:1 A#4:1 A#5:2 F5:2 D5:2 C5:1 C5:1 C6:2 G5:2 E5:2',
              'D5:1 D5:1 D6:2 A5:2 F5:2 D5:1 D5:1 C6:2 A5:2 F5:2', 'D5:2 F5:2 A5:2 C#6:2 D6:8'),
        w: 'pulse', duty: 0.25, vol: 0.17, gate: 0.8 },
      { p: J(arpBar([50, 53, 57]), arpBar([46, 50, 53]), arpBar([50, 53, 57]), arpBar([45, 49, 52])), w: 'pulse', duty: 0.125, vol: 0.07, pluck: true, gate: 1 },
      { p: J(bassBar(38), bassBar(34), bassBar(38), bassBar(33)), w: 'triangle', vol: 0.36, gate: 0.8 },
      { drums: true, p: 'kkhskkhskkhskshs', vol: 1 }
    ] }),

    // the Moon Bar: a disco strut in A minor (Am7 Dm7 Fmaj7 E7), four on the floor, octave bass, a sly lead
    bar: build({ bpm: 118, ch: [
      { p: J('A5:2 -:1 C6:1 E6:2 D6:2 C6:2 A5:2 -:4', 'D6:2 -:1 F6:1 A6:2 G6:2 F6:2 D6:2 -:4', 'C6:2 -:1 E6:1 G6:2 F6:2 E6:2 C6:2 A5:4', 'G#5:2 B5:2 D6:2 E6:2 -:4 E6:1 F6:1 G#6:2',
             'A5:2 -:1 C6:1 E6:2 G6:2 E6:2 C6:2 -:4', 'F6:2 -:1 E6:1 D6:2 C6:2 A5:2 F5:2 -:4', 'E6:4 C6:2 A5:2 F6:4 E6:2 C6:2', 'B5:2 G#5:2 E5:2 G#5:2 B5:2 D6:2 E6:4'),
        w: 'pulse', duty: 0.25, vol: 0.13, gate: 0.7 },
      { p: J(arpBar([57, 60, 64]), arpBar([50, 53, 57]), arpBar([53, 57, 60]), arpBar([52, 56, 59]), arpBar([57, 60, 64]), arpBar([50, 53, 57]), arpBar([53, 57, 60]), arpBar([52, 56, 59])), w: 'pulse', duty: 0.125, vol: 0.05, pluck: true, gate: 1 },
      { p: J(bassBar(33), bassBar(38), bassBar(41), bassBar(40), bassBar(33), bassBar(38), bassBar(41), bassBar(40)), w: 'triangle', vol: 0.34, gate: 0.55 },
      { drums: true, p: 'k.h.s.h.k.h.s.hh', vol: 0.9 }
    ] }),

    // RIDIC LOUISE's own tune: a bouncy, cheesy casino earworm in C (C Am F G), four on the floor, then a
    // verse that steps up (F G Em Am F G C) and a big run back into the hook. AABA, about 40 seconds round.
    slots: song({ bpm: 150, order: 'AABA',
      A: { hook: true, ch: [
        { p: J('G5:2 E5:1 G5:1 C6:2 G5:2 E5:2 G5:2 C6:4', 'A5:2 C6:1 A5:1 E5:2 A5:2 C6:4 B5:2 A5:2', 'F5:2 A5:1 F5:1 C6:2 A5:2 F5:2 A5:2 C6:2 D6:2', 'B5:2 D6:2 G6:4 F6:2 E6:2 D6:4',
                'E6:2 -:1 E6:1 D6:2 C6:2 G5:2 C6:2 E6:4', 'C6:2 -:1 C6:1 B5:2 A5:2 E5:2 A5:2 C6:4', 'D6:2 F6:2 A6:2 F6:2 D6:2 C6:2 A5:4', 'G5:2 A5:2 B5:2 D6:2 G6:4 -:4'),
          alt: J('G5:1 G5:1 E5:2 G5:2 C6:2 E6:4 C6:4', 'A5:1 A5:1 E5:2 A5:2 C6:2 E6:4 C6:4', 'F5:2 A5:2 C6:2 F6:2 E6:2 C6:2 A5:4', 'B5:2 D6:2 G6:2 D6:2 B5:4 G5:4',
                 'C6:2 E6:2 G6:2 E6:2 C6:4 G5:4', 'A5:2 C6:2 E6:2 C6:2 A5:4 E5:4', 'D6:2 F6:2 A6:4 G6:2 F6:2 D6:4', 'G6:2 F6:2 E6:2 D6:2 B5:4 G5:4'),
          w: 'pulse', duty: 0.25, vol: 0.15, gate: 0.82 },
        { p: J(arpBar([60, 64, 67]), arpBar([57, 60, 64]), arpBar([53, 57, 60]), arpBar([55, 59, 62]), arpBar([60, 64, 67]), arpBar([57, 60, 64]), arpBar([50, 53, 57]), arpBar([55, 59, 62])), w: 'pulse', duty: 0.125, vol: 0.055, pluck: true, gate: 1 },
        { p: J(bassBar(36), bassBar(33), bassBar(41), bassBar(43), bassBar(36), bassBar(33), bassBar(38), bassBar(43)), w: 'triangle', vol: 0.33, gate: 0.6 },
        { drums: true, p: 'k.h.s.hkk.h.s.hh', vol: 0.95 }
      ] },
      B: { ch: [
        { p: J('A5:1 A5:1 -:2 A5:2 G5:2 F5:2 A5:2 C6:4', 'B5:1 B5:1 -:2 B5:2 A5:2 G5:2 B5:2 D6:4', 'G5:2 B5:2 E6:4 D6:2 B5:2 G5:4', 'A5:2 C6:2 E6:2 C6:2 A5:4 -:4',
                'F6:2 E6:2 D6:2 C6:2 A5:2 C6:2 F6:4', 'G6:2 F6:2 E6:2 D6:2 B5:2 D6:2 G6:4', 'E6:2 G6:2 C7:4 G6:2 E6:2 C6:4', 'G5:1 A5:1 B5:1 C6:1 D6:1 E6:1 F6:1 G6:1 C7:4 -:4'),
          w: 'pulse', duty: 0.5, vol: 0.13, gate: 0.8 },
        { p: J(arpBar([53, 57, 60]), arpBar([55, 59, 62]), arpBar([52, 55, 59]), arpBar([57, 60, 64]), arpBar([53, 57, 60]), arpBar([55, 59, 62]), arpBar([60, 64, 67]), arpBar([60, 64, 67])), w: 'pulse', duty: 0.125, vol: 0.055, pluck: true, gate: 1 },
        { p: J(bassBar(41), bassBar(43), bassBar(40), bassBar(33), bassBar(41), bassBar(43), bassBar(36), '36:2 38:2 40:2 41:2 43:2 45:2 47:2 48:2'), w: 'triangle', vol: 0.33, gate: 0.6 },
        { drums: true, p: 'k.h.skh.k.h.skhs', vol: 0.95 }
      ] } }),
    // the BIG WIN fanfare: up the arpeggio, a held top C, a twiddle, then home to the tune
    slotbig: build({ bpm: 150, loop: false, ch: [
      { p: 'G5:2 C6:2 E6:2 G6:4 E6:2 G6:2 C7:8 -:2 A6:1 B6:1 C7:2 D7:2 E7:10', w: 'pulse', duty: 0.25, vol: 0.18, gate: 0.92 },
      { p: 'E5:2 G5:2 C6:2 E6:4 C6:2 E6:2 G6:8 -:2 F6:1 G6:1 A6:2 B6:2 C7:10', w: 'pulse', duty: 0.5, vol: 0.1, gate: 0.92 },
      { p: 'C3:8 F2:8 G2:8 C3:16', w: 'triangle', vol: 0.36, gate: 0.9 },
      { drums: true, p: 'k.s.k.s.kkskkss.k...s...k.k.s.s.ssss', vol: 1 }
    ] }),

    // the tent: a slow, soft lullaby on the little radio (no drums, just a music box over a hum)
    tent: build({ bpm: 64, ch: [
      { p: J('E5:4 G5:4 C6:6 B5:2', 'A5:8 G5:8', 'F5:4 A5:4 G5:6 E5:2', 'D5:12 -:4', 'E5:4 G5:4 C6:6 D6:2', 'E6:8 D6:4 C6:4', 'A5:4 G5:4 E5:4 D5:4', 'C5:12 -:4'), w: 'triangle', vol: 0.11, gate: 0.95 },
      { p: J(arpBar([60, 64, 67]), arpBar([57, 60, 64]), arpBar([53, 57, 60]), arpBar([55, 59, 62]), arpBar([60, 64, 67]), arpBar([52, 55, 59]), arpBar([53, 57, 60]), arpBar([60, 64, 67])), w: 'pulse', duty: 0.125, vol: 0.035, pluck: true, gate: 1 },
      { p: J('C3:16', 'A2:16', 'F2:16', 'G2:16', 'C3:16', 'E2:16', 'F2:16', 'C3:16'), w: 'triangle', vol: 0.14, gate: 0.98 }
    ] }),

    win: build({ bpm: 132, loop: false, ch: [
      { p: 'C5:2 E5:2 G5:2 C6:6 -:2 G5:2 C6:2 E6:10', w: 'pulse', duty: 0.5, vol: 0.18, gate: 0.9 },
      { p: 'C3:8 G2:8 C3:12', w: 'triangle', vol: 0.34, gate: 0.9 }
    ] }),

    lose: build({ bpm: 88, loop: false, ch: [
      { p: 'E5:4 D#5:4 D5:4 C#5:8', w: 'pulse', duty: 0.5, vol: 0.16, gate: 0.95 },
      { p: 'A2:20', w: 'triangle', vol: 0.3, gate: 1 }
    ] })
  };

  function drum(kind, t, bus, v) {
    if (kind === 'c') { noise({ ft: 'highpass', f1: 5000, dur: 0.9, vol: 0.16 * v, t, bus }); tone({ type: 'sine', f: 150, f2: 45, dur: 0.16, vol: 0.55 * v, t, bus }); }   // crash + kick: the new wave's downbeat
    else if (kind === 't' || kind === 'm' || kind === 'l') tone({ type: 'triangle', f: { t: 260, m: 190, l: 130 }[kind], f2: { t: 150, m: 110, l: 70 }[kind], dur: 0.14, vol: 0.3 * v, t, bus });   // toms, high to low
    else if (kind === 'k') tone({ type: 'sine', f: 150, f2: 45, dur: 0.13, vol: 0.5 * v, t, bus });
    else if (kind === 's') { noise({ ft: 'highpass', f1: 1500, dur: 0.11, vol: 0.26 * v, t, bus }); tone({ type: 'triangle', f: 220, f2: 120, dur: 0.06, vol: 0.12 * v, t, bus }); }
    else if (kind === 'h') noise({ ft: 'highpass', f1: 7000, dur: 0.035, vol: 0.11 * v, t, bus });
    else if (kind === 'w') { noise({ ft: 'bandpass', f1: 3800, q: 2, dur: 0.03, vol: 0.14 * v, t, bus }); noise({ ft: 'bandpass', f1: 4600, q: 2, dur: 0.03, vol: 0.1 * v, t: t + 0.03, bus }); }   // washboard: a scrape-scrape
    else if (kind === 'f') { for (let i = 0; i < 3; i++) tone({ type: 'square', f: 118 - i * 9, f2: 82 - i * 6, dur: 0.05, vol: 0.09 * v, t: t + i * 0.055, bus }); }   // a frog: rrr-ibbit
    else if (kind === 'b') tone({ type: 'sine', f: 280, f2: 1100, dur: 0.07, vol: 0.18 * v, t, bus });   // a bubble going plop
    else if (kind === 'x') { for (const [f, vv, d] of [[330, 0.2, 2.0], [792, 0.06, 1.4], [1188, 0.04, 0.9]]) tone({ type: 'triangle', f, dur: d, vol: vv * v, t, bus }); tone({ type: 'pulse', duty: 0.125, f: 1650, dur: 0.5, vol: 0.02 * v, t, bus }); }   // a ship's bell, tolling
    else if (kind === 'r') { noise({ ft: 'bandpass', f1: 520, f2: 260, q: 9, dur: 0.45, vol: 0.12 * v, t, bus }); tone({ type: 'pulse', duty: 0.125, f: 92, f2: 70, dur: 0.4, vol: 0.03 * v, t, bus }); }   // old timbers creaking
    else if (kind === 'g') noise({ ft: 'lowpass', f1: 250, f2: 1100, q: 3, dur: 1.4, vol: 0.09 * v, t, bus });   // a gust of wind
    else if (kind === 'z') { tone({ type: 'square', f: 1900, f2: 140, dur: 0.12, vol: 0.06 * v, t, bus }); tone({ type: 'pulse', duty: 0.25, f: 950, f2: 90, dur: 0.1, vol: 0.04 * v, t: t + 0.02, bus }); }   // a laser zap
  }

  // ---- wave progression for the level tracks. Three tiers (the game picks one per wave; the boss keeps its own tune):
  //   0, the first wave: lead, bass and drums only
  //   1, the middle waves: + the arpeggio and running 16th hi-hats
  //   2, the last wave before the boss: + a sparkly octave-up double on the lead and four-on-the-floor kicks
  // Same key and tempo throughout (layers, not a new song): the big change is saved for the boss's own tune.
  // When a wave is cleared the game asks for a FILL: the tune carries on to the bar line that leaves room for one,
  // the melody drops out under a snare roll and tom run, then a crash lands on the downbeat, the song restarts
  // from the top at the next intensity, and the game launches the next wave on that beat.
  let intensity = 0;
  const isLevelTrack = n => /^level|^final$|^icefjord$/.test(n || '');
  const FILL_BAR = 'k.k.s.k.s.sks.ss';                                    // the run-in, if the fill gets a whole bar
  function fillDrum(left, at) {                                           // `left` steps before the downbeat
    if (left <= 4) return ['l', 'l', 'm', 't'][left - 1];               // toms tumbling down into the crash
    if (left <= 8) return 's';                                             // snare roll
    return FILL_BAR[at % 16] === '.' ? null : FILL_BAR[at % 16];
  }

  // ---- THE MUSIC LISTENS, AND DOESN'T REPEAT ITSELF
  // ENERGY (0..3) = the wave's tier (0, 0.6, 1.2) + HEAT, which the game sends every frame from how you're playing (your
  // style rank and combo). It's read at each bar line, so the band follows you within a bar or two:
  //   under 1   lead, bass, kick and snare
  //   1+        + the arpeggio and running 16th hi-hats
  //   2+        + four-on-the-floor kicks and a sparkly octave on the lead
  //   2.5+      + a harmony line under the lead
  //   3         + the arpeggio doubled an octave up, open hats on the off-beats, a crash every four bars
  // Take a hit or drop the combo and your rank falls, so it thins back out.
  // SONGS: a track can be several SECTIONS played in an order (verse, chorus, breakdown) instead of one short loop.
  // VARIATION, re-rolled every time a section comes round: an alternate melody (a channel's `alt`), the lead sitting
  // one out now and then, a different drum fill at the end of every fourth bar, and every third pass through the song
  // lifted a tone.
  // MOMENTS: boost() (a power-up: a crash and four bars one notch up), danger(on) (last heart: muffled, stripped back,
  // a heartbeat on the kick), gear() (a boss at half health: faster, and up a tone).
  let heat = 0, dangerOn = false;
  const AUTO_FILLS = ['s.ss', 'ksks', 'tmml', '.sss', 'k.ss', 'ttmm', 'sskk', 's.s.'];
  const energyNow = () => Math.max(0, Math.min(3, intensity * 0.6 + heat));
  function rollSection(c) {                                              // a section is starting: this time round...
    const later = c.pass > 0 || c.secN > 0;
    c.useAlt = later && Math.random() < 0.5;
    c.noLead = false;   // (v3.247: the lead no longer sits whole sections out - with only bass and drums left the tune dropped 10-15 dB for up to a minute)
    c.lead = c.tr.chans.find(ch => !ch.drums && !ch.pluck && ch.w !== 'triangle' && !ch.rhythm);
  }
  function setSection(c, i) {
    if (c.song) { const n = c.song.order.length; if (i >= n) { i = 0; c.pass++; } c.secI = i; c.tr = c.song.secs[c.song.order[i]]; }
    else if (i > 0) c.pass++;
    c.secN++; c.step = 0;
    c.lift = c.level && c.pass % 3 === 2 ? 2 : 0;                         // every third time through the song: up a tone
    rollSection(c);
  }
  function playStep(c) {
    const t = c.next + (c.tr.swing && c.step % 2 ? c.tr.swing * c.dur : 0), F = c.fill, st16 = c.step % 16;   // (swing: the off-beat 16ths come late - a shuffle)
    const inFill = F && c.step >= F.from && c.step < F.to, left = inFill ? F.to - c.step : 0;
    if (st16 === 0) {                                                    // the bar line: how hot is it now?
      c.E = c.level ? energyNow() + (c.boost > 0 ? 1 : 0) : 3;
      if (c.boost > 0) c.boost--;
      if (c.level) c.bus.gain.setTargetAtTime(0.8 + 0.1 * Math.min(3, c.E), t, 0.25);   // and it gets a little louder as it builds
      c.autoFill = c.level && !inFill && c.E >= 1 && !dangerOn && c.bars % 4 === 3 ? AUTO_FILLS[Math.floor(Math.random() * AUTO_FILLS.length)] : null;
      if (c.level && c.E >= 3 && c.bars % 4 === 0 && !inFill) c.crash = true;
      c.bars++;
    }
    const E = c.E, tense = dangerOn && c.level;
    if (inFill) {
      const d = fillDrum(left, c.step);
      if (d) drum(d, t, c.bus, 0.7 + 0.5 * (1 - left / (F.to - F.from)));   // the roll swells into the downbeat
      if (left <= 4) noise({ ft: 'bandpass', f1: 600 + (5 - left) * 900, dur: c.dur * 1.1, vol: 0.05 + (5 - left) * 0.02, t, bus: c.bus });   // a rising whoosh
    }
    if (c.crash) { drum('c', t, c.bus, 1); c.crash = false; }
    const hats = c.level && E >= 1 && !inFill && !tense, floor = c.level && E >= 2 && !inFill && !tense, top = c.level && E >= 3 && !tense;
    const tp = Math.pow(2, ((c.lift || 0) + (c.gearTp || 0)) / 12);
    for (const ch of c.tr.chans) {
      const st = c.step % ch.steps;
      const evs = (ch === c.lead && c.useAlt && ch.byAlt ? ch.byAlt : ch.by)[st];
      if (ch.drums) {
        if (inFill) continue;
        if (tense) { if (st16 === 0 || st16 === 3) drum('k', t, c.bus, st16 ? 0.7 : 1); if (st16 === 8) drum('s', t, c.bus, 0.5); continue; }   // a heartbeat
        if (c.autoFill && st16 >= 12) { const d = c.autoFill[st16 - 12]; if (d !== '.') drum(d, t, c.bus, 0.9); continue; }   // this bar ends in a little fill
        const has = d => evs && evs.some(e => e.d === d);
        if (evs) for (const e of evs) { if (c.level && E < 1 && e.d === 'h') continue; drum(e.d, t, c.bus, ch.vol || 1); }
        if (floor && st % 4 === 0 && !has('k')) drum('k', t, c.bus, 0.85);           // four on the floor
        if (hats && !has('h') && !has('s')) drum('h', t, c.bus, top && st16 % 4 === 2 ? 1.5 : st % 2 ? 0.6 : 0.85); // running 16ths (open on the off-beat at full tilt)
        continue;
      }
      if (!evs) continue;
      if (c.level && ch.pluck && (tense || (E < 1 && !ch.keep))) continue;   // the arpeggio comes in as things warm up (keep: a breakdown's always plays - v3.247)
      if (inFill && ch.w !== 'triangle') continue;                        // only the bass rides through the fill
      if (ch === c.lead && c.noLead) continue;                            // the lead sits this section out
      for (const e of evs) {
        const f = 440 * Math.pow(2, (e.note - 69) / 12) * tp, dur = Math.max(0.05, e.len * c.dur * (ch.gate || 0.9));
        if (ch.w === 'dist') { guitar({ f, dur, vol: ch.vol * (tense && ch === c.lead ? 0.5 : 1), t, bus: c.bus, chord: ch.chord, pm: ch.pm && e.len <= 1, drive: ch.drive }); continue; }
        if (ch.w === 'triangle') c.rootF = f;                             // the bass note now: jingles take their key from it
        if (ch.w === 'wob') wob({ f, dur, vol: ch.vol * (tense && ch === c.lead ? 0.6 : 1), t, bus: c.bus }); else
        if (ch.w === 'ghost') ghost({ f, dur, vol: ch.vol * (tense && ch === c.lead ? 0.6 : 1), t, bus: c.bus }); else
        if (ch.w === 'choir') choir({ f, dur, vol: ch.vol, t, bus: c.bus }); else
        tone({ type: ch.w, duty: ch.duty, f, dur, vol: ch.vol, t, bus: c.bus, sustain: !ch.pluck });
        if (!c.level) continue;
        if (ch.pluck) { if (top) tone({ type: 'pulse', duty: 0.25, f: f * 2, dur: Math.min(dur, c.dur), vol: ch.vol * 0.55, t, bus: c.bus }); continue; }   // the arpeggio, doubled up top
        if (ch.w === 'triangle' || ch !== c.lead || tense) continue;
        if (E >= 2) tone({ type: 'pulse', duty: 0.125, f: f * 2, dur: Math.min(dur, c.dur * 1.5), vol: ch.vol * 0.3, t, bus: c.bus });   // sparkle on top
        if (E >= 2.5) tone({ type: 'pulse', duty: 0.5, f: f * Math.pow(2, -5 / 12), dur, vol: ch.vol * 0.4, t, bus: c.bus, sustain: true });   // a harmony a fourth under
      }
    }
  }

  // Ask for a fill into the next wave. Calls `go` on the new wave's downbeat; false if there's no level tune to do it.
  // `end`: this is the run-in to the boss, so the downbeat is a lone crash and then silence until the boss tune.
  function fill(go, next, end) {
    if (!ctx || ctx.state !== 'running' || !cur || !cur.level || muted) return false;
    if (cur.fill && !cur.fill.done) { cur.fill.go = go; cur.fill.next = next; cur.fill.end = end; return true; }
    const s = cur.step;
    let to = Math.ceil(s / 16) * 16;
    if (to - s < 12) to += 16;                                             // room for at least most of a bar
    cur.fill = { from: Math.max(s, to - 16), to, go, next, end, done: false };
    return true;
  }
  function setIntensity(n) {
    n = Math.max(0, Math.min(2, n | 0));
    if (n === intensity) return;
    intensity = n;
  }
  function setHeat(v) { heat = Math.max(0, Math.min(3, +v || 0)); }
  function boost() { if (cur && cur.level) { cur.boost = 4; cur.crash = true; } }
  function applyDanger(c, quick) { if (c && c.filt) c.filt.frequency.setTargetAtTime(dangerOn && c.level ? 1000 : 20000, ctx.currentTime, quick ? 0.01 : 0.25); }
  function danger(on) { on = !!on; if (on === dangerOn) return; dangerOn = on; if (ctx && cur) applyDanger(cur); }
  function gear() {                                                      // up a gear: faster, a tone higher, a crash
    if (!cur || cur.geared) return;
    cur.geared = true; cur.dur /= 1.1; cur.gearTp = 2; cur.crash = true;
  }

  // the music is written ahead of the clock. 0.45 s normally; ahead(sec) writes further, just before something
  // that will hold up the page (a level being built), so the tune carries on through the hold-up instead of cutting out.
  let aheadTo = 0;
  function ahead(sec) { if (!ctx || !cur || ctx.state !== 'running') return; aheadTo = ctx.currentTime + (sec || 1.5); tick(); }
  // the length of one step now: the section's own bpm, or a point on its tempo curve (tempo: [[step, bpm], ...], a
  // straight line between points - a ritardando or a run back up to speed), and 10% quicker once a boss gears up
  function stepDur(c) {
    const T = c.tr.tempo; let bpm = c.tr.bpm;
    if (T) for (let i = 1; i < T.length; i++) { if (c.step < T[i][0]) { bpm = T[i - 1][1] + (T[i][1] - T[i - 1][1]) * (c.step - T[i - 1][0]) / (T[i][0] - T[i - 1][0]); break; } bpm = T[i][1]; }
    return 60 / bpm / 4 / (c.geared ? 1.1 : 1);
  }
  function tick() {
    if (!ctx || !cur || ctx.state !== 'running') return;
    if (cur.next < ctx.currentTime - 0.1) cur.next = ctx.currentTime + 0.05;   // woke up late: don't burst
    const horizon = Math.max(ctx.currentTime + 0.45, aheadTo);
    while (cur && cur.next < horizon) {
      cur.dur = stepDur(cur);
      playStep(cur);
      cur.step++;
      cur.next += cur.dur;
      const F = cur.fill;
      if (F && !F.done && cur.step >= F.to) {                              // the downbeat: back to the top, one notch up
        F.done = true; cur.fill = null;
        const go = F.go, wait = Math.max(0, (cur.next - ctx.currentTime) * 1000);
        if (go) setTimeout(go, wait);
        if (F.end) {                                                       // into the boss: one crash, let it ring, then hush
          const old = cur; cur = null;
          drum('c', old.next, old.bus, 1);
          old.bus.gain.setValueAtTime(1, old.next + 0.5); old.bus.gain.linearRampToValueAtTime(0.0001, old.next + 1.1);
          setTimeout(() => { try { old.bus.disconnect(); } catch (e) { /* gone */ } }, wait + 1600);
          break;
        }
        setIntensity(F.next); cur.secI = 0; if (cur.song) cur.tr = cur.song.secs[cur.song.order[0]]; cur.step = 0; cur.bars = 0; cur.secN++; rollSection(cur); cur.crash = true;
        continue;
      }
      if (!cur.tr.loop && cur.step >= cur.tr.total) {
        const old = cur;
        cur = null;
        setTimeout(() => { try { old.bus.disconnect(); } catch (e) { /* gone */ } }, 4000);
        if (old.then) music(old.then);
        continue;
      }
      if (!cur.fill && cur.step >= cur.tr.total) setSection(cur, (cur.secI || 0) + 1);   // on to the next section (or round again)
    }
  }

  function stopCur(fade) {
    if (!cur) return;
    const old = cur;
    cur = null;
    const t = ctx.currentTime;
    old.bus.gain.cancelScheduledValues(t);
    old.bus.gain.setValueAtTime(old.bus.gain.value, t);
    old.bus.gain.linearRampToValueAtTime(0.0001, t + fade);
    setTimeout(() => { try { old.bus.disconnect(); } catch (e) { /* gone */ } }, (fade + 0.5) * 1000);
  }

  function music(name, then) {
    if (!ctx) return;
    if (cur && cur.name === name) return;
    stopCur(0.15);
    if (!name || !TRACKS[name]) return;
    const T = TRACKS[name], sng = T.song ? T : null, tr = sng ? sng.secs[sng.order[0]] : T;
    const bus = ctx.createGain(), filt = ctx.createBiquadFilter();
    bus.gain.value = 1; filt.type = 'lowpass'; filt.frequency.value = 20000; filt.Q.value = 0.7;
    bus.connect(filt); filt.connect(musicBus);
    const level = isLevelTrack(name);
    if (level) intensity = 0;
    cur = { name, tr, song: sng, secI: 0, secN: 0, pass: 0, bars: 0, E: 0, boost: 0, bus, filt, then, step: 0, next: ctx.currentTime + 0.08, dur: 60 / T.bpm / 4, level };
    rollSection(cur); applyDanger(cur, true);
    aheadTo = ctx.currentTime + 1.2; tick();                              // a head start, in case the page is busy right now
  }

  // ------------------------------------------------------------ browser plumbing
  ['pointerup', 'touchend', 'click', 'keydown'].forEach(ev => window.addEventListener(ev, () => init(), { passive: true }));
  document.addEventListener('visibilitychange', () => {
    if (!ctx) return;
    if (document.hidden) ctx.suspend(); else ctx.resume();     // silence when the app is in the background
  });
  const btn = document.getElementById('mute');
  if (btn) {
    btn.textContent = muted ? '🔇' : '🔊';
    btn.addEventListener('click', e => { e.stopPropagation(); init(); setMuted(!muted); });
  }

  // duck the music for a moment (under an announcement)
  function duck(sec) {
    if (!ctx || !musicBus || muted) return;
    const t = ctx.currentTime, full = (paused ? 0.12 : 0.5) * vol.music;
    musicBus.gain.cancelScheduledValues(t); musicBus.gain.setValueAtTime(musicBus.gain.value, t);
    musicBus.gain.linearRampToValueAtTime(full * 0.3, t + 0.03); musicBus.gain.setValueAtTime(full * 0.3, t + (sec || 0.5)); musicBus.gain.linearRampToValueAtTime(full, t + (sec || 0.5) + 0.25);
  }

  // RAIN: one looping hiss (soft, filtered noise) whose level follows how much rain is on screen (0..1)
  // (v3.247: it was a bright 900-5200 Hz hiss only ~4 dB under the music - through a phone speaker it buried the tune.
  //  Now a darker 600-2600 Hz wash, about 15 dB under the music: you hear it in the gaps, not over the top.)
  let rainG = null;
  const RAIN_VOL = 0.025;
  function rain(level) {
    if (!ctx || !noiseBuf) return;
    if (!rainG) {
      if (level <= 0.01) return;
      const src = ctx.createBufferSource(); src.buffer = noiseBuf; src.loop = true;
      const hp = ctx.createBiquadFilter(); hp.type = 'highpass'; hp.frequency.value = 600;
      const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 2600;
      rainG = ctx.createGain(); rainG.gain.value = 0;
      src.connect(hp); hp.connect(lp); lp.connect(rainG); rainG.connect(sfxBus); src.start();
    }
    rainG.gain.setTargetAtTime(RAIN_VOL * Math.max(0, Math.min(1, level)), ctx.currentTime, 0.4);
  }

  return {
    ahead, rain,
    // (v3.248) another file adds its own sounds: { name: (A) => ... } where A = { tone, noise, wobble, arp, now }
    addSfx(bank) { const A = { tone, noise, wobble, arp, now: () => ctx.currentTime }; for (const k in bank) if (!SFX[k]) SFX[k] = () => bank[k](A); },
    init, sfx, say, jet, music, fill, duck, intensity: setIntensity, heat: setHeat, boost, danger, gear,
    pause(on) { paused = on; if (musicBus) musicBus.gain.setTargetAtTime((on ? 0.12 : 0.5) * vol.music, ctx.currentTime, 0.05); if (on) jet(false); },
    setVolume, getVolume: (kind) => vol[kind],
    jingle: music,
    isMuted: () => muted,
    setMuted,
    // test helpers
    _rms: () => {
      if (!analyser) return -1;
      const a = new Float32Array(analyser.fftSize);
      analyser.getFloatTimeDomainData(a);
      let s = 0;
      for (let i = 0; i < a.length; i++) s += a[i] * a[i];
      return Math.sqrt(s / a.length);
    },
    _state: () => (ctx ? ctx.state : 'none'),
    _track: () => (cur ? cur.name : null),
    _music: () => (cur ? { step: cur.step, lvl: intensity, E: cur.E, sec: cur.song ? cur.song.order[cur.secI] : '', pass: cur.pass, alt: cur.useAlt, noLead: cur.noLead, lift: cur.lift, fill: cur.fill ? { from: cur.fill.from, to: cur.fill.to } : null, dur: cur.dur } : null)
  };
})();
