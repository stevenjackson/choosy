import { error } from '@sveltejs/kit';
import { gameCatalog } from '#lib/wiring.server';
import type { PageServerLoad } from './$types';

// Loads one game for editing. Writes come later; this is UI only for now.
export const load: PageServerLoad = async ({ params }) => {
  const games = await gameCatalog().listGames();
  const game = games.find((candidate) => candidate.id === Number(params.id));
  if (!game) error(404, 'No such game');

  return { game };
};
