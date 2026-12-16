# Engraving overhaul

There are 22 cuts in the Workshop. Each lasts for the Attempt. A point can carry several different cuts. Old saves can still resolve the six retired cuts, including any that were on display when the game was saved.

## Six new purchases

| Replaces | Cut | Price | How to play it |
|---|---|---:|---|
| Crucible | The Forge | $7 | Put a stone you intend to keep at a junction. Feed it partners you can afford to weaken. A Double with five base-10 stones leaves a 46 and four 1s. |
| Foundation | The Spring | $6 | Return one movable stone from a scoring mill for free. Pick a partner to open that line while keeping the center in place. The stone cannot return to its old point on your next action. |
| Convergence | The Crossroads | $7 | Slide between the cut and any vacant destination, in either direction. Leave the junction open when you want to bring a distant stone in. |
| Conductor | The Bell | $7 | Make mills on separate parts of the board. Finish a high-scoring line through the Bell to send its score to all the others. Rebuilding a line can ring it again. |
| Lens | The Doppelgänger | $6 | Choose a model with the button beneath the board, then place or slide another stone here. It borrows the model's color, base, nature and inscriptions until it leaves. |
| Contrast | The Reversal | $5 | Select the swap beneath the board, then select the other stone. Try fixing two incomplete mills with a single free swap. Take another action to ready it again. |

The Forge pays after the score. Each donor gives up its starting base minus one, once per scoring move. When multiple Forges share a donor they split that amount evenly, with spare points going in board order. Echo, resonance and a forced replay of an already standing mill cannot take a second donation. Ghosts, reflections, dormant stones and borrowed faces are excluded. Eclipse and the Furnace read the remaining values. Growth earned on the move is applied separately. A stone restored to its own identity keeps growth it earned under a borrowed face.

The Bell competes with conventional resonance for the strongest single award to each previously standing recipient. Its pulse stops at the recipient. No mill scoring directly on the same move can collect that pulse. The Waning Moon halves it. Insulation at the Bell stops it. Crooked and empty-seat recipients still take half.

## Other purchases

| Cut | Change or reason to keep it |
|---|---|
| Anchor | Keeps the tenure bonus and brings the occupant into the next opening hand if space allows. A Workshop reservation takes priority. The Living Board places its stones first. |
| Discovery | Keeps the bonus for exploring new lines. After the opening scoring action, new lines through the point earn $2 each. |
| Empowered | +30 on ordinary direct scores, +90 per line of a Double. |
| Infusion | +7 permanent base on a direct score. Rebuild a line to grow its two partners by +7 each too. |
| Royal | Now $4. Doubles the stone's score and triples it from 60 base. A natural destination for a forged stone. |
| Swell | Now $4. Adds 60 after retention at the junction, rising to 120 with three or more standing mills. Offered only when a junction is available. |
| Sanctuary | Shields the occupant from removal and stone-specific Omens. Offered with challenges or a removal threat. |
| Coffer | Two scores recover the cost. |
| Prismatic | Join two different colors in one move. |
| Momentum | Travel through a Wormhole or into the Crossroads to double a mill. |
| Echo | Repeat a stone activation and its eligible inscription effects. |
| Gathering | Fill a neighborhood around a central scoring stone. |
| Reservoir | Repeated scores through the point build a larger bonus each time. |
| Palimpsest | Double a rebuilt mill. The Spring can open a line without spending a slide. |
| Wormhole | Link two chosen points in either direction. |
| Looking Glass | Leave the point empty to make a reflected stone score. |

## Balance checks

The comparison used revision `cec4974` and the overhaul during development. Both sides used the same seeds across six boards and six devices. The old shopper was given the same engraving-first order and the fix for choosing Wormhole's second point. The new bot takes an immediately scoring Reversal, considers Spring returns using the next move's score and chooses a high-base model. It does little long-term planning. The samples predate the final fixes for Omen interactions, copy ties and the Living Board.

In 288 ordinary Attempts per version, with 48 per board, prioritizing engravings yielded 1,126 Measures cleared before and 1,132 after. Three Attempts won in each sample. The bot bought every engraving offered on the first shelf of a visit in the new sample, 304 out of 304. It bought 311 including restocks. The buying order forces that preference, so this measures affordability. It cannot tell us which offer a person would prefer.

| Board | Measures cleared before | After |
|---|---:|---:|
| Classic | 203 | 201 |
| Weaver | 198 | 206 |
| Nexus | 182 | 189 |
| Labyrinth | 200 | 205 |
| Ascetic | 165 | 164 |
| Fractured | 178 | 167 |

A separate 144-seed check with the ordinary newcomer policy, which buys engravings last, averaged 4.16 Measures cleared before and 4.13 after. It won once in each version.

For a fuller look at late scoring, another comparison played every action through all nine Measures, advancing even after a missed target. This changes the economy because there is no unused-action reward. The table counts individual targets met out of 288 per Measure, including runs that would already have ended.

| Measure | Median before | Median after | Met before | Met after |
|---|---:|---:|---:|---:|
| I | 389.5 | 389.5 | 287 | 287 |
| II | 535.5 | 540 | 272 | 274 |
| III | 602.5 | 622 | 248 | 248 |
| IV | 959.5 | 965 | 219 | 231 |
| V | 1,413 | 1,340.5 | 221 | 205 |
| VI | 1,133.5 | 1,230 | 66 | 79 |
| VII | 1,994 | 1,975.5 | 73 | 71 |
| VIII | 1,746.5 | 1,767.5 | 36 | 32 |
| IX | 1,702 | 1,804.5 | 14 | 19 |

Measure V deserves another look in human play. Its decline in full-length trials was concentrated in the first 144 seeds. In ordinary Attempts, 122 cleared V after the change, up from 118. The bot struggles with the back half of both versions. Keep formation bonuses, mastery, inscription values, Omen severity and Measure targets unchanged for now. Watch the Fractured board and the value of full-price purchases against relics.

To repeat the current runs, use the following commands. The full-length trials used two batches of 144 with first seeds 1 and 145.

```sh
npm run balance -- --mode attempt --policies engraver --seeds 288 --workers 3
npm run balance -- --mode attempt --policies newcomer --seeds 144 --workers 3
npm run balance -- --mode ceiling --ceilings engraver --seeds 144 --workers 3
npm run balance -- --mode ceiling --ceilings engraver --seeds 144 --first-seed 145 --workers 3
```

The [purchase and scoring audit](engraving-purchase-audit.md) compares each cut with alternatives and tests how late Measures respond to removing different sources of points.
