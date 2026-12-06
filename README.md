# Zelda Item Tracker

A web app for tracking collectibles in *The Legend of Zelda* games. Log in, pick a game, and check off items as you find them. Your progress is saved in PostgreSQL and is waiting for you the next time you open that game.

| Game | Items | Locations | What's tracked |
|------|------:|----------:|----------------|
| Ocarina of Time (N64, 1998) | 212 | 33 | Heart Pieces and Containers, Bottles, Songs, Quest Items, Equipment, Upgrades, Inventory Items, 100 Gold Skulltulas |
| Twilight Princess (GameCube/Wii, 2006) | 188 | 29 | Heart Pieces and Containers, Bottles, Hidden Skills, Quest Items, Equipment, Upgrades, Inventory Items, 60 Poe Souls, 24 Golden Bugs |

## Features

- **Accounts:** register and log in. Each user's progress is separate.
- **Game list:** shows a progress ring for each game.
- **Checklist:** items are grouped by location in playthrough order. Each item has a hint for where to find it.
- **Progress panel:** shows a counter for each item type (e.g. Heart Piece 12 / 45) plus an overall count.
- **Search, Type filter and Hide collected:** find an item by name, hint or place, or show only one type.
- **Show next item:** shows one card at a time with the next item you haven't collected in playthrough order. You can mark it with Got it, Undo or Skip for now.
- **Works on phones.** The layout switches to one column on narrow screens.

## Tech stack

| Layer | Choice |
|-------|--------|
| Frontend | React 19 + Vite |
| Backend | Node.js + Express |
| Database | PostgreSQL 17 in Docker |
| Auth | bcrypt password hashes + JWT tokens |

## Running it locally

**You need:** [Node.js](https://nodejs.org/) 20.6 or newer and [Docker Desktop](https://www.docker.com/products/docker-desktop/) (running).

```bash
git clone https://github.com/jocelynperucca/zelda-tracker.git
cd zelda-tracker

npm run install:all                  # install root, server and client packages
cp server/.env.example server/.env   # then set JWT_SECRET to a long random string (see the comment in the file)

npm run db                           # start PostgreSQL in Docker (port 5433)
npm run db:schema                    # create the tables
npm run db:seed                      # load both games from db/data/*.csv
npm run dev                          # start the API (port 3001) and the React app (port 5173)
```

Open **http://localhost:5173**, create an account, and pick a game.

Next time you only need `npm run db` (if Docker isn't already running the database) and `npm run dev`.

> **Warning:** `db:schema` drops and recreates every table, and `db:seed` clears all saved progress (`user_items`). Only run them again when you want a fresh start or after changing the game data.

### Trying it on your phone

1. Connect your phone to the **same Wi-Fi** as your computer.
2. Run `npm run dev:phone` instead of `npm run dev`. Vite prints a **Network** address such as `http://192.168.1.20:5173`.
3. Open that address in your phone's browser. If Windows asks whether to let Node.js through the firewall, allow it on **private networks**.

The phone only talks to the React dev server. Vite passes `/api` requests on to the API on your computer, so nothing else needs to be opened up. Some school and public Wi-Fi networks block devices from reaching each other. If the page won't load, try a home network, or use your browser's device toolbar (F12, then the phone icon).

## Scripts

| Command | What it does |
|---------|--------------|
| `npm run install:all` | Install packages for the root, `server/` and `client/` |
| `npm run db` | Start the PostgreSQL container (`docker compose up -d`) |
| `npm run db:schema` | Run `db/schema.sql` (drops and recreates the tables) |
| `npm run db:seed` | Build `db/seed.sql` from the CSVs and load it |
| `npm run dev` | Start the API and the React app together |
| `npm run dev:phone` | Same as `dev`, but the React app is also reachable from other devices on your network |

## API

All routes except register and login need an `Authorization: Bearer <token>` header.

| Method | Route | Purpose |
|--------|-------|---------|
| POST | `/api/auth/register` | Create an account, returns a token |
| POST | `/api/auth/login` | Log in with username or email, returns a token |
| GET | `/api/auth/me` | The logged-in user |
| GET | `/api/games` | Every game with your `collected / total` |
| GET | `/api/games/:gameId/items` | The checklist: locations in playthrough order, each item with `collected` true or false |
| POST | `/api/games/:gameId/items/:itemNo/collect` | Mark an item collected |
| DELETE | `/api/games/:gameId/items/:itemNo/collect` | Unmark it |

## Database

Six tables: `users`, `games`, `locations`, `item_types`, `items` and `user_items`. Items and locations are numbered per game with composite keys like `(game_id, item_no)`. A row in `user_items` means "this user collected this item". See [docs/ERD.md](docs/ERD.md) for the full design.

## Game data

Each game is one CSV in `db/data/` with one row per item, in playthrough order:

```
location,type,name,hint,verified
```

`db/generate-seed.js` turns the CSVs into `db/seed.sql`, and new games are added in its `GAMES` list. The `verified` column records whether a row was checked against at least two sources.

Sources: [Zeldapedia](https://zelda.fandom.com/) (through its API), [Zelda Central](https://zeldacentral.com/), [Thonky](https://www.thonky.com/ocarina-of-time/) and [Almar's Guides](https://almarsguides.com/). I checked each site's `robots.txt` before any automated access and skipped sites that block it.

## Project structure

```
client/    React app (Vite): login, game list, checklist, Show next item
server/    Express API: src/index.js, src/auth.js, src/games.js, src/db.js
db/        schema.sql, game CSVs in data/, generate-seed.js, seed.sql (generated)
scraper/   Zeldapedia API scripts from the first data attempt
docs/      ERD, wireframe, screenshots
```

See [PROJECT_LOG.md](PROJECT_LOG.md) for the development log and [PROPOSAL.md](PROPOSAL.md) for the original proposal.
