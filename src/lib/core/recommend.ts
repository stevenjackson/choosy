import type { GameCandidate, GameSummary, Vote } from './game';
import { fitsSetup, type Setup } from './setup';
import { gameTraits, alternateOptions, traitMiss, type TraitPrompt } from './traits';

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

// How far a game misses all of this person's trait answers, added up across every trait.
function totalMiss(candidate: GameSummary, mine: Vote[], games: GameSummary[]): number {
  return mine.reduce((sum, vote) => sum + traitMiss(candidate, vote, games), 0);
}

// Every game this person could be shown next, best tier first. Games in the same tier are equally good.
// Missing the latest vote by less always wins; the total miss across all their votes breaks ties.
export function recommendationTiers(input: RecommendationInput): GameCandidate[][] {
  const mine = ownVotes(input);
  const latest = mine.slice(-1);
  const scored = unvotedFits(input)
    .map((game) => ({
      game,
      latestMiss: totalMiss(game, latest, input.games),
      totalMiss: totalMiss(game, mine, input.games)
    }))
    .sort((a, b) => a.latestMiss - b.latestMiss || a.totalMiss - b.totalMiss);

  const tiers = new Map<string, GameCandidate[]>();
  for (const { game, latestMiss, totalMiss } of scored) {
    const key = `${latestMiss}/${totalMiss}`;
    tiers.set(key, [...(tiers.get(key) ?? []), game]);
  }
  return [...tiers.values()];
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
