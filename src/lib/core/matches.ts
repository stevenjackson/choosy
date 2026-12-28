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

// What this person seems to want, from their own votes only. Vote order doesn't matter.
export function matchesFor(input: RecommendationInput, limit = 10): Matches {
  const votes = personVotes(input.votes, input.personId);
  const votedOn = new Set(votes.map((vote) => vote.game));

  const fitting = input.games.filter((game) => fitsSetup(game, input.session));
  const weighed = fitting.map((game) => ({
    game,
    weight: votes.reduce((product, vote) => product * voteLikelihood(game, vote, input.games), 1)
  }));
  if (weighed.length === 0) return { top: [], gamesInPlay: 0 };

  const total = weighed.reduce((sum, { weight }) => sum + weight, 0);
  const matches = weighed.map(({ game, weight }) => ({ game, share: weight / total }));

  return {
    top: matches
      .filter(({ game }) => !votedOn.has(game.id))
      .sort((a, b) => b.share - a.share || a.game.name.localeCompare(b.game.name))
      .slice(0, limit),
    gamesInPlay: effectiveCount(matches.map(({ share }) => share))
  };
}
