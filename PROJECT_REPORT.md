# Project Report

## Project Summary

My project is a Zelda Item Tracker which is a web app for tracking collectibles in _The Legend of Zelda_ games. You can log in/create an account, and check off items as you find them. Your progress for each game is saved in PostgreSQL.

## Diagrams

**Starting ERD**
![Starting ERD of the Zelda Item Tracker](docs/erd.jpg)

**Final ERD**
![Final ERD of the Zelda Item Tracker](docs/erd-current.png)

**Initial Design**
![Initial Zelda Tracker UI Design](docs/wireframe.svg)

## Demo Video

https://github.com/user-attachments/assets/5a3c6ee9-eefb-4a0d-817a-72d5ef54bdea

## What Did I Learn?

1. **Designing first makes building much easier.** I drew the ERD before writing any code, and because items are numbered per game with composite keys, adding Twilight Princess, Majora's Mask, The Wind Waker, Skyward Sword and Breath of the Wild never needed a database change. Each new game was just a new CSV file.

2. **Docker makes local testing easy and safe.** PostgreSQL runs in a Docker container, so anyone can start the same database with one command. My automated tests build a separate throwaway database, run, and delete it, so testing never touches real accounts.

3. **How to collect data from the web and verify it.** I pulled item data from the Zeldapedia API and guide sites, checked each site's `robots.txt` first, and skipped sites that block automated access. I learned not to trust one source: every item is checked against two. That caught real mistakes, like an item filed under the wrong island, and Heart Pieces I had drafted from memory in places that don't have one.

4. **Peer review catches design flaws early.** A classmate asked what happens if you replay a game. My design tracked progress per user and game, so there was no way to keep two saves. Adding a `playthroughs` table was easy then, but would have been painful later.

5. **A live database needs migrations, not rebuilds.** Once real accounts existed, rebuilding the tables would have deleted everyone's progress. I learned to change the database in place with numbered migration files that run inside a transaction, so a failed change leaves nothing half-done.

6. **Testing finds bugs I wouldn't have noticed.** Automated API tests and browser screenshots at phone size caught a panel covering the checklist on phones, a filter that opened every dropdown, and a color that was too faint to read.

## How I Used AI To Build My Project

**AI helped me:**

- Talk through the ERD steps
- Draft the item CSV to verify
- Write the APIs, login, and pages
- Catch edge cases while testing
- Quickly add other games and their info once base architecture was in place

**My project does not integrate with AI**

## Why This Project Is Interesting To Me

This project is interesting to me because it allowed me to combine one of my interests and my knowledge that I was able to gain about databases throughout this class. It was interesting to see the project come together start to finish, from designing the ERD to adding the last game. It was interesting to think about setting up a database for a real world scenario and think about each edge case and account for it. This helped a lot while writing the SQL for the tables and made the rest of the process go smoothly.

It was also very interesting to test out and use Docker for local purposes. I liked figuring out how to set it up, how to get the database to run locally there, and how to connect that to local host. It helped to be able to interact with the web app and see the front end and database interactions in real time. This helped with testing and knowing for sure if things were working.

Lastly, it was interesting to me because it is something that I would actually use. Instead of just another school project where I might use it for a little bit, it is something I can see myself going back to and using frequently. It was really cool to see during the semester that something I was learning in my classes could be used to make something so useful and fun!

## Failover, Scaling, Performance, Authentication and Concurrency

### Authentication

- **Passwords** are never stored. Only a bcrypt hash (cost 10) is saved, and logging in compares against that hash. A wrong username and a wrong password get the same error message, so the login form doesn't reveal which usernames exist.
- **Logging in** returns a JSON Web Token (JWT) that lasts 7 days. The React app keeps it in `localStorage` and sends it with every request (`Authorization: Bearer <token>`). Every API route except register and login checks it.
- **Signing out everywhere:** a JWT is valid until it expires, even if the password changes. To fix that, each user has a `tokens_valid_after` time, and every request checks it with one quick lookup. Changing your password, or pressing "Sign out other devices", moves that time to now, so old tokens stop working.
- **Each person only sees their own data.** Every query about saves filters on the logged-in user's id, and asking for someone else's save returns 404, as if it doesn't exist. The automated tests check this with two users.
- **Tradeoff:** a token in `localStorage` is simple and works on phones, but a malicious script running on the page could read it. A production version would use an `httpOnly` cookie with CSRF protection, and would add rate limiting on login.

### Concurrency

Concurrency comes up when two tabs or devices use the same account at once, or someone double-clicks a checkbox.

- **Checking an item twice is harmless.** Collecting uses `INSERT ... ON CONFLICT DO NOTHING` on the primary key `(playthrough_id, item_no)`, so a double click, or two devices checking the same item, still leaves exactly one row.
- **The database enforces the rules, not just the API.** Composite foreign keys mean an Ocarina of Time item can never be saved into a Twilight Princess save, even if two requests race. Unique constraints stop duplicate save names and duplicate accounts.
- **"Check all" and its Undo are single SQL statements,** so they either fully happen or don't happen at all. If any item in the batch is invalid, nothing is changed. Undo only reverses the items that actually changed, so it can't undo something another tab did.
- **Database migrations run inside a transaction,** so a failed change leaves the database as it was instead of half-updated.
- **What's not handled:** if two devices change the same save at the same time, the last change wins and the other screen doesn't update until it reloads. For a personal checklist that's acceptable. Live syncing would need WebSockets.

### Performance

- **Lookups use indexes.** Every common query hits a primary key or unique index: `items (game_id, item_no)`, `user_items (playthrough_id, item_no)` and `playthroughs (user_id, game_id, name)`. The checklist itself comes from a single query that joins 4 tables (`items`, `locations`, `item_types` and `user_items`) and returns at most about 200 rows.
- **The Stats page does its math in SQL.** The totals, streaks, "almost done" list and the 30-day chart each take one `GROUP BY` query, so the browser never downloads every item to count it.
- **The app feels instant.** Checking an item updates the screen right away and saves in the background. If the save fails, the checkmark goes back.
- **Connection pooling:** the server reuses one pool of database connections instead of opening a new one for each request.
- **Size:** about 1,000 items across 6 games is small for PostgreSQL. The biggest table, `user_items`, grows by one small row per checkmark.

### Scaling

The app currently runs on one machine, with the API, React and PostgreSQL (in Docker) all local. It's built so it could scale without a redesign:

- **The API is stateless.** Login information lives in the JWT, not in server memory, so several copies of the API could run behind a load balancer with no shared sessions.
- **The database would be the limit first.** The next steps would be a managed PostgreSQL database, read replicas for read-heavy pages like Stats and the game list, and caching the game catalog, which almost never changes.
- **New games don't need schema changes.** Adding a game is a new CSV file. Items are numbered per game with composite keys, so Breath of the Wild was added without changing the database at all.

### Failover

There's no failover right now, since it's a class project running on one computer. If the database container stops, the API returns errors until it's back.

- **What protects the data today:** Docker restarts the database automatically (`restart: unless-stopped`), and the data lives in a Docker volume, so it survives restarts and updates. All the game data can be rebuilt from the CSV files in the repo, and re-seeding keeps everyone's progress.
- **For real failover I would:**
  - use a managed PostgreSQL service with a standby copy that takes over automatically
  - take regular backups (`pg_dump`, or the service's point-in-time recovery)
  - run at least two copies of the API behind a load balancer with health checks. Because the API is stateless, either copy can serve any user.
