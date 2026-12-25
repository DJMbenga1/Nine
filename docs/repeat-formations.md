# Reflection and Spectrum across six boards

**Reflection tied Double Mill at 305 wins when the solver looked for a second pair.** Spectrum led on Nexus with 57 wins. Its strength came from reliably completing the first set. I would keep both bonuses where they are.

## Wins through Measure IX

Each board had 300 matched Attempts per strategy, with 50 seeds per device. Each row used the same 1,800 setups. The two rows marked “seek another” add a search for a second pair or set after the opening. All other rows use the usual follow-up moves.

| Strategy | Classic | Weaver | Nexus | Labyrinth | Ascetic | Fractured | Total | Win rate |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| Reflection, seek another | 44 | 56 | 51 | 65 | 42 | 47 | 305 | 16.9% |
| Double Mill | 33 | 81 | 45 | 70 | 35 | 41 | 305 | 16.9% |
| Linked Mill | 33 | 61 | 46 | 85 | 40 | 36 | 301 | 16.7% |
| Bridge | 41 | 66 | 45 | 67 | 30 | 50 | 299 | 16.6% |
| Spectrum | 31 | 50 | 57 | 54 | 39 | 37 | 268 | 14.9% |
| Spectrum, seek another | 31 | 50 | 57 | 53 | 39 | 37 | 267 | 14.8% |
| Reflection | 40 | 41 | 43 | 58 | 37 | 41 | 260 | 14.4% |
| Restoration | 36 | 29 | 39 | 42 | 42 | 41 | 229 | 12.7% |
| Exchange | 30 | 44 | 36 | 40 | 29 | 35 | 214 | 11.9% |
| Simple Mill | 31 | 32 | 31 | 47 | 32 | 31 | 204 | 11.3% |
| Perfect Ring | 24 | 33 | 34 | 36 | 16 | 30 | 173 | 9.6% |

The Double Mill strategy could use all formations. The others banned Double Mills and allowed combinations. For example, 300 of the 305 wins seeking repeat Reflections also scored a Bridge. Only 76 of the 173 Perfect Ring wins actually finished a ring. These results measure how well each strategy played the tested setups. Small differences between strategies may change on other seeds.

## What changed with repeat scoring

With the same move priorities, lifting the old limits raised Reflection from 259 to 260 wins and left Spectrum at 268. The solver usually took a quick scoring move after the opening. Building another pair often needed several placements first.

- **Reflection** scored at least twice in 87 Measures with the usual follow-up and in 711 with the extra search. Four of those 711 included a third Reflection, all on Labyrinth. The extra search won 66 setups the usual strategy missed and lost 21 it had won. Weaver gained the most, from 41 to 56 wins.
- **Spectrum** scored twice in 11 Measures with the extra search, eight of them on Labyrinth. The usual follow-up never scored a second set. Seeking it gained no wins and lost one.

To check how much each bonus matters alongside Bridge, a separate simulation omitted only the formation’s direct points from the score. Practice, relic effects and other formations still worked. Under the usual move priorities Reflection fell from 260 to 150 wins and Spectrum from 268 to 141.

## Three winning examples

On Classic with The Balance, seed **3623750147** earned two +750 Reflections on placements six and ten of Measure IV. It finished with 1,882 against a target of 1,250. It scored two Reflections in five different Measures.

On Labyrinth with The Automaton, seed **3292976120** formed three different opposite pairs in Measure IX. Their bonuses were +1,200, +1,650 and +1,650. The Attempt finished just 47 points over the 12,500 target.

On Weaver with The Balance, seed **3475823518** used two separate sets of mills in Measure IX. The first Spectrum paid +1,275 and the second paid +1,725. The final score was 12,768 against a target of 12,500.

Run these commands at the repository root to replay every move under the game rules.

```sh
npm run solve -- --verify docs/solver/repeat-reflection.json.gz --trace 3623750147
npm run solve -- --verify docs/solver/triple-reflection.json.gz --trace 3292976120
npm run solve -- --verify docs/solver/repeat-spectrum.json.gz --trace 3475823518
```

## Test setup

The study used ordinary difficulty at `f09393a`, with one deterministic Attempt per setup. The seed for index `i` was `(3967862782 + Math.imul(i, 2654435769)) >>> 0`. Consecutive blocks of 50 indices starting at zero used Astrolabe, Reckoner, Carillon, Balance, Automaton and Prism in that order.

The experimental strategies favored mirrored Bridge supports for Reflection and wild intersections for Spectrum. The extra search considered up to 12 placement plans for unused lines, tried both placement orders and kept a successful continuation when available. It could miss solutions involving slides, other opening moves or different purchases. The solver changes stayed in the study. Each winning route was replayed against the corresponding rules.
