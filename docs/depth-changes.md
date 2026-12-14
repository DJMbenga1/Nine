# The depth overhaul: every rule that changed

A reference for the overhaul's rule changes, previous value first. The reasons, the measurements and
the balance work behind them are in `docs/depth-overhaul.md`.

## New: Auspices (`src/game/auspices.ts`, scoring in `src/game/scoring.ts` `auspiceBoons`)

Each Measure draws 2 or 3 Auspices (I–IX: 2,2,2,2,3,2,3,2,3; Beyond the Ninth 3) from the seed
(`AUSPICE_STREAM`), the Measure's challenge and the engravings on the board, never on a point an
Affliction touches (both ends of a Discord included) or that is closed, never under The Living Board's
standing mill, off engraved points unless nothing else is left, never two on one line, at most two kinds
a Measure (the First Measure always shows a Lamp; no Current while stones cannot move). The first of them
falls, where it can, on an open line through an engraved point, so the practitioner's engravings draw
play. From Measure II, 22% of Measures turn one of them into a Confluence, except under The Narrow Door.
A Confluence needs two open lines through its point that one ordinary color can complete; a Current needs
a stone that can slide in from off an open line through it. One that finds no such point falls as a
Lamp, and the signs are placed together, so a Measure shows fewer than planned only when no arrangement
fits them all. Each acts once, on the first action whose **eligible (scoring) line** runs through it, and
is then spent for the Measure (`GameState.auspices[].spent`):

| Auspice | Wakes when | Gives |
|---|---|---|
| Tide | a line through it completes | +1 action (applied in `commit`) |
| Lamp | a line through it completes | each such line ×2 (a whole-line multiplier) |
| Windfall (id `purse`) | a line through it completes | +$3 |
| Seed | a line through it completes | the stone on it +15 base value, for good |
| Current | a stone **slid onto it** completes a line | each such line ×3 |
| Confluence | **two** lines through it complete in one action | each ×3 |

`ActionScore.boons` lists what woke. Arranged test boards (`tests/helpers.ts` `arrange`) carry no
Auspices unless a test lays them.

## Formations (`FORMATION_DEFS`, base / per level)

| Formation | Before | Now |
|---|---|---|
| Simple | 0 / 10 | 0 / 15 |
| Linked | 30 / 15 | 30 / 20 |
| Restoration | −5 / 10 | 15 / 15 |
| Double | 20 / 15 | 50 / 20 |
| Exchange | 45 / 15 | 50 / 20 |
| Bridge | 60 / 20 | 70 / 25 |
| Spectrum, Equilibrium, Perfect Ring | unchanged | unchanged |

## Natures

| Nature | Before | Now |
|---|---|---|
| Gold | $1 whenever it scores | $3 when placed from the hand to complete the line (not on a retrigger), $1 otherwise |
| Ruby | +5 base when it scores | +5, or +15 in a Restoration |
| Ember | scores twice, then leaves | scores three times (two extra activations), then leaves |
| Mirror | copies the preceding stone's nature (the following one only with Hall of Mirrors) | copies the preceding stone's nature, else the following one's; never a Mirror |
| Crown | its own contribution ×2 while in 2+ completed lines | while it stands in 2+ completed lines, each line it completes scores ×2 whole (`Crown ×2` mill multiplier, one per Crown) |
| Void | own ×3 when the only Void | own ×3 when the only Void, and it **glides**: slides straight along a line over empty open points (`moveTargets`, `canGlide`) |
| Eternal | unchanged | unchanged |

## Inscriptions

| Inscription | Before | Now |
|---|---|---|
| Gilded | $1 when it scores | $1, or $2 when placed to complete the line |
| Growth | +2 base when it scores | +3 |
| Mercury | +30 when moved in | +40 |
| Sovereign | own ×2 on a double | own ×3 |
| Emerald | +5 per empty neighbor | +12 |
| Sapphire | +15 on a line's first score this Measure | +25 |
| Amethyst | +20 pp resonance retention | +30 pp |
| Onyx | own ×2 when the line touches no other completed line | ×3 |
| Quartz | +8 per mastery level | +15 |
| Opal | +10 per distinct inscription on the others | +20 |
| Topaz | $1 the first time one of its lines receives resonance each Measure | $1 every time one of its lines receives resonance |
| Obsidian | own ×2 on a line already scored this Measure | ×3 |
| Prism, Amber, Jasper | unchanged | unchanged |

## Engravings

| Engraving | Before | Now |
|---|---|---|
| Empowered | +20 | +30 |
| Gilded | $1 | $2 |
| Infusion | +2 base | +5 base |
| Momentum | +30 for the stone moved in | the line completed by sliding a stone onto it scores ×2 whole |
| Foundation | +40 | +50 |
| Discovery | +30 on a line not yet scored | +15 per different line scored this Measure, its own included |
| Conductor | +15 pp | +30 pp |
| Amplifying Seal | +30 after retention | +60 |
| Echo | the first stone each Measure activates again | every stone scoring there activates again (once per action) |
| Sanctuary | the first stone leaving each Measure stays | every stone that would leave from there stays |
| Convergence | +20 per other completed line through it | +40 |
| Reservoir | +10 per earlier activation | +20 |
| Anchor | +5 per action stayed | +8 |
| Lens | own ×2 at base 50 | own ×2 from base 30, ×3 from 60 |
| Chromatic Seal | +50 | +60 |
| Palimpsest | +40 on a re-formed line | a line re-formed through it scores ×2 whole |
| Crucible | +2 base per extra activation | +5 |
| Royal, Prismatic, Keystone | unchanged | unchanged |

## Relics

| Relic | Before | Now |
|---|---|---|
| Opening Move | first mill ×2 | ×3 |
| Traveler | moves +40 | every stone glides like a Void; moves +30 |
| Master Mason | +20 | +30 |
| Merchant's Coin | $1 for the first new line each Measure | interest: keeping a Measure pays $1 per $5 held, up to $4 (`payRound`, `INTEREST`) |
| Alchemist's Eye | +50 with a Prism inscription | a mill with any wild stone ×2 |
| Architect's Seal | +10 per line scored | +15 |
| Isolation | ×2 while the only completed mill | ×2 when the mill shares no point with another completed mill |
| The Hermit | +2 per empty point | +3 |
| First Principles | +15 per Simple level | +20 |
| The Grand Design | +30 per formation | +40 |
| Empty Throne | ×2 | ×3 |
| Hall of Mirrors | Mirrors copy the next stone | a Mirror also reads the copied stone's inscriptions (`borrowed`) |
| Gilded Lineage | +$1 | doubles Gold's pay |
| Redoubled | Ruby +20 instead of +5 | Ruby growth ×3 (15, or 45 in a Restoration) |
| The Collector's Eye | +10 per inscription | +25 |
| The Unadorned | +10 | +15 |
| The Lapidary | +10 base | +15 base |
| Ancient Foundation | +3 per action | +6 |
| The Enneagram | ×2 at 13 stones or fewer | at 10 or fewer |
| The Hoarder | +5 per stone above 10 | +3 per stone |
| The Mint | $1 per new color | $2 |
| The Wild Court | ×3 with exactly two wilds | ×2 with one wild, ×4 with two or more |
| The Pawnbroker | $1 per inscribed discard, at most $3 | $1 per discard, $2 if inscribed, at most $4 |
| The Inkwell | +2 base | +5 |
| The Undertaker | +10 per stone in the pile | +15 |

## Instruments

The Automaton: two fewer actions and a refund every fourth placement became one fewer action and a
refund every third placement.

## Starting an Attempt, the bag and the Workshop

- **Keepsakes**: `createRun` offers three relics from `KEEPSAKES` (its own seeded stream); one may be
  taken with `chooseKeepsake(state, index)` before the first action, or none (`null`). The bag
  reveal shows them. `RunOptions.keepsakes: false` offers none.
- **Reserved stone**: the last stone bought, inscribed, carved, dyed, replicated or polished in a
  Workshop visit (`GameState.reserved`) opens the next Measure in the hand.
- **Default balance `playtest-5`** (was `playtest-4`): twelve-stone bags (`LEAN_BAGS`: 4/4/4, 5/4/3,
  6/4/2, 6/3/3, 7/3/2; were fifteen), $4 to start (was $6), $6 for keeping a Measure plus $1 per unused
  action, up to $3 (was $7 plus $1 per two), eleven actions I–VII and ten for VIII–IX (were 12, 12,
  12, 12, 11, 11, 11, 10, 10), targets 100, 200, 350, 620, 1000, 1600, 2600, 3600, 4200 (were 100,
  160, 240, 390, 610, 900, 1150, 1280, 1550) and The Hollow's Ninth 1700 (was 620). Relic prices and
  odds are Playtest 4's.
- **Prices**: an inscription costs $4 (was $3); a dye $5 (was $3).
