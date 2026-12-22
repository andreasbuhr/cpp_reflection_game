#!/bin/bash
# SPDX-License-Identifier: GPL-3.0-or-later
# Copyright (C) 2026 Andreas Buhr. Part of The Reflection Workshop; see LICENSE.txt.
# Spike: re-link the already compiled cc1plus objects as an ES module that
# works in browsers, web workers and Node. Output goes to spike/out/.
#
# Usage: link-cc1plus.sh [-O2|-Os|-Oz]   (default -O2)
set -euo pipefail

SPIKE="$(cd "$(dirname "$0")/.." && pwd)"
WORK="$SPIKE/work"
B="${GCC_BUILD:-$WORK/build-gcc-trunk}"
OUT="${OUT:-$SPIKE/out}"
OPT="${1:--O2}"

# shellcheck disable=SC1091
source "$WORK/emsdk/emsdk_env.sh" >/dev/null 2>&1
mkdir -p "$OUT"
cd "$B/gcc"

# Take the link command from the build log, so the object list always matches
# this GCC version.
link_cmd="$(python3 - "$B/cc1plus-make.log" <<'PY'
import re, sys
text = open(sys.argv[1], errors="replace").read().replace("\\\n", " ")
cmds = [l for l in text.splitlines() if re.search(r" -o cc1plus(\s|$)", l)]
assert cmds, "no cc1plus link command in the build log; re-run build-cc1plus.sh make"
print(re.sub(r"^\+?\s*", "", cmds[-1]))
PY
)"
link_cmd="${link_cmd/ -o cc1plus / -o \"$OUT/cc1plus.mjs\" }"

eval "$link_cmd" "$OPT" \
  -sMODULARIZE=1 -sEXPORT_ES6=1 -sENVIRONMENT=web,worker,node \
  -sINVOKE_RUN=0 -sEXIT_RUNTIME=1 \
  -sALLOW_MEMORY_GROWTH=1 -sINITIAL_MEMORY=64MB -sMAXIMUM_MEMORY=2GB \
  -sSTACK_SIZE=32MB \
  -sFORCE_FILESYSTEM=1 \
  -sEXPORTED_RUNTIME_METHODS=FS,ENV,callMain,HEAPU8

ls -l "$OUT"
