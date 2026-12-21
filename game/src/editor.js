// @ts-check
// The code of an order: read-only lines around one gap that the player types
// into. The gap is a plain text field with the highlighted text drawn beneath
// it. There is no completion and no correction of any kind. The only help is
// that a new line starts with the indentation of the line before.

import { highlight } from './highlight.js';

/** @param {string} s */
const esc = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

export class CodeView {
  /**
   * @param {HTMLElement} host
   * @param {{ before: string, pre: string, post: string, after: string, start: string, multiline: boolean }} code
   * @param {{ onSubmit: () => void, onChange: () => void }} on
   */
  constructor(host, code, on) {
    this.host = host;
    this.code = code;
    this.on = on;
    const before = code.before ? code.before.split('\n') : [];
    const after = code.after ? code.after.split('\n') : [];
    this.gapLine = before.length + 1;
    const row = (/** @type {number} */ n, /** @type {string} */ html) => `<div class="row" data-line="${n}"><span class="no">${n}</span><span class="tx">${html}</span></div>`;
    host.innerHTML =
      before.map((l, i) => row(i + 1, highlight(l) || ' ')).join('') +
      `<div class="row gap-row" data-line="${this.gapLine}"><span class="no">${this.gapLine}</span><span class="tx">${highlight(code.pre)}<span class="gap${code.pre || code.post ? '' : ' whole'}"><pre aria-hidden="true"></pre><textarea rows="1" wrap="off" spellcheck="false" autocomplete="off" autocorrect="off" autocapitalize="off" aria-label="Your code"></textarea></span>${highlight(code.post)}</span></div>` +
      after.map((l, i) => `<div class="row after" data-offset="${i}"><span class="no"></span><span class="tx">${highlight(l) || ' '}</span></div>`).join('');
    this.area = /** @type {HTMLTextAreaElement} */ (host.querySelector('textarea'));
    this.layer = /** @type {HTMLElement} */ (host.querySelector('.gap pre'));
    this.area.value = code.start;
    this.area.addEventListener('input', () => { this.render(); this.clearMarks(); this.on.onChange(); });
    this.area.addEventListener('keydown', (e) => this.key(e));
    this.render();
  }

  get value() { return this.area.value; }

  focus() {
    this.area.focus({ preventScroll: true });
    const end = this.area.value.length;
    this.area.setSelectionRange(end, end);
  }

  /** @param {boolean} locked */
  lock(locked) { this.area.readOnly = locked; this.host.classList.toggle('locked', locked); }

  render() {
    const text = this.area.value;
    const lines = text.split('\n');
    // The trailing space keeps an empty last line as high as a full one.
    this.layer.innerHTML = highlight(text) + ' ';
    this.area.rows = lines.length;
    const gapRow = /** @type {HTMLElement} */ (this.host.querySelector('.gap-row'));
    /** @type {HTMLElement} */ (gapRow.querySelector('.no')).textContent = lines.map((_, i) => this.gapLine + i).join('\n');
    this.host.querySelectorAll('.row.after').forEach((r) => {
      const n = this.gapLine + lines.length + Number(/** @type {HTMLElement} */ (r).dataset.offset);
      /** @type {HTMLElement} */ (r).dataset.line = String(n);
      /** @type {HTMLElement} */ (r.querySelector('.no')).textContent = String(n);
    });
  }

  /** @param {KeyboardEvent} e */
  key(e) {
    if (this.area.readOnly) return;
    if (e.key === 'Enter' && !e.isComposing) {
      if (e.ctrlKey || e.metaKey || !this.code.multiline) { e.preventDefault(); this.on.onSubmit(); return; }
      // A new line starts with the indentation of the current one.
      e.preventDefault();
      const at = this.area.selectionStart, text = this.area.value;
      const lineStart = text.lastIndexOf('\n', at - 1) + 1;
      const indent = /^[ \t]*/.exec(text.slice(lineStart, at))?.[0] ?? '';
      this.insert('\n' + indent);
    } else if (e.key === 'Tab' && !e.ctrlKey && !e.metaKey && !e.altKey) {
      e.preventDefault();
      this.insert('  ');
    }
  }

  /** @param {string} text */
  insert(text) {
    this.area.setRangeText(text, this.area.selectionStart, this.area.selectionEnd, 'end');
    this.area.dispatchEvent(new Event('input'));
  }

  clearMarks() { this.host.querySelectorAll('.row.err').forEach((r) => r.classList.remove('err')); }

  /** Marks a line of the visible code as the place of an error. @param {number | null} line */
  mark(line) {
    this.clearMarks();
    if (line === null) return;
    const lines = this.area.value.split('\n').length;
    /** @type {Element | null} */
    let target = null;
    if (line >= this.gapLine && line < this.gapLine + lines) target = this.host.querySelector('.gap-row');
    else target = this.host.querySelector(`.row[data-line="${line}"]`);
    target?.classList.add('err');
  }
}

/** Read-only code, for lessons and solutions. @param {string} code @returns {string} HTML */
export function staticCode(code) {
  return code.split('\n').map((l) => `<div class="row"><span class="tx">${highlight(l) || ' '}</span></div>`).join('');
}

export { esc };
