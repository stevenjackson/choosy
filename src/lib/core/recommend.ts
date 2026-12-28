import type { GameCandidate, GameSummary, Vote } from './game';
import { fitsSetup, type Setup } from './setup';
import { gameTraits, alternateOptions, traitMiss, type TraitPrompt } from './traits';
import { NUDGES } from './nudges';

export type RecommendationInput = {
  personId: string;
  session: Setup;
  games: GameSummary[];
  votes: Vote[];
};

// The games this person could still be shown: they fit the session and they haven't voted on them.
export function unvotedFits(input: RecommendationInput): GameCandidate[] {
  return fits(input).filter((game) => !game.votes.some((vote) => vote.person === input.personId));
}

export function fits({ session, games, votes }: RecommendationInput): GameCandidate[] {
  return games
    .filter((game) => fitsSetup(game, session))
    .map((game) => ({ ...game, votes: votes.filter((vote) => vote.game === game.id) }));
}

// TODO recommendedTraitsFor to keep list at 3ish
export function traitsFor(game: GameSummary, input: RecommendationInput): TraitPrompt[] {
  const pool = fits(input);
  const notVoted = (candidate: GameCandidate) =>
    !candidate.votes.some((vote) => vote.person === input.personId);

  const traits: TraitPrompt[] = [];
  for (const { trait, value } of gameTraits(game)) {
    // How many games each offered answer would move toward, and how many of those are unvoted.
    const options = alternateOptions(trait, game).map(({ value: answer, matches }) => {
      const fitting = pool.filter(matches);
      const left = fitting.filter(notVoted);
      return { value: answer, fits: fitting.length, left: left.length };
    });
    traits.push({ trait, value, options } as TraitPrompt);
  }
  return traits;
}

// This person's votes, oldest first.
function ownVotes({ personId, votes }: RecommendationInput): Vote[] {
  return votes
    .filter((vote) => vote.person === personId)
    .sort((a, b) => a.time.getTime() - b.time.getTime());
}

// How far a game misses the given trait answers, added up.
function answerMiss(candidate: GameSummary, votes: Vote[], input: RecommendationInput): number {
  return votes.reduce((sum, vote) => sum + traitMiss(candidate, vote, input.games), 0);
}

// How far a game misses all of this person's trait answers, plus every nudge.
function totalMiss(candidate: GameSummary, votes: Vote[], input: RecommendationInput): number {
  return (
    answerMiss(candidate, votes, input) +
    Object.values(NUDGES).reduce((sum, nudge) => sum + nudge.miss(candidate, input), 0)
  );
}

// Every game this person could be shown next, best tier first. Games in the same tier are equally good.
// Missing the latest vote by less always wins; the total miss across all their votes breaks ties.
// Compares two miss lists position by position. Lower comes first. A missing position counts as 0.
function compareMisses(a: number[], b: number[]): number {
  for (let i = 0; i < Math.max(a.length, b.length); i++) {
    const diff = (a[i] ?? 0) - (b[i] ?? 0);
    if (diff !== 0) return diff;
  }
  return 0;
}

export function recommendationTiers(input: RecommendationInput): GameCandidate[][] {
  const mine = ownVotes(input);
  const latest = mine.slice(-1);
  const scored = unvotedFits(input)
    .map((game) => ({
      game,
      misses: [answerMiss(game, latest, input), totalMiss(game, mine, input)]
    }))
    .sort((a, b) => compareMisses(a.misses, b.misses));

  // Sorted, so equal miss lists sit next to each other: start a new tier whenever the list changes.
  const tiers: GameCandidate[][] = [];
  scored.forEach((entry, i) => {
    if (i === 0 || compareMisses(scored[i - 1].misses, entry.misses) !== 0) tiers.push([]);
    tiers[tiers.length - 1].push(entry.game);
  });
  return tiers;
}

// Picks at random from the best tier. Null once this person has voted on every game that fits.
export function makeRecommendation(
  input: RecommendationInput,
  random: () => number = Math.random
): GameCandidate | null {
  const [best] = recommendationTiers(input);
  if (!best) return null;
  return best[Math.floor(random() * best.length)];
}
