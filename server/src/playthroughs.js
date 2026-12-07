import express from 'express';
import { pool } from './db.js';
import { requireAuth } from './auth.js';

// Routes for one save ("playthrough"): rename, delete, and check/uncheck items.
// Listing and creating saves live under /api/games/:gameId/playthroughs.
export const playthroughsRouter = express.Router();
playthroughsRouter.use(requireAuth);

// Turns a URL parameter into a whole number, or null if it isn't one.
export const toInt = (value) => (/^\d+$/.test(value) ? Number(value) : null);

// Trims a save name; returns null if it's empty or longer than 40 characters.
export const cleanName = (value) => {
  const name = typeof value === 'string' ? value.trim() : '';
  return name && name.length <= 40 ? name : null;
};

// Returns the save if it belongs to this user, otherwise null. Every route
// checks this, so nobody can read or change someone else's save by its id.
export async function findPlaythrough(playthroughId, userId) {
  const result = await pool.query(
    'SELECT id, user_id, game_id, name FROM playthroughs WHERE id = $1 AND user_id = $2',
    [playthroughId, userId]
  );
  return result.rows[0] ?? null;
}

// PATCH /api/playthroughs/:id  { name } — rename a save
playthroughsRouter.patch('/:id', async (req, res) => {
  const id = toInt(req.params.id);
  const name = cleanName(req.body.name);
  if (id === null) return res.status(400).json({ message: 'Invalid save' });
  if (!name) return res.status(400).json({ message: 'Give the save a name (up to 40 characters)' });

  try {
    const result = await pool.query(
      'UPDATE playthroughs SET name = $1 WHERE id = $2 AND user_id = $3 RETURNING id, name',
      [name, id, req.user.id]
    );
    if (result.rows.length === 0) return res.status(404).json({ message: 'Save not found' });
    res.json(result.rows[0]);
  } catch (err) {
    if (err.code === '23505') return res.status(409).json({ message: `You already have a save called "${name}"` });
    console.error(err);
    res.status(500).json({ message: 'Could not rename the save' });
  }
});

// DELETE /api/playthroughs/:id — delete a save and its checklist (ON DELETE CASCADE)
playthroughsRouter.delete('/:id', async (req, res) => {
  const id = toInt(req.params.id);
  if (id === null) return res.status(400).json({ message: 'Invalid save' });

  try {
    const result = await pool.query('DELETE FROM playthroughs WHERE id = $1 AND user_id = $2', [id, req.user.id]);
    if (result.rowCount === 0) return res.status(404).json({ message: 'Save not found' });
    res.json({ id, deleted: true });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Could not delete the save' });
  }
});

// POST /api/playthroughs/:id/items/:itemNo/collect — check the box
// DELETE /api/playthroughs/:id/items/:itemNo/collect — uncheck it
async function setCollected(req, res, collected) {
  const id = toInt(req.params.id);
  const itemNo = toInt(req.params.itemNo);
  if (id === null || itemNo === null) return res.status(400).json({ message: 'Invalid item' });

  try {
    const playthrough = await findPlaythrough(id, req.user.id);
    if (!playthrough) return res.status(404).json({ message: 'Save not found' });

    if (collected) {
      // ON CONFLICT DO NOTHING: checking an already-collected item is harmless (double clicks)
      await pool.query(
        `INSERT INTO user_items (playthrough_id, game_id, item_no) VALUES ($1, $2, $3)
         ON CONFLICT DO NOTHING`,
        [id, playthrough.game_id, itemNo]
      );
    } else {
      // DELETE is already safe to repeat
      await pool.query('DELETE FROM user_items WHERE playthrough_id = $1 AND item_no = $2', [id, itemNo]);
    }
    await pool.query('UPDATE playthroughs SET last_played_at = NOW() WHERE id = $1', [id]);
    res.json({ playthroughId: id, itemNo, collected });
  } catch (err) {
    if (err.code === '23503') return res.status(404).json({ message: 'Item not found' }); // foreign key
    console.error(err);
    res.status(500).json({ message: 'Could not save' });
  }
}
playthroughsRouter.post('/:id/items/:itemNo/collect', (req, res) => setCollected(req, res, true));
playthroughsRouter.delete('/:id/items/:itemNo/collect', (req, res) => setCollected(req, res, false));

// PUT /api/playthroughs/:id/items  { itemNos: [1, 2, 3], collected: true }
// Check (or uncheck) several items at once, e.g. a whole location. Each change is one
// SQL statement, so it all happens or none of it does. Returns only the item numbers
// that actually changed, which is exactly what "Undo" needs to put back.
playthroughsRouter.put('/:id/items', async (req, res) => {
  const id = toInt(req.params.id);
  const { itemNos, collected } = req.body ?? {};
  if (id === null) return res.status(400).json({ message: 'Invalid save' });
  if (typeof collected !== 'boolean') return res.status(400).json({ message: 'collected must be true or false' });
  if (!Array.isArray(itemNos) || itemNos.length === 0 || itemNos.length > 500 || !itemNos.every((n) => Number.isInteger(n) && n > 0)) {
    return res.status(400).json({ message: 'itemNos must be a list of 1 to 500 item numbers' });
  }

  try {
    const playthrough = await findPlaythrough(id, req.user.id);
    if (!playthrough) return res.status(404).json({ message: 'Save not found' });

    // Every number must be a real item in THIS save's game
    const known = await pool.query(
      'SELECT COUNT(*)::int AS n FROM items WHERE game_id = $1 AND item_no = ANY($2::int[])',
      [playthrough.game_id, itemNos]
    );
    if (known.rows[0].n !== new Set(itemNos).size) return res.status(404).json({ message: 'Item not found' });

    const result = collected
      ? await pool.query(
          // insert only the ones not already collected; RETURNING lists what was added
          `INSERT INTO user_items (playthrough_id, game_id, item_no)
           SELECT $1, $2, item_no FROM unnest($3::int[]) AS item_no
           ON CONFLICT DO NOTHING
           RETURNING item_no`,
          [id, playthrough.game_id, itemNos]
        )
      : await pool.query(
          'DELETE FROM user_items WHERE playthrough_id = $1 AND item_no = ANY($2::int[]) RETURNING item_no',
          [id, itemNos]
        );
    await pool.query('UPDATE playthroughs SET last_played_at = NOW() WHERE id = $1', [id]);
    res.json({ playthroughId: id, collected, changed: result.rows.map((r) => r.item_no).sort((a, b) => a - b) });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Could not save' });
  }
});
