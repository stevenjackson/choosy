import { redirect } from '@sveltejs/kit';
import { winnerOf } from '#lib/core/winner';
import { championStore, gameCatalog, sessionStore, voteStore } from '#lib/wiring.server';
import type { PageServerLoad } from './$types';

export const load: PageServerLoad = async ({ locals }) => {
  const session = await sessionStore().current();
  if (!session) redirect(307, '/new');

  const [votes, champions, games] = await Promise.all([
    voteStore().forSession(session.id),
    championStore().forSession(session.id),
    gameCatalog().listGames()
  ]);

  // All done!
  if (winnerOf(session, votes, champions, games)) redirect(307, '/winner');

  // User needs to join the finale
  const sentChampion = champions.some((champion) => champion.person === locals.personId);
  if (sentChampion) redirect(307, '/finale');

  // Start/continue voting
  redirect(307, '/pick');
};
