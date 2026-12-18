# Can perfect foresight beat the higher targets?

**All 1,100 tested seeds have a verified win on Ordinary with the Labyrinth and Reckoner.** Allowing the solver to choose the board and device also produced 1,100 wins on the same seeds. Those are 1,100 distinct seeds tested twice. The game, including its scoring and difficulty settings, is unchanged.

I would keep the targets for now. The next balance question is how often players can find a winning line without knowing the future, especially in Measure VI. It would also be useful to compare other fixed pairs. The winning strategy here relies heavily on the Labyrinth's overlapping lines.

[Results by seed](solver/seeds.csv) · [Solver source](../scripts/balance/solver/search.ts) · [Replay checks](../scripts/balance/solver/replay.ts)

## Results

This run used the default **Playtest 10** rules at game revision [cb5d251](https://github.com/DJMbenga1/Nine/commit/cb5d251f3edcd8b5c73fce6daaf473c9a2579d4f). The targets from I through IX were **125, 300, 650, 1,250, 2,200, 3,800, 6,500, 9,500 and 12,500**. Keepsakes, Afflictions, adaptive Omens, prices, action limits and normal draw order all apply.

| Sample | Preparation | Verified wins | Unresolved | Won on first route | Median routes to win | Longest search |
| --- | --- | ---: | ---: | ---: | ---: | ---: |
| Seeds 1–100 | [Labyrinth + Reckoner](solver/pilot-fixed.json.gz) | 100/100 | 0 | 40 | 3 | 115 |
| Seeds 1–100 | [Free choice](solver/pilot-free.json.gz) | 100/100 | 0 | 40 | 3 | 175 |
| 1,000 further seeds | [Labyrinth + Reckoner](solver/spread-fixed.json.gz) | 1,000/1,000 | 0 | 395 | 3 | 11,059 |
| 1,000 further seeds | [Free choice](solver/spread-free.json.gz) | 1,000/1,000 | 0 | 395 | 3 | 520 |

I used the first 100 seeds to refine the planner, including how it handles The Narrow Door. The next 1,000 used a separate deterministic sequence across the unsigned 32-bit range. Start at 3,967,862,782 and add 2,654,435,769 each time, wrapping at 2³². No seed was dropped or replaced. The first 12 candidate routes are common to both modes. Free choice then explores other preparations, keeping the chosen pair for the whole Attempt. The two rows for a sample share many routes.

### Where the planner struggled

On the 1,000 further seeds, the first candidate won 395 times. Of the 605 misses, **328 stopped in VI** and **146 in IX**. The first candidate already knows the bag and can look ahead in the Workshop. Its 39.5% win rate is a baseline for the search, and cannot estimate a human win rate.

| Maximum candidate routes per seed | Fixed wins | Free-choice wins |
| ---: | ---: | ---: |
| 1 | 395 | 395 |
| 10 | 792 | 792 |
| 50 | 962 | 962 |
| 256 | 998 | 997 |
| 2,048 | 999 | 1,000 |
| 16,384 | 1,000 | 1,000 |

Each run stops at its first verified victory. Increasing the cap extends the same search. Free choice spends some of its budget on other pairs, so it can take more candidates to find a route. The number of candidates is a property of this planner.

**Seed 2325384698** shows the risk of declaring a seed impossible too soon. The Weaver and Astrolabe won on candidate 62. The Labyrinth and Reckoner needed 11,059 candidates. Their winning route cleared The Short Night in III with **666/650** on its last action and went on to score **29,772/12,500** in IX. The first five Measures on that route used no Double Mills.

On the 1,000 fixed winning routes, the median score in IX was **18,975** with a median of **four actions left**. In 97 runs, the winning move used the last action. Two seeds, 3449146302 and 4127181462, cleared IX with 12,504. Double Mills occurred in **980 of the 1,000** final Measures. In free choice the first winning pair was Labyrinth and Reckoner 914 times. The search prioritizes that pair, so the count cannot rank the devices by strength.

## What “perfect” means here

The goal is to keep the Ninth. Each seed has a binary outcome. A legal win reaches the highest possible outcome for that seed. This makes 100% the **exact attainable win rate on the tested sample**. No maximum-score or minimum-move claim follows. There are over four billion possible seeds, and these results cover Ordinary difficulty only.

The solver can inspect the bag and simulate future draws and purchases. It uses the actual game engine to try legal decisions, including discards, sliding away and back, returning stones, paying restock fees and taking optional offers. It ranks intersecting mills, single lines and purchases using heuristics. It also revisits promising earlier Workshops while planning. Each candidate has its own game state. The search uses a separate random stream for trying alternatives.

A win must replay from a fresh game using only a seed, a board, a device and the recorded decisions. The verifier checks the exact score and target of each of nine consecutive Measures, the final victory phase and the recorded report. It accepts no saved game state, forced draws or score adjustments. Replaying the files checks that the routes still win. Rerun the search to reproduce search effort and first-route statistics.

The planner does not enumerate every legal branch. If it runs out of candidates, it reports **unresolved**. A search miss cannot establish that a seed is unwinnable.

## Run it

The original replay archives below use the Workshop and scoring rules available at [7ed3043](https://github.com/DJMbenga1/Nine/tree/7ed3043). Use that revision for the historical checks. The [updated specialist comparison](no-double-mills.md) includes routes for the new Workshop pool.

After `npm ci`, ask for a route on a seed, or inspect the saved decisions for the hard seed. Traces use one-based hand slots and board points. The files use the engine's zero-based indices.

```sh
npm run solve -- --start 47 --trace 47
npm run solve -- --verify docs/solver/spread-fixed.json.gz --trace 2325384698
```

Verify the four samples without searching again. Replay uses the rules in your checkout, so a later balance change may invalidate an old route.

```sh
npm run solve -- --verify docs/solver/pilot-fixed.json.gz
npm run solve -- --verify docs/solver/pilot-free.json.gz
npm run solve -- --verify docs/solver/spread-fixed.json.gz
npm run solve -- --verify docs/solver/spread-free.json.gz
```

To repeat the searches, use the commands below. A smaller budget is useful for a quick first pass. Omitting both preparation flags lets the solver choose. Use `--out` with a plain `.json` path for readable decisions or `.json.gz` for compressed files.

```sh
npm run solve -- --count 100 --board labyrinth --device reckoner --out .balance/pilot-fixed.json.gz
npm run solve -- --count 100 --out .balance/pilot-free.json.gz
npm run solve -- --start 3967862782 --stride 2654435769 --count 1000 --budget 16384 --board labyrinth --device reckoner --out .balance/spread-fixed.json.gz
npm run solve -- --start 3967862782 --stride 2654435769 --count 1000 --budget 2048 --out .balance/spread-free.json.gz
```
