import type { Vote } from '#lib/core/recommend';
import type { FactName } from '#lib/core/facts';

export type Choice = 'yes' | 'no';

export type VoteInput = {
  session: string;
  person: string;
  game: number;
  choice: Choice;
};

export type PreferenceInput = {
  session: string;
  person: string;
  game: number;
  fact: FactName;
  value: string;
};

export interface VoteStore {
  // Records one yes or no that a person gave a game in a session.
  record(vote: VoteInput): Promise<void>;
  // Records one answer about a fact of a game, e.g. playtime 'shorter'.
  recordPreference(vote: PreferenceInput): Promise<void>;
  // Every stored vote in a session, from everyone.
  forSession(session: string): Promise<Vote[]>;
}
