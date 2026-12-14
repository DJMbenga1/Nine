/*
 * The six devices at the sizes the game shows them, on the dark of the cabinet and on a Codex page.
 * Dev only; not part of the game's build.
 *
 *   /concepts/devices.html                 all six
 *   /concepts/devices.html?ids=astrolabe   only those
 *   /concepts/devices.html?awake=1         as they look when they act
 *   /concepts/devices.html?big=400         the large size
 *
 * Each device's file is loaded on its own, so one that does not compile breaks only its own row.
 */
import { deviceMarkup, drawDevice, type DeviceDraw } from '../src/art/devices/kit';
import { hash } from '../src/art/rough';
import { INSTRUMENT_DEFS } from '../src/game/instruments';
import type { InstrumentId } from '../src/game/types';
import '../src/style.css';

const ALL: InstrumentId[] = ['astrolabe', 'carillon', 'balance', 'automaton', 'prism', 'reckoner'];
const params = new URLSearchParams(location.search);
const ids = (params.get('ids')?.split(',') ?? ALL) as InstrumentId[];
const big = Number(params.get('big') ?? 260);
const awake = params.get('awake') === '1';

const extra = document.createElement('style');
extra.textContent = `
  body { margin: 0; background: #2a211a; color: #e8dbbd; font-family: Georgia, serif; overflow: auto; }
  #sheet { display: grid; grid-template-columns: 150px auto auto auto; gap: 18px 26px; padding: 20px; align-items: center; }
  .dark { padding: 10px; background: #17120d; display: flex; gap: 14px; align-items: end; }
  .page { padding: 10px; background: #e8dbbd; display: flex; gap: 14px; align-items: end; }
  .dark span, .page span { display: block; }
  .dark svg, .page svg { width: 100%; height: 100%; display: block; overflow: visible; }
  .small .fine { display: none; }
`;
document.head.append(extra);

const rows: string[] = [];
for (const id of ids) {
  let art = '';
  try {
    const mod = (await import(`../src/art/devices/${id}.ts`)) as { draw: DeviceDraw | null };
    if (mod.draw) art = deviceMarkup(drawDevice(mod.draw, hash(`device:${id}`)), id, 'instrument-art');
  } catch (error) {
    art = `<p style="color:#ecd08a">${String(error)}</p>`;
  }
  const cell = (size: number, small = false) => `<span class="${small ? 'small' : ''}" style="width:${size}px;height:${size}px">${art}</span>`;
  rows.push(`<div><b>${INSTRUMENT_DEFS[id].name}</b><br><i style="opacity:.6;font-size:12px">${art ? '' : 'not drawn yet'}</i></div>
    <div class="dark${awake ? ' awake' : ''}">${cell(58, true)}${cell(110)}</div>
    <div class="page${awake ? ' awake' : ''}">${cell(58, true)}${cell(110)}</div>
    <div class="dark${awake ? ' awake' : ''}">${cell(big)}</div>`);
}
document.getElementById('sheet')!.innerHTML = rows.join('');
document.documentElement.classList.add('look-new');
