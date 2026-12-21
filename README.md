# C++26 Reflection Game

A browser game for learning C++26 reflection. You walk around a small 2D world
and solve puzzles by typing real C++ code, which a real compiler checks inside
your browser.

**Status:** the compiler feasibility spike succeeded (see below). There is no
game yet.

## Goals

- **Learn by doing.** Every puzzle is a small piece of C++26 reflection code,
  starting very simple (`^^int`) and building up step by step.
- **Spaced repetition.** Like Anki: the same knowledge comes back in new
  puzzles until you handle it reliably.
- **Keyboard only.** Walking, menus and coding all work without a mouse.
- **A plain editor.** A good coding font with ligatures and syntax
  highlighting, but no autocompletion. What you type is what appears.
- **Positive feedback.** A character dances and jumps after each solved puzzle.
- **No server, no tracking.** The game is a set of static files. The compiler
  runs as WebAssembly in the browser, and all progress and settings stay in
  browser storage. Nothing is ever uploaded.

## How puzzles are checked

C++26 reflection happens at compile time, so a puzzle can be checked without
running any program: the player's code is compiled together with hidden
`static_assert` checks using

```
cc1plus -std=c++26 -freflection -fsyntax-only
```

If it compiles, the puzzle is solved. If not, the compiler's error message is
the feedback. This means the game only needs GCC's C++ front end in the
browser, not a code generator, assembler or linker.

## The spike

[spike/](spike/) answers the one risky question: can GCC's `cc1plus` be built
as a WebAssembly program and compile reflection code in a browser fast enough
to be fun? **Yes.**

GCC 16.2.0 `cc1plus`, built unpatched with Emscripten 7.0.5, compiles
reflection puzzles in a browser tab and prints the same diagnostics as native
GCC 16.2 on all sample puzzles.

Measured in Chromium on an Apple-silicon laptop, served from localhost:

| What | Result |
| --- | --- |
| Simple puzzle with `#include <meta>` | about 230 ms, 111 MB wasm memory |
| Puzzle with `<meta>`, `<string>`, `<vector>`, `<format>`, `<ranges>`, `<algorithm>` | about 580 ms, 198 MB |
| Every standard header at once (`<bits/stdc++.h>` + `<meta>`) | about 1.2 s, 349 MB |
| Per-compile setup (fresh instance + headers) | about 7 ms |
| `cc1plus.wasm` download | 30.0 MB raw, 7.8 MB Brotli |
| All standard library headers (502 files) | 9.0 MB raw, 1.1 MB Brotli |

Not measured yet: other browsers, phones, and load time over a real network.

| Path | Contents |
| --- | --- |
| [spike/scripts/build-cc1plus.sh](spike/scripts/build-cc1plus.sh) | Builds GCC 16.2 `cc1plus` with Emscripten (host `wasm32-emscripten`) |
| [spike/scripts/link-cc1plus.sh](spike/scripts/link-cc1plus.sh) | Links it as an ES module for browsers and Node into `spike/out/` |
| [spike/scripts/pack-sysroot.py](spike/scripts/pack-sysroot.py) | Packs the needed headers into one file for the browser |
| [spike/scripts/run-node.mjs](spike/scripts/run-node.mjs) | Runs the WebAssembly `cc1plus` on a puzzle under Node |
| [spike/web/](spike/web/) | Test page: a text box, Ctrl+Enter compiles in a web worker |
| [spike/puzzles/](spike/puzzles/) | Sample puzzles: correct, wrong answer, syntax error, heavier ones |

Downloads and build trees go to `spike/work/` and build results to
`spike/out/`; neither is checked in.

### Reproducing the build

Needs macOS or Linux with `git`, `gmake`, `python3`, `node`, a native C/C++
compiler, and Docker (only to copy the matching libstdc++ and libc headers
out of the official `gcc:16.2.0` image).

1. Install the Emscripten SDK into `spike/work/emsdk`.
2. Unpack GCC 16.2.0 into `spike/work/src/gcc-16.2.0` and run
   `contrib/download_prerequisites --no-isl` there.
3. Run `spike/scripts/build-cc1plus.sh`, then `spike/scripts/link-cc1plus.sh`.
4. Copy `/usr/local/include/c++`, the GCC `include` directory and the needed
   `/usr/include` files from the `gcc:16.2.0` image into `spike/work/sysroot`,
   list the headers with `g++ -M`, and pack them with `pack-sysroot.py`.
   This step is not scripted yet.
5. Serve `spike/` with any static web server and open `web/index.html`.

Two build workarounds were needed, both in `build-cc1plus.sh`: GCC's garbage
collector is told to use `malloc` instead of `mmap`, and `psignal` is marked
as present.

## Licensing note

GCC is licensed under GPLv3. A deployed game ships a GCC binary, so its
source and any patches must be offered alongside. No license has been chosen
for this repository's own code yet.
