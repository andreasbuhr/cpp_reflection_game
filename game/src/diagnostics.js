// @ts-check
// SPDX-License-Identifier: GPL-3.0-or-later
// Copyright (C) 2026 Andreas Buhr. Part of The Reflection Workshop; see LICENSE.txt.
// Reads what the compiler printed about an order and picks out what the
// player needs: one message, what to change if the game knows it, and no more
// than a few of the other messages. What a message means is in explain.js.

import { tidy, tidyExpr, sentence, plain, hintFor, follows, bulletHelps, madeIn } from './explain.js';
import { PROBE_BASE, readProbe } from './probe.js';

/** How a line of the details starts that says what to change: it is not the compiler's. */
export const HINT = '\u2192 ';

/**
 * @typedef {object} Diagnostic
 * @property {number} line        in the code as it is seen, from 1; 0 if it is about no line there
 * @property {number} col
 * @property {'error' | 'note' | 'warning'} kind
 * @property {string} text        the compiler's words
 * @property {boolean} inVisible  whether it points into the code that is seen: by itself, or by the call that led there
 * @property {string[]} notes     for an error: the compiler's notes below it
 * @property {string[]} bullets   for an error: what the compiler explains below it, as far as it helps
 * @property {string} expr        for an error from inside the library: the expression in the code that led there
 * @property {string} inst        for an error in a template: what it was being made for
 * @property {{ left: string, right: string } | null} told  for a check that does not hold: what it compared (probe.js)
 */

/**
 * @param {string} output everything the compiler printed
 * @param {number} hidden number of lines before the visible code
 * @returns {Diagnostic[]}
 */
export function parse(output, hidden) {
  /** @type {Diagnostic[]} */
  const list = [];
  /** What the second copies of the checks said, by the line of the check. @type {Map<number, { left: string, right: string }>} */
  const told = new Map();
  /** The last place in the code that the compiler named on the way to an error. @type {{ line: number, expr: string } | null} */
  let spot = null;
  /** @type {Diagnostic | null} */
  let current = null;
  let inst = '';
  /** A second copy is being talked about: nothing of it is a message of its own. */
  let probing = false;
  for (const raw of output.split('\n')) {
    let m = /^(.*?):(\d+):(\d+): (fatal error|error|note|warning): (.*)$/.exec(raw);
    if (m) {
      const own = m[1] === 'puzzle.cpp', at = Number(m[2]);
      const kind = m[4] === 'fatal error' ? 'error' : /** @type {Diagnostic['kind']} */ (m[4]);
      if (kind === 'error') {
        // The end of the file, reached inside something that was never closed: that is about the code, wherever it is noticed.
        const unclosed = /at end of input$|^unterminated/.test(m[5]);
        if (own && at >= PROBE_BASE && !unclosed) {
          const t = readProbe(m[5]);
          if (t) told.set(at - PROBE_BASE + 1, t);
          probing = true; spot = null; current = null;
          continue;
        }
        // An error from inside the library that a second copy led to.
        if (probing && !own) { spot = null; continue; }
        probing = false;
      } else if (probing) continue;
      const line = own && at < PROBE_BASE ? at - hidden : 0;
      /** @type {Diagnostic} */
      const d = { line: own ? line : 0, col: Number(m[3]), kind, text: m[5], inVisible: own && line >= 1, notes: [], bullets: [], expr: '', inst: '', told: null };
      if (kind === 'error') {
        // From inside the library: the place in the code that led there is what the player can look at.
        if (!d.inVisible && spot) { d.line = spot.line; d.expr = spot.expr; d.inVisible = true; }
        d.inst = d.inVisible ? inst : '';
        spot = null;
        current = d;
      } else if (kind === 'note' && current) current.notes.push(m[5]);
      list.push(d);
    } else if ((m = /^(.*?):(\d+):(\d+):\s+(\S.*)$/.exec(raw))) {
      const at = Number(m[2]);
      if (m[1] === 'puzzle.cpp' && at >= PROBE_BASE) { probing = true; continue; }
      if (m[1] === 'puzzle.cpp' && at - hidden >= 1) { const x = /^in 'constexpr' expansion of '(.*)'$/.exec(m[4]); spot = { line: at - hidden, expr: x ? tidyExpr(x[1]) : '' }; }
    } else if ((m = /^\s+\u2022 (.*)$/.exec(raw))) {
      if (current && !probing && bulletHelps(m[1]) && current.bullets.length < 2) current.bullets.push(m[1].trim());
    } else if (/^[^\s:][^:]*: (In |At global scope)/.test(raw)) { inst = madeIn(raw); current = null; probing = false; }
  }
  for (const d of list) if (d.kind === 'error' && /^static assertion failed$/.test(d.text)) d.told = told.get(d.line) ?? null;
  return list;
}

/**
 * The notes of the compiler that say what to do. The others say where something was declared,
 * or which header to include, and in an order there is no place for that.
 * @param {string} note
 */
const advises = (note) => /^(?:add |but |use |did you mean|suggested alternative)/.test(note.trim());

/**
 * A hint without the answer of the order. A wrong answer and a hint that names the tool count the same,
 * so a hint may name the tool; but the solution itself is only shown on request, and that counts as
 * forgotten. So where a hint ends in an example that is the very answer, the example goes; where the
 * answer stands in the middle of a sentence, that sentence goes. (What the compiler itself guesses,
 * "did you mean ...?", is left out by summarize where it is the answer.)
 * @param {string} hint
 * @param {string} answer what the order expects in the gap
 */
export function withoutAnswer(hint, answer) {
  const a = answer.trim();
  if (a.length < 3 || !hint.includes(a)) return hint;
  const kept = [];
  // A sentence ends with a full stop; "..." in an example is none.
  for (const s of hint.split(/(?<=(?<!\.\.)[.?!])\s+/)) {
    const at = s.indexOf(a);
    if (at < 0) { kept.push(s); continue; }
    // "... with functions: identifier_of(r), type_of(r), ..." keeps what stands before the examples.
    const m = /((?<!:): | as in )[^:]*$/.exec(s.slice(0, at));
    if (m) kept.push(s.slice(0, m.index) + '.');
  }
  return kept.join(' ');
}

/**
 * One or two sentences for the player: the first error, in plain words where a
 * common message has them; what to change, if the game knows; and the other
 * errors, as far as they are not only the echo of the first.
 * @param {Diagnostic[]} list
 * @param {number} exitCode
 * @param {{ code?: string, gap?: [number, number], answer?: string }} [about] code: the code as it is seen;
 *   answer: what the order expects in the gap, which no hint may give away (withoutAnswer);
 *   gap: the first and the last line that the player wrote, from 1. A check in these lines does not say what it
 *   compared: there the value is what the order asks for. And only there a second error can be one of its own:
 *   the rest of the code is the game's, so an error in it follows from the player's lines.
 * @returns {{ headline: string, line: number | null, details: string[] }}
 */
export function summarize(list, exitCode, about = {}) {
  const codeLines = (about.code ?? '').split('\n');
  const errors = list.filter((d) => d.kind === 'error');
  if (exitCode === 0 && errors.length === 0) return { headline: 'It compiles.', line: null, details: [] };
  if (errors.length === 0) return { headline: 'The compiler stopped without saying why.', line: null, details: [] };
  const failedCheck = (/** @type {Diagnostic} */ d) => /^static assertion failed/.test(d.text);
  const uncomputed = (/** @type {Diagnostic} */ d) => /^non-constant condition for static assertion/.test(d.text);
  // What says something by itself: not the checks that fail because of an error above them, not the echoes.
  const real = errors.filter((d) => !failedCheck(d) && !uncomputed(d));
  const weighty = real.filter((d) => !follows(d.text));
  const causes = weighty.length ? weighty : real;
  // A tool that refused is the cause, wherever it was noticed. Otherwise the first error that points into the code.
  const first = causes.find((d) => d.inVisible) ?? causes[0] ?? errors.find(failedCheck) ?? errors[0];
  const [from, to] = about.gap ?? [1, Infinity];
  const mine = (/** @type {Diagnostic} */ d) => d.inVisible && d.line >= from && d.line <= to;
  /** @param {Diagnostic} d */
  const say = (d) => {
    if (failedCheck(d)) {
      if (mine(d)) return 'This check does not hold.';
      const reduced = /^the comparison reduces to '\((.*) == (.*)\)'$/.exec(d.bullets[0] ?? '');
      const sides = d.told ?? (reduced && !/\^\^/.test(reduced[0]) ? { left: reduced[1], right: reduced[2] } : null);
      return `This check does not hold.${sides ? (sides.right ? ` The left side is ${sides.left}, the right side is ${sides.right}.` : ` The left side is ${sides.left}.`) : ''}`;
    }
    if (uncomputed(d)) return 'This check could not be evaluated at compile time.';
    // What the compiler guesses is the answer now and then: "did you mean 'std::meta::is_public'?"
    const text = about.answer && about.answer.trim().length >= 3 && d.text.includes(about.answer.trim()) ? d.text.replace(/; did you mean '[^']*'\?$/, '') : d.text;
    return `${plain(text, d.expr)}${d.inst ? ` This was ${d.inst}.` : ''}`;
  };
  /** @param {Diagnostic} d */
  const hint = (d) => withoutAnswer(hintFor(d.text, { code: d.inVisible ? codeLines[d.line - 1] ?? '' : '', all: about.code ?? '', notes: d.notes }), about.answer ?? '');
  const headline = failedCheck(first) ? `It compiles, but ${say(first).replace(/^This/, 'this')}` : say(first);
  /** @type {string[]} */
  const details = [];
  // Where the compiler's own guess already names the namespace, the game does not say it a second time.
  const h = /; did you mean 'std::/.test(headline) && /^It is in the namespace/.test(hint(first)) ? '' : hint(first);
  if (h) details.push(HINT + h);
  // What the compiler itself advises, unless the game has said it already.
  for (const n of first.notes) if (advises(n) && !h) details.push(`The compiler adds: ${sentence(n.trim())}`);
  // The other errors: each kind once, and no more than a few.
  const kindOf = (/** @type {Diagnostic} */ d) => tidy(d.text).replace(/'[^']*'/g, "''");
  const kinds = new Set([kindOf(first)]);
  let others = 0;
  for (const d of causes) {
    if (d === first || !mine(d) || kinds.has(kindOf(d)) || others >= 3) continue;
    others++;
    kinds.add(kindOf(d));
    details.push(`${d.inVisible ? `line ${d.line}` : 'elsewhere'}: ${say(d)}`);
  }
  // The other checks that do not hold, where no error explains them.
  if (!causes.length) for (const d of errors) if (d !== first && failedCheck(d) && others++ < 3) details.push(`line ${d.line}: ${say(d)}`);
  return { headline, line: first.inVisible ? first.line : null, details };
}

/**
 * Everything the compiler said, in its own words, for the player who wants
 * to read it: without the excerpts of the source text, with the line numbers
 * of the code as it is seen, and without what the game asked out of sight
 * (probe.js) or what the player is not to see.
 * @param {string} output everything the compiler printed
 * @param {number} [hidden] number of lines before the visible code, where the source text counts them
 * @param {number} [secretFrom] from this line on the source text holds tests that are not shown
 * @returns {string}
 */
export function compilerWords(output, hidden = 0, secretFrom = Infinity) {
  /** @type {string[]} */
  const out = [];
  let dropping = false, secret = false;
  for (const raw of output.split('\n')) {
    if (/^ *\d* \|/.test(raw)) continue;                       // an excerpt of the source text
    const m = /^(.*?):(\d+):(\d+): (.*)$/.exec(raw);
    if (m) {
      const at = Number(m[2]);
      dropping = m[1] === 'game.h' || m[1] === 'puzzle.cpp' && at >= PROBE_BASE;
      if (m[1] === 'puzzle.cpp' && at >= secretFrom) secret = true;
      if (dropping) continue;
      out.push(m[1] === 'puzzle.cpp' ? `line ${at - hidden}:${m[3]}: ${m[4]}` : `${m[1].replace(/^\/\S*\/include\/(?:c\+\+\/[\d.]+\/)?(.*)$/, '<$1>')}:${at}: ${m[4]}`);
    } else if (/^\S/.test(raw)) {
      // A line that opens a block: "puzzle.cpp: In function ...", "In file included from ...".
      dropping = /^game\.h: /.test(raw) || /^In file included from /.test(raw);
      if (!dropping) out.push(raw.replace(/^puzzle\.cpp: /, ''));
    } else if (!dropping && raw.trim()) out.push(raw);
  }
  // A block that was opened for lines that are left out says nothing.
  const kept = out.filter((line, i) => !(/^(?:In |At global scope)/.test(line) && /:$/.test(line) && (i + 1 === out.length || /^(?:In |At global scope)/.test(out[i + 1]))));
  if (secret) kept.push('(Left out: what the compiler said at the tests that are not shown.)');
  return kept.join('\n');
}
