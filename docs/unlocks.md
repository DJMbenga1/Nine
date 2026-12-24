# The unlock ladder

Desktop builds start a new player with the Classic board, the Astrolabe, 100 relics, 7 inscriptions and 7 engravings. Deeds open the rest. The web version stays complete. Add `?ladder` to its address to try the ladder there. Wins already in that browser count, so use a private window to start from nothing.

| Deed | Opens | Drawers of relics |
|---|---|---|
| Finish an Attempt | The Carillon | Pythagoras |
| Keep Measure III | The Weaver, Opal, Lapis | |
| Keep Measure VI | The Balance, The Crossroads, Palimpsest | |
| Keep the Ninth | The Nexus, The Automaton | Ostanes, The Alchemists of Alexandria |
| Win with two devices | The Prism, Emerald, Chalcedony, Looking Glass, The Echo | |
| Win at Degree II | The Labyrinth | The House of Wisdom, The Cloisters |
| Win at Degree IV | The Reckoner | The Magi of Florence, Dr. John Dee |
| Win at Degree VI | The Ascetic, Hematite, Unstable, Wormhole, Sanctuary | The Rosicrucians, The Golden Dawn |
| Win at Degree IX | The painted edition | |

Nothing earns the Fractured board or the last two drawers yet. The game does not list them until they are open.

A new relic needs a drawer here, or a player on the ladder can never be offered it. A test fails until it has one.

The whole ladder is one table in `src/game/unlocks.ts`. Edit it there to retune it. Tests check that every piece opens exactly once, that the starting mix stays 40/38/18/4, and that no open relic names an inscription or engraving that is still locked.

## How it works

- **Profile.** `ninefold-profile` holds deeds, Degree marks and Workshop rooms, with a version number. Only deeds are stored, so changing what one opens needs no migration. Two copies merge by keeping the better of each. A file from a later version is read but never overwritten.
- **Older saves.** `ninefold-degrees-v1` and `ninefold-workshops` are still read and no longer written. Earlier wins, rooms and ledger records are credited without an announcement.
- **Pool.** `GameState.pool` holds the wares open when the Attempt began. It is saved with the Attempt, and a retry uses it again. Workshop offers, gift relics, Omen rewards and the starting relic all draw from it. A game without a pool deals from everything, so web seeds and older saves are unchanged.
- **Seeds.** The same seed deals differently from different pools. A seed shared between two players matches only if they have opened the same things.

Four relics (Della Porta's Treasury, Huygens's Iceland Spar, Multiplication and The Master Engraver) are off under the standard balance. They sit in drawers, but the count shown to the player leaves them out.

## The announcement

Each new deed gets a medal in the Shopkeeper's reveal (`src/finale.ts`), alongside rooms, ledger pages, mastery marks and Degrees. A loss that opened something shows its medals between the film and the record. An Attempt left early shows them before the next board is picked. A deed counts as shown once its medals are laid out, so closing the game during the film loses nothing.

## What the lab says

Classic and Astrolabe at Degree I, the same seeds dealt from both pools (`npm run balance -- --pool starting`). These are bots, so they compare the pools and do not predict how people will do.

| Bot | Seeds | Won, full pool | Won, starting pool | Other |
|---|---|---|---|---|
| Newcomer | 200 | 1 | 1 | Got past Measure III: 82 full, 115 starting |
| Tactician | 48 | 3 | 5 | Spent an Attempt: about $52 full, $62 starting |

The starting pool looks a little kinder early on. The win counts are too small to tell apart. These runs came before relics #224 to #250, which would only change the full pool. The casual bot was too slow to finish a useful sample.
