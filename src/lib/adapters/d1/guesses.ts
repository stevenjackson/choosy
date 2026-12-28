import type { Guess } from '#lib/core/guesses';
import type { GuessStore } from '#lib/ports/guesses';

export const d1GuessStore = (db: D1Database): GuessStore => ({
  async record(session, { person, game, guess, chance }) {
    await db
      .prepare('INSERT INTO guesses (session, person, game, guess, chance) VALUES (?, ?, ?, ?, ?)')
      .bind(session, person, game, guess, chance)
      .run();
  },

  async forSession(session) {
    const { results } = await db
      .prepare('SELECT person, game, guess, chance FROM guesses WHERE session = ?')
      .bind(session)
      .all<Guess>();
    return results.map(({ person, game, guess, chance }) => ({ person, game, guess, chance }));
  },

  async forPerson(session, person) {
    const { results } = await db
      .prepare(
        'SELECT person, game, guess, chance FROM guesses WHERE session = ? AND person = ? ORDER BY time, rowid'
      )
      .bind(session, person)
      .all<Guess>();
    return results.map(({ person, game, guess, chance }) => ({ person, game, guess, chance }));
  }
});
