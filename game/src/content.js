// @ts-check
// SPDX-License-Identifier: GPL-3.0-or-later
// Copyright (C) 2026 Andreas Buhr. Part of The Reflection Workshop; see LICENSE.txt.
// What the game teaches: for each skill a short lesson and the templates of
// its orders. Titles, prerequisites, corners and example code come from the
// curriculum (planning/curriculum/data/skills.mjs), which stays the one list
// of skills.
//
// Every order that these templates can produce is compiled by
// game/tools/check-orders.mjs: the answer must be accepted, and the empty gap
// and the starting text of a "fix" must be rejected.

import { SKILLS, AREAS, PATH } from '../../planning/curriculum/data/skills.mjs';

/** @typedef {import('./orders.js').Template} Template */
/** @typedef {{ id: string, area: string, title: string, can: string, needs: string[], code: string, trap?: string, since?: string }} Skill */

// ---- the teaching order (the same rule as planning/curriculum/tools/build.mjs)
/** @type {Map<string, Skill>} */
export const SKILL = new Map(SKILLS.map((/** @type {Skill} */ s) => [s.id, s]));
/** @type {Skill[]} */
export const ORDER = (() => {
  /** @type {string[]} */
  const ids = [];
  const place = (/** @type {string} */ id) => {
    if (ids.includes(id)) return;
    for (const n of /** @type {Skill} */ (SKILL.get(id)).needs) place(n);
    ids.push(id);
  };
  for (const id of PATH) place(id);
  for (const s of SKILLS) place(s.id);
  return ids.map((id) => /** @type {Skill} */ (SKILL.get(id)));
})();
/** @type {{ id: string, title: string, blurb: string }[]} */
export const CORNERS = AREAS;

// ---- things to vary ------------------------------------------------------
const TYPES = ['int', 'double', 'char', 'bool', 'long', 'float'];
const STRUCTS = [
  { name: 'Point', fields: [['int', 'x'], ['int', 'y']], values: ['3', '4'] },
  { name: 'Size', fields: [['int', 'width'], ['int', 'height']], values: ['30', '20'] },
  { name: 'Gear', fields: [['int', 'teeth'], ['double', 'radius']], values: ['12', '2.5'] },
  { name: 'Crate', fields: [['int', 'id'], ['double', 'weight'], ['bool', 'sealed']], values: ['7', '1.5', 'true'] },
  { name: 'Plank', fields: [['double', 'length'], ['double', 'width'], ['int', 'grade']], values: ['2.5', '0.5', '2'] },
];
const ENUMS = [
  { name: 'Color', items: ['red', 'green', 'blue'] },
  { name: 'Wood', items: ['oak', 'pine', 'birch', 'ash'] },
  { name: 'Mode', items: ['idle', 'cutting', 'sanding'] },
  { name: 'Fit', items: ['loose', 'snug', 'tight', 'stuck', 'welded'] },
];
/** @param {typeof STRUCTS[number]} s */
const body = (s) => s.fields.map(([t, n]) => `${t} ${n};`).join(' ');
/** @param {typeof STRUCTS[number]} s */
const decl = (s) => `struct ${s.name} { ${body(s)} };`;
/** @param {typeof ENUMS[number]} e */
const edecl = (e) => `enum class ${e.name} { ${e.items.join(', ')} };`;
const KEY = 'constexpr auto key = std::meta::access_context::unchecked();';
/** Each struct with each of its first two members. */
const MEMBERS = STRUCTS.flatMap((s) => [0, 1].map((i) => ({ s, i, f: s.fields[i][1], val: s.values[i] })));
/** Each enum with its first and its last enumerator. */
const ITEMS = ENUMS.flatMap((e) => [0, e.items.length - 1].map((i) => ({ e, i, item: e.items[i] })));
const WORLDS = [
  { ns: 'shop', cls: 'Crate', v: 'total', f: 'add' },
  { ns: 'yard', cls: 'Plank', v: 'stock', f: 'cut' },
  { ns: 'store', cls: 'Shelf', v: 'count', f: 'sort' },
];
/** @param {typeof WORLDS[number]} w */
const world = (w) => `namespace ${w.ns} {\n  struct ${w.cls} { int id; };\n  int ${w.v} = 0;\n  int ${w.f}(int a, int b);\n}`;
const TYPE_PAIRS = [['int', 'long'], ['double', 'float'], ['char', 'bool'], ['long', 'int'], ['float', 'double']];
/** @param {string} T */
const ident = (T) => T.replace(/ /g, '_');
/** Structs whose members can be added up, with an object of each and the sum. */
const SUMS = [STRUCTS[0], STRUCTS[1], STRUCTS[2], STRUCTS[4]].map((s) => ({
  s, obj: `${s.name}{${s.values.join(', ')}}`, sum: String(s.values.reduce((a, v) => a + Number(v), 0)),
}));
/** Classes with private members first, then public ones. */
const VAULTS = [
  { name: 'Safe', priv: ['secret', 'code'], pub: ['open'] },
  { name: 'Vault', priv: ['code', 'pin'], pub: ['label', 'size'] },
  { name: 'Locker', priv: ['combo', 'owner'], pub: ['number', 'row', 'floor'] },
];
/** @param {typeof VAULTS[number]} v @param {string} [more] a line inside the public part */
const vdecl = (v, more) => `class ${v.name} {\n  ${v.priv.map((n) => `int ${n};`).join(' ')}\n public:\n  ${v.pub.map((n) => `int ${n};`).join(' ')}\n${more ? `${more}\n` : ''}};`;
const STRANGER = 'std::meta::access_context::unprivileged()';
/** @param {typeof VAULTS[number]} v */
const memberAt = (v) => `consteval std::meta::info member(std::size_t i) {\n  return nonstatic_data_members_of(^^${v.name}, key)[i];\n}`;
const TPLS = [
  { name: 'Box', arg: 'int', other: 'long' },
  { name: 'Shelf', arg: 'double', other: 'float' },
  { name: 'Tag', arg: 'char', other: 'bool' },
];
/** @param {typeof TPLS[number]} t */
const tdecl = (t) => `template <class T> struct ${t.name} { T value; };`;
/** The member loop over a class: its two lines. @param {string} of the bubble of the class */
const memberLoop = (of) => ['  template for (constexpr std::meta::info m :', `      std::define_static_array(nonstatic_data_members_of(${of}, key)))`];

/** A namespace with two types, one variable and three functions. */
const YARDS = [
  { ns: 'shop', types: ['Crate', 'Lid'], v: 'total', fns: ['add', 'cut', 'sort'] },
  { ns: 'yard', types: ['Plank', 'Beam'], v: 'stock', fns: ['saw', 'plane', 'stack'] },
  { ns: 'store', types: ['Shelf', 'Hook'], v: 'count', fns: ['fill', 'tidy', 'label'] },
];
/** @param {typeof YARDS[number]} y */
const yard = (y) => `namespace ${y.ns} {\n  struct ${y.types[0]} { int id; };\n  struct ${y.types[1]} { };\n  int ${y.v} = 0;\n`
  + `  int ${y.fns[0]}(int a, int b);\n  int ${y.fns[1]}(int a);\n  int ${y.fns[2]}(int a);\n}`;
const ALIASES = [{ a: 'Coord', t: 'int' }, { a: 'Weight', t: 'double' }, { a: 'Flag', t: 'bool' }];
const ALIASES4 = [...ALIASES, { a: 'Id', t: 'long' }];
const FUNCS = [
  { f: 'add', ret: 'int', decl: 'constexpr int add(int a, int b = 2) { return a + b; }', params: [['int', 'a', false], ['int', 'b', true]] },
  { f: 'cut', ret: 'double', decl: 'constexpr double cut(double length, int pieces = 2) { return length / pieces; }',
    params: [['double', 'length', false], ['int', 'pieces', true]] },
  { f: 'fits', ret: 'bool', decl: 'constexpr bool fits(int width, long height, char grade = 1) { return width * height < grade; }',
    params: [['int', 'width', false], ['long', 'height', false], ['char', 'grade', true]] },
];
const ORDINAL = ['first', 'second', 'third'];
/** Classes with one or two bases. */
const FAMILIES = [
  { cls: 'Robot', bases: ['Base'], fields: ['power', 'speed'] },
  { cls: 'Saw', bases: ['Tool'], fields: ['teeth'] },
  { cls: 'Drill', bases: ['Machine', 'Named'], fields: ['depth', 'speed'] },
  { cls: 'Wheel', bases: ['Part', 'Tagged'], fields: ['spokes'] },
];
/** @param {typeof FAMILIES[number]} f */
const fdecl = (f) => `${f.bases.map((b, i) => `struct ${b} { int ${i ? 'tag' : 'id'}; };`).join('\n')}\n`
  + `struct ${f.cls} : ${f.bases.join(', ')} { ${f.fields.map((n) => `int ${n};`).join(' ')} };`;
/** Classes with one data member and two member functions. */
const MACHINES = [
  { name: 'Robot', field: 'power', init: '1', fns: ['boost', 'rest'] },
  { name: 'Lathe', field: 'speed', init: '3', fns: ['spin', 'slow'] },
  { name: 'Press', field: 'force', init: '9', fns: ['push', 'lift'] },
];
/** @param {typeof MACHINES[number]} m @param {boolean} [ctor] with a constructor that somebody wrote */
const mdecl = (m, ctor = false) => `struct ${m.name} {\n  int ${m.field} = ${m.init};\n`
  + (ctor ? `  constexpr ${m.name}(int v) : ${m.field}(v) {}\n` : '')
  + `  constexpr int ${m.fns[0]}(int n) const { return ${m.field} + n; }\n  constexpr int ${m.fns[1]}(int n) const { return ${m.field} - n; }\n};`;
const OWN_HEAD = 'consteval std::size_t own_functions(std::meta::info type) {\n  return std::ranges::count_if(members_of(type, key), [](std::meta::info m) {';
const PAIR = 'template <class A, class B> struct Pair { A first; B second; };';
const SAMPLE = { int: '7', double: '2.5', char: "'x'", long: '7', float: '2.5f', bool: 'true' };
const TT_HEAD = 'consteval std::meta::info tuple_of_members(std::meta::info type) {\n  std::vector<std::meta::info> types;';
const TT_LOOP = '  for (std::meta::info m : nonstatic_data_members_of(type, key)) types.push_back(type_of(m));';
const TT_RET = '  return substitute(^^std::tuple, types);';
/** @param {typeof STRUCTS[number]} s */
const tupleOf = (s) => `std::tuple<${s.fields.map(([t]) => t).join(', ')}>`;
/** Aggregates with two members that have defaults. */
const OPTS = [
  { name: 'Options', a: 'width', aT: 'int', aD: '0', aS: '40', b: 'bold', bT: 'bool', bD: 'false', bS: 'true' },
  { name: 'Label', a: 'size', aT: 'int', aD: '12', aS: '18', b: 'italic', bT: 'bool', bD: 'false', bS: 'true' },
  { name: 'Cut', a: 'depth', aT: 'int', aD: '1', aS: '5', b: 'angle', bT: 'int', bD: '90', bS: '45' },
];
/** @param {typeof OPTS[number]} o */
const odecl = (o) => `struct ${o.name} { ${o.aT} ${o.a} = ${o.aD}; ${o.bT} ${o.b} = ${o.bD}; };`;
const SPECS = [['int', 'width'], ['double', 'weight'], ['bool', 'sealed'], ['char', 'grade']];

/** Named constants. */
const CONSTS = [{ n: 'limit', v: '5' }, { n: 'width', v: '40' }, { n: 'teeth', v: '12' }];
/** Two constants and a function that hands back the bubble of one of them. */
const PICKS = [
  { a: 'low', av: '1', b: 'high', bv: '9' },
  { a: 'small', av: '2', b: 'large', bv: '80' },
  { a: 'thin', av: '3', b: 'thick', bv: '30' },
];
/** @param {typeof PICKS[number]} p */
const pdecl = (p) => `constexpr int ${p.a} = ${p.av};\nconstexpr int ${p.b} = ${p.bv};\n`
  + `consteval std::meta::info pick(bool one) { return one ? ^^${p.a} : ^^${p.b}; }`;
/** Values to put into a bubble, with their types. */
const VALS = [{ lit: '42', t: 'int' }, { lit: '7', t: 'int' }, { lit: "'x'", t: 'char' }, { lit: '2.5', t: 'double' }, { lit: 'true', t: 'bool' }];
/** The member descriptions of a struct, one line each. @param {typeof STRUCTS[number]} s @param {number} [from] @param {number} [to] */
const specLines = (s, from = 0, to = s.fields.length) => s.fields.slice(from, to).map(([t, n]) => `    data_member_spec(^^${t}, {.name = "${n}"}),`).join('\n');
/** The use of a built struct: an object and a check of its last member. @param {typeof STRUCTS[number]} s */
const builtUse = (s) => `constexpr ${s.name} made{${s.values.join(', ')}};\nstatic_assert(made.${s.fields[s.fields.length - 1][1]} == ${s.values[s.values.length - 1]});`;
/** A function that throws for numbers it cannot divide, and one that catches. */
const DIVS = [{ d: 2, word: 'half' }, { d: 3, word: 'third' }, { d: 5, word: 'fifth' }];
/** @param {typeof DIVS[number]} v */
const thrower = (v) => `consteval int checked_${v.word}(int n) {\n  if (n % ${v.d} != 0) throw n;\n  return n / ${v.d};\n}`;
/** @param {typeof DIVS[number]} v */
const catcher = (v) => `consteval int ${v.word}_or_zero(int n) {\n  try { return checked_${v.word}(n); } catch (int) { return 0; }\n}`;
/** A marker type, a type with data, and a class whose members carry them. */
const MARKS = [
  { mark: 'Hidden', data: 'Scale', field: 'factor', cls: 'Sensor', m1: 'raw', m2: 'height', val: '100' },
  { mark: 'Skip', data: 'Column', field: 'index', cls: 'Record', m1: 'cache', m2: 'price', val: '3' },
  { mark: 'Secret', data: 'Limit', field: 'max', cls: 'Account', m1: 'pin', m2: 'balance', val: '500' },
];
/** @param {typeof MARKS[number]} k */
const kdecl = (k) => `struct ${k.mark} {};\nstruct ${k.data} { int ${k.field}; };\n`
  + `struct ${k.cls} { [[=${k.mark}{}]] int ${k.m1}; [[=${k.data}{${k.val}}]] double ${k.m2}; int plain; };`;
/** Annotated members: a struct, the member, the value pinned on it. */
const NOTED = [
  { s: 'Field', m: 'width', v: '3' },
  { s: 'Column', m: 'price', v: '2' },
  { s: 'Knob', m: 'level', v: '11' },
];
/** A tool that refuses, the thing it refuses, and what to ask first. */
const REFUSALS = [
  { tool: 'identifier_of', bad: '^^int', why: 'int has no name of its own' },
  { tool: 'parent_of', bad: '^^::', why: 'the global namespace has no parent' },
  { tool: 'template_arguments_of', bad: '^^Point', why: 'Point was not cut with a stencil' },
  { tool: 'type_of', bad: '^^int', why: 'a type has no type' },
];
const TWICE = 'template <class T> constexpr T twice(T v) { return v + v; }';

/** A namespace with one constant, and a second namespace with a constant of the same name. */
const NSC = [
  { ns: 'shop', c: 'limit', v: '5', other: 'yard', ov: '12' },
  { ns: 'yard', c: 'length', v: '12', other: 'store', ov: '30' },
  { ns: 'store', c: 'rows', v: '8', other: 'shop', ov: '3' },
];
/** @param {typeof NSC[number]} k */
const nsdecl = (k) => `namespace ${k.ns} { constexpr int ${k.c} = ${k.v}; }`;
/** @param {typeof NSC[number]} k */
const nsboth = (k) => `${nsdecl(k)}\nnamespace ${k.other} { constexpr int ${k.c} = ${k.ov}; }`;
/** One template of each kind. */
const KT = [
  { name: 'Box', tool: 'is_class_template', kind: 'a class template', decl: 'template <class T> struct Box { T value; };' },
  { name: 'twice', tool: 'is_function_template', kind: 'a function template', decl: TWICE },
  { name: 'width_of', tool: 'is_variable_template', kind: 'a variable template', decl: 'template <class T> constexpr int width_of = sizeof(T);' },
  { name: 'Pointer', tool: 'is_alias_template', kind: 'an alias template', decl: 'template <class T> using Pointer = T*;' },
];
const KT_ALL = KT.map((k) => k.decl).join('\n');
const KT_YARD = 'namespace tools {\n  template <class T> struct Bin { T item; };\n  template <class T> struct Tray { T item; };\n'
  + '  template <class T> constexpr T twice(T v) { return v + v; }\n  struct Crate { int id; };\n}';
/** Classes with two non-static data members and one or two static ones. */
const STATICS = [
  { name: 'Robot', fields: ['power', 'speed'], statics: ['count'] },
  { name: 'Lamp', fields: ['watts', 'volts', 'hours'], statics: ['made', 'sold'] },
  { name: 'Nail', fields: ['length', 'gauge'], statics: ['boxes'] },
];
/** @param {typeof STATICS[number]} c */
const stdecl = (c) => `struct ${c.name} {\n  ${c.fields.map((n) => `int ${n};`).join(' ')}\n  ${c.statics.map((n) => `static int ${n};`).join(' ')}\n};`;
/** Classes with a bit-field, a member with a default initializer and a mutable member. */
const FLAGS = [
  { name: 'Flags', bit: 'on', init: 'n', mut: 'cache' },
  { name: 'Switch', bit: 'up', init: 'steps', mut: 'seen' },
  { name: 'Valve', bit: 'open', init: 'turns', mut: 'reads' },
];
/** @param {typeof FLAGS[number]} f */
const fldecl = (f) => `struct ${f.name} { unsigned ${f.bit} : 1; int ${f.init} = 3; mutable int ${f.mut}; };`;
const DETAILS = [
  { tool: 'is_bit_field', key: 'bit', what: 'declared with a width' },
  { tool: 'has_default_member_initializer', key: 'init', what: 'given a starting value' },
  { tool: 'is_mutable_member', key: 'mut', what: 'declared mutable' },
];
const PACKED = 'struct Packed {\n  unsigned a : 1; unsigned b : 1; unsigned c : 1;\n  int n = 3; int m = 4;\n  mutable int cache;\n};';
/** Classes with two operators and one ordinary function. */
const OPC = [
  { name: 'Vec', fn: 'length', ops: [['+', 'op_plus'], ['-', 'op_minus']],
    decl: 'struct Vec {\n  int x;\n  constexpr Vec operator+(const Vec& o) const { return {x + o.x}; }\n'
      + '  constexpr Vec operator-(const Vec& o) const { return {x - o.x}; }\n  constexpr int length() const { return x; }\n};' },
  { name: 'Money', fn: 'euros', ops: [['*', 'op_star'], ['==', 'op_equals_equals']],
    decl: 'struct Money {\n  int cents;\n  constexpr Money operator*(int k) const { return {cents * k}; }\n'
      + '  constexpr bool operator==(const Money& o) const { return cents == o.cents; }\n  constexpr int euros() const { return cents / 100; }\n};' },
];
/** Classes with one const and one non-const member function. */
const BOTS = [
  { name: 'Robot', field: 'power', c: 'boost', m: 'charge' },
  { name: 'Lathe', field: 'speed', c: 'reading', m: 'spin' },
  { name: 'Press', field: 'force', c: 'gauge', m: 'pump' },
];
/** @param {typeof BOTS[number]} b */
const botdecl = (b) => `struct ${b.name} {\n  int ${b.field} = 1;\n  constexpr int ${b.c}(int n) const { return ${b.field} + n; }\n`
  + `  constexpr void ${b.m}(int n) { ${b.field} += n; }\n};`;

/** A base class with a pure virtual, a virtual and a plain function, and a final class derived from it. */
const SHAPES = [
  { base: 'Shape', sub: 'Square', pure: 'area', virt: 'cost', plain: 'name', own: 'side' },
  { base: 'Tool', sub: 'Drill', pure: 'run', virt: 'noise', plain: 'label', own: 'depth' },
  { base: 'Joint', sub: 'Dovetail', pure: 'strength', virt: 'glue', plain: 'kind', own: 'pins' },
];
/** @param {typeof SHAPES[number]} h */
const shbase = (h) => `struct ${h.base} {\n  virtual int ${h.pure}() const = 0;\n  virtual int ${h.virt}() const { return 1; }\n`
  + `  int ${h.plain}() const { return 0; }\n  virtual ~${h.base}() = default;\n};`;
/** @param {typeof SHAPES[number]} h */
const shdecl = (h) => `${shbase(h)}\nstruct ${h.sub} final : ${h.base} {\n  int ${h.pure}() const override { return 2; }\n`
  + `  int ${h.own}() const { return 3; }\n};`;
/** Classes whose functions are declared in six different ways. */
const GADGETS = [
  { name: 'Gadget', run: 'run', stop: 'stop', lock: 'lock' },
  { name: 'Clamp', run: 'grip', stop: 'release', lock: 'bend' },
  { name: 'Winch', run: 'pull', stop: 'slack', lock: 'cut' },
];
/** @param {typeof GADGETS[number]} g */
const gdecl = (g) => `struct ${g.name} {\n  bool operator==(const ${g.name}&) const = default;\n  explicit operator bool() const { return true; }\n`
  + `  operator int() const { return 1; }\n  void ${g.run}() noexcept {}\n  void ${g.stop}() {}\n  void ${g.lock}() = delete;\n};`;
/** Variables that differ in lifetime and linkage. */
const STORE = 'int total = 0;\nstatic int hidden = 0;\nthread_local int per_thread = 0;\nconstexpr int limit = 5;\n'
  + 'namespace { int unnamed = 0; }\nstruct Counter { static int made; int n; };';
const STORE_NAMES = [
  { plain: 'total', stat: 'hidden', thr: 'per_thread' },
  { plain: 'stock', stat: 'cache', thr: 'scratch' },
  { plain: 'sold', stat: 'drafts', thr: 'tally' },
];
/** @param {typeof STORE_NAMES[number]} n */
const stvars = (n) => `int ${n.plain} = 0;\nstatic int ${n.stat} = 0;\nthread_local int ${n.thr} = 0;`;
/** Classes to measure: padding, bit-fields. */
const MIXED = 'struct Mixed { char c; double d; };';
const TRIO = 'struct Trio { char a; char b; int c; double d; };';
const DIALS = [
  { name: 'Dials', fields: [['on', 1], ['level', 3], ['mode', 4]] },
  { name: 'Lights', fields: [['red', 2], ['green', 2], ['blue', 4]] },
  { name: 'Gate', fields: [['open', 1], ['speed', 5], ['side', 2]] },
];
/** @param {typeof DIALS[number]} d */
const dialdecl = (d) => `struct ${d.name} { ${d.fields.map(([n, w]) => `unsigned ${n} : ${w};`).join(' ')} int n; };`;
/** A class and one that derives from it. */
const HEIRS = [
  { base: 'Base', sub: 'Robot', bf: 'id', sf: 'power' },
  { base: 'Tool', sub: 'Drill', bf: 'id', sf: 'depth' },
  { base: 'Shape', sub: 'Square', bf: 'corners', sf: 'side' },
];
/** @param {typeof HEIRS[number]} h */
const heirdecl = (h) => `struct ${h.base} { int ${h.bf}; };\nstruct ${h.sub} : ${h.base} { int ${h.sf}; };`;
/** Classes with one constructor that needs arguments. */
const BUILT = [
  { name: 'Bolt', params: [['int', 'length'], ['double', 'width']] },
  { name: 'Hinge', params: [['char', 'grade'], ['bool', 'left']] },
  { name: 'Rope', params: [['double', 'length'], ['double', 'width'], ['int', 'strands']] },
];
/** @param {typeof BUILT[number]} b */
const builtdecl = (b) => `struct ${b.name} { ${b.name}(${b.params.map(([t, n]) => `${t} ${n}`).join(', ')}); };`;
/** @param {typeof BUILT[number]} b */
const builtlist = (b) => `{${b.params.map(([t]) => `^^${t}`).join(', ')}}`;
/** Functions that are only declared: what goes in, what comes out. */
const CALLS = [
  { name: 'mill', ret: 'double', params: [['int', 'rpm'], ['int', 'depth']] },
  { name: 'cut', ret: 'int', params: [['double', 'length'], ['int', 'times']] },
  { name: 'fits', ret: 'bool', params: [['char', 'grade'], ['double', 'gap']] },
];
/** @param {typeof CALLS[number]} c */
const calldecl = (c) => `${c.ret} ${c.name}(${c.params.map(([t, n]) => `${t} ${n}`).join(', ')});`;
/** @param {typeof CALLS[number]} c */
const calllist = (c) => `{${c.params.map(([t]) => `^^${t}`).join(', ')}}`;
/** What the tools that count are asked. @type {Record<string, { ask: string }>} */
const COUNTERS = {
  tuple_size: { ask: 'How many elements does the type hold?' },
  variant_size: { ask: 'How many alternatives does the variant have?' },
  rank: { ask: 'How many dimensions does the array type have?' },
};
/** Types that differ in what they are like. */
const PROPS = 'struct Point { int x; int y; };\nstruct Locked { Locked(int); int n; };\nstruct Nothing {};\n'
  + 'struct Shape { virtual int area() const = 0; };\nenum class Color { red, green, blue };\nenum Plain { one, two };';

// ---- lessons ---------------------------------------------------------------
/** @type {Record<string, string[]>} */
export const LESSONS = {
  'reflect-type': [
    'Everything in this workshop happens while the compiler works. Nothing here runs later.',
    'Put two carets in front of a type and you get a reflection of it: a value of type std::meta::info that stands for the type. In the workshop it is a soap bubble with the type inside.',
    'The bubble is a constant. Keep it in a constexpr variable.',
  ],
  'info-compare': [
    'Two bubbles are equal when they hold the same thing. Compare them with == and !=.',
    'One thing to watch: after a type, && is read as part of the type. ^^long && ... means long&&. Put parentheses around each comparison.',
  ],
  'reflect-named': [
    '^^ takes anything that has a name: a class, a variable, a function, a namespace.',
    'It takes the name, not a use of it. ^^add is the function; ^^add(1, 2) is an error.',
    'The global namespace has no name. Its bubble is ^^::',
  ],
  'reflect-member': [
    'Members have names too. Write the qualified name: ^^Point::x.',
    'No object is involved. The bubble holds the member of the class, not the x of one particular point.',
    'Enumerators work the same way: ^^Color::red.',
  ],
  'identifier-of': [
    'Your first tool. identifier_of reads the name tag of whatever is in the bubble and hands the name back as a std::string_view.',
    'You can call it without std::meta:: in front. Its argument lives in that namespace, so the compiler finds the function there.',
  ],
  'splice-type': [
    'The splice frame [: :] is the way back. Put a bubble in the frame and you get the thing it stands for.',
    'A bubble with a type in it gives a type: [:r:] x = 1; declares an int if r holds int. The bubble is not used up.',
    'Where the compiler expects an expression, such as inside sizeof( ) or in a template argument, say typename first: sizeof(typename [:r:]).',
  ],
  'splice-value': [
    'The frame gives back whatever the bubble holds. A variable gives the variable, a function gives the function, an enumerator gives its value.',
    '[:^^limit:] is limit. [:f:](1, 2) calls the function in bubble f.',
  ],
  'splice-member': [
    'A bubble with a data member does nothing alone: a member needs an object.',
    'Write the frame after the dot: piece.[:m:] reads the member in bubble m from piece.',
    'This is the heart of most reflection code. The member is chosen by a value, not by a name typed into the program.',
  ],
  'compile-time-only': [
    'A bubble bursts at the door. std::meta::info exists only while the compiler works, never in the running program.',
    'So a bubble may be kept in a constexpr variable, or be a local variable of a function that only the compiler runs. An ordinary variable is refused.',
  ],
  'consteval-fn': [
    'Since C++20 a function can be marked consteval: every call is computed by the compiler, and the function does not exist at run time.',
    'That is exactly what a function needs if it takes or returns bubbles. Most of your reflection code will live in consteval functions.',
  ],
  'constexpr-vector': [
    'Since C++20 the compiler can use std::vector and std::string while it evaluates. Nearly every tool hands back a std::vector<std::meta::info>.',
    'But memory that the compiler allocated must be given back before the evaluation ends. So a vector cannot be kept in a constexpr variable.',
    'Use it on the spot and keep only the result: a size, an element, a bool.',
  ],
  'data-members': [
    'nonstatic_data_members_of opens a class and lists its data members, in the order they were declared.',
    'It wants a key as its second argument. The key says whose access rights apply. std::meta::access_context::unchecked() is the master key: it sees private members too.',
    'Members of base classes are not in the list.',
  ],
  'template-for': [
    'C++26 has a loop that the compiler unrolls: template for. The body is compiled once per element, so each element may have its own type.',
    'It walks over a tuple, an array, a span, or a list in braces. With constexpr in front, the loop variable is a constant in each copy of the body.',
  ],
  'define-static-array': [
    'You cannot keep a vector, and template for cannot walk over one either. std::define_static_array carries a list out: it copies the elements to a place that stays and hands back a std::span over them.',
    'The span may be kept in a constexpr variable. Note the namespace: std, not std::meta.',
  ],
  'enumerators-of': [
    'enumerators_of lists the enumerators of an enum, in the order they were declared.',
    'It takes no key. Enumerators cannot be private.',
  ],
  'enum-to-name': [
    'Now the tools come together. Walk over the enumerators with template for. Each one is a constant in its copy of the body, so it can go into the splice frame.',
    'Compare the value with [:e:]. When it matches, identifier_of(e) is its name.',
    'This is the first thing reflection gives you that C++ never could: an enumerator that knows its own name.',
  ],
  'loop-members': [
    'Now the member loop: the pattern most reflection code is built on. List the data members, carry the list out, and walk over it with template for.',
    'In each copy of the body the loop variable m is a constant, so it can go into the splice frame: p.[:m:] is the member of p that this copy is about.',
    'Two things must be right: constexpr in front of the loop variable, and std::define_static_array around the list.',
  ],
  'loop-any-type': [
    'So far the class was written into the loop. Make the function a template, and ^^T is the bubble of whatever class comes in.',
    'One function now serves every class. The compiler writes a copy for each type that is used, and unrolls the loop in each copy.',
  ],
  'null-info': [
    'std::meta::info{} is the empty bubble: a reflection that stands for nothing.',
    'It is equal only to itself. Use it the way you use nullptr: as the answer "there is none".',
    'A bubble with void in it is not empty. void is a type.',
  ],
  'member-by-name': [
    'Inside a consteval function everything happens in the workshop. So an ordinary for loop may walk over the list there, and ordinary variables may hold bubbles.',
    'Write the search like that: compare identifier_of with the name, and return the bubble that fits. Return the empty bubble when none does.',
    'The splice stands at the call: p.[:member_named(^^Point, "y"):]. There the result is a constant, and the frame takes it.',
  ],
  'define-static-string': [
    'A std::string that the compiler built cannot leave the workshop, any more than a vector can.',
    'std::define_static_string copies the text to a place that stays and hands back a const char* to it, with a zero at the end. That pointer may be kept, and the running program can print it.',
    'Like its sibling for lists it lives in std, not in std::meta.',
  ],
  'names-table': [
    'The two carrying tools together give a table that lives in the running program: the names of all members of a class.',
    'In a consteval function, collect one const char* per member in a vector, each made by std::define_static_string. Then carry the vector itself out with std::define_static_array.',
    'What comes back is a std::span<const char* const>. A program can walk over it at run time, long after the bubbles are gone.',
  ],
  'name-to-enum': [
    'The way back: from a name to the enumerator. Walk over the enumerators as before, but compare the names, and return the spliced value.',
    'A name may fit no enumerator. std::optional says so: return std::nullopt at the end.',
    'Written as a template with ^^E, one function serves every enum.',
  ],
  'keys': [
    'There are three keys. unchecked() is the master key: it opens everything.',
    'unprivileged() is the key of a stranger: it shows only what is public.',
    'current() has the rights of the place where it is written. Inside a member function of the class it shows the private members too. Outside it shows what a stranger sees.',
  ],
  'access-of-member': [
    'Every member has a lock. is_public, is_protected and is_private tell which one.',
    'is_accessible asks the practical question: does this key open this member?',
    'From outside you cannot write ^^ in front of a private member: the name itself is locked away. Take the bubble from the list that the master key opens.',
  ],
  'ranges-on-info': [
    'The lists are ordinary vectors, so the algorithms of std::ranges work on them: count_if, any_of, find_if.',
    'The test can be a lambda that takes a bubble. It can also be a tool itself: std::ranges::count_if(list, std::meta::is_public). Write std::meta:: out here. The tool is passed along, not called, so the compiler does not find it through its argument.',
    'To get a list back, filter and collect: list | std::views::filter(test) | std::ranges::to<std::vector>().',
  ],
  'members-of': [
    'members_of lists everything that is declared in a class or in a namespace: data members, functions, types and more. It takes a key, like the other openers.',
    'For a class the list is longer than you think. Constructors, the destructor and the assignment operators are members too, also those that nobody wrote.',
    'So members_of is nearly always followed by a test that picks what is wanted, such as std::meta::is_function.',
  ],
  'reflect-template': [
    '^^ takes the name of a template too. ^^Box is the template itself: the stencil, not something cut with it.',
    '^^Box<int> is one specialization, a class like any other. The two bubbles are different.',
    'Function templates are the same: ^^twice is the template, ^^twice<int> is one function.',
  ],  'kinds-basic': [
    'A bubble can hold many kinds of things. A handful of tools tell which: is_type, is_variable, is_function, is_namespace.',
    'Each takes a bubble and answers true or false. is_type says yes to a class, to an enum and to int alike.',
    'They are the tests to hand to count_if or filter when a list holds mixed things, as the list of members_of does.',
  ],
  'kinds-alias': [
    'An alias is a thing of its own. After using Coord = int; the bubble ^^Coord holds the alias, not int. So ^^Coord == ^^int is false.',
    'is_type_alias tells an alias from the real thing. is_type still says yes: an alias of a type counts as a type.',
    'dealias peels the alias off, all layers at once, and hands back what is underneath. On a thing that is no alias it changes nothing.',
    'Namespaces have aliases too: is_namespace_alias asks, and dealias peels again.',
  ],
  'parent-of': [
    'parent_of goes one step outward: from a member to its class, from a class or a variable to the namespace it is declared in.',
    'The steps end at the global namespace, written ^^::. It has no parent, and asking for it is an error. has_parent asks first.',
    'A thing that is declared nowhere, such as int, has no parent either.',
  ],
  'type-of': [
    'type_of hands back the type of a thing, as a bubble: of a variable, of a data member, of an enumerator.',
    'The type of a function is its whole signature. For int add(int, int) it is ^^int(int, int), not ^^int.',
    'A type has no type. type_of(^^int) is an error.',
  ],
  'function-parts': [
    'A function comes apart. return_type_of hands back what comes out. parameters_of lists what goes in, one bubble for each parameter.',
    'A parameter bubble answers type_of and identifier_of, like a variable.',
    'has_default_argument tells whether the caller may leave the parameter out.',
  ],
  'bases-of': [
    'bases_of lists the direct bases of a class. It opens the class, so it takes a key.',
    'What it lists are not the base classes. Each bubble holds a relationship: "Robot derives from Base". That is why bases_of(^^Robot, key)[0] == ^^Base is false.',
    'type_of gets from the relationship to the base class. The relationship itself knows more, for instance whether it is public or virtual.',
    'subobjects_of lists both together: first the bases, then the data members.',
  ],
  'member-functions': [
    'members_of lists every function of a class: the ones you wrote, and the constructors, the destructor and the assignment operators that the compiler added.',
    'is_function says yes to all of them. is_special_member_function says yes to the six that every class has: default, copy and move constructor, copy and move assignment, destructor.',
    'A constructor that takes arguments of your own is not special. is_constructor catches it. To keep only the functions that are called by name, leave out both.',
  ],
  'template-parts': [
    'A specialization such as Box<int> comes apart into the template and its arguments.',
    'template_of hands back the stencil: ^^Box. template_arguments_of lists what filled the holes, one bubble each.',
    'has_template_arguments asks first. The stencil alone has none, and a plain class has none. Asking those for their arguments is an error.',
  ],
  'substitute': [
    'substitute is the opposite of taking apart: it fills a template with arguments and hands back the specialization. substitute(^^Box, {^^int}) is ^^Box<int>.',
    'Its use: inside a consteval function the argument is only a bubble in a parameter. Box<t> cannot be written there, and a parameter cannot be spliced. substitute builds the class from the bubbles.',
    'The arguments are a list, so a vector that was filled in a loop works too. can_substitute asks first whether the arguments fit.',
  ],
  'members-to-tuple': [
    'Two tools together turn a class into a tuple type: collect type_of of every data member in a vector, then substitute the vector into std::tuple.',
    'The result is a bubble. Spliced with typename [: ... :] it is a type like any other.',
    'This is the pattern behind most generated types: walk the members, collect bubbles, substitute.',
  ],
  'designated-init': [
    'Since C++20 an aggregate can be initialized by naming its members: Options o{.bold = true};',
    'A member that is not named keeps its default member initializer, or is set to zero.',
    'Unlike in C, the names must come in the order of the declaration.',
    'Some tools of reflection take their options this way, which is why it is taught here.',
  ],
  'data-member-spec': [
    'A class can be built at compile time. The first step is a description of each member it shall have.',
    'data_member_spec(^^int, {.name = "width"}) writes such a description: the type as a bubble, then options that are given by name.',
    'The result is a bubble that holds a description, not a member. is_data_member_spec says yes to it. type_of and identifier_of read it.',
  ],  'consteval-block': [
    'A consteval block is written consteval { ... }. It stands where a declaration can stand: in a file, in a namespace, in a class.',
    'Its statements run once, at compile time, when the compiler reaches that place. Nothing of it is left in the program.',
    'An exception that leaves the block stops the compilation, so a block can guard things. The tools that add something to the program work only inside one.',
  ],
  'define-aggregate': [
    'define_aggregate completes a class that was only declared. It takes the bubble of the class and a list of member descriptions.',
    'It adds something to the program, so it may only be called inside a consteval block.',
    'After the block the class is complete. It is used like a class written by hand, and reflection sees its members.',
  ],
  'reflect-limits': [
    '^^ takes a name: of a type, a variable, a function, a namespace, a template, a member. It does not take a value or an expression. ^^5 and ^^(a + b) are errors.',
    'A named constant is fine. ^^limit holds the variable limit, not the value 5: another constant with the same value gives another bubble.',
    '^^ also refuses a name that stands for several functions. With two functions called area, ^^area does not say which one is meant.',
  ],
  'reflect-constant': [
    'std::meta::reflect_constant(42) puts a value into a bubble. Write std::meta:: in front: the argument is a plain value, so the compiler does not find the tool through it.',
    'Spliced, the bubble gives the value back: [:v:] is 42. Two bubbles that hold equal values of the same type are equal.',
    'type_of tells the type of the value. Values in bubbles are what the list of template arguments holds for a number, such as the 3 of std::array<int, 3>.',
  ],
  'splice-needs-constant': [
    'A splice is resolved while the compiler reads the code. So the bubble in it must be a constant at that place: a constexpr variable, or a call that can be worked out right there.',
    'A function parameter is never a constant inside the function. Not even in a consteval function: its body is compiled once, before any call.',
    'So a function hands the bubble back, and the splice stands outside, where the result is a constant. Inside the function the tools do the work: they take a parameter gladly.',
  ],
  'extract': [
    'extract<T>(r) takes the value out of a bubble and hands it back as a T. It is a function call, not a splice, so it works on a parameter inside a consteval function.',
    'T must be the type of the value. extract<int> from a bubble that holds a double is refused.',
    'It reads a constant variable as well: extract<int>(^^limit) is 5.',
  ],
  'annotations': [
    'An annotation pins a value on a declaration: [[=3]] int width; The = makes it an annotation. Without it the brackets would hold an attribute.',
    'annotations_of lists the annotations of a thing, one bubble each. extract takes the value out.',
    'The value can be a number, an enumerator, or a small struct of your own. The compiler does nothing with it: it is there for your own code to read.',
  ],
  'annotations-typed': [
    'Plain numbers as annotations collide: is 3 a width or a priority? Give every kind of annotation a type of its own, often an empty struct: struct Hidden {};',
    'annotations_of_with_type(m, ^^Hidden) lists only the annotations of that type. If the list is not empty, the member carries the mark.',
    'A type with members carries data: [[=Scale{100}]]. extract<Scale> hands the whole value back.',
  ],
  'constexpr-exceptions': [
    'Since C++26 throw, try and catch work during a constant evaluation.',
    'An exception that is caught inside the evaluation is ordinary control flow. One that leaves it is a compile error, and the compiler says what was thrown.',
    'This is how the tools of reflection refuse a question: they throw.',
  ],
  'has-identifier': [
    'Not everything has a name of its own. identifier_of refuses a thing without one, and the refusal stops the compilation.',
    'has_identifier asks first. int has none: it is a keyword, not an identifier. Box<int> has none: only the template Box carries the name.',
    'A parameter that was left unnamed has none, and neither has the global namespace.',
  ],
  'meta-exception': [
    'When a tool of reflection cannot answer, it throws a std::meta::exception. Left alone, that stops the compilation.',
    'Caught inside a consteval function, it can be read: what() gives the reason as text, from() the tool that refused, as a bubble.',
    'Better than catching is asking first: has_identifier before identifier_of, has_parent before parent_of, has_template_arguments before template_arguments_of.',
  ],
  'splice-template': [
    'A bubble that holds a template can be spliced too, and then filled by hand: typename [:t:]<int> is Box<int>.',
    'For a function template the word in front is template: template [:t:]<int>(4) calls twice<int>(4).',
    'The word tells the compiler what the < behind the splice means. At the start of a declaration at file level only a type can stand, so typename may be left out there. Inside an expression it is needed.',
  ],
  'splice-namespace': [
    'A bubble that holds a namespace can be spliced in front of ::. If ns holds shop, [:ns:]::limit is shop::limit.',
    'A namespace alias can be made from a bubble too: namespace again = [:ns:];',
    'A spliced namespace stands where the name of a namespace stands, nowhere else.',
  ],
  'info-template-param': [
    'std::meta::info can be the type of a template parameter: template <std::meta::info R>. The argument is a bubble: size_via<^^int>.',
    'Inside the template a template parameter is a constant. So R can be spliced there, which a function parameter cannot.',
    'This is the way to hand a bubble to code that has to splice it.',
  ],
  'display-string': [
    'display_string_of gives a readable description of anything, also where identifier_of refuses: of int, of Box<int>.',
    'The wording is up to the compiler. It is for messages. Never compare it with a fixed text.',
    'Since C++26 the message of a static_assert may be computed, from a std::string for instance. That is the place for a description.',
  ],
  'source-location': [
    'source_location_of tells where a thing was declared. It hands back a std::source_location, with line(), column() and file_name().',
    'It is for messages that point at the declaration which is wrong.',
    'A thing that is declared nowhere, such as int, gives an empty location: line 0.',
  ],
  'kinds-template': [
    'is_template says yes to every stencil. Four tools tell which kind: is_class_template, is_function_template, is_variable_template, is_alias_template.',
    'A specialization is not a template. Box<int> was cut with a stencil, but it is a class: is_template(^^Box<int>) is false.',
    'A concept is declared like a template and counts as one. is_concept picks it out.',
  ],
  'where-am-i': [
    'Three tools tell where the code itself stands: std::meta::current_function(), current_class() and current_namespace().',
    'Each hands back a bubble: the function, the class or the namespace around the place where the call is written.',
    'They take no argument, so the compiler does not find them through one. Write std::meta:: in front.',
  ],
  'static-members': [
    'nonstatic_data_members_of leaves the static members out. static_data_members_of lists those. Both take a key.',
    'is_static_member and is_nonstatic_data_member ask about one member.',
    'is_class_member and is_namespace_member tell where a thing belongs: in a class, or directly in a namespace.',
  ],
  'member-details': [
    'Three tools look closer at a data member. is_bit_field: was it declared with a width, as in unsigned on : 1?',
    'has_default_member_initializer: does the declaration give it a starting value, as in int n = 3?',
    'is_mutable_member: may it be changed in a const object?',
  ],
  'complete-type': [
    'A class that is only declared can be reflected, but not opened. nonstatic_data_members_of refuses an incomplete class.',
    'is_complete_type asks first.',
    'Inside its own body a class is not complete yet. A class that waits for define_aggregate is incomplete until the block has run.',
  ],
  'value-object-variable': [
    'Three things are easily mixed up. A variable is the declaration with its name. An object is the storage that it names. A value is what a constant holds.',
    'constant_of gets from a constant variable to its value: constant_of(^^limit) equals std::meta::reflect_constant(5).',
    'object_of gets from a variable to its object: object_of(^^total) equals std::meta::reflect_object(total). is_variable, is_object and is_value tell the three apart.',
  ],
  'operators': [
    'An operator function has no identifier. operator_of tells which operator it overloads, as a value of the enum std::meta::operators: op_plus, op_minus, op_star, op_equals_equals and many more.',
    'symbol_of turns such a value into its spelling: "+".',
    'is_operator_function asks whether a function is one. The assignment operators that the compiler adds are operator functions too.',
  ],
  'is-const': [
    'is_const answers for three kinds of things. For a type: is it const? For a variable: is its type const? For a member function: was it declared const?',
    'constexpr makes a variable const, so is_const says yes to a constexpr int.',
    'For a pointer the question is about the pointer itself. const int* is not const; int* const is.',
  ],
  'virtual': [
    'Four tools read what a class hierarchy says. is_virtual: may a derived class replace the function? is_pure_virtual: was it declared with = 0?',
    'is_override says yes to a function that replaces one of a base class, also when the word override is not written. Such a function is virtual too.',
    'is_final asks whether a class is closed to further deriving. It also answers for a virtual function that was declared final.',
  ],
  'how-declared': [
    'Four tools read how a function was declared. is_deleted: with = delete. is_defaulted: with = default. is_noexcept: with the promise not to throw. is_explicit: a constructor or a conversion that never happens silently.',
    'is_user_provided says yes to a function that was declared by hand and is neither defaulted nor deleted where it is first declared.',
    'A constructor has no name to put behind ^^. Find it in members_of, with is_constructor. A conversion function has a name: operator bool, for example.',
  ],
  'storage-linkage': [
    'How long does a variable live? has_static_storage_duration: as long as the program. has_thread_storage_duration: as long as its thread. has_automatic_storage_duration: until its block ends.',
    'From where can its name be seen? has_external_linkage: from other files too. has_internal_linkage: from this file only, as with static or inside an unnamed namespace. has_linkage: one of the two.',
    'A constant at namespace level has internal linkage, also without the word static. A local variable has no linkage at all.',
  ],
  'size-of': [
    'size_of measures a type in bytes, as sizeof does. It also takes a data member, and needs no object for that.',
    'alignment_of is the twin of alignof. bit_size_of measures in bits: 32 for an int with this compiler, and the declared width for a bit-field.',
    'A bit-field has no size in whole bytes. size_of refuses it; ask bit_size_of.',
  ],
  'offset-of': [
    'offset_of tells where a data member starts inside its class. It hands back a std::meta::member_offset, which holds two numbers: bytes and bits.',
    'bytes counts whole bytes from the start of the object. bits is what remains, and is zero unless the member is a bit-field. total_bits() gives both as one number.',
    'The compiler leaves gaps so that every member is aligned. An int behind a single char starts at byte 4, not at byte 1.',
  ],
  'traits-twins': [
    'Every type trait of <type_traits> has a twin that takes a bubble. std::is_pointer_v<T> becomes is_pointer_type(^^T): the same name with _type at the end, and a call instead of angle brackets.',
    'The twin is an ordinary function. It can stand in a loop and take a type that is only known as a bubble.',
    'It takes a type and nothing else. For a member, ask type_of first.',
  ],
  'traits-properties': [
    'Many twins ask what a type is like: is_aggregate_type, is_trivially_copyable_type, is_scoped_enum_type, is_polymorphic_type, is_empty_type and more.',
    'is_const_type and is_const look alike. is_const_type takes only a type. is_const also takes a variable or a member function.',
    'So is_const(^^limit) is fine, and is_const_type(^^limit) is refused. is_const_type(type_of(^^limit)) asks the same in two steps.',
  ],
  'traits-two': [
    'Some twins take two types. is_same_type(^^A, ^^B) is std::is_same_v<A, B>.',
    'That is not the same as ==. An alias and the type it names are two different bubbles: ^^Coord == ^^int is false, while is_same_type(^^Coord, ^^int) is true.',
    'is_base_of_type takes the base first, is_convertible_type the source first: the order of the traits they come from.',
  ],
  'traits-counting': [
    'Some traits give a number instead of yes or no. Their twins keep the name of the trait, without _type at the end: rank, extent, tuple_size, variant_size.',
    'rank counts the dimensions of an array type. extent gives the length along one dimension. The dimension is the second argument and counts from 0.',
    'tuple_size counts the elements of a tuple, a pair or a std::array. variant_size counts the alternatives of a variant.',
  ],
  'traits-many-args': [
    'A trait like std::is_constructible_v<T, Args...> takes any number of types. Its twin takes them as one list in braces: is_constructible_type(^^Point, {^^int, ^^int}).',
    'An empty list asks about no arguments at all. is_default_constructible_type asks the same and needs no list.',
    'is_invocable_type takes the type of the thing to call, then the list of argument types.',
  ],
  'cutters': [
    'The traits that change a type have twins too. std::remove_const_t<T> becomes remove_const(^^T). These keep the name of the trait and hand back a bubble.',
    'remove_reference, remove_pointer, remove_cvref, remove_extent, add_pointer, add_const, decay, make_unsigned and underlying_type work the same way.',
    'To use the result as a type again, splice it: typename [:add_pointer(^^int):] p = nullptr;',
  ],
  'cutters-many': [
    'Some cutters take more than one type. common_type takes a list. invoke_result takes the type of the thing to call and a list of argument types.',
    'tuple_element and variant_alternative take the index first, then the type.',
    'A call whose only argument is a braced list needs std::meta:: in front. The list gives the compiler nothing to find the tool by.',
  ],
};

// ---- orders ----------------------------------------------------------------
/** @param {typeof ENUMS[number]} e */
const nameOf = (e) => ({
  head: `${edecl(e)}\nconstexpr std::string_view name_of(${e.name} value) {`,
  loop: `  template for (constexpr std::meta::info e : std::define_static_array(enumerators_of(^^${e.name})))`,
  test: `    if (value == [:e:]) return identifier_of(e);`,
  tail: `  return "";\n}\nstatic_assert(name_of(${e.name}::${e.items[e.items.length - 1]}) == "${e.items[e.items.length - 1]}");\nstatic_assert(name_of(${e.name}::${e.items[0]}) == "${e.items[0]}");`,
});

/** @type {Record<string, Template[]>} */
export const TEMPLATES = {
  'reflect-type': [
    {
      form: 'write', vary: TYPES, make: (T) => ({
        ask: `A customer wants the type ${T} in a bubble.`,
        includes: ['<type_traits>'],
        pre: 'constexpr std::meta::info r = ', post: ';',
        after: `static_assert(std::is_same_v<typename [:r:], ${T}>);`,
        answer: `^^${T}`,
        hints: ['Two carets in front of the type.', 'The reflection operator: ^^'],
      }),
    },
    {
      form: 'predict', vary: TYPES, make: (T) => ({
        ask: 'What is the type of a bubble? Write it out.',
        includes: ['<type_traits>'],
        pre: `static_assert(std::is_same_v<decltype(^^${T}), `, post: '>);',
        answer: 'std::meta::info',
        hints: ['It lives in namespace std::meta.', 'std::meta::info'],
      }),
    },
    {
      form: 'fix', vary: TYPES, make: (T) => ({
        ask: `This bubble for ${T} will not blow. Repair the line.`,
        includes: ['<type_traits>'],
        start: `constexpr std::meta::info r = ^${T};`,
        after: `static_assert(std::is_same_v<typename [:r:], ${T}>);`,
        answer: `constexpr std::meta::info r = ^^${T};`,
        hints: ['One caret alone is the xor operator.', 'The reflection operator has two carets: ^^'],
      }),
    },
  ],

  'info-compare': [
    {
      form: 'predict', vary: [['int', 'int'], ['int', 'long'], ['char', 'char'], ['double', 'float'], ['bool', 'bool'], ['long', 'long long']], make: ([A, B]) => ({
        ask: 'Do the two bubbles hold the same thing? Answer true or false.',
        pre: `static_assert((^^${A} == ^^${B}) == `, post: ');',
        answer: String(A === B),
        hints: ['Two bubbles are equal when they hold the same type.', A === B ? 'true' : 'false'],
      }),
    },
    {
      form: 'write', vary: [...TYPE_PAIRS, ['int', 'int'], ['char', 'char']], make: ([A, B]) => ({
        ask: `Are ${A} and ${B} the same type? Let the compiler decide: compare two bubbles.`,
        includes: ['<type_traits>'],
        pre: 'constexpr bool same = ', post: ';',
        after: `static_assert(same == std::is_same_v<${A}, ${B}>);`,
        answer: `^^${A} == ^^${B}`,
        uses: ['^^'],
        hints: ['Blow a bubble for each type and compare them.', 'operator== on two reflections'],
      }),
    },
    {
      form: 'fix', vary: TYPE_PAIRS, make: ([A, B]) => ({
        ask: 'The compiler misreads this line. Repair it without changing what it means.',
        start: `constexpr bool ok = ^^${A} != ^^${B} && ^^${A} == ^^${A};`,
        after: 'static_assert(ok);',
        answer: `constexpr bool ok = (^^${A} != ^^${B}) && (^^${A} == ^^${A});`,
        uses: ['^^'],
        hints: [`After a type, && is read as part of the type: ${B}&&.`, 'Parentheses around each comparison'],
      }),
    },
  ],

  'reflect-named': [
    {
      form: 'write',
      vary: WORLDS.flatMap((w) => [
        { w, what: 'the class', target: `${w.ns}::${w.cls}`, is: 'is_type', name: w.cls },
        { w, what: 'the variable', target: `${w.ns}::${w.v}`, is: 'is_variable', name: w.v },
        { w, what: 'the function', target: `${w.ns}::${w.f}`, is: 'is_function', name: w.f },
        { w, what: 'the namespace', target: w.ns, is: 'is_namespace', name: w.ns },
      ]),
      make: ({ w, what, target, is, name }) => ({
        ask: `Put ${what} ${target} in a bubble.`,
        before: world(w),
        pre: 'constexpr std::meta::info r = ', post: ';',
        after: `static_assert(std::meta::${is}(r) && std::meta::identifier_of(r) == "${name}");`,
        answer: `^^${target}`,
        hints: ['^^ takes anything that has a name.', 'The reflection operator ^^ and the qualified name'],
      }),
    },
    {
      form: 'write', vary: WORLDS, make: (w) => ({
        ask: 'Put the global namespace in a bubble: the one without a name.',
        before: world(w),
        pre: 'constexpr std::meta::info r = ', post: ';',
        after: `static_assert(r == std::meta::parent_of(^^${w.ns}));`,
        answer: '^^::',
        hints: ['The global namespace is written with the scope operator alone.', '^^::'],
      }),
    },
    {
      form: 'fix', vary: WORLDS, make: (w) => ({
        ask: 'The customer wants the function itself in the bubble, not a call of it. Repair the line.',
        before: world(w),
        start: `constexpr std::meta::info r = ^^${w.ns}::${w.f}(1, 2);`,
        after: `static_assert(std::meta::is_function(r));`,
        answer: `constexpr std::meta::info r = ^^${w.ns}::${w.f};`,
        hints: ['^^ takes a name, not an expression.', 'Leave out the call'],
      }),
    },
  ],

  'reflect-member': [
    {
      form: 'write', vary: MEMBERS, make: ({ s, f }) => ({
        ask: `Put the member ${f} of ${s.name} in a bubble. No object is needed.`,
        before: decl(s),
        pre: 'constexpr std::meta::info m = ', post: ';',
        after: `static_assert(std::meta::identifier_of(m) == "${f}" && std::meta::parent_of(m) == ^^${s.name});`,
        answer: `^^${s.name}::${f}`,
        hints: ['Use the qualified name of the member.', `^^ and Class::member`],
      }),
    },
    {
      form: 'write', vary: ITEMS, make: ({ e, item }) => ({
        ask: `Put the enumerator ${item} in a bubble.`,
        before: edecl(e),
        pre: 'constexpr std::meta::info m = ', post: ';',
        after: `static_assert(std::meta::is_enumerator(m) && std::meta::identifier_of(m) == "${item}");`,
        answer: `^^${e.name}::${item}`,
        hints: ['An enumerator has a qualified name too.', '^^ and Enum::enumerator'],
      }),
    },
    {
      form: 'fix', vary: MEMBERS, make: ({ s, f }) => ({
        ask: 'A bubble holds the member of the class, not the member of one object. Repair the line.',
        before: `${decl(s)}\n${s.name} piece{};`,
        start: `constexpr std::meta::info m = ^^piece.${f};`,
        after: `static_assert(std::meta::identifier_of(m) == "${f}" && std::meta::parent_of(m) == ^^${s.name});`,
        answer: `constexpr std::meta::info m = ^^${s.name}::${f};`,
        hints: ['Name the member through its class.', '^^ and Class::member'],
      }),
    },
  ],

  'identifier-of': [
    {
      form: 'write', vary: MEMBERS, make: ({ s, f }) => ({
        ask: 'The customer wants the name of whatever is in the bubble, as text.',
        includes: ['<string_view>'],
        before: decl(s),
        pre: 'consteval std::string_view name(std::meta::info r) { return ', post: '; }',
        after: `static_assert(name(^^${s.name}) == "${s.name}");\nstatic_assert(name(^^${s.name}::${f}) == "${f}");`,
        answer: 'identifier_of(r)',
        hints: ['There is a tool that reads the name tag.', 'identifier_of'],
      }),
    },
    {
      form: 'predict', vary: MEMBERS, make: ({ s, f }) => ({
        ask: 'What does the name tag read?',
        before: decl(s),
        pre: `static_assert(identifier_of(^^${s.name}::${f}) == `, post: ');',
        answer: `"${f}"`,
        hints: ['The name as it was declared, without the class.', `"${f}"`],
      }),
    },
    {
      form: 'fix', vary: MEMBERS, make: ({ s, f }) => ({
        ask: 'The tool takes a bubble. Repair the line.',
        includes: ['<string_view>'],
        before: decl(s),
        start: `constexpr std::string_view name = identifier_of(${s.name}::${f});`,
        after: `static_assert(name == "${f}");`,
        answer: `constexpr std::string_view name = identifier_of(^^${s.name}::${f});`,
        uses: ['identifier_of'],
        hints: ['Something is missing in front of the member.', 'The reflection operator ^^'],
      }),
    },
  ],

  'splice-type': [
    {
      form: 'write', vary: [['int', '7'], ['double', '2.5'], ['char', "'c'"], ['bool', 'true'], ['long', '40'], ['float', '1.5f']], make: ([T, init]) => ({
        ask: 'Declare value with the type that is in bubble r. Use the splice frame.',
        includes: ['<type_traits>'],
        before: `constexpr std::meta::info r = ^^${T};`,
        pre: '', post: ` value = ${init};`,
        after: `static_assert(std::is_same_v<decltype(value), ${T}>);`,
        answer: '[:r:]',
        uses: ['[:', ':]'],
        hints: ['Put the bubble into the frame.', 'The splice: [: r :]'],
      }),
    },
    {
      form: 'predict', vary: TYPES, make: (T) => ({
        ask: 'Which type does x have?',
        includes: ['<type_traits>'],
        before: `[:^^${T}:] x{};`,
        pre: 'static_assert(std::is_same_v<decltype(x), ', post: '>);',
        answer: T,
        hints: ['The frame gives back what the bubble holds.', T],
      }),
    },
    {
      form: 'fix', vary: TYPES, make: (T) => ({
        ask: 'Inside sizeof( ) the compiler takes the frame for an expression. Tell it that a type comes.',
        before: `constexpr std::meta::info r = ^^${T};`,
        start: 'constexpr auto size = sizeof([:r:]);',
        after: `static_assert(size == sizeof(${T}));`,
        answer: 'constexpr auto size = sizeof(typename [:r:]);',
        uses: ['[:', ':]'],
        hints: ['One keyword in front of the frame.', 'typename [: r :]'],
      }),
    },
  ],

  'splice-value': [
    {
      form: 'write',
      vary: [{ f: 'add', body: 'a + b', a: 3, b: 4, res: 7 }, { f: 'mul', body: 'a * b', a: 3, b: 4, res: 12 }, { f: 'sub', body: 'a - b', a: 9, b: 4, res: 5 }, { f: 'max_of', body: 'a > b ? a : b', a: 6, b: 8, res: 8 }],
      make: ({ f, body, a, b, res }) => ({
        ask: `Call the function in bubble f with ${a} and ${b}.`,
        before: `constexpr int ${f}(int a, int b) { return ${body}; }\nconstexpr std::meta::info f = ^^${f};`,
        pre: 'constexpr int result = ', post: ';',
        after: `static_assert(result == ${res});`,
        answer: `[:f:](${a}, ${b})`,
        uses: ['[:', ':]'],
        hints: ['The frame gives the function. Then call it as usual.', 'The splice: [: f :]( ... )'],
      }),
    },
    {
      form: 'predict', vary: [['limit', 5], ['stock', 12], ['width', 30], ['teeth', 24]], make: ([name, val]) => ({
        ask: 'The frame gives back the variable. What does the check compare with?',
        before: `constexpr int ${name} = ${val};`,
        pre: `static_assert([:^^${name}:] == `, post: ');',
        answer: String(val),
        hints: [`[:^^${name}:] is ${name} itself.`, String(val)],
      }),
    },
    {
      form: 'fill', vary: ITEMS, make: ({ e, item }) => ({
        ask: 'Fill the frame so that the check holds.',
        before: edecl(e),
        pre: 'static_assert([:', post: `:] == ${e.name}::${item});`,
        answer: `^^${e.name}::${item}`,
        hints: ['The frame needs a bubble with the enumerator in it.', '^^ and Enum::enumerator'],
      }),
    },
  ],

  'splice-member': [
    {
      form: 'write', vary: MEMBERS, make: ({ s, f, val }) => ({
        ask: 'Read the member in bubble m from piece.',
        before: `${decl(s)}\nconstexpr ${s.name} piece{${s.values.join(', ')}};\nconstexpr std::meta::info m = ^^${s.name}::${f};`,
        pre: 'constexpr auto v = ', post: ';',
        after: `static_assert(v == ${val});`,
        answer: 'piece.[:m:]',
        uses: ['[:', ':]'],
        hints: ['The frame goes where the name of the member would go.', 'object.[: m :]'],
      }),
    },
    {
      form: 'predict', vary: MEMBERS, make: ({ s, f, val }) => ({
        ask: 'Which value is read?',
        before: `${decl(s)}\nconstexpr ${s.name} piece{${s.values.join(', ')}};`,
        pre: `static_assert(piece.[:^^${s.name}::${f}:] == `, post: ');',
        answer: val,
        hints: [`piece.[:^^${s.name}::${f}:] is piece.${f}.`, val],
      }),
    },
    {
      form: 'fix', vary: MEMBERS, make: ({ s, f, val }) => ({
        ask: 'A member needs an object. Repair the line so that it reads from piece.',
        before: `${decl(s)}\nconstexpr ${s.name} piece{${s.values.join(', ')}};\nconstexpr std::meta::info m = ^^${s.name}::${f};`,
        start: 'constexpr auto v = [:m:];',
        after: `static_assert(v == ${val});`,
        answer: 'constexpr auto v = piece.[:m:];',
        uses: ['[:', ':]'],
        hints: ['Say which object the member is read from.', 'object.[: m :]'],
      }),
    },
  ],

  'compile-time-only': [
    {
      form: 'fix', vary: TYPES, make: (T) => ({
        ask: 'This variable would exist in the running program, and a bubble cannot. Repair the line.',
        start: `std::meta::info r = ^^${T};`,
        after: `static_assert(r == ^^${T});`,
        answer: `constexpr std::meta::info r = ^^${T};`,
        hints: ['Make it a constant that only the compiler sees.', 'constexpr'],
      }),
    },
    {
      form: 'write', vary: TYPES, make: (T) => ({
        ask: 'Put the bubble on a shelf where it may stay. Declare kept, with its type written out.',
        pre: '', post: ` kept = ^^${T};`,
        after: `static_assert(kept == ^^${T});`,
        answer: 'constexpr std::meta::info',
        uses: ['std::meta::info'],
        hints: ['A constant of the type of a bubble.', 'constexpr std::meta::info'],
      }),
    },
    {
      form: 'fill', vary: TYPES, make: (T) => ({
        ask: 'This function hands out a bubble. Which keyword keeps it inside the workshop?',
        pre: '', post: ` std::meta::info pick() { return ^^${T}; }`,
        after: `static_assert(pick() == ^^${T});`,
        answer: 'consteval',
        hints: ['The function must run only while the compiler works.', 'consteval'],
      }),
    },
  ],

  'consteval-fn': [
    {
      form: 'write', vary: TYPE_PAIRS, make: ([T, U]) => ({
        ask: `Finish the function: does the bubble hold the type ${T}?`,
        pre: `consteval bool is_${ident(T)}(std::meta::info r) { return `, post: '; }',
        after: `static_assert(is_${ident(T)}(^^${T}));\nstatic_assert(!is_${ident(T)}(^^${U}));`,
        answer: `r == ^^${T}`,
        hints: ['Compare the parameter with a bubble that you blow yourself.', 'operator== on two reflections'],
      }),
    },
    {
      form: 'fix', vary: TYPE_PAIRS, make: ([T, U]) => ({
        ask: 'This function takes a bubble, so only the compiler may call it. Repair the line.',
        start: `bool is_${ident(T)}(std::meta::info r) { return r == ^^${T}; }`,
        after: `static_assert(is_${ident(T)}(^^${T}));\nstatic_assert(!is_${ident(T)}(^^${U}));`,
        answer: `consteval bool is_${ident(T)}(std::meta::info r) { return r == ^^${T}; }`,
        hints: ['One keyword in front of the function.', 'consteval'],
      }),
    },
    {
      form: 'predict', vary: [3, 4, 6, 9], make: (k) => ({
        ask: 'Two functions that only the compiler may call. What comes out?',
        before: 'consteval int twice(int n) { return 2 * n; }\nconsteval int plus_one(int n) { return n + 1; }',
        pre: `static_assert(twice(plus_one(${k})) == `, post: ');',
        answer: String(2 * (k + 1)),
        hints: ['Work from the inside out.', String(2 * (k + 1))],
      }),
    },
  ],

  'constexpr-vector': [
    {
      form: 'predict', vary: [[[1, 2, 3], 1], [[4, 5], 2], [[7], 3], [[2, 4, 6, 8], 1]], make: ([list, pushes]) => ({
        ask: 'A vector, used by the compiler. How many elements does it have in the end?',
        includes: ['<vector>'],
        before: `consteval std::size_t count() {\n  std::vector<int> v{${list.join(', ')}};\n${Array.from({ length: pushes }, (_, i) => `  v.push_back(${i});`).join('\n')}\n  return v.size();\n}`,
        pre: 'static_assert(count() == ', post: ');',
        answer: String(list.length + pushes),
        hints: ['Count the elements in the braces, then the push_back calls.', String(list.length + pushes)],
      }),
    },
    {
      form: 'write', vary: [[1, 2, 3], [4, 5], [7, 8, 9, 10], [6, 2]], make: (list) => ({
        ask: 'The vector cannot be kept. Keep only its last number.',
        includes: ['<vector>'],
        before: `consteval std::vector<int> numbers() { return {${list.join(', ')}}; }`,
        pre: 'constexpr int last = ', post: ';',
        after: `static_assert(last == ${list[list.length - 1]});`,
        answer: 'numbers().back()',
        uses: ['numbers()'],
        hints: ['Call the function and take what you need in the same expression.', 'numbers().back()'],
      }),
    },
    {
      form: 'fix', vary: [[1, 2, 3], [4, 5], [7, 8, 9, 10], [6, 2]], make: (list) => ({
        ask: 'The compiler must give the memory of a vector back, so v cannot be kept. Keep only the size.',
        includes: ['<vector>'],
        before: `consteval std::vector<int> numbers() { return {${list.join(', ')}}; }`,
        start: 'constexpr std::vector<int> v = numbers();\nconstexpr std::size_t n = v.size();',
        after: `static_assert(n == ${list.length});`,
        answer: 'constexpr std::size_t n = numbers().size();',
        uses: ['numbers()'],
        hints: ['Do not keep the vector at all. Ask for the size in one expression.', 'numbers().size()'],
      }),
    },
  ],

  'data-members': [
    {
      form: 'write', vary: [[0, 3], [1, 4], [2, 3], [0, 4]], make: ([a, b]) => ({
        ask: 'How many data members has a class? The master key lies on the bench.',
        before: `${decl(STRUCTS[a])}\n${decl(STRUCTS[b])}\n${KEY}`,
        pre: 'consteval std::size_t count(std::meta::info type) { return ', post: '; }',
        after: `static_assert(count(^^${STRUCTS[a].name}) == ${STRUCTS[a].fields.length});\nstatic_assert(count(^^${STRUCTS[b].name}) == ${STRUCTS[b].fields.length});`,
        answer: 'nonstatic_data_members_of(type, key).size()',
        hints: ['A tool lists the data members. It takes the class and the key.', 'nonstatic_data_members_of'],
      }),
    },
    {
      form: 'write', vary: [['Safe', 'secret', 'open'], ['Vault', 'code', 'label'], ['Locker', 'combo', 'number']], make: ([cls, priv, pub]) => ({
        ask: 'Cut the master key: the one that also sees private members.',
        before: `class ${cls} {\n  int ${priv};\n public:\n  int ${pub};\n};`,
        pre: 'constexpr auto key = ', post: ';',
        after: `static_assert(nonstatic_data_members_of(^^${cls}, key).size() == 2);`,
        answer: 'std::meta::access_context::unchecked()',
        hints: ['Keys are made by std::meta::access_context.', 'std::meta::access_context::unchecked()'],
      }),
    },
    {
      form: 'predict', vary: MEMBERS, make: ({ s, i, f }) => ({
        ask: 'The members come in the order they were declared. Which name is this?',
        before: `${decl(s)}\n${KEY}`,
        pre: `static_assert(identifier_of(nonstatic_data_members_of(^^${s.name}, key)[${i}]) == `, post: ');',
        answer: `"${f}"`,
        hints: ['Count from zero.', `"${f}"`],
      }),
    },
    {
      form: 'predict', vary: STRUCTS, make: (s) => ({
        ask: 'How many? Careful: the list has only what the class declares itself.',
        before: `struct Base { int id; int owner; };\nstruct ${s.name} : Base { ${body(s)} };\n${KEY}`,
        pre: `static_assert(nonstatic_data_members_of(^^${s.name}, key).size() == `, post: ');',
        answer: String(s.fields.length),
        hints: ['Members of the base class are not in the list.', String(s.fields.length)],
      }),
    },
  ],

  'template-for': [
    {
      form: 'fill', vary: [[1, 2, 3], [4, 5, 6], [10, 20, 30], [2, 3, 5]], make: ([a, b, c]) => ({
        ask: 'The compiler unrolls this loop: one copy of the body per element. Which two words start it?',
        before: 'constexpr int sum() {\n  int s = 0;',
        pre: '  ', post: ` (constexpr int n : {${a}, ${b}, ${c}}) s += n;`,
        after: `  return s;\n}\nstatic_assert(sum() == ${a + b + c});`,
        answer: 'template for',
        hints: ['A for that is expanded like a template.', 'template for'],
      }),
    },
    {
      form: 'predict', vary: [[1, 2.5], [2, 0.5], [4, 1.5], [3, 0.25]], make: ([i, d]) => ({
        ask: 'Each element has its own type here. What comes out?',
        includes: ['<tuple>'],
        before: `constexpr double total() {\n  double s = 0;\n  template for (auto x : std::tuple{${i}, ${d}}) s += x;\n  return s;\n}`,
        pre: 'static_assert(total() == ', post: ');',
        answer: String(i + d),
        hints: ['The body runs once for the int and once for the double.', String(i + d)],
      }),
    },
    {
      form: 'fix', vary: [[1, 2.5], [2, 0.5], [4, 1.5], [3, 0.25]], make: ([i, d]) => ({
        ask: 'An ordinary for cannot walk over a tuple. Repair the line.',
        includes: ['<tuple>'],
        before: 'constexpr double total() {\n  double s = 0;',
        start: `  for (auto x : std::tuple{${i}, ${d}}) s += x;`,
        after: `  return s;\n}\nstatic_assert(total() == ${i + d});`,
        answer: `  template for (auto x : std::tuple{${i}, ${d}}) s += x;`,
        uses: ['template for'],
        hints: ['Let the compiler unroll the loop.', 'template for'],
      }),
    },
  ],

  'define-static-array': [
    {
      form: 'fill', vary: STRUCTS, make: (s) => ({
        ask: 'The list from the tool is a vector and cannot be kept. Which tool carries it out?',
        before: `${decl(s)}\n${KEY}`,
        pre: 'constexpr auto members = ', post: `(nonstatic_data_members_of(^^${s.name}, key));`,
        after: `static_assert(members.size() == ${s.fields.length});`,
        answer: 'std::define_static_array',
        hints: ['It defines an array that stays. It is in namespace std.', 'std::define_static_array'],
      }),
    },
    {
      form: 'fix', vary: STRUCTS, make: (s) => ({
        ask: 'A vector cannot be kept in a constexpr variable. Carry the list out.',
        before: `${decl(s)}\n${KEY}`,
        start: `constexpr auto members = nonstatic_data_members_of(^^${s.name}, key);`,
        after: `static_assert(members.size() == ${s.fields.length});`,
        answer: `constexpr auto members = std::define_static_array(nonstatic_data_members_of(^^${s.name}, key));`,
        hints: ['Wrap the call in the tool that makes an array that stays.', 'std::define_static_array'],
      }),
    },
    {
      form: 'predict', vary: STRUCTS, make: (s) => ({
        ask: 'What comes back is a span. A span of what?',
        includes: ['<span>', '<type_traits>'],
        before: `${decl(s)}\n${KEY}\nconstexpr auto members = std::define_static_array(nonstatic_data_members_of(^^${s.name}, key));`,
        pre: 'static_assert(std::is_same_v<decltype(members), const std::span<const ', post: '>>);',
        answer: 'std::meta::info',
        hints: ['The elements are what the tool listed: bubbles.', 'std::meta::info'],
      }),
    },
  ],

  'enumerators-of': [
    {
      form: 'write', vary: [[0, 1], [2, 3], [0, 3], [1, 2]], make: ([a, b]) => ({
        ask: 'How many enumerators has an enum?',
        before: `${edecl(ENUMS[a])}\n${edecl(ENUMS[b])}`,
        pre: 'consteval std::size_t count(std::meta::info e) { return ', post: '; }',
        after: `static_assert(count(^^${ENUMS[a].name}) == ${ENUMS[a].items.length});\nstatic_assert(count(^^${ENUMS[b].name}) == ${ENUMS[b].items.length});`,
        answer: 'enumerators_of(e).size()',
        hints: ['A tool lists the enumerators. It takes only the enum.', 'enumerators_of'],
      }),
    },
    {
      form: 'predict', vary: ITEMS, make: ({ e, i, item }) => ({
        ask: 'The enumerators come in the order they were declared. Which name is this?',
        before: edecl(e),
        pre: `static_assert(identifier_of(enumerators_of(^^${e.name})[${i}]) == `, post: ');',
        answer: `"${item}"`,
        hints: ['Count from zero.', `"${item}"`],
      }),
    },
    {
      form: 'fix', vary: ENUMS, make: (e) => ({
        ask: 'Enumerators are never private, so this tool takes no key. Repair the line.',
        before: `${edecl(e)}\n${KEY}`,
        start: `constexpr std::size_t n = enumerators_of(^^${e.name}, key).size();`,
        after: `static_assert(n == ${e.items.length});`,
        answer: `constexpr std::size_t n = enumerators_of(^^${e.name}).size();`,
        uses: ['enumerators_of'],
        hints: ['One argument too many.', 'enumerators_of takes only the enum'],
      }),
    },
  ],

  'enum-to-name': [
    {
      form: 'fill', vary: ENUMS, make: (e) => {
        const p = nameOf(e);
        return {
          ask: 'Compare the value with each enumerator in turn. What goes into the comparison?',
          includes: ['<string_view>'],
          before: `${p.head}\n${p.loop}`,
          pre: '    if (value == ', post: ') return identifier_of(e);',
          after: p.tail,
          answer: '[:e:]',
          hints: ['e is a bubble. The comparison needs the enumerator itself.', 'The splice: [: e :]'],
        };
      },
    },
    {
      form: 'fill', vary: ENUMS, make: (e) => {
        const p = nameOf(e);
        return {
          ask: 'The right enumerator is found. What is handed back?',
          includes: ['<string_view>'],
          before: `${p.head}\n${p.loop}`,
          pre: '    if (value == [:e:]) return ', post: ';',
          after: p.tail,
          answer: 'identifier_of(e)',
          hints: ['The name of the enumerator in bubble e.', 'identifier_of'],
        };
      },
    },
    {
      form: 'fill', vary: ENUMS, make: (e) => {
        const p = nameOf(e);
        return {
          ask: 'What does the loop walk over? A list from a tool cannot be used as it is.',
          includes: ['<string_view>'],
          before: p.head,
          pre: '  template for (constexpr std::meta::info e : ', post: ')',
          after: `${p.test}\n${p.tail}`,
          answer: `std::define_static_array(enumerators_of(^^${e.name}))`,
          hints: ['List the enumerators, then carry the list out.', 'std::define_static_array and enumerators_of'],
        };
      },
    },
    {
      form: 'fix', vary: ENUMS, make: (e) => {
        const p = nameOf(e);
        return {
          ask: 'The loop variable goes into a splice frame, so it must be a constant. Repair the line.',
          includes: ['<string_view>'],
          before: p.head,
          start: p.loop.replace('constexpr std::meta::info e', 'std::meta::info e'),
          after: `${p.test}\n${p.tail}`,
          answer: p.loop,
          hints: ['One keyword in front of the loop variable.', 'constexpr'],
        };
      },
    },
  ],

  'loop-members': [
    {
      form: 'write', vary: SUMS, make: ({ s, obj, sum }) => ({
        ask: 'Add up all members of p. Each copy of the body adds one of them.',
        before: `${decl(s)}\n${KEY}\nconstexpr double sum(const ${s.name}& p) {\n  double s = 0;\n${memberLoop(`^^${s.name}`).join('\n')}`,
        pre: '    s += ', post: ';',
        after: `  return s;\n}\nstatic_assert(sum(${obj}) == ${sum});`,
        answer: 'p.[:m:]',
        uses: ['[:', ':]'],
        hints: ['The member in bubble m, read from p.', 'object.[: m :]'],
      }),
    },
    {
      form: 'fill', vary: SUMS, make: ({ s, obj, sum }) => ({
        ask: 'What does the loop walk over? A list from a tool cannot be used as it is.',
        before: `${decl(s)}\n${KEY}\nconstexpr double sum(const ${s.name}& p) {\n  double s = 0;\n${memberLoop('').slice(0, 1)}`,
        pre: '      ', post: ')',
        after: `    s += p.[:m:];\n  return s;\n}\nstatic_assert(sum(${obj}) == ${sum});`,
        answer: `std::define_static_array(nonstatic_data_members_of(^^${s.name}, key))`,
        hints: ['List the data members with the key, then carry the list out.', 'std::define_static_array and nonstatic_data_members_of'],
      }),
    },
    {
      form: 'predict', vary: SUMS, make: ({ s, obj, sum }) => ({
        ask: 'The compiler unrolls the loop: one copy of the body per member. What comes out?',
        before: `${decl(s)}\n${KEY}\nconstexpr double sum(const ${s.name}& p) {\n  double s = 0;\n${memberLoop(`^^${s.name}`).join('\n')}\n    s += p.[:m:];\n  return s;\n}`,
        pre: `static_assert(sum(${obj}) == `, post: ');',
        answer: sum,
        hints: ['Every member is added once.', sum],
      }),
    },
    {
      form: 'fix', vary: SUMS, make: ({ s, obj, sum }) => ({
        ask: 'm goes into a splice frame, and the frame takes only constants. Repair the line.',
        before: `${decl(s)}\n${KEY}\nconstexpr double sum(const ${s.name}& p) {\n  double s = 0;`,
        start: memberLoop('')[0].replace('constexpr ', ''),
        after: `${memberLoop(`^^${s.name}`)[1]}\n    s += p.[:m:];\n  return s;\n}\nstatic_assert(sum(${obj}) == ${sum});`,
        answer: memberLoop('')[0],
        hints: ['One keyword in front of the loop variable.', 'constexpr'],
      }),
    },
  ],

  'loop-any-type': [
    {
      form: 'fill', vary: [[0, 2], [1, 3], [0, 3], [2, 1]], make: ([a, b]) => ({
        ask: 'This function shall work for every class. Which bubble goes in?',
        before: `${decl(SUMS[a].s)}\n${decl(SUMS[b].s)}\n${KEY}\ntemplate <class T> constexpr double sum(const T& object) {\n  double s = 0;\n  template for (constexpr std::meta::info m :`,
        pre: '      std::define_static_array(nonstatic_data_members_of(', post: ', key)))',
        after: `    s += object.[:m:];\n  return s;\n}\nstatic_assert(sum(${SUMS[a].obj}) == ${SUMS[a].sum});\nstatic_assert(sum(${SUMS[b].obj}) == ${SUMS[b].sum});`,
        answer: '^^T',
        hints: ['The class is the template parameter.', '^^T'],
      }),
    },
    {
      form: 'write', vary: [[0, 3], [1, 4], [2, 3], [0, 4]], make: ([a, b]) => ({
        ask: 'How many data members has the class T? Finish the template.',
        before: `${decl(STRUCTS[a])}\n${decl(STRUCTS[b])}\n${KEY}\ntemplate <class T> constexpr std::size_t count_members() {`,
        pre: '  return ', post: ';',
        after: `}\nstatic_assert(count_members<${STRUCTS[a].name}>() == ${STRUCTS[a].fields.length});\nstatic_assert(count_members<${STRUCTS[b].name}>() == ${STRUCTS[b].fields.length});`,
        answer: 'nonstatic_data_members_of(^^T, key).size()',
        uses: ['^^T'],
        hints: ['List the data members of ^^T and ask for the size.', 'nonstatic_data_members_of and ^^T'],
      }),
    },
    {
      form: 'fix', vary: [[0, 2], [1, 3], [0, 3], [2, 1]], make: ([a, b]) => ({
        ask: `This function only works for ${SUMS[a].s.name}. Make it work for every class.`,
        before: `${decl(SUMS[a].s)}\n${decl(SUMS[b].s)}\n${KEY}\ntemplate <class T> constexpr double sum(const T& object) {\n  double s = 0;\n  template for (constexpr std::meta::info m :`,
        start: `      std::define_static_array(nonstatic_data_members_of(^^${SUMS[a].s.name}, key)))`,
        after: `    s += object.[:m:];\n  return s;\n}\nstatic_assert(sum(${SUMS[a].obj}) == ${SUMS[a].sum});\nstatic_assert(sum(${SUMS[b].obj}) == ${SUMS[b].sum});`,
        answer: '      std::define_static_array(nonstatic_data_members_of(^^T, key)))',
        hints: ['The class that comes in is the template parameter.', '^^T'],
      }),
    },
  ],

  'null-info': [
    {
      form: 'write', vary: TYPES, make: (T) => ({
        ask: 'Blow an empty bubble: one that holds nothing.',
        pre: 'constexpr std::meta::info none = ', post: ';',
        after: `static_assert(none == std::meta::info{} && none != ^^${T});`,
        answer: 'std::meta::info{}',
        hints: ['A bubble made from nothing: the type and empty braces.', 'std::meta::info{}'],
      }),
    },
    {
      form: 'predict',
      vary: [['std::meta::info{}', 'true', 'The empty bubble is equal to itself.'], ['^^int', 'false', 'A bubble with a type in it is not empty.'], ['^^void', 'false', 'void is a type, and a bubble with a type in it is not empty.'], ['^^::', 'false', 'The global namespace is something, not nothing.']],
      make: ([x, answer, hint]) => ({
        ask: 'Is this the empty bubble? Answer true or false.',
        pre: `static_assert((std::meta::info{} == ${x}) == `, post: ');',
        answer,
        hints: [hint, answer],
      }),
    },
    {
      form: 'write', vary: TYPES, make: (T) => ({
        ask: 'Finish the function: is the bubble empty?',
        pre: 'consteval bool is_empty(std::meta::info r) { return ', post: '; }',
        after: `static_assert(is_empty(std::meta::info{}));\nstatic_assert(!is_empty(^^${T}));`,
        answer: 'r == std::meta::info{}',
        hints: ['Compare with an empty bubble that you blow yourself.', 'std::meta::info{}'],
      }),
    },
  ],

  'member-by-name': [
    {
      form: 'write', vary: MEMBERS, make: ({ s, f }) => ({
        ask: 'Finish the search: which member is the one that is looked for?',
        includes: ['<string_view>'],
        before: `${decl(s)}\n${KEY}\nconsteval std::meta::info member_named(std::meta::info type, std::string_view name) {\n  for (std::meta::info m : nonstatic_data_members_of(type, key))`,
        pre: '    if (', post: ') return m;',
        after: `  return std::meta::info{};\n}\nstatic_assert(member_named(^^${s.name}, "${f}") == ^^${s.name}::${f});\nstatic_assert(member_named(^^${s.name}, "nope") == std::meta::info{});`,
        answer: 'identifier_of(m) == name',
        hints: ['Read the name tag of m and compare.', 'identifier_of'],
      }),
    },
    {
      form: 'write', vary: MEMBERS, make: ({ s, f, val }) => ({
        ask: `Read the member named "${f}" from piece. Let the function find it.`,
        includes: ['<string_view>'],
        before: `${decl(s)}\n${KEY}\nconsteval std::meta::info member_named(std::meta::info type, std::string_view name) {\n  for (std::meta::info m : nonstatic_data_members_of(type, key))\n    if (identifier_of(m) == name) return m;\n  return std::meta::info{};\n}\nconstexpr ${s.name} piece{${s.values.join(', ')}};`,
        pre: 'constexpr auto v = ', post: ';',
        after: `static_assert(v == ${val});`,
        answer: `piece.[:member_named(^^${s.name}, "${f}"):]`,
        uses: ['member_named', '[:', ':]'],
        hints: ['The call goes into the splice frame, after the dot.', 'object.[: member_named( ... ) :]'],
      }),
    },
    {
      form: 'fill', vary: MEMBERS, make: ({ s, f }) => ({
        ask: 'No member has that name. What does the search hand back?',
        includes: ['<string_view>'],
        before: `${decl(s)}\n${KEY}\nconsteval std::meta::info member_named(std::meta::info type, std::string_view name) {\n  for (std::meta::info m : nonstatic_data_members_of(type, key))\n    if (identifier_of(m) == name) return m;`,
        pre: '  return ', post: ';',
        after: `}\nstatic_assert(member_named(^^${s.name}, "${f}") == ^^${s.name}::${f});\nstatic_assert(member_named(^^${s.name}, "nope") == std::meta::info{});`,
        answer: 'std::meta::info{}',
        hints: ['The bubble that stands for nothing.', 'std::meta::info{}'],
      }),
    },
  ],

  'define-static-string': [
    {
      form: 'fill', vary: STRUCTS, make: (s) => ({
        ask: 'The compiler builds a text. Which tool carries it out, so that a pointer to it can be kept?',
        includes: ['<string>', '<string_view>'],
        before: `${decl(s)}\nconsteval const char* shout(std::meta::info r) {`,
        pre: '  return ', post: '(std::string(identifier_of(r)) + "!");',
        after: `}\nconstexpr const char* text = shout(^^${s.name});\nstatic_assert(std::string_view(text) == "${s.name}!");`,
        answer: 'std::define_static_string',
        hints: ['The sibling of the tool that carries lists out. It is in namespace std.', 'std::define_static_string'],
      }),
    },
    {
      form: 'fix', vary: STRUCTS, make: (s) => ({
        ask: 'The string is gone before the pointer can be kept. Carry the text out.',
        includes: ['<string>', '<string_view>'],
        before: decl(s),
        start: `constexpr const char* text = (std::string(identifier_of(^^${s.name})) + "!").c_str();`,
        after: `static_assert(std::string_view(text) == "${s.name}!");`,
        answer: `constexpr const char* text = std::define_static_string(std::string(identifier_of(^^${s.name})) + "!");`,
        hints: ['Hand the string to the tool that copies it to a place that stays.', 'std::define_static_string'],
      }),
    },
    {
      form: 'predict', vary: ['"oak"', '"pine"', '"birch"', '"ash"'], make: (text) => ({
        ask: 'What comes back from the tool? Write the type.',
        includes: ['<type_traits>'],
        pre: `static_assert(std::is_same_v<decltype(std::define_static_string(${text})), `, post: '>);',
        answer: 'const char*',
        hints: ['A pointer to the first character. The text cannot be changed.', 'const char*'],
      }),
    },
  ],

  'names-table': [
    {
      form: 'write', vary: STRUCTS, make: (s) => ({
        ask: 'Collect the name of every member, each as a text that stays.',
        includes: ['<span>', '<vector>', '<string_view>'],
        before: `${decl(s)}\n${KEY}\nconsteval std::span<const char* const> member_names(std::meta::info type) {\n  std::vector<const char*> names;\n  for (std::meta::info m : nonstatic_data_members_of(type, key))`,
        pre: '    names.push_back(', post: ');',
        after: `  return std::define_static_array(names);\n}\nconstexpr auto names = member_names(^^${s.name});\nstatic_assert(names.size() == ${s.fields.length} && std::string_view(names[1]) == "${s.fields[1][1]}");`,
        answer: 'std::define_static_string(identifier_of(m))',
        uses: ['define_static_string'],
        hints: ['Read the name tag, then carry the text out.', 'std::define_static_string and identifier_of'],
      }),
    },
    {
      form: 'fill', vary: STRUCTS, make: (s) => ({
        ask: 'The vector of names cannot leave the function. Carry it out.',
        includes: ['<span>', '<vector>', '<string_view>'],
        before: `${decl(s)}\n${KEY}\nconsteval std::span<const char* const> member_names(std::meta::info type) {\n  std::vector<const char*> names;\n  for (std::meta::info m : nonstatic_data_members_of(type, key))\n    names.push_back(std::define_static_string(identifier_of(m)));`,
        pre: '  return ', post: ';',
        after: `}\nconstexpr auto names = member_names(^^${s.name});\nstatic_assert(names.size() == ${s.fields.length} && std::string_view(names[1]) == "${s.fields[1][1]}");`,
        answer: 'std::define_static_array(names)',
        hints: ['The tool that copies a list to a place that stays.', 'std::define_static_array'],
      }),
    },
    {
      form: 'predict', vary: MEMBERS, make: ({ s, i, f }) => ({
        ask: 'The table is ready for the running program. Which text is at this place?',
        includes: ['<span>', '<vector>', '<string_view>'],
        before: `${decl(s)}\n${KEY}\nconsteval std::span<const char* const> member_names(std::meta::info type) {\n  std::vector<const char*> names;\n  for (std::meta::info m : nonstatic_data_members_of(type, key))\n    names.push_back(std::define_static_string(identifier_of(m)));\n  return std::define_static_array(names);\n}\nconstexpr auto names = member_names(^^${s.name});`,
        pre: `static_assert(std::string_view(names[${i}]) == `, post: ');',
        answer: `"${f}"`,
        hints: ['The names come in the order the members were declared. Count from zero.', `"${f}"`],
      }),
    },
  ],

  'name-to-enum': [
    {
      form: 'write', vary: ENUMS, make: (e) => ({
        ask: 'From a name to the enumerator. Which enumerator is the one that is looked for?',
        includes: ['<optional>', '<string_view>'],
        before: `${edecl(e)}\ntemplate <class E> constexpr std::optional<E> from_name(std::string_view name) {\n  template for (constexpr std::meta::info e : std::define_static_array(enumerators_of(^^E)))`,
        pre: '    if (', post: ') return [:e:];',
        after: `  return std::nullopt;\n}\nstatic_assert(from_name<${e.name}>("${e.items[1]}") == ${e.name}::${e.items[1]});\nstatic_assert(!from_name<${e.name}>("nope"));`,
        answer: 'name == identifier_of(e)',
        hints: ['Compare the name with the name tag of e.', 'identifier_of'],
      }),
    },
    {
      form: 'write', vary: ENUMS, make: (e) => ({
        ask: 'The name fits. Hand back the enumerator itself, not its bubble.',
        includes: ['<optional>', '<string_view>'],
        before: `${edecl(e)}\ntemplate <class E> constexpr std::optional<E> from_name(std::string_view name) {\n  template for (constexpr std::meta::info e : std::define_static_array(enumerators_of(^^E)))`,
        pre: '    if (name == identifier_of(e)) return ', post: ';',
        after: `  return std::nullopt;\n}\nstatic_assert(from_name<${e.name}>("${e.items[1]}") == ${e.name}::${e.items[1]});\nstatic_assert(!from_name<${e.name}>("nope"));`,
        answer: '[:e:]',
        uses: ['[:', ':]'],
        hints: ['Put the bubble into the splice frame.', 'The splice: [: e :]'],
      }),
    },
    {
      form: 'fill', vary: ENUMS, make: (e) => ({
        ask: 'No enumerator has that name. What does the function hand back?',
        includes: ['<optional>', '<string_view>'],
        before: `${edecl(e)}\ntemplate <class E> constexpr std::optional<E> from_name(std::string_view name) {\n  template for (constexpr std::meta::info e : std::define_static_array(enumerators_of(^^E)))\n    if (name == identifier_of(e)) return [:e:];`,
        pre: '  return ', post: ';',
        after: `}\nstatic_assert(from_name<${e.name}>("${e.items[1]}") == ${e.name}::${e.items[1]});\nstatic_assert(!from_name<${e.name}>("nope"));`,
        answer: 'std::nullopt',
        hints: ['The function returns a std::optional. This is the empty one.', 'std::nullopt'],
      }),
    },
    {
      form: 'predict', vary: ITEMS, make: ({ e, item }) => ({
        ask: 'What does the function find? Write the enumerator with its enum.',
        includes: ['<optional>', '<string_view>'],
        before: `${edecl(e)}\ntemplate <class E> constexpr std::optional<E> from_name(std::string_view name) {\n  template for (constexpr std::meta::info e : std::define_static_array(enumerators_of(^^E)))\n    if (name == identifier_of(e)) return [:e:];\n  return std::nullopt;\n}`,
        pre: `static_assert(from_name<${e.name}>("${item}") == `, post: ');',
        answer: `${e.name}::${item}`,
        hints: ['The enumerator that has this name.', `${e.name}::${item}`],
      }),
    },
  ],

  'keys': [
    {
      form: 'predict', vary: VAULTS, make: (v) => ({
        ask: 'The key of a stranger. How many members does it show?',
        before: `${vdecl(v)}\nconstexpr auto key = ${STRANGER};`,
        pre: `static_assert(nonstatic_data_members_of(^^${v.name}, key).size() == `, post: ');',
        answer: String(v.pub.length),
        hints: ['A stranger sees only what is public.', String(v.pub.length)],
      }),
    },
    {
      form: 'write', vary: VAULTS, make: (v) => ({
        ask: 'Cut the key of a stranger: the one that shows only public members.',
        before: vdecl(v),
        pre: 'constexpr auto key = ', post: ';',
        after: `static_assert(nonstatic_data_members_of(^^${v.name}, key).size() == ${v.pub.length});`,
        answer: STRANGER,
        hints: ['Keys are made by std::meta::access_context. This one has no privileges.', STRANGER],
      }),
    },
    {
      form: 'predict', vary: VAULTS, make: (v) => ({
        ask: 'current() is written inside the class here. How many members does it show?',
        before: vdecl(v, `  static consteval std::size_t seen() {\n    return nonstatic_data_members_of(^^${v.name}, std::meta::access_context::current()).size();\n  }`),
        pre: `static_assert(${v.name}::seen() == `, post: ');',
        answer: String(v.priv.length + v.pub.length),
        hints: ['Inside its own member function a class has no secrets.', String(v.priv.length + v.pub.length)],
      }),
    },
    {
      form: 'predict', vary: VAULTS, make: (v) => ({
        ask: 'current() has the rights of the place where it is written. This line is outside the class. How many members does it show?',
        before: `${vdecl(v)}\nconstexpr auto key = std::meta::access_context::current();`,
        pre: `static_assert(nonstatic_data_members_of(^^${v.name}, key).size() == `, post: ');',
        answer: String(v.pub.length),
        hints: ['Out here the line has the rights of a stranger.', String(v.pub.length)],
      }),
    },
  ],

  'access-of-member': [
    {
      form: 'predict', vary: VAULTS.flatMap((v) => [0, v.priv.length + v.pub.length - 1].map((i) => ({ v, i }))), make: ({ v, i }) => ({
        ask: 'The members are counted from zero, in the order they were declared. Is this one private? Answer true or false.',
        before: `${vdecl(v)}\n${KEY}\n${memberAt(v)}`,
        pre: `static_assert(is_private(member(${i})) == `, post: ');',
        answer: String(i < v.priv.length),
        hints: ['In a class, everything before "public:" is private.', String(i < v.priv.length)],
      }),
    },
    {
      form: 'write', vary: VAULTS, make: (v) => ({
        ask: 'Does the key of a stranger open this member? Ask the tool that tries a key.',
        before: `${vdecl(v)}\n${KEY}\n${memberAt(v)}\nconsteval bool open_to_all(std::meta::info m) {`,
        pre: '  return ', post: ';',
        after: `}\nstatic_assert(!open_to_all(member(0)));\nstatic_assert(open_to_all(member(${v.priv.length + v.pub.length - 1})));`,
        answer: `is_accessible(m, ${STRANGER})`,
        uses: ['is_accessible'],
        hints: ['The tool takes the member and a key.', `is_accessible and ${STRANGER}`],
      }),
    },
    {
      form: 'fix', vary: VAULTS, make: (v) => ({
        ask: `The name ${v.priv[0]} is private, so ^^ may not use it out here. Take the bubble from the list instead: it is the first member.`,
        before: `${vdecl(v)}\n${KEY}`,
        start: `constexpr std::meta::info m = ^^${v.name}::${v.priv[0]};`,
        after: `static_assert(is_private(m) && identifier_of(m) == "${v.priv[0]}");`,
        answer: `constexpr std::meta::info m = nonstatic_data_members_of(^^${v.name}, key)[0];`,
        uses: ['nonstatic_data_members_of'],
        hints: ['The master key lists every member. Take the one at place 0.', 'nonstatic_data_members_of( ... )[0]'],
      }),
    },
    {
      form: 'write', vary: VAULTS, make: (v) => ({
        ask: 'Count the private members. Which test picks them?',
        before: `${vdecl(v)}\n${KEY}\nconsteval std::size_t locked(std::meta::info type) {\n  std::size_t n = 0;\n  for (std::meta::info m : nonstatic_data_members_of(type, key))`,
        pre: '    if (', post: ') ++n;',
        after: `  return n;\n}\nstatic_assert(locked(^^${v.name}) == ${v.priv.length});`,
        answer: 'is_private(m)',
        hints: ['One tool tells whether the lock of a member is a padlock.', 'is_private'],
      }),
    },
  ],

  'ranges-on-info': [
    {
      form: 'write', vary: VAULTS, make: (v) => ({
        ask: 'Count the public members. Pass a tool as the test: its full name, without calling it.',
        includes: ['<algorithm>'],
        before: `${vdecl(v)}\n${KEY}\nconsteval std::size_t public_in(std::meta::info type) {`,
        pre: '  return std::ranges::count_if(nonstatic_data_members_of(type, key), ', post: ');',
        after: `}\nstatic_assert(public_in(^^${v.name}) == ${v.pub.length});`,
        answer: 'std::meta::is_public',
        hints: ['The tool that tells whether a member is public, with its namespace.', 'std::meta::is_public'],
      }),
    },
    {
      form: 'fill', vary: VAULTS, make: (v) => ({
        ask: 'How many members are private? Which algorithm counts the ones that pass a test?',
        includes: ['<algorithm>'],
        before: `${vdecl(v)}\n${KEY}\nconsteval std::size_t locked(std::meta::info type) {`,
        pre: '  return std::ranges::', post: '(nonstatic_data_members_of(type, key), std::meta::is_private);',
        after: `}\nstatic_assert(locked(^^${v.name}) == ${v.priv.length});`,
        answer: 'count_if',
        hints: ['It counts, if the test says yes.', 'std::ranges::count_if'],
      }),
    },
    {
      form: 'fix', vary: VAULTS, make: (v) => ({
        ask: 'A tool that is passed along, not called, needs its full name. Repair the line.',
        includes: ['<algorithm>'],
        before: `${vdecl(v)}\n${KEY}\nconsteval std::size_t public_in(std::meta::info type) {`,
        start: '  return std::ranges::count_if(nonstatic_data_members_of(type, key), is_public);',
        after: `}\nstatic_assert(public_in(^^${v.name}) == ${v.pub.length});`,
        answer: '  return std::ranges::count_if(nonstatic_data_members_of(type, key), std::meta::is_public);',
        hints: ['Without a call, the compiler does not find the tool through its argument.', 'std::meta::is_public'],
      }),
    },
    {
      form: 'write', vary: MEMBERS, make: ({ s, f }) => ({
        ask: 'Has the class a member with this name? Finish the lambda that tests one member.',
        includes: ['<algorithm>', '<string_view>'],
        before: `${decl(s)}\n${KEY}\nconsteval bool has_member(std::meta::info type, std::string_view name) {\n  return std::ranges::any_of(nonstatic_data_members_of(type, key),`,
        pre: '      [=](std::meta::info m) { return ', post: '; });',
        after: `}\nstatic_assert(has_member(^^${s.name}, "${f}"));\nstatic_assert(!has_member(^^${s.name}, "nope"));`,
        answer: 'identifier_of(m) == name',
        hints: ['Read the name tag of m and compare.', 'identifier_of'],
      }),
    },
    {
      form: 'fill', vary: VAULTS, make: (v) => ({
        ask: 'This function hands back the public members as a list. Which view lets only some elements through?',
        includes: ['<algorithm>', '<ranges>', '<vector>'],
        before: `${vdecl(v)}\n${KEY}\nconsteval std::vector<std::meta::info> public_members(std::meta::info type) {\n  return nonstatic_data_members_of(type, key)`,
        pre: '       | ', post: '(std::meta::is_public)',
        after: `       | std::ranges::to<std::vector>();\n}\nstatic_assert(public_members(^^${v.name}).size() == ${v.pub.length});`,
        answer: 'std::views::filter',
        hints: ['It filters. Views live in std::views.', 'std::views::filter'],
      }),
    },
  ],

  'members-of': [
    {
      form: 'predict',
      vary: [...[0, 3, 4].map((i) => ({ s: STRUCTS[i], w: null })), ...WORLDS.map((w) => ({ s: null, w }))],
      make: ({ s, w }) => (s ? {
        ask: `${s.name} declares ${s.fields.length} data members and nothing else. Does members_of list exactly ${s.fields.length} things? Answer true or false.`,
        before: `${decl(s)}\n${KEY}`,
        pre: `static_assert((members_of(^^${s.name}, key).size() == ${s.fields.length}) == `, post: ');',
        answer: 'false',
        hints: ['Constructors, the destructor and the assignment operators are members too, also those nobody wrote.', 'false'],
      } : {
        ask: 'The namespace declares 3 things. Does members_of list exactly 3 things? Answer true or false.',
        before: `${world(w)}\n${KEY}`,
        pre: `static_assert((members_of(^^${w.ns}, key).size() == 3) == `, post: ');',
        answer: 'true',
        hints: ['A namespace gets nothing for free: the list has only what is declared in it.', 'true'],
      }),
    },
    {
      form: 'write', vary: WORLDS, make: (w) => ({
        ask: 'How many functions are declared here? The test is there; the list is missing.',
        includes: ['<algorithm>'],
        before: `${world(w)}\n${KEY}\nconsteval std::size_t functions_in(std::meta::info where) {`,
        pre: '  return std::ranges::count_if(', post: ', std::meta::is_function);',
        after: `}\nstatic_assert(functions_in(^^${w.ns}) == 1);`,
        answer: 'members_of(where, key)',
        hints: ['One tool lists everything that is declared in a class or a namespace.', 'members_of'],
      }),
    },
    {
      form: 'fix', vary: WORLDS, make: (w) => ({
        ask: 'This tool opens things, so it wants a key. Repair the line.',
        before: `${world(w)}\n${KEY}`,
        start: `constexpr std::size_t n = members_of(^^${w.ns}).size();`,
        after: 'static_assert(n == 3);',
        answer: `constexpr std::size_t n = members_of(^^${w.ns}, key).size();`,
        hints: ['The key lies on the bench: it is the second argument.', 'members_of( ... , key)'],
      }),
    },
  ],

  'reflect-template': [
    {
      form: 'predict',
      vary: [
        ...TPLS.flatMap((t) => [
          { before: tdecl(t), a: t.name, b: `${t.name}<${t.arg}>`, hint: 'One is the stencil, the other a class cut with it.' },
          { before: tdecl(t), a: `${t.name}<${t.arg}>`, b: `${t.name}<${t.arg}>`, hint: 'The same specialization, written twice.' },
          { before: tdecl(t), a: `${t.name}<${t.arg}>`, b: `${t.name}<${t.other}>`, hint: 'Two classes cut with the same stencil are still two classes.' },
        ]),
        { before: 'template <class T> constexpr T twice(T v) { return v + v; }', a: 'twice', b: 'twice<int>', hint: 'One is the function template, the other one function made from it.' },
      ],
      make: ({ before, a, b, hint }) => ({
        ask: 'Do the two bubbles hold the same thing? Answer true or false.',
        before,
        pre: `static_assert((^^${a} == ^^${b}) == `, post: ');',
        answer: String(a === b),
        hints: [hint, String(a === b)],
      }),
    },
    {
      form: 'write', vary: TPLS, make: (t) => ({
        ask: `Put the template ${t.name} itself in a bubble: the stencil, not something cut with it.`,
        before: tdecl(t),
        pre: 'constexpr std::meta::info r = ', post: ';',
        after: 'static_assert(std::meta::is_class_template(r));',
        answer: `^^${t.name}`,
        hints: ['^^ takes the name of a template as it is.', 'The reflection operator ^^ and the name alone'],
      }),
    },
    {
      form: 'fix', vary: TPLS, make: (t) => ({
        ask: `A stencil has no size. Only a class cut with it has one. Put ${t.name}<${t.arg}> in the bubble.`,
        before: tdecl(t),
        start: `constexpr std::meta::info r = ^^${t.name};`,
        after: `static_assert(sizeof(typename [:r:]) == sizeof(${t.arg}));`,
        answer: `constexpr std::meta::info r = ^^${t.name}<${t.arg}>;`,
        hints: ['Say which specialization: add the template argument.', `^^${t.name}<${t.arg}>`],
      }),
    },
  ],
  'kinds-basic': [
    {
      form: 'predict',
      vary: WORLDS.flatMap((w) => [
        { w, tool: 'is_type', thing: `${w.ns}::${w.cls}`, kind: 'a class, and a class is a type', yes: true },
        { w, tool: 'is_type', thing: `${w.ns}::${w.v}`, kind: 'a variable', yes: false },
        { w, tool: 'is_variable', thing: `${w.ns}::${w.v}`, kind: 'a variable', yes: true },
        { w, tool: 'is_function', thing: `${w.ns}::${w.cls}`, kind: 'a class', yes: false },
        { w, tool: 'is_namespace', thing: w.ns, kind: 'a namespace', yes: true },
        { w, tool: 'is_variable', thing: `${w.ns}::${w.f}`, kind: 'a function', yes: false },
      ]),
      make: ({ w, tool, thing, kind, yes }) => ({
        ask: `Does ${tool} say yes to this bubble? Answer true or false.`,
        before: world(w),
        pre: `static_assert(${tool}(^^${thing}) == `, post: ');',
        answer: String(yes),
        hints: [`${thing} is ${kind}.`, String(yes)],
      }),
    },
    {
      form: 'fill',
      vary: WORLDS.flatMap((w) => [
        { w, tool: 'is_type', thing: `${w.ns}::${w.cls}`, kind: 'a type' },
        { w, tool: 'is_variable', thing: `${w.ns}::${w.v}`, kind: 'a variable' },
        { w, tool: 'is_function', thing: `${w.ns}::${w.f}`, kind: 'a function' },
        { w, tool: 'is_namespace', thing: w.ns, kind: 'a namespace' },
      ]),
      make: ({ w, tool, thing, kind }) => ({
        ask: `Which tool says yes to ${kind}, as ${thing} is one? Name it.`,
        before: world(w),
        pre: 'static_assert(', post: `(^^${thing}));`,
        answer: tool,
        hints: ['The tools are named after the kind they look for: is_ and the kind.', tool],
      }),
    },
    {
      form: 'write',
      vary: YARDS.flatMap((y) => [
        { y, tool: 'is_type', kind: 'types', n: 2 },
        { y, tool: 'is_variable', kind: 'variables', n: 1 },
        { y, tool: 'is_function', kind: 'functions', n: 3 },
      ]),
      make: ({ y, tool, kind, n }) => ({
        ask: `How many ${kind} are declared in ${y.ns}? Hand count_if the right test.`,
        includes: ['<algorithm>'],
        before: `${yard(y)}\n${KEY}`,
        pre: `constexpr std::size_t n = std::ranges::count_if(members_of(^^${y.ns}, key), `, post: ');',
        after: `static_assert(n == ${n});`,
        answer: `std::meta::${tool}`,
        hints: ['The test is one of the kind tools. It is passed along, not called, so write std::meta:: in front.', `std::meta::${tool}`],
      }),
    },
    {
      form: 'fix',
      vary: WORLDS.flatMap((w) => [
        { w, thing: `${w.ns}::${w.f}`, wrong: 'is_variable', right: 'is_function', why: `${w.f} is not a variable: it takes arguments.` },
        { w, thing: w.ns, wrong: 'is_type', right: 'is_namespace', why: `${w.ns} is not a type: things are declared inside it.` },
      ]),
      make: ({ w, thing, wrong, right, why }) => ({
        ask: `${why} Ask the question that fits.`,
        before: world(w),
        start: `static_assert(${wrong}(^^${thing}));`,
        answer: `static_assert(${right}(^^${thing}));`,
        hints: ['Look at how it is declared above.', right],
      }),
    },
  ],

  'kinds-alias': [
    {
      form: 'predict',
      vary: ALIASES.flatMap(({ a, t }) => [
        { a, t, expr: `^^${a} == ^^${t}`, yes: false, hint: 'The alias is a thing of its own.' },
        { a, t, expr: `dealias(^^${a}) == ^^${t}`, yes: true, hint: 'dealias peels the alias off.' },
        { a, t, expr: `is_type_alias(^^${t})`, yes: false, hint: `${t} is the real thing.` },
        { a, t, expr: `is_type(^^${a})`, yes: true, hint: 'An alias of a type counts as a type.' },
      ]),
      make: ({ a, t, expr, yes, hint }) => ({
        ask: 'Does this hold? Answer true or false.',
        before: `using ${a} = ${t};`,
        pre: `static_assert((${expr}) == `, post: ');',
        answer: String(yes),
        hints: [hint, String(yes)],
      }),
    },
    {
      form: 'fill', vary: ALIASES, make: ({ a, t }) => ({
        ask: 'Peel the alias off, so that the comparison holds. Name the tool.',
        before: `using ${a} = ${t};`,
        pre: 'static_assert(', post: `(^^${a}) == ^^${t});`,
        answer: 'dealias',
        hints: ['One tool hands back what is under an alias.', 'dealias'],
      }),
    },
    {
      form: 'write', vary: ALIASES, make: ({ a, t }) => ({
        ask: 'Is the thing in the bubble only another name for a type? Write the test.',
        before: `using ${a} = ${t};`,
        pre: 'consteval bool nickname(std::meta::info r) { return ', post: '; }',
        after: `static_assert(nickname(^^${a}));\nstatic_assert(!nickname(^^${t}));`,
        answer: 'is_type_alias(r)',
        hints: ['One tool says yes to an alias of a type and no to the type itself.', 'is_type_alias'],
      }),
    },
    {
      form: 'fix', vary: ALIASES, make: ({ a, t }) => ({
        ask: `${a} is ${t}, and still this fails. Compare what is under the alias.`,
        before: `using ${a} = ${t};`,
        start: `static_assert(^^${a} == ^^${t});`,
        answer: `static_assert(dealias(^^${a}) == ^^${t});`,
        hints: ['The bubble on the left holds the alias. Peel it off first.', 'dealias'],
      }),
    },
    {
      form: 'write', vary: WORLDS, make: (w) => ({
        ask: 'What is under this namespace alias? Put it in a bubble.',
        before: `${world(w)}\nnamespace ${w.ns.slice(0, 2)} = ${w.ns};\nstatic_assert(is_namespace_alias(^^${w.ns.slice(0, 2)}));`,
        pre: `static_assert(dealias(^^${w.ns.slice(0, 2)}) == `, post: ');',
        answer: `^^${w.ns}`,
        hints: ['Under the alias is the namespace it was made for.', `^^ and the name of the namespace`],
      }),
    },
  ],

  'parent-of': [
    {
      form: 'write',
      vary: WORLDS.flatMap((w) => [
        { w, thing: `${w.ns}::${w.cls}::id`, parent: `^^${w.ns}::${w.cls}` },
        { w, thing: `${w.ns}::${w.cls}`, parent: `^^${w.ns}` },
        { w, thing: `${w.ns}::${w.v}`, parent: `^^${w.ns}` },
        { w, thing: `${w.ns}::${w.f}`, parent: `^^${w.ns}` },
        { w, thing: w.ns, parent: '^^::' },
      ]),
      make: ({ w, thing, parent }) => ({
        ask: `Where is ${thing} declared? Put its parent in a bubble.`,
        before: world(w),
        pre: `static_assert(parent_of(^^${thing}) == `, post: ');',
        answer: parent,
        hints: parent === '^^::'
          ? ['Around it is only the global namespace.', '^^::']
          : ['One step outward: the class or the namespace right around it.', '^^ and the name of what is around it'],
      }),
    },
    {
      form: 'predict',
      vary: WORLDS.flatMap((w) => [
        { w, thing: '::', yes: false, hint: 'The global namespace is the outermost thing.' },
        { w, thing: w.ns, yes: true, hint: 'The namespace is declared in the global namespace.' },
        { w, thing: 'int', yes: false, hint: 'int is declared nowhere.' },
        { w, thing: `${w.ns}::${w.cls}::id`, yes: true, hint: 'A member is declared in its class.' },
      ]),
      make: ({ w, thing, yes, hint }) => ({
        ask: 'Does this thing have a parent? Answer true or false.',
        before: world(w),
        pre: `static_assert(has_parent(^^${thing}) == `, post: ');',
        answer: String(yes),
        hints: [hint, String(yes)],
      }),
    },
    {
      form: 'write', vary: WORLDS, make: (w) => ({
        ask: 'Is the thing declared directly in that place? Write the test.',
        before: `${world(w)}\nconsteval bool lives_in(std::meta::info what, std::meta::info where) {`,
        pre: '  return ', post: ';',
        after: `}\nstatic_assert(lives_in(^^${w.ns}::${w.v}, ^^${w.ns}));\nstatic_assert(!lives_in(^^${w.ns}::${w.cls}::id, ^^${w.ns}));`,
        answer: 'parent_of(what) == where',
        hints: ['Go one step outward from the thing and compare.', 'parent_of'],
      }),
    },
    {
      form: 'fix', vary: WORLDS, make: (w) => ({
        ask: 'parent_of goes one step outward, not all the way. Name the right parent.',
        before: world(w),
        start: `static_assert(parent_of(^^${w.ns}::${w.cls}::id) == ^^${w.ns});`,
        answer: `static_assert(parent_of(^^${w.ns}::${w.cls}::id) == ^^${w.ns}::${w.cls});`,
        hints: ['The member is declared in the class. The class is declared in the namespace.', `^^${w.ns}::${w.cls}`],
      }),
    },
  ],

  'type-of': [
    {
      form: 'write', vary: MEMBERS, make: ({ s, i, f }) => ({
        ask: `What is the type of ${s.name}::${f}? Put it in a bubble.`,
        before: decl(s),
        pre: `static_assert(type_of(^^${s.name}::${f}) == `, post: ');',
        answer: `^^${s.fields[i][0]}`,
        hints: ['Read the type off the declaration above.', '^^ and the type'],
      }),
    },
    {
      form: 'predict',
      vary: [
        ...ENUMS.flatMap((e) => [
          { before: edecl(e), expr: `type_of(^^${e.name}::${e.items[0]}) == ^^${e.name}`, yes: true, hint: 'The type of an enumerator is its enum.' },
          { before: edecl(e), expr: `type_of(^^${e.name}::${e.items[0]}) == ^^int`, yes: false, hint: 'The type of an enumerator is its enum.' },
        ]),
        ...WORLDS.flatMap((w) => [
          { before: world(w), expr: `type_of(^^${w.ns}::${w.f}) == ^^int(int, int)`, yes: true, hint: 'The type of a function is its whole signature.' },
          { before: world(w), expr: `type_of(^^${w.ns}::${w.f}) == ^^int`, yes: false, hint: 'The type of a function is its whole signature.' },
        ]),
      ],
      make: ({ before, expr, yes, hint }) => ({
        ask: 'Is this the type? Answer true or false.',
        before,
        pre: `static_assert((${expr}) == `, post: ');',
        answer: String(yes),
        hints: [hint, String(yes)],
      }),
    },
    {
      form: 'write',
      vary: [{ s: STRUCTS[0], t: 'int', n: 2 }, { s: STRUCTS[2], t: 'double', n: 1 }, { s: STRUCTS[3], t: 'bool', n: 1 }, { s: STRUCTS[4], t: 'double', n: 2 }],
      make: ({ s, t, n }) => ({
        ask: `How many members of ${s.name} have the type ${t}? Write the test for one member.`,
        includes: ['<algorithm>'],
        before: `${decl(s)}\n${KEY}\nconsteval std::size_t count_of(std::meta::info cls, std::meta::info t) {\n`
          + '  return std::ranges::count_if(nonstatic_data_members_of(cls, key),',
        pre: '      [=](std::meta::info m) { return ', post: '; });',
        after: `}\nstatic_assert(count_of(^^${s.name}, ^^${t}) == ${n});\nstatic_assert(count_of(^^${s.name}, ^^char) == 0);`,
        answer: 'type_of(m) == t',
        hints: ['Ask the member for its type and compare it with the bubble t.', 'type_of'],
      }),
    },
    {
      form: 'fix', vary: WORLDS, make: (w) => ({
        ask: 'The type of a function is more than what it hands back. Write the whole type.',
        before: world(w),
        start: `static_assert(type_of(^^${w.ns}::${w.f}) == ^^int);`,
        answer: `static_assert(type_of(^^${w.ns}::${w.f}) == ^^int(int, int));`,
        hints: ['The parameters belong to the type: result, then the parameter types in parentheses.', '^^int(int, int)'],
      }),
    },
  ],

  'function-parts': [
    {
      form: 'fill', vary: FUNCS, make: (fn) => ({
        ask: `What comes out of ${fn.f}? Name the tool that asks.`,
        before: fn.decl,
        pre: 'static_assert(', post: `(^^${fn.f}) == ^^${fn.ret});`,
        answer: 'return_type_of',
        hints: ['Not the whole type of the function, only the type of what it returns.', 'return_type_of'],
      }),
    },
    {
      form: 'predict', vary: FUNCS, make: (fn) => ({
        ask: `How many parameters does the list hold for ${fn.f}?`,
        before: fn.decl,
        pre: `static_assert(parameters_of(^^${fn.f}).size() == `, post: ');',
        answer: String(fn.params.length),
        hints: ['A parameter with a default argument is a parameter too.', String(fn.params.length)],
      }),
    },
    {
      form: 'write',
      vary: FUNCS.flatMap((fn) => fn.params.map((p, i) => ({ fn, name: p[1], i }))),
      make: ({ fn, name, i }) => ({
        ask: `Take the parameter ${name} from the list of parameters of ${fn.f}.`,
        before: fn.decl,
        pre: 'static_assert(identifier_of(', post: `) == "${name}");`,
        answer: `parameters_of(^^${fn.f})[${i}]`,
        hints: ['The list is a vector: the first parameter is at [0].', 'parameters_of'],
      }),
    },
    {
      form: 'write',
      vary: FUNCS.flatMap((fn) => [0, fn.params.length - 1].map((i) => ({ fn, i }))),
      make: ({ fn, i }) => ({
        ask: `What is the type of the ${ORDINAL[i]} parameter of ${fn.f}? Put it in a bubble.`,
        before: fn.decl,
        pre: `static_assert(type_of(parameters_of(^^${fn.f})[${i}]) == `, post: ');',
        answer: `^^${fn.params[i][0]}`,
        hints: ['Read it off the declaration above.', '^^ and the type'],
      }),
    },
    {
      form: 'predict',
      vary: FUNCS.flatMap((fn) => fn.params.map((p, i) => ({ fn, i, yes: p[2] }))),
      make: ({ fn, i, yes }) => ({
        ask: `May a caller leave the ${ORDINAL[i]} parameter out? Answer true or false.`,
        before: fn.decl,
        pre: `static_assert(has_default_argument(parameters_of(^^${fn.f})[${i}]) == `, post: ');',
        answer: String(yes),
        hints: ['Look for an = in the parameter list.', String(yes)],
      }),
    },
    {
      form: 'fix', vary: FUNCS, make: (fn) => ({
        ask: 'Only what comes out is wanted here, not the whole type of the function. Change the tool.',
        before: fn.decl,
        start: `static_assert(type_of(^^${fn.f}) == ^^${fn.ret});`,
        answer: `static_assert(return_type_of(^^${fn.f}) == ^^${fn.ret});`,
        hints: ['type_of hands back the whole signature. Another tool hands back the result alone.', 'return_type_of'],
      }),
    },
  ],

  'bases-of': [
    {
      form: 'predict', vary: FAMILIES, make: (f) => ({
        ask: `How many direct bases does the list hold for ${f.cls}?`,
        before: `${fdecl(f)}\n${KEY}`,
        pre: `static_assert(bases_of(^^${f.cls}, key).size() == `, post: ');',
        answer: String(f.bases.length),
        hints: ['Count the names after the colon.', String(f.bases.length)],
      }),
    },
    {
      form: 'predict',
      vary: FAMILIES.flatMap((f) => [
        { f, expr: `bases_of(^^${f.cls}, key)[0] == ^^${f.bases[0]}`, yes: false, hint: 'The list holds relationships, not classes.' },
        { f, expr: `type_of(bases_of(^^${f.cls}, key)[0]) == ^^${f.bases[0]}`, yes: true, hint: 'type_of gets from the relationship to the base class.' },
      ]),
      make: ({ f, expr, yes, hint }) => ({
        ask: 'Does this hold? Answer true or false.',
        before: `${fdecl(f)}\n${KEY}`,
        pre: `static_assert((${expr}) == `, post: ');',
        answer: String(yes),
        hints: [hint, String(yes)],
      }),
    },
    {
      form: 'fill',
      vary: FAMILIES.flatMap((f) => f.bases.map((b, i) => ({ f, b, i }))),
      make: ({ f, b, i }) => ({
        ask: 'Get from the relationship to the base class. Name the tool.',
        before: `${fdecl(f)}\n${KEY}`,
        pre: 'static_assert(', post: `(bases_of(^^${f.cls}, key)[${i}]) == ^^${b});`,
        answer: 'type_of',
        hints: ['The base class is the type of the base subobject.', 'type_of'],
      }),
    },
    {
      form: 'predict', vary: FAMILIES, make: (f) => ({
        ask: `Bases and data members together: how many subobjects does ${f.cls} have?`,
        before: `${fdecl(f)}\n${KEY}`,
        pre: `static_assert(subobjects_of(^^${f.cls}, key).size() == `, post: ');',
        answer: String(f.bases.length + f.fields.length),
        hints: ['Only direct bases and the members of the class itself count, not what is inside a base.', String(f.bases.length + f.fields.length)],
      }),
    },
    {
      form: 'fix', vary: FAMILIES, make: (f) => ({
        ask: `The list holds relationships, not classes, so this fails. Get to the class ${f.bases[0]}.`,
        before: `${fdecl(f)}\n${KEY}`,
        start: `static_assert(bases_of(^^${f.cls}, key)[0] == ^^${f.bases[0]});`,
        answer: `static_assert(type_of(bases_of(^^${f.cls}, key)[0]) == ^^${f.bases[0]});`,
        hints: ['Ask the relationship for its type.', 'type_of'],
      }),
    },
  ],

  'member-functions': [
    {
      form: 'write', vary: MACHINES, make: (m) => ({
        ask: 'Count only the functions somebody wrote. The ones every class has must stay out.',
        includes: ['<algorithm>'],
        before: `${mdecl(m)}\n${KEY}\n${OWN_HEAD}`,
        pre: '    return is_function(m) && ', post: ';',
        after: `  });\n}\nstatic_assert(own_functions(^^${m.name}) == 2);`,
        answer: '!is_special_member_function(m)',
        hints: ['One tool says yes to constructors, destructor and assignments that every class has. Turn it round with !.', 'is_special_member_function'],
      }),
    },
    {
      form: 'predict',
      vary: MACHINES.flatMap((m) => [
        { m, tool: 'is_constructor', what: 'constructors', n: 3, hint: 'Nobody wrote one, so the compiler added a default, a copy and a move constructor.' },
        { m, tool: 'is_destructor', what: 'destructors', n: 1, hint: 'Every class has exactly one.' },
        { m, tool: 'is_special_member_function', what: 'special member functions', n: 6, hint: 'Three constructors, two assignments, one destructor.' },
      ]),
      make: ({ m, tool, what, n, hint }) => ({
        ask: `How many ${what} does members_of list for ${m.name}?`,
        includes: ['<algorithm>'],
        before: `${mdecl(m)}\n${KEY}\nconstexpr std::size_t n =\n    std::ranges::count_if(members_of(^^${m.name}, key), std::meta::${tool});`,
        pre: 'static_assert(n == ', post: ');',
        answer: String(n),
        hints: [hint, String(n)],
      }),
    },
    {
      form: 'fix', vary: MACHINES, make: (m) => ({
        ask: `The count comes out as 3: the data member ${m.field} is counted too. Let only functions through.`,
        includes: ['<algorithm>'],
        before: `${mdecl(m)}\n${KEY}\n${OWN_HEAD}`,
        start: '    return !is_special_member_function(m);',
        after: `  });\n}\nstatic_assert(own_functions(^^${m.name}) == 2);`,
        answer: '    return is_function(m) && !is_special_member_function(m);',
        hints: ['members_of lists data members as well. Add a test that only functions pass.', 'is_function'],
      }),
    },
    {
      form: 'fix', vary: MACHINES, make: (m) => ({
        ask: `The count comes out as 3: the constructor ${m.name}(int) is not special, so it slips through. Keep it out.`,
        includes: ['<algorithm>'],
        before: `${mdecl(m, true)}\n${KEY}\n${OWN_HEAD}`,
        start: '    return is_function(m) && !is_special_member_function(m);',
        after: `  });\n}\nstatic_assert(own_functions(^^${m.name}) == 2);`,
        answer: '    return is_function(m) && !is_special_member_function(m) && !is_constructor(m);',
        hints: ['Special are only the constructors every class has. One tool says yes to every constructor.', 'is_constructor'],
      }),
    },
    {
      form: 'fill', vary: MACHINES, make: (m) => ({
        ask: `${m.name} has three constructors, though nobody wrote one. Hand count_if the test that finds them.`,
        includes: ['<algorithm>'],
        before: `${mdecl(m)}\n${KEY}`,
        pre: `constexpr std::size_t n = std::ranges::count_if(members_of(^^${m.name}, key), `, post: ');',
        after: 'static_assert(n == 3);',
        answer: 'std::meta::is_constructor',
        hints: ['The test is a tool, passed along by its full name.', 'std::meta::is_constructor'],
      }),
    },
  ],

  'template-parts': [
    {
      form: 'fill', vary: TPLS, make: (t) => ({
        ask: 'Which stencil was this class cut with? Name the tool that asks.',
        before: tdecl(t),
        pre: 'static_assert(', post: `(^^${t.name}<${t.arg}>) == ^^${t.name});`,
        answer: 'template_of',
        hints: ['It hands back the template of a specialization.', 'template_of'],
      }),
    },
    {
      form: 'write',
      vary: [
        ...TPLS.flatMap((t) => [{ before: tdecl(t), spec: `${t.name}<${t.arg}>`, i: 0, a: t.arg }, { before: tdecl(t), spec: `${t.name}<${t.other}>`, i: 0, a: t.other }]),
        { before: PAIR, spec: 'Pair<int, char>', i: 1, a: 'char' },
        { before: PAIR, spec: 'Pair<double, bool>', i: 0, a: 'double' },
        { before: PAIR, spec: 'Pair<long, float>', i: 1, a: 'float' },
      ],
      make: ({ before, spec, i, a }) => ({
        ask: `What filled the ${ORDINAL[i]} hole of ${spec}? Put it in a bubble.`,
        before,
        pre: `static_assert(template_arguments_of(^^${spec})[${i}] == `, post: ');',
        answer: `^^${a}`,
        hints: ['The arguments are listed in the order they are written between < and >.', '^^ and the type'],
      }),
    },
    {
      form: 'predict',
      vary: [
        ...TPLS.flatMap((t) => [
          { before: tdecl(t), thing: `${t.name}<${t.arg}>`, yes: true, hint: 'A specialization has its arguments.' },
          { before: tdecl(t), thing: t.name, yes: false, hint: 'The stencil alone: its holes are not filled.' },
        ]),
        ...[STRUCTS[0], STRUCTS[1]].map((s) => ({ before: decl(s), thing: s.name, yes: false, hint: 'A plain class was not cut with a stencil.' })),
      ],
      make: ({ before, thing, yes, hint }) => ({
        ask: 'Does this thing have template arguments? Answer true or false.',
        before,
        pre: `static_assert(has_template_arguments(^^${thing}) == `, post: ');',
        answer: String(yes),
        hints: [hint, String(yes)],
      }),
    },
    {
      form: 'predict',
      vary: [['int', 'char'], ['int', 'char', 'bool'], ['double'], ['int', 'long', 'char', 'bool']],
      make: (args) => ({
        ask: 'How many template arguments does the list hold?',
        includes: ['<tuple>'],
        pre: `static_assert(template_arguments_of(^^std::tuple<${args.join(', ')}>).size() == `, post: ');',
        answer: String(args.length),
        hints: ['One bubble for each type between < and >.', String(args.length)],
      }),
    },
    {
      form: 'fix', vary: TPLS, make: (t) => ({
        ask: `The stencil alone has no arguments. Ask ${t.name}<${t.arg}> instead.`,
        before: tdecl(t),
        start: `constexpr std::size_t n = template_arguments_of(^^${t.name}).size();`,
        after: 'static_assert(n == 1);',
        answer: `constexpr std::size_t n = template_arguments_of(^^${t.name}<${t.arg}>).size();`,
        hints: ['Only a specialization has arguments: say which one.', `^^${t.name}<${t.arg}>`],
      }),
    },
  ],

  'substitute': [
    {
      form: 'write',
      vary: TPLS.flatMap((t) => [{ t, a: t.arg }, { t, a: t.other }]),
      make: ({ t, a }) => ({
        ask: `Build ${t.name}<${a}> from the stencil and a bubble that holds ${a}.`,
        before: tdecl(t),
        pre: 'static_assert(', post: ` == ^^${t.name}<${a}>);`,
        answer: `substitute(^^${t.name}, {^^${a}})`,
        uses: ['substitute'],
        hints: ['One tool fills a template: first the template, then the list of arguments in braces.', 'substitute'],
      }),
    },
    {
      form: 'write', vary: TPLS, make: (t) => ({
        ask: 'The argument arrives as a bubble in a parameter. Fill the stencil with it.',
        before: `${tdecl(t)}\nconsteval std::meta::info filled(std::meta::info t) {`,
        pre: '  return ', post: ';',
        after: `}\nstatic_assert(filled(^^${t.arg}) == ^^${t.name}<${t.arg}>);\nstatic_assert(filled(^^${t.other}) == ^^${t.name}<${t.other}>);`,
        answer: `substitute(^^${t.name}, {t})`,
        hints: ['The list of arguments holds bubbles. t is one already.', 'substitute'],
      }),
    },
    {
      form: 'predict',
      vary: [
        ...TPLS.flatMap((t) => [
          { before: tdecl(t), call: `^^${t.name}, {^^${t.arg}}`, yes: true, hint: 'One hole, one argument.' },
          { before: tdecl(t), call: `^^${t.name}, {^^${t.arg}, ^^${t.other}}`, yes: false, hint: 'One hole, two arguments.' },
        ]),
        { before: PAIR, call: '^^Pair, {^^int}', yes: false, hint: 'Two holes, one argument.' },
        { before: PAIR, call: '^^Pair, {^^int, ^^char}', yes: true, hint: 'Two holes, two arguments.' },
      ],
      make: ({ before, call, yes, hint }) => ({
        ask: 'Do these arguments fit the stencil? Answer true or false.',
        before,
        pre: `static_assert(can_substitute(${call}) == `, post: ');',
        answer: String(yes),
        hints: [hint, String(yes)],
      }),
    },
    {
      form: 'fix', vary: TPLS, make: (t) => ({
        ask: 'A parameter cannot be spliced. Build the class from the bubble instead.',
        before: tdecl(t),
        start: `consteval std::meta::info filled(std::meta::info t) { return ^^${t.name}<typename [:t:]>; }`,
        after: `static_assert(filled(^^${t.arg}) == ^^${t.name}<${t.arg}>);`,
        answer: `consteval std::meta::info filled(std::meta::info t) { return substitute(^^${t.name}, {t}); }`,
        hints: ['A splice needs a constant, and t is not one inside the function. One tool takes the bubble as it is.', 'substitute'],
      }),
    },
    {
      form: 'write', vary: TPLS, make: (t) => ({
        ask: `Fill the stencil ${t.name} with ${t.arg}, and an object of the result is made.`,
        before: tdecl(t),
        pre: 'constexpr typename [:', post: `:] made{${SAMPLE[/** @type {keyof typeof SAMPLE} */ (t.arg)]}};`,
        after: `static_assert(made.value == ${SAMPLE[/** @type {keyof typeof SAMPLE} */ (t.arg)]});`,
        answer: `substitute(^^${t.name}, {^^${t.arg}})`,
        uses: ['substitute'],
        hints: ['The splice wants a bubble that holds the finished class.', 'substitute'],
      }),
    },
  ],

  'members-to-tuple': [
    {
      form: 'write', vary: STRUCTS, make: (s) => ({
        ask: 'A tuple is made of types. Collect the type of every member.',
        includes: ['<tuple>', '<vector>'],
        before: `${decl(s)}\n${KEY}\n${TT_HEAD}`,
        pre: '  for (std::meta::info m : nonstatic_data_members_of(type, key)) types.push_back(', post: ');',
        after: `${TT_RET}\n}\nstatic_assert(tuple_of_members(^^${s.name}) == ^^${tupleOf(s)});`,
        answer: 'type_of(m)',
        hints: ['m is a member. What goes into the vector is its type.', 'type_of'],
      }),
    },
    {
      form: 'write', vary: STRUCTS, make: (s) => ({
        ask: 'The types are collected. Build the tuple type from them.',
        includes: ['<tuple>', '<vector>'],
        before: `${decl(s)}\n${KEY}\n${TT_HEAD}\n${TT_LOOP}`,
        pre: '  return ', post: ';',
        after: `}\nstatic_assert(tuple_of_members(^^${s.name}) == ^^${tupleOf(s)});`,
        answer: 'substitute(^^std::tuple, types)',
        hints: ['Fill the template std::tuple with the vector of bubbles.', 'substitute'],
      }),
    },
    {
      form: 'write', vary: STRUCTS, make: (s) => ({
        ask: `Which type does the tool build for ${s.name}? Put it in a bubble.`,
        includes: ['<tuple>', '<vector>'],
        before: `${decl(s)}\n${KEY}\n${TT_HEAD}\n${TT_LOOP}\n${TT_RET}\n}`,
        pre: `static_assert(tuple_of_members(^^${s.name}) == `, post: ');',
        answer: `^^${tupleOf(s)}`,
        hints: ['A std::tuple with the types of the members, in their order.', '^^std::tuple< ... >'],
      }),
    },
    {
      form: 'fix', vary: STRUCTS, make: (s) => ({
        ask: 'A tuple is made of types, and this loop collects the members themselves. Repair it.',
        includes: ['<tuple>', '<vector>'],
        before: `${decl(s)}\n${KEY}\n${TT_HEAD}`,
        start: '  for (std::meta::info m : nonstatic_data_members_of(type, key)) types.push_back(m);',
        after: `${TT_RET}\n}\nstatic_assert(tuple_of_members(^^${s.name}) == ^^${tupleOf(s)});`,
        answer: TT_LOOP,
        hints: ['What goes into the vector must be the type of each member.', 'type_of'],
      }),
    },
    {
      form: 'write', vary: STRUCTS, make: (s) => ({
        ask: `Make an object of the tuple type that the tool builds for ${s.name}.`,
        includes: ['<tuple>', '<vector>'],
        before: `${decl(s)}\n${KEY}\n${TT_HEAD}\n${TT_LOOP}\n${TT_RET}\n}`,
        pre: 'constexpr ', post: ` as_tuple{${s.values.join(', ')}};`,
        after: `static_assert(std::get<0>(as_tuple) == ${s.values[0]});`,
        answer: `typename [:tuple_of_members(^^${s.name}):]`,
        uses: ['tuple_of_members'],
        hints: ['The tool hands back a bubble. Turn the bubble into a type.', 'typename [: ... :]'],
      }),
    },
  ],

  'designated-init': [
    {
      form: 'write', vary: OPTS, make: (o) => ({
        ask: `Set only ${o.b} to ${o.bS}, by name. ${o.a} keeps its default.`,
        before: odecl(o),
        pre: `constexpr ${o.name} o{`, post: '};',
        after: `static_assert(o.${o.a} == ${o.aD} && o.${o.b} == ${o.bS});`,
        answer: `.${o.b} = ${o.bS}`,
        uses: [`.${o.b}`],
        hints: ['A dot, the name of the member, =, the value.', `.${o.b} = `],
      }),
    },
    {
      form: 'predict',
      vary: OPTS.flatMap((o) => [
        { o, init: `.${o.b} = ${o.bS}`, named: o.b, other: o.a, val: o.aD },
        { o, init: `.${o.a} = ${o.aS}`, named: o.a, other: o.b, val: o.bD },
      ]),
      make: ({ o, init, named, other, val }) => ({
        ask: `Only ${named} was named. What does ${other} hold?`,
        before: `${odecl(o)}\nconstexpr ${o.name} o{${init}};`,
        pre: `static_assert(o.${other} == `, post: ');',
        answer: val,
        hints: ['A member that is not named keeps its default member initializer.', val],
      }),
    },
    {
      form: 'fix', vary: OPTS, make: (o) => ({
        ask: 'Unlike in C, the names must come in the order of the declaration. Repair the line.',
        before: odecl(o),
        start: `constexpr ${o.name} o{.${o.b} = ${o.bS}, .${o.a} = ${o.aS}};`,
        after: `static_assert(o.${o.a} == ${o.aS} && o.${o.b} == ${o.bS});`,
        answer: `constexpr ${o.name} o{.${o.a} = ${o.aS}, .${o.b} = ${o.bS}};`,
        hints: [`${o.a} is declared before ${o.b}.`, `.${o.a} first, then .${o.b}`],
      }),
    },
    {
      form: 'write', vary: OPTS, make: (o) => ({
        ask: `Set ${o.a} to ${o.aS} and ${o.b} to ${o.bS}, both by name.`,
        before: odecl(o),
        pre: `constexpr ${o.name} o{`, post: '};',
        after: `static_assert(o.${o.a} == ${o.aS} && o.${o.b} == ${o.bS});`,
        answer: `.${o.a} = ${o.aS}, .${o.b} = ${o.bS}`,
        uses: [`.${o.a}`, `.${o.b}`],
        hints: ['Two designators with a comma between, in the order of the declaration.', `.${o.a} = , .${o.b} = `],
      }),
    },
  ],

  'data-member-spec': [
    {
      form: 'write', vary: SPECS, make: ([t, n]) => ({
        ask: `This describes a member of type ${t}. Give it the name ${n}.`,
        pre: `constexpr std::meta::info slip = data_member_spec(^^${t}, {`, post: '});',
        after: `static_assert(identifier_of(slip) == "${n}");`,
        answer: `.name = "${n}"`,
        hints: ['The options are given by name, like the members of an aggregate.', '.name = '],
      }),
    },
    {
      form: 'write', vary: SPECS, make: ([t, n]) => ({
        ask: `Write the description of a data member: type ${t}, name ${n}.`,
        pre: 'constexpr std::meta::info slip = ', post: ';',
        after: `static_assert(is_data_member_spec(slip));\nstatic_assert(type_of(slip) == ^^${t});\nstatic_assert(identifier_of(slip) == "${n}");`,
        answer: `data_member_spec(^^${t}, {.name = "${n}"})`,
        hints: ['One tool writes the description: the type as a bubble, then the options in braces.', 'data_member_spec'],
      }),
    },
    {
      form: 'predict',
      vary: SPECS.slice(0, 2).flatMap(([t, n]) => [
        { t, n, expr: 'is_data_member_spec(slip)', yes: true, hint: 'slip holds a description.' },
        { t, n, expr: 'is_nonstatic_data_member(slip)', yes: false, hint: 'A description is not a member. No class has it yet.' },
        { t, n, expr: 'is_data_member_spec(^^Point::x)', yes: false, hint: 'Point::x is a real member.' },
        { t, n, expr: `type_of(slip) == ^^${t}`, yes: true, hint: 'The description can be read: type_of hands back its type.' },
      ]),
      make: ({ t, n, expr, yes, hint }) => ({
        ask: 'Does this hold? Answer true or false.',
        before: `struct Point { int x; int y; };\nconstexpr std::meta::info slip = data_member_spec(^^${t}, {.name = "${n}"});`,
        pre: `static_assert((${expr}) == `, post: ');',
        answer: String(yes),
        hints: [hint, String(yes)],
      }),
    },
    {
      form: 'fix', vary: SPECS, make: ([t, n]) => ({
        ask: 'The name is an option. Options are given by name, in braces. Repair the line.',
        start: `constexpr std::meta::info slip = data_member_spec(^^${t}, "${n}");`,
        after: `static_assert(identifier_of(slip) == "${n}");`,
        answer: `constexpr std::meta::info slip = data_member_spec(^^${t}, {.name = "${n}"});`,
        hints: ['The second argument is a struct of options, filled by name.', '{.name = "..."}'],
      }),
    },
  ],
  'consteval-block': [
    {
      form: 'fill', vary: CONSTS, make: (c) => ({
        ask: 'These statements shall run at compile time, right here in the file. Which keyword opens the block?',
        before: `constexpr int ${c.n} = ${c.v};`,
        pre: '', post: ' {',
        after: `  if (${c.n} > 99) throw "${c.n} is too large";\n}`,
        answer: 'consteval',
        hints: ['The same word that makes a function compile-time only.', 'consteval'],
      }),
    },
    {
      form: 'predict', vary: STRUCTS, make: (s) => ({
        ask: `The block guards the number of members of ${s.name}. Which number lets the compilation pass?`,
        before: `${decl(s)}\n${KEY}\nconsteval {`,
        pre: `  if (nonstatic_data_members_of(^^${s.name}, key).size() != `, post: `) throw "${s.name} has changed";`,
        after: '}',
        answer: String(s.fields.length),
        hints: ['The block throws unless the number is the number of data members.', String(s.fields.length)],
      }),
    },
    {
      form: 'predict', vary: [[3, 6], [4, 10], [5, 15]], make: ([n, sum]) => ({
        ask: 'An exception that leaves the block stops the compilation. Which number lets it pass?',
        before: 'consteval {\n  int sum = 0;\n' + `  for (int i = 1; i <= ${n}; ++i) sum += i;`,
        pre: '  if (sum != ', post: ') throw "the compiler cannot add";',
        after: '}',
        answer: String(sum),
        hints: ['Loops and variables work in the block as in any function.', String(sum)],
      }),
    },
    {
      form: 'fix', vary: STRUCTS.slice(0, 3), make: (s) => ({
        ask: 'constexpr cannot open a block. Use the word that means: at compile time only.',
        before: decl(s),
        start: 'constexpr {',
        after: `  if (sizeof(${s.name}) > 64) throw "${s.name} has grown";\n}`,
        answer: 'consteval {',
        hints: ['The block is written with the same word as a compile-time-only function.', 'consteval'],
      }),
    },
  ],

  'define-aggregate': [
    {
      form: 'fill', vary: STRUCTS, make: (s) => ({
        ask: `${s.name} is only declared. Which tool completes it from the descriptions?`,
        before: `struct ${s.name};\nconsteval {`,
        pre: '  ', post: `(^^${s.name}, {`,
        after: `${specLines(s)}\n  });\n}\n${builtUse(s)}`,
        answer: 'define_aggregate',
        hints: ['The class becomes an aggregate, and the tool defines it.', 'define_aggregate'],
      }),
    },
    {
      form: 'write', vary: STRUCTS, make: (s) => {
        const [t, n] = s.fields[s.fields.length - 1];
        return {
          ask: `The last member is missing: ${n}, of type ${t}. Write its description.`,
          before: `struct ${s.name};\nconsteval {\n  define_aggregate(^^${s.name}, {\n${specLines(s, 0, s.fields.length - 1)}`,
          pre: '    ', post: ',',
          after: `  });\n}\n${builtUse(s)}`,
          answer: `data_member_spec(^^${t}, {.name = "${n}"})`,
          hints: ['Like the lines above it: the type as a bubble, then the name as an option.', 'data_member_spec'],
        };
      },
    },
    {
      form: 'write', vary: STRUCTS, make: (s) => ({
        ask: 'Which class shall be completed? Hand the tool its bubble.',
        before: `struct ${s.name};\nconsteval {`,
        pre: '  define_aggregate(', post: ', {',
        after: `${specLines(s)}\n  });\n}\n${builtUse(s)}`,
        answer: `^^${s.name}`,
        hints: ['The class is declared in the first line. A declared class can be reflected.', '^^ and the name of the class'],
      }),
    },
    {
      form: 'predict', vary: STRUCTS, make: (s) => ({
        ask: `The class was built in the block. How many data members does reflection see in ${s.name}?`,
        before: `struct ${s.name};\nconsteval {\n  define_aggregate(^^${s.name}, {\n${specLines(s)}\n  });\n}\n${KEY}`,
        pre: `static_assert(nonstatic_data_members_of(^^${s.name}, key).size() == `, post: ');',
        answer: String(s.fields.length),
        hints: ['One member for each description.', String(s.fields.length)],
      }),
    },
    {
      form: 'fix', vary: STRUCTS, make: (s) => ({
        ask: 'A class that is complete already cannot be completed again. Leave it only declared.',
        start: `struct ${s.name} {};`,
        after: `consteval {\n  define_aggregate(^^${s.name}, {\n${specLines(s)}\n  });\n}\n${builtUse(s)}`,
        answer: `struct ${s.name};`,
        hints: ['A declaration without a body: the name and a semicolon.', `struct ${s.name};`],
      }),
    },
  ],

  'reflect-limits': [
    {
      form: 'fix', vary: CONSTS, make: (c) => ({
        ask: '^^ takes a name, not a value. The constant above has a name.',
        before: `constexpr int ${c.n} = ${c.v};`,
        start: `constexpr std::meta::info r = ^^${c.v};`,
        after: `static_assert([:r:] == ${c.v});`,
        answer: `constexpr std::meta::info r = ^^${c.n};`,
        hints: ['Reflect the variable that holds the value.', `^^${c.n}`],
      }),
    },
    {
      form: 'fix', vary: PICKS, make: (p) => ({
        ask: '^^ does not take an expression. Give the result a name, and reflect the name: it is there already.',
        before: `constexpr int ${p.a} = ${p.av};\nconstexpr int ${p.b} = ${p.bv};\nconstexpr int sum = ${p.a} + ${p.b};`,
        start: `constexpr std::meta::info r = ^^(${p.a} + ${p.b});`,
        after: `static_assert([:r:] == ${Number(p.av) + Number(p.bv)});`,
        answer: 'constexpr std::meta::info r = ^^sum;',
        hints: ['The third constant holds the result of that expression.', '^^sum'],
      }),
    },
    {
      form: 'predict',
      vary: CONSTS.flatMap((c) => [
        { c, expr: `^^${c.n} == ^^same`, yes: false, hint: 'The bubble holds the variable, not its value.' },
        { c, expr: `is_variable(^^${c.n})`, yes: true, hint: 'The bubble holds the variable, not its value.' },
      ]),
      make: ({ c, expr, yes, hint }) => ({
        ask: 'Two constants with the same value. Does this hold? Answer true or false.',
        before: `constexpr int ${c.n} = ${c.v};\nconstexpr int same = ${c.v};`,
        pre: `static_assert((${expr}) == `, post: ');',
        answer: String(yes),
        hints: [hint, String(yes)],
      }),
    },
    {
      form: 'write',
      vary: [{ twice: 'area', once: 'volume' }, { twice: 'cut', once: 'glue' }, { twice: 'weight', once: 'price' }],
      make: ({ twice, once }) => ({
        ask: `Two functions are called ${twice}, so ^^${twice} is refused. Put the function that is alone with its name in a bubble.`,
        before: `constexpr int ${twice}(int a, int b) { return a * b; }\nconstexpr double ${twice}(double a) { return 3 * a; }\n`
          + `constexpr int ${once}(int a, int b, int c) { return a * b * c; }`,
        pre: 'constexpr std::meta::info r = ', post: ';',
        after: 'static_assert(is_function(r));',
        answer: `^^${once}`,
        hints: ['A name that stands for one function only can be reflected.', `^^${once}`],
      }),
    },
  ],

  'reflect-constant': [
    {
      form: 'write', vary: VALS, make: ({ lit, t }) => ({
        ask: `Put the value ${lit} into a bubble.`,
        pre: 'constexpr std::meta::info v = ', post: ';',
        after: `static_assert([:v:] == ${lit});\nstatic_assert(type_of(v) == ^^${t});`,
        answer: `std::meta::reflect_constant(${lit})`,
        hints: ['^^ takes only names. A tool puts a value into a bubble; write std::meta:: in front of it.', 'std::meta::reflect_constant'],
      }),
    },
    {
      form: 'predict',
      vary: [
        { a: '42', b: '42', yes: true, hint: 'Equal values of the same type: equal bubbles.' },
        { a: '42', b: '43', yes: false, hint: 'Two different values.' },
        { a: '1', b: '1L', yes: false, hint: 'The same number, but an int and a long.' },
        { a: '7', b: '7', yes: true, hint: 'Equal values of the same type: equal bubbles.' },
        { a: "'x'", b: "'y'", yes: false, hint: 'Two different values.' },
        { a: '2', b: '2.0', yes: false, hint: 'The same number, but an int and a double.' },
      ],
      make: ({ a, b, yes, hint }) => ({
        ask: 'Are the two bubbles equal? Answer true or false.',
        pre: `static_assert((std::meta::reflect_constant(${a}) == std::meta::reflect_constant(${b})) == `, post: ');',
        answer: String(yes),
        hints: [hint, String(yes)],
      }),
    },
    {
      form: 'write', vary: VALS, make: ({ lit, t }) => ({
        ask: 'Take the value out of the bubble again.',
        before: `constexpr std::meta::info v = std::meta::reflect_constant(${lit});`,
        pre: `constexpr ${t} back = `, post: ';',
        after: `static_assert(back == ${lit});`,
        answer: '[:v:]',
        uses: ['v'],
        hints: ['v is a constant, so the splice works on it.', 'The splice [: :]'],
      }),
    },
    {
      form: 'fix', vary: VALS.slice(0, 4), make: ({ lit }) => ({
        ask: `^^ takes a name, and ${lit} is a value. Use the tool that puts a value into a bubble.`,
        start: `constexpr std::meta::info v = ^^${lit};`,
        after: `static_assert([:v:] == ${lit});`,
        answer: `constexpr std::meta::info v = std::meta::reflect_constant(${lit});`,
        hints: ['The tool is called with the value as its argument.', 'std::meta::reflect_constant'],
      }),
    },
    {
      form: 'fix', vary: VALS.slice(0, 4), make: ({ lit }) => ({
        ask: 'The compiler does not find the tool: its argument is a plain value and says nothing about std::meta. Say where the tool lives.',
        start: `constexpr std::meta::info v = reflect_constant(${lit});`,
        after: `static_assert([:v:] == ${lit});`,
        answer: `constexpr std::meta::info v = std::meta::reflect_constant(${lit});`,
        hints: ['Write the namespace in front of the tool.', 'std::meta::'],
      }),
    },
    {
      form: 'predict', vary: [['int', 3], ['char', 8], ['double', 2], ['bool', 16]], make: ([t, n]) => ({
        ask: 'The second template argument is a value in a bubble. Which value?',
        includes: ['<array>'],
        before: `constexpr std::meta::info second = template_arguments_of(^^std::array<${t}, ${n}>)[1];`,
        pre: 'static_assert(second == std::meta::reflect_constant(std::size_t{', post: '}));',
        answer: String(n),
        hints: ['The number between < and >.', String(n)],
      }),
    },
  ],

  'splice-needs-constant': [
    {
      form: 'fix', vary: CONSTS, make: (c) => ({
        ask: 'Inside the function r is an ordinary variable, and a splice needs a constant. Make r one.',
        before: `constexpr int ${c.n} = ${c.v};\nconsteval int value() {`,
        start: `  std::meta::info r = ^^${c.n};`,
        after: `  return [:r:];\n}\nstatic_assert(value() == ${c.v});`,
        answer: `  constexpr std::meta::info r = ^^${c.n};`,
        hints: ['One word in front of the declaration makes it a constant.', 'constexpr'],
      }),
    },
    {
      form: 'write',
      vary: PICKS.flatMap((p) => [{ p, arg: 'true', val: p.av }, { p, arg: 'false', val: p.bv }]),
      make: ({ p, arg, val }) => ({
        ask: `pick hands back a bubble. Splice the result of pick(${arg}) out here, where it is a constant.`,
        before: pdecl(p),
        pre: 'constexpr int n = ', post: ';',
        after: `static_assert(n == ${val});`,
        answer: `[:pick(${arg}):]`,
        uses: ['pick'],
        hints: ['Out here the call can be worked out at once, so it may stand inside a splice.', '[: pick( ... ) :]'],
      }),
    },
    {
      form: 'predict',
      vary: PICKS.flatMap((p) => [{ p, arg: 'true', val: p.av }, { p, arg: 'false', val: p.bv }]),
      make: ({ p, arg, val }) => ({
        ask: 'The call is a constant here, so it can be spliced. Which value comes out?',
        before: pdecl(p),
        pre: `static_assert([:pick(${arg}):] == `, post: ');',
        answer: val,
        hints: ['pick hands back the bubble of one of the two constants.', val],
      }),
    },
    {
      form: 'fix', vary: CONSTS, make: (c) => ({
        ask: `A parameter is never a constant, so it cannot be spliced. Drop the parameter and splice ^^${c.n} itself.`,
        before: `constexpr int ${c.n} = ${c.v};`,
        start: 'consteval int value(std::meta::info r) { return [:r:]; }',
        after: `static_assert(value() == ${c.v});`,
        answer: `consteval int value() { return [:^^${c.n}:]; }`,
        hints: ['^^ and a name is a constant everywhere.', `[:^^${c.n}:]`],
      }),
    },
  ],

  'extract': [
    {
      form: 'write',
      vary: [{ t: 'int', lit: '21', out: '42' }, { t: 'long', lit: '21L', out: '42L' }, { t: 'double', lit: '1.5', out: '3.0' }],
      make: ({ t, lit, out }) => ({
        ask: 'The bubble arrives as a parameter, so it cannot be spliced. Take the value out with a tool.',
        before: `consteval ${t} doubled(std::meta::info r) {`,
        pre: '  return 2 * ', post: ';',
        after: `}\nstatic_assert(doubled(std::meta::reflect_constant(${lit})) == ${out});`,
        answer: `extract<${t}>(r)`,
        hints: ['The tool is told the type of the value between < and >.', 'extract'],
      }),
    },
    {
      form: 'fix',
      vary: [{ t: 'int', lit: '21', out: '42' }, { t: 'long', lit: '21L', out: '42L' }, { t: 'double', lit: '1.5', out: '3.0' }],
      make: ({ t, lit, out }) => ({
        ask: 'A parameter cannot be spliced. Take the value out with the tool that works on a parameter.',
        start: `consteval ${t} doubled(std::meta::info r) { return 2 * [:r:]; }`,
        after: `static_assert(doubled(std::meta::reflect_constant(${lit})) == ${out});`,
        answer: `consteval ${t} doubled(std::meta::info r) { return 2 * extract<${t}>(r); }`,
        hints: ['A function call instead of the splice: it is told the type and given the bubble.', `extract<${t}>(r)`],
      }),
    },
    {
      form: 'predict', vary: CONSTS, make: (c) => ({
        ask: 'extract reads a constant variable too. Which value comes out?',
        before: `constexpr int ${c.n} = ${c.v};`,
        pre: `static_assert(extract<int>(^^${c.n}) == `, post: ');',
        answer: c.v,
        hints: ['The value of the constant.', c.v],
      }),
    },
    {
      form: 'fill',
      vary: [{ lit: '2.5', t: 'double' }, { lit: "'x'", t: 'char' }, { lit: 'true', t: 'bool' }, { lit: '7L', t: 'long' }, { lit: '42', t: 'int' }],
      make: ({ lit, t }) => ({
        ask: `extract must be told the type of the value in the bubble. Which type holds ${lit}?`,
        pre: 'static_assert(extract<', post: `>(std::meta::reflect_constant(${lit})) == ${lit});`,
        answer: t,
        hints: ['The exact type of the literal. A type that only converts is refused.', t],
      }),
    },
  ],

  'annotations': [
    {
      form: 'write', vary: NOTED, make: ({ s, m, v }) => ({
        ask: `Pin the value ${v} on the member ${m}.`,
        before: `struct ${s} {`,
        pre: '  ', post: ` int ${m};`,
        after: `  int plain;\n};\nstatic_assert(annotations_of(^^${s}::${m}).size() == 1);\nstatic_assert(extract<int>(annotations_of(^^${s}::${m})[0]) == ${v});`,
        answer: `[[=${v}]]`,
        hints: ['Double brackets as for an attribute, and an = in front of the value.', '[[= ]]'],
      }),
    },
    {
      form: 'predict',
      vary: NOTED.flatMap(({ s, m, v }) => [
        { s, m, v, of: m, n: 1 }, { s, m, v, of: 'plain', n: 0 }, { s, m, v, of: 'both', n: 2 },
      ]),
      make: ({ s, m, v, of, n }) => ({
        ask: `How many annotations does the list hold for ${of}?`,
        before: `struct ${s} { [[=${v}]] int ${m}; int plain; [[=${v}, =${Number(v) + 1}]] int both; };`,
        pre: `static_assert(annotations_of(^^${s}::${of}).size() == `, post: ');',
        answer: String(n),
        hints: ['Count the values that are pinned on this member with =.', String(n)],
      }),
    },
    {
      form: 'write', vary: NOTED, make: ({ s, m, v }) => ({
        ask: `Read the value that is pinned on ${m}: take the first annotation from the list.`,
        before: `struct ${s} { [[=${v}]] int ${m}; int plain; };`,
        pre: 'static_assert(extract<int>(', post: `) == ${v});`,
        answer: `annotations_of(^^${s}::${m})[0]`,
        hints: ['One tool lists the annotations of a thing. The first is at [0].', 'annotations_of'],
      }),
    },
    {
      form: 'fix', vary: NOTED, make: ({ s, m, v }) => ({
        ask: 'Without the = this is an attribute, and a number is no attribute. Make it an annotation.',
        before: `struct ${s} {`,
        start: `  [[${v}]] int ${m};`,
        after: `  int plain;\n};\nstatic_assert(extract<int>(annotations_of(^^${s}::${m})[0]) == ${v});`,
        answer: `  [[=${v}]] int ${m};`,
        hints: ['One character in front of the value.', '[[= ]]'],
      }),
    },
  ],

  'annotations-typed': [
    {
      form: 'write', vary: MARKS, make: (k) => ({
        ask: `Does the member carry the mark ${k.mark}? Write the test.`,
        before: `${kdecl(k)}\nconsteval bool marked(std::meta::info m) {`,
        pre: '  return ', post: ';',
        after: `}\nstatic_assert(marked(^^${k.cls}::${k.m1}));\nstatic_assert(!marked(^^${k.cls}::${k.m2}));`,
        answer: `!annotations_of_with_type(m, ^^${k.mark}).empty()`,
        hints: ['One tool lists only the annotations of one type. The member is marked if that list is not empty.', 'annotations_of_with_type'],
      }),
    },
    {
      form: 'write', vary: MARKS, make: (k) => ({
        ask: `Put the mark ${k.mark} on the member ${k.m1}.`,
        before: `struct ${k.mark} {};\nstruct ${k.cls} {`,
        pre: '  ', post: ` int ${k.m1};`,
        after: `  int plain;\n};\nstatic_assert(annotations_of_with_type(^^${k.cls}::${k.m1}, ^^${k.mark}).size() == 1);`,
        answer: `[[=${k.mark}{}]]`,
        hints: ['The annotation is a value: an object of the marker type.', `[[=${k.mark}{}]]`],
      }),
    },
    {
      form: 'predict', vary: MARKS, make: (k) => ({
        ask: `The annotation on ${k.m2} carries data. Which number comes out?`,
        before: `${kdecl(k)}\nconstexpr std::meta::info note = annotations_of_with_type(^^${k.cls}::${k.m2}, ^^${k.data})[0];`,
        pre: `static_assert(extract<${k.data}>(note).${k.field} == `, post: ');',
        answer: k.val,
        hints: ['extract hands back the whole value that was pinned on the member.', k.val],
      }),
    },
    {
      form: 'predict',
      vary: MARKS.flatMap((k) => [
        { k, m: k.m1, type: k.data, n: 0 }, { k, m: k.m2, type: k.data, n: 1 }, { k, m: 'plain', type: k.mark, n: 0 },
      ]),
      make: ({ k, m, type, n }) => ({
        ask: `How many annotations of the type ${type} does ${m} carry?`,
        before: kdecl(k),
        pre: `static_assert(annotations_of_with_type(^^${k.cls}::${m}, ^^${type}).size() == `, post: ');',
        answer: String(n),
        hints: ['Only annotations of exactly this type are listed.', String(n)],
      }),
    },
    {
      form: 'fix', vary: MARKS, make: (k) => ({
        ask: 'The tool asks for the type as a bubble. Repair the line.',
        before: `${kdecl(k)}\nconsteval bool marked(std::meta::info m) {`,
        start: `  return !annotations_of_with_type(m, ${k.mark}).empty();`,
        after: `}\nstatic_assert(marked(^^${k.cls}::${k.m1}));`,
        answer: `  return !annotations_of_with_type(m, ^^${k.mark}).empty();`,
        hints: ['A type goes into a bubble with ^^.', `^^${k.mark}`],
      }),
    },
  ],

  'constexpr-exceptions': [
    {
      form: 'predict',
      vary: DIVS.flatMap((v) => [{ v, n: v.d * 4, out: 4 }, { v, n: v.d * 4 + 1, out: 0 }]),
      make: ({ v, n, out }) => ({
        ask: 'All of this runs at compile time. Which value comes out?',
        before: `${thrower(v)}\n${catcher(v)}`,
        pre: `static_assert(${v.word}_or_zero(${n}) == `, post: ');',
        answer: String(out),
        hints: [out ? 'Nothing is thrown for this number.' : 'The exception is thrown, and caught one function further out.', String(out)],
      }),
    },
    {
      form: 'write', vary: DIVS, make: (v) => ({
        ask: 'Catch the int that is thrown, and hand back 0 then.',
        before: `${thrower(v)}\nconsteval int ${v.word}_or_zero(int n) {`,
        pre: `  try { return checked_${v.word}(n); } `, post: '',
        after: `}\nstatic_assert(${v.word}_or_zero(${v.d * 4}) == 4);\nstatic_assert(${v.word}_or_zero(${v.d * 4 + 1}) == 0);`,
        answer: 'catch (int) { return 0; }',
        hints: ['A handler as at run time: the word, the type in parentheses, a block.', 'catch (int) { ... }'],
      }),
    },
    {
      form: 'write', vary: DIVS, make: (v) => ({
        ask: `The function shall refuse a number that ${v.d} does not divide. Throw the number.`,
        before: `consteval int checked_${v.word}(int n) {`,
        pre: `  if (n % ${v.d} != 0) `, post: ';',
        after: `  return n / ${v.d};\n}\n${catcher(v)}\nstatic_assert(${v.word}_or_zero(${v.d * 4 + 1}) == 0);`,
        answer: 'throw n',
        uses: ['throw'],
        hints: ['As at run time: one word and the value.', 'throw'],
      }),
    },
    {
      form: 'fix', vary: DIVS, make: (v) => ({
        ask: 'Nothing catches the exception here, so it stops the compilation. Call the function that catches it.',
        before: `${thrower(v)}\n${catcher(v)}`,
        start: `static_assert(checked_${v.word}(${v.d * 4 + 1}) == 0);`,
        answer: `static_assert(${v.word}_or_zero(${v.d * 4 + 1}) == 0);`,
        hints: ['One of the two functions has a try and a catch.', `${v.word}_or_zero`],
      }),
    },
  ],

  'has-identifier': [
    {
      form: 'predict',
      vary: [
        { before: decl(STRUCTS[0]), thing: 'Point', yes: true, hint: 'A class has the name it was declared with.' },
        { before: decl(STRUCTS[0]), thing: 'Point::x', yes: true, hint: 'A member has the name it was declared with.' },
        { before: '', thing: 'int', yes: false, hint: 'int is a keyword, not a name somebody gave.' },
        { before: '', thing: 'double', yes: false, hint: 'double is a keyword, not a name somebody gave.' },
        { before: '', thing: '::', yes: false, hint: 'The global namespace has no name.' },
        ...TPLS.flatMap((t) => [
          { before: tdecl(t), thing: `${t.name}<${t.arg}>`, yes: false, hint: 'Only the template carries the name.' },
          { before: tdecl(t), thing: t.name, yes: true, hint: 'The template carries the name.' },
        ]),
      ],
      make: ({ before, thing, yes, hint }) => ({
        ask: 'Does this thing have a name of its own? Answer true or false.',
        before,
        pre: `static_assert(has_identifier(^^${thing}) == `, post: ');',
        answer: String(yes),
        hints: [hint, String(yes)],
      }),
    },
    {
      form: 'write', vary: STRUCTS, make: (s) => ({
        ask: 'identifier_of refuses a thing without a name. Ask first.',
        includes: ['<string_view>'],
        before: `${decl(s)}\nconsteval std::string_view name_or_dash(std::meta::info r) {`,
        pre: '  return ', post: ' ? identifier_of(r) : "-";',
        after: `}\nstatic_assert(name_or_dash(^^int) == "-");\nstatic_assert(name_or_dash(^^${s.name}) == "${s.name}");`,
        answer: 'has_identifier(r)',
        hints: ['One tool tells whether a thing has a name.', 'has_identifier'],
      }),
    },
    {
      form: 'fix', vary: TPLS, make: (t) => ({
        ask: `${t.name}<${t.arg}> has no name of its own, so this is refused. Ask its template for the name.`,
        before: tdecl(t),
        start: `static_assert(identifier_of(^^${t.name}<${t.arg}>) == "${t.name}");`,
        answer: `static_assert(identifier_of(template_of(^^${t.name}<${t.arg}>)) == "${t.name}");`,
        hints: ['One tool gets from a specialization to its template.', 'template_of'],
      }),
    },
    {
      form: 'predict',
      vary: FUNCS.slice(0, 2).flatMap((fn) => [0, 1].map((i) => ({ fn, i }))),
      make: ({ fn, i }) => ({
        ask: `Does the ${ORDINAL[i]} parameter have a name? Answer true or false.`,
        before: `${fn.ret} ${fn.f}(${fn.params[0][0]} ${fn.params[0][1]}, ${fn.params[1][0]});`,
        pre: `static_assert(has_identifier(parameters_of(^^${fn.f})[${i}]) == `, post: ');',
        answer: String(i === 0),
        hints: ['Look at the declaration: one parameter was left without a name.', String(i === 0)],
      }),
    },
  ],

  'meta-exception': [
    {
      form: 'write', vary: STRUCTS.slice(0, 3), make: (s) => ({
        ask: 'A tool that refuses throws. Name the type of the exception, so that the handler catches it.',
        before: `${decl(s)}\nconsteval bool refuses(std::meta::info r) {\n  try { (void)identifier_of(r); }`,
        pre: '  catch (', post: ') { return true; }',
        after: `  return false;\n}\nstatic_assert(refuses(^^int));\nstatic_assert(!refuses(^^${s.name}));`,
        answer: 'const std::meta::exception&',
        uses: ['std::meta::exception'],
        hints: ['The tools of reflection all throw one type, which lives in std::meta.', 'std::meta::exception'],
      }),
    },
    {
      form: 'fill', vary: REFUSALS, make: ({ tool, bad }) => ({
        ask: 'from() names the tool that refused, as a bubble. Which tool was it?',
        before: `struct Point { int x; int y; };\nconsteval std::meta::info who() {\n  try { (void)${tool}(${bad}); }\n`
          + '  catch (const std::meta::exception& e) { return e.from(); }\n  return {};\n}',
        pre: 'static_assert(who() == ^^std::meta::', post: ');',
        answer: tool,
        hints: ['Only one tool is called inside the try.', tool],
      }),
    },
    {
      form: 'fix',
      vary: [
        { before: 'struct Point { int x; int y; };\nconsteval std::meta::info outer(std::meta::info r) {', start: '  return parent_of(r);',
          answer: '  return has_parent(r) ? parent_of(r) : r;', after: '}\nstatic_assert(outer(^^Point::x) == ^^Point);\nstatic_assert(outer(^^::) == ^^::);',
          ask: 'The global namespace has no parent, and the tool refuses. Ask first, and hand back r itself then.', tool: 'has_parent' },
        { before: `${tdecl(TPLS[0])}\nstruct Point { int x; int y; };\nconsteval std::size_t holes(std::meta::info r) {`, start: '  return template_arguments_of(r).size();',
          answer: '  return has_template_arguments(r) ? template_arguments_of(r).size() : 0;',
          after: '}\nstatic_assert(holes(^^Box<int>) == 1);\nstatic_assert(holes(^^Point) == 0);',
          ask: 'A plain class has no template arguments, and the tool refuses. Ask first, and hand back 0 then.', tool: 'has_template_arguments' },
        { before: 'struct Point { int x; int y; };\nconsteval std::size_t name_length(std::meta::info r) {', start: '  return identifier_of(r).size();',
          answer: '  return has_identifier(r) ? identifier_of(r).size() : 0;',
          after: '}\nstatic_assert(name_length(^^Point) == 5);\nstatic_assert(name_length(^^int) == 0);',
          ask: 'int has no name, and the tool refuses. Ask first, and hand back 0 then.', tool: 'has_identifier' },
      ],
      make: ({ before, start, answer, after, ask, tool }) => ({
        ask, before, start, after, answer,
        hints: ['Every tool that can refuse has a partner that asks first: has_ and what is wanted.', tool],
      }),
    },
    {
      form: 'predict',
      vary: STRUCTS.slice(0, 3).flatMap((s) => [{ s, thing: 'int', out: 2 }, { s, thing: s.name, out: 1 }]),
      make: ({ s, thing, out }) => ({
        ask: 'Which value comes out?',
        before: `${decl(s)}\nconsteval int tries(std::meta::info r) {\n  try { (void)identifier_of(r); return 1; }\n`
          + '  catch (const std::meta::exception&) { return 2; }\n}',
        pre: `static_assert(tries(^^${thing}) == `, post: ');',
        answer: String(out),
        hints: [out === 2 ? 'int has no name, so the tool throws.' : 'The class has a name, so nothing is thrown.', String(out)],
      }),
    },
  ],

  'splice-template': [
    {
      form: 'write', vary: TPLS, make: (t) => ({
        ask: `t holds the template ${t.name}. Splice it, fill it with ${t.arg}, and an object of that class is made.`,
        before: `${tdecl(t)}\nconstexpr std::meta::info t = ^^${t.name};`,
        pre: 'constexpr ', post: ` made{${SAMPLE[/** @type {keyof typeof SAMPLE} */ (t.arg)]}};`,
        after: `static_assert(made.value == ${SAMPLE[/** @type {keyof typeof SAMPLE} */ (t.arg)]});`,
        answer: `typename [:t:]<${t.arg}>`,
        uses: ['[:t:]'],
        hints: ['The splice of the template, then the argument between < and >, and one word in front that announces a type.', 'typename [:t:]< >'],
      }),
    },
    {
      form: 'write',
      vary: [{ t: 'int', arg: '4', out: '8' }, { t: 'double', arg: '1.5', out: '3.0' }, { t: 'long', arg: '21L', out: '42L' }],
      make: ({ t, arg, out }) => ({
        ask: `t holds the function template twice. Splice it and fill it with ${t}, so that it can be called.`,
        before: `${TWICE}\nconstexpr std::meta::info t = ^^twice;`,
        pre: 'static_assert(', post: `(${arg}) == ${out});`,
        answer: `template [:t:]<${t}>`,
        uses: ['[:t:]'],
        hints: ['The splice, then the argument between < and >, and in front the word that announces a template.', 'template [:t:]< >'],
      }),
    },
    {
      form: 'fix', vary: TPLS, make: (t) => ({
        ask: 'Inside an expression the compiler does not expect a type. Announce that one comes out of the splice.',
        before: `${tdecl(t)}\nconstexpr std::meta::info t = ^^${t.name};`,
        start: `static_assert(sizeof([:t:]<${t.arg}>) == sizeof(${t.arg}));`,
        answer: `static_assert(sizeof(typename [:t:]<${t.arg}>) == sizeof(${t.arg}));`,
        hints: ['One word in front of the splice says: this is a type.', 'typename'],
      }),
    },
    {
      form: 'write', vary: TPLS, make: (t) => ({
        ask: `Make an object of ${t.name}<${t.arg}> right inside the expression, from the bubble t.`,
        before: `${tdecl(t)}\nconstexpr std::meta::info t = ^^${t.name};`,
        pre: 'static_assert(', post: `{${SAMPLE[/** @type {keyof typeof SAMPLE} */ (t.arg)]}}.value == ${SAMPLE[/** @type {keyof typeof SAMPLE} */ (t.arg)]});`,
        answer: `typename [:t:]<${t.arg}>`,
        uses: ['[:t:]'],
        hints: ['Inside an expression the word that announces a type must stand in front of the splice.', 'typename [:t:]< >'],
      }),
    },
    {
      form: 'predict',
      vary: [{ t: 'int', arg: '4', out: '8' }, { t: 'int', arg: '21', out: '42' }, { t: 'long', arg: '5L', out: '10' }],
      make: ({ t, arg, out }) => ({
        ask: 'The spliced template is filled and called. Which value comes out?',
        before: `${TWICE}\nconstexpr std::meta::info t = ^^twice;`,
        pre: `static_assert(template [:t:]<${t}>(${arg}) == `, post: ');',
        answer: out,
        hints: ['twice adds its argument to itself.', out],
      }),
    },
  ],
  'splice-namespace': [
    {
      form: 'write', vary: NSC, make: (k) => ({
        ask: `ns holds a namespace. Reach the constant ${k.c} through the bubble.`,
        before: `${nsdecl(k)}\nconstexpr std::meta::info ns = ^^${k.ns};`,
        pre: 'static_assert(', post: ` == ${k.v});`,
        answer: `[:ns:]::${k.c}`,
        uses: ['[:ns:]'],
        hints: ['Splice the bubble where the name of the namespace would stand, in front of ::', `[:ns:]::${k.c}`],
      }),
    },
    {
      form: 'write', vary: NSC, make: (k) => ({
        ask: 'Give the namespace in the bubble a second name: again.',
        before: `${nsdecl(k)}\nconstexpr std::meta::info ns = ^^${k.ns};`,
        pre: 'namespace again = ', post: ';',
        after: `static_assert(again::${k.c} == ${k.v});`,
        answer: '[:ns:]',
        uses: ['[:', 'ns'],
        hints: ['A namespace alias takes a splice where the name of a namespace would stand.', 'The splice [: :]'],
      }),
    },
    {
      form: 'predict',
      vary: NSC.flatMap((k) => [{ k, pick: k.ns, out: k.v }, { k, pick: k.other, out: k.ov }]),
      make: ({ k, pick, out }) => ({
        ask: `Two namespaces, each with a constant ${k.c}. Which value does the splice reach?`,
        before: `${nsboth(k)}\nconstexpr std::meta::info ns = ^^${pick};`,
        pre: `static_assert([:ns:]::${k.c} == `, post: ');',
        answer: out,
        hints: ['The bubble holds one of the two namespaces. The name is looked up in that one.', out],
      }),
    },
    {
      form: 'fix', vary: NSC, make: (k) => ({
        ask: 'ns is a bubble, not a namespace, so :: cannot follow it. Splice it.',
        before: `${nsdecl(k)}\nconstexpr std::meta::info ns = ^^${k.ns};`,
        start: `static_assert(ns::${k.c} == ${k.v});`,
        answer: `static_assert([:ns:]::${k.c} == ${k.v});`,
        hints: ['Put the bubble into the splice frame, and the namespace comes out.', '[:ns:]::'],
      }),
    },
  ],

  'info-template-param': [
    {
      form: 'fill', vary: ['int', 'double', 'char'], make: (t) => ({
        ask: 'The template takes a bubble as its argument. Which type does the parameter R have?',
        pre: 'template <', post: ' R> constexpr std::size_t size_via = sizeof(typename [:R:]);',
        after: `static_assert(size_via<^^${t}> == sizeof(${t}));`,
        answer: 'std::meta::info',
        hints: ['The type of every bubble.', 'std::meta::info'],
      }),
    },
    {
      form: 'write', vary: CONSTS, make: (c) => ({
        ask: `Hand the template the constant ${c.n}, as a bubble.`,
        before: `constexpr int ${c.n} = ${c.v};\ntemplate <std::meta::info R> constexpr int value_via = [:R:];`,
        pre: 'static_assert(value_via<', post: `> == ${c.v});`,
        answer: `^^${c.n}`,
        hints: ['The template argument is a bubble: two carets and the name.', `^^${c.n}`],
      }),
    },
    {
      form: 'write', vary: STRUCTS.slice(0, 3), make: (s) => ({
        ask: 'type_via shall be the type that the bubble R holds. Inside a template, R is a constant.',
        includes: ['<type_traits>'],
        before: decl(s),
        pre: 'template <std::meta::info R> using type_via = ', post: ';',
        after: `static_assert(std::is_same_v<type_via<^^${s.name}>, ${s.name}>);`,
        answer: '[:R:]',
        hints: ['A constant bubble can go into the splice frame.', '[:R:]'],
      }),
    },
    {
      form: 'fix', vary: CONSTS, make: (c) => ({
        ask: 'A function parameter cannot be spliced. Make R a template parameter; the call below is written for that.',
        before: `constexpr int ${c.n} = ${c.v};`,
        start: 'consteval int value(std::meta::info R) { return [:R:]; }',
        after: `static_assert(value<^^${c.n}>() == ${c.v});`,
        answer: 'template <std::meta::info R> consteval int value() { return [:R:]; }',
        hints: ['Move the parameter out of the parentheses into a template head in front of the function.', 'template <std::meta::info R>'],
      }),
    },
    {
      form: 'predict', vary: STRUCTS, make: (s) => ({
        ask: 'The bubble arrives as a template argument. Which number comes out?',
        before: `${decl(s)}\n${KEY}\ntemplate <std::meta::info R>\nconstexpr std::size_t count_via = nonstatic_data_members_of(R, key).size();`,
        pre: `static_assert(count_via<^^${s.name}> == `, post: ');',
        answer: String(s.fields.length),
        hints: ['Inside the template R is a bubble like any other: here its members are counted.', String(s.fields.length)],
      }),
    },
  ],

  'display-string': [
    {
      form: 'write',
      vary: [
        { before: '', thing: 'int' }, { before: '', thing: 'double' },
        { before: tdecl(TPLS[0]), thing: 'Box<int>' }, { before: tdecl(TPLS[1]), thing: 'Shelf<double>' },
      ],
      make: ({ before, thing }) => ({
        ask: `${thing} has no identifier. Get a readable description of it for a message.`,
        before,
        pre: 'static_assert(!', post: '.empty());',
        answer: `display_string_of(^^${thing})`,
        uses: ['display_string_of'],
        hints: ['One tool describes anything, also what has no name.', 'display_string_of'],
      }),
    },
    {
      form: 'write', vary: STRUCTS, make: (s) => ({
        ask: `The message of this check is computed. Add a description of ${s.name} to it, as a std::string.`,
        includes: ['<string>'],
        before: decl(s),
        pre: `static_assert(sizeof(${s.name}) < 64, "too large: " + `, post: ');',
        answer: `std::string(display_string_of(^^${s.name}))`,
        uses: ['display_string_of'],
        hints: ['The tool hands back a string_view. Make a std::string of it, so that + works.', 'std::string(display_string_of( ... ))'],
      }),
    },
    {
      form: 'predict',
      vary: [
        { before: '', expr: '!display_string_of(^^int).empty()', yes: true, hint: 'A description exists for anything.' },
        { before: '', expr: 'has_identifier(^^int)', yes: false, hint: 'int is a keyword, not a name somebody gave.' },
        { before: tdecl(TPLS[0]), expr: '!display_string_of(^^Box<int>).empty()', yes: true, hint: 'A description exists for anything.' },
        { before: tdecl(TPLS[0]), expr: 'has_identifier(^^Box<int>)', yes: false, hint: 'Only the template carries the name.' },
        { before: '', expr: '!display_string_of(^^const double*).empty()', yes: true, hint: 'A description exists for anything.' },
      ],
      make: ({ before, expr, yes, hint }) => ({
        ask: 'Does this hold? Answer true or false.',
        before,
        pre: `static_assert((${expr}) == `, post: ');',
        answer: String(yes),
        hints: [hint, String(yes)],
      }),
    },
    {
      form: 'fix',
      vary: [
        { before: '', thing: 'int' }, { before: '', thing: 'double' }, { before: tdecl(TPLS[0]), thing: 'Box<int>' },
      ],
      make: ({ before, thing }) => ({
        ask: `${thing} has no identifier, so this is refused. Use the tool that describes anything.`,
        before,
        start: `static_assert(identifier_of(^^${thing}).size() > 0);`,
        answer: `static_assert(display_string_of(^^${thing}).size() > 0);`,
        hints: ['A description is not a name, but it exists for everything.', 'display_string_of'],
      }),
    },
    {
      form: 'fix', vary: STRUCTS.slice(0, 3), make: (s) => ({
        ask: 'The wording of a description is up to the compiler. To compare a name, ask for the identifier.',
        before: decl(s),
        start: `static_assert(display_string_of(^^${s.name}) == "struct ${s.name}");`,
        answer: `static_assert(identifier_of(^^${s.name}) == "${s.name}");`,
        hints: ['The identifier is the plain name, the same with every compiler.', 'identifier_of'],
      }),
    },
  ],

  'source-location': [
    {
      form: 'write', vary: STRUCTS, make: (s) => ({
        ask: `Where was ${s.name} declared? Get its place in the source.`,
        before: decl(s),
        pre: 'static_assert(', post: '.line() > 0);',
        answer: `source_location_of(^^${s.name})`,
        uses: ['source_location_of'],
        hints: ['One tool hands back a std::source_location for a bubble.', 'source_location_of'],
      }),
    },
    {
      form: 'predict',
      vary: [['Tall', 'a', 1], ['Tall', 'b', 2], ['Tall', 'c', 3], ['Rack', 'b', 2], ['Rack', 'c', 3]],
      make: ([name, m, lines]) => ({
        ask: `How many lines below the start of ${name} is the member ${m} declared?`,
        before: `struct ${name} {\n  int a;\n  int b;\n  int c;\n};`,
        pre: `static_assert(source_location_of(^^${name}::${m}).line() - source_location_of(^^${name}).line() == `, post: ');',
        answer: String(lines),
        hints: ['Count the lines from the line with struct to the line of the member.', String(lines)],
      }),
    },
    {
      form: 'write',
      vary: [['limit', 'total'], ['width', 'stock'], ['teeth', 'count']],
      make: ([a, b]) => ({
        ask: 'Was a declared in an earlier line than b? Write the left side of the comparison.',
        before: `constexpr int ${a} = 5;\nint ${b} = 0;\nconsteval bool declared_before(std::meta::info a, std::meta::info b) {`,
        pre: '  return ', post: ' < source_location_of(b).line();',
        after: `}\nstatic_assert(declared_before(^^${a}, ^^${b}));\nstatic_assert(!declared_before(^^${b}, ^^${a}));`,
        answer: 'source_location_of(a).line()',
        hints: ['The same as on the right side, for a.', 'source_location_of(a).line()'],
      }),
    },
    {
      form: 'predict', vary: ['int', 'double', 'char'], make: (t) => ({
        ask: `${t} is declared nowhere in a file. Which line does its location give?`,
        pre: `static_assert(source_location_of(^^${t}).line() == `, post: ');',
        answer: '0',
        hints: ['The location is empty.', '0'],
      }),
    },
    {
      form: 'predict',
      vary: [
        { before: 'struct Point { int x; int y; };', cls: 'Point', m: 'y', yes: true },
        { before: 'struct Point {\n  int x;\n  int y;\n};', cls: 'Point', m: 'y', yes: false },
        { before: 'struct Size { int width; int height; };', cls: 'Size', m: 'height', yes: true },
        { before: 'struct Size {\n  int width;\n  int height;\n};', cls: 'Size', m: 'width', yes: false },
      ],
      make: ({ before, cls, m, yes }) => ({
        ask: `Are ${cls} and its member ${m} declared in the same line? Answer true or false.`,
        before: `${before}\nconstexpr auto a = source_location_of(^^${cls}).line();\nconstexpr auto b = source_location_of(^^${cls}::${m}).line();`,
        pre: 'static_assert((a == b) == ', post: ');',
        answer: String(yes),
        hints: ['Look at how the class is written down.', String(yes)],
      }),
    },
  ],

  'kinds-template': [
    {
      form: 'fill', vary: KT, make: (k) => ({
        ask: `${k.name} is ${k.kind}. Which tool says yes to this kind of template only?`,
        before: `${KT_ALL}\nconsteval bool test(std::meta::info r) {`,
        pre: '  return ', post: '(r);',
        after: `}\nstatic_assert(test(^^${k.name}));\nstatic_assert(${KT.filter((o) => o !== k).map((o) => `!test(^^${o.name})`).join(' && ')});`,
        answer: k.tool,
        hints: ['is_template says yes to all four. The tool wanted names the kind.', k.tool],
      }),
    },
    {
      form: 'predict',
      vary: [
        { expr: 'is_template(^^Box)', yes: true, hint: 'Box is a stencil.' },
        { expr: 'is_template(^^Box<int>)', yes: false, hint: 'Box<int> was cut with a stencil, but it is a class.' },
        { expr: 'is_template(^^twice<int>)', yes: false, hint: 'twice<int> was cut with a stencil, but it is a function.' },
        { expr: 'is_class_template(^^twice)', yes: false, hint: 'twice is a stencil for functions.' },
        { expr: 'is_template(template_of(^^Box<int>))', yes: true, hint: 'template_of gets from the class back to its stencil.' },
        { expr: 'is_template(^^Pointer)', yes: true, hint: 'An alias template is a template too.' },
        { expr: 'is_function_template(^^twice)', yes: true, hint: 'twice is a stencil for functions.' },
      ],
      make: ({ expr, yes, hint }) => ({
        ask: 'Does this hold? Answer true or false.',
        before: KT_ALL,
        pre: `static_assert(${expr} == `, post: ');',
        answer: String(yes),
        hints: [hint, String(yes)],
      }),
    },
    {
      form: 'predict',
      vary: [['is_template', 3], ['is_class_template', 2], ['is_function_template', 1], ['is_variable_template', 0]],
      make: ([tool, n]) => ({
        ask: 'How many members of the namespace pass this test?',
        includes: ['<algorithm>'],
        before: `${KT_YARD}\n${KEY}\nconsteval auto count() {\n  return std::ranges::count_if(members_of(^^tools, key), std::meta::${tool});\n}`,
        pre: 'static_assert(count() == ', post: ');',
        answer: String(n),
        hints: ['Go through the four declarations in the namespace.', String(n)],
      }),
    },
    {
      form: 'fix', vary: TPLS, make: (t) => ({
        ask: `${t.name}<${t.arg}> is a class, not a template. Ask its template instead.`,
        before: tdecl(t),
        start: `static_assert(is_class_template(^^${t.name}<${t.arg}>));`,
        answer: `static_assert(is_class_template(template_of(^^${t.name}<${t.arg}>)));`,
        hints: ['One tool gets from a specialization to its template.', 'template_of'],
      }),
    },
  ],

  'where-am-i': [
    {
      form: 'write', vary: ['here', 'self', 'me'], make: (f) => ({
        ask: 'The function shall hand back a bubble of itself, without writing its own name.',
        before: `consteval std::meta::info ${f}() {`,
        pre: '  return ', post: ';',
        after: `}\nstatic_assert(${f}() == ^^${f});`,
        answer: 'std::meta::current_function()',
        uses: ['current_function'],
        hints: ['One tool hands back the function that the call stands in. It takes no argument, so write std::meta:: in front.', 'std::meta::current_function()'],
      }),
    },
    {
      form: 'fill',
      vary: [
        { pre: 'struct Inside { static_assert(std::meta::', post: '() == ^^Inside); };', tool: 'current_class', what: 'the class' },
        { pre: 'namespace room { static_assert(std::meta::', post: '() == ^^room); }', tool: 'current_namespace', what: 'the namespace' },
        { pre: 'consteval bool here() { return std::meta::', post: '() == ^^here; }', after: 'static_assert(here());', tool: 'current_function', what: 'the function' },
        { pre: 'struct Machine { static_assert(std::meta::', post: '() == ^^Machine); };', tool: 'current_class', what: 'the class' },
        { pre: 'namespace yard { static_assert(std::meta::', post: '() == ^^yard); }', tool: 'current_namespace', what: 'the namespace' },
      ],
      make: ({ pre, post, after, tool, what }) => ({
        ask: `Which tool hands back ${what} that this line stands in?`,
        pre, post, after: after ?? '',
        answer: tool,
        hints: ['Three tools: current_ and function, class or namespace.', tool],
      }),
    },
    {
      form: 'fill',
      vary: [
        { before: 'namespace room {', pre: '  struct Shelf { static_assert(std::meta::current_namespace() == ^^', post: '); };', after: '}', out: 'room',
          hint: 'The class does not count: the question is about the namespace.' },
        { before: '', pre: 'static_assert(std::meta::current_namespace() == ^^', post: ');', after: '', out: '::',
          hint: 'The line stands in no named namespace, so it is the global one.' },
        { before: 'namespace room {\n  namespace corner {', pre: '    static_assert(parent_of(std::meta::current_namespace()) == ^^', post: ');', after: '  }\n}',
          out: 'room', hint: 'The current namespace is corner. Its parent is wanted.' },
        { before: 'namespace room {\n  namespace corner {', pre: '    static_assert(std::meta::current_namespace() == ^^', post: ');', after: '  }\n}',
          out: 'corner', hint: 'The innermost namespace around the line.' },
      ],
      make: ({ before, pre, post, after, out, hint }) => ({
        ask: 'Which namespace is it? Write its name; the global namespace is written ::',
        before, pre, post, after,
        answer: out,
        hints: [hint, out],
      }),
    },
    {
      form: 'fix',
      vary: [
        { start: 'consteval std::meta::info here() { return current_function(); }', after: 'static_assert(here() == ^^here);',
          answer: 'consteval std::meta::info here() { return std::meta::current_function(); }' },
        { start: 'struct Inside { static_assert(current_class() == ^^Inside); };', after: '',
          answer: 'struct Inside { static_assert(std::meta::current_class() == ^^Inside); };' },
        { start: 'namespace room { static_assert(current_namespace() == ^^room); }', after: '',
          answer: 'namespace room { static_assert(std::meta::current_namespace() == ^^room); }' },
      ],
      make: ({ start, after, answer }) => ({
        ask: 'The compiler does not find the tool: it has no argument that says where it lives. Say it.',
        start, after, answer,
        hints: ['Write the namespace in front of the tool.', 'std::meta::'],
      }),
    },
  ],

  'static-members': [
    {
      form: 'fill', vary: STATICS, make: (c) => ({
        ask: `Which tool lists the static data members of ${c.name}?`,
        before: `${stdecl(c)}\n${KEY}`,
        pre: 'static_assert(', post: `(^^${c.name}, key).size() == ${c.statics.length});`,
        answer: 'static_data_members_of',
        hints: ['Like the tool for the other data members, without the non.', 'static_data_members_of'],
      }),
    },
    {
      form: 'predict',
      vary: STATICS.flatMap((c) => [
        { c, tool: 'static_data_members_of', n: c.statics.length }, { c, tool: 'nonstatic_data_members_of', n: c.fields.length },
      ]),
      make: ({ c, tool, n }) => ({
        ask: 'How many members does this list hold?',
        before: `${stdecl(c)}\n${KEY}`,
        pre: `static_assert(${tool}(^^${c.name}, key).size() == `, post: ');',
        answer: String(n),
        hints: ['Each of the two tools leaves out what the other one lists.', String(n)],
      }),
    },
    {
      form: 'write', vary: STATICS, make: (c) => ({
        ask: 'Is the member shared by all objects of the class? Write the test.',
        before: `${stdecl(c)}\nconsteval bool shared(std::meta::info m) {`,
        pre: '  return ', post: ';',
        after: `}\nstatic_assert(shared(^^${c.name}::${c.statics[0]}));\nstatic_assert(!shared(^^${c.name}::${c.fields[0]}));`,
        answer: 'is_static_member(m)',
        hints: ['A member that all objects share is a static one.', 'is_static_member'],
      }),
    },
    {
      form: 'predict',
      vary: [
        { expr: 'is_class_member(^^Robot::power)', yes: true, hint: 'power is declared inside the class.' },
        { expr: 'is_namespace_member(^^Robot::count)', yes: false, hint: 'count is declared inside the class, static or not.' },
        { expr: 'is_namespace_member(^^total)', yes: true, hint: 'total is declared directly in a namespace: the global one.' },
        { expr: 'is_class_member(^^total)', yes: false, hint: 'total is declared outside every class.' },
        { expr: 'is_nonstatic_data_member(^^Robot::count)', yes: false, hint: 'count is static.' },
        { expr: 'is_static_member(^^Robot::count)', yes: true, hint: 'count is static.' },
        { expr: 'is_class_member(^^Robot::count)', yes: true, hint: 'A static member is still a member of the class.' },
      ],
      make: ({ expr, yes, hint }) => ({
        ask: 'Does this hold? Answer true or false.',
        before: `${stdecl(STATICS[0])}\nint total = 0;`,
        pre: `static_assert(${expr} == `, post: ');',
        answer: String(yes),
        hints: [hint, String(yes)],
      }),
    },
    {
      form: 'fix', vary: STATICS, make: (c) => ({
        ask: 'This list leaves the static members out, and those are wanted. Use the tool that lists them.',
        before: `${stdecl(c)}\n${KEY}`,
        start: `constexpr std::size_t shared = nonstatic_data_members_of(^^${c.name}, key).size();`,
        after: `static_assert(shared == ${c.statics.length});`,
        answer: `constexpr std::size_t shared = static_data_members_of(^^${c.name}, key).size();`,
        hints: ['The name of the tool says which members it lists.', 'static_data_members_of'],
      }),
    },
  ],

  'member-details': [
    {
      form: 'fill',
      vary: FLAGS.flatMap((f) => DETAILS.map((d) => ({ f, d }))),
      make: ({ f, d }) => ({
        ask: `Which tool says yes only to the member that was ${d.what}?`,
        before: `${fldecl(f)}\nconsteval bool test(std::meta::info m) {`,
        pre: '  return ', post: '(m);',
        after: `}\nstatic_assert(test(^^${f.name}::${f[/** @type {'bit' | 'init' | 'mut'} */ (d.key)]}));\n`
          + `static_assert(${DETAILS.filter((o) => o !== d).map((o) => `!test(^^${f.name}::${f[/** @type {'bit' | 'init' | 'mut'} */ (o.key)]})`).join(' && ')});`,
        answer: d.tool,
        hints: ['Three tools look closer at a data member: bit-field, default initializer, mutable.', d.tool],
      }),
    },
    {
      form: 'predict',
      vary: [['is_bit_field', 3], ['has_default_member_initializer', 2], ['is_mutable_member', 1]],
      make: ([tool, n]) => ({
        ask: 'How many members of Packed pass the test?',
        includes: ['<algorithm>'],
        before: `${PACKED}\n${KEY}\nconsteval auto count() {\n  return std::ranges::count_if(nonstatic_data_members_of(^^Packed, key),\n`
          + `                               std::meta::${tool});\n}`,
        pre: 'static_assert(count() == ', post: ');',
        answer: String(n),
        hints: ['Go through the six members one by one.', String(n)],
      }),
    },
    {
      form: 'predict',
      vary: FLAGS.flatMap((f, i) => [
        { f, tool: DETAILS[i].tool, m: f[/** @type {'bit' | 'init' | 'mut'} */ (DETAILS[i].key)], yes: true },
        { f, tool: DETAILS[i].tool, m: f[/** @type {'bit' | 'init' | 'mut'} */ (DETAILS[(i + 1) % 3].key)], yes: false },
      ]),
      make: ({ f, tool, m, yes }) => ({
        ask: 'Does this hold? Answer true or false.',
        before: fldecl(f),
        pre: `static_assert(${tool}(^^${f.name}::${m}) == `, post: ');',
        answer: String(yes),
        hints: ['Look at how this member is declared.', String(yes)],
      }),
    },
    {
      form: 'write',
      vary: FLAGS.flatMap((f) => [
        { f, ask: `Declare the member ${f.bit}: an unsigned bit-field, one bit wide.`, answer: `unsigned ${f.bit} : 1;`,
          check: `static_assert(is_bit_field(^^${f.name}::${f.bit}));`, hint: 'The width follows the name, after a colon.' },
        { f, ask: `Declare the int member ${f.init} with the starting value 3.`, answer: `int ${f.init} = 3;`,
          check: `static_assert(has_default_member_initializer(^^${f.name}::${f.init}) && ${f.name}{}.${f.init} == 3);`, hint: 'The value is written right in the declaration.' },
        { f, ask: `Declare the int member ${f.mut} so that it may be changed in a const object.`, answer: `mutable int ${f.mut};`,
          check: `static_assert(is_mutable_member(^^${f.name}::${f.mut}));`, hint: 'One keyword in front of the type.' },
      ]),
      make: ({ f, ask, answer, check, hint }) => ({
        ask,
        before: `struct ${f.name} {`,
        pre: '  ', post: '',
        after: `  int plain;\n};\n${check}`,
        answer,
        hints: [hint, answer],
      }),
    },
  ],

  'complete-type': [
    {
      form: 'write', vary: STRUCTS, make: (s) => ({
        ask: 'A class that is only declared cannot be opened. Ask first whether the type is complete.',
        before: `${decl(s)}\nstruct Later;\n${KEY}\nconsteval std::size_t members(std::meta::info t) {`,
        pre: '  return ', post: ' ? nonstatic_data_members_of(t, key).size() : 0;',
        after: `}\nstatic_assert(members(^^${s.name}) == ${s.fields.length});\nstatic_assert(members(^^Later) == 0);`,
        answer: 'is_complete_type(t)',
        hints: ['One tool tells whether the compiler has seen the whole type.', 'is_complete_type'],
      }),
    },
    {
      form: 'predict',
      vary: [
        { before: 'struct Later;', pre: 'static_assert(is_complete_type(^^Later) == ', post: ');', yes: false, hint: 'Later is declared, but it has no body yet.' },
        { before: 'struct Point { int x; int y; };', pre: 'static_assert(is_complete_type(^^Point) == ', post: ');', yes: true, hint: 'The whole class is there.' },
        { before: '', pre: 'static_assert(is_complete_type(^^int) == ', post: ');', yes: true, hint: 'A built-in type is complete.' },
        { before: '', pre: 'static_assert(is_complete_type(^^void) == ', post: ');', yes: false, hint: 'void is never complete: there are no objects of it.' },
        { before: '', pre: 'struct Half { int a; static_assert(is_complete_type(^^Half) == ', post: '); };', yes: false, hint: 'Inside its own body a class is not complete yet.' },
        { before: 'struct Half { int a; };', pre: 'static_assert(is_complete_type(^^Half) == ', post: ');', yes: true, hint: 'The closing brace has been seen.' },
      ],
      make: ({ before, pre, post, yes, hint }) => ({
        ask: 'Is the type complete at this place? Answer true or false.',
        before, pre, post,
        answer: String(yes),
        hints: [hint, String(yes)],
      }),
    },
    {
      form: 'fix', vary: STRUCTS.slice(0, 3), make: (s) => ({
        ask: 'Later is not complete, and the tool refuses it. Ask first, and hand back 0 for an incomplete type.',
        before: `${decl(s)}\nstruct Later;\n${KEY}\nconsteval std::size_t members(std::meta::info t) {`,
        start: '  return nonstatic_data_members_of(t, key).size();',
        after: `}\nstatic_assert(members(^^${s.name}) == ${s.fields.length});\nstatic_assert(members(^^Later) == 0);`,
        answer: '  return is_complete_type(t) ? nonstatic_data_members_of(t, key).size() : 0;',
        hints: ['A test, then ? and : as in the checks of the red tags bench.', 'is_complete_type(t) ? ... : 0'],
      }),
    },
    {
      form: 'predict',
      vary: ['Soon', 'Kit'].flatMap((name) => [{ name, late: false }, { name, late: true }]),
      make: ({ name, late }) => {
        const block = `consteval { define_aggregate(^^${name}, { data_member_spec(^^int, {.name = "a"}) }); }`;
        return {
          ask: `The block completes ${name}. Is the type complete in the line with the gap? Answer true or false.`,
          before: late ? `struct ${name};\n${block}` : `struct ${name};`,
          pre: `static_assert(is_complete_type(^^${name}) == `, post: ');',
          after: late ? '' : block,
          answer: String(late),
          hints: [late ? 'The block has run before this line.' : 'The block runs after this line.', String(late)],
        };
      },
    },
  ],

  'value-object-variable': [
    {
      form: 'fill', vary: CONSTS, make: (c) => ({
        ask: `Which tool gets from the constant variable ${c.n} to its value?`,
        before: `constexpr int ${c.n} = ${c.v};`,
        pre: 'static_assert(', post: `(^^${c.n}) == std::meta::reflect_constant(${c.v}));`,
        answer: 'constant_of',
        hints: ['The value of a constant variable is a constant.', 'constant_of'],
      }),
    },
    {
      form: 'fill', vary: ['total', 'stock', 'count'], make: (v) => ({
        ask: `Which tool gets from the variable ${v} to the object that it names?`,
        before: `int ${v} = 0;`,
        pre: 'static_assert(', post: `(^^${v}) == std::meta::reflect_object(${v}));`,
        answer: 'object_of',
        hints: ['The storage behind a variable is an object.', 'object_of'],
      }),
    },
    {
      form: 'predict',
      vary: [
        { expr: 'is_variable(^^limit)', yes: true, hint: '^^ and a name gives the variable.' },
        { expr: 'is_value(^^limit)', yes: false, hint: '^^ and a name gives the variable, not its value.' },
        { expr: 'is_value(constant_of(^^limit))', yes: true, hint: 'constant_of gets from the variable to its value.' },
        { expr: 'is_object(object_of(^^total))', yes: true, hint: 'object_of gets from the variable to its object.' },
        { expr: 'is_variable(object_of(^^total))', yes: false, hint: 'The object is the storage, not the declaration.' },
        { expr: '^^total == object_of(^^total)', yes: false, hint: 'A variable and its object are two things.' },
        { expr: '^^limit == std::meta::reflect_constant(5)', yes: false, hint: 'A variable and its value are two things.' },
      ],
      make: ({ expr, yes, hint }) => ({
        ask: 'Does this hold? Answer true or false.',
        before: 'constexpr int limit = 5;\nint total = 0;',
        pre: `static_assert((${expr}) == `, post: ');',
        answer: String(yes),
        hints: [hint, String(yes)],
      }),
    },
    {
      form: 'fill',
      vary: [
        { tool: 'is_value', yes: 'constant_of(^^limit)', no: ['^^limit', 'object_of(^^total)'], what: 'a value' },
        { tool: 'is_variable', yes: '^^limit', no: ['constant_of(^^limit)', 'object_of(^^total)'], what: 'a variable' },
        { tool: 'is_object', yes: 'object_of(^^total)', no: ['^^total', 'constant_of(^^limit)'], what: 'an object' },
      ],
      make: ({ tool, yes, no, what }) => ({
        ask: `Which tool says yes only to ${what}?`,
        before: 'constexpr int limit = 5;\nint total = 0;\nconsteval bool test(std::meta::info r) {',
        pre: '  return ', post: '(r);',
        after: `}\nstatic_assert(test(${yes}));\nstatic_assert(!test(${no[0]}) && !test(${no[1]}));`,
        answer: tool,
        hints: ['Three tools tell the three apart: variable, object, value.', tool],
      }),
    },
    {
      form: 'fix', vary: CONSTS, make: (c) => ({
        ask: 'A variable is not its value, so the two bubbles differ. Get from the variable to its value first.',
        before: `constexpr int ${c.n} = ${c.v};`,
        start: `static_assert(^^${c.n} == std::meta::reflect_constant(${c.v}));`,
        answer: `static_assert(constant_of(^^${c.n}) == std::meta::reflect_constant(${c.v}));`,
        hints: ['One tool hands back the value of a constant variable, in a bubble.', 'constant_of'],
      }),
    },
  ],

  'operators': [
    {
      form: 'fill',
      vary: OPC.flatMap((c) => c.ops.map(([sym, op]) => ({ c, sym, op }))),
      make: ({ c, sym, op }) => ({
        ask: `Which operator does operator${sym} overload? Name it as the enum std::meta::operators does.`,
        before: c.decl,
        pre: `static_assert(operator_of(^^${c.name}::operator${sym}) == std::meta::operators::`, post: ');',
        answer: op,
        hints: ['The names begin with op_ and spell the signs out: plus, minus, star, equals.', op],
      }),
    },
    {
      form: 'predict',
      vary: [['op_plus', '+'], ['op_minus', '-'], ['op_star', '*'], ['op_slash', '/'], ['op_equals_equals', '=='], ['op_less', '<']],
      make: ([op, sym]) => ({
        ask: 'symbol_of spells an operator. Which text comes out? Write it without the quotes.',
        pre: `static_assert(symbol_of(std::meta::operators::${op}) == "`, post: '");',
        answer: sym,
        hints: ['The sign as it is written in code.', sym],
      }),
    },
    {
      form: 'write', vary: OPC, make: (c) => ({
        ask: 'Is the function an overloaded operator? Write the test.',
        before: `${c.decl}\nconsteval bool test(std::meta::info f) {`,
        pre: '  return ', post: ';',
        after: `}\nstatic_assert(test(^^${c.name}::operator${c.ops[0][0]}));\nstatic_assert(!test(^^${c.name}::${c.fn}));`,
        answer: 'is_operator_function(f)',
        hints: ['One tool says yes to operator functions.', 'is_operator_function'],
      }),
    },
    {
      form: 'predict', vary: OPC, make: (c) => ({
        ask: `How many operator functions does ${c.name} have? Careful: the compiler adds two assignment operators.`,
        includes: ['<algorithm>'],
        before: `${c.decl}\n${KEY}\nconsteval auto count() {\n  return std::ranges::count_if(members_of(^^${c.name}, key), std::meta::is_operator_function);\n}`,
        pre: 'static_assert(count() == ', post: ');',
        answer: '4',
        hints: ['Two that are written here, and the copy and the move assignment.', '4'],
      }),
    },
    {
      form: 'fix',
      vary: OPC.flatMap((c) => c.ops.map(([sym]) => ({ c, sym }))),
      make: ({ c, sym }) => ({
        ask: 'An operator function has no identifier, so this is refused. Ask which operator it is, and for its spelling.',
        before: c.decl,
        start: `static_assert(identifier_of(^^${c.name}::operator${sym}) == "${sym}");`,
        answer: `static_assert(symbol_of(operator_of(^^${c.name}::operator${sym})) == "${sym}");`,
        hints: ['Two tools in a row: the first tells which operator, the second spells it.', 'symbol_of(operator_of( ... ))'],
      }),
    },
  ],

  'is-const': [
    {
      form: 'predict',
      vary: [
        { expr: 'is_const(^^const int)', yes: true, hint: 'A type: it is const.' },
        { expr: 'is_const(^^int)', yes: false, hint: 'A type: it is not const.' },
        { expr: 'is_const(^^limit)', yes: true, hint: 'A variable: constexpr makes it const.' },
        { expr: 'is_const(^^total)', yes: false, hint: 'A variable: its type is plain int.' },
        { expr: 'is_const(^^Robot::boost)', yes: true, hint: 'A member function: it was declared const.' },
        { expr: 'is_const(^^Robot::charge)', yes: false, hint: 'A member function: it changes the object.' },
        { expr: 'is_const(^^const int*)', yes: false, hint: 'The pointer itself may be changed; only the int it points to is const.' },
        { expr: 'is_const(^^int* const)', yes: true, hint: 'The pointer itself is const.' },
      ],
      make: ({ expr, yes, hint }) => ({
        ask: 'Does this hold? Answer true or false.',
        before: `constexpr int limit = 5;\nint total = 0;\n${botdecl(BOTS[0])}`,
        pre: `static_assert(${expr} == `, post: ');',
        answer: String(yes),
        hints: [hint, String(yes)],
      }),
    },
    {
      form: 'write', vary: BOTS, make: (b) => ({
        ask: 'Does the member function leave the object unchanged, by its declaration? Write the test.',
        before: `${botdecl(b)}\nconsteval bool reads_only(std::meta::info f) {`,
        pre: '  return ', post: ';',
        after: `}\nstatic_assert(reads_only(^^${b.name}::${b.c}));\nstatic_assert(!reads_only(^^${b.name}::${b.m}));`,
        answer: 'is_const(f)',
        hints: ['The same tool that asks whether a type is const.', 'is_const'],
      }),
    },
    {
      form: 'fix', vary: BOTS, make: (b) => ({
        ask: `The check below wants ${b.c} to be a const member function. Declare it so.`,
        before: `struct ${b.name} {\n  int ${b.field} = 1;`,
        start: `  constexpr int ${b.c}(int n) { return ${b.field} + n; }`,
        after: `};\nstatic_assert(is_const(^^${b.name}::${b.c}));`,
        answer: `  constexpr int ${b.c}(int n) const { return ${b.field} + n; }`,
        hints: ['One word behind the parameter list.', 'const'],
      }),
    },
    {
      form: 'fix', vary: ['int', 'double', 'char'], make: (t) => ({
        ask: `is_const asks about the pointer itself, and this pointer is not const. Write the type of a const pointer to ${t}.`,
        start: `static_assert(is_const(^^const ${t}*));`,
        answer: `static_assert(is_const(^^${t}* const));`,
        hints: ['The const that belongs to the pointer stands behind the star.', `${t}* const`],
      }),
    },
  ],

  'virtual': [
    {
      form: 'predict',
      vary: [
        { expr: 'is_virtual(^^Shape::area)', yes: true, hint: 'It is declared virtual.' },
        { expr: 'is_virtual(^^Shape::name)', yes: false, hint: 'No virtual in front, and no base class to take it from.' },
        { expr: 'is_pure_virtual(^^Shape::area)', yes: true, hint: 'It ends in = 0.' },
        { expr: 'is_pure_virtual(^^Shape::cost)', yes: false, hint: 'Virtual, but with a body of its own.' },
        { expr: 'is_pure_virtual(^^Square::area)', yes: false, hint: 'Square gives the function a body.' },
        { expr: 'is_virtual(^^Square::area)', yes: true, hint: 'A function that overrides a virtual one is virtual, also without the word.' },
        { expr: 'is_override(^^Square::area)', yes: true, hint: 'It replaces the function of Shape.' },
        { expr: 'is_override(^^Shape::area)', yes: false, hint: 'Shape has no base class, so there is nothing to replace.' },
        { expr: 'is_override(^^Square::side)', yes: false, hint: 'Shape has no function of that name.' },
        { expr: 'is_final(^^Square)', yes: true, hint: 'The word final stands behind the name of the class.' },
        { expr: 'is_final(^^Shape)', yes: false, hint: 'Square derives from it, so it cannot be final.' },
      ],
      make: ({ expr, yes, hint }) => ({
        ask: 'Does this hold? Answer true or false.',
        before: shdecl(SHAPES[0]),
        pre: `static_assert(${expr} == `, post: ');',
        answer: String(yes),
        hints: [hint, String(yes)],
      }),
    },
    {
      form: 'write',
      vary: SHAPES.flatMap((h) => [
        { h, tool: 'is_virtual', ask: 'May a derived class replace the function? Write the test.',
          yes: `${h.base}::${h.virt}`, no: `${h.base}::${h.plain}`, hint: 'One tool asks whether a function is virtual.' },
        { h, tool: 'is_pure_virtual', ask: 'Was the function declared with = 0? Write the test.',
          yes: `${h.base}::${h.pure}`, no: `${h.base}::${h.virt}`, hint: 'A function declared with = 0 is called pure virtual.' },
        { h, tool: 'is_override', ask: 'Does the function replace one of a base class? Write the test.',
          yes: `${h.sub}::${h.pure}`, no: `${h.sub}::${h.own}`, hint: 'The tool is named after the word that is written behind such a function.' },
      ]),
      make: ({ h, tool, ask, yes, no, hint }) => ({
        ask,
        before: `${shdecl(h)}\nconsteval bool test(std::meta::info f) {`,
        pre: '  return ', post: ';',
        after: `}\nstatic_assert(test(^^${yes}));\nstatic_assert(!test(^^${no}));`,
        answer: `${tool}(f)`,
        hints: [hint, tool],
      }),
    },
    {
      form: 'write', vary: SHAPES, make: (h) => ({
        ask: 'A class is abstract when one of its functions is pure virtual. Hand any_of the tool that tests one member.',
        includes: ['<algorithm>'],
        before: `${shdecl(h)}\n${KEY}\nconsteval bool is_abstract(std::meta::info type) {`,
        pre: '  return std::ranges::any_of(members_of(type, key), ', post: ');',
        after: `}\nstatic_assert(is_abstract(^^${h.base}));\nstatic_assert(!is_abstract(^^${h.sub}));`,
        answer: 'std::meta::is_pure_virtual',
        hints: ['A tool that is handed on instead of called needs std::meta:: in front.', 'std::meta::is_pure_virtual'],
      }),
    },
    {
      form: 'predict', vary: SHAPES, make: (h) => ({
        ask: `How many member functions of ${h.base} are virtual? The destructor is one of them.`,
        includes: ['<algorithm>'],
        before: `${shbase(h)}\n${KEY}\nconsteval auto count() {\n  return std::ranges::count_if(members_of(^^${h.base}, key), std::meta::is_virtual);\n}`,
        pre: 'static_assert(count() == ', post: ');',
        answer: '3',
        hints: [`${h.pure}, ${h.virt} and the destructor.`, '3'],
      }),
    },
    {
      form: 'fix', vary: SHAPES, make: (h) => ({
        ask: `The check wants ${h.sub} closed: no class may derive from it. Declare it so.`,
        before: shbase(h),
        start: `struct ${h.sub} : ${h.base} { int ${h.pure}() const override { return 2; } };`,
        after: `static_assert(is_final(^^${h.sub}));`,
        answer: `struct ${h.sub} final : ${h.base} { int ${h.pure}() const override { return 2; } };`,
        hints: ['One word behind the name of the class.', 'final'],
      }),
    },
    {
      form: 'fix', vary: SHAPES, make: (h) => ({
        ask: `${h.base} has no base class, so its function overrides nothing. Ask about the function that does.`,
        before: shdecl(h),
        start: `static_assert(is_override(^^${h.base}::${h.pure}));`,
        answer: `static_assert(is_override(^^${h.sub}::${h.pure}));`, uses: [`${h.sub}::${h.pure}`],
        hints: [`The function of the derived class replaces the one of ${h.base}.`, `^^${h.sub}::${h.pure}`],
      }),
    },
  ],

  'how-declared': [
    {
      form: 'predict',
      vary: [
        { expr: 'is_defaulted(^^Gadget::operator==)', yes: true, hint: 'It ends in = default.' },
        { expr: 'is_user_provided(^^Gadget::operator==)', yes: false, hint: 'The compiler writes its body.' },
        { expr: 'is_user_provided(^^Gadget::run)', yes: true, hint: 'Somebody wrote its body, even if the body is empty.' },
        { expr: 'is_user_provided(^^Gadget::lock)', yes: false, hint: 'Deleted where it is first declared: nobody provides it.' },
        { expr: 'is_deleted(^^Gadget::lock)', yes: true, hint: 'It ends in = delete.' },
        { expr: 'is_deleted(^^Gadget::stop)', yes: false, hint: 'It has a body.' },
        { expr: 'is_explicit(^^Gadget::operator bool)', yes: true, hint: 'The word explicit stands in front of it.' },
        { expr: 'is_explicit(^^Gadget::operator int)', yes: false, hint: 'This conversion may happen silently.' },
        { expr: 'is_noexcept(^^Gadget::run)', yes: true, hint: 'The promise is written behind the parameter list.' },
        { expr: 'is_noexcept(^^Gadget::stop)', yes: false, hint: 'No promise is written, and an ordinary function gets none for free.' },
      ],
      make: ({ expr, yes, hint }) => ({
        ask: 'Does this hold? Answer true or false.',
        before: gdecl(GADGETS[0]),
        pre: `static_assert(${expr} == `, post: ');',
        answer: String(yes),
        hints: [hint, String(yes)],
      }),
    },
    {
      form: 'write',
      vary: GADGETS.flatMap((g) => [
        { g, tool: 'is_deleted', ask: 'Was the function declared with = delete? Write the test.',
          yes: g.lock, no: g.stop, hint: 'The tool is named after the word behind the equals sign.' },
        { g, tool: 'is_defaulted', ask: 'Was the function declared with = default? Write the test.',
          yes: 'operator==', no: g.run, hint: 'The tool is named after the word behind the equals sign.' },
        { g, tool: 'is_noexcept', ask: 'Does the function promise not to throw? Write the test.',
          yes: g.run, no: g.stop, hint: 'The tool is named after the word that makes the promise.' },
        { g, tool: 'is_explicit', ask: 'Is this a conversion that never happens silently? Write the test.',
          yes: 'operator bool', no: 'operator int', hint: 'The tool is named after the word in front of such a conversion.' },
      ]),
      make: ({ g, tool, ask, yes, no, hint }) => ({
        ask,
        before: `${gdecl(g)}\nconsteval bool test(std::meta::info f) {`,
        pre: '  return ', post: ';',
        after: `}\nstatic_assert(test(^^${g.name}::${yes}));\nstatic_assert(!test(^^${g.name}::${no}));`,
        answer: `${tool}(f)`,
        hints: [hint, tool],
      }),
    },
    {
      form: 'write',
      vary: [
        { tool: 'is_defaulted', what: 'declared with = default', n: 1 },
        { tool: 'is_deleted', what: 'deleted', n: 2 },
        { tool: 'is_explicit', what: 'explicit', n: 3 },
        { tool: 'is_user_provided', what: 'written with a body of their own', n: 4 },
      ],
      make: ({ tool, what, n }) => ({
        ask: `A constructor has no name to reflect. Count the constructors that are ${what}: finish the test.`,
        includes: ['<algorithm>'],
        before: 'struct Gadget {\n  Gadget() = default;\n  explicit Gadget(int) {}\n  explicit Gadget(double) {}\n  explicit Gadget(char) {}\n'
          + `  Gadget(int, int) {}\n  Gadget(const Gadget&) = delete;\n  Gadget(Gadget&&) = delete;\n};\n${KEY}\n`
          + 'consteval auto count() {\n  return std::ranges::count_if(members_of(^^Gadget, key), [](std::meta::info m) {',
        pre: '    return is_constructor(m) && ', post: ';',
        after: `  });\n}\nstatic_assert(count() == ${n});`,
        answer: `${tool}(m)`,
        hints: ['The same tools that work on a function with a name work on a constructor.', tool],
      }),
    },
    {
      form: 'fix', vary: ['halt', 'park', 'brake'], make: (f) => ({
        ask: `The check wants ${f} to promise that it never throws. Declare it so.`,
        start: `void ${f}() {}`,
        after: `static_assert(is_noexcept(^^${f}));`,
        answer: `void ${f}() noexcept {}`,
        hints: ['One word behind the parameter list.', 'noexcept'],
      }),
    },
    {
      form: 'fix', vary: GADGETS, make: (g) => ({
        ask: 'The check wants the comparison written by the compiler, not by hand. Declare it so.',
        before: `struct ${g.name} {\n  int n = 0;`,
        start: `  bool operator==(const ${g.name}& o) const { return n == o.n; }`,
        after: `};\nstatic_assert(is_defaulted(^^${g.name}::operator==));`,
        answer: `  bool operator==(const ${g.name}&) const = default;`,
        hints: ['Replace the body by two words.', '= default'],
      }),
    },
  ],

  'storage-linkage': [
    {
      form: 'predict',
      vary: [
        { expr: 'has_static_storage_duration(^^total)', yes: true, hint: 'A variable at namespace level lives as long as the program.' },
        { expr: 'has_static_storage_duration(^^hidden)', yes: true, hint: 'It lives as long as the program. Here static only hides the name.' },
        { expr: 'has_static_storage_duration(^^per_thread)', yes: false, hint: 'It lives as long as its thread.' },
        { expr: 'has_thread_storage_duration(^^per_thread)', yes: true, hint: 'thread_local: one copy for each thread.' },
        { expr: 'has_static_storage_duration(^^Counter::made)', yes: true, hint: 'A static member lives as long as the program.' },
        { expr: 'has_external_linkage(^^total)', yes: true, hint: 'Other files can declare it with extern and use it.' },
        { expr: 'has_external_linkage(^^hidden)', yes: false, hint: 'static at namespace level keeps the name inside this file.' },
        { expr: 'has_internal_linkage(^^hidden)', yes: true, hint: 'static at namespace level keeps the name inside this file.' },
        { expr: 'has_internal_linkage(^^unnamed)', yes: true, hint: 'An unnamed namespace keeps its names inside this file.' },
        { expr: 'has_internal_linkage(^^limit)', yes: true, hint: 'A constant at namespace level stays inside its file, also without static.' },
        { expr: 'has_linkage(^^hidden)', yes: true, hint: 'Internal linkage is linkage too.' },
      ],
      make: ({ expr, yes, hint }) => ({
        ask: 'Does this hold? Answer true or false.',
        before: STORE,
        pre: `static_assert(${expr} == `, post: ');',
        answer: String(yes),
        hints: [hint, String(yes)],
      }),
    },
    {
      form: 'write',
      vary: STORE_NAMES.flatMap((n) => [
        { n, tool: 'has_static_storage_duration', ask: 'Does the variable live as long as the program? Write the test.',
          yes: n.plain, no: n.thr, hint: 'That lifetime is called static storage duration.' },
        { n, tool: 'has_thread_storage_duration', ask: 'Does every thread get a copy of its own? Write the test.',
          yes: n.thr, no: n.plain, hint: 'That lifetime is called thread storage duration.' },
        { n, tool: 'has_external_linkage', ask: 'Can other files see the name of the variable? Write the test.',
          yes: n.plain, no: n.stat, hint: 'A name that other files can see has external linkage.' },
        { n, tool: 'has_internal_linkage', ask: 'Is the name of the variable kept inside this file? Write the test.',
          yes: n.stat, no: n.plain, hint: 'A name that stays inside its file has internal linkage.' },
      ]),
      make: ({ n, tool, ask, yes, no, hint }) => ({
        ask,
        before: `${stvars(n)}\nconsteval bool test(std::meta::info v) {`,
        pre: '  return ', post: ';',
        after: `}\nstatic_assert(test(^^${yes}));\nstatic_assert(!test(^^${no}));`,
        answer: `${tool}(v)`,
        hints: [hint, tool],
      }),
    },
    {
      form: 'write', vary: ['local', 'step', 'attempt'], make: (v) => ({
        ask: 'Does the variable end with its block, as a local variable does? Write the test.',
        before: 'int total = 0;\nconsteval bool test(std::meta::info v) {',
        pre: '  return ', post: ';',
        after: `}\nconsteval bool check() {\n  int ${v} = 0;\n  return test(^^${v}) && !test(^^total);\n}\nstatic_assert(check());`,
        answer: 'has_automatic_storage_duration(v)',
        hints: ['That lifetime is called automatic storage duration.', 'has_automatic_storage_duration'],
      }),
    },
    {
      form: 'fix', vary: ['stock', 'sold', 'parts'], make: (v) => ({
        ask: `Other files must be able to see ${v}. One word keeps the name inside this file.`,
        start: `static int ${v} = 0;`,
        after: `static_assert(has_external_linkage(^^${v}));`,
        answer: `int ${v} = 0;`,
        hints: ['At namespace level one word gives a name internal linkage.', 'Take static away.'],
      }),
    },
    {
      form: 'fix', vary: ['tally', 'scratch', 'attempts'], make: (v) => ({
        ask: `The check wants every thread to have its own ${v}. Declare it so.`,
        start: `int ${v} = 0;`,
        after: `static_assert(has_thread_storage_duration(^^${v}));`,
        answer: `thread_local int ${v} = 0;`,
        hints: ['One word in front of the declaration.', 'thread_local'],
      }),
    },
  ],

  'size-of': [
    {
      form: 'predict',
      vary: [
        { expr: 'size_of(^^char)', n: 1, hint: 'The unit that sizes are counted in.' },
        { expr: 'size_of(^^int)', n: 4, hint: 'An int has 32 bits with this compiler.' },
        { expr: 'size_of(^^double)', n: 8, hint: 'A double has 64 bits.' },
        { expr: 'size_of(^^Point)', n: 8, hint: 'Two ints, and no gap between them.' },
        { expr: 'size_of(^^Point::y)', n: 4, hint: 'The member is an int.' },
        { expr: 'size_of(^^Mixed)', n: 16, hint: 'The double starts at a multiple of 8, so 7 bytes behind the char stay empty.' },
        { expr: 'alignment_of(^^Mixed)', n: 8, hint: 'A class is aligned like its strictest member.' },
        { expr: 'alignment_of(^^char)', n: 1, hint: 'A char may start anywhere.' },
        { expr: 'bit_size_of(^^char)', n: 8, hint: 'One byte, in bits.' },
        { expr: 'bit_size_of(^^Point::x)', n: 32, hint: 'An int, in bits.' },
        { expr: 'bit_size_of(^^Dials::level)', n: 3, hint: 'The width that is written behind the colon.' },
        { expr: 'bit_size_of(^^Dials::mode)', n: 4, hint: 'The width that is written behind the colon.' },
      ],
      make: ({ expr, n, hint }) => ({
        ask: 'Which number makes this hold, with this compiler?',
        before: `struct Point { int x; int y; };\n${MIXED}\n${dialdecl(DIALS[0])}`,
        pre: `static_assert(${expr} == `, post: ');',
        answer: String(n),
        hints: [hint, String(n)],
      }),
    },
    {
      form: 'write', vary: STRUCTS, make: (s) => ({
        ask: `Measure ${s.name} in bytes with the reflection tool, not with sizeof.`,
        before: decl(s),
        pre: 'static_assert(', post: ` == sizeof(${s.name}));`,
        answer: `size_of(^^${s.name})`, uses: ['size_of('],
        hints: ['The tool is spelled like sizeof, with an underscore, and takes a bubble.', `size_of(^^${s.name})`],
      }),
    },
    {
      form: 'write', vary: STRUCTS, make: (s) => ({
        ask: `Ask for the alignment of ${s.name} with the reflection tool, not with alignof.`,
        before: decl(s),
        pre: 'static_assert(', post: ` == alignof(${s.name}));`,
        answer: `alignment_of(^^${s.name})`, uses: ['alignment_of('],
        hints: ['The tool spells the word out: alignment, then _of.', `alignment_of(^^${s.name})`],
      }),
    },
    {
      form: 'write', vary: MEMBERS.filter((m) => m.i === 1), make: ({ s, f }) => ({
        ask: `Measure the member ${f} of ${s.name} in bytes. No object is needed.`,
        before: decl(s),
        pre: 'static_assert(', post: ` == sizeof(${s.fields[1][0]}));`,
        answer: `size_of(^^${s.name}::${f})`, uses: [`^^${s.name}::${f}`],
        hints: ['size_of takes the bubble of a member too.', `size_of(^^${s.name}::${f})`],
      }),
    },
    {
      form: 'fix', vary: DIALS, make: (d) => ({
        ask: 'A bit-field has no size in whole bytes, so size_of refuses it. Ask for its width in bits.',
        before: dialdecl(d),
        start: `static_assert(size_of(^^${d.name}::${d.fields[1][0]}) == ${d.fields[1][1]});`,
        answer: `static_assert(bit_size_of(^^${d.name}::${d.fields[1][0]}) == ${d.fields[1][1]});`,
        hints: ['A second measuring tool counts bits.', 'bit_size_of'],
      }),
    },
    {
      form: 'write', vary: DIALS, make: (d) => ({
        ask: 'Add up the widths of all members, in bits. A bit-field counts with the width it was declared with.',
        before: `struct Point { int x; int y; };\n${dialdecl(d)}\n${KEY}\nconsteval std::size_t bits(std::meta::info type) {\n`
          + '  std::size_t sum = 0;\n  for (std::meta::info m : nonstatic_data_members_of(type, key))',
        pre: '    sum += ', post: ';',
        after: `  return sum;\n}\nstatic_assert(bits(^^${d.name}) == 40);\nstatic_assert(bits(^^Point) == 64);`,
        answer: 'bit_size_of(m)',
        hints: ['The tool that measures in bits takes a member.', 'bit_size_of(m)'],
      }),
    },
  ],

  'offset-of': [
    {
      form: 'predict',
      vary: [
        { expr: 'offset_of(^^Trio::a).bytes', n: 0, hint: 'The first member starts where the object starts.' },
        { expr: 'offset_of(^^Trio::b).bytes', n: 1, hint: 'A char may start anywhere: it follows directly.' },
        { expr: 'offset_of(^^Trio::c).bytes', n: 4, hint: 'An int starts at a multiple of 4. Two bytes stay empty.' },
        { expr: 'offset_of(^^Trio::d).bytes', n: 8, hint: 'Two chars, two empty bytes and an int lie in front of it.' },
        { expr: 'offset_of(^^Point::y).bytes', n: 4, hint: 'One int lies in front of it.' },
        { expr: 'offset_of(^^Point::y).bits', n: 0, hint: 'Not a bit-field: it starts at a whole byte.' },
        { expr: 'offset_of(^^Point::y).total_bits()', n: 32, hint: 'Four bytes, counted in bits.' },
        { expr: 'offset_of(^^Dials::level).bits', n: 1, hint: 'One bit is taken by the member in front of it.' },
        { expr: 'offset_of(^^Dials::mode).bits', n: 4, hint: 'The two members in front of it take 1 and 3 bits.' },
        { expr: 'offset_of(^^Dials::mode).bytes', n: 0, hint: 'It still lies in the first byte.' },
        { expr: 'offset_of(^^Dials::n).bytes', n: 4, hint: 'The three bit-fields share one unsigned, which takes 4 bytes.' },
      ],
      make: ({ expr, n, hint }) => ({
        ask: 'Which number makes this hold, with this compiler?',
        before: `struct Point { int x; int y; };\n${TRIO}\n${dialdecl(DIALS[0])}`,
        pre: `static_assert(${expr} == `, post: ');',
        answer: String(n),
        hints: [hint, String(n)],
      }),
    },
    {
      form: 'fill', vary: [STRUCTS[0], STRUCTS[1], STRUCTS[4]], make: (s) => ({
        ask: `${s.fields[1][1]} lies directly behind ${s.fields[0][1]}. Which part of the offset counts the bytes in front of it?`,
        before: decl(s),
        pre: `static_assert(offset_of(^^${s.name}::${s.fields[1][1]}).`, post: ` == sizeof(${s.fields[0][0]}));`,
        answer: 'bytes',
        hints: ['The offset has two parts, named after what they count.', 'bytes'],
      }),
    },
    {
      form: 'write',
      vary: [[STRUCTS[3], 1, 8], [STRUCTS[3], 2, 16], [STRUCTS[2], 1, 8], [STRUCTS[4], 1, 8], [STRUCTS[4], 2, 16], [STRUCTS[1], 1, 4]],
      make: ([s, i, n]) => ({
        ask: `At which byte of a ${s.name} does ${s.fields[i][1]} start? Ask the tool; the check holds the number.`,
        before: decl(s),
        pre: 'static_assert(', post: ` == ${n});`,
        answer: `offset_of(^^${s.name}::${s.fields[i][1]}).bytes`, uses: ['offset_of('],
        hints: ['offset_of takes the bubble of the member. Then pick the part that counts bytes.', `offset_of(^^${s.name}::${s.fields[i][1]}).bytes`],
      }),
    },
    {
      form: 'fix', vary: [[STRUCTS[0], 4], [STRUCTS[1], 4], [STRUCTS[4], 8]], make: ([s, n]) => ({
        ask: 'offset_of hands back two numbers, not one, so it cannot be compared with a number. Pick the bytes.',
        before: decl(s),
        start: `static_assert(offset_of(^^${s.name}::${s.fields[1][1]}) == ${n});`,
        answer: `static_assert(offset_of(^^${s.name}::${s.fields[1][1]}).bytes == ${n});`,
        hints: ['The result has the parts bytes and bits.', '.bytes'],
      }),
    },
    {
      form: 'write',
      vary: [{ d: TRIO, name: 'Trio', n: 4, f: 'c' }, { d: decl(STRUCTS[3]), name: 'Crate', n: 8, f: 'weight' }, { d: decl(STRUCTS[2]), name: 'Gear', n: 8, f: 'radius' }],
      make: ({ d, name, n, f }) => ({
        ask: 'Find the member that starts at a given byte. Finish the comparison for one member.',
        before: `${d}\n${KEY}\nconsteval std::meta::info member_at(std::meta::info type, std::ptrdiff_t byte) {\n`
          + '  for (std::meta::info m : nonstatic_data_members_of(type, key))',
        pre: '    if (', post: ' == byte) return m;',
        after: `  return std::meta::info{};\n}\nstatic_assert(member_at(^^${name}, ${n}) == ^^${name}::${f});`,
        answer: 'offset_of(m).bytes',
        hints: ['Ask where the member starts, and take the part that counts bytes.', 'offset_of(m).bytes'],
      }),
    },
  ],

  'traits-twins': [
    {
      form: 'write',
      vary: [['is_pointer', 'int*'], ['is_enum', 'Color'], ['is_class', 'Point'], ['is_integral', 'long'],
        ['is_floating_point', 'double'], ['is_array', 'int[3]'], ['is_void', 'void'], ['is_reference', 'int&']],
      make: ([trait, T]) => ({
        ask: `Write std::${trait}_v<${T}> as a call of its twin.`,
        includes: ['<type_traits>'],
        before: 'struct Point { int x; int y; };\nenum class Color { red, green, blue };',
        pre: 'static_assert(', post: ` == std::${trait}_v<${T}>);`,
        answer: `${trait}_type(^^${T})`, uses: [`${trait}_type(`],
        hints: ['The same name with _type at the end, and the type as a bubble.', `${trait}_type(^^${T})`],
      }),
    },
    {
      form: 'predict',
      vary: [
        { expr: 'is_integral_type(^^bool)', yes: true, hint: 'bool counts as an integer type, as with std::is_integral.' },
        { expr: 'is_integral_type(^^double)', yes: false, hint: 'A double is a floating-point type.' },
        { expr: 'is_enum_type(^^Color)', yes: true, hint: 'An enum class is an enum.' },
        { expr: 'is_class_type(^^Color)', yes: false, hint: 'An enum class is an enum, not a class.' },
        { expr: 'is_arithmetic_type(^^double)', yes: true, hint: 'Integers and floating-point types are arithmetic.' },
        { expr: 'is_pointer_type(^^int&)', yes: false, hint: 'A reference is not a pointer.' },
        { expr: 'is_array_type(^^int[3])', yes: true, hint: 'Three ints in a row: an array.' },
        { expr: 'is_class_type(^^Point)', yes: true, hint: 'A struct is a class.' },
      ],
      make: ({ expr, yes, hint }) => ({
        ask: 'Does this hold? Answer true or false.',
        before: 'struct Point { int x; int y; };\nenum class Color { red, green, blue };',
        pre: `static_assert(${expr} == `, post: ');',
        answer: String(yes),
        hints: [hint, String(yes)],
      }),
    },
    {
      form: 'write', vary: [[STRUCTS[0], STRUCTS[2]], [STRUCTS[1], STRUCTS[3]], [STRUCTS[0], STRUCTS[4]]], make: ([a, b]) => ({
        ask: 'Are all members of a class integers? Test one member. The twin takes its type, not the member.',
        before: `${decl(a)}\n${decl(b)}\n${KEY}\nconsteval bool all_integral(std::meta::info type) {\n`
          + '  for (std::meta::info m : nonstatic_data_members_of(type, key))',
        pre: '    if (!', post: ') return false;',
        after: `  return true;\n}\nstatic_assert(all_integral(^^${a.name}));\nstatic_assert(!all_integral(^^${b.name}));`,
        answer: 'is_integral_type(type_of(m))',
        hints: ['Two tools in a row: the first gets the type of the member, the twin tests it.', 'is_integral_type(type_of(m))'],
      }),
    },
    {
      form: 'fix', vary: [[STRUCTS[0], 'x'], [STRUCTS[1], 'width'], [STRUCTS[2], 'teeth'], [STRUCTS[3], 'id']], make: ([s, f]) => ({
        ask: 'The twins take a type and nothing else, and this is a member. Ask for its type first.',
        before: decl(s),
        start: `static_assert(is_integral_type(^^${s.name}::${f}));`,
        answer: `static_assert(is_integral_type(type_of(^^${s.name}::${f})));`, uses: ['type_of('],
        hints: ['One tool gets from a member to its type.', 'type_of'],
      }),
    },
    {
      form: 'fix', vary: [['is_pointer', 'int*'], ['is_integral', 'int'], ['is_array', 'int[3]'], ['is_floating_point', 'double']], make: ([trait, T]) => ({
        ask: `The twin of std::${trait} has a slightly longer name. Complete it.`,
        start: `static_assert(${trait}(^^${T}));`,
        answer: `static_assert(${trait}_type(^^${T}));`, uses: [`${trait}_type(`],
        hints: ['The twins that say yes or no end in the same word.', `${trait}_type`],
      }),
    },
  ],

  'traits-properties': [
    {
      form: 'predict',
      vary: [
        { expr: 'is_const_type(^^const int)', yes: true, hint: 'The type carries const.' },
        { expr: 'is_const_type(^^int)', yes: false, hint: 'A plain int.' },
        { expr: 'is_aggregate_type(^^Point)', yes: true, hint: 'No constructor, everything public: braces can fill it.' },
        { expr: 'is_aggregate_type(^^Locked)', yes: false, hint: 'A class with a constructor of its own is no aggregate.' },
        { expr: 'is_trivially_copyable_type(^^Point)', yes: true, hint: 'Two ints: copying the bytes copies the object.' },
        { expr: 'is_trivially_copyable_type(^^std::string)', yes: false, hint: 'A string owns memory. Copying it takes work.' },
        { expr: 'is_scoped_enum_type(^^Color)', yes: true, hint: 'It was declared as enum class.' },
        { expr: 'is_scoped_enum_type(^^Plain)', yes: false, hint: 'A plain enum: its names spill into the surrounding scope.' },
        { expr: 'is_empty_type(^^Nothing)', yes: true, hint: 'A class without any data.' },
        { expr: 'is_empty_type(^^Point)', yes: false, hint: 'It holds two ints.' },
        { expr: 'is_polymorphic_type(^^Shape)', yes: true, hint: 'It has a virtual function.' },
        { expr: 'is_polymorphic_type(^^Point)', yes: false, hint: 'Nothing in it is virtual.' },
      ],
      make: ({ expr, yes, hint }) => ({
        ask: 'Does this hold? Answer true or false.',
        includes: ['<string>'],
        before: PROPS,
        pre: `static_assert(${expr} == `, post: ');',
        answer: String(yes),
        hints: [hint, String(yes)],
      }),
    },
    {
      form: 'write',
      vary: [
        { tool: 'is_trivially_copyable_type', ask: 'May objects of the type be copied byte by byte? Write the test.', yes: 'Point', no: 'std::string',
          hint: 'The trait is std::is_trivially_copyable.' },
        { tool: 'is_aggregate_type', ask: 'Can braces fill the type member by member, with no constructor involved? Write the test.', yes: 'Point', no: 'Locked',
          hint: 'Such a type is called an aggregate.' },
        { tool: 'is_scoped_enum_type', ask: 'Was the type declared as enum class? Write the test.', yes: 'Color', no: 'Plain',
          hint: 'An enum class is called a scoped enum.' },
        { tool: 'is_polymorphic_type', ask: 'Does the type have a virtual function? Write the test.', yes: 'Shape', no: 'Point',
          hint: 'Such a type is called polymorphic.' },
        { tool: 'is_empty_type', ask: 'Is the type a class without any data? Write the test.', yes: 'Nothing', no: 'Point',
          hint: 'The trait is std::is_empty.' },
      ],
      make: ({ tool, ask, yes, no, hint }) => ({
        ask,
        includes: ['<string>'],
        before: `${PROPS}\nconsteval bool test(std::meta::info type) {`,
        pre: '  return ', post: ';',
        after: `}\nstatic_assert(test(^^${yes}));\nstatic_assert(!test(^^${no}));`,
        answer: `${tool}(type)`,
        hints: [hint, tool],
      }),
    },
    {
      form: 'fix', vary: CONSTS, make: (c) => ({
        ask: 'is_const_type takes only a type, and this is a variable. Use the tool that takes a variable too.',
        before: `constexpr int ${c.n} = ${c.v};`,
        start: `static_assert(is_const_type(^^${c.n}));`,
        answer: `static_assert(is_const(^^${c.n}));`,
        hints: ['The same name without _type.', 'is_const'],
      }),
    },
    {
      form: 'write', vary: CONSTS, make: (c) => ({
        ask: `is_const_type takes only a type. Hand it the type of the variable ${c.n}.`,
        before: `constexpr int ${c.n} = ${c.v};`,
        pre: 'static_assert(is_const_type(', post: '));',
        answer: `type_of(^^${c.n})`, uses: [`^^${c.n}`],
        hints: ['One tool gets from a variable to its type.', `type_of(^^${c.n})`],
      }),
    },
    {
      form: 'write',
      vary: [
        { name: 'Mix', body: 'const int id; int n; const double rate;', n: 2 },
        { name: 'Label', body: 'const char grade; const int code; const bool sealed; int stock;', n: 3 },
        { name: 'Part', body: 'int n; const double weight;', n: 1 },
      ],
      make: ({ name, body, n }) => ({
        ask: 'Count the members whose type is const. Test one member with the twin of std::is_const.',
        includes: ['<algorithm>'],
        before: `struct ${name} { ${body} };\n${KEY}\nconsteval auto fixed(std::meta::info type) {\n`
          + '  return std::ranges::count_if(nonstatic_data_members_of(type, key), [](std::meta::info m) {',
        pre: '    return ', post: ';',
        after: `  });\n}\nstatic_assert(fixed(^^${name}) == ${n});`,
        answer: 'is_const_type(type_of(m))', uses: ['is_const_type('],
        hints: ['The twin takes a type: ask for the type of the member first.', 'is_const_type(type_of(m))'],
      }),
    },
  ],

  'traits-two': [
    {
      form: 'predict',
      vary: [
        { expr: '(^^Coord == ^^int)', yes: false, hint: 'An alias and the type it names are two different bubbles.' },
        { expr: 'is_same_type(^^Coord, ^^int)', yes: true, hint: 'The twin looks through the alias.' },
        { expr: 'is_same_type(^^int, ^^long)', yes: false, hint: 'Two different types, whatever their sizes.' },
        { expr: 'is_same_type(^^const int, ^^int)', yes: false, hint: 'const makes it another type.' },
        { expr: 'is_base_of_type(^^Base, ^^Robot)', yes: true, hint: 'The base comes first, and Robot derives from Base.' },
        { expr: 'is_base_of_type(^^Robot, ^^Base)', yes: false, hint: 'The base comes first, and Base does not derive from Robot.' },
        { expr: 'is_base_of_type(^^Base, ^^Base)', yes: true, hint: 'As with std::is_base_of, a class counts as a base of itself.' },
        { expr: 'is_convertible_type(^^int, ^^double)', yes: true, hint: 'An int turns into a double without a cast.' },
        { expr: 'is_convertible_type(^^Point, ^^int)', yes: false, hint: 'Nothing turns a Point into an int.' },
      ],
      make: ({ expr, yes, hint }) => ({
        ask: 'Does this hold? Answer true or false.',
        before: `using Coord = int;\nstruct Point { int x; int y; };\n${heirdecl(HEIRS[0])}`,
        pre: `static_assert(${expr} == `, post: ');',
        answer: String(yes),
        hints: [hint, String(yes)],
      }),
    },
    {
      form: 'write', vary: ALIASES4, make: ({ a, t }) => ({
        ask: `${a} is another name for ${t}. Check that the two name the same type, with the twin of std::is_same.`,
        before: `using ${a} = ${t};`,
        pre: 'static_assert(', post: ');',
        answer: `is_same_type(^^${a}, ^^${t})`, uses: ['is_same_type('],
        hints: ['The twin takes two bubbles.', `is_same_type(^^${a}, ^^${t})`],
      }),
    },
    {
      form: 'fill', vary: HEIRS, make: (h) => ({
        ask: `${h.sub} derives from ${h.base}. Hand over the two types in the order that std::is_base_of takes them.`,
        before: heirdecl(h),
        pre: 'static_assert(is_base_of_type(', post: '));',
        answer: `^^${h.base}, ^^${h.sub}`,
        hints: ['The base comes first.', `^^${h.base}, ^^${h.sub}`],
      }),
    },
    {
      form: 'fix', vary: ALIASES4, make: ({ a, t }) => ({
        ask: 'An alias and the type it names are two different bubbles. Compare the types, not the bubbles.',
        before: `using ${a} = ${t};`,
        start: `static_assert(^^${a} == ^^${t});`,
        answer: `static_assert(is_same_type(^^${a}, ^^${t}));`,
        hints: ['One twin compares two types and looks through an alias.', 'is_same_type'],
      }),
    },
    {
      form: 'write',
      vary: [{ from: 'int', name: 'Wrap' }, { from: 'double', name: 'Length' }, { from: 'char', name: 'Grade' }],
      make: ({ from, name }) => ({
        ask: 'Can a value of the first type be turned into the second without a cast? Write the test.',
        before: `struct ${name} { ${name}(${from}); };\nconsteval bool fits(std::meta::info from, std::meta::info to) {`,
        pre: '  return ', post: ';',
        after: `}\nstatic_assert(fits(^^${from}, ^^${name}));\nstatic_assert(!fits(^^${name}, ^^${from}));`,
        answer: 'is_convertible_type(from, to)',
        hints: ['The trait is std::is_convertible. The source comes first.', 'is_convertible_type(from, to)'],
      }),
    },
    {
      form: 'write', vary: [[STRUCTS[2], 1, 0], [STRUCTS[3], 1, 0], [STRUCTS[4], 2, 0]], make: ([s, yes, no]) => ({
        ask: 'Does a member have a given type? Write the test. The twin takes two types, so ask for the type of the member.',
        before: `${decl(s)}\nconsteval bool holds(std::meta::info member, std::meta::info type) {`,
        pre: '  return ', post: ';',
        after: `}\nstatic_assert(holds(^^${s.name}::${s.fields[yes][1]}, ^^${s.fields[yes][0]}));\n`
          + `static_assert(!holds(^^${s.name}::${s.fields[no][1]}, ^^${s.fields[yes][0]}));`,
        answer: 'is_same_type(type_of(member), type)',
        hints: ['type_of gets the type of the member. The twin of std::is_same compares.', 'is_same_type(type_of(member), type)'],
      }),
    },
  ],

  'traits-counting': [
    {
      form: 'predict',
      vary: [
        { expr: 'rank(^^int[2][3])', n: 2, hint: 'rank counts the dimensions.' },
        { expr: 'rank(^^int[4])', n: 1, hint: 'rank counts the dimensions.' },
        { expr: 'rank(^^int)', n: 0, hint: 'Not an array: no dimension at all.' },
        { expr: 'extent(^^int[2][3], 0)', n: 2, hint: 'Dimension 0 is the first pair of brackets.' },
        { expr: 'extent(^^int[2][3], 1)', n: 3, hint: 'Dimension 1 is the second pair of brackets.' },
        { expr: 'extent(^^int[5][3])', n: 5, hint: 'Without a second argument, extent takes dimension 0.' },
        { expr: 'tuple_size(^^std::tuple<int, char>)', n: 2, hint: 'It counts the elements.' },
        { expr: 'tuple_size(^^std::pair<int, int>)', n: 2, hint: 'A pair counts as a tuple of two.' },
        { expr: 'tuple_size(^^std::array<int, 4>)', n: 4, hint: 'A std::array counts as a tuple of its elements.' },
        { expr: 'variant_size(^^std::variant<int, char, bool>)', n: 3, hint: 'It counts the alternatives.' },
      ],
      make: ({ expr, n, hint }) => ({
        ask: 'Which number makes this hold?',
        includes: ['<array>', '<tuple>', '<utility>', '<variant>'],
        pre: `static_assert(${expr} == `, post: ');',
        answer: String(n),
        hints: [hint, String(n)],
      }),
    },
    {
      form: 'fill',
      vary: [['tuple_size', 'std::tuple<int, char, bool>', 3], ['variant_size', 'std::variant<int, double>', 2], ['rank', 'int[2][5][7]', 3],
        ['tuple_size', 'std::array<double, 6>', 6], ['variant_size', 'std::variant<int, char, bool, long>', 4], ['rank', 'double[9][2]', 2]],
      make: ([tool, T, n]) => ({
        ask: `${COUNTERS[tool].ask} Name the tool. It keeps the name of the trait.`,
        includes: ['<array>', '<tuple>', '<variant>'],
        pre: 'static_assert(', post: `(^^${T}) == ${n});`,
        answer: tool,
        hints: [`The trait is std::${tool}.`, tool],
      }),
    },
    {
      form: 'write', vary: [['int[4][7]', 1, 7], ['double[3][5]', 0, 3], ['char[2][6][9]', 2, 9], ['int[8][2]', 1, 2]], make: ([T, d, n]) => ({
        ask: `How long is ${T} along dimension ${d}? Ask the tool. Dimensions count from 0.`,
        pre: 'static_assert(', post: ` == ${n});`,
        answer: `extent(^^${T}, ${d})`, uses: ['extent('],
        hints: ['The trait is std::extent. The dimension is the second argument.', `extent(^^${T}, ${d})`],
      }),
    },
    {
      form: 'fix',
      vary: [['rank', '^^int[2][3]', 2], ['tuple_size', '^^std::tuple<int, char>', 2], ['variant_size', '^^std::variant<int, char, bool>', 3], ['extent', '^^int[5]', 5]],
      make: ([tool, arg, n]) => ({
        ask: 'The twins that count keep the name of the trait. Nothing is added at the end.',
        includes: ['<tuple>', '<variant>'],
        start: `static_assert(${tool}_type(${arg}) == ${n});`,
        answer: `static_assert(${tool}(${arg}) == ${n});`,
        hints: ['Only the twins that say yes or no end in _type.', tool],
      }),
    },
    {
      form: 'fix', vary: [['int, char', 2], ['int, double, bool', 3], ['char, long, bool, int', 4]], make: ([list, n]) => ({
        ask: 'A variant is not a tuple, so tuple_size refuses it. Use the tool that counts alternatives.',
        includes: ['<tuple>', '<variant>'],
        start: `static_assert(tuple_size(^^std::variant<${list}>) == ${n});`,
        answer: `static_assert(variant_size(^^std::variant<${list}>) == ${n});`,
        hints: ['The trait is std::variant_size.', 'variant_size'],
      }),
    },
    {
      form: 'write',
      vary: [['int[3][4]', 12, 'char[2][5]', 10], ['double[2][6]', 12, 'int[4][4]', 16], ['char[5][3]', 15, 'int[2][2]', 4]],
      make: ([a, na, b, nb]) => ({
        ask: 'How many cells does an array type with two dimensions have? Multiply its two lengths.',
        before: 'consteval std::size_t cells(std::meta::info type) {',
        pre: '  return ', post: ';',
        after: `}\nstatic_assert(cells(^^${a}) == ${na});\nstatic_assert(cells(^^${b}) == ${nb});`,
        answer: 'extent(type, 0) * extent(type, 1)',
        hints: ['extent gives the length along one dimension. The dimension is its second argument.', 'extent(type, 0) * extent(type, 1)'],
      }),
    },
  ],

  'traits-many-args': [
    {
      form: 'predict',
      vary: [
        { expr: 'is_constructible_type(^^Point, {^^int, ^^int})', yes: true, hint: 'Point{3, 4} works.' },
        { expr: 'is_constructible_type(^^Point, {^^std::string})', yes: false, hint: 'A string does not fit into an int.' },
        { expr: 'is_constructible_type(^^Point, {})', yes: true, hint: 'An empty list: no arguments. A Point can be made from nothing.' },
        { expr: 'is_default_constructible_type(^^Point)', yes: true, hint: 'A Point can be made from nothing.' },
        { expr: 'is_default_constructible_type(^^Bolt)', yes: false, hint: 'The only constructor of Bolt wants two arguments.' },
        { expr: 'is_constructible_type(^^Bolt, {^^int, ^^double})', yes: true, hint: 'These are the types its constructor takes.' },
        { expr: 'is_constructible_type(^^Bolt, {^^int})', yes: false, hint: 'One argument is missing.' },
        { expr: 'is_invocable_type(^^int (*)(int, int), {^^int, ^^int})', yes: true, hint: 'A pointer to a function of two ints, called with two ints.' },
        { expr: 'is_invocable_type(^^int (*)(int, int), {^^int})', yes: false, hint: 'One argument is missing.' },
      ],
      make: ({ expr, yes, hint }) => ({
        ask: 'Does this hold? Answer true or false.',
        includes: ['<string>'],
        before: `struct Point { int x; int y; };\n${builtdecl(BUILT[0])}`,
        pre: `static_assert(${expr} == `, post: ');',
        answer: String(yes),
        hints: [hint, String(yes)],
      }),
    },
    {
      form: 'fill', vary: BUILT, make: (b) => ({
        ask: `What is a ${b.name} built from? Hand over the types of the arguments as one list.`,
        before: builtdecl(b),
        pre: `static_assert(is_constructible_type(^^${b.name}, `, post: '));',
        answer: builtlist(b),
        hints: ['Bubbles of the types, with commas between them, in braces.', builtlist(b)],
      }),
    },
    {
      form: 'fix', vary: BUILT, make: (b) => ({
        ask: 'The types of the arguments travel as one list. Something around them is missing.',
        before: builtdecl(b),
        start: `static_assert(is_constructible_type(^^${b.name}, ${builtlist(b).slice(1, -1)}));`,
        answer: `static_assert(is_constructible_type(^^${b.name}, ${builtlist(b)}));`,
        hints: ['The twin takes two arguments: the type, and a list.', 'Braces around the argument types.'],
      }),
    },
    {
      form: 'write', vary: CALLS, make: (c) => ({
        ask: `Check that ${c.name} can be called with (${c.params.map((/** @type {string[]} */ p) => p[0]).join(', ')}). Hand over its type, then the list of argument types.`,
        before: calldecl(c),
        pre: 'static_assert(', post: ');',
        answer: `is_invocable_type(type_of(^^${c.name}), ${calllist(c)})`, uses: ['is_invocable_type('],
        hints: ['The trait is std::is_invocable. type_of gets the type of the function.', `is_invocable_type(type_of(^^${c.name}), ${calllist(c)})`],
      }),
    },
    {
      form: 'write', vary: BUILT, make: (b) => ({
        ask: 'Does a type need arguments to be built? Write the test with the twin that takes no list.',
        before: `struct Point { int x; int y; };\n${builtdecl(b)}\nconsteval bool needs_arguments(std::meta::info type) {`,
        pre: '  return ', post: ';',
        after: `}\nstatic_assert(needs_arguments(^^${b.name}));\nstatic_assert(!needs_arguments(^^Point));`,
        answer: '!is_default_constructible_type(type)',
        hints: ['The trait is std::is_default_constructible. The answer is its opposite.', '!is_default_constructible_type(type)'],
      }),
    },
    {
      form: 'fix', vary: [STRUCTS[0], STRUCTS[1], STRUCTS[2]], make: (s) => ({
        ask: 'A question about no arguments at all still takes a list: an empty one.',
        before: decl(s),
        start: `static_assert(is_constructible_type(^^${s.name}));`,
        answer: `static_assert(is_constructible_type(^^${s.name}, {}));`,
        hints: ['The second argument is missing.', '{}'],
      }),
    },
  ],

  'cutters': [
    {
      form: 'predict',
      vary: [
        { call: 'remove_const(^^const int)', t: 'int', hint: 'The const is cut away.' },
        { call: 'remove_reference(^^double&)', t: 'double', hint: 'The reference is cut away.' },
        { call: 'remove_pointer(^^char*)', t: 'char', hint: 'The star is cut away.' },
        { call: 'remove_cvref(^^const long&)', t: 'long', hint: 'The reference goes, and const with it.' },
        { call: 'add_pointer(^^int)', t: 'int*', hint: 'A star is added.' },
        { call: 'add_const(^^bool)', t: 'const bool', hint: 'A const is added.' },
        { call: 'underlying_type(^^Small)', t: 'char', hint: 'The type that is written behind the colon of the enum.' },
        { call: 'underlying_type(^^Color)', t: 'int', hint: 'An enum class without a colon is built on int.' },
        { call: 'decay(^^int[3])', t: 'int*', hint: 'An array decays to a pointer to its first element.' },
        { call: 'remove_extent(^^int[3])', t: 'int', hint: 'The brackets are cut away: the type of one element is left.' },
        { call: 'remove_const(^^const int&)', t: 'const int&', hint: 'A reference is never const itself. There is nothing to cut.' },
      ],
      make: ({ call, t, hint }) => ({
        ask: 'Which type is in the bubble that comes back? Write the type.',
        before: 'enum class Color { red, green, blue };\nenum class Small : char { a, b };',
        pre: `static_assert(${call} == ^^`, post: ');',
        answer: t,
        hints: [hint, t],
      }),
    },
    {
      form: 'write',
      vary: [['remove_const', 'const double', 'double'], ['remove_reference', 'int&', 'int'], ['add_pointer', 'char', 'char*'],
        ['remove_pointer', 'bool*', 'bool'], ['remove_cvref', 'const long&', 'long'], ['add_const', 'float', 'const float']],
      make: ([tool, from, to]) => ({
        ask: `Write std::${tool}_t<${from}> as a call of its twin.`,
        pre: 'static_assert(', post: ` == ^^${to});`,
        answer: `${tool}(^^${from})`, uses: [`${tool}(`],
        hints: ['The name of the trait, without _t, and the type as a bubble.', `${tool}(^^${from})`],
      }),
    },
    {
      form: 'write', vary: ['int', 'double', 'char'], make: (T) => ({
        ask: `Declare p as a pointer to ${T}. Make the type with add_pointer and splice it.`,
        includes: ['<type_traits>'],
        pre: '', post: ' p = nullptr;',
        after: `static_assert(std::is_same_v<decltype(p), ${T}*>);`,
        answer: `typename [:add_pointer(^^${T}):]`, uses: ['add_pointer(', '[:'],
        hints: ['The cutter hands back a bubble. A splice turns it into a type again.', `typename [:add_pointer(^^${T}):]`],
      }),
    },
    {
      form: 'write',
      vary: [
        { fn: 'bare', tool: 'remove_cvref', ask: 'Strip a type of const, volatile and its reference in one go.', tests: [['const int&', 'int'], ['volatile double&&', 'double']] },
        { fn: 'pointee', tool: 'remove_pointer', ask: 'Which type does a pointer point to? Hand back the bubble of that type.', tests: [['int*', 'int'], ['char*', 'char']] },
        { fn: 'element', tool: 'remove_extent', ask: 'Which type do the elements of an array have? Hand back the bubble of that type.', tests: [['int[3]', 'int'], ['double[2]', 'double']] },
        { fn: 'behind', tool: 'underlying_type', ask: 'Which integer type is an enum built on? Hand back the bubble of that type.', tests: [['Color', 'int'], ['Small', 'char']] },
      ],
      make: ({ fn, tool, ask, tests }) => ({
        ask,
        before: `enum class Color { red, green, blue };\nenum class Small : char { a, b };\nconsteval std::meta::info ${fn}(std::meta::info type) {`,
        pre: '  return ', post: ';',
        after: `}\n${tests.map((/** @type {string[]} */ [from, to]) => `static_assert(${fn}(^^${from}) == ^^${to});`).join('\n')}`,
        answer: `${tool}(type)`,
        hints: [`The trait is std::${tool}.`, `${tool}(type)`],
      }),
    },
    {
      form: 'fix', vary: ['int', 'double', 'char'], make: (T) => ({
        ask: 'A reference is never const itself, so remove_const finds nothing to cut. Use the cutter that takes the reference too.',
        start: `static_assert(remove_const(^^const ${T}&) == ^^${T});`,
        answer: `static_assert(remove_cvref(^^const ${T}&) == ^^${T});`,
        hints: ['One cutter removes const, volatile and the reference.', 'remove_cvref'],
      }),
    },
    {
      form: 'fix', vary: ['long', 'bool', 'float'], make: (T) => ({
        ask: 'A cutter hands back a bubble, not a type. Splice the bubble to declare the variable.',
        includes: ['<type_traits>'],
        start: `remove_reference(^^${T}&) n{};`,
        after: `static_assert(std::is_same_v<decltype(n), ${T}>);`,
        answer: `typename [:remove_reference(^^${T}&):] n{};`, uses: ['[:'],
        hints: ['Splice brackets around the call turn the bubble into a type.', `typename [:remove_reference(^^${T}&):] n{};`],
      }),
    },
  ],

  'cutters-many': [
    {
      form: 'predict',
      vary: [
        { call: 'std::meta::common_type({^^int, ^^double})', t: 'double', hint: 'The type both can be turned into: the int becomes a double.' },
        { call: 'std::meta::common_type({^^char, ^^int})', t: 'int', hint: 'The char is widened.' },
        { call: 'std::meta::common_type({^^int, ^^long})', t: 'long', hint: 'The int is widened.' },
        { call: 'invoke_result(^^int (*)(double), {^^double})', t: 'int', hint: 'What the call gives back: the type in front of the star.' },
        { call: 'tuple_element(1, ^^std::tuple<int, char>)', t: 'char', hint: 'Index 1 is the second element.' },
        { call: 'tuple_element(0, ^^std::pair<bool, double>)', t: 'bool', hint: 'Index 0 is the first of the pair.' },
        { call: 'variant_alternative(0, ^^std::variant<int, char>)', t: 'int', hint: 'Index 0 is the first alternative.' },
        { call: 'variant_alternative(1, ^^std::variant<int, char>)', t: 'char', hint: 'Index 1 is the second alternative.' },
      ],
      make: ({ call, t, hint }) => ({
        ask: 'Which type is in the bubble that comes back? Write the type.',
        includes: ['<tuple>', '<utility>', '<variant>'],
        pre: `static_assert(${call} == ^^`, post: ');',
        answer: t,
        hints: [hint, t],
      }),
    },
    {
      form: 'fix', vary: [['int', 'long', 'long'], ['int', 'double', 'double'], ['char', 'int', 'int']], make: ([a, b, c]) => ({
        ask: 'A braced list gives the compiler nothing to find the tool by. Say where the tool lives.',
        start: `static_assert(common_type({^^${a}, ^^${b}}) == ^^${c});`,
        answer: `static_assert(std::meta::common_type({^^${a}, ^^${b}}) == ^^${c});`,
        hints: ['The namespace of all reflection tools goes in front.', 'std::meta::common_type'],
      }),
    },
    {
      form: 'fix',
      vary: [['tuple_element', 'std::tuple<int, char>', 1, 'char'], ['tuple_element', 'std::pair<bool, double>', 0, 'bool'],
        ['variant_alternative', 'std::variant<int, char>', 1, 'char']],
      make: ([tool, T, i, t]) => ({
        ask: 'The two arguments stand in the wrong order. The index comes first, as in the trait.',
        includes: ['<tuple>', '<utility>', '<variant>'],
        start: `static_assert(${tool}(^^${T}, ${i}) == ^^${t});`,
        answer: `static_assert(${tool}(${i}, ^^${T}) == ^^${t});`,
        hints: ['Swap the two arguments.', `${tool}(${i}, ^^${T})`],
      }),
    },
    {
      form: 'write',
      vary: [['tuple_element', 'std::tuple<int, char>', 1, 'char'], ['tuple_element', 'std::tuple<bool, double, int>', 2, 'int'],
        ['tuple_element', 'std::pair<long, float>', 0, 'long'], ['variant_alternative', 'std::variant<int, double>', 1, 'double'],
        ['variant_alternative', 'std::variant<char, bool, int>', 0, 'char']],
      make: ([tool, T, i, t]) => ({
        ask: `Which type sits at index ${i} of ${T}? Ask the cutter; the check holds the answer.`,
        includes: ['<tuple>', '<utility>', '<variant>'],
        pre: 'static_assert(', post: ` == ^^${t});`,
        answer: `${tool}(${i}, ^^${T})`, uses: [`${tool}(`],
        hints: [`The trait is std::${tool}. The index comes first.`, `${tool}(${i}, ^^${T})`],
      }),
    },
    {
      form: 'write', vary: CALLS, make: (c) => ({
        ask: `What does a call of ${c.name} give back? Ask invoke_result, with the type of ${c.name} and the list of argument types.`,
        before: calldecl(c),
        pre: 'static_assert(', post: ` == ^^${c.ret});`,
        answer: `invoke_result(type_of(^^${c.name}), ${calllist(c)})`, uses: ['invoke_result('],
        hints: ['type_of gets the type of the function. The argument types follow in braces.', `invoke_result(type_of(^^${c.name}), ${calllist(c)})`],
      }),
    },
    {
      form: 'write',
      vary: [
        { fn: 'last', answer: 'tuple_element(tuple_size(t) - 1, t)', ask: 'Hand back the type of the last element of a tuple type.',
          hint: 'tuple_size counts the elements. The last index is one less.', tests: [['std::tuple<int, char>', 'char'], ['std::tuple<int, bool, double>', 'double']] },
        { fn: 'first', answer: 'tuple_element(0, t)', ask: 'Hand back the type of the first element of a tuple type.',
          hint: 'tuple_element takes the index, then the type.', tests: [['std::tuple<char, int>', 'char'], ['std::pair<double, bool>', 'double']] },
        { fn: 'common', answer: 'std::meta::common_type({tuple_element(0, t), tuple_element(1, t)})', ask: 'Hand back the common type of the two types of a pair.',
          hint: 'Two calls of tuple_element in a braced list, and std::meta:: in front of common_type.', tests: [['std::pair<int, double>', 'double'], ['std::pair<char, int>', 'int']] },
      ],
      make: ({ fn, answer, ask, hint, tests }) => ({
        ask,
        includes: ['<tuple>', '<utility>'],
        before: `consteval std::meta::info ${fn}(std::meta::info t) {`,
        pre: '  return ', post: ';',
        after: `}\n${tests.map((/** @type {string[]} */ [T, t]) => `static_assert(${fn}(^^${T}) == ^^${t});`).join('\n')}`,
        answer,
        hints: [hint, answer],
      }),
    },
  ],
};

/** Skills that can be played: they have a lesson and orders. */
export const PLAYABLE = ORDER.filter((s) => TEMPLATES[s.id] && LESSONS[s.id]);

/** What the examples of the lessons take as given. Shown above an example that uses the name. */
const GIVEN = [
  ['Point', 'struct Point { int x; int y; };'],
  ['Color', 'enum class Color { red, green, blue };'],
  ['Coord', 'using Coord = int;'],
  ['Base', 'struct Base { int id = 0; };'],
  ['Robot', 'struct Robot : Base {\n  int power = 1;\n  static int count;\n  constexpr int boost(int n) const { return power + n; }\n  Robot operator+(const Robot&) const;\n private:\n  int secret = 7;\n};'],
  ['total', 'int total = 0;'],
  ['Flags', 'struct Flags { unsigned on : 1; int n = 3; mutable int cache; };'],
  ['limit', 'constexpr int limit = 5;'],
  ['add', 'constexpr int add(int a, int b = 2) { return a + b; }'],
  ['shop', 'namespace shop { /* all of these live here */ }'],
  ['Box', 'template <class T> struct Box { T v; };'],
  ['twice', 'template <class T> constexpr T twice(T t) { return t + t; }'],
  ['ctx', 'constexpr auto ctx = std::meta::access_context::unchecked();'],
];
/** @param {string} code @returns {string} the declarations that the example code relies on */
export function givenFor(code) {
  return GIVEN.filter(([name]) => new RegExp(`\\b${name}\\b`).test(code)).map(([, line]) => line).join('\n');
}
