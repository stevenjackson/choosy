import type { GameSummary, Vote } from '#lib/core/game';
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

// How many setup time steps a game misses one playtime answer by. 0 means it does what the answer asked.
// Shorter and Longer count from the first step past the answer's own bucket; Just right counts every step either way.
// Votes that aren't playtime answers are never missed.
export function calculatePlaytimeMiss(
  candidate: GameSummary,
  vote: Vote,
  games: GameSummary[]
): number {
  if (vote.trait !== 'playtime') return 0;
  const said = games.find((game) => game.id === vote.game);
  if (!said) return 0;
  const options = TIME_OPTIONS as readonly number[];
  const c = options.indexOf(playtimeBucket(candidate));
  const s = options.indexOf(playtimeBucket(said));
  if (vote.value === 'just-right') return Math.abs(c - s);
  if (vote.value === 'shorter') return Math.max(0, c - s + 1);
  if (vote.value === 'longer') return Math.max(0, s - c + 1);
  return 0;
}
