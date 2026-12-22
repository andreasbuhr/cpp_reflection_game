// SPDX-License-Identifier: GPL-3.0-or-later
// Copyright (C) 2026 Andreas Buhr. Part of The Reflection Workshop; see LICENSE.txt.
// Spike: run the WebAssembly cc1plus under Node against a source file,
// using the same header pack and arguments as the browser.
// Usage: node run-node.mjs <file.cpp> [extra cc1plus args...]
import { readFileSync } from 'node:fs';
import { dirname, resolve, basename } from 'node:path';
import { fileURLToPath } from 'node:url';

// OUT_DIR selects another build's artifacts, e.g. to compare GCC versions.
const out = resolve(process.env.OUT_DIR ?? resolve(dirname(fileURLToPath(import.meta.url)), '../out'));
const { default: createCc1plus } = await import(`${out}/cc1plus.mjs`);
const [file, ...extra] = process.argv.slice(2);
const toolchain = JSON.parse(readFileSync(`${out}/toolchain.json`, 'utf8'));
const pack = readFileSync(`${out}/sysroot.pack`);

const t0 = performance.now();
let output = '';
const mod = await createCc1plus({
  noInitialRun: true,
  // Emscripten reports an 80-column terminal, which makes GCC scroll long
  // source lines sideways in its diagnostics. Ask for unlimited width.
  preRun: [(m) => { m.ENV.COLUMNS = '100000'; }],
  print: (s) => { output += s + '\n'; },
  printErr: (s) => { output += s + '\n'; },
});

const n = pack.readUInt32LE(0);
const index = JSON.parse(pack.subarray(4, 4 + n).toString());
const made = new Set();
for (const [path, off, size] of index) {
  const dir = path.slice(0, path.lastIndexOf('/'));
  if (!made.has(dir)) { mod.FS.mkdirTree(dir); made.add(dir); }
  mod.FS.writeFile(path, pack.subarray(4 + n + off, 4 + n + off + size));
}
mod.FS.mkdir('/work');
mod.FS.chdir('/work');
mod.FS.writeFile(basename(file), readFileSync(file));
const t1 = performance.now();

let code;
try {
  code = mod.callMain([...toolchain.args, ...extra, basename(file), '-o', '/dev/null']);
} catch (e) {
  if (e && e.name === 'ExitStatus') code = e.status;
  else { console.error('TRAP:', e); code = -1; }
}
const t2 = performance.now();

process.stdout.write(output);
const mem = (mod.HEAPU8.length / 1048576).toFixed(0);
console.log(`exit=${code}  setup=${(t1 - t0).toFixed(0)}ms  compile=${(t2 - t1).toFixed(0)}ms  wasm-heap=${mem}MB`);
