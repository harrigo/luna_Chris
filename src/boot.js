// Loads the game scripts in order. The list lives here, not in index.html, because GitHub Pages lets
// browsers cache index.html for up to 10 minutes: a stale copy would load the new scripts but miss a
// newly added file (that's how "Sound is not defined" happened in v0.5). index.html always fetches this
// file fresh, so add new scripts here.
(function () {
  var files = ['src/canvasfix.js', 'src/tipsy.js', 'src/pad.js', 'src/cheat.js', 'src/board.js', 'src/audio.js', 'src/palette.js', 'src/textures.js', 'src/intro.js', 'src/ending.js', 'src/arrival.js', 'src/chris.js', 'src/levels.js', 'src/menu.js', 'src/atlas.js', 'src/zerog.js', 'src/freefall.js', 'src/centrifuge.js', 'src/diner.js', 'src/minecart.js', 'src/core.js', 'src/mandoline.js', 'src/milkmaid.js', 'src/mozz.js', 'src/magmagolem.js', 'src/gorge.js', 'src/saucer.js', 'src/armada.js', 'src/labyrinth.js', 'src/labrooms.js', 'src/parmart.js', 'src/seaart.js', 'src/parmesan.js', 'src/parmfolk.js', 'src/crawler.js', 'src/blimp.js', 'src/proplife.js', 'src/grotrats.js', 'src/enemyanim.js', 'src/ice.js', 'src/kegs.js', 'src/chef.js', 'src/hop.js', 'src/bike.js', 'src/dog.js', 'src/roundup.js', 'src/gflip.js', 'src/lightsout.js', 'src/deaths.js', 'src/parmboss.js', 'src/parmcity.js', 'src/fondue.js', 'src/depth.js', 'src/bglife.js', 'src/fx.js', 'src/tweak.js', 'src/pixellook.js', 'src/bossart.js', 'src/reart.js', 'src/achieve.js', 'src/toons.js', 'src/shop.js', 'src/slotmath.js', 'src/fruity.js', 'src/tent.js', 'src/divebar.js', 'src/photo.js', 'src/barroom.js', 'src/telemetry.js', 'src/net.js', 'src/smash.js', 'src/style.js', 'src/skillfoes.js', 'src/cheesetime.js', 'src/training.js', 'src/run.js', 'src/runmap.js', 'src/cavern.js', 'src/camptoys.js', 'src/runhub.js', 'src/campfolk.js', 'src/story.js', 'src/beachball.js', 'src/campgrow.js', 'src/bossrush.js', 'src/capeintro.js', 'src/pixmatch.js', 'src/glow.js', 'src/hud.js', 'src/crowd.js', 'src/croque.js', 'src/swamp.js', 'src/cave.js', 'src/factory.js', 'src/main.js'], q = '?t=' + Date.now();
  // on the live site the deploy joins all of these into one minified file (tools/bundle.mjs) and sets
  // LC_BUNDLE: one download, cached until the game changes. ?dev loads the separate files instead (readable errors).
  if (window.LC_BUNDLE && !/[?&]dev\b/.test(location.search)) { files = [window.LC_BUNDLE]; q = ''; }
  (function next(i) {
    if (window.LCBoot) LCBoot.set(0.2 + 0.4 * i / files.length, i < files.length / 2 ? 'UNPACKING THE SHOPPING' : 'SHARPENING THE MAC-GRINDER');
    if (i >= files.length) return;
    // a script that hasn't arrived in 10s is asked for again (fresh URL); a second failure is shown on screen
    (function load(attempt) {
      window.LCStage = files[i].replace('src/', '').toUpperCase() + (attempt ? ' (RETRY)' : '');
      var s = document.createElement('script'), fin = false, timer = setTimeout(function () { if (fin) return; fin = true; if (attempt) fail(); else load(1); }, files.length === 1 ? 30000 : 10000);
      function fail() { var b = document.getElementById('err'); b.style.display = 'block'; b.textContent += 'Failed to load ' + files[i] + '\n'; }
      s.src = files[i] + q + (attempt ? (q ? '&' : '?') + 'r=' + Date.now() : '');
      s.onload = function () { if (fin) return; fin = true; clearTimeout(timer); next(i + 1); };
      s.onerror = function () { if (fin) return; fin = true; clearTimeout(timer); if (attempt) fail(); else load(1); };
      document.body.appendChild(s);
    })(0);
  })(0);
})();
