import { app } from './app.js';

if (!process.env.JWT_SECRET) {
  console.error('JWT_SECRET is missing from server/.env (see server/.env.example)');
  process.exit(1);
}

const PORT = process.env.PORT || 3001;

app.listen(PORT, () => {
  console.log(`API running at http://localhost:${PORT}`);
});
