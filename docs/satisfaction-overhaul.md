# Ninefold 0.11: satisfaction, feedback and pacing

Fast when ordinary. Deliberate when important. Spectacular when earned.

This pass changes how the game presents what the rules already decided. Apart from the Stage C balance changes listed below, it adds no rules, content or currencies. Every number on the table comes from the resolved action. Previews draw nothing from the seed. Skipping, tempo and reduced motion change how an action is shown, never its outcome.

## One hierarchy of reward

`src/intensity.ts` reads each action once and gives it a level from 1 to 6, which everything else then follows. The reading uses:

- the action's share of the Measure's target, measured exactly with BigInt;
- its craft: how many lines, which formations, the largest multiplier, resonance depth and the relics involved;
- whether anything lasting was kept (growth, an action returned, money);
- the player's own recent actions. An action this build makes every turn drops one level, never more. A play that takes the whole target, or a difficult formation, keeps a notable floor.

| Level | Typical action | What answers it |
|---|---|---|
| 1 | nothing scored | the stone's own sound |
| 2 | an ordinary mill | brisk beats, a tick at the counter, no shaking |
| 3 | a solid share, a multiplier, something kept | the cascade for multiplied lines, a quip now and then |
| 4 | half the target, a Bridge or Exchange, ×4 or more | rattle, notes, a jolt, the apparatus wakes (surge 2) |
| 5 | the whole target, or heavy craft | hit-stop before the big factor, the apparatus answers once, surge 3 |
| 6 | two and a half targets, or great craft | everything, letters loose for a moment, surge 4 |

The build's persistent Strain tier still colours the timbre and the instrument's character. It no longer decides physical effects. A late-game ordinary mill stays as brisk as an early one.

## Scoring playback

- **The counter chases the points.** Each beat sends small gilt beads from the board to the counter. The counter retargets one continuous roll as each bead lands, with a nudge for a little and a knock for a lot (`sound.land`). The beats no longer wait for the roll. Control returns once the beats are done, and the counter finishes on the exact score while the next move is chosen. A kept or lost Measure waits for the count, so its banner comes after the figure. If the next action starts before the roll finishes, the counter catches up first. It never counts down.
- **Multipliers are worked out in place.** For a level 3 or higher action, a multiplied line shows its subtotal, then stamps each factor beside it (merging repeats as "×2 ×2"), then strikes the figure again with the new value. `cascadeOf` in `src/reckoning.ts` replays the scorer's order: multipliers, then the Chromatic Funeral's percentage rounded down, then the Omen's halvings. It must end on the line's exact total, or it falls back to the plain figure. Across the reckoning corpus, 478 multiplied lines played step by step and none fell back.
- **Grouping.** Each line's flat bonuses show the two largest by name plus one sum for the rest (`flatsGist`); the sheet keeps every one. Long retriggers stay gathered. Each beat comes a little sooner than the last (`quicken`). A great action's activations click upward in pitch.
- **Exceptional actions.** A short freeze before a large factor. A relic's factor is fetched from its medal by a bone bead, and a relic behind a large share stands up from the rack. At level 5 and above, the whole apparatus answers once (`culminate`) and then settles.
- **The target crossing** fires as the counter passes the target: narrow, clear (≥1.2×) or overwhelming (≥2×).
- **Removed:** the per-beat blocking roll, the 260 ms or longer hold while a quip was read, hit-stop on every link (now only at milestones), and Strain-keyed jolts, rattles and notes on every mill.

### Measured timing

Headless Chromium played the same seeds and moves on the old and new builds at Brisk. A setup-aware bot used the game's own preview, eight seeds, 136 to 143 actions. Times are from the press until the table accepts input again.

| Action | old median | new median | new p90 |
|---|---|---|---|
| scored nothing | 153 ms | 130 ms | 178 ms |
| ordinary (<25% of the target) | 721 ms | 392 ms | 707 ms |
| notable (25–100%) | 895 ms | 507 ms | 1719 ms |
| exceptional (≥100%) | 1553 ms | 2041 ms | 2576 ms |

The ordinary and exceptional samples are small (nine or ten actions each). The notable tail grew because multiplied lines now cascade. After control returns, the counter itself settles about half a second later.

## Stones

- Placement and movement have a sound for each nature, with small variation, and ring on brass when the point is engraved.
- A Trickster's swap crosses two scrapes. A Void's glide lengthens with the distance. A Phantom leaves a breath and a harmonic.
- A drawn stone arrives in the hand with a little weight, and a rare one turns to catch the light (`sound.draw`).
- After a quiet placement or slide, each line that now holds two compatible stones and an open, usable third point is traced faintly with a quiet harmonic. This uses the rules' own colour test and makes no suggestion.

## Forecast

- The tag's prominence follows the level the action would earn, read exactly as the reckoning will read it.
- A notable action names itself as a heading instead of in the list beneath, so there is no more to read than before. It also lists its largest factors.
- An action that would complete the Measure is ringed in verdigris and says "completes the Measure".
- Lines reached only by resonance are drawn dashed and do not march, so they are distinguished from directly closed lines by pattern, not only colour.
- Relics that would answer are ringed in the rack: those that change the points, and those that would give actions or grow, read from the action resolved on a copy exactly as it would be played. Only which relics answer is read back, never anything of the draw.
- A level 5 or higher forecast sparkles once, throttled.
- The forecast describes the action under the pointer only. It never ranks moves or names a best one. It reads concealed information no more than before. A test previews every move for several seeds and checks that the state, including its seed, is unchanged, and that play with and without previews is identical.

## Crescendo

- **Holds for one quiet action** (`stepChain`). An action that scores nothing damps the strings and the bridge says it is waiting. If the next action scores, the chain resumes; a second quiet action breaks it. `?crescendo=strict` plays the earlier rule, for comparison. The chain remains music only.
- Links come faster as a chain runs on (`linkGap`). Each milestone has its own figure: harmonics, then bass, a strum, then feedback and a high harmonic.
- An action that carries a chain of three or more ends on a cadence instead of a cut.
- Deep in a chain, light runs along the line just scored. At a milestone, every standing line pulses once together.
- Flash and jolt fire only at milestones. The flash throttle went from 300 to 500 ms, and the deepest chain's ink cycle was slowed from 360 to 720 ms, well clear of flashing rates.
- Gain scales with the live voice count (`crowd`), so long chains do not clip.

## Strain

The five tiers remain. The physical loops (rattling rivets, the score needle's tremble, loose letters, the maker's flicker) now follow `data-surge`, a temporary tier set by the action's level. It glows for about a second after the action and then settles. The persistent tier keeps the colours, glowing engravings, lamps in the grooves and the composure gauge, whose fastest tremble was slowed. A strong build no longer shakes or flickers between actions.

## Workshop

- A fresh case, on a new visit or a restock, is uncovered bay by bay at 70 ms intervals. The rarest ware turns once as its bay appears, with a sound by rarity.
- Purchases sound by the ware's rarity. Services and studies each have their own sound.
- **Kinship chips.** A ware gets small faces of your own relics when a relic's rules text names its nature, inscription or formation. A relic on offer that names a nature also shows how many stones of that nature your bag holds. A shared word in the rules is a mechanical tie. The chips never say which ware to buy and do not weigh one against another.
- Omen rewards keep their own plate and are inked in oxblood on the record.

## Measure completion

- The record states the margin in proportion:
  - narrow: "20 beyond the target, narrowly";
  - clear: "… beyond the target";
  - overwhelming: "three times the target".
- The largest action leads the figures in oxblood when it carried half the Measure. It is noted as "the largest of the Attempt so far" only when it beat the previous best by at least a fifth, and only after the first Measure.
- The purse lines are counted in one after another, and coins follow.

## Balance (Stage C)

Full audit, numbers and limits: [balance-playtest-6.md](balance-playtest-6.md). Playtest 6 is the new default; `?balance=playtest-5` turns off changes 7 and 8.

1. **Cardano's Dice** rolls ×3 one time in three instead of one in two. It was the strongest relic for everyone.
2. **The Prodigy** triples only a single highest stone. Before, ties all qualified, so every plain stone tripled.
3. **Crownless Fortune**, **The Hoarder**, **Monochrome** and **The Junction** add up to a threshold. From there each doubles the mill instead, whenever that scores more. Reaching a threshold never scores less. This bounds Crownless Fortune's saving case: before, $95 held won an Attempt with nothing bought. It also gives three fading flat bonuses a late-game goal.
4. **Fifteen keepsakes** that barely act in Measures I–II stay in the Workshop instead of opening an Attempt.
5. **A Measure I hand with no possible pair** is dealt once more, from a separate seeded stream. It applies to about one Attempt in sixty, the Attempt's own random stream is untouched, and it never guarantees a mill.

The lab shows no practitioner becoming clearly easier or harder. Measure I losses for the greedy practitioner fell from 1.8% to 1.1% over 2000 seeds.

## Tests

- `tests/intensity.test.ts`:
  - the hierarchy's thresholds and monotonicity;
  - familiarity damping, one step at most;
  - reading history without writing it;
  - BigInt shares;
  - no shake for ordinary actions;
  - preview purity and seed safety: identical play with and without previews.
- `tests/reckoning.test.ts`: every cascade ends on its line's exact total, every factor step is a true product, and flats sum exactly.
- `tests/crescendo.test.ts`: hold, resume, break, the strict rule, agreement with the plain count, accelerating gaps, and milestone order.
- `tests/settings.test.ts`: Brisk is the default, a saved tempo is kept, and the old flag still maps.
- `tests/workshop-kin.test.ts`: kinship comes only from the rules' own words, and is deterministic.
- `scripts/check-playback.cjs` runs against the dev server. On one seed across three Measures it plays full, hurried, Measured, Immediate, reduced-motion and strict-Crescendo runs. All must reach the identical game, the counter must end exact after every action, a doubled press must never act twice, and there must be no page errors.

## Performance

- Beads are WAAPI transforms on at most a dozen small elements.
- The counter is one rAF loop with BigInt arithmetic.
- Line marks only change class attributes when they differ.
- Kinship matching is cached per rules text and runs only when the case is redrawn.
- New loops are one-shots or stepped. The board's own loops still hold during long chains.
- Nothing new is drawn outside the board's frame except the beads' short arcs to the counter.

## What needs human playtesting

Passing tests do not show that the game is more enjoyable. These questions need someone at the table:

- Whether a counter that keeps rolling after control returns reads as responsive or as unsettled when playing quickly.
- The level thresholds (25%, 50%, 100% and 250% of the target) and the familiarity damping. Do level 5 and 6 feel earned, and are they rare enough?
- Whether holding the Crescendo through one quiet action makes chains feel generous or cheap. Compare with `?crescendo=strict`.
- The character and loudness of the per-nature knocks, the cascade's stamps, the counter's knock and bell, and the culminating swell.
- Whether kinship chips are read as information or as recommendations.
- Whether the forecast's prominence pulls the eye toward big moves more than intended.
- The surge after-glow length, and the forecast tags at level 5 and 6 near the board's edges on small screens.
