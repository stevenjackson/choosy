import { fail } from '@sveltejs/kit';
import { gameCatalog, selectIdentity } from '#lib/wiring.server';
import { makeRecommendation } from '#lib/core/recommend';
import type { Actions, PageServerLoad } from './$types';

export const load: PageServerLoad = async (event) => {
  const person = await selectIdentity().whoIs(event);
  const game = makeRecommendation(person, await gameCatalog().listGames());
  return { person, game };
};

export const actions: Actions = {
  default: async (event) => {
    const person = await selectIdentity().whoIs(event);

    const game = makeRecommendation(person, await gameCatalog().listGames());
    if (!game) return fail(404, { error: 'No games in the catalog' });

    return { game };
  }
};
