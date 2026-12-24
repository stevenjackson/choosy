import { gameCatalog } from '#lib/wiring.server';
import { countFitting, fitsSetup, parseSetup } from '#lib/core/setup';
import { pickShelf } from '#lib/core/shelf';
import type { PageServerLoad } from './$types';

// The setup is read from the query string, so it's shareable and the controls work without JavaScript.
export const load: PageServerLoad = async ({ url }) => {
  const setup = parseSetup({
    players: url.searchParams.get('players'),
    time: url.searchParams.get('time')
  });
  const games = await gameCatalog().listGames();
  const shelf = pickShelf(games).map((game) => ({
    name: game.name,
    fits: fitsSetup(game, setup)
  }));
  return { setup, fitCount: countFitting(games, setup), shelf };
};
