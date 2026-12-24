-- Sessions: one per "Start" on the setup page. Stores the setup it began with.
-- "Current" means the most recent by created_at, so people don't need an id to find it.
-- The id is a UUID made by the app (crypto.randomUUID), so session URLs can't be guessed.

CREATE TABLE IF NOT EXISTS sessions (
  id TEXT PRIMARY KEY,
  players INTEGER NOT NULL,
  minutes INTEGER NOT NULL,
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS sessions_created_at ON sessions (created_at, id);
