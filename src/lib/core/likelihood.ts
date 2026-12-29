import type { GameSummary } from './game';
import type { Vote } from './votes';
import { similarity } from './similarity';
import { traitMiss } from './traits';

// All starting guesses, to tune against real sessions.
// Even a game nothing like their ideal gets a Yes this often, so one vote never rules a game out.
const YES_FLOOR = 0.05;
// How much more often a game gets a Yes when it's exactly their ideal.
const YES_RANGE = 0.9;
// What a game keeps for each step it misses a trait answer or a nudge by.
const KEPT_PER_MISS = 0.5;

// How much of its score a game keeps after missing by this many steps. From 0 to 1.
export function keptAfterMiss(steps: number): number {
  return KEPT_PER_MISS ** steps;
}

// How well a vote is explained if this game is what the person wants. From 0 to 1.
export function voteLikelihood(ideal: GameSummary, vote: Vote, games: GameSummary[]): number {
  if (vote.trait !== null) return keptAfterMiss(traitMiss(ideal, vote, games));

  const shown = games.find((game) => game.id === vote.game);
  // The game has left the catalog, so the vote can't tell us anything.
  if (!shown) return 1;
  const chanceOfYes = YES_FLOOR + YES_RANGE * similarity(ideal, shown);
  return vote.value === 'yes' ? chanceOfYes : 1 - chanceOfYes;
}
