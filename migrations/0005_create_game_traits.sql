-- Game traits: our own values for a game, e.g. game 12, trait 'max_players', value '6'.
-- Our values win over the imported games row, and a re-import never touches this table.
-- value is TEXT so one table can hold numbers and words; the app parses it per trait.
-- A trait row exists only when we've set it. No row means "use the imported value".

CREATE TABLE IF NOT EXISTS game_traits (
  game INTEGER NOT NULL REFERENCES games (id),
  trait TEXT NOT NULL,
  value TEXT NOT NULL,
  PRIMARY KEY (game, trait)
);
