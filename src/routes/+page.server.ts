import { env } from 'cloudflare:workers';
import { fail } from '@sveltejs/kit';
import { selectIdentity } from '#lib/server/identity';
import { d1GameCatalog } from '#lib/adapters/d1/games';
import type { Actions, PageServerLoad } from './$types';

// Next game to suggest. For now the pick is random; later it will use everyone's votes.
export const load: PageServerLoad = async (event) => {
  const person = await selectIdentity().whoIs(event);
  const game = await d1GameCatalog(env.DB).randomGame();
  return { person, game };
};

export const actions: Actions = {
  default: async (event) => {
    await selectIdentity().whoIs(event);

    const game = await d1GameCatalog(env.DB).randomGame();
    if (!game) return fail(404, { error: 'No games in the catalog' });

    return { game };
  }
};
