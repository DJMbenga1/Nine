# Ninefold — style reference

This is the house style for everything the player sees, reads and hears. Use it when adding content, including the Omens and Afflictions. The art bible at `/bible.html` shows the same rules drawn live from `src/art`.

**Whimsy without cynicism. Mystery without pretension. Humor without sarcasm.**

## The world in brief

Ninefold is an ancient practice of arranging peculiar stones into geometrical forms. Its practitioners have pursued three broad interests: the hidden order of the natural world, the properties and transformation of matter, and communion with what lies beyond ordinary perception. Its origins are unknown and there is no agreed method. The player is a new practitioner; what they learn about the rules is what the practitioner learns about Ninefold.

A powerful combination is a discovery, never a cheat or an exploit. Mechanics are phenomena that practitioners are still trying to understand.

Ninefold has a history of its own, told as a secret thread through real esoteric history. It is said to have begun with the Magi of ancient Persia and passed from school to school: Ostanes and Pythagoras, the alchemists and Hermeticists of Egypt, Baghdad's House of Wisdom, the cloisters and Ramon Llull, the magi of Renaissance Florence, John Dee, the Rosicrucians, the Theosophical Society, the Golden Dawn, Aleister Crowley and Gurdjieff, and at last to you. The Shopkeeper, the youngest of the Magi, has sold the tools of the practice to every one of them. The board does not want to be read: the Omens and Afflictions are its defenses, and each comes in through something the practitioner wants. Real facts are stated truly; Ninefold's own part is told as what "the schools say", and no real person is given words they did not say or write. The Codex's Lineage page tells the history plainly, and objects, the Shopkeeper and the Omen notes carry the rest, a piece at a time; the deeper a thing is, the more it may say. `docs/lore.md` is the canon every line keeps to, with the tiers of what each kind of text may say. There are no kingdoms, villains or chosen ones. `src/lore.ts` holds the opening text, the lineage, the board's resistance, the three traditions and all flavor text.

## The language of the table

One word for each thing, and one meaning for each word. The player should always know exactly what a rule does, where a stone is, and where money comes from and goes. `src/terms.ts` is the vocabulary: the Codex prints it as its Terms page, and `tests/language.test.ts` reads every rule in the game against it.

Player-facing words only. Code names stay as they are (`round`, `run`, `shop`, `den`, `trader`, `instrument`, `intrinsic`, `collection`).

| Concept | Say | Never say |
|---|---|---|
| The game and the practice | Ninefold | |
| The player | the practitioner | |
| A run | an Attempt (New Attempt) | run |
| A round | a Measure (Measure III) | round |
| Reaching a Measure's target | complete the Measure | keep, clear, win, pass |
| Running out of actions short of the target | the Measure fails | |
| Where stones wait to be drawn | the bag | |
| Every stone the practitioner owns | your stones, the stones you own | collection |
| Stones drawn and not yet played | your hand | |
| Stones discarded this Measure | the discard pile | set aside |
| An Ember that has scored and left | burnt out | spent, ashes |
| Money | the purse; amounts as $3 | money held, dollars |
| Money coming in | earn $3 | gain, receive, recover, refund, get, pay you |
| Money going out | a price, paid from your purse | |
| An action coming in | gain an action | refund, grant, give back, return |
| One placement, move or discard | an action | turn |
| Putting a stone from the hand on a point | place | play, set down |
| Shifting a stone already on the board | move (a slide, glide, swap, jump or crossing) | |
| Three points in a row | a line | |
| The cut between two neighboring points | a groove | connection |
| Three stones of one color on a line | a mill | |
| Making a mill that was not there before | form a mill | complete a line, complete a mill |
| A mill on the board now | a standing mill | completed mill |
| A mill the action itself formed | a direct mill | |
| A stone's own worth | base value; +5 base value | permanent value, stored value |
| What one stone adds to its mill | the stone's points | contribution |
| A stone counted again in the same mill | scores again | activates, retriggers |
| Red, blue, green | the ordinary colors | |
| Counts as any color | wild | |
| What a stone is (Gold, Pearl, Ember...) | its nature; the nature's ability | innate type, innate ability, intrinsic |
| A stone whose nature is Stone | a plain Stone | |
| A mark cut into a stone | an inscription; uninscribed | enhancement, Ordinary |
| A mark cut into a point | an engraving; the stone on this point | occupying stone |
| A point's mark for one Measure | an Auspice (used up once it acts) | spent |
| Boss encounter / final boss | an Omen (Lesser, Greater) / the Final Omen | |
| Board obstacle | an Affliction | |
| Closed point / cut groove / unlockable barrier | Sealed Point / Severance / Seal (Crimson Seal, Royal Seal) | |
| A disabled relic or ability | inactive during the Omen ("Inactive during The Hollow."), never broken, lost or destroyed | suppressed, silenced, disabled |
| Gaining a relic | when you gain this relic | on arrival |
| The relics' place | the rack beside the board | kept beside your board |
| The instrument chosen with the board | the device | instrument |
| The shop | the Workshop | shop |
| The shop's owner | the Shopkeeper | |
| The shop's one-job tray | Services | |
| Stone enhancement / point enhancement | Inscription / Engraving | |
| Formation upgrade / proficiency | Study / Mastery | |
| Formation reference | the Formation Ledger | |
| Knowledge and help | the Codex | |
| Endless mode | Beyond the Ninth | endless |

**Words a rule never uses.** *Held, hold, holds, kept, keep, keeps*: they say that something is somewhere without saying where. Name the place (in your bag, in your hand, on the board, in your purse) or the effect (it lasts for the Attempt, it stays on the point, nothing is lost). The same goes for flavor and the Shopkeeper, where a plainer verb is nearly always better.

**Shapes of a rule.** Rules follow a few fixed shapes, so that two relics that do similar things read alike:
- A flat bonus: "Each direct mill gains +30 points."
- A multiplier: "A direct mill scores ×2 when..."; one stone: "...triples its own points."
- Growth: "...gains +5 base value." Base value always lasts for the Attempt, so a rule does not say "permanently" of it. A bonus that grows for the rest of the Attempt says so: "adds +2 to every later direct mill, for the rest of the Attempt."
- Money: "Earn $2 when..." Actions: "Gain 1 action when..."; at the start: "Begin each Measure with 1 extra action."
- Timing words are exact: "each Measure", "once a Measure", "this Measure", "for the rest of the Attempt", "when you complete a Measure", "when you gain this relic".
- Counts in rules are numerals (+2, 3 actions, $4); the Codex's prose may spell small counts out.

Keep the plain words: stone, mill, color (red, blue, green, prismatic), score, target, actions, hand, bag, resonance, base value, multiplier, rarity, relic, device, board, point. Capitalise Attempt, Measure, Workshop, Shopkeeper, Codex, Omen and the Formation Ledger. Never call the board a dial, a machine or a calculating instrument. Spelling is American throughout what the player reads: color, neighbor, center, gray, practiced.

## Writing

- Sincere. Characters believe in their world and the game is never embarrassed by its premise.
- Plain sentences are welcome. Not every line needs a twist. People may simply say hello, thank you, I don't know, well done.
- No sarcasm, smugness, irony, forced punchlines, fourth-wall jokes, slang, memes, or lines written to be screenshotted.
- Humor comes from character, appearance and circumstance, never from mocking the player.
- Range: wonder, curiosity, excitement, affection, bewilderment, uncertainty, reverence, loneliness, eccentricity, the occasional true eeriness. Let an eerie moment stay eerie.
- Mechanics and flavor stay apart. Rules are stated in plain text in the readable face. Flavor is one or two sentences in italic below a rule, never implies an effect, and is never needed to understand the rules.
- Not everything needs a story.

### The Shopkeeper

Warm, sincere enthusiasm, and now and then a peculiar, distracted, sometimes disquieting eccentricity. Never smug, cynical, sarcastic or condescending; never comments on the player's money or wits. His lines live in `src/shopkeeper.ts`, sorted by occasion, and are drawn with a cosmetic random source that never touches the game's seed.

## Palette

Nine inks, plus one held back. Every surface is one ink or one laid thinly over another; there are no gradients, glows or glass.

| Ink | Hex | Role (reference) |
|---|---|---|
| lacquer | `#17120d` | soot: outlines, cut lines, the case's trim |
| umber | `#3b2a1d` | dark walnut: wood, leather |
| bone | `#e8dbbd` | parchment: pages, the board's face |
| vellum | `#c9b48a` | old paper, text that steps back |
| brass | `#b38a3e` | aged brass: bezels, rivets, instruments |
| gilt | `#ecd08a` | candlelight on brass, what matters now |
| oxblood | `#8e2c22` | red stones, warm accents |
| lapis | `#24466f` | blue stones, cool accents |
| verdigris | `#2f6b57` | green stones, felt, glassware |
| ash | `#74677f` | the tenth ink: only the unaccountable (Beyond the Ninth, Omens) |

The three stone colors are also told apart by shape: red is round, blue a chamfered square, green a hexagon, prismatic a rounded triangle with three-way enamel. Never let color be the only clue.

**The enamels.** The six devices are made things, polished brass, new enamel and cut stones, and they are drawn in a brighter set beside the nine: `ENAMEL` in `src/art/palette.ts` (a lamp-lit gold and its highlight, a burnt brass rim, the astrolabe's night blue and sky, ruby, sapphire and jade, and garnet and forest fired dark). The study is drawn to stand beside them: its title, its plates, and the gold, leather, glass and jewels of its room use the same set. The table, the Workshop, the pages and every rule keep to the nine inks.

## Line, illustration and material

- Every line comes from the seeded rough geometry in `src/art/rough.ts`: lines bow, circles wander, hatching is uneven. The same seed draws the same wobble, so repeated objects differ a little but never flicker.
- Shading is crosshatching. Shadows are hard printed offsets, never blurred.
- Line weight: outlines at about 1–1.5 units in a 64-unit drawing; hatching at 0.3–0.5; engraved cuts as a dark cut with a bright lip.
- Materials: dark wood, lacquer, tarnished brass, enamel, parchment, felt, wax, glass. Surfaces are painted texture tiles (`src/art/textures.ts`), never CSS gradients.
- Imperfection belongs to the artwork, never to the rules. Points, grooves, links, severances and hit areas stay exact. Cosmetic cracks never cross a groove or look like a Severance.
- The Shopkeeper is the reference: irregular proportions, large eyes, a theatrical silhouette, crosshatched clothes, muted colors, candlelight. Bring other things toward him; never redraw him toward realism.

## Type

| Token | Face | Use |
|---|---|---|
| `--display` | IM Fell English SC | titles, menus, manuscript headings, banners |
| `--text` | EB Garamond | rules, mechanical descriptions, tooltips, the Codex |
| `--label` | IM Fell English SC | engraved labels on the table and tags |
| `--figure` | Bodoni Moda | numbers the board counts: score, target, purse |
| `--flavor` | IM Fell English, italic | flavor and historical notes, one sentence or two |
| `--hand` | Caveat | the Shopkeeper's speech, price tags, margin notes, receipts |
| `--ornate` | Grenze Gotisch | the Shopkeeper's lettering, in the Workshop only: the names of his wares and of what lies ahead |

Handwriting never carries a rule longer than a short label. Large numbers are always Bodoni at a readable size. In the Workshop his hand is his alone: everything else there, the trays and the Ledger laid over it included, is his gothic for the names of what he sells and of what lies ahead, the Fell for headings and small labels, Garamond for rules and Bodoni for every figure, prices first. The gothic never sets a numeral: a Measure's number stays in the Fell, where II cannot be read as U.

## Interface treatments

The interface is made of objects on a table: an engraved score gauge, brass pegs for actions, a coin stack for the purse, a pouch for the bag, medallions for relics, a notebook for the Formation Ledger, a disc of nine engraved marks for the Measures, a manuscript for the Codex. Nothing floats in a generic card. Function always wins: score, target, actions and the current Measure are readable at a glance.

The study, behind the main menu, is the practitioner's room at night, drawn in the devices' idiom (`src/art/study.ts`): a papered wall over a walnut wainscot, a shelf of gold-tooled books, a jar of stones, an hourglass and an armillary sphere, an arched window onto stars over the roofs, three of them in a line, and on the table the old board on a tooled leather blotter, the Codex open by its inkwell, the device chosen last, the candle, a stack of coins and the bag with stones spilled from it. Every object throws a printed shadow away from the candle, and the corners fall into lacquer. The title hangs on two chains: a lacquer plaque stepped at its crown like the case's crest, NINEFOLD in the devices' gold, and three enamel plates, New Attempt in night blue with a sapphire, the Codex in oxblood with a ruby, Settings in verdigris with a jade. A plate under the hand or the focus lights its jewel; with neither, New Attempt's is lit. The room answers the hand, quietly, each thing with its own sound (`src/study-toys.ts`): a press on the window sends a star falling past it, now and then three; a breath on the candle bends the flame away from the side it came from and dims the light, and three quick ones nearly put it out, with a curl of smoke before it catches again; the stones on the old board can be dragged, or tapped and then their point tapped, to any free point, and three of a color in a line light their groove and stand in rings of gold as a mill, on a rising triad; NINEFOLD lights letter by letter, a note up the scale for each, the rays on the plaque after it, and goes out at once at a second press; the books rise from their row and drop back, rock, shed dust, one works the armillary above and the leaning one stands up; the hourglass turns over, the armillary spins down, the jar of stones rattles. None of it touches a run, and what is moved is kept while the game is open. Reduced motion keeps every answer and its sound, without the motion.

The case is walnut with lacquer only as its trim, and a fitted box: on wide windows each flank holds three recessed compartments with plain umber floors that line up across the board (the Measure beside the hand, the purse and the bag beside the relics, the instrument beside the keys). The candle's light falls across the rails and the lid in engraved shade, drawing in as the candle burns down and further under an Omen, whose sign is burnt into the lid. Cast shadows are hatched away from the flame; the book, the inkwell and the note lie over the case's edges; each relic hangs from a brass hook. In the Workshop the lamplight is posterised: the room is laid over with three flat layers of dark that open about each flame, never a gradient.

The record of a Measure just completed is a sheet of graph paper laid a little askew over the board it was played on, with the board dimmed beneath it: the Measure's name in his hand, the score against the target in Bodoni, the figures behind it under small capitals, and what went to the purse written like a receipt. It is a record, never a verdict: no grades, no stars. Folded, it is a bone slip across the foot of the frame, so the board can be studied as it was left. From the Workshop a small key, Return to the board, goes back down to it, and the way back up is the usual passage. It comes with a short fade and nothing else.

The preparation is one walnut cabinet that stands whole in the window: a single line, "Preparation: Pick a board and a device.", two felt drawers of six slots each (the picture and the name, nothing more), and under each drawer one plain line for what is chosen or pointed at: a board's points and lines, a device's rule in the readable face. Flavor and history belong to the Codex, not to the choice.

The closing record of an Attempt is a landscape sheet that fits one screen: the title and why it ended, the board and device, four headline figures in Bodoni between two rules (Measure reached, total score, best action, Omens overcome), a single ledger line of the smaller counts, the notable things side by side (the longest crescendo, the most valuable stone, the Omen or Affliction it ended under), the relics as small medallions, and the keys in a row.

In the Workshop the Shopkeeper stands at his counter on the left and his stand takes the rest of the room. The room behind him is his laboratory: a bookcase to the ceiling, every shelf full and its gaps taken by jars, a stuffed crocodile on cords over his head and his two oil lamps either side of him; to his left a bench with the still on its furnace, a retort, a mortar and an open book, to his right a cabinet of labelled drawers with a globe and an armillary sphere on top. It lies under the posterised dark, lit only about its flames, so the stand still leads. Like the study, the laboratory answers the hand, each thing with its own small sound (`src/lab-toys.ts`): a book is drawn up and let back, rocks in its row or sheds its dust; a jar slops, a flask or the retort bubbles, the eye in its jar looks about; the bell jar is lifted and set down, a pot of powder puffs; the skull's teeth chatter; the crocodile, the lamps, the herbs and the notes swing on their cords, chains and pins; the hourglass turns over and stays turned; the clock's hands run round and strike once; the mandrake jumps in its pot with a very small scream; the idol's eyes light, the orb clouds gold, the crystals ring; the globe, the armillary and the astrolabe spin down; a drawer comes out and goes home; the still bubbles and steams, the candle bends from a breath and three quick ones nearly put it out; a page of the open book turns over; the bat opens its wings. The first thing of his you take up in a visit he always remarks on, if he is not already talking, and now and then after that ("His name is Ptolemy. Don't set him swinging; he sulks."); never more than four times a visit. None of it touches the Attempt, and reduced motion keeps each sound without the motion. Along the top runs one bar of what you carry, plain keys outlined in brass: the bag (a stone set aside to open the next Measure in hand rides in it, ringed in gilt and marked "in hand"), the relics, the studies, and the cull with its fee; at the bar's far end, small and apart, "← Return to the board". Across the head of the stand the next Measure is always named: its number, its target in Bodoni, and behind an oxblood rule, in a word, what is recorded for it (an Omen's sign and name, or the Afflictions' marks and names). Its key folds out the rules in full on a parchment leaf over the wares, with the board drawn small beside them and the key to inspect it; an Omen recorded further ahead is named there, or on the strip itself before an ordinary Measure. Under it the stand's four wares stand in a row, alike, each mounted the way an obsessive dealer mounts what he sells: the thing itself drawn large and pinned out on velvet in its rarity's ink (black velvet for what has no rarity), in a thin walnut frame, over a label of toned card, darker than the table's bone, with a printed rule inside its edge. The label carries his catalogue number (the same for the same thing every time, and never shared on one stand), its name in his gothic, its kind with its rarity on a tab of the same ink as the velvet, and its price in Bodoni. Each kind of ware keeps its own shape and metal, so it is known before its name is read: a stone sits on a cushion; a relic is a round gilt medallion; an inscription is a punch die of blackened steel seen end-on; a service is a tag of pale wood on a string; an engraving is a square brass stencil; a study is a page torn from the Ledger, its blue spine still down one edge, and its card shows what it changes instead of a rarity: the bonus from and to, or the breakthrough's multiplier, large. Nothing on a card is turned askew and nothing on it moves. The card picked out is ringed in gilt, and the panel beneath, a larger card of the same stock in the same walnut, tells it in full: its kind, rarity and where it goes, its name, its rule, the faces of your relics whose words name it, and the one gilt key that buys it or begins the choice that must come first ("Buy $7", "Choose a stone $3"), with the purse as it will be after ("Purse $53 → $46"), or why it cannot be had. The pick holds while the bag, the relics or the studies are open over the stand; a fresh stand picks its first ware that can be bought. Number keys pick a ware, the arrows step along them, B buys the one picked out, and a Shift-click buys a ware at once. A ware sold keeps its place, faded and marked Sold, until the stand is restocked. Relics an Omen has earned are set apart in a small column beside the panel, never among the four. Across the foot of the room is his counter, the one walnut thing in it and the same on every visit: your purse under him (his arm comes for it), and at the far end the restock key with its fee and the gilt key that starts the next Measure, naming it (Start Measure IV). The Workshop's moments are its purchases: a fresh stand set out card by card, its rarest ware turning once as it appears; a restock, the cards taken off while he bends to the shelves behind and says something sincere about it ("I had nearly forgotten these."), never why; and a sale, his arm taking the coins, the ware falling away, a slip by the purse saying what it was, and its card stamped Sold. Between them the stand is still. Reduced motion simply fills it.

The laboratory is the first of five rooms (`src/themes.ts`, drawn in `src/art/workshops.ts`, laid out in `src/workshops.css`). The others are earned once, in any Attempt, and chosen in Settings, where a room not yet earned is shown closed with what earns it; he says so, in place of his greeting, on the visit after. Each is the Workshop set out in its own way, not the laboratory in another dress. On a wide window a room is one picture 1440 by 900, scaled whole to fit above the joist (`fitStage` sets `--zk`, `--zx` and `--zy`), and the stand is taken apart and set into it: the wares where the room keeps its wares, the next Measure where the room reads the future, the ware picked out on whatever the room writes on, the keys where the room's hand would reach for them. What every room keeps, whatever its picture: the next Measure and its target in sight, the purse, one key to restock and one to leave, each always in the same place within its room; a rarity keeps its ink; his hand is only for what he says; ash is never used in a room. A key may say it in the room's words, but its name to a screen reader stays the laboratory's. **The Orrery** (a Lesser Omen overcome): a night sky between pillars; the wares are planets on the three rings of his great orrery, velvet in their rarity's ink in brass rings, each with a lacquer tag (gilt when picked out); the sun at the middle reads the next Measure in Roman figures and swings a brass arm to the planet picked out; the Measure's card is a pinned ephemeris, the panel a star chart, the purse and keys on the rail below. **The Mechanical Magus** (a Greater Omen): a striped tent with bulbs; the cabinet under its marquee, he in the booth between curtains, below him four walnut booths numbered in Roman figures, each a glass porthole with its price on a dial and a push-button, the one picked out in lapis; the purse on three drums; a lever at the left to pull for the Measure and a crank at the right to turn for fresh stock; the Measure on an enamel sign and the panel printed out on a ticket. **The Séance** (the Final Omen): a parlour between drapes; the stand is a talking board, sun and Yes, moon and No, the alphabet arched across it and the figures below; the wares are four stations on the board and the planchette slides to the one picked out, tilting as it goes; the Measure is written at the board's heart ("It is coming") and Good bye is the key to leave; he is in an oval portrait at the right, faded to sepia, and the panel is a mourning card. **The Grimoire** (a Measure kept Beyond the Ninth): his catalogue open in oxblood leather; the left leaf lists the wares as entries ("Of Curiosities, and what they cost"), each with its picture in a gilt square, a dotted leader and its price, a manicule at the one picked out; the right leaf illuminates that ware in a lapis folio with vines, gives its entry with a drop capital, and keeps the Measure to come at its foot; the tools are tabs at the head of the book, and he peers in at the top of the right leaf. On a narrow window each room falls back to the laboratory's stand dressed in its colours, the board, book, enamel and chart worn by the stand itself, and on a phone the leaving key takes the till's second row. Each room's small lives (stars that twinkle, a sun that turns, bulbs that chase, a ghost, a lever at rest) are still under reduced motion like everything else.

## Stones

A stone is read in three layers: the body (shape and enamel) tells its color; the ivory inlay at the center tells its nature (an ingot for Gold, a layered pearl for the Pearl, a flame within cracks for Ember, a mirrored shape for Mirror, a coronet for Crown, a dark recess for Void, interlocking rings for Eternal, a crescent for Moonstone, a dark disk in its corona for the Eclipse; a plain Stone leaves the center for its inscriptions); the bezel tells its rarity (plain brass, beads, a milled edge, gilt with a sunburst). Inscriptions are cut in gold, struck into the bezel as hallmarks on any stone with a nature. Nature and color are independent: a blue Pearl is plainly blue and plainly a Pearl. A stone shows at most four inscription marks; with more, three are drawn and the fourth place carries a count ("+3"), so a stone never looks as if it has fewer than it does. Inspection lists every one. A stone whose nature or inscriptions an Omen makes inactive still shows every mark, grayed and unlit, never removed.

## Relics

Each relic has its own drawing on a brass medallion, in the shared sigil grammar: dots for stones, straight lines for mills, rays and arcs for sound, steps for growth, coins for the purse; red, blue and green only where the relic is about color. A drawing must read at 23 pixels, the smallest the rack hangs it. The rim tells the rarity as a stone's bezel does: plain brass (common), gilt beads (uncommon), a milled edge with a bone jewel (rare), gilt with a sunburst (legendary). The rack never hides a relic: it hangs them closer as the count rises, and the case, opened from the rack's name, lays out every one with its rarity, its rule and whether it is in effect.

## Boards and instruments

Each board is its own object with the exact geometry of its rules: the Classic plain and worn, the Weaver threaded, the Nexus with a collar at its center, the Labyrinth layered and small-hearted, the Ascetic bare, the Fractured cracked at its margins with true Severances drawn only where the rules break a line.

Each instrument has a recognizable silhouette in brass, glass or wood, one small idle motion ticked rather than smooth, and a larger one when its ability fires.

## Motion

- Small and occasional: blinking, swaying, a candle flickering, a needle settling, a cog clicking. Never constant pulsing or bouncing interface.
- Looping ambient motion uses stepped timing and moves whole layers (transform or opacity), so it costs the compositor and nothing else. A loop that eases redraws its corner of the screen on every frame, and the screen is redrawn as one rectangle around everything that changed, so one smooth loop at the crest and another on the board redraw nearly the whole table. Loops that stagger across several elements (rays, letters) are offset by whole steps, so they change on the same beat. Even a stepped loop has its element restyled every frame, so once a crescendo reaches three notes the table's own loops hold still until the action has played out, and the crescendo's effects carry the motion. Nothing sweeps across the board's glass. The storey out of view pauses.
- Nothing large slides across the screen. Between the table and the Workshop the room darkens to lacquer and the light comes back; the Shopkeeper steps up to the counter without a bounce. Effects of a long crescendo (rings, the gilt flash) stay inside the board's frame.
- Escalation follows the player's real engine: the more the board stirs, the more the table moves and sings.
- The prelude, the Shopkeeper's short film as the game opens, is a recording made from `src/art` (`scripts/prelude/`), so it costs the page nothing to play. Any press or key skips it; reduced motion goes straight to the study.
- Reduced motion stills everything, the score counter included. Three tempos (Measured, Brisk, Immediate) shorten every fixed wait, and an action already playing out can be hurried to its end with every result kept. Input never waits on decoration.

## Scoring presentation

A scoring action is played out from its resolved result and nothing else: the beats add up to the exact score, so the counter never jumps and nothing is counted twice. Each kind of reward looks like itself. Points rise in Bodoni gilt; multipliers lean in italic with an oxblood edge; permanent growth is a bone tag pinned to the stone ("base 15 → 20"), never a rising number; money drops as coins into the purse; an extra action is written in verdigris; a study in lapis. Silenced abilities score nothing and say so in ash. Long runs of the same thing are gathered ("6 plays") rather than shown one by one, and the oldest figures give way before the board is buried. The Crescendo is music only and is never shown as a multiplier. How much an action is celebrated follows one reading of the action itself (`src/intensity.ts`), from a quiet tick to the whole apparatus answering, and never the build's strain: fast when ordinary, deliberate when important, spectacular when earned. Ordinary actions do not shake the board. A great action is staged, never piled up: one line at a time on a clear board, with its total held long enough to read. The action that keeps or loses a Measure is held a moment, its lines lit, before the record covers it.
- Cosmetic randomness (dialogue, idle behaviour, the Workshop's small strangenesses) uses `Math.random`, never the game's seeded generator.

## Sound

Peaceful, intimate, harmonically interesting. Scoring plucks nylon-like strings up a pentatonic ladder; long chains become cascades, not noise. Tactile sounds: stone on wood, stone sliding in a groove, cloth and cord, paper, a coin on the counter, a small bell, a turning mechanism, the treads of a stair. Every press answers with the sound of the thing pressed, quietly; nothing beeps, and a refusal is a dull knock of wood, never a buzzer. Hovering is silent. The Shopkeeper is not voiced.

Music belongs to a place, not to an event: the study, the table, a Measure under an Omen, the Workshop and a lost Attempt each have one piece, and it sits under the effects, never over them. A piece must bear hearing for a long time: a loop of a minute or two with no seam, no audible restart, no figure that nags, nothing in it pitched outside its mode, and its loudness kept within a narrow range. Moving between places, one piece dies away, a moment of silence follows, and the next comes in: two pieces never sound together, and nothing stops dead. A piece may rest between passes. The music answers the game only slowly, and only through layers written for it (the table's drums follow how tense the Measure is); it never jumps with a single action, beyond drawing back a little while one is reckoned. The table's music is minimal and meditative, light drums under a handpan, and stays in the strings' pentatonic and below their register so that scoring always sounds over it; an Omen's is the same, darker. The Workshop is a room rather than a piece: candles, the creak of the shop, and the market only as a few distant notes; the study's is quiet; the lament is brief and lets the defeat be heard first.

## Atmosphere through an Attempt

Early Measures are warm. From the third the table is a little more watchful. Before the Ninth the Workshop grows quieter and the Shopkeeper tender. Beyond the Ninth the tenth ink starts to appear at the edges. Never horror, never jumpscares, never at the cost of legibility.

Things wear as they are used (`src/art/wear.ts`). Each completed Measure adds a little, seeded by the Attempt, and nothing is ever taken away: worn arcs just outside the points, the gilt rubbed from the grooves' edges as they cut deeper, a tally scratched into the brass, verdigris from the third Measure; in the Workshop the laboratory crowds: after each visit two of the gaps left in its shelves are filled with books or a jar among them, something more is set out along a shelf's edge, a pile of books goes on the floor or a bundle of herbs is hung to dry, a note is tied to a shelf, dust settles, webs are spun, and his lamps burn a little lower. All of it is umber, vellum and verdigris laid thinly, and it never covers a point or a line. Beyond the Ninth nothing more wears: marks in ash appear instead, a thumbprint, a smear, half a sign, a handprint over the Workshop's shelves, and the tally and the notes go on in ash.

## Omens and Afflictions

Omens are unexplained phenomena, not monsters, and the Afflictions are their smaller marks. Each Omen has a sign copied as if from a manuscript (`src/art/omens.ts`), drawn in ash over lacquer with a little hatching and small stars; before it is revealed its socket on the Measure disc holds only a dashed question. Afflictions are drawn in ash on top of the board and never cut into it, so a Severance (two bars across an interrupted groove) never looks like the Fractured board's own old crack.

- The four color Afflictions are the exception to ash: they are glass and lacquer, because they are about color. Stained Glass is a leaded collar in oxblood, lapis or verdigris; a Color Lock is a small padlock with a dashed ring; Discord is a lozenge of two crescents on the groove; Alternation is a three-part dial whose pointer clicks round after every action (still under reduced motion). Every color is carried by a shape as well as a hue (red a circle, blue a chamfered square, green a hexagon), so no rule depends on telling colors apart. A point that refuses the selected stone is dimmed, and its note says why in the hand face ("Color Lock: blue or wild only").
- The rule is always written plainly, in the text face. The observation of an earlier practitioner sits apart, in italic, and never states a rule. The mystery is why, never what.
- In an Attempt the rule speaks only of what is in play: its own instrument ("The Reckoner adds half of what it knows…"), the relics, inscriptions, engravings and natures it owns, the formations it has studied. Where an Omen has nothing of yours to touch, say so ("Every relic is inactive. You have none at present."). The Codex and this bible keep the plain rule for every Attempt.
- Say what is silenced and that it remains: "Inactive during The Hollow.", "Intrinsic ability suppressed by The Black Sun.", "Effective mastery: Level 1 during The False Geometry." Nothing is lost, broken or destroyed.
- Under an Omen the candle burns a little lower, the corners darken and a faint copy of the sign lies on the table. No jumpscares, no flashing, nothing that hides the board.
- The Shopkeeper recognizes the markings and is sincerely curious about them, never ominous and never sarcastic. Before the Final Omen he is tender; after an Omen is overcome he is delighted.
