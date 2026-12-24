import { gameCatalog } from '#lib/wiring.server';
import { countFitting, parseSetup } from '#lib/core/setup';
import type { PageServerLoad } from './$types';

// The setup is read from the query string, so it's shareable and the controls work without JavaScript.
export const load: PageServerLoad = async ({ url }) => {
  const setup = parseSetup({
    players: url.searchParams.get('players'),
    time: url.searchParams.get('time')
  });
  const games = await gameCatalog().listGames();
  return { setup, fitCount: countFitting(games, setup) };
};
