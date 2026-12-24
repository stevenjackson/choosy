import type { GameSummary } from '#lib/core/game';

export interface GameCatalog {
  listGames(): Promise<GameSummary[]>;
}
