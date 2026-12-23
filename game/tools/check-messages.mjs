// SPDX-License-Identifier: GPL-3.0-or-later
// Copyright (C) 2026 Andreas Buhr. Part of The Reflection Workshop; see LICENSE.txt.
// Compiles the wrong attempts of game/tools/mistakes.mjs and looks at what the
// game then says to the player:
//   - a wrong attempt must not pass,
//   - what the game says must hold what `says` names, and nothing of `not`.
// Usage: node game/tools/check-messages.mjs [project-or-skill ...] [-v] [--raw]
//   -v     prints what the game says for every attempt
//   --raw  prints what the compiler said as well
import { compile } from './gcc.mjs';
import { PROJECT_MISTAKES, ORDER_MISTAKES, START } from './mistakes.mjs';
import { PROJECT, sourceFor as projectSource, judge } from '../src/projects.js';
import { TEMPLATES } from '../src/content.js';
import { buildOrder, sourceFor, missingUses, visibleCode } from '../src/orders.js';
import { parse, summarize } from '../src/diagnostics.js';

const args = process.argv.slice(2);
const verbose = args.includes('-v') || args.includes('--raw');
const raw = args.includes('--raw');
const only = args.filter((a) => !a.startsWith('-'));

let bad = 0, count = 0;
const t0 = performance.now();

/**
 * @param {string} id @param {string} said what the player reads @param {string} output
 * @param {{ says?: RegExp[], not?: RegExp[] }} m @param {boolean} passed
 */
const INSIDE = [/GIVES THE ANSWER AWAY/, /__for_range|__glibcxx|__builtin/, /\{aka /, /\[-W/, /basic_string</, /workshop_|game\.h/, /\bundefined\b|\bNaN\b/, /puzzle\.cpp/];

function look(id, said, output, m, passed) {
  count++;
  const problems = [];
  if (passed) problems.push('it passes');
  for (const re of m.says ?? []) if (!re.test(said)) problems.push(`does not say ${re}`);
  for (const re of m.not ?? []) if (re.test(said)) problems.push(`says ${re}`);
  // What is the compiler's inside, or the game's, is no word for the player.
  for (const re of INSIDE) if (re.test(said)) problems.push(`says ${re}`);
  if (!said.trim()) problems.push('says nothing');
  if (problems.length) bad++;
  if (problems.length || verbose) {
    console.log(`${problems.length ? 'WRONG' : 'ok   '} ${id}${problems.length ? `: ${problems.join('; ')}` : ''}`);
    console.log(said.replace(/^/gm, '      | '));
    if (raw || problems.length) console.log(output.trimEnd().replace(/^/gm, '      > '));
  }
}

for (const m of PROJECT_MISTAKES) {
  if (only.length && !only.includes(m.project)) continue;
  const p = PROJECT.get(m.project);
  if (!p) { console.log(`WRONG no project ${m.project}`); bad++; continue; }
  const r = await compile(projectSource(p, m.code).source);
  const j = judge(p, m.code, r.output, r.code);
  // What the project sheet shows: the verdict, its details, and the list of tests with their notes.
  const lines = [];
  if (j.broken) lines.push(j.broken.line ? `Line ${j.broken.line}: ${j.broken.headline}` : j.broken.headline, ...j.broken.details.map((d) => `  ${d}`));
  else for (const t of j.tests) if (!t.ok) lines.push(`x ${t.name}${t.shown ? '' : ' (not shown)'}`, ...t.notes.map((n) => `    ${n}`));
  look(`${m.project}: ${m.name}`, lines.join('\n'), r.output, m, j.passed);
}

for (const m of ORDER_MISTAKES) {
  if (only.length && !only.includes(m.skill)) continue;
  const templates = TEMPLATES[m.skill];
  if (!templates) { console.log(`WRONG no skill ${m.skill}`); bad++; continue; }
  const [t, v] = m.key.split(':').map(Number);
  const o = buildOrder(m.skill, templates, t, v);
  const typed = m.typed === START ? o.start : m.typed;
  const { source, hidden, gapLine, gapLines } = sourceFor(o, typed);
  const r = await compile(source);
  const sum = summarize(parse(r.output, hidden), r.code, { code: visibleCode(o, typed), gap: [gapLine, gapLine + gapLines - 1], answer: o.answer });
  const lines = r.code === 0 ? [missingUses(o, typed).length ? `It compiles, but it goes around the task. The order asks you to use ${missingUses(o, typed).join(' and ')}.` : 'IT PASSES']
    : [sum.line ? `Line ${sum.line}: ${sum.headline}` : sum.headline, ...sum.details.map((d) => `  ${d}`)];
  // The solution is shown on request only: no message may hold it.
  if (r.code !== 0 && o.answer.trim().length >= 3 && lines.join('\n').includes(o.answer.trim())) { lines.push('GIVES THE ANSWER AWAY'); }
  look(`${m.skill} ${m.key} (${o.form}): ${m.name}\n      typed: ${typed.replace(/\n/g, '\n             ')}`, lines.join('\n'), r.output, m, r.code === 0 && missingUses(o, typed).length === 0);
}

console.log(bad ? `${bad} of ${count} wrong attempts are not answered well` : `all ${count} wrong attempts are answered as expected`, `(${((performance.now() - t0) / 1000).toFixed(0)} s)`);
process.exit(bad ? 1 : 0);
