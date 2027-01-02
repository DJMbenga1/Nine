import { punchDie, stencilPlate } from './art/bench';
import { miniFace } from './art/face';
import { engravingMark, relicMedallion } from './art/sigils';
import { stoneSvg } from './art/stones';
import { boardOf } from './game/board';
import { createRun, grantEngraving, grantRelic, setSchedule, upgradeStone } from './game/game';
import { ENGRAVING_DEFS, RELIC_DEFS, STONE_DEFS } from './game/defs';
import { natureName } from './game/intrinsic';
import { lessonStep } from './game/lessonSteps';
import { justOpened } from './doubleTap';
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
const lessonPoints = ['top left', 'top middle', 'top right', 'middle right', 'bottom right'];

export function workshopStep(g: GameState) {
  if (!g.lesson || g.lesson.workshopSeen || g.round !== 1 || g.phase !== 'shop') return null;
  if (!g.lesson.workshop) return 'stone';
  return g.lesson.workshop.point == null ? 'point' : 'recap';
}

const inscriptions = ['ruby', 'golden'] as const;
const engravings = ['gilded', 'infusion'] as const;

export function inscribeLessonStone(g: GameState, id: string, inscription: typeof inscriptions[number] = 'ruby'): GameState {
  if (workshopStep(g) !== 'stone' || !g.bag.some(s => s.id === id && s.color === 'blue')) return g;
  return {
    ...upgradeStone(g, id, inscription),
    reserved: [id],
    lesson: { ...g.lesson, workshop: { stone: id, inscription } },
  };
}

export function engraveLessonPoint(g: GameState, point: number, engraving: typeof engravings[number] = 'gilded'): GameState {
  const workshop = g.lesson?.workshop;
  if (!workshop || workshopStep(g) !== 'point' || !Number.isInteger(point) || point < 0 || point >= lessonPoints.length) return g;
  return {
    ...grantEngraving(g, point, engraving),
    lesson: { ...g.lesson, workshop: { ...workshop, point, engraving } },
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
  const inscription = STONE_DEFS[g.lesson.workshop?.inscription ?? 'ruby'].name;
  if (step.kind === 'discard') {
    if (g.bag.some(s => s.id === g.lesson?.workshop?.stone))
      return { text: 'Your inscribed stone is still in the bag. Discard a stone to draw again.' };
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
    const text = selected ? `Place your ${inscription} stone on a ring. It will ${g.lesson.workshop?.inscription !== 'golden' ? 'grow' : 'earn money'} when the Double Mill scores.`
      : `Choose the ${inscription} stone you inscribed in the Workshop. It’s in slot ${growthIndex + 1}.`;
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
      return { text: `${inscription} is in place. ${ENGRAVING_DEFS[sample.engraving ?? 'gilded'].name} is at the ${lessonPoints[sample.point]}. Fill the rings with blue.`, points, chooseBlue };
    return { text: 'Place blue stones on the rings. Save the top right corner for the Double Mill.', points, chooseBlue };
  }
  const effect = g.lesson.gift === 'twin-crown' ? 'Twin Crown multiplies both lines by four.'
    : g.lesson.gift === 'opening-move' ? 'The First Ember triples both lines.'
    : g.lesson.gift === 'master-mason' ? 'The Mason’s Mark raises both middle stones by 5.'
    : 'One stone closes both lines.';
  return { text: 'Fill the corner with blue. ' + effect, points, chooseBlue };
}

function showLessonDialog(dialog: HTMLDialogElement, done?: () => void, answered = () => true) {
  dialog.onkeydown = e => e.stopPropagation();
  dialog.onkeyup = e => e.stopPropagation();
  dialog.toggleAttribute('data-locked', !answered());
  // A phone's back gesture, done twice, closes a dialog even when its cancel event is refused.
  // A sheet still waiting for its answer opens again as it was.
  dialog.onclose = () => {
    if (!answered()) return dialog.showModal();
    dialog.remove();
    done?.();
  };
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
  if (sample?.inscription === 'golden') {
    const paid = score.money.find(g => g.source === STONE_DEFS.golden.name && g.stoneId === sample.stone);
    if (paid?.position != null) effects.gilded = { point: paid.position, amount: paid.amount };
  } else if (grown && grown.position != null && inscription) {
    const other = grown.sources.filter(s => s !== inscription);
    effects.growth = { point: grown.position, before: grown.before, after: grown.after, amount: inscription.amount, other };
  }
  if (sample?.point != null && sample.engraving === 'infusion') {
    const gain = growth.find(s => s.position === sample.point)?.sources.find(s => s.label === ENGRAVING_DEFS.infusion.name);
    if (gain) effects.infusion = { point: sample.point, amount: gain.amount };
  } else if (sample?.point != null) {
    const paid = score.money.filter(g => g.source === ENGRAVING_DEFS.gilded.name && g.position === sample.point);
    const amount = paid.reduce((n, g) => n + g.amount, 0);
    if (amount > 0) effects.coffer = { point: sample.point, amount };
  }
  return effects.relic || effects.growth || effects.gilded || effects.infusion || effects.coffer ? effects : undefined;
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
      `<span>${lessonPoints[s.point]} <b>+${fullPoints(s.amount)}</b> (now ${fullPoints(s.after)})</span>`);
    text = `<strong>${def.name} · Relic</strong>Each line’s middle stone gained permanent base value.
      <span class="lesson-tally">${stones.join('')}</span>`;
  } else {
    text = `<strong>${def.name} · +${fullPoints(relic.amount)} before multipliers</strong>${def.effect}`;
  }
  return `<div class="lesson-relic">${relicMedallion(relic.id)}<p>${text}</p></div>`;
}

export function showLessonEffects({ growth, gilded, coffer, infusion, relic }: LessonEffects, done: () => void) {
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
          Your stone at the ${lessonPoints[growth.point]} grew from <b>${growth.before} to ${growth.after}</b>.<span class="lesson-extra"></span></p></div>` : ''}
        ${gilded ? `<div>${punchDie('golden')}<p><strong>Gilded · +$${gilded.amount}</strong>
          Your inscribed stone earned money at the ${lessonPoints[gilded.point]}.</p></div>` : ''}
        ${infusion ? `<div>${stencilPlate('infusion')}<p><strong>Infusion · +${infusion.amount} base value</strong>
          The stone on the ${lessonPoints[infusion.point]} point keeps this gain when it moves.</p></div>` : ''}
        ${coffer ? `<div>${stencilPlate('gilded')}<p><strong>Coffer · +$${coffer.amount}</strong>
          The ${lessonPoints[coffer.point]} point paid <b>$${coffer.amount}</b> into your purse.</p></div>` : ''}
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

  function option(index: number, art: string, name: string, benefit: string) {
    return `<label><input type="radio" name="mark" value="${index}">${art}
      <span><strong>${name}</strong>${benefit}</span></label>`;
  }

  let body: string;
  if (step === 'stone') {
    const stones = blues.map((s, i) => `
      <button type="button" class="sample-stone" value="${i}" aria-pressed="false"
        aria-label="Blue ${natureName(s)} ${i + 1}, value ${s.baseValue}">
        ${stoneSvg(s)}<span>${natureName(s)} · ${s.baseValue}</span>
      </button>`).join('');
    body = `
      <h2 id="workshop-lesson-title">Choose an inscription</h2>
      <div class="sample-marks" role="group" aria-label="Inscriptions">
        ${inscriptions.map((id, i) => option(i, punchDie(id), STONE_DEFS[id].name, id === 'golden' ? 'Earn money' : 'Grow in value')).join('')}
      </div>
      <p>Choose a blue stone to inscribe for free.</p>
      <div class="sample-stones" role="group" aria-label="Your blue stones">${stones}</div>`;
  } else if (step === 'point') {
    const board = boardOf(g.boardId);
    const seats = board.points.map(({ id, x, y }) => {
      const style = `left:${x}%;top:${y}%`;
      if (!lessonPoints[id]) return `<i style="${style}"></i>`;
      return `<button type="button" value="${id}" style="${style}" aria-pressed="false"
        aria-label="Engrave the ${lessonPoints[id]} point"></button>`;
    }).join('');
    body = `
      <h2 id="workshop-lesson-title">Choose an engraving</h2>
      <div class="sample-marks" role="group" aria-label="Engravings">
        ${engravings.map((id, i) => option(i, stencilPlate(id), ENGRAVING_DEFS[id].name, id === 'infusion' ? 'Grow in value' : 'Earn money')).join('')}
      </div>
      <p>Choose a ring to engrave for free.</p>
      <div class="sample-board board-${board.id}" role="group" aria-label="Double Mill points">${miniFace(board)}${seats}</div>`;
  } else {
    if (point == null) return;
    const inscription = STONE_DEFS[sample?.inscription ?? 'ruby'];
    const engraving = ENGRAVING_DEFS[sample?.engraving ?? 'gilded'];
    body = `
      <h2 id="workshop-lesson-title">How your marks work</h2>
      <div class="lesson-wares">
        <div>${marked ? stoneSvg(marked) : punchDie(inscription.type)}<p><strong>${inscription.name} · Inscription</strong>
          This mark travels with your blue stone. ${inscription.type === 'ruby'
            ? 'Each time it scores, its base value rises by 10 for the rest of the Attempt.' : inscription.ability}</p></div>
        <div>${stencilPlate(engraving.id)}<p><strong>${engraving.name} · Engraving</strong>
          This mark stays at the ${lessonPoints[point]} and works for any stone there. ${engraving.effect}</p></div>
        <div>${relicMedallion('first-principles')}<p><strong>Relic</strong> The Compasses hang on your rack. They added 30 points to your Simple Mill.</p></div>
      </div>
      <p>Both marks last for this Attempt. Both can take effect in one mill, even on different stones. Choose a free relic when you leave.</p>`;
  }
  const label = step === 'stone' ? 'Inscribe stone' : step === 'point' ? 'Engrave point' : 'Browse the Workshop';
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
    let target: number | undefined;
    let mark: number | undefined;
    function update() {
      if (mark == null || target == null) return;
      next = step === 'stone' ? inscribeLessonStone(g, blues[target].id, inscriptions[mark])
        : engraveLessonPoint(g, target, engravings[mark]);
      confirm.disabled = next === g;
    }
    for (const radio of dialog.querySelectorAll<HTMLInputElement>('input[name="mark"]')) {
      radio.onchange = () => {
        mark = Number(radio.value);
        if (step === 'point') {
          for (const button of choices) button.innerHTML = engravingMark(engravings[mark]);
        }
        update();
      };
    }
    for (const button of choices) {
      button.onclick = () => {
        target = Number(button.value);
        for (const other of choices) other.setAttribute('aria-pressed', String(other === button));
        update();
      };
    }
  }
  // The last page needs no choice, so its key already answers under the finger that pressed Engrave point.
  let answered = step === 'recap';
  const fresh = justOpened();
  confirm.onclick = e => {
    if (step === 'recap' && fresh(e)) return;
    answered = true;
    dialog.close();
  };
  showLessonDialog(dialog, () => apply(next), () => answered);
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
