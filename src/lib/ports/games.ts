export type GameSummary = {
  id: number;
  name: string;
  minPlayers: number;
  maxPlayers: number;
  minMinutes: number;
  maxMinutes: number;
};

export interface GameCatalog {
  listGames(): Promise<GameSummary[]>;
}
