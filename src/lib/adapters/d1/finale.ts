import type { Finalist, Move } from '#lib/core/finale';
import type { FinaleStore } from '#lib/ports/finale';

// Round 1 and its lineup are saved in one D1 batch, which runs as a single transaction.
// The games insert only runs while round 1 doesn't exist, so a second click saves nothing.
// The round insert's changes count says whether this call started it.
export const d1FinaleStore = (
  db: D1Database
): Pick<FinaleStore, 'start' | 'recordMove' | 'forSession'> => ({
  async start(session, finalists: Finalist[], started) {
    const insertGame = db.prepare(
      `INSERT INTO finalists (session, game, source, position)
       SELECT ?, ?, ?, ?
       WHERE NOT EXISTS (SELECT 1 FROM finale_rounds WHERE session = ? AND round = 1)`
    );
    const games = finalists.map(({ game, source }, index) =>
      insertGame.bind(session, game, source, index + 1, session)
    );
    const round = db
      .prepare(
        `INSERT INTO finale_rounds (session, round, started, knife)
         VALUES (?, 1, ?, NULL)
         ON CONFLICT (session, round) DO NOTHING`
      )
      .bind(session, started);

    const results = await db.batch([...games, round]);
    return results[results.length - 1].meta.changes === 1;
  },

  // No conflict target, so it covers both rules: one move per person per round, and one save per game in round 1.
  async recordMove(session, round, { person, game, time }: Move) {
    const { meta } = await db
      .prepare(
        `INSERT INTO finale_moves (session, round, person, game, time) VALUES (?, ?, ?, ?, ?)
         ON CONFLICT DO NOTHING`
      )
      .bind(session, round, person, game, time)
      .run();
    return meta.changes === 1;
  },

  // One batch, so the round, its finalists and its moves all come from the same moment.
  async forSession(session) {
    const [rounds, finalists, moves] = await db.batch([
      db.prepare('SELECT started FROM finale_rounds WHERE session = ? AND round = 1').bind(session),
      db
        .prepare('SELECT game, source FROM finalists WHERE session = ? ORDER BY position')
        .bind(session),
      db
        .prepare(
          'SELECT person, game, time FROM finale_moves WHERE session = ? AND round = 1 ORDER BY time'
        )
        .bind(session)
    ]);

    const round = (rounds.results as { started: number }[])[0];
    if (!round) return null;
    return {
      started: round.started,
      finalists: finalists.results as Finalist[],
      moves: moves.results as Move[]
    };
  }
});
