import { redirect } from '@sveltejs/kit';
import { gameCatalog, guessStore, sessionStore, voteStore } from '#lib/wiring.server';
import { nextHunch } from '#lib/core/hunch';
import type { RecommendationInput } from '#lib/core/recommend';
import type { PageServerLoad } from './$types';

// Sends the person to their next hunch. Pick decides whether hunches are due at all.
export const load: PageServerLoad = async ({ locals }) => {
  const session = await sessionStore().current();
  if (!session) redirect(303, '/');

  const games = await gameCatalog().listGames();
  const votes = await voteStore().forSession(session.id);
  const guesses = await guessStore().forSession(session.id);
  const input: RecommendationInput = { personId: locals.personId, session, games, votes };

  const hunch = nextHunch({ ...input, guesses });
  if (!hunch) redirect(303, '/pick');
  redirect(303, `/hunch/${hunch.game.id}`);
};
