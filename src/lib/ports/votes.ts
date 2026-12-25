import type { Vote } from '#lib/core/recommend';

export type Choice = 'yes' | 'no';

export type VoteInput = {
  session: string;
  person: string;
  game: number;
  choice: Choice;
};

export interface VoteStore {
  // Records one yes or no that a person gave a game in a session.
  record(vote: VoteInput): Promise<void>;
  // Every stored vote in a session, from everyone.
  forSession(session: string): Promise<Vote[]>;
}
