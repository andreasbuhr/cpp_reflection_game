// @ts-check
// SPDX-License-Identifier: GPL-3.0-or-later
// Copyright (C) 2026 Andreas Buhr. Part of The Reflection Workshop; see LICENSE.txt.
// "This should compile": the report of a suspected bug of the compiler, for
// a new issue on GitHub. The game sends nothing by itself. The player
// presses the button; the game copies the report and opens the page for a
// new issue on github.com, with a title and one line that says "paste here".
// The report reaches GitHub only when the player pastes it there.
//
// The report is not put into the address of that page, although GitHub can
// take the text of an issue from there: it answers "414 URI Too Long" a
// little above 8000 signs, and fails earlier for somebody who is not signed
// in, because the address is then wrapped into the address of the sign-in
// page. Four of the six projects are longer than that (measured 2026-12-23).
//
// The report holds everything that is needed to see the same thing again:
// the whole text that was compiled, with the tests that the player cannot
// see, what the compiler said, and which compiler it was. It holds nothing
// about the player or the browser.

/** The text of the new issue, which the player replaces by the report. */
export const PASTE_HERE = 'Please paste the report here, in place of this line: the game has copied it.';

/**
 * @typedef {{
 *   title: string, id: string, source: string, output: string,
 *   game: string, compiler: string, commit: string, flags: string[] }} Bug
 * title, id: of the project; source: all that was compiled; output: what the
 * compiler printed; game: the version line of the game; compiler, commit,
 * flags: of the compiler, as the file delivered with it says.
 */

/** A fence that the text inside cannot close. @param {string} text */
const fence = (text) => '`'.repeat(Math.max(3, ...[...text.matchAll(/`+/g)].map((m) => m[0].length + 1)));
/** @param {string} text @param {string} [lang] */
const block = (text, lang = '') => { const f = fence(text); return `${f}${lang}\n${text.replace(/\n+$/, '')}\n${f}`; };

/**
 * What the compiler printed, without the lines of source that it shows below
 * a message, and the marks below those. The game numbers the lines of a
 * project with #line, and GCC then prints other lines than the ones it means:
 * it counts in the file as it is, not as #line says. The messages and their
 * line numbers are right; the excerpts would mislead (seen in the first
 * report, 2026-12-23).
 * @param {string} output
 */
export const withoutExcerpts = (output) => output.split('\n').filter((line) => !/^ *\d* \|/.test(line)).join('\n');

/**
 * The report: the text of the issue.
 * @param {Bug} bug
 * @returns {string}
 */
export function bugText(bug) {
  const flags = bug.flags.filter((f) => /^-(std=|f(?!diagnostics|message))/.test(f));
  return [
    '**This should compile.** A report from the project room: I think this is a bug of the compiler.',
    '',
    `- Project: ${bug.title} (\`${bug.id}\`)`,
    `- Game: ${bug.game || 'unknown version'}`,
    `- Compiler: ${bug.compiler || 'unknown'}${bug.commit ? `, built from GCC commit ${bug.commit}` : ''}`,
    ...(flags.length ? [`- Flags: \`${flags.join(' ')}\``] : []),
    '',
    '### Why it should compile',
    '',
    '(Please say in a sentence or two what you expected.)',
    '',
    '### What the compiler said',
    '',
    block(withoutExcerpts(bug.output).replace(/\n+$/, '') || '(nothing)'),
    '',
    'The lines of source that GCC prints below a message are left out: with `#line` in the source it prints other lines than it means. The line numbers are right.',
    '',
    '### The complete source, as it was compiled',
    '',
    'The tests that the game does not show are numbered from line 10000.',
    '',
    block(bug.source, 'cpp'),
    '',
  ].join('\n');
}

/**
 * The address of the page for the new issue: its title, and the line that asks for the report.
 * @param {Bug} bug
 * @param {string} project the game's page on GitHub: the address of the link "GitHub" in the corner of
 *   the game. The code of the game names no other website; the page does, in that one link. A page
 *   that the browser kept from an older version still names the issues there: both are understood.
 */
export const issueLink = (bug, project) => `${project.replace(/\/+$/, '').replace(/\/issues$/, '')}/issues/new?title=${encodeURIComponent(`This should compile: ${bug.title}`)}&body=${encodeURIComponent(`${PASTE_HERE}\n`)}`;
