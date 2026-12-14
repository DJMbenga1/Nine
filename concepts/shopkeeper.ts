/*
 * The Shopkeeper's model sheet: the new drawing large, in each of his moods, and pointing. Dev only; not
 * part of the game's build.
 *
 *   /concepts/shopkeeper.html          the sheet
 *   /concepts/shopkeeper.html?w=420    moods at that width
 */
import '../src/style.css';
import { shopkeeper } from '../src/art/shopkeeper';
import { MOODS } from '../src/shopkeeper';

const params = new URLSearchParams(location.search);
const width = Number(params.get('w') ?? 260);

document.body.style.cssText = 'margin:0;background:#2a211a;color:#e8dbbd;font-family:serif;overflow:auto;height:auto';
document.documentElement.style.cssText = 'overflow:auto;height:auto';
const style = document.createElement('style');
style.textContent = `
  #sheet { display: flex; flex-wrap: wrap; gap: 18px; padding: 18px; align-items: flex-end; }
  #sheet figure { margin: 0; }
  #sheet .trader { position: relative !important; left: auto !important; top: auto !important; bottom: auto !important;
    transform: none !important; translate: none !important; width: var(--w) !important; height: calc(var(--w) * 380 / 320) !important; }
  #sheet .trader-art, #sheet .trader-art * { animation: none !important; }
  #sheet figcaption { font-size: 14px; text-align: center; margin-top: 4px; }
`;
document.head.appendChild(style);

const figure = (w: number, label: string, attrs = '', aim = '') =>
  `<figure><div class="trader" style="--w:${w}px;${aim ? `--aim:${aim}` : ''}" ${attrs}>${shopkeeper()}</div><figcaption>${label}</figcaption></figure>`;

const main = document.getElementById('sheet')!;
main.innerHTML = [
  figure(560, 'as drawn'),
  ...MOODS.map((mood) => figure(width, mood, `data-mood="${mood}"`)),
  figure(width, 'pointing, 45°', '', '45deg'),
  figure(width, 'pointing, -30°', '', '-30deg'),
].join('');
