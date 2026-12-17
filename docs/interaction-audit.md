# Ninefold interaction audit

Reviewed from `87b550d` on the default Playtest 10 balance, with additional Workshop checks on Playtests 8 and 9. The focus was the path from purchase or acquisition through preview, scoring, cleanup and the next draw.

## Gameplay findings

| Interaction | Reproduction and corrected outcome |
|---|---|
| Della Porta’s Treasury, Maier’s Red King and Forge | A copied King raised 40/10/10 to 40/70/70. Its unique effect now equalizes the line at 40/40/40. A middle Forge then leaves 1/118/1. |
| Painted Span | With two ordinary colors standing, two copies now pay 120 per scoring action. The separate retention effect already stacked. |
| Chymical Wedding | A double Sapphire and a single Sapphire on a line of three natures now give each stone +50 on a new line. Echo also gets the bonus. The borrowed cuts expire with the mill. |
| Returned Tithe and Dormancy | A dormant stone's zero-point entry used to cash its receipt. The receipt stays outstanding. An awake stone with multiple activations earns one refund per relic copy. |
| Closed Eye and active relics | Additional copies no longer allow a second action through the use counter. The Cipher Manuscript keeps its passive bag preview. The Ferryman spends the crossing on a move that requires it. |
| Closed Eye and Eternal | The Last Word now spends its trigger when another stone can actually repeat. All eligible repeats in the triggering action still happen. |
| Closed Eye and permanent growth | Scoring a bonus earned earlier no longer uses up the growth trigger. Two Scavengers with +20 banked can grow to +30 on the next discard. |
| Chalk | Several drawings used to share an identity and disappear together. Only drawings that score leave the board. The Vanishing preview uses the same test. |
| Satchel, Letter Opener and Anchor | Each Satchel contributes a refill slot. The reserved-hand forecast includes the Letter Opener’s temporary opening slots. |
| Workshop gifts | The Smuggler could roll an unavailable relic and give nothing. Gifts use the shelf's board, timing and balance filters and still exclude owned or displayed relics. |
| Invalid points | Fractional or NaN destinations could lose a stone or engraving via the Ferryman or Wandering Sigil. They now fail before spending a use. |
| Large stacks | Ring awards, breakthroughs and formation doublings retain exact integer values through the receipt. The multiplier forecast reads the actual product when it exceeds the safe numeric range. |
| Point tips | Replacing one number could accidentally replace it a second time. Double Opal, Reservoir and Amplifying Seal and triple Empowered now scale the original amounts once. |

**Rule interpretation.** The Wedding follows the existing Mirror convention. When several stones offer the same scoring inscription, use the largest stack of that kind on any one donor. The description does not specify how to combine overlapping stacks. This leaves single-copy overlaps unchanged and preserves multiple cuts made on one stone.

## Reproduction

Run from the repository root after `npm ci`.

```sh
npx vitest run tests/audit-stacks.test.ts tests/duplication.test.ts tests/audit-view-ui.test.ts
npx vite-node scripts/check-interactions.ts
npx vitest run --maxWorkers=4
npm run build
```

The interaction script compares the entire preview with the committed score, verifies the exact total of the reckoning, checks the input for mutation and compares owned stone IDs including multiplicity. It places a stone on the Classic board for each unordered relic pair, including repeatable self-pairs. It also slides a stone for each inscription and engraving combination on each board, with a large rack and rotating Omens.

The script assigns inventory directly. A pair being present does not guarantee both effects activate. The targeted Vitest cases supply expected values independently of preview agreement. Browser checks use `scripts/check-interruptions.py` and `scripts/check-playback.cjs` against a local Vite server.

This audit does not exhaust every move sequence, seed, purchase order, Omen combination or saved game. Extreme permanent stone growth and money still use JavaScript numbers. Exact scoring does not extend their storage range.

## Verification results

- All 1,672 tests passed across 138 files. The production build passed with Vite's warning about chunks larger than 500 kB.
- All 20,890 relic pair placements and 2,550 inscription and engraving slides passed.
- The interruption check passed in headless Chromium. Playback with seed 21 and eight actions in each of six modes reached the same state in Measure II every time. The script recorded no double actions, counter mismatches or browser errors.
