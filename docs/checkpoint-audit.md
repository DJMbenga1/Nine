# Ninefold playability audit

**Keep the targets, free restock and early Greater Omen reveal.** The hardest stretch starts at VI. On 360 new deals the player lost 96 attempts there, but only 19 were within 10% of the target. An easier target would help relatively few of those builds. Strong combinations still break through. A Weaver and Prism run scored 137,365 in IX on seed 10106.

The original proposals and [item ledger](checkpoint-purchases.csv) describe the earlier build. The [follow-up](#stone-and-relic-follow-up) records the rules chosen after review. The game still chooses stone colors. Astrolabe grants no extra actions.

## Difficulty

The first experiment matched 12 seeds (10101–10112) on all 36 board and device pairs. Both shoppers played the updated game with its ordinary Omens, keepsake, targets and loss conditions. Both favored inscriptions, relics, engravings and studies in that order, skipping new stock and services. One ignored restocks and warnings. The other used free restocks with at least $3 left and no high-priority purchase, and adjusted priorities in the two shops before VI for five Greater Omens. For example, it avoided inscriptions before The Unread Marks. These results measure the combined shopping strategy. They cannot separate the effects of the two features.

| Shopper | Attempts | Mean Measures cleared | Cleared V | Cleared VI | Reached IX | Won |
|---|---:|---:|---:|---:|---:|---:|
| Ignores both | 432 | 4.49 | 218 | 116 | 39 | 13 |
| Uses both | 432 | 4.93 | 265 | 146 | 54 | 21 |
| Uses both, fresh deals | 360 | 4.81 | 215 | 119 | 45 | 25 |

The second strategy advanced farther on 198 starts, tied on 114 and fell short on 120. It took 1,668 free restocks. A reroll can lose a useful engraving, so keep the choice voluntary. Every checked Greater Omen preview matched the one played.

The last row checks generalization on 360 distinct seeds (20101–20460), ten per combination. All figures below use those deals unless labeled matched. The greedy player takes immediate points, rarely plans long chains and does not use the full range of shop strategies. These are bot outcomes. Human win rates and perceived fairness need playtests.

| Measure | Target | Entered | Cleared | Lost | Clear rate on entry |
|---|---:|---:|---:|---:|---:|
| I | 100 | 360 | 357 | 3 | 99% |
| II | 200 | 357 | 338 | 19 | 95% |
| III | 350 | 338 | 300 | 38 | 89% |
| IV | 620 | 300 | 253 | 47 | 84% |
| V | 1,000 | 253 | 215 | 38 | 85% |
| VI | 1,700 | 215 | 119 | 96 | 55% |
| VII | 2,850 | 119 | 79 | 40 | 66% |
| VIII | 4,000 | 79 | 45 | 34 | 57% |
| IX | 5,000 or 2,050 under The Hollow | 45 | 25 | 20 | 56% |

**Watch inscription-heavy builds.** The Unread Marks at VI cleared 16/40 fresh and 49/111 matched with the adaptive shopper. The Alchemist’s Folly at IX cleared 0/8 fresh and 7/23 matched. Both suppress the bot's favorite purchases. The latter also resets effective bases to 10. Show the player which stones will lose both benefits in the Workshop preview before changing these Omens. Small samples and adaptive selection make raw Omen rankings unreliable. For instance, The Narrow Door flipped from 2/15 clears on matched deals to 15/19 on fresh ones.

## Board and device balance

| Board | Matched mean cleared | Fresh mean cleared | Fresh wins / 60 | Assessment |
|---|---:|---:|---:|---|
| Classic | 4.76 | 4.50 | 3 | Baseline. All three opening losses were here. Check more openings before changing it. |
| Weaver | 5.56 | 4.45 | 1 | Corner diagonals create many options. Its rank reversed across samples. Avoid a nerf. |
| Nexus | 4.89 | 4.95 | 5 | Center route offers two extra lines. Competitive in both samples. |
| Labyrinth | 5.24 | 5.12 | 6 | Large board consistently strong. Keep room for discovery chains. |
| Ascetic | 4.78 | 5.05 | 8 | The small board and $2 start worked. Confirmed the shop excludes Crossroads and Spindle here. |
| Fractured | 4.35 | 4.78 | 2 | Watch the broken paths. The shopper never pays for rerolls, so it misses this board’s discount. |

| Device | Matched mean cleared | Fresh mean cleared | Fresh wins / 60 |
|---|---:|---:|---:|
| Astrolabe | 4.83 | 4.42 | 1 |
| Carillon | 5.08 | 4.78 | 4 |
| Balance | 4.56 | 4.23 | 4 |
| Automaton | 5.17 | 5.05 | 8 |
| Prism | 4.79 | 5.42 | 6 |
| Reckoner | 5.14 | 4.95 | 2 |

Keep all six for now. Balance lagged in average progress in both samples but still won four fresh attempts. Test a player who deliberately holds the third color and times a double for perfect balance. For Astrolabe, compare banking Discovery for a multiplied mill with repeating the best line immediately. The bot has no such plan.

## Every purchase

The [item ledger](checkpoint-purchases.csv) covers all **181 relics** (including The Grand Census), 12 natures, 17 inscriptions, 22 engravings and Polish. It records printed rules and actual prices. The results come from the checkpoint at `dbc9a8a`, before the scoring display fixes.

For each of 12 Classic/Astrolabe starts, compare one purchase after I with buying nothing, then play II and III with every action available. This gives 5,616 Measure results including controls. Challenges and keepsakes are off, the purse starts the comparison at $16, targets are zero with play held open, and no follow-up purchases occur. New stones in this diagnostic match the selected plain stone's color. That isolates differences between natures and overstates the value of randomly colored stock. The game itself never offers color selection. Inscriptions and Polish go on the same plain stone. A purchase can change the opening hand. Engravings use point 9 and Wormhole also uses 21.

MedianPoints and MeanPoints are the two-Measure differences from skipping on the same seed. Better, Equal and Worse count the 12 paired outcomes. MeanNetCash includes price. MeanScoringActionsCredited counts explicit scoring credits only. Utility, action refunds, information and passive effects often go uncredited. The 15 single-action fixtures in the flat audit check immediate effects separately. A zero in either test can mean a missing setup. In particular, the screen cannot price survival, future shopping, culling, challenge counters or deliberate active abilities.

### Stone decisions

| Item | Evidence | Recommendation |
|---|---|---|
| Amber | Lost to Polish on 11/12 starts, tied once. Lost to Growth on ten, tied twice. | First prototype. Let it store +3 base per action in place, minimum +6. Cash it in **before** the first scoring action each Measure, once per stone even in a double. Waiting then matters on the payoff move. |
| Topaz | Averaged $1.08 short of recovering its price after two Measures. Gilded was $0.08 short. | Test $2 per receiving line plus $1 per extra hop. Preserve the reason to build a long chain. |
| Opal | Tied Polish on all 12 starts for $1 more with plain partners. | Keep. Two different partner inscriptions unlock +50 and ×2. Surface the partners in the preview. |
| Sovereign, Mercury, Obsidian, Amethyst | The shopper frequently missed doubles, moves, repeats and shared junctions. | Keep conditional payoffs. Amethyst raises ordinary 50% retention to 80%. Put it at a shared point. |
| Prism, Quartz, Jasper | Median gains of 112.5, 59.5 and 38.5 over skipping. Quartz beat Polish on all 12 starts. | Keep. Quartz rewards mastery, Jasper rewards formation variety. |
| Growth, Emerald, Sapphire, Onyx | Median gains of 14, 31.5, 37.5 and 40. | Keep the distinction between long-term growth and early points. |
| Gilded, Magnetic, Unstable | Money, optional pulls and a destructive ×7 have very different uses. Unstable lost on seven starts but a stacked Royal Double can score 246,624. | Keep their ceilings. Highlight the specific stones at risk alongside the forecast’s shatter count. |
| Ember | Trailed same-color ordinary stock on 11/12 starts by a median 198 points. | First nature to test. Test it with Furnace and Rekindling before buffing it. On its own, try letting the player choose which scoring action spends the triple and burns the stone. |
| Trickster, Mirror, Eclipse | Median gain of zero over ordinary stock. Mirror only improved two starts. | Show what Mirror copies, the swap destination and Eclipse’s projected absorbed value. Preserve their tactical rules. |
| Gold, Pearl, Crown, Void | Gold tied ordinary points but earned money. The others beat ordinary stock on 11, 7 and 10 starts. | Keep. Pearl and Void reward repeated use. Crown benefits from junctions. |
| Moonstone, Eternal, Phantom | Beat ordinary stock on 9, 11 and 8 starts. | Keep their combo potential. Phantom works especially well with Spirit Lantern. |

### Relic decisions

- **First change to test — The Mason’s Mark.** At $5 it adds 30. Mortar at $5 adds 40 even on a bare conventional line. Mortar beat it across all 12 starts by a median 187.5 points. Try +30 on a line’s first score and +5 more on every repeat, resetting each Measure. This gives repeated lines a reason to prefer the Mark.
- **Crimson Harvest.** Its first red mill grants +3 base to each stone. The two-Measure median gain was 13.5 versus 360 for the Mark. Test a harvest for each distinct red line once per Measure. Keep Blue Moon and The Green Ledger as action and economy options while testing deliberately single-color builds.
- **The Three Accounts.** The third color retrigger helped four starts and tied eight at $10. Keep the existing color pips. Test doubling the whole third action’s direct mills alongside the stone retriggers.
- **The Second Serpent.** Its $10 restoration pulse added a median 16.5 and lost all twelve comparisons to the Mark. Test 100% minimum retention on the first hop of a re-formed line. The Invisible Thread is also quiet early, but contributed 1,296 in the stacked three-line fixture. Keep the latter and show its activation.
- **Keep the spectacular combinations.** Trinity gained a median 1,566.5. The Delphic Tripod gained 743. Twin Crown had a zero median yet gained 154.5 on average. The typical result hides occasional explosive doubles.
- **Watch the setup cost.** The Copper Alembic requires an inscribed cull and a recipient. The Wandering Sigil requires an engraving and a free destination. The Letter Opener requires a qualifying Seal. Give the shop a short explanation when a prerequisite is missing. The Ransom and The Butcher reward culls through different resources. The Unadorned cares about inscriptions, The Unremarkable about nature. Preserve those distinctions.
- **Avoid misleading upgrades.** The Reed Basket and Foundling scored worse on eight and nine starts respectively. Both change when the bot discards. Ferryman and Llull’s Wheels similarly change the moves it chooses. Compare a human using those options against the same human passing before changing their prices.

## Stone and relic follow-up

Ember retains its automatic triple scoring and burnout. Prices are unchanged. The other six items now work as follows.

| Item | Rule | Old median | New median |
|---|---|---:|---:|
| Amber | Permanently gains 2 base value after each action while on the board. | 2.5 | 38 |
| Topaz | Earn $2 per hop whenever a mill through this stone receives resonance. | −21.5 | −21.5 |
| The Mason’s Mark | Each direct mill permanently increases its middle stone’s base value by 5. | 360 | 69.5 |
| Crimson Harvest | Each line’s first red mill per Measure permanently increases its stones’ base values by 3. | 13.5 | 13.5 |
| The Second Serpent | Re-formed mills send resonance at 200% of their score. | 16.5 | 51.5 |
| The Three Accounts | Three different ordinary colors on consecutive scoring actions triple the third action’s direct mills. | 0 | 0 |

The medians are cumulative points over skipping the purchase in Measures II–III on the same 12 deals as the item ledger. The comparison uses `ff412d7` as the baseline. Topaz improved mean cash after price by $0.50. Crimson Harvest improved two deals and The Three Accounts improved four. Ember, Polish and skipping the purchase produced the same results as before.

To check permanent growth, the same no-loss simulation continued through IX with only the initial purchase. Amber’s median advantage over skipping rose from 542.5 to 1,245 across II–IX. The Mason’s Mark caught up from a slow start, with 1,418 against 1,391.5 previously. Each version won six head-to-head score comparisons. This test cannot say how often a weaker early build would survive.

Amber counts placement, movement and discard, including the Reed Basket’s free discard. Events and free follow-up moves do not advance the clock. Each surviving Amber grows once even on a double. Crimson Harvest counts both red lines of a double, so the shared stone gains 6. A previous mill of another color leaves that line eligible.

## Verification and reproduction

- The [narrow table](screens/checkpoint-844.png) now keeps the board and hand side by side at 660–879 CSS pixels. At 844 × 390, the board formerly ended at y=1050 and the hand began at y=1219. They now end and begin at y=382 and y=281. The relic controls follow the board. The score and status occupy the other column. Small phones still scroll vertically.
- Headless Chromium exercised a busy eight-button tray, the Measure record and the Workshop. The free restock changed to $2. Preview, live score and displayed counter all read 30 in the scoring check.
- A maximum-safe base plus two tens exposed a one-point rounding error in the Carillon. Its peal now uses exact arithmetic through scoring and animation. The Invisible Thread receives credit on the resonance it delivers. A Bell pulse no longer flashes unrelated retention relics.
- Tested a Royal, Sovereign, Unstable and Crown double with Twin Crown and Empty Throne under every Omen and device. Checked preview against play, the counter against exact points and the original state for mutation. The Narrow Door correctly pays only one line.
- Storage covers preferences, earned rooms and seen Omens. Tested damaged data, unavailable storage and valid saved preferences. A live Attempt is held in memory. Reloading the page cannot resume it.

Run from the repository root. The purchase comparison outputs are the ledger and head-to-head alternatives. Fresh mode uses the updated scoring code. The exact-arithmetic fix affects extreme values and the scoring-credit fix can change the credit column.

```sh
out=$(mktemp -d)
for script in checkpoint purchase-audit flat-audit
do
  node_modules/.bin/esbuild scripts/balance/$script.ts --bundle --platform=node --outfile="$out/$script.cjs"
done
for shard in 0 1 2
do
  node "$out/checkpoint.cjs" "$shard" >"$out/matched-$shard.jsonl"
  node "$out/checkpoint.cjs" "$shard" fresh >"$out/fresh-$shard.jsonl"
done
node "$out/flat-audit.cjs" >"$out/fixtures.csv"
node "$out/purchase-audit.cjs" >"$out/log.jsonl"
cp scripts/balance/purchase-summary.py "$out/"
(cd "$out" && python3 purchase-summary.py)
npm test -- --maxWorkers=3 --testTimeout=20000
npm run build
```
