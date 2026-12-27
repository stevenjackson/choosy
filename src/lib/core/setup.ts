import type { GameSummary } from './game';
import { estimatedMinutes, OPEN_ENDED_MINUTES, TIME_OPTIONS } from './traits/playtime';

export { timeLabel } from './traits/playtime';

// What the group says it has before any game is picked. Player count and time are hard limits.
export type Setup = {
  players: number;
  minutes: number;
};

export const PLAYER_MIN = 1;
export const PLAYER_MAX = 8;

export const DEFAULT_SETUP: Setup = { players: 4, minutes: 60 };

// Reads the setup from query text. Anything missing or out of range falls back to the default.
export function parseSetup(raw: { players?: string | null; time?: string | null }): Setup {
  const players = Number(raw.players);
  const minutes = Number(raw.time);
  return {
    players:
      Number.isInteger(players) && players >= PLAYER_MIN && players <= PLAYER_MAX
        ? players
        : DEFAULT_SETUP.players,
    minutes: (TIME_OPTIONS as readonly number[]).includes(minutes) ? minutes : DEFAULT_SETUP.minutes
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

