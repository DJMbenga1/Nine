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

Each Measure lays two or three **Auspices** on empty points: small gilt signs, drawn from the seed alone.

- Each acts **once**, on the first action that completes an eligible line through it. Then it fades.
- None falls on a point an Affliction touches, and no two share a line.

| Auspice | When it wakes | What it gives |
|---|---|---|
| Tide | a line through it completes | +1 action |
| Lamp | same | that line ×2 |
| Purse | same | +$3 |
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
  - *Small Fortune* and *The Hoarder* were resized to the smaller bag.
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
