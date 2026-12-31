import type { GameSummary } from '#lib/core/game';
import type { TraitChange } from '#lib/core/game-changes';
import { TRAITS } from '#lib/core/traits';
import type { GameCatalog } from '#lib/ports/games';

type GameRow = {
  id: number;
  name: string;
  min_players: number;
  max_players: number;
  min_minutes: number;
  max_minutes: number;
};

type TraitRow = { game: number; trait: string; value: string };

// Our own values for each game: game id -> trait name -> value.
type TraitMap = Map<number, Map<string, string>>;

const loadGames = async (db: D1Database): Promise<GameRow[]> => {
  const { results } = await db
    .prepare(
      `SELECT id, name, min_players, max_players, min_minutes, max_minutes
       FROM games ORDER BY name`
    )
    .all<GameRow>();
  return results;
};

// Our own trait values, grouped by game.
const loadTraits = async (db: D1Database): Promise<TraitMap> => {
  const { results } = await db
    .prepare(`SELECT game, trait, value FROM game_traits`)
    .all<TraitRow>();

  const traits: TraitMap = new Map();
  for (const { game, trait, value } of results) {
    const perGame = traits.get(game) ?? new Map<string, string>();
    perGame.set(trait, value);
    traits.set(game, perGame);
  }
  return traits;
};

const applyTraits = (row: GameRow, own: Map<string, string> | undefined): GameSummary => {
  const number = (trait: string, imported: number): number =>
    own?.has(trait) ? Number(own.get(trait)) : imported;

  const optionalNumber = (trait: string): number | undefined =>
    own?.has(trait) ? Number(own.get(trait)) : undefined;

  // Yes/no traits are stored as 'yes' or 'no', but 'true' and '1' also count as yes. Anything else is no.
  const flag = (trait: string): boolean | undefined =>
    own?.has(trait)
      ? ['yes', 'true', '1'].includes(own.get(trait)!.trim().toLowerCase())
      : undefined;

  return {
    id: row.id,
    name: own?.get('name') ?? row.name,
    minPlayers: number('min_players', row.min_players),
    maxPlayers: number('max_players', row.max_players),
    minMinutes: number('min_minutes', row.min_minutes),
    maxMinutes: number('max_minutes', row.max_minutes),
    teamMode: TRAITS.teamMode.values.find((value) => value === own?.get('team_mode')),
    pitch: own?.get('pitch'),
    recommendedMinPlayers: optionalNumber('recommended_min_players'),
    complexity: optionalNumber('complexity'),
    setupMinutes: optionalNumber('setup_minutes'),
    partyGame: flag('party_game'),
    dice: flag('dice'),
    meanness: optionalNumber('meanness')
  };
};

// The game_traits key for a field: camelCase to snake_case, e.g. minPlayers -> min_players.
const traitKey = (field: string): string =>
  field.replace(/[A-Z]/g, (letter) => `_${letter.toLowerCase()}`);

// The game list rarely changes, but every page load needs it and the finale polls twice a second. D1 bills for
// every row read, so each Worker instance keeps its own copy. After an edit, other instances can be this far behind.
// Holds the finished list, not a promise, because Workers can't share a request's pending work with another request.
const TEN_MINUTES = 10 * 60 * 1000;
let cached: { at: number; games: GameSummary[] } | null = null;

/** Forget the cached game list. For tests. */
export const resetGameCache = (): void => {
  cached = null;
};

// D1 is the real catalog. Local dev and e2e use the same adapter against the local D1 copy.
// cacheMs is how old a cached list this catalog accepts: 0 always reads D1, Infinity reads once per Worker instance.
export const d1GameCatalog = (db: D1Database, cacheMs = TEN_MINUTES): GameCatalog => ({
  // Every game as the app uses it: imported rows with our traits applied.
  async listGames() {
    if (cached && Date.now() - cached.at < cacheMs) return cached.games;

    const [rows, traits] = await Promise.all([loadGames(db), loadTraits(db)]);
    const games = rows.map((row) => applyTraits(row, traits.get(row.id)));
    // An empty list isn't kept, so a freshly seeded database shows up right away.
    if (games.length > 0) cached = { at: Date.now(), games };
    return games;
  },

  // Upserts each trait in one batch, so either every change lands or none do.
  async saveTraits(game, changes) {
    if (changes.length === 0) return;

    const upsert = db.prepare(
      `INSERT INTO game_traits (game, trait, value) VALUES (?, ?, ?)
       ON CONFLICT (game, trait) DO UPDATE SET value = excluded.value`
    );
    await db.batch(
      changes.map(({ trait, value }: TraitChange) => upsert.bind(game, traitKey(trait), value))
    );
    cached = null;
  }
});
