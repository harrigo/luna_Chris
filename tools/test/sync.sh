#!/bin/sh
# Build a local copy of the game for the Playwright tests (they block the internet, so Phaser is served locally).
# Usage: sh tools/test/sync.sh            -> /tmp/lc_site (or $LC_SITE)
REPO=$(cd "$(dirname "$0")/../.." && pwd); SITE=${LC_SITE:-/tmp/lc_site}
mkdir -p "$SITE"; rm -rf "$SITE/src" "$SITE/assets"
cp -r "$REPO/src" "$REPO/index.html" "$REPO/assets" "$SITE/"
if [ ! -f "$SITE/phaser.min.js" ]; then
  D=$(mktemp -d); (cd "$D" && npm pack phaser@3.80.1 --silent >/dev/null 2>&1 && tar xzf phaser-3.80.1.tgz) && cp "$D/package/dist/phaser.min.js" "$SITE/"; rm -rf "$D"
fi
sed -i "s#https://cdn.jsdelivr.net/npm/phaser@3.80.1/dist/phaser.min.js#phaser.min.js#" "$SITE/index.html"
[ -f "$SITE/phaser.min.js" ] && echo "site ready: $SITE" || echo "WARNING: phaser.min.js missing in $SITE"
