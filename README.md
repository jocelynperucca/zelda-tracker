# Zelda Item Tracker

A web app for tracking collectibles in *The Legend of Zelda* games. Log in, pick a game, and check off items as you find them. Your progress is saved in PostgreSQL and is waiting for you the next time you open that game.

| Game | Items | Locations | What's tracked |
|------|------:|----------:|----------------|
| Ocarina of Time (N64, 1998) | 212 | 33 | Heart Pieces and Containers, Bottles, Songs, Quest Items, Equipment, Upgrades, Inventory Items, 100 Gold Skulltulas |
| Majora's Mask (N64, 2000) | 126 | 28 | Heart Pieces and Containers, Bottles, Songs, 24 Masks, Quest Items, Equipment, Upgrades, Inventory Items |
| The Wind Waker (GameCube, 2002) | 152 | 52 | Heart Pieces and Containers, Bottles, Songs, 8 Triforce Shards, 41 Treasure Charts + 8 Triforce Charts, Pearls, Equipment, Upgrades, Inventory Items |
| Twilight Princess (GameCube/Wii, 2006) | 188 | 29 | Heart Pieces and Containers, Bottles, Hidden Skills, Quest Items, Equipment, Upgrades, Inventory Items, 60 Poe Souls, 24 Golden Bugs |
| Skyward Sword (Wii, 2011) | 132 | 22 | Heart Pieces and Containers, Bottles, Songs, 27 Goddess Cubes, 80 Gratitude Crystals (12 quests + 15 loose), Tablets, Triforce pieces, Equipment, Upgrades, Inventory Items |
| Breath of the Wild (Switch/Wii U, 2017) | 167 | 16 | All 120 Shrines, 15 Sheikah Towers, the 4 Divine Beasts (Heart Containers and Champion abilities), 18 Captured Memories, key items. Grouped by tower region; DLC shrines and Korok Seeds are left out |

## Features

- **Accounts:** register and log in. Each user's progress is separate. Every password box has a Show / Hide button, and the Account page (click your username) lets you change your password or sign out your other devices.
- **Saves:** keep several playthroughs of the same game (e.g. "Main" and "Randomizer"), each with its own checklist. You can create, rename, switch and delete them.
- **Game list:** shows a progress ring for each game, based on your most recently played save.
- **Checklist:** items are grouped by location in playthrough order. Each item has a hint for where to find it and a small icon for its type (on phones the tag shrinks to just the icon).
- **Check all / Uncheck all:** each location has a button to tick (or untick) every item in it at once, respecting the Type filter. A message pops up with **Undo** for 7 seconds, which puts back exactly the items that changed.
- **Progress panel:** shows a counter for each item type (e.g. Heart Piece 12 / 45) plus an overall count.
- **Search, Type filter and Hide collected:** find an item by name, hint or place, or show only one type.
- **Show next item:** shows one card at a time with the next item you haven't collected in playthrough order. You can mark it with Got it, Undo or Skip for now.
- **Stats page** (top bar, or **View stats** on any checklist): for all games or one game at a time, items collected, games at 100% (or locations done for one game), this week and your streak; progress per game with a save picker; totals for each item type across all games; an "Almost done" list of places with 1–2 items left (tap to jump there); recent checkmarks; and a 30-day activity chart (with a table version).
- **Spoiler-free hints:** set hints to Show, Tap to reveal, or Off. When hints are hidden, search skips hint text so it can't give anything away. The setting is remembered on each device.
- **Light and dark mode:** the sun/moon button in the top bar (or on the login page) switches between "Hyrule at night" and a parchment "Hyrule by day" theme. It follows your device's setting until you pick one, then remembers your choice. Text in both themes meets the WCAG 4.5:1 contrast guideline, so light mode uses darker versions of each item type's color.
- **Works on phones.** The layout switches to one column on narrow screens.

## Tech stack

| Layer | Choice |
|-------|--------|
| Frontend | React 19 + Vite |
| Backend | Node.js + Express |
| Database | PostgreSQL 17 in Docker |
| Auth | bcrypt password hashes + JWT tokens |

## Running it locally

> **First time?** Follow the step-by-step **[Setup Guide](SETUP.md)**. It covers installing the tools, creating the settings file, testing on your phone, getting updates, and troubleshooting. The commands below are the short version.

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

**Updating an existing copy:** after `git pull`, run `npm run db:migrate` (applies any new schema changes and keeps your data), then `npm run db:seed` if the game CSVs changed.

> **Warning:** `db:schema` drops and recreates every table, which deletes all accounts and saves. Only run it on a fresh setup. `db:seed` is safe to re-run: it reloads the game data and keeps everyone's progress by matching items by name.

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
| `npm run db:schema` | Run `db/schema.sql` (drops and recreates the tables; fresh setup only) |
| `npm run db:migrate` | Apply new files in `db/migrations/` to an existing database, keeping its data |
| `npm run db:seed` | Build `db/seed.sql` from the CSVs and load it (keeps progress) |
| `npm run dev` | Start the API and the React app together |
| `npm run dev:phone` | Same as `dev`, but the React app is also reachable from other devices on your network |
| `npm test` | Run the 46 API tests against a separate, temporary `zelda_test` database (your data is never touched) |

## API

All routes except register and login need an `Authorization: Bearer <token>` header. Routes that take a save id only work on your own saves; anyone else's returns 404.

| Method | Route | Purpose |
|--------|-------|---------|
| POST | `/api/auth/register` | Create an account, returns a token |
| POST | `/api/auth/login` | Log in with username or email, returns a token |
| GET | `/api/auth/me` | The logged-in user |
| POST | `/api/auth/change-password` | `{ "currentPassword", "newPassword" }`. The current password must be right (wrong one: 403); the new one needs 8+ characters. Signs out your other devices and returns a fresh token for this one |
| POST | `/api/auth/sign-out-others` | Sign out every other device; returns a fresh token for this one |
| GET | `/api/games` | Every game with `collected / total` for your most recent save, and how many saves you have |
| GET | `/api/games/:gameId/playthroughs` | Your saves for a game, each with its collected count (makes "Main" the first time) |
| POST | `/api/games/:gameId/playthroughs` | Start a new save: `{ "name": "Randomizer" }` |
| GET | `/api/games/:gameId/items?playthrough=ID` | The checklist for one save: locations in playthrough order, each item with `collected` true or false |
| PATCH | `/api/playthroughs/:id` | Rename a save: `{ "name": "..." }` |
| DELETE | `/api/playthroughs/:id` | Delete a save and its checklist |
| GET | `/api/stats?playthroughs=ID,ID&game=ID&tz=America/Denver` | Everything on the Stats page, for the picked save in each game (the most recent save for any game not listed); `game` limits it to one game; `tz` sets which days count as "today" |
| POST | `/api/playthroughs/:id/items/:itemNo/collect` | Mark an item collected in that save (safe to repeat) |
| DELETE | `/api/playthroughs/:id/items/:itemNo/collect` | Unmark it |
| PUT | `/api/playthroughs/:id/items` | Check or uncheck several items at once: `{ "itemNos": [1, 2, 3], "collected": true }`. Returns `changed`, the items whose state actually changed (used for Undo). All-or-nothing if any item isn't in that game |

### How login works

- **Passwords** are stored only as bcrypt hashes (cost 10), never as plain text. A wrong username and a wrong password get the same error, so the login form doesn't reveal which usernames exist.
- **Logging in** returns a JWT signed with `JWT_SECRET`. It holds the user's id and name and **expires after 7 days**.
- **Where it's kept:** the React app stores the token in the browser's `localStorage` and sends it as `Authorization: Bearer <token>` on every request. Logging out deletes it. This is simple and works on phones, but any script running on the page could read it. An `httpOnly` cookie would hide it from scripts, at the cost of needing CSRF protection.
- **Signing out everywhere:** tokens are stateless, so on their own they stay valid until they expire. Each user therefore has a `tokens_valid_after` time, and every request checks it with one primary-key lookup: a token issued before that time is rejected. Changing your password, or pressing **Sign out other devices**, moves it to now and gives the current device a fresh token. Both times come from the API server's clock, so a different clock on the database server can't affect it. The check is per second.

## Database

Seven tables: `users`, `games`, `locations`, `item_types`, `items`, `playthroughs` and `user_items`. Items and locations are numbered per game with composite keys like `(game_id, item_no)`. A row in `user_items` means "this item is collected in this save". Composite foreign keys keep a save's items in the same game as the save. See [docs/ERD.md](docs/ERD.md) for the diagram and design decisions, including the two changes made after peer review.

## Game data

Each game is one CSV in `db/data/` with one row per item, in playthrough order:

```
location,type,name,hint,verified
```

It's standard CSV: a field that contains a comma goes in double quotes (`"Bomb the wall, then crawl in."`). `db/generate-seed.js` turns the CSVs into `db/seed.sql` (the parser is in `db/csv.js`), and new games are added in its `GAMES` list. The `verified` column records that a row was checked against at least two independent sources; all 977 rows are `yes`.

Sources: [Zeldapedia](https://zelda.fandom.com/) (through its API), [Zelda Central](https://zeldacentral.com/), [Thonky](https://www.thonky.com/) and [Almar's Guides](https://almarsguides.com/). Every game follows its original release (OoT and MM on N64, The Wind Waker on GameCube, TP on GameCube/Wii, Skyward Sword on Wii, Breath of the Wild without its DLC), not later remakes. I checked each site's `robots.txt` before any automated access and skipped sites that block it.

## Project structure

```
client/    React app (Vite): login, game list, checklist, saves, Show next item
server/    Express API: src/index.js, src/auth.js, src/games.js, src/playthroughs.js, src/db.js
db/        schema.sql, migrations/, migrate.js, game CSVs in data/, generate-seed.js, seed.sql (generated)
scraper/   Zeldapedia API scripts from the first data attempt
docs/      ERD, wireframe, screenshots
```

See [PROJECT_LOG.md](PROJECT_LOG.md) for the development log and [PROPOSAL.md](PROPOSAL.md) for the original proposal.
