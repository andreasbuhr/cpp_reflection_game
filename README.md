# C++26 Reflection Game

A browser game for learning C++26 reflection. You walk around a small 2D world
and solve puzzles by typing real C++ code, which a real compiler checks inside
your browser.

**Status:** early feasibility spike. There is no game yet.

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

[spike/](spike/) answers the one risky question: can GCC's `cc1plus`
be built as a WebAssembly program and compile reflection code in a browser
fast enough to be fun?

| Path | Contents |
| --- | --- |
| [spike/scripts/build-cc1plus.sh](spike/scripts/build-cc1plus.sh) | Builds GCC 16.2 `cc1plus` with Emscripten (host `wasm32-emscripten`) |
| [spike/scripts/run-node.mjs](spike/scripts/run-node.mjs) | Runs the WebAssembly `cc1plus` on a puzzle under Node |
| [spike/puzzles/](spike/puzzles/) | Sample puzzles: correct, wrong answer, syntax error |

Downloads and build trees go to `spike/work/`, which is not checked in.

### Reproducing the build

Needs macOS or Linux with `git`, `gmake`, `python3`, a native C/C++ compiler,
and Docker (only to copy the matching libstdc++ and libc headers out of the
official `gcc:16.2.0` image).

1. Install the Emscripten SDK into `spike/work/emsdk`.
2. Unpack GCC 16.2.0 into `spike/work/src/gcc-16.2.0` and run
   `contrib/download_prerequisites --no-isl` there.
3. Run `spike/scripts/build-cc1plus.sh`.

## Licensing note

GCC is licensed under GPLv3. A deployed game ships a GCC binary, so its
source and any patches must be offered alongside. No license has been chosen
for this repository's own code yet.
