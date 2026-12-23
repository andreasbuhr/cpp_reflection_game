// @ts-check
// SPDX-License-Identifier: GPL-3.0-or-later
// Copyright (C) 2026 Andreas Buhr. Part of The Reflection Workshop; see LICENSE.txt.
// The compiler, in its own thread. It is GCC's C++ front end (cc1plus), built
// as WebAssembly. Each compile gets a fresh instance: cc1plus is a batch
// program and leaves its global state behind, so an instance is used once.
// The compiled WebAssembly module and the headers are loaded once and shared.
import { MORE_ARGS } from './compiler-args.js';

const OUT = new URL('../../spike/out/', import.meta.url);

/** @type {Promise<{ create: (o: any) => Promise<CompilerModule>, wasm: WebAssembly.Module, headers: [string, Uint8Array][], args: string[], version: string, commit?: string }> | null} */
let loaded = null;

async function load() {
  const get = async (/** @type {string} */ name) => {
    const r = await fetch(new URL(name, OUT));
    if (!r.ok) throw new Error(`${name}: ${r.status}`);
    return r;
  };
  const [{ default: create }, wasm, pack, toolchain] = await Promise.all([
    import(new URL('cc1plus.mjs', OUT).href),
    get('cc1plus.wasm').then((r) => WebAssembly.compileStreaming(r)),
    get('sysroot.pack').then((r) => r.arrayBuffer()),
    get('toolchain.json').then((r) => r.json()),
  ]);
  // The pack: a 32-bit length, a JSON index of [path, offset, size], then the files.
  const n = new DataView(pack).getUint32(0, true);
  const index = JSON.parse(new TextDecoder().decode(new Uint8Array(pack, 4, n)));
  /** @type {[string, Uint8Array][]} */
  const headers = index.map((/** @type {[string, number, number]} */ [path, off, size]) => [path, new Uint8Array(pack, 4 + n + off, size)]);
  return { create, wasm, headers, args: [...toolchain.args, ...MORE_ARGS], version: toolchain.version, commit: toolchain.commit };
}

/** @param {string} source */
async function compile(source) {
  const { create, wasm, headers, args } = await (loaded ??= load());
  let output = '';
  const mod = await create({
    noInitialRun: true,
    // Otherwise GCC assumes 80 columns and scrolls long lines sideways in its messages.
    preRun: [(/** @type {any} */ m) => { m.ENV.COLUMNS = '100000'; }],
    print: (/** @type {string} */ s) => { output += s + '\n'; },
    printErr: (/** @type {string} */ s) => { output += s + '\n'; },
    instantiateWasm: (/** @type {WebAssembly.Imports} */ imports, /** @type {(i: WebAssembly.Instance, m: WebAssembly.Module) => void} */ done) => {
      WebAssembly.instantiate(wasm, imports).then((instance) => done(instance, wasm));
      return {};
    },
  });
  const made = new Set();
  for (const [path, data] of headers) {
    const dir = path.slice(0, path.lastIndexOf('/'));
    if (!made.has(dir)) { mod.FS.mkdirTree(dir); made.add(dir); }
    mod.FS.writeFile(path, data);
  }
  mod.FS.mkdir('/work');
  mod.FS.chdir('/work');
  mod.FS.writeFile('puzzle.cpp', source);
  const t0 = performance.now();
  let exitCode;
  try {
    exitCode = mod.callMain([...args, 'puzzle.cpp', '-o', '/dev/null']);
  } catch (e) {
    if (e && /** @type {any} */ (e).name === 'ExitStatus') exitCode = /** @type {any} */ (e).status;
    else { output += `The compiler broke down: ${e}\n`; exitCode = -1; }
  }
  return { exitCode, output, ms: Math.round(performance.now() - t0) };
}

self.onmessage = async (e) => {
  const { id, source } = e.data;
  try {
    self.postMessage({ id, ...(await compile(source)) });
  } catch (err) {
    self.postMessage({ id, exitCode: -1, output: `The compiler could not be loaded: ${err}\n`, ms: 0, failed: true });
  }
};

// Load at once, so the first compile does not have to wait for it.
(loaded ??= load()).then(
  (l) => self.postMessage({ ready: true, version: l.version, commit: l.commit ?? '', flags: l.args.filter((/** @type {string} */ a) => a.startsWith('-') && !a.startsWith('-isystem')) }),
  (err) => { loaded = null; self.postMessage({ ready: false, error: String(err) }); },
);
