-- Games: basic facts from the BG Stats import. Filled by scripts/seed-games.ts.
-- Our own traits and photos live in other tables, so re-seeding never overwrites them.

CREATE TABLE IF NOT EXISTS games (
  id INTEGER PRIMARY KEY,
  bgg_id INTEGER NOT NULL UNIQUE,
  name TEXT NOT NULL,
  min_players INTEGER NOT NULL,
  max_players INTEGER NOT NULL,
  min_minutes INTEGER NOT NULL,
  max_minutes INTEGER NOT NULL,
  min_age INTEGER NOT NULL
);
