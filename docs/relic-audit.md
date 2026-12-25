# Relic audit after formation scoring changed

All 216 relics have at least one test that detected the loss of a relic effect. In a separate copy of the game, I ran each linked test with its usual setup, filtered one relic out of the game engine's relic lookups, then restored it. Each test passed, failed an assertion with that relic absent, and passed again. Some tests cover several relics. I disabled them one at a time.

I also checked one placement or slide for each of the 23,220 distinct pairs, rotating through ten setups across all nine formations. The preview matched the committed score and the receipt summed to the exact total in every case. This checks consistency. It can't establish that both relics triggered on that board or that every combination of conditions works.

## Scoring fixes

- **The Furnace** now splits a supporting Ember's base between the partners on the line that supplied it. Each copy of The Furnace pays once per Ember even when Eternal repeats it.
- **The Grand Design** now counts all distinct formations awarded together. With Simple Mill and Spectrum already seen, completing Reflection and Spectrum together pays +120 on each line. Two arms of a Double Mill add only one kind.

## Test index

The links point to the tests used for this audit. Run the ordinary suite with `npm test`. To repeat the 23,411 scoring checks and 2,964 stacked slides across six boards, run `npx vite-node scripts/check-interactions.ts`.

| Relic | Test that detected its absence |
| --- | --- |
| The Abutments | [The Abutments pay once for a pair of separate groups, before the Bridge is made](../tests/ninefold.test.ts#L1198) |
| The Accompanist | [matches the preview and grants The Accompanist once](../tests/synergy.test.ts#L1056) |
| Accord | [uses the shared stone’s original score for both arms without paying it twice](../tests/accord.test.ts#L87) |
| Agrippa's Blue Hour | [restores opening actions only once and stacks with Blue Moon](../tests/color-builds.test.ts#L274) |
| Alchemist's Eye | [scores brotherhood, communion, traveler, and alchemist on their own terms](../tests/scoring.test.ts#L279) |
| The Anchorite's Cell | [grants The Anchorite's Cell, like Onyx, to a mill that shares no point with another completed mill](../tests/synergy.test.ts#L149) |
| The Appraiser | [marks the Appraiser's relic, and the stand names it, not the Omen](../tests/audit-text-a.test.ts#L69) |
| The Apprentice | [a first Simple Mill grows The Apprentice and The Historian, and the reckoning says so without counting it](../tests/audit-forecast-b.test.ts#L156) |
| The Architect | [The Architect: ×4 when all three points are engraved, ×2 with two, nothing with one](../tests/relics-coverage.test.ts#L278) |
| The Ashen Coin | [The Ashen Coin doubles the first mill of the Measure through an afflicted point](../tests/relics-180.test.ts#L136) |
| Ashes to Ashes | [credits a cull once and shares every point without losing the remainder](../tests/century.test.ts#L187) |
| The Bargain | [makes the first workshop service free and turns spent money into later actions](../tests/synergy.test.ts#L956) |
| The Beggar's Bowl | [The Beggar's Bowl: +55 while the purse holds $3 or less](../tests/relics-coverage.test.ts#L253) |
| Bellows | [Bellows still counts an Ember that scored and burned, when Unstable spares it](../tests/audit-growth.test.ts#L44) |
| The Black Key | [The Black Key lifts one Affliction, for no action, and never an Omen's marks](../tests/relics-180.test.ts#L301) |
| The Black Testament | [returns the same Unstable stone next Measure with growth, nature and all cuts](../tests/stone-and-resonance.test.ts#L121) |
| Bloodline | [identifies the stone Bloodline grew in hand before drawing](../tests/scoring-receipts.test.ts#L133) |
| Blue Moon | [counts only direct mills for color payouts](../tests/century.test.ts#L82) |
| Bookends | [Bookends: +90 when the two ends share a nature and the middle has another](../tests/relics-coverage.test.ts#L92) |
| Borrowed Time | [Borrowed Time: odd Measures begin with 4 extra actions, even Measures with 2 fewer](../tests/relics-coverage.test.ts#L379) |
| The Bottomless Drawer | [credits a cull once and shares every point without losing the remainder](../tests/century.test.ts#L187) |
| The Brimming Cup | [The Brimming Cup pays $1 for each 25% past the target, up to $4](../tests/relics-180.test.ts#L125) |
| The Broken Circle | [The Broken Circle pays half a mill's last score when a slide first breaks it](../tests/relics-180.test.ts#L239) |
| Brotherhood | [scores brotherhood, communion, traveler, and alchemist on their own terms](../tests/scoring.test.ts#L279) |
| The Butcher | [credits a cull once and shares every point without losing the remainder](../tests/century.test.ts#L187) |
| Cardano's Dice | [rolls Cardano's Dice's ×3 about one time in three, the same way every time](../tests/relics-150.test.ts#L30) |
| The Cartographer | [The Cartographer gives an action for a mill on uncharted ends, twice a Measure](../tests/relics-180.test.ts#L199) |
| The Censer | [stores each discard at its original value plus 60 and pays only the first direct mill before multipliers](../tests/color-builds.test.ts#L67) |
| Chalk | [removes only the Chalk that scored, keeping the other drawing for its own mill](../tests/audit-stacks.test.ts#L152) |
| The Changeling | [The Changeling: an Exchange scores ×3, and nothing else does](../tests/ninefold.test.ts#L983) |
| The Chisel | [pays for an engraving on an awake point](../tests/audit-dormant.test.ts#L54) |
| The Chromatic Funeral | [adds +15% a color after every multiplier, rounded down, and before Omen penalties](../tests/discard.test.ts#L450) |
| The Chrysopoeia | [lets a Mirror copy the following stone when nothing precedes it, refuse another Mirror, and borrow inscriptions in the Hall](../tests/synergy.test.ts#L311) |
| The Chymical Wedding | [The Chymical Wedding shares a line's inscriptions among three different natures](../tests/relics-180.test.ts#L500) |
| The Cipher Manuscript | [The Cipher Manuscript shows three stones and lets them be reordered once, drawing nothing](../tests/relics-180.test.ts#L212) |
| The Circlet | [lists The Circlet draw with the stones, outside permanent growth](../tests/scoring-receipts.test.ts#L59) |
| The Collector | [lets the Purist, the Collector, and the Merchant satisfy their own rules](../tests/synergy.test.ts#L1246) |
| The Collector's Eye | [stacks additional inscriptions with Echo without recursively triggering them](../tests/relic-reworks.test.ts#L102) |
| The Colorless Crown | [quadruples two wilds and doubles one, and triples a natural prism and an alternating scoring action](../tests/synergy.test.ts#L812) |
| The Common Man | [gives one additional free restock and counts plain stones on the next deal](../tests/century.test.ts#L199) |
| Communion | [compares inscription types for Communion and keeps copy counts for scoring](../tests/audit-stacks.test.ts#L226) |
| The Compass | [tracks the drawn stone through hand changes and only pays for its first placement](../tests/compass.test.ts#L68) |
| Compass Needle | [Compass Needle selects one actual stone and preserves the order of the others](../tests/relic-reworks.test.ts#L58) |
| The Compasses | [applies The Compasses at 30 per Simple mastery level and excludes Doubles](../tests/synergy.test.ts#L86) |
| The Conjunction | [plays the shared stone three times total, including a simultaneous Double](../tests/opposition.test.ts#L28) |
| The Copper Alembic | [The Copper Alembic saves an inscription from a culled stone](../tests/relics-180.test.ts#L184) |
| The Copper Nail | [The Copper Nail drives +10 into a stone that scores in its second line of the Measure](../tests/relics-180.test.ts#L108) |
| The Corner Stall | [The Corner Stall pays for a side of a ring, not for a crooked line bent round its corner](../tests/audit-scoring.test.ts#L45) |
| The Corpus Hermeticum | [doubles the mastery bonus at every level and leaves resonance retention alone](../tests/synergy.test.ts#L180) |
| Counterweight | [checks Single Cut per supporting stone and Counterweight once per direct mill](../tests/formation-stones.test.ts#L303) |
| The Courier | [The Courier: $1 for each direct mill formed by a move, none for a placement](../tests/relics-coverage.test.ts#L319) |
| Crimson Harvest | [grows Amber once on a double and rewards each line independently for both growth relics](../tests/stone-growth.test.ts#L67) |
| The Crooked Rule | [The Crooked Rule: a crooked mill is never part of a Double Mill and earns no practice](../tests/relics-180.test.ts#L586) |
| Crowley's Wager | [Crowley's Wager: with an empty purse, the first scoring action of each Measure scores ×2 and pays $5](../tests/relics-coverage.test.ts#L291) |
| Crown of Rings | [Crown of Rings acts only when it changes a Perfect Ring's award](../tests/audit-scoring.test.ts#L71) |
| Crownless Fortune | [adds up to a threshold, and from it doubles instead when that is more: Crownless Fortune, The Hoarder, Monochrome and The Meeting Stone](../tests/synergy.test.ts#L709) |
| The Curator | [the Curator’s tray offers the two stones only with the relic, and only while it has two](../tests/discard.test.ts#L706) |
| Dee's Black Mirror | [doubles the borrowed base per Dee before adding inscriptions, without affecting the lender](../tests/audit-mirror.test.ts#L61) |
| Della Porta's Treasury | [copies repeats and permanent bonuses without triggering either legendary again](../tests/duplication.test.ts#L137) |
| The Delphic Tripod | [The Delphic Tripod triples direct mills only while a matching pair stands](../tests/ninefold.test.ts#L1008) |
| The Dichroscope | [matches exactly the pairs a half turn exchanges on every board, including files and diagonals](../tests/ninefold.test.ts#L746) |
| The Empty Seat | [The Empty Seat forms a mill from two matching ends around an open point](../tests/relics-180.test.ts#L465) |
| Empty Sleeve | [Empty Sleeve: +90 when no stone left in the hand has the mill's color](../tests/relics-coverage.test.ts#L159) |
| Empty Throne | [gives simultaneous mills the same architect bonus and withholds empty throne past five stones](../tests/scoring.test.ts#L441) |
| The Enneagram | [snapshots money, collection, and hand before the action pays out](../tests/synergy.test.ts#L670) |
| Equilibrium | [multiplies the entire action once after Tripod and a Reflection breakthrough](../tests/ninefold.test.ts#L950) |
| The Faithful Obol | [pays $1 for every $5 held, up to its cap](../tests/depth.test.ts#L373) |
| Faust's Contract | [carries a free cull into the next deal exactly once](../tests/relics-150.test.ts#L63) |
| The Ferryman | [spends a crossing only on a move that requires it](../tests/audit-stacks.test.ts#L79) |
| The First Ember | [stacks mill multipliers and lets opening move triple the first mill](../tests/scoring.test.ts#L240) |
| The First Figure | [counts a shared stone once, and grants the first Double Mill one extra practice](../tests/ledger-relics.test.ts#L82) |
| Flamel's Hourglass | [uses charges independently and refreshes at the next Measure](../tests/duplication.test.ts#L99) |
| Fool's Gold | [tracks discard earnings, growth and the interest remainder](../tests/century.test.ts#L102) |
| Foundling | [returns the original once while Foundling grows the draw and The Censer banks the original base plus 60](../tests/wheels-tithe-pelican.test.ts#L29) |
| The Funeral Urn | [banks one real loss, waits through quiet play, pays only the first direct line and stays empty](../tests/stone-and-resonance.test.ts#L92) |
| The Furnace | [splits a supporting Ember between its original partners once despite Eternal and resonance](../tests/formation-stones.test.ts#L272) |
| Glass House | [Glass House stays whole when an action forms a mill only again](../tests/audit-serpent-events.test.ts#L49) |
| The Golden Bough | [counts both new green lines for each Orchard payout and pays again without inflating the count](../tests/color-builds.test.ts#L390) |
| The Grand Census | [pays stacked Census and Temple Step bonuses only to the stones around a ghost](../tests/audit-spectral.test.ts#L270) |
| The Grand Design | [counts Reflection and Spectrum on both lines, without counting a previously seen kind twice](../tests/formation-stones.test.ts#L319) |
| The Great Work | [The Great Work turns a neighbor to the mill's color; what that forms scores, once](../tests/relics-180.test.ts#L665) |
| The Green Ledger | [counts both new green lines for each Orchard payout and pays again without inflating the count](../tests/color-builds.test.ts#L390) |
| Hall of Mirrors | [uses the inscriptions a Mirror borrowed from Hall of Mirrors](../tests/returning-note.test.ts#L70) |
| Haunted Ground | [teaches the swap partner and expires a ghost after three further actions](../tests/century.test.ts#L128) |
| The Hermit | [The Hermit counts a reflecting glass point as empty, and a ghost's point as taken](../tests/audit-spectral.test.ts#L122) |
| The Historian | [a first Simple Mill grows The Apprentice and The Historian, and the reckoning says so without counting it](../tests/audit-forecast-b.test.ts#L156) |
| The Hoarder | [adds up to a threshold, and from it doubles instead when that is more: Crownless Fortune, The Hoarder, Monochrome and The Meeting Stone](../tests/synergy.test.ts#L709) |
| Huygens's Iceland Spar | [copies repeats and permanent bonuses without triggering either legendary again](../tests/duplication.test.ts#L137) |
| Indigo Wax | [Scarlet, Indigo and Jade Wax: +60 for each stone of the next color left in the hand](../tests/relics-coverage.test.ts#L203) |
| The Inheritance | [adds Whetstone and The Inheritance alike, as buyStock does](../tests/audit-shop.test.ts#L94) |
| The Inkwell | [grows the replacement by five for good](../tests/discard.test.ts#L365) |
| The Invisible Thread | [The Invisible Thread carries resonance between same-colored mills that share no stone](../tests/relics-180.test.ts#L428) |
| Jade Wax | [Scarlet, Indigo and Jade Wax: +60 for each stone of the next color left in the hand](../tests/relics-coverage.test.ts#L203) |
| The Kaleidoscope | [keeps the Measure alive when the last action completes the three colors](../tests/discard.test.ts#L223) |
| The Keystone | [raises Bridge mastery for The Keystone and keeps the practice already earned](../tests/mastery.test.ts#L711) |
| King's Decree | [recognizes a neighboring mill without requiring the Crown to stand in both](../tests/century.test.ts#L167) |
| Kircher's Trumpet | [applies a seal after retention and lets mastery, Rosenkreutz's Lamp, and Kircher's Trumpet stack](../tests/resonance.test.ts#L168) |
| The Lapidary | [inherits value for a new stone and not for a copy, and the lapidary pays for a purchased cut](../tests/synergy.test.ts#L1001) |
| Last Rites | [counts the extra opening actions after declining a final Whirlpool pull triggers Last Rites](../tests/playlog.test.ts#L43) |
| The Last Word | [spends The Last Word only when an Eternal can repeat a neighbor](../tests/audit-stacks.test.ts#L88) |
| The Letter Opener | [deals two extra opening stones even with Satchel, then draws only at normal capacity](../tests/relic-reworks.test.ts#L47) |
| The Limner's Brush | [ends when the stone is discarded, and when the Measure ends](../tests/discard.test.ts#L319) |
| The Living Board | [The Living Board keeps one standing mill on the board into the next Measure](../tests/relics-180.test.ts#L445) |
| Llull's Wheels | [leaves a ghost on its point and advances its clock exactly once](../tests/wheels-tithe-pelican.test.ts#L171) |
| The Lodestone | [The Lodestone trades a hand stone for a board stone, scored as a placement](../tests/relics-180.test.ts#L348) |
| The Long Road | [keeps The Long Road and Mesmer's Harmonica apart and lets The Monochord triple a legal pulse](../tests/synergy.test.ts#L522) |
| Low Tide | [Low Tide: +65 while exactly one other mill is standing](../tests/relics-coverage.test.ts#L236) |
| The Magi's Cabinet | [queues the free relics from the Cabinet and Smuggler after the transaction](../tests/nature-choice.test.ts#L77) |
| The Mahatma Letters | [grants a rare relic before the third Workshop](../tests/relics-150.test.ts#L84) |
| Maier's Red King | [crowns only the first red mill, even if two score together](../tests/color-builds.test.ts#L138) |
| The Mason's Mark | [grows Amber once on a double and rewards each line independently for both growth relics](../tests/stone-growth.test.ts#L67) |
| The Master Engraver | [cuts additional copies for one price and applies Lapidary per purchase](../tests/duplication.test.ts#L112) |
| The Meeting Stone | [adds up to a threshold, and from it doubles instead when that is more: Crownless Fortune, The Hoarder, Monochrome and The Meeting Stone](../tests/synergy.test.ts#L709) |
| The Memory Glass | [The Memory Glass grows after a Reflection and carries its bonus to later direct mills](../tests/ninefold.test.ts#L1219) |
| The Menagerie | [lets Brotherhood, Communion, and The Menagerie fire together](../tests/synergy.test.ts#L248) |
| Mesmer's Harmonica | [keeps The Long Road and Mesmer's Harmonica apart and lets The Monochord triple a legal pulse](../tests/synergy.test.ts#L522) |
| The Midnight Oil | [The Midnight Oil does not burn for an event, only for one of the last actions](../tests/audit-legal-offers.test.ts#L262) |
| The Mint | [pays $2 for each distinct ordinary color per Measure with The Mint](../tests/synergy.test.ts#L782) |
| The Miser | [gives one additional free restock and counts plain stones on the next deal](../tests/century.test.ts#L199) |
| Moneylender's Stone | [gives the weakest eligible Stone a nature once, keeping its cuts and identity](../tests/stone-and-resonance.test.ts#L27) |
| The Monochord | [lets The Monochord triple a Linked Mill's pulse, and lights it only when that pulse lands](../tests/synergy.test.ts#L554) |
| Monochrome | [adds up to a threshold, and from it doubles instead when that is more: Crownless Fortune, The Hoarder, Monochrome and The Meeting Stone](../tests/synergy.test.ts#L709) |
| The Morning Token | [The Morning Token carries unused actions once, capped at two even on a replay](../tests/relics-coverage.test.ts#L396) |
| Mortar | [Mortar: +20 for each stone next to the middle point, the two ends included](../tests/relics-coverage.test.ts#L225) |
| Multiplication | [cuts additional copies for one price and applies Lapidary per purchase](../tests/duplication.test.ts#L112) |
| The Natal Chart | [pays The Natal Chart for distinct prior lines, before adding the current line](../tests/accord.test.ts#L151) |
| Newton's Guinea | [multiplies green mills for every whole $5, without affecting the other colors](../tests/color-builds.test.ts#L414) |
| The Ninth Bell | [multiplies a direct mill ×4 for The Ninth Bell only on the Measure's last action](../tests/synergy.test.ts#L122) |
| The Ninth Notch | [uses each stone’s first direct score, with the Notch, before mill multipliers](../tests/ledger-relics.test.ts#L31) |
| The Offering | [carries a free cull into the next deal exactly once](../tests/relics-150.test.ts#L63) |
| The Opposition | [replays the standing mill, including abilities, without another completion or a second activation under The Closed Eye](../tests/opposition.test.ts#L101) |
| Ouroboros | [classifies both lines of a double mill as double, and still lets Ouroboros see a reform](../tests/formation.test.ts#L50) |
| Outer Watch | [previews the seeded wager alongside position, income and growth effects](../tests/relics-150.test.ts#L21) |
| The Painted Span | [adds 30 retention for each different ordinary color among completed mills, for The Painted Span](../tests/synergy.test.ts#L581) |
| The Painter | [only paints and improves the first replacement](../tests/relics-150.test.ts#L54) |
| The Patient Purse | [forecasts permanent growth from discard income at the Patient Purse threshold](../tests/scoring-receipts.test.ts#L143) |
| The Pawnbroker | [pays $2 for an inscribed stone and $1 for a plain one](../tests/discard.test.ts#L152) |
| The Pelican | [returns the original once while Foundling grows the draw and The Censer banks the original base plus 60](../tests/wheels-tithe-pelican.test.ts#L29) |
| The Pendulum | [quadruples two wilds and doubles one, and triples a natural prism and an alternating scoring action](../tests/synergy.test.ts#L812) |
| The Penumbra | [preserves both partners and their values once, then resumes normal absorption](../tests/stone-and-resonance.test.ts#L58) |
| Philosopher's Stone | [requires a different ordinary color on the same reformed line](../tests/opposition.test.ts#L85) |
| The Phoenix | [counts the history, so stones the Phoenix returned still count](../tests/discard.test.ts#L247) |
| The Piece of Eight | [makes the first workshop service free and turns spent money into later actions](../tests/synergy.test.ts#L956) |
| The Pilgrim | [still pays +6 for each new line when held from the start](../tests/audit-relic-misc.test.ts#L87) |
| Pocket Watch | [Pocket Watch: one extra action at the start of a Measure while the purse holds $5 or less](../tests/relics-coverage.test.ts#L370) |
| The Procession | [The Procession slides two stones together and reads the lines once both have moved](../tests/relics-180.test.ts#L380) |
| The Prodigy | [multiplies one stone by every individual factor and then by every mill factor](../tests/synergy.test.ts#L833) |
| The Rainbow | [needs three unused lines for each Spectrum, even when the original trio still stands](../tests/ninefold.test.ts#L589) |
| The Ransom | [credits a cull once and shares every point without losing the remainder](../tests/century.test.ts#L187) |
| The Reed Basket | [makes the first discard of a Measure free, and only the first](../tests/discard.test.ts#L123) |
| The Rekindling | [shares only a spent Ember and respects The Rekindling](../tests/century.test.ts#L159) |
| The Resonant Wire | [adds 15 retention points per Wire when two mills stand](../tests/stone-and-resonance.test.ts#L269) |
| The Retort | [The Retort takes a stone back to the hand, for no action, once a Measure](../tests/relics-180.test.ts#L251) |
| The Returned Tithe | [records only the price of the bought stone, excluding restocks and culls](../tests/audit-clarify.test.ts#L43) |
| The Returning Note | [The Returning Note uses the Mirror’s own base under The Black Sun (K63)](../tests/audit-mirror.test.ts#L126) |
| Rosenkreutz's Lamp | [applies a seal after retention and lets mastery, Rosenkreutz's Lamp, and Kircher's Trumpet stack](../tests/resonance.test.ts#L168) |
| The Rubedo | [triples only innate Pearl growth to +30 in both Simple Mills and Restorations and adds lineage only for a real Gold stone](../tests/synergy.test.ts#L340) |
| The Sacrificial Altar | [The Sacrificial Altar gives up a stone of a standing mill's color to score that mill again](../tests/relics-180.test.ts#L401) |
| The Satchel | [previews anchored draws and refills both Satchels after temporary slots are spent](../tests/audit-stacks.test.ts#L168) |
| Scarlet Wax | [Scarlet, Indigo and Jade Wax: +60 for each stone of the next color left in the hand](../tests/relics-coverage.test.ts#L203) |
| The Scavenger | [a discard grows The Scavenger, and its beats carry it](../tests/audit-forecast-b.test.ts#L196) |
| The Scraped Leaf | [The Scraped Leaf multiplies a line by the colors it remembers](../tests/relics-180.test.ts#L365) |
| The Second Draft | [triples a restored mill only when a participating stone changed](../tests/synergy.test.ts#L200) |
| The Second Serpent | [pays aftershock twice more for the farthest recipient and ignores a pulse that fades to nothing](../tests/resonance.test.ts#L193) |
| The Second Sun | [The Second Sun wakes an Auspice once more, through a different line](../tests/relics-180.test.ts#L282) |
| Secret Passage | [uses a free passage before spending a crossing, while respecting binding](../tests/century.test.ts#L114) |
| The Self-Cutting Burin | [The Self-Cutting Burin copies an engraving across the mill that holds it, once a Measure](../tests/relics-180.test.ts#L337) |
| Shopkeeper's Favor | [gives one additional free restock and counts plain stones on the next deal](../tests/century.test.ts#L199) |
| Shopkeeper’s Ledger | [uses each stone’s first direct score, with the Notch, before mill multipliers](../tests/ledger-relics.test.ts#L31) |
| The Silver Diptych | [points the Diptych back to the older line only while Reflection can score](../tests/relic-links.test.ts#L68) |
| The Silver Purse | [The Silver Purse sells an action for $3, then $6, and no more](../tests/relics-180.test.ts#L225) |
| The Single Cut | [checks Single Cut per supporting stone and Counterweight once per direct mill](../tests/formation-stones.test.ts#L303) |
| Sleight of Hand | [pays Sleight on a Trickster placement without needing a swap](../tests/century.test.ts#L222) |
| The Smaragdine Tablet | [The Smaragdine Tablet turns every stone about the center and scores each standing line once](../tests/relics-180.test.ts#L523) |
| The Spindle | [The Spindle: +80 for a mill that crosses all three rings](../tests/relics-coverage.test.ts#L117) |
| Spirit Lantern | [still pays +80 for a Phantom's ghost](../tests/audit-mills.test.ts#L236) |
| The Split Pearl | [lets a Mirror borrow value and a Pearl share growth off the board](../tests/century.test.ts#L146) |
| The Stage Door | [The Stage Door answers the first move that forms a mill, though the Serpent keeps it from scoring](../tests/audit-serpent-events.test.ts#L72) |
| Steady Hand | [Steady Hand: +90 for a placement when the previous scoring action was a placement](../tests/relics-coverage.test.ts#L127) |
| Sundial | [Sundial pays the first mill again every three actions, including a discard](../tests/relics-coverage.test.ts#L262) |
| The Survivor | [awards permanent growth once for crossing the target on the final action](../tests/century.test.ts#L94) |
| Sympathetic Cut | [lets the Purist, the Collector, and the Merchant satisfy their own rules](../tests/synergy.test.ts#L1246) |
| The Tallow Candle | [The Tallow Candle gives back the first quiet placement on an Auspice](../tests/relics-180.test.ts#L96) |
| The Temple Step | [pays stacked Census and Temple Step bonuses only to the stones around a ghost](../tests/audit-spectral.test.ts#L270) |
| The Three Accounts | [The Three Accounts triples the direct mills of the third color](../tests/relics-180.test.ts#L319) |
| Three Pockets | [Three Pockets resolves each choice, including last-action refunds, before ending the Measure](../tests/relic-reworks.test.ts#L143) |
| The Three Principles | [replaces Restoration with Spectrum when a returning mill supplies the missing color](../tests/ninefold.test.ts#L561) |
| Threefold Pact | [raises the four direct masteries for Threefold Pact after Spectrum, practice kept](../tests/mastery.test.ts#L726) |
| Timekeeper | [Timekeeper: each direct mill with an Eternal adds +25 to every later direct mill](../tests/relics-coverage.test.ts#L468) |
| The Tinker's Filings | [The Tinker's Filings: $2 for discarding an inscribed stone, none for a plain one](../tests/relics-coverage.test.ts#L355) |
| Tollbook | [Tollbook: $2 when a scoring action uses an Auspice, once however many it uses](../tests/relics-coverage.test.ts#L340) |
| Trinity | [accepts a Trinity of three ordinary colors, scores it ×3, and keeps it out of Spectrum and The Mint](../tests/synergy.test.ts#L759) |
| The Turnstile | [The Turnstile returns two actions per copy only on the first Exchange of a Measure](../tests/ninefold.test.ts#L1188) |
| Twin Crown | [limits Double Mill relics to the remaining arm when Reflection claims the other](../tests/formation-stones.test.ts#L64) |
| The Twin Roads | [The Twin Roads repeats the shared stone once in each half of a Double Mill](../tests/relics-coverage.test.ts#L104) |
| The Unadorned | [uses the effective formation mastery for The Unadorned and only for uninscribed stones](../tests/accord.test.ts#L140) |
| The Unclosed Door | [The Unclosed Door keeps the Measure open past its target](../tests/relics-180.test.ts#L417) |
| The Understudy | [teaches swaps without replacing a stone’s nature and forgets them next Measure](../tests/relic-reworks.test.ts#L122) |
| The Undertaker | [adds +25 to each direct mill for every stone in the discard pile](../tests/discard.test.ts#L427) |
| The Undertome | [The Undertome: culling a stone with a nature gives that nature to a plain Stone in the bag](../tests/relics-coverage.test.ts#L429) |
| The Undertow | [banks one free slide per line, even on the last action, without charging the clock or paying twice](../tests/color-builds.test.ts#L255) |
| The Unfinished Work | [The Unfinished Work pays when the next action forms a different mill only again](../tests/audit-serpent-events.test.ts#L86) |
| The Unplayed | [The Unplayed counts a stone of the line's color still in hand, as a placement does](../tests/audit-altar.test.ts#L63) |
| The Unremarkable | [pays The Unremarkable and The Unadorned on ordinary stones, enhanced or not](../tests/synergy.test.ts#L281) |
| The Unwound Watch | [counts the Watch refund once in a Three Pockets forecast, including stacked copies](../tests/relic-reworks.test.ts#L159) |
| The Vault | [banks Vault growth for each full $10 before Measure rewards](../tests/century.test.ts#L24) |
| The Vaulting Pole | [allows a second jump normally but only one under The Closed Eye](../tests/relic-reworks.test.ts#L113) |
| The Veil of Isis | [never spends a grant on a stone of the Veil’s color, one just drawn included](../tests/audit-wilds.test.ts#L66) |
| The Wanderer's Staff | [lets The Wanderer's Staff slide a stone straight along a line over empty points](../tests/depth.test.ts#L315) |
| The Wandering Sigil | [The Wandering Sigil moves one engraving to a bare point, once a visit](../tests/relics-180.test.ts#L269) |
| The Well’s Due | [pays for each receiving line once, caps the Measure at three and respects silence](../tests/ledger-relics.test.ts#L94) |
| Whetstone | [adds Whetstone and The Inheritance alike, as buyStock does](../tests/audit-shop.test.ts#L94) |
| The Wild Court | [quadruples two wilds and doubles one, and triples a natural prism and an alternating scoring action](../tests/synergy.test.ts#L812) |
| The Winged Sandals | [doubles every direct mill of a Double and stacks copies, without doubling a replay](../tests/winged-sandals.test.ts#L72) |
| The Worn Sandal | [The Worn Sandal lends +80 to a stone for each quiet slide, spent on its next mill](../tests/relics-180.test.ts#L148) |
| Yardstick | [Yardstick sums remaining bases independently of mastery](../tests/audit-scoring.test.ts#L58) |
