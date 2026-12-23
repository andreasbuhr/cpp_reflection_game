// @ts-check
// SPDX-License-Identifier: GPL-3.0-or-later
// Copyright (C) 2026 Andreas Buhr. Part of The Reflection Workshop; see LICENSE.txt.
// What a message of the compiler means, and what to change. The game gives no
// help with typing, so what it says after a compile that failed is the main
// teacher. A message is kept in the compiler's own words, made shorter where
// it is only long; under it comes one sentence that says what to do, for the
// mistakes that somebody who knows C++17 and learns reflection makes.
//
// game/tools/check-messages.mjs compiles a collection of such mistakes
// (game/tools/mistakes.mjs) and checks what the game says for each.

/**
 * A message with the noise taken out: the long names that the library gives
 * its strings, the "aka" after them, the name of the warning.
 * @param {string} text
 */
export function tidy(text) {
  return text
    .replace(/\s*\[-(?:W[^\]]*|fpermissive)\]$/, '')
    // "for 'template<class _Tp, class _Up> constexpr const bool std::is_same_v<_Tp, _Up>'" is "for 'std::is_same_v'".
    .replace(/'template<[^']*> (?:[^'<]* )?([\w:]+)(?:<[^']*>)?'/g, "'$1'")
    .replace(/ \{aka '[^']*'\}/g, '')
    .replace(/std::__cxx11::basic_string<char>/g, 'std::string')
    .replace(/std::basic_string_view<char>/g, 'std::string_view')
    .replace(/std::__cxx11::/g, 'std::')
    .replace(/'using ([\w:]+) = (?:class|struct) [^']*'/g, "'$1'")
    // In "[with T = Plank; std::string = std::string]": only what the template itself is given.
    .replace(/; std::\w+ = [^;\]]+/g, '');
}

/** @param {string} text */
export function sentence(text) {
  const t = tidy(text);
  return t.charAt(0).toUpperCase() + t.slice(1) + (/[.!?]$/.test(t) ? '' : '.');
}

/**
 * An expression as the compiler prints it in "in 'constexpr' expansion of",
 * nearer to how it was written: out.std::string::back() is out.back().
 * @param {string} expr
 */
export function tidyExpr(expr) {
  return tidy(expr)
    .replace(/(\.|->)(?:[A-Za-z_]\w*(?:<[^()]*?>)?::)+(?=operator|~?[A-Za-z_])/g, '$1')
    .replace(/\.operator\[\]\((.*)\)$/, '[$1]')
    .replace(/\.operator->\(\)$/, '->')
    .replace(/\.operator\*\(\)$/, ' (read with *)')
    .replace(/^std::meta::/, '');
}

/**
 * What the functions of <meta> say when they refuse what they are given, and
 * what that means. The texts are those of the game's compiler; found by
 * handing each function something wrong (2026-12-23).
 * @type {[RegExp, string][]}
 */
const REFUSALS = [
  [/^not a complete class type$/, 'nonstatic_data_members_of, static_data_members_of and bases_of take the reflection of a class. They were given something else: an enum, a type like int, a namespace, or a class that is not complete yet.'],
  [/^neither complete class type nor namespace$/, 'members_of takes the reflection of a class or of a namespace. It was given something else: an enum, a type like int, a function, a member.'],
  [/^reflection does not represent an enumerable enumeration type$/, 'enumerators_of takes the reflection of an enum. It was given something else: a class, a type like int, or one enumerator.'],
  [/^reflection does not represent a function or function type$/, 'parameters_of takes the reflection of a function. It was given something else: a data member, a variable, a type. is_function tells them apart.'],
  [/^reflection does not represent a function or function type with a return type$/, 'return_type_of takes the reflection of a function that returns something. It was given a data member, a variable or a type, or a constructor or destructor. is_function, is_constructor and is_destructor tell them apart.'],
  [/^reflection does not have a type$/, 'type_of asks for the type of a variable, a member, a function, a parameter or an enumerator. It was given something that has no type: a type itself, a namespace or a template.'],
  [/^reflection with has_identifier false$/, 'identifier_of was given something that has no name of its own: a type like int, a constructor, an operator, a specialization like std::vector<int>. has_identifier tells beforehand.'],
  [/^reflection does not represent an entity with parent$/, 'parent_of was given something that stands inside nothing: a type like int, or the global namespace.'],
  [/^reflection does not represent an annotation or a valid argument to a splice-expression$/, 'extract and constant_of read a value. This reflection has none: it is a type, a namespace or a template.'],
  [/^value cannot be extracted$/, 'extract<T> was asked for another type than the value has. For an annotation: T must be the type of that annotation; annotations_of_with_type gives only the ones of one type.'],
  [/^reflection does not represent a complete type or type alias$/, 'The second argument of annotations_of_with_type is the reflection of a type: ^^ in front of the type of the annotation.'],
  [/^reflection does not have template arguments$/, 'template_of and template_arguments_of take the reflection of a specialization, like ^^std::vector<int>. This one is not made from a template. has_template_arguments tells beforehand.'],
  [/^can_substitute returned false$/, 'substitute was given arguments that the template does not take: too many, too few, or a value where it wants a type. can_substitute tells beforehand.'],
  [/^reflect_constant failed$/, 'Something was to be carried out of the compilation that cannot be: for instance a pointer to a text that lives only while the compiler computes. std::define_static_string(...) makes a text that stays.'],
  [/^invalid argument to can_substitute$/, 'substitute was given something that cannot be a template argument: a member, a function, a namespace. An argument is the reflection of a type, of a value or of a template.'],
  [/^reflection does not represent a template$/, 'The first argument of substitute is the reflection of a template, like ^^std::vector, without arguments.'],
  [/^reflection does not represent a type$/, 'A function that asks about a type was given the reflection of something else: a namespace, a variable, a member. type_of leads from a variable or a member to its type.'],
  [/^reflection does not represent a complete enumeration type$/, 'underlying_type takes the reflection of an enum.'],
  [/^reflection (?:un|not )suitable for (\w+)$/, '$1 cannot be asked about this: it was given a namespace, a function or the like.'],
  [/^reflection with incomplete type in (\w+)$/, '$1 needs a type that is complete.'],
  [/^name is not a valid identifier$/, 'The name in data_member_spec must be a name that C++ allows: letters, digits and underscores, not a digit first.'],
  [/^name is a keyword$/, 'The name in data_member_spec is a keyword of C++, like class or int. A member cannot have that name.'],
  [/^current scope does not represent a class nor a member function$/, 'current_class works only inside a class or one of its member functions.'],
  [/^reflection does not represent an operator function or operator function template$/, 'operator_of takes the reflection of an operator function. is_operator_function tells beforehand.'],
  [/^reflection does not represent parameter of current function$/, 'variable_of takes the reflection of a parameter of the function that is running now.'],
  [/^reflection does not represent an object with static storage duration, or a reference to such an object$/, 'object_of takes the reflection of a variable that lives for the whole program: a global or a static one.'],
];

/** Which header a name of the standard library is in, where a project is likely to reach for it. */
const HEADERS = /** @type {Record<string, string>} */ ({
  replace: '<algorithm>', find: '<algorithm>', find_if: '<algorithm>', sort: '<algorithm>', reverse: '<algorithm>', count: '<algorithm>', count_if: '<algorithm>',
  any_of: '<algorithm>', all_of: '<algorithm>', none_of: '<algorithm>', transform: '<algorithm>', copy: '<algorithm>', ranges: '<algorithm> or <ranges>', views: '<ranges>',
  array: '<array>', span: '<span>', tuple: '<tuple>', pair: '<utility>', optional: '<optional>', vector: '<vector>', map: '<map>', set: '<set>',
  to_chars: '<charconv>', from_chars: '<charconv>', accumulate: '<numeric>', format: '<format>', stringstream: '<sstream>', ostringstream: '<sstream>',
  logic_error: '<stdexcept>', runtime_error: '<stdexcept>', invalid_argument: '<stdexcept>', function: '<functional>',
});

const NEEDS_CONSTANT = 'A splice [: :] needs a constant, and';

/**
 * What the header <meta> of this compiler declares in std::meta, to tell a name
 * whose namespace was forgotten from one that is misspelled or does not exist.
 */
const META = new Set((
  'access_context add_const add_cv add_lvalue_reference add_pointer add_rvalue_reference add_volatile alignment_of annotations_of'
  + ' annotations_of_with_type bases_of bit_size_of can_substitute common_reference common_type constant_of current_class current_function current_namespace'
  + ' data_member_options data_member_spec dealias decay define_aggregate display_string_of enumerators_of exception extent extract'
  + ' has_automatic_storage_duration has_c_language_linkage has_default_argument has_default_member_initializer has_external_linkage has_identifier'
  + ' has_inaccessible_bases has_inaccessible_nonstatic_data_members has_inaccessible_subobjects has_internal_linkage has_linkage has_module_linkage'
  + ' has_parent has_static_storage_duration has_template_arguments has_thread_storage_duration has_unique_object_representations has_virtual_destructor'
  + ' identifier_of info invoke_result is_abstract_type is_accessible is_aggregate_type is_alias_template is_annotation is_arithmetic_type is_array_type'
  + ' is_assignable_type is_assignment is_base is_base_of_type is_bit_field is_bounded_array_type is_class_member is_class_template is_class_type'
  + ' is_complete_type is_compound_type is_concept is_const is_const_type is_constructible_type is_constructor is_constructor_template'
  + ' is_conversion_function is_conversion_function_template is_convertible_type is_copy_assignable_type is_copy_assignment is_copy_constructible_type'
  + ' is_copy_constructor is_data_member_spec is_default_constructible_type is_default_constructor is_defaulted is_deleted is_destructible_type'
  + ' is_destructor is_empty_type is_enum_type is_enumerable_type is_enumerator is_explicit is_explicit_object_parameter is_final is_final_type'
  + ' is_floating_point_type is_function is_function_parameter is_function_template is_function_type is_fundamental_type is_implicit_lifetime_type'
  + ' is_integral_type is_invocable_r_type is_invocable_type is_layout_compatible_type is_literal_operator is_literal_operator_template'
  + ' is_lvalue_reference_qualified is_lvalue_reference_type is_member_function_pointer_type is_member_object_pointer_type is_member_pointer_type'
  + ' is_move_assignable_type is_move_assignment is_move_constructible_type is_move_constructor is_mutable_member is_namespace is_namespace_alias'
  + ' is_namespace_member is_noexcept is_nonstatic_data_member is_null_pointer_type is_object is_object_type is_operator_function'
  + ' is_operator_function_template is_override is_pointer_type is_polymorphic_type is_private is_protected is_public is_pure_virtual is_reference_type'
  + ' is_reflection_type is_rvalue_reference_qualified is_rvalue_reference_type is_same_type is_scalar_type is_scoped_enum_type is_signed_type'
  + ' is_special_member_function is_standard_layout_type is_static_member is_string_literal is_structural_type is_structured_binding is_swappable_type'
  + ' is_template is_trivially_copyable_type is_type is_type_alias is_unbounded_array_type is_union_type is_unsigned_type is_user_declared is_user_provided'
  + ' is_value is_vararg_function is_variable is_variable_template is_virtual is_virtual_base_of_type is_void_type is_volatile is_volatile_type make_signed'
  + ' make_unsigned member_offset members_of nonstatic_data_members_of object_of offset_of operator_of operators parameters_of parent_of rank'
  + ' reflect_constant reflect_constant_array reflect_constant_string reflect_function reflect_object remove_all_extents remove_const remove_cv remove_cvref'
  + ' remove_extent remove_pointer remove_reference remove_volatile return_type_of size_of source_location_of static_data_members_of subobjects_of'
  + ' substitute symbol_of template_arguments_of template_of tuple_element tuple_size type_of type_order underlying_type variable_of variant_alternative'
  + ' variant_size'
).split(' ').filter(Boolean));

/** The three tools of <meta> that are in std itself. */
const IN_STD = new Set(['define_static_array', 'define_static_string', 'define_static_object']);

/** Other words that are typed often here and easily mistyped. */
const WORDS = ['string_view', 'static_assert', 'consteval', 'constexpr', 'unchecked', 'unprivileged', 'template', 'typename'];

/** How many letters must be changed, added or left out to make b of a. @param {string} a @param {string} b */
function distance(a, b) {
  let row = Array.from({ length: b.length + 1 }, (_, j) => j);
  for (let i = 1; i <= a.length; i++) {
    const next = [i];
    for (let j = 1; j <= b.length; j++) next[j] = Math.min(row[j] + 1, next[j - 1] + 1, row[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
    row = next;
  }
  return row[b.length];
}

/**
 * The names that were most likely meant: one or two letters away, or the
 * name with something more in front or behind. At most two, '' if there are more.
 * @param {string} name
 */
function nearest(name) {
  if (name.length < 5) return '';
  const all = [...META, ...IN_STD, ...WORDS].filter((n) => n !== name);
  for (const most of [1, 2]) {
    const near = all.filter((n) => distance(name, n) <= most);
    if (near.length) return near.length <= 2 ? near.join(' or ') : '';
  }
  const around = all.filter((n) => n.startsWith(name + '_') || n.endsWith('_' + name) || n.includes('_' + name + '_'));
  return around.length && around.length <= 2 ? around.join(' or ') : '';
}

/**
 * One sentence that says what to change, for a message of the compiler; '' where the game knows none.
 * @param {string} text the message, as the compiler printed it
 * @param {{ code?: string, all?: string, notes?: string[], project?: boolean }} [about]
 *   code: the line of the player's code that the message points at; all: all of the player's code;
 *   notes: the compiler's notes below the message
 * @returns {string}
 */
export function hintFor(text, about = {}) {
  const code = about.code ?? '', notes = about.notes ?? [], all = about.all ?? code;
  // What the compiler guesses ("did you mean 'tm'?") is no part of the message.
  text = text.replace(/\s*\[-(?:W[^\]]*|fpermissive)\]$/, '').replace(/; did you mean '[^']*'\?$/, '');
  /** Whether a name is a variable or a parameter that holds a reflection, or a function that hands one back. @param {string} name */
  const holdsInfo = (name) => new RegExp(`\\binfo\\s+${name}\\b|\\bauto\\s+${name}\\s*(?:=\\s*\\^\\^|:)`).test(all);
  let m;
  // ^^int && x reads as the type int&&: whatever the compiler then says, this is the cause.
  if (/^expected /.test(text) && (m = /\^\^\s*([\w:]+)\s*(&&?)(?!=)/.exec(code)))
    return `After ^^${m[1]} the compiler reads ${m[2]} as a part of the type: ${m[1]}${m[2]}. Put the reflection in parentheses: (^^${m[1]}) ${m[2]} ...`;
  if ((m = /^uncaught exception of type 'std::meta::exception'; 'what\(\)': '(.*)'$/.exec(text))) {
    for (const [re, says] of REFUSALS) if (re.test(m[1])) return m[1].replace(re, says);
    return '';
  }
  if (/is not a constant expression because it refers to a result of 'operator new'/.test(text))
    return 'A std::vector lives only while the compiler computes. It cannot be kept in a constexpr variable, and template for cannot loop over it. std::define_static_array(...) makes of it an array that can do both.';
  if ((m = /^the value of '(.+?)' is not usable in a constant expression$/.exec(tidy(text)))) {
    if (/^__for_range/.test(m[1])) return 'template for is unrolled by the compiler, so what it loops over must be known to the compiler. This is only known when the function runs: loop over it with a plain for.';
    const loop = new RegExp(`\\bfor\\s*\\((?:[^:()]|::)*\\b${m[1].replace(/\W/g, '\\$&')}\\s*:(?!:)`).exec(all);
    if (/\[:/.test(code) || notes.some((n) => /was not declared 'constexpr'/.test(n)) && /splice/.test(notes.join(' '))) {
      if (loop) return `${NEEDS_CONSTANT} '${m[1]}' is an ordinary variable. In a loop each step gets its own constant with: template for (constexpr auto ${m[1]} : ...), over a static array.`;
      return `${NEEDS_CONSTANT} '${m[1]}' is an ordinary variable. Declare it constexpr. A parameter cannot be one: there extract<T>(...) reads the value out of the reflection.`;
    }
    if (loop) return `'${m[1]}' is an ordinary loop variable, and here a constant is needed. template for (constexpr auto ${m[1]} : ...) gives a constant for each step.`;
    return `'${m[1]}' is an ordinary variable, and here a constant is needed: something that the compiler already knows.`;
  }
  if ((m = /^call to consteval function '(?:std::meta::)(\w+)\(.*\)' is not a constant expression$/.exec(text)))
    return `${m[1]} runs only inside the compiler, so what it is given must be known there. A function that hands its own parameter on to it has to be consteval itself.`;
  if (/^'.*' is not a constant expression$/.test(text) && /\[:/.test(code))
    return `${NEEDS_CONSTANT} this is computed from an ordinary variable. To read a value out of a reflection inside a function, there is extract<T>(...).`;
  if (/^expected /.test(text) && (m = /\^\^\s*([\w:]+)\.(\w+)/.exec(code)))
    return `^^ takes a name, and the parts of a name are joined by :: as in ${new RegExp(`\\b(?:namespace|struct|class|union|enum)\\s+(?:class\\s+)?${m[1]}\\b`).test(all) ? `^^${m[1]}::${m[2]}` : '^^Point::x'}. A dot belongs to an object.`;
  if (/^expected .* before '\(' token$/.test(text) && (m = /\^\^\s*([\w:]+)\s*\(/.exec(code)))
    return `^^ takes the name of the function, not a call: ^^${m[1]}`;
  if (/^'\^\^' cannot be applied to this operand$/.test(text))
    return /\^\^\s*[\d"'.-]/.test(code) ? '^^ takes a name, and a value like this has none. The reflection of a value is made by std::meta::reflect_constant(...).'
      : '^^ takes a name: of a type, a variable, a function, a member, a namespace or a template.';
  if (/^expected .*numeric constant$|^expected '\]'/.test(text) && /\[\[\s*[\d"'({-]/.test(code)) return 'Without = this is an attribute. An annotation begins with an equals sign: [[=3]]';
  if ((m = /^expected unqualified-id before '(\[:?)' token$/.exec(text))) {
    if (/\[=/.test(code)) return 'An annotation stands in double brackets: [[=3]]';
    const open = code.split('[:').length, close = code.split(':]').length;
    if (m[1] === '[' && /\[\s*[A-Za-z_]\w*\s*\]/.test(code) || open !== close) return 'A splice opens with [: and closes with :] as in [:r:]';
    if (m[1] === '[:') return 'A declaration begins with a type, and this splice gives none: it is not given the reflection of a type.';
    return '';
  }
  if (/^expected '\{' before/.test(text) && (m = /\[\s*([A-Za-z_]\w*)\s*\]\s*[);,]/.exec(code)))
    return `For the compiler [${m[1]}] begins a lambda. A splice is written with colons: [:${m[1]}:]`;
  if (/^expected unqualified-id before '\{' token$/.test(text) && /^\s*constexpr\s*\{/.test(code)) return 'A block that runs at compile time opens with consteval. constexpr cannot open a block.';
  if (/^expected primary-expression before 'typename'$/.test(text) && /typename\s*\[:/.test(code))
    return 'The splice after typename gives no type: it is not given the reflection of a type.';
  if (/^expected a reflection of an expression$/.test(text)) {
    if ((m = /^but '(.*)' is a namespace$/.exec(notes.map((n) => n.trim()).find((n) => /is a namespace$/.test(n)) ?? ''))) return `This splice gives the namespace ${m[1]}. What is in a namespace is reached with :: as in [: :]::name`;
    if ((m = /^but '(.*)' is a type$/.exec(notes.map((n) => n.trim()).find((n) => /is a type$/.test(n)) ?? ''))) return `This splice gives the type ${m[1]}, where the compiler expects a value. Tell it that a type comes: typename [: :]`;
    if (notes.some((n) => /is a template$/.test(n.trim()))) return 'This splice gives a template, where the compiler expects a value. Tell it that a template comes: template [: :]<...>';
  }
  if ((m = /^'(\w+)' does not name a type$/.exec(text)) && holdsInfo(m[1]))
    return `${m[1]} holds a reflection, and a type is wanted here. A splice gets from the reflection to what it reflects: [:${m[1]}:]`;
  if ((m = /^ISO C\+\+ forbids declaration of '(\w+)' with no type$/.exec(text)) && META.has(m[1])) return `It is in the namespace std::meta: std::meta::${m[1]}`;
  if ((m = /^ISO C\+\+ forbids declaration of '(\w+)' with no type$/.exec(text)) && holdsInfo(m[1]))
    return `${m[1]} gives a reflection, and a type is wanted here. A splice makes the type of it: typename [: ... :]`;
  if ((m = /^'(\w+)' is not a class, namespace, or enumeration$/.exec(text)) && holdsInfo(m[1]))
    return `${m[1]} holds a reflection, so :: cannot follow it. A splice gets to what it reflects: [:${m[1]}:]::`;
  if ((m = /^'(\w+)' cannot be used as a function$/.exec(text)) && holdsInfo(m[1]))
    return `${m[1]} holds a reflection, not the function. Splice it, then call: [:${m[1]}:](...)`;
  if (/^invalid conversion from '[^']*\(\*\)\([^']*\)' to /.test(text)) return 'A function is named here and not called. Add its arguments in parentheses.';
  if (/^initializer of non-'constexpr' variable '.*' uses a consteval-only value$/.test(text))
    return 'A reflection exists only while the compiler works. A variable that holds one must be constexpr, or stand inside a consteval function. const and static are not enough.';
  if (/^consteval-only value outside an immediate function context$/.test(text))
    return 'A reflection exists only while the compiler works. A function that takes one or hands one back must be consteval.';
  if (/^(?:cannot convert 'std::meta::info' to 'bool'|could not convert '\(.* = .*\)' from '.*' to 'bool')/.test(tidy(text)) && /[^=!<>+\-*/]=[^=]/.test(code.replace(/^[^{]*?\b\w+\s*=(?!=)/, '')))
    return 'A single = assigns. To compare, write ==';
  if ((m = /^(?:cannot convert|could not convert '.*' from) '(.*)' to '(?:const )?std::meta::info'/.exec(tidy(text))))
    return 'Nothing becomes a reflection by itself. ^^ in front of a name makes one, std::meta::reflect_constant(...) makes one of a value, and std::meta::info{} is the empty one.';
  if (/^cannot convert '.*' to 'std::source_location::__builtin_ret_type'/.test(text))
    return 'std::source_location::current() tells where it is called itself. Where something was declared is told by source_location_of(...).';
  if (/^(?:cannot convert 'std::meta::info' to |invalid 'static_cast' from type 'std::meta::info' to )/.test(tidy(text)))
    return 'A reflection does not become a value by itself. A splice [: :] does that for a constant; inside a function extract<T>(...) reads the value out.';
  if ((m = /^invalid operands of types '(.*)' and '(.*)' to binary/.exec(tidy(text))) && [m[1], m[2]].some((x) => /^(?:const )?std::meta::info$/.test(x)))
    return 'A reflection is not the thing itself, so it cannot be computed with. A splice gets from the reflection to the thing: [: :]';
  if (/^type\/value mismatch at argument/.test(text)) {
    const got = /^\s*expected a type, got '(.*)'$/.exec(notes.find((n) => /expected a type, got/.test(n)) ?? '')?.[1] ?? '';
    if (/\^\^/.test(got) || /<[^<>]*\^\^[^<>]*>/.test(code)) return 'This template wants a type as its argument, and a reflection is a value. substitute fills a template with reflections: substitute(^^Box, {^^int})';
    if (got && holdsInfo(got)) return `${got} holds a reflection, which is a value, and this template wants a type. ${/is_same/.test(text) ? 'Two reflections are compared with ==' : `A splice makes the type: typename [:${got}:]`}`;
  }
  if (/^no matching function for call to '(?:begin|end)\(/.test(text) && /(^|[^e]\s)\bfor\s*\(/.test(code))
    return 'A plain for needs something that has a begin and an end, with elements of one type. template for goes over this, element by element.';
  if (/^no matching function for call to 'substitute\(std::meta::info, std::meta::info\)'$/.test(text)) return 'substitute takes the arguments as a list, in braces: substitute(^^Box, {^^int})';
  if (/^no matching function for call to 'to_string\(/.test(text)) return 'std::to_string takes numbers only, and this is none.';
  if (/^no matching function for call to 'extract\(/.test(text)) return 'extract must be told the type of the value: extract<int>(...)';
  if (/^no matching function for call to 'std::vector<const char\*>::push_back\(std::string(?:_view)?\)'$/.test(tidy(text)))
    return 'The list holds const char*, and this is no pointer. std::define_static_string(...) makes of a text a const char* that stays.';
  if (/ to 'std::meta::data_member_options'$/.test(text)) return 'The options of data_member_spec are given by name, in braces: {.name = "width"}';
  if (/^first 'define_aggregate' argument is a complete class type reflection$/.test(text))
    return 'define_aggregate completes a class that is only declared. This class has its braces already, so it is complete.';
  if (/^invalid use of non-static data member '(.*)'$/.test(text) && (m = /'(.*)'$/.exec(text)))
    return `A member is named here without an object. To talk about the member itself, take its reflection: ^^${m[1]}`;
  if (/^expected primary-expression before '\.' token$/.test(text) && (m = /\.(\w+)\s*:(?!:)/.exec(code))) return `A member is set by name with = as in: .${m[1]} = ...`;
  if (/^expected primary-expression before '(?:int|double|float|char|bool|long|short|unsigned|signed|void)'$/.test(text))
    return 'A type cannot stand where a value is wanted. ^^ in front of it gives its reflection, and that is a value.';
  if (/^expected primary-expression before '[);,]' token$/.test(text) && /=\s*std::meta::info\s*;/.test(code)) return 'std::meta::info is the type. A value of it needs braces: std::meta::info{}';
  if (/^expected primary-expression before '\^' token$/.test(text)) return 'The reflection operator is two carets: ^^';
  if (/^'\^\^' cannot be applied to a non-type template parameter/.test(text)) return 'This parameter is a reflection already. Use it as it is, without ^^.';
  if (/^there are no arguments to '(\w+)' that depend on a template parameter/.test(text) || /^expected primary-expression before/.test(text) && /\b(\w+_of(_with_type)?|is_\w+|has_\w+|substitute|extract|dealias)\s*(<[^>]*>)?\s*\(/.test(code))
    return 'If a type stands here as an argument: these functions take a reflection. ^^ in front of the type makes one.';
  if (/^expected primary-expression before '[);,]' token$/.test(text) && /\binfo\s+\w+\s*=\s*[^^\s]|==\s*[\w:]+\s*\)/.test(code))
    return 'If a type or a namespace stands here by itself: it cannot stand where a value is wanted. ^^ in front of it gives its reflection.';
  if ((m = /^request for member '(\w+)' in '(.+)', which is of non-class type '(?:const )?std::meta::info'$/.exec(text)))
    return `A reflection has no members. What it knows is asked with functions: identifier_of(${m[2]}), type_of(${m[2]}), ...`;
  if ((m = /^'(\w+)' (?:has not been declared|was not declared in this scope)$/.exec(text))) {
    if (META.has(m[1])) return `It is in the namespace std::meta: std::meta::${m[1]}`;
    if (IN_STD.has(m[1])) return `It is in the namespace std: std::${m[1]}`;
    if (new RegExp(`[{,]\\s*${m[1]}\\s*=(?!=)`).test(code)) return `To set a member by name, a dot goes in front: .${m[1]} = ...`;
    const near = nearest(m[1]);
    if (near) return `Is it ${near}?`;
    return '';
  }
  if ((m = /^no match for 'operator([=!]=)' \(operand types are '(.*)' and '(.*)'\)$/.exec(tidy(text)))) {
    const info = [m[2], m[3]].map((t) => /^(?:const )?std::meta::info$/.test(t));
    if (info[0] !== info[1]) return `One side is a reflection, the other is a value: they cannot be compared. A splice turns the reflection of a constant into its value: [:${/\b([A-Za-z_]\w*)\s*\)?\s*$/.exec(code.split(m[1])[1] ?? '')?.[1] ?? 'r'}:]`.replace(/\[:r:\]$/, '[: :]');
    return '';
  }
  if ((m = /^'.*' has no member named '(\w+)'$/.exec(tidy(text))) && new RegExp(`\\b(?:info|auto)\\s+${m[1]}\\b`).test(about.all ?? ''))
    return `${m[1]} is a variable that holds a reflection, not the name of a member. A splice reaches the member that it reflects: object.[:${m[1]}:]`;
  if ((m = /^too few arguments to function '.*\bstd::meta::(\w+)\(info, access_context\)'$/.exec(text)))
    return `${m[1]} takes a second argument, the access context: it says whose private members may be seen. For everything: std::meta::access_context::unchecked()`;
  if (/^(?:conversion from 'std::string_view' to non-scalar type 'std::string' requested|could not convert '.*' from 'std::string_view' to 'std::string')$/.test(tidy(text)))
    return 'A std::string_view does not become a std::string by itself. Say it: std::string(...)';
  if ((m = /^no match for 'operator\+' \(operand types are '(.*)' and '(.*)'\)$/.exec(tidy(text)))) {
    const [a, b] = [m[1], m[2]].map((t) => t.replace(/^const /, ''));
    const lit = (/** @type {string} */ t) => /^char \[\d+\]$/.test(t) || t === 'char*';
    if (lit(a) && b === 'std::string_view' || a === 'std::string_view' && (lit(b) || b === 'std::string_view')) return 'There is no + for a std::string_view and a literal, or for two of them. Make one side a std::string first: std::string(...) + ...';
    if (a === 'std::string' || b === 'std::string') return `A std::string can be added to a text only. The other side is ${a === 'std::string' ? b : a}: turn it into text first.`;
    return '';
  }
  if (/^invalid operands of types 'const char \[\d+\]' and '(?:const )?char \[\d+\]' to binary 'operator\+'$/.test(text)) return 'Two char arrays cannot be added. Make one side a std::string first: std::string(...) + ...';
  if (/^cannot use constructor or destructor '.*' in a splice expression$/.test(text))
    return 'members_of also gives the constructors and the destructor, also the ones that the compiler writes by itself. Leave them out before the splice: is_constructor, is_destructor, is_special_member_function.';
  if (/cannot be used as a function$/.test(text) && /\[:/.test(code) && about.project)
    return 'Not everything that reaches this splice is a function. Sort out before the call with is_function: in a consteval function that collects the right ones, or with if constexpr.';
  if (/^cannot implicitly reference a class member '.*' through a splice$/.test(text)) return 'A member needs its object in front: object.[:member:]';
  if (/^cannot take the reflection of an overload set$/.test(text)) return '^^ needs one function. This name stands for several, as every constructor does. members_of gives each one on its own.';
  if (/^invalid use of non-static member function/.test(text)) return 'A member function is named here and not called. Are its parentheses missing?';
  if (/flows off the end of the function$/.test(text)) return 'Some way through the function ends without a return.';
  if (/^'constexpr' evaluation depth exceeds maximum/.test(text)) return 'A function calls itself again and again without an end. Does it hand on the very thing that it was given?';
  if (/^template instantiation depth exceeds maximum/.test(text)) return 'A template needs itself again and again without an end.';
  if ((m = /^'(\w+)' is not a member of 'std'$/.exec(text)) && HEADERS[m[1]])
    return `std::${m[1]} is in the header ${HEADERS[m[1]]}, which is not included here.${about.project ? ` You can include it yourself, in the first line of your code: #include ${HEADERS[m[1]].split(' ')[0]}` : ''}`;
  if (/^call to non-'constexpr' function '(?!.*__glibcxx_assert_fail)/.test(text)) return 'This function cannot run inside the compiler: it is not constexpr.';
  return '';
}

/**
 * A check of the standard library that failed while the compiler computed: what it most likely was.
 * @param {string} expr where it happened, as tidyExpr gives it; '' if unknown
 * @param {boolean} [name] whether to say where
 */
export function libraryCheck(expr, name = true) {
  const what = /\[[^\]]*\]$/.test(expr) ? 'an index beyond the end'
    : /\.(?:back|front|pop_back)\(\)$/.test(expr) ? 'back, front or pop_back of something empty'
      : /->$|read with \*\)$|\.value\(\)$/.test(expr) ? 'reading an empty std::optional'
        : /\.(?:remove_prefix|remove_suffix|substr)\(/.test(expr) ? 'cutting off more than there is'
          : 'for instance an index beyond the end, or reading an empty std::optional';
  return `A check inside the standard library failed${expr && name ? ` in ${expr}` : ''}: ${what}.`;
}

/**
 * A message of the compiler, in plainer words where a common one has them.
 * @param {string} text
 * @param {string} [expr] for a check of the library: the expression of the player's that led there
 * @param {boolean} [name] whether to name that expression
 */
export function plain(text, expr = '', name = true) {
  // "did you mean 'tm'?": a guess from the names of the C library. A guess with its namespace is a good one.
  text = text.replace(/; did you mean '(?!std::)[^']*'\?$/, '');
  const thrown = /^uncaught exception of type '([^']*)'(?:; 'what\(\)': '(.*)')?$/.exec(text);
  if (thrown) return thrown[1] === 'std::meta::exception' ? `A tool refused${thrown[2] ? `: ${thrown[2]}` : ''}.` : `An exception of type ${thrown[1]} was not caught${thrown[2] ? `: ${thrown[2]}` : ''}.`;
  const value = /^uncaught exception '(.*)'$/.exec(text);
  if (value) return `An exception was not caught: ${value[1].replace(/^\(const char\*\)/, '')}.`;
  if (/__glibcxx_assert_fail/.test(text)) return libraryCheck(expr, name);
  if (/^'__builtin_expect\(.*\)' is not a constant expression$/.test(text)) return expr && name ? `${expr} is needed as a constant here, and it is none.` : 'Something here is needed as a constant, and it is none.';
  if (/^internal compiler error/.test(text)) return 'The compiler itself stumbled over this code. It is a compiler that is still being built. Try to write it another way.';
  if (/^the value of '__for_range ?' is not usable in a constant expression$/.test(text)) return 'template for cannot loop over this: it is not known before the function runs.';
  if (/^cannot convert '.*' to 'std::source_location::__builtin_ret_type'/.test(text)) return 'std::source_location::current() takes no argument like this.';
  const deep = /^'constexpr' evaluation depth exceeds maximum of \d+/.exec(text);
  if (deep) return 'The compiler gave up: the calls went too deep.';
  return sentence(text);
}

/**
 * Whether a message only follows from another one of the same compile and adds nothing to it.
 * @param {string} text
 */
export function follows(text) {
  return /called in a constant expression$/.test(text)
    || /^call to consteval function '(?!std::meta::).*' is not a constant expression$/.test(text)
    || /^'[\w: ]+' is not a constant expression$/.test(text)
    || /^splice argument must be an expression of type 'std::meta::info'$/.test(tidy(text))
    || /^in argument to unary !$/.test(text)
    || /^modification of '<anonymous>' from outside current evaluation/.test(text)
    || /<expression error>/.test(text)
    || /^declaration does not declare anything/.test(text)
    || /^no match for call to '\(const std::ranges::__\w+\)/.test(text)
    || /^'\w+' was not declared in this scope; did you mean 'std::meta::\w+'\?$/.test(tidy(text));
}

/**
 * Whether a line that the compiler prints below a message, as a point of a list, helps the player.
 * The candidates of an overloaded function do not: there are eighteen for + alone.
 * @param {string} text
 */
export function bulletHelps(text) {
  return !/^\s*(?:there (?:is|are) \d+ candidates?|candidate(?: \d+)?:|template argument deduction\/substitution failed|mismatched types|deduced conflicting types|no known conversion|couldn't deduce template parameter|conversion of argument)/.test(text);
}

/**
 * What a template was being made for, when the compiler says so above its
 * errors: "In instantiation of 'constexpr std::string to_text(const T&) [with
 * T = Wood; std::string = std::__cxx11::basic_string<char>]':" gives "in
 * to_text with T = Wood". Without it a message about the player's own
 * template does not say which type it is about, and reads as if the compiler
 * were wrong (the first report of a "bug of the compiler", 2026-12-23).
 * @param {string} header a line of the compiler that opens a block of messages
 * @returns {string} '' if the line names no template arguments
 */
export function madeIn(header) {
  const m = /: In (?:instantiation|substitution) of '(.*) \[with (.*)\]':$/.exec(header);
  if (!m) return '';
  // Only what the template itself is given: "std::string = ..." tells what a name of the library stands for.
  const given = m[2].split('; ').filter((b) => /^[A-Za-z_]\w* = /.test(b));
  if (!given.length) return '';
  const name = /([A-Za-z_][\w:]*)\s*(?:<[^()]*>)?\(/.exec(m[1])?.[1] ?? /^(?:struct|class|union) ([A-Za-z_][\w:]*)/.exec(m[1])?.[1] ?? '';
  return `${name ? `in ${name} ` : ''}with ${given.join(', ')}`;
}

