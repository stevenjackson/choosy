import type { GameSummary } from '#lib/core/game';
import type { TraitChange } from '#lib/core/game-changes';
import type { GameCatalog } from '#lib/ports/games';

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
  async listGames() {
    const { results } = await db
      .prepare(
        `SELECT id, name, min_players, max_players, min_minutes, max_minutes
         FROM games ORDER BY name`
      )
      .all<GameRow>();

    return results.map((row): GameSummary => ({
      id: row.id,
      name: row.name,
      minPlayers: row.min_players,
      maxPlayers: row.max_players,
      minMinutes: row.min_minutes,
      maxMinutes: row.max_minutes
    }));
  },

  // Upserts each trait in one batch, so either every change lands or none do.
  async saveTraits(game, changes) {
    if (changes.length === 0) return;

    const upsert = db.prepare(
      `INSERT INTO game_traits (game, trait, value) VALUES (?, ?, ?)
       ON CONFLICT (game, trait) DO UPDATE SET value = excluded.value`
    );
    await db.batch(changes.map(({ trait, value }: TraitChange) => upsert.bind(game, trait, value)));
  }
});
