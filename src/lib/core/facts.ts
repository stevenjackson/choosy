import type { GameSummary } from './game';
import { estimatedMinutes, TIME_OPTIONS } from './setup';

export type Format = 'co-op' | 'free-for-all' | 'teams';

export type FactPrompt =
  | { fact: 'playtime'; value: number; options: ('shorter' | 'longer')[] }
  | { fact: 'format'; value: Format; options: Format[] };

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
    case 'format':
      throw new Error('format has no buckets yet');
  }
}

// Which directions to offer: 'shorter' if a remaining game sits in a lower bucket, 'longer' if a higher one.
export function availableOptions(
  fact: FactName,
  picked: GameSummary,
  remaining: GameSummary[]
): ('shorter' | 'longer')[] {
  const own = bucketOf(fact, picked);
  const buckets = remaining.map((game) => bucketOf(fact, game));
  const options: ('shorter' | 'longer')[] = [];
  if (buckets.some((bucket) => bucket < own)) options.push('shorter');
  if (buckets.some((bucket) => bucket > own)) options.push('longer');
  return options;
}
