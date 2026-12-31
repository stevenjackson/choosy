-- The game the group picked to play this session, and when they picked it.
-- Both stay NULL until someone clicks "We're playing this". chosen_at is a timestamp like sessions.created_at.

ALTER TABLE sessions ADD COLUMN chosen_game_id INTEGER REFERENCES games (id);
ALTER TABLE sessions ADD COLUMN chosen_at TEXT;
