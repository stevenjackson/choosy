import { redirect } from '@sveltejs/kit';
import { finalists, lineup, type FinaleRow } from '#lib/core/finale';
import { voters } from '#lib/core/voters';
import {
  championStore,
  finaleStore,
  gameCatalog,
  peopleStore,
  sessionStore,
  voteStore
} from '#lib/wiring.server';
import type { Actions, PageServerLoad } from './$types';

// The finale lineup, with the viewer's own champion reading "Yours".
export const load: PageServerLoad = async ({ locals, depends }) => {
  // The page re-runs this load when it polls, so the waiting screen can switch to the lineup live.
  depends('finale:state');

  const session = await sessionStore().current();
  if (!session) redirect(303, '/');

  const [votes, champions, games, names] = await Promise.all([
    voteStore().forSession(session.id),
    championStore().forSession(session.id),
    gameCatalog().listGames(),
    peopleStore().names()
  ]);

  // Display only: who the row reads as. The viewer shows as "Yours", e.g. "Yours + Jun".
  const holderOf = (row: FinaleRow) => {
    if (row.source === 'wildcard') return 'Wildcard';
    if (row.source === 'house') return 'House pick';
    return row.senders
      .map((person) => (person === locals.personId ? 'Yours' : (names.get(person) ?? '')))
      .join(' + ');
  };

  const rows = lineup({ session, games, votes }, champions).map((row) => ({
    id: row.id,
    game: row.gameName,
    holder: holderOf(row)
  }));

  const chosen = new Set(champions.map((champion) => champion.person));
  const waiting = voters(votes, names).filter((voter) => !chosen.has(voter.id));

  return { setup: session, champions: rows, waiting };
};

// Opens the trapdoor: saves the lineup in trapdoor order and round 1 together. A second click saves nothing.
export const actions: Actions = {
  start: async () => {
    const session = await sessionStore().current();
    if (!session) redirect(303, '/');

    const [votes, champions, games] = await Promise.all([
      voteStore().forSession(session.id),
      championStore().forSession(session.id),
      gameCatalog().listGames()
    ]);

    const order = finalists({ session, games, votes }, champions);

    await finaleStore().start(
      session.id,
      order.map(({ id, source }) => ({ game: id, source })),
      Date.now()
    );
    redirect(303, '/finale');
  }
};
