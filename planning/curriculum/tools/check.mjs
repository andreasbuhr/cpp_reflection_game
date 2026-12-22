// SPDX-License-Identifier: GPL-3.0-or-later
// Copyright (C) 2026 Andreas Buhr. Part of The Reflection Workshop; see LICENSE.txt.
// Compiles the examples with the real compiler (the WebAssembly cc1plus from
// spike/out, which is not in git) and checks that the "fails" snippets fail
// with the expected message.
//   node planning/curriculum/tools/check.mjs
import { spawnSync } from 'node:child_process';
import { mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { PREAMBLE, SKILLS } from '../data/skills.mjs';

const here = dirname(fileURLToPath(import.meta.url));
const runner = join(here, '../../../spike/scripts/run-node.mjs');
const compile = (file) => {
  const r = spawnSync('node', [runner, file], { encoding: 'utf8' });
  const out = r.stdout + r.stderr;
  return { out, ok: /exit=0\b/.test(out) };
};

let bad = 0;
const ex = compile(join(here, '../data/examples.cpp'));
console.log(`examples.cpp: ${ex.ok ? 'compiles' : 'DOES NOT COMPILE'}`);
if (!ex.ok) { bad++; console.log(ex.out.split('\n').filter((l) => /error/.test(l)).slice(0, 40).join('\n')); }

const dir = mkdtempSync(join(tmpdir(), 'curriculum-'));
let n = 0;
for (const s of SKILLS) for (const [i, f] of (s.fails ?? []).entries()) {
  const file = join(dir, `${s.id}-${i}.cpp`);
  writeFileSync(file, `${PREAMBLE}\nusing namespace shop;\n${f.code}\n`);
  const r = compile(file);
  const errors = r.out.split('\n').filter((l) => /error/.test(l));
  const good = !r.ok && errors.some((l) => l.includes(f.expect));
  n++;
  if (!good) { bad++; console.log(`${s.id} #${i}: expected an error containing "${f.expect}", got:\n  ${errors.slice(0, 6).join('\n  ') || '(it compiled)'}`); }
  else if (process.argv.includes('-v')) console.log(`${s.id} #${i}: ${errors[0].replace(/^.*error: /, '')}`);
}
console.log(`${n} snippets that must fail: ${bad ? 'see above' : 'all fail as expected'}`);
process.exit(bad ? 1 : 0);
