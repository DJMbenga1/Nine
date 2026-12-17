import { hash, rand } from '../../rough';
import { PRINT, manicule } from '../kit';

let fist = '';

/**
 * The printer's fist that points, in the contents, at the part being read, as a picture the stylesheet
 * can lay beside any line: a `url()` for a custom property. It points right, its fingertip at the right
 * edge of a box 22 by 8, its cuff at the left.
 */
export function egCodexFist(): string {
  if (fist) return fist;
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 22 8" color="${PRINT}">${manicule(13.2, 4, 10, rand(hash('pw-codex-fist')))}</svg>`;
  const data = encodeURIComponent(svg).replace(/'/g, '%27').replace(/\(/g, '%28').replace(/\)/g, '%29');
  fist = `url(data:image/svg+xml,${data})`;
  return fist;
}
