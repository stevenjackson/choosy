import type { TraitName } from './traits';

export type Vote = {
  id: string;
  person: string;
  game: number;
  // Null for a yes/no vote on the game; set to the trait name for an answer about one of its traits.
  trait: TraitName | null;
  value: string;
  // When the vote was recorded.
  time: Date;
};

// Only this person's votes, in the order they came in.
export function personVotes(votes: Vote[], personId: string): Vote[] {
  return votes.filter((vote) => vote.person === personId);
}

// This game's votes, from everyone, in the order they came in.
export function gameVotes(votes: Vote[], gameId: number): Vote[] {
  return votes.filter((vote) => vote.game === gameId);
}

// Cards this person has seen. A Yes, a Nope or a direction uses a card. Just right stays on the same card.
export function cardCount(votes: Vote[], personId: string): number {
  return personVotes(votes, personId).filter(
    (vote) => !(vote.trait !== null && vote.value === 'just-right')
  ).length;
}
