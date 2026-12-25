# The balance lab

`npm run balance` plays whole Attempts headless, through the real rules in `src/game`, with scripted practitioners. This page records how Playtest 2 was found, and how to check a new preset.

All presets now use the full Measure target under every Omen. The historical results below include the old discounts for The Hollow, so rerunning those seeds can produce different outcomes.

## The question

The balance should challenge a practitioner and stay fun, and an Attempt should not be winnable without the Workshop. In numbers:

1. **Without the Workshop, nobody keeps the Ninth.** This holds even for a practitioner who plays as well as the lab can, on every board and instrument. Such an Attempt should end in the middle Measures, not at the last gate.
2. **With the Workshop, the Ninth is there to be kept, and is not certain.** A practitioner who buys sensibly should win often, one who buys carelessly about half the time, and the losses should come late rather than in the first Measures.
3. **Early mistakes are survivable.** Measures I and II should almost never end an Attempt.

## The practitioners

| Name | Plays | Shops |
| --- | --- | --- |
| `hoarder` | well: a beam search over the whole Measure (8 lines kept) that sees the order of the bag | never |
| `casual-hoarder` | one action ahead: points now, plus mills taking shape | never |
| `newcomer` | one action ahead | without weighing anything: the first relic, then inscriptions on its strongest stones, then stones, studies and engravings, until the purse is empty |
| `casual` | one action ahead | rates every ware on the counter by playing the next Measure with it and without it (three shuffles of the bag), and buys the best value for money while it helps |
| `expert` | well | as `casual`, up to four wares a Workshop |
| `builder` | well | as `expert`, up to six wares, and buys anything that helps at all: it weighs each ware against what it already holds, so it shops for its build |
| `tactician` | well | as `newcomer`: relics first, nothing weighed |
| `collector` | well | random relics and nothing else, while the purse allows |
| `casual-collector` | one action ahead | as `collector` |
| `drifter` | well | any ware at random |
| `random` | a random legal action | any ware at random |

The beam search sees the bag, which no person can. Treat `hoarder`, `expert` and `builder` as upper bounds on skill, not as people. The rollout shopper is also a stronger judge of wares than most people. The default run plays `hoarder`, `casual-hoarder`, `newcomer`, `casual` and `expert`; name the others with `--policies` or `--ceilings`.

`tactician`, `collector` and `drifter` play as well as `expert` and differ only in how they shop. They are the test of whether the shop needs judgement: playing well while buying relics at random, or anything at random, should not be enough to keep the Ninth often. `casual-collector` is the same test for the ordinary player who buys whatever relic turns up.

The one-action practitioners place stones while the bag holds any. Once it is empty, nothing more will be drawn, so they break a mill to form it again whenever that beats the stones left in hand. The beam search weighs the same thing.

The three who shop also restock the Workshop's case when nothing in it is worth buying: at most four times a visit, and only while $3 stays in the purse after the fee (`restock` in `POLICIES`). A restock shows as `restock` in what was bought.

Two modes:

- **Attempts** are played for real: a Measure ends when its target is reached, and the Attempt ends on the first Measure lost.
- **Ceilings** play every action of every Measure, whatever the target. They show how far the stones can go, Measure by Measure.

And two controlled trials, which compare like with like on the same seeds:

- **Relic trials** (`--mode relics`) give the practitioner one relic before Measure I and play a ceiling, once for each relic and once with none. Every relic meets the same bag, board and instrument. The trial reports how much each relic raised the Measure's score, early (I–III) and late (V–IX), as the median over seeds of the geometric mean of the ratios. It also reports how often every target was reached with and without the relic.
- **Challenge trials** (`--mode challenges`) take one practitioner through a ceiling. At each Omen or Affliction Measure, they play that Measure several times from the same build and the same draw: clear, as drawn, and under each Omen of its tier or each kind of Affliction of its severity. The trial reports the median score relative to the clear Measure and how often the target was still reached. At Omen Measures, **as drawn** uses the Attempt's adaptive draw and **neutral draw** uses the original seed-only schedule on the same build. When The Pale Stone was absent from the original draw, its forced trial skips collections without a nature it can affect. The branches start after Workshop shopping, so this comparison measures immediate difficulty on a common build. It cannot measure how the player would have prepared for a different reveal.

`--grid` plays every board with every instrument for each seed (36 Attempts a seed). `--detail` also reports how the rollout shoppers rated each ware on the counter and how each challenge met went.

### Omen audit

The pre-adaptive Playtest 8 challenge trials used seeds 601 onward. Score changes below are medians relative to a clear board for the same build and draw.

| Omen | Newcomer, 24 seeds | Discarder, 16 seeds |
| --- | ---: | ---: |
| The Pale Stone | 0% | 0% |
| The Tarnish | −3% | −2% |
| The Broken Serpent | −30% | −37% |
| The Unison | 0% | 0% |
| The Unclosed Ring | 0% | 0% |
| The Great Forgetting | −37% | −48% |
| The Hollow | −51% | −12% |
| The Unwritten | 0% | 0% |

The Broken Serpent cut the newcomer's Measure VI clear rate from 38% to 13%. The Hollow lowered the discarder’s score but improved the clear rate from 0% to 19% because its Ninth has a different target. Check both score and clear rate when judging Omen pressure.

The revised draw avoids known blank matchups at reveal, such as The Unwritten on a board with no engravings. The Tarnish now disables every device, including the Prism. The Pale Stone chooses from natures present in the collection and favours those the practitioner uses. The Unison and The Unclosed Ring have lower starting odds and gain weight from play or investment in their respective formations. The small trial samples say little about the difficulty of those rules for a dedicated Spectrum or Perfect Ring build.

In the 24-seed newcomer replay with the original adaptive tuning, the adaptive and neutral draws both scored 20% below clear at Measure III. At VI, adaptive scored 9% below clear and neutral 3% below. At IX, adaptive scored 27% below clear and neutral 15% below. The VI clear count was the same for both, and IX fell from two clears to one. With the live nature selection, The Pale Stone still had a median score change of 0%, though one of the 24 replays missed the target. Two additional paired ceilings let a shopper appraise offers against the revealed challenges. Each draw cleared IX in one of the two seeds. These small samples measure the direction of the change and leave the overall clear rate uncertain.

## What Playtest 1 did

Seeds 1–36, spread over the six boards and six instruments:

| Practitioner | Playtest 1 (70 … 660) | Original (60 … 600, 14 actions) |
| --- | --- | --- |
| `hoarder` (never shops) | **15/36 won** | **15/36 won** |
| `casual-hoarder` (never shops) | 7/36 won | 5/36 won |
| `casual` | 35/36 | 36/36 |
| `expert` | 36/36 | 36/36 |

Under both, a good practitioner who never shops kept the Ninth in 42% of Attempts. Those who shopped kept almost every Measure with 8 to 11 of their 12–14 actions unspent.

## Where the points come from

Median score over a whole Measure, playing every action (ceilings, seeds 1–36):

| Measure | I | II | III | IV | V | VI | VII | VIII | IX |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| `hoarder` (never shops) | 403 | 430 | 535 | 508 | 481 | 615 | 724 | 552 | 650 |
| `hoarder`, best of 36 | 962 | 912 | 1159 | 1182 | 1705 | 1438 | 1452 | 1564 | 2390 |
| `newcomer` | 367 | 415 | 633 | 938 | 1338 | 1615 | 2197 | 2749 | 3746 |
| `casual` | 367 | 498 | 922 | 1388 | 1541 | 2262 | 3529 | 3466 | 3773 |
| `expert` | 403 | 615 | 1280 | 1652 | 2623 | 2950 | 4599 | 4647 | 5170 |

Without the Workshop, a Measure is worth about 400–700 points, from first to last. It only grows by luck, through Rubies and the rarer natures in the starting bag. With the Workshop, scores grow about half again each Measure, whether the wares are weighed or simply bought. The gap opens at IV and is wide by VI.

So the targets should rise about half again each Measure. Then they stay under what shopping builds and pass what the free stones can do.

## Other levers

Each lever was checked against the Playtest 2 targets on the ceiling data (seeds 1–36). The figure is the share of Attempts that kept every target:

| Lever | `hoarder` | `casual-hoarder` | `newcomer` | `casual` |
| --- | --- | --- | --- | --- |
| Playtest 2 as it is | 0% | 0% | 56% | 78% |
| Two fewer actions every Measure | 0% | 0% | 31% | 44% |
| A starting bag of 12 | **3%** | 0% | 44% | 64% |
| A hand of three | 0% | 0% | 50% | 72% |
| Every starting nature common | 0% | 0% | 44% | 67% |
| Rarer natures halved | 0% | 0% | 50% | 67% |
| A starting purse of $3 | 0% | 0% | 53% | 67% |

Once the targets climb, the free stones are already beaten. Every other lever only makes things harder for those who shop. A smaller bag even helps the practitioner who never shops, because its few good stones come round more often. Playtest 2 keeps the actions, bag, hand, purse and natures of Playtest 1.

## Playtest 2

| Measure | I | II | III | IV | V | VI | VII | VIII | IX |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Target | 100 | 150 | 230 | 350 | 520 | 780 | 1150 | 1700 | 2500 |
| Base actions | 12 | 12 | 13 | 13 | 13 | 14 | 14 | 14 | 14 |

In the original trials, The Hollow reduced the Ninth to 1250 and silenced relics. Beyond the Ninth, each target is half again the last.

The curve was fitted on seeds 1–36, then checked on fresh seeds the fit never saw (101–244 for those who never shop, 101–172 for those who do):

| Practitioner | Seeds 1–36 | Fresh seeds | Where lost Attempts ended (fresh) |
| --- | --- | --- | --- |
| `hoarder` (never shops) | 0/36 | **0/144** | mostly V and VI |
| `casual-hoarder` (never shops) | 0/36 | **0/144** | mostly IV to VI |
| `newcomer` | 19/36 | 48/72 (67%) | mostly VIII and IX |
| `casual` | 28/36 | 62/72 (86%) | mostly IX |
| `expert` | 30/36 | 68/72 (94%) | VIII and IX |

(The seeds 1–36 run had The Hollow's Ninth at 1500; it was lowered to 1250 after three shoppers lost there.)

Even playing every action of every Measure, none of the 144 fresh seeds kept every target without the Workshop; only 15% kept every target as far as the Sixth. Measures I and II ended 1 and 3 of the 144 Attempts of the weaker no-shop practitioner, and never one that had shopped.

### Playtest 2, steep

The same climb with a harder Eighth (2000) and Ninth (3300), for practitioners who find Playtest 2 easy:

| Practitioner | Seeds 1–36 | Fresh seeds |
| --- | --- | --- |
| `hoarder`, `casual-hoarder` | 0/36, 0/36 | 0/144, 0/144 |
| `newcomer` | 15/36 | 30/72 (42%) |
| `casual` | 19/36 | 50/72 (69%) |
| `expert` | 27/36 | 67/72 (93%) |

Its losses gather at IX. That is a hard last gate; whether it is a good one is a question for people.

### Playtest 3

A later, larger round of playtests found that Playtest 2 is easy for shoppers until the Ninth, and that buying every relic is a winning plan on its own. The details are in the [balance report](balance-report.md). Playtest 3 (`/?balance=playtest-3`) raises IV–VIII by about a quarter (100 160 260 420 650 975 1440 2000 2500), prices relics at $6. The original trials used 1000 for The Hollow. On fresh seeds 1301–1372: `newcomer` 60%, `casual` 63%, `expert` 88%, and none of 144 Attempts without the Workshop. Losses spread over V–IX.

### Playtest 4

Playtest 4 (`/?balance=playtest-4`) is now the default. It asks that a build, not a pile of relics, carry the Attempt.

- **What it changes.**
  - Relics are priced by rarity ($5, $7, $10, $15), and their effects are retuned so that power rises with rarity.
  - Relic offers start at 50/30/15/5 (common, uncommon, rare, legendary) after the First Measure and move evenly to 35/30/25/10 after the Ninth, instead of 45/35/17/3 throughout.
  - The last Measures give fewer actions (twelve down to ten), and the targets climb fast from the Fourth: 100 160 240 390 610 900 1150 1280 1550. The original trials used 620 for The Hollow. The curve was set under the curio case.
- **What the lab found** in real Attempts on 144 seeds:
  - `random`, `hoarder` and `casual-hoarder` keep the Ninth 0% of the time.
  - `newcomer`, `casual-collector`, `tactician` and `drifter` keep it 2–9%.
  - `collector`, which plays as well as the search but buys random relics, keeps it 19%.
  - `casual` keeps it 24%.
  - `expert` and `builder` keep it 40–41%.

The details are in the [Playtest 4 report](balance-playtest-4.md).

## The curio case

The figures above were found with the old counter, which set out about a dozen wares a visit. The Workshop is now a curio case of four bays, with a restock, so the lab ran the shoppers again under Playtest 2, on seeds 1–36. Attempts won:

| Workshop | `newcomer` | `casual` | `expert` |
| --- | --- | --- | --- |
| The old counter | 19/36 | 28/36 | 31/36 |
| The case, never restocked | 6/36 | 7/36 | 24/36 |
| The case, restocked when nothing suits | 6/36 | 21/36 | 29/36 |
| The case with a second relic in the fourth bay about a third of the time, restocked | **14/36** | **24/36** | **34/36** |
| The same, with the first restock of a visit at $1 | 15/36 | 23/36 | 32/36 |

Four wares were too few. With a single case, `casual` and `expert` found nothing worth buying and left about $17 a visit unspent. Restocking spent it, at a little under one restock a visit. `newcomer` buys relics first and spends every coin, so it never restocks: the case gave it 1.1 relics a visit against the counter's 2.1. A second relic in the fourth bay about a third of the time brought that to 1.5. This is the case as it now stands (`WORKSHOP_CONFIG.bays`). The lab saw no clear difference from a cheaper first restock in that experiment. Those results predate the current Workshop prices. Each visit now starts with a free restock, then $1, $2, $3 and so on before modifiers.

The case was chosen on seeds 1–36. On the fresh seeds (101–172) it is still harder than the old counter, by about 20 points for each shopper:

| Practitioner | The old counter | The case as it stands |
| --- | --- | --- |
| `newcomer` | 48/72 (67%) | 31/72 (43%) |
| `casual` | 62/72 (86%) | 48/72 (67%) |
| `expert` | 68/72 (94%) | 54/72 (75%) |

Most of the case's losses come at the Ninth: 13, 13 and 14 of them. The shoppers still meet the question's terms (often for those who buy sensibly, about half the time for those who don't, and late). But Playtest 2's curve was set against the old counter, and its Ninth is now harder than it was meant to be.

## Caveats

- With 36–72 Attempts a practitioner, a win rate is good to about ±10 points. Use 72 or more seeds to compare two close presets, and fresh seeds (`--first-seed 101`) to check a preset fitted on others.
- The practitioners do not use every mechanic on purpose: they discard only when nothing else helps, never hold a stone back for a formation, and buy services only by rollout. A person may find lines they miss.
- People play better than the one-action practitioners and worse than the search. Most people also judge wares worse than the rollouts do. Expect human win rates somewhere between `newcomer` and `expert`. Human playtests, with the notes below, are what should settle the curve.

## Running it

```bash
npm run balance -- --help
npm run balance                                              # the default preset (Playtest 4), the five default practitioners, seeds 1–36
npm run balance -- --preset playtest-2-steep --seeds 72 --first-seed 101
npm run balance -- --set targets=100,150,230,350,520,780,1150,1800,2700
npm run balance -- --mode ceiling --ceilings hoarder,newcomer,casual --json ceilings.json
npm run balance -- --policies hoarder --seeds 144 --boards classic,ascetic
npm run balance -- --mode relics --trial newcomer --seeds 144 --first-seed 401
npm run balance -- --mode relics --trial casual --relics hourglass,trinity,ouroboros --seeds 24
npm run balance -- --mode challenges --trial casual --seeds 144 --first-seed 601
npm run balance -- --mode attempt --grid --seeds 6 --detail
```

`--set` changes one number of a preset: `targets`, `targetScale`, `actions`, `actionsDelta`, `handSize`, `startingMoney`, `relicPrice` (one price for every rarity), `relicPrices` (common, uncommon, rare and legendary, as `5,7,10,15`), `relicOdds` (how often each rarity is offered, the same order: `50,30,15,5` for every Measure, or `50,30,15,5/35,30,25,10` for after the First and after the Ninth, moving evenly between), `bagSize`, `natures` (`standard`, `tame`, `common`) and the keeping money (`clearBase`, `clearCap`). Each run prints, for each practitioner:

- how many Attempts kept the Ninth, and where the others ended;
- how far past the target each kept Measure went (`margin`), and how many actions were left;
- what was bought;
- the win rate by board and by instrument;
- how actions split between placing, moving and discarding, and how many scoring actions were moves;
- each formation's rate per Measure, its share, the bonus it paid (each, and per Measure), the line points behind it and the most in one Measure;
- how often a Workshop offered a study, and which studies were offered and bought;
- formation mastery after each Measure: the mean level over the nine formations, the mean of each Attempt's highest, the highest anywhere and the breakthroughs held (`mastery`);
- the levels an Attempt gained, split between practice, studies and relics, and how much of them its foremost formation holds (`levels`, a measure of specialization);
- the completions of each formation a Measure, which is the practice they earned (`practice`);
- Standard Studies, Advanced Studies and Breakthroughs bought an Attempt, the share of Workshops that sold one, and the money spent on them (`bought`);
- each tier of breakthrough bought, after which Measure (median) and on which formations (`breakth.`);
- what formation bonuses and breakthroughs added, as a share of all points scored (`worth`).

The shoppers price a study bay's offer as the game does (`studyPrice`): $4 for a study, $8 for an Advanced Study, a breakthrough at its tier's price and only once its mastery is reached, and one a visit. The rollout shoppers rate each the same way as any ware, by playing the next Measure with it and without it, so a breakthrough is worth what it would add to that Measure.

Only actions a practitioner actually commits are counted; a search's trials and a shopper's rollouts are not.

It ends with a two-line verdict: how many Attempts kept the Ninth without the Workshop (it should be none), and how often each shopper did. `--json` writes every record for a closer look.

To add a preset, add it to `BALANCE_PRESETS` in `src/game/defs.ts`. It can then be played at `/?balance=<id>` and run in the lab with `--preset <id>`. To make it the default, change `DEFAULT_BALANCE`.

## Human playtests

Open the game with the preset in the address, for example `http://localhost:5173/?balance=playtest-2-steep`. The debug panel (backtick) names the balance in play. At the end of each Attempt, **Copy playtest notes** on the closing record copies a table, one row a Measure: its challenge, target, score, actions used, money spent after it and what was bought. Paste the tables from a few Attempts side by side with the lab's figures. Two signs of a well-set curve: people who shop lose in VII–IX, not in III–V; and kept Measures leave a few actions in hand, not most of them.
