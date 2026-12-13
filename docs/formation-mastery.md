# Formation mastery, studies and breakthroughs

Mastery used to come only from the Workshop: a formation stayed at level I until a study was bought for it. Now it grows from play. Every formation starts at Mastery I, completing it earns practice, and practice turns into levels without a ceiling. The Workshop's study bay sells three things: Standard Studies, Advanced Studies and Breakthroughs. A breakthrough multiplies a whole formation.

The rules live in `src/game/mastery.ts`, and the numbers in `src/game/defs.ts` (`FORMATION_DEFS`, `STUDY_LEVELS`, `STUDY_PRICES`, `STUDY_WEIGHTS`, `BREAKTHROUGHS`). Tests are in `tests/mastery.test.ts`.

## Practice

- **One practice per completion.** Each legitimate completion of a formation earns 1 practice toward its next level.
- **No rising requirement.** Every level of a formation asks the same number of completions (the table below). Practice beyond a level carries over toward the next one, and there is no maximum level.
- **A level counts from the next action.** The action that reaches a level is scored at the old level, and the preview says so.
- **Several formations in one action.** Each distinct formation earns 1 practice. A Double Mill earns 1 for the Double, however many lines it closed. Spectrum, Equilibrium and Perfect Ring each earn 1 every time they are awarded. Two Perfect Rings awarded at once earn 2.
- **What earns nothing.** Resonance and relic retriggers earn no practice: they are not completions. A formation an Omen or Affliction prevents is never completed, so it earns nothing.
- **Kept apart.** Lifetime completions (`practised` levels × threshold + `practice`) are recorded separately from levels bought (`studied`) and levels granted by relics (`granted`). A study never adds completions.
- **Restarting a Measure** (Last Rites, a forced challenge) gives back what the Measure taught: its practice, and the levels practice and relics added in it (`measureStart`, `forget`). Studies and breakthroughs were bought before it and stay. Nothing earned in an earlier Measure is lost.

## Values

Level I pays the Level I bonus. Each level above I adds the per-level bonus. Each level above I also adds 5 percentage points of standard resonance retention: 50% at level I, up to 100%, which is all of it.

| Formation | Completions a level | Level I | Per level | Paid |
| --- | --- | --- | --- | --- |
| Simple Mill | 5 | +0 | +30 | per line |
| Linked Mill | 4 | +30 | +45 | per line |
| Restoration | 4 | +15 | +40 | per line |
| Double Mill | 3 | +50 | +50 | per line |
| Exchange | 3 | +50 | +65 | per line |
| Bridge | 2 | +70 | +80 | per line |
| Spectrum | 2 | +150 | +200 | once a Measure |
| Equilibrium | 2 | +75 | +125 | once a Measure |
| Perfect Ring | 1 | +300 | +350 | once a Measure |

Restoration is no longer a penalty: Level I pays +15. The Rosetta Stone still doubles a positive bonus at every level.

## The study bay

| Offer | Price | Effect |
| --- | --- | --- |
| Standard Study | $4 | +1 level |
| Advanced Study | $8 | +3 levels |
| First Breakthrough | $8 | ×2, needs Mastery III |
| Second Breakthrough | $12 | ×3, needs Mastery V |
| Third Breakthrough | $16 | ×4, needs Mastery VII |

- **One a visit.** A visit sells one study or breakthrough. Restocking the case does not reset this (`visit.studied`).
- **Practice is kept.** Studies and relic grants keep the practice already earned toward the next level.
- **What the bay offers.** The bay rolls its kind first: Standard 65, Advanced 25, Breakthrough 10. A breakthrough is rolled only when some formation can take one: its owned mastery has reached the next tier's level, and the tiers below are held. With none ready, the breakthrough's share goes to the other two in proportion.
- **Which formation.** The formation is drawn by the Workshop's leanings (`src/game/affinity.ts`). The leanings include a moderate pull toward formations the practitioner has developed, from their mastery, the levels bought for them and their breakthroughs. A capped signal adds to what the practitioner plays, so an unplayed formation still turns up.
- **Seeded.** Every roll comes from the run's seed. The same seed and the same choices give the same case.

## Breakthroughs

- **Bought in order.** First, then Second, then Third. Each replaces the one before: a third breakthrough scores ×4, not ×2 × 3 × 4.
- **On a line** (Simple, Linked, Restoration, Double, Exchange, Bridge), the breakthrough is the mill's first multiplier. It multiplies the whole mill, stones and formation bonus alike, before every other multiplier. A Double Mill applies it once to each of its lines, never twice to one.
- **On a board formation** (Spectrum, Equilibrium, Perfect Ring), it multiplies the award after every other change to the award.
- **The worked example.** A Restoration at Mastery IX has a bonus of 15 + 8 × 40 = 335, which the Rosetta Stone doubles to 670. With 370 in stones, a Second Breakthrough (×3) and a ×2 relic, it scores (370 + 670) × 3 × 2 = 6,240. `tests/mastery.test.ts` checks this case.
- Big scores stay exact: the bigint path multiplies in the same order.

## Relics, Omens and Afflictions

| Thing | What it does now |
| --- | --- |
| Threefold Pact | On completing Spectrum, raises Simple, Double, Linked and Restoration one level each, keeping practice. Counted as `granted`, not as completions. |
| The Keystone | A Bridge scores ×4 and raises Bridge one level after scoring, keeping practice. A Bridge breakthrough multiplies the line first, then the ×4. |
| The Rosetta Stone | Doubles a positive bonus at every level. A breakthrough multiplies the doubled bonus. |
| Crown of Rings and the other multiplier relics | Unchanged. On a line they apply after the breakthrough. On an award the breakthrough comes last. The product is the same either way. |
| False Geometry | Every formation scores as Mastery I, and no breakthrough applies. Mastery and breakthroughs are kept, and practice is still earned. |
| The Great Forgetting | No formation bonus and no breakthrough this Measure. Practice is still earned. |
| The Great Silence and other Omens that prevent a formation | Nothing completed, so no practice. Nothing earned is ever taken away. |

`src/omens.ts` writes the table's note for both suppressing Omens: the effective mastery this Measure, then what is owned, then "Practice is still earned."

## On the table

- **Practice ticks.** After the reckoning, each formation that earned practice shows a small hand-written tick: "+1 practice · Linked Mill 3/4 toward IV".
- **A new level** gets its own plate: "MASTERY INCREASED", then the formation, the old and new level, and the old and new bonus. The relic is named when a relic granted the level. The Ledger's key glows for a moment.
- **Breakthroughs in the cascade.** A mill with a breakthrough shows the breakthrough as its own step, with its own sound, before the other multipliers. A board award with one shows its base, then "Breakthrough ×N".
- **Each formation's flourish.** Each formation lights its own lines in its own way: a Linked Mill lights the mills it touches, an Exchange the line it left, a Bridge its two supports, a Double every fresh line, a Spectrum each line in its own colour, and a Perfect Ring sounds its flourish.
- **The banner** over a scoring action names the formation's mastery, bonus and breakthrough.
- **The preview** says when an action would raise a mastery.
- **Tempo and motion.** Every beat follows the tempo, hurries with the rest of the reckoning, and keeps still under reduced motion.

## The Ledger

The Formation Ledger is a two-page manuscript. Each of the nine entries shows:

- the formation's sketch;
- its level as a Roman numeral in a ring;
- its current bonus, and its breakthrough factor in red;
- its practice as pips toward the next level;
- three wax seals for its breakthroughs, filled as they are bought.

The most developed formation is marked in the margin. It is chosen by levels above I, with each breakthrough counting as three. Under False Geometry or the Great Forgetting the entries say what is suppressed. A formation's tip gives its full standing: completions, where its levels came from, the next breakthrough and what it needs.

## The Workshop

Study cards are compact. A Standard or Advanced Study shows:

- the level change, such as "Mastery II → III";
- the bonus change, such as "+75 → +120";
- what that adds per line or award;
- the resonance retention it adds.

A breakthrough card shows its tier, the factor change (×1 → ×2), what it multiplies and the mastery it needs. Each kind has its own plate: brass for Studies, lapis for Advanced Studies and oxblood for Breakthroughs. A breakthrough's card has a gilt border with a wax seal.

Buying one lays a card over the Workshop: the formation, the change, and for a breakthrough the seal being pressed.

## Saves

A run saved before this change has no `progress`. `progressOf` fills it in: no practice yet, every level above I counted as studied, and no breakthroughs. Old shop offers without a `type` are Standard Studies. Old saves load and play on.

## Balance lab

See `docs/balance-lab.md` for how to run it. The results of this change are recorded below.
