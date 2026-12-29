import type { GameSummary } from './game';
import type { Setup } from './setup';

// What a nudge can look at: the session.
export type NudgeContext = {
  session: Setup;
};

// A hidden nudge: how far a game misses it, in steps. 0 when fine.
export type Nudge = {
  miss: (candidate: GameSummary, context: NudgeContext) => number;
};

// Every nudge that Scout and fit add up. Adding one here is the only change needed to count it.
export const NUDGES: Record<string, Nudge> = {
  players: {
    miss: (candidate, { session }) => playersMiss(candidate.recommendedMinPlayers, session.players)
  }
};

// How far a game misses every nudge, added up.
export function nudgeMiss(candidate: GameSummary, context: NudgeContext): number {
  return Object.values(NUDGES).reduce((sum, nudge) => sum + nudge.miss(candidate, context), 0);
}

// How far a game misses the session's player count, in steps. 0 when the session has at least the game's recommended minimum, or when no recommendation is set.
// Each player short is one step, so it adds up with the fact misses. It never removes a game, it only lowers the game's rank.
export function playersMiss(recommendedMinPlayers: number | undefined, players: number): number {
  if (recommendedMinPlayers === undefined) return 0;
  return Math.max(0, recommendedMinPlayers - players);
}
