import type { GameSummary } from './game';
import type { Setup } from './setup';
import type { Vote } from './votes';

// What the group's scores work from: the session, every game, and everyone's votes.
export type GroupInput = {
  session: Setup;
  games: GameSummary[];
  votes: Vote[];
};

// The same, for one person. votes still holds everyone's.
export type PersonInput = GroupInput & { personId: string };
