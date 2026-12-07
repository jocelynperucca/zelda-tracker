DROP TABLE IF EXISTS games CASCADE;

CREATE TABLE games (
  id              SERIAL PRIMARY KEY,
  title           VARCHAR(100) NOT NULL UNIQUE,
  short_name      VARCHAR(10),
  release_year    INTEGER,
  console         VARCHAR(50),
  cover_image_url VARCHAR(255)
);

DROP TABLE IF EXISTS users CASCADE;

CREATE TABLE users (
  id           SERIAL PRIMARY KEY,
  username     VARCHAR(50) NOT NULL UNIQUE,
  email        VARCHAR(255) NOT NULL UNIQUE,
  password_hash VARCHAR(255) NOT NULL,
  created_at    TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  tokens_valid_after TIMESTAMP   -- login tokens issued before this are rejected ("sign out everywhere")
);

DROP TABLE IF EXISTS item_types CASCADE;

CREATE TABLE item_types (
  id               SERIAL PRIMARY KEY,
  name             VARCHAR(50) NOT NULL UNIQUE,
  icon_url         VARCHAR(255)
);

-- ============================================================
-- Tables below use COMPOSITE keys (numbered per game)
-- ============================================================

DROP TABLE IF EXISTS locations CASCADE;

CREATE TABLE locations (
  game_id      INTEGER      NOT NULL,
  location_no  INTEGER      NOT NULL,   -- identifies the location within its game (part of the key)
  name         VARCHAR(100) NOT NULL,
  sort_order   INTEGER      NOT NULL DEFAULT 0,  -- PLAYTHROUGH order (used by "Show next item"), kept
                                                 -- separate from the key so reordering never touches keys

  PRIMARY KEY (game_id, location_no),
  UNIQUE (game_id, name),               -- no two locations with the same name in one game
  FOREIGN KEY (game_id) REFERENCES games(id) ON DELETE CASCADE
);

DROP TABLE IF EXISTS items CASCADE;

CREATE TABLE items (
  game_id      INTEGER      NOT NULL,
  item_no      INTEGER      NOT NULL,   -- 1, 2, 3... restarts in each game
  location_no  INTEGER      NOT NULL,
  type_id      INTEGER      NOT NULL,
  name         VARCHAR(100) NOT NULL,
  hint         VARCHAR(255),
  sort_order   INTEGER      NOT NULL DEFAULT 0,  -- order within its location

  PRIMARY KEY (game_id, item_no),
  FOREIGN KEY (game_id) REFERENCES games(id) ON DELETE CASCADE,
  -- Composite FK: game_id is shared, so an item can only point to a location IN THE SAME GAME
  FOREIGN KEY (game_id, location_no) REFERENCES locations(game_id, location_no),
  FOREIGN KEY (type_id) REFERENCES item_types(id)
);

DROP TABLE IF EXISTS playthroughs CASCADE;

-- A save file: one user can have several playthroughs of the same game
-- (e.g. "100% run" and "Randomizer"), each with its own checklist.
CREATE TABLE playthroughs (
  id             SERIAL      PRIMARY KEY,
  user_id        INTEGER     NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  game_id        INTEGER     NOT NULL REFERENCES games(id) ON DELETE CASCADE,
  name           VARCHAR(40) NOT NULL,
  created_at     TIMESTAMP   DEFAULT CURRENT_TIMESTAMP,
  last_played_at TIMESTAMP   DEFAULT CURRENT_TIMESTAMP,  -- the game list shows the most recent one

  UNIQUE (user_id, game_id, name),   -- no two saves with the same name for one game
  UNIQUE (id, game_id)               -- target for user_items' composite foreign key below
);

DROP TABLE IF EXISTS user_items CASCADE;

-- A row here means "this item is collected in this playthrough". No row = not collected.
CREATE TABLE user_items (
  playthrough_id INTEGER   NOT NULL,
  game_id        INTEGER   NOT NULL,
  item_no        INTEGER   NOT NULL,
  collected_at   TIMESTAMP DEFAULT CURRENT_TIMESTAMP,

  PRIMARY KEY (playthrough_id, item_no),   -- can't collect the same item twice in one save
  -- Composite FKs share game_id, so an item can only be collected in a save OF THE SAME GAME
  FOREIGN KEY (playthrough_id, game_id) REFERENCES playthroughs(id, game_id) ON DELETE CASCADE,
  FOREIGN KEY (game_id, item_no) REFERENCES items(game_id, item_no) ON DELETE CASCADE
);

-- schema.sql already includes every migration in db/migrations/, so a fresh
-- database starts with them marked as applied (see db/migrate.js).
DROP TABLE IF EXISTS schema_migrations;
CREATE TABLE schema_migrations (
  name       VARCHAR(100) PRIMARY KEY,
  applied_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);
INSERT INTO schema_migrations (name) VALUES
  ('001_location_sort_order.sql'),
  ('002_playthroughs.sql'),
  ('003_tokens_valid_after.sql');
