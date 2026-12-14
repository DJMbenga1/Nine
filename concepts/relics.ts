/*
 * The relics as objects, every one at the sizes the game shows them. Dev only; not part of the
 * game's build.
 *
 *   /concepts/relics.html                every relic drawn so far
 *   /concepts/relics.html?batch=a        one drawer (a to o)
 *   /concepts/relics.html?ids=hourglass,the-black-key
 *   /concepts/relics.html?big=200        the large size
 *
 * Each drawer's file is loaded on its own, so a drawer that does not compile breaks only its own sheet.
 */
import { drawRelic, relicMarkup, type RelicDraw } from '../src/art/relics/kit';
import { hash } from '../src/art/rough';
import { RELIC_DEFS } from '../src/game/relics';
import type { RelicId } from '../src/game/types';

const BATCHES: Record<string, string> = {
  a: 'opening-move perpetuity spirit-lantern second-life the-phoenix night-shift first-light the-tallow-candle furnace bellows the-second-sun ashes-to-ashes',
  b: 'hourglass the-pendulum pocket-watch sundial timekeeper borrowed-time yardstick counterweight needle first-principles the-lodestone the-crooked-rule',
  c: 'amplifier aftershock the-ninth-bell harmonic-crown the-returning-note the-accompanist ouroboros ouroboric-echo spindle the-invisible-thread revolving-door the-kaleidoscope',
  d: 'the-rosetta-stone the-second-draft the-open-book the-palimpsest undertome historian the-inkwell tollbook emerald-ledger smuggler the-last-word the-chromatic-testament',
  e: 'merchants-coin the-dividend the-mint fools-gold compound-interest the-silver-purse the-ashen-coin penny-pincher tax-rebate the-pawnbroker miser ransom',
  f: 'shopkeepers-favor corner-shop the-bargain crownless-fortune small-fortune the-hoarder the-collector the-curator appraiser three-pockets satchel rain-check',
  g: 'scarlet-seal indigo-seal jade-seal the-wax-seal the-black-key secret-passage the-unclosed-door vault event-horizon cabinet the-keystone courier',
  h: 'gilded-lineage redoubled the-copper-crucible the-retort the-alchemical-marriage the-great-transmutation the-inverted-world the-overflowing-chalice communion alchemists-eye the-unfinished-work scrap-metal',
  i: 'master-mason the-chisel the-self-cutting-burin whetstone chalk mortar the-copper-nail ancient-foundation the-junction the-single-cut the-lapidary sympathetic-cut',
  j: 'chromatic-bridge monochrome the-colorless-crown the-chromatic-funeral rainbow painter the-limners-brush colorblind crimson-harvest blue-moon the-collectors-eye the-prodigy',
  k: 'twin-crown crown-of-rings empty-throne kings-decree royal-blood the-wild-court the-empty-seat trinity threefold-pact brotherhood the-inheritance the-unadorned',
  l: 'traveler the-long-road pilgrim the-worn-sandal the-cartographer crossroads outer-watch ferryman the-procession low-tide springboard the-wandering-sigil',
  m: 'the-hermit isolation looking-glass hall-of-mirrors haunted-ground last-rites the-undertaker the-sacrificial-altar offering devils-contract double-or-nothing gambler',
  n: 'apprentice scavenger butcher common-man foundling survivor the-changeling the-menagerie sleight-of-hand empty-sleeve steady-hand glass-house',
  o: 'architects-seal the-grand-design the-tripod the-unremarkable the-unplayed the-wastebasket understudy bookends backstage architect the-broken-circle the-living-board',
};

const params = new URLSearchParams(location.search);
const big = Number(params.get('big') ?? 160);
const batch = params.get('batch');
const named = params.get('ids')?.split(',') as RelicId[] | undefined;
const drawerOf = (id: string) => Object.keys(BATCHES).find((key) => BATCHES[key].split(' ').includes(id))!;
const letters = named ? [...new Set(named.map(drawerOf))] : batch ? [batch] : Object.keys(BATCHES);
const ids = (named ?? letters.flatMap((key) => BATCHES[key].split(' '))) as RelicId[];

const drawings: Partial<Record<RelicId, RelicDraw>> = {};
for (const key of letters) {
  try {
    const mod = await import(`../src/art/relics/${key}.ts`);
    Object.assign(drawings, mod.DRAWINGS);
  } catch (error) {
    document.body.insertAdjacentHTML('afterbegin', `<p style="color:#ecd08a">Drawer ${key} did not load: ${String(error)}</p>`);
  }
}
const art = (id: RelicId, seed = 0) => {
  const draw = drawings[id];
  if (!draw) return '';
  const rarity = RELIC_DEFS[id].rarity;
  const tilt = seed ? ((hash(`${id}:${seed}`) % 1000) / 1000 - 0.5) * 9 : 0;
  return relicMarkup(drawRelic(draw, hash(`relic:${id}`), rarity), rarity, tilt, id);
};
const shown = batch || named ? ids : ids.filter((id) => drawings[id]);

const style = document.createElement('style');
style.textContent = `
  body { margin: 0; background: #2a211a; color: #e8dbbd; font-family: Georgia, serif; }
  #sheet { display: grid; grid-template-columns: 190px auto auto auto; gap: 14px 22px; padding: 18px; align-items: center; }
  .name b { display: block; font-size: 15px; font-weight: 400; }
  .name i { font-size: 12px; opacity: 0.65; }
  .name em { display: block; font-size: 11px; opacity: 0.5; font-style: normal; }
  .drawer { display: flex; gap: 10px; align-items: center; padding: 8px 12px; background: #17120d; box-shadow: 0 0 0 3px #b38a3e, 0 0 0 4px #17120d; }
  .drawer span { display: block; }
  .drawer svg, .card svg { width: 100%; height: 100%; display: block; overflow: visible; }
  .relic-object .hollow { display: none; }
  .drawer .relic-object .hollow { display: inline; }
  .drawer.small .relic-object .fine { display: none; }
  .card { width: ${big}px; height: ${big}px; padding: 10px; background: #3b2a1d; box-shadow: inset 0 0 0 2px #17120d; }
  .old { width: 52px; height: 54px; }
`;
document.head.append(style);

const cell = (svg: string, size: number) => `<span style="width:${size}px;height:${size}px">${svg}</span>`;
document.getElementById('sheet')!.innerHTML = shown.map((id) => {
  const def = RELIC_DEFS[id];
  return `<div class="name"><b>${def.name}</b><i>${def.rarity}</i><em>${id}${drawings[id] ? '' : ' · not drawn yet'}</em></div>
    <div class="drawer small">${cell(art(id), 23)}${cell(art(id), 32)}</div>
    <div class="drawer">${cell(art(id), 52)}${cell(art(id, 3), 52)}</div>
    <div class="card">${art(id, 7)}</div>`;
}).join('');
