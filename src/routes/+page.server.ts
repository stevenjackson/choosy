import { fail } from '@sveltejs/kit';
import { selectIdentity } from '#lib/server/identity';
import { gameCatalog } from '#lib/server/catalog';
import type { Actions, PageServerLoad } from './$types';

// Next game to suggest. For now the pick is random; later it will use everyone's votes.
export const load: PageServerLoad = async (event) => {
  const person = await selectIdentity().whoIs(event);
  const game = await gameCatalog().randomGame();
  return { person, game };
};

export const actions: Actions = {
  default: async (event) => {
    await selectIdentity().whoIs(event);

    const game = await gameCatalog().randomGame();
    if (!game) return fail(404, { error: 'No games in the catalog' });

    return { game };
  }
};
