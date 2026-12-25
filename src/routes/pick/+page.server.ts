import { redirect } from '@sveltejs/kit';
import { gameCatalog, selectIdentity, sessionStore } from '#lib/wiring.server';
import { makeRecommendation } from '#lib/core/recommend';
import type { Actions, PageServerLoad } from './$types';

export const load: PageServerLoad = async (event) => {
  const session = await sessionStore().current();
  if (!session) redirect(303, '/');

  const person = await selectIdentity().whoIs(event);
  const games = await gameCatalog().listGames();
  return { setup: session, person, game: makeRecommendation({ person, session, games }) };
};

// Yes and Nope both come back to this page for now, which picks again. Later each one will record the choice.
export const actions: Actions = {
  default: async ({ url }) => {
    redirect(303, url.pathname);
  }
};
