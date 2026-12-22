#!/bin/bash
# SPDX-License-Identifier: GPL-3.0-or-later
# Copyright (C) 2026 Andreas Buhr. Part of The Reflection Workshop; see LICENSE.txt.
# Spike: check that the WebAssembly cc1plus and the native reference compiler
# (built by build-native-reference.sh) agree on every sample puzzle: same exit
# status and byte-identical diagnostics.
#
# Usage: compare-native.sh [puzzle.cpp ...]   (default: all of spike/puzzles)
set -euo pipefail

SPIKE="$(cd "$(dirname "$0")/.." && pwd)"
IMAGE="${IMAGE:-gcc:16.2.0}"
VOL_INSTALL=cpp-reflection-game-native-install
CMP="$SPIKE/work/cmp"
rm -rf "$CMP" && mkdir -p "$CMP"

if [[ $# -gt 0 ]]; then files=("$@"); else files=("$SPIKE"/puzzles/*.cpp); fi

docker run --rm -v "$VOL_INSTALL":/opt/gcc-trunk:ro -v "$SPIKE/puzzles":/p:ro \
  -v "$CMP":/cmp "$IMAGE" bash -c '
    cd /p
    for f in *.cpp; do
      /opt/gcc-trunk/bin/g++ -std=c++26 -freflection -fsyntax-only \
        -fdiagnostics-color=never "$f" > "/cmp/${f%.cpp}.native.txt" 2>&1
      echo "exit=$?" >> "/cmp/${f%.cpp}.native.txt"
    done'

fail=0
for f in "${files[@]}"; do
  b="$(basename "$f" .cpp)"
  node "$SPIKE/scripts/run-node.mjs" "$f" > "$CMP/$b.wasm-full.txt" 2>&1 || true
  # Drop the timing figures from the runner's last line.
  sed -E 's/^(exit=-?[0-9]+)  setup=.*/\1/' "$CMP/$b.wasm-full.txt" > "$CMP/$b.wasm.txt"
  if diff -q "$CMP/$b.wasm.txt" "$CMP/$b.native.txt" >/dev/null; then
    printf '%-14s identical  %s\n' "$b" "$(tail -1 "$CMP/$b.wasm-full.txt")"
  else
    printf '%-14s DIFFERS\n' "$b"
    diff "$CMP/$b.wasm.txt" "$CMP/$b.native.txt" | head -20
    fail=1
  fi
done
exit $fail
