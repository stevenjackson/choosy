import type { Person } from './person';
import type { GameSummary } from './game';
import { fitsSetup, type Setup } from './setup';

export type Vote = {
  id: string;
  person: string;
  game: number;
  value: string;
};

export type RecommendationInput = {
  person: Person;
  session: Setup;
  games: GameSummary[];
  votes: Vote[];
};

export function makeRecommendation(
  { person, session, games, votes }: RecommendationInput,
  random: () => number = Math.random
): GameSummary | null {
  const voted = new Set(
    votes.filter((vote) => vote.person === person.id).map((vote) => vote.game)
  );
  const fitting = games.filter((game) => fitsSetup(game, session) && !voted.has(game.id));
  if (fitting.length === 0) return null;
  return fitting[Math.floor(random() * fitting.length)];
}
