import type { GameSummary } from './game';
import { availableOptions, playtimeBucket, type FactName, type FactPrompt } from './facts';
import { estimatedMinutes, fitsSetup, type Setup } from './setup';

export type Vote = {
  id: string;
  person: string;
  game: number;
  // Null for a yes/no vote on the game; set to the fact name for an answer about one of its facts.
  fact: FactName | null;
  value: string;
};

export type RecommendationInput = {
  personId: string;
  session: Setup;
  games: GameSummary[];
  votes: Vote[];
};

export type Recommendation = { game: GameSummary; facts: FactPrompt[] };

// The games this person could still be shown: they fit the session and they haven't voted on them.
export function unvotedFits({ personId, session, games, votes }: RecommendationInput): GameSummary[] {
  const voted = new Set(votes.filter((vote) => vote.person === personId).map((vote) => vote.game));
  return games.filter((game) => fitsSetup(game, session) && !voted.has(game.id));
}

// The facts to ask about a game. Options come from the pool, so they only offer games that are still there.
export function factsFor(game: GameSummary, pool: GameSummary[]): FactPrompt[] {
  const options = availableOptions('playtime', game, pool);
  return [{ fact: 'playtime', value: estimatedMinutes(game), options }];
}

// Whether a game keeps to what this person said about playtime: 'shorter' keeps only lower buckets,
// 'longer' only higher ones, 'just-right' only the same one. Votes on other facts don't narrow anything.
function playtimeAllows(candidate: GameSummary, votes: Vote[], games: GameSummary[]): boolean {
  return votes.every((vote) => {
    if (vote.fact !== 'playtime') return true;
    const said = games.find((game) => game.id === vote.game);
    if (!said) return true;
    const bucket = playtimeBucket(candidate);
    const own = playtimeBucket(said);
    if (vote.value === 'shorter') return bucket < own;
    if (vote.value === 'longer') return bucket > own;
    if (vote.value === 'just-right') return bucket === own;
    return true;
  });
}

// Every game this person could be shown next, after their own votes narrow it. makeRecommendation picks from these.
export function recommendationPool(input: RecommendationInput): GameSummary[] {
  const mine = input.votes.filter((vote) => vote.person === input.personId);
  return unvotedFits(input).filter((candidate) => playtimeAllows(candidate, mine, input.games));
}

export function makeRecommendation(
  input: RecommendationInput,
  random: () => number = Math.random
): Recommendation | null {
  const pool = recommendationPool(input);
  if (pool.length === 0) return null;
  const game = pool[Math.floor(random() * pool.length)];
  return { game, facts: factsFor(game, pool) };
}
