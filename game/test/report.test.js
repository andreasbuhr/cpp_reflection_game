// @ts-check
// SPDX-License-Identifier: GPL-3.0-or-later
// Copyright (C) 2026 Andreas Buhr. Part of The Reflection Workshop; see LICENSE.txt.
// "This should compile": the report of a suspected bug of the compiler.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { PASTE_HERE, bugText, issueLink, withoutExcerpts } from '../src/report.js';
import { PROJECTS, sourceFor } from '../src/projects.js';

const FLAGS = ['-quiet', '-nostdinc', '-D_GNU_SOURCE', '-mlittle-endian', '-std=c++26', '-freflection', '-fsyntax-only', '-fdiagnostics-color=never', '-fmessage-length=0'];
/** @param {import('../src/projects.js').Project} p @param {string} code @param {string} output @returns {import('../src/report.js').Bug} */
const bug = (p, code, output) => ({
  title: p.title, id: p.id, source: sourceFor(p, code).source, output,
  game: 'version 0.57 of 2026-12-23', compiler: 'g++ (GCC) 17.0.0 20261221 (experimental)', commit: '3761f9ad102c580c23a25351c3a41393caf166f8', flags: FLAGS,
});
const SAID = "puzzle.cpp: In function 'consteval std::string flag(std::meta::info)':\npuzzle.cpp:9:10: error: 'tru' was not declared in this scope\n";

test('the report holds all that was compiled, and what the compiler said', () => {
  for (const p of PROJECTS) {
    const mine = `${p.start}\n// my own line, with a \`tick\``;
    const b = bug(p, mine, SAID), text = bugText(b);
    assert.ok(text.includes(b.source.trimEnd()), `${p.id}: the whole source, not a sign changed`);
    assert.ok(text.includes(mine), `${p.id}: what the player wrote`);
    assert.ok(text.includes(p.given) && text.includes(p.shown), `${p.id}: what the workshop gives, and the test that is shown`);
    for (const t of p.tests) assert.ok(text.includes(t.code), `${p.id}: the test "${t.name}", which the player cannot see`);
    for (const h of ['<meta>', ...p.includes]) assert.ok(text.includes(`#include ${h}`), `${p.id}: ${h}`);
    assert.ok(text.includes(SAID.trimEnd()), `${p.id}: every line of the compiler`);
    assert.ok(text.includes(p.title) && text.includes(`\`${p.id}\``));
  }
});

test('the report names the compiler exactly, and the game', () => {
  const text = bugText(bug(PROJECTS[0], PROJECTS[0].start, SAID));
  assert.match(text, /^- Compiler: g\+\+ \(GCC\) 17\.0\.0 20261221 \(experimental\), built from GCC commit 3761f9ad102c580c23a25351c3a41393caf166f8$/m);
  assert.match(text, /^- Game: version 0\.57 of 2026-12-23$/m);
  assert.match(text, /^- Flags: `-std=c\+\+26 -freflection -fsyntax-only`$/m, 'the options that decide what compiles, and no others');
  const bare = bugText({ ...bug(PROJECTS[0], '', ''), game: '', compiler: '', commit: '', flags: [] });
  assert.match(bare, /^- Compiler: unknown$/m, 'before the compiler has said which it is');
  assert.doesNotMatch(bare, /Flags:/);
  assert.match(bare, /\(nothing\)/, 'a compiler that printed nothing');
});

test('the report holds nothing about the player or the browser', () => {
  const text = bugText(bug(PROJECTS[0], PROJECTS[0].start, SAID));
  assert.doesNotMatch(text, /Mozilla|Safari|Chrome|Firefox|user.?agent|localStorage|cookie/i);
});

test('code cannot break out of its block', () => {
  const p = PROJECTS[0];
  const text = bugText(bug(p, 'auto s = R"(```cpp\n````)";', '``` said the compiler'));
  // Each block opens and closes with a fence that is longer than every run of ticks inside it.
  assert.ok(text.includes('`````cpp\n#include <meta>'), 'five ticks around a source with four');
  assert.ok(text.includes('````\n``` said the compiler\n````'), 'four ticks around an output with three');
  assert.ok(text.trimEnd().endsWith('`````'));
});

test('the link opens a new issue of the game, with a title and the wish to paste; the code is not in it', () => {
  const p = PROJECTS[2], b = bug(p, `${p.solution}\n// secret words of mine`, SAID);
  // Where the game is on GitHub is said once, by the link "GitHub" of the page.
  const PROJECT = /<a id="report" href="([^"]+)"/.exec(readFileSync(new URL('../index.html', import.meta.url), 'utf8'))?.[1] ?? '';
  assert.equal(PROJECT, 'https://github.com/andreasbuhr/cpp_reflection_game');
  const link = issueLink(b, PROJECT);
  const url = new URL(link);
  assert.equal(`${url.origin}${url.pathname}`, `${PROJECT}/issues/new`);
  assert.equal(issueLink(b, `${PROJECT}/`), link, 'a slash at the end does not matter');
  assert.equal(issueLink(b, `${PROJECT}/issues`), link, 'a page kept from an older version names the issues: the same new issue');
  assert.equal(url.searchParams.get('title'), `This should compile: ${p.title}`);
  assert.equal(url.searchParams.get('body'), `${PASTE_HERE}\n`);
  assert.deepEqual([...url.searchParams.keys()], ['title', 'body']);
  assert.ok(!link.includes('secret') && !link.includes('include'), 'nothing of the source goes into the address');
  assert.ok(link.length < 400, 'short enough for the sign-in page of GitHub, which wraps it into its own address');
});

test('the lines of source that the compiler prints are left out of the report: they are the wrong ones', () => {
  const said = [
    "puzzle.cpp: In instantiation of 'constexpr std::string to_text(const T&) [with T = Wood]':",
    'puzzle.cpp:20:27:   required from here',
    '   20 | template <class T> constexpr std::string to_text(const T& value) {',
    '      |                    ~~~~~~~^~~~~~~~~~~',
    "puzzle.cpp:12:3: error: uncaught exception of type 'std::meta::exception'; 'what()': 'not a complete class type'",
    '   12 | ',
    '      |   ^ ',
    '10001 | struct Empty {};',
    '      |        ^~~~~',
    "  \u2022 the comparison reduces to '(1 == 2)'",
    'puzzle.cpp:10001:32: error: static assertion failed',
  ].join('\n');
  assert.equal(withoutExcerpts(said), [
    "puzzle.cpp: In instantiation of 'constexpr std::string to_text(const T&) [with T = Wood]':",
    'puzzle.cpp:20:27:   required from here',
    "puzzle.cpp:12:3: error: uncaught exception of type 'std::meta::exception'; 'what()': 'not a complete class type'",
    "  \u2022 the comparison reduces to '(1 == 2)'",
    'puzzle.cpp:10001:32: error: static assertion failed',
  ].join('\n'), 'every message stays, with what explains it');
  const text = bugText(bug(PROJECTS[1], PROJECTS[1].start, said));
  assert.ok(!text.includes('~~~~~~~^~') && text.includes('puzzle.cpp:20:27:   required from here'));
  assert.match(text, /lines of source that GCC prints below a message are left out/);
});
