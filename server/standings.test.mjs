import { test } from 'node:test';
import assert from 'node:assert/strict';
import { once } from 'node:events';
import { standings } from './standings.mjs';
import { challenge } from '../src/daily.ts';

test('shared table, exact ordering, idempotency, validation and rollover', async t => {
  let today = '2026-12-29';
  const server = standings(':memory:', () => new Date(today));
  server.listen(0, '127.0.0.1');
  await once(server, 'listening');
  t.after(() => server.close());
  const call = (player, body, scope = 'today') =>
    fetch('http://127.0.0.1:' + server.address().port + '/api/standings?scope=' + scope, {
      method: body ? 'POST' : 'GET', body: JSON.stringify(body),
      headers: { Authorization: 'Bearer ' + player.repeat(64) },
    });
  const read = async (...args) => (await (await call(...args)).json()).rows;
  const score = { ...challenge(today), scores: ['9007199254740992','0'], victory: false };
  assert.equal((await call('a', { ...score, seed: 0 })).status, 422);
  assert.equal((await call('a', { ...score, scores: ['-1'] })).status, 422);
  await read('a', score);
  await read('a', { ...score, scores: ['99999999999999999','0'] });
  await read('b', { ...score, scores: ['9007199254740993','0'] });
  await read('c', { ...score, scores: Array(9).fill('10000'), victory: true });
  const rows = await read('a');
  assert.deepEqual(rows.map(r => r.kept), [9,1,1]);
  assert.equal(rows[2].mine, 1);
  assert.equal(rows[2].total, score.scores[0]);
  today = '2026-12-30';
  assert.equal((await call('b', score)).status, 422);
  assert.deepEqual(await read('a'), []);
  assert.deepEqual(await read('a', undefined, 'yesterday'), rows);
  await read('a', { ...score, ...challenge(today), scores: ['0'] });
  assert.deepEqual(await read('a', undefined, 'all'), rows);
});
