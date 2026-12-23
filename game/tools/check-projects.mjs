// SPDX-License-Identifier: GPL-3.0-or-later
// Copyright (C) 2026 Andreas Buhr. Part of The Reflection Workshop; see LICENSE.txt.
// Compiles the projects of the project room, with the same compiler and the
// same arguments as the browser:
//   - the sample solution must pass every test,
//   - the starting text must compile and fail the test that can be seen,
//   - each solution with a flaw must fail exactly the tests named for it,
//   - the sample solution must not use a tool that is learned later.
// Usage: node game/tools/check-projects.mjs [project-id ...] [-v]
import { readFileSync } from 'node:fs';
import { MORE_ARGS } from '../src/compiler-args.js';
import { PROJECTS, sourceFor, judge, SHOWN } from '../src/projects.js';
import { ORDER } from '../src/content.js';

const out = new URL('../../spike/out/', import.meta.url);
const args = process.argv.slice(2);
const verbose = args.includes('-v');
const only = args.filter((a) => !a.startsWith('-'));

const { default: createCc1plus } = await import(new URL('cc1plus.mjs', out).href);
const toolchain = JSON.parse(readFileSync(new URL('toolchain.json', out), 'utf8'));
const pack = readFileSync(new URL('sysroot.pack', out));
const wasm = await WebAssembly.compile(readFileSync(new URL('cc1plus.wasm', out)));
const n = pack.readUInt32LE(0);
const index = JSON.parse(pack.subarray(4, 4 + n).toString());

async function compile(source) {
  let output = '';
  const mod = await createCc1plus({
    noInitialRun: true,
    preRun: [(m) => { m.ENV.COLUMNS = '100000'; }],
    print: (s) => { output += s + '\n'; },
    printErr: (s) => { output += s + '\n'; },
    instantiateWasm: (imports, done) => { WebAssembly.instantiate(wasm, imports).then((inst) => done(inst, wasm)); return {}; },
  });
  const made = new Set();
  for (const [path, off, size] of index) {
    const dir = path.slice(0, path.lastIndexOf('/'));
    if (!made.has(dir)) { mod.FS.mkdirTree(dir); made.add(dir); }
    mod.FS.writeFile(path, pack.subarray(4 + n + off, 4 + n + off + size));
  }
  mod.FS.mkdir('/work');
  mod.FS.chdir('/work');
  mod.FS.writeFile('puzzle.cpp', source);
  const t0 = performance.now();
  let code;
  try { code = mod.callMain([...toolchain.args, ...MORE_ARGS, 'puzzle.cpp', '-o', '/dev/null']); }
  catch (e) { if (e && e.name === 'ExitStatus') code = e.status; else { output += `TRAP: ${e}\n`; code = -1; } }
  return { code, output, ms: Math.round(performance.now() - t0) };
}

// The names of the library that each tool brings, to see whether a sample
// solution reaches for a tool that is learned only later. A rough check: it
// knows the names, not the language features.
const LATER = [
  ['constexpr-vector', /\bstd::vector\b/], ['data-members', /\bnonstatic_data_members_of\b/], ['template-for', /\btemplate for\b/],
  ['define-static-array', /\bdefine_static_array\b/], ['enumerators-of', /\benumerators_of\b/], ['define-static-string', /\bdefine_static_string\b/],
  ['kinds-basic', /\bis_(function|type|variable|namespace)\b/], ['kinds-alias', /\bdealias\b/], ['parent-of', /\bparent_of\b/], ['type-of', /\btype_of\b/],
  ['function-parts', /\b(parameters_of|return_type_of)\b/], ['keys', /\baccess_context\b/], ['access-of-member', /\bis_(public|private|protected|accessible)\b/],
  ['members-of', /\bmembers_of\b(?<!nonstatic_data_members_of)/], ['bases-of', /\bbases_of\b/], ['member-functions', /\bis_(special_member_function|constructor)\b/],
  ['substitute', /\bsubstitute\b/], ['data-member-spec', /\bdata_member_spec\b/], ['define-aggregate', /\bdefine_aggregate\b/],
  ['reflect-constant', /\breflect_constant\b/], ['extract', /\bextract</], ['annotations', /\bannotations_of\b/], ['annotations-typed', /\bannotations_of_with_type\b/],
  ['constexpr-exceptions', /\b(throw|try|catch)\b/], ['has-identifier', /\bhas_identifier\b/], ['info-template-param', /template\s*<\s*std::meta::info\b/],
  ['display-string', /\bdisplay_string_of\b/], ['source-location', /\bsource_location_of\b/],
];
const place = new Map(ORDER.map((s, i) => [s.id, i + 1]));

let bad = 0;
const wrong = (text) => { bad++; console.log(`WRONG ${text}`); };
const t0 = performance.now();
let compiles = 0;
for (const p of PROJECTS) {
  if (only.length && !only.includes(p.id)) continue;
  /** @param {string} code */
  const run = async (code) => { compiles++; const r = await compile(sourceFor(p, code).source); return { ...r, judged: judge(p, code, r.output, r.code) }; };
  const failing = (j) => j.tests.filter((t) => !t.ok).map((t) => t.name);

  const solution = await run(p.solution);
  if (!solution.judged.passed) wrong(`${p.id}: the sample solution does not pass (exit ${solution.code})\n${JSON.stringify(solution.judged, null, 1)}\n${solution.output.replace(/^/gm, '    > ')}`);
  else if (verbose) console.log(`ok    ${p.id}: the sample solution passes (${solution.ms} ms, ${p.solution.trim().split('\n').length} lines)`);

  // The given code and the sample solution use only what is learned by then. The ctx that the workshop gives is no tool.
  const text = `${p.given}\n${p.solution}`.replace(/constexpr auto ctx = std::meta::access_context::unchecked\(\);/, '');
  for (const [tool, re] of LATER) {
    const at = place.get(tool);
    if (at === undefined) wrong(`check-projects: no tool named ${tool}`);
    else if (at > p.after && re.test(text)) wrong(`${p.id} (after ${p.after} tools) uses ${tool}, which is tool ${at}`);
  }

  const start = await run(p.start);
  if (start.judged.passed) wrong(`${p.id}: the starting text passes`);
  else if (start.judged.broken) wrong(`${p.id}: the starting text does not compile: ${start.judged.broken.headline}\n${start.output.replace(/^/gm, '    > ')}`);
  else if (start.judged.tests[0].ok) wrong(`${p.id}: the starting text passes the test that can be seen`);
  else if (verbose) console.log(`ok    ${p.id}: the starting text fails ${failing(start.judged).length} of ${start.judged.tests.length} tests: ${start.judged.tests[0].notes.join(' | ')}`);

  const empty = await run('');
  if (empty.judged.passed) wrong(`${p.id}: nothing at all passes`);

  /** Which tests that cannot be seen some flawed solution fails: every such test should be good for something. */
  const bites = new Set(failing(start.judged));
  for (const w of p.wrong) {
    const r = await run(w.code);
    const got = failing(r.judged);
    for (const name of got) bites.add(name);
    if (r.judged.broken) wrong(`${p.id}, "${w.why}": does not compile: ${r.judged.broken.headline}\n${r.output.replace(/^/gm, '    > ')}`);
    else if (got.join(' | ') !== w.fails.join(' | ')) wrong(`${p.id}, "${w.why}": fails [${got.join(' | ')}], expected [${w.fails.join(' | ')}]\n${r.output.replace(/^/gm, '    > ')}`);
    else if (verbose) console.log(`ok    ${p.id}: "${w.why}" fails ${got.length} ${got.length === 1 ? 'test' : 'tests'}${r.judged.tests.flatMap((t) => t.notes).length ? `: ${r.judged.tests.flatMap((t) => t.notes).join(' | ')}` : ''}`);
  }
  if (verbose) for (const t of [SHOWN, ...p.tests.map((x) => x.name)]) if (!bites.has(t)) console.log(`note  ${p.id}: neither the starting text nor a flawed solution fails "${t}"`);
}
console.log(bad ? `${bad} problems` : `all projects as expected`, `(${compiles} compiles, ${((performance.now() - t0) / 1000).toFixed(0)} s)`);
process.exit(bad ? 1 : 0);
