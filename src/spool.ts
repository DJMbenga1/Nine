import { relicMedallion } from './art';
import { formatPoints } from './game/points';
import type { ActionResult } from './game/types';

/** Choose between two complete resolutions of the same move, before investing. */
export function offerSpool(step: ActionResult, play: (result: ActionResult) => void) {
  const offer = step.spool;
  if (!offer) return play(step);
  const replay = offer.unwind();
  const count = replay.score?.spool?.length;
  if (!replay.ok || !count) return play(step);
  const dialog = document.createElement('dialog');
  dialog.className = 'malachite-choice spool-choice';
  dialog.setAttribute('aria-labelledby', 'spool-title');
  const points = (choice: ActionResult) => formatPoints(choice.score!.exact ?? choice.score!.points);
  dialog.innerHTML = `
    <header><span>Once per Measure</span><h2 id="spool-title">Ariadne’s Spool</h2></header>
    <div class="spool-object">${relicMedallion('ariadnes-spool')}</div>
    <p>Replay all ${offer.size} connected mills ${offer.size >= 4 ? 'twice' : 'once'}.
      ${offer.size < 4 ? 'At 4 mills, each replays twice.' : ''}</p>
    <footer>
      <button type="button" class="pass" autofocus>${step.outcome || step.replayed ? 'Pass' : 'Save for later'}<small>${points(step)} points</small></button>
      <button type="button" class="unwind">${count} replays<small>${points(replay)} points</small></button>
    </footer>`;
  function finish(choice: ActionResult) {
    dialog.close();
    dialog.remove();
    play(choice);
  }
  dialog.querySelector<HTMLButtonElement>('.pass')!.onclick = () => finish(step);
  dialog.querySelector<HTMLButtonElement>('.unwind')!.onclick = () => finish(replay);
  dialog.oncancel = event => { event.preventDefault(); finish(step); };
  dialog.addEventListener('keydown', event => event.stopPropagation());
  document.body.append(dialog);
  dialog.showModal();
}
