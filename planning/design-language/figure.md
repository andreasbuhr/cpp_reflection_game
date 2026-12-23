# The figure

Status: first draft, for review. The figure is called **Theo**.

<img src="symbols/figure/anatomy.svg" alt="The figure with its parts named">

Theo is a drop of soapy water that works in the workshop. Bubbles are made
of soap, so the one who blows them is made of it too.

Its eyebrows are its most striking feature: thick and bushy, with wiry
hairs that stand up and fan outwards, a few of them grey. They are not
attached to its head. At rest they lie on the forehead. When it looks closely
at something they fly up and become two carets: `^^`.

<img src="symbols/figure/operator.svg" alt="The figure, its face, and the ^^ operator">

So the first operator of the game and the face of the game are the same
drawing. The small face in the middle is the compact form, used wherever the
operator needs an icon.

## What it does in the game

Theo is the player. You walk around the workshop as Theo, and what you type,
Theo does. How the game is played is described in the
[gameplay note](../gameplay/README.md).

| You | Theo |
|---|---|
| walk | walks |
| start typing | puts a hand to its chin and lowers its eyebrows |
| type `^^X` and it compiles | raises its eyebrows at `X` and blows a bubble around a copy of it |
| get it wrong | is startled, shrugs, then makes a fist: again |
| solve a puzzle | dances |

The alternative is a companion who stands next to an unseen player. That
would make the dance a reward given by someone else. As the player, the dance
is your own.

## The `^^` moment

<img src="symbols/figure/reflect.svg" alt="Animation: the figure blows a bubble around a copy of the int tile">

<img src="symbols/figure/storyboard-reflect.svg" alt="The same, frame by frame">

1. Theo looks at the tile.
2. It gathers itself: a small squash.
3. The eyebrows leave the head.
4. They snap into two carets above it, overshooting a little. The wand goes up.
5. A bubble swells from the wand, and a copy of the tile appears in it.
6. The bubble grows to full size.
7. It floats free. Theo watches it go.
8. The tile is still where it was. The bubble holds its symbol.

The tile never moves. That is the point of the picture: `^^` does not take
the thing, it makes a bubble about it.

## Expressions

<img src="symbols/figure/expressions.svg" alt="Nine expressions">

Everything is said with three parts: eyebrows, eyes, mouth. The eyebrows do
most of the work, because they are the part the player should come to watch.

| Eyebrows | Meaning |
|---|---|
| bushy arcs on the forehead | at rest |
| two carets above the head | `^^`: reflecting, or sheer joy |
| slanted down towards the middle | thinking, determined |
| slanted up towards the middle | not yet |
| one caret up, one at rest | curious; also the eyebrow wave |

Raised carets are reserved for `^^` and for celebration. Theo never raises
them for anything else, so the shape keeps its meaning.

## Poses

<img src="symbols/figure/poses.svg" alt="Eight poses">

The wand is only in the hand while a bubble is being blown. A bubble is
carried above the head with both hands, never popped. A new tool is held up
on its card before it flies to the tool wall.

## Dancing

The request was a figure that dances and jumps after every solved puzzle and
gives a lot of positive emotion. With spaced repetition there are very many
solved puzzles, so the dance has to stay fresh and must never be in the way.

There are four moves. Each is under a second and a half and can follow any
other.

| Move | &nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp; | Length |
|---|---|---|
| **The eyebrow wave.** The signature move. The eyebrows hop above the head one after the other while Theo looks up at them. | <img src="symbols/figure/brow-wave.svg" width="150" alt="Animation: the eyebrow wave"> | 0.8 s |
| **The jump.** Crouch, leap, arms up, sparkles. The eyebrows fly higher than the body and land a moment after it. | <img src="symbols/figure/jump.svg" width="150" alt="Animation: the jump"> | 1.2 s |
| **The wiggle.** Hips, arms and eyebrows swing from side to side. | <img src="symbols/figure/wiggle.svg" width="150" alt="Animation: the wiggle"> | 0.8 s |
| **The spin.** One turn on the spot. | <img src="symbols/figure/spin.svg" width="150" alt="Animation: the spin"> | 0.8 s |

Frame by frame:

<img src="symbols/figure/storyboard-jump.svg" alt="The jump, eight key frames">
<img src="symbols/figure/storyboard-wiggle.svg" alt="The wiggle, eight frames">
<img src="symbols/figure/storyboard-brow-wave.svg" alt="The eyebrow wave, eight frames">
<img src="symbols/figure/storyboard-spin.svg" alt="The spin, eight frames">

How much dancing there is depends on what was achieved.

| What happened | Dance | Length |
|---|---|---|
| A repeat puzzle solved, tier unchanged | One move, picked at random, never the same twice running | about 1 s |
| A tool earned (bronze) | Jump, two wiggles, eyebrow wave | 3.6 s |
| A tool raised to silver | Jump, spin, wiggle, eyebrow wave | 3.6 s |
| A tool raised to gold | Every move, in a shower of bubbles | 5.6 s |

| A new tool | Gold |
|---|---|
| <img src="symbols/figure/celebrate.svg" width="220" alt="Animation: the dance for a new tool"> | <img src="symbols/figure/celebrate-gold.svg" width="220" alt="Animation: the dance for gold"> |

The silver dance is described but not drawn.

### Rules for the dance

1. **It never blocks.** The next puzzle is ready underneath. Any key ends the
   dance at once, and that key counts as typed: nobody has to press a key
   just to dismiss joy.
2. **Short by default.** A second for the everyday case. The long dances are
   rare by construction, because a tool changes tier only three times.
3. **Variety from few parts.** Four moves in random order, not one long clip.
   More moves can be added later without changing the rule.
4. **The eyebrows always take part.** In every move at least one is up.
5. **Reduced motion.** If the system asks for less motion, the dance is one
   still pose (arms up, eyebrows up) held for a second. The animated pictures
   in this folder are built to fall back to one still frame in that case;
   that fallback has not been tested.

## A wrong answer

<img src="symbols/figure/not-yet.svg" width="180" alt="Animation: startled, a shrug, then a fist">

<img src="symbols/figure/storyboard-not-yet.svg" alt="The same, frame by frame">

Two seconds: startled, a shrug with a drop of sweat, then eyebrows down and a
raised fist. It ends looking forward. Theo is never sad for long, never
shakes its head at the player, and never repeats the reaction while the
player is already typing the next attempt.

## Standing, walking, waiting

| Standing | Walking | While you type |
|---|---|---|
| <img src="symbols/figure/idle.svg" width="170" alt="Animation: standing"> | <img src="symbols/figure/walk.svg" width="170" alt="Animation: walking"> | <img src="symbols/figure/think.svg" width="170" alt="Animation: thinking"> |

While the player types, Theo is calm on purpose: a slow sway and three dots.
The editor has the attention then, not the figure.

## Tricks, when nothing happens

When nobody has touched the game for a few minutes, Theo passes the time. He
does one of three tricks, and then stands again.

| Juggling | Skipping a rope | Reading |
|---|---|---|
| <img src="symbols/figure/juggle.svg" width="170" alt="Animation: Theo juggles three balls"> | <img src="symbols/figure/skip.svg" width="170" alt="Animation: Theo skips a rope"> | <img src="symbols/figure/read.svg" width="170" alt="Animation: Theo reads a book"> |
| Three balls in a cascade. They fly around the head, so the face stays free, and the eyes follow the highest one. At the end all three are caught. | One turn of the rope per jump. The rope goes up behind Theo and comes down in front of him. At the end it hangs from one hand. | Line by line. Then something happens in the book: the eyebrows fly up, Theo laughs, and turns the page. At the end the book is shut. The title on its cover is `^^`. |
| 6.7 s | 6.7 s | 8.7 s |

1. **Only in the quiet workshop.** A trick starts after two to five minutes
   without a key, a tap, a click or a turn of the wheel, the time picked at
   random, and only while Theo stands in the workshop: not beside an order or
   a lesson, not with the tool wall open, not during a welcome, and not in a
   window that is out of sight.
2. **Any input ends it at once.** The key or tap then does what it always
   does: nobody has to press a key just to end a trick. The things Theo used
   are gone with the trick.
3. **Never the same twice running.** The next trick is one of the other two.
4. **Reduced motion.** If the system asks for less motion, there are no tricks.
5. **The things are drawn with the frame.** A move can draw before the figure
   (the rope behind Theo) and in front of it (the balls, the book).

## The mouse

Theo is not alone in the workshop. Seldom, a small grey mouse runs through it.

<img src="symbols/figure/mouse.svg" alt="The mouse: running, sitting up to sniff, startled, and its size beside Theo">

1. **Seldom, and not on cue.** Every four to twelve minutes, the time picked
   at random. It does not wait for a quiet moment as the tricks do; it comes
   when it comes, if the workshop is to be seen then. If it is not, the mouse
   tries again a few seconds later.
2. **A run is short.** In from one side of what is in view, a stop or two to
   sit up and sniff, and out again: across, or back the way it came. Five to
   ten seconds. It stops a little away from Theo, not behind him.
3. **It runs along the foot of the wall**: in front of the benches and the
   counter, behind Theo.
4. **Theo sees it.** While he stands, his eyes follow it.
5. **It is shy.** If Theo walks up to it, it hops and is off, away from him,
   at twice its speed. Theo standing near does not scare it.
6. **It means nothing.** No reward, no task, no count of how often it was
   seen. It is gone at once when an order, a lesson or the tool wall opens.
7. **Reduced motion.** If the system asks for less motion, there is no mouse.

## The dog

A golden retriever lives in the workshop. He is very old, very lazy and very
slow, and his muzzle has gone white.

<img src="symbols/figure/dog.svg" alt="The dog: asleep in his bed, getting up, walking, nose to the floor, wagging, with his ball, and his size beside Theo">

1. **Most of the time he lies in his bed.** The bed stands beside the counter
   and its door, where Theo comes in: an old blue basket with a cushion and a
   patch. He sleeps, and his back rises and sinks. An old, filthy tennis ball
   lies in the bed beside him.
2. **Seldom he gets up.** Every ten to twenty-five minutes that the game is
   on screen. The first time is counted from a random point of such a pause,
   so that a sitting of five minutes has its fair chance: about one sitting
   in three sees him get up at all. He gets up as an old dog does, the front
   first and then the rear, and lies down the other way round.
3. **Mostly he walks around.** Six times in ten: to a place in view, not far
   from his bed, a sniff at the floor, perhaps a second place, and back.
4. **More seldom he comes to Theo.** Three times in ten: he walks up to him,
   stops beside him, looks up, wags his tail with his tongue out, and goes
   back to bed. A Theo who walks away is followed for forty seconds; then the
   dog gives up.
5. **Very, very seldom he brings his ball.** About once in eight outings, which
   is once in about two weeks at two sittings a day. He takes the ball from his bed, carries it
   to Theo, puts it down in front of him and waits, wagging. Then the ball
   can be thrown: a tap on the ball, the button in the prompt, or B. Theo
   bends down, takes it and throws it away from the dog, not further than can
   be seen. The dog looks after it, walks to it, takes it up, carries it to
   his bed, puts it in its place and lies down. If nobody throws it within
   forty-five seconds, he takes it home again.
6. **He is slow.** 46 units a second; Theo walks seven times as fast. Fetching
   a ball takes him twenty to thirty seconds. Nobody has to wait for him:
   everything else goes on.
7. **He walks where the mouse runs**: in front of the benches, behind Theo.
   Theo's eyes follow him while he is up.
8. **He is glad when Theo is back.** With every welcome his tail thumps in
   the bed. After a week or more he gets up and comes to Theo.
9. **He means nothing.** No reward, no task, no count. He does not go out
   while an order, a lesson or the tool wall is open, or when Theo is far
   from the bed; then he goes a little later.
10. **Reduced motion.** If the system asks for less motion, he sleeps and that
    is all.

## How it is drawn

- **Body:** a drop with a curl on top, wider below the middle. Not round: the
  circle belongs to bubbles.
- **Eyebrows:** a thick ink stroke each, the heaviest line on the figure,
  with fine hairs along its upper edge that lean outwards and grow longer
  towards the outer end, where they form a tuft. About one hair in five is
  grey. The underside stays clean, and a raised eyebrow keeps its inner
  stroke almost bare, so that it still reads as a caret. Below 45 pixels
  the hairs are left out and only the stroke remains.
- **Eyes:** two ink dots. **Cheeks:** two soft blush marks.
- **Arms and legs:** single ink lines. **Hands:** mittens in the body colour.
- **Boots:** dark brown, the only dark shape, so the feet read on any floor.
- **Motion:** the body squashes and stretches, the curl sways against the
  movement, and the eyebrows lag behind: they leave last and land last.
- **Line:** each frame is drawn afresh, so the outline trembles slightly from
  frame to frame, as in hand-drawn film.

<img src="symbols/figure/palette.svg" alt="The three colours of the figure">

Orange is used for nothing else in the design language. To free it, the
"second type" tile changed from peach to a deeper teal: both tiles are types,
so both are teal.

<img src="symbols/figure/sizes.svg" alt="The figure at 24, 32, 48, 64 and 96 pixels">

The raised eyebrows can still be made out at 24 pixels. The mouth cannot; below 32
pixels the figure speaks with eyebrows and posture only.

## Open questions

1. **The eyebrows in motion.** The hairs are drawn afresh in every frame, so
   they bristle while Theo moves. Whether that is lively or restless was
   judged from the animations here only, not in play.
2. **The dance and the first-try run.** The gameplay note lets the dance
   grow while orders are solved at the first try. The table of dances above
   does not show that yet.
3. **Front view only.** The view of the world (from the side, from above) is
   not decided. A side view of the walk will be needed either way.
4. **Sound.** A dance wants a sound. None is designed, and sound must stay
   optional.
5. **Does it get old?** The four moves were not tested over a long session.
   That can only be answered by playing.
6. **Frame rate.** The pictures here run at 8 to 10 frames a second. The game
   can interpolate the same poses more smoothly; whether it should is a
   matter of taste. The trembling line suits the low rate.

## Files

Everything under `symbols/figure/` is generated.

| File | Role |
|---|---|
| [tools/figure.mjs](tools/figure.mjs) | Draws the figure from a pose: eyebrows, eyes, mouth, squash, lean, hands, feet |
| [tools/figure-sheets.mjs](tools/figure-sheets.mjs) | The moves as lists of poses, and the sheets and animations made from them |
| [tools/mouse.mjs](tools/mouse.mjs) | Draws the mouse: running, sitting up, startled |
| [tools/dog.mjs](tools/dog.mjs) | Draws the dog from a pose (front and rear up or down, the head, the step of the walk, the tail), his bed and his ball |

The animations are single SVG files that play by themselves, also in the
GitHub view of this page. They were viewed in Chromium only.
