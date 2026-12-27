import type { FactName, Format } from './facts';

export type GameSummary = {
  id: number;
  name: string;
  minPlayers: number;
  maxPlayers: number;
  minMinutes: number;
  maxMinutes: number;
  format?: Format;
};

export type Vote = {
  id: string;
  person: string;
  game: number;
  // Null for a yes/no vote on the game; set to the fact name for an answer about one of its facts.
  fact: FactName | null;
  value: string;
  // When the vote was recorded.
  time: Date;
};

// A game plus every vote cast on it.
export type GameCandidate = GameSummary & { votes: Vote[] };
