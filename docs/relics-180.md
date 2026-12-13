# Thirty more relics: the pool at 180

The pool now holds 51 Common, 63 Uncommon, 49 Rare and 17 Legendary relics. Each of the thirty additions changes a rule rather than adding points to one. Common relics reward a behavior. Uncommon relics encourage a strategy. Rare relics enable a build. Legendary relics rewrite a rule.

Seventeen of them can help in the first Measure, so they joined the keepsake pool. It now holds 36 Uncommon, 33 Rare and 12 Legendary relics, and the keepsake rarity roll (65/30/5) is unchanged. An old seed can draw a different keepsake within the same tier. No relic can be sold: none of these adds a way to.

## The thirty

| Relic | Rarity | Price | Rule |
| --- | --- | ---: | --- |
| The Tallow Candle | Common | $5 | The first placement each Measure that lands on an unspent Auspice and scores nothing gives back its action. |
| The Copper Nail | Common | $5 | A stone that scores in its second different line in a Measure permanently gains 10 base value. Once per stone each Measure. |
| The Overflowing Chalice | Common | $5 | When a Measure is kept, earn $1 for every 25% by which its score passes the target, up to $4. |
| The Ashen Coin | Common | $5 | The first direct mill each Measure that runs through an afflicted point or connection scores ×2. |
| The Worn Sandal | Common | $5 | A stone that slides and scores nothing carries 40 points toward its next direct mill, up to 120. Spent when it scores; cleared each Measure. |
| The Wax Seal | Common | $5 | The first Seal opened naturally each Measure grants two actions. |
| The Unfinished Work | Uncommon | $7 | Once per Measure, after an action breaks a standing mill without scoring, gain two actions if your next action completes a different mill. |
| The Copper Crucible | Uncommon | $7 | When you cull an inscribed stone in the Workshop, move one of its inscriptions to another stone that does not already carry it. |
| The Cartographer | Uncommon | $7 | A mill whose two end points have not been part of a scoring mill this Measure grants an action. Twice per Measure. |
| The Open Book | Uncommon | $7 | The next three stones in your bag are always shown. Once per Measure, set them in any order. |
| The Silver Purse | Uncommon | $7 | During a Measure, buy an action for $3, and a second for $6. Twice per Measure. |
| The Broken Circle | Uncommon | $7 | The first time each standing mill is broken by a slide in a Measure, gain half of its last direct score. Its stones do not activate. |
| The Retort | Uncommon | $7 | Once per Measure, return a movable stone from the board to your hand without spending an action, even past your hand size. |
| The Wandering Sigil | Uncommon | $7 | Once per Workshop visit, move one of your engravings to a point without one. |
| The Second Sun | Rare | $10 | Each Auspice can wake a second time, for a different line through its point that meets its requirement. |
| The Black Key | Rare | $10 | Once per Measure, lift one Affliction from a point or connection without spending an action. An Omen's own rule cannot be lifted. |
| The Chromatic Testament | Rare | $10 | When three scoring actions in a row each score a different single ordinary color, every stone in the third action's direct mills activates once more. Actions that score nothing do not break the run. |
| The Self-Cutting Burin | Rare | $10 | Once per Measure, when you complete a mill holding an engraved point, you may copy one of its engravings onto an unengraved point of that mill for good. |
| The Lodestone | Rare | $10 | Once per Measure, for one action, exchange a stone in your hand with a movable stone on the board. The incoming stone must be allowed on that point. |
| The Palimpsest | Rare | $10 | Each line remembers every ordinary color it has scored since you gained this. A line remembering two colors scores ×2; three colors, ×4. |
| The Procession | Rare | $10 | Once per Measure, for one action, slide two adjacent stones one step together along their straight line. Mills are counted after both have moved. |
| The Sacrificial Altar | Rare | $10 | Once per Measure, discard a stone of a standing mill's color to score that mill again at once, stones and all. |
| The Unclosed Door | Rare | $10 | Reaching the target keeps the Measure but no longer ends it. Play on until you end it or your actions run out. |
| The Invisible Thread | Legendary | $15 | Standing mills of the same ordinary color carry resonance to one another as if they shared a stone. |
| The Living Board | Legendary | $15 | When a Measure is kept, choose a standing mill to keep. Its three stones begin the next Measure on their points instead of in the bag. |
| The Empty Seat | Legendary | $15 | Two stones of the same ordinary color at the ends of a line form a mill while the point between them is empty and open. Such a mill scores half. |
| The Alchemical Marriage | Legendary | $15 | In a direct mill of three different innate types, each stone also uses the scoring effects of every inscription in that mill. |
| The Inverted World | Legendary | $15 | Once per Measure, turn the whole arrangement half a circle without spending an action. Every mill standing afterward scores again. |
| The Crooked Rule | Legendary | $15 | Three matching stones along two connected lines that meet at an angle form a crooked mill. One new crooked mill scores directly per action, at half. |
| The Great Transmutation | Legendary | $15 | When you complete an ordinary-colored mill, you may turn one adjacent ordinary stone outside it to that color until the Measure ends. |

The keepsake starters are The Unfinished Work, The Cartographer, The Open Book, The Broken Circle, The Retort, The Second Sun, The Chromatic Testament, The Lodestone, The Palimpsest, The Procession, The Sacrificial Altar, The Unclosed Door, The Invisible Thread, The Empty Seat, The Inverted World, The Crooked Rule and The Great Transmutation.

## How they fit the rules

- **Geometry.** The Crooked Rule adds every bent line (two connections meeting at an angle) to the board's lines while it answers, once each, ends in ascending order with the corner in the middle (`withCrooked` in `src/game/boards.ts`). Crooked mills take part in resonance, Restoration and linked formations, but never in a Perfect Ring. An empty seat is no stone: it does not join two lines for resonance, it never completes a Perfect Ring, and a crooked line's corner is never a seat. The Invisible Thread joins same-colored mills for resonance only, so adjacency, Isolation, Equilibrium and every geometry condition are unchanged, and Insulation and resonance suppression still cut it.
- **Events.** The Inverted World, The Sacrificial Altar and The Great Transmutation score as events. They spend no action and no tenure, they count as one scoring action, and each line they name scores exactly once. A mill a transmutation forms cannot offer another transmutation, and an event's mills offer no Burin copy. The Chromatic Testament's second activation never starts a run of its own.
- **Restrictions.** Every new move obeys the same entry rules as a placement or a slide: Seals, Sealed Points, Binding, Color Lock, Stained Glass, Discord, Severance and the Omens that fix the stones. The Inverted World is refused, with the reason and the offending points shown, if any stone would break a hard restriction on its new point. The Living Board's mill only stands if the next Measure allows all three stones on their points; otherwise they go back to the bag. Under The Hollow none of them answer.
- **No duplicates, no loops.** Every once-a-Measure use is recorded in the Measure's memory (`RoundMemory.used`). The Living Board takes its stones out of the bag before the bag is drawn. The Retort's stone joins the hand, which may go over its size until a stone is played. A transmuted stone takes its own color back when the Measure ends.
- **Seeds.** Previews (`previewInvert`, `previewAltar`, `previewExchange`, `previewProcession`, `previewTransmute`) never change the state or draw from the generator, and The Open Book's order draws nothing. The same seed and the same choices give the same Attempt.

## At the table

A tray hangs below the board while a relic can act. It holds The Silver Purse (with the price of the next action), The Retort, The Black Key, The Lodestone, The Procession, The Sacrificial Altar, The Inverted World and The Open Book. On a short window it rises over the foot of the board instead of leaving the screen. What a completed mill offers (a Burin copy, a transmutation) stands in the same tray until the next step, with the points it would add. The Inverted World shows each stone faintly where it would land, rings the points it may not take, and shows what the turn would score before you commit. Turning lifts the stones, rotates them half a circle and settles them before the reckoning. Crooked mills are drawn along their bend. Empty-seat mills are drawn dashed, with a ring round the open point. The Palimpsest cuts a small notch beside each line for every color it remembers. In the Workshop, The Living Board's choice and The Wandering Sigil's map of the board sit under the cull. Culling an inscribed stone with The Copper Crucible asks which inscription to keep and which stone takes it. The record of a kept Measure lists The Overflowing Chalice's dollars. Each relic's tip carries its remaining uses, counters and what it has gathered for good.

## Tuning

The balance lab's relic trial grants each relic before Measure I to the newcomer practitioner (one action ahead, naive purchases) and compares the score with and without it on the same seeds, playing every action. Three relics came out far above everything else of their rarity, so their strength was lowered and every mechanic kept:

| Relic | Change | I–III before → after | V–IX before → after |
| --- | --- | ---: | ---: |
| The Crooked Rule | Crooked mills score half (shown as "The Crooked Rule ×½" on the reckoning sheet) | +219% → +146% | +199% → +138% |
| The Empty Seat | Empty-seat mills score half ("The Empty Seat ×½") | +174% → +83% | +134% → +55% |
| The Copper Nail | +10 base value instead of +20 | +8% → +7% | +70% → +33% |

"Before" is from 24 seeds and "after" from 48. The audit also found that four corners of one color under The Empty Seat earned a Perfect Ring with four stones; a ring now needs a stone on every point.

For comparison, from the same 48 seeds: Timekeeper +35% / +129%, Colorblind +49% / +51%, Trinity +48% / +46% (Legendary), The Grand Design +70% / +38% (Rare), Master Mason +44% / +20% (Common). The Crooked Rule is now level with Timekeeper late and the strongest legendary early. It is the one to watch in playtests, and its next lever is how often it is offered. The Empty Seat sits with Colorblind and Trinity, The Palimpsest (+0% / +47%) with The Grand Design, and The Copper Nail with Master Mason.

The rest of the trial, at 48 seeds:

| Relic | I–III | V–IX |
| --- | ---: | ---: |
| The Living Board | +17% | +26% |
| The Cartographer | +23% | +24% |
| The Tallow Candle | +14% | +19% |
| The Sacrificial Altar | +9% | +17% |
| The Worn Sandal | +20% | +14% |
| The Ashen Coin | +9% | +12% |
| The Inverted World | +8% | +6% |
| The Black Key | +0% | +4% |
| The Wax Seal | +0% | +3% |
| The Unfinished Work | +0% | +2% |
| The Broken Circle | +7% | −1% |
| The Open Book | −6% | −2% |

The other twelve read +0%. A zero here means the trial cannot see the relic, not that it is weak. The trial plays with the target at zero and every Measure held open, so money relics (The Overflowing Chalice, The Silver Purse) and The Unclosed Door never act. It also has no challenges, so The Black Key and The Ashen Coin rarely meet an Affliction, and its practitioner buys no natures, inscriptions or engravings for The Alchemical Marriage, The Copper Crucible, The Self-Cutting Burin or The Wandering Sigil to use. The one-action practitioner does not plan the three-color runs, Auspice lines, exchanges, processions or transmutations the others need. The Open Book's small negative is the practitioner's own ordering. With 48 seeds, differences of about ten points either way are noise.

## The practitioners

The scripted practitioners in `scripts/balance/bots.ts` now use most of the new relics:

- The Lodestone's exchange and The Procession are ordinary candidate actions, weighed like any other.
- Between actions (`useRelics`), they lift the first Affliction with The Black Key, take a Burin copy, take the transmutation that scores most, and score again at The Sacrificial Altar whenever it pays.
- They turn The Inverted World when it scores at least a third of what is left to the target, or when two actions or fewer remain.
- They order The Open Book's pages by how well each stone fits the board.
- They buy an action with The Silver Purse on the last action while short of the target.
- They close a Measure The Unclosed Door holds open once three actions remain, the most the clear reward pays for.

The Retort, The Living Board's choice (which defaults to the first standing mill) and The Wandering Sigil are left to people, because the habits would only guess.

## Names shared with other things

The relic The Broken Circle shares its name with an Omen, and the relic The Palimpsest shares its name with an engraving. The rules never confuse them: the relic is always shown with its medallion. A rename is worth considering before release.

## Where it lives

- Ids and memory: `src/game/types.ts`.
- Rules text: `src/game/relics.ts`; flavor: `src/lore.ts`.
- Tags for the Workshop's leanings: `src/game/tags.ts`.
- Medallions: `src/art/relic-art.ts` and `src/art/sigils.ts`.
- Scoring: `src/game/scoring.ts` (crooked and seat lines, the thread, the Nail, the Sandal, the Testament, the Palimpsest, the Marriage, the Broken Circle).
- Abilities, previews and the Workshop relics: `src/game/game.ts`, in the section "relic abilities".
- The tray, tips and Workshop keys: `src/relictray.ts`, drawn in `src/view.ts` and wired in `src/main.ts`.
- Tests: `tests/relics-180.test.ts` has one test for every relic, plus tests for the inversion on all six boards, crooked lines on all six boards, how the rewritten rules meet the others, and previews.
