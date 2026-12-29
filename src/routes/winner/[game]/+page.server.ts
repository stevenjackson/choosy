import { error, redirect } from '@sveltejs/kit';
import { recommendedSession, type Winner } from '#lib/core/winner';
import { gameCatalog, sessionStore, voteStore } from '#lib/wiring.server';
import type { PageServerLoad } from './$types';

const FILLER_COUNT = 3;

// Shows the winning game for the URL's id. ?kind=solo marks a king of the hill winner; anything else is picked.
export const load: PageServerLoad = async ({ params, url }) => {
  const session = await sessionStore().current();
  if (!session) redirect(303, '/');

  const [votes, games] = await Promise.all([
    voteStore().forSession(session.id),
    gameCatalog().listGames()
  ]);

  const game = games.find((candidate) => candidate.id === Number(params.game));
  if (!game) error(404, 'No such game');

  const kind: Winner['kind'] = url.searchParams.get('kind') === 'solo' ? 'solo' : 'recommended';
  const winner: Winner = { game, kind };

  const picks = recommendedSession({ session, games, votes }, winner.game, FILLER_COUNT);

  return {
    session,
    winner,
    picks
  };
};
