import type { Finale, Finalist, Move } from '#lib/core/finale';

export interface FinaleStore {
  // Saves the finalists and round 1 together. False if the finale had already started.
  start(session: string, finalists: Finalist[], started: number): Promise<boolean>;
  // False if this round had already started.
  startRound(session: string, round: number, knife: string, started: number): Promise<boolean>;
  // False if the move wasn't allowed, such as a game someone else just saved.
  recordMove(session: string, move: Move): Promise<boolean>;
  // Everything needed to replay the finale. Null if it hasn't started.
  forSession(session: string): Promise<Finale | null>;
}
