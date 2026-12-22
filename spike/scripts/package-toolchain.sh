#!/bin/bash
# SPDX-License-Identifier: GPL-3.0-or-later
# Copyright (C) 2026 Andreas Buhr. Part of The Reflection Workshop; see LICENSE.txt.
# Spike: bundle everything the website needs that is not in git: the
# WebAssembly compiler, the packed headers, and the license texts of all
# shipped components.
#
# Writes
#   work/toolchain/{out,licenses}/      the bundle, unpacked
#   work/toolchain-gcc-<commit>.tar.gz  the bundle, to attach to a GitHub Release
#   toolchain.lock                      release tag, file name and checksum;
#                                       checked in, read by the deploy workflow
#
# Run after link-cc1plus.sh and pack-sysroot.py.
set -euo pipefail

SPIKE="$(cd "$(dirname "$0")/.." && pwd)"
GCC_SRC="${GCC_SRC:-$SPIKE/work/src/gcc-trunk}"
EMSCRIPTEN="$SPIKE/work/emsdk/upstream/emscripten"
BUNDLE="$SPIKE/work/toolchain"

rm -rf "$BUNDLE"
mkdir -p "$BUNDLE/out" "$BUNDLE/licenses"
for f in cc1plus.mjs cc1plus.wasm sysroot.pack toolchain.json; do
  cp "$SPIKE/out/$f" "$BUNDLE/out/$f"
done
for f in COPYING COPYING3 COPYING.LIB COPYING3.LIB COPYING.RUNTIME; do
  cp "$GCC_SRC/$f" "$BUNDLE/licenses/$f"
done
cp "$GCC_SRC/libcody/LICENSE" "$BUNDLE/licenses/libcody-LICENSE"
cp "$EMSCRIPTEN/LICENSE" "$BUNDLE/licenses/emscripten-LICENSE"
cp "$EMSCRIPTEN/system/lib/libc/musl/COPYRIGHT" "$BUNDLE/licenses/musl-COPYRIGHT"
cp "$EMSCRIPTEN/system/lib/libcxx/LICENSE.TXT" "$BUNDLE/licenses/llvm-LICENSE.TXT"

commit="$(python3 -c 'import json,sys; print(json.load(open(sys.argv[1]))["commit"][:12])' "$BUNDLE/out/toolchain.json")"
tag="toolchain-gcc-$commit"
asset="$tag.tar.gz"
COPYFILE_DISABLE=1 tar -C "$BUNDLE" -czf "$SPIKE/work/$asset" out licenses
sha256="$(shasum -a 256 "$SPIKE/work/$asset" | cut -d' ' -f1)"

cat > "$SPIKE/toolchain.lock" <<LOCK
# Written by scripts/package-toolchain.sh. The deploy workflow downloads this
# release asset and refuses to publish if the checksum does not match.
tag=$tag
asset=$asset
sha256=$sha256
LOCK

ls -l "$SPIKE/work/$asset"
cat "$SPIKE/toolchain.lock"
