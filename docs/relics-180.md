# Thirty more relics: the pool at 180

The pool now holds 51 Common, 63 Uncommon, 49 Rare and 17 Legendary relics. Each of the thirty additions changes a rule rather than adding points to one. Common relics reward a behavior. Uncommon relics encourage a strategy. Rare relics enable a build. Legendary relics rewrite a rule.

Seventeen of them can help in the first Measure, so they joined the keepsake pool. It now holds 36 Uncommon, 33 Rare and 12 Legendary relics; under the default balance (Playtest 6) its fifteen quiet keepsakes stay in the Workshop, which leaves 29, 27 and 10. None of the seventeen is quiet. The keepsake rarity roll (65/30/5) is unchanged. An old seed can draw a different keepsake within the same tier. No relic can be sold: none of these adds a way to.

## The thirty

| Relic | Rarity | Price | Rule |
| --- | --- | ---: | --- |
| The Tallow Candle | Common | $5 | Gain 1 action when a placement on an Auspice that is not yet used up scores nothing. Once a Measure. |
| The Copper Nail | Common | $5 | A stone that scores in a second different line in one Measure gains +10 base value. Once a Measure for each stone. |
| The Overflowing Chalice | Common | $5 | When you complete a Measure, earn $1 for every 25% by which its score passes the target, up to $4. |
| The Ashen Coin | Common | $5 | The first direct mill each Measure that runs through an afflicted point or groove scores ×2. |
| The Worn Sandal | Common | $5 | When a stone slides and scores nothing, its next direct mill gains +40 points, adding up to +120. The bonus is used when the stone scores and lost when the Measure ends. |
| The Wax Seal | Common | $5 | Gain 2 actions when you open a Seal by meeting its condition. Once a Measure. |
| The Unfinished Work | Uncommon | $7 | Once a Measure, when an action breaks a standing mill and scores nothing, gain 2 actions if your next action forms a different mill. |
| The Copper Crucible | Uncommon | $7 | When you cull an inscribed stone in the Workshop, move one of its inscriptions to another of your stones that lacks it. |
| The Cartographer | Uncommon | $7 | Gain 1 action when you form a mill whose two end points have not been in a scoring mill this Measure. Twice a Measure. |
| The Open Book | Uncommon | $7 | The next 3 stones in your bag are always shown. Once a Measure, put them in any order. |
| The Silver Purse | Uncommon | $7 | Twice a Measure, buy 1 action during the Measure: the first for $3, the second for $6. |
| The Broken Chain | Uncommon | $7 | When a slide breaks a standing mill, score half of what that mill last scored as a direct mill. Its stones do not score. Once a Measure for each mill. |
| The Retort | Uncommon | $7 | Once a Measure, take a movable stone from the board back into your hand, even past your hand size. This uses no action. |
| The Wandering Sigil | Uncommon | $7 | Once each visit to the Workshop, move one of your engravings to a point without one. |
| The Second Sun | Rare | $10 | Each Auspice can act a second time, for a different line through its point that meets its requirement. |
| The Black Key | Rare | $10 | Once a Measure, lift one Affliction from a point or groove. This uses no action. An Omen's own rule cannot be lifted. |
| The Chromatic Testament | Rare | $10 | When 3 scoring actions in a row each score a different single ordinary color, every stone in the third action's direct mills scores again. Actions that score nothing do not break the run. |
| The Self-Cutting Burin | Rare | $10 | Once a Measure, when you form a mill with an engraved point, you may copy one of its engravings onto an unengraved point of that mill for the rest of the Attempt. |
| The Lodestone | Rare | $10 | Once a Measure, for 1 action, exchange a stone in your hand with a movable stone on the board. The stone from your hand must be allowed on that point. |
| The Scraped Leaf | Rare | $10 | Each line remembers every ordinary color it has scored since you gained this relic. A mill on a line that remembers 2 colors scores ×2; 3 colors, ×4. |
| The Procession | Rare | $10 | Once a Measure, for 1 action, slide two neighboring stones one step together along their line. Mills are counted after both have moved. |
| The Sacrificial Altar | Rare | $10 | Once a Measure, discard a stone of a standing mill's color to score that mill again at once, stones and all. |
| The Unclosed Door | Rare | $10 | Reaching the target completes the Measure but no longer ends it. Play on until you end it or your actions run out. |
| The Invisible Thread | Legendary | $15 | Standing mills of the same ordinary color carry resonance to one another as if they shared a stone. |
| The Living Board | Legendary | $15 | When you complete a Measure, choose a standing mill. Its 3 stones begin the next Measure on their points instead of in the bag. |
| The Empty Seat | Legendary | $15 | Two stones of the same ordinary color at the ends of a line form a mill while the point between them is empty and open. Such a mill scores half. |
| The Alchemical Marriage | Legendary | $15 | In a direct mill of 3 different natures, each stone also uses the scoring effects of every inscription in that mill. |
| The Inverted World | Legendary | $15 | Once a Measure, turn the whole arrangement half a circle. This uses no action. Every mill standing afterward scores again. |
| The Crooked Rule | Legendary | $15 | Three stones of one color on points joined by two grooves that meet at an angle form a crooked mill. Only 1 new crooked mill scores directly each action, and it scores half. |
| The Great Transmutation | Legendary | $15 | When you form a mill of an ordinary color, you may turn 1 neighboring stone of another ordinary color to the mill's color until the Measure ends. |

The keepsake starters are The Unfinished Work, The Cartographer, The Open Book, The Broken Chain, The Retort, The Second Sun, The Chromatic Testament, The Lodestone, The Scraped Leaf, The Procession, The Sacrificial Altar, The Unclosed Door, The Invisible Thread, The Empty Seat, The Inverted World, The Crooked Rule and The Great Transmutation.

## How they fit the rules

- **Geometry.** The Crooked Rule adds every bent line (two grooves meeting at an angle) to the board's lines while it answers, once each, ends in ascending order with the corner in the middle (`withCrooked` in `src/game/boards.ts`). Crooked mills take part in resonance, Restoration and linked formations, but never in a Perfect Ring. An empty seat is no stone: it does not join two lines for resonance, it never completes a Perfect Ring, and a crooked line's corner is never a seat. The Invisible Thread joins same-colored mills for resonance only, so adjacency, Isolation, Equilibrium and every geometry condition are unchanged, and Insulation and resonance suppression still cut it.
- **Events.** The Inverted World, The Sacrificial Altar and The Great Transmutation score as events. They spend no action and no tenure, they count as one scoring action, and each line they name scores exactly once. A mill a transmutation forms cannot offer another transmutation, and an event's mills offer no Burin copy. The stones The Chromatic Testament scores again never start a run of their own.
- **Restrictions.** Every new move obeys the same entry rules as a placement or a slide: Seals, Sealed Points, Binding, Color Lock, Stained Glass, Discord, Severance and the Omens that fix the stones. The Inverted World is refused, with the reason and the offending points shown, if any stone would break a hard restriction on its new point. The Living Board's mill only stands if the next Measure allows all three stones on their points; otherwise they go back to the bag. Under The Hollow none of them answer.
- **No duplicates, no loops.** Every once-a-Measure use is recorded in the Measure's memory (`RoundMemory.used`). The Living Board takes its stones out of the bag before the bag is drawn. The Retort's stone joins the hand, which may go over its size until a stone is played. A transmuted stone takes its own color back when the Measure ends.
- **Seeds.** Previews (`previewInvert`, `previewAltar`, `previewExchange`, `previewProcession`, `previewTransmute`) never change the state or draw from the generator, and The Open Book's order draws nothing. The same seed and the same choices give the same Attempt.

## At the table

A tray hangs below the board while a relic can act. It holds The Silver Purse (with the price of the next action), The Retort, The Black Key, The Lodestone, The Procession, The Sacrificial Altar, The Inverted World and The Open Book. On a short window it rises over the foot of the board instead of leaving the screen. What a mill you just formed offers (a Burin copy, a transmutation) stands in the same tray until the next step, with the points it would add. The Inverted World shows each stone faintly where it would land, rings the points it may not take, and shows what the turn would score before you commit. Turning lifts the stones, rotates them half a circle and settles them before the reckoning. Crooked mills are drawn along their bend. Empty-seat mills are drawn dashed, with a ring round the open point. The Scraped Leaf cuts a small notch beside each line for every color it remembers. In the Workshop, The Living Board's choice and The Wandering Sigil's map of the board sit under the cull. Culling an inscribed stone with The Copper Crucible asks which inscription to move and which stone takes it. The record of a completed Measure lists what The Overflowing Chalice earned. Each relic's tip carries its remaining uses, counters and what it has gathered for the rest of the Attempt.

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

## Names

Two relics were renamed so that no name means two things. The Broken Chain (id `the-broken-circle`) was The Broken Circle, which is also an Omen. The Scraped Leaf (id `the-palimpsest`) was The Palimpsest, which is also an engraving. The ids stay as they were, so saved Attempts and seeds read the same.

## Where it lives

- Ids and memory: `src/game/types.ts`.
- Rules text: `src/game/relics.ts`; flavor: `src/lore.ts`.
- Tags for the Workshop's leanings: `src/game/tags.ts`.
- Medallions: `src/art/relic-art.ts` and `src/art/sigils.ts`.
- Scoring: `src/game/scoring.ts` (crooked and seat lines, the thread, the Nail, the Sandal, the Testament, The Scraped Leaf, the Marriage, The Broken Chain).
- Abilities, previews and the Workshop relics: `src/game/game.ts`, in the section "relic abilities".
- The tray, tips and Workshop keys: `src/relictray.ts`, drawn in `src/view.ts` and wired in `src/main.ts`.
- Tests: `tests/relics-180.test.ts` has one test for every relic, plus tests for the inversion on all six boards, crooked lines on all six boards, how the rewritten rules meet the others, and previews.
