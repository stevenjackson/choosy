import type { TeamMode, TraitName } from './traits';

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

export type Vote = {
  id: string;
  person: string;
  game: number;
  // Null for a yes/no vote on the game; set to the trait name for an answer about one of its traits.
  trait: TraitName | null;
  value: string;
  // When the vote was recorded.
  time: Date;
};

// A vote with the game it was cast on, looked up. game is undefined when that game has left the catalog.
export type GameVote = { game: GameSummary | undefined; vote: Vote };

// A game plus every vote cast on it.
export type GameCandidate = GameSummary & { votes: Vote[] };
