-- Votes: one row per thing a person said during a session. Scores are never stored; they're computed from these rows.
-- Undo sets undone = 1 instead of deleting, so the history stays intact.
-- person is a people.id. A vote on the whole game has no fact, e.g. value 'yes'.
-- A vote on one fact about the game names it, e.g. fact 'meanness', value 'nicer'.

CREATE TABLE IF NOT EXISTS votes (
  id TEXT PRIMARY KEY,
  session TEXT NOT NULL REFERENCES sessions (id),
  person TEXT NOT NULL,
  game INTEGER NOT NULL REFERENCES games (id),
  fact TEXT,
  value TEXT NOT NULL,
  time TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  undone INTEGER NOT NULL DEFAULT 0 CHECK (undone IN (0, 1))
);

-- Finds the games a person has already voted on in a session, so they aren't shown again.
CREATE INDEX IF NOT EXISTS votes_session_person_game ON votes (session, person, game);
