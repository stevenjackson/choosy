import { redirect } from '@sveltejs/kit';
import { winnerOf } from '#lib/core/winner';
import { championStore, gameCatalog, sessionStore, voteStore } from '#lib/wiring.server';
import type { PageServerLoad } from './$types';

export const load: PageServerLoad = async () => {
  const session = await sessionStore().current();
  if (!session) redirect(303, '/');

  const [votes, champions, games] = await Promise.all([
    voteStore().forSession(session.id),
    championStore().forSession(session.id),
    gameCatalog().listGames()
  ]);

  const winner = winnerOf(session, votes, champions, games);
  if (!winner) redirect(303, '/');

  redirect(303, `/winner/${winner.game.id}?kind=${winner.kind}`);
};
