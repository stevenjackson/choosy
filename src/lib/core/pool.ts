import type { GameCandidate } from './game';
import type { GroupInput, PersonInput } from './input';
import { fitsSetup } from './setup';
import { gameVotes, personVotes } from './votes';

// Every game that fits the session, with the votes cast on it.
export function fits({ session, games, votes }: GroupInput): GameCandidate[] {
  return games
    .filter((game) => fitsSetup(game, session))
    .map((game) => ({ ...game, votes: gameVotes(votes, game.id) }));
}

// The games this person could still be shown: they fit the session and they haven't voted on them.
export function unvotedFits(input: PersonInput): GameCandidate[] {
  return fits(input).filter((game) => personVotes(game.votes, input.personId).length === 0);
}
