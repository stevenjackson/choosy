import type { FilterName, Setup } from '#lib/core/setup';
import type { SessionStore } from '#lib/ports/sessions';

type SessionRow = {
  id: string;
  players: number;
  minutes: number;
  filters: string;
  chosen_game_id: number | null;
};

// Filters are stored as a JSON array of names. Only our own writes reach this column, so reading it back needs no checks.
const encodeFilters = (setup: Setup): string => JSON.stringify(setup.filters ?? []);
const decodeFilters = (text: string): FilterName[] => JSON.parse(text) as FilterName[];

// Sessions stay current for this many minutes after they're created. SQLite compares this text with CURRENT_TIMESTAMP's UTC format.
// Number() keeps the value numeric, so nothing but a number reaches the SQL text.
const currentWindow = (minutes: number) => `datetime('now', '-${Number(minutes)} minutes')`;

// Ids are UUIDs made here, so session links can't be guessed. created_at fills in by default.
export const d1SessionStore = (db: D1Database, windowMinutes = 180): SessionStore => ({
  async create(setup: Setup) {
    const id = crypto.randomUUID();
    await db
      .prepare('INSERT INTO sessions (id, players, minutes, filters) VALUES (?, ?, ?, ?)')
      .bind(id, setup.players, setup.minutes, encodeFilters(setup))
      .run();
    return id;
  },

  // One statement, so two people starting at once can't both pass the check.
  // With no current session, COALESCE falls back to openedWith and the check passes.
  async start(setup: Setup, openedWith: string | null) {
    await db
      .prepare(
        `INSERT INTO sessions (id, players, minutes, filters)
         SELECT ?1, ?2, ?3, ?5
         WHERE COALESCE(
           (SELECT id FROM sessions
            WHERE created_at >= ${currentWindow(windowMinutes)}
            ORDER BY created_at DESC, id DESC LIMIT 1),
           ?4
         ) IS ?4`
      )
      .bind(crypto.randomUUID(), setup.players, setup.minutes, openedWith, encodeFilters(setup))
      .run();
  },

  async current() {
    const row = await db
      .prepare(
        `SELECT id, players, minutes, filters, chosen_game_id FROM sessions
         WHERE created_at >= ${currentWindow(windowMinutes)}
         ORDER BY created_at DESC, id DESC LIMIT 1`
      )
      .first<SessionRow>();
    return row
      ? {
          id: row.id,
          players: row.players,
          minutes: row.minutes,
          filters: decodeFilters(row.filters),
          chosenGameId: row.chosen_game_id
        }
      : null;
  },

  async choose(sessionId: string, gameId: number) {
    await db
      .prepare('UPDATE sessions SET chosen_game_id = ?, chosen_at = CURRENT_TIMESTAMP WHERE id = ?')
      .bind(gameId, sessionId)
      .run();
  }
});
