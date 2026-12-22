// SPDX-License-Identifier: GPL-3.0-or-later
// Copyright (C) 2026 Andreas Buhr. Part of The Reflection Workshop; see LICENSE.txt.
// Generates the whole design-language draft from the data files:
//   symbols/**.svg, catalog.html, entities.md, operators.md, awards.md,
//   data/examples.cpp
// usage: node tools/build.mjs
import { readFileSync, writeFileSync, mkdirSync, rmSync } from 'node:fs';
import { Sketch, PAPER, INK, FONT } from './sketch.mjs';
import { G, OUT, C, drawToken, describeToken, bubble } from './glyphs.mjs';
import { GROUPS, outputOf } from '../data/awards.mjs';
import { ENTITY_GROUPS, PREAMBLE } from '../data/entities.mjs';
import { SYNTAX_GROUPS, OPERATOR_STAMPS } from '../data/operators.mjs';
import { buildFigure, ANIMATIONS } from './figure-sheets.mjs';

const root = new URL('../', import.meta.url);
const write = (path, text) => writeFileSync(new URL(path, root), text);
for (const d of ['entities', 'operators', 'awards', 'sheets', 'figure']) {
  rmSync(new URL(`symbols/${d}`, root), { recursive: true, force: true });
  mkdirSync(new URL(`symbols/${d}`, root), { recursive: true });
}

buildFigure(write);

// ---------------------------------------------------------------- inventory
const inventory = new Map();
for (const line of readFileSync(new URL('data/meta-functions.tsv', root), 'utf8').trim().split('\n')) {
  const [name, ret, sig, overloads] = line.split('\t');
  inventory.set(name, { ret, sig, overloads: Number(overloads) });
}
// std::exception::what is an override the inventory script does not see.
inventory.set('what', { ret: 'const char*', sig: 'what()', overloads: 1 });

const awards = [];
for (const g of GROUPS) for (const [name, tokens, does, opt = {}] of g.awards) awards.push({ group: g, name, tokens: tokens.split(' '), does, ...opt });
{
  const names = awards.map((a) => a.name);
  const dup = names.filter((n, i) => names.indexOf(n) !== i);
  const missing = [...inventory.keys()].filter((n) => !names.includes(n));
  const extra = names.filter((n) => !inventory.has(n));
  if (dup.length || missing.length || extra.length) {
    throw new Error(`awards do not match the header inventory\n duplicate: ${dup}\n without award: ${missing}\n not in header: ${extra}`);
  }
}
const STD_ONLY = new Set(['define_static_string', 'define_static_array', 'define_static_object']);
const qualified = (a) => (a.of ? `${a.of === 'exception' ? 'std::meta::exception' : 'std::meta::' + a.of}::${a.name}` : STD_ONLY.has(a.name) ? `std::${a.name}` : `std::meta::${a.name}`);
for (const a of awards) {
  Object.assign(a, inventory.get(a.name));
  a.out = outputOf(a.ret, a.name);
  a.full = qualified(a);
  a.file = `symbols/awards/${a.of ? a.of + '-' : ''}${a.name}.svg`;
}

// ------------------------------------------------------------------ awards
const TIERS = {
  locked: { rim: '#8a8f98', stars: 0, dash: '5 4', card: 'none', label: 'outline|not earned yet' },
  bronze: { rim: C.bronze, stars: 1, card: '#fffdf6', label: 'bronze|solved once' },
  silver: { rim: C.silver, stars: 2, card: '#fffdf6', label: 'silver|remembered after a break' },
  gold: { rim: C.gold, stars: 3, card: '#fff8dc', label: 'gold|reliably known' },
};
const MANNER = {
  triv: ['feather', 'a feather: "trivially", no user code runs'],
  nothrow: ['noSpark', 'a crossed-out spark: "nothrow", known not to throw'],
  u8: [null, 'a u8 mark: the UTF-8 variant'],
};

function star(s, x, y, r, fill) {
  const pts = [];
  for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, q = i % 2 ? r * 0.45 : r; pts.push([x + Math.cos(a) * q, y + Math.sin(a) * q]); }
  s.poly(pts, { fill, single: true, width: 1.2 });
}

function drawAward(s, a, tierName, ox = 0, oy = 0) {
  const t = TIERS[tierName], locked = tierName === 'locked';
  // the pegboard card
  s.rrect(ox + 7, oy + 12, 106, 102, 12, { fill: t.card === 'none' ? undefined : t.card, color: t.rim, width: locked ? 2 : 4.5, dash: t.dash });
  if (!locked) s.rrect(ox + 7, oy + 12, 106, 102, 12, { width: 1.3, single: true });
  for (const hx of [24, 96]) s.circle(ox + hx, oy + 24, 3.2, { fill: locked ? undefined : INK, single: true, dash: locked ? '2 2' : undefined });
  for (let i = 0; i < t.stars; i++) star(s, ox + 60 + (i - (t.stars - 1) / 2) * 13, oy + 23, 5.5, t.rim);
  if (locked) s.raw(`<g opacity="0.38">`);
  // centre: what the tool looks at or does
  const n = a.tokens.length, u = [0, 28, 19, 14.5][n], cx = ox + 55, cy = oy + 64;
  const step = n === 1 ? 0 : n === 2 ? 44 : 33;
  a.tokens.forEach((tok, i) => drawToken(s, tok, cx + (i - (n - 1) / 2) * step, cy - (n > 1 ? 4 : 0), u));
  // top left: manner
  if (a.m) {
    s.rrect(ox + 1, oy + 30, 24, 24, 6, { fill: C.paper, single: true, width: 1.3 });
    if (MANNER[a.m][0]) drawToken(s, MANNER[a.m][0], ox + 13, oy + 42, 9);
    else s.text(ox + 13, oy + 42, 'u8', { size: 12, weight: 700, rot: 0 });
  }
  if (locked) s.raw(`</g>`);
  // bottom right: what it hands back
  s.rrect(ox + 86, oy + 86, 32, 32, 8, { fill: C.paper, single: true, width: 1.5, dash: locked ? '3 3' : undefined });
  if (locked) s.raw(`<g opacity="0.38">`);
  OUT[a.out][1](s, ox + 102, oy + 102, 12);
  if (locked) s.raw(`</g>`);
}

for (const a of awards) {
  const s = new Sketch('award:' + a.full, 120, 124);
  drawAward(s, a, 'bronze');
  write(a.file, s.svg({ title: a.full }));
  const parts = a.tokens.map(describeToken);
  a.idea = `${parts.join('; ')}. ${a.m ? MANNER[a.m][1] + '. ' : ''}Hands back ${OUT[a.out][0]}.`;
}

// --------------------------------------------------------------- entities
const entities = [];
for (const g of ENTITY_GROUPS) for (const [id, name, token, code, check, shows] of g.items) {
  const e = { group: g, id, name, token, code, check, shows, file: `symbols/entities/${id}.svg` };
  entities.push(e);
  const s = new Sketch('entity:' + id, 230, 116);
  if (token === 'nothing') s.text(52, 58, '(nothing)', { size: 12 });
  else drawToken(s, token, 52, 58, 30);
  s.arrow(98, 58, 124, 58, { width: 2, head: 6 });
  // Only things with a name can be written after ^^; the others come out of tools.
  if (code.startsWith('^^')) s.text(111, 44, '^^', { size: 13, weight: 700, mono: true, rot: 0 });
  else s.text(111, 44, 'tool', { size: 10, rot: 0 });
  bubble(s, 176, 58, 50);
  if (token !== 'nothing') drawToken(s, token, 176, 60, 25);
  write(e.file, s.svg({ title: `${name}, plain and inside a bubble`, bg: PAPER }));
}

// ---------------------------------------------------------------- operators
function sceneWidth(item) {
  const [k, ...rest] = item.split(':'); const v = rest.join(':');
  if (item === '>') return 46;
  if (item === '+') return 30;
  if (k === 'g') return 78;
  if (k === 'b' || k === 'shelf') return 104;
  if (k === 'f') return 150;
  if (k === 's') return 20 + v.split(',').length * 62;
  if (k === 't') return v.length * 9.5 + 16;
  throw new Error(`unknown scene item "${item}"`);
}
function drawScene(id, items) {
  const widths = items.map(sceneWidth), W = widths.reduce((a, b) => a + b, 20), H = 120, y = 60;
  const s = new Sketch('scene:' + id, W, H);
  let x = 10;
  items.forEach((item, i) => {
    const w = widths[i], cx = x + w / 2;
    const [k, ...rest] = item.split(':'); const v = rest.join(':');
    if (item === '>') s.arrow(cx - 15, y, cx + 15, y, { width: 2.4, head: 8 });
    else if (item === '+') { s.line(cx - 8, y, cx + 8, y, { width: 2.4 }); s.line(cx, y - 8, cx, y + 8, { width: 2.4 }); }
    else if (k === 'g') drawToken(s, v, cx, y, 28);
    else if (k === 'b') { bubble(s, cx, y, 46); if (v !== 'nothing') drawToken(s, v, cx, y + 2, 23); }
    else if (k === 'shelf') {
      bubble(s, cx, y - 8, 42); drawToken(s, v, cx, y - 6, 21);
      s.rect(cx - 50, y + 36, 100, 9, { fill: C.wood });
      s.line(cx - 36, y + 45, cx - 36, y + 56, { width: 2.4 }); s.line(cx + 36, y + 45, cx + 36, y + 56, { width: 2.4 });
    } else if (k === 'f') {
      // the splice frame: [:  bubble  :]
      for (const d of [-1, 1]) {
        const bx = cx + d * 62;
        s.poly([[bx + d * -12, y - 46], [bx, y - 46], [bx, y + 46], [bx + d * -12, y + 46]].map(([px, py]) => [px + (d < 0 ? 0 : 0), py]), { open: true, width: 3.4, color: '#b4552d' });
        for (const dy of [-10, 10]) s.circle(bx - d * 12, y + dy, 2.6, { fill: '#b4552d', color: '#b4552d', single: true });
      }
      bubble(s, cx, y, 36); if (v !== 'nothing') drawToken(s, v, cx, y + 2, 18);
    } else if (k === 's') {
      const toks = v.split(',');
      s.line(x + 8, y, x + w - 8, y, { single: true, width: 1.4 });
      toks.forEach((tok, j) => { const bx = x + 41 + j * 62; bubble(s, bx, y, 28); drawToken(s, tok, bx, y + 1, 14); });
    } else if (k === 't') s.text(cx, y, v.replace(/_/g, ' '), { size: 16, mono: true, rot: 0, weight: 700 });
    x += w;
  });
  return s;
}
const syntax = [];
for (const g of SYNTAX_GROUPS) for (const [id, title, picture, code, text] of g.items) {
  const e = { group: g, id, title, code, text, file: `symbols/operators/${id}.svg` };
  syntax.push(e);
  write(e.file, drawScene(id, picture.split(' ')).svg({ title, bg: PAPER }));
}

// ------------------------------------------------------------------ sheets
{ // the four states of an award
  const samples = ['identifier_of', 'is_const', 'nonstatic_data_members_of', 'is_nothrow_copy_constructible_type'].map((n) => awards.find((a) => a.name === n));
  const tiers = Object.keys(TIERS), s = new Sketch('tiers', 130 + tiers.length * 132, samples.length * 132 + 44);
  tiers.forEach((t, j) => { const [a, b] = TIERS[t].label.split('|'); s.text(190 + j * 132, 10, a, { size: 13, rot: 0, weight: 700 }); s.text(190 + j * 132, 26, b, { size: 10, rot: 0 }); });
  samples.forEach((a, i) => {
    s.text(8, 44 + i * 132 + 62, a.name.length > 18 ? a.name.slice(0, 17) + '…' : a.name, { size: 10, anchor: 'start', mono: true, rot: 0 });
    tiers.forEach((t, j) => drawAward(s, a, t, 130 + j * 132, 38 + i * 132));
  });
  write('symbols/sheets/award-tiers.svg', s.svg({ title: 'The four states of an award', bg: PAPER }));
}
{ // every glyph of the vocabulary
  const names = [...Object.keys(G).filter((n) => n !== 'nothing').map((n) => [G, n]), ...Object.keys(OUT).map((n) => [OUT, n])];
  const cols = 10, cell = 96, s = new Sketch('vocabulary', cols * cell + 20, Math.ceil(names.length / cols) * (cell + 14) + 20);
  names.forEach(([set, n], i) => {
    const x = 10 + (i % cols) * cell + cell / 2, y = 10 + Math.floor(i / cols) * (cell + 14) + cell / 2;
    set[n][1](s, x, y, 30);
    s.text(x, y + 48, (set === OUT ? '→ ' : '') + n, { size: 10, rot: 0, mono: true });
  });
  write('symbols/sheets/vocabulary.svg', s.svg({ title: 'Every glyph of the vocabulary', bg: PAPER }));
}
{ // operator stamps
  const cols = 11, cell = 84, s = new Sketch('stamps', cols * cell + 20, Math.ceil(OPERATOR_STAMPS.length / cols) * (cell + 16) + 20);
  OPERATOR_STAMPS.forEach(([name, sym], i) => {
    const x = 10 + (i % cols) * cell + cell / 2, y = 10 + Math.floor(i / cols) * (cell + 16) + 36;
    s.circle(x, y, 27, { fill: C.gold });
    s.text(x, y, sym, { size: Math.min(24, 62 / Math.max(2, sym.length * 0.62)), weight: 700, mono: true, rot: 0 });
    s.text(x, y + 42, name.replace(/^op_/, ''), { size: 8.5, mono: true, rot: 0 });
  });
  write('symbols/sheets/operator-stamps.svg', s.svg({ title: 'One stamp per std::meta::operators enumerator', bg: PAPER }));
}
{ // palette
  const sw = [['paper', PAPER, 'background'], ['ink', INK, 'outlines, text'], ['tile', C.tile, 'types'], ['tileB', C.tileB, 'a second type'], ['wood', C.wood, 'classes'], ['machine', C.machine, 'functions'],
    ['bubble', C.bubble, 'reflections'], ['stencil', C.stencil, 'templates'], ['note', C.note, 'annotations'], ['sticker', C.sticker, 'aliases, references'], ['room', C.room, 'namespaces'], ['metal', C.metal, 'hoppers, tools'],
    ['brass', C.brass, 'things that leave'], ['red', C.red, 'no, locked, highlight'], ['green', C.green, 'yes, open'], ['bronze', C.bronze, 'tier 1'], ['silver', C.silver, 'tier 2'], ['gold', C.gold, 'tier 3'], ['figure', '#ffa24a', 'the figure only']];
  const s = new Sketch('palette', 6 * 150 + 20, Math.ceil(sw.length / 6) * 92 + 20);
  sw.forEach(([name, col, use], i) => {
    const x = 10 + (i % 6) * 150, y = 10 + Math.floor(i / 6) * 92;
    s.rect(x + 8, y + 6, 54, 54, { fill: col });
    s.text(x + 70, y + 20, name, { size: 13, anchor: 'start', rot: 0, weight: 700 });
    s.text(x + 70, y + 37, col, { size: 10, anchor: 'start', rot: 0, mono: true });
    s.text(x + 70, y + 52, use, { size: 10, anchor: 'start', rot: 0 });
  });
  write('symbols/sheets/palette.svg', s.svg({ title: 'Palette', bg: PAPER }));
}
{ // the grammar of an award card, with call-outs
  const a = awards.find((x) => x.name === 'is_nothrow_copy_constructible_type'), s = new Sketch('anatomy', 760, 200);
  s.raw('<g transform="translate(290 14) scale(1.4)">'); drawAward(s, a, 'silver'); s.raw('</g>');
  const call = (x1, y1, x2, y2, text, anchor) => { s.line(x1, y1, x2, y2, { single: true, width: 1.3 }); s.text(x2 + (anchor === 'end' ? -6 : 6), y2, text, { size: 12, anchor, rot: 0 }); };
  call(322, 44, 260, 30, 'peg holes: it hangs on the tool wall', 'end');
  call(304, 74, 260, 78, 'manner: nothrow', 'end');
  call(340, 110, 260, 126, 'centre: what the tool looks at', 'end');
  call(374, 44, 480, 30, 'stars: the tier', 'start');
  call(440, 110, 480, 90, 'rim colour repeats the tier', 'start');
  call(442, 158, 480, 150, 'corner: what it hands back (a lamp: bool)', 'start');
  s.text(370, 192, a.full, { size: 11, mono: true, rot: 0 });
  write('symbols/sheets/award-anatomy.svg', s.svg({ title: 'How to read an award card', bg: PAPER }));
}

// -------------------------------------------------------------- examples.cpp
{
  let cpp = `// Generated by tools/build.mjs. Every code example of the design language,
// so that the compiler can confirm each one:
//   node spike/scripts/run-node.mjs planning/design-language/data/examples.cpp
#include <meta>
using namespace std::meta;
${PREAMBLE}extern shop::Point pt;

// Everything that can be inside a bubble.
`;
  entities.forEach((e, i) => { cpp += `constexpr std::meta::info e${i} = ${e.code};\nstatic_assert(${e.check}(e${i}));  // ${e.name}\n`; });
  cpp += '\n// Operators and syntax.\n';
  for (const e of syntax) cpp += `// ${e.title}\n${e.code}\n`;
  cpp += `
// Claims made in the README.
static_assert(type_of(bases_of(^^shop::Point, ctx)[0]) == ^^shop::Base);  // the bracket leads to the pallet
const int nailed = 1;
struct Nailed { void f() const; void g(); };
static_assert(is_const(^^const int) && is_const(^^nailed) && is_const(^^Nailed::f) && !is_const(^^Nailed::g));
static_assert(is_const_type(^^const int));
static_assert(parent_of(^^shop::Point::x) == ^^shop::Point);
static_assert(!has_parent(^^::));
static_assert(is_type(^^shop::Coord) && is_namespace(^^alias));  // aliases count as what they name
constexpr auto engraved = std::define_static_array(nonstatic_data_members_of(^^shop::Point, ctx));
static_assert(engraved.size() == 3);  // x, y and flags; the unnamed bit-field is not a data member
typename [: ^^int :] spliced_once = 1;
typename [: ^^int :] spliced_twice = 2;  // the bubble is not used up
`;
  cpp += '\n// The spelling of every operator stamp.\n';
  for (const [name, sym] of OPERATOR_STAMPS) cpp += `static_assert(symbol_of(${name}) == "${sym}");\n`;
  cpp += '\n// Every award names a function that exists.\n';
  for (const a of awards) if (!a.of && a.overloads === 1 && !['extract'].includes(a.name)) cpp += `static_assert(is_function(^^${a.full}) || is_function_template(^^${a.full}));\n`;
  write('data/examples.cpp', cpp);
}

// ---------------------------------------------------------------- markdown
const md = (s) => String(s).replace(/\|/g, '\\|');
// GitHub shrinks a picture in a table to make room for text. Non-breaking
// spaces in the header keep the picture column at least px wide.
const wide = (label, px) => label + '&nbsp;'.repeat(Math.max(0, Math.ceil((px - label.length * 9.5) / 4)));
const code = (s) => '`' + String(s).replace(/\|/g, '\\|') + '`';
{
  let t = `# What can be inside a bubble\n\n<!-- Generated by tools/build.mjs from data/entities.mjs. Do not edit by hand. -->\n\nEach picture shows the thing as it stands in the workshop and its symbol inside a bubble. The arrow says how it gets there: \`^^\` where the thing can be named, "tool" where only a std::meta function can produce it.\nThe "how to get it" column is real code: every line is checked by the compiler through [data/examples.cpp](data/examples.cpp).\n\n${entities.length} kinds in ${ENTITY_GROUPS.length} groups.\n`;
  for (const g of ENTITY_GROUPS) {
    t += `\n## ${g.title}\n\n${g.blurb}\n\n| ${wide('Symbol', 180)} | What | How to get it in a bubble | What the symbol shows |\n|---|---|---|---|\n`;
    for (const e of entities.filter((x) => x.group === g)) t += `| <img src="${e.file}" width="180" alt="${e.name}"> | **${md(e.name)}** | ${code(e.code)} | ${md(e.shows)} |\n`;
  }
  t += `\n## What cannot be inside a bubble\n\nThe compiler rejects each of these; see [data/rejected.cpp](data/rejected.cpp).\n\n| Attempt | Why not | In the game |\n|---|---|---|\n| \`^^(1 + 2)\`, \`^^42\` | \`^^\` takes a name, not an expression. | Use the value wand \`reflect_constant\`. |\n| \`^^f\` where \`f\` is overloaded | A bubble holds one thing, not an overload set. | Pick one from \`members_of\`. |\n| \`^^Point::Point\` | A constructor cannot be named this way. | Constructors turn up in \`members_of\`. |\n| \`^^Ts\` for a pack \`Ts\` | A pack is many things. | Expand it: \`{^^Ts...}\`. |\n`;
  write('entities.md', t);
}
{
  let t = `# Operators and syntax\n\n<!-- Generated by tools/build.mjs from data/operators.mjs. Do not edit by hand. -->\n\nEvery code line below is checked by the compiler through [data/examples.cpp](data/examples.cpp).\n`;
  for (const g of SYNTAX_GROUPS) {
    t += `\n## ${g.title}\n`;
    for (const e of syntax.filter((x) => x.group === g)) t += `\n### ${e.title}\n\n<img src="${e.file}" height="110" alt="${e.title}">\n\n\`\`\`cpp\n${e.code}\n\`\`\`\n\n${e.text}\n`;
  }
  t += `\n## A trap worth a puzzle\n\n\`^^int && x\` does not mean "the bubble for int, and x". The compiler reads the longest type it can, so it sees \`^^int&&\` (a bubble for an rvalue reference) followed by \`x\`. Put the bubble in parentheses: \`(^^int == r) && x\`.\n\n## Operator stamps\n\n\`operator_of\` hands back one of ${OPERATOR_STAMPS.length} stamps, the enumerators of \`std::meta::operators\`. \`symbol_of\` gives the spelling shown on the stamp.\n\n<img src="symbols/sheets/operator-stamps.svg" alt="Operator stamps">\n`;
  write('operators.md', t);
}
{
  let t = `# Awards: one tool for every std::meta function\n\n<!-- Generated by tools/build.mjs from data/awards.mjs. Do not edit by hand. -->\n\n${awards.length} awards in ${GROUPS.length} groups. The list is checked against GCC's \`<meta>\` header ([data/meta-functions.tsv](data/meta-functions.tsv)): the build fails if a function has no award or an award names a function that does not exist.\n\nHow to read a card is explained in the [README](README.md#awards). Cards are shown here in bronze.\n\n| Group | Awards |\n|---|---|\n`;
  for (const g of GROUPS) t += `| [${g.title}](#${g.title.toLowerCase().replace(/[^a-z0-9 ]/g, '').replace(/ /g, '-')}) | ${g.awards.length} |\n`;
  for (const g of GROUPS) {
    t += `\n## ${g.title}\n\n${g.blurb}\n\n| ${wide('Card', 84)} | Function | What it does | What the card shows |\n|---|---|---|---|\n`;
    for (const a of awards.filter((x) => x.group === g)) t += `| <img src="${a.file}" width="84" alt="${a.name}"> | ${code(a.sig)}<br>→ ${code(a.ret)}${a.of ? `<br>member of ${code(a.of)}` : ''}${STD_ONLY.has(a.name) ? '<br>in namespace `std`' : ''}${a.overloads > 1 ? `<br>${a.overloads} overloads` : ''} | ${md(a.does)} | ${md(a.idea)} |\n`;
  }
  write('awards.md', t);
}

// ----------------------------------------------------------------- gallery
{
  const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;');
  let h = `<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Design language gallery</title>
<style>
@font-face{font-family:"Patrick Hand";src:url(../../game/fonts/PatrickHand-Regular.ttf) format("truetype");}
body{margin:0;padding:24px;background:${PAPER};color:${INK};font-family:${FONT};}
h1{font-size:28px;margin:0 0 4px}h2{font-size:22px;margin:40px 0 4px;border-bottom:2px solid ${INK};padding-bottom:4px}h3{font-size:17px;margin:26px 0 2px}
p{margin:4px 0 12px;max-width:70ch}nav a{margin-right:14px;color:${INK}}
.grid{display:flex;flex-wrap:wrap;gap:10px}
figure{margin:0;text-align:center}figcaption{font:11px ui-monospace,Menlo,monospace;max-width:128px;overflow-wrap:anywhere}
.ent figcaption{max-width:230px;font-size:12px}
.scene{margin:10px 0 22px}.scene pre{font:13px ui-monospace,Menlo,monospace;background:#fff;border:1.5px solid ${INK};border-radius:8px;padding:8px 12px;display:inline-block;margin:6px 0}
img{max-width:100%}
</style>
<h1>Design language gallery</h1><p>First draft. Everything on this page is generated by <code>tools/build.mjs</code>.</p>
<nav><a href="#entities">In the bubble</a><a href="#operators">Operators</a><a href="#awards">Awards</a><a href="#figure">The figure</a><a href="#sheets">Sheets</a></nav>
<h2 id="entities">What can be inside a bubble (${entities.length})</h2>`;
  for (const g of ENTITY_GROUPS) {
    h += `<h3>${esc(g.title)}</h3><p>${esc(g.blurb)}</p><div class="grid ent">`;
    for (const e of entities.filter((x) => x.group === g)) h += `<figure title="${esc(e.shows)}"><img src="${e.file}" width="230" height="116" alt=""><figcaption>${esc(e.name)}</figcaption></figure>`;
    h += '</div>';
  }
  h += `<h2 id="operators">Operators and syntax (${syntax.length})</h2>`;
  for (const g of SYNTAX_GROUPS) {
    h += `<h3>${esc(g.title)}</h3>`;
    for (const e of syntax.filter((x) => x.group === g)) h += `<div class="scene"><strong>${esc(e.title)}</strong><br><img src="${e.file}" alt=""><br><pre>${esc(e.code)}</pre><p>${esc(e.text)}</p></div>`;
  }
  h += `<h3>Operator stamps</h3><img src="symbols/sheets/operator-stamps.svg" alt="">`;
  h += `<h2 id="awards">Awards (${awards.length})</h2><p>How to read a card:</p><img src="symbols/sheets/award-anatomy.svg" alt=""><p>The four states:</p><img src="symbols/sheets/award-tiers.svg" alt="">`;
  for (const g of GROUPS) {
    h += `<h3>${esc(g.title)} (${g.awards.length})</h3><p>${esc(g.blurb)}</p><div class="grid">`;
    for (const a of awards.filter((x) => x.group === g)) h += `<figure title="${esc(a.does)}"><img src="${a.file}" width="120" height="124" alt=""><figcaption>${esc(a.name)}</figcaption></figure>`;
    h += '</div>';
  }
  h += `<h2 id="figure">The figure</h2><p>A drop of soapy water with floating eyebrows. Raised, the eyebrows are the ^^ operator.</p><img src="symbols/figure/anatomy.svg" alt=""><br><img src="symbols/figure/operator.svg" alt=""><h3>The ^^ moment</h3><img src="symbols/figure/reflect.svg" alt=""><br><img src="symbols/figure/storyboard-reflect.svg" alt=""><h3>Expressions</h3><img src="symbols/figure/expressions.svg" alt=""><h3>Poses</h3><img src="symbols/figure/poses.svg" alt=""><h3>Sizes</h3><img src="symbols/figure/sizes.svg" alt=""><h3>Animations</h3><div class="grid ent">`;
  for (const [id, title, , , , text] of ANIMATIONS) h += `<figure title="${esc(text)}"><img src="symbols/figure/${id}.svg" width="220" height="240" alt=""><figcaption>${esc(title)}</figcaption></figure>`;
  h += '</div><h3>Storyboards</h3>';
  for (const b of ['jump', 'wiggle', 'brow-wave', 'spin', 'not-yet']) h += `<img src="symbols/figure/storyboard-${b}.svg" alt=""><br>`;
  h += `<h2 id="sheets">Sheets</h2><h3>Palette</h3><img src="symbols/sheets/palette.svg" alt=""><h3>Vocabulary</h3><img src="symbols/sheets/vocabulary.svg" alt=""></html>`;
  write('catalog.html', h);
}

console.log(`${entities.length} entities, ${syntax.length} syntax scenes, ${awards.length} awards, ${Object.keys(G).length + Object.keys(OUT).length} glyphs`);
