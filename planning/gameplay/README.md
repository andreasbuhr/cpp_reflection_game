# Gameplay

Status: first draft, for review. Nothing here is built or tested. Every number
is an estimate.

This note says how the game is played: what a day looks like, how repetition
works, what keeps it fun, and what happens when you come back. The pictures
and symbols it refers to are in the [design language](../design-language/README.md).

## In short

The workshop has two kinds of work, and they are played differently.

- **The counter** is for repetition. Orders arrive at the door to run time, and
  you fill them one after another without walking. This is the daily ten
  minutes.
- **The workshop** is for everything new and everything optional: new tools at
  their benches, larger builds, and collecting rare tools. This is where an
  hour can go.

Theo is the player. You walk as Theo, and what you type, Theo does.

## What is decided

These points were decided in conversation. Everything else in this note is a
proposal that follows from them.

| Decision | Why |
|---|---|
| A day is ten minutes, in two sittings of five | Five minutes after arriving at the desk, five after lunch. |
| It must be possible to spend an hour | For days when the player wants to stay. |
| Every sitting has an end | The player must be able to reach "nothing more to do". A game that always has one more tool is never finished. |
| Repetition comes to the counter; new tools have a place | Walking to every repetition would be boring. Walking is kept short. |
| Rare tools are collected, not drilled | Of the 252 functions, well over a hundred repeat one idea under different names. |
| The game should be a little addictive | A learning game that bores is not played. |
| No streaks | Nothing counts the days, and nothing breaks when a day is missed. |
| Coming back after a long time is rewarded | The longer the absence, the warmer the welcome. |
| Theo is the player | Not a companion. |
| The player is a professional C++ developer, fluent in C++17 | Nothing older is explained; everything newer that reflection needs is taught. |
| Desktop and phone, and offline after the first load | On a desktop everything is played on the keyboard. On a phone, held upright, taps stand in for the keys. No connection is needed on later visits. |
| A tool is earned, then raised to silver and gold | From the design language. |

## A day

**Morning, five minutes.** The game opens at the counter. Five orders wait.
Each is a short answer, about one line. After the last one a note says that a
new tool has arrived. Theo walks the few steps to its bench, the tool is
shown, and a first puzzle earns it. Theo dances. The counter closes until the
afternoon, and the outline of the next tool is shown.

**After lunch, five minutes.** The same again. The tool from the morning is
among the orders: the first repeat of a new tool comes a few hours after it
was learned.

**With an hour to spare.** The counter is done, and the workshop is open. See
[The hour](#the-hour).

### Done for now

A sitting is about five things, and then it is over. The orders at the counter
come first, at most five. If fewer than five wait, new tools fill the rest: at
least one, so that every sitting brings something new, and at most three,
since every new tool makes the days after longer. On the first day that is
three tools; with a full counter it is one.

When the orders are served and these tools are learned, the workshop closes.
A sign hangs in the window of the door, no bench offers anything, and a note
says what was done and when the workshop opens again: three hours after the
sitting began. The next tool waits for the next sitting, and no key gets it
earlier.

What stays possible is practising at a bench, reading lessons on the tool
wall and the back room. None of it is offered as something that waits.

A workshop that is left alone is not dead. After a few minutes without a key
or a tap Theo passes the time: he juggles, skips a rope or reads a book, one
trick every two to five minutes. That happens in every quiet workshop, done
for now or not, and any key or tap ends it at once. It rewards nothing and
asks for nothing.

And seldom, every four to twelve minutes, a small mouse runs through the
workshop, sits up to sniff, and is gone. It is shy of Theo when he walks up
to it. It means nothing either: no task, no reward, nothing to collect.

And there is the dog: a golden retriever, very old, very lazy and very slow.
Most of the time he lies asleep in his bed beside the counter, an old filthy
tennis ball next to him. Seldom he gets up, walks around and lies down again.
More seldom he walks up to Theo and wags his tail. And very, very seldom he
brings Theo the ball and puts it down: then it can be thrown, with a tap on
it or with B, and he fetches it and carries it back to his bed. When Theo
comes back, the dog's tail thumps; after a week or more he gets up to greet
him. Like the mouse he means nothing: he is there, and that is his job. The
details are in [the figure](../design-language/figure.md#the-dog).

Progress is saved after every order. Two minutes are a valid sitting.

## The counter

Orders come from run time, from customers who cannot come in. That gives a
repetition a reason: somebody outside wants something that only the workshop
can make.

- **An order is a repetition of one skill.** The schedule picks the skill. The
  puzzle is a fresh variation each time, with other names and other numbers,
  so an answer cannot be learned by heart.
- **An order is small.** Anything at the counter must be solvable in under a
  minute. Larger puzzles are commissions and live in the workshop.
- **The checks are visible.** The `static_assert` lines are the order slip.
  Any answer that compiles is accepted.
- **The set is capped.** A sitting shows about five orders, the most urgent
  first. After two weeks away there are still five, not fifty. What does not
  fit waits in the back room.

### Forms of an order

The same skill is asked in different forms, so that repetition does not feel
like typing one line again and again.

| Form | The player |
|---|---|
| Predict | types the value an expression has |
| Fill the gap | completes one expression |
| Fix | repairs code that does not compile, reading the compiler's message |
| Write | writes the line or the small function from nothing |

A new skill starts with the easier forms and moves towards "write".

### How an answer is judged

The compiler judges, not the player. There are no timers, so a slow typist is
not punished.

| What happened | Counts as | Next repeat |
|---|---|---|
| Compiled at the first try | remembered | one step later on the ladder; two after a long absence |
| Compiled after one or more errors | shaky | the same step again |
| The solution was shown, or the lesson was looked up | forgotten | tomorrow |

A wrong answer costs nothing else. There are no lives and no points to lose.

**An answer that takes a detour is right, and is told so.** The compiler
judges, so an answer with something in it that is not needed counts like any
other. Where the game knows the detour, it adds one note under the verdict:
why the shorter way would have done. The first such note: carrying the text
of `identifier_of` out with `std::define_static_string`, which is not needed
because that text already stays. No note where the order itself goes that
way, as in the table of names. The notes are in `DETOURS` in
`game/src/orders.js`.

**After the order is solved, the line can be tried further.** A solved order
offers "try another answer": the line opens again and can be changed and
compiled as often as wanted, to find out whether another way would have
compiled as well. The compiler answers as always. Nothing of it is counted:
the order is done, the result stands, and no hint or lesson can be taken by
mistake. This is where a professional learns most: by asking the compiler
"and this?".

### What the game says after a compile that failed

The game gives no help with typing, so what it says after a failed compile
is the main teacher. Decided on 2026-12-23:

- **One message, in the compiler's words, made shorter.** The first error
  that says something, with its line. Errors that only follow from it are
  left out: in an order every line but the player's own is the game's, so an
  error there follows from the player's line. Noise goes: `{aka ...}`, the
  long names of the library's strings, guesses from the names of the C
  library ("did you mean 'tm'?").
- **Under it, one sentence about what to change**, in the hand of the
  workshop and set apart from the compiler's words, for the mistakes that
  somebody who knows C++17 makes with reflection: `^^int && x` read as
  `int&&`, a splice of an ordinary variable, a `std::vector` kept in a
  `constexpr` variable, a tool that refused and why, `r.name()` on a
  reflection, a name without `std::meta::`, a misspelled tool, and about a
  hundred more. Where the game knows nothing to say, the compiler's words
  stand alone.
- **No hint holds the answer of the order.** A wrong answer counts as shaky,
  the same as taking the hint that names the tool, so a message may name the
  tool. The solution is shown on request only, and then the order counts as
  forgotten. So an example at the end of a hint is cut where it is the very
  answer, a sentence that holds the answer is left out, and a guess of the
  compiler ("did you mean 'std::meta::is_public'?") goes where it is the
  answer.
- **A check that does not hold says what it compared**: "The left side is
  "r"." C++26 lets a `static_assert` carry a computed text, so the game
  compiles a check of the form `a == b` a second time, out of sight, with a
  message that tells what `a` was: for texts the left side, for reflections
  what both stand for; for numbers the compiler says it itself. Not for a
  check that the player completes: there the value is what the order asks
  for. In a project the test that can be seen says "Your code gave "..."";
  the tests that are not shown say nothing more than before.
- **The compiler's own words on a key**: Ctrl G, or a tap, shows everything
  the compiler said, with the line numbers of the code as it is seen and
  without the excerpts of the source. In a project, what it said at the
  tests that are not shown is left out, and that is said.
- **Calls that never end** are stopped by the compiler at a depth of 128
  (`-fconstexpr-depth=128`; every sample solution needs less than 32). With
  GCC's own limit of 512 a function that calls itself for ever made the
  compiler in the browser fall over instead of saying so.
- A compiler that falls over is called that, and not "could not be loaded".
  In a project it can then be reported as a bug of the compiler.
- `npm run messages` compiles about 240 typical wrong attempts, for orders
  and for projects ([game/tools/mistakes.mjs](../../game/tools/mistakes.mjs)),
  and checks what the game then says: that no attempt passes, that nothing of
  the compiler's inside reaches the player, that no message of an order holds
  its answer, and for fifty of them the sentence itself. A new mistake that
  somebody reports goes into that list first.

### Hints

Three steps, each on a key press: a nudge, then the name of the tool, then the
solution. The solution still has to be typed by hand.

### The lesson, again

An order that went wrong can open the lesson of its tool: the key appears after
the first failed compile or the first hint, not before, so that the player
first tries from memory. The lesson takes the place of the order for a while;
what was typed stays, and one key leads back. A look counts like the solution:
the order is judged as forgotten and comes back tomorrow, and the key says so
before it is pressed. The one exception is the first try with a new tool: there
the lesson was read a moment ago, so it is on offer from the start and a look
costs nothing.

The tool wall, as a list, opens the lesson of every tool Theo has. That is free
as long as no order for the tool is waiting. If one is waiting, the look counts
the same way, and the list says so. A look is remembered until the next answer
for that tool, so stepping away from an order and coming back does not undo it.

## Tiers and the schedule

A tier says how long a gap the player has bridged from memory.

| Tier | Earned by |
|---|---|
| Bronze | the first solve |
| Silver | a recall after at least a week without the tool |
| Gold | a recall after at least a month without the tool |

- **The ladder of gaps:** a few hours, 1 day, 3 days, 7 days, 16 days, 35
  days, then roughly doubling.
- **One right answer proves only so much.** A tool that was due after a day
  and is used again after two months, at the first try, was perhaps
  remembered and perhaps guessed. So one recall stretches the gap to at most
  eight times the gap that was planned, however long the absence was. On this
  ladder that means: after a long absence one step is skipped, not more, and
  none by a tool that was only just learned. Planned 4 hours gives 1 day at
  most; 1 day gives 7 days; 3 days give 16; 7 days give 35; 16 days give 77.
  If it was luck, the tool is back soon and the mistake costs little.
- **One level at a time.** One recall raises the tier by one level at most. A
  tool with bronze that is remembered after two months gets silver; gold comes
  with the next recall after a month or more. One right answer may have been
  luck, two hardly. Awards earned before this rule (24 December 2026) are
  kept as they are.
- **Tiers never drop.** A tool that was forgotten comes round more often for a
  while and keeps its tier.
- **An hour cannot buy gold.** A use shortly after the last one is recorded
  but does not move the tool on the ladder. Extra play gives practice and
  cards; only time gives tiers.

## New tools

- **76 skills are scheduled.** These are the tools and ideas that carry
  understanding: `^^`, the splice, `identifier_of`, `members_of`, and so on.
  They are listed in the [curriculum](../curriculum/README.md).
- **Each skill has a place.** The workshop has 14 corners, one per subject.
  A skill can be learned when the skills it builds on are earned.
- **The tools Theo has stand on their bench.** Each is its card from the wall
  in small, with the rim of its tier. Five stand side by side; further ones
  are stacked on them like bricks. A new tool that waits lies with them, in
  outline. So a bench shows what can be practised there.
- **What is in reach glows.** While Theo stands at a bench where a key does
  something (a new tool to learn, tools to practise), a warm light lies behind
  its tools. The same at the counter while orders can be taken. Where nothing
  can be done, nothing glows. Somebody who walks past sees the place before
  reading the line at the bottom. This came from a first play test: the
  player walked past the bench before finding the Enter prompt.
- **The game proposes the next skill.** The order aims at an early first
  program and then at breadth, so it moves between the corners.
- **One to three new tools per sitting** are offered after the orders: as
  many as bring the sitting to about five things. More are not allowed. See
  [Done for now](#done-for-now).
- **Rare tools are collected.** A family such as the twins of the type traits
  is one scheduled skill. Each card of the family is earned by using that
  function once, anywhere, and carries the tier of the family skill.

## The hour

Everything here is optional, and none of it makes tomorrow's ten minutes
longer. More new tools are not part of the hour: they are what a sitting
limits.

| What | Description |
|---|---|
| Commissions | Larger builds of 10 to 30 minutes, such as turning an enumerator into its name at run time. One per corner, as its masterpiece. Finished ones go on a shelf. Built in another form since 2026-12-23: see [The project room](#the-project-room). |
| The free bench | Type and compile anything. A tool used here for the first time is earned as a card. |
| Collecting | The tool wall shows all 252 cards from the start, the missing ones as grey outlines. |
| The back room | Orders that are due but did not fit under the cap. |
| Browsing | Every card on the wall shows its signature and an example. |

## Typing code

Nothing is completed and nothing is corrected: what is typed appears, and
nothing else. The editor helps only with what carries no knowledge of C++26:

- **Indentation**, in a gap of several lines (the projects). A new line
  starts as far in as the line before, and one step (two spaces) further
  after an opening brace, parenthesis or bracket. A closing brace typed at
  the start of a line goes below the line with the brace it closes. Enter
  between a pair of brackets puts the closing one on a line of its own.
  Backspace in the indentation takes one step. Tab types one step; with
  several lines selected the lines go one step in, and Shift Tab moves lines
  one step out. No closing bracket is ever typed for the player.
- **Undo and redo**: ⌘ Z or Ctrl Z, and with Shift or as Ctrl Y. The editor
  keeps its own history, because the browser's does not know the changes
  that the indentation makes. Letters typed in one go are one step. On a
  phone, whose keyboard has no keys for it, an undo key and a redo key stand
  at the end of the row of signs below the code; each is pale while there
  is nothing for it to do. The system's own undo gesture arrives at the
  same history.

On a phone the same holds for the on-screen keyboard, and the line of the
caret is kept above the keyboard.

## The project room

Built on 2026-12-23. To the left of the counter a dark passage leads out of
the workshop. When Theo walks on to the left, the workshop goes and another
scene comes: a darker room, a little untidy, without the tool wall. The dog
and the mouse stay in the workshop. Theo arrives at its right end, and
walking on to the right leads back.

Six projects stand there. Each is a function to write, of 20 lines or less,
of the kind a programmer meets in everyday work:

| Opens with | Project | The function |
|---|---|---|
| 10 tools | Command line options | `flag(member)`: the option name of a member from its reflection, `--max-retries`; two members get a short form, told apart by which member it is and not by its name |
| 20 tools | A log line for any class | `to_text(value)`: classes with their members, enums by name |
| 30 tools | Serialization and deserialization | `save(value)` and `load<T>(text)`, strict about unknown and missing keys |
| 40 tools | A command dispatcher | `dispatch(target, command, argument)`: a member function called by its name |
| 50 tools | A database table | `create_table(type)`: SQL from a class and its annotations |
| 60 tools | A small test runner | `run_tests<Suite>()`: every `test_` function of a namespace, with the line of each failure |

Rules:

- In the workshop no sign at the edge of the view points to the project
  room, also when a project waits (there was one until 2026-12-23). The room
  is for procrastination; in the five minutes of a sitting nobody goes there,
  and a sign in the corner would be the only one that leads to the left end.
  The lamp in the passage is lit when a project is open and not finished.
- **"This should compile."** The compiler is a development version, and
  projects are where its bugs are met. After a compile that did not pass
  (an error, or a test that does not hold), a key below the result reports a
  suspected bug of the compiler: Ctrl B, or a tap. It copies a report and
  opens the page for a new issue of the game on github.com, with a title and
  a line that asks to paste. The report is the whole text that was compiled
  (so also the tests that are not shown), what the compiler said, the
  version of the game, and the compiler's version line, commit and options;
  nothing about the player or the browser. Decided on 2026-12-23:
  - The report is pasted, not put into the address of the page. GitHub can
    take the text of an issue from the address, but refuses addresses a
    little above 8000 signs, and fails earlier for somebody who is not
    signed in. Four of the six projects are longer. Pasting also keeps the
    promise that nothing leaves the browser by itself: the code reaches
    GitHub only when the player pastes it.
  - If the browser does not let the game copy, the report is shown in the
    sheet, selected, to be copied by hand.
  - The key reports what was compiled last, not what was typed since.
  - It shows the hidden tests to whoever reads the report. They are in the
    public source code anyway.
- **Which type a message is about.** When the compiler complains inside the
  player's own template, the message names what the template was being made
  for: "line 12: A tool refused: not a complete class type. This was in
  to_text with T = Wood." The first report of a "bug of the compiler"
  (issue 1, 2026-12-23) was none: a template asked for the data members of
  an enum. The game had said only "A tool refused: not a complete class
  type", without the type, and had hidden the list of tests, because the
  second error of a block was not counted to the test that led to it. This
  names a type of a test that is not shown, where the player's own code
  fails on it; the text of such a test stays hidden.
- In a report, the lines of source that GCC prints below a message are left
  out: with `#line` in the source GCC prints other lines than it means.
- No project can be written without reflection: the function takes a
  reflection, or works on any class or namespace it is given. A first version
  of the first project, validation messages for one class with the names from
  `identifier_of`, was replaced on 2026-12-23 because it was easier to write
  by typing the names.
- A project needs only the tools Theo has when it opens. `npm run projects`
  checks this for the given code and for the sample solution.
- A project that is not open yet stands under a dust sheet with a sign such as
  "after 30 tools". Theo can enter the room from the first day.
- One test is shown below the code, as one more explanation. The others are
  only compiled. A hidden test that fails is named, by a few words such as "a
  class inside a class", and nothing more is told of it, except an error that
  it brought about inside the player's own code.
- There are no hints and no lesson. When every test holds, a sample solution
  can be opened to compare.
- The code is the player's. It is kept with every change, exactly as it is;
  leaving the room, closing the browser or an update of the game changes
  nothing in it. There is no button that starts a project over. It is part of
  the backup file.
- The room is separate from the learning. It reads how many tools Theo has,
  and writes nothing to the record of answers: no tier moves, nothing becomes
  due, a sitting is neither used nor closed by it.
- When every test holds for the first time, Theo dances and the project is
  finished: in the room it gets its colours and a star. It can still be
  changed and compiled; it stays finished whatever is tried afterwards.
- Small helpers are given where they would only cost lines: turning a number
  into text, splitting a text into `key=value` lines, the SQL type of a C++
  type. In the serialization project the workshop also gives `write` and
  `read` for enums, and the classes are flat, to keep the solution at 20 lines.

## What pulls the player back

In order of expected strength.

1. **The first-try run.** Each order solved at the first compile extends a run
   within the sitting, and Theo's dance grows with it: one move, two moves
   from the third, the full dance at the fifth. It rewards real recall, and
   it gives the fourth order something to lose.
2. **Always one step from something.** The nearest goal is always on screen:
   "one more recall until silver", "Name tags 9 of 10".
3. **The wall with gaps.** Empty slots next to full ones.
4. **Surprises.** Most orders are ordinary. Now and then a special customer
   comes with an odd request, a bonus card, or a first look at a tool the
   player does not have yet.
5. **A cliffhanger at closing time.** The outline of the next tool; "this one
   comes back after lunch".
6. **The workshop grows.** Corners open, the shelf fills, and Theo can earn
   new ways to wear the eyebrows.

What is left out on purpose: streaks, timers, lives, anything that punishes
absence, and anything that needs a server, such as rankings.

## Coming back

There is no streak, so nothing is lost by staying away. The welcome is the
opposite of a streak: it grows with the absence.

Theo is the player, so Theo cannot be the one who waits. The workshop waits.
The game opens with Theo coming in, and what was earned greets him. He comes
in from the left, where the room begins: the door behind the counter leads to
run time and belongs to the customers.

| Away for | The welcome |
|---|---|
| A few hours (3 or more) | A few tools nod on their hooks. |
| A day (20 hours or more) | A wave runs along the tool wall, and Theo raises his eyebrows. |
| A week (6 days or more) | The wave, the gold tools gleam, and Theo jumps. |
| A month or more (28 days) | Everything: the wall waves twice, the gold tools gleam, bubbles rise from the benches, and Theo does the long dance. |

Only earned tools take part. From a day on there are a few words as well:
"Welcome back, Theo.", and warmer ones after a week and after a month. A game
that stayed open is treated the same when its tab is looked at again or the
computer wakes up.

- **No reproach.** No count of days missed, no pile of overdue work. The
  counter shows the usual five orders.
- **The first orders back are easy.** After a week or more without an answer
  the sitting starts with the two tools most likely still known: those that
  are the least overdue for their gap. Then the most urgent ones follow, as
  always. So the first minute back is a success.
- **Short.** One to five seconds, and any key or tap ends it.
- **Calm if asked.** Where the system is set to reduce motion, only the words
  are shown.

Whether a wall of tools can be as glad as a dog is the first open question.

## Keys

| Where | Keys |
|---|---|
| Walking | arrow keys or WASD to walk, Enter to use what Theo stands at |
| At the counter and at a bench | typing goes into the editor; Ctrl+Enter compiles; Esc steps away |
| In the project room | the same keys to walk and to open a project; in a project Ctrl+Enter compiles and runs the tests, Esc leads back |
| After a compile that failed | Ctrl+G shows and hides the compiler's own words |
| Anywhere | one key for the hint, one for the tool wall |

The workshop fits on one or two screens. Nothing is more than a few steps
away.

## What is saved

The record of every answer is the saved data: which skill, when, and how it
was judged. Tiers and due dates are worked out from that record. The rules of
the schedule can then change in an update without anybody losing progress.
The time of the last visit is saved too, for the welcome. The code of each
project of the project room is saved as it was typed, with the time it was
last changed and the time it was finished; it is not part of the record of
answers and nothing is worked out from it. All of it stays in the browser.

## The numbers

Estimates, not measurements.

| Question | Estimate | From |
|---|---|---|
| Orders per sitting | about 5 | 40 seconds each, plus a minute for a new tool |
| New skills per day | 2 to 6 | one to three per sitting: three while few orders wait, one with a full counter |
| Repeats per day while learning | about 10 | each new skill is repeated about five times in its first four weeks |
| Days until every skill was met | 13 to 38 | 76 skills at six a day at most, at two a day at least |
| First real program | day 3 to 8 | skill 16 turns an enumerator into its name |
| First silver | day 11 | the gap of 7 days is the fourth on the ladder |
| First gold | about day 62 | the gap of 35 days is the sixth |

After roughly three months the counter has little left to ask. What the game
offers then is an open question.

## Open questions

1. **Who is glad when Theo comes back?** This draft uses the tool wall. A
   living thing in the workshop that waits for Theo would be warmer, and
   would be a new character to design.
2. **Typing slips.** A missing semicolon is not a forgotten tool, but it ends
   the first-try run and counts as "shaky". Whether the first compile error
   should be forgiven is undecided.
3. **Small programs at the counter.** About ten skills are programs of five
   to ten lines. Written from nothing they take longer than a minute, so at
   the counter they can only be asked as "fill the gap" or "fix".
4. **After three months.** When most tools are silver or gold, the daily
   orders thin out. More commissions, or is the game then finished?
5. **The surprises.** What a special customer brings is only sketched.
6. **The dance and the run.** The growing dance changes the table of dances
   in the [figure document](../design-language/figure.md), which gives one
   move to every repeated puzzle.
7. **View of the world.** From the side or from above; open in the design
   language as well.
