import { LEAF, MARK, PIGMENT, PIGMENT_LINE, PRINT, cutCssText, cutFill, cutStroke, cutTint, lightness, parseColor, stoneTintOf, token, withAlpha, type Cut, type Rgba, type Tint } from './tincture';
import { linesAt, useCssTokens } from './svg';

/**
 * The engraved edition's press for the stylesheet. The painted edition's rules color its pages,
 * panels, keys and lettering, and color the parts of drawings named by class. This reads every rule
 * once, at load, and prints its colors: lettering in ink (red kept for rubrics), surfaces as paper,
 * rules and borders in ink, shadows and glows taken off, and the fills and strokes of drawings as
 * paper, ink or lines. Lines are read through custom properties that ./svg.ts sets on each drawing for
 * its own spacing, with a middling spacing behind them for a drawing not yet printed.
 *
 * The edition's own stylesheet (src/engraved/index.css) is set inside `@supports (--engraved: 1)` so that it
 * can be told apart here and is left as written. It is read after this has run, and wins.
 */

const COLOR_PROPS = ['color', 'background-color', 'border-top-color', 'border-right-color', 'border-bottom-color', 'border-left-color', 'outline-color', 'text-decoration-color', 'caret-color', 'column-rule-color', 'accent-color'];
const SHADOWS = ['box-shadow', 'text-shadow'];
/** The spacing for lines in a drawing that has not been printed yet: about a 64-unit drawing at 48 pixels. */
const DEFAULT_GAP = 2;

let palette = new Map<string, string>();

/** A value with the root's custom properties put in, so its colors can be read. */
export function resolveVars(value: string, vars: ReadonlyMap<string, string>, depth = 0): string {
  if (depth > 6 || !value.includes('var(')) return value;
  return resolveVars(
    value.replace(/var\(\s*(--[\w-]+)\s*(?:,\s*([^()]*(?:\([^()]*\)[^()]*)*))?\)/g, (whole, name: string, fallback?: string) => vars.get(name) ?? fallback?.trim() ?? whole),
    vars,
    depth + 1,
  );
}

/** A surface, printed: paper, the plate mark's a shade darker where the painted surface was dark, and a veil of paper where it was laid thinly over something. */
function paperFor(c: Rgba): string {
  if (c.a < 0.9) return withAlpha(LEAF, Math.min(0.92, c.a + 0.2));
  return lightness(c) > 0.5 ? LEAF : MARK;
}

/**
 * Shadows and glows are taken off. Lettering keeps one thing in their place: a clearing of paper close
 * round the letters, as an engraver leaves the ground bare where a word is cut across a toned field.
 */
const CLEARING = `0 0 1.5px ${LEAF}, 0 0 3px ${LEAF}`;
function printShadow(prop: string): string {
  return prop === 'text-shadow' ? CLEARING : 'none';
}

/**
 * The stone's color a rule paints in, when the rule is for something of that color (`.red`, `.blue`,
 * `.green`, `.prismatic`) and paints it in that stone's ink: those keep their wash.
 */
function tintOfRule(selector: string, c: Rgba): Tint | null {
  const t = stoneTintOf(c);
  return t && new RegExp(`\\.${t}(?![\\w-])`).test(selector) ? t : null;
}

/** A drawing's fill or stroke as the stylesheet sets it, printed. */
function printPaint(prop: 'fill' | 'stroke', value: string, wanted: Extract<Cut, { kind: 'lines' }>[], selector: string): string | null {
  const resolved = resolveVars(value, palette).trim();
  const c = parseColor(resolved);
  if (!c) return null;
  const tint = tintOfRule(selector, c);
  if (tint && prop === 'stroke') return PIGMENT_LINE[tint];
  const cut = tint ? cutTint(tint) : prop === 'stroke' ? cutStroke(c) : cutFill(c);
  if (cut.kind === 'none') return 'none';
  if (cut.kind === 'solid') return withAlpha(cut.color, cut.alpha);
  wanted.push(cut);
  return `var(--eg-${token(cut)}, url(#${linesAt(cut, DEFAULT_GAP)}))`;
}

function printFilter(value: string): string {
  // Shadows and glows go. A thing dimmed (a key that cannot be pressed) is printed fainter instead of
  // darker, as paper cannot be darkened; any other filter the game animates with is left to work.
  const rest = value
    .replace(/drop-shadow\((?:[^()]|\([^()]*\))*\)/g, '')
    .replace(/brightness\(\s*([\d.]+)(%?)\s*\)/g, (whole, n: string, pct: string) => {
      const b = parseFloat(n) / (pct ? 100 : 1);
      return b < 1 ? `opacity(${Math.max(0.4, Math.round(b * 100) / 100)})` : whole;
    })
    .trim();
  return rest || 'none';
}

function printRule(style: CSSStyleDeclaration, wanted: Extract<Cut, { kind: 'lines' }>[], selector = '') {
  for (let i = 0; i < style.length; i++) {
    const prop = style[i];
    const value = style.getPropertyValue(prop);
    const important = style.getPropertyPriority(prop);
    if (!value) continue;
    let next: string | null = null;
    if (prop === 'fill' || prop === 'stroke') next = printPaint(prop, value, wanted, selector);
    else if (prop === 'color') {
      const c = parseColor(resolveVars(value, palette));
      const tint = c && tintOfRule(selector, c);
      if (c) next = tint ? PIGMENT_LINE[tint] : cutCssText(c);
    } else if (prop === 'background-color') {
      const c = parseColor(resolveVars(value, palette));
      const tint = c && tintOfRule(selector, c);
      if (c && c.a > 0.04) next = tint ? PIGMENT[tint] : paperFor(c);
    } else if (COLOR_PROPS.includes(prop)) {
      const c = parseColor(resolveVars(value, palette));
      if (c) next = withAlpha(PRINT, c.a);
    } else if (prop === 'background-image') {
      if (value.includes('gradient(')) next = 'none';
    } else if (SHADOWS.includes(prop)) {
      if (value !== 'none') next = printShadow(prop);
    } else if (prop === 'filter' || prop === '-webkit-filter') {
      if (value.includes('drop-shadow') || value.includes('brightness')) next = printFilter(value);
    } else if (prop === 'stop-color' || prop === 'flood-color' || prop === 'lighting-color') {
      const c = parseColor(resolveVars(value, palette));
      if (c) next = withAlpha(PRINT, c.a);
    } else if (prop.startsWith('--') && !prop.startsWith('--tex-') && !prop.startsWith('--eg-')) {
      // A rule's own color, kept in a custom property for its parts to use: printed as ink or paper.
      const c = parseColor(value.trim());
      if (c) next = withAlpha(lightness(c) >= 0.64 ? MARK : PRINT, c.a);
    }
    if (next !== null && next !== value) style.setProperty(prop, next, important);
  }
}

function walk(rules: CSSRuleList, wanted: Extract<Cut, { kind: 'lines' }>[]) {
  for (const rule of rules) {
    if (rule instanceof CSSSupportsRule && rule.conditionText.includes('--engraved')) continue;
    if (rule instanceof CSSStyleRule) printRule(rule.style, wanted, rule.selectorText);
    if ('cssRules' in rule && (rule as CSSGroupingRule).cssRules) walk((rule as CSSGroupingRule).cssRules, wanted);
    if (rule instanceof CSSKeyframesRule) for (const k of rule.cssRules) printRule((k as CSSKeyframeRule).style, wanted);
  }
}

/** The root's custom properties, from the first `:root` rule that sets the nine inks. */
function readPalette(): Map<string, string> {
  const vars = new Map<string, string>();
  const root = getComputedStyle(document.documentElement);
  for (const name of ['--lacquer', '--umber', '--bone', '--vellum', '--brass', '--gilt', '--oxblood', '--lapis', '--verdigris', '--ash', '--shade', '--shade-soft']) {
    const v = root.getPropertyValue(name).trim();
    if (v) vars.set(name, v);
  }
  return vars;
}

/**
 * The custom properties rules set for their own parts (a ware's lining, a badge's ruby), as painted,
 * so a rule that reads one can be printed for what it is. The first color a name is given is taken:
 * a name is given colors of one kind (a rarity's color, say) wherever it is set.
 */
function collectLocal(rules: CSSRuleList) {
  for (const rule of rules) {
    if (rule instanceof CSSSupportsRule && rule.conditionText.includes('--engraved')) continue;
    if (rule instanceof CSSStyleRule) {
      const st = rule.style;
      for (let i = 0; i < st.length; i++) {
        const prop = st[i];
        if (!prop.startsWith('--') || palette.has(prop) || prop.startsWith('--tex-') || prop.startsWith('--eg-')) continue;
        const value = st.getPropertyValue(prop).trim();
        if (parseColor(resolveVars(value, palette))) palette.set(prop, value);
      }
    }
    if ('cssRules' in rule && (rule as CSSGroupingRule).cssRules) collectLocal((rule as CSSGroupingRule).cssRules);
  }
}

const done = new WeakSet<CSSStyleSheet>();

/** Prints every stylesheet on the page, and any that arrives later. */
export function pressStylesheets(): void {
  palette = readPalette();
  const wanted: Extract<Cut, { kind: 'lines' }>[] = [];
  const sweep = () => {
    const fresh: CSSRuleList[] = [];
    for (const sheet of document.styleSheets) {
      if (done.has(sheet)) continue;
      let rules: CSSRuleList;
      try { rules = sheet.cssRules; } catch { continue; }
      done.add(sheet);
      fresh.push(rules);
    }
    for (const rules of fresh) collectLocal(rules);
    for (const rules of fresh) walk(rules, wanted);
    useCssTokens(wanted);
  };
  sweep();
  // Sheets still loading, and those the build or the fonts add later.
  for (const link of document.querySelectorAll('link[rel="stylesheet"]')) link.addEventListener('load', sweep);
  new MutationObserver(() => sweep()).observe(document.head, { childList: true, subtree: true, characterData: true });
}

export { PRINT };
