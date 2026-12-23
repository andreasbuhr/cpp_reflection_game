// @ts-check
// SPDX-License-Identifier: GPL-3.0-or-later
// Copyright (C) 2026 Andreas Buhr. Part of The Reflection Workshop; see LICENSE.txt.
// The project room: what the projects are, how the compiler's answer is read,
// and where things stand. That the sample solutions pass and the flawed ones
// fail is checked with the real compiler by `npm run projects`.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { PROJECTS, PROJECT, PROJECT_EVERY, isOpen, stateOf, sourceFor, lineCount, judge, madeFor, TEST_BASE, TEST_STEP, SHOWN } from '../src/projects.js';
import { ROOM_W, ROOM_MIN, ROOM_MAX, ROOM_START, DOORWAY, STANDS, standAt, drawRoom, drawRoomWall } from '../src/room.js';
import { PLACES, PASSAGE_X, MIN_X, W } from '../src/world.js';
import { PLAYABLE } from '../src/content.js';

const first = PROJECTS[0];
/** A line of the compiler about puzzle.cpp. @param {number} line @param {string} text */
const error = (line, text) => `puzzle.cpp:${line}:3: error: ${text}`;

test('there are six projects, one more for every ten tools', () => {
  assert.equal(PROJECTS.length, 6);
  assert.deepEqual(PROJECTS.map((p) => p.after), [10, 20, 30, 40, 50, 60]);
  assert.equal(PROJECT_EVERY, 10);
  assert.equal(new Set(PROJECTS.map((p) => p.id)).size, 6);
  assert.ok(PLAYABLE.length >= 60, 'the workshop has the tools that open the last project');
  for (const p of PROJECTS) assert.equal(PROJECT.get(p.id), p);
});

test('every project is a function to write, a test to see and tests that are not shown', () => {
  for (const p of PROJECTS) {
    assert.ok(p.title && p.short && p.job && p.task.length >= 2, p.id);
    assert.ok(p.short.length <= 16, `${p.id}: the name fits on its sign`);
    assert.match(p.shown, /static_assert/, `${p.id}: the test that can be seen`);
    assert.ok(p.tests.length >= 5, `${p.id}: tests that are not shown`);
    assert.equal(new Set(p.tests.map((t) => t.name)).size, p.tests.length, `${p.id}: every test has its own name`);
    for (const t of p.tests) {
      assert.match(t.code, /static_assert/, `${p.id}: ${t.name}`);
      assert.ok(lineCount(t.code) < TEST_STEP, `${p.id}: ${t.name} keeps to its lines`);
    }
    // "20 lines of code or so, or less"
    const lines = lineCount(p.solution);
    assert.ok(lines >= 5 && lines <= 20, `${p.id}: the sample solution has ${lines} lines`);
    assert.notEqual(p.start, p.solution);
    assert.ok(!/\n$/.test(p.start) && !/\n$/.test(p.given) && !/\n$/.test(p.solution), `${p.id}: no text ends with an empty line`);
    for (const u of p.uses) assert.ok(p.solution.includes(u), `${p.id}: the sample solution uses ${u}`);
  }
});

test('no project can be written without reflection', () => {
  // The function to write takes a reflection, or is a template over any class or namespace:
  // then there is no way to it that goes around the tools.
  for (const p of PROJECTS) {
    assert.match(p.start, /std::meta::info|template\s*</, `${p.id}: the function works on what it is given, whatever that is`);
    assert.match(p.solution, /\^\^|_of\(/, `${p.id}: the sample solution reflects`);
  }
  // The first project: its tests give it members of classes that it has never seen.
  assert.match(first.start, /^consteval std::string flag\(std::meta::info member\)/);
  assert.ok(first.tests.filter((t) => /namespace t\d/.test(t.code)).length >= 4);
});

test('a project opens with enough tools, and what is finished stays finished', () => {
  for (const p of PROJECTS) {
    assert.equal(isOpen(p, p.after - 1), false);
    assert.equal(isOpen(p, p.after), true);
    assert.equal(stateOf(p, p.after - 1, undefined), 'locked');
    assert.equal(stateOf(p, p.after, undefined), 'new');
    assert.equal(stateOf(p, p.after, { code: p.start, done: null }), 'new', 'opened and left as it was');
    assert.equal(stateOf(p, 76, { code: p.start + '\n', done: null }), 'begun');
    assert.equal(stateOf(p, 76, { code: '', done: null }), 'begun', 'emptied counts as begun');
    assert.equal(stateOf(p, 76, { code: 'anything', done: 1 }), 'done');
    assert.equal(stateOf(p, 0, { code: 'anything', done: 1 }), 'done', 'even if the tools were given up');
  }
});

test('the source text gives every part its own line numbers', () => {
  for (const p of PROJECTS) {
    const code = `${p.start}\n// one more line\n`;
    const { source, given, lines } = sourceFor(p, code);
    assert.equal(given, lineCount(p.given));
    assert.equal(lines, p.start.split('\n').length + 2, 'an empty last line counts, as in the editor');
    const text = source.split('\n');
    assert.equal(text[0], '#include <meta>');
    // What comes after a #line directive has the line it names.
    /** @type {Record<string, number>} */
    const at = {};
    let line = 0, file = '';
    for (const l of text) {
      const m = /^#line (\d+) "(.*)"$/.exec(l);
      if (m) { line = Number(m[1]); file = m[2]; continue; }
      if (file === 'puzzle.cpp' && !(l in at)) at[l] = line;
      line++;
    }
    assert.equal(at[p.given.split('\n')[0]], 1, `${p.id}: the given code starts at line 1`);
    assert.equal(at[p.start.split('\n')[0]], given + 1, `${p.id}: the player's code follows`);
    assert.equal(at[p.shown.split('\n')[0]], given + lines + 1, `${p.id}: then the test that can be seen`);
    p.tests.forEach((t, i) => assert.ok(source.includes(`#line ${TEST_BASE + i * TEST_STEP} "puzzle.cpp"\n${t.code}`), `${p.id}: ${t.name}`));
    if (p.behind) assert.ok(source.includes(`#line 1 "workshop.h"\n${p.behind}`));
    assert.ok(source.indexOf(p.given) < source.indexOf(code) && source.indexOf(code) < source.indexOf(p.shown));
  }
});

test('no message of the compiler: every test holds', () => {
  for (const p of PROJECTS) {
    const j = judge(p, p.solution, '', 0);
    assert.equal(j.passed, true, p.id);
    assert.equal(j.broken, null);
    assert.equal(j.tests.length, p.tests.length + 1);
    assert.deepEqual(j.tests[0], { name: SHOWN, shown: true, ok: true, notes: [] });
    assert.deepEqual(j.tests.slice(1).map((t) => t.name), p.tests.map((t) => t.name));
    assert.ok(j.tests.every((t) => t.ok));
  }
});

test('a test that fails is named; of one that is not shown, nothing more is told', () => {
  const p = first, given = lineCount(p.given), lines = lineCount(p.start), shown = given + lines + 1;
  const out = [
    'puzzle.cpp: At global scope:',
    error(shown, 'static assertion failed'),
    "  \u2022 the comparison reduces to '(\"--\" == \"--max-retries\")'",
    error(TEST_BASE + 2 * TEST_STEP, 'static assertion failed'),
    "  \u2022 the comparison reduces to '(\"--\" == \"--utf8-mode\")'",
    error(TEST_BASE + 5 * TEST_STEP + 1, 'static assertion failed'),
  ].join('\n');
  const j = judge(p, p.start, out, 1);
  assert.equal(j.passed, false);
  assert.equal(j.broken, null, 'the code itself compiles');
  assert.deepEqual(j.tests.map((t) => t.ok), [false, true, true, false, true, true, false]);
  assert.deepEqual(j.tests[0].notes, [`line ${shown}: This check does not hold. The comparison reduces to '("--" == "--max-retries")'.`]);
  assert.deepEqual(j.tests[3].notes, [], 'what a hidden test compares is not given away');
  assert.deepEqual(j.tests[6].notes, []);
  assert.equal(j.tests[3].name, p.tests[2].name);
});

test('code that does not compile by itself is reported with its line, not as failed tests', () => {
  const p = first, given = lineCount(p.given);
  const out = [
    "puzzle.cpp: In function 'consteval std::string flag(std::meta::info)':",
    error(given + 2, "'tru' was not declared in this scope"),
    error(given + 3, "expected ';' before '}' token"),
  ].join('\n');
  const j = judge(p, p.start, out, 1);
  assert.equal(j.passed, false);
  assert.ok(j.broken);
  assert.equal(j.broken?.line, given + 2);
  assert.equal(j.broken?.headline, "'tru' was not declared in this scope.");
  assert.equal(j.broken?.details.length, 1);
  // A brace that is never closed is found at the end of everything, among the tests: it is still the code's fault.
  const open = judge(p, 'consteval std::string flag(std::meta::info member) {', error(TEST_BASE + 5 * TEST_STEP + 3, "expected '}' at end of input"), 1);
  assert.ok(open.broken, 'an unclosed brace is not a failed test');
  assert.equal(open.broken?.line, null);
  // The compiler stops and says nothing that can be read.
  const mute = judge(p, p.start, 'cc1plus: out of memory', 1);
  assert.equal(mute.passed, false);
  assert.ok(mute.broken);
});

test('an error inside the code that a hidden test brought about is told with its line', () => {
  const p = first, given = lineCount(p.given), at = TEST_BASE + TEST_STEP;
  const out = [
    error(at, 'non-constant condition for static assertion'),
    `puzzle.cpp:${at}:27:   in 'constexpr' expansion of 'flag(^^t2::Job::max_retry_count)'`,
    error(given + 2, "uncaught exception of type 'std::meta::exception'; 'what()': 'reflection does not have an identifier'"),
  ].join('\n');
  const j = judge(p, p.start, out, 1);
  assert.equal(j.broken, null);
  assert.equal(j.tests[2].ok, false);
  assert.deepEqual(j.tests[2].notes, [`line ${given + 2}: A tool refused: reflection does not have an identifier.`]);
  assert.equal(j.tests.filter((t) => !t.ok).length, 1);
});

test('a solution that goes around the task does not pass', () => {
  const p = first;
  assert.deepEqual(p.uses, ['identifier_of']);
  const typed = 'consteval std::string flag(std::meta::info member) { return "--max-retries"; }';
  const j = judge(p, typed, '', 0);
  assert.equal(j.passed, false);
  assert.deepEqual(j.missing, ['identifier_of']);
  assert.ok(j.tests.every((t) => t.ok), 'the tests themselves hold');
  assert.deepEqual(judge(p, 'identifier_of ( member )', '', 0).missing, [], 'spaces do not matter');
});

test('the room: six stands, a doorway to the right of them, and no tool on the wall', () => {
  assert.equal(ROOM_W, W, 'on a desktop the room is seen whole');
  assert.equal(STANDS.length, 6);
  assert.deepEqual(STANDS.map((s) => s.id), PROJECTS.map((p) => p.id));
  STANDS.forEach((s, i) => {
    assert.ok(s.x - 64 >= ROOM_MIN && s.x + 64 <= ROOM_MAX, `${s.id} stands in the room`);
    if (i) assert.ok(s.x - STANDS[i - 1].x >= 2 * 56 + 20, 'between two stands Theo stands at neither');
    assert.equal(standAt(s.x)?.id, s.id);
    assert.equal(standAt(s.x + 55)?.id, s.id);
  });
  const last = STANDS[5].x;
  assert.ok(DOORWAY >= last + 56, 'the doorway begins where the last stand ends');
  assert.ok(ROOM_START < DOORWAY && ROOM_START > last, 'Theo comes in and stands between the last stand and the doorway');
  assert.equal(standAt(ROOM_START), null);
  assert.equal(standAt(ROOM_MAX), null);

  /** @type {Record<string, 'locked' | 'new' | 'begun' | 'done'>} */
  const states = { [PROJECTS[0].id]: 'done', [PROJECTS[1].id]: 'begun', [PROJECTS[2].id]: 'new' };
  const svg = drawRoom({ states });
  for (const p of PROJECTS) assert.ok(svg.includes(`data-stand="${p.id}" data-state="${states[p.id] ?? 'locked'}"`), p.id);
  for (const p of PROJECTS.slice(0, 3)) assert.ok(svg.includes(`>${p.short}<`), `${p.id} has its name on the sign`);
  for (const p of PROJECTS.slice(3)) {
    assert.ok(svg.includes(`>after ${p.after} tools<`), `${p.id} says when it opens`);
    assert.ok(!svg.includes(`>${p.short}<`), `${p.id} is under its dust sheet`);
  }
  assert.ok(svg.includes('data-go="shop"'), 'the way back can be tapped');
  assert.equal(drawRoom({ states }), svg, 'the room is drawn the same way every time');
  const wall = drawRoomWall();
  assert.ok(!/class="hang|data-tool/.test(wall + svg), 'no tools hang here');
  assert.doesNotMatch(wall + svg, /NaN|undefined/);
});

test('the workshop has the passage to the left of the counter', () => {
  const counter = PLACES[0];
  assert.equal(counter.id, 'counter');
  assert.ok(PASSAGE_X + 60 <= counter.x - 56, 'in the passage Theo is not at the counter');
  assert.ok(MIN_X < PASSAGE_X + 60, 'and he can stand in it');
  assert.ok(PASSAGE_X - 53 >= 0, 'its sign is inside the workshop');
});

test('a message about the player\'s template says which type it was being made for', () => {
  assert.equal(madeFor("puzzle.cpp: In instantiation of 'constexpr std::string to_text(const T&) [with T = Wood; std::string = std::__cxx11::basic_string<char>]':"), 'This was in to_text with T = Wood.');
  assert.equal(madeFor("puzzle.cpp: In instantiation of 'constexpr auto pair(const A&, const B&) [with A = int; B = Wood]':"), 'This was in pair with A = int, B = Wood.');
  assert.equal(madeFor("puzzle.cpp: In substitution of 'template<class T> constexpr std::string save(const T&) [with T = Plank]':"), 'This was in save with T = Plank.');
  assert.equal(madeFor("puzzle.cpp: In instantiation of 'struct Box<T> [with T = Wood]':"), 'This was in Box with T = Wood.');
  assert.equal(madeFor("puzzle.cpp: In function 'consteval std::string flag(std::meta::info)':"), '', 'no template: nothing to say');
  assert.equal(madeFor("puzzle.cpp: In instantiation of 'std::string f() [with std::string = std::__cxx11::basic_string<char>]':"), '', 'only what a name of the library stands for');
  assert.equal(madeFor('puzzle.cpp: At global scope:'), '');
});

test('the first report of a "bug of the compiler": a template that is given an enum', () => {
  // github.com/andreasbuhr/cpp_reflection_game issue 1. to_text asks for the data members of whatever it is
  // given; Plank has a member of the enum Wood, and an enum has no data members to ask for. The game said
  // "Line 14: A tool refused: not a complete class type." and nothing else: not which type, and no tests.
  const p = PROJECTS[1];
  assert.equal(p.id, 'log-book');
  const code = Array.from({ length: 20 }, (_, i) => `// line ${9 + i}`).join('\n');
  const refused = "error: uncaught exception of type 'std::meta::exception'; 'what()': 'not a complete class type'";
  const out = [
    "puzzle.cpp: In instantiation of 'constexpr std::string to_text(const T&) [with T = Wood; std::string = std::__cxx11::basic_string<char>]':",
    'puzzle.cpp:20:27:   required from here',
    "puzzle.cpp:29:22:   in 'constexpr' expansion of 'to_text<Plank>(Plank{2, 1, Wood::pine})'",
    `puzzle.cpp:12:3: ${refused}`,
    "puzzle.cpp:29:22:   in 'constexpr' expansion of 'to_text<Plank>(Plank{2, 1, Wood::pine})'",
    `puzzle.cpp:14:5: ${refused}`,
    'puzzle.cpp:29:48: error: non-constant condition for static assertion',
    'puzzle.cpp:10001:32: error: static assertion failed',
    'puzzle.cpp:13002:67: error: non-constant condition for static assertion',
    'puzzle.cpp:14000:34: error: non-constant condition for static assertion',
    'puzzle.cpp:14001:36: error: non-constant condition for static assertion',
    "puzzle.cpp: In instantiation of 'constexpr std::string to_text(const T&) [with T = Grade; std::string = std::__cxx11::basic_string<char>]':",
    'puzzle.cpp:15001:22:   required from here',
    `puzzle.cpp:12:3: ${refused}`,
    `puzzle.cpp:14:5: ${refused}`,
    'puzzle.cpp:15001:36: error: non-constant condition for static assertion',
    'puzzle.cpp:15002:38: error: non-constant condition for static assertion',
    'puzzle.cpp:16000:32: error: non-constant condition for static assertion',
    '',
  ].join('\n');
  const j = judge(p, code, out, 1);
  assert.equal(j.broken, null, 'it compiles as far as the code alone goes: the tests say what is wrong');
  assert.deepEqual(j.tests.map((t) => t.ok), [false, false, true, true, false, false, false, false]);
  // Under the first message: what to change, said once.
  assert.equal(j.tests[0].notes.length, 3);
  assert.equal(j.tests[0].notes[0], 'line 12: A tool refused: not a complete class type. This was in to_text with T = Wood.');
  assert.match(j.tests[0].notes[1], /^\u2192 nonstatic_data_members_of, static_data_members_of and bases_of take the reflection of a class\..* an enum/);
  assert.equal(j.tests[0].notes[2], 'line 14: A tool refused: not a complete class type. This was in to_text with T = Wood.');
  // The second error of the block is not introduced by "required from here" again: it belongs to the same test.
  // And what was said under a test before is not said again in full.
  assert.deepEqual(j.tests[6].notes, ['The same as above, in to_text with T = Grade.']);
  assert.deepEqual(j.tests[1].notes, [], 'of a test that is not shown, nothing but that it does not hold');
});
