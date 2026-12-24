export type GameSummary = {
  id: number;
  name: string;
  minPlayers: number;
  maxPlayers: number;
  minMinutes: number;
  maxMinutes: number;
};

export interface GameCatalog {
  /** A random game from the catalog, or null when the catalog is empty. */
  randomGame(): Promise<GameSummary | null>;
}
