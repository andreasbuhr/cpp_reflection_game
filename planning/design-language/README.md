# Design language

Status: first complete draft, for review. Nothing here is final.

The game teaches C++26 reflection in a tinkerer's workshop. This folder says
what everything in that workshop looks like and why.

| Document | Contents |
|---|---|
| [catalog.html](catalog.html) | Gallery of every symbol on one page. Open it in a browser. |
| [entities.md](entities.md) | The 69 kinds of thing that can be inside a bubble |
| [operators.md](operators.md) | `^^`, the splice `[: :]` in all its forms, comparison, `consteval`, `template for`, annotations, exceptions |
| [awards.md](awards.md) | One award for each of the 252 `std::meta` functions |
| [figure.md](figure.md) | Theo, the figure that raises its eyebrows, blows the bubbles and dances |
| [reflection-bubbles.md](reflection-bubbles.md) | The original note that started this |
| [project-room.md](project-room.md) | The project room: the dark scene beside the workshop |

The pictures are sketches made by a script, to fix shapes, meanings and
colours. They are not final art.

## The world

The workshop is compile time. Everything reflection does happens inside it,
and what it makes leaves through one door into the running program.

| C++ | In the workshop | Why this picture |
|---|---|---|
| Compile time | The workshop | Reflection only exists here. |
| The running program | Outside the door | Bubbles cannot go there. |
| A type | A tile | Flat, stackable, comes in kinds. |
| A class | A wooden crate with labelled slots | It holds things, each in its place. |
| An enum | A selector dial | One of a fixed set of positions. |
| A variable | A drawer with a name plate | A named place that holds a value. |
| A function | A machine: hoppers in, chute out | Things go in, something comes out. |
| A template | A yellow stencil with holes | Not a thing itself; it makes things once the holes are filled. |
| A namespace | A cabinet with a sign | A place where named things are kept. |
| A reflection (`std::meta::info`) | A soap bubble with a symbol inside | Light, the same whatever it holds, gone when it leaves. |
| `^^` | The figure raises its eyebrows and blows the bubble | The operator's nickname is "eyebrows". |
| The player | Theo, a drop of soapy water with bushy, floating eyebrows | Bubbles are made of soap; raised, its eyebrows are `^^`. |
| `[: r :]` | A frame that stamps out what the bubble holds | The bubble is read, not used up. |
| A `std::meta` function | A hand tool on the tool wall | You earn it, then you own it. |
| `std::meta::exception` | A red tag hung on the work | The tool refused, and says why. |

## Principles

1. **One shape, one meaning.** A square is always a type, a circle is always
   a bubble, a crate is always a class. Nothing else may use those outlines.
2. **Colour supports, never carries.** Every meaning is in the shape first.
   The whole set must still read in grey.
3. **Symbols are built from parts.** There are about 200 small glyphs
   ([vocabulary](symbols/sheets/vocabulary.svg)). Bubble contents, operator
   pictures and award cards are all composed from them, so a symbol learned
   in one place means the same everywhere.
4. **The picture must not lie about C++.** Where a natural metaphor would
   teach something false, the picture follows the language instead. The cases
   found so far are listed under "Where the picture is deliberately exact".
5. **Readable small.** Award cards are judged at 84 pixels, bubble contents
   at 50.
6. **No mouse.** Nothing in the design depends on hover or pointing. Anything
   a tooltip would say must be reachable by keyboard.

## Shapes

| Outline | Means | Variants |
|---|---|---|
| Square tile | type | marks for the fundamental types; nail = `const`; steam = `volatile` |
| Crate | class | one shared slot = union; wax seal = `final`; switch inside = polymorphic |
| Dial | enum | in a housing = `enum class`; one red tick = an enumerator |
| Drawer | variable or object | on the side of a crate = static member; bolted down = static storage |
| Machine | function | name plate shows an operator, a literal suffix or a conversion |
| Hammer, bin | constructor, destructor | |
| Yellow card with a cut-out | template | the cut-out shows what it makes |
| Cabinet | namespace | second sign = namespace alias; the whole building = `::` |
| Pink sticker or ribbon | another name for the same thing | type alias, reference |
| Sticky note | annotation | |
| Padlock, key | access | open, latch, shut; own key, no key, master key |
| Chain link | linkage | inside a cabinet, through a wall, marked C |
| Circle | bubble | nothing else is round |
| Orange drop with floating eyebrows | the figure | eyebrows up = `^^` |
| Rounded card with peg holes | award | |

## Where the picture is deliberately exact

| C++ fact | How the picture keeps it true |
|---|---|
| Every reflection has the same type. | Every bubble is the same bubble. Only the content differs. |
| A splice does not consume the reflection. | The frame stamps out a copy; the bubble stays. Bubbles are never popped to use them. |
| Reflections do not exist at run time. | Bubbles burst at the door. |
| A reflected function is not called. | The machine in a bubble stands still. Not visible in the still pictures yet: it needs motion (a turning gear outside, none inside). |
| `^^Alias` is not `^^int`. | The bubble holds the sticker. `dealias` peels it. |
| A base class relationship is not the base class. | The bubble holds the bracket between crate and pallet. `type_of` gives the pallet. |
| A `std::vector<info>` cannot be a `constexpr` variable. | A string of bubbles cannot be put on a shelf. `define_static_array` engraves it. |
| Constructors cannot be named with `^^`. | There is no "eyebrows on a hammer" picture. Hammers come out of `members_of`. |
| `is_const` works on more than types. | Its card shows a bare nail; `is_const_type` shows a nail in a tile. |

The C++ facts in this table were checked with the compiler, except the fourth, which is about run time; see "How this was checked".

## Bubbles

<img src="symbols/operators/reflect.svg" height="110" alt="^^int">
<img src="symbols/operators/splice-type.svg" height="110" alt="typename [: r :]">

A bubble has a blue rim, a pale fill and one white highlight at the upper
left. The symbol inside is the same drawing as the thing outside, a little
smaller. An empty bubble is the null reflection.

[entities.md](entities.md) lists everything that can be inside, with code
that produces each one.

## Awards

Every `std::meta` function is a tool. The first puzzle solved with it puts
the tool on the wall. Spaced repetition then raises its tier.

<img src="symbols/sheets/award-anatomy.svg" alt="How to read an award card">

A card always answers the same three questions in the same three places.

| Place | Question | How |
|---|---|---|
| Centre | What does the tool look at or do? | One to three glyphs from the vocabulary. A green plus or red minus badge means the tool adds or removes what is shown. |
| Lower right corner | What does it hand back? | See the table below. |
| Upper left corner | In what manner? | Only when needed: a feather for `trivially`, a crossed-out spark for `nothrow`, `u8` for the UTF-8 variant. |

| Corner | Return type | Count |
|---|---|---|
| Lamp | `bool` | 165 |
| Bubble | `info` | 48 |
| String of bubbles | `vector<info>` | 10 |
| Paper strip with text | `string_view`, `u8string_view`, `const char*` | 8 |
| Paper strip with `#` | `size_t`, `ptrdiff_t` | 8 |
| Key | `access_context` | 4 |
| Brass plaque or brass tray | a pointer or span that survives into the running program | 3 |
| Paper strip with file and line | `source_location` | 2 |
| Operator stamp | `operators` | 1 |
| Paper strip with bytes and bits | `member_offset` | 1 |
| Paper strip with `< = >` | `strong_ordering` | 1 |
| White value tile | the `T` that `extract<T>` takes out | 1 |

A brass plaque in the middle of a card is static storage, and it shows what
was put on it: the thing to the left of the arrow, in small. A tray leads to a
plaque with that tray on it, text to a plaque with that text. A blank plaque
stands only where nothing particular is meant, as in a corner or on a sign.

This is why `is_const` and `add_const` are easy to tell apart: same nail,
but one hands back a lamp and the other a bubble.

### Tiers

<img src="symbols/sheets/award-tiers.svg" alt="The four states of an award">

| State | Shown as | Earned by |
|---|---|---|
| Not earned | Dashed grey outline, faded content | The tool is visible from the start, so the wall shows what is still to come. |
| Bronze | Bronze rim, one star | Solving the first puzzle that needs the function |
| Silver | Silver rim, two stars | Using it correctly again after a break |
| Gold | Gold rim, three stars, warm card | Using it correctly after a long break: reliably known |

The number of stars repeats the rim colour, so tiers do not depend on colour.

### The tool wall

The 252 awards hang in 16 groups. The groups are a first proposal for the
order in which the game introduces them.

| Group | Awards | What is in it |
|---|---|---|
| Name tags | 10 | `identifier_of`, `display_string_of`, `source_location_of`, operators |
| Sorting trays | 25 | `is_type`, `is_function`, `is_template`: what kind of thing is in a bubble |
| Pathfinders | 15 | `type_of`, `parent_of`, `dealias`, `template_of`: from one bubble to a related one |
| Crate openers | 15 | `members_of`, `nonstatic_data_members_of`, `bases_of`, `enumerators_of` |
| Key ring | 13 | `is_public`, `access_context`, `is_accessible` |
| Machine inspectors | 28 | `is_constructor`, `is_virtual`, `is_deleted`, `is_noexcept` |
| Floor plan | 8 | storage duration and linkage |
| Measuring tools | 5 | `size_of`, `offset_of`, `alignment_of` |
| Bubble wands and pins | 9 | `reflect_constant`, `extract`, `define_static_array` |
| Stencils and presses | 6 | `substitute`, `define_aggregate`, `annotations_of` |
| Red tags | 4 | the members of `std::meta::exception` |
| Tile testers (4 groups) | 88 | the type traits as functions on bubbles |
| Tile cutters | 26 | the type transformations: `add_const`, `remove_reference`, `decay` |

[awards.md](awards.md) has every card with what the function does.

## Colour and line

<img src="symbols/sheets/palette.svg" alt="Palette">

- Background is warm paper, never pure white. Outlines are a soft ink, never
  pure black.
- Each family has one fill colour. Orange belongs to the figure alone. Red and green are reserved for no/yes,
  locked/open and for pointing at the part a card is about.
- Lines are drawn twice with a small wobble, and fills sit slightly off their
  outline, like marker on paper. The wobble is seeded, so a symbol looks the
  same every time it appears.
- Red and green never distinguish two things on their own: the lock is open
  or shut, the lamp has a tick or a cross.

Type: handwriting for labels in the world, a coding font for code. The draft
uses whatever handwriting font the system has. The game needs one bundled
font with an open licence; none is chosen yet.

## Motion

Drawn so far: the figure's own movements, including the `^^` moment and the
dances ([figure.md](figure.md)). The rest of this table is intent only.

| Moment | Movement |
|---|---|
| `^^X` is compiled | The figure's eyebrows fly up, a bubble swells from its wand around a copy of the symbol and floats free. The original stays where it was. Drawn. |
| `[: r :]` is compiled | The bubble drifts into the frame, the frame presses, a solid copy drops out below. The bubble drifts on. |
| A tool is used | The bubble goes into the tool; what comes out matches the corner of the card: a lamp lights, a new bubble forms, a string of bubbles unrolls, a paper strip prints. |
| A bubble reaches the door | It bursts with a small spray. |
| A tool refuses | A red tag swings on the work. |
| An award is earned or raised | The card flies to its place on the wall; the rim is painted and a star is stamped on. Then the figure dances: longer for a higher tier. The dances are drawn, the card is not. |

## Open questions

1. **The figure.** Designed in [figure.md](figure.md), which has its own open
   questions: the name, whether it is the player, the side view, sound.
2. **Can a tier be lost?** If a gold tool is failed after a long break, does
   it drop to silver? Anki would lower it. A tool wall that loses its shine
   may discourage. A middle way: the card keeps its tier but gets dusty until
   it is practised again.
3. **Too many type-trait cards?** 114 of the 252 awards are type traits and
   type transformations. They are complete here because the request was one
   symbol per function. The game may want to hang them in a separate room and
   teach only a few.
4. **Similar cards.** Each family of testers repeats one glyph with a
   different second glyph (`is_copy_constructible_type`,
   `is_trivially_copy_constructible_type`, `is_nothrow_copy_constructible_type`).
   That is intended, but nobody has yet tried to tell them apart at speed.
5. **Integer tiles.** Pips grow with the width of the type: `short` 2, `int`
   3, `long` 4, `long long` 5. This shows the order, not the size in bytes,
   which differs between platforms. A size mark could be added once the game
   fixes its target.
6. **Cultural reading.** A feather for "trivial", a spark for "throws", a wax
   seal for "final": these need a test with people who did not invent them.
7. **Final art.** Keep generated sketches, or have them redrawn by hand?
   The generator makes it cheap to change 252 cards at once; hand drawing
   would look warmer.

## How this was checked

- **Completeness of the awards.** [tools/inventory.mjs](tools/inventory.mjs)
  reads the function declarations from the `<meta>` header of the GCC build
  this project uses (trunk, commit `3761f9ad102c`) into
  [data/meta-functions.tsv](data/meta-functions.tsv). The build stops if a
  function has no award, an award has no function, or one appears twice.
  Result: 252 awards for 252 names (251 found by the script, plus
  `exception::what`, which it does not see because it is an override).
  Overloads share one award; only `is_string_literal` has any (5).
- **Truth of the examples.** The build writes every code example from
  entities.md and operators.md into [data/examples.cpp](data/examples.cpp),
  each with a `static_assert` that the bubble holds what the text claims.
  It also asserts the spelling on each of the 44 operator stamps and that
  each award names an existing function. The file compiles without errors on
  the project's WebAssembly GCC.
- **What must fail.** [data/rejected.cpp](data/rejected.cpp) holds the seven
  things the documents say cannot be done (a bubble in an ordinary variable,
  a vector of bubbles in a `constexpr` variable, `^^` on an expression, a
  literal, an overload set, a constructor or a pack). The compiler rejects
  all seven with the errors quoted in the file.
- **Looks.** The gallery, including the animations, was viewed in Chromium
  at 1100 pixels wide. The documents were also viewed on GitHub in its dark
  theme.

Not checked: other browsers, small screens, dark backgrounds, colour-blind
simulation, and whether anyone but the author understands the symbols. The
one-line descriptions of the 252 functions were written from knowledge of the
standard and not compared with its wording one by one.

## Changing the draft

```bash
node planning/design-language/tools/build.mjs
```

```bash
node spike/scripts/run-node.mjs planning/design-language/data/examples.cpp
```

| File | Role |
|---|---|
| [data/entities.mjs](data/entities.mjs) | What can be inside a bubble, with the code that makes each |
| [data/operators.mjs](data/operators.mjs) | Operator pictures and their code |
| [data/awards.mjs](data/awards.mjs) | One line per function: glyphs and description |
| [data/rejected.cpp](data/rejected.cpp) | Code that must not compile, written by hand |
| [tools/glyphs.mjs](tools/glyphs.mjs) | The glyph vocabulary |
| [tools/sketch.mjs](tools/sketch.mjs) | The hand-drawn line renderer |
| [tools/build.mjs](tools/build.mjs) | Writes `symbols/`, the three generated documents, the gallery and `examples.cpp` |

Everything under `symbols/`, and entities.md, operators.md, awards.md,
catalog.html and data/examples.cpp, are generated. Edit the data, not the
output. The output is the same on every run.
