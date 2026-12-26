# Ninefold decision audit

Playtest 10, 26 December 2026. No rule, price or target was changed. The trials behind the recommendations ran at `26fa6d8`. The survey in the first two sections and the three failed Candles ran at `3671586`, before each deal had its own stream.

**The board is deep. The Attempt around it is not.** On the table, taking the most points now is the best action only a quarter of the time. Between Measures you decide one thing, what to buy, and nothing on the shelf says how to choose well. You never decide how hard to push, which danger to face or what to start with.

The earlier audits tuned what things are worth. This one asks what the player gets to decide, and whether deciding well pays. The figures come from scripted players, not people. They compare rules and do not predict how often a person will win.

## What already works

| Question | Result | Reading |
| --- | --- | --- |
| Is the obvious action the best one? | In 85 positions where a mill could score, the most points now was best in 25%. In 53% the best action scored nothing yet. | Setting up beats grabbing. Leave the board alone. |
| Is there a real choice? | A median of 70 legal actions. Of the actions tried, 28% came within 3% of the best. | Choices differ, and the good ones are few. |
| Is the discard key worth having? | It was the best action in 10% of 164 positions. | A niche tool that earns its place. |
| Is money tight? | All four wares were affordable on 13% of 406 visits. | Every visit forces a pick. Leave prices alone. |

## Where decisions are missing

**1. A kept Measure stops asking anything.** 92% of 410 kept Measures ended with actions in hand, and 34% of all the actions they were given went unused. Spare actions pay $1 each up to $3, and 69% of kept Measures had already reached that cap. Had play gone on, 73% of kept Measures from I to III would have doubled their target, and 60% from IV to VI would have passed one and a half times theirs. A player who is ahead has no way to turn that into anything.

**2. Danger is dealt, never chosen.** Omens and Afflictions arrive fixed. The draw also leans against the build: a Greater Omen that counters it fully is up to 4 times as likely as one that does not touch it, and a Final Omen up to 7 times (`weight` in `src/game/omen-draw.ts`). Specializing is punished, and the only reply is to shop differently.

**3. The first relic is handed over.** The seed picks one keepsake. In 87 deals the best of three scored a median 42% more than the worst in Measure I. Playtest 5 offered three to choose from, and I found no note of why that went.

**4. Shopping well matters, and the shelf does not show how.** With the same one-action play:

| Shopper | Won | Seeds |
| --- | ---: | --- |
| Buys nothing | 0 of 72 | 800001–800072 |
| Buys at random | 2 of 72 | 800001–800072 |
| Buys by a simple order of kinds | 1 of 72 | 800001–800072 |
| Buys by a simple order of kinds | 1 of 36 | the lab, from 800001 |
| Plays the next Measure ahead with each ware | 7 of 36 | the lab, from 800001 |

A rule of thumb does no better than chance. Playing the next Measure ahead does, and a person cannot do that.

**5. Three formations carry the game.** Simple Mill, Restoration and Linked Mill were 90% of 1,920 formations. Bridge came up 11 times and Perfect Ring twice. These players look two actions ahead at most, so people will do better, but nothing outside the relics asks for the other six.

**6. The best decision verbs are locked in relics.** Playing on past the target, buying an action, taking a stone back, ordering the bag and lifting an Affliction are each one relic among 250. Most Attempts see none of them.

## The recommendation

Build these in order, one release at a time, so that people can say what each one changed.

| | Change | The decision it adds | Evidence | Size |
| --- | --- | --- | --- | --- |
| 1 | The Last Measure line | Which ware suits the way I play? | Strong | Medium |
| 2 | Two Omens, choose one | Which danger does my build bear, and what do I buy for it? | Good at VI, thin at IX | Medium |
| 3 | The Short Candle at $14 | Is this hand good enough to bet on? | Mixed: a real choice, a small gain | Small |
| 4 | Three keepsakes from three builds | Which way do I lean from the start? | The current list fails | Medium |

The test for each was the same: **a choice is real only if reading the situation beats every fixed habit.** If one answer is always best, it is a rule to learn and not a decision.

### 1. The Last Measure line

**Rule.** The picked ware’s panel gains one line: what it would have added to the Measure just played.

> Last Measure: +85 points, from 3 of your 6 mills.

**Why first.** Shopping is the one decision already made between every two Measures, and it is made blind. With the line, the same simple player keeps 0.75 more Measures than with a rule of thumb, and wins more than three times as often.

| Shopper, 983 seeds from 9000001 | Measures kept | Kept VI | Won | Against the rule of thumb |
| --- | ---: | ---: | ---: | ---: |
| Buys nothing | 2.06 | 0.1% | 0 | −0.87 ± 0.10 |
| Buys at random | 2.96 | 5.8% | 13 | +0.04 ± 0.12 |
| Buys by a simple order of kinds | 2.93 | 6.1% | 8 | – |
| Reads the line, figures shuffled between wares | 3.07 | 7.7% | 9 | +0.15 ± 0.12 |
| **Reads the line** | **3.68** | **15.3%** | **28** | **+0.75 ± 0.13** |

The shuffled row is the control. It shops as often and with the same habits, so the gain comes from what the line says.

**What to show.** The line has something to say for 26% of relics, 22% of studies, 19% of inscriptions and 15% of engravings. Three cases need their own words:

- **It would have added something.** Give the points and the mills they came from.
- **It would have added nothing.** Say what was missing: “Last Measure: nothing. It needs a Bridge.” That is advice too.
- **It cannot be judged.** A new stone was not in the bag. Leave the line out.

**Keep it a decision.** Do not sort wares by it, mark a best buy or show it on the stand. It looks back, so it cannot see the next Omen or a build that is only beginning. Weighing that is the player’s part. If playtesters buy the biggest number without thinking, drop the points and keep the count of mills.

**In code.**

- A pure `src/game/hindsight.ts`: the opening deal and a list of steps in, a figure for one ware out. `scripts/balance/decisions/hint.ts` already does this, and its replays match the real score in 99.9% of Measures.
- `src/main.ts` keeps the deal and the steps with the Attempt, and `src/attempt.ts` saves them. An older save simply has no line.
- `wareDetail` in `src/view.ts` draws it. Work it out for the picked ware only.
- An inscription, dye or engraving needs a stone or point first, so its line belongs in the tray where that is chosen.
- Steps only a relic allows (exchanges, the wheel) must be recorded too. The trial left them out.

**Done when** a replay with no ware always equals the real score, the line never changes the Attempt or its random draws, and it is read aloud with the rest of the panel.

### 2. Two Omens, choose one

**Rule.** When the Omens of VI and IX are revealed, the Shopkeeper lays out two. Take one before leaving that Workshop. III stays dealt, so new players meet one plainly.

**Why.** The reveal comes two Workshops before VI and three before IX. A chosen danger gives those visits a purpose, and it answers the draw’s lean against your build.

**Pair Omens of equal weight.** This is what makes it a choice. Builds that reached each Omen played every one of its tier, eight shuffles each. Half the shuffles chose and the other half judged.

| Chance of keeping the Measure | Builds | Dealt blind | Always the milder | Read from the build | Gain from reading |
| --- | ---: | ---: | ---: | ---: | ---: |
| VI, any two | 187 | 34.9% | 39.4% | 40.8% | +1.4 ± 0.5 |
| **VI, evenly matched** | 187 | 36.3% | 37.9% | 40.8% | **+2.9 ± 0.9** |
| IX, any two | 23 | 42.5% | 49.4% | 52.3% | +2.9 ± 2.3 |
| **IX, evenly matched** | 23 | 48.4% | 48.2% | 53.5% | **+5.3 ± 2.7** |

With any two, most of the gain is just avoiding the harsh one. Evenly matched, reading the build is worth twice as much. I looked for this split after seeing the first result, so treat its size as a guide. The players also did not shop for the Omen they chose, which people will, so the real choice should be worth more.

Within 8 points of each other counts as even. At VI, from hardest to mildest:

| Omen | Kept | | Omen | Kept |
| --- | ---: | --- | --- | ---: |
| The Closed Eye | 22% | | The Fixed Stars | 36% |
| The Broken Serpent | 25% | | The Guttering Fire | 43% |
| The Unread Marks | 31% | | The Unison | 43% |
| The False Geometry | 31% | | The Unclosed Ring | 44% |
| The Great Silence | 33% | | The Narrow Door | 44% |

**Difficulty.** VI gets about 4 points easier to keep. Leave the target alone for the first test, then raise VI by a few percent if people clear it too often.

**In code.**

- `lockOmen` in `src/game/omen-draw.ts` draws the second from the same stream, limited to Omens near the first in a small table of weights. Keep the first draw as it is, so seeds do not change.
- `ChallengeState` holds the pair until one is taken, and `leaveShop` refuses to go until then. An older save has no pair and plays as now.
- The “Prepare for VI” panel already shows the Omen. It becomes two cards and a key.
- No choice where the Final Omen was invited, where Degree XVIII pairs two, or for the secret Omens.

**Done when** the same seed always lays out the same two, a retry keeps the one taken, and every bot in `scripts/balance` answers the question.

### 3. The Short Candle

**Rule.** Before the first action of Measures II to VIII, with the hand, board and marks in view, he offers $14 for three of your actions. Keep the Measure and he pays. Miss it and the Attempt ends, as now.

**Why.** 92% of kept Measures end with actions in hand, and nothing lets a strong position be used. This does, and it makes play shorter. It leaves leftover actions alone, as `docs/great-mysteries.md` requires.

Here the scripted player took it with four habits on the same seeds.

| Habit, 1,131 seeds from 8000001 | Taken an Attempt | Paid off | Measures kept | Kept VI | Won |
| --- | ---: | ---: | ---: | ---: | ---: |
| Never | 0 | – | 3.00 | 5.8% | 1.2% |
| Always | 2.00 | 52% | 2.02 | 3.5% | 1.1% |
| Rule of thumb | 1.33 | 55% | 2.52 | 6.0% | 1.4% |
| **Judge the hand** | 0.76 | 88% | **3.04** | **8.6%** | 1.2% |

**It is a real choice.** Always saying yes costs a whole Measure. Judging the hand beats it by 1.01 ± 0.09, and keeps VI more often than never taking it (+2.7 ± 1.6 points).

**It is not yet a strong one.** Judging kept no more Measures overall than never (+0.04 ± 0.07) and won no more. An earlier run of 538 seeds had suggested more wins, 14 against 4, and this larger one did not bear that out. So try it with people behind a setting before it joins the main game, and drop it if they always decline.

**Three versions that failed.**

| Version | Seeds | What went wrong |
| --- | ---: | --- |
| Play on to twice the target for $8 | 732 | Always yes (+0.25 ± 0.12) did as well as judging (+0.21 ± 0.10). No choice at all. |
| Three actions for $8 | 1,199 | Too dear. Judging still lost 0.12 ± 0.07 Measures, and always yes lost 1.09 ± 0.09. |
| Two actions for $8 | 546 | Always yes lost 0.65 ± 0.14. Judging gained nothing (−0.05 ± 0.12). |

The first is worth remembering. Playing on earns growth, practice and money, so any rule that lets play run past the target will be an easy yes. Keep that to The Unclosed Door.

**In code.** `actions` at the start of a Measure and one line in `payRound`, both in `src/game/game.ts`. The Morning Token, The Survivor and The Shortening Hour touch the same actions and need a rule each. Where a Degree or Omen has already taken actions, make no offer.

### 4. Three keepsakes from three builds

**Rule.** Lay out three keepsakes and let the player take one. Degree XVI still begins without.

**Not with today’s list.** Three drawn as the game draws them now are a ranking. In 373 deals, reading the hand scored 4.74 times Measure I’s target. Always taking the generally stronger one scored 4.68, a gap of 0.06 ± 0.06. A player would learn the order once and stop thinking, and Measure I would score 23% more than when dealt blind.

**What it needs.** Draw all three from one rarity and three different builds, such as one for color, one for restoration and one for the hand. Leave out the strongest and weakest few. Then run the same trial, and build it only if reading beats the fixed order clearly. This trial judged Measure I alone. A keepsake’s real worth is over a whole Attempt, which should be tested too.

### What to ask playtesters

Scripts can show that a choice matters, not that it is fun. After each release, ask three things:

- What did you decide this Attempt that you decided differently last time?
- Which ware did you turn down, and why?
- When you lost, what would you change?

If the answers are the same every Attempt, the change has failed whatever the numbers say.

## What I would not do

- **Show the next stone in the bag.** Tested on 87 matched Measures with the player that looks two actions ahead. It kept 94% either way.
- **Add relics.** There are 250, and choosing among them is the problem.
- **Have him ask for a Bridge or another rare formation.** It would give the neglected formations a reason, but it needs the Candle’s key and prize. Wait until the Candle has proved itself.
- **Move the targets.** Only 17% of lost Measures came within 10% of theirs.
- **Add actions to the board.** It is the strongest part of the game.
- **Cap the rack at nine relics, yet.** It suits the theme and would force hard choices, but the median rack reaches nine only by VIII, and Playtest 9 and 10 were built on stacking.

## Also found

The README says of Degree V, “Choose from two Auspices in Measures V and VII.” There is no choice. The Degree lays two signs instead of three, as the game’s own text says.

## Limits

- One player looking one or two actions ahead made nearly every action. It never plans a whole build.
- Late Measures are thin: 16 Attempts reached VII and 7 reached IX in the main sample.
- The decision test scores the whole Measure with every action played, so it measures points and not the chance of keeping it.
- The players shop by simple rules, so the Omen and Candle trials may understate what a careful person gains.
- Winning is rare for these players, about 1 Attempt in 100. Compare the habits and do not read the rates as difficulty.
- The first failed Candle ran on an earlier draft of its script, whose shuffles for “judge” differ slightly.

## Run it again

Each mode runs in four shards for a fixed time, so a faster machine plays more seeds.

```sh
out=$(mktemp -d)
for f in probe stake hint choice; do
  npx esbuild scripts/balance/decisions/$f.ts --bundle --platform=node --format=cjs --outfile="$out/$f.cjs"
done
for spec in "keep 25" "omen 130" "decision 130" "run 150"; do
  set -- $spec
  for i in 0 1 2 3; do node "$out/probe.cjs" $1 $i 4 $2 "$out/$1$i.json" & done; wait
done
python3 scripts/balance/decisions/report.py "$out"
for i in 0 1 2 3; do node "$out/hint.cjs" $i 4 240 "$out/hint$i.json" 9000001 & done; wait
python3 scripts/balance/decisions/hint.py "$out"
mkdir "$out/choice"
for spec in "keep 100" "omen 330"; do
  set -- $spec
  for i in 0 1 2 3; do node "$out/choice.cjs" $1 $i 4 $2 "$out/choice/$1$i.json" 7000001 & done; wait
  python3 scripts/balance/decisions/choice.py "$out/choice" $1
done
# The Candle: actions given up, then the prize. "target" is the version that raised the target.
for i in 0 1 2 3; do node "$out/stake.cjs" candle $i 4 420 "$out/stake$i.json" 8000001 3 14 & done; wait
python3 scripts/balance/decisions/stake.py "$out"
for i in 0 1 2 3; do node "$out/stake.cjs" target $i 4 400 "$out/stake$i.json" 2000001 & done; wait
python3 scripts/balance/decisions/stake.py "$out"
node sim/run.mjs engagement --seeds 72 --first-seed 800001 --boards all --instruments all --players greedy/none,greedy/random,greedy/naive
npm run balance -- --mode attempt --seeds 36 --first-seed 800001 --policies newcomer,casual
```
