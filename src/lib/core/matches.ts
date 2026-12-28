import type { GameSummary } from './game';
import { voteLikelihood } from './likelihood';
import type { RecommendationInput } from './recommend';
import { fitsSetup } from './setup';
import { personVotes } from './votes';

export type Match = {
  game: GameSummary;
  // How likely this is the kind of game the person wants, from 0 to 1.
  // Every game that fits the session shares the total of 1, including games they've voted on.
  share: number;
};

export type Matches = {
  // The best matches this person hasn't voted on, best first.
  top: Match[];
  // How many games are still in the running. Every game that fits when there are no votes, near 1 when we're sure.
  gamesInPlay: number;
};

// How many equally likely games would be this uncertain (2 to the power of the entropy).
function effectiveCount(shares: number[]): number {
  const entropy = shares.reduce(
    (sum, share) => (share > 0 ? sum - share * Math.log2(share) : sum),
    0
  );
  return 2 ** entropy;
}

// This person's fit for every game that fits the session, best first, from their own votes only.
// Includes games they've voted on. Vote order doesn't matter.
export function fitFor({ personId, session, games, votes }: RecommendationInput): Match[] {
  const own = personVotes(votes, personId);
  const weighed = games
    .filter((game) => fitsSetup(game, session))
    .map((game) => ({
      game,
      weight: own.reduce((product, vote) => product * voteLikelihood(game, vote, games), 1)
    }));
  const total = weighed.reduce((sum, { weight }) => sum + weight, 0);

  return weighed
    .map(({ game, weight }) => ({ game, share: weight / total }))
    .sort((a, b) => b.share - a.share || a.game.name.localeCompare(b.game.name));
}

// What this person seems to want: their best unvoted matches, and how sure we are.
export function matchesFor(input: RecommendationInput, limit = 10): Matches {
  const matches = fitFor(input);
  if (matches.length === 0) return { top: [], gamesInPlay: 0 };

  const votedOn = new Set(personVotes(input.votes, input.personId).map((vote) => vote.game));
  return {
    top: matches.filter(({ game }) => !votedOn.has(game.id)).slice(0, limit),
    gamesInPlay: effectiveCount(matches.map(({ share }) => share))
  };
}
