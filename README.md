# C++26 Reflection Game

A browser game for learning C++26 reflection. You walk around a small 2D world
and solve puzzles by typing real C++ code, which a real compiler checks inside
your browser.

**Status:** a first playable prototype exists, with 28 of the 76
skills. Play it at <https://andreasbuhr.github.io/cpp_reflection_game/>. It
is made for a desktop browser with a keyboard, and it also works on a phone
held upright, with taps. It was played through by script in Chromium and
Firefox, at desktop and at phone size; Safari and a real phone have not been
tried by the author of the code.

| Folder | Contents |
| --- | --- |
| [game/](game/) | The game: what it contains, its keys, how it is built and checked |
| [planning/](planning/) | Design language, gameplay, list of skills, milestones |
| [spike/](spike/) | The compiler as WebAssembly, and the scripts that build the website |

## Goals

- **Learn by doing.** Every puzzle is a small piece of C++26 reflection code,
  starting very simple (`^^int`) and building up step by step.
- **Spaced repetition.** Like Anki: the same knowledge comes back in new
  puzzles until you handle it reliably.
- **Keyboard only on a desktop.** Walking, menus and coding all work without
  a mouse. On a phone, taps stand in for the keys.
- **A plain editor.** A good coding font with ligatures and syntax
  highlighting, but no autocompletion and no other typing assistance. The
  one exception is auto-indent: a new line starts at the indentation of the
  previous one. Apart from that, what you type is what appears.
- **Positive feedback.** A character dances and jumps after each solved puzzle.
- **No server, no tracking.** The game is a set of static files. The compiler
  runs as WebAssembly in the browser, and all progress and settings stay in
  browser storage. Nothing is ever uploaded.
- **Progress survives updates.** Saved data carries a format version, and
  every game update migrates older data forward step by step, so players
  keep their progress and settings and can simply continue playing.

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

GCC trunk `cc1plus` (17.0.0 experimental, commit `3761f9ad` of 2026-12-21),
built from unpatched sources with Emscripten 7.0.5, compiles reflection
puzzles in a browser tab. On all sample puzzles it returns the same exit
status and byte-identical diagnostics as a native build of the same commit.

Measured in Chromium on an Apple-silicon laptop, served from localhost:

| What | Result |
| --- | --- |
| Simple puzzle with `#include <meta>` | about 240 ms, 111 MB wasm memory |
| Puzzle with `<meta>`, `<string>`, `<vector>`, `<format>`, `<ranges>`, `<algorithm>` | about 605 ms, 198 MB |
| Every standard header at once (`<bits/stdc++.h>` + `<meta>`) | about 1.2 s, 347 MB |
| Per-compile setup (fresh instance + headers) | about 7 ms |
| `cc1plus.wasm` download | 32.4 MB raw, 8.2 MB Brotli |
| All standard library headers (509 files) | 9.2 MB raw, 1.2 MB Brotli |

The GCC 16.2.0 release was tried first and gave almost the same numbers
(about 230 ms, 30.0 MB raw). Not measured yet: other browsers, phones, and
load time over a real network.

| Path | Contents |
| --- | --- |
| [spike/scripts/build-cc1plus.sh](spike/scripts/build-cc1plus.sh) | Builds `cc1plus` with Emscripten (host `wasm32-emscripten`) |
| [spike/scripts/link-cc1plus.sh](spike/scripts/link-cc1plus.sh) | Links it as an ES module for browsers and Node into `spike/out/` |
| [spike/scripts/build-native-reference.sh](spike/scripts/build-native-reference.sh) | Builds the same GCC natively in Docker: matching headers and a reference compiler |
| [spike/scripts/pack-sysroot.py](spike/scripts/pack-sysroot.py) | Packs the headers into one file and writes the compiler arguments |
| [spike/scripts/run-node.mjs](spike/scripts/run-node.mjs) | Runs the WebAssembly `cc1plus` on a puzzle under Node |
| [spike/scripts/compare-native.sh](spike/scripts/compare-native.sh) | Checks WebAssembly and native output are identical on every puzzle |
| [spike/scripts/package-toolchain.sh](spike/scripts/package-toolchain.sh) | Bundles compiler, headers and license texts for a GitHub Release |
| [spike/scripts/build-site.sh](spike/scripts/build-site.sh) | Assembles the static website from the page files and a bundle |
| [spike/web/](spike/web/) | Test page: a text box, Ctrl+Enter compiles in a web worker |
| [spike/puzzles/](spike/puzzles/) | Sample puzzles: correct, wrong answer, syntax error, heavier ones |

Downloads and build trees go to `spike/work/` and build results to
`spike/out/`; neither is checked in.

### Reproducing the build

Needs macOS or Linux with `git`, `gmake`, `flex`, `python3`, `node`, a
native C/C++ compiler, and Docker. About 13 GB of disk are used.

1. Install the Emscripten SDK into `spike/work/emsdk`.
2. Clone GCC into `spike/work/src/gcc-trunk` and run
   `contrib/download_prerequisites --no-isl` there.
3. Run `spike/scripts/build-cc1plus.sh`, then `spike/scripts/link-cc1plus.sh`.
4. Run `spike/scripts/build-native-reference.sh`, then
   `spike/scripts/pack-sysroot.py`.
5. Run `spike/scripts/compare-native.sh` to check the result.
6. Serve the top of the repository with any static web server and open
   `spike/web/` for the test page or `game/` for the game.
7. `spike/scripts/package-toolchain.sh` bundles the compiler, the packed
   headers and all license texts, and `spike/scripts/build-site.sh` assembles
   the static website in `spike/site/`.

The libstdc++ headers must come from exactly the same GCC commit as
`cc1plus`, because `<meta>` relies on compiler built-ins. That is why step 4
builds the same sources natively instead of taking headers from a release.

Build notes, all handled in `build-cc1plus.sh`:

- GCC's garbage collector is told to use `malloc` instead of `mmap`, because
  Emscripten cannot unmap part of a mapping.
- `psignal` is marked as present, because Emscripten declares but does not
  define it.
- The bundled gettext is detached from the build; it has no Emscripten port
  and is not needed without translations.
- `--enable-checking=release` is set. GCC trunk otherwise enables internal
  self-checks that made the binary 42 MB instead of 32 MB.

## Hosting

The game is published on GitHub Pages at
<https://andreasbuhr.github.io/cpp_reflection_game/>. The compiler test page
of the spike is at
<https://andreasbuhr.github.io/cpp_reflection_game/spike/web/>.

The compiler is not stored in git. Its bundle (about 11 MB) is attached to a
GitHub Release, one per GCC version. On every push to `main` that touches the
game or the pages, the workflow in
[.github/workflows/pages.yml](.github/workflows/pages.yml) downloads the
bundle named in [spike/toolchain.lock](spike/toolchain.lock), verifies its
checksum, adds the game and the page files from git and deploys the result.
The only binary files in git are the three font files of the game (about
400 kB together).

To publish a new compiler build: run `package-toolchain.sh`, create a release
with the tag it prints and attach the `.tar.gz`, then commit the updated
`toolchain.lock`.

## Licence

Copyright (C) 2026 Andreas Buhr

Everything that was made for this project is free software under the
**GNU General Public License, version 3 or (at your option) any later
version**: the game, the lessons and orders, the drawings, the tools and
scripts, and the planning documents. The text of the licence is in
[LICENSE.txt](LICENSE.txt). The program comes without any warranty.

Parts made by others keep their own licences:

- The website ships a build of GCC (GPL version 3 or later) with the header
  files it needs. Its "licenses and source code" page
  ([spike/web/licenses.html](spike/web/licenses.html)) names the exact GCC
  commit, every included part with its licence, and where to get the source.
  The scripts that build it are in [spike/scripts/](spike/scripts/); GCC is
  not patched.
- The two fonts, Patrick Hand for the text and JetBrains Mono for the code,
  are under the SIL Open Font License 1.1. The licence texts lie beside the
  font files in [game/fonts/](game/fonts/).

The game shows all of this to its players on its about page
([game/about.html](game/about.html)), reached with the I key.

## Privacy

The game collects and stores no data about its players. It has no server of
its own, no accounts, no cookies, no analytics, and it loads nothing from
other websites; a test checks the last point. Progress is kept in the
player's browser only. The one party that sees anything is the web host,
GitHub Pages, which receives the visitor's IP address when the files are
loaded, as every web host does. The about page says this in plain words.
