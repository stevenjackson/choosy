import type { GameSummary } from '../game';

// The setup time options, in minutes. The last one means "4+ hours".
export const TIME_OPTIONS = [15, 20, 30, 45, 60, 90, 120, 180, 240] as const;

export type PlaytimeOption = 'shorter' | 'longer';

// Our one estimate of how long a game takes: halfway between its published min and max.
// Published times are only a guide, so anything between them is fair; the midpoint is the default.
export function estimatedMinutes(game: GameSummary): number {
  return (game.minMinutes + game.maxMinutes) / 2;
}

// A game's playtime bucket is the smallest setup time option that covers its estimate.
export function playtimeBucket(game: GameSummary): number {
  const minutes = estimatedMinutes(game);
  return TIME_OPTIONS.find((option) => option >= minutes) ?? TIME_OPTIONS[TIME_OPTIONS.length - 1];
}
