// MUSIC MAP: render a tune (and, optionally, the rain hiss) faster than real time with an OfflineAudioContext, and
// write a WAV plus a timeline of which section / energy was playing when. Pair it with musicmap.py, which measures the
// loudness second by second as a phone speaker plays it (350 Hz high-pass) and flags the quiet stretches.
//   node tools/test/musicmap.js TRACK SECS OUT.wav [ENERGY=0.6] [RAIN=0]
// ENERGY: the game's energy 0..3 (wave tier x0.6 + heat). RAIN: 0..1, how much rain is on screen (Sound.rain).
// Loads only src/audio.js, so it needs no site build. Run from the repo root (or set LC_REPO).
const { chromium } = require('playwright');
const fs = require('fs'), path = require('path');
const REPO = process.env.LC_REPO || path.resolve(__dirname, '../..');
const [TRACK, SECS_, OUT, EN_, RAIN_] = process.argv.slice(2);
const SECS = +SECS_ || 120, EN = EN_ === undefined ? 0.6 : +EN_, RAIN = +RAIN_ || 0, SR = 44100;
(async () => {
  const b = await chromium.launch({ args: ['--autoplay-policy=no-user-gesture-required'] });
  const pg = await b.newPage();
  const errs = []; pg.on('pageerror', e => errs.push(String(e).slice(0, 300)));
  await pg.addInitScript(({ SECS, SR }) => {
    const OC = window.OfflineAudioContext;
    window.AudioContext = function () { const c = new OC(2, Math.ceil(SECS * SR), SR); Object.defineProperty(c, 'state', { get: () => 'running' }); window.__oc = c; return c; };
    const si = window.setInterval; window.setInterval = (fn, ms, ...r) => (ms === 40 ? 0 : si(fn, ms, ...r));   // no real-time ticker: the render drives it
  }, { SECS, SR });
  await pg.route('http://mm.local/', r => r.fulfill({ contentType: 'text/html', body: '<html><body></body></html>' }));
  await pg.goto('http://mm.local/');
  await pg.addScriptTag({ content: fs.readFileSync(path.join(REPO, 'src/audio.js'), 'utf8') + '\nwindow.Sound = Sound;' });
  const res = await pg.evaluate(async ({ TRACK, SECS, EN, RAIN }) => {
    Sound.init(); const c = window.__oc;
    Sound.music(TRACK);   // (a level tune starts at intensity 0, so set the energy after it)
    Sound.intensity(Math.min(2, Math.floor(EN / 0.6))); Sound.heat(Math.max(0, EN - Math.min(2, Math.floor(EN / 0.6)) * 0.6)); if (RAIN) Sound.rain(RAIN);
    const tl = [];
    for (let t = 0.25; t < SECS - 0.1; t += 0.25) c.suspend(t).then(() => { const m = Sound._music(); tl.push([+c.currentTime.toFixed(2), m ? m.sec : '', m ? m.noLead : false, m ? +m.E.toFixed(2) : 0, m ? m.alt : false]); Sound.ahead(0.6); c.resume(); });
    const buf = await c.startRendering();
    const L = buf.getChannelData(0), u8 = new Uint8Array(L.buffer); let s = '';
    for (let i = 0; i < u8.length; i += 0x8000) s += String.fromCharCode.apply(null, u8.subarray(i, i + 0x8000));
    return { pcm: btoa(s), tl };
  }, { TRACK, SECS, EN, RAIN });
  const f32 = Buffer.from(res.pcm, 'base64'), n = f32.length / 4, pcm = Buffer.alloc(n * 2);
  for (let i = 0; i < n; i++) pcm.writeInt16LE(Math.max(-32768, Math.min(32767, Math.round(f32.readFloatLE(i * 4) * 32767))), i * 2);
  const h = Buffer.alloc(44);
  h.write('RIFF', 0); h.writeUInt32LE(36 + pcm.length, 4); h.write('WAVEfmt ', 8); h.writeUInt32LE(16, 16); h.writeUInt16LE(1, 20); h.writeUInt16LE(1, 22);
  h.writeUInt32LE(SR, 24); h.writeUInt32LE(SR * 2, 28); h.writeUInt16LE(2, 32); h.writeUInt16LE(16, 34); h.write('data', 36); h.writeUInt32LE(pcm.length, 40);
  fs.writeFileSync(OUT, Buffer.concat([h, pcm]));
  fs.writeFileSync(OUT.replace(/\.wav$/, '') + '.tl.json', JSON.stringify(res.tl));
  console.log('saved', OUT, errs.slice(0, 3));
  await b.close();
})();
