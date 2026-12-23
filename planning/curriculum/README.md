# Curriculum

Status: first draft, for review. This is milestone 1 of the
[milestones](../milestones.md).

The curriculum says what the game teaches and in which order. The full list,
with an example for every skill, is in [skills.md](skills.md).

## In numbers

| | |
|---|---|
| Skills | 76 |
| Corners of the workshop | 14 |
| Tool cards covered | all 252 |
| Cards asked for by name at the counter | 90 |
| Cards collected | 162 |
| Days until every skill was met, at two a day | 38 |
| Day of the first real program | 8 |

## Who it is for

A professional C++ developer who is fluent in C++17. Templates, `constexpr`,
type traits, structured bindings, `std::string_view` and fold expressions are
assumed and never explained.

Reflection code leans on features newer than C++17. Seven skills teach those,
each at the point where it is first needed. They form their own corner, the
new wing.

| Skill | From |
|---|---|
| `consteval` functions | C++20 |
| `std::vector` at compile time | C++20 |
| A reflection as a template argument | C++20 |
| Ranges over a list of bubbles | C++20 and C++23 |
| Designated initializers | C++20 |
| `consteval` blocks | C++26 |
| Exceptions at compile time | C++26 |

`template for` (C++26) is taught at the conveyor belt, where it is used.

## What a skill is

A skill is one thing the player can do afterwards, small enough to be asked
at the counter. Each skill has:

- one sentence that says what the player can do;
- the skills it builds on;
- an example that the compiler accepts;
- where it helps, a piece of code that the compiler rejects, and what the
  player learns from the message;
- where there is one, the trap: the thing that goes wrong easily.

There are four sorts of skills.

| Sort | Count | Example |
|---|---|---|
| The language: `^^`, the splice, where reflections may live | 14 | A splice needs a constant |
| A tool or a family of tools | 47 | `identifier_of`; "every type trait has a twin" |
| A pattern: several tools working together | 7 | Enumerator to name |
| A newer language feature (see above, with `template for`) | 8 | `consteval` functions |

## Cards asked by name, cards collected

Every one of the 252 functions belongs to exactly one skill, in one of two
ways.

- **Asked by name (90).** The skill is about this function. Orders at the
  counter ask for it.
- **Collected (162).** The function follows an idea that the skill teaches.
  Its card is earned by using it once and takes the tier of the skill.

The rule for deciding: a function is asked by name if a developer writing
reflection code reaches for it often, or if it behaves in a way one would not
guess. It is collected if its name and behaviour follow from a sibling.

The largest families:

| Skill | Cards collected | The idea |
|---|---|---|
| Twins with a list of types | 32 | `is_constructible_type(^^T, {^^A, ^^B})` and its variations |
| Every type trait has a twin | 18 | `std::is_X_v<T>` becomes `is_X_type(^^T)` |
| Reshape a type | 16 | `std::remove_const_t<T>` becomes `remove_const(^^T)` |
| Properties of a type | 15 | the same twin rule, for properties |
| The member functions somebody wrote | 10 | `is_constructor` and its relatives |

## The order

The game proposes the next skill. The order does not go corner by corner. It
aims at an early first program, then at breadth.

| Day | After skill | The player can |
|---|---|---|
| 3 | 5 | get the name of a thing as text |
| 4 | 8 | reach into an object through a reflection |
| 6 | 12 | list the data members of a class |
| 8 | 16 | turn an enumerator into its name: the first real program |
| 9 | 18 | write one function that visits every member of any class |
| 11 | 22 | build results that exist in the running program |
| 16 | 32 | see everything a class contains |
| 21 | 42 | build a class from descriptions |
| 24 | 48 | mark members with annotations and find them |
| 26 | 51 | handle a tool that refuses |
| 38 | 76 | everything, the twins of the type traits last |

The first sixteen skills cross seven corners. That is why the first slice in
the milestones is now "the first 16 skills" and not "one corner".

## The corners

The tool wall of the design language has 16 groups. The workshop has 14
corners, because a corner is a subject to learn, and some subjects have no
tools while others span several groups.

| Corner | Skills | What is learned there |
|---|---|---|
| The bubble bench | 8 | `^^` and what it gives back |
| The splice frame | 6 | `[: :]` in all its forms |
| The new wing | 7 | language features newer than C++17 |
| Name tags | 4 | reading names |
| Sorting trays | 3 | what kind of thing is in a bubble |
| Pathfinders | 5 | from one bubble to a related one |
| Crate openers and key ring | 9 | members, bases, enumerators, access |
| Bubble wands and pins | 5 | values in bubbles; carrying results out |
| The conveyor belt | 7 | the loop over members, and the patterns built on it |
| Machine inspectors | 5 | how a function was declared |
| Floor plan and measuring tools | 3 | lifetime, linkage, sizes, positions |
| Stencils and presses | 6 | making specializations, classes, annotations |
| Red tags | 1 | when a tool refuses |
| Tile testers and cutters | 7 | the type traits as functions on bubbles |

## What the compiler taught

Things found while compiling the examples. Each is part of a skill now.

- **`typename` before a splice.** `std::vector<[:r:]>` and `sizeof([:r:])` are
  rejected: there a splice is read as an expression. `std::vector<typename
  [:r:]>` works. In a plain declaration, `[:r:] x = 1;`, nothing is needed.
- **A braced list finds no function.** `common_type({^^int, ^^long})` is not
  found, because a braced list gives the compiler nothing to search by.
  `std::meta::common_type(...)` works. Every other example is found without
  the prefix.
- **A template specialization has no identifier.** `has_identifier(^^Box<int>)`
  is false; `identifier_of` refuses.
- **A text carried out is not a string literal.** `std::is_string_literal`
  is false for the result of `std::define_static_string`.
- **A base is not a class.** `bases_of` gives relationships; `type_of` leads
  to the class.
- **`^^Coord == ^^int` is false** for an alias `Coord` of `int`, while
  `is_same_type(^^Coord, ^^int)` is true.

Not used, because the compiler does not accept it outside templates:
structured bindings that introduce a pack.

## What this means for the other milestones

- **Pace.** 76 skills at two a day are 38 days. The estimate in the gameplay
  note was 30 to 40.
- **Small programs.** About ten skills are programs of five to ten lines, for
  example "Enumerator to name". Written from nothing they take longer than a
  minute. At the counter they can only be asked as "fill the gap" or "fix".
  Writing them whole belongs to the commissions.
- **Failing code is material.** Thirteen snippets must fail, each with a
  known message. They are ready-made orders of the form "fix".

## Open questions

1. **Skipping what is known.** Many players will know `consteval` or
   designated initializers. Should a skill be earned at once by solving its
   first order without the lesson?
2. **Is the order right?** It was chosen by reasoning, not by watching anyone
   learn. The first week matters most.
3. **Is 76 the right size?** Some skills are small (the empty bubble), some
   are large (written, defaulted or deleted). Play will show which to split
   or merge.
4. **What is missing.** Not a skill yet: why a `constexpr` function template
   may call the `consteval` tools (immediate escalation, C++23), friends and
   `access_context::via`, and reflecting function parameters from inside the
   function.
5. **The one-line descriptions** of the collected cards come from the design
   language and were not checked against the wording of the standard.

## How this was checked

- **Coverage.** `tools/build.mjs` fails unless every skill's prerequisites
  come before it and every one of the 252 cards belongs to exactly one skill.
- **Examples.** All 76 examples compile, with GCC trunk (17.0.0, commit
  `3761f9ad`) built as WebAssembly.
- **Failing snippets.** All 13 fail, each with the expected message.
- **Not checked:** whether a person learns well in this order, and how long
  an order for each skill takes to type.

To repeat the checks:

```bash
node planning/curriculum/tools/build.mjs
```

```bash
node planning/curriculum/tools/check.mjs
```

The second command needs the compiler from `spike/out/`, which is not in git.

## Files

| Path | Contents |
|---|---|
| [skills.md](skills.md) | Every skill with its example; generated |
| [data/skills.mjs](data/skills.mjs) | The source: skills, corners, order, landmarks |
| [data/examples.cpp](data/examples.cpp) | All examples in one file; generated |
| [tools/build.mjs](tools/build.mjs) | Checks the list and writes the two generated files |
| [tools/check.mjs](tools/check.mjs) | Compiles the examples and the snippets that must fail |
