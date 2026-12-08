# Entity Relationship Diagram

## Current design (7 tables)

```mermaid
erDiagram
    users ||--o{ playthroughs : "has saves"
    games ||--o{ playthroughs : "is played in"
    games ||--o{ locations : has
    games ||--o{ items : has
    locations ||--o{ items : "contains"
    item_types ||--o{ items : "categorizes"
    playthroughs ||--o{ user_items : "collected in"
    items ||--o{ user_items : "collected as"

    users {
        int id PK
        varchar username UK
        varchar email UK
        varchar password_hash
        timestamp tokens_valid_after "sign out everywhere"
        timestamp created_at
    }
    games {
        int id PK
        varchar title UK
        varchar short_name
        int release_year
        varchar console
        varchar cover_image_url "optional, not used yet"
    }
    locations {
        int game_id PK, FK
        int location_no PK
        varchar name "unique per game"
        int sort_order "playthrough order"
    }
    item_types {
        int id PK
        varchar name UK
        varchar icon_url "optional, not used yet"
    }
    items {
        int game_id PK, FK
        int item_no PK
        int location_no FK "with game_id"
        int type_id FK
        varchar name
        varchar hint
        int sort_order "order within location"
    }
    playthroughs {
        int id PK
        int user_id FK
        int game_id FK
        varchar name "unique per user + game"
        timestamp created_at
        timestamp last_played_at
    }
    user_items {
        int playthrough_id PK, FK
        int game_id FK "with playthrough_id and with item_no"
        int item_no PK, FK
        timestamp collected_at
    }
```

The same diagram as an image, for documents that can't draw Mermaid: [erd-current.png](erd-current.png). (`schema_migrations`, which only records which migrations have run, is left out of the diagram.)

### Original design (before review)

![Original ERD, drawn in DrawSQL](erd.jpg)

*The first version, drawn in DrawSQL. It had 6 tables: progress was keyed on `(user_id, game_id, item_no)`, and locations had no `sort_order`. Both changed after peer review (see decisions 7 and 8).*

## Tables

| Table | Primary key | What it stores |
|-------|-------------|----------------|
| **users** | `id` | People using the tracker. `username` and `email` are unique. Passwords are stored only as a bcrypt hash. `tokens_valid_after` makes the API reject login tokens issued before it (sign out everywhere). |
| **games** | `id` | Each Zelda game. `title` is unique. |
| **locations** | `(game_id, location_no)` | Regions and dungeons where items are found, numbered separately in each game. `sort_order` sets the playthrough order. |
| **item_types** | `id` | Item categories (Heart Piece, Poe Soul, Gold Skulltula…), shared by every game. |
| **items** | `(game_id, item_no)` | Every individual collectible, numbered separately in each game. Each one belongs to a location and a type. |
| **playthroughs** | `id` | A save file: one user's run of one game, like "Main" or "Randomizer". `(user_id, game_id, name)` is unique. |
| **user_items** | `(playthrough_id, item_no)` | Which items are collected in each save. |

## Relationships

| Relationship | Cardinality | Foreign key |
|--------------|-------------|-------------|
| games → locations | 1 to many | `locations.game_id` → `games.id` |
| games → items | 1 to many | `items.game_id` → `games.id` |
| locations → items | 1 to many | `items.(game_id, location_no)` → `locations.(game_id, location_no)` |
| item_types → items | 1 to many | `items.type_id` → `item_types.id` |
| users → playthroughs | 1 to many | `playthroughs.user_id` → `users.id` |
| games → playthroughs | 1 to many | `playthroughs.game_id` → `games.id` |
| playthroughs → user_items | 1 to many | `user_items.(playthrough_id, game_id)` → `playthroughs.(id, game_id)` |
| items → user_items | 1 to many | `user_items.(game_id, item_no)` → `items.(game_id, item_no)` |

Saves and items have a **many-to-many** relationship: one save collects many items, and one item is collected in many saves. The `user_items` junction table resolves it.

> **Note:** DrawSQL draws one line per column, so in the original image composite foreign keys show up as two lines. For example, the two lines from `user_items` to `items` are one relationship: `(game_id, item_no)`.

## Design decisions

1. **Every heart piece is its own item.** Each item has its own location, so the checklist can be grouped by where items are found and shows exactly which ones are missing.
2. **Counters are calculated, not stored.** The "Heart Pieces: 12 / 45" counter counts the collected items of that type. Storing the count separately could get out of sync with the checkboxes.
3. **Locations belong to a game.** Kakariko Village in Ocarina of Time and in Twilight Princess are different places with different items, so each location row is tied to a game.
4. **Items and locations are numbered per game.** Item numbers restart at 1 in each game, so an item is identified by `(game_id, item_no)`. Because `items` uses the same `game_id` column for its game and its location, an item can't point to a location in a different game.
5. **`user_items` has no `collected` column.** If a row exists, the item is collected. Checking a box inserts a row (`ON CONFLICT DO NOTHING`, so a double click is harmless), and unchecking deletes it. The primary key stops the same item being recorded twice in one save.
6. **Item types are a table, not free text.** Choosing from a fixed list prevents typos like "Heart piece" vs "Heart Piece" that would break the counters.
7. **Progress belongs to a save, not directly to a user** *(added after review)*. With progress keyed on `(user, game)`, starting a second run meant unchecking everything. The `playthroughs` table sits between users and `user_items`, so each save has its own checklist. `user_items` reuses the composite-key idea from decision 4: its `game_id` is part of both foreign keys, `(playthrough_id, game_id) → playthroughs(id, game_id)` and `(game_id, item_no) → items`. So an Ocarina of Time item can never be checked off in a Twilight Princess save. `playthroughs` has `UNIQUE (id, game_id)` so it can be the target of that foreign key.
8. **Order is separate from identity** *(added after review)*. `location_no` used to be both part of the key and the playthrough order, so moving a location would have meant changing keys. Now `locations.sort_order` controls the order and `location_no` only identifies the location.

## Changing the schema

Changes to a live database go in `db/migrations/` as numbered SQL files, and `npm run db:migrate` applies each one once, inside a transaction. `001_location_sort_order.sql` and `002_playthroughs.sql` made the two changes above without losing any accounts or progress; in `002`, everyone's existing checklist became a save called "Main". `003_tokens_valid_after.sql` added the column behind "sign out everywhere". `db/schema.sql` always matches the current design for fresh installs.

## How the features use the design

| Feature | How it works |
|---------|--------------|
| Click a game → see its items grouped by location | Select `items` joined to `locations` where `game_id` matches, ordered by `locations.sort_order`, then `items.sort_order` |
| Show which items I've collected | `LEFT JOIN user_items` on `playthrough_id`, `game_id` and `item_no`. Items with no matching row are unchecked. |
| Check / uncheck an item | Insert / delete a `user_items` row for the current save |
| Heart Piece counter | Count the save's `user_items` rows whose item type is "Heart Piece", out of all Heart Piece items in that game |
| Separate progress per user and per save | `user_items` is keyed on `playthrough_id`, and every API route checks that the save belongs to the logged-in user |
| Game list progress | For each game, the user's save with the latest `last_played_at` (`SELECT DISTINCT ON (game_id)`) |
