// @ts-check
// SPDX-License-Identifier: GPL-3.0-or-later
// Copyright (C) 2026 Andreas Buhr. Part of The Reflection Workshop; see LICENSE.txt.
// The help with the indentation in a gap of several lines. In these tests
// "|" is the caret, and "[" ... "]" would be confusing in C++, so a selection
// is written with two carets.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { STEP, History, breakLine, closeBrace, shiftLines, stepBack } from '../src/editor.js';

/** @param {string} marked text with one or two "|" @returns {{ text: string, from: number, to: number }} */
function read(marked) {
  const from = marked.indexOf('|'), rest = marked.slice(0, from) + marked.slice(from + 1), second = rest.indexOf('|', from);
  return second < 0 ? { text: rest, from, to: from } : { text: rest.slice(0, second) + rest.slice(second + 1), from, to: second };
}
/** @param {string} text @param {import('../src/editor.js').Change} c @returns {string} the text after the change, with the caret */
function after(text, c) {
  const done = text.slice(0, c.from) + c.text + text.slice(c.to), at = c.from + c.text.length - (c.back ?? 0);
  if (c.select && c.select[0] !== c.select[1]) return `${done.slice(0, c.select[0])}|${done.slice(c.select[0], c.select[1])}|${done.slice(c.select[1])}`;
  if (c.select) return `${done.slice(0, c.select[0])}|${done.slice(c.select[0])}`;
  return `${done.slice(0, at)}|${done.slice(at)}`;
}
/** Tab with a selection, or Shift Tab. @param {string} marked @param {1 | -1} dir */
const shift = (marked, dir) => { const { text, from, to } = read(marked); const c = shiftLines(text, from, to, dir); return c ? after(text, c) : marked; };
/** Enter. @param {string} marked */
const enter = (marked) => { const { text, from, to } = read(marked); return after(text, breakLine(text, from, to)); };
/** A closing brace is typed. @param {string} marked */
const brace = (marked) => { const { text, from } = read(marked); const c = closeBrace(text, from); return c ? after(text, c) : after(text, { from, to: from, text: '}' }); };
/** Backspace. @param {string} marked */
const back = (marked) => { const { text, from } = read(marked); const n = stepBack(text, from) || 1; return after(text, { from: from - n, to: from, text: '' }); };

test('a step of indentation is two blanks', () => assert.equal(STEP, '  '));

test('Enter keeps the indentation of the line', () => {
  assert.equal(enter('int a;|'), 'int a;\n|');
  assert.equal(enter('  int a;|'), '  int a;\n  |');
  assert.equal(enter('{\n    return 1;|\n}'), '{\n    return 1;\n    |\n}');
  assert.equal(enter('\tint a;|'), '\tint a;\n\t|', 'a tab stays a tab');
  assert.equal(enter('  int a|; int b;'), '  int a\n  |; int b;', 'in the middle of a line, the rest goes down');
  assert.equal(enter('  |int a;'), '  \n  |int a;');
  assert.equal(enter('  int |a|;'), '  int \n  |;', 'what is selected goes');
});

test('after an opening bracket the new line is one step further in', () => {
  assert.equal(enter('consteval std::string flag(std::meta::info member) {|\n  return "--";\n}'), 'consteval std::string flag(std::meta::info member) {\n  |\n  return "--";\n}');
  assert.equal(enter('  if (x) {|'), '  if (x) {\n    |');
  assert.equal(enter('  for (char c : name) {  |'), '  for (char c : name) {  \n    |', 'blanks after the brace do not matter');
  assert.equal(enter('  call(|'), '  call(\n    |');
  assert.equal(enter('  int a[] = {|'), '  int a[] = {\n    |');
  assert.equal(enter('  auto x = [|'), '  auto x = [\n    |');
  assert.equal(enter('  if (x) { y(); }|'), '  if (x) { y(); }\n  |', 'a line that closes what it opened: no step');
  assert.equal(enter('  if (x)|'), '  if (x)\n  |', 'without a brace there is no step: nothing would take it back');
});

test('Enter between a pair of brackets puts the closing one on its own line', () => {
  assert.equal(enter('  if (x) {|}'), '  if (x) {\n    |\n  }');
  assert.equal(enter('struct A {| };'), 'struct A {\n  |\n};');
  assert.equal(enter('  f(|)'), '  f(\n    |\n  )');
  assert.equal(enter('  if (x) {|y(); }'), '  if (x) {\n    |y(); }', 'something else follows: it goes down as it is');
});

test('a closing brace at the start of a line goes below the line it closes', () => {
  assert.equal(brace('void f() {\n  if (x) {\n    y();\n    |'), 'void f() {\n  if (x) {\n    y();\n  }|');
  assert.equal(brace('void f() {\n  if (x) {\n    y();\n  }\n  |'), 'void f() {\n  if (x) {\n    y();\n  }\n}|', 'a pair that is closed is passed over');
  assert.equal(brace('      if (x) {\n  |'), '      if (x) {\n      }|', 'also further in, if the line it closes is');
  assert.equal(brace('int a;\n    |'), 'int a;\n  }|', 'nothing to close: one step back');
  assert.equal(brace('int a;\n |'), 'int a;\n}|');
});

test('a closing brace anywhere else is typed like any other sign', () => {
  for (const marked of ['  if (x) { y(); |', 'int a;\n|', 'x|', '  auto s = "|";']) {
    const { text, from } = read(marked);
    assert.equal(closeBrace(text, from), null, marked);
  }
});

test('Backspace in the indentation goes back one step', () => {
  assert.equal(back('{\n    |'), '{\n  |');
  assert.equal(back('{\n  |'), '{\n|');
  assert.equal(back('{\n   |'), '{\n  |', 'from in between, to the step before');
  assert.equal(back('{\n    |return 1;'), '{\n  |return 1;');
  assert.equal(back('{\n  |'.replace('  ', ' ')), '{\n|');
});

test('Backspace anywhere else takes one sign', () => {
  for (const marked of ['  int a;  |', 'x|', '{\n|', '\t|', '  a |']) {
    const { text, from } = read(marked);
    assert.equal(stepBack(text, from), 0, marked);
  }
});

test('typing a function body, key by key', () => {
  // What a player types, without ever pressing the space bar for indentation.
  let s = 'consteval int f() {|';
  s = enter(s);
  s = s.replace('|', 'for (int i = 0; i < 3; i++) {|');
  s = enter(s);
  s = s.replace('|', 'if (i) {|');
  s = enter(s);
  s = s.replace('|', 'g(i);|');
  s = enter(s);
  s = brace(s);
  s = enter(s);
  s = brace(s);
  s = enter(s);
  s = s.replace('|', 'return 0;|');
  s = enter(s);
  s = brace(s);
  assert.equal(s, 'consteval int f() {\n  for (int i = 0; i < 3; i++) {\n    if (i) {\n      g(i);\n    }\n  }\n  return 0;\n}|');
});

test('Tab moves the selected lines one step in', () => {
  assert.equal(shift('{\n|a();\nb();|\n}', 1), '{\n|  a();\n  b();|\n}');
  assert.equal(shift('{\na|();\nb(|);\n}', 1), '{\n  a|();\n  b(|);\n}', 'the lines that the selection touches, and it stays on the same signs');
  assert.equal(shift('|a();\nb();\n|c();', 1), '|  a();\n  b();\n|c();', 'a line that the selection only reaches the start of stays');
  assert.equal(shift('|a();\n\nb();|', 1), '|  a();\n\n  b();|', 'an empty line gets no blanks');
  assert.equal(shift('  |if (x) {\n    y();\n  }|', 1), '    |if (x) {\n      y();\n    }|');
});

test('Shift Tab moves the lines one step out', () => {
  assert.equal(shift('{\n|    a();\n    b();|\n}', -1), '{\n|  a();\n  b();|\n}');
  assert.equal(shift('|  a();\nb();\n c();|', -1), '|a();\nb();\nc();|', 'each line as far as it can');
  assert.equal(shift('    a|();', -1), '  a|();', 'without a selection: the line of the caret');
  assert.equal(shift(' |   a();\n    b();\n |   c();', -1), '|  a();\n  b();\n|  c();', 'a selection that began in the blanks that went');
  assert.equal(shift('\ta();|\n|', -1), 'a();|\n|', 'a tab is one step');
  const { text, from, to } = read('|a();\nb();|');
  assert.equal(shiftLines(text, from, to, -1), null, 'nothing to take: nothing happens');
});

test('in and out again gives the same text', () => {
  const code = '{\n|  if (x) {\n    y();\n\n  }|\n}';
  assert.equal(shift(shift(code, 1), -1), code);
});

test('undo goes back step by step, and redo forward again', () => {
  const h = new History('a', 1);
  assert.equal(h.undo(), null, 'nothing was done yet');
  h.record('a\n', 2, 2, false, 0);
  h.record('a\n  }', 5, 5, false, 10);
  assert.deepEqual(h.undo()?.value, 'a\n');
  assert.deepEqual(h.undo()?.value, 'a');
  assert.equal(h.undo(), null, 'not further back than the text at the start');
  assert.equal(h.redo()?.value, 'a\n');
  assert.equal(h.redo()?.value, 'a\n  }');
  assert.equal(h.redo(), null);
});

test('undo puts the selection back too', () => {
  const h = new History('', 0);
  h.record('  a();\n  b();', 0, 14, false, 0);
  h.record('    a();\n    b();', 0, 18, false, 5000);
  const back = h.undo();
  assert.deepEqual([back?.from, back?.to], [0, 14]);
});

test('letters typed in one go are one step of undo', () => {
  const h = new History('', 0);
  let now = 0;
  /** @param {string} word */
  const type = (word) => { for (const c of word) { const v = h.past[h.past.length - 1].value + c; h.record(v, v.length, v.length, c !== ' ', now += 80); } };
  type('return name;');
  assert.equal(h.undo()?.value, 'return ', 'the word goes');
  assert.equal(h.undo()?.value, 'return', 'then the blank');
  assert.equal(h.undo()?.value, '', 'then the word before');
  assert.equal(h.undo(), null);
});

test('a pause, or a caret that was moved, starts a new step', () => {
  const h = new History('', 0);
  h.record('a', 1, 1, true, 0);
  h.record('ab', 2, 2, true, 100);
  h.record('abc', 3, 3, true, 5000);
  assert.equal(h.undo()?.value, 'ab', 'after a pause');
  h.record('xab', 1, 1, true, 5100);
  assert.equal(h.undo()?.value, 'ab', 'typed somewhere else');
  assert.equal(h.undo()?.value, '');
});

test('after an undo, a change is the end of what can be redone', () => {
  const h = new History('', 0);
  h.record('a', 1, 1, false, 0);
  h.record('ab', 2, 2, false, 5000);
  h.undo();
  h.record('ax', 2, 2, false, 9000);
  assert.equal(h.redo(), null);
  assert.equal(h.undo()?.value, 'a');
});

test('the same text again is no step', () => {
  const h = new History('a', 1);
  h.record('a', 0, 0, false, 0);
  assert.equal(h.undo(), null);
});
