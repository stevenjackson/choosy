import { gameLabels, type TeamMode } from './traits';
import { estimatedMinutes, timeLabel } from './setup';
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
  // Our own trait values as text, by trait name, e.g. { dice: 'yes' }. A trait with no value is absent.
  // Temporary: the plan is to mark every trait as a normal field, rather than keeping this map beside the imported values.
  tags?: Record<string, string>;
};

// A vote with the game it was cast on, looked up. game is undefined when that game has left the catalog.
export type GameVote = { game: GameSummary | undefined; vote: Vote };

// "45 min, Medium, Free-for-all." Missing complexity or team mode reads as the trait's default.
export function gameFacts(game: GameSummary): string {
  const { rules, mode } = gameLabels(game);
  return `${timeLabel(Math.round(estimatedMinutes(game)))}, ${rules}, ${mode}.`;
}
