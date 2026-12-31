import type { GameSummary } from './game';

// The play time options, in minutes. The last one means "4+ hours".
export const TIME_OPTIONS = [15, 20, 30, 45, 60, 90, 120, 180, 240] as const;

export function estimatedMinutes(game: GameSummary): number {
  return (game.minMinutes + game.maxMinutes) / 2;
}

// Play times at or past this many minutes read as "4+ hours".
export const OPEN_ENDED_MINUTES = 240;

export function timeLabel(minutes: number): string {
  if (minutes >= OPEN_ENDED_MINUTES) return '4+ hours';
  if (minutes < 60) return `${minutes} min`;
  const hours = minutes / 60;
  const text = Number.isInteger(hours) ? String(hours) : hours.toFixed(1);
  return hours === 1 ? '1 hour' : `${text} hours`;
}

// An advanced filter: its switch label, and whether a game stays in while the filter is on.
export type FilterRule = { label: string; fits: (game: GameSummary) => boolean };

// Advanced filters. Each one decides for a game on its own, so a rule can read tags however it needs to.
// A game with no tag yet stays in, so untagged games never disappear.
export const FILTERS = {
  party: {
    label: 'Party game',
    fits: (game) => game.tags?.party_game !== 'no'
  },
  noDice: {
    label: 'No dice',
    fits: (game) => game.tags?.dice !== 'yes'
  },
  shortSetup: {
    label: 'Short setup',
    fits: (game) => game.tags?.short_setup !== 'no'
  }
} satisfies Record<string, FilterRule>;

export type FilterName = keyof typeof FILTERS;

const FILTER_NAMES = Object.keys(FILTERS) as FilterName[];

// What the group says it has before any game is picked. Player count and time are hard limits.
// Filters are optional so older callers that only set players and minutes still type-check; missing means none are on.
export type Setup = {
  players: number;
  minutes: number;
  filters?: FilterName[];
};

export const PLAYER_MIN = 1;
export const PLAYER_MAX = 8;

export const DEFAULT_SETUP: Setup = { players: 4, minutes: 60, filters: [] };

export function hasFilter(setup: Setup, name: FilterName): boolean {
  return setup.filters?.includes(name) ?? false;
}

// The filters that are on after setting one, in the registry's order.
export function withFilter(setup: Setup, name: FilterName, on: boolean): FilterName[] {
  return FILTER_NAMES.filter((filter) => (filter === name ? on : hasFilter(setup, filter)));
}

// Reads the setup from query text. Anything missing or out of range falls back to the default.
// filters is a comma list of filter names. Unknown names are dropped, so a bad URL can't turn on anything.
export function parseSetup(raw: {
  players?: string | null;
  time?: string | null;
  filters?: string | null;
}): Setup {
  const players = Number(raw.players);
  const minutes = Number(raw.time);
  const asked = raw.filters?.split(',') ?? [];
  return {
    players:
      Number.isInteger(players) && players >= PLAYER_MIN && players <= PLAYER_MAX
        ? players
        : DEFAULT_SETUP.players,
    minutes: (TIME_OPTIONS as readonly number[]).includes(minutes)
      ? minutes
      : DEFAULT_SETUP.minutes,
    filters: FILTER_NAMES.filter((name) => asked.includes(name))
  };
}

// A game fits when the player count is in its range, its estimated time fits the time we have, and it passes every filter that's on.
export function fitsSetup(game: GameSummary, setup: Setup): boolean {
  const timeCap = setup.minutes >= OPEN_ENDED_MINUTES ? Number.POSITIVE_INFINITY : setup.minutes;
  return (
    game.minPlayers <= setup.players &&
    setup.players <= game.maxPlayers &&
    estimatedMinutes(game) <= timeCap &&
    FILTER_NAMES.every((name) => !hasFilter(setup, name) || FILTERS[name].fits(game))
  );
}

export function countFitting(games: GameSummary[], setup: Setup): number {
  return games.filter((game) => fitsSetup(game, setup)).length;
}
