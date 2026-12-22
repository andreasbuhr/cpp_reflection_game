// @ts-check
// SPDX-License-Identifier: GPL-3.0-or-later
// Copyright (C) 2026 Andreas Buhr. Part of The Reflection Workshop; see LICENSE.txt.
// Reads what the compiler printed and picks out what the player needs.

/**
 * @typedef {{ line: number, col: number, kind: 'error' | 'note' | 'warning', text: string, inVisible: boolean }} Diagnostic
 */

/**
 * @param {string} output everything the compiler printed
 * @param {number} hidden number of lines before the visible code
 * @returns {Diagnostic[]}
 */
export function parse(output, hidden) {
  /** @type {Diagnostic[]} */
  const list = [];
  for (const raw of output.split('\n')) {
    const m = /^(.*?):(\d+):(\d+): (fatal error|error|note|warning): (.*)$/.exec(raw);
    if (!m) continue;
    const own = m[1] === 'puzzle.cpp';
    const line = Number(m[2]) - hidden;
    const kind = m[4] === 'fatal error' ? 'error' : /** @type {Diagnostic['kind']} */ (m[4]);
    list.push({ line: own ? line : 0, col: Number(m[3]), kind, text: m[5], inVisible: own && line >= 1 });
  }
  return list;
}

/**
 * One or two sentences for the player: the first error, in plain words where a
 * common message has them.
 * @param {Diagnostic[]} list
 * @param {number} exitCode
 * @returns {{ headline: string, line: number | null, details: string[] }}
 */
export function summarize(list, exitCode) {
  const errors = list.filter((d) => d.kind === 'error');
  if (exitCode === 0 && errors.length === 0) return { headline: 'It compiles.', line: null, details: [] };
  if (errors.length === 0) return { headline: 'The compiler stopped without saying why.', line: null, details: [] };
  // Prefer the first error that points into the visible code.
  const first = errors.find((d) => d.inVisible) ?? errors[0];
  const refusal = errors.find((d) => /uncaught exception of type 'std::meta::exception'/.test(d.text));
  let headline = clean(first.text);
  if (refusal) {
    const what = /'what\(\)': '(.*)'$/.exec(refusal.text);
    headline = `A tool refused${what ? `: ${what[1]}` : ''}.`;
  } else if (/^static assertion failed/.test(first.text)) {
    headline = 'It compiles, but this check does not hold.';
  } else if (/^non-constant condition for static assertion/.test(first.text)) {
    const why = errors.find((d) => d !== first && d.inVisible) ?? errors.find((d) => d !== first);
    headline = why ? clean(why.text) : 'This check could not be evaluated at compile time.';
  }
  const details = list.filter((d) => d.kind !== 'warning' && !(d === first && !refusal && headline === clean(first.text))).map((d) => `${d.inVisible ? `line ${d.line}` : 'elsewhere'}: ${d.kind}: ${d.text}`);
  return { headline, line: first.inVisible ? first.line : null, details };
}

/** @param {string} text */
function clean(text) {
  const t = text.replace(/\s*\[-W[^\]]*\]$/, '');
  return t.charAt(0).toUpperCase() + t.slice(1) + (/[.!?]$/.test(t) ? '' : '.');
}
