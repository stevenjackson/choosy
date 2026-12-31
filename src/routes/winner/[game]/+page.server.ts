import { error, redirect } from '@sveltejs/kit';
import { recommendedSession, type Winner } from '#lib/core/winner';
import { gameCatalog, sessionStore, voteStore } from '#lib/wiring.server';
import type { Actions, PageServerLoad } from './$types';

const FILLER_COUNT = 3;

// Shows the winning game for the URL's id. ?kind=solo marks a king of the hill winner and ?kind=group a finale winner; anything else is picked.
export const load: PageServerLoad = async ({ params, url }) => {
  const session = await sessionStore().current();
  if (!session) redirect(303, '/');

  const [votes, games] = await Promise.all([
    voteStore().forSession(session.id),
    gameCatalog().listGames()
  ]);

  const game = games.find((candidate) => candidate.id === Number(params.game));
  if (!game) error(404, 'No such game');

  const from = url.searchParams.get('kind');
  const kind: Winner['kind'] =
    from === 'solo' || from === 'group' || from === 'chosen' ? from : 'recommended';
  const winner: Winner = { game, kind };

  const picks = recommendedSession({ session, games, votes }, winner.game, FILLER_COUNT);

  // Games rejected so far in this re-roll chain, from ?skip=1,2,3. Anything that isn't a game id is dropped.
  const skip = (url.searchParams.get('skip') ?? '')
    .split(',')
    .map(Number)
    .filter((id) => Number.isInteger(id) && id > 0);

  const complete = session.chosenGameId === game.id;

  return {
    session,
    winner,
    picks,
    skip,
    complete
  };
};

// "We're playing this": records the winning game as the session's chosen game, then reloads this winner page.
export const actions: Actions = {
  choose: async ({ params, url }) => {
    const session = await sessionStore().current();
    if (!session) redirect(303, '/');

    const games = await gameCatalog().listGames();
    const game = games.find((candidate) => candidate.id === Number(params.game));
    if (!game) error(404, 'No such game');

    await sessionStore().choose(session.id, game.id);
    redirect(303, `/winner/${game.id}${url.search}`);
  }
};
