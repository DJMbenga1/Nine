# The unlock ladder

Desktop builds start a new player with the Classic board, the Astrolabe, 100 relics, 7 inscriptions, 7 engravings and 13 of the 15 natures. The web version stays complete. Add `?ladder` to its address to try the ladder there. Wins already in that browser count, so use a private window to start from nothing.

The game never says how to open anything. A locked piece is a silhouette marked **???**, and so is a Workshop room in Settings that has not been earned. The medal says what was done, once it is done. **This page gives everything away.**

## Boards, devices and natures

| Deed | Opens |
|---|---|
| Keep Measure VI | The Carillon |
| Keep the Ninth | The Weaver |
| Win with two devices | The Balance |
| Win with three devices | The Prism |
| Win at Degree II | The Nexus |
| Win at Degree III | The Automaton |
| Win at Degree V | The Labyrinth |
| Win at Degree VII | The Ascetic |
| Win at Degree VIII | The Reckoner |
| Win at Degree IX | The painted edition |
| Win at Degree XII | The Geode |
| Win at Degree XV | The Chimera |
| A secret ([secrets](secrets.md)) | The Fractured, which is not listed until it is open |

A locked nature is never in the starting bag or on the Workshop's shelf, and the Codex shows it as **???**. The Assayer's Hammer hands over a Geode and The Bestiary a Chimera, so each waits for its nature even if it has been found.

## Relics, inscriptions and engravings

Each of the other 162 wares waits on a feat of its own: so many Bridges, so many points in one action, so many inscriptions cut, a win at some Degree. One, The Shopkeeper’s Ledger, is given for a [secret](secrets.md). The rest are read from the Attempt when it ends, won or lost. An Attempt finds **three at most**, the hardest it managed, so the easy ones are left for a poorer day. An Attempt left early finds nothing. Going on Beyond the Ninth does not earn a second share.

The feats are one table, `FEATS` in `src/game/unlocks.ts`, and the figures they read are in `src/game/feats.ts`. A new relic needs a feat there, or a player on the ladder can never be offered it. A test fails until it has one.

## How it works

- **Profile.** `ninefold-profile` holds deeds, finds, Degree marks and Workshop rooms, with a version number. Two copies merge by keeping the better of each. A file from a later version is read but never overwritten.
- **Older saves.** `ninefold-degrees-v1` and `ninefold-workshops` are still read and no longer written. Earlier wins and rooms are credited with their deeds. The first time a file without finds is read, each Attempt in the Shopkeeper's record is credited with three, the easiest first. Neither is announced.
- **Pool.** `GameState.pool` holds the wares open when the Attempt began. It is saved with the Attempt, and a retry uses it again. Workshop offers, gift relics, Omen rewards and the starting relic all draw from it. A game without a pool deals from everything, so web seeds and older saves are unchanged. An Attempt saved before natures were locked has none listed, and is dealt them all.
- **Seeds.** The same seed deals differently from different pools. A seed shared between two players matches only if they have opened the same things.

Four relics (Della Porta's Treasury, Huygens's Iceland Spar, Multiplication and The Master Engraver) are off under the standard balance. They have feats like the rest, so finding one changes nothing until that preset does.

## The announcement

Each find and each deed gets a medal in the Shopkeeper's reveal (`src/finale.ts`), alongside rooms, ledger pages, mastery marks and Degrees. A loss that opened something shows its medals between the film and the record. They count as shown once the medals are laid out, so closing the game during the film loses nothing.

## What the lab says

Classic and Astrolabe at Degree I, the same seeds dealt from both pools (`npm run balance -- --pool starting`). These are bots, so they compare the pools and do not predict how people will do.

| Bot | Seeds | Won, full pool | Won, starting pool | Other |
|---|---|---|---|---|
| Newcomer | 200 | 1 | 1 | Got past Measure III: 82 full, 115 starting |
| Tactician | 48 | 3 | 5 | Spent an Attempt: about $52 full, $62 starting |

The starting pool looks a little kinder early on. The win counts are too small to tell apart. These runs came before relics #224 to #250, which would only change the full pool. The casual bot was too slow to finish a useful sample.

### How fast the finds come

Bots playing one Attempt after another, each find joining the pool (Classic and Astrolabe, no Degree).

| Bot | Attempts | Won | Found, of 162 | A run at first | A run later |
|---|---|---|---|---|---|
| Plays well, shops simply | 34 | 4 | 75 | 2.8 | 1.2 to 2.5 |
| Plays well, shops simply (other seeds) | 36 | 1 | 66 | 2.3 | 1.3 to 2.5 |
| Newcomer | 181 | 3 | 98 | 2.1 | under 1 after 30 Attempts |

A player who does not improve stops finding things at about 100 of the 162. The rest ask for a real build, and eight of them for wins at Degrees I to VIII.

### The Degrees

The same strong bot, 33 seeds at each Degree, everything open. It wins too rarely to judge the Ninth, so read how far it gets.

| Degree | Measures kept, average | Past III | Past VI |
|---|---|---|---|
| Ordinary | 3.4 | 60% | 9% |
| IX | 3.2 | 48% | 9% |
| XIII | 3.4 | 69% | 6% |
| XVIII | 2.3 | 27% | 0% |
