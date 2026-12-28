import { redirect } from '@sveltejs/kit';
import { gameCatalog, guessStore, peopleStore, sessionStore, voteStore } from '#lib/wiring.server';
import { voters } from '#lib/core/voters';
import { HUNCH_COUNT } from '#lib/core/hunch';
import { matchesFor } from '#lib/core/matches';
import type { RecommendationInput } from '#lib/core/recommend';
import { personVotes } from '#lib/core/votes';
import type { PageServerLoad } from './$types';

// Interstitial after Hunch when more than one person has voted: who else is sending a champion.
export const load: PageServerLoad = async ({ locals }) => {
  const session = await sessionStore().current();
  if (!session) redirect(303, '/');

  const games = await gameCatalog().listGames();
  const votes = await voteStore().forSession(session.id);
  const input: RecommendationInput = { personId: locals.personId, session, games, votes };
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
    total: HUNCH_COUNT,
    others: voters(votes, names).filter((voter) => voter.id !== locals.personId)
  };
};
