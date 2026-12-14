/*
 * The Codex's pictures, at the sizes the Codex shows them, on its parchment. Dev only; not part of
 * the game's build.
 *
 *   /concepts/codex.html                         every picture, in place on a mock page
 *   /concepts/codex.html?ids=head-stones,slip-mill   only those
 *   /concepts/codex.html?big=1100                each one large as well, at that width
 *
 * Each picture's file is loaded on its own, so one that does not compile breaks only its own row.
 */
import '@fontsource/im-fell-english/400.css';
import '@fontsource/im-fell-english/400-italic.css';
import '@fontsource/im-fell-english-sc/400.css';
import '@fontsource/eb-garamond/400.css';
import '@fontsource/eb-garamond/400-italic.css';
import '@fontsource/caveat/400.css';
import '@fontsource/caveat/600.css';
import { BOX, codexSvg, type CodexArt } from '../src/art/codex/frame';
import '../src/style.css';

const ALL = [
  'head-opening', 'head-lineage', 'head-practice', 'head-stones', 'head-inscriptions', 'head-relics', 'head-boards', 'head-formations', 'head-omens',
  'emblem-philosophy', 'emblem-alchemy', 'emblem-spirit', 'slip-mill', 'slip-tenth-board', 'slip-three-views', 'closing-bell', 'closing-candle', 'closing-fires', 'closing-lamp',
  'head-settings', 'head-arrival',
];
const TITLES: Record<string, string> = {
  'head-opening': 'I. The Opening', 'head-lineage': 'II. The Lineage', 'head-practice': 'III. The Practice',
  'head-stones': 'VI. Stones and Their Natures', 'head-inscriptions': 'VII. Inscriptions, Engravings and Services',
  'head-relics': 'VIII. Relics', 'head-boards': 'IX. Boards and Devices', 'head-formations': 'X. Formations',
  'head-omens': 'XI. Omens and Afflictions', 'head-settings': 'Settings', 'head-arrival': 'Ninefold',
};
const params = new URLSearchParams(location.search);
const ids = params.get('ids')?.split(',') ?? ALL;
const big = Number(params.get('big') ?? 0);

const extra = document.createElement('style');
extra.textContent = `
  body { margin: 0; background: #2a211a; color: #e8dbbd; font-family: 'EB Garamond', Georgia, serif; overflow: auto; }
  #sheet { display: grid; gap: 26px; padding: 24px; justify-items: start; }
  .mock { width: 780px; box-sizing: border-box; padding: 26px 56px; background-color: var(--bone); background-image: var(--tex-bone); color: var(--lacquer); position: relative; }
  .mock h3 { margin: 2px 0 8px; font-family: var(--display); font-size: 25px; font-weight: 400; letter-spacing: 0.03em; color: var(--oxblood); }
  .mock p { margin: 0 0 10px; font-size: 18px; line-height: 1.5; max-width: 38em; }
  .mock .cx-head { display: block; width: min(100%, 560px); height: auto; margin: 2px auto 14px; }
  .mock .cx-emblem { display: block; width: 150px; height: auto; margin: 0 auto 6px; }
  .mock .cx-slip { position: absolute; right: -214px; top: 20px; width: 196px; height: auto; }
  .mock .tradition { border: 1px solid var(--vellum); padding: 10px 12px; width: 200px; }
  .row { display: flex; gap: 18px; align-items: start; }
  .big { background-color: var(--bone); background-image: var(--tex-bone); padding: 16px; }
  .big svg { display: block; height: auto; }
  .err { color: #ecd08a; font: 14px monospace; white-space: pre-wrap; }
  .label { font-size: 13px; opacity: 0.7; }
`;
document.head.append(extra);

const LOREM = 'Every stone has a color, red, blue or green, or now and then prismatic, which is wild and counts as any color in a mill; and a base value. Its nature is a separate thing: any nature can be found in any color. The rarer natures are set in finer bezels.';

const out: string[] = [];
for (const id of ids) {
  let markup = '';
  let art: CodexArt | null = null;
  try {
    const mod = (await import(`../src/art/codex/${id}.ts`)) as { art: CodexArt | null };
    art = mod.art;
    if (art) markup = codexSvg(id, art);
  } catch (error) {
    out.push(`<div class="err">${id}: ${String(error)}</div>`);
    continue;
  }
  const size = art ? `${BOX[art.kind].w}×${BOX[art.kind].h}, ${(markup.length / 1024).toFixed(1)} KB, ${art.manner}` : 'not drawn yet';
  const label = `<div class="label">${id} (${size})${art ? `: ${art.label}` : ''}</div>`;
  if (!art) { out.push(label); continue; }
  if (art.kind === 'head') {
    out.push(`<div>${label}<div class="mock"><h3>${TITLES[id] ?? id}</h3>${markup}<p>${LOREM}</p></div></div>`);
  } else if (art.kind === 'emblem') {
    out.push(`<div>${label}<div class="mock" style="width:300px;padding:18px"><div class="tradition">${markup}<b>The tradition</b><p style="font-size:15px">Concerned with geometry, natural law, symmetry and resonance.</p></div></div></div>`);
  } else {
    out.push(`<div>${label}<div class="mock" style="margin-right:230px"><h3>A page with a slip</h3><p>${LOREM}</p><p>${LOREM}</p>${markup}</div></div>`);
  }
  if (big) out.push(`<div class="big" style="width:${big}px">${markup.replace('<svg ', `<svg style="width:${big}px" `)}</div>`);
}
document.getElementById('sheet')!.innerHTML = out.join('');
document.documentElement.classList.add('look-new');
