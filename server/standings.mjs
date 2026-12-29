// Node 24+. One SQLite writer, behind the same origin as the game or an HTTPS proxy.
import { createServer } from 'node:http';
import { createHash } from 'node:crypto';
import { DatabaseSync } from 'node:sqlite';
import { pathToFileURL } from 'node:url';
import { result, rules, utcDay } from '../src/daily.ts';

export function standings(file, clock = () => new Date()) {
  const db = new DatabaseSync(file);
  db.exec(`PRAGMA journal_mode=WAL;
    CREATE TABLE IF NOT EXISTS results (
      id INTEGER PRIMARY KEY, day TEXT, rules TEXT, player TEXT, kept INTEGER, total TEXT,
      UNIQUE(day, rules, player)
    );
    CREATE INDEX IF NOT EXISTS daily_order ON results(rules, day, kept DESC, length(total) DESC, total DESC);`);
  const insert = db.prepare('INSERT OR IGNORE INTO results(day,rules,player,kept,total) VALUES(?,?,?,?,?)');
  const order = 'kept DESC, length(total) DESC, total DESC, id';
  const query = db.prepare(`WITH attempts AS (
      SELECT *, row_number() OVER (PARTITION BY player ORDER BY ${order}) AS best
      FROM results WHERE rules = ? AND (day = ? OR ? = 'all')
    ), places AS (
      SELECT *, row_number() OVER (ORDER BY ${order}) AS place, count(*) OVER () AS players
      FROM attempts WHERE best = 1
    ) SELECT place,players,day,substr(player,1,8) AS name,player = ? AS mine,kept,total
      FROM places WHERE place <= 100 OR player = ? ORDER BY place`);
  const server = createServer(async (req, res) => {
    const send = (status, data) => {
      res.writeHead(status, { 'Content-Type': 'application/json', 'Cache-Control': 'no-store',
        'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Headers': 'Content-Type, Authorization',
        'Access-Control-Allow-Methods': 'GET, POST, OPTIONS' });
      res.end(JSON.stringify(data));
    };
    try {
      const url = new URL(req.url, 'http://localhost');
      if (url.pathname !== '/api/standings') return send(404, {});
      if (req.method === 'OPTIONS') return send(204, {});
      const auth = req.headers.authorization;
      if (auth && !/^Bearer [a-f0-9]{64}$/.test(auth)) return send(401, {});
      const player = auth ? createHash('sha256').update(auth).digest('hex') : '';
      const now = clock();
      const today = utcDay(now);
      const scope = url.searchParams.get('scope') || 'today';
      if (!['today','yesterday','all'].includes(scope)) return send(400, {});
      if (req.method === 'POST') {
        if (!player) return send(401, {});
        let body = '';
        for await (const chunk of req) {
          body += chunk;
          if (body.length > 4096) return send(413, {});
        }
        let score;
        try { score = result(JSON.parse(body), today); }
        catch { return send(422, {}); }
        insert.run(today, rules, player, score.kept, score.total);
      } else if (req.method !== 'GET') return send(405, {});
      const day = scope === 'yesterday' ? utcDay(new Date(+now - 86400000)) : today;
      send(200, { today, rules, rows: query.all(rules, day, scope, player, player) });
    } catch (error) {
      console.error(error.message);
      send(500, {});
    }
  });
  server.once('close', () => db.close());
  return server;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  standings(process.env.STANDINGS_DB || 'ninefold.sqlite').listen(
    Number(process.env.PORT || 8787), process.env.HOST || '127.0.0.1');
}
