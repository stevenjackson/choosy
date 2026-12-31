import type { Setup } from '#lib/core/setup';

// The current session: its id, for recording votes against, the setup it began with, and the game chosen to play (null until one is).
export type CurrentSession = Setup & { id: string; chosenGameId: number | null };

export interface SessionStore {
  // Starts a session with this setup and returns its id.
  create(setup: Setup): Promise<string>;
  // Starts a session unless someone else started one first, so a group pressing Start together shares one.
  // openedWith is the session that was current when the person opened the setup page, or null if there was none.
  start(setup: Setup, openedWith: string | null): Promise<void>;
  // The latest session if it's still current, or null if there's none or it has expired.
  current(): Promise<CurrentSession | null>;
  // Records the game the group chose to play in this session, and when.
  choose(sessionId: string, gameId: number): Promise<void>;
}
