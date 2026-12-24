import { redirect } from '@sveltejs/kit';
import { gameCatalog, selectIdentity } from '#lib/wiring.server';
import { makeRecommendation } from '#lib/core/recommend';
import { parseSetup } from '#lib/core/setup';
import type { Actions, PageServerLoad } from './$types';

// The setup comes from the URL, the same as on the setup page, so this page can be linked to directly.
export const load: PageServerLoad = async (event) => {
  const setup = parseSetup({
    players: event.url.searchParams.get('players'),
    time: event.url.searchParams.get('time')
  });
  const person = await selectIdentity().whoIs(event);
  const games = await gameCatalog().listGames();
  return { setup, person, game: makeRecommendation(person, games) };
};

// Yes and Nope both come back to this URL for now, which picks again. Later each one will record the choice.
export const actions: Actions = {
  default: async ({ url }) => {
    redirect(303, `${url.pathname}${url.search}`);
  }
};
