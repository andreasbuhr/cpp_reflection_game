// @ts-check
// SPDX-License-Identifier: GPL-3.0-or-later
// Copyright (C) 2026 Andreas Buhr. Part of The Reflection Workshop; see LICENSE.txt.
// The code of an order: read-only lines around one gap that the player types
// into. The gap is a plain text field with the highlighted text drawn beneath
// it. There is no completion and no correction of any kind. The only help is
// with the indentation, where the gap has several lines: a new line starts as
// far in as the line before, one step further after an opening brace; a
// closing brace typed at the start of a line goes below the line it closes;
// Backspace in the indentation goes back one step; and Tab moves the selected
// lines one step in, Shift Tab one step out.
//
// The gap keeps its own history for undo and redo. The browser's own would
// not know of the changes that are made here, and would undo into nonsense.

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

/** One step of indentation. */
export const STEP = '  ';

/**
 * @typedef {{ from: number, to: number, text: string, back?: number, select?: [number, number] }} Change
 * Put `text` in the place of what is between `from` and `to`; the caret then
 * stands `back` signs before the end of the new text, or `select` is selected.
 */

/** The start of the line that `at` is in, and that line up to `at`. @param {string} text @param {number} at */
function lineUpTo(text, at) {
  const start = text.lastIndexOf('\n', at - 1) + 1;
  return { start, before: text.slice(start, at) };
}
/** The blanks that a line begins with. @param {string} line */
const indentOf = (line) => /^[ \t]*/.exec(line)?.[0] ?? '';

/**
 * Enter: a new line that starts as far in as the line of the caret, and one
 * step further when that line ends in an opening bracket. Between a pair of
 * brackets, the closing one goes to a line of its own below.
 * @param {string} text @param {number} from the selection @param {number} to
 * @returns {Change}
 */
export function breakLine(text, from, to) {
  const { before } = lineUpTo(text, from);
  const indent = indentOf(before);
  const opens = /[{(\[][ \t]*$/.test(before);
  const lineEnd = text.indexOf('\n', to), rest = text.slice(to, lineEnd < 0 ? text.length : lineEnd);
  const closer = opens ? /^[ \t]*(?=[})\]])/.exec(rest) : null;
  if (closer) return { from, to: to + closer[0].length, text: `\n${indent}${STEP}\n${indent}`, back: indent.length + 1 };
  return { from, to, text: `\n${indent}${opens ? STEP : ''}` };
}

/**
 * A closing brace typed where the line has only blanks so far: it goes as far
 * in as the line with the brace that it closes. If there is no such brace, it
 * goes one step back.
 * @param {string} text @param {number} at the caret; nothing is selected
 * @returns {Change | null} null: the brace is typed like any other sign
 */
export function closeBrace(text, at) {
  const { start, before } = lineUpTo(text, at);
  if (!before || /\S/.test(before)) return null;
  let depth = 0, open = -1;
  for (let i = start - 1; i >= 0 && open < 0; i--) {
    if (text[i] === '}') depth++;
    else if (text[i] === '{') { if (depth) depth--; else open = i; }
  }
  const indent = open < 0 ? before.slice(0, Math.max(0, before.length - STEP.length)) : indentOf(text.slice(lineUpTo(text, open).start, open));
  return { from: start, to: at, text: `${indent}}` };
}

/**
 * Backspace in the indentation: back to the step before.
 * @param {string} text @param {number} at the caret; nothing is selected
 * @returns {number} how many blanks go; 0: Backspace as usual
 */
export function stepBack(text, at) {
  const { before } = lineUpTo(text, at);
  if (!before || /[^ ]/.test(before)) return 0;
  return ((before.length - 1) % STEP.length) + 1;
}

/**
 * Tab and Shift Tab: the lines that the selection touches go one step in, or
 * one step out. A line that the selection only reaches the start of is not
 * touched, and an empty line gets no blanks.
 * @param {string} text @param {number} from the selection @param {number} to @param {1 | -1} dir
 * @returns {Change | null} null: nothing to move
 */
export function shiftLines(text, from, to, dir) {
  const start = lineUpTo(text, from).start;
  const last = to > from && text[to - 1] === '\n' ? to - 1 : to;
  const lineEnd = text.indexOf('\n', last), end = lineEnd < 0 ? text.length : lineEnd;
  const lines = text.slice(start, end).split('\n');
  const moved = lines.map((l) => (dir > 0 ? (l.trim() ? STEP + l : l) : l.replace(/^(?: {1,2}|\t)/, '')));
  const first = moved[0].length - lines[0].length, all = moved.join('\n').length - (end - start);
  if (!all) return null;
  // The selection stays on what it was on. A selection from the start of a line still begins there.
  const a = from === start ? start : Math.max(start, from + first);
  const lastStart = start + moved.slice(0, -1).join('\n').length + (moved.length > 1 ? 1 : 0);
  const b = from === to ? a : Math.max(a, last === to ? Math.max(lastStart, to + all) : to + all);
  return { from: start, to: end, text: moved.join('\n'), select: [a, b] };
}

/**
 * @typedef {{ value: string, from: number, to: number, typing: boolean, at: number }} State
 * The text of the gap at one moment, with the selection, for undo.
 */

/**
 * The history of a text, for undo and redo. A run of letters typed without a
 * pause is one step, as a word is in other editors.
 */
export class History {
  /** @param {string} value @param {number} caret */
  constructor(value, caret) {
    /** @type {State[]} the last one is the text as it is now */
    this.past = [{ value, from: caret, to: caret, typing: false, at: 0 }];
    /** @type {State[]} what was undone, the next to redo last */
    this.future = [];
  }

  /**
   * The text has changed.
   * @param {string} value @param {number} from the selection now @param {number} to
   * @param {boolean} typing one letter was typed @param {number} now ms
   */
  record(value, from, to, typing, now) {
    const top = this.past[this.past.length - 1];
    if (value === top.value) return;
    this.future.length = 0;
    const state = { value, from, to, typing, at: now };
    // One more letter of a run goes into the step of that run.
    if (typing && top.typing && now - top.at < 1000 && from === top.from + 1 && value.length === top.value.length + 1) this.past[this.past.length - 1] = state;
    else this.past.push(state);
    if (this.past.length > 500) this.past.shift();
  }

  /** @returns {State | null} the text to go back to; null: there is nothing before */
  undo() {
    if (this.past.length < 2) return null;
    this.future.push(/** @type {State} */ (this.past.pop()));
    return this.past[this.past.length - 1];
  }

  /** @returns {State | null} the text to go forward to; null: nothing was undone */
  redo() {
    const state = this.future.pop();
    if (!state) return null;
    this.past.push(state);
    return state;
  }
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
      `<div class="row gap-row" data-line="${this.gapLine}"><span class="no">${this.gapLine}</span><span class="tx">${highlight(code.pre)}<span class="gap${code.pre || code.post ? '' : ' whole'}"><pre aria-hidden="true"></pre><textarea rows="1" name="search" spellcheck="false" autocomplete="off" autocorrect="off" autocapitalize="none" enterkeyhint="${code.multiline ? 'enter' : 'go'}" aria-label="Your code"></textarea></span>${highlight(code.post)}</span></div>` +
      after.map((l, i) => `<div class="row after" data-offset="${i}"><span class="no"></span><span class="tx">${highlight(l) || ' '}</span></div>`).join('');
    this.area = /** @type {HTMLTextAreaElement} */ (host.querySelector('textarea'));
    this.layer = /** @type {HTMLElement} */ (host.querySelector('.gap pre'));
    this.area.value = code.start;
    this.locked = false;
    /** True while this code changes the text through the browser's own editing. */
    this.changing = false;
    this.area.addEventListener('beforeinput', (e) => {
      if (this.changing) return;
      if (this.locked) { e.preventDefault(); return; }
      // The help with the indentation, for what does not come as a key that can be told: the keyboard of a phone.
      if (!e.cancelable || e.isComposing) return;
      // Undo and redo from a menu or a gesture, not from the keys.
      if (e.inputType === 'historyUndo') { e.preventDefault(); this.undo(); return; }
      if (e.inputType === 'historyRedo') { e.preventDefault(); this.redo(); return; }
      if (!code.multiline) return;
      const at = this.area.selectionStart, typing = at === this.area.selectionEnd;
      if (e.inputType === 'insertLineBreak' || e.inputType === 'insertParagraph') { e.preventDefault(); this.newLine(); }
      else if (e.inputType === 'insertText' && e.data === '}' && typing && this.change(closeBrace(this.area.value, at))) e.preventDefault();
      else if (e.inputType === 'deleteContentBackward' && typing && stepBack(this.area.value, at)) {
        e.preventDefault();
        this.change({ from: at - stepBack(this.area.value, at), to: at, text: '' });
      }
    });
    this.history = new History(code.start, code.start.length);
    this.area.addEventListener('input', (e) => {
      if (this.changing) return;
      const input = /** @type {InputEvent} */ (e);
      if (!input.isComposing) {
        this.plain();
        const letter = input.inputType === 'insertText' && typeof input.data === 'string' && input.data.length === 1 && /\S/.test(input.data);
        this.history.record(this.area.value, this.area.selectionStart, this.area.selectionEnd, letter, Date.now());
      }
      this.render(); this.clearMarks(); this.on.onChange(); this.told();
    });
    // What was put together from several keys, an accent or a sign of another script, is one step.
    this.area.addEventListener('compositionend', () => { this.history.record(this.area.value, this.area.selectionStart, this.area.selectionEnd, false, Date.now()); this.told(); });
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
      e.preventDefault();
      this.newLine();
    } else if (e.key === 'Tab' && !e.ctrlKey && !e.metaKey && !e.altKey) {
      e.preventDefault();
      const from = this.area.selectionStart, to = this.area.selectionEnd;
      // Tab on its own types a step. With lines selected, and Shift Tab always, the lines move.
      if (e.shiftKey || this.area.value.slice(from, to).includes('\n')) this.change(shiftLines(this.area.value, from, to, e.shiftKey ? -1 : 1));
      else this.insert(STEP);
    } else if ((e.ctrlKey || e.metaKey) && !e.altKey && (e.key === 'z' || e.key === 'Z' || e.key === 'y' || e.key === 'Y')) {
      // By the letter and not by the place of the key: on a German keyboard Z and Y have changed places.
      e.preventDefault();
      if (e.key === 'y' || e.key === 'Y' || e.shiftKey) this.redo(); else this.undo();
    }
  }

  /** @param {State | null} state the text to show, from the history */
  restore(state) {
    if (!state || this.locked) return;
    this.area.value = state.value;
    this.area.setSelectionRange(state.from, state.to);
    this.render();
    this.clearMarks();
    this.on.onChange();
    this.told();
    if (this.code.multiline) this.reveal();
  }
  /** Tells the page that the history has changed: its undo and redo keys show whether there is something to do. */
  told() { this.host.dispatchEvent(new CustomEvent('edits', { bubbles: true })); }
  undo() { if (!this.locked) this.restore(this.history.undo()); }
  redo() { if (!this.locked) this.restore(this.history.redo()); }

  /** @param {Change | null} c @returns {boolean} whether something was changed */
  change(c) {
    if (!c || this.locked) return false;
    // Through the browser's own editing where that is possible: only then does a phone
    // bring the line of the caret above its keyboard.
    let typed = false;
    if (document.activeElement === this.area && typeof document.execCommand === 'function') {
      const before = this.area.value;
      this.changing = true;
      try {
        this.area.setSelectionRange(c.from, c.to);
        typed = document.execCommand(c.text ? 'insertText' : 'delete', false, c.text) && this.area.value === before.slice(0, c.from) + c.text + before.slice(c.to);
        if (!typed) { this.area.value = before; }
      } catch { typed = false; this.area.value = before; }
      this.changing = false;
    }
    if (!typed) this.area.setRangeText(c.text, c.from, c.to, 'end');
    if (c.select) this.area.setSelectionRange(c.select[0], c.select[1]);
    else if (c.back) { const at = this.area.selectionStart - c.back; this.area.setSelectionRange(at, at); }
    // The step of the history is taken here, with the caret where it now is.
    this.area.dispatchEvent(new Event('input'));
    if (this.code.multiline) this.reveal();
    return true;
  }

  /** Enter in a gap of several lines. */
  newLine() {
    this.change(breakLine(this.area.value, this.area.selectionStart, this.area.selectionEnd));
  }

  /**
   * Brings the line of the caret into view. A browser does that for what is
   * typed, but not for a line that this code made.
   */
  reveal() {
    const gap = /** @type {HTMLElement} */ (this.area.parentElement);
    const probe = /** @type {HTMLElement} */ (this.layer.cloneNode(false));
    probe.style.cssText = 'position:absolute;left:0;right:0;top:0;visibility:hidden;';
    probe.textContent = `${this.area.value.slice(0, this.area.selectionStart)} `;
    gap.append(probe);
    const bottom = probe.getBoundingClientRect().height;
    probe.remove();
    const line = document.createElement('i');
    line.className = 'caret-line';
    line.style.top = `${Math.max(0, bottom - 22)}px`;
    gap.append(line);
    line.scrollIntoView({ block: 'nearest' });
    line.remove();
  }

  /** @param {string} text */
  insert(text) {
    if (this.locked) return;
    // A closing brace from the row of signs is placed like a typed one.
    const at = this.area.selectionStart;
    if (text === '}' && this.code.multiline && at === this.area.selectionEnd && this.change(closeBrace(this.area.value, at))) return;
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
