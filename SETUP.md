# Setup Guide

Step-by-step instructions for running the Zelda Item Tracker on your own computer. It takes about 10 minutes, most of it downloading. For what the app does, see the [README](README.md).

## 1. Install the tools

| Tool | Version | Why | Get it |
|------|---------|-----|--------|
| **Node.js** | 20.6 or newer | Runs the API and the React dev server | [nodejs.org](https://nodejs.org/) (the LTS version is fine) |
| **Docker Desktop** | Any recent version | Runs the PostgreSQL database, so you don't have to install Postgres | [docker.com](https://www.docker.com/products/docker-desktop/) |
| **Git** | Any | Downloads the code | [git-scm.com](https://git-scm.com/) |

Check they're installed by opening a terminal (PowerShell or Command Prompt on Windows, Terminal on Mac) and running:

```bash
node --version      # should print v20.6.0 or higher
docker --version
git --version
```

**Open Docker Desktop and leave it running.** The database can't start without it.

## 2. Download the code

```bash
git clone https://github.com/jocelynperucca/zelda-tracker.git
cd zelda-tracker
```

Run every command below from inside this `zelda-tracker` folder.

## 3. Install packages

```bash
npm run install:all
```

This installs the packages for the project root, the API (`server/`) and the React app (`client/`).

## 4. Create the settings file

The API reads its settings from `server/.env`, which isn't in GitHub because it holds a secret. Copy the example file:

```bash
cp server/.env.example server/.env
```

*(On Windows Command Prompt use `copy server\.env.example server\.env`. PowerShell and Git Bash accept `cp`.)*

Then generate a random secret for signing login tokens:

```bash
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
```

Open `server/.env` in any text editor and replace `change-me` with the string it printed:

```
PORT=3001
DATABASE_URL=postgres://zelda:zelda@localhost:5433/zelda_tracker
JWT_SECRET=paste-the-long-random-string-here
```

Leave the other two lines as they are; they match the database Docker creates.

## 5. Start the database and load the games

```bash
npm run db           # starts PostgreSQL in Docker (the first time downloads it, ~1 min)
npm run db:schema    # creates the 7 tables
npm run db:seed      # loads all six games: OoT, MM, The Wind Waker, TP, Skyward Sword and Breath of the Wild
```

`db:seed` should end by printing each game, for example `Majora's Mask: 28 locations, 126 items`.

## 6. Run the app

```bash
npm run dev
```

This starts the API on port 3001 and the React app on port 5173. Leave the terminal open while you use the app (press `Ctrl+C` to stop it).

Open **http://localhost:5173**, click **Create an account**, and pick a game.

## Next time

Only two commands, with Docker Desktop open:

```bash
npm run db     # only needed if the database container isn't already running
npm run dev
```

Your accounts and checkmarks are saved in Docker, so they're still there after you restart.

## Getting updates

After pulling new code:

```bash
git pull
npm run install:all   # in case packages changed
npm run db:migrate    # applies any database changes; keeps your accounts and progress
npm run db:seed       # reloads the game lists; keeps everyone's checkmarks
```

> **Don't run `npm run db:schema` again** once you have data you care about: it drops every table and deletes all accounts and saves. `db:migrate` and `db:seed` are both safe to re-run.

## Try it on your phone

1. Connect your phone to the **same Wi-Fi** as your computer.
2. Run `npm run dev:phone` instead of `npm run dev`. In the output, find the **Network** line labeled Wi-Fi, such as `http://192.168.1.20:5173`.
3. Open that address in your phone's browser.
   - **Windows:** if a firewall pop-up asks about Node.js, allow it on **private networks**.
   - **Android (Chrome):** if it asks to connect to devices on your local network, allow it. If it opens Chrome's app settings instead, go to Permissions → **Nearby devices** → Allow.

School and public Wi-Fi often block devices from reaching each other. If the page won't load, try a home network, or preview phone sizes on your computer with your browser's device toolbar (F12, then the phone icon).

## Troubleshooting

| Problem | Fix |
|---------|-----|
| `failed to connect to the docker API` or `Cannot connect to the Docker daemon` | Docker Desktop isn't running. Open it, wait until it says it's running, and try again. |
| `JWT_SECRET is missing from server/.env` | Step 4 wasn't done: create `server/.env` and set `JWT_SECRET`. |
| The page loads but says it can't reach the server, or login fails with a network error | The API isn't running. Make sure `npm run dev` is still open and shows `API running at http://localhost:3001`. |
| `relation "users" does not exist` (or any table) | The tables weren't created. Run `npm run db:schema`, then `npm run db:seed`. |
| The game list is empty | The games weren't loaded. Run `npm run db:seed`. |
| `port is already allocated` when starting the database | Something else is using port 5433. Stop that program, or change `5433` in both `docker-compose.yml` and `DATABASE_URL` in `server/.env`. |
| `Port 5173 is in use` | Vite picks the next free port and prints it (e.g. 5174). Open that address instead. |
| `node: bad option: --env-file` | Your Node.js is older than 20.6. Install a newer version. |
| `No such container: zelda-tracker-db` | Run `npm run db` first, to start the database. |
| Forgot your password | No email reset yet. Make a new account, or ask whoever runs the database to reset it. |

## Running the tests

With the database container running (`npm run db`):

```bash
npm test
```

This builds a separate `zelda_test` database, loads the schema and all six games, runs the API tests in `server/test/`, and deletes `zelda_test` again. It takes about 15 seconds and never touches your real accounts or progress. You should see `pass 46` and `fail 0` at the end.

## Starting over

To delete everything (all accounts, saves and the database itself) and start fresh:

```bash
docker compose down -v   # -v also deletes the saved database volume
npm run db
npm run db:schema
npm run db:seed
```

## What runs where

| Piece | Address | Started by |
|-------|---------|------------|
| React app (Vite) | http://localhost:5173 | `npm run dev` |
| Express API | http://localhost:3001/api | `npm run dev` |
| PostgreSQL 17 | localhost:5433 (user `zelda`, password `zelda`, database `zelda_tracker`) | `npm run db` (Docker container `zelda-tracker-db`) |

The React app sends every `/api` request on to the API, so the browser only ever talks to port 5173. The database username and password are only for this local Docker container; anything running on a real server should use different ones.
