// SPDX-License-Identifier: GPL-3.0-or-later
// Copyright (C) 2026 Andreas Buhr. Part of The Reflection Workshop; see LICENSE.txt.
// Spike: timing run for the browser page. In the console:
//   (await import('./bench.mjs')).bench()
export async function bench() {
  const ok = document.getElementById('src').value;
  const wrong = ok.replace('^^Point;', '^^int;');
  const heavy = await (await fetch(new URL('../puzzles/03_heavy.cpp', import.meta.url))).text();
  const everything = '#include <bits/stdc++.h>\n#include <meta>\nstatic_assert(true);\n';
  const empty = 'static_assert(true);\n';
  const res = {load: window.loadInfo};
  for (const [name, s] of Object.entries({ok, wrong, heavy, everything, empty})) {
    const times = []; let last;
    for (let i = 0; i < 5; i++) { last = await window.compile(s); times.push(Math.round(last.compileMs)); }
    res[name] = { exit: last.exitCode, compileMs: times, setupMs: Math.round(last.setupMs), heapMB: last.heapMB, out: last.output.slice(0, 500) };
  }
  return res;
}
