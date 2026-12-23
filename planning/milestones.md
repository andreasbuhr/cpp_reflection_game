# Milestones

Status: first draft. The order is by what blocks what, not by size. No dates
are attached.

## Decisions that shape all milestones

| Decision | Consequence |
|---|---|
| The player is a professional C++ developer, fluent in C++17 | Nothing up to C++17 is explained. Everything newer that reflection code needs is taught. |
| Desktop and phone | On a desktop a keyboard and a large screen are assumed, and everything works without a mouse. On a phone, held upright, taps stand in for the keys. (Until 2026-12-21 the decision was "desktop only".) |
| No connection is needed after the first load | The game, the compiler and the headers are kept by the browser. All later visits work offline. |
| No server, no tracking | Static files only. All progress stays in the browser. |

## Overview

| | Milestone | Result |
|---|---|---|
| 1 | The list of skills | What the game teaches, in which order |
| 2 | The puzzle format | How one puzzle is written, varied and checked |
| 3 | The technology | What the game is built with; an empty game that loads and works offline |
| 4 | Screen and first five minutes | What the player sees, and how a newcomer reaches the first solved order |
| 5 | The first slice | The first 16 skills, playable for a week |
| 6 | The whole workshop | Every skill, every card |
| 7 | The hour and the pull | Commissions, surprises, the welcome, sound |
| 8 | Release | Tested, licensed, published |

Milestones 2, 3 and 4 do not depend on each other and can be worked on in any
order once milestone 1 is done.

## Where things stand

Milestone 1 has its first draft. After it a **prototype** was built in one go,
to have something to play before deciding more: see [game/](../game/). It
touches four milestones without finishing any of them:

| Milestone | What the prototype settles | What is still open |
|---|---|---|
| 2 The puzzle format | Templates with variations, four forms, three steps of hints, every order compiled by a tool | Whether the forms and the wording teach well; nobody but the author has played |
| 3 The technology | Plain JavaScript without a build step, SVG drawn live, an own small editor, the fonts Patrick Hand and JetBrains Mono shipped with the game, saved data with a version, offline by service worker | A migration that has actually run (there is only version 1); the size of the first download; Safari and real phones (Chromium and Firefox were tried, at desktop and at phone size), and what to do about Safari deleting stored data after seven days without a visit |
| 4 Screen and first five minutes | Seen from the front; since 2026-12-22 one long workshop that the view follows, chosen over a second room, with a bench for each of the fourteen areas; welcome, first lesson, first order | Whether a newcomer finds the way without help |
| 5 The first slice | The first 16 skills with 301 orders, the schedule, tiers, the cap, the back room; since 2026-12-22 a second batch (28 skills, 506 orders) a third (40 skills, 825 orders) a fourth (52 skills, 1047 orders) a fifth (64 skills, 1273 orders) and a sixth, the last: all 76 skills with 1616 orders | A week of real play; the numbers of the schedule |
| 7 The hour and the pull | Since 2026-12-22 the welcome: Theo walks in, and the tool wall greets him, the warmer the longer he was away (four steps, described in [Coming back](gameplay/README.md#coming-back)); after a week or more the first two orders are the easy ones. Since 2026-12-23 the project room: six larger tasks with hidden tests, one more for every ten tools ([The project room](gameplay/README.md#the-project-room)) | Commissions in the form first planned (one per corner), surprises, sound, the time after three months; whether the welcome is felt as warm, which only people who come back can tell |

## To do

Nothing is open here at the moment. Four points that Andreas asked for on
2026-12-22 were built the same day:

1. **Version number.** A label in the lower right corner, in front of
   everything, shows the version at all times. The build writes the number:
   `0.` and the count of commits.
2. **Author.** "by Andreas Buhr" stands small under the title of the
   workshop, and in the footer of the tool wall.
3. **Time shift for testing.** Off by default. 15 taps on the sign "Counter"
   within 20 seconds switch it on; that is stored with the progress (the
   saved data went to version 2 for it).
4. **Tool symbols that explain themselves.** The sheet of a lesson shows the
   card of the tool large, with a list of what is to be seen on it.

## 1. The list of skills

**Goal:** every skill the counter repeats, what each one builds on, and where
each of the 252 tool cards belongs.

**Done when:**
- every skill has a name, one sentence on what the player can do afterwards,
  the skills it builds on, and an example that the real compiler accepts;
- every one of the 252 functions is either taught by a skill or collected in
  a family that a skill carries;
- the skills are in an order in which nothing is used before it is taught;
- the estimate of the pace in the [gameplay note](gameplay/README.md) is
  redone with the real count.

**Result:** [curriculum/](curriculum/README.md). First draft done; see its
open questions.

## 2. The puzzle format

**Goal:** a way to write puzzles as templates, so that one skill gives many
different orders.

**Done when:**
- a format exists for the task text, the parts that vary, the visible checks,
  the three hints, the form (predict, fill, fix, write) and the skill trained;
- a tool turns a template into concrete orders and compiles each of them, the
  intended answer included, with the real compiler;
- it is decided which part of a compiler message the player sees, tried on
  real wrong answers;
- the rule for typing slips is decided;
- the language of the game's texts is decided (English only, or German too);
- three skills from milestone 1 have complete templates as a proof.

**Depends on:** 1.

## 3. The technology

**Goal:** the decisions about what the game is made of, proven by an empty
game.

**Done when:**
- it is decided what the game is written in and how it draws;
- the editor is decided and tried: a coding font with ligatures whose licence
  allows shipping it, syntax highlighting, auto-indent, no other assistance
  (what the editor does about indentation, and undo, is written down in
  `gameplay/README.md`, "Typing code");
- the format of the saved data is written down, with a version number and
  one migration that was actually run;
- a page loads, compiles a typed line with the compiler in the browser, saves
  a record, and does all of it again with the network switched off;
- the size of the first download is measured.

**Depends on:** nothing. The compiler part exists already in `spike/`.

## 4. Screen and first five minutes

**Goal:** what the player sees, and the way in.

**Done when:**
- the view of the workshop is decided (from the side or from above) and its
  floor plan is drawn with all corners;
- the layout of the screen is drawn for walking, for the counter and for a
  bench: world, order slip, editor, compiler message, nearest goal;
- it is decided how the pictures of the design language appear during play;
- the first sitting is written out step by step, from an empty screen to the
  first dance, for a player who has never seen `^^`;
- the way a new tool is introduced at its bench is written out for three
  different skills;
- Theo is drawn from the side, if the chosen view needs it.

**Depends on:** 1.

## 5. The first slice

**Goal:** the smallest version worth playing, to find out whether the loop is
fun.

**Done when:**
- the first 16 skills are playable, up to the first real program (an
  enumerator gives its own name): the counter, the benches they need, and
  walking between them;
- the schedule, the tiers, the cap and the first-try run work;
- Theo walks, reflects, dances and shrugs;
- progress survives closing the browser, and the game runs offline;
- it was played for at least a week by at least one person, and what was
  learned from that is written down.

**Depends on:** 2, 3, 4.

## 6. The whole workshop

**Goal:** everything from milestone 1 is in the game.

**Done when:**
- every skill has templates in all the forms that suit it;
- all corners are open in the order of the curriculum;
- the tool wall shows all 252 cards, and rare cards can be collected at the
  free bench;
- the back room works;
- the pace was checked against real play.

**Depends on:** 5.

## 7. The hour and the pull

**Goal:** what makes the player stay and come back.

**Done when:**
- every corner has its commission;
- the welcome is built, and it is decided who greets Theo;
  (done 2026-12-22: the tools on the wall greet him, with bubbles after a month)
- surprises exist and it is decided what they bring;
- sound exists and can be switched off;
- it is decided what the game offers after about three months, when the
  daily orders thin out.

**Depends on:** 5. Can overlap with 6.

## 8. Release

**Goal:** other people can play it.

**Done when:**
- it was tested in the current desktop versions of Chrome, Firefox and
  Safari, on an iPhone and an Android phone, and on a slow machine;
- the first load was measured over a real network;
- the repository's own code has a licence, and the licences of the compiler,
  the headers and the font are shown in the game;
  (done 2026-12-22: GPL version 3 or later, shown on the game's about page
  together with what happens to the player's data)
- an update was published and a player with old saved data kept everything;
- the game is published on GitHub Pages.

**Depends on:** 6, 7.

## Outside the milestones

- Tablets, and phones held on their side.
- Accounts, synchronising between devices, rankings.
- Other compilers than GCC.
