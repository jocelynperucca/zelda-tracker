import express from 'express';
import { pool } from './db.js';
import { authRouter } from './auth.js';
import { gamesRouter } from './games.js';
import { playthroughsRouter } from './playthroughs.js';
import { statsRouter } from './stats.js';

// The Express app, without starting it. index.js starts it on PORT;
// the tests in server/test/ start it on a free port of their own.
export const app = express();

app.use(express.json());

// Health check: proves the server is running AND can talk to the database.
app.get('/api/health', async (req, res) => {
  try {
    const result = await pool.query('SELECT NOW() AS time');
    res.json({ status: 'ok', databaseTime: result.rows[0].time });
  } catch (err) {
    console.error(err);
    res.status(500).json({ status: 'error', message: 'Database connection failed' });
  }
});

app.use('/api/auth', authRouter);                 // register, login, me, change password, sign out others
app.use('/api/games', gamesRouter);               // games, saves per game, checklist
app.use('/api/playthroughs', playthroughsRouter); // rename/delete a save, collect/uncollect
app.use('/api/stats', statsRouter);               // everything on the Stats page
