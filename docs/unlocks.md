# The unlock ladder

Desktop builds start a new player with the Classic board, the Astrolabe, 100 relics, 7 inscriptions, 7 engravings and 13 of the 15 natures. The web version stays complete. Add `?ladder` to its address to try the ladder there. Wins already in that browser count, so use a private window to start from nothing.

The opening names the first device milestone. Other unlock conditions are kept secret. A locked piece is a silhouette marked **???**, and so is a Workshop room in Settings that has not been earned. The medal says what was done, once it is done. **This page gives everything away.**

## Boards, devices and natures

| Deed | Opens |
|---|---|
| Complete Measure VII | The Carillon |
| Complete the Ninth | The Weaver |
| Win with two devices at Degree I or higher | The Balance |
| Win with three devices at Degree II or higher | The Prism |
| Win at Degree III | The Nexus |
| Win at Degree IV | The Automaton |
| Win at Degree VI | The Labyrinth |
| Win at Degree VIII | The Ascetic |
| Win at Degree IX | The Reckoner |
| Win at Degree X | The painted edition |
| Win at Degree XIII | The Geode |
| Win at Degree XVI | The Chimera |
| A secret ([secrets](secrets.md)) | The Fractured, which is not listed until it is open |

The figures are `ASKED` in `src/game/unlocks.ts`. The profile keeps the deeds by id, and some ids still say what a deed asked at first: `degree-2` is now a win at Degree III. Change the figures and never the ids. A player who did the deed when it asked less keeps what it opened.

A locked nature is never in the starting bag or on the Workshop's shelf, and the Codex shows it as **???**. The Assayer's Hammer hands over a Geode and The Bestiary a Chimera, so each waits for its nature even if it has been found.

## Workshop rooms

| Deed | Opens |
|---|---|
| Overcome a Greater Omen (Measure VI) | The Orrery |
| Overcome a Final Omen (the Ninth, or every third Measure Beyond it) | The Mechanical Magus |
| Overcome a Final Omen at Degree III or higher | The Séance |
| Complete Measure XII | The Grimoire |

Rooms are earned in every edition, on the ladder or off it. The rules are in `src/themes.ts`. Steam's achievements for Measure VI, the Lesser and Greater Omens and Beyond the Ninth ask what they always did, and are kept apart from the rooms (`noteProgress` in `src/secrets.ts`).

## Relics, inscriptions and engravings

Each of the other 185 regular wares has its own feat, such as a number of Bridges, points in one action, inscriptions cut or a win at a particular Degree. One, The Shopkeeper’s Ledger, is given for a [secret](secrets.md). The rest are read from the Attempt when it ends, won or lost. An Attempt finds **three at most**, the hardest it managed, so the easy ones are left for a poorer day. An Attempt left early finds nothing. Going on Beyond the Ninth does not earn a second share.

The feats are one table, `FEATS` in `src/game/unlocks.ts`, and the figures they read are in `src/game/feats.ts`. A new relic needs a feat there, or a player on the ladder can never be offered it. A test fails until it has one.

### The Mason’s Tools

Each feat counts direct scoring lines in one Attempt. A Double can contribute two lines to the plain Stone feats. Replays never add a line. Inscriptions leave the Stone’s nature unchanged.

| Relic | Rarity | Feat |
|---|---|---|
| Honest Work | Common | Score 6 Simple Mills. |
| The Riverbed | Uncommon | Score 4 mills of three plain Stones. |
| The Journeyman | Uncommon | Score 9 mills of three plain Stones. |
| The Mason’s Oath | Rare | Score 16 Simple Mills. |
| Imhotep’s First Stone | Legendary | Score 8 Simple Mills of three uninscribed plain Stones. |

### The Hidden Virtues

Each deed belongs to one Attempt. Both ring relics can be found before the first Perfect Ring. The same Chimera keeps its identity from one Measure to the next.

| Relic | Rarity | Deed |
|---|---|---|
| The Carpenter’s Square | Common | Complete two adjacent sides of the same ring in one Measure. |
| The Last Tessera | Rare | Leave one gap in a ring with seven stones of the same ordinary color. |
| The Trestle | Rare | Score two Bridges. |
| The Weaver’s Shuttle | Uncommon | Score two Exchanges in one Measure. |
| The Tide Clock | Uncommon | Spend both charges of a Moonstone on three separate actions. |
| The Regent’s Seal | Rare | Double three mills with Crowns. |
| The Divining Rod | Rare | Open two Geodes. |
| Pico’s Chameleon | Legendary | Score with the same Chimera as three different natures. |
| Ovid’s Metamorphoses | Rare | Score with Chimeras as two different natures. |

### The Green Lion

All nine feats are earned within one Attempt. A junction is the shared point of a Linked Mill and its supporting line. Each investment counts once per stone per Measure.

| Relic | Rarity | Feat |
|---|---|---|
| The Brass Hinge | Common | Score two Linked Mills. |
| The Millwright’s Axle | Uncommon | Score Linked Mills through two different junctions in a single Measure. |
| Ariadne’s Spool | Legendary | Have four connected mills standing at once. |
| The Camera Obscura | Uncommon | Score two Reflections. |
| The Promissory Note | Uncommon | Invest in the same Malachite in two different Measures. |
| The Green Lion | Rare | Raise a Malachite to at least 80 base value by investing. |
| Eurydice’s Farewell | Rare | Score two direct mills through Phantom ghosts. |
| Croesus’ Stater | Rare | Score Gold with at least $20 in your purse at the start of the action. |
| The Still Point | Rare | Score a formation of at least five distinct stones including an Eternal. |

In the development server, open `?showcase=lion` in either edition to try the nine prepared Measures.

## How it works

- **Profile.** `ninefold-profile` holds deeds, finds, Degree marks and Workshop rooms, with a version number. Two copies merge by keeping the better of each. Whatever the file holds that this version does not know, it keeps, so an older copy of the game can save after a newer one.
- **Once each.** Before anything is counted as new, the file is read again. Another tab, the other edition or a page the browser brought back may have earned it already. A write that fails is made good by the next, which takes along everything the first had to say, and it is tried again whenever an Attempt ends or begins. An Attempt continued in two tabs is entered in the Shopkeeper's record once, as it ended first, and has one share of finds. `src/copies.ts` does the same for the Great Mysteries' own files.
- **Older saves.** `ninefold-degrees-v1` and `ninefold-workshops` are still read and no longer written. Earlier wins and rooms are credited with their deeds. The first time a file without finds is read, each Attempt in the Shopkeeper's record is credited with three, the easiest first. Neither is announced.
- **Pool.** `GameState.pool` holds the wares open when the Attempt began. It is saved with the Attempt, and a retry uses it again. Workshop offers, gift relics, Omen rewards and the starting relic all draw from it. A game without a pool deals from everything. Each new group of relics has a separate draw. If none of them wins a Workshop slot, the original draw stands. An Attempt saved before natures were locked has none listed, and is dealt them all.
- **Seeds.** The same seed deals differently from different pools. A seed shared between two players matches only if they have opened the same things.

Four relics (Della Porta's Treasury, Huygens's Iceland Spar, Multiplication and The Master Engraver) are off under the standard balance. They have feats like the rest, so finding one changes nothing until that preset does.

## The announcement

Each unlock is announced once. Each find and each deed gets a medal in the Shopkeeper's reveal (`src/finale.ts`), alongside rooms, ledger pages, mastery marks and Degrees. A loss that opened something shows its medals between the film and the record. A room the Shopkeeper has already spoken of gets no medal. Finds, deeds and rooms wait in the profile's `unseen` list until their medals are laid out, so if the game is closed during the film, or an Attempt is given up, they are shown when the next Attempt begins. The ledger page, mastery mark and Degree are kept as well, but have their medals only at the end of the Attempt that earned them.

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

That was before the feats were raised a little (most of them by 10 to 30%, and the first in most rows left alone). With the same bots and seeds before and after:

| Bot | Seeds from | Found in the first 30 Attempts, before | After |
|---|---|---|---|
| Newcomer | 1 | 48 | 36 |
| Newcomer | 5001 | 46 | 49 |

Later Attempts find less: over about 135, the newcomer reached 86 to 88 before and 74 to 76 after.

A player who does not improve stops finding things at about 100 of the 162, or fewer now. The rest ask for a real build, and eight of them for wins at Degrees II to IX.

### The Degrees

The same strong bot, 33 seeds at each Degree, everything open. It wins too rarely to judge the Ninth, so read how far it gets.

| Degree | Measures kept, average | Past III | Past VI |
|---|---|---|---|
| Ordinary | 3.4 | 60% | 9% |
| IX | 3.2 | 48% | 9% |
| XIII | 3.4 | 69% | 6% |
| XVIII | 2.3 | 27% | 0% |
