/**
 * The compositor: a long page set on the screen a little at a time, so the window keeps moving while
 * the rest of it is still being set below where the reader is looking. What is set is exactly what the
 * page's whole markup would have made at once; only the order in time differs.
 *
 * A page comes as its markup in parts (`Part`): pieces of markup, each whole in itself (an element and
 * all it holds, or text); boxes, set empty and then filled with their own parts; lists of parts; and
 * ways of writing a part when it is wanted, so a part not yet reached is not yet paid for. The parts
 * joined (`joinParts`) are the page's whole markup.
 *
 * The first of it is set at once, as far down as the reader can see. The rest is set between frames,
 * as much as a few milliseconds allow, counting everything that setting it costs: writing it, the page
 * working out its styles and laying it out, and whatever watches the page for new drawings (the
 * engraved edition's press). Each frame sets more or less by what the last one took.
 */

export type Part = string | Box | (() => Part) | readonly Part[];

/** An element set empty first, and filled with its parts after. */
export interface Box {
  /** Its start tag. */
  open: string;
  /** Its end tag. */
  close: string;
  parts: Part;
}

export function box(open: string, close: string, parts: Part): Box {
  return { open, close, parts };
}

/** The whole markup the parts make. */
export function joinParts(part: Part): string {
  if (typeof part === 'string') return part;
  if (typeof part === 'function') return joinParts(part());
  if (isBox(part)) return part.open + joinParts(part.parts) + part.close;
  let out = '';
  for (const p of part) out += joinParts(p);
  return out;
}

function isBox(part: Part): part is Box {
  return typeof part === 'object' && !Array.isArray(part);
}

/**
 * Writes the parts not yet written, one at a time, so they are ready before they are wanted: `step`
 * writes the next one and says whether any are left.
 */
export function preparer(part: Part): { step(): boolean } {
  const stack: Part[] = [part];
  return {
    step() {
      while (stack.length) {
        const p = stack.pop()!;
        if (typeof p === 'string') continue;
        if (typeof p === 'function') { stack.push(p()); return true; }
        if (isBox(p)) { stack.push(p.parts); continue; }
        for (let i = p.length - 1; i >= 0; i--) stack.push(p[i]);
      }
      return false;
    },
  };
}

/** How long a frame's setting should take, in milliseconds, all its costs counted. */
const TARGET_MS = 6;

export interface Setting {
  /** Whether anything is left to set. */
  readonly busy: boolean;
  /** Sets everything left at once, for a reader who cannot wait (a find, a jump to a far part). */
  finish(): void;
  /** Sets now whatever is left above `to`, down the window, for a reader going down faster than the setting. */
  reach(to: number): void;
  /** Stops setting: what is set stays, the rest is let go. */
  cancel(): void;
}

export interface SetOptions {
  /** How far down the screen the reader can see: what is set before the first frame reaches past it. */
  reach?: () => number;
  /** Told what was set after the first of it, once it is laid out: the elements and text set, outermost first. */
  placed?: (nodes: readonly Node[]) => void;
  /** Told once everything is set. */
  done?: () => void;
}

/**
 * Sets the parts into `parent`, before `before` (or at its end). What reaches down to `opts.reach` is
 * set now; the rest from the next frame on. `before` is taken away once everything is set.
 */
export function typeset(part: Part, parent: Node, before: ChildNode | null, opts: SetOptions = {}): Setting {
  const template = document.createElement('template');
  /** The parts left, each with the box it goes into, the next on top. */
  const stack: { part: Part; into: Node; before: ChildNode | null }[] = [{ part, into: parent, before }];
  let batch = '';
  let batchInto: Node = parent;
  let batchBefore: ChildNode | null = before;
  let last: Element | null = null;
  /** What has been set since `placed` was last told. */
  let fresh: Node[] = [];
  let cancelled = false;
  let finished = false;
  let frame = 0;

  const flush = () => {
    if (!batch) return;
    template.innerHTML = batch;
    batch = '';
    const set = template.content.lastElementChild;
    if (set) last = set;
    if (opts.placed) fresh.push(...template.content.childNodes);
    batchInto.insertBefore(template.content, batchBefore);
  };

  /** Sets up to `budget` characters of markup, all of it for Infinity; says how many it set. */
  const work = (budget: number): number => {
    let spent = 0;
    while (stack.length && spent < budget) {
      const top = stack.pop()!;
      const p = top.part;
      if (typeof p === 'string') {
        if (!p) continue;
        // A long piece that would run past what is left is kept for the next frame, unless it is the first.
        if (spent > 0 && spent + p.length > budget) { stack.push(top); break; }
        if (top.into !== batchInto || top.before !== batchBefore) {
          flush();
          batchInto = top.into;
          batchBefore = top.before;
        }
        batch += p;
        spent += p.length;
        continue;
      }
      if (typeof p === 'function') { stack.push({ part: p(), into: top.into, before: top.before }); continue; }
      if (isBox(p)) {
        flush();
        template.innerHTML = p.open + p.close;
        const el = template.content.firstElementChild!;
        top.into.insertBefore(el, top.before);
        last = el;
        if (opts.placed) fresh.push(el);
        spent += p.open.length;
        stack.push({ part: p.parts, into: el, before: null });
        continue;
      }
      for (let i = p.length - 1; i >= 0; i--) stack.push({ part: p[i], into: top.into, before: top.before });
    }
    flush();
    return spent;
  };

  const busy = () => !cancelled && !finished && stack.length > 0;
  const tell = () => {
    if (!fresh.length) return;
    const nodes = fresh;
    fresh = [];
    opts.placed?.(nodes);
  };
  const complete = () => {
    if (finished || cancelled) return;
    finished = true;
    if (frame) cancelAnimationFrame(frame);
    frame = 0;
    if (before && before.parentNode === parent) before.remove();
    opts.done?.();
  };

  /** Sets until what was set last stands below `to`, down the window. */
  const setTo = (to: number) => {
    while (stack.length) {
      const at = last as Element | null;
      if (at?.isConnected && at.getBoundingClientRect().top > to) break;
      work(3000);
    }
  };
  // As far down as the reader can see, now.
  if (opts.reach) setTo(opts.reach());
  fresh = [];

  /** Characters set a millisecond, everything counted, as last measured. */
  let rate = 0;
  const tick = () => {
    frame = 0;
    if (!busy()) return;
    if (!parent.isConnected) { cancelled = true; return; }
    const t0 = performance.now();
    // A frame sets a few pieces at a time, and after each lets whatever watches the page for what was set
    // (the engraved press) answer, and the page work out its styles and lay it out, so all of it is
    // counted before more is set.
    const more = () => {
      if (cancelled || finished) return;
      const left = TARGET_MS - (performance.now() - t0);
      if (!stack.length) { complete(); return; }
      if (left <= 0.5) { frame = requestAnimationFrame(tick); return; }
      const c0 = performance.now();
      const set = work(rate ? Math.max(150, left * rate) : 600);
      queueMicrotask(() => {
        if (cancelled || finished) return;
        if (last?.isConnected) last.getBoundingClientRect();
        tell();
        const took = Math.max(0.05, performance.now() - c0);
        if (set) rate = rate ? rate * 0.7 + (set / took) * 0.3 : set / took;
        more();
      });
    };
    more();
  };
  if (stack.length) frame = requestAnimationFrame(tick);
  else queueMicrotask(complete);

  return {
    get busy() { return busy(); },
    finish() {
      if (!busy()) return;
      if (frame) cancelAnimationFrame(frame);
      frame = 0;
      work(Infinity);
      tell();
      complete();
    },
    reach(to: number) {
      if (!busy()) return;
      setTo(to);
      tell();
      if (!stack.length) complete();
    },
    cancel() {
      cancelled = true;
      if (frame) cancelAnimationFrame(frame);
      frame = 0;
    },
  };
}
