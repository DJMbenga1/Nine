import { nineLamp } from './art/secretArt';
import { leafShown, noteSecrets, type EndingId } from './secrets';
import './secrets.css';

/** Words for the leaves shown over the closing record, and for the two endings. */
const ENDINGS: Record<EndingId, { title: string; degree: number; lines: readonly string[]; close: string }> = {
  'ending-9': { title: 'The nine fires', degree: 9, close: 'Good morning', lines: [
    'The Shopkeeper has you hold the lamp while he counts the wicks. He counts them twice.',
    '“Nine,” he says. “I let mine go out, you know. I looked up. The others were quarrelling over a stone, and I looked up.”',
    'You both watch the window. The sky goes gray, and then a rather ordinary yellow.',
    '“There,” he says. “It’s the right color.”',
    'He finds two cups. “It won’t stay lit by itself, of course. Somebody has to sit up with it.”',
  ] },
  'ending-18': { title: 'The last stone', degree: 18, close: 'Put the kettle on', lines: [
    'He brings the old board up from under the counter. Two stones stand on a line. The third point is worn smooth.',
    '“Nobody ever laid it,” he says. “We each wanted to be the one.”',
    'He puts a stone down between you. Neither of you reaches for it. Then you both do.',
    'He laughs until he has to hold the counter. Then he takes his hand away, and lets you.',
    'It rings. Under the floor, up the stair and on eight counters you have never seen, it rings.',
    '“Well,” says the youngest of the nine, wiping his eyes. “I suppose that’s morning. Same time tomorrow?”',
  ] },
};

const LEAVES = {
  'black-sun': { title: 'The dark page', lines: [
    'Nine stones on the board, on the ninth night, and the last fire out.',
    'Somewhere in the Codex, ink is cracking.',
  ] },
  figure: { title: 'The empty figure', lines: [
    'Three bare stones on three bare points. It must have been what he was waiting for.',
    'Somebody has hung a picture in your study.',
  ] },
  signed: { title: 'The unsigned page', lines: [
    'Every line is filled in. The last of it is still wet, and it is in your handwriting.',
    'The locked drawer has let go of its ninth page.',
  ] },
} as const;

export type LeafId = keyof typeof LEAVES | EndingId;

/** Show each leaf in turn, one after the other is put away. */
export function showLeaves(ids: readonly LeafId[]): void {
  const [id, ...rest] = ids;
  if (!id) return;
  const ending = id in ENDINGS ? ENDINGS[id as EndingId] : null;
  const { title, lines } = ending ?? LEAVES[id as keyof typeof LEAVES];
  const dialog = document.createElement('dialog');
  dialog.className = `secret-leaf${ending ? ' ending' : ''}`;
  dialog.setAttribute('aria-labelledby', 'secret-title');
  dialog.innerHTML = `${ending ? nineLamp(ending.degree) : ''}<h2 id="secret-title">${title}</h2>
    ${lines.map((line, i) => `<p style="--i:${i}">${line}</p>`).join('')}
    <button type="button" autofocus>${ending ? ending.close : 'Put it back'}</button>`;
  dialog.querySelector('button')!.onclick = () => dialog.close();
  // The table's own keys stay out of it.
  dialog.onkeydown = dialog.onkeyup = (event) => event.stopPropagation();
  dialog.onclose = () => { dialog.remove(); showLeaves(rest); };
  document.body.append(dialog);
  dialog.showModal();
  // The focus goes to the key at the foot of the leaf. The leaf is still read from the top.
  dialog.scrollTop = 0;
  if (ending) noteSecrets(id);
  else leafShown(id);
}
