import { freshGameCatalog } from '#lib/wiring.server';
import type { PageServerLoad } from './$types';

// Every game in the catalog, alphabetical by name.
export const load: PageServerLoad = async () => {
  const games = await freshGameCatalog().listGames();
  return { games: [...games].sort((a, b) => a.name.localeCompare(b.name)) };
};
