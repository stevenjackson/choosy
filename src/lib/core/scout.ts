import { matchesFor } from './matches';
import { unvotedFits, type RecommendationInput } from './recommend';
import { cardCount } from './votes';

// Scout ends early once this many cards are used up, and only if few enough games are left.
const CARDS_TO_NARROW = 3;
const NARROW_GAMES_LEFT = 30;
// Scout ends after this many cards regardless of games left.
const CARDS_TO_END = 5;

// True when this person's Scout round is over: nothing left to show them, or enough cards and few enough games left.
export function scoutDone(input: RecommendationInput): boolean {
  if (unvotedFits(input).length === 0) return true;
  const cards = cardCount(input.votes, input.personId);
  if (cards >= CARDS_TO_END) return true;
  return cards >= CARDS_TO_NARROW && matchesFor(input).gamesInPlay <= NARROW_GAMES_LEFT;
}
