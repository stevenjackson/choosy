import { redirect } from '@sveltejs/kit';
import { gameCatalog, sessionStore, voteStore } from '#lib/wiring.server';
import { nextScoutGame } from '#lib/core/scout';
import type { RecommendationInput } from '#lib/core/recommend';
import type { PageServerLoad } from './$types';

// Sends the person to the next game to scout. Pick decides whether scouting is needed at all.
export const load: PageServerLoad = async ({ locals }) => {
  const session = await sessionStore().current();
  if (!session) redirect(303, '/');

  const games = await gameCatalog().listGames();
  const votes = await voteStore().forSession(session.id);
  const input: RecommendationInput = { personId: locals.personId, session, games, votes };

  const game = nextScoutGame(input);
  if (!game) redirect(303, '/pick');
  redirect(303, `/scout/${game.id}`);
};
