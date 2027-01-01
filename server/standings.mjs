import { career } from './career.mjs';
import { validSetup } from '../.balance/catalog.mjs';
import { analytics } from './analytics.mjs';
// One SQLite writer. Untrusted recordings run in disposable, bounded workers.
import { createServer } from 'node:http';
import { createHash, randomUUID } from 'node:crypto';
import { DatabaseSync } from 'node:sqlite';
import { pathToFileURL } from 'node:url';
import { Worker } from 'node:worker_threads';
import { result, rules, utcDay } from '../src/daily.ts';

function simulate(day, steps, deal) {
  return new Promise((resolve, reject) => {
    const worker = new Worker(new URL('./worker.mjs', import.meta.url), {
      workerData: { day, steps, deal }, resourceLimits: { maxOldGenerationSizeMb: 96 },
    });
    const timer = setTimeout(() => { worker.terminate(); resolve(null); }, 6000);
    worker.once('message', resolve);
    worker.once('error', reject);
    worker.once('exit', () => { clearTimeout(timer); resolve(null); });
  });
}

export function standings(file, clock = () => new Date(), serve) {
  const db = new DatabaseSync(file);
  db.exec(`PRAGMA journal_mode=WAL;
    CREATE TABLE IF NOT EXISTS entries (
      day TEXT, rules TEXT, player TEXT, ticket TEXT UNIQUE, PRIMARY KEY(day,rules,player));
    CREATE TABLE IF NOT EXISTS results (
      id INTEGER PRIMARY KEY, day TEXT, rules TEXT, player TEXT, kept INTEGER, total TEXT,
      UNIQUE(day, rules, player)
    );
    CREATE TABLE IF NOT EXISTS records (id INTEGER PRIMARY KEY, moves TEXT NOT NULL);
    CREATE INDEX IF NOT EXISTS daily_order ON results(rules, day, kept DESC, length(total) DESC, total DESC);`);
  const start = db.prepare('INSERT OR IGNORE INTO entries VALUES(?,?,?,?)');
  const entry = db.prepare('SELECT ticket FROM entries WHERE day=? AND rules=? AND player=?');
  const lookup = db.prepare('SELECT moves FROM results JOIN records USING(id) WHERE day=? AND rules=? AND player=?');
  const replay = db.prepare('SELECT day,moves FROM results JOIN records USING(id) WHERE id=? AND rules=? AND (day<? OR player=?)');
  const insert = db.prepare('INSERT INTO results(day,rules,player,kept,total) VALUES(?,?,?,?,?)');
  const archive = db.prepare('INSERT INTO records VALUES(?,?)');
  const order = 'kept DESC, length(total) DESC, total DESC, id';
  const query = db.prepare(`WITH attempts AS (
      SELECT *, row_number() OVER (PARTITION BY player ORDER BY ${order}) AS best
      FROM results WHERE rules = ? AND (day = ? OR ? = 'all')
    ), places AS (
      SELECT *, row_number() OVER (ORDER BY ${order}) AS place, count(*) OVER () AS players
      FROM attempts WHERE best = 1
    ) SELECT id,place,players,day,substr(player,1,8) AS name,substr(player,1,20) AS profile,player = ? AS mine,kept,total
      FROM places WHERE place <= 100 OR player = ? ORDER BY place`);
  let busy = 0;
  const counts = new Map();
  const sweep = setInterval(() => counts.clear(), 60000).unref();
  const ledger = career(db);
  const insights = analytics(db,clock);
  const server = createServer(async (req, res) => {
    const send = (status, data) => {
      res.writeHead(status, { 'Content-Type': 'application/json', 'Cache-Control': 'no-store',
        'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Headers': 'Content-Type, Authorization',
        'Access-Control-Allow-Methods': 'GET, POST, OPTIONS' });
      res.end(JSON.stringify(data));
    };
    try {
      const url = new URL(req.url, 'http://localhost');
      if (url.pathname==='/api/analytics' || url.pathname==='/insights' || url.pathname.startsWith('/insights/'))
        return await insights.handle(req,res,url);
      if (url.pathname === '/healthz') return send(200,{ rules });
      if (url.pathname !== '/api/standings') {
        if (serve && req.method === 'GET') return serve(url.pathname,res);
        return send(404,{});
      }
      if (req.method === 'OPTIONS') return send(204, {});
      const auth = req.headers.authorization;
      if (auth && !/^Bearer [a-f0-9]{64}$/.test(auth)) return send(401, {});
      const player = auth ? createHash('sha256').update(auth).digest('hex') : '';
      const now = clock();
      const today = utcDay(now);
      const key = [today,rules,player];
      const params=url.searchParams;
      if(req.method==='GET' && (params.has('boardType')||params.has('profile')))
        return ledger.query(params,player,today,send);
      const scope = url.searchParams.get('scope') || 'today';
      if (!['today','yesterday','all'].includes(scope)) return send(400, {});
      if (req.method === 'GET' && url.searchParams.has('replay')) {
        const id=Number(params.get('replay'));
        if(Number.isSafeInteger(id)&&id<0){
          const film=ledger.film(id);
          return film?send(200,film):send(404,{});
        }
        const row = replay.get(url.searchParams.get('replay'),rules,today,player);
        return row ? send(200,{day:row.day,rules,steps:JSON.parse(row.moves)}) : send(404,{});
      }
      if (req.method === 'POST') {
        if (!player) return send(401, {});
        const bucket = counts.get(player) || 0;
        if (bucket >= 15 || counts.size >= 5000) return send(429,{});
        counts.set(player,bucket+1);
        let body = '';
        req.setEncoding('utf8');
        for await (const chunk of req) {
          body += chunk;
          if (body.length > 262144) return send(413, {});
        }
        let data;
        try { data = JSON.parse(body); } catch { return send(400,{}); }
        if(params.has('ranked')){
          if(data?.rules!==rules)return send(422,{});
          if(params.has('start')){
            if(!validSetup(data))return send(422,{});
            return send(200,ledger.start(today,player,data));
          }
          if(typeof data.ticket!=='string')return send(403,{});
          const row=ledger.find(data.ticket,player);
          if(!row)return send(403,{});
          const {steps}=data;
          if(!Array.isArray(steps)||steps.length>2048||!steps.length)return send(422,{});
          const moves=JSON.stringify(steps);
          if(row.moves!==moves){
            if(busy>=2)return send(503,{});
            busy++;
            let outcome;
            try { outcome=await simulate(row.day,steps,JSON.parse(row.deal)); } finally {busy--;}
            if(!outcome)return send(422,{});
            const current=ledger.find(data.ticket,player);
            if(!current||!ledger.publish(current,today,outcome,moves))return send(409,{});
          }
          return send(200,{id:-row.seq,rules});
        }
        if (data?.rules !== rules || data.day !== today || utcDay(clock()) !== today) return send(422,{});
        if (url.searchParams.has('start')) {
          if (lookup.get(...key)) return send(409,{});
          start.run(...key,randomUUID());
          return send(200,entry.get(...key));
        }
        const { ticket,steps } = data;
        if (!ticket || entry.get(...key)?.ticket !== ticket) return send(403,{});
        if (!Array.isArray(steps) || steps.length>2048 || !steps.length) return send(422,{});
        const moves = JSON.stringify(steps);
        const previous = lookup.get(...key);
        if (previous && moves !== previous.moves) return send(409,{});
        if (!previous) {
          if (busy >= 2) return send(503,{});
          busy++;
          let outcome;
          try { outcome = await simulate(today,steps); } finally { busy--; }
          if (!outcome || data.victory !== outcome.victory ||
              JSON.stringify(data.scores) !== JSON.stringify(outcome.scores)) return send(422,{});
          let score;
          try { score = result({...data,...outcome},today); } catch { return send(422,{}); }
          const concurrent = lookup.get(...key);
          if (concurrent && concurrent.moves !== moves) return send(409,{});
          if (!concurrent) {
            db.exec('BEGIN IMMEDIATE');
            try {
              const row = insert.run(...key,score.kept,score.total);
              archive.run(row.lastInsertRowid,moves);
              ledger.daily(today,player,row.lastInsertRowid,outcome);
              db.exec('COMMIT');
            } catch (err) { db.exec('ROLLBACK'); throw err; }
          }
        }
      } else if (req.method !== 'GET') return send(405, {});
      const day = scope === 'yesterday' ? utcDay(new Date(+now - 86400000)) : today;
      send(200, { today, rules, rows: query.all(rules, day, scope, player, player) });
    } catch (error) {
      console.error(error.message);
      send(500, {});
    }
  });
  server.once('close', () => { clearInterval(sweep); insights.close(); db.close(); });
  return server;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const serve = process.env.SERVE_GAME === '1' ? (await import('./static.mjs')).serve : undefined;
  standings(process.env.STANDINGS_DB || 'ninefold.sqlite', undefined, serve).listen(
    Number(process.env.PORT || 8787), process.env.HOST || '127.0.0.1');
}
