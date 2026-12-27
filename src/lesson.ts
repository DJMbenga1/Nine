import { punchDie, stencilPlate } from './art/bench';
import { lessonStep } from './game/lessonSteps';
import { relicMedallion } from './art/sigils';
import { createRun, grantRelic, setSchedule } from './game/game';
import { RELIC_DEFS } from './game/defs';
import type { GameState, RelicId } from './game/types';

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

interface LessonHint {
  text: string;
  points?: number[];
  chooseBlue?: boolean;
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
  if (step.kind === 'discard')
    return { text: 'You need another blue stone. Select a stone and press Discard to draw a replacement.' };
  if (step.kind === 'move') {
    return { points: [step.from, step.to], text: step.from === 1
      ? 'Slide the middle blue stone inward to the ring. Breaking a mill costs no points.'
      : 'Slide it back to score the line again. This formation is a Restoration.' };
  }

  const points = step.points;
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
  if (!points.includes(2))
    return { text: 'Place blue stones on the rings. Save the top right corner for the Double Mill.', points, chooseBlue };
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

export function workshopLesson(done: () => void) {
  const dialog = document.createElement('dialog');
  dialog.className = 'lesson-sheet lesson-workshop';
  dialog.setAttribute('aria-labelledby', 'workshop-lesson-title');
  dialog.innerHTML = `
    <div class="gift-head"><span>The First Lesson</span><i>Before Measure II</i></div>
    <div class="lesson-pages" tabindex="0" autofocus>
      <h2 id="workshop-lesson-title">The Workshop</h2>
      <p>Spend coins between Measures or save them for later. The wares change each visit.</p>
      <div class="lesson-wares">
        <div>${relicMedallion('first-principles')}<p><strong>Relic</strong> A tool you keep on your rack. The Compasses added 30 points to your Simple Mill.</p></div>
        <div>${punchDie('ruby')}<p><strong>Inscription</strong> A mark that travels with one stone. Growth adds 10 to that stone’s value each time it scores.</p></div>
        <div>${stencilPlate('gilded')}<p><strong>Engraving</strong> A mark that stays on a board point. Coffer pays you $2 whenever a stone scores there.</p></div>
      </div>
      <p>Buy stones for your bag or use services to change them. Practice or study a formation to raise its bonus. Choose one free relic when you leave.</p>
    </div>
    <button type="button" class="key gift-back"><span>Browse the Workshop</span></button>`;
  dialog.querySelector('button')!.onclick = () => dialog.close();
  showLessonDialog(dialog, done);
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
