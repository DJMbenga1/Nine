import { vi } from 'vitest';

/**
 * Just enough of a page for the mystery dialogs to run in: markup, simple selectors, events that bubble, and
 * the browser's own rules for focus. The focus falls to the body when its element goes, an open dialog keeps it
 * inside, and a dialog that closes gives it back to whatever had it before.
 */

type Listener = { run: (event: TinyEvent) => void; once: boolean };
interface TinyEvent { type: string; target: Tiny; currentTarget: Tiny; key?: string; preventDefault(): void }

const VOID = new Set(['input', 'br', 'hr', 'img', 'meta', 'link']);
const CANNOT = ['button', 'input', 'select', 'textarea'];
const plain = (text: string) => text.replace(/&#(\d+);/g, (_, code) => String.fromCharCode(Number(code))).replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&amp;/g, '&');

let active: Tiny;
let modals: Tiny[] = [];
let body: Tiny;
/** What the document hears before the page does. */
let first = new Map<string, Listener['run'][]>();

/** One compound such as `button.key[data-a="b"]:not(:disabled)`. */
function fits(el: Tiny, compound: string): boolean {
  const nots = [...compound.matchAll(/:not\(([^)]*)\)/g)].map((match) => match[1]);
  const rest = compound.replace(/:not\([^)]*\)/g, '');
  if (nots.some((one) => one.split(',').some((part) => fits(el, part.trim())))) return false;
  return (rest.match(/\[[^\]]*\]|[.#:]?[\w*-]+/g) ?? []).every((part) => {
    if (part[0] === '.') return el.classList.contains(part.slice(1));
    if (part[0] === '#') return el.getAttribute('id') === part.slice(1);
    if (part === ':disabled') return CANNOT.includes(el.tag) && el.disabled;
    if (part === ':enabled') return CANNOT.includes(el.tag) && !el.disabled;
    if (part[0] === ':') throw new Error(`no ${part} here`);
    if (part[0] !== '[') return part === '*' || el.tag === part;
    const [, name, begins, value] = part.match(/^\[([\w-]+)(?:(\^?)="?([^"]*)"?)?\]$/)!;
    if (begins) return !!el.getAttribute(name)?.startsWith(value);
    return value === undefined ? el.hasAttribute(name) : el.getAttribute(name) === value;
  });
}
function matches(el: Tiny, selector: string): boolean {
  return selector.split(/,(?![^(]*\))/).some((one) => {
    const parts = one.trim().split(/\s+(?![^([]*[)\]])/);
    let at: Tiny | null = el;
    if (!fits(at, parts.pop()!)) return false;
    while (parts.length) {
      const next = parts.pop()!;
      do at = at.parentElement; while (at && !fits(at, next));
      if (!at) return false;
    }
    return true;
  });
}

export class Tiny {
  nodes: (Tiny | string)[] = [];
  parentElement: Tiny | null = null;
  attrs = new Map<string, string>();
  heard = new Map<string, Listener[]>();
  onclick: ((event: TinyEvent) => void) | null = null;
  style = Object.assign({} as Record<string, unknown>, { setProperty: () => {}, removeProperty: () => {} });
  scrollTop = 0;
  /** How often this was brought into view. */
  shown = 0;
  typed: string | null = null;
  dataset = new Proxy({} as Record<string, string | undefined>, {
    get: (_, name) => this.attrs.get(this.data(String(name))),
    set: (_, name, value) => { this.attrs.set(this.data(String(name)), String(value)); return true; },
  });
  classList = {
    all: () => (this.attrs.get('class') ?? '').split(/\s+/).filter(Boolean),
    contains: (name: string) => this.classList.all().includes(name),
    toggle: (name: string, on = !this.classList.contains(name)) => { this.attrs.set('class', [...this.classList.all().filter((one) => one !== name), ...(on ? [name] : [])].join(' ')); return on; },
    add: (...names: string[]) => names.forEach((name) => this.classList.toggle(name, true)),
    remove: (...names: string[]) => names.forEach((name) => this.classList.toggle(name, false)),
  };

  constructor(public tag: string) {}
  private data(name: string) { return `data-${name.replace(/[A-Z]/g, (letter) => `-${letter.toLowerCase()}`)}`; }

  getAttribute(name: string) { return this.attrs.get(name) ?? null; }
  hasAttribute(name: string) { return this.attrs.has(name); }
  setAttribute(name: string, value: string) { this.attrs.set(name, String(value)); }
  get id() { return this.attrs.get('id') ?? ''; }
  set id(value: string) { this.attrs.set('id', value); }
  get className() { return this.attrs.get('class') ?? ''; }
  set className(value: string) { this.attrs.set('class', value); }
  get disabled() { return this.attrs.has('disabled'); }
  set disabled(on: boolean) { if (on) this.attrs.set('disabled', ''); else this.attrs.delete('disabled'); }
  get value(): string { return this.typed ?? (this.tag === 'textarea' ? this.textContent : this.tag === 'select' ? (this.querySelector('option[selected]') ?? this.querySelector('option'))?.value : this.attrs.get('value')) ?? ''; }
  set value(value: string) { this.typed = value; }
  get name() { return this.attrs.get('name') ?? ''; }
  get title() { return this.attrs.get('title') ?? ''; }

  get children() { return this.nodes.filter((node): node is Tiny => typeof node !== 'string'); }
  get firstChild() { return this.nodes[0] ?? null; }
  get isConnected(): boolean { return this === body || !!this.parentElement?.isConnected; }
  get textContent(): string { return this.nodes.map((node) => (typeof node === 'string' ? node : node.textContent)).join(''); }
  set textContent(text: string) { this.nodes = text ? [text] : []; }

  private parse(markup: string): (Tiny | string)[] {
    const root = new Tiny('root');
    let at = root;
    for (const [, close, tag, attrs, self, text] of markup.replace(/<!--[\s\S]*?-->/g, '').matchAll(/<(\/?)([\w-]+)((?:[^>"]|"[^"]*")*?)(\/?)>|([^<]+)/g)) {
      if (text !== undefined) at.nodes.push(plain(text));
      else if (close) { if (at.tag === tag && at.parentElement) at = at.parentElement; }
      else {
        const el = new Tiny(tag);
        for (const [, name, , value] of attrs.matchAll(/([\w:-]+)(="([^"]*)")?/g)) el.attrs.set(name, plain(value ?? ''));
        el.parentElement = at;
        at.nodes.push(el);
        if (!self && !VOID.has(tag)) at = el;
      }
    }
    return root.nodes;
  }
  private put(index: number, count: number, markup: string) {
    const made = this.parse(markup);
    for (const node of made) if (typeof node !== 'string') node.parentElement = this;
    for (const node of this.nodes.splice(index, count, ...made)) if (typeof node !== 'string') node.parentElement = null;
  }
  set innerHTML(markup: string) { this.put(0, this.nodes.length, markup); }
  get innerHTML(): string { throw new Error('not here'); }
  set outerHTML(markup: string) { const up = this.parentElement!; up.put(up.nodes.indexOf(this), 1, markup); }
  insertAdjacentHTML(where: string, markup: string) {
    if (where === 'beforebegin') { const up = this.parentElement!; up.put(up.nodes.indexOf(this), 0, markup); }
    else this.put(where === 'afterbegin' ? 0 : this.nodes.length, 0, markup);
  }
  append(...all: Tiny[]) { for (const el of all) { el.remove(); el.parentElement = this; this.nodes.push(el); } }
  appendChild(el: Tiny) { this.append(el); }
  remove() { const up = this.parentElement; if (up) up.nodes.splice(up.nodes.indexOf(this), 1); this.parentElement = null; }

  all(): Tiny[] { return this.children.flatMap((child) => [child, ...child.all()]); }
  querySelectorAll(selector: string) { return this.all().filter((el) => matches(el, selector)); }
  querySelector(selector: string): Tiny | null {
    for (const child of this.children) {
      const found = matches(child, selector) ? child : child.querySelector(selector);
      if (found) return found;
    }
    return null;
  }
  closest(selector: string): Tiny | null { let at: Tiny | null = this; while (at && !matches(at, selector)) at = at.parentElement; return at; }
  contains(el: Tiny | null): boolean { let at = el; while (at && at !== this) at = at.parentElement; return !!at; }

  addEventListener(type: string, run: Listener['run'], { once = false }: { once?: boolean } = {}) { this.heard.set(type, [...(this.heard.get(type) ?? []), { run, once }]); }
  removeEventListener() {}
  fire(type: string, more: object = {}, bubbles = true) {
    let stopped = false;
    const event = { type, target: this as Tiny, currentTarget: this as Tiny, preventDefault() {}, stopImmediatePropagation() { stopped = true; }, ...more };
    for (const run of first.get(type) ?? []) run(event);
    if (stopped) return;
    let path: Tiny[] = [this];
    for (let at = this.parentElement; bubbles && at; at = at.parentElement) path = [...path, at];
    for (const el of path) {
      event.currentTarget = el;
      if (type === 'click') el.onclick?.(event);
      for (const one of el.heard.get(type) ?? []) {
        if (one.once) el.heard.set(type, el.heard.get(type)!.filter((entry) => entry !== one));
        one.run(event);
      }
    }
  }

  focus() {
    const top = modals[modals.length - 1];
    if (!this.isConnected || this.disabled || (top && !top.contains(this))) return;
    if (CANNOT.includes(this.tag) || this.attrs.has('tabindex')) active = this;
  }
  /** A press with the keyboard: Enter on whatever has the focus. */
  press() {
    if (!this.isConnected || this.disabled) throw new Error(`cannot press ${this.textContent}`);
    this.focus();
    this.fire('click');
  }
  scrollIntoView() { this.shown += 1; }
  select() {}
  toggleAttribute(name: string, on: boolean) { if (on) this.attrs.set(name, ''); else this.attrs.delete(name); }
  getBoundingClientRect() { return { left: 0, top: 0, width: 100, height: 100, right: 100, bottom: 100 }; }
  getScreenCTM() { return null; }

  /* A dialog. */
  before: Tiny | null = null;
  get open() { return modals.includes(this); }
  showModal() { this.before = focused(); modals.push(this); this.querySelector('button:not(:disabled)')?.focus(); }
  close() {
    if (!this.open) return;
    modals = modals.filter((one) => one !== this);
    active = body;
    this.before?.focus();
    // The event comes after whatever closed the dialog has finished, as it does in a browser.
    setTimeout(() => this.fire('close', {}, false), 0);
  }
}

/** The element with the focus: the body once that element is gone. */
export const focused = (): Tiny => (active.isConnected ? active : body);

/** A page with this in it. Timers are held until `vi.advanceTimersByTime`. */
export function tinyPage(markup = ''): Tiny {
  vi.useFakeTimers();
  body = active = new Tiny('body');
  modals = [];
  first = new Map();
  body.innerHTML = markup;
  const document = {
    body, documentElement: Object.assign(new Tiny('html'), {}), createElement: (tag: string) => new Tiny(tag),
    querySelector: (selector: string) => body.querySelector(selector), querySelectorAll: (selector: string) => body.querySelectorAll(selector),
    addEventListener(type: string, run: Listener['run'], capture?: unknown) { if (capture === true) first.set(type, [...(first.get(type) ?? []), run]); },
    removeEventListener() {},
  };
  Object.defineProperty(document, 'activeElement', { get: focused });
  vi.stubGlobal('document', document);
  vi.stubGlobal('window', globalThis);
  vi.stubGlobal('requestAnimationFrame', (run: () => void) => setTimeout(run, 16));
  return body;
}
