import { boardOf, compile, type BoardGeometry, type Point } from './boards';
import { formatPoints } from './points';
import { nextInt, streamOf } from './rng';
import type { GameState, Stone } from './types';

export const ALTAR_TARGET = 200;
export const STAIR_BONUS = 150;
export const LANTERN_THRESHOLD = 16;
export const COUNTER_PAYMENTS = 4;
export const CLASP = 15;

function table(name: string, actions: number, target: number, rule: string, relic: string, power: string) {
  return { name, actions, target, rule, relic, power };
}

export const DEPTHS = {
  hourglass: table('The Hourglass', 10, 2600, 'Every fourth action the glass turns. Stones fall along the grooves and new mills score. Lines through the waist score ×2.',
    'The Inverted Glass', 'Recover one action on your fourth and eighth actions each Measure.'),
  garden: table('The Garden', 12, 2600, 'Two empty points grow shut each turn. Mills clear neighboring vines for +50 each. A mill through the flower clears all vines.',
    'The Garden Eternal', 'Each stone that scores in a direct mill gains 8 base value permanently.'),
  mirror: table('The Silver Divide', 9, 2800, 'Your stones cast reflections of the same color and base. Slide the original to move both. Lines crossing the silver divide score ×2.',
    'The Other Hand', 'Your first placement each Measure casts a lasting copy on the opposite point if open.'),
  altars: table('The Three Altars', 15, 1200, `To win, earn at least ${ALTAR_TARGET} points at each altar as well as the total target. Red scores ×2 above, blue below left and green below right. Diagonals count.`,
    'The Trinity of Gold', 'Your first Spectrum each Measure pays $8 and grants two actions.'),
  stair: table('The Crumbling Stair', 13, 850, `Scored lines collapse together. Their stones go to discard. Each earlier collapsed line adds ${STAIR_BONUS} points to the next.`,
    'The Fallen Step', 'Each distinct line scored this Measure adds 60 points to every later direct mill.'),
  lantern: table('The Lantern', 13, 1900, `Mills light neighboring points. Every third action the two oldest outer lights fade. Light ${LANTERN_THRESHOLD} points for +250, then all 21 for another +500. Each bonus pays once.`,
    'The Undying Light', 'Three extra Auspices appear each Measure where space permits.'),
  observatory: table('The Observatory', 14, 7500, 'After a scoring action the outer ring moves clockwise and the middle ring counterclockwise. New mills score without another turn.',
    'The Ninth Planet', 'Once each Measure, turn a ring one step for free. New mills score.'),
  furnace: table('The Kiln', 13, 10500, 'Every third action burns the oldest stone. Heat rises through ×1.5, ×2, ×3, ×4 and ×5. Feed the center once to burn a stone immediately and unlock heat above ×2.',
    'The Eternal Furnace', 'Once per Measure, burn a hand stone to double all later scoring. It returns next Measure.'),
  flood: table('The Flood', 15, 8500, 'After actions 4, 8 and 12 the outermost remaining ring sinks with its stones. Scores rise to ×1.5, ×2 and ×4.',
    'The Rising Tide', 'Score ×3 while you have three or fewer actions left.'),
  cathedral: table('The Cathedral', 12, 14500, 'Only mills connected through standing mills to the altar score. Connect waiting lines to score them together. Each step out adds ×1, up to ×3.',
    'The High Altar', 'Resonance retains at least 100% before Omen penalties.'),
  serpent: table('The Triple Coil', 10, 10500, 'The outer ring turns each action, the inner reverses every second action. Three in a row on a ring score. To win, also score a spoke across all three rings, by hand or by rotation. Score the same spoke in all three colors for +2,000.',
    'The Serpent’s Tail', 'Your first Restoration each Measure adds three times that line’s original direct score.'),
  chess: table('The Chessboard', 10, 13500, 'Place on dark points. Slide across either shade. Shades reverse every fifth action. Diagonals count. To win, also complete a mill by sliding. A slide pays ×3 on new lines only.',
    'The Ivory King', 'Mills completed by movement score ×3.'),
  counter: table('The Counter', 13, 19000, 'Score on the marked page for ×3 and one payment per action. The mark switches pages. Pay left, right, left, right. Then sign with a mill through the brass clasp. New clasp lines now pay ×5. You need both the signature and the target to win.',
    'The Open Account', 'Every direct mill of your first scoring action each Measure pays ×4.'),
};
export type DepthId = keyof typeof DEPTHS;
export const ALL_DEPTH_IDS = Object.keys(DEPTHS) as DepthId[];
// The hidden table is never dealt, even once its way is open.
export const DEPTH_IDS = ALL_DEPTH_IDS.filter(id => id !== 'counter');
export type DepthState = {
  id: DepthId;
  turn: number;
  closed: number[];
  lit: number[];
  consumed: number;
  altars: number[];
  spokes: Record<number, string[]>;
  kindled?: boolean;
  illuminated?: boolean;
  fed?: boolean;
  slideMill?: boolean;
  paid?: number;
  signed?: boolean;
  exchanged?: boolean;
  rider?: string;
  /** Stones slid to a pale point and still there. A game saved earlier has only the last of them. */
  pale?: string | string[];
  imprint?: boolean;
  rightPage?: boolean;
  message?: string;
};

// The same unfinished condition is shown at the table and on a lost wager.
export function remainingGoal(d: DepthState): string | undefined {
  switch (d.id) {
    case 'altars':
      if (d.altars.some(n => n < ALTAR_TARGET)) return `Earn ${ALTAR_TARGET} at each altar`;
      break;
    case 'chess':
      if (!d.slideMill) return 'Complete a mill by sliding';
      break;
    case 'serpent':
      if (!Object.keys(d.spokes).length) return 'Score a spoke across all three rings';
      break;
    case 'counter':
      if (!claspOpen(d)) return 'Finish the four payments and sign at the clasp';
      if (!d.signed) return 'Sign with a mill through the clasp';
      break;
  }
}

export function descentEnding(wager: GameState['wager']): string | undefined {
  if (!wager?.loss) return;
  const { reason, score, target, missing } = wager.loss;
  const why = reason === 'conceded' ? 'You conceded' : reason === 'actions' ? 'You ran out of actions' : 'No move remained';
  return `${DEPTHS[wager.id].name} after Omen ${wager.round === 3 ? 'III' : 'VI'}. ${why} at ${formatPoints(score)} of ${formatPoints(target)} points.` + (missing ? ` Unfinished · ${missing}.` : '');
}

export function wagerFor(g: GameState): GameState['wager'] {
  if ((g.degree ?? 0) < 5 || g.endless || ![3,6].includes(g.round) || g.challenge.measure?.kind !== 'omen') return;
  const slot = nextInt(streamOf(g.seed, 0x64656570, g.round), 6).value;
  return { round: g.round, id: DEPTH_IDS[(g.round === 6 ? 6 : 0) + slot] };
}

const cache = new Map<DepthId, BoardGeometry>();
type Line = [number,number,number];
export function depthBoard(id: DepthId): BoardGeometry {
  const known = cache.get(id);
  if (known) return known;
  const name = DEPTHS[id].name;
  const blurb = DEPTHS[id].rule;
  const points: Point[] = [], connections: [number,number][] = [], mills: Line[] = [];
  function link(a: number, b: number) {
    if (!connections.some(pair => pair.includes(a) && pair.includes(b))) connections.push([a,b]);
  }
  function line(a: number,b: number,c: number) {
    mills.push([a,b,c]);
    link(a,b);
    link(b,c);
  }
  function point(x: number,y: number,ring = -1,slot = -1) {
    points.push({ id: points.length, x, y, ring, slot });
  }
  function grid(rows: string[], diagonal = false) {
    const span = Math.max(rows.length, ...rows.map(r => r.length)) - 1;
    const step = 80 / span;
    const cells = new Map<string, number>();
    rows.forEach((row,y) => [...row].forEach((v,x) => {
      if (v !== '.') {
        cells.set([x,y].join(), points.length);
        point(10+x*step,50+(y-(rows.length-1)/2)*step);
      }
    }));
    for (const [key,i] of cells) {
      const [x,y] = key.split(',').map(Number);
      for (const [dx,dy] of (diagonal ? [[1,0],[0,1],[1,1],[-1,1]] : [[1,0],[0,1]])) {
        const j = cells.get([x+dx,y+dy].join()), k = cells.get([x+2*dx,y+2*dy].join());
        if (j != null) {
          if (k != null) line(i,j,k);
          else if (!dx || !dy) link(i,j);
        }
      }
    }
  }
  let base: BoardGeometry | undefined;
  switch(id) {
    case 'observatory': base = boardOf('classic'); break;
    case 'flood': base = boardOf('labyrinth'); break;
    case 'garden': grid(['..xxx..','xxxxxxx','xxxxxxx','xxxxxxx','..xxx..']); break;
    case 'hourglass': grid(['xxxxx','.xxx.','..x..','.xxx.','xxxxx'],true); break;
    case 'mirror': grid(['xxx.xxx','xxxxxxx','xxx.xxx','xxxxxxx','xxx.xxx']); break;
    case 'stair': grid(['xxx....','xxxx...','xxxxx..','.xxxxx.','..xxxxx','...xxxx']);
      break;
    case 'lantern': grid(['.xxx.','xxxxx','xxxxx','xxxxx','.xxx.']); break;
    case 'furnace': grid(['..xxx..','.xxxxx.','xxxxxxx','.xxxxx.','..xxx..']); break;
    case 'cathedral': grid(['...xxx...','...xxx...','xxxxxxxxx','xxxxxxxxx','xxxxxxxxx','...xxx...','...xxx...','...xxx...']); break;
    case 'counter': grid(['xxx.xxx','xxx.xxx','xxxxxxx','xxx.xxx','xxx.xxx']); break;
    case 'chess': grid(Array(5).fill('xxxxx'),true); break;
    case 'altars':
      for (const [x,y] of [[34,8],[10,60],[58,60]]) {
        const n = points.length;
        for (let i=0;i<9;i++) point(x+i%3*16,y+Math.floor(i/3)*16);
        for (let i=0;i<3;i++) {
          line(n+i,n+i+3,n+i+6);
          line(n+i*3,n+i*3+1,n+i*3+2);
        }
        line(n,n+4,n+8); line(n+2,n+4,n+6);
      }
      break;
    case 'serpent':
      for (let r=0;r<3;r++) for (let i=0;i<12;i++) {
        const angle = i*Math.PI/6, radius = 44-r*13;
        point(50+Math.sin(angle)*radius,50-Math.cos(angle)*radius,r,i);
      }
      for (let i=0;i<12;i++) line(i,12+i,24+i);
      for (const n of [0,12,24]) for (let i=0;i<12;i++) line(n+i,n+(i+1)%12,n+(i+2)%12);
      break;
  }
  const geometry = base ? { ...base, name, blurb } : compile({
    depth:true, id: 'classic', name, blurb, points, connections, mills, severed: [], rings: [],
    millNames: mills.map((_,i) => name + ' · ' + (i+1)),
  });
  cache.set(id,geometry);
  return geometry;
}

// Older suspended games stored only the paying page. A right page proves one payment.
export function payments(d: DepthState) {
  return d.paid ?? Number(!!d.rightPage);
}

export function claspOpen(d: DepthState) {
  return payments(d) >= COUNTER_PAYMENTS;
}

export function counterRate(d: DepthState, line: readonly number[]) {
  if (line.includes(CLASP)) return claspOpen(d) ? 5 : 1;
  const right = depthBoard('counter').points[line[0]].x > 50;
  return right === !!d.rightPage ? 3 : 1;
}

export function initialDepth(id: DepthId): DepthState {
  const closed = id === 'lantern' ? depthBoard(id).points.filter(p => Math.abs(p.x-50)>20 || Math.abs(p.y-50)>20).map(p => p.id) : [];
  return { id, closed, turn:0, consumed:0, altars:[0,0,0], lit:[], spokes:{} };
}

export function dark(d: DepthState, pos: number) {
  return (pos + Math.floor(d.turn/5))%2 === 0;
}

export function depthFactor(d: DepthState) {
  if (d.id === 'furnace') return [1,1.5,2,3,4,5][Math.min(d.fed ? 5 : 2, d.consumed)];
  if (d.id === 'flood') return [1,1.5,2,4][Math.min(3,Math.floor(d.turn/4))];
  return 1;
}

export function shadowAt(g: BoardGeometry, i: number) {
  const p = g.points[i];
  return g.points.findIndex(q => Math.abs(q.x+p.x-100)<1e-9 && q.y === p.y);
}

// Distance is measured in shared stones, starting with the altar's own lines.
export function cathedral(g: BoardGeometry, formed: number[]) {
  const steps = new Map<number,number>();
  let frontier = formed.filter(i => g.mills[i].includes(19));
  let level = 1;
  while (frontier.length) {
    for (const i of frontier) steps.set(i, Math.min(3,level));
    const connected = new Set(frontier.flatMap(i => [...g.mills[i]]));
    frontier = formed.filter(i => !steps.has(i) && g.mills[i].some(p => connected.has(p)));
    level++;
  }
  return steps;
}

export function rotate<T>(board: T[], start: number, size: number, delta: number) {
  const ring = board.slice(start,start+size);
  for (let i=0;i<size;i++) board[start+(i+size+delta)%size] = ring[i];
}

export function tumble(board: (Stone|null)[], g: BoardGeometry, down: boolean) {
  const sign = down ? 1 : -1;
  const order = [...g.points].sort((a,b) => sign*(b.y-a.y));
  for (const p of order) {
    if (!board[p.id]) continue;
    let from = p;
    while (true) {
      const to = g.neighbors[from.id].map(i => g.points[i])
        .filter(q => !board[q.id] && sign*(q.y-from.y)>0)
        .sort((a,b) => Math.abs(a.x-from.x)-Math.abs(b.x-from.x))[0];
      if (!to) break;
      board[to.id] = board[from.id]; board[from.id] = null;
      from = to;
    }
  }
}
