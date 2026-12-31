import type { Finalist, Move, Round } from '#lib/core/finale';
import type { FinaleStore } from '#lib/ports/finale';

// Round 1 and its lineup are saved in one D1 batch, which runs as a single transaction.
// The games insert only runs while round 1 doesn't exist, so a second click saves nothing.
// The round insert's changes count says whether this call started it.
export const d1FinaleStore = (db: D1Database): FinaleStore => ({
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

  // The first click wins: a second one adds nothing, so its knife holder is never used.
  async startRound(session, round, knife, started) {
    const { meta } = await db
      .prepare(
        `INSERT INTO finale_rounds (session, round, started, knife) VALUES (?, ?, ?, ?)
         ON CONFLICT (session, round) DO NOTHING`
      )
      .bind(session, round, started, knife)
      .run();
    return meta.changes === 1;
  },

  // One move per person per round. In a knife round a new pick replaces the old one, unless the old one is later.
  // In round 1 a save can't change, and the last clause refuses a second save on the same game.
  async recordMove(session, round, { person, game, time }: Move) {
    const { meta } = await db
      .prepare(
        `INSERT INTO finale_moves (session, round, person, game, time) VALUES (?, ?, ?, ?, ?)
         ON CONFLICT (session, round, person) DO UPDATE SET game = excluded.game, time = excluded.time
           WHERE finale_moves.round > 1 AND excluded.time >= finale_moves.time
         ON CONFLICT DO NOTHING`
      )
      .bind(session, round, person, game, time)
      .run();
    return meta.changes === 1;
  },

  // One batch, so the rounds, the finalists and the moves all come from the same moment.
  async forSession(session) {
    const [rounds, finalists, moves] = await db.batch([
      db
        .prepare('SELECT round, started, knife FROM finale_rounds WHERE session = ? ORDER BY round')
        .bind(session),
      db
        .prepare('SELECT game, source FROM finalists WHERE session = ? ORDER BY position')
        .bind(session),
      db
        .prepare(
          'SELECT round, person, game, time FROM finale_moves WHERE session = ? ORDER BY time'
        )
        .bind(session)
    ]);

    if (!rounds.results.length) return null;

    const roundRows = rounds.results as (Omit<Round, 'moves'> & { round: number })[];
    const moveRows = moves.results as (Move & { round: number })[];
    return {
      finalists: finalists.results as Finalist[],
      rounds: roundRows.map(({ round, started, knife }) => ({
        started,
        knife,
        moves: moveRows
          .filter((move) => move.round === round)
          .map(({ person, game, time }) => ({ person, game, time }))
      }))
    };
  }
});
