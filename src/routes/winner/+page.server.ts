import { redirect } from '@sveltejs/kit';
import { recommendedGamesThatFit, winnerOf } from '#lib/core/winner';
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

  const winner = winnerOf(votes, champions, games);
  if (!winner) redirect(303, '/');

  const recommended = recommendedGamesThatFit({ session, games, votes }, winner.game, 3);

  return {
    setup: session,
    winner,
    recommended
  };
};
