#!/bin/bash
# SPDX-License-Identifier: GPL-3.0-or-later
# Copyright (C) 2026 Andreas Buhr. Part of The Reflection Workshop; see LICENSE.txt.
# Spike: build GCC's C++ front end (cc1plus) as a WebAssembly program.
#
#   build  = this Mac            (runs GCC's generator programs)
#   host   = wasm32-emscripten   (where cc1plus itself runs: the browser)
#   target = aarch64-linux-gnu   (what cc1plus "compiles for"; only matters for
#                                 type sizes and which libstdc++ headers fit,
#                                 since we only ever run -fsyntax-only)
#
# GCC trunk enables expensive internal self-checks by default; this build uses
# --enable-checking=release, like a released GCC, for speed and size.
#
# Usage: build-cc1plus.sh [configure|make|all]
set -euo pipefail

SPIKE="$(cd "$(dirname "$0")/.." && pwd)"
WORK="$SPIKE/work"
SRC="${GCC_SRC:-$WORK/src/gcc-trunk}"
BUILD="${GCC_BUILD:-$WORK/build-gcc-trunk}"
JOBS="${JOBS:-8}"

# shellcheck disable=SC1091
source "$WORK/emsdk/emsdk_env.sh" >/dev/null 2>&1

export CC=emcc CXX=em++ AR=emar RANLIB=emranlib NM=emnm
export CC_FOR_BUILD=/usr/bin/clang CXX_FOR_BUILD=/usr/bin/clang++
export CFLAGS="-O2" CXXFLAGS="-O2"
export CFLAGS_FOR_BUILD="-O1" CXXFLAGS_FOR_BUILD="-O1"
export MAKEINFO=missing

# Emscripten cannot unmap part of a mapping, which GCC's garbage collector
# relies on. Tell GCC there is no anonymous mmap so it uses malloc instead.
export gcc_cv_func_mmap_anon=no gcc_cv_func_mmap_dev_zero=no

# Emscripten's libc declares psignal() but does not define it, so the link
# test says "missing" and libiberty's replacement then clashes with the
# declaration. Nothing in cc1plus calls it.
export ac_cv_func_psignal=yes

step="${1:-all}"

if [[ "$step" == configure || "$step" == all ]]; then
  mkdir -p "$BUILD"
  cd "$BUILD"
  "$SRC/configure" \
    --build="$("$SRC/config.guess")" \
    --host=wasm32-unknown-emscripten \
    --target=aarch64-linux-gnu \
    --prefix=/usr/local \
    --enable-languages=c++ \
    --disable-bootstrap \
    --disable-nls \
    --disable-multilib \
    --disable-lto \
    --disable-plugin \
    --disable-gcov \
    --disable-shared \
    --disable-libstdcxx \
    --disable-libsanitizer \
    --disable-libssp \
    --disable-libgomp \
    --disable-libquadmath \
    --disable-libatomic \
    --disable-libvtv \
    --disable-werror \
    --enable-checking=release \
    --without-isl \
    --without-zstd

  # The in-tree gettext (fetched by download_prerequisites) has no Emscripten
  # port and is not needed with --disable-nls, but the top-level Makefile
  # builds it anyway. Detach it from the dependency graph of this build.
  sed -i.orig -E 's/^(maybe-[a-z-]+-gettext):.*/\1:/' Makefile
  rm -rf gettext
fi

if [[ "$step" == make || "$step" == all ]]; then
  cd "$BUILD"
  # Everything cc1plus links against, then the gcc directory's own configure.
  gmake -j"$JOBS" all-gmp all-mpfr all-mpc all-zlib all-libiberty \
    all-libcpp all-libdecnumber all-libbacktrace all-libcody \
    all-build-libiberty all-build-libcpp all-build-fixincludes configure-gcc
  # Go through the top-level Makefile so CC_FOR_BUILD etc. are passed down;
  # gcc/Makefile on its own would build the generator programs with emcc.
  # Always re-link, and keep the log: link-cc1plus.sh reads the link command
  # from it so that its object list matches this GCC version.
  rm -f gcc/cc1plus gcc/cc1plus.wasm
  gmake -j"$JOBS" all-gcc TARGET-gcc=cc1plus 2>&1 | tee "$BUILD/cc1plus-make.log"
fi
