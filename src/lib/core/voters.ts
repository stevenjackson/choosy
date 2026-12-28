import type { Vote } from './votes';

// A person who has sent at least one vote in the session.
export type Voter = {
  id: string;
  name: string;
};

// Everyone who has voted, in the order they first voted. Names come from the stored people, by person id.
// Someone whose name isn't stored shows as "Someone".
export function voters(votes: Vote[], names: Map<string, string>): Voter[] {
  const ids = [...new Set(votes.map((vote) => vote.person))];
  return ids.map((id) => ({ id, name: names.get(id) ?? 'Someone' }));
}
