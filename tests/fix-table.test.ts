import { describe, expect, it } from 'vitest';
import { createRun, keyTargets } from '../src/game/game';
import type { RelicId } from '../src/game/types';
import { relicTray, type RelicMode } from '../src/relictray';
import { coveredShare } from '../src/view';

// The sources as written: Vitest hands a stylesheet import over empty, and the project carries no Node types.
const { readFileSync } = await import('node:fs' as string);
const source = (path: string): string => readFileSync(new URL(`../src/${path}`, import.meta.url), 'utf8');
const view = source('view.ts');

interface Rule { media: string; selector: string; body: string }

/** Every plain rule of a stylesheet, with the at-rules it stands in. */
function rules(path: string): Rule[] {
  const out: Rule[] = [];
  const text = source(path).replace(/\/\*[\s\S]*?\*\//g, '');
  const heads: string[] = [];
  let from = 0;
  for (let at = 0; at < text.length; at += 1) {
    if (text[at] === '{') {
      heads.push(text.slice(from, at).replace(/\s+/g, ' ').trim());
      from = at + 1;
    } else if (text[at] === '}') {
      const selector = heads.pop() ?? '';
      if (!selector.startsWith('@')) {
        const media = heads.filter((head) => /^@(media|container)/.test(head)).join(' and ');
        out.push({ media, selector, body: text.slice(from, at).replace(/\s+/g, ' ').trim() });
      }
      from = at + 1;
    } else if (text[at] === ';' && heads.at(-1)?.startsWith('@')) from = at + 1;
  }
  return out;
}

const style = rules('style.css');
const compact = rules('compact.css');
const controls = rules('controls.css');
const table = rules('engraved/table.css');
const sheet = rules('engraved/table-sheet.css');
// The table with its board beside everything else: short windows, and in the Painted Edition every middling one.
const SHORT = '@container beside (min-width: 0px)';
/** A rule by part of its selector, and of its media query when it is given. */
const find = (from: Rule[], selector: string, media?: string): Rule[] =>
  from.filter((rule) => rule.selector.includes(selector) && (media == null || (media ? rule.media.includes(media) : !rule.media)));

describe('a way to the pause menu without a keyboard', () => {
  it('puts the Pause key on the table and in the Workshop, in both editions', () => {
    expect(view).toMatch(/^ *\$\{keyButton\('pause', 'Pause', 'table-pause'\)\}$/m);
    expect(view).toMatch(/const pause = '<button type="button" class="tool" data-act="pause">/);
    expect(view).toMatch(/<div class="den-tools">[^\n]*\$\{pause\}<\/div>/);
  });

  it('never hides it, at any size', () => {
    for (const rule of [...style, ...compact, ...controls, ...table, ...sheet]) {
      if (/\.table-pause|data-act="pause"/.test(rule.selector)) expect(rule.body, rule.selector).not.toMatch(/display: none/);
    }
  });

  it('rests it while an action plays, in both editions', () => {
    expect(view).toMatch(/^ {4}root\.querySelector<HTMLButtonElement>\('\.table-pause'\)!\.disabled = next\.animating;$/m);
    // The foot of the plate is drawn in the engraved edition only.
    const foot = view.slice(view.indexOf('function updateTableFoot('));
    expect(foot.slice(0, foot.indexOf('\n  }\n'))).not.toContain('.table-pause');
  });

  it('answers a finger over 44px, whatever size it is printed', () => {
    const [reach] = find(controls, '[data-act="pause"] span::after');
    expect(Number(reach.body.match(/--finger: (\d+)px/)?.[1])).toBeGreaterThanOrEqual(44);
    expect(reach.body).toContain('inset: min(0px, (100% - var(--finger)) / 2)');
    expect(find(sheet, '.table-pause span::after')[0].body).toContain('44px');
  });
});

describe('the table on a short landscape window', () => {
  it('scrolls a long relic rack in its row instead of widening the column', () => {
    expect(find(compact, '#world .instrument .flank.right', SHORT)[0].body).toContain('grid-template-columns: minmax(0, 1fr)');
    expect(find(compact, '#world .instrument .relic-rack', SHORT)[0].body).toContain('min-width: 0');
    const rack = find(compact, '#world .instrument .relic-rack #relics', SHORT).find((rule) => rule.body.includes('overflow-x: auto'));
    // Centered, the first medals of a rack too long for its row could not be scrolled to.
    expect(rack?.body).toContain('justify-content: flex-start');
  });

  it('sets a long score smaller, by its characters, clear of the target', () => {
    expect(find(compact, '.odometer #score', SHORT)[0].body).toContain('var(--digits, 4)');
    expect(find(compact, '.pediment .odometer', SHORT)[0].body).toContain('grid-template-columns: max-content max-content');
    expect(find(rules('engraved/illumination.css'), '.odometer #score')[0].body).toContain('var(--digits, 4)');
    // Both editions count them.
    expect(view).toMatch(/^ {4}score\.style\.setProperty\('--digits'/m);
  });

  it('leaves the word Measure off the painted disc, which is narrower than it', () => {
    const [label] = find(compact, '.measure-disc .label', SHORT);
    expect(label.selector).toContain(':not(.edition-engraved)');
    expect(label.body).toBe('display: none;');
    expect(view).toContain('id="measure-disc" role="group" aria-label="Measure');
  });
});

describe('what the engraved table prints', () => {
  it('keeps the painted slip off the last word of the Intensity', () => {
    const slips = style.filter((rule) => rule.selector.includes('[data-strain="4"] .composure-word') && rule.body.includes('clip-path'));
    expect(slips).toHaveLength(1);
    expect(slips[0].selector).toContain('.look-new:not(.edition-engraved)');
  });

  it('prints the Affliction\'s marks in paper ink on the black slip at every size', () => {
    const [marks] = find(table, '.challenge-plate .plate-icons svg', '');
    expect(marks.body).toContain('stroke: var(--mark) !important');
    // The painted plate is as dark, and lays paper under each mark.
    const [paper] = find(style, '.plate-icons .aff-icon', '').filter((rule) => rule.body.includes('background'));
    expect(paper.selector).toContain(':root:not(.edition-engraved)');
    expect(paper.body).toContain('var(--bone)');
    // Dormancy is drawn in hairlines, which fade into that paper at the plate's size.
    const [sleep] = find(style, '.plate-icons .aff.dormant', '');
    expect(sleep.selector).toContain(':root:not(.edition-engraved)');
    expect(sleep.body).toContain('stroke: var(--lacquer) !important');
  });

  it('inks in a scored pip of the peal off the sheet as on it', () => {
    expect(find(table, '.peal i.rung', '')[0].body).toContain('background: var(--hand-ink)');
  });

  it('holds every counter it can draw inside the tray', () => {
    // The tray is 80 of the plate's units wide and stands 24 high, below the first row's top.
    const drawn = Number(view.match(/const total = Math\.min\((\d+)/)![1]);
    const unit = (body: string, property: string) => {
      const set = body.match(new RegExp(`${property}: (?:repeat\\((\\d+), )?calc\\(([\\d.]+) \\* var\\(--pu\\)\\)`));
      return set ? { count: Number(set[1] ?? 1), size: Number(set[2]) } : null;
    };
    for (let beads = 11; beads <= drawn; beads += 1) {
      let columns = { count: 5, size: 15.5 }, row = { count: 1, size: 11 };
      for (const rule of sheet) {
        const from = rule.selector.match(/\.pegs:has\(> :nth-child\((\d+)\)\)$/)?.[1];
        if (!from || beads < Number(from)) continue;
        columns = unit(rule.body, 'grid-template-columns') ?? columns;
        row = unit(rule.body, 'grid-auto-rows') ?? row;
      }
      expect(columns.count * columns.size, `${beads} beads across`).toBeLessThan(77.6);
      expect(Math.ceil(beads / columns.count) * row.size, `${beads} beads down`).toBeLessThan(24);
    }
  });

  it('never breaks a short multiplier on the live score card', () => {
    const [figure] = find(rules('engraved/score.css'), '.score-live .score-entry b');
    expect(figure.body).toContain('flex: none');
    // An exact figure of any length still wraps.
    expect(figure.body).toContain('overflow-wrap: anywhere');
  });
});

describe('the Workshop\'s tools on a phone', () => {
  it('wraps them, now that there may be six', () => {
    for (const rule of find(compact, '#world .den .den-tools')) expect(rule.body).not.toContain('nowrap');
  });
});

describe('the relic tray while it asks for a choice', () => {
  const asking = (relic: RelicId, mode: RelicMode | null) => {
    for (let seed = 1; seed < 60; seed += 1) {
      const base = createRun(seed);
      const state = { ...base, relics: [relic], relicsAcquired: [relic] };
      if (relic === 'the-black-key' && !keyTargets(state).length) continue;
      return relicTray(state, mode, null)!;
    }
    throw new Error(relic);
  };

  it('names the key that puts the choice away', () => {
    const book = asking('the-open-book', { kind: 'book', order: [] } as RelicMode);
    expect(book.keys.filter((key) => key.on).map((key) => key.label)).toEqual(['Cancel']);
    expect(book.arranging).toBe(true);
    expect(book.pages.length).toBeGreaterThan(1);
    expect(asking('the-open-book', null).keys[0].label).not.toBe('Cancel');
    const key = asking('the-black-key', { kind: 'key' } as RelicMode);
    expect(key.keys.filter((entry) => entry.on).map((entry) => entry.label)).toEqual(['Cancel']);
    expect(key.choices.length).toBeGreaterThan(0);
  });

  it('sets that key beside the question, so the choices fit beneath in the engraved tray', () => {
    expect(view).toMatch(/classList\.toggle\('asking', !picking && !!tray\?\.prompt && \(tray\.choices\.length > 0 \|\| tray\.arranging\)\)/);
    expect(find(table, '.relic-tray.asking', '')[0].body).toContain('flex-flow: row wrap');
    expect(find(table, '.relic-tray.asking > :is(.choices, .book-pages)', '')[0].body).toMatch(/order: 1; flex: 1 0 100%/);
  });

  it('has room of its own above the painted hand in one column', () => {
    const [own] = find(style, '.relic-tray', '(min-width: 660px) and (max-width: 1060.98px) and (min-height: 561px)');
    expect(own.selector).toContain(':root:not(.edition-engraved)');
    expect(own.body).toContain('position: static');
    expect(own.body).toContain('transform: none');
    // The stage grows with what stands in it, so a share of its width would let many keys stretch the table past the window.
    expect(own.body).toMatch(/max-width: min\(100vw - \d+px, .*var\(--face\)/);
    expect(own.body).not.toMatch(/max-width:[^;]*%/);
  });

  it('is only as wide as its widest row when cramped, clear of the painted keys beside the board', () => {
    const [cramped] = find(style, '.relic-tray.cramped.asking', '');
    expect(cramped.body).toContain('display: grid; grid-template-columns: auto auto');
    expect(find(style, '.relic-tray.cramped.asking > :is(.choices, .book-pages)', '')[0].body).toContain('grid-column: 1 / -1');
  });

  // scripts/check-relic-tray.cjs measures both in the browser.
  it('is fitted again once the rest of the table stands, when the Workshop gives way to it, and when its type comes', () => {
    expect(view).toMatch(/updateInstrument\(next\);\s+(?:\/\/[^\n]+\s+)?if \(trayDrawn\) refitTray\(\);/);
    const swap = view.slice(view.indexOf('const swap = () => {'), view.indexOf('const settle = () => {'));
    expect(swap).toMatch(/world\.dataset\.at = inDen \? 'den' : 'table';[^]+if \(!inDen\) refitTray\(\);/);
    expect(view).toContain("document.fonts?.addEventListener('loadingdone', refitTray);");
    expect(view).toMatch(/passCovered\(\);\s+refitTray\(\);\s+\}\);/);
  });

  it('leaves the Crescendo its plate when it rises over the frame, and the Omen\'s sign makes room', () => {
    expect(view).toContain("classList.toggle('tray-lifted', tray.top < frame.bottom + 7 && tray.left < frame.right)");
    expect(find(style, '#world .instrument .tray-lifted .bridge', '')[0].body).toMatch(/bottom: auto; top: -\d+px;/);
    expect(find(compact, '#world .instrument .tray-lifted .bridge')[0].body).toBe('top: -2px;');
    expect(find(style, '.tray-lifted .board-omen', '')[0].body).toContain('max-width: calc(100% - var(--plate-room))');
    expect(find(compact, '.tray-lifted .board-omen')[0].body).toBe('visibility: hidden;');
  });
});

describe('what lies over what', () => {
  it('opens a relic\'s tooltip beside its medal, as a stone\'s opens beside the stone', () => {
    const anchor = view.match(/const anchor = [^\n]+/)?.[0] ?? '';
    expect(anchor).toContain('#relics .medal');
    // Written in transform, its place was turned about the page's corner with the slip's own tilt.
    expect(view).toContain('tip.style.translate = `${left}px ${top}px`');
    expect(view).not.toContain('tip.style.transform');
  });

  it('lifts the focused card so the next one does not cut its ring', () => {
    expect(find(controls, '#hand .card:focus').some((rule) => /z-index: 2/.test(rule.body) && !rule.selector.includes('.point-cursor'))).toBe(true);
  });

  it('keeps the case\'s heading clear of its ribbon on a phone', () => {
    const [heading] = find(style, '.hand-eyebrow', '(max-width: 560px)').filter((rule) => rule.body.includes('padding-right: 54px'));
    expect(heading.selector).toBe('.reckon-sheet > .hand-eyebrow');
  });

  it('lets the study\'s first plates shrink their names with the sign', () => {
    const floor = find(style, '.plate.primary .plate-name', '').map((rule) => rule.body.match(/font-size: max\((\d+)px, 6cqw\)/)?.[1]).find(Boolean);
    // "Continue Attempt" is 9.3 times its type size; beside the jewel and the star a 190px plate leaves it about 142px.
    expect(Number(floor) * 9.3).toBeLessThan(142);
  });

  it('stacks the cabinet\'s drawers in a tall narrow window, where four slots abreast are narrower than their art', () => {
    const [bay] = find(style, '.cabinet-bay', '(max-width: 899px)');
    expect(bay.media).toContain('aspect-ratio < 1');
    expect(bay.body).toBe('grid-template-columns: 1fr;');
  });
});

describe('two points engraved with The Reversal', () => {
  it('moves the choice to the second key pressed, instead of closing it', () => {
    const main = source('main.ts');
    const keys = main.slice(main.indexOf('function relicKey('));
    // The case of the other point puts the old choice away first, so the toggle has to look at what is open now.
    expect(keys).toMatch(/if \(mode\?\.kind === 'reverse' && mode\.from !== Number\(a\)\) session\.relicMode = null;\s*return toggle\(/);
    expect(keys.slice(0, keys.indexOf('};'))).toContain('session.relicMode = session.relicMode?.kind === next.kind ? null : next;');
  });
});

describe('a Crescendo held while the Attempt was left', () => {
  it('says so again on the page built when the Attempt is continued', () => {
    const bridge = view.slice(view.indexOf('function updateBridge(next: Model) {'), view.indexOf('function updateTier(next: Model) {'));
    expect(bridge).toMatch(/if \(next\.chainHeld\) bridge\.querySelector\('#held'\)!\.textContent = ENGRAVED \? 'Score next to continue' : heldLine\(next\.chain\);/);
  });
});

describe('a sheet over the table on a phone', () => {
  it('keeps a finger dragged beside it, or past its end, from scrolling the table behind', () => {
    for (const selector of ['.overlay', '.reckon-sheet', '::backdrop']) {
      const [rule] = style.filter((one) => one.selector === selector && !one.media);
      expect(rule.body, selector).toMatch(/overflow(-y)?: (auto|hidden);/);
      expect(rule.body, selector).toContain('overscroll-behavior: contain;');
    }
  });

  it('breaks the words of the lesson\'s key in the Ledger, whose column can be narrower than they are', () => {
    expect(source('lesson.css')).toContain('#app .gatefold .lesson-goal .key { white-space: normal; }');
  });
});

describe('a double click on a key that opens a page', () => {
  it('marks no word of what it opens', () => {
    const [keys] = style.filter((one) => one.body.endsWith(' user-select: none;') && one.selector.startsWith('button,'));
    expect(keys.selector.split(', ')).toEqual(expect.arrayContaining(['.table', '.den', '.overlay', '.cabinet', '.settings']));
    expect(keys.body).toContain('-webkit-user-select: none;');
    // The Codex and the dialogs can be copied from, so there only the second press of the pair is refused. The dialogs stand in the body, outside the root, so the document has to listen.
    expect(view).toMatch(/document\.addEventListener\('mousedown', \(event\) => \{\s*if \(event\.detail > 1 && event\.target !== pressed && !\(event\.target as Element\)\.closest\('button, input, select, textarea'\)\) event\.preventDefault\(\);\s*else pressed = event\.target;/);
  });
});

// scripts/check-pad.cjs walks both in the browser, and closes them in every way.
describe('the Tab key and the controller under the open record and the open rules', () => {
  const pass = view.slice(view.indexOf('function passCovered() {'), view.indexOf('function showRecord() {'));

  it('pass over what lies under them, all but an edge', () => {
    const sheet = { left: 200, top: 100, right: 700, bottom: 500 };
    const stone = (left: number, top: number) => coveredShare({ left, top, right: left + 58, bottom: top + 58 }, sheet);
    expect(stone(400, 300)).toBe(1);
    expect(stone(194, 300)).toBeGreaterThan(0.8);
    expect(stone(185, 300)).toBeLessThan(0.8);
    expect(stone(192, 92)).toBeLessThan(0.8);
    expect(stone(100, 300)).toBe(0);
    expect(coveredShare({ left: 300, top: 200, right: 430, bottom: 200 }, sheet)).toBe(0);
    expect(pass).toContain('key.inert = !!over && !sheet!.contains(key) && coveredShare(key.getBoundingClientRect(), over) > 0.8;');
  });

  it('go by the rules as they open and close, and as the stand is drawn again', () => {
    expect(pass).toContain("under('.stand button', root.querySelector('#notice-rules:not([hidden])'));");
    // The till stays over them at the foot of a narrow window.
    const markup = view.slice(view.indexOf('function denWaresMarkup('), view.indexOf('function denWaresMarkup(') + 3000);
    expect(markup.indexOf('</section>')).toBeLessThan(markup.indexOf('tillMarkup('));
    const fold = view.slice(view.indexOf('function foldRules(open: boolean) {'));
    expect(fold.slice(0, fold.indexOf('\n  }\n'))).toMatch(/panel\.hidden = !open;\s*passCovered\(\);/);
    const drawn = view.slice(view.indexOf('host.innerHTML = denWaresMarkup(next, pick, rulesOpen);'));
    expect(drawn.slice(0, drawn.indexOf('standKey(host, again)?.focus('))).toContain('passCovered();');
    // A ware pointed at beside them has its own Buy key drawn under them.
    const picked = view.slice(view.indexOf('detail.outerHTML = detailFor(model, chosen);'));
    expect(picked.slice(0, picked.indexOf('}'))).toContain('passCovered();');
  });

  it('give the focus back to the key that opened the rules, before they fold away with the one that had it', () => {
    const fold = view.slice(view.indexOf('function foldRules(open: boolean) {'));
    const back = fold.indexOf("if (!open && panel?.contains(document.activeElement)) notice?.querySelector<HTMLElement>('.notice-more')?.focus();");
    expect(back).toBeGreaterThan(-1);
    expect(back).toBeLessThan(fold.indexOf('panel.hidden = !open;'));
  });

  it('pass over the relics, the points and the stones the record covers, until it is folded or put away', () => {
    expect(pass).toContain("under('#relics .medal, .face :is(.seat, .piece)', root.querySelector('#measure-record:not([hidden], .folded) .kept-sheet'));");
    // Before the record put away returns early, or a relic would stay out of reach in the next Measure.
    const update = view.slice(view.indexOf('function updateRecord(next: Model) {'), view.indexOf('function passCovered() {'));
    expect(update).toMatch(/passCovered\(\);\s*if \(!record\) return;/);
    // And again when the key of a Deeper Measure is set into the record, which makes it taller.
    const main = source('main.ts');
    expect(main.slice(main.indexOf('  deeperControls('))).toMatch(/^[^\n]+\n  if \(session\.record\) view\.passCovered\(\);\n/);
    // And once the table has its boxes back: on a narrow window it has none while the Workshop is in view.
    const swap = view.slice(view.indexOf('const swap = () => {'), view.indexOf('const settle = () => {'));
    expect(swap.indexOf('passCovered();')).toBeGreaterThan(swap.indexOf('world.dataset.at ='));
    const resize = view.slice(view.indexOf("window.addEventListener('resize', () => {"));
    expect(resize.slice(0, resize.indexOf('\n  });'))).toContain('passCovered();');
  });
});
