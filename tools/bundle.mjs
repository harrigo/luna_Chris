// Combine the game scripts into one minified file for the live site (the deploy workflow runs this on _site).
//
//     node tools/bundle.mjs <site dir>
//
// Reads the script list from <site>/src/boot.js, joins them in that order, minifies them (esbuild: whitespace and
// syntax, plus local names - top-level names stay as they are, because the files share them), and writes
// <site>/src/game.<content hash>.js. Then it tells boot.js to load that one file instead of the 70-odd separate ones.
// The hash in the name means a phone only downloads it again when the game has actually changed.
// The separate files are still deployed: add ?dev to the address to load them one by one (readable errors).
import { readFileSync, writeFileSync } from 'fs';
import { createHash } from 'crypto';
import { join } from 'path';
import { transformSync } from 'esbuild';

const site = process.argv[2] || '.';
const bootPath = join(site, 'src', 'boot.js'), boot = readFileSync(bootPath, 'utf8');
const files = JSON.parse(boot.match(/var files = (\[[^\]]*\])/)[1].replace(/'/g, '"'));
const src = files.map(f => '// ---- ' + f + '\n' + readFileSync(join(site, f), 'utf8') + '\n;').join('\n');
const out = transformSync(src, { loader: 'js', minify: true, target: 'es2020', legalComments: 'none' }).code;
const hash = createHash('sha1').update(out).digest('hex').slice(0, 10), name = 'src/game.' + hash + '.js';
writeFileSync(join(site, name), out);
writeFileSync(bootPath, "window.LC_BUNDLE = '" + name + "';\n" + boot);
console.log(name, (src.length / 1e6).toFixed(2) + ' MB ->', (out.length / 1e6).toFixed(2) + ' MB,', files.length, 'files');
