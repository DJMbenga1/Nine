# The Great Mysteries: clue plan

Planned backward from the final puzzle, so that every step uses something the player was shown earlier.
This is a design document and it gives everything away.

**Built now:** The Fourth Bell, The Three Copyists, The Missing Constellation, The Sleeping Automaton, The Other Practitioner,
The Tenth Ink and The Last School, which is all of them, open to everyone. The third and fourth open The Firmament and The Scribe. To try either without finding it, add `?found` to
the address and both appear in the cabinet. The mystery relics (The Black Key, The Unclosed
Door and the rest) already exist as ordinary relics; nothing locks them yet.

## Rules that do not bend

1. There are nine formations. No secret adds a tenth. "Constellation" is dropped.
2. Only The Unclosed Door makes use of leftover actions. No other device, board or puzzle does.
3. Nobody waits. No clue depends on the clock, the date or the number of days played.
4. Nothing can be missed for good. A clue once seen is kept and can be looked at again.
5. No clue depends on luck. If a step needs an Omen, a relic or a color, the player can call for it.
6. Everything needed is in the game.
7. Every sound clue can be seen, every color clue has a shape, and everything touched can be reached by keyboard.
8. Every discovery changes something permanently.

## The final puzzle, and what it needs

The First Lesson teaches one thing: three blue stones make a mill, sliding the middle one inward breaks it,
and sliding it back scores a Restoration. The last puzzle is that lesson again, with one move left for
someone else.

1. Downstairs, the tablet with the tenth square is laid on the examination table.
2. The star chart is laid under it. South on the chart is the empty side of the table.
3. The Scribe is filled with ash ink. Its strip holds three circled placements: the three blue stones of
   The First Lesson. Turning the handle draws them. In ash, they do not fade.
4. The mill stands and scores nothing. Every stone on the table so far was drawn by the Scribe. The player
   has not yet moved.
5. The player slides the middle stone inward. The fourth bell rings.
6. Sliding it back resets the page. The answer is to stop there and push the page across the table.
7. The view turns. Someone on the far side slides the stone back. RESTORATION, with the sound from the first
   day. The Shopkeeper: "There. That was my first lesson, too."

| The player must already know | Learned in | Shown again in |
|---|---|---|
| Where the table is, and what the fourth bell sounds like | The Fourth Bell | Every trip downstairs |
| That one picture can have two histories, so a move left undone means something | The Three Copyists | The Book of Disputes |
| Which way the chart faces, and that south is the empty side | The Missing Constellation | The Firmament's plate |
| That circled placements come back | The Sleeping Automaton | Every Measure with the Scribe |
| How to leave a move for someone, and push the page over | The Other Practitioner | Every letter |
| That ash shows what was drawn there before | The Tenth Ink | Ash sight |

Step 6 is the only new idea, and the letters have asked for it twice by then. Nothing is lost by getting it
wrong. After three resets, the blue pencil margin at the front of the Codex glows: "Try moving the middle
stone back." It is true, and it does not say who should move it.

## Order

The Fourth Bell, The Three Copyists and The Missing Constellation can be started first and in any order.
The Sleeping Automaton needs the examination table. The Other Practitioner needs the table and the copyists'
handwriting. The Tenth Ink needs the table and an Attempt continued Beyond the Ninth. The Last School needs
all six and the ninth page of the Shopkeeper's drawer.

---

## I. The Fourth Bell

**Built.** Play it from the study: no address flag is needed.

**Where it starts:** the bell by the board, its clapper bound with string and a paper tag on the end. It hangs
on the closing record of a lost Attempt and, so that nobody has to lose to see it, in the Codex under Devices.
The Carillon has three bells and a bare second hook in both editions (the engraved one used to have four).
The study's own three bells hang on the wall panel behind the desk, on the same uneven spacing.

| Step | What the player sees | What they do | What tells them it worked |
|---|---|---|---|
| 1 | A paper tag on the bound bell | Turn the tag over | Five bells in a row, by size and number: XII, VI, VIII, VI, XII, then an empty hook and a question mark |
| 2 | Three bells in the study, marked XII, VIII and VI, with a bare hook between the first two | Ring the row on the tag | A fourth, lower note answers from under the floor, and the panel below the bells comes ajar |
| 3 | A board inlaid inside the panel: three red circles down one side, three blue squares down the other | Set the study's own red and blue stones the same way | The low door opens on a stair |

A wrong ring costs nothing: only the last five count. Stones already lying in the figure when the bell answers
are accepted. The bells' weights are 12, 9, 8 and 6, the old Pythagorean set, so the missing one is IX.
Everything can be done from a bar of keys that appears when the study is reached by keyboard.

**Leads to:** the examination table, and the sound used in step 5 of the final puzzle.
**Changes:** the Downstairs Workshop stays open. The string is gone from the Codex bell. The Shopkeeper offers Reservation. The cabinet, the table and the other
counter are below, with the bell marked IX. The chair at the other counter is a little farther out each visit.

## II. The Three Copyists

**Already in the game:** three hands in the Codex margins (brown, red and blue pencil), and the exchange
"Prop. III is wrong." "It is right. You drew it wrong."

**Fix.** Proposition III is already drawn, as a Bridge. The quarrel about an Exchange and a Restoration has
to be a new one. Call it Prop. VI, on a loose slip like the tenth board, so the drawn page stays as it is.

**Fix.** The quarrel only works if the outer mill was formed during that Measure. Checked in the engine:

| How it starts | Slide in | Slide back | Slide in again |
|---|---|---|---|
| The outer mill was formed this Measure | Exchange | Restoration | Restoration |
| The stones were simply set out | Simple Mill | Exchange | Restoration |

So the paper board must have the player *place* the third outer stone. The slip says so: "Begin with two."
The second row is worth using too. It is the answer to a later proposition, "Same stones, same moves,
different words." `tests/two-histories.test.ts` keeps both rows true.

| Step | What the player sees | What they do | What tells them it worked |
|---|---|---|---|
| 1 | Squares, circles and arrows in the margins, nine of each | Match a mark on one page to the same mark on another | The quill in the study drips brown |
| 2 | Touching the quill leaves only one hand visible. Each hand is also named, and has its own mark | Read each hand alone | Each becomes a numbered list |
| 3 | Brown says where the stones stand, red what they are, blue what happened just before | Lay the three pages together | The whole position appears on a paper board |
| 4 | Prop. VI: "An Exchange." "A Restoration." | Play it in, back and in again | Both notes are ticked, in both colors |
| 5 | A blank line under the quarrel | Write with the quill | The same black note is found on the first page of the Codex, already old |

**Leads to:** the idea that a position has a history. **Changes:** The Book of Disputes, the fourth
handwriting and a replay of the player's best actions.

**As built** (`src/copyists.ts`, `src/copyistView.ts`, `src/art/copywork.ts`):

- The 27 marks stand beside entries that are never locked: squares by places, circles by natures, arrows by
  things that happen. Any two of one hand match. The quill can also be touched from the study's keyboard bar.
- The nine pages are nine positions, one to each number of the Geometer's order, and between them they show
  every formation. The other two left their pages in orders of their own, so the pages are matched by eye.
  Exactly one arrow fits each position. The Geometer's third page was drawn upside down and has to be turned:
  "Prop. III is wrong" now stands beside the Bridge.
- Only Prop. VI is needed to go on. The other eight are counted.
- Prop. V is the "simply set out" position, where nobody argues, because nobody asked what came before.
- The player may write their own black line, or keep the one offered. The Shopkeeper has a cover ready. The
  fourth name on it may be left blank. The bound pages are on the examination table.
- The Book of Disputes (`src/game/disputeList.ts`, played by `src/game/disputes.ts`) runs on the game's own
  scorer. All 27 problems were searched to the end: none can be settled in fewer actions than it gives.
  `tests/three-copyists.test.ts` keeps an answer to each. Page 28 is blank, for the player. Until The Last School was built the
  paper table was also dealt the Scribe's opening ink, unseen. That is gone, and the green stone "What the Mirror Saw"
  had been borrowing from it now stands on its board.
- The fourth handwriting writes a note on any Codex entry, whenever the quill is in black.
- The nine best scoring actions are kept from now on for everyone (`src/bestActions.ts`), and shown once the
  pages are bound. Actions in The First Lesson, or with the debug panel open, are not kept.

## III. The Missing Constellation

**Already in the game:** the Astrolabe's "nine unfamiliar stars"; the compass, armillary and window in the
study; the Formation Ledger.

**Fix.** The old solution made a square of nine with Exchange in the center. It pointed at a board that no
longer exists. The answer now has to be The Firmament: three rings that turn, crossed by four fixed lines.

The nine stars are the nine formations, three to a ring, in the order of the Ledger:

| Ring | West line | North line | East line | South line |
|---|---|---|---|---|
| Outer | Simple Mill | Restoration | Linked Mill | empty |
| Middle | Double Mill | Exchange | Bridge | empty |
| Inner | Reflection | Spectrum | Perfect Ring | empty |

Nine stars fill three lines. The fourth is empty. That line is the missing constellation, and it is missing
because it is where the other person sits.

| Step | What the player sees | What they do | What tells them it worked |
|---|---|---|---|
| 1 | The first time a formation scores, a star lights in the study window and on the Astrolabe | Work out which star is which. The Ledger shows each star once lit | The compass stays pointing south |
| 2 | With all nine lit, the window shows three faint circles, out of line | Touch a red, blue or green stone in the study: one circle turns, always the same one, always the same way | An arrow on each circle, in its stone's shape and color |
| 3 | Three circles, four fixed lines, a compass pointing south | Turn them until nine stars fill three lines and the south is empty | Each line rings as it fills. The empty one gives a low note |
| 4 | The back of the Orrery's largest disc has the same three circles | Lay the chart on it | The panel behind the six boards slides open |

The compass is what makes the answer unique. Without it, four turns of the whole sky would work. Step 2 also
teaches the board's one rule before the player owns it.

**Leads to:** the chart, and south as the empty side. **Changes:** The Firmament and the Celestial Study.

**As built** (`src/constellation.ts`, `src/constellationView.ts`, `src/art/skywork.ts`):

- A star lights the first time a formation scores in any Attempt. The First Lesson and the debug panel do not
  count. Formations in the player's saved best actions are credited. The study says when there is a new star.
- The Codex's Astrolabe has "Look at the outermost ring": nine places, named once lit. The Ledger marks each
  lit formation with its star. Stars that belong on one line have the same number of points: four, five, six.
- With all nine lit, pressing the window opens it close to, with a compass and three stones on the sill. The
  stones on the old board turn the sky as well. Phones and the keyboard have a key for the window.
- The window's own bars are the four lines. Of 512 positions four fill three lines, and one has the south
  empty. A wrong side is named, beside the compass. It takes ten touches from the start, in any order.
- The low note for the empty line is the fourth bell.
- The Orrery's disc hangs in the seventh place in the cabinet of boards, where everyone can reach it. The
  room called The Orrery has to be earned, so nothing depends on it. The disc has nine pins and one worn line
  with none. The chart comes out turned, and is laid with its empty side toward the player.
- The chart stays on the examination table and in the Codex, beside The Firmament. On its back: "Three to a
  side. We never filled the fourth. We thought somebody might come."
- The Firmament joins the cabinet, the Codex and the table of Degrees. It is never closed on the ladder.
- The Celestial Study is put up and taken down at the window.

## IV. The Sleeping Automaton

**Already in the game:** the keyhole and quill in the Automaton's art; "No key for it has ever been found";
the Shopkeeper's missing hour and "a small brass key with a seven on it".

**Fix.** The old clue was to repeat three colors backward. The Scribe no longer works that way, so the puzzle
would have taught the wrong thing. The clue now teaches the Scribe's real rule.

| Step | What the player sees | What they do | What tells them it worked |
|---|---|---|---|
| 1 | After each Measure with the Automaton, its eyes rest in turn on three points where stones were placed | Notice they are always placements, never slides | In the study, touching the portrait closes its eyes |
| 2 | With the portrait asleep, the Automaton writes on a paper strip: a small board, three circled points, and II, IV, VI | Next Measure, set those colors on those points with the second, fourth and sixth placement or slide | Each match gets a tick |
| 3 | A slip falls from its mouth: a sleeping man, a keyhole, the mark of Dormancy | Use The Black Key on the small Dormancy mark under the plinth | "Would you like me to read it back?" |
| 4 | It reads back three placements, on the study board. A brass key with a seven is under the portrait | Fit it to the plinth | The head opens. The Scribe was inside |

A wild stone matches any color. An unmatched strip stays until it is done, in any later Measure. The Black Key
can always be asked for in the Workshop once step 3 is reached, so nobody waits for it to be offered.

**Leads to:** circled placements coming back. **Changes:** The Scribe, and Measure Replays. The Shopkeeper
has his hour back and stops asking.

**As built** (`src/automaton.ts`, `src/automatonView.ts`, `src/measures.ts`):

- The head is seen face to face from "Look closer", in the Workshop after a Measure with the Automaton and in
  the Codex at any time. It always shows the step the player is on, so nothing has to be remembered.
- The Automaton writes down placements only: the first three made on different points. A Measure finished in
  fewer shows nothing.
- The portrait answers once the eyes have been seen. From the second Measure on, the Shopkeeper says that it
  will not write while the portrait is looking. In the engraved edition the sitter is a cat, so no clue says
  who is in it.
- The strip's marks lie on the board during a Measure, each with its numeral. A tick stays over later Measures
  and Attempts. A strip belongs to its board; finishing a Measure on another board writes a new one.
- The Black Key is lent at any Workshop, for nothing, or the player's own is used. Neither spends a use.
- It reads back the first mill of the First Lesson, blue, with the middle stone last. The final puzzle begins
  with the same three. It is shown on the page, not on the board in the study, where the stones are the player's.
- Measures on paper: once the head is open every Measure is written down, with any device. The latest nine are
  there and nine more can be kept. They are read at the examination table, or from The Scribe in the Codex.
- At Degree VIII the Shopkeeper no longer asks about his key.

## V. The Other Practitioner

**Already in the game:** "We saw your light from here"; the saucers of water that show other counters; the
blue pencil hand; the last page of the drawer, "From the other side, someone draws a door."

| Step | What the player sees | What they do | What tells them it worked |
|---|---|---|---|
| 1 | A small white stroke beside some Afflictions, one groove further on each Measure | Turn the closing record over | The same strokes, upside down, make a second game |
| 2 | An envelope: "One mill apiece, if you please." | Complete the plainer red line and leave the shared corner free | Next visit: "Thank you." in blue pencil |
| 3 | "Leave me a Restoration." | Break a mill, stop, and send the page | The reply shows the stone put back |
| 4 | "Leave me the middle one. I am fond of it." | The same, on another board, with a tempting mill to make instead | A drawing of the table from the far side, with the player in it |

Steps 3 and 4 are the final puzzle in small, given at least two letters apart, on boards other than the
Classic. Replies come the next time the player goes downstairs, never after a real delay.

The writer is one of the nine who kept a lamp. The Shopkeeper was the youngest. There were eight more.

**Leads to:** leaving a move, and sending it. **Changes:** the second chair and Correspondence.

### As built

- The strokes need the stair open and one of the copyists' inks matched. There is one to a Measure. They follow
  a line from end to end, then another from where it stopped, and never turn back, so the third, fifth, seventh
  and ninth each close a line. They are drawn beside the point and change nothing.
- The closing record can be turned over whenever it has strokes. Three are enough to bring the first envelope.
- There are five letters: *One mill apiece*, *Leave me a Restoration*, *Two at once*, *Finish one, and I will
  finish the one across from it*, and *Leave me the middle one*. The second and fifth are the final puzzle in
  small. None is on The Classic. The second gives three actions and is best answered with one.
- Any page can be sent. The writer tries every action they have, on the game's own scorer, and does what was
  asked if anything will do it, so there is more than one right answer to some. A wrong page comes back with a
  word about why, and the letter is set out again.
- The last envelope holds the drawing and the invitation.

**Correspondence.** Nine Measures on any board the player has. Each side has its own bag, hand, device and
relics. They act in turn and share 14 actions, one board and one target. A mill counts whoever its stones
belong to, and nobody slides what is not theirs. What the partner means to do next is drawn in blue pencil and
may change with the player's action. Between Measures each takes one relic or inscription. There is no purse,
no Workshop and no Affliction. The Scribe stays home, since it needs a Workshop to circle its strip. Targets are
100, 250, 450, 800, 1,200, 1,700, 2,400, 3,200 and 4,200.

| Partner | Comes | Device | Plays |
|---|---|---|---|
| The Blue Pencil | With the chair | The Astrolabe | Looks hardest at what you could do next. Blue, Exchanges, Restorations |
| The Geometer | After three Measures with The Blue Pencil | The Carillon | Crossing lines, Bridges, Double Mills |
| The Alchemist | After six with either | The Balance | Takes inscriptions two times in three |
| The Shopkeeper | After all nine with each of the others | The Reckoner | Takes nothing and gives the player his choice |

Simulated, twelve Attempts for each partner on The Classic: a player as good as the partner finished all nine
in 25 of 48, and one who played four actions in ten at random in 7 of 48, usually stopping around Measure VI.
That is a small sample, and nobody has played it blind.

## VI. The Tenth Ink

**Already in the game:** ash as the tenth ink, seen only Beyond the Ninth; the moth; the still in the
laboratory; the plates of The Black Sun, The Unwritten and The Great Forgetting; the slip with the tenth
board, "tried it. it does not ring."

| Step | What the player sees | What they do | What tells them it worked |
|---|---|---|---|
| 1 | After going Beyond the Ninth, the moth settles on blank paper, always in the same places | Open the Codex there by the ash candle | A faint drawing |
| 2 | Three Omen plates downstairs, once each has been met, or asked for | Turn The Black Sun until its light falls on The Great Forgetting's shelves | The Unwritten's blank plate shows the study, with nine things different |
| 3 | Nine differences | Put the real study right, one at a time | Each stays drawn in. The ninth is a small empty bottle |
| 4 | An empty bottle, the still, the saucers, the mechanical bird | Ash, water and a feather | "Oh dear. I had rather hoped they'd run out of that." |

**Fix.** The third secret Omen was called The Empty Library. The Hollow already silences relics, and The Great
Forgetting's plate is already an empty library. It is now **The Borrowed Shelf**: every relic is out on loan,
with a slip in its place. The first time each formation scores in the Measure, one relic of the player's
choosing is returned. The Hollow takes relics away for the Measure. This one is about the order they come
back in. Its plate shows a full shelf of paper slips and one relic.

**Leads to:** ash ink for the Scribe, and ash that does not fade. **Changes:** ash sight and three secret
Final Omens, which come only when invited.

**As built.**

- It begins once an Attempt has been carried on Beyond the Ninth and the room downstairs is open. The moth
  leaves the candle and sits by the Codex, the window or the portrait. Touching it opens the paper there, and
  the candle is moved over it by hand or with the arrow keys. The three drawings show the three plates' subjects.
- The plates lie on the examination table from then on. None has to have been met. The sun turns in eighths, and
  the page says what its light falls on.
- The nine differences: the hourglass, the leaning book, three stones, the candle, the portrait, the fourth
  bell, a star, the armillary's rings, and the bottle, which is there only after the other eight. A key in the
  picture reaches for the same things, for the keyboard and for a phone too narrow to show the whole room.
- The order for the still is on the back of the picture: what the candle leaves, what he keeps in his saucer,
  what the bird will not miss. A wrong order costs nothing.
- Ash sight can be turned off and on in the study. It shows the notes in the Codex, the backs of the three
  plates, the things in the study that never went away, and eight people behind the Shopkeeper.
- **The Afterimage.** A direct mill scores half. The rest is written on the opposite line, and the next direct
  mill there collects it. What is not collected by the end of the Measure is lost. A line with no opposite scores in full.
- **The Borrowed Shelf.** Every relic is out on loan. The first time each formation scores, the player may bring
  one back, whenever they like. It works from the next action.
- **The Unfinished Figure.** The target is half as high again, and three lines are drawn on the board. A direct
  mill on one lowers it by a sixth. After the third a last line is drawn, through all three, and a mill there,
  even an earlier one, lowers it by a sixth more. On The Ascetic the last line can meet only two of them. No line is drawn where the
  Measure's Afflictions would keep it from being formed, and when they leave no figure whole, the last line may
  meet fewer of the others.
- They are in no pool and are not counted among the twenty-nine. The player asks for one, and it is the Final
  Omen of every Attempt begun after that until they ask it not to be. Degree XVIII still adds its second.
- The tablet with the tenth board is left for The Last School.

## VII. The Last School

With all six found and the ninth page of the drawer read, the tablet with the tenth square can be lifted
out. In ash it shows a door, with a bell for a handle, and four lines round it with stars on three. On its
back are three blue stones. That is the whole instruction for the final puzzle above.

The room behind it has nine desks. Eight have a cold lamp. The ninth has the Shopkeeper's lamp's outline in
the dust. **The Nine Fires** lights them, one Measure each, and so finishes the story the drawer began.

**As built** (`src/lastSchool.ts`, `src/schoolView.ts`, `src/composeView.ts`, `src/art/school.ts`, `src/game/composition.ts`,
`src/game/fires.ts`):

- Six brass pins hold the tablet under the drawer's ninth page. Each finished mystery loosens one, so the drawer says how
  many are left without saying which.
- The tablet can be laid over the bell's tag, the rubbing of the panel or the star chart. Only the chart meets it, and only
  one quarter turn puts the door over the empty side.
- Colored ink fades from the strip. In ash, only the first three stones of The First Lesson do anything.
- A page pushed across too soon comes back unanswered. Nothing counts wrong tries. After the page has been wiped three
  times the blue pencil note stands out on it, and at the front of the Codex.
- The schoolroom opens from the study and from downstairs.
- **The Nine Fires** are nine set positions on the paper table, taken in order: Geometry, Restoration, Color, Transformation,
  Resonance, Sacrifice, Memory, Correspondence and The Complete Practice. Nothing in them is drawn or hidden, and any
  action can be taken back. They use all seven boards. The eighth ends with a blue stone that somebody else places. The
  ninth asks for all nine formations in one Measure. `tests/last-school.test.ts` keeps an answer to each, and checks that
  always taking the highest scoring action lights none of them.
- **The Composition Table** sets a position, a device, relics, engravings, Afflictions and ink, and says what has to be done.
  It cannot be sealed until its author has solved it. The code carries that solution, and is played through again when it is
  opened, so a problem that cannot be done cannot be received. Things that need money, a draw or a second choice are left out.
- **The Archive** opens everything that has been written down, and keeps the answers to the Fires and the compositions,
  27 of the player's own and 27 from other people.
- After the ninth lamp there is a last page, and **The Morning Study**, which can be turned off and on from the schoolroom.
- The music is the last bars of the study's piece, with silence between.

---

## New unlockables: 25

| | Unlockable | Found in | State |
|---|---|---|---|
| 1 | The Firmament | The Missing Constellation | **Built** |
| 2 | The Scribe | The Sleeping Automaton | **Built** |
| 3 | The Downstairs Workshop | The Fourth Bell | **Built** |
| 4 | Reservation | The Fourth Bell | **Built** |
| 5 | The Cabinet of Lost Things | The Fourth Bell | **Built** |
| 6 | The Examination Table | The Fourth Bell | **Built** |
| 7 | The Book of Disputes | The Three Copyists | **Built** |
| 8 | The Fourth Handwriting | The Three Copyists | **Built** |
| 9 | Correspondence | The Other Practitioner | **Built** |
| 10 | The Geometer | Correspondence | **Built** |
| 11 | The Alchemist | Correspondence | **Built** |
| 12 | The Blue Pencil | Correspondence | **Built** |
| 13 | The Shopkeeper, as a partner | Correspondence, very late | **Built** |
| 14 | Ash Sight | The Tenth Ink | **Built** |
| 15 | The Afterimage | The Tenth Ink | **Built** |
| 16 | The Borrowed Shelf (was The Empty Library) | The Tenth Ink | **Built** |
| 17 | The Unfinished Figure | The Tenth Ink | **Built** |
| 18 | Measure Replays | The Sleeping Automaton | **Built** |
| 19 | The Last School | The final puzzle | **Built** |
| 20 | The Composition Table | The Last School | **Built** |
| 21 | The Archive | The Last School | **Built** |
| 22 | The Nine Fires | The Last School | **Built** |
| 23 | The Celestial Study | The Missing Constellation | **Built** |
| 24 | The Morning Study | The Nine Fires | **Built** |
| 25 | The Last School Ending | The final puzzle | **Built** |

## The two that are built

**The Firmament.** 24 points on three rings, 16 lines. Placing a red stone turns the outer ring one step
clockwise, blue the middle ring counterclockwise, green the inner ring clockwise. A wild stone turns the ring
the player chooses. Stones, engravings and marked points ride with their ring. Four lines are fixed to the
table. Mills score after the ring settles. Slides turn nothing. The rings return to rest each Measure.

**The Scribe.** After each Measure the player circles up to three of its placements. In the next Measure they
return as ink stones with the second, fourth and sixth placement or slide, score with that action, and fade.
The first three are circled if the player does not choose. Measure I has a strip already written. Discards do
not count. Nothing is spent and unused actions do nothing.

### How they play

980 simulated Attempts for each of two bots, over every pairing of seven boards and seven devices. The
figure is Measures completed per Attempt. The board rows leave out The Scribe, and the device rows leave out
The Firmament. Allow about 0.17 either way.

| | Six existing, lowest to highest | New |
|---|---|---|
| Boards, cautious bot | 2.06 to 2.38 | Firmament 2.18 |
| Boards, newcomer bot | 2.90 to 3.98 | Firmament 3.07 |
| Devices, cautious bot | 1.95 to 2.57 | Scribe 1.95 |
| Devices, newcomer bot | 2.71 to 3.83 | Scribe 2.80 |

Both sit inside the existing range. The Scribe is at the low end, but the bots never choose what to circle.
A person who does should get more from it. That has not been tested with people.

## Suggested build order

1. The First Lesson's record and the tablet, so the last puzzle has its first clue in place.
2. The Fourth Bell and the examination table, since four of the others end there.
3. The Sleeping Automaton, whose reward is already built. The Missing Constellation is done.
4. The Three Copyists, then The Other Practitioner, which depends on it. Both are done.
5. The Tenth Ink, then The Last School. Both are done.

## The last secret: The First Game

[The First Game](../concepts/the-first-game/README.md) is Nine Men's Morris against the Shopkeeper, and it is **built**
(`src/firstGame.ts`, `src/firstGameView.ts`).

- When the last lamp in The Last School is lit, a green stone that was never there before is on the old board in the
  study, and it is warm. That needs all seven mysteries. The green stones already there are only stones.
- Touching it opens the game, for good. It can still be dragged. `?found` in the address sets it out, to be tried.
- Beating him five times in a row unlocks the final secret (`secretUnlocked` in `src/firstGame.ts`). A loss begins the row
  again and a draw leaves it as it is. Any strength of opponent counts, and so do games with hints or undone turns, but a
  finished game cannot be taken back. He remarks on the third, fourth and fifth.
- The game on the table is kept, and his ledger keeps the tally.

### The final secret: his lamp, and the Cold Floor

**Built** (`src/coldFloorView.ts`, `src/art/coldfloor.ts`, `src/coldFloor.css`).

1. **He concedes.** On leaving the board after the fifth win, he says who he was: the child who trimmed the lamps in the
   temple, called Ninth. He could see where the last stone went. Nobody had asked him, and he did not say. He was looking
   at the stone and not the lamp. He gives up the lamp. Anyone who leaves early, or who had won five before this was
   built, finds "Sit with him" in the study.
2. **What comes with it.** Three relics from the old game: The Shopkeeper's Lamp (legendary), The Running Mill (rare)
   and The Taken Men (uncommon). From the next Attempt they join the Workshop's stock, starting relics included. Until
   then nothing in the Codex or the Workshop names them.
   **Lamplight** is a Workshop service: once an Attempt, choose one of the three and he stands it by the other wares at its price.
3. **The Cold Floor.** His lamp stands on the counter of the Downstairs Workshop and shows a hatch. Under it is the
   temple floor, with eight stones left standing and one place empty. Laid by the player alone, the last stone makes its
   line and nothing happens. Held out to him, he lays it: the floor rings, the nine fires come up and the black sun turns gold.
   This is for good. The old game can be played there afterward, and he will say his piece again.

The floor says what The Last School says, the other way round: there he makes the last move for you, and here you leave it for him.

## The Thirteenth Receipt

**Spoilers for the optional Deeper Measures.** From Degree V, open the pencil mark before descending after III or VI. Each table has its own action to discover. The Shopkeeper files a half receipt immediately, including on a losing move. A forecast never writes to the profile. The first half lets the practitioner choose a table at each Omen, within its tier. This thread stands apart from the examination downstairs.

| Torn edge | After III | After VI |
|---|---|---|
| Sand | Have a stone at the waist when the glass first turns | Occupy all three rings |
| Rain | Plant the flower and let four vines grow | Lose a stone to the first flood while another survives |
| Silver | Slide off the silver divide | Slide to a pale point and stay through the first change |
| Wax | Occupy all three altar centres | Slide up into the Cathedral altar |
| Slate | Slide along the bottom step | Ride the outer ring from the first turn through the third |
| Soot | Occupy the four corners of the opening square | Feed the centre on the third turn and let a second stone burn |

The first joined receipt opens a spare pocket. Before taking an action on a Deeper Measure, exchange one hand stone for the top stone in the bag. After three pairs, choose among the top three. These exchanges stay on the temporary board.

After six pairs, punch the row from III and the column from VI for each receipt. The unpunched diagonal reads **YOU**. The Counter now appears among the choices after VI. It has 31 points, a target of 19,000 and 13 base actions.

Make four payments in order, **left → right → left → right**. A mill on the marked page pays ×3. Each scoring action on that page stamps one payment and switches the mark, even if several mills score. The pages keep alternating after the fourth payment.

The fourth stamp opens the brass clasp. Sign on a later action by scoring a mill through it. New clasp lines now pay ×5. Earlier clasp lines and restorations pay the ordinary rate. A restoration through the open clasp can still sign. Reach the target and sign in either order to win. A win opens the signed ending in the Ledger and grants The Open Account for this Attempt. Failure or concession ends the Attempt as on every Deeper Measure.

### What the Workshop keeps

The Ledger records a discovery as soon as it happens. Each joined slip shows the new ware inside it. A new Attempt draws from the unlocked wares at every Degree. An Attempt already under way keeps its original pool, as does a retry of its seed. The thirteen prizes for winning individual tables stay with that Attempt.

| Discovery | Workshop relic | Rarity | Effect |
|---|---|---|---|
| Sand | The Borrowed Minute | Uncommon | If the first slide of a Measure scores a mill, recover the action. |
| Rain | The Pressed Flower | Uncommon | The first stone discarded each Measure gains 15 base value permanently. |
| Silver | The Silvered Edge | Rare | A direct mill with a stone that moved at least twice this Measure scores ×2. |
| Wax | The Third Wick | Rare | Recover an action for every third distinct line scored this Measure. |
| Slate | The Unfinished Sum | Rare | Each Restoration adds 10 points to its line for later Measures of this Attempt. |
| Soot | The Cold Ember | Rare | After the first discard each Measure, double the next scoring action. |
| Solve the punch | The Shopkeeper’s Brass Punch | Legendary | After six distinct lines this Measure, each new line scores ×4. |
| Win at the Counter | The Shopkeeper’s Next Pupil | Legendary | At the start of a Measure, the weakest stone gains half the strongest stone’s base value permanently, rounded down. |

The trial at `?showcase=press` starts with the six receipts and no solution. It leaves both the ordinary profile and unassisted playtest discoveries alone.
