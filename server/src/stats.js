import express from 'express';
import { pool } from './db.js';
import { requireAuth } from './auth.js';

// GET /api/stats?playthroughs=3,7&game=2&tz=America/Denver
//
// Everything on the Stats page, for ONE save per game:
//   - the saves listed in ?playthroughs= (only the user's own; one per game), and
//   - for any game not listed, the user's most recently played save.
// game (optional) narrows every section to that one game.
// tz is the browser's time zone, so "per day" and streaks follow the user's days.
export const statsRouter = express.Router();
statsRouter.use(requireAuth);

// The chosen save for each game, as a reusable CTE.
// $1 = user id, $2 = int[] of picked save ids, $3 = game id or NULL for all games.
const SELECTED = `
  chosen AS (            -- saves the user picked (theirs only; if two for one game, the lower id)
    SELECT DISTINCT ON (game_id) id, game_id
    FROM playthroughs
    WHERE user_id = $1 AND id = ANY($2::int[])
    ORDER BY game_id, id
  ),
  latest AS (            -- most recently played save for every other game
    SELECT DISTINCT ON (game_id) id, game_id
    FROM playthroughs
    WHERE user_id = $1 AND game_id NOT IN (SELECT game_id FROM chosen)
    ORDER BY game_id, last_played_at DESC, id DESC
  ),
  sel AS (               -- one save per game, limited to ?game= if given
    SELECT * FROM (SELECT * FROM chosen UNION ALL SELECT * FROM latest) s
    WHERE $3::int IS NULL OR s.game_id = $3
  )`;

// Only allow time zone names like "America/Denver" or "UTC"; Postgres checks the rest.
const cleanTz = (tz) => (typeof tz === 'string' && /^[A-Za-z_]+(\/[A-Za-z0-9_+-]+)*$/.test(tz) ? tz : 'UTC');

statsRouter.get('/', async (req, res) => {
  const ids = String(req.query.playthroughs ?? '')
    .split(',')
    .filter((s) => /^\d+$/.test(s))
    .map(Number);
  const gameParam = req.query.game;
  if (gameParam !== undefined && gameParam !== '' && !/^\d+$/.test(gameParam)) {
    return res.status(400).json({ message: 'game must be a number' });
  }
  const game = gameParam ? Number(gameParam) : null;
  let tz = cleanTz(req.query.tz);
  const user = req.user.id;
  const params = [user, ids, game];

  try {
    if (game !== null) {
      const found = await pool.query('SELECT 1 FROM games WHERE id = $1', [game]);
      if (found.rows.length === 0) return res.status(404).json({ message: 'Game not found' });
    }
    // An unknown zone name would make Postgres throw, so check it once and fall back to UTC
    try {
      await pool.query('SELECT NOW() AT TIME ZONE $1', [tz]);
    } catch {
      tz = 'UTC';
    }

    // collected_at is stored in UTC (no zone); this turns it into the user's local date
    const localDay = `((ui.collected_at AT TIME ZONE 'UTC') AT TIME ZONE $4)::date`;

    const [games, saves, byType, locations, almostDone, days, recent, today] = await Promise.all([
      // Progress per game for the chosen save (games with no save count as 0 collected)
      pool.query(
        `WITH ${SELECTED}
         SELECT g.id, g.title, g.short_name, g.release_year, s.id AS playthrough_id,
                COUNT(i.item_no)::int AS total,
                COUNT(ui.item_no)::int AS collected
         FROM games g
         JOIN items i ON i.game_id = g.id
         LEFT JOIN sel s ON s.game_id = g.id
         LEFT JOIN user_items ui ON ui.playthrough_id = s.id AND ui.item_no = i.item_no
         WHERE $3::int IS NULL OR g.id = $3
         GROUP BY g.id, s.id
         ORDER BY g.release_year`,
        params
      ),
      // Every save the user has, for the pickers
      pool.query(
        `SELECT p.id, p.game_id, p.name, COUNT(ui.item_no)::int AS collected
         FROM playthroughs p
         LEFT JOIN user_items ui ON ui.playthrough_id = p.id
         WHERE p.user_id = $1
         GROUP BY p.id
         ORDER BY p.last_played_at DESC, p.id DESC`,
        [user]
      ),
      // Each item type, e.g. Heart Piece 58 / 149 (across all games, or just ?game=)
      pool.query(
        `WITH ${SELECTED}
         SELECT t.name AS type,
                COUNT(i.item_no)::int AS total,
                COUNT(ui.item_no)::int AS collected
         FROM items i
         JOIN item_types t ON t.id = i.type_id
         LEFT JOIN sel s ON s.game_id = i.game_id
         LEFT JOIN user_items ui ON ui.playthrough_id = s.id AND ui.item_no = i.item_no
         WHERE $3::int IS NULL OR i.game_id = $3
         GROUP BY t.id, t.name
         ORDER BY t.id`,
        params
      ),
      // How many locations are fully collected (a location with every item checked)
      pool.query(
        `WITH ${SELECTED},
         per_location AS (
           SELECT COUNT(i.item_no) AS total, COUNT(ui.item_no) AS collected
           FROM locations l
           JOIN items i ON i.game_id = l.game_id AND i.location_no = l.location_no
           LEFT JOIN sel s ON s.game_id = l.game_id
           LEFT JOIN user_items ui ON ui.playthrough_id = s.id AND ui.item_no = i.item_no
           WHERE $3::int IS NULL OR l.game_id = $3
           GROUP BY l.game_id, l.location_no
         )
         SELECT COUNT(*)::int AS total,
                COUNT(*) FILTER (WHERE collected = total)::int AS complete
         FROM per_location`,
        params
      ),
      // Locations you've started that have only 1 or 2 items left, with the missing names
      pool.query(
        `WITH ${SELECTED}
         SELECT g.id AS game_id, g.short_name, l.name AS location, s.id AS playthrough_id,
                COUNT(*)::int AS total,
                (COUNT(*) - COUNT(ui.item_no))::int AS remaining,
                array_agg(i.name ORDER BY i.sort_order) FILTER (WHERE ui.item_no IS NULL) AS missing
         FROM sel s
         JOIN games g     ON g.id = s.game_id
         JOIN items i     ON i.game_id = s.game_id
         JOIN locations l ON l.game_id = i.game_id AND l.location_no = i.location_no
         LEFT JOIN user_items ui ON ui.playthrough_id = s.id AND ui.item_no = i.item_no
         GROUP BY g.id, g.short_name, l.game_id, l.location_no, l.name, l.sort_order, s.id
         HAVING COUNT(ui.item_no) > 0                          -- you've started it
            AND COUNT(*) - COUNT(ui.item_no) BETWEEN 1 AND 2   -- and it's nearly finished
         ORDER BY remaining, COUNT(*) DESC, g.release_year, l.sort_order
         LIMIT 8`,
        params
      ),
      // Items checked per local day (all time, for the streak; the chart uses the last 30)
      pool.query(
        `WITH ${SELECTED}
         SELECT to_char(${localDay}, 'YYYY-MM-DD') AS day, COUNT(*)::int AS count
         FROM user_items ui
         JOIN sel s ON s.id = ui.playthrough_id
         GROUP BY ${localDay}
         ORDER BY ${localDay} DESC`,
        [...params, tz]
      ),
      // Your last 10 checkmarks
      pool.query(
        `WITH ${SELECTED}
         SELECT i.name, t.name AS type, g.short_name, p.name AS save,
                ui.collected_at AT TIME ZONE 'UTC' AS collected_at   -- tell the driver it's UTC
         FROM user_items ui
         JOIN sel s          ON s.id = ui.playthrough_id
         JOIN playthroughs p ON p.id = ui.playthrough_id
         JOIN items i        ON i.game_id = ui.game_id AND i.item_no = ui.item_no
         JOIN item_types t   ON t.id = i.type_id
         JOIN games g        ON g.id = ui.game_id
         ORDER BY ui.collected_at DESC
         LIMIT 10`,
        params
      ),
      pool.query(`SELECT to_char((NOW() AT TIME ZONE $1)::date, 'YYYY-MM-DD') AS today`, [tz]),
    ]);

    // The last 30 local days, oldest first, including days with nothing checked
    const counts = new Map(days.rows.map((d) => [d.day, d.count]));
    const todayStr = today.rows[0].today;
    const dayStr = (offset) => {
      const d = new Date(`${todayStr}T00:00:00Z`);
      d.setUTCDate(d.getUTCDate() - offset);
      return d.toISOString().slice(0, 10);
    };
    const last30 = Array.from({ length: 30 }, (_, i) => {
      const day = dayStr(29 - i);
      return { day, count: counts.get(day) ?? 0 };
    });

    // Streak: days in a row with at least one checkmark, ending today (or yesterday,
    // so the streak doesn't look broken before you've played today)
    let streak = 0;
    let offset = counts.has(dayStr(0)) ? 0 : 1;
    while (counts.has(dayStr(offset))) { streak++; offset++; }

    const gameRows = games.rows;
    const gameIds = new Set(gameRows.map((g) => g.id));
    res.json({
      game,
      timeZone: tz,
      overview: {
        collected: gameRows.reduce((n, g) => n + g.collected, 0),
        total: gameRows.reduce((n, g) => n + g.total, 0),
        gamesComplete: gameRows.filter((g) => g.collected === g.total).length,
        locationsComplete: locations.rows[0].complete,
        locationsTotal: locations.rows[0].total,
        saves: saves.rows.filter((p) => gameIds.has(p.game_id)).length,
        thisWeek: last30.slice(-7).reduce((n, d) => n + d.count, 0),
      },
      games: gameRows.map((g) => ({
        ...g,
        saves: saves.rows.filter((p) => p.game_id === g.id).map(({ id, name, collected }) => ({ id, name, collected })),
      })),
      byType: byType.rows,
      almostDone: almostDone.rows,
      activity: { days: last30, streak },
      recent: recent.rows,
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Could not load stats' });
  }
});
