import type { GameCandidate, GameSummary } from './game';
import { fitsSetup, type Setup } from './setup';
import { gameVotes, personVotes, type Vote } from './votes';

// What every round and score works from: one person, the session, every game, and everyone's votes.
export type RecommendationInput = {
  personId: string;
  session: Setup;
  games: GameSummary[];
  votes: Vote[];
};

// Every game that fits the session, with the votes cast on it.
export function fits({ session, games, votes }: RecommendationInput): GameCandidate[] {
  return games
    .filter((game) => fitsSetup(game, session))
    .map((game) => ({ ...game, votes: gameVotes(votes, game.id) }));
}

// The games this person could still be shown: they fit the session and they haven't voted on them.
export function unvotedFits(input: RecommendationInput): GameCandidate[] {
  return fits(input).filter((game) => personVotes(game.votes, input.personId).length === 0);
}
