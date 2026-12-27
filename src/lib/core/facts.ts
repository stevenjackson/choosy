import type { GameCandidate, GameSummary } from './game';
import { estimatedMinutes, TIME_OPTIONS } from './setup';

export type TeamMode = 'co-op' | 'free-for-all' | 'teams';

// A direction offered for a fact
// fits counts games that fit the session.
// left counts the unvoted ones.
// direction is -1 for a lower bucket (shorter) and 1 for a higher one (longer).
export type FactDirection<V extends string = string> = {
  value: V;
  direction: -1 | 1;
  fits: number;
  left: number;
};

export type PlaytimeOption = 'shorter' | 'longer';

export type FactPrompt =
  | { fact: 'playtime'; value: number; options: FactDirection<PlaytimeOption>[] }
  | { fact: 'teamMode'; value: TeamMode; options: FactDirection<TeamMode>[] };

export type FactName = FactPrompt['fact'];

// A game's playtime bucket is the smallest setup time option that covers its estimate.
export function playtimeBucket(game: GameSummary): number {
  const minutes = estimatedMinutes(game);
  return TIME_OPTIONS.find((option) => option >= minutes) ?? TIME_OPTIONS[TIME_OPTIONS.length - 1];
}

function bucketOf(fact: FactName, game: GameSummary): number {
  switch (fact) {
    case 'playtime':
      return playtimeBucket(game);
    case 'teamMode':
      throw new Error('teamMode has no buckets yet');
  }
}

export function optionsOf(fact: FactName): { value: PlaytimeOption; direction: -1 | 1 }[] {
  switch (fact) {
    case 'playtime':
      return [
        { value: 'shorter', direction: -1 },
        { value: 'longer', direction: 1 }
      ];
    case 'teamMode':
      throw new Error('teamMode has no directions yet');
  }
}

// Which directions to offer: are there any games "lower or higher" than this one?
export function availableOptions(
  fact: FactName,
  game: GameSummary,
  candidates: GameCandidate[],
  personId: string
): FactDirection<PlaytimeOption>[] {
  const own = bucketOf(fact, game);
  const options: FactDirection<PlaytimeOption>[] = [];
  for (const { value, direction } of optionsOf(fact)) {
    const inDirection = (game: GameCandidate) =>
      Math.sign(bucketOf(fact, game) - own) === direction;
    const notVoted = (game: GameCandidate) => !game.votes.some((vote) => vote.person === personId);
    const fits = candidates.filter(inDirection);
    const left = fits.filter(notVoted);
    options.push({ value, direction, fits: fits.length, left: left.length });
  }
  return options;
}
