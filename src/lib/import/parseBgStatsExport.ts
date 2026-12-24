export type Game = {
  bggId: number;
  name: string;
  minPlayers: number;
  maxPlayers: number;
  minMinutes: number;
  maxMinutes: number;
  minAge: number;
};

export type RawGame = {
  name: string;
  bggId: number;
  minPlayerCount: number;
  maxPlayerCount: number;
  minPlayTime: number;
  maxPlayTime: number;
  minAge: number;
  isBaseGame: number;
  copies: { statusOwned: boolean }[];
};

export function parseGame(raw: RawGame): Game {
  return {
    bggId: raw.bggId,
    name: raw.name,
    minPlayers: raw.minPlayerCount,
    maxPlayers: raw.maxPlayerCount,
    minMinutes: raw.minPlayTime,
    maxMinutes: raw.maxPlayTime,
    minAge: raw.minAge
  };
}

export function parseBgStatsExport(exportFile: { games?: RawGame[] }): Game[] {
  const games = (exportFile.games ?? []).filter(
    (game) => game.isBaseGame === 1 && game.copies.some((copy) => copy.statusOwned)
  );

  if (games.length === 0) {
    throw new Error('BG Stats export has no games');
  }

  return games.map(parseGame);
}
