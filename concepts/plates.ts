/*
 * The Omen plates, for looking at while they are engraved. Dev only; not part of the game's build.
 *
 *   /concepts/plates.html               every plate engraved so far, in book order
 *   /concepts/plates.html?p=black-sun   one plate, large
 *   /concepts/plates.html?w=320         plates at that width
 */
import '@fontsource/im-fell-english/400.css';
import '@fontsource/im-fell-english/400-italic.css';
import '@fontsource/im-fell-english-sc/400.css';
import '@fontsource/eb-garamond/400.css';
import '@fontsource/caveat/400.css';
import '@fontsource/caveat/600.css';
import { OMEN_DEFS, OMEN_IDS } from '../src/game/omens';
import type { OmenId } from '../src/game/types';
import { omenSign } from '../src/art/omens';
import { omenPlate } from '../src/art/plates';

const params = new URLSearchParams(location.search);
const one = params.get('p') as OmenId | null;
const width = Number(params.get('w') ?? (one ? 620 : 300));
const ids = one ? [one] : OMEN_IDS;

document.body.style.cssText = 'margin:0;background:#2a211a;color:#e8dbbd;font-family:"EB Garamond",serif';
const main = document.getElementById('plates')!;
main.style.cssText = `display:grid;grid-template-columns:repeat(auto-fill,minmax(${width}px,1fr));gap:22px;padding:22px;align-items:start`;
main.innerHTML = ids
  .map((id) => {
    const plate = omenPlate(id);
    const def = OMEN_DEFS[id];
    const art = plate ?? `<div style="aspect-ratio:200/262;background:#3a2f25;display:grid;place-items:center"><div style="width:40%">${omenSign(id)}</div></div>`;
    return `<figure style="margin:0;width:${width}px"><div class="plate-wrap" style="box-shadow:3px 4px 0 #120d09">${art}</div>
      <figcaption style="font-size:15px;margin-top:6px">${def.name} <span style="opacity:.6">(${def.tier}${plate ? '' : ', not engraved'})</span></figcaption></figure>`;
  })
  .join('');
for (const svg of main.querySelectorAll('svg.omen-plate')) (svg as SVGElement).style.cssText = 'display:block;width:100%;height:auto';
