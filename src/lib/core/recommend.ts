import type { Person } from './person';
import type { GameSummary } from './game';
import { fitsSetup, type Setup } from './setup';

// Everything a recommendation depends on. New inputs (votes, what the person knows) are added as new fields.
export type RecommendationInput = {
  person: Person;
  session: Setup;
  games: GameSummary[];
};

// Next game to suggest for this person in this session. Only games that fit the session are considered.
// For now the pick is random. Later it will use everyone's votes.
export function makeRecommendation(
  { session, games }: RecommendationInput,
  random: () => number = Math.random
): GameSummary | null {
  const fitting = games.filter((game) => fitsSetup(game, session));
  if (fitting.length === 0) return null;
  return fitting[Math.floor(random() * fitting.length)];
}
