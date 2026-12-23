// SPDX-License-Identifier: GPL-3.0-or-later
// Copyright (C) 2026 Andreas Buhr. Part of The Reflection Workshop; see LICENSE.txt.
// @ts-nocheck  (data)
// The skills the counter repeats, in teaching order. Each entry:
//   id      short name, used in "needs"
//   area    the corner of the workshop where the skill is learned
//   title   what the skill is called
//   can     what the player can do afterwards
//   needs   skills that must be earned first (all must come earlier in this list)
//   since   the C++ standard a skill comes from, if it is newer than C++17 and not reflection itself
//   teaches tool cards (std::meta functions) the skill is about: asked by name at the counter
//   carries tool cards that follow the same idea: collected by use, they take the tier of this skill
//   code    an example; tools/build.mjs puts it into data/examples.cpp, which must compile
//   fails   code that must NOT compile, with a part of the expected message and what the player learns from it
//   trap    a thing that goes wrong easily
//
// The code of every skill sees PREAMBLE and "using namespace shop;".

export const PREAMBLE = `#include <meta>
#include <algorithm>
#include <array>
#include <optional>
#include <ranges>
#include <span>
#include <string>
#include <string_view>
#include <tuple>
#include <type_traits>
#include <variant>
#include <vector>

namespace shop {
  struct Point { int x; int y; };
  enum class Color { red, green, blue };
  using Coord = int;
  int total = 0;
  constexpr int limit = 5;
  constexpr int add(int a, int b = 2) { return a + b; }
  template <class T> struct Box { T v; };
  template <class T> constexpr T twice(T t) { return t + t; }
  struct Base { int id = 0; };
  struct Robot : Base {
    int power = 1;
    static int count;
    Robot() = default;
    constexpr int boost(int n) const { return power + n; }
    Robot operator+(const Robot&) const;
   private:
    int secret = 7;
  };
  struct Flags { unsigned on : 1; int n = 3; mutable int cache; };
}
constexpr auto ctx = std::meta::access_context::unchecked();
`;

export const AREAS = [
  { id: 'bubbles', title: 'The bubble bench', blurb: 'The reflection operator and what it gives back.' },
  { id: 'splice', title: 'The splice frame', blurb: 'Turning a bubble back into the thing it stands for.' },
  { id: 'modern', title: 'The new wing', blurb: 'Language features newer than C++17 that reflection code leans on.' },
  { id: 'names', title: 'Name tags', blurb: 'Reading what is written on a thing.' },
  { id: 'kinds', title: 'Sorting trays', blurb: 'Telling what kind of thing is in a bubble.' },
  { id: 'related', title: 'Pathfinders', blurb: 'Getting from one bubble to a related one.' },
  { id: 'crates', title: 'Crate openers and key ring', blurb: 'Looking inside classes and enums, and what access allows.' },
  { id: 'values', title: 'Bubble wands and pins', blurb: 'Values in bubbles, and carrying results out of the workshop.' },
  { id: 'line', title: 'The conveyor belt', blurb: 'Doing the same for every member, one after the other: the patterns reflection is used for.' },
  { id: 'machines', title: 'Machine inspectors', blurb: 'Asking how a function was declared.' },
  { id: 'measure', title: 'Floor plan and measuring tools', blurb: 'Lifetime, linkage, sizes and positions.' },
  { id: 'build', title: 'Stencils and presses', blurb: 'Making new things: specializations, classes, annotations.' },
  { id: 'errors', title: 'Red tags', blurb: 'What happens when a tool refuses.' },
  { id: 'tiles', title: 'Tile testers and cutters', blurb: 'The type traits as functions on bubbles.' },
];

export const SKILLS = [
  // ---------------------------------------------------------------- bubbles
  {
    id: 'reflect-type', area: 'bubbles', title: 'Reflect a type',
    can: 'Write ^^ in front of a type and keep the result in a constexpr std::meta::info.',
    needs: [],
    code: `constexpr std::meta::info r = ^^int;
static_assert(r == ^^int);`,
  },
  {
    id: 'info-compare', area: 'bubbles', title: 'Compare two bubbles',
    can: 'Test with == and != whether two reflections stand for the same thing.',
    needs: ['reflect-type'],
    code: `static_assert(^^int == ^^int);
static_assert(^^int != ^^long);
static_assert((^^int == ^^int) && (^^long != ^^int));`,
    fails: [{ code: `static_assert(^^int != ^^long && true);`, expect: "expected ','", why: 'After ^^long the compiler reads && as part of the type: long&&. Parentheses fix it.' }],
    trap: 'A type followed by && is read as an rvalue reference.',
  },
  {
    id: 'reflect-named', area: 'bubbles', title: 'Reflect anything with a name',
    can: 'Reflect a class, a variable, a function, a namespace and the global namespace.',
    needs: ['reflect-type'],
    code: `constexpr std::meta::info a = ^^Point;   // a class
constexpr std::meta::info b = ^^total;   // a variable
constexpr std::meta::info c = ^^add;     // a function
constexpr std::meta::info d = ^^shop;    // a namespace
constexpr std::meta::info e = ^^::;      // the global namespace
static_assert(a != b && c != d && d != e);`,
  },
  {
    id: 'reflect-member', area: 'bubbles', title: 'Reflect a member',
    can: 'Reflect a data member, a member function or an enumerator by its qualified name, without an object.',
    needs: ['reflect-named'],
    code: `constexpr std::meta::info m = ^^Point::x;       // a data member
constexpr std::meta::info f = ^^Robot::boost;   // a member function
constexpr std::meta::info e = ^^Color::red;     // an enumerator
static_assert(m != ^^Point::y);`,
  },
  {
    id: 'reflect-template', area: 'bubbles', title: 'Template or specialization',
    can: 'Tell the reflection of a template from the reflection of one of its specializations.',
    needs: ['reflect-named', 'info-compare'],
    code: `static_assert(^^Box != ^^Box<int>);
static_assert(^^Box<int> == ^^Box<int>);
static_assert(^^twice != ^^twice<int>);`,
  },
  {
    id: 'reflect-limits', area: 'bubbles', title: 'What ^^ refuses',
    can: 'Say why ^^ cannot be applied to a literal, an expression or an overloaded name.',
    needs: ['reflect-named'],
    code: `constexpr std::meta::info fine = ^^limit;   // a named constant is fine; the value 5 itself is not`,
    fails: [
      { code: `constexpr std::meta::info r = ^^42;`, expect: 'cannot be applied', why: '^^ takes names, not values. A value goes into a bubble with reflect_constant.' },
      { code: `void over(int); void over(double);\nconstexpr std::meta::info r = ^^over;`, expect: 'overload set', why: 'An overloaded name is several functions. Pick one from members_of, or use a name that is not overloaded.' },
    ],
  },
  {
    id: 'compile-time-only', area: 'bubbles', title: 'Bubbles stay in the workshop',
    can: 'Keep a reflection only where the compiler evaluates: in a constexpr variable or inside a consteval function.',
    needs: ['reflect-type'],
    code: `constexpr std::meta::info kept = ^^int;
consteval std::meta::info pick() { std::meta::info local = ^^int; return local; }
static_assert(pick() == kept);`,
    fails: [{ code: `std::meta::info x = ^^int;`, expect: 'consteval-only', why: 'An ordinary variable exists at run time. std::meta::info does not.' }],
  },
  {
    id: 'null-info', area: 'bubbles', title: 'The empty bubble',
    can: 'Use std::meta::info{} as "nothing", and test for it.',
    needs: ['info-compare'],
    code: `constexpr std::meta::info none{};
static_assert(none == std::meta::info{});
static_assert(none != ^^int);`,
  },

  // ----------------------------------------------------------------- splice
  {
    id: 'splice-type', area: 'splice', title: 'Splice a type',
    can: 'Write [: r :] where a type is expected, and add typename where the compiler cannot tell.',
    needs: ['reflect-type'],
    code: `constexpr std::meta::info r = ^^int;
[:r:] a = 1;                                      // a declaration: fine as it is
using Number = [:r:];                             // an alias: fine as it is
std::vector<typename [:r:]> v;                    // a template argument: needs typename
static_assert(sizeof(typename [:r:]) == sizeof(int));   // so does sizeof
static_assert(std::is_same_v<Number, int>);`,
    fails: [{ code: `constexpr std::meta::info r = ^^int;\nstd::vector<[:r:]> v;`, expect: 'expected a reflection of an expression', why: 'Without typename a splice is read as an expression.' }],
    trap: 'In a template argument and in sizeof, a splice is read as an expression unless typename stands before it.',
  },
  {
    id: 'splice-value', area: 'splice', title: 'Splice a variable, a function, an enumerator',
    can: 'Use [: r :] as an expression: read a variable, call a function, name an enumerator.',
    needs: ['splice-type', 'reflect-named', 'reflect-member'],
    code: `static_assert([:^^limit:] == 5);
static_assert([:^^add:](1, 2) == 3);
static_assert([:^^Color::green:] == Color::green);`,
  },
  {
    id: 'splice-member', area: 'splice', title: 'Splice a member',
    can: 'Reach a member of an object with obj.[: m :], call a member function the same way, and form a pointer to member.',
    needs: ['splice-value'],
    code: `constexpr Point p{3, 4};
static_assert(p.[:^^Point::y:] == 4);
constexpr Robot robot{};
static_assert(robot.[:^^Robot::boost:](2) == 3);
constexpr int Point::* px = &[:^^Point::x:];
static_assert(p.*px == 3);`,
  },
  {
    id: 'splice-template', area: 'splice', title: 'Splice a template',
    can: 'Splice a class template with typename [: t :]<...> and a function template with template [: t :]<...>.',
    needs: ['splice-type', 'reflect-template'],
    code: `typename [:^^Box:]<int> boxed{7};
static_assert(template [:^^twice:]<int>(4) == 8);`,
  },
  {
    id: 'splice-namespace', area: 'splice', title: 'Splice a namespace',
    can: 'Use [: ns :]:: to qualify a name and to declare a namespace alias.',
    needs: ['splice-value'],
    code: `static_assert([:^^shop:]::limit == 5);
namespace again = [:^^shop:];
static_assert(again::limit == 5);`,
  },
  {
    id: 'splice-needs-constant', area: 'splice', title: 'A splice needs a constant',
    can: 'Explain why a function parameter cannot be spliced, and where the reflection has to come from instead.',
    needs: ['splice-value', 'compile-time-only'],
    code: `constexpr std::meta::info r = ^^limit;
static_assert([:r:] == 5);   // r is a constant: fine`,
    fails: [{ code: `consteval int value_of(std::meta::info r) { return [:r:]; }`, expect: 'not a constant expression', why: 'Inside the function, r is a parameter, not a constant. What a splice means must be known when the function is compiled.' }],
    trap: 'Even in a consteval function, a parameter is not a constant expression.',
  },

  // ----------------------------------------------------------------- modern
  {
    id: 'consteval-fn', area: 'modern', title: 'consteval functions', since: 'C++20',
    can: 'Write a function that only the compiler can call, and pass reflections into it and out of it.',
    needs: ['compile-time-only'],
    code: `consteval int twice_of(int n) { return 2 * n; }
static_assert(twice_of(4) == 8);
consteval bool is_int(std::meta::info r) { return r == ^^int; }
static_assert(is_int(^^int));`,
    fails: [{ code: `consteval int twice_of(int n) { return 2 * n; }\nint runtime = 3;\nint x = twice_of(runtime);`, expect: 'not usable in a constant expression', why: 'Every call of a consteval function must be computed by the compiler.' }],
  },
  {
    id: 'constexpr-vector', area: 'modern', title: 'std::vector at compile time', since: 'C++20',
    can: 'Use std::vector and std::string inside a constant evaluation, and say why they cannot be kept in a constexpr variable.',
    needs: ['consteval-fn'],
    code: `consteval std::size_t count() {
  std::vector<int> v{1, 2, 3};
  v.push_back(4);
  return v.size();
}
static_assert(count() == 4);`,
    fails: [{ code: `constexpr std::vector<int> v{1, 2, 3};`, expect: "operator new", why: 'Memory the compiler allocated must be freed before the evaluation ends. A constexpr variable would keep it.' }],
    trap: 'Most tools hand back a std::vector<std::meta::info>. It lives only during the evaluation.',
  },
  {
    id: 'info-template-param', area: 'modern', title: 'A reflection as a template argument', since: 'C++20',
    can: 'Pass a reflection as a template argument, which makes it a constant that can be spliced.',
    needs: ['splice-needs-constant'],
    code: `template <std::meta::info R> constexpr std::size_t size_via = sizeof(typename [:R:]);
static_assert(size_via<^^int> == sizeof(int));
template <std::meta::info R> using type_via = [:R:];
static_assert(std::is_same_v<type_via<^^Point>, Point>);`,
  },

  // ------------------------------------------------------------------ names
  {
    id: 'identifier-of', area: 'names', title: 'identifier_of',
    can: 'Get the declared name of a thing as a std::string_view.',
    needs: ['reflect-member'],
    teaches: ['identifier_of'], carries: ['u8identifier_of'],
    code: `static_assert(identifier_of(^^Point) == "Point");
static_assert(identifier_of(^^Point::x) == "x");
static_assert(identifier_of(^^Color::green) == "green");`,
  },
  {
    id: 'has-identifier', area: 'names', title: 'Not everything has a name',
    can: 'Ask has_identifier first, and know that fundamental types and template specializations have none.',
    needs: ['identifier-of', 'reflect-template'],
    teaches: ['has_identifier'],
    code: `static_assert(has_identifier(^^Point));
static_assert(!has_identifier(^^int));
static_assert(!has_identifier(^^Box<int>));
static_assert(has_identifier(^^Box));`,
    fails: [{ code: `constexpr std::string_view n = identifier_of(^^int);`, expect: "uncaught exception of type 'std::meta::exception'", why: 'int is a keyword, not an identifier. The tool refuses, and the refusal is a compile error.' }],
  },
  {
    id: 'display-string', area: 'names', title: 'display_string_of',
    can: 'Get a readable description of anything for messages, and use it in the computed message of a static_assert (new in C++26).',
    needs: ['has-identifier', 'constexpr-vector'],
    teaches: ['display_string_of'], carries: ['u8display_string_of'],
    code: `static_assert(!display_string_of(^^int).empty());        // works where identifier_of refuses
static_assert(!display_string_of(^^Box<int>).empty());
static_assert(sizeof(Point) == 2 * sizeof(int),
              std::string("unexpected size of ") + std::string(display_string_of(^^Point)));`,
    trap: 'The wording is up to the compiler. Never compare it with a fixed text.',
  },
  {
    id: 'source-location', area: 'names', title: 'source_location_of',
    can: 'Find the file and line where a thing was declared.',
    needs: ['identifier-of'],
    teaches: ['source_location_of'],
    code: `static_assert(source_location_of(^^Point).line() > 0);
static_assert(source_location_of(^^Point::y).line() == source_location_of(^^Point).line());`,
  },

  // ------------------------------------------------------------------ kinds
  {
    id: 'kinds-basic', area: 'kinds', title: 'What kind of thing',
    can: 'Test whether a reflection stands for a type, a variable, a function or a namespace.',
    needs: ['reflect-named'],
    teaches: ['is_type', 'is_variable', 'is_function', 'is_namespace'],
    code: `static_assert(is_type(^^Point) && is_type(^^int));
static_assert(is_variable(^^total));
static_assert(is_function(^^add));
static_assert(is_namespace(^^shop));
static_assert(!is_type(^^total));`,
  },
  {
    id: 'kinds-alias', area: 'kinds', title: 'Aliases',
    can: 'Tell an alias from the thing it names, and peel it off with dealias.',
    needs: ['kinds-basic', 'info-compare'],
    teaches: ['is_type_alias', 'dealias'], carries: ['is_namespace_alias'],
    code: `static_assert(^^Coord != ^^int);            // an alias is a thing of its own
static_assert(is_type_alias(^^Coord));
static_assert(is_type(^^Coord));
static_assert(dealias(^^Coord) == ^^int);
namespace sh = shop;
static_assert(is_namespace_alias(^^sh));
static_assert(dealias(^^sh) == ^^shop);`,
    trap: '^^Coord == ^^int is false although Coord is int.',
  },
  {
    id: 'kinds-template', area: 'kinds', title: 'Kinds of templates',
    can: 'Test whether a reflection stands for a template, and for which kind of template.',
    needs: ['kinds-basic', 'reflect-template'],
    teaches: ['is_template', 'is_class_template', 'is_function_template'],
    carries: ['is_variable_template', 'is_alias_template', 'is_concept', 'is_conversion_function_template', 'is_operator_function_template', 'is_literal_operator_template', 'is_constructor_template'],
    code: `static_assert(is_template(^^Box) && is_class_template(^^Box));
static_assert(is_function_template(^^twice));
static_assert(!is_template(^^Box<int>));     // cut from a stencil, but not a stencil`,
  },

  // ---------------------------------------------------------------- related
  {
    id: 'type-of', area: 'related', title: 'type_of',
    can: 'Get the type of a variable, a member, a function or an enumerator.',
    needs: ['reflect-member', 'info-compare'],
    teaches: ['type_of'],
    code: `static_assert(type_of(^^Point::x) == ^^int);
static_assert(type_of(^^total) == ^^int);
static_assert(type_of(^^add) == ^^int(int, int));
static_assert(type_of(^^Color::red) == ^^Color);`,
    fails: [{ code: `constexpr std::meta::info t = type_of(^^Point);`, expect: "uncaught exception of type 'std::meta::exception'", why: 'A type has no type.' }],
  },
  {
    id: 'parent-of', area: 'related', title: 'parent_of',
    can: 'Get the class or namespace a thing is declared in, and know where the chain ends.',
    needs: ['reflect-member', 'info-compare'],
    teaches: ['parent_of', 'has_parent'],
    code: `static_assert(parent_of(^^Point::x) == ^^Point);
static_assert(parent_of(^^Point) == ^^shop);
static_assert(parent_of(^^shop) == ^^::);
static_assert(!has_parent(^^::));`,
  },
  {
    id: 'template-parts', area: 'related', title: 'Take a specialization apart',
    can: 'Get the template and the template arguments of a specialization.',
    needs: ['reflect-template', 'constexpr-vector'],
    teaches: ['template_of', 'template_arguments_of', 'has_template_arguments'],
    code: `static_assert(has_template_arguments(^^Box<int>));
static_assert(!has_template_arguments(^^Point));
static_assert(template_of(^^Box<int>) == ^^Box);
static_assert(template_arguments_of(^^std::tuple<int, char>).size() == 2);
static_assert(template_arguments_of(^^std::tuple<int, char>)[1] == ^^char);`,
  },
  {
    id: 'function-parts', area: 'related', title: 'Take a function apart',
    can: 'Get the return type and the parameters of a function, and the name and type of each parameter.',
    needs: ['type-of', 'identifier-of', 'constexpr-vector'],
    teaches: ['parameters_of', 'return_type_of'],
    carries: ['has_default_argument', 'is_function_parameter', 'is_explicit_object_parameter', 'variable_of', 'is_vararg_function'],
    code: `static_assert(return_type_of(^^add) == ^^int);
static_assert(parameters_of(^^add).size() == 2);
static_assert(identifier_of(parameters_of(^^add)[1]) == "b");
static_assert(type_of(parameters_of(^^add)[0]) == ^^int);
static_assert(has_default_argument(parameters_of(^^add)[1]));`,
  },
  {
    id: 'where-am-i', area: 'related', title: 'Where am I',
    can: 'Get the function, class or namespace the code itself stands in.',
    needs: ['consteval-fn', 'parent-of'],
    teaches: ['current_function', 'current_class', 'current_namespace'],
    code: `consteval std::meta::info here() { return std::meta::current_function(); }
static_assert(here() == ^^here);
struct Inside { static_assert(std::meta::current_class() == ^^Inside); };
namespace room { static_assert(std::meta::current_namespace() == ^^room); }`,
  },

  // ----------------------------------------------------------------- crates
  {
    id: 'data-members', area: 'crates', title: 'The data members of a class',
    can: 'List the non-static data members of a class, in declaration order, with the master key.',
    needs: ['constexpr-vector', 'reflect-member'],
    teaches: ['nonstatic_data_members_of', 'unchecked'],
    code: `constexpr auto key = std::meta::access_context::unchecked();
static_assert(nonstatic_data_members_of(^^Point, key).size() == 2);
static_assert(nonstatic_data_members_of(^^Point, key)[0] == ^^Point::x);
static_assert(nonstatic_data_members_of(^^Robot, key).size() == 2);   // power and secret; id belongs to Base`,
    trap: 'Members of base classes are not included.',
  },
  {
    id: 'keys', area: 'crates', title: 'Three keys',
    can: 'Choose between unchecked, unprivileged and current, and predict what each one lets a tool see.',
    needs: ['data-members'],
    teaches: ['unprivileged', 'current'], carries: ['scope', 'designating_class', 'via'],
    code: `static_assert(nonstatic_data_members_of(^^Robot, std::meta::access_context::unchecked()).size() == 2);
static_assert(nonstatic_data_members_of(^^Robot, std::meta::access_context::unprivileged()).size() == 1);
static_assert(nonstatic_data_members_of(^^Robot, std::meta::access_context::current()).size() == 1);   // this line is no friend of Robot`,
  },
  {
    id: 'access-of-member', area: 'crates', title: 'Locks',
    can: 'Test whether a member is public, protected or private, and whether a given key opens it.',
    needs: ['keys'],
    teaches: ['is_public', 'is_private', 'is_protected', 'is_accessible'],
    carries: ['has_inaccessible_nonstatic_data_members', 'has_inaccessible_bases', 'has_inaccessible_subobjects'],
    code: `consteval std::meta::info secret_of_robot() { return nonstatic_data_members_of(^^Robot, ctx)[1]; }
static_assert(is_private(secret_of_robot()));
static_assert(is_public(^^Robot::power));
static_assert(!is_accessible(secret_of_robot(), std::meta::access_context::unprivileged()));
static_assert(has_inaccessible_nonstatic_data_members(^^Robot, std::meta::access_context::unprivileged()));`,
  },
  {
    id: 'ranges-on-info', area: 'modern', title: 'Ranges over a list of bubbles', since: 'C++20 and C++23',
    can: 'Count, find and filter in a std::vector<std::meta::info> with std::ranges, passing a tool as the test.',
    needs: ['access-of-member'],
    code: `consteval std::size_t public_in(std::meta::info type) {
  return std::ranges::count_if(nonstatic_data_members_of(type, ctx), std::meta::is_public);
}
static_assert(public_in(^^Robot) == 1);
consteval std::vector<std::meta::info> public_members(std::meta::info type) {
  return nonstatic_data_members_of(type, ctx)
       | std::views::filter(std::meta::is_public)
       | std::ranges::to<std::vector>();
}
static_assert(public_members(^^Robot).size() == 1);`,
  },
  {
    id: 'enumerators-of', area: 'crates', title: 'The enumerators of an enum',
    can: 'List the enumerators of an enum in declaration order.',
    needs: ['constexpr-vector', 'identifier-of'],
    teaches: ['enumerators_of'], carries: ['is_enumerator', 'is_enumerable_type'],
    code: `static_assert(enumerators_of(^^Color).size() == 3);
static_assert(identifier_of(enumerators_of(^^Color)[1]) == "green");
static_assert(is_enumerator(enumerators_of(^^Color)[0]));`,
  },
  {
    id: 'members-of', area: 'crates', title: 'Everything in a class',
    can: 'List all members of a class or namespace with members_of, and filter out what is wanted.',
    needs: ['ranges-on-info'],
    teaches: ['members_of'],
    code: `static_assert(members_of(^^Point, ctx).size() > 2);   // more than x and y: the functions the compiler wrote are members too
consteval std::size_t functions_in(std::meta::info type) {
  return std::ranges::count_if(members_of(type, ctx), std::meta::is_function);
}
static_assert(functions_in(^^Point) > 0);
static_assert(std::ranges::contains(members_of(^^shop, ctx), ^^Point));`,
    trap: 'Constructors, destructors and assignment operators are in the list, also those nobody wrote.',
  },
  {
    id: 'bases-of', area: 'crates', title: 'Base classes',
    can: 'List the direct bases of a class, and get from a base relationship to the base class with type_of.',
    needs: ['data-members', 'type-of'],
    teaches: ['bases_of'], carries: ['is_base', 'subobjects_of'],
    code: `static_assert(bases_of(^^Robot, ctx).size() == 1);
static_assert(bases_of(^^Robot, ctx)[0] != ^^Base);            // not the class, but "Robot derives from Base"
static_assert(type_of(bases_of(^^Robot, ctx)[0]) == ^^Base);
static_assert(is_base(bases_of(^^Robot, ctx)[0]));
static_assert(subobjects_of(^^Robot, ctx).size() == 3);        // one base, two data members`,
    trap: 'bases_of gives relationships, not classes.',
  },
  {
    id: 'static-members', area: 'crates', title: 'Static and non-static',
    can: 'List the static data members, and test where and how a member belongs.',
    needs: ['data-members'],
    teaches: ['static_data_members_of', 'is_static_member', 'is_nonstatic_data_member'],
    carries: ['is_class_member', 'is_namespace_member'],
    code: `static_assert(static_data_members_of(^^Robot, ctx).size() == 1);
static_assert(is_static_member(^^Robot::count));
static_assert(is_nonstatic_data_member(^^Robot::power));
static_assert(is_class_member(^^Robot::power) && is_namespace_member(^^total));`,
  },
  {
    id: 'member-details', area: 'crates', title: 'Details of a data member',
    can: 'Test whether a data member is a bit-field, has a default initializer, or is mutable.',
    needs: ['data-members'],
    teaches: ['is_bit_field'], carries: ['has_default_member_initializer', 'is_mutable_member'],
    code: `static_assert(is_bit_field(^^Flags::on));
static_assert(has_default_member_initializer(^^Flags::n));
static_assert(is_mutable_member(^^Flags::cache));`,
  },
  {
    id: 'complete-type', area: 'crates', title: 'Only complete classes can be opened',
    can: 'Test whether a type is complete before asking for its members.',
    needs: ['data-members', 'has-identifier'],
    teaches: ['is_complete_type'],
    code: `struct Later;
static_assert(!is_complete_type(^^Later));
static_assert(is_complete_type(^^Point));`,
    fails: [{ code: `struct Later;\nconstexpr auto n = nonstatic_data_members_of(^^Later, ctx).size();`, expect: "uncaught exception of type 'std::meta::exception'", why: 'The members of an incomplete class are not known yet.' }],
  },

  // ----------------------------------------------------------------- values
  {
    id: 'reflect-constant', area: 'values', title: 'A value in a bubble',
    can: 'Put a value into a bubble with reflect_constant, and splice it back.',
    needs: ['reflect-limits', 'splice-value', 'type-of'],
    teaches: ['reflect_constant'],
    code: `constexpr std::meta::info v = std::meta::reflect_constant(42);
static_assert([:v:] == 42);
static_assert(v == std::meta::reflect_constant(42));   // equal values, equal bubbles
static_assert(type_of(v) == ^^int);
static_assert(template_arguments_of(^^std::array<int, 3>)[1] == std::meta::reflect_constant(std::size_t{3}));`,
  },
  {
    id: 'extract', area: 'values', title: 'extract',
    can: 'Take a value out of a bubble inside a consteval function, where a splice is not possible.',
    needs: ['reflect-constant', 'splice-needs-constant', 'consteval-fn'],
    teaches: ['extract'],
    code: `consteval int doubled(std::meta::info r) { return 2 * extract<int>(r); }
static_assert(doubled(std::meta::reflect_constant(21)) == 42);
static_assert(extract<int>(^^limit) == 5);     // also from a constant variable`,
    fails: [{ code: `constexpr int n = extract<int>(^^Point);`, expect: "uncaught exception of type 'std::meta::exception'", why: 'The bubble does not hold an int.' }],
  },
  {
    id: 'value-object-variable', area: 'values', title: 'Variable, object, value',
    can: 'Tell a variable from the object it names and from its value, and get from one to the other.',
    needs: ['reflect-constant', 'kinds-basic'],
    teaches: ['constant_of', 'object_of', 'is_value', 'is_object'],
    carries: ['reflect_object', 'reflect_function', 'is_structured_binding'],
    code: `static_assert(is_variable(^^limit));
static_assert(is_value(constant_of(^^limit)));
static_assert(constant_of(^^limit) == std::meta::reflect_constant(5));
static_assert(is_object(object_of(^^total)));
static_assert(object_of(^^total) == std::meta::reflect_object(total));
static_assert(^^total != object_of(^^total));`,
  },
  {
    id: 'define-static-array', area: 'values', title: 'Carry a list out',
    can: 'Turn a std::vector from a tool into a std::span that can be kept in a constexpr variable.',
    needs: ['constexpr-vector', 'data-members'],
    teaches: ['define_static_array'], carries: ['reflect_constant_array'],
    code: `constexpr auto members = std::define_static_array(nonstatic_data_members_of(^^Point, ctx));
static_assert(std::is_same_v<decltype(members), const std::span<const std::meta::info>>);
static_assert(members.size() == 2);
static_assert(identifier_of(members[1]) == "y");`,
    trap: 'define_static_array, define_static_string and define_static_object are in namespace std, not std::meta.',
  },
  {
    id: 'define-static-string', area: 'values', title: 'Carry a text out',
    can: 'Turn a std::string built at compile time into a const char* that exists at run time.',
    needs: ['define-static-array', 'identifier-of'],
    teaches: ['define_static_string'], carries: ['reflect_constant_string', 'define_static_object', 'is_string_literal'],
    code: `consteval const char* shout(std::meta::info r) {
  return std::define_static_string(std::string(identifier_of(r)) + "!");
}
constexpr const char* text = shout(^^Point);
static_assert(std::string_view(text) == "Point!");
static_assert(std::is_string_literal("Point!"));
static_assert(!std::is_string_literal(text));   // looks like one, but is not one`,
  },

  // ------------------------------------------------------------------- line
  {
    id: 'template-for', area: 'line', title: 'template for', since: 'C++26',
    can: 'Write a loop whose body is compiled once per element, so that each element may have its own type.',
    needs: ['consteval-fn'],
    code: `constexpr double mixed() {
  double sum = 0;
  template for (auto x : std::tuple{1, 2.5}) sum += x;   // x is an int, then a double
  return sum;
}
static_assert(mixed() == 3.5);
constexpr int listed() {
  int sum = 0;
  template for (constexpr int n : {1, 2, 3}) sum += n;
  return sum;
}
static_assert(listed() == 6);`,
  },
  {
    id: 'loop-members', area: 'line', title: 'For every data member',
    can: 'Loop over the data members of a class with template for, and splice each member into an object.',
    needs: ['template-for', 'define-static-array', 'splice-member'],
    code: `constexpr int sum(const Point& p) {
  int s = 0;
  template for (constexpr std::meta::info m :
                std::define_static_array(nonstatic_data_members_of(^^Point, ctx)))
    s += p.[:m:];
  return s;
}
static_assert(sum(Point{3, 4}) == 7);`,
    trap: 'The loop variable must be constexpr to be spliced, and the list must come through define_static_array.',
  },
  {
    id: 'loop-any-type', area: 'line', title: 'For every data member of any type',
    can: 'Write the member loop as a template, with ^^T for the class.',
    needs: ['loop-members'],
    code: `template <class T> constexpr bool all_positive(const T& object) {
  template for (constexpr std::meta::info m :
                std::define_static_array(nonstatic_data_members_of(^^T, ctx)))
    if (!(object.[:m:] > 0)) return false;
  return true;
}
static_assert(all_positive(Point{3, 4}));
static_assert(!all_positive(Point{3, -4}));`,
  },
  {
    id: 'enum-to-name', area: 'line', title: 'Enumerator to name',
    can: 'Turn the value of an enum into the name of its enumerator.',
    needs: ['template-for', 'define-static-array', 'enumerators-of', 'splice-value'],
    code: `template <class E> constexpr std::string_view name_of(E value) {
  template for (constexpr std::meta::info e : std::define_static_array(enumerators_of(^^E)))
    if (value == [:e:]) return identifier_of(e);
  return "";
}
static_assert(name_of(Color::blue) == "blue");`,
  },
  {
    id: 'name-to-enum', area: 'line', title: 'Name to enumerator',
    can: 'Turn a name into the value of the enumerator with that name.',
    needs: ['enum-to-name'],
    code: `template <class E> constexpr std::optional<E> from_name(std::string_view name) {
  template for (constexpr std::meta::info e : std::define_static_array(enumerators_of(^^E)))
    if (name == identifier_of(e)) return [:e:];
  return std::nullopt;
}
static_assert(from_name<Color>("green") == Color::green);
static_assert(!from_name<Color>("pink"));`,
  },
  {
    id: 'member-by-name', area: 'line', title: 'Find a member by name',
    can: 'Write a consteval function that searches for a member, and splice its result at the place of the call.',
    needs: ['data-members', 'identifier-of', 'splice-member', 'null-info', 'consteval-fn'],
    code: `consteval std::meta::info member_named(std::meta::info type, std::string_view name) {
  for (std::meta::info m : nonstatic_data_members_of(type, ctx))
    if (identifier_of(m) == name) return m;
  return std::meta::info{};
}
constexpr Point p{3, 4};
static_assert(p.[:member_named(^^Point, "y"):] == 4);
static_assert(member_named(^^Point, "z") == std::meta::info{});`,
    trap: 'The search runs in a consteval function; the splice stands outside it, where the result is a constant.',
  },
  {
    id: 'names-table', area: 'line', title: 'A table of names for run time',
    can: 'Build a table of member names that exists in the running program.',
    needs: ['define-static-string', 'data-members'],
    code: `consteval std::span<const char* const> member_names(std::meta::info type) {
  std::vector<const char*> names;
  for (std::meta::info m : nonstatic_data_members_of(type, ctx))
    names.push_back(std::define_static_string(identifier_of(m)));
  return std::define_static_array(names);
}
constexpr auto names = member_names(^^Point);
static_assert(names.size() == 2);
static_assert(std::string_view(names[1]) == "y");`,
  },

  // --------------------------------------------------------------- machines
  {
    id: 'member-functions', area: 'machines', title: 'The member functions somebody wrote',
    can: 'Pick the member functions out of members_of, and leave out constructors, destructors and assignments.',
    needs: ['members-of'],
    teaches: ['is_special_member_function', 'is_constructor'],
    carries: ['is_default_constructor', 'is_copy_constructor', 'is_move_constructor', 'is_destructor', 'is_assignment', 'is_copy_assignment', 'is_move_assignment', 'is_conversion_function', 'is_operator_function', 'is_literal_operator'],
    code: `consteval std::size_t own_functions(std::meta::info type) {
  return std::ranges::count_if(members_of(type, ctx), [](std::meta::info m) {
    return is_function(m) && !is_special_member_function(m);
  });
}
static_assert(own_functions(^^Robot) == 2);   // boost and operator+
consteval std::size_t constructors(std::meta::info type) {
  return std::ranges::count_if(members_of(type, ctx), std::meta::is_constructor);
}
static_assert(constructors(^^Robot) >= 1);`,
  },
  {
    id: 'operators', area: 'machines', title: 'Overloaded operators',
    can: 'Find out which operator an operator function overloads, and how that operator is spelled.',
    needs: ['reflect-member'],
    teaches: ['operator_of', 'symbol_of'], carries: ['u8symbol_of'],
    code: `static_assert(operator_of(^^Robot::operator+) == std::meta::operators::op_plus);
static_assert(symbol_of(std::meta::operators::op_plus) == "+");
static_assert(is_operator_function(^^Robot::operator+));`,
  },
  {
    id: 'is-const', area: 'machines', title: 'is_const asks three kinds of things',
    can: 'Use is_const on a type, on a variable and on a member function.',
    needs: ['reflect-member', 'kinds-basic'],
    teaches: ['is_const'], carries: ['is_volatile', 'is_lvalue_reference_qualified', 'is_rvalue_reference_qualified'],
    code: `static_assert(is_const(^^const int));       // a type
static_assert(is_const(^^limit));           // a variable
static_assert(is_const(^^Robot::boost));    // a member function
static_assert(!is_const(^^total));`,
  },
  {
    id: 'virtual', area: 'machines', title: 'Virtual, override, final',
    can: 'Test whether a member function is virtual, pure virtual or an override, and whether a class is final.',
    needs: ['reflect-member'],
    teaches: ['is_virtual'], carries: ['is_pure_virtual', 'is_override', 'is_final'],
    code: `struct Shape { virtual double area() const = 0; virtual ~Shape() = default; };
struct Square final : Shape { double area() const override { return 1; } };
static_assert(is_virtual(^^Shape::area) && is_pure_virtual(^^Shape::area));
static_assert(is_virtual(^^Square::area) && is_override(^^Square::area));
static_assert(is_final(^^Square));`,
  },
  {
    id: 'how-declared', area: 'machines', title: 'Written, defaulted or deleted',
    can: 'Test whether a function has a body somebody wrote, is defaulted, deleted, explicit or noexcept.',
    needs: ['member-functions'],
    teaches: ['is_user_provided'], carries: ['is_deleted', 'is_defaulted', 'is_user_declared', 'is_explicit', 'is_noexcept'],
    code: `struct Gadget {
  Gadget() = default;
  explicit Gadget(int) {}
  Gadget(const Gadget&) = delete;
  void run() noexcept;
};
consteval std::meta::info constructor_that(bool (*test)(std::meta::info)) {
  for (std::meta::info m : members_of(^^Gadget, ctx))
    if (is_constructor(m) && test(m)) return m;
  return std::meta::info{};
}
static_assert(is_defaulted(constructor_that(std::meta::is_default_constructor)));
static_assert(!is_user_provided(constructor_that(std::meta::is_default_constructor)));
static_assert(is_deleted(constructor_that(std::meta::is_copy_constructor)));
static_assert(is_explicit(constructor_that(std::meta::is_user_provided)));
static_assert(is_noexcept(^^Gadget::run));`,
  },

  // ---------------------------------------------------------------- measure
  {
    id: 'storage-linkage', area: 'measure', title: 'Lifetime and linkage',
    can: 'Test how long a variable lives and from where its name can be seen.',
    needs: ['kinds-basic'],
    teaches: ['has_static_storage_duration'],
    carries: ['has_thread_storage_duration', 'has_automatic_storage_duration', 'has_linkage', 'has_internal_linkage', 'has_module_linkage', 'has_external_linkage', 'has_c_language_linkage'],
    code: `static int hidden;
thread_local int per_thread;
static_assert(has_static_storage_duration(^^total));
static_assert(has_thread_storage_duration(^^per_thread));
static_assert(has_external_linkage(^^total) && has_linkage(^^total));
static_assert(has_internal_linkage(^^hidden));`,
  },
  {
    id: 'size-of', area: 'measure', title: 'Sizes',
    can: 'Measure the size and alignment of a type or a data member, and the width of a bit-field.',
    needs: ['reflect-member'],
    teaches: ['size_of'], carries: ['alignment_of', 'bit_size_of'],
    code: `static_assert(size_of(^^Point) == sizeof(Point));
static_assert(size_of(^^Point::x) == sizeof(int));     // a member, without an object
static_assert(alignment_of(^^Point) == alignof(Point));
static_assert(bit_size_of(^^Flags::on) == 1);`,
  },
  {
    id: 'offset-of', area: 'measure', title: 'Positions',
    can: 'Find where a data member starts inside its class, in bytes and bits.',
    needs: ['size-of'],
    teaches: ['offset_of', 'total_bits'],
    code: `static_assert(offset_of(^^Point::x).bytes == 0);
static_assert(offset_of(^^Point::y).bytes == sizeof(int));
static_assert(offset_of(^^Point::y).bits == 0);
static_assert(offset_of(^^Point::y).total_bits() == 8 * sizeof(int));`,
  },

  // ------------------------------------------------------------------ build
  {
    id: 'substitute', area: 'build', title: 'substitute',
    can: 'Fill a template with arguments that are only known as reflections.',
    needs: ['template-parts', 'splice-type'],
    teaches: ['substitute', 'can_substitute'],
    code: `static_assert(substitute(^^Box, {^^int}) == ^^Box<int>);
typename [:substitute(^^std::tuple, {^^int, ^^char}):] made{1, 'a'};
static_assert(can_substitute(^^Box, {^^int}));
static_assert(!can_substitute(^^Box, {^^int, ^^int}));`,
  },
  {
    id: 'members-to-tuple', area: 'build', title: 'From members to a tuple type',
    can: 'Collect the types of the data members and build a std::tuple type from them.',
    needs: ['substitute', 'data-members', 'type-of'],
    code: `consteval std::meta::info tuple_of_members(std::meta::info type) {
  std::vector<std::meta::info> types;
  for (std::meta::info m : nonstatic_data_members_of(type, ctx)) types.push_back(type_of(m));
  return substitute(^^std::tuple, types);
}
static_assert(tuple_of_members(^^Point) == ^^std::tuple<int, int>);
typename [:tuple_of_members(^^Point):] as_tuple{3, 4};`,
  },
  {
    id: 'designated-init', area: 'modern', title: 'Designated initializers', since: 'C++20',
    can: 'Initialize chosen members of an aggregate by name and leave the others at their defaults.',
    needs: [],
    code: `struct Options { int width = 0; bool bold = false; };
constexpr Options o{.bold = true};
static_assert(o.width == 0 && o.bold);`,
  },
  {
    id: 'data-member-spec', area: 'build', title: 'Describe a data member',
    can: 'Write the description of a data member that does not exist yet: its type and its name.',
    needs: ['designated-init', 'reflect-type'],
    teaches: ['data_member_spec'], carries: ['is_data_member_spec'],
    code: `constexpr std::meta::info slip = data_member_spec(^^int, {.name = "width"});
static_assert(is_data_member_spec(slip));
static_assert(!is_nonstatic_data_member(slip));   // a description, not a member`,
  },
  {
    id: 'consteval-block', area: 'modern', title: 'consteval blocks', since: 'C++26',
    can: 'Run statements at compile time at a chosen place in a file or a class.',
    needs: ['consteval-fn'],
    code: `consteval {
  int sum = 0;
  for (int n : {1, 2, 3}) sum += n;
  if (sum != 6) throw "the compiler cannot add";
}`,
  },
  {
    id: 'define-aggregate', area: 'build', title: 'Build a class',
    can: 'Complete a declared class from member descriptions inside a consteval block.',
    needs: ['data-member-spec', 'consteval-block'],
    teaches: ['define_aggregate'],
    code: `struct Size;
consteval {
  define_aggregate(^^Size, {
    data_member_spec(^^int, {.name = "width"}),
    data_member_spec(^^int, {.name = "height"}),
  });
}
constexpr Size s{3, 4};
static_assert(s.height == 4);
static_assert(nonstatic_data_members_of(^^Size, ctx).size() == 2);`,
  },
  {
    id: 'annotations', area: 'build', title: 'Annotations',
    can: 'Pin a value on a declaration with [[=value]], and read it back.',
    needs: ['extract', 'constexpr-vector'],
    teaches: ['annotations_of'], carries: ['is_annotation'],
    code: `struct Field { [[=3]] int width; int plain; };
static_assert(annotations_of(^^Field::width).size() == 1);
static_assert(annotations_of(^^Field::plain).empty());
static_assert(extract<int>(annotations_of(^^Field::width)[0]) == 3);
static_assert(is_annotation(annotations_of(^^Field::width)[0]));`,
  },
  {
    id: 'annotations-typed', area: 'build', title: 'Annotations of one type',
    can: 'Define a type for a kind of annotation, and find the members that carry it.',
    needs: ['annotations', 'consteval-fn'],
    teaches: ['annotations_of_with_type'],
    code: `struct Hidden {};
struct Scale { int factor; };
struct Sensor { [[=Hidden{}]] int raw; [[=Scale{100}]] double height; };
consteval bool is_hidden(std::meta::info m) { return !annotations_of_with_type(m, ^^Hidden).empty(); }
static_assert(is_hidden(^^Sensor::raw));
static_assert(!is_hidden(^^Sensor::height));
static_assert(extract<Scale>(annotations_of_with_type(^^Sensor::height, ^^Scale)[0]).factor == 100);`,
  },

  // ----------------------------------------------------------------- errors
  {
    id: 'constexpr-exceptions', area: 'modern', title: 'Exceptions at compile time', since: 'C++26',
    can: 'Throw and catch an exception inside a constant evaluation, and say what happens to one that is not caught.',
    needs: ['consteval-fn'],
    code: `consteval int checked_half(int n) {
  if (n % 2 != 0) throw n;
  return n / 2;
}
consteval int half_or_zero(int n) {
  try { return checked_half(n); } catch (int) { return 0; }
}
static_assert(half_or_zero(8) == 4);
static_assert(half_or_zero(7) == 0);`,
    fails: [{ code: `consteval int checked_half(int n) { if (n % 2 != 0) throw n; return n / 2; }\nconstexpr int h = checked_half(7);`, expect: 'uncaught exception', why: 'An exception that leaves the evaluation is a compile error.' }],
  },
  {
    id: 'meta-exception', area: 'errors', title: 'When a tool refuses',
    can: 'Catch std::meta::exception, read which tool refused and why, and avoid the refusal by asking first.',
    needs: ['constexpr-exceptions', 'has-identifier'],
    teaches: ['what', 'from', 'where'], carries: ['u8what'],
    code: `consteval bool refuses() {
  try { (void)identifier_of(^^int); }
  catch (const std::meta::exception& e) {
    return e.from() == ^^std::meta::identifier_of
        && !std::string_view(e.what()).empty()
        && e.where().line() > 0;
  }
  return false;
}
static_assert(refuses());
consteval std::string_view name_or_dash(std::meta::info r) {
  return has_identifier(r) ? identifier_of(r) : "-";
}
static_assert(name_or_dash(^^int) == "-");`,
  },

  // ------------------------------------------------------------------ tiles
  {
    id: 'traits-twins', area: 'tiles', title: 'Every type trait has a twin',
    can: 'Turn std::is_X_v<T> into is_X_type(^^T), and say what the twin is good for.',
    needs: ['consteval-fn', 'type-of', 'data-members'],
    teaches: ['is_integral_type', 'is_pointer_type', 'is_enum_type', 'is_class_type'],
    carries: ['is_void_type', 'is_null_pointer_type', 'is_floating_point_type', 'is_array_type', 'is_lvalue_reference_type', 'is_rvalue_reference_type', 'is_member_object_pointer_type', 'is_member_function_pointer_type', 'is_union_type', 'is_function_type', 'is_reflection_type', 'is_reference_type', 'is_arithmetic_type', 'is_fundamental_type', 'is_object_type', 'is_scalar_type', 'is_compound_type', 'is_member_pointer_type'],
    code: `static_assert(is_pointer_type(^^int*) == std::is_pointer_v<int*>);
static_assert(is_enum_type(^^Color));
static_assert(is_class_type(^^Point));
// What the twin is good for: a type that is only known as a bubble.
consteval bool all_members_integral(std::meta::info type) {
  for (std::meta::info m : nonstatic_data_members_of(type, ctx))
    if (!is_integral_type(type_of(m))) return false;
  return true;
}
static_assert(all_members_integral(^^Point));`,
  },
  {
    id: 'traits-properties', area: 'tiles', title: 'Properties of a type',
    can: 'Use the twins that ask what a type is like, and tell is_const_type from is_const.',
    needs: ['traits-twins', 'is-const'],
    teaches: ['is_const_type', 'is_aggregate_type', 'is_trivially_copyable_type'],
    carries: ['is_volatile_type', 'is_standard_layout_type', 'is_empty_type', 'is_polymorphic_type', 'is_abstract_type', 'is_final_type', 'is_structural_type', 'is_signed_type', 'is_unsigned_type', 'is_bounded_array_type', 'is_unbounded_array_type', 'is_scoped_enum_type', 'is_implicit_lifetime_type', 'has_virtual_destructor', 'has_unique_object_representations'],
    code: `static_assert(is_const_type(^^const int));
static_assert(is_const(^^limit));              // is_const also takes a variable ...
static_assert(is_const_type(type_of(^^limit)));   // ... is_const_type only a type
static_assert(is_aggregate_type(^^Point) && !is_aggregate_type(^^Robot));
static_assert(is_trivially_copyable_type(^^Point));
static_assert(is_scoped_enum_type(^^Color));`,
  },
  {
    id: 'traits-two', area: 'tiles', title: 'Two types',
    can: 'Compare two types with the twins, and tell is_same_type from ==.',
    needs: ['traits-twins', 'kinds-alias'],
    teaches: ['is_same_type', 'is_base_of_type', 'is_convertible_type'],
    carries: ['is_virtual_base_of_type', 'is_nothrow_convertible_type', 'is_layout_compatible_type', 'is_pointer_interconvertible_base_of_type', 'reference_constructs_from_temporary', 'reference_converts_from_temporary', 'type_order'],
    code: `static_assert(^^Coord != ^^int);                  // two different things ...
static_assert(is_same_type(^^Coord, ^^int));      // ... that name the same type
static_assert(is_base_of_type(^^Base, ^^Robot));
static_assert(is_convertible_type(^^int, ^^double));`,
  },
  {
    id: 'traits-counting', area: 'tiles', title: 'Twins that count',
    can: 'Ask for array dimensions and for the number of elements of a tuple or a variant.',
    needs: ['traits-twins'],
    teaches: ['rank', 'extent', 'tuple_size'], carries: ['variant_size'],
    code: `static_assert(rank(^^int[2][3]) == 2);
static_assert(extent(^^int[2][3], 1) == 3);
static_assert(tuple_size(^^std::tuple<int, char>) == 2);
static_assert(variant_size(^^std::variant<int, char, bool>) == 3);`,
    trap: 'These twins keep the name of the trait, without _type at the end.',
  },
  {
    id: 'traits-many-args', area: 'tiles', title: 'Twins with a list of types',
    can: 'Pass the argument types of a constructor or a call as a list of reflections.',
    needs: ['traits-twins'],
    teaches: ['is_constructible_type', 'is_invocable_type'],
    carries: ['is_default_constructible_type', 'is_copy_constructible_type', 'is_move_constructible_type', 'is_assignable_type', 'is_copy_assignable_type', 'is_move_assignable_type', 'is_swappable_with_type', 'is_swappable_type', 'is_destructible_type',
      'is_trivially_constructible_type', 'is_trivially_default_constructible_type', 'is_trivially_copy_constructible_type', 'is_trivially_move_constructible_type', 'is_trivially_assignable_type', 'is_trivially_copy_assignable_type', 'is_trivially_move_assignable_type', 'is_trivially_destructible_type',
      'is_nothrow_constructible_type', 'is_nothrow_default_constructible_type', 'is_nothrow_copy_constructible_type', 'is_nothrow_move_constructible_type', 'is_nothrow_assignable_type', 'is_nothrow_copy_assignable_type', 'is_nothrow_move_assignable_type', 'is_nothrow_swappable_with_type', 'is_nothrow_swappable_type', 'is_nothrow_destructible_type',
      'is_invocable_r_type', 'is_nothrow_invocable_type', 'is_nothrow_invocable_r_type', 'is_applicable_type', 'is_nothrow_applicable_type'],
    code: `static_assert(is_constructible_type(^^Point, {^^int, ^^int}));
static_assert(!is_constructible_type(^^Point, {^^std::string}));
static_assert(is_default_constructible_type(^^Point));
static_assert(is_invocable_type(^^int (*)(int, int), {^^int, ^^int}));`,
  },
  {
    id: 'cutters', area: 'tiles', title: 'Reshape a type',
    can: 'Turn std::remove_const_t<T> into remove_const(^^T), which hands back a bubble, and splice the result.',
    needs: ['traits-twins', 'splice-type'],
    teaches: ['remove_const', 'remove_cvref', 'add_pointer', 'underlying_type'],
    carries: ['add_const', 'add_volatile', 'remove_volatile', 'add_cv', 'remove_cv', 'add_lvalue_reference', 'add_rvalue_reference', 'remove_reference', 'remove_pointer', 'remove_extent', 'remove_all_extents', 'make_signed', 'make_unsigned', 'decay', 'unwrap_reference', 'unwrap_ref_decay'],
    code: `static_assert(remove_const(^^const int) == ^^int);
static_assert(remove_cvref(^^const int&) == ^^int);
static_assert(add_pointer(^^int) == ^^int*);
static_assert(underlying_type(^^Color) == ^^int);
typename [:add_pointer(^^int):] pointer = nullptr;`,
  },
  {
    id: 'cutters-many', area: 'tiles', title: 'Reshaping with several types',
    can: 'Use the cutters that take a list of types or an index.',
    needs: ['cutters', 'traits-many-args'],
    teaches: ['common_type', 'invoke_result', 'tuple_element'],
    carries: ['common_reference', 'apply_result', 'variant_alternative'],
    code: `static_assert(std::meta::common_type({^^int, ^^long}) == ^^long);   // only a list: needs std::meta::
static_assert(invoke_result(^^int (*)(int), {^^int}) == ^^int);
static_assert(tuple_element(1, ^^std::tuple<int, char>) == ^^char);       // the index comes first
static_assert(variant_alternative(0, ^^std::variant<int, char>) == ^^int);`,
    trap: 'tuple_element and variant_alternative take the index first, then the type. A call whose only argument is a braced list needs std::meta:: in front: the list gives the compiler nothing to find the function by.',
  },
];

// The order in which the game offers new skills. Each entry pulls in whatever
// it builds on; skills not reached this way follow in the order of the list
// above. The aim is an early first program, then breadth.
export const PATH = [
  'info-compare', 'identifier-of', 'splice-member', 'data-members', 'enum-to-name', 'loop-any-type',
  'member-by-name', 'names-table', 'name-to-enum',
  'kinds-alias', 'parent-of', 'function-parts', 'access-of-member', 'members-of', 'bases-of',
  'member-functions', 'members-to-tuple', 'define-aggregate', 'annotations-typed', 'meta-exception',
];

// Skills after which the player can do something new and whole.
export const LANDMARKS = {
  'identifier-of': 'The first tool: the name of a thing comes out as text.',
  'splice-member': 'Reach into an object through a reflection.',
  'data-members': 'List the data members of a class.',
  'enum-to-name': 'The first real program: an enumerator gives its own name.',
  'loop-any-type': 'One function that visits every member of any class.',
  'member-by-name': 'Look a member up by its name.',
  'names-table': 'Results that exist in the running program.',
  'members-of': 'See everything a class contains.',
  'members-to-tuple': 'Compute a type from the members of another.',
  'define-aggregate': 'A class that the program wrote.',
  'annotations-typed': 'Mark members, and find them by their marks.',
  'meta-exception': 'Handle a tool that refuses.',
};
