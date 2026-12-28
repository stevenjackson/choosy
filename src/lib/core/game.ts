import type { TeamMode } from './traits';
import type { Vote } from './votes';

export type GameSummary = {
  id: number;
  name: string;
  minPlayers: number;
  maxPlayers: number;
  minMinutes: number;
  maxMinutes: number;
  teamMode?: TeamMode;
  pitch?: string;
  recommendedMinPlayers?: number;
  complexity?: number;
};

// A vote with the game it was cast on, looked up. game is undefined when that game has left the catalog.
export type GameVote = { game: GameSummary | undefined; vote: Vote };

// A game plus every vote cast on it.
export type GameCandidate = GameSummary & { votes: Vote[] };
