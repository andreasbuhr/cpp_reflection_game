// @ts-check
// SPDX-License-Identifier: GPL-3.0-or-later
// Copyright (C) 2026 Andreas Buhr. Part of The Reflection Workshop; see LICENSE.txt.
// The game's side of the compiler: sends source text to the worker and waits.

/** @typedef {{ exitCode: number, output: string, ms: number, failed?: boolean }} Result */

export class Compiler {
  constructor() {
    /** @type {'loading' | 'ready' | 'failed'} */ this.state = 'loading';
    this.version = '';
    /** The commit of GCC that the compiler was built from, and the options it is run with: for a report of a bug. */
    this.commit = '';
    /** @type {string[]} */ this.flags = [];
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
        if (m.ready) { this.commit = m.commit ?? ''; this.flags = m.flags ?? []; }
        this.error = m.error ?? '';
        this.onchange?.();
        return;
      }
      const done = this.waiting.get(m.id);
      this.waiting.delete(m.id);
      if (m.failed) { this.state = 'failed'; this.error = m.output; this.worker?.terminate(); this.worker = null; this.onchange?.(); }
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

  /**
   * @param {string} source
   * @param {number} [limit] milliseconds after which the compiler is stopped and started afresh
   * @returns {Promise<Result>}
   */
  compile(source, limit = 30e3) {
    this.start();
    return new Promise((resolve) => {
      const id = this.next++;
      // The time limit counts only while the compiler itself is at work, not while it loads.
      let timer = 0;
      const arm = () => { timer = window.setTimeout(() => (this.state === 'ready' ? this.stop('The compiler took too long and was stopped. Is there an endless loop in the code?') : arm()), limit); };
      arm();
      this.waiting.set(id, (r) => { clearTimeout(timer); resolve(r); });
      /** @type {Worker} */ (this.worker).postMessage({ id, source });
    });
  }

  /** Stops the compiler thread and answers everything that waits. The next compile starts a new one. @param {string} why */
  stop(why) {
    this.worker?.terminate();
    this.worker = null;
    const waiting = [...this.waiting.values()];
    this.waiting.clear();
    this.state = 'loading';
    for (const done of waiting) done({ exitCode: -1, output: why + '\n', ms: 0, failed: true });
    this.onchange?.();
  }
}
