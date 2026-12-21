// Spike: run the WebAssembly cc1plus under Node against a source file.
// Usage: node run-node.mjs <file.cpp> [extra cc1plus args...]
import { readFileSync } from 'node:fs';
import { dirname, resolve, basename } from 'node:path';
import { fileURLToPath } from 'node:url';
import createCc1plus from '../out/cc1plus.mjs';

const here = dirname(fileURLToPath(import.meta.url));
const sysroot = resolve(here, '../work/sysroot');
const [file, ...extra] = process.argv.slice(2);

const t0 = performance.now();
let stderr = '';
const mod = await createCc1plus({
  noInitialRun: true,
  preRun: [(m) => { m.ENV.COLUMNS = '100000'; }],
  print: (s) => { stderr += s + '\n'; },
  printErr: (s) => { stderr += s + '\n'; },
});
const t1 = performance.now();

// Mount the real sysroot read-only-ish at /sys and the source dir at /src.
mod.FS.mkdir('/sys');
mod.FS.mount(mod.NODEFS, { root: sysroot }, '/sys');
mod.FS.mkdir('/src');
mod.FS.mount(mod.NODEFS, { root: dirname(resolve(file)) }, '/src');
mod.FS.chdir('/src');

const gccdir = '/sys/usr/local/lib/gcc/aarch64-linux-gnu/16.2.0';
const cxx = '/sys/usr/local/include/c++/16.2.0';
const args = [
  '-quiet', '-nostdinc',
  '-isystem', cxx,
  '-isystem', `${cxx}/aarch64-linux-gnu`,
  '-isystem', `${cxx}/backward`,
  '-isystem', `${gccdir}/include`,
  '-isystem', `${gccdir}/include-fixed`,
  '-isystem', '/sys/usr/include/aarch64-linux-gnu',
  '-isystem', '/sys/usr/include',
  '-D_GNU_SOURCE', '-mlittle-endian', '-mabi=lp64',
  '-std=c++26', '-freflection', '-fsyntax-only',
  '-fdiagnostics-color=never', '-fmessage-length=0',
  ...extra,
  basename(file), '-o', '/dev/null',
];

let code;
try {
  code = mod.callMain([...args]);
} catch (e) {
  if (e && e.name === 'ExitStatus') code = e.status;
  else { console.error('TRAP:', e); code = -1; }
}
const t2 = performance.now();

process.stdout.write(stderr);
const mem = mod.HEAPU8 ? (mod.HEAPU8.length / 1048576).toFixed(0) : '?';
console.log(`exit=${code}  instantiate=${(t1 - t0).toFixed(0)}ms  compile=${(t2 - t1).toFixed(0)}ms  wasm-heap=${mem}MB`);
