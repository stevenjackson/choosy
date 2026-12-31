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

// What the group says it has before any game is picked. Player count and time are hard limits.
export type Setup = {
  players: number;
  minutes: number;
  // Advanced filters
  party?: boolean;
  noDice?: boolean;
  shortSetup?: boolean;
};

export const PLAYER_MIN = 1;
export const PLAYER_MAX = 8;

export const DEFAULT_SETUP: Setup = {
  players: 4,
  minutes: 60,
  party: false,
  noDice: false,
  shortSetup: false
};

// Reads the setup from query text. Anything missing or out of range falls back to the default.
// A filter is on only when its value is '1', so a missing or odd value keeps it off.
export function parseSetup(raw: {
  players?: string | null;
  time?: string | null;
  party?: string | null;
  noDice?: string | null;
  shortSetup?: string | null;
}): Setup {
  const players = Number(raw.players);
  const minutes = Number(raw.time);
  return {
    players:
      Number.isInteger(players) && players >= PLAYER_MIN && players <= PLAYER_MAX
        ? players
        : DEFAULT_SETUP.players,
    minutes: (TIME_OPTIONS as readonly number[]).includes(minutes)
      ? minutes
      : DEFAULT_SETUP.minutes,
    party: raw.party === '1',
    noDice: raw.noDice === '1',
    shortSetup: raw.shortSetup === '1'
  };
}

// A game fits when the player count is in its range and its estimated time fits the time we have.
export function fitsSetup(game: GameSummary, setup: Setup): boolean {
  const timeCap = setup.minutes >= OPEN_ENDED_MINUTES ? Number.POSITIVE_INFINITY : setup.minutes;
  return (
    game.minPlayers <= setup.players &&
    setup.players <= game.maxPlayers &&
    estimatedMinutes(game) <= timeCap
  );
}

export function countFitting(games: GameSummary[], setup: Setup): number {
  return games.filter((game) => fitsSetup(game, setup)).length;
}
