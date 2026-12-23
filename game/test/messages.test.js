// @ts-check
// SPDX-License-Identifier: GPL-3.0-or-later
// What the game says after a compile that failed: the words of the compiler,
// made shorter, and one sentence about what to change. The messages here are
// the compiler's own, copied from what the game's compiler prints;
// game/tools/check-messages.mjs runs the compiler itself over many more.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { tidy, tidyExpr, plain, hintFor, follows, bulletHelps, madeIn } from '../src/explain.js';
import { sides, probes, readProbe, PROBE_BASE } from '../src/probe.js';
import { parse, summarize, compilerWords, withoutAnswer, HINT } from '../src/diagnostics.js';
import { TEMPLATES } from '../src/content.js';
import { buildOrder, sourceFor, visibleCode } from '../src/orders.js';
import { PROJECTS, sourceFor as projectSource, judge, lineCount, TEST_BASE } from '../src/projects.js';

test('a message is made shorter where it is only long', () => {
  assert.equal(tidy("cannot convert 'std::vector<std::meta::info>' to 'std::size_t' {aka 'long unsigned int'} in return"), "cannot convert 'std::vector<std::meta::info>' to 'std::size_t' in return");
  assert.equal(tidy("no match for 'operator==' (operand types are 'Color' and 'std::string_view' {aka 'std::basic_string_view<char>'})"), "no match for 'operator==' (operand types are 'Color' and 'std::string_view')");
  assert.equal(tidy("invalid conversion from 'int (*)(int, int)' to 'int' [-fpermissive]"), "invalid conversion from 'int (*)(int, int)' to 'int'");
  assert.equal(tidy("type/value mismatch at argument 1 in template parameter list for 'template<class _Tp, class _Up> constexpr const bool std::is_same_v<_Tp, _Up>'"), "type/value mismatch at argument 1 in template parameter list for 'std::is_same_v'");
  assert.equal(tidyExpr('out.std::__cxx11::basic_string<char>::back()'), 'out.back()');
});

test('a message is put in plainer words where a common one has them', () => {
  assert.equal(plain("uncaught exception of type 'std::meta::exception'; 'what()': 'not a complete class type'"), 'A tool refused: not a complete class type.');
  assert.equal(plain("'constexpr' evaluation depth exceeds maximum of 128 (use '-fconstexpr-depth=' to increase the maximum)"), 'The compiler gave up: the calls went too deep.');
  // A guess from the names of the C library is left out; a guess with its namespace is a good one.
  assert.equal(plain("'m' was not declared in this scope; did you mean 'tm'?"), "'m' was not declared in this scope.");
  assert.equal(plain("'info' was not declared in this scope; did you mean 'std::meta::info'?"), "'info' was not declared in this scope; did you mean 'std::meta::info'?");
});

test('what to change is said for the mistakes that are made with reflection', () => {
  /** @type {[string, { code?: string, all?: string, notes?: string[] }, RegExp][]} */
  const cases = [
    ["expected primary-expression before '^' token", { code: 'constexpr std::meta::info r = ^int;' }, /two carets/],
    ["expected ',' or ';' before '^^' token", { code: 'constexpr bool ok = ^^int != ^^long && ^^int == ^^int;' }, /reads && as a part of the type: long&&.*\(\^\^long\) &&/],
    ["expected ',' or ';' before '.' token", { code: 'constexpr std::meta::info m = ^^Point.x;', all: 'struct Point { int x; };' }, /joined by :: as in \^\^Point::x/],
    ["expected ',' or ';' before '(' token", { code: 'constexpr std::meta::info r = ^^shop::add(1, 2);' }, /not a call: \^\^shop::add$/],
    ["'^^' cannot be applied to this operand", { code: 'constexpr std::meta::info v = ^^42;' }, /reflect_constant/],
    ["uncaught exception of type 'std::meta::exception'; 'what()': 'reflection with has_identifier false'", {}, /^identifier_of was given something that has no name/],
    ["uncaught exception of type 'std::meta::exception'; 'what()': 'reflection does not represent an enumerable enumeration type'", {}, /^enumerators_of takes the reflection of an enum/],
    ["the value of 'm' is not usable in a constant expression", { code: '    out += p.[:m:];', all: 'for (std::meta::info m : members)\n    out += p.[:m:];' }, /template for \(constexpr auto m : \.\.\.\)/],
    ["the value of 'r' is not usable in a constant expression", { code: '  return [:r:];', all: 'std::meta::info r = ^^limit;\n  return [:r:];' }, /Declare it constexpr.*extract<T>/],
    ["'std::meta::nonstatic_data_members_of(^^Point, key)' is not a constant expression because it refers to a result of 'operator new'", {}, /define_static_array/],
    ["request for member 'name' in 'r', which is of non-class type 'std::meta::info'", {}, /A reflection has no members.*identifier_of\(r\)/],
    ["'const struct Point' has no member named 'm'", { all: 'for (std::meta::info m : x) s += piece.m;' }, /object\.\[:m:\]/],
    ["too few arguments to function 'consteval std::vector<std::meta::info> std::meta::nonstatic_data_members_of(info, access_context)'", {}, /a second argument, the access context/],
    ["'identifer_of' was not declared in this scope", {}, /^Is it identifier_of\?$/],
    ["'data_members_of' was not declared in this scope", {}, /^Is it nonstatic_data_members_of or static_data_members_of\?$/],
    ["'is_complete' was not declared in this scope", {}, /^Is it is_complete_type\?$/],
    ["'current_function' was not declared in this scope", {}, /^It is in the namespace std::meta: std::meta::current_function$/],
    ["'define_static_array' was not declared in this scope", {}, /^It is in the namespace std: std::define_static_array$/],
    ["'r' does not name a type", { all: 'constexpr std::meta::info r = ^^int;' }, /A splice gets from the reflection to what it reflects: \[:r:\]/],
    ["'f' cannot be used as a function", { all: 'constexpr std::meta::info f = ^^add;' }, /Splice it, then call: \[:f:\]\(\.\.\.\)/],
    ["'ns' is not a class, namespace, or enumeration", { all: 'constexpr std::meta::info ns = ^^shop;' }, /\[:ns:\]::/],
    ["expected a reflection of an expression", { notes: ["but 'int' is a type", "add 'typename' to denote a type outside a type-only context"] }, /gives the type int.*typename \[: :\]/],
    ["expected unqualified-id before '[' token", { code: 'constexpr auto v = piece.[m];' }, /opens with \[: and closes with :\]/],
    ["initializer of non-'constexpr' variable 'r' uses a consteval-only value", {}, /must be constexpr.*const and static are not enough/],
    ["consteval-only value outside an immediate function context", {}, /must be consteval/],
    ["cannot convert 'std::meta::info' to 'bool' in return", { code: 'consteval bool is_int(std::meta::info r) { return r = ^^int; }' }, /A single = assigns/],
    ["cannot convert 'int' to 'const std::meta::info' in initialization", {}, /Nothing becomes a reflection by itself/],
    ["no match for 'operator==' (operand types are 'Color' and 'const std::meta::info')", { code: 'if (c == e) return identifier_of(e);' }, /One side is a reflection, the other is a value/],
    ["no matching function for call to 'substitute(std::meta::info, std::meta::info)'", {}, /in braces: substitute\(\^\^Box, \{\^\^int\}\)/],
    ["no matching function for call to 'begin(std::tuple<int, double>&)'", { code: '  for (auto x : std::tuple{1, 2.5}) s += x;' }, /template for goes over this/],
    ["expected ']' before numeric constant", { code: '  [[3]] int width;' }, /An annotation begins with an equals sign/],
    ["expected unqualified-id before '{' token", { code: 'constexpr {' }, /opens with consteval\./],
    ["first 'define_aggregate' argument is a complete class type reflection", {}, /only declared/],
    ["cannot take the reflection of an overload set", {}, /needs one function/],
  ];
  for (const [text, about, says] of cases) assert.match(hintFor(text, about), says, text);
  // No hint where the game knows none: then the words of the compiler stand alone.
  assert.equal(hintFor("expected ';' before '}' token", { code: '  return 1 }' }), '');
  assert.equal(hintFor("'widht' was not declared in this scope", {}), '');
});

test('what only follows from another message is told apart from what says something', () => {
  assert.ok(follows("'constexpr std::string to_text(const T&) [with T = Plank]' called in a constant expression"));
  assert.ok(follows("modification of '<anonymous>' from outside current evaluation is not a constant expression"));
  assert.ok(!follows("'Crate' has not been declared"));
  assert.ok(!bulletHelps('there are 18 candidates'));
  assert.ok(!bulletHelps("  candidate 1: 'operator+(int, int)' (built-in)"));
  assert.ok(bulletHelps("the comparison reduces to '(8 == 2)'"));
  assert.equal(madeIn("puzzle.cpp: In instantiation of 'constexpr std::string to_text(const T&) [with T = Wood; std::string = std::__cxx11::basic_string<char>]':"), 'in to_text with T = Wood');
});

test('a check of the form a == b is asked a second time, to learn what it compared', () => {
  assert.deepEqual(sides('static_assert(label_of(^^Point::x) == "x: int");'), ['label_of(^^Point::x)', '"x: int"']);
  assert.deepEqual(sides('static_assert(f(a == b, "x == y") == g({1, 2}));'), ['f(a == b, "x == y")', 'g({1, 2})']);
  assert.equal(sides('static_assert(a == b && c == d);'), null, 'two questions in one check');
  assert.equal(sides('static_assert(!marked(^^Sensor::height));'), null);
  assert.equal(sides('static_assert(names.size() == 2 && std::string_view(names[1]) == "y");'), null);
  assert.equal(sides('constexpr int v = 1;'), null);
  const p = probes(['struct P {};', 'static_assert(name(^^P) == "P");', 'static_assert(ok(^^P));']);
  assert.equal(p.before[0], '#line 1 "game.h"');
  assert.deepEqual(p.after.slice(1), [`#line ${PROBE_BASE + 1} "puzzle.cpp"`, 'static_assert((name(^^P)) == ("P"), workshop_::told(name(^^P), "P"));']);
  assert.deepEqual(probes(['constexpr int v = 1;']), { before: [], after: [] }, 'nothing to ask: nothing is added');
  assert.deepEqual(readProbe('static assertion failed: text:"Point{x=1, }"'), { left: '"Point{x=1, }"', right: '' });
  assert.deepEqual(readProbe('static assertion failed: info:int(int, int) <> int'), { left: 'int(int, int)', right: 'int' });
  assert.equal(readProbe('static assertion failed'), null);
});

test('an order: the first error that says something, what to change, and nothing that only follows', () => {
  const code = 'struct Point { int x; int y; };\nconstexpr std::string_view name = r.name();\nstatic_assert(name == "x");';
  const out = [
    "puzzle.cpp:5:37: error: request for member 'name' in 'r', which is of non-class type 'const std::meta::info'",
    '    5 | constexpr std::string_view name = r.name();',
    'puzzle.cpp:6:20: error: non-constant condition for static assertion',
    "puzzle.cpp:6:20: error: 'name' was not declared in this scope",
    'puzzle.cpp:9002:20: error: non-constant condition for static assertion',
    '',
  ].join('\n');
  const s = summarize(parse(out, 3), 1, { code, gap: [2, 2] });
  assert.equal(s.line, 2);
  assert.equal(s.headline, "Request for member 'name' in 'r', which is of non-class type 'const std::meta::info'.");
  assert.deepEqual(s.details, [`${HINT}A reflection has no members. What it knows is asked with functions: identifier_of(r), type_of(r), ...`], 'the errors in the lines of the game only follow');
  // The same order, where identifier_of(r) is the answer: the hint says what is wrong, and not what to type.
  assert.deepEqual(summarize(parse(out, 3), 1, { code, gap: [2, 2], answer: 'identifier_of(r)' }).details, [`${HINT}A reflection has no members. What it knows is asked with functions.`]);
  const guess = "puzzle.cpp:5:10: error: 'is_public' was not declared in this scope; did you mean 'std::meta::is_public'?\n";
  const guessed = summarize(parse(guess, 3), 1, { code, gap: [2, 2], answer: 'std::meta::is_public' });
  assert.equal(guessed.headline, "'is_public' was not declared in this scope.", 'the guess of the compiler is the answer: it is left out');
  assert.deepEqual(guessed.details, [`${HINT}It is in the namespace std::meta.`]);
});

test('an order: no hint gives the answer away', () => {
  const splice = 'r holds a reflection, and a type is wanted here. A splice gets from the reflection to what it reflects: [:r:]';
  assert.equal(withoutAnswer(splice, '[:r:]'), 'r holds a reflection, and a type is wanted here. A splice gets from the reflection to what it reflects.');
  assert.equal(withoutAnswer(splice, '[:other:]'), splice, 'another answer: the example stays');
  assert.equal(withoutAnswer('^^ takes a name, and the parts of a name are joined by :: as in ^^Point::x. A dot belongs to an object.', '^^Point::x'), '^^ takes a name, and the parts of a name are joined by ::. A dot belongs to an object.');
  // The tool is the answer, and stands in the middle of a sentence: that sentence goes.
  assert.equal(withoutAnswer('A std::vector lives only while the compiler computes. std::define_static_array(...) makes of it an array that can do both.', 'std::define_static_array'), 'A std::vector lives only while the compiler computes.');
  assert.equal(withoutAnswer('Is it identifier_of?', 'identifier_of'), '', 'nothing is left: then there is no hint');
  assert.equal(withoutAnswer('The reflection operator is two carets: ^^', '^^'), 'The reflection operator is two carets: ^^', 'an answer of two letters is not looked for');
});

test('an order: a check that does not hold says what it compared, unless the player wrote that check', () => {
  const o = buildOrder('identifier-of', TEMPLATES['identifier-of'], 0, 0);
  const typed = 'identifier_of(^^r)';
  const { source, hidden, gapLine, gapLines } = sourceFor(o, typed);
  const check = visibleCode(o, typed).split('\n').findIndex((l) => l.startsWith('static_assert(')) + 1;
  assert.ok(check > gapLine, 'the check stands below the gap');
  assert.match(source, new RegExp(`#line ${PROBE_BASE + check - 1} "puzzle.cpp"\\nstatic_assert\\(`));
  const out = [
    `puzzle.cpp:${hidden + check}:29: error: static assertion failed`,
    `puzzle.cpp:${PROBE_BASE + check - 1}:20: error: static assertion failed: text:"r"`,
    '',
  ].join('\n');
  const about = { code: visibleCode(o, typed), gap: /** @type {[number, number]} */ ([gapLine, gapLine + gapLines - 1]) };
  const s = summarize(parse(out, hidden), 1, about);
  assert.equal(s.headline, 'It compiles, but this check does not hold. The left side is "r".');
  assert.equal(s.line, check);
  // The numbers that the compiler itself gives are told the same way.
  const numbers = `puzzle.cpp:${hidden + check}:29: error: static assertion failed\n  \u2022 the comparison reduces to '(8 == 2)'\n`;
  assert.equal(summarize(parse(numbers, hidden), 1, about).headline, 'It compiles, but this check does not hold. The left side is 8, the right side is 2.');
  // Where the gap is in the check, the value is what the order asks for: nothing is told, and nothing is asked a second time.
  const predict = buildOrder('keys', TEMPLATES.keys, 0, 0);
  const wrong = sourceFor(predict, '3');
  assert.ok(!wrong.source.includes('workshop_'), 'no second copy of the check that the player completes');
  const told = `puzzle.cpp:${wrong.hidden + wrong.gapLine}:29: error: static assertion failed\n  \u2022 the comparison reduces to '(1 == 3)'\n`;
  assert.equal(summarize(parse(told, wrong.hidden), 1, { code: visibleCode(predict, '3'), gap: [wrong.gapLine, wrong.gapLine] }).headline, 'It compiles, but this check does not hold.');
});

test('an order: braces that are never closed are reported, though the end of the text is far below', () => {
  const out = `puzzle.cpp:${PROBE_BASE + 4}:60: error: expected '}' at end of input\npuzzle.cpp:3:30: note: to match this '{'\n`;
  const s = summarize(parse(out, 2), 1, { code: 'consteval int f() {\n  return 1;', gap: [1, 2] });
  assert.equal(s.headline, "Expected '}' at end of input.");
  assert.equal(s.line, null);
});

test('the compiler\'s own words: all of them, with the line numbers of the code as it is seen', () => {
  const out = [
    "puzzle.cpp: In function 'constexpr double sum(const Point&)':",
    "puzzle.cpp:9:7: error: invalid operands of types 'double' and 'std::meta::info' to binary 'operator+'",
    '    9 |     s += m;',
    '      |     ~~^~~~',
    '/opt/gcc-trunk/include/c++/17.0.0/meta:120:3: note: declared here',
    'puzzle.cpp: At global scope:',
    'puzzle.cpp:12:32: error: static assertion failed',
    "  \u2022 the comparison reduces to '(0.0 == 7.0e+0)'",
    `puzzle.cpp:${PROBE_BASE + 9}:20: error: static assertion failed: text:"x"`,
    "  \u2022 the comparison reduces to '(1 == 2)'",
    '',
  ].join('\n');
  assert.deepEqual(compilerWords(out, 2).split('\n'), [
    "In function 'constexpr double sum(const Point&)':",
    "line 7:7: error: invalid operands of types 'double' and 'std::meta::info' to binary 'operator+'",
    '<meta>:120: note: declared here',
    'At global scope:',
    'line 10:32: error: static assertion failed',
    "  \u2022 the comparison reduces to '(0.0 == 7.0e+0)'",
  ]);
  // In a project: what the compiler said at a test that is not shown is left out, and that is said.
  const hiddenTest = `puzzle.cpp:12:3: error: 'tru' was not declared in this scope\npuzzle.cpp:${TEST_BASE + 2}:20: error: static assertion failed\n  \u2022 the comparison reduces to '("a" == "secret")'\n`;
  const words = compilerWords(hiddenTest, 0, TEST_BASE);
  assert.ok(!words.includes('secret'));
  assert.deepEqual(words.split('\n'), ["line 12:3: error: 'tru' was not declared in this scope", '(Left out: what the compiler said at the tests that are not shown.)']);
});

test('a project: the test that can be seen says what the code gave', () => {
  const p = PROJECTS[1];
  const { source } = projectSource(p, p.start);
  const shownAt = lineCount(p.given) + lineCount(p.start) + 1;
  const lines = p.shown.split('\n');
  const n = lines.findIndex((l) => sides(l));
  assert.ok(n >= 0, 'the test that can be seen compares with ==');
  assert.match(source, new RegExp(`#line ${PROBE_BASE + n} "puzzle.cpp"\\nstatic_assert\\(`));
  assert.ok(source.indexOf('#line 1 "game.h"') < source.indexOf('#line 1 "puzzle.cpp"'), 'the helper stands before the code, where the code cannot break it');
  const out = [
    `puzzle.cpp:${shownAt + n}:48: error: static assertion failed`,
    `puzzle.cpp:${PROBE_BASE + n}:48: error: static assertion failed: text:"Plank{length=2, }"`,
    '',
  ].join('\n');
  const j = judge(p, p.start, out, 1);
  assert.equal(j.broken, null);
  assert.deepEqual(j.tests[0].notes, [`line ${shownAt + n}: This check does not hold. Your code gave "Plank{length=2, }".`]);
  assert.ok(j.tests.slice(1).every((t) => t.ok), 'what the second copy says is no failure of its own');
});
