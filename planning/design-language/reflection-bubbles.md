# Reflections as soap bubbles

Status: the idea that started the design language. It has been worked out in
full in [README.md](README.md); this note is kept as the record of where it
began. The open questions at the end are answered there.

## The idea

Types and other program entities have a visual symbol in the game world, for
example a symbol for `int`. The reflection operator `^^` creates an object
that represents such an entity. The game shows that object as a soap bubble
with the entity's symbol floating inside.

So `^^int` is: the symbol for `int`, inside a soap bubble.

## How the metaphor maps to the language

| C++26 reflection | In the game |
| --- | --- |
| `^^X` | A bubble forms around the symbol of `X` |
| `std::meta::info` | The bubble itself. Every bubble is the same kind of bubble, whatever is inside: a type, a struct, a function, a namespace |
| Reflections exist only at compile time | Bubbles are fragile and burst when they leave the compile-time world |
| `constexpr std::meta::info r = ^^X;` | Carrying a bubble with you |
| Functions such as `type_of`, `members_of` | Machines in the world: a bubble goes in, one or several bubbles come out |
| `nonstatic_data_members_of(^^S, ...)` | A string of bubbles, one per member |
| `identifier_of(r)` | A plain name tag comes out, not a bubble: an ordinary value |
| `[: r :]` (splice) | The content is released from the bubble back into the code |

## Where the metaphor can mislead

Popping a bubble suggests it is used up. A reflection can be spliced as often
as you like. Proposal: show the splice as a frame the bubble is held into,
which stamps out a copy of the content while the bubble stays intact.

## What this needs

A symbol language for the things inside the bubbles. First thoughts:

- Fundamental types (`int`, `double`, `bool`, ...) are simple tiles.
- A struct is a crate with one labelled slot per data member. Its members
  then come out as bubbles holding one slot each.
- A function is a different shape from a type, so the two are never confused.

## Open questions

- How does the compile-time world differ visually from the runtime world, and
  where is the border at which bubbles burst?
- How are aliases shown? `^^Alias` and `^^int` are different reflections,
  and `dealias` turns one into the other.
- How are templates, namespaces and values (`reflect_constant(42)`) drawn?
- Does the player character produce the bubble, and how does `^^` appear in
  that animation?

## What became of the open questions

- Border: the workshop is compile time; bubbles burst at its door. See
  "The workshop and its door" in [operators.md](operators.md).
- Aliases: a sticker on the tile. The bubble holds the sticker, and
  `dealias` peels it off.
- Templates are yellow stencils, namespaces are cabinets, values are white
  tiles with the value written on them. See [entities.md](entities.md).
- `^^` is drawn as two raised eyebrows that blow the bubble. Whether the
  eyebrows belong to the player character is still open.
- Functions such as `type_of` became hand tools that are earned as awards,
  not machines. Machines are now reserved for the program's own functions.
