import type { GameCandidate, GameSummary } from './game';
import { estimatedMinutes, TIME_OPTIONS } from './setup';
import { TRAITS } from './traits';

export type TeamMode = 'co-op' | 'free-for-all' | 'teams';

// A direction offered for a fact
// fits counts games that fit the session.
// left counts the unvoted ones.
// direction is -1 for a lower bucket (shorter) and 1 for a higher one (longer). Choices have no order, so they leave it out.
export type FactDirection<V extends string = string> = {
  value: V;
  direction?: -1 | 1;
  fits: number;
  left: number;
};

export type PlaytimeOption = 'shorter' | 'longer';

export type FactPrompt =
  | { fact: 'playtime'; value: number; options: FactDirection<PlaytimeOption>[] }
  | { fact: 'teamMode'; value: TeamMode; options: FactDirection<TeamMode>[] };

export type FactName = FactPrompt['fact'];

// One answer a person can give about a fact. matches says whether a game lies in that answer.
export type FactOption = {
  value: string;
  direction?: -1 | 1;
  matches: (game: GameSummary) => boolean;
};

// A game's playtime bucket is the smallest setup time option that covers its estimate.
export function playtimeBucket(game: GameSummary): number {
  const minutes = estimatedMinutes(game);
  return TIME_OPTIONS.find((option) => option >= minutes) ?? TIME_OPTIONS[TIME_OPTIONS.length - 1];
}

// The answers that can be given about a fact of this game.
export function optionsOf(fact: FactName, game: GameSummary): FactOption[] {
  switch (fact) {
    case 'playtime': {
      const own = playtimeBucket(game);
      return [
        { value: 'shorter', direction: -1, matches: (other) => playtimeBucket(other) < own },
        { value: 'longer', direction: 1, matches: (other) => playtimeBucket(other) > own }
      ];
    }
    case 'teamMode':
      return TRAITS.teamMode.values
        .filter((value) => value !== game.teamMode)
        .map((value) => ({ value, matches: (other) => other.teamMode === value }));
  }
}

// Which answers to offer, and how many games each one would move toward.
export function availableOptions<V extends string = string>(
  fact: FactName,
  game: GameSummary,
  candidates: GameCandidate[],
  personId: string
): FactDirection<V>[] {
  const notVoted = (game: GameCandidate) => !game.votes.some((vote) => vote.person === personId);
  return optionsOf(fact, game).map(({ value, direction, matches }) => {
    const fits = candidates.filter(matches);
    const left = fits.filter(notVoted);
    return { value: value as V, direction, fits: fits.length, left: left.length };
  });
}
