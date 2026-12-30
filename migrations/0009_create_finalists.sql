-- Finalists: the games in the finale, saved once when round 1 starts, so late votes can't change a finale that's running.
-- One row per game, however many people sent it. Who sent it comes from champions.
-- source is why the game is a finalist: someone's champion, the wildcard, or the house pick.
-- position is when the game comes up in round 1, starting at 1.

CREATE TABLE IF NOT EXISTS finalists (
  session TEXT NOT NULL REFERENCES sessions (id),
  game INTEGER NOT NULL REFERENCES games (id),
  source TEXT NOT NULL CHECK (source IN ('champion', 'wildcard', 'house')),
  position INTEGER NOT NULL,
  PRIMARY KEY (session, game),
  UNIQUE (session, position)
);
