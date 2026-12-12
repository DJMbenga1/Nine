/**
 * A prototype of the table's new look, for comparison: the case in walnut with lacquer only as trim,
 * the candle's light falling across it in engraved shade, the study's things lying over its edges,
 * and the relics on a stand of their own. `?look=new` in the address turns it on and it stays on for
 * later visits; `?look=old` turns it off. Off, everything is drawn as before.
 */
function chosen(): boolean {
  if (typeof location === 'undefined') return false;
  const asked = new URLSearchParams(location.search).get('look');
  try {
    if (asked === 'new') localStorage.setItem('ninefold-look', 'new');
    else if (asked === 'old') localStorage.removeItem('ninefold-look');
    return (asked ?? localStorage.getItem('ninefold-look')) === 'new';
  } catch {
    return asked === 'new';
  }
}

export const LOOK_NEW = chosen();
