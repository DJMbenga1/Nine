import { punchDie, stencilPlate } from './art/bench';
import { miniFace } from './art/face';
import { engravingMark, relicMedallion } from './art/sigils';
import { stoneSvg } from './art/stones';
import { boardOf } from './game/board';
import { createRun, grantEngraving, grantRelic, setSchedule, upgradeStone } from './game/game';
import { ENGRAVING_DEFS, RELIC_DEFS, STONE_DEFS } from './game/defs';
import { natureName } from './game/intrinsic';
import { lessonStep } from './game/lessonSteps';
import { fullPoints } from './game/points';
import type { ActionResult, ActionScore, GameState, LessonEffects, RelicId } from './game/types';
import type { Beat, Growth } from './reckoning';

// This deal has three plain blue stones, then four blue stones in II if nothing is bought.
export function firstLesson(): GameState {
  const game = grantRelic(createRun(1189122, { keepsakes: false }), 'first-principles');
  return { ...setSchedule(game, ['empty-hand']), startingRelic: 'first-principles', lesson: {} };
}

const gifts: RelicId[] = ['twin-crown', 'opening-move', 'master-mason', 'ancient-foundation', 'mortar', 'the-unremarkable'];
export function lessonOffers(game: GameState): RelicId[] {
  if (!game.lesson || game.lesson.gift || game.round !== 1 || game.phase !== 'shop') return [];
  return gifts.filter(id => !game.relics.includes(id)).slice(0, 3);
}

export function acceptGift(game: GameState, id: RelicId): GameState {
  if (!lessonOffers(game).includes(id)) return game;
  return { ...grantRelic(game, id), lesson: { ...game.lesson, gift: id } };
}

// Free samples use the same permanent marks as paid wares. Keep the first
// visit's stock and coins intact, and checkpoint each cut before the next one.
const cofferPoints = ['top left', 'top middle', 'top right', 'middle right', 'bottom right'];

export function workshopStep(g: GameState) {
  if (!g.lesson || g.lesson.workshopSeen || g.round !== 1 || g.phase !== 'shop') return null;
  if (!g.lesson.workshop) return 'stone';
  return g.lesson.workshop.point == null ? 'point' : 'recap';
}

export function inscribeLessonStone(g: GameState, id: string): GameState {
  if (workshopStep(g) !== 'stone' || !g.bag.some(s => s.id === id && s.color === 'blue')) return g;
  return {
    ...upgradeStone(g, id, 'ruby'),
    reserved: [id],
    lesson: { ...g.lesson, workshop: { stone: id } },
  };
}

export function engraveLessonPoint(g: GameState, point: number): GameState {
  const workshop = g.lesson?.workshop;
  if (!workshop || workshopStep(g) !== 'point' || !Number.isInteger(point) || point < 0 || point >= cofferPoints.length) return g;
  return {
    ...grantEngraving(g, point, 'gilded'),
    lesson: { ...g.lesson, workshop: { ...workshop, point } },
  };
}

interface LessonHint {
  text: string;
  points?: number[];
  chooseBlue?: boolean;
  growthIndex?: number;
  openLedger?: boolean;
}

export function lessonHint(g: GameState, selectedHand: number | null = null): LessonHint | null {
  if (!g.lesson || g.phase !== 'playing' || g.round > 3) return null;
  if (g.round === 3) {
    if (g.roundMills || !g.bag.length || g.memory.discards?.length) return null;
    return { text: 'The Empty Hand leaves three slots. To draw a replacement, select a stone and press Discard. It costs one action.' };
  }
  const step = lessonStep(g);
  if (!step) {
    if (g.round === 2 && g.roundDoubles && g.roundMills === 2)
      return { text: 'Double Mill! Play freely now. Restore a line to score again and reach the target.' };
    return null;
  }
  if (step.kind === 'ledger') {
    return { openLedger: true, text: step.formation === 'simple'
      ? 'Formations are scoring patterns. Start with a Simple Mill.'
      : 'Find the Double Mill. One stone will score two lines.' };
  }
  if (step.kind === 'discard') {
    if (g.bag.some(s => s.id === g.lesson?.workshop?.stone))
      return { text: 'Your Growth stone is still in the bag. Discard a stone to draw again.' };
    return { text: 'You need another blue stone. Select a stone and press Discard to draw a replacement.' };
  }
  if (step.kind === 'move') {
    return { points: [step.from, step.to], text: step.from === 1
      ? 'Slide the middle blue stone inward to the ring. Breaking a mill costs no points.'
      : 'Slide it back to score the line again. This formation is a Restoration.' };
  }

  const points = step.points;
  if (step.stone) {
    const growthIndex = g.hand.findIndex(s => s.id === step.stone);
    const selected = selectedHand === growthIndex;
    const text = selected ? 'Place your Growth stone on a ring. It will grow when the Double Mill scores.'
      : `Choose the Growth stone you inscribed in the Workshop. It’s in slot ${growthIndex + 1}.`;
    return { text, points, growthIndex, chooseBlue: !selected };
  }
  const chooseBlue = selectedHand == null || g.hand[selectedHand]?.color !== 'blue';
  if (selectedHand != null && chooseBlue)
    return { text: 'Choose a blue stone for the marked line.', points, chooseBlue };
  if (g.round === 1) {
    const text = !chooseBlue ? 'Place the blue stone on a ringed point along the top edge.'
      : points.length === 3 ? 'Choose a blue stone. Three of one color in a straight line make a mill.'
      : points.length === 2 ? 'Choose another blue stone for the top edge.'
      : 'One more blue stone will complete your Simple Mill.';
    return { text, points, chooseBlue };
  }
  if (!points.includes(2)) {
    const sample = g.lesson.workshop;
    if (sample && sample.point != null && points.length === 3 && g.board.some(s => s?.id === sample.stone))
      return { text: `Growth is in place. Coffer is at the ${cofferPoints[sample.point]}. Fill the rings with blue.`, points, chooseBlue };
    return { text: 'Place blue stones on the rings. Save the top right corner for the Double Mill.', points, chooseBlue };
  }
  const effect = g.lesson.gift === 'twin-crown' ? 'Twin Crown multiplies both lines by four.'
    : g.lesson.gift === 'opening-move' ? 'The First Ember triples both lines.'
    : g.lesson.gift === 'master-mason' ? 'The Mason’s Mark raises both middle stones by 5.'
    : 'One stone closes both lines.';
  return { text: 'Fill the corner with blue. ' + effect, points, chooseBlue };
}

function showLessonDialog(dialog: HTMLDialogElement, done?: () => void) {
  dialog.onkeydown = e => e.stopPropagation();
  dialog.onkeyup = e => e.stopPropagation();
  dialog.onclose = () => { dialog.remove(); done?.(); };
  document.body.append(dialog);
  dialog.showModal();
}

function giftEffect(id: RelicId, score: ActionScore, growth: readonly Growth[]): LessonEffects['relic'] {
  if (!score.relics.includes(id)) return;
  if (id === 'twin-crown' || id === 'opening-move') {
    // Measure II has no Omen penalties. Remove just this factor from the
    // finished lines so every other multiplier stays in both scores.
    const lines = score.mills.flatMap(mill => {
      const hit = mill.multipliers.find(m => m.relic === id);
      return hit ? [{ millId: mill.millId, before: mill.total / hit.factor, factor: hit.factor, after: mill.total }] : [];
    });
    if (lines.length) return { id, lines };
  } else if (id === 'master-mason') {
    const stones = growth.flatMap(stone => {
      const hit = stone.sources.find(s => s.label === RELIC_DEFS[id].name);
      return hit && stone.position != null ? [{ point: stone.position, amount: hit.amount, after: stone.after }] : [];
    });
    if (stones.length) return { id, stones: stones.sort((a, b) => a.point - b.point) };
  } else if (id === 'ancient-foundation' || id === 'mortar' || id === 'the-unremarkable') {
    // These can replace an offer the player already owns. They add points
    // before multipliers, either to a stone or directly to its line.
    const adds = score.mills.flatMap(mill => [...mill.flats, ...mill.parts.flatMap(part => part.relicAdds ?? [])]);
    const amount = adds.reduce((sum, add) => sum + (add.relic === id ? add.amount : 0), 0);
    if (amount) return { id, amount };
  }
}

/** Read the chosen relic and marks from this scoring action. The same stone
 * may also be a Pearl, and the purse may include a whole Measure's reward. */
export function lessonEffects(prior: GameState, { score }: ActionResult, beats: readonly Beat[]): LessonEffects | undefined {
  if (!prior.lesson || prior.round !== 2 || prior.roundMills || !score?.double) return;
  const { gift, workshop: sample } = prior.lesson;
  const effects: LessonEffects = {};
  const growth = beats.find(b => b.kind === 'growth')?.stones ?? [];
  if (gift) effects.relic = giftEffect(gift, score, growth);
  const grown = growth.find(s => s.stoneId === sample?.stone);
  const inscription = grown?.sources.find(s => s.label === STONE_DEFS.ruby.name);
  if (grown && grown.position != null && inscription) {
    const other = grown.sources.filter(s => s !== inscription);
    effects.growth = { point: grown.position, before: grown.before, after: grown.after, amount: inscription.amount, other };
  }
  if (sample?.point != null) {
    const paid = score.money.filter(g => g.source === ENGRAVING_DEFS.gilded.name && g.position === sample.point);
    const amount = paid.reduce((n, g) => n + g.amount, 0);
    if (amount > 0) effects.coffer = { point: sample.point, amount };
  }
  return effects.relic || effects.growth || effects.coffer ? effects : undefined;
}

function giftRecap(relic: NonNullable<LessonEffects['relic']>) {
  const def = RELIC_DEFS[relic.id];
  let text: string;
  if ('lines' in relic) {
    const reason = relic.id === 'twin-crown' ? 'Your relic multiplied both lines because you closed them together.'
      : 'Your relic multiplied both lines on your first score this Measure.';
    const extra = relic.lines.reduce((sum, line) => sum + line.after - line.before, 0);
    const lines = relic.lines.map(line =>
      `<span>${line.millId === 0 ? 'Top' : 'Right'} ${fullPoints(line.before)} × ${fullPoints(line.factor)} = <b>${fullPoints(line.after)}</b></span>`);
    text = `<strong>${def.name} · +${fullPoints(extra)} points</strong>${reason}
      <span class="lesson-tally">${lines.join('')}</span>`;
  } else if ('stones' in relic) {
    const stones = relic.stones.map(s =>
      `<span>${cofferPoints[s.point]} <b>+${fullPoints(s.amount)}</b> (now ${fullPoints(s.after)})</span>`);
    text = `<strong>${def.name} · Relic</strong>Each line’s middle stone gained permanent base value.
      <span class="lesson-tally">${stones.join('')}</span>`;
  } else {
    text = `<strong>${def.name} · +${fullPoints(relic.amount)} before multipliers</strong>${def.effect}`;
  }
  return `<div class="lesson-relic">${relicMedallion(relic.id)}<p>${text}</p></div>`;
}

export function showLessonEffects({ growth, coffer, relic }: LessonEffects, done: () => void) {
  const dialog = document.createElement('dialog');
  dialog.className = 'lesson-sheet lesson-effects';
  dialog.setAttribute('aria-labelledby', 'lesson-effects-title');
  dialog.setAttribute('aria-describedby', 'lesson-effects-detail');
  dialog.innerHTML = `
    <div class="gift-head"><span>The First Lesson</span><i>Measure II</i></div>
    <div class="lesson-pages" tabindex="0" autofocus>
      <h2 id="lesson-effects-title">Your Double Mill</h2>
      <div class="lesson-wares" id="lesson-effects-detail">
        ${relic ? giftRecap(relic) : ''}
        ${growth ? `<div>${punchDie('ruby')}<p><strong>Growth · +${growth.amount} base value</strong>
          Your stone at the ${cofferPoints[growth.point]} grew from <b>${growth.before} to ${growth.after}</b>.
          It keeps that value when it moves.<span class="lesson-extra"></span></p></div>` : ''}
        ${coffer ? `<div>${stencilPlate('gilded')}<p><strong>Coffer · +$${coffer.amount}</strong>
          The ${cofferPoints[coffer.point]} point paid <b>$${coffer.amount}</b> into your purse. Any stone that scores there can earn it again.</p></div>` : ''}
      </div>
    </div>
    <button type="button" class="key gift-back"><span>Continue</span></button>`;
  if (growth?.other.length) {
    dialog.querySelector('.lesson-extra')!.textContent =
      'That includes ' + growth.other.map(s => `${s.label} +${s.amount}`).join(' and ') + '.';
  }
  dialog.querySelector('button')!.onclick = () => dialog.close();
  showLessonDialog(dialog, done);
}

/** Each sheet selects a real target, then confirms the cut. The next paint
 * opens the following sheet, including after resuming partway through. */
export function workshopLesson(g: GameState, apply: (next: GameState) => void) {
  const step = workshopStep(g);
  if (!step) return;
  const sample = g.lesson?.workshop;
  const blues = g.bag.filter(s => s.color === 'blue');
  const marked = blues.find(s => s.id === sample?.stone);
  const point = sample?.point;
  const dialog = document.createElement('dialog');
  dialog.className = 'lesson-sheet lesson-workshop';
  dialog.setAttribute('aria-labelledby', 'workshop-lesson-title');

  let body: string;
  if (step === 'stone') {
    const stones = blues.map((s, i) => `
      <button type="button" class="sample-stone" value="${i}" aria-pressed="false"
        aria-label="Blue ${natureName(s)} ${i + 1}, value ${s.baseValue}">
        ${stoneSvg(s)}<span>${natureName(s)} · ${s.baseValue}</span>
      </button>`).join('');
    body = `
      <h2 id="workshop-lesson-title">Inscribe a stone</h2>
      <div class="lesson-wares"><div>${punchDie('ruby')}<p><strong>Growth · Inscription</strong>
        Choose a blue stone from your bag. Each time it scores, its value grows by 10, wherever you put it.</p></div></div>
      <div class="sample-stones" role="group" aria-label="Your blue stones">${stones}</div>
      <p>The Shopkeeper will cover both marks. You keep them for this Attempt.</p>`;
  } else if (step === 'point') {
    const board = boardOf(g.boardId);
    const seats = board.points.map(({ id, x, y }) => {
      const style = `left:${x}%;top:${y}%`;
      if (!cofferPoints[id]) return `<i style="${style}"></i>`;
      return `<button type="button" value="${id}" style="${style}" aria-pressed="false"
        aria-label="Engrave the ${cofferPoints[id]} point">${engravingMark('gilded')}</button>`;
    }).join('');
    body = `
      <h2 id="workshop-lesson-title">Engrave the board</h2>
      <div class="lesson-wares"><div>${stencilPlate('gilded')}<p><strong>Coffer · Engraving</strong>
        Pick a ring on the board. You’ll use it in your Double Mill. Any stone that scores there earns you $2.</p></div></div>
      <div class="sample-board board-${board.id}" role="group" aria-label="Double Mill points">${miniFace(board)}${seats}</div>
      <p class="sample-result">${marked ? stoneSvg(marked) : ''} Growth is on your stone. Coffer will stay on the board.</p>`;
  } else {
    if (point == null) return;
    body = `
      <h2 id="workshop-lesson-title">The Workshop</h2>
      <div class="lesson-wares">
        <div>${marked ? stoneSvg(marked) : punchDie('ruby')}<p><strong>Inscription</strong> Growth travels with your blue stone. It gains 10 in value each time it scores.</p></div>
        <div>${stencilPlate('gilded')}<p><strong>Engraving</strong> Coffer stays at the ${cofferPoints[point]}. It pays $2 even when a different stone scores there.</p></div>
        <div>${relicMedallion('first-principles')}<p><strong>Relic</strong> A tool you keep on your rack. The Compasses added 30 points to your Simple Mill.</p></div>
      </div>
      <p>Buy stones for your bag, use services to change them or study a formation to raise its bonus. You can also leave the money in your purse. Choose a free relic when you leave.</p>`;
  }
  const label = step === 'stone' ? 'Inscribe Growth' : step === 'point' ? 'Engrave Coffer' : 'Browse the Workshop';
  const progress = step === 'recap' ? 'Before Measure II' : step === 'stone' ? 'Workshop · 1 of 2' : 'Workshop · 2 of 2';
  dialog.innerHTML = `
    <div class="gift-head"><span>The First Lesson</span><i>${progress}</i></div>
    <div class="lesson-pages" tabindex="0" autofocus>${body}</div>
    <button type="button" class="key gift-back" ${step === 'recap' ? '' : 'disabled'}><span>${label}</span></button>`;
  const confirm = dialog.querySelector<HTMLButtonElement>('.gift-back')!;
  let next = g;
  if (step === 'recap') {
    next = { ...g, lesson: { ...g.lesson, workshopSeen: true } };
  } else {
    dialog.oncancel = e => e.preventDefault();
    const choices = dialog.querySelectorAll<HTMLButtonElement>('button[aria-pressed]');
    for (const button of choices) {
      button.onclick = () => {
        const index = Number(button.value);
        next = step === 'stone' ? inscribeLessonStone(g, blues[index].id) : engraveLessonPoint(g, index);
        for (const other of choices) other.setAttribute('aria-pressed', String(other === button));
        confirm.disabled = next === g;
      };
    }
  }
  confirm.onclick = () => dialog.close();
  showLessonDialog(dialog, () => apply(next));
}

export function giftDialog(game: GameState, choose: (id: RelicId) => void) {
  const dialog = document.createElement('dialog');
  dialog.className = 'lesson-sheet lesson-gift';
  dialog.setAttribute('aria-labelledby', 'gift-title');
  dialog.setAttribute('aria-describedby', 'gift-invitation');
  dialog.innerHTML = `
    <div class="gift-head"><span>The First Lesson</span><i>Before Measure II</i></div>
    <h2 id="gift-title">The Shopkeeper’s Gift</h2>
    <p id="gift-invitation">“Take one. I’ll wager you can put it to use.”</p>
    <div class="gift-wares"></div>`;
  const wares = dialog.querySelector('.gift-wares')!;
  for (const [index, id] of lessonOffers(game).entries()) {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'gift-ware';
    const relic = RELIC_DEFS[id];
    button.innerHTML = `
      <span class="gift-art" aria-hidden="true">${relicMedallion(id, index + 1)}</span>
      <span class="gift-caption"><strong>${relic.name}</strong>${relic.effect}</span>
      <span class="gift-take">Take relic</span>`;
    button.onclick = () => { dialog.close(); choose(id); };
    wares.append(button);
  }
  const back = document.createElement('button');
  back.type = 'button';
  back.className = 'key gift-back';
  back.innerHTML = '<span>Back to the Workshop</span>';
  back.onclick = () => dialog.close();
  dialog.append(back);
  showLessonDialog(dialog);
}
