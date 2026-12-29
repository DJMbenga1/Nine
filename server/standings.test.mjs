import { test } from 'node:test';
import assert from 'node:assert/strict';
import { once } from 'node:events';
import { standings } from './standings.mjs';
import { challenge } from '../src/daily.ts';
import { solveDay } from './solver-check.mjs';

test('register, replay, publish once, seal other players until rollover', async t => {
  let day = '2026-12-31';
  const server = standings(':memory:', () => new Date(day));
  server.listen(0, '127.0.0.1');
  await once(server, 'listening');
  t.after(() => server.close());
  const call = (player, body, query='') =>
    fetch('http://127.0.0.1:' + server.address().port + '/api/standings?' + query, {
      method: body ? 'POST' : 'GET', body: JSON.stringify(body),
      headers: { Authorization: 'Bearer ' + player.repeat(64) },
    });
  const setup = challenge(day);
  const register = async player => (await (await call(player,setup,'start=1')).json()).ticket;
  const ticket = await register('a');
  assert.ok(ticket);
  assert.equal(await register('a'),ticket);
  const route = solveDay(day);
  assert.ok(route);
  const win = {...setup,...route,ticket};
  const forged = {...win,scores:Array(9).fill('90071992547409920000')};
  assert.equal((await call('a',forged)).status,422);
  assert.equal((await call('b',win)).status,403);
  for (const steps of [[], win.steps.slice(0,-1), [...win.steps,win.steps[0]],
    [{op:'grantMoney',args:[100]}], [{op:'placeStone',args:[{},1]}],
    [{op:'__proto__',args:[]}], [{op:'buyAction',args:[]}], [{op:'placeStone',args:[0,-1]}]]) {
    assert.equal((await call('a',{...win,steps})).status,422);
  }
  const [one,two] = await Promise.all([call('a',win),call('a',win)]);
  assert.equal(one.status,200);
  assert.equal(two.status,200);
  const { rows } = await one.json();
  assert.equal(rows.length,1);
  assert.equal(rows[0].kept,9);
  assert.equal(rows[0].mine,1);
  assert.equal((await call('a',{...win,steps:win.steps.slice(1)})).status,409);
  const query = 'replay='+rows[0].id;
  assert.equal((await call('b',undefined,query)).status,404);
  assert.deepEqual((await (await call('a',undefined,query)).json()).steps,win.steps);
  const b = await register('b');
  assert.equal((await call('b',{...win,ticket:b})).status,200);
  day = '2027-01-01';
  assert.equal((await call('b',win)).status,422);
  assert.deepEqual((await (await call('b')).json()).rows,[]);
  for (const scope of ['yesterday','all']) {
    const list = (await (await call('b',undefined,'scope='+scope)).json()).rows;
    assert.deepEqual(list.map(r=>r.mine),[0,1]);
  }
  assert.deepEqual((await (await call('b',undefined,query)).json()).steps,win.steps);
});
