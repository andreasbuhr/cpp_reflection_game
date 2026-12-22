#!/bin/bash
# SPDX-License-Identifier: GPL-3.0-or-later
# Copyright (C) 2026 Andreas Buhr. Part of The Reflection Workshop; see LICENSE.txt.
# Assembles the static website into spike/site/, ready for any static host.
# The game and the page files come from git; the compiler, its headers and
# the license texts come from a toolchain bundle (see package-toolchain.sh).
#
# The site keeps the folder layout of the repository, so that the game finds
# the drawing code, the list of skills and the compiler under the same
# relative addresses as during development:
#
#   site/index.html        redirect to game/
#   site/sw.js             the service worker (a copy of game/sw.js; it has to
#                          sit at the top to serve the start address offline)
#   site/LICENSE.txt       the GNU General Public License, version 3
#   site/game/             the game: page, about page, style, scripts, fonts
#   site/planning/         only the drawing code and data that the game loads
#   site/spike/out/        cc1plus (WebAssembly), packed headers, toolchain.json
#   site/spike/web/        the compiler test page and its worker
#   site/spike/puzzles/    sample puzzles (used by the test page)
#   site/spike/licenses/   license texts for everything that is shipped
#
# Usage: build-site.sh [bundle directory]   (default: spike/work/toolchain)
set -euo pipefail

SPIKE="$(cd "$(dirname "$0")/.." && pwd)"
REPO="$(cd "$SPIKE/.." && pwd)"
BUNDLE="${1:-$SPIKE/work/toolchain}"
SITE="$SPIKE/site"

for f in out/cc1plus.mjs out/cc1plus.wasm out/sysroot.pack out/toolchain.json licenses/COPYING3; do
  [[ -f "$BUNDLE/$f" ]] || { echo "missing $BUNDLE/$f; run package-toolchain.sh" >&2; exit 1; }
done

rm -rf "$SITE"
mkdir -p "$SITE/spike" "$SITE/game" "$SITE/planning/design-language" "$SITE/planning/curriculum"
cp -R "$SPIKE/web" "$SPIKE/puzzles" "$BUNDLE/out" "$BUNDLE/licenses" "$SITE/spike/"

# The game: everything a browser loads, nothing that only development needs.
cp "$REPO/game/index.html" "$REPO/game/about.html" "$REPO/game/style.css" "$SITE/game/"
# The licence of the game itself, linked from game/about.html.
cp "$REPO/LICENSE.txt" "$SITE/LICENSE.txt"
cp -R "$REPO/game/src" "$REPO/game/fonts" "$SITE/game/"
cp "$REPO/game/sw.js" "$SITE/sw.js"
# The version a player sees: 0.<number of commits>, with the date of the last
# commit. A copy of the repository without its whole history cannot count them.
if [[ "$(git -C "$REPO" rev-parse --is-shallow-repository)" != false ]]; then
  echo "the version number needs the whole history: fetch without a depth limit" >&2; exit 1
fi
cat > "$SITE/game/src/version.js" <<JS
// Written by spike/scripts/build-site.sh; see game/src/version.js in the repository.
export const VERSION = { number: '0.$(git -C "$REPO" rev-list --count HEAD)', date: '$(git -C "$REPO" log -1 --format=%cs)', commit: '$(git -C "$REPO" rev-parse --short HEAD)' };
export const versionLabel = () => 'v' + VERSION.number;
export const versionLine = () => 'Version ' + VERSION.number + ' of ' + VERSION.date;
JS
# The folders the game may import from (game/test/site.test.js checks this).
cp -R "$REPO/planning/design-language/tools" "$REPO/planning/design-language/data" "$SITE/planning/design-language/"
cp -R "$REPO/planning/curriculum/data" "$SITE/planning/curriculum/"
find "$SITE/planning" -type f ! -name '*.mjs' -delete

redirect() {   # redirect <file> <target> <link text>
  mkdir -p "$(dirname "$1")"
  cat > "$1" <<HTML
<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta http-equiv="refresh" content="0; url=$2">
<title>The Reflection Workshop</title>
</head>
<body><a href="$2">$3</a></body>
</html>
HTML
}
redirect "$SITE/index.html" "game/" "Continue to the game"
# The compiler test page lived here before the game existed.
redirect "$SITE/web/index.html" "../spike/web/" "The compiler test page has moved"

# Tell GitHub Pages to serve the files as they are.
touch "$SITE/.nojekyll"

du -sh "$SITE"
find "$SITE" -type f | sed "s#$SITE/##" | sort
