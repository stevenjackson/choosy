-- People: anyone who votes. Id is a UUID made by the app, so one person can use several devices.
-- New visitors get a generated alias as their name. Email is optional and only used to look people up.

CREATE TABLE IF NOT EXISTS people (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  email TEXT UNIQUE
);
