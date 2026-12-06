import express from 'express';
import { pool } from './db.js';
import { requireAuth } from './auth.js';
import { toInt, cleanName, findPlaythrough } from './playthroughs.js';

export const gamesRouter = express.Router();

// Every games route needs a logged-in user, because progress is per user.
gamesRouter.use(requireAuth);

// GET /api/games — every game (oldest first) with the progress of MY most
// recently played save for that game, plus how many saves I have.
gamesRouter.get('/', async (req, res) => {
  try {
    const result = await pool.query(
      `WITH latest AS (           -- my most recently played save per game
         SELECT DISTINCT ON (game_id) id, game_id, name
         FROM playthroughs
         WHERE user_id = $1
         ORDER BY game_id, last_played_at DESC, id DESC
       )
       SELECT g.id, g.title, g.short_name, g.release_year, g.console, g.cover_image_url,
              (SELECT COUNT(*) FROM items i WHERE i.game_id = g.id)::int                 AS total,
              (SELECT COUNT(*) FROM user_items ui WHERE ui.playthrough_id = latest.id)::int AS collected,
              latest.name AS playthrough_name,
              (SELECT COUNT(*) FROM playthroughs p WHERE p.user_id = $1 AND p.game_id = g.id)::int AS saves
       FROM games g
       LEFT JOIN latest ON latest.game_id = g.id
       ORDER BY g.release_year`,
      [req.user.id]
    );
    res.json(result.rows);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Could not load games' });
  }
});

// GET /api/games/:gameId/playthroughs — my saves for this game, most recent
// first, each with its collected count. Creates a "Main" save the first time.
gamesRouter.get('/:gameId/playthroughs', async (req, res) => {
  const gameId = toInt(req.params.gameId);
  if (gameId === null) return res.status(400).json({ message: 'gameId must be a number' });

  try {
    const game = await pool.query('SELECT id FROM games WHERE id = $1', [gameId]);
    if (game.rows.length === 0) return res.status(404).json({ message: 'Game not found' });

    // ON CONFLICT DO NOTHING: two tabs opening the game at once can't create two "Main" saves
    await pool.query(
      `INSERT INTO playthroughs (user_id, game_id, name)
       SELECT $1, $2, 'Main'
       WHERE NOT EXISTS (SELECT 1 FROM playthroughs WHERE user_id = $1 AND game_id = $2)
       ON CONFLICT DO NOTHING`,
      [req.user.id, gameId]
    );
    const result = await pool.query(
      `SELECT p.id, p.name, p.created_at, p.last_played_at, COUNT(ui.item_no)::int AS collected
       FROM playthroughs p
       LEFT JOIN user_items ui ON ui.playthrough_id = p.id
       WHERE p.user_id = $1 AND p.game_id = $2
       GROUP BY p.id
       ORDER BY p.last_played_at DESC, p.id DESC`,
      [req.user.id, gameId]
    );
    res.json(result.rows);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Could not load saves' });
  }
});

// POST /api/games/:gameId/playthroughs  { name } — start a new save
gamesRouter.post('/:gameId/playthroughs', async (req, res) => {
  const gameId = toInt(req.params.gameId);
  const name = cleanName(req.body.name);
  if (gameId === null) return res.status(400).json({ message: 'gameId must be a number' });
  if (!name) return res.status(400).json({ message: 'Give the save a name (up to 40 characters)' });

  try {
    const result = await pool.query(
      `INSERT INTO playthroughs (user_id, game_id, name) VALUES ($1, $2, $3)
       RETURNING id, name, created_at, last_played_at, 0 AS collected`,
      [req.user.id, gameId, name]
    );
    res.status(201).json(result.rows[0]);
  } catch (err) {
    if (err.code === '23505') return res.status(409).json({ message: `You already have a save called "${name}"` });
    if (err.code === '23503') return res.status(404).json({ message: 'Game not found' });
    console.error(err);
    res.status(500).json({ message: 'Could not create the save' });
  }
});

// GET /api/games/:gameId/items?playthrough=ID — one game's checklist, grouped
// by location in playthrough order, with collected = true/false for that save.
gamesRouter.get('/:gameId/items', async (req, res) => {
  const gameId = toInt(req.params.gameId);
  const playthroughId = toInt(req.query.playthrough ?? '');
  if (gameId === null) return res.status(400).json({ message: 'gameId must be a number' });
  if (playthroughId === null) return res.status(400).json({ message: 'Choose a save (?playthrough=ID)' });

  try {
    // $1 / $2 are placeholders: pg sends the values separately from the SQL,
    // so a malicious URL can't inject SQL.
    const gameResult = await pool.query(
      'SELECT id, title, short_name, release_year, console FROM games WHERE id = $1',
      [gameId]
    );
    if (gameResult.rows.length === 0) return res.status(404).json({ message: 'Game not found' });

    // The save must be mine AND for this game
    const playthrough = await findPlaythrough(playthroughId, req.user.id);
    if (!playthrough || playthrough.game_id !== gameId) return res.status(404).json({ message: 'Save not found' });

    // LEFT JOIN user_items: items not collected in this save have no matching
    // row, so ui.item_no is NULL → collected = false.
    const itemsResult = await pool.query(
      `SELECT l.location_no, l.name AS location_name,
              i.item_no, i.name, i.hint, t.name AS type,
              (ui.item_no IS NOT NULL) AS collected
       FROM items i
       JOIN locations  l ON l.game_id = i.game_id AND l.location_no = i.location_no
       JOIN item_types t ON t.id = i.type_id
       LEFT JOIN user_items ui
              ON ui.game_id = i.game_id AND ui.item_no = i.item_no AND ui.playthrough_id = $2
       WHERE i.game_id = $1
       ORDER BY l.sort_order, l.location_no, i.sort_order`,
      [gameId, playthroughId]
    );

    // Opening a save makes it the one the game list shows
    await pool.query('UPDATE playthroughs SET last_played_at = NOW() WHERE id = $1', [playthroughId]);

    // One flat row per item → group into [{ locationNo, name, items: [...] }]
    const locations = [];
    for (const row of itemsResult.rows) {
      let location = locations[locations.length - 1];
      if (!location || location.locationNo !== row.location_no) {
        location = { locationNo: row.location_no, name: row.location_name, items: [] };
        locations.push(location);
      }
      location.items.push({
        itemNo: row.item_no,
        name: row.name,
        type: row.type,
        hint: row.hint,
        collected: row.collected,
      });
    }

    res.json({ game: gameResult.rows[0], playthrough: { id: playthrough.id, name: playthrough.name }, locations });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Could not load items' });
  }
});
