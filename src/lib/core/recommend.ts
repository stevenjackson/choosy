import type { GameSummary } from './game';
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

export type Format = 'co-op' | 'free-for-all' | 'teams';

export type FactPrompt =
  | { fact: 'playtime'; value: number; options: ('shorter' | 'longer')[] }
  | { fact: 'format'; value: Format; options: Format[] };

export type Recommendation = { game: GameSummary; facts: FactPrompt[] };

export function makeRecommendation(
  { personId, session, games, votes }: RecommendationInput,
  random: () => number = Math.random
): Recommendation | null {
  const voted = new Set(votes.filter((vote) => vote.person === personId).map((vote) => vote.game));
  const fitting = games.filter((game) => fitsSetup(game, session) && !voted.has(game.id));
  if (fitting.length === 0) return null;
  const game = fitting[Math.floor(random() * fitting.length)];
  const playtime: FactPrompt = {
    fact: 'playtime',
    value: estimatedMinutes(game),
    options: ['shorter', 'longer']
  };
  return { game, facts: [playtime] };
}
