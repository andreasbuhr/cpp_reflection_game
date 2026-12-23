// @ts-check
// SPDX-License-Identifier: GPL-3.0-or-later
// Copyright (C) 2026 Andreas Buhr. Part of The Reflection Workshop; see LICENSE.txt.
// The code of an order: read-only lines around one gap that the player types
// into. The gap is a plain text field with the highlighted text drawn beneath
// it. There is no completion and no correction of any kind. The only help is
// that a new line starts with the indentation of the line before.

import { highlight } from './highlight.js';

/** @param {string} s */
const esc = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

/**
 * The gap is two things on top of each other: the coloured text, and a text
 * field with invisible letters that takes the typing. They have to break
 * their lines at the same places. Some browsers lay the text of a text field
 * out a little narrower than its box (Safari on the iPhone: about 3 px on
 * each side, which no style takes away). Then a line that just fits in the
 * coloured text is two lines in the field, the second one out of sight, and
 * the caret cannot be put at its end.
 *
 * This measures that inset once, and the coloured text is given the same
 * (--area-inset in style.css).
 * @type {number | null}
 */
let areaInset = null;
/** @param {HTMLElement} host an element with the font of the code @returns {number | null} px on each side; null if it cannot be measured now */
function measureInset(host) {
  const box = document.createElement('div');
  box.style.cssText = 'position:absolute;left:0;top:0;visibility:hidden;pointer-events:none;white-space:pre;';
  const plain = 'margin:0;padding:0;border:0;font:inherit;letter-spacing:inherit;line-height:inherit;display:block;box-sizing:content-box;';
  box.innerHTML = `<span style="${plain}display:inline-block">MMMMMMMMMMMMMMMMMMMM</span><textarea rows="1" tabindex="-1" aria-hidden="true" style="${plain}resize:none;overflow:hidden;white-space:pre-wrap;overflow-wrap:anywhere;width:4000px">MMMMMMMMMMMMMMMMMMMM</textarea>`;
  host.append(box);
  const text = /** @type {HTMLElement} */ (box.firstElementChild).getBoundingClientRect().width;
  const area = /** @type {HTMLTextAreaElement} */ (box.lastElementChild);
  const oneLine = area.scrollHeight;
  // Nothing has a size while the code is not shown: then it is measured the next time.
  if (!(text > 0 && oneLine > 0)) { box.remove(); return null; }
  // The narrowest field that still holds the text on one line.
  let extra = 0;
  for (; extra <= 24; extra += 0.5) {
    area.style.width = `${Math.ceil(text) + extra}px`;
    if (area.scrollHeight <= oneLine + 1) break;
  }
  box.remove();
  // Less than a pixel is rounding, not an inset; and nothing sensible is larger than a few pixels.
  return extra < 1 || extra > 24 ? 0 : extra / 2;
}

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
      `<div class="row gap-row" data-line="${this.gapLine}"><span class="no">${this.gapLine}</span><span class="tx">${highlight(code.pre)}<span class="gap${code.pre || code.post ? '' : ' whole'}"><pre aria-hidden="true"></pre><textarea rows="1" spellcheck="false" autocomplete="off" autocorrect="off" autocapitalize="none" enterkeyhint="${code.multiline ? 'enter' : 'go'}" aria-label="Your code"></textarea></span>${highlight(code.post)}</span></div>` +
      after.map((l, i) => `<div class="row after" data-offset="${i}"><span class="no"></span><span class="tx">${highlight(l) || ' '}</span></div>`).join('');
    this.area = /** @type {HTMLTextAreaElement} */ (host.querySelector('textarea'));
    this.layer = /** @type {HTMLElement} */ (host.querySelector('.gap pre'));
    this.area.value = code.start;
    this.locked = false;
    this.area.addEventListener('beforeinput', (e) => { if (this.locked) e.preventDefault(); });
    this.area.addEventListener('input', (e) => {
      if (!(/** @type {InputEvent} */ (e).isComposing)) this.plain();
      this.render(); this.clearMarks(); this.on.onChange();
    });
    this.area.addEventListener('keydown', (e) => this.key(e));
    // The field is never scrolled inside itself: the caret would no longer be where the letters are.
    this.area.addEventListener('scroll', () => { if (this.area.scrollTop || this.area.scrollLeft) this.area.scrollTo(0, 0); });
    this.area.addEventListener('focus', () => this.fit());
    if (areaInset === null && host.isConnected) {
      areaInset = measureInset(host);
      if (areaInset !== null) document.documentElement.style.setProperty('--area-inset', `${areaInset}px`);
    }
    this.render();
  }

  get value() { return this.area.value; }

  /** Gives the gap the typing place. The caret stays where it is if the gap already has it. */
  focus() {
    if (document.activeElement === this.area) return;
    this.area.focus({ preventScroll: true });
    const end = this.area.value.length;
    this.area.setSelectionRange(end, end);
  }

  /**
   * @param {boolean} locked
   * @param {boolean} [soft] for a moment only, while the compiler runs: the gap keeps the typing place,
   *   so that a phone does not put its keyboard away
   */
  lock(locked, soft = false) {
    this.locked = locked;
    this.area.readOnly = locked && !soft;
    this.host.classList.toggle('locked', locked && !soft);
  }

  /**
   * A phone keyboard turns straight quotes into curly ones and two hyphens
   * into a dash. That is undone here: the compiler knows only the plain signs.
   */
  plain() {
    const text = this.area.value;
    /** @param {string} t */
    const fix = (t) => t.replace(/[\u201C\u201D\u201E]/g, '"').replace(/[\u2018\u2019\u201A]/g, "'").replace(/[\u2014\u2013]/g, '--').replace(/\u2026/g, '...').replace(/\u00A0/g, ' ');
    const fixed = fix(text);
    if (fixed === text) return;
    const at = fix(text.slice(0, this.area.selectionStart)).length;
    this.area.value = fixed;
    this.area.setSelectionRange(at, at);
  }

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
    this.fit();
  }

  /**
   * The field shows all of its text. Should it still break a line where the
   * coloured text does not, the gap grows by that line: a caret that is a
   * line off can be seen and moved, one in a hidden line cannot.
   */
  fit() {
    const gap = /** @type {HTMLElement} */ (this.area.parentElement);
    gap.style.minHeight = '';
    if (this.area.clientHeight > 0 && this.area.scrollHeight > this.area.clientHeight + 2) gap.style.minHeight = `${this.area.scrollHeight}px`;
    if (this.area.scrollTop || this.area.scrollLeft) this.area.scrollTo(0, 0);
  }

  /** @param {KeyboardEvent} e */
  key(e) {
    if (this.locked) { if (e.key === 'Enter' || e.key === 'Tab') e.preventDefault(); return; }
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
    if (this.locked) return;
    this.area.setRangeText(text, this.area.selectionStart, this.area.selectionEnd, 'end');
    this.area.dispatchEvent(new Event('input'));
  }

  clearMarks() {
    this.host.querySelectorAll('.row.err').forEach((r) => r.classList.remove('err'));
    this.host.querySelectorAll('.gap .at').forEach((m) => m.remove());
  }

  /** Marks a line of the visible code as the place of an error. @param {number | null} line */
  mark(line) {
    this.clearMarks();
    if (line === null) return;
    const lines = this.area.value.split('\n').length;
    /** @type {Element | null} */
    let target = null;
    if (line >= this.gapLine && line < this.gapLine + lines) {
      target = this.host.querySelector('.gap-row');
      if (this.code.multiline) this.markInGap(line - this.gapLine);
    } else target = this.host.querySelector(`.row[data-line="${line}"]`);
    target?.classList.add('err');
  }

  /**
   * In a gap of many lines, the line itself is marked. Where it is, is
   * measured with the text above it: on a phone a long line takes two.
   * @param {number} k the line in the gap, from 0
   */
  markInGap(k) {
    const gap = /** @type {HTMLElement} */ (this.area.parentElement);
    const lines = this.area.value.split('\n');
    const probe = /** @type {HTMLElement} */ (this.layer.cloneNode(false));
    probe.style.cssText = 'position:absolute;left:0;right:0;top:0;visibility:hidden;';
    gap.append(probe);
    const high = (/** @type {string} */ text) => { probe.textContent = text; return probe.getBoundingClientRect().height; };
    const top = k ? high(lines.slice(0, k).join('\n') || ' ') : 0, height = high(lines[k] || ' ');
    probe.remove();
    const at = document.createElement('i');
    at.className = 'at';
    at.style.top = `${top}px`;
    at.style.height = `${height}px`;
    gap.prepend(at);
  }
}

/** Read-only code, for lessons and solutions. @param {string} code @returns {string} HTML */
export function staticCode(code) {
  return code.split('\n').map((l) => `<div class="row"><span class="tx">${highlight(l) || ' '}</span></div>`).join('');
}

export { esc };
