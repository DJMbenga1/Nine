/*
 * What a practitioner gets to decide, and whether it matters. See docs/decision-audit.md, which has the
 * commands. Arguments: mode (run, decision, omen, keep), shard, shards, seconds, output file.
 *   run       plays Attempts and records spare actions, purses, and where a kept Measure would have gone
 *   decision  sets the most points now against other actions, each played on to the end of the Measure
 *   omen      meets every Omen of the tier with the same build and shuffles
 *   keep      opens one deal with each of three keepsakes
 * Shuffles that choose an action or an Omen are never the ones that judge it.
 */
import { writeFileSync } from 'node:fs';
import * as G from '../../../src/game/game';
import { shuffle } from '../../../src/game/rng';
import { OMEN_POOLS } from '../../../src/game/omens';
import { RELIC_DEFS, BALANCE } from '../../../src/game/defs';
import { planAct, playGreedy, shopNaively, purchases } from '../bots';
import { warePrice, baysOf, isSold } from '../../../src/game/workshop';
import type { GameState, ActionResult, OmenId } from '../../../src/game/types';
const [mode, shardS, shardsS, secsS, out] = process.argv.slice(2);
const shard = +shardS, shards = +shardsS, deadline = Date.now() + +secsS * 1000;
const boards = ['classic','weaver','nexus','labyrinth','ascetic','fractured'] as const;
const devs = ['astrolabe','carillon','balance','automaton','prism','reckoner'] as const;
const rows: any[] = [];
const cfg = (seed: number) => ({ board: boards[seed % 6], instrument: devs[Math.floor(seed / 6) % 6] });
const sc = (s: GameState) => Number(s.scoreExact || s.score);
// Same hidden bag, new order: nobody at the table knows it.
const reshuffle = (s: GameState, k: number): GameState => {
  const m = shuffle({ state: (s.seed * 31 + s.round * 977 + k * 104729 + 11) >>> 0 }, s.bag);
  return { ...s, bag: m.items, rng: { state: (k * 7919 + s.seed) >>> 0 } };
};
type Act = { t: 'place' | 'move' | 'discard'; a: number; b: number };
function acts(s: GameState): Act[] {
  const o: Act[] = []; const seen = new Set<string>();
  s.hand.forEach((st, h) => {
    const k = `${st.color}|${st.intrinsic}|${st.baseValue}|${(st.enhancements ?? []).join()}`;
    if (seen.has(k)) return; seen.add(k);
    for (const p of G.placementTargets(s, h)) o.push({ t: 'place', a: h, b: p });
    if (s.bag.length) o.push({ t: 'discard', a: h, b: 0 });
  });
  s.board.forEach((st, f) => { if (st) for (const p of G.moveTargets(s, f)) o.push({ t: 'move', a: f, b: p }); });
  return o;
}
const doAct = (s: GameState, x: Act): ActionResult => x.t === 'place' ? G.placeStone(s, x.a, x.b) : x.t === 'move' ? G.moveStone(s, x.a, x.b) : G.discardStone(s, x.a);
const mean = (v: number[]) => v.reduce((a, b) => a + b, 0) / Math.max(1, v.length);

function decision(s: GameState) {
  const K = 8; // even shuffles choose, odd ones judge, so noise cannot flatter the pick
  const all = acts(s); if (all.length < 3) return;
  const now = all.map(x => { const r = doAct(s, x); return { x, r, pts: r.ok ? sc(r.state) - sc(s) : -1 }; }).filter(e => e.r.ok);
  now.sort((a, b) => b.pts - a.pts);
  const plan = planAct(s);
  const rnd = [...now].sort((a, b) => ((a.x.a * 31 + a.x.b * 17 + s.seed) % 97) - ((b.x.a * 31 + b.x.b * 17 + s.seed) % 97));
  const pick = new Map<string, any>(); const key = (x: Act) => `${x.t}${x.a}-${x.b}`;
  const add = (e: any, tag: string) => { if (!e) return; const k = key(e.x); const q = pick.get(k) ?? { ...e, tags: [] }; q.tags.push(tag); pick.set(k, q); };
  add(now[0], 'most-now');
  now.slice(1, 4).forEach(e => add(e, 'top'));
  now.filter(e => e.x.t === 'discard').forEach(e => add(e, 'discard'));
  now.filter(e => e.x.t === 'move').slice(0, 2).forEach(e => add(e, 'slide'));
  rnd.slice(0, 5).forEach(e => add(e, 'random'));
  const c = [...pick.values()].map(e => {
    const v = Array.from({ length: K }, (_, k) => { const r = doAct(reshuffle(s, k), e.x); return r.ok ? sc(playGreedy(r.state)) : 0; });
    return { t: e.x.t, tags: e.tags, pts: e.pts, pickv: mean(v.filter((_, i) => i % 2 === 0)), v: mean(v.filter((_, i) => i % 2 === 1)) };
  });
  rows.push({ m: 'decision', round: s.round, target: s.target, left: s.actions, n: all.length, scoring: now.filter(e => e.pts > 0).length, planned: plan?.motion?.kind, c });
}

function playHeld(s: GameState, each?: (s: GameState) => void) {
  let cur = G.setHoldRound(s, true), reach: GameState | null = null; const log: any[] = [];
  for (let g = 0; g < 80 && cur.phase === 'playing' && !reach; g++) {
    each?.(cur);
    const r = planAct(cur); if (!r) break;
    const ids = r.score?.mills.map(m => m.formation) ?? [];
    log.push({ k: r.motion?.kind, p: sc(r.state) - sc(cur), f: ids });
    cur = r.state;
    if (G.targetReached(cur)) reach = cur;
  }
  return { cur, reach, log };
}

function attempt(seed: number) {
  let s = G.createRun(seed, cfg(seed));
  for (let r = 1; r <= 9; r++) {
    let i = 0;
    const p = playHeld(s, st => { if (mode === 'decision' && (i++ + seed) % 4 === 0 && st.actions > 1 && Date.now() < deadline) decision(st); });
    const kept = !!p.reach;
    if (mode === 'run') {
      const row: any = { m: 'measure', seed, round: r, target: s.target, open: s.openingActions, kept, score: sc(p.cur), left: p.cur.actions, log: p.log, bag: G.allStones(s).length, relics: s.relics.length };
      // What happens if the player could stay: same planner, unknown bag order.
      if (p.reach && p.reach.phase === 'playing' && p.reach.actions > 0) row.on = [0, 1].map(k => {
        let c = reshuffle(p.reach!, k + 50); const t: number[] = [];
        for (let g = 0; g < 40 && c.phase === 'playing' && c.actions > 0; g++) { const a = planAct(c); if (!a) break; c = a.state; t.push(sc(c)); }
        return t;
      });
      rows.push(row);
    }
    if (!kept || r === 9) return;
    // A held Measure with no action left may have closed itself.
    s = p.reach!.phase === 'playing' ? G.endRound(p.reach!) : p.reach!;
    if (s.phase !== 'shop') return;
    if (mode === 'run') {
      const shop = s.shop!; const prices = baysOf(shop).map(b => warePrice(shop, b.kind, b.offer, s)).filter((x): x is number => x != null);
      const before = s.money;
      const relic = shop.relics.map(o => o.id);
      s = shopNaively(s, 6, { most: 4, reserve: 3 }).state;
      rows.push({ m: 'shop', round: r, money: before, left: s.money, prices, relic });
    } else s = shopNaively(s, 6, { most: 4, reserve: 3 }).state;
    if (mode === 'omen' && [2, 5, 8].includes(r) && Date.now() < deadline) {
      const slot = (r + 1) / 3 - 1; const tier = (['lesser', 'greater', 'final'] as const)[slot];
      const drawn = s.challenge.schedule[slot];
      const base = { m: 'omen', round: r + 1, drawn, res: {} as any };
      for (const id of OMEN_POOLS[tier].filter(o => !/borrowed|scribe/.test(o))) {
        const sched = [...s.challenge.schedule] as OmenId[]; sched[slot] = id;
        try {
          const st = G.setSchedule(s, sched);
          const v = [0, 1, 2].map(k => { const n = G.leaveShop({ ...st, rng: { state: (seed * 131 + k * 7717) >>> 0 } }); return sc(playGreedy(G.setHoldRound(n, true))) / Math.max(1, n.target); });
          base.res[id] = v;
        } catch { /* an Omen this state cannot carry */ }
      }
      rows.push(base);
    }
    s = G.leaveShop(s);
  }
}
function keepsakes(seed: number) {
  const bare = G.createRun(seed, { ...cfg(seed), keepsakes: false });
  const res: any = {};
  const three = [0, 1, 2].map(k => G.drawKeepsake((seed * 7919 + k * 104729) >>> 0));
  if (new Set(three).size < 3) return;
  for (const id of three) {
    const g = G.restartRound(G.grantRelic(bare, id));
    res[id] = [0, 1, 2, 3].map(k => { const h = shuffle({ state: seed * 17 + k * 991 }, [...g.hand, ...g.bag]).items; const n = g.hand.length; return sc(playGreedy(G.setHoldRound({ ...g, hand: h.slice(0, n), bag: h.slice(n) }, true))); });
  }
  rows.push({ m: 'keep', rar: three.map(i => RELIC_DEFS[i].rarity), res, target: BALANCE.targets[0] });
}
let n = 0;
for (let seed = 700001 + shard; Date.now() < deadline; seed += shards) { mode === 'keep' ? keepsakes(seed) : attempt(seed); n++; }
writeFileSync(out, JSON.stringify(rows)); console.log(mode, shard, 'seeds', n, 'rows', rows.length);
