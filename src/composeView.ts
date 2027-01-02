import { stoneSvg } from './art';
import type { StudyToy } from './audio';
import { openPage } from './bellView';
import { cap, markName, paperBoard, plain, playTable, pointName, settingNotes, showUnder, stoneWords } from './copyistView';
import { copyFinds } from './copyists';
import { skyFinds } from './constellation';
import { turnPage } from './doubleTap';
import { boardOf } from './game/board';
import {
  BOARDS_ALL, COLORS, DEVICES, ENGRAVINGS, INSCRIPTIONS, LIMITS, NATURES, TABLE_RELICS, decode, encode, goalWords, met, proved, tidy, writeStone,
  type Composition, type Goal,
} from './game/composition';
import { ENGRAVING_DEFS, FORMATION_DEFS, FORMATION_IDS, RELIC_DEFS, STONE_DEFS } from './game/defs';
import { POINT_MARKS, setOut, type Play, type PointMark, type Setting } from './game/disputes';
import { INSTRUMENT_DEFS } from './game/instruments';
import { INTRINSIC_DEFS } from './game/intrinsic';
import type { BoardId, EngravingId, FormationId, InstrumentId, RelicId } from './game/types';
import { KEPT, keepMade, receive, schoolFinds } from './lastSchool';
import { showComposition } from './schoolView';

/**
 * The Composition Table: set out a position, say what has to be done in it, do it, and seal it into a code
 * that can be sent to anybody. Nothing can be sealed until its own author has solved it.
 */

type Sound = (kind: StudyToy, step?: number) => void;
type Tool = 'stone' | 'engraving' | 'mark' | 'ink' | 'clear';

interface Draft {
  board: BoardId;
  device: InstrumentId | '';
  actions: number;
  at: Record<number, string>;
  hand: string[];
  engravings: Record<number, EngravingId>;
  marks: Record<number, PointMark>;
  strip: string[];
  relics: RelicId[];
  points: number;
  names: FormationId[];
}

const blank = (): Draft => ({ board: 'classic', device: '', actions: 5, at: {}, hand: [], engravings: {}, marks: {}, strip: [], relics: [], points: 0, names: [] });
/** What is on the table, while the game is open. */
let draft = blank();
let proof: Play[] | null = null;

const settingOf = (one: Draft): Setting => ({
  board: one.board, at: { ...one.at }, hand: [...one.hand], actions: one.actions, engravings: { ...one.engravings }, relics: [...one.relics],
  device: one.strip.length ? 'scribe' : one.device || 'scribe', strip: [...one.strip], ...(Object.keys(one.marks).length ? { marks: { ...one.marks } } : {}),
});
const goalOf = ({ points, names }: Draft): Goal => ({ ...(points ? { points } : {}), ...(names.length ? { names: [...names] } : {}) });
const options = <T extends string>(all: readonly T[], name: (id: T) => string, chosen: string) => all.map((id) => `<option value="${id}"${id === chosen ? ' selected' : ''}>${name(id)}</option>`).join('');

export function showCompose(play: Sound): void {
  if (!schoolFinds().open) return;
  play('paper');
  let tab: 'set' | 'solve' | 'seal' = 'set';
  let tool: Tool = 'stone';
  const stone = { color: 'blue', nature: 'stone', cut: 'ordinary', base: 10 } as Parameters<typeof writeStone>[0];
  let engraving: EngravingId = 'empowered';
  let mark: PointMark = 'sealed';
  let said = '';
  let sealed = '';
  const words = { name: '', by: tidy(copyFinds().name, LIMITS.by), note: '' };

  openPage('copy-page paper-page compose-page', 'The Composition Table', '<div class="compose-body"></div>', (dialog) => {
    const body = dialog.querySelector<HTMLElement>('.compose-body')!;
    const boards = BOARDS_ALL.filter((id) => id !== 'firmament' || skyFinds().opened);
    /** Anything that is changed has to be solved again. */
    const change = (next: Partial<Draft>) => { draft = { ...draft, ...next }; proof = null; sealed = ''; };
    const without = <T>(record: Record<number, T>, at: number) => Object.fromEntries(Object.entries(record).filter(([point]) => Number(point) !== at)) as Record<number, T>;

    const chips = (items: readonly string[], kind: string) => (items.length ? `<ul class="compose-chips">${items.map((name, i) => `<li><button type="button" data-off="${kind}" data-i="${i}" aria-label="Take off ${name}">${name} ×</button></li>`).join('')}</ul>` : '');

    const setMarkup = () => {
      const set = settingOf(draft);
      const state = setOut(set);
      const tools: [Tool, string][] = [['stone', 'Stones'], ['engraving', 'Engravings'], ['mark', 'Afflictions'], ['ink', 'Ink'], ['clear', 'Take away']];
      return `<div class="paper-table compose-table">${paperBoard(draft.board, state.board, { keys: true, notes: settingNotes(set, state) })}
        <div class="paper-side">
          <div class="bell-keys paper-keys" role="group" aria-label="What to put down">${tools.map(([id, name]) => `<button type="button" data-tool="${id}" aria-pressed="${id === tool}">${name}</button>`).join('')}</div>
          <div class="compose-tool">${tool === 'stone' ? `<label>Color <select data-stone="color">${options(COLORS, (id) => (id === 'prismatic' ? 'Wild' : cap(id)), stone.color)}</select></label>
            <label>Nature <select data-stone="nature">${options(NATURES, (id) => INTRINSIC_DEFS[id].name, stone.nature)}</select></label>
            <label>Inscription <select data-stone="cut">${options(INSCRIPTIONS, (id) => (id === 'ordinary' ? 'None' : STONE_DEFS[id].name), stone.cut)}</select></label>
            <label>Base value <input type="number" data-stone="base" min="1" max="${LIMITS.base}" value="${stone.base}"></label>
            <button type="button" data-do="hand" ${draft.hand.length >= LIMITS.hand ? 'disabled' : ''}>Put one in the hand</button>`
          : tool === 'engraving' ? `<label>Engraving <select data-pick="engraving">${options(ENGRAVINGS, (id) => ENGRAVING_DEFS[id].name, engraving)}</select></label><p>${ENGRAVING_DEFS[engraving].effect}</p>`
          : tool === 'mark' ? `<label>Affliction <select data-pick="mark">${options(POINT_MARKS, markName, mark)}</select></label>`
          : tool === 'ink' ? `<label>Color <select data-stone="color">${options(COLORS, (id) => (id === 'prismatic' ? 'Wild' : cap(id)), stone.color)}</select></label><p>Up to three points. The ink comes up with the second, fourth and sixth action. The device is The Scribe while there is ink.</p>`
          : '<p>Choose a point to clear it.</p>'}</div>
          <p class="tablet-said" role="status">${said || 'Choose a point on the board to put it down.'}</p>
          <div class="paper-hand" role="group" aria-label="Hand">${state.hand.map((one, i) => `<button type="button" data-out="${i}" aria-label="Take ${stoneWords(one)} out of the hand">${stoneSvg(one)}</button>`).join('') || '<i>The hand is empty.</i>'}</div>
          <div class="compose-fields">
            <label>Board <select data-field="board">${options(boards, (id) => boardOf(id).name, draft.board)}</select></label>
            <label>Device <select data-field="device" ${draft.strip.length ? 'disabled' : ''}><option value="">${draft.strip.length ? 'The Scribe' : 'None'}</option>${options(DEVICES.filter((id) => id !== 'scribe'), (id) => INSTRUMENT_DEFS[id].name, draft.device)}</select></label>
            <label>Actions <input type="number" data-field="actions" min="1" max="${LIMITS.actions}" value="${draft.actions}"></label>
            <label>Relics <select data-field="relic" ${draft.relics.length >= LIMITS.relics ? 'disabled' : ''}><option value="">Add one</option>${options([...TABLE_RELICS].filter((id) => !draft.relics.includes(id)).sort((a, b) => RELIC_DEFS[a].name.localeCompare(RELIC_DEFS[b].name)), (id) => RELIC_DEFS[id].name, '')}</select></label>
          </div>${chips(draft.relics.map((id) => RELIC_DEFS[id].name), 'relic')}
          <fieldset class="compose-goal"><legend>What has to be done</legend>
            <label>Score at least <input type="number" data-field="points" min="0" max="${LIMITS.points}" value="${draft.points}"> points</label>
            <label>Score a <select data-field="name" ${draft.names.length >= LIMITS.names ? 'disabled' : ''}><option value="">formation</option>${options(FORMATION_IDS, (id) => FORMATION_DEFS[id].name, '')}</select></label>${chips(draft.names.map((id) => FORMATION_DEFS[id].name), 'name')}
          </fieldset>
          <div class="bell-keys paper-keys"><button type="button" data-do="blank">Clear the table</button></div>
        </div></div>`;
    };

    const ready = () => {
      if (!draft.points && !draft.names.length) return 'It does not ask for anything yet. Give it something that has to be done.';
      if (!draft.hand.length && !Object.keys(draft.at).length) return 'There are no stones on it yet.';
      return '';
    };

    const draw = (focus = '') => {
      const tabs: [typeof tab, string][] = [['set', '1. Set it out'], ['solve', '2. Solve it'], ['seal', '3. Seal it']];
      const { made, received } = schoolFinds();
      body.innerHTML = `<div class="bell-keys compose-tabs" role="group" aria-label="Steps">${tabs.map(([id, name]) => `<button type="button" data-tab="${id}" aria-pressed="${id === tab}" ${id === 'seal' && !proof ? 'disabled' : ''}>${name}</button>`).join('')}</div>
        <div class="compose-sheet">${tab === 'set' ? setMarkup() : tab === 'solve' ? (ready() ? `<p>${ready()}</p>` : `<p class="fire-ask"><b>${goalWords(goalOf(draft))}</b></p><p>Nobody can be given a problem that has not been done. Do it once yourself.</p><div class="paper-table"></div><div class="fire-end" role="status"></div>`)
          : `<form class="compose-seal" data-seal><label>Its name <input name="name" maxlength="${LIMITS.name}" value="${plain(words.name)}" placeholder="Untitled"></label><label>Set by <input name="by" maxlength="${LIMITS.by}" value="${plain(words.by)}"></label>
            <label>A few words to go with it <textarea name="note" rows="2" maxlength="${LIMITS.note}">${plain(words.note)}</textarea></label><p>Whoever opens it will see these words, and can read your solution when they have had enough.</p><button type="submit">Seal it</button></form>
            <div class="compose-code" role="status">${sealed ? `<p><b>Sealed.</b> Send this to somebody. It is also in the Archive.</p><textarea readonly rows="4" aria-label="The code">${sealed}</textarea><button type="button" data-do="copy">Copy the code</button>` : said}</div>`}</div>
        <form class="compose-open" data-open><label>Somebody sent you one? <input name="code" autocomplete="off" spellcheck="false" placeholder="NINE-…"></label><button type="submit">Open it</button><span role="status" class="compose-opened"></span></form>
        <p class="compose-kept">${made.length} of ${KEPT} of your own kept, and ${received.length} of ${KEPT} from other people. What is on the table stays there until the game is closed.</p>`;
      said = '';
      if (tab === 'solve' && !ready()) {
        const end = body.querySelector<HTMLElement>('.fire-end')!;
        playTable(body.querySelector<HTMLElement>('.paper-table')!, settingOf(draft), play, (steps) => {
          if (!met(goalOf(draft), steps)) { end.innerHTML = ''; return ''; }
          if (!end.firstChild) showUnder(end);
          if (!proof) play('chime');
          proof = steps.map((step) => step.play);
          body.querySelector<HTMLButtonElement>('[data-tab="seal"]')!.disabled = false;
          end.innerHTML = '<p class="bell-keys"><button type="button" data-tab="seal">Seal it</button></p>';
          return 'It can be done.';
        });
      }
      if (!focus) return;
      // What was pressed can be used up, such as the way into a full hand.
      (body.querySelector<HTMLElement>(`${focus}:not(:disabled)`) ?? body.querySelector<HTMLElement>('[data-tab][aria-pressed="true"]'))?.focus({ preventScroll: true });
    };

    const put = (point: number) => {
      const name = cap(pointName(draft.board, point));
      if (tool === 'clear') {
        change({ at: without(draft.at, point), engravings: without(draft.engravings, point), marks: without(draft.marks, point), strip: draft.strip.filter((ink) => Number(ink.split(' ')[0]) !== point) });
        said = `${name} is clear.`;
      } else if (tool === 'stone') {
        change({ at: { ...draft.at, [point]: writeStone(stone) }, ...(draft.marks[point] === 'sealed' ? { marks: without(draft.marks, point) } : {}) });
        said = `${name}: ${stoneWords(setOut(settingOf(draft)).board[point]!)}.`;
      } else if (tool === 'engraving') {
        change({ engravings: { ...draft.engravings, [point]: engraving } });
        said = `${name}: ${ENGRAVING_DEFS[engraving].name}.`;
      } else if (tool === 'mark') {
        change({ marks: { ...draft.marks, [point]: mark }, ...(mark === 'sealed' ? { at: without(draft.at, point) } : {}) });
        said = `${name}: ${markName(mark)}.`;
      } else {
        const others = draft.strip.filter((ink) => Number(ink.split(' ')[0]) !== point);
        if (others.length >= LIMITS.strip) { said = 'There is room for three on the strip.'; return; }
        change({ strip: [...others, `${point} ${stone.color}`] });
        said = `${name}: ink, with action ${[2, 4, 6][others.length]}.`;
      }
      play(tool === 'clear' ? 'lift' : 'set');
    };

    const between = (value: string, low: number, high: number) => Math.max(low, Math.min(high, Math.round(Number(value)) || low));
    body.addEventListener('change', (event) => {
      const el = event.target as HTMLInputElement | HTMLSelectElement;
      const { stone: part, pick, field } = el.dataset;
      // A number is often left by pressing something else, so the page is not drawn again under that press.
      if (part === 'base' || field === 'actions' || field === 'points') {
        if (part) stone.base = between(el.value, 1, LIMITS.base);
        else if (field === 'actions') change({ actions: between(el.value, 1, LIMITS.actions) });
        else change({ points: between(el.value, 0, LIMITS.points) });
        el.value = String(part ? stone.base : draft[field as 'actions' | 'points']);
        body.querySelector<HTMLButtonElement>('[data-tab="seal"]')!.disabled = !proof;
        return;
      }
      if (part) Object.assign(stone, { [part]: el.value });
      else if (pick === 'engraving') engraving = el.value as EngravingId;
      else if (pick === 'mark') mark = el.value as PointMark;
      else if (field === 'board') {
        const board = el.value as BoardId;
        const room = boardOf(board).points.length;
        const fits = <T>(record: Record<number, T>) => Object.fromEntries(Object.entries(record).filter(([point]) => Number(point) < room)) as Record<number, T>;
        change({ board, at: fits(draft.at), engravings: fits(draft.engravings), marks: fits(draft.marks), strip: draft.strip.filter((ink) => Number(ink.split(' ')[0]) < room) });
      } else if (field === 'device') change({ device: el.value as InstrumentId | '' });
      else if (field === 'relic' && el.value) change({ relics: [...draft.relics, el.value as RelicId] });
      else if (field === 'name' && el.value) change({ names: [...draft.names, el.value as FormationId] });
      else return;
      draw(part ? `[data-stone="${part}"]` : pick ? `[data-pick="${pick}"]` : `[data-field="${field}"]`);
    });
    // What is written on the third step is kept as it is typed, so a look back at another step does not lose it.
    body.addEventListener('input', (event) => {
      const el = event.target as HTMLInputElement | HTMLTextAreaElement;
      if (el.closest('[data-seal]')) words[el.name as keyof typeof words] = el.value;
    });
    body.addEventListener('click', (event) => {
      const key = (event.target as Element).closest<HTMLElement>('button');
      if (!key) return;
      // Another step's keys come up under these, or what stood next in the row.
      if (key.dataset.tab || key.dataset.out || key.dataset.off) turnPage();
      if (key.dataset.tab) { tab = key.dataset.tab as typeof tab; play('paper'); draw(`[data-tab="${tab}"]`); }
      else if (tab === 'solve') return;
      else if (key.dataset.tool) { tool = key.dataset.tool as Tool; draw(`[data-tool="${tool}"]`); }
      else if (key.dataset.point !== undefined) { put(Number(key.dataset.point)); draw(`[data-point="${key.dataset.point}"]`); }
      else if (key.dataset.out) { change({ hand: draft.hand.filter((_, i) => i !== Number(key.dataset.out)) }); play('lift'); draw('[data-out], [data-do="hand"]'); }
      else if (key.dataset.off) {
        const i = Number(key.dataset.i);
        change(key.dataset.off === 'relic' ? { relics: draft.relics.filter((_, n) => n !== i) } : { names: draft.names.filter((_, n) => n !== i) });
        draw(`[data-field="${key.dataset.off}"]`);
      } else if (key.dataset.do === 'hand') { change({ hand: [...draft.hand, writeStone(stone)] }); play('set'); draw('[data-do="hand"]'); }
      else if (key.dataset.do === 'blank') { change(blank()); play('paper'); draw('[data-do="blank"]'); }
      else if (key.dataset.do === 'copy') {
        const area = body.querySelector<HTMLTextAreaElement>('.compose-code textarea')!;
        area.select();
        const done = () => { key.textContent = 'Copied'; };
        navigator.clipboard?.writeText(sealed).then(done, () => { if (document.execCommand('copy')) done(); });
      }
    });
    body.addEventListener('submit', (event) => {
      event.preventDefault();
      const form = event.target as HTMLFormElement;
      const read = (name: string) => (form.elements.namedItem(name) as HTMLInputElement).value;
      if (form.dataset.open !== undefined) {
        const code = read('code');
        const answer = receive(code);
        if (answer === 'bad' || answer === 'full') {
          play('refuse');
          form.querySelector('.compose-opened')!.textContent = answer === 'full' ? 'There is no room on the shelf. Throw one away in the Archive first.' : 'That is not a whole code. Ask for it again.';
          return;
        }
        dialog.close();
        showComposition(play, encode(decode(code)!));
        return;
      }
      turnPage();
      Object.assign(words, { name: tidy(read('name'), LIMITS.name), by: tidy(read('by'), LIMITS.by), note: tidy(read('note'), LIMITS.note) });
      const composition: Composition = { ...words, name: words.name || 'Untitled', set: settingOf(draft), goal: goalOf(draft), proof: proof ?? [] };
      const code = proved(composition) ? keepMade(composition) : null;
      play(code ? 'drawer' : 'refuse');
      sealed = code ?? '';
      if (!code) said = `It could not be sealed. ${schoolFinds().made.length >= KEPT ? 'There is no room on the shelf. Throw one away in the Archive first.' : 'Solve it again in fewer actions.'}`;
      draw(code ? '[data-do="copy"]' : 'button[type="submit"]');
    });
    draw();
  });
}
