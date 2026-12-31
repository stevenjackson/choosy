import { expectedGamesLeft, fitFor, matchesFor } from './matches';
import type { GameSummary } from './game';
import { nudgeMiss } from './nudges';
import type { PersonInput } from './input';
import { fits, unvotedFits } from './pool';
import { alternateOptions, gameTraits, traitMiss, type TraitPrompt } from './traits';
import { cardCount, personVotes, type Vote } from './votes';

// Scout ends early once this many cards are used up, and only if few enough games are left.
const CARDS_TO_NARROW = 3;
// Games left must fall to this share of the games that fit the session to end early.
const NARROW_SHARE = 1 / 3;
// Scout ends after this many cards regardless of games left.
const CARDS_TO_END = 5;

// True when this person's Scout round is over: nothing left to show them, or enough cards and few enough games left.
export function scoutDone(input: PersonInput): boolean {
  if (unvotedFits(input).length === 0) return true;
  const cards = cardCount(input.votes, input.personId);
  if (cards >= CARDS_TO_END) return true;
  const narrowAt = fits(input).length * NARROW_SHARE;
  return cards >= CARDS_TO_NARROW && matchesFor(input).gamesInPlay <= narrowAt;
}

// This person's latest vote, by time. Undefined when they haven't voted.
function latestVote({ votes, personId }: PersonInput): Vote | undefined {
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
  input: PersonInput,
  random: () => number = Math.random
): GameSummary | null {
  const latest = latestVote(input);
  const nearest = lowest(
    unvotedFits(input),
    (game) => (latest ? traitMiss(game, latest, input.games) : 0) + nudgeMiss(game, input)
  );
  const best = latest ? lowest(nearest, (game) => expectedGamesLeft(input, game.id)) : nearest;
  return best[Math.floor(random() * best.length)] ?? null;
}

// The facts shown on a game's Scout card, each with the other answers a person could tap.
// TODO recommendedTraitsFor to keep list at 3ish
export function traitsFor(game: GameSummary, input: PersonInput): TraitPrompt[] {
  const pool = fits(input);
  const unvoted = unvotedFits(input);

  const traits: TraitPrompt[] = [];
  for (const { trait, value } of gameTraits(game)) {
    // How many games each offered answer would move toward, and how many of those are unvoted.
    const options = alternateOptions(trait, game).map(({ value: answer, matches }) => {
      return {
        value: answer,
        fits: pool.filter(matches).length,
        left: unvoted.filter(matches).length
      };
    });
    traits.push({ trait, value, options } as TraitPrompt);
  }
  return traits;
}

export type Spine = { game: GameSummary; standing: boolean };

// Scout's shelf: every game that fits the session, in id order so spines keep their place between cards.
// This person's best fits stay standing, as many as there are games in play. The rest have fallen.
export function scoutShelf(input: PersonInput): Spine[] {
  const matches = fitFor(input);
  const inPlay = Math.round(matchesFor(input).gamesInPlay);
  return matches
    .map(({ game }, rank) => ({ game, standing: rank < inPlay }))
    .sort((a, b) => a.game.id - b.game.id);
}
