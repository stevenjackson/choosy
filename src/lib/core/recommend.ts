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

export function makeRecommendation(
  { personId, session, games, votes }: RecommendationInput,
  random: () => number = Math.random
): Recommendation | null {
  const voted = new Set(votes.filter((vote) => vote.person === personId).map((vote) => vote.game));
  const fitting = games.filter((game) => fitsSetup(game, session) && !voted.has(game.id));
  if (fitting.length === 0) return null;
  const game = fitting[Math.floor(random() * fitting.length)];
  const options = availableOptions('playtime', game, fitting);
  const facts: FactPrompt[] = [{ fact: 'playtime', value: estimatedMinutes(game), options }];
  return { game, facts };
}
