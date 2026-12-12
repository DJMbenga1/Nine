# Ninefold

A solitaire of mills. Ninefold is an ancient practice of arranging stones on a board of points and lines, recorded by practitioners who never agreed on its method. Draw stones, set them on the board, and slide them along the lines to build, break and reform scoring mills. An Attempt is nine Measures long. One purse. No opponent.

**Play it in the browser:** https://djmbenga1.github.io/Nine/ (rebuilt from `main` on every push by `.github/workflows/pages.yml`; the art bible is at https://djmbenga1.github.io/Nine/bible.html).

## Play locally

```bash
npm install
npm run dev
```

Open the address Vite prints (usually http://localhost:5173). The game runs entirely in the browser, with no server and no account. Drag or click with a mouse; on a touch screen, tap the stone and then the point.

Other commands:

```bash
npm test          # board geometry, scoring, Measures, seeded Attempts, the Shopkeeper's lines, decor, Omens and Afflictions, the balance presets, the lab's practitioners
NINEFOLD_SURVEY=1 npx vitest run tests/attempts.test.ts   # the longer survey of whole Attempts
npm run balance   # the balance lab: scripted Attempts with and without the Workshop (npm run balance -- --help)
npm run build     # typecheck and write dist/
npm run preview   # serve the production build
```

## Balance playtest build

Every balance number lives in one place: `BALANCE_PRESETS` in `src/game/defs.ts` holds the targets, base actions, The Hollow's Ninth, hand size, starting money, starting bags, the natures of starting stones, the money for keeping a Measure, and the price and offer odds of a relic of each rarity. The game plays `BALANCE`, a live copy of one preset. The default is **Playtest 4**, and a playtest can choose another in the address, with no rebuild:

| Preset | Address | What it is |
| --- | --- | --- |
| Playtest 4 (default) | `/` or `/?balance=playtest-4` | Relics priced by rarity and offered rarer as the Attempt goes on, fewer actions late (twelve down to ten) and a fast climb from the Fourth. Buying relics at random keeps the Ninth about one Attempt in fourteen, or one in five when played as well as the lab can; shopping for a build, about two in five. See [docs/balance-playtest-4.md](docs/balance-playtest-4.md). |
| Playtest 2 | `/?balance=playtest-2` | Each target half again the last, from 100, and every relic $5. A practitioner who never shops is out by about the Fifth; one who shops has a real Ninth to face. |
| Playtest 3 | `/?balance=playtest-3` | Playtest 2 with the middle about a quarter higher (IV to VIII: 420, 650, 975, 1440, 2000), relics at $6 and The Hollow's Ninth at 1000. Losses spread over V to IX instead of gathering at the Ninth. See [docs/balance-report.md](docs/balance-report.md). |
| Playtest 2, steep | `/?balance=playtest-2-steep` | The same climb, with a harder Eighth (2000) and Ninth (3300; 1650 under The Hollow). |
| Playtest 1 | `/?balance=playtest-1` | The first playtest build: 70 to 660, The Hollow's Ninth at 400. |
| Original | `/?balance=original` | The targets (60 to 600) and the 14 actions a Measure from before the playtests. |

Playtest 4:

| Measure | I | II | III | IV | V | VI | VII | VIII | IX |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Target | 100 | 160 | 240 | 390 | 610 | 900 | 1150 | 1280 | 1550 |
| Base actions | 12 | 12 | 12 | 12 | 11 | 11 | 11 | 10 | 10 |
| Challenge | clear | Sealed Points | Lesser Omen | moderate | moderate | Greater Omen | severe | final | Final Omen |

A Ninth under The Hollow asks 620, with its relics still silent. Beyond the Ninth each target is half again the last. A relic costs $5 common, $7 uncommon, $10 rare and $15 legendary, above a stone of the same rarity ($3, $5, $8, $12). A relic offered after the First Measure is common 50% of the time, uncommon 30%, rare 15% and legendary 5%. The odds move evenly, Measure by Measure, to 35/30/25/10 after the Ninth, so rarer relics turn up as the Attempt goes on; common stays the likeliest throughout. The other presets keep 45/35/17/3. Relic effects are tuned so that power rises with rarity, under every preset. The starting bag (15 stones), the opening hand (four), the starting purse ($6), the money for keeping a Measure, the other Workshop prices and mill scoring are unchanged.

- **Base actions** are adjusted by the Hourglass (+2), the Automaton (−2), The Dividend, The Short Measure (−3), The Closed Eye and The Hollow, as before.
- **Afflictions:** `CHALLENGE_CONFIG.afflictions` in `src/game/challenge.ts`. Every one is drawn by the existing generator and passes the existing board validation.
- **The Reckoner:** `RECKONER_CARRY_CAP` in `src/game/instruments.ts`. The Reckoner learns in full within a Measure; at most 20 of what it knows carries into the next (`null` carries everything, as before). Its readout on the case shows how much will carry.

**Playtest notes.** A preset chosen in the address is named on the closing record ("Seed 123 · Playtest 1 balance") and in the debug panel. With `?balance=` in the address, or the debug panel on, the closing record also has a **Copy playtest notes** key: it copies a Markdown table of the Attempt, one row a Measure (its challenge, target, score, actions used, money spent in the Workshop after it, and what was bought), ready to paste into a message or an issue. The same table is printed in the browser console.

**The balance lab.** `npm run balance` plays thousands of Attempts headless, with scripted practitioners who never shop and ones who do, and reports how far each gets under a preset or any variation of it. Its controlled trials grant each relic before Measure I, and replay each Omen and Affliction from the same build and draw, to measure what each is worth. How Playtest 2 was found, and how to check a new preset, is in [docs/balance-lab.md](docs/balance-lab.md).

## How an Attempt works

The study is the main menu: New Attempt, the Codex and Settings. A first Attempt opens with a few pages about the practice; the Codex keeps them, with illustrated pages on the traditions, stones and their natures, inscriptions, engravings, services, relics, boards, instruments and formations, and a last page on Omens and Afflictions that describes every Affliction and Seal and names an Omen only once you have met it.

Before the First Stone you choose one of six boards (the Classic, the Weaver, the Nexus, the Labyrinth, the Ascetic, the Fractured) and one of six instruments. Each board plate gives its points and lines and each instrument its rule in a few words; pointing at or focusing any of them shows it in full on the card below without choosing it, so two can be compared. The instrument keeps one rule for the whole Attempt and does not take a relic slot. Then the cord of the bag is loosened and its 15 stones are set out so you can see them. Every stone has a color and a nature (Stone, Gold, Ruby, Ember, Mirror, Crown, Void, Eternal); a stone's nature does not depend on its color, and the rarer natures are set in finer bezels.

Each Measure shuffles the bag, draws four stones, and gives 12 actions in Measures I and II, 13 in III to V and 14 from VI on (three more with the Hourglass, two fewer with the Automaton). Drag a stone onto an empty point, or drag one along a line. A click does the same. Three stones of one color on a straight line make a mill and score. Stones stay on the board. Break a mill and reform it to score that line again. One action can complete two mills.

An Attempt starts with $6 in the purse. Reach the Measure's target before the actions run out: 100, 150, 230, 350, 520, 780, 1150, 1700 and 2500 for Measures I to IX (1250 for a Ninth that falls under The Hollow). A bag that is never added to will not reach the later targets: the Workshop is how an Attempt grows. Formations (a simple mill, a double mill, a linked mill, a restoration, a spectrum of all three colors, a perfect ring) each earn their own bonus, recorded in the Formation Ledger. A mill that has not yet scored this Measure can resonate through the mills that share its stones.

When a Measure is kept, its record is laid over the board it was kept on: the score against the target and by how much it went beyond, the mills scored, the largest action, the actions left, the formations, the Omen overcome or the Affliction it was kept under, and what went to the purse (for keeping it, for the actions left, from the Omen) with what the purse holds now. **Study the board** folds the record to a slip at the foot of the board, and the board can be looked over as it was left, its stones, their tips and the challenge's marks; the slip opens the record again. **To the Workshop** darkens the table and the light comes up again in the Workshop above it; nothing slides across the screen on the way up or down. After the Ninth the record leads to the closing record instead. The Shopkeeper holds up a curio case of four bays, each under a brass plate: a new stone (joins your bag), a relic (kept beside the board), an inscription (cut into a stone) or a service (one job on a stone: carve, dye, replicate or polish), and a study (deepens a formation's mastery), an engraving (cut into a point) or, about a third of the time, a second relic. Studies turn up somewhat more often than engravings, and inscriptions than services. Each bay shows the ware over a specimen label pinned to the felt: its name, its rarity on a ribbon in the rarity's color, what it does, its price on a hand-written tag and its own key ("Buy", or "Choose a stone" when a stone, point or color is chosen before anything is paid). The case never offers what could not be used: an inscription every stone already carries, an engraving every point already has, a second study in one visit, a service already done this visit, a relic you own. A bay whose own kinds have nothing left holds something else instead. What you cannot afford is still shown, with how much is lacking. The cull, which removes a stone, is not in the case: it has its own card beside it on every visit, once a visit, and the bag never goes below six stones; the card always says how many stones the bag holds, and when it cannot be done it says why. Choosing a stone to cull shows the count again, and what it will be after. A relic earned by an Omen stands in a bay of its own at the end of the case, under an oxblood plate. **Restock** has him lower the case and fill all four bays again, sold or not, for $2, then $4, $6 and so on within a visit; the next visit starts again at $2. A restock keeps the cull, the Omen's relic and the visit's limits (one study, each service once), and it is not a purchase: The Bargain does not pay for it and The Dividend does not count it. Nothing bought is replaced until the next restock. Beside the case are keys to your bag, your relics and your studies, and the cull's card; on the other side, what is recorded for the next Measure, a key back down to the record of the Measure just kept, the purse, the restock key and the lever back down. After each purchase a paper slip by the purse says what was bought, what it cost and where it went. A stone can carry more than one inscription. Engravings stay on the board for the Attempt and work on whichever stone stands there. Relics stack. Every relic has its own drawing, and its rim shows its rarity the way a stone's bezel does. The rack beside the board never hides one: it hangs them closer as the count rises, and its name opens the case, where every relic is laid out with its rarity, its rule and whether it is in effect.

What the case holds leans, quietly, toward how you play. Every draw rolls rarity first, by the game's own weights, and never changes it; then, with a chance that rises from a fifth in the first Measures to three-fifths from the eighth on, it weighs each ware by what has actually scored this Attempt (fading over a few Measures, so a change of direction is soon read) and by what you hold now (relics, engravings, studies, inscriptions, the shape of the bag). No ware is ever weighed above 3.5 times its usual chance, relics least of all, and none is ever ruled out by it. Nothing about this is shown in play, nothing carries from one Attempt to the next, and every draw uses the Attempt's seed. The tags it reads are listed in `src/game/tags.ts`; the numbers are in `WORKSHOP_CONFIG` (`src/game/workshop.ts`) and `AFFINITY_CONFIG` (`src/game/affinity.ts`). With `?debug=1`, the debug panel shows how the case was drawn and what it would weigh now. Two simulations measure it: `npx vite-node sim/adaptive.ts` (how far the draw leans, by stage and kind of build, and that rarity never moves) and `npx vite-node sim/balance.ts` (whole Attempts by a scripted shopper; `POLICY=restock` restocks, and the same file runs against an older checkout for comparison).

Nine kept Measures complete the Attempt: "The Ninth Is Complete". From there you may conclude the Attempt or proceed Beyond the Ninth, where each target is half again the last. Running out of actions, or of any legal action, ends the Attempt: "The Board Falls Quiet". The record says which of the two it was and how near the Measure came, alongside the totals, the collection and the relics kept.

## Scoring, as it is shown

Every scoring action is played out from the scoring result itself (`src/reckoning.ts`): each mill and the stones in it, formations, resonance hop by hop, aftershocks, the Ninth Bell, the instrument, permanent growth (drawn as a pinned tag, never as points), studies, money (as coins), and what happened to the stones (spent, spared, returned). The beats always add up to the exact score, so the counter never jumps; a test checks this over thousands of seeded actions. The slip under the score opens the reckoning sheet, a line-by-line account of the last scoring action.

Three tempos: Measured, Brisk and Immediate (Immediate gathers the action into one summary). Space, Enter or a press on the table hurries an action already running to its end, with every result kept. Tempo shortens every fixed wait, the score counter's included.

## Omens and Afflictions

Some Measures behave in ways nobody can account for. Nothing here is ever permanent: every mark and every silence lasts for one Measure, and what you own (stones, relics, engravings, studies, what your instrument has learned) is kept.

- **The rhythm.** Measure I is clear. Afflictions begin with Sealed Points on II and appear in every Measure through IX. On Classic the budget rises from two units on II to six through eight on IX. Severance spends its share on connections. Two kinds can appear from IV and three from VIII. The Lesser, Greater and Final Omens still fall on III, VI and IX. The Missing Points, Severance and the Ninth Seal supply their own marks in place of a separate draw. Beyond the Ninth the pattern is clear, Affliction, then a Final-tier Omen, again and again, with the Afflictions growing slowly larger.
- **Afflictions** are marks laid over the board in ash: Sealed Points, Severance (a connection stones cannot slide along), Dormancy, Binding, Insulation, Fracture, Seals that open when a condition is met (eight kinds: Crimson, Azure, Jade, Harmonic, Royal, Ancient, Celestial and Resonant) and Instability. They are generated for the board in play to a budget of its points, and every draw is checked so that enough lines stay usable, at least half the open points stay connected, and every Seal has a feasible opening condition.
- **Omens** are 29 named rules (9 Lesser, 10 Greater, 10 Final), each with its own manuscript sign. The three of an Attempt are drawn from its seed when it begins, on streams of their own, so nothing you do and no preview can change them.
- **When you are told.** The Lesser Omen is revealed after Measure II, the Greater after V and the Final after VI, so there are three Workshops to prepare for the Ninth. An Affliction is shown before the Workshop that precedes it. Every revealed Omen and the next Measure can be inspected on the Measure disc, the plate under it, and the card pinned in the Workshop, with the board drawn small and every mark explained.
- **Rules in your terms.** On the table and in the Workshop an Omen's rule speaks only of what the Attempt has in play: its instrument, its relics, inscriptions, engravings and natures, its studies (The Dimmed Instrument under the Astrolabe says only what happens to the Astrolabe). The Codex keeps the plain rule.
- **Rewards.** A Lesser Omen kept pays $3, a Greater $5 and one more relic in the next Workshop, in a bay of its own that stays through restocks; the Final is the end of the Attempt. Beyond the Ninth each Omen kept pays $5 and one more relic.
- **The Hollow on the Ninth.** Every relic is still silent, but the Ninth's target is 400 instead of 660. Beyond the Ninth The Hollow keeps the usual target, and targets there still grow from the standard 660.

The rules live in `src/game/challenge.ts` (schedule, generation, validation, the Afflictions) and `src/game/omens.ts` (the 29 Omens and what each suppresses). The numbers that tune them are in `CHALLENGE_CONFIG`; `CHALLENGE_CONFIG.afflictions` is the Measure-by-Measure Affliction schedule. Pairs of Omens far Beyond the Ninth are written but switched off (`combinedFrom: null`).

## The Shopkeeper

He is warm, enthusiastic and now and then peculiar. His lines live in `src/shopkeeper.ts`, sorted by occasion (a first meeting, an ordinary greeting, an early, third, sixth or ninth Measure, a remarkable Measure, a new legendary stone, Beyond the Ninth, an Omen on the way (Lesser, Greater or Final), an Omen just overcome, a purchase, a ware examined, a tag that cannot be paid, a restock, a quiet moment, a goodbye). Each occasion draws from a shuffle bag that will not repeat a recent line, and he never speaks of something that has not happened. He does not speak on every purchase. His choices draw on a cosmetic random source, never on the Attempt's seed, so he cannot change what the bag or the Workshop offers.

## Art direction

The look is an illustrated occult storybook laid on an antique workbench: nine inks with a tenth, ash, held back for what cannot be accounted for; painted textures instead of gradients; hard printed shadows; and seeded wobbly geometry so every line looks drawn, while hit areas stay exact. `STYLE.md` holds the house style: the world, the terminology, the writing rules, the palette, the type, motion and sound.

The art bible at `/bible.html` (run `npm run dev` and open http://localhost:5173/bible.html) shows the principles, the palette, the type, every stone, nature and rarity, every sigil, relic and service, the six boards and six instruments, the Workshop and the Shopkeeper's lines, the Formation Ledger, the strain tiers and the Omen signs. Its figures are drawn live by `src/art`, so it always matches the game.

The table keeps time. A candle burns lower with each Measure and the room darkens a little; beyond the Ninth the flame burns ash-pale. The Attempt's things wear as they are used (`src/art/wear.ts`): every completed Measure scuffs the face beside its points, deepens the grooves, scratches a tally into the brass and lets verdigris creep over it, while the Workshop gains a pinned note per visit, dust, small webs and soot over torches that burn lower. Beyond the Ninth, faint marks in ash appear instead. The marks are seeded by the Attempt and only ever added. As an arrangement grows stronger, the board grows less composed through five tiers (Quiet, Stirring, Humming, Resounding, Inexplicable): needles tremble, rivets rattle, engravings glow, the music box grows elaborate, letters come loose and the Workshop's shelves shake. This is presentation only and never changes the rules. Add `?strain=0` to `?strain=4` to the address to force a tier.

## Sound

Mills that connect on consecutive actions build a crescendo, counted on the brass bridge under the board. Every mill, every resonance hop and every formation scored adds one link; an action that scores nothing lets the strings go slack. Each link plucks a string one step higher on a D major pentatonic ladder, from D3 up to D6, with bass notes, harmonics, strummed chords, grace notes and a tremolo swell layered in as the chain grows. Named milestones at 3, 5, 8, 12, 16 and 21 ring out with a run up the neck. The strings are a Karplus–Strong synth, so they need no samples. The chain is presentation only: it never changes a score. The closing record keeps the longest crescendo of the Attempt.

The table and the Workshop have their own small sounds: stones on wood, the bag's cloth and cord, coins on the counter, the bell over the Workshop door, a leaf of paper for the Codex and the Ledger, the Measure dial's ratchet, and a burin biting into a point when an engraving is cut.

Settings has an effects volume. Music is a slot for a supplied track per instrument at `public/music/<instrument>.mp3`; nothing is generated. Settings offers a music volume only when a track is found, and otherwise says that none was supplied.

## Settings and accessibility

Settings keeps the effects volume, the music volume (when there is music), sound on or off, the tempo (Measured, Brisk or Immediate), and reduced motion. Reduced motion stills the candle, the dust and every ornamental movement, and the score counter jumps straight to its total; the operating system's setting is always respected as well. Everything that can be clicked is a button with a label. Escape closes a tip first, then the reckoning sheet, the case, the bag, the Ledger, the Workshop's choosers; with nothing left open it raises the menu, at the table or in the Workshop: Resume, Settings (the same controls as the study's page) and Return to the study, which asks first, since an Attempt cannot be taken up again once left. An action playing out resolves at once when the menu comes up, and Escape steps back out of the menu a page at a time. Space or Enter moves the bag's reveal along. Every stone has a tip, wherever it is shown (on the board, in the hand, in the bag, at the table or in the Workshop, and when choosing a stone for an inscription or a service), with its color, nature, rarity, base value and every inscription cut into it. Tips show on keyboard focus as well as under the pointer; on a touch screen a long press shows one, and a tap shows it for things that only have words to give (a relic, an Omen's mark). The Codex can be searched. On windows 820 pixels high or less the table closes up so its keys stay on screen.

## Smoothness

The game is built to hold 60 frames a second. Ambient motion moves whole layers or fades them, and every loop on the table ticks in steps, so most of it is left to the GPU and a frame in which nothing ticks costs nothing to draw; during a long crescendo those loops hold still until the action has played out. The storey that is out of view pauses its animations. The effects redrawn on every frame, the vibrating strings and the rings of sound, are stroked on canvases rather than built from page elements, and they and the flash of a long crescendo stay inside the board's brass frame and are put away when idle: anything spread over the whole window has the whole window recomposited on every frame. Sound keeps a count of its voices: past 32 musical voices a long cascade stops adding notes rather than piling up, and short tactile sounds keep a little headroom above that.

## Debug

Add `?debug=1` to the address, or press the backtick key. The panel can set the seed, grant money and relics, change a stone's inscription, set the target or the actions left, force a strain tier, restart the Measure (which gives it back its own target and actions), and play a demonstration crescendo. Its Omens section forces any Omen or any mix of Afflictions on the Measure in play, toggles a single mark on a point or a connection, advances Instability, opens every Seal, replaces the Attempt's schedule, turns challenges or paired Omens on and off, simulates the schedules of other seeds, and prints the whole challenge state, including each Measure's structural report. The same seed and the same choices always produce the same Attempt.

## Layout

Rules live in `src/game` and do not touch the page. `src/main.ts` and `src/view.ts` are the study, the preparation, the table, the Workshop and the closing pages. `src/art` draws everything (stones, sigils, boards, instruments, the Workshop, the study, the table's props, the Ledger, the Omen signs, the textures). `src/lore.ts` holds the opening, the traditions and every line of flavor; `src/shopkeeper.ts` the Shopkeeper's lines and when he says them; `src/omens.ts` and `src/omenview.ts` how Omens and Afflictions are written and drawn on the table; `src/strain.ts` how stirred the board is; `src/crescendo.ts` the chain's milestones and pitch ladder; `src/reckoning.ts` the beats a scoring action is played out in; `src/audio.ts` the music-box, plucked-string and tactile sounds; `src/settings.ts` the practitioner's settings. Stone, relic and target tables are in `src/game/defs.ts`; `src/playlog.ts` keeps the playtest notes. `scripts/balance` is the balance lab. What the Workshop's case holds and how a restock fills it are in `src/game/workshop.ts`; the practitioner's hidden leanings in `src/game/affinity.ts`, and the tags every ware carries for them in `src/game/tags.ts`.
