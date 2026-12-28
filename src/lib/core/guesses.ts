// A guess sealed in a hunch: the yes or no in the envelope, and how likely the app thought a Yes was.
export type Guess = {
  person: string;
  game: number;
  guess: 'yes' | 'no';
  // From 0 to 1.
  chance: number;
};
