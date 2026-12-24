import type { Setup } from '#lib/core/setup';

export interface SessionStore {
  // Starts a session with this setup and returns its id.
  create(setup: Setup): Promise<string>;
  // The setup of the latest session if it's still current, or null if there's none or it has expired.
  current(): Promise<Setup | null>;
}
