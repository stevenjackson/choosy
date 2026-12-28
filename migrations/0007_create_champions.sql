-- Champions: the one game each person sends to the finale, or their king of the hill winner. One row per person per session.
-- No game means "I'm easy". No row means they haven't chosen yet.
-- kind is where the game came from: their best match, the group's, the long shot, or the hill. Empty when there's no game.

CREATE TABLE IF NOT EXISTS champions (
  session TEXT NOT NULL REFERENCES sessions (id),
  person TEXT NOT NULL,
  game INTEGER REFERENCES games (id),
  kind TEXT CHECK (kind IN ('best', 'group', 'long-shot', 'hill')),
  time TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (session, person),
  CHECK ((game IS NULL) = (kind IS NULL))
);
