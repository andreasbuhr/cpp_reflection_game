// @ts-check
// The game's side of the compiler: sends source text to the worker and waits.

/** @typedef {{ exitCode: number, output: string, ms: number, failed?: boolean }} Result */

export class Compiler {
  constructor() {
    /** @type {'loading' | 'ready' | 'failed'} */ this.state = 'loading';
    this.version = '';
    this.error = '';
    /** @type {(() => void) | null} */ this.onchange = null;
    /** @type {Map<number, (r: Result) => void>} */ this.waiting = new Map();
    this.next = 1;
    /** @type {Worker | null} */ this.worker = null;
  }

  start() {
    if (this.worker) return;
    this.state = 'loading';
    this.worker = new Worker(new URL('./compiler-worker.js', import.meta.url), { type: 'module' });
    this.worker.onmessage = (e) => {
      const m = e.data;
      if ('ready' in m) {
        this.state = m.ready ? 'ready' : 'failed';
        this.version = m.version ?? '';
        this.error = m.error ?? '';
        this.onchange?.();
        return;
      }
      const done = this.waiting.get(m.id);
      this.waiting.delete(m.id);
      if (m.failed) { this.state = 'failed'; this.error = m.output; this.onchange?.(); }
      else if (this.state !== 'ready') { this.state = 'ready'; this.onchange?.(); }
      done?.(m);
    };
    this.worker.onerror = (e) => {
      this.state = 'failed';
      this.error = e.message || 'The compiler thread stopped.';
      for (const done of this.waiting.values()) done({ exitCode: -1, output: this.error + '\n', ms: 0, failed: true });
      this.waiting.clear();
      this.worker?.terminate();
      this.worker = null;
      this.onchange?.();
    };
  }

  /** @param {string} source @returns {Promise<Result>} */
  compile(source) {
    this.start();
    return new Promise((resolve) => {
      const id = this.next++;
      this.waiting.set(id, resolve);
      /** @type {Worker} */ (this.worker).postMessage({ id, source });
    });
  }
}
