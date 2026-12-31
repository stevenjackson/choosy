import { redirect } from '@sveltejs/kit';
import { gameCatalog, guessStore, peopleStore, voteStore } from '#lib/wiring.server';
import { voters } from '#lib/core/voters';
import { matchesFor } from '#lib/core/matches';
import type { PersonInput } from '#lib/core/input';
import { unvotedFits } from '#lib/core/pool';
import { personVotes } from '#lib/core/votes';
import type { PageServerLoad } from './$types';

// Interstitial after Hunch when more than one person has voted: who else is sending a champion.
export const load: PageServerLoad = async ({ locals }) => {
  const { session } = locals;
  if (!session) redirect(303, '/');

  const games = await gameCatalog().listGames();
  const votes = await voteStore().forSession(session.id);
  const input: PersonInput = { personId: locals.personId, session, games, votes };
  const names = await peopleStore().names();

  // Called: the hunches whose sealed guess matched this person's Yes or No, as on the hunch page.
  const guesses = await guessStore().forPerson(session.id, locals.personId);
  const mine = personVotes(votes, locals.personId);
  const called = guesses.filter(
    (guess) =>
      mine.find((vote) => vote.game === guess.game && vote.trait === null)?.value === guess.guess
  ).length;

  return {
    gamesLeft: Math.round(matchesFor(input).gamesInPlay),
    called,
    total: guesses.length,
    // False when they've voted on every game that fits, so there is nothing left to guess on.
    canGuessMore: unvotedFits(input).length > 0,
    others: voters(votes, names).filter((voter) => voter.id !== locals.personId)
  };
};
