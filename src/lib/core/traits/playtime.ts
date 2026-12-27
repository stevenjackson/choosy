import type { GameSummary } from '#lib/core/game';
import type { TRAITS } from '#lib/core/traits';

// The setup time options, in minutes. The last one means "4+ hours".
export const TIME_OPTIONS = [15, 20, 30, 45, 60, 90, 120, 180, 240] as const;

export type PlaytimeOption = (typeof TRAITS)['playtime']['values'][number];

// A game's playtime bucket is the smallest setup time option that covers its estimate.
export function playtimeBucket(game: GameSummary): number {
  const minutes = estimatedMinutes(game);
  return TIME_OPTIONS.find((option) => option >= minutes) ?? TIME_OPTIONS[TIME_OPTIONS.length - 1];
}

export function estimatedMinutes(game: GameSummary): number {
  return (game.minMinutes + game.maxMinutes) / 2;
}

// Setup times at or past this many minutes read as "4+ hours".
export const OPEN_ENDED_MINUTES = 240;

export function timeLabel(minutes: number): string {
  if (minutes >= OPEN_ENDED_MINUTES) return '4+ hours';
  if (minutes < 60) return `${minutes} min`;
  const hours = minutes / 60;
  const text = Number.isInteger(hours) ? String(hours) : hours.toFixed(1);
  return hours === 1 ? '1 hour' : `${text} hours`;
}

// The answers about a game's playtime: shorter or longer than its own bucket.
export function playtimeOptions(game: GameSummary) {
  const own = playtimeBucket(game);
  return [
    { value: 'shorter', matches: (other: GameSummary) => playtimeBucket(other) < own },
    { value: 'longer', matches: (other: GameSummary) => playtimeBucket(other) > own }
  ];
}

// The label for a playtime trait's value, a number of minutes.
export function playtimeValueLabel(minutes: number): string {
  return timeLabel(Math.round(minutes));
}
