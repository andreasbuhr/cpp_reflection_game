// @ts-check
// SPDX-License-Identifier: GPL-3.0-or-later
// Copyright (C) 2026 Andreas Buhr. Part of The Reflection Workshop; see LICENSE.txt.
// What a check compared. A static_assert that does not hold says nothing but
// that, and at compile time there is no printf to look with. C++26 lets a
// static_assert say a text that is computed. So the game compiles a check of
// the form static_assert(a == b); a second time, out of sight, with a message
// that tells what a was: for two texts the left one, for two reflections what
// both stand for. For numbers the compiler says it by itself.
//
// The second copy only speaks if the check does not hold, and nothing that it
// says counts as an error of its own: see readProbe.

/** From this line of the source text the second copies stand: the copy of line n (from 0) at PROBE_BASE + n. */
export const PROBE_BASE = 9000;

/**
 * The C++ that the copies use. It stands before the code, where nothing in the code can break it, under a
 * file name of its own. <meta> is included before it and brings std::string along.
 */
const TOLD = String.raw`#line 1 "game.h"
// The game's own: it puts into words what a check compared. See the end of this text.
namespace workshop_ {
constexpr std::string text(std::string_view s) { std::string out; for (char c : s.substr(0, 400)) { if (c == '\n') out += "\\n"; else if (c == '\t') out += "\\t"; else if (c == '"' || c == '\\') { out += '\\'; out += c; } else if (static_cast<unsigned char>(c) < 32) out += '?'; else out += c; } if (s.size() > 400) out += " ..."; return "text:\"" + out + "\""; }
template <class A, class B> consteval std::string told(const A& a, const B& b) {
  if constexpr (std::is_same_v<A, std::meta::info> && std::is_same_v<B, std::meta::info>) return "info:" + std::string(display_string_of(a)) + " <> " + std::string(display_string_of(b));
  else if constexpr (std::is_convertible_v<const A&, std::string_view> && std::is_convertible_v<const B&, std::string_view>) return text(std::string_view(a));
  else return "";
}
}`;

/**
 * The two sides of a check, if it is one comparison with == and nothing else.
 * @param {string} line a line of code
 * @returns {[string, string] | null}
 */
export function sides(line) {
  const m = /^static_assert\((.*)\);$/.exec(line);
  if (!m) return null;
  const s = m[1];
  let depth = 0, at = -1, quote = '';
  for (let i = 0; i < s.length; i++) {
    const c = s[i];
    if (quote) { if (c === '\\') i++; else if (c === quote) quote = ''; continue; }
    if (c === '"' || c === "'") { quote = c; continue; }
    if ('([{'.includes(c)) depth++;
    else if (')]}'.includes(c)) depth--;
    else if (depth === 0) {
      const two = s.slice(i, i + 2);
      if (two === '&&' || two === '||' || two === '!=' || c === '?' || c === ',') return null;
      if (two === '==') { if (at >= 0) return null; at = i; i++; }
    }
  }
  if (at < 0 || depth !== 0 || quote) return null;
  const a = s.slice(0, at).trim(), b = s.slice(at + 2).trim();
  return a && b ? [a, b] : null;
}

/**
 * What to add to a source text, to learn what its checks compared.
 * @param {string[]} lines the lines that may hold checks
 * @returns {{ before: string[], after: string[] }} lines for before the code and for after everything else;
 *   both empty if no line is such a check. After `before` the file name and the line number must be set anew.
 */
export function probes(lines) {
  /** @type {string[]} */
  const after = [];
  lines.forEach((line, i) => {
    const ab = sides(line);
    if (ab) after.push(`#line ${PROBE_BASE + i} "puzzle.cpp"`, `static_assert((${ab[0]}) == (${ab[1]}), workshop_::told(${ab[0]}, ${ab[1]}));`);
  });
  if (after.length) after.unshift('// The game\'s own: checks from above once more, only to learn what they compared. The player is not shown what the compiler says about these lines.');
  return { before: after.length ? TOLD.split('\n') : [], after };
}

/**
 * What a second copy said.
 * @param {string} text an error of the compiler at a line from PROBE_BASE
 * @returns {{ left: string, right: string } | null} for two texts only left, as a literal with its quotes; null if it said nothing
 */
export function readProbe(text) {
  let m = /^static assertion failed: text:(.*)$/.exec(text);
  if (m) return { left: m[1], right: '' };
  m = /^static assertion failed: info:(.*) <> (.*)$/.exec(text);
  return m ? { left: m[1], right: m[2] } : null;
}
