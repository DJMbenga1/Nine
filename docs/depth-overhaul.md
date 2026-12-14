# The depth overhaul

This report covers what was wrong with the moment-to-moment game, what changed, and what the simulations showed before and after. Every changed rule, with its old value, is listed in [depth-changes.md](depth-changes.md). The default balance is now **Playtest 5** (`/` or `/?balance=playtest-5`). Playtest 4 is still available as `/?balance=playtest-4` for comparison.

## What was wrong

Phase 1 played the shipped build (commit 9d92acd) with scripted practitioners. They were added in `sim/engagement.ts` (`node sim/run.mjs engagement`):

- `matcher`: puts a matching stone where it makes or extends a line. It never looks ahead and never moves.
- `greedy`: takes the action that scores most now, moves included.
- `beam`: the lab's search.
- `planner` (new): plays two actions ahead with what a person can see, the hand and the board, never the bag.

**1. Placement was a matching exercise.**
- On the Classic board every point lies on exactly two lines, and a plain mill scored the same wherever it was made.
- The matcher had two or more equally good choices in **74.5%** of its first-Measure decisions.
- Thinking did not pay. The matcher kept Measure IV in **29%** of Attempts and greedy play in **26%**.
- Neither ever made a double mill (0.00 a Measure) or slid a stone to score (0.00 and 0.03 slides a Measure).
- Movement existed but was never worth an action. A Restoration paid −5, and a Double Mill +20 for two lines at once.

**2. Content was too small to feel.** The impact study rated every ware offered (`node sim/run.mjs impact`). Each ware was played into the next Measure with and without the purchase, on the same shuffles. Share of purchases that made **no difference at all**:

| Ware | No difference |
|---|---|
| Relics | 45.7% |
| Inscriptions | 52.0% |
| Engravings | 47.3% |

- Twenty-one wares never changed a score: Merchant's Coin, Traveler, Topaz, Momentum, Crucible, Gilded Lineage, the Pawnbroker and others.
- Flat bonuses of +5 to +20 disappeared next to a 30-point line.
- Bought stones *lost* points on average (−4.9). The new stone was diluted in a 15-stone bag: drawn in 90% of rollouts, but in a scoring line in only 61%.

**3. The Workshop asked no hard questions.**
- The first Workshop held a median **$16**.
- A stone plus the cheapest relic was affordable **93%** of the time.

**4. Every Attempt started the same.** A 15-stone bag with two rare natures at most, no relic and no direction.

## What changed, and why

### Auspices: a reason to place here and not there (§4)

Each Measure lays two or three **Auspices** on empty points: small gilt signs, drawn from the seed, the first of them steered by the engravings (see below).

- Each acts **once**, on the first action that completes an eligible line through it. Then it fades.
- None falls on a point an Affliction touches, and no two share a line.

| Auspice | When it wakes | What it gives |
|---|---|---|
| Tide | a line through it completes | +1 action |
| Lamp | same | that line ×2 |
| Windfall (id `purse`) | same | +$3 |
| Seed | same | the stone on it +15 base, for good |
| Current | a stone **slid** onto it completes a line | that line ×3 |
| Confluence (rare) | **two** of its lines complete in one action | each ×3 |

Why this design:

- **It breaks ties without a new panel.** Two placements that make the same mill are no longer equal when one passes through a Lamp.
- **It rewards planning.** A Confluence asks for a fork set up two actions ahead. A Current asks for a slide, so movement finally has a reason. A Seed asks *which* stone you leave standing there.
- **It stays restrained.**
  - Two kinds at most a Measure; the First Measure always shows a Lamp to teach the idea.
  - The sign sits below and to the right of its point, so a stone standing on it leaves it visible.
  - It brightens (oxblood with a glint) only while the stone in hand would wake it.
  - Hovering a point shows what its Auspice does.
  - The forecast names it ("Lamp ×2"), the score beats play at the point, and the reckoning sheet adds a line ("The Lamp at point XXII: ×2").
  - The Codex has a short section on them.

Values were fitted so that waking an Auspice matters, but chasing a bad one is a mistake. The planner wakes about 1.3 a Measure and the matcher about 0.5; that gap is part of the skill gap below.

### Movement and formations (§5)

**Formation values** (base, then per mastery level):

| Formation | Before | Now |
|---|---|---|
| Restoration | −5 / 10 | 15 / 15 |
| Double | 20 / 15 | 50 / 20 |
| Exchange | 45 / 15 | 50 / 20 |
| Bridge | 60 / 20 | 70 / 25 |
| Simple | 0 / 10 | 0 / 15 |
| Linked | 30 / 15 | 30 / 20 |

- **A broken and reformed line is worth re-forming**, and a fork that closes two lines at once is worth setting up.
- **Gliding.** A Void stone, and every stone under The Traveler, may slide straight along a line over empty points, not just one step. This gives The Traveler and the Void a real identity and makes a Current reachable from afar.
- **Momentum and Palimpsest double the whole line**, instead of a small flat. They now reward the slide and the re-formed line they were named for.

### Natures, inscriptions, engravings and relics (§6–9)

Each piece of content was audited against two questions: does it change what a person would do, and does it change the score enough to notice? Most changes push a flat toward a multiplier or a larger, conditional number, so that each piece has a home in a build:

- **Natures.**
  - *Gold* pays $3 when placed to finish its line: an economy stone.
  - *Ruby* grows +15 in a Restoration: a re-forming stone.
  - *Ember* scores three times before it burns.
  - *Crown* doubles every line it completes while standing in two: the crossing stone.
  - *Mirror* always has something to copy.
  - *Void* glides.
- **Inscriptions.**
  - Sovereign, Onyx and Obsidian are ×3 under their conditions.
  - Mercury, Emerald, Sapphire, Quartz and Opal are roughly doubled.
  - Topaz pays every time, not once.
- **Engravings.**
  - Echo works every action.
  - Sanctuary keeps every stone.
  - Lens steps ×2/×3.
  - Discovery pays per distinct line.
  - The flats are about half again.
- **Relics.**
  - The weakest commons were raised: Master Mason, The Hermit, The Unadorned, First Principles, The Grand Design.
  - Conditional relics got real payoffs: Opening Move ×3, Empty Throne ×3, Wild Court ×2/×4.
  - *Merchant's Coin* became **interest**: keeping a Measure pays $1 for every $5 held, up to $4. It is the economy relic for a practitioner who saves.
  - *Gilded Lineage* doubles Gold's pay.
  - *The Pawnbroker* pays for every discard.
  - *The Enneagram* and *The Hoarder* were resized to the smaller bag.
- **The Automaton** costs one action, not two, and refunds every third placement, not every fourth.

### A leaner bag, a first direction, and a stone that arrives (§10–11)

- **Twelve stones, not fifteen**, in five shapes from 4/4/4 to 7/3/2. Each stone bought is a twelfth of the bag, not a fifteenth.
- **Keepsakes.** When the bag is opened, three relics are offered from a list of 25 that each point somewhere: a build-defining common or uncommon. One may be taken, or none. Each Attempt starts leaning a different way. The offer is drawn on its own stream from the seed.
- **The new stone opens the next Measure in hand.** The last stone bought, carved, replicated, dyed, polished or inscribed in a visit is set aside, and it is in the next opening hand. A purchase is seen at once, so it can be judged at once. The Workshop's purse panel says so.

### The Workshop's tension (§12)

| | Before | Now |
|---|---|---|
| Starting purse | $6 | $4 |
| Keeping a Measure | $7, + $1 for every two actions left (up to $3) | $6, + $1 for every action left (up to $3) |
| An inscription | $3 | $4 |
| A dye | $3 | $5 |

- Relics keep Playtest 4's prices by rarity ($5/$7/$10/$15).
- Purses, Gold and Merchant's Coin are the new routes to more money, and each asks for something.

## Bots

These live in `scripts/balance/bots.ts` and `sim/engagement.ts`.

- **`planner`** (new): two actions deep, breadth 8, using only what a person sees.
- **Board potential** now values open lines through awake Auspices and one-color forks.
- **Greedy and the beam** count Auspice actions, money and growth.
- **The lab's `--policies`** accepts `planner`.
- **Keepsakes.** Thoughtless practitioners take a random keepsake; careful ones (`beam`, `planner`, the rollout shoppers) try each and keep the best.

## What the simulations show

### Placement and play

Measured with `node sim/run.mjs engagement --seeds 200` on the Classic board with the Astrolabe. Without the Workshop, each practitioner plays only the opening bag.

| | Before | After |
|---|---|---|
| `matcher` keeps III / IV (no shop) | 63% / 29% | 37% / 1.5% |
| `greedy` keeps III / IV (no shop) | 60% / 26% | 64.5% / 16.5% |
| `planner` keeps III / IV (no shop) | — | 76% / 42% |
| Slides a Measure (`greedy`; `planner`) | 0.03 | 1.26; 1.57 |
| Actions that complete two lines, a Measure (`planner`) | 0.00 | 0.11 |
| Restorations a Measure (`greedy`) | 0.37 | 0.80 |
| Auspices woken a Measure (`matcher`; `greedy`; `planner`) | — | 0.44; 1.32; 1.29 |

- **Placing matching stones without thought used to be as good as playing well. Now it is not.**
  - Before, the matcher kept the Fourth *more* often than greedy play.
  - Now it keeps it 1.5% of the time against 42% for the planner.
- **The matcher still sees ties as often by its own measure** (76.0% of its first-Measure decisions, was 74.5%). It never reads the Auspices or the forks, so the choices it treats as equal are now not equal, and that is where it falls behind.
- **Slides are part of play.** About one action in six is a slide for the players who look ahead. Restorations doubled, and the planner closes two lines at once about once every nine Measures.

### Purchases

Measured with `node sim/run.mjs engagement --impact 60`. Every ware offered at the first three Workshops was played into the next Measure, with and without it, on the same shuffles.

| Ware | No difference, before | After | Gain per $, before | After |
|---|---|---|---|---|
| Relic | 45.7% | 42.9% | 8.7 | 13.0 |
| Inscription | 52.0% | 0.0% | 4.0 | 16.1 |
| Engraving | 47.3% | 15.0% | 3.6 | 11.0 |
| Stone | 0.4% | 0.0% | −1.9 | 7.0 |
| Service | 0.3% | 0.0% | 8.7 | 11.2 |
| Study | 45.3% | 60.0% | 3.4 | 3.3 |

- **A stone bought is drawn in the next Measure in every rollout** (was 90%). It stands in a scoring line 87% of the time (was 61%).
- **Engravings needed one more change.**
  - At first the Auspices kept off engraved points, which drew play *away* from the practitioner's engravings: 67.5% made no difference.
  - Now the first Auspice of a Measure falls on a line through an engraved point when it can, and an engraving changes the next Measure 85% of the time.
- **Most of the relics that still change nothing pay in money**, which a score does not see: Merchant's Coin, The Mint, Gilded Lineage, The Pawnbroker. The others ask for a build a one-action player never makes: Sympathetic Cut, The Changeling, The Delphic Tripod.

### The Workshop

| | Before | After |
|---|---|---|
| First Workshop purse, median | $16 | $14 |
| A stone and the cheapest relic affordable there | 93% | 83% |
| Spent in an Attempt (lab `expert`) | — | $99 |

- One visit in six now asks *which*, not *whether*.
- Restocks, culls and studies compete for the same purse.
- The money relics, Purses and Gold give an economy build something to aim at.

### Who keeps the Ninth

The lab, `npm run balance -- --mode attempt --seeds 48 --first-seed 6001`, plays real Attempts on fresh seeds, across every board and instrument. Each Measure ends at its target, and the Attempt ends at the first Measure lost. At 48 seeds a figure is good to about ±10 points.

| Practitioner | Playtest 4 (its report) | Playtest 5 | Where Playtest 5 Attempts end |
|---|---|---|---|
| `casual-hoarder` (never shops) | 0% | 0% | III–V (45 of 48) |
| `newcomer` (buys what turns up) | 2% | 2% | spread over III–VII |
| `casual` (one action ahead, weighs wares) | 24% | 17% | spread, most at VI and VIII |
| `planner` (two actions ahead, weighs wares) | — | 42% | VI–IX |
| `expert` (the lab's search, weighs wares) | 41% | 46% | mostly the Ninth |

How the targets were set:
- A **ceiling run** (`--mode ceiling --seeds 60 --first-seed 5001 --json`) played every action of every Measure. Its per-seed scores were fitted against candidate curves; at the old curve a ceiling `expert` cleared all nine Measures 83% of the time.
- In real Attempts the first Playtest 5 curve (100 to 1850) gave `expert` 78%, `casual` 53% and `newcomer` 25%.
- The chosen curve, 100 200 350 620 1000 1600 2600 3600 4200, matched its ceiling prediction in real Attempts on fresh seeds.
- The Hollow's Ninth stays at Playtest 4's two-fifths of the usual Ninth: 1700.

**Kept Measures still leave three to six actions in hand.** A target reached early does not end a Measure early in real play: the extra actions are paid at the keeping, up to $3.

## Tests

Rules changed on purpose, so 120 tests of the 471 failed when the rules were done. Each was recomputed from the new rules by hand, not loosened. Where a test depended on a number that tuning may move (the bag size, the targets), it now reads that number from `BALANCE`.

`tests/depth.test.ts` (28 tests) is new:
- **Auspices.**
  - Drawn from the seed and the Measure alone.
  - The right count; never two on a line.
  - A Lamp and no Current in the First Measure; Confluences now and then.
  - Off every Affliction; no Current while stones are fixed.
  - Off engraved points, but the first on a line through one.
  - Present on every board.
  - Each kind's effect, once only, and spent.
- **Keepsakes.** The offer, taking one or none, and the refusal after the first action.
- **Gliding.** The Traveler and a Void, stopping at a stone in the way.
- **The reserved stone.** Bought and carved stones open the next Measure in hand.
- **Merchant's Coin.** Interest and its cap.
- **The Automaton.** Its new rhythm.
- **Determinism and termination.** A best-preview player, run twice on every board, gives the same trail, and every Measure ends.

`npx vitest run`: 499 tests in 35 files pass. `npm run build` passes.

## Playing it

The build was played in Chromium through Playwright, with screenshots at each step:

1. A new Attempt from the study, past the first-time pages.
2. The bag opened over the board, and the keepsake offer. A keepsake chosen: the other two dim, and the chosen one's tip shows its relic.
3. The board with its two Auspices. At first the gilt signs nearly vanished on the pale board, so they are now drawn in the frame's brass, edged in umber, 5% of the board's width.
4. A point's tip names its Auspice and what it does.
5. A line staged through the Lamp with the debug handle:
   - With the stone in hand, the Lamp brightens over its point, and the forecast reads "+60 · Simple Mill · Lamp ×2".
   - The stone is placed and the line scores 60. The Lamp fades, and its tip reads "Auspice, spent this Measure".
   - The reckoning sheet lists "Lamp ×2" among the line's multipliers and "The Lamp at point XXII: ×2" under the Measure.
6. A few ordinary actions, a stone standing on an Auspice (its sign steps aside), and no console errors throughout.

The board's explanations of refused points now cover glide destinations too, so a Color Lock or Discord several points away says why.

## Remaining concerns

- **Careless versus careful shopping.** `casual` (17%) wins less than under Playtest 4 (24%), while `planner` and `expert` win more. The rollout shoppers are already good shoppers; a person who shops by feel may land nearer `newcomer` (2%), which may be too hard. The Measure-by-Measure targets are the knob: `BALANCE_PRESETS['playtest-5']`.
- **Late scores spread very wide.** Multipliers now stack: ×3 inscriptions, Lamps, Lens ×3, Crowns. A Ninth's ceiling score runs from about 1,500 to 17,000 between the 10th and 90th percentile. That is the roguelike's spectacle, but it means late targets judge the build more than the play.
- **Studies still rarely change the next Measure** (60%). Studies of formations a practitioner does not make (Perfect Ring, Bridge, Spectrum) are the bulk. They pay over an Attempt, not a Measure; this was not reworked.
- **Build relics a simple player never triggers** (Sympathetic Cut, The Changeling, The Delphic Tripod) remain. They are fine for a human who builds for them, but the bots cannot judge them.
- **Auspices are learned by seeing them.** The First Measure always shows a Lamp, and the Codex and every tip explain them, but no tutorial line points one out.
- **Only scripted browser checks were run**, not a human playtest. How the Auspices read at a glance, and whether keepsakes feel like a choice, needs people.
