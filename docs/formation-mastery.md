# Formation mastery, studies and breakthroughs

Mastery used to come only from the Workshop: a formation stayed at level I until a study was bought for it. Now it grows from play. Every formation starts at Mastery I, completing it earns practice, and practice turns into levels without a ceiling. The Workshop's study bay sells three things: Standard Studies, Advanced Studies and Breakthroughs. A breakthrough multiplies a whole formation.

The rules live in `src/game/mastery.ts`, and the numbers in `src/game/defs.ts` (`FORMATION_DEFS`, `STUDY_LEVELS`, `STUDY_PRICES`, `STUDY_WEIGHTS`, `BREAKTHROUGHS`). Tests are in `tests/mastery.test.ts`.

## Practice

- **One practice per completion.** Each legitimate completion of a formation earns 1 practice toward its next level.
- **No rising requirement.** Every level of a formation asks the same number of completions (the table below). Practice beyond a level carries over toward the next one, and there is no maximum level.
- **A level counts from the next action.** The action that reaches a level is scored at the old level, and the preview says so.
- **One formation in one action.** An action scores the highest formation it completes, and only that one earns practice. A Double Mill earns 1 for the Double, however many lines it closed. Two Perfect Rings closed at once score one ring and earn 1.
- **What earns nothing.** Resonance and relic retriggers earn no practice: they are not completions. A formation an Omen or Affliction prevents is never completed, so it earns nothing.
- **Kept apart.** Lifetime completions (`practised` levels × threshold + `practice`) are recorded separately from levels bought (`studied`) and levels granted by relics (`granted`). A study never adds completions.
- **Restarting a Measure** (Last Rites, a forced challenge) gives back what the Measure taught: its practice, and the levels practice and relics added in it (`measureStart`, `forget`). Studies and breakthroughs were bought before it and stay. Nothing earned in an earlier Measure is lost. Besides these, `restartRound` takes back the Measure's score, its counts (mills, formations, largest action), what The Reckoner learned in it and what the Workshop read of it (`forgetPending`). Its money, the base value its stones gained and its relics' growth (`relicGrowth`) remain, as Last Rites' text says, and its once-a-Measure limits start fresh (`beginRound`).

## Values

Level I pays the Level I bonus. Each level above I adds the per-level bonus. Each level above I also adds 5 percentage points of standard resonance retention: 50% at level I, up to 100%, which is all of it.

| Formation | Completions a level | Level I | Per level | Paid |
| --- | --- | --- | --- | --- |
| Simple Mill | 5 | +0 | +30 | per line |
| Restoration | 4 | +15 | +40 | per line |
| Linked Mill | 3 | +40 | +55 | per line |
| Double Mill | 3 | +55 | +55 | per line |
| Exchange | 3 | +105 | +120 | per line |
| Bridge | 3 | +150 | +165 | per line |
| Reflection | 3 | +300 | +450 | once per opposite pair per Measure |
| Spectrum | 2 | +375 | +450 | per set of three unused lines |
| Perfect Ring | 1 | +1000 | +1000 | once per ring per Measure |

Each action scores one formation. A new Perfect Ring takes priority over Spectrum, then Reflection. The winning board award replaces the direct bonus, breakthrough and practice of every line the action closed. Each line still sends resonance from its own points using the winning formation’s mastery.

When two lines close together, either is new this Measure and no board award scores, each line receives the Double Mill bonus. The action earns one Double Mill practice.

Rebuilding a scored line normally earns Restoration. If the line completes a new Spectrum, Reflection or Perfect Ring, that formation replaces Restoration for points, breakthroughs and practice. Two returning sides that close one new ring earn one Perfect Ring practice. Close the same two sides again this Measure and you earn two Restoration bonuses and one Restoration practice. Relics such as Ouroboros still recognize each reformed line.

Reflection requires two different mills of the same color that map onto each other under a half turn about the center. With The Dichroscope the two mills may have different ordinary colors. Wilds take the color of their mill. At Mastery III, Reflection pays 1,200 points. Its first breakthrough doubles the award to 2,400. A three-color Spectrum alone earns no Reflection practice.

Spectrum requires a standing mill in each ordinary color. Each line can contribute to one Spectrum per Measure, even if it changes color later. A mill that earned Reflection can support Spectrum on a later action. An action that completes both a Spectrum and a Reflection scores the Spectrum. Two sets completed at once score one and earn one practice, using the mastery level at the start of the action.

Restoration is no longer a penalty: Level I pays +15. The Corpus Hermeticum still doubles a positive bonus at every level.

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
- **What the bay offers.** The fourth bay normally offers a Study 40% of the time. If at least one formation can take its next Breakthrough, a Study offer has a fixed 20% chance to be a Breakthrough (8% per ordinary display). This applies on opening and every restock. Standard and Advanced divide the remaining share in a 65 to 25 ratio. With no formation ready they divide the entire Study share.
- **Which formation.** Each eligible formation has the same chance. Mastery and prior tiers determine eligibility for a Breakthrough. Completions, near misses and previous offers never raise the odds.
- **Seeded.** Every roll comes from the run's seed. The same seed gives the same case at the same Workshop and restock, passing over only what cannot be offered. See the [seed audit](seed-audit-2026-12-26.md).

## Breakthroughs

- **Bought in order.** First, then Second, then Third. Each replaces the one before: a third breakthrough scores ×4, not ×2 × 3 × 4.
- **On a line** (Simple, Linked, Restoration, Double, Exchange, Bridge), the breakthrough is the mill's first multiplier. It multiplies the whole mill, stones and formation bonus alike, before every other multiplier. A Double Mill applies it once to each of its lines, never twice to one.
- **On a board formation** (Spectrum, Reflection, Perfect Ring), it multiplies the award after every other change to the award.
- **The worked example.** A Restoration at Mastery IX has a bonus of 15 + 8 × 40 = 335, which the Corpus Hermeticum doubles to 670. With 370 in stones, a Second Breakthrough (×3) and a ×2 relic, it scores (370 + 670) × 3 × 2 = 6,240. `tests/mastery.test.ts` checks this case.
- Big scores stay exact: the bigint path multiplies in the same order.

## Relics, Omens and Afflictions

| Thing | What it does now |
| --- | --- |
| Threefold Pact | On completing Spectrum, raises Simple, Double, Linked and Restoration one level each, keeping practice. Counted as `granted`, not as completions. |
| The Turnstile | The first Exchange each Measure returns two actions per copy. |
| The Abutments | Forming separate groups of standing mills grants two actions per copy once per Measure. |
| The Dichroscope | Opposite mills of different ordinary colors can form a Reflection. Each keeps its color. Each distinct opposite pair can score once per Measure. |
| The Ninth Bell | On the final action, multiply each direct line by four after its formation bonus and breakthrough. Separate board awards keep their own multipliers. If the final action scores nothing, earlier scores stay unchanged. |
| The Smaragdine Tablet | Only newly completed lines can earn a board award. When one wins, it replaces the direct formation on every line scored by the turn, including lines that stood before it. |
| The Sacrificial Altar | Replay the standing line with its stones and applicable line bonuses. It earns no practice, sends no resonance and cannot trigger Restoration. Inscriptions remember the replay. |
| The Silver Diptych | Each copy scores the older of the two mills again when Reflection scores. The replay earns no practice. |
| The Memory Glass | After each Reflection, every later mill and replay this Attempt gains 40 points per copy. |
| The Delphic Tripod | Direct mills score ×3 while a Reflection stands, including the mill that completes the pair. The Reflection award stays separate. |
| Equilibrium | Once three mutually separate mills stand at the same time, triple each subsequent action’s total score until the Measure ends. The bonus survives a broken mill. |
| The Unison | Blocks both Spectrum and Reflection awards and practice. |
| The Keystone | A Bridge scores ×4 and raises Bridge one level after scoring, keeping practice. A Bridge breakthrough multiplies the line first, then the ×4. |
| The Corpus Hermeticum | Doubles a positive bonus at every level. A breakthrough multiplies the doubled bonus. |
| Crown of Rings and the other multiplier relics | Unchanged. On a line they apply after the breakthrough. On an award the breakthrough comes last. The product is the same either way. |
| The False Geometry | Every formation scores as Mastery I, and no breakthrough applies. Mastery and breakthroughs are kept, and practice is still earned. |
| The Great Forgetting | No formation bonus and no breakthrough this Measure. Practice is still earned. |
| The Great Silence and other Omens that prevent a formation | Nothing completed, so no practice. Nothing earned is ever taken away. |

`src/omens.ts` writes the table's note for both suppressing Omens: the effective mastery this Measure, then what is owned, then "Practice is still earned."

## On the table

- **Practice ticks.** After the reckoning, each formation that earned practice shows a small hand-written tick: "+1 practice · Linked Mill 2/3 toward IV".
- **A new level** gets its own plate: "MASTERY INCREASED", then the formation, the old and new level, and the old and new bonus. The relic is named when a relic granted the level. The Ledger's key glows for a moment.
- **Breakthroughs in the cascade.** A mill with a breakthrough shows the breakthrough as its own step, with its own sound, before the other multipliers. A board award with one shows its base, then "Breakthrough ×N".
- **Each formation's flourish.** Each formation lights its own lines in its own way: a Linked Mill lights the mills it touches, an Exchange the line it left, a Bridge its two supports, a Double every fresh line, a Spectrum each line in its own colour, and a Perfect Ring sounds its flourish.
- **The banner** over a scoring action names the formation's mastery, bonus and breakthrough.
- **The preview** says when an action would raise a mastery.
- **Tempo and motion.** Every beat follows the tempo, hurries with the rest of the reckoning, and keeps still under reduced motion.

## The Ledger

The Ledger lists formations by the bonus currently printed in each entry. Read down each of the three pages from left to right, or down the single column on a narrow screen. Double Mill uses the bonus for one line. Breakthrough factors appear separately. Entries with equal bonuses keep their starting order. The Codex uses the starting order throughout.

The Engraved Ledger shows the bonus per mill, line, pair, set or ring. It lists the practice earned and the increase per mastery level. The Double Mill entry also shows the combined bonus for two lines before multipliers. During play, the Ledger counts the pairs, sets and rings scored this Measure.

Each entry shows the following information.

- the formation's sketch, with three wax seals beneath it for its breakthroughs, filled as they are bought;
- its level as a red Roman numeral in a ring, with its practice toward the next level as small red dots under the ring;
- its current bonus, and its breakthrough factor on a blue badge;
- how many times it has scored;
- its rule, handwritten like the rest of the entry.

The most developed formation is marked in the margin. It is chosen by levels above I, with each breakthrough counting as three. Under The False Geometry or The Great Forgetting the entries say what is suppressed. Pointing at or focusing the level ring opens a short tip. The rest of the entry opens nothing, so tips never cover the Ledger while it is being read. The tip gives the next level's bonus, its resonance retention and the practice still needed.

**The Ledger does not advertise breakthroughs.** Neither the entry, its tip nor its seals say how a breakthrough is bought, what it costs or what mastery it needs. The Ledger shows a breakthrough only once it is held, on the blue badge and the pressed seal. The Codex, the glossary and the Workshop's card explain buying one.

## The Workshop

Study cards are compact. A Standard or Advanced Study shows:

- the level change, such as "Mastery II → III";
- the bonus change, such as "+75 → +120";
- what that adds per line or award;
- the resonance retention it adds.

A breakthrough card shows its tier, the factor change (×1 → ×2), what it multiplies and the mastery it needs. Each kind has its own plate: brass for Studies, lapis for Advanced Studies and oxblood for Breakthroughs. A breakthrough's card has a gilt border with a wax seal.

Buying one lays a card over the Workshop: the formation, the change, and for a breakthrough the seal being pressed.

## Saves

Version 1 attempts carry Equilibrium mastery, practice, breakthroughs, studies, Workshop offers and the current Measure’s award flag into Reflection. Previous receipts retain their original names and scores. Version 2 stores Equilibrium as a separate relic. Version 3 converts four-practice Linked Mill levels to three-practice levels in the current game and the Measure restart snapshot. Earned practice carries over, and the conversion leaves purchased and granted levels intact.

Version 4 keeps the number of Spectrum and Bridge completions in the current game and the Measure restart snapshot. Every two Spectrums and every three Bridges now earn a level. Studies, relic grants, breakthroughs and past scores stay unchanged.

A run saved before mastery was introduced has no `progress`. `progressOf` fills it in: no practice yet, every level above I counted as studied, and no breakthroughs. Old shop offers without a `type` are Standard Studies. Old saves load and play on.

## Balance lab

See `docs/balance-lab.md` for how to run it. The results of this change are recorded below.

Setup:
- `npm run balance -- --mode attempt --policies casual-hoarder,newcomer,casual,expert,planner,builder --seeds 36`.
- Playtest 6, seeds 1–36, spread over every board and device.
- "Before" is main just before this change (40ce8dc). "After" is this change.
- With 36 Attempts a win rate is good to about ±10–15 points.

| Practitioner | Before | After |
| --- | --- | --- |
| `casual-hoarder` (never shops) | 0/36 | 0/36 |
| `newcomer` | 0% | 0% |
| `casual` | 11% | 19% |
| `expert` | 28% | 53% |
| `planner` | 19% | 22% |
| `builder` | 25% | 53% |

**How mastery grows** (the shoppers; `expert` in brackets where it differs):
- **Levels.** The mean level over the nine formations rises from 1.0 to 1.7–1.8 by the Ninth. The mean of each Attempt's highest formation rises from 1.2–1.3 to 4.6–4.7. The highest anywhere was VIII.
- **Where levels come from.** An Attempt gains 5–6.5 levels: 70–75% from practice and the rest from studies, with 0–2% from relics.
- **Specialization.** In the median Attempt, the foremost formation holds 44–50% of the levels gained, and the rest are spread over two or three others. Builds lean toward one formation without being locked into it.
- **What gets completed.** Completions a Measure (`expert`): Simple 1.29, Linked 0.84, Restoration 0.62, Double 0.31, Exchange 0.07, Equilibrium 0.03, Perfect Ring 0.02, Spectrum 0.02, Bridge 0.01. A Simple Mill levels about every four Measures, a Linked Mill about every five, and a Restoration about every six or seven. The rare formations seldom level by practice alone.

**What is bought:**
- **Studies.** 0.75–1.06 Standard Studies and 0.17–0.22 Advanced Studies an Attempt.
- **Breakthroughs.** 0.03–0.08 an Attempt. The study bay sells something in 16–21% of Workshops, at $5–6 an Attempt, 7–9% of spending.
- **Breakthrough timing.** Breakthroughs are rare and late: a First Breakthrough after Measure V to VIII, mostly on Simple Mill. A formation must reach III first, and then the bay must roll a breakthrough (10%) for it. No practitioner bought a second.

**What it is worth:**
- Formation bonuses are 12–15% of all points scored, and breakthroughs 1–2%.
- **Where the extra wins come from.** It is mostly the new values, not the breakthroughs. `expert`'s formation bonuses a Measure rose from about 103 to about 220 points before multipliers, because Simple now pays +30 a level and Linked +45. A line's multipliers scale that bonus, so line points rose more:

  | Line points each (`expert`) | Before | After |
  | --- | --- | --- |
  | Simple | 259 | 400 |
  | Linked | 218 | 329 |
  | Double | 326 | 701 |
  | Restoration | 475 | 586 |

**Reading it:**
- Without the Workshop, still nobody keeps the Ninth.
- `newcomer` still never does.
- The losses still come late, in VI–IX.
- Practitioners who shop well keep the Ninth about twice as often as before. That is a real easing at the top, and the brief asked not to retune difficulty without a discussion, so nothing was tuned at first.
- The options were:
  - keep it;
  - raise the late targets (VII–IX) by about 10–15%;
  - trim the per-level bonus of the common direct formations (Simple +30, Linked +45), which carry most of the gain.
- After discussing it, the late targets were raised. That made Playtest 7, the previous default (see below).

**Caveats:**
- The rollout shoppers rate a ware by the next Measure alone, so they undervalue a breakthrough, whose worth grows with the formation's level.
- They also never build toward one formation on purpose.
- A person chasing a build will buy more breakthroughs than the lab does.

### Playtest 7: the late targets raised

Playtest 7 is Playtest 6 with Measures VI to IX a fifth higher. Everything else is unchanged: actions, bags, purse, prices and odds.

| Measure | VI | VII | VIII | IX | The Hollow's Ninth |
| --- | ---: | ---: | ---: | ---: | ---: |
| Playtest 6 | 1600 | 2600 | 3600 | 4200 | 1700 |
| Playtest 7 | 1900 | 3100 | 4300 | 5000 | 2050 |

**Candidates.** Each was run on seeds 1–36 with the new mastery rules. The figures are Ninths kept by `casual` / `expert` / `planner` / `builder`:

| Candidate | VI | VII | VIII | IX | Hollow | Won |
| --- | ---: | ---: | ---: | ---: | ---: | --- |
| Playtest 6 (no raise) | 1600 | 2600 | 3600 | 4200 | 1700 | 19% / 53% / 22% / 53% |
| VII–IX +10% | 1600 | 2850 | 3950 | 4600 | 1850 | 17% / 53% / 25% / 44% |
| VII–IX +15% | 1600 | 3000 | 4150 | 4850 | 1950 | 17% / 50% / 22% / 39% |
| **VI–IX +20% (chosen)** | 1900 | 3100 | 4300 | 5000 | 2050 | 14% / 47% / 19% / 44% |
| VI +15%, VII–IX +30% | 1850 | 3400 | 4700 | 5450 | 2200 | 17% / 47% / 17% / 44% |

- Raising only VII–IX barely touched the strongest shoppers. Their late scores run far past the targets, so a 10–15% raise is still well within reach.
- Raising VI as well brings `casual` and `planner` back near their rates before mastery changed. It costs the strong practitioners as much as the steeper late raise does.
- `expert` and `builder` stay higher than before. Both see the bag and search ahead, so they are upper bounds on skill, not models of people. Raising the targets far enough to pull them back down would have made the game much harder for everyone else.

**Confirmation, seeds 1–72.** The figures are Attempts out of 72 that kept each Measure, the Ninth being a win. "Playtest 6" is the old mastery rules, from `docs/balance-playtest-6.md`.

| Practitioner | Run | V | VI | VII | VIII | IX (won) |
| --- | --- | ---: | ---: | ---: | ---: | ---: |
| newcomer | Playtest 6 | 18 | 11 | 2 | 0 | 0 |
| newcomer | Playtest 7 | 27 | 12 | 5 | 1 | 0 |
| casual | Playtest 6 | 42 | 24 | 17 | 10 | 7 (10%) |
| casual | Playtest 7 | 52 | 28 | 19 | 11 | 10 (14%) |
| expert | Playtest 6 | 65 | 48 | 38 | 29 | 21 (29%) |
| expert | Playtest 7 | 62 | 49 | 41 | 32 | 25 (35%) |
| planner | Playtest 7 | 59 | 38 | 28 | 21 | 13 (18%) |

- More practitioners now reach the Sixth: mastery pays sooner, and the first five targets are unchanged.
- From there the climb looks much as it did under Playtest 6. The Sixth is the steepest step, and each later Measure loses a few more.
- The Ninth is kept a little more often than before mastery changed, not twice as often.
- Nobody keeps the Ninth without the Workshop, and `newcomer` still never does.

### Historical test of Spectrum and Equilibrium in Playtest 8

This test isolates the reward for repeating one layout. Starting at seed 1, we took the first 100 Classic/Astrolabe seeds with four stones of each color. We made all starting stones plain, disabled keepsakes, challenges and Auspices, and used the same seeds for each variant.

Each Measure, place the first usable stone in hand on line 0 for red, 4 for blue or 8 for green. Stop after nine placements or a clear. Buy only studies and breakthroughs for Spectrum or Equilibrium. Pick the affordable offer with the largest immediate increase in points, using the free reroll if no offer qualifies.

| Practice per level | Formation payouts | Wins in 100 attempts | Wins with at most two purchases |
| --- | --- | ---: | ---: |
| 2 | Original | 74 | 32 |
| **3** | **Original** | **27** | **0** |
| 3 | Both base and per-level values reduced by 10%, rounded | 22 | 0 |

Three practice per level made every winning attempt in this sample invest at least three times. Cutting points as well cost another five wins and would also weaken each formation when earned alone. These figures describe a fixed strategy under controlled conditions. Players can adapt to the board and buy other upgrades.

### Repeating the Spectrum test after Reflection

The same 100 seeds and placement policy won 27 times on `b1decc2` and 7 times after the change. The updated policy buys only Spectrum upgrades because its three fixed mills never satisfy Reflection. The old policy bought upgrades for both formations. Of the 100 attempts with Reflection, 83 fell short on Measure VI, 2 on VII, 7 on VIII and 1 on IX. This measures the cost of repeating the same nine placements with plain stones, without relics or Omens. A player who spends more actions or changes strategy has other ways to score.
