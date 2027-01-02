import { ASH_NOTES } from './ashNotes';
import { tenthFinds } from './tenthInk';
import { rarityMark, roman } from './art';
import { turnPage } from './doubleTap';
import { egCodexFist } from './art/engraved/plates/codex';
import { printerEye } from './art/binding';
import { handMark } from './art/copywork';
import { HAND, LIMITS, canLay, copyFinds, markOn, pressMark, writeNote } from './copyists';
import { noteShows } from './lastSchool';
import { plain } from './copyistView';
import { CODEX_MARGINS } from './lore';
import type { Rarity } from './game/types';
import { catalog, entryKey, index, type Entry } from './folios';
import type { Opened } from './game/unlocks';
import './reader.css';

const rose = '#8e2c22';
const black = '#241911';
const cut = (box: string, body: string) =>
  `<svg data-engraved="true" aria-hidden="true" viewBox="${box}" fill="currentColor">${body}</svg>`;
const spray = `<path d="M25 2Q39 0 60 3Q38 -1 25 1M60 3Q71 -3 90 -2Q72 -4 60 3"/>
  <path d="M22 0C35 -12 48 14 68 0S105 -2 103 3Q101 8 97 4Q94 1 99 0M111 0Q135 4 158 -1" fill="none" stroke="currentColor" stroke-width="1.4"/>
  <path d="M34 -3Q50 -2 56 -10Q42 -11 34 -3M65 4Q84 11 98 7Q80 8 74 2Z"/>
  ${Array.from(
    { length: 8 },
    (_, i) => `<g transform="translate(${110 + i * 6} ${1.9 * Math.sin(i / 2)}) scale(${1.2 - i * 0.065})">
  <path d="M0 0Q-2 -6 8 -10Q7 -3 0 0M0 0Q0 8 10 11Q6 3 0 0"/>
  <path stroke="#eadfbd" stroke-width=".68" d="M0 0L5.6 -7M0 0L7 8"/></g>`
  ).join('')}
  <path d="M153 0Q160 -5 167 -2Q161 2 153 0"/>`;
const crest = cut(
  '-170 -24 340 48',
  `${spray}<g transform="scale(-1 1)">${spray}</g><g transform="scale(1.12)">${printerEye(black, '#efe5ca', rose)}</g>`
);
const twig = cut('105 -14 64 28', spray);
const lens = cut(
  '0 0 24 24',
  '<circle cx="9.5" cy="9.5" r="6.5" stroke="currentColor" stroke-width="1.8" fill="none"/><path d="M13 15l7 8 3-3-8-7Z"/>'
);
const arrow = cut(
  '0 0 48 18',
  '<path d="M1 9L38 7.8V10.2ZM28 9L31 8L26 1Q36 7 48 9Q36 11 26 17L31 10ZM7 9L0 5L3 9L0 13Z"/>'
);
const cap = (s: string) => s[0].toUpperCase() + s.slice(1);
const words = (s: string) => s.replace(/~~([^~]+)~~/g, '<s>$1</s>');
/** The note beside an entry. While the quill is in one copyist's ink, only that hand can be read. */
function margin(entry: Entry) {
  const m = CODEX_MARGINS.find((n) => n.at === entry.margin);
  const { ink } = copyFinds();
  const shows = (hand: string) => ink === 'all' || ink === hand;
  if (!m) return '';
  const reply = m.reply && shows(m.reply.hand) ? `<span class="f-${m.reply.hand}">${words(m.reply.text)}</span>` : '';
  return shows(m.hand) || reply ? `<aside class="f-note f-${m.hand}${m.at === 'opening-6' && noteShows() ? ' f-shines' : ''}">${shows(m.hand) ? words(m.text) : ''}${reply}</aside>` : '';
}
/** A copyist's own small mark, where one stands beside this entry and can be seen. */
function markFor(at: string) {
  const hand = markOn(at);
  const { ink } = copyFinds();
  return hand && (ink === 'all' || ink === hand) ? hand : undefined;
}
const markWords = (hand: 'a' | 'b' | 'c') => `a small ${HAND[hand].ink} ${HAND[hand].mark}`;
const atlas = (e: Entry) => `<span aria-hidden="true" class="f-art">${e.art?.() ?? ''}</span>`;
const hit = (str: string) => str.toLocaleLowerCase('en').replace(/[’']/g, '').trim();
const intro = (id: string) =>
  id === 'practice'
    ? '<button data-act="first-lesson">First lesson</button>'
    : id === 'formations'
      ? '<button data-act="mastery">Degrees &amp; mastery</button>'
      : '';

/** Opens the book on the page. Call what it returns when the page is left: the window would hold the closed book otherwise. */
export function openCodex(host: HTMLElement, met: readonly string[], sound: () => void, open?: Opened): () => void {
  const book = catalog(met, open);
  const all = Object.entries(book).flatMap(([key, b]) => b.entries.filter((e) => !e.secret).map((e) => ({ key, e })));
  let key = 'relics',
    selected: Entry | undefined,
    showIndex = false,
    query = '',
    searchPage = 0,
    marked = '',
    writing = false;
  const mobile = window.matchMedia('(max-width: 800px), (max-aspect-ratio: 1/1)');
  const pointers: Record<string, { tier: string; page: number }> = {};
  function pointer() {
    return (pointers[key] ??= { tier: book[key].tiers?.[0] ?? '', page: 0 });
  }
  function inTier(t: string) {
    return book[key].entries.filter((e) => !t || t === e.group);
  }
  const per = () => (book[key].style === 'reading' ? 1 : 9);
  const last = (tier: string) => Math.max(0, Math.ceil(inTier(tier).length / per()) - 1);
  const tierList = () => book[key].tiers ?? [''];
  function step(delta: number, change = false) {
    const p = pointer(),
      next = p.page + delta;
    if (next >= 0 && next <= last(p.tier)) {
      if (change) p.page = next;
      return true;
    }
    const t = tierList()[tierList().indexOf(p.tier) + delta];
    if (!t) return false;
    if (change) {
      p.tier = t;
      p.page = delta < 0 ? last(t) : 0;
    }
    return true;
  }
  host.innerHTML = `<div class="folio-desk"><section class="f-volume" aria-label="The Codex" tabindex="-1" style="--f-fist:${egCodexFist()}">
    <div class="f-leaf f-left"></div><div class="f-leaf f-right"></div>
    <div class="f-gutter" aria-hidden="true"></div></section></div>`;
  const root = host.querySelector<HTMLElement>('.f-volume')!;
  const left = root.querySelector<HTMLElement>('.f-left')!,
    right = root.querySelector<HTMLElement>('.f-right')!;
  const matches = () =>
    all
      .filter(({ e, key: k }) =>
        hit(`${e.name} ${book[k].name} ${e.group ?? ''} ${e.rule} ${e.note ?? ''}`).includes(hit(query))
      )
      .sort((a, b) => Number(hit(b.e.name).includes(hit(query))) - Number(hit(a.e.name).includes(hit(query))));
  function indexBody() {
    if (!hit(query))
      return `<nav class="f-groups" aria-label="Contents">${index
        .map(
          ([title, ...ids], i) => `<div>
      <h3><i>${roman(i + 1)}.</i> ${title}</h3>
      ${ids.map((id) => `<button data-page="${id}" aria-current="${id === key}">${book[id].name}</button>`).join('')}</div>`
        )
        .join('')}</nav>`;
    const results = matches();
    return `<div class="f-results" aria-live="polite">${
      results
        .slice(searchPage * 6, searchPage * 6 + 6)
        .map(
          ({ key: k, e }, i) =>
            `<button data-result="${searchPage * 6 + i}"><span>${e.name}</span><small>${book[k].name}</small></button>`
        )
        .join('') || '<p>No entries found.</p>'
    }
      ${results.length > 6 ? `<div><button data-find="-1" ${!searchPage ? 'disabled' : ''}>Previous</button> ${searchPage + 1} / ${Math.ceil(results.length / 6)} <button data-find="1" ${searchPage * 6 + 6 >= results.length ? 'disabled' : ''}>Next</button></div>` : ''}</div>`;
  }
  const place = (e: Entry) => entryKey(key, e);
  function markKey(e: Entry) {
    const hand = markFor(place(e));
    return hand
      ? `<button class="f-mark f-${hand}" data-mark="${plain(place(e))}" aria-label="In the margin, ${markWords(hand)}. Touch it.">${handMark(hand)}</button><p class="f-marked" role="status">${marked}</p>`
      : '';
  }
  /** The fourth hand: the practitioner's own notes, in black, once there is black ink to write with. */
  function ownNote(e: Entry) {
    const { line, ink, notes } = copyFinds();
    if (!line || ink !== 'all') return '';
    const note = notes[place(e)] ?? '';
    return writing
      ? `<div class="f-write"><textarea rows="2" maxlength="${LIMITS.note}" aria-label="Your note on ${plain(e.name)}">${plain(note)}</textarea><button data-note="save">Write it</button><button data-note="leave">Leave it</button></div>`
      : `${note ? `<aside class="f-note f-own">${plain(note)}</aside>` : ''}<button data-note="open">${note ? 'Change your note' : 'Write a note'}</button>`;
  }
  /** What the copyists left, on the Codex's first page. */
  function copyists() {
    const { ink, line, bound, dipped } = copyFinds();
    if (!dipped) return '';
    const key = (act: string, name: string) => `<button data-act="${act}">${name}</button>`;
    return `<div class="f-copyists">${line && ink === 'all' ? `<aside class="f-note f-own">${plain(line)}</aside>` : ''}
      ${ink !== 'all' ? `<p class="f-${ink}">${handMark(ink)} Only the ${HAND[ink].ink} ink shows.</p>${key('copy-hand', `${HAND[ink].name}’s nine pages`)}` : ''}
      ${bound ? key('copy-bound', 'The Three Copyists') + key('disputes', 'The Book of Disputes') + key('best-actions', 'Your best actions') : canLay() ? key('copy-lay', 'Lay the three hands together') : ''}</div>`;
  }
  function detail(e: Entry) {
    const line = [e.group && cap(e.group), e.price !== undefined ? '$' + e.price : '', e.mark]
      .filter(Boolean)
      .join(' · ');
    return `<div class="f-info" data-book="${key}">
      <div class="f-crest">${crest}</div>
      <div class="f-large">${e.art ? atlas(e) : twig}</div>
      <h3>${e.name}</h3>${line ? `<small>${line}</small>` : ''}
      <p>${e.rule}</p>${e.act ? `<button data-act="${e.act.act}">${e.act.words}</button>` : ''}${e.note ? `<blockquote>${words(e.note)}</blockquote>` : ''}
      ${margin(e)}${ashNote(e.name)}${ownNote(e)}${markKey(e)}${key === 'formations' ? '' : intro(key)}
    </div>`;
  }
  /** A line in ash. Hidden by the styles until ash sight is on, so it can be turned on and off with the page open. */
  function ashNote(name: string) {
    return tenthFinds().ink && ASH_NOTES[name] ? `<aside class="f-note f-ash">${ASH_NOTES[name]}</aside>` : '';
  }
  function corner(e: Entry) {
    const ash = tenthFinds().ink && ASH_NOTES[e.name] ? '<em class="f-tick f-ash" title="Something is written here in ash">x</em>' : '';
    return ash + inked(e);
  }
  function inked(e: Entry) {
    const hand = markFor(place(e));
    return hand ? `<em class="f-tick f-${hand}">${handMark(hand, `In its margin, ${markWords(hand)}:`)}</em>` : '';
  }
  function touch(at: string) {
    const hand = markOn(at)!;
    const news = !copyFinds().matched;
    const said = pressMark(at);
    const it = markWords(hand);
    marked = said === 'match'
      ? news ? `The same hand drew both. Somewhere behind you, a quill has started to drip.` : 'The same hand drew both.'
      : said === 'other' ? `${cap(it)}. It does not match the last one you touched.` : `${cap(it)}. It is not the only one in the book.`;
    render('button.f-mark');
  }
  function fillLeft() {
    left.innerHTML = selected
      ? `<button class="f-back" data-book-back>${arrow} <span class="f-wide">${query ? 'Results' : 'Contents'}</span><span class="f-small">${book[key].name}</span></button>
      ${detail(selected)}<footer><button class="f-small" data-contents>Contents</button><button class="f-wide" data-act="title">${arrow} Study</button><button class="f-wide" data-act="keeper-book">Ledger</button><button class="f-small" data-act="title">Close</button></footer>`
      : `<div class="f-heading"><div class="f-crest">${crest}</div><h2>The Codex</h2></div>
        <label class="f-field">${lens}<input type="search" id="book-query" placeholder="Search the Codex" aria-label="Search the Codex" autocomplete="off" spellcheck="false"></label>
        <div class="f-contents">${indexBody()}</div>${copyists()}
        <footer><button data-act="title">${arrow} Study</button><button data-act="first-lesson">First lesson</button><button data-act="keeper-book">Ledger</button></footer>`;
    const field = left.querySelector('input');
    if (field) field.value = query;
  }
  function fillRight() {
    const p = pointer(),
      ch = book[key],
      list = inTier(p.tier),
      entries = list.slice(p.page * per(), (p.page + 1) * per());
    const total = last(p.tier) + 1;
    const count = key === 'omens' ? `${list.filter((e) => !e.secret).length} / ${list.length} met` : '';
    const tiers = ch.tiers
      ? `<div class="f-tiers">${ch.tiers
          .map(
            (t) => `<button data-tier="${t}" aria-pressed="${t === p.tier}">
      ${key !== 'omens' ? rarityMark(t as Rarity) : ''}${cap(t)}</button>`
          )
          .join('')}</div>`
      : '';
    const rows = entries.length <= 3 ? 1 : entries.length <= 6 ? 2 : 3;
    const grid =
      ch.style === 'reading' || (key === 'stones' && p.tier === 'common')
        ? detail(entries[0])
        : `<div class="f-specimens ${ch.style === 'terms' ? 'f-terms' : ''}" data-book="${key}" data-rows="${rows}" style="--cols:${entries.length <= 4 && entries.length !== 3 ? Math.min(2, entries.length) : 3}">
      ${entries
        .map((e, i) =>
          e.secret
            ? e.locked
              ? `<div class="f-unmet f-sealed" role="img" aria-label="Locked">${atlas(e)}<span>${e.name}</span></div>`
              : `<div class="f-unmet" aria-label="Unmet Omen">${atlas(e)}</div>`
            : `<button data-item="${i}" aria-pressed="${selected === e}">${corner(e)}${e.art ? atlas(e) : ''}<span>${e.name}</span></button>`
        )
        .join('')}</div>`;
    right.innerHTML = `<div class="f-toolbar f-small"><button data-contents>${arrow} Contents</button><button data-act="title">Close</button></div>
      <div class="f-front"><h2>${twig}${ch.name}${twig}</h2>${tiers}</div>
      <div class="f-collection">${grid}</div>
      ${key === 'formations' ? `<div class="f-subline">${intro(key)}</div>` : ''}
      <footer class="f-turns">
      <button data-turn="-1" aria-label="Previous page" ${step(-1) ? '' : 'disabled'}>${arrow}</button>
      <span aria-live="polite">${total > 1 ? `Page <select aria-label="Go to page">${Array.from({ length: total }, (_, i) => `<option ${p.page === i ? 'selected' : ''} value="${i}">${i + 1}</option>`).join('')}</select> of ${total}` : count || `${list.length} ${list.length === 1 ? 'entry' : 'entries'}`}</span>
      <button data-turn="1" aria-label="Next page" ${step(1) ? '' : 'disabled'}>${arrow}</button></footer>`;
  }
  function render(focus = '', play = true) {
    root.classList.toggle('f-index', showIndex || !!selected);
    fillLeft();
    fillRight();
    if (play) sound();
    const target = focus ? root.querySelector<HTMLElement>(focus) : null;
    (target?.offsetWidth ? target : root).focus({ preventScroll: true });
  }
  function turn(d: number) {
    if (step(d, true)) {
      marked = '';
      writing = false;
      selected = undefined;
      showIndex = false;
      render(`[data-turn="${d}"]:enabled`);
    }
  }
  function back() {
    marked = '';
    writing = false;
    const i = selected ? inTier(pointer().tier).indexOf(selected) % per() : -1;
    selected = undefined;
    showIndex = false;
    render(i < 0 ? '' : `[data-item="${i}"]`);
  }
  function openResult(i: number) {
    const result = matches()[i];
    if (!result) return;
    key = result.key;
    const p = pointer();
    p.tier = result.e.group ?? '';
    p.page = Math.floor(inTier(p.tier).indexOf(result.e) / per());
    selected = book[key].style === 'reading' || (key === 'stones' && p.tier === 'common') ? undefined : result.e;
    showIndex = false;
    render('[data-book-back]');
  }
  /** Closed from two leaves to one, the book keeps a search in sight, and the keys in hand. */
  const refold = () => {
    if (mobile.matches && query && !selected) showIndex = true;
    root.classList.toggle('f-index', showIndex || !!selected);
    const at = document.activeElement;
    if (at === document.body || (at instanceof HTMLElement && root.contains(at) && !at.offsetWidth)) root.focus({ preventScroll: true });
  };
  mobile.addEventListener('change', refold);
  root.addEventListener('input', (ev) => {
    const el = ev.target;
    if (el instanceof HTMLInputElement) {
      query = el.value;
      searchPage = 0;
      left.querySelector('.f-contents')!.innerHTML = indexBody();
    }
  });
  root.addEventListener('change', (ev) => {
    if (ev.target instanceof HTMLSelectElement) {
      // As the page arrows do, a turned page closes the note being written on the last one.
      marked = '';
      writing = false;
      selected = undefined;
      pointer().page = +ev.target.value;
      render('select');
    }
  });
  root.addEventListener('click', (ev) => {
    const el = (ev.target as Element).closest('button');
    if (!el || el.disabled || el.dataset.act) return;
    const d = el.dataset;
    // Pages are turned, and marks pressed, in quick succession. Any other key gives way to new ones.
    if (!d.turn && !d.find && !d.mark) turnPage();
    if (d.mark) return touch(d.mark);
    if (d.note) return note(d.note);
    marked = '';
    writing = false;
    if (d.turn) return turn(+d.turn);
    if (d.bookBack !== undefined) return back();
    if (d.contents !== undefined) {
      selected = undefined;
      showIndex = true;
      query = '';
      searchPage = 0;
      render('[aria-current=true]');
    } else if (d.page) {
      key = d.page;
      selected = undefined;
      showIndex = false;
      render('[aria-current=true]');
    } else if (d.tier) {
      pointer().tier = d.tier;
      pointer().page = 0;
      selected = undefined;
      render('[data-tier][aria-pressed=true]');
    } else if (d.item !== undefined) {
      const p = pointer(),
        entry = inTier(p.tier)[p.page * per() + +d.item];
      if (entry === selected) return back();
      selected = entry;
      showIndex = false;
      render(mobile.matches ? '[data-book-back]' : '[data-item][aria-pressed=true]');
    } else if (d.result !== undefined) openResult(+d.result);
    else if (d.find) {
      searchPage += +d.find;
      render(`[data-find="${d.find}"]:enabled`);
    }
  });
  /** The entry on show: the one chosen, or the only one on the page. */
  const reading = () => selected ?? inTier(pointer().tier)[pointer().page * per()];
  function note(what: string) {
    const field = root.querySelector<HTMLTextAreaElement>('.f-write textarea');
    if (what === 'save' && field) writeNote(place(reading()), field.value);
    writing = what === 'open';
    render(writing ? '.f-write textarea' : '[data-note="open"]', what !== 'leave');
  }
  root.addEventListener('keydown', (ev) => {
    if (ev.target instanceof HTMLTextAreaElement) {
      if (ev.key === 'Escape' || (ev.key === 'Enter' && !ev.shiftKey)) {
        ev.preventDefault();
        ev.stopPropagation();
        note(ev.key === 'Escape' ? 'leave' : 'save');
      }
      return;
    }
    if (ev.target instanceof HTMLSelectElement) return;
    if (ev.target instanceof HTMLInputElement) {
      if (ev.key === 'Enter') {
        ev.preventDefault();
        openResult(searchPage * 6);
      }
      if (ev.key === 'Escape' && query) {
        ev.preventDefault();
        query = '';
        searchPage = 0;
        render('input', false);
      }
      return;
    }
    if (ev.key === 'Escape' && (selected || query || (mobile.matches && showIndex))) {
      ev.preventDefault();
      if (selected) back();
      else if (query) {
        query = '';
        searchPage = 0;
        render();
      } else back();
    }
    if (ev.key === '/' && !ev.ctrlKey && !ev.metaKey) {
      ev.preventDefault();
      selected = undefined;
      showIndex = true;
      render('input', false);
    }
    if (
      ['ArrowLeft', 'ArrowRight', 'PageUp', 'PageDown'].includes(ev.key) &&
      !ev.altKey &&
      !ev.metaKey &&
      !ev.ctrlKey
    ) {
      if (mobile.matches && (selected || showIndex)) return;
      ev.preventDefault();
      turn(ev.key === 'ArrowLeft' || ev.key === 'PageUp' ? -1 : 1);
    }
  });
  root.addEventListener('copyists', () => { if (!selected) fillLeft(); });
  render('', false);
  return () => mobile.removeEventListener('change', refold);
}
