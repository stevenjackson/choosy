import { expectedGamesLeft, matchesFor } from './matches';
import type { GameCandidate, GameSummary } from './game';
import { NUDGES } from './nudges';
import { fits, unvotedFits, type RecommendationInput } from './pool';
import { alternateOptions, gameTraits, traitMiss, type TraitPrompt } from './traits';
import { cardCount, personVotes, type Vote } from './votes';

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

// This person's latest vote, by time. Undefined when they haven't voted.
function latestVote({ votes, personId }: RecommendationInput): Vote | undefined {
  return personVotes(votes, personId)
    .sort((a, b) => a.time.getTime() - b.time.getTime())
    .at(-1);
}

// The items with the lowest score. Scores closer than TIE count as equal, which only covers rounding.
const TIE = 1e-9;
function lowest<T>(items: T[], score: (item: T) => number): T[] {
  const scored = items.map((item) => ({ item, score: score(item) }));
  const best = Math.min(...scored.map((entry) => entry.score));
  return scored.filter((entry) => entry.score - best < TIE).map(({ item }) => item);
}

// Picks the next game to scout. Null once this person has voted on every game that fits.
// Their last tap comes first: only the games that miss it by the least are considered. Nudges add to the
// miss, such as each player the session is short of a game's recommended minimum.
// Of those, it's the game we'd learn the most from. Ties are random, and so is the first card.
export function nextScoutGame(
  input: RecommendationInput,
  random: () => number = Math.random
): GameCandidate | null {
  const latest = latestVote(input);
  const nudgeMiss = (game: GameSummary) =>
    Object.values(NUDGES).reduce((sum, nudge) => sum + nudge.miss(game, input), 0);
  const nearest = lowest(
    unvotedFits(input),
    (game) => (latest ? traitMiss(game, latest, input.games) : 0) + nudgeMiss(game)
  );
  const best = latest ? lowest(nearest, (game) => expectedGamesLeft(input, game.id)) : nearest;
  return best[Math.floor(random() * best.length)] ?? null;
}

// The facts shown on a game's Scout card, each with the other answers a person could tap.
// TODO recommendedTraitsFor to keep list at 3ish
export function traitsFor(game: GameSummary, input: RecommendationInput): TraitPrompt[] {
  const pool = fits(input);
  const notVoted = (candidate: GameCandidate) =>
    personVotes(candidate.votes, input.personId).length === 0;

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
