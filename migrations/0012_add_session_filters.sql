-- The advanced filters the group turned on, as a JSON array of filter names, e.g. ["party","noDice"].
-- Existing sessions get an empty list, so nothing is filtered.

ALTER TABLE sessions ADD COLUMN filters TEXT NOT NULL DEFAULT '[]';
