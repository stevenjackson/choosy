-- Finale moves: the game each person chose in a round. One row per person per round.
-- In round 1 it's the game they saved. In a knife round it's their latest pick, so switching replaces the row.
-- A move by the round's knife holder is the knife. Every other move is a rope.
-- time is milliseconds since 1970 from the server's clock, like finale_rounds.started.

CREATE TABLE IF NOT EXISTS finale_moves (
  session TEXT NOT NULL,
  round INTEGER NOT NULL,
  person TEXT NOT NULL,
  game INTEGER NOT NULL,
  time INTEGER NOT NULL,
  PRIMARY KEY (session, round, person),
  FOREIGN KEY (session, round) REFERENCES finale_rounds (session, round),
  FOREIGN KEY (session, game) REFERENCES finalists (session, game)
);

-- In round 1 a game can only be saved once. If two people save it together, the second is refused and keeps their save.
CREATE UNIQUE INDEX IF NOT EXISTS finale_moves_one_save ON finale_moves (session, game) WHERE round = 1;
