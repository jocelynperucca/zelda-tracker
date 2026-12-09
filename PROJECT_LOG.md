# Project Log — Zelda Item Tracker

**Author:** Jocelyn Perucca  
**Target effort:** 30–40 hours  
**Repository:** https://github.com/jocelynperucca/zelda-tracker

---

## Project Overview

A web app for tracking collectible items across *The Legend of Zelda* games. The user picks a game from a list, sees every trackable item for that game (e.g. heart pieces, upgrades, key items, dungeon items), and checks off what they have collected. Progress is saved in a database, so when the user returns and clicks a game, their checklist is loaded with everything they already marked.

### Core features (MVP)
- [x] List of supported Zelda games
- [x] Clicking a game loads its item list from the database
- [x] Check / uncheck items to mark them as collected
- [x] Progress is saved to the database and restored on reload
- [x] Progress summary per game (e.g. "34 / 120 items, 28%")

### Stretch goals
- [x] User accounts so multiple people can keep separate progress
- [x] Filter / search items by category (heart pieces, bottles, upgrades, etc.)
- [x] Notes on items (where it is found)
- [ ] Item icons / images
- [x] Mobile-friendly layout

### Tech stack
| Layer | Choice | Why |
|-------|--------|-----|
| Frontend | React (Vite) | Component-based UI for game list + checklist |
| Backend | Node.js + Express | Simple REST API |
| Auth | bcrypt + JWT | Separate progress for each user |
| Database | PostgreSQL | Relational data with composite keys |
| Hosting | Local only | Demo runs on my machine |

### Data model
Six tables: `users`, `games`, `locations`, `item_types`, `items`, `user_items`. See [docs/ERD.md](docs/ERD.md) and the full plan in [PROPOSAL.md](PROPOSAL.md).

---

## Time Summary

| Date | Hours | Focus |
|------|-------|-------|
| 2026-11-16 | 1.0 | Project idea, planning, repo + log setup |
| 2026-11-16 | 1.5 | ERD design, project proposal, "Show next item" idea |
| 2026-11-20 | 1.0 | Project setup: React + Express + PostgreSQL (Docker) |
| 2026-11-23 | 1.5 | Database schema (`schema.sql`), OoT data planning |
| 2026-11-23 | 1.5 | OoT data: scraper attempt, seed data, verified all 112 items |
| 2026-11-23 | 1.5 | API routes, login, game list, checklist with collect/uncollect |
| 2026-11-27 | 2.0 | Presentation deck, Zelda redesign, "Show next item" feature |
| 2026-11-29 | 3.5 | Presentation: database slides and rewording |
| 2026-11-30 | 1.5 | Gave my presentation and demo; listened to classmates' presentations and got peer feedback |
| 2026-12-06 | 2.0 | Twilight Princess (188 items), OoT Gold Skulltulas, filter, search, mobile check |
| 2026-12-06 | 1.0 | Peer-review features (saves, location order, spoiler-free hints), Majora's Mask |
| 2026-12-06 | 1.0 | Change password, Show/Hide password, setup guide |
| 2026-12-06 | 2.0 | Sign out everywhere, automated tests, Stats pages, The Wind Waker |
| 2026-12-06 | 1.0 | Skyward Sword, second sources for every item, clearer hints |
| 2026-12-06 | 1.5 | Check all / Uncheck all per location with Undo, item type icons |
| 2026-12-06 | 2.0 | Breath of the Wild (167 items): shrines, towers, Divine Beasts, memories |
| 2026-12-07 | 0.5 | Light and dark mode with a contrast-checked light palette |
| 2026-12-08 | 3.5 | Final report (`PROJECT_REPORT.md`) |
| 2026-12-08 | 1.5 | Interviews and the Collaboration and Reviews report |
| **Total** | **31.0** | |

---

## Log Entries

### 2026-12-08 — Interviews and collaboration report (1.5 hr)

**What I did**
- **Prepared for and did my interview with Andrew, the TA.** We went through my ERD and system design together, from the tables and composite keys to how the React app, the Express API and PostgreSQL fit together.
- **Wrote the Collaboration and Reviews report** from that interview and my peer feedback.

### 2026-12-08 — Final report (3.5 hr)

**What I did**
- **Wrote the final report** (`PROJECT_REPORT.md`) with every required section:
  - project summary
  - diagrams: the starting ERD, the final ERD and the wireframe
  - the demo video
  - what I learned
  - whether the project uses AI, and how I used AI to build it
  - why the project interests me
  - failover, scaling, performance, authentication and concurrency
- **Exported the final ERD as an image** (`docs/erd-current.png`) so it shows up in the report next to the original, and added two optional columns that were missing from the diagram.
- Attached the demo video through GitHub so it plays right in the report.

**What I learned / decided**
- **Be honest about what isn't built.** The app has no failover and no login rate limiting. The report says so and explains what I'd add, instead of overstating it.
- **Writing the report was a good review.** Explaining authentication, concurrency and scaling made me go back through how the code actually handles them.


### 2026-12-07 — Light and dark mode (0.5 hr)

**What I did**
- **Theme toggle:** a sun/moon button in the top bar and on the login page. It follows the device's light/dark setting until you pick one, then remembers your choice in `localStorage`.
- **No flash on load:** a few lines in `index.html` set the theme before React starts, so the page never shows the wrong colors first. The phone's address-bar color follows the theme too.
- **"Hyrule by day" palette:** parchment background, white panels, dark green text and a deeper gold. Almost every color was already a CSS variable, so light mode is one block that redefines them. The last hard-coded colors (hover, shadows, the error border) became variables too.
- **Darker type colors in light mode:** I computed a darker version of each item type's color so tag text keeps at least 4.5:1 contrast on a light background.
- **Fixes found while testing:**
  - The dark-mode Heart Container tag was only 3.5:1, so I lightened it to 4.7:1.
  - "Recently collected" on the Stats page stretched a single entry down the whole column (a layout bug that was already there).
- **Tested:** 9 browser checks (follows the device, toggles, remembered after reload, a saved choice beats the device setting, no sideways scrolling on phones in either theme) and screenshots of every page in both themes. All 46 API tests still pass.

**What I learned / decided**
- **Design tokens pay off.** Because colors were variables from the start, adding a theme was mostly picking new values, not hunting through every CSS rule.
- **A light theme isn't an inverted dark theme.** The pastel type colors that read well on dark green almost disappear on white, so each one needed a darker version, checked with a contrast calculation instead of by eye.
- **Testing one theme can reveal bugs in the other.** The contrast audit I wrote for light mode also caught a dark-mode color that had been failing all along.

**Next steps**
- Final report and Collaboration PDF (due Dec 10).

### 2026-12-06 — Breath of the Wild (2.0 hr)

**What I did**
- **Game #6: Breath of the Wild (Switch/Wii U), 167 items** in 16 sections: the 15 tower regions plus Captured Memories.
  - **All 120 base-game shrines**, each hint starting with the trial name. For hidden shrines the hint says what reveals it (Kass's songs, the Blood Moon platform, snowballs into stone doors, and so on).
  - **15 Sheikah Towers**, with how to reach and climb each one
  - **4 Divine Beasts**: a Heart Container and the Champion ability for each
  - **18 Captured Memories** in album order
  - **Key items**: Sheikah Slate, Paraglider, Camera Rune, Champion's Tunic, Master Sword, Hylian Shield
- **Four new item types** (Shrine, Sheikah Tower, Champion Ability, Memory), each with its own color and icon.
- **Two sources for everything:**
  - Zelda Central and Zeldapedia agree on all 120 shrine names, trial names and locations. For 27 shrines the two sites described the place in different words, so I read both descriptions to confirm they mean the same spot.
  - Thonky's list agrees with Zelda Central on the tower region of all 120 shrines.
  - Each tower, memory, Divine Beast and key item is backed by at least two of the three sites.
- **Tested:** 46 API tests pass (updated for six games), and 8 browser checks on desktop and phone. Re-seeding kept all 56 saved checkmarks.

**What I learned / decided**
- **Scope is a design decision.** BotW has about 900 Korok Seeds, and no hint for each one could be checked against two sources in the time I had. I tracked the shrines, towers, beasts and memories instead, and the README says what's left out (Korok Seeds, DLC shrines, armor).
- **Check a brand-new game's sources first.** I first looked at the Switch 2 Ocarina of Time remake, but at a month old only unfamiliar guide sites covered it, and they disagreed. BotW has years of reliable coverage.
- **Only include facts both sources agree on.** The sites disagreed on some chest contents, so I left treasure out of the hints. They aren't something the checklist tracks anyway.
- **Pick colors next to the types they'll appear with.** My first tower color was almost the same orange as Equipment, which also appears in BotW, so I changed it to Sheikah teal.

**Next steps**
- Final report and Collaboration PDF (due Dec 10).

### 2026-12-06 — Check all per location and item type icons (1.5 hr)

**What I did**
- **Check all / Uncheck all:** each location on the checklist has a **Check all (N left)** button, which becomes **Uncheck all** once the location is done. It follows the Type filter, so with "Heart Piece" selected it only ticks the Heart Pieces.
- **Undo:** after a bulk change, a message like "Checked 7 items in Ordon Village" pops up with an **Undo** button for 7 seconds.
- **New API route** `PUT /api/playthroughs/:id/items` with `{ itemNos, collected }`:
  - saves the whole batch in one query (`unnest` for inserts, `= ANY` for deletes)
  - returns `changed`, only the items whose state actually changed
  - all-or-nothing: if any item isn't in that save's game, nothing is changed (404)
- **Item type icons:** a new `TypeIcon` component draws 17 small SVG icons, one per type (heart, quarter heart, bottle, music note, shield, mask, spider and so on), in the type's color. They appear on item tags, in the Progress panel, on the Stats page and on the Show next item card. On phones the tag shrinks to just the icon so item names have more room.
- **Tested:** 4 new API tests (46 in total, all passing) and 11 browser checks, including that Undo returns Ordon Village from 8/8 to exactly 1/8 and that phone tags show only the icon with no sideways scrolling.

**What I learned / decided**
- **Undo should reverse what happened, not guess.** Because the API returns only the items that changed, Undo unticks those and leaves alone anything that was already ticked before.
- **Update the screen first, then save.** The checklist changes right away and goes back if the save fails, so the button feels instant.
- **Icons shouldn't be the only label.** On desktop the type name is written beside each icon. On phones the name is hidden visually but still read by screen readers, and the icons themselves are `aria-hidden`.

**Next steps**
- Final report and Collaboration PDF (due Dec 10).

### 2026-12-06 — Skyward Sword, full verification and clearer hints (1.0 hr)

**What I did**
- **Game #5: Skyward Sword (Wii), 132 items** in 22 locations. It has 24 Heart Pieces, 6 Heart Containers, 5 Bottles and 5 songs, plus two new item types:
  - **Goddess Cube:** all 27, each with where the cube is, which Goddess Chest it opens and what's inside
  - **Gratitude Crystal:** 12 quests plus the 15 loose night crystals, which add up to all 80
- It also has the Tablets, the Triforce pieces, the sword stages, the items, and the wallet and pouch upgrades.
- **Checked that "verified" really means two sources.** For The Wind Waker and Skyward Sword, some rows (the Treasure Charts, Goddess Cubes and many items) rested on Zeldapedia alone, so I found a second source for each:
  - All 41 Treasure Charts matched Thonky.
  - All 8 Triforce chart-to-shard pairings matched Zelda Central's walkthrough.
  - All 27 Goddess Cubes matched Zelda Central and Thonky.
  - The items matched Zelda Central's item pages.
- The last two single-source rows were confirmed through Thonky's walkthroughs: the **Amber Tablet** (Earth Spring) and the **Spoils Bag**. The Spoils Bag check showed I'd put it in the wrong place: you get it **at Outset Island**, not Windfall, so I moved it. **All 810 items now have two sources.**
- **Made the hints readable.** The old CSV format didn't allow commas, so long hints were run-ons.
  - I taught the seed script standard CSV quoting (a new `db/csv.js` parser) so hints can use commas.
  - The 275 longest hints were rewritten with normal punctuation.
  - A script compared each rewrite with the original and flagged any added or dropped place, item or number. I reviewed the 4 it flagged, and all were fine.
  - Two vague hints ("the same grotto as the previous Poe") now name the grotto, and every hint now ends with a period.

**What I learned / decided**
- **Labels should match what was actually done.** I had marked some rows "verified" when only one source backed them. Fixing that was quick, it turned up one real mistake (the Spoils Bag's location), and it made the label trustworthy.
- **A data-format limit can quietly hurt quality.** "No commas in fields" made the CSV easier to parse but made the hints harder to read. Fixing the parser fixed the root cause.
- **Rewriting text needs a fact check.** A word-and-number comparison made it safe to reword 275 hints without changing what they say.

**Next steps**
- Final report and Collaboration PDF (due Dec 10).

### 2026-12-06 — Sign out everywhere, automated tests, Stats pages and The Wind Waker (2.0 hr)

**What I did**
- **Sign out everywhere:** migration `003` adds `users.tokens_valid_after`. Every request now checks it, and a token issued before that time gets 401. Changing your password moves it to now, which signs out every other device while this one gets a fresh token. There's also a new **Sign out other devices** button on the Account page. Tokens for deleted accounts are rejected too.
- **Automated tests (`npm test`):** 42 tests with Node's built-in test runner. The script builds a throwaway `zelda_test` database, starts the API inside the test process, runs the tests, and drops the database again, so real data is never touched. They cover:
  - accounts, passwords and signing out everywhere
  - the game data, checked against the CSVs
  - saves, including that nobody can touch someone else's
  - the composite foreign key and the cascades, tested straight in SQL
  - re-seeding keeping progress
  - the stats API
- To make that possible I split the server into `app.js` (builds the Express app) and `index.js` (starts it on a port).
- **Stats page** (Stats in the top bar):
  - Overview tiles: items collected, games at 100%, this week, streak
  - Progress per game, with a save picker
  - Totals for each item type across all games
  - An **Almost done** list of places with 1–2 items left, which links to that checklist
  - Recent checkmarks, and a 30-day activity chart with a table version
- **Per-game stats:** tabs for All games or one game. A **View stats** link on each checklist opens that game's stats on the same save. With one game selected, "Locations done" replaces "Games at 100%".
- **Game #4: The Wind Waker (GameCube), 152 items** across 52 islands and dungeons. Includes 44 Heart Pieces, 41 Treasure Charts plus 8 Triforce Charts, 8 Triforce Shards, songs, Bottles, Pearls and Great Fairy upgrades. Two new item types: Treasure Chart and Triforce Shard.
- **Small fixes:** the Stats link squeezed the username off the top bar on phones, so narrow screens now show just the Triforce. "Recently collected" now lines up with the bottom of the By type panel.

**What I learned / decided**
- **SQL can do the analysis.** Each stats section is one query:
  - `GROUP BY` across three tables for the type totals
  - `GROUP BY` + `HAVING` for "Almost done"
  - `AT TIME ZONE` to count checkmarks per *local* day, so a 10 PM checkmark in Utah counts for the right date
- **Sharing one CTE kept the stats consistent.** The "which save for each game" logic is written once and reused by every query, so adding a `?game=` filter was a single line in that shared part.
- **Tests caught problems in my test scripts, not just the app.** For example, a page reload sent the browser back to the game list. Writing the checks down made each fix easy to confirm.
- **Not every source is right.** One guide's Wind Waker Heart Piece list contradicted the wiki (it counted Triforce Chart rewards as Heart Pieces), so I used the two guides that agreed with each other and with the wiki's chart table.
- **Version differences again.** The Wind Waker HD adds Treasure Charts 42–46 and moves some items, so I kept to the GameCube original, as with the other games.

**Next steps**
- Final report and Collaboration PDF (due Dec 10).

### 2026-12-06 — Change password, Show/Hide password and setup guide (1.0 hr)

**What I did**
- **Change password:** clicking your username opens a new Account page with current / new / confirm fields. The new route `POST /api/auth/change-password` checks the current password with bcrypt before saving the new hash, and refuses passwords under 8 characters or the same as the old one.
- **Show / Hide password:** a small reusable `PasswordInput` component adds a Show / Hide button inside every password box (login, sign-up and the Account page).
- **Documented how login works** in the README (peer review #6): bcrypt hashes, a JWT that lasts 7 days, stored in `localStorage` and sent as a Bearer header, plus the tradeoff against an `httpOnly` cookie.
- **Setup guide (`SETUP.md`):** step-by-step setup for someone cloning the repo, with getting updates, phone testing and a troubleshooting table. I tested it on a fresh clone from GitHub: install, settings file, a fresh database, and the API all worked.
- **Tested** with 7 API checks and 12 browser checks (wrong current password, mismatched confirm, the old password stops working, the new one logs in).

**What I learned / decided**
- **Status codes affect the UI.** A wrong current password returns **403**, not 401, because the frontend treats any 401 as "your login expired" and logs you out, and a typo shouldn't do that.
- **Stateless tokens have a cost.** Changing the password doesn't sign out other devices: their JWTs stay valid until they expire. Fixing it would mean storing a "password changed at" time and rejecting older tokens.
- **Show/Hide buttons need `type="button"`.** Inside a form a plain `<button>` defaults to submit, so clicking Show would have tried to log in.

### 2026-12-06 — Peer-review features and Majora's Mask (1.0 hr)

**What I did**
- **Went through my peer reviews** and checked each point against the code:

  | Review point | Result |
  |---|---|
  | Enter data from a CSV; pick game #2 early | Already done |
  | Show "3 / 5" counts on collapsed locations | Already done |
  | Make check/uncheck safe to repeat (`ON CONFLICT DO NOTHING`) | Already done |
  | Give locations their own `sort_order` | **Built** |
  | Add a playthroughs table for multiple saves | **Built** |
  | A "discover" mode that hides hints | **Built** (spoiler-free hints) |
  | Where is the JWT stored? | localStorage; not documented yet |
  | Other games, e.g. Skyrim? | The schema supports any game: a new game is just a CSV |

- **Saves (playthroughs):** a new `playthroughs` table sits between `users` and `user_items`, so each user can keep several saves per game ("Main", "Randomizer"…). A composite foreign key `(playthrough_id, game_id) → playthroughs(id, game_id)` makes it impossible to check off an OoT item in a TP save; I tested that the database refuses it. In the app, a Save dropdown on the checklist has New / Rename / Delete, and game cards show the most recently played save.
- **Location `sort_order`:** playthrough order now comes from `locations.sort_order`, so `location_no` is only an identifier.
- **Migrations:** both changes went in as numbered files in `db/migrations/`, applied with a new `npm run db:migrate` script, so the live database kept every account and checkmark. Existing progress became a save called "Main". I also made `npm run db:seed` keep progress by itself: it saves checked items by name, reloads the catalog, and matches them back.
- **Spoiler-free hints:** a Hints setting (Show / Tap to reveal / Off). When hints are hidden, search skips hint text so it can't give anything away.
- **Tested** with 20 API checks (including that users can't see or change each other's saves), browser tests of the save switcher and hint modes on desktop and phone, and a fresh install on a throwaway database.
- **Game #3: Majora's Mask (N64), 126 items in 28 locations:** 52 Heart Pieces, 4 Heart Containers, 24 Masks (a new item type), 10 songs, 6 Bottles, plus items, equipment, upgrades and the Boss Remains. Zeldapedia's API had the masks, Bottles, songs and item details; Zelda Central's guide had all 52 Heart Pieces, and Thonky confirmed every one. Every row is verified by two sources.

**What I learned / decided**
- **Migrations instead of rebuilding.** `db:schema` drops every table, which is fine on day one but would delete real accounts now. A migration changes the live database in place (`ALTER TABLE`, then move the data), and running each one inside a transaction means a failure leaves nothing half-done.
- **The composite-key idea carried over.** The same trick from the ERD (sharing `game_id` across two foreign keys) protects saves too, so it's enforced by the database, not just the API.
- **Version differences matter.** The 3DS remake of Majora's Mask swaps a Heart Piece and a Bottle and renames a mask (Circus Leader's → Troupe Leader's), so I checked that every source was about the N64 version.
- **Peer review caught a real design flaw** (progress keyed on user + game) that was cheap to fix now and would have been painful later, just as the reviewer said.

**Next steps**
- Document where the JWT is stored and how long it lasts.
- Final report and Collaboration PDF (due Dec 10).

### 2026-12-06 — Twilight Princess, Gold Skulltulas, search and mobile layout (2.0 hr)

**What I did**
- **Chose game #2: Twilight Princess**, and decided to include everything: 45 Heart Pieces, 8 Heart Containers, 4 Bottles, 7 Hidden Skills, 60 Poe Souls, 24 Golden Bugs, Fused Shadows, Mirror Shards, and the main items, equipment and upgrades. That's **188 items across 29 locations** in playthrough order (`db/data/tp.csv`).
- **Added three item types:** Hidden Skill, Poe Soul and Golden Bug. They went at the end of the type list so OoT's type ids didn't change, and each got its own color.
- **Getting the data:**
  - Zeldapedia's API (the same one I used for OoT) had full tables for Poe Souls, Golden Bugs, Hidden Skills (Howling Stones), Bottles and Heart Containers, plus details for most items.
  - Its Heart Piece section only gives the count (45), so the first version used placeholders. Two big guide sites (Zelda Wiki and Zelda Dungeon) block AI crawlers in `robots.txt`, so I didn't use them.
  - Zelda Central allows crawlers and has a 45-piece table with directions. I cross-checked it against Almar's Guides and the Zeldapedia location pages.
  - Result: **181 of 188 rows verified** against at least two sources. The other 7 are Heart Pieces with only one source.
- **Type filter and "Hide collected"** on the checklist. The Type dropdown shows each type's count (e.g. "Poe Soul (0/60)") and opens the matching locations. "Hide collected" hides checked items without opening every location. That was a bug I caught while testing.
- **Two-user test:** a temporary account checked 2 TP items. The other accounts' progress didn't change, and deleting the test account removed its rows (`ON DELETE CASCADE`).
- **All 100 OoT Gold Skulltulas**, so OoT matches TP's Poe Souls and Golden Bugs (OoT is now **212 items**). I used Zelda Central's guide checked against Thonky's list, for the original N64 locations (a Switch 2 remake moves 5 of them). 94 are confirmed by both; the 6 where they disagree are marked `verified=no`, with both versions in the hint. I also added Haunted Wasteland as a location, and renamed two Heart Pieces that were both called "Waterfall Ledge".
- **Search box** on the checklist. It searches item names, hints and location names, and works together with the Type filter and Hide collected.
- **Mobile layout check:** took screenshots at phone widths (390px and 320px) in a headless browser.
  - Found a bug: on phones the Progress panel floated over the checklist. The phone rule that turns off `position: sticky` came *earlier* in `App.css` than the sticky rule, so the sticky one won (same specificity, later rule wins).
  - On phones the panel now sits below the list, the header stays on one line, and nothing scrolls sideways.

**What I learned / decided**
- **The schema didn't change at all for game #2.** A new game was just a new CSV and three new rows in `item_types`. Per-game numbering and the composite keys made that possible.
- **Drafting from memory isn't good enough.** 8 of my 32 placeholder Heart Pieces were in areas that don't have one (the Graveyard and Zora's River/Domain), and the Temple of Time actually has 3. "Light Sword" turned out to be a Hyrule Warriors name; in TP it's the Master Sword filled with light.
- **Re-seeding wipes progress.** The seed script truncates `user_items`, and editing a CSV renumbers items. Losing some test checkmarks taught me to back up progress **by item name** and match it back after seeding. Names are unique within a game, so all 48 saved rows came back.

**Challenges / questions**
- Finding a Heart Piece source that allowed automated access took a few tries.
- 7 Heart Pieces still have only one source.

**Next steps**
- README setup steps and the final report (due Dec 10).
- Collaboration hours for the Collaboration and Reviews PDF.
- ~~Check the remaining unverified rows~~ Done: all 400 items are verified (a third source for 9, and my own checks for the last 4 OoT Skulltulas).

### 2026-11-30 — Presentation and peer feedback (1.5 hr)

**What I did**
- **Gave my presentation in class**, including a live demo of the tracker: logging in, picking a game, checking items off, and "Show next item".
- **Listened to my classmates' presentations** and gave feedback on their projects.
- **Got peer feedback on mine.** Reviewers suggested:
  - a `playthroughs` table so one person can keep several saves of the same game
  - a `sort_order` column on locations, so playthrough order isn't tied to the location's id
  - a "discover" mode that hides hints
  - making check/uncheck safe to repeat
  - documenting where the login token is stored
  - supporting other games

  They also asked about game #2 and entering data from CSV files.

**What I learned / decided**
- **Explaining the design out loud showed me its weak spots.** Tracking progress by user + game sounded fine until a reviewer asked about replaying a game, and then the missing saves table was obvious.
- **Seeing other projects helped too.** Watching how classmates presented their designs and demos gave me ideas for explaining mine in the final report.
- I sorted the feedback into "already done" and "worth building". I built the saves table, location order and spoiler-free hints on 12/6 (see that entry).

**Next steps**
- Turn the feedback into features.
- Count this session toward the Collaboration and Reviews hours.

### 2026-11-29 — Presentation: database slides (3.5 hr)

**What I did**
- **Expanded the database part of the deck** (started Saturday night, finished Sunday):
  - Split the ERD slide into the **shared catalog** (games → locations → items, plus item_types) and **your progress** (users → user_items)
  - Added a **design decisions** slide: a row means collected, per-game numbering, calculated counters, rules the database enforces
  - Added a **key query** slide showing the LEFT JOIN that builds each user's checklist
- Reworded the constraints card (slide 7) and the LEFT JOIN learning (slide 12).
- Updated "What's next" now that "Show next item" is done.

**What I learned / decided**
- **The user filter goes in `ON`, not `WHERE`.** In a LEFT JOIN, filtering by user in `WHERE` drops the NULL rows, so uncollected items would disappear from the checklist.
- Explaining the database decisions out loud made me understand them better.

**Next steps**
- Game #2 and the type filter.

### 2026-11-27 — Presentation, redesign and "Show next item" (2.0 hr)

**What I did**
- **Presentation requirements:** looked through the course on Canvas. There's no outline for the in-class presentation, so I based it on the sections the **Final Project and Report** requires: summary, diagrams, demo, learnings, AI use, why it interests me, and auth/concurrency/scaling. I also noted the **Collaboration and Reviews** assignment (3+ hours of collaboration, PDF due Dec 10).
- **Slide deck** (`docs/presentation.pptx`), 11 slides with speaker notes:
  - Why I built it, what it does, live demo, system design, ERD, getting the data
  - How I used AI, security and reliability, what I learned, what's next
  - Built to upload into Google Slides
- **App screenshots** saved in `docs/screenshots/` for the deck and the final report.
- **Redesigned the app with a Zelda theme ("Hyrule at night"):**
  - A Triforce logo and favicon replaced the Vite defaults
  - Cinzel headings, parchment-colored text, forest-green panels and gold accents
  - Progress rings on the game cards and the checklist, plus a small progress bar for each location
  - Custom gold checkboxes, and a color for each item type on its tag and in the Progress panel
- **"Show next item" mode:** a Full list / Show next item toggle on the checklist. It shows one card with the first uncollected item in playthrough order, plus:
  - **Got it** (saves the item and moves on) and **Undo**
  - **Skip for now**, with a link to bring skipped items back
  - A **Coming up** list of the next 3 items
  - An "Every item collected!" screen at 100%
- **Tested** with a temporary account: Got it, Undo (row removed from the database), Skip, and the 112/112 screen. Then I deleted the test account.

**What I learned / decided**
- **The ERD decision paid off:** because locations were numbered in playthrough order from the start, "next item" is just the first uncollected item in the order the API already returns. No schema or API changes were needed.
- **Undo reuses the same toggle:** "Got it" and "Undo" both call the existing check/uncheck code, so it's the same `INSERT` and `DELETE` as the checkboxes.
- **Skips stay on the page only:** they aren't saved to the database. They're a temporary "not now," not real progress.
- **Hiding a checkbox the accessible way:** the real `<input>` stays in the page (invisible but focusable) and a styled `<span>` draws the box, so the keyboard and screen readers still work.
- **Design variables:** all colors and fonts live in CSS variables in `index.css`, so restyling later is one place to change.

**Challenges / questions**
- I couldn't preview the slides on my machine, so I need to check them after uploading to Google Slides.
- The deck's "What's next" slide still lists "Show next item" as upcoming, so I need to update it.

**Next steps**
- Game #2: Twilight Princess or Skyward Sword.
- Filter by item type, and test with two users.
- Collaboration hours and the final report (due Dec 10).

### 2026-11-23 — API, login and checklist (1.5 hr)

**What I did**
- **API routes** (server):
  - `GET /api/games`: every game in release-year order, with the logged-in user's progress (`collected / total`)
  - `GET /api/games/:gameId/items`: the checklist, grouped by location in playthrough order, with `collected` true or false for each item
  - `POST` / `DELETE /api/games/:gameId/items/:itemNo/collect`: check and uncheck an item
  - Split the server into `auth.js` (accounts) and `games.js` (checklist) using Express Routers
- **User accounts:**
  - `POST /api/auth/register` and `/login`. Passwords are hashed with **bcrypt**. Logging in returns a **JWT** that lasts 7 days.
  - `requireAuth` middleware reads the token from the `Authorization: Bearer …` header, and every games route uses it
  - `GET /api/auth/me` checks a saved token on page load
- **Frontend** (React):
  - `Login.jsx`: one form that switches between "Log in" and "Create account"
  - `GameList.jsx`: game cards with progress bars
  - `Checklist.jsx`: each location is a collapsible `<details>` section with a count like "2 / 5". Each item has a checkbox, type tag and hint. A Progress panel shows counters for each item type plus Overall.
  - `api.js`: a helper that attaches the token to every request and turns errors into readable messages
- **Tested in the browser:** register, log in, check an item (saved to the database), uncheck it (row deleted), reload (still logged in, progress kept). Error cases: duplicate username, wrong password, item that doesn't exist, non-numeric game id.

**What I learned / decided**
- **URL parameters:** `/api/games/:gameId/items` gives the code `req.params.gameId`.
- **SQL injection:** never paste user input into SQL text. `$1` placeholders send the values separately.
- **The ERD query works as planned:** `LEFT JOIN user_items … AND ui.user_id = $2` means uncollected items have no matching row, so they come back as `collected = false`.
- **Check = INSERT, uncheck = DELETE,** because a row existing means collected. `ON CONFLICT DO NOTHING` makes checking twice harmless.
- **Postgres error codes** become friendly messages: `23505` (unique) → "That username is already taken", `23503` (foreign key) → "Item not found".
- **Login security:**
  - Store a bcrypt hash, never the password.
  - Show the same message for "wrong username" and "wrong password", so attackers can't find out which usernames exist.
  - Keep `JWT_SECRET` in `.env`, off GitHub.
- **Optimistic updates:** the checkbox changes on screen immediately, then saves. If the save fails, it flips back and shows an error.
- **Edge case found while testing:** a deleted account's old token still passed `/me`. I fixed `/me` to check that the user still exists.
- The counters are calculated from the checklist data, not stored, as planned in the ERD.

**Challenges / questions**
- The token is kept in `localStorage`. That's simple but readable by any script on the page; an httpOnly cookie is safer. That's fine for a local class project, but worth knowing.
- With this session I'm ahead of schedule. I've finished the goals for 11/24, 11/30, 12/1, 12/2 and most of 12/3.

**Next steps**
- Choose and enter game #2.
- "Show next item" button.
- Styling and polish, plus testing with two users.

### 2026-11-23 — Ocarina of Time data (1.5 hr)

**What I did**
- **Tried web scraping first.** I checked each Zelda wiki's `robots.txt`, then wrote two scripts against Zeldapedia's official MediaWiki API:
  - `scraper/explore.js` searches the wiki and lists page sections, to find where the OoT data lives.
  - `scraper/fetch.js` downloads the raw wikitext for those sections.
- **The scraper didn't get usable data.** Zeldapedia's OoT Heart Piece section is a one-sentence stub, and the items page has names and icons but no locations. Since locations are what my app groups by, I switched to drafting the data by hand.
- **Drafted `db/data/oot.csv`:** 112 items across 32 locations, in playthrough order, with a `verified` column for each row.
- **Wrote `db/generate-seed.js`,** which turns the CSV into `db/seed.sql`:
  - Locations are numbered in the order they first appear, so `location_no` follows playthrough order (this is what "Show next item" will use).
  - `item_no` counts up within the game, and `sort_order` counts up within each location.
  - Added `npm run db:seed` to regenerate and load it.
- **Verified every row against guide sites:**
  - Heart Pieces: z64central.com. My draft had 34 of 36, so I added the House of Skulltula (50 tokens) and Zora's Domain torch puzzle pieces. All locations then matched, but I rewrote 21 hints that described the wrong method.
  - Bottles and 10 of 12 songs: z64central.com
  - Nocturne of Shadow and Requiem of Spirit: Zeldapedia
  - Items, equipment, upgrades, quest items, heart containers: zeldaxtreme.com
  - Great Fairy upgrades: zeldaxtreme.com's Great Fairy page
- **Result: 112 / 112 rows verified.** 36 Heart Pieces, 20 Inventory Items, 12 Songs, 12 Upgrades, 10 Quest Items, 10 Equipment, 8 Heart Containers, 4 Bottles.

**What I learned / decided**
- **Check `robots.txt` before scraping.** It's where a site says what bots may access. Several Zelda wikis block AI crawlers, and Zeldapedia allows normal scripts only through its API.
- **A scraper is only as good as the source.** The wiki had the item names but not the locations, so scraping wouldn't have saved time.
- **Keep data separate from code:** the CSV is easy to read and fix, and a script generates the SQL from it. Adding game #2 is one new CSV and one line in the script.
- **Verify, don't trust:** about 20% of my drafted hints had the right place but the wrong method (for example, the underwater Hyrule Field grotto is under the lone tree west of the Market, not near Gerudo Valley).
- Kept the Skulltula-based rewards out of scope (wallets, Stone of Agony), except the 50-token Heart Piece, because without it the counter could never reach 36 / 36.

**Challenges / questions**
- Different guide sites cover different item types, so verifying took several sources.
- Some optional capacity upgrades (Biggest Bomb Bag, Deku Seed Bag 50, stick and nut capacity) aren't in the list yet. They could be stretch additions.

**Next steps**
- API routes: `GET /games` and `GET /games/:gameId/items` (11/23 goal).
- Frontend: game list page and checklist grouped by location (11/24 goal).

### 2026-11-23 — Database schema (1.5 hr)

**What I did**
- Wrote `db/schema.sql`, turning my ERD into `CREATE TABLE` statements for all six tables.
- Wrote `games`, `users` and `item_types` myself and fixed my mistakes by running the file and reading Postgres's errors:
  - I copied the `items` columns into the `users` table by accident, and reused the name `games`.
  - Trailing commas after the last column are a syntax error.
  - `DATETIME` is MySQL. PostgreSQL uses `TIMESTAMP`.
  - Added `NOT NULL UNIQUE` to `username`, `email` and `item_types.name` so the database enforces the ❄ rules from my ERD.
- Finished `locations`, `items` and `user_items` with composite primary keys and composite foreign keys.
- Tested the rules with sample data: collecting the same item twice, pointing an item at a location that doesn't exist, duplicate location names in one game, and collecting a missing item were all blocked.
- Added `npm run db:schema` to rebuild the tables.
- Started planning the Ocarina of Time data: which item types to track, and listing locations in playthrough order.

**What I learned / decided**
- **Table order matters:** parent tables (`games`, `users`, `item_types`) have to be created before the tables whose foreign keys point to them.
- Single-column keys go on the column line (`id SERIAL PRIMARY KEY`). **Composite keys go on their own line** after the columns: `PRIMARY KEY (game_id, item_no)`.
- `SERIAL` counts up automatically, so I **don't** use it for `item_no` or `location_no`, since those restart at 1 in each game.
- `UNIQUE (game_id, name)` means "unique within each game." Kakariko can exist in OoT and in BotW, but not twice in OoT.
- The composite foreign key `(game_id, location_no) → locations` is what stops an OoT item pointing to a BotW location.
- `ON DELETE CASCADE` removes a user's progress automatically if the user is deleted.
- `DROP TABLE IF EXISTS … CASCADE` lets me rerun the schema while I develop, but it erases all data.

**Challenges / questions**
- Deciding which columns are required (`NOT NULL`). I made `password_hash` required, so every account has a password.
- OoT has a lot of collectibles (100 Gold Skulltulas alone), so I need to decide what's in the MVP.

**Next steps**
- Pick the OoT item types for the MVP.
- List OoT locations in playthrough order.
- Write `db/seed.sql` (games and item types) and `db/seed_oot.sql` (locations and items).

### 2026-11-20 — Project setup (1.0 hr)

**What I did**
- Set up the project in VS Code:
  - `client/`: React app made with Vite
  - `server/`: Express API using the `pg` library to connect to PostgreSQL
  - `docker-compose.yml`: PostgreSQL 17 running in Docker
- Added a `/api/health` route that queries the database, and a React page that calls it. The page showed **"✅ Connected!"**, which proves the frontend → API → database chain works.
- Added `npm run dev` to start the server and client together, and `npm run db` to start the database.
- Wrote setup steps in the README.

**What I learned / decided**
- My other project (Xplore) already uses port 5432 for Postgres, so this one uses **5433**.
- Vite's **proxy** forwards `/api/...` requests from the React dev server to Express, so I don't need to set up CORS.
- Secrets like the database URL go in `server/.env`, which is git-ignored. `.env.example` is the template that gets committed.

**Challenges / questions**
- I'm about 3 days behind my daily goals, so I need to catch up on data entry.

**Next steps**
- Write `db/schema.sql` from the ERD.

### 2026-11-16 — ERD design and project proposal (1.5 hr)

**What I did**
- Designed the database ERD step by step: described the app in sentences, picked out the nouns as entities, decided which ones are tables and which are columns, and worked out the relationships.
- Drew the final ERD in DrawSQL with six tables: `users`, `games`, `locations`, `item_types`, `items`, `user_items` ([docs/ERD.md](docs/ERD.md)).
- Fixed two mistakes in my first drawing: `items.item_no` wasn't marked as part of the primary key, and `user_items.game_id` pointed to `games` instead of `items`.
- Wrote the project proposal ([PROPOSAL.md](PROPOSAL.md)): purpose and goals, wireframe, system design diagram, planned API routes, and daily goals through Dec 10.
- Chose my stack: React (Vite) + Express + PostgreSQL, run locally. First games: Ocarina of Time plus one more.
- Added a stretch goal: a **"Show next item" button** that shows only the next item I haven't collected.

**What I learned / decided**
- **Each heart piece is its own item**, so items can be grouped by where they're found. The "Heart Pieces 12 / 36" counter is calculated, not stored, so it can't get out of sync.
- **Users and items are many-to-many.** A relational database needs a junction table (`user_items`) for that. A `collected` column on `items` would be shared by every user.
- **Locations belong to a game.** Kakariko in OoT and in BotW are different places.
- **Items and locations are numbered per game** (composite keys like `(game_id, item_no)`). This also means an item can't point to a location in a different game.
- **No `collected` column:** if a `user_items` row exists, the item is collected. The composite primary key prevents duplicates.
- **Item types are their own table** to prevent typos that would break the counters.
- **Normalization:** store each fact in only one place. Putting `game_id` on `user_items` is only correct because it's part of the composite key that points to `items`.
- DrawSQL draws composite foreign keys as one line per column.

**Challenges / questions**
- Deciding between global item IDs and per-game numbering. I chose per-game numbering, which means more composite keys.
- I haven't picked the second game yet.

**Next steps**
- Set up the project skeleton: Vite frontend, Express backend, local PostgreSQL.
- Write `schema.sql` from the ERD.
- When entering OoT data, number locations in **playthrough order** so `location_no` can drive the "Show next item" feature.

### 2026-11-16 — Project kickoff (1.0 hr)

**What I did**
- Chose my project: a Legend of Zelda item tracker.
- Wrote down the core idea: select a game → see its item list → check off items → progress saved in a database and loaded back when the game is opened again.
- Drafted the MVP feature list, stretch goals, a first-pass tech stack, and a simple data model (games, items, progress).
- Created the GitHub repo and this project log.

**What I learned / decided**
- The data naturally fits a relational database: one game has many items, and each item has a collected/not-collected state.
- I'll need to decide which games to include first. Starting with 1–2 games keeps the item-data entry manageable.

**Challenges / questions**
- Where to source accurate item lists for each game (wikis, guides) and how to load them into the database (seed script vs. manual entry).
- Whether to add user accounts in the MVP or keep a single-user tracker first.

**Next steps**
- Pick the first game(s) to support and gather their item lists.
- Set up the project skeleton (frontend + backend + database).
- Write a seed script for games and items.

---

<!--
Template for new entries (copy above the previous entry's divider):

### YYYY-MM-DD — Short title (X.X hr)

**What I did**
-

**What I learned / decided**
-

**Challenges / questions**
-

**Next steps**
-

Remember to update the Time Summary table, then commit and push.
-->
