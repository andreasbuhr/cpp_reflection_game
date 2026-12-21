#!/bin/bash
# Spike: assemble the static website into spike/site/, ready for any static
# host. The page files come from git; the compiler, headers and license texts
# come from a toolchain bundle (see package-toolchain.sh).
#
#   site/index.html   redirect to web/
#   site/web/         the test page and its worker
#   site/out/         cc1plus (WebAssembly), packed headers, toolchain.json
#   site/puzzles/     sample puzzles (used by the timing module)
#   site/licenses/    license texts for everything that is shipped
#
# Usage: build-site.sh [bundle directory]   (default: spike/work/toolchain)
set -euo pipefail

SPIKE="$(cd "$(dirname "$0")/.." && pwd)"
BUNDLE="${1:-$SPIKE/work/toolchain}"
SITE="$SPIKE/site"

for f in out/cc1plus.mjs out/cc1plus.wasm out/sysroot.pack out/toolchain.json licenses/COPYING3; do
  [[ -f "$BUNDLE/$f" ]] || { echo "missing $BUNDLE/$f; run package-toolchain.sh" >&2; exit 1; }
done

rm -rf "$SITE"
mkdir -p "$SITE"
cp -R "$SPIKE/web" "$SPIKE/puzzles" "$BUNDLE/out" "$BUNDLE/licenses" "$SITE/"

cat > "$SITE/index.html" <<'HTML'
<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta http-equiv="refresh" content="0; url=web/">
<title>C++26 Reflection Game</title>
</head>
<body><a href="web/">Continue to the compiler test page</a></body>
</html>
HTML
# Tell GitHub Pages to serve the files as they are.
touch "$SITE/.nojekyll"

du -sh "$SITE"
find "$SITE" -type f | sed "s#$SITE/##" | sort
