// SPDX-License-Identifier: GPL-3.0-or-later
// Copyright (C) 2026 Andreas Buhr. Part of The Reflection Workshop; see LICENSE.txt.
// Operators and syntax. Each entry:
//   [id, title, picture, code, what happens]
// The picture is a row of items:
//   g:<glyph>  a plain thing          b:<glyph>  the thing in a bubble
//   f:<glyph>  a splice frame [: :] holding that bubble
//   s:<a,b,c>  a string of bubbles    shelf:<glyph>  a bubble on a shelf
//   t:<text>   a piece of code        >  becomes      +  together with
// The code lines are compiled by tools/build.mjs into data/examples.cpp.

export const SYNTAX_GROUPS = [
  {
    id: 'reflect', title: 'Making bubbles',
    items: [
      ['reflect', 'The reflection operator ^^', 'g:int:3 g:figure > b:int:3',
        'constexpr std::meta::info r = ^^int;',
        'The figure raises its eyebrows at a thing and blows a bubble around its symbol. The thing itself is not touched.'],
      ['reflect-anything', '^^ works on anything with a name', 'g:crate:Point g:figure > b:crate:Point',
        'constexpr std::meta::info c = ^^shop::Point;',
        'Types, variables, functions, members, enumerators, namespaces, templates and concepts can all go into a bubble.'],
      ['info', 'std::meta::info', 'b:int:3 b:machine:f b:room:ns',
        'constexpr std::meta::info a = ^^int, b = ^^shop::add, n = ^^shop;',
        'Every bubble has the same type, whatever is inside. To find out what is inside, use a tester.'],
      ['null', 'The empty bubble', 'b:nothing',
        'constexpr std::meta::info nothing{};',
        'A bubble made without ^^ is empty: the null reflection. It is equal only to another empty bubble.'],
      ['shelf', 'Keeping a bubble', 'shelf:int:3',
        'constexpr std::meta::info kept = ^^int;',
        'A bubble can be kept on a constexpr shelf. It cannot be put into an ordinary variable: that would carry it out of the workshop.'],
    ],
  },
  {
    id: 'splice', title: 'The splice frame [: :]',
    items: [
      ['splice-type', 'Splicing a type', 'f:int:3 > g:int:3',
        'typename [: ^^int :] spliced_int = 1;',
        'The frame reads the bubble and stamps out what is inside. The bubble is not used up: the same bubble can be spliced again and again.'],
      ['splice-value', 'Splicing a value', 'f:value:7 > g:value:7',
        'constexpr int seven = [: std::meta::reflect_constant(7) :];',
        'A bubble with a value becomes that value.'],
      ['splice-function', 'Splicing a function', 'f:machine:add t:(1,_2) > g:value:3',
        'int three = [: ^^shop::add :](1, 2);',
        'A bubble with a machine becomes the machine, switched on again and ready to be called.'],
      ['splice-variable', 'Splicing a variable', 'f:drawer:total > g:drawer:total',
        'int& same_total = [: ^^shop::total :];',
        'A bubble with a drawer becomes the drawer itself, not a copy of what is in it.'],
      ['splice-template', 'Splicing a template', 't:template f:stencilCrate t:<int> > g:filled',
        'typename [: ^^shop::Box :]<int> box_of_int;\nint two = template [: ^^shop::twice :]<int>(1);',
        'A bubble with a stencil becomes the stencil. The word template (or typename, where a type is expected) tells the compiler that angle brackets follow.'],
      ['splice-member', 'Reaching into an object', 'g:crate:pt t:. f:slot:x > g:slot:x',
        'int px = pt.[: ^^shop::Point::x :];',
        'After a dot or an arrow, the frame picks the slot that the bubble shows.'],
      ['splice-base', 'Reaching a base', 'g:crate:pt t:. f:joint > g:pallet',
        'shop::Base& base = pt.[: bases_of(^^shop::Point, ctx)[0] :];',
        'A bubble with a base class relationship picks the base part of the object.'],
      ['splice-memptr', 'Pointer to member', 't:& f:slot:x > g:memptr',
        'int shop::Point::* to_x = &[: ^^shop::Point::x :];',
        'An ampersand in front of the frame gives a pointer to the member.'],
      ['splice-namespace', 'Splicing a namespace', 'f:room:shop t::: g:drawer:total',
        'int t2 = [: ^^shop :]::total;',
        'A bubble with a cabinet can stand wherever the name of the cabinet could.'],
    ],
  },
  {
    id: 'compare', title: 'Comparing bubbles',
    items: [
      ['equal', 'r1 == r2', 'b:int:3 t:== b:int:3 > g:lampOn',
        'static_assert(^^int == ^^int);',
        'Two bubbles are equal when they hold the same thing.'],
      ['not-equal', 'An alias is not the type', 'b:sticker:Coord t:== b:int:3 > g:lampOff',
        'static_assert(^^shop::Coord != ^^int);\nstatic_assert(dealias(^^shop::Coord) == ^^int);',
        'A bubble with a sticker is not equal to a bubble with the tile under it. Peel the sticker off with dealias first.'],
    ],
  },
  {
    id: 'workshop', title: 'The workshop and its door',
    items: [
      ['consteval-block', 'consteval { }', 't:consteval_{ g:bench t:}',
        'struct Made;\nconsteval {\n  define_aggregate(^^Made, { data_member_spec(^^int, {.name = "x"}) });\n}',
        'A workbench that exists only while compiling. Work done here can change the program, for example by completing a class.'],
      ['door', 'Bubbles burst at the door', 'b:int:3 > g:door > g:burst',
        '// std::meta::info escaped = ^^int;   // error: uses a consteval-only value',
        'A bubble exists only at compile time. It cannot be carried into the running program.'],
      ['door-plaque', 'What may leave', 'g:plaque:"x" > g:door > g:plaque:"x"',
        'constexpr const char* name = std::define_static_string(identifier_of(^^shop::Point::x));',
        'Values may leave: spliced things, extracted values, and anything engraved on a plaque with define_static_string, define_static_array or define_static_object.'],
      ['string', 'A string of bubbles', 's:slot:x,slot:y,bitslot',
        'consteval std::size_t slots() { return nonstatic_data_members_of(^^shop::Point, ctx).size(); }',
        'Tools that find several things hand back a std::vector of bubbles. A vector cannot be kept on a constexpr shelf; engrave it with define_static_array if it must stay.'],
      ['template-for', 'template for', 's:slot:x,slot:y,bitslot > g:stamp:x g:stamp:y g:stamp:f',
        'consteval int count_slots() {\n  int n = 0;\n  template for (constexpr std::meta::info m :\n      std::define_static_array(nonstatic_data_members_of(^^shop::Point, ctx))) { ++n; }\n  return n;\n}\nstatic_assert(count_slots() == 3);',
        'The loop body is stamped out once for every bubble on the string, each copy with its own bubble. Inside one copy the bubble is a constant, so it can be spliced.'],
      ['annotation', 'Annotations [[=value]]', 'g:note:1 + g:crate:Tagged > g:crateNoted',
        'struct [[=1]] Pinned { };\nstatic_assert(extract<int>(annotations_of(^^Pinned)[0]) == 1);',
        'Pins a sticky note with a value on a declaration. annotations_of collects the notes later.'],
      ['red-tag', 'std::meta::exception', 'b:int:3 > g:nametag:? > g:redTag',
        'consteval bool refuses() {\n  try { identifier_of(^^int); return false; }\n  catch (std::meta::exception& e) { return e.from() == ^^std::meta::identifier_of; }\n}\nstatic_assert(refuses());',
        'When a tool cannot do what was asked, it hangs a red tag on the work: a compile-time exception that says which tool refused and where.'],
      ['check', 'static_assert', 'g:lampOn g:lampOff',
        'static_assert(is_type(^^int));',
        'The checker at the end of every puzzle. A green lamp means the claim holds; a red lamp stops the compile and shows the message.'],
    ],
  },
];

// The spelling of every std::meta::operators enumerator, in declaration order.
export const OPERATOR_STAMPS = [
  ['op_new', 'new'], ['op_delete', 'delete'], ['op_array_new', 'new[]'], ['op_array_delete', 'delete[]'], ['op_co_await', 'co_await'],
  ['op_parentheses', '()'], ['op_square_brackets', '[]'], ['op_arrow', '->'], ['op_arrow_star', '->*'], ['op_tilde', '~'],
  ['op_exclamation', '!'], ['op_plus', '+'], ['op_minus', '-'], ['op_star', '*'], ['op_slash', '/'], ['op_percent', '%'],
  ['op_caret', '^'], ['op_ampersand', '&'], ['op_equals', '='], ['op_pipe', '|'], ['op_plus_equals', '+='], ['op_minus_equals', '-='],
  ['op_star_equals', '*='], ['op_slash_equals', '/='], ['op_percent_equals', '%='], ['op_caret_equals', '^='], ['op_ampersand_equals', '&='],
  ['op_pipe_equals', '|='], ['op_equals_equals', '=='], ['op_exclamation_equals', '!='], ['op_less', '<'], ['op_greater', '>'],
  ['op_less_equals', '<='], ['op_greater_equals', '>='], ['op_spaceship', '<=>'], ['op_ampersand_ampersand', '&&'], ['op_pipe_pipe', '||'],
  ['op_less_less', '<<'], ['op_greater_greater', '>>'], ['op_less_less_equals', '<<='], ['op_greater_greater_equals', '>>='],
  ['op_plus_plus', '++'], ['op_minus_minus', '--'], ['op_comma', ','],
];
