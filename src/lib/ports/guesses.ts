import type { Choice } from './votes';

export type GuessInput = {
  session: string;
  person: string;
  game: number;
  // The yes or no sealed in the envelope.
  guess: Choice;
  // How likely the app thought a Yes was, from 0 to 1.
  chance: number;
};

export interface GuessStore {
  // Records one hunch: the guess sealed for a person on a game in a session, with the chance behind it.
  record(guess: GuessInput): Promise<void>;
}
