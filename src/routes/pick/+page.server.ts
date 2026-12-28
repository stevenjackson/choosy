import { redirect } from '@sveltejs/kit';
import { gameCatalog, guessStore, peopleStore, sessionStore, voteStore } from '#lib/wiring.server';
import type { RecommendationInput } from '#lib/core/recommend';
import { scoutDone } from '#lib/core/scout';
import { hunchDone } from '#lib/core/hunch';
import type { PageServerLoad } from './$types';

// Picks a game for this person and sends them to its page
export const load: PageServerLoad = async ({ locals }) => {
  const session = await sessionStore().current();
  if (!session) redirect(303, '/');

  const games = await gameCatalog().listGames();
  const votes = await voteStore().forSession(session.id);
  const guesses = await guessStore().forPerson(session.id, locals.personId);
  const input: RecommendationInput = { personId: locals.personId, session, games, votes };

  // Hunches start once scouting is done, unless there were none to make
  const startGuesses = guesses.length === 0 && !hunchDone({ ...input, guesses });

  // Scout first
  if (!scoutDone(input)) {
    redirect(303, `/scout`);
  // Scout done
  } else if (startGuesses) {
    redirect(303, '/scout/done');
  // Present hunches
  } else if (!hunchDone({ ...input, guesses })) {
    redirect(303, `/hunch`);
  // Hunches done
  //TODO else if  !(votingDone(input)
  } else {
    redirect(303, '/hunch/done');
  // } else {
  //   redirect(303, '/leaders');
  }
};
