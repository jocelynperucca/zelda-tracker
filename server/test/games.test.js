import { describe, it, before } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { useServer, call, newUser, reseed } from './helpers.js';
import { readGameCsv } from '../../db/csv.js';

useServer();

// What the CSVs say, so the tests stay right when the game data changes
// rows as [location, type, name, hint, verified] (hints may contain quoted commas)
const csv = (file) => readGameCsv(readFileSync(`db/data/${file}`, 'utf8')).map((r) => [r.location, r.type, r.name, r.hint, r.verified]);
const DATA = { 'Ocarina of Time': csv('oot.csv'), "Majora's Mask": csv('mm.csv'), 'The Wind Waker': csv('tww.csv'), 'Twilight Princess': csv('tp.csv'), 'Skyward Sword': csv('ss.csv'), 'Breath of the Wild': csv('botw.csv') };

let token;
before(async () => { ({ token } = await newUser('games_user')); });

describe('GET /api/games', () => {
  it('needs a login', async () => {
    assert.equal((await call('GET', '/games')).status, 401);
  });
  it('lists every game oldest first, with item totals matching the CSVs', async () => {
    const r = await call('GET', '/games', { token });
    assert.equal(r.status, 200);
    assert.deepEqual(r.body.map((g) => g.title), ['Ocarina of Time', "Majora's Mask", 'The Wind Waker', 'Twilight Princess', 'Skyward Sword', 'Breath of the Wild']);
    for (const g of r.body) {
      assert.equal(g.total, DATA[g.title].length, `${g.title} total`);
      assert.equal(g.collected, 0);
    }
  });
});

describe('GET /api/games/:gameId/items', () => {
  let games, save;
  before(async () => {
    games = (await call('GET', '/games', { token })).body;
    const oot = games.find((g) => g.short_name === 'OoT');
    save = (await call('GET', `/games/${oot.id}/playthroughs`, { token })).body[0];
  });

  it('returns locations and items in playthrough order (the CSV order)', async () => {
    const oot = games.find((g) => g.short_name === 'OoT');
    const r = await call('GET', `/games/${oot.id}/items?playthrough=${save.id}`, { token });
    assert.equal(r.status, 200);
    const names = r.body.locations.flatMap((l) => l.items.map((i) => i.name));
    assert.deepEqual(names, DATA['Ocarina of Time'].map((row) => row[2]));
    const locationOrder = [...new Set(DATA['Ocarina of Time'].map((row) => row[0]))];
    assert.deepEqual(r.body.locations.map((l) => l.name), locationOrder);
    assert.ok(r.body.locations.flatMap((l) => l.items).every((i) => i.collected === false));
  });
  it('rejects a bad or unknown game id', async () => {
    assert.equal((await call('GET', `/games/abc/items?playthrough=${save.id}`, { token })).status, 400);
    assert.equal((await call('GET', `/games/999/items?playthrough=${save.id}`, { token })).status, 404);
  });
});

describe('re-seeding the game data', () => {
  it('keeps everyone\'s checkmarks (matched by item name)', async () => {
    const tp = (await call('GET', '/games', { token })).body.find((g) => g.short_name === 'TP');
    const save = (await call('GET', `/games/${tp.id}/playthroughs`, { token })).body[0];
    for (const itemNo of [1, 2, 50]) await call('POST', `/playthroughs/${save.id}/items/${itemNo}/collect`, { token });
    const checked = async () =>
      (await call('GET', `/games/${tp.id}/items?playthrough=${save.id}`, { token })).body.locations
        .flatMap((l) => l.items).filter((i) => i.collected).map((i) => i.name).sort();
    const before = await checked();
    assert.equal(before.length, 3);

    reseed();

    assert.deepEqual(await checked(), before);
  });
});
