import { ENGRAVED_TILES, engravedTexture } from './tiles';
import { pressStylesheets } from './css';
import { startPress } from './svg';
import { engravedFrames } from '../engraved/frames';

/**
 * The engraved edition's press, started once before anything is drawn. Nothing here runs in the
 * painted edition.
 *
 * - The painted surfaces (`--tex-*`: wood, felt, brass, lacquer) are taken off: the engraved edition is
 *   printed on one leaf of paper. Each is still offered engraved, as `--eg-tile-<name>`, for a rule in
 *   src/engraved/ that wants a surface cut in lines.
 * - The frames the edition's stylesheet cuts its slips and panels from (../engraved/frames.ts) are set
 *   as `--eg-slip`, `--eg-moulding` and the rest.
 * - The painted stylesheet is printed (./css.ts) and every drawing printed as it reaches the page
 *   (./svg.ts), except the drawings made for this edition, which carry `data-engraved` and are left as
 *   drawn. The press is the floor under the edition's own art: anything not yet drawn for it is at
 *   least printed in ink and lines.
 */
export function installEngraving(): void {
  const root = document.documentElement;
  for (const name of ENGRAVED_TILES) {
    root.style.setProperty(`--tex-${name}`, 'none');
    root.style.setProperty(`--eg-tile-${name}`, `url("${engravedTexture(name)}")`);
  }
  for (const [name, value] of Object.entries(engravedFrames())) root.style.setProperty(name, value);
  pressStylesheets();
  startPress(document.body);
}

export { engraveWithin, engraveSvg } from './svg';
