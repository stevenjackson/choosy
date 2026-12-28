import type { ChampionStore } from '#lib/ports/champions';

// One row per person per session. Picking again replaces the earlier row. A null pick stores "I'm easy".
export const d1ChampionStore = (db: D1Database): ChampionStore => ({
  async record(session, person, pick) {
    await db
      .prepare(
        `INSERT INTO champions (session, person, game, kind) VALUES (?, ?, ?, ?)
         ON CONFLICT (session, person) DO UPDATE SET
           game = excluded.game,
           kind = excluded.kind,
           time = CURRENT_TIMESTAMP`
      )
      .bind(session, person, pick?.game ?? null, pick?.kind ?? null)
      .run();
  }
});
