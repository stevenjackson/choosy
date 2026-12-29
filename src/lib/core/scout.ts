import { matchesFor } from './matches';
import type { GameCandidate } from './game';
import { fits, unvotedFits, type RecommendationInput } from './pool';
import { recommendationTiers } from './recommend';
import { cardCount } from './votes';

// Scout ends early once this many cards are used up, and only if few enough games are left.
const CARDS_TO_NARROW = 3;
// Games left must fall to this share of the games that fit the session to end early.
const NARROW_SHARE = 1 / 3;
// Scout ends after this many cards regardless of games left.
const CARDS_TO_END = 5;

// True when this person's Scout round is over: nothing left to show them, or enough cards and few enough games left.
export function scoutDone(input: RecommendationInput): boolean {
  if (unvotedFits(input).length === 0) return true;
  const cards = cardCount(input.votes, input.personId);
  if (cards >= CARDS_TO_END) return true;
  const narrowAt = fits(input).length * NARROW_SHARE;
  return cards >= CARDS_TO_NARROW && matchesFor(input).gamesInPlay <= narrowAt;
}

// Picks the next game to scout: at random from the best tier. Null once this person has voted on every game that fits.
export function nextScoutGame(
  input: RecommendationInput,
  random: () => number = Math.random
): GameCandidate | null {
  const [best] = recommendationTiers(input);
  if (!best) return null;
  return best[Math.floor(random() * best.length)];
}
