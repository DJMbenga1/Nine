# Plan: the discard expansion, color Afflictions and Affliction density

Status: **approved**, with the four open decisions accepted and value adjustments allowed where the simulations call for them. All three stages are implemented: the discard relics, the color Afflictions and the denser budgets. Results are in `docs/balance-discard-color.md`.

This plan covers the final scope: nine discard relics, four color Afflictions, and one more affected point per Measure from Measure II on. Each part is fully integrated and tested. There are no new natures, stone types, currencies or progression systems, and no change to targets or base actions.

---

## 0. What the audit found

### 0.1 How things work today

| System | Where | What matters for this project |
| --- | --- | --- |
| Discard | `discardStone` in `src/game/game.ts` | Legal only with a stone in hand, an action left and **a stone in the bag**. It costs one action and swaps the stone for `bag[0]` in the same hand slot. The stone goes on `state.discard`. Prism wildness on it ends. Tenure ticks, `settleMeasure(null)` advances `steps` (Instability), then `conclude`. It scores nothing, has no relic hooks and plays no beats. The pile returns to the bag when the Measure ends (`bankStones`). |
| Draws | `placeStone`, `discardStone` | `bag[0]` is the top. Bag order is hidden: the bag tray sorts its stones (`present()` → `sortStones`). |
| Action pipeline | `commit()` | evaluate → settle instrument (Automaton refund, Prism wilds, RNG) → Accompanist → board/hand/bag → affinity → `applyScore` (growth, money, counters) → Embers leave → tenure → `settleMeasure` (Seals, Fractures, Vanishing, `steps+1`) → `conclude`. |
| Defeat | `conclude()` | Defeat when actions reach 0, or when there is no legal action. `hasLegalAction` counts a discard as legal (hand and bag both non-empty). |
| Scoring order | `evaluateTransition` in `src/game/scoring.ts` | stones (individual flats, then individual multipliers) → mill flats → **integer** whole-mill multipliers (`factor`) → Omen penalties (Fading, Stillness ×½) → resonance (sourced from each mill's total) → independent bonuses → deferred growth. **There is no percentage stage yet.** |
| Temporary wilds | `state.instrument.wilds` | The Prism only. A wild stone stays wild for the scoring of the action that plays it, and stops being wild afterwards. `effectiveQuery` drops the whole instrument under The Closed Eye, so these wild ids go with it. |
| Wildness and color | `isWildStone`, `wildAtPoint`, `winningColor` in `src/game/board.ts`, `balanceAmount` in `src/game/instruments.ts` | Color is read straight from `stone.color` in about 50 places. There is no "effective color" yet. |
| Placement legality | `placementTargets(state)`, `closedPoints()` | **Doesn't depend on the stone**: any open point takes any stone. `moveTargets` checks Fixed Form, Binding, Severance and closed points. |
| Affliction generation | `prepareMeasure` / `plan` / `draw` / `surveyOverlay` / `acceptable` / `generate` in `src/game/challenge.ts` | Seeded per Measure. Budget = `budgetCounts(points, range)`; Severance turns its units into connections (`round(units × connections/points)`). Validation is purely structural: usable lines, the largest open region, Seal feasibility, and the worst Instability phase. If nothing passes, it retries, then shrinks the budget. |
| Workshop leanings | `src/game/tags.ts`, `src/game/affinity.ts`, `src/game/workshop.ts` | Each ware has tags. The record is read only from scoring actions. Relic leanings are capped (strength 0.5, cap 3.5×), and rarity is rolled first and never weighed. |
| Playback | `src/reckoning.ts`, `playAction` in `src/main.ts` | Beats come only from the resolved result. Discards produce no beats and never reach the reckoning sheet. |
| Balance lab | `scripts/balance` | Greedy, beam (sees the bag) and shopping practitioners, plus relic and challenge trials. The greedy bot values a discard as "board potential − 6"; nothing values discard payoffs. |

Today there are 60 relics: 12 common, 20 uncommon, 24 rare, 4 legendary.

### 0.2 Gaps in the brief

- **The first brief has no Part 3.** It also names Hourstone, Seed, Chameleon, Copper, Ash and "Mercury" as natures. None of them exist in the code. With the revision ("no new innate stone abilities"), they are out of scope. Where the brief pairs one with a relic, I test the nearest existing piece instead:

  | Brief | Tested as |
  | --- | --- |
  | Hourstone | Hourglass |
  | Seed | Growth inscription and Ruby nature |
  | Copper | Gold nature and Gilded inscription |
  | Mercury + Prism | Mercury inscription with the Brush and the Prism instrument |
  | Chameleon + Balance | Dye and Stained Glass with The Balance |
  | "Accumulated Ash" | The Undertaker's running bonus |

  "Chameleon color selection" needs no interface.
- The engine applies Instability through `steps`, which every completed action already advances, discards included. The rule already holds; tests will pin it.
- The Automaton already counts only placements, so discards are already excluded. Tests will pin it.

### 0.3 Naming

| Proposed | Problem | Recommendation |
| --- | --- | --- |
| The Alchemist's Brush | Third "Alchemist" name, next to the relic Alchemist's Eye and the Final Omen The Alchemist's Folly. Players would confuse the three. | **Rename: The Limner's Brush.** A limner is an illuminator of manuscripts, which fits the world. |
| The Inkwell | The table already has an inkwell prop lying over the case's edge. | Keep the name; the medallion will look nothing like the prop. Rename it (e.g. The Blotter) if you prefer. |
| The Curator | Sits close to The Collector and The Collector's Eye. | Keep; the effect is distinct. |
| The Undertaker, The Chromatic Funeral | Slightly morbid, but STYLE allows eeriness. "Chromatic" already names a family (Bridge, Seal). | Keep. The flavor lines stay gentle. |

Wording follows STYLE: rules in plain text, "inscription" for enhancement, "the discard pile" for the physical pile. The bag tray keeps its "Set aside" pile heading.

---

## Stage 1: discard relics

### 1.1 The relics: final wording and values

Prices follow the preset in play (Playtest 4: $5, $7, $10, $15). Rarities are as proposed. The relic count becomes 69: 14 common, 23 uncommon, 27 rare, 5 legendary.

| Relic | Rarity | Rule (player-facing) | Notes |
| --- | --- | --- | --- |
| The Wastebasket | common | The first discard of each Measure costs no action. It still counts as an action for everything that counts actions, such as Instability. | `memory.wastebasket`. It changes only the cost, never legality: a discard still needs at least one action left. |
| The Pawnbroker | uncommon | Earn $1 whenever you discard a stone with at least one inscription. At most $3 a Measure. | Reads ownership, like The Unadorned and The Single Cut, so it still pays under The Erasure and The Alchemist's Folly: their text says the inscriptions "still count as owned". |
| The Kaleidoscope | rare | Once a red, a blue and a green stone have been discarded in a Measure, gain four actions. Once a Measure. | Counts the stone's own color when discarded. A prismatic stone counts for none. A temporary wild never counts twice. |
| The Curator | uncommon | When you discard, look at the next two stones in the bag and take one as the replacement. The other goes to the bottom of the bag. With one stone left, you draw it. | It reveals only those two stones, only while choosing. Cancelling changes nothing. |
| The Limner's Brush *(was The Alchemist's Brush)* | rare | A stone drawn to replace a discard is wild until it is played, discarded or the Measure ends. | Works like the Prism's wilds, but is kept on its own list (§1.4). |
| The Phoenix | legendary | The first time in a Measure that the bag is empty when an action ends, every stone in the discard pile goes back into the bag, shuffled, and each permanently gains +5 base value. Once a Measure; only when the discard pile holds a stone. | The exact trigger is in §1.3. |
| The Inkwell | common | A stone drawn to replace a discard permanently gains +2 base value. | |
| The Undertaker | uncommon | Every direct mill gains +10 points for each stone in the discard pile. | A mill flat, read live: it drops when the Phoenix empties the pile. |
| The Chromatic Funeral | rare | Each ordinary color discarded this Measure adds +15% to every later direct mill (+45% at most), after its multipliers, rounded down. | A new percentage stage (§1.5). Colors are read from the discard history (§1.2), so they stay counted after the Phoenix returns the stones. |

### 1.2 State

- **`state.discard`** stays the physical pile.
- **New fields on `RoundMemory`**, reset by `beginRound`. A Measure that ends, is restarted, or is abandoned leaves nothing behind.
  - `discards: { id: string; color: Color }[]` holds this Measure's discard **history**. Color is the stone's permanent color when it was discarded. The Kaleidoscope, the Funeral and the debug panel read this. Nothing removes entries from it.
  - `wastebasket: boolean`, `pawned: number` ($ paid this Measure), `kaleidoscope: boolean`, `phoenix: boolean`.
  - `brushed: string[]` holds the Brush's temporary wild ids.
- **New result types:**
  - `ActionResult.discard?: DiscardOutcome` describes one discard: the stone, its replacement, cost, refund, money, growth, wild, the Curator's offer and choice, and the Phoenix's return.
  - `ActionResult.phoenix?` covers a Phoenix that rises after a **placement**.

### 1.3 Discard resolution: one pipeline, in a fixed order

`discardStone(state, handIndex, { pick?: 0 | 1 })` becomes a thin wrapper over a single `resolveDiscard`. Placements share its last two steps through `afterDraw()`. Documented order:

1. **Legality** (unchanged): playing, at least one action left, a valid hand index, a stone in the bag. If the Curator is active and the bag holds two or more stones, `pick` chooses between them (default 0). A failed check returns the state untouched: no RNG drawn, nothing changed.
2. **Replacement selection**:
   - Without the Curator: `bag[0]`.
   - With the Curator: the chosen one of `bag[0..1]`. The other moves to the bottom of the bag.
   - The interface calls the pure `peekReplacements()` **before** step 1, so a cancelled choice never reaches the rules.
3. **Action cost:** 0 if the Wastebasket is active and unspent this Measure, else 1.
4. **The stone enters the discard pile and the history.** Any temporary wildness on it ends, from the Prism and the Brush alike.
5. **The replacement takes the same hand slot.**
6. **Abilities of the discarded stone:** the Pawnbroker.
7. **Abilities of the replacement:**
   - The Inkwell: +2 base, permanent and applied now.
   - The Brush: the replacement becomes wild, a temporary change.
8. **Color tracking and refunds:** the Kaleidoscope checks the history and, once, adds four actions.
9. **Money is paid.**
10. **Tenure ticks and the Measure settles** (`steps+1`, which Instability and Alternation read). This happens even when the discard was free.
11. **Bag replenishment (`afterDraw`):** the Phoenix rises if all of these hold:
    - the bag is empty;
    - the pile holds a stone;
    - it is active;
    - it hasn't risen this Measure.

    The pile is shuffled on the Attempt's seeded stream and becomes the bag. Each returned stone keeps its id, nature, inscriptions and value, then gains +5.
12. **Measure completion and defeat (`conclude`)** run last, after every refund. A discard on the last action that triggers the Kaleidoscope leaves four actions, so the Measure goes on.

**Placements:**
- A placement runs `afterDraw` after its Embers have left and before `settleMeasure` and `conclude`.
- If Second Life returns an Ember to the bag in the same action, the bag isn't empty, so the Phoenix waits.
- A discard that draws the last stone puts the discarded stone in the pile first (step 4), so it comes straight back with the rest.

**Why this can't loop:**
- The Wastebasket, the Kaleidoscope and the Phoenix each fire at most once a Measure.
- The Pawnbroker pays at most $3 a Measure.
- Every discard still needs at least one action left.
- No effect produces an action that produces another.

### 1.4 Temporary wilds, centralized

- **One function, `temporaryWilds(state)`**, returns the Prism's ids (only while the instrument is active) and the Brush's ids (only while relics are active). Scoring, standing lines, the Prism's draw and (in Stage 2) entry rules all call it.
- **Each source keeps its own list.**
  - The Closed Eye silences the Prism's wilds and leaves the Brush's alone. The Hollow does the reverse.
  - The Prism skips a stone the Brush has already made wild, so it never spends a grant twice.
  - A Brush wild never counts as the instrument helping, so it can't wake The Accompanist.
- **Both lists empty when the Measure begins** (`roundInstrument`, `emptyMemory`). Neither ever writes to `Stone`, so nothing becomes permanent and nothing leaks into the next Measure.

### 1.5 Scoring

- **The Undertaker** is a mill flat read from `query.discardCount`. It is multiplied like every flat.
- **The Chromatic Funeral** is a new `MillBreakdown.boost: { label, percent, relic }`.
  - **Formula:** `total = floor(raw × factor × (100 + percent) / 100)`.
  - **Where it applies:** after every whole-mill multiplier and before Omen penalties, keeping the documented rule that penalties come last.
  - **Resonance:** resonance starts from the boosted total, as it does for every multiplier. Resonance awards, Aftershock, Spectrum, Perfect Ring and the Returning Note aren't direct mills, so they aren't boosted again. Nothing is multiplied twice.
  - **Omens:** The Eclipse leaves it alone, because it is a whole-mill effect.
  - **Display:** the reckoning, the forecast and the sheet show it as "Chromatic Funeral +30%".
- **Previews:** `scoreQuery` passes `discardCount`, the Funeral's colors and the Brush's wilds, so placement previews include both relics.

### 1.6 Interactions

| With | Result |
| --- | --- |
| The Automaton | Discards never count as placements. Pinned by a test. |
| The Prism | Separate lists (§1.4). A stone wild from both is simply wild. Neither makes anything permanent. |
| The Balance | Counts stones by color as before; a Brush wild keeps its color. Stage 2 changes Balance to read effective color. |
| Instability, Alternation | Every successful discard advances them, free or refunded. A cancelled one doesn't. |
| The Hollow | Silences all nine; their memory never fills. |
| The Erasure, The Folly | The Pawnbroker still pays (ownership). Growth from Inkwell and Phoenix is kept, as the Folly's text says. |
| The Black Sun, The Pale Stone, The Extinguished, The Dissonance | No discard effect is a nature or a retrigger, so nothing changes. |
| The Fixed Form | Its own text already says "discarding is unchanged". |
| The Empty Hand, The Short Measure | The rules are unchanged; these relics simply matter more. |
| Ninth Bell | A free discard at one action left keeps the bell's turn. |
| Second Life, Sanctuary, Embers | Embers go to `ashes`, not the pile, so the Undertaker doesn't count them. |
| Dye, Polish, Replicate, Cull, The Inheritance, The Lapidary | They change permanent values in the Workshop. Phoenix and Inkwell growth survives Replicate. |
| Spectrum, Perfect Ring, Restoration, simultaneous mills, mastery, engravings | The Undertaker and the Funeral apply once per direct mill, after formation flats. A Double Mill gets them on each line. |
| Endless | Everything resets per Measure. The relics stay in the Workshop pool Beyond the Ninth. |

### 1.7 Workshop and leanings

- **New tag: `discard`** (documented in `tags.ts`). I'd rather not add separate "hand" and "bag" tags: "hand manipulation" maps to `discard` and "bag management" maps to the existing `bag-small`.

  | Relic | Tags |
  | --- | --- |
  | Wastebasket | discard 1, actions 0.6 |
  | Pawnbroker | discard 0.8, economy 1, inscribed 0.5 |
  | Kaleidoscope | discard 1, actions 0.8, polychrome 0.7 |
  | Curator | discard 1, bag-small 0.3 |
  | Brush | discard 0.8, wild 1 |
  | Phoenix | discard 1, growth 0.7, bag-small 0.5 |
  | Inkwell | discard 0.9, growth 0.8 |
  | Undertaker | discard 1 |
  | Funeral | discard 1, polychrome 0.8 |

- **Shared tags link discard relics to existing wares:**
  - polychrome → Trinity, The Mint, Chromatic Bridge, the Chromatic Seal, Dye
  - wild → Prism, Prismatic, The Wild Court
  - actions → Hourglass, The Dividend, The Accompanist
  - growth → the Growth inscription, Infusion, Redoubled
  - economy → Gilded and Gold
  - bag-small → the Cull, Small Fortune
- **Build reading:** owned discard relics count through `RELIC_TAGS`, as relics already do.
- **Record:** a new `observeDiscard()` adds `discard` evidence (plus the triggering relic's tags at the usual relic weight) **only when a discard relic actually did something**. This follows the existing rule that only play that paid off counts. A plain discard records nothing.
- **Limits:** the 3.5× cap, relic strength 0.5 and rarity-first rolls are untouched. Discard relics make up 9 of 69 relics (13%), with no guarantees and no new bays.

### 1.8 Interface and feedback

- **A discard forecast before you commit.** When a hand stone is selected, a slip by the Discard key lists everything known.
  - **What it lists:** cost (1 or "free: The Wastebasket"), Pawnbroker +$1, the Kaleidoscope's progress or refund, the Funeral's new color and %, the Undertaker's new per-mill bonus, Inkwell +2, Brush wild, and the Phoenix ("this draw empties the bag: 3 stones return, +5 each").
  - **How it's built:** it runs the real pipeline on a copy of the state, so the forecast always matches the result.
  - **What it hides:** it never names the replacement, except through the Curator's own choice.
- **The Curator's choice:**
  - Pressing Discard opens a small tray (the same object language as the Workshop's choosers) with the two stones and their tips.
  - Each stone is a button. Escape or "Keep my hand" cancels. Arrow keys and Tab move between them; a tap works on touch.
  - Nothing is drawn or changed until a stone is chosen.
- **Beats** (new kinds in `reckoning.ts`), played at the current tempo, hurried by Space or Enter, instant under reduced motion:
  1. The discarded stone drops to the pile.
  2. The replacement rises from the pouch.
  3. "Free" is written in verdigris by the pegs for the Wastebasket.
  4. "+4 actions" in verdigris for the Kaleidoscope.
  5. Coins fall to the purse for the Pawnbroker.
  6. A bone tag "base 10 → 12" is pinned to the replacement in hand for the Inkwell.
  7. The three-color enamel glints over the replacement for the Brush.
  8. For the Phoenix, the pouch flares gilt and the returned stones are counted, each with its tag.

  A discard with any relic effect also fills the reckoning sheet, so "why did that happen" always has an answer.
- **Progress on the relics, not the board:**
  - **Rack medallions** carry small stepped marks:
    - the Kaleidoscope and the Funeral get three color pips, each in its color's shape (round, square, hexagon);
    - the Undertaker shows "+30";
    - the Pawnbroker, coins from 0 to 3;
    - the Wastebasket, its lid open or closed;
    - the Phoenix, lit or spent.
  - **Tooltips** say why each value is what it is, e.g. "3 stones in the discard pile: +30 to each direct mill".
- **The discard pile:**
  - The Discard key carries a small count of the pile.
  - A click opens the bag tray at "Set aside", with a new "This Measure's discards" strip showing the history: colors with shapes, pile versus returned, and each discard relic's state.
  - Nothing new is added to the board.
- **Records and docs:**
  - The playtest notes gain a discards column, and the closing record notes the Phoenix and the Kaleidoscope.
  - The Codex gets a short "Discarding" entry, and the relic pages update.
  - The art bible's relic sheet updates.
- **Art:** nine new medallion drawings in the existing sigil grammar (dots for stones, coins, steps for growth; color only where the relic is about color), each readable at 23 px, plus a unique flavor line each in `lore.ts`. The existing art tests enforce uniqueness.

### 1.9 Bots

- **A discard-aware greedy bot.** It values a discard from the same forecast the player sees, using:
  - refunded actions, times the Measure's points per action so far;
  - money;
  - growth;
  - the Funeral and Undertaker gain over the actions left;
  - how badly the discarded stone fits the board.
- **The beam bot** already explores discards; it will branch on both Curator choices.
- **New lab strategies:**
  - discard archetypes granted their relics (economy, scoring, manipulation, hybrid);
  - shoppers who favor discard relics;
  - unchanged ordinary practitioners as the control.

---

## Stage 2: color Afflictions

### 2.1 Color, centralized

New `src/game/color.ts`, the only place these questions are answered:

- **`effectiveColor(stone, pos, ctx)`:** the Stained Glass color at `pos` if there is one, else the stone's permanent color.
- **`wildAt(stone, pos, ctx)`:** wild if any of these holds:
  - the stone is naturally prismatic (by its **permanent** color);
  - it has a Prism inscription (unless inscriptions are silenced, or the point is dormant);
  - its point has the Prismatic engraving (unless engravings are silenced, or the point is dormant);
  - it is a temporary wild (`temporaryWilds`).
- **`entryBlock(state, stone, to, from?)`:** returns `null`, or one of `'closed' | 'locked' | 'alternation' | 'discord'` with an explanation. Every legality check calls it:
  - `placementTargets(state, handIndex)` (per stone; without an index it still returns structurally open points);
  - `moveTargets`, `canPlace` / `canMove`;
  - `placeStone` / `moveStone`, which return the reason;
  - `hasLegalAction`, now per stone;
  - previews, the bots and the interface.

**Decision (recommended): a wild stone stays wild on Stained Glass.**
- A stone's three attributes stay separate: permanent color, effective color, wild status.
- A naturally prismatic stone on red glass is red for anything that reads color, such as The Balance, and it is still wild.
- The Colorless Crown keeps reading the permanent color ("naturally prismatic").
- **Alternative:** glass overrides natural prismatic wildness. It is a harsher obstacle and more literal, but it makes the rules harder to state.

Scoring reads effective color everywhere a mill's color matters:
- mill formation and color: `winningColor`, standing lines, `lineColor`;
- Spectrum, Trinity, Chromatic Bridge;
- The Mint, the Chromatic Seal, Seals (Crimson, Azure, Jade), Monochrome's mill color;
- The Balance, by effective color, leaving out stones whose effective color is prismatic;
- the color shown on each stone's float.

Stained Glass is passed to scoring as `ScoreChallenge.stain`, like Dormancy, so previews and results agree by construction. `Stone.color` is never written by an Affliction. Discards and the hand use permanent colors, since no stone in hand stands on a point.

### 2.2 The four Afflictions

**Stained Glass** (from III)
- **Rule:** "A stone here is [red] while it stands here. Its own color returns when it leaves."
- **Mark:** a glass inset in the color's own shape (round, chamfered square, hexagon), divided by lead cames.
- **When occupied:** a glass collar stays visible around the stone. The stone's tip reads "Blue stone, red on Stained Glass".

**Color Lock** (from IV)
- **Rule:** "Only [green] stones or wild stones may enter this point, by placing or moving. A stone already here is unaffected. It scores, resonates and keeps engravings as usual."
- **Matching:** checked against the entering stone's color and wildness at this point, so a Prismatic engraving on the point lets any stone in (a reward for an investment the player made).
- **Mark:** a small enamel padlock whose keyhole has the color's shape.

**Discord** (from V)
- **Decision (recommended): an entry rule.** "A stone can't enter either end of this connection while the other end holds a stone of the same ordinary color. Wild stones are exempt. Stones can still slide along it, and resonance still crosses it."
- **Why entry rather than "never both at once":**
  - A Prism or Brush wild stops being wild once played. Under a "never both at once" rule, two reds could end up across a Discord with nothing to resolve it.
  - Checking at entry (with the stone as it enters, as scoring already does) can never leave an illegal board. Nothing is ever evicted.
- **Movement:** sliding along the Discord connection itself vacates the origin first, so it's never blocked by itself.
- **Mark:** at the connection's midpoint, a lozenge holding two crescents turned away from each other, in ash. The groove stays **unbroken**, so it never reads as a Severance (two bars across an interrupted groove).

**Alternation** (from VII)
- **Rule:** "Only a stone of the required color, or a wild stone, may enter. The requirement turns red → blue → green after every action, discards included. A stone already here stays."
- **Clock:** it shares the Instability clock (`steps`), so a restarted Measure resets it, and a cancelled action never turns it.
- **Mark:** a tiny three-segment dial; each segment has a color and that color's shape. A pointer marks the current color and a notch the next one. The pointer clicks round one step per action (stepped motion; still under reduced motion).
- **Tooltip:** "Now green. After your next action, red; then blue."

**What a blocked entry looks like:**
- The point isn't highlighted as a target.
- Hovering, dragging over or clicking it shows the reason in ash beside it, e.g. "Color Lock: green or wild only".
- A drop there returns the stone to the hand with the same note.
- Keyboard and screen-reader labels carry the same reason.

### 2.3 Generation and fairness

**Introduction and frequency**
- `INTRODUCED`: stained 3, locked 4, discord 5, alternating 7. Beyond the Ninth, all four can appear.
- Measure III's scheduled list becomes `['binding', 'severance', 'stained']`.
- **Kind weights replace today's uniform pick:** existing kinds 1, stained 0.9, locked 0.7, discord 0.5, alternating 0.35. This gives the order you asked for, and the old kinds keep the same frequencies relative to one another.
- **Colors** for stained, locked and alternating points come from the same seeded placement stream. No more than two marks of one color go on one Measure, so no color is singled out.

**Pairs**
- Added:
  - stained+severance, stained+binding, stained+seal, stained+insulated;
  - locked+severance, locked+insulated, locked+fracture;
  - discord+binding, discord+sealed, discord+dormant;
  - alternating+dormant, alternating+insulated.
- **Never paired**, because they stack hard restrictions:
  - locked+sealed, locked+binding;
  - discord+severance (two connection marks, confusing grooves);
  - alternating+unstable (two clocks);
  - stained+discord;
  - any two color kinds together.
- **Triples:** one new late triple, stained+fracture+insulated. Triples are otherwise unchanged.

**Placement rules inside a draw**
- A point carries one mark, as today.
- Discord never lands on a severed connection.
- Discord never touches a point with a color mark.

**Validation:** `surveyOverlay` / `acceptable` gain color checks; all existing checks stay.
- **Lines per color:** for each of red, blue and green, count the lines a player with **no wild stones** could complete in that color. Each point must accept that color, by these rules:
  - glass forces its own color;
  - a lock admits only its color;
  - a Discord connection inside a line rules that line out;
  - Alternation is satisfiable by timing.

  Each color must keep at least the existing usable-line floor.
- **This doesn't read the collection.** Challenges must stay seed-only so the Workshop can show them in advance, and a collection changes in the Workshop. Instead, every color keeps enough lines, so a mostly one-color bag (9/4/2, or one dyed to a single color) is never stranded.
- **Opening moves:** for each color, at the Measure's first action and at every Instability and Alternation phase, at least half of the open points must accept a stone of that color. Combined with the discard always being legal while the bag holds stones, this rules out an opening deadlock for any hand, including under The Empty Hand.
- **Seals:** Crimson, Azure and Jade need a line usable in their own color; the rest are unchanged.
- **Fallback:** retry, then shrink the budget, as today. An invalid board is never forced.
- **Omens:** The Fixed Form drops Binding, Severance and Fracture today, and Discord joins them only when movement is the issue. Nothing assumes a relic, wild stone or instrument.

### 2.4 Interface, tools and docs

- **The board's challenge layer** draws the four new marks (`src/omenview.ts`): ash outline, colored inset, distinct shape. They're placed on the point's rim, so engravings, stones, mill glows and move highlights stay readable.
- **Words** for every new mark appear in:
  - the legend, point notes and tooltips;
  - the board inspector (the Measure disc and plate);
  - the Workshop's notice;
  - the **engraving tray's upcoming-Affliction notes**, with required colors.
- **The Codex** Affliction page and the art bible get one entry per Affliction.
- **The debug panel:**
  - forced kinds include the new four;
  - a mark toggle with a color selector;
  - an "advance Alternation" button;
  - the color-feasibility numbers in the structural report.
- **Bots** use per-stone legality.

---

## Stage 3: one more affected point a Measure

- **`CHALLENGE_CONFIG.extraUnits = 1`.** From Measure II on, it is added to both ends of the board-adjusted `budgetCounts` result, Beyond the Ninth included. Measure I stays clear.
- **The extra point is drawn without spending any extra randomness** (the same `nextInt(hi−lo+1)` draw), so seeds stay deterministic.
- **Physical Omens get the same +1:**
  - The Missing Points and The Ninth Seal: +1 point.
  - The Severance: + one point's worth of connections, converted as Severance parts already are, `max(1, round(connections/points))`. That is +1 connection on Classic and +2 on the Weaver.
- **The safeguards are untouched:** validation, retries and budget reduction all work as today. A board that can't take the extra point falls back as it does now.
- **Expected budgets:**

  | Board | II | III | IV | V | VI | VII | VIII | IX |
  | --- | --- | --- | --- | --- | --- | --- | --- | --- |
  | Classic (24) | 3 | 3 | 4–5 | 5 | 5 | 6–7 | 7–8 | 7–9 |
  | Weaver (24) | 3 | 3 | 4–5 | 5 | 5 | 6–7 | 7–8 | 7–9 |
  | Fractured (24) | 3 | 3 | 4–5 | 5 | 5 | 6–7 | 7–8 | 7–9 |
  | Nexus (25) | 3–4 | 3–4 | 4–5 | 5–6 | 5–6 | 6–7 | 8 | 8–9 |
  | Labyrinth (32) | 3–4 | 4 | 5–6 | 6–7 | 6–7 | 8–9 | 9–10 | 9–12 |
  | Ascetic (16) | 2 | 3 | 3 | 4 | 4 | 5 | 5 | 5–6 |

  The Ascetic (16 points, 8 lines) will fall back to a smaller budget most often. The report will say how often.
- **README and docs:** the Affliction rhythm text and tables are updated.

---

## Testing

Every stage lands with its own tests. The full suite, the production build and a browser pass run at the end of each stage, before anything is combined.

**Stage 1**
- **Each relic alone and in combination:**
  - Kaleidoscope + Wastebasket + Hourglass;
  - Undertaker + Funeral;
  - Inkwell + Phoenix + Growth or Ruby;
  - Curator + Brush;
  - Brush + the Prism instrument;
  - Pawnbroker + Gold or Gilded.
- **Edges:**
  - empty bag (discard refused); one stone in the bag (the Curator draws normally); two stones; an empty hand;
  - a discard on the last action (survives with the Kaleidoscope, falls without it);
  - a free discard that also refunds (no extra refund);
  - several refunds in one action (Kaleidoscope + Automaton + Accompanist stay independent).
- **Once-a-Measure limits:** across a Measure ending, a Measure restarted, an Attempt abandoned and a new one begun.
- **Suppression:** under The Hollow, The Erasure, The Folly and The Closed Eye.
- **Temporary wilds:** the Brush and the Prism coexist, never become permanent and never carry into the next Measure.
- **History versus pile.**
- **The Phoenix:**
  - triggered by a discard and by a placement;
  - with Second Life refilling the bag;
  - never twice;
  - with an empty pile;
  - identity, inscriptions and values preserved;
  - a seeded shuffle.
- **Conservation:** for thousands of random discard-heavy actions, the collection's stone ids stay the same set with no duplicates.
- **Determinism:** the same seed and choices give the same Attempt.
- **Forecasts match:** the discard forecast and the placement preview equal the results.
- **Beats:** reckoning beats still sum to the exact score.
- **Coverage:** every board and instrument, and Endless.

**Stage 2**
- **Effective color and wildness:** a truth table of every wild source × glass × dormant × suppression.
- **Entry rules** for placement and movement, sliding along a Discord connection, and expiring wilds next to a Discord.
- **Alternation:** turns on discards, free or refunded; doesn't turn on a cancel; resets on a restart.
- **Scoring:** Balance, Spectrum, Trinity, Seals and the Mint read effective color.
- **Previews equal results** on stained boards.
- **Legal-action and defeat detection.**
- **Generation invariants:** every board × 1,000 seeds × Measures II–IX, with every Omen of each tier.

**Stage 3:** exact budgets per board and Measure, Measure I clear, physical Omens +1, and seeded generation still deterministic.

**Interface (Playwright, real browser), with screenshots in `docs/screens/0.12/`:**
- the Curator tray, cancel and choose, by keyboard and touch;
- the discard forecast;
- every beat at all three tempos and under reduced motion;
- hurrying a discard mid-play;
- rapid clicking (one discard resolves exactly once);
- medallion progress and the discard strip;
- each color mark empty and occupied, with engravings, and the Alternation dial turning;
- the blocked-entry notes on hover, drag, click and keyboard;
- the Workshop's engraving tray with upcoming color marks;
- the Codex pages.

---

## Simulations and the report (`docs/balance-discard-color.md`)

**1. Generation, old versus new.** A new `sim/afflictions.ts` runs four configurations: as today, +color, +density, and both together. Each runs every board × 1,000 seeds × Measures II–IX, plus a sample Beyond the Ninth. It reports:
- average affected points and connections;
- how often each kind appears, alone and in mixtures;
- retries and how often budgets were reduced;
- usable lines and lines usable in each color;
- legal opening moves per color;
- structural dead ends.

**2. Play.** Run through the lab, on the same seeds for every group:
- ordinary practitioners as today, as the control;
- the discard archetypes, each with its relics: economy (Wastebasket, Pawnbroker, Kaleidoscope); scoring (Undertaker, Funeral, Inkwell); manipulation (Curator, Brush, Phoenix); and a hybrid;
- shoppers who favor discard relics.

It covers early, middle and late Measures and how far each gets Beyond the Ninth. It reports completion rates, where Attempts end, actions left, discards per Measure, money, growth, and Measures that ended with no legal move. Each stage is measured alone and then all together.

**3. Relic trials.** Each new relic's worth beside existing relics of the same rarity.

**Recommended balance changes go in a separate section, not into the code.** The likely candidates:
- The Chromatic Funeral may be weak alone at +15% (three discards cost three actions for +45%), but strong with the Kaleidoscope. Candidate: +20% a color.
- The Kaleidoscope (+4) might be too generous next to the Wastebasket. Candidate: +3.
- The Phoenix may be modest for a legendary on large bags. Candidate: +8, or no change.

Outcome: no value was changed. The hybrid build (Wastebasket, Kaleidoscope, Funeral) matched the strongest comparable build without discards, and a Kaleidoscope at +3 did nothing alone. See the report.

Targets, base actions and density stay as approved.

---

## Order of work and commits

1. **Stage 1:** engine and pipeline → scoring → content and tags → bots → interface and art → tests → sims → commit and push.
2. **Stage 2:** `color.ts` refactor (no behavior change, full suite green) → Afflictions → generation and validation → interface and art → tests → generation report → commit and push.
3. **Stage 3:** config and Omen budgets → tests → report → commit and push.
4. **Combined:** all three together, final report, README/STYLE/Codex sweep, browser pass, commit and push.

**Seeds:** adding relics and Affliction kinds changes what existing seeds produce from the first Workshop and from Measure III. Starting bags and Omen schedules don't change. Any test that pins a seed's outcome will be updated, and the commit will say which.
