import { relicMedallion } from './art/sigils';
import { createRun, grantRelic, moveTargets, placementTargets, setSchedule } from './game/game';
import { RELIC_DEFS } from './game/defs';
import type { GameState, RelicId } from './game/types';

// This deal has three plain blue stones, then four blue stones in II if nothing is bought.
// Use the real draw and scoring rules so every action, including a detour, remains legal.
export function firstLesson(): GameState {
  return { ...setSchedule(createRun(210), ['empty-hand']), lesson: {} };
}

const gifts: RelicId[] = ['ouroboros', 'opening-move', 'master-mason', 'traveler', 'the-hermit', 'the-unremarkable'];
export function lessonOffers(game: GameState): RelicId[] {
  if (!game.lesson || game.lesson.gift || game.round !== 1 || game.phase !== 'shop') return [];
  return gifts.filter(id => !game.relics.includes(id)).slice(0, 3);
}

export function acceptGift(game: GameState, id: RelicId): GameState {
  if (!lessonOffers(game).includes(id)) return game;
  return { ...grantRelic(game, id), lesson: { gift: id } };
}

export function lessonHint(g: GameState): { text: string; points?: number[] } | null {
  if (!g.lesson || g.phase !== 'playing' || g.round > 3) return null;
  if (g.round === 3) return { text: g.roundMills
    ? 'Watch the action pegs. A line you’ve scored before can still earn its keep.'
    : 'The Empty Hand takes one place in your hand. Build a pair, then slide the third stone home.' };
  if (g.round === 2) {
    const gift = g.lesson.gift && RELIC_DEFS[g.lesson.gift];
    if (gift && !g.roundMills && !g.board.some(Boolean)) return { text: gift.name + ' · ' + gift.effect };
    // The upper right corner completes two lines. Withdraw this suggestion if the player
    // starts another pattern, changes the bag or cannot put a blue stone there.
    const arms = [0, 1, 3, 4];
    const missing = arms.filter(p => !g.board[p]);
    const points = missing.length ? missing : [2];
    const blue = g.hand.findIndex(s => s.color === 'blue');
    if (!g.roundMills && !g.board[2] && blue >= 0 &&
        arms.every(p => !g.board[p] || g.board[p]?.color === 'blue') &&
        arms.some(p => g.board[p]) && points.every(p => placementTargets(g, blue).includes(p))) {
      return { points, text: missing.length
        ? 'A trick for you. Set blue stones on the marked points. Leave the corner bare.'
        : 'One blue stone in the corner closes both lines. Watch the score.' };
    }
    return { text: 'Try a Double Mill. Leave two lines one stone short at the same point, then fill it.' };
  }
  const row = [0, 1, 2];
  const empty = row.filter(p => !g.board[p]);
  if (!g.roundMills) {
    if (row.every(p => !g.board[p] || g.board[p]?.color === 'blue') &&
        g.hand.filter(s => s.color === 'blue').length >= empty.length && empty.length)
      return { text: 'Set three blue stones along the top edge. Choose a stone, then a marked point.', points: empty };
    return { text: 'Three stones of one color on a straight line make a mill. You may slide along a groove, too.' };
  }
  const ends = g.board[0]?.color === 'blue' && g.board[2]?.color === 'blue';
  if (g.roundMills > 1 && ends && g.board[1]?.color === 'blue')
    return { text: 'A Restoration. Try it once more, or find another line to reach the target.' };
  if (ends && g.board[1]?.color === 'blue' && !g.board[9] && moveTargets(g, 1).includes(9))
    return { text: 'Break the mill. Slide its middle stone one point inward. You keep the points.', points: [1, 9] };
  if (ends && !g.board[1] && g.board[9]?.color === 'blue' && moveTargets(g, 9).includes(1))
    return { text: 'Slide it back. A mill made again scores again. We call that a Restoration.', points: [9, 1] };
  return { text: 'Slide a stone out of a mill and back for a Restoration. Keep scoring until you reach the target.' };
}

export function giftDialog(game: GameState, choose: (id: RelicId) => void) {
  const dialog = document.createElement('dialog');
  dialog.className = 'lesson-gift';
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
  dialog.onkeydown = e => e.stopPropagation();
  dialog.onkeyup = e => e.stopPropagation();
  dialog.onclose = () => dialog.remove();
  document.body.append(dialog);
  dialog.showModal();
}
