-- Finale rounds: one row per round started.
-- The first click starts a round for everyone. The primary key stops a second click from starting it again.
-- started is milliseconds since epoch
-- knife is a personID. Empty in round 1.

CREATE TABLE IF NOT EXISTS finale_rounds (
  session TEXT NOT NULL REFERENCES sessions (id),
  round INTEGER NOT NULL,
  started INTEGER NOT NULL,
  knife TEXT,
  PRIMARY KEY (session, round)
);
