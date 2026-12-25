import { HATCHES, LEAF, MARK, PIGMENT_LINE, PRINT, TINTS, TONES, cutFill, cutStroke, cutText, cutTint, gapIndex, hueSat, lightness, parseColor, patternId, patternMarkup, stoneTintOf, token, type Cut, type Rgba, type Tint } from './tincture';

/**
 * The engraved edition's press for drawings. Every drawing the game puts on the page is an SVG built
 * for the painted edition; this goes over each one as it arrives and prints it again: each painted
 * color becomes paper, ink or lines (./tincture.ts), at a line spacing set by how large the drawing is
 * shown, so a relic the size of a thumbnail and the study the size of the window are cut alike.
 *
 * Drawings already made as engravings (the Omens' plates, and the edition's own drawings) carry
 * `data-engraved` and pass through untouched. Colors set by the stylesheet are printed by ./css.ts,
 * which points them at custom properties this sets on each drawing for its own line spacing.
 *
 * The original colors are kept on each element (`data-eg-fill`, `data-eg-stroke`), so a drawing can be
 * cut again when it is first shown at its real size.
 */

const NS = 'http://www.w3.org/2000/svg';
const SHAPES = new Set(['path', 'rect', 'circle', 'ellipse', 'polygon', 'polyline', 'line', 'text', 'tspan', 'textPath', 'use', 'g', 'svg', 'symbol']);
const TEXTS = new Set(['text', 'tspan', 'textPath']);

let defs: SVGDefsElement | null = null;
const made = new Set<string>();
/** The sets of lines the stylesheet asks for, by token, so each drawing can be given its own spacing of them. */
let cssTokens: { token: string; cut: Extract<Cut, { kind: 'lines' }> }[] = [];

function press(): SVGDefsElement {
  if (defs?.isConnected) return defs;
  const holder = document.createElementNS(NS, 'svg');
  holder.setAttribute('aria-hidden', 'true');
  holder.setAttribute('data-engraved', '');
  holder.setAttribute('width', '0');
  holder.setAttribute('height', '0');
  holder.style.cssText = 'position:absolute;width:0;height:0;overflow:hidden';
  holder.id = 'engraving-press';
  defs = document.createElementNS(NS, 'defs');
  holder.appendChild(defs);
  document.body.appendChild(holder);
  made.clear();
  return defs;
}

/** The id of a pattern for these lines at this spacing, cut now if it has not been. */
export function linesAt(cut: Extract<Cut, { kind: 'lines' }>, gi: number): string {
  const id = patternId(cut, gi);
  if (!made.has(id)) {
    const host = press();
    const tmp = document.createElementNS(NS, 'svg');
    tmp.innerHTML = patternMarkup(id, cut.hatch, cut.tone, cut.clear, gi, cut.tint);
    host.appendChild(tmp.firstChild!);
    made.add(id);
  }
  return id;
}

/** The stylesheet's sets of lines: ./css.ts reports them once it has read the sheets. */
export function useCssTokens(cuts: Extract<Cut, { kind: 'lines' }>[]): void {
  const seen = new Map<string, Extract<Cut, { kind: 'lines' }>>();
  for (const c of cuts) seen.set(token(c), c);
  cssTokens = [...seen].map(([t, cut]) => ({ token: t, cut }));
}

/**
 * What the press reads from the page, taken ahead for a whole batch of drawings before any of them is
 * printed: each part's scale on screen, a drawing's guessed scale, and the ink `currentColor` stands
 * for. Printing a part does not move it or change its ink, so a reading taken before the batch is the
 * one taken while printing it; but a reading taken after a part has been inked makes the page work its
 * styles out again, and a drawing read part by part between its inkings was worked out once per part.
 */
let scalesRead: Map<Element, number> | null = null;
let guessesRead: Map<Element, number> | null = null;
let colorsRead: Map<Element, string> | null = null;

/** Pixels on screen for one unit of the drawing, where it is drawn; 0 when it is not drawn. */
function scaleOf(el: Element): number {
  const known = scalesRead?.get(el);
  return known === undefined ? measureScale(el) : known;
}

function measureScale(el: Element): number {
  const m = (el as SVGGraphicsElement).getScreenCTM?.();
  if (!m) return 0;
  return Math.sqrt(Math.abs(m.a * m.d - m.b * m.c));
}

/** A guess at the scale of a drawing that is not drawn yet, from its box and its viewBox. */
function guessScale(svg: SVGSVGElement): number {
  const known = guessesRead?.get(svg);
  return known === undefined ? measureGuess(svg) : known;
}

function measureGuess(svg: SVGSVGElement): number {
  const vb = svg.viewBox?.baseVal;
  const cs = getComputedStyle(svg);
  const w = parseFloat(svg.getAttribute('width') ?? '') || parseFloat(cs.width) || 0;
  if (vb && vb.width > 0 && w > 0) return w / vb.width;
  return 1;
}

/** A gradient, as the one color it averages to. */
function gradientColor(id: string): Rgba | null {
  const g = document.getElementById(id);
  if (!g || !/Gradient$/i.test(g.tagName)) return null;
  const stops = [...g.querySelectorAll('stop')];
  if (!stops.length) {
    const href = g.getAttribute('href') ?? g.getAttribute('xlink:href');
    return href?.startsWith('#') ? gradientColor(href.slice(1)) : null;
  }
  let r = 0;
  let gr = 0;
  let b = 0;
  let a = 0;
  for (const s of stops) {
    const c = parseColor(s.getAttribute('stop-color') ?? (s as SVGStopElement).style.stopColor ?? '#000') ?? { r: 0, g: 0, b: 0, a: 1 };
    const o = parseFloat(s.getAttribute('stop-opacity') ?? '1') * c.a;
    r += c.r * o;
    gr += c.g * o;
    b += c.b * o;
    a += o;
  }
  if (a <= 0) return { r: 0, g: 0, b: 0, a: 0 };
  return { r: r / a, g: gr / a, b: b / a, a: a / stops.length };
}

/** The color an attribute or inline style names, resolving gradients and currentColor. */
function colorOf(el: Element, value: string): Rgba | null | 'skip' {
  const v = value.trim();
  if (!v || v === 'none' || v === 'transparent') return 'skip';
  if (v.startsWith('url(')) {
    const id = /url\(\s*['"]?#([^'")]+)/.exec(v)?.[1];
    if (!id || id.startsWith('eg-')) return 'skip';
    return gradientColor(id) ?? 'skip';
  }
  if (v === 'currentColor' || v === 'currentcolor') return parseColor(colorsRead?.get(el) ?? getComputedStyle(el).color);
  if (v.startsWith('var(')) return 'skip';
  return parseColor(v);
}

function opacityOf(el: Element, attr: string): number {
  const v = el.getAttribute(attr);
  return v === null ? 1 : Math.max(0, Math.min(1, parseFloat(v) || 0));
}

function apply(el: Element, prop: 'fill' | 'stroke', cut: Cut, gi: number) {
  const style = (el as SVGElement).style;
  const inline = style.getPropertyValue(prop);
  const set = (value: string) => {
    if (inline) { if (style.getPropertyValue(prop) !== value) style.setProperty(prop, value); }
    else if (el.getAttribute(prop) !== value) el.setAttribute(prop, value);
  };
  if (cut.kind === 'none') { set('none'); return; }
  if (cut.kind === 'solid') {
    set(cut.color);
    const op = String(Math.round(cut.alpha * 1000) / 1000);
    if (cut.alpha < 0.999) { if (el.getAttribute(`${prop}-opacity`) !== op) el.setAttribute(`${prop}-opacity`, op); }
    else if (el.hasAttribute(`${prop}-opacity`)) el.removeAttribute(`${prop}-opacity`);
    return;
  }
  set(`url(#${linesAt(cut, gi)})`);
  // Lines carry their own tone; the painted opacity was part of the color.
  if (el.hasAttribute(`${prop}-opacity`) && el.getAttribute(`${prop}-opacity`) !== '1') el.setAttribute(`${prop}-opacity`, '1');
}

const isTint = (v: string | null | undefined): v is Tint => !!v && (TINTS as readonly string[]).includes(v);

/**
 * The stone's color an element is painted in, if it is one: named outright with `data-tint`, or
 * painted in a stone's ink inside something classed with that color (an Affliction on red stones).
 */
function tintOf(el: Element, c: Rgba): Tint | null {
  const named = el.getAttribute('data-tint');
  if (isTint(named)) return named;
  const t = stoneTintOf(c);
  if (!t) return null;
  for (let at: Element | null = el; at && at.tagName.toLowerCase() !== 'svg'; at = at.parentElement) {
    if (at.classList?.contains(t)) return t;
  }
  return null;
}

/** Prints one element's fill and stroke, from its original colors. */
function cutElement(el: Element, gi: number) {
  const tag = el.tagName.toLowerCase();
  if (!SHAPES.has(tag)) return;
  // A mask or a clipping path is read for its shape and its lightness, not its color: left as painted.
  if (el.closest('mask, clipPath')) return;
  // A part drawn for the engraved edition inside a drawing that is otherwise printed: left as drawn.
  if (el.closest('[data-eg-keep]')) return;
  if (el.hasAttribute('filter')) el.removeAttribute('filter');
  const style = (el as SVGElement).style;
  if (style?.filter) style.removeProperty('filter');
  for (const prop of ['fill', 'stroke'] as const) {
    const key = `data-eg-${prop}`;
    let original = el.getAttribute(key);
    if (original === null) {
      original = style?.getPropertyValue(prop) || el.getAttribute(prop);
      if (!original) continue;
      el.setAttribute(key, original);
      const op = el.getAttribute(`${prop}-opacity`);
      if (op !== null) el.setAttribute(`data-eg-${prop}-op`, op);
    }
    const c = colorOf(el, original);
    if (c === 'skip' || c === null) continue;
    const alpha = parseFloat(el.getAttribute(`data-eg-${prop}-op`) ?? '1');
    const tint = tintOf(el, c);
    let cut: Cut;
    // A ground the drawing names as paper (a plate's field the lettering is set on) is printed bare.
    if (prop === 'fill' && el.getAttribute('data-eg-ground') === 'paper') cut = { kind: 'solid', color: LEAF, alpha: 1 };
    else if (tint && prop === 'fill' && !TEXTS.has(tag) && c.a * alpha > 0.3) cut = cutTint(tint);
    else if (tint && (prop === 'stroke' || TEXTS.has(tag)) && colored(c)) cut = { kind: 'solid', color: PIGMENT_LINE[tint], alpha: Math.min(1, c.a * alpha + 0.2) };
    else cut = prop === 'stroke' ? cutStroke(c, alpha) : TEXTS.has(tag) ? cutText(c, alpha) : cutFill(c, alpha);
    apply(el, prop, cut, gi);
  }
}

/** A color with a hue to it, neither near black nor near paper: a stroke a colorist would go over. */
function colored(c: Rgba): boolean {
  const y = lightness(c);
  return hueSat(c).s > 0.25 && y > 0.08 && y < 0.8;
}

/** The custom properties the stylesheet's lines are read through, at this drawing's spacing. */
function setCssLines(svg: SVGSVGElement, gi: number) {
  for (const { token: t, cut } of cssTokens) svg.style.setProperty(`--eg-${t}`, `url(#${linesAt(cut, gi)})`);
}

const pending = new Set<SVGSVGElement>();
let watcher: IntersectionObserver | null = null;

const isCurrent = (v: string | null | undefined) => {
  const t = v?.trim();
  return t === 'currentColor' || t === 'currentcolor';
};

/** Reads ahead the ink a part's `currentColor` stands for, if it is painted in it. */
function readColor(el: Element) {
  const style = (el as SVGElement).style;
  for (const prop of ['fill', 'stroke'] as const) {
    if (isCurrent(el.getAttribute(`data-eg-${prop}`)) || isCurrent(style?.getPropertyValue(prop)) || isCurrent(el.getAttribute(prop))) {
      colorsRead!.set(el, getComputedStyle(el).color);
      return;
    }
  }
}

/** Reads ahead everything printing a drawing will read: its scale, its parts' scales and inks. */
function readDrawing(svg: SVGSVGElement, recut: boolean) {
  if (scalesRead!.has(svg) || (!recut && svg.hasAttribute('data-eg'))) return;
  if (svg.hasAttribute('data-engraved') || svg.closest('[data-engraved]')) return;
  const exact = measureScale(svg);
  scalesRead!.set(svg, exact);
  if (!exact) {
    guessesRead!.set(svg, measureGuess(svg));
    for (const el of svg.querySelectorAll('*')) readColor(el);
    readColor(svg);
    return;
  }
  readColor(svg);
  for (const el of svg.querySelectorAll('*')) {
    if (el.closest('[data-engraved]')) continue;
    if (el.tagName !== 'pattern' && !el.closest('pattern, defs, clipPath, mask, symbol, marker')) scalesRead!.set(el, measureScale(el));
    readColor(el);
  }
}

/** Runs `print` with what it will read taken ahead, by `read`, for the whole batch. */
function readAhead(read: () => void, print: () => void) {
  if (scalesRead) { print(); return; }
  scalesRead = new Map();
  guessesRead = new Map();
  colorsRead = new Map();
  try {
    read();
    print();
  } finally {
    scalesRead = guessesRead = colorsRead = null;
  }
}

/** Prints a drawing, if it is not printed already. */
export function engraveSvg(svg: SVGSVGElement, recut = false): void {
  if (!recut && svg.hasAttribute('data-eg')) return;
  if (svg.hasAttribute('data-engraved') || svg.closest('[data-engraved]')) {
    svg.setAttribute('data-eg', 'plate');
    for (const inner of svg.querySelectorAll('svg')) inner.setAttribute('data-eg', 'plate');
    return;
  }
  const exact = scaleOf(svg);
  const scale = exact || guessScale(svg);
  const gi = gapIndex(scale);
  if (recut && svg.getAttribute('data-eg') === String(gi)) return;
  setCssLines(svg, gi);
  for (const el of [svg, ...svg.querySelectorAll('*')]) {
    if (el !== svg && el.tagName.toLowerCase() === 'svg') {
      if (el.hasAttribute('data-engraved')) { el.setAttribute('data-eg', 'plate'); continue; }
    }
    if (el.closest('[data-engraved]') && el !== svg) continue;
    // A group scaled inside the drawing has a spacing of its own.
    let own = gi;
    if (exact && (el.tagName === 'pattern' || el.closest('pattern, defs, clipPath, mask, symbol, marker'))) own = gi;
    else if (exact && el !== svg) {
      const s = scaleOf(el);
      if (s && Math.abs(Math.log2(s / exact)) > 0.4) own = gapIndex(s);
    }
    cutElement(el, own);
  }
  for (const inner of svg.querySelectorAll('svg')) if (!inner.hasAttribute('data-eg')) inner.setAttribute('data-eg', String(gi));
  svg.setAttribute('data-eg', String(gi));
  if (!exact) {
    pending.add(svg);
    watcher?.observe(svg);
  }
}

/** The drawings inside `root` that stand on their own, not inside another drawing. */
function drawingsIn(root: ParentNode): SVGSVGElement[] {
  if (root instanceof SVGSVGElement) return [root];
  return ([...root.querySelectorAll('svg')] as SVGSVGElement[]).filter((svg) => !svg.ownerSVGElement);
}

/** Prints every drawing inside `root`. */
export function engraveWithin(root: ParentNode): void {
  const drawings = drawingsIn(root);
  readAhead(() => { for (const svg of drawings) readDrawing(svg, false); }, () => { for (const svg of drawings) engraveSvg(svg); });
}

/** The colors the press itself writes, which are not the game's and need no printing. */
const PRINTED = new Set<string>([PRINT, LEAF, MARK, ...Object.values(PIGMENT_LINE)]);

/** A color the game set on an element after it was printed: print it again. */
function recolor(el: Element, attr: string) {
  const svg = (el as SVGElement).ownerSVGElement ?? (el instanceof SVGSVGElement ? el : null);
  const top = svg ? topSvg(svg) : null;
  if (!top || !top.hasAttribute('data-eg') || top.getAttribute('data-eg') === 'plate') return;
  const prop = attr === 'style' ? null : (attr as 'fill' | 'stroke');
  let changed = false;
  for (const p of prop ? [prop] : (['fill', 'stroke'] as const)) {
    const style = (el as SVGElement).style;
    const now = (style?.getPropertyValue(p) || el.getAttribute(p) || '').trim();
    if (!now || now.startsWith('url(#eg-') || PRINTED.has(now) || now === 'none') continue;
    el.setAttribute(`data-eg-${p}`, now);
    el.removeAttribute(`data-eg-${p}-op`);
    changed = true;
  }
  if (!changed) return;
  const gi = Number(top.getAttribute('data-eg')) || 0;
  cutElement(el, gi);
}

function topSvg(svg: SVGSVGElement): SVGSVGElement {
  let s = svg;
  while (s.ownerSVGElement) s = s.ownerSVGElement;
  return s;
}

/** Reads ahead what printing a batch of changes to the page will read. */
function readRecords(records: MutationRecord[]) {
  for (const rec of records) {
    if (rec.type === 'childList') {
      for (const node of rec.addedNodes) {
        if (node.nodeType !== 1) continue;
        const el = node as Element;
        if (el.id === 'engraving-press' || !el.isConnected) continue;
        if (el instanceof SVGSVGElement) { readDrawing(topSvg(el), false); continue; }
        if (el instanceof SVGElement) {
          const top = el.ownerSVGElement ? topSvg(el.ownerSVGElement) : null;
          if (top?.hasAttribute('data-eg')) { for (const e of [el, ...el.querySelectorAll('*')]) readColor(e); }
          else if (top) readDrawing(top, false);
          continue;
        }
        for (const svg of drawingsIn(el)) readDrawing(svg, false);
      }
    } else if (rec.type === 'attributes' && rec.target instanceof SVGElement) {
      readColor(rec.target);
    }
  }
}

/** Starts the press: everything on the page now, and everything the game draws from here on. */
export function startPress(root: HTMLElement = document.body): void {
  press();
  watcher = new IntersectionObserver((entries) => {
    const shown = entries.filter((e) => e.isIntersecting).map((e) => e.target as SVGSVGElement);
    readAhead(() => { for (const svg of shown) if (svg.isConnected) readDrawing(svg, true); }, () => {
      for (const svg of shown) {
        watcher!.unobserve(svg);
        pending.delete(svg);
        if (svg.isConnected) engraveSvg(svg, true);
      }
    });
  });
  engraveWithin(root);
  const mo = new MutationObserver((records) => readAhead(() => readRecords(records), () => {
    for (const rec of records) {
      if (rec.type === 'childList') {
        for (const node of rec.addedNodes) {
          if (node.nodeType !== 1) continue;
          const el = node as Element;
          if (el.id === 'engraving-press') continue;
          if (el instanceof SVGSVGElement) { engraveSvg(topSvg(el)); continue; }
          if (el instanceof SVGElement) {
            const top = el.ownerSVGElement ? topSvg(el.ownerSVGElement) : null;
            if (top?.hasAttribute('data-eg')) {
              const gi = Number(top.getAttribute('data-eg')) || 0;
              if (top.getAttribute('data-eg') !== 'plate') for (const e of [el, ...el.querySelectorAll('*')]) cutElement(e, gi);
            } else if (top) engraveSvg(top);
            continue;
          }
          engraveWithin(el);
        }
      } else if (rec.type === 'attributes' && rec.target instanceof SVGElement) {
        recolor(rec.target, rec.attributeName ?? 'fill');
      }
    }
  }));
  mo.observe(root, { childList: true, subtree: true, attributes: true, attributeFilter: ['fill', 'stroke', 'style'] });
}

/** For the tests: the sets of lines every tincture and tone would need. */
export const ALL_LINES = HATCHES.flatMap((hatch) => Array.from({ length: TONES }, (_, tone) => ({ hatch, tone })));
