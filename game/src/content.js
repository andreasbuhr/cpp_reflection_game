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
};

/** Skills that can be played: they have a lesson and orders. */
export const PLAYABLE = ORDER.filter((s) => TEMPLATES[s.id] && LESSONS[s.id]);

/** What the examples of the lessons take as given. Shown above an example that uses the name. */
const GIVEN = [
  ['Point', 'struct Point { int x; int y; };'],
  ['Color', 'enum class Color { red, green, blue };'],
  ['Robot', 'struct Robot : Base { int power = 1; constexpr int boost(int n) const { return power + n; } private: int secret = 7; };'],
  ['total', 'int total = 0;'],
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
