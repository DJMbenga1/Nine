import { describe, expect, it } from 'vitest';
import { fractureMark, severanceMark } from '../src/art/afflictions';
import { INK } from '../src/art/palette';
import { caseLight } from '../src/art/props';

// The stylesheet as written: Vitest hands a stylesheet import over empty, and the project carries no Node types.
const { readFileSync } = await import('node:fs' as string);
const css: string = readFileSync(new URL('../src/style.css', import.meta.url), 'utf8');

interface Rule { selectors: string[]; body: string }

/** Every plain rule of the stylesheet: its selectors, split at top-level commas, and its declarations. */
function rules(source: string): Rule[] {
  const out: Rule[] = [];
  const plain = source.replace(/\/\*[\s\S]*?\*\//g, '');
  for (const match of plain.matchAll(/([^{}]+)\{([^{}]*)\}/g)) {
    const head = match[1].trim();
    if (!head || head.startsWith('@')) continue;
    const selectors: string[] = [];
    let depth = 0;
    let part = '';
    for (const ch of head) {
      if (ch === '(') depth += 1;
      if (ch === ')') depth -= 1;
      if (ch === ',' && depth === 0) {
        selectors.push(part.trim());
        part = '';
      } else part += ch;
    }
    selectors.push(part.trim());
    out.push({ selectors, body: match[2] });
  }
  return out;
}

/** A declaration's value, or null when the rule does not set the property. */
function value(body: string, property: string): string | null {
  const match = body.match(new RegExp(`(?:^|;)\\s*${property}\\s*:\\s*([^;]+)`));
  return match ? match[1].trim() : null;
}

/** The properties a transition list names. */
function transitioned(list: string): string[] {
  return list.split(',').map((item) => item.trim().split(/\s+/)[0]);
}

const RULES = rules(css);

describe('the mill lamps under the Omen table', () => {
  // K234: the Omen table's shared transition once eased every groove's stroke over 2.4 s, so a preview
  // or a scoring glow came on and went out slowly in every Measure, Omen or none.
  it('never eases a lamp\'s color, only its shine', () => {
    const eased = RULES.filter((rule) => rule.selectors.some((s) => /\.mill\b[^,]*\s\.lamp$/.test(s)) && value(rule.body, 'transition') != null);
    expect(eased.length).toBeGreaterThan(0);
    for (const rule of eased) {
      const list = value(rule.body, 'transition') as string;
      if (list === 'none') continue;
      expect(transitioned(list), rule.selectors.join(', ')).toEqual(['opacity']);
    }
  });

  it('still lets the grooves lose their shine slowly under The Snapped Threads', () => {
    expect(RULES.some((rule) => rule.selectors.includes('.look-new .mill .lamp') && /opacity 2\.4s/.test(value(rule.body, 'transition') ?? ''))).toBe(true);
    expect(RULES.some((rule) => rule.selectors.includes('.look-new .table[data-omens~="severance"] .mill .lamp') && value(rule.body, 'opacity') === '0.25')).toBe(true);
  });

  // A forming line is traced at 0.75, and the groove can be reached from that trace (previewed, scored,
  // touched) while it lasts: neither the trace nor what follows it may ease its strength in or out.
  it('lights a groove lit by play at its own strength from the first, a forming line or one reached from it', () => {
    const view: string = readFileSync(new URL('../src/view.ts', import.meta.url), 'utf8');
    const marks = [...view.matchAll(/markLines\([^,]+,\s*'([a-z-]+)'/g)].map((m) => m[1]);
    expect(marks).toContain('forming');
    const states = [...new Set(['preview', 'echo', 'glow', ...marks])].map((s) => `.${s}`).concat('[class*="fig-"]');
    const instant = RULES.filter((rule) => value(rule.body, 'transition') === 'none')
      .flatMap((rule) => rule.selectors)
      .filter((s) => s.startsWith('.look-new .mill') && s.endsWith(' .lamp'));
    for (const state of states) expect(instant.some((s) => s.includes(state)), state).toBe(true);
  });
});

describe('the candle\'s light across the case', () => {
  // K233: `.case-light circle[fill]` also caught the black holes of the light's masks, so the Waning Moon
  // and the Black Sun filled them in and the engraved shade showed through the lit part of the case.
  it('recolors only the light\'s pools, never the holes its masks are cut with', () => {
    for (const rule of RULES) {
      if (value(rule.body, 'fill') == null) continue;
      for (const selector of rule.selectors.filter((s) => s.includes('.case-light'))) {
        // Written `:where(.case-light) > circle.cl-hole` where an Omen's rule names it, to keep its weight.
        expect(selector).toMatch(/\.case-light\)? > circle/);
      }
    }
  });

  it('keeps the pools, and only the pools, directly under the light', () => {
    const svg = caseLight(19);
    const direct: string[] = [];
    const nested: string[] = [];
    let depth = 0;
    for (const tag of svg.matchAll(/<(\/?)([a-z]+)([^>]*?)(\/?)>/g)) {
      const [, closing, name, attrs, selfClosing] = tag;
      if (closing) { depth -= 1; continue; }
      if (name === 'circle') (depth === 1 ? direct : nested).push(attrs.match(/fill="([^"]+)"/)?.[1] ?? '');
      if (!selfClosing) depth += 1;
    }
    expect(direct.length).toBeGreaterThan(0);
    expect(new Set(direct)).toEqual(new Set([INK.gilt]));
    expect(nested.length).toBeGreaterThan(0);
    expect(new Set(nested)).toEqual(new Set(['#000']));
  });

  // K235: the shared transition's shorthand outranked `transition: r 1.2s ease-out`, so the light's reach
  // jumped when the Measure turned and when an Omen drew it in.
  it('eases the light\'s reach wherever its circles are given a transition', () => {
    const reach = RULES.filter((rule) => value(rule.body, 'transition') != null
      && rule.selectors.some((s) => /\.case-light\b/.test(s) && /(?:circle|\.cl-hole)[^\s>+~]*$/.test(s)));
    expect(reach.length).toBeGreaterThan(0);
    for (const rule of reach) {
      expect(transitioned(value(rule.body, 'transition') as string), rule.selectors.join(', ')).toContain('r');
    }
  });
});

describe('the engraving tray\'s emphasis on the new look\'s marks', () => {
  // K240: the tray's oxblood was aimed at the old marks' parts, which the redrawn marks no longer have.
  const marks: Record<string, string[]> = {
    fracture: [fractureMark(50, 50, {}, 3), fractureMark(50, 50, { cracked: true, occupied: true }, 3), fractureMark(50, 50, { cracked: true, closed: true }, 3)],
    severance: [severanceMark(40, 50, 60, 50, 3)],
  };
  const emphasis = RULES.flatMap((rule) => rule.selectors
    .map((s) => s.match(/^\.look-new \.install-face \.aff\.([a-z-]+) \.([a-z-]+)$/))
    .filter((m): m is RegExpMatchArray => !!m)
    .map((m) => ({ kind: m[1], part: m[2], body: rule.body })));

  it('names a part of every Fracture and Severance it emphasizes, and the marks carry it', () => {
    expect(new Set(emphasis.map((e) => e.kind))).toEqual(new Set(['fracture', 'severance']));
    for (const { kind, part } of emphasis) {
      for (const svg of marks[kind]) expect(svg, `${kind} .${part}`).toContain(`class="${part}"`);
    }
  });

  it('insists on its oxblood over the inks the marks carry inline', () => {
    for (const { kind, part, body } of emphasis) {
      const property = kind === 'fracture' ? 'fill' : 'stroke';
      expect(value(body, property), `${kind} .${part}`).toBe('var(--oxblood) !important');
    }
  });

  it('leaves the old look\'s parts to the old look', () => {
    for (const svg of Object.values(marks).flat()) expect(svg).not.toMatch(/class="(?:crack|bars)"/);
  });
});
