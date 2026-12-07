import { describe, it, before } from 'node:test';
import assert from 'node:assert/strict';
import { useServer, call, newUser, pool } from './helpers.js';

useServer();

let alice, bob, tpId, ootId, main;
const collectedIn = async (gameId, saveId, token = alice) =>
  (await call('GET', `/games/${gameId}/items?playthrough=${saveId}`, { token })).body.locations
    .flatMap((l) => l.items).filter((i) => i.collected).map((i) => i.itemNo);

before(async () => {
  alice = (await newUser('pt_alice')).token;
  bob = (await newUser('pt_bob')).token;
  const games = (await call('GET', '/games', { token: alice })).body;
  tpId = games.find((g) => g.short_name === 'TP').id;
  ootId = games.find((g) => g.short_name === 'OoT').id;
});

describe('saves (playthroughs)', () => {
  it('opening a game the first time creates one "Main" save, and only one', async () => {
    const first = await call('GET', `/games/${tpId}/playthroughs`, { token: alice });
    assert.equal(first.status, 200);
    assert.deepEqual(first.body.map((p) => p.name), ['Main']);
    main = first.body[0].id;
    const second = await call('GET', `/games/${tpId}/playthroughs`, { token: alice });
    assert.equal(second.body.length, 1);
  });

  it('creates a save with a trimmed name; refuses empty or duplicate names', async () => {
    const r = await call('POST', `/games/${tpId}/playthroughs`, { token: alice, body: { name: '  Randomizer  ' } });
    assert.equal(r.status, 201);
    assert.equal(r.body.name, 'Randomizer');
    assert.equal((await call('POST', `/games/${tpId}/playthroughs`, { token: alice, body: { name: '' } })).status, 400);
    assert.equal((await call('POST', `/games/${tpId}/playthroughs`, { token: alice, body: { name: 'Randomizer' } })).status, 409);
  });

  it('keeps a separate checklist for each save', async () => {
    const rando = (await call('GET', `/games/${tpId}/playthroughs`, { token: alice })).body.find((p) => p.name === 'Randomizer').id;
    await call('POST', `/playthroughs/${main}/items/1/collect`, { token: alice });
    await call('POST', `/playthroughs/${main}/items/2/collect`, { token: alice });
    await call('POST', `/playthroughs/${rando}/items/5/collect`, { token: alice });
    assert.deepEqual(await collectedIn(tpId, main), [1, 2]);
    assert.deepEqual(await collectedIn(tpId, rando), [5]);
  });

  it('checking an item twice is harmless (ON CONFLICT DO NOTHING)', async () => {
    const r = await call('POST', `/playthroughs/${main}/items/1/collect`, { token: alice });
    assert.equal(r.status, 200);
    assert.deepEqual(await collectedIn(tpId, main), [1, 2]);
  });

  it('unchecking removes the item, and is also safe to repeat', async () => {
    await call('DELETE', `/playthroughs/${main}/items/2/collect`, { token: alice });
    const again = await call('DELETE', `/playthroughs/${main}/items/2/collect`, { token: alice });
    assert.equal(again.status, 200);
    assert.deepEqual(await collectedIn(tpId, main), [1]);
  });

  it('the game list shows the most recently played save', async () => {
    const rando = (await call('GET', `/games/${tpId}/playthroughs`, { token: alice })).body.find((p) => p.name === 'Randomizer').id;
    await call('GET', `/games/${tpId}/items?playthrough=${rando}`, { token: alice }); // open it
    const tp = (await call('GET', '/games', { token: alice })).body.find((g) => g.id === tpId);
    assert.equal(tp.playthrough_name, 'Randomizer');
    assert.equal(tp.collected, 1);
    assert.equal(tp.saves, 2);
  });

  it('renames a save, but not to a name already used', async () => {
    const rando = (await call('GET', `/games/${tpId}/playthroughs`, { token: alice })).body.find((p) => p.name === 'Randomizer').id;
    assert.equal((await call('PATCH', `/playthroughs/${rando}`, { token: alice, body: { name: 'Rando run' } })).body.name, 'Rando run');
    assert.equal((await call('PATCH', `/playthroughs/${rando}`, { token: alice, body: { name: 'Main' } })).status, 409);
  });

  it('deleting a save deletes its checklist too (ON DELETE CASCADE)', async () => {
    const rando = (await call('GET', `/games/${tpId}/playthroughs`, { token: alice })).body.find((p) => p.name === 'Rando run').id;
    assert.equal((await call('DELETE', `/playthroughs/${rando}`, { token: alice })).status, 200);
    const { rows } = await pool.query('SELECT COUNT(*)::int AS n FROM user_items WHERE playthrough_id = $1', [rando]);
    assert.equal(rows[0].n, 0);
    assert.deepEqual((await call('GET', `/games/${tpId}/playthroughs`, { token: alice })).body.map((p) => p.name), ['Main']);
  });

  it('rejects bad requests', async () => {
    assert.equal((await call('GET', `/games/${tpId}/items`, { token: alice })).status, 400, 'no ?playthrough');
    assert.equal((await call('POST', `/playthroughs/${main}/items/9999/collect`, { token: alice })).status, 404, 'unknown item');
    assert.equal((await call('GET', `/games/${ootId}/items?playthrough=${main}`, { token: alice })).status, 404, 'TP save on the OoT checklist');
  });
});

describe('checking several items at once (PUT /playthroughs/:id/items)', () => {
  it('checks a list of items and returns only the ones that changed', async () => {
    // item 1 is already collected in main
    const r = await call('PUT', `/playthroughs/${main}/items`, { token: alice, body: { itemNos: [1, 10, 11, 12], collected: true } });
    assert.equal(r.status, 200);
    assert.deepEqual(r.body.changed, [10, 11, 12]);
    assert.deepEqual(await collectedIn(tpId, main), [1, 10, 11, 12]);
  });

  it('undo: unchecking exactly the changed items restores the earlier state', async () => {
    const r = await call('PUT', `/playthroughs/${main}/items`, { token: alice, body: { itemNos: [10, 11, 12], collected: false } });
    assert.deepEqual(r.body.changed, [10, 11, 12]);
    assert.deepEqual(await collectedIn(tpId, main), [1]);
  });

  it('changes nothing if any item number is not in this game', async () => {
    const r = await call('PUT', `/playthroughs/${main}/items`, { token: alice, body: { itemNos: [10, 9999], collected: true } });
    assert.equal(r.status, 404);
    assert.deepEqual(await collectedIn(tpId, main), [1], 'item 10 was not checked either');
  });

  it('rejects bad input and other people', async () => {
    assert.equal((await call('PUT', `/playthroughs/${main}/items`, { token: alice, body: { itemNos: [], collected: true } })).status, 400);
    assert.equal((await call('PUT', `/playthroughs/${main}/items`, { token: alice, body: { itemNos: [2], collected: 'yes' } })).status, 400);
    assert.equal((await call('PUT', `/playthroughs/${main}/items`, { token: bob, body: { itemNos: [2], collected: true } })).status, 404);
  });
});

describe("other people's saves", () => {
  it("can't be read, changed, renamed or deleted (404, as if they don't exist)", async () => {
    assert.equal((await call('GET', `/games/${tpId}/items?playthrough=${main}`, { token: bob })).status, 404);
    assert.equal((await call('POST', `/playthroughs/${main}/items/3/collect`, { token: bob })).status, 404);
    assert.equal((await call('PATCH', `/playthroughs/${main}`, { token: bob, body: { name: 'mine now' } })).status, 404);
    assert.equal((await call('DELETE', `/playthroughs/${main}`, { token: bob })).status, 404);
    assert.deepEqual(await collectedIn(tpId, main), [1], "Alice's save is unchanged");
  });
});

describe('database rules', () => {
  it('an item from one game cannot be collected in a save of another game (composite FK)', async () => {
    // Bypass the API and try it straight in SQL: main is a TP save, game 1 is OoT
    await assert.rejects(
      pool.query('INSERT INTO user_items (playthrough_id, game_id, item_no) VALUES ($1, $2, 200)', [main, ootId]),
      (err) => err.code === '23503' && /playthrough_id_game_id/.test(err.constraint)
    );
  });

  it('deleting a user deletes their saves and checkmarks (ON DELETE CASCADE)', async () => {
    const { token, user } = await newUser('pt_temp');
    const save = (await call('GET', `/games/${tpId}/playthroughs`, { token })).body[0].id;
    await call('POST', `/playthroughs/${save}/items/1/collect`, { token });
    await pool.query('DELETE FROM users WHERE id = $1', [user.id]);
    const { rows } = await pool.query(
      `SELECT (SELECT COUNT(*) FROM playthroughs WHERE user_id = $1)::int AS saves,
              (SELECT COUNT(*) FROM user_items WHERE playthrough_id = $2)::int AS items`,
      [user.id, save]
    );
    assert.deepEqual(rows[0], { saves: 0, items: 0 });
  });
});
