/*
 * The oddities in the glass case under the stand: each large, then the case at the heights the Workshop
 * gives it. Dev only; not part of the game's build.
 *
 *   /concepts/oddities.html
 */
import '../src/style.css';
import { ODDITIES, odditiesCase, oddityArt } from '../src/art/oddities';

document.body.style.cssText = 'margin:0;background:#17120d;color:#e8dbbd;font-family:serif';
const main = document.getElementById('sheet')!;
const big = ODDITIES.map((id) => `<figure style="margin:0;display:grid;gap:4px;justify-items:center"><div style="width:240px;height:300px;background:#211912">${oddityArt(id, 3)}</div><figcaption>${id}</figcaption></figure>`).join('');
const cases = [260, 180, 120, 90].map((h) => `<p style="margin:18px 0 4px">case ${h}px</p><div class="den" data-theme="lab" style="display:block;position:static;height:${h}px;width:1010px"><div style="display:flex;flex-direction:column;height:100%">${odditiesCase(3)}</div></div>`).join('');
main.innerHTML = `<div style="display:flex;flex-wrap:wrap;gap:16px;padding:16px">${big}</div><div style="padding:16px">${cases}</div>`;
for (const svg of main.querySelectorAll<SVGSVGElement>('figure svg')) svg.style.cssText = 'width:100%;height:100%';
