# Luna Chris - working notes for Claude

A mobile-first Phaser 3.80.1 action game (Chris the space chef, round planets, cheese everything). Plain JavaScript,
no framework, no build step for development. Every push to `main` deploys to GitHub Pages
(`.github/workflows/deploy.yml`, which also packs `assets/sprites` and bundles/minifies the scripts).
Live: https://harrigo.github.io/Luna_chris/ - the build number shows top-right (`BUILD` in `src/main.js`).

## The owner
- UK English everywhere (colour, grey, centre...).
- Tests on an **Android phone in landscape only**. Judge every visual change at phone size (e.g. 870x412 CSS px).
- He is not a programmer: report results in plain language - what changed, what it looks/sounds like, any trade-off.
  Send screenshots / short videos / MP3s of the change rather than describing code.
- Taste: hand-drawn retro pixel look; music stays retro chip / 16-bit (he dislikes anything that sounds "less retro").
  Minimal on-screen text. **Never use one-sided coloured borders** (a thick accent stripe down one side of a card).
- Slot machines (fruity.js / slotmath.js): keep return-to-player at **120% max**.

## The routine for EVERY change
1. Make the change. Test it (below) - at least `smoke.py` for anything non-trivial.
2. Bump `const BUILD = 'vX.YYY'` in `src/main.js` (one step per change set, e.g. v3.242 -> v3.243).
3. Append a `## vX.YYY - title` section to the end of `GAME_DESIGN.md`: what and why, numbers that changed.
4. Commit `vX.YYY: short summary`, push to `main`.
5. Watch the deploy: `gh run list -R harrigo/luna_Chris -L 1`. If it fails with a GitHub-side error
   ("No artifacts named github-pages", startup_failure) re-run it:
   `gh workflow run "Deploy to GitHub Pages" --ref main -R harrigo/luna_Chris`.
6. Send the before/after evidence and a short plain-language summary.

## Map of the code (src/)
Scripts are plain globals loaded in order by `boot.js` (`var files = [...]`) - a new file must be added there, before
whatever uses it. The main level scene is `Level1` in `main.js`; most systems are mixins `Object.assign`ed onto it.
- `main.js` - the level scene: player, shooting, enemies, bullets, waves, `place()` (puts sprites on the curved
  planet), lights (`addLight`, `drawLights`), particles, `densTex` (finer redraws of enlarged enemies), `TEX_DENS`,
  `BOSS_DENS`, game config / screen fitting at the bottom.
- `levels.js` - every level's definition (`LEVELS`), the procedural texture generators (`pixTex`, `pixTexS`,
  planets, nebulae...). `textures.js`, `toons.js`, `bossart.js`, `seaart.js`, `parmart.js`, `reart.js` - more art.
- One file per boss / special level: `milkmaid.js`, `fondue.js`, `mandoline.js`, `armada.js`, `saucer.js` (Rat King),
  `croque.js`, `magmagolem.js`, `parmesan.js`/`parmcity.js`/`parmboss.js`, `swamp.js`, `ice.js`, `labyrinth.js`...
- `chris.js` - Chris's posable rig. `enemyanim.js`, `crowd.js` (enemies don't clump), `skillfoes.js`.
- `hud.js` (HUD + sky), `fx.js` (bloom/grade, shadows), `depth.js` (planet depth layers), `glow.js` (stepped,
  dithered additive light + dimmer flashes), `pixmatch.js` (finer copies of anything shown at big pixels).
- `audio.js` - procedural WebAudio chip tracker: every tune is data (`build`/`song`), plus all SFX.
- `runhub.js`/`run.js`/`runmap.js` - roguelite run mode and the Moon Camp. `shop.js`, `fruity.js` (slots), `menu.js`.
- `assets/sprites/*.png` - hand-made / baked PNGs that override a code-drawn texture of the same key.

## Rules that keep the art consistent (see STYLE_GUIDE.md)
- One pixel size: one art pixel = one world unit (Chris at `RIG_SCALE = 1`). Don't scale art up - redraw it finer.
  Backdrops follow it too (skies at 1 screen px; `pixmatch.js` refines anything still shown big).
- Pixel coordinates in pixSprite drawings must be whole numbers (fractions break the art).
- A baked PNG in `assets/sprites` overrides the code drawing with the same key: new animation frames need NEW keys.
- Hitboxes: be slightly generous to the player (`shotHits`/`artHit` are pixel-accurate and swept; `touchFair`).

## Testing (tools/test) - headless Chromium + Playwright, Python
First build the local copy of the site (the tests block the internet, so Phaser is served locally):
`sh tools/test/sync.sh` -> `/tmp/lc_site` (override with `LC_SITE=...`). Re-run it after every code change.
Run the scripts from a scratch folder (they write screenshots into the current directory). PORT is any free port.
- `smoke.py PORT` - every menu, bonus scene and level (plays a bit, spawns the boss). Prints errors. Run before shipping.
- `probe.py PORT LEVEL "s=>expr"` - start a level, evaluate a JS expression against the scene, print JSON.
- `shots.py PORT LEVEL OUTPREFIX [n]` - fight with fire held, screenshot when shots are on screen.
- `btest.py PORT LEVEL OUTDIR framesCSV stateExpr [vid]` - boss frames sheet + fight screenshots / video.
- `bossaudit.py`, `clump.py PORT SITE [levels]` - boss behaviour audit; enemy clumping stats.
- `rec.py PORT TRACK SECS OUT.webm [intensity]` - record a music track; check loudness with ffmpeg
  (target: all level tunes within ~3 dB through a 350 Hz high-pass, i.e. as a phone speaker plays them).
- `pxinv.py PORT 1,2,3` + `pxsum.py` - pixel-size inventory of every object (finds art shown at chunky pixels).
- `ltime.py PORT SITE` - level load times.
Useful URL flags: `?skipintro`, `?fps`, `?dev` (unbundled), `?nopm` (pixmatch off), `?nodg` (dithered glow off).
Screenshots for the owner: `deviceScaleFactor: 2`; checks only you look at: 1.

## Where things stand / likely next work
- Owner's priorities: sprites (character art quality), music, balancing.
- Sprites: code-drawn art has a ceiling; the best route is PNG art (pixel artist / packs) dropped into
  `assets/sprites` with the same keys, then sized, framed and hit-boxed in code.
- Full history of every change and decision: `GAME_DESIGN.md` (long - search it, don't read it all).
