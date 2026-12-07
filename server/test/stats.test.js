import { describe, it, before } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { useServer, call, newUser, pool } from './helpers.js';

useServer();

const csvRows = (file) => readFileSync(`db/data/${file}`, 'utf8').trim().split(/\r?\n/).length - 1;
const ALL_ITEMS = csvRows('oot.csv') + csvRows('mm.csv') + csvRows('tww.csv') + csvRows('tp.csv') + csvRows('ss.csv') + csvRows('botw.csv');

let token, tp, main, rando;
before(async () => {
  ({ token } = await newUser('stats_user'));
  tp = (await call('GET', '/games', { token })).body.find((g) => g.short_name === 'TP').id;
  main = (await call('GET', `/games/${tp}/playthroughs`, { token })).body[0].id;
  rando = (await call('POST', `/games/${tp}/playthroughs`, { token, body: { name: 'Randomizer' } })).body.id;
});

describe('GET /api/stats', () => {
  it('needs a login', async () => {
    assert.equal((await call('GET', '/stats')).status, 401);
  });

  it('starts at zero, with totals for every game and 30 empty days', async () => {
    const { status, body } = await call('GET', '/stats', { token });
    assert.equal(status, 200);
    assert.equal(body.overview.collected, 0);
    assert.equal(body.overview.total, ALL_ITEMS);
    assert.equal(body.byType.reduce((n, t) => n + t.total, 0), ALL_ITEMS);
    assert.equal(body.activity.days.length, 30);
    assert.equal(body.activity.streak, 0);
    assert.deepEqual(body.almostDone, []);
    assert.deepEqual(body.recent, []);
  });

  it('uses the save you pick for each game, and the latest save otherwise', async () => {
    for (const n of [1, 2, 3]) await call('POST', `/playthroughs/${main}/items/${n}/collect`, { token });
    await call('POST', `/playthroughs/${rando}/items/10/collect`, { token }); // played last, so it's the default
    const tpCount = (body) => body.games.find((g) => g.id === tp).collected;

    const latest = (await call('GET', '/stats', { token })).body;
    assert.equal(tpCount(latest), 1, 'defaults to the most recently played save');

    const picked = (await call('GET', `/stats?playthroughs=${main}`, { token })).body;
    assert.equal(tpCount(picked), 3, 'uses the picked save');
    assert.equal(picked.overview.collected, 3);
    assert.equal(picked.games.find((g) => g.id === tp).saves.length, 2, 'lists both saves for the picker');
  });

  it("ignores someone else's save id", async () => {
    const other = await newUser('stats_other');
    const theirs = (await call('GET', `/games/${tp}/playthroughs`, { token: other.token })).body[0].id;
    const { body } = await call('GET', `/stats?playthroughs=${theirs}`, { token });
    assert.equal(body.games.find((g) => g.id === tp).playthrough_id, rando, 'falls back to my own latest save');
  });

  it('counts by type across games', async () => {
    const { body } = await call('GET', `/stats?playthroughs=${main}`, { token });
    assert.equal(body.byType.reduce((n, t) => n + t.collected, 0), 3);
  });

  it('lists locations with only 1 or 2 items left, naming what is missing', async () => {
    // Ordon Village in TP: check all but one of its items in the Main save
    const { rows } = await pool.query(
      `SELECT i.item_no, i.name FROM items i JOIN locations l ON l.game_id = i.game_id AND l.location_no = i.location_no
       WHERE i.game_id = $1 AND l.name = 'Ordon Village' ORDER BY i.sort_order`,
      [tp]
    );
    const last = rows.at(-1);
    for (const r of rows.slice(0, -1)) await call('POST', `/playthroughs/${main}/items/${r.item_no}/collect`, { token });
    const { body } = await call('GET', `/stats?playthroughs=${main}`, { token });
    const ordon = body.almostDone.find((a) => a.location === 'Ordon Village');
    assert.ok(ordon, 'Ordon Village is listed');
    assert.equal(ordon.remaining, 1);
    assert.deepEqual(ordon.missing, [last.name]);
    assert.equal(ordon.playthrough_id, main);
  });

  it("counts today's checkmarks in the activity chart and the streak", async () => {
    const { body } = await call('GET', `/stats?playthroughs=${main}&tz=America/Denver`, { token });
    assert.equal(body.timeZone, 'America/Denver');
    const today = body.activity.days.at(-1);
    assert.equal(today.count, body.overview.collected, 'everything was checked today');
    assert.equal(body.activity.streak, 1);
    assert.equal(body.overview.thisWeek, body.overview.collected);
  });

  it('lists the most recent checkmarks first', async () => {
    const { body } = await call('GET', `/stats?playthroughs=${main}`, { token });
    assert.ok(body.recent.length > 0 && body.recent.length <= 10);
    const times = body.recent.map((r) => new Date(r.collected_at).getTime());
    assert.deepEqual(times, [...times].sort((a, b) => b - a));
  });

  it('?game= narrows every section to one game', async () => {
    const { body } = await call('GET', `/stats?playthroughs=${main}&game=${tp}`, { token });
    assert.equal(body.game, tp);
    assert.deepEqual(body.games.map((g) => g.id), [tp]);
    assert.equal(body.overview.total, csvRows('tp.csv'));
    assert.equal(body.byType.reduce((n, t) => n + t.total, 0), csvRows('tp.csv'), 'only TP item types');
    assert.ok(body.recent.every((r) => r.short_name === 'TP'));
    assert.ok(body.almostDone.every((a) => a.game_id === tp));
    const { rows } = await pool.query('SELECT COUNT(*)::int AS n FROM locations WHERE game_id = $1', [tp]);
    assert.equal(body.overview.locationsTotal, rows[0].n);
  });

  it('rejects a bad or unknown ?game=', async () => {
    assert.equal((await call('GET', '/stats?game=abc', { token })).status, 400);
    assert.equal((await call('GET', '/stats?game=999', { token })).status, 404);
  });

  it('falls back to UTC for an unknown time zone', async () => {
    const r = await call('GET', '/stats?tz=Not/AZone', { token });
    assert.equal(r.status, 200);
    assert.equal(r.body.timeZone, 'UTC');
  });
});
