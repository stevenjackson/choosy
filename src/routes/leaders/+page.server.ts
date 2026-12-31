import { redirect } from '@sveltejs/kit';
import {
  championStore,
  finaleStore,
  gameCatalog,
  sessionStore,
  voteStore
} from '#lib/wiring.server';
import { finalistRows } from '#lib/core/finale';
import { orderLeaders, type LeaderFinale } from '#lib/core/leaders';
import { finalistOrder, replayFinale } from '#lib/core/finale/replay';
import { winnerOf } from '#lib/core/winner';
import { peopleStore } from '#lib/wiring.server';
import type { Actions, PageServerLoad } from './$types';

// Every game with a Yes in the current session: the winner, then the finalists (still standing first,
// then the fallen, last to fall first), then the rest by Yes votes.
// names and viewer let the page say whose champion each one was.
export const load: PageServerLoad = async ({ locals }) => {
  const session = await sessionStore().current();
  if (!session) redirect(303, '/');

  const [games, votes, champions, finale, names] = await Promise.all([
    gameCatalog().listGames(),
    voteStore().forSession(session.id),
    championStore().forSession(session.id),
    finaleStore().forSession(session.id),
    peopleStore().names()
  ]);

  const winner = winnerOf(session, votes, champions, games)?.game.id ?? null;
  const leaderFinale: LeaderFinale = finale
    ? {
        rows: finalistRows(finale.finalists, champions, games),
        ...finalistOrder(replayFinale(finale, champions, Date.now()))
      }
    : { rows: [], standing: [], fallen: [] };
  const leaders = orderLeaders(votes, games, winner, leaderFinale);

  return {
    setup: session,
    leaders,
    viewer: locals.personId,
    names: Object.fromEntries(names)
  };
};

export const actions: Actions = {
  // "Play this": the group chose this game for the session. The winner page then shows it.
  play: async ({ request }) => {
    const session = await sessionStore().current();
    if (!session) redirect(303, '/');

    const form = await request.formData();
    const game = Number(form.get('game'));
    if (!Number.isInteger(game) || game <= 0) redirect(303, '/leaders');

    await sessionStore().choose(session.id, game);
    redirect(303, '/winner');
  }
};
