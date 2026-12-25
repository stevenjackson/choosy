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
}
