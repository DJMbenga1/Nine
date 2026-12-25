# Malachite and the first Workshop reroll

**Doubling now costs $5 per stone.** The screenshots and original audit results below reflect the earlier $3 price. Malachite gave some runs a way past a difficult Measure. In others, keeping cash for the Workshop paid better. The clearest difficulty spike was Measure VI, particularly for a bot that reuses lines.

## What a player sees

[Engraved desktop](screens/malachite.png) · [Engraved phone](screens/malachite-phone.png) · [Painted phone](screens/malachite-painted.png)

Malachite is a Rare nature in all stone colors. When it scores, you may pay $5 to permanently double its base value once per stone each Measure. The prompt shows the point, the value change and the purse after payment. If several stones qualify, select any affordable subset. Pass or Escape saves the opportunity for a later score. There is no prompt if you cannot afford it.

The scored mill keeps its points. Forge transfers and mill income resolve before investment. A clear reward arrives afterward, and interest uses the remaining purse. A Mirror copying Malachite can invest in itself. A Double offers a shared stone once.

## Historical Workshop findings

The current Workshop uses the same random draw on every display. The first-reroll adjustment measured below has been retired.

Only the first free reroll gets the adjustment. One color must lead outright, make up at least half the collection and have scored at least two direct mills that Measure. Its single-color common and uncommon relics and engraving get a minimum 2.25× weight within their existing pool. The repeat penalty still applies. Rarity, offered stone colors, other rerolls, opening stock and bonus draws retain their existing rules.

For each qualifying visit we drew 16 paired rerolls. Each pair used the same history, previous case and seed, with the qualifying mill count cleared for the control. A hit means a case held at least one of the color's four existing relics or its engraving, including the seal and legendary even though neither receives extra weight.

| Color | Visits | Cases per condition | Control hits | Adjusted hits |
|---|---:|---:|---:|---:|
| Red | 346 | 5,536 | 277 | 405 |
| Blue | 320 | 5,120 | 245 | 353 |
| Green | 320 | 5,120 | 216 | 356 |
| All | 986 | 15,776 | 738 (4.68%) | 1,114 (7.06%) |

The odds are still modest. One visit generates multiple observations, so these cases share histories. There is no guarantee that a matching offer will be affordable.

## Campaign results

The same 108 seeds and six shopping priorities produced 648 attempts per condition. Each number below counts attempts that **cleared** the indicated Measure.

| Rules | I | II | III | IV | V | VI | VII | VIII | IX |
|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| Previous, ceec603 | 648 | 626 | 520 | 409 | 311 | 132 | 70 | 35 | 9 |
| Updated, always pass | 648 | 619 | 510 | 407 | 318 | 135 | 73 | 33 | 11 |
| Updated, invest when affordable | 648 | 621 | 515 | 409 | 323 | 135 | 75 | 32 | 10 |

130 updated attempts opened a Measure owning Malachite. The bot invested 187 times across 96 attempts. In those 96 paired comparisons with passing, 24 went farther, 58 ended at the same depth and 14 went less far. The highest observed opening Malachite base was 440. The previous build also has a different Rare pool, so compare the two updated rows to isolate investment decisions.

### Where attempts stalled

We replayed each Omen Measure from its preceding Workshop after the same purchases, with challenges disabled for that branch. This comparison includes all challenge effects. The later branches only include runs that reached them.

| Measure | Reached | Cleared | Cleared without challenges |
|---|---:|---:|---:|
| III | 621 | 515 | 582 |
| VI | 323 | 135 | 216 |
| IX | 32 | 10 | 15 |

The Short Night saw 43 of 66 clears against 60 in its control. The Broken Serpent saw 15 of 63 against 51. The False Geometry saw 8 of 32 against 19. Test The Broken Serpent with players who plan fresh lines before changing it. The bot frequently restores a line that has already scored. Only 32 attempts reached IX, too few to tune individual Final Omens.

### What to investigate next

| Purchase priority | Cleared V | Cleared VI | Cleared VIII | Won |
|---|---:|---:|---:|---:|
| Relics | 64 | 32 | 9 | 3 |
| Engravings | 56 | 23 | 7 | 3 |
| Inscriptions | 62 | 23 | 7 | 0 |
| Studies | 46 | 20 | 1 | 0 |
| Economy | 47 | 25 | 6 | 4 |
| Stones | 48 | 12 | 2 | 0 |

Each priority had 108 starts. Relics led through VI. Stone-first purchases and studies deserve a closer look for late-game payoff. Economy had the most wins, with only one win separating it from two other priorities. On boards, Fractured cleared VI 15 times versus Labyrinth's 27. Among devices, Astrolabe cleared VI 16 times versus Reckoner's 27. Each seed has a fixed board and device, so those comparisons also reflect different deals and bot skill.

For scoring relics, we checked whether the scoring log credited an item at least once after purchase. The Green Ledger appeared for 35 of 41 purchases and The Undertow for 27 of 30. The Menagerie appeared for 2 of 27, Sympathetic Cut for 2 of 26 and The Censer for 2 of 23. Test deliberate setup for those three before changing effects. In particular, this bot rarely discards to set up The Censer. This check misses passive effects and actions taken by the automatic relic helper.

## Reproduction

Run from the repository root with dependencies installed. The three shards partition indices 0 through 107. Each index uses seed 17201 + index. Board cycles every index and device every six, covering all 36 combinations three times. The bot uses greedy moves, affordable purchases, at most one free reroll per shop and up to six purchases. It invests in the highest available bases first on its regular scoring steps. Its decisions do not model a player planning a build. The results are a regression check and cannot establish a human win rate.

```sh
work=$(mktemp -d)
git archive ceec603 src | tar -x -C "$work"
mkdir -p "$work/scripts/balance"
cp scripts/balance/{bots,malachite}.ts "$work/scripts/balance/"
node_modules/.bin/esbuild "$work/scripts/balance/malachite.ts" --bundle --platform=node --outfile="$work/previous.cjs"
node_modules/.bin/esbuild scripts/balance/malachite.ts --bundle --platform=node --outfile="$work/current.cjs"
for shard in 0 1 2; do
  node "$work/previous.cjs" "$shard" 108 > "$work/previous-$shard.jsonl"
  node "$work/current.cjs" "$shard" 108 pass > "$work/pass-$shard.jsonl"
  node "$work/current.cjs" "$shard" 108 > "$work/invest-$shard.jsonl"
done
```

Pair attempts by seed and style. Count each row's `kept` for clears. A row's `control` records the following Measure's challenge-free result. For the Workshop comparison, sum `normal` and `matches` over shops with `qualified` true.
