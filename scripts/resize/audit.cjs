/** Runs in the page. Breaches of what should hold at any size. Flags are leads, not verdicts: look at the picture. */
function auditInPage() {
  const out = [];
  const W = innerWidth, H = innerHeight;
  const name = (el) => {
    let s = el.tagName.toLowerCase();
    if (el.id) s += '#' + el.id;
    const c = typeof el.className === 'string' ? el.className : el.className?.baseVal || '';
    if (c) s += '.' + c.trim().split(/\s+/).slice(0, 3).join('.');
    if (el.dataset?.act) s += `[${el.dataset.act}]`;
    const t = (el.textContent || '').replace(/\s+/g, ' ').trim().slice(0, 28);
    return t ? `${s} "${t}"` : s;
  };
  const rnd = (r) => [r.left, r.top, r.right, r.bottom].map((v) => Math.round(v));
  const de = document.documentElement;
  const hx = getComputedStyle(de).overflowX, bx = getComputedStyle(document.body).overflowX;
  if (de.scrollWidth > W + 1 || document.body.scrollWidth > W + 1) out.push({ kind: 'page-wide', what: `scrollWidth ${Math.max(de.scrollWidth, document.body.scrollWidth)} > ${W} (html ${hx}, body ${bx})` });
  const shown = (el) => {
    if (!el.checkVisibility?.({ opacityProperty: true, visibilityProperty: true, contentVisibilityAuto: true })) return false;
    if (el.closest('[inert]')) return false;
    const r = el.getBoundingClientRect();
    if (r.width < 1 || r.height < 1) return false;
    for (let p = el; p; p = p.parentElement) {
      if (Number(getComputedStyle(p).opacity) < 0.05) return false;
      // Said to a screen reader only.
      if (p instanceof HTMLElement && p.clientWidth <= 2 && p.clientHeight <= 2 && /hidden|clip/.test(getComputedStyle(p).overflowX)) return false;
    }
    return true;
  };
  // A modal covers the rest: only what is in it can be asked about.
  const modals = [...document.querySelectorAll('[aria-modal="true"]')].filter(shown);
  const scope = modals.length ? modals[modals.length - 1] : document.querySelector('#app') || document.body;
  const scrollsTo = (el) => {
    // the box the element can be brought into view within, and whether it can
    let r = el.getBoundingClientRect();
    for (let p = el.parentElement; p; p = p.parentElement) {
      const cs = getComputedStyle(p);
      const pr = p.getBoundingClientRect();
      const clipX = /hidden|clip|auto|scroll/.test(cs.overflowX), clipY = /hidden|clip|auto|scroll/.test(cs.overflowY);
      const canX = /auto|scroll/.test(cs.overflowX), canY = /auto|scroll/.test(cs.overflowY);
      if (p === document.body || p === de) break;
      if (clipY && !canY && (r.bottom <= pr.top + 2 || r.top >= pr.bottom - 2)) return 'clipped away (y) by ' + name(p).split(' "')[0];
      if (clipX && !canX && (r.right <= pr.left + 2 || r.left >= pr.right - 2)) return 'clipped away (x) by ' + name(p).split(' "')[0];
      if (canY && p.scrollHeight > p.clientHeight + 1 && (r.top < pr.top || r.bottom > pr.bottom)) return 'scroll';
      if (canX && p.scrollWidth > p.clientWidth + 1 && (r.left < pr.left || r.right > pr.right)) return 'scroll';
      if (cs.position === 'fixed') {
        if (r.bottom > H + 2 || r.top < -2 || r.right > W + 2 || r.left < -2) return 'off the window in a fixed box ' + name(p).split(' "')[0];
        return 'in';
      }
    }
    if (getComputedStyle(el).position === 'fixed' && (r.bottom > H + 2 || r.top < -2 || r.right > W + 2 || r.left < -2)) return 'fixed and off the window';
    if (r.left + scrollX < -2 || r.top + scrollY < -2) return 'above/left of the page';
    if (r.right > W + 2 && (de.scrollWidth <= W + 1)) return 'past the right side';
    if (r.bottom + scrollY > Math.max(de.scrollHeight, document.body.scrollHeight) + 2) return 'past the page foot';
    if (r.bottom > H + 1 || r.top < -1) return 'scroll';
    return 'in';
  };
  const keys = [...scope.querySelectorAll('button, a[href], input, select, textarea, [data-act], [role="button"], [tabindex="0"]')].filter((el) => shown(el) && !/backdrop|^sheet$/.test(el.dataset?.act || ''));
  // Hit test, seeing what does not take the pointer too.
  const hits = (el, r) => {
    let bad = 0, cover = null, n = 0;
    for (const [fx, fy] of [[0.5, 0.5], [0.2, 0.5], [0.8, 0.5], [0.5, 0.2], [0.5, 0.8]]) {
      const x = r.left + r.width * fx, y = r.top + r.height * fy;
      if (x < 0 || y < 0 || x >= W || y >= H) continue;
      n++;
      const top = document.elementFromPoint(x, y);
      if (!top || el.contains(top) || top.contains(el) || top.closest('label')?.contains(el) || (el.dataset.act && top.closest('[data-act]')?.dataset.act === el.dataset.act)) continue;
      bad++; cover = top;
    }
    return { bad, n, cover };
  };
  for (const el of keys) {
    const where = scrollsTo(el);
    const r = el.getBoundingClientRect();
    if (where !== 'in' && where !== 'scroll') out.push({ kind: 'unreachable', what: name(el), why: where, box: rnd(r) });
    else if (where === 'in') {
      const { bad, n, cover } = hits(el, r);
      if (n && bad >= Math.max(1, Math.ceil(n * 0.4))) out.push({ kind: 'covered', what: name(el), by: name(cover), n: `${bad}/${n}`, box: rnd(r) });
    }
    if (el.matches('button, a') && (r.width < 20 || r.height < 16) && where === 'in') out.push({ kind: 'tiny-key', what: name(el), box: rnd(r) });
  }
  // Text: each element with words of its own.
  const texts = [];
  const walker = document.createTreeWalker(scope, NodeFilter.SHOW_TEXT);
  for (let n = walker.nextNode(); n; n = walker.nextNode()) {
    if (!n.nodeValue.trim()) continue;
    const el = n.parentElement;
    if (!el || !shown(el) || el.closest('script,style,#debug,.sr-only,.visually-hidden')) continue;
    const ink = el instanceof SVGElement ? getComputedStyle(el).fill : getComputedStyle(el).color;
    if (/transparent|, 0\)$|\/ 0\)$/.test(ink)) continue;
    const range = document.createRange(); range.selectNodeContents(n);
    const rects = [...range.getClientRects()].filter((r) => r.width > 1 && r.height > 1);
    if (!rects.length) continue;
    const r = range.getBoundingClientRect();
    texts.push({ el, r, rects });
    const fs = parseFloat(getComputedStyle(el).fontSize);
    if (!(el instanceof SVGElement) && fs < 9 && r.top < H && r.bottom > 0) out.push({ kind: 'small-type', what: name(el), why: fs.toFixed(1) + 'px' });
  }
  const seen = new Set();
  for (const { el, r } of texts) {
    if (r.bottom > 0 && r.top < H && (r.right > W + 2 || r.left < -2) && scrollsTo(el) !== 'scroll') out.push({ kind: 'text-off-side', what: name(el), box: rnd(r) });
    for (let p = el; p && p !== scope.parentElement; p = p.parentElement) {
      const cs = getComputedStyle(p);
      if (!(p instanceof HTMLElement)) continue;
      const pr = p.getBoundingClientRect();
      const hidX = /hidden|clip/.test(cs.overflowX), hidY = /hidden|clip/.test(cs.overflowY);
      if (hidX && (r.right > pr.right + 2 || r.left < pr.left - 2) || hidY && (r.bottom > pr.bottom + 3 || r.top < pr.top - 3)) {
        const k = name(el) + name(p);
        if (!seen.has(k)) { seen.add(k); out.push({ kind: 'text-clipped', what: name(el), by: name(p).split(' "')[0], ellipsis: cs.textOverflow === 'ellipsis', box: rnd(r), frame: rnd(pr) }); }
        break;
      }
      if (/auto|scroll/.test(cs.overflowY) || /auto|scroll/.test(cs.overflowX)) break;
      // Words that run out of their own button or plate.
      if (p.matches('button, .key, .plate, .tag') && (r.right > pr.right + 3 || r.left < pr.left - 3 || r.bottom > pr.bottom + 4 || r.top < pr.top - 4)) {
        out.push({ kind: 'text-over-edge', what: name(el), by: name(p).split(' "')[0], box: rnd(r), frame: rnd(pr) });
        break;
      }
    }
  }
  // Words printed over other words.
  const all = document.createElement('style');
  const vis = texts.filter(({ r }) => r.bottom > 0 && r.top < H && r.right > 0 && r.left < W).slice(0, 900);
  for (let i = 0; i < vis.length; i++) for (let j = i + 1; j < vis.length; j++) {
    const a = vis[i], b = vis[j];
    if (a.el === b.el || a.el.contains(b.el) || b.el.contains(a.el)) continue;
    if (a.r.right <= b.r.left || b.r.right <= a.r.left || a.r.bottom <= b.r.top || b.r.bottom <= a.r.top) continue;
    let area = 0, least = Infinity;
    for (const p of a.rects) for (const q of b.rects) {
      const w = Math.min(p.right, q.right) - Math.max(p.left, q.left), h = Math.min(p.bottom, q.bottom) - Math.max(p.top, q.top);
      // Line boxes are taller than letters: ignore an overlap of their edges only.
      if (w > 2 && h > Math.min(p.height, q.height) * 0.35) { area += w * h; least = Math.min(least, p.width * p.height, q.width * q.height); }
    }
    if (area > least * 0.12) {
      // Is either clipped away by a scroller, or behind a layer?
      const x = Math.max(a.r.left, b.r.left) + 1, y = (Math.max(a.r.top, b.r.top) + Math.min(a.r.bottom, b.r.bottom)) / 2;
      const inside = (t) => { for (let p = t.el.parentElement; p && p !== document.body; p = p.parentElement) { const cs = getComputedStyle(p); if (cs.overflowY !== 'visible' || cs.overflowX !== 'visible') { const pr = p.getBoundingClientRect(); if (x < pr.left || x > pr.right || y < pr.top || y > pr.bottom) return false; } } return true; };
      if (inside(a) && inside(b)) out.push({ kind: 'words-over-words', what: name(a.el), by: name(b.el), box: rnd(a.r), frame: rnd(b.r) });
    }
  }
  const count = {};
  const dedup = [];
  for (const f of out) { const k = f.kind + f.what + (f.by || ''); if (count[k]) { count[k]++; continue; } count[k] = 1; dedup.push(f); }
  return dedup;
}

/** Runs in the page: where every visible element lies, by its path, for comparing two layouts of one screen. */
function layoutInPage() {
  const out = {};
  const path = (el) => {
    const steps = [];
    for (let p = el; p && p.id !== 'app' && p !== document.body; p = p.parentElement) {
      const first = typeof p.className === 'string' ? p.className.trim().split(/\s+/)[0] : '';
      steps.unshift(`${p.tagName.toLowerCase()}${p.id ? '#' + p.id : first ? '.' + first : ''}:${[...p.parentElement.children].indexOf(p)}`);
    }
    return steps.join('>');
  };
  for (const el of document.querySelectorAll('#app *')) {
    if (el instanceof SVGElement && !(el instanceof SVGSVGElement)) continue;
    if (!el.checkVisibility?.({ opacityProperty: true, visibilityProperty: true })) continue;
    const r = el.getBoundingClientRect();
    if (r.width >= 1 && r.height >= 1) out[path(el)] = [r.left + scrollX, r.top + scrollY, r.width, r.height].map(Math.round);
  }
  return out;
}

/** What lies more than `by` px from where it lay, the outermost of each. */
function moved(before, after, by = 3) {
  const out = [];
  for (const key of new Set([...Object.keys(before), ...Object.keys(after)])) {
    const a = before[key], b = after[key];
    if (!a || !b || a.some((v, i) => Math.abs(v - b[i]) > by)) out.push({ key, before: a ?? null, after: b ?? null });
  }
  return out.filter((x) => !out.some((y) => y !== x && x.key.startsWith(y.key + '>')));
}

module.exports = { auditInPage, layoutInPage, moved };
