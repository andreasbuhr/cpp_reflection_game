// SPDX-License-Identifier: GPL-3.0-or-later
// Copyright (C) 2026 Andreas Buhr. Part of The Reflection Workshop; see LICENSE.txt.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { TEMPLATES, LESSONS, PLAYABLE, ORDER, SKILL } from '../src/content.js';
import { allOrders, pickOrder, sourceFor, visibleCode, buildOrder, detourNotes, DETOURS } from '../src/orders.js';
import { parse, summarize } from '../src/diagnostics.js';
import { highlight, tokenize } from '../src/highlight.js';

test('all 76 skills can be played, in the teaching order, and none needs a skill that cannot', () => {
  assert.equal(PLAYABLE.length, 76);
  assert.deepEqual(PLAYABLE.map((s) => s.id), ORDER.map((s) => s.id));
  assert.deepEqual(PLAYABLE.map((s) => s.id), ORDER.filter((s) => PLAYABLE.includes(s)).map((s) => s.id));
  const playable = new Set(PLAYABLE.map((s) => s.id));
  for (const s of PLAYABLE) for (const n of s.needs) assert.ok(playable.has(n), `${s.id} needs ${n}`);
  for (const id of Object.keys(TEMPLATES)) assert.ok(SKILL.has(id) && LESSONS[id], id);
});

test('every skill has several orders, each with hints and a gap that differs from its answer', () => {
  for (const s of PLAYABLE) {
    const orders = allOrders(s.id, TEMPLATES[s.id]);
    assert.ok(TEMPLATES[s.id].length >= 3, `${s.id}: at least three kinds of order`);
    assert.ok(orders.length >= 9, `${s.id}: ${orders.length} orders`);
    for (const o of orders) {
      assert.equal(o.hints.length, o.form === 'predict' ? 1 : 2, `${s.id} ${o.key}: a nudge, and the tool unless that is the answer`);
      assert.notEqual(o.start, o.answer, `${s.id} ${o.key}`);
      assert.ok(o.ask.length > 10 && o.ask.length < 140, `${s.id} ${o.key}: ${o.ask}`);
      if (o.form === 'fix') assert.ok(o.start !== '' && o.pre === '' && o.post === '', `${s.id} ${o.key}`);
    }
    assert.equal(new Set(orders.map((o) => visibleCode(o, o.answer) + o.ask)).size, orders.length, `${s.id}: no order twice`);
  }
});

test('orders rotate through the templates and do not repeat the last variation', () => {
  const t = TEMPLATES['reflect-type'];
  const a = pickOrder('reflect-type', t, 0, undefined, () => 0);
  assert.equal(a.key, '0:0');
  assert.equal(pickOrder('reflect-type', t, 3, '0:0', () => 0).key, '0:1');
  assert.equal(pickOrder('reflect-type', t, 1, undefined, () => 0.99).key, `1:${t[1].vary.length - 1}`);
});

test('the source for the compiler: hidden includes, then exactly what the player sees', () => {
  const o = buildOrder('splice-member', TEMPLATES['splice-member'], 0, 0);
  const { source, hidden, gapLine } = sourceFor(o, 'piece.[:m:]');
  const lines = source.split('\n');
  const seen = visibleCode(o, 'piece.[:m:]').split('\n');
  assert.equal(lines[0], '#include <meta>');
  assert.deepEqual(lines.slice(hidden, hidden + seen.length), seen);
  assert.equal(lines[hidden + gapLine - 1], 'constexpr auto v = piece.[:m:];');
  // Before the code the game's helper may stand, under a name of its own; the line after it is numbered as it is in this text.
  const directive = lines.slice(0, hidden).findLast((l) => l.startsWith('#line'));
  if (directive) assert.equal(directive, `#line ${hidden + 1} "puzzle.cpp"`);
  // After the code: nothing but checks that are asked once more, from a line number far away.
  const rest = lines.slice(hidden + seen.length).filter(Boolean);
  for (const l of rest) assert.match(l, /^(?:\/\/ |#line 9\d\d\d "puzzle\.cpp"$|static_assert\()/);
});

test('compiler output is reduced to one sentence and a line in the visible code', () => {
  const out = [
    'puzzle.cpp: In function \'int f()\':',
    'puzzle.cpp:4:20: error: expected primary-expression before \';\' token',
    '    4 | constexpr auto v = ;',
    'puzzle.cpp:5:17: error: static assertion failed',
    '/opt/gcc-trunk/include/c++/17.0.0/meta:10:1: note: declared here',
  ].join('\n');
  const list = parse(out, 2);
  assert.equal(list.length, 3);
  assert.deepEqual([list[0].line, list[0].inVisible, list[2].inVisible], [2, true, false]);
  const s = summarize(list, 1);
  assert.equal(s.headline, "Expected primary-expression before ';' token.");
  assert.equal(s.line, 2);
  assert.equal(summarize(parse('puzzle.cpp:3:15: error: static assertion failed\n', 1), 1).headline, 'It compiles, but this check does not hold.');
  assert.match(summarize(parse("puzzle.cpp:3:15: error: uncaught exception of type 'std::meta::exception'; 'what()': 'reflection with has_identifier false'\n", 1), 1).headline, /A tool refused: reflection with has_identifier false/);
  assert.equal(summarize([], 0).headline, 'It compiles.');
});

test('highlighting changes no text, and marks the reflection operators', () => {
  const src = 'constexpr auto r = ^^int; // a <bubble>\nauto v = p.[:m:] + "s" + 42;\n#include <meta>';
  assert.equal(tokenize(src).map((t) => t.text).join(''), src);
  const html = highlight(src);
  assert.match(html, /<span class="t-refl">\^\^<\/span>/);
  assert.match(html, /<span class="t-refl">\[:<\/span>m<span class="t-refl">:\]<\/span>/);
  assert.match(html, /<span class="t-kw">constexpr<\/span>/);
  assert.match(html, /<span class="t-com">\/\/ a &lt;bubble&gt;<\/span>/);
  assert.equal(html.replace(/<[^>]+>/g, '').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&'), src);
});

test('an answer that takes a detour is told why the shorter way would have done, except where the detour is the way', () => {
  const find = (/** @type {string} */ skill, /** @type {(o: any) => boolean} */ which) => {
    const o = allOrders(skill, TEMPLATES[skill]).find(which);
    assert.ok(o, `${skill}: no such order`);
    return o;
  };
  // "Enumerator to name": the name is handed back. Carrying it out first compiles and counts, but is not needed.
  const name = find('enum-to-name', (o) => o.answer === 'identifier_of(e)');
  assert.deepEqual(detourNotes(name, 'identifier_of(e)'), []);
  for (const typed of ['std::define_static_string(identifier_of(e))', 'define_static_string( identifier_of(e) )', 'std::string_view(std::define_static_string(std::meta::identifier_of(e)))']) {
    const notes = detourNotes(name, typed);
    assert.equal(notes.length, 1, typed);
    assert.match(notes[0], /^std::define_static_string is not needed here\. .*already stays/);
  }
  // A text that was built does need it: nothing is said.
  assert.deepEqual(detourNotes(name, 'std::define_static_string(std::string(identifier_of(e)) + "!")'), []);
  // In the table of names the same words are the way the order teaches: nothing is said there.
  const table = allOrders('names-table', TEMPLATES['names-table']).filter((o) => (o.answer + o.before + o.pre + o.post + o.after).replace(/\s+/g, '').includes('define_static_string(identifier_of('));
  assert.ok(table.length > 0, 'the table of names carries each name out');
  for (const o of table) assert.deepEqual(detourNotes(o, 'std::define_static_string(identifier_of(m))'), [], o.key);
  // Every note is short enough to be read after the verdict, and names what is not needed.
  for (const d of DETOURS) { assert.ok(d.say.length < 260, d.has); assert.match(d.say, /not needed here/); assert.doesNotMatch(d.has, /\s/); }
});
