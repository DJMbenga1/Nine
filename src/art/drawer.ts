/**
 * Draws the longest drawings off the page's own thread while the game opens: the pictures in the books,
 * the relics as objects and the devices, and in the engraved edition the leaves the preparation, the
 * Codex, Settings, the opening and the table's overlays are printed on, each from its own seed, exactly
 * as the page would draw it. Each is sent back as it is drawn, to be kept (src/art/ahead.ts),
 * so the screen that shows it later only has to set it. Run as a worker by main.ts, named for the
 * edition; it says when it is done with an empty message.
 */
import { RELIC_IDS } from '../game/defs';
import { INSTRUMENT_IDS } from '../game/instruments';
import { CODEX_ART, CODEX_ART_IDS } from './codex/index';
import { drawCodexInner } from './codex/frame';
import { drawRelicInner } from './relics/index';
import { drawDeviceInner } from './devices/index';
import { nameApart } from './ink';
import { egSettingsPlate, egPauseSettingsLeaf } from './engraved/plates/settings';
import { egPreparationPlate } from './engraved/plates/preparation';
import { egCaseLeaf, egLedgerLeaf } from './engraved/plates/ledger';
import { egLeaveLeaf, egOpeningPlate, egPauseLeaf } from './engraved/plates/pages';
import { egCodexPlate } from './engraved/plates/codex';

// A leaf is sent whole, its ids given here: named apart from any the page gives.
nameApart('w');

const engraved = self.name === 'engraved';
// In the order they are likely to be wanted: the preparation (its leaf and the devices it offers) is the
// way into every Attempt, and the Codex is the longest page to draw.
const leaves = (list: [string, () => string][]) => (engraved ? list : []);
const codex = CODEX_ART_IDS.map((id): [string, () => string | null] => [`codex:${id}`, () => {
  const art = CODEX_ART[id];
  return art ? drawCodexInner(id, art) : null;
}]);
const jobs: [string, () => string | null][] = [
  ...leaves([['plate:preparation', egPreparationPlate]]),
  ...INSTRUMENT_IDS.map((id): [string, () => string | null] => [`device:${id}`, () => drawDeviceInner(id)]),
  ...leaves([['plate:codex', egCodexPlate]]),
  ...codex,
  ...leaves([
    ['plate:settings:false', () => egSettingsPlate(false)],
    ['plate:settings:true', () => egSettingsPlate(true)],
    ['plate:opening', egOpeningPlate],
    ['plate:ledger', egLedgerLeaf],
    ['plate:case', egCaseLeaf],
    ['plate:pause', egPauseLeaf],
    ['plate:leave', egLeaveLeaf],
    ['plate:pause-settings:false', () => egPauseSettingsLeaf(false)],
    ['plate:pause-settings:true', () => egPauseSettingsLeaf(true)],
  ]),
  ...RELIC_IDS.map((id): [string, () => string | null] => [`relic:${id}`, () => drawRelicInner(id)]),
];

for (const [key, draw] of jobs) {
  const inner = draw();
  if (inner !== null) postMessage([key, inner]);
}
// Said once everything is sent.
postMessage(null);
close();
