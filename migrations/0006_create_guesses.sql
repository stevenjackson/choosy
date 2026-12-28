-- Guesses: one row per presented hunch. guess is the yes or no sealed in the envelope;
-- chance is how likely the app thought a Yes was, from 0 to 1.
CREATE TABLE IF NOT EXISTS guesses (
  session TEXT NOT NULL REFERENCES sessions (id),
  person TEXT NOT NULL,
  game INTEGER NOT NULL REFERENCES games (id),
  guess TEXT NOT NULL CHECK (guess IN ('yes', 'no')),
  chance REAL NOT NULL CHECK (chance >= 0 AND chance <= 1),
  time TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (session, person, game)
);
