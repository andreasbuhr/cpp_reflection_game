# The game

A first playable prototype: one long workshop, Theo, the counter, a bench
for each of the fourteen areas, and all 76 skills of the curriculum, in the
teaching order.

Play it at <https://andreasbuhr.github.io/cpp_reflection_game/>.

## What is in it

- **The workshop**, seen from the front. It is one long room, about twice as
  wide as the screen: the view follows Theo, and the tool wall stays in
  place. A sign at the edge points to a new tool or to waiting orders that
  are out of sight. Theo walks left and right, and gets faster on a long way. The tools
  he has stand on their benches as small cards, stacked from the sixth on, and
  the bench or counter in reach glows when there is something to do there. At a bench
  he learns a new tool: a short lesson, then a first order. At the counter he
  serves the orders that are due.
- **The project room**, to the left of the counter, through a dark passage.
  No sign at the edge of the view points to it: it is for spare time, not
  part of a day's ten minutes, and is found by walking to the left end.
  Theo walks on to the left and the scene changes: a darker room, a little
  untidy, without the tool wall, the dog and the mouse. Six projects stand
  there, each a function of up to 20 lines to write, and none that could be
  written without reflection: names of command line options, a
  log line for any class, serialization and deserialization, a command
  dispatcher, a database table, a small test runner. The first opens with 10
  tools, the next with 20, and so on to 60; each needs only the tools Theo
  has by then. Until then it stands under a dust sheet that says when it
  opens. A project shows the task, the code the workshop gives, the part to
  write, and one test. More tests are compiled with it and not shown: one that
  fails is named, and that is all that is told of it. There are no hints. The
  code is kept with every change, exactly as it is, also across updates of the
  game and in the backup file; there is no button that starts it over. When
  every test holds, Theo dances, the project gets its colours and a star, and
  a sample solution can be opened to compare. The code can still be changed
  and tested after that; finished stays finished. Nothing in this room touches
  the answers that the schedule is computed from: the room only asks how many
  tools Theo has. The projects are in [src/projects.js](src/projects.js), the
  room in [src/room.js](src/room.js).
- **Orders** in four forms: write, fill in, predict, repair. Each of the 76
  skills has 3 to 6 kinds of order with several variations: 1616 orders in all.
  Every answer is checked by the real compiler in the browser.
- **The schedule** from [the gameplay note](../planning/gameplay/README.md):
  the ladder of gaps (4 hours, 1 day, 3, 7, 16, 35 days; one recall
  stretches a gap at most eight times, `MAX_GROWTH`), tiers (bronze, silver
  after a week, gold after a month, one level per recall), at most five orders per sitting with a
  back room for the rest, one to three new tools per sitting and then a
  workshop that is done for now, three steps of hints, the lesson to look up when an order
  went wrong or from the tool wall, and the dance that grows with
  a run of first tries.
- **The card of a new tool, explained**: the sheet of a lesson shows the
  tool's card large, above Theo, and lists what is to be seen on it, in the
  words of the design language ("a cabinet with a sign: namespace").
- **The welcome** when Theo comes back: he walks in, and what he has earned
  greets him, the warmer the longer he was away: a few tools nod after some
  hours, a wave runs along the wall after a day, the gold tools gleam after a
  week, and after a month bubbles rise and Theo dances. Nothing counts the
  days. After a week or more the first two orders are the easy ones. See
  [Coming back](../planning/gameplay/README.md#coming-back).
- **Tricks when the game is left alone**: after two to five minutes without a
  key, a tap, a click or a turn of the wheel, Theo juggles, skips a rope or
  reads a book in the workshop. Any of these ends the trick at once and then
  does what it always does. No tricks beside an order or a lesson, with the
  tool wall open, in a window that is out of sight, or when the system asks
  for less motion. To see one without waiting, type
  `workshop.trick('juggle')`, `workshop.trick('skip')` or
  `workshop.trick('read')` in the browser's console.
- **A mouse**, seldom: every four to twelve minutes a small mouse runs
  through the part of the workshop that is in view, sits up to sniff, and
  leaves. Theo's eyes follow it; if he walks up to it, it is off. It means
  nothing and gives nothing. Not while an order, a lesson or the tool wall is
  open, and not when the system asks for less motion. To see it without
  waiting, type `workshop.mouseIn()` in the browser's console.
- **The dog**: an old golden retriever who lies in his bed beside the counter,
  his tennis ball next to him. Every ten to twenty-five minutes on screen he
  gets up: mostly for a walk around, more seldom to come to Theo and wag his
  tail, and very seldom to bring his ball. Then B, the button in the prompt
  or a tap on the ball lets Theo throw it; the dog fetches it and carries it
  to his bed. He is slow on purpose. His tail thumps when Theo is welcomed
  back; after a week or more he comes to him. With less motion asked for, he
  only sleeps. To see him without waiting, type `workshop.dogDo('ball')`,
  `workshop.dogDo('visit')` or `workshop.dogDo('stroll')` in the browser's
  console; `workshop.dog.haste = 5` makes him five times as fast. With the
  test clock on, G (on a phone: the button "wake the dog") does the same,
  each time another of the three.
- **Saving** in the browser's localStorage, with a version number and a place
  for migrations. Nothing is sent anywhere. The game can be open in several
  tabs: see [Several tabs](#several-tabs).
- **Offline**: after the first visit the game, the compiler and the headers
  are kept by a service worker.
- **A backup file**: the progress can be saved to a file and loaded again,
  from the tool wall; a new game also offers loading on its welcome page.
  This matters most in Safari, which deletes a website's stored data after
  seven days of use without a visit to the site, unless the site was added to
  the Dock as a web app. The game says so in Safari.

Not in it yet: commissions, the free bench, surprises,
sound. Played through by script in
Chromium and in Firefox, at desktop and at phone size; Safari and a real
phone have not been tried.

## On a phone

Below a width of 700 pixels the game changes its layout: the tool wall on
top, below it the part of the workshop around Theo, below that what he can
do. Lessons and orders take the whole screen.

- Every key hint is a button. `K(...)` in `main.js` writes a hint; with a
  keyboard it looks like a hint, on a touch screen like a button.
- A tap in the workshop sends Theo there. If the tap was on a bench or the
  counter, he uses it when he arrives. A tap on the tool wall opens the list.
- Code wraps instead of running out of the screen, and has no line numbers.
- Under the code is a row of the signs that phone keyboards hide two levels
  down, and the straight quotation mark: `^ [ ] : ( ) < > { } " _ = ; * &`.
  Each button types that one sign and nothing more (one quotation mark, not
  a pair), so the rule "no typing help" still holds.
- Curly quotes and dashes that a phone keyboard puts in are turned back into
  the plain signs.
- While the compiler runs, the gap keeps the typing place, so the phone does
  not put its keyboard away. When the order is solved the keyboard goes and
  Theo gets the room to dance.
- The sheet reaches down to the keyboard. Safari pushes a page up when the
  keyboard comes, to bring the field that is typed into above it, and leaves
  an empty band between the page and the keyboard. The sheet has made room
  for the keyboard itself, so `fit` in `main.js` takes such a push back. It
  asks with every frame, because Safari does not always say when what is to
  be seen has changed.
- The gap is named `search`. Without a name Safari guesses from the words
  before the field what it is for, and after a word like "name" or "member"
  it takes the code for a contact form: it offers to fill in the player's
  contact and shows their name above the keyboard. `autocomplete="off"` does
  not stop that; the name does.
- A phone on its side is asked to be turned upright.

`?touch` at the end of the address shows the touch version on a desktop.

## Keys

| Where | Key | What it does |
|---|---|---|
| Workshop | A D or ← → | walk |
| | W, ↑, E, Space or Enter | use the place Theo stands at |
| | P | practise a tool of this bench. With several tools a list opens: the arrow keys pick one, Enter or P again starts it (on a phone: tap the tool). The tool practised least is picked first, so P P goes on as before. Practice does not move the schedule, except where an order is waiting: there it counts as that order |
| | T | the tool wall as a list |
| | I | the about page: your data, the licence, the source code (also on the welcome page and in the tool wall) |
| | B | throw the ball, when the dog has brought it (on a phone: tap the ball) |
| | H, J, K | the test clock: 4 hours, a day, a week later. Hidden until it is switched on: see below |
| | G | with the test clock on: the dog sets out, in turn with his ball, to Theo, for a walk |
| Order | Enter | compile (⌘ Enter or Ctrl Enter when the gap has several lines) |
| | Ctrl H | a hint: a nudge, then the name of the tool, then the solution |
| Order or project, after a compile that did not pass | Ctrl G | the compiler's own words: everything it said, with the line numbers of the code as it is seen. The same key hides them again. In a project, what it said at the tests that are not shown is left out |
| | Ctrl L | the lesson of the tool, once the order went wrong or a hint was taken. Enter or Esc leads back; what was typed stays. The order then counts as forgotten and comes back tomorrow (not on the first try with a new tool, where the key is there from the start) |
| | Esc | step away |
| | E | after the order is solved: change the line and compile again, as often as wanted, to see what else the compiler takes (on a phone: the button "try another answer"). What is tried then counts for nothing; hints and the lesson are not offered. Esc leads on |
| Project room | A D or ← → | walk; on to the right, past the doorway, leads back to the workshop (in the workshop: on to the left, past the passage, leads here). On a phone: tap the passage, a project, or the sign "Workshop" |
| | W, ↑, E, Space or Enter | open the project Theo stands at, if it is open |
| Project | ⌘ Enter or Ctrl Enter | compile and run the tests |
| Project, after a compile that did not pass | Ctrl B | "this should compile": report a bug of the compiler. Copies a report (all of the source that was compiled, with the hidden tests, what the compiler said, the exact compiler) and opens a new issue of the game on github.com to paste it into |
| Project, in the code | Enter | a new line, as far in as the line before, one step further after an opening brace. A closing brace at the start of a line goes back out by itself, and Backspace in the indentation takes one step |
| Project, in the code | Tab, Shift Tab | two spaces; with lines selected, the lines go one step in, with Shift one step out |
| Any code | ⌘ Z or Ctrl Z | undo; with Shift, or Ctrl Y: redo. On a phone: the two arrow keys at the end of the row of signs below the code |
| | Ctrl S | once the project is finished: show or hide a sample solution |
| | Esc | back to the room. The code stays as it is |
| Tool wall | ← → ↑ ↓, Enter | pick a tool Theo has and read its lesson (on a phone: tap the tool). From the lesson, Enter leads back and P starts a practice order. If an order for the tool is waiting, the look counts: that order then comes back tomorrow |
| | S, L | save the progress to a file, load it from a file |
| Welcome page | L | load the progress from a file |
| | X, then X | delete all progress |

## The test clock

To try the schedule without waiting, time can be moved forward. This is
hidden: a new game shows no keys for it, and the keys do nothing. Tapping or
clicking the **sign "Counter"** above the door **15 times within 20 seconds**
switches it on. From then on the keys H, J and K (on a phone: three buttons)
let 4 hours, a day or a week pass. Time that passes this way counts as time
away, added up since the last answer, so the workshop greets Theo as it would
after that long: four times "a week" shows the welcome after a month. The switch is part of the saved progress
(`testing`), so it stays on, also in a backup file. Deleting all progress
switches it off again. A save from before this rule keeps the test clock if
its clock had been moved.

## The version number

A small label in the lower right corner shows the version at all times, also
in front of a lesson, an order and the tool wall: for example `v0.27`. The
tool wall and the about page name it with its date. Nobody keeps the number
by hand: when the website is assembled, `spike/scripts/build-site.sh` writes
[src/version.js](src/version.js) anew, with `0.` and the number of commits.
A copy straight from the repository shows `dev`.

Beside it stands the link **GitHub**. It opens the repository on github.com
in a new tab; whoever wants to report a mistake finds the issues there. It
is the only link in the game itself that leads to another website, and
nothing is contacted before it is followed. The keyboard does not stop at
it, because Enter belongs to the game; the about page (key I) leads to the
issues. On a phone, while an order or a project is open, the link is still
shown but takes no taps: the keys below the code scroll beneath it. On a
touch screen the whole corner, link and version, is hidden while something
is typed into, which is while the keyboard is open: there every line above
the keyboard is needed for the code.

## How it is built

Plain JavaScript modules, HTML, CSS and SVG. There is **no build step**: the
files in this folder are what the browser runs. The only compiled part is the
C++ compiler, which comes from [spike/](../spike/).

| File | What it holds |
|---|---|
| [index.html](index.html), [style.css](style.css) | the page and its look; all sizes scale with the window |
| [src/main.js](src/main.js) | the game: walking, lessons, orders, the tool wall, keys |
| [src/schedule.js](src/schedule.js) | the rules of repetition; everything is derived from the log of answers |
| [src/save.js](src/save.js) | the saved data, its version and migrations |
| [src/version.js](src/version.js) | the version of the game that a player sees; written anew by the build |
| [src/content.js](src/content.js) | lessons and order templates for each skill |
| [src/orders.js](src/orders.js) | turns a template into an order, and an order into source text |
| [src/diagnostics.js](src/diagnostics.js) | reads the compiler's messages about an order: one message, what to change, and on request the compiler's own words |
| [src/explain.js](src/explain.js) | what a message of the compiler means and what to change, for orders and projects: the main teacher after a compile that failed |
| [src/probe.js](src/probe.js) | asks a check `a == b` that does not hold a second time, out of sight, to tell what it compared |
| [src/projects.js](src/projects.js), [src/room.js](src/room.js), [src/report.js](src/report.js) | the six projects with their tests and how a compile of one is judged; the project room; the report of a compiler bug |
| [src/compiler-args.js](src/compiler-args.js) | what the game adds to the compiler's arguments (the depth at which endless calls are stopped) |
| [src/editor.js](src/editor.js), [src/highlight.js](src/highlight.js) | the code view with its gap; syntax colours |
| [src/compiler.js](src/compiler.js), [src/compiler-worker.js](src/compiler-worker.js) | the compiler in its own thread |
| [src/theo.js](src/theo.js), [src/world.js](src/world.js) | Theo and the workshop, drawn live with the design language's own drawing code |
| [sw.js](sw.js) | the service worker that makes the game work offline |
| [about.html](about.html) | What players are told: no data is collected, the licence (GPL version 3 or later), where the source code is, and the parts made by others, with the exact version of the compiler and the commit of GCC it was built from. Opened with the I key: the game shows the page over itself, in a frame, so that Esc closes it at once and the game is not loaded again. Opened on its own, the page works as before |
| [fonts/](fonts/) | Patrick Hand for the text and JetBrains Mono for the code, both under the SIL Open Font License. Never Comic Sans or one of its relatives |

The game takes three things from other folders, so that each exists only
once: the list of skills from
[planning/curriculum/data/skills.mjs](../planning/curriculum/data/skills.mjs),
the drawing code from
[planning/design-language/tools/](../planning/design-language/tools/), and the
compiler from `spike/out/`.

## Checks

Run from the top of the repository. Node is needed, and `npm install` once
(it installs TypeScript, which is used only as a checker).

| Command | What it checks |
|---|---|
| `npm run check` | types in all game scripts (TypeScript reads the JSDoc notes) |
| `npm test` | the schedule, saving and migrations, the orders, what the game says about compiler messages, highlighting, and that the website gets every file the game loads |
| `npm run projects` | compiles the six projects with the WebAssembly compiler: the sample solution passes every test, the starting text fails the test that is shown, each flawed solution fails exactly the tests it should, and no project needs a tool that comes later than its opening |
| `npm run messages` | compiles about 240 typical wrong attempts ([tools/mistakes.mjs](tools/mistakes.mjs)) and checks what the game then says: no attempt passes, nothing of the compiler's inside reaches the player, no message of an order holds its answer, and for fifty of them the sentence itself. `-v` prints what the game says for each, `--raw` the compiler's output as well |
| `npm run orders` | compiles all orders with the WebAssembly compiler: each must pass with its answer and fail without it |
| `npm run all` | all five |
| `node game/tools/browser-test.mjs <address>` | plays the start of the game in a real browser with real key presses; see the head of the file for how to start the browser. With `phone` as the fourth word it plays at phone size with taps |

To play locally, serve the top of the repository with any static web server
and open `game/`. The service worker is left out on localhost unless the
address ends in `?sw`; to try offline use, build the site with
`spike/scripts/build-site.sh` and serve `spike/site/`.

`python3 game/tools/serve.py 8768 .` is such a server. It tells the browser
to ask again before it uses a copy it has kept; with a plain
`python3 -m http.server`, Safari on a phone goes on running old files for
hours after they were changed.

## Adding a skill

1. The skill is already in the curriculum. Add its lesson to `LESSONS` and its
   order templates to `TEMPLATES` in [src/content.js](src/content.js).
2. Give it a card in `CARD` in [src/world.js](src/world.js), and its corner a
   bench in `PLACES` if it has none.
3. Run `npm run all`.

## Several tabs

Every tab has its own copy of the saved data, and all tabs store in the same
place. So that a tab with an older copy never overwrites newer progress, no
tab just writes its copy (`Keeper` in [src/save.js](src/save.js)):

- Before a tab stores, it reads what is stored and brings the two together:
  every answer of either copy is kept, and the clock, the counts and the
  sitting are those of the copy that is further on.
- A tab is told when another tab stores, and takes that in at once. A tab that
  slept looks again when it is looked at.
- Deleting all progress, or loading it from a file, starts a game with a new
  number (`game` in the save). A tab that still holds the game before never
  writes into it: it starts again from what is stored.
- The save of a newer version of the game is never overwritten. A tab that
  runs an older game starts again, which fetches the newer game. If that is
  not possible (no connection), it says so and stores nothing.

## Changing the saved data

Raise `VERSION` in [src/save.js](src/save.js) and add a function to
`MIGRATIONS` that turns the previous version into the new one. Old saves are
then carried forward when they are loaded. Never change the meaning of an
existing field without a migration. A new field also needs its line in
`combine`, which says how the copies of two tabs come together.

The code of a project (`projects`, since version 5) is the one thing in the
save that the player wrote by hand. No migration may change it, and none may
drop it: a project that is taken out of the game keeps its entry. Of two
tabs, the copy that was edited last is kept; a project finished in one of
them is finished.
