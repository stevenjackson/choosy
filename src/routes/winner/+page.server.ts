import { redirect } from '@sveltejs/kit';
import { recommendedSession, winnerOf } from '#lib/core/winner';
import { championStore, gameCatalog, sessionStore, voteStore } from '#lib/wiring.server';
import type { PageServerLoad } from './$types';

const FILLER_COUNT = 3;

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

  const picks = recommendedSession({ session, games, votes }, winner.game, FILLER_COUNT);

  return {
    session,
    winner,
    picks
  };
};
