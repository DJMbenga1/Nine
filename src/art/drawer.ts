/**
 * Draws the longest drawings off the page's own thread while the game opens: the pictures in the books,
 * the relics as objects, his laboratory, in the painted edition him and the devices, and in the engraved
 * edition the leaves the preparation, the bag opened, the table, the Workshop (and the Shopkeeper in it),
 * Settings, the opening and the table's overlays are printed on, each from its own seed, exactly as the
 * page would draw it. Each is sent back as it is drawn, to be kept (src/art/ahead.ts), so the screen that shows it later only
 * has to set it. Run as a worker by main.ts, named for the edition; it says when it is done with an
 * empty message.
 */
import { RELIC_IDS } from '../game/defs';
import { ENGRAVED } from '../edition';
import { INSTRUMENT_IDS } from '../game/instruments';
import { CODEX_ART, CODEX_ART_IDS } from './codex/index';
import { drawCodexInner } from './codex/frame';
import { drawRelicInner } from './relics/index';
import { drawDeviceInner } from './devices/index';
import { nameApart } from './ink';
import { denScene } from './den';
import { shopkeeper } from './shopkeeper';
import { egSettingsPlate, egPauseSettingsLeaf, settingsKey } from './engraved/plates/settings';
import { egPreparationPlate } from './engraved/plates/preparation';
import { egRevealLeaf } from './engraved/plates/reveal';
import { egTablePlate } from './engraved/plates/table';
import { egKeeper, egWorkshopPlate, egWorkshopWindow } from './engraved/plates/workshop';
import { egCaseLeaf, egLedgerLeaf } from './engraved/plates/ledger';
import { egLeaveLeaf, egOpeningPlate, egPauseLeaf } from './engraved/plates/pages';

// A leaf is sent whole, its ids given here: named apart from any the page gives.
nameApart('w');

// Named for the page's edition (src/main.ts), which every drawing here reads as the page's own do.
const engraved = ENGRAVED;
// In the order they are likely to be wanted: the preparation (its leaf, and in the painted edition the
// devices it offers; the engraved edition engraves its own) is the way into every Attempt, the table and
// the Workshop are set as it opens, then the pages a visit may open, the books' pictures and the relics.
const leaves = (list: [string, () => string][]) => (engraved ? list : []);
const paintings = (list: [string, () => string | null][]) => (engraved ? [] : list);
// Pictured only in the Codex of the earlier look (?look=old), where the drawer is never sent for.
const EARLIER_CODEX = new Set<string>(['head-stones', 'head-relics', 'slip-mill', 'slip-three-views']);
const codex = CODEX_ART_IDS.filter((id) => !EARLIER_CODEX.has(id)).map((id): [string, () => string | null] => [`codex:${id}`, () => {
  const art = CODEX_ART[id];
  return art ? drawCodexInner(id, art) : null;
}]);
const jobs: [string, () => string | null][] = [
  ...leaves([['plate:preparation', egPreparationPlate]]),
  ...paintings(INSTRUMENT_IDS.map((id): [string, () => string | null] => [`device:${id}`, () => drawDeviceInner(id)])),
  // The bag opened (every Attempt brings a keepsake out of it), the table's leaf, and the Workshop's with
  // him in it: the Attempt the preparation opens sets them all.
  ...leaves([
    ['plate:reveal:relic', () => egRevealLeaf(true)],
    ['plate:table', egTablePlate],
    ['plate:workshop', egWorkshopPlate],
    ['plate:keeper', egKeeper],
  ]),
  // His laboratory, which the engraved edition prints from the painting, and in the painted edition him.
  ['den:5', () => denScene(5, engraved ? egWorkshopWindow() : '')],
  ...paintings([['shopkeeper:8', () => shopkeeper(8)]]),
  ...leaves([
    // Without the edition's corner last: only a copy that has no edition to choose wants it.
    ...([[false, true], [true, true], [false, false], [true, false]] as const)
      .map(([music, edition]): [string, () => string] => [`plate:${settingsKey(music, edition)}`, () => egSettingsPlate(music, edition)]),
    ['plate:opening', egOpeningPlate],
    ['plate:ledger', () => egLedgerLeaf()],
    ['plate:case', egCaseLeaf],
    ['plate:pause', egPauseLeaf],
    ['plate:leave', egLeaveLeaf],
    ['plate:pause-settings:false', () => egPauseSettingsLeaf(false)],
    ['plate:pause-settings:true', () => egPauseSettingsLeaf(true)],
  ]),
  ...codex,
  ...RELIC_IDS.map((id): [string, () => string | null] => [`relic:${id}`, () => drawRelicInner(id)]),
];

for (const [key, draw] of jobs) {
  const inner = draw();
  if (inner !== null) postMessage([key, inner]);
}
// Said once everything is sent.
postMessage(null);
close();
