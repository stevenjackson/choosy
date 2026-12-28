import type { GameSummary, Vote } from './game';
import type { RecommendationInput } from './recommend';
import { fitsSetup } from './setup';
import { similarity } from './similarity';
import { traitMiss } from './traits';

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

// All starting guesses, to tune against real sessions.
// Even a game nothing like their ideal gets a Yes this often, so one vote never rules a game out.
const YES_FLOOR = 0.05;
// How much more often a game gets a Yes when it's exactly their ideal.
const YES_RANGE = 0.9;
// What a game keeps for each step it misses a trait answer by.
const KEPT_PER_MISS = 0.5;

// How well a vote is explained if this game is what the person wants. From 0 to 1.
function voteLikelihood(ideal: GameSummary, vote: Vote, games: GameSummary[]): number {
  if (vote.trait !== null) return KEPT_PER_MISS ** traitMiss(ideal, vote, games);

  const shown = games.find((game) => game.id === vote.game);
  // The game has left the catalog, so the vote can't tell us anything.
  if (!shown) return 1;
  const chanceOfYes = YES_FLOOR + YES_RANGE * similarity(ideal, shown);
  return vote.value === 'yes' ? chanceOfYes : 1 - chanceOfYes;
}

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
  const votes = input.votes.filter((vote) => vote.person === input.personId);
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
