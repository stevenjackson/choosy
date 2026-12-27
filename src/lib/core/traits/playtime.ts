import type { GameSummary } from '#lib/core/game';

// The setup time options, in minutes. The last one means "4+ hours".
export const TIME_OPTIONS = [15, 20, 30, 45, 60, 90, 120, 180, 240] as const;

export type PlaytimeOption = 'shorter' | 'longer';

// A game's playtime bucket is the smallest setup time option that covers its estimate.
export function playtimeBucket(game: GameSummary): number {
  const minutes = estimatedMinutes(game);
  return TIME_OPTIONS.find((option) => option >= minutes) ?? TIME_OPTIONS[TIME_OPTIONS.length - 1];
}

export function estimatedMinutes(game: GameSummary): number {
  return (game.minMinutes + game.maxMinutes) / 2;
}
