import type { GameCatalog, GameSummary } from '#lib/ports/games';

type GameRow = {
  id: number;
  name: string;
  min_players: number;
  max_players: number;
  min_minutes: number;
  max_minutes: number;
};

// D1 is the real catalog. Local dev and e2e use the same adapter against the local D1 copy.
export const d1GameCatalog = (db: D1Database): GameCatalog => ({
  async randomGame() {
    const row = await db
      .prepare(
        `SELECT id, name, min_players, max_players, min_minutes, max_minutes
         FROM games ORDER BY RANDOM() LIMIT 1`
      )
      .first<GameRow>();
    if (!row) return null;

    const game: GameSummary = {
      id: row.id,
      name: row.name,
      minPlayers: row.min_players,
      maxPlayers: row.max_players,
      minMinutes: row.min_minutes,
      maxMinutes: row.max_minutes
    };
    return game;
  }
});
