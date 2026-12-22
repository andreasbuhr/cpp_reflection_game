// @ts-check
// SPDX-License-Identifier: GPL-3.0-or-later
// Copyright (C) 2026 Andreas Buhr. Part of The Reflection Workshop; see LICENSE.txt.
// Syntax highlighting for C++: text in, HTML out. The text itself is never
// changed, only wrapped in spans, so the highlighted layer lines up exactly
// with what the player typed.

const KEYWORDS = new Set(`alignas alignof auto break case catch class concept const consteval constexpr constinit
const_cast continue co_await co_return co_yield decltype default delete do dynamic_cast else enum explicit export extern
final for friend goto if inline mutable namespace new noexcept operator override private protected public
reinterpret_cast requires return sizeof static static_assert static_cast struct switch template this thread_local throw
try typedef typeid typename union using virtual volatile while`.split(/\s+/));
const TYPES = new Set(`bool char char8_t char16_t char32_t double float int long short signed unsigned void wchar_t`.split(' '));
const LITERALS = new Set(['true', 'false', 'nullptr']);

/** @param {string} s */
const esc = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

/**
 * Splits C++ text into tokens. Joining the token texts gives the input back.
 * @param {string} src
 * @returns {{ kind: string, text: string }[]}
 */
export function tokenize(src) {
  /** @type {{ kind: string, text: string }[]} */
  const out = [];
  const re = /(\/\/[^\n]*|\/\*[\s\S]*?(?:\*\/|$))|("(?:[^"\\\n]|\\.)*"?|'(?:[^'\\\n]|\\.)*'?)|(^[ \t]*#[^\n]*)|(\^\^|\[:|:\])|(\b\d[\w.']*)|([A-Za-z_]\w*)|(\s+)|([\s\S])/gm;
  let m;
  while ((m = re.exec(src)) !== null) {
    const text = m[0];
    let kind = 'op';
    if (m[1] !== undefined) kind = 'com';
    else if (m[2] !== undefined) kind = 'str';
    else if (m[3] !== undefined) kind = 'pp';
    else if (m[4] !== undefined) kind = 'refl';
    else if (m[5] !== undefined) kind = 'num';
    else if (m[6] !== undefined) kind = KEYWORDS.has(text) ? 'kw' : TYPES.has(text) ? 'ty' : LITERALS.has(text) ? 'num' : 'id';
    else if (m[7] !== undefined) kind = 'ws';
    out.push({ kind, text });
  }
  return out;
}

/** @param {string} src @returns {string} HTML */
export function highlight(src) {
  let html = '', ops = '';
  // Operators next to each other stay in one span, so that the font can join
  // them into ligatures (-> != >= ::).
  const flush = () => { if (ops) { html += `<span class="t-op">${esc(ops)}</span>`; ops = ''; } };
  for (const { kind, text } of tokenize(src)) {
    if (kind === 'op') { ops += text; continue; }
    flush();
    html += kind === 'ws' || kind === 'id' ? esc(text) : `<span class="t-${kind}">${esc(text)}</span>`;
  }
  flush();
  return html;
}
