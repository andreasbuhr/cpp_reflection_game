// Spike: web worker that runs GCC's cc1plus (WebAssembly) on a source string.
//
// GCC is not re-entrant, so every compile gets a fresh instance. The compiled
// WebAssembly.Module and the unpacked headers are kept and shared between
// instances, so only the first compile pays for download and compilation.
import createCc1plus from '../out/cc1plus.mjs';

const GCC = '/usr/local/lib/gcc/aarch64-linux-gnu/16.2.0';
const CXX = '/usr/local/include/c++/16.2.0';
const ARGS = [
  '-quiet', '-nostdinc',
  '-isystem', CXX,
  '-isystem', `${CXX}/aarch64-linux-gnu`,
  '-isystem', `${CXX}/backward`,
  '-isystem', `${GCC}/include`,
  '-isystem', '/usr/include/aarch64-linux-gnu',
  '-isystem', '/usr/include',
  '-D_GNU_SOURCE', '-mlittle-endian', '-mabi=lp64',
  '-std=c++26', '-freflection', '-fsyntax-only',
  '-fdiagnostics-color=never', '-fmessage-length=0',
  'puzzle.cpp', '-o', '/dev/null',
];

let wasmModule;   // WebAssembly.Module, compiled once
let headers;      // [[path, Uint8Array], ...], unpacked once
let loadInfo;

async function load() {
  const t0 = performance.now();
  const [mod, pack] = await Promise.all([
    WebAssembly.compileStreaming(fetch(new URL('../out/cc1plus.wasm', import.meta.url))),
    fetch(new URL('../out/sysroot.pack', import.meta.url)).then((r) => r.arrayBuffer()),
  ]);
  wasmModule = mod;
  const n = new DataView(pack).getUint32(0, true);
  const index = JSON.parse(new TextDecoder().decode(new Uint8Array(pack, 4, n)));
  const base = 4 + n;
  headers = index.map(([path, off, size]) => [path, new Uint8Array(pack, base + off, size)]);
  loadInfo = { loadMs: performance.now() - t0, headerFiles: headers.length, packBytes: pack.byteLength };
}
const ready = load();

async function compile(source) {
  await ready;
  const t0 = performance.now();
  let output = '';
  const mod = await createCc1plus({
    noInitialRun: true,
    // Emscripten reports an 80-column terminal, which makes GCC scroll long
    // source lines sideways in its diagnostics. Ask for unlimited width.
    preRun: [(m) => { m.ENV.COLUMNS = '100000'; }],
    print: (s) => { output += s + '\n'; },
    printErr: (s) => { output += s + '\n'; },
    instantiateWasm(imports, done) {
      WebAssembly.instantiate(wasmModule, imports).then((inst) => done(inst, wasmModule));
      return {};
    },
  });
  const made = new Set(['/']);
  for (const [path, data] of headers) {
    const dir = path.slice(0, path.lastIndexOf('/'));
    if (!made.has(dir)) { mod.FS.mkdirTree(dir); made.add(dir); }
    // canOwn: MEMFS keeps our array instead of copying it; cc1plus only reads.
    mod.FS.writeFile(path, data, { canOwn: true });
  }
  mod.FS.mkdir('/work');
  mod.FS.chdir('/work');
  mod.FS.writeFile('puzzle.cpp', source);
  const t1 = performance.now();

  let exitCode;
  try {
    exitCode = mod.callMain([...ARGS]);  // callMain modifies its argument
  } catch (e) {
    if (e && e.name === 'ExitStatus') exitCode = e.status;
    else { output += `\n[compiler crashed: ${e}]\n`; exitCode = -1; }
  }
  const t2 = performance.now();
  return {
    exitCode, output,
    setupMs: t1 - t0, compileMs: t2 - t1,
    heapMB: mod.HEAPU8.length / 1048576,
    ...loadInfo,
  };
}

self.onmessage = async (ev) => {
  const { id, source } = ev.data;
  try {
    self.postMessage({ id, ...(await compile(source)) });
  } catch (e) {
    self.postMessage({ id, exitCode: -1, output: `[worker error: ${e}]` });
  }
};
ready.then(() => self.postMessage({ ready: true, ...loadInfo }),
           (e) => self.postMessage({ ready: false, output: String(e) }));
