#!/bin/bash
# SPDX-License-Identifier: GPL-3.0-or-later
# Copyright (C) 2026 Andreas Buhr. Part of The Reflection Workshop; see LICENSE.txt.
# Spike: build a native GCC from the same source tree inside Docker.
#
# It serves two purposes:
#   1. libstdc++ headers that match the compiler exactly (<meta> relies on
#      compiler built-ins, so headers from another GCC version do not work).
#   2. A reference compiler to compare the WebAssembly cc1plus against.
#
# The build and the installed compiler live in Docker volumes, so re-running
# continues where it stopped. Results needed on the host are written to
# spike/work/native/:
#   headers.tar       every header the full standard library pulls in
#   closure.txt       the list of those headers (absolute paths)
#   include-dirs.txt  the compiler's system include directories, in order
#   version.txt       g++ --version
#
# Usage: build-native-reference.sh [build|extract|all]
set -euo pipefail

SPIKE="$(cd "$(dirname "$0")/.." && pwd)"
SRC="${GCC_SRC:-$SPIKE/work/src/gcc-trunk}"
OUT="$SPIKE/work/native"
IMAGE="${IMAGE:-gcc:16.2.0}"
VOL_BUILD=cpp-reflection-game-native-build
VOL_INSTALL=cpp-reflection-game-native-install
PREFIX=/opt/gcc-trunk
JOBS="${JOBS:-8}"
step="${1:-all}"

mkdir -p "$OUT"

if [[ "$step" == build || "$step" == all ]]; then
  docker run --rm \
    -v "$SRC":/src:ro -v "$VOL_BUILD":/build -v "$VOL_INSTALL":"$PREFIX" \
    "$IMAGE" bash -euc "
      command -v flex >/dev/null || {
        apt-get update -qq && apt-get install -y -qq --no-install-recommends flex >/dev/null; }
      cd /build
      [ -f Makefile ] || /src/configure \
        --build=aarch64-linux-gnu --prefix=$PREFIX \
        --enable-languages=c++ --disable-bootstrap --disable-multilib \
        --disable-nls --disable-libsanitizer --disable-libgomp \
        --disable-libquadmath --disable-libatomic --disable-libssp \
        --disable-libvtv --disable-libitm --disable-libstdcxx-pch \
        --without-isl
      make -j$JOBS
      make install
    "
fi

if [[ "$step" == extract || "$step" == all ]]; then
  docker run --rm -v "$VOL_INSTALL":"$PREFIX":ro -v "$OUT":/out "$IMAGE" bash -euc "
    cd /tmp
    printf '#include <bits/stdc++.h>\n#include <meta>\n' > all.cpp
    GXX=$PREFIX/bin/g++
    \$GXX --version | head -1 > /out/version.txt
    # Every header reachable from the whole standard library.
    \$GXX -std=c++26 -freflection -fno-canonical-system-headers -M all.cpp \
      | tr -d '\\\\' | tr ' ' '\n' | grep '^/' | grep -v '^/tmp/' \
      | sed -E ':a; s#/[^/]+/\.\./#/#; ta' | sort -u > /out/closure.txt
    # System include directories, in search order.
    \$GXX -std=c++26 -v -fsyntax-only all.cpp 2>&1 \
      | sed -n '/#include <...> search starts here:/,/End of search list./p' \
      | sed '1d;\$d' | sed 's/^ *//' | while read -r d; do realpath \"\$d\"; done \
      > /out/include-dirs.txt
    tar -chf /out/headers.tar -T /out/closure.txt 2>/dev/null
  "
  rm -rf "$OUT/sysroot" && mkdir -p "$OUT/sysroot"
  tar -xf "$OUT/headers.tar" -C "$OUT/sysroot"
  echo "$(cat "$OUT/version.txt"): $(wc -l < "$OUT/closure.txt" | tr -d ' ') headers"
fi
