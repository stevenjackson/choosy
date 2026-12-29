import { redirect } from '@sveltejs/kit';
import { isKingOfTheHill } from '#lib/core/winner';
import { championStore, gameCatalog, sessionStore, voteStore } from '#lib/wiring.server';
import type { PageServerLoad } from './$types';

// The winner page. Only king of the hill is wired so far: the winner is the one voter's hill champion.
export const load: PageServerLoad = async () => {
  const session = await sessionStore().current();
  if (!session) redirect(303, '/');

  const [votes, champions, games] = await Promise.all([
    voteStore().forSession(session.id),
    championStore().forSession(session.id),
    gameCatalog().listGames()
  ]);

  if (!isKingOfTheHill(votes, champions)) redirect(303, '/');

  const hill = champions.find((champion) => champion.pick?.kind === 'hill')?.pick;
  const game = games.find((candidate) => candidate.id === hill?.game) ?? null;

  return {
    setup: session,
    source: 'King of the hill' as const,
    game
  };
};
