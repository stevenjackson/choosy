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
  // When the vote was recorded.
  time: Date;
};

export type RecommendationInput = {
  personId: string;
  session: Setup;
  games: GameSummary[];
  votes: Vote[];
};

// The games this person could still be shown: they fit the session and they haven't voted on them.
export function unvotedFits({
  personId,
  session,
  games,
  votes
}: RecommendationInput): GameSummary[] {
  const voted = new Set(votes.filter((vote) => vote.person === personId).map((vote) => vote.game));
  return games.filter((game) => fitsSetup(game, session) && !voted.has(game.id));
}

// The facts to ask about a game. Options come from the pool, so they only offer games that are still there.
export function factsFor(game: GameSummary, pool: GameSummary[]): FactPrompt[] {
  const options = availableOptions('playtime', game, pool);
  return [{ fact: 'playtime', value: estimatedMinutes(game), options }];
}

// How many setup time steps a game misses one playtime answer by. 0 means it does what the answer asked.
// Shorter and Longer count from the first step past the answer's own bucket; Just right counts every step either way.
// Votes that aren't playtime answers are never missed.
function playtimeMiss(candidate: GameSummary, vote: Vote, games: GameSummary[]): number {
  if (vote.fact !== 'playtime') return 0;
  const said = games.find((game) => game.id === vote.game);
  if (!said) return 0;
  const options = TIME_OPTIONS as readonly number[];
  const c = options.indexOf(playtimeBucket(candidate));
  const s = options.indexOf(playtimeBucket(said));
  if (vote.value === 'shorter') return Math.max(0, c - s + 1);
  if (vote.value === 'longer') return Math.max(0, s - c + 1);
  if (vote.value === 'just-right') return Math.abs(c - s);
  return 0;
}

// This person's votes, oldest first.
function ownVotes({ personId, votes }: RecommendationInput): Vote[] {
  return votes
    .filter((vote) => vote.person === personId)
    .sort((a, b) => a.time.getTime() - b.time.getTime());
}

// Every game this person could be shown next, after their own votes narrow it. makeRecommendation picks from these.
export function recommendationPool(input: RecommendationInput): GameSummary[] {
  // Only the latest vote can narrow the pool, and only when it is a playtime direction.
  const latest = ownVotes(input).slice(-1);
  return unvotedFits(input).filter(
    (candidate) => totalPlaytimeMiss(candidate, latest, input.games) === 0
  );
}

// How far a game misses all of this person's playtime answers, added up.
function totalPlaytimeMiss(candidate: GameSummary, mine: Vote[], games: GameSummary[]): number {
  return mine.reduce((sum, vote) => sum + playtimeMiss(candidate, vote, games), 0);
}

export function makeRecommendation(
  input: RecommendationInput,
  random: () => number = Math.random
): GameSummary | null {
  const pool = recommendationPool(input);
  if (pool.length === 0) return null;
  const mine = ownVotes(input);
  const misses = pool.map((candidate) => totalPlaytimeMiss(candidate, mine, input.games));
  const least = Math.min(...misses);
  const best = pool.filter((_, i) => misses[i] === least);
  return best[Math.floor(random() * best.length)];
}
