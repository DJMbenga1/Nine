import { roman, stoneSvg } from './art';
import { engravingMark } from './art/sigils';
import { turnPage } from './doubleTap';
import { stoneTitle } from './game/defs';
import { natureName } from './game/intrinsic';
import { formatPoints } from './game/points';
import type { ActionResult, GameState } from './game/types';

// A native modal keeps pointer and keyboard play on hold while the player
// compares the actual totals, including any bonuses lost by emptying the hand.
export function chooseOffering(game: GameState, initial: ActionResult, play: (result: ActionResult) => void) {
  const dialog = document.createElement('dialog');
  dialog.className = 'tray pyre-choice';
  dialog.setAttribute('aria-labelledby', 'pyre-title');
  dialog.addEventListener('keydown', event => event.stopPropagation());
  const points = (action: ActionResult) => formatPoints(action.score?.exact ?? action.score?.points ?? 0);
  let current = initial;
  function finish() {
    dialog.close();
    dialog.remove();
    play(current);
  }
  function show() {
    const offer = current.pyre;
    if (!offer) return finish();
    dialog.innerHTML = `<header>${engravingMark('pyre')}<h2 id="pyre-title">The Pyre</h2></header>
      <p>Each Pyre already triples the mill. Offer one red stone to raise each Pyre to ×9. The stone returns next Measure.</p>
      <button type="button" class="key gilt" autofocus>Keep my hand · +${points(current)}</button>`;
    const keep = dialog.querySelector('button')!;
    keep.onclick = finish;
    for (const line of offer.lines) {
      const group = document.createElement('fieldset');
      const legend = document.createElement('legend');
      legend.textContent = 'Mill · ' + line.points.map(pos => roman(pos + 1)).join(' – ') + ' · additional ×' + formatPoints(line.factor);
      group.append(legend);
      offer.stones.forEach(stone => {
        const next = offer.sacrifice(line.millId, stone.id);
        if (!next.ok) return;
        const slot = game.hand.findIndex(s => s.id === stone.id) + 1;
        const button = document.createElement('button');
        button.type = 'button';
        button.innerHTML = `${stoneSvg(stone)}<span>Offer ${natureName(stone)} · ${stone.baseValue} base
          <small>${slot ? `Hand ${slot}` : 'Returned stone'} · ${stoneTitle(stone)}</small></span><strong>+${points(next)}</strong>`;
        button.onclick = () => {
          current = next;
          turnPage();
          show();
        };
        group.append(button);
      });
      dialog.append(group);
    }
    if (dialog.open) keep.focus();
  }
  dialog.oncancel = event => {
    event.preventDefault();
    finish();
  };
  show();
  document.body.append(dialog);
  dialog.showModal();
}
