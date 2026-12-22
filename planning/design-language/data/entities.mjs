// SPDX-License-Identifier: GPL-3.0-or-later
// Copyright (C) 2026 Andreas Buhr. Part of The Reflection Workshop; see LICENSE.txt.
// Everything that can be inside a bubble. Each entry:
//   [id, name, glyph, expression that makes the bubble, predicate that proves it, what the symbol shows]
// The expression and the predicate are compiled by tools/build.mjs into
// data/examples.cpp, so every claim here can be checked with the compiler.

export const PREAMBLE = `namespace shop {
  struct Base { };
  struct Point : Base {
    int x; int y;
    static int count;
    unsigned flags : 3;
    int : 2;
    Point(); ~Point();
    void move(int dx, int dy);
    Point operator+(const Point&) const;
    explicit operator bool() const;
  };
  enum Color { red, green };
  enum class Mode { on, off };
  union Either { int i; float f; };
  using Coord = int;
  int total;
  int add(int a, int b = 2);
  template<class T> struct Box { T v; };
  template<class T> T twice(T t) { return t; }
  template<class T> constexpr T zero = T();
  template<class T> using Ptr = T*;
  template<class T> concept Small = sizeof(T) < 8;
  long double operator""_kg(long double);
  struct [[=1]] Tagged { };
  int pair[2];
  auto [first, second] = pair;
  constexpr auto lam = [] { };
}
namespace alias = shop;
constexpr auto ctx = std::meta::access_context::unchecked();
consteval std::meta::info unnamed_bit_field() {
  for (std::meta::info m : members_of(^^shop::Point, ctx))
    if (is_bit_field(m) && !has_identifier(m)) return m;
  return std::meta::info{};
}
consteval std::meta::info constructor() {
  for (std::meta::info m : members_of(^^shop::Point, ctx))
    if (is_constructor(m) && is_user_provided(m)) return m;
  return std::meta::info{};
}
consteval bool is_null(std::meta::info r) { return r == std::meta::info{}; }
`;

export const ENTITY_GROUPS = [
  {
    id: 'fundamental', title: 'Fundamental types', blurb: 'Plain factory-made tiles. A mark on the tile says which type it is: pips for whole numbers (more pips, wider type; hollow pips, unsigned), waves for floating point, a letter for characters.',
    items: [
      ['void', 'void', 'void', '^^void', 'is_void_type', 'A hollow tile: there is nothing there.'],
      ['bool', 'bool', 'bool', '^^bool', 'is_integral_type', 'Half dark, half light: one of two.'],
      ['char', 'char', 'char:a', '^^char', 'is_integral_type', 'A letter.'],
      ['wchar_t', 'wchar_t', 'char:a|w', '^^wchar_t', 'is_integral_type', 'A letter marked w.'],
      ['char8_t', 'char8_t', 'char:a|8', '^^char8_t', 'is_integral_type', 'A letter marked 8.'],
      ['char16_t', 'char16_t', 'char:a|16', '^^char16_t', 'is_integral_type', 'A letter marked 16.'],
      ['char32_t', 'char32_t', 'char:a|32', '^^char32_t', 'is_integral_type', 'A letter marked 32.'],
      ['signed-char', 'signed char', 'int:1', '^^signed char', 'is_signed_type', 'One filled pip.'],
      ['unsigned-char', 'unsigned char', 'uint:1', '^^unsigned char', 'is_unsigned_type', 'One hollow pip.'],
      ['short', 'short', 'int:2', '^^short', 'is_signed_type', 'Two filled pips.'],
      ['unsigned-short', 'unsigned short', 'uint:2', '^^unsigned short', 'is_unsigned_type', 'Two hollow pips.'],
      ['int', 'int', 'int:3', '^^int', 'is_signed_type', 'Three filled pips. The tile every player meets first.'],
      ['unsigned', 'unsigned', 'uint:3', '^^unsigned', 'is_unsigned_type', 'Three hollow pips.'],
      ['long', 'long', 'int:4', '^^long', 'is_signed_type', 'Four filled pips.'],
      ['unsigned-long', 'unsigned long', 'uint:4', '^^unsigned long', 'is_unsigned_type', 'Four hollow pips.'],
      ['long-long', 'long long', 'int:5', '^^long long', 'is_signed_type', 'Five filled pips.'],
      ['unsigned-long-long', 'unsigned long long', 'uint:5', '^^unsigned long long', 'is_unsigned_type', 'Five hollow pips.'],
      ['float', 'float', 'float:1', '^^float', 'is_floating_point_type', 'One wave.'],
      ['double', 'double', 'float:2', '^^double', 'is_floating_point_type', 'Two waves.'],
      ['long-double', 'long double', 'float:3', '^^long double', 'is_floating_point_type', 'Three waves.'],
      ['nullptr_t', 'std::nullptr_t', 'nullp', '^^decltype(nullptr)', 'is_null_pointer_type', 'An arrow into the ground: points at nothing.'],
      ['info', 'std::meta::info', 'info', '^^std::meta::info', 'is_reflection_type', 'A round tile: the type of every bubble. Yes, it can be inside a bubble itself.'],
    ],
  },
  {
    id: 'compound', title: 'Types built from other types', blurb: 'A mark added to a tile, or a container made for tiles.',
    items: [
      ['const', 'const T', 'pin', '^^const int', 'is_const_type', 'A nail through the tile: it cannot be changed.'],
      ['volatile', 'volatile T', 'steam', '^^volatile int', 'is_volatile_type', 'Steam: it may change by itself.'],
      ['const-volatile', 'const volatile T', 'cv', '^^const volatile int', 'is_const_type', 'Nail and steam.'],
      ['pointer', 'T*', 'ptr', '^^int*', 'is_pointer_type', 'A signpost pointing at a tile somewhere else.'],
      ['lvalue-reference', 'T&', 'lref', '^^int&', 'is_lvalue_reference_type', 'A ribbon tied to a tile: a second handle on the same thing.'],
      ['rvalue-reference', 'T&&', 'rref', '^^int&&', 'is_rvalue_reference_type', 'A ribbon tied to a tile that is on its way out.'],
      ['array', 'T[N]', 'trayN', '^^int[3]', 'is_bounded_array_type', 'A tray of equal tiles with its length written on it.'],
      ['array-unbounded', 'T[]', 'trayOpen', '^^int[]', 'is_unbounded_array_type', 'A tray with a torn end: length not known.'],
      ['function-type', 'R(A, B)', 'blueprint', '^^int(int, int)', 'is_function_type', 'A blueprint of a machine: the shape without the machine.'],
      ['member-pointer', 'T C::*', 'memptr', '^^int shop::Point::*', 'is_member_object_pointer_type', 'An arrow to one slot of a crate.'],
      ['member-function-pointer', 'R (C::*)(A)', 'memfn', '^^void (shop::Point::*)(int, int)', 'is_member_function_pointer_type', 'An arrow to a machine mounted in a crate.'],
      ['class', 'class / struct', 'crate:Point', '^^shop::Point', 'is_class_type', 'A wooden crate with its name on the lid and slots inside.'],
      ['union', 'union', 'union', '^^shop::Either', 'is_union_type', 'A crate with a single slot that several labels share.'],
      ['enum', 'enum', 'dial', '^^shop::Color', 'is_enum_type', 'A selector dial with one position per enumerator.'],
      ['enum-class', 'enum class', 'dialBox', '^^shop::Mode', 'is_scoped_enum_type', 'A dial in its own housing: the positions stay inside.'],
      ['closure', 'closure type (lambda)', 'closure', '^^decltype(shop::lam)', 'is_class_type', 'A machine wrapped in paper with no name plate.'],
      ['type-alias', 'type alias', 'sticker:Coord', '^^shop::Coord', 'is_type_alias', 'A sticker with another name on a tile. The bubble holds the sticker, not the tile: use dealias to peel it off.'],
      ['specialization', 'template specialization', 'filled', '^^shop::Box<int>', 'has_template_arguments', 'A stencil with its holes filled in. It is also a crate (a type).'],
    ],
  },
  {
    id: 'named', title: 'Variables, members and functions', blurb: 'Things that hold values and things that do work.',
    items: [
      ['variable', 'variable', 'drawer:total', '^^shop::total', 'is_variable', 'A drawer with a name plate.'],
      ['static-member', 'static data member', 'sideDrawer', '^^shop::Point::count', 'is_static_member', 'A drawer fixed to the outside of the crate: one for all.'],
      ['data-member', 'non-static data member', 'slot:x', '^^shop::Point::x', 'is_nonstatic_data_member', 'One labelled slot inside a crate.'],
      ['bit-field', 'bit-field', 'bitslot', '^^shop::Point::flags', 'is_bit_field', 'A narrow slot with its width in bits.'],
      ['unnamed-bit-field', 'unnamed bit-field', 'slotAnon', 'unnamed_bit_field()', 'is_bit_field', 'A narrow slot with no label. Cannot be named with ^^; it turns up in members_of.'],
      ['structured-binding', 'structured binding', 'binding', '^^shop::first', 'is_structured_binding', 'A name tag tied to one part of something.'],
      ['function', 'function', 'machine:add', '^^shop::add', 'is_function', 'A machine: hoppers on top for the parameters, a chute for the result, the name on a plate. In a bubble it is switched off.'],
      ['member-function', 'member function', 'memberFn', '^^shop::Point::move', 'is_class_member', 'A machine mounted inside a crate.'],
      ['constructor', 'constructor', 'hammer', 'constructor()', 'is_constructor', 'A hammer: builds the crate. Cannot be named with ^^; it turns up in members_of.'],
      ['destructor', 'destructor', 'bin', '^^shop::Point::~Point', 'is_destructor', 'A bin: takes the crate apart.'],
      ['operator-function', 'operator function', 'machineOp:+', '^^shop::Point::operator+', 'is_operator_function', 'A machine whose name plate is an operator.'],
      ['conversion-function', 'conversion function', 'machineConv', '^^shop::Point::operator bool', 'is_conversion_function', 'A machine that turns the crate into another tile.'],
      ['literal-operator', 'literal operator', 'machineLit', '^^shop::operator""_kg', 'is_literal_operator', 'A machine named after a literal suffix.'],
      ['parameter', 'function parameter', 'hopper', 'parameters_of(^^shop::add)[0]', 'is_function_parameter', 'One hopper of a machine.'],
      ['enumerator', 'enumerator', 'enumr', '^^shop::red', 'is_enumerator', 'One position on a dial.'],
    ],
  },
  {
    id: 'places', title: 'Namespaces', blurb: 'Places where things are kept.',
    items: [
      ['namespace', 'namespace', 'room:shop', '^^shop', 'is_namespace', 'A cabinet with a sign.'],
      ['global-namespace', 'the global namespace', 'workshop', '^^::', 'is_namespace', 'The whole workshop.'],
      ['namespace-alias', 'namespace alias', 'roomSign', '^^alias', 'is_namespace_alias', 'A second sign on the same cabinet.'],
    ],
  },
  {
    id: 'templates', title: 'Templates and concepts', blurb: 'Stencils: yellow card with holes. The cut-out shows what the stencil makes.',
    items: [
      ['class-template', 'class template', 'stencilCrate', '^^shop::Box', 'is_class_template', 'A stencil that cuts crates.'],
      ['function-template', 'function template', 'stencilMachine', '^^shop::twice', 'is_function_template', 'A stencil that cuts machines.'],
      ['variable-template', 'variable template', 'stencilDrawer', '^^shop::zero', 'is_variable_template', 'A stencil that cuts drawers.'],
      ['alias-template', 'alias template', 'stencilSticker', '^^shop::Ptr', 'is_alias_template', 'A stencil that cuts stickers.'],
      ['concept', 'concept', 'gauge', '^^shop::Small', 'is_concept', 'A go/no-go gauge: a tile fits or it does not.'],
    ],
  },
  {
    id: 'unnamed', title: 'Things without a name', blurb: 'These cannot be written after ^^. They come out of tools.',
    items: [
      ['value', 'value', 'value:42', 'std::meta::reflect_constant(42)', 'is_value', 'A white tile with the value written on it.'],
      ['object', 'object', 'drawerObj', 'std::meta::reflect_object(shop::total)', 'is_object', 'A drawer with something in it: the storage itself, not its name.'],
      ['base', 'direct base class relationship', 'joint', 'bases_of(^^shop::Point, ctx)[0]', 'is_base', 'The bracket that joins a crate to the pallet it stands on. Not the base class itself: use type_of for that.'],
      ['data-member-spec', 'data member description', 'slip', 'data_member_spec(^^int, {.name = "x"})', 'is_data_member_spec', 'An order slip for a slot that does not exist yet.'],
      ['annotation', 'annotation', 'note:1', 'annotations_of(^^shop::Tagged)[0]', 'is_annotation', 'A sticky note pinned on something, with a value written on it.'],
      ['null', 'null reflection', 'nothing', 'std::meta::info{}', 'is_null', 'An empty bubble.'],
    ],
  },
];
