import type { GameSummary } from './game';
import { availableOptions, type FactPrompt } from './facts';
import { estimatedMinutes, fitsSetup, type Setup } from './setup';

export type Vote = {
  id: string;
  person: string;
  game: number;
  value: string;
};

export type RecommendationInput = {
  personId: string;
  session: Setup;
  games: GameSummary[];
  votes: Vote[];
};

export type Recommendation = { game: GameSummary; facts: FactPrompt[] };

// The games this person could still be shown: they fit the session and they haven't voted on them.
export function unvotedFits({ personId, session, games, votes }: RecommendationInput): GameSummary[] {
  const voted = new Set(votes.filter((vote) => vote.person === personId).map((vote) => vote.game));
  return games.filter((game) => fitsSetup(game, session) && !voted.has(game.id));
}

// The facts to ask about a game. Options come from the pool, so they only offer games that are still there.
export function factsFor(game: GameSummary, pool: GameSummary[]): FactPrompt[] {
  const options = availableOptions('playtime', game, pool);
  return [{ fact: 'playtime', value: estimatedMinutes(game), options }];
}

export function makeRecommendation(
  input: RecommendationInput,
  random: () => number = Math.random
): Recommendation | null {
  const fitting = unvotedFits(input);
  if (fitting.length === 0) return null;
  const game = fitting[Math.floor(random() * fitting.length)];
  return { game, facts: factsFor(game, fitting) };
}
