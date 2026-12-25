# Raising the Degrees' targets

Every Degree now asks 5% to 10% more in Measures II to IX. Measure I keeps its target of 125.

| Degree | Measures II and III | Measures IV to IX |
| --- | ---: | ---: |
| I to III | +5% | +5% |
| IV to VI | +6% | +6% |
| VII to IX | +7% | +7% |
| X to XII | +8% | +8% |
| XIII to XV | +9% | +9% |
| XVI | +10% | +10% |
| XVII and XVIII | +10% | +20%, with The Steeper Stair |

At XVIII the targets from I to IX are 125, 330, 715, 1,500, 2,640, 4,560, 7,800, 11,400 and 15,000. Those are the targets once a Seal is broken. III, VI and IX still open at double. Ordinary and the Measures Beyond the Ninth are unchanged. `targetRise` in [degrees.ts](../src/game/degrees.ts) holds the rule.

## Why not 5% for every Degree, added up?

That would nearly double the targets at XVIII. An early trial at 1.9 times the previous XVIII targets found a win on only 1 of 8 seeds, where the same search won 11 of 12 at 1.08 times.

## Why Measure I is left alone

There is no Workshop before Measure I, so a poor deal cannot be bought out of. Over all 36 board and device pairs, 12 deals each:

| Measure I target | Simple player, Degree I | Simple player, Degree XVIII | Knowing the bag |
| ---: | ---: | ---: | ---: |
| 125 (kept) | 100% | 98.8% | 100% |
| 131 (+5%) | 99.8% | 98.1% | 100% |
| 138 (+10%) | 97.9% | 95.6% | 100% |

The simple player takes the best action it can see and never plans ahead. Raising the target would mostly add losses to the luck of the deal.

## Is every Attempt winnable?

Every seed tested was, for a player free to choose the board and device. The solver knows the bag and the Workshop's future stock, and plays through the real engine. Each win is replayed from a fresh game, with every score and target checked.

| Sample | Verified wins |
| --- | ---: |
| [Degree XVIII](solver/degree-18.json.gz), seeds 1001 to 1100, any of eight pairs | 100 / 100 |
| [Degree I](solver/degree-1.json.gz), seeds 2001 to 2040, Classic and Astrolabe only | 40 / 40 |
| Degree XVIII, each of the 36 pairs on seeds 3001 and 3002 | 71 / 72 |

All 36 pairs won at least once at XVIII. The one unresolved case is seed 3002 on Classic and Astrolabe, which stops at the Second Seal in VI. It was unresolved with the previous targets too.

The same light search (up to eight climbs, 40 builds wide) won 62 of the 72 with the new targets and 68 with the previous ones, so the rise does make wins harder to find. Wider searches, 160 to 500 builds, found nine of the ten missing. The previous targets did not get those wider searches.

The hardest place is Measure VI at XVIII. An Omen that limits which lines count, such as The Narrow Door, can fall there while the Seal asks for five distinct lines.

Limits: these are samples of about four billion seeds, so they cannot prove that every seed is winnable. A missed search is unresolved, not proof of a loss. The solver sees the future, so none of this estimates how often people will win.

## Run it

```sh
npm run solve -- --verify docs/solver/degree-18.json.gz
npm run solve -- --verify docs/solver/degree-1.json.gz
npm run solve -- --start 1001 --count 5 --degree 18 --climb 5
```

`--climb` searches one Measure at a time with many builds at once ([climb.ts](../scripts/balance/solver/climb.ts)). The older search restarts most routes from Measure I and rarely reaches IX at XVIII. The command keeps to one pair. The samples above tried others when that pair failed.
