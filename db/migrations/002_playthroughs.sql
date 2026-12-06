-- Review feedback: progress was keyed on (user, game), so a second save or a
-- randomizer run meant unchecking everything. Add a playthroughs table
-- between users and user_items.

CREATE TABLE playthroughs (
  id             SERIAL      PRIMARY KEY,
  user_id        INTEGER     NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  game_id        INTEGER     NOT NULL REFERENCES games(id) ON DELETE CASCADE,
  name           VARCHAR(40) NOT NULL,
  created_at     TIMESTAMP   DEFAULT CURRENT_TIMESTAMP,
  last_played_at TIMESTAMP   DEFAULT CURRENT_TIMESTAMP,
  UNIQUE (user_id, game_id, name),
  UNIQUE (id, game_id)
);

-- Everyone's existing progress becomes a save called "Main".
INSERT INTO playthroughs (user_id, game_id, name, created_at, last_played_at)
SELECT user_id, game_id, 'Main', MIN(collected_at), MAX(collected_at)
FROM user_items
GROUP BY user_id, game_id;

-- Point each collected item at its new save instead of at the user.
ALTER TABLE user_items ADD COLUMN playthrough_id INTEGER;

UPDATE user_items ui
SET playthrough_id = p.id
FROM playthroughs p
WHERE p.user_id = ui.user_id AND p.game_id = ui.game_id;

ALTER TABLE user_items DROP CONSTRAINT user_items_pkey;
ALTER TABLE user_items DROP COLUMN user_id;   -- also drops its foreign key to users
ALTER TABLE user_items ALTER COLUMN playthrough_id SET NOT NULL;
ALTER TABLE user_items ADD PRIMARY KEY (playthrough_id, item_no);
ALTER TABLE user_items ADD FOREIGN KEY (playthrough_id, game_id)
  REFERENCES playthroughs(id, game_id) ON DELETE CASCADE;
