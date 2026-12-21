// @ts-check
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
  ['ctx', 'constexpr auto ctx = std::meta::access_context::unchecked();'],
];
/** @param {string} code @returns {string} the declarations that the example code relies on */
export function givenFor(code) {
  return GIVEN.filter(([name]) => new RegExp(`\\b${name}\\b`).test(code)).map(([, line]) => line).join('\n');
}
