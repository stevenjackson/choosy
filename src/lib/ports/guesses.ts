import type { Guess } from '#lib/core/guesses';

export interface GuessStore {
  // Saves one guess for a person on a game in a session.
  record(session: string, guess: Guess): Promise<void>;
  // Every guess in a session, from everyone.
  forSession(session: string): Promise<Guess[]>;
  // One person's guesses in a session.
  forPerson(session: string, person: string): Promise<Guess[]>;
}
