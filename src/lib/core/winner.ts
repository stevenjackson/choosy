import type { Champion } from './champion';
import type { Vote } from './votes';

// The winner came from king of the hill when exactly one person voted and their champion is the hill.
export function isKingOfTheHill(votes: Vote[], champions: Champion[]): boolean {
  const voters = new Set(votes.map((vote) => vote.person));
  if (voters.size !== 1) return false;
  const [voter] = voters;
  const pick = champions.find((champion) => champion.person === voter)?.pick;
  return pick?.kind === 'hill';
}
