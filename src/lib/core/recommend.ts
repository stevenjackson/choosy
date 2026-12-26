import type { GameSummary } from './game';
import { availableOptions, playtimeBucket, type FactName, type FactPrompt } from './facts';
import { estimatedMinutes, fitsSetup, TIME_OPTIONS, type Setup } from './setup';

export type Vote = {
  id: string;
  person: string;
  game: number;
  // Null for a yes/no vote on the game; set to the fact name for an answer about one of its facts.
  fact: FactName | null;
  value: string;
  // When the vote was recorded, as SQLite's CURRENT_TIMESTAMP ('YYYY-MM-DD HH:MM:SS'), so it sorts as text.
  time: string;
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

// This person's votes, oldest first.
function ownVotes({ personId, votes }: RecommendationInput): Vote[] {
  return votes
    .filter((vote) => vote.person === personId)
    .sort((a, b) => (a.time < b.time ? -1 : a.time > b.time ? 1 : 0));
}

// Every game this person could be shown next, after their own votes narrow it. makeRecommendation picks from these.
export function recommendationPool(input: RecommendationInput): GameSummary[] {
  // Only the latest vote can narrow the pool, and only when it is a playtime direction.
  const latest = ownVotes(input).slice(-1);
  return unvotedFits(input).filter((candidate) => playtimeAllows(candidate, latest, input.games));
}

// How far a game misses all of this person's playtime answers, in setup time steps.
// Shorter and Longer count from the first step past the answer's own bucket; Just right counts every step either way.
function totalPlaytimeMiss(candidate: GameSummary, mine: Vote[], games: GameSummary[]): number {
  const options = TIME_OPTIONS as readonly number[];
  const c = options.indexOf(playtimeBucket(candidate));
  return mine.reduce((sum, vote) => {
    if (vote.fact !== 'playtime') return sum;
    const said = games.find((game) => game.id === vote.game);
    if (!said) return sum;
    const s = options.indexOf(playtimeBucket(said));
    if (vote.value === 'shorter') return sum + (c < s ? 0 : c - s + 1);
    if (vote.value === 'longer') return sum + (c > s ? 0 : s - c + 1);
    if (vote.value === 'just-right') return sum + Math.abs(c - s);
    return sum;
  }, 0);
}

export function makeRecommendation(
  input: RecommendationInput,
  random: () => number = Math.random
): Recommendation | null {
  const pool = recommendationPool(input);
  if (pool.length === 0) return null;
  const mine = ownVotes(input);
  const misses = pool.map((candidate) => totalPlaytimeMiss(candidate, mine, input.games));
  const least = Math.min(...misses);
  const best = pool.filter((_, i) => misses[i] === least);
  const game = best[Math.floor(random() * best.length)];
  return { game, facts: factsFor(game, pool) };
}
