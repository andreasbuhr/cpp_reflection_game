// SPDX-License-Identifier: GPL-3.0-or-later
// Copyright (C) 2026 Andreas Buhr. Part of The Reflection Workshop; see LICENSE.txt.
// The game's compiler for the checking tools: the same compiler and the same
// arguments as the browser uses.
import { readFileSync } from 'node:fs';
import { MORE_ARGS } from '../src/compiler-args.js';

const out = new URL('../../spike/out/', import.meta.url);
const { default: createCc1plus } = await import(new URL('cc1plus.mjs', out).href);
const toolchain = JSON.parse(readFileSync(new URL('toolchain.json', out), 'utf8'));
const pack = readFileSync(new URL('sysroot.pack', out));
const wasm = await WebAssembly.compile(readFileSync(new URL('cc1plus.wasm', out)));
const n = pack.readUInt32LE(0);
const index = JSON.parse(pack.subarray(4, 4 + n).toString());

/**
 * @param {string} source
 * @param {string[]} [extra] more arguments, for trying things out
 * @returns {Promise<{ code: number, output: string, ms: number }>}
 */
export async function compile(source, extra = []) {
  let output = '';
  const mod = await createCc1plus({
    noInitialRun: true,
    preRun: [(/** @type {any} */ m) => { m.ENV.COLUMNS = '100000'; }],
    print: (/** @type {string} */ s) => { output += s + '\n'; },
    printErr: (/** @type {string} */ s) => { output += s + '\n'; },
    instantiateWasm: (/** @type {any} */ imports, /** @type {any} */ done) => { WebAssembly.instantiate(wasm, imports).then((inst) => done(inst, wasm)); return {}; },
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
  try { code = mod.callMain([...toolchain.args, ...MORE_ARGS, ...extra, 'puzzle.cpp', '-o', '/dev/null']); }
  catch (/** @type {any} */ e) { if (e && e.name === 'ExitStatus') code = e.status; else { output += `TRAP: ${e}\n`; code = -1; } }
  return { code, output, ms: Math.round(performance.now() - t0) };
}
