import { storage } from './storage';
import { ENGRAVED } from './edition';
import { switches } from './desktop';

/**
 * The table's look. The new look is the default: the case in walnut with lacquer only as trim, the
 * candle's light falling across it in engraved shade, the study's things lying over its edges, and the
 * relics on a stand of their own. `?look=old` in the address brings back the earlier look and it stays
 * for later visits; `?look=new` returns to the default.
 */
function chosen(): boolean {
  if (typeof location === 'undefined') return true;
  // The engraved edition is drawn over the new look only.
  if (ENGRAVED) return true;
  const asked = new URLSearchParams(switches()).get('look');
  try {
    if (asked === 'old') storage().setItem('ninefold-look', 'old');
    else if (asked === 'new') storage().removeItem('ninefold-look');
    return (asked ?? storage().getItem('ninefold-look')) !== 'old';
  } catch {
    return asked !== 'old';
  }
}

export const LOOK_NEW = chosen();
