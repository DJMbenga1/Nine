/**
 * The compositor: a long page set on the screen a few lines at a time, between frames, so that the page
 * can be read (and the window keeps moving) while the rest of it is still being set below. What is set
 * is exactly what the whole page's markup would have made at once; only the order in time differs.
 *
 * A page comes in pieces (`Galley`). A piece is its markup, or a way to write it when it is wanted (so a
 * page never written is never paid for), and may leave an element empty for pieces of its own: the
 * element is marked `data-set="<key>"` in the markup, and the pieces in `within[key]` are set into it,
 * in order, once it is on the page. The mark is taken off before the element is set.
 *
 * Each frame the compositor sets as much as it can in a few milliseconds, counting everything that
 * setting it costs (writing it, the page working out its styles and laying it out, and anything that
 * watches the page for new drawings, as the engraved edition's press does), and sets more or less in the
 * next frame by what it took.
 */

export interface Galley {
  html: string | (() => string);
  within?: Record<string, Galley[]>;
}

/** The markup a piece makes, whole: what setting it a part at a time comes to. */
export function galleyHtml(piece: Galley): string {
  let html = typeof piece.html === 'function' ? piece.html() : piece.html;
  for (const [key, parts] of Object.entries(piece.within ?? {})) {
    html = html.replace(new RegExp(` data-set="${key}"></([a-z0-9-]+)>`), (_m, tag: string) => `>${parts.map(galleyHtml).join('')}</${tag}>`);
  }
  return html;
}

interface Place { parent: Node; before: Node | null }
type Job =
  | { kind: 'piece'; piece: Galley; at: Place; between: string }
  | { kind: 'nodes'; nodes: Node[]; next: number; at: Place; within: Record<string, Galley[]> };

/** How long a frame's setting should take, in milliseconds, all its costs counted. */
const TARGET_MS = 6;

export interface Setting {
  /** Whether anything is left to set. */
  readonly busy: boolean;
  /** Sets everything left at once, for a reader who cannot wait (a find, a jump to a far part). */
  finish(): void;
  /** Stops setting: what is set stays, the rest is let go. */
  cancel(): void;
}

/**
 * Sets `pieces` at `at` (before `at.before`, or at the end of `at.parent`), from the next frame on, with
 * `between` (text, usually the markup's own line break and indent) before each. `onSet` is told of each
 * node set at the top of a piece. `units` is how many elements to try in the first frame.
 */
export function typeset(pieces: readonly Galley[], at: Place, opts: { between?: string; units?: number; onSet?: (node: Node) => void } = {}): Setting {
  const stack: Job[] = [];
  for (let i = pieces.length - 1; i >= 0; i--) stack.push({ kind: 'piece', piece: pieces[i], at, between: opts.between ?? '' });
  let units = Math.max(1, opts.units ?? 120);
  let frame = 0;
  let cancelled = false;
  const template = document.createElement('template');

  /** Sets up to `budget` elements (and any piece's writing and parsing) from the top of the stack. */
  const work = (budget: number, until: number): number => {
    let spent = 0;
    while (stack.length && (spent < budget || budget <= 0) && (until <= 0 || performance.now() < until)) {
      const job = stack[stack.length - 1];
      if (job.kind === 'piece') {
        stack.pop();
        template.innerHTML = typeof job.piece.html === 'function' ? job.piece.html() : job.piece.html;
        const nodes = [...template.content.childNodes];
        template.content.replaceChildren();
        if (job.between) nodes.unshift(document.createTextNode(job.between));
        stack.push({ kind: 'nodes', nodes, next: 0, at: job.at, within: job.piece.within ?? {} });
        continue;
      }
      if (job.next >= job.nodes.length) { stack.pop(); continue; }
      const node = job.nodes[job.next];
      const weight = node instanceof Element ? 1 + node.getElementsByTagName('*').length : 0;
      const whole = !(node instanceof Element) || node instanceof SVGElement || !node.firstChild || weight <= budget - spent || budget <= 0;
      job.next += 1;
      const holes = node instanceof Element ? [...(node.hasAttribute('data-set') ? [node] : []), ...node.querySelectorAll('[data-set]')] : [];
      if (whole) {
        const filling: Job[] = [];
        for (const hole of holes) {
          const key = hole.getAttribute('data-set')!;
          hole.removeAttribute('data-set');
          const parts = job.within[key] ?? [];
          for (let i = parts.length - 1; i >= 0; i--) filling.push({ kind: 'piece', piece: parts[i], at: { parent: hole, before: null }, between: '' });
        }
        job.at.parent.insertBefore(node, job.at.before);
        if (job.at === at) opts.onSet?.(node);
        spent += Math.max(1, weight);
        stack.push(...filling);
      } else {
        // Too long for what is left of the frame: the element is set empty, and its contents after it.
        const kids = [...node.childNodes];
        (node as Element).replaceChildren();
        if (node instanceof Element && node.hasAttribute('data-set')) {
          // Its own pieces follow its contents.
          const key = node.getAttribute('data-set')!;
          node.removeAttribute('data-set');
          const parts = job.within[key] ?? [];
          for (let i = parts.length - 1; i >= 0; i--) stack.push({ kind: 'piece', piece: parts[i], at: { parent: node, before: null }, between: '' });
        }
        job.at.parent.insertBefore(node, job.at.before);
        if (job.at === at) opts.onSet?.(node);
        spent += 1;
        stack.push({ kind: 'nodes', nodes: kids, next: 0, at: { parent: node, before: null }, within: job.within });
      }
    }
    return spent;
  };

  const tick = (start: number) => {
    frame = 0;
    if (cancelled || !stack.length) return;
    const t0 = Math.max(start, performance.now() - 1);
    const done = work(units, t0 + TARGET_MS);
    // Whatever watches the page for what was set (the engraved press) answers before this, and the
    // page then works out its styles and lays it out here, so all of it is counted.
    queueMicrotask(() => {
      const parent = at.parent as Element;
      if (parent.isConnected && typeof parent.getBoundingClientRect === 'function') parent.getBoundingClientRect();
      const took = Math.max(0.5, performance.now() - t0);
      const rate = done / took;
      units = Math.round(Math.min(units * 2, Math.max(8, rate * TARGET_MS)));
      if (stack.length && !cancelled) frame = requestAnimationFrame(tick);
    });
  };

  frame = requestAnimationFrame(tick);
  return {
    get busy() { return !cancelled && stack.length > 0; },
    finish() {
      if (cancelled) return;
      cancelAnimationFrame(frame);
      frame = 0;
      work(0, 0);
    },
    cancel() {
      cancelled = true;
      cancelAnimationFrame(frame);
      frame = 0;
      stack.length = 0;
    },
  };
}
