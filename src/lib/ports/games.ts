import type { GameSummary } from '#lib/core/game';
import type { TraitChange } from '#lib/core/game-changes';

export interface GameCatalog {
  listGames(): Promise<GameSummary[]>;
  saveTraits(game: number, changes: TraitChange[]): Promise<void>;
}
