// SPDX-License-Identifier: GPL-3.0-or-later
// Copyright (C) 2026 Andreas Buhr. Part of The Reflection Workshop; see LICENSE.txt.
// Compiles every order that the game can ask, with the same compiler and the
// same arguments as the browser:
//   - with the intended answer in the gap it must compile,
//   - with an empty gap it must not,
//   - with the starting text of a "fix" it must not.
// Usage: node game/tools/check-orders.mjs [skill-id ...] [-v]
import { readFileSync } from 'node:fs';
import { MORE_ARGS } from '../src/compiler-args.js';
import { spawn } from 'node:child_process';
import { availableParallelism } from 'node:os';
import { fileURLToPath } from 'node:url';
import { TEMPLATES } from '../src/content.js';
import { allOrders, sourceFor, missingUses } from '../src/orders.js';
import { parse, summarize } from '../src/diagnostics.js';

const out = new URL('../../spike/out/', import.meta.url);
const args = process.argv.slice(2);
const verbose = args.includes('-v');
const shardArg = args.find((a) => a.startsWith('--shard='));
const only = args.filter((a) => !a.startsWith('-'));

/** @type {{ id: string, source: string, hidden: number, expect: 'pass' | 'fail' }[]} */
const jobs = [];
for (const [skill, templates] of Object.entries(TEMPLATES)) {
  if (only.length && !only.includes(skill)) continue;
  for (const o of allOrders(skill, templates)) {
    const id = `${skill} ${o.key} (${o.form})`;
    if (missingUses(o, o.answer).length) { console.log(`WRONG ${id}: the answer lacks ${missingUses(o, o.answer)}`); process.exitCode = 1; }
    jobs.push({ id: `${id} answer`, ...sourceFor(o, o.answer), expect: 'pass' });
    if (o.start === '') jobs.push({ id: `${id} empty`, ...sourceFor(o, ''), expect: 'fail' });
    else jobs.push({ id: `${id} start`, ...sourceFor(o, o.start), expect: 'fail' });
  }
}

if (!shardArg) {
  const n = Math.min(6, Math.max(1, availableParallelism() - 2), jobs.length);
  console.log(`${jobs.length} compiles for ${Object.keys(TEMPLATES).filter((s) => !only.length || only.includes(s)).length} skills, in ${n} processes`);
  const t0 = performance.now();
  const results = await Promise.all(Array.from({ length: n }, (_, i) => new Promise((resolve) => {
    const child = spawn(process.execPath, [fileURLToPath(import.meta.url), ...args, `--shard=${i}/${n}`], { stdio: ['ignore', 'pipe', 'inherit'] });
    let text = '';
    child.stdout.on('data', (d) => { text += d; });
    child.on('close', (code) => resolve({ code, text }));
  })));
  let bad = 0;
  for (const r of results) {
    process.stdout.write(r.text);
    bad += (r.text.match(/^WRONG/gm) ?? []).length + (r.code === 0 || /^WRONG/m.test(r.text) ? 0 : 1);
  }
  console.log(bad ? `${bad} problems` : `all ${jobs.length} as expected`, `(${((performance.now() - t0) / 1000).toFixed(0)} s)`);
  process.exit(bad ? 1 : 0);
}

const [shard, shards] = shardArg.slice(8).split('/').map(Number);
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
  let code;
  try { code = mod.callMain([...toolchain.args, ...MORE_ARGS, 'puzzle.cpp', '-o', '/dev/null']); }
  catch (e) { if (e && e.name === 'ExitStatus') code = e.status; else { output += `TRAP: ${e}\n`; code = -1; } }
  return { code, output };
}

let bad = 0;
for (let i = shard; i < jobs.length; i += shards) {
  const job = jobs[i];
  const { code, output } = await compile(job.source);
  const ok = job.expect === 'pass' ? code === 0 : code === 1;
  const s = summarize(parse(output, job.hidden), code);
  if (!ok) {
    bad++;
    console.log(`WRONG ${job.id}: expected to ${job.expect}, exit ${code}\n${job.source.replace(/^/gm, '    ')}\n${output.replace(/^/gm, '    > ')}`);
  } else if (verbose && job.expect === 'fail') {
    console.log(`ok    ${job.id}: ${s.headline}${s.line ? ` [line ${s.line}]` : ''}`);
  }
}
process.exit(bad ? 1 : 0);
