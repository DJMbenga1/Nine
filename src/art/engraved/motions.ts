import type { Color, EngravingId, FormationId, IntrinsicId, RelicId, ServiceId, StoneType, StudyKind } from '../../game/types';

export type MotionId = `relic:${RelicId}` | `stock:${IntrinsicId}` | `stone:${StoneType}`
  | `engraving:${EngravingId}` | `service:${ServiceId}` | `mastery:${FormationId}`;

// A pose describes the print relative to its resting place, in a 64-unit square.
// Foreshorten a turning face while keeping the engraved strokes legible.
function pose(x = 0, y = 0, roll = 0, width = 1, height = 1, light = 1) {
  return { x, y, roll, width, height, light };
}
type Pose = ReturnType<typeof pose>;
const turn = (degrees: number, roll = 0, y = 0) =>
  pose(0, y, roll, Math.cos(degrees * Math.PI / 180), 1, 1 + degrees / 230);
const rise = (height: number, roll = 0, x = 0) => pose(x, -height, roll);
const rock = (roll: number) => pose(0, 0, roll);
const glow = (percent: number, height = 0) => pose(0, -height, 0, 1, 1, percent / 100);
const squeeze = (percent: number, roll = 0) => pose(0, 1, roll, 1 + percent / 180, 1 - percent / 100);
const reach = (percent: number, roll = 0) => pose(0, -percent / 5, roll, 1 - percent / 200, 1 + percent / 100);
const rest = pose();
function move(ms: number, ...beats: Pose[]) {
  return { ms, beats: [rest, ...beats, rest] };
}

// The order follows the illustrated drawers in art/relics. Keep the beats
// explicit: two objects of the same metal can have entirely different weight.
export const motions = {
  'relic:the-reservoir': move(820, squeeze(7), rise(3), rock(-3), glow(112)),
  'relic:the-polymath': move(740, rock(-9), turn(38), rock(8), glow(121)),
  'relic:the-wake': move(810, rise(2, -5, -3), rise(4, 6, 3), rock(-2)),
  'relic:the-reversal': move(690, turn(42), turn(61), turn(55), rock(-6)),
  'relic:the-doppelganger': move(960, turn(58), turn(64), glow(140, 3), turn(36)),
  'relic:the-pyre': move(750, reach(12), glow(136, 4), rock(4), glow(118)),
  'relic:amber-resin': move(890, rise(3, -4), glow(135, 3), squeeze(6)),
  // Fire and light
  'relic:opening-move': move(480, pose(-4, 1, -9), pose(4, -2, 7, 1, 1, 1.6), rock(-2)),
  'relic:perpetuity': move(1110, rock(16), rock(-9), rock(5), rock(-2)),
  'relic:spirit-lantern': move(940, rise(4, -11), glow(146, 5), rise(2, 7), rock(-3)),
  'relic:second-life': move(830, squeeze(7), glow(78), reach(12), glow(138, 3)),
  'relic:the-phoenix': move(910, squeeze(10), rise(5, -8), pose(1, -7, 5, 1.09, 1, 1.4), rise(3, -3)),
  'relic:night-shift': move(730, rise(2, 6), rock(-19), rock(-16), rock(3)),
  'relic:the-tallow-candle': move(820, glow(82), reach(7, -4), glow(144), rock(3), glow(116)),
  'relic:furnace': move(950, glow(85), glow(129), glow(110), glow(151)),
  'relic:bellows': move(760, reach(9, -3), squeeze(16, 4), reach(6), squeeze(9, 2)),
  'relic:the-second-sun': move(940, rise(3, -5, -3), glow(156, 5), rise(3, 6, 3), rock(-2)),
  'relic:ashes-to-ashes': move(870, rise(6, 9, -2), pose(3, -4, -7, .89, 1, .87), rise(1, 4, -2)),

  // Time and measure
  'relic:hourglass': move(1020, rise(4, -12), rise(5, 87), rise(4, 178), rise(3, 87), rock(-3)),
  'relic:the-pendulum': move(920, rock(-3), rock(2), rock(-1)),
  'relic:pocket-watch': move(650, turn(39, -7, -2), rock(5), turn(18, -2)),
  'relic:sundial': move(840, pose(-2, 0, -9, 1, .86, .86), glow(126), pose(2, 0, 8, 1, .92)),
  'relic:timekeeper': move(600, rise(1, -2), rock(3), rest, rock(2)),
  'relic:borrowed-time': move(520, rock(-8), rock(9), rock(-7), rock(6), rock(-4), rock(3)),
  'relic:yardstick': move(620, pose(-5, 0, -3), pose(5, 0, -3), pose(3, 0, 2)),
  'relic:counterweight': move(540, rise(5), pose(0, 2), rise(1), pose(0, .6)),
  'relic:needle': move(780, rock(14), rock(-11), rock(6), rock(-3), rock(1)),
  'relic:first-principles': move(710, turn(35, 5), pose(0, -2, -4, 1.1), turn(19, 2)),
  'relic:the-lodestone': move(640, pose(-2, 0, -4), pose(5, -1, 6), pose(4, 0, 3), pose(-1)),
  'relic:the-crooked-rule': move(590, rock(-13), pose(2, 0, 8, .94), rock(-4)),

  // Sound and rotation
  'relic:amplifier': move(630, turn(22, 6), pose(-3, -2, -9, 1.09, 1.04), rock(4)),
  'relic:aftershock': move(740, turn(26), glow(134), turn(16), glow(118), turn(9)),
  'relic:the-ninth-bell': move(960, rock(-17), rock(14), rock(-9), rock(6), rock(-3)),
  'relic:harmonic-crown': move(570, pose(0, -2, 3), pose(0, 1, -3), rise(1, 2), rock(-1)),
  'relic:the-returning-note': move(920, turn(46, -8), rise(3, 6), turn(29, -5), rise(1, 3)),
  'relic:the-accompanist': move(680, rock(-7), rise(2, 4), rock(-5), rise(2, 5), rock(-2)),
  'relic:ouroboros': move(720, rock(-18), turn(33, 9), rock(4)),
  'relic:ouroboric-echo': move(890, rock(23), turn(40, -16), rock(12), turn(17, -5)),
  'relic:spindle': move(800, turn(56, 8, -4), rise(2, -5), turn(44, 4), rock(-2)),
  'relic:the-invisible-thread': move(750, pose(4, -2, 17), pose(4, -2, 24), pose(-3, 0, -11)),
  'relic:revolving-door': move(900, turn(64, -3), glow(126), turn(58, 4), rest, turn(27)),
  'relic:the-kaleidoscope': move(840, turn(33, 14), glow(132, 2), turn(31, -12), glow(116)),

  // Books and writing
  'relic:the-rosetta-stone': move(820, rise(2, -4), turn(32, -7), turn(27, -4), pose(0, 1)),
  'relic:the-second-draft': move(630, pose(-4, -3, -6), pose(4, -3, 3), pose(-3, -1, -2)),
  'relic:the-open-book': move(710, rise(3, -2), rise(2, 3), squeeze(3)),
  'relic:the-palimpsest': move(850, glow(71), pose(-2, 0, 2, .94), glow(144), pose(1)),
  'relic:undertome': move(750, rise(3, 6), turn(41, 4), pose(0, 2, -2), rock(1)),
  'relic:historian': move(680, rise(2, -3, -2), rise(3, 4, 2), rise(1, -2), pose(0, 1)),
  'relic:the-inkwell': move(780, rock(9), rock(-5), glow(122), rock(2)),
  'relic:tollbook': move(550, turn(38, 7), rock(-5), turn(22, 3), rock(-1)),
  'relic:emerald-ledger': move(760, squeeze(5), rise(5, 4), squeeze(3), rise(2, -2)),
  'relic:smuggler': move(680, rise(4, -9, 3), turn(37, 6), pose(-2, 0, -3)),
  'relic:the-last-word': move(730, pose(-5, -2, -12), pose(-2, 2, 4), pose(2, -1, -4), pose(5, 1, 6), rise(3, 9)),
  'relic:the-chromatic-testament': move(860, rock(-8), turn(27), rock(8), glow(133), rock(-2)),

  // Money
  'relic:merchants-coin': move(720, turn(61, 10, -3), turn(45, -7), turn(32, 4), turn(18, -2), rock(1)),
  'relic:the-dividend': move(670, rock(45), turn(51, 23), rock(-12), turn(19, 5)),
  'relic:the-mint': move(470, rise(6, 2), pose(0, 2, 0, 1, 1, 1.32), rise(2)),
  'relic:fools-gold': move(640, turn(32, -9), glow(153), turn(27, 6), glow(84)),
  'relic:compound-interest': move(800, squeeze(6), reach(7), squeeze(9), reach(10)),
  'relic:the-silver-purse': move(790, rise(4, 12), turn(28, -8), rock(5), rock(-2)),
  'relic:the-ashen-coin': move(640, turn(53, -14, -4), turn(30, 8), rock(-5), turn(15, 2)),
  'relic:penny-pincher': move(670, rock(-12), rise(1, 8, 3), rock(-6), rock(3)),
  'relic:tax-rebate': move(680, turn(28, -3), rise(5, 9, -3), pose(2, 0, -4)),
  'relic:the-pawnbroker': move(930, rock(10), rock(-12), rock(7), rock(-5), rock(2)),
  'relic:miser': move(490, squeeze(8, -2), turn(30, 4), squeeze(4)),
  'relic:ransom': move(730, turn(55, 11), rise(4, -12), turn(42, -4), rock(3)),

  // Counter curios
  'relic:shopkeepers-favor': move(760, rise(3, -13), turn(52, 16, -2), rock(11), rock(-4)),
  'relic:corner-shop': move(590, rise(2, -4), pose(0, 1, 3), rock(-2)),
  'relic:the-bargain': move(900, rock(-16), turn(32, 12), rock(-7), turn(18, 4)),
  'relic:crownless-fortune': move(660, rise(4, 5), squeeze(13, -4), reach(5), squeeze(3)),
  'relic:small-fortune': move(750, rock(20), rock(40), glow(131), rock(-4)),
  'relic:the-grand-census': move(890, pose(-3, -4, -6), pose(1, 2, 3), rock(-2), glow(126), rock(1)),
  'relic:the-hoarder': move(850, rock(-4), rock(6), rock(-7), rock(4), rock(-1)),
  'relic:the-collector': move(770, turn(31, -1), glow(126), turn(23, 2), pose(0, 1)),
  'relic:the-curator': move(680, turn(49, 5), rise(3, -5), turn(23, -2)),
  'relic:appraiser': move(690, pose(3, -2, 6, 1, .88), glow(137, 3), rock(-4)),
  'relic:three-pockets': move(780, rise(2, -7, -2), squeeze(4), rise(3, 7, 2), rock(-3)),
  'relic:satchel': move(810, rise(5, -9), rise(2, 7), squeeze(7, 3), rock(-3)),
  'relic:rain-check': move(620, turn(58, 13, -3), glow(128), turn(33, -8)),

  // Seals, locks and doors
  'relic:scarlet-seal': move(600, turn(28, 8, -2), pose(0, 1, -5), glow(121)),
  'relic:indigo-seal': move(740, rock(-13), pose(3, 1, 7), squeeze(4, 3), rock(-2)),
  'relic:jade-seal': move(580, rise(5, -5), pose(0, 2), rise(1, 4), glow(113)),
  'relic:the-wax-seal': move(590, pose(-4, 2, -6), pose(5, -3, 10), rock(5)),
  'relic:the-black-key': move(700, pose(3, 0, 2), turn(61, -14), turn(52, -10), pose(-2)),
  'relic:secret-passage': move(840, turn(46, -6), rise(3, 5), turn(37, -4), rise(1, 2)),
  'relic:the-unclosed-door': move(930, turn(58, 2), rest, turn(41, -2), rest, turn(19)),
  'relic:vault': move(600, pose(-2), pose(2), pose(-1), glow(125)),
  'relic:event-horizon': move(870, pose(0, -4, 0, 1, .8), glow(72, 3), reach(7), pose(0, 1)),
  'relic:cabinet': move(840, turn(36, 3), glow(132, 2), turn(32, -3), glow(109)),
  'relic:the-turnstile': move(630, rock(-5), rock(43), rock(97), rock(90)),
  'relic:the-abutments': move(690, rise(3, -4, -2), squeeze(5), rise(4, 4, 2), glow(110)),
  'relic:the-compass': move(940, rock(-46), rock(26), rock(-14), rock(6), glow(127)),
  'relic:the-dichroscope': move(840, turn(31, -6), glow(142, 2), turn(-36, 5), glow(116), rock(-3)),
  'relic:the-silver-diptych': move(920, turn(62, 2), glow(139, 2), turn(-24, -3), rock(2), glow(117)),
  'relic:the-memory-glass': move(810, turn(32, -5), glow(142, 3), turn(-28, 5), glow(114)),
  'stone:lapis': move(580, rock(-14), glow(120, 4), rock(14), rise(2)),
  'relic:the-keystone': move(540, rise(4), pose(0, 1, -3), rock(2)),
  'relic:courier': move(850, squeeze(5), rise(4, -9, -4), turn(30, 6, -6), rise(3, 9, 3)),

  // Alchemy
  'relic:gilded-lineage': move(640, turn(23, -5), glow(148), pose(0, 1, 2)),
  'relic:redoubled': move(750, turn(38, 9), glow(127), turn(51, -10), glow(151)),
  'relic:the-copper-crucible': move(780, rock(5), rock(-11), glow(122), rock(3)),
  'relic:the-retort': move(810, rise(3, -5), rock(17), rock(14), rock(-5)),
  'relic:the-alchemical-marriage': move(890, pose(-3, -1, -4), pose(3, -1, 4), glow(135, 2), squeeze(3)),
  'relic:the-great-transmutation': move(970, turn(28, -7), turn(39, 8), reach(10), glow(157, 4)),
  'relic:the-inverted-world': move(860, turn(52, 4), pose(0, -2, 0, 1, .6, 1.4), turn(38, -3)),
  'relic:the-overflowing-chalice': move(920, rise(3, -4), rock(13), rock(7), rock(-8), rock(3)),
  'relic:communion': move(610, turn(32, 6), pose(0, -2, -4, 1.12), rock(2)),
  'relic:alchemists-eye': move(830, pose(-4, 0, -9), pose(4, -1, 9), pose(0, 0, 0, 1, .68), glow(138)),
  'relic:the-unfinished-work': move(690, turn(18, -4), turn(27, -6), rock(2), glow(112)),
  'relic:scrap-metal': move(930, rock(12), rock(-7), rock(9), rock(-5), rock(2)),

  // Masonry
  'relic:master-mason': move(520, rise(3, 2), pose(0, 2, -1), rise(.6)),
  'relic:the-chisel': move(480, rise(5, 6, 2), pose(-3, 2, -6), rise(1, 2)),
  'relic:the-self-cutting-burin': move(730, pose(-3, -3, -9), pose(4, 2, 7), rise(2, 9), pose(-2, 1, -3)),
  'relic:whetstone': move(710, pose(-5), pose(5, 0, 2), pose(-4), pose(3, 0, 1)),
  'relic:chalk': move(590, pose(-4, -2, 8), pose(2, 1, -5), pose(4, -2, 3)),
  'relic:mortar': move(680, pose(4, -2, 12), pose(-4, 1, -5, 1, .86), rock(-3)),
  'relic:the-copper-nail': move(510, rise(3), pose(0, 2), rise(2), pose(0, 1)),
  'relic:ancient-foundation': move(700, rise(2), pose(0, 1), glow(114), glow(96)),
  'relic:the-junction': move(670, rock(-8), rest, rock(7), rock(-2)),
  'relic:the-single-cut': move(520, pose(-3, -1, -2), pose(3, 1, 3, 1, 1, 1.4), rock(-1)),
  'relic:the-lapidary': move(760, turn(42, -6), pose(0, -2, 0, 1.1, 1.1, 1.32), turn(21, 4)),
  'relic:sympathetic-cut': move(660, rock(-5), rock(4), rock(-3), rest, rock(3), rock(-2)),

  // Pigments and lenses
  'relic:chromatic-bridge': move(740, rise(1, -4, -3), rise(4), rise(1, 4, 3)),
  'relic:monochrome': move(620, pose(3, 0, 11), turn(28, -6), rock(2)),
  'relic:the-colorless-crown': move(820, turn(41, 7), glow(155), turn(35, -7), glow(121)),
  'relic:the-chromatic-funeral': move(920, rise(3, 2), glow(77, 3), pose(0, 1, -2)),
  'relic:rainbow': move(920, turn(37, -13), glow(147, 2), turn(31, 10), glow(126), rock(-4)),
  'relic:painter': move(660, pose(-4, -3, 14), pose(4, 1, -11), rise(3, -7)),
  'relic:the-limners-brush': move(710, rise(3, 8), pose(-3, 1, -4), rise(2, 3), pose(3, 1, -4)),
  'relic:colorblind': move(840, turn(19, -3), glow(83), turn(22, 3), glow(117)),
  'relic:bloodline': move(890, squeeze(8), glow(152, 3), squeeze(5), glow(132, 2)),
  'relic:the-red-king': move(1030, rise(6, -4), turn(36, 8), glow(146, 4), squeeze(4)),
  'relic:the-undertow': move(930, pose(-5, 2, -17), pose(2, -4, 9), pose(5, 1, 14), rock(-6)),
  'relic:the-blue-hour': move(1120, rock(31), rock(-63), rock(-182), rock(-345), rock(-360)),
  'relic:the-golden-bough': move(880, rock(11), reach(18, -7), rock(4), glow(126)),
  'relic:the-merchant-king': move(910, turn(49, -8), glow(143, 4), turn(41, 9), rock(-3)),
  'relic:crimson-harvest': move(800, rock(-10), rise(3, 6), rock(-5), rise(1, 2)),
  'relic:blue-moon': move(940, turn(29, 5), rise(5, -7), glow(140, 5), rise(2, 2)),
  'relic:the-collectors-eye': move(780, turn(38, 4), pose(-3, -2, -3, 1.06, 1.06), pose(3, -2, 3, 1.06, 1.06, 1.29)),
  'relic:the-prodigy': move(850, glow(115), rise(5, 12), turn(46, -7, -3), glow(142)),

  // Court
  'relic:twin-crown': move(610, rise(3, -3), rise(2, 4), rock(-1)),
  'relic:crown-of-rings': move(800, turn(32, 8), rise(4, -7), turn(29, 4), rock(-2)),
  'relic:empty-throne': move(750, rock(-5), rock(3), pose(0, 1), rock(1)),
  'relic:kings-decree': move(620, rise(5, 11), pose(0, 1, -6), rise(1, 3)),
  'relic:royal-blood': move(670, turn(39, -7), glow(147), rock(9), turn(22)),
  'relic:the-wild-court': move(780, squeeze(14), reach(14, 9), squeeze(8, -7), reach(6, 5), rock(-2)),
  'relic:the-empty-seat': move(680, turn(41, -5), squeeze(8, 3), rise(2, 2)),
  'relic:trinity': move(850, rock(-12), turn(37), rock(12), glow(140)),
  'relic:three-principles': move(940, rise(3, -5), glow(145, 5), rock(-5), rock(5), glow(124)),
  'relic:threefold-pact': move(740, rock(-6), glow(125), rock(7), glow(119), rock(-2)),
  'relic:shopkeepers-ledger': move(980, rock(-9), rise(2), rock(6), glow(139, 3), rock(-3)),
  'relic:ninth-notch': move(650, rock(7), rock(-8), glow(134), rock(3)),
  'relic:first-figure': move(720, rise(3), rock(8), glow(131), rock(-4)),
  'relic:wells-due': move(760, rise(5), rock(8), rise(-3), glow(147), rise(1)),
  'relic:moneylenders-stone': move(740, rock(13), rise(5, 12), turn(-24), glow(139, 2)),
  'relic:the-penumbra': move(1060, pose(-5, 1, -8), pose(-2, 0, -3), glow(146), pose(5, -1, 7)),
  'relic:resonant-wire': move(620, squeeze(14, -5), rock(7), rock(-6), rock(3), rock(-2)),
  'relic:black-testament': move(890, rise(4, -8), squeeze(9), rock(9), glow(127, 2)),
  'relic:funeral-urn': move(960, rise(2, 4), rock(-9), rise(7, -4), glow(118, 6)),
  'stone:chalcedony': move(760, pose(5, 1, 14), rise(7, -9), pose(-4, 2, -12), glow(128)),
  'engraving:aqueduct': move(880, pose(-6, 1, -2), rise(3, 4), pose(6, 1, 2), glow(124)),
  'relic:unwound-watch': move(810, turn(48), turn(-26), turn(17), rock(-7), glow(129)),
  'relic:accord': move(810, rock(-6), rock(5), glow(138, 2), rock(-3), rock(2)),
  'relic:brotherhood': move(740, pose(-2, -1, -5), rise(2), pose(2, -1, 5), rise(1)),
  'relic:the-inheritance': move(780, turn(39, -10), rock(17), turn(34, 4), rock(-3)),
  'relic:the-unadorned': move(690, turn(26, 4), turn(13, -4), rock(1)),

  // Journeys
  'relic:traveler': move(650, rise(5, -8, -2), pose(2, 1, 5), rock(3)),
  'relic:the-long-road': move(930, pose(-4, 1, -4), rise(2, 3), pose(4, -3, -4), turn(22)),
  'relic:pilgrim': move(760, rise(4, 12, 2), turn(32, -9), rock(4)),
  'relic:the-worn-sandal': move(680, rock(-9), rise(4, 7, 4), pose(2, 1, -3)),
  'relic:the-winged-sandals': move(860, squeeze(6), rise(5, -12, -2), rise(7, 6, 2), rise(3, -4), squeeze(4)),
  'relic:the-cartographer': move(870, turn(31, 6), rock(12), turn(29, 4), rock(-4)),
  'relic:crossroads': move(820, turn(42, -7), rest, turn(39, 7), rock(-2)),
  'relic:outer-watch': move(760, rise(3, 13), reach(8, -8), turn(28, -5), rock(2)),
  'relic:ferryman': move(770, turn(48, 15, -3), rock(28), turn(43, -11), rock(-6)),
  'relic:the-procession': move(910, rise(2, -4, -3), pose(-1), rise(2, 4, 2), pose(3)),
  'relic:low-tide': move(980, pose(-3, -2, -9), pose(2, 1, 7), rise(2, -5), rock(2)),
  'relic:springboard': move(730, squeeze(7, -8), rise(7, 13, 2), rise(3, -8), rock(4)),
  'relic:the-wandering-sigil': move(820, pose(4, -2, 6), pose(0, -5, -5), pose(-4, -2, 3)),

  // Spirits
  'relic:the-hermit': move(970, rock(9), glow(75, 2), rock(-8), glow(139), rock(3)),
  'relic:isolation': move(920, rise(4, -9, 2), turn(46, 7, -2), rise(1, -4, -3)),
  'relic:looking-glass': move(750, turn(49, -6), glow(158), turn(29, 4)),
  'relic:hall-of-mirrors': move(870, turn(36, -4), glow(137), turn(48, 4), glow(146), turn(19)),
  'relic:haunted-ground': move(730, rise(2, -7), rise(6, 6, -2), pose(0, 2, 3), rock(-2)),
  'relic:last-rites': move(850, turn(32, 6), rise(2, 4), glow(84), pose(0, 1)),
  'relic:the-pelican': move(920, rock(-7), rise(4, 5, 2), glow(139), rock(5)),
  'relic:philosophers-cabinet': move(980, rock(4), glow(146, 3), rise(3, 7, 1), rock(-5)),
  'relic:second-creation': move(1060, rise(4, 3, 2), rock(-9), glow(158), rock(6)),
  'relic:multiplication': move(890, rock(-6), glow(124), rock(9), glow(154)),
  'relic:master-engraver': move(790, rock(14), rise(6, 4, 3), rock(-8), glow(142)),
  'relic:the-censer': move(870, rock(-11), glow(147, 5), rock(8), rock(-4)),
  'relic:the-undertaker': move(660, rise(4, -11), pose(3, 2, 8), rock(-4)),
  'relic:the-sacrificial-altar': move(720, pose(0, 1), glow(76), glow(132), pose(0, .6)),
  'relic:offering': move(930, rise(3), glow(136, 4), glow(105, 3), rise(1)),
  'relic:devils-contract': move(790, turn(36, -8), pose(2, 1, 5), glow(82), rock(-2)),
  'relic:double-or-nothing': move(690, rise(3, -7), rock(8), rock(-10), rock(6), pose(0, 1)),
  'relic:gambler': move(730, rise(5, -23, 2), turn(49, 19, -4), rock(-11), turn(25, 5)),

  // Figures
  'relic:apprentice': move(730, rise(6, 11), rise(4, -8, 2), squeeze(4, 2)),
  'relic:scavenger': move(590, rock(6), rise(3, -5, -2), pose(2, 0, 3)),
  'relic:butcher': move(550, rise(5, 15), pose(-3, 2, -11), rock(-6), rock(-8)),
  'relic:common-man': move(710, rock(7), rock(-4), rock(2), pose(0, 1)),
  'relic:foundling': move(1040, rock(-12), rock(10), rock(-7), rock(5), rock(-2)),
  'relic:survivor': move(550, pose(-2, 0, -6), pose(2, 0, 5), rock(-2)),
  'relic:the-changeling': move(840, turn(34, -9), reach(9, 4), turn(41, 7), squeeze(4)),
  'relic:the-menagerie': move(870, rock(-9), rock(12), rock(-6), rock(3)),
  'relic:sleight-of-hand': move(600, pose(-4, -1, -12), turn(61, 6, -4), pose(3, -2, 11)),
  'relic:empty-sleeve': move(860, turn(38, 9), reach(9, -7), squeeze(9, 5), turn(22, -3)),
  'relic:steady-hand': move(610, pose(-2, -2), pose(2, -2), pose(0, 1)),
  'relic:glass-house': move(740, turn(23, 4), glow(138), turn(17, -3), glow(112)),

  // Designs
  'relic:architects-seal': move(840, rock(-24), turn(32, 6), glow(132), rock(-5)),
  'relic:the-grand-design': move(890, turn(48, 4), pose(0, -3, -4, 1.12), turn(24, 2), glow(123)),
  'relic:the-circlet': move(820, rise(4, -3), rock(8), glow(125, 2), rock(-5)),
  'relic:the-conjunction': move(910, turn(37, -5), rise(4, 4), glow(159, 3), turn(12)),
  'relic:the-philosophers-stone': move(1040, glow(74), rise(4), glow(172, 5), glow(126, 2)),
  'relic:the-opposition': move(850, rock(-14), rock(17), glow(136, 2), rock(-6)),
  'relic:equilibrium': move(980, rock(-8), rock(7), rock(-4), rock(2), glow(145, 4)),
  'relic:the-tripod': move(700, rock(-4), rock(5), pose(0, 1), rock(-2)),
  'relic:the-unremarkable': move(510, pose(2, -2, 7), pose(-1, 0, -3)),
  'relic:the-unplayed': move(750, turn(38, -9), pose(0, -3, 7, 1.1), turn(22, 4)),
  'relic:the-wastebasket': move(670, rise(3, 6), squeeze(7, -4), rock(3)),
  'relic:understudy': move(810, turn(43, -11), rise(4), turn(43, 11), rock(-3)),
  'relic:bookends': move(680, pose(-3, 0, -4), pose(3, 0, 4), squeeze(4)),
  'relic:backstage': move(800, turn(25, -2), pose(0, -1, 0, 1.08, 1, 1.32), turn(25, 2)),
  'relic:architect': move(740, rise(2, 4, 2), rise(2, -4, -2), pose(0, 1)),
  'relic:the-broken-circle': move(920, rock(-26), rock(13), turn(36, -8), rock(4)),
  'relic:the-living-board': move(920, pose(0, 0, 0, 1, .86), reach(6, 4), glow(130, 2), reach(3, -3)),

  // Loose stones
  'stock:stone': move(500, pose(-2, -2, -8), pose(1, 1, 4), rock(-1)),
  'stock:gold': move(660, turn(49, 9, -2), glow(147), turn(27, -6)),
  'stock:ruby': move(680, rock(-15), glow(151, 3), rock(9), glow(118)),
  'stock:ember': move(760, glow(78), glow(146, 2), glow(105), glow(138, 1)),
  'stock:mirror': move(730, turn(52, 5), glow(165), turn(48, -5)),
  'stock:crown': move(700, rise(5, -4), glow(139, 4), pose(0, 1, 4), rock(-2)),
  'stock:void': move(880, glow(71), pose(0, -3, -14, .83, .83, .68), glow(133, 2)),
  'stock:eternal': move(980, rise(3, 9, -3), glow(132, 5), rise(3, -9, 3), glow(114)),
  'stock:trickster': move(670, pose(-4, -1, -13), turn(61, 8), pose(4, -3, 12), rock(-4)),
  'stock:phantom': move(1010, pose(-2, -4, 7, 1, 1, .81), glow(145, 6), rise(3, -6, 3)),
  'stock:malachite': move(860, rise(3, -7), glow(144, 6), rock(-4)),
  'stock:moonstone': move(920, turn(31, -8, -2), glow(153, 4), turn(24, 7, -2)),
  'stock:eclipse': move(970, pose(-3, 0, -12, 1, 1, .85), glow(54), pose(3, 0, 12, 1, 1, 1.51), glow(118)),

  // Inscription dies
  'stone:ordinary': move(460, rise(3), pose(0, 1)),
  'stone:golden': move(590, turn(24, 4, -3), glow(144), pose(0, 1)),
  'stone:ruby': move(540, rise(4, -7), glow(138), rock(4)),
  'stone:mercury': move(740, pose(-3, 1, -6), reach(5), pose(3, 1, 6), squeeze(4)),
  'stone:crown': move(670, rise(5, 3), rise(4, -3), pose(0, 2), glow(120)),
  'stone:emerald': move(580, turn(32, 6), glow(122, 2), rock(-3)),
  'stone:sapphire': move(620, rock(-9), turn(28, 3), glow(130)),
  'stone:prism': move(730, turn(36, 8), glow(147), turn(33, -6), rock(2)),
  'stone:amethyst': move(700, rise(4, 9), glow(112, 3), rock(-6), glow(125)),
  'stone:onyx': move(570, glow(71, 2), rise(4), pose(0, 2)),
  'stone:quartz': move(560, rock(-4), rock(5), rock(-4), glow(135)),
  'stone:opal': move(710, turn(22, 7), glow(124), turn(26, -6), glow(143)),
  'stone:amber': move(790, rise(3, -4), glow(128, 3), glow(113, 1)),
  'stone:jasper': move(520, pose(-2, -3, -7), pose(2, 1, 5), pose(0, 1)),
  'stone:topaz': move(640, turn(32, -3, -3), glow(148, 2), rock(3)),
  'stone:obsidian': move(550, turn(44, 4), glow(77), pose(0, 1, -2)),
  'stone:hematite': move(650, pose(0, 0, 2), pose(0, 0, -1), pose(0)),
  'stone:magnetic': move(650, pose(4, 0, 3), pose(-4, 0, -3), pose(1), pose(-1)),
  'stone:unstable': move(590, rock(-8), rock(6), rock(-5), rise(4, 4), pose(0, 1)),

  // Brass stencils
  'engraving:empowered': move(620, rise(2), glow(147, 4), pose(0, 1)),
  'engraving:gilded': move(730, turn(37, -4), glow(151), turn(18, 3)),
  'engraving:royal': move(690, rock(-5), rise(4), rock(5), glow(124)),
  'engraving:prismatic': move(780, turn(32, 6), glow(132), turn(31, -6), glow(141)),
  'engraving:infusion': move(680, rise(5), glow(119, 2), glow(142)),
  'engraving:momentum': move(580, pose(-3, 0, -3), pose(5, -2, 7), pose(2, 0, 3)),
  'engraving:foundation': move(530, rise(2), pose(0, 2), pose(0, 1)),
  'engraving:discovery': move(740, turn(39, -4), rise(4, 4), glow(149)),
  'engraving:conductor': move(660, rock(-9), rock(6), rock(-4), glow(131)),
  'engraving:amplifying-seal': move(750, glow(114), rest, glow(132, 1), rest, glow(148, 2)),
  'engraving:echo': move(770, rise(4, 6), rest, rise(2, 3), rest, rise(1, 1)),
  'engraving:sanctuary': move(840, glow(115, 2), glow(139, 3), glow(117, 2)),
  'engraving:convergence': move(690, pose(-3, 0, -4), pose(3, 0, 4), glow(140)),
  'engraving:reservoir': move(750, pose(0, 2), glow(93), glow(132, 3)),
  'engraving:anchor': move(630, rise(4, -6), pose(0, 2, 3), rock(-2)),
  'engraving:lens': move(700, turn(34, 3), pose(0, -2, 0, 1.08, 1.08, 1.45), rock(-2)),
  'engraving:chromatic-seal': move(820, rock(-7), glow(137), rock(7), glow(117)),
  'engraving:keystone': move(610, rise(3, 4, -2), rise(2, -3, 2), pose(0, 1)),
  'engraving:palimpsest': move(810, glow(74), turn(28), glow(144)),
  'engraving:crucible': move(670, rock(6), glow(136), rock(-4), glow(119)),
  'engraving:forge': move(780, rise(4, -7), squeeze(22), glow(160), rock(4)),
  'engraving:spring': move(710, squeeze(26), rise(6), rise(1), rise(3)),
  'engraving:pyre': move(730, rise(2, 7), glow(152, 6), squeeze(7), glow(122, 3)),
  'engraving:whirlpool': move(900, rock(38), rock(154), rock(303), rock(360)),
  'engraving:orchard': move(820, reach(20), rock(-9), rock(7), squeeze(9)),
  'engraving:crossroads': move(940, pose(-4), pose(0, -4), pose(4), pose(0, 4)),
  'engraving:bell': move(850, rock(-17), rock(14), rock(-10), rock(5)),
  'engraving:doppelganger': move(890, turn(59, 4), glow(148), turn(59, -4)),
  'engraving:reversal': move(680, pose(-5, -2, -6), turn(53), pose(5, 2, 6)),
  'engraving:wormhole': move(830, rock(-16), turn(48, 11), rock(6), glow(137)),
  'engraving:looking-glass': move(720, turn(48, -3), glow(159), turn(39, 3)),

  // Service tickets swing on the eyelet. Study sheets follow their diagrams.
  'service:carve': move(570, rock(-8), pose(3, 1, 5), rock(-3)),
  'service:cull': move(490, rock(6), pose(-3, 0, -6), rock(2)),
  'service:dye': move(760, rock(9), glow(128), rock(-6), glow(110)),
  'service:replicate': move(770, pose(3, -1, 6), rest, pose(3, -1, 6), rock(-3)),
  'service:polish': move(700, turn(32, -4), glow(149), turn(24, 3)),
  'mastery:simple': move(530, pose(-3, 0, -3), pose(3, -2, 2)),
  'mastery:double': move(700, rise(3, -4), rest, rise(3, 4)),
  'mastery:linked': move(730, pose(-3, 1, -5), rise(3), pose(3, 1, 5)),
  'mastery:restoration': move(710, glow(68), rise(3, -3), glow(125)),
  'mastery:spectrum': move(750, rock(-6), glow(116), rock(6), glow(130)),
  'mastery:perfect-ring': move(870, pose(-3, 0, -6), rise(3), pose(3, 0, 6), pose(0, 2)),
  'mastery:exchange': move(630, turn(41, -3), turn(18, 4), rock(-2)),
  'mastery:bridge': move(780, rise(2, -5, -4), rise(4), rise(2, 5, 4)),
  'mastery:reflection': move(840, rise(3, -4), glow(138, 4), rise(3, 4), glow(138, 4)),
} satisfies Record<MotionId, ReturnType<typeof move>>;

export function choreography(id: MotionId, variant?: Color | StudyKind) {
  const { ms, beats } = motions[id];
  // Secondary motion follows the face: a leaf turns, a seal lands, or a
  // coloured stone starts on the facet nearest the light.
  switch (variant) {
    case 'advanced': return move(ms + 120, turn(31, -3), ...beats.slice(1, -1), turn(17, 2));
    case 'breakthrough': return move(ms + 180, ...beats.slice(1, -1), rise(3), squeeze(6), glow(138));
    case 'red': return move(ms, rise(1, -5), ...beats.slice(1, -1));
    case 'blue': return move(ms + 55, turn(24, 4), ...beats.slice(1, -1));
    case 'green': return move(ms + 35, pose(2, -1, 5), ...beats.slice(1, -1));
    case 'prismatic': return move(ms + 100, turn(36, -4), ...beats.slice(1, -1), glow(132));
    default: return motions[id];
  }
}
