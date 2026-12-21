#!/bin/bash
# Spike: re-link the already compiled cc1plus objects as an ES module that
# works in browsers, web workers and Node. Output goes to spike/out/.
#
# Usage: link-cc1plus.sh [-O2|-Os|-Oz]   (default -O2)
set -euo pipefail

SPIKE="$(cd "$(dirname "$0")/.." && pwd)"
WORK="$SPIKE/work"
B="$WORK/build-gcc"
OUT="${OUT:-$SPIKE/out}"
OPT="${1:--O2}"

# shellcheck disable=SC1091
source "$WORK/emsdk/emsdk_env.sh" >/dev/null 2>&1
mkdir -p "$OUT"
cd "$B/gcc"

CP_OBJS="cp/cp-lang.o c-family/stub-objc.o cp/call.o cp/class.o cp/constexpr.o
 cp/constraint.o cp/coroutines.o cp/cp-gimplify.o cp/cp-objcp-common.o
 cp/cp-ubsan.o cp/cvt.o cp/contracts.o cp/cxx-pretty-print.o cp/decl.o
 cp/decl2.o cp/dump.o cp/error.o cp/except.o cp/expr.o cp/friend.o cp/init.o
 cp/lambda.o cp/lex.o cp/logic.o cp/mangle.o cp/mapper-client.o
 cp/mapper-resolver.o cp/method.o cp/module.o cp/name-lookup.o cp/optimize.o
 cp/parser.o cp/pt.o cp/ptree.o cp/reflect.o cp/rtti.o cp/search.o
 cp/semantics.o cp/tree.o cp/typeck.o cp/typeck2.o
 cp/vtable-class-hierarchy.o attribs.o c-family/c-common.o
 c-family/c-cppbuiltin.o c-family/c-dump.o c-family/c-format.o
 c-family/c-gimplify.o c-family/c-indentation.o c-family/c-lex.o
 c-family/c-omp.o c-family/c-opts.o c-family/c-pch.o c-family/c-ppoutput.o
 c-family/c-pragma.o c-family/c-pretty-print.o c-family/c-semantics.o
 c-family/c-ada-spec.o c-family/c-ubsan.o c-family/known-headers.o
 c-family/c-attribs.o c-family/c-warn.o c-family/c-spellcheck.o
 c-family/c-type-mismatch.o aarch64-c.o glibc-c.o cc1plus-checksum.o
 simple-diagnostic-path.o diagnostics/lazy-paths.o"

# shellcheck disable=SC2086
em++ "$OPT" -fno-exceptions -fno-rtti \
  -o "$OUT/cc1plus.mjs" \
  $CP_OBJS libbackend.a main.o libcommon-target.a libcommon.a \
  ../libcpp/libcpp.a ../libdecnumber/libdecnumber.a ../libcody/libcody.a \
  libcommon.a ../libcpp/libcpp.a ../libbacktrace/.libs/libbacktrace.a \
  ../libiberty/libiberty.a ../libdecnumber/libdecnumber.a \
  -L"$B/gmp/.libs" -L"$B/mpfr/src/.libs" -L"$B/mpc/src/.libs" \
  -lmpc -lmpfr -lgmp -L../zlib -lz \
  -sMODULARIZE=1 -sEXPORT_ES6=1 -sENVIRONMENT=web,worker,node \
  -sINVOKE_RUN=0 -sEXIT_RUNTIME=1 \
  -sALLOW_MEMORY_GROWTH=1 -sINITIAL_MEMORY=64MB -sMAXIMUM_MEMORY=2GB \
  -sSTACK_SIZE=32MB \
  -sFORCE_FILESYSTEM=1 -lnodefs.js \
  -sEXPORTED_RUNTIME_METHODS=FS,NODEFS,ENV,callMain,HEAPU8

ls -l "$OUT"
