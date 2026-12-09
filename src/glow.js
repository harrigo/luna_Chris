// =====================================================================================================================
//  glow.js - CALMER LIGHT (v3.242). The shots, their halos and trails, the muzzle flashes and the pools of light they
//  throw were smooth additive blobs, and bright ones: soft modern glow laid over pixel art, strobing with every shot.
//  Now that light is drawn the pixel way - a few flat steps of brightness joined by ordered dither, one screen pixel
//  to a dot - and the dither slowly CRAWLS (each dot's threshold cycles), so a glow shimmers like embers, not a lamp.
//
//  HOW: one small WebGL pipeline (the normal sprite shader with a last step added) that anything additive can be put
//  on with dglow(obj): it takes whatever brightness the object would have drawn and snaps it to DG_STEPS levels with
//  a 4x4 Bayer threshold read from the screen position. Works on images and on Graphics alike. No WebGL: nothing
//  changes (the object draws as it always did).
//  Everything is also simply DIMMER: LIGHT_K scales every light pool, FLASH_K every full-screen flash in the levels.
// =====================================================================================================================
const LIGHT_K = 0.5;             // every light halo (addLight, muzzle, lava, pick-ups...) at this much of its old brightness
const FLASH_K = 0.3;             // full-screen camera flashes in the levels: this much of a full white-out
const DG_STEPS = 6, DG_CRAWL = 0.25;  // brightness steps (v3.253: 6, finer, so the dots are fainter); how fast the dither crawls
const DG_K = 0.6;                // v3.253: every dithered glow (shot halos, trails, light pools) at this much of its brightness
const DG_FRAG = [
  '#define SHADER_NAME LC_DGLOW_FS',
  '#ifdef GL_FRAGMENT_PRECISION_HIGH', 'precision highp float;', '#else', 'precision mediump float;', '#endif',
  'uniform sampler2D uMainSampler[%count%];',
  'uniform float uCrawl;',
  'varying vec2 outTexCoord;', 'varying float outTexId;', 'varying float outTintEffect;', 'varying vec4 outTint;',
  'float m2(vec2 p) { return p.x * 2.0 + p.y * 3.0 - p.x * p.y * 4.0; }',                       // 2x2: 0 2 / 3 1
  'float bayer(vec2 p) { return (m2(floor(mod(p, 2.0))) * 4.0 + m2(floor(mod(p * 0.5, 2.0))) + 0.5) / 16.0; }',
  'float hash(vec2 p) { p = fract(p * vec2(0.1031, 0.1137)); p += dot(p, p.yx + 33.33); return fract((p.x + p.y) * p.x); }',   // a scatter, not a grid
  'void main () {',
  '  vec4 texture;',
  '  %forloop%',
  '  vec4 texel = vec4(outTint.bgr * outTint.a, outTint.a);',
  '  vec4 color = texture * texel;',
  '  if (outTintEffect == 1.0) { color.rgb = mix(texture.rgb, outTint.bgr * outTint.a, texture.a); }',
  '  else if (outTintEffect == 2.0) { color = texel; }',
  '  color *= ' + DG_K.toFixed(3) + ';',
  '  float a = color.a;',
  '  if (a < 0.004) { gl_FragColor = vec4(0.0); return; }',
  '  vec2 fp = floor(gl_FragCoord.xy);',
  '  float th = fract(mix(bayer(fp), hash(fp), 0.75) + uCrawl);',   // (v3.253: mostly a random scatter, so no even checker pattern)
  '  float q = min(1.0, floor(a * ' + DG_STEPS + '.0 + th) / ' + DG_STEPS + '.0);',
  '  gl_FragColor = color * (q / a);',
  '}'
].join('\n');
let DGPipe = null;
function dglowName(scene) {
  try {
    const rn = scene.game.renderer; if (!rn || rn.type !== Phaser.WEBGL || !rn.pipelines || /[?&]nodg/.test(location.search)) return null;
    if (!rn.pipelines.has('LCDGlow')) {
      if (!DGPipe) DGPipe = class extends Phaser.Renderer.WebGL.Pipelines.MultiPipeline {
        constructor(game) { super({ game, name: 'LCDGlow', fragShader: DG_FRAG }); }
        onPreRender() { this.set1f('uCrawl', (this.game.loop.time / 1000 * DG_CRAWL) % 1); }
        onBind() { this.set1f('uCrawl', (this.game.loop.time / 1000 * DG_CRAWL) % 1); }
      };
      rn.pipelines.add('LCDGlow', new DGPipe(scene.game));
    }
    return 'LCDGlow';
  } catch (e) { return null; }
}
// draw this (additive) object's light the pixel way; returns the object
function dglow(o) { try { const n = o && o.scene && o.setPipeline && dglowName(o.scene); if (n) o.setPipeline(n); } catch (e) { /* as it was */ } return o; }
// the level's camera flashes, turned down (one patch per camera)
function softFlash(scene) {
  const cam = scene.cameras && scene.cameras.main; if (!cam || cam.__soft || !cam.flashEffect) return;
  cam.__soft = true; const f = cam.flash;
  cam.flash = function () { if (!this.flashEffect.isRunning) this.flashEffect.alpha = FLASH_K; return f.apply(this, arguments); };
}
