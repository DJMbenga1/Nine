import { roman, stoneSvg } from './art';
import { INTRINSIC_DEFS, intrinsicOf } from './game/intrinsic';
import { formatPoints } from './game/points';
import type { ActionResult, InvestmentOffer } from './game/types';

/** One prompt per scoring step, including Doubles and several eligible stones. */
export function chooseInvestment(offer: InvestmentOffer, result: ActionResult, play: (choice: ActionResult) => void) {
  const { stones, money } = offer;
  const many = stones.length > 1;
  const verb = offer.factor === 3 ? 'triple' : 'double';
  const selected = new Set<string>(many ? [] : [stones[0].stone.id]);
  const dialog = document.createElement('dialog');
  dialog.className = 'malachite-choice';
  dialog.setAttribute('aria-labelledby', 'investment-title');
  dialog.setAttribute('aria-describedby', 'investment-rule');
  dialog.innerHTML = `
    <header><span>Once per stone per Measure</span><h2 id="investment-title">Malachite</h2></header>
    <p id="investment-rule">${many
      ? 'Permanently ' + verb + ' the selected base values for $' + offer.price + ' per stone.'
      : 'Permanently ' + verb + ' this stone’s base value?'}</p>
    <div class="investment-stones"></div>
    <div class="investment-income" hidden></div>
    <div class="investment-purse" aria-live="polite"></div>
    <footer><button type="button" class="pass" autofocus>Pass</button><button type="button" class="invest"></button></footer>`;
  const list = dialog.querySelector<HTMLElement>('.investment-stones')!;
  const gains = result.score?.money ?? [];
  const earned = gains.reduce((sum, gain) => sum + gain.amount, 0);
  if (earned > 0) {
    const income = dialog.querySelector<HTMLElement>('.investment-income')!;
    const sources = [...new Set(gains.map(gain => gain.source))];
    const from = sources.length > 2 ? 'this move' : sources.join(' and ');
    income.textContent = `Purse $${money - earned} + $${earned} from ${from} = $${money}`;
    income.hidden = false;
  }
  const purse = dialog.querySelector<HTMLElement>('.investment-purse')!;
  const pay = dialog.querySelector<HTMLButtonElement>('.invest')!;
  const pass = dialog.querySelector<HTMLButtonElement>('.pass')!;
  const cards = stones.map(({ stone, position }) => {
    const card = document.createElement(many ? 'button' : 'div');
    const nature = intrinsicOf(stone);
    const name = nature === 'malachite' ? stone.color : INTRINSIC_DEFS[nature].name;
    card.className = 'investment-stone';
    card.innerHTML = `${stoneSvg(stone, 'investment-gem', true)}
      <span><small>${name} · Point ${roman(position + 1)}</small>
      <b>${formatPoints(stone.baseValue)} <i>→</i> <em>${formatPoints(stone.baseValue * offer.factor)}</em></b></span>`;
    if (card instanceof HTMLButtonElement) {
      card.type = 'button';
      card.onclick = () => {
        if (selected.has(stone.id)) selected.delete(stone.id);
        else selected.add(stone.id);
        update();
      };
    }
    list.append(card);
    return card;
  });
  function update() {
    const cost = selected.size * offer.price;
    cards.forEach((card, i) => {
      if (!(card instanceof HTMLButtonElement)) return;
      const picked = selected.has(stones[i].stone.id);
      card.setAttribute('aria-pressed', String(picked));
      card.disabled = !picked && money - cost < offer.price;
    });
    purse.innerHTML = earned > 0
      ? `<span>After investment</span> <b>$${money - cost}</b>`
      : `<span>Purse</span> <b>$${money} <i>→</i> $${money - cost}</b>`;
    pay.textContent = cost ? 'Invest $' + cost : 'Invest';
    pay.disabled = cost === 0;
  }
  function finish(choice: ActionResult) {
    if (!dialog.open) return;
    dialog.close();
    dialog.remove();
    play(choice);
  }
  pay.onclick = () => {
    const purchased = offer.invest([...selected]);
    if (purchased) finish(purchased);
  };
  pass.onclick = () => finish(result);
  dialog.oncancel = event => {
    event.preventDefault();
    finish(result);
  };
  dialog.addEventListener('keydown', event => event.stopPropagation());
  update();
  document.body.append(dialog);
  dialog.showModal();
}
