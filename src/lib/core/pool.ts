import type { GameSummary } from './game';
import type { GroupInput, PersonInput } from './input';
import { fitsSetup } from './setup';
import { personVotes } from './votes';

// Every game that fits the session.
export function fits({ session, games }: GroupInput): GameSummary[] {
  return games.filter((game) => fitsSetup(game, session));
}

// The games this person could still be shown: they fit the session and they haven't voted on them.
export function unvotedFits(input: PersonInput): GameSummary[] {
  const votedOn = new Set(personVotes(input.votes, input.personId).map((vote) => vote.game));
  return fits(input).filter((game) => !votedOn.has(game.id));
}
