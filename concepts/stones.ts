/*
 * The stones, every nature in every color, at the sizes the game shows them. Dev only; not part of the
 * game's build.
 *
 *   /concepts/stones.html            every nature in every color, at 46, 64 and 76 px, and large
 *   /concepts/stones.html?s=160      the large column at that size
 *   /concepts/stones.html?cuts=1     with inscriptions cut, to see the hallmarks
 *   /concepts/stones.html?only=ember,void   only those natures
 */
import { stoneSvg } from '../src/art/stones';
import { INTRINSIC_DEFS, INTRINSIC_IDS } from '../src/game/intrinsic';
import type { Color, StoneType } from '../src/game/types';

const params = new URLSearchParams(location.search);
const big = Number(params.get('s') ?? 150);
const cuts = params.get('cuts') === '1';
const COLORS: Color[] = ['red', 'blue', 'green', 'prismatic'];
const CUTS: StoneType[][] = [[], ['golden'], ['golden', 'sapphire'], ['golden', 'sapphire', 'amber'], ['golden', 'sapphire', 'amber', 'prism', 'onyx']];

document.body.style.cssText = 'margin:0;background:#2a211a;color:#e8dbbd;font-family:serif';
const main = document.getElementById('sheet')!;
main.style.cssText = 'display:grid;grid-template-columns:110px repeat(4, auto);gap:10px 18px;padding:16px;align-items:center';
const cell = (html: string, size: number) => `<span style="display:inline-block;width:${size}px;height:${size}px;vertical-align:middle;margin-right:6px">${html}</span>`;
const only = params.get('only')?.split(',');
main.innerHTML = INTRINSIC_IDS.filter((innate) => !only || only.includes(innate)).map((innate, row) => {
  const name = INTRINSIC_DEFS[innate].name;
  const cols = COLORS.map((color) => {
    const enhancements = cuts ? CUTS[row % CUTS.length] : [];
    const stone = { id: `${innate}-${color}`, color, type: 'ordinary' as StoneType, intrinsic: innate, enhancements, baseValue: 10 + row * 3 };
    return `<div>${[46, 64, 76].map((size) => cell(stoneSvg(stone), size)).join('')}${cell(stoneSvg(stone, 'stone-art', big >= 100), big)}</div>`;
  }).join('');
  return `<div style="font-size:15px">${name}<br><span style="opacity:.6;font-size:12px">${INTRINSIC_DEFS[innate].rarity}</span></div>${cols}`;
}).join('');
