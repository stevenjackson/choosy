import type { GameSummary } from './game';
import { keptAfterMiss, voteLikelihood } from './likelihood';
import { nudgeMiss } from './nudges';
import type { RecommendationInput } from './pool';
import { fitsSetup } from './setup';
import { personVotes, type Vote } from './votes';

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
// Games that miss a nudge start lower, such as one recommended for more players than the session has.
export function fitFor({ personId, session, games, votes }: RecommendationInput): Match[] {
  const own = personVotes(votes, personId);
  const weighed = games
    .filter((game) => fitsSetup(game, session))
    .map((game) => ({
      game,
      weight: own.reduce(
        (product, vote) => product * voteLikelihood(game, vote, games),
        keptAfterMiss(nudgeMiss(game, { session }))
      )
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

// How many games we'd expect to have left after this person says Yes or Nope to a game.
// The games left after each answer, averaged by how likely that answer is. Lower means we'd learn more.
export function expectedGamesLeft(input: RecommendationInput, gameId: number): number {
  const yes: Vote = {
    id: 'imagined',
    person: input.personId,
    game: gameId,
    trait: null,
    value: 'yes',
    time: new Date(0)
  };
  const afterYes: number[] = [];
  const afterNope: number[] = [];
  for (const { game, share } of fitFor(input)) {
    const chanceOfYes = voteLikelihood(game, yes, input.games);
    afterYes.push(share * chanceOfYes);
    afterNope.push(share * (1 - chanceOfYes));
  }

  return [afterYes, afterNope].reduce((sum, weights) => {
    // The weights add up to the chance of getting this answer.
    const chance = weights.reduce((total, weight) => total + weight, 0);
    if (chance === 0) return sum;
    return sum + chance * effectiveCount(weights.map((weight) => weight / chance));
  }, 0);
}

export type GroupMatch = {
  game: GameSummary;
  // How well the game suits everyone, from 0 to 1. 1 means it's every voter's best fit.
  score: number;
};

// How much the group's average counts. The rest goes to the least happy person.
const AVERAGE_WEIGHT = 0.7;

// The group's fit for every game that fits the session, best first.
// Each voter's fit is divided by their own best, so more votes don't mean more say.
// People who haven't voted are left out. With no votes at all, only the nudges set games apart.
export function groupFit(input: Omit<RecommendationInput, 'personId'>): GroupMatch[] {
  const voterIds = [...new Set(input.votes.map((vote) => vote.person))];
  // With no voters, score as one person who hasn't said anything.
  const scoresByVoter = (voterIds.length > 0 ? voterIds : ['nobody']).map((personId) => {
    const matches = fitFor({ ...input, personId });
    return new Map(matches.map(({ game, share }) => [game.id, share / matches[0].share]));
  });

  return input.games
    .filter((game) => fitsSetup(game, input.session))
    .map((game) => {
      const scores = scoresByVoter.map((byGame) => byGame.get(game.id) ?? 0);
      const average = scores.reduce((sum, score) => sum + score, 0) / scores.length;
      const lowest = Math.min(...scores);
      return { game, score: AVERAGE_WEIGHT * average + (1 - AVERAGE_WEIGHT) * lowest };
    })
    .sort((a, b) => b.score - a.score || a.game.name.localeCompare(b.game.name));
}
