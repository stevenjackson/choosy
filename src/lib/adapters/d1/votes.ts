import type { Vote } from '#lib/core/votes';
import type { VoteStore } from '#lib/ports/votes';

// Each vote gets a UUID made here. Yes/no votes are kind 'game' with no fact, so value holds the choice.
export const d1VoteStore = (db: D1Database): VoteStore => ({
  async record({ session, person, game, choice }) {
    await db
      .prepare(
        'INSERT INTO votes (id, session, person, game, fact, value) VALUES (?, ?, ?, ?, NULL, ?)'
      )
      .bind(crypto.randomUUID(), session, person, game, choice)
      .run();
  },

  async recordPreference({ session, person, game, trait, value }) {
    await db
      .prepare(
        'INSERT INTO votes (id, session, person, game, fact, value) VALUES (?, ?, ?, ?, ?, ?)'
      )
      .bind(crypto.randomUUID(), session, person, game, trait, value)
      .run();
  },

  async forSession(session) {
    const { results } = await db
      .prepare(
        'SELECT id, person, game, fact AS trait, value, time FROM votes WHERE session = ? ORDER BY time, rowid'
      )
      .bind(session)
      .all<Omit<Vote, 'time'> & { time: string }>();
    // SQLite's CURRENT_TIMESTAMP is UTC with no zone marker, so write it as ISO UTC before parsing.
    return results.map((row) => ({ ...row, time: new Date(row.time.replace(' ', 'T') + 'Z') }));
  }
});
